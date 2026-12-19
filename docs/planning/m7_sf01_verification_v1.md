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