# A+B Consolidation Student Experience Evidence

Baseline: `b04a08f8a3360bf8f930950710d8f9f4477ca341`

Evidence method: actual local Mentor calls with the existing mock/offline configuration; no external provider calls or student data. Answers below are concise excerpts from full replies.

## T1 — Compound intent

**Before.** Asked to compare GCT (2005) and PSG Tech (2006) ECE, explain learning differences, and show 2025 OC Round 1 observations. The answer ran through “1. Options compared”, “2. Key differences”, “3. Verified comparison facts”, “4. Balanced trade-offs”, “5. Unknown / unverified here”, and “6. Practical next steps” but contained no branch-learning explanation.

**After.** The same request returns the two exact governed colleges and their cited derived provisional allotment observations, then adds: “General branch learning (not a college-specific syllabus): The cited R2025 Revised 1 curriculum lists circuits, digital systems, signals, microcontrollers and communication.” The answer states that these are not official closing cutoffs or admission guarantees. Deterministic execution remains in use; no provider call was made.

Acceptance: **PASS** — compound educational and historical intents are both answered with the correct evidence boundary.

## T2 — Context continuity and correction

**Before.** A three-turn replay first retrieved GCT 2005 ECE for 2025 OC R1 and then correctly carried GCT into a same-college EEE follow-up. The explicit correction “Actually change the college to PSG Tech 2006, same branch, year and round” returned “Matching governed colleges: • PSG College of Technology (2006) [Govt Aided] — EE” and stored no years or rounds.

**After.** The same replay now stores the first query as `{collegeCodes:["2005"], branch:"EC", years:[2025], rounds:["ROUND_1"], quota:"GENERAL_ACADEMIC"}`; the EEE follow-up keeps GCT 2005, 2025 and R1 while replacing the branch with EE; “Actually change the college to PSG Tech 2006, same branch, year and round” returns PSG 2006 EE 2025 OC R1 records and stores PSG 2006 with those dimensions. The old college does not appear in the corrected result. Community and marks remain absent from stored context.

Acceptance: **PASS** — explicit entity replacement updates only the requested slot and retains applicable public historical context.

## T3 — Reviewed educational content and unknown college facts

**Before.** English/Tanglish ECE-at-GCT questions ended with “Think about how information sent by a phone reaches the other end” and placement-report advice, without naming the reviewed curriculum subjects. The Tamil version named general topics but did not say whether GCT lab/internship information was verified.

**After.** English, Tamil and Tanglish mixed questions identify the governed college/programme, give the cited R2025 Revised 1 subject summary, explicitly say it is not verified as that college’s syllabus, state that college-specific lab/internship facts are unverified, and point to the current official syllabus and department notices. A separate GCT EEE query uses its reviewed curriculum summary. Unknown or ungoverned pairs remain subject to the existing evidence boundary.

Acceptance: **PASS** — educational knowledge is answered first and kept separate from institution-specific claims.

## T4 — Answer and structured presentation

**Before.** The compound comparison response contained the learning explanation in `reply`, but its `comparison_factors` presentation had no narrative; the UI rendered the compact presentation in place of the reply, so that explanation was not available in the rendered answer.

**After.** The validated `comparison_factors` presentation carries the complete final reply as its narrative, keeps the 2005 and 2006 option identities, and also exposes requested learning guidance as trade-offs. The UI places the full narrative in a disclosure and renders all supplied text through `textContent`; official links remain HTTPS-only with safe new-tab attributes.

Acceptance: **PASS** — the structured view no longer drops educational content, and the fallback/plain reply path remains unchanged.

## Executed evidence

- Focused Mentor suites: `tests/mentor/m9-practical-guidance.test.ts`, `tests/mentor/m11-adaptive-ai-integration.test.ts`, and `tests/mentor/m11-t04-college-branch-comparison.test.ts`.
- The continuity suite includes explicit college replacement and confirms stored fields, not only response wording.
- The student-answer suite covers English, Tamil and Tanglish, governed exact pairs, unsupported pair boundaries, unknown institution facts and zero mock provider calls for reviewed answers.
- The compound presentation test confirms the full narrative and exact college IDs survive into structured presentation.

## P02-T6–T8 — Consolidated closure evidence

Evidence method: local calls against the frozen 40b6377 baseline and current candidate using the repository mock/offline provider; no live provider calls. The supplied Antigravity T5 report and locked P02 plan were not present in this checkout, so the exact original T5 transcripts could not be replayed. The T5 finding summaries were used as the targets; the following before/after samples are independent natural reconstructions, not claimed verbatim benchmark prompts.

### T6 — Institution identity, comparison scope and procedural intent

- **Unresolved institution (S5). Before, baseline 40b6377:** “Show the Mechanical historical cutoff for Northstar Institute in Coimbatore” returned a preview containing GCT (2005), PSG (2006) and CIT (2007). This was directly reproduced with no injected interpreter. **After:** it returns `CLARIFICATION_REQUIRED`: “I couldn’t resolve that institution to an exact governed TNEA college record. Please share its full official name or four-digit TNEA code; I won’t substitute other colleges from the same district. You can verify the official listing on tneaonline.org.” It returns no directory rows. A second unresolved institution/district pair is covered by the same regression.
- **Shared comparison correction (UN05). Before (T5 finding summary):** a shared branch change updated only one option. **After:** “Change both college options to EEE” retains College 1 and College 4, sets both option branches to `EE`, states College 1’s governed EEE offering, and explicitly says EEE is not listed for College 4. The test checks both stored context and both visible option rows; no ranking is added.
- **Schedule intent (UN12). Before (T5 finding summary):** a counselling schedule request was intercepted by a historical comparison form. **After, English/Tamil/Tanglish variants:** the response is a short official escalation to `tneaonline.org` and contains no cutoff form or invented schedule date. Current cycle dates remain unverified.

### T7 — Educational and historical answer completeness

- **GQ-04 named curriculum regression. Before:** the named GCT CSE syllabus request was labeled reviewed educational despite asking for an institution-specific syllabus. **After:** the policy is `UNKNOWN_VERIFICATION_REQUIRED`, while the answer still gives a separately labeled reviewed branch summary (“computer fundamentals, programming languages, data structures, algorithms, databases, and software systems”) and directs the student to the college’s current syllabus. The reviewed general content does not claim to be GCT’s syllabus.
- **Tamil/Tanglish ECE compound request (T3-TA).** The supplied T5 summary described a Tamil answer that stopped at the unknown facilities disclaimer; its verbatim transcript was unavailable. The current natural Tanglish request “GCT-la ECE enna padippanga, lab internship verified ah?” answers with the reviewed circuits/digital systems/signals/microcontrollers/communications summary, explicitly says it is not a verified GCT syllabus, marks college lab/internship details unverified, and gives department/current-notice checks. Matching English and Tamil examples are covered in `tests/mentor/m9-practical-guidance.test.ts`.
- **District/year evidence (UN03). Before (T5 finding summary):** the Tamil request was met with a directory preview. **After, Tamil and Tanglish:** the system returns a `historical_table` with 236 governed Coimbatore ECE rows for 2025, starts with the requested district/year/branch and identifies the values as derived provisional allotment minima rather than official closing cutoffs or guarantees. It does not substitute Chennai or another year. The large table is complete for this requested scope; its 236-row size remains a mobile readability limitation.

### T8 — Execution and presentation integrity

- **Historical follow-up regression at Release B test line 191.** The follow-up “What about 2024 round 2?” is fully resolvable from the active public college/branch context, so the expected model/interpreter call count is zero. The response and `historical_table` identify GCT 2005, 2024, R2 and no approved record; the exact unavailable bucket is not filled with unrelated colleges. No sensitive community/marks value is persisted.
- **Positive adaptive integration remains covered:** `tests/mentor/m11-adaptive-ai-integration.test.ts` checks that injected validated interpretation drives governed historical retrieval and comparison, and that the final structured presentations contain the exact governed subject/options and rows. This distinguishes the valid deterministic follow-up path from requests where validated adaptive interpretation actually drives retrieval.

Acceptance: T6/T7/T8 corrections pass the focused capability tests below. The full canonical regression and remaining environment-sensitive browser checks are recorded in the execution report; this evidence does not claim owner acceptance or live-provider evaluation.
