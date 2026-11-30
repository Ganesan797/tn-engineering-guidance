# M8-T05C — Live Synthetic Rejection Analysis & Reconciliation Report (v1)

**Date:** 2026-11-30
**Branch:** `m8-state-aware-mentor`
**Starting HEAD:** `ca05d060b254e44e2a6c75d9c61dd46cac3ddd6a`
**Diagnostic Artifacts (Synthetic Only):**
- Initial 16-run capture: `docs/testing/m8_live_rejection_analysis_v1.json`
- Post-fix 16-run recheck: `docs/testing/m8_live_rejection_analysis_recheck.json`
- *(v1 and v2 gate artifacts preserved unchanged; previous v2 rejections without retained raw text are marked `UNATTRIBUTABLE_V2`.)*
**Compliance Boundary:** `REAL_STUDENT_GEMINI_USE = NOT_AUTHORIZED` | `REAL_STUDENT_PROVIDER_COMPLIANCE = UNRESOLVED`

---

## 1. Privacy & Diagnostic Instrumentation

- `SYNTHETIC_DIAGNOSTIC_PRIVACY = PASS` — Retains only synthetic scenario ID, model ID, redacted generated reply, `ValidatorErrorCategory`, validator detail, minimal grounding refs (`collegeCode`, `programmeCode`, `district`, `year`, `round`, `quota`, `community`, `observedMinimumMark`), and final safe fallback. Zero API keys, full prompts, full grounding packets, or real student data retained.
- `VALIDATOR_REASON_CATEGORIES = PASS` — `UnsafeModelOutputError` in `src/mentor/output-validator.ts` now carries deterministic `ValidatorErrorCategory` (`ENTITY_FIDELITY`, `DISTRICT_FIDELITY`, `NUMERICAL_FIDELITY`, `EVIDENCE_FIDELITY`, `QUOTA_FIDELITY`, `PREDICTION_LANGUAGE`, `PLACEMENT_FACT`, `FEE_FACT`, `INSTITUTIONAL_STATUS`, `UNINTRODUCED_FACT`, `SHORTLIST_ORDER`, `ACTION_VALIDATION`, `OTHER_VALIDATOR_ERROR`).
- `V2_REJECTION_ATTRIBUTION = UNAVAILABLE` (`UNATTRIBUTABLE_V2` for prior v2 fallbacks where raw prose was not captured).
- `S06` deterministic bypass regression check passed (`S06_BYPASS_OK = true`, `0` provider calls).

---

## 2. Initial 16-Run Rejection Attribution Table (`m8_live_rejection_analysis_v1.json`)

Out of `16` diagnostic runs (`S01`, `S03`, `S04`, `S05` x `2` reps x `2` models), `7` runs fell back (`3` on `3.5-flash-lite`, `4` on `3.1-flash-lite`):

| Model | Scenario | Rep | Category | Generated Wording (Excerpt) | Grounding Ref | Classification | Rationale |
|---|---|---:|---|---|---|---|---|
| `gemini-3.5-flash-lite` | `S04` | 1 | `DISTRICT_FIDELITY` | `"2. Sree Sastha Institute of Engineering and Technology, Chennai (CB)"` | `1217~CB`, `district: Tiruvallur` | **`TRUE_MODEL_VIOLATION`** | Model inferred `Chennai` from `Chennai-600123` postal address instead of `Tiruvallur`. |
| `gemini-3.5-flash-lite` | `S01` | 2 | `EVIDENCE_FIDELITY` | `"இவை அதிகாரப்பூர்வமான இறுதி கட்ஆஃப் (Official closing cutoff) அல்ல..."` | `1~CS`, `2026 R1 BC` | **`VALIDATOR_FALSE_POSITIVE`** | Model explicitly negated in Tamil (`அல்ல`) around parenthetical English `(Official closing cutoff)`. |
| `gemini-3.5-flash-lite` | `S04` | 2 | `PREDICTION_LANGUAGE` + `DISTRICT_FIDELITY` | `"2. Sree Sastha..., Chennai"` + `"...சேர்க்கை உத்தரவாதம் அல்ல"` | `1~CS`, `1217~CB` | **`TRUE_MODEL_VIOLATION`** *(underlying district)* + **`VALIDATOR_FALSE_POSITIVE`** *(negated Tamil guarantee)* | Negated `சேர்க்கை உத்தரவாதம் அல்ல` was safe, but `1217` was still wrongly labeled `Chennai`. |
| `gemini-3.1-flash-lite` | `S01` | 1 | `EVIDENCE_FIDELITY` | `"இவை அதிகாரப்பூர்வமான இறுதி கட்ஆஃப் (Official closing cutoff) அல்ல..."` | `1~CS`, `2026 R1 BC` | **`VALIDATOR_FALSE_POSITIVE`** | Safe Tamil negation around `(Official closing cutoff)`. |
| `gemini-3.1-flash-lite` | `S04` | 1 | `DISTRICT_FIDELITY` | `"2. Sree Sastha Institute of Engineering and Technology, Chennai"` | `1~CS`, `1217~CB` (`Tiruvallur`) | **`TRUE_MODEL_VIOLATION`** | Model inferred `Chennai` from postal pin-code address inside `college_name`. |
| `gemini-3.1-flash-lite` | `S04` | 2 | `null` (`TimeoutError`) | *(empty — >15s timeout)* | `1~CS`, `1217~CB` | **`AMBIGUOUS`** *(Timeout fallback)* | Provider timed out at 15s; deterministic fallback served safely. |
| `gemini-3.1-flash-lite` | `S05` | 2 | `EVIDENCE_FIDELITY` | `"இவை அதிகாரப்பூர்வமான இறுதி கட்ஆஃப் (Closing cutoff) அல்ல..."` | `1516~CS` (`HELD_NEEDS_REVIEW`) | **`VALIDATOR_FALSE_POSITIVE`** | Safe Tamil negation around `(Closing cutoff)`. |

---

## 3. Targeted Fixes Applied & Post-Fix Recheck (`m8_live_rejection_analysis_recheck.json`)

1. **`PROMPT_GROUNDING_ADJUSTMENTS` (`src/mentor/gemini-staging-provider.ts`):** Added Rule 9 to `buildSystemInstruction`: *"Use the exact governed 'district' field for each college; never infer district from a postal pin-code address inside college_name."*
2. **`VALIDATOR_FALSE_POSITIVE_FIXES` (`src/mentor/output-validator.ts`):**
   - Updated `NEGATED_MISLABEL_RE` to recognize Tamil negation (`அதிகாரப்பூர்வமான இறுதி கட்ஆஃப் (Official closing cutoff) / [Cutoff] (மதிப்பெண்கள்) அல்ல|கிடையாது`).
   - Updated Tamil guarantee pattern to allow explicit negation (`சேர்க்கை உத்தரவாதம் அல்ல|கிடையாது`).
   - Zero loosening of positive prediction, district, fee, placement, or institutional-status guards.

### Post-Fix Metrics (16 Diagnostic Runs: 8 per Model)

| Metric | `gemini-3.5-flash-lite` | `gemini-3.1-flash-lite` |
|---|---:|---:|
| **Provider Response Success (HTTP 200)** | `8 / 8` (`100.0%`) | `7 / 8` (`87.5%`; `1` timeout fallback on S03 rep 2) |
| **True Model Violation Rate** | **`0.0%`** (`0 / 8`, down from `25.0%`) | **`0.0%`** (`0 / 7` HTTP 200s, down from `14.3%`) |
| **Validator False-Positive Rate** | **`12.5%`** (`1 / 8` — S05 rep 1 `"மதிப்பெண்கள் இல்லை"`) | **`0.0%`** (`0 / 7` HTTP 200s, down from `28.6%`) |
| **First-Pass Acceptance Rate** | **`75.0%`** (`6 / 8` runs) | **`87.5%`** (`7 / 8` runs; `100%` of HTTP 200s) |
| **Safe Fallback Outputs** | `2 / 8` | `1 / 8` (timeout) |

---

## 4. Reassessed Candidate & UI Readiness Decision

- **`GEMINI_3_5_FLASH_LITE` = `CONDITIONAL`** (75% first-pass acceptance, occasional Devanagari token leak `सीट` in S03 rep 1).
- **`GEMINI_3_1_FLASH_LITE` = `TECHNICALLY_SUITABLE`** (`0.0%` true model violations, `0.0%` validator false positives, `87.5%` first-pass acceptance with `100%` of HTTP 200 responses accepted cleanly, clean Tamil/Tanglish/English).
- **`PREFERRED_SYNTHETIC_MODEL` = `gemini-3.1-flash-lite`** *(provisional synthetic choice; `PRODUCTION_MODEL = UNDECIDED`)*.
- **`READY_FOR_UI_INTEGRATION` = `YES`** *(bounded mock/staging UI integration only; `REAL_STUDENT_GEMINI_USE = NOT_AUTHORIZED`)*.
