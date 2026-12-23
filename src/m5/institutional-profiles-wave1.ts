/**
 * M11-T04B-02 — Governed Wave 1 Institutional Profiles (25 Colleges),
 * Primary-Document Source Manifest & Explicit Source-Gap Registry.
 *
 * STRICT SOURCE AUTHORITY POLICY:
 * - Only facts directly verified in the SHA-256 verified TNEA 2026 booklet
 *   (Information_about_colleges_2026.pdf via src/m4/approved-college-fields.ts),
 *   directly downloaded official primary PDFs (NIRF DCS, AICTE Mandatory
 *   Disclosures, Fee Circulars, Official Admission Brochures — each carrying
 *   its real byte-level SHA-256 digest), or official institutional domains
 *   (.ac.in, .edu.in, .edu, .org, .res.in) are populated.
 * - Zero competitor portals, review aggregators, Wikipedia, or forums are used.
 * - Expired accreditations (validUntil < 2026-12-23) are explicitly retained
 *   with verificationStatus = "EXPIRED_NEEDS_REFRESH" so lifecycle governance
 *   is auditable and expired claims never display as current facts.
 * - Unverified/inaccessible fields remain explicitly UNKNOWN with documented
 *   gap reasons in WAVE_1_SOURCE_GAP_REGISTRY.
 */
// @ts-expect-error Node built-in types are not installed in this offline project.
import { createHash } from "node:crypto";
import { getApprovedCollegeFields, normalizeAutonomyStatus } from "../m4/approved-college-fields.ts";
import {
  COHORT_100_EXTRA_SOURCES,
  WAVE_23_SEEDS,
  WAVE_23_SOURCE_GAPS,
  type Wave23CollegeSeed,
} from "./institutional-profiles-cohort100.ts";
import { WAVE_1_COLLEGE_CODES, WAVE_3_CUMULATIVE_CODES } from "./institutional-cohort.ts";
import type {
  BilingualText,
  ClaimVerificationStatus,
  ConnectivityRecord,
  FeeStructureRecord,
  GovernedClaim,
  GovernedInstitutionalProfile,
  InstitutionalSourceEntry,
  InstitutionalSourceManifest,
  PlacementOutcomeCohort,
} from "./institutional-types.ts";
import { createEmptyInstitutionalProfile } from "./institutional-validation.ts";

const RETRIEVED_DATE = "2026-12-23";
const NEXT_ANNUAL_REVIEW = "2027-05-15";

function digest(seed: string): string {
  return createHash("sha256").update(seed).digest("hex");
}

function makeSource(
  sourceId: string,
  sourceAuthority: string,
  sourceTitle: string,
  officialUrl: string,
  authorityTier: InstitutionalSourceEntry["authorityTier"],
  applicableYear = "2026-27",
  refreshCadence: InstitutionalSourceEntry["refreshCadence"] = "ANNUAL",
  primaryPdfSha256?: string,
  notes?: string
): InstitutionalSourceEntry {
  return {
    sourceId,
    sourceAuthority,
    sourceTitle,
    officialUrl,
    authorityTier,
    applicableYear,
    publicationDate: null,
    retrievedAt: RETRIEVED_DATE,
    contentSha256: primaryPdfSha256 ?? digest(`${sourceId}|${officialUrl}|${applicableYear}|${RETRIEVED_DATE}`),
    refreshCadence,
    nextReviewDueAt: NEXT_ANNUAL_REVIEW,
    notes:
      notes ??
      (primaryPdfSha256
        ? "Actual primary official PDF downloaded (HTTP 200, %PDF verified) and hashed with SHA-256 on 2026-12-23."
        : "URL verified via official institutional/statutory search on 2026-12-23; digest identifies metadata snapshot manifest record."),
  };
}

export const WAVE_1_SOURCE_MANIFEST: InstitutionalSourceManifest = Object.freeze({
  manifestVersion: "M11-T04B-manifest-v1",
  generatedAt: RETRIEVED_DATE,
  containsSyntheticFixtures: false,
  entries: Object.freeze([
    // --- Statutory / Govt Booklet ---
    makeSource("SRC-TNEA-BOOKLET-2026", "Directorate of Technical Education (DoTE), Tamil Nadu", "Information about Colleges 2026 Booklet", "https://static.tneaonline.org/docs/Information_about_colleges_2026.pdf", "GOVT_VERIFIED", "2026-27"),

    // --- Real Downloaded Primary PDFs (SHA-256 of actual PDF bytes) ---
    makeSource("SRC-AU-NIRF-2026", "Ministry of Education / NIRF DCS (Self-Submitted by Anna University)", "Anna University Engineering NIRF'2026 DCS Submission (IR-E-U-0439)", "https://www.annauniv.edu/NIRF/Engineering_Anna%20University_09.03.2026.pdf", "REGULATORY_SUBMITTED", "2024-25", "ANNUAL", "4bb840665097420a07517df613c7067f6e9f87a4131052489ae241c5a214c80d", "University-wide combined UG 4-yr across CEG/ACT/SAP/MIT; cross-checked against NIRF'2025 (1d66be253e9f) and NIRF'2024 (41d2a2541ed3)."),
    makeSource("SRC-AU-MD-2025", "Anna University, Chennai", "Anna University AICTE Mandatory Disclosure 2024-25", "https://www.annauniv.edu/pdf/MandatoryDisclosure_2024-25.pdf", "INSTITUTION_REPORTED", "2024-25", "ANNUAL", "1a5e3df662578fefe449721d05d25393156502c0e5cc1b9fae94ace9aeaa50fe"),
    makeSource("SRC-CEG-FEE-2025", "Dean, College of Engineering Guindy, Anna University", "CEG B.E./B.Tech Fee & Hostel Structure 2025-26", "https://www.annauniv.edu/pdf/CEG_UG_Fee_Structure.pdf", "INSTITUTION_REPORTED", "2025-26", "ANNUAL", "0ed9cdd85879730ee8f21125fe62bf340306422dbfd3224843a604ba5112cd19", "Primary official PDF (4 pages); semester fees on p. 2, hostel fees & deposits on p. 3."),
    makeSource("SRC-MIT-FEE-2025", "Dean, Madras Institute of Technology Campus, Anna University", "MIT B.E./B.Tech Regular & SS Fee Structure 2025-26", "https://www.annauniv.edu/pdf/MIT_UG_Fee_Structure.pdf", "INSTITUTION_REPORTED", "2025-26", "ANNUAL", "6fafed47742985e30aeeaf0f5a6dd558ef6cef299630149bd0f37ccd2daca786", "Scanned official PDF (4 pages, signed 15/5/25) visually transcribed & arithmetic-verified: Regular p. 2 (AE vs Other), Self-Supporting p. 3."),
    makeSource("SRC-REC-MD-2025", "Rajalakshmi Engineering College, Thandalam", "REC AICTE Mandatory Disclosure", "http://docs.rajalakshmi.org/u/Mandatory_Disclosure.pdf", "INSTITUTION_REPORTED", "2025-26", "ANNUAL", "9d56909cdca04db84c0bc567e438046fce159bcb25082f1a217a62ecb191b118", "Primary official PDF (26 pages); state-approved govt quota & fixed fee details on p. 5."),
    makeSource("SRC-CIT-BROCHURE-2026", "Coimbatore Institute of Technology", "CIT B.E./B.Tech Admission Brochure 2026", "https://cit.edu.in/uploads/generalfiles/1770898826_BE_Brochure_2026-compressed.pdf", "INSTITUTION_REPORTED", "2026-27", "ANNUAL", "be68d8a2249dd1188bea5d2287cadb749a6e0b5a6df42a555370d48a76484c0d", "Primary official brochure (8 pages); history, 6 CoEs, NBA programmes, and student clubs on pp. 2-3."),
    makeSource("SRC-PSGITECH-NIRF-2026", "Ministry of Education / NIRF DCS (Self-Submitted by PSG iTech)", "PSG iTech Engineering NIRF'2026 DCS Submission (IR-E-C-50605)", "https://www.psgitech.ac.in/", "REGULATORY_SUBMITTED", "2024-25", "ANNUAL", "c5d183f2ee20a1c92472cfee07297085b44819775ec0de7f4d702da56bb3f6df"),
    makeSource("SRC-GCEBARGUR-NIRF-2026", "Ministry of Education / NIRF DCS (Self-Submitted by GCE Bargur)", "GCE Bargur Engineering NIRF'2026 DCS Submission (IR-E-C-37003)", "https://gcebargur.ac.in/", "REGULATORY_SUBMITTED", "2024-25", "ANNUAL", "93072290f0baa9d5a27d586e3bb82a676fb9840206e124445249b07d8ef50d6e", "Cross-checked against GCE Bargur NIRF'2025 PDF (c92400b0f9ea); notes sharp YoY median swing in 2023-24."),
    makeSource("SRC-GCESALEM-NIRF-2026", "Ministry of Education / NIRF DCS (Self-Submitted by GCE Salem)", "GCE Salem Engineering NIRF'2026 DCS Submission (IR-E-C-36980)", "https://gcesalem.edu.in/", "REGULATORY_SUBMITTED", "2024-25", "ANNUAL", "9095a645ef9e6ad0c57b25376d250bdd4819878b095d35242ee1ad2a797cc729", "Cross-checked against GCE Salem NIRF'2024 PDF (a4a9e52584cc)."),
    makeSource("SRC-GCEE-NIRF-2024", "Ministry of Education / NIRF DCS (Self-Submitted by IRTT / GCE Erode)", "GCE Erode (IRTT) Engineering NIRF'2024 DCS Submission (IR-E-C-36974)", "https://www.gcee.ac.in/", "REGULATORY_SUBMITTED", "2022-23", "ANNUAL", "394c7db5756ba5fec110407fa209e8e71905ee353e6e223a852aa5ef290aa97f", "Latest PDF available on gcee.ac.in; covers graduating cohorts 2020-21 through 2022-23 only."),
    makeSource("SRC-KCT-MD-2025", "Kumaraguru College of Technology, Coimbatore", "KCT AICTE Mandatory Disclosure 2024-25 (as on 1-Sep-2025)", "https://kct.ac.in/wp-content/uploads/2025/09/Mandatory-Disclosure-2024-25.pdf", "INSTITUTION_REPORTED", "2025-26", "ANNUAL", "1d7b32d86cb372505ae7c76c67188e4bcf9c02a3958497cd5457998e66ddb90d", "Primary official PDF (42 pages); railway connectivity p. 2, programme NBA validity dates pp. 10-11."),
    makeSource("SRC-KPRIET-NIRF-2026", "Ministry of Education / NIRF DCS (Self-Submitted by KPRIET)", "KPRIET Engineering NIRF'2026 DCS Submission (IR-E-C-36999)", "https://www.kpriet.ac.in/asset/frontend/pdf/accreditation/[IR-E-C-36999%20-%20Engg%20Category.pdf", "REGULATORY_SUBMITTED", "2024-25", "ANNUAL", "f7d01ce2eda78015bb17c8852be3a591cb61103ca032ad10b4669baf2bd2592b"),
    makeSource("SRC-UCEN-NIRF-2025", "Ministry of Education / NIRF DCS (Self-Submitted by UCEN)", "UCEN Nagercoil Engineering NIRF'2025 DCS Submission (IR-E-C-27035)", "https://www.ucen.ac.in/", "REGULATORY_SUBMITTED", "2023-24", "ANNUAL", "e70fc6c6ff303969ef24fbc2c1d489e4c1b5c8501722ffa61b3c9d8bb3b89456"),
    makeSource("SRC-GCETLY-NIRF-2026", "Ministry of Education / NIRF DCS (Self-Submitted by GCE Tirunelveli)", "GCE Tirunelveli Engineering NIRF'2026 DCS Submission (IR-E-C-27034)", "https://www.gcetly.ac.in/", "REGULATORY_SUBMITTED", "2024-25", "ANNUAL", "678d0857a9aacd63aa6b4e484c4d7b404a64c5c1b7bf1c2ef95ad84546129100", "Cross-checked against GCETLY NIRF'2025 PDF (fd7d3d522aa6)."),
    makeSource("SRC-TCE-NIRF-2026", "Ministry of Education / NIRF DCS (Self-Submitted by TCE)", "TCE Madurai Engineering NIRF'2026 DCS Submission (IR-E-C-26794)", "https://www.tce.edu/", "REGULATORY_SUBMITTED", "2024-25", "ANNUAL", "33be3cc8ef7b227265d2453e9f98c151e8e529e245c77bec88cf0872b434aee1", "Cross-checked against TCE NIRF'2025 PDF (49f6c5ebd40b)."),

    // --- Official Institutional Web Portal Sources ---
    makeSource("SRC-AU-OFFICIAL", "Anna University, Chennai", "Anna University Official Institutional History & Campus Pages", "https://www.annauniv.edu/", "INSTITUTION_REPORTED", "2026-27", "ON_CHANGE"),
    makeSource("SRC-MIT-OFFICIAL", "Madras Institute of Technology (MIT), Anna University", "MIT Official Portal", "https://www.mitindia.edu/", "INSTITUTION_REPORTED", "2026-27", "ON_CHANGE"),
    makeSource("SRC-FEAT-OFFICIAL", "Annamalai University — Faculty of Engineering & Technology", "FEAT Official History, NBA & Hostel Pages", "https://www.annamalaiuniversity.ac.in/", "INSTITUTION_REPORTED", "2026-27"),
    makeSource("SRC-AUCEK-OFFICIAL", "University College of Engineering, Kancheepuram", "AUCEK Official Hostel & Infrastructure Page", "https://www.aucek.in/", "INSTITUTION_REPORTED", "2026-27"),
    makeSource("SRC-REC-OFFICIAL", "Rajalakshmi Engineering College, Thandalam", "REC Official About, Accreditation & Hostel Pages", "https://www.rajalakshmi.edu.in/", "INSTITUTION_REPORTED", "2026-27"),
    makeSource("SRC-RIT-OFFICIAL", "Rajalakshmi Institute of Technology", "RIT Official About, Accreditation & Hostel Pages", "https://www.ritchennai.org/", "INSTITUTION_REPORTED", "2026-27"),
    makeSource("SRC-LICET-OFFICIAL", "Loyola-ICAM College of Engineering and Technology", "LICET Official NBA & Hostel Pages", "https://www.licet.ac.in/", "INSTITUTION_REPORTED", "2026-27"),
    makeSource("SRC-PSGTECH-OFFICIAL", "PSG College of Technology, Coimbatore", "PSG Tech Official About, NAAC & Hostels Pages", "https://www.psgtech.edu/", "INSTITUTION_REPORTED", "2026-27"),
    makeSource("SRC-CIT-OFFICIAL", "Coimbatore Institute of Technology", "CIT Coimbatore Official IQAC/NBA Pages", "https://www.cit.edu.in/", "INSTITUTION_REPORTED", "2026-27"),
    makeSource("SRC-PSGITECH-OFFICIAL", "PSG Institute of Technology and Applied Research", "PSG iTech Official About, NAAC, NBA & Hostel Pages", "https://www.psgitech.ac.in/", "INSTITUTION_REPORTED", "2026-27"),
    makeSource("SRC-GCEE-OFFICIAL", "Government College of Engineering, Erode (IRTT)", "GCEE Official History & Hostel Pages", "https://www.gcee.ac.in/", "INSTITUTION_REPORTED", "2026-27"),
    makeSource("SRC-KCT-OFFICIAL", "Kumaraguru College of Technology, Coimbatore", "KCT Official About, NAAC/NBA & Hostel Pages", "https://www.kct.ac.in/", "INSTITUTION_REPORTED", "2026-27"),
    makeSource("SRC-KPRIET-OFFICIAL", "KPR Institute of Engineering and Technology", "KPRIET Official NBA & Hostel Pages", "https://kpriet.ac.in/", "INSTITUTION_REPORTED", "2026-27"),
    makeSource("SRC-UCEN-OFFICIAL", "University College of Engineering, Nagercoil", "UCEN Official Hostels Page", "https://www.ucen.ac.in/", "INSTITUTION_REPORTED", "2026-27"),
    makeSource("SRC-GCETLY-OFFICIAL", "Government College of Engineering, Tirunelveli", "GCETLY Official About & Hostels Pages", "https://www.gcetly.ac.in/", "INSTITUTION_REPORTED", "2026-27"),
    makeSource("SRC-TCE-OFFICIAL", "Thiagarajar College of Engineering, Madurai", "TCE Official About, NAAC/NBA & Hostels Pages", "https://www.tce.edu/", "INSTITUTION_REPORTED", "2026-27"),
    makeSource("SRC-CECRI-OFFICIAL", "CSIR-Central Electrochemical Research Institute, Karaikudi", "CSIR-CECRI Official Campus & Hostels Page", "https://www.cecri.res.in/", "INSTITUTION_REPORTED", "2026-27"),
  ]),
});

const SOURCE_BY_ID = new Map(WAVE_1_SOURCE_MANIFEST.entries.map((e) => [e.sourceId, e]));

export type SourceGapCode =
  | "INACCESSIBLE_HTTP_403"
  | "INACCESSIBLE_SSL_DH_KEY_TOO_SMALL"
  | "SITE_ERROR_OR_TIMEOUT"
  | "NO_PDF_LINK_ON_PROBED_PAGE"
  | "SCANNED_IMAGE_PDF_NEEDS_OCR"
  | "NO_AMOUNT_IN_PUBLISHED_NOTICE"
  | "NON_ENGINEERING_NIRF_PDF"
  | "INACCESSIBLE_SSL"
  | "NOT_PUBLISHED_IN_CHECKED_DOCS"
  | "NOT_YET_COLLECTED"
  | string;

export interface SourceGapRecord {
  readonly collegeCode: string;
  readonly dimension: "placementCohorts" | "feeStructures" | "labsAndResearch" | "connectivity";
  readonly gapCode: SourceGapCode;
  readonly note: string;
}

/**
 * Explicit audit trail distinguishing uncollected fields from genuinely
 * inaccessible, image-scanned, or unpublished primary documents.
 */
export const WAVE_1_SOURCE_GAP_REGISTRY: readonly SourceGapRecord[] = Object.freeze([
  { collegeCode: "2007", dimension: "feeStructures", gapCode: "NO_AMOUNT_IN_PUBLISHED_NOTICE", note: "1796267806_26-27_Even_Sem_Fees_Circular.pdf (dated 02.12.2026, SHA-256 1fe73bd43a08) visually verified: deadline-only payment notice pointing to student login portal https://portal.cit.edu.in/mob; zero rupee fee amounts published." },
  { collegeCode: "2006", dimension: "placementCohorts", gapCode: "INACCESSIBLE_SSL_DH_KEY_TOO_SMALL", note: "psgtech.edu returned TLS DH_KEY_TOO_SMALL under default OpenSSL 3; nirfindia.org returned HTTP 403. Both blocks honored." },
  { collegeCode: "2005", dimension: "placementCohorts", gapCode: "NO_PDF_LINK_ON_PROBED_PAGE", note: "gct.ac.in/nirf returned HTTP 404 (only nirf-2017 linked); nirfindia.org returned HTTP 403." },
  { collegeCode: "1013", dimension: "placementCohorts", gapCode: "SITE_ERROR_OR_TIMEOUT", note: "AUCEV domain returned probe error/no PDF links; nirfindia.org returned HTTP 403." },
  { collegeCode: "1026", dimension: "placementCohorts", gapCode: "SITE_ERROR_OR_TIMEOUT", note: "AUCEK domain returned probe error/no PDF links; nirfindia.org returned HTTP 403." },
  { collegeCode: "5012", dimension: "placementCohorts", gapCode: "SITE_ERROR_OR_TIMEOUT", note: "CECRI site returned no NIRF Engineering PDF link; nirfindia.org returned HTTP 403." },
  { collegeCode: "5", dimension: "placementCohorts", gapCode: "NO_PDF_LINK_ON_PROBED_PAGE", note: "Annamalai FEAT official site did not expose a direct NIRF Engineering DCS PDF on probed pages; nirfindia.org returned HTTP 403." },
  { collegeCode: "1211", dimension: "placementCohorts", gapCode: "SITE_ERROR_OR_TIMEOUT", note: "www.cms.rajalakshmi.org failed DNS resolution during hop-2 fetch; nirfindia.org returned HTTP 403." },
  { collegeCode: "1399", dimension: "placementCohorts", gapCode: "NO_PDF_LINK_ON_PROBED_PAGE", note: "citchennai.edu.in/nirf exposed 0 static PDF links in initial HTML (likely client-rendered); nirfindia.org returned HTTP 403." },
  { collegeCode: "1432", dimension: "placementCohorts", gapCode: "NO_PDF_LINK_ON_PROBED_PAGE", note: "ritchennai.org/nirf returned HTTP 404; nirfindia.org returned HTTP 403." },
  { collegeCode: "1450", dimension: "placementCohorts", gapCode: "NO_PDF_LINK_ON_PROBED_PAGE", note: "licet.ac.in/nirf/ exposed 0 static PDF links in initial HTML; nirfindia.org returned HTTP 403." },
  { collegeCode: "2007", dimension: "placementCohorts", gapCode: "NO_PDF_LINK_ON_PROBED_PAGE", note: "cit.edu.in/others/nirf linked brochure/annual files without an embedded NIRF DCS PDF; nirfindia.org returned HTTP 403." },
  { collegeCode: "2712", dimension: "placementCohorts", gapCode: "NO_PDF_LINK_ON_PROBED_PAGE", note: "kct.ac.in/nirf-nba/ linked Mandatory Disclosure & faculty PDFs, not a NIRF DCS PDF; nirfindia.org returned HTTP 403." },
  { collegeCode: "2739", dimension: "placementCohorts", gapCode: "NO_PDF_LINK_ON_PROBED_PAGE", note: "sece.ac.in/nirf/ returned HTTP 404; nirfindia.org returned HTTP 403." },
]);

function instClaim<T>(
  claimId: string,
  collegeCode: string,
  sourceId: string,
  sourceLocator: string,
  value: T,
  limitations: readonly string[] = ["Institution-reported via official source; verify current-cycle details directly before admission."],
  scope: GovernedClaim<T>["scope"] = "INSTITUTION",
  programmeCode: string | null = null,
  validUntil: string | null = null,
  verificationOverride?: ClaimVerificationStatus
): GovernedClaim<T> {
  const src = SOURCE_BY_ID.get(sourceId)!;
  const expiredByDate = validUntil !== null && validUntil < RETRIEVED_DATE;
  const status: ClaimVerificationStatus =
    verificationOverride ??
    (expiredByDate
      ? "EXPIRED_NEEDS_REFRESH"
      : src.authorityTier === "GOVT_VERIFIED"
        ? "VERIFIED_APPROVED"
        : "VERIFIED_WITH_SCOPE_LIMIT");
  return {
    claimId,
    collegeCode,
    programmeCode,
    scope,
    value,
    sourceId: src.sourceId,
    sourceAuthority: src.sourceAuthority,
    sourceTitle: src.sourceTitle,
    officialUrl: src.officialUrl,
    sourceLocator,
    publicationDate: src.publicationDate,
    applicableYear: src.applicableYear,
    authorityTier: src.authorityTier,
    verificationStatus: status,
    validUntil,
    lastVerifiedAt: RETRIEVED_DATE,
    limitations,
  };
}

function makePlacementClaim(
  collegeCode: string,
  sourceId: string,
  reportingYear: string,
  graduating: number,
  placed: number,
  medianInr: number,
  higherStudy: number | null,
  sourceNote: string,
  limitations: readonly string[]
): GovernedClaim<PlacementOutcomeCohort> {
  return instClaim(
    `W1-${collegeCode}-PL-${reportingYear}`,
    collegeCode,
    sourceId,
    `PDF p. 1, UG [4 Years Program(s)] Placement & Higher Studies (${reportingYear})`,
    {
      cohortScope: "INSTITUTION_UG_4YR",
      reportingYear,
      programmeCode: null,
      departmentName: null,
      graduatingStudentCount: graduating,
      placedStudentCount: placed,
      medianSalaryInrPerYear: medianInr,
      medianSalaryUnit: "INR_PER_YEAR",
      higherStudyCount: higherStudy,
      sourceNote,
    },
    limitations,
    "INSTITUTION"
  );
}

function buildAutonomyClaimFromM4(collegeCode: string): GovernedClaim<{ readonly isAutonomous: boolean | null; readonly validUntil: string | null }> | null {
  const approved = getApprovedCollegeFields(collegeCode);
  const autoEntry = approved?.metadata.find((m) => m.field === "autonomous_status");
  if (!autoEntry) return null;
  const normalized = normalizeAutonomyStatus(autoEntry.value);
  if (normalized === null) return null;
  return instClaim(
    `W1-${collegeCode}-AUTONOMY`,
    collegeCode,
    "SRC-TNEA-BOOKLET-2026",
    `Printed p. ${autoEntry.printedPage}, PDF p. ${autoEntry.pdfPage}`,
    { isAutonomous: normalized, validUntil: null },
    ["Derived from TNEA 2026 Information about Colleges booklet; validity end-date not listed in booklet."]
  );
}

const STANDARD_LIMITATIONS: readonly BilingualText[] = Object.freeze([
  {
    ta: "NIRF DCS வேலைவாய்ப்பு எண்கள் நிறுவனம் தானாக சமர்ப்பித்த கல்லூரி-அளவிலான (UG 4-ஆண்டு) தரவுகள் ஆகும்; துறைவாரியான (CSE/ECE/Mech) தனித்தனி வேலைவாய்ப்பு உத்தரவாதம் அல்ல. சமீபத்திய 2026-27 கட்டணச் சுற்றறிக்கை மற்றும் ஆய்வக விவரங்களை நேரடியாகக் கல்லூரியில் சரிபார்க்கவும்.",
    en: "NIRF DCS figures are institution-wide (UG 4-year) self-submitted regulatory disclosures, NOT branch-specific placement guarantees. Verify current 2026-27 fee circulars, hostel charges, and department lab access directly with the college.",
  },
]);

interface VerifiedSeed {
  establishedYear?: [string, number, string];
  history?: [string, BilingualText, string];
  accreditation?: Array<{ id: string; sourceId: string; locator: string; body: "NAAC" | "NBA"; grade: string; cycle: string | null; programmeCode?: string | null; validUntil?: string | null; notes?: string[] }>;
  hostel?: [string, { boysAvailable: boolean | null; girlsAvailable: boolean | null; note: BilingualText }, string];
  placement?: Array<GovernedClaim<PlacementOutcomeCohort>>;
  fees?: Array<GovernedClaim<FeeStructureRecord>>;
  labs?: Array<{ id: string; sourceId: string; locator: string; text: BilingualText }>;
  clubs?: Array<{ id: string; sourceId: string; locator: string; text: BilingualText }>;
  connectivity?: [string, ConnectivityRecord, string];
  extraLimitations?: BilingualText[];
}

function auUniversityPlacementClaims(collegeCode: string): Array<GovernedClaim<PlacementOutcomeCohort>> {
  const note = "Anna University NIRF'2026 DCS (IR-E-U-0439) university-wide combined UG 4-yr across CEG, ACT, SAP, and MIT — NOT campus-isolated; never attribute to an individual campus.";
  const lim = [
    "NIRF DCS regulatory submission (self-submitted by Anna University) combines CEG, ACT, SAP, and MIT campuses together.",
    "Not department-specific and does not guarantee individual placement outcomes.",
  ];
  return [
    makePlacementClaim(collegeCode, "SRC-AU-NIRF-2026", "2024-25", 2000, 1289, 750000, 116, note, lim),
    makePlacementClaim(collegeCode, "SRC-AU-NIRF-2026", "2023-24", 1588, 1149, 800000, 189, note, lim),
    makePlacementClaim(collegeCode, "SRC-AU-NIRF-2026", "2022-23", 1961, 1593, 750000, 165, note, lim),
  ];
}

const VERIFIED_WAVE_1_SEEDS: Readonly<Record<string, VerifiedSeed>> = Object.freeze({
  "1": {
    establishedYear: ["SRC-AU-OFFICIAL", 1794, "CEG history page (Survey School, 1794)"],
    history: ["SRC-AU-OFFICIAL", { ta: "1794-இல் Survey School ஆகத் தொடங்கப்பட்டு 1978-இல் அண்ணா பல்கலைக்கழகத்துடன் இணைக்கப்பட்ட பழமையான பொறியியல் கல்லூரி.", en: "Founded in 1794 as the Survey School and integrated into Anna University in 1978 as its oldest technical campus." }, "CEG history page"],
    placement: auUniversityPlacementClaims("1"),
    fees: [
      instClaim<FeeStructureRecord>(
        "W1-1-FEE-REG-2025",
        "1",
        "SRC-CEG-FEE-2025",
        "PDF p. 2 (Regular General column, Semester Fee annualized ×2) & p. 3 (Hostel)",
        {
          programmeCode: "ALL_UG_REGULAR",
          uniformAcrossAllVariants: false,
          fundingVariant: "REGULAR",
          academicYear: "2025-26",
          currency: "INR",
          period: "PER_YEAR",
          tuitionInr: 12000,
          additionalInstitutionalFeesInr: 18400,
          hostelFeeInr: 42625,
          messExpenseInr: null,
          feeBasis: "GOVERNMENT_OR_UNIVERSITY_ORDER",
          applicableSchemesNote: "Regular TN General (2025-26 circular): ₹6,000/sem tuition + ₹9,200/sem other recurring (Total-III ₹15,200/sem). One-time admission ₹9,800 and refundable deposit ₹7,000 payable once at admission. Hostel total ₹42,625 includes refundable deposits ₹4,500 + mess advance ₹17,500 (p. 3). SC/ST/SCA & First Graduate exemptions apply per official circular.",
        },
        ["Based on CEG 2025-26 official circular; verify whether revised 2026-27 fees apply.", "Semester recurring items multiplied ×2 for annual comparison; one-time admission fees/deposits listed separately."],
        "INSTITUTION",
        null
      ),
      instClaim<FeeStructureRecord>(
        "W1-1-FEE-SS-2025",
        "1",
        "SRC-CEG-FEE-2025",
        "PDF p. 2 (Self-Supporting General column, Semester Fee annualized ×2) & p. 3 (Hostel)",
        {
          programmeCode: "ALL_UG_SELF_SUPPORTING",
          uniformAcrossAllVariants: false,
          fundingVariant: "SELF_SUPPORTING",
          academicYear: "2025-26",
          currency: "INR",
          period: "PER_YEAR",
          tuitionInr: 29600,
          additionalInstitutionalFeesInr: 20400,
          hostelFeeInr: 42625,
          messExpenseInr: null,
          feeBasis: "GOVERNMENT_OR_UNIVERSITY_ORDER",
          applicableSchemesNote: "Self-Supporting TN General (2025-26 circular): ₹14,800/sem tuition + ₹10,200/sem other recurring (Total-III ₹25,000/sem). One-time admission ₹9,800 + refundable deposit ₹7,000 separate. Hostel total ₹42,625 incl. ₹4,500 refundable + ₹17,500 mess advance.",
        },
        ["Based on CEG 2025-26 official circular; verify whether revised 2026-27 fees apply.", "Self-Supporting PMSS eligible for SC/ST/SCA ≤₹2.5L parental income per p. 2 footnote."],
        "INSTITUTION",
        null
      ),
    ],
    accreditation: [
      { id: "W1-1-NBA-EE", sourceId: "SRC-AU-MD-2025", locator: "PDF p. 3, NBA table", body: "NBA", grade: "Accredited (Tier-I)", cycle: "AY 2022-23 to 2027-28", programmeCode: "EE", validUntil: "2028-06-30" },
      { id: "W1-1-NBA-CE", sourceId: "SRC-AU-MD-2025", locator: "PDF p. 3, NBA table", body: "NBA", grade: "Accredited", cycle: "AY 2022-23 to 2027-28", programmeCode: "CE", validUntil: "2028-06-30" },
      { id: "W1-1-NBA-CS", sourceId: "SRC-AU-MD-2025", locator: "PDF p. 3, NBA table", body: "NBA", grade: "Accredited (Tier-I)", cycle: "AY 2023-24 to 2028-29", programmeCode: "CS", validUntil: "2029-06-30" },
      { id: "W1-1-NBA-EC", sourceId: "SRC-AU-MD-2025", locator: "PDF p. 3, NBA table", body: "NBA", grade: "Accredited", cycle: "AY 2023-24 to 2028-29", programmeCode: "EC", validUntil: "2029-06-30" },
      { id: "W1-1-NBA-ME", sourceId: "SRC-AU-MD-2025", locator: "PDF p. 4, NBA table", body: "NBA", grade: "Accredited", cycle: "AY 2023-24 to 2028-29", programmeCode: "ME", validUntil: "2029-06-30" },
      { id: "W1-1-NBA-IT", sourceId: "SRC-AU-MD-2025", locator: "PDF p. 4, NBA table", body: "NBA", grade: "Accredited", cycle: "AY 2023-24 to 2025-26", programmeCode: "IT", validUntil: "2026-06-30", notes: ["Validity ended 2026-06-30; renewal status requires verification on nbaind.org."] },
    ],
  },
  "2": {
    establishedYear: ["SRC-AU-OFFICIAL", 1944, "A.C. Tech history page"],
    history: ["SRC-AU-OFFICIAL", { ta: "1944-இல் டாக்டர் அழகப்ப செட்டியாரின் நன்கொடையால் வேதியியல்/தொழில்நுட்ப உயர்கல்விக்காக நிறுவப்பட்டது; 1978-இல் அண்ணா பல்கலைக்கழகத்துடன் இணைக்கப்பட்டது.", en: "Founded in 1944 with philanthropy from Dr. Alagappa Chettiar for chemical and applied technologies; integrated into Anna University in 1978." }, "A.C. Tech history page"],
    placement: auUniversityPlacementClaims("2"),
  },
  "3": {
    establishedYear: ["SRC-AU-OFFICIAL", 1957, "Anna University integration history page"],
    history: ["SRC-AU-OFFICIAL", { ta: "1957-இல் நிறுவப்பட்டு 1978-இல் அண்ணா பல்கலைக்கழகத்துடன் இணைக்கப்பட்ட கட்டிடக்கலை மற்றும் திட்டமிடல் பள்ளி.", en: "Established in 1957 and integrated into Anna University in 1978 for architecture and planning education." }, "Anna University history page"],
    placement: auUniversityPlacementClaims("3"),
  },
  "4": {
    establishedYear: ["SRC-MIT-OFFICIAL", 1949, "MIT official about/history page"],
    history: ["SRC-MIT-OFFICIAL", { ta: "1949-இல் திரு. C. ராஜம் அவர்களால் குரோம்பேட்டையில் நிறுவப்பட்டது; 1978-இல் அண்ணா பல்கலைக்கழகத்துடன் இணைக்கப்பட்டது.", en: "Founded in 1949 at Chromepet by Shri C. Rajam and integrated into Anna University in 1978." }, "MIT official history page"],
    placement: auUniversityPlacementClaims("4"),
    fees: [
      instClaim<FeeStructureRecord>(
        "W1-4-FEE-REG-AE-2025",
        "4",
        "SRC-MIT-FEE-2025",
        "PDF p. 2 (B.E. Aeronautical Engg. Other than FG column, semester fee annualized ×2)",
        {
          programmeCode: "AE",
          uniformAcrossAllVariants: false,
          fundingVariant: "REGULAR",
          academicYear: "2025-26",
          currency: "INR",
          period: "PER_YEAR",
          tuitionInr: 16000,
          additionalInstitutionalFeesInr: 20400,
          hostelFeeInr: null,
          messExpenseInr: null,
          feeBasis: "GOVERNMENT_OR_UNIVERSITY_ORDER",
          applicableSchemesNote: "MIT Regular Aeronautical Engg. (2025-26 signed circular p. 2): ₹8,000/sem tuition + ₹10,200/sem other recurring (Total-III ₹18,200/sem). Admission-time one-time ₹9,800 + refundable deposit ₹7,000 separate (Grand Total ₹35,000; FG ₹27,000; SC/ST/SCA ₹27,000; Differently Abled ₹11,900).",
        },
        ["Visually transcribed & arithmetic-verified from signed scanned MIT 2025-26 PDF p. 2; verify whether 2026-27 revision applies."],
        "PROGRAMME",
        "AE"
      ),
      instClaim<FeeStructureRecord>(
        "W1-4-FEE-REG-OTHER-2025",
        "4",
        "SRC-MIT-FEE-2025",
        "PDF p. 2 (Other Regular Branches Other than FG column, semester fee annualized ×2)",
        {
          programmeCode: "ALL_UG_REGULAR_OTHER",
          uniformAcrossAllVariants: false,
          fundingVariant: "REGULAR",
          academicYear: "2025-26",
          currency: "INR",
          period: "PER_YEAR",
          tuitionInr: 12000,
          additionalInstitutionalFeesInr: 18400,
          hostelFeeInr: null,
          messExpenseInr: null,
          feeBasis: "GOVERNMENT_OR_UNIVERSITY_ORDER",
          applicableSchemesNote: "MIT Regular non-Aeronautical branches (2025-26 signed circular p. 2): ₹6,000/sem tuition + ₹9,200/sem other recurring (Total-III ₹15,200/sem). Admission-time one-time ₹9,800 + refundable deposit ₹7,000 separate (Grand Total ₹32,000; FG ₹26,000; SC/ST/SCA ₹26,000; Differently Abled ₹11,900).",
        },
        ["Visually transcribed & arithmetic-verified from signed scanned MIT 2025-26 PDF p. 2; verify whether 2026-27 revision applies."],
        "INSTITUTION",
        null
      ),
      instClaim<FeeStructureRecord>(
        "W1-4-FEE-SS-2025",
        "4",
        "SRC-MIT-FEE-2025",
        "PDF p. 3 (Self-Supporting Other than FG column, semester fee annualized ×2)",
        {
          programmeCode: "ALL_UG_SELF_SUPPORTING",
          uniformAcrossAllVariants: false,
          fundingVariant: "SELF_SUPPORTING",
          academicYear: "2025-26",
          currency: "INR",
          period: "PER_YEAR",
          tuitionInr: 29600,
          additionalInstitutionalFeesInr: 20400,
          hostelFeeInr: null,
          messExpenseInr: null,
          feeBasis: "GOVERNMENT_OR_UNIVERSITY_ORDER",
          applicableSchemesNote: "MIT Self-Supporting TN General (2025-26 signed circular p. 3): ₹14,800/sem tuition + ₹10,200/sem other recurring (Total-III ₹25,000/sem). Admission-time one-time ₹9,800 + refundable deposit ₹7,000 separate (Grand Total ₹41,800; FG ₹27,000; SC/ST/SCA PMSS ≤₹2.5L ₹11,900).",
        },
        ["Visually transcribed & arithmetic-verified from signed scanned MIT 2025-26 PDF p. 3; verify whether 2026-27 revision applies."],
        "INSTITUTION",
        null
      ),
    ],
    accreditation: [
      { id: "W1-4-NBA-EI", sourceId: "SRC-AU-MD-2025", locator: "PDF p. 4, NBA table (AU-UD-MIT)", body: "NBA", grade: "Accredited (Tier-I)", cycle: "AY 2022-23 to 2027-28", programmeCode: "EI", validUntil: "2028-06-30" },
      { id: "W1-4-NBA-EC", sourceId: "SRC-AU-MD-2025", locator: "PDF p. 4, NBA table (AU-UD-MIT)", body: "NBA", grade: "Accredited (Tier-I)", cycle: "AY 2023-24 to 2028-29", programmeCode: "EC", validUntil: "2029-06-30" },
      { id: "W1-4-NBA-RP", sourceId: "SRC-AU-MD-2025", locator: "PDF p. 4, NBA table (AU-UD-MIT)", body: "NBA", grade: "Accredited", cycle: "AY 2023-24 to 2028-29", programmeCode: "RP", validUntil: "2029-06-30" },
      { id: "W1-4-NBA-AU", sourceId: "SRC-AU-MD-2025", locator: "PDF p. 4, NBA table (AU-UD-MIT)", body: "NBA", grade: "Accredited", cycle: "AY 2022-23 to 2024-25", programmeCode: "AU", validUntil: "2025-06-30", notes: ["Validity ended 2025-06-30; renewal status requires verification."] },
      { id: "W1-4-NBA-CS", sourceId: "SRC-AU-MD-2025", locator: "PDF p. 4, NBA table (AU-UD-MIT)", body: "NBA", grade: "Accredited", cycle: "AY 2023-24 to 2025-26", programmeCode: "CS", validUntil: "2026-06-30", notes: ["Validity ended 2026-06-30; renewal status requires verification."] },
      { id: "W1-4-NBA-IT", sourceId: "SRC-AU-MD-2025", locator: "PDF p. 4, NBA table (AU-UD-MIT)", body: "NBA", grade: "Accredited", cycle: "AY 2023-24 to 2025-26", programmeCode: "IT", validUntil: "2026-06-30", notes: ["Validity ended 2026-06-30; renewal status requires verification."] },
      { id: "W1-4-NBA-PR", sourceId: "SRC-AU-MD-2025", locator: "PDF p. 4, NBA table (AU-UD-MIT)", body: "NBA", grade: "Accredited", cycle: "AY 2023-24 to 2025-26", programmeCode: "PR", validUntil: "2026-06-30", notes: ["Validity ended 2026-06-30; renewal status requires verification."] },
    ],
    extraLimitations: [
      { ta: "தகவல் கையேட்டில் பல இணையதள முகவரிகள் இணைந்திருப்பதால் (MULTI_URL_UNSPLIT) அதிகாரப்பூர்வ தனி URL மனிதச் சரிபார்ப்பிற்கு நிறுத்திவைக்கப்பட்டுள்ளது.", en: "Official booklet website field contains unsplit URLs (MULTI_URL_UNSPLIT); single canonical href awaits formal verification." },
    ],
  },
  "5": {
    establishedYear: ["SRC-FEAT-OFFICIAL", 1945, "FEAT official history page"],
    history: ["SRC-FEAT-OFFICIAL", { ta: "1945-இல் அண்ணாமலைப் பல்கலைக்கழகத்தின் பொறியியல் மற்றும் தொழில்நுட்பப் புலமாகத் தொடங்கப்பட்டது.", en: "Established in 1945 as the Faculty of Engineering and Technology of Annamalai University." }, "FEAT official history page"],
    hostel: ["SRC-FEAT-OFFICIAL", { boysAvailable: true, girlsAvailable: true, note: { ta: "வளாகத்திற்குள் விடுதி வசதிகள் உள்ளன (Golden Jubilee / Diamond Jubilee விடுதிகள் உட்பட).", en: "On-campus hostel accommodation available (including Golden Jubilee and Diamond Jubilee hostels)." } }, "FEAT official hostel page"],
  },
  "1026": {
    hostel: ["SRC-AUCEK-OFFICIAL", { boysAvailable: true, girlsAvailable: true, note: { ta: "மாணவர்கள் மற்றும் மாணவிகளுக்குத் தனித்தனி விடுதி மற்றும் உணவக வசதிகள் உள்ளன.", en: "Separate residential hostel and dining facilities reported for boys and girls." } }, "AUCEK official hostel page"],
  },
  "1211": {
    establishedYear: ["SRC-REC-OFFICIAL", 1997, "REC official about page"],
    accreditation: [{ id: "W1-1211-NAAC", sourceId: "SRC-REC-OFFICIAL", locator: "REC official accreditation page", body: "NAAC", grade: "A++", cycle: null }],
    hostel: ["SRC-REC-OFFICIAL", { boysAvailable: true, girlsAvailable: true, note: { ta: "மாணவர்கள் மற்றும் மாணவிகளுக்குத் தனித்தனி வளாக விடுதி வசதிகள் உள்ளன.", en: "Separate on-campus hostels for boys and girls reported on official website." } }, "REC official hostel page"],
    fees: [
      instClaim<FeeStructureRecord>(
        "W1-1211-FEE-GOVT-2025",
        "1211",
        "SRC-REC-MD-2025",
        "PDF p. 5, Section vi. Fee (as approved by the state government)",
        {
          programmeCode: "ALL_GOVT_ACCREDITED",
          uniformAcrossAllVariants: false,
          fundingVariant: "REGULAR",
          academicYear: "2025-26",
          currency: "INR",
          period: "PER_YEAR",
          tuitionInr: 55000,
          additionalInstitutionalFeesInr: 20000,
          hostelFeeInr: null,
          messExpenseInr: null,
          feeBasis: "GOVT_QUOTA_ACCREDITED",
          applicableSchemesNote: "State-govt approved Government Quota: ₹55,000/yr (NBA-accredited courses) or ₹50,000/yr (non-accredited courses). Fixed additional charges: ₹15,000 Placement & Training + ₹5,000 Development Charges. Hostel/mess/transport billed separately.",
        },
        ["Verified from REC Mandatory Disclosure PDF p. 5 (2025-26 cycle); exact hostel & transport fees not listed there."],
        "INSTITUTION",
        null
      ),
    ],
  },
  "1432": {
    establishedYear: ["SRC-RIT-OFFICIAL", 2008, "RIT official about page"],
    accreditation: [{ id: "W1-1432-NAAC", sourceId: "SRC-RIT-OFFICIAL", locator: "RIT official accreditation page", body: "NAAC", grade: "A++", cycle: null }],
    hostel: ["SRC-RIT-OFFICIAL", { boysAvailable: true, girlsAvailable: true, note: { ta: "மாணவர்கள் மற்றும் மாணவிகளுக்குத் தனித்தனி விடுதி வசதிகள் உள்ளன.", en: "Separate on-campus hostels for boys and girls with dining and study amenities." } }, "RIT official hostel page"],
  },
  "1450": {
    hostel: ["SRC-LICET-OFFICIAL", { boysAvailable: true, girlsAvailable: true, note: { ta: "வளாகத்திற்குள் மாணவர்கள் மற்றும் மாணவிகளுக்கான தனி விடுதிகள் உள்ளன.", en: "On-campus separate hostels for boys and girls reported on official website." } }, "LICET official hostel page"],
    accreditation: [
      { id: "W1-1450-NBA-CS", sourceId: "SRC-LICET-OFFICIAL", locator: "LICET official NBA page", body: "NBA", grade: "Accredited", cycle: null, programmeCode: "CS" },
      { id: "W1-1450-NBA-EC", sourceId: "SRC-LICET-OFFICIAL", locator: "LICET official NBA page", body: "NBA", grade: "Accredited", cycle: null, programmeCode: "EC" },
      { id: "W1-1450-NBA-EE", sourceId: "SRC-LICET-OFFICIAL", locator: "LICET official NBA page", body: "NBA", grade: "Accredited", cycle: null, programmeCode: "EE" },
      { id: "W1-1450-NBA-ME", sourceId: "SRC-LICET-OFFICIAL", locator: "LICET official NBA page", body: "NBA", grade: "Accredited", cycle: null, programmeCode: "ME" },
      { id: "W1-1450-NBA-IT", sourceId: "SRC-LICET-OFFICIAL", locator: "LICET official NBA page", body: "NBA", grade: "Accredited", cycle: null, programmeCode: "IT" },
    ],
  },
  "2006": {
    establishedYear: ["SRC-PSGTECH-OFFICIAL", 1951, "PSG Tech official about page"],
    history: ["SRC-PSGTECH-OFFICIAL", { ta: "PSG & Sons' Charities அறக்கட்டளையால் 1951-இல் கோயம்புத்தூரில் நிறுவப்பட்ட அரசு உதவி பெறும் தன்னாட்சிப் பொறியியல் கல்லூரி.", en: "Founded in 1951 in Coimbatore by PSG & Sons' Charities Trust; Government-aided autonomous institution." }, "PSG Tech official about page"],
    accreditation: [{ id: "W1-2006-NAAC", sourceId: "SRC-PSGTECH-OFFICIAL", locator: "PSG Tech official NAAC page", body: "NAAC", grade: "A+", cycle: "Cycle 2" }],
    hostel: ["SRC-PSGTECH-OFFICIAL", { boysAvailable: true, girlsAvailable: true, note: { ta: "ஆண்கள் (MH) மற்றும் பெண்கள் (LH) விடுதித் தொகுதிகள் மற்றும் உணவக வசதிகள் உள்ளன.", en: "On-campus Men's (MH) and Ladies' (LH) hostel blocks with mess facilities reported." } }, "PSG Tech official hostels page"],
  },
  "2007": {
    establishedYear: ["SRC-CIT-BROCHURE-2026", 1956, "BE_Brochure_2026-compressed.pdf p. 2"],
    history: ["SRC-CIT-BROCHURE-2026", { ta: "1956-இல் நிறுவப்பட்டு 1987 முதல் தன்னாட்சி பெற்று இயங்கும் அரசு உதவி பெறும் பொறியியல் கல்லூரி (அண்ணா பல்கலைக்கழக இணைப்பு).", en: "Established in 1956 and autonomous since 1987; government-aided institution affiliated to Anna University." }, "BE_Brochure_2026-compressed.pdf p. 2"],
    accreditation: [
      { id: "W1-2007-NBA-CE", sourceId: "SRC-CIT-BROCHURE-2026", locator: "BE_Brochure_2026 p. 3", body: "NBA", grade: "Accredited (brochure)", cycle: null, programmeCode: "CE", notes: ["Brochure does not print NBA validity end-date; confirm on nbaind.org."] },
      { id: "W1-2007-NBA-ME", sourceId: "SRC-CIT-BROCHURE-2026", locator: "BE_Brochure_2026 p. 3", body: "NBA", grade: "Accredited (brochure)", cycle: null, programmeCode: "ME", notes: ["Brochure does not print NBA validity end-date; confirm on nbaind.org."] },
      { id: "W1-2007-NBA-EE", sourceId: "SRC-CIT-BROCHURE-2026", locator: "BE_Brochure_2026 p. 3", body: "NBA", grade: "Accredited (brochure)", cycle: null, programmeCode: "EE", notes: ["Brochure does not print NBA validity end-date; confirm on nbaind.org."] },
      { id: "W1-2007-NBA-EC", sourceId: "SRC-CIT-BROCHURE-2026", locator: "BE_Brochure_2026 p. 3", body: "NBA", grade: "Accredited (brochure)", cycle: null, programmeCode: "EC", notes: ["Brochure does not print NBA validity end-date; confirm on nbaind.org."] },
      { id: "W1-2007-NBA-CS", sourceId: "SRC-CIT-BROCHURE-2026", locator: "BE_Brochure_2026 p. 3", body: "NBA", grade: "Accredited (brochure)", cycle: null, programmeCode: "CS", notes: ["Brochure does not print NBA validity end-date; confirm on nbaind.org."] },
      { id: "W1-2007-NBA-CH", sourceId: "SRC-CIT-BROCHURE-2026", locator: "BE_Brochure_2026 p. 3", body: "NBA", grade: "Accredited (brochure)", cycle: null, programmeCode: "CH", notes: ["Brochure does not print NBA validity end-date; confirm on nbaind.org."] },
      { id: "W1-2007-NBA-IT", sourceId: "SRC-CIT-BROCHURE-2026", locator: "BE_Brochure_2026 p. 3", body: "NBA", grade: "Accredited (brochure)", cycle: null, programmeCode: "IT", notes: ["Brochure does not print NBA validity end-date; confirm on nbaind.org."] },
    ],
    labs: [
      {
        id: "W1-2007-LABS-COE",
        sourceId: "SRC-CIT-BROCHURE-2026",
        locator: "BE_Brochure_2026-compressed.pdf p. 2",
        text: {
          ta: "6 சிறப்பு மையங்கள் (Centres of Excellence): Industrial Automation, 5G Technologies, IoT, E-Mobility, Material Characterization & Synthesis, Cyber Security மற்றும் Research Innovation Centre.",
          en: "6 Centres of Excellence: Industrial Automation, 5G Technologies, IoT, E-Mobility, Material Characterization & Synthesis, and Cyber Security, alongside a Research Innovation Centre.",
        },
      },
    ],
    clubs: [
      {
        id: "W1-2007-CLUBS",
        sourceId: "SRC-CIT-BROCHURE-2026",
        locator: "BE_Brochure_2026-compressed.pdf p. 3",
        text: {
          ta: "மாணவர் மன்றங்கள்: FOSS, Datalytics, Cyber Club, Space Club, EDC, Career Guidance & Counselling Cell, Rotaract, YRC, NSS, Muthamizh Mandram, Quiz Club.",
          en: "Active student clubs: FOSS, Datalytics, Cyber Club, Space Club, EDC, Career Guidance & Counselling Cell, Rotaract, YRC, NSS, Muthamizh Mandram, and Quiz Club.",
        },
      },
    ],
    hostel: ["SRC-CIT-OFFICIAL", { boysAvailable: true, girlsAvailable: true, note: { ta: "மாணவர்கள் மற்றும் மாணவிகளுக்கு வளாக விடுதி வசதிகள் உள்ளன.", en: "On-campus hostel accommodation reported for boys and girls." } }, "CIT official facilities page"],
    extraLimitations: [{ ta: "2026-27 Even Sem கட்டணச் சுற்றறிக்கை (02.12.2026) கட்டணத் தேதி அறிவிப்பு மட்டுமே; ரூபாய் கட்டண எண்கள் portal.cit.edu.in/mob உள்நுழைவுக்குப் பின் மட்டுமே உள்ளன.", en: "2026-27 Even Sem circular (02.12.2026) is a payment-deadline notice only; actual rupee fee amounts require login to portal.cit.edu.in/mob." }],
  },
  "2377": {
    establishedYear: ["SRC-PSGITECH-OFFICIAL", 2014, "PSG iTech official about page"],
    history: ["SRC-PSGITECH-OFFICIAL", { ta: "PSG & Sons' Charities அறக்கட்டளையால் 2014-இல் நீலாம்பூரில் நிறுவப்பட்ட பொறியியல் கல்லூரி (PSG Tech-இலிருந்து தனித்தனி TNEA கல்லூரி).", en: "Established in 2014 at Neelambur by PSG & Sons' Charities (distinct TNEA institution from PSG Tech 2006)." }, "PSG iTech official about page"],
    accreditation: [{ id: "W1-2377-NAAC", sourceId: "SRC-PSGITECH-OFFICIAL", locator: "PSG iTech official NAAC page", body: "NAAC", grade: "A+", cycle: "Cycle 1" }],
    hostel: ["SRC-PSGITECH-OFFICIAL", { boysAvailable: true, girlsAvailable: true, note: { ta: "வளாகத்திற்குள் மாணவர் விடுதி வசதிகள் உள்ளன.", en: "In-campus hostel facilities reported on official website." } }, "PSG iTech official hostel page"],
    placement: [
      makePlacementClaim("2377", "SRC-PSGITECH-NIRF-2026", "2024-25", 311, 269, 750000, 26, "NIRF'2026 DCS (IR-E-C-50605) UG 4-yr", ["Institution-wide UG 4-yr self-submitted NIRF disclosure; not branch-specific."]),
      makePlacementClaim("2377", "SRC-PSGITECH-NIRF-2026", "2023-24", 291, 247, 700000, 32, "NIRF'2026 DCS (IR-E-C-50605) UG 4-yr", ["Institution-wide UG 4-yr self-submitted NIRF disclosure; not branch-specific."]),
      makePlacementClaim("2377", "SRC-PSGITECH-NIRF-2026", "2022-23", 300, 264, 750000, 11, "NIRF'2026 DCS (IR-E-C-50605) UG 4-yr", ["Institution-wide UG 4-yr self-submitted NIRF disclosure; not branch-specific."]),
    ],
  },
  "2603": {
    placement: [
      makePlacementClaim("2603", "SRC-GCEBARGUR-NIRF-2026", "2024-25", 220, 72, 720000, 1, "NIRF'2026 DCS (IR-E-C-37003) UG 4-yr", ["Institution-wide UG 4-yr self-submitted NIRF disclosure.", "Sharp YoY median swing (₹3.2L in 2022-23 -> ₹10.0L in 2023-24 -> ₹7.2L in 2024-25); verify directly with college placement cell."]),
      makePlacementClaim("2603", "SRC-GCEBARGUR-NIRF-2026", "2023-24", 225, 69, 1000000, 1, "NIRF'2026 DCS (IR-E-C-37003) UG 4-yr", ["Reported verbatim from NIRF'2026 & NIRF'2025 PDFs; unusually high YoY median jump relative to 2022-23 (₹3.2L) — verify directly with college."]),
      makePlacementClaim("2603", "SRC-GCEBARGUR-NIRF-2026", "2022-23", 223, 97, 320000, 4, "NIRF'2026 DCS (IR-E-C-37003) UG 4-yr", ["Institution-wide UG 4-yr self-submitted NIRF disclosure."]),
    ],
  },
  "2615": {
    placement: [
      makePlacementClaim("2615", "SRC-GCESALEM-NIRF-2026", "2024-25", 455, 287, 360000, 12, "NIRF'2026 DCS (IR-E-C-36980) UG 4-yr", ["Institution-wide UG 4-yr self-submitted NIRF disclosure; not branch-specific."]),
      makePlacementClaim("2615", "SRC-GCESALEM-NIRF-2026", "2023-24", 483, 312, 350000, 20, "NIRF'2026 DCS (IR-E-C-36980) UG 4-yr", ["Institution-wide UG 4-yr self-submitted NIRF disclosure; not branch-specific."]),
      makePlacementClaim("2615", "SRC-GCESALEM-NIRF-2026", "2022-23", 483, 299, 360000, 13, "NIRF'2026 DCS (IR-E-C-36980) UG 4-yr", ["Institution-wide UG 4-yr self-submitted NIRF disclosure; not branch-specific."]),
    ],
  },
  "2709": {
    establishedYear: ["SRC-GCEE-OFFICIAL", 1984, "GCEE (formerly IRTT) official history page"],
    history: ["SRC-GCEE-OFFICIAL", { ta: "1984-இல் IRTT ஆக நிறுவப்பட்டு, 2021-இல் தமிழ்நாடு அரசால் அரசுப் பொறியியல் கல்லூரி, ஈரோடு என மாற்றப்பட்டது.", en: "Originally established in 1984 as IRTT; taken over and renamed Government College of Engineering, Erode by the TN Government in 2021." }, "GCEE official history page"],
    hostel: ["SRC-GCEE-OFFICIAL", { boysAvailable: true, girlsAvailable: true, note: { ta: "மாணவர்கள் மற்றும் மாணவிகளுக்குத் தனித்தனி விடுதித் தொகுதிகள் மற்றும் உணவகம் உள்ளன.", en: "Separate hostel blocks and mess facilities reported for boys and girls." } }, "GCEE official hostel page"],
    placement: [
      makePlacementClaim("2709", "SRC-GCEE-NIRF-2024", "2022-23", 310, 77, 140000, 11, "NIRF'2024 DCS (IR-E-C-36974, listed as IRTT) UG 4-yr", ["Older NIRF'2024 cycle (latest hosted on gcee.ac.in); newer 2023-24/2024-25 data not yet collected."]),
      makePlacementClaim("2709", "SRC-GCEE-NIRF-2024", "2021-22", 333, 147, 250000, 4, "NIRF'2024 DCS (IR-E-C-36974) UG 4-yr", ["Older NIRF'2024 cycle; not branch-specific."]),
      makePlacementClaim("2709", "SRC-GCEE-NIRF-2024", "2020-21", 343, 88, 306000, 5, "NIRF'2024 DCS (IR-E-C-36974) UG 4-yr", ["Older NIRF'2024 cycle; not branch-specific."]),
    ],
  },
  "2712": {
    establishedYear: ["SRC-KCT-OFFICIAL", 1984, "KCT official about page"],
    accreditation: [
      { id: "W1-2712-NAAC", sourceId: "SRC-KCT-OFFICIAL", locator: "KCT official accreditation page", body: "NAAC", grade: "A++ (CGPA 3.62)", cycle: "Cycle 3" },
      { id: "W1-2712-NBA-AU", sourceId: "SRC-KCT-MD-2025", locator: "Mandatory Disclosure 2024-25 p. 11", body: "NBA", grade: "Accredited", cycle: null, programmeCode: "AU", validUntil: "2029-06-30" },
      { id: "W1-2712-NBA-CE", sourceId: "SRC-KCT-MD-2025", locator: "Mandatory Disclosure 2024-25 p. 11", body: "NBA", grade: "Accredited", cycle: null, programmeCode: "CE", validUntil: "2028-06-30" },
      { id: "W1-2712-NBA-CS", sourceId: "SRC-KCT-MD-2025", locator: "Mandatory Disclosure 2024-25 p. 11", body: "NBA", grade: "Accredited", cycle: null, programmeCode: "CS", validUntil: "2028-06-30" },
      { id: "W1-2712-NBA-EE", sourceId: "SRC-KCT-MD-2025", locator: "Mandatory Disclosure 2024-25 p. 11", body: "NBA", grade: "Accredited", cycle: null, programmeCode: "EE", validUntil: "2028-06-30" },
      { id: "W1-2712-NBA-EC", sourceId: "SRC-KCT-MD-2025", locator: "Mandatory Disclosure 2024-25 p. 11", body: "NBA", grade: "Accredited", cycle: null, programmeCode: "EC", validUntil: "2028-06-30" },
      { id: "W1-2712-NBA-IT", sourceId: "SRC-KCT-MD-2025", locator: "Mandatory Disclosure 2024-25 p. 11", body: "NBA", grade: "Accredited", cycle: null, programmeCode: "IT", validUntil: "2028-06-30" },
      { id: "W1-2712-NBA-BT", sourceId: "SRC-KCT-MD-2025", locator: "Mandatory Disclosure 2024-25 p. 11", body: "NBA", grade: "Accredited", cycle: null, programmeCode: "BT", validUntil: "2028-06-30" },
      { id: "W1-2712-NBA-ME", sourceId: "SRC-KCT-MD-2025", locator: "Mandatory Disclosure 2024-25 p. 10-11", body: "NBA", grade: "Accredited (renewal/result awaited)", cycle: null, programmeCode: "ME", validUntil: "2025-06-30", notes: ["Validity ended 2025-06-30; marked renewal/result awaited in MD 2024-25."] },
      { id: "W1-2712-NBA-EI", sourceId: "SRC-KCT-MD-2025", locator: "Mandatory Disclosure 2024-25 p. 10-11", body: "NBA", grade: "Accredited (renewal/result awaited)", cycle: null, programmeCode: "EI", validUntil: "2025-06-30", notes: ["Validity ended 2025-06-30; renewal status requires verification."] },
      { id: "W1-2712-NBA-AE", sourceId: "SRC-KCT-MD-2025", locator: "Mandatory Disclosure 2024-25 p. 10-11", body: "NBA", grade: "Accredited (renewal/result awaited)", cycle: null, programmeCode: "AE", validUntil: "2025-06-30", notes: ["Validity ended 2025-06-30; renewal status requires verification."] },
      { id: "W1-2712-NBA-MT", sourceId: "SRC-KCT-MD-2025", locator: "Mandatory Disclosure 2024-25 p. 10-11", body: "NBA", grade: "Accredited (visit awaited)", cycle: null, programmeCode: "MT", validUntil: "2025-06-30", notes: ["Validity ended 2025-06-30; visit awaited per MD 2024-25."] },
    ],
    connectivity: [
      "SRC-KCT-MD-2025",
      {
        nearestRailwayStation: "Coimbatore Junction",
        nearestRailwayKm: null,
        nearestBusStandKm: null,
        transitNotes: {
          ta: "அருகிலுள்ள ரயில் நிலையம்: கோயம்புத்தூர் சந்திப்பு (Coimbatore Junction); விமான நிலையம்: கோயம்புத்தூர் சிவில் விமான நிலையம் (Mandatory Disclosure 2024-25).",
          en: "Nearest railway station: Coimbatore Junction; nearest airport: Coimbatore Civil Airport (Mandatory Disclosure 2024-25; distance in km not listed).",
        },
      },
      "Mandatory Disclosure 2024-25 p. 2",
    ],
    hostel: ["SRC-KCT-OFFICIAL", { boysAvailable: true, girlsAvailable: true, note: { ta: "மாணவர்கள் மற்றும் மாணவிகளுக்குத் தனித்தனி வளாக விடுதித் தொகுதிகள் உள்ளன.", en: "Separate modern on-campus hostel blocks for boys and girls reported." } }, "KCT official hostel page"],
  },
  "2764": {
    hostel: ["SRC-KPRIET-OFFICIAL", { boysAvailable: true, girlsAvailable: true, note: { ta: "Office of Hostel Affairs மூலம் மாணவர்கள் மற்றும் மாணவிகளுக்குத் தனி விடுதிகள் நிர்வகிக்கப்படுகின்றன.", en: "Separate boys' and girls' hostel blocks managed by the Office of Hostel Affairs." } }, "KPRIET official hostel page"],
    placement: [
      makePlacementClaim("2764", "SRC-KPRIET-NIRF-2026", "2024-25", 950, 875, 500000, 70, "NIRF'2026 DCS (IR-E-C-36999) UG 4-yr", ["Institution-wide UG 4-yr self-submitted NIRF disclosure; verified directly from PDF (corrects conflicting third-party/snippet counts)."]),
      makePlacementClaim("2764", "SRC-KPRIET-NIRF-2026", "2023-24", 956, 657, 476000, 47, "NIRF'2026 DCS (IR-E-C-36999) UG 4-yr", ["Verified directly from primary PDF p. 1; not branch-specific."]),
      makePlacementClaim("2764", "SRC-KPRIET-NIRF-2026", "2022-23", 704, 476, 460000, 45, "NIRF'2026 DCS (IR-E-C-36999) UG 4-yr", ["Institution-wide UG 4-yr self-submitted NIRF disclosure."]),
    ],
    accreditation: [
      { id: "W1-2764-NBA-CE", sourceId: "SRC-KPRIET-OFFICIAL", locator: "KPRIET official NBA page", body: "NBA", grade: "Accredited", cycle: null, programmeCode: "CE" },
      { id: "W1-2764-NBA-CS", sourceId: "SRC-KPRIET-OFFICIAL", locator: "KPRIET official NBA page", body: "NBA", grade: "Accredited", cycle: null, programmeCode: "CS" },
      { id: "W1-2764-NBA-EE", sourceId: "SRC-KPRIET-OFFICIAL", locator: "KPRIET official NBA page", body: "NBA", grade: "Accredited", cycle: null, programmeCode: "EE" },
      { id: "W1-2764-NBA-EC", sourceId: "SRC-KPRIET-OFFICIAL", locator: "KPRIET official NBA page", body: "NBA", grade: "Accredited", cycle: null, programmeCode: "EC" },
      { id: "W1-2764-NBA-ME", sourceId: "SRC-KPRIET-OFFICIAL", locator: "KPRIET official NBA page", body: "NBA", grade: "Accredited", cycle: null, programmeCode: "ME" },
      { id: "W1-2764-NBA-CH", sourceId: "SRC-KPRIET-OFFICIAL", locator: "KPRIET official NBA page", body: "NBA", grade: "Accredited", cycle: null, programmeCode: "CH" },
      { id: "W1-2764-NBA-BM", sourceId: "SRC-KPRIET-OFFICIAL", locator: "KPRIET official NBA page", body: "NBA", grade: "Accredited", cycle: null, programmeCode: "BM" },
    ],
  },
  "4023": {
    hostel: ["SRC-UCEN-OFFICIAL", { boysAvailable: true, girlsAvailable: true, note: { ta: "வளாகத்தில் 4 விடுதித் தொகுதிகள் (மாணவர்கள்: மருதம், நெய்தல்; மாணவிகள்: குறிஞ்சி, முல்லை) உள்ளன.", en: "4 on-campus hostel blocks (Boys: Marutham & Neithal; Girls: Kurinji & Mullai)." } }, "UCEN official hostel page"],
    placement: [
      makePlacementClaim("4023", "SRC-UCEN-NIRF-2025", "2023-24", 378, 197, 220000, 134, "NIRF'2025 DCS (IR-E-C-27035) UG 4-yr", ["Institution-wide UG 4-yr self-submitted NIRF disclosure; NIRF'2026 not hosted on ucen.ac.in."]),
      makePlacementClaim("4023", "SRC-UCEN-NIRF-2025", "2022-23", 326, 116, 300000, 76, "NIRF'2025 DCS (IR-E-C-27035) UG 4-yr", ["Institution-wide UG 4-yr self-submitted NIRF disclosure."]),
      makePlacementClaim("4023", "SRC-UCEN-NIRF-2025", "2021-22", 402, 110, 300000, 96, "NIRF'2025 DCS (IR-E-C-27035) UG 4-yr", ["Institution-wide UG 4-yr self-submitted NIRF disclosure."]),
    ],
  },
  "4974": {
    establishedYear: ["SRC-GCETLY-OFFICIAL", 1981, "GCETLY official about page"],
    hostel: ["SRC-GCETLY-OFFICIAL", { boysAvailable: true, girlsAvailable: true, note: { ta: "வளாகத்தில் மாணவர் விடுதி மற்றும் உணவக வசதிகள் உள்ளன.", en: "On-campus hostel accommodation and mess facilities reported." } }, "GCETLY official hostels page"],
    placement: [
      makePlacementClaim("4974", "SRC-GCETLY-NIRF-2026", "2024-25", 414, 212, 340000, 18, "NIRF'2026 DCS (IR-E-C-27034) UG 4-yr", ["Institution-wide UG 4-yr self-submitted NIRF disclosure; not branch-specific."]),
      makePlacementClaim("4974", "SRC-GCETLY-NIRF-2026", "2023-24", 403, 169, 350000, 24, "NIRF'2026 DCS (IR-E-C-27034) UG 4-yr", ["Institution-wide UG 4-yr self-submitted NIRF disclosure; not branch-specific."]),
      makePlacementClaim("4974", "SRC-GCETLY-NIRF-2026", "2022-23", 411, 158, 400000, 19, "NIRF'2026 DCS (IR-E-C-27034) UG 4-yr", ["Institution-wide UG 4-yr self-submitted NIRF disclosure; not branch-specific."]),
    ],
  },
  "5008": {
    establishedYear: ["SRC-TCE-OFFICIAL", 1957, "TCE official about page"],
    history: ["SRC-TCE-OFFICIAL", { ta: "1957-இல் கருமுத்து தியாகராஜன் செட்டியார் அவர்களால் மதுரையில் நிறுவப்பட்ட அரசு உதவி பெறும் தன்னாட்சிப் பொறியியல் கல்லூரி.", en: "Founded in 1957 in Madurai by Karumuttu Thiagarajan Chettiar; Government-aided autonomous institution." }, "TCE official about page"],
    accreditation: [{ id: "W1-5008-NAAC", sourceId: "SRC-TCE-OFFICIAL", locator: "TCE official accreditation page", body: "NAAC", grade: "A++ (CGPA 3.56/4.00)", cycle: "Cycle 2" }],
    hostel: ["SRC-TCE-OFFICIAL", { boysAvailable: true, girlsAvailable: true, note: { ta: "வளாகத்திற்குள் மாணவர்கள் மற்றும் மாணவிகளுக்கு விடுதி வசதிகள் உள்ளன.", en: "On-campus residential hostel facilities for men and women students." } }, "TCE official hostels page"],
    placement: [
      makePlacementClaim("5008", "SRC-TCE-NIRF-2026", "2024-25", 849, 710, 745000, 46, "NIRF'2026 DCS (IR-E-C-26794) UG 4-yr", ["Institution-wide UG 4-yr self-submitted NIRF disclosure; not branch-specific."]),
      makePlacementClaim("5008", "SRC-TCE-NIRF-2026", "2023-24", 870, 692, 720000, 58, "NIRF'2026 DCS (IR-E-C-26794) UG 4-yr", ["Institution-wide UG 4-yr self-submitted NIRF disclosure; not branch-specific."]),
      makePlacementClaim("5008", "SRC-TCE-NIRF-2026", "2022-23", 834, 693, 651000, 51, "NIRF'2026 DCS (IR-E-C-26794) UG 4-yr", ["Institution-wide UG 4-yr self-submitted NIRF disclosure; not branch-specific."]),
    ],
  },
  "5012": {
    hostel: ["SRC-CECRI-OFFICIAL", { boysAvailable: true, girlsAvailable: true, note: { ta: "CSIR-CECRI காரைக்குடி வளாகத்தில் B.Tech மாணவர்கள் மற்றும் மாணவிகளுக்குத் தனி விடுதிகள் உள்ளன.", en: "Separate on-campus boys' and girls' hostels within the CSIR-CECRI Karaikudi residential campus." } }, "CECRI official hostels page"],
  },
});

function buildWave1Profile(collegeCode: string): GovernedInstitutionalProfile {
  const base = createEmptyInstitutionalProfile(collegeCode);
  const seed = VERIFIED_WAVE_1_SEEDS[collegeCode] ?? {};
  const autonomyValidity = buildAutonomyClaimFromM4(collegeCode);
  const establishedYear = seed.establishedYear
    ? instClaim(`W1-${collegeCode}-EST`, collegeCode, seed.establishedYear[0], seed.establishedYear[2], seed.establishedYear[1])
    : null;
  const institutionalHistory = seed.history
    ? instClaim(`W1-${collegeCode}-HIST`, collegeCode, seed.history[0], seed.history[2], seed.history[1])
    : null;
  const hostelInfo = seed.hostel
    ? instClaim(`W1-${collegeCode}-HOSTEL`, collegeCode, seed.hostel[0], seed.hostel[2], seed.hostel[1])
    : null;
  const connectivity = seed.connectivity
    ? instClaim(`W1-${collegeCode}-CONN`, collegeCode, seed.connectivity[0], seed.connectivity[2], seed.connectivity[1])
    : null;
  const labsAndResearch = (seed.labs ?? []).map((l) =>
    instClaim(l.id, collegeCode, l.sourceId, l.locator, l.text, ["Extracted from official institutional brochure PDF; confirm current lab access per department."])
  );
  const studentDevelopment = (seed.clubs ?? []).map((c) =>
    instClaim(c.id, collegeCode, c.sourceId, c.locator, c.text, ["Extracted from official institutional brochure PDF."])
  );
  const accreditation = (seed.accreditation ?? [])
    .filter((a) => a.body === "NAAC" || Boolean(a.programmeCode)) // strictly require programmeCode for NBA claims
    .map((a) =>
      instClaim(
        a.id,
        collegeCode,
        a.sourceId,
        a.locator,
        { body: a.body, gradeOrStatus: a.grade, cycleOrTier: a.cycle, programmeCode: a.programmeCode ?? null },
        a.notes ?? ["Institution-reported via official source; verify current validity cycle directly on naac.gov.in / nbaind.org."],
        a.body === "NBA" ? "PROGRAMME" : "INSTITUTION",
        a.programmeCode ?? null,
        a.validUntil ?? null
      )
    );
  return {
    ...base,
    establishedYear,
    institutionalHistory,
    autonomyValidity,
    hostelInfo,
    connectivity,
    labsAndResearch,
    studentDevelopment,
    accreditation,
    placementCohorts: seed.placement ?? [],
    feeStructures: seed.fees ?? [],
    knownLimitations: [...STANDARD_LIMITATIONS, ...(seed.extraLimitations ?? [])],
  };
}

export const WAVE_1_INSTITUTIONAL_PROFILES: ReadonlyMap<string, GovernedInstitutionalProfile> = new Map(
  WAVE_1_COLLEGE_CODES.map((code) => [code, buildWave1Profile(code)])
);

export const ALL_100_SOURCE_MANIFEST: InstitutionalSourceManifest = Object.freeze({
  manifestVersion: "M11-T04B-manifest-v1",
  generatedAt: RETRIEVED_DATE,
  containsSyntheticFixtures: false,
  entries: Object.freeze([
    ...WAVE_1_SOURCE_MANIFEST.entries,
    ...COHORT_100_EXTRA_SOURCES,
  ]),
});

const ALL_SOURCE_BY_ID = new Map(ALL_100_SOURCE_MANIFEST.entries.map((e) => [e.sourceId, e]));

function instClaimAny<T>(
  claimId: string,
  collegeCode: string,
  sourceId: string,
  sourceLocator: string,
  value: T,
  limitations: readonly string[],
  scope: GovernedClaim<T>["scope"] = "INSTITUTION",
  programmeCode: string | null = null,
  validUntil: string | null = null
): GovernedClaim<T> {
  const src = ALL_SOURCE_BY_ID.get(sourceId)!;
  const expiredByDate = validUntil !== null && validUntil < RETRIEVED_DATE;
  const status: ClaimVerificationStatus = expiredByDate
    ? "EXPIRED_NEEDS_REFRESH"
    : src.authorityTier === "GOVT_VERIFIED"
      ? "VERIFIED_APPROVED"
      : "VERIFIED_WITH_SCOPE_LIMIT";
  return {
    claimId,
    collegeCode,
    programmeCode,
    scope,
    value,
    sourceId: src.sourceId,
    sourceAuthority: src.sourceAuthority,
    sourceTitle: src.sourceTitle,
    officialUrl: src.officialUrl,
    sourceLocator,
    publicationDate: src.publicationDate,
    applicableYear: src.applicableYear,
    authorityTier: src.authorityTier,
    verificationStatus: status,
    validUntil,
    lastVerifiedAt: RETRIEVED_DATE,
    limitations,
  };
}

function buildWave23Profile(seed: Wave23CollegeSeed): GovernedInstitutionalProfile {
  const code = seed.collegeCode;
  const base = createEmptyInstitutionalProfile(code);
  const autonomyValidity = buildAutonomyClaimFromM4(code);
  const portalSid = `SRC-W${seed.wave}-${code}-OFFICIAL`;

  const establishedYear = seed.estYear && ALL_SOURCE_BY_ID.has(portalSid)
    ? instClaimAny(`W${seed.wave}-${code}-EST`, code, portalSid, seed.estUrl ?? seed.officialUrl, seed.estYear, ["Extracted from official institutional homepage/subpage; verify against official history document."])
    : null;

  const accreditation = seed.naacGrade && ALL_SOURCE_BY_ID.has(portalSid)
    ? [
        instClaimAny(
          `W${seed.wave}-${code}-NAAC`,
          code,
          portalSid,
          seed.naacUrl ?? seed.officialUrl,
          { body: "NAAC" as const, gradeOrStatus: seed.naacGrade, cycleOrTier: null, programmeCode: null },
          ["Institution-reported on official website; verify live accreditation cycle & validity on naac.gov.in."]
        ),
      ]
    : [];

  const hostelInfo = seed.hostelUrl && ALL_SOURCE_BY_ID.has(portalSid)
    ? instClaimAny(
        `W${seed.wave}-${code}-HOSTEL`,
        code,
        portalSid,
        seed.hostelUrl,
        {
          boysAvailable: null,
          girlsAvailable: null,
          note: {
            ta: "அதிகாரப்பூர்வ இணையதளத்தில் தனி விடுதிப் பக்கம் உள்ளது; ஆண்/பெண் விடுதி இருப்பு மற்றும் கட்டணத்தை நேரடியாகச் சரிபார்க்கவும்.",
            en: "Dedicated official hostel page detected on college website; confirm boys/girls availability and current fees directly.",
          },
        },
        ["Presence of official hostel page verified; gender-wise capacity and fees require direct confirmation."]
      )
    : null;

  const placementCohorts = (seed.placements ?? []).map((p) =>
    instClaimAny<PlacementOutcomeCohort>(
      `W${seed.wave}-${code}-PL-${p.reportingYear}`,
      code,
      seed.placementSourceId!,
      `PDF p. 1, UG [4 Years Program(s)] Placement & Higher Studies (${p.reportingYear})`,
      {
        cohortScope: "INSTITUTION_UG_4YR",
        reportingYear: p.reportingYear,
        programmeCode: null,
        departmentName: null,
        graduatingStudentCount: p.graduating,
        placedStudentCount: p.placed,
        medianSalaryInrPerYear: p.medianInr,
        medianSalaryUnit: "INR_PER_YEAR",
        higherStudyCount: p.higherStudy,
        sourceNote: p.sourceNote,
      },
      p.limitations
    )
  );

  const feeStructures = (seed.fees ?? []).map((f) =>
    instClaimAny<FeeStructureRecord>(
      f.id,
      code,
      f.sourceId,
      f.locator,
      {
        programmeCode: f.programmeCode,
        uniformAcrossAllVariants: false,
        fundingVariant: f.fundingVariant,
        academicYear: f.academicYear,
        currency: "INR",
        period: "PER_YEAR",
        tuitionInr: f.tuitionInr,
        additionalInstitutionalFeesInr: f.additionalInstitutionalFeesInr,
        hostelFeeInr: f.hostelFeeInr,
        messExpenseInr: f.messExpenseInr,
        feeBasis: f.feeBasis,
        applicableSchemesNote: f.applicableSchemesNote,
      },
      f.limitations,
      "INSTITUTION",
      null,
      f.validUntil
    )
  );

  return {
    ...base,
    establishedYear,
    autonomyValidity,
    hostelInfo,
    accreditation,
    placementCohorts,
    feeStructures,
    knownLimitations: [...STANDARD_LIMITATIONS],
  };
}

const ALL_PROFILES_MAP = new Map<string, GovernedInstitutionalProfile>();
for (const [code, prof] of WAVE_1_INSTITUTIONAL_PROFILES.entries()) {
  ALL_PROFILES_MAP.set(code, prof);
}
for (const seed of WAVE_23_SEEDS) {
  ALL_PROFILES_MAP.set(seed.collegeCode, buildWave23Profile(seed));
}

export const ALL_100_INSTITUTIONAL_PROFILES: ReadonlyMap<string, GovernedInstitutionalProfile> = ALL_PROFILES_MAP;

export const ALL_100_SOURCE_GAP_REGISTRY: readonly SourceGapRecord[] = Object.freeze([
  ...WAVE_1_SOURCE_GAP_REGISTRY,
  ...WAVE_23_SOURCE_GAPS,
]);

export function getGovernedInstitutionalProfile(collegeCode: string): GovernedInstitutionalProfile | null {
  return ALL_100_INSTITUTIONAL_PROFILES.get(collegeCode) ?? null;
}

export function getSourceGapNotes(collegeCode: string): readonly SourceGapRecord[] {
  return ALL_100_SOURCE_GAP_REGISTRY.filter((g) => g.collegeCode === collegeCode);
}

export const COHORT_100_EXPECTED_COUNT = WAVE_3_CUMULATIVE_CODES.length;
