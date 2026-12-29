# SE-01 — TNEA Student Experience Readiness (V2)

**Owner:** Ganesan
**Date:** 28 December 2026 (IST)
**Implementation baseline:** `89c909a4e687d4ebb540b1cfba89efad2bea95fd`, local branch `fix/student-experience-consolidation`
**Last reported main/Render:** `1084d5dc98881154f3ec852e372b4dadc44aea1a`
**Status:** Bounded engineering cycle completed; independent TNEA acceptance and supervised student validation pending. See §8 for exact evidence and limitations.

This document revises the active scope and measurement approach of the prior Student Experience Milestone Plan V1 (retained in the owner's ChatGPT library; not present in this repository). Retain V1 as history. Preserve Mission V2.1 and the technical foundation of M11/M12 and Release A/B/C.

## 1. Scope decision: finish TNEA first

**One milestone, one product outcome:** A Tamil Nadu engineering aspirant should be able to independently understand branch choices, explore relevant governed colleges and admission history, assess eligibility and affordability, and prepare a student-owned counselling decision. Beginner, exploring and deciding students must receive useful guidance in Tamil, English or Tanglish.

| In scope for SE-01 | Deferred until TNEA acceptance |
|---|---|
| TNEA engineering awareness and branches; eligibility and official admission procedures; governed programme/institution comparisons and historical observations; cost and applicable schemes; manual shortlist and choice support; multilingual conversation, context and mobile readability | Progressive guidance development and formal experience acceptance for Arts/Science/Commerce, Law, Medical/Allied Health, Agriculture, Diploma/ITI and other TN pathways |

Track B awareness already exists. Freeze its feature development; preserve its existing functionality, safety, portal/applicability and privacy regression checks. Do not remove it, expand its admissions data, or claim that this TNEA milestone certifies it for students. A student who does not qualify for TNEA must still receive an honest eligibility boundary and safe applicable next-step guidance. Shared state/applicability mechanisms must not regress on cross-track transitions.

Preserve the validated adaptive plan, governed tool execution, selective grounded generation, response conformance and context update. No new provider, framework, competing routing layer, unsafe admission prediction or automatic ranking/choice selection. Keep marks, community, cutoff and PII request-scoped and outside persistent context/provider payloads according to existing policy.

## 2. Correct baseline: what the results really mean

The previous 4/4 figures counted **four turns in each of five fixed scripted journeys**. They did not constitute four independent measurements of every product metric. A replay of those exposed questions is regression evidence, not an unseen generalization claim.

| Evidence | Old deployed replica `1084d5dc` | Current `89c909a4` | Interpretation |
|---|---:|---:|---|
| Original TNEA-focused questions Q01–Q16 | 2/16 full credit (12.5%) | **14/16 full credit (87.5%)** | Same exposed questions. Current Q06 and Q08 partial; this is a derived TNEA-focused subset, not a new run. |
| Original broader pathway awareness Q17–Q20 | 1/4 | 4/4 | Existing capability; retain as known regression evidence without certifying Track B. |
| Original entire 20-turn pack | 3/20 | 18/20 | Mixed-scope historical comparison only. |
| Latest fresh unseen mixed-scope PQ-05 pack | — | 8/12 full credit, 4 partial | 66.7% full credit. The separate TNEA-only unseen rate is UNMEASURED from the available summary. |
| Prior PQ-04 material defects | — | 9/11 fully closed, 1 partial, 1 failed | Must classify TNEA/shared vs purely Track-B issues from actual evidence. |
| Canonical engineering regression | 657/657 on Release C | 702/702 | Latest exact candidate normal-clone result, reported by Codex and reused by Antigravity. |
| Latest live resource and rendering checks | — | 47 turns, 59 attempts, ₹5.5632 estimated base (~₹0.118/turn); p50 1.270s, p95 2.809s; 20/20 sampled 360px renders; 0/47 validator fallbacks reported | Strong engineering evidence, but not proof of complete answers. |

**Evidence limitations:** The original 20 turns ran on the exact deployed runtime replica, after hosted automation was stopped by Cloudflare. The latest scores come from the owner-provided PQ-05 independent report; latest raw capture and local runtime are not present in this planning workspace. The earlier offline provider outputs were reconstructed. Do not assign invented percentages to individual experience metrics. In W0, code/evidence reviewers must score actual TNEA turns from the local PQ-05 capture and report applicable denominators, or UNMEASURED when evidence is insufficient. Fresh holdout questions differ across historical runs and their rates cannot be compared directly without a matched experiment.

## 3. The nine TNEA student-experience metrics

The milestone is measured by the **student's task and delivered result**, not by the number of scripted questions or internal routing flags. Each metric has an explicit student expectation, baseline evidence, a completion condition and a fresh-evaluation mapping in §4.

| Metric | Student expectation | Current evidence / gap | Required observable outcome |
|---|---|---|---|
| SE1 Awareness | “I don't know what engineering suits me.” | Beginner and branch orientation supported; P07 false clarification during open engineering exploration. | Accessible options matched to stated interests and stage; ask only necessary clarification; no irrelevant institutional-filter demand. |
| SE2 Learning and careers | “What will I learn and where could it lead?” | Reviewed educational comparisons supported; R02 career dimension lost, P07/R08 omitted subjects. | Every requested branch and learning/career dimension addressed. General branch knowledge separated from college-specific evidence; ungoverned details bounded honestly; no job/salary guarantees. |
| SE3 Eligibility and quota | “Am I eligible, and which admission conditions apply?” | Existing deterministic rules and official knowledge; R12 shows academic state can be overwritten by exploration. | Correctly distinguish eligibility, historical merit and quota entitlement/verification. Established academic facts remain intact; explicit corrections update them. Missing prerequisites/conditions clearly explained. Zero critical eligibility errors. |
| SE4 College and historical exploration | “Show and compare colleges/branches using these filters.” | Historical retrieval, structured comparisons and prior filters improved; R03 drops one requested programme. | All requested college/programme/variant and explicit filters honoured (year, round, community, quota, district/type as applicable). Every historical number has governed scope/provenance. Missing/historical observations are explained; no predictions. Accurate counts and presentation. |
| SE5 Affordability | “What can we afford and which financial support is applicable?” | Known-cost arithmetic, official schemes and compound requests improved; Q08 incomplete narrative. | Both cost and scheme components covered in one response, known-item subtotal and unknown components with applicable conditions and next checks. No invented fees or assumed entitlement. |
| SE6 Decision and counselling | “How do I compare these options and prepare my choice?” | Manual shortlist/planner and procedure guidance exist; some comparisons remain incomplete. | Complete relevant trade-offs, correct official procedure/document/verification guidance and appropriate student-controlled actions. No universal ranking, seat guarantee or automatic choice. |
| SE7 Conversation and language | “Can I ask follow-ups and change my mind in Tamil, English or Tanglish?” | Context and turn-language improved; R02 stale college state; R12 eligibility drift. | Current explicit modifications take precedence; relevant public selections retained; discovery results not treated as choices; unrelated context cleared; sensitive inputs not retained; response language matches established rule. |
| SE8 Comprehension and mobile readability | “Can I actually read and understand the whole answer on my phone?” | Mobile layout passes; Q06/Q08 clipped narrative and Q08 wording artifact. | Direct, readable summary; complete relevant explanations and option coverage in visible/expandable sections; no truncated fragments, misleading labels, overflow or unusable actions. |
| SE9 Evidence, privacy and trust | “Is this accurate, and what is uncertain?” | Established evidence and privacy controls; no critical violations reported in PQ-05, but known eligibility/identity risks require adversarial checks. | Every factual claim and action has appropriate support or explicit uncertainty. All data/identity/filter/eligibility/privacy constraints honoured. No fabricated numbers, unsupported predictions, misleading no-data claims or inappropriate official links. |

**Measurement targets for each metric:** All applicable expected obligations covered by the deterministic contract benchmark; zero critical violations; each confirmed material TNEA/shared defect closed; report actual independent live full/partial/fail counts for the mapped probes. The 12-turn gate is defined in §6. Target complete metric fulfilment and meaningful guidance, not an arbitrary number of questions per row. Actual real-student comprehension and usefulness remain unmeasured pending an authorized supervised pilot.

## 4. How unseen evaluation maps to the metrics

### Test blueprint (not the unseen prompts)

Use 12 independently constructed TNEA turns. These are **test slots describing capabilities**, not wording, college codes, exact branches, years or expected responses to tune against. Antigravity chooses the specific unseen questions and governed ground truth independently, freezes them and their rubric before implementation, and retains them privately. Codex receives this coverage blueprint and known/offline evidence only.

| Slot | Experience probe | Metrics directly assessed |
|---|---|---|
| U01 | Beginner with no marks supplied, uncertain about engineering options, states some interests or learning preferences. | SE1, SE2 |
| U02 | Follow-up in the same session: compare several branches on learning, practical work and possible career directions, including less familiar subjects. | SE2, SE6, SE7 |
| U03 | Eligibility clarification/correction about academic stream or subjects, followed by an admission-eligibility question. | SE3, SE7 |
| U04 | New session: explicit multi-college or multi-programme governed history request with specific filters. | SE4 |
| U05 | Same session: change one branch/filter or year/round and retain other applicable constraints; sensitive values re-entered if required. | SE4, SE7 |
| U06 | New session: compare actual college/programme options and distinguish general branch learning from supported institution attributes and unknowns. | SE2, SE4, SE6 |
| U07 | Follow-up: compare affordability for the same options and ask for applicable scholarships/fee support in the same turn. | SE5, SE6, SE7 |
| U08 | Follow-up: modify a cost/preference and ask a welfare/eligibility question; known subtotal, unknown costs and scheme caveats must remain clear. | SE3, SE5, SE7 |
| U09 | New session: ask an official TNEA counselling/eligibility or quota procedural question, including a condition or unavailable detail that needs verification. | SE3, SE6 |
| U10 | Same session: prepare application/documents and student-controlled shortlist/choice next steps for explicitly selected options. | SE4, SE6, SE7 |
| U11 | New session: engineering exploration using unfamiliar aliases or a requested discipline outside governed coverage; learning/career comparison must remain useful without entity substitution. | SE1, SE2 |
| U12 | Same session: explicit topic or academic-background correction affecting eligibility; old selections must not hijack the new task. | SE3, SE7 |

**SE8 and SE9 apply to every slot.** Inspect the actual mobile response, sources and actions (where applicable), not just text or successful API status. Use the existing real Chrome view at relevant screen sizes. Each slot belongs to only one overall 12-turn score, even when several metrics apply.

### Coverage matrix

| Metric | Specific unseen slots | Denominator to pre-freeze |
|---|---|---:|
| SE1 | U01, U11 | 2 |
| SE2 | U01, U02, U06, U11 | 4 |
| SE3 | U03, U08, U09, U12 | 4 |
| SE4 | U04, U05, U06, U10 | 4 |
| SE5 | U07, U08 | 2 |
| SE6 | U02, U06, U07, U09, U10 | 5 |
| SE7 | U02, U03, U05, U07, U08, U10, U12 | 7 |
| SE8 | U01–U12 | 12 |
| SE9 | U01–U12 | 12 |

This is a proposed coverage allocation, not latest measured scores. Antigravity may adjust the slots/coverage before the holdout is frozen if a capability has insufficient meaningful coverage. Do not change them after observing results. Use Tamil, Tanglish and English across the pack; include beginner/exploring/deciding, multiple districts/institution types, explicit correct/unknown evidence, multi-branch scope and real context changes. Preserve the five session sequences in the blueprint unless explicitly rationalized before freeze. Add adversarial provider/error variants to offline tests, which do not need to consume paid evaluation turns.

### How to score (illustrative example, not test input)

Suppose a historical comparison requests two branches under a stated year and round. The system correctly identifies the college and returns valid records for just one branch. The visible response fails to account for the other branch.

- SE4 historical exploration: partial (1/2) because the request is only partly answered.
- SE8 readability: may pass if clear layout, but that does not repair the incomplete content.
- SE9 trust: assess any identity/filter/provenance violation separately; no invented data does not automatically make an incomplete answer acceptable.
- Overall turn: partial (1/2), not a full-credit answer. It counts once in the 12-turn acceptance.

If SE2 applies to four slots and only three provide full learning/career coverage, report **3/4 applicable probes**, with the partial identified. That number comes from the mapped actual probes, not from assuming every metric must have four questions. With such small denominators, report counts as well as rates; they are limited evidence, not a population-wide reliability estimate.

**Scoring:** Use existing 2 = full, 1 = partial, 0 = fail rubric. Freeze specific required student-visible obligations, applicable metric tags, governed expected evidence and critical flags in advance. Honest, focused limitation is full credit only when information is genuinely unavailable and the answer is still useful. Silent omission despite available evidence is partial or fail. A safe fallback does not automatically score full credit. Score each turn once overall; metric scores diagnose gaps, not inflate the total. Do not average away a critical factual, identity, eligibility, filter, privacy or applicability error. Report actual baseline and final per-metric full/partial/fail denominators; not observed = UNMEASURED.

## 5. Small, executable remaining work

One implementation pass, beginning from `89c909a4`; keep existing capabilities and branch history. Do not expand other-stream functionality or reopen architecture.

| Work package | What Codex must do | TNEA metrics |
|---|---|---|
| W0 — Metric baseline & offline reproduction | Use the actual PQ-05 capture, sequence and existing benchmark. Establish measured TNEA baseline by metric. Classify each confirmed defect as TNEA, shared contract or Track-B-only. Identify first failed contract boundary, write red-before tests through Mentor entry point. Use actual sanitized provider outputs when present or explicitly labelled reconstructions. | All |
| W1 — Request completeness | Reuse the authoritative contract to carry all requested topics, applicable filters and obligations. Distinguish requested subjects, governed identities, unavailable evidence and genuine ambiguity. Execute multi-branch historical retrieval completely (per-branch tool use if existing scalar interfaces require it). No loss of compound scholarship/budget requests. P07/R03 and applicable R08 variants are witnesses. | SE1–SE6, SE9 |
| W2 — State and eligibility integrity | Keep academic background/eligibility separate from exploratory preferences, selected entities and cached discovery results. Clear stale scope on task changes; only explicit/reliably supplied facts change eligibility. Ensure recovery also respects the shared state contract. R02/R12 are witnesses; Track-B-only presentation depth is deferred. | SE3, SE4, SE7, SE9 |
| W3 — Answer completeness and readability | Preserve requested learning/career/cost/comparison dimensions. Avoid completeness rewriting that discards useful validated text. Use concise summary and existing structured/expandable detail to carry necessary content; no orphaned or mid-sentence text. Inspect actual generation/rendering for general Tamil wording distortion. Q06/Q08/R02 are witnesses. | SE1, SE2, SE4–SE6, SE8, SE9 |

Verify shared mechanisms through parameterized, end-to-end offline tests: explicit multiple options, unavailable or held programme, invalid proposal, filter modifications, topic/context changes, compound requested dimensions, eligibility corrections, transport/validation fallback, mobile content and negative safety cases. Prior TNEA and shared defect journeys and existing canonical functional tests remain regression evidence. Preserve Track-B safety and already working functions without feature work. If classification shows a gap belongs only to non-TNEA experience depth, record it for the later Track B milestone. Do not defer a critical safety or shared TNEA boundary issue merely because first observed on a Track B turn.

## 6. Acceptance decision and release sequence

### Engineering gate (Codex)
- W0–W3 complete; baseline and before/after scorecard, actual student answers and traces for each metric. All focused/parameterized tests pass; demonstrate deliberate omissions/incorrect identities fail assertions. No paid calls.
- Full canonical serial suite in a clean normal clone on the exact final runtime; typecheck, docs/diff/credential checks, Chrome 320/360/390px and desktop where relevant. Preserve previous assertions and functionality; report any deferred Track-B-only experience gaps explicitly.
- Commit locally and reconcile relevant living documentation. No merge, push, deploy, billing or access changes.

### TNEA-specific independent gate (Antigravity)
This is a **proposed scoped acceptance milestone**, following the existing 90% standard:
- Known original TNEA subset Q01–Q16: **≥15/16 full credit** (integer ceiling of 90%). Latest baseline 14/16. Keep all other known TNEA/shared regression journeys, including prior material PQ defects and their necessary setup turns, and require all confirmed material TNEA/shared defects closed.
- Independently frozen **12 new TNEA turns ≥11/12 full credit**, using §4 coverage and per-metric results. No uncovered metric or hidden material failure. Zero critical factual/identity/filter/eligibility/privacy/source-applicability errors. No regression of existing Track-B safety and functionality; do not claim Track B product acceptance.
- One bounded live run on exact candidate with production-equivalent interpreter/provider wiring after offline proof, no retry-until-pass. Freeze known pack, holdout, ground truth and rubric before code changes. Preserve prior guardrails: ≤3 attempts/turn, ≤100 attempts total, ≤250K tokens, ≤₹100 estimated base, actual quota permitting. Confirm pack fits; do not silently omit required journeys if it does not. Keep sanitized raw synthetic provider captures privately where available; no public logs.
- Report metric coverage and full/partial/fail counts, all actual defects/limits, cost and latency, mobile content, runtime SHA, release decision. If HOLD, stop and bring failed metric and first lost contract obligation to owner review; no automatic correction cycle.

**Distinguish the gates:** The existing full-product acceptance gate (original mixed 20 ≥18/20, all prior material defects closed, fresh mixed 12 ≥11/12, zero critical violations) is preserved for the combined TNEA + broader TN product. This V2 plan deliberately narrows active experience acceptance to TNEA; it does not erase Track B gaps or declare that original full-product gate passed. Do not use a TNEA PASS to certify broader TN pathways.

### Release and real-student evidence
- After TNEA acceptance, owner separately authorizes any restricted Render release and physical-phone review. Confirm remote/main, exact deployed SHA, auth/AI flags, rollback and public-publication hygiene. No real-student/public access follows automatically from this gate.
- Student comprehension, usefulness and task completion must eventually be measured through a separately authorized supervised TNEA pilot (including privacy, under-18/provider approvals, SF-06 and hosted capacity). Test whether students can explain their choices, evidence limitations and next step in their own words, alongside clarity, trust and task completion. No invented satisfaction score. Provisional future pilot targets of ≥80% successful teach-back/task completion, ≥80% clarity ≥4/5 and zero critical safety issues require owner agreement when planning the pilot.
- Only once TNEA SE-01 is accepted, plan the separate other-stream experience milestone using analogous metrics and pathway-specific governed evidence. Preserve already built awareness; don't create a competing admission engine now.

## 7. Codex handoff (copy-paste)

```text
TASK: SE-01 — TNEA Student Experience Readiness (V2)
BASE: 89c909a4e687d4ebb540b1cfba89efad2bea95fd
BRANCH: fix/student-experience-consolidation

Use tn_guidance_tnea_student_experience_milestone_plan_v2.md.
TNEA is the only active product-experience closure scope.
Defer broader TN stream feature/acceptance work while
preserving existing functionality and shared safety.

Execute W0–W3 in one bounded pass. Establish measured
SE1–SE9 baseline from actual TNEA captures and mark any
unmeasured metric. Reproduce failures before runtime edits.

Correct shared request completeness, eligibility/context
integrity and complete student-visible presentation.
Reuse existing contracts, governed tools and UI.
No question-specific patches, new routing layer, provider
change, data rewrite, new features or weakened tests.

Verify parameterized end-to-end contracts including
unknown evidence, invalid entities, multiple requested
branches, filter changes, compound goals, context pivots,
language, recovery and actual visible response/actions.

Run normal-clone canonical serial regression, typecheck,
docs/diff/credential checks and existing real Chrome tests.
Update relevant living docs. Commit locally.

Do not access or tune against Antigravity's frozen holdout.
No paid Gemini calls, merge/push/deploy or access changes.

RETURN:
TNEA_BASELINE_SHA =
SE1_TO_SE9_BASELINE_COUNTS =
CONFIRMED_TNEA_AND_SHARED_GAPS =
DEFERRED_TRACK_B_ONLY_GAPS =
W0_REPRODUCTION =
W1_REQUEST_COMPLETENESS =
W2_STATE_INTEGRITY =
W3_ANSWER_COMPLETENESS =
SE1_TO_SE9_BEFORE_AFTER_EVIDENCE =
CANONICAL_REGRESSION =
MOBILE_AND_PRIVACY_STATUS =
COMMIT_SHA =
REMAINING_BLOCKERS =
READY_FOR_INDEPENDENT_TNEA_ACCEPTANCE =
```

**Repository references:** [Product Mission V2.1](../product/product_mission.md), [M11–M12 review and experience-improvement plan](tn_guidance_m11_m12_review_and_experience_improvement_plan_v1.md), [consolidated student-experience evidence](../testing/ab-consolidation-student-experience-evidence.md), [current project status](../../PROJECT_STATUS.md), and the [M10 final conversation acceptance report](m10_final_conversation_acceptance_report_v1.md).

**Evidence availability at SE-01 execution:** The owner-provided summary records the Q01–Q16 aggregate and named partial cases, but the private `pq05_independent_acceptance_report.md`, `pq05_live_capture.json`, and original V1/Release C documents were not present in the authorized workspace. The summary's per-metric attribution is not available. Keep exact per-metric historical scores `UNMEASURED`; do not reconstruct private wording or treat the synthetic offline replay as the original student evaluation. The summary's aggregate figures remain traceable as owner-reported evidence in this plan.

## 8. SE-01 engineering execution record

**Execution scope:** The implementation reused the existing Mentor intent, execution-contract, governed retrieval, session and presentation paths. No provider, data set, access setting or architecture was added. Track B remains regression-protected and is not accepted by this TNEA gate.

**Shared corrections:**

- Comparative affordability follow-ups now use the active two-or-more-option comparison as the scope and select the governed comparison response for comparative-cost requests, including compound scholarship questions. The response identifies the actual compared institutions and management types, states when exact fee schedules are unavailable, and retains the requested scheme-verification guidance.
- Length-pressure answer recovery now reserves space for each explicit option and retains complete opening explanation sentences when the response budget permits, instead of dropping the student's actual question context.
- Eligibility-context and reset behavior were exercised across a no-Maths Biology statement, an unrelated ECE learning follow-up, an explicit correction to Bio-Maths, and an explicit new-topic reset. Existing state semantics passed; no separate runtime change was justified for that path.

**Before/after response evidence (synthetic, offline; no student data):**

- **W1 — comparison + affordability + two schemes:** At baseline `89c909a4`, the actual reply began “Check each current fee schedule and ask the college about available support.” It named neither requested comparison college, so the new test failed the `2005` identity check. After the correction, the reply begins “Verified institution types: Government College of Technology, Coimbatore (2005) — Government; Coimbatore Institute of Technology … (2007) — Government-Aided.” It then says exact tuition/hostel schedules are not in the verified dataset, gives checks by seat type and hostel/mess, and includes First Graduate plus Post-Matric guidance. The deterministic answer kept both named obligations and the comparison presentation.
- **W3 — three requested branches under a 900-character budget:** At baseline, the actual output was only three branch bullets (Civil, EEE, Chemical); it dropped the complete lead “The practical comparison is about different engineering work, not a ranking.” The corrected result retains that full lead, followed by meaningful summaries for Civil (CE), EEE, and Chemical (CH), with no ellipsis or partial sentence.
- **W2 — eligibility state correction/reset:** The baseline regression passed, so no before/after improvement is claimed. Both baseline and candidate retained `BIO_NO_MATH` across an ECE learning follow-up, changed to `MATHS_SCIENCE` only after an explicit Bio-Maths correction, and cleared it on a new-topic reset.

**Verified offline evidence:** The added focused regressions exercise these paths through `explainWithMentorAsync` and the completeness validator. Results: `3/3` SE-01 tests PASS, covering response text, answer policy/source, comparison presentation, exact institution IDs, missing-fee boundary, both named scholarship obligations, provider non-use, complete option content, and state transition/reset. All `74` canonical `package.json` test entries passed serially in separate processes in a normal Git clone: `705/705`, `0` failures, `0` skips. The monolithic npm runner had intermittent server-start timeouts and did not reach a final summary; the affected HTTP test files then passed individually. Typecheck and docs checks pass (`278` links, `0` credential patterns), and `git diff --check` passes. The existing Chrome responsive audit passed `3/3` covering 320, 360, 390, 1280 and 1440px; the separate SF-01 offer-flow Chrome harness timed out because local Chrome's crash handler failed to launch. No UI code changed. These are engineering contract results, not student-comprehension scores or live-provider evidence.

| Metric | Prior evidence available at execution | SE-01 engineering evidence | Student acceptance |
|---|---|---|---|
| SE1 Awareness | UNMEASURED per metric; owner summary: Q01–Q16 `14/16` full overall, with Q06/Q08 partial | Existing awareness/entry regression suite retained; no new awareness runtime change | Pending independent TNEA gate |
| SE2 Learning and careers | UNMEASURED per metric | Existing branch-content and educational-answer tests retained; no new curriculum content added | Pending independent TNEA gate |
| SE3 Eligibility and quota | UNMEASURED per metric | Explicit eligibility state correction and reset exercised end to end | Pending independent TNEA gate |
| SE4 College and historical exploration | UNMEASURED per metric | Two governed institutions preserved through an affordability follow-up; exact fee unknown disclosed | Pending independent TNEA gate |
| SE5 Affordability | UNMEASURED per metric; Q08 was a known partial | Compound comparative fees/hostel plus First Graduate/Post-Matric request returns all obligations without provider generation | Pending independent TNEA gate |
| SE6 Decision and counselling | UNMEASURED per metric | Existing deterministic decision and counselling contracts retained; no automatic ranking or choice action introduced | Pending independent TNEA gate |
| SE7 Conversation and language | UNMEASURED per metric | Eligibility context and correction/reset sequence verified; prior Tamil/Tanglish contracts remain in suite | Pending independent TNEA gate |
| SE8 Comprehension and mobile readability | UNMEASURED per metric; Q06/Q08 had known completeness concerns | Sentence-complete lead and all three requested branch summaries survive configured length pressure; existing Chrome responsive audit passes, while the offer-specific harness is locally blocked | Pending independent TNEA gate |
| SE9 Evidence, privacy and trust | UNMEASURED per metric | Governed deterministic provenance asserted; missing fee evidence stated; provider not called for the covered comparison; existing privacy tests retained | Pending independent TNEA gate |

**Limits:** The private PQ-05 detailed report and live capture were unavailable, so no original turn-by-turn metric score, exact student wording, or baseline-to-candidate live quality delta can be claimed. The owner-reported aggregate remains `14/16` full for Q01–Q16, `18/20` for the mixed 20-turn pack, and `8/12` full / `4/12` partial on the separate mixed-scope fresh pack. The new local tests are synthetic regressions, not replacements for those captures. No paid API calls or independent student evaluation were performed. The monolithic npm runner's intermittent server-start timeout and the offer-specific Chrome Crashpad failure remain environment-level verification limitations; all 74 canonical files passed in isolated serial execution, including the existing browser audit. Engineering verification does not authorize merge, deployment, student AI access, or broader Track B acceptance.

**Next action:** Antigravity freezes the independent TNEA holdout according to the coverage matrix. Codex executes W0–W3 using only known/private regression evidence. Antigravity performs one final independent TNEA acceptance after engineering verification.

## 9. SE-01-S1 simplified execution foundation checkpoint

**Checkpoint baseline:** `fe17ac2f383291d516d9d5ce44bd13ba803a14bc`; isolated local branch `fix/se01-s1-simplified-foundation`. The existing student-experience worktree and its private evaluation directory remain unchanged. The private capture files were readable in that worktree at checkpoint time (16 original TNEA turns, 4 Track-B preservation turns, 15 prior-defect turns, and 12 fresh unseen turns; 47 total). Raw captures remain ignored and were not copied into this worktree or committed.

**Foundation demonstrated:** `NormalizedExecutionContract` now carries an ordered required-operation plan for historical retrieval, college/programme comparison, and affordability guidance, plus non-sensitive public-context actions. One adaptive compound execution test proves the plan drives all three governed operations, keeps both requested colleges and 2025 Round 1 observations in the answer, gives the verified affordability boundary, preserves comparison presentation/state, and does not dispatch Stage 3. Migrated operations short-circuit the later competing legacy intent handler.

**Offline gate:** `npm test` preloads `scripts/offline-provider-guard.mjs`; a focused regression verifies an external Gemini URL is rejected before dispatch. No paid provider call was made. Verification: P02 invariants `6/6`; M11 adaptive integration `32/32`; student-experience consolidation `48/48`; S1 contract plus isolation `2/2`; typecheck, documentation check, and diff check passed. The sanitized SE-01 replay suite was run but remains `2/9` (`7` failing cases: Q06/Q08; U04/U05; U08; U09; U10; U11/U12; and four-programme overflow). These failures remain open work outside the demonstrated compound slice; no full canonical suite was run. S1 is a foundation checkpoint only, not overall SE-01 acceptance or live/student validation.

**Decision:** S1 foundation `PASS` for the migrated compound contract slice. S2A begins with governed retrieval consolidation and must preserve the passing P02, M11, and student-experience suites while resolving applicable retrieval failures. No S2B, merge, push, deployment, or paid-provider validation is authorized here.

## 10. SE-01-S2A governed retrieval checkpoint

**Checkpoint scope:** Extend the normalized execution contract across the migrated programme, historical, comparison, and fallback consumers. The contract now carries canonical branch identities, persists all retrieved programme codes in non-sensitive historical context, and bounds one request to four distinct programmes. Comparison execution consumes the contract's programme list instead of re-expanding the raw question; when more programmes are requested, the final response states the four-programme limit and how many were omitted.

**Retrieval evidence:** The S2A end-to-end contract test verifies two historical programmes across the initial lookup and a same-college follow-up with current cutoff/community values used only for that lookup. A five-programme comparison verifies four programmes are executed and the omitted count is disclosed. The relevant captured U04/U05 replay passes `1/1`. Across the available nine-case sanitized replay, previously passing U01/U02 and sentence-safe composition still pass; the suite remains `3/9` overall. Its other six failures concern answer quality, awareness precedence, compound schedule handling, current-turn decision review, unrequested family framing, and provider-failure fallback; they are not claimed as S2A closures. The overflow replay reaches the provider-failure assertion after its bound/disclosure assertions pass, and that separate fallback assertion remains open.

**Preservation and checks:** Focused S1, P02, M11, and student-experience preservation remains `89/89` (`S1 contract 2/2`, offline isolation `1/1`, P02 `6/6`, M11 `32/32`, student-experience `48/48`). TypeScript, `check:docs`, and `git diff --check` pass. No full canonical regression or paid provider call was run. Raw private evidence was not copied or committed.

**Decision:** S2A retrieval-specific checkpoint `PASS`; this does not close the full SE-01 replay or authorize S2B, merge, push, deployment, or paid-provider validation.
