# M9 — Explore-First, Career Depth & Voice: Pre-Student-Review Plan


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

### CR-01 Architecture Decision Candidate — Request, State and Route Contract (2026-12-13)

**Status: READY_FOR_OWNER_REVIEW (documentation only); CR-02/03 implementation NOT AUTHORIZED by this commit.** Source checked at `main = 9fa01eeffe71643ee3d3a47012ce5015c839505f`; T03 candidate remains a separate branch at `c4eba7b892c676555083e128eba75481664514cf`. Confirm ancestry before selecting an implementation base.

**Root cause:** M9 preferences use positive keyword regexes even within negation; `m9-handoff.ts` separately infers type/branch from long-lived preferences; fallback provides hardcoded government-college examples; routing, grounding and badge provenance are not governed by one effective request. The screenshots are reproductions, not the design specification.

**Proposed data boundaries:**

- `educationalInterests`: coarse, optional, editable self-reported interests/concerns used to explain fields and careers, **never** to silently constrain active college/branch search.
- `activeSearch`: server-authoritative, bounded **non-sensitive** filters `{district, branch, institutionType}` with provenance (`explicit-current`, `carried-from-search`, `unset`) and explicit slot operations. Existing visible UI may add edits that carry the same authority as explicit student changes.
- `currentIntent`: per-turn educational exploration / college-specific facts / directory search / historical comparison / canonical rule inquiry / correction or clarification. Do not persist per-turn intent as a sticky preference.
- `sensitiveRequest`: cutoff, community, raw MPC scores and any sensitive quotas remain **request-scoped**, accepted only through existing privacy-safe POST/request handling. They must not be included in `MentorSessionStore`, long-lived filter chips, GET URLs, outbound Gemini payloads, plain logs or analytics. A comparison form may show current input transiently to the user. Review any client-side retention and URL construction rather than assuming all handoffs are safe by design.
- `effectiveRequest`: one typed output comprising intent, effective non-sensitive filters with per-slot provenance, operation deltas, missing/ambiguous parameters, transient sensitive handoff if applicable, and response-origin metadata. Route selection, grounding, deterministic handoff, action generation, Gemini/fallback context and UI must consume this **same resolution**, including after provider errors.

**Operation/precedence contract:** Resolve explicit present-turn `SET`, `REPLACE`, `CLEAR` first; `KEEP` only for a clearly continued search; otherwise `UNSPECIFIED` means **do not invent a restriction**. Direct current user edits outrank inferred or inherited values. A negated phrase (`I didn't mention government college`) must clear a relevant active type, never positively match it; an explicit `any/all types` clears institution type. `Chennai` replaces Coimbatore. `CSE` explicitly overrides any earlier machines→ME interest. `Chennai any colleges` may mean any institution type but may be ambiguous about branch: do not silently clear or introduce a branch; display effective filters and ask one focused clarification when it changes the result substantially. Infer only deterministic recognized aliases, not a new college choice from career interests.

**Lifecycle & UI correctness:** Server sessions remain in-memory, bounded by existing 30-minute idle expiry and M9 eight-turn limit; reset/expiry clears interests, non-sensitive active search and continuity; M8 keeps existing behavior. Verify whether language switches currently retain the session; make continuation secure and testable rather than assuming it already works. Expose applied/carried/cleared filters and one-tap edit/clear; never state a correction succeeded until the effective server state/actions actually reflect it. Source badges must distinguish Gemini, canonical/deterministic handoff and mock/provider/validator fallback. An answer-first mobile action must link to governed matches, not arbitrary unqualified examples.

**Compatibility/implementation map:** CR-02: types, `m9-preferences.ts`, `session-store.ts`, `index.ts`, transition tests and privacy. CR-03: `m9-handoff.ts`, `router.ts`, `fallback-replies.ts`, `action-validator.ts`, context/LLM grounding and provenance tests. CR-04: existing M9 UI/form actions, visible filters, mobile order, language/reset and browser QA. Maintain M8 route/session isolation and validators; no new database, framework, ranking, predictor or model. Keep T03 candidate intact until explicitly reconciled.

**Acceptance invariants:** A correction changes **stored non-sensitive server state** before any response; negative phrases never create positive filters; no interest→search bias; no hidden inherited government-only restriction; one effective request across all response paths, including Gemini failures; no fabricated listings or dishonest AI badges; marks/community never persist, appear in GET URLs or reach Gemini; M8 and AI-off paths remain functional. Verify English, Tamil and Tanglish operation classes (clear/replace/retain/reset/expiry/ambiguous), plus the exact four-turn owner regression and screenshots. `CR01_VERDICT = READY_FOR_OWNER_REVIEW`; `CR02/CR03/CR04 = NOT_STARTED`; `REAL_STUDENT_GEMINI_USE = NOT_AUTHORIZED`.

### Bounded tasks and exit criteria

| ID | Task / owner | Required engineering outcome | Acceptance gate |
|---|---|---|---|
| **CR-01** | **Request/state contract — Codex (read existing code; design only)** | One concise contract specifying precise precedence, slot lifecycle, correction/negation, ambiguity, privacy, provenance and routing inputs; list impacted existing modules. Work from real screens and repo code, not a large scenario catalogue. | Owner reviews the contract once; `CR01 = ACCEPTED` before CR-02 coding. No product code or deployment in CR-01. |
| **CR-02** | **Resolver + state lifecycle — Codex** | Implement bounded operations and an authoritative typed effective request; separate career interests from search filters; correction/clearing/reset/time expiry; retain sensitive cutoff/community only in existing request-scoped POST handoff. | Contract-level unit tests for English/Tamil/Tanglish corrections, replace, clear, broadening, ambiguity, intent switches, reset, M8 isolation and privacy non-persistence. |
| **CR-03** | **Routing/handoff consistency — Codex** | Route Gemini/deterministic/canonical/fallback using same resolved request; remove arbitrary hardcoded college lists; produce appropriate verified directory or comparison action; truthful response-origin metadata. | Four-turn screenshot conversation and variants pass with inspected **actual server state/actions**; no reversion to ME, no stuck government type, no false AI badge, no unsupported facts. |
| **CR-04** | **Mobile experience + integrated verification — Antigravity after CR-02/03** | Editable visible filters and corrections, short answer-first copy, prominent action before long disclaimer; 360/390/1440 Tamil/English real-browser checks and full clean-clone suite. | Owner-only live Gemini and fallback journeys, AI-off, direct college, language switch, reset, security, sensitive data not in URL/session/provider, 0 meaningful mobile overlap; record exact SHA and one consolidated owner acceptance. |

**Execution discipline:** CR-01 design/decision → CR-02 and CR-03 in one bounded Codex implementation branch → CR-04 integration/browser QA → one owner acceptance decision. Reuse verified evidence; avoid repetitive audit/fix loops. Freeze the exact four-turn conversation as an E2E regression, **plus contract/property-style cases** for classes of state transitions. Keep T03 candidate unchanged until safe integration/rebase ancestry is verified. **No automatic merge, Render deployment, voice start, data expansion, public student access or authorization changes.**

**Status at plan creation:** `CR01 = PLANNED` | `CR02 = NOT_STARTED` | `CR03 = NOT_STARTED` | `CR04 = NOT_STARTED` | `REAL_STUDENT_GEMINI_USE = NOT_AUTHORIZED`. Next single action: **Codex CR-01 request/state contract review based on latest main, T03 branch and actual code.**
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
