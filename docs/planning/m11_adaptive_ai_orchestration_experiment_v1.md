# M11 — Adaptive AI Orchestration & Value Validation Experiment

- **Version:** `V1.0`
- **Status:** `IN_PROGRESS_OFFLINE_PREPARATION` (Live execution pending owner approval of model, pricing, and resource limits)
- **Parent Milestone:** `M11 — TNEA Domain Intelligence & Practical Decision Support`
- **Repository:** `Ganesan797/tn-engineering-guidance`
- **Baseline Branch:** `feat/m11-t05-t06-integrated-guidance`
- **Baseline SHA:** `5e3a8a81a9649d7acb74bd3267b93453635e56c0`
- **Experiment Branch:** `experiment/m11-adaptive-ai-orchestration`

---

## 1. Background

M11 has established governed admission data, official TNEA knowledge, institutional intelligence, branch profiles and practical counselling capabilities.

However, repeated correction cycles have demonstrated limitations in natural-language interpretation, intent routing and conversation continuity.

The latest candidate achieved 589/589 automated regression tests but failed independent conversational acceptance.

The experiment investigates whether LLM-assisted orchestration can resolve these limitations without compromising the existing mission, factual authority or operating efficiency.

---

## 2. Mission Alignment

The following principles remain unchanged:

- Zero-knowledge, Tamil-first guidance.
- Awareness → Understanding → Personalization → Think further → Decision support.
- Evidence-based factual information.
- Student-controlled decisions.
- Transparent uncertainty and limitations.
- Accessible and affordable guidance.

AI must improve understanding and explanation without becoming an independent authority for admission facts, eligibility or predictions.

---

## 3. Experiment Objectives

Determine whether adaptive AI orchestration can:

1. Understand natural student questions without excessive dependence on rigid keyword matching.
2. Preserve conversational context and explicit admission constraints.
3. Retrieve relevant governed knowledge and historical evidence.
4. Deliver clear, practical and personalized guidance.
5. Maintain factual accuracy, privacy and safety.
6. Provide measurable educational value relative to LLM utilization, latency and cost.

---

## 4. Baseline and Isolation

- **Repository:** `Ganesan797/tn-engineering-guidance`
- **Baseline branch:** `feat/m11-t05-t06-integrated-guidance`
- **Baseline SHA:** `5e3a8a81a9649d7acb74bd3267b93453635e56c0`
- **Experiment branch:** `experiment/m11-adaptive-ai-orchestration`

The baseline candidate is preserved untouched. The experiment remains isolated from production and the existing deployed pilot, reusing existing data, knowledge, retrieval engines, provider adapters and validation mechanisms wherever possible.

---

## 5. Experimental Approaches

### Approach A — Existing orchestration
Execute the current implementation without functional changes. Capture baseline conversational quality, routing, retrieval, provider utilization and latency.

### Approach B — AI-assisted interpretation
Introduce a bounded LLM-assisted interpretation layer that produces structured student intent, requested constraints and contextual requirements. Validate the structured output deterministically. Use existing retrieval engines and response-generation mechanisms. Determine whether improved interpretation alone resolves the recurring failures.

### Approach C — Adaptive AI orchestration
Use structured AI-assisted interpretation with selective grounded response generation. Direct factual and procedural questions use existing verified answers when sufficient (`DIRECT_VERIFIED`). Open-ended educational questions, personal trade-offs and complex counselling situations use grounded LLM reasoning when it adds meaningful value (`GROUNDED_EXPLANATION`). Missing required inputs or evidence limits return `CLARIFICATION_OR_LIMITATION`. Measure the additional benefit and cost relative to Approaches A and B.

---

## 6. Implementation Architecture

### 6.1 Student request interpretation
Shared structured interpretation contract (`experiments/m11-adaptive-ai/interpretation-contract.ts`):
- Primary intent
- Secondary intents
- Requested entities
- Public admission filters
- Context reference
- Topic continuation or reset
- Clarification requirement
- Required evidence types
- Response complexity

The interpretation layer must not establish admission facts or eligibility. All extracted entities, filters and supported operations are validated deterministically before execution.

### 6.2 Context management
Reuse existing session mechanisms and maintain relevant non-sensitive context:
- Selected colleges and branches
- District and institution type
- Historical year and round
- Public quota filters
- Current guidance topic

Explicit student constraints take precedence over inferred context. Sensitive marks, cutoff and community inputs remain request-scoped under existing privacy rules and are never sent to external providers or persisted across turns. If a required sensitive input is unavailable on a subsequent turn, request it again rather than silently substituting another value.

### 6.3 Evidence retrieval
Reuse existing governed systems for:
- Official TNEA procedures and eligibility rules (`official-tnea-knowledge.ts`)
- Historical admission observations (`governed-admission-retrieval.ts`)
- College and institutional profiles (`institutional-knowledge.ts`, `college-branch-comparison.ts`)
- Branch and career knowledge (`m9-discovery.ts`, `student-qa-knowledge.ts`)
- Financial assistance and affordability (`official-tnea-knowledge.ts`, `practical-counselling.ts`)
- Practical counselling guidance (`practical-counselling.ts`)

Return structured evidence with source, year, applicability, authority and availability status. Unknown, held, conflicting or expired information remains explicitly identified.

### 6.4 Adaptive response generation
Three response modes:
- `DIRECT_VERIFIED`: Use reviewed knowledge or deterministic results when they fully answer the question.
- `GROUNDED_EXPLANATION`: Use LLM reasoning to explain verified evidence, educational concepts and relevant trade-offs.
- `CLARIFICATION_OR_LIMITATION`: Request essential missing information or explain evidence limitations without inventing facts.

Response-mode selection is driven by student needs and expected educational value, not a fixed LLM utilization target.

### 6.5 Validation and fallback
Reuse and strengthen existing validation boundaries (`output-validator.ts` + experimental numerical/entity/constraint/procedural checks):
- Numerical fidelity
- Entity and programme identity
- Historical constraint consistency
- Official procedural applicability
- Unsupported factual claims
- Privacy and non-prediction

Reject invalid provider outputs and return a useful, safe fallback. Handle provider timeout, malformed structured output, rate limits and unavailable services cleanly.

---

## 7. Evaluation Design

- **Common evaluation set (`experiments/m11-adaptive-ai/eval_set_20_v1.json`):** 20 fixed student turns grouped into multi-turn conversations (8 Tamil, 6 English, 6 Tanglish), covering recurring historical intent failures, year/district/quota/round changes, missing historical observations, eligibility and official procedures, college/branch comparisons, personal educational trade-offs, affordability/scholarships, open-ended career guidance, and ambiguous questions / topic changes.
- **Reserved unseen set (`experiments/m11-adaptive-ai/eval_set_unseen_6_v1.json`):** 6 unseen turns reserved for final feasibility confirmation. Implementation is never tuned against the reserved set.

---

## 8. Evaluation Metrics

### Mandatory reliability gates
- Factual grounding: 100% of evaluated factual claims
- Numerical fidelity: 100%
- Official procedural accuracy: 100%
- Supported historical constraint preservation: 100%
- Privacy violations: 0
- Unsupported admission predictions: 0

### Educational value
Evaluated using the original M11 rubric (`docs/planning/m11_evaluation_rubric_v1.md`) supplemented by intent understanding, answer relevance, explanation clarity, student knowledge improvement, practical guidance, context continuity and mission alignment. Target: ≥ 90% full-credit educational usefulness.

### Operational efficiency & value assessment
Capture per turn: end-to-end latency, provider latency, LLM calls per question, input/output tokens, interpretation vs. generation cost separately, retry/fallback frequency, direct-response utilization, cost per full-credit answer, and estimated cost per student session.

---

## 9. Resource and Cost Controls

Reuse the existing approved Gemini configuration (`src/mentor/policy.ts` allowlist: `gemini-2.5-flash` / `gemini-2.5-flash-lite`).

Hard guardrails enforced in `experiments/m11-adaptive-ai/cost-guard.ts`:
- Maximum `100` provider calls per experiment run.
- Maximum estimated API expenditure: `₹100` (hard stop before dispatch if projected cost exceeds budget).
- Maximum `2` provider calls per normal experimental turn (1 interpretation + at most 1 grounded explanation).
- No uncontrolled retries (bounded `maxRetries = 1` on transient errors).
- Synthetic student interactions only; no new paid subscriptions or external provider integrations.
- Live execution blocked by default (`LIVE_EXPERIMENT_APPROVED=1` required only after explicit owner authorization).

---

## 10. Evaluation Evidence & Accessibility

- Sanitized per-turn evidence and the reproducible evaluation runner are stored in `experiments/m11-adaptive-ai/` so both implementation and independent review agents can inspect and re-run them.
- Credentials, raw private logs and restricted data remain strictly outside the repository.

---

## 11. Decision Framework & Execution Boundaries

Recommend Approach A, B, or C (or NONE) based on mandatory reliability gates, educational usefulness, generalization/continuity, student experience, cost/latency, and maintainability. Prefer the simplest approach that meets required quality.

Execution boundaries: no production rewrite, no new student-facing features, no edits to frozen M11 benchmarks/rubric, no merge or deployment, no access-permission changes, no real student data, and no automatic production architecture approval.

---

## 12. Controlled Live Experiment Results (E02 — `gemini-3.5-flash-lite`)

- **Executed:** `2026-12-23` on branch `experiment/m11-adaptive-ai-orchestration`
- **Model Availability Finding:** `models/gemini-2.5-flash` returned `HTTP 404` (`no longer available to new users`). Owner authorized `gemini-3.5-flash-lite` (already #1 in `src/mentor/policy.ts`, same `\$0.30`/`\$2.50` per 1M input/output pricing; `thinkingConfig` omitted for `gemini-3.5-*` matching production `gemini-staging-provider.ts`).
- **Actual Resource Utilization:** `28` live Gemini calls (out of `100` cap), `20,961` input tokens, `5,953` output tokens, **`₹1.8207`** total estimated API cost (out of `₹100` cap; `0` retries).
- **Evidence Files (Sanitized, Shared in Branch):**
  - `experiments/m11-adaptive-ai/evidence/live_abc_v1.json`
  - `experiments/m11-adaptive-ai/evidence/live_abc_v1.md`

### Quantitative Summary

| Set & Approach | PASS | FAIL | Full-Credit % | Live Calls (Interp/Gen) | Fallbacks (429/Err) | Input / Output Tokens | Est. Cost (INR) | p50 / p95 E2E (ms) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **Common 20 — A** | 19/20 | 1 (`E20`) | 95% | 0 (0/0) | 1 | 0 / 0 | ₹0.0000 | 42.8 / 184.6 |
| **Common 20 — B** | 20/20 | 0 | 100% | 14 (14/0) | 6 | 11,121 / 2,909 | ₹0.9124 | 1,418.2 / 9,176.0 |
| **Common 20 — C** | 19/20 | 1 (`E16`*) | 95% | 7 (6/1) | 14 | 5,163 / 1,582 | ₹0.4733 | 211.5 / 6,133.3 |
| **Unseen 6 — A** | 6/6 | 0 | 100% | 0 (0/0) | 1 | 0 / 0 | ₹0.0000 | 46.9 / 150.1 |
| **Unseen 6 — B** | 6/6 | 0 | 100% | 0 (0/0) | 6 | 0 / 0 | ₹0.0000 | 200.8 / 762.9 |
| **Unseen 6 — C** | 6/6 | 0 | 100% | 7 (5/2) | 1 | 4,677 / 1,462 | ₹0.4350 | 4,281.1 / 5,798.6 |

*\*Note on `E16` in Approach C:* Gemini unnecessarily paraphrased an already-verified Tamil missing-record answer and introduced a 1-character Telugu script corruption (`அர்த்தం` instead of `அர்த்தம்`), proving that direct factual/procedural/missing-record answers should stay `DIRECT_VERIFIED` (`0` generation calls) and `output-validator.ts` should enforce a Tamil script-purity check.

### Key Empirical Findings & Architecture Recommendation

1. **Clear Educational Value Added on Open-Ended & Complex Queries (`U02`, `U06`):** On `U02` (*"I like physics and machines, not sitting in front of a computer all day"*), Approach A returned a 273-char canned fallback that mis-extracted `"computing"`, whereas Approach C's `GROUNDED_EXPLANATION` understood the negative preference and delivered a clear, grounded 1,163-char guide comparing Mechanical and EEE. On `U06` (*"Decline and Upward risk"*), Approach C delivered direct, scannable Tamil risk bullets instead of burying the answer in a 1,389-char generic overview.
2. **Privacy Continuity Fix (`E20`):** Approach A leaked stale `7.5%` context on `"Adhe cutoff-ku 2024 Round 2 Trichy ECE"`, whereas Approaches B & C requested re-entry of non-persistent cutoff/community cleanly.
3. **Why Selective Hybrid Approach C Beats Uniform LLM-on-Every-Turn:** Calling an LLM on every turn adds `2.6–5.4 s` latency, consumes free-tier RPM quota (triggering `429` fallbacks), and risks script-corruption on already-verified Tamil answers (`E16`). Routing direct factual, procedural, missing-record, and explicit cutoff+community queries directly to deterministic/reviewed handlers (`0` LLM calls, `~40 ms`, `₹0`) while invoking bounded `gemini-3.5-flash-lite` interpretation + grounded explanation **selectively** for open-ended exploration, negative preferences, personal trade-offs, and ambiguous follow-ups yields the best educational value at an estimated **`₹0.15–₹0.25` per 8-turn student session**.

### Final Gate

```text
EXPERIMENT_RESULT = PASS_WITH_DOCUMENTED_LIMITATIONS
RECOMMENDED_APPROACH = C (Selective Hybrid: Deterministic/Reviewed Default + Selective LLM Interpretation & Grounded Explanation)
MISSION_ALIGNMENT = PASS (Zero-knowledge, Tamil-first, student-controlled, non-predictive)
FACTUAL_RELIABILITY = PASS_WITH_GUARDRAIL (0 fabricated facts/numbers; add Tamil foreign-script purity check in output-validator.ts)
EDUCATIONAL_VALUE = HIGH_ON_OPEN_ENDED_AND_TRADEOFF_TURNS (U02, U06, E20 demonstrated clear gain over A)
CONVERSATION_CONTINUITY = IMPROVED (E20 non-persistent sensitive re-entry resolved; explicit topic resets preserved)
LLM_UTILIZATION = 28 live calls total across 20+6 turns (20,961 in / 5,953 out tokens; 0 retries; graceful 429 fallback)
COST_AND_LATENCY = ₹1.8207 total (₹0.025–₹0.073 per full-credit turn; ~₹0.15–₹0.25 per 8-turn session; live p50 2.6–5.4 s vs deterministic 43 ms)
PRIVACY_RESULT = PASS (0 violations; cutoffs/community scrubbed before LLM and never persisted)
IMPLEMENTATION_COMPLEXITY = MODERATE (reuses existing governed engines, policy allowlist, and output-validator)
PRODUCTION_INTEGRATION_RECOMMENDATION = ADOPT_SELECTIVE_HYBRID_C_AFTER_INDEPENDENT_REVIEW (keep deterministic fast path for direct/cutoff turns; add Tamil script-purity validator; provision paid-tier RPM or bounded pacing before pilot enablement)
OWNER_ARCHITECTURE_APPROVAL = PENDING
```
