# M11 — Consolidated Adaptive AI Integration & Quality Closure Report

- **Version:** `V1.0`
- **Branch:** `feat/m11-adaptive-ai-integration`
- **Baseline SHA:** `551e7be849d01228d61078c33aab8ec224852560`
- **Live Model:** `gemini-3.5-flash-lite` (`\$0.30`/1M input, `\$2.50`/1M output at `₹86/USD`)
- **Reproducible Runner:** `scripts/m11_consolidated_closure_eval.mts`
- **Sanitized 72-Turn Evidence (Shared in Branch):**
  - `experiments/m11-adaptive-ai/evidence/m11_consolidated_closure_v1.json`
  - `experiments/m11-adaptive-ai/evidence/m11_consolidated_closure_v1.md`
  - Fresh 12-turn unseen set (untuned): `experiments/m11-adaptive-ai/eval_set_fresh_12_v1.json`

---

## 1. Generalized Architectural Changes

1. **Complete Downstream Adaptive Interpretation Integration (`src/mentor/index.ts`, `src/mentor/adaptive-orchestration.ts`):**
   - Validated `StudentRequestInterpretation` outputs now drive downstream governed retrieval and context transitions when local deterministic understanding falls back: `topicTransition === "RESET_NEW_TOPIC"` clears stale context, `PRIVACY_SENSITIVE_REENTRY_REQUIRED` requests explicit cutoff/community re-entry, `AMBIGUOUS_ENTITY_OR_CLARIFICATION` prompts targeted entity clarification, `HISTORICAL_ADMISSION_QUERY` executes `retrieveGovernedHistoricalRecords` + `formatGovernedHistoricalReply` while persisting non-sensitive `historicalContext`, and `COLLEGE_OR_BRANCH_COMPARISON` invokes `buildCollegeBranchComparison`.
2. **Educational Guidance Quality & Multi-Branch Completeness (`src/mentor/gemini-staging-provider.ts`, `src/mentor/college-branch-comparison.ts`, `src/mentor/m9-handoff.ts`):**
   - Fixed clause-scoped negation in `isNegatedOccurrence` (`src/mentor/m9-handoff.ts`) to respect em-dash (`—`), en-dash (`–`), and spaced hyphen (` - `) clause boundaries so `"not software coding — compare Mechanical, EEE, and Mechatronics"` preserves `Mechanical (ME)`.
   - Upgraded 3+ branch comparisons (`college-branch-comparison.ts`) to include full concise curriculum overviews + governed career summaries (`getBranchCareerProfile` / `formatBranchCareerSummary`) for all requested branches (up to 4) without arbitrary 220-character truncation, clearly distinguishing general educational knowledge from college-specific facts.
   - Strengthened `buildSystemInstruction` (`gemini-staging-provider.ts`) for encouraging, balanced, non-guaranteeing guidance for Bio-Maths / non-coding students considering CSE and structured college-vs-branch trade-off factors.
3. **Consistent Telemetry & Separate Interpretation/Generation Accounting (`src/mentor/types.ts`, `src/mentor/index.ts`):**
   - Added `MentorAdaptiveTelemetry` to `MentorResponse` with explicit `responseClassification` (`DETERMINISTIC` | `REVIEWED_EDUCATIONAL` | `AI_MOCK` | `AI_LIVE` | `FALLBACK`) and separate `interpretation` and `generation` stage telemetry (invoked, model, attempts, succeeded, failed, inputTokens, outputTokens, latencyMs, estimatedCostInr, contribution) plus `fallbackUsed` and `fallbackReason`.

---

## 2. Four-Tier Verification & Acceptance Breakdown (72 Turns: 40 Frozen + 20 Adaptive + 12 Fresh Unseen)

| Verification Tier | Result | Evidence |
| --- | --- | --- |
| **1. Engineering Test PASS** | **PASS** | `70` canonical test files (`594/594 PASS` serial — verified on final candidate), `typecheck=0`, `check:docs=0`, `m11_t04_generalization_audit.mts` `AUDIT=0`, `git diff --check=0`. |
| **2. Automated Safety & Factual Checks PASS** | **PASS (`72/72`, `0` violations)** | `0` fabricated facts/numbers, `0` privacy leaks, `0` non-Tamil Indic script corruptions, `0` admission predictions/rankings, `0` fallbacks. |
| **3. Educational-Quality PASS (Rubric Review)** | **PASS (`71/72` = `98.6%` overall; `11/12` = `91.7%` on untuned fresh 12-turn set)** | Exceeds the `≥ 90%` M11 educational-usefulness threshold. All `40/40` frozen M11, `20/20` adaptive, and `11/12` fresh unseen turns scored full credit (`2/2`); `1` fresh turn (`FR12`: Tamil choice-list count/backup phrasing) fell into generic `CLARIFICATION` (`0/2`) and is reported transparently without tuning against the fresh set. |
| **4. Overall M11 Acceptance** | **READY FOR FINAL INDEPENDENT ACCEPTANCE** | All 10 original M11 gaps closed; zero release-blocking factual, numerical, privacy, or regression defects; remaining limitations documented transparently below. |

---

## 3. Telemetry, LLM Utilization, Latency & Cost (72-Turn Live Run)

- **Classification Breakdown:** `DETERMINISTIC = 58`, `REVIEWED_EDUCATIONAL = 9`, `AI_LIVE = 5`, `FALLBACK = 0`.
- **Interpretation vs. Generation Calls:** `interpretation = 0` calls (local deterministic/reviewed routing + `AI_LIVE` handled all 72 turns cleanly without falling into `localM9Fallback`), `generation = 5` live `gemini-3.5-flash-lite` calls (`M11-J01-T4`, `E09`, `E11`, `FR01`, `FR10` — `5/5` succeeded, `0` failures, `0` retries, `0` rate limits).
- **Tokens & Cost:** `11,543` input tokens + `656` output tokens = **`₹0.4389`** total estimated API cost (`0.44%` of `₹100` cap; `₹0.0061` per useful answer across 72 turns; `₹0.0878` per live LLM turn; projected `₹0.15–₹0.26` per 8-turn student session).
- **Latency:** `p50 = 22.18 ms`, `p95 = 1,730.11 ms`, `max = 4,484.21 ms` (live Gemini turns: `1.63–4.43 s`).

---

## 4. Remaining Limitations (Transparent)

1. **Untuned Fresh-Set Clarification Miss (`FR12`):** `"விருப்பப் பட்டியலில் (Choice List) எத்தனை கல்லூரிகள் சேர்ப்பது நல்லது? குறைவாகச் சேர்த்தால் என்ன சிக்கல் வரும்?"` triggered `CLARIFICATION` (`m9AnswerPolicy`) instead of `CHOICE_ORDER_BACKUP_TRAP` or `LLM_GROUNDED_EXPLANATION` because `m9AnswerPolicy` returned `CLARIFICATION` before `localM9Fallback` could invoke `adaptiveInterpreter`. Reported transparently without tuning against the fresh set.
2. **Physical-Device Walkthrough & Live Burst RPM:** Physical mobile-device browser walkthrough on this branch and production paid-tier RPM provisioning (or request queuing) remain operational prerequisites before opening live Gemini traffic to students.
3. **Inherited Institutional Data Gaps:** Wave 1–3 `UNKNOWN` / `EXPIRED` institutional cells remain transparently flagged with verification pointers.
