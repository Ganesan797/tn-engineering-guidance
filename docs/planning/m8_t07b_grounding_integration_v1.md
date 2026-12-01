# M8-T07B — Governed Retrieval Grounding Integration (v1)

**Document ID:** `DOC-PLAN-M8-T07B-GROUNDING-V1`
**Date:** `2026-12-01`
**Branch:** `m8-state-aware-mentor`
**Prerequisite:** `M8-T07A` accepted (`5965c14663544ca1f02723ce5623415ba56f8ff4`)
**Status:** `PENDING_CODEX_T07B_REVIEW`
**Scope:** Mock / provider-off grounding integration only (`0` live Gemini calls, `0` corpus expansion, `0` student UI changes).

---

## 1. Orchestration Entry & Routing Order

Inside `explainWithMentorAsync` (`src/mentor/index.ts`), governed retrieval enters **only after**:
1. Request schema & trust-boundary validation (`buildPreCheckFailure`)
2. Authoritative context resolution & server-owned session lookup (`resolveAuthoritativeContext`)
3. Turn-limit, canonical FAQ (`CANONICAL_REVIEWED`), deterministic (`DETERMINISTIC`), policy block (`BLOCKED_REQUEST`), and insufficient-evidence (`INSUFFICIENT_EVIDENCE`) routing (`handleNonExplanationOrLimit`)
4. Empty-question deterministic bypass (`minimizedQuestion.trim() === ""` -> `retrievalStatus: "NOT_INVOKED"`)

Only `MENTOR_ALLOWED` (`AI_EXPLANATION_MOCK`) reaches `retrieveGovernedKnowledge()`.

## 2. Grounding Shape (`GovernedRetrievalGroundingItem`)

- Added `GovernedRetrievalGroundingItem` in `src/mentor/types.ts` and attached `retrievedKnowledge` + `retrievalStatus` to `MentorGroundingPacket` (`src/mentor/grounding-packet.ts`) and `retrieved_knowledge` to `LlmContextPayload` (`src/mentor/context-resolver.ts`).
- Raw internal corpus objects are never dumped; only bounded content (`<= 3` items), `knowledgeId`, `factFamily`, `sourceType`, `sourceId`, `effectiveYear`, `yearClassification`, `entityScope`, `entityId`, `governanceState`, `officialOrExplanatory`, `provenance`, and `retrievalReason` are propagated.

## 3. Fail-Closed Paths & Source-Labelled Mock Consumption

- **`CONFLICTING`:** Returns `OFFICIAL_ESCALATION` with `provider: "none"`, `retrievedKnowledge: []`, and `tneaonline.org` escalation — mock/LLM never chooses a winner.
- **`NO_GOVERNED_KNOWLEDGE`:** Grounding records `retrievalStatus: "NO_GOVERNED_KNOWLEDGE"` with `retrievedKnowledge: undefined`; no facts are fabricated.
- **`RETRIEVED`:** `MockMentorExplanationProvider` (`src/mentor/mock-provider.ts`) produces source-labelled Tamil/English explanations (`sourceName`, year/statutory label, official/explanatory classification) unless deterministic `HELD_NEEDS_REVIEW` / `NO_HISTORICAL_DATA` takes precedence.
- **Limitation:** Mock/provider-off only (`LIVE_PROVIDER_CALLS = 0`); `M8-T07C`, corpus expansion, embeddings, and student UI integration are not started.
