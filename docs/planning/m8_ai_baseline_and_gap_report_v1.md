# M8-T01 — Current AI Baseline & Architecture Reconciliation Report v1

- **Document ID:** `DOC-PLAN-M8-AI-BASELINE-V1`
- **Date:** `2026-11-29`
- **Branch:** `m8-state-aware-mentor`
- **Task:** `M8-T01` (Review / Reconciliation Only — zero implementation changes, zero Gemini calls)

---

## 1. Exact Repository State

- **`PRE_REPORT_BRANCH_STATE`:** `738066c778f19e63f04d0eaaca07248d82090d76` *(branch/setup predecessor SHA before introducing this report)*
- **`REPORT_REVIEW_HEAD`:** `a67ef3cdac7bc5914015bc4a18ad15b3871d8c89` *(commit that introduced this report; reconciled in the subsequent T01 documentation-correction commit on `m8-state-aware-mentor`)*
- **`ORIGIN_MAIN`:** `5fedcf38c8423ebbd109ac11822cf01e93a73b87`
- **`CURRENT_BRANCH`:** `m8-state-aware-mentor`
- **`BRANCH_BASE_SHA`:** `5fedcf38c8423ebbd109ac11822cf01e93a73b87` (matches latest `origin/main`)
- **`WORKTREE`:** `CLEAN` (prior to T01 edits)

### Relevant Recent Commits
- `738066c` — `docs(m8): create m8-state-aware-mentor baseline and record M7/M8 plan`
- `5fedcf3` — `feat(m9): decouple annual data cycles into manifest and verify $0 offline turnkey resilience`
- `87c912b` — `feat(m8): add deterministic Smart Choice Order Auditor` *(reconciled as core choice-list safety / M7 follow-up; Upward Movement inversion heuristic marked for correction/removal before core-product acceptance)*
- `1caefbd` — `feat(ui): complete Task 3.1 printable 1-page choice worksheet kit with Past Minimums and tick-box`
- `5886b39` — `feat(mentor): complete Milestone K-1 canonical FAQ registry, India Sudar persona, and quick-prompt pills`
- `f82161c` — `feat(mentor): complete Milestone AI-1 frozen LLM boundary, output validator, and 15-case Tamil regression suite`
- `54b9e6a` — `docs: lock M7-M8 dual-track execution blueprint and update baseline status`
- `f1b44a9` / `99d37dc` / `0e5aefe` / `e1ba68f` / `988ee5d` — Gemini staging timeout/model diagnostic iterations
- `0815ef9` — `feat(mentor): add staging-only Gemini adapter with 15 RPM throttle and fail-closed fallback`
- `ab65092` — `feat: add governed mock mentor explanation foundation`

---

## 2. Current AI Mission Alignment

- **`AI_MISSION_ALIGNMENT = PASS`**
- Verified across `src/mentor/` and `src/ui/m5-guidance-view.ts`:
  - No eligibility decision by LLM; no cutoff calculation by LLM.
  - No ranking/prediction (`detectBlockedRequest()` intercepts before provider routing).
  - No automatic shortlist ordering (`shortIds` are immutable; student owns final order).
  - AI is optional (`MENTOR_QA_ENABLED` defaults to `"0"`); deterministic product works 100% with AI disabled (`tests/smoke/offline-turnkey.test.ts`).

---

## 3. Current End-to-End AI Call Chain

`CURRENT_AI_CALL_CHAIN`:
`Shortlist UI (.mentor-explain-details) -> POST /api/mentor/explain -> explainWithMentorAsync -> resolveMentorConfig -> minimizeQuestionText -> resolveBoundedContext -> routeMentorRequest -> [empty-question bypass OR buildLlmContextPayload -> GeminiStagingMentorProvider.explainWithContract -> validateLlmReply -> MockMentorProvider fallback] -> JSON MentorResponse`

| Stage | Input | Output | Authoritative? | Provider-Specific? | Student-Visible? |
|---|---|---|---|---|---|
| 1. UI (`src/ui/m5-guidance-view.ts:3138-3163`) | Click + input (`<=280` chars) + `shortIds.slice(0,6)` | `POST /api/mentor/explain` JSON | No | No | Yes (collapsed widget) |
| 2. HTTP Entry (`scripts/mvp-server.mjs:285-322`) | Raw body (`<=8192`B) | Parsed `MentorRequest` / HTTP `400`/`413`/`200` | Yes | No | HTTP response only |
| 3. Config Gate (`src/mentor/policy.ts:109-143`) | `process.env` | `MentorConfig` (`enabled`, `provider`, `configError`) | Yes | **Yes** (`gemini`, `MENTOR_STAGING_AUTHORIZED`, `GEMINI_API_KEY`) | Disabled/blocked notice |
| 4. Minimization (`src/mentor/policy.ts:100-107`) | Raw question string | Redacted string (`[redacted-email/phone/id]`) | Yes | No | No |
| 5. Context Resolver (`src/mentor/context-resolver.ts:57-201`) | `contextIds`, filters, `year/round/quota/community` | `BoundedExplanationContext` | Yes | No | Reflected in reply |
| 6. Router (`src/mentor/router.ts:115-313`) | `request`, `minimizedQuestion`, `context` | `BLOCKED_REQUEST` / `INSUFFICIENT_EVIDENCE` / `CANONICAL_REVIEWED` / `DETERMINISTIC` / `AI_EXPLANATION_MOCK` | Yes | No | Yes (routes 1–4 return directly) |
| 7. Empty-Question Bypass (`src/mentor/index.ts:221-238`) | `minimizedQuestion.trim() === ""` | Immediate `MockMentorProvider` reply (`0` LLM calls) | Yes | No | Yes |
| 8. LLM Payload Builder (`src/mentor/context-resolver.ts:207-263`) | `BoundedExplanationContext`, `intent`, `question` | `LlmContextPayload` | Yes | No | No |
| 9. Gemini Adapter (`src/mentor/gemini-staging-provider.ts`) | `LlmContextPayload` | `LlmProviderResult` (`reply`, `usage`) | No | **Yes** (REST `v1beta`, `thinkingConfig`) | No (goes to validator) |
| 10. Output Validator (`src/mentor/output-validator.ts`) | `rawText`, `LlmContextPayload` | Validated `reply` or throws `UnsafeModelOutputError` | Yes | No | No |
| 11. Fallback (`src/mentor/index.ts:269-289`) | Any error from stage 9–10 | `MockMentorProvider.explain()` reply | Yes | Partially (`[Mock fallback: ...]`) | Yes |

---

## 4. Current Gemini Provider Review (`src/mentor/gemini-staging-provider.ts`)

- **`GEMINI_PROVIDER_STATUS`:** Staging-only adapter implemented (`STAGING_GEMINI` mode), gated behind `MENTOR_QA_ENABLED=1` + `MENTOR_QA_PROVIDER=gemini` + `MENTOR_STAGING_AUTHORIZED=1` + `GEMINI_API_KEY`.
- **`MODEL_CONFIGURATION`:** Single model configured via `MENTOR_GEMINI_MODEL`, defaulting to `gemini-3.6-flash` (`DEFAULT_MODEL = "gemini-3.6-flash"`).
- **`RUNTIME_MODEL_DISCOVERY`:** Removed in `f82161c` (no `v1beta/models` loop or multi-model cascade).
- **`RETRY_POLICY`:** Zero general HTTP retries; only 1 internal `400` retry disabling `thinkingConfig: { thinkingBudget: 0 }` if a model rejects `thinkingConfig`.
- **`TIMEOUT_POLICY`:** `AbortSignal.timeout(15000)` (`15s` default).
- **`THINKING_CONFIGURATION`:** Sends `thinkingConfig: { thinkingBudget: 0 }` initially; falls back to omitting `thinkingConfig` on HTTP `400`.
- **`RATE_LIMIT`:** In-memory `SlidingWindowRateLimiter` capped at `15 RPM` (`60_000ms` window); throws `StagingRateLimitError` when exceeded.
- **`TOKEN_LIMITS`:** `maxOutputTokens: 1024`; reply clamped to `MAX_RESPONSE_LENGTH = 900` chars.
- **`ERROR_HANDLING` & `LOGGING`:** Non-200 extracts sanitized `error.message` (`<=100` chars); `index.ts` logs `mentor_gemini_ok model=... latency_ms=... in_tokens=... out_tokens=... chars=...` or `mentor_gemini_fallback reason=...` (redacting `AIza...` keys).
- **`FALLBACK_POLICY`:** Any provider, timeout, rate-limit, HTTP, or validation error discards the live output and returns `MockMentorProvider.explain()`.

---

## 5. Provider Abstraction Review

- **`PROVIDER_ABSTRACTION = GAP`**
- **Desired boundary:** `product/router/context -> LlmExplanationProvider -> Gemini implementation`.
- **Current Gemini-specific leakage outside `gemini-staging-provider.ts`:**
  1. `src/mentor/types.ts:4-10, 19, 94`: `MentorRouteType` includes `"AI_EXPLANATION_GEMINI"`, `MentorProviderName = "mock" | "gemini"`, `mentorMode: "MOCK_ONLY" | "STAGING_GEMINI"`.
  2. `src/mentor/policy.ts:112-129`: `resolveMentorConfig()` checks `rawProvider === "gemini"`, `MENTOR_STAGING_AUTHORIZED`, and `GEMINI_API_KEY` directly.
  3. `src/mentor/index.ts:2, 27, 239-290`: Imports `GeminiStagingMentorProvider`, exposes `geminiProvider?: GeminiStagingMentorProvider`, and logs `mentor_gemini_ok` / `mentor_gemini_fallback` + `[Gemini]` provenance tag.
  4. `tests/mentor/gemini-staging.test.ts`: Tests Gemini-specific env vars and provider class directly.

---

## 6. Request Contract Review

- **`CLIENT_REQUEST_CONTRACT`:** `{ intent?, language?, question?, contextIds?, activeFilters?, year?, round?, quota?, community?, knowledgeStage? }` (`src/mentor/types.ts:79-90`).
- **`CLIENT_FACTS_TRUSTED = NO`** — Client never supplies college names, cutoff marks, held status, eligibility, or source locators; all are resolved server-side from `COHORT_300_METADATA` and `HISTORICAL_OBSERVATIONS`.

---

## 7. Server-Side Deterministic Pre-Work

- **`PRE_LLM_DETERMINISTIC_BOUNDARY = PASS`**
- **`DETERMINISTIC_APPLICATION_STATE_AUTHORITY = PASS`** — The LLM cannot alter eligibility, historical evidence, year, round, quota/community, college/programme identity in application state, filters, shortlist membership, or shortlist order.
- **`GENERATED_PROSE_FACT_CONSTRAINT = PARTIAL`** — Current output validation (`src/mentor/output-validator.ts`) does not yet fully verify college names, branch names, round/quota/community claims, arbitrary unsupported factual prose, all numerical claims, or parent-explanation order semantics.
- **`LLM_FACT_AUTHORITY = PARTIAL`**
  > The LLM has no authority over deterministic application state, but generated student-visible prose is not yet fully constrained by post-generation factual validation. *(This is an output-boundary gap, not a deterministic-state gap.)*
- `resolveBoundedContext()` (`src/mentor/context-resolver.ts:57-201`) resolves canonical college ID/name/district/type, programme ID/name, governed year, round, quota, community, `DERIVED_PROVISIONAL_ALLOTMENT_MINIMUM_MARK`, observed historical mark, `evidenceState` (`AVAILABLE` / `NO_HISTORICAL_DATA` / `HELD_NEEDS_REVIEW`), held/no-data flags, immutable shortlist order, and official source locator before any LLM call.

---

## 8. LLM Context Minimization Review

- **`CURRENT_LLM_CONTEXT_FIELDS`:** `{ intent, language, student_question, selected_offerings[{ order, college_code, college_name, district, branch_code, branch_name, evidence_type, is_official_closing_cutoff, round, quota, community, evidence_state, observed_marks, hold_notice }], shortlist_order_immutable, truth_boundary }` (`src/mentor/types.ts:110-136`).
- **`LLM_CONTEXT_MINIMIZATION = PARTIAL / GAP` (marked `GAP` for intent-specific minimization):**
  - **Excluded cleanly:** Full student profile, raw +2 marks, all 300 colleges, search results, `relevant_reviewed_guidance`, `source_provenance` arrays, and unverified fee waivers.
  - **Gap:** `buildLlmContextPayload()` currently sends **all** available years (`2024`, `2025`, `2026`), `district`, and `community` for every offering regardless of whether the student's question asked about a single year or general parent simplification.

---

## 9. Routing Before Gemini

- **`ROUTING_BOUNDARY = PASS`** (with 1 documented edge case in Section 17 #3):
  - **Canonical reviewed:** TNEA, cutoff, 7.5%, Upward Movement, donation warning, and `faq-registry.ts` entries (`CANONICAL_REVIEWED`, `0` LLM calls).
  - **Deterministic:** Branch lists by code/alias/name, historical exploration queries, empty questions (`DETERMINISTIC` / `MockMentorProvider`, `0` LLM calls).
  - **Blocked:** Prompt injection, prediction (`safe/target/dream`, `will I get`, `% chance`), ranking/recommendation (`rank the colleges`, `recommend top colleges`, Tamil/Tanglish equivalents), `>6` or duplicate `contextIds` (`BLOCKED_REQUEST`, `0` LLM calls).
  - **LLM-eligible:** Non-empty explanation/comparison/parent-simplification questions that pass policy, canonical, deterministic, and unsupported-fact gates.

---

## 10. Canonical FAQ Layer Review (`src/mentor/faq-registry.ts`)

- **`CANONICAL_FAQ_STATUS`:** 5 bilingual (`ta`/`en`) rules implemented (`UPWARD_MOVEMENT`, `SEVEN_POINT_FIVE_SCOPE`, `CSE_IT_AIDS_DIFFERENCE`, `FIRST_GRADUATE`, `REQUIRED_DOCUMENTS`) in addition to `router.ts` canonical answers (`TNEA_DEFINITION`, `CUTOFF_MEANING`, `HISTORICAL_DATA`, `DONATION_WARNING`).
- **`CANONICAL_BYPASS = PASS`** (all matched FAQ queries return `CANONICAL_REVIEWED` with `0` LLM calls).
- **`FAQ_SOURCE_VERSIONING = GAP`**
  - **Classification:**
    - `UPWARD_MOVEMENT`: `OFFICIAL_RULE` + `REQUIRES_SOURCE_VERSIONING`
    - `SEVEN_POINT_FIVE_SCOPE`: `OFFICIAL_RULE` (cites Act 14/2021 & G.O. 221, lacks structured chunk `version`/`effective_date` fields) + `REQUIRES_SOURCE_VERSIONING`
    - `CSE_IT_AIDS_DIFFERENCE`: `GENERAL_EDUCATIONAL`
    - `FIRST_GRADUATE`: `OFFICIAL_RULE` + `TIME_SENSITIVE` + `REQUIRES_SOURCE_VERSIONING`
    - `REQUIRED_DOCUMENTS`: `OFFICIAL_RULE` + `TIME_SENSITIVE` + `REQUIRES_SOURCE_VERSIONING`

---

## 11. Output Validation Review (`src/mentor/output-validator.ts`)

- **`OUTPUT_VALIDATION = GAP`** (partial coverage):
  - **`POLICY_VALIDATION`:** `PASS` for `UNSAFE_OUTPUT_PATTERNS` + length `<= 900` chars.
  - **`ENTITY_FIDELITY`:** `PARTIAL` — checks 4-digit codes (excluding governed years) and `(1-4 digit)` / `college <code>` patterns against `selected_offerings`, **but does NOT validate college names, programme codes, programme names, round, quota, or community fidelity**.
  - **`NUMERICAL_FIDELITY`:** `PARTIAL` — checks decimals (`\d{2,3}\.\d{1,2}`) and 3-digit numbers (`100–200`) against `observed_marks` and `{7.5, 200}`, **but does not catch fabricated 2-digit numbers, fees (e.g., ₹50,000), or percentages outside `UNSAFE_OUTPUT_PATTERNS`**.
  - **`UNINTRODUCED_FACT_VALIDATION`:** `GAP` — no prose check preventing the LLM from introducing unverified hostel, placement, fee, or scholarship claims if not caught by numeric checks.

---

## 12. Failure & Fallback Behavior

`FAILURE_FALLBACK_MATRIX`:

| Condition | Current Outcome | Useful Deterministic/Mock Path Retained? |
|---|---|---|
| Timeout (`>15s`) | Caught in `index.ts`; returns `MockMentorProvider` (`status: "ok"`) | Yes |
| HTTP `400` (thinkingConfig) | Retries once without `thinkingConfig`; if still `400`, falls back to Mock | Yes |
| HTTP `404` / `429` / `503` | Throws; caught in `index.ts`; returns `MockMentorProvider` | Yes |
| Malformed provider JSON/empty | Throws; falls back to `MockMentorProvider` | Yes |
| Output validator rejection | Throws `UnsafeModelOutputError`; falls back to `MockMentorProvider` | Yes |
| Invalid / duplicate / `>6` context | Rejected before provider (`INVALID_CONTEXT_ID` / `CONTEXT_VALIDATION_ERROR`) | Yes (clear error) |
| No historical data | Explicit `NO_HISTORICAL_DATA` explanation | Yes |
| Held evidence (e.g. `1516`) | Explicit `HELD_NEEDS_REVIEW` explanation (`null` mark) | Yes |

---

## 13. Empty-Question Behavior

- **`EMPTY_QUESTION_LIVE_CALL = NO`**
- Verified at `src/mentor/index.ts:221-238`: `if (minimizedQuestion.trim() === "")` immediately returns `MockMentorProvider.explain(context, "")` (`provider: "mock"`, `route: "AI_EXPLANATION_MOCK"`), making `0` external API calls.

---

## 14. Tamil / Tanglish Tests Review

- **`TAMIL_TANGLISH_TEST_STATUS = STRONG (Mock/Routing) / GAP (Conversation & Real-Model Quality)`**
- **`MOCKED_TEST_COVERAGE`:**
  - `tests/mentor/tamil-regression.test.ts` (15 cases): covers plain Tamil canonical, Tamil+English terms, Tamil branch lookup, parent-readable Tamil, neutral Tamil compare, Tamil held record, Tamil unsupported facts (`hostel`, `placement`), Tamil prediction/ranking/recommendation/injection refusals, and Tanglish prediction/ranking/best refusals.
  - `tests/mentor/mock-mentor.test.ts`, `faq-registry.test.ts`, `gemini-staging.test.ts`: cover FAQ bypass, prediction/ranking variants, and mocked Gemini Tamil output.
- **Missing scenarios:** Multi-turn follow-up / ambiguous conversational clarification in Tamil/Tanglish, mixed-script Tanglish canonical FAQs (`upward movement na enna`), and numeric/entity fidelity attacks in Tamil prose.
- **`REAL_MODEL_QUALITY_EVIDENCE`:** **Unestablished** for current `src/mentor/` (earlier Render staging attempts hit `404` and `TimeoutError` before `f82161c`; no live synthetic evaluation run yet on `f82161c`+).

---

## 15. Previous Live-LLM Gate Work (`docs/experiments/live_llm_integration_gate_results_v2.md`)

- **`PREVIOUS_LIVE_LLM_GATE = PARTIAL (OWNER_REVIEWED_PARTIAL, 2026-09-30)`**
- **`PREVIOUS_GATE_PASSED = NO`**
- **`PREVIOUS_GATE_OPEN = YES`** (`G06–G08`, `J01–J05` unexecuted)
- Evidence from `docs/experiments/live_llm_integration_gate_results_v2.md`:
  - **Model:** `GEMINI` / `gemini-3.6-flash` (5 requests, USD `0.0120585`).
  - **Scenarios:** `G01` retained prior finding; `G02` `PASS` (minor quality finding); `G03` `GUIDANCE_QUALITY_FAIL` (asked CSE vs IT in CEG, answered CSE vs ECE — entity-fidelity failure); `G04` `PASS`; `G05` `FAIL — OUTPUT_VALIDATION_ERROR` (structured JSON contract failed).
  - **503 & Retry:** `G03` attempt 1 returned HTTP `503 UNAVAILABLE`; bounded retry succeeded on attempt 2.
  - **Governance pause:** `LIVE_LLM_GATE = PARTIAL`, `FURTHER_GEMINI_EXECUTION = PAUSED`, Tamil quality & bilingual fidelity remained unestablished.

---

## 16. Current Governance State

- **`GEMINI_STATUS`:** `PAUSED`
- **`LIVE_LLM_GATE`:** `PARTIAL`
- **`CON_IMPLEMENTATION_AUTHORIZED`:** `NO`
- **`FURTHER_GEMINI_EXECUTION`:** `PAUSED`
- **`REAL_STUDENT_AI_VALIDATION`:** `NOT_AUTHORIZED`
- **`PUBLICATION`:** `NOT_AUTHORIZED`
- *(Distinction: staging adapter code is present in `src/mentor/`, synthetic technical testing in `M8-T05` is separate from real-student AI pilot `M8-T09` and public deployment `PUBLICATION`.)*

---

## 17. Reconciled Codex Gaps (`CODEX_GAP_STATUS`)

1. College/branch **names** not fully validator-enforced (`output-validator.ts` checks codes only) → **`OPEN`**
2. Unintroduced factual prose validation remains incomplete (no fee/hostel/placement prose detector on LLM output) → **`OPEN`**
3. Comparison/explanation without explicit selected IDs can route to `AI_EXPLANATION_MOCK` when non-empty question doesn't match canonical/deterministic rules (`router.ts:302` checks `!hasSelectedContext && !question.trim()`) → **`OPEN`**
4. Parent explanation does not structurally enforce shortlist order preservation in output → **`OPEN`**
5. Payload sends all available years/district/community regardless of question-specific minimum → **`OPEN`**
6. Provider abstraction leaks Gemini-specific route/mode/config/class names outside adapter → **`OPEN`**
7. Tamil tests do not prove real Gemini quality (mocked `fetch` only) → **`OPEN`**
8. Invalid-year fallback (`normalizeYear` silently defaults unknown year to latest year instead of explicit validation error) → **`OPEN`**
9. Core Choice Auditor Upward Movement inversion heuristic (`src/m5/choice-auditor.ts`) is mission-incompatible → **`OPEN`** *(scheduled for correction/removal before core-product acceptance)*

---

## 18. Deterministic Pilot Independence

- **`CORE_PRODUCT_WITH_AI_OFF = FULLY_FUNCTIONAL`**
- Verified by `tests/smoke/offline-turnkey.test.ts` with `MENTOR_QA_ENABLED=0` (`$0` cost): Home (`/`), Cutoff Calculator (`/personal`), 300-College Directory (`/colleges`), Search & Multi-Year Comparison (`/m5-guidance`), Shortlist + Reordering + Print Worksheet + CSV/Text Export, Counselling Guidance, and held/no-data handling all operate without AI.

---

## 19. Conversation Readiness

- **`CONVERSATION_STATE_READY = NO`**
- **Missing:** Single-turn `MentorRequest` only (`question`, `contextIds`); no `conversation_topic`, bounded `recent_turns[]`, `student_preferences`, turn-cap/session-budget state, or Mentor → Site deterministic action requests.

---

## 20. RAG Readiness

- **`RAG_CURRENT_STATUS = EXPERIMENT_ONLY_NOT_WIRED_TO_MENTOR`** (`experiments/track-a-rag/` has prototype corpus/chunking/retrieval modules; `src/mentor/` has no RAG retriever, chunk store, or source-date/version metadata wired).
- **`RAG_READY_FOR_M8 = NO`**

---

## 21. Cost & Latency Measurement Readiness

- **`COST_TELEMETRY_READY = PARTIAL`** (`gemini-staging-provider.ts` extracts `inputTokens`/`outputTokens` and `index.ts` logs them to stdout, but there is no structured run-artifact writer, `thoughtsTokenCount` tracking, or session cost calculator).
- **`LATENCY_TELEMETRY_READY = PARTIAL`** (`index.ts` logs `latency_ms` per call to stdout, but lacks p50/p95 aggregation and HTTP error-rate counters for `404`/`429`/`503`).
- **M8-T02 needs:** Structured telemetry collector (non-PII) capturing model, input/output/thinking tokens, latency, HTTP status, validation outcome, and `%` turns avoiding LLM.

---

## 22. Competitor-Work Readiness

- **`COMPETITOR_RESEARCH_CURRENT = PRE_LLM_DIFFERENTIATION_REVIEW_ONLY`** (`docs/product/pre_llm_product_differentiation_review_v1.md` covers `tneacolleges.com` and `tneahelp.in` at pre-LLM product level; no conversational AI UX competitor review exists yet).
- **`M8_T03_RESEARCH_NEEDED = YES`**

---

## 23. Current vs Target Architecture Diagram

```text
Student
  ↓
Site state + question
  ↓
Router (PASS: blocks predictions/ranking; bypasses canonical/FAQ/deterministic/empty question)
  ├─ Canonical / FAQ ──→ reviewed answer ($0) [GAP: lacks source/version/date metadata]
  ├─ Deterministic ────→ governed engine ($0)
  ├─ Blocked/unsupp ───→ safe response ($0)
  └─ Explanation needed [GAP: non-empty question with 0 contextIds can reach here]
        ↓
  Server-side context resolver [GAP: invalid year silently defaults to latest]
        ↓
  Minimal governed context [GAP: sends all years/district/community even when unneeded]
        ↓
  LLM provider [GAP: Gemini-specific types/routes leak into types.ts/policy.ts/index.ts]
        ↓
  Output validator [GAP: checks codes/marks/unsafe regex; lacks name, order & prose-fact checks]
        ↓
  Response OR deterministic/mock fallback (PASS: always falls back safely)
```

---

## 24. M8-T01 Acceptance

- **`M8_T01_STATUS = PASS`** (all 10 evidence questions answered from verified repository files on `m8-state-aware-mentor`).

---

## 25. Exact Next Work (Separated by Gate)

### `BLOCKERS_BEFORE_M8_T02`
- **`BLOCKERS_BEFORE_M8_T02 = NONE`** *(telemetry and model-assumption items are M8-T02 preflight/deliverables to investigate during T02, not blockers to beginning T02)*.

#### `M8_T02_PREFLIGHT_ITEMS`
- Structured non-PII telemetry requirements
- Latency metrics (`p50` / `p95`)
- Input/output/thinking token accounting where provider exposes them
- HTTP/provider status tracking (`200`, `400`, `404`, `429`, `503`, timeout)
- Validation outcome tracking
- Fallback reason tracking
- Percentage of turns bypassing the LLM
- Candidate model definition
- Free-tier synthetic-test assumptions
- Paid-tier cost assumptions

### `BLOCKERS_BEFORE_M8_T04` *(Freezing the Grounded Conversation Contract)*
1. Define bounded `ConversationState` (`current_topic`, `recent_turns[]`, `student_preferences` non-ranking boundary, Mentor → Site deterministic action schema).
2. Require explicit selected IDs (or explicit clarification route) when `hasSelectedContext === false` instead of falling through to `AI_EXPLANATION_MOCK`.
3. Define `FAQ_SOURCE_VERSIONING` metadata schema for canonical + curated RAG chunks.
4. Abstract `LlmExplanationProvider` cleanly out of `types.ts`, `policy.ts`, and `index.ts`.

### `BLOCKERS_BEFORE_M8_T05` *(Meaningful Synthetic Live Gemini Gate)*
1. Expand `output-validator.ts` to enforce college/branch name fidelity, order preservation in parent/shortlist explanations, and unintroduced-fact prose checks.
2. Make `normalizeYear()` fail explicitly on invalid years rather than silently defaulting.
3. Expand `tamil-regression.test.ts` with multi-turn ambiguous/clarification cases and Tamil entity/numeric-fidelity checks.
4. Pin a verified active `MENTOR_GEMINI_MODEL` in staging env for synthetic-only evaluation.

#### `PRE_M8_T05_LIVE_CALL_REQUIREMENTS` *(Not Authorized by This Report)*
1. Explicit owner authorization for synthetic external-provider calls
2. Synthetic-only scope
3. Zero real-student data
4. Bounded request/call budget
5. Provider terms/data-use confirmation
6. Explicit candidate model
7. Technical test protocol
