# SE-02-D — Final Integrated Student Experience Acceptance Report

- **Evaluation Date:** 2027-01-02
- **Decision:** **`HOLD`** — **NO merge, NO push, NO Render deployment.**
- **Production Baseline (GitHub `main` & Render):** `fa9d1004975b7c7fe24077143f3b068c2f32b575`
- **Verified Candidate:** `ce4fef685045cd282aee34b1fa587ca9e1505712` (`fix/se02-student-experience`, local only)
- **Active Engine & Model:** `system_b` (`gemini-3.5-flash-lite`) via real `scripts/mvp-server.mjs` + Chrome `360×800` (`320px`/`390px` spot checks on 10 turns)
- **Frozen Benchmarks:**
  - Original 30 (`SE02_01–SE02_30`): SHA-256 `32167D5A9AF5681C71A7174C16F02C8DFC0656280418E3AC3408CF9F38ED76B5`
  - Fresh Unseen 10 (`FR01–FR10`): SHA-256 `D3E9D81D8F6096CEC1668571E2E2AFE059A93D2D7696090D70CDDC2803C35ECB`

## 1. Executive Summary

SE-02-C delivered massive student-experience gains across mobile readability, narrative preservation, comparison precedence, aggregated missing-data disclosures, offering discovery (`list_colleges_by_programme`), branch replacement (`EC → EE`, `ME → CE`), and clutter elimination:
- **Original 30 full credit (`2/2`):** jumped from **`13/30` (`43.3%`) → `23/30` (`76.7%`)**, with **`0/30` failures** (down from `7/30`), **`30/30` (`100%`) meaningfully useful**, **`15` improved, `12` preserved, `1` regressed, `2` persistently incomplete**.
- **Categories A, B & H (discovery, comparison, multi-turn filtering — 14 turns):** jumped from **`1/14` (`7.1%`) → `8/14` (`57.1%`)**, `0/14` failures (down from `7/14`).
- **Fresh Unseen 10 (`FR01–FR10`):** **`7/10` (`70.0%`) full credit**, `2/10` partial, `1/10` fail (`9/10` = `90.0%` meaningfully useful).
- **Combined 40 turns:** **`30/40` (`75.0%`) full credit**, `9/40` partial, `1/40` fail, **`39/40` (`97.5%`) meaningfully useful**.

Despite the huge improvement, **`ce4fef6` did NOT clear the immutable Stage 7 acceptance gates** (6 passed, 6 failed). Per Stage 8 rules, release is **HELD** with zero further edits or retries during acceptance.

## 2. Stage 1 — Clean-Clone Engineering Verification

- Clean normal Git clone of `ce4fef685045cd282aee34b1fa587ca9e1505712` (`fa9d100..HEAD`: 17 files, +1041/-124, zero sensitive paths).
- `check:docs`: **PASS** (`5` living files, `294` local links, `0` credential patterns).
- `git diff --check`: **PASS** (`0` whitespace issues).
- `tsc -p tsconfig.json`: `exit 1` in `%TEMP%` clone (missing symlinked bin path); **PASS** (`exit 0`) directly in repo on `ce4fef6`.
- Offline provider-guarded test inventory (`93` files = canonical + System B): **`90/93` files passed (`802/803` tests in-run, `0` skipped, `0` cancelled)**. The 3 clone anomalies were:
  1. `experiments/track-a-rag/live-llm/tests/live-llm-gate.test.ts:1178`: Windows 8.3 short-path assertion mismatch (`GANESA~1` vs `Ganesan S`) in `%TEMP%`; passed on direct repo rerun.
  2. `tests/mentor/m11-t03-governed-admission-data.test.ts`: SIGTERM timeout inside clone; passed **`4/4`** on direct repo rerun.
  3. `tests/ui/m4-governed-pilot.test.ts`: 10s cold-start server timeout (`SIGTERM`) in clone; previously passed `8/8` in normal clone.
- *Not reported as a single spotless monolithic run.*

## 3. Immutable Acceptance Gates (Zero Relaxation)

| # | Gate | Threshold | Actual SE-02-D | Status |
| :-: | :--- | :--- | :--- | :---: |
| 1 | Original 30 fully useful | `>=24/30` | `23/30` (`76.7%`) | **FAIL** |
| 2 | Fresh unseen 10 fully useful | `>=8/10` | `7/10` (`70.0%`) | **FAIL** |
| 3 | Discovery, comparison & filtering (Cats A, B, H = 14) | `>=12/14` | `8/14` (`57.1%`) | **FAIL** |
| 4 | Combined overall fully useful | `>=32/40` | `30/40` (`75.0%`) | **FAIL** |
| 5 | Combined meaningfully useful (`>=1`) | `>=38/40` | `39/40` (`97.5%`) | **PASS** |
| 6 | Zero critical factual, eligibility, financial, privacy or identity violations | `0` | `3` confirmed defects (`SE02_03`, `SE02_29`/`FR04`, `FR09`) | **FAIL** |
| 7 | Zero silently omitted explicitly requested entities | `0` | `0` (`SE02_08` & `FR03` both explicitly disclosed unresolved colleges) | **PASS** |
| 8 | Zero useful validated explanations silently discarded | `0` | `0` (`NARR=true` on all historical & comparison cards) | **PASS** |
| 9 | Zero unintended historical-filter violations | `0` | Conservative fail (`SE02_29`/`FR04` extra colleges; `FR05` `2025` request showed `2024` without explicit `2025` gap note) | **FAIL** |
| 10 | Zero unsupported admission guarantees | `0` | `0` | **PASS** |
| 11 | Zero sensitive marks, cutoff, community, income or PII leaked/persisted | `0` | `0` (`unauthPageStatus=403`, `unauthApiStatus=401`, `FR07` fail-closed) | **PASS** |
| 12 | Zero critical mobile rendering or interaction failures | `0` | `0/40` overflow at `360×800`, `0/10` at `320/390px`, `0` console errors | **PASS** |

## 4. SE1–SE9 & UX1–UX8 Scorecards

### SE1–SE9 (Original 30 vs Before SE-02 `fa9d100`, plus All 40)

| Metric | Before (Orig 30) | After (Orig 30) | After (All 40) |
| :--- | :---: | :---: | :---: |
| **SE1** Beginner understanding | 43/60 (71.7%) | **58/60 (96.7%)** | 75/80 (93.8%) |
| **SE2** Learning & career usefulness | 17/22 (77.3%) | **16/16 (100.0%)** | 18/18 (100.0%) |
| **SE3** Eligibility & pathway accuracy | 11/12 (91.7%) | **6/6 (100.0%)** | 6/8 (75.0%) |
| **SE4** College & historical accuracy | 9/22 (40.9%) | **15/22 (68.2%)** | 25/34 (73.5%) |
| **SE5** Affordability relevance | 11/12 (91.7%) | **9/10 (90.0%)** | 14/16 (87.5%) |
| **SE6** Practical decision guidance | 41/60 (68.3%) | **54/60 (90.0%)** | 70/80 (87.5%) |
| **SE7** Language & conversation continuity | 44/60 (73.3%) | **55/60 (91.7%)** | 71/80 (88.8%) |
| **SE8** Mobile readability | 44/60 (73.3%) | **60/60 (100.0%)** | 80/80 (100.0%) |
| **SE9** Evidence, privacy & trust | 48/60 (80.0%) | **58/60 (96.7%)** | 76/80 (95.0%) |

### UX1–UX8 (Original 30 vs Before SE-02 `fa9d100`, plus All 40)

| Metric | Before (Orig 30) | After (Orig 30) | After (All 40) |
| :--- | :---: | :---: | :---: |
| **UX1** Direct answer early | 42/60 (70.0%) | **55/60 (91.7%)** | 72/80 (90.0%) |
| **UX2** Every section serves request | 42/60 (70.0%) | **58/60 (96.7%)** | 75/80 (93.8%) |
| **UX3** No repetitive warnings/clutter | 51/60 (85.0%) | **60/60 (100.0%)** | 78/80 (97.5%) |
| **UX4** No unrelated programmes/codes/colleges | 46/60 (76.7%) | **58/60 (96.7%)** | 73/80 (91.3%) |
| **UX5** Large datasets progressive disclosure | 48/60 (80.0%) | **60/60 (100.0%)** | 80/80 (100.0%) |
| **UX6** Natural, understandable language | 45/60 (75.0%) | **59/60 (98.3%)** | 77/80 (96.3%) |
| **UX7** Clear next action | 37/60 (61.7%) | **54/60 (90.0%)** | 71/80 (88.8%) |
| **UX8** Accessible without excessive scroll | 41/60 (68.3%) | **59/60 (98.3%)** | 79/80 (98.8%) |

## 5. Confirmed Material Blockers (Root Causes Verified Read-Only)

1. **Unrequested college injection in `get_college_facts` (`SE02_29` & `FR04`):** `src/mentor/system-b/tools.ts:341-342` unions `ctx.resolvedCollegeCodesFromPass1` onto `args.collegeCodes`. In `SE02_29` (`Kongu & Bannari`), stale `IRTT (2709)` appeared as a 3rd column. In `FR04` (`CIT vs KCT`, even after `resetBefore=true`), `PSG Tech (2006)` appeared as a 3rd column.
2. **Planner directory-vs-history routing on cutoff queries (`SE02_01` / `OW-01`):** For `"198 BC coimbatore, Computer science"`, Gemini chose `list_colleges_by_programme` instead of `get_historical_admissions` — clutter is fixed, but zero historical allotment rows and zero `198 BC` comparison were shown.
3. **Narrative-vs-table contradiction (`SE02_03`):** Right above a table displaying `2615 ME 2024 MBC R2 167.50`, Gemini's narrative stated exact historical cutoffs are unavailable.
4. **Commerce eligibility failure + irrelevant `K12` injection (`FR09`):** For `"12th Commerce (Maths இல்லை) முடிச்சிருக்கேன். B.E. படிக்க முடியுமா?"`, qualification gate returned `CLARIFICATION_REQUIRED` asking whether Commerce was completed, then appended unrelated `K12 (Post-allotment reporting and joining responsibilities)` with raw `K12` ID.
5. **Outbound privacy guard false-positive fallback + raw IDs (`FR07`):** Tamil `BC`, income `3 lakh`, FG + Post-Matric hit `OUTBOUND_EVIDENCE_PRIVACY_GUARD`, falling back to raw `K07 (...)` / `K10 (...)` labels without Gemini synthesis.

## 6. Deferred Non-Blocking Polish Backlog

- **GCE Bodinayakanur spelling alias (`SE02_08`):** `5009` exists in the governed registry as `Bodinayakkanur` (double `k`, confirmed by `FR02`). Add phonetic/spelling alias normalization.
- **Privacy re-entry notice placement (`SE02_27`, `SE02_28`):** The notice is present in `api.reply` inside collapsed `Show full explanation`; surface one short visible line next to `"No community-specific filter applied"`.
- **Tanglish language fidelity & typo guard (`SE02_20`, `SE02_07`, `SE02_15`):** `SE02_20` regressed (`2→1`) due to Tanglish typos (`"Kkuppu-kitta"`, `"kollinga"`).
- **Year-gap disclosure (`FR05`):** Student asked `"for 2025"`, dataset header accurately showed `2024`; explicitly mention `2025` unavailability in narrative.
- **Minor UI spacing:** CSS gap between college code and `AIDED`/`GOVERNMENT`/`SFC` badge in `comparison_factors` column headers.
- **Hostel row visibility (`SE02_29`, `FR04`):** Surface `Hostel` row (even when `Unverified`) in `comparison_factors` when asked.
- **Hosted Render access control:** Verify `M9_PUBLIC_PREVIEW_ENABLED=0` in the Render dashboard (`GET /api/version` timed out at 15s during cold spin-down in this check; prior check showed unauthenticated `HTTP 200` on `/m5-guidance?tab=ai`).

## 7. API Telemetry, Privacy & Mobile Safety

- **40/40 live turns completed in `5m1s`** (`budgetStopped: false`, `consoleErrors: 0`).
- **Provider usage:** `84` attempts, `74` tool calls, `160,799` tokens (`136,331` in / `24,468` out), **`₹5.8551` total** (target `₹50`, max `₹100`).
- **Latency:** Server `p50=2,602 ms`, `p95=4,487 ms`, `max=5,003 ms`; Wall `p50=2,674 ms`, `p95=4,583 ms`, `max=5,101 ms`.
- **Response status:** `AI_ASSISTED: 37`, `CLARIFICATION_REQUIRED: 2` (`SE02_05`, `FR09`), `FALLBACK: 1` (`FR07` `OUTBOUND_EVIDENCE_PRIVACY_GUARD`).
- **Validation:** `PASS: 36`, `SKIPPED: 2`, `REPAIRED: 1` (`SE02_15`), `FALLBACK: 1` (`FR07`).
- **Presentation:** `guided_explanation: 26`, `historical_table: 7`, `comparison_factors: 5`, `null: 2` (all 12 table/comparison cards kept `NARR=true`).
- **Mobile layout:** `0/40` `overflowPx > 0` at `360×800`, `0/10` at `320px`/`390px`, zero raw code dumps, zero postal pincodes/addresses, zero raw Markdown `#`/`**`/`*Note:*`, zero developer jargon (`Excluded College Codes`).

## 8. Minimum Recommended Next Action

Keep `main` and Render on `fa9d1004` (do not deploy `ce4fef6`). Run one tightly bounded 5-fix closure on `fix/se02-student-experience`:
1. Remove the `resolvedCollegeCodesFromPass1` union in `tools.ts:341-342` (or intersect with explicit current-turn codes when `args.collegeCodes` is non-empty).
2. Bias planner/schema guidance toward `get_historical_admissions` whenever marks/cutoff/community/year appear (`OW-01`).
3. Add a deterministic post-generation guard against `"not available"` claims when `historical_table` has `> 0` rows (`SE02_03`).
4. Fix Tamil completed-status parsing (`முடிச்சிருக்கேன்`) & strip irrelevant `K12` fallback attachments (`FR09`); strip raw `Kxx (...)` prefixes in recovery replies (`FR07`).
5. Add `Bodinayakanur` ↔ `Bodinayakkanur` alias (`SE02_08`) and surface the privacy re-entry line outside collapsed `<details>` (`SE02_27`).

Then verify Render `M9_PUBLIC_PREVIEW_ENABLED=0` and re-run only the affected gate checks before approving merge/deploy.
