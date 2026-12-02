# M8-T08 — Safety, Privacy & Operational Readiness Report (v1)

**Document ID:** `DOC-PLAN-M8-T08-OPERATIONAL-READINESS-V1`
**Date:** `2026-12-02`
**Branch:** `m8-state-aware-mentor`
**Prerequisites:** `M8-T05 = CLOSED`, `M8-T06 = ACCEPTED`, `M8-T07A = ACCEPTED`, `M8-T07B = ACCEPTED`
**Current Authorization:** `REAL_STUDENT_GEMINI_USE = NOT_AUTHORIZED` | `REAL_STUDENT_PROVIDER_COMPLIANCE = UNRESOLVED` | `PRODUCTION_MODEL = UNDECIDED` | `READY_FOR_SUPERVISED_STUDENT_AI_PILOT = NO`

---

## 1. Operational Risk Audit

| Risk Area | Status | Control Mechanism |
|---|---|---|
| Accidental live-provider activation | `CONTROLLED` | Multi-gate `resolveMentorConfig()`: requires `MENTOR_QA_ENABLED=1` + `MENTOR_QA_PROVIDER=gemini` + `MENTOR_STAGING_AUTHORIZED=1` + `GEMINI_API_KEY` + allowlisted `MENTOR_STAGING_MODEL`; defaults OFF |
| Missing API key handling | `CONTROLLED` | `resolveMentorConfig()` fails closed to `enabled: false, provider: "mock"` with config error; zero external calls |
| Provider timeout (`15,000 ms`) | `CONTROLLED` | `AbortSignal.timeout(timeoutMs)` -> `PROVIDER_TIMEOUT` fallback to `MockMentorProvider` |
| Provider 4xx / 5xx | `CONTROLLED` | Zero uncontrolled retries in staging provider; `PROVIDER_HTTP_ERROR` fallback without raw status/body leakage |
| Malformed provider response | `CONTROLLED` | JSON/candidate validation -> `MALFORMED_PROVIDER_OUTPUT` fallback |
| Output validator failure | `CONTROLLED` | Mandatory `validateLlmReply()` across all providers -> `OUTPUT_VALIDATOR` fallback |
| Session abuse / forged state | `CONTROLLED` | Server-owned `HttpOnly; SameSite=Lax` `mentor_sid` cookie; `MAX_SESSIONS=500`, `30 min` TTL, `MAX_CONVERSATION_TURNS=3`, `15 req/min` per-session rate guard |
| Oversized requests | `CONTROLLED` | `MAX_MENTOR_BODY_BYTES=8192` (`HTTP 413`), `MAX_QUESTION_LENGTH=280`, `MAX_CONTEXT_IDS=6`, `validateMentorRequestPayload()` (`HTTP 400`) |
| Repeated calls / denial-of-wallet | `CONTROLLED` | `SlidingWindowRateLimiter` (`15 RPM` provider throttle) + `checkSessionRateLimit()` (`15 req/min` per session) + `3-turn` topic cap |
| Prompt injection (user + retrieved doc) | `CONTROLLED` | `detectBlockedRequest()` intercepts user injection; `neutralizePromptInjection()` strips directives from retrieved chunks |
| Unsupported question categories | `CONTROLLED` | `routeMentorRequest()` + `validateLlmReply()` fail closed to `INSUFFICIENT_EVIDENCE` / `FALLBACK` |
| Invalid / stale / conflicting corpus | `CONTROLLED` | `validateKnowledgeCorpusProvenance()` at entry boundary (`INVALID_KNOWLEDGE_CORPUS`), `CONFLICTING` fail-closed escalation |
| Logging of sensitive content | `CONTROLLED` | `minimizeQuestionText()` strips emails/phones/6+ digit IDs; structured logs emit route/status/latency only |

---

## 2. Data Minimization & Minor/Student Privacy Boundary

- **Never sent externally:** Student name, phone/email, application number, school name, raw +2 marks (`Maths/Physics/Chemistry`), cookies, or browser storage.
- **Sent externally only when required for explanation:**
  - `intent` & `language`: determines Tamil/English explanatory framing.
  - `student_question` (minimized `<= 280` chars, PII-redacted): identifies what the student is asking.
  - `selected_offerings` (canonical college/branch codes, names, district, `institutionType`, governed historical marks, `round`, `quota`, `community`): grounds the explanation in the exact selected table rows.
  - `shortlist_order_immutable` (canonical IDs only): preserves student-defined shortlist order.
  - `retrieved_knowledge` (approved bounded excerpts): grounds procedural/statutory explanations.
- **Minor/Student Privacy Boundary:** Target users include Class 12 minors. Because `REAL_STUDENT_PROVIDER_COMPLIANCE = UNRESOLVED` (provider terms/data retention for minors/students not yet legally/compliantly cleared), `REAL_STUDENT_GEMINI_USE` remains strictly **`NOT_AUTHORIZED`**.

---

## 3. Session Retention, Logging & Timeout/Retry Policy

- **Session Retention (`MentorSessionStore`):** In-memory only, `<= 3` turns per topic, `30-minute` idle TTL, `MAX_SESSIONS = 500`, cleared on `resetTopic` or server restart. Zero persistent DB/disk/browser transcript storage (`localStorage`/`sessionStorage` not used).
- **Logging Policy:** Runtime `onEvent` (`MentorOperationalEvent`) and `scripts/mvp-server.mjs` structured server logs emit only non-PII operational metadata across every runtime path: `mentor_route`, `mentor_status`, `mentor_mode`, `provider` (`mock` / `gemini` / `none`), `response_status`, `validation_result` (`PASS` / `FALLBACK` / `BYPASS`), `retrieval_status` (`RETRIEVED` / `NO_GOVERNED_KNOWLEDGE` / `CONFLICTING` / `INVALID_KNOWLEDGE_CORPUS` / `NOT_USED`), `fallback_source` (`PROVIDER_TIMEOUT` / `PROVIDER_HTTP_ERROR` / `MALFORMED_PROVIDER_OUTPUT` / `OUTPUT_VALIDATOR` / `ORCHESTRATION` / `null`), `validator_category`, `provider_status` (safe status or error class name only), and `latency_ms`. Raw student questions, student identity, phone/email, application IDs, schools, raw marks, full grounding packets, full provider prompts/responses, API keys, and filesystem paths are intentionally never logged.
- **Timeout & Retry Policy:** `15,000 ms` request timeout; `0` automatic retries in `GeminiStagingMentorProvider` (immediate fail-closed fallback to deterministic/mock reply on timeout, `429`, `4xx`, `5xx`, malformed JSON, or validator rejection).

---

## 4. Pilot-Readiness Checklist (Must All Be `PASS` Before Supervised Student AI Pilot)

| Gate | Requirement | Current Status |
|---|---|---|
| **Technical Safety** | Deterministic authority, output/action validation, kill switch (`MENTOR_QA_ENABLED=0`), zero raw error leakage | `PASS` (verified in staging/tests) |
| **Privacy & Minimization** | Zero PII/raw marks sent externally, ephemeral in-memory 3-turn sessions, non-PII operational logs | `PASS` |
| **Provider Compliance** | Legal/ToS review for minor/student data retention & zero-training guarantees under Gemini API terms | `UNRESOLVED` (**Blocker**) |
| **Participant Disclosure** | Clear Tamil-first & English AI-assisted, non-counsellor, non-predictive notice | `PASS` |
| **Consent / Assent Protocol** | Explicit student assent + parent/guardian notice/consent protocol for minors if live AI is used | `PENDING` (**Blocker**) |
| **Owner Approval** | Completed `m8_t06_owner_walkthrough.md` sign-off + explicit owner authorization for supervised pilot | `PENDING` (**Blocker**) |
| **Kill Switch & Incident Handling** | Instant `MENTOR_QA_ENABLED=0` rollback leaves deterministic site 100% functional | `PASS` |

**Decision:** **`READY_FOR_SUPERVISED_STUDENT_AI_PILOT = NO`** (technical/operational controls pass, but provider compliance, minor consent protocol, and owner pilot authorization remain unresolved/pending).
