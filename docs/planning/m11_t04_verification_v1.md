# M11-T04 — College and Branch Comparison Verification Report

- **Milestone:** `M11 — TNEA Domain Intelligence & Practical Decision Support`
- **Task ID:** `M11-T04`
- **Priority:** `P0` (All ten M11 gaps remain mandatory P0 release requirements.)
- **Accepted Gate A / T03 Runtime Baseline SHA:** `e1ef22c8f4debe1e36254eac064de87615abb88f`
- **Acceptance Handover Baseline SHA:** `f268d7b05d466a8d018feb52a7ba6ae4d412db26` (`feat/m11-t03-governed-admission-data`)
- **Implementation Branch:** `feat/m11-t04-college-branch-comparison`
- **Status:** `READY_FOR_OWNER_ACCEPTANCE` (Unmerged, undeployed; `M11-T05` not started.)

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

## 4. Verification Results & Limitations

- **Focused M11-T04 Suite (`tests/mentor/m11-t04-college-branch-comparison.test.ts`):** `3/3 PASS` (covering `C01`–`C07`, `M11-J01-T1/T2/T3`, `M11-J07-T3`, CIT ambiguity, incompatible quota/community dimensions, held `1516` & synthetic non-`1516` `4~EC`, multi-turn swaps/reset, and mock-provider privacy payload capture).
- **Existing M9/M11 Compatibility:** `m9-generic-coverage.test.ts` (`6/6`), `m9-practical-guidance.test.ts` (`6/6`), `m11-t02`, `m11-t03`, `m11-gate-a` all `PASS`.
- **Full Offline Serial Regression (`node --test --test-concurrency=1 <all 67 test files>`):** `577/577 PASS` (`0` failures, `0` skipped, `0` assertions weakened).
- **Strict TypeScript (`npm.cmd run typecheck`):** `PASS` (`0` errors).
- **Documentation & Diff Hygiene (`npm.cmd run check:docs`, `git diff --check`):** `PASS`.
- **Frozen Evidence & Held-Out Benchmark:** Untouched (`docs/planning/m11_held_out_benchmark_v1.json` never read or executed).
- **Known Limitations:** Live Gemini evaluation not authorized/run in T04; physical-device student comprehension validation pending (`M11-T07`); counselling choice ordering and affordability planning remain `M11-T05`; final UI/presentation integration remains `M11-T06`.
