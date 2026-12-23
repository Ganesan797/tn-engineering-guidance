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

## 12. Final Gate Template

```text
EXPERIMENT_RESULT = PENDING_LIVE_EXECUTION
RECOMMENDED_APPROACH = PENDING
MISSION_ALIGNMENT = PENDING
FACTUAL_RELIABILITY = PENDING
EDUCATIONAL_VALUE = PENDING
CONVERSATION_INTELLIGENCE = PENDING
LLM_UTILIZATION = PENDING
COST_AND_LATENCY = PENDING
PRIVACY_RESULT = PENDING
IMPLEMENTATION_COMPLEXITY = PENDING
PRODUCTION_INTEGRATION_RECOMMENDATION = PENDING
OWNER_ARCHITECTURE_APPROVAL = PENDING
```
