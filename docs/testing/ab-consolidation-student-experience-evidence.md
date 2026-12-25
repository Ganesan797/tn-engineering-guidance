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
