# M8-T07A — Tiny Governed Corpus & Deterministic Retrieval Architecture (v1 — Corrected)

**Document ID:** `DOC-PLAN-M8-T07A-ARCHITECTURE-V1`
**Date:** `2026-12-01`
**Branch:** `m8-state-aware-mentor`
**Contract Reference:** `docs/planning/m8_t07_governed_knowledge_contract_v1.md`
**Status:** `PENDING_CODEX_REREVIEW` *(corrected against T07A HOLD findings)*
**Scope:** Mock / provider-off bounded architecture slice (`0` live Gemini calls, `0` embeddings/vector DB, `0` student UI changes).

---

## 1. Implemented Module & Provenance Validation

- **File:** `src/mentor/knowledge-retriever.ts` (re-exported from `src/mentor/index.ts`)
- **Provenance & Source-Existence Validator (`validateKnowledgeCorpusProvenance`):**
  - Verifies non-empty `officialSourceId` and `provenance.sourceId`.
  - Verifies `sourceType === provenance.sourceType`.
  - Enforces that non-synthetic `APPROVED` items resolve to an existing file on disk (`fs.existsSync`).
  - Rejects `TIMELESS_STATUTORY` on non-statutory items (`sourceType !== "GOVT_ORDER_OR_ACT"`).
  - Enforces that `SYNTHETIC_FIXTURE` items carry `governanceUse: "TEST_ONLY"` and cannot claim `officialOrExplanatory: "OFFICIAL"`.

## 2. Tiny T07A Corpus (`T07A_TINY_GOVERNED_CORPUS`)

1. `t07a-counselling-choice-order-2026` (`OFFICIAL_BROCHURE`, `YEAR_SCOPED` `2026`, `APPROVED`, `GOVERNED_FACTUAL`) — backed by `src/m5/counselling-guidance.ts`.
2. `t07a-7-5-act-14-2021` (`GOVT_ORDER_OR_ACT`, `TIMELESS_STATUTORY`, `APPROVED`, `GOVERNED_FACTUAL`) — statutory Tamil Nadu Act No. 14 of 2021 summary backed by `src/m5/counselling-guidance.ts`.
3. `t07a-tfc-certificate-verification-2026` (`SYNTHETIC_FIXTURE`, `YEAR_SCOPED` `2026`, `TEST_ONLY`) — downgraded from `DOTE_CIRCULAR` to an explicit test-only synthetic architecture fixture (`isSyntheticFixture: true`, excluded from real governed factual retrieval unless `includeSyntheticTestFixtures: true`).
4. `t07a-branch-guide-cse-it-aids` (`REVIEWED_GUIDE`, `YEAR_SCOPED` `2026`, `reviewedVersion: "v1-2026"`, `APPROVED`, `GOVERNED_FACTUAL`, `EXPLANATORY`) — backed by `src/mentor/faq-registry.ts`; uses explicit `YEAR_SCOPED` + reviewed version rather than `TIMELESS_STATUTORY`.

*(Historical cutoff values remain strictly in deterministic `HISTORICAL_OBSERVATIONS`; zero fee/placement/accreditation datasets ingested.)*

## 3. Mandatory Canonical Authority Boundary (`retrieveGovernedKnowledge`)

- `boundedContext` is **required** on `KnowledgeQueryContext` (with runtime fail-closed guard returning `INVALID_QUERY_CONTEXT` if omitted).
- `routeMentorRequest()` executes unconditionally before any corpus matching, ensuring `BLOCKED_BY_POLICY`, `CANONICAL_BYPASS`, and `DETERMINISTIC_PRECEDENCE` cannot be skipped by caller omission.
- Same-scope conflicts return `CONFLICTING`, `PENDING_REVIEW` / `HELD` / `UNSUPPORTED` / `UNCLEAR_HELD` / current `STALE` items are excluded, and `0` matches return `NO_GOVERNED_KNOWLEDGE`.

## 4. Limitations (Intentionally Deferred)

- Does **not** perform embeddings, vector search, live Gemini RAG, or broad corpus ingestion (`M8-T07` is not yet complete; `M8-T07B` not started).
- Does **not** alter student-facing UI or authorize real-student Gemini use.
