/**
 * M11-T04B-01 — Reusable Governed Institutional Data Foundation Contracts.
 *
 * Designed for the entire governed 300-college directory (not only the initial
 * 100-college research cohort). Reuses canonical collegeCode and programmeCode
 * identities from COHORT_300_METADATA and HISTORICAL_OBSERVATIONS without
 * duplicating authoritative M4/M5 registries.
 */
import type { ProgrammeFormatType, ProgrammeFundingType, ProgrammeMediumType } from "../mentor/governed-admission-retrieval.ts";

/**
 * Distinct from ClaimVerificationStatus: describes the intrinsic authority of
 * the publishing source, NOT whether an individual claim passed verification.
 */
export type EvidenceAuthorityTier =
  | "GOVT_VERIFIED"        // TNEA/DoTE, Fee Fixation Committee, G.O.s, Anna Univ, NAAC, NBA
  | "REGULATORY_SUBMITTED" // Official regulatory portals hosting self-submitted data (e.g., NIRF DCS)
  | "INSTITUTION_REPORTED" // Official college website, annual report, brochure, hostel notice
  | "UNKNOWN";

/**
 * Lifecycle & verification state of an individual factual claim.
 * Only VERIFIED_APPROVED and VERIFIED_WITH_SCOPE_LIMIT may be presented as
 * current authoritative/supported facts.
 */
export type ClaimVerificationStatus =
  | "VERIFIED_APPROVED"
  | "VERIFIED_WITH_SCOPE_LIMIT"
  | "CONFLICT_HELD"
  | "EXPIRED_NEEDS_REFRESH"
  | "UNKNOWN";

export type ClaimScope =
  | "INSTITUTION"
  | "DEPARTMENT"
  | "PROGRAMME"
  | "PROGRAMME_VARIANT";

export type FieldCoverageStatus =
  | "VERIFIED"
  | "INSTITUTION_REPORTED"
  | "UNKNOWN"
  | "CONFLICTED"
  | "EXPIRED"
  | "NOT_APPLICABLE";

export interface BilingualText {
  readonly ta: string;
  readonly en: string;
}

/**
 * Atomic, auditable factual claim carrying full provenance, applicability,
 * authority tier, independent verification status, validity period, and
 * explicit limitations.
 */
export interface GovernedClaim<T> {
  readonly claimId: string;
  readonly collegeCode: string;            // Canonical FK -> COHORT_300_METADATA
  readonly departmentCode?: string | null; // Optional department scope identifier
  readonly programmeCode?: string | null;  // Canonical FK -> governed offerings
  readonly programmeVariantTag?: string | null; // e.g., "REGULAR", "SELF_SUPPORTING", "TAMIL_MEDIUM"
  readonly scope: ClaimScope;
  readonly value: T | null;                // null when UNKNOWN — never coerce to 0 or ""
  readonly sourceId: string;               // FK -> InstitutionalSourceManifest.entries[].sourceId
  readonly sourceAuthority: string;
  readonly sourceTitle: string;
  readonly officialUrl: string;
  readonly sourceLocator: string;          // PDF page, section, table row, or HTML anchor
  readonly publicationDate: string | null; // ISO YYYY-MM-DD (null when publication date unavailable)
  readonly applicableYear: string;         // e.g., "2026-27" or "2025-26"
  readonly authorityTier: EvidenceAuthorityTier;
  readonly verificationStatus: ClaimVerificationStatus;
  readonly validUntil: string | null;      // ISO YYYY-MM-DD when expiring (e.g., NAAC/NBA/fee circular)
  readonly lastVerifiedAt: string;         // ISO YYYY-MM-DD
  readonly limitations: readonly string[];
  readonly isSyntheticFixture?: boolean;   // Explicit flag for unit-test fixtures only
}

export type PlacementCohortScope =
  | "INSTITUTION_UG_4YR"
  | "INSTITUTION_UG_5YR"
  | "DEPARTMENT"
  | "PROGRAMME";

/**
 * Placement & higher-study cohort record.
 * Strictly forbids "highest package" substitution for median salary and
 * prevents inferring department outcomes from institution-wide cohorts.
 */
export interface PlacementOutcomeCohort {
  readonly cohortScope: PlacementCohortScope;
  readonly reportingYear: string;             // e.g., "2023-24"
  readonly programmeCode: string | null;      // Required when cohortScope === "PROGRAMME"
  readonly departmentName: string | null;     // Required when cohortScope === "DEPARTMENT"
  readonly graduatingStudentCount: number | null;
  readonly placedStudentCount: number | null;
  readonly medianSalaryInrPerYear: number | null;
  readonly medianSalaryUnit: "INR_PER_YEAR";
  readonly higherStudyCount: number | null;
  readonly sourceNote: string;
}

export type FeeBasis =
  | "GOVT_QUOTA_NON_ACCREDITED"
  | "GOVT_QUOTA_ACCREDITED"
  | "GOVERNMENT_OR_UNIVERSITY_ORDER"
  | "INSTITUTION_CIRCULAR"
  | "UNKNOWN";

/**
 * Programme/variant-scoped annual fee structure record.
 * Never assumes uniform fees across programme variants at one institution.
 */
export interface FeeStructureRecord {
  readonly programmeCode: string | null;   // null ONLY when explicitly verified uniform across institution
  readonly uniformAcrossAllVariants: boolean;
  readonly fundingVariant: ProgrammeFundingType;
  readonly academicYear: string;           // e.g., "2026-27"
  readonly currency: "INR";
  readonly period: "PER_YEAR";
  readonly tuitionInr: number | null;
  readonly additionalInstitutionalFeesInr: number | null;
  readonly hostelFeeInr: number | null;
  readonly messExpenseInr: number | null;
  readonly feeBasis: FeeBasis;
  readonly applicableSchemesNote: string;
}

export interface AccreditationRecord {
  readonly body: "NAAC" | "NBA";
  readonly gradeOrStatus: string;
  readonly cycleOrTier: string | null;
  readonly programmeCode: string | null;   // Required for NBA programme-level accreditation
}

export interface HostelAccommodationRecord {
  readonly boysAvailable: boolean | null;
  readonly girlsAvailable: boolean | null;
  readonly note: BilingualText;
}

export interface ConnectivityRecord {
  readonly nearestRailwayStation: string | null;
  readonly nearestRailwayKm: number | null;
  readonly nearestBusStandKm: number | null;
  readonly transitNotes: BilingualText;
}

export interface AcademicCurriculumRef {
  readonly department: string;
  readonly programmeCode: string | null;
  readonly regulation: string;
  readonly isAutonomousCurriculum: boolean | null;
  readonly syllabusUrl: string;
}

export interface AutonomyValidityRecord {
  readonly isAutonomous: boolean | null;
  readonly validUntil: string | null;
}

/**
 * Reusable governed institutional profile covering all 11 planned dimensions.
 * Complements COHORT_300_METADATA and SF-02 ApprovedCollegeFields without
 * duplicating existing canonical name, district, type, or booklet URL fields.
 */
export interface GovernedInstitutionalProfile {
  readonly schemaVersion: "M11-T04B-v1";
  readonly collegeCode: string;            // Canonical FK -> COHORT_300_METADATA
  readonly establishedYear: GovernedClaim<number> | null;
  readonly institutionalHistory: GovernedClaim<BilingualText> | null;
  readonly autonomyValidity: GovernedClaim<AutonomyValidityRecord> | null;
  readonly academicEnvironment: readonly GovernedClaim<BilingualText>[];
  readonly academicCurriculumRefs: readonly GovernedClaim<AcademicCurriculumRef>[];
  readonly feeStructures: readonly GovernedClaim<FeeStructureRecord>[];
  readonly hostelInfo: GovernedClaim<HostelAccommodationRecord> | null;
  readonly placementCohorts: readonly GovernedClaim<PlacementOutcomeCohort>[];
  readonly accreditation: readonly GovernedClaim<AccreditationRecord>[];
  readonly labsAndResearch: readonly GovernedClaim<BilingualText>[];
  readonly industryPartnerships: readonly GovernedClaim<BilingualText>[];
  readonly connectivity: GovernedClaim<ConnectivityRecord> | null;
  readonly studentDevelopment: readonly GovernedClaim<BilingualText>[];
  readonly knownLimitations: readonly BilingualText[];
}

export interface InstitutionalSourceEntry {
  readonly sourceId: string;
  readonly sourceAuthority: string;
  readonly sourceTitle: string;
  readonly officialUrl: string;
  readonly authorityTier: EvidenceAuthorityTier;
  readonly applicableYear: string;
  readonly publicationDate: string | null;
  readonly retrievedAt: string;            // ISO YYYY-MM-DD
  readonly contentSha256: string;          // 64-char hex digest of archived source snapshot
  readonly refreshCadence: "ANNUAL" | "MULTI_YEAR_VALIDITY" | "ON_CHANGE";
  readonly nextReviewDueAt: string;        // ISO YYYY-MM-DD
  readonly notes?: string;
}

export interface InstitutionalSourceManifest {
  readonly manifestVersion: "M11-T04B-manifest-v1";
  readonly generatedAt: string;
  readonly containsSyntheticFixtures: boolean;
  readonly entries: readonly InstitutionalSourceEntry[];
  readonly manifestSha256?: string;
}

export interface FieldCoverageMatrixRow {
  readonly collegeCode: string;
  readonly field: InstitutionalDimensionKey;
  readonly status: FieldCoverageStatus;
  readonly claimCount: number;
  readonly activeClaimCount: number;
  readonly sourceIds: readonly string[];
  readonly lastVerifiedAt: string | null;
  readonly needsRefresh: boolean;
}

export type InstitutionalDimensionKey =
  | "establishedYear"
  | "institutionalHistory"
  | "autonomyValidity"
  | "academicEnvironment"
  | "academicCurriculumRefs"
  | "feeStructures"
  | "hostelInfo"
  | "placementCohorts"
  | "accreditation"
  | "labsAndResearch"
  | "industryPartnerships"
  | "connectivity"
  | "studentDevelopment";

/**
 * Reusable link between a governed programme offering and an approved base
 * branch educational profile — preserving distinct programme identity, funding,
 * instruction medium, and format without assuming specializations share
 * identical educational content.
 */
export interface BranchProfileInheritanceRef {
  readonly collegeCode: string;
  readonly programmeCode: string;
  readonly programmeName: string;
  readonly funding: ProgrammeFundingType;
  readonly medium: ProgrammeMediumType;
  readonly format: ProgrammeFormatType;
  readonly baseProfileCode: string | null;
  readonly inheritanceKind: "EXACT_RELEASED" | "VARIANT_OF_RELEASED_BASE" | "PROFILE_MISSING";
  readonly distinctSpecialization: boolean;
}

export interface InstitutionalValidationIssue {
  readonly code: string;
  readonly field: string;
  readonly severity: "ERROR" | "HOLD" | "WARNING";
  readonly message: string;
}

export interface InstitutionalValidationResult {
  readonly valid: boolean;
  readonly issues: readonly InstitutionalValidationIssue[];
}
