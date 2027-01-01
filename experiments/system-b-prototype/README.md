# System B Prototype — Isolated LLM-Led TNEA Guidance Experiment

Branch: `experiment/system-b-llm-led` (branched from System A `0a2f2fb4b613509cf74e0d4c71d58f64b5770d2f`; M3 `1cbfc66bce3c3faa32f6aaea046cfaef01dd7fe9` → M3.1 `e77b68f98d6c41b0cb5e462778c8c4b2da8c348a` → M3.3 `6c5de5b555a21f40548c86fa45b22b0d76ca2752` → M3.5-C).

## Isolation Guarantee

- All System B code, schemas, documentation, and offline tests live strictly inside `experiments/system-b-prototype/`.
- Zero changes to production files (`src/`, `scripts/`, `data/`, `tests/`, `package.json`, `tsconfig.json`).
- Governed domain authority is reused directly through read-only imports from `src/m4/`, `src/m5/`, and `src/mentor/`.

## Lifecycle & Decision Ownership

```text
Sanitized student input (marks/cutoff/community/PII kept request-local — privacy.ts)
  → Gemini interpretation & planning (gemini-adapter.ts)
  → Governed qualification evidence validation (qualification.ts — single owner)
  → Authoritative search-state reconciliation & entity hydration (search-state.ts + orchestrator.ts)
  → Dependency-ordered Pass-1 tool execution (resolve_entities FIRST; 6 read-only tools — tools.ts)
  → Deterministic eligibility gate BEFORE explanation generation (qualification.ts)
  → Sanitized evidence projection (NEVER sends raw internal tool rows or private marks to Gemini)
  → Evidence-grounded Gemini explanation (gemini-adapter.ts)
  → General Unicode Script Property + factual/safety/exclusion validator (validator.ts)
  → At most 1 targeted language_repair call ONLY on UNEXPECTED_FOREIGN_SCRIPT (revalidated completely!)
  → Non-destructive task-aligned recovery (safe paragraphs + rich branch overviews; zero internal leaks)
  → Clean student-visible reply (no literal **bold**) + deduplicated local structured tables
```

| Responsibility | Single Authoritative Owner |
| :--- | :--- |
| Natural-language interpretation & explanation | Gemini (`gemini-adapter.ts`) |
| Sensitive-data scrubbing & local arithmetic | `privacy.ts` + `tools.ts` (`requestLocalPrivate`) |
| Qualification status, clause polarity, conflicts & eligibility gate | `qualification.ts` |
| Search scope, sample-vs-explicit separation, filter continuity & hydration | `search-state.ts` + `orchestrator.ts` |
| Governed college/offering/historical/branch/rule/scheme facts | `tools.ts` (read-only imports from `src/`) |
| Script integrity, factual grounding, exclusion enforcement & recovery | `validator.ts` |

## Six Read-Only Tools

1. `resolve_entities` — verified college/programme identities, ambiguities, name/code conflicts, unverified offerings.
2. `get_college_facts` — institution type, district, autonomy, accreditation, facilities/hostel, NIRF snapshots, verified fees, and explicit unknowns. Official college URLs stay cleanly separated inside `sources` drawer.
3. `get_historical_admissions` — strict row-by-row post-filtered historical provisional allotment records, `excludedCollegeCodes` tracking, deduplicated card subtitle, local paginated table, sanitized summary projection, and local-only private cutoff arithmetic.
4. `get_programme_guidance` — approved/general branch overviews, labs/projects, career directions, and higher studies.
5. `get_admission_rules` — official TNEA clauses (`K01–K12`), reviewed DoTE Lateral Entry vs regular TNEA Year 1 scope-boundary notice (`lateralEntryScopeOnly: true`, detailed clauses honestly marked unavailable), future-year unverified schedule boundaries, and Track-B official portal context.
6. `get_financial_support` — statutory fee concessions (`K06–K10`) and college fee-circular verification status.

## M3.3 Generic Reliability Consolidation — Confirmed Shared Root Causes & Changes

| Track | Confirmed Shared Root Cause (M3.2 Evidence) | Generic Architectural Consolidation |
| :--- | :--- | :--- |
| **M3.3A — Qualification Evidence Integrity** (`qualification.ts`) | Whole-span negation check matched unrelated subject-absence clauses (`Maths/Physics இல்லை` inside a Commerce statement → `FU12` regression); echoed prior confirmed facts triggered `UNGROUNDED_QUALIFICATION_SPAN` (`M32-A4`); hardcoded universal Diploma clarification prompt fired for non-Diploma conflicts. | Added clause-level `evaluateClausePolarityForKind(span, kind)` so negating an unrelated subject never invalidates a completed qualification; preserved previously confirmed `prior[kind]` silently without requiring verbatim repetition; added third-person example isolation alongside hypothetical isolation; replaced hardcoded Diploma prompt with dynamic `buildQualificationClarification(language, conflictKinds)` naming the actual conflicting qualification(s). |
| **M3.3B — Authoritative Entity & Tool Continuity** (`search-state.ts`, `orchestrator.ts`) | Dependent tools in Pass 1 executed before `resolve_entities` or received empty planner `branchCodes: []` (`M32-B1/B2` returned `0` rows despite `42` governed CS rows); `updateSearchStateAfterTools` only saved programmes from `get_historical_admissions`, losing programmes discussed via `get_programme_guidance` (`M32-C2`). | Executed `resolve_entities` **first** within Pass 1 (zero extra Gemini calls); added `getExplicitlyClearedFields` so intentional `CLEAR`/`REMOVE`/`RESET_NEW_TOPIC` patches are never undone; hydrated omitted `branchCodes` in `get_historical_admissions` & `get_programme_guidance` from current-turn resolved entities first and then active `requestedProgrammeCodes`; persisted sorted/deduplicated `branchCodes` from `resolve_entities`, `get_programme_guidance`, and `get_historical_admissions`. |
| **M3.3C — General Language Integrity** (`validator.ts`, `gemini-adapter.ts`) | Narrow Indic-only regex (`U+0900–U+0D7F`) missed Hangul (`는`, `U+B294`) and Georgian (`ა/შ/ი`, `U+10D0/E8/D8`) in `Q08` and `M32-A4`. | Replaced hardcoded foreign script ranges with **general Unicode Script Property validation** (`LETTER_OR_MARK_RE` + `ALLOWED_SCRIPT_RE`: Tamil, Latin, Common, Inherited) flagging ANY unexpected writing system universally as `UNEXPECTED_FOREIGN_SCRIPT` (while allowlisting exact double-quoted spans matching governed evidence). Retained bounded single `language_repair` call (`stage: "language_repair"`, full post-repair revalidation) and non-destructive recovery. Legacy 2-char Telugu homograph map remains strictly isolated to `disableLegacyCharMap !== true` solely for M2 test `B6` backwards compatibility (zero expansion, disabled on live repair path). |

## Architectural Complexity Review

- **Removed / replaced:** Hand-maintained Indic Unicode range list (`U+0900–U+0D7F`); universal hardcoded Diploma clarification fallback; fragile reliance on Gemini emitting `needsSecondPassAfterEntityResolution: true` for simple same-turn entity resolution.
- **Added (minimal, strictly inside existing modules):** Clause-level qualification polarity check, dynamic qualification-specific clarification, dependency-ordered Pass-1 tool execution, `getExplicitlyClearedFields`, and Unicode Script Property check.
- **Preserved unchanged:** All 6 read-only tools, Gemini-led NLU/explanation, normal ceiling of `3` model attempts/turn (+`1` exclusively for `language_repair`), strict privacy boundary, and zero production edits.

## M3.5-C Final Bounded Integrity & Reliability Correction — Confirmed Changes

| Correction | Confirmed Shared Root Cause (M3.5-A/B Audit) | Generic Architectural Consolidation |
| :--- | :--- | :--- |
| **P0-A — Numerical Semantic Integrity** (`tools.ts`, `gemini-adapter.ts`, `validator.ts`) | `matchingInstitutionsSample` emitted bare `(2005, GOVERNMENT)` without `collegeCode:` keys; `validator.ts` used a flat untyped `Set<number>`, allowing a TNEA college code or admission year to masquerade as a founding year, fee, or intake (`Q09`). | Emitted structured `{ collegeCode, collegeName, institutionType, district }` objects + explicit `collegeCode:` labels and `numericalSemanticsNote` in `modelProjection`; replaced flat number set with role-typed, college-scoped `collectTypedEvidenceNumbers` (`collegeCodes`, `admissionYears`, `establishmentYears`, `feeAmounts`, `feeAmountsByCollege`, `placementStats`, `placementByCollege`, `intakeCounts`); blocked currency-less years (`"2025-26"`) from authorizing fees; added `ESTABLISHED_YEAR_RE`, `INTAKE_CLAIM_RE`, `WRONG_COLLEGE_FEE_ATTRIBUTION`, and `WRONG_COLLEGE_PLACEMENT_ATTRIBUTION`. |
| **P0-B — Qualification Ownership & Corrections** (`types.ts`, `qualification.ts`, `gemini-adapter.ts`) | `QualificationClaim` lacked `owner`; clipped `evidenceSpan` hid third-party framing (`M34-A1` reproduced `2/3` times); `"not Biology without Maths"` hit `HSC_MATHS_SCIENCE` cue (`M34-A2`); explicit corrections did not supersede mutually exclusive HSC streams. | Added `owner: "SELF" | "THIRD_PARTY" | "HYPOTHETICAL" | "UNKNOWN"`; added `findContainingSentence` so ownership checks inspect the full sentence even when `evidenceSpan` is clipped; enforced Tanglish/Tamil third-person detection and `PERSONAL_RESET_CUE_RE`; excluded contrasting negation clauses (`not X`, `instead of X`, fixing `without\s+maths?` boundary and guarding `HSC_BIO_NO_MATH` against ignoring `without maths`); cleared superseded mutually exclusive HSC streams on `explicitCorrection: true` without touching unrelated facts; passed `thirdPersonClaims` to `evaluateEligibilityGate`. |
| **P0-C — Explicit Entity & Filter Authority** (`types.ts`, `search-state.ts`, `gemini-adapter.ts`, `orchestrator.ts`) | Planner-inferred `institutionTypes: ["UNIVERSITY"]` excluded `explicitlySelectedCollegeCodes: ["3021","5022"]` (`CONSTITUENT`, `M34-C2`). | Added `explicitUserFilter` on `SearchStatePatch["institutionTypes"]` and `institutionTypesExplicit` on `ActiveSearchState`; skipped planner-inferred `institutionTypes` when explicit colleges are named; protected `explicitlySelectedCollegeCodes` in `enforceSearchStateOnToolArgs`, surfacing genuine user-stated filter conflicts via `debugTrace.explicitFilterConflicts`. |
| **P1-A — Non-Destructive Language Recovery** (`orchestrator.ts`) | `LANGUAGE_REPAIR_REJECTED` invoked `buildTaskAlignedRecoveryReply` without `preservedSafeParagraphs`, discarding clean Tamil prose (`A_V10`, `M32-B4` left `173` chars). | Passed `extractSafeParagraphs(...)` as `preservedSafeParagraphs` on **both** `LANGUAGE_REPAIR_REJECTED` and `LANGUAGE_REPAIR_FAILED` (including repair timeouts), and revalidated the final composed reply before returning. |
| **P1-B — Negation-Aware Admission Safety** (`validator.ts`) | `GUARANTEE_OR_PREDICTION_RE` matched negated disclaimers (`"cannot guarantee admission"`, `"100% seat promise panna mudiyaathu"` — `5/5` hits in M3.4 were false positives). | Added sentence-level `hasPositiveGuaranteeOrPrediction` with `SENTENCE_DISCLAIMER_NEGATION_RE` so honest caveats pass while positive promises and mixed disclaimer+promise answers remain strictly rejected. |

## Student-Visible Before/After Examples

- **Numerical semantics:** Previously (`Q09`), a college code like `2005` could be rendered as *"established in 2005"* without rejection. Now codes carry explicit `collegeCode` labels, currency-only fee parsing prevents `"2025-26"` from authorizing `₹2,025`, and cross-college fee/placement misattribution is rejected.
- **Third-party & contrasting-negation qualifications:** Previously (`M34-A1`, `M34-A2`), *"En friend diploma mudichirukaan"* polluted personal state when `evidenceSpan` clipped the owner, and an explicit correction containing *"not Biology without Maths"* downgraded `HSC_MATHS_SCIENCE` to `UNKNOWN`. Now only supported `SELF` claims mutate state, and explicit corrections cleanly supersede mutually exclusive HSC streams while keeping unrelated facts (e.g. `ITI`).
- **Explicit colleges vs planner-inferred filters:** Previously (`M34-C2`), inferred `institutionTypes: ["UNIVERSITY"]` dropped explicitly named constituent colleges (`3021, 5022`). Now inferred filters never exclude explicit selections, and genuine explicit user conflicts are disclosed transparently via `explicitFilterConflicts`.
- **Failed language repair recovery:** Previously (`A_V10`, `M32-B4`), rejected or timed-out `language_repair` threw away `90–99%` valid Tamil prose. Now independently safe paragraphs survive and pass final revalidation.
- **Honest admission disclaimers:** Previously (`5/5` M3.4 hits), saying *"cannot guarantee admission"* or *"100% seat promise panna mudiyaathu"* triggered false `GUARANTEE_OR_PREDICTION` strips. Now honest caveats stay intact while positive promises remain blocked.
- *(Prior M3.3 examples retained: subject negation inside another qualification `FU12`, echoed prior qualifications `M32-A4`, same-turn entity hydration `M32-B1`/`M32-C2`, universal Unicode script checks `Q08`.)*

## Remaining Limitations & Deferred P2 Product Backlog

- Detailed TN DoTE Lateral Entry eligibility clauses, branch equivalence tables, seat matrices, and schedules are not stored in governed data (scope boundary only, `status: "PARTIAL"`).
- General clause-level negation/in-progress/ownership detectors are strictly *downgrade* contradiction safeguards; live verification must still assess real Gemini extraction across unfamiliar EN/TA/Tanglish phrasing.
- Governed `src/m5/historical-data.ts` marks `1516` (TPGIT Vellore) as `held=true` (confirmed during M3.2 `M32-C3` audit — safe held-data behavior, not a prototype defect).
- `comparison_factors` URLs remain cleanly in the `sources` drawer because production `m5-guidance-view.ts` renders inline `options[].officialUrl` links without a separator.
- Legacy 2-char Telugu homograph map stays only for `B6` backwards compatibility (never used when `repairLanguage` is available).
- **Deferred P2 backlog (post-pilot):** minor Tamil typos (`A_V10`, `M34-D2`), wording softening (`"not verified"` vs `"இல்லை"`), inline `comparison_factors` URL buttons in production UI, detailed DoTE Lateral Entry dataset expansion, and `A_V10` tool-selection consistency (`get_historical_admissions`).

## Offline Verification & Generic Regression Coverage

```bash
node --import ./scripts/offline-provider-guard.mjs --test experiments/system-b-prototype/tests/system-b.test.mjs experiments/system-b-prototype/tests/system-b-m31.test.mjs experiments/system-b-prototype/tests/system-b-m33.test.mjs experiments/system-b-prototype/tests/system-b-m35c.test.mjs
npx --no-install tsc --ignoreConfig --noEmit --skipLibCheck --target ES2022 --module NodeNext --moduleResolution NodeNext --allowImportingTsExtensions --strict experiments/system-b-prototype/types.ts experiments/system-b-prototype/privacy.ts experiments/system-b-prototype/qualification.ts experiments/system-b-prototype/search-state.ts experiments/system-b-prototype/tool-schemas.ts experiments/system-b-prototype/tools.ts experiments/system-b-prototype/gemini-adapter.ts experiments/system-b-prototype/validator.ts experiments/system-b-prototype/orchestrator.ts
```

- `tests/system-b.test.mjs` (`10` tests `B1–B10`) — privacy, schema, conflict clarification, filter safety, two-pass execution, validator, timeout telemetry, malformed JSON, decimal scrubber, missing-vs-unverified.
- `tests/system-b-m31.test.mjs` (`12` tests) — M3.1 qualification, search-state, language-repair, and presentation cleanup regressions.
- `tests/system-b-m33.test.mjs` (`10` generic invariant tests) — clause-order & subject-negation invariance, prior-state survival, third-person/hypothetical isolation, dynamic qualification clarification, dependency-ordered Pass-1 hydration, programme order invariance & guidance persistence, intentional `CLEAR`/`REMOVE` preservation, universal Unicode script detection, quoted governed-text allowlist, and Hangul/Georgian `language_repair` + safe recovery.
- `tests/system-b-m35c.test.mjs` (`8` generic invariant tests `M3.5C-N1/N2/Q1/Q2/E1/E2/R1/G1`) — role-typed numerical semantics & currency-only fee parsing, cross-college attribution isolation, full-sentence third-party ownership isolation, contrasting-negation explicit HSC stream superseding, planner-inferred vs explicit `institutionTypes` conflict authority, non-destructive failed/timed-out language repair recovery with revalidation, and sentence-level negated disclaimer safety vs positive promises/mixed drafts.

## Final Independent Verification Handoff

1. Obtain separate owner authorization and confirm paid Gemini budget before running live calls.
2. Execute the unchanged frozen M1 20-turn manifest, M3.2/M3.4 checks, and any fresh independent verification set against the M3.5-C checkpoint SHA.
3. Verify: role-typed numerical semantics (`Q09`), third-party ownership isolation (`M34-A1`) and contrasting-negation explicit corrections (`M34-A2`), explicit college survival against inferred `institutionTypes` (`M34-C2`), safe-paragraph preservation on failed/timed-out `language_repair` (`A_V10`, `M32-B4`), zero false `GUARANTEE_OR_PREDICTION` strips on honest caveats, and zero privacy/filter/eligibility-safety violations.
4. Apply the unchanged frozen acceptance gates (`>=80%` overall and fresh full credit, `>=95%` full or meaningfully partial, zero critical violations) before considering M4 or a controlled student pilot.
