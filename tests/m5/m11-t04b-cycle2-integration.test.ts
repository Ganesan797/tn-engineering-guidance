/**
 * M11-T04B Combined Cycle 2 & Wave 1 Knowledge Completion Verification Tests.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { APPROVED_BRANCH_COPY, isReleasedBranchCopy } from "../../src/m4/branch-copy.ts";
import {
  ENRICHED_BRANCH_PROFILES,
  getBranchCareerProfile,
  listEnrichedStandaloneBranchCodes,
} from "../../src/m4/branch-career-enrichment.ts";
import { HISTORICAL_OBSERVATIONS } from "../../src/m5/historical-data.ts";
import { WAVE_1_COLLEGE_CODES } from "../../src/m5/institutional-cohort.ts";
import {
  WAVE_1_INSTITUTIONAL_PROFILES,
  WAVE_1_SOURCE_GAP_REGISTRY,
  WAVE_1_SOURCE_MANIFEST,
  getGovernedInstitutionalProfile,
} from "../../src/m5/institutional-profiles-wave1.ts";
import {
  buildFieldCoverageMatrix,
  isClaimActiveForDisplay,
  resolveBranchProfileInheritance,
  validateGovernedClaim,
  validateInstitutionalProfile,
  validateSourceManifest,
} from "../../src/m5/institutional-validation.ts";
import { assessInstitutionalEvidence } from "../../src/mentor/college-branch-comparison.ts";
import {
  MentorSessionStore,
  explainWithMentorAsync,
  type LlmContextPayload,
  type MentorExplanationProvider,
} from "../../src/mentor/index.ts";

const AS_OF = "2026-12-23";
const MOCK_ENV = { MENTOR_QA_ENABLED: "1", MENTOR_QA_PROVIDER: "mock" };

test("T04B-02: All 25 Wave 1 profiles & primary-PDF source manifest validate cleanly with real coverage and expiry governance", () => {
  assert.equal(WAVE_1_INSTITUTIONAL_PROFILES.size, 25);
  assert.equal(WAVE_1_SOURCE_MANIFEST.containsSyntheticFixtures, false);
  const mv = validateSourceManifest(WAVE_1_SOURCE_MANIFEST);
  assert.equal(mv.valid, true, mv.issues.map((i) => i.message).join("; "));

  let verifiedCells = 0;
  let instReportedCells = 0;
  let placementColleges = 0;
  let feeColleges = 0;
  let labColleges = 0;
  let connectivityColleges = 0;
  let expiredNbaCount = 0;

  for (const code of WAVE_1_COLLEGE_CODES) {
    const profile = getGovernedInstitutionalProfile(code);
    assert.ok(profile, `Missing Wave 1 profile for ${code}`);
    const pv = validateInstitutionalProfile(profile, WAVE_1_SOURCE_MANIFEST, AS_OF);
    assert.equal(pv.valid, true, `Profile ${code} failed: ${pv.issues.map((i) => i.message).join("; ")}`);
    const matrix = buildFieldCoverageMatrix(profile, AS_OF);
    for (const r of matrix) {
      if (r.status === "VERIFIED") verifiedCells += 1;
      if (r.status === "INSTITUTION_REPORTED") instReportedCells += 1;
    }
    if (profile.placementCohorts.filter((c) => isClaimActiveForDisplay(c, AS_OF)).length > 0) placementColleges += 1;
    if (profile.feeStructures.filter((c) => isClaimActiveForDisplay(c, AS_OF)).length > 0) feeColleges += 1;
    if (profile.labsAndResearch.filter((c) => isClaimActiveForDisplay(c, AS_OF)).length > 0) labColleges += 1;
    if (profile.connectivity && isClaimActiveForDisplay(profile.connectivity, AS_OF)) connectivityColleges += 1;
    expiredNbaCount += profile.accreditation.filter((c) => c.verificationStatus === "EXPIRED_NEEDS_REFRESH").length;
  }

  assert.ok(verifiedCells >= 30, `Expected >=30 GOVT_VERIFIED/REGULATORY_SUBMITTED cells, got ${verifiedCells}`);
  assert.ok(instReportedCells >= 35, `Expected >=35 institution-reported field cells, got ${instReportedCells}`);
  assert.equal(placementColleges, 12, `Expected 12 colleges with primary NIRF DCS PDF cohorts, got ${placementColleges}`);
  assert.equal(feeColleges, 2, `Expected 2 colleges with verified primary fee PDFs (1 CEG, 1211 REC), got ${feeColleges}`);
  assert.equal(labColleges, 1, `Expected CIT (2007) CoE brochure labs, got ${labColleges}`);
  assert.equal(connectivityColleges, 1, `Expected KCT (2712) MD connectivity, got ${connectivityColleges}`);
  assert.ok(expiredNbaCount >= 8, `Expected real expired NBA claims held for refresh, got ${expiredNbaCount}`);
  assert.ok(WAVE_1_SOURCE_GAP_REGISTRY.length >= 10, "Expected explicit gap classifications for unacquired/inaccessible docs");

  // Verify KPRIET (2764) 2023-24 primary PDF correction (657 placed, ₹4.76L — NOT third-party/snippet 902 / ₹5.0L)
  const kpriet = getGovernedInstitutionalProfile("2764")!;
  const kpriet2324 = kpriet.placementCohorts.find((c) => c.value?.reportingYear === "2023-24")?.value;
  assert.equal(kpriet2324?.placedStudentCount, 657);
  assert.equal(kpriet2324?.medianSalaryInrPerYear, 476000);
});

test("T04B-03: Branch & career enrichment raises code and allotment-weighted coverage while preserving variant identity", () => {
  const releasedCodes = new Set(APPROVED_BRANCH_COPY.filter(isReleasedBranchCopy).map((e) => e.id.toUpperCase()));
  const offs = HISTORICAL_OBSERVATIONS.getAllGovernedOfferings();
  const uniqueCodes = new Set(offs.map((o) => o.programmeCode.toUpperCase()));
  const allotmentsByCode = new Map<string, number>();
  let totalAllots = 0;
  for (const o of HISTORICAL_OBSERVATIONS.observations) {
    if (o.isHeld) continue;
    const p = o.programmeCode.toUpperCase();
    allotmentsByCode.set(p, (allotmentsByCode.get(p) ?? 0) + o.allotmentCount);
    totalAllots += o.allotmentCount;
  }

  let coveredBefore = 0;
  let allotsBefore = 0;
  let coveredAfter = 0;
  let allotsAfter = 0;

  for (const code of uniqueCodes) {
    const a = allotmentsByCode.get(code) ?? 0;
    if (releasedCodes.has(code)) {
      coveredBefore += 1;
      allotsBefore += a;
      coveredAfter += 1;
      allotsAfter += a;
    } else if (ENRICHED_BRANCH_PROFILES.has(code)) {
      coveredAfter += 1;
      allotsAfter += a;
    } else {
      const sample = offs.find((o) => o.programmeCode.toUpperCase() === code);
      const inh = sample ? resolveBranchProfileInheritance(sample.collegeCode, code) : null;
      if (inh && inh.inheritanceKind === "VARIANT_OF_RELEASED_BASE") {
        coveredAfter += 1;
        allotsAfter += a;
      }
    }
  }

  assert.equal(listEnrichedStandaloneBranchCodes().length, 13);
  assert.ok(coveredAfter > coveredBefore);
  assert.ok(allotsAfter > allotsBefore);
  assert.ok(allotsAfter / totalAllots > 0.96);

  const pr = getBranchCareerProfile("PR");
  assert.ok(pr && pr.careerPathways.en.length > 20 && pr.higherStudies.ta.length > 10);
});

test("T04B-04: Evidence-aware Mentor handles complete, partial, missing, conflicted, and expired scenarios cleanly", async () => {
  // Direct assessment of evidence states
  const nonWave1 = assessInstitutionalEvidence("1315", "en", AS_OF);
  assert.equal(nonWave1.state, "MISSING");

  const psgItech = assessInstitutionalEvidence("2377", "en", AS_OF);
  assert.equal(psgItech.state, "PARTIAL"); // has NIRF placements, missing fee circular
  assert.ok(psgItech.summaryLine?.includes("269/311"));
  assert.ok(psgItech.summaryLine?.includes("₹7.5L/yr"));

  const kctState = assessInstitutionalEvidence("2712", "en", AS_OF);
  assert.equal(kctState.state, "EXPIRED"); // ME/EI/AE/MT NBA ended 2025-06-30
  assert.ok(kctState.expiredItems.some((e) => e.includes("ME")));
  assert.ok(!kctState.summaryLine?.includes("NBA (active): AU/CE/CS/EE/EC/IT/BT/ME")); // ME must NOT appear as active

  const cegState = assessInstitutionalEvidence("1", "en", AS_OF);
  assert.equal(cegState.state, "EXPIRED"); // IT NBA ended 2026-06-30; Regular/SS fees + NIRF AU combined present
  assert.ok(cegState.summaryLine?.includes("AU combined across CEG/ACT/SAP/MIT"));
  assert.ok(cegState.summaryLine?.includes("Regular/Govt ₹12,000+₹18,400/yr"));
  assert.ok(cegState.summaryLine?.includes("SS ₹29,600+₹20,400/yr"));

  // Synthetic CONFLICT_HELD gate verification
  const manifestIds = new Set(WAVE_1_SOURCE_MANIFEST.entries.map((e) => e.sourceId));
  const conflictedClaim = {
    claimId: "SYN-CONFLICT-1",
    collegeCode: "2005",
    scope: "INSTITUTION" as const,
    value: { tuition: 99999 },
    sourceId: "SRC-TNEA-BOOKLET-2026",
    sourceAuthority: "Test",
    sourceTitle: "Synthetic conflict fixture",
    officialUrl: "https://static.tneaonline.org/docs/Information_about_colleges_2026.pdf",
    sourceLocator: "Test p. 1",
    publicationDate: null,
    applicableYear: "2026-27",
    authorityTier: "GOVT_VERIFIED" as const,
    verificationStatus: "CONFLICT_HELD" as const,
    validUntil: null,
    lastVerifiedAt: AS_OF,
    limitations: ["Synthetic test fixture"],
    isSyntheticFixture: true,
  };
  assert.equal(isClaimActiveForDisplay(conflictedClaim, AS_OF), false);
  const cv = validateGovernedClaim(conflictedClaim, manifestIds, AS_OF);
  assert.ok(cv.issues.some((i) => i.code === "CLAIM_CONFLICT_HELD"));

  // Integrated Mentor comparison tests
  const capturedPayloads: LlmContextPayload[] = [];
  const spyProvider: MentorExplanationProvider = {
    name: "spy-mock",
    async explain({ payload }) {
      capturedPayloads.push(payload);
      return { reply: "General educational guidance verified." };
    },
  };
  const store = new MentorSessionStore();

  // 1. KCT (2712) vs REC (1211) — surfaces fees (REC), connectivity (KCT), expired NBA check, evidence legend
  const kctRec = await explainWithMentorAsync(
    { intent: "GENERAL_GUIDANCE", m9Mode: true, sessionId: "t04b-c2-en", language: "en", question: "Compare KCT 2712 CSE vs college 1211 CSE" },
    { env: MOCK_ENV, sessionStore: store, explanationProvider: spyProvider }
  );
  assert.equal(kctRec.route, "DETERMINISTIC");
  assert.ok(kctRec.reply.includes("1984") && kctRec.reply.includes("1997"));
  assert.ok(kctRec.reply.includes("Coimbatore Junction"));
  assert.ok(kctRec.reply.includes("₹55,000+₹20,000/yr"));
  assert.ok(kctRec.reply.includes("Evidence labels:"));
  assert.ok(kctRec.reply.includes("NBA validity expired/renewal check needed"));
  assert.ok(!/is better|#1 best|guaranteed placement/i.test(kctRec.reply));

  // 2. GCT (2005) vs PSG Tech (2006) — both have honest source-gap notes (404 / TLS DH_KEY_TOO_SMALL)
  const gctPsg = await explainWithMentorAsync(
    { intent: "GENERAL_GUIDANCE", m9Mode: true, sessionId: "t04b-gct-psg", language: "en", question: "Compare GCT 2005 CSE vs PSG Tech 2006 CSE" },
    { env: MOCK_ENV, sessionStore: store, explanationProvider: spyProvider }
  );
  assert.equal(gctPsg.route, "DETERMINISTIC");
  assert.ok(gctPsg.reply.includes("official portal TLS restriction") || gctPsg.reply.includes("primary PDF not yet accessible"));
  assert.ok(gctPsg.reply.includes("Practical verification steps:"));

  // 3. Tamil comparison involving enriched PR vs ME & verified NIRF cohort at GCE Salem (2615)
  const taCmp = await explainWithMentorAsync(
    { intent: "GENERAL_GUIDANCE", m9Mode: true, sessionId: "t04b-c2-ta", language: "ta", question: "PSG Tech 2006 PR மற்றும் GCE Salem 2615 ME ஒப்பிடுங்கள்" },
    { env: MOCK_ENV, sessionStore: store, explanationProvider: spyProvider }
  );
  assert.equal(taCmp.route, "DETERMINISTIC");
  assert.ok(taCmp.reply.includes("உற்பத்திப் பொறியியல்") && taCmp.reply.includes("287/455"));
  assert.ok(taCmp.reply.includes("இங்கு சரிபார்க்கப்படாதவை மற்றும் ஆதார நிலை:"));

  // 4. Tanglish comparison with enriched CB vs AL at REC (1211)
  const tanglishCmp = await explainWithMentorAsync(
    { intent: "GENERAL_GUIDANCE", m9Mode: true, sessionId: "t04b-c2-tg", language: "ta", question: "1211 CB kum 1211 AL kum enna difference?" },
    { env: MOCK_ENV, sessionStore: store, explanationProvider: spyProvider }
  );
  assert.equal(tanglishCmp.route, "DETERMINISTIC");
  assert.ok(tanglishCmp.reply.includes("CSBS") && tanglishCmp.reply.includes("AI & ML"));

  assert.equal(capturedPayloads.length, 0);
  const ctxStr = JSON.stringify(kctRec.conversationState?.m9Search?.comparisonContext ?? {});
  assert.ok(!/\b(?:BC|OC|MBC|SC|ST|cutoff|community)\b/i.test(ctxStr));
});
