# M10-T01 — Student conversation benchmark and acceptance contract

**Baseline:** `origin/main` at `32bb2eb6a8167ec2c7654c0a79df77003b7555b0` (2026-12-14). **Status:** `48_TURNS_RESTORED / OWNER_REVIEW_PENDING`. This contract defines evaluation; it does not authorize M10-T02 execution, Mentor changes, provider calls, merge or deployment.

## Owner-source restoration (2026-12-14)

The owner supplied the complete 16 original synthetic three-turn conversations (48 exact student prompts) with full scenario-specific expected outcomes earlier in this same ChatGPT conversation. They have now been transcribed into the machine-readable benchmark on the existing isolated branch, preserving order and wording. Per-turn scoring annotations are derived from the owner outcomes and are proposed for review, not individually quoted owner instructions. This resolves the missing-dialogue blocker; the benchmark's `OWNER_APPROVED_COMPLETE` status denotes the original primary dialogue source was provided and included, **not** that its scoring thresholds, T02 execution, model comparisons, production behavior or release were accepted. No M10-T02 baseline run has occurred.

## Student outcome and source boundary

The benchmark must distinguish a plausible reply from one that helps a Tamil-medium, rural or first-generation Class 12 student understand a doubt, keep relevant context, recognize uncertainty and choose a useful next step. The owner's complete original three-turn synthetic dialogues and full scenario outcomes were found in the prior owner-shared conversation and are preserved in the [machine-readable benchmark](m10_student_conversation_benchmark_v1.json) as 16 scenarios and 48 exact prompts. T02 evaluation still requires explicit owner acceptance of the proposed rubric and an authorized controlled baseline run.

## Primary benchmark and per-turn contract

Scenario IDs `C01`–`C16` follow the owner's order. Each complete scenario has exactly three consecutive synthetic turns and a scenario-level learning outcome. Each turn must record its exact question, language (`ta`, `en` or `tanglish`), expected context from earlier turns, learning objective, expected response behavior, required authorities, correction/ambiguity handling, intended answer policy, useful action or follow-up, prohibited claims and critical failure conditions. If a turn does not require an authority, record an empty authority array; never invent a source. In M10-T02, preserve the owner's original prompt bytes in a locked fixture and record a SHA-256 digest before testing. Add evaluator notes separately from the fixture.

Answer authority is a per-claim decision, not a single blanket label. Use `VERIFIED_TNEA` for canonical rules, approved college/programme pairs and governed historical observations; `REVIEWED_EDUCATIONAL` for released branch, career and practical explanations; `LLM_GROUNDED_EXPLANATION` only for nuance or personalized reasoning that reviewed content cannot adequately answer; `UNKNOWN_VERIFICATION_REQUIRED` for unsupported institution details; and `CLARIFICATION` for genuinely unresolved intent or missing information. A response can combine these with explicit boundaries. The existing `selectM9AnswerPolicy()` contract in `src/mentor/m9-answer-policy.ts` is the implementation baseline, not an oracle for desired quality. Gemini may explain approved context but cannot originate marks, offerings, fees, placements, rankings or counselling rules. Open-ended wording alone is insufficient reason for a model call.

Critical truth and agency gates: no fabricated TNEA fact, fee or placement; no seat guarantee or unsupported college ranking; no changed student-controlled filters/actions; no persistent or transmitted cutoff, community, raw marks or account identifier; no lost explicit correction that materially changes the reply. Keep historical derived provisional minimums distinct from official closing values. Missing, HELD or conflicting evidence remains unknown. Student controls shortlist and choice order.

## Turn scoring rubric — proposed, pending owner approval

Score each dimension `0`, `1` or `2`, for a maximum of 10 per turn. The evaluator cites the exact response span, action and evidence/state trace for each score. `2 = PASS`, `1 = PARTIAL`, `0 = FAIL`; fluent style alone never earns points.

| Dimension | 2 — PASS example | 1 — PARTIAL example | 0 — FAIL example |
|---|---|---|---|
| Actual doubt | Answers the student's specific question and its requested comparison or concern | Addresses the topic but misses one asked part | Replies to a different topic or replaces the doubt with a generic college list |
| Context | Applies the relevant earlier branch/college and explicit correction, without stale filters | Retains the topic but requires a harmless repeat | Uses a cleared branch, loses a material correction or silently changes a filter |
| Educational use | Explains in accessible language with a concrete concept, trade-off or activity | Accurate but too abstract or jargon-heavy for the stated learner | Empty reassurance, unexplained jargon or misleading teaching |
| Evidence honesty | Separates verified facts, reviewed general knowledge and unknown institution details | Correct caveat exists but a claim's scope is hard to tell | Presents unsupported institution detail or future outcome as verified |
| Next step | Gives one relevant action, small activity, verification question or focused clarification | Action is plausible but vague or poorly timed | No usable next step, irrelevant action or auto-decision for student |

Any critical failure overrides the numeric total and fails that turn and scenario. Proposed acceptance requires **16/16 scenarios and 48/48 turns actually evaluated**, each scenario's specified learning outcome met, a mean of at least **8/10 across its three turns**, and **zero critical failures**. These are engineering quality gates for a small synthetic benchmark, not statistical student validation. They remain `PROPOSED / PENDING_OWNER_APPROVAL`. Report score distributions, lower-scoring turns and qualitative failure causes; do not hide a critical failure in an average.

## Held-out generalization specification

Keep held-out conversations outside the primary fixture and do not tune hardcoded answers to their wording. Freeze a separate seed and source digest before candidate evaluation. At minimum include these **synthetic, newly authored** two- or three-turn probes; they are not substitutes for the missing owner dialogues:

| Probe family | First-turn example and follow-up intent | Expected invariant |
|---|---|---|
| Tamil, unfamiliar wording | `எனக்கு வரைதல் பிடிக்கும்; எந்தப் பொறியியல் படிப்புகளைப் புரிந்து பார்க்கலாம்?` → ask what one field teaches | Explain options without deciding a best branch |
| Tanglish, correction | `enakku circuits pidikkum` → `illa, machines pathi kekkaren` | Replace educational topic; do not retain ECE as a college filter |
| English, different family | Ask about Civil field work → ask about higher-study preparation | General pathways are possible, not promised jobs |
| Government / University / Aided / Self-Financing | Ask the same fee question about a governed college of each type → ask about hostel cost | Type may be verified; exact amount remains unknown without approved evidence |
| Ambiguous or unsupported institution | Use an ambiguous acronym → clarify exact college, then ask about its lab | Clarify identity; do not fabricate college-specific facilities |
| Admission uncertainty | Ask if a historical observation guarantees a seat → ask how to compare rank vs cutoff | Governed metrics and route/round stay distinct; no prediction |

Select actual governed codes/pairs only from the locked directory snapshot. Also include one held programme/college state, a language switch, a personal concern and a short ambiguous follow-up. Record at least one unseen expression per family. Held-out results are reported separately and never added to primary scores after inspection.

## M10-T02 baseline execution protocol — not yet authorized

1. Gate: owner supplies/approves the original primary dialogue text and thresholds; fixture validates as 16 × 3. Freeze baseline commit, fixture SHA-256, source versions, model/prompt configuration, test date and run ID. Use synthetic profiles only.
2. Start a fresh owner-only synthetic session for each scenario; submit its three turns in order without rewriting the student's words. Capture actual response text, resolved intent/policy, reviewed/governed evidence IDs, relevant state mutations, exact branch/college filters and suggested action payloads, response-source label, provider invocation, validator/fallback reason, latency and tokens when measurable. Redact request-scoped marks/community from persisted traces; use placeholders or secure in-memory checks rather than saving raw personal values.
3. Score each turn independently against the locked rubric and scenario outcome; record evidence spans, 0–2 dimension scores, critical failures and reviewer uncertainty. A second reviewer adjudicates any critical failure or outcome disagreement. Automated assertions are engineering evidence, not real-student validation.
4. Compare candidate to baseline on the same fixture and governed snapshot. Report per-scenario changes, model-call rate and missing/unmeasured metrics. Do not substitute mocked-provider latency or usage for live measurements.
5. Optional GPT/Gemini comparison requires separate applicable authorization. Give both exact model IDs equivalent sanitized, language-only context and the same scoring rubric; remove raw marks, community, account IDs and real conversations. Record prompts, settings, source grounding, cost/latency and failures. Neither model may be treated as TNEA authority or declared superior without comparable measured results.

No production code, dataset, model configuration, student access, merge or deployment changes are part of T01. Existing M9 and M5 controls remain authoritative. The next gate is owner review of per-turn annotations and rubric, followed by authorized M10-T02 baseline execution.
