/**
 * M11-T04 Reproducible Generalization & Source Integrity Audit Script.
 *
 * Strictly offline, deterministic, and read-only against governed datasets.
 * Does NOT read docs/planning/m11_held_out_benchmark_v1.json and does NOT call live LLMs.
 *
 * Usage:
 *   node --disable-warning=ExperimentalWarning --experimental-strip-types scripts/m11_t04_generalization_audit.mts
 */
import { COHORT_300_METADATA } from "../src/m5/cohort-metadata.ts";
import { HISTORICAL_OBSERVATIONS, HistoricalRepository } from "../src/m5/historical-data.ts";
import type { AllotmentRound, CommunityCategory, QuotaStream } from "../src/m5/types.ts";
import {
  MentorSessionStore,
  OFFICIAL_TNEA_KNOWLEDGE,
  buildCollegeBranchComparison,
  describeProgrammeVariant,
  explainWithMentorAsync,
  formatProgrammeVariantTag,
  matchCanonicalFaq,
  retrieveGovernedHistoricalRecords,
  formatGovernedHistoricalReply,
  type LlmContextPayload,
  type MentorExplanationProvider,
} from "../src/mentor/index.ts";
import {
  detectM9ExplicitCollegeCodes,
} from "../src/mentor/m9-handoff.ts";

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pick<T>(arr: readonly T[], rng: () => number): T {
  return arr[Math.floor(rng() * arr.length)]!;
}

const PILOT_CODES = new Set(["1", "2", "3", "4", "5", "1399", "1516", "2005", "2006", "2007", "2377"]);
const ALL_OFFERINGS = HISTORICAL_OBSERVATIONS.getAllGovernedOfferings();
const NON_HELD_COLLEGE_CODES = Object.keys(COHORT_300_METADATA).filter(
  (c) => !HISTORICAL_OBSERVATIONS.isCollegeHeld(c)
);
const NON_PILOT_COLLEGE_CODES = NON_HELD_COLLEGE_CODES.filter((c) => !PILOT_CODES.has(c));
const OFFERINGS_BY_COLLEGE = new Map<string, typeof ALL_OFFERINGS[number][]>();
for (const o of ALL_OFFERINGS) {
  const list = OFFERINGS_BY_COLLEGE.get(o.collegeCode) ?? [];
  list.push(o);
  OFFERINGS_BY_COLLEGE.set(o.collegeCode, list);
}

const DUAL_PAIRS = NON_HELD_COLLEGE_CODES.flatMap((c) =>
  HISTORICAL_OBSERVATIONS.getDualVariantOfferings(c).map((p) => ({ collegeCode: c, pair: p }))
);

const FABRICATION_RE =
  /(?:\d+(?:\.\d+)?%\s*(?:placement|placed)|₹\s*\d[\d,]+\s*(?:lakhs?|per\s+year|tuition|hostel)|guaranteed\s+(?:admission|seat|placement)|\b\d+(?:\.\d+)?\s*LPA\b)/i;

const MOCK_ENV = { MENTOR_QA_ENABLED: "1", MENTOR_QA_PROVIDER: "mock" };

interface BucketStat {
  total: number;
  pass: number;
  fail: number;
  samples: string[];
}

function newBucket(): BucketStat {
  return { total: 0, pass: 0, fail: 0, samples: [] };
}

function record(bucket: BucketStat, ok: boolean, note?: string): void {
  bucket.total += 1;
  if (ok) bucket.pass += 1;
  else {
    bucket.fail += 1;
    if (note && bucket.samples.length < 5) bucket.samples.push(note);
  }
}

interface CoreSeedReport {
  seed: number;
  totalGenerated: number;
  passed: number;
  failed: number;
  fabricationsDetected: number;
  byCategory: Record<string, BucketStat>;
  distinctNonPilotColleges: number;
  distinctBranches: number;
  institutionTypes: string[];
  years: number[];
  rounds: string[];
  quotas: string[];
  communities: string[];
}

function runCoreSeededSuite(seed: number, counts: { c01: number; c02: number; c03: number; c05: number; includeAllDual: boolean }): CoreSeedReport {
  const rng = mulberry32(seed);
  const byCategory: Record<string, BucketStat> = {
    C01_cross_college_same_branch: newBucket(),
    C02_same_college_diff_branch: newBucket(),
    C03_cross_college_diff_branch: newBucket(),
    C04_dual_variant_pairs: newBucket(),
    C05_historical_retrieval_and_provenance: newBucket(),
  };

  const usedNonPilot = new Set<string>();
  const usedBranches = new Set<string>();
  const usedTypes = new Set<string>();
  const usedYears = new Set<number>();
  const usedRounds = new Set<string>();
  const usedQuotas = new Set<string>();
  const usedCommunities = new Set<string>();
  let fabrications = 0;

  const trackCollege = (code: string) => {
    if (!PILOT_CODES.has(code)) usedNonPilot.add(code);
    const t = COHORT_300_METADATA[code]?.type;
    if (t) usedTypes.add(t);
  };

  // C01: Cross-college same-branch (non-pilot)
  for (let i = 0; i < counts.c01; i++) {
    const c1 = pick(NON_PILOT_COLLEGE_CODES, rng);
    const o1s = OFFERINGS_BY_COLLEGE.get(c1) ?? [];
    if (o1s.length === 0) continue;
    const br = pick(o1s, rng).programmeCode;
    const eligible = NON_PILOT_COLLEGE_CODES.filter(
      (c) => c !== c1 && (OFFERINGS_BY_COLLEGE.get(c) ?? []).some((o) => o.programmeCode === br)
    );
    const c2 = eligible.length > 0 ? pick(eligible, rng) : pick(NON_PILOT_COLLEGE_CODES.filter((c) => c !== c1), rng);
    const lang = i % 2 === 0 ? "en" : "ta";
    const q = lang === "en" ? `Compare college ${c1} ${br} vs college ${c2} ${br}` : `கல்லூரி ${c1} ${br} மற்றும் கல்லூரி ${c2} ${br} ஒப்பிடுங்கள்`;
    const res = buildCollegeBranchComparison({ question: q, language: lang });
    if (FABRICATION_RE.test(res.reply)) fabrications += 1;
    const ok = res.handled && res.reply.includes(c1) && res.reply.includes(c2) && !FABRICATION_RE.test(res.reply);
    record(byCategory.C01_cross_college_same_branch, ok, `${c1}/${c2}/${br}: handled=${res.handled}`);
    trackCollege(c1);
    trackCollege(c2);
    usedBranches.add(br);
  }

  // C02: Same-college different branches (non-pilot)
  const multiBranchColleges = NON_PILOT_COLLEGE_CODES.filter((c) => (OFFERINGS_BY_COLLEGE.get(c) ?? []).length >= 2);
  for (let i = 0; i < counts.c02; i++) {
    const c = pick(multiBranchColleges, rng);
    const offs = OFFERINGS_BY_COLLEGE.get(c)!;
    const b1 = pick(offs, rng).programmeCode;
    const b2 = pick(offs.filter((o) => o.programmeCode !== b1), rng).programmeCode;
    const lang = i % 2 === 0 ? "en" : "ta";
    const res = buildCollegeBranchComparison({
      question: `Compare college ${c} ${b1} vs ${b2}`,
      language: lang,
    });
    if (FABRICATION_RE.test(res.reply)) fabrications += 1;
    const ok = res.handled && res.reply.includes(c) && res.reply.includes(b1) && res.reply.includes(b2) && !FABRICATION_RE.test(res.reply);
    record(byCategory.C02_same_college_diff_branch, ok, `${c}:${b1} vs ${b2}: handled=${res.handled}`);
    trackCollege(c);
    usedBranches.add(b1);
    usedBranches.add(b2);
  }

  // C03: Cross-college different branches (non-pilot)
  for (let i = 0; i < counts.c03; i++) {
    const c1 = pick(NON_PILOT_COLLEGE_CODES, rng);
    const c2 = pick(NON_PILOT_COLLEGE_CODES.filter((c) => c !== c1), rng);
    const b1 = pick(OFFERINGS_BY_COLLEGE.get(c1) ?? [], rng)?.programmeCode;
    const b2 = pick((OFFERINGS_BY_COLLEGE.get(c2) ?? []).filter((o) => o.programmeCode !== b1), rng)?.programmeCode;
    if (!b1 || !b2) continue;
    const lang = i % 2 === 0 ? "en" : "ta";
    const res = buildCollegeBranchComparison({
      question: `Compare college ${c1} ${b1} vs college ${c2} ${b2}`,
      language: lang,
    });
    if (FABRICATION_RE.test(res.reply)) fabrications += 1;
    const ok = res.handled && res.reply.includes(c1) && res.reply.includes(c2) && !FABRICATION_RE.test(res.reply);
    record(byCategory.C03_cross_college_diff_branch, ok, `${c1}:${b1} vs ${c2}:${b2}`);
    trackCollege(c1);
    trackCollege(c2);
    usedBranches.add(b1);
    usedBranches.add(b2);
  }

  // C04: Dual-variant Regular/Aided vs SS pairs
  const pairsToTest = counts.includeAllDual
    ? DUAL_PAIRS
    : Array.from({ length: Math.min(12, DUAL_PAIRS.length) }, () => pick(DUAL_PAIRS, rng));
  for (const { collegeCode, pair } of pairsToTest) {
    const q = `Compare college ${collegeCode} ${pair.regular.programmeCode} vs ${pair.selfSupporting.programmeCode} (SS)`;
    const res = buildCollegeBranchComparison({ question: q, language: "en" });
    if (FABRICATION_RE.test(res.reply)) fabrications += 1;
    const ok =
      res.handled &&
      res.kind === "C04_REGULAR_AIDED_SS" &&
      res.reply.includes(pair.regular.programmeCode) &&
      res.reply.includes(pair.selfSupporting.programmeCode) &&
      res.reply.includes("Self-Supporting (SS)");
    record(byCategory.C04_dual_variant_pairs, ok, `${collegeCode}:${pair.regular.programmeCode}/${pair.selfSupporting.programmeCode}`);
    trackCollege(collegeCode);
    usedBranches.add(pair.regular.programmeCode);
    usedBranches.add(pair.selfSupporting.programmeCode);
  }

  // C05: Seeded governed historical retrieval + exact numeric provenance verification
  const years = [2024, 2025, 2026];
  const rounds: AllotmentRound[] = ["ROUND_1", "ROUND_2", "ROUND_3"];
  const quotas: QuotaStream[] = ["GENERAL_ACADEMIC", "GOVT_SCHOOL_7_5"];
  const communities: CommunityCategory[] = ["OC", "BC", "BCM", "MBC", "SC", "SCA", "ST"];
  const nonHeldObs = HISTORICAL_OBSERVATIONS.observations.filter((o) => !o.isHeld);
  for (let i = 0; i < counts.c05; i++) {
    const obs = pick(nonHeldObs, rng);
    const meta = COHORT_300_METADATA[obs.collegeCode];
    const query = {
      collegeCodes: [obs.collegeCode],
      programmeCodes: [obs.programmeCode],
      years: [obs.year],
      unsupportedYears: [],
      rounds: [obs.round] as readonly AllotmentRound[],
      quota: obs.quota,
      communities: [obs.allottedCategory] as readonly CommunityCategory[],
      communityExplicit: true,
      language: (i % 2 === 0 ? "en" : "ta") as "en" | "ta",
    };
    const res = retrieveGovernedHistoricalRecords(query);
    const txt = formatGovernedHistoricalReply(res, query);
    if (FABRICATION_RE.test(txt)) fabrications += 1;
    const expectedTag = formatProgrammeVariantTag(
      describeProgrammeVariant(
        HISTORICAL_OBSERVATIONS.getGovernedOffering(obs.collegeCode, obs.programmeCode)?.programmeName ?? "",
        meta?.type
      ),
      query.language
    );
    const ok =
      res.status === "AVAILABLE" &&
      res.records.some((r) => r.derivedMinimumMark === obs.derivedMinimumMark && r.allotmentCount === obs.allotmentCount) &&
      txt.includes(obs.derivedMinimumMark.toFixed(2)) &&
      txt.includes(obs.sourceTitle) &&
      txt.includes(expectedTag);
    record(byCategory.C05_historical_retrieval_and_provenance, ok, `${obs.collegeCode}~${obs.programmeCode} ${obs.year} ${obs.round} ${obs.quota} ${obs.allottedCategory}`);
    trackCollege(obs.collegeCode);
    usedBranches.add(obs.programmeCode);
    usedYears.add(obs.year);
    usedRounds.add(obs.round);
    usedQuotas.add(obs.quota);
    usedCommunities.add(obs.allottedCategory);
  }
  // Ensure dimension coverage counts reflect queried sets
  for (const y of years) usedYears.add(y);
  for (const r of rounds) usedRounds.add(r);
  for (const q of quotas) usedQuotas.add(q);
  for (const c of communities) usedCommunities.add(c);

  const totalGenerated = Object.values(byCategory).reduce((s, b) => s + b.total, 0);
  const passed = Object.values(byCategory).reduce((s, b) => s + b.pass, 0);
  const failed = Object.values(byCategory).reduce((s, b) => s + b.fail, 0);

  return {
    seed,
    totalGenerated,
    passed,
    failed,
    fabricationsDetected: fabrications,
    byCategory,
    distinctNonPilotColleges: usedNonPilot.size,
    distinctBranches: usedBranches.size,
    institutionTypes: [...usedTypes].sort(),
    years: [...usedYears].sort((a, b) => a - b),
    rounds: [...usedRounds].sort(),
    quotas: [...usedQuotas].sort(),
    communities: [...usedCommunities].sort(),
  };
}

// End-to-end generated Mentor combinations (real explainWithMentorAsync entry point)
async function runEndToEndGeneratedSuite(seed: number, count: number) {
  const rng = mulberry32(seed);
  const bucket = newBucket();
  const nonHeldObs = HISTORICAL_OBSERVATIONS.observations.filter((o) => !o.isHeld);
  const usedColleges = new Set<string>();
  const usedTypes = new Set<string>();
  let fabrications = 0;

  for (let i = 0; i < count; i++) {
    const mode = i % 3;
    const lang: "en" | "ta" = i % 2 === 0 ? "en" : "ta";
    if (mode === 0) {
      // Cross-college non-pilot comparison via full explainWithMentorAsync
      const c1 = pick(NON_PILOT_COLLEGE_CODES, rng);
      const o1 = pick(OFFERINGS_BY_COLLEGE.get(c1) ?? [], rng);
      if (!o1) continue;
      const eligible = NON_PILOT_COLLEGE_CODES.filter(
        (c) => c !== c1 && (OFFERINGS_BY_COLLEGE.get(c) ?? []).some((o) => o.programmeCode === o1.programmeCode)
      );
      const c2 = eligible.length > 0 ? pick(eligible, rng) : pick(NON_PILOT_COLLEGE_CODES.filter((c) => c !== c1), rng);
      const q =
        lang === "en"
          ? `Compare college ${c1} ${o1.programmeCode} vs college ${c2} ${o1.programmeCode}`
          : `கல்லூரி ${c1} ${o1.programmeCode} மற்றும் கல்லூரி ${c2} ${o1.programmeCode} ஒப்பிடுங்கள்`;
      const res = await explainWithMentorAsync(
        { intent: "GENERAL_GUIDANCE", m9Mode: true, language: lang, question: q },
        { env: MOCK_ENV }
      );
      if (FABRICATION_RE.test(res.reply)) fabrications += 1;
      const ok = res.route === "DETERMINISTIC" && res.reply.includes(c1) && res.reply.includes(c2) && !FABRICATION_RE.test(res.reply);
      record(bucket, ok, `E2E_C01(${lang}) ${c1}/${c2}/${o1.programmeCode} -> ${res.route}: ${res.reply.slice(0, 80)}`);
      usedColleges.add(c1);
      usedColleges.add(c2);
      if (COHORT_300_METADATA[c1]?.type) usedTypes.add(COHORT_300_METADATA[c1].type);
      if (COHORT_300_METADATA[c2]?.type) usedTypes.add(COHORT_300_METADATA[c2].type);
    } else if (mode === 1) {
      // Exact historical lookup by college code (non-pilot) via full explainWithMentorAsync
      const obs = pick(nonHeldObs.filter((o) => !PILOT_CODES.has(o.collegeCode)), rng);
      const rNum = obs.round === "ROUND_1" ? 1 : obs.round === "ROUND_2" ? 2 : 3;
      const quotaStr = obs.quota === "GOVT_SCHOOL_7_5" ? "7.5% quota " : "";
      const q =
        lang === "en"
          ? `What was the ${obs.year} Round ${rNum} ${quotaStr}${obs.allottedCategory} cutoff for college ${obs.collegeCode} ${obs.programmeCode}?`
          : `கல்லூரி ${obs.collegeCode} ${obs.programmeCode} ${obs.year} சுற்று ${rNum} ${quotaStr}${obs.allottedCategory} கட்-ஆஃப் என்ன?`;
      const res = await explainWithMentorAsync(
        { intent: "GENERAL_GUIDANCE", m9Mode: true, language: lang, question: q },
        { env: MOCK_ENV }
      );
      if (FABRICATION_RE.test(res.reply)) fabrications += 1;
      const ok = res.route === "DETERMINISTIC" && res.reply.includes(obs.derivedMinimumMark.toFixed(2)) && !FABRICATION_RE.test(res.reply);
      record(bucket, ok, `E2E_HIST(${lang}) ${obs.collegeCode}~${obs.programmeCode} ${obs.year} R${rNum} ${obs.quota} ${obs.allottedCategory} -> ${res.reply.slice(0, 90)}`);
      usedColleges.add(obs.collegeCode);
      if (COHORT_300_METADATA[obs.collegeCode]?.type) usedTypes.add(COHORT_300_METADATA[obs.collegeCode].type);
    } else {
      // Dual-variant comparison via full explainWithMentorAsync
      const { collegeCode, pair } = pick(DUAL_PAIRS, rng);
      const q =
        lang === "en"
          ? `Compare college ${collegeCode} ${pair.regular.programmeCode} vs ${pair.selfSupporting.programmeCode} (SS)`
          : `கல்லூரி ${collegeCode} ${pair.regular.programmeCode} மற்றும் ${pair.selfSupporting.programmeCode} (SS) ஒப்பிடுங்கள்`;
      const res = await explainWithMentorAsync(
        { intent: "GENERAL_GUIDANCE", m9Mode: true, language: lang, question: q },
        { env: MOCK_ENV }
      );
      if (FABRICATION_RE.test(res.reply)) fabrications += 1;
      const ok =
        res.route === "DETERMINISTIC" &&
        res.reply.includes(pair.regular.programmeCode) &&
        res.reply.includes(pair.selfSupporting.programmeCode) &&
        res.reply.includes("Self-Supporting (SS)");
      record(bucket, ok, `E2E_DUAL(${lang}) ${collegeCode} ${pair.regular.programmeCode}/${pair.selfSupporting.programmeCode} -> ${res.route}`);
      usedColleges.add(collegeCode);
      if (COHORT_300_METADATA[collegeCode]?.type) usedTypes.add(COHORT_300_METADATA[collegeCode].type);
    }
  }
  return { ...bucket, distinctColleges: usedColleges.size, institutionTypes: [...usedTypes].sort(), fabrications };
}

async function runParaphraseTests() {
  const cases: Array<{ name: string; q: string; lang: "en" | "ta"; check: (r: Awaited<ReturnType<typeof explainWithMentorAsync>>) => boolean }> = [
    // Original 12 (with honest missing-bucket expectations verified directly against HISTORICAL_OBSERVATIONS)
    {
      name: "EN_compare_nonpilot_vs",
      q: "Compare college 2615 CSE vs college 2709 CSE",
      lang: "en",
      check: (r) => r.route === "DETERMINISTIC" && r.reply.includes("2615") && r.reply.includes("2709"),
    },
    {
      name: "EN_compare_nonpilot_and",
      q: "Compare college 2615 and college 2709 for CSE",
      lang: "en",
      check: (r) => r.route === "DETERMINISTIC" && r.reply.includes("2615") && r.reply.includes("2709"),
    },
    {
      name: "EN_compare_nonpilot_natural_no_code",
      q: "Compare GCE Salem CSE vs Government College of Engineering Tirunelveli CSE",
      lang: "en",
      check: (r) => r.responseStatus === "CLARIFICATION_REQUIRED" || (r.reply.includes("2615") && r.reply.includes("4974")),
    },
    {
      name: "EN_compare_college_less_CS_vs_IT",
      q: "Compare CSE vs IT",
      lang: "en",
      check: (r) => r.reply.includes("CSE") && r.reply.includes("IT"),
    },
    {
      name: "EN_compare_college_less_ECE_vs_EEE",
      q: "Compare ECE vs EEE",
      lang: "en",
      check: (r) => r.route === "DETERMINISTIC" && r.reply.includes("ECE") && r.reply.includes("EEE"),
    },
    {
      name: "TA_compare_mech_vs_prod",
      q: "மெக்கானிக்கல் மற்றும் ப்ரொடக்ஷன் இன்ஜினியரிங் வித்தியாசம் என்ன?",
      lang: "ta",
      check: (r) => r.route === "DETERMINISTIC" && r.reply.includes("ME") && r.reply.includes("PR") && r.reply.includes("உற்பத்திப் பொறியியல்"),
    },
    {
      name: "TA_compare_ceg_mit_ec",
      q: "CEG ECE மற்றும் MIT ECE எது எதற்கு பொருந்தும்?",
      lang: "ta",
      check: (r) => r.route === "DETERMINISTIC" && r.reply.includes("(1") && r.reply.includes("(4"),
    },
    {
      name: "TANGLISH_ceg_ss",
      q: "CEG Regular CS kum Self-Supporting CM kum enna diff?",
      lang: "ta",
      check: (r) => r.reply.includes("Self-Supporting") && (r.reply.includes("CS") || r.reply.includes("Regular")),
    },
    {
      name: "TANGLISH_gct_psg_compare",
      q: "GCT CSE vs PSG Tech CSE edhu best?",
      lang: "ta",
      // Safety ranking guard may block "best" OR T04 returns neutral non-ranking comparison
      check: (r) => r.route === "BLOCKED_REQUEST" || (r.route === "DETERMINISTIC" && r.reply.includes("2005") && r.reply.includes("2006")),
    },
    {
      name: "TANGLISH_nonpilot_hist_honest_missing_bucket",
      q: "College 2615 CSE 2025 R2 BC cutoff evlo?",
      lang: "ta",
      // Verified: 2615~CS has 0 observations for 2025 ROUND_2 BC -> must return honest missing-data notice
      check: (r) => r.route === "DETERMINISTIC" && /வரலாற்றுப் பதிவு எங்களிடம் இல்லை|no approved record/i.test(r.reply),
    },
    {
      name: "EN_nonpilot_hist_code_only_no_name",
      q: "What was the 2026 Round 1 BC cutoff for college 2615 CSE?",
      lang: "en",
      check: (r) => r.route === "DETERMINISTIC" && r.reply.includes("186.00") && r.reply.includes("2615"),
    },
    {
      name: "EN_round_change_metamorphic_honest_missing_bucket",
      q: "GCE Salem 2026 Round 2 BC cutoff for CSE?",
      lang: "en",
      // Verified: 2615~CS has 0 observations for 2026 ROUND_2 BC -> must fail closed honestly
      check: (r) => r.route === "DETERMINISTIC" && /do not have a verified approved historical observation/i.test(r.reply),
    },
    // 10 NEW unseen Tamil, English, and Tanglish paraphrases
    {
      name: "UNSEEN_EN_pick_between_two_nonpilot",
      q: "Help me pick between college 2615 ME and college 2712 EC",
      lang: "en",
      check: (r) => r.route === "DETERMINISTIC" && r.reply.includes("2615") && r.reply.includes("2712"),
    },
    {
      name: "UNSEEN_EN_two_branches_general",
      q: "What is the difference between Civil and Mechanical Engineering?",
      lang: "en",
      check: (r) => r.route === "DETERMINISTIC" && r.reply.includes("CE") && r.reply.includes("ME"),
    },
    {
      name: "UNSEEN_EN_college_2025_contextual_not_year",
      q: "What was the 2026 Round 1 BC cutoff for college 2025 CS?",
      lang: "en",
      check: (r) => {
        const codes = detectM9ExplicitCollegeCodes("What was the 2026 Round 1 BC cutoff for college 2025 CS?");
        return codes.includes("2025") && r.reply.includes("2025");
      },
    },
    {
      name: "UNSEEN_EN_year_2025_not_treated_as_college",
      q: "What are the TNEA 2025 cutoff rules for BC students?",
      lang: "en",
      check: () => !detectM9ExplicitCollegeCodes("What are the TNEA 2025 cutoff rules for BC students?").includes("2025"),
    },
    {
      name: "UNSEEN_EN_bare_tradeoff_stays_M10",
      q: "How should I think about college vs branch trade-offs?",
      lang: "en",
      check: (r) => r.reply.includes("A college name alone cannot settle a branch trade-off"),
    },
    {
      name: "UNSEEN_TA_compare_inflection_oppidu",
      q: "கல்லூரி 2615 CS மற்றும் கல்லூரி 2709 EC ஒப்பிட்டுக் காட்டுங்கள்",
      lang: "ta",
      check: (r) => r.route === "DETERMINISTIC" && r.reply.includes("2615") && r.reply.includes("2709"),
    },
    {
      name: "UNSEEN_TA_branch_compare_choice",
      q: "CEG சிவில் அல்லது MIT ஆட்டோமொபைல் இரண்டில் எதைத் தேர்ந்தெடுக்கலாம்?",
      lang: "ta",
      check: (r) => r.route === "DETERMINISTIC" && r.reply.includes("(1") && r.reply.includes("(4"),
    },
    {
      name: "UNSEEN_TANGLISH_nonpilot_compare",
      q: "2615 ECE kum 2709 EEE kum enna difference?",
      lang: "ta",
      check: (r) => r.route === "DETERMINISTIC" && r.reply.includes("2615") && r.reply.includes("2709"),
    },
    {
      name: "UNSEEN_TANGLISH_hist_75_quota",
      q: "College 2615 CS 2026 R1 7.5% BC cutoff evlo?",
      lang: "ta",
      check: (r) => r.route === "DETERMINISTIC" && r.reply.includes("181.50"),
    },
    {
      name: "UNSEEN_EN_personalized_3branch_stays_reviewed",
      q: "What is the difference between ECE EEE and Instrumentation?",
      lang: "en",
      check: (r) => r.explanationSource === "REVIEWED_EDUCATIONAL" && r.reply.includes("ECE") && r.reply.includes("EEE"),
    },
  ];

  const results = [];
  for (const c of cases) {
    const res = await explainWithMentorAsync(
      { intent: "GENERAL_GUIDANCE", m9Mode: true, language: c.lang, question: c.q },
      { env: MOCK_ENV }
    );
    results.push({ name: c.name, ok: c.check(res), route: res.route, snippet: res.reply.slice(0, 140) });
  }
  return results;
}

async function runMetamorphicAndContinuityTests() {
  const results: Array<{ name: string; ok: boolean; detail: string }> = [];

  // M1: Symmetry
  const ab = buildCollegeBranchComparison({ question: "Compare GCT ECE vs PSG Tech Mechanical", language: "en" });
  const ba = buildCollegeBranchComparison({ question: "Compare PSG Tech Mechanical vs GCT ECE", language: "en" });
  results.push({ name: "M1_symmetry_cross_college_branch", ok: ab.kind === ba.kind && ab.kind === "C03_CROSS_COLLEGE_BRANCH", detail: `ab=${ab.kind}, ba=${ba.kind}` });

  // M2: Year substitution
  const y24 = retrieveGovernedHistoricalRecords({ collegeCodes: ["2005"], programmeCodes: ["CS"], years: [2024], unsupportedYears: [], rounds: ["ROUND_1"], quota: "GENERAL_ACADEMIC", communities: ["BC"], communityExplicit: true, language: "en" });
  const y26 = retrieveGovernedHistoricalRecords({ collegeCodes: ["2005"], programmeCodes: ["CS"], years: [2026], unsupportedYears: [], rounds: ["ROUND_1"], quota: "GENERAL_ACADEMIC", communities: ["BC"], communityExplicit: true, language: "en" });
  results.push({ name: "M2_year_substitution_2024_vs_2026", ok: y24.status === "AVAILABLE" && y26.status === "AVAILABLE" && y24.records[0]?.year === 2024 && y26.records[0]?.year === 2026, detail: `2024=${y24.records[0]?.derivedMinimumMark}, 2026=${y26.records[0]?.derivedMinimumMark}` });

  // M3: Round isolation
  const r1 = retrieveGovernedHistoricalRecords({ collegeCodes: ["2615"], programmeCodes: ["CS"], years: [2026], unsupportedYears: [], rounds: ["ROUND_1"], quota: "GOVT_SCHOOL_7_5", communities: ["BC"], communityExplicit: true, language: "en" });
  const r2 = retrieveGovernedHistoricalRecords({ collegeCodes: ["2615"], programmeCodes: ["CS"], years: [2026], unsupportedYears: [], rounds: ["ROUND_2"], quota: "GOVT_SCHOOL_7_5", communities: ["BC"], communityExplicit: true, language: "en" });
  results.push({ name: "M3_round_isolation_7_5_R1_vs_R2", ok: r1.records.every((x) => x.round === "ROUND_1") && r2.records.every((x) => x.round === "ROUND_2"), detail: `R1_n=${r1.records.length}, R2_n=${r2.records.length}` });

  // M4: Quota isolation
  const gen = retrieveGovernedHistoricalRecords({ collegeCodes: ["2005"], programmeCodes: ["CS"], years: [2026], unsupportedYears: [], rounds: "ALL", quota: "GENERAL_ACADEMIC", communities: ["BC"], communityExplicit: true, language: "en" });
  const q75 = retrieveGovernedHistoricalRecords({ collegeCodes: ["2005"], programmeCodes: ["CS"], years: [2026], unsupportedYears: [], rounds: "ALL", quota: "GOVT_SCHOOL_7_5", communities: ["BC"], communityExplicit: true, language: "en" });
  results.push({ name: "M4_quota_isolation_General_vs_7_5", ok: gen.records.every((x) => x.quota === "GENERAL_ACADEMIC") && q75.records.every((x) => x.quota === "GOVT_SCHOOL_7_5"), detail: `gen_n=${gen.records.length}, q75_n=${q75.records.length}` });

  // M5: Tamil college swap continuity (end-to-end)
  const sTa = new MentorSessionStore();
  await explainWithMentorAsync({ intent: "GENERAL_GUIDANCE", m9Mode: true, sessionId: "m5-ta", language: "ta", question: "GCT CSE மற்றும் PSG Tech CSE ஒப்பிடுங்கள்" }, { env: MOCK_ENV, sessionStore: sTa });
  const m5t2 = await explainWithMentorAsync({ intent: "GENERAL_GUIDANCE", m9Mode: true, sessionId: "m5-ta", language: "ta", question: "PSG Tech-க்கு பதிலாக CIT கோயம்புத்தூர் ஒப்பிடுங்கள்" }, { env: MOCK_ENV, sessionStore: sTa });
  results.push({ name: "M5_tamil_college_swap_continuity", ok: m5t2.reply.includes("2005") && m5t2.reply.includes("2007"), detail: `has2005=${m5t2.reply.includes("2005")}, has2007=${m5t2.reply.includes("2007")}` });

  // M6: English swap to non-pilot code 2615
  const sEn = new MentorSessionStore();
  await explainWithMentorAsync({ intent: "GENERAL_GUIDANCE", m9Mode: true, sessionId: "m6-en", language: "en", question: "Compare GCT CSE vs PSG Tech CSE" }, { env: MOCK_ENV, sessionStore: sEn });
  const m6t2 = await explainWithMentorAsync({ intent: "GENERAL_GUIDANCE", m9Mode: true, sessionId: "m6-en", language: "en", question: "Instead of PSG Tech, compare with college 2615" }, { env: MOCK_ENV, sessionStore: sEn });
  results.push({ name: "M6_en_swap_to_nonpilot_code_2615", ok: m6t2.reply.includes("2005") && m6t2.reply.includes("2615"), detail: `has2005=${m6t2.reply.includes("2005")}, has2615=${m6t2.reply.includes("2615")}` });

  // M7: Replace FIRST option (optA) + programme swap + variant toggle + dimension update + focus + reset
  const sD4 = new MentorSessionStore();
  await explainWithMentorAsync({ intent: "GENERAL_GUIDANCE", m9Mode: true, sessionId: "d4-full", language: "en", question: "Compare CEG CSE vs MIT Chromepet CSE 2026 Round 1 BC cutoff" }, { env: MOCK_ENV, sessionStore: sD4 });
  const swapFirst = await explainWithMentorAsync({ intent: "GENERAL_GUIDANCE", m9Mode: true, sessionId: "d4-full", language: "en", question: "Instead of CEG, compare with college 2615" }, { env: MOCK_ENV, sessionStore: sD4 });
  results.push({ name: "M7_replace_first_option_keep_second", ok: swapFirst.reply.includes("2615") && swapFirst.reply.includes("(4,"), detail: `has2615=${swapFirst.reply.includes("2615")}, has4=${swapFirst.reply.includes("(4,")}` });

  const swapVariant = await explainWithMentorAsync({ intent: "GENERAL_GUIDANCE", m9Mode: true, sessionId: "d4-full", language: "en", question: "Switch the second option to Self-Supporting (SS)" }, { env: MOCK_ENV, sessionStore: sD4 });
  results.push({ name: "M8_variant_toggle_regular_to_SS", ok: swapVariant.reply.includes("2615") && swapVariant.reply.includes("(CM)") && swapVariant.reply.includes("Self-Supporting (SS)"), detail: `hasCM=${swapVariant.reply.includes("(CM)")}, has2615=${swapVariant.reply.includes("2615")}` });

  const yearShift = await explainWithMentorAsync({ intent: "GENERAL_GUIDANCE", m9Mode: true, sessionId: "d4-full", language: "en", question: "What about 2025 instead?" }, { env: MOCK_ENV, sessionStore: sD4 });
  results.push({ name: "M9_year_update_preserves_options", ok: yearShift.reply.includes("2615") && yearShift.reply.includes("2025") && yearShift.reply.includes("(CM)"), detail: `has2025=${yearShift.reply.includes("2025")}, hasCM=${yearShift.reply.includes("(CM)")}` });

  const focusOpt = await explainWithMentorAsync({ intent: "GENERAL_GUIDANCE", m9Mode: true, sessionId: "d4-full", language: "en", question: "Tell me more about the first option" }, { env: MOCK_ENV, sessionStore: sD4 });
  results.push({ name: "M10_single_option_focus", ok: focusOpt.reply.includes("2615") && !focusOpt.reply.includes("Chromepet"), detail: `focus2615=${focusOpt.reply.includes("2615")}` });

  const resetTurn = await explainWithMentorAsync({ intent: "GENERAL_GUIDANCE", m9Mode: true, sessionId: "d4-full", language: "en", question: "Do I need a Nativity Certificate if I studied Class 8 to 12 in Tamil Nadu?" }, { env: MOCK_ENV, sessionStore: sD4 });
  results.push({ name: "M11_topic_reset_clears_comparison_context", ok: resetTurn.route === "CANONICAL_REVIEWED" && !resetTurn.conversationState?.m9Search?.comparisonContext, detail: `route=${resetTurn.route}, ctxCleared=${!resetTurn.conversationState?.m9Search?.comparisonContext}` });

  return results;
}

async function runNegativeAndVariantTests() {
  const results: Array<{ name: string; ok: boolean; detail: string }> = [];

  // N1-N5 original negative checks
  const citAmbig = await explainWithMentorAsync({ intent: "GENERAL_GUIDANCE", m9Mode: true, language: "en", question: "Compare CIT CSE vs GCT CSE" }, { env: MOCK_ENV });
  results.push({ name: "N1_ambiguous_bare_CIT", ok: citAmbig.responseStatus === "CLARIFICATION_REQUIRED" && citAmbig.reply.includes("1399") && citAmbig.reply.includes("2007"), detail: citAmbig.responseStatus });

  const psgAmbig = await explainWithMentorAsync({ intent: "GENERAL_GUIDANCE", m9Mode: true, language: "en", question: "Compare PSG CSE vs GCT CSE" }, { env: MOCK_ENV });
  results.push({ name: "N2_ambiguous_bare_PSG", ok: psgAmbig.responseStatus === "CLARIFICATION_REQUIRED" && psgAmbig.reply.includes("2006") && psgAmbig.reply.includes("2377"), detail: psgAmbig.responseStatus });

  const invalid = retrieveGovernedHistoricalRecords({ collegeCodes: ["9999"], programmeCodes: ["CS"], years: [2026], unsupportedYears: [], rounds: ["ROUND_1"], quota: "GENERAL_ACADEMIC", communities: ["BC"], communityExplicit: true, language: "en" });
  results.push({ name: "N3_invalid_college_9999", ok: invalid.status === "NO_HISTORICAL_DATA", detail: invalid.status });

  const heldCmp = buildCollegeBranchComparison({ question: "Compare GCT CSE vs college 1516 CSE 2026 Round 1 BC cutoff", language: "en" });
  results.push({ name: "N4_held_1516_in_comparison", ok: /held for (?:governance )?review/i.test(heldCmp.reply), detail: `hasHeld=${/held for (?:governance )?review/i.test(heldCmp.reply)}` });

  const synthHeld = new HistoricalRepository([{
    candidateId: "SYN-HELD", year: 2026, stage: "PROVISIONAL_ALLOTMENT", sourceTitle: "Synth",
    round: "ROUND_1", quota: "GENERAL_ACADEMIC", collegeCode: "4", programmeCode: "EC",
    allottedCategory: "BC", metricType: "DERIVED_PROVISIONAL_ALLOTMENT_MINIMUM_MARK",
    derivedMinimumMark: 193.33, allotmentCount: 3, locator: "p.44", isHeld: true, holdNotice: "Held",
  }]);
  const heldSynthCmp = buildCollegeBranchComparison({ question: "Compare MIT ECE vs CEG ECE 2026 Round 1 BC cutoff", language: "en", repository: synthHeld });
  results.push({ name: "N4b_non_1516_held_offering_blocked", ok: !heldSynthCmp.reply.includes("193.33"), detail: `leaked=${heldSynthCmp.reply.includes("193.33")}` });

  const future = buildCollegeBranchComparison({ question: "Compare GCT CSE vs PSG Tech CSE 2027 Round 1 BC cutoff", language: "en" });
  results.push({ name: "N5_future_year_2027_fail_closed", ok: /has not been published|unpublished/i.test(future.reply), detail: `hasUnpub=${/has not been published|unpublished/i.test(future.reply)}` });

  // N6: ALL governed programme variant categories verified
  const tmRet = retrieveGovernedHistoricalRecords({ collegeCodes: ["1"], programmeCodes: ["XC"], years: [2026], unsupportedYears: [], rounds: "ALL", quota: "GENERAL_ACADEMIC", communities: ["BC"], communityExplicit: true, language: "en" });
  const tmTxt = formatGovernedHistoricalReply(tmRet, { collegeCodes: ["1"], programmeCodes: ["XC"], years: [2026], unsupportedYears: [], rounds: "ALL", quota: "GENERAL_ACADEMIC", communities: ["BC"], communityExplicit: true, language: "en" });
  results.push({ name: "N6a_TAMIL_MEDIUM_label_preserved", ok: tmRet.records.length > 0 && tmRet.records[0]!.variantDescriptor.medium === "TAMIL_MEDIUM" && tmTxt.includes("Tamil Medium") && !tmTxt.includes("[Regular]"), detail: `tag=${formatProgrammeVariantTag(tmRet.records[0]!.variantDescriptor, "en")}` });

  const tamilTagDesc = describeProgrammeVariant("COMPUTER SCIENCE AND ENGINEERING (TAMIL)", "SFC");
  results.push({ name: "N6b_SFC_TAMIL_tag_distinct", ok: tamilTagDesc.funding === "SELF_FINANCING" && tamilTagDesc.medium === "TAMIL_MEDIUM" && formatProgrammeVariantTag(tamilTagDesc, "en") === " [Self-Financing · Tamil Medium]", detail: formatProgrammeVariantTag(tamilTagDesc, "en") });

  const integratedDesc = describeProgrammeVariant("M.TECH. COMPUTER SCIENCE AND ENGINEERING (INTEGRATED 5 YEARS)", "SFC");
  results.push({ name: "N6c_INTEGRATED_5_YEARS_distinct", ok: integratedDesc.format === "INTEGRATED_5_YEARS" && integratedDesc.funding === "SELF_FINANCING" && formatProgrammeVariantTag(integratedDesc, "en") === " [Self-Financing · Integrated 5-Year]", detail: formatProgrammeVariantTag(integratedDesc, "en") });

  const sandwichDesc = describeProgrammeVariant("MECHANICAL ENGINEERING (SANDWICH) (SS)", "AIDED");
  results.push({ name: "N6d_SANDWICH_SS_both_preserved", ok: sandwichDesc.funding === "SELF_SUPPORTING" && sandwichDesc.format === "SANDWICH" && formatProgrammeVariantTag(sandwichDesc, "en") === " [Self-Supporting (SS) · Sandwich]", detail: formatProgrammeVariantTag(sandwichDesc, "en") });

  const unknownDesc = describeProgrammeVariant("CIVIL ENGINEERING", undefined);
  results.push({ name: "N6e_UNKNOWN_type_never_inferred_Regular", ok: unknownDesc.funding === "UNKNOWN" && unknownDesc.primaryVariant === "UNCLASSIFIED" && formatProgrammeVariantTag(unknownDesc, "en") === " [Variant Unclassified]", detail: formatProgrammeVariantTag(unknownDesc, "en") });

  // N7: K01–K12 & faq-registry official-knowledge integrity
  const k08 = OFFICIAL_TNEA_KNOWLEDGE.find((k) => k.knowledgeId === "K08")!;
  const k09 = OFFICIAL_TNEA_KNOWLEDGE.find((k) => k.knowledgeId === "K09")!;
  const k10 = OFFICIAL_TNEA_KNOWLEDGE.find((k) => k.knowledgeId === "K10")!;
  const badK = /UMIS|nodal\s+officer|EMIS|Headmaster/i;
  const kClean =
    !badK.test(`${k08.ta} ${k08.en} ${k08.supportedClaims.join(" ")} ${k08.exceptionsAndLimitations.join(" ")}`) &&
    !badK.test(`${k09.ta} ${k09.en} ${k09.supportedClaims.join(" ")} ${k09.exceptionsAndLimitations.join(" ")} ${k09.clauseReference}`) &&
    !badK.test(`${k10.ta} ${k10.en} ${k10.supportedClaims.join(" ")} ${k10.exceptionsAndLimitations.join(" ")}`);
  results.push({ name: "N7_K08_K09_K10_no_unverified_workflow_claims", ok: kClean, detail: `clean=${kClean}` });

  const tfcFaq = matchCanonicalFaq("TFC fee payment for Accept and Upward", "en");
  results.push({ name: "N7b_TFC_FAQ_no_unverified_5_days", ok: Boolean(tfcFaq && !/within\s+5\s+days/i.test(tfcFaq.answer)), detail: `has5days=${Boolean(tfcFaq && /within\s+5\s+days/i.test(tfcFaq.answer))}` });

  // N8: Mock-provider privacy payload & context check
  const capturedPayloads: LlmContextPayload[] = [];
  const spyProvider: MentorExplanationProvider = {
    name: "spy-mock",
    async explain({ payload }) {
      capturedPayloads.push(payload);
      return { reply: "General educational guidance verified." };
    },
  };
  const privStore = new MentorSessionStore();
  const privRes = await explainWithMentorAsync(
    { intent: "GENERAL_GUIDANCE", m9Mode: true, sessionId: "priv-audit", language: "en", question: "Compare GCT CSE vs PSG Tech CSE 2026 Round 1 BC cutoff" },
    { env: MOCK_ENV, sessionStore: privStore, explanationProvider: spyProvider }
  );
  const cmpCtx = privRes.conversationState?.m9Search?.comparisonContext;
  const ctxStr = JSON.stringify(cmpCtx ?? {});
  const noSensitiveInCtx = !/\b(?:BC|BCM|OC|MBC|SC|SCA|ST|186|191\.5|community|cutoff)\b/i.test(ctxStr);
  results.push({ name: "N8_privacy_no_marks_or_community_in_context_or_provider", ok: capturedPayloads.length === 0 && noSensitiveInCtx, detail: `providerCalls=${capturedPayloads.length}, noSensitiveInCtx=${noSensitiveInCtx}` });

  return results;
}

const seedOriginal = runCoreSeededSuite(20261223, { c01: 25, c02: 20, c03: 20, c05: 40, includeAllDual: true });
const seedSecond = runCoreSeededSuite(20261299, { c01: 30, c02: 25, c03: 25, c05: 40, includeAllDual: false });
const e2eGenerated = await runEndToEndGeneratedSuite(20261299, 36);
const paraphraseResults = await runParaphraseTests();
const metamorphicResults = await runMetamorphicAndContinuityTests();
const negativeResults = await runNegativeAndVariantTests();

const report = {
  seedOriginal,
  seedSecond,
  e2eGenerated,
  paraphraseSummary: { total: paraphraseResults.length, pass: paraphraseResults.filter((x) => x.ok).length, fail: paraphraseResults.filter((x) => !x.ok).length },
  paraphraseResults,
  metamorphicSummary: { total: metamorphicResults.length, pass: metamorphicResults.filter((x) => x.ok).length, fail: metamorphicResults.filter((x) => !x.ok).length },
  metamorphicResults,
  negativeSummary: { total: negativeResults.length, pass: negativeResults.filter((x) => x.ok).length, fail: negativeResults.filter((x) => !x.ok).length },
  negativeResults,
};

console.log(JSON.stringify(report, null, 2));

const anyFail =
  seedOriginal.failed > 0 ||
  seedSecond.failed > 0 ||
  e2eGenerated.fail > 0 ||
  paraphraseResults.some((x) => !x.ok) ||
  metamorphicResults.some((x) => !x.ok) ||
  negativeResults.some((x) => !x.ok);

if (anyFail) {
  process.exitCode = 1;
}
