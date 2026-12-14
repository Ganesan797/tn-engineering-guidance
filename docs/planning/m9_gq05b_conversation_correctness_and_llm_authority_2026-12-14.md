# M9-GQ-05B — Generic Conversational Correctness and Evidence-Aware LLM Use

**Date:** 2026-12-14  
**Owner decision:** Continue existing M9 Guidance Quality work; no new milestone, source dataset, framework, model or public access.  
**Base:** verified `origin/main` `3564bf1c0823765f50225522fca70f7882cd49f5` (GQ-02/03, GQ-04 and GQ-04B integrated).  
**Trigger:** Antigravity GQ-05 eight-journey browser/owner-only local-provider review, reported `HOLD_WITH_BOUNDED_FIX`.  
**Evidence status:** Full Antigravity `gq05-live-report.json` is local to that environment and was not available in this GitHub session. The owner-provided findings are transcribed below; do not claim this document reran them. Antigravity local docs commit `fbba7fa` remains unpushed; reconcile it before updating final controls.

## Outcome / why

The Mentor must help a Tamil Nadu Class 12 learner **understand**, **decide what to explore**, and **perform the correct verified action**, even in Tamil, English, Tanglish, shorthand or follow-up turns. Rather than a one-off regex patch for CIT/GCT/CEG, fix the **shared parsing, task-state, answer-authority and composition behavior**. Avoid an over-restrictive "we have no data" reply when reviewed general guidance can teach the student safely.

**Acceptance outcome:** Every tested prompt gets a relevant first answer, preserves all requested governed entities/filters, uses the appropriate answer source, and either gives a useful next action or a narrow clarification. There are no invented admission numbers, fee amounts, placement outcomes, rankings or silently changed filters.

## Source/authority contract

1. **Governed facts:** Official/cohort college identities, programme offerings, historical allotment observations and canonical rules are resolved by existing deterministic retrieval and tools only. No Gemini-generated admission figures, pair identities or action payloads.
2. **Reviewed general education:** Existing reviewed bilingual branch/career/fee/placement material can explain common questions, including costs to consider, skills, report-reading and official checks. Mark `GENERAL_GUIDANCE`; never disguise as a college-specific statistic.
3. **Unknown:** Unsupported fees, laboratories, placement figures, faculty or exact college-specific syllabus remain `UNKNOWN`; say so once, then offer helpful reviewed guidance and a verification step. Missing evidence does not trigger an LLM to invent facts.
4. **LLM for interpretation:** First try deterministic typed intent/aliases/session resolution. If a meaningful new question remains genuinely ambiguous (especially Tamil/Tanglish), a *future optional* owner-authorized **single constrained interpretation proposal** may be evaluated; any proposed intent/code/filter must be checked against governed vocabulary and against the original question. Do not add a separate interpretation model in GQ-05B by default.
5. **LLM for explanation:** Invoke existing owner-authorized Gemini for nuanced/personalized educational reasoning that reviewed content cannot adequately answer. Ground with approved branch/career knowledge; enforce privacy and reply validation. Never routinely call a second LLM just to route the first.
6. **Sensitive data:** Cutoff/community/raw subject marks are request-scoped only, not retained in session, URLs, logs or provider prompts. Prior pending-task re-entry and POST handoff remain authoritative.
7. **Attribution:** Reviewed/deterministic/Gemini labels must reflect the actual source. Do not claim external live Gemini behavior from mocked provider calls.

## Work packages and expected student outcomes

| Work ID | Reproduced GQ-05 scenario | Generic repair boundary | Required outcome |
|---|---|---|---|
| GQ05B-01 | S4 T2: `What are the hostel and transport fees at CIT Coimbatore?` -> branch `AT` | Reject stop-word / preposition collisions when interpreting short programme codes; preserve valid codes in explicit programme context. No institution-specific exception. | No false `AT` filter or other silent branch update; useful fee breakdown and unknown-specific fee boundary. |
| GQ05B-02 | S8: `I enjoy mathematics and building things. Based on my interests, help me choose which engineering branch suits me.` -> `CLARIFICATION` | Recognize open-ended personalized learning intent *before* generic insufficient-filter/clarification exits; retain safety when no evidence. | Grounded `LLM_GROUNDED_EXPLANATION` where owner-authorized; otherwise honest fallback covering relevant branches with a follow-up, not an empty question. |
| GQ05B-03 | S6: `Compare CEG Anna University and PSG Tech for Mechanical Engineering` -> one college in text; `UNIVERSITY` filter | Preserve set of explicitly named governed college codes throughout context, answer and action composition; do not infer one shared institution-type filter across unlike colleges. | Both names/codes appear, appropriate actions include both, no false sole institution-type selection or college ranking. |
| GQ05B-04 | S7 T1: `CIT CSE cutoff enna?` -> offering only | Make cutoff intent work for English/Tamil/Tanglish without inventing a category or number; detect ambiguous college aliases and request only needed identifying inputs. | Governed historical comparison entry/clarification, with explicit year/round/community needs and safe form for sensitive values; no generic offering-only answer. |
| GQ05B-05 | S1/S3/S5: open explore has no starter options; Tamil direct `<branch> உள்ளதா?` uses reviewed route; truncated Tamil `என.` and bare `பல்கலைக்கழக;` | Generic starter actions, robust Tamil programme availability recognition, localized grammatical completeness under existing 900-character limit; no test-specific string replacements. | New learner sees starter directions; Tamil offering is deterministic; complete understandable Tamil fee/placement reply. |

## Evaluation matrix / no overfitting

- Test the exact original S1–S8 turns plus **held-out paraphrases** across governed Government, University, Aided, Self-Financing categories and programmes actually offered by each institution.
- Include English `at`, `as`, `in`, `or` and other ambiguous short tokens **with both positive genuine programme-code tests and negative prose tests**; do not ban valid official codes in explicit course contexts.
- Test single/multiple college mentions, ambiguous CIT/PSG aliases, mixed institution types, corrections, reset and pending-task expiry.
- Test `cutoff enna`, `cut off evlo`, Tamil equivalent, English full phrasing, and missing category/year/round inputs; no community persistence.
- Test personal interests without a branch code, repeated follow-ups, Tamil open-explore and Tamil school-level explanations.
- Verify answer text **and** effective intent, activeSearch, actions, policy, evidence category, provider count, and absence of confidential values in session/URL.
- For generic guidance, evaluate whether the *question* was answered (not merely whether a branch overview exists). Preserve reviewed-content adequacy criteria from GQ-04.
- Measure before/after synthetic provider dispatch; hold live Gemini/GPT call-rate, cost, latency and real-student quality as `NOT_RUN` unless actually verified.

## Engineering sequence (one isolated branch)

1. **Codex**: Reconfirm exact base SHA and reproduce S1–S8 failing routes with focused fixtures. Do not re-audit the whole architecture.
2. Fix shared parser/intent/context/action/answer-composition paths; write failing tests first where possible. Use existing types, vocabulary, retrieval and UI actions.
3. Run strict typecheck, focused M9/GQ tests, complete clean-clone offline suite, privacy checks and mobile browser tests.
4. Commit/push implementation candidate, report SHA, before/after per-scenario route/policy/action/provider outcome, and full suite. No merge or deployment.
5. **Antigravity**: Retest same eight journeys plus held-out alternatives on candidate in headless/mobile browser; exercise live owner-only Gemini only with explicit valid credentials and record exact provider, timing and badge. No exposure to public students.
6. **Owner**: Review on existing restricted Render site after an explicitly authorized deploy to the same URL. Only then mark GQ-05 accepted and resume student observation.

## Exit gates

- **Blocking:** No false/hidden filters or incorrect college identity; cutoff intent not lost; personalized guidance not swallowed by early clarification; confidential admission inputs never persisted/transmitted to Gemini; no fabricated official data or ranking.
- **Quality:** Helpful beginner starters; all named colleges represented; Tamil complete/natural; general vs verified vs unknown transparent; nuanced personalized reasoning supported where authorized.
- **Verification:** Focused tests + full clean-clone suite + responsive browser PASS. Record any provider test skipped. GQ-05 remains `HOLD_WITH_BOUNDED_FIX` until validated.
- **Scope guard:** No new provider, knowledge ingestion, AI-first routing, site duplication, public access or unrelated redesign.

## Status as of this planning commit

`GQ-05B PLAN_RECORDED / IMPLEMENTATION_NOT_RUN / OWNER_ACCEPTANCE_PENDING`. The existing `main` has passed Antigravity's reported 500/500 tests and deployed SHA/auth smoke checks, but eight-journey exploratory evaluation found the defects above. This document does **not** report a fix, new regression result, live Render owner-auth conversation, or deployment.
