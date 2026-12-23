# M11-T04 — College and Branch Comparison Verification Report

- **Milestone:** `M11 — TNEA Domain Intelligence & Practical Decision Support`
- **Task ID:** `M11-T04`
- **Priority:** `P0` (All ten M11 gaps remain mandatory P0 release requirements.)
- **Accepted Gate A / T03 Runtime Baseline SHA:** `e1ef22c8f4debe1e36254eac064de87615abb88f`
- **Acceptance Handover Baseline SHA:** `f268d7b05d466a8d018feb52a7ba6ae4d412db26` (`feat/m11-t03-governed-admission-data`)
- **Implementation Branch:** `feat/m11-t04-college-branch-comparison`
- **Accepted Implementation Candidate SHA:** `94d7400bed5d4f45b4c7cdd05001160e65d823ec`
- **Owner Decision (`2026-12-23`):** `ACCEPT_WITH_DOCUMENTED_VERIFICATION_LIMITATIONS` (`TASK_STATUS = OWNER_ACCEPTED`; unmerged, undeployed; `M11-T04B` planning authorized before `M11-T05`.)
- **Status:** `OWNER_ACCEPTED` (Reproducible audit preserved at [`scripts/m11_t04_generalization_audit.mts`](../../scripts/m11_t04_generalization_audit.mts).)

---

## 1. Comparison Capability Coverage (`C01`–`C07`) & Architecture Reuse

Implemented in [`src/mentor/college-branch-comparison.ts`](../../src/mentor/college-branch-comparison.ts) and integrated into [`src/mentor/index.ts`](../../src/mentor/index.ts), [`src/mentor/types.ts`](../../src/mentor/types.ts), and [`src/m5/cohort-metadata.ts`](../../src/m5/cohort-metadata.ts), reusing existing architecture with zero parallel RAG, database, or separate chatbot:

| Capability | Coverage & Reused Modules | Verification Status |
| --- | --- | --- |
| `C01` — Same branch across colleges | GCT (`2005`) CSE vs PSG Tech (`2006`) CSE, CEG (`1`) ECE vs MIT (`4`) ECE, Govt Mechanical vs Private Mechanical, PSG Tech (`2006`) vs PSG iTech (`2377`) distinct institutions. Reuses `COHORT_300_METADATA` & `getApprovedCollegeFields` (verified websites). | `PASS` |
| `C02` — Different branches (same college & general) | GCT ECE vs EEE, Mechanical vs Production, Biotechnology vs Biomedical. Reuses 41 released bilingual profiles in `src/m4/branch-copy.ts` and explicitly separates general branch education from Autonomous institution syllabi. | `PASS` |
| `C03` — Different colleges & different branches | GCT ECE vs PSG Tech Mechanical, CEG Civil vs MIT Automobile, `M11-J01-T1` (CEG Mechanical vs CIT Coimbatore CSE in Tamil), Govt EEE vs Private CSE. Separates college-level, branch-level, and neutral trade-offs without picking a winner. | `PASS` |
| `C04` — Regular, Aided & Self-Supporting `(SS)` | `M11-J01-T2` (`CEG` `CS` vs `CM (SS)` in Tanglish), `M11-J07-T3` (`MIT` `4~CS` vs `4~CM (SS)`). Reuses T02 `K05` + T03 `getDualVariantOfferings` + `retrieveGovernedHistoricalRecords`. Never assumes identical fees, faculty, or placements. | `PASS` |
| `C05` — Historical admission comparison | Reuses T03 `retrieveGovernedHistoricalRecords` across `2024`–`2026`, `R1`–`R3`/`ALL`, `GENERAL_ACADEMIC` & `GOVT_SCHOOL_7_5`, all 7 communities. Preserves exact `sourceTitle` & `locator`, distinguishes derived provisional minimum marks from unavailable official closing cutoffs, flags incompatible quota/community dimensions without combining, and excludes held records (`1516` and synthetic non-`1516` `4~EC`). | `PASS` |
| `C06` — Practical college information | Displays verified district, institution type, programme availability, and SF-02b normalized official website (`getApprovedCollegeFields`). Explicitly discloses unverified fees/hostel/mess/transport/labs/placements and provides a 4-item verification checklist. | `PASS` |
| `C07` — Student-centred comparison | Relates options neutrally to student interests, preferred subjects, hands-on learning style, budget/affordability, and commute without selecting a winner; blocks/neutralizes `#1 best` ranking and guarantee requests. | `PASS` |

---

## 2. Identity Resolution, Continuity & 6-Part Bilingual Presentation

- **Canonical identity & ambiguity:** Added Tamil CIT aliases (`CIT கோயம்புத்தூர்`, `CIT கோவை`, `CIT சென்னை`) in [`src/m5/cohort-metadata.ts`](../../src/m5/cohort-metadata.ts) while keeping bare `CIT` ambiguous (`1399` Chennai vs. `2007` Coimbatore clarification). College-only historical comparisons still require explicit programme clarification (preserving Gate A `F02` — zero silent `CS` defaults).
- **Multi-turn continuity (`M9SearchState.comparisonContext`):** Persists only non-sensitive governed option codes (`collegeCode`, `branchCode`, `institutionType`) across turns in `MentorSessionStore`:
  1. Turn 1: `"Compare GCT CSE vs PSG Tech CSE"` → `2005~CS` vs `2006~CS`.
  2. Turn 2 (college swap): `"Instead of PSG Tech, compare with CIT Coimbatore"` → `2005~CS` vs `2007~CS`.
  3. Turn 3 (branch swap): `"What about ECE instead of CSE?"` → `2005~EC` vs `2007~EC`.
  4. Turn 4 (single-option follow-up): `"Tell me more about the second option"` → `2007~EC` focus.
  5. Turn 5 (topic reset): `"Do I need a Nativity Certificate..."` → clears comparison context and routes to T02 `K01`.
- **6-part mobile-friendly structure:** (1) Options compared → (2) Key differences → (3) Verified comparison facts → (4) Balanced trade-offs → (5) Unknown / unverified checklist → (6) Practical next steps, rendered concisely in Tamil and English without oversized tables or repetitive walls of text (reusing existing mobile-verified Mentor chat UI).

---

## 3. Gap Traceability (`GAP-02` & `GAP-06`)

| Gap ID | Priority | T04 Status | Verified Evidence | Remaining Downstream Dependencies |
| --- | --- | --- | --- | --- |
| `GAP-02` | `P0` | `IMPLEMENTED_DETERMINISTICALLY_PENDING_T05_T07_INTEGRATION` | `M11-J01-T1` (CEG Mech vs CIT Coimbatore CSE), `M11-J01-T3` (PSG Tech `2006` vs PSG iTech `2377`), CIT ambiguity (`1399` vs `2007`), C01–C03 comparisons, and multi-turn swaps verified (`0` external LLM calls). | Broad intent-routing integration (`M11-T05`), UI polish (`M11-T06`), and live/held-out gate (`M11-T07`). |
| `GAP-06` | `P0` | `IMPLEMENTED_DETERMINISTICALLY_PENDING_T05_T07_INTEGRATION` | `M11-J01-T2` (`CEG CS` vs `CM (SS)`), `M11-J07-T3` (`MIT 4:CS` vs `4:CM` exact historical comparison), T02 `K05` + T03 dual-variant integration verified (`0` fabricated fees/outcomes). | Remaining non-comparison routing/presentation integration in `M11-T05`/`M11-T06` and final `M11-T07` verification. |

---

## 4. Generalization & Source Integrity Corrections (`D1`–`D5`)

Baseline before correction cycle: `1d7c417a0502f6d5dc14366b91329a3bd7aef548`. All five confirmed audit findings were resolved through reusable, data-driven implementations with zero benchmark-specific hardcoded exceptions:

| Finding | Correction Implemented | Reused / Modified Files | Verification |
| --- | --- | --- | --- |
| `D1` — Official knowledge integrity | Audited `K01`–`K12` and duplicate runtime content (`faq-registry.ts`, `router.ts`). Removed unverified `UMIS` / `Nodal Officer` workflow claims from `K09` (Tamil Pudhalvan) and `"college scholarship nodal officer"` / `"உதவித்தொகை ஒருங்கிணைப்பாளர்"` role claims from `K10` (Post-Matric), disclosing unverified application workflows and maintaining Tamil/English equivalence. Aligned `TFC_FEE_REPORTING` in `faq-registry.ts` with `K12` (removed unverified `"within 5 days"` claim). | [`src/mentor/official-tnea-knowledge.ts`](../../src/mentor/official-tnea-knowledge.ts), [`src/mentor/faq-registry.ts`](../../src/mentor/faq-registry.ts), [`tests/mentor/m11-t02-official-knowledge.test.ts`](../../tests/mentor/m11-t02-official-knowledge.test.ts) | `PASS` (`N7`, `N7b`, `m11-t02`) |
| `D2` — General programme variant handling | Audited all `2,628` governed offerings (`(SS)`: 58, `(TAMIL MEDIUM)`: 24, `(TAMIL)`: 1, `(INTEGRATED 5 YEARS)`: 6, `(SANDWICH)`: 1). Replaced binary Regular/SS assumptions with multi-dimensional `describeProgrammeVariant()` + `formatProgrammeVariantTag()` separating funding (`SELF_SUPPORTING` / `REGULAR` / `AIDED_OR_REGULAR` / `SELF_FINANCING` / `UNKNOWN`), instruction medium (`TAMIL_MEDIUM` / `UNSPECIFIED`), and format (`INTEGRATED_5_YEARS` / `SANDWICH` / `STANDARD`). Shared across both retrieval and comparison rendering. | [`src/mentor/governed-admission-retrieval.ts`](../../src/mentor/governed-admission-retrieval.ts), [`src/mentor/college-branch-comparison.ts`](../../src/mentor/college-branch-comparison.ts) | `PASS` (`N6a`–`N6e`, all 24 dual-variant pairs) |
| `D3` — General intent recognition & routing | Exported canonical `detectM9ExplicitCollegeCodes()` recognizing arbitrary valid 1–4 digit `COHORT_300_METADATA` codes (Unicode-aware Tamil prefix support) while excluding bare admission years (`2020–2035`, including bare `"TNEA 2025"`), cutoffs, marks, rupees, and ranks. Exported shared `hasComparisonIntent()` and `isStructuredComparisonCandidate()` covering Tamil inflections (`ஒப்பிடு`, `ஒப்பிடுங்கள்`, `ஒப்பிட்டு`, `எது எதற்கு பொருந்தும்`, `இரண்டில்`, `தேர்ந்தெடுக்கலாம்`), English, and Tanglish. Recognized any governed 2-letter uppercase programme code offered at referenced college(s). Removed hardcoded `ECE/EEE` bypass and `1516`-only code shortcut. Prevented `m10Scope`, `COMPARISON_NEEDS_TWO_OPTIONS`, and generic `K05` FAQ from intercepting concrete structured comparisons. | [`src/mentor/m9-handoff.ts`](../../src/mentor/m9-handoff.ts), [`src/mentor/college-branch-comparison.ts`](../../src/mentor/college-branch-comparison.ts), [`src/mentor/index.ts`](../../src/mentor/index.ts) | `PASS` (`22/22` paraphrases, `36/36` E2E generated) |
| `D4` — General comparison continuity | Extended reusable comparison continuity to support replacing either Option A or Option B (college or programme), toggling Regular ↔ Self-Supporting `(SS)` variants via `getDualVariantOfferings()`, updating year/round admission dimensions while preserving unaffected options (non-sensitive `years`/`rounds` only — never marks or community), single-option focus, and clearing `comparisonContext` on early-exit topic resets. | [`src/mentor/college-branch-comparison.ts`](../../src/mentor/college-branch-comparison.ts), [`src/mentor/types.ts`](../../src/mentor/types.ts), [`src/mentor/index.ts`](../../src/mentor/index.ts) | `PASS` (`M5`–`M11`) |
| `D5` — Scenario-specific coupling cleanup | Removed pilot-college-only `and|or` clause splitting (now splits only when both sides resolve governed entities), removed hardcoded `1516` routing checks (`m9-handoff.ts` and `router.ts` now use generic `HISTORICAL_OBSERVATIONS.isCollegeHeld()`), removed hardcoded `ECE/EEE` bypass regex, and removed hardcoded `"PR"` branch educational summary (discloses missing approved profile honestly instead of inventing one). | [`src/mentor/college-branch-comparison.ts`](../../src/mentor/college-branch-comparison.ts), [`src/mentor/m9-handoff.ts`](../../src/mentor/m9-handoff.ts), [`src/mentor/router.ts`](../../src/mentor/router.ts), [`src/mentor/index.ts`](../../src/mentor/index.ts) | `PASS` (`m11-t04`, `audit`) |

---

## 5. Current Authoritative Source Inventory (Post-Gate-A + D1)

*(Frozen historical baseline snapshot in `docs/planning/m11_t01_baseline_assessment_report_v1.md` is preserved untouched.)*

| Source ID | Issuing Authority | Official URL | Applicable Year | Clause / Reference | Supported Claims & Units | Verification Status | Limitations |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `SRC-01` | Directorate of Technical Education (DoTE), Tamil Nadu / AICTE | `https://www.tneaonline.org/` | `2026-27` (verify future cycles) | TNEA 2026 Brochure — Nativity, Normalization/Improvement, Regular/Aided/SS, First Graduate (`G.O. 85`, pp. 11–12), PMSS/TFW (pp. 11–12), Post-Allotment Reporting (p. 14) | `K01`, `K02`, `K05`, `K07`, `K10`, `K11`, `K12` | `VERIFIED_FOR_2026` (`K10` `VERIFIED_WITH_ANNUAL_CHECK`; `K11` `VERIFIED_GENERAL_GUIDANCE`) | Exact scheme-specific application portals/workflows (`K10`) and exact college fee totals (`K11`) not independently verified; future years require annual check. |
| `SRC-02` | DoTE, Tamil Nadu | `https://www.tneaonline.org/` | `2026-27` (verify cycle schedule) | TNEA 2026 Counselling Instructions — Choice Filling, Allotment Confirmation & Upward Movement | `K04` | `VERIFIED_FOR_2026` | Cycle-specific round dates and confirmation window hours must be read from official notifications / allotment order. |
| `SRC-03` | DoTE Provisional Allotment PDFs (7 Gate A SHA-256 verified candidate files) | `src/m5/gate_a_cycles_manifest_v1.json` | `2024`–`2026` | Provisional Allotment Lists (`71,930` governed observations; `218` held; `1,298` ungoverned rejected) | `C05` historical retrieval (`Derived Provisional Allotment Minimum Mark`) | `VERIFIED_SHA256_GOVERNED` | Derived minimum provisional allotment marks are not official closing cutoffs; `2027+` unpublished; `1516` and held offerings fail closed. |
| `SRC-04` | Govt. of Tamil Nadu (Act No. 14/2021; `G.O. (Ms.) No. 221`, 15.11.2021) & DoTE | `https://www.tneaonline.org/` | `2026-27` (verify annual updates) | TNEA 2026 Brochure Section 7.1 — 7.5% Reservation & Tuition/Hostel/Development Fee Assistance | `K03`, `K06` | `VERIFIED_WITH_ANNUAL_CHECK` | Exact certificate formats/signing workflows (`K03`) and mess/counselling/unlisted expenses (`K06`) not assumed covered or verified here. |
| `SRC-05` | Social Welfare & Women Empowerment / Higher Education Dept., Govt. of Tamil Nadu | `https://www.tnsocialwelfare.tn.gov.in/`, `https://www.tn.gov.in/` | `2026-27` (verify current G.O. notifications) | Pudhumai Penn (`K08`) & Tamil Pudhalvan (`K09`) Guidelines (`Rs. 1,000/mo` DBT) | `K08`, `K09` | `VERIFIED_WITH_ANNUAL_CHECK` | Exact step-by-step application portals, nodal-officer workflows, and aided-school medium verification procedures are not independently verified against primary G.O. text here and require official verification. |

---

## 6. Verification Results & Reproducible Generalization Audit

- **Reproducible Audit Script:** [`scripts/m11_t04_generalization_audit.mts`](../../scripts/m11_t04_generalization_audit.mts) (`0` held-out benchmark reads, `0` live LLM calls, `0` fabrications across all runs):
  - **Original Seed (`20261223`):** `129/129 PASS` (`C01`: 25/25, `C02`: 20/20, `C03`: 20/20, `C04` all dual pairs: 24/24, `C05`: 40/40; `124` non-pilot colleges, `40` branches, all 5 institution types, `2024`–`2026`, `R1`–`R3`, both quotas, all 7 communities).
  - **Independent Second Seed (`20261299`):** `132/132 PASS` (`C01`: 30/30, `C02`: 25/25, `C03`: 25/25, `C04`: 12/12, `C05`: 40/40; `131` non-pilot colleges, `31` branches, all 5 institution types).
  - **End-to-End Generated (`explainWithMentorAsync`, seed `20261299`):** `36/36 PASS` (`38` distinct colleges, all 5 institution types, `0` fabrications).
  - **Paraphrases (12 original + 10 unseen TA/EN/Tanglish):** `22/22 PASS` (verified `2615~CS` `2025 R2 BC` and `2026 R2 BC` contain `0` observations and fail closed honestly with `NO_HISTORICAL_DATA`; bare `"TNEA 2025"` not misread as college `2025`).
  - **Metamorphic & Continuity (`M1`–`M11`):** `11/11 PASS` (symmetry, year/round/quota isolation, Tamil swap, EN swap to `2615`, replace first option, Regular→SS toggle, year update preserving options, single-option focus, early-exit topic reset).
  - **Negative, Variant, Official Knowledge & Privacy (`N1`–`N8`):** `14/14 PASS` (CIT/PSG ambiguity, invalid `9999`, held `1516` + synthetic non-`1516` hold, future `2027` fail-closed, all 5 variant categories `TAMIL_MEDIUM`/`(TAMIL)`/`INTEGRATED_5_YEARS`/`SANDWICH`/`UNCLASSIFIED`, `K08`/`K09`/`K10`/`TFC_FEE_REPORTING` clean, zero marks/community in `comparisonContext` and `0` provider calls).
- **Focused M11-T04 Suite (`tests/mentor/m11-t04-college-branch-comparison.test.ts`):** `3/3 PASS` (`PR` assertion updated to verify honest missing-profile disclosure).
- **Full Canonical Offline Serial Regression (`package.json` 67 test files, `--test-concurrency=1`):** `577/577 PASS` (`0` failed, `0` cancelled, `0` skipped).
- **Strict TypeScript (`npm.cmd run typecheck`):** `PASS` (`0` errors).
- **Documentation & Diff Hygiene (`npm.cmd run check:docs`, `git diff --check`):** `PASS` (`5 living files, 263 local links, 0 credential patterns`).
- **Frozen Evidence & Held-Out Benchmark:** Untouched (`docs/planning/m11_held_out_benchmark_v1.json` never read or executed).
- **Known Limitations:** Live Gemini evaluation not authorized/run in T04; physical-device student comprehension validation pending (`M11-T07`); counselling choice ordering and affordability planning remain `M11-T05`; final UI/presentation integration remains `M11-T06`; natural-language coverage is bounded by governed registries and deterministic intent patterns (not claimed exhaustive). Note: 7 non-canonical standalone test files outside `package.json`'s 67-file `test` list were not modified (pre-existing browser/legacy assertions outside T04 scope).
