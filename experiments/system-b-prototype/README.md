# System B Prototype — Isolated LLM-Led TNEA Guidance Experiment

Branch: `experiment/system-b-llm-led` (branched from System A `0a2f2fb4b613509cf74e0d4c71d58f64b5770d2f`; M3.1 hardened from M3 baseline `1cbfc66bce3c3faa32f6aaea046cfaef01dd7fe9`).

## Isolation Guarantee

- All System B code, schemas, documentation, and offline tests live strictly inside `experiments/system-b-prototype/`.
- Zero changes to production files (`src/`, `scripts/`, `data/`, `tests/`, `package.json`, `tsconfig.json`).
- Governed domain authority is reused directly through read-only imports from `src/m4/`, `src/m5/`, and `src/mentor/`.

## Lifecycle

```text
Student question
  → Local privacy extraction & scrubbing (marks/cutoff/community/PII kept request-local)
  → Pass-1 Gemini tool planning + qualificationClaims + searchStatePatch (gemini-3.5-flash-lite)
  → Validated typed qualification state & contradiction/negation/hypothetical guards (qualification.ts)
  → Authoritative search-state patch & sample-vs-explicit separation (search-state.ts)
  → Strict argument schema validation (rejects unknown tools & sensitive keys)
  → Governed read-only tool execution (6 tools) with authoritative filter enforcement
  → Optional Pass-2 dependent planning (bounded: max 6 tool calls, max 3 normal model attempts/turn)
  → Deterministic eligibility gate BEFORE explanation generation
  → Sanitized evidence projection (NEVER sends raw internal tool rows or private marks to Gemini)
  → Gemini evidence-grounded explanation (obeys qualificationConstraints + excludedCollegeCodes)
  → Hard factual/script/privacy/qualification/exclusion/internal-leak validator
  → At most 1 targeted language_repair model call ONLY on NON_TAMIL_INDIC_SCRIPT (revalidated completely!)
  → Non-destructive task-aligned recovery (safe paragraphs + rich branch overviews; zero internal summary leaks)
  → Clean student-visible reply (literal Markdown **bold** stripped) + deduplicated local structured tables
```

## Six Read-Only Tools

1. `resolve_entities` — verified college/programme identities, ambiguities, name/code conflicts, unverified offerings.
2. `get_college_facts` — institution type, district, autonomy, accreditation, facilities/hostel, NIRF snapshots, verified fees, and explicit unknowns. Official college URLs stay cleanly separated inside `sources` drawer (preventing adjacent link concatenation in `comparison_factors`).
3. `get_historical_admissions` — strict row-by-row post-filtered historical provisional allotment records, `excludedCollegeCodes` tracking, deduplicated card subtitle, local paginated table, sanitized summary projection, and local-only private cutoff arithmetic.
4. `get_programme_guidance` — approved/general branch overviews, labs/projects, career directions, and higher studies.
5. `get_admission_rules` — official TNEA clauses (`K01–K12`), reviewed DoTE Lateral Entry vs regular TNEA Year 1 scope-boundary notice (`lateralEntryScopeOnly: true`, detailed clauses honestly marked unavailable), future-year unverified schedule boundaries, and Track-B official portal context.
6. `get_financial_support` — statutory fee concessions (`K06–K10`) and college fee-circular verification status.

## M3.1 Hardening — Confirmed Root Causes & Shared Mechanisms

| Track | Confirmed M3 Root Cause | Shared M3.1 Mechanism |
| :--- | :--- | :--- |
| **M3.1A — Qualification Integrity** (`FU03`) | Flat `AcademicEligibilityContext` enum could not distinguish `NOT_COMPLETED`, `CURRENTLY_STUDYING`, `UNKNOWN`, or hypotheticals. Gemini misread Tanglish negation as affirmative Diploma completion, and `get_admission_rules` returned `UNAVAILABLE` with no lateral-entry scope boundary. | Added `qualification.ts` with typed `QualificationStatus` (`COMPLETED`/`NOT_COMPLETED`/`CURRENTLY_STUDYING`/`UNKNOWN`), verbatim `evidenceSpan` grounding, cross-lingual negation/in-progress contradiction downgrade, hypothetical isolation, single-turn clarification on conflict, deterministic `evaluateEligibilityGate`, validator checks (`DISALLOWED_POSITIVE_LATERAL_ELIGIBILITY`/`DISALLOWED_POSITIVE_YEAR1_ELIGIBILITY`), and reused reviewed scope-boundary wording (`src/mentor/router.ts:506-507`) in `get_admission_rules` (`status: "PARTIAL"`). |
| **M3.1B — Search-State Continuity** (`Q10, Q11, Q12`) | `orchestrator.ts` wrote sample discovery result IDs into `selectedCollegeCodes` and replaced `lastPublicFilters` wholesale on follow-up turns — wiping `activeDistricts` on `Q10` and `institutionTypes` on `Q12`, allowing excluded `SFC` codes (`2329, 2349`) to reappear. | Added `search-state.ts` with typed `ActiveSearchState`, `SearchStatePatch` (`KEEP`/`ADD`/`REPLACE`/`REMOVE`/`CLEAR`), strict separation of `lastDisplayedSampleCollegeCodes` from `explicitlySelectedCollegeCodes`, `enforceSearchStateOnToolArgs` (sample IDs never narrow district discovery; active filters persist until explicitly changed/cleared), `excludedCollegeCodes` tracking across `get_historical_admissions`/`get_college_facts`, and validator check `EXCLUDED_COLLEGE_LEAK`. |
| **M3.1C — Non-Destructive Language Recovery** (`Q08, A_R02`) | Cross-script Bengali/Malayalam drift discarded entire `3,855`/`2,916`-char drafts, echoed internal English `userIntentSummary`, and emitted a `469`-char stub when `careerDirections` was `null`. | Added optional `repairLanguage` method (`stage: "language_repair"`, `temperature: 0`, max `1` extra call exclusively for `NON_TAMIL_INDIC_SCRIPT`, full telemetry & full post-repair revalidation rejecting fabricated fees/numbers/codes). Upgraded `buildTaskAlignedRecoveryReply` to preserve independently safe paragraphs, use `generalOverview`/`labsAndProjects`/`higherStudies`, respect `excludedCollegeCodes`, and **never** leak `userIntentSummary`/`userGoalSummary`. *(Legacy 2-char Telugu homograph helper retained solely for M2 test `B6` backwards compatibility; disabled whenever targeted LLM repair runs.)* |
| **Presentation Cleanup** | Raw Markdown `**bold**` visible in `18/20` replies; duplicated `historical_table` subtitle; adjacent `comparison_factors` college links concatenated without space. | Stripped literal `**bold**`/`__bold__` markers inside adapter; replaced duplicated `historical_table.summary` with concise disclosure; kept verified college URLs cleanly separated inside `sources` drawer without touching production `m5-guidance-view.ts`. |

## Student-Visible Before/After Examples (Offline Contract Verified)

- **Qualification negation / conflict (EN, TA, Tanglish):**
  - *Before (M3):* Negative Diploma statement misread as affirmative → positive 2nd-year Lateral Entry advice.
  - *After (M3.1):* Conflicting/negated/ungrounded claims forced to `UNKNOWN` (or `CURRENTLY_STUDYING` for in-progress study); validator blocks positive eligibility advice; one focused clarification asks exact status while preserving the reviewed regular TNEA vs DoTE Lateral Entry scope boundary (`tneaonline.org` / `tndte.gov.in`).
- **Multi-district refinement & shortlist continuity:**
  - *Before (M3):* `Q10` silently narrowed districts to sample `collegeCodes`; `Q12` re-introduced `SFC` codes `2329, 2349` after `Q11` filtered to Govt+Aided.
  - *After (M3.1):* `lastDisplayedSampleCollegeCodes` never promotes to `explicitlySelectedCollegeCodes`; `activeDistricts` and `institutionTypes` persist across follow-ups; `excludedCollegeCodes` blocks excluded institutions in tools, narrative, and recovery; `RESET_NEW_TOPIC` clears obsolete state cleanly.
- **Tamil cross-script drift & recovery:**
  - *Before (M3):* `A_R02` collapsed a `2,916`-char draft into a `469`-char stub (`• ME`, `• IT`, `• AD`) + leaked internal English summary.
  - *After (M3.1):* Targeted `language_repair` call fixes only contaminated spans while preserving educational prose (rejecting fabricated numbers/fees); if repair fails, recovery keeps safe paragraphs + rich governed branch overviews with zero internal text leakage.

## Safety & Architecture Boundaries

- Zero changes to System A or production UI renderers.
- Zero competing routers; Gemini still owns natural-language understanding and explanation.
- Marks, cutoff, community, and PII remain strictly request-local and never leave the local privacy boundary.
- Normal provider attempt ceiling remains `3` (`planner` + optional `pass2` + `explanation`); `1` extra call is permitted **exclusively** for `language_repair` when `NON_TAMIL_INDIC_SCRIPT` triggers, with complete telemetry (`stage: "language_repair"`).
- No rankings, admission guarantees, or invented institutional facts/rules.

## Remaining Limitations

- Detailed TN DoTE Lateral Entry eligibility clauses, branch equivalence tables, seat matrices, and schedules are **not** stored in governed data; only the reviewed scope boundary is available (`status: "PARTIAL"`).
- General cross-lingual negation/in-progress regex detectors act strictly as *downgrade* contradiction safeguards — they cannot substitute for full LLM understanding of subtle phrasing; live M3.2 testing must verify real Gemini extraction quality across fresh Tamil/Tanglish/English negations.
- `comparison_factors` moves college official URLs to the `sources` drawer because production `m5-guidance-view.ts` renders `options[].officialUrl` links inline without a separator; inline button styling would require a production UI tweak only if System B is promoted.
- System B remains an isolated experimental prototype with no standalone web server.

## Offline Verification

```bash
node --import ./scripts/offline-provider-guard.mjs --test experiments/system-b-prototype/tests/system-b.test.mjs experiments/system-b-prototype/tests/system-b-m31.test.mjs
npx --no-install tsc --ignoreConfig --noEmit --skipLibCheck --target ES2022 --module NodeNext --moduleResolution NodeNext --allowImportingTsExtensions --strict experiments/system-b-prototype/types.ts experiments/system-b-prototype/privacy.ts experiments/system-b-prototype/qualification.ts experiments/system-b-prototype/search-state.ts experiments/system-b-prototype/tool-schemas.ts experiments/system-b-prototype/tools.ts experiments/system-b-prototype/gemini-adapter.ts experiments/system-b-prototype/validator.ts experiments/system-b-prototype/orchestrator.ts
```

## M3.2 Independent Live Evaluation Instructions

1. Obtain separate owner authorization and confirm paid Gemini budget before running live calls.
2. Execute the exact frozen M1 20-turn manifest (+ supporting setup turns) against the M3.1 checkpoint SHA — **keep M1 frozen unchanged**.
3. Additionally run a small separate probe set (outside M1 scoring!) covering fresh EN/TA/Tanglish qualification negations, currently-studying statements, explicit corrections, and hypothetical questions.
4. Inspect `debugTrace.qualificationConflicts`, `debugTrace.eligibilityGateStatus`, `debugTrace.excludedCollegeCodes`, `debugTrace.languageRepairAttempted`/`Succeeded`, `telemetry.providerCalls` (verifying `language_repair` counts match real HTTP calls 1:1), and zero privacy leaks.
5. Verify against the **unchanged** frozen M1 acceptance criteria (`>=17/20` overall, `>=10/12` problematic, `>=7/8` anchor, zero critical eligibility/filter/privacy violations). Do not relax thresholds or modify code during evaluation.
