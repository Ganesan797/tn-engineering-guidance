# M11 — Integrated Live Validation & Acceptance Closure Report

- **Version:** `V1.0`
- **Branch:** `feat/m11-adaptive-ai-integration`
- **Baseline Candidate:** `665ad28ac6ee0efee03a3394a012defff7553ce3`
- **Live Model:** `gemini-3.5-flash-lite` (`\$0.30`/1M input, `\$2.50`/1M output at `₹86/USD`)
- **Authorized Guardrails:** `maxTotalAttempts = 100`, `maxBudgetInr = ₹100`, `maxAttemptsPerTurn = 2` (including retries), synthetic interactions only.
- **Reproducible Runner:** `scripts/m11_integrated_live_eval.mts`
- **Sanitized Per-Turn Evidence (Shared in Branch):**
  - `experiments/m11-adaptive-ai/evidence/integrated_live_closure_v1.json`
  - `experiments/m11-adaptive-ai/evidence/integrated_live_closure_v1.md`

---

## 1. Live Integrated Execution Summary (30 Turns: 20 Adaptive + 6 Unseen + 4 M11 Core)

- **Hard Reliability Gates:** `30/30` (`0` hard issues, `0` fallbacks, `0` privacy leaks, `0` fabrications, `0` Tamil script corruptions).
- **Live Provider Utilization (Final Verification Run):**
  - `3` live `gemini-3.5-flash-lite` calls (`E09`, `E11`, `U02`), `3/3` succeeded (`0` failures, `0` retries, `0` HTTP `429` rate limits with `4.2 s` pacing).
  - `27` turns handled directly by verified deterministic/reviewed paths (`0` LLM calls, `p50 = 31.58 ms`, `₹0`).
  - **Tokens (Final Run):** `6,738` input tokens + `403` output tokens = `₹0.2605` estimated cost (`0.26%` of the `₹100` cap).
  - **Cumulative Live Expenditure Across Closure Cycle (Initial + 2 Verification Runs):** `9` live calls total (`9/9` succeeded, `0` failures), `20,214` input tokens, `1,202` output tokens, **`₹0.7800` total estimated API cost** (out of `₹100` authorized cap).
- **Latency:** `p50 = 31.58 ms` (all 30 turns), `p95 = 2,088.49 ms`, `max = 2,743.73 ms` (live Gemini turns: `2.0–2.7 s`).

---

## 2. Confirmed P0 Gaps Discovered & Resolved in This Cycle

1. **P0 Gap 1 — Structured College Comparison Hijacked by Historical-Filter Stub (`U04`):**
   - *Symptom:* `"Compare GCE Salem (2615) and GCE Bargur (2603) for ECE across historical records and fees."` was intercepted by `HISTORICAL_EXPLORATION_RE` (`router.ts`) and `isFeesOrPlacementsPracticalQuery` (`index.ts`), returning a generic cutoff form instead of comparing `2615` and `2603`.
   - *Generalized Fix:* Guarded `HISTORICAL_EXPLORATION_RE` against M9 comparisons (`router.ts`) and excluded `historical` from `isFeesOrPlacementsPracticalQuery` (`index.ts`) so two-college historical+fee comparisons execute through `buildCollegeBranchComparison` with governed institutional profiles.
2. **P0 Gap 2 — 3-Branch Comparison Silently Dropped Mechanical (`M11-CORE-02`):**
   - *Symptom:* `"I want to build physical machines or work with renewable energy, not software coding — how should I compare Mechanical, EEE, and Mechatronics?"` silently dropped `Mechanical (ME)` and compared only `EEE vs. Mechatronics (MZ)`.
   - *Generalized Fix:* Added generalized 3+ college-less branch comparison handling in `src/mentor/college-branch-comparison.ts` using `RELEASED_BRANCH_MAP` and `formatM9BranchLabel` so all requested branches (up to 4) are preserved and explained.

---

## 3. Qualitative Review of Live Student-Facing Answers

- **`E09` (Tanglish Bio-Maths → CSE, live `gemini-3.5-flash-lite`):** Reassuring, beginner-friendly Tamil response explaining that prior coding is not required, core maths and logical thinking help, and connecting CSE concepts to everyday problem-solving (`0` fabrications, `0` script corruptions).
- **`E11` (College vs Branch trade-off, live `gemini-3.5-flash-lite`):** Balanced, non-prescriptive Tamil mentorship outlining college environment vs. subject interest without ranking or deciding for the student.
- **`U02` (Unseen negative-preference `"not sitting in front of a computer"`, live `gemini-3.5-flash-lite`):** Honored the negative preference (no false `computing` extraction), explained Mechanical Engineering with a relatable bicycle-pedal example, and suggested practical lab/workshop checks.
- **`E20` (Privacy non-persistence `"Adhe cutoff-ku 2024 Round 2 Trichy ECE"`):** Cleanly requested re-entry of cutoff & community without leaking stale `7.5%` historical context.
- **Student Experience (Mobile & Desktop):** Verified via `tests/ui/m7-sf03-navigation-simplification.test.ts` and `tests/ui/m7-sf05-orientation-video.test.ts` (`6/6 PASS` — bilingual Tamil/English orientation videos with HTTP 206 byte ranges, VTT subtitles, simplified mobile navigation, breadcrumbs, and loading/timeout/fallback flows preserved).

---

## 4. Verification Status

- **TypeScript (`npm.cmd run typecheck`):** `PASS` (`0` errors)
- **Documentation (`npm.cmd run check:docs`):** `PASS` (`0` credential patterns)
- **Generalization Audit (`scripts/m11_t04_generalization_audit.mts`):** `AUDIT=0` (`0` fabrications)
- **Full Canonical Serial Regression (`70` files, `--test-concurrency=1 --test-timeout=45000`):** **`594/594 PASS`** (`0` fail, `0` cancelled, `0` skipped, `REGRESSION_EXIT=0`, log: `scratch/t04b-wave23/regression_m11_closure_final.log`).
