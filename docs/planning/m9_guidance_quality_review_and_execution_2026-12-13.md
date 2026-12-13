# M9 Guidance Quality — Comparative Review and Bounded Execution (2026-12-13)

**Authority:** This paragraph preserves the original planning snapshot; current implementation and verification state is recorded in `docs/planning/current_execution_plan.md` and `PROJECT_STATUS.md`. GPT/Gemini owner-only comparisons remain NOT_RUN. Planning began from main `b8d9645a3eba21a14c0078ff0b0e44474a021f3f` (PR #3 merged); the bounded GQ implementation was based on newer verified main `6f36d36b3b7c6c9c0e50811f5ca1f850e9800dc2`. Existing restricted pilot is https://tn-guidance-pilot.onrender.com/; deployed SHA was not independently established.

## Mission / non-negotiables

A Tamil Nadu Class 12 learner, especially a rural/Tamil-medium/first-generation learner, should be able to **understand a field, explore verified college/programme options, inspect governed historical TNEA facts, and make their own choices**. Knowledgeable learners can directly use admission comparisons. AI may interpret *language*, explain *reviewed education*, and ask concise clarifications; it may not supply unverified admission marks, offer predictions, rank colleges, alter choice ordering, invent lab/placement/fee claims, or silently change filters.

## Verified diagnostic from current main + owner phone evidence

1. **District alias / ambiguity:** Current district aliases in src/mentor/m9-handoff.ts include Coimbatore, Kovai and Tamil forms but not Cbe/CBE. The resolver calls that shared detector; its unknown-location check can trigger clarification. Treat CBE as a candidate for a curated **unambiguous scoped alias**; any uncertain shorthand gets one confirmation, not an asserted institution/district.
2. **Pending intent is missing:** src/mentor/m9-request-resolver.ts produces a *per-turn* intent and safe activeSearch; src/mentor/session-store.ts persists non-sensitive search/preferences and coarse M9 recent-turn cues, **not a typed pending task + missing slot**. After “195 BC CSE Cbe” → “Coimbatore”, the second message can become DIRECTORY_SEARCH/AI explanation instead of resuming the historical comparison. This behavior follows the architecture and is consistent with the owner's screenshot; do not claim a successful sensitive-value carry-over. Do not store raw cutoff/community in server memory.
3. **Named college vs general branch answer:** Current provider prompt explicitly distinguishes college evidence from general educational guidance, yet generic branch descriptions and verbose fallbacks can dominate. For “Instrumentation at GCT Coimbatore”, confirm exact governed college+offering first, then explain general Instrumentation, attach only dated verified department facts if available, and state unknowns once. Review fallback composition and named-institution context before blaming the LLM.
4. **Response length/action:** Screenshots show substantial prose and repeated evidence cautions; opening answer and next governed action should be visible early, while source limitations remain accessible.
5. **What already works:** T03 and CR-01 through CR-04 merged; typed resolver, visible editable filters, true origin badges, safe directory/compared-history tools, owner-only safeguards, and 476/476 offline verification as reported for CR-04. Preserve them.

These observations are **not** an empirical comparison of current ChatGPT and live Gemini. The public model documentation supports structured outputs/function tools, but valid JSON does not guarantee factual or semantic correctness. Compare actual outputs only under the gated evaluation below.

## Evaluation before choosing a new model feature — GQ-01

Use the committed synthetic, redacted benchmark at review-evidence/m9-guidance-quality/benchmark_v1.json. Include single-turn + multi-turn pairs and Tamil/English/Tanglish; log exact model IDs, prompt versions, input redaction and time. Benchmark three modes under identical safe context:

- A: existing deterministic resolver + governed tool chain (**baseline**);
- B: GPT or Gemini **language-only** response with **no TNEA data authority** (comparative reference, not truth);
- C: prototype **optional** model interpretation on ambiguous language, producing a constrained semantic proposal validated against allowed districts/programmes; never a source of factual college lists or direct action payloads.

Do not send unredacted marks/community/MPC scores, real students' data, account identifiers, raw previous chats or credentials to outside models. For comparison, substitute placeholders (e.g. [CUTOFF], [CATEGORY]) and compare understanding, not personalized cutoff result quality. Score each case 0/1/2 across: intent, continuity, question relevance, action correctness, Tamil readability, evidence honesty, and concision. Critical gates (any violation FAIL): fabricated college/offering/historical figure, secret/sensitive provider leakage, unauthorized access, action/filter mismatch or a claimed guaranteed seat. Run baseline against actual synthetic inputs *locally*; only owner-authorized, redacted samples go to external model providers.

**Actual GPT baseline:** illustration by ChatGPT alone is NOT a measured benchmark. **Actual Gemini baseline:** NOT_RUN, owner-only authorization/config needed. An evaluator should record outcomes rather than assuming any model wins.

## Contract for the eventual implementation

- **Request lifecycle:** latest input → deterministic normalization/aliases → scoped effective request → typed pending task (intent + *non-sensitive* slots + missing field + expiry tied to existing bounded session) → deterministic authorized action → concise answer assembly. Short clarifications must resolve only the missing slot and resume the **same intended action**; clear pending intent on completion, correction, reset, topic switch and expiration.
- **Sensitive data:** cutoff/community/raw marks are request-scoped; never persist them in MentorSessionStore, URL, logs, provider request or generic pending-task object. If a needed sensitive value is lost between turns, use a transient user-visible form/explicit re-entry rather than pretending it survived. Do not embed it in GET navigation; current POST-only handoff remains authoritative.
- **Semantic assist (conditional):** after GQ-01 evaluate whether curated district aliases + typed pending task solve the problem. Only if material ambiguity remains, use the *existing authorized model* to propose validated JSON such as intent, candidate alias, clarification and confidence. Never trust proposal directly as filters or evidence. On failure use deterministic clarification. No extra model, database or agent framework by default.
- **Source separation:** canonical programme/college codes, institution types and official historic observations from governed datasets; general branch/career descriptions from reviewed content, with optional constrained LLM explanation; department-specific syllabus/labs/fees only with dated official college-specific evidence; no fabricated “matching” colleges.
- **Response contract:** (a) direct answer or explicit uncertainty in first 1–2 sentences; (b) one primary verified action or focused clarification; (c) optional facts/sources/limits that can expand. For named colleges, resolve identity+programme evidence first. For admission inquiries, hand off to historical tool instead of long unconstrained model prose. Accurate provenance badge; no unsupported guarantees.
- **Safeguards:** maintain existing M8 compatibility, owner-only Gemini and minors/privacy gate, released branch content, held data, non-ranking and student-controlled shortlist. Avoid new source ingestion or optional voice until this phase passes.

## Execution map (bounded, outcome-driven)

| ID | Work | Deliverable | Acceptance |
|---|---|---|---|
| **GQ-01** | **Compare and trace** (Codex with owner-only Antigravity live review) | Trace exact cases through resolver/session/router/grounding/fallback; sanitized GPT-vs-Gemini-vs-current results; scorecard with route, state, badges, actions. No source code changes in this step. | All fixtures accounted for; exact provider/output attribution; no admissions truth judged from LLM fluency. |
| **GQ-02** | **Aliases and pending-task continuation** (Codex) | Curated, governed place-name aliases, typed non-sensitive pending intent and missing slot, correct resume/clear behavior, privacy-safe re-entry for sensitive criteria. | “Cbe” recognized or clearly confirmed; Coimbatore clarification resumes CSE admission task; 0 private data persistence; short followups, changed intent, Tamil/Tanglish work. |
| **GQ-03** | **College-specific answer / action ordering** (Codex) | Verified institution+offering first, meaningful branch explanation second, one clear applicable action; concise fallback, no repeating caveat walls. | Exact GCT/Instrumentation query uses only verified offering identity or explicitly says unverified; never invents equipment/placements/fees; answer/action above fold. |
| **GQ-04** | **Optional LLM semantic assist decision** (Owner after GQ-01–03 evidence) | YES/NO based on remaining ambiguity and cost/latency/error/privacy. If YES, bounded single-model structured proposal behind feature gate and validation. | Proven improvement on held-out ambiguous queries with no increase in privacy/factual failures; deterministic fallback retained. If NO, omit feature. |
| **GQ-05** | **Integrated student UX acceptance** (Antigravity and owner) | Real browser owner-only tests 360/390/1440, 3 languages, AI live/fallback/off, full clean-clone tests, deployed existing restricted pilot verified by exact SHA. | Owner can complete intended task without repeating criteria; no filter/action conflict, mobile overflow, sensitive leak or unsupported claim. Merge/deploy only after owner acceptance. |

### Stop conditions and sequence

**Now authorized by this planning request:** baseline source audit, benchmark definition, planning/control record updates. **Not yet performed:** benchmark live GPT/Gemini comparisons, local test execution, production code changes, merge, deploy, change of access or real-student AI use.

**Next single task:** execute **GQ-01** using synthetic/redacted inputs and existing owner-only test arrangements; report measured gap categories and one minimal implementation slice. Then implement GQ-02 + GQ-03 on one isolated branch and test before optional GQ-04 decision. Do not repeat broad audits once a gap is reproduced.

## References

- src/mentor/m9-handoff.ts, m9-request-resolver.ts, session-store.ts, index.ts, fallback-replies.ts, gemini-staging-provider.ts
- src/ui/m5-guidance-view.ts and existing CR-04 screenshots / owner phone captures
- OpenAI API overview: https://platform.openai.com/docs/overview
- Google Gemini developer documentation: https://ai.google.dev/gemini-api/docs/get-started

**Historical kickoff state (superseded):** GQ-01 PLAN_PREPARED / EVALUATION_NOT_RUN; GQ-02–05 NOT_STARTED. The current execution and verification state is recorded at the top of `docs/planning/current_execution_plan.md` and `PROJECT_STATUS.md`. GPT/Gemini external comparisons remain NOT_RUN absent owner-only QA authorization; real-student Gemini remains NOT_AUTHORIZED.
