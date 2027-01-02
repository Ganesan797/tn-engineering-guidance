import { APPROVED_BRANCH_COPY, isReleasedBranchCopy } from "../m4/branch-copy.ts";
import { getBranchCareerProfile } from "../m4/branch-career-enrichment.ts";
import {
  COHORT_300_METADATA,
  CHENNAI_PUBLIC_UNIV_CAMPUS_CODES,
  matchesCollegeDistrictFilter,
  matchesCollegeTypeFilter,
} from "../m5/cohort-metadata.ts";
import { compareOffering } from "../m5/comparison-engine.ts";
import { HISTORICAL_OBSERVATIONS, HistoricalRepository } from "../m5/historical-data.ts";
import {
  extractExplicitVariantProgrammeCodes,
  extractRequestedRounds,
  extractRequestedYears,
  findOfferingsForDiscipline,
  formatGovernedHistoricalReply,
  normalizeBaseProgrammeName,
  retrieveGovernedHistoricalRecords,
} from "./governed-admission-retrieval.ts";
import { detectTrackBPathwayDomainIds } from "./evidence-registry.ts";
import { toNormalizedMentorText } from "./tamil-language-aliases.ts";
import { updateM9Preferences } from "./m9-preferences.ts";
import type { SupportedLanguage } from "../m5/bilingual-copy.ts";
import type { CommunityCategory, QuotaStream } from "../m5/types.ts";
import type {
  M9ApprovedBranchOverview,
  M9DirectoryCollegeSummary,
  M9EffectiveRequest,
  MentorHistoricalContext,
  MentorSiteAction,
  StudentPreferenceContext,
} from "./types.ts";

export interface M9SubjectMarks {
  readonly maths: number;
  readonly physics: number;
  readonly chemistry: number;
  readonly computedCutoff: string;
}

export interface M9Stage3HandoffSignal {
  readonly cutoff: string | null;
  readonly community: CommunityCategory | null;
  readonly quota: "GOVT_SCHOOL_7_5" | null;
  readonly subjectMarks: M9SubjectMarks | null;
  readonly isRawSubjectMarksQuery: boolean;
  readonly districts: readonly string[];
  readonly explicitCollegeCodes: readonly string[];
  readonly hasAmbiguousCollegeMention: boolean;
  readonly type: "GOVERNMENT" | "AIDED" | "SFC" | "UNIVERSITY" | "CONSTITUENT" | null;
  readonly branch: string | null;
  readonly isCutoffOrCommunityQuery: boolean;
  readonly isCollegeFilterQuery: boolean;
}

const VALID_DISTRICTS = new Set(
  Object.values(COHORT_300_METADATA)
    .map((m) => m.district.trim())
    .filter(Boolean)
);

const VALID_BRANCHES = new Set(
  HISTORICAL_OBSERVATIONS.getAllGovernedOfferings().map((o) => o.programmeCode.toUpperCase())
);
const GOVERNED_PROGRAMME_NAMES = (() => {
  const namesByCode = new Map<string, Set<string>>();
  for (const offering of HISTORICAL_OBSERVATIONS.getAllGovernedOfferings()) {
    const names = namesByCode.get(offering.programmeCode.toUpperCase()) ?? new Set<string>();
    names.add(offering.programmeName);
    namesByCode.set(offering.programmeCode.toUpperCase(), names);
  }
  return namesByCode;
})();

const DISTRICT_PATTERNS: readonly { district: string; taLabel: string; pattern: RegExp }[] = [
  { district: "Chennai", taLabel: "சென்னை", pattern: /\b(?:chennai|madras)\b|சென்னை/i },
  { district: "Coimbatore", taLabel: "கோவை", pattern: /\b(?:coimbatore|kovai|cbe)\b|கோவை|கோயம்புத்தூர(?:்|ில்|ுக்கு|ில)?/i },
  { district: "Madurai", taLabel: "மதுரை", pattern: /\bmadurai\b|மதுரை/i },
  { district: "Tiruchirappalli", taLabel: "திருச்சி", pattern: /\b(?:tiruchirappalli|trichy)\b|திருச்சி/i },
  { district: "Salem", taLabel: "சேலம்", pattern: /\bsalem\b|சேல(?:ம்|த்தில்|த்திற்கு|த்த)/i },
  { district: "Erode", taLabel: "ஈரோடு", pattern: /\berode\b|ஈரோ(?:டு|ட்டில்|ட்ட)/i },
  { district: "Vellore", taLabel: "வேலூர்", pattern: /\bvellore\b|வேலூர(?:்|ில்|ுக்கு)?/i },
  { district: "Thanjavur", taLabel: "தஞ்சாவூர்", pattern: /\bthanjavur\b|தஞ்சாவூர(?:்|ில்|ுக்கு)?/i },
  { district: "Tirunelveli", taLabel: "திருநெல்வேலி", pattern: /\b(?:tirunelveli|nellai)\b|திருநெல்வேலி/i },
  { district: "Kanchipuram", taLabel: "காஞ்சிபுரம்", pattern: /\b(?:kanchipuram|kancheepuram)\b|காஞ்சிபுர(?:ம்|த்தில்|த்த)/i },
  { district: "Chengalpattu", taLabel: "செங்கல்பட்டு", pattern: /\bchengalpattu\b|செங்கல்பட்(?:டு|டில்|ட)/i },
  { district: "Dindigul", taLabel: "திண்டுக்கல்", pattern: /\bdindigul\b|திண்டுக்கல(?:்|லில்|ல)?/i },
  { district: "Namakkal", taLabel: "நாமக்கல்", pattern: /\bnamakkal\b|நாமக்கல(?:்|லில்|ல)?/i },
  { district: "Villupuram", taLabel: "விழுப்புரம்", pattern: /\b(?:viluppuram|villupuram)\b|விழுப்புர(?:ம்|த்தில்|த்த)/i },
  { district: "Thoothukudi", taLabel: "தூத்துக்குடி", pattern: /\bthoothukudi\b|தூத்துக்குடி/i },
  { district: "Krishnagiri", taLabel: "கிருஷ்ணகிரி", pattern: /\bkrishnagiri\b|கிருஷ்ணகிரி/i },
  { district: "Tiruvannamalai", taLabel: "திருவண்ணாமலை", pattern: /\btiruvannamalai\b|திருவண்ணாமலை/i },
  { district: "Cuddalore", taLabel: "கடலூர்", pattern: /\bcuddalore\b|கடலூர(?:்|ில்|ுக்கு)?/i },
  { district: "Virudhunagar", taLabel: "விருதுநகர்", pattern: /\bvirudhunagar\b|விருதுநகர(?:்|ில்|ுக்கு)?/i },
  { district: "Kanniyakumari", taLabel: "கன்னியாகுமரி", pattern: /\b(?:kanniyakumari|kanyakumari)\b|கன்னியாகுமரி/i },
];

const DISTRICT_TA_MAP = new Map(DISTRICT_PATTERNS.map((d) => [d.district, d.taLabel]));

const PRECOMPILED_COLLEGE_MATCHERS: readonly {
  readonly code: string;
  readonly needle: string;
  readonly regex: RegExp;
}[] = (() => {
  const list: { code: string; needle: string; regex: RegExp }[] = [];
  for (const [code, meta] of Object.entries(COHORT_300_METADATA)) {
    // Official directory names provide a generic identity path for institutions
    // whose governed metadata does not carry a short alias. Keep the aliases as
    // the preferred student vocabulary and retain ambiguous aliases as multiple
    // candidates for clarification.
    const primaryName = meta.name.split(",", 1)[0].replace(/\s*\([^)]*\)/g, "").trim();
    const labels = new Set([meta.name, primaryName, ...meta.aliases]);
    for (const label of labels) {
      const normalized = label.trim().toLocaleLowerCase();
      if (normalized.length < 2) continue;
      const escaped = normalized.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      // Allow Tamil case suffixes attached directly to Latin college aliases (e.g. "GCTக்கும்", "PSG Techக்கும்").
      const hasTamil = /[\u0B80-\u0BFF]/.test(normalized);
      const trailingBoundary = hasTamil
        ? `(?=$|[^\\p{L}\\p{N}])`
        : `(?=$|[^\\p{L}\\p{N}]|[\\u0B80-\\u0BFF])`;
      const regex = new RegExp(`(?:^|[^\\p{L}\\p{N}])(${escaped})${trailingBoundary}`, "giu");
      list.push({ code, needle: normalized, regex });
    }
  }
  return list;
})();

const PRECOMPILED_DISTRICT_MATCHERS = [...VALID_DISTRICTS].map((name) => {
  const needle = name.toLocaleLowerCase();
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return { name, needle, regex: new RegExp(`(?:^|[^\\p{L}\\p{N}])${escaped}(?=$|[^\\p{L}\\p{N}])`, "giu") };
});

const PRECOMPILED_BRANCH_CODE_MATCHERS_CI = [...VALID_BRANCHES]
  .filter((code) => code.length >= 3)
  .map((code) => ({
    code,
    needle: code.toLocaleLowerCase(),
    regex: new RegExp(`(?:^|[^\\p{L}\\p{N}])${code}(?=$|[^\\p{L}\\p{N}])`, "giu"),
  }));

const PRECOMPILED_BRANCH_CODE_TESTERS = (() => {
  const map = new Map<string, RegExp>();
  for (const code of VALID_BRANCHES) {
    map.set(code, new RegExp(`(?:^|[^\\p{L}\\p{N}])${code}(?=$|[^\\p{L}\\p{N}])`, code.length >= 3 ? "iu" : "u"));
  }
  return map;
})();

const PRECOMPILED_OFFERINGS_BY_COLLEGE = (() => {
  const map = new Map<string, Array<{ code: string; nameTerms: string[]; codeTest: RegExp }>>();
  for (const offering of HISTORICAL_OBSERVATIONS.getAllGovernedOfferings()) {
    const code = offering.programmeCode.toUpperCase();
    const list = map.get(offering.collegeCode) ?? [];
    list.push({
      code,
      nameTerms: offering.programmeName.toLocaleLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [],
      codeTest: PRECOMPILED_BRANCH_CODE_TESTERS.get(code) ?? new RegExp(`(?:^|[^\\p{L}\\p{N}])${code}(?=$|[^\\p{L}\\p{N}])`, code.length >= 3 ? "iu" : "u"),
    });
    map.set(offering.collegeCode, list);
  }
  return map;
})();

const PRECOMPILED_SORTED_PROGRAMME_NAMES = (() => {
  const offerings = HISTORICAL_OBSERVATIONS.getAllGovernedOfferings();
  return [...new Map(offerings.map((o) => [o.programmeCode.toUpperCase(), o.programmeName])).entries()]
    .sort((a, b) => b[1].length - a[1].length)
    .map(([code, name]) => {
      const escapedName = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      return {
        code,
        codeNeedle: code.length >= 3 ? code.toLocaleLowerCase() : null,
        codeRegex: code.length >= 3 ? new RegExp(`(?:^|[^\\p{L}\\p{N}])${code}(?=$|[^\\p{L}\\p{N}])`, "giu") : null,
        nameNeedle: name.toLocaleLowerCase(),
        nameRegex: new RegExp(`(?:^|[^\\p{L}\\p{N}])${escapedName}(?=$|[^\\p{L}\\p{N}])`, "giu"),
      };
    });
})();

const GLOBAL_SCANNER_CACHE = new WeakMap<RegExp, RegExp>();
function getGlobalScanner(pattern: RegExp): RegExp {
  let cached = GLOBAL_SCANNER_CACHE.get(pattern);
  if (!cached) {
    const flags = pattern.flags.replace("g", "").replace("y", "");
    cached = new RegExp(pattern.source, `${flags}g`);
    GLOBAL_SCANNER_CACHE.set(pattern, cached);
  }
  cached.lastIndex = 0;
  return cached;
}

// Generic South-Indian transliteration folding for spelling variants such as
// doubled vs single consonants ("Bodinayakanur" <-> "Bodinayakkanur", "Tirupur" <-> "Tiruppur").
// Only applied to distinctive Latin words (>= 7 chars) when exact matching found no match for that span.
function foldTransliterationKey(word: string): string {
  return word
    .toLocaleLowerCase()
    .replace(/([a-z])\1+/g, "$1")
    .replace(/ai/g, "e")
    .replace(/ee/g, "i")
    .replace(/oo/g, "u");
}

const PRECOMPILED_TRANSLITERATION_TOKENS: readonly {
  readonly code: string;
  readonly key: string;
}[] = (() => {
  const stop = new Set([
    "college", "engineering", "technology", "institute", "university",
    "government", "autonomous", "coimbatore", "chennai", "madurai",
    "tiruchirappalli", "trichy", "erode", "salem", "namakkal", "vellore",
    "thanjavur", "dindigul", "krishnagiri", "tirunelveli", "thoothukudi",
    "kanchipuram", "chengalpattu", "regional", "campus", "applied", "sciences",
    "science", "research", "school", "academy", "polytechnic", "women",
    "womens", "memorial", "national", "international", "management",
    "business", "systems", "computer", "electrical", "electronic", "electronics",
    "mechanical", "information", "communication", "chemical", "biomedical",
    "biotechnology", "aerospace", "automotive", "automobile", "production",
    "industrial", "instrumentation", "agriculture", "agricultural", "robotics",
    "automation", "artificial", "intelligence", "software", "hardware",
    "security", "networks", "network", "textile", "fashion", "polymer",
    "plastic", "ceramic", "leather", "pharmaceutical", "mechatronics",
    "materials", "metallurgical", "metallurgy", "environmental", "planning",
    "architecture", "medical", "studies", "centre", "center",
  ]);
  const counts = new Map<string, Set<string>>();
  for (const [code, meta] of Object.entries(COHORT_300_METADATA)) {
    const words = meta.name.toLocaleLowerCase().match(/[a-z]{7,}/g) ?? [];
    for (const w of words) {
      if (stop.has(w)) continue;
      const key = foldTransliterationKey(w);
      if (key.length < 6) continue;
      const set = counts.get(key) ?? new Set<string>();
      set.add(code);
      counts.set(key, set);
    }
  }
  const out: { code: string; key: string }[] = [];
  for (const [key, codes] of counts) {
    // Only keep distinctive town/institution tokens identifying a single governed college.
    if (codes.size === 1) {
      out.push({ code: [...codes][0]!, key });
    }
  }
  return out;
})();

function findM9NamedCollegeMatches(question: string): Array<{ code: string; start: number; end: number }> {
  const q = toNormalizedMentorText(question).toLocaleLowerCase();
  const matches: Array<{ code: string; start: number; end: number }> = [];
  for (const entry of PRECOMPILED_COLLEGE_MATCHERS) {
    if (!q.includes(entry.needle)) continue;
    entry.regex.lastIndex = 0;
    for (const match of q.matchAll(entry.regex)) {
      const start = match.index + match[0].indexOf(match[1]);
      matches.push({ code: entry.code, start, end: start + match[1].length });
    }
  }
  // Transliteration fallback ONLY for unmatched distinctive tokens (>= 7 Latin letters)
  // immediately adjacent to an explicit college prefix/suffix ("GCE Bodinayakanur", "Bodinayakanur college").
  const matchedCodes = new Set(matches.map((m) => m.code));
  const translitByKey = new Map(PRECOMPILED_TRANSLITERATION_TOKENS.map((t) => [t.key, t.code]));
  for (const wm of q.matchAll(/\b([a-z]{7,})\b/g)) {
    const start = wm.index ?? 0;
    const end = start + wm[1].length;
    if (matches.some((m) => start >= m.start && end <= m.end)) continue;
    const key = foldTransliterationKey(wm[1]);
    const code = translitByKey.get(key);
    if (!code || matchedCodes.has(code)) continue;
    const before = q.slice(Math.max(0, start - 16), start);
    const after = q.slice(end, Math.min(q.length, end + 20));
    const adjacentCue =
      /(?:^|[^\p{L}\p{N}])(?:gce|gct|cit|uce|college|institute|tech)\s*$/iu.test(before) ||
      /^\s*(?:college|institute|engineering|tech|கல்லூரி)(?=$|[^\p{L}\p{N}])/iu.test(after);
    if (adjacentCue) {
      matches.push({ code, start, end });
      matchedCodes.add(code);
    }
  }
  // Generic shortened-name + explicit-district fallback:
  // If a student omits filler words like "and Technology" (e.g. "<Distinctive> College of Engineering <District>"),
  // match a governed college ONLY when its official name contains ALL distinctive tokens AND its district is
  // explicitly present in the question AND exactly ONE governed college satisfies that match.
  if (q.length >= 12) {
    const genericCollegeWords = new Set([
      "college", "engineering", "technology", "institute", "university", "government",
      "autonomous", "campus", "regional", "faculty", "applied", "sciences", "science",
      "research", "school", "academy", "womens", "women", "memorial", "national",
      "international", "management", "studies", "centre", "center", "post", "road",
      "nagar", "district", "tamil", "nadu", "anna", "and", "for", "the", "of",
    ]);
    for (const [code, meta] of Object.entries(COHORT_300_METADATA)) {
      if (matchedCodes.has(code)) continue;
      const dist = meta.district.toLocaleLowerCase();
      if (!dist || dist.length < 4 || !q.includes(dist)) continue;
      // Extract distinctive tokens from the college name (excluding generic words and the district itself)
      const nameWords = (meta.name.toLocaleLowerCase().match(/[a-z]{5,}/g) ?? [])
        .filter((w) => !genericCollegeWords.has(w) && w !== dist);
      const uniqueDistinctive = [...new Set(nameWords)];
      if (uniqueDistinctive.length === 0) continue;
      // Require an adjacent college indicator phrase in the student's text plus every distinctive token
      const allDistinctivePresent = uniqueDistinctive.every((tok) =>
        new RegExp(`(?:^|[^a-z])${tok}(?:$|[^a-z])`, "i").test(q),
      );
      if (!allDistinctivePresent) continue;
      const hasCollegeCue = /(?:college|institute|engineering|tech|கல்லூரி)/i.test(q);
      if (!hasCollegeCue) continue;
      // Check uniqueness within the explicitly mentioned district (never guess among multiple campuses!)
      const districtMatches = Object.entries(COHORT_300_METADATA).filter(([, m]) => {
        if (m.district.toLocaleLowerCase() !== dist) return false;
        const mLow = m.name.toLocaleLowerCase();
        return uniqueDistinctive.every((tok) => new RegExp(`(?:^|[^a-z])${tok}(?:$|[^a-z])`, "i").test(mLow));
      });
      if (districtMatches.length !== 1) continue;
      // Verify the distinctive token span isn't already covered by an existing exact match
      const firstTok = uniqueDistinctive[0]!;
      const tm = q.match(new RegExp(`(?:^|[^a-z])(${firstTok})(?:$|[^a-z])`, "i"));
      if (!tm || tm.index === undefined) continue;
      const tStart = tm.index + tm[0].indexOf(tm[1]!);
      const tEnd = tStart + tm[1]!.length;
      if (matches.some((m) => tStart >= m.start && tEnd <= m.end)) continue;
      matches.push({ code, start: tStart, end: tEnd });
      matchedCodes.add(code);
    }
  }
  return matches
    .filter((candidate) => !matches.some((other) =>
      other.start <= candidate.start && other.end >= candidate.end &&
      (other.start < candidate.start || other.end > candidate.end)
    ))
}

/** A code immediately attached to a governed name must identify that same institution. */
export function hasConflictingM9CollegeNameAndCode(question: string): boolean {
  const normalized = toNormalizedMentorText(question);
  const bySpan = new Map<string, Set<string>>();
  for (const match of findM9NamedCollegeMatches(normalized)) {
    const key = `${match.start}:${match.end}`;
    const codes = bySpan.get(key) ?? new Set<string>();
    codes.add(match.code);
    bySpan.set(key, codes);
  }
  for (const [span, codes] of bySpan) {
    const end = Number(span.split(":")[1]);
    const attached = normalized.slice(end).match(/^\s*\(\s*(\d{4})\s*\)/);
    if (attached && COHORT_300_METADATA[attached[1]!] && !codes.has(attached[1]!)) return true;
  }
  return false;
}

function removeGovernedCollegeMentions(question: string): string {
  const spans = findM9NamedCollegeMatches(question).sort((a, b) => b.start - a.start);
  let result = question;
  for (const span of spans) result = `${result.slice(0, span.start)} ${result.slice(span.end)}`;
  return result;
}

/** Resolve governed aliases and official names; disambiguate same-span collisions when explicit code or unique district is stated. */
export function detectM9NamedCollegeCodes(question: string): string[] {
  const matches = findM9NamedCollegeMatches(question);
  const codesBySpan = new Map<string, string[]>();
  for (const match of matches) {
    const key = `${match.start}:${match.end}`;
    const list = codesBySpan.get(key) ?? [];
    if (!list.includes(match.code)) list.push(match.code);
    codesBySpan.set(key, list);
  }
  const explicitNumericCodes = new Set(
    [...question.matchAll(/\b(\d{1,4})\b/g)]
      .map((m) => String(parseInt(m[1]!, 10)))
      .filter((code) => Boolean(COHORT_300_METADATA[code]))
  );
  const qLower = question.toLowerCase();
  const resolved = new Set<string>();
  for (const codeList of codesBySpan.values()) {
    if (codeList.length <= 1) {
      if (codeList[0]) resolved.add(codeList[0]);
      continue;
    }
    const matchedByCode = codeList.filter((c) => explicitNumericCodes.has(c));
    if (matchedByCode.length === 1) {
      resolved.add(matchedByCode[0]!);
      continue;
    }
    const matchedByDistrict = codeList.filter((c) => {
      const dist = COHORT_300_METADATA[c]?.district?.toLowerCase();
      return Boolean(dist && qLower.includes(dist));
    });
    if (matchedByDistrict.length === 1) {
      resolved.add(matchedByDistrict[0]!);
      continue;
    }
    for (const c of codeList) resolved.add(c);
  }
  return [...resolved];
}

/**
 * Resolve explicit canonical college codes (names, aliases, contextual 1–4 digit codes,
 * or standalone 4-digit codes present in COHORT_300_METADATA) without treating admission
 * years (2020–2035), marks/cutoffs, rupees, or ranks as college identities.
 */
export function detectM9ExplicitCollegeCodes(question: string): string[] {
  const found = new Set(detectM9NamedCollegeCodes(question));
  const normalized = toNormalizedMentorText(question);
  // Require explicit college/code cue (never bare "TNEA 2025", which is an admission year).
  // Use Unicode-aware boundaries so Tamil prefixes ("கல்லூரி 2", "குறியீடு 4") match reliably.
  const contextualRe = /(?:^|[^\p{L}\p{N}])(?:college|code|tnea\s+code|clg|கல்லூரி|குறியீடு)\s*(?:code\s*)?#?\s*(\d{1,4})(?=$|[^\p{L}\p{N}])|\(\s*(\d{1,4})\s*\)/giu;
  let m: RegExpExecArray | null;
  while ((m = contextualRe.exec(normalized)) !== null) {
    const code = m[1] ?? m[2];
    if (!code) continue;
    const isParenOnly = m[1] === undefined;
    const hasExplicitCodeWord = /\b(?:code|tnea\s+code)\b|குறியீடு|#/i.test(m[0]);
    const beforeMatch = normalized.slice(Math.max(0, m.index - 24), m.index);
    const isCategoryPlusYear =
      !hasExplicitCodeWord &&
      /\b(?:government|govt\.?|aided|private|self[- ]?financing|sfc|engineering)\s*$/i.test(beforeMatch);
    if ((isParenOnly || isCategoryPlusYear) && /^20[23]\d$/.test(code)) continue;
    if (COHORT_300_METADATA[code]) found.add(code);
  }
  const standaloneRe = /(?<![\d.,₹%])(\d{4})(?![\d.,%])/g;
  while ((m = standaloneRe.exec(normalized)) !== null) {
    const code = m[1]!;
    const num = Number(code);
    if (num >= 2020 && num <= 2035) continue;
    const before = normalized.slice(Math.max(0, m.index - 12), m.index);
    const after = normalized.slice(m.index + code.length, m.index + code.length + 12);
    if (/\b(?:rs\.?|inr|rupees?|rank|seats?|tnea)\s*$/i.test(before)) continue;
    if (/^\s*(?:rank|rupees?|rs\.?|\/-|marks?|seats?)\b/i.test(after)) continue;
    if (COHORT_300_METADATA[code]) found.add(code);
  }
  return [...found];
}

/**
 * Detect an institution-specific request whose institution did not resolve in
 * the governed registry. The slot is extracted from relational language rather
 * than a hardcoded institution name, capitalization, or institution suffix.
 */
export function hasUnresolvedNamedInstitutionReference(
  question: string,
  resolvedCollegeCodes: readonly string[] = [],
): boolean {
  if (resolvedCollegeCodes.length > 0) return false;
  const q = question.trim();
  if (!q || /\b(?:government|govt\.?|aided|autonomous|affiliated|self[- ]?financing|university)\s+(?:engineering\s+)?colleges?\b|\b(?:any|all|nearby)\s+colleges?\b|university\s+campus|தன்னாட்சி|இணைப்பு|தமிழ்\s*புதல்வன்|புதுமைப்\s*பெண்/i.test(q)) return false;
  const institutionSpecificIntent = /\b(?:historical|cut[- ]?offs?|allotments?|admissions?|offer(?:s|ed)?|programme|program|branch|syllabus|curriculum|fees?|tuition|hostel|placements?|internships?|laborator(?:y|ies)|labs?|facilities)\b|கட்-?ஆஃப்|ஒதுக்கீடு|சேர்க்கை|உள்ளதா|இருக்கிறதா|கட்டணம்|விடுதி|வேலைவாய்ப்பு|பயிற்சி|ஆய்வகம்|பாடத்திட்டம்/i.test(q);
  if (!institutionSpecificIntent) return false;
  const candidates: string[] = [];
  const anchoredEntityPattern = /\b(?:at|for|from)\s+(?:the\s+)?([\p{L}\d][\p{L}\d&.'-]*(?:\s+[\p{L}\d&.'-]+){0,4}?)(?=\s+(?:in|for|with|offering|that|which|who|during|under|202[4-7])\b|[,?.!]|$)/giu;
  for (const match of q.matchAll(anchoredEntityPattern)) candidates.push(match[1] ?? "");
  // Question auxiliaries establish an institution slot only at the start of a
  // question. Matching an interior "do" in ordinary prose ("why do students
  // worry ...") can otherwise capture the clause subject as a college name.
  const leadingEntityPattern = /(?:^|[.!?]\s*)(?:does|do|is|are)\s+(?:the\s+)?([\p{L}\d][\p{L}\d&.'-]*(?:\s+[\p{L}\d&.'-]+){0,4}?)(?=\s+(?:offer(?:s|ed)?|list(?:s|ed)?|have|has|provide(?:s|d)?|run(?:s)?|teach(?:es)?|admit(?:s)?|fees?|placement|internship|laborator(?:y|ies)|labs?|cut[- ]?off|allotment|historical)\b)|\b(?:show|find|check)\s+(?:the\s+)?([\p{L}\d][\p{L}\d&.'-]*(?:\s+[\p{L}\d&.'-]+){0,4}?)(?=\s+(?:offer(?:s|ed)?|list(?:s|ed)?|have|has|provide(?:s|d)?|run(?:s)?|teach(?:es)?|admit(?:s)?|fees?|placement|internship|laborator(?:y|ies)|labs?|cut[- ]?off|allotment|historical)\b)/giu;
  for (const match of q.matchAll(leadingEntityPattern)) candidates.push(match[1] ?? match[2] ?? "");
  for (const rawCandidate of candidates) {
    const candidate = rawCandidate.trim().replace(/\s+/g, " ");
    const normalized = candidate.toLocaleLowerCase("en-IN");
    if (!candidate || /^(?:a|an|the|this|that|my|any|all|nearby|college|colleges|engineering|branch|programme|program|course|campus|government|govt|private|university|tnea|tuition|fees?|hostel|placements?|internships?|laboratories|labs?|cut[- ]?off|allotment|admission|normalization|calculation|choosing|students?|202[4-7])$/i.test(candidate)) continue;
    if (/^\s*7\.?5\s*%|\b(?:round|quota|cut[- ]?off|allotment|normalization|calculation)\b/i.test(candidate)) continue;
    if (/^(?:a|an|the|this|that|my|any|all|nearby)\s+(?:college|colleges|institute|university|campus|hostel|branch|course|programme|program|student|fees?|tuition|admission|cut[- ]?off|allotment|school|schools|govt\.?\s*school|government\s*school|aided\s*school|private\s*school|high\s*school|higher\s*secondary)$/i.test(candidate)) continue;
    if (/\b(?:school|schools|matriculation|cbse|icse|state\s+board|higher\s+secondary)\b/i.test(normalized)) continue;
    if (/^(?:subjects?|lab(?:oratory)?\s+work|practical\s+(?:work|training|exposure)|career\s+(?:paths?|directions?|options?)|projects?|curriculum|syllabus)(?:\s*(?:,|and|or)\s*(?:subjects?|lab(?:oratory)?\s+work|practical\s+(?:work|training|exposure)|career\s+(?:paths?|directions?|options?)|projects?|curriculum|syllabus))*[.!?]*$/i.test(candidate)) continue;
    if (detectM9Stage3Handoff(candidate).districts.length > 0) continue;
    if (detectM9EducationalBranchCodes(candidate).length > 0) continue;
    if (detectM9ExplicitProgrammeCodes(candidate).length > 0) continue;
    if (/^(?:college|colleges|engineering|government|govt|private|aided|autonomous|university|campus|branch|programme|program|course|fee|fees|hostel|placement|internship|laboratory|labs|cutoff|allotment|admission)(?:\s+(?:college|colleges|campus))?$/i.test(normalized)) continue;
    return true;
  }
  return /\b(?:this|that)\s+college\b|இந்தக்?\s*கல்லூரி|அந்தக்?\s*கல்லூரி/i.test(q) && /\b(?:historical|cut[- ]?off|allotment|admission|fees?|tuition|hostel|placement|internship|labs?)\b|கட்-?ஆஃப்|கட்டணம்|விடுதி|வேலைவாய்ப்பு|ஆய்வகம்/i.test(q);
}

/** Finds exact meaningful programme-name mentions from governed listings. */
export function detectM9ExplicitProgrammeCodes(question: string): string[] {
  const questionTokens = new Set((toNormalizedMentorText(question).toLocaleLowerCase().match(/[\p{L}\p{N}]+/gu) ?? []));
  const ignored = new Set(["and", "the", "of", "in", "for", "engineering", "technology", "programme", "program", "course", "branch", "college"]);
  const codes = new Set<string>();
  for (const [code, names] of GOVERNED_PROGRAMME_NAMES) {
    for (const name of names) {
      const tokens = [...new Set((name.toLocaleLowerCase().match(/[\p{L}\p{N}]+/gu) ?? []).filter((token) => !ignored.has(token)))];
      if (tokens.length >= 2 && tokens.every((token) => questionTokens.has(token))) {
        codes.add(code.toUpperCase());
        break;
      }
    }
  }
  return [...codes];
}

function unresolvedAmbiguousSpanCodes(question: string): string[] {
  const matches = findM9NamedCollegeMatches(question);
  const codesBySpan = new Map<string, Set<string>>();
  for (const match of matches) {
    const key = `${match.start}:${match.end}`;
    const codes = codesBySpan.get(key) ?? new Set<string>();
    codes.add(match.code);
    codesBySpan.set(key, codes);
  }
  const explicitNumericCodes = new Set(
    [...question.matchAll(/\b(\d{1,4})\b/g)]
      .map((m) => String(parseInt(m[1]!, 10)))
      .filter((code) => Boolean(COHORT_300_METADATA[code]))
  );
  const qLower = question.toLowerCase();
  const ambiguous = new Set<string>();
  for (const codes of codesBySpan.values()) {
    if (codes.size <= 1) continue;
    const codeList = [...codes];
    // If an explicit governed TNEA code for one of the candidates is already stated, the alias is disambiguated.
    const matchedByCode = codeList.filter((c) => explicitNumericCodes.has(c));
    if (matchedByCode.length === 1) continue;
    // If the question uniquely names one candidate's district/city, the alias is disambiguated.
    const matchedByDistrict = codeList.filter((c) => {
      const dist = COHORT_300_METADATA[c]?.district?.toLowerCase();
      return Boolean(dist && qLower.includes(dist));
    });
    if (matchedByDistrict.length === 1) continue;
    for (const c of codeList) ambiguous.add(c);
  }
  return [...ambiguous];
}

export function hasAmbiguousM9CollegeMention(question: string): boolean {
  return unresolvedAmbiguousSpanCodes(question).length > 1;
}

export function buildM9CollegeClarification(
  question: string,
  collegeCodes: readonly string[],
  language: SupportedLanguage,
): string | null {
  const ambiguousCodes = unresolvedAmbiguousSpanCodes(question);
  if (ambiguousCodes.length > 1) {
    const candidateNames = ambiguousCodes.map((code) => {
      const meta = COHORT_300_METADATA[code];
      return meta ? `${meta.name} (${meta.code})` : code;
    });
    return language === "ta"
      ? `இந்தக் கல்லூரிச் சுருக்கப்பெயர் ஒன்றுக்கு மேற்பட்ட ஆளுகை செய்யப்பட்ட பதிவுகளுடன் பொருந்துகிறது: ${candidateNames.join("; ")}. எந்தக் கல்லூரி என்று பெயர் அல்லது நகரத்துடன் தெரிவிக்க முடியுமா?`
      : `That college abbreviation matches more than one governed record: ${candidateNames.join("; ")}. Which exact college name or city do you mean?`;
  }
  if (collegeCodes.length > 1 && /\b(?:compare|comparison|difference|versus|vs\.?|which is better)\b|ஒப்பிட|வித்தியாச/i.test(question)) {
    return language === "ta"
      ? "ஆளுகை செய்யப்பட்ட படிப்புப் பட்டியல், மாவட்டம், கல்லூரி வகை ஆகியவற்றை மட்டும் ஒப்பிடலாம். எந்தப் பாடப்பிரிவு அல்லது சரிபார்க்கப்பட்ட அம்சத்தைப் பார்க்க விரும்புகிறீர்கள்? தரவரிசை அல்லது கல்லூரித் தரத்தை ஊகிக்க முடியாது."
      : "I can compare governed programme listings, district and institution type only. Which branch or verified factor should I check? I can’t infer a college ranking or quality.";
  }
  return null;
}

function isNegatedOccurrence(question: string, index: number, length: number): boolean {
  const prefix = question.slice(0, index);
  const boundary = Math.max(
    prefix.lastIndexOf(";"), prefix.lastIndexOf(","), prefix.lastIndexOf("."), prefix.lastIndexOf("!"), prefix.lastIndexOf("?"),
    prefix.lastIndexOf("—"), prefix.lastIndexOf("–"), prefix.lastIndexOf(" - "),
    ...[" but ", " however ", " instead ", " ஆனால் "].map((part) => prefix.toLowerCase().lastIndexOf(part))
  );
  let before = prefix.slice(boundary + 1);
  const positiveCue = /\b(?:government|govt)\s+(?:vendaam|vendam|venam)\b|\b(?:show|find|search|list|browse|government|govt|private|sfc|self[- ]financing|aided|university|constituent|colleges?|branches?|courses?|programmes?|programs?|in|at|for|and|but|however|instead)\b|(?:அரசு(?:ப்|க்)?\s*வேண்டாம்)|ஆனால்|மேலும்|தனியார்|சுயநிதி/ig;
  let cue: RegExpExecArray | null;
  let latestCue = -1;
  while ((cue = positiveCue.exec(before)) !== null) latestCue = Math.max(latestCue, cue.index + cue[0].length);
  if (latestCue >= 0) before = before.slice(latestCue);
  const after = question.slice(index + length, index + length + 48);
  const afterClause = after.split(/[;,.!?]|\b(?:but|however|instead)\b/i, 1)[0] ?? "";
  return /\b(?:not|no|never|don't|didn't|did\s+not|without|avoid|exclude|vendaam|vendam|venam)\b|இல்லாமல்|தவிர/i.test(before) ||
    /^\s*(?:is\s+)?(?:not|no|வேண்டாம்|இல்லை|vendaam|vendam|venam)\b/i.test(afterClause) ||
    /\b(?:not|no|don't|didn't|did\s+not|without|vendaam|vendam|venam)\b|வேண்டாம்|தேவையில்லை|(?:சொல்லவே\s*இல்ல(?:ை)?|சொல்லல|கேட்கவில்லை|கேக்கல|இல்லை|இல்ல)(?=$|[\s,;.!?-])|\bஇல்ல$/iu.test(afterClause);
}

function stripSchoolHistoryMentions(question: string): string {
  return question.replace(
    /(?:govt\.?\s*aided|government[- ]aided|private|govt\.?|government|aided|self[- ]?financing|tamil[- ]medium)\s*schools?(?:-(?:ku|la|le|oda))?|(?:arasu|arase|thaniyaar|thaniyar)\s*palli(?:-(?:ku|la))?|(?:அரசுப்?|தனியார்|உதவி\s*பெறும்|அரசு\s*உதவி\s*பெறும்)\s*பள்ளி(?:கள்|யில்|களில்|க்கு|மாணவ\S*)?/gi,
    " "
  );
}

function firstPositiveMatch(question: string, pattern: RegExp): RegExpExecArray | null {
  const scanner = getGlobalScanner(pattern);
  let match: RegExpExecArray | null;
  while ((match = scanner.exec(question)) !== null) {
    if (!isNegatedOccurrence(question, match.index, match[0].length)) return match;
    if (match[0].length === 0) scanner.lastIndex += 1;
  }
  return null;
}

function hasNegatedMatch(question: string, pattern: RegExp): boolean {
  const scanner = getGlobalScanner(pattern);
  let match: RegExpExecArray | null;
  while ((match = scanner.exec(question)) !== null) {
    if (isNegatedOccurrence(question, match.index, match[0].length)) return true;
    if (match[0].length === 0) scanner.lastIndex += 1;
  }
  return false;
}

export function hasNegatedM9SearchFilter(rawQuestion: string): { district: boolean; branch: boolean; institutionType: boolean } {
  const question = toNormalizedMentorText(rawQuestion);
  const qLower = question.toLocaleLowerCase();
  const district = DISTRICT_PATTERNS.some((item) => hasNegatedMatch(question, item.pattern)) ||
    PRECOMPILED_DISTRICT_MATCHERS.some((item) => qLower.includes(item.needle) && hasNegatedMatch(question, item.regex));
  const branch = BRANCH_RULES.some((item) => hasNegatedMatch(question, item.pattern)) ||
    PRECOMPILED_BRANCH_CODE_MATCHERS_CI.some((item) => qLower.includes(item.needle) && hasNegatedMatch(question, item.regex));
  const typeText = stripSchoolHistoryMentions(question);
  const institutionType = [
    /\b(?:govt\.?\s*)?aided\b|அரசு\s*உதவி/i,
    /\b(?:university|constituent)\s+(?:college|dept|department)?\b|பல்கலைக்கழக\s*கல்லூரி/i,
    /\b(?:self[- ]financing|private|sfc)\b|சுயநிதி|தனியார்/i,
    /\b(?:govt\.?|government)\b|அரசு(?:ப்|க்)?\s*(?:பொறியியல்\s*)?(?:கல்லூரி|$)/i,
  ].some((pattern) => hasNegatedMatch(typeText, pattern));
  return { district, branch, institutionType };
}

const BRANCH_RULES: readonly { code: string; taLabel: string; enLabel: string; pattern: RegExp }[] = [
  { code: "CS", taLabel: "CS (கணினி அறிவியல்)", enLabel: "CSE / CS", pattern: /\b(?:CSE|Computer\s+Science)\b|கம்ப்யூட்டர்\s*சயின்ஸ்|கணினி\s*அறிவியல்/i },
  { code: "CS", taLabel: "CS (கணினி அறிவியல்)", enLabel: "CS", pattern: /\bCS\b/ },
  { code: "AD", taLabel: "AD (AI & DS)", enLabel: "AI & DS", pattern: /\b(?:AI\s*&?\s*DS|AIDS|Artificial\s+Intelligence)\b|செயற்கை\s*நுண்ணறிவு/i },
  { code: "EC", taLabel: "EC (ECE)", enLabel: "ECE", pattern: /\b(?:ECE|Electronics\s+and\s+Communication)\b|எலக்ட்ரானிக்ஸ்/i },
  { code: "EC", taLabel: "EC (ECE)", enLabel: "EC", pattern: /\bEC\b/ },
  { code: "EI", taLabel: "EI (மின்னணு மற்றும் கருவியியல்)", enLabel: "Electronics and Instrumentation (EI)", pattern: /\b(?:electronics\s+and\s+instrumentation(?:\s+engineering)?)\b|மின்னணு\s*மற்றும்\s*கருவியியல்/i },
  { code: "EI", taLabel: "EI (மின்னணு மற்றும் கருவியியல்)", enLabel: "EI", pattern: /\bEI\b/ },
  {
    code: "EE",
    taLabel: "EE (EEE)",
    enLabel: "EEE",
    pattern:
      /\b(?:EEE|Electrical\s+and\s+Electronics|Electrical\s+(?:Engineering|branch(?:es)?))\b|\bElectrical\b(?!\s+(?:appliances?|wiring|fitting|fittings|safety|shock|repair|tools?|contractor|fault|socket|switch))|எலக்ட்ரிக்கல்|மின்\s*பொறியியல்/i,
  },
  {
    code: "PH",
    taLabel: "PH (மருந்தியல் தொழில்நுட்பம்)",
    enLabel: "Pharmaceutical Technology (PH)",
    pattern: /\bpharma(?:ceutical)?(?:\s+tech(?:nology)?|\s+engineering)?\b|மருந்து\s*உற்பத்தி|மருந்தியல்(?:\s*(?:தொழில்நுட்ப|பொறியியல்))?/i,
  },
  { code: "EE", taLabel: "EE (EEE)", enLabel: "EE", pattern: /\bEE\b/ },
  { code: "IC", taLabel: "IC (கருவியியல் மற்றும் கட்டுப்பாட்டுப் பொறியியல்)", enLabel: "Instrumentation and Control", pattern: /\b(?:instrumentation(?:\s+and\s+control)?|control\s+and\s+instrumentation)\b|கருவியியல்/i },
  { code: "IC", taLabel: "IC (கருவியியல் மற்றும் கட்டுப்பாட்டுப் பொறியியல்)", enLabel: "IC", pattern: /\bIC\b/ },
  { code: "ME", taLabel: "ME (இயந்திரப் பொறியியல்)", enLabel: "Mechanical (ME)", pattern: /\b(?:mech|mechanical(?:\s+engineering)?)\b|மெக்கானிக்கல்|இயந்திரவியல்|இயந்திரப்\s*பொறியியல(?:்|ில்|ுக்கு|ை|்?பற்றி)?/i },
  // Keep the standalone code case-sensitive so common English "me" is not a branch filter.
  { code: "ME", taLabel: "ME (இயந்திரப் பொறியியல்)", enLabel: "Mechanical (ME)", pattern: /\bME\b/ },
  { code: "MZ", taLabel: "MZ (மெகாட்ரானிக்ஸ்)", enLabel: "Mechatronics (MZ)", pattern: /\bmechatronics(?:\s+engineering)?\b|மெகாட்ரானிக்ஸ்/i },
  { code: "CE", taLabel: "CE (கட்டுமானப் பொறியியல்)", enLabel: "Civil (CE)", pattern: /\bcivil(?:\s+engineering)?\b|சிவில்|கட்டுமானப்\s*பொறியியல்/i },
  { code: "CE", taLabel: "CE (கட்டுமானப் பொறியியல்)", enLabel: "Civil (CE)", pattern: /\bCE\b/ },
  { code: "IT", taLabel: "IT (தகவல் தொழில்நுட்பம்)", enLabel: "IT", pattern: /\binformation\s+technology\b|தகவல்\s*தொழில்நுட்ப/i },
  { code: "IT", taLabel: "IT (தகவல் தொழில்நுட்பம்)", enLabel: "IT", pattern: /\bIT\b(?!\s+(?:software|job|jobs|sector|industry|company|companies|field|career|firm|service|roles?)\b)(?!-?\s*la\s+job)/ },
  { code: "AU", taLabel: "AU (வாகனப் பொறியியல்)", enLabel: "Automobile (AU)", pattern: /\bautomobile(?:\s+engineering)?\b|வாகனப்\s*பொறியியல்/i },
  { code: "BM", taLabel: "BM (உயிர்மருத்துவம்)", enLabel: "Biomedical (BM)", pattern: /\bbiomedical(?:\s+engineering)?\b|உயிர்மருத்துவ|பயோமெடிக்கல்/i },
  { code: "CH", taLabel: "CH (வேதிப் பொறியியல்)", enLabel: "Chemical (CH)", pattern: /\bchemical(?:\s+engineering)?\b|வேதிப்\s*பொறியியல்/i },
  { code: "AG", taLabel: "AG (வேளாண் பொறியியல்)", enLabel: "Agricultural Engineering (AG)", pattern: /(?<!\bb\.?\s*sc\.?\s*)(?<!\btnau\s+)\bagricultur(?:al|e)\s+engineering\b|\bAG\b|வேளாண்\s*பொறியியல்/i },
  { code: "AO", taLabel: "AO (விண்வெளிப் பொறியியல்)", enLabel: "Aerospace Engineering (AO)", pattern: /\baerospace(?:\s+engineering)?\b/i },
  { code: "AE", taLabel: "AE (வானூர்திப் பொறியியல்)", enLabel: "Aeronautical Engineering (AE)", pattern: /\baeronautical(?:\s+engineering)?\b/i },
  { code: "MT", taLabel: "MT (உலோகவியல் பொறியியல்)", enLabel: "Metallurgical Engineering (MT)", pattern: /\bmetallurg(?:ical|y)(?:\s+engineering)?\b/i },
  { code: "MI", taLabel: "MI (சுரங்கப் பொறியியல்)", enLabel: "Mining Engineering (MI)", pattern: /\bmining(?:\s+engineering)?\b/i },
  { code: "TX", taLabel: "TX (நெசவுத் தொழில்நுட்பம்)", enLabel: "Textile Technology (TX)", pattern: /\btextile(?:\s+technology|\s+engineering)?\b/i },
  { code: "RA", taLabel: "RA (ரோபாட்டிக்ஸ் & ஆட்டோமேஷன்)", enLabel: "Robotics and Automation (RA)", pattern: /\brobotics(?:\s+and\s+automation)?\b/i },
  { code: "BT", taLabel: "BT (உயிரித் தொழில்நுட்பம்)", enLabel: "Biotech (BT)", pattern: /\bbiotechnology\b|உயிரித்\s*தொழில்நுட்ப/i },
  { code: "FD", taLabel: "FD (உணவுத் தொழில்நுட்பம்)", enLabel: "Food Tech (FD)", pattern: /\bfood\s+tech(?:nology)?\b|உணவுத்\s*தொழில்நுட்ப/i },
];

const UNIQUE_GOVERNED_EDUCATIONAL_NAMES = (() => {
  const candidatesByPhrase = new Map<
    string,
    { baseNames: Set<string>; codes: { code: string; isVariant: boolean }[] }
  >();
  for (const [code, names] of GOVERNED_PROGRAMME_NAMES) {
    for (const name of names) {
      const baseName = normalizeBaseProgrammeName(name);
      const isVariant = /\((?:SS|SELF[\s-]*SUPPORTING|TAMIL\s+MEDIUM|HONOURS)\)/i.test(name);
      const stem = baseName.replace(/\s+(?:engineering|technology)$/i, "").trim();
      const phrases = new Set<string>();
      if (/\s/.test(baseName)) phrases.add(baseName.toLocaleLowerCase());
      if (stem.length >= 5 && /\s/.test(stem)) phrases.add(stem.toLocaleLowerCase());
      for (const phrase of phrases) {
        const entry = candidatesByPhrase.get(phrase) ?? { baseNames: new Set<string>(), codes: [] };
        entry.baseNames.add(baseName);
        if (!entry.codes.some((c) => c.code === code)) {
          entry.codes.push({ code, isVariant });
        }
        candidatesByPhrase.set(phrase, entry);
      }
    }
  }
  return [...candidatesByPhrase]
    .filter(([, entry]) => entry.baseNames.size === 1 && entry.codes.length >= 1)
    .sort((a, b) => b[0].length - a[0].length)
    .map(([stem, entry]) => {
      const canonical =
        [...entry.codes].sort((a, b) => Number(a.isVariant) - Number(b.isVariant) || a.code.localeCompare(b.code))[0]!;
      const escaped = stem.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      return {
        stem,
        code: canonical.code,
        regex: new RegExp(`(?:^|[^\\p{L}\\p{N}])${escaped}(?=$|[^\\p{L}\\p{N}])`, "giu"),
      };
    });
})();

/** Explicit educational topics across the governed programme families. */
export function detectM9EducationalBranchCodes(rawQuestion: string): string[] {
  const question = toNormalizedMentorText(rawQuestion);
  const qLower = question.toLocaleLowerCase();
  const found = new Set<string>();
  // Match longer specific governed programme stems first and mask matched spans before
  // running broad base rules so e.g. "Computer Science and Business Systems" does not also emit "CS".
  let strippedForBaseRules = question;
  for (const { stem, code, regex } of UNIQUE_GOVERNED_EDUCATIONAL_NAMES) {
    if (qLower.includes(stem) && firstPositiveMatch(strippedForBaseRules, regex)) {
      found.add(code);
      strippedForBaseRules = strippedForBaseRules.replace(regex, " ");
    }
  }
  strippedForBaseRules = strippedForBaseRules
    .replace(/\bcomputer\s+science\s+(?:and|&)\s+(?:engineering\s+(?:and|&)\s+)?(?:business|bussiness)\s+systems\b/gi, " ")
    .replace(/\b(?:maths?|physics|chem(?:istry)?|bio(?:logy)?|commerce)\s*[-–/&]\s*CS\b|\bCS\s+(?:group|stream)\b/gi, " ");
  for (const rule of BRANCH_RULES) {
    if (VALID_BRANCHES.has(rule.code) && firstPositiveMatch(strippedForBaseRules, rule.pattern)) {
      found.add(rule.code);
    }
  }
  return [...found];
}

function parseRawSubjectMarks(question: string): {
  isRawSubjectMarksQuery: boolean;
  subjectMarks: M9SubjectMarks | null;
} {
  const hasMaths = /\b(?:maths?|mathematics)\b|கணிதம்/i.test(question);
  const hasPhysics = /\bphysics\b|இயற்பியல்/i.test(question);
  const hasChem = /\bchemistry\b|வேதியியல்/i.test(question);
  const subjectCount = Number(hasMaths) + Number(hasPhysics) + Number(hasChem);
  if (subjectCount < 2) {
    return { isRawSubjectMarksQuery: false, subjectMarks: null };
  }
  const grab = (re: RegExp): number | null => {
    const m = question.match(re);
    if (!m) return null;
    const val = Number(m[1]);
    return Number.isFinite(val) && val >= 0 && val <= 100 ? val : null;
  };
  const maths = grab(/(?:\bmaths?\b|\bmathematics\b|கணிதம்)[^0-9]{0,12}(\d{1,3}(?:\.\d+)?)/i);
  const physics = grab(/(?:\bphysics\b|இயற்பியல்)[^0-9]{0,12}(\d{1,3}(?:\.\d+)?)/i);
  const chemistry = grab(/(?:\bchemistry\b|வேதியியல்)[^0-9]{0,12}(\d{1,3}(?:\.\d+)?)/i);
  const numCount = Number(maths !== null) + Number(physics !== null) + Number(chemistry !== null);
  if (numCount < 2) {
    return { isRawSubjectMarksQuery: false, subjectMarks: null };
  }
  if (maths !== null && physics !== null && chemistry !== null) {
    const raw = Math.round((maths + physics / 2 + chemistry / 2) * 100) / 100;
    const computedCutoff = Number.isInteger(raw) ? String(raw) : raw.toFixed(2).replace(/\.?0+$/, "");
    return {
      isRawSubjectMarksQuery: true,
      subjectMarks: { maths, physics, chemistry, computedCutoff },
    };
  }
  const hasExplicitCutoffValue = /(?:cutoff|cut-off|கட்-?ஆஃப்)[^0-9]{0,12}(?:200(?:\.\d+)?|1\d{2}(?:\.\d+)?|[789]\d(?:\.\d+)?)/i.test(question);
  if (hasExplicitCutoffValue) {
    return { isRawSubjectMarksQuery: false, subjectMarks: null };
  }
  return { isRawSubjectMarksQuery: true, subjectMarks: null };
}

function extractCutoff(question: string): string | null {
  const re = /(?:^|[\s,;(])((?:200(?:\.0{1,2})?|1\d{2}(?:\.\d{1,2})?|[789]\d(?:\.\d{1,2})?))(?![\d.])/g;
  let match: RegExpExecArray | null;
  while ((match = re.exec(question)) !== null) {
    const token = match[1];
    const after = question.slice(match.index + match[0].length);
    if (/^\s*%/.test(after) || /^(?:th|st|nd|rd)\b/i.test(after)) continue;
    const val = Number(token);
    if (Number.isFinite(val) && val >= 70 && val <= 200) {
      return token;
    }
  }
  return null;
}

function extractCommunity(question: string, hasCutoff: boolean): CommunityCategory | null {
  const upperMatch = question.match(/\b(OC|BC|BCM|MBC|SC|SCA|ST)\b(?!\.\p{L})/u);
  if (upperMatch) return upperMatch[1] as CommunityCategory;
  if (
    hasCutoff ||
    /\b(?:community|category|quota|cutoff|cut-off|marks?)\b|வகுப்பு|பிரிவு|கட்-?ஆஃப்|மதிப்பெண்/i.test(question)
  ) {
    const ciMatch = question.match(/\b(oc|bc|bcm|mbc|sc|sca|st)\b(?!\.\p{L})/iu);
    if (ciMatch) return ciMatch[1].toUpperCase() as CommunityCategory;
  }
  return null;
}

function extractDistricts(question: string, preferences?: StudentPreferenceContext): string[] {
  const qDistricts: string[] = [];
  for (const item of DISTRICT_PATTERNS) {
    if (firstPositiveMatch(question, item.pattern) && VALID_DISTRICTS.has(item.district)) {
      qDistricts.push(item.district);
    }
  }
  // Canonical governed district names extend coverage beyond the alias list.
  const qLower = question.toLocaleLowerCase();
  for (const item of PRECOMPILED_DISTRICT_MATCHERS) {
    if (qLower.includes(item.needle) && firstPositiveMatch(question, item.regex)) qDistricts.push(item.name);
  }
  if (qDistricts.length > 0) return [...new Set(qDistricts)];

  // A single named institution may supply its governed district. Multiple named
  // institutions never collapse into one district filter.
  const namedCodes = detectM9NamedCollegeCodes(question);
  const namedDistricts = [...new Set(namedCodes
    .map((code) => COHORT_300_METADATA[code]?.district.trim())
    .filter((district): district is string => Boolean(district && VALID_DISTRICTS.has(district))))];
  if (namedDistricts.length === 1 && namedCodes.length === 1) {
    return namedDistricts;
  }

  const prefLoc = preferences?.location ?? "";
  if (!prefLoc) return [];
  const pDistricts: string[] = [];
  for (const part of prefLoc.split(",")) {
    const trimmed = part.trim();
    if (VALID_DISTRICTS.has(trimmed)) pDistricts.push(trimmed);
  }
  if (pDistricts.length > 0) return [...new Set(pDistricts)];

  for (const item of DISTRICT_PATTERNS) {
    if (item.pattern.test(prefLoc) && VALID_DISTRICTS.has(item.district)) {
      pDistricts.push(item.district);
    }
  }
  return [...new Set(pDistricts)];
}

function extractInstitutionType(
  question: string,
  preferences?: StudentPreferenceContext
): M9Stage3HandoffSignal["type"] {
  const cleaned = stripSchoolHistoryMentions(question);
  if (firstPositiveMatch(cleaned, /\b(?:govt\.?\s*)?aided\b|அரசு\s*உதவி/i)) return "AIDED";
  if (firstPositiveMatch(cleaned, /\bconstituent\b|உறுப்புக்?\s*கல்லூரி/i)) return "CONSTITUENT";
  if (firstPositiveMatch(cleaned, /\buniversity\s+(?:college|campus|dept|department)?\b|பல்கலைக்கழக\s*(?:வளாக|துறை|கல்லூரி)/i)) return "UNIVERSITY";
  if (firstPositiveMatch(cleaned, /\b(?:self[- ]financing|private|sfc)\b|சுயநிதி|தனியார்/i)) return "SFC";
  if (firstPositiveMatch(cleaned, /\b(?:govt\.?|government)\b|அரசு(?:ப்|க்)?\s*(?:பொறியியல்\s*)?(?:கல்லூரி|$)/i)) return "GOVERNMENT";
  if ((preferences?.constraints ?? "").includes("government colleges")) return "GOVERNMENT";
  return null;
}

function extractBranch(
  question: string,
  preferences?: StudentPreferenceContext,
  suppressSubjectChemistry = false,
  namedCollegeCodes: readonly string[] = []
): string | null {
  const qLower = question.toLocaleLowerCase();
  if (namedCollegeCodes.length > 0) {
    const terms = qLower.match(/[\p{L}\p{N}]+/gu) ?? [];
    const stop = new Set(["engineering", "technology", "and", "the", "at", "in", "for", "what", "about", "course", "branch", "college", "programme", "program"]);
    const requestedTerms = new Set(terms.filter((term) => term.length >= 4 && !stop.has(term)));
    const scores = new Map<string, number>();
    for (const collegeCode of namedCollegeCodes) {
      const candidates = PRECOMPILED_OFFERINGS_BY_COLLEGE.get(collegeCode);
      if (!candidates) continue;
      for (const offering of candidates) {
        const codeMatch = offering.codeTest.test(question);
        const score = codeMatch ? 100 : offering.nameTerms.filter((term) => requestedTerms.has(term)).length;
        if (score > 0) scores.set(offering.code, Math.max(scores.get(offering.code) ?? 0, score));
      }
    }
    const best = Math.max(0, ...scores.values());
    const matches = [...scores].filter(([, score]) => score === best).map(([code]) => code);
    if (best > 0 && matches.length === 1) return matches[0] ?? null;
  }
  for (const rule of BRANCH_RULES) {
    if (suppressSubjectChemistry && rule.code === "CH") continue;
    if (firstPositiveMatch(question, rule.pattern) && VALID_BRANCHES.has(rule.code)) {
      return rule.code;
    }
  }
  // Use precompiled governed programme codes/names for branches not covered by common aliases.
  for (const entry of PRECOMPILED_SORTED_PROGRAMME_NAMES) {
    if (suppressSubjectChemistry && entry.code === "CH") continue;
    const hitCode = entry.codeNeedle !== null && entry.codeRegex !== null && qLower.includes(entry.codeNeedle) && firstPositiveMatch(question, entry.codeRegex);
    const hitName = qLower.includes(entry.nameNeedle) && firstPositiveMatch(question, entry.nameRegex);
    if ((hitCode || hitName) && VALID_BRANCHES.has(entry.code)) return entry.code;
  }
  const priorBranch = preferences?.branchInterest?.split(",")[0];
  if (priorBranch && VALID_BRANCHES.has(priorBranch)) return priorBranch;
  const interests = new Set(
    (preferences?.interests ?? "")
      .split(",")
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean)
  );
  if (interests.has("machines") && !interests.has("computing") && VALID_BRANCHES.has("ME")) return "ME";
  if (interests.has("computing") && !interests.has("machines") && VALID_BRANCHES.has("CS")) return "CS";
  if (interests.has("electronics") && !interests.has("biology") && !interests.has("computing") && VALID_BRANCHES.has("EC")) return "EC";
  if (!suppressSubjectChemistry && interests.has("chemistry") && !interests.has("biology") && !interests.has("physics") && VALID_BRANCHES.has("CH")) return "CH";
  if (interests.has("biology") && !interests.has("chemistry") && VALID_BRANCHES.has("BM")) return "BM";
  return null;
}

function extractQuota(question: string): M9Stage3HandoffSignal["quota"] {
  return /(?:7\.5%|7\.5\s*percent|govt\.?\s*school\s*quota|அரசுப்?\s*பள்ளி\s*(?:ஒதுக்கீடு|7\.5))/i.test(question)
    ? "GOVT_SCHOOL_7_5"
    : null;
}

export interface M9TurnSignals {
  readonly question: string;
  readonly collegeCodes: readonly string[];
  readonly programmeCodes: readonly string[];
  readonly community: CommunityCategory | null;
  readonly cutoff: string | null;
  readonly quota: M9Stage3HandoffSignal["quota"];
  readonly years: ReturnType<typeof extractRequestedYears>;
  readonly rounds: ReturnType<typeof extractRequestedRounds> | null;
  readonly pathwayIds: readonly string[];
  readonly isRawSubjectMarksQuery: boolean;
  readonly subjectMarks: M9SubjectMarks | null;
}

/** Request-scoped signals. Keep cutoff and community out of public state and provider payloads. */
export function extractM9TurnSignals(rawQuestion: string, includePublicDimensions = true): M9TurnSignals {
  const question = toNormalizedMentorText(rawQuestion);
  const { isRawSubjectMarksQuery, subjectMarks } = parseRawSubjectMarks(question);
  const cutoff = isRawSubjectMarksQuery ? (subjectMarks?.computedCutoff ?? null) : extractCutoff(question);
  const community = extractCommunity(question, cutoff !== null);
  const quota = extractQuota(question);
  const rounds = includePublicDimensions ? extractRequestedRounds(question, quota ?? "GENERAL_ACADEMIC") : null;
  const explicitAllRounds = /\ball\s+rounds?\b|அனைத்து\s*சுற்று|எல்லா\s*சுற்று/i.test(question);
  return {
    question, cutoff, community, quota, isRawSubjectMarksQuery, subjectMarks,
    collegeCodes: detectM9ExplicitCollegeCodes(question),
    programmeCodes: !includePublicDimensions || isRawSubjectMarksQuery ? [] : detectM9EducationalBranchCodes(question),
    years: includePublicDimensions ? extractRequestedYears(question) : { years: [], unsupportedYears: [], explicit: false },
    rounds: rounds !== "ALL" || explicitAllRounds ? rounds : null,
    pathwayIds: includePublicDimensions ? detectTrackBPathwayDomainIds(question) : [],
  };
}

export function detectM9Stage3Handoff(
  rawQuestion: string,
  preferences?: StudentPreferenceContext,
  effectiveRequest?: M9EffectiveRequest
): M9Stage3HandoffSignal {
  const { question, cutoff, community, quota, isRawSubjectMarksQuery, subjectMarks, collegeCodes: explicitCollegeCodes } =
    extractM9TurnSignals(rawQuestion, false);
  // A named entity such as "Anna University" is not a request to filter every
  // compared institution to UNIVERSITY type. Extract category filters only
  // from text outside the explicitly named governed institutions.
  const typeQuestion = removeGovernedCollegeMentions(question);
  const hasExplicitTypeFilter = /\b(?:government|govt\.?|aided|self[- ]financing|private|sfc)\s+(?:engineering\s+)?colleges?\b|\b(?:university|constituent)\s+(?:department|colleges?)\b|அரசு(?:ப்|க்)?\s*(?:பொறியியல்\s*)?கல்லூரி|சுயநிதி\s*கல்லூரி|பல்கலைக்கழக\s*(?:துறை|கல்லூரி)/i.test(typeQuestion);
  const educationalOnly = effectiveRequest?.intent === "EDUCATIONAL_EXPLORATION";
  const clarificationOnly = effectiveRequest?.intent === "CLARIFICATION";
  const effectiveFilters = educationalOnly || clarificationOnly ? {} : effectiveRequest?.activeSearch;
  const districts = effectiveRequest
    ? effectiveFilters?.districts?.length
      ? [...effectiveFilters.districts]
      : effectiveFilters?.district ? [effectiveFilters.district] : []
    : extractDistricts(question, preferences);
  const type = effectiveRequest
    ? (effectiveFilters?.institutionType as M9Stage3HandoffSignal["type"] | undefined) ?? null
    : explicitCollegeCodes.length > 0 && !hasExplicitTypeFilter
      ? null
      : extractInstitutionType(typeQuestion, preferences);
  const branch = effectiveRequest
    ? clarificationOnly ? null : educationalOnly ? extractBranch(question, preferences, isRawSubjectMarksQuery, explicitCollegeCodes) : effectiveFilters?.branch ?? null
    : extractBranch(question, preferences, isRawSubjectMarksQuery, explicitCollegeCodes);

  const noMarksPhrase =
    /\b(?:without|no|don't\s+have)\s+(?:any\s+)?marks?\b|(?:எந்த|ஒன்றும்)\s*மதிப்பெண்ணும்\s*(?:இல்லாமல்|இல்லாம|இல்லை)|மதிப்பெண்(?:ணும்)?\s*(?:இல்லாமல்|இல்லாம|தெரியாது)/i.test(
      question
    );
  const questionWithoutNegatedMarks = noMarksPhrase
    ? question.replace(/(?:எந்த|ஒன்றும்)?\s*மதிப்பெண்(?:ணும்)?\s*(?:இல்லாமல்|இல்லாம|இல்லை|தெரியாது)|\b(?:without|no|don't\s+have)\s+(?:any\s+)?marks?\b/gi, " ")
    : question;
  const hasHistoricalRetrievalTerm =
    /\b(?:cut[\s-]?off|historical|allotment|round\s*[123]|r[123]|202[4-7]|marks?)\b|கட்[\s-]?ஆஃப்|கட்\s*ஆப்|வரலாற்று|முந்தைய\s*(?:ஆண்டு\s*)?(?:ஒதுக்கீட்|தரவு|சேர்க்கை)|ஒதுக்கீட்டுத்?\s*(?:தரவு|பதிவு|மதிப்பெண்)|சுற்று/i.test(
      questionWithoutNegatedMarks
    );
  const isPolicyOrSchemeExplanationOnly =
    cutoff === null &&
    community === null &&
    !isRawSubjectMarksQuery &&
    !hasHistoricalRetrievalTerm &&
    districts.length === 0 &&
    explicitCollegeCodes.length === 0 &&
    (!branch || quota === "GOVT_SCHOOL_7_5") &&
    (/\b(?:explain(?:\s+about)?|what\s+is|tell\s+me\s+about|how\s+does|eligibility|rules?|scheme)\b|(?:பற்றி\s*(?:விளக்|சொல்|தெரி|கூறு)|என்றால்\s*என்ன|விதிமுறை|தகுதி)/i.test(
      question
    ));
  const isCutoffConceptOrWorryOnly =
    cutoff === null &&
    community === null &&
    !isRawSubjectMarksQuery &&
    effectiveRequest?.intent !== "DIRECTORY_SEARCH" &&
    (/\b(?:worried|scared|afraid|anxious|low|nervous|how\s+(?:do|can|should)\s+i\s+compare|what\s+does|why\s+is|meaning|explain)\b|பயம்|பயமாக|கவலை|குறைவாக|எப்படி\s*ஒப்பி|என்ன\s*அர்த்தம்/i.test(question) ||
      isPolicyOrSchemeExplanationOnly ||
      noMarksPhrase);
  const isCutoffOrCommunityQuery =
    !isCutoffConceptOrWorryOnly &&
    (effectiveRequest?.intent === "HISTORICAL_COMPARISON" ||
      isRawSubjectMarksQuery ||
      cutoff !== null ||
      /\bcut[\s-]?off\b|கட்\s*ஆஃப்|கட்-?ஆஃப்|கட் ஆப்|cutoff\s*(?:enna|evlo|evalo|how\s+much)/i.test(question) ||
      /வரலாற்று\s*(?:தரவு|ஒதுக்கீட்)|முந்தைய\s*(?:ஆண்டு\s*)?(?:ஒதுக்கீட்(?:டு|டை|ட)?|ஒதுக்கீடு|தரவு|சேர்க்கை)|ஒதுக்கீட்டுத்?\s*(?:தரவு|பதிவு|விவரம்)/i.test(question) ||
      (community !== null &&
        (/\b(?:cutoff|cut-off|marks?|compare|eligible|list|colleges?)\b|கட்-?ஆஃப்|மதிப்பெண்|கல்லூரி|ஒப்பிடு/i.test(questionWithoutNegatedMarks) ||
          question.trim().length <= 24)));

  const isCollegeFilterQuery =
    (districts.length > 0 || type !== null || explicitCollegeCodes.length > 0) &&
    (/\b(?:colleges?|clg|list|show|browse|filter|find)\b|கல்லூரி|பட்டியல்|பார்க்க|காட்டு/i.test(question) ||
      question.trim().split(/\s+/).length <= 8);

  return {
    cutoff,
    community,
    quota,
    subjectMarks,
    isRawSubjectMarksQuery,
    districts,
    explicitCollegeCodes,
    hasAmbiguousCollegeMention: hasAmbiguousM9CollegeMention(question),
    type,
    branch,
    isCutoffOrCommunityQuery,
    isCollegeFilterQuery,
  };
}

function formatDistrictLabel(district: string, language: SupportedLanguage): string {
  return language === "ta" ? DISTRICT_TA_MAP.get(district) ?? district : district;
}

export function formatM9BranchLabel(branchCode: string, language: SupportedLanguage): string {
  const hit = BRANCH_RULES.find((r) => r.code === branchCode);
  if (!hit) return [...(GOVERNED_PROGRAMME_NAMES.get(branchCode.toUpperCase()) ?? [])][0] ?? branchCode;
  return language === "ta" ? hit.taLabel : hit.enLabel;
}

function formatTypeLabel(type: NonNullable<M9Stage3HandoffSignal["type"]>, language: SupportedLanguage): string {
  if (language === "ta") {
    if (type === "GOVERNMENT") return "அரசுக் கல்லூரிகள்";
    if (type === "AIDED") return "அரசு உதவி பெறும் கல்லூரிகள்";
    if (type === "CONSTITUENT") return "பல்கலைக்கழக உறுப்புக் கல்லூரிகள்";
    if (type === "UNIVERSITY") return "பல்கலைக்கழகக் கல்லூரிகள்";
    return "சுயநிதிக் கல்லூரிகள்";
  }
  if (type === "GOVERNMENT") return "Government colleges";
  if (type === "AIDED") return "Government-Aided colleges";
  if (type === "CONSTITUENT") return "Anna University Constituent colleges";
  if (type === "UNIVERSITY") return "University departments/colleges";
  return "Self-Financing colleges";
}

function findPublicAlternativeType(
  district: string | undefined,
  requestedType: M9Stage3HandoffSignal["type"],
  branch: string | null
): "UNIVERSITY" | "CONSTITUENT" | null {
  if (!requestedType || !district || requestedType !== "GOVERNMENT") return null;
  const matchingDistrict = Object.entries(COHORT_300_METADATA).filter(([, meta]) =>
    matchesCollegeDistrictFilter(meta, district)
  );
  const offersBranch = (code: string): boolean => {
    if (!branch) return true;
    const set = OFFERINGS_BY_COLLEGE.get(code);
    return Boolean(set && set.has(branch));
  };
  if (matchingDistrict.some(([code, meta]) => meta.type.toUpperCase() === "GOVERNMENT" && offersBranch(code))) {
    return null;
  }
  if (matchingDistrict.some(([code, meta]) => meta.type.toUpperCase() === "UNIVERSITY" && offersBranch(code))) {
    return "UNIVERSITY";
  }
  if (matchingDistrict.some(([code, meta]) => meta.type.toUpperCase() === "CONSTITUENT" && offersBranch(code))) {
    return "CONSTITUENT";
  }
  return null;
}

export interface M9DeterministicCollegePreview {
  readonly lines: readonly string[];
  readonly directoryMatches: readonly M9DirectoryCollegeSummary[];
  readonly groundedNumbers: readonly number[];
  readonly includesChennaiUnivAsGovt: boolean;
}

const PREVIEW_BRANCH_PRIORITY = ["CS", "IT", "EC", "EE", "ME", "CE", "CH", "BT", "AD", "AM", "AE", "AR"] as const;

function previewTypeTag(metaType: string, language: SupportedLanguage): string {
  const ta = language === "ta";
  switch (metaType.toUpperCase()) {
    case "GOVERNMENT":
      return ta ? "அரசு" : "Govt";
    case "AIDED":
      return ta ? "அரசு உதவி" : "Govt Aided";
    case "UNIVERSITY":
      return ta ? "அண்ணா பல்கலை" : "Anna Univ";
    case "CONSTITUENT":
      return ta ? "உறுப்புக் கல்லூரி" : "Constituent";
    default:
      return ta ? "சுயநிதி" : "Private";
  }
}

function previewCollegeShortName(name: string): string {
  return name
    .split(",")[0]
    .replace(/\s*\([^)]*autonom[^)]*\)/gi, "")
    .trim();
}

/**
 * Computes a neutral, deterministic sample of up to 5 governed colleges (with
 * 2026 Round 1 observed minimums when applicable) for immediate clarity in chat.
 * Never ranks, recommends, or stores student marks.
 */
export function buildM9DeterministicCollegePreview(
  signal: M9Stage3HandoffSignal,
  language: SupportedLanguage,
  repository: HistoricalRepository = HISTORICAL_OBSERVATIONS,
  options?: { readonly question?: string }
): M9DeterministicCollegePreview {
  const ta = language === "ta";
  const hasSearchContext =
    signal.districts.length > 0 ||
    signal.type !== null ||
    signal.branch !== null ||
    (signal.cutoff !== null && signal.community !== null);
  if (!hasSearchContext || signal.hasAmbiguousCollegeMention) {
    return { lines: [], directoryMatches: [], groundedNumbers: [], includesChennaiUnivAsGovt: false };
  }

  const parsedCutoff = signal.cutoff !== null ? Number(signal.cutoff) : null;
  const studentCutoff = parsedCutoff !== null && Number.isFinite(parsedCutoff) ? parsedCutoff : null;
  const community = signal.community ?? "OC";
  const quota = signal.quota ?? "GENERAL_ACADEMIC";
  const qOpt = options?.question?.trim() ?? "";
  const yearParse = qOpt ? extractRequestedYears(qOpt, repository.getAvailableYears()) : { years: [2026], unsupportedYears: [], explicit: false };
  const targetYear = yearParse.explicit && yearParse.years.length > 0 ? yearParse.years[yearParse.years.length - 1]! : 2026;
  const requestedRounds = qOpt ? extractRequestedRounds(qOpt, quota) : quota === "GOVT_SCHOOL_7_5" ? "ALL" : (["ROUND_1"] as const);
  const explicitSingleRound =
    Array.isArray(requestedRounds) && requestedRounds.length === 1 ? requestedRounds[0] : null;
  const hasChennaiDistrict = signal.districts.some((d) => d.trim().toLowerCase() === "chennai");

  const allowAltPublicForDistrict =
    signal.type === "GOVERNMENT" &&
    signal.districts.length === 1 &&
    !hasChennaiDistrict &&
    findPublicAlternativeType(signal.districts[0], signal.type, signal.branch) !== null;

  interface CandidateRow {
    readonly code: string;
    readonly name: string;
    readonly shortName: string;
    readonly district: string;
    readonly metaType: string;
    readonly branchCode: string;
    readonly matchingBranches: readonly string[];
    readonly observedMin: number | null;
    readonly roundObservations: readonly { readonly round: string; readonly mark: number }[];
  }

  const candidates: CandidateRow[] = [];
  let includesChennaiUnivAsGovt = false;

  for (const [collegeCode, meta] of Object.entries(COHORT_300_METADATA)) {
    // GAP-04A: General held-data governance — never expose held institutions in historical previews.
    if (repository.isCollegeHeld(collegeCode)) continue;
    if (signal.explicitCollegeCodes.length > 0 && !signal.explicitCollegeCodes.includes(collegeCode)) continue;
    if (signal.districts.length > 0 && !signal.districts.some((d) => matchesCollegeDistrictFilter(meta, d, signal.type ?? ""))) {
      continue;
    }
    const metaType = meta.type.toUpperCase();
    if (signal.type) {
      const matched =
        signal.districts.length > 0
          ? matchesCollegeTypeFilter(meta, metaType, signal.type, signal.districts[0])
          : allowAltPublicForDistrict
            ? metaType === "GOVERNMENT" || metaType === "UNIVERSITY" || metaType === "CONSTITUENT"
            : metaType === signal.type;
      if (!matched) continue;
    }

    const offered = OFFERINGS_BY_COLLEGE.get(collegeCode);
    if (!offered || offered.size === 0) continue;
    if (signal.branch && !offered.has(signal.branch)) continue;

    const chosenBranch =
      signal.branch ??
      PREVIEW_BRANCH_PRIORITY.find((b) => offered.has(b)) ??
      [...offered][0];
    if (!chosenBranch) continue;
    if (repository.isOfferingHeld(collegeCode, chosenBranch)) continue;

    let observedMin: number | null = null;
    const roundObservations: { round: string; mark: number }[] = [];
    if (signal.cutoff !== null || signal.community !== null) {
      if (quota === "GOVT_SCHOOL_7_5" || (Array.isArray(requestedRounds) && requestedRounds.length > 1) || (qOpt && requestedRounds === "ALL" && /\ball\s+rounds?\b|எல்லா\s*சுற்று/i.test(qOpt))) {
        // GAP-05: Preserve explicit year and individual rounds without synthetic aggregation.
        const obsList = repository.getObservationsForOffering({
          collegeCode,
          programmeCode: chosenBranch,
          years: [targetYear],
          ...(Array.isArray(requestedRounds) ? { rounds: requestedRounds } : {}),
          quota,
          community,
          includeHeld: false,
        });
        for (const obs of obsList) {
          const rTag = obs.round === "ROUND_1" ? "R1" : obs.round === "ROUND_2" ? "R2" : "R3";
          roundObservations.push({ round: rTag, mark: obs.derivedMinimumMark });
          if (observedMin === null || obs.derivedMinimumMark < observedMin) {
            observedMin = obs.derivedMinimumMark;
          }
        }
      } else {
        const activeRound = explicitSingleRound ?? "ROUND_1";
        const cmp = compareOffering(
          {
            studentCutoff,
            year: targetYear,
            stage: "PROVISIONAL_ALLOTMENT",
            round: activeRound,
            quota,
            community,
            collegeCode,
            programmeCode: chosenBranch,
            metricType: "DERIVED_PROVISIONAL_ALLOTMENT_MINIMUM_MARK",
          },
          repository
        );
        if ((cmp.status === "AVAILABLE" || cmp.status === "STUDENT_CUTOFF_MISSING") && cmp.historicalMin !== null) {
          observedMin = cmp.historicalMin;
          const rTag = activeRound === "ROUND_1" ? "R1" : activeRound === "ROUND_2" ? "R2" : "R3";
          roundObservations.push({ round: rTag, mark: cmp.historicalMin });
        }
      }
    }

    if (signal.type === "GOVERNMENT" && hasChennaiDistrict && CHENNAI_PUBLIC_UNIV_CAMPUS_CODES.has(collegeCode)) {
      includesChennaiUnivAsGovt = true;
    }

    candidates.push({
      code: meta.code,
      name: meta.name,
      shortName: previewCollegeShortName(meta.name),
      district: meta.district,
      metaType,
      branchCode: chosenBranch,
      matchingBranches: signal.branch ? [signal.branch] : [...offered].slice(0, 5),
      observedMin,
      roundObservations,
    });
  }

  if (candidates.length === 0) {
    return { lines: [], directoryMatches: [], groundedNumbers: [], includesChennaiUnivAsGovt: false };
  }

  const compareNeutralFallback = (a: CandidateRow, b: CandidateRow): number => {
    const tierA = signal.type === "GOVERNMENT" && a.metaType === "GOVERNMENT" ? 0 : 1;
    const tierB = signal.type === "GOVERNMENT" && b.metaType === "GOVERNMENT" ? 0 : 1;
    if (tierA !== tierB) return tierA - tierB;
    const sapA = a.code === "3" ? 1 : 0;
    const sapB = b.code === "3" ? 1 : 0;
    if (sapA !== sapB) return sapA - sapB;
    return parseInt(a.code, 10) - parseInt(b.code, 10);
  };

  const PREVIEW_LIMIT = 5;
  let picked: CandidateRow[];
  if (studentCutoff !== null) {
    const withCutoff = candidates.filter((c) => c.observedMin !== null);
    const withoutCutoff = candidates.filter((c) => c.observedMin === null).sort(compareNeutralFallback);
    const closeAbove = withCutoff
      .filter((c) => c.observedMin! > studentCutoff && c.observedMin! <= studentCutoff + 5)
      .sort((a, b) => (a.observedMin! - b.observedMin!) || compareNeutralFallback(a, b));
    const farAbove = withCutoff
      .filter((c) => c.observedMin! > studentCutoff + 5)
      .sort((a, b) => (a.observedMin! - b.observedMin!) || compareNeutralFallback(a, b));
    const atOrBelow = withCutoff
      .filter((c) => c.observedMin! <= studentCutoff)
      .sort((a, b) => (b.observedMin! - a.observedMin!) || compareNeutralFallback(a, b));

    const selected = new Set<CandidateRow>();
    const desiredAbove = Math.min(closeAbove.length, Math.max(2, PREVIEW_LIMIT - atOrBelow.length));
    for (const row of closeAbove.slice(0, desiredAbove)) selected.add(row);
    for (const row of atOrBelow) {
      if (selected.size >= PREVIEW_LIMIT) break;
      selected.add(row);
    }
    for (const row of [...closeAbove.slice(desiredAbove), ...farAbove, ...withoutCutoff]) {
      if (selected.size >= PREVIEW_LIMIT) break;
      selected.add(row);
    }

    picked = [...selected].sort((a, b) => {
      const aAvail = a.observedMin !== null;
      const bAvail = b.observedMin !== null;
      if (aAvail !== bAvail) return aAvail ? -1 : 1;
      if (a.observedMin !== null && b.observedMin !== null && b.observedMin !== a.observedMin) {
        return b.observedMin - a.observedMin;
      }
      return compareNeutralFallback(a, b);
    });
  } else {
    picked = [...candidates].sort((a, b) => {
      const aAvail = a.observedMin !== null;
      const bAvail = b.observedMin !== null;
      if (aAvail !== bAvail) return aAvail ? -1 : 1;
      if (a.observedMin !== null && b.observedMin !== null && b.observedMin !== a.observedMin) {
        return b.observedMin - a.observedMin;
      }
      return compareNeutralFallback(a, b);
    }).slice(0, PREVIEW_LIMIT);
  }
  const groundedNumbers = new Set<number>();
  if (studentCutoff !== null) groundedNumbers.add(studentCutoff);

  const lines = picked.map((row) => {
    const typeLabel = previewTypeTag(row.metaType, language);
    if (row.roundObservations.length > 0) {
      for (const ro of row.roundObservations) groundedNumbers.add(ro.mark);
      if (quota === "GOVT_SCHOOL_7_5") {
        const roundStr = row.roundObservations.map((ro) => `${ro.round} ${ro.mark.toFixed(2)}`).join(" · ");
        return `• ${row.shortName} (${row.code}) [${typeLabel}] — ${row.branchCode}: ${targetYear} (7.5%) ${roundStr} (${community})`;
      }
      const roundStr = row.roundObservations.map((ro) => `${ro.round} ${ro.mark.toFixed(2)}`).join(" · ");
      return ta
        ? `• ${row.shortName} (${row.code}) [${typeLabel}] — ${row.branchCode}: ${targetYear} ${roundStr} (${community})`
        : `• ${row.shortName} (${row.code}) [${typeLabel}] — ${row.branchCode}: ${targetYear} ${row.roundObservations.length === 1 ? `${row.roundObservations[0]!.round} min ${row.observedMin!.toFixed(2)}` : roundStr} (${community})`;
    }
    return `• ${row.shortName} (${row.code}) [${typeLabel}] — ${row.matchingBranches.slice(0, 3).join(", ")}`;
  });

  const directoryMatches: M9DirectoryCollegeSummary[] = picked.map((row) => ({
    college_code: row.code,
    college_name: row.name,
    district: row.district,
    institution_type: row.metaType,
    matching_branches: row.matchingBranches,
  }));

  return {
    lines,
    directoryMatches,
    groundedNumbers: [...groundedNumbers],
    includesChennaiUnivAsGovt,
  };
}

export function buildM9CutoffHandoffReply(
  signal: M9Stage3HandoffSignal,
  language: SupportedLanguage,
  question = "",
  onGovernedLookup?: (context: MentorHistoricalContext, extra?: { readonly programmeCodes?: readonly string[] }) => void
): string {
  const ta = language === "ta";
  if (signal.isCutoffOrCommunityQuery && signal.hasAmbiguousCollegeMention) {
    const candidates = signal.explicitCollegeCodes.map((code) => {
      const meta = COHORT_300_METADATA[code];
      return meta ? `${meta.name} (${meta.code})` : code;
    });
    return ta
      ? `இந்தக் கல்லூரிச் சுருக்கப்பெயர் ஒன்றுக்கு மேற்பட்ட ஆளுகை செய்யப்பட்ட பதிவுகளுடன் பொருந்துகிறது: ${candidates.join("; ")}. எந்தக் கல்லூரி என்று பெயர் அல்லது குறியீட்டுடன் தெரிவிக்கவும். அதன் பிறகு, கட்-ஆஃப் மதிப்பெண்ணையும் சமூகப் பிரிவையும் தனிப்பட்ட ஒப்பீட்டுப் படிவத்தில் உள்ளிட்டு முந்தைய ஒதுக்கீட்டு தரவைப் பார்க்கலாம்; அவை உரையாடலில் சேமிக்கப்படாது.`
      : `That college abbreviation matches multiple governed records: ${candidates.join("; ")}. Tell me the exact college name or code first. Then you can enter your cutoff and community in the private comparison form; those values are not retained in this conversation.`;
  }

  // M11-T03: Direct governed multi-year, multi-round, dual-variant, held-college, or unpublished-year historical lookup
  const trimmedQ = question.trim();
  if (trimmedQ && !signal.isRawSubjectMarksQuery) {
    const yearParse = extractRequestedYears(trimmedQ);
    // Reuse the shared governed programme recognizer so deterministic retrieval
    // retains every programme explicitly requested in this turn.
    const requestedProgrammeCodes = [...new Set(extractM9TurnSignals(trimmedQ).programmeCodes)];
    const hasExplicitFutureOnly = yearParse.unsupportedYears.length > 0 && yearParse.years.length === 0;
    const namedColleges = [...new Set([...signal.explicitCollegeCodes, ...detectM9ExplicitCollegeCodes(trimmedQ)])];
    const hasHeldCollege = namedColleges.some((c) => HISTORICAL_OBSERVATIONS.isCollegeHeld(c));
    const asksDistrictHistoricalRows =
      signal.cutoff === null &&
      namedColleges.length === 0 && signal.districts.length >= 1 && Boolean(signal.branch) && yearParse.explicit &&
      /\b(?:historical|history|allotment|observation|observations|records?|cut[- ]?offs?)\b|வரலாற்று|ஒதுக்கீட்டு(?:த்?\s*(?:தரவு|பதிவு|விவரம்)|ப்?\s*பதிவ)?|கட்-?ஆஃப்|முந்தைய\s*(?:ஒதுக்கீடு|ஒதுக்கீட்டு|கட்)/i.test(trimmedQ);
    if (asksDistrictHistoricalRows) {
      const districts = signal.districts;
      const district = districts[0]!;
      const districtCollegeCodes = Object.entries(COHORT_300_METADATA)
        .filter(([code, meta]) =>
          districts.some(
            (d) =>
              matchesCollegeDistrictFilter(meta, d) &&
              (!signal.type || matchesCollegeTypeFilter({ code, type: meta.type }, meta.type, signal.type, d))
          ) &&
          (requestedProgrammeCodes.length > 0
            ? requestedProgrammeCodes.some((programme) => OFFERINGS_BY_COLLEGE.get(code)?.has(programme))
            : OFFERINGS_BY_COLLEGE.get(code)?.has(signal.branch!))
        )
        .map(([code]) => code)
        .sort((a, b) => Number(a) - Number(b));
      const rounds = extractRequestedRounds(trimmedQ, signal.quota ?? "GENERAL_ACADEMIC");
      const query = {
        collegeCodes: districtCollegeCodes,
        programmeCodes: requestedProgrammeCodes.length > 0 ? requestedProgrammeCodes : [signal.branch!],
        years: yearParse.years,
        unsupportedYears: yearParse.unsupportedYears,
        rounds,
        quota: signal.quota ?? "GENERAL_ACADEMIC" as const,
        communities: signal.community ? [signal.community] : [],
        communityExplicit: signal.community !== null,
        language,
      };
      onGovernedLookup?.({
        ...(districtCollegeCodes.length ? { collegeCodes: districtCollegeCodes } : {}),
        ...(districts.length === 1 ? { district } : { districts }),
        ...(signal.type ? { institutionType: signal.type } : {}),
        ...(signal.branch ? { branch: signal.branch } : {}),
        branchCodes: query.programmeCodes,
        quota: query.quota,
        years: yearParse.years,
        rounds: rounds === "ALL" ? "ALL" : [...rounds],
      }, { programmeCodes: [signal.branch!] });
      const districtLabel = districts.map((d) => formatDistrictLabel(d, language)).join(language === "ta" ? ", " : ", ");
      const branchLabelText = formatM9BranchLabel(signal.branch!, language);
      const typeText = signal.type ? formatTypeLabel(signal.type, language) : "";
      if (districtCollegeCodes.length === 0) {
        return ta
          ? `${districtLabel} மாவட்ட${districts.length > 1 ? "ங்களில்" : "த்தில்"} நீங்கள் கேட்ட ${typeText ? `${typeText} வகை ` : ""}${branchLabelText} படிப்புக்கான ஆளுகை செய்யப்பட்ட வரலாற்றுப் பதிவுகள் இந்தத் தரவில் இல்லை. வேறு கல்லூரி வகைகளையோ அருகிலுள்ள மாவட்டங்களையோ மாற்றிக் காட்டவில்லை — முழுப் பட்டியலை tneaonline.org-இல் சரிபார்க்கவும்.`
          : `No governed colleges in ${districtLabel} match that exact ${typeText ? `${typeText} ` : ""}${branchLabelText} filter in this dataset, so I have not substituted other institution types or districts. Check the current official directory at tneaonline.org or widen your filter explicitly.`;
      }
      const result = retrieveGovernedHistoricalRecords(query);
      const altTypeNote = (() => {
        if (districts.length !== 1) return "";
        const alt = findPublicAlternativeType(district, signal.type, signal.branch);
        if (!alt) return "";
        const altLabel = formatTypeLabel(alt, language);
        return ta
          ? `\n\nகல்லூரி வகை விளக்கம்: ${districtLabel} மாவட்டத்தில் தனி அரசுப் பொறியியல் கல்லூரிகளில் ${branchLabelText} பட்டியலில் இல்லை; கீழே காட்டப்படும் ${altLabel} (உறுப்புக் கல்லூரி) TNEA வகைப்பாட்டில் அரசு பல்கலைக்கழக வளாகமாகப் பிரிக்கப்படுகிறது (அரசு உதவிபெறும் / சுயநிதி கல்லூரிகள் இதில் சேர்க்கப்படவில்லை).`
          : `\n\nOwnership category note: No standalone Government-type college in ${districtLabel} lists ${branchLabelText}; the ${altLabel} campus shown above is classified as an Anna University Constituent campus (Aided and Self-Financing colleges are excluded).`;
      })();
      const districtScopeWord = language === "ta"
        ? (districts.length > 1 ? "மாவட்டங்கள்" : "மாவட்டம்")
        : (districts.length > 1 ? "districts" : "district");
      const districtLead = language === "ta"
        ? `${districtLabel} ${districtScopeWord} · ${yearParse.years.join(", ")} · ${branchLabelText} — கேட்ட வரலாற்று வரம்பு:`
        : `Requested historical scope — ${districtLabel} ${districtScopeWord} · ${yearParse.years.join(", ")} · ${branchLabelText}:`;
      return `${districtLead}\n${formatGovernedHistoricalReply(result, query)}${altTypeNote}`;
    }
    const asksMultiYearOrRoundOrVariant =
      yearParse.explicit ||
      (signal.cutoff === null && /\b(?:historical|history|allotment|observation|observations|records?|all\s+cutoffs?|all\s+years?)\b|வரலாற்று|முந்தைய|ஒதுக்கீட்டு/i.test(trimmedQ)) ||
      /\b(?:round\s*[123]|r[123]|all\s+rounds?|trend|self[\s-]*supporting|\(ss\)|\bCM\b|\bEM\b)\b|மாற்றம்|2024|2025|2026|2027|சுற்று/i.test(trimmedQ);

    if (hasExplicitFutureOnly || hasHeldCollege || (namedColleges.length > 0 && asksMultiYearOrRoundOrVariant)) {
      const quota: QuotaStream = signal.quota ?? "GENERAL_ACADEMIC";
      const rounds = extractRequestedRounds(trimmedQ, quota);
      const communities = signal.community ? [signal.community] : [];
      const progCodes = new Set<string>(requestedProgrammeCodes);
      let ambiguousVariantNote = false;
      for (const cCode of namedColleges) {
        const res = extractExplicitVariantProgrammeCodes(trimmedQ, cCode, signal.branch);
        for (const p of res.codes) progCodes.add(p);
        if (res.ambiguousVariant) ambiguousVariantNote = true;
      }
      // Preserve explicit branch only if it is actually offered by at least one requested college
      if (progCodes.size === 0 && signal.branch) {
        const validForCollege = namedColleges.some((c) => OFFERINGS_BY_COLLEGE.get(c)?.has(signal.branch!));
        if (validForCollege) progCodes.add(signal.branch);
      }
      // F02: Never implicitly default to CS or another branch when no programme was specified.
      if (progCodes.size === 0 && !hasHeldCollege && !hasExplicitFutureOnly && namedColleges.length > 0) {
        const collegeLines = namedColleges.slice(0, 2).map((cCode) => {
          const meta = COHORT_300_METADATA[cCode];
          const cName = meta ? `${meta.name} (${cCode})` : `College ${cCode}`;
          const offs = HISTORICAL_OBSERVATIONS.getAllGovernedOfferings()
            .filter((o) => o.collegeCode === cCode)
            .sort((a, b) => a.programmeCode.localeCompare(b.programmeCode));
          const listStr = offs.map((o) => `${o.programmeCode} (${o.programmeName})`).join(", ");
          return `• ${cName}: ${listStr}`;
        });
        return ta
          ? `ஒவ்வொரு பொறியியல் பாடப்பிரிவிற்கும் (மற்றும் Regular / Self-Supporting (SS) பிரிவுகளுக்கும்) முந்தைய கட்-ஆஃப் தனித்தனியாக மாறும்; ஒரு பிரிவின் கட்-ஆஃப்பை முழுக் கல்லூரிக்கும் பிரதிநிதியாகக் காட்ட முடியாது.\n\nகீழ்க்காணும் ஆளுகை செய்யப்பட்ட பாடப்பிரிவுகளில் எந்தப் பிரிவின் வரலாற்று கட்-ஆஃப்பைப் பார்க்க விரும்புகிறீர்கள்?\n${collegeLines.join("\n")}`
          : `Historical cutoffs vary by engineering programme (and by Regular vs. Self-Supporting (SS) variants where offered), so no single programme can represent the entire college.\n\nWhich governed programme would you like to check from the available listings below?\n${collegeLines.join("\n")}`;
      }

      const govQuery = {
        collegeCodes: namedColleges,
        programmeCodes: [...progCodes],
        years: yearParse.years,
        unsupportedYears: yearParse.unsupportedYears,
        rounds,
        quota,
        communities,
        communityExplicit: signal.community !== null,
        language,
      };
      const govResult = retrieveGovernedHistoricalRecords(govQuery);
      onGovernedLookup?.({
        ...(namedColleges.length ? { collegeCodes: namedColleges } : {}),
        ...(signal.districts[0] ? { district: signal.districts[0] } : {}),
        ...(signal.type ? { institutionType: signal.type } : {}),
        ...(progCodes.size === 1 ? { branch: [...progCodes][0] } : {}),
        branchCodes: [...progCodes],
        quota,
        years: yearParse.years,
        rounds: rounds === "ALL" ? "ALL" : [...rounds],
      }, { programmeCodes: [...progCodes] });
      return formatGovernedHistoricalReply(govResult, govQuery, { ambiguousVariantNote });
    }
  }
  if (signal.isRawSubjectMarksQuery) {
    if (signal.subjectMarks) {
      const { maths, physics, chemistry, computedCutoff } = signal.subjectMarks;
      if (ta) {
        return (
          `உங்கள் 12-ஆம் வகுப்பு மதிப்பெண்கள் (கணிதம் ${maths}, இயற்பியல் ${physics}, வேதியியல் ${chemistry}) அடிப்படையில் TNEA கட்-ஆஃப் = ${maths} + (${physics} ÷ 2) + (${chemistry} ÷ 2) = ${computedCutoff} / 200.\n\n` +
          `இந்த மதிப்பெண் AI-க்கு அனுப்பப்படாமல் கீழே உள்ள பொத்தான் வழியாக நேராக 2024–2026 முந்தைய ஒதுக்கீட்டுத் தரவுடன் ஒப்பிடப் பயன்படும் — இறுதி விருப்ப வரிசை உங்கள் கையில்தான் உள்ளது.`
        );
      }
      return (
        `Using your Class 12 marks (Maths ${maths}, Physics ${physics}, Chemistry ${chemistry}), the TNEA cutoff formula gives ${maths} + (${physics} ÷ 2) + (${chemistry} ÷ 2) = ${computedCutoff} / 200.\n\n` +
        `Your marks stay out of AI and load straight into the deterministic 2024–2026 allotment comparison view below so you can explore past observations calmly.`
      );
    }
    return ta
      ? `கல்லூரி ஒப்பீட்டைப் பார்க்க முதலில் TNEA கட்-ஆஃப் (200-க்கு) கணக்கிட வேண்டும்: கணிதம் + (இயற்பியல் ÷ 2) + (வேதியியல் ÷ 2). மூன்று பாட மதிப்பெண்களையும் (எ.கா. Maths 92 Physics 84 Chemistry 88) அல்லது கணக்கிட்ட கட்-ஆஃப்பைக் கொடுத்தால் உடனே ஒப்பீட்டுக் கருவியைத் திறக்கலாம்.`
      : `To open college cutoff comparison, we use the TNEA cutoff out of 200: Maths + (Physics ÷ 2) + (Chemistry ÷ 2). Share all three MPC scores or your calculated cutoff to open the comparison tool directly.`;
  }

  const parts: string[] = [];
  if (signal.branch) parts.push(ta ? `துறை: ${formatM9BranchLabel(signal.branch, "ta")}` : `Branch: ${formatM9BranchLabel(signal.branch, "en")}`);
  if (signal.districts.length > 0) {
    const label = signal.districts.map((d) => formatDistrictLabel(d, language)).join(", ");
    parts.push(ta ? `மாவட்டம்: ${label}` : `District: ${label}`);
  }
  if (signal.type) parts.push(ta ? `வகை: ${formatTypeLabel(signal.type, "ta")}` : `Type: ${formatTypeLabel(signal.type, "en")}`);

  const scopeLine =
    parts.length > 0
      ? ta
        ? `நீங்கள் கேட்ட ${parts.join(" · ")} விவரங்களுடன்`
        : `for ${parts.join(" · ")}`
      : ta
        ? "உங்கள் கட்-ஆஃப் விவரங்களுடன்"
        : "with your marks";

  const altType = signal.districts.length === 1
    ? findPublicAlternativeType(signal.districts[0], signal.type, signal.branch)
    : null;
  const mismatchNote = altType
    ? (() => {
        const distLabel = formatDistrictLabel(signal.districts[0], language);
        const branchText = signal.branch ? formatM9BranchLabel(signal.branch, language) : "";
        const altLabel = formatTypeLabel(altType, language);
        return ta
          ? `\n\nகுறிப்பு: ${distLabel} மாவட்டத்தில் தனி அரசுப் பொறியியல் கல்லூரி${branchText ? `களில் ${branchText}` : ""} இல்லை; ${altLabel} தனியாக வகைப்படுத்தப்பட்டாலும் அரசு வளாகங்களாகக் கீழே காட்டப்படுகின்றன.`
          : `\n\nNote: Pure Government colleges in ${distLabel}${branchText ? ` do not list ${branchText}` : " are not listed"}; ${altLabel} are classified separately under DOTE while your Government filter is preserved.`;
      })()
    : "";

  const preview = buildM9DeterministicCollegePreview(signal, language, HISTORICAL_OBSERVATIONS, { question: trimmedQ });
  const is75Quota = signal.quota === "GOVT_SCHOOL_7_5";
  const hdrYearParse = trimmedQ ? extractRequestedYears(trimmedQ) : { years: [2026], unsupportedYears: [], explicit: false };
  const hdrYear = hdrYearParse.explicit && hdrYearParse.years.length > 0 ? hdrYearParse.years[hdrYearParse.years.length - 1]! : 2026;
  const hdrRounds = trimmedQ ? extractRequestedRounds(trimmedQ, signal.quota ?? "GENERAL_ACADEMIC") : is75Quota ? "ALL" : (["ROUND_1"] as const);
  const hdrRoundLabelTa = is75Quota
    ? Array.isArray(hdrRounds) && hdrRounds.length === 1
      ? `7.5% அரசுப் பள்ளி ஒதுக்கீடு (${hdrRounds[0] === "ROUND_1" ? "சுற்று-1" : hdrRounds[0] === "ROUND_2" ? "சுற்று-2" : "சுற்று-3"})`
      : "7.5% அரசுப் பள்ளி ஒதுக்கீடு (R1–R3)"
    : Array.isArray(hdrRounds) && hdrRounds.length === 1
      ? hdrRounds[0] === "ROUND_1" ? "சுற்று-1" : hdrRounds[0] === "ROUND_2" ? "சுற்று-2" : "சுற்று-3"
      : "சுற்று-1";
  const hdrRoundLabelEn = is75Quota
    ? Array.isArray(hdrRounds) && hdrRounds.length === 1
      ? `7.5% Govt School Quota (${hdrRounds[0] === "ROUND_1" ? "Round 1" : hdrRounds[0] === "ROUND_2" ? "Round 2" : "Round 3"})`
      : "7.5% Govt School Quota (R1–R3)"
    : Array.isArray(hdrRounds) && hdrRounds.length === 1
      ? hdrRounds[0] === "ROUND_1" ? "Round 1" : hdrRounds[0] === "ROUND_2" ? "Round 2" : "Round 3"
      : "Round 1";
  const previewBlock = preview.lines.length > 0
    ? (ta
        ? `\n\n${signal.cutoff !== null ? `உங்கள் கட்-ஆஃப் மதிப்பெண்ணுக்கு அருகிலுள்ள ${hdrYear} ${hdrRoundLabelTa} மாதிரிப் பட்டியல் (அதிகம் → குறைவு; இது தரவரிசை அல்லது சேர்க்கை உத்தரவாதம் அல்ல):` : "பொருந்தும் கல்லூரிகள் (மாதிரி):"}`
        : `\n\n${signal.cutoff !== null ? `Sample ${hdrYear} ${hdrRoundLabelEn} observations around your cutoff (high to low — not a ranking or admission guarantee):` : "Matching governed colleges:"}`) +
      `\n${preview.lines.join("\n")}`
    : "";

  const qText = question.trim();
  let conceptualIntro = "";
  if (qText && (signal.cutoff === null || signal.community === null)) {
    const asksConfirm = /\b(?:confirm|guarantee|sure)\b|confirm-?ஆ|உறுதி(?:யா)?/i.test(qText);
    const asksSmallDiff = /(?:0\.5|0\.25|half|small|decimal|tie).{0,28}(?:mark|மதிப்பெண்|difference|வித்தியாச)|competition|போட்டி/i.test(qText);
    const asksAltDegree = /\b(?:other\s+degree|another\s+degree|b\.?sc|diploma|polytechnic)\b|வேற\s*(?:degree|படிப்பு|டிகிரி)|இன்ஜினியரிங்\s*படிக்கலாமா/i.test(qText);
    if (asksConfirm) {
      conceptualIntro = ta
        ? "முந்தைய ஆண்டு கட்-ஆஃப் மதிப்பெண்ணுக்குச் சமமாகவோ சற்று அதிகமாகவோ இருந்தாலும், இந்த ஆண்டு இடம் உறுதியாகக் கிடைக்கும் (confirm) என்று சொல்ல முடியாது. ஒவ்வொரு ஆண்டும் விண்ணப்பதாரர்களின் எண்ணிக்கை, மதிப்பெண் அடர்த்தி, இடஒதுக்கீடு மற்றும் விருப்ப வரிசையைப் பொறுத்து கட்-ஆஃப் மாறும்.\n\n"
        : "Even if your cutoff matches or exceeds a previous year's minimum mark, it never confirms or guarantees a seat this year—allotment shifts with applicant density, community reservation, seat availability, and choice order.\n\n";
    } else if (asksSmallDiff) {
      conceptualIntro = ta
        ? "ஆம் — TNEA-வில் குறிப்பாக 170–195 போன்ற நெருக்கமான மதிப்பெண் பகுதிகளில், 0.25 அல்லது 0.5 மதிப்பெண் வித்தியாசத்திலும் நூற்றுக்கணக்கான தரவரிசை (Rank) மாறக்கூடும்; அதனால் கடந்த ஆண்டு தரவரிசையும் காலியிடமும் பொறுத்து கல்லூரிகள் மாறுவது இயல்பு.\n\n"
        : "Yes — especially in dense score bands (such as 170–195), even a 0.25 or 0.5 mark difference can shift ranks across hundreds of applicants, changing which colleges allot each round.\n\n";
    } else if (asksAltDegree) {
      conceptualIntro = ta
        ? "பொறியியல் படிக்கலாமா அல்லது B.Sc. / டிப்ளமோ போன்ற பிற படிப்பைத் தேர்ந்தெடுக்கலாமா என்பது உங்கள் பாட ஆர்வம், 4 ஆண்டு மொத்தச் செலவு மற்றும் நீண்டகால இலக்கைப் பொறுத்தது; எந்த மதிப்பெண்ணிலும் ஒரே 'சிறந்த' பாதை இல்லை. உங்கள் ஆர்வமும் செலவும் ஒத்துப்போனால், பிற பட்டப்படிப்புகளுடன் ஒப்பிட்டுப் பிறகு கலந்தாய்வின் அனைத்து சுற்று விருப்பங்களையும் பார்க்கலாம்.\n\n"
        : "Whether to pursue engineering or another degree (such as B.Sc. or diploma pathways) depends on your subject interest, 4-year total cost, and personal goals—there is no single rule tied to one cutoff score. Compare course content and cost across pathways while checking past TNEA observations.\n\n";
    }
  }

  if (ta) {
    return signal.cutoff === null || signal.community === null
      ? `${conceptualIntro}முந்தைய ஒதுக்கீட்டு மதிப்பெண்களை ஒப்பிட, உங்கள் TNEA கட்-ஆஃப் மதிப்பெண்ணையும் சமூகப் பிரிவையும் கீழே உள்ள படிவத்தில் உள்ளிடவும்.${previewBlock}${mismatchNote}`
      : `சூப்பர்! ${scopeLine} 2024–2026 முந்தைய ஒதுக்கீட்டுத் தரவைப் பார்க்கலாம் (மதிப்பெண்/பிரிவு AI-க்கு அனுப்பப்படாது).${previewBlock}${mismatchNote}\n\nசரியான மற்றும் முழுமையான விருப்பப் பட்டியல் (Choice List) தயாரிக்க, பிற கல்லூரிகளையும் சுற்றுகளையும் கீழே உள்ள முழுப் பட்டியல் பொத்தானில் சரிபார்க்கவும்.`;
  }
  return signal.cutoff === null || signal.community === null
    ? `${conceptualIntro}To compare full past allotment observations, enter your cutoff mark and community in the private comparison form below (neither is saved here).${previewBlock}${mismatchNote}`
    : `Here are past ${hdrYear} ${hdrRoundLabelEn} observations ${scopeLine} (marks/community stay out of AI):${previewBlock}${mismatchNote}\n\nTo prepare a proper choice list across all colleges and rounds, check the full deterministic comparison list below.`;
}

export function proposeM9HandoffActions(
  signal: M9Stage3HandoffSignal,
  language: SupportedLanguage,
  allowBranchOnlyDirectoryBrowse = false
): MentorSiteAction[] {
  const ta = language === "ta";
  const proposed: MentorSiteAction[] = [];

  if (signal.isCutoffOrCommunityQuery) {
    if (signal.hasAmbiguousCollegeMention) return proposed;
    const prefixTa = signal.cutoff && signal.community
      ? `${signal.cutoff} (${signal.community}) — `
      : signal.cutoff
        ? `${signal.cutoff} — `
        : signal.community
          ? `${signal.community} — `
          : "";
    const prefixEn = signal.cutoff && signal.community
      ? `${signal.cutoff} (${signal.community}) — `
      : signal.cutoff
        ? `${signal.cutoff} — `
        : signal.community
          ? `${signal.community} — `
          : "";

    const buildPostPayload = (district?: string) => {
      return {
        mode: "POST_COMPARISON",
        ...(signal.cutoff ? { cutoff: signal.cutoff } : {}),
        ...(signal.community ? { community: signal.community } : {}),
        ...(signal.quota ? { quota: signal.quota } : {}),
        ...(district ? { district } : {}),
        ...(signal.type ? { type: signal.type } : {}),
        ...(signal.branch ? { branch: signal.branch } : {}),
      };
    };

    if (signal.districts.length >= 2) {
      for (const dist of signal.districts.slice(0, 2)) {
        const distLabel = formatDistrictLabel(dist, language);
        proposed.push({
          actionKind: "REQUEST_FILTER_VIEW",
          canonicalIds: {},
          payload: buildPostPayload(dist),
          displayLabel: ta
            ? `${prefixTa}${distLabel} ஒப்பீடு திறக்கவும் →`
            : `${prefixEn}Open ${distLabel} comparison →`,
          requiresConfirmation: true,
          validationResult: "VALID",
        });
      }
      proposed.push({
        actionKind: "REQUEST_FILTER_VIEW",
        canonicalIds: {},
        payload: buildPostPayload(undefined),
        displayLabel: ta ? "அனைத்து மாவட்ட ஒப்பீடு →" : "All districts comparison →",
        requiresConfirmation: true,
        validationResult: "VALID",
      });
    } else {
      const onlyDist = signal.districts[0];
      const distLabel = onlyDist ? formatDistrictLabel(onlyDist, language) : "";
      proposed.push({
        actionKind: "REQUEST_FILTER_VIEW",
        canonicalIds: {},
        payload: buildPostPayload(onlyDist),
        displayLabel: ta
          ? `${prefixTa}${distLabel ? `${distLabel} ` : ""}கட்-ஆஃப் ஒப்பீட்டைத் திறக்கவும் →`
          : `${prefixEn}Open ${distLabel ? `${distLabel} ` : ""}cutoff comparison →`,
        requiresConfirmation: true,
        validationResult: "VALID",
      });
      if (onlyDist || signal.type || signal.branch) {
        proposed.push({
          actionKind: "REQUEST_FILTER_VIEW",
          canonicalIds: {},
          payload: {
            mode: "COLLEGES_GET",
            ...(onlyDist ? { district: onlyDist } : {}),
            ...(signal.type ? { type: signal.type } : {}),
            ...(signal.branch ? { branch: signal.branch } : {}),
          },
          displayLabel: ta ? "பொருந்தும் கல்லூரிகளைப் பார் →" : "Browse matching colleges →",
          requiresConfirmation: true,
          validationResult: "VALID",
        });
        const altType = findPublicAlternativeType(onlyDist, signal.type, signal.branch);
        if (altType && onlyDist) {
          const distLabel = formatDistrictLabel(onlyDist, language);
          const altLabelTa = altType === "UNIVERSITY" ? "பல்கலைக்கழகக்" : "உறுப்புக்";
          const altLabelEn = altType === "UNIVERSITY" ? "University" : "Constituent";
          proposed.push({
            actionKind: "REQUEST_FILTER_VIEW",
            canonicalIds: {},
            payload: {
              mode: "COLLEGES_GET",
              district: onlyDist,
              type: altType,
              ...(signal.branch ? { branch: signal.branch } : {}),
            },
            displayLabel: ta
              ? `${distLabel} ${altLabelTa} கல்லூரிகளையும் பார் →`
              : `Also check ${distLabel} ${altLabelEn} colleges →`,
            requiresConfirmation: true,
            validationResult: "VALID",
          });
        }
      }
    }
    return proposed;
  }

  if (signal.explicitCollegeCodes.length > 0) {
    for (const collegeCode of signal.explicitCollegeCodes.slice(0, 2)) {
      const meta = COHORT_300_METADATA[collegeCode];
      if (!meta) continue;
      const offerings = OFFERINGS_BY_COLLEGE.get(collegeCode);
      if (!offerings?.size) continue;
      proposed.push({
        actionKind: "OPEN_COLLEGE",
        canonicalIds: { collegeCode },
        payload: { collegeCode },
        displayLabel: ta
          ? `${meta.name} (${collegeCode}) — கல்லூரி விவரங்களைத் திறக்கவும் →`
          : `Open ${meta.name} (${collegeCode}) details →`,
        requiresConfirmation: false,
        validationResult: "VALID",
      });
    }
    return proposed;
  }

  if (signal.districts.length > 0 || signal.type || (allowBranchOnlyDirectoryBrowse && signal.branch)) {
    if (signal.districts.length >= 2) {
      for (const dist of signal.districts.slice(0, 2)) {
        const distLabel = formatDistrictLabel(dist, language);
        const typeTagTa = signal.type === "GOVERNMENT" ? " அரசு" : signal.type === "UNIVERSITY" ? " பல்கலை." : "";
        const typeTagEn = signal.type === "GOVERNMENT" ? " Govt" : signal.type === "UNIVERSITY" ? " Univ" : "";
        proposed.push({
          actionKind: "REQUEST_FILTER_VIEW",
          canonicalIds: {},
          payload: {
            mode: "COLLEGES_GET",
            district: dist,
            ...(signal.type ? { type: signal.type } : {}),
            ...(signal.branch ? { branch: signal.branch } : {}),
          },
          displayLabel: ta
            ? `${distLabel}${typeTagTa} கல்லூரிகளைப் பார் →`
            : `Browse ${distLabel}${typeTagEn} colleges →`,
          requiresConfirmation: true,
          validationResult: "VALID",
        });
      }
    } else {
      const onlyDist = signal.districts[0];
      const distLabel = onlyDist ? formatDistrictLabel(onlyDist, language) : "";
      const typeTagTa = signal.type === "GOVERNMENT" ? " அரசு" : signal.type === "UNIVERSITY" ? " பல்கலை." : "";
      const typeTagEn = signal.type === "GOVERNMENT" ? " Govt" : signal.type === "UNIVERSITY" ? " Univ" : "";
      proposed.push({
        actionKind: "REQUEST_FILTER_VIEW",
        canonicalIds: {},
        payload: {
          mode: "COLLEGES_GET",
          ...(onlyDist ? { district: onlyDist } : {}),
          ...(signal.type ? { type: signal.type } : {}),
          ...(signal.branch ? { branch: signal.branch } : {}),
        },
        displayLabel: ta
          ? `${distLabel ? `${distLabel}` : ""}${typeTagTa}${!distLabel && !typeTagTa && signal.branch ? ` ${formatM9BranchLabel(signal.branch, "ta")}` : ""} கல்லூரிகளைப் பார் →`.trim()
          : `Browse ${distLabel}${typeTagEn}${!distLabel && !typeTagEn && signal.branch ? ` ${formatM9BranchLabel(signal.branch, "en")}` : ""} colleges →`.replace(/\s+/g, " "),
        requiresConfirmation: true,
        validationResult: "VALID",
      });
      const altType = findPublicAlternativeType(onlyDist, signal.type, signal.branch);
      if (altType && onlyDist) {
        const altLabelTa = altType === "UNIVERSITY" ? "பல்கலைக்கழகக்" : "உறுப்புக்";
        const altLabelEn = altType === "UNIVERSITY" ? "University" : "Constituent";
        proposed.push({
          actionKind: "REQUEST_FILTER_VIEW",
          canonicalIds: {},
          payload: {
            mode: "COLLEGES_GET",
            district: onlyDist,
            type: altType,
            ...(signal.branch ? { branch: signal.branch } : {}),
          },
          displayLabel: ta
            ? `${distLabel} ${altLabelTa} கல்லூரிகளையும் பார் →`
            : `Also check ${distLabel} ${altLabelEn} colleges →`,
          requiresConfirmation: true,
          validationResult: "VALID",
        });
      }
    }
  }

  return proposed;
}

const RELEASED_BRANCH_MAP = new Map(
  APPROVED_BRANCH_COPY.filter(isReleasedBranchCopy).map((profile) => [profile.id.toUpperCase(), profile])
);

const OFFERINGS_BY_COLLEGE = (() => {
  const byCollege = new Map<string, Set<string>>();
  for (const off of HISTORICAL_OBSERVATIONS.getAllGovernedOfferings()) {
    let set = byCollege.get(off.collegeCode);
    if (!set) {
      set = new Set<string>();
      byCollege.set(off.collegeCode, set);
    }
    set.add(off.programmeCode.toUpperCase());
  }
  return byCollege;
})();

const INTEREST_TO_BRANCHES: Record<string, readonly string[]> = {
  biology: ["BM", "BT", "FD"],
  "healthcare / helping people": ["BM", "BT", "IC"],
  chemistry: ["CH", "FD", "BT"],
  electronics: ["EC", "EE", "IC"],
  computing: ["CS", "AD"],
  design: ["CE", "ME", "AU"],
  machines: ["ME", "AU"],
  physics: ["EC", "EE", "ME"],
  mathematics: ["CS", "EC", "ME"],
};

const APPLIED_DOMAIN_INTEREST_PRIORITY = [
  "biology",
  "healthcare / helping people",
  "chemistry",
  "electronics",
  "computing",
  "design",
  "machines",
  "physics",
  "mathematics",
] as const;

export function buildM9DirectoryGrounding(input: {
  signal: M9Stage3HandoffSignal;
  question: string;
  preferences?: StudentPreferenceContext;
  language: SupportedLanguage;
  repository?: HistoricalRepository;
  explicitBranchCodes?: readonly string[];
}): {
  directoryMatches: M9DirectoryCollegeSummary[];
  branchOverviews: M9ApprovedBranchOverview[];
} {
  const { signal, question, preferences, language, repository = HISTORICAL_OBSERVATIONS } = input;
  const explicitlyNamedColleges = signal.explicitCollegeCodes.length > 0
    ? signal.explicitCollegeCodes
    : detectM9NamedCollegeCodes(question);
  const asksColleges =
    signal.districts.length > 0 ||
    signal.type !== null ||
    explicitlyNamedColleges.length > 0 ||
    /\b(?:colleges?|which\s+colleges?|where\s+can\s+i\s+study|institute|campus)\b|கல்லூரி/i.test(question);

  const directoryMatches: M9DirectoryCollegeSummary[] = [];
  if (asksColleges) {
    const allowedTypes =
      signal.type === "GOVERNMENT"
        ? new Set(["GOVERNMENT", "UNIVERSITY", "CONSTITUENT"])
        : signal.type
          ? new Set([signal.type])
          : null;

    const candidates: M9DirectoryCollegeSummary[] = [];
    for (const [collegeCode, meta] of Object.entries(COHORT_300_METADATA)) {
      // GAP-04A: Never pass held institutions into Gemini directory grounding as approved admission evidence.
      if (repository.isCollegeHeld(collegeCode)) continue;
      if (explicitlyNamedColleges.length > 0 && !explicitlyNamedColleges.includes(collegeCode)) continue;
      if (signal.districts.length > 0) {
        const distMatch = signal.districts.some((d) => matchesCollegeDistrictFilter(meta, d, signal.type ?? ""));
        if (!distMatch) continue;
      }
      const metaType = meta.type.toUpperCase();
      if (allowedTypes && !allowedTypes.has(metaType)) continue;

      const offered = OFFERINGS_BY_COLLEGE.get(collegeCode);
      if (!offered || offered.size === 0) continue;
      const nonHeldOffered = [...offered].filter((b) => !repository.isOfferingHeld(collegeCode, b));
      if (nonHeldOffered.length === 0) continue;
      // Keep every explicitly requested governed institution visible in a
      // comparison, even when its catalogue does not list the requested branch.
      const requestedBranches = [...new Set([
        ...(signal.branch ? [signal.branch] : []),
        ...detectM9EducationalBranchCodes(question),
      ])];
      const matchedForCollege = requestedBranches.flatMap((reqBranch) =>
        findOfferingsForDiscipline(collegeCode, reqBranch, repository)
          .offerings.map((o) => o.programmeCode.toUpperCase())
          .filter((b) => !repository.isOfferingHeld(collegeCode, b))
      );
      const uniqueMatched = [...new Set(matchedForCollege)];
      if (signal.branch && uniqueMatched.length === 0 && !explicitlyNamedColleges.includes(collegeCode)) continue;

      candidates.push({
        college_code: meta.code,
        college_name: meta.name,
        district: meta.district,
        institution_type: metaType,
        matching_branches: requestedBranches.length > 0
          ? uniqueMatched
          : nonHeldOffered.slice(0, 5),
      });
    }

    candidates.sort((a, b) => {
      const tierA = signal.type === "GOVERNMENT" && a.institution_type === "GOVERNMENT" ? 0 : 1;
      const tierB = signal.type === "GOVERNMENT" && b.institution_type === "GOVERNMENT" ? 0 : 1;
      if (tierA !== tierB) return tierA - tierB;
      return parseInt(a.college_code, 10) - parseInt(b.college_code, 10);
    });

    if (signal.districts.length >= 2) {
      const perDistrict = new Map<string, M9DirectoryCollegeSummary[]>();
      for (const item of candidates) {
        const key = item.district.trim().toLowerCase();
        const arr = perDistrict.get(key) ?? [];
        arr.push(item);
        perDistrict.set(key, arr);
      }
      const picked = new Set<string>();
      for (let roundIdx = 0; roundIdx < 3 && directoryMatches.length < 6; roundIdx += 1) {
        for (const dist of signal.districts) {
          const item = (perDistrict.get(dist.toLowerCase()) ?? [])[roundIdx];
          if (item && !picked.has(item.college_code) && directoryMatches.length < 6) {
            picked.add(item.college_code);
            directoryMatches.push(item);
          }
        }
      }
    } else {
      directoryMatches.push(...candidates.slice(0, 6));
    }
  }

  const branchCodesToInclude = new Set<string>();
  for (const bCode of input.explicitBranchCodes ?? []) {
    if (bCode && bCode.trim()) branchCodesToInclude.add(bCode.trim().toUpperCase());
  }
  if (signal.branch) branchCodesToInclude.add(signal.branch);
  if ((input.explicitBranchCodes?.length ?? 0) === 0) {
    for (const rule of BRANCH_RULES) {
      if (rule.pattern.test(question)) branchCodesToInclude.add(rule.code);
    }
  }
  for (const code of preferences?.branchInterest?.split(",") ?? []) {
    if (branchCodesToInclude.size >= 3) break;
    if (RELEASED_BRANCH_MAP.has(code)) branchCodesToInclude.add(code);
  }
  if (branchCodesToInclude.size === 0) {
    const turnInterestsRaw = updateM9Preferences({}, question).interests ?? "";
    const mergedInterestKeys = [
      ...turnInterestsRaw.split(",").map((p) => p.trim().toLowerCase()).filter(Boolean),
      ...(preferences?.interests ?? "").split(",").map((p) => p.trim().toLowerCase()).filter(Boolean),
    ];
    const uniqueKeys = [...new Set(mergedInterestKeys)].sort((a, b) => {
      const ia = APPLIED_DOMAIN_INTEREST_PRIORITY.indexOf(a as (typeof APPLIED_DOMAIN_INTEREST_PRIORITY)[number]);
      const ib = APPLIED_DOMAIN_INTEREST_PRIORITY.indexOf(b as (typeof APPLIED_DOMAIN_INTEREST_PRIORITY)[number]);
      return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
    });
    const hasSpecificAppliedDomain = uniqueKeys.some((k) => k !== "mathematics" && k !== "physics" && Boolean(INTEREST_TO_BRANCHES[k]));
    const mathsAsPrerequisiteOnly =
      hasSpecificAppliedDomain &&
      /(?:கணிதமும்\s*(?:படித்த|எடுத்த|உண்டு)|\b(?:also\s+(?:studied|took|have)|studied|took|with)\s+maths?\b)/i.test(question);
    for (const key of uniqueKeys) {
      if (mathsAsPrerequisiteOnly && key === "mathematics") continue;
      for (const code of INTEREST_TO_BRANCHES[key] ?? []) {
        if (branchCodesToInclude.size < 3) branchCodesToInclude.add(code);
      }
    }
  }

  const branchOverviews: M9ApprovedBranchOverview[] = [];
  const seenProfileIds = new Set<string>();
  const overviewLimit = Math.max(3, input.explicitBranchCodes?.length ?? 0);
  for (const code of [...branchCodesToInclude].slice(0, overviewLimit)) {
    const upper = code.toUpperCase();
    let profile = RELEASED_BRANCH_MAP.get(upper);
    if (!profile) {
      const off = repository.getAllGovernedOfferings().find((o) => o.programmeCode.toUpperCase() === upper);
      if (off) {
        const baseName = normalizeBaseProgrammeName(off.programmeName);
        const equiv = repository
          .getAllGovernedOfferings()
          .find((o) => normalizeBaseProgrammeName(o.programmeName) === baseName && RELEASED_BRANCH_MAP.has(o.programmeCode.toUpperCase()));
        if (equiv) profile = RELEASED_BRANCH_MAP.get(equiv.programmeCode.toUpperCase());
      }
    }
    if (!profile) {
      if ((input.explicitBranchCodes?.length ?? 0) > 0) {
        const careerOnly = getBranchCareerProfile(upper);
        if (careerOnly && !seenProfileIds.has(upper)) {
          seenProfileIds.add(upper);
          const careerText = language === "ta"
            ? `${careerOnly.overview.ta} பொதுவான வேலைப் பாதைகள்: ${careerOnly.careerPathways.ta} மேற்படிப்பு: ${careerOnly.higherStudies.ta}`
            : `${careerOnly.overview.en} General career directions: ${careerOnly.careerPathways.en} Higher study: ${careerOnly.higherStudies.en}`;
          branchOverviews.push({
            code: upper,
            title: formatM9BranchLabel(upper, language),
            overview: careerText,
            source: "General educational guidance (branch career profile; verify college-specific syllabus separately)",
          });
        }
      }
      continue;
    }
    if (seenProfileIds.has(profile.id)) continue;
    seenProfileIds.add(profile.id);
    const rawCopy = language === "ta" ? profile.copy.ta : profile.copy.en;
    const lines = rawCopy.split("\n").map((l) => l.trim()).filter(Boolean);
    const careerProfile = getBranchCareerProfile(upper) ?? getBranchCareerProfile(profile.id);
    const careerAppendix = careerProfile
      ? (language === "ta"
          ? `பொதுவான வேலைப் பாதைகள்: ${careerProfile.careerPathways.ta} மேற்படிப்பு: ${careerProfile.higherStudies.ta}`
          : `General career directions: ${careerProfile.careerPathways.en} Higher study: ${careerProfile.higherStudies.en}`)
      : "";
    branchOverviews.push({
      code: profile.id,
      title: lines[0] ?? formatM9BranchLabel(profile.id, language),
      // Pass the complete approved five-part profile (field, learning,
      // applications, limits and next exploration) plus governed general career
      // pathways so Stage 3 can explain subjects, labs and realistic careers.
      overview: [lines.join("\n\n"), careerAppendix].filter(Boolean).join("\n\n"),
      source: profile.evidence.scope,
    });
  }

  return { directoryMatches, branchOverviews };
}

export function proposeM9FollowUps(input: {
  signal: M9Stage3HandoffSignal;
  question: string;
  preferences?: StudentPreferenceContext;
  language: SupportedLanguage;
  turnCount: number;
}): string[] {
  const { signal, preferences, language, turnCount } = input;
  if (turnCount >= 8) return [];
  const ta = language === "ta";

  if (/\b(?:where do i start|where should i start|i don.t know where to begin|i.m not sure what to ask)\b|எங்கிருந்து தொடங்க|என்ன கேட்கணும்.*தெரியல|எனக்கு எது பிடிக்கும்.*தெரிய/i.test(input.question)) {
    return ta
      ? ["பொறியியல் என்றால் என்ன, இதில் என்ன கற்கலாம்?", "எனக்குப் பிடித்த பாடம் அல்லது செயலை வைத்து எந்தப் பிரிவுகளை ஆராயலாம்?"]
      : ["What is engineering, and what might students learn?", "Which branches could I explore from a subject or activity I enjoy?"];
  }

  if (signal.isCutoffOrCommunityQuery) {
    return ta
      ? [
          "7.5% மற்றும் முதல் பட்டதாரி கட்டணச் சலுகைகள் என்ன?",
          "விருப்பப் பட்டியல் (Choice Order) எப்படி வரிசைப்படுத்துவது?",
        ]
      : [
          "What are 7.5% & First Graduate fee waivers?",
          "How should I organize my shortlist order?",
        ];
  }

  if (signal.districts.length > 0 || signal.type) {
    return ta
      ? [
          "என் கட்-ஆஃப் மதிப்பெண்ணை எப்படி ஒப்பிடுவது?",
          "கட்டணச் சலுகைகள் (7.5% / முதல் பட்டதாரி) என்ன?",
        ]
      : [
          "How do I compare colleges with my cutoff?",
          "What fee waivers (7.5% / First Graduate) exist?",
        ];
  }

  if (signal.branch === "ME") {
    return ta
      ? ["ME-யில் என்ன கற்பார்கள், அதன் பயன்பாடு என்ன?", "ME மற்றும் AU பாடங்களில் என்ன வித்தியாசம்?"]
      : ["What do students learn in ME and where is it applied?", "How do ME and AU courses differ?"];
  }
  if (signal.branch === "CS" || signal.branch === "AD") {
    return ta
      ? ["CSE மற்றும் AI & DS வித்தியாசம் என்ன?", "நிரலாக்கம் தெரியாமல் படிக்கலாமா?"]
      : ["What is the difference between CSE and AI & DS?", "Can I study CSE without prior coding?"];
  }
  if (signal.branch === "EC" || signal.branch === "EE") {
    return ta
      ? ["ECE, EEE, கருவியியல் துறைகள் எப்படி வேறுபடுகின்றன?", "இந்தப் பாடங்களுக்குப் பிறகு என்ன கற்றல் வழிகள் உள்ளன?"]
      : ["How do ECE, EEE and Instrumentation differ?", "What further study areas connect to these subjects?"];
  }
  if (signal.branch) {
    return ta
      ? [`${signal.branch} படிப்பிற்கு அரசுக் கல்லூரிகள் உள்ளனவா?`, "கட்டணச் சலுகைகள் என்ன?"]
      : [`Are there Government colleges offering ${signal.branch}?`, "What fee concessions are available?"];
  }

  if ((preferences?.interests ?? "").includes("mathematics")) {
    return ta
      ? ["CS மற்றும் EC வித்தியாசம் என்ன?", "இயந்திரப் பொறியியல் (ME) பற்றி சொல்லுங்கள்"]
      : ["What is the difference between CS and EC?", "Tell me about Mechanical Engineering"];
  }

  return ta
    ? ["எனக்கு கணிதம் மற்றும் இயந்திரங்கள் பிடிக்கும்", "பொறியியல் படிப்புகளில் என்னென்ன கற்கலாம்?"]
    : ["I enjoy mathematics and machines", "What can students learn in engineering?"];
}
