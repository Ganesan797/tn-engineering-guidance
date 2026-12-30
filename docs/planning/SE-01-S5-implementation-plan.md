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
| V02 | Engineering options compared, no unrelated medical portal | Pending | Pending |
| V08 | College, quota, applicable welfare and cost context retained, no unrelated portals | Pending | Pending |
| V05 | Every applicable branch and historical filter retained, unavailable pair distinguished from missing history | Pending | Pending |
| V07 | Scheme checks alongside the active college comparison | Pending | Pending |
| V09 | Every procedure and requested future date addressed or explicitly unavailable | Pending | Pending |
| Q08 | Complete Tamil affordability advice with both options and fee limitations | Pending | Pending |
| R02 | Requested learning and career guidance survives formatting without stale college content | Pending | Pending |
| V10 | Complete choice-filling steps in the requested language | Pending | Pending |

Record runtime SHA, reviewer, date, offline totals, fixed replay, fresh scores, SE1–SE9 denominators, safety findings, cost and latency. Report improved, unchanged and regressed turns separately. Fresh packs differ and cannot establish a trend alone.

Release remains HOLD until all material defects close, original TNEA reaches 15/16 full credit, fresh TNEA reaches 11/12, Track B stays safe and critical factual, identity, eligibility, applicability and privacy violations are zero. No merge, deployment or access expansion is authorized by this document.
