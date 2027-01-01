# System B Prototype — Isolated LLM-Led TNEA Guidance Experiment

Branch: `experiment/system-b-llm-led` (branched from System A `0a2f2fb4b613509cf74e0d4c71d58f64b5770d2f`; M3 `1cbfc66bce3c3faa32f6aaea046cfaef01dd7fe9` → M3.1 `e77b68f98d6c41b0cb5e462778c8c4b2da8c348a` → M3.3).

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

## Student-Visible Before/After Examples

- **Subject negation inside another qualification:** Previously (`FU12`), *"Commerce with Accountancy, Maths/Physics இல்லை"* triggered a false polarity conflict and asked a hardcoded Diploma question. Now clause-level polarity keeps `HSC_COMMERCE_ARTS: COMPLETED` and any genuine conflict names the exact qualification in question.
- **Echoed prior qualification & third-person examples:** Previously (`M32-A4`), re-emitting a prior-turn quote flagged `UNGROUNDED_QUALIFICATION_SPAN`. Now confirmed prior state stays intact, and third-person/hypothetical mentions never mutate student state.
- **Same-turn entity resolution & branch continuity:** Previously (`M32-B1`, `M32-C2`), empty `branchCodes: []` returned `0` rows despite `42` governed CS rows, and discussing 3 branches via `get_programme_guidance` dropped them before the follow-up. Now `resolve_entities` runs first, hydrates dependent tools in 1 planning pass, and persists discussed programmes cleanly while honoring explicit `CLEAR`/`REMOVE`/`RESET_NEW_TOPIC`.
- **Unexpected foreign writing systems:** Previously (`Q08`, `M32-A4`), Hangul and Georgian characters bypassed the Indic-only regex. Now ANY unexpected writing system (Hangul, Georgian, Devanagari, Bengali, Malayalam, Cyrillic, Arabic, CJK, Thai, etc.) triggers targeted `language_repair` (preserving Tamil, English technical terms, official names, URLs, numbers, and `₹`) with full revalidation.

## Remaining Limitations

- Detailed TN DoTE Lateral Entry eligibility clauses, branch equivalence tables, seat matrices, and schedules are not stored in governed data (scope boundary only, `status: "PARTIAL"`).
- General clause-level negation/in-progress detectors are strictly *downgrade* contradiction safeguards; live M3.4 verification must still assess real Gemini extraction across unfamiliar EN/TA/Tanglish phrasing.
- Governed `src/m5/historical-data.ts` marks `1516` (TPGIT Vellore) as `held=true` (confirmed during M3.2 `M32-C3` audit — safe held-data behavior, not a prototype defect). Future evaluation sets comparing two institutions should verify `held=false` before selecting pairs.
- `comparison_factors` URLs remain cleanly in the `sources` drawer because production `m5-guidance-view.ts` renders inline `options[].officialUrl` links without a separator.
- Legacy 2-char Telugu homograph map stays only for `B6` backwards compatibility (never used when `repairLanguage` is available).

## Offline Verification & Generic Regression Coverage

```bash
node --import ./scripts/offline-provider-guard.mjs --test experiments/system-b-prototype/tests/system-b.test.mjs experiments/system-b-prototype/tests/system-b-m31.test.mjs experiments/system-b-prototype/tests/system-b-m33.test.mjs
npx --no-install tsc --ignoreConfig --noEmit --skipLibCheck --target ES2022 --module NodeNext --moduleResolution NodeNext --allowImportingTsExtensions --strict experiments/system-b-prototype/types.ts experiments/system-b-prototype/privacy.ts experiments/system-b-prototype/qualification.ts experiments/system-b-prototype/search-state.ts experiments/system-b-prototype/tool-schemas.ts experiments/system-b-prototype/tools.ts experiments/system-b-prototype/gemini-adapter.ts experiments/system-b-prototype/validator.ts experiments/system-b-prototype/orchestrator.ts
```

- `tests/system-b.test.mjs` (`10` tests `B1–B10`) — privacy, schema, conflict clarification, filter safety, two-pass execution, validator, timeout telemetry, malformed JSON, decimal scrubber, missing-vs-unverified.
- `tests/system-b-m31.test.mjs` (`12` tests) — M3.1 qualification, search-state, language-repair, and presentation cleanup regressions.
- `tests/system-b-m33.test.mjs` (`10` generic invariant tests) — clause-order & subject-negation invariance, prior-state survival, third-person/hypothetical isolation, dynamic qualification clarification, dependency-ordered Pass-1 hydration, programme order invariance & guidance persistence, intentional `CLEAR`/`REMOVE` preservation, universal Unicode script detection (9 writing systems), quoted governed-text allowlist, and Hangul/Georgian `language_repair` + safe recovery.

## M3.4 Independent Live Verification Handoff

1. Obtain separate owner authorization and confirm paid Gemini budget before running live calls.
2. Execute the unchanged frozen M1 20-turn manifest (+ setup turns) AND a fresh generalization set (confirming non-held governed college pairs where comparison cards are expected) against the M3.3 checkpoint SHA.
3. Verify: `FU12` (no false polarity conflict), `Q08` & any fresh Tamil turns (zero Hangul/Georgian/Indic script leaks via universal `UNEXPECTED_FOREIGN_SCRIPT` check + live `language_repair` telemetry), `M32-B1/B2`-style same-turn entity resolution hydration, `M32-C2`-style guidance-to-follow-up programme continuity, and zero privacy/filter/eligibility-safety violations.
4. Apply the unchanged frozen acceptance gates (`>=17/20` overall, `>=10/12` problematic, `>=7/8` anchor, `>=10/12` fresh generalization, zero critical violations) before considering M4.
