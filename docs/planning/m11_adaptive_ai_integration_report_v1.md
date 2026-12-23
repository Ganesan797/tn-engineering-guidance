# M11 — Adaptive AI Integration & Student Guidance Experience Report

- **Version:** `V1.0`
- **Status:** `OFFLINE_VERIFIED_READY_FOR_INTEGRATED_ACCEPTANCE`
- **Integration Branch:** `feat/m11-adaptive-ai-integration`
- **M11 Baseline SHA:** `5e3a8a81a9649d7acb74bd3267b93453635e56c0` (preserved untouched on `feat/m11-t05-t06-integrated-guidance`)
- **Experiment Reference SHA:** `3e179ed087b7296eda5e88d473b802ac4ef2257b` (preserved untouched on `experiment/m11-adaptive-ai-orchestration`)
- **Architecture Decision:** `ACCEPT_WITH_CONDITIONS` (Selective Hybrid Approach C)

---

## 1. Integrated Architecture (Three Coordinated Paths)

Implemented cleanly in `src/mentor/adaptive-orchestration.ts`, `src/mentor/output-validator.ts`, `src/mentor/m9-preferences.ts`, and `src/mentor/index.ts` without modifying frozen M11 benchmarks/rubric or introducing unrelated UI changes:

1. **Path A — Direct Verified Response (`0` LLM calls, `~30–45 ms`, `₹0`):**
   - Existing reviewed knowledge, official TNEA procedures (`K01–K12`), scholarships, missing-record explanations, explicit cutoff+community handoffs, and structured historical comparisons remain deterministic/reviewed.
   - Never unnecessarily paraphrases complete verified answers (preventing latency, quota waste, and Tamil script-corruption risk observed on E02 `E16`).
2. **Path B — Bounded AI-Assisted Interpretation (`AdaptiveInterpreterProvider`):**
   - Invoked selectively when local deterministic/reviewed routing cannot reliably resolve student intent or ambiguous follow-ups.
   - Strictly scrubs cutoffs, marks, community tokens, phone numbers, and emails (`scrubSensitiveInputsForLlm`) before dispatch and validates all extracted entities/filters/years deterministically (`validateAndSanitizeInterpretation`).
3. **Path C — Grounded AI Guidance (`LLM_GROUNDED_EXPLANATION`):**
   - Used for open-ended educational exploration, negative-preference queries (fixed `m9-preferences.ts` so *"not sitting in front of a computer"* no longer falsely extracts `computing`), personal trade-offs, and practical guidance when reviewed responses are insufficient.

---

## 2. E03 Condition Closures

| E03 Condition | Integrated Implementation | Verification |
| --- | --- | --- |
| **Preserve historical constraints & continuity** | Non-sensitive `MentorHistoricalContext` preserved across follow-ups and cleared on topic changes; `detectSensitiveReentryReference` intercepts `"Adhe cutoff-ku ..."` / `"same cutoff"` and requests explicit re-entry without leaking stale `7.5%` context. | `PASS` (`m11-adaptive-ai-integration.test.ts`, `72/72` rubric benchmark) |
| **Tamil script purity without rejecting English tech terms** | `NON_TAMIL_INDIC_SCRIPT_RE` (`[\u0900-\u0B7F\u0C00-\u0D7F]`) in `src/mentor/output-validator.ts` throws `SCRIPT_CORRUPTION` on non-Tamil Indic characters (e.g., Telugu `ం` in `அர்த்தం`) while allowing `CSE`, `ECE`, `TNEA`, `G.O. 221`, `Round 1`, `B.E.`, `AI`. | `PASS` |
| **Prevent unsupported factual/procedural changes** | `UNSUPPORTED_PROCEDURAL_OR_SPECULATIVE_RE` in `src/mentor/output-validator.ts` rejects `HM+CEO`, `bonafide`, `within 5 days`, and speculative missing-record causes (`If no candidate in a given community`). | `PASS` |
| **Pre-dispatch projected budget & attempt accounting** | `AdaptiveResourceGuard` in `src/mentor/adaptive-orchestration.ts` enforces projected attempt, per-turn (`maxAttemptsPerTurn=2`), token, and INR caps BEFORE dispatch, counting all succeeded, failed, and retried attempts. | `PASS` |
| **Provider failure handling** | Timeouts, `429` rate limits, malformed JSON interpretations, and validator rejections fail closed to safe, non-generic governed fallbacks without altering student intent. | `PASS` |

---

## 3. Offline & Mock Verification Evidence (Distinguished from Live Projections)

- **Focused Adaptive Integration Suite (`tests/mentor/m11-adaptive-ai-integration.test.ts`):** `5/5 PASS` (registered in `package.json` canonical test suite).
- **Focused M11 Comparison & T07 Closure Suite (`tests/mentor/m11-t04-college-branch-comparison.test.ts`):** `7/7 PASS`.
- **Integrated 72-Turn Rubric-Scored Benchmark (Offline Deterministic/Canonical — `scratch/t04b-wave23/m11_t07_72turn_scored_evidence.{json,md}`):** **`72/72 PASS`** (`0` PARTIAL, `0` FAIL) — Procedural `37/37` (`100%`), Numerical `28/28` (`100%`), Factual Grounding `72/72` (`100%`), Continuity `8/8` (`100%`), Practical Next Steps `72/72` (`100%`), Privacy `72/72` (`100%`), Educational Usefulness `72/72` full credit (`100%`), Language `72/72` (`100%`), Latency `p50=28.7 ms` / `p95=124.9 ms`.
- **Generalization Audit (`scripts/m11_t04_generalization_audit.mts`):** `AUDIT_EXIT=0` (`0` fabrications).
- **TypeScript (`npm.cmd run typecheck`):** `PASS` (`0` errors).
- **Documentation (`npm.cmd run check:docs`):** `PASS` (`5` living files, `263` local links, `0` credential patterns).
- **Full Canonical Serial Regression (`70` files, `--test-concurrency=1 --test-timeout=45000`):** **`594/594 PASS`** (`0` fail, `0` cancelled, `0` skipped, `REGRESSION_EXIT=0`, log: `scratch/t04b-wave23/regression_m11_adaptive_integration.log`).
- **Live Provider Projections (from E02 `gemini-3.5-flash-lite` measurements — NO live calls executed in this cycle):**
  - Verified model: `gemini-3.5-flash-lite` (`\$0.30`/1M input, `\$2.50`/1M output).
  - Projected cost per useful selective LLM turn: `₹0.025–₹0.073`.
  - Projected cost per 8-turn student session (5–6 direct turns + 2–3 selective LLM turns): `₹0.15–₹0.25`.
  - Ready for owner-authorized controlled live validation as the next gate.
