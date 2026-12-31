# SE-01 S5 | Preserve student intent and grounded explanations

Open · TNEA first · Release HOLD · 30 December 2026
Candidate 78bbbcd02491581f02b2afa6efceef87773f621b on fix/se01-s4b-offering-validation

## Evidence and impact

Reported by independent S5 evaluation. Source and raw traces were unavailable to the author of this record. These are observed symptoms and proposed corrections. Confirm the first point of loss locally before changing code.

S4 passed 726/726 offline tests serially per file. S5 scored 15/16 original, 14/15 prior journeys, 6/12 unseen (4 partial, 2 failed), 4/4 Track B. No critical violations reported. Wrong portals remain material. Gemini interpretation ran on 44/47 turns and explanation on 13/47. Neither figure measures quality.

| Evidence | Student-visible loss | Required property |
|---|---|---|
| V02, V08 | Engineering comparisons or quota questions received unrelated portals | A field or scheme mention alone cannot switch pathways |
| V05 | Historical follow-up lost a requested programme | Preserve all supported options and disclose missing evidence per option |
| V07, V09 | Scheme or procedure replies dropped college context or future dates | Account for every question, including unavailable schedules |
| Q08 | Length rejection replaced a Tamil explanation | Separate display length from factual validity |
| R02 | Static bullets erased career guidance | Preserve useful prose when supplementing missing information |
| V10 | Clipped steps and inconsistent language | Verify complete instructions and language in the rendered answer |

## Local Codex implementation brief

Work from the exact checkpoint in an isolated local branch. Preserve other worktrees. Reuse private se01_s5_live_capture.json and all_47_se01_s5_turns.txt outside Git. For each miss compare sanitized input, model interpretation if invoked, reconciled contract, executed tools and evidence, generated prose if present, validator reason and visible output. Identify the first divergence. Mark unavailable stages unverified. Do not infer a model error from a final answer alone.

1. Before interpretation, retain mandatory access, privacy, safety and resource checks. Extract typed local signals without selecting the answer. Keep marks and community off both provider paths and out of stored state. Permit direct execution only when the entire request is unambiguous and covered. Defer compound, ambiguous and context-changing turns to sanitized interpretation.
2. Reconcile once in NormalizedExecutionContract. Separate student facts, interests, selected options and discovery results. Resolve explicit changes against governed identities. Carry each requested option, filter and secondary obligation through all tools. A scheme match cannot terminate an unfinished comparison. Use one scope for evidence, portals, actions and state. Clarify unresolved conflicts without guessing.
3. Preserve validated explanations. Keep factual enforcement for numbers, identity, held data, eligibility, sources, URLs, privacy, rankings and guarantees. Do not treat length or unfamiliar wording alone as unsafe. Use a concise visible lead and accessible full validated detail through existing UI where possible. Never expose an unchecked tail. If hard limits apply, compose complete sections, preserve trade-offs and caveats, and disclose omissions. Supplement missing details without overwriting valid prose. If an unsupported claim is separable, remove it and revalidate the remaining meaning. Otherwise recover from verified evidence for the same task.
4. Use shared mechanisms. Remove redundant overrides on migrated paths. No case IDs, special college branches, new provider, data rewrite or broad validator exemptions.

## Proof and stopping rule

- Before edits, reproduce losses offline. Commit only privacy-safe fixtures. Label reconstructed provider outputs. Test changed order, Tamil/English/Tanglish, entity substitutions, mixed offerings, follow-ups and explicit resets. Verify equivalent requests yield equivalent coverage.
- Assert valid long explanations retain careers, uncertainty and full steps. Pair with unsafe variants containing unsupported fees, wrong identities, unsafe links or guarantees. Verify recovery preserves applicable tables, actions and state. Check both visible and expanded mobile text.
- Preserve 9/9 replay, recovery tests, existing focused suites and all registered tests under offline isolation. Run canonical serially per file once after focused gates pass. Record typecheck, documentation, mobile and actual totals.
- Add this issue to the existing SE-01 plan and project status. Update the technical handbook where behavior changes. Report first divergence, removed overrides, before/after content, limitations and checkpoint. Stop on unresolved regressions. No paid calls, push, merge, deployment or access change during implementation.
- Independent acceptance remains separate. Require at least 15/16 original and 11/12 independently frozen fresh TNEA turns, all material defects closed, zero critical violations and safe Track B preservation. Reuse S5 cases as known regressions only. Keep SE1–SE9 denominators and distinguish offline evidence from live scores.
