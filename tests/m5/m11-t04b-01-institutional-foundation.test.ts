/**
 * M11-T04B-01 — Governed Institutional Data Foundation Contract & Governance Tests.
 *
 * NOTE: All institutional profile, fee, accreditation, and placement records
 * constructed in this test file are STRICTLY SYNTHETIC FIXTURES
 * (`isSyntheticFixture: true`, `containsSyntheticFixtures: true`) used only to
 * validate schemas, governance gates, and edge cases — NOT approved college facts.
 */
import test from "node:test";
import assert from "node:assert/strict";
import {
  auditApprovedMetadataHygiene,
  extractMultiUrlCandidates,
  getApprovedCollegeFields,
  normalizeAutonomyStatus,
} from "../../src/m4/approved-college-fields.ts";
import { COHORT_300_METADATA } from "../../src/m5/cohort-metadata.ts";
import { HISTORICAL_OBSERVATIONS } from "../../src/m5/historical-data.ts";
import {
  WAVE_1_COLLEGE_CODES,
  WAVE_1_PROMOTION_RECORD,
  WAVE_2_ADDITION_CODES,
  WAVE_2_CUMULATIVE_CODES,
  WAVE_3_ADDITION_CODES,
  WAVE_3_CUMULATIVE_CODES,
  getInstitutionalResearchWave,
} from "../../src/m5/institutional-cohort.ts";
import type {
  GovernedClaim,
  GovernedInstitutionalProfile,
  InstitutionalSourceManifest,
  PlacementOutcomeCohort,
} from "../../src/m5/institutional-types.ts";
import {
  arePlacementCohortsComparable,
  buildFieldCoverageMatrix,
  createEmptyInstitutionalProfile,
  isClaimActiveForDisplay,
  resolveBranchProfileInheritance,
  validateFeeStructureRecord,
  validateGovernedClaim,
  validateInstitutionalProfile,
  validatePlacementCohort,
  validateSourceManifest,
} from "../../src/m5/institutional-validation.ts";

const AS_OF = "2026-12-23";
const SYNTH_SHA = "a".repeat(64);

const SYNTH_MANIFEST: InstitutionalSourceManifest = {
  manifestVersion: "M11-T04B-manifest-v1",
  generatedAt: "2026-12-23",
  containsSyntheticFixtures: true,
  entries: [
    {
      sourceId: "SYN-GOVT-01",
      sourceAuthority: "Synthetic Test DoTE Authority",
      sourceTitle: "Synthetic Fee Circular",
      officialUrl: "https://www.tneaonline.org/",
      authorityTier: "GOVT_VERIFIED",
      applicableYear: "2026-27",
      publicationDate: "2026-06-01",
      retrievedAt: "2026-12-23",
      contentSha256: SYNTH_SHA,
      refreshCadence: "ANNUAL",
      nextReviewDueAt: "2027-06-01",
    },
    {
      sourceId: "SYN-NIRF-01",
      sourceAuthority: "Synthetic Test NIRF Portal",
      sourceTitle: "Synthetic NIRF DCS",
      officialUrl: "https://www.nirfindia.org/",
      authorityTier: "REGULATORY_SUBMITTED",
      applicableYear: "2025-26",
      publicationDate: "2026-02-01",
      retrievedAt: "2026-12-23",
      contentSha256: "b".repeat(64),
      refreshCadence: "ANNUAL",
      nextReviewDueAt: "2027-02-01",
    },
    {
      sourceId: "SYN-INST-01",
      sourceAuthority: "Synthetic College Website",
      sourceTitle: "Synthetic Labs Page",
      officialUrl: "https://example.edu.in/",
      authorityTier: "INSTITUTION_REPORTED",
      applicableYear: "2026-27",
      publicationDate: null,
      retrievedAt: "2026-12-23",
      contentSha256: "c".repeat(64),
      refreshCadence: "ON_CHANGE",
      nextReviewDueAt: "2027-06-01",
    },
  ],
};

function makeSynthClaim<T>(overrides: Partial<GovernedClaim<T>> & { value: T | null }): GovernedClaim<T> {
  return {
    claimId: "SYN-CLAIM-1",
    collegeCode: "2005",
    scope: "INSTITUTION",
    sourceId: "SYN-GOVT-01",
    sourceAuthority: "Synthetic Test DoTE Authority",
    sourceTitle: "Synthetic Document",
    officialUrl: "https://www.tneaonline.org/",
    sourceLocator: "p. 1, table 1",
    publicationDate: "2026-06-01",
    applicableYear: "2026-27",
    authorityTier: "GOVT_VERIFIED",
    verificationStatus: "VERIFIED_APPROVED",
    validUntil: "2027-06-01",
    lastVerifiedAt: "2026-12-23",
    limitations: ["SYNTHETIC FIXTURE — not an approved institutional fact."],
    isSyntheticFixture: true,
    ...overrides,
  };
}

test("M11-T04B-01: Wave 1–3 cohort invariants, GCT Coimbatore (2005) promotion, and non-held discipline", () => {
  assert.equal(WAVE_1_COLLEGE_CODES.length, 25);
  assert.equal(WAVE_2_ADDITION_CODES.length, 25);
  assert.equal(WAVE_2_CUMULATIVE_CODES.length, 50);
  assert.equal(WAVE_3_ADDITION_CODES.length, 50);
  assert.equal(WAVE_3_CUMULATIVE_CODES.length, 100);
  assert.equal(new Set(WAVE_3_CUMULATIVE_CODES).size, 100, "No duplicate college codes across Waves 1–3");

  // GCT Coimbatore (2005) promoted to Wave 1; GCE Srirangam (3465) moved to Wave 2
  assert.equal(getInstitutionalResearchWave("2005"), 1);
  assert.equal(getInstitutionalResearchWave("3465"), 2);
  assert.equal(WAVE_1_PROMOTION_RECORD.promotedToWave1, "2005");
  assert.equal(WAVE_1_PROMOTION_RECORD.movedToWave2, "3465");

  // Held institution 1516 must remain excluded from active waves
  assert.equal(getInstitutionalResearchWave("1516"), null);

  // Wave 1 preserves all 5 institution types and all 6 dual-variant colleges
  const w1Types = new Set(WAVE_1_COLLEGE_CODES.map((c) => COHORT_300_METADATA[c]?.type));
  assert.deepEqual([...w1Types].sort(), ["AIDED", "CONSTITUENT", "GOVERNMENT", "SFC", "UNIVERSITY"]);
  for (const dual of ["1", "2", "4", "2006", "2007", "5008"]) {
    assert.equal(getInstitutionalResearchWave(dual), 1, `Dual-variant college ${dual} must remain in Wave 1`);
  }

  // Wave 3 covers 100% of non-held UNIVERSITY, AIDED, GOVERNMENT, CONSTITUENT institutions
  for (const [code, meta] of Object.entries(COHORT_300_METADATA)) {
    if (HISTORICAL_OBSERVATIONS.isCollegeHeld(code)) continue;
    if (meta.type !== "SFC") {
      assert.ok(getInstitutionalResearchWave(code) !== null, `Public/aided college ${code} (${meta.type}) must be in Waves 1–3`);
    }
  }
});

test("M11-T04B-01: Source manifest validation, forbidden competitor domains, provenance & claim display gates", () => {
  assert.equal(validateSourceManifest(SYNTH_MANIFEST).valid, true);

  const badManifest: InstitutionalSourceManifest = {
    ...SYNTH_MANIFEST,
    entries: [
      { ...SYNTH_MANIFEST.entries[0]!, sourceId: "BAD-1", officialUrl: "https://tneahelp.in/colleges", contentSha256: "short" },
      { ...SYNTH_MANIFEST.entries[0]!, sourceId: "BAD-1", officialUrl: "https://www.shiksha.com/x" },
    ],
  };
  const badRes = validateSourceManifest(badManifest);
  assert.equal(badRes.valid, false);
  const codes = badRes.issues.map((i) => i.code);
  assert.ok(codes.includes("FORBIDDEN_SOURCE_DOMAIN"));
  assert.ok(codes.includes("INVALID_SHA256"));
  assert.ok(codes.includes("DUPLICATE_SOURCE_ID"));

  const manifestIds = new Set(SYNTH_MANIFEST.entries.map((e) => e.sourceId));
  // Valid claim
  assert.equal(validateGovernedClaim(makeSynthClaim({ value: 1945 }), manifestIds, AS_OF).valid, true);
  assert.equal(isClaimActiveForDisplay(makeSynthClaim({ value: 1945 }), AS_OF), true);

  // Conflict-held claim & expired accreditation claim fail closed
  const conflicted = makeSynthClaim({ value: 1945, verificationStatus: "CONFLICT_HELD" });
  assert.equal(isClaimActiveForDisplay(conflicted, AS_OF), false);
  assert.ok(validateGovernedClaim(conflicted, manifestIds, AS_OF).issues.some((i) => i.code === "CLAIM_CONFLICT_HELD"));

  const expired = makeSynthClaim({ value: { body: "NAAC", gradeOrStatus: "A+", cycleOrTier: "3", programmeCode: null }, validUntil: "2025-12-31" });
  assert.equal(isClaimActiveForDisplay(expired, AS_OF), false);
  assert.ok(validateGovernedClaim(expired, manifestIds, AS_OF).issues.some((i) => i.code === "CLAIM_EXPIRED"));

  // Missing authority tier or unregistered source rejected/hidden
  const unknownTier = makeSynthClaim({ value: 50000, authorityTier: "UNKNOWN" });
  assert.equal(isClaimActiveForDisplay(unknownTier, AS_OF), false);
  const badSource = makeSynthClaim({ value: 50000, sourceId: "MISSING-SRC" });
  assert.ok(validateGovernedClaim(badSource, manifestIds, AS_OF).issues.some((i) => i.code === "UNREGISTERED_SOURCE_ID"));
  const badScope = makeSynthClaim({ value: "note", scope: "PROGRAMME_VARIANT", programmeCode: null, programmeVariantTag: null });
  const scopeIssues = validateGovernedClaim(badScope, manifestIds, AS_OF).issues.map((i) => i.code);
  assert.ok(scopeIssues.includes("MISSING_PROGRAMME_CODE") && scopeIssues.includes("MISSING_VARIANT_TAG"));
});

test("M11-T04B-01: Placement cohort compatibility, highest-package block, and fee variant governance", () => {
  const instCohort4yr: PlacementOutcomeCohort = {
    cohortScope: "INSTITUTION_UG_4YR",
    reportingYear: "2023-24",
    programmeCode: null,
    departmentName: null,
    graduatingStudentCount: 500,
    placedStudentCount: 380,
    medianSalaryInrPerYear: 650000,
    medianSalaryUnit: "INR_PER_YEAR",
    higherStudyCount: 60,
    sourceNote: "Synthetic NIRF UG 4-Year table",
  };
  assert.equal(validatePlacementCohort(instCohort4yr).valid, true);

  // Reject institution-wide cohort when department/programme scope is requested
  const deptReq = validatePlacementCohort(instCohort4yr, { scope: "DEPARTMENT" });
  assert.equal(deptReq.valid, false);
  assert.ok(deptReq.issues.some((i) => i.code === "INCOMPATIBLE_COHORT_SCOPE"));

  // Reject highest-package substitution for median salary
  const highestPkg = validatePlacementCohort({ ...instCohort4yr, sourceNote: "Highest package banner" });
  assert.equal(highestPkg.valid, false);
  assert.ok(highestPkg.issues.some((i) => i.code === "HIGHEST_PACKAGE_SUBSTITUTION"));

  // Reject placed + higherStudy > graduatingStudentCount
  const badSum = validatePlacementCohort({ ...instCohort4yr, placedStudentCount: 450, higherStudyCount: 100 });
  assert.equal(badSum.valid, false);
  assert.ok(badSum.issues.some((i) => i.code === "COHORT_SUM_EXCEEDS_GRADUATING"));

  // Reject incompatible cohort comparisons (scope & year)
  assert.equal(arePlacementCohortsComparable(instCohort4yr, { ...instCohort4yr, cohortScope: "INSTITUTION_UG_5YR" }).comparable, false);
  assert.equal(arePlacementCohortsComparable(instCohort4yr, { ...instCohort4yr, reportingYear: "2022-23" }).comparable, false);
  assert.equal(arePlacementCohortsComparable(instCohort4yr, instCohort4yr).comparable, true);

  // Dual-variant college (4 MIT) must NOT assume uniform fees across variants
  const badUniform = validateFeeStructureRecord("4", {
    programmeCode: null,
    uniformAcrossAllVariants: true,
    fundingVariant: "REGULAR",
    academicYear: "2026-27",
    currency: "INR",
    period: "PER_YEAR",
    tuitionInr: 40000,
    additionalInstitutionalFeesInr: null,
    hostelFeeInr: null,
    messExpenseInr: null,
    feeBasis: "GOVERNMENT_OR_UNIVERSITY_ORDER",
    applicableSchemesNote: "Synthetic fixture",
  });
  assert.equal(badUniform.valid, false);
  assert.ok(badUniform.issues.some((i) => i.code === "UNIFORM_FEE_ON_DUAL_VARIANT_COLLEGE"));

  // Negative fee amount rejected
  const negFee = validateFeeStructureRecord("2005", {
    programmeCode: "CS",
    uniformAcrossAllVariants: false,
    fundingVariant: "REGULAR",
    academicYear: "2026-27",
    currency: "INR",
    period: "PER_YEAR",
    tuitionInr: -500,
    additionalInstitutionalFeesInr: null,
    hostelFeeInr: null,
    messExpenseInr: null,
    feeBasis: "GOVERNMENT_OR_UNIVERSITY_ORDER",
    applicableSchemesNote: "Synthetic fixture",
  });
  assert.equal(negFee.valid, false);
  assert.ok(negFee.issues.some((i) => i.code === "INVALID_FEE_AMOUNT"));
});

test("M11-T04B-01: Field coverage matrix, metadata hygiene audit, branch inheritance, and seeded 300-college contract test", () => {
  // Coverage matrix distinguishes VERIFIED, INSTITUTION_REPORTED, UNKNOWN, CONFLICTED, EXPIRED, NOT_APPLICABLE
  const synthProfile: GovernedInstitutionalProfile = {
    ...createEmptyInstitutionalProfile("2005"),
    establishedYear: makeSynthClaim({ claimId: "SYN-EST", value: 1945 }),
    labsAndResearch: [makeSynthClaim({ claimId: "SYN-LAB", value: { ta: "செயற்கை", en: "Synthetic" }, sourceId: "SYN-INST-01", authorityTier: "INSTITUTION_REPORTED", officialUrl: "https://example.edu.in/" })],
    hostelInfo: makeSynthClaim({ claimId: "SYN-HOSTEL", value: { boysAvailable: true, girlsAvailable: true, note: { ta: "x", en: "y" } }, verificationStatus: "CONFLICT_HELD" }),
    accreditation: [makeSynthClaim({ claimId: "SYN-NBA", value: { body: "NBA", gradeOrStatus: "Accredited", cycleOrTier: "Tier 1", programmeCode: "CS" }, scope: "PROGRAMME", programmeCode: "CS", validUntil: "2025-05-31" })],
  };
  assert.equal(validateInstitutionalProfile(synthProfile, SYNTH_MANIFEST, AS_OF).valid, true);
  const matrix = buildFieldCoverageMatrix(synthProfile, AS_OF, new Set(["industryPartnerships"]));
  const byField = new Map(matrix.map((r) => [r.field, r.status]));
  assert.equal(byField.get("establishedYear"), "VERIFIED");
  assert.equal(byField.get("labsAndResearch"), "INSTITUTION_REPORTED");
  assert.equal(byField.get("hostelInfo"), "CONFLICTED");
  assert.equal(byField.get("accreditation"), "EXPIRED");
  assert.equal(byField.get("industryPartnerships"), "NOT_APPLICABLE");
  assert.equal(byField.get("connectivity"), "UNKNOWN");

  // Metadata hygiene audit preserves holds and extracts candidates cleanly
  const hygiene = auditApprovedMetadataHygiene();
  assert.ok(hygiene.districtHeldCodes.includes("4967"), "College 4967 conflicting district hold must be preserved");
  assert.ok(hygiene.multiUrlWebsiteCodes.some((x) => x.code === "4" && x.candidates.includes("www.mitindia.edu")));
  assert.ok(hygiene.malformedWebsiteCodes.some((x) => x.code === "5924"));
  assert.deepEqual(hygiene.lowercaseAutonomyNormalizedCodes, ["1110", "1401", "1442", "2338", "2346", "2635", "2717"]);
  assert.equal(normalizeAutonomyStatus("yes"), true);
  assert.equal(normalizeAutonomyStatus("Yes"), true);
  assert.equal(normalizeAutonomyStatus("No"), false);
  assert.equal(normalizeAutonomyStatus(null), null);
  assert.deepEqual(extractMultiUrlCandidates("www.annauniv.edu/www.mitindia.edu"), ["www.annauniv.edu", "www.mitindia.edu"]);
  assert.equal(getApprovedCollegeFields("4")?.officialWebsite?.status, "MULTI_URL_UNSPLIT");
  assert.equal(getApprovedCollegeFields("4")?.officialWebsite?.href, null);

  // Branch profile inheritance preserves distinct variants & specializations
  const cmRef = resolveBranchProfileInheritance("4", "CM");
  assert.equal(cmRef?.inheritanceKind, "VARIANT_OF_RELEASED_BASE");
  assert.equal(cmRef?.baseProfileCode, "CS");
  assert.equal(cmRef?.funding, "SELF_SUPPORTING");
  assert.equal(cmRef?.distinctSpecialization, false);

  const alRef = resolveBranchProfileInheritance("1399", "AL") ?? resolveBranchProfileInheritance("1211", "AL");
  if (alRef) {
    assert.equal(alRef.inheritanceKind, "PROFILE_MISSING", "Distinct specialization AL must NOT inherit CS silently");
    assert.equal(alRef.distinctSpecialization, true);
  }
  const xmRef = resolveBranchProfileInheritance("1", "XM");
  assert.equal(xmRef?.baseProfileCode, "ME");
  assert.equal(xmRef?.medium, "TAMIL_MEDIUM");

  // Seeded check across ALL 300 governed colleges: empty profiles validate cleanly and report UNKNOWN
  for (const code of Object.keys(COHORT_300_METADATA)) {
    const empty = createEmptyInstitutionalProfile(code);
    assert.equal(validateInstitutionalProfile(empty, SYNTH_MANIFEST, AS_OF).valid, true);
    const rows = buildFieldCoverageMatrix(empty, AS_OF);
    assert.equal(rows.length, 13);
    assert.ok(rows.every((r) => r.status === "UNKNOWN"));
  }
});
