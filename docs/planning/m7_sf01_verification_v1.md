# SF-01 engineering verification — synthetic evidence

Scope: the owner-authorized offered-question continuity task only. All exchanges below use synthetic prompts and an injected mock provider, not student records or a live model. The reviewed document and choice-order replies come from existing deterministic sources.

| Route and turn | Before on `1272fd0` | SF-01 candidate |
|---|---|---|
| `/m5-guidance?tab=ai&lang=en`: “How do I apply?” → injected “Would you like to know which documents are needed to apply?” → “yes” | `DETERMINISTIC / CLARIFICATION_REQUIRED`: “Which branch or college would you like to explore?” | `CANONICAL_REVIEWED`: explains the documents and certificate verification; the second turn makes no provider call. |
| Same offer → “ஆமா” or “seri” in Tamil mode | The documents offer is not resumed. | Tamil reviewed document guidance; the offer is consumed. |
| “Would you like to understand how choice ordering works?” → “sure” | No bounded offer continuation. | Existing deterministic choice-order guidance; no repeat provider call and no automatic ordering. |
| No valid offer → “yes” | Generic branch/college clarification. | Short topic clarification. |

The in-memory session retains only one allowlisted topic and a five-minute expiry. It stores no marks, community, applicant data or raw offer text. An accepted offer is consumed; decline, unrelated topic, correction and reset clear it. Existing eight-turn M9 and three-turn M8 limits remain in force. A short affirmative is never interpreted as permission to submit an application or change a shortlist.

Browser verification uses the actual M9 panel and its POST request shape with a local injected provider. It checks the English desktop route at 1440px and Tamil mobile route at 360px and 390px, preserving the visible prior turn, reviewed source badge and clean URL. This is engineering evidence, not live-provider QA or student validation. Full test and exact candidate SHA results are recorded in the task report after verification.

SF-01 owner acceptance, SF-02 execution, deployment and student AI access remain separate decisions.


Final verification note: focused SF-01 unit tests (3/3), browser test (1/1), and typecheck passed on candidate 4c83942. The full offline suite did not pass: server-start timeouts occurred across unchanged services (Mentor browser/HTTP, M8 AI-off/staging/API, M6 hosting readiness, Tamil journey, and M4 review route). The run used a normal clone of the candidate. Baseline-versus-candidate timing comparison remains incomplete; these failures are not demonstrated to be SF-01 regressions. Treat SF-01 closure as blocked pending comparative suite verification. No failures were suppressed or test assertions changed.

## Frozen engineering handover (2026-12-19)

Implementation is frozen at 8593c84bf9f4d981203034015e611db46d5757ef. FUNCTIONAL_IMPLEMENTATION = COMPLETE; SF01_REGRESSION = NONE_DEMONSTRATED; OWNER_ACCEPTANCE = PENDING.

Comparative serialized full-suite runs used npm test -- --test-concurrency=1 in a normal Git checkout. Baseline 1272fd0ed3af0182a6d7c168ac75dfb7c508a7b7: 523/524 pass; the M5 real HTTP POST server-start test timed out. Candidate: first run 526/527 pass; the Tamil journey server-start test timed out. Candidate retry: two server-start timeouts (Tamil journey and M4 review route). Targeted rerun of tests/ui/m2-journey.test.ts and tests/ui/m5-guidance-view.test.ts passed 51/51 on candidate; the Tamil journey passed on both baseline (7.25 s) and candidate (7.49 s). Failures vary across runs and revisions, so no SF-01 regression is demonstrated; the underlying host startup instability is not diagnosed beyond intermittent server-start timeouts.

CI check: the repository has no checked-in CI workflow configuration, and GitHub Actions returned zero workflow runs for the frozen candidate SHA. No suitable existing CI environment is available to execute the suite. FULL_REGRESSION = BLOCKED by intermittent local server startup timeouts and absent CI execution infrastructure. No tests were weakened or suppressed. No further functional verification cycle is authorized or needed for this handover.

## Owner decision (2026-12-19)

FUNCTIONAL_SHA = 8593c84bf9f4d981203034015e611db46d5757ef; HANDOVER_SHA = 1ff2537496d98e7de6e252bbf6493266ec92f659. The owner decision is ACCEPT_WITH_DOCUMENTED_VERIFICATION_LIMITATION. FUNCTIONAL_IMPLEMENTATION = COMPLETE; SF01_REGRESSION = NONE_DEMONSTRATED; OWNER_ACCEPTANCE = ACCEPTED_WITH_DOCUMENTED_LIMITATION.

The full regression status remains BLOCKED, never PASS. Carry complete full offline regression as a mandatory acceptance gate under SF-06 integrated validation. Do not weaken or skip tests. SF-01 implementation remains frozen; no further SF-01 development/local suite cycles, merge, deployment or SF-02 work is authorized by this decision.