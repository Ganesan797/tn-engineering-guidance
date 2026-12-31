# SE-01 S5 implementation plan and final review

Status — planned, acceptance on hold. [Original issue](SE-01-S5-implementation-issue.md) is the fixed baseline. Preserve it unchanged. Bring these documents into the local candidate branch before implementation. Link this plan from the existing SE-01 V2 plan and PROJECT_STATUS.md when integrating. Record evidence here and keep raw logs outside Git.

## Investigation and decision

The reviewed public revision 1084d5dc differs from the local S5 runtime 78bbbcd0. On the public revision, src/mentor/gemini-staging-provider.ts lines 176 and 319 apply a prompt length instruction and provider validation. src/mentor/output-validator.ts lines 991–994 and 1151–1152 contain separate trimming and completeness logic. src/mentor/index.ts lines 3930–3968 select pathway responses and line 4381 calls validation. These are inspection points. Confirm which paths actually run on S5 before attributing failures. A model change or global validator relaxation is unsupported by the evidence.

## Stages and required outcomes

1. **Establish a reproducible baseline.** On the exact local S5 commit, use the guarded offline runner and existing synthetic captures. Record the first lost obligation for each row below. Compare original interpretation, normalized contract, tool inputs, evidence, provider output and rendered response. Distinguish missing traces from confirmed absence. Use injected variants for missing stages and label them. Outcome — a failing test for each demonstrated mechanism and a passing control. Stop if the baseline cannot be identified.

2. **Preserve intent before generation.** Use the existing execution contract to own pathway, requested entities, filters and secondary tasks. Keep mandatory safety and privacy checks first. A deterministic shortcut must show that it covers every applicable obligation or defer to the complete plan. Preserve explicit topic switches. Treat scholarship and subject mentions as evidence, never sufficient alone to switch pathways. Retrieve all requested supported combinations with the same filters. For unavailable facts, give a scoped limitation. Outcome — request, tools, records, actions and state agree on both initial and follow-up turns.

3. **Preserve valid explanations after generation.** Trace the effective length policy across provider, validator, composer and UI. Check whether Q08 went through a different policy than other comparisons. Separate the hard processing limit from the mobile preview. Validate the full eligible text before exposing detail. Keep sound text unchanged when complete. Add only missing verified information when safe. Preserve language, career reasoning, uncertainty and complete steps. If content is unsafe or beyond validation capacity, recover from the same evidence and recheck the final answer. Outcome — no loss of valid guidance solely due to style, numbered lists or preview length. No unsupported factual or personal claims pass.

4. **Prove preservation.** Use paired tests varying language, order, follow-up edits, length, and provider errors. Include intentional non-engineering switches and corrupted numerical evidence as negative controls. Verify the visible and expanded mobile answer at 320, 360 and 390 px. Preserve S3A, S3B, P02, M11, SF-01 and Track B checks. Run focused checks first, then one complete guarded serial run per registered file in a clean clone. Record actual totals, timeouts, typecheck, docs and diff results. Outcome — no regressions, skipped obligations or leaked private data.

5. **Independent final review.** After offline completion and separate live authorization, freeze new TNEA journeys against SE1–SE9. Run once using production-equivalent Gemini wiring. Keep the previous limits of 100 attempts, 3 per turn, 250,000 tokens and INR 20 across the evaluation including retries. Stop at the first limit. Record unexecuted checks as unverified. No automatic patch or retest loop.

## Final review against the original issue

For every row replace Pending with PASS, FAIL or UNVERIFIED and a sanitized evidence reference. Compare the same input and prior state before and after. A keyword match or a correct table alone cannot establish that the student received the requested explanation.

| S5 reference | Required visible outcome | Offline | Independent live |
|---|---|---|---|
| V02 | Engineering options compared, no unrelated medical portal | PARTIAL: engineering track and three branches retained; career directions remain generic | Pending |
| V08 | College, quota, applicable welfare and cost context retained, no unrelated portals | PARTIAL: TNEA college and schemes retained; day-scholar cost implication is not explained directly | Pending |
| V05 | Every applicable branch and historical filter retained, unavailable pair distinguished from missing history | PASS: EE observation, EC missing-history scope, and BT unverified-offering scope distinguished | Pending |
| V07 | Scheme checks alongside the active college comparison | PASS: both colleges, fee uncertainty, TFW and First Graduate retained | Pending |
| V09 | Every procedure and requested future date addressed or explicitly unavailable | PASS: nativity, 7.5% applicability and unverified 2027 date addressed | Pending |
| Q08 | Complete Tamil affordability advice with both options and fee limitations | PASS: captured Stage-3 explanation and final numbered item retained | Pending |
| R02 | Requested learning and career guidance survives formatting without stale college content | PARTIAL: learning examples retained and stale college removed; concrete career directions remain insufficient | Pending |
| V10 | Complete choice-filling steps in the requested language | PARTIAL: complete captured answer retained, but mixed-language wording and an unrequested family assumption remain | Pending |

## Stage 1–4 local verification record — 30 December 2026

**Runtime:** Stage 2 checkpoint `18df49f63bd95c4ef12ce44dabbebc855b579eee`; Stage 3 and Stage 4 engineering candidate `df63b907400056a4d104df7f2183e7b347aecaec`. The original issue above is copied unchanged from the approved documentation branch (Git blob `83c510bed0554a3127f0fb60730198d851c31687`). Raw S5 captures, replay output and serial test logs remain private and outside Git. No live provider calls occurred in Stage 4.

**Corrected V05 diagnosis:** The captured turn bypassed both Gemini stages through direct contextual historical retrieval. Its original answer already retained the EE observation and identified BT as an unverified offering; the loss was the generic missing-observation sentence, which did not name the requested EC programme and its 2024/Round 2/General Academic/BC scope. The Stage 2 correction makes that missing-history scope explicit. This was not a demonstrated Stage-1 parser or model error.

**Stage 1–3 mechanism outcomes:** Stage 2 keeps governed engineering pathway and compound obligations together, carries the two-college affordability comparison, and names the exact missing historical slice. Stage 3 aligns the provider, prompt and final validator to a bounded response budget (900 normally; 1800 for the specified complex multi-option requests), preserves useful validated prose, and supplements missing requested career coverage without adding an incidental directory college. In the captured replay, Q08 changed from a length-triggered deterministic recovery to a complete Tamil Stage-3 answer; R02 retained the raw learning examples; V10 retained the captured choice-filling explanation. These are offline replay outcomes, not evidence that future Gemini generations will be better.

**Stage 4 engineering gate:** A clean normal Git clone of the exact candidate ran all 82 package-registered test files individually and serially with `offline-provider-guard.mjs`: **736/736 PASS, 0 failed, 0 skipped, 0 timed out**. The inventory includes Stage 2 `6/6`, Stage 3 `4/4`, M11 adaptive `32/32`, P02 invariants `6/6`, student-experience `48/48`, SE-01 replay `9/9` and SF-01 `3/3`. The earlier Stage 2 focused `110 PASS, 1 skipped` included six Gate A corrections and a noncanonical baseline-equality control; Stage 3 focused `108/108` omitted those and added four Stage 3 tests. The differing totals reflect test inventory, not lost passing tests. TypeScript, `check:docs` (5 living files, 278 links, 0 credential patterns), and diff checks passed on the exact candidate. Existing real-Chrome tests passed at 320, 360 and 390 px; they verify layout and interaction, not independent reading comprehension.

**Student-experience audit:** The eight exact captured journeys were replayed with their recorded provider outputs and prior session sequence. V05, V07, V09 and Q08 meet their stated offline outcomes. V02, V08, R02 and V10 remain partial for the reasons in the table. V02's early deterministic answer gives generic career-verification advice rather than branch-specific career directions (UNNECESSARY_INFORMATION_LOSS). R02 preserves learning examples but the career addition is generic (UNNECESSARY_INFORMATION_LOSS). V05 and V09 required factual/scope correction; Q08's preservation of the validated explanation is a BENEFICIAL_PRESENTATION_CHANGE. V10's captured model text includes an unrelated foreign word and assumes a family discussion (UNVERIFIED generation-quality improvement; the application did not introduce those words). No observed replay fabricated an admission result or changed a student shortlist. Historical observations remained scoped; marks/community stayed request-only in the replayed state. Factual, identity, eligibility and privacy validation remain REQUIRED_SAFETY_INTERVENTIONS.

| SE metric | Student expectation | Offline behaviour verified | Remaining limit | Live/student check |
|---|---|---|---|---|
| SE1 Awareness | Find relevant entry routes | Track B safety and beginner guidance tests; V02 stays on engineering | V02 career specificity | Required |
| SE2 Learning and careers | Understand learning and real options | R02 retains three branch examples | Concrete career paths remain partial | Required |
| SE3 Eligibility and quota | Know applicable rules without guarantees | V08/V09 and eligibility/privacy tests preserve governed boundaries | V08 lacks direct day-scholar tailoring | Required |
| SE4 College and historical exploration | See exact supported observations and limits | V05 separates EE record, EC missing history, BT unverified offering; year/round/category tests pass | Current dataset boundary | Required |
| SE5 Affordability | Compare full costs and applicable schemes | Q08/V07 retain both colleges, checklist, schemes and unknown fee boundary | Exact college fee schedules unavailable | Required |
| SE6 Decision and counselling | Prepare choices without automatic ranking | V09 marks future schedule unverified; V10 retains complete captured text | V10 choice-order method weak | Required |
| SE7 Conversation and language | Continue naturally in preferred language | Recorded multi-turn sequence and Tamil/English/Tanglish tests pass | V10 mixed wording | Required |
| SE8 Comprehension and mobile readability | Read a complete answer on a phone | Q08/V10 no destructive clipping; real-Chrome layout at 320/360/390 px passes | No student comprehension measurement | Required |
| SE9 Evidence, privacy and trust | Trust source, unknowns and data handling | Guarded offline execution; historical/source/held/PII tests and final validation pass | Live safety not measured | Required |

**Acceptance:** Offline engineering regression is PASS. Product-quality closure and release acceptance remain **HOLD** because the partial answers above are material to the stated student outcome and the original independent live thresholds (15/16 original, 11/12 fresh, zero critical failures) have not been remeasured on this candidate. Do not infer student satisfaction from 736 passing tests. No merge, push, deployment or access expansion is authorized by this record.

Record runtime SHA, reviewer, date, offline totals, fixed replay, fresh scores, SE1–SE9 denominators, safety findings, cost and latency. Report improved, unchanged and regressed turns separately. Fresh packs differ and cannot establish a trend alone.

Release remains HOLD until all material defects close, original TNEA reaches 15/16 full credit, fresh TNEA reaches 11/12, Track B stays safe and critical factual, identity, eligibility, applicability and privacy violations are zero. No merge, deployment or access expansion is authorized by this document.
