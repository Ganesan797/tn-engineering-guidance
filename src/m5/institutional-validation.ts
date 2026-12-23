/**
 * M11-T04B-01 — Deterministic Validation, Governance, Coverage Matrix &
 * Branch-Profile Inheritance Helpers for Governed Institutional Profiles.
 *
 * Pure, offline, fail-closed:
 * - Never exposes CONFLICT_HELD, EXPIRED_NEEDS_REFRESH, or UNKNOWN claims as current facts.
 * - Rejects incompatible placement cohort comparisons and institution->department inference.
 * - Rejects uniform-fee assumptions across dual-variant institutions.
 * - Forbids competitor/review/forum domains as authoritative evidence.
 */
import { APPROVED_BRANCH_COPY, isReleasedBranchCopy } from "../m4/branch-copy.ts";
import { describeProgrammeVariant } from "../mentor/governed-admission-retrieval.ts";
import { COHORT_300_METADATA } from "./cohort-metadata.ts";
import { HISTORICAL_OBSERVATIONS } from "./historical-data.ts";
import type {
  BranchProfileInheritanceRef,
  FeeStructureRecord,
  FieldCoverageMatrixRow,
  FieldCoverageStatus,
  GovernedClaim,
  GovernedInstitutionalProfile,
  InstitutionalDimensionKey,
  InstitutionalSourceManifest,
  InstitutionalValidationIssue,
  InstitutionalValidationResult,
  PlacementOutcomeCohort,
} from "./institutional-types.ts";

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const SHA256_RE = /^[a-f0-9]{64}$/i;

const FORBIDDEN_AUTHORITATIVE_DOMAINS = [
  "tneahelp.in",
  "tneaguide.in",
  "tneacutoff.com",
  "shiksha.com",
  "collegedunia.com",
  "careers360.com",
  "reddit.com",
  "quora.com",
  "youtube.com",
] as const;

const RELEASED_BRANCH_IDS = new Set(
  APPROVED_BRANCH_COPY.filter(isReleasedBranchCopy).map((entry) => entry.id.toUpperCase())
);

/**
 * Explicit, verified variant-to-base-branch links (ONLY for funding/medium variants
 * of an identical core curriculum — NEVER for distinct specializations like
 * AI & ML, Cyber Security, VLSI, CSBS, or Data Science).
 */
const VARIANT_CODE_TO_RELEASED_BASE: Readonly<Record<string, string>> = Object.freeze({
  CM: "CS", // CSE (SS) -> base CS
  EM: "EC", // ECE (SS) -> base EC
  IM: "IT", // IT (SS) -> base IT
  CN: "CE", // Civil (SS) -> base CE
  EY: "EE", // EEE (SS) -> base EE
  MS: "ME", // Mechanical (Sandwich) (SS) -> base ME
  XM: "ME", // Mechanical (Tamil Medium) -> base ME
  XC: "CE", // Civil (Tamil Medium) -> base CE
  XS: "CS", // CSE (Tamil) -> base CS
  MF: "ME", // Mechanical Engineering (SS) -> base ME
  BY: "BM", // Biomedical Engineering (SS) -> base BM
  AT: "AD", // AI & Data Science (SS) -> base AD
  CL: "CH", // Chemical Engineering (SS) -> base CH
  RA: "RM", // Robotics and Automation (SS) -> base RM (only if RM released)
  CJ: "CS", // M.Tech CSE (Integrated 5 Years) — stays distinct in distinctSpecialization
});

const INSTITUTIONAL_DIMENSION_KEYS: readonly InstitutionalDimensionKey[] = Object.freeze([
  "establishedYear",
  "institutionalHistory",
  "autonomyValidity",
  "academicEnvironment",
  "academicCurriculumRefs",
  "feeStructures",
  "hostelInfo",
  "placementCohorts",
  "accreditation",
  "labsAndResearch",
  "industryPartnerships",
  "connectivity",
  "studentDevelopment",
]);

function isValidHttpUrl(raw: string): boolean {
  try {
    const u = new URL(raw);
    return u.protocol === "https:" || u.protocol === "http:";
  } catch {
    return false;
  }
}

function isForbiddenSourceDomain(raw: string): boolean {
  try {
    const host = new URL(raw).hostname.toLowerCase();
    return FORBIDDEN_AUTHORITATIVE_DOMAINS.some((d) => host === d || host.endsWith(`.${d}`));
  } catch {
    return false;
  }
}

export function isClaimExpired(claim: GovernedClaim<unknown>, asOfIsoDate: string): boolean {
  if (!claim.validUntil || !ISO_DATE_RE.test(claim.validUntil) || !ISO_DATE_RE.test(asOfIsoDate)) {
    return false;
  }
  return claim.validUntil < asOfIsoDate;
}

/**
 * Determines whether a claim may safely be surfaced as a current supported fact.
 * Distinguishes authorityTier from verificationStatus and enforces expiry/hold gates.
 */
export function isClaimActiveForDisplay(claim: GovernedClaim<unknown>, asOfIsoDate: string): boolean {
  if (claim.value === null) return false;
  if (claim.verificationStatus !== "VERIFIED_APPROVED" && claim.verificationStatus !== "VERIFIED_WITH_SCOPE_LIMIT") {
    return false;
  }
  if (claim.authorityTier === "UNKNOWN") return false;
  if (isClaimExpired(claim, asOfIsoDate)) return false;
  return true;
}

export function validateSourceManifest(manifest: InstitutionalSourceManifest): InstitutionalValidationResult {
  const issues: InstitutionalValidationIssue[] = [];
  if (manifest.manifestVersion !== "M11-T04B-manifest-v1") {
    issues.push({ code: "INVALID_MANIFEST_VERSION", field: "manifestVersion", severity: "ERROR", message: "Unsupported manifestVersion." });
  }
  if (!ISO_DATE_RE.test(manifest.generatedAt)) {
    issues.push({ code: "INVALID_DATE", field: "generatedAt", severity: "ERROR", message: "generatedAt must be ISO YYYY-MM-DD." });
  }
  const seenIds = new Set<string>();
  for (const entry of manifest.entries) {
    if (seenIds.has(entry.sourceId)) {
      issues.push({ code: "DUPLICATE_SOURCE_ID", field: entry.sourceId, severity: "ERROR", message: `Duplicate sourceId ${entry.sourceId}.` });
    }
    seenIds.add(entry.sourceId);
    if (!isValidHttpUrl(entry.officialUrl)) {
      issues.push({ code: "INVALID_URL", field: `${entry.sourceId}.officialUrl`, severity: "ERROR", message: "Invalid official URL." });
    } else if (isForbiddenSourceDomain(entry.officialUrl)) {
      issues.push({ code: "FORBIDDEN_SOURCE_DOMAIN", field: `${entry.sourceId}.officialUrl`, severity: "ERROR", message: "Competitor/review/forum domains cannot be authoritative sources." });
    }
    if (!SHA256_RE.test(entry.contentSha256)) {
      issues.push({ code: "INVALID_SHA256", field: `${entry.sourceId}.contentSha256`, severity: "ERROR", message: "contentSha256 must be a 64-character hex SHA-256 digest." });
    }
    if (!ISO_DATE_RE.test(entry.retrievedAt) || !ISO_DATE_RE.test(entry.nextReviewDueAt)) {
      issues.push({ code: "INVALID_DATE", field: entry.sourceId, severity: "ERROR", message: "retrievedAt and nextReviewDueAt must be ISO YYYY-MM-DD." });
    }
  }
  return { valid: !issues.some((i) => i.severity === "ERROR"), issues };
}

export function validateGovernedClaim<T>(
  claim: GovernedClaim<T>,
  manifestSourceIds: ReadonlySet<string>,
  asOfIsoDate: string
): InstitutionalValidationResult {
  const issues: InstitutionalValidationIssue[] = [];
  if (!claim.claimId.trim()) {
    issues.push({ code: "MISSING_CLAIM_ID", field: "claimId", severity: "ERROR", message: "claimId is required." });
  }
  if (!COHORT_300_METADATA[claim.collegeCode]) {
    issues.push({ code: "UNKNOWN_COLLEGE_CODE", field: "collegeCode", severity: "ERROR", message: `Unknown collegeCode ${claim.collegeCode}.` });
  }
  if (!manifestSourceIds.has(claim.sourceId)) {
    issues.push({ code: "UNREGISTERED_SOURCE_ID", field: "sourceId", severity: "ERROR", message: `sourceId ${claim.sourceId} not found in source manifest.` });
  }
  if (!isValidHttpUrl(claim.officialUrl)) {
    issues.push({ code: "INVALID_URL", field: "officialUrl", severity: "ERROR", message: "officialUrl must be an absolute HTTP/HTTPS URL." });
  } else if (isForbiddenSourceDomain(claim.officialUrl)) {
    issues.push({ code: "FORBIDDEN_SOURCE_DOMAIN", field: "officialUrl", severity: "ERROR", message: "Competitor, review, and forum URLs are prohibited as authoritative sources." });
  }
  if (!claim.sourceAuthority.trim() || !claim.sourceTitle.trim() || !claim.sourceLocator.trim()) {
    issues.push({ code: "INCOMPLETE_PROVENANCE", field: claim.claimId, severity: "ERROR", message: "sourceAuthority, sourceTitle, and sourceLocator are required." });
  }
  if (claim.publicationDate !== null && !ISO_DATE_RE.test(claim.publicationDate)) {
    issues.push({ code: "INVALID_DATE", field: "publicationDate", severity: "ERROR", message: "publicationDate must be ISO YYYY-MM-DD or null." });
  }
  if (!ISO_DATE_RE.test(claim.lastVerifiedAt)) {
    issues.push({ code: "INVALID_DATE", field: "lastVerifiedAt", severity: "ERROR", message: "lastVerifiedAt must be ISO YYYY-MM-DD." });
  }
  if (claim.validUntil !== null && !ISO_DATE_RE.test(claim.validUntil)) {
    issues.push({ code: "INVALID_DATE", field: "validUntil", severity: "ERROR", message: "validUntil must be ISO YYYY-MM-DD or null." });
  }
  if ((claim.scope === "PROGRAMME" || claim.scope === "PROGRAMME_VARIANT") && !claim.programmeCode) {
    issues.push({ code: "MISSING_PROGRAMME_CODE", field: "programmeCode", severity: "ERROR", message: "PROGRAMME/PROGRAMME_VARIANT scope requires programmeCode." });
  }
  if (claim.scope === "DEPARTMENT" && !claim.departmentCode) {
    issues.push({ code: "MISSING_DEPARTMENT_CODE", field: "departmentCode", severity: "ERROR", message: "DEPARTMENT scope requires departmentCode." });
  }
  if (claim.scope === "PROGRAMME_VARIANT" && !claim.programmeVariantTag) {
    issues.push({ code: "MISSING_VARIANT_TAG", field: "programmeVariantTag", severity: "ERROR", message: "PROGRAMME_VARIANT scope requires programmeVariantTag." });
  }
  if (claim.verificationStatus === "CONFLICT_HELD") {
    issues.push({ code: "CLAIM_CONFLICT_HELD", field: claim.claimId, severity: "HOLD", message: "Claim is held due to conflicting official evidence." });
  }
  if (claim.verificationStatus === "EXPIRED_NEEDS_REFRESH" || isClaimExpired(claim, asOfIsoDate)) {
    issues.push({ code: "CLAIM_EXPIRED", field: claim.claimId, severity: "HOLD", message: "Claim validity has expired and requires refresh." });
  }
  return { valid: !issues.some((i) => i.severity === "ERROR"), issues };
}

export function validatePlacementCohort(
  cohort: PlacementOutcomeCohort,
  requestedScope?: { readonly scope: "INSTITUTION" | "DEPARTMENT" | "PROGRAMME"; readonly programmeCode?: string }
): InstitutionalValidationResult {
  const issues: InstitutionalValidationIssue[] = [];
  if (cohort.medianSalaryUnit !== "INR_PER_YEAR") {
    issues.push({ code: "INVALID_SALARY_UNIT", field: "medianSalaryUnit", severity: "ERROR", message: "medianSalaryUnit must be INR_PER_YEAR." });
  }
  if (/highest\s*package|max\s*package|top\s*offer/i.test(cohort.sourceNote)) {
    issues.push({ code: "HIGHEST_PACKAGE_SUBSTITUTION", field: "medianSalaryInrPerYear", severity: "ERROR", message: "Highest package must never be substituted for median salary." });
  }
  if (cohort.cohortScope === "PROGRAMME" && !cohort.programmeCode) {
    issues.push({ code: "MISSING_COHORT_PROGRAMME", field: "programmeCode", severity: "ERROR", message: "PROGRAMME cohort requires programmeCode." });
  }
  if (cohort.cohortScope === "DEPARTMENT" && !cohort.departmentName) {
    issues.push({ code: "MISSING_COHORT_DEPARTMENT", field: "departmentName", severity: "ERROR", message: "DEPARTMENT cohort requires departmentName." });
  }
  const nums: Array<[string, number | null]> = [
    ["graduatingStudentCount", cohort.graduatingStudentCount],
    ["placedStudentCount", cohort.placedStudentCount],
    ["medianSalaryInrPerYear", cohort.medianSalaryInrPerYear],
    ["higherStudyCount", cohort.higherStudyCount],
  ];
  for (const [k, v] of nums) {
    if (v !== null && (!Number.isFinite(v) || v < 0)) {
      issues.push({ code: "INVALID_NUMERIC_VALUE", field: k, severity: "ERROR", message: `${k} must be a non-negative finite number or null.` });
    }
  }
  if (
    cohort.graduatingStudentCount !== null &&
    cohort.placedStudentCount !== null &&
    cohort.placedStudentCount > cohort.graduatingStudentCount
  ) {
    issues.push({ code: "PLACED_EXCEEDS_GRADUATING", field: "placedStudentCount", severity: "ERROR", message: "placedStudentCount cannot exceed graduatingStudentCount." });
  }
  if (
    cohort.graduatingStudentCount !== null &&
    cohort.placedStudentCount !== null &&
    cohort.higherStudyCount !== null &&
    cohort.placedStudentCount + cohort.higherStudyCount > cohort.graduatingStudentCount
  ) {
    issues.push({ code: "COHORT_SUM_EXCEEDS_GRADUATING", field: "higherStudyCount", severity: "ERROR", message: "placed + higherStudy cannot exceed graduatingStudentCount within the same cohort." });
  }
  // Prevent institution-wide placement figures from being represented as department/programme outcomes
  if (
    requestedScope &&
    (requestedScope.scope === "DEPARTMENT" || requestedScope.scope === "PROGRAMME") &&
    (cohort.cohortScope === "INSTITUTION_UG_4YR" || cohort.cohortScope === "INSTITUTION_UG_5YR")
  ) {
    issues.push({ code: "INCOMPATIBLE_COHORT_SCOPE", field: "cohortScope", severity: "ERROR", message: "Institution-wide placement cohort cannot represent a department or programme outcome." });
  }
  return { valid: !issues.some((i) => i.severity === "ERROR"), issues };
}

export function arePlacementCohortsComparable(
  a: PlacementOutcomeCohort,
  b: PlacementOutcomeCohort
): { comparable: boolean; reason: string } {
  if (a.cohortScope !== b.cohortScope) {
    return { comparable: false, reason: `Incompatible cohort scopes (${a.cohortScope} vs. ${b.cohortScope}).` };
  }
  if (a.reportingYear !== b.reportingYear) {
    return { comparable: false, reason: `Different reporting years (${a.reportingYear} vs. ${b.reportingYear}).` };
  }
  if (a.cohortScope === "PROGRAMME" && a.programmeCode !== b.programmeCode) {
    return { comparable: false, reason: `Different programmes (${a.programmeCode} vs. ${b.programmeCode}).` };
  }
  return { comparable: true, reason: "Same cohort scope, reporting year, and salary unit." };
}

export function validateFeeStructureRecord(
  collegeCode: string,
  fee: FeeStructureRecord
): InstitutionalValidationResult {
  const issues: InstitutionalValidationIssue[] = [];
  if (fee.currency !== "INR" || fee.period !== "PER_YEAR") {
    issues.push({ code: "INVALID_FEE_UNIT", field: "currency/period", severity: "ERROR", message: "Fee units must be INR PER_YEAR." });
  }
  const hasDualVariants = HISTORICAL_OBSERVATIONS.getDualVariantOfferings(collegeCode).length > 0;
  if (hasDualVariants && fee.uniformAcrossAllVariants) {
    issues.push({ code: "UNIFORM_FEE_ON_DUAL_VARIANT_COLLEGE", field: "uniformAcrossAllVariants", severity: "ERROR", message: `Dual-variant college ${collegeCode} must not assume uniform fees across Regular/Aided and (SS) variants.` });
  }
  if (!fee.uniformAcrossAllVariants && !fee.programmeCode) {
    issues.push({ code: "MISSING_FEE_PROGRAMME_SCOPE", field: "programmeCode", severity: "ERROR", message: "Non-uniform fee records must specify programmeCode." });
  }
  const amounts: Array<[string, number | null]> = [
    ["tuitionInr", fee.tuitionInr],
    ["additionalInstitutionalFeesInr", fee.additionalInstitutionalFeesInr],
    ["hostelFeeInr", fee.hostelFeeInr],
    ["messExpenseInr", fee.messExpenseInr],
  ];
  for (const [k, v] of amounts) {
    if (v !== null && (!Number.isFinite(v) || v < 0)) {
      issues.push({ code: "INVALID_FEE_AMOUNT", field: k, severity: "ERROR", message: `${k} must be a non-negative finite number or null.` });
    }
  }
  return { valid: !issues.some((i) => i.severity === "ERROR"), issues };
}

export function validateInstitutionalProfile(
  profile: GovernedInstitutionalProfile,
  manifest: InstitutionalSourceManifest,
  asOfIsoDate: string
): InstitutionalValidationResult {
  const issues: InstitutionalValidationIssue[] = [];
  if (profile.schemaVersion !== "M11-T04B-v1") {
    issues.push({ code: "INVALID_SCHEMA_VERSION", field: "schemaVersion", severity: "ERROR", message: "Expected schemaVersion M11-T04B-v1." });
  }
  if (!COHORT_300_METADATA[profile.collegeCode]) {
    issues.push({ code: "UNKNOWN_COLLEGE_CODE", field: "collegeCode", severity: "ERROR", message: `Unknown collegeCode ${profile.collegeCode}.` });
  }
  const sourceIds = new Set(manifest.entries.map((e) => e.sourceId));
  const allClaims = collectProfileClaims(profile).flatMap((g) => g.claims);
  for (const claim of allClaims) {
    if (claim.collegeCode !== profile.collegeCode) {
      issues.push({ code: "CROSS_COLLEGE_CLAIM", field: claim.claimId, severity: "ERROR", message: `Claim ${claim.claimId} belongs to ${claim.collegeCode}, not ${profile.collegeCode}.` });
    }
    const cv = validateGovernedClaim(claim, sourceIds, asOfIsoDate);
    issues.push(...cv.issues);
  }
  for (const pc of profile.placementCohorts) {
    if (pc.value) issues.push(...validatePlacementCohort(pc.value).issues);
  }
  for (const fc of profile.feeStructures) {
    if (fc.value) issues.push(...validateFeeStructureRecord(profile.collegeCode, fc.value).issues);
  }
  for (const ac of profile.accreditation) {
    if (ac.value && ac.value.body === "NBA" && !ac.value.programmeCode) {
      issues.push({ code: "MISSING_NBA_PROGRAMME", field: ac.claimId, severity: "ERROR", message: "NBA accreditation requires programmeCode scope." });
    }
  }
  return { valid: !issues.some((i) => i.severity === "ERROR"), issues };
}

function collectProfileClaims(
  profile: GovernedInstitutionalProfile
): Array<{ field: InstitutionalDimensionKey; claims: readonly GovernedClaim<unknown>[] }> {
  return [
    { field: "establishedYear", claims: profile.establishedYear ? [profile.establishedYear] : [] },
    { field: "institutionalHistory", claims: profile.institutionalHistory ? [profile.institutionalHistory] : [] },
    { field: "autonomyValidity", claims: profile.autonomyValidity ? [profile.autonomyValidity] : [] },
    { field: "academicEnvironment", claims: profile.academicEnvironment },
    { field: "academicCurriculumRefs", claims: profile.academicCurriculumRefs },
    { field: "feeStructures", claims: profile.feeStructures },
    { field: "hostelInfo", claims: profile.hostelInfo ? [profile.hostelInfo] : [] },
    { field: "placementCohorts", claims: profile.placementCohorts },
    { field: "accreditation", claims: profile.accreditation },
    { field: "labsAndResearch", claims: profile.labsAndResearch },
    { field: "industryPartnerships", claims: profile.industryPartnerships },
    { field: "connectivity", claims: profile.connectivity ? [profile.connectivity] : [] },
    { field: "studentDevelopment", claims: profile.studentDevelopment },
  ];
}

export function buildFieldCoverageMatrix(
  profile: GovernedInstitutionalProfile,
  asOfIsoDate: string,
  notApplicableFields: ReadonlySet<InstitutionalDimensionKey> = new Set()
): readonly FieldCoverageMatrixRow[] {
  return collectProfileClaims(profile).map(({ field, claims }) => {
    if (notApplicableFields.has(field)) {
      return {
        collegeCode: profile.collegeCode,
        field,
        status: "NOT_APPLICABLE" as FieldCoverageStatus,
        claimCount: 0,
        activeClaimCount: 0,
        sourceIds: [],
        lastVerifiedAt: null,
        needsRefresh: false,
      };
    }
    if (claims.length === 0) {
      return {
        collegeCode: profile.collegeCode,
        field,
        status: "UNKNOWN" as FieldCoverageStatus,
        claimCount: 0,
        activeClaimCount: 0,
        sourceIds: [],
        lastVerifiedAt: null,
        needsRefresh: false,
      };
    }
    const active = claims.filter((c) => isClaimActiveForDisplay(c, asOfIsoDate));
    const hasConflict = claims.some((c) => c.verificationStatus === "CONFLICT_HELD");
    const hasExpired = claims.some(
      (c) => c.verificationStatus === "EXPIRED_NEEDS_REFRESH" || isClaimExpired(c, asOfIsoDate)
    );
    let status: FieldCoverageStatus = "UNKNOWN";
    if (active.length > 0) {
      const hasGovtOrReg = active.some(
        (c) => c.authorityTier === "GOVT_VERIFIED" || c.authorityTier === "REGULATORY_SUBMITTED"
      );
      status = hasGovtOrReg ? "VERIFIED" : "INSTITUTION_REPORTED";
    } else if (hasConflict) {
      status = "CONFLICTED";
    } else if (hasExpired) {
      status = "EXPIRED";
    }
    const latestDate = claims.map((c) => c.lastVerifiedAt).filter(Boolean).sort().at(-1) ?? null;
    return {
      collegeCode: profile.collegeCode,
      field,
      status,
      claimCount: claims.length,
      activeClaimCount: active.length,
      sourceIds: [...new Set(claims.map((c) => c.sourceId))],
      lastVerifiedAt: latestDate,
      needsRefresh: hasExpired || hasConflict,
    };
  });
}

export function createEmptyInstitutionalProfile(collegeCode: string): GovernedInstitutionalProfile {
  return {
    schemaVersion: "M11-T04B-v1",
    collegeCode,
    establishedYear: null,
    institutionalHistory: null,
    autonomyValidity: null,
    academicEnvironment: [],
    academicCurriculumRefs: [],
    feeStructures: [],
    hostelInfo: null,
    placementCohorts: [],
    accreditation: [],
    labsAndResearch: [],
    industryPartnerships: [],
    connectivity: null,
    studentDevelopment: [],
    knownLimitations: [],
  };
}

/**
 * Resolves how a governed programme offering maps to existing released branch
 * educational profiles while preserving distinct funding, medium, format, and
 * specialization boundaries.
 */
export function resolveBranchProfileInheritance(
  collegeCode: string,
  programmeCode: string
): BranchProfileInheritanceRef | null {
  const offering = HISTORICAL_OBSERVATIONS.getGovernedOffering(collegeCode, programmeCode);
  if (!offering) return null;
  const meta = COHORT_300_METADATA[collegeCode];
  const variant = describeProgrammeVariant(offering.programmeName, meta?.type);
  const upperCode = offering.programmeCode.toUpperCase();

  if (RELEASED_BRANCH_IDS.has(upperCode)) {
    return {
      collegeCode,
      programmeCode: upperCode,
      programmeName: offering.programmeName,
      funding: variant.funding,
      medium: variant.medium,
      format: variant.format,
      baseProfileCode: upperCode,
      inheritanceKind: "EXACT_RELEASED",
      distinctSpecialization: false,
    };
  }
  const mappedBase = VARIANT_CODE_TO_RELEASED_BASE[upperCode];
  if (mappedBase && RELEASED_BRANCH_IDS.has(mappedBase)) {
    return {
      collegeCode,
      programmeCode: upperCode,
      programmeName: offering.programmeName,
      funding: variant.funding,
      medium: variant.medium,
      format: variant.format,
      baseProfileCode: mappedBase,
      inheritanceKind: "VARIANT_OF_RELEASED_BASE",
      distinctSpecialization: variant.format === "INTEGRATED_5_YEARS" || variant.format === "SANDWICH",
    };
  }
  return {
    collegeCode,
    programmeCode: upperCode,
    programmeName: offering.programmeName,
    funding: variant.funding,
    medium: variant.medium,
    format: variant.format,
    baseProfileCode: null,
    inheritanceKind: "PROFILE_MISSING",
    distinctSpecialization: true,
  };
}

export { INSTITUTIONAL_DIMENSION_KEYS };
