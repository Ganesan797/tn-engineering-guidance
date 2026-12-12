# M9 — Explore-First, Career Depth & Voice: Pre-Student-Review Plan

**Recorded:** 2026-12-12  
**Owner decision:** Prioritize student-directed exploration and meaningful engineering/career learning, then optional Tamil/English voice, before any new real-student AI review.  
**Verified remote baseline:** `origin/main = cc2429747e4303ff58e1b6b4072319e8e9b17bf7` at time of recording.  
**Candidate reported by Codex, LOCAL / UNMERGED:** `codex/m9-explore-first-career-depth` at `d77a57243bef5301d31f8559066d2201cccab589`; candidate branch was not accessible remotely at documentation time.  
**Pilot:** `https://tn-guidance-pilot.onrender.com/` (M9 owner-only). Do not assume the candidate is deployed.

## Mission and success criterion

Help Tamil Nadu Class 12 learners—especially Tamil-medium, rural and first-generation students—**understand engineering fields and potential educational/career directions before relying on college and historical TNEA data**. Use the sequence:

**Explore independently → understand fields and practical learning → identify questions → ask AI optionally → investigate governed colleges and TNEA evidence → make student-owned decisions.**

This is guidance, not rankings, admission prediction, or a guarantee of employment. Do not force a knowledgeable student through a fixed journey: direct cutoff/college tools and direct AI access remain available.

## Tasks, outputs, and acceptance

| ID | Task | Status as of recording | Expected outcome | Acceptance evidence / owner decision |
|---|---|---|---|---|
| **T1** | **Explore-first homepage** | **Implemented locally, awaiting independent validation** in `d77a572` | Existing Step 1 (learn branches) and Step 2 (colleges/TNEA) precede a still-visible, optional `ஒரு கேள்வி இருக்கிறதா? / Have a question?` owner-only AI card. Search and normal guidance preserved. | Tamil/English phone and desktop navigation; no lost features, clipped text or unintended AI access. |
| **T2** | **Career guidance depth** | **Implemented locally, awaiting live response quality validation** in `d77a572` | M9 uses full **released** branch profiles; clear study topics, practical applications, related-branch differences, transferable skills, possible work/higher-study directions, and one useful follow-up. Explain learning before optional college handoff for exploratory questions. | Evaluate zero-knowledge, ECE/EEE/Instrumentation, ME, and ME-at-GCT scenarios. No invented courses, college placements, ranked colleges or guaranteed outcomes. Direct deterministic search remains fast. |
| **T3** | **Independent acceptance, merge and Render verification** | **NEXT — not completed** | Verify candidate branch is accessible, run normal-clone full suite and browser checks, inspect a few owner-authenticated live Tamil/English Gemini answers, then safely merge and deploy *only after acceptance*. | Report exact source, main and Render SHAs; owner-only auth, controlled shortlist, privacy-safe handoffs; 360/390/1440px verification. Previously reported 475/476: Git-SHA hosting test failed in linked worktree; M9-specific browser run timed out. Neither is a proven product failure, but both require a normal environment/alternate verification. |
| **T4** | **Optional voice access for existing AI chat** | **PLANNED — not implemented** | Optional Tamil (`ta-IN`) and English (`en-IN`) microphone input; recognized text remains editable before manual Send; optional play/pause/stop of answer where synthesis works; visible typing fallback. No voice-only or always-on interface. | Verify actual Tamil recognition on target Android browser, permission denial/cancel/errors, transcript editing, audio controls and text fallback. Review recognition service, consent/data flow and audio retention **before enabling**; no unauthorized third-party audio processing. No new LLM/voice architecture by default. |
| **T5** | **Owner educational-experience acceptance** | **PENDING T3–T4** | A first-time learner can understand a field, recognize distinctions, develop a question, get a short useful AI explanation, and choose whether to explore governed colleges—with or without voice. | Owner phone walkthrough (Tamil/Tanglish/English), readable mobile responses, one educational journey and one direct TNEA journey, text mode unaffected. Record ACCEPT / ACCEPT_WITH_LIMITATIONS / HOLD and specific evidence, not cosmetic re-review loops. |
| **T6** | **Real-student AI review authorization** | **BLOCKED / NOT AUTHORIZED** | Small supervised pilot may be considered only after the owner explicitly approves child/minor privacy, provider and speech processing compliance, disclosure/consent, supervision, access, retention, incident/kill-switch policy, rate/spend caps and secret rotation. | `REAL_STUDENT_GEMINI_USE = NOT_AUTHORIZED`, `PUBLIC_AI_ROLLOUT = NOT_AUTHORIZED`. Do not interpret owner phone QA as student consent or launch approval. |

## Concrete learning-quality rubric (T2 / T5)

For `எனக்கு electronics பிடிக்கும். engineering படிச்சா என்ன வேலை செய்வாங்க?`, the student should receive an understandable explanation of (1) field purpose, (2) course topics, (3) real projects/examples, (4) ECE vs EEE vs Instrumentation where relevant, (5) skills and possible career/higher-study paths without promises, and (6) what to explore next. College admissions evidence is an **optional later step**, not the reason to choose the field.

For `கோவை GCT-ல் Mechanical Engineering எடுப்பது நல்ல தேர்வா?`, first explain ME and fit factors; then reference only the exact verified GCT offering and invite checking syllabus/labs. Do not rate the institution or predict seat allocation. For `185 BC Coimbatore`, preserve efficient deterministic comparison rather than lengthy career explanations.

### Presentation quality
- Short, natural Tamil or English paragraphs; no defensive disclaimer wall.
- Clear, user-driven follow-up choices; a student who does not know what to ask can start from guided exploration.
- Only approved/released profiles and governed institution facts may be presented as verified; generalized career possibilities must be labeled exploratory.
- Preserve the deterministic product during AI outage or voice failure.

## Execution order and guardrails

1. **T1+T2 (candidate ready locally)** → **T3** independent verification and controlled integration.
2. **T4** implement optional voice *after T3* with explicit processing/privacy evaluation.
3. **T5** owner phone acceptance for content + voice together.
4. **T6** is a separate explicit authorization decision; do not schedule unsupervised real-student AI testing by implication.

**Technical boundaries:** Reuse existing `student-entry.ts`, governed M4 branch profiles, M9 router/provider, and current UI. No ranking/predictor, new database, new AI architecture, or full homepage redesign. Keep existing `/internal/m9-auth` gate, no raw student marks/community sent to Gemini or embedded in GET URLs, no auto shortlist edits, and fail-closed institutional claims.

**Separate backlog:** Mixed-category validator false positives, held Batch 2B descriptions and unrelated pre-existing test drift remain tracked but must not delay this bounded work unless they undermine factual correctness, student safety or access security.
