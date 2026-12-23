# M11-T04B — College Intelligence & Institutional Knowledge Enrichment Plan (V1)

- **Milestone:** `M11 — TNEA Domain Intelligence & Practical Decision Support`
- **Task ID:** `M11-T04B`
- **Mode:** `RESEARCH_AND_IMPLEMENTATION_PLANNING` (no full-scale ingestion or runtime implementation authorized yet)
- **Accepted Baseline SHA:** `94d7400bed5d4f45b4c7cdd05001160e65d823ec` (`feat/m11-t04-college-branch-comparison`, `M11-T04 = OWNER_ACCEPTED` with documented verification limitations)
- **Reproducible T04 Audit Preserved:** [`scripts/m11_t04_generalization_audit.mts`](../../scripts/m11_t04_generalization_audit.mts)
- **Plan Status:** `OWNER_ACCEPTED` (`2026-12-23`, `ACCEPT_WITH_SCOPE_CLARIFICATIONS` — GCT Coimbatore `2005` promoted to Wave 1; GCE Srirangam `3465` moved to Wave 2; exact `25`/`50`/`100` wave counts retained.)
- **Accepted Baseline SHA:** `02a979b055fbdddcff8b2be85cac9e472e3158f5` (`feat/m11-t04-college-branch-comparison`)
- **Implementation Branch:** `feat/m11-t04b-college-intelligence` (`T04B-01` foundation implemented; full Wave 1 ingestion not yet started)

> **Mission Boundary:** Equip students and parents with verified institutional facts (affordability, hostel, accreditation, placement/higher-study cohorts, labs, connectivity) and deeper bilingual branch-career guidance so they can compare options independently. Never rank colleges, assign Tier 1/Tier 2 labels, guarantee admission/employment, or replace deterministic authority with LLM claims.

---

## 1. Existing Capability & Data Coverage Assessment

Audited directly on `94d7400bed5d4f45b4c7cdd05001160e65d823ec`:

| Existing Asset / Module | Current Governed Coverage | Reusable Role in `M11-T04B` |
| --- | --- | --- |
| `src/m5/cohort-metadata.ts` (`COHORT_300_METADATA`) | `300` colleges (`UNIVERSITY`: `5`, `CONSTITUENT`: `16`, `GOVERNMENT`: `14` [`1516` held], `AIDED`: `3`, `SFC`: `262`); `38` TN districts + `1` empty held district (`4967`) | Canonical college code registry, aliases, district, institution type |
| `src/m4/approved-college-fields.ts` (SF-02 / M4 booklet census) | `300` entries backed by SHA-256 verified CSVs from `Information_about_colleges_2026.pdf`; `292` `VERIFIED_BOOKLET_URL`, `1` `MULTI_URL_UNSPLIT`, `1` `MALFORMED_SOURCE_STRING`, `6` `NONE` (`noHref`: `4`, `1301`, `1424`, `1510`, `1516`, `2345`, `2776`, `5924`); `8` metadata fields (`address`, `taluk`, `pincode`, `website`, `phone_fax`, `email`, `autonomous_status`, `minority_status`) populated for `291`–`294` colleges (`182` `"Yes"` + `5` `"yes"` autonomous, `106` `"No"`, `7` missing) | Base identity, address, contact, autonomy, minority status & verified website provenance (zero duplication) |
| `src/m5/historical-data.ts` (`HISTORICAL_OBSERVATIONS`) | `2,628` governed offerings across `110` unique programme codes; `71,930` observations (`2024`–`2026`, `R1`–`R3`, General & `7.5%`, `218` held; `354,389` non-held allotments); `6` dual-variant colleges (`1, 2, 4, 2006, 2007, 5008`; `24` Regular/SS pairs) | Demand metrics, programme availability, variant tracking, held-data governance |
| `src/m4/branch-copy.ts` (`APPROVED_BRANCH_COPY`) | `41` released bilingual profiles covering `40/110` governed programme codes (`328,748 / 354,389` = `92.8%` of non-held allotments) | General branch educational foundation (Anna Univ R2025 affiliated scope) |
| `src/mentor/official-tnea-knowledge.ts` | `K01`–`K12` bilingual official rules (post-Gate-A & D1 verified) | Fee concessions, `7.5%` G.O. 221, Regular/Aided/SS (`K05`), affordability checklist (`K11`) |
| `src/mentor/governed-admission-retrieval.ts` | Multi-dimensional `describeProgrammeVariant()` & `formatProgrammeVariantTag()`; exact year/round/quota/category retrieval | Deterministic historical + variant evidence adapter |
| `src/mentor/college-branch-comparison.ts` | Neutral 6-part bilingual comparator (`C01`–`C07`), shared `isStructuredComparisonCandidate()`, multi-turn context continuity | Primary integration surface for institutional facts + branch-career intelligence |
| `src/mentor/index.ts`, `output-validator.ts`, `policy.ts` | Authoritative Mentor orchestration, grounding packets, prose/action validators, strict privacy boundary | Preserves LLM explanation-only contract & zero PII leakage |

---

## 2. Institutional Information Gap Register

| Gap ID | Missing / Incomplete Information | Current State in Repo | Impact on Student Decisions | Priority |
| --- | --- | --- | --- | --- |
| `IG-01` | Tuition & additional institutional fees (per funding variant & year) | Not stored (explicitly `UNKNOWN` in `T04`) | Families cannot estimate 4-year affordability before counselling | `P0` |
| `IG-02` | Hostel availability, capacity, hostel fee & mess expenses | Not stored | Rural/outstation students cannot separate tuition vs. living costs | `P0` |
| `IG-03` | Placement & higher-study outcomes (NIRF / official reports) | Not stored | Students rely on rumours or marketing "highest package" banners | `P0` |
| `IG-04` | Accreditation & validity (NAAC grade/cycle, NBA programme-level validity) | Not stored | Students cannot verify programme-specific quality accreditation or fee slabs | `P1` |
| `IG-05` | Establishment year, institutional history & campus connectivity (bus/rail/airport) | Partially covered (`address`/`taluk`/`pincode` only) | Students evaluating commute/day-scholar vs. hostel lack basic context | `P1` |
| `IG-06` | Department-level labs, research centres, industry MoUs & internships | Not stored | Students cannot assess practical hands-on learning beyond branch name | `P1` |
| `IG-07` | Technical clubs, innovation cells & student development | Not stored | Weak visibility into co-curricular skill-building opportunities | `P2` |
| `IG-08` | Existing M4/SF-02 hygiene defects | `4967` district empty (`districtHeld: true`); `8` colleges lack verified single `href` (incl. `4` MIT); `"Yes"` vs. `"yes"` autonomy casing | Minor gaps affecting direct links, filtering & autonomy rendering | `P1` |
| `IG-09` | Missing branch profiles (`70/110` programme codes) & structured career-path metadata | `242` offerings / `25,641` allotments (`7.2%`) lack released profiles (`CB`, `AE`, `AL`, `VL`, `CA`, `GI`, `IB`, `PR`, `AO`, `CY`, etc.) | Students comparing emerging or specialized branches see missing-profile notices | `P0` |

---

## 3. Proposed 100-College Research Cohort (3 Cumulative Waves)

**Objective Selection Criteria (NO subjective Tier 1 / Tier 2 rankings):**
1. **Institution-type completeness:** Include **100%** of non-held `UNIVERSITY` (`5/5`), `AIDED` (`3/3`), `GOVERNMENT` (`13/13`; `1516` remains excluded/held), and `CONSTITUENT` (`16/16`) institutions by Wave 3 (`37` public/aided/university institutions total), plus `63` `SFC` institutions.
2. **Dual-variant coverage:** All `6` dual-variant Regular/SS colleges (`1, 2, 4, 2006, 2007, 5008`; `24` pairs) prioritized in Wave 1.
3. **Geographic distribution:** Wave 1 spans `15` districts; Wave 2 spans `36` districts; Wave 3 covers all **`38` Tamil Nadu districts** (excluding empty held district on `4967`).
4. **Historical student demand & admission preference:** Ranked deterministically within each type/district bucket by 2026 General Academic mean observed provisional minimum mark and total 2024–2026 non-held allotment volume.
5. **Programme diversity & official source readiness:** Prioritizes colleges with `VERIFIED_BOOKLET_URL` (`99/100` in Wave 3; exception: `4` MIT Chromepet, whose official URL must be resolved during `T04B-01`).

| Wave | Cumulative Count | Composition (`U` / `A` / `G` / `C` / `S`) | Districts Covered | Non-Held Allotments Covered | Share of `354,389` |
| --- | --- | --- | --- | --- | --- |
| **Wave 1** | **`25`** | `5` / `3` / `6` / `3` / `8` | `14` | `49,804` | `14.1%` |
| **Wave 2** (`+25`) | **`50`** | `5` / `3` / `13` / `9` / `20` | `36` | `75,414` | `21.3%` |
| **Wave 3** (`+50`) | **`100`** | `5` / `3` / `13` / `16` / `63` | `38` | `164,866` | `46.5%` |

*(Remaining `199` non-held `SFC` colleges remain eligible for Wave 4 expansion using the same data contract without schema changes; `1516` remains excluded while held.)*

### Canonical College Codes by Wave

- **Wave 1 (`25` colleges — `U:5, A:3, G:6, C:3, S:8`):**
  `1, 2, 3, 4, 5, 1013, 1026, 1211, 1399, 1432, 1450, 2005, 2006, 2007, 2377, 2603, 2615, 2709, 2712, 2739, 2764, 4023, 4974, 5008, 5012`
  *(Owner-approved promotion `2026-12-23`: GCT Coimbatore `2005` [avg26 `176.93`, allotments `2,173`] promoted into Wave 1; lowest-ranked Wave 1 Government college under the objective rule — GCE Srirangam `3465` [avg26 `153.86`, allotments `978`] — moved to Wave 2. Preserves exact `25` colleges, `U:5/A:3/G:6/C:3/S:8` balance, and all `6` dual-variant colleges.)*
- **Wave 2 Additions (`+25` → `50` cumulative — `G:+7, C:+6, S:+12`):**
  `1015, 1137, 1321, 1520, 1605, 2343, 2369, 2607, 2622, 2656, 2705, 3016, 3018, 3464, 3465, 3801, 3803, 3805, 3908, 4024, 4960, 5009, 5017, 5022, 5901`
- **Wave 3 Additions (`+50` → `100` cumulative — `C:+7, S:+43`):**
  `1014, 1111, 1112, 1113, 1118, 1120, 1122, 1128, 1210, 1216, 1219, 1304, 1306, 1307, 1309, 1311, 1317, 1414, 1419, 1422, 1442, 2025, 2329, 2618, 2702, 2706, 2710, 2711, 2718, 2719, 2725, 2729, 2736, 2743, 2750, 2751, 3011, 3019, 3021, 3819, 3830, 4020, 4955, 4962, 4967, 4971, 4994, 5010, 5910, 5986`
  *(`4967` retains `districtHeld: true` until officially verified.)*

---

## 4. Reusable Governed Institutional Data Contract

Designed to sit alongside existing `src/m4/` and `src/m5/` registries using canonical `collegeCode` + `programmeCode` keys (zero duplication of existing SF-02/M5 fields):

```ts
export type EvidenceAuthorityTier =
  | "GOVT_VERIFIED"        // TNEA/DoTE, Fee Fixation Committee, G.O.s, Anna Univ, NAAC, NBA
  | "REGULATORY_SUBMITTED" // NIRF institutional DCS submission (self-submitted, audited portal)
  | "INSTITUTION_REPORTED" // Official college website, annual report, brochure, hostel notice
  | "UNKNOWN";

export type ClaimVerificationStatus =
  | "VERIFIED_APPROVED"
  | "VERIFIED_WITH_SCOPE_LIMIT"
  | "CONFLICT_HELD"
  | "EXPIRED_NEEDS_REFRESH"
  | "UNKNOWN";

export interface GovernedClaim<T> {
  readonly value: T | null; // null when unknown — never coerce to 0 or ""
  readonly scope: "INSTITUTION" | "DEPARTMENT" | "PROGRAMME";
  readonly academicYear: string;           // e.g. "2025-26"
  readonly authorityTier: EvidenceAuthorityTier;
  readonly verificationStatus: ClaimVerificationStatus;
  readonly sourceId: string;
  readonly sourceUrl: string;
  readonly sourceTitle: string;
  readonly locator: string;                // page / table / section / PDF anchor
  readonly retrievedAt: string;            // ISO date
  readonly lastVerifiedAt: string;         // ISO date
  readonly validUntil?: string | null;     // e.g. NAAC/NBA accreditation expiry
  readonly limitations?: string;
}

export interface PlacementOutcomeCohort {
  readonly scope: "INSTITUTION_UG_4YR" | "INSTITUTION_UG_5YR" | "DEPARTMENT" | "PROGRAMME";
  readonly graduatingYear: string;         // e.g. "2023-24"
  readonly graduatingStudentCount: number | null;
  readonly placedStudentCount: number | null;
  readonly medianSalaryInr: number | null; // NEVER "highest package"
  readonly higherStudyCount: number | null;
  readonly note: string;
}

export interface FeeStructureRecord {
  readonly programmeCode: string | null;   // null only if institution-wide uniform rule verified
  readonly fundingVariant: "REGULAR" | "AIDED" | "SELF_SUPPORTING" | "SELF_FINANCING" | "UNKNOWN";
  readonly academicYear: string;
  readonly tuitionInrPerYear: number | null;
  readonly additionalInstitutionalFeesInrPerYear: number | null;
  readonly hostelFeeInrPerYear: number | null;
  readonly messExpenseInrPerYear: number | null;
  readonly feeBasis: "GOVT_QUOTA_NON_ACCREDITED" | "GOVT_QUOTA_ACCREDITED" | "INSTITUTION_CIRCULAR" | "UNKNOWN";
  readonly applicableSchemesNote: string;  // references K06/K07/K10 without guaranteeing awards
}

export interface GovernedInstitutionalProfile {
  readonly collegeCode: string;            // FK -> COHORT_300_METADATA
  readonly establishedYear: GovernedClaim<number>;
  readonly institutionalHistory: GovernedClaim<{ ta: string; en: string }>;
  readonly autonomyValidity: GovernedClaim<{ isAutonomous: boolean; validUntil: string | null }>;
  readonly connectivity: GovernedClaim<{ nearestRailwayKm?: number | null; transitNotesTa: string; transitNotesEn: string }>;
  readonly accreditation: readonly GovernedClaim<{ body: "NAAC" | "NBA"; gradeOrStatus: string; programmeCode?: string }>[];
  readonly feeStructures: readonly GovernedClaim<FeeStructureRecord>[];
  readonly hostelInfo: GovernedClaim<{ availableForBoys: boolean | null; availableForGirls: boolean | null; noteTa: string; noteEn: string }>;
  readonly placementCohorts: readonly GovernedClaim<PlacementOutcomeCohort>[];
  readonly academicCurriculumRef: readonly GovernedClaim<{ department: string; programmeCode?: string; regulation: string; syllabusUrl: string }>[];
  readonly labsAndResearch: readonly GovernedClaim<{ ta: string; en: string }>[];
  readonly industryAndInternships: readonly GovernedClaim<{ ta: string; en: string }>[];
  readonly clubsAndStudentDev: readonly GovernedClaim<{ ta: string; en: string }>[];
  readonly evidencedStrengths: readonly GovernedClaim<{ ta: string; en: string }>[];
  readonly knownLimitations: readonly { ta: string; en: string }[];
}
```

**Strict Placement & Affordability Governance Rules:**
- **Placement cohorts:** Always keep `graduatingStudentCount`, `placedStudentCount`, `medianSalaryInr`, `higherStudyCount`, `graduatingYear`, and `scope` together. Never compare incompatible cohorts (`UG 4-Year` vs. `UG 5-Year`, or different graduation years). Never surface `"highest package"` as typical salary. Never infer department-level outcomes from institution-wide NIRF data.
- **Fees:** Separate tuition, funding variant (`Regular`/`Aided`/`SS`/`SFC`), additional institutional fees, hostel fee, mess expenses, and applicable government concessions (`K06`/`K07`/`K10`). Never assume all programmes at one college have identical fees (especially dual-variant colleges). Unknown values stay `null` (`UNKNOWN`).

---

## 5. Authoritative Source Collection & Verification Methodology

### Representative Official Source Availability Checks (Executed `2026-12-23`)

| Source Category | Official Portal / Document | Feasibility Check Result | Authority Tier |
| --- | --- | --- | --- |
| TNEA / DoTE Brochures & Seat Matrix | `https://www.tneaonline.org/` (`Information_about_colleges_2026.pdf`) | **AVAILABLE** — already ingested (`2024`–`2026` SHA-256 verified) | `GOVT_VERIFIED` |
| TN Fee Fixation Committee | `https://www.tndte.gov.in/` (Committee on Fixation of Fee, 2024–2027 block) | **AVAILABLE** — statutory fee caps published (non-accredited vs. accredited baseline; college-specific revisions via DoTE PDFs) | `GOVT_VERIFIED` |
| NIRF Official Submissions | `https://www.nirfindia.org/` (Engineering DCS 2024/2025 PDFs verified for Anna Univ, SSN, PSG Tech) | **AVAILABLE** — structured tables (`UG 4-Year` / `5-Year` graduating, placed, median salary, higher studies) | `REGULATORY_SUBMITTED` |
| NAAC Accreditation | `http://www.naac.gov.in/` | **AVAILABLE** — institutional grade & cycle validity lookup | `GOVT_VERIFIED` |
| NBA Accreditation | `https://www.nbaind.org/` | **AVAILABLE** — programme-level UG/PG Tier I/II accreditation status & validity | `GOVT_VERIFIED` |
| Anna University Regulations & Syllabus | `https://cac.annauniv.edu/` (R2025 Revised 1 affiliated PDFs) | **AVAILABLE** — already used for 41 released M4 branch profiles | `GOVT_VERIFIED` |
| Official College Websites (SF-02) | `292/300` verified URLs (`99/100` in Wave 3) | **AVAILABLE** — annual reports, autonomous syllabi, hostel/fee circulars, labs, clubs | `INSTITUTION_REPORTED` |

*Forbidden as authoritative factual sources:* Competitor portals (`tneahelp.in`, `tneaguide.in`, `tneacutoff.com`), student review aggregators (`Shiksha`, `Collegedunia`, `Careers360`), social forums (`Reddit`, `Quora`, YouTube). Marketing claims on college websites (e.g., `"100% placement"`, `"No. 1 college"`) are rejected or stripped to strictly verifiable facts.

### 9-Stage Ingestion & Verification Pipeline

1. **Source Discovery:** Resolve official URLs from `approved-college-fields.ts` + statutory registries (`nirfindia.org`, `naac.gov.in`, `nbaind.org`, `tndte.gov.in`, `cac.annauniv.edu`).
2. **Document Acquisition:** Fetch & archive immutable snapshots with SHA-256 hash + retrieval date (never commit copyrighted third-party binaries; store manifests/URLs/locators).
3. **Extraction:** Semi-automated structured extraction (PDF table parsing for NIRF DCS / DoTE fee tables; manual or assisted extraction for unstructured college HTML/PDFs).
4. **Normalization:** Map every entity to canonical `collegeCode` / `programmeCode`; normalize currency to annual INR (`number | null`), dates to ISO `YYYY-MM-DD`, autonomy casing (`"Yes"`/`"yes"` → `boolean`).
5. **Duplicate Detection:** Key claims by `(collegeCode, scope, programmeCode, claimType, academicYear, sourceId)`.
6. **Conflict Resolution:** Priority order: `GOVT_VERIFIED` > `REGULATORY_SUBMITTED` > `INSTITUTION_REPORTED`. Material numeric conflicts (e.g., fee circular vs. DoTE cap, or conflicting placement counts) enter **`CONFLICT_HELD`** — never silently averaged or overwritten.
7. **Claim-Level Verification:** Independent second-pass verification for all numeric fields (fees, hostel, placement counts, median salary, validity dates).
8. **Approval & Hold Workflow:** Only `VERIFIED_APPROVED` / `VERIFIED_WITH_SCOPE_LIMIT` enter runtime JSON artifacts; `CONFLICT_HELD` and `EXPIRED_NEEDS_REFRESH` fail closed in Mentor responses.
9. **Freshness & Annual Updates:** Trigger scheduled annual review each May–June (pre-TNEA cycle) for fee circulars, accreditation expiry (`validUntil`), and new NIRF releases; flag stale entries as `EXPIRED_NEEDS_REFRESH`.

---

## 6. Branch & Career Intelligence Enrichment Plan

**Current Audit (`APPROVED_BRANCH_COPY` vs. `HISTORICAL_OBSERVATIONS`):**
- `41` released bilingual profiles cover **`40/110`** governed programme codes (`328,748 / 354,389` = **`92.8%`** of non-held allotments).
- **`70/110` programme codes** (`242` offerings, `25,641` allotments = **`7.2%`**) lack a released profile.

**Three-Tier Enrichment Strategy (Zero Duplication):**
1. **Variant Inheritance (`0` duplicate profiles needed):** Self-Supporting `(SS)` and Tamil-medium variants (`CM`, `EM`, `IM`, `CN`, `EY`, `XM`, `XC`) inherit the base branch's educational profile (`CS`, `EC`, `IT`, `CE`, `EE`, `ME`) while **always** displaying their distinct variant tag via `formatProgrammeVariantTag()` and `K05` funding caveat.
2. **Priority New Bilingual Profiles (Top missing standalone codes covering >70% of missing allotments):**
   - **Priority A:** `CB` (`58` offerings / `4,811` allotments — CSBS), `AE` (`27` / `2,350` — Aeronautical), `AL` (`12` / `2,251` — AI & ML), `VL` (`5` / `141` + `EL` `3` / `254` — VLSI Design), `CJ` (`6` / `618` — Integrated 5-Yr M.Tech CSE).
   - **Priority B:** `PR` (`3` / `458` — Production, resolving T04 D5 gap!), `CY` (`3` / `585` — Cyber Security), `IB` (`3` / `570` — Industrial Biotech), `GI` (`3` / `388` — Geo Informatics), `CA` (`4` / `261` — CSE AI), `AO` (`3` / `196` — Aerospace), `EA` (`3` / `184` — Adv. Comm. Tech).
3. **Structured Career & Learning Attributes (Added to all profiles, TA + EN):**
   - What students study & typical core subjects (clearly scoped to Anna Univ R2025 affiliated syllabus vs. autonomous variation)
   - Maths, physics & computing emphasis indicators (qualitative, non-discouraging)
   - Typical labs, projects & practical skills developed
   - Broad industry sectors, typical entry-level career pathways, higher-study options (M.E./M.Tech, GATE, MS, MBA, public-sector exams), emerging technologies, and matching interests/learning preferences
   - **Strict boundary:** Zero employment guarantees, zero predicted salaries, zero college-specific syllabus assumptions for autonomous institutions.

---

## 7. Mentor Integration Design

**Zero parallel architecture:** No new database, vector store, or separate chatbot. Reuse:
- Governed static TypeScript/JSON dataset module (e.g., `src/m5/institutional-profiles.ts`) with SHA-256 manifest verification mirroring `gate_a_cycles_manifest_v1.json`.
- `buildCollegeBranchComparison()` (`src/mentor/college-branch-comparison.ts`) enriched dynamically with:
  1. Verified institutional profile claims (fees, hostel, accreditation, placement cohort with exact year/scope, connectivity) — falling back honestly to `UNKNOWN` when missing or held.
  2. Enriched branch & career profile + variant tag (`describeProgrammeVariant`).
  3. Existing T03 historical allotment records (exact `sourceTitle` & `locator`).
  4. Existing non-sensitive student preferences (`interests`, `budget` concern, `commute`).
- **Deterministic vs. LLM Responsibility:**
  - **Deterministic TypeScript:** Canonical identities, numerical fees/cutoffs/placement counts/median salaries, accreditation validity, held/expired gates, cohort compatibility checks, privacy filtering.
  - **Authorized LLM (when enabled):** Synthesizes calm, balanced Tamil/English/Tanglish trade-off explanations *strictly from* the grounded deterministic packet — never inventing numbers, declaring a winner, or seeing student marks/community.

---

## 8. Implementation Task Breakdown & Dependencies

| Sub-Task | Scope | Depends On | Key Deliverable |
| --- | --- | --- | --- |
| `T04B-01` | Finalize data contract, SHA-256 manifest loader, validator & hygiene fixes (`4967` district check, `4` MIT URL resolution, autonomy casing) | Owner acceptance of T04B Plan | `src/m5/institutional-types.ts`, loader & unit tests |
| `T04B-02` | **Wave 1 (`25` colleges)** authoritative data collection, NIRF/NAAC/NBA/DoTE fee extraction, conflict audit & bilingual summaries | `T04B-01` | Verified Wave 1 JSON + claim provenance manifest |
| `T04B-03` | Branch & career enrichment (Priority A/B missing profiles incl. `PR`, `CB`, `AE`, `AL`, `VL` + structured career metadata for existing `41` profiles) | `T04B-01` | Enriched bilingual branch-career registry |
| `T04B-04` | Reusable integration into `buildCollegeBranchComparison()`, Mentor grounding packet, `output-validator.ts` & deterministic fallback | `T04B-02`, `T04B-03` | Integrated T04B runtime + privacy/grounding tests |
| `T04B-05` | **Wave 2 (`50` cumulative)** & **Wave 3 (`100` cumulative)** college expansion using proven T04B-01/02 pipeline | `T04B-04` (validated on Wave 1) | Verified Wave 2 & Wave 3 manifests |
| `T04B-06` | Dual-seed generalization audit (extending `scripts/m11_t04_generalization_audit.mts`), claim-level spot-check & owner acceptance gate | `T04B-04`, `T04B-05` | T04B Verification Report (ready for `M11-T05`/`T06`) |

---

## 9. Verification & Measurable Acceptance Criteria

1. **Claim-level source verification:** `100%` of populated factual fields carry valid `sourceId`, `sourceUrl`, `sourceTitle`, `locator`, `academicYear`, `authorityTier`, `verificationStatus`, and `lastVerifiedAt`; `0` competitor/review/forum sources.
2. **Independent numerical accuracy:** `100%` exact match on audited sample of tuition, hostel, accreditation validity, graduating/placed counts, median salary, and higher-study counts against archived primary PDFs; `0` highest-package substitutions.
3. **Freshness & cohort safety:** `0` expired/conflicted/held claims surfaced as current facts; `0` cross-cohort placement comparisons or department-from-institution inferences.
4. **Generalization beyond pilot colleges:** Seeded generated comparisons (2 independent seeds, >=100 core + >=30 end-to-end Mentor invocations) cover colleges across all `5` institution types and `38` districts beyond GCT/PSG/CEG/MIT.
5. **Multilingual, metamorphic & continuity checks:** Tamil, English, and Tanglish paraphrases, same-branch/different-branch comparisons, variant toggles, and missing/conflicting/held responses pass with `0` ranking verdicts and `0` fabrications.
6. **Privacy & grounding:** `0` student marks, cutoffs, or community values persisted in `comparisonContext` or sent to LLM provider payloads; `0` identifiable student data collected.
7. **Educational usefulness:** Structured bilingual trade-offs & career guidance reviewed by owner against the existing M11 rubric (no claim of exhaustive natural-language coverage).
8. **Regression gates:** Full canonical serial offline regression (`package.json` suite), strict `typecheck`, `check:docs`, and `git diff --check` all `PASS`.

---

## 10. Estimated Research Effort, Operational Cost & Maintenance

| Phase | Estimated Effort | Recurring Infra Cost | Notes |
| --- | --- | --- | --- |
| `T04B-01` (Contract + hygiene fixes) | `1–2` engineering days | `₹0` | Static governed JSON/TS in repo |
| `T04B-02` (Wave 1: `25` colleges) | `4–6` research/verification days (~`1.5–2 hrs/college`) | `₹0` | Public official PDFs/portals; human review of ambiguous claims |
| `T04B-03` (Branch/career enrichment) | `3–4` engineering/content days (incl. Tamil review) | `₹0` | `12` Priority A/B profiles + career fields on `41` existing profiles |
| `T04B-04` (Mentor/T04 integration + tests) | `2–3` engineering days | `₹0` | Reuses existing T04 comparator & validator |
| `T04B-05` (Wave 2 `+25` & Wave 3 `+50`) | `10–15` research/verification days (~`1.2–1.5 hrs/college` after tooling reuse) | `₹0` | Semi-automated NIRF/NAAC/NBA extraction |
| `T04B-06` (Audit & owner gate) | `1–2` engineering days | `₹0` | Offline verification; live Gemini remains separately authorized |
| **Annual Maintenance** | `3–5` days/year (May–June pre-TNEA refresh) | `₹0` | Re-verify fee circulars, expired NAAC/NBA validity, latest NIRF DCS |

**Total Estimated Effort (Waves 1–3 complete):** ~`21–32` focused working days (phased cleanly so Wave 1 delivers high-impact value immediately after `~10–15` days). **Additional recurring cloud/database cost:** `₹0`.

---

## 11. Planning Restrictions Confirmed

- No full-scale ingestion, runtime code changes, dataset changes, or eligibility changes executed during this planning task.
- `docs/planning/m11_held_out_benchmark_v1.json` not read or executed; no live Gemini calls; no merge, deployment, access change, or `M11-T05` start.
