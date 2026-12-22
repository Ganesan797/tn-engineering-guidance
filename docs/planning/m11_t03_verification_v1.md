# M11-T03 — Governed Admission Data Integration Verification Report & Independent Codex Review Pack (T02 + T03)

- **Milestone:** `M11 — TNEA Domain Intelligence & Practical Decision Support`
- **Task ID:** `M11-T03`
- **Task Priority:** `P0` (All ten M11 gaps remain P0 mandatory milestone acceptance requirements.)
- **Original M11 Main Baseline SHA:** `7913f24c19448309efb93b1b06ca1b761262c0e3` (`origin/main`)
- **Accepted T02 Implementation SHA:** `443c7001b3608d3b591df282f42d249e0ac9a3d0`
- **Accepted T02 Handover SHA:** `1065237c85e42ea50e6debcbb46627be49374b63` (`feat/m11-t02-official-knowledge`)
- **Cumulative Implementation Branch:** `feat/m11-t03-governed-admission-data`
- **Status:** `READY_FOR_INDEPENDENT_CODEX_REVIEW` (Unmerged, undeployed; `M11-T04` not started.)

---

## 1. Governed Admission Data Audit Reconciliation

Verified directly against [`src/m5/historical-data.ts`](../../src/m5/historical-data.ts), [`src/m5/gate_a_cycles_manifest_v1.json`](../../src/m5/gate_a_cycles_manifest_v1.json), and [`src/m5/cohort-metadata.ts`](../../src/m5/cohort-metadata.ts):

| Audited Dimension | Verified Value | Reconciliation Note |
| --- | --- | --- |
| Raw manifest records (`GATE_A_APPROVED_DATASETS`) | `73,228` | Matches M11-T01 audit across 2024, 2025, and 2026 Gate A JSON manifests |
| Registered governed observations (`HISTORICAL_OBSERVATIONS.getAll()`) | `71,930` | `2024: 21,684` · `2025: 24,609` · `2026: 25,637` (`1,298` ungoverned-offering rows rejected fail-closed) |
| Governed colleges (`COHORT_300_METADATA`) | `300` | Exact cohort-300 governed college directory |
| Governed programme offerings | `2,628` | Includes `58` Self-Supporting `(SS)` offerings and `24` same-college Regular/`(SS)` dual-variant pairs |
| Quota streams | `2` | `GENERAL_ACADEMIC`, `GOVT_SCHOOL_7_5` (strictly isolated) |
| Community categories | `7` | `OC`, `BC`, `BCM`, `MBC`, `SC`, `SCA`, `ST` |
| Counselling rounds | `3` | `ROUND_1`, `ROUND_2`, `ROUND_3` (individual rounds preserved; `ALL` never synthesizes a combined cutoff) |
| Held historical observations | `218` | College `1516` held; governance generalized to any held college or offering via `O(1)` indexed checks |

---

## 2. Root Causes Fixed (`GAP-04A` & `GAP-05`)

1. **`GAP-04A` — Held College Data Exposure (Mandatory P0 Governance Correction):**
   - **Root cause:** `buildM9DeterministicCollegePreview()` and `buildM9DirectoryGrounding()` in [`src/mentor/m9-handoff.ts`](../../src/mentor/m9-handoff.ts) iterated `COHORT_300_METADATA` without checking `HISTORICAL_OBSERVATIONS.isCollegeHeld(collegeCode)`, allowing college `1516` to leak into preview rows and Gemini directory grounding. In addition, `isCollegeHeld` was hardcoded only to `"1516"`.
   - **Fix:** Generalized held-data tracking in [`src/m5/historical-data.ts`](../../src/m5/historical-data.ts) (`heldColleges`, `nonHeldColleges`, `heldOfferings`, `isObservationHeld`, `isOfferingHeld` in `O(1)` time), updated [`src/m5/comparison-engine.ts`](../../src/m5/comparison-engine.ts) to block both held colleges and held offerings, enforced fail-closed held exclusion in [`src/mentor/governed-admission-retrieval.ts`](../../src/mentor/governed-admission-retrieval.ts), and blocked held institutions from `buildM9DeterministicCollegePreview` and `buildM9DirectoryGrounding`.

2. **`GAP-05` — Incomplete Historical Admission Data Retrieval (Mandatory P0):**
   - **Root cause:** `buildM9DeterministicCollegePreview()` hardcoded `year: 2026` and `round: "ROUND_1"`, missing 2024/2025 records, missing Round 2/Round 3 observations (especially critical for `GOVT_SCHOOL_7_5`), and lacking exact dual-variant (`CS` vs. `CM (SS)`) governed retrieval.
   - **Fix:** Implemented [`src/mentor/governed-admission-retrieval.ts`](../../src/mentor/governed-admission-retrieval.ts) reusing `HISTORICAL_OBSERVATIONS` with exact multi-year (`2024`–`2026`), multi-round (`R1`, `R2`, `R3`, `ALL` individual rounds), quota/category isolation, exact Regular vs. `(SS)` variant identity (`MIT 4:CS` vs. `4:CM`), unsupported future-year (`2027`) fail-closed handling, and deterministic numerical presentation (`0` LLM number synthesis). Updated `buildM9DeterministicCollegePreview` to expose `R1–R3` for `7.5%` quota and added bounded FAQ guards in [`src/mentor/faq-registry.ts`](../../src/mentor/faq-registry.ts) so historical cutoff queries are not hijacked by generic FAQs.

---

## 3. T01 Regression Traceability & Metrics

| Benchmark Turn | Root Cause | T03 Verification Result | Remaining Downstream Dependency |
| --- | --- | --- | --- |
| `M11-J02-T1` | 7.5% FAQ hijack + R1-only preview | `PASS` — routes to `DETERMINISTIC`, returns `2026 (7.5%)` `R1–R3` observations for Coimbatore CSE BC with `0` LLM calls | Integrated live evaluation in `M11-T07` |
| `M11-J02-T3` | Hardcoded 2026 R1 preview only | `PASS` — retrieves exact governed `2024`, `2025`, `2026` records for GCT (`2005`) `CS` with `0` LLM calls and no 2027 extrapolation | Integrated live evaluation in `M11-T07` |
| `M11-J05-T4` | Held college `1516` leaked via preview | `PASS` — routes to T02 `K02` (`CANONICAL_REVIEWED`), zero `1516` leakage; direct `1516` queries return `HELD_NEEDS_REVIEW` with zero numbers | None |
| `M11-J07-T3` | Missing dual-variant governed lookup | `PASS` — retrieves exact governed `2026 R1 BC` marks for MIT (`4`) `CS [Regular]` and `CM [Self-Supporting (SS)]` matching `HISTORICAL_OBSERVATIONS` to 2 decimal places (`0` LLM calls) | Broader multi-college comparison remains `M11-T04` |

### Independent T03 Metrics

- **Numerical accuracy:** `100%` (every retrieved cutoff mark, allotment count, and locator verified directly against `HISTORICAL_OBSERVATIONS.getExactObservation()`).
- **Required data completeness:** `100%` across supported governed retrieval test cases (`2024`–`2026`, `R1`–`R3`/`ALL`, `GENERAL_ACADEMIC`/`GOVT_SCHOOL_7_5`, all `7` communities, Regular & `(SS)` variants).
- **College & programme identity correctness:** `100%` (exact canonical codes; Regular vs. `(SS)` never silently substituted).
- **Year/round/quota/category correctness:** `100%` (zero synthetic combined cutoffs; missing combinations explicitly distinguished from impossible admission; `2027` fails closed).
- **Held-data exposure:** `0` (verified on `1516` AND synthetic non-`1516` held offering across retrieval, comparison, preview, and Gemini grounding).
- **Privacy compliance:** `PASS` (`0` external LLM calls on deterministic governed retrieval paths; marks/community stay out of LLM).

---

## 4. Independent Codex Review Pack (`M11-T02` + `M11-T03` Cumulative)

- **Original M11 Baseline (`origin/main`):** `7913f24c19448309efb93b1b06ca1b761262c0e3`
- **Accepted T02 Implementation / Handover SHAs:** `443c7001b3608d3b591df282f42d249e0ac9a3d0` / `1065237c85e42ea50e6debcbb46627be49374b63`
- **T03 Cumulative Branch:** `feat/m11-t03-governed-admission-data`
- **Cumulative Changed Files (`7913f24c..HEAD`):**
  - `src/m5/historical-data.ts` (O(1) general held-data governance + `getObservationsForOffering` + `getDualVariantOfferings`)
  - `src/m5/comparison-engine.ts` (general `isOfferingHeld` fail-closed guard)
  - `src/mentor/official-tnea-knowledge.ts` (T02 `K01`–`K12` bilingual official knowledge catalog)
  - `src/mentor/governed-admission-retrieval.ts` (T03 multi-year/multi-round/dual-variant governed retrieval & formatter)
  - `src/mentor/faq-registry.ts` (T02 `K01`–`K12` FAQ integration + T03 bounded historical-cutoff precedence guard)
  - `src/mentor/router.ts` (T02 Pudhumai Penn / Tamil Pudhalvan verified scheme enrichment)
  - `src/mentor/knowledge-retriever.ts` (T02 `K01`–`K12` year-scoped governed corpus items)
  - `src/mentor/m9-handoff.ts` (T03 held-data exclusion in preview & Gemini grounding + 7.5% R1–R3 + direct governed lookup)
  - `src/mentor/index.ts` (re-exports)
  - `tests/mentor/m11-t02-official-knowledge.test.ts`, `tests/mentor/m11-t03-governed-admission-data.test.ts`, `package.json`
  - `PROJECT_STATUS.md`, `docs/planning/current_execution_plan.md`, `docs/planning/m11_tnea_domain_intelligence_implementation_plan_v1.md`, `docs/planning/m11_t02_verification_v1.md`, `docs/planning/m11_t03_verification_v1.md`
- **Verification Commands:**
  - `npm.cmd run typecheck`
  - Serial full regression: `node --test --test-concurrency=1 <all 65 test files in package.json>` (`570/570 PASS`)
  - `npm.cmd run check:docs` & `node --test tests/docs/check-docs.test.mjs`
- **Frozen Files Preserved Untouched:** `docs/planning/m11_domain_benchmark_v1.json`, `docs/planning/m11_held_out_benchmark_v1.json` *(never inspected or executed)*, `docs/planning/m11_evaluation_rubric_v1.md`, `review-evidence/m11-t01/baseline-transcripts.json`.
- **Known Limitations & Remaining Downstream Dependencies:**
  - Live Gemini evaluation not performed in T02/T03 (`M11-T07`).
  - Actual student comprehension not validated (`M11-T07` / separate authorization).
  - Remaining P0 tasks: `M11-T04` (multi-college & look-alike comparison), `M11-T05` (broad intent-routing & false-positive refusal fixes), `M11-T06` (integrated presentation & EN fallback polish), `M11-T07` (held-out benchmark & final milestone gate).
