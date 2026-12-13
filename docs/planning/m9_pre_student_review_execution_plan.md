# M9 — Explore-First, Career Depth & Voice: Pre-Student-Review Plan

## Active follow-on — M9 Guidance Quality (2026-12-13)

After accepted CR-01–04 and merged PR #3 (`main = b8d9645a3eba21a14c0078ff0b0e44474a021f3f`), owner phone QA identified **language alias, interrupted-task continuity, and named-college answer relevance** gaps. See the [bounded GQ-01–05 review/implementation plan](m9_guidance_quality_review_and_execution_2026-12-13.md) and [synthetic benchmark](../../review-evidence/m9-guidance-quality/benchmark_v1.json).

**Implementation priority:** GQ-01 compare actual controlled models and trace routes; GQ-02 resume pending non-sensitive intent; GQ-03 answer + verified action quality; conditional GQ-04 model semantic interpretation only if justified; GQ-05 owner device/restricted Render acceptance. Preserve request-scoped marks/community, governed TNEA authority, existing model access and student-controlled options.

**Current:** PLAN_PREPARED, benchmark external runs NOT_RUN, no code change/deploy authorized by this documentation. Historical T03/CR entries below remain as snapshots.

## M9-CR — Conversation Reliability: Focused Architecture and Implementation Plan (Owner direction 2026-12-12)

**Priority:** Before optional voice, new college/department fact cards, or real-student AI review, repair the Mentor's **request understanding, state updates and truthful action handoff**. This is a bounded corrective workstream, **not a replacement for M9**, and is not yet implemented or accepted.

**Exact repository state at planning:** `origin/main = baada68ca99d5f2e99ce69f9cf429d598fd50ca6`; `codex/m9-t03-explore-career = c4eba7b892c676555083e128eba75481664514cf` (pushed candidate, separate from `main`; integration/deployment not inferred). Confirm both SHAs again when starting implementation. Latest repo control records on `main` are partly historical; the current plan is this section.

**Owner's 4-turn evidence:** (1) `197, any government college` produced an arbitrary short government-college sample; (2) `BC 185 CSE Coimbatore` silently carried a government-only constraint and showed an explanation instead of an immediate comparison action; (3) `I didn't mention government college` re-matched the negated phrase and did not demonstrably clear the actual filter; (4) `Chennai any colleges` drifted from an admission search back to the older `machines → ME` interest. A deterministic handoff was also labeled `AI-assisted explanation`. These are **request/state/provenance defects**; do not presume a Gemini-model or validator defect.

### Contract principles (agree before coding)

1. **Three distinct concerns:** `interests` = editable coarse, longer-lived learning interests; `activeSearch` = mutable *non-sensitive* admission filters such as branch/district/institution type; `currentIntent` = ephemeral per-turn learning/search/comparison/correction intent. Numeric cutoff and community are **sensitive, request-scoped inputs** passed only by the existing privacy-safe server-side POST handoff; do **not** add them to persistent `MentorSessionStore`, LLM prompts, stored turn summaries, GET URLs, browser logs or telemetry. The on-screen form can display the user's input without silently storing it in the conversational profile.
2. **Deterministic operations:** Parse latest explicit `SET / REPLACE / CLEAR / KEEP / UNSPECIFIED` operations before reading prior preferences. Explicit negation/broadening wins over older inferences; quoted or negated words cannot become positive constraints. Support Tamil, English and Tanglish. If a broad request is ambiguous about branch vs institution type, preserve only justified explicitly active filters, disclose them, and ask **one** useful clarification instead of guessing.
3. **Scoped inheritance:** Current explicit request outranks inherited filters; current admission search must not be silently narrowed by a separate career interest. Carry prior search filters only when relevant, and show inherited status. Reset and expiry clear state. Corrections must alter server-authoritative state **before** routing, grounding, or reply; never merely apologize while retaining the old filter.
4. **Single effective request:** One typed, tested request-resolution result (intent, safe effective filters, operation deltas, missing fields, provenance) must drive deterministic handoff, directory matching, canonical/fallback behavior, prompts and student-visible actions. Keep existing M8/M9 flow, provider, validators and governed evidence; avoid a new LLM agent, DB or duplicative routing tree.
5. **Honest, usable interface:** Label Gemini, canonical, directory/deterministic handoff and fallback correctly; show brief effective-filter chips and which were inherited or cleared, with an explicit way to edit them. Answer first, show real verified matching options or actionable filtered navigation immediately, then optional clarification. Do not enumerate arbitrary hardcoded colleges as recommendations; no claim that examples are exhaustive.
6. **Authority and safety:** No college rankings, predicted seats, unsafe suitability verdicts, fabricated fees/facilities/placements or auto-shortlist edits. Only governed facts may be institution-specific. Preserve M9 owner-only gate and AI-off deterministic browsing.

### Bounded tasks and exit criteria

| ID | Task / owner | Required engineering outcome | Acceptance gate |
|---|---|---|---|
| **CR-01** | **Request/state contract — Codex (read existing code; design only)** | One concise contract specifying precise precedence, slot lifecycle, correction/negation, ambiguity, privacy, provenance and routing inputs; list impacted existing modules. Work from real screens and repo code, not a large scenario catalogue. | Owner reviews the contract once; `CR01 = ACCEPTED` before CR-02 coding. No product code or deployment in CR-01. |
| **CR-02** | **Resolver + state lifecycle — Codex** | Implement bounded operations and an authoritative typed effective request; separate career interests from search filters; correction/clearing/reset/time expiry; retain sensitive cutoff/community only in existing request-scoped POST handoff. | Contract-level unit tests for English/Tamil/Tanglish corrections, replace, clear, broadening, ambiguity, intent switches, reset, M8 isolation and privacy non-persistence. |
| **CR-03** | **Routing/handoff consistency — Codex** | Route Gemini/deterministic/canonical/fallback using same resolved request; remove arbitrary hardcoded college lists; produce appropriate verified directory or comparison action; truthful response-origin metadata. | Four-turn screenshot conversation and variants pass with inspected **actual server state/actions**; no reversion to ME, no stuck government type, no false AI badge, no unsupported facts. |
| **CR-04** | **Mobile experience + integrated verification — Antigravity after CR-02/03** | Editable visible filters and corrections, short answer-first copy, prominent action before long disclaimer; 360/390/1440 Tamil/English real-browser checks and full clean-clone suite. | Owner-only live Gemini and fallback journeys, AI-off, direct college, language switch, reset, security, sensitive data not in URL/session/provider, 0 meaningful mobile overlap; record exact SHA and one consolidated owner acceptance. |

**Execution discipline:** CR-01 design/decision → CR-02 and CR-03 in one bounded Codex implementation branch → CR-04 integration/browser QA → one owner acceptance decision. Reuse verified evidence; avoid repetitive audit/fix loops. Freeze the exact four-turn conversation as an E2E regression, **plus contract/property-style cases** for classes of state transitions. T03 integration is complete at `348d312d9bdcbe9b539b23b908849aabcb6b6e34`. **No Render deployment, voice start, data expansion, public student access or authorization changes.**

**Status at plan creation:** `CR01 = PLANNED` | `CR02 = NOT_STARTED` | `CR03 = NOT_STARTED` | `CR04 = NOT_STARTED` | `REAL_STUDENT_GEMINI_USE = NOT_AUTHORIZED`. Historical snapshot retained.

### Current CR execution record (2026-12-13)

- T03 integrated through PR #1 at main commit `348d312d9bdcbe9b539b23b908849aabcb6b6e34`; CR-01 contract is accepted.
- CR-02/03 candidate `cbb069ba35ca1e7a904028cfd7eb017308e458a2` on `codex/m9-cr02-cr03` uses one resolver result for routing and handoffs. The follow-up correction makes the handoff consume that effective request, reuses governed directory/programme recognition instead of a smaller independent dictionary, and prevents negative phrases or short programme codes from restoring filters. Ambiguous/unmatched-place requests get a deterministic clarification. Cutoff, community and raw marks remain request-scoped.
- Validation in a normal Git clone at the implementation commit: focused CR/Mentor suite **54 passed, 1 gated live-provider test skipped**; M9 contract tests **13 passed, 1 gated live-provider test skipped**; strict typecheck **PASS**; full offline suite **476/476 PASS**. M6 hosting readiness, owner-only M9 authorization and headless Chrome owner-chat checks at 360/390/1440px passed.
- `CR02 = INTEGRATED`, `CR03 = INTEGRATED` at `923e5f95d80751dbc3a822e615f1200480102e0a`. `CR04 = READY_FOR_ACCEPTANCE` (`feat/m9-cr-04-student-ux`, unmerged & undeployed): exposes `m9Effective` active search filters with direct clear/edit controls, carried-over vs updated indicators, answer-first M9 layout (actions above composer; non-M9 panels unchanged), truthful 4-way provenance badges, and exact `GOVERNMENT` filter parity (no silent `GOVERNMENT → UNIVERSITY` coercion; explicit opt-in University/Constituent choice in English and Tamil). Verified: strict typecheck PASS, focused M9/UI + M8 browser tests **42 passed, 0 failed, 1 gated live test skipped**, full offline regression suite **476 / 476 passed** at `--test-concurrency=2` in a normal Git clone, plus 360/390/1440px Chrome evidence (`review-evidence/m9-cr-04/`). No live-student AI use, voice work, public access change or deployment was started.
**Recorded:** 2026-12-12  
**Owner decision:** Prioritize student-directed exploration and meaningful engineering/career learning, then optional Tamil/English voice, before any new real-student AI review.  
**Verified remote baseline:** `origin/main = baada68ca99d5f2e99ce69f9cf429d598fd50ca6` at M9-T03 closure.  
**Candidate branch:** `codex/m9-t03-explore-career` (extending `377277d74d63490957fb5a97a14d4c9d971da285` with bounded T03 verification and branch-fit parity fixes; still **UNMERGED** into `main`).  
**Pilot:** `https://tn-guidance-pilot.onrender.com/` (M9 owner-only). Do not assume the candidate is deployed.

## Mission and success criterion

Help Tamil Nadu Class 12 learners—especially Tamil-medium, rural and first-generation students—**understand engineering fields and potential educational/career directions before relying on college and historical TNEA data**. Use the sequence:

**Explore independently → understand fields and practical learning → identify questions → ask AI optionally → investigate governed colleges and TNEA evidence → make student-owned decisions.**

This is guidance, not rankings, admission prediction, or a guarantee of employment. Do not force a knowledgeable student through a fixed journey: direct cutoff/college tools and direct AI access remain available.

## Tasks, outputs, and acceptance

| ID | Task | Status as of recording | Expected outcome | Acceptance evidence / owner decision |
|---|---|---|---|---|
| **T1** | **Explore-first homepage** | **Implemented & browser-verified (UNMERGED)** on `codex/m9-t03-explore-career` | Existing Step 1 (learn branches) and Step 2 (colleges/TNEA) precede a still-visible, optional `ஒரு கேள்வி இருக்கிறதா? / Have a question?` owner-only AI card. Search and normal guidance preserved. | Verified in Chrome at 360/390/1440px (Tamil & English) with zero overflow and preserved navigation (`review-evidence/m9-t03/`). |
| **T2** | **Career guidance depth** | **Implemented & verified (UNMERGED)** on `codex/m9-t03-explore-career` | M9 uses full **released** branch profiles; clear study topics, practical applications, related-branch differences, transferable skills, possible work/higher-study directions, and one useful follow-up. Explain learning before optional college handoff for exploratory questions. | Verified across all 8 synthetic Tamil & English journeys (live Gemini 7/7 + provider-error fallback + AI-disabled checks), plus `isBranchStudyQuery` Tamil GCT fit fix & regression tests. |
| **T3** | **Verification, evidence & Git closure** | **VERIFIED & CLOSED on `codex/m9-t03-explore-career`** (merge & Render deployment remain intentionally unexecuted until owner review) | Resolve clean-clone hosting-readiness `UNKNOWN` SHA issue, fix `#mentor-ai-out` browser wait script, verify 8 Tamil/English journeys at 360/390/1440px with live Gemini + fallback + AI-off checks, commit bounded code/evidence, and push branch. | Clean Git clone `hosting-readiness.test.ts` PASS (linked-worktree `UNKNOWN` confirmed as environment limitation); 8-journey browser & regression suites PASS; evidence committed in `review-evidence/m9-t03/`. |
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
