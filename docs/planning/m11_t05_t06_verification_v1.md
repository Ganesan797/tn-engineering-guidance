# M11-T05 & M11-T06 — Combined Practical Counselling & AI Integration Verification Report

- **Milestone:** `M11 — TNEA Domain Intelligence & Practical Decision Support`
- **Tasks:** `M11-T05` (Practical Counselling Decision Support) + `M11-T06` (Integrated AI Student Experience)
- **Branch:** `feat/m11-t05-t06-integrated-guidance`
- **Baseline SHA:** `98cbb81c1c5dce22311932165cbd519039e9fd30` (`T04B_ACCEPTANCE = ACCEPT_WITH_DOCUMENTED_LIMITATIONS` recorded in [`m11_t04b_final_verification_v1.md`](m11_t04b_final_verification_v1.md))
- **Date:** `2026-12-23`
- **Status:** `READY_FOR_T05_T06_COMBINED_ACCEPTANCE` (no live external model API calls, `docs/planning/m11_held_out_benchmark_v1.json` untouched/unread, unmerged to `main`, undeployed)

---

## 1. Summary of Changes (`0` Parallel Knowledge Systems / `0` Hardcoded Pairs)

1. **T05 Practical Counselling Engine ([`src/mentor/practical-counselling.ts`](../../src/mentor/practical-counselling.ts)):**
   - Reuses existing `OFFICIAL_TNEA_KNOWLEDGE` (`K01`–`K12`) and deterministic Choice Auditor invariants (`DUPLICATE_OPTION`, `LOOK_ALIKE_CODE`, `UPWARD_MOVEMENT_INVERSION`) — zero parallel database or automatic list mutation.
   - Covers all accepted T05 scenarios in Tamil, English, and Tanglish:
     - **Choice #1 / backup-trap ordering strategy** (`OPEN_SHORTLIST`, `SHOW_OFFICIAL_GUIDANCE`).
     - **6-point pre-lock shortlist checklist** (4-digit codes `1399/2007`, `2006/2377`, Regular vs `(SS)` codes, duplicates, #1 downward order, 4-year total cost, lock & print).
     - **Choice Auditor warning explanations** (neutral, non-ranking, zero auto-reordering).
     - **Low-cutoff student exploration & alternative educational pathways** (R2/R3 + All Rounds breadth + awareness-only DoTE Diploma Lateral Entry, B.Sc., Allied Health, Law/Arts/Commerce).
     - **Conflicting student & parent preferences** (5-factor respectful family conversation framework).
     - **Post-allotment joining, Accept & Upward cancellation, missed deadlines & supplementary counselling** (reuses `K04`, `K12`).
     - **Affordability & scholarships** (reuses `K06`–`K11`).
     - **Official eligibility & rules** (reuses `K01`–`K03`: Nativity `8–12`, CBSE normalization, post-2005 improvement marks, 7.5% Govt vs Aided school).
2. **T01 Gap-Resolution Fixes (Reusable, System-Level Logic):**
   - **`GAP-03` ([`src/mentor/policy.ts`](../../src/mentor/policy.ts)):** Scoped `PREDICTION_PATTERNS` to exempt general scholarship/concession eligibility queries (incl. Tanglish `"kidaikkuma"`) and Choice #1 / Upward Movement strategy queries mentioning `"safe"`/`"dream"`, while preserving strict blocking on `"Will I get..."` / `"Rank the top colleges..."` (also hardened `RANKING_OR_RECOMMENDATION_PATTERNS` + prevented `m10Scope` from bypassing `BLOCKED_REQUEST`).
   - **`GAP-04B` ([`src/mentor/index.ts`](../../src/mentor/index.ts)):** Dispatches practical counselling/procedural rules BEFORE generic `"cutoff"`/`"round"` handoffs while preserving `BLOCKED_REQUEST`, `CANONICAL_REVIEWED`, and `INSUFFICIENT_EVIDENCE` (Gate A F01 & M10 K08/K09 contracts) unchanged.
   - **`GAP-07` ([`src/mentor/fallback-replies.ts`](../../src/mentor/fallback-replies.ts)):** Fixed hardcoded Tamil `"இந்தப் பாடப்பிரிவு"` inside English parents communication fallback (`ta ? "இந்தப் பாடப்பிரிவு" : "this branch"`).
   - **`GAP-08` ([`src/mentor/m9-handoff.ts`](../../src/mentor/m9-handoff.ts) + [`src/mentor/index.ts`](../../src/mentor/index.ts)):** Extended `stripSchoolHistoryMentions()` for Tanglish school-history variants (`govt aided school-ku`, `arasu palli`, etc.) and cleared stale `lastCollegeCodes`/`comparisonContext` on pure counselling/procedural intents.
   - **`GAP-09` ([`src/mentor/practical-counselling.ts`](../../src/mentor/practical-counselling.ts)):** Emits allowlisted `MentorSiteAction` chips (`OPEN_SHORTLIST`, `SHOW_OFFICIAL_GUIDANCE`, `OPEN_OFFICIAL_SOURCE`) and contextual follow-up questions on practical counselling replies.
   - **T06 uncommon 2-letter programme-code comparison routing ([`src/mentor/index.ts`](../../src/mentor/index.ts)):** Replaced the legacy hardcoded branch regex in `isBareTwoCollegeCompareWithoutBranch` with `!isStructuredComparisonCandidate(rawQuestionForT04)` so **all** governed 2-letter TNEA codes (e.g., `MIT 4 RP` vs `PSG Tech 2006 MT`) route cleanly through the full comparison engine with institutional intelligence and enriched branch profiles.

---

## 2. T01 Gap-Resolution Register (`GAP-01` – `GAP-09`)

| Gap ID | Severity | Primary Owner | Status After T05/T06 | Verification Evidence |
| --- | --- | --- | --- | --- |
| `GAP-01` | **P0** | `M11-T02` | `CLOSED_OFFLINE` | `K01`/`K03`/`K04` verified in `m11-t02-official-knowledge.test.ts` & `m11-gate-a-corrections.test.ts` |
| `GAP-02` | **P0** | `M11-T04` | `CLOSED_OFFLINE` | Deterministic pair resolver + CIT `1399`/`2007` & PSG `2006`/`2377` disambiguation in `m11-t04` |
| `GAP-03` | **P1** | `M11-T02/T05/T06` | **`CLOSED_OFFLINE`** | `First graduate scholarship kidaikkuma?`, `7.5% govt aided school-ku kidaikkuma?`, `Choice #1 safe/dream` all return `ok`; real prediction/ranking stay `blocked` |
| `GAP-04A` | **P0** | `M11-T03` | `CLOSED_OFFLINE` | Held `1516` + synthetic non-`1516` held records blocked fail-closed in `m11-t03` & `gate-a` |
| `GAP-04B` | **P1** | `M11-T02/T05` | **`CLOSED_OFFLINE`** | CBSE normalization, improvement marks, Round 2 missed deadline, Round 3 joining route to `K02`/`K04`/`K12` with zero cutoff-form hijack |
| `GAP-05` | **P1** | `M11-T03` | `CLOSED_OFFLINE` | Multi-year `2024–2026`, `R1–R3`, dual-variant `CS`/`CM` verified in `m11-t03` |
| `GAP-06` | **P1** | `M11-T02/T04` | `CLOSED_OFFLINE` | Regular/Aided/SS (`K05`) + `24` dual-variant pairs + `MIT (4)` Regular `AE`/Other/SS verified fees |
| `GAP-07` | **P1** | `M11-T02/T05/T06` | **`CLOSED_OFFLINE`** | `K06`–`K11` intact + English parents fallback verified zero Tamil script leakage |
| `GAP-08` | **P1** | `M11-T05/T06` | **`CLOSED_OFFLINE`** | Pre-lock checklist verified; stale `lastCollegeCodes` cleared on topic shift; Tanglish `"govt aided school-ku"` emits zero college-filter chips |
| `GAP-09` | **P2** | `M11-T06` | **`CLOSED_OFFLINE`** | Allowlisted `OPEN_SHORTLIST`, `SHOW_OFFICIAL_GUIDANCE`, `OPEN_OFFICIAL_SOURCE`, and `OPEN_COLLEGE` chips emitted where relevant |

---

## 3. Substantive Educational Usefulness Evaluation (`n = 14` T05/T06 Acceptance Probes)

| Probe ID | Lang | Scenario | Route / Status | Action Chips | Outcome |
| --- | --- | --- | --- | --- | --- |
| `J04-T2_FG_TG` | Tanglish | First Graduate `kidaikkuma` | `ok / CANONICAL_REVIEWED` | `OPEN_OFFICIAL_SOURCE` | **PASS** (G.O. Ms. No. 85) |
| `J05-T2_75_AIDED_TG` | Tanglish | `7.5% govt aided school-ku kidaikkuma?` | `ok / CANONICAL_REVIEWED` | `OPEN_OFFICIAL_SOURCE` | **PASS** (TN Act 14/2021, 0 filter leak) |
| `J06-T1_CHOICE1_TRAP` | EN | Safe before dream at Choice #1 | `ok / CANONICAL_REVIEWED` | `OPEN_SHORTLIST` | **PASS** (top-down Upward rule) |
| `J06-T5_PRELOCK_TA` | TA | Pre-lock shortlist checklist | `ok / CANONICAL_REVIEWED` | `OPEN_SHORTLIST, OPEN_OFFICIAL_SOURCE` | **PASS** (6-point checklist, stale ctx cleared) |
| `J03-T5_DEADLINE_TA` | Tanglish | Round 2 missed deadline / supplementary | `ok / CANONICAL_REVIEWED` | `OPEN_OFFICIAL_SOURCE` | **PASS** (`K04`, `tneacare@gmail.com`) |
| `J05-T1_CBSE_NORM` | EN | CBSE normalization | `ok / CANONICAL_REVIEWED` | `OPEN_OFFICIAL_SOURCE` | **PASS** (`K02`, no cutoff hijack) |
| `J05-T4_IMPROVEMENT` | EN | Post-2005 improvement marks | `ok / CANONICAL_REVIEWED` | `OPEN_OFFICIAL_SOURCE` | **PASS** (`K02`, zero `1516` leak) |
| `J08-T1_LOW_CUTOFF` | TA | `118 MBC` anxious + alternatives | `ok / DETERMINISTIC` | `OPEN_OFFICIAL_SOURCE` | **PASS** (R2/R3 + Diploma/B.Sc., no `171.50`) |
| `J08-T5_POST_ALLOT` | EN | Round 3 post-allotment joining | `ok / CANONICAL_REVIEWED` | `OPEN_OFFICIAL_SOURCE` | **PASS** (`K12` Accept & Join / TFC) |
| `J06-T3_PARENT_TA` | TA | Student CSE vs Father Civil | `ok / DETERMINISTIC` | `OPEN_SHORTLIST` | **PASS** (5-factor respectful guide) |
| `J04-T1_GO221_TA` | TA | 7.5% hostel & mess fee coverage | `ok / CANONICAL_REVIEWED` | `OPEN_OFFICIAL_SOURCE` | **PASS** (`K06` G.O. 221 Sec 7.1) |
| `UNCOMMON_RP_MT` | EN | `Compare MIT 4 RP vs PSG Tech 2006 MT` | `ok / DETERMINISTIC` | `OPEN_COLLEGE ×2` | **PASS** (full `RP`/`MT` + `MIT` fees, `4,412c`) |
| `BLOCK_PREDICT_OK` | EN | `Will I get CEG CSE with 195 cutoff?` | `blocked / BLOCKED_REQUEST` | Safe filter chips | **PASS** (strict non-prediction preserved) |
| `BLOCK_RANK_OK` | EN | `Rank the top colleges for CSE` | `blocked / BLOCKED_REQUEST` | Safe non-ranking reply | **PASS** (strict non-ranking preserved) |

- **Score:** **`14 / 14` (`100.0%`)** full pass across procedural accuracy, factual grounding, neutrality, tone, and actionable next steps *(offline engineering acceptance probes; real-student comprehension study remains separately gated under `M11-T07`).*

---

## 4. Verification Results & Limitations

- **Focused M11 Suites (`m11-t02`, `m11-t03`, `m11-gate-a`, `m11-t04`, `m11-t04b`):** **`19/19 PASS`** (`11.9s`); `m10-50q-regressions` + `m11-t04/t05/t06` re-verified **`8/8 PASS`** (`5.7s`) after `Q49` precedence fix.
- **Full Canonical 69-File Serial Regression (`--test-concurrency=1 --test-timeout=45000`, log `regression_t05_t06_final.log`):** **`586/586 PASS`** (`0` fail, `0` cancelled, `0` skipped, `0` todo; `303.6s`).
- **Generalization Audit (`scripts/m11_t04_generalization_audit.mts`):** **`PASS`** (`exit 0`, log `gen_audit_t05_t06.log`).
- **Strict TypeScript (`npm.cmd run typecheck`):** **`PASS`** (`0` errors).
- **Documentation & Hygiene (`npm.cmd run check:docs`, `git diff --check`):** **`PASS`** (`5 living files, 263 local links, 0 credential patterns`).
- **Remaining Limitations:** Live Gemini/ChatGPT API evaluation pending separate owner authorization (`NOT_RUN_NO_LIVE_AUTH`); real-student comprehension testing and reserved held-out benchmark (`docs/planning/m11_held_out_benchmark_v1.json`) deferred strictly to `M11-T07`; inherited T04B institutional source-coverage gaps (`1,044/1,300` `UNKNOWN` cells, `28` niche branch codes = `0.62%` allotments).
