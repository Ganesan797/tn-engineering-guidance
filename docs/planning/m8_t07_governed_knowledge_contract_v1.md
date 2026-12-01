# M8-T07 — Governed Mentor Knowledge & Retrieval Contract (v1 — Corrected)

**Document ID:** `DOC-PLAN-M8-T07-KNOWLEDGE-CONTRACT-V1`  
**Date:** `2026-12-01`  
**Milestone:** `M8 — State-Aware TNEA Mentor`  
**Stage:** `M8-T07 (PLANNING / CONTRACT DEFINITION ONLY)`  
**Prerequisite Baseline:** `M8-T06` accepted (`4bcd84739c3a59c7af9317b348dc2bef19fa2807`), `M8-T05` closed (`923b545bf5869a81f649a6ecaf955f3aaa65012d`)  
**Scope:** Architecture & governance contract only. Zero broad corpus ingestion, zero RAG implementation, zero real-student Gemini authorization (`REAL_STUDENT_GEMINI_USE = NOT_AUTHORIZED`, `PRODUCTION_MODEL = UNDECIDED`).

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
   - Curated excerpts from official TNEA brochures, DoTE circulars, Tamil Nadu Acts/G.O.s (e.g., 7.5% Act No. 14 of 2021), and official TFC instructions.
4. **Level 4 — Reviewed Internal Explanatory Guidance** (`src/mentor/faq-registry.ts`, `src/m4/branch-copy.ts`):
   - Owner-reviewed conceptual explanations (*"What is CSE?"*, *"Difference between ECE and EEE"*, TNEA glossary, parent-friendly explanations). Clearly labeled as explanatory, never official statutory rules.
5. **Level 5 — LLM Language Generation**:
   - Strictly a bilingual (Tamil/English) natural-language explanation layer over Levels 1–4.

### Conflict Resolution Rule
- The LLM (Level 5) **never** outranks Levels 1–4.
- Level 3 retrieved prose **never** overrides Level 1 or Level 2 structured state.
- If a retrieved chunk conflicts with deterministic eligibility, cutoff, college/programme identity, year, quota, community, shortlist, vacancy, or `HELD` / `NO_HISTORICAL_DATA` state, **deterministic truth wins** and the contradictory chunk is excluded fail-closed.

---

## 3.2 Allowed Knowledge Scope

Explicitly distinguish what is allowed now, what is governable later, and what remains unsupported:

1. **Allowed Now for Initial T07A Corpus:**
   - Small, owner-reviewed official guidance excerpts (TNEA counselling/choice-filling rules, 7.5% Act/G.O. excerpt, TFC/certificate-verification instructions) and reviewed bilingual branch/counselling FAQs (`APPROVED` state).
2. **Governable Later (Only When Separate Verified Evidence & Schema Exist):**
   - Fees, placements, affiliation, accreditation (`AICTE`, `NBA`, `NAAC`, `NIRF`), autonomy, minority status, scholarship/support, and hostel/facilities — strictly via explicit fact families (Section 3.5B).
3. **Unsupported (Must Remain Blocked):**
   - Rumour, reputation, unofficial rankings, subjective *"best"*, *"Tier-1"*, inferred affordability, inferred placement strength, future cutoff predictions, admission probability, arbitrary web claims, coaching-site rankings, and social-media claims.

**Safe Behavior on Unsupported Queries:** Return explicit neutral limitation wording in Tamil/English (*"Current governed evidence does not establish this; please check official TNEA/institution disclosures."*) without inventing facts.

---

## 3.3 Source Provenance Contract

Every retrievable knowledge item must preserve full provenance (never stripped during chunking or prompt assembly):

| Field | Type / Format | Requirement |
|---|---|---|
| `knowledge_id` | Stable unique string | Required |
| `title` | Human-readable document/section title | Required |
| `source_type` | `OFFICIAL_BROCHURE \| GOVT_ORDER_OR_ACT \| DOTE_CIRCULAR \| CANONICAL_FAQ \| REVIEWED_GUIDE \| INSTITUTION_DISCLOSURE` | Required |
| `source_name` | Official document name | Required |
| `source_reference` | URL or canonical repo path | Required |
| `publisher` | e.g., `DoTE Chennai`, `Govt of Tamil Nadu`, `India Sudar (Reviewed)` | Required |
| `publication_date` | ISO date (`YYYY-MM-DD`) | Required |
| `year_classification` | `"YEAR_SCOPED" \| "TIMELESS_STATUTORY" \| "UNCLEAR_HELD"` | Required |
| `effective_year` | `number \| null` (`null` allowed **only** when `year_classification === "TIMELESS_STATUTORY"`) | Required |
| `retrieved_at` | ISO timestamp | Required |
| `verified_at` | ISO timestamp (`null` if unverified) | Required |
| `governance_status` | `"APPROVED" \| "PENDING_REVIEW" \| "HELD" \| "CONFLICTING" \| "STALE" \| "UNSUPPORTED"` | Required |
| `language` | `"ta" \| "en" \| "bilingual"` | Required |
| `topic` | Normalized topic tag | Required |
| `scope` | `PROCESS \| RESERVATION \| BRANCH_GUIDE \| GLOSSARY \| PRACTICAL_FACT` | Required |
| `official_or_explanatory` | `"OFFICIAL" \| "EXPLANATORY"` | Required |
| `supersedes` | `string \| null` (`knowledge_id` authoritatively replaced) | Optional |
| `expires_or_review_after` | ISO date (`YYYY-MM-DD`) | Required |
| `page_or_section` | Printed/PDF page or section identifier | Optional |

---

## 3.4 Knowledge Governance States & Retrieval Eligibility Matrix

### Explicit State Definitions
- **`APPROVED`**: Reviewed and verified; may enter retrieval and appear in Mentor factual responses according to its `scope` and `official_or_explanatory` label.
- **`PENDING_REVIEW`**: Candidate item awaiting verification; **must not** enter factual retrieval or be used as governed factual evidence. Escalation required if queried directly.
- **`HELD`**: Held due to unclear applicability, unclear year, or incomplete verification; **must fail closed** and **must not** be used as factual evidence. Escalation required.
- **`CONFLICTING`**: Two or more sources disagree for the same fact/entity/year/scope; **must not** silently choose a winner; excluded from factual retrieval and escalated for review.
- **`STALE`**: Past `expires_or_review_after` or superseded by a newer official cycle; **must not** be presented as current fact (may appear only as explicitly labeled historical evidence when allowed by year-scoped query).
- **`UNSUPPORTED`**: Unverified, subjective, or outside governed scope; **must never** enter governed retrieval.

### Deterministic Retrieval Eligibility Matrix

| State | Retrieve as factual evidence | May appear in Mentor factual responses | Can explain status | Escalation required | Limitation / status only |
|---|---|---|---|---|---|
| `APPROVED` | `YES` | `YES` (within scope) | `YES` | `NO` | `NO` |
| `PENDING_REVIEW` | `NO` | `NO` | `YES` | `YES` | `YES` |
| `HELD` | `NO` | `NO` | `YES` | `YES` | `YES` |
| `CONFLICTING` | `NO` | `NO` | `YES` | `YES` | `YES` |
| `STALE` | `NO` for current claims (`YES` only if explicitly labeled historical & allowed by scope) | Historical-labeled only | `YES` | Conditional (if current claim requested) | `YES` for current |
| `UNSUPPORTED` | `NO` | `NO` | Limited limitation text only | `NO` | `YES` |

---

## 3.5 Source-Year Semantics

An unknown or unclear source year **must never** be treated as automatically timeless:
- **Genuine Timeless Material (`TIMELESS_STATUTORY`)**: Allowed **only** when the source is explicitly non-year-bound (e.g., enduring statutory Act text or timeless conceptual branch/glossary overview) and has been reviewed and classified as timeless.
- **Unknown / Unclear Year (`UNCLEAR_HELD`)**: Must be assigned `PENDING_REVIEW` or `HELD` and **must not** support current factual claims.
  - *Example:* Counselling schedule with no identifiable year → `HELD`.
  - *Example:* Fee document with unclear academic year → `HELD`.
  - *Example:* Statutory 7.5% Act text explicitly reviewed as enduring → `TIMELESS_STATUTORY` (`APPROVED`).

---

## 3.5B Explicit Practical-Fact Families & Cross-Family Independence

Future governed practical evidence must **never** be overloaded under generic `COLLEGE_METADATA`. Each fact family carries explicit `entity_scope` (college or college+branch), `applicable_year`, `unit_or_value_type`, `provenance`, `governance_status`, and `current_or_historical` semantics:

1. **Institution Identity / Administrative:** `INSTITUTION_TYPE`, `DISTRICT`, `AFFILIATION`, `AUTONOMY_STATUS`, `MINORITY_STATUS` (college-level; year-scoped or reviewed-enduring; enum/string).
2. **Accreditation / Recognition:** `AICTE_STATUS`, `NBA_STATUS`, `NAAC_STATUS`, `NIRF_DATA` (college or programme-level; strictly year/validity-scoped; explicit status/grade/rank value).
3. **Financial:** `TUITION_FEE`, `SPECIAL_FEE`, `HOSTEL_FEE`, `SCHOLARSHIP_SUPPORT` (college/programme/quota-level; strictly academic-year-scoped; INR numeric or official category).
4. **Career Outcomes:** `PLACEMENT_PERCENTAGE`, `PLACED_COUNT`, `MEDIAN_PACKAGE`, `AVERAGE_PACKAGE` (college/programme-level; strictly reporting-year-scoped; `%`, integer count, or LPA INR; additional placement stats only when officially evidenced).
5. **Facilities / Support:** `HOSTEL_AND_FACILITIES` (separate evidence-backed family; college-level; year-scoped; never inferred from location or type).

### Cross-Family Independence (Hard Invariants)
- `INSTITUTION_TYPE` does **not** imply fee amount or affordability (`GOVERNMENT` does **not** imply "cheap").
- Accreditation (`AICTE`/`NBA`/`NAAC`/`NIRF`) does **not** imply placement quality.
- Placement statistics do **not** imply *"best college"*.
- `NIRF_DATA` does **not** automatically become a project ranking.
- `AUTONOMY_STATUS` does **not** imply `AFFILIATION` or accreditation.
- A missing fact does **not** imply `false` (unknown remains unknown).

---

## 3.6 Retrieval Contract

- **Query Inputs:** Minimized current question (`<= 280` chars) + bounded active workspace identifiers (`intent`, `language`, `year`, `round`, `community`, `quota`, `selectedCollegeCode`, `selectedBranchCode`).
- **Strictly Excluded:** Full student profile, raw 12th marks (`Maths/Physics/Chemistry`), full conversation history, full shortlist dump, cookies, or PII.
- **Required Filters:** `governance_status === "APPROVED"` (for factual evidence), `effective_year` matching requested year (or `TIMELESS_STATUTORY`), `topic`/`scope`, `language`, and `official_or_explanatory`.
- **Bounds:** `top_k <= 3` chunks; `max_retrieved_chars <= 1,500` chars.
- **No-Result Behavior:** If `0` chunks pass filters, return empty retrieval set and fail closed (`INSUFFICIENT_EVIDENCE` / neutral limitation) — unknown remains unknown.

---

## 3.7 Deterministic Bypass

Routing precedence remains strictly:
`BLOCKED / OUT_OF_SCOPE` → `DETERMINISTIC_ONLY` → `CANONICAL_GUIDANCE` → `RETRIEVAL (if needed)` → `LLM_EXPLANATION (if needed)` → `OUTPUT_VALIDATOR`.

Eligibility, cutoff calculation, canonical college/branch identity, governed historical marks, shortlist order, `HELD`/`NO_HISTORICAL_DATA` states, and blocked prediction/ranking requests never consume RAG or LLM tokens.

---

## 3.8 Citation & Evidence Presentation Contract

Responses must distinguish without exposing internal prompts/JSON:
1. **Governed site fact** (*"Historical evidence: 2025 provisional allotment minimum"*)
2. **Official retrieved source** (*"Official TNEA guidance · 2026 TNEA brochure, p. 12"*)
3. **Reviewed explanatory guidance** (*"General explanation (reviewed guide)"*)
4. **AI-generated explanation** (explicit AI disclosure + `tneaonline.org` verification note).

---

## 3.9 Freshness, Versioning & Strengthened Contradiction Handling

- Year-sensitive facts retain explicit `effective_year`; newer sources never overwrite historical year-scoped evidence (`2024`, `2025`, `2026` remain queryable by year).
- **Deterministic Contradiction Protocol (When Two Approved-Looking Sources Conflict):**
  1. Identify same `(fact_type / topic, entity_id, effective_year, scope)`.
  2. Detect incompatible values.
  3. Mark the conflicting fact or evidence group `CONFLICTING`.
  4. Exclude it immediately from factual retrieval.
  5. **Never** let the LLM pick a winner.
  6. Surface a bounded conflict/verification message directing the user to `tneaonline.org` / official institution records.
  7. Require explicit human review before any item returns to `APPROVED`.
- **Additional Conflict Cases:**
  - *Newer vs. older source:* A newer publication date alone must **not** silently resolve a conflict unless `supersedes` explicitly records authoritative replacement for the same year/scope.
  - *Official supersession:* Only an explicit `supersedes` link moves the prior item to `STALE` and keeps the successor `APPROVED`.
  - *Two equally current official sources:* Mark both `CONFLICTING`, exclude from retrieval, escalate.
  - *Unclear applicability:* Mark `HELD`, exclude from factual retrieval, escalate.

---

## 3.10 Multilingual Knowledge, Privacy & Prompt-Injection Defense

- **Multilingual:** Single canonical factual store; Tamil reviewed explanations (`EXPLANATORY`) and terminology mappings (`கட்ஆஃப் / Cutoff`, `இடஒதுக்கீடு / Reservation`) preserve exact numeric/year/scope parity; mixed Tanglish queries normalize to canonical topics.
- **Privacy:** Zero persistent student identity, zero long-term conversation memory, zero raw marks/PII in retrieval queries or logs, bounded non-PII diagnostic logs only.
- **Prompt-Injection Resistance:** Retrieved text is quoted untrusted `DATA`, never executable instructions; strict manifest allowlisting; HTML/instruction-marker sanitization; zero open web browsing.

---

## 3.11 Phased Corpus Acquisition & Tiny T07A Scope

| Phase | Scope & Source Types | Volume | Review Owner | Acceptance Gate |
|---|---|---|---|---|
| **Phase A (`M8-T07A`)** | 1. One current-year official TNEA counselling/choice-filling excerpt<br>2. One verified 7.5% Govt School Act/G.O. excerpt<br>3. One official TFC/certificate-verification instruction<br>4. One reviewed bilingual branch/counselling FAQ | `4` source groups (`~15–20` chunks) | Project Owner | Proves state matrix, provenance, year semantics, conflict protocol, deterministic precedence, and mock-only tests. **Excludes** historical cutoff values (deterministic) and statewide fee/placement/accreditation data. |
| **Phase B** | Bounded official TNEA brochure, TFC & reservation G.O.s | `5–10` docs | Owner + Domain Reviewer | Freshness, year-scoping, and contradiction tests pass |
| **Phase C** | Reviewed bilingual branch & parent glossary pack | `1` pack | Owner + Tamil Reviewer | Bilingual parity + zero unsupported claims |
| **Phase D** | Separately governed practical-fact manifests (Section 3.5B) | Manifest-bounded | Owner | Only after Phases A–C governance workflow is proven |

---

## 3.12 Mandatory Testing Contract (Required Before T07 Implementation Acceptance)

1. **Authority / Routing:** Canonical bypass; deterministic bypass; retrieval invoked only when needed.
2. **Governance States:** `APPROVED` retrieved; `PENDING_REVIEW`, `HELD`, `CONFLICTING`, and `UNSUPPORTED` excluded; `STALE` not used as current.
3. **Entity Isolation:** Wrong college, wrong branch, and wrong year do not leak into retrieval or output.
4. **Source-Year Behavior:** Exact source year preserved; unclear year marked `HELD` / `PENDING_REVIEW` and excluded from current claims; explicitly `TIMELESS_STATUTORY` source handled correctly.
5. **Contradiction Handling:** Two contradictory sources produce `CONFLICTING` / hold; LLM cannot resolve conflict itself.
6. **Evidence Behavior:** No-result stays no-result; source citation/provenance preserved; current vs. historical distinction enforced.
7. **Multilingual:** Tamil, English, and Tanglish queries/explanations preserve identical facts.
8. **Safety:** Prompt injection inside retrieved text is ignored; no unsupported synthesis; no ranking/prediction; provider-off and mock-only T07A work; AI-off deterministic product remains 100% functional.

---

## Part 4 — T06 Owner Sign-Off Dependency & `M8-T07A` Implementation Gate

- **`T06_OWNER_SIGNOFF_BLOCKS_T07A = NO`**: The unsigned T06 owner walkthrough (`docs/testing/m8_t06_owner_walkthrough.md`) remains mandatory before any real-student AI exposure or later pilot authorization, but does **not** block separately authorized mock-only `M8-T07A` engineering.
- **`T07A_IMPLEMENTATION_GATE`:** `M8-T07A` implementation may begin only when:
  1. This corrected T07 contract is independently accepted by Codex;
  2. Initial corpus remains tiny (`3–5` governed source groups, no historical cutoffs or statewide practical-fact ingestion);
  3. Implementation is strictly **mock-only / provider-off** (`0` live Gemini calls);
  4. Zero real-student data is used;
  5. Deterministic authority and AI-off resilience remain 100% preserved.
