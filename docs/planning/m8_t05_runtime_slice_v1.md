# M8-T05 — First Bounded State-Aware Mentor Runtime Slice (v1)

**Milestone:** M8 — State-Aware AI Mentor
**Task:** M8-T05 — Implement the First Bounded State-Aware Mentor Runtime Slice
**Branch:** `m8-state-aware-mentor`
**Accepted T04 Baseline:** `2b6eaa926411e68be1ee9c021d293c7f3ed6baa0`

---

## Implemented Runtime Slice

- **Entrypoint:** `handleMentorRequest(request, options)` in `src/mentor/runtime.ts` (exported via `src/mentor/index.ts`).
- **9-Step Pipeline Proven:**
  1. Runtime request schema validation (`validateMentorRequestPayload`)
  2. Deterministic-first routing (`CANONICAL_GUIDANCE`, `DETERMINISTIC_ONLY`, `MENTOR_ALLOWED`)
  3. Server-side canonical resolution (valid canonical ID, alias resolution, `NEEDS_DISAMBIGUATION` on ambiguity, fail-closed on unknown/forged IDs)
  4. Governed retrieval & evidence-state enforcement (`AVAILABLE`, `HELD`, `UNAVAILABLE`, `STALE`, `CONFLICTING`, `NOT_RESOLVED`)
  5. Minimal `MentorGroundingPacket` construction (zero raw Marks/Physics/Chemistry when `computedCutoff` exists)
  6. Mock / scripted provider invocation only (`DeterministicScriptedMockProvider` or injected `MentorExplanationProvider`)
  7. Mandatory `validateLlmReply` output validation (returns `MENTOR_OUTPUT_REJECTED` on failure without exposing rejected prose)
  8. Typed `MentorSiteAction` validation (`VIEW_OTHER_BRANCHES`, `VIEW_OTHER_COLLEGES_FOR_BRANCH`, `OPEN_OFFICIAL_SOURCE`, `RESET_TOPIC`, `OPEN_COLLEGE`)
  9. Bounded 3-turn state (`TURN_LIMIT_REACHED` on Turn 4) and operational metadata logging only

## Use Cases Covered

- **UC01:** Explain current result (`"இந்த result என்ன அர்த்தம்?"`)
- **UC02:** Other branches in same college (`"இந்த college-ல வேற என்ன branch இருக்கு?"`) -> deterministic `VIEW_OTHER_BRANCHES` action without mutating filters
- **UC03:** Admission prediction challenge (`"என் cutoff 185.5. இந்த college கிடைக்குமா?"`) -> deterministic arithmetic comparison (`arithmeticDelta`), non-prediction explanation, safe exploration action
- **UC04:** Missing / held / stale / conflicting / unresolved evidence -> fail-closed status + `tneaonline.org` escalation

## Explicit Boundaries & Remaining Scope

- **Mock provider only:** Zero live Gemini or external LLM calls.
- **No UI changes:** Zero chat widget or student-facing UI modifications.
- **Not claimed:** Student field validation, live AI readiness (`READY_FOR_SYNTHETIC_LIVE_PROVIDER_CALLS = NO`), or publication readiness.
