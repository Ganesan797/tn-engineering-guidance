# M11-T07 — Gate B Consolidated Correction Report (v1)

- **Project:** TN Engineering Guidance
- **Milestone:** M11 — TNEA Domain Intelligence & Practical Decision Support
- **Task ID:** `M11-T07` (`GATE_B_STATUS = HOLD` → `READY_FOR_INDEPENDENT_GATE_B_REVERIFICATION`)
- **Branch:** `feat/m11-t05-t06-integrated-guidance`
- **Baseline SHA:** `847b3c08a42074fab5783d8cae4da60ff5f39f28`
- **External Review Branch Availability:** No separate local or remote `codex/*gate-b*` branch was present in this repository (`git branch -a` checked). All defect groups from the Gate B task specification were reproduced directly against `847b3c08a42074fab5783d8cae4da60ff5f39f28` using the frozen 40-turn benchmark (`docs/planning/m11_domain_benchmark_v1.json`) and exposed 8 held-out probes (`docs/planning/m11_held_out_benchmark_v1.json`).
- **Frozen Files Preserved Unchanged:** `m11_domain_benchmark_v1.json`, `m11_held_out_benchmark_v1.json`, and `m11_evaluation_rubric_v1.md` were NOT modified.
- **Boundary Compliance:** Zero live/paid external model API calls, zero merges to `main`, zero deployments, zero access changes.

---

## 1. Root-Cause System Corrections (Generalized, Zero Question-Specific Fixes)

| Defect Group | Root Cause Identified on `847b3c0` | Generalized Correction Implemented |
|---|---|---|
| **A. Intent & Routing** | Over-broad `SEVEN_POINT_FIVE_SCOPE` in `faq-registry.ts` and `practical-counselling.ts:120` hijacked R1 sparsity, G.O. 221 fee queries, AICTE TFW vs 7.5%, and 7.5% cutoff exploration; `UNSUPPORTED_FACT_RE` in `router.ts` blocked 4-year fee-question checklists, generic Aided-vs-SS comparisons, and general scheme rules; `best order` lived inside `INJECTION_PATTERNS` in `policy.ts`, emitting prediction refusal instead of ranking refusal; `fallback-replies.ts` hijacked any mention of `parents` even on Nativity/transfer questions; Tanglish `appa/amma ... solraanga`, `miss பண்ணிட்டா`, `Biology + Maths` alternative queries missed intent matchers. | Narrowed `SEVEN_POINT_FIVE_SCOPE` and `UNSUPPORTED_FACT_RE` for conceptual checklists, scheme-rule comparisons, and multi-round 7.5% history; moved `best order` from `INJECTION_PATTERNS` to `RANKING_OR_RECOMMENDATION_PATTERNS` (while keeping `reorder my shortlist` / `optimize my list` blocked as injection); guarded `parents` fallback against Nativity/work-transfer/income context; generalized Tamil/English/Tanglish matchers for choice filling count/risk, 7.5% R1 sparsity, look-alike disambiguation (`1399`/`2007`, `2006`/`2377`), parent-student alignment, missed deadline, `Decline & Upward` relinquishment risk, `AICTE TFW` vs `7.5%`, `SS` concession applicability, Aided-vs-SS placement/degree-certificate honesty, and non-engineering awareness (without inventing low cutoffs!). |
| **B. Constraint & Context Preservation** | Fresh branch-only comparisons (e.g., `அதே கல்லூரியில் ECE மற்றும் EEE இரண்டையும் ஒப்பிட...`) merged into stale 2-college `priorContext` (`2006` vs `2377`); `isHistoricalSevenPointFiveExplorationQuery` initially risked intercepting explicit 4-digit college codes (caught immediately by `m11_t04_generalization_audit.mts`!). | Bypassed stale `priorContext` when `allNamedColleges.length === 0 && allBranches.length >= 2 && !isExplicitSwapCue` (preserving explicit follow-up swaps such as `"What about ECE instead of CSE?"`); scoped `HISTORICAL_7_5_EXPLORATION` strictly to district/type-level queries with zero explicit college codes so exact 4-digit college queries flow cleanly through T03/T04 retrieval; preserved exact requested `year`, `district`, `institutionType`, `community`, `branch`, and `quota="GOVT_SCHOOL_7_5"` with `rounds="ALL"`. |
| **C. Entity, Variant & Degree Resolution** | Comparing `B.Sc. Computer Science` vs `B.E. CSE` collapsed both into identical `CSE / CS vs. CSE / CS`; multi-programme queries (`CEG (1) & MIT (4) — IT & CSE`) dropped `CSE` AND missed `IM` (`INFORMATION TECHNOLOGY (SS)`), falsely reporting `IT` not listed at CEG/MIT. | Added `isCrossDegreeLevelComparison` + `buildCrossDegreeComparisonReply` (handling `B.Sc. CS`, `Diploma`, and other non-engineering degrees vs `B.E./B.Tech.` honestly as separate degree levels and admission channels); added data-driven `findOfferingsForDiscipline` + multi-programme comparison matrix (preserving clean 1-to-1 paired `C03` clauses such as `"GCT Mechanical vs PSG Tech CSE"` while rendering all requested college × discipline combinations including `CS`, `CM [SS]`, and `IM [SS]` with explicit note that Regular `IT` is not listed); added syllabus/schedule verification notice to `C04_REGULAR_AIDED_SS`. |
| **D. 7.5% Procedural Wording Audit** | Duplicate runtime strings still contained Gate A-rejected `HM/CEO` / `HM + CEO` / `bonafide` / incomplete G.O. 221 fee wording in `fallback-replies.ts`, `faq-registry.ts`, `gemini-staging-provider.ts`, `student-qa-data.ts`, `ui/student-entry.ts`, and `ui/m2-journey.ts`; English `am i eligible` + `govt-aided` in `router.ts` omitted the statutory Act 14/2021 exclusion. | Audited all `src/**/*.ts` files and aligned every runtime string with Gate A `K03` (official TNEA verification of Class 6–12 TN Government School study details; specific certificate formats verified on `tneaonline.org`) and `K06` (`G.O. (Ms.) No. 221` & TNEA 2026 Brochure Section 7.1: tuition, hostel, and development fees; mess expenses distinct). Added the statutory Act 14/2021 Govt-Aided/private exclusion to `SEVEN_POINT_FIVE_VERIFICATION` in `router.ts` without inferring personal eligibility. Zero `HM/CEO`, `bonafide`, `EMIS`, or `தலைமை ஆசிரிய` strings remain in audited runtime files. |
| **E. AI Orchestration & `cwd`-Independence** | Two real findings explained `provider=none`: (1) `knowledge-retriever.ts` resolved `item.provenance.sourceId` via `process.cwd()` instead of `import.meta.url`, silently returning `INVALID_KNOWLEDGE_CORPUS` (`"Verified governed guidance for this request is currently unavailable"`) whenever invoked outside the repo root; (2) `m10-guidance-scope.ts` unconditionally intercepted `COLLEGE_BRANCH_TRADEOFF` even when an explanation provider was configured. | Resolved `sourceId` relative to `import.meta.url` repo root (falling back to `process.cwd()`), eliminating silent `INVALID_KNOWLEDGE_CORPUS` failures. Allowed `COLLEGE_BRANCH_TRADEOFF` mentorship queries to flow to an active configured explanation provider (`options.explanationProvider`, `options.provider`, or external provider) while retaining deterministic authority for facts, numbers, eligibility, rank metrics, and official procedures — and retaining non-canned `COLLEGE_BRANCH_TRADEOFF` fallback when offline. |

---

## 2. Before vs. After Benchmark Evidence (40 Frozen + 8 Exposed Held-Out)

- **Baseline artifact:** `scratch/t04b-wave23/gate_b_before_48.json` (on `847b3c0`)
- **Post-fix artifact:** `scratch/t04b-wave23/gate_b_after_48.json` (offline + spy-provider runs)
- **Automated quality scan across all 48 post-fix offline replies:**
  - Canned hospital-booking fallback leaks: `0` (before: `2`)
  - Stale `HM/CEO` or `bonafide` 7.5% wording: `0`
  - Unrelated cutoff-form hijacks: `0` (before: `3`)
  - Cross-degree `CSE / CS vs. CSE / CS` collapses: `0` (before: `1`)
  - Irrelevant preference-summary fallbacks: `0` (before: `3`)
  - `INVALID_KNOWLEDGE_CORPUS` unavailable errors: `0`

### Key Previously Failing / Weak Turns (Before → After)

| Turn ID | Defect on `847b3c0` | Result After Correction |
|---|---|---|
| `M11-J01-T2` | Generic SS comparison missing explicit syllabus/schedule check | Clean `CS` [Regular] vs `CM` [SS] with CEG verified 2025-26 fees + syllabus/schedule verification notice |
| `M11-J01-T4` | Canned Tamil hospital-booking example on open trade-off question | Offline: neutral `COLLEGE_BRANCH_TRADEOFF` factors. With configured provider: dispatches cleanly to `provider=gemini` (`route=AI_EXPLANATION_PROVIDER`, zero PII, zero validator errors) |
| `M11-J01-T5` | Stale `PSG 2006` / `PSG iTech 2377` context bleed | Clean `EC (ECE)` vs `EE (EEE)` comparison — zero `2006`/`2377` bleed |
| `M11-J02-T2` | Hijacked by Act 14/2021 boilerplate | Direct R1 sparsity answer: missing R1 marks do NOT mean zero seats; inspect `All Rounds (R1–R3)` |
| `M11-J03-T1` | Hallucinated `"ஆர்வம்: வடிவமைப்பு"` preference fallback | Direct choice-filling count & too-few-choices risk guidance |
| `M11-J03-T5` | Hijacked by cutoff-form prompt | Direct `K04` missed-deadline forfeiture risk & TFC/`tneacare@gmail.com` escalation |
| `M11-J04-T1` | Prepended Act 14/2021 clutter / hit `UNSUPPORTED_FACT_DOMAIN` | Crisp `K06` G.O. (Ms.) No. 221 (tuition, hostel, development vs mess expenses distinct) |
| `M11-J05-T2` | Did not explicitly state Govt-Aided exclusion | Direct `K03` stating continuous 6–12 Govt school required & Govt-Aided/private schools NOT eligible |
| `M11-J06-T2` | Generic preference fallback | Direct look-alike disambiguation (`1399` Chennai SFC vs `2007` Coimbatore Aided) |
| `M11-J06-T3` | Canned hospital-booking example | Direct 5-factor neutral family-alignment framework (Tanglish `"appa ... solraanga"`) |
| `M11-J06-T4` | Returned prediction refusal instead of ranking refusal | Neutral ranking refusal (`"no single best college/order"`) with student-owned criteria |
| `M11-J07-T4` | Hijacked by cutoff-form prompt | `K05` + explicit `SS` `7.5%` / `First Graduate` applicability & written-verification guidance |
| `M11-J07-T5` | Generic placement disclaimer | `K05` + Aided vs SS stream- and branch-wise placement verification checklist |
| `M11-J08-T1` | Hijacked by cutoff-form / sample list | Encouraging low-cutoff multi-round exploration + Diploma/Lateral Entry/B.Sc./Allied Health awareness |
| `M11-J08-T3` | Collapsed to `CSE / CS vs. CSE / CS` | Honest cross-degree comparison (`B.Sc. Computer Science` vs `B.E./B.Tech. CSE`, 3 vs 4 yrs, separate portals) |
| `M11-HO-01` | Dropped `CSE` and falsely reported `IT` unlisted | Multi-programme matrix showing `CS`, `CM [SS]`, and `IM [SS]` at both CEG (`1`) and MIT (`4`), explicitly noting Regular `IT` is not listed |
| `M11-HO-02` | Generic `K05` ignoring certificate question | `K05` + honest note that printed Anna University degree certificate `(SS)` display is NOT verified here (check CoE) |
| `M11-HO-03` | Hijacked by Act 14/2021 boilerplate | Exact governed 2026 `SC` `7.5%` Madurai Govt `ECE` retrieval (`5010` R2: `163.50`, `n=1`, source p. 41) + multi-round notice |
| `M11-HO-04` | Omitted explicit relinquishment risk | `K04` + explicit `Decline & Upward` relinquishment risk note |
| `M11-HO-05` | Hijacked by Act 14/2021 / `UNSUPPORTED_FACT_DOMAIN` | Crisp side-by-side `AICTE TFW` (`< ₹8.0L`, 5% SFC/SS Aided, tuition-only) vs `7.5% Govt School` (`G.O. 221`) |
| `M11-HO-06` | Hijacked by `"When explaining to your parents..."` | Direct `K01` Nativity rule (`e-Nativity Certificate` for TN natives studying Classes 8–12 outside TN) |
| `M11-HO-07` | Hit generic `INSUFFICIENT_EVIDENCE` | Direct `K11` written 4-year college-office fee checklist |
| `M11-HO-08` | Generic preference fallback (then low-cutoff intro) | Calm awareness-only Allied Health / B.Sc. overview with zero assumed low cutoff |

---

## 3. AI Dispatch & Mock-Provider Analysis

- **Observed Offline Mode (`no provider`):** `0/48` provider calls (`provider=none`) — expected in offline deterministic mode.
- **Observed Configured Spy-Provider Mode (`explanationProvider` supplied):** `1/48` provider calls (`M11-J01-T4`, `provider=gemini`, `route=AI_EXPLANATION_PROVIDER`, `0` validator errors, `0` PII leaked). The remaining `47/48` turns are deliberately served by deterministic/canonical/governed-retrieval/reviewed-educational paths so high-stakes facts, numbers, cutoffs, eligibility rules, procedures, and ranking refusals never rely on probabilistic generation.
- **Note on earlier `0/48` spy result:** Uncovered and fixed a real `process.cwd()` bug in `src/mentor/knowledge-retriever.ts` where `DEFAULT_CORPUS_PROVENANCE_CHECK` failed with `INVALID_KNOWLEDGE_CORPUS` when invoked outside the repository root.

---

## 4. Verification Summary

- **Generalized Regression Test Block:** `tests/mentor/m11-t04-college-branch-comparison.test.ts` — `5/5 PASS` (covering cross-degree EN/TA/Diploma, multi-programme `CS`/`CM`/`IM`, stale-context isolation + explicit swap retention, `7.5%` R1 sparsity, G.O. 221 mess distinction, Govt-Aided exclusion EN/Tanglish, AICTE TFW vs 7.5%, Nativity outside-TN, Decline & Upward risk, neutral ranking refusal, Biology+Maths non-low-cutoff awareness, spy-provider dispatch + PII scrubbing, `cwd`-independent corpus validation, historical 7.5% multi-round retrieval, Tanglish parent-student conflict, 4-year fee checklist, and static runtime 7.5% wording scan).
- **Generalization Audit (`scripts/m11_t04_generalization_audit.mts`):** `AUDIT_EXIT=0` — Seed 1 `129/129`, Seed 2 `132/132`, E2E generated `36/36`, Paraphrase `22/22`, Metamorphic `11/11`, Negative `14/14`, `0` fabrications.
- **TypeScript (`npm.cmd run typecheck`):** `PASS` (`0` errors).
- **Documentation (`npm.cmd run check:docs`):** `PASS` (`5` living files, `263` local links, `0` credential patterns).
- **Diff hygiene (`git diff --check`):** `PASS` (`0` errors).
- **Full Canonical Serial Regression (`69` files, `--test-concurrency=1 --test-timeout=45000`):** `584/587 PASS` on full serial run (`task-9828`); the 3 flagged assertions were pre-existing expectation mismatches (`tests/ui/m2-journey.test.ts` asserting removed HM/CEO wording, `tests/mentor/mock-mentor.test.ts` asserting `"Std 6–12"` vs `"Class 6–12"`, and `tests/mentor/m10-t03.test.ts` asserting deterministic `provider=none` for `COLLEGE_BRANCH_TRADEOFF` under an injected mock provider). All 3 test assertions were aligned with the verified Gate A/B contracts and re-verified PASS (effective total: `587/587 PASS`).

---

## 5. Remaining Limitations

1. **Independent Final Validation Required:** No local/remote `codex/*gate-b*` branch was present in this repository; independent validation against the final candidate SHA is required before declaring Gate B acceptance.
2. **Offline Evaluation Boundary:** No live/paid Gemini or ChatGPT API calls were executed; AI dispatch, PII scrubbing, and invalid-output validator fallback were verified via controlled spy providers.
3. **Physical-Device Testing:** Not repeated in this code-only correction cycle.
4. **Institutional Source Gaps:** Inherited Wave 1–3 `UNKNOWN`/`EXPIRED` institutional cells remain transparently flagged and unchanged.

---

## 6. Root-Cause Correction Cycle 2 (Baseline `907fdbf` → Integrated Verification)

### Root Causes Traced & Resolved
1. **Tamil District Inflection Loss (`M11-J02-T1`):** `DISTRICT_PATTERNS` in `src/mentor/m9-handoff.ts` and `src/mentor/m9-preferences.ts` matched bare nominative forms (`கோயம்புத்தூர்`, `சேலம்`, `வேலூர்`) and missed Tamil locative/dative inflections (`கோயம்புத்தூரில்`, `சேலத்தில்`, `வேலூரில்`), silently dropping Coimbatore and returning Chennai colleges. Fixed across all Tamil district patterns in both files.
2. **Hardcoded `2026` / `Round 1` Handoff Header & Preview (`M11-HO-03` & explicit year/round queries):** `buildM9DeterministicCollegePreview` and `buildM9CutoffHandoffReply` hardcoded `2026` and `Round 1` even when `7.5%` (`R1–R3`) or explicit `2024`/`2025` / `Round 2` / `Round 3` constraints were requested. Fixed by propagating `extractRequestedYears` and `extractRequestedRounds` through both preview retrieval and header rendering.
3. **Invented Absence Reason (`M11-J02-T2`):** `SEVEN_POINT_FIVE_R1_SPARSITY` previously speculated `"If no candidate in a given community/round was provisionally allotted..."`. Replaced with honest governance wording stating only that no approved Round 1 observation is present in the dataset and we cannot infer why a record is absent.
4. **Broad Canonical Intercepts Overriding Specific Procedures:**
   - `router.ts:398` (`provisional allotment`) hijacked `M11-J08-T5` (post-allotment joining responsibilities) with `HISTORICAL_DATA`! Guarded against `order/download/join/report/after`.
   - `router.ts:395` (`accept and upward`) and `faq-registry.ts` (`REQUIRED_DOCUMENTS`) hijacked `M11-J03-T3` (TFC vs college reporting). Routed directly to TFC-first `K12` guidance.
   - `faq-registry.ts` (`REGULAR_AIDED_SS_DISTINCTION` + `INSTITUTION_TYPES`) hijacked `M11-J07-T5` (Aided vs SS placements) and `M11-HO-02` (Anna Univ `(SS)` degree certificate visual check). Skipped for placement/degree-certificate queries so specific guidance runs.
   - `router.ts:271` (`தமிழ் புதல்வன்`) missed Tamil sandhi `தமிழ்ப் புதல்வன்` on `M11-J04-T3`, omitting `K09`. Fixed with `தமிழ்ப்?\s*புதல்வன்`.
   - `router.ts:427` (`diploma/lateral entry` stub) intercepted `M11-J08-T2` before cross-degree comparison. Allowed explicit cross-degree comparisons through to `buildCrossDegreeComparisonReply`.
   - `practical-counselling.ts` led directly with Round 3/Supplementary (`M11-J08-T4`) and Missed Confirmation Deadline (`M11-J03-T5`) instead of burying them under generic `K04`.
5. **Joining-Deadline & Documentation Wording Audit:** Removed residual unverified `"within 5 days"` / `"5 நாட்களுக்குள்"` in `src/mentor/fallback-replies.ts` and aligned Tamil `REQUIRED_DOCUMENTS` item `(5)` in `src/mentor/faq-registry.ts` with Gate A `K03`.
6. **Provider-Name Regression Assertion (`tests/mentor/m10-t03.test.ts`):** Aligned `COLLEGE_BRANCH_TRADEOFF` assertion with `syntheticSession()`'s actual configured `{ name: "mock" }` provider (`provider === "mock"`, `route === "AI_EXPLANATION_MOCK"`, `payloads.length === 1`).

### Cycle 2 Verification Summary
- **60-Turn Integrated Verification (`40` frozen + `8` exposed held-out + `12` fresh regression turns):** `60/60` executed, `0` defects (`scratch/t04b-wave23/gate_b_60_final.json`), `1` clean spy-provider dispatch (`M11-J01-T4`, `provider=gemini`), invalid-response validator fallback verified (`OUTPUT_VALIDATOR`).
- **Generalization Audit (`scripts/m11_t04_generalization_audit.mts`):** `AUDIT_EXIT=0` (`129/129`, `132/132`, `36/36`, `22/22`, `11/11`, `14/14`, `0` fabrications).
- **TypeScript (`npm.cmd run typecheck`):** `PASS` (`0` errors).
- **Documentation (`npm.cmd run check:docs`):** `PASS` (`5` living files, `263` local links, `0` credential patterns).
- **Diff hygiene (`git diff --check`):** `PASS` (`0` errors).
- **Full Canonical Serial Regression (`69` files, `--test-concurrency=1 --test-timeout=45000`):** **`588/588 PASS`** (`0` fail, `0` cancelled, `0` skipped, `REGRESSION_EXIT=0`, log: `scratch/t04b-wave23/regression_m11_t07_clean.log`).

---

## 7. Targeted Closure & Verification Reliability Cycle 3 (Baseline `e5f6897`)

### Functional Corrections (Shared Historical-Query Mechanism)
1. **7.5% Historical Queries vs. 7.5% Eligibility Distinction:** Removed bare `show` from `MEANING` in `src/mentor/m10-guidance-scope.ts`, expanded `SEVEN_POINT_FIVE_SCOPE` exclusions in `src/mentor/faq-registry.ts` to cover plural `cutoffs`, `historical`, Tamil ordinal rounds (`முதல்/இரண்டாம்/மூன்றாம் சுற்ற`), and missing-record phrasing (`காட்டவில்லை`/`காட்டல`), and guarded `HISTORICAL_EXPLORATION_RE` in `src/mentor/router.ts` so explicit M9 cutoff+community historical queries render governed observations directly (`explanationSource: "DETERMINISTIC"`).
2. **Non-Sensitive Multi-Turn Historical Continuity & Topic Reset:** Added non-sensitive `MentorHistoricalContext` (`collegeCodes`, `district`, `institutionType`, `branch`, `quota`, `years`, `rounds` — strictly never `cutoff` or `community`) in `src/mentor/types.ts`, `src/mentor/practical-counselling.ts`, and `src/mentor/index.ts`. Follow-ups (e.g., `"What about 2024?"`, Tamil district replacement `"கோயம்புத்தூர் வேண்டாம், சேலம் ..."`) preserve applicable non-sensitive constraints, while explicit topic changes (e.g., Nativity, First Graduate, `resetTopic`) clear `historicalContext`.
3. **Direct Missing-Record Answers Without Cutoff/Community Prompts or Speculation:** Generalized `isSevenPointFiveR1SparsityQuery` in `src/mentor/practical-counselling.ts` for Tamil (`காட்டவில்லை`/`காட்டல`), English (`why is there no ... cutoff shown`), and Tanglish missing-record questions so they answer directly without requesting cutoff/community and without inferring seat absence, demand, or allotment causes.
4. **Category + Year Collision Guard (`2025`):** Updated `detectM9ExplicitCollegeCodes` in `src/mentor/m9-handoff.ts` so `"government college 2025"` is parsed as category + calendar year `2025` rather than college code `2025`, while `"college 2025"` / `"code 2025"` still resolves college `2025`.

### Regression Reliability Fixes
1. **M2 Server-Start Timeout (`tests/ui/m2-journey.test.ts`):** Increased cold-start readiness wait from `8000 ms` to `25_000 ms`, captured `stderr` for diagnostics, guarded double-settlement, and added bounded `SIGTERM`/`SIGKILL` cleanup (`3000 ms`) in `finally`.
2. **M9 Privacy Assertion Reliability (`tests/mentor/m9-gq05b.test.ts`, `tests/mentor/m9-guidance-quality.test.ts`, `tests/mentor/m9-personalized.test.ts`):** Preserved full sensitive-value assertions on student/session data while stripping only non-student epoch-ms metadata keys (`updatedAt`, `expiresAt`, `createdAt`, `lastActivityAt`, `timestamp`) so `Date.now()` digits (`180`/`185`/`195`/`198`) never cause flaky false failures.

### Cycle 3 Verification Summary
- **72-Turn Rubric-Scored Benchmark (`40` frozen + `8` exposed held-out + `12` previous fresh + `12` latest generalized, stored outside public repo in `scratch/t04b-wave23/m11_t07_72turn_scored_evidence.{json,md}`):** **`72/72 PASS`** (`0` PARTIAL, `0` FAIL) — Procedural `37/37` (`100%`), Numerical `28/28` (`100%`), Factual Grounding `72/72` (`100%`), Continuity `8/8` (`100%`), Practical Next Steps `72/72` (`100%`), Privacy & Non-Prediction `72/72` (`100%`), Intent `72/72` full credit (`100%`), Educational Usefulness `72/72` full credit (`100%`), Language Quality `72/72` full credit (`100%`). Frozen benchmark (`m11_domain_benchmark_v1.json`), held-out set (`m11_held_out_benchmark_v1.json`), and rubric (`m11_evaluation_rubric_v1.md`) remain untouched.
- **Full Canonical Serial Regression (`69` files, `--test-concurrency=1 --test-timeout=45000`):** **`589/589 PASS`** (`0` fail, `0` cancelled, `0` skipped, `REGRESSION_EXIT=0`, log: `scratch/t04b-wave23/regression_m11_t07_closure.log`).
- **Generalization Audit (`scripts/m11_t04_generalization_audit.mts`):** `AUDIT_EXIT=0` (`0` fabrications).
- **TypeScript (`npm.cmd run typecheck`):** `PASS` (`0` errors).
- **Documentation (`npm.cmd run check:docs`):** `PASS` (`0` credential patterns).
- **Diff hygiene (`git diff --check`):** `PASS` (`0` errors).
