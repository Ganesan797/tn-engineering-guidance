# System B Prototype — Isolated LLM-Led TNEA Guidance Experiment

Branch: `experiment/system-b-llm-led` (branched from System A `0a2f2fb4b613509cf74e0d4c71d58f64b5770d2f`).

## Isolation Guarantee

- All System B code, schemas, documentation, and offline tests live strictly inside `experiments/system-b-prototype/`.
- Zero changes to production files (`src/`, `scripts/`, `data/`, `tests/`, `package.json`, `tsconfig.json`).
- Governed domain authority is reused directly through read-only imports from `src/m4/`, `src/m5/`, and `src/mentor/`.

## Lifecycle

```text
Student question
  → Local privacy extraction & scrubbing (marks/cutoff/community/PII kept request-local)
  → Pass-1 Gemini tool planning (gemini-3.5-flash-lite)
  → Strict argument schema validation (rejects unknown tools & sensitive keys)
  → Governed read-only tool execution (6 tools)
  → Optional Pass-2 dependent planning (bounded: max 6 tool calls, max 3 model attempts/turn)
  → Sanitized evidence projection (NEVER sends raw internal tool rows or private marks to Gemini)
  → Gemini evidence-grounded explanation
  → Hard factual/script/privacy validator (targeted repair or task-aligned recovery)
  → Student-visible answer + local structured tables & provenance
```

## Six Read-Only Tools

1. `resolve_entities` — verified college/programme identities, ambiguities, name/code conflicts, unverified offerings.
2. `get_college_facts` — institution type, district, autonomy, accreditation, facilities/hostel, NIRF snapshots, verified fees, and explicit unknowns.
3. `get_historical_admissions` — strict row-by-row post-filtered historical provisional allotment records (local paginated table + sanitized summary projection + local-only private cutoff arithmetic).
4. `get_programme_guidance` — approved/general branch subjects, labs, career directions, and higher studies.
5. `get_admission_rules` — official TNEA clauses (`K01–K12`), future-year unverified schedule boundaries, and Track-B official portal context.
6. `get_financial_support` — statutory fee concessions (`K06–K10`) and college fee-circular verification status.

## Offline Verification

```bash
node --import ./scripts/offline-provider-guard.mjs --test experiments/system-b-prototype/tests/system-b.test.mjs
```

No live Gemini calls are executed in M2. Live evaluation requires separate M3 authorization.
