/**
 * M11-T04B-05 — Governed Wave 2 & Wave 3 Institutional Profiles (75 Colleges).
 *
 * Generated deterministically from audited official-domain acquisition results
 * (scripts/m11_t04b_acquire_cohort.py). Combines with WAVE_1_INSTITUTIONAL_PROFILES
 * to form the complete governed 100-college cohort (ALL_100_INSTITUTIONAL_PROFILES).
 *
 * STRICT AUTHORITY & LIFECYCLE POLICY:
 * - Only IR-E-* NIRF Engineering DCS PDFs (byte-level SHA-256 verified) populate
 *   placementCohorts (REGULATORY_SUBMITTED). Non-Engineering IDs (IR-O-*, IR-B-*)
 *   are excluded.
 * - Historical fee circulars (e.g., 5022 2019-20, 2718 2020-21) carry explicit
 *   validUntil expiry dates and are held as EXPIRED_NEEDS_REFRESH.
 * - Zero competitor portals, review aggregators, Wikipedia, or forums are used.
 */
import type { InstitutionalSourceEntry } from "./institutional-types.ts";

export interface CohortPlacementSeed {
  readonly reportingYear: string;
  readonly graduating: number;
  readonly placed: number;
  readonly medianInr: number;
  readonly higherStudy: number | null;
  readonly sourceNote: string;
  readonly limitations: readonly string[];
}

export interface CohortFeeSeed {
  readonly id: string;
  readonly sourceId: string;
  readonly locator: string;
  readonly programmeCode: string;
  readonly fundingVariant: "REGULAR" | "SELF_SUPPORTING";
  readonly academicYear: string;
  readonly tuitionInr: number | null;
  readonly additionalInstitutionalFeesInr: number | null;
  readonly hostelFeeInr: number | null;
  readonly messExpenseInr: number | null;
  readonly feeBasis: "GOVT_QUOTA_NON_ACCREDITED" | "GOVT_QUOTA_ACCREDITED" | "GOVERNMENT_OR_UNIVERSITY_ORDER" | "INSTITUTION_CIRCULAR" | "UNKNOWN";
  readonly applicableSchemesNote: string;
  readonly validUntil: string | null;
  readonly limitations: readonly string[];
}

export interface Wave23CollegeSeed {
  readonly collegeCode: string;
  readonly wave: 2 | 3;
  readonly officialUrl: string;
  readonly estYear?: number;
  readonly estUrl?: string;
  readonly naacGrade?: string;
  readonly naacUrl?: string;
  readonly hostelUrl?: string;
  readonly placementSourceId?: string;
  readonly placements?: readonly CohortPlacementSeed[];
  readonly fees?: readonly CohortFeeSeed[];
}

export interface CohortGapSeed {
  readonly collegeCode: string;
  readonly dimension: "placementCohorts" | "feeStructures";
  readonly gapCode: string;
  readonly note: string;
}

export const COHORT_100_EXTRA_SOURCES: readonly InstitutionalSourceEntry[] = Object.freeze([
  {
    sourceId: "SRC-W2-1137-OFFICIAL",
    sourceAuthority: "Annai Mira College of Engineering and Technology, Arappakkam Village, Arcot Road, Walaja Taluk, Vellore District-632517.",
    sourceTitle: "Annai Mira College of Engineering and Technology, Arappakkam Village, Arcot Road, Walaja Taluk, Vellore District-632517. Official Institutional Website",
    officialUrl: "https://www.amcet.in",
    authorityTier: "INSTITUTION_REPORTED",
    applicableYear: "2026-27",
    publicationDate: null,
    retrievedAt: "2026-12-23",
    contentSha256: "1780aa05046a2cefd84a2b525e9e592f6287b78d5c58ed736eba23b4ab2a50a1",
    refreshCadence: "ANNUAL",
    nextReviewDueAt: "2027-05-15",
    notes: "Official domain verified from TNEA 2026 booklet; metadata snapshot digest.",
  },
  {
    sourceId: "SRC-W2-1605-OFFICIAL",
    sourceAuthority: "Idhaya Engineering College for Women, Nainarpalayam Road,Chinna Salem, Villupuram District.-606201.",
    sourceTitle: "Idhaya Engineering College for Women, Nainarpalayam Road,Chinna Salem, Villupuram District.-606201. Official Institutional Website",
    officialUrl: "https://www.iecw.edu.in",
    authorityTier: "INSTITUTION_REPORTED",
    applicableYear: "2026-27",
    publicationDate: null,
    retrievedAt: "2026-12-23",
    contentSha256: "51bb8ca59b4ee455a0f1af6cbff4e884eb8dc8b607f015389bef639d1d04677e",
    refreshCadence: "ANNUAL",
    nextReviewDueAt: "2027-05-15",
    notes: "Official domain verified from TNEA 2026 booklet; metadata snapshot digest.",
  },
  {
    sourceId: "SRC-W2-2343-OFFICIAL",
    sourceAuthority: "Indian Institute of Handloom Technology",
    sourceTitle: "Indian Institute of Handloom Technology Official Institutional Website",
    officialUrl: "https://www.iihtsalem.edu.in",
    authorityTier: "INSTITUTION_REPORTED",
    applicableYear: "2026-27",
    publicationDate: null,
    retrievedAt: "2026-12-23",
    contentSha256: "6f4a07c723b77619021466333e29ac53a0c882c2aec905c796fcde358fde54ec",
    refreshCadence: "ANNUAL",
    nextReviewDueAt: "2027-05-15",
    notes: "Official domain verified from TNEA 2026 booklet; metadata snapshot digest.",
  },
  {
    sourceId: "SRC-W2-2607-OFFICIAL",
    sourceAuthority: "K.S. Rangasamy College of Technology, Tiruchengode, Namakkal",
    sourceTitle: "K.S. Rangasamy College of Technology, Tiruchengode, Namakkal Official Institutional Website",
    officialUrl: "https://ksrct.ac.in/",
    authorityTier: "INSTITUTION_REPORTED",
    applicableYear: "2026-27",
    publicationDate: null,
    retrievedAt: "2026-12-23",
    contentSha256: "f2bfdb5c9fa176a31dfdb9f11acb1b5e39baf4991a4874c5a28322f2d6433bdf",
    refreshCadence: "ANNUAL",
    nextReviewDueAt: "2027-05-15",
    notes: "Official domain verified from TNEA 2026 booklet; metadata snapshot digest.",
  },
  {
    sourceId: "SRC-W2-2656-OFFICIAL",
    sourceAuthority: "Kangeyam Institute of Technology (Autonomous)",
    sourceTitle: "Kangeyam Institute of Technology (Autonomous) Official Institutional Website",
    officialUrl: "https://www.kitech.edu.in",
    authorityTier: "INSTITUTION_REPORTED",
    applicableYear: "2026-27",
    publicationDate: null,
    retrievedAt: "2026-12-23",
    contentSha256: "2222386dc1fd35a609b56a9c1dda790f3544c7edeca7b5479d73fa2bc2cb32b9",
    refreshCadence: "ANNUAL",
    nextReviewDueAt: "2027-05-15",
    notes: "Official domain verified from TNEA 2026 booklet; metadata snapshot digest.",
  },
  {
    sourceId: "SRC-W2-2656-NIRF",
    sourceAuthority: "Ministry of Education / NIRF DCS (Self-Submitted by Kangeyam Institute of Technology (Autonomous))",
    sourceTitle: "Kangeyam Institute of Technology (Autonomous) Engineering NIRF DCS (IR-E-C-37104, latest 2024-25)",
    officialUrl: "https://docs.kitech.edu.in/Downloads/nirf/KIT ENGG NIRF 2026.pdf",
    authorityTier: "REGULATORY_SUBMITTED",
    applicableYear: "2024-25",
    publicationDate: null,
    retrievedAt: "2026-12-23",
    contentSha256: "2e7a652272c6d9d6b2598363a469b9246c7a17c33c534ac672a06648b959bde2",
    refreshCadence: "ANNUAL",
    nextReviewDueAt: "2027-05-15",
    notes: "Primary official PDF (7p, %PDF verified, SHA-256 of raw PDF bytes).",
  },
  {
    sourceId: "SRC-W2-2705-OFFICIAL",
    sourceAuthority: "CSI College of Engineering (Autonomous)",
    sourceTitle: "CSI College of Engineering (Autonomous) Official Institutional Website",
    officialUrl: "https://www.csice.edu.in",
    authorityTier: "INSTITUTION_REPORTED",
    applicableYear: "2026-27",
    publicationDate: null,
    retrievedAt: "2026-12-23",
    contentSha256: "756a78f7c7fc0303aa5fd36cbb8229935f40ac64a85f328d993b35f472fbff96",
    refreshCadence: "ANNUAL",
    nextReviewDueAt: "2027-05-15",
    notes: "Official domain verified from TNEA 2026 booklet; metadata snapshot digest.",
  },
  {
    sourceId: "SRC-W2-2705-NIRF",
    sourceAuthority: "Ministry of Education / NIRF DCS (Self-Submitted by CSI College of Engineering (Autonomous))",
    sourceTitle: "CSI College of Engineering (Autonomous) Engineering NIRF DCS (IR-E-C-37016, latest 2023-24)",
    officialUrl: "https://csice.edu.in/wp-content/uploads/2025/02/NIRF_CSI-College-of-Engineering20250121.pdf",
    authorityTier: "REGULATORY_SUBMITTED",
    applicableYear: "2023-24",
    publicationDate: null,
    retrievedAt: "2026-12-23",
    contentSha256: "420400dfcdd5ce36db8769624c518d7ba2c624a0083e8efca85a5d0872418372",
    refreshCadence: "ANNUAL",
    nextReviewDueAt: "2027-05-15",
    notes: "Primary official PDF (6p, %PDF verified, SHA-256 of raw PDF bytes).",
  },
  {
    sourceId: "SRC-W2-3016-OFFICIAL",
    sourceAuthority: "University College of Engineering, Ariyalur",
    sourceTitle: "University College of Engineering, Ariyalur Official Institutional Website",
    officialUrl: "https://www.auucea.edu.in",
    authorityTier: "INSTITUTION_REPORTED",
    applicableYear: "2026-27",
    publicationDate: null,
    retrievedAt: "2026-12-23",
    contentSha256: "094df63048a2aa7352016de129d512b3fe23c25bacb205751708cd62340df785",
    refreshCadence: "ANNUAL",
    nextReviewDueAt: "2027-05-15",
    notes: "Official domain verified from TNEA 2026 booklet; metadata snapshot digest.",
  },
  {
    sourceId: "SRC-W2-3018-OFFICIAL",
    sourceAuthority: "University College of Engineering, Thirukkuvalai",
    sourceTitle: "University College of Engineering, Thirukkuvalai Official Institutional Website",
    officialUrl: "https://www.aucetk.edu.in",
    authorityTier: "INSTITUTION_REPORTED",
    applicableYear: "2026-27",
    publicationDate: null,
    retrievedAt: "2026-12-23",
    contentSha256: "58b7e7f7a39e51f05a3b67fd0d28f3ddac954c109cb12f7d19b039592534b5a9",
    refreshCadence: "ANNUAL",
    nextReviewDueAt: "2027-05-15",
    notes: "Official domain verified from TNEA 2026 booklet; metadata snapshot digest.",
  },
  {
    sourceId: "SRC-W2-3803-OFFICIAL",
    sourceAuthority: "Anjalai Ammal Mahalingam Engineering College",
    sourceTitle: "Anjalai Ammal Mahalingam Engineering College Official Institutional Website",
    officialUrl: "https://www.aamec.edu.in",
    authorityTier: "INSTITUTION_REPORTED",
    applicableYear: "2026-27",
    publicationDate: null,
    retrievedAt: "2026-12-23",
    contentSha256: "1928a9934370d7c5b2e2001460ea9d2d2b4e9e7d6d43b7a372b114adc16078e6",
    refreshCadence: "ANNUAL",
    nextReviewDueAt: "2027-05-15",
    notes: "Official domain verified from TNEA 2026 booklet; metadata snapshot digest.",
  },
  {
    sourceId: "SRC-W2-3803-NIRF",
    sourceAuthority: "Ministry of Education / NIRF DCS (Self-Submitted by Anjalai Ammal Mahalingam Engineering College)",
    sourceTitle: "Anjalai Ammal Mahalingam Engineering College Engineering NIRF DCS (IR-E-C-25004, latest 2024-25)",
    officialUrl: "https://a.storyblok.com/f/286279/x/baa449ff5b/nirf-2025.pdf",
    authorityTier: "REGULATORY_SUBMITTED",
    applicableYear: "2024-25",
    publicationDate: null,
    retrievedAt: "2026-12-23",
    contentSha256: "8f2cc7c2fa2cf65964adcdeebd6430f48568afd860a51ca2a581f47e54627ca0",
    refreshCadence: "ANNUAL",
    nextReviewDueAt: "2027-05-15",
    notes: "Primary official PDF (7p, %PDF verified, SHA-256 of raw PDF bytes).",
  },
  {
    sourceId: "SRC-W2-3805-OFFICIAL",
    sourceAuthority: "Dhanalakshmi Srinivasan Engineering College (Autonomous)",
    sourceTitle: "Dhanalakshmi Srinivasan Engineering College (Autonomous) Official Institutional Website",
    officialUrl: "https://www.dsengg.ac.in",
    authorityTier: "INSTITUTION_REPORTED",
    applicableYear: "2026-27",
    publicationDate: null,
    retrievedAt: "2026-12-23",
    contentSha256: "049ca2cf8a231528a23c1896965cc64a22567924cf2769c8d56bbd4d39c4f262",
    refreshCadence: "ANNUAL",
    nextReviewDueAt: "2027-05-15",
    notes: "Official domain verified from TNEA 2026 booklet; metadata snapshot digest.",
  },
  {
    sourceId: "SRC-W2-3805-NIRF",
    sourceAuthority: "Ministry of Education / NIRF DCS (Self-Submitted by Dhanalakshmi Srinivasan Engineering College (Autonomous))",
    sourceTitle: "Dhanalakshmi Srinivasan Engineering College (Autonomous) Engineering NIRF DCS (IR-E-C-24984, latest 2024-25)",
    officialUrl: "https://dsengg.ac.in/uploads/nrif/nirf_DSEC_Engineering_NIRF_2026.pdf",
    authorityTier: "REGULATORY_SUBMITTED",
    applicableYear: "2024-25",
    publicationDate: null,
    retrievedAt: "2026-12-23",
    contentSha256: "a908c360a29323fed789049ac2f1c4ccdb2afd3fba5185a50600bdfcacc4fd1f",
    refreshCadence: "ANNUAL",
    nextReviewDueAt: "2027-05-15",
    notes: "Primary official PDF (14p, %PDF verified, SHA-256 of raw PDF bytes).",
  },
  {
    sourceId: "SRC-W2-3908-OFFICIAL",
    sourceAuthority: "Mount Zion College of Engineering and Technology (Autonomous), Pilivalam",
    sourceTitle: "Mount Zion College of Engineering and Technology (Autonomous), Pilivalam Official Institutional Website",
    officialUrl: "https://www.mzcet.in",
    authorityTier: "INSTITUTION_REPORTED",
    applicableYear: "2026-27",
    publicationDate: null,
    retrievedAt: "2026-12-23",
    contentSha256: "2ff917f8c47056d3e280d524374e5ca118a1d958cfc951bd8b483cde3109cad8",
    refreshCadence: "ANNUAL",
    nextReviewDueAt: "2027-05-15",
    notes: "Official domain verified from TNEA 2026 booklet; metadata snapshot digest.",
  },
  {
    sourceId: "SRC-W2-3908-NIRF",
    sourceAuthority: "Ministry of Education / NIRF DCS (Self-Submitted by Mount Zion College of Engineering and Technology (Autonomous), Pilivalam)",
    sourceTitle: "Mount Zion College of Engineering and Technology (Autonomous), Pilivalam Engineering NIRF DCS (IR-E-C-25024, latest 2024-25)",
    officialUrl: "https://www.mzcet.in/assets/nirf.pdf",
    authorityTier: "REGULATORY_SUBMITTED",
    applicableYear: "2024-25",
    publicationDate: null,
    retrievedAt: "2026-12-23",
    contentSha256: "4d412112cc28a025b9d09af225787923f7152f9b85116645781c42262a078015",
    refreshCadence: "ANNUAL",
    nextReviewDueAt: "2027-05-15",
    notes: "Primary official PDF (6p, %PDF verified, SHA-256 of raw PDF bytes).",
  },
  {
    sourceId: "SRC-W2-4960-OFFICIAL",
    sourceAuthority: "Mepco Schlenk Engineering College, Sivakasi, Virudhunagar",
    sourceTitle: "Mepco Schlenk Engineering College, Sivakasi, Virudhunagar Official Institutional Website",
    officialUrl: "https://www.mepcoeng.ac.in",
    authorityTier: "INSTITUTION_REPORTED",
    applicableYear: "2026-27",
    publicationDate: null,
    retrievedAt: "2026-12-23",
    contentSha256: "ae4475b2c52303a4d8e9c5427fe616a3aa1764dab5f80c857e430cfe7ad9efd8",
    refreshCadence: "ANNUAL",
    nextReviewDueAt: "2027-05-15",
    notes: "Official domain verified from TNEA 2026 booklet; metadata snapshot digest.",
  },
  {
    sourceId: "SRC-W2-4960-NIRF",
    sourceAuthority: "Ministry of Education / NIRF DCS (Self-Submitted by Mepco Schlenk Engineering College, Sivakasi, Virudhunagar)",
    sourceTitle: "Mepco Schlenk Engineering College, Sivakasi, Virudhunagar Engineering NIRF DCS (IR-E-C-27058, latest 2024-25)",
    officialUrl: "https://www.mepcoeng.ac.in/docs/footerlink/nirf/2026/NIRF-2026-ENGG.pdf",
    authorityTier: "REGULATORY_SUBMITTED",
    applicableYear: "2024-25",
    publicationDate: null,
    retrievedAt: "2026-12-23",
    contentSha256: "dc2694b63e542b83abbb60e9abbd8cfcd290cef4a8378b5298c0af14fa13fa0c",
    refreshCadence: "ANNUAL",
    nextReviewDueAt: "2027-05-15",
    notes: "Primary official PDF (15p, %PDF verified, SHA-256 of raw PDF bytes).",
  },
  {
    sourceId: "SRC-5022-FEE-2019",
    sourceAuthority: "University College of Engineering, Dindigul",
    sourceTitle: "UCE Dindigul Fee Structure 2019-20 (Historical)",
    officialUrl: "http://auucedgl.ac.in/wp-content/uploads/2021/10/UCE-DGL-COLLGE-SEMESTER-FEE-STRUCTURE-1.pdf",
    authorityTier: "INSTITUTION_REPORTED",
    applicableYear: "2019-20",
    publicationDate: null,
    retrievedAt: "2026-12-23",
    contentSha256: "7d885a34262a29670c7494a67615242f72113f37fbd6d373167a2ee387161d3f",
    refreshCadence: "ANNUAL",
    nextReviewDueAt: "2027-05-15",
    notes: "Historical 2019-20 official PDF; held as EXPIRED_NEEDS_REFRESH.",
  },
  {
    sourceId: "SRC-W2-5022-OFFICIAL",
    sourceAuthority: "University College of Engineering, Dindigul",
    sourceTitle: "University College of Engineering, Dindigul Official Institutional Website",
    officialUrl: "https://auucedgl.ac.in/",
    authorityTier: "INSTITUTION_REPORTED",
    applicableYear: "2026-27",
    publicationDate: null,
    retrievedAt: "2026-12-23",
    contentSha256: "211b3eb6018ade051ae741c5692d27bef9dd6df3c2cb38bf2f5b1de67477db24",
    refreshCadence: "ANNUAL",
    nextReviewDueAt: "2027-05-15",
    notes: "Official domain verified from TNEA 2026 booklet; metadata snapshot digest.",
  },
  {
    sourceId: "SRC-W3-1014-OFFICIAL",
    sourceAuthority: "University College of Engineering, Tindivanam",
    sourceTitle: "University College of Engineering, Tindivanam Official Institutional Website",
    officialUrl: "https://www.aucet.in",
    authorityTier: "INSTITUTION_REPORTED",
    applicableYear: "2026-27",
    publicationDate: null,
    retrievedAt: "2026-12-23",
    contentSha256: "f9534be9d1036d855ec2468aa97de5b76232062af3676ea33b46003a546d1cd2",
    refreshCadence: "ANNUAL",
    nextReviewDueAt: "2027-05-15",
    notes: "Official domain verified from TNEA 2026 booklet; metadata snapshot digest.",
  },
  {
    sourceId: "SRC-W3-1118-NIRF",
    sourceAuthority: "Ministry of Education / NIRF DCS (Self-Submitted by Vel Tech Multi Tech Dr. Rangarajan Dr. Sakunthala Engineering College (Autonomous), Avadi)",
    sourceTitle: "Vel Tech Multi Tech Dr. Rangarajan Dr. Sakunthala Engineering College (Autonomous), Avadi Engineering NIRF DCS (IR-E-C-16490, latest 2024-25)",
    officialUrl: "https://www.veltechmultitech.org/wp-content/uploads/2026/02/2026-NIRF-ENGINEERING.pdf",
    authorityTier: "REGULATORY_SUBMITTED",
    applicableYear: "2024-25",
    publicationDate: null,
    retrievedAt: "2026-12-23",
    contentSha256: "64f21dc8430fbba89abf0b77d2badaa26e1c1e9ad0e386d9d5251f8c7f6472c2",
    refreshCadence: "ANNUAL",
    nextReviewDueAt: "2027-05-15",
    notes: "Primary official PDF (10p, %PDF verified, SHA-256 of raw PDF bytes).",
  },
  {
    sourceId: "SRC-W3-1122-OFFICIAL",
    sourceAuthority: "Vel Tech High Tech Dr. Rangarajan Dr. Sakunthala Engineering College (Autonomous), Avadi",
    sourceTitle: "Vel Tech High Tech Dr. Rangarajan Dr. Sakunthala Engineering College (Autonomous), Avadi Official Institutional Website",
    officialUrl: "https://www.velhightech.com",
    authorityTier: "INSTITUTION_REPORTED",
    applicableYear: "2026-27",
    publicationDate: null,
    retrievedAt: "2026-12-23",
    contentSha256: "b3c0a30342cd3d6c8b5622e98e34832d150f9dde82f33de4f9f260fc1259e1c8",
    refreshCadence: "ANNUAL",
    nextReviewDueAt: "2027-05-15",
    notes: "Official domain verified from TNEA 2026 booklet; metadata snapshot digest.",
  },
  {
    sourceId: "SRC-W3-1128-OFFICIAL",
    sourceAuthority: "R.M.K. College of Engineering and Technology (Autonomous), Puduvoyal",
    sourceTitle: "R.M.K. College of Engineering and Technology (Autonomous), Puduvoyal Official Institutional Website",
    officialUrl: "https://www.rmkcet.ac.in",
    authorityTier: "INSTITUTION_REPORTED",
    applicableYear: "2026-27",
    publicationDate: null,
    retrievedAt: "2026-12-23",
    contentSha256: "7a2989fd5dbc2873649809b244c747853f3f89c8920a770a08f6538ff13ea2af",
    refreshCadence: "ANNUAL",
    nextReviewDueAt: "2027-05-15",
    notes: "Official domain verified from TNEA 2026 booklet; metadata snapshot digest.",
  },
  {
    sourceId: "SRC-W3-1128-NIRF",
    sourceAuthority: "Ministry of Education / NIRF DCS (Self-Submitted by R.M.K. College of Engineering and Technology (Autonomous), Puduvoyal)",
    sourceTitle: "R.M.K. College of Engineering and Technology (Autonomous), Puduvoyal Engineering NIRF DCS (IR-E-C-16497, latest 2024-25)",
    officialUrl: "https://www.rmkcet.ac.in/docs/NIRF_ENGINEERING.pdf",
    authorityTier: "REGULATORY_SUBMITTED",
    applicableYear: "2024-25",
    publicationDate: null,
    retrievedAt: "2026-12-23",
    contentSha256: "b4ad78e03a26dbe7e15a1cd545b2893578e0f85ba1ddf127eaf043e3fb43391a",
    refreshCadence: "ANNUAL",
    nextReviewDueAt: "2027-05-15",
    notes: "Primary official PDF (8p, %PDF verified, SHA-256 of raw PDF bytes).",
  },
  {
    sourceId: "SRC-W3-1210-OFFICIAL",
    sourceAuthority: "Panimalar Engineering College (Autonomous), Poonamallee",
    sourceTitle: "Panimalar Engineering College (Autonomous), Poonamallee Official Institutional Website",
    officialUrl: "https://www.panimalar.ac.in",
    authorityTier: "INSTITUTION_REPORTED",
    applicableYear: "2026-27",
    publicationDate: null,
    retrievedAt: "2026-12-23",
    contentSha256: "04f4a82a9e92802d8f4d3962ecfc0c44485c88b0b09712eb6c195adc33ee8739",
    refreshCadence: "ANNUAL",
    nextReviewDueAt: "2027-05-15",
    notes: "Official domain verified from TNEA 2026 booklet; metadata snapshot digest.",
  },
  {
    sourceId: "SRC-W3-1210-NIRF",
    sourceAuthority: "Ministry of Education / NIRF DCS (Self-Submitted by Panimalar Engineering College (Autonomous), Poonamallee)",
    sourceTitle: "Panimalar Engineering College (Autonomous), Poonamallee Engineering NIRF DCS (IR-E-C-16620, latest 2024-25)",
    officialUrl: "https://www.panimalar.ac.in/assets/pdf/academics/nirf/PEC-NIRF_2026-Engineering.pdf",
    authorityTier: "REGULATORY_SUBMITTED",
    applicableYear: "2024-25",
    publicationDate: null,
    retrievedAt: "2026-12-23",
    contentSha256: "442a1579fe948f280a75fc3e8e9ba4ff023723cae605c2cbb3e45d4662d878cc",
    refreshCadence: "ANNUAL",
    nextReviewDueAt: "2027-05-15",
    notes: "Primary official PDF (26p, %PDF verified, SHA-256 of raw PDF bytes).",
  },
  {
    sourceId: "SRC-W3-1216-OFFICIAL",
    sourceAuthority: "Saveetha Engineering College (Autonomous), Thandalam",
    sourceTitle: "Saveetha Engineering College (Autonomous), Thandalam Official Institutional Website",
    officialUrl: "https://www.saveetha.ac.in",
    authorityTier: "INSTITUTION_REPORTED",
    applicableYear: "2026-27",
    publicationDate: null,
    retrievedAt: "2026-12-23",
    contentSha256: "81ba0e475e368f222fcaa41f780c60ccf331225b89d0bd633def1c2328712991",
    refreshCadence: "ANNUAL",
    nextReviewDueAt: "2027-05-15",
    notes: "Official domain verified from TNEA 2026 booklet; metadata snapshot digest.",
  },
  {
    sourceId: "SRC-W3-1216-NIRF",
    sourceAuthority: "Ministry of Education / NIRF DCS (Self-Submitted by Saveetha Engineering College (Autonomous), Thandalam)",
    sourceTitle: "Saveetha Engineering College (Autonomous), Thandalam Engineering NIRF DCS (IR-E-C-16590, latest 2024-25)",
    officialUrl: "https://saveetha.ac.in/wp-content/uploads/2026/02/SAVEETHA-ENGINEERING-COLLEGE20260216-.pdf",
    authorityTier: "REGULATORY_SUBMITTED",
    applicableYear: "2024-25",
    publicationDate: null,
    retrievedAt: "2026-12-23",
    contentSha256: "ecd39b208319b6b2a24de8ba5df63f8940f01184dae0d421a4d28c4270160cfe",
    refreshCadence: "ANNUAL",
    nextReviewDueAt: "2027-05-15",
    notes: "Primary official PDF (16p, %PDF verified, SHA-256 of raw PDF bytes).",
  },
  {
    sourceId: "SRC-W3-1219-OFFICIAL",
    sourceAuthority: "Sri Venkateswara College of Engineering, Pennalur, Sriperumbudur",
    sourceTitle: "Sri Venkateswara College of Engineering, Pennalur, Sriperumbudur Official Institutional Website",
    officialUrl: "https://www.svce.ac.in",
    authorityTier: "INSTITUTION_REPORTED",
    applicableYear: "2026-27",
    publicationDate: null,
    retrievedAt: "2026-12-23",
    contentSha256: "fe14b6d8155d7f82dc1a71c5b82c9a15e6408add02102cdcef55bcc9565c153f",
    refreshCadence: "ANNUAL",
    nextReviewDueAt: "2027-05-15",
    notes: "Official domain verified from TNEA 2026 booklet; metadata snapshot digest.",
  },
  {
    sourceId: "SRC-W3-1219-NIRF",
    sourceAuthority: "Ministry of Education / NIRF DCS (Self-Submitted by Sri Venkateswara College of Engineering, Pennalur, Sriperumbudur)",
    sourceTitle: "Sri Venkateswara College of Engineering, Pennalur, Sriperumbudur Engineering NIRF DCS (IR-E-C-16572, latest 2024-25)",
    officialUrl: "https://www.svce.ac.in/wp-content/uploads/2026/04/NIRF-Engineering.pdf",
    authorityTier: "REGULATORY_SUBMITTED",
    applicableYear: "2024-25",
    publicationDate: null,
    retrievedAt: "2026-12-23",
    contentSha256: "c84dd824e038bb1faa4f794149aa9cd01c5f952f52d58629d2b2d39a4c14f3bf",
    refreshCadence: "ANNUAL",
    nextReviewDueAt: "2027-05-15",
    notes: "Primary official PDF (16p, %PDF verified, SHA-256 of raw PDF bytes).",
  },
  {
    sourceId: "SRC-W3-1306-OFFICIAL",
    sourceAuthority: "Jeppiaar Engineering College (Autonomous)",
    sourceTitle: "Jeppiaar Engineering College (Autonomous) Official Institutional Website",
    officialUrl: "https://www.jeppiaarcollege.org",
    authorityTier: "INSTITUTION_REPORTED",
    applicableYear: "2026-27",
    publicationDate: null,
    retrievedAt: "2026-12-23",
    contentSha256: "0cc109defcae45038458197b650362fb7493a2680a0f1d6604f16098b4afbfe9",
    refreshCadence: "ANNUAL",
    nextReviewDueAt: "2027-05-15",
    notes: "Official domain verified from TNEA 2026 booklet; metadata snapshot digest.",
  },
  {
    sourceId: "SRC-W3-1306-NIRF",
    sourceAuthority: "Ministry of Education / NIRF DCS (Self-Submitted by Jeppiaar Engineering College (Autonomous))",
    sourceTitle: "Jeppiaar Engineering College (Autonomous) Engineering NIRF DCS (IR-E-C-16539, latest 2024-25)",
    officialUrl: "https://jeppiaarcollege.org/jeppiaar/wp-content/uploads/2026/04/NIRF-ENGG.pdf",
    authorityTier: "REGULATORY_SUBMITTED",
    applicableYear: "2024-25",
    publicationDate: null,
    retrievedAt: "2026-12-23",
    contentSha256: "aacb86773d2caf4f30764fd0eb531696e3c659dcb41057060becbe1cd8eee209",
    refreshCadence: "ANNUAL",
    nextReviewDueAt: "2027-05-15",
    notes: "Primary official PDF (31p, %PDF verified, SHA-256 of raw PDF bytes).",
  },
  {
    sourceId: "SRC-W3-1307-NIRF",
    sourceAuthority: "Ministry of Education / NIRF DCS (Self-Submitted by Jerusalem College of Engineering (Autonomous), Pallikkaranai)",
    sourceTitle: "Jerusalem College of Engineering (Autonomous), Pallikkaranai Engineering NIRF DCS (IR-E-C-16525, latest 2023-24)",
    officialUrl: "https://jerusalemengg.ac.in/pdf/JCE-Engineering-NIRF2025.pdf",
    authorityTier: "REGULATORY_SUBMITTED",
    applicableYear: "2023-24",
    publicationDate: null,
    retrievedAt: "2026-12-23",
    contentSha256: "04ee221d10dd8400beef922093e6c24ecaad1c43cc70f1539823713395f7ae4d",
    refreshCadence: "ANNUAL",
    nextReviewDueAt: "2027-05-15",
    notes: "Primary official PDF (7p, %PDF verified, SHA-256 of raw PDF bytes).",
  },
  {
    sourceId: "SRC-W3-1309-NIRF",
    sourceAuthority: "Ministry of Education / NIRF DCS (Self-Submitted by Meenakshi Sundararajan Engineering College (Autonomous), Kodambakkam)",
    sourceTitle: "Meenakshi Sundararajan Engineering College (Autonomous), Kodambakkam Engineering NIRF DCS (IR-E-C-16480, latest 2024-25)",
    officialUrl: "https://www.msec.edu.in/Meenakshi Sundararajan Engineering College20260304-.pdf",
    authorityTier: "REGULATORY_SUBMITTED",
    applicableYear: "2024-25",
    publicationDate: null,
    retrievedAt: "2026-12-23",
    contentSha256: "9c9c396b0997184e10306e647c511d29a5e6fe9db9d5e2ec85171c2a44905ac9",
    refreshCadence: "ANNUAL",
    nextReviewDueAt: "2027-05-15",
    notes: "Primary official PDF (7p, %PDF verified, SHA-256 of raw PDF bytes).",
  },
  {
    sourceId: "SRC-W3-1311-OFFICIAL",
    sourceAuthority: "KCG College of Technology (Autonomous), Karapakkam",
    sourceTitle: "KCG College of Technology (Autonomous), Karapakkam Official Institutional Website",
    officialUrl: "https://www.kcgcollege.ac.in",
    authorityTier: "INSTITUTION_REPORTED",
    applicableYear: "2026-27",
    publicationDate: null,
    retrievedAt: "2026-12-23",
    contentSha256: "8cbee737f7a219f42a97cd1cf1956c0be5a7e7078ee8f28ca5635c75865b58f1",
    refreshCadence: "ANNUAL",
    nextReviewDueAt: "2027-05-15",
    notes: "Official domain verified from TNEA 2026 booklet; metadata snapshot digest.",
  },
  {
    sourceId: "SRC-W3-1311-NIRF",
    sourceAuthority: "Ministry of Education / NIRF DCS (Self-Submitted by KCG College of Technology (Autonomous), Karapakkam)",
    sourceTitle: "KCG College of Technology (Autonomous), Karapakkam Engineering NIRF DCS (IR-E-C-16611, latest 2024-25)",
    officialUrl: "https://kcgcollege.ac.in/pdf/NIRF-2026/NIRF-DCS-FULL-REPORT-ENGINEERING-2026.pdf",
    authorityTier: "REGULATORY_SUBMITTED",
    applicableYear: "2024-25",
    publicationDate: null,
    retrievedAt: "2026-12-23",
    contentSha256: "20649c96d411c32ee1cf77b9973aa7b6b7636d6d0a7887504cb521688e4cb500",
    refreshCadence: "ANNUAL",
    nextReviewDueAt: "2027-05-15",
    notes: "Primary official PDF (10p, %PDF verified, SHA-256 of raw PDF bytes).",
  },
  {
    sourceId: "SRC-W3-1317-NIRF",
    sourceAuthority: "Ministry of Education / NIRF DCS (Self-Submitted by St. Joseph's College of Engineering, OMR, Chennai)",
    sourceTitle: "St. Joseph's College of Engineering, OMR, Chennai Engineering NIRF DCS (IR-E-C-16537, latest 2024-25)",
    officialUrl: "https://www.stjosephs.ac.in/NIRF/NIRF2026/NIRF2026.pdf",
    authorityTier: "REGULATORY_SUBMITTED",
    applicableYear: "2024-25",
    publicationDate: null,
    retrievedAt: "2026-12-23",
    contentSha256: "a835cd9edb1f6c29835a96022b6ab6ca3ca3ead2684c9e184eaffd29f521d9b7",
    refreshCadence: "ANNUAL",
    nextReviewDueAt: "2027-05-15",
    notes: "Primary official PDF (14p, %PDF verified, SHA-256 of raw PDF bytes).",
  },
  {
    sourceId: "SRC-W3-1419-OFFICIAL",
    sourceAuthority: "Sri Sai Ram Engineering College, West Tambaram, Chennai",
    sourceTitle: "Sri Sai Ram Engineering College, West Tambaram, Chennai Official Institutional Website",
    officialUrl: "https://www.sairam.edu.in",
    authorityTier: "INSTITUTION_REPORTED",
    applicableYear: "2026-27",
    publicationDate: null,
    retrievedAt: "2026-12-23",
    contentSha256: "2cb6c1d9c9887b013b88ee2769f1f68de15cc7cc1b3be83ed46a399b7b6c58ba",
    refreshCadence: "ANNUAL",
    nextReviewDueAt: "2027-05-15",
    notes: "Official domain verified from TNEA 2026 booklet; metadata snapshot digest.",
  },
  {
    sourceId: "SRC-W3-1419-NIRF",
    sourceAuthority: "Ministry of Education / NIRF DCS (Self-Submitted by Sri Sai Ram Engineering College, West Tambaram, Chennai)",
    sourceTitle: "Sri Sai Ram Engineering College, West Tambaram, Chennai Engineering NIRF DCS (IR-E-C-16547, latest 2024-25)",
    officialUrl: "https://sairam.edu.in/wp-content/uploads/2026/04/NIRF-ENGINEERING-2026.pdf",
    authorityTier: "REGULATORY_SUBMITTED",
    applicableYear: "2024-25",
    publicationDate: null,
    retrievedAt: "2026-12-23",
    contentSha256: "0a8a937702e86c7f18b6b624256ad24fd6592955c283f6da97c524351ece2f3e",
    refreshCadence: "ANNUAL",
    nextReviewDueAt: "2027-05-15",
    notes: "Primary official PDF (20p, %PDF verified, SHA-256 of raw PDF bytes).",
  },
  {
    sourceId: "SRC-W3-1422-OFFICIAL",
    sourceAuthority: "SRM Valliammai Engineering College, Kattankulathur",
    sourceTitle: "SRM Valliammai Engineering College, Kattankulathur Official Institutional Website",
    officialUrl: "https://www.srmvalliammai.ac.in",
    authorityTier: "INSTITUTION_REPORTED",
    applicableYear: "2026-27",
    publicationDate: null,
    retrievedAt: "2026-12-23",
    contentSha256: "d034cf5a9513d1d88fc9a62567f005e635ab0a252080996d7e72a22531dada26",
    refreshCadence: "ANNUAL",
    nextReviewDueAt: "2027-05-15",
    notes: "Official domain verified from TNEA 2026 booklet; metadata snapshot digest.",
  },
  {
    sourceId: "SRC-W3-2329-OFFICIAL",
    sourceAuthority: "Rathinam Technical Campus (Autonomous)",
    sourceTitle: "Rathinam Technical Campus (Autonomous) Official Institutional Website",
    officialUrl: "https://www.rathinamtechnicalcampus.com/",
    authorityTier: "INSTITUTION_REPORTED",
    applicableYear: "2026-27",
    publicationDate: null,
    retrievedAt: "2026-12-23",
    contentSha256: "4569587a53684474bbb8507fc2e3e600a6bc024281dac9b096d99606d1292c74",
    refreshCadence: "ANNUAL",
    nextReviewDueAt: "2027-05-15",
    notes: "Official domain verified from TNEA 2026 booklet; metadata snapshot digest.",
  },
  {
    sourceId: "SRC-W3-2618-OFFICIAL",
    sourceAuthority: "Sona College of Technology, Suramangalam, Salem",
    sourceTitle: "Sona College of Technology, Suramangalam, Salem Official Institutional Website",
    officialUrl: "https://www.sonatech.ac.in",
    authorityTier: "INSTITUTION_REPORTED",
    applicableYear: "2026-27",
    publicationDate: null,
    retrievedAt: "2026-12-23",
    contentSha256: "0df0740b42f035b8f7298764ed101d422625c0bca0c1be27bde77e9a229272a1",
    refreshCadence: "ANNUAL",
    nextReviewDueAt: "2027-05-15",
    notes: "Official domain verified from TNEA 2026 booklet; metadata snapshot digest.",
  },
  {
    sourceId: "SRC-W3-2702-OFFICIAL",
    sourceAuthority: "Bannari Amman Institute of Technology, Sathyamangalam, Erode",
    sourceTitle: "Bannari Amman Institute of Technology, Sathyamangalam, Erode Official Institutional Website",
    officialUrl: "https://bitsathy.ac.in",
    authorityTier: "INSTITUTION_REPORTED",
    applicableYear: "2026-27",
    publicationDate: null,
    retrievedAt: "2026-12-23",
    contentSha256: "7fc52be0ce655b0065b7358449534f356d640d665815de2bc62b37ded85e85cb",
    refreshCadence: "ANNUAL",
    nextReviewDueAt: "2027-05-15",
    notes: "Official domain verified from TNEA 2026 booklet; metadata snapshot digest.",
  },
  {
    sourceId: "SRC-2718-FEE-2020",
    sourceAuthority: "TN Committee on Fixation of Fee in Respect of Self-Financing Professional Colleges",
    sourceTitle: "SKCET Hosted Signed Fee Order (2017-20 Baseline)",
    officialUrl: "https://skcet.ac.in/pdf/Fees/SO_Signed_Copy_20-21_Fee_Engg.PDF",
    authorityTier: "GOVT_VERIFIED",
    applicableYear: "2020-21",
    publicationDate: null,
    retrievedAt: "2026-12-23",
    contentSha256: "e842b72119e76fb0467562beac5c210f2ec45bf39e5b7af40548ea48b64e4d70",
    refreshCadence: "ANNUAL",
    nextReviewDueAt: "2027-05-15",
    notes: "Historical statewide fee-fixation order hosted on skcet.ac.in; held as EXPIRED_NEEDS_REFRESH.",
  },
  {
    sourceId: "SRC-W3-2718-OFFICIAL",
    sourceAuthority: "Sri Krishna College of Engineering and Technology, Kuniamuthur, Coimbatore",
    sourceTitle: "Sri Krishna College of Engineering and Technology, Kuniamuthur, Coimbatore Official Institutional Website",
    officialUrl: "https://www.skcet.ac.in",
    authorityTier: "INSTITUTION_REPORTED",
    applicableYear: "2026-27",
    publicationDate: null,
    retrievedAt: "2026-12-23",
    contentSha256: "c2900596ce5b78ceb125025cf0e724ab85d7282e04739b1f2a6d58786a3c2811",
    refreshCadence: "ANNUAL",
    nextReviewDueAt: "2027-05-15",
    notes: "Official domain verified from TNEA 2026 booklet; metadata snapshot digest.",
  },
  {
    sourceId: "SRC-W3-2725-OFFICIAL",
    sourceAuthority: "Sri Ramakrishna Institute of Technology (Autonomous), Pachapalayam",
    sourceTitle: "Sri Ramakrishna Institute of Technology (Autonomous), Pachapalayam Official Institutional Website",
    officialUrl: "https://www.sritcbe.ac.in",
    authorityTier: "INSTITUTION_REPORTED",
    applicableYear: "2026-27",
    publicationDate: null,
    retrievedAt: "2026-12-23",
    contentSha256: "eb00b53a6310818acbb7b409ee21c81c859d99040fd6dd2053180577e40e7300",
    refreshCadence: "ANNUAL",
    nextReviewDueAt: "2027-05-15",
    notes: "Official domain verified from TNEA 2026 booklet; metadata snapshot digest.",
  },
  {
    sourceId: "SRC-W3-2725-NIRF",
    sourceAuthority: "Ministry of Education / NIRF DCS (Self-Submitted by Sri Ramakrishna Institute of Technology (Autonomous), Pachapalayam)",
    sourceTitle: "Sri Ramakrishna Institute of Technology (Autonomous), Pachapalayam Engineering NIRF DCS (IR-E-C-37032, latest 2023-24)",
    officialUrl: "https://cdn.prod.website-files.com/69ba31e796b16c01f4b12199/69fc5c21bf1db4b52b8e53bf_Engineering%20Ranking%20(2025)%20.pdf",
    authorityTier: "REGULATORY_SUBMITTED",
    applicableYear: "2023-24",
    publicationDate: null,
    retrievedAt: "2026-12-23",
    contentSha256: "f7022795e8335e48fe2b15c7d8fe722284e20ac9281433c3d37e7d65ccba4378",
    refreshCadence: "ANNUAL",
    nextReviewDueAt: "2027-05-15",
    notes: "Primary official PDF (6p, %PDF verified, SHA-256 of raw PDF bytes).",
  },
  {
    sourceId: "SRC-W3-2729-OFFICIAL",
    sourceAuthority: "Nehru Institute of Engineering and Technology (Autonomous), Nehru Gardens, Thirumalayampalayam (Post), Coimbatore-641105.",
    sourceTitle: "Nehru Institute of Engineering and Technology (Autonomous), Nehru Gardens, Thirumalayampalayam (Post), Coimbatore-641105. Official Institutional Website",
    officialUrl: "https://www.nehrucolleges.org",
    authorityTier: "INSTITUTION_REPORTED",
    applicableYear: "2026-27",
    publicationDate: null,
    retrievedAt: "2026-12-23",
    contentSha256: "390b6801ca54607e30c6d5bd2d9a61211ccb306f0c3cc59f4e15ef7531197bae",
    refreshCadence: "ANNUAL",
    nextReviewDueAt: "2027-05-15",
    notes: "Official domain verified from TNEA 2026 booklet; metadata snapshot digest.",
  },
  {
    sourceId: "SRC-W3-2729-NIRF",
    sourceAuthority: "Ministry of Education / NIRF DCS (Self-Submitted by Nehru Institute of Engineering and Technology (Autonomous), Nehru Gardens, Thirumalayampalayam (Post), Coimbatore-641105.)",
    sourceTitle: "Nehru Institute of Engineering and Technology (Autonomous), Nehru Gardens, Thirumalayampalayam (Post), Coimbatore-641105. Engineering NIRF DCS (IR-E-C-37025, latest 2024-25)",
    officialUrl: "https://www.nehrucolleges.org/docs/nirf/2026/NIET-26-NIRF-ENGINEERING.pdf",
    authorityTier: "REGULATORY_SUBMITTED",
    applicableYear: "2024-25",
    publicationDate: null,
    retrievedAt: "2026-12-23",
    contentSha256: "a9cd0ff8a333379ad6e04577c552257978fe566172abb9d15bf215840b1c1270",
    refreshCadence: "ANNUAL",
    nextReviewDueAt: "2027-05-15",
    notes: "Primary official PDF (8p, %PDF verified, SHA-256 of raw PDF bytes).",
  },
  {
    sourceId: "SRC-W3-2736-NIRF",
    sourceAuthority: "Ministry of Education / NIRF DCS (Self-Submitted by Dr. N.G.P. Institute of Technology (Autonomous), Kalapatti)",
    sourceTitle: "Dr. N.G.P. Institute of Technology (Autonomous), Kalapatti Engineering NIRF DCS (IR-E-C-36929, latest 2024-25)",
    officialUrl: "https://www.drngpit.ac.in/pdfs/nirf/nirf-engineering-2026-full-report.pdf",
    authorityTier: "REGULATORY_SUBMITTED",
    applicableYear: "2024-25",
    publicationDate: null,
    retrievedAt: "2026-12-23",
    contentSha256: "424b1500d01eda7478356514d6ca512488b0ad25e32b4d8c6f0530666badac1f",
    refreshCadence: "ANNUAL",
    nextReviewDueAt: "2027-05-15",
    notes: "Primary official PDF (9p, %PDF verified, SHA-256 of raw PDF bytes).",
  },
  {
    sourceId: "SRC-W3-2750-OFFICIAL",
    sourceAuthority: "KIT - Kalaignarkarunanidhi Institute of Technology (Autonomous), Kannampalayam",
    sourceTitle: "KIT - Kalaignarkarunanidhi Institute of Technology (Autonomous), Kannampalayam Official Institutional Website",
    officialUrl: "https://www.kitcbe.com",
    authorityTier: "INSTITUTION_REPORTED",
    applicableYear: "2026-27",
    publicationDate: null,
    retrievedAt: "2026-12-23",
    contentSha256: "21ca39080c0a589b0975862624f6a5733956e0993152cd7774084034bac4f7e0",
    refreshCadence: "ANNUAL",
    nextReviewDueAt: "2027-05-15",
    notes: "Official domain verified from TNEA 2026 booklet; metadata snapshot digest.",
  },
  {
    sourceId: "SRC-W3-2750-NIRF",
    sourceAuthority: "Ministry of Education / NIRF DCS (Self-Submitted by KIT - Kalaignarkarunanidhi Institute of Technology (Autonomous), Kannampalayam)",
    sourceTitle: "KIT - Kalaignarkarunanidhi Institute of Technology (Autonomous), Kannampalayam Engineering NIRF DCS (IR-E-C-37070, latest 2024-25)",
    officialUrl: "https://www.kitcbe.com/assets/img/NIRF_2026_Engineering.pdf",
    authorityTier: "REGULATORY_SUBMITTED",
    applicableYear: "2024-25",
    publicationDate: null,
    retrievedAt: "2026-12-23",
    contentSha256: "682cf58bf190194c50d7fc7c0a1aebc90838c0c1a11afa15bd55a8bef206ff80",
    refreshCadence: "ANNUAL",
    nextReviewDueAt: "2027-05-15",
    notes: "Primary official PDF (11p, %PDF verified, SHA-256 of raw PDF bytes).",
  },
  {
    sourceId: "SRC-W3-2751-OFFICIAL",
    sourceAuthority: "KGISL Institute of Technology (Autonomous)",
    sourceTitle: "KGISL Institute of Technology (Autonomous) Official Institutional Website",
    officialUrl: "https://www.kgkite.ac.in",
    authorityTier: "INSTITUTION_REPORTED",
    applicableYear: "2026-27",
    publicationDate: null,
    retrievedAt: "2026-12-23",
    contentSha256: "c7a07a263cdb838f8fb8422e382d0d9c610dfb9dc001cd988f1e364852c53f07",
    refreshCadence: "ANNUAL",
    nextReviewDueAt: "2027-05-15",
    notes: "Official domain verified from TNEA 2026 booklet; metadata snapshot digest.",
  },
  {
    sourceId: "SRC-W3-2751-NIRF",
    sourceAuthority: "Ministry of Education / NIRF DCS (Self-Submitted by KGISL Institute of Technology (Autonomous))",
    sourceTitle: "KGISL Institute of Technology (Autonomous) Engineering NIRF DCS (IR-E-C-36989, latest 2024-25)",
    officialUrl: "https://www.kgkite.ac.in/wp-content/uploads/2026/04/NIRF-2026-ENGINEERING.pdf",
    authorityTier: "REGULATORY_SUBMITTED",
    applicableYear: "2024-25",
    publicationDate: null,
    retrievedAt: "2026-12-23",
    contentSha256: "98b1610fcf37de94ea37a439e1b434745929e5bcdbd6545459807966e8c0f8cc",
    refreshCadence: "ANNUAL",
    nextReviewDueAt: "2027-05-15",
    notes: "Primary official PDF (8p, %PDF verified, SHA-256 of raw PDF bytes).",
  },
  {
    sourceId: "SRC-W3-3011-NIRF",
    sourceAuthority: "Ministry of Education / NIRF DCS (Self-Submitted by University College of Engineering, Tiruchirappalli (BIT Campus))",
    sourceTitle: "University College of Engineering, Tiruchirappalli (BIT Campus) Engineering NIRF DCS (IR-E-C-59033, latest 2024-25)",
    officialUrl: "https://aubit.edu.in/wp-content/uploads/2026/06/University-College-of-Engineering-BIT-Campus-Tiruchirappalli-Engg-2026.pdf",
    authorityTier: "REGULATORY_SUBMITTED",
    applicableYear: "2024-25",
    publicationDate: null,
    retrievedAt: "2026-12-23",
    contentSha256: "d5fa4a5be780c6b438189676c57aa4ef843729b6d90228f9163b6fa859aebd23",
    refreshCadence: "ANNUAL",
    nextReviewDueAt: "2027-05-15",
    notes: "Primary official PDF (10p, %PDF verified, SHA-256 of raw PDF bytes).",
  },
  {
    sourceId: "SRC-3019-HOSTEL-FEE",
    sourceAuthority: "University College of Engineering, Panruti",
    sourceTitle: "UCE Panruti Hostel Fee Structure PDF",
    officialUrl: "https://www.ucep.edu.in/uploads/hostel/hostel_Hostel_fees_1761915788.pdf",
    authorityTier: "INSTITUTION_REPORTED",
    applicableYear: "2025-26",
    publicationDate: null,
    retrievedAt: "2026-12-23",
    contentSha256: "818071ce409c654fe23f2dd7882e2abe75dd5901af3f7cc08b94cbb254578a7e",
    refreshCadence: "ANNUAL",
    nextReviewDueAt: "2027-05-15",
    notes: "Primary official hostel fee PDF (p. 1); tuition fee not listed in this document.",
  },
  {
    sourceId: "SRC-W3-3019-OFFICIAL",
    sourceAuthority: "University College of Engineering, Panruti",
    sourceTitle: "University College of Engineering, Panruti Official Institutional Website",
    officialUrl: "https://www.ucep.edu.in",
    authorityTier: "INSTITUTION_REPORTED",
    applicableYear: "2026-27",
    publicationDate: null,
    retrievedAt: "2026-12-23",
    contentSha256: "1c74d3ed7bf06bafe9414c22867b7c43af71abda26b108b374f7a197aed0bb62",
    refreshCadence: "ANNUAL",
    nextReviewDueAt: "2027-05-15",
    notes: "Official domain verified from TNEA 2026 booklet; metadata snapshot digest.",
  },
  {
    sourceId: "SRC-W3-3819-OFFICIAL",
    sourceAuthority: "Saranathan College of Engineering (Autonomous), Trichy",
    sourceTitle: "Saranathan College of Engineering (Autonomous), Trichy Official Institutional Website",
    officialUrl: "https://www.saranathan.ac.in/",
    authorityTier: "INSTITUTION_REPORTED",
    applicableYear: "2026-27",
    publicationDate: null,
    retrievedAt: "2026-12-23",
    contentSha256: "3594929d1d525f1a4444bb1af7f6cefeb9c48d283d6e3802f900ccf810492952",
    refreshCadence: "ANNUAL",
    nextReviewDueAt: "2027-05-15",
    notes: "Official domain verified from TNEA 2026 booklet; metadata snapshot digest.",
  },
  {
    sourceId: "SRC-W3-3819-NIRF",
    sourceAuthority: "Ministry of Education / NIRF DCS (Self-Submitted by Saranathan College of Engineering (Autonomous), Trichy)",
    sourceTitle: "Saranathan College of Engineering (Autonomous), Trichy Engineering NIRF DCS (IR-E-C-25006, latest 2023-24)",
    officialUrl: "http://saranathan.ac.in/nirf/2024-2025/Saranathan College of Engineering20250108 Engg.pdf",
    authorityTier: "REGULATORY_SUBMITTED",
    applicableYear: "2023-24",
    publicationDate: null,
    retrievedAt: "2026-12-23",
    contentSha256: "a464909a30019d9ce1a4639b3124c24ba41c290f0e8eb233830740a0cfe0942a",
    refreshCadence: "ANNUAL",
    nextReviewDueAt: "2027-05-15",
    notes: "Primary official PDF (10p, %PDF verified, SHA-256 of raw PDF bytes).",
  },
  {
    sourceId: "SRC-W3-3830-NIRF",
    sourceAuthority: "Ministry of Education / NIRF DCS (Self-Submitted by K. Ramakrishnan College of Engineering (Autonomous), Samayapuram)",
    sourceTitle: "K. Ramakrishnan College of Engineering (Autonomous), Samayapuram Engineering NIRF DCS (IR-E-C-24983, latest 2023-24)",
    officialUrl: "https://www.krce.ac.in/pdf/Engineering.pdf",
    authorityTier: "REGULATORY_SUBMITTED",
    applicableYear: "2023-24",
    publicationDate: null,
    retrievedAt: "2026-12-23",
    contentSha256: "e1918503a270c3cbdadaf4473720e7992d2acd1b5af275152f2a17c0e946f858",
    refreshCadence: "ANNUAL",
    nextReviewDueAt: "2027-05-15",
    notes: "Primary official PDF (10p, %PDF verified, SHA-256 of raw PDF bytes).",
  },
  {
    sourceId: "SRC-W3-4020-OFFICIAL",
    sourceAuthority: "Anna University Regional Campus, Tirunelveli",
    sourceTitle: "Anna University Regional Campus, Tirunelveli Official Institutional Website",
    officialUrl: "https://www.auttvl.ac.in",
    authorityTier: "INSTITUTION_REPORTED",
    applicableYear: "2026-27",
    publicationDate: null,
    retrievedAt: "2026-12-23",
    contentSha256: "6fcb47374d04fac4903b7d458f1b47077000c9b8a7dc6b424474f46e1a43f238",
    refreshCadence: "ANNUAL",
    nextReviewDueAt: "2027-05-15",
    notes: "Official domain verified from TNEA 2026 booklet; metadata snapshot digest.",
  },
  {
    sourceId: "SRC-W3-4955-OFFICIAL",
    sourceAuthority: "Francis Xavier Engineering College (Autonomous), Tirunelveli",
    sourceTitle: "Francis Xavier Engineering College (Autonomous), Tirunelveli Official Institutional Website",
    officialUrl: "https://www.francisxavier.ac.in",
    authorityTier: "INSTITUTION_REPORTED",
    applicableYear: "2026-27",
    publicationDate: null,
    retrievedAt: "2026-12-23",
    contentSha256: "fc84128362dcf3f1bb5a981dd5cf39fa787134371312e0f178597e49a9daa67b",
    refreshCadence: "ANNUAL",
    nextReviewDueAt: "2027-05-15",
    notes: "Official domain verified from TNEA 2026 booklet; metadata snapshot digest.",
  },
  {
    sourceId: "SRC-W3-4962-OFFICIAL",
    sourceAuthority: "National Engineering College (Autonomous), Kovilpatti",
    sourceTitle: "National Engineering College (Autonomous), Kovilpatti Official Institutional Website",
    officialUrl: "https://nec.edu.in/",
    authorityTier: "INSTITUTION_REPORTED",
    applicableYear: "2026-27",
    publicationDate: null,
    retrievedAt: "2026-12-23",
    contentSha256: "4e9f857da4976c07f0339b939794d49785f331e1b2948f2cc7cc82c6f4470774",
    refreshCadence: "ANNUAL",
    nextReviewDueAt: "2027-05-15",
    notes: "Official domain verified from TNEA 2026 booklet; metadata snapshot digest.",
  },
  {
    sourceId: "SRC-W3-4962-NIRF",
    sourceAuthority: "Ministry of Education / NIRF DCS (Self-Submitted by National Engineering College (Autonomous), Kovilpatti)",
    sourceTitle: "National Engineering College (Autonomous), Kovilpatti Engineering NIRF DCS (IR-E-C-27089, latest 2019-20)",
    officialUrl: "https://nec.edu.in/wp-content/uploads/2024/01/NIRF-ENGINEERING-2021.pdf",
    authorityTier: "REGULATORY_SUBMITTED",
    applicableYear: "2019-20",
    publicationDate: null,
    retrievedAt: "2026-12-23",
    contentSha256: "2a5d1b2e78d2f89431aefe26c0edd97832f0f583df447f72ffd460a55e81abba",
    refreshCadence: "ANNUAL",
    nextReviewDueAt: "2027-05-15",
    notes: "Primary official PDF (11p, %PDF verified, SHA-256 of raw PDF bytes).",
  },
  {
    sourceId: "SRC-W3-4967-OFFICIAL",
    sourceAuthority: "S. Veerasamy Chettiar College of Engineering and Technology",
    sourceTitle: "S. Veerasamy Chettiar College of Engineering and Technology Official Institutional Website",
    officialUrl: "https://www.svccollege.ac.in",
    authorityTier: "INSTITUTION_REPORTED",
    applicableYear: "2026-27",
    publicationDate: null,
    retrievedAt: "2026-12-23",
    contentSha256: "68fa19629681ee66206aa0e42ba0438579b076a451cc21901c22a1695e3aa0ae",
    refreshCadence: "ANNUAL",
    nextReviewDueAt: "2027-05-15",
    notes: "Official domain verified from TNEA 2026 booklet; metadata snapshot digest.",
  },
  {
    sourceId: "SRC-W3-4994-OFFICIAL",
    sourceAuthority: "J P College of Engineering",
    sourceTitle: "J P College of Engineering Official Institutional Website",
    officialUrl: "https://www.jpcoe.ac.in",
    authorityTier: "INSTITUTION_REPORTED",
    applicableYear: "2026-27",
    publicationDate: null,
    retrievedAt: "2026-12-23",
    contentSha256: "9c656128e156daf065c4591837f86e447a62aa7b53751580a6b23ec9e123981a",
    refreshCadence: "ANNUAL",
    nextReviewDueAt: "2027-05-15",
    notes: "Official domain verified from TNEA 2026 booklet; metadata snapshot digest.",
  },
  {
    sourceId: "SRC-W3-4994-NIRF",
    sourceAuthority: "Ministry of Education / NIRF DCS (Self-Submitted by J P College of Engineering)",
    sourceTitle: "J P College of Engineering Engineering NIRF DCS (IR-E-C-27051, latest 2023-24)",
    officialUrl: "https://www.jpcoe.ac.in/pdfs/nirf_25_eng.pdf",
    authorityTier: "REGULATORY_SUBMITTED",
    applicableYear: "2023-24",
    publicationDate: null,
    retrievedAt: "2026-12-23",
    contentSha256: "57f5ef074a3a0aee68cedfda1b274d37bc55ba8b5d21c758b2b96ef2ce5de71e",
    refreshCadence: "ANNUAL",
    nextReviewDueAt: "2027-05-15",
    notes: "Primary official PDF (5p, %PDF verified, SHA-256 of raw PDF bytes).",
  },
]);

export const WAVE_23_SEEDS: readonly Wave23CollegeSeed[] = Object.freeze([
  {
    "collegeCode": "1015",
    "wave": 2,
    "officialUrl": "https://www.aucearni.in/"
  },
  {
    "collegeCode": "1137",
    "wave": 2,
    "officialUrl": "https://www.amcet.in",
    "estYear": 2012,
    "estUrl": "https://www.amcet.in",
    "hostelUrl": "https://amcet.in/infrastructure/hostel/"
  },
  {
    "collegeCode": "1321",
    "wave": 2,
    "officialUrl": "https://www.cipet.gov.in"
  },
  {
    "collegeCode": "1520",
    "wave": 2,
    "officialUrl": "https://www.kingston.ac.in"
  },
  {
    "collegeCode": "1605",
    "wave": 2,
    "officialUrl": "https://www.iecw.edu.in",
    "hostelUrl": "https://www.iecw.edu.in/public-self-disclosure/student-life/hostel-details"
  },
  {
    "collegeCode": "2343",
    "wave": 2,
    "officialUrl": "https://www.iihtsalem.edu.in",
    "hostelUrl": "https://www.iihtsalem.edu.in/boys-hostel/"
  },
  {
    "collegeCode": "2369",
    "wave": 2,
    "officialUrl": "https://www.gcedpi.edu.in"
  },
  {
    "collegeCode": "2607",
    "wave": 2,
    "officialUrl": "https://ksrct.ac.in/",
    "estYear": 1994,
    "estUrl": "https://ksrct.ac.in/",
    "naacGrade": "A",
    "naacUrl": "https://ksrct.ac.in/"
  },
  {
    "collegeCode": "2622",
    "wave": 2,
    "officialUrl": "https://www.vsbec.com"
  },
  {
    "collegeCode": "2656",
    "wave": 2,
    "officialUrl": "https://www.kitech.edu.in",
    "naacGrade": "A",
    "naacUrl": "https://www.kitech.edu.in",
    "placementSourceId": "SRC-W2-2656-NIRF",
    "placements": [
      {
        "reportingYear": "2024-25",
        "graduating": 278,
        "placed": 222,
        "medianInr": 440000,
        "higherStudy": null,
        "sourceNote": "NIRF DCS (IR-E-C-37104) UG 4-yr",
        "limitations": [
          "Institution-wide UG 4-yr self-submitted NIRF disclosure; NOT branch-specific."
        ]
      },
      {
        "reportingYear": "2023-24",
        "graduating": 127,
        "placed": 98,
        "medianInr": 363000,
        "higherStudy": 12,
        "sourceNote": "NIRF DCS (IR-E-C-37104) UG 4-yr",
        "limitations": [
          "Institution-wide UG 4-yr self-submitted NIRF disclosure; NOT branch-specific."
        ]
      },
      {
        "reportingYear": "2022-23",
        "graduating": 160,
        "placed": 56,
        "medianInr": 260000,
        "higherStudy": null,
        "sourceNote": "NIRF DCS (IR-E-C-37104) UG 4-yr",
        "limitations": [
          "Institution-wide UG 4-yr self-submitted NIRF disclosure; NOT branch-specific."
        ]
      }
    ]
  },
  {
    "collegeCode": "2705",
    "wave": 2,
    "officialUrl": "https://www.csice.edu.in",
    "hostelUrl": "https://csice.edu.in/hostel/",
    "placementSourceId": "SRC-W2-2705-NIRF",
    "placements": [
      {
        "reportingYear": "2023-24",
        "graduating": 54,
        "placed": 43,
        "medianInr": 370000,
        "higherStudy": null,
        "sourceNote": "NIRF DCS (IR-E-C-37016) UG 4-yr",
        "limitations": [
          "Institution-wide UG 4-yr self-submitted NIRF disclosure; NOT branch-specific."
        ]
      },
      {
        "reportingYear": "2022-23",
        "graduating": 56,
        "placed": 54,
        "medianInr": 395000,
        "higherStudy": null,
        "sourceNote": "NIRF DCS (IR-E-C-37016) UG 4-yr",
        "limitations": [
          "Institution-wide UG 4-yr self-submitted NIRF disclosure; NOT branch-specific."
        ]
      },
      {
        "reportingYear": "2021-22",
        "graduating": 179,
        "placed": 140,
        "medianInr": 320000,
        "higherStudy": null,
        "sourceNote": "NIRF DCS (IR-E-C-37016) UG 4-yr",
        "limitations": [
          "Institution-wide UG 4-yr self-submitted NIRF disclosure; NOT branch-specific."
        ]
      }
    ]
  },
  {
    "collegeCode": "3016",
    "wave": 2,
    "officialUrl": "https://www.auucea.edu.in",
    "hostelUrl": "https://www.auucea.edu.in/hostel.html"
  },
  {
    "collegeCode": "3018",
    "wave": 2,
    "officialUrl": "https://www.aucetk.edu.in",
    "estYear": 2008,
    "estUrl": "https://www.aucetk.edu.in",
    "hostelUrl": "https://www.aucetk.edu.in/pages/facilities/boyshostel.html"
  },
  {
    "collegeCode": "3464",
    "wave": 2,
    "officialUrl": "https://www.gcetj.edu.in"
  },
  {
    "collegeCode": "3465",
    "wave": 2,
    "officialUrl": "https://www.gces.edu.in"
  },
  {
    "collegeCode": "3801",
    "wave": 2,
    "officialUrl": "https://www.avccengg.net"
  },
  {
    "collegeCode": "3803",
    "wave": 2,
    "officialUrl": "https://www.aamec.edu.in",
    "estYear": 1995,
    "estUrl": "https://www.aamec.edu.in",
    "placementSourceId": "SRC-W2-3803-NIRF",
    "placements": [
      {
        "reportingYear": "2024-25",
        "graduating": 360,
        "placed": 200,
        "medianInr": 350000,
        "higherStudy": null,
        "sourceNote": "NIRF DCS (IR-E-C-25004) UG 4-yr",
        "limitations": [
          "Institution-wide UG 4-yr self-submitted NIRF disclosure; NOT branch-specific."
        ]
      },
      {
        "reportingYear": "2023-24",
        "graduating": 238,
        "placed": 225,
        "medianInr": 300000,
        "higherStudy": 5,
        "sourceNote": "NIRF DCS (IR-E-C-25004) UG 4-yr",
        "limitations": [
          "Institution-wide UG 4-yr self-submitted NIRF disclosure; NOT branch-specific."
        ]
      },
      {
        "reportingYear": "2022-23",
        "graduating": 306,
        "placed": 300,
        "medianInr": 250000,
        "higherStudy": null,
        "sourceNote": "NIRF DCS (IR-E-C-25004) UG 4-yr",
        "limitations": [
          "Institution-wide UG 4-yr self-submitted NIRF disclosure; NOT branch-specific."
        ]
      }
    ]
  },
  {
    "collegeCode": "3805",
    "wave": 2,
    "officialUrl": "https://www.dsengg.ac.in",
    "estYear": 2001,
    "estUrl": "https://dsengg.ac.in/about-college",
    "hostelUrl": "https://dsengg.ac.in/hostel",
    "placementSourceId": "SRC-W2-3805-NIRF",
    "placements": [
      {
        "reportingYear": "2024-25",
        "graduating": 912,
        "placed": 888,
        "medianInr": 550000,
        "higherStudy": null,
        "sourceNote": "NIRF DCS (IR-E-C-24984) UG 4-yr",
        "limitations": [
          "Institution-wide UG 4-yr self-submitted NIRF disclosure; NOT branch-specific.",
          "Sharp YoY median salary swing across cohorts (270000-550000 INR/yr); verify directly with college placement cell."
        ]
      },
      {
        "reportingYear": "2023-24",
        "graduating": 776,
        "placed": 758,
        "medianInr": 450000,
        "higherStudy": null,
        "sourceNote": "NIRF DCS (IR-E-C-24984) UG 4-yr",
        "limitations": [
          "Institution-wide UG 4-yr self-submitted NIRF disclosure; NOT branch-specific.",
          "Sharp YoY median salary swing across cohorts (270000-550000 INR/yr); verify directly with college placement cell."
        ]
      },
      {
        "reportingYear": "2022-23",
        "graduating": 844,
        "placed": 600,
        "medianInr": 270000,
        "higherStudy": null,
        "sourceNote": "NIRF DCS (IR-E-C-24984) UG 4-yr",
        "limitations": [
          "Institution-wide UG 4-yr self-submitted NIRF disclosure; NOT branch-specific.",
          "Sharp YoY median salary swing across cohorts (270000-550000 INR/yr); verify directly with college placement cell."
        ]
      }
    ]
  },
  {
    "collegeCode": "3908",
    "wave": 2,
    "officialUrl": "https://www.mzcet.in",
    "estYear": 2001,
    "estUrl": "https://www.mzcet.in",
    "naacGrade": "A",
    "naacUrl": "https://www.mzcet.in",
    "placementSourceId": "SRC-W2-3908-NIRF",
    "placements": [
      {
        "reportingYear": "2024-25",
        "graduating": 226,
        "placed": 222,
        "medianInr": 234000,
        "higherStudy": null,
        "sourceNote": "NIRF DCS (IR-E-C-25024) UG 4-yr",
        "limitations": [
          "Institution-wide UG 4-yr self-submitted NIRF disclosure; NOT branch-specific."
        ]
      },
      {
        "reportingYear": "2023-24",
        "graduating": 164,
        "placed": 153,
        "medianInr": 216000,
        "higherStudy": null,
        "sourceNote": "NIRF DCS (IR-E-C-25024) UG 4-yr",
        "limitations": [
          "Institution-wide UG 4-yr self-submitted NIRF disclosure; NOT branch-specific."
        ]
      },
      {
        "reportingYear": "2022-23",
        "graduating": 173,
        "placed": 173,
        "medianInr": 320000,
        "higherStudy": null,
        "sourceNote": "NIRF DCS (IR-E-C-25024) UG 4-yr",
        "limitations": [
          "Institution-wide UG 4-yr self-submitted NIRF disclosure; NOT branch-specific."
        ]
      }
    ]
  },
  {
    "collegeCode": "4024",
    "wave": 2,
    "officialUrl": "https://www.annaunivtut.in"
  },
  {
    "collegeCode": "4960",
    "wave": 2,
    "officialUrl": "https://www.mepcoeng.ac.in",
    "naacGrade": "A",
    "naacUrl": "https://www.mepcoeng.ac.in",
    "hostelUrl": "https://www.mepcoeng.ac.in/hostel/HostelHome.aspx",
    "placementSourceId": "SRC-W2-4960-NIRF",
    "placements": [
      {
        "reportingYear": "2024-25",
        "graduating": 872,
        "placed": 660,
        "medianInr": 500000,
        "higherStudy": 65,
        "sourceNote": "NIRF DCS (IR-E-C-27058) UG 4-yr",
        "limitations": [
          "Institution-wide UG 4-yr self-submitted NIRF disclosure; NOT branch-specific."
        ]
      },
      {
        "reportingYear": "2023-24",
        "graduating": 912,
        "placed": 445,
        "medianInr": 350000,
        "higherStudy": null,
        "sourceNote": "NIRF DCS (IR-E-C-27058) UG 4-yr",
        "limitations": [
          "Institution-wide UG 4-yr self-submitted NIRF disclosure; NOT branch-specific."
        ]
      },
      {
        "reportingYear": "2022-23",
        "graduating": 826,
        "placed": 435,
        "medianInr": 400000,
        "higherStudy": 41,
        "sourceNote": "NIRF DCS (IR-E-C-27058) UG 4-yr",
        "limitations": [
          "Institution-wide UG 4-yr self-submitted NIRF disclosure; NOT branch-specific."
        ]
      }
    ]
  },
  {
    "collegeCode": "5009",
    "wave": 2,
    "officialUrl": "https://www.gcebodi.ac.in"
  },
  {
    "collegeCode": "5017",
    "wave": 2,
    "officialUrl": "https://www.aucermd.edu.in"
  },
  {
    "collegeCode": "5022",
    "wave": 2,
    "officialUrl": "https://auucedgl.ac.in/",
    "hostelUrl": "https://auucedgl.ac.in/hostel-home",
    "fees": [
      {
        "id": "W2-5022-FEE-2019",
        "sourceId": "SRC-5022-FEE-2019",
        "locator": "PDF p. 1 (General column, semester fee annualized ×2)",
        "programmeCode": "ALL_UG_REGULAR",
        "fundingVariant": "REGULAR",
        "academicYear": "2019-20",
        "tuitionInr": 12000,
        "additionalInstitutionalFeesInr": 18000,
        "hostelFeeInr": null,
        "messExpenseInr": null,
        "feeBasis": "GOVERNMENT_OR_UNIVERSITY_ORDER",
        "applicableSchemesNote": "Historical 2019-20 circular: ₹6,000/sem tuition + ₹9,000/sem other recurring (Total-C ₹15,000/sem). One-time ₹4,810 + refundable ₹9,000 separate.",
        "validUntil": "2020-06-30",
        "limitations": [
          "Historical 2019-20 circular (expired); verify 2026-27 revised fee circular directly."
        ]
      }
    ]
  },
  {
    "collegeCode": "5901",
    "wave": 2,
    "officialUrl": "https://accet.ac.in"
  },
  {
    "collegeCode": "1014",
    "wave": 3,
    "officialUrl": "https://www.aucet.in",
    "hostelUrl": "https://www.aucet.in/facilities/hostel"
  },
  {
    "collegeCode": "1111",
    "wave": 3,
    "officialUrl": "https://www.rajalakshmi.edu.in"
  },
  {
    "collegeCode": "1112",
    "wave": 3,
    "officialUrl": "https://www.rmd.ac.in"
  },
  {
    "collegeCode": "1113",
    "wave": 3,
    "officialUrl": "https://www.rmkec.ac.in"
  },
  {
    "collegeCode": "1118",
    "wave": 3,
    "officialUrl": "https://www.veltechmultitech.org",
    "placementSourceId": "SRC-W3-1118-NIRF",
    "placements": [
      {
        "reportingYear": "2024-25",
        "graduating": 625,
        "placed": 493,
        "medianInr": 400000,
        "higherStudy": null,
        "sourceNote": "NIRF DCS (IR-E-C-16490) UG 4-yr",
        "limitations": [
          "Institution-wide UG 4-yr self-submitted NIRF disclosure; NOT branch-specific."
        ]
      },
      {
        "reportingYear": "2023-24",
        "graduating": 550,
        "placed": 422,
        "medianInr": 400000,
        "higherStudy": null,
        "sourceNote": "NIRF DCS (IR-E-C-16490) UG 4-yr",
        "limitations": [
          "Institution-wide UG 4-yr self-submitted NIRF disclosure; NOT branch-specific."
        ]
      },
      {
        "reportingYear": "2022-23",
        "graduating": 602,
        "placed": 519,
        "medianInr": 475000,
        "higherStudy": null,
        "sourceNote": "NIRF DCS (IR-E-C-16490) UG 4-yr",
        "limitations": [
          "Institution-wide UG 4-yr self-submitted NIRF disclosure; NOT branch-specific."
        ]
      }
    ]
  },
  {
    "collegeCode": "1120",
    "wave": 3,
    "officialUrl": "https://www.velammal.edu.in"
  },
  {
    "collegeCode": "1122",
    "wave": 3,
    "officialUrl": "https://www.velhightech.com",
    "naacGrade": "A",
    "naacUrl": "https://www.velhightech.com"
  },
  {
    "collegeCode": "1128",
    "wave": 3,
    "officialUrl": "https://www.rmkcet.ac.in",
    "estYear": 2008,
    "estUrl": "https://www.rmkcet.ac.in",
    "hostelUrl": "https://www.rmkcet.ac.in/hostel.php",
    "placementSourceId": "SRC-W3-1128-NIRF",
    "placements": [
      {
        "reportingYear": "2024-25",
        "graduating": 461,
        "placed": 340,
        "medianInr": 400000,
        "higherStudy": null,
        "sourceNote": "NIRF DCS (IR-E-C-16497) UG 4-yr",
        "limitations": [
          "Institution-wide UG 4-yr self-submitted NIRF disclosure; NOT branch-specific."
        ]
      },
      {
        "reportingYear": "2023-24",
        "graduating": 405,
        "placed": 243,
        "medianInr": 460000,
        "higherStudy": null,
        "sourceNote": "NIRF DCS (IR-E-C-16497) UG 4-yr",
        "limitations": [
          "Institution-wide UG 4-yr self-submitted NIRF disclosure; NOT branch-specific."
        ]
      },
      {
        "reportingYear": "2022-23",
        "graduating": 395,
        "placed": 282,
        "medianInr": 500000,
        "higherStudy": null,
        "sourceNote": "NIRF DCS (IR-E-C-16497) UG 4-yr",
        "limitations": [
          "Institution-wide UG 4-yr self-submitted NIRF disclosure; NOT branch-specific."
        ]
      }
    ]
  },
  {
    "collegeCode": "1210",
    "wave": 3,
    "officialUrl": "https://www.panimalar.ac.in",
    "hostelUrl": "https://www.panimalar.ac.in/hostel.php",
    "placementSourceId": "SRC-W3-1210-NIRF",
    "placements": [
      {
        "reportingYear": "2024-25",
        "graduating": 1621,
        "placed": 1381,
        "medianInr": 600000,
        "higherStudy": 84,
        "sourceNote": "NIRF DCS (IR-E-C-16620) UG 4-yr",
        "limitations": [
          "Institution-wide UG 4-yr self-submitted NIRF disclosure; NOT branch-specific."
        ]
      },
      {
        "reportingYear": "2023-24",
        "graduating": 1491,
        "placed": 1249,
        "medianInr": 401988,
        "higherStudy": null,
        "sourceNote": "NIRF DCS (IR-E-C-16620) UG 4-yr",
        "limitations": [
          "Institution-wide UG 4-yr self-submitted NIRF disclosure; NOT branch-specific."
        ]
      },
      {
        "reportingYear": "2022-23",
        "graduating": 1535,
        "placed": 1179,
        "medianInr": 401988,
        "higherStudy": null,
        "sourceNote": "NIRF DCS (IR-E-C-16620) UG 4-yr",
        "limitations": [
          "Institution-wide UG 4-yr self-submitted NIRF disclosure; NOT branch-specific."
        ]
      }
    ]
  },
  {
    "collegeCode": "1216",
    "wave": 3,
    "officialUrl": "https://www.saveetha.ac.in",
    "hostelUrl": "https://saveetha.ac.in/hostel/",
    "placementSourceId": "SRC-W3-1216-NIRF",
    "placements": [
      {
        "reportingYear": "2024-25",
        "graduating": 1021,
        "placed": 1004,
        "medianInr": 550000,
        "higherStudy": null,
        "sourceNote": "NIRF DCS (IR-E-C-16590) UG 4-yr",
        "limitations": [
          "Institution-wide UG 4-yr self-submitted NIRF disclosure; NOT branch-specific."
        ]
      },
      {
        "reportingYear": "2023-24",
        "graduating": 817,
        "placed": 772,
        "medianInr": 520000,
        "higherStudy": null,
        "sourceNote": "NIRF DCS (IR-E-C-16590) UG 4-yr",
        "limitations": [
          "Institution-wide UG 4-yr self-submitted NIRF disclosure; NOT branch-specific."
        ]
      },
      {
        "reportingYear": "2022-23",
        "graduating": 852,
        "placed": 699,
        "medianInr": 383000,
        "higherStudy": null,
        "sourceNote": "NIRF DCS (IR-E-C-16590) UG 4-yr",
        "limitations": [
          "Institution-wide UG 4-yr self-submitted NIRF disclosure; NOT branch-specific."
        ]
      }
    ]
  },
  {
    "collegeCode": "1219",
    "wave": 3,
    "officialUrl": "https://www.svce.ac.in",
    "naacGrade": "A",
    "naacUrl": "https://www.svce.ac.in",
    "placementSourceId": "SRC-W3-1219-NIRF",
    "placements": [
      {
        "reportingYear": "2024-25",
        "graduating": 846,
        "placed": 695,
        "medianInr": 620000,
        "higherStudy": null,
        "sourceNote": "NIRF DCS (IR-E-C-16572) UG 4-yr",
        "limitations": [
          "Institution-wide UG 4-yr self-submitted NIRF disclosure; NOT branch-specific."
        ]
      },
      {
        "reportingYear": "2023-24",
        "graduating": 879,
        "placed": 672,
        "medianInr": 600000,
        "higherStudy": 181,
        "sourceNote": "NIRF DCS (IR-E-C-16572) UG 4-yr",
        "limitations": [
          "Institution-wide UG 4-yr self-submitted NIRF disclosure; NOT branch-specific."
        ]
      },
      {
        "reportingYear": "2022-23",
        "graduating": 792,
        "placed": 604,
        "medianInr": 550000,
        "higherStudy": null,
        "sourceNote": "NIRF DCS (IR-E-C-16572) UG 4-yr",
        "limitations": [
          "Institution-wide UG 4-yr self-submitted NIRF disclosure; NOT branch-specific."
        ]
      }
    ]
  },
  {
    "collegeCode": "1304",
    "wave": 3,
    "officialUrl": "https://www.srmeaswari.ac.in"
  },
  {
    "collegeCode": "1306",
    "wave": 3,
    "officialUrl": "https://www.jeppiaarcollege.org",
    "naacGrade": "A",
    "naacUrl": "https://jeppiaarcollege.org/jeppiaar/about-us/",
    "hostelUrl": "https://jeppiaarcollege.org/jeppiaar/hostel/",
    "placementSourceId": "SRC-W3-1306-NIRF",
    "placements": [
      {
        "reportingYear": "2024-25",
        "graduating": 302,
        "placed": 188,
        "medianInr": 600000,
        "higherStudy": 47,
        "sourceNote": "NIRF DCS (IR-E-C-16539) UG 4-yr",
        "limitations": [
          "Institution-wide UG 4-yr self-submitted NIRF disclosure; NOT branch-specific.",
          "Sharp YoY median salary swing across cohorts (300000-600000 INR/yr); verify directly with college placement cell."
        ]
      },
      {
        "reportingYear": "2023-24",
        "graduating": 314,
        "placed": 116,
        "medianInr": 400000,
        "higherStudy": 24,
        "sourceNote": "NIRF DCS (IR-E-C-16539) UG 4-yr",
        "limitations": [
          "Institution-wide UG 4-yr self-submitted NIRF disclosure; NOT branch-specific.",
          "Sharp YoY median salary swing across cohorts (300000-600000 INR/yr); verify directly with college placement cell."
        ]
      },
      {
        "reportingYear": "2022-23",
        "graduating": 372,
        "placed": 350,
        "medianInr": 350000,
        "higherStudy": null,
        "sourceNote": "NIRF DCS (IR-E-C-16539) UG 4-yr",
        "limitations": [
          "Institution-wide UG 4-yr self-submitted NIRF disclosure; NOT branch-specific.",
          "Sharp YoY median salary swing across cohorts (300000-600000 INR/yr); verify directly with college placement cell."
        ]
      },
      {
        "reportingYear": "2021-22",
        "graduating": 761,
        "placed": 495,
        "medianInr": 450000,
        "higherStudy": null,
        "sourceNote": "NIRF DCS (IR-E-C-16539) UG 4-yr",
        "limitations": [
          "Institution-wide UG 4-yr self-submitted NIRF disclosure; NOT branch-specific.",
          "Sharp YoY median salary swing across cohorts (300000-600000 INR/yr); verify directly with college placement cell."
        ]
      },
      {
        "reportingYear": "2020-21",
        "graduating": 825,
        "placed": 531,
        "medianInr": 375000,
        "higherStudy": null,
        "sourceNote": "NIRF DCS (IR-E-C-16539) UG 4-yr",
        "limitations": [
          "Institution-wide UG 4-yr self-submitted NIRF disclosure; NOT branch-specific.",
          "Sharp YoY median salary swing across cohorts (300000-600000 INR/yr); verify directly with college placement cell."
        ]
      },
      {
        "reportingYear": "2019-20",
        "graduating": 887,
        "placed": 527,
        "medianInr": 300000,
        "higherStudy": 36,
        "sourceNote": "NIRF DCS (IR-E-C-16539) UG 4-yr",
        "limitations": [
          "Institution-wide UG 4-yr self-submitted NIRF disclosure; NOT branch-specific.",
          "Sharp YoY median salary swing across cohorts (300000-600000 INR/yr); verify directly with college placement cell."
        ]
      }
    ]
  },
  {
    "collegeCode": "1307",
    "wave": 3,
    "officialUrl": "https://www.jerusalemengg.ac.in",
    "placementSourceId": "SRC-W3-1307-NIRF",
    "placements": [
      {
        "reportingYear": "2023-24",
        "graduating": 218,
        "placed": 201,
        "medianInr": 500000,
        "higherStudy": 15,
        "sourceNote": "NIRF DCS (IR-E-C-16525) UG 4-yr",
        "limitations": [
          "Institution-wide UG 4-yr self-submitted NIRF disclosure; NOT branch-specific."
        ]
      },
      {
        "reportingYear": "2022-23",
        "graduating": 267,
        "placed": 251,
        "medianInr": 500000,
        "higherStudy": 12,
        "sourceNote": "NIRF DCS (IR-E-C-16525) UG 4-yr",
        "limitations": [
          "Institution-wide UG 4-yr self-submitted NIRF disclosure; NOT branch-specific."
        ]
      },
      {
        "reportingYear": "2021-22",
        "graduating": 190,
        "placed": 179,
        "medianInr": 400000,
        "higherStudy": 11,
        "sourceNote": "NIRF DCS (IR-E-C-16525) UG 4-yr",
        "limitations": [
          "Institution-wide UG 4-yr self-submitted NIRF disclosure; NOT branch-specific."
        ]
      }
    ]
  },
  {
    "collegeCode": "1309",
    "wave": 3,
    "officialUrl": "https://www.msec.edu.in",
    "placementSourceId": "SRC-W3-1309-NIRF",
    "placements": [
      {
        "reportingYear": "2024-25",
        "graduating": 440,
        "placed": 428,
        "medianInr": 560000,
        "higherStudy": null,
        "sourceNote": "NIRF DCS (IR-E-C-16480) UG 4-yr",
        "limitations": [
          "Institution-wide UG 4-yr self-submitted NIRF disclosure; NOT branch-specific."
        ]
      },
      {
        "reportingYear": "2023-24",
        "graduating": 312,
        "placed": 221,
        "medianInr": 420000,
        "higherStudy": null,
        "sourceNote": "NIRF DCS (IR-E-C-16480) UG 4-yr",
        "limitations": [
          "Institution-wide UG 4-yr self-submitted NIRF disclosure; NOT branch-specific."
        ]
      },
      {
        "reportingYear": "2022-23",
        "graduating": 344,
        "placed": 283,
        "medianInr": 400000,
        "higherStudy": null,
        "sourceNote": "NIRF DCS (IR-E-C-16480) UG 4-yr",
        "limitations": [
          "Institution-wide UG 4-yr self-submitted NIRF disclosure; NOT branch-specific."
        ]
      }
    ]
  },
  {
    "collegeCode": "1311",
    "wave": 3,
    "officialUrl": "https://www.kcgcollege.ac.in",
    "hostelUrl": "https://kcgcollege.ac.in/campus-student-life/campus-facilities/hostel/",
    "placementSourceId": "SRC-W3-1311-NIRF",
    "placements": [
      {
        "reportingYear": "2024-25",
        "graduating": 581,
        "placed": 495,
        "medianInr": 600000,
        "higherStudy": 48,
        "sourceNote": "NIRF DCS (IR-E-C-16611) UG 4-yr",
        "limitations": [
          "Institution-wide UG 4-yr self-submitted NIRF disclosure; NOT branch-specific."
        ]
      },
      {
        "reportingYear": "2023-24",
        "graduating": 505,
        "placed": 352,
        "medianInr": 400000,
        "higherStudy": 11,
        "sourceNote": "NIRF DCS (IR-E-C-16611) UG 4-yr",
        "limitations": [
          "Institution-wide UG 4-yr self-submitted NIRF disclosure; NOT branch-specific."
        ]
      },
      {
        "reportingYear": "2022-23",
        "graduating": 451,
        "placed": 325,
        "medianInr": 400000,
        "higherStudy": 10,
        "sourceNote": "NIRF DCS (IR-E-C-16611) UG 4-yr",
        "limitations": [
          "Institution-wide UG 4-yr self-submitted NIRF disclosure; NOT branch-specific."
        ]
      }
    ]
  },
  {
    "collegeCode": "1317",
    "wave": 3,
    "officialUrl": "https://www.stjosephs.ac.in",
    "placementSourceId": "SRC-W3-1317-NIRF",
    "placements": [
      {
        "reportingYear": "2024-25",
        "graduating": 1114,
        "placed": 884,
        "medianInr": 475000,
        "higherStudy": null,
        "sourceNote": "NIRF DCS (IR-E-C-16537) UG 4-yr",
        "limitations": [
          "Institution-wide UG 4-yr self-submitted NIRF disclosure; NOT branch-specific."
        ]
      },
      {
        "reportingYear": "2023-24",
        "graduating": 962,
        "placed": 815,
        "medianInr": 460000,
        "higherStudy": null,
        "sourceNote": "NIRF DCS (IR-E-C-16537) UG 4-yr",
        "limitations": [
          "Institution-wide UG 4-yr self-submitted NIRF disclosure; NOT branch-specific."
        ]
      },
      {
        "reportingYear": "2022-23",
        "graduating": 1089,
        "placed": 714,
        "medianInr": 400000,
        "higherStudy": 93,
        "sourceNote": "NIRF DCS (IR-E-C-16537) UG 4-yr",
        "limitations": [
          "Institution-wide UG 4-yr self-submitted NIRF disclosure; NOT branch-specific."
        ]
      }
    ]
  },
  {
    "collegeCode": "1414",
    "wave": 3,
    "officialUrl": "https://www.psvpec.in"
  },
  {
    "collegeCode": "1419",
    "wave": 3,
    "officialUrl": "https://www.sairam.edu.in",
    "naacGrade": "A",
    "naacUrl": "https://www.sairam.edu.in",
    "hostelUrl": "https://sairam.edu.in/hostel/",
    "placementSourceId": "SRC-W3-1419-NIRF",
    "placements": [
      {
        "reportingYear": "2024-25",
        "graduating": 1249,
        "placed": 1034,
        "medianInr": 520000,
        "higherStudy": null,
        "sourceNote": "NIRF DCS (IR-E-C-16547) UG 4-yr",
        "limitations": [
          "Institution-wide UG 4-yr self-submitted NIRF disclosure; NOT branch-specific."
        ]
      },
      {
        "reportingYear": "2023-24",
        "graduating": 1122,
        "placed": 774,
        "medianInr": 490000,
        "higherStudy": null,
        "sourceNote": "NIRF DCS (IR-E-C-16547) UG 4-yr",
        "limitations": [
          "Institution-wide UG 4-yr self-submitted NIRF disclosure; NOT branch-specific."
        ]
      },
      {
        "reportingYear": "2022-23",
        "graduating": 1005,
        "placed": 719,
        "medianInr": 450000,
        "higherStudy": null,
        "sourceNote": "NIRF DCS (IR-E-C-16547) UG 4-yr",
        "limitations": [
          "Institution-wide UG 4-yr self-submitted NIRF disclosure; NOT branch-specific."
        ]
      }
    ]
  },
  {
    "collegeCode": "1422",
    "wave": 3,
    "officialUrl": "https://www.srmvalliammai.ac.in",
    "naacGrade": "A",
    "naacUrl": "https://www.srmvalliammai.ac.in",
    "hostelUrl": "https://www.srmvalliammai.ac.in/hostels"
  },
  {
    "collegeCode": "1442",
    "wave": 3,
    "officialUrl": "https://www.princedrkvasudevan.com"
  },
  {
    "collegeCode": "2025",
    "wave": 3,
    "officialUrl": "https://www.aurcc.ac.in"
  },
  {
    "collegeCode": "2329",
    "wave": 3,
    "officialUrl": "https://www.rathinamtechnicalcampus.com/",
    "naacGrade": "A",
    "naacUrl": "https://www.rathinamtechnicalcampus.com/"
  },
  {
    "collegeCode": "2618",
    "wave": 3,
    "officialUrl": "https://www.sonatech.ac.in",
    "naacGrade": "A",
    "naacUrl": "https://www.sonatech.ac.in",
    "hostelUrl": "https://sonatech.ac.in/facilities/hostel"
  },
  {
    "collegeCode": "2702",
    "wave": 3,
    "officialUrl": "https://bitsathy.ac.in",
    "naacGrade": "A",
    "naacUrl": "https://bitsathy.ac.in",
    "hostelUrl": "https://bitsathy.ac.in/campus-life/hostels"
  },
  {
    "collegeCode": "2706",
    "wave": 3,
    "officialUrl": "https://www.drmcet.ac.in"
  },
  {
    "collegeCode": "2710",
    "wave": 3,
    "officialUrl": "http://www.kce.ac.in"
  },
  {
    "collegeCode": "2711",
    "wave": 3,
    "officialUrl": "https://www.kongu.ac.in"
  },
  {
    "collegeCode": "2718",
    "wave": 3,
    "officialUrl": "https://www.skcet.ac.in",
    "estYear": 1998,
    "estUrl": "https://www.skcet.ac.in",
    "hostelUrl": "https://skcet.ac.in/student-life/facilities/hostel/",
    "fees": [
      {
        "id": "W3-2718-FEE-2020",
        "sourceId": "SRC-2718-FEE-2020",
        "locator": "PDF p. 2, Clause 7 (2017-20 baseline govt quota)",
        "programmeCode": "ALL_GOVT_ACCREDITED",
        "fundingVariant": "REGULAR",
        "academicYear": "2020-21",
        "tuitionInr": 55000,
        "additionalInstitutionalFeesInr": null,
        "hostelFeeInr": null,
        "messExpenseInr": null,
        "feeBasis": "GOVT_QUOTA_ACCREDITED",
        "applicableSchemesNote": "Historical statewide Fee Fixation Order hosted on skcet.ac.in: Govt Quota ₹55,000/yr (accredited), ₹50,000/yr (non-accredited).",
        "validUntil": "2021-06-30",
        "limitations": [
          "Historical 2017-20 baseline order (expired); confirm current Fee Fixation Committee revision directly."
        ]
      }
    ]
  },
  {
    "collegeCode": "2719",
    "wave": 3,
    "officialUrl": "https://www.srec.ac.in"
  },
  {
    "collegeCode": "2725",
    "wave": 3,
    "officialUrl": "https://www.sritcbe.ac.in",
    "estYear": 2002,
    "estUrl": "https://www.sritcbe.ac.in",
    "naacGrade": "A",
    "naacUrl": "https://www.sritcbe.ac.in",
    "placementSourceId": "SRC-W3-2725-NIRF",
    "placements": [
      {
        "reportingYear": "2023-24",
        "graduating": 309,
        "placed": 175,
        "medianInr": 350000,
        "higherStudy": null,
        "sourceNote": "NIRF DCS (IR-E-C-37032) UG 4-yr",
        "limitations": [
          "Institution-wide UG 4-yr self-submitted NIRF disclosure; NOT branch-specific."
        ]
      },
      {
        "reportingYear": "2022-23",
        "graduating": 335,
        "placed": 172,
        "medianInr": 400000,
        "higherStudy": 6,
        "sourceNote": "NIRF DCS (IR-E-C-37032) UG 4-yr",
        "limitations": [
          "Institution-wide UG 4-yr self-submitted NIRF disclosure; NOT branch-specific."
        ]
      },
      {
        "reportingYear": "2021-22",
        "graduating": 459,
        "placed": 252,
        "medianInr": 300000,
        "higherStudy": 27,
        "sourceNote": "NIRF DCS (IR-E-C-37032) UG 4-yr",
        "limitations": [
          "Institution-wide UG 4-yr self-submitted NIRF disclosure; NOT branch-specific."
        ]
      }
    ]
  },
  {
    "collegeCode": "2729",
    "wave": 3,
    "officialUrl": "https://www.nehrucolleges.org",
    "naacGrade": "A",
    "naacUrl": "https://www.nehrucolleges.org",
    "placementSourceId": "SRC-W3-2729-NIRF",
    "placements": [
      {
        "reportingYear": "2024-25",
        "graduating": 369,
        "placed": 345,
        "medianInr": 440000,
        "higherStudy": null,
        "sourceNote": "NIRF DCS (IR-E-C-37025) UG 4-yr",
        "limitations": [
          "Institution-wide UG 4-yr self-submitted NIRF disclosure; NOT branch-specific.",
          "Sharp YoY median salary swing across cohorts (225360-440000 INR/yr); verify directly with college placement cell."
        ]
      },
      {
        "reportingYear": "2023-24",
        "graduating": 215,
        "placed": 197,
        "medianInr": 400000,
        "higherStudy": 18,
        "sourceNote": "NIRF DCS (IR-E-C-37025) UG 4-yr",
        "limitations": [
          "Institution-wide UG 4-yr self-submitted NIRF disclosure; NOT branch-specific.",
          "Sharp YoY median salary swing across cohorts (225360-440000 INR/yr); verify directly with college placement cell."
        ]
      },
      {
        "reportingYear": "2022-23",
        "graduating": 143,
        "placed": 133,
        "medianInr": 225360,
        "higherStudy": null,
        "sourceNote": "NIRF DCS (IR-E-C-37025) UG 4-yr",
        "limitations": [
          "Institution-wide UG 4-yr self-submitted NIRF disclosure; NOT branch-specific.",
          "Sharp YoY median salary swing across cohorts (225360-440000 INR/yr); verify directly with college placement cell."
        ]
      }
    ]
  },
  {
    "collegeCode": "2736",
    "wave": 3,
    "officialUrl": "https://www.drngpit.ac.in",
    "placementSourceId": "SRC-W3-2736-NIRF",
    "placements": [
      {
        "reportingYear": "2024-25",
        "graduating": 528,
        "placed": 470,
        "medianInr": 300000,
        "higherStudy": 22,
        "sourceNote": "NIRF DCS (IR-E-C-36929) UG 4-yr",
        "limitations": [
          "Institution-wide UG 4-yr self-submitted NIRF disclosure; NOT branch-specific."
        ]
      },
      {
        "reportingYear": "2023-24",
        "graduating": 392,
        "placed": 360,
        "medianInr": 460000,
        "higherStudy": null,
        "sourceNote": "NIRF DCS (IR-E-C-36929) UG 4-yr",
        "limitations": [
          "Institution-wide UG 4-yr self-submitted NIRF disclosure; NOT branch-specific."
        ]
      },
      {
        "reportingYear": "2022-23",
        "graduating": 450,
        "placed": 428,
        "medianInr": 450000,
        "higherStudy": null,
        "sourceNote": "NIRF DCS (IR-E-C-36929) UG 4-yr",
        "limitations": [
          "Institution-wide UG 4-yr self-submitted NIRF disclosure; NOT branch-specific."
        ]
      }
    ]
  },
  {
    "collegeCode": "2743",
    "wave": 3,
    "officialUrl": "https://www.dsce.ac.in"
  },
  {
    "collegeCode": "2750",
    "wave": 3,
    "officialUrl": "https://www.kitcbe.com",
    "estYear": 2008,
    "estUrl": "https://www.kitcbe.com/about-us",
    "naacGrade": "A",
    "naacUrl": "https://www.kitcbe.com/about-us",
    "placementSourceId": "SRC-W3-2750-NIRF",
    "placements": [
      {
        "reportingYear": "2024-25",
        "graduating": 651,
        "placed": 579,
        "medianInr": 640000,
        "higherStudy": null,
        "sourceNote": "NIRF DCS (IR-E-C-37070) UG 4-yr",
        "limitations": [
          "Institution-wide UG 4-yr self-submitted NIRF disclosure; NOT branch-specific.",
          "Sharp YoY median salary swing across cohorts (252000-640000 INR/yr); verify directly with college placement cell."
        ]
      },
      {
        "reportingYear": "2023-24",
        "graduating": 581,
        "placed": 525,
        "medianInr": 252000,
        "higherStudy": null,
        "sourceNote": "NIRF DCS (IR-E-C-37070) UG 4-yr",
        "limitations": [
          "Institution-wide UG 4-yr self-submitted NIRF disclosure; NOT branch-specific.",
          "Sharp YoY median salary swing across cohorts (252000-640000 INR/yr); verify directly with college placement cell."
        ]
      },
      {
        "reportingYear": "2022-23",
        "graduating": 574,
        "placed": 529,
        "medianInr": 276000,
        "higherStudy": null,
        "sourceNote": "NIRF DCS (IR-E-C-37070) UG 4-yr",
        "limitations": [
          "Institution-wide UG 4-yr self-submitted NIRF disclosure; NOT branch-specific.",
          "Sharp YoY median salary swing across cohorts (252000-640000 INR/yr); verify directly with college placement cell."
        ]
      }
    ]
  },
  {
    "collegeCode": "2751",
    "wave": 3,
    "officialUrl": "https://www.kgkite.ac.in",
    "estYear": 2008,
    "estUrl": "https://www.kgkite.ac.in",
    "naacGrade": "A",
    "naacUrl": "https://www.kgkite.ac.in",
    "placementSourceId": "SRC-W3-2751-NIRF",
    "placements": [
      {
        "reportingYear": "2024-25",
        "graduating": 505,
        "placed": 387,
        "medianInr": 280000,
        "higherStudy": null,
        "sourceNote": "NIRF DCS (IR-E-C-36989) UG 4-yr",
        "limitations": [
          "Institution-wide UG 4-yr self-submitted NIRF disclosure; NOT branch-specific."
        ]
      },
      {
        "reportingYear": "2023-24",
        "graduating": 202,
        "placed": 169,
        "medianInr": 400000,
        "higherStudy": 16,
        "sourceNote": "NIRF DCS (IR-E-C-36989) UG 4-yr",
        "limitations": [
          "Institution-wide UG 4-yr self-submitted NIRF disclosure; NOT branch-specific."
        ]
      },
      {
        "reportingYear": "2022-23",
        "graduating": 238,
        "placed": 152,
        "medianInr": 320000,
        "higherStudy": null,
        "sourceNote": "NIRF DCS (IR-E-C-36989) UG 4-yr",
        "limitations": [
          "Institution-wide UG 4-yr self-submitted NIRF disclosure; NOT branch-specific."
        ]
      }
    ]
  },
  {
    "collegeCode": "3011",
    "wave": 3,
    "officialUrl": "https://www.aubit.edu.in",
    "placementSourceId": "SRC-W3-3011-NIRF",
    "placements": [
      {
        "reportingYear": "2024-25",
        "graduating": 808,
        "placed": 711,
        "medianInr": 700000,
        "higherStudy": 71,
        "sourceNote": "NIRF DCS (IR-E-C-59033) UG 4-yr",
        "limitations": [
          "Institution-wide UG 4-yr self-submitted NIRF disclosure; NOT branch-specific."
        ]
      },
      {
        "reportingYear": "2023-24",
        "graduating": 750,
        "placed": 723,
        "medianInr": 400000,
        "higherStudy": 20,
        "sourceNote": "NIRF DCS (IR-E-C-59033) UG 4-yr",
        "limitations": [
          "Institution-wide UG 4-yr self-submitted NIRF disclosure; NOT branch-specific."
        ]
      },
      {
        "reportingYear": "2022-23",
        "graduating": 921,
        "placed": 763,
        "medianInr": 400000,
        "higherStudy": 92,
        "sourceNote": "NIRF DCS (IR-E-C-59033) UG 4-yr",
        "limitations": [
          "Institution-wide UG 4-yr self-submitted NIRF disclosure; NOT branch-specific."
        ]
      }
    ]
  },
  {
    "collegeCode": "3019",
    "wave": 3,
    "officialUrl": "https://www.ucep.edu.in",
    "hostelUrl": "https://www.ucep.edu.in/hostel.php",
    "fees": [
      {
        "id": "W3-3019-HOSTEL-FEE",
        "sourceId": "SRC-3019-HOSTEL-FEE",
        "locator": "PDF p. 1 (Hostel Fee Structure)",
        "programmeCode": "ALL_UG_HOSTEL",
        "fundingVariant": "REGULAR",
        "academicYear": "2025-26",
        "tuitionInr": null,
        "additionalInstitutionalFeesInr": null,
        "hostelFeeInr": 16700,
        "messExpenseInr": 24000,
        "feeBasis": "INSTITUTION_CIRCULAR",
        "applicableSchemesNote": "Hostel PDF only (tuition not listed): Annual Room ₹600 + Elec ₹600 + Water ₹500 + Establishment ₹15,000 = ₹16,700/yr; Mess advance ₹12,000/sem (₹24,000/yr). One-time ₹1,100 + refundable deposit ₹5,000 separate.",
        "validUntil": null,
        "limitations": [
          "Covers hostel & mess expenses only; academic tuition fee circular still uncollected."
        ]
      }
    ]
  },
  {
    "collegeCode": "3021",
    "wave": 3,
    "officialUrl": "http://aucepkt.edu.in"
  },
  {
    "collegeCode": "3819",
    "wave": 3,
    "officialUrl": "https://www.saranathan.ac.in/",
    "naacGrade": "A",
    "naacUrl": "https://www.saranathan.ac.in/",
    "hostelUrl": "https://www.saranathan.ac.in/commonfaci.php?tgt=hostel",
    "placementSourceId": "SRC-W3-3819-NIRF",
    "placements": [
      {
        "reportingYear": "2023-24",
        "graduating": 427,
        "placed": 150,
        "medianInr": 350000,
        "higherStudy": null,
        "sourceNote": "NIRF DCS (IR-E-C-25006) UG 4-yr",
        "limitations": [
          "Institution-wide UG 4-yr self-submitted NIRF disclosure; NOT branch-specific."
        ]
      },
      {
        "reportingYear": "2022-23",
        "graduating": 565,
        "placed": 329,
        "medianInr": 336000,
        "higherStudy": null,
        "sourceNote": "NIRF DCS (IR-E-C-25006) UG 4-yr",
        "limitations": [
          "Institution-wide UG 4-yr self-submitted NIRF disclosure; NOT branch-specific."
        ]
      },
      {
        "reportingYear": "2021-22",
        "graduating": 626,
        "placed": 480,
        "medianInr": 350000,
        "higherStudy": null,
        "sourceNote": "NIRF DCS (IR-E-C-25006) UG 4-yr",
        "limitations": [
          "Institution-wide UG 4-yr self-submitted NIRF disclosure; NOT branch-specific."
        ]
      }
    ]
  },
  {
    "collegeCode": "3830",
    "wave": 3,
    "officialUrl": "https://www.krce.ac.in",
    "placementSourceId": "SRC-W3-3830-NIRF",
    "placements": [
      {
        "reportingYear": "2023-24",
        "graduating": 544,
        "placed": 498,
        "medianInr": 500000,
        "higherStudy": 43,
        "sourceNote": "NIRF DCS (IR-E-C-24983) UG 4-yr",
        "limitations": [
          "Institution-wide UG 4-yr self-submitted NIRF disclosure; NOT branch-specific."
        ]
      },
      {
        "reportingYear": "2022-23",
        "graduating": 493,
        "placed": 465,
        "medianInr": 450000,
        "higherStudy": null,
        "sourceNote": "NIRF DCS (IR-E-C-24983) UG 4-yr",
        "limitations": [
          "Institution-wide UG 4-yr self-submitted NIRF disclosure; NOT branch-specific."
        ]
      },
      {
        "reportingYear": "2021-22",
        "graduating": 523,
        "placed": 477,
        "medianInr": 425000,
        "higherStudy": null,
        "sourceNote": "NIRF DCS (IR-E-C-24983) UG 4-yr",
        "limitations": [
          "Institution-wide UG 4-yr self-submitted NIRF disclosure; NOT branch-specific."
        ]
      }
    ]
  },
  {
    "collegeCode": "4020",
    "wave": 3,
    "officialUrl": "https://www.auttvl.ac.in",
    "hostelUrl": "https://www.auttvl.ac.in/hostel.php"
  },
  {
    "collegeCode": "4955",
    "wave": 3,
    "officialUrl": "https://www.francisxavier.ac.in",
    "estYear": 2000,
    "estUrl": "https://www.francisxavier.ac.in",
    "hostelUrl": "https://www.francisxavier.ac.in/hostel"
  },
  {
    "collegeCode": "4962",
    "wave": 3,
    "officialUrl": "https://nec.edu.in/",
    "estYear": 1984,
    "estUrl": "https://nec.edu.in/",
    "hostelUrl": "https://nec.edu.in/gents-hostel-1-2/",
    "placementSourceId": "SRC-W3-4962-NIRF",
    "placements": [
      {
        "reportingYear": "2019-20",
        "graduating": 582,
        "placed": 493,
        "medianInr": 300000,
        "higherStudy": 45,
        "sourceNote": "NIRF DCS (IR-E-C-27089) UG 4-yr",
        "limitations": [
          "Institution-wide UG 4-yr self-submitted NIRF disclosure; NOT branch-specific.",
          "Older NIRF cycle (latest graduating cohort 2019-20); newer data not hosted on probed official pages."
        ]
      },
      {
        "reportingYear": "2018-19",
        "graduating": 632,
        "placed": 308,
        "medianInr": 240000,
        "higherStudy": null,
        "sourceNote": "NIRF DCS (IR-E-C-27089) UG 4-yr",
        "limitations": [
          "Institution-wide UG 4-yr self-submitted NIRF disclosure; NOT branch-specific.",
          "Older NIRF cycle (latest graduating cohort 2019-20); newer data not hosted on probed official pages."
        ]
      },
      {
        "reportingYear": "2017-18",
        "graduating": 604,
        "placed": 338,
        "medianInr": 216000,
        "higherStudy": null,
        "sourceNote": "NIRF DCS (IR-E-C-27089) UG 4-yr",
        "limitations": [
          "Institution-wide UG 4-yr self-submitted NIRF disclosure; NOT branch-specific.",
          "Older NIRF cycle (latest graduating cohort 2019-20); newer data not hosted on probed official pages."
        ]
      }
    ]
  },
  {
    "collegeCode": "4967",
    "wave": 3,
    "officialUrl": "https://www.svccollege.ac.in",
    "naacGrade": "B",
    "naacUrl": "https://www.svccollege.ac.in",
    "hostelUrl": "https://www.svccollege.ac.in/hostel.html"
  },
  {
    "collegeCode": "4971",
    "wave": 3,
    "officialUrl": "https://www.sxcce.edu.in"
  },
  {
    "collegeCode": "4994",
    "wave": 3,
    "officialUrl": "https://www.jpcoe.ac.in",
    "naacGrade": "A",
    "naacUrl": "https://www.jpcoe.ac.in",
    "hostelUrl": "https://www.jpcoe.ac.in?p=hostel",
    "placementSourceId": "SRC-W3-4994-NIRF",
    "placements": [
      {
        "reportingYear": "2023-24",
        "graduating": 208,
        "placed": 180,
        "medianInr": 300000,
        "higherStudy": null,
        "sourceNote": "NIRF DCS (IR-E-C-27051) UG 4-yr",
        "limitations": [
          "Institution-wide UG 4-yr self-submitted NIRF disclosure; NOT branch-specific."
        ]
      },
      {
        "reportingYear": "2022-23",
        "graduating": 186,
        "placed": 179,
        "medianInr": 300000,
        "higherStudy": null,
        "sourceNote": "NIRF DCS (IR-E-C-27051) UG 4-yr",
        "limitations": [
          "Institution-wide UG 4-yr self-submitted NIRF disclosure; NOT branch-specific."
        ]
      },
      {
        "reportingYear": "2021-22",
        "graduating": 196,
        "placed": 167,
        "medianInr": 264000,
        "higherStudy": null,
        "sourceNote": "NIRF DCS (IR-E-C-27051) UG 4-yr",
        "limitations": [
          "Institution-wide UG 4-yr self-submitted NIRF disclosure; NOT branch-specific."
        ]
      }
    ]
  },
  {
    "collegeCode": "5010",
    "wave": 3,
    "officialUrl": "https://www.autmdu.in"
  },
  {
    "collegeCode": "5910",
    "wave": 3,
    "officialUrl": "https://www.psnacet.edu.in/"
  },
  {
    "collegeCode": "5986",
    "wave": 3,
    "officialUrl": "https://www.vcet.ac.in"
  }
]);

export const WAVE_23_SOURCE_GAPS: readonly CohortGapSeed[] = Object.freeze([
  {
    "collegeCode": "1015",
    "dimension": "placementCohorts",
    "gapCode": "INACCESSIBLE_SSL",
    "note": "Wave 2 official-domain acquisition (https://www.aucearni.in/): INACCESSIBLE_SSL. Detail: HOME https://www.aucearni.in/: URLError: <urlopen error [SSL: CERTIFICATE_VERIFY_FAILED] certificate verify failed: unab"
  },
  {
    "collegeCode": "1137",
    "dimension": "placementCohorts",
    "gapCode": "ONLY_NON_NIRF_PDF",
    "note": "Wave 2 official-domain acquisition (https://www.amcet.in): ONLY_NON_NIRF_PDF."
  },
  {
    "collegeCode": "1321",
    "dimension": "placementCohorts",
    "gapCode": "INACCESSIBLE_SSL",
    "note": "Wave 2 official-domain acquisition (https://www.cipet.gov.in): INACCESSIBLE_SSL. Detail: HOME https://www.cipet.gov.in: URLError: <urlopen error [SSL: CERTIFICATE_VERIFY_FAILED] certificate verify failed: unab"
  },
  {
    "collegeCode": "1520",
    "dimension": "placementCohorts",
    "gapCode": "NO_PDF_LINK_ON_PROBED_PAGE",
    "note": "Wave 2 official-domain acquisition (https://www.kingston.ac.in): NO_PDF_LINK_ON_PROBED_PAGE."
  },
  {
    "collegeCode": "1605",
    "dimension": "placementCohorts",
    "gapCode": "PDF_DOWNLOAD_FAILED",
    "note": "Wave 2 official-domain acquisition (https://www.iecw.edu.in): PDF_DOWNLOAD_FAILED. Detail: PDF_MAGIC https://www.iecw.edu.in/documents/pdffiles/IECW-NIRF-2026.pdf: not %PDF (81155 B)"
  },
  {
    "collegeCode": "2343",
    "dimension": "placementCohorts",
    "gapCode": "ONLY_NON_NIRF_PDF",
    "note": "Wave 2 official-domain acquisition (https://www.iihtsalem.edu.in): ONLY_NON_NIRF_PDF."
  },
  {
    "collegeCode": "2369",
    "dimension": "placementCohorts",
    "gapCode": "SITE_ERROR_OR_TIMEOUT",
    "note": "Wave 2 official-domain acquisition (https://www.gcedpi.edu.in): SITE_ERROR_OR_TIMEOUT. Detail: HOME https://www.gcedpi.edu.in: URLError: <urlopen error timed out>"
  },
  {
    "collegeCode": "2607",
    "dimension": "placementCohorts",
    "gapCode": "PDF_DOWNLOAD_FAILED",
    "note": "Wave 2 official-domain acquisition (https://ksrct.ac.in/): PDF_DOWNLOAD_FAILED. Detail: SUB https://ksrct.ac.in/nirf.php: HTTPError: HTTP Error 404: Not Found"
  },
  {
    "collegeCode": "2622",
    "dimension": "placementCohorts",
    "gapCode": "SITE_ERROR_OR_TIMEOUT",
    "note": "Wave 2 official-domain acquisition (https://www.vsbec.com): SITE_ERROR_OR_TIMEOUT. Detail: HOME https://www.vsbec.com: URLError: <urlopen error [WinError 10061] No connection could be made because the target mac"
  },
  {
    "collegeCode": "3016",
    "dimension": "placementCohorts",
    "gapCode": "ONLY_NON_NIRF_PDF",
    "note": "Wave 2 official-domain acquisition (https://www.auucea.edu.in): ONLY_NON_NIRF_PDF."
  },
  {
    "collegeCode": "3018",
    "dimension": "placementCohorts",
    "gapCode": "ONLY_NON_NIRF_PDF",
    "note": "Wave 2 official-domain acquisition (https://www.aucetk.edu.in): ONLY_NON_NIRF_PDF."
  },
  {
    "collegeCode": "3464",
    "dimension": "placementCohorts",
    "gapCode": "SITE_ERROR_OR_TIMEOUT",
    "note": "Wave 2 official-domain acquisition (https://www.gcetj.edu.in): SITE_ERROR_OR_TIMEOUT. Detail: HOME https://www.gcetj.edu.in: URLError: <urlopen error timed out>"
  },
  {
    "collegeCode": "3465",
    "dimension": "placementCohorts",
    "gapCode": "INACCESSIBLE_SSL",
    "note": "Wave 2 official-domain acquisition (https://www.gces.edu.in): INACCESSIBLE_SSL. Detail: HOME https://www.gces.edu.in: URLError: <urlopen error [SSL: CERTIFICATE_VERIFY_FAILED] certificate verify failed: Hostn"
  },
  {
    "collegeCode": "3801",
    "dimension": "placementCohorts",
    "gapCode": "NON_ENGINEERING_NIRF_PDF",
    "note": "Wave 2 official-domain acquisition (https://www.avccengg.net): NON_ENGINEERING_NIRF_PDF."
  },
  {
    "collegeCode": "4024",
    "dimension": "placementCohorts",
    "gapCode": "INACCESSIBLE_SSL",
    "note": "Wave 2 official-domain acquisition (https://www.annaunivtut.in): INACCESSIBLE_SSL. Detail: HOME https://www.annaunivtut.in: URLError: <urlopen error [SSL: CERTIFICATE_VERIFY_FAILED] certificate verify failed: se"
  },
  {
    "collegeCode": "5009",
    "dimension": "placementCohorts",
    "gapCode": "SITE_ERROR_OR_TIMEOUT",
    "note": "Wave 2 official-domain acquisition (https://www.gcebodi.ac.in): SITE_ERROR_OR_TIMEOUT. Detail: HOME https://www.gcebodi.ac.in: URLError: <urlopen error timed out>"
  },
  {
    "collegeCode": "5017",
    "dimension": "placementCohorts",
    "gapCode": "ONLY_NON_NIRF_PDF",
    "note": "Wave 2 official-domain acquisition (https://www.aucermd.edu.in): ONLY_NON_NIRF_PDF."
  },
  {
    "collegeCode": "5022",
    "dimension": "placementCohorts",
    "gapCode": "ONLY_NON_NIRF_PDF",
    "note": "Wave 2 official-domain acquisition (https://auucedgl.ac.in/): ONLY_NON_NIRF_PDF."
  },
  {
    "collegeCode": "5901",
    "dimension": "placementCohorts",
    "gapCode": "NO_PDF_LINK_ON_PROBED_PAGE",
    "note": "Wave 2 official-domain acquisition (https://accet.ac.in): NO_PDF_LINK_ON_PROBED_PAGE."
  },
  {
    "collegeCode": "1014",
    "dimension": "placementCohorts",
    "gapCode": "ONLY_NON_NIRF_PDF",
    "note": "Wave 3 official-domain acquisition (https://www.aucet.in): ONLY_NON_NIRF_PDF."
  },
  {
    "collegeCode": "1111",
    "dimension": "placementCohorts",
    "gapCode": "INACCESSIBLE_SSL",
    "note": "Wave 3 official-domain acquisition (https://www.rajalakshmi.edu.in): INACCESSIBLE_SSL. Detail: HOME https://www.rajalakshmi.edu.in: URLError: <urlopen error [SSL: CERTIFICATE_VERIFY_FAILED] certificate verify failed"
  },
  {
    "collegeCode": "1112",
    "dimension": "placementCohorts",
    "gapCode": "INACCESSIBLE_SSL",
    "note": "Wave 3 official-domain acquisition (https://www.rmd.ac.in): INACCESSIBLE_SSL. Detail: HOME https://www.rmd.ac.in: URLError: <urlopen error [SSL: CERTIFICATE_VERIFY_FAILED] certificate verify failed: unable "
  },
  {
    "collegeCode": "1113",
    "dimension": "placementCohorts",
    "gapCode": "INACCESSIBLE_SSL",
    "note": "Wave 3 official-domain acquisition (https://www.rmkec.ac.in): INACCESSIBLE_SSL. Detail: HOME https://www.rmkec.ac.in: URLError: <urlopen error [SSL: CERTIFICATE_VERIFY_FAILED] certificate verify failed: unabl"
  },
  {
    "collegeCode": "1120",
    "dimension": "placementCohorts",
    "gapCode": "INACCESSIBLE_SSL",
    "note": "Wave 3 official-domain acquisition (https://www.velammal.edu.in): INACCESSIBLE_SSL. Detail: HOME https://www.velammal.edu.in: URLError: <urlopen error [SSL: TLSV1_ALERT_INTERNAL_ERROR] tlsv1 alert internal error "
  },
  {
    "collegeCode": "1122",
    "dimension": "placementCohorts",
    "gapCode": "PDF_DOWNLOAD_FAILED",
    "note": "Wave 3 official-domain acquisition (https://www.velhightech.com): PDF_DOWNLOAD_FAILED. Detail: PDF_DL https://velhightech.com/placement-broucher2026.pdf: ValueError: Exceeded max_bytes (10000000)"
  },
  {
    "collegeCode": "1304",
    "dimension": "placementCohorts",
    "gapCode": "NO_PDF_LINK_ON_PROBED_PAGE",
    "note": "Wave 3 official-domain acquisition (https://www.srmeaswari.ac.in): NO_PDF_LINK_ON_PROBED_PAGE."
  },
  {
    "collegeCode": "1414",
    "dimension": "placementCohorts",
    "gapCode": "SITE_ERROR_OR_TIMEOUT",
    "note": "Wave 3 official-domain acquisition (https://www.psvpec.in): SITE_ERROR_OR_TIMEOUT. Detail: HOME https://www.psvpec.in: URLError: <urlopen error timed out>"
  },
  {
    "collegeCode": "1422",
    "dimension": "placementCohorts",
    "gapCode": "ONLY_NON_NIRF_PDF",
    "note": "Wave 3 official-domain acquisition (https://www.srmvalliammai.ac.in): ONLY_NON_NIRF_PDF. Detail: PDF_MAGIC https://srmvalliammai.ac.in/wp-content/uploads/2025/10/mandatory_disclosure_2025_26.pdf: not %PDF (128899 B)"
  },
  {
    "collegeCode": "1442",
    "dimension": "placementCohorts",
    "gapCode": "INACCESSIBLE_SSL",
    "note": "Wave 3 official-domain acquisition (https://www.princedrkvasudevan.com): INACCESSIBLE_SSL. Detail: HOME https://www.princedrkvasudevan.com: URLError: <urlopen error [SSL: CERTIFICATE_VERIFY_FAILED] certificate verify fa"
  },
  {
    "collegeCode": "2025",
    "dimension": "placementCohorts",
    "gapCode": "NO_PDF_LINK_ON_PROBED_PAGE",
    "note": "Wave 3 official-domain acquisition (https://www.aurcc.ac.in): NO_PDF_LINK_ON_PROBED_PAGE."
  },
  {
    "collegeCode": "2329",
    "dimension": "placementCohorts",
    "gapCode": "ONLY_NON_NIRF_PDF",
    "note": "Wave 3 official-domain acquisition (https://www.rathinamtechnicalcampus.com/): ONLY_NON_NIRF_PDF."
  },
  {
    "collegeCode": "2618",
    "dimension": "placementCohorts",
    "gapCode": "NON_ENGINEERING_NIRF_PDF",
    "note": "Wave 3 official-domain acquisition (https://www.sonatech.ac.in): NON_ENGINEERING_NIRF_PDF. Detail: PDF_DL https://sonatech.ac.in/assets/documents/mandatory/Revised Student Feedback Questionnaire.pdf: HTTPError: HTTP Err"
  },
  {
    "collegeCode": "2702",
    "dimension": "placementCohorts",
    "gapCode": "ONLY_NON_NIRF_PDF",
    "note": "Wave 3 official-domain acquisition (https://bitsathy.ac.in): ONLY_NON_NIRF_PDF."
  },
  {
    "collegeCode": "2706",
    "dimension": "placementCohorts",
    "gapCode": "INACCESSIBLE_SSL",
    "note": "Wave 3 official-domain acquisition (https://www.drmcet.ac.in): INACCESSIBLE_SSL. Detail: HOME https://www.drmcet.ac.in: URLError: <urlopen error [SSL: CERTIFICATE_VERIFY_FAILED] certificate verify failed: unab"
  },
  {
    "collegeCode": "2710",
    "dimension": "placementCohorts",
    "gapCode": "INACCESSIBLE_HTTP_308",
    "note": "Wave 3 official-domain acquisition (http://www.kce.ac.in): INACCESSIBLE_HTTP_308. Detail: HOME http://www.kce.ac.in: HTTPError: HTTP Error 308: Permanent Redirect"
  },
  {
    "collegeCode": "2711",
    "dimension": "placementCohorts",
    "gapCode": "NO_PDF_LINK_ON_PROBED_PAGE",
    "note": "Wave 3 official-domain acquisition (https://www.kongu.ac.in): NO_PDF_LINK_ON_PROBED_PAGE."
  },
  {
    "collegeCode": "2718",
    "dimension": "placementCohorts",
    "gapCode": "ONLY_NON_NIRF_PDF",
    "note": "Wave 3 official-domain acquisition (https://www.skcet.ac.in): ONLY_NON_NIRF_PDF."
  },
  {
    "collegeCode": "2719",
    "dimension": "placementCohorts",
    "gapCode": "SITE_ERROR_OR_TIMEOUT",
    "note": "Wave 3 official-domain acquisition (https://www.srec.ac.in): SITE_ERROR_OR_TIMEOUT. Detail: HOME https://www.srec.ac.in: URLError: <urlopen error [Errno 11001] getaddrinfo failed>"
  },
  {
    "collegeCode": "2743",
    "dimension": "placementCohorts",
    "gapCode": "SITE_ERROR_OR_TIMEOUT",
    "note": "Wave 3 official-domain acquisition (https://www.dsce.ac.in): SITE_ERROR_OR_TIMEOUT. Detail: HOME https://www.dsce.ac.in: RemoteDisconnected: Remote end closed connection without response"
  },
  {
    "collegeCode": "3019",
    "dimension": "placementCohorts",
    "gapCode": "ONLY_NON_NIRF_PDF",
    "note": "Wave 3 official-domain acquisition (https://www.ucep.edu.in): ONLY_NON_NIRF_PDF."
  },
  {
    "collegeCode": "3021",
    "dimension": "placementCohorts",
    "gapCode": "ONLY_NON_NIRF_PDF",
    "note": "Wave 3 official-domain acquisition (http://aucepkt.edu.in): ONLY_NON_NIRF_PDF."
  },
  {
    "collegeCode": "4020",
    "dimension": "placementCohorts",
    "gapCode": "ONLY_NON_NIRF_PDF",
    "note": "Wave 3 official-domain acquisition (https://www.auttvl.ac.in): ONLY_NON_NIRF_PDF."
  },
  {
    "collegeCode": "4955",
    "dimension": "placementCohorts",
    "gapCode": "ONLY_NON_NIRF_PDF",
    "note": "Wave 3 official-domain acquisition (https://www.francisxavier.ac.in): ONLY_NON_NIRF_PDF."
  },
  {
    "collegeCode": "4967",
    "dimension": "placementCohorts",
    "gapCode": "ONLY_NON_NIRF_PDF",
    "note": "Wave 3 official-domain acquisition (https://www.svccollege.ac.in): ONLY_NON_NIRF_PDF."
  },
  {
    "collegeCode": "4971",
    "dimension": "placementCohorts",
    "gapCode": "NO_PDF_LINK_ON_PROBED_PAGE",
    "note": "Wave 3 official-domain acquisition (https://www.sxcce.edu.in): NO_PDF_LINK_ON_PROBED_PAGE."
  },
  {
    "collegeCode": "5010",
    "dimension": "placementCohorts",
    "gapCode": "INACCESSIBLE_SSL",
    "note": "Wave 3 official-domain acquisition (https://www.autmdu.in): INACCESSIBLE_SSL. Detail: HOME https://www.autmdu.in: URLError: <urlopen error [SSL: CERTIFICATE_VERIFY_FAILED] certificate verify failed: certifi"
  },
  {
    "collegeCode": "5910",
    "dimension": "placementCohorts",
    "gapCode": "INACCESSIBLE_HTTP_403",
    "note": "Wave 3 official-domain acquisition (https://www.psnacet.edu.in/): INACCESSIBLE_HTTP_403. Detail: HOME https://www.psnacet.edu.in/: HTTPError: HTTP Error 403: Forbidden"
  },
  {
    "collegeCode": "5986",
    "dimension": "placementCohorts",
    "gapCode": "INACCESSIBLE_SSL",
    "note": "Wave 3 official-domain acquisition (https://www.vcet.ac.in): INACCESSIBLE_SSL. Detail: HOME https://www.vcet.ac.in: URLError: <urlopen error [SSL: CERTIFICATE_VERIFY_FAILED] certificate verify failed: Hostna"
  }
]);
