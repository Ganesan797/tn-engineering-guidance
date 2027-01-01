# System B Runtime Architecture

System B (`src/mentor/system-b/`) is the single authoritative LLM-led Mentor runtime integrated alongside System A behind an explicit server-side environment switch. Legacy experimental paths under `experiments/system-b-prototype/*.ts` are thin re-export shims referencing `src/mentor/system-b/` directly so there is zero runtime code duplication.

## 1. Engine Selection (`MENTOR_ENGINE`)

Handled by `resolveMentorEngine()` in `src/mentor/system-b/engine-adapter.ts`:

| `MENTOR_ENGINE` value | Runtime behaviour |
| :--- | :--- |
| Unset / empty | Safe default: `system_a` (existing orchestrator unchanged). |
| `system_a` | Existing System A orchestrator (`explainWithMentorAsync`). |
| `system_b` | Direct System B runtime (`runSystemBMentorTurn`) — never routed through System A interceptors or composition. |
| Any other value | Fails closed (`HTTP 503`, `responseStatus: "BLOCKED"`), zero silent mock fallback. |

`GET /api/version` reports the active engine as non-secret `mentorEngine: "system_a" | "system_b" | "invalid"`.

## 2. Request Lifecycle

1. **Access Control (`scripts/mvp-server.mjs`):** Enforces owner authentication (`checkOwnerQaAccess` / `checkM9OwnerAccess`, `HTTP 401`/`403` when unauthenticated), bounded request body size, strict JSON schema validation, and server-owned `HttpOnly` `mentor_sid` session cookie.
2. **Provider Guard (`engine-adapter.ts`):** Gemini runs only when `MENTOR_STAGING_AUTHORIZED=1`, `MENTOR_QA_PROVIDER=gemini`, and `GEMINI_API_KEY` is non-empty. Otherwise returns `HTTP 503` `PROVIDER_UNAVAILABLE` (no silent mock substitution).
3. **Local Privacy Protection (`privacy.ts`):** Extracts cutoff marks, community categories, and coarse academic stream locally into `requestLocalPrivate`; scrubs outbound text before Gemini ever sees it; verifies zero sensitive leakage outbound and into persisted session state.
4. **Gemini Interpretation & Planning (`gemini-adapter.ts`):** Produces structured JSON with `activeTrack`, `learnerStage`, `responseLanguage`, `topicTransition`, typed `qualificationClaims` (`owner`), `searchStatePatch`, and proposed `toolCalls` (normal ceiling: 3 model attempts/turn, plus at most 1 dedicated `language_repair` call).
5. **Qualification & Search-State Validation (`qualification.ts`, `search-state.ts`):**
   - Inspects the full containing sentence for `SELF` / `THIRD_PARTY` / `HYPOTHETICAL` / `UNKNOWN` ownership; excludes contrasting-negation clauses; supersedes mutually exclusive HSC streams on explicit corrections.
   - Separates `explicitUserFilter` from planner-inferred `institutionTypes` so explicitly named colleges are never silently dropped.
   - Tracks `hasActiveHistoricalSearch` and executes local `get_historical_admissions` when an active search is refined via `searchStatePatch` with omitted tool call (zero extra planner call, zero duplicates, stale-result suppression on failure).
6. **Authoritative Programme Reconciliation & Tool Validation (`programme-identity.ts`, `tool-schemas.ts`):**
   - Normalizes harmless whitespace around underscores strictly for unique allowlist matches.
   - Reconciles planner-proposed `branchCodes` against governed programme aliases (`detectM9EducationalBranchCodes` / `detectM9ExplicitProgrammeCodes`) to prevent silent substitutions (e.g., `Production → PE`, `Biotechnology → EC/EI`).
   - Enforces strict allowlist schemas and rejects forbidden sensitive argument keys (`cutoff`, `marks`, `community`, `income`, PII).
7. **Governed Read-Only Tools (`tools.ts`):** Dependency-ordered Pass 1 executes `resolve_entities` first so dependent tools inherit resolved IDs:
   - `resolve_entities` — governed college/programme identities, conflicts, ambiguities, unverified offerings.
   - `get_college_facts` — verified type, district, autonomy, accreditation, NIRF snapshots, fee status, explicit unknowns.
   - `get_historical_admissions` — strict post-filtered provisional allotment rows, `excludedCollegeCodes`, local-only private cutoff arithmetic, paginated table payload.
   - `get_programme_guidance` — approved/general branch overviews, labs, career directions, higher studies.
   - `get_admission_rules` — official TNEA clauses (`K01–K12`), DoTE Lateral Entry scope boundary, Track-B official portal context.
   - `get_financial_support` — statutory fee/concession schemes (`K06–K10`) and fee-circular status.
8. **Deterministic Eligibility Gate (`qualification.ts`):** Runs before explanation generation to forbid positive lateral-entry or Year-1 TNEA advice when prerequisites are missing, negated, or in progress.
9. **Grounded Gemini Explanation (`gemini-adapter.ts`):** Composes concise, mobile-readable Tamil/English/Tanglish prose strictly from sanitized evidence projections (`modelProjection`), explicitly forbidden from emitting Markdown `**bold**`, foreign writing systems, `[REDACTED_*]` placeholders, or `(sanitized evidence)`.
10. **Validation, Language Repair & Non-Destructive Recovery (`validator.ts`):**
    - General Unicode Script Property validation (`Tamil`, `Latin`, `Common`, `Inherited`).
    - Abbreviation-safe sentence splitting (`Rs.`, `ரூ.`, `G.O.`, `No.`).
    - Exact integer INR normalization across Indian/international grouping, decimal lakh/`L`/`LPA`, and Tamil units (`லட்சம்`/`இலட்சம்`/`ஆயிரம்`/`கோடி`), rejecting malformed groupings.
    - Clause-local binding of monetary roles (`INCOME_LIMIT`, `STIPEND`, `PLACEMENT_SALARY`, `FEE`) by scheme and college (verified `₹X.XL/yr` NIRF medians pass; cross-role/cross-scheme/cross-college claims fail).
    - Explicit EN/TA college-code validation + clause-local `WRONG_COLLEGE_CODE_NAME_MISMATCH`.
    - Sentence-level negation-aware admission disclaimer check (honest caveats pass; positive guarantees fail).
    - Internal placeholder artifact stripping (`[REDACTED_*]`, `(sanitized evidence)`) with full revalidation.
    - At most 1 targeted `language_repair` call on `UNEXPECTED_FOREIGN_SCRIPT`; on rejection/timeout, preserves independently safe paragraphs via `extractSafeParagraphs(...)` and revalidates final composed output.
11. **Presentation & State Isolation (`engine-adapter.ts`):** Adapts `SystemBResponse` to the existing `/api/mentor/explain` and `m5-guidance-view.ts` contract, using an isolated `defaultSystemBSessionStore` keyed by server-owned `mentor_sid`.

## 3. Verification Inventory

- `experiments/system-b-prototype/tests/` — `50` invariant tests (`B1–B10`, `M3.1`, `M3.3`, `M3.5-C`, `M3.5-D`).
- `tests/mentor/system-b-integrity.test.mjs` — `4` permanent integrity regression tests (programme substitution, tool-name whitespace normalization, `[REDACTED_*]` hygiene, multi-college validator accuracy).
- `tests/mentor/system-b-integration.test.mjs` — `4` production server integration tests (`MENTOR_ENGINE` selection, fail-closed invalid config, owner auth `401`/`403`, honest `503 PROVIDER_UNAVAILABLE`).
