# M9 GQ-01 — Owner Phone Baseline Findings (2026-12-13)

**Evidence type:** owner-provided mobile screenshots of the existing restricted pilot; observations only, not automated backend capture or a live GPT/Gemini A/B test. Exact deployed SHA not available from accessible endpoint. Interpretation of code is separately grounded in GitHub main b8d9645a3eba21a14c0078ff0b0e44474a021f3f.

| Case | Actual captured answer | Outcome | Supported limitation |
|---|---|---|---|
| GQ01: “My cut off 195, BC, any colleges in Cbe CSE.” | Deterministic clarification: “I couldn't match that place to a governed district.” | PARTIAL: caution but poor local-language understanding | Shared district alias list contains Coimbatore/Kovai, **not Cbe**; ask or map alias without guessing admission options |
| GQ02 follow-up: “Coimbatore” | AI names multiple colleges by institution type and asks about CSE subjects | FAIL for pending admission task | Original cutoff/community request is not visibly completed, verified programme filters not demonstrated; session stores safe filters but not typed pending task |
| GQ03: “How about electronics and instrumentation in GCT Coimbatore” | Long fallback lower portion gives factory-tank instrumentation example, syllabus caveats, sources/limitations | PARTIAL educational explanation, relevance unresolved | Screenshot excludes reply beginning: cannot assert exact GCT offering was omitted; evaluate full answer and governed programme identity before decision |

**Previously reported CR-04 positives:** origin badges distinguish deterministic, external Gemini and fallback; mobile bottom nav readable; editable non-sensitive filters exist. These are not independently reconfirmed by this screenshot.

**Design interpretation:** Split the next work into alias normalization, task continuation, and answer/action relevance. Do **not** collapse every failure into an LLM limitation or a prompt change. Respect that cutoff/community cannot persist in the M9 server session; completing a pending request may require a transient secure form or explicit re-entry.

**Live comparator status:** current ChatGPT/this analysis is a reasoned illustration, **NOT_RUN as controlled benchmark**. Live Gemini competitor response under matched redacted conditions: **NOT_RUN**. Do not award model winner scores without actual identical safe inputs and verified output provenance.

**Acceptance targets:** the first request may resolve “Cbe” to Coimbatore via approved alias and hand off to governed CSE historical tool; if clarification is required, short answer resumes original type of task using remaining permitted safe filters; named GCT programme questions receive an exact verified offering assertion or explicit verification gap before general curriculum; immediate applicable action and concise answer follow.

**Next:** GQ-01 controlled benchmark execution → GQ-02/03 one bounded implementation branch. No student model access, model switch or Render deploy as a result of this note.
