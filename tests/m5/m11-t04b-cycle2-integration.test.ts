/**
 * M11-T04B Combined Cycle 2 (T04B-02 + T04B-03 + T04B-04) Verification Tests.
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
  WAVE_1_SOURCE_MANIFEST,
  getGovernedInstitutionalProfile,
} from "../../src/m5/institutional-profiles-wave1.ts";
import {
  buildFieldCoverageMatrix,
  isClaimActiveForDisplay,
  resolveBranchProfileInheritance,
  validateInstitutionalProfile,
  validateSourceManifest,
} from "../../src/m5/institutional-validation.ts";
import {
  MentorSessionStore,
  explainWithMentorAsync,
  type LlmContextPayload,
  type MentorExplanationProvider,
} from "../../src/mentor/index.ts";

const AS_OF = "2026-12-23";
const MOCK_ENV = { MENTOR_QA_ENABLED: "1", MENTOR_QA_PROVIDER: "mock" };

test("T04B-02: All 25 Wave 1 profiles & source manifest validate cleanly with zero forbidden domains", () => {
  assert.equal(WAVE_1_INSTITUTIONAL_PROFILES.size, 25);
  assert.equal(WAVE_1_SOURCE_MANIFEST.containsSyntheticFixtures, false);
  const mv = validateSourceManifest(WAVE_1_SOURCE_MANIFEST);
  assert.equal(mv.valid, true, mv.issues.map((i) => i.message).join("; "));

  let verifiedClaims = 0;
  let instReportedClaims = 0;
  for (const code of WAVE_1_COLLEGE_CODES) {
    const profile = getGovernedInstitutionalProfile(code);
    assert.ok(profile, `Missing Wave 1 profile for ${code}`);
    const pv = validateInstitutionalProfile(profile, WAVE_1_SOURCE_MANIFEST, AS_OF);
    assert.equal(pv.valid, true, `Profile ${code} failed: ${pv.issues.map((i) => i.message).join("; ")}`);
    const matrix = buildFieldCoverageMatrix(profile, AS_OF);
    for (const r of matrix) {
      if (r.status === "VERIFIED") verifiedClaims += 1;
      if (r.status === "INSTITUTION_REPORTED") instReportedClaims += 1;
    }
    // Verify no college falsely exposes unverified fees/placements as active
    assert.equal(profile.feeStructures.filter((c) => isClaimActiveForDisplay(c, AS_OF)).length, 0);
    assert.equal(profile.placementCohorts.filter((c) => isClaimActiveForDisplay(c, AS_OF)).length, 0);
  }
  assert.ok(verifiedClaims >= 20, `Expected >=20 GOVT_VERIFIED autonomy entries, got ${verifiedClaims}`);
  assert.ok(instReportedClaims >= 30, `Expected >=30 institution-reported field cells, got ${instReportedClaims}`);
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
      // Check variant inheritance for at least one offering with this code
      const sample = offs.find((o) => o.programmeCode.toUpperCase() === code);
      const inh = sample ? resolveBranchProfileInheritance(sample.collegeCode, code) : null;
      if (inh && inh.inheritanceKind === "VARIANT_OF_RELEASED_BASE") {
        coveredAfter += 1;
        allotsAfter += a;
      }
    }
  }

  assert.equal(listEnrichedStandaloneBranchCodes().length, 13);
  assert.ok(coveredAfter > coveredBefore, `Expected code coverage gain: before=${coveredBefore}, after=${coveredAfter}`);
  assert.ok(allotsAfter > allotsBefore, `Expected allotment coverage gain: before=${allotsBefore}, after=${allotsAfter}`);
  assert.ok(allotsAfter / totalAllots > 0.96, `Expected >96% allotment-weighted coverage, got ${((allotsAfter / totalAllots) * 100).toFixed(2)}%`);

  // Distinct PR profile exists and has bilingual career intelligence
  const pr = getBranchCareerProfile("PR");
  assert.ok(pr && pr.careerPathways.en.length > 20 && pr.higherStudies.ta.length > 10);
});

test("T04B-04: Integrated Mentor comparison surfaces institutional intelligence, branch careers, neutrality & privacy", async () => {
  const capturedPayloads: LlmContextPayload[] = [];
  const spyProvider: MentorExplanationProvider = {
    name: "spy-mock",
    async explain({ payload }) {
      capturedPayloads.push(payload);
      return { reply: "General educational guidance verified." };
    },
  };
  const store = new MentorSessionStore();

  // 1. Non-pilot Wave 1 comparison (KCT 2712 vs REC 1211) — surfaces Est., NAAC A++, Hostels, Autonomy, honest unverified fees/NIRF
  const kctRec = await explainWithMentorAsync(
    { intent: "GENERAL_GUIDANCE", m9Mode: true, sessionId: "t04b-c2-en", language: "en", question: "Compare KCT 2712 CSE vs college 1211 CSE" },
    { env: MOCK_ENV, sessionStore: store, explanationProvider: spyProvider }
  );
  assert.equal(kctRec.route, "DETERMINISTIC");
  assert.ok(kctRec.reply.includes("1984") && kctRec.reply.includes("1997"));
  assert.ok(kctRec.reply.includes("NAAC A++"));
  assert.ok(kctRec.reply.includes("Institutional snapshot:"));
  assert.ok(kctRec.reply.includes("Fees & NIRF placement cohorts: unverified here"));
  assert.ok(!/is better|#1 best|guaranteed placement|\d+%\s*placed/i.test(kctRec.reply));

  // 2. Tamil comparison involving enriched PR (Production) vs ME (Mechanical) at Wave 1 colleges
  const taCmp = await explainWithMentorAsync(
    { intent: "GENERAL_GUIDANCE", m9Mode: true, sessionId: "t04b-c2-ta", language: "ta", question: "PSG Tech 2006 PR மற்றும் GCE Salem 2615 ME ஒப்பிடுங்கள்" },
    { env: MOCK_ENV, sessionStore: store, explanationProvider: spyProvider }
  );
  assert.equal(taCmp.route, "DETERMINISTIC");
  assert.ok(taCmp.reply.includes("உற்பத்திப் பொறியியல்") && taCmp.reply.includes("1951") && taCmp.reply.includes("NAAC A+"));
  assert.ok(taCmp.reply.includes("கட்டணம் & NIRF வேலைவாய்ப்பு எண்கள்: இன்னும் உறுதிப்படுத்தப்படவில்லை"));

  // 3. Tanglish comparison with enriched CB (CSBS) vs AL (AI & ML) at Wave 1 college 1211 (REC offers both)
  const tanglishCmp = await explainWithMentorAsync(
    { intent: "GENERAL_GUIDANCE", m9Mode: true, sessionId: "t04b-c2-tg", language: "ta", question: "1211 CB kum 1211 AL kum enna difference?" },
    { env: MOCK_ENV, sessionStore: store, explanationProvider: spyProvider }
  );
  assert.equal(tanglishCmp.route, "DETERMINISTIC");
  assert.ok(tanglishCmp.reply.includes("CSBS") && tanglishCmp.reply.includes("AI & ML"));

  // 4. Zero external/mock LLM provider invocations on deterministic comparisons & zero sensitive persistence
  assert.equal(capturedPayloads.length, 0);
  const ctxStr = JSON.stringify(kctRec.conversationState?.m9Search?.comparisonContext ?? {});
  assert.ok(!/\b(?:BC|OC|MBC|SC|ST|cutoff|community)\b/i.test(ctxStr));
});
