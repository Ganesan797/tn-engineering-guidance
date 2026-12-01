# M8-T07B — Governed Retrieval Grounding Integration (v1 — Corrected)

**Document ID:** `DOC-PLAN-M8-T07B-GROUNDING-V1`
**Date:** `2026-12-01`
**Branch:** `m8-state-aware-mentor`
**Prerequisite:** `M8-T07A` accepted (`5965c14663544ca1f02723ce5623415ba56f8ff4`)
**Status:** `PENDING_CODEX_T07B_FINAL_REVIEW` *(corrected for corpus-entry provenance enforcement)*
**Scope:** Mock / provider-off grounding integration only (`0` live Gemini calls, `0` corpus expansion, `0` student UI changes).

---

## 1. Corpus-Entry Trust Boundary & Mandatory Provenance Validation

All corpus-entry paths pass through `validateKnowledgeCorpusProvenance()` before any item is eligible for retrieval or grounding:
1. **Built-in static corpus (`T07A_TINY_GOVERNED_CORPUS`):** Validated once at module initialization (`DEFAULT_CORPUS_PROVENANCE_CHECK`) through the exact same trust model.
2. **Direct retrieval (`retrieveGovernedKnowledge(queryContext, corpus)`):** Validates any caller-supplied `corpus` inside `retrieveGovernedKnowledge()` before matching.
3. **Orchestration injection (`ExplainWithMentorOptions.knowledgeCorpus`):** Passes through `retrieveGovernedKnowledge()`, enforcing provenance validation before items can enter `GovernedRetrievalGroundingItem` or `MentorGroundingPacket`.

- **Fail-Closed Invalid-Corpus Behavior:** If provenance validation fails (missing source, source-type mismatch, synthetic fixture impersonating official evidence, invalid timeless classification, or empty provenance), `retrieveGovernedKnowledge()` returns `INVALID_KNOWLEDGE_CORPUS` with `0` items. `explainWithMentorAsync` fails closed to `OFFICIAL_ESCALATION` (`provider: "none"`, `retrievedKnowledge: undefined`) without exposing filesystem paths or internal validation details.
- **Future Dynamic Corpus Rule:** Any future corpus registration/loading path MUST execute the same provenance validator before items become retrieval-eligible.

## 2. Orchestration Entry & Routing Order

Inside `explainWithMentorAsync` (`src/mentor/index.ts`), governed retrieval enters **only after**:
1. Request schema & trust-boundary validation (`buildPreCheckFailure`)
2. Authoritative context resolution & server-owned session lookup (`resolveAuthoritativeContext`)
3. Turn-limit, canonical FAQ (`CANONICAL_REVIEWED`), deterministic (`DETERMINISTIC`), policy block (`BLOCKED_REQUEST`), and insufficient-evidence (`INSUFFICIENT_EVIDENCE`) routing (`handleNonExplanationOrLimit`)
4. Empty-question deterministic bypass (`minimizedQuestion.trim() === ""` -> `retrievalStatus: "NOT_INVOKED"`)

Only `MENTOR_ALLOWED` (`AI_EXPLANATION_MOCK`) reaches `retrieveGovernedKnowledge()`.

## 3. Grounding Shape & Source-Labelled Consumption

- `GovernedRetrievalGroundingItem` (`src/mentor/types.ts`) propagates bounded `retrievedKnowledge` and `retrievalStatus` into `MentorGroundingPacket` (`src/mentor/grounding-packet.ts`) and `LlmContextPayload` (`src/mentor/context-resolver.ts`).
- `CONFLICTING` fails closed to `OFFICIAL_ESCALATION` (`provider: "none"`).
- `NO_GOVERNED_KNOWLEDGE` omits `retrievedKnowledge` without fabricating facts.
- `RETRIEVED` uses `MockMentorExplanationProvider` (`src/mentor/mock-provider.ts`) for source-labelled Tamil/English explanations while preserving deterministic `HELD_NEEDS_REVIEW` / `NO_HISTORICAL_DATA` precedence.
- **Limitation:** Mock/provider-off only (`LIVE_PROVIDER_CALLS = 0`); `M8-T07C`, corpus expansion, embeddings, and student UI integration are not started.
