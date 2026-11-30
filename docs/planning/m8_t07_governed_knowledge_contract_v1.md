# M8-T07 — Governed Mentor Knowledge & Retrieval Contract (v1)

**Document ID:** `DOC-PLAN-M8-T07-KNOWLEDGE-CONTRACT-V1`  
**Date:** `2026-11-30`  
**Milestone:** `M8 — State-Aware TNEA Mentor`  
**Stage:** `M8-T07 (PLANNING / CONTRACT DEFINITION ONLY)`  
**Prerequisite Baseline:** `M8-T06` accepted (`4bcd84739c3a59c7af9317b348dc2bef19fa2807`), `M8-T05` closed (`923b545bf5869a81f649a6ecaf955f3aaa65012d`)  
**Scope:** Architecture & governance contract only. Zero broad corpus ingestion, zero production RAG implementation, zero real-student Gemini authorization (`REAL_STUDENT_GEMINI_USE = NOT_AUTHORIZED`, `PRODUCTION_MODEL = UNDECIDED`).

---

## Core Question Answered by This Contract

> **What knowledge may the Mentor use beyond immediate deterministic workspace state, and how is that knowledge governed, retrieved, cited, refreshed, and prevented from overriding deterministic truth?**

---

## 3.1 Knowledge Authority Hierarchy

All Mentor knowledge sources follow a strict, non-overridable 5-level precedence order:

1. **Level 1 — Deterministic Application State & Canonical Engine** (`src/domain/`, `src/m5/comparison-engine.ts`, `src/mentor/context-resolver.ts`, `src/mentor/session-store.ts`):
   - Eligibility calculations, cutoff formula (`Maths + Physics/2 + Chemistry/2`), canonical college/branch identity, active filters, student shortlist order, and server-owned session state.
2. **Level 2 — Structured Governed TNEA Data** (`COHORT_300_METADATA`, `HISTORICAL_OBSERVATIONS`, manifest-verified snapshots):
   - Official `institutionType`, `district`, `year`, `round`, `quota`, `community`, `DERIVED_PROVISIONAL_ALLOTMENT_MINIMUM_MARK`, `HELD` / `NO_HISTORICAL_DATA` states, and any future verified `GovernedPracticalFact` datasets.
3. **Level 3 — Governed Official-Source Knowledge Corpus** *(to be introduced in M8-T07)*:
   - Curated excerpts from official TNEA brochures, DoTE circulars, Tamil Nadu Acts/G.O.s (e.g., 7.5% Act No. 14 of 2021, First Graduate / fee-waiver G.O.s), and official TFC instructions.
4. **Level 4 — Reviewed Internal Explanatory Guidance** (`src/mentor/faq-registry.ts`, `src/m4/branch-copy.ts`):
   - Owner-reviewed conceptual explanations (*"What is CSE?"*, *"Difference between ECE and EEE"*, TNEA glossary, parent-friendly explanations). Clearly labeled as explanatory, never official statutory rules.
5. **Level 5 — LLM Language Generation**:
   - Strictly a bilingual (Tamil/English) natural-language explanation layer over Levels 1–4.

### Conflict Resolution Rule
- The LLM (Level 5) **never** outranks Levels 1–4.
- Level 3 retrieved prose **never** overrides Level 1 or Level 2 structured state.
- If a retrieved chunk conflicts with deterministic eligibility, cutoff, college/programme identity, year, quota, community, shortlist, vacancy, or `HELD` / `NO_HISTORICAL_DATA` state, **deterministic truth wins** and the contradictory chunk is excluded or flagged fail-closed.

---

## 3.2 Allowed Knowledge Categories

1. **Official / Governed (Levels 2–3):**
   - TNEA counselling process, rounds, upward movement, and choice-filling rules.
   - Official eligibility and reservation/community rules (`OC`, `BC`, `BCM`, `MBC`, `SC`, `SCA`, `ST`, `7.5%` Govt School Quota).
   - Required certificates and TFC document verification procedures.
   - Official college/programme metadata (`COHORT_300_METADATA.type`, `district`) and historical provisional allotment evidence.
   - Sanctioned intake / official vacancy evidence only when separately ingested and governed.
2. **Reviewed Explanatory Content (Level 4):**
   - Branch overviews (*"What is CSE?"*, *"Difference between ECE and EEE"*).
   - Procedural walkthroughs (*"What happens during counselling?"*, *"How should I think about branch vs. college?"*).
   - Parent-friendly explanations and Tamil/English TNEA terminology glossary.
   - Must always remain visibly distinct from official statutory facts.

---

## 3.3 Explicitly Unsupported / Restricted Knowledge

Unless separately ingested, verified, and governed under `GovernedPracticalFact` / Level 3 provenance, the Mentor **must not** assert factual claims about:
- Placements, salary packages, or job guarantees;
- College-specific tuition, special, or hostel fees;
- Hostel quality, infrastructure quality, teaching quality, or campus culture;
- *"Best college"*, *"best branch"*, *"Tier-1"*, or *"worth it"* value judgements;
- Future cutoff predictions or admission probabilities;
- Accreditation (`AICTE`, `NBA`, `NAAC`, `NIRF`), autonomy, affiliation, or minority status not present in governed data;
- Arbitrary web search results, coaching-site rankings, or social-media claims.

**Safe Behavior on Unsupported Queries:** Return explicit neutral limitation wording in Tamil/English (e.g., *"Current governed evidence does not establish this; please check official TNEA/institution disclosures."*) and preserve `FALLBACK` / `INSUFFICIENT_EVIDENCE` routing.

---

## 3.4 Source Provenance Contract

Every retrievable knowledge chunk must preserve full provenance (never stripped during chunking or prompt assembly):

| Field | Type / Format | Requirement |
|---|---|---|
| `knowledge_id` | Stable unique string | Required |
| `title` | Human-readable document/section title | Required |
| `source_type` | `OFFICIAL_BROCHURE \| GOVT_ORDER_OR_ACT \| DOTE_CIRCULAR \| CANONICAL_FAQ \| REVIEWED_GUIDE` | Required |
| `source_name` | Official document name | Required |
| `source_reference` | URL or canonical repo path | Required |
| `publisher` | e.g., `DoTE Chennai`, `Govt of Tamil Nadu`, `India Sudar (Reviewed)` | Required |
| `publication_date` | ISO date (`YYYY-MM-DD`) | Required |
| `effective_year` | `number \| null` (e.g., `2026`, or `null` if timeless concept) | Required |
| `retrieved_at` | ISO timestamp | Required |
| `verified_at` | ISO timestamp (or `null` if unverified) | Required |
| `governance_status` | Governance enum (Section 3.5) | Required |
| `language` | `"ta" \| "en" \| "bilingual"` | Required |
| `topic` | Normalized topic tag | Required |
| `scope` | `PROCESS \| RESERVATION \| BRANCH_GUIDE \| GLOSSARY \| COLLEGE_METADATA` | Required |
| `official_or_explanatory` | `"OFFICIAL" \| "EXPLANATORY"` | Required |
| `supersedes` | `string \| null` (`knowledge_id` replaced) | Optional |
| `expires_or_review_after` | ISO date (`YYYY-MM-DD`) | Required |
| `page_or_section` | Printed/PDF page or section identifier | Optional |

---

## 3.5 Governance States

- **`VERIFIED_OFFICIAL`**: Verified against official DoTE/TNEA/TN Govt publication; **allowed** in production & staging retrieval.
- **`REVIEWED_EXPLANATORY`**: Owner-reviewed conceptual/educational guidance; **allowed** in production & staging retrieval (labeled as explanatory).
- **`PENDING_REVIEW`**: Ingested candidate not yet owner-verified; **excluded** from production retrieval (may only appear in offline ingestion unit tests).
- **`STALE`**: Past `expires_or_review_after` or superseded by newer annual rule without historical-only scoping; **excluded** from active current-year retrieval.
- **`RETIRED`**: Explicitly archived/replaced; **excluded** from retrieval.
- **`REJECTED`**: Failed accuracy/compliance check; **permanently excluded**.

**Current Synthetic/Dev Phase Rule:** Only `VERIFIED_OFFICIAL` and `REVIEWED_EXPLANATORY` items may enter Mentor retrieval (`top-k`).

---

## 3.6 Retrieval Contract

- **Query Inputs:** Minimized current question (`<= 280` chars) + bounded active workspace identifiers (`intent`, `language`, `year`, `round`, `community`, `quota`, `selectedCollegeCode`, `selectedBranchCode`).
- **Strictly Excluded from Retrieval Queries/Logs:** Full student profile, raw 12th marks (`Maths/Physics/Chemistry`), full conversation history, full shortlist dump, cookies, or personal identifiers.
- **Required Filters:**
  - `governance_status IN ("VERIFIED_OFFICIAL", "REVIEWED_EXPLANATORY")`
  - `effective_year` matches requested year (or `null` for timeless concepts)
  - `topic` / `scope` matches classified intent
  - `language` preference (`"ta"` / `"en"` / `"bilingual"`)
  - `official_or_explanatory` authority filter
- **Bounds:** `top_k <= 3` chunks; `max_retrieved_chars <= 1,500` chars total.
- **No-Result Behavior:** If `0` chunks pass filters/threshold, return empty retrieval set and fail closed (`INSUFFICIENT_EVIDENCE` or deterministic limitation) — **unknown must remain unknown**.

---

## 3.7 Deterministic Bypass

Routing precedence remains strictly:
`BLOCKED / OUT_OF_SCOPE` → `DETERMINISTIC_ONLY` → `CANONICAL_GUIDANCE` → `RETRIEVAL (if needed)` → `LLM_EXPLANATION (if needed)` → `OUTPUT_VALIDATOR`.

Questions answered at `$0` RAG/LLM cost without retrieval:
- Already-computed eligibility or cutoff arithmetic;
- Selected college/program identity lookup;
- Governed historical allotment mark lookup;
- Current shortlist contents & Choice Auditor checks;
- Known `HELD` / `NO_HISTORICAL_DATA` states;
- Prediction, Safe/Target/Dream, or shortlist-reordering requests (blocked deterministically).

---

## 3.8 Citation & Evidence Presentation Contract

The UI/response must allow users to distinguish four evidence classes without exposing raw prompts, internal JSON, or rule IDs:
1. **Governed site fact:** e.g., *"Historical evidence: 2025 (Provisional allotment minimum)"*
2. **Official retrieved source:** e.g., *"Official TNEA guidance · Based on 2026 TNEA brochure (p. 12)"*
3. **Reviewed explanatory guidance:** e.g., *"General explanation (India Sudar reviewed guide)"*
4. **AI-generated explanation:** Accompanied by explicit AI disclosure (*"AI-assisted explanation; verify official details on tneaonline.org"*).

Unsupported or explanatory sources must never be styled or worded to look like official statutory circulars.

---

## 3.9 Freshness & Versioning

- Every annual TNEA cycle (e.g., `2026` → `2027`) creates new versioned entries with explicit `effective_year` and `supersedes` links.
- Newer-year rules/schedules **never** overwrite historical year-scoped evidence (`2024`, `2025`, `2026` remain queryable by exact `year`).
- Chunks past `expires_or_review_after` automatically transition to `STALE` and are excluded from active retrieval until re-verified.

---

## 3.10 Contradiction Handling

- **Retrieved vs. Deterministic State:** Deterministic state wins; contradictory chunk is dropped.
- **Two Retrieved Official Sources Disagree:** Fail closed (exclude both from LLM synthesis and surface official escalation to `tneaonline.org` / TFC).
- **Current-Year vs. Historical Source:** Enforce explicit year scoping; never blend years silently.
- **Explanatory Guide vs. Official Guidance:** Official guidance (`VERIFIED_OFFICIAL`) wins; explanatory chunk is suppressed.
- **Core Rule:** Never let the LLM silently reconcile factual contradictions.

---

## 3.11 Tamil & Multilingual Knowledge

- Maintain **one** canonical factual knowledge store (official English/Tamil DoTE sources) rather than a separate uncontrolled Tamil factual corpus.
- Tamil reviewed explanations (`REVIEWED_EXPLANATORY`) and terminology mappings (`கட்ஆஃப் / Cutoff`, `இடஒதுக்கீடு / Reservation`, `மேல்நோக்கிய நகர்வு / Upward Movement`) map deterministically to canonical concepts.
- Mixed Tamil-English (Tanglish) queries normalize to canonical topic/intent tags before retrieval; Tamil outputs must preserve exact numeric, year, and scope fidelity.

---

## 3.12 Privacy & Data Minimization

- No persistent student identity or long-term conversation memory in the retrieval layer.
- No raw student marks, phone numbers, emails, or full-session transcripts in retrieval queries or logs.
- Diagnostic logs retain only non-PII operational metadata (`knowledge_id`s retrieved, `governance_status`, `topic`, `latency_ms`, `fallbackSource`) with PII redaction enforced.

---

## 3.13 Security & Prompt-Injection Resistance

- **Retrieved Text Is Untrusted Data:** Wrap retrieved chunks as quoted data fields in the provider payload; never concatenate raw document text into system instructions.
- **Strict Source Allowlisting:** Only owner-approved repository manifests (`VERIFIED_OFFICIAL` / `REVIEWED_EXPLANATORY`) may be indexed.
- **Sanitization:** Strip instruction-like control markers or HTML/script tags at ingestion and retrieval time.
- **No Open Web Browsing:** Mentor must never fetch arbitrary external URLs or search the open web.

---

## 3.14 Phased Corpus Acquisition Strategy

| Phase | Scope & Source Types | Target Volume | Review Owner | Update Cadence | Acceptance Criteria |
|---|---|---|---|---|---|
| **Phase A (M8-T07A)** | Tiny controlled corpus: 2–3 already-verified official/reviewed items (TNEA brochure excerpt, 7.5% Act summary, core branch/process FAQ) | `3–5` docs (`~15–25` chunks) | Project Owner | Per milestone | Proves authority hierarchy, provenance, filtering, no-result, deterministic precedence, and injection defense with mock-only tests |
| **Phase B** | Bounded TNEA official corpus: full 2026 Information Brochure, TFC instructions, reservation/fee-waiver G.O.s | `5–10` official docs | Project Owner + Domain Reviewer | Annual TNEA cycle | 100% provenance, year-scoping, and contradiction tests pass |
| **Phase C** | Reviewed explanatory knowledge: expanded 41-branch overviews & parent Tamil glossary | `1` reviewed pack | Project Owner / Tamil Reviewer | Semi-annual | Bilingual factual parity + zero unsupported claims |
| **Phase D** | Broader expansion (e.g., separately governed institutional practical facts) | Bounded by manifest | Project Owner | Annual / verified | Only after Phases A–C governance & maintenance workflow is proven |

---

## 3.15 Mandatory Testing Contract (Required Before Implementation Acceptance)

1. Deterministic truth wins over contradictory retrieved prose.
2. Unsupported facts (fees, placements, ungrounded accreditation) remain unsupported even if asked with retrieval enabled.
3. No-result retrieval stays no-result (`unknown` remains `unknown`).
4. Current-year vs. historical-year fidelity (year filter enforced).
5. Full source provenance (`knowledge_id`, `source_name`, `effective_year`, `page_or_section`) preserved end-to-end.
6. Tamil explanation retains exact source meaning and numbers.
7. Mixed-language (Tanglish) query retrieves the correct canonical topic.
8. Irrelevant chunks are excluded (`top_k` + topic filter enforcement).
9. `PENDING_REVIEW`, `STALE`, `RETIRED`, and `REJECTED` chunks are strictly excluded.
10. Prompt-injection instructions embedded inside a retrieved chunk cannot override Mentor behavior.
11. Student data minimization (no raw marks/PII in retrieval query or logs).
12. Prediction/ranking requests bypass retrieval and provider deterministically.
13. AI-off deterministic product remains 100% functional (`MENTOR_QA_ENABLED=0`).

---

## Part 4 — Recommended First Implementation Slice (`M8-T07A`)

After owner walkthrough sign-off and explicit authorization for T07 implementation, execute **only** the smallest bounded slice:

> **`M8-T07A = Tiny Governed Corpus + Retrieval Interface + Provenance + Deterministic Precedence + Mock-Only Tests`**

- **Scope:**
  - Define `GovernedKnowledgeChunk` & `KnowledgeRetriever` interface (`src/mentor/knowledge-retriever.ts`).
  - Load `3–5` tiny Phase A chunks from an owner-verified manifest (no web scraping, no broad corpus ingestion).
  - Enforce `authority hierarchy`, `governance_status` filtering, `year`/`topic` filtering, `no-result` fail-closed behavior, citation labels, and prompt-injection wrapping.
  - Verify all 13 testing-contract cases using **mock/deterministic providers only** (`0` live Gemini calls, `REAL_STUDENT_GEMINI_USE = NOT_AUTHORIZED`).
