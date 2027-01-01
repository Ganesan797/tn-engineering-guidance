# SE-01 System B Experiment Report

- **Status:** Integrated into `src/mentor/system-b/` on `integration/system-b-owner-release` (pending `main` merge, Render owner-pilot verification, and independent M4 unseen evaluation).
- **Mission:** Preserves [Product Mission V2.1](../product/product_mission.md) — Tamil-first, zero-knowledge, evidence-grounded, privacy-safe, student-controlled engineering guidance.
- **Model tested:** `gemini-3.5-flash-lite` (no model/provider change).
- **System A frozen reference:** `0a2f2fb4b613509cf74e0d4c71d58f64b5770d2f` (`fix/se01-s5-stage2`).
- **Previous production baseline / rollback reference:** `1084d5dc98881154f3ec852e372b4dadc44aea1a` (`origin/main`).

## 1. Original Student-Experience Problem & System A Limitations

Even after consolidating System A across `NormalizedExecutionContract`, PQ-04/PQ-05, and SE-01 S5 (`P0–P2`), System A achieved strong anchor scores (**`8/8`**) but **`0/12` full credit on the 12 problematic multi-turn/complex turns** (`8/20` overall, `23/40` pts). Competing legacy interceptors, regex-first routing, and duplicated validation paths frequently displaced Gemini's natural-language understanding, dropped filters or branches across turns, or truncated useful Tamil explanations.

## 2. System B Rationale & Design

System B simplifies orchestration into one clean lifecycle:

```text
Scrubbed student input (marks/cutoff/community/PII kept request-local)
  → Gemini interpretation & planning
  → Governed qualification ownership & search-state validation
  → Authoritative programme-identity reconciliation & 6 read-only governed tools
  → Deterministic eligibility gate BEFORE explanation generation
  → Evidence-grounded Gemini explanation
  → Canonical financial, numerical, college-identity, privacy & script validation
  → At most 1 targeted language_repair call (revalidated completely)
  → Non-destructive task-aligned recovery preserving safe paragraphs
  → Structured UI rendering + local paginated tables / comparisons
```

All six read-only tools reuse existing governed domain datasets (`src/m4/`, `src/m5/`, `src/mentor/`): `resolve_entities`, `get_college_facts`, `get_historical_admissions`, `get_programme_guidance`, `get_admission_rules`, and `get_financial_support`.

## 3. Milestone Progression (Verified Checkpoints & Measured Results)

| Milestone | Checkpoint SHA | M1 Matched 20 | Problematic 12 | Anchor 8 | M3.2 12 | M3.4 12 | Fresh / Replay 20 | Overall 64 | Cost (INR) | Latency p50 / p95 |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **System A (Ref)** | `0a2f2fb4` | 8/20 (23/40) | 0/12 (7/24) | 8/8 (16/16) | — | — | — | — | — | — |
| **M3 Prototype** | `1cbfc66b` | 14/20 (32/40) | 8/12 (19/24) | 6/8 (13/16) | — | — | — | — | ₹4.72 | — |
| **M3.1 → M3.2** | `e77b68f9` | 18/20 (37/40) | 12/12 (24/24) | 6/8 (13/16) | 8/12 | — | — | — | ₹7.36 | — |
| **M3.3 → M3.4** | `6c5de5b5` | 17/20 (37/40) | 10/12 (22/24) | 7/8 (15/16) | 11/12 | 9/12 | — | — | ₹9.58 | 3,322 / 5,109 ms |
| **M3.5-C Eval** | `70e3abc2` | 18/20 (38/40) | 10/12 (22/24) | 8/8 (16/16) | 10/12 | 9/12 | 17/20 (unseen) | **54/64 (84.4%)** / **62/64 (96.9% useful)** | ₹13.43 | 3,430 / 5,226 ms |
| **M3.5-D Closure** | `28f0dac9` | 16/20 (36/40) | 9/12 (21/24) | 7/8 (15/16) | 10/12 | **12/12** | 16/20 (replay) | **54/64 (84.4%)** / **62/64 (96.9% useful)** | ₹13.06 | 3,159 / 5,143 ms |

*All figures above are historical experimental results on `experiment/system-b-llm-led` prior to production integration.*

## 4. Key Integrity Hardening (M3.1 through Final Integration)

- **M3.1:** Structured qualification tracking (`COMPLETED`/`NOT_COMPLETED`/`CURRENTLY_STUDYING`/`UNKNOWN`), explicit search-state patches (`KEEP`/`ADD`/`REPLACE`/`REMOVE`/`CLEAR`), sample-vs-explicit separation, bounded `language_repair`, Markdown bold stripping, deduplicated table subtitles.
- **M3.3:** Clause-level qualification polarity (negating one subject never invalidates another), prior-state survival, dependency-ordered Pass-1 `resolve_entities` hydration, universal Unicode Script Property check (`0/64` foreign script leaks across M3.4, M3.5-C, and M3.5-D).
- **M3.5-C:** Role-typed/college-scoped numbers, full-sentence qualification ownership (`SELF`/`THIRD_PARTY`/`HYPOTHETICAL`/`UNKNOWN`), contrasting-negation stream correction, explicit-college protection against planner-inferred `institutionTypes`, safe-paragraph preservation on failed/timed-out `language_repair`, sentence-level negated disclaimer safety.
- **M3.5-D:** Abbreviation-safe `splitSentences` (`Rs.`, `ரூ.`, `G.O.`, `No.`), exact integer INR normalization (Indian/international/lakh/L/LPA/Tamil), clause-local role/scheme/college binding (`PMSS` ≠ `TFW`, income ≠ fee, fee ≠ salary, verified `₹3.0L/yr` NIRF median survival), explicit EN/TA college-code validation, local `get_historical_admissions` execution on omitted `searchStatePatch` refinements (with stale-result suppression on failure).
- **Production Integration Integrity Corrections (`src/mentor/system-b/`):**
  1. Authoritative programme-identity reconciliation (`programme-identity.ts`) reusing `detectM9EducationalBranchCodes` / `detectM9ExplicitProgrammeCodes` to block silent substitutions (`Production → PE`, `Biotechnology → EC/EI`).
  2. Strict whitespace-safe tool-name normalization (`tool-schemas.ts`) allowing unique allowlist matches (`"get_ historical_admissions"`) while rejecting unknown/ambiguous names.
  3. Student-visible output hygiene (`validator.ts`, `gemini-adapter.ts`) stripping `[REDACTED_*]` placeholders and `(sanitized evidence)` artifacts without ever sending private marks to Gemini.
  4. Clause-local `WRONG_COLLEGE_CODE_NAME_MISMATCH` scoping eliminating multi-college list false positives while rejecting genuine code/name mismatches.

## 5. Known Limitations & Pending Independent M4 Verification

- Detailed TN DoTE Lateral Entry eligibility clauses, branch equivalence, and schedules are not stored in governed data (scope boundary disclosed transparently as `PARTIAL`).
- Tanglish negation (`"mudichillen"`) occasionally misleads the planner, though the deterministic eligibility gate safely intercepts it (`REQUIRE_CLARIFICATION`).
- Genuine independent **M4 unseen evaluation** (with fresh untouched questions) and real-student/NGO pilot approvals remain separate future gates.
- Non-critical polish items are tracked in [system-b-product-backlog.md](system-b-product-backlog.md).

*Post-integration targeted live verification and hosted Render deployment results are recorded in [render-system-b-owner-pilot.md](../deployment/render-system-b-owner-pilot.md) and [PROJECT_STATUS.md](../../PROJECT_STATUS.md).*
