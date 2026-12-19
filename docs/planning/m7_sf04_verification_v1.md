# M7 Wave 2 — SF-04 Verification & Audit Record V1

**Status:** `OWNER_ACCEPTED` (`ACCEPT_WITH_DOCUMENTED_LIMITATIONS`, 2026-12-19; SF-04 implementation **frozen** at accepted candidate `6b5113777ef446b5b140725375bf8d95d6daca31` on `feat/m7-sf04-ai-response-performance`).
**Accepted Candidate SHA:** `6b5113777ef446b5b140725375bf8d95d6daca31` (branch `feat/m7-sf04-ai-response-performance`).
**Execution Owner:** `Antigravity` (updated from `Codex` per owner authorization).
**Baseline Handover SHA:** `28c1b61be3ce699811a42700f39f023cc703cdca` (`feat/m7-sf03-navigation-simplification`, combining owner-accepted `SF-01`, `SF-02`, and `SF-03`).
**Authorization & Acceptance Basis:** Owner-authorized `SF-04 — AI Response Performance` under [Wave 2 Implementation Plan](m7_wave_2_implementation_plan_v1.md); accepted on 2026-12-19 based on engineering verification (`FULL_REGRESSION = 538/538 PASS`, `TYPECHECK = PASS`, `BROWSER_VERIFICATION = 3/3 PASS`, `GUIDANCE_QUALITY_PRESERVED = YES`, `PRIVACY_VERIFICATION = PASS`, `SF01_SF03_PRESERVED = YES`) and measured local performance gains. Local mock-provider latency is **not** represented as live Gemini response latency. **Manual owner walkthrough is explicitly deferred to SF-06**.
**Carried-Forward Gates Preserved:** `SF-01`, `SF-02`, and `SF-03` stay `OWNER_ACCEPTED` and preserved unchanged; manual owner walkthrough, live-provider timeout validation, and actual student revalidation remain retained under **SF-06**; **SF-05 and SF-06 remain `PLANNED / NOT_AUTHORIZED`** (no merge, deployment, model/provider swap, or access/privacy policy change).

---

## 1. Root Causes Identified (Measured Before Optimization)

1. **Per-request Unicode RegExp recompilation over `COHORT_300_METADATA` & governed offerings:**
   - Micro-profiling baseline `28c1b61be3ce699811a42700f39f023cc703cdca`:
     - `detectM9NamedCollegeCodes`: **`207.92 ms`** per call (rebuilt `~1,200+` Unicode `new RegExp(..., "giu")` patterns across all 300 colleges × aliases on every call, invoked multiple times per request).
     - `detectM9Stage3Handoff`: **`32.67 ms`** per call (recompiled district/branch/programme-name regexes and re-sorted offering maps per request).
     - `detectM9EducationalBranchCodes`: **`23.78 ms`** per call (recompiled `UNIQUE_GOVERNED_EDUCATIONAL_NAMES` regexes per call).
   - `router.ts` (`resolveCollegeForBranchList`) and `runtime.ts` (`resolveAliasFromQuestion`) also recompiled alias regexes over `COHORT_300_METADATA` on every message.
   - Sub-stages confirmed NOT to be bottlenecks (left untouched): `resolveBoundedContext` (`2.77 ms` warm median), `retrieveGovernedKnowledge` (`2.80 ms` warm median), and `validateLlmReply` (`0.12 ms` warm median).
2. **Frontend waiting, timeout, retry, and double-submit defects (`src/ui/m5-guidance-view.ts`):**
   - No `AbortController` client timeout (`fetch` hung indefinitely if server/network stalled).
   - `showRecovery` retry called `sub.click()`, losing the failed question if input cleared and dropping `resetTopic` continuity (which had already flipped to `false` before HTTP error handling).
   - Single static waiting text (`"Preparing explanation..."`) with no spinner or progressive slow-response feedback.
   - Quick-suggestion pills stayed visually active while pending; reset did not abort an in-flight request on non-M9 widgets.
3. **Real-browser HTML5 entity catch during SF-04 verification:**
   - Initial inline `onclick` variable name `lt` produced `window.__mentorPending_shortlist&&lt`, which Chrome's HTML5 legacy named-entity parser decoded as `&<`. Renamed `lt` → `loadTxt`, eliminating the syntax error cleanly.

---

## 2. Optimizations Implemented (Zero Validation or Provider Changes)

- **Backend Matcher Precompilation (`src/mentor/m9-handoff.ts`, `src/mentor/router.ts`, `src/mentor/runtime.ts`):**
  - Precompiled college, district, branch-code, programme-name, and `GLOBAL_SCANNER_CACHE` (`WeakMap`) regex matchers once at module load with exact lowercase substring prefilters (`qLower.includes(needle)`) prior to running precompiled Unicode regexes.
  - Pre-tokenized `PRECOMPILED_OFFERINGS_BY_COLLEGE` and pre-sorted `PRECOMPILED_SORTED_PROGRAMME_NAMES` once at startup.
  - Preserved 100% identical routes, `explanationSource`, `responseStatus`, `provider`, ambiguity checks (`CIT`), negations, and factual validation rules.
- **Frontend Responsiveness & Recovery (`src/ui/m5-guidance-view.ts`):**
  - Immediate `0ms` accessible loading UI (`.mentor-loading-box`, CSS-only `.mentor-spinner` respecting `prefers-reduced-motion: reduce`, `aria-busy="true"`).
  - Progressive status messages: initial (`0–4.5s`: `"Preparing explanation..."` / `"விளக்கம் தயாராகிறது..."`), slow (`>4.5s`: `"Still working — thanks for waiting..."` / `"இன்னும் சில வினாடிகள் காத்திருக்கவும்..."`), very slow (`>9.5s`: `"Taking longer than usual; still checking..."` / `"தொடர்பு மெதுவாக உள்ளது; பதிலைச் சரிபார்க்கிறது..."`).
  - Client-side `AbortController` `22s` timeout with calm bilingual recovery alert (`role="alert"`) and clean abort on **Reset Topic**.
  - Exact request snapshot (`window.__mentorLastReq_*`) enabling one-tap **Try again / மீண்டும் முயற்சி** without retyping and preserving `resetTopic` / `explicitPreferences` continuity until `res.ok`.
  - Duplicate-submission prevention disabling both submit button and quick-suggestion pills (`disabled`, `aria-disabled="true"`) while pending.
- **Streaming evaluation:** Raw token streaming is **intentionally NOT enabled** because the Mentor's strict factual validator (`validateLlmReply`, `FEE_FACT`, college-code/district/script checks) must validate the complete reply before exposing any AI-generated fact to students.

---

## 3. Before / After Latency Comparison (Equivalent Conditions)

- **Environment:** Local Windows host running `scripts/mvp-server.mjs` with `MENTOR_QA_ENABLED=1`, `MENTOR_QA_PROVIDER=mock`, `M9_OWNER_ENABLED=1` (synthetic local bench secret only; **live Gemini = `NOT_RUN / NOT_AUTHORIZED`** because `MENTOR_STAGING_AUTHORIZED` is unset in this environment).
- **Startup trade-off (honest one-time cost):** `importMs` `2,599.88 ms` → `3,252.34 ms` (`+652.46 ms`); `serverStartMs` `4,484.90 ms` → `4,795.26 ms` (`+310.36 ms`).
- **Micro-profile (`src/mentor/m9-handoff.ts`, 10-call avg):**
  - `detectM9NamedCollegeCodes`: `207.92 ms` → **`0.15 ms`**
  - `detectM9EducationalBranchCodes`: `23.78 ms` → **`0.71 ms`**
  - `detectM9Stage3Handoff`: `32.67 ms` → **`1.18 ms`**
  - `detectM9ExplicitProgrammeCodes`: `1.33 ms` → **`0.76 ms`**
  - `buildM9DeterministicCollegePreview`: `2.17 ms` → **`2.00 ms`**

### Real HTTP `200 OK` End-to-End Latency (`cold`: 1 sample; `warm`: 10 samples each)

| Path | Cold Before → After | Warm Median Before → After | Warm P95 Before → After |
| :--- | :---: | :---: | :---: |
| `1_deterministic_cutoff_record` (mock provider) | `2,375.10 ms` → **`84.26 ms`** (-96.5%) | `87.02 ms` → **`39.37 ms`** (-54.8%) | `2,072.45 ms` → **`71.32 ms`** (-96.6%) |
| `2_general_engineering_m9` | `2,875.26 ms` → **`91.89 ms`** (-96.8%) | `154.50 ms` → **`38.24 ms`** (-75.2%) | `300.92 ms` → **`50.66 ms`** (-83.2%) |
| `3_branch_explanation` (reviewed) | `124.96 ms` → **`35.02 ms`** (-72.0%) | `160.61 ms` → **`40.08 ms`** (-75.0%) | `258.56 ms` → **`48.57 ms`** (-81.2%) |
| `4_college_specific` (governed dir) | `1,101.62 ms` → **`46.59 ms`** (-95.8%) | `145.67 ms` → **`31.64 ms`** (-78.3%) | `213.89 ms` → **`40.44 ms`** (-81.1%) |
| `5_cutoff_related` (deterministic) | `143.76 ms` → **`33.22 ms`** (-76.9%) | `81.98 ms` → **`15.97 ms`** (-80.5%) | `222.27 ms` → **`21.25 ms`** (-90.4%) |
| `6_contextual_followup` | `180.28 ms` → **`28.27 ms`** (-84.3%) | `160.97 ms` → **`28.67 ms`** (-82.2%) | `357.67 ms` → **`32.34 ms`** (-91.0%) |
| `7_short_affirmative_offer` (SF-01) | `46.75 ms` → **`20.90 ms`** (-55.3%) | `58.24 ms` → **`22.55 ms`** (-61.3%) | `79.03 ms` → **`36.19 ms`** (-54.2%) |

### Remaining Bottlenecks
- External live Gemini network/inference latency (previously measured ~4.5s p50 in M10 owner evaluation) cannot be eliminated locally without changing model/provider (out of scope for SF-04); progressive waiting states and reliable timeout/retry now cover that wait cleanly.
- One-time module import/startup takes `~3.25s` (`serverStartMs ~4.80s`) on cold server boot.

---

## 4. Verification Summary

- **SF-04 Unit Tests ([tests/mentor/m7-sf04-performance.test.ts](../../tests/mentor/m7-sf04-performance.test.ts)):** **`2 / 2 PASS`** (matcher equivalence/speed + UI loading/timeout/retry/privacy contract).
- **Real Headless Chrome Interactive Simulation (`360px` TA, `390px` EN, `1440px` EN):** **`3 / 3 PASS`** — verified `hasSpinner`, immediate loading text, `>4.5s` progressive slow-response message, duplicate submit & quick-pill blocking (`calls === 1`), HTTP 500 error recovery alert, clearing input + one-tap Retry re-sending exact original question & preserving `resetTopic`, and `0` horizontal overflow in loading & error states.
- **Privacy Verification:** Zero sensitive prompt telemetry added; zero `localStorage` / `sessionStorage`; zero model-name leakage; factual validation unchanged.
- **Typecheck & Full Offline Regression (`node --test --test-concurrency=1` across all 57 suites in `package.json`):** `TYPECHECK = PASS` (`0` errors); `FULL_REGRESSION = 538 / 538 PASS` (`0` failed, `0` cancelled, `0` skipped, `229,361 ms` vs `632,804 ms` baseline).
- **SF-01..SF-03 Preservation:** `SF01_SF03_PRESERVED = YES` — all SF-01, SF-02, and SF-03 tests remain intact and passing.
- **Documented Limitations & Owner Decision Record (`ACCEPT_WITH_DOCUMENTED_LIMITATIONS`, 2026-12-19):**
  1. **Live Gemini latency `NOT_RUN`:** Authorized live-provider checks were not executed in this environment (`MENTOR_STAGING_AUTHORIZED` unset); local mock-provider latency does **not** represent actual live Gemini response latency.
  2. **Limited cold-request sample count:** Cold HTTP metrics capture `n=1` sample per interaction path (`warm n=10`).
  3. **Increased initialization time:** One-time module import rose `2,599.88 ms -> 3,252.34 ms` (`+652.46 ms`) and `serverStartMs` rose `4,484.90 ms -> 4,795.26 ms` (`+310.36 ms`) due to startup precompilation.
  4. **Client timeout live validation pending:** The `22s` `AbortController` client timeout must be validated against authorized live-provider behavior under **SF-06**.
  5. **Manual owner walkthrough deferred:** Deferred to **SF-06** after controlled integration of accepted Wave 2 fixes into `main` (not claimed completed).
- **Freeze & Boundaries:** SF-04 implementation is **frozen** at `6b5113777ef446b5b140725375bf8d95d6daca31`. No additional implementation cycle, no merge or deployment, and **SF-05..SF-06 remain `PLANNED / NOT_AUTHORIZED`** without separate authorization.
