# M11-T04B-01 — Governed Institutional Data Foundation Verification Report

- **Milestone:** `M11 — TNEA Domain Intelligence & Practical Decision Support`
- **Task ID:** `M11-T04B-01`
- **Plan Acceptance:** `ACCEPT_WITH_SCOPE_CLARIFICATIONS` (`2026-12-23`, GCT Coimbatore `2005` promoted to Wave 1; GCE Srirangam `3465` moved to Wave 2)
- **Accepted Baseline SHA:** `02a979b055fbdddcff8b2be85cac9e472e3158f5` (`feat/m11-t04-college-branch-comparison`)
- **Accepted T04 Runtime SHA:** `94d7400bed5d4f45b4c7cdd05001160e65d823ec`
- **Implementation Branch:** `feat/m11-t04b-college-intelligence`
- **Owner Decision (`2026-12-23`):** `OWNER_ACCEPTED` (Accepted baseline for Combined Execution Cycle 2: `T04B-02 + T04B-03 + T04B-04`.)
- **Status:** `OWNER_ACCEPTED` (`e0d8cecc5fa5005daa78d3e97de2b87017967aa9`; unmerged, undeployed; `M11-T05` not started)

---

## 1. Deliverables & Architecture Reuse

Implemented purely as modular, offline-verifiable TypeScript contracts alongside existing `src/m4/` and `src/m5/` registries — **zero** new database, chatbot, or parallel RAG architecture:

| File | Role | Reused Existing Infrastructure |
| --- | --- | --- |
| [`src/m5/institutional-types.ts`](../../src/m5/institutional-types.ts) | `GovernedInstitutionalProfile`, `GovernedClaim<T>`, `PlacementOutcomeCohort`, `FeeStructureRecord`, `InstitutionalSourceManifest`, `FieldCoverageMatrixRow`, `BranchProfileInheritanceRef` (`INSTITUTION`, `DEPARTMENT`, `PROGRAMME`, `PROGRAMME_VARIANT` scopes; 13 institutional dimensions; `authorityTier` distinct from `verificationStatus`) | `ProgrammeFundingType`, `ProgrammeMediumType`, `ProgrammeFormatType` from `src/mentor/governed-admission-retrieval.ts` |
| [`src/m5/institutional-cohort.ts`](../../src/m5/institutional-cohort.ts) | Objective cumulative Waves `1` (`25`), `2` (`50`), `3` (`100`) canonical registries + `getInstitutionalResearchWave()` + `WAVE_1_PROMOTION_RECORD` | `COHORT_300_METADATA` & `HISTORICAL_OBSERVATIONS` held-college exclusion (`1516` excluded) |
| [`src/m5/institutional-validation.ts`](../../src/m5/institutional-validation.ts) | Source manifest validation (blocks competitor/review/forum domains, enforces SHA-256 & ISO dates), claim provenance & display gates (fail-closed for `CONFLICT_HELD`/`EXPIRED_NEEDS_REFRESH`/`UNKNOWN`), placement cohort compatibility (blocks institution→department inference, highest-package substitution, placed+higherStudy > graduating), fee variant governance (blocks uniform-fee assumptions on dual-variant colleges), field-level coverage matrix (`VERIFIED`, `INSTITUTION_REPORTED`, `UNKNOWN`, `CONFLICTED`, `EXPIRED`, `NOT_APPLICABLE`), and `resolveBranchProfileInheritance()` | `APPROVED_BRANCH_COPY`, `describeProgrammeVariant()`, `COHORT_300_METADATA`, `HISTORICAL_OBSERVATIONS` |
| [`src/m4/approved-college-fields.ts`](../../src/m4/approved-college-fields.ts) | Non-mutating `normalizeAutonomyStatus()`, `extractMultiUrlCandidates()`, and `auditApprovedMetadataHygiene()` | Existing SHA-256 verified M4/SF-02 CSV registry (zero CSV mutation; all existing holds preserved) |
| [`tests/m5/m11-t04b-01-institutional-foundation.test.ts`](../../tests/m5/m11-t04b-01-institutional-foundation.test.ts) | Contract, provenance, hold/expiry, placement cohort, fee variant, metadata hygiene, branch inheritance, and 300-college empty-profile validation tests using explicitly flagged **synthetic fixtures** (`isSyntheticFixture: true`) | Registered in `package.json` canonical `test` script (`68` files) |

---

## 2. Wave 1 Cohort Adjustment (`GCT 2005` Promoted)

- **Promoted to Wave 1:** `2005` — Government College of Technology, Coimbatore (`avg26=176.93`, `2,173` non-held allotments, `10` offerings, verified website `www.gct.ac.in`).
- **Moved to Wave 2 (lowest-ranked Wave 1 Government college under the objective rule):** `3465` — Government College of Engineering, Srirangam, Tiruchirappalli (`avg26=153.86`, `978` non-held allotments, `6` offerings).
- **Resulting Wave 1 (`25` colleges):** Exact balance preserved (`U:5, A:3, G:6, C:3, S:8`), all `6` dual-variant colleges (`1, 2, 4, 2006, 2007, 5008`) retained, `14` distinct districts, `49,804` non-held allotments (`14.1%`, up from `13.7%`). Wave 2 (`50` cumulative, `36` districts) and Wave 3 (`100` cumulative, `38` districts, `100%` of non-held public/aided/university colleges) unchanged in size.

---

## 3. Metadata Hygiene Evidence (Non-Mutating, Hold-Preserving)

| Finding | Audited State in SHA-256 Verified M4/SF-02 Registry | Action Taken in `T04B-01` |
| --- | --- | --- |
| College `4967` district | `district: null`, `districtRaw: null`, `districtHeld: true` (`HOLD: SOURCE_STATUS_CONFLICTING`) | **Hold preserved** (no unverified district guessed) |
| College `4` (MIT Chromepet) website | `display: "www.annauniv.edu/www.mitindia.edu"`, `status: "MULTI_URL_UNSPLIT"`, `href: null` (`printedPage: 4, pdfPage: 45`) | **Hold preserved**; `extractMultiUrlCandidates()` surfaces `["www.annauniv.edu", "www.mitindia.edu"]` for human verification during `T04B-02` |
| College `5924` website | `display: "www:ganapathyeng.edu.in"`, `status: "MALFORMED_SOURCE_STRING"`, `href: null` (`printedPage: 412, pdfPage: 453`) | **Hold preserved** (no silent typo rewrite) |
| Colleges `1301`, `1424`, `1510`, `1516`, `2345`, `2776` | Missing website + existing `IDENTITY_DIFFERENCE` / `SOURCE_STATUS_NEEDS_REVIEW` / `PREVIOUS_YEAR_HEADER` holds | **Holds preserved intact** |
| Lowercase autonomy `"yes"` | `7` colleges across full M4 registry (`1110, 1401, 1442, 2338, 2346, 2635, 2717`) | Normalized safely via `normalizeAutonomyStatus()` (`true`/`false`/`null`) without mutating verified CSVs |

---

## 4. Verification Results

- **Focused `T04B-01` Suite (`tests/m5/m11-t04b-01-institutional-foundation.test.ts`):** `4/4 PASS` (synthetic fixtures explicitly marked `isSyntheticFixture: true`, clearly distinguished from approved institutional facts; all `300` governed college codes validated with empty profiles reporting `UNKNOWN` across all `13` dimensions).
- **Existing `T04` Generalization Audit (`scripts/m11_t04_generalization_audit.mts`):** `PASS` (`exit 0`, `0` fabrications).
- **Full Canonical Offline Serial Regression (`package.json` `68` files, `--test-concurrency=1`):** `581/581 PASS` (`0` failed, `0` cancelled, `0` skipped).
- **Strict TypeScript (`npm.cmd run typecheck`):** `PASS` (`0` errors).
- **Documentation & Diff Hygiene (`npm.cmd run check:docs`, `git diff --check`):** `PASS` (`5 living files, 263 local links, 0 credential patterns`).
- **Scope & Restrictions Verified:** Zero Wave 1 ingestion started; no `T04B-02`/`T04B-03`; no deterministic eligibility or historical dataset changes; `docs/planning/m11_held_out_benchmark_v1.json` untouched/unread; no live Gemini calls; unmerged, undeployed; `M11-T05` not started.
