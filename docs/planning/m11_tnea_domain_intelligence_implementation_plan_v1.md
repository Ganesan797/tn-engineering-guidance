# Milestone M11 — TNEA Domain Intelligence & Practical Decision Support (Implementation Plan V1)

- **Proposed Milestone ID:** `M11`
- **Milestone Plan Status:** `OWNER_ACCEPTED` (accepted `2026-12-22`, baseline doc commit `89b6ebde09870f8fa2a23bc06c4b80ccb9705a25`)
- **Milestone Execution Status:** `M11-T01 = OWNER_ACCEPTED` (`7913f24c19448309efb93b1b06ca1b761262c0e3`); `M11-T02 = OWNER_ACCEPTED` (`443c7001` / handover `1065237c`); `GATE_A = PASS` & `M11-T03 = OWNER_ACCEPTED` (`e1ef22c8` / handover `f268d7b0`); `M11-T04 = OWNER_ACCEPTED` (`94d7400b`, `ACCEPT_WITH_DOCUMENTED_VERIFICATION_LIMITATIONS`); **`M11-T04B-01 = OWNER_ACCEPTED` (`e0d8cecc`); `T04B-02/03/04 = READY_FOR_COMBINED_OWNER_ACCEPTANCE`** (`feat/m11-t04b-college-intelligence`, [Cycle 2 Verification](m11_t04b_cycle2_verification_v1.md)); Waves 2–3 & `M11-T05`–`M11-T07 = PLANNED / NOT_AUTHORIZED`
- **Owner Implementation Priority Decision (`2026-12-22`):** **P0 mandatory implementation requirement for all ten confirmed M11 gaps** (`GAP-01`, `GAP-02`, `GAP-03`, `GAP-04A`, `GAP-04B`, `GAP-05`, `GAP-06`, `GAP-07`, `GAP-08`, `GAP-09`). No gap may be deferred as an optional enhancement; M11 acceptance requires verified closure of all ten gaps. Original T01 diagnostic severity ratings (`3` P0, `6` P1, `1` P2) and frozen T01 evaluation evidence are preserved unchanged for historical traceability.
- **Document Date:** `2026-12-22`
- **Verified Repository Baseline (`origin/main`):** `5c8934407d99f8b509520ca35513423257324295`
- **Authoritative Product Contracts:** [Product Mission](../product/product_mission.md), [Student Journey V1](../product/student_journey_v1.md), [Student Input & Output V1](../product/student_input_output_v1.md), [Guidance Delivery Responsibility Model](../product/guidance_delivery_responsibility_model_v1.md), [M5 Contract Spec](m5_contract_spec_v1.md), [M8 Competitor & AI Guidance Review](m8_competitor_ai_guidance_review_v1.md), [M10 Final Conversation Acceptance Report](m10_final_conversation_acceptance_report_v1.md).

---

## 1. Background, Objective & Non-Interruption Boundaries

Recent pilot feedback (including adult reviewer and mentor walkthrough observations) confirmed that while the existing AI Mentor handles general engineering awareness and foundational questions effectively, students and parents frequently ask **high-stakes, TNEA-specific practical questions** — such as side-by-side college and branch comparisons, regular vs. aided vs. self-supporting (`SS`) programme distinctions, 7.5% Government School Quota rules and multi-round cutoffs, upward movement / sliding mechanics, scholarships and affordability, and shortlist choice-order sanity checks.

**Objective:** Extend the existing Tamil-first educational awareness and conversational guidance capabilities into deeper, evidence-backed TNEA counselling decision support **without** weakening deterministic authority, privacy boundaries, or student-led decision-making.

**Non-Interruption Boundaries:**
- `M11` has an **owner-accepted milestone plan** (`MILESTONE_PLAN_STATUS = OWNER_ACCEPTED`), while execution remains **`NOT_AUTHORIZED`** (`IMPLEMENTATION_STATUS = NOT_STARTED`). It is **not** the active implementation milestone.
- `M11` must **not** interrupt, delay, or reopen:
  - the existing restricted Render pilot (`https://tn-guidance-pilot.onrender.com/`),
  - outstanding M7 Wave 1 / Wave 2 student validation and `SF-06` closure gates ([Wave 2 Plan](m7_wave_2_implementation_plan_v1.md)),
  - M10 final owner walkthrough closure ([M10 Final Report](m10_final_conversation_acceptance_report_v1.md)), or
  - NGO engagement activities.
- **Separate Future Workstreams (Out of Scope for M11):** Google Cloud feasibility / hosting migration and multi-domain educational expansion (non-engineering streams) remain separate future workstreams and must not be folded into M11.

---

## 2. Mandatory Product & Governance Principles

Every M11 task must preserve all twelve non-negotiable product invariants:

1. **Tamil-first, zero-knowledge educational guidance:** First-time and rural Class 12 students remain the primary audience, with full Tamil and English parity and natural Tanglish comprehension.
2. **Student-led decision-making:** Students own every filter, shortlist addition, and preference order. The platform never ranks colleges, assigns Safe/Target/Dream labels, or dictates choice order.
3. **Deterministic admission and eligibility authority:** All cutoff calculations, eligibility predicates, historical allotment lookups, and shortlist audits execute deterministically in TypeScript engines.
4. **AI explains; it does not decide or predict admissions:** The LLM may explain governed data, official procedures, and educational trade-offs; it never predicts future cutoffs, guarantees seats, or overrides deterministic outputs.
5. **No fabricated claims:** Zero fabricated cutoffs, placement percentages, salary packages, fee figures, hostel details, or unverified institutional attributes.
6. **Strict privacy boundary:** Restricted personal admission inputs (raw student marks, cutoff, community, or personal identifiers) must never be sent to external LLM providers or leaked in GET URLs or logs.
7. **Official sources govern factual answers:** Factual rules, concessions, fees, and allotment numbers derive strictly from `tneaonline.org` Information Brochures, DoTE / TN Government Orders (G.O.s), Anna University curricula, and governed SHA-256 verified datasets.
8. **Competitors and forums for question discovery only:** Third-party portals (`tneahelp.in`, `tneaguide.in`, etc.) and public forums (`r/TamilNadu`, `r/Indian_Academia`, YouTube Q&A) may be inspected **solely** to identify authentic student questions and phrasing patterns — never as factual or RAG sources.
9. **Academic-year applicability and source traceability:** Every factual record and procedural card carries explicit academic-year applicability, round/quota scope, and official citation/locator metadata.
10. **Preserve unknown and held-data states:** Missing, unpublished, or held college/programme data must remain explicitly `UNKNOWN` or `HELD` (fail-closed) rather than guessed or filled by an LLM.
11. **Reuse existing architecture and knowledge infrastructure:** Extend existing `src/mentor/`, `src/m5/`, `src/content/`, and `src/ui/` modules without introducing new frameworks, databases, or paid dependencies.
12. **Preserve existing student-facing functionality:** Zero regression to existing offline/deterministic tools, cutoff calculator, Choice Planner, shortlist exports, orientation videos, Q&A catalogue, or optional voice input.

---

## 3. Execution Governance & Task Dependencies

M11 follows the project's established single-cycle task workflow:

> **One documented task → owner authorization → implementation → self-review → verification → documentation → commit → owner acceptance → next task.**

- Do not introduce unnecessary intermediate review cycles inside an authorized task.
- **`M11-T01` is a mandatory evidence gate:** It must establish confirmed capability gaps and authoritative source coverage **before** finalizing implementation scope for `M11-T02` through `M11-T06`.
- Actual real-student validation under `M11-T07` requires separate explicit owner authorization and privacy/minors clearance.

### Task Sequence & Dependency Map

| Task ID | Title | Depends On | Primary Output | Status |
| --- | --- | --- | --- | --- |
| `M11-T01` | Domain Research and Baseline Assessment | Owner authorization of M11-T01 | 40-turn multilingual domain benchmark + baseline gap report | `OWNER_ACCEPTED` |
| `M11-T02` | Official TNEA Knowledge Enrichment | `M11-T01` (OWNER_ACCEPTED) | Verified bilingual procedural, financial, eligibility & post-allotment knowledge cards (`K01`–`K12`, [T02 Verification](m11_t02_verification_v1.md)) | `OWNER_ACCEPTED` (`443c7001`, P0) |
| `M11-T03` | Governed Admission Data Integration | `M11-T01` (OWNER_ACCEPTED) | Deterministic multi-year/multi-round/7.5% retrieval, general held-data governance & Gate A PASS ([T03 Verification](m11_t03_verification_v1.md)) | `OWNER_ACCEPTED` (`e1ef22c8`, P0) |
| `M11-T04` | College and Branch Comparison | `M11-T02`, `M11-T03` (OWNER_ACCEPTED) | Neutral evidence-backed college/branch comparison (`C01`–`C07`, D1–D5 generalized, [T04 Verification](m11_t04_verification_v1.md)) | `OWNER_ACCEPTED` (`94d7400b`, with documented limitations) |
| `M11-T04B` | College Intelligence and Institutional Knowledge Enrichment | `M11-T04` (OWNER_ACCEPTED) | `T04B-01` accepted (`e0d8cecc`); Wave 1 (`25` profiles), branch/career enrichment (`98.16%` allotments), Mentor integration ([Cycle 2 Verification](m11_t04b_cycle2_verification_v1.md)) | `CYCLE_2_READY_FOR_OWNER_ACCEPTANCE` (Waves 2–3 pending) |
| `M11-T05` | Practical Counselling Decision Support | `M11-T02`, `M11-T03`, `M11-T04B` (recommended) | Situation-specific counselling guidance, affordability awareness, shortlist/order review & pathway awareness | `PLANNED / NOT_AUTHORIZED` |
| `M11-T06` | Integrated AI Student Experience | `M11-T04`, `M11-T04B`, `M11-T05` (OWNER_ACCEPTED) | Unified integration into AI Mentor, Q&A catalogue, contextual follow-ups & deterministic tools | `PLANNED / NOT_AUTHORIZED` |
| `M11-T07` | Acceptance and Student Validation | `M11-T06` (OWNER_ACCEPTED) | Integrated domain/multilingual acceptance report, regression & mobile checks, owner gate (student validation separate) | `PLANNED / NOT_AUTHORIZED` |

---

## 4. Detailed Task Contracts (`M11-T01` – `M11-T07`)

### M11-T01 — Domain Research and Baseline Assessment

- **Objective:** Establish an evidence-backed inventory of authentic TNEA student and parent domain questions, audit current Mentor and deterministic tool capabilities against them, verify official primary sources, and lock a 40-turn multilingual benchmark that defines confirmed gaps.
- **Feedback or requirement addressed:** Pilot feedback indicating that the AI Mentor handles generic engineering questions well but needs deeper accuracy and practical usefulness on TNEA-specific counselling, comparison, quota, and procedural questions.
- **Scope:**
  - Research authentic question patterns from public TN student forums, Q&A threads, competitor question categories (question discovery only), and prior M7/M8/M10 feedback.
  - Audit existing `src/mentor/`, `src/m5/`, `src/content/`, and Q&A knowledge coverage to distinguish already-solved topics from genuine gaps.
  - Verify official primary source availability (`tneaonline.org` Information Brochure, TN G.O.s, DOTE circulars, Anna University R2025 syllabi, governed 2024–2026 allotment datasets).
  - Author and freeze a 40-turn multilingual domain benchmark (Tamil, English, and Tanglish; single-turn and multi-turn) with rubric and expected factual/boundary criteria.
  - Record baseline performance and confirmed gaps to guide `M11-T02`–`M11-T06`.
- **Out-of-scope items:** Any production code edits, RAG implementation, UI changes, dataset ingestion, or live deployment.
- **Dependencies:** Owner authorization to begin `M11-T01` (must not interrupt active pilot or M7 `SF-06`).
- **Authoritative inputs:** `docs/product/product_mission.md`, `docs/planning/m8_competitor_ai_guidance_review_v1.md`, `docs/planning/m10_final_conversation_acceptance_report_v1.md`, `docs/planning/m7_wave_2_5student_feedback_report_v1.md`, official `tneaonline.org` documents, and existing codebase (read-only).
- **Expected deliverables:**
  - Frozen 40-turn multilingual domain benchmark file + schema (`docs/planning/m11_domain_benchmark_v1.json`).
  - Baseline assessment, source-verification table, and confirmed gap report (`docs/planning/m11_t01_baseline_gap_report_v1.md`).
- **Verification methodology:** Benchmark schema validation, source-traceability audit (zero competitor/forum facts used as answers), and baseline replay against current `main` (deterministic/offline first; authorized owner-only live Gemini baseline only if explicitly authorized).
- **Measurable acceptance criteria:**
  - 40 realistic turns covering all 7 core TNEA domain clusters (comparisons, SS/Regular/Aided, multi-round/7.5% cutoffs, upward movement/TFC, fees/scholarships, eligibility/certificates, shortlist/choice-order).
  - Language balance: **20 Tamil, 12 English, and 8 Tanglish** turns.
  - Educational usefulness scoring rubric defined **before** baseline evaluation.
  - Actual historical dataset coverage verified during `M11-T01`.
  - 100% of factual reference answers mapped to an official primary source or explicit `UNKNOWN / ESCALATE_TO_OFFICIAL` boundary.
  - Every proposed gap in `M11-T02`–`M11-T06` linked to concrete baseline failure evidence.
- **Owner acceptance gate:** Owner reviews and accepts the 40-turn benchmark and confirmed gap list before authorizing `M11-T02` or `M11-T03`.
- **Expected student outcome:** Ensures subsequent engineering effort targets real, high-impact Tamil Nadu student confusion rather than assumed or generic problems.

---

### M11-T02 — Official TNEA Knowledge Enrichment

- **Objective:** Extend the verified bilingual knowledge collection to close confirmed procedural, scholarship, financial, eligibility, and post-allotment knowledge gaps identified in `M11-T01`.
- **Feedback or requirement addressed:** Confirmed `M11-T01` gaps in TNEA counselling rules, financial aid/concessions, certificate/eligibility edge cases, and post-allotment reporting procedures.
- **Scope:**
  - Author verified Tamil and English knowledge entries grounded strictly in official `tneaonline.org` Information Brochures and TN G.O.s covering confirmed gaps (e.g., Upward Movement & Sliding mechanics, Accept & Join vs. Accept & Upward vs. Decline, TFC reporting & fee transfer/refund rules, 7.5% G.O. 221 fee coverage, First Graduate / Post-Matric / AICTE TFW / Pudhumai Penn / Tamil Pudhalvan eligibility boundaries, CBSE/ISC normalization, Nativity vs. 8–12 TN study proof, improvement marks, supplementary counselling, and special reservations).
  - Attach explicit academic-year applicability (`applicableYear`), official source citation, and review status metadata to every entry.
  - Integrate new entries into existing deterministic FAQ/knowledge retrieval paths (`src/mentor/knowledge-retriever.ts`, `src/mentor/faq-registry.ts`, or shared Q&A store) without replacing the architecture.
- **Out-of-scope items:** Unverified private college fee tables, live/unannounced counselling dates, unofficial forum advice, or external web scraping.
- **Dependencies:** `M11-T01` (`OWNER_ACCEPTED`).
- **Authoritative inputs:** `M11-T01` confirmed gap report, official TNEA Information Brochure, TN Government Orders, DOTE circulars, and existing governed knowledge contracts (`docs/planning/m8_t07_governed_knowledge_contract_v1.md`).
- **Expected deliverables:**
  - Enriched bilingual official knowledge entries with source citations and year tags.
  - Focused unit tests validating retrieval, citation preservation, year scoping, and fail-closed behavior for unpublished dates/amounts.
- **Verification methodology:** Automated deterministic retrieval tests, source-citation completeness audit, strict TypeScript check, and full serial regression suite.
- **Measurable acceptance criteria:**
  - 100% of `M11-T01` confirmed procedural/financial/eligibility gaps have verified Tamil and English coverage or an explicit official-escalation rule.
  - 100% of entries include academic-year applicability and primary source citation; 0 fabricated fee figures or unannounced dates.
  - 100% pass on focused knowledge tests, strict typecheck, and full offline regression suite.
- **Owner acceptance gate:** Owner reviews bilingual accuracy (especially natural Tamil clarity and official G.O. fidelity) and accepts `M11-T02`.
- **Expected student outcome:** Students and parents receive clear, accurate, jargon-free answers to high-stakes TNEA procedural, scholarship, and eligibility questions in Tamil or English, with direct official links when verification is required.

---

### M11-T03 — Governed Admission Data Integration

- **Objective:** Improve deterministic retrieval and structured presentation of governed 2024–2026 historical admission records for the AI Mentor so college, branch, year, category, quota (General & 7.5%), and round (`R1`/`R2`/`R3`/`ALL`) semantics are surfaced accurately without hallucination.
- **Feedback or requirement addressed:** Reviewers and students expecting cutoff-aware, multi-year, and 7.5% multi-round historical insights directly in Mentor explanations rather than dry refusals or incomplete single-round snippets.
- **Scope:**
  - Extend deterministic Mentor data-grounding adapters to query our existing governed `HISTORICAL_OBSERVATIONS` (300 colleges, 2,628 offerings, 2024–2026, General & 7.5%, R1–R3) cleanly.
  - Support structured multi-year trend summaries (2024 → 2025 → 2026) and nearby observed historical cutoff listings (high-to-low around a user-stated mark, defaulting to `ALL` rounds for 7.5% quota consistent with Choice Planner).
  - Preserve strict privacy: student cutoff/community remain request-scoped and are handled deterministically server-side — never sent to external LLM prompts or persisted in session state.
  - Preserve explicit `DERIVED_PROVISIONAL_ALLOTMENT_MINIMUM_MARK` labeling, non-guarantee disclaimers, and fail-closed `HELD`/`UNKNOWN` handling for missing pairs.
- **Out-of-scope items:** Admission probability scoring, Safe/Target/Reach bands, predicting 2027 cutoffs, ingesting new unapproved datasets, or sending raw student marks to Gemini.
- **Dependencies:** `M11-T01` (`OWNER_ACCEPTED`).
- **Authoritative inputs:** `src/m5/historical-data.ts`, `src/m5/comparison-engine.ts`, `docs/planning/m5_contract_spec_v1.md`, `docs/planning/m5_derived_methodology_spec_v1.md`, and `M11-T01` gap report.
- **Expected deliverables:**
  - Deterministic Mentor admission-data retrieval/grounding helper(s) and validator updates.
  - Focused regression tests covering multi-year trends, 7.5% multi-round semantics, held/unknown pairs, numerical exactness, and zero LLM PII leakage.
- **Verification methodology:** Automated numerical-fidelity assertions against `HISTORICAL_OBSERVATIONS`, provider-payload privacy spy tests, strict TypeScript check, and full serial regression suite.
- **Measurable acceptance criteria:**
  - 100% numerical fidelity (exact match to governed 2024–2026 dataset values, round labels, community, and quota; 0 fabricated or cross-quota mixed numbers).
  - 0% leakage of student cutoff/community into external LLM prompt payloads or GET URLs.
  - 100% fail-closed preservation of `HELD` / `UNKNOWN` offerings.
  - Full typecheck and serial regression suite PASS.
- **Owner acceptance gate:** Owner reviews deterministic data-grounding outputs and privacy/numerical test evidence and accepts `M11-T03`.
- **Expected student outcome:** Students asking cutoff-contextual or college-cutoff questions see accurate, clearly labelled past allotment records and trends alongside a clear non-guarantee explanation and a direct link to explore further.

---

### M11-T04 — College and Branch Comparison

- **Objective:** Enable structured, neutral, evidence-backed side-by-side comparisons of colleges and branches — including explicit Regular, Government-Aided, and Self-Supporting (`SS`) programme distinctions and look-alike campus disambiguation.
- **Feedback or requirement addressed:** Frequent student/parent questions comparing two colleges or two branches (e.g., *CEG Mech vs. CIT CSE*, *PSG Tech 2006 vs. PSG iTech 2377*, *Regular vs. Self-Supporting seats*) where generic text lacks concrete governed structure.
- **Scope:**
  - Build a structured, neutral comparison response contract combining governed college metadata (type, district, code, official website), multi-year historical cutoff context (via `M11-T03`), approved branch learning/curriculum focus, and Regular / Aided / Self-Supporting (`SS`) distinctions where officially documented.
  - Surface explicit look-alike campus disambiguation (e.g., CIT Chennai `1399` vs. CIT Coimbatore `2007`, PSG Tech `2006` vs. PSG iTech `2377`).
  - Include a concise, practical "What to verify independently" checklist (placements, hostel, labs, exact current fee circular) for every attribute not present in governed data.
  - Strictly forbid ranking, declaring a "winner," or claiming unverified placement/fee superiority.
- **Out-of-scope items:** College rankings, student-review aggregation, placement-rate comparisons, or unverified fee-amount claims.
- **Dependencies:** `M11-T02` (`OWNER_ACCEPTED`) and `M11-T03` (`OWNER_ACCEPTED`).
- **Authoritative inputs:** Governed 300-college metadata, `M11-T02` official SS/Regular/Aided knowledge cards, `M11-T03` historical retrieval, and existing M4 approved branch profiles.
- **Expected deliverables:**
  - Structured bilingual college-vs-college and branch-vs-branch comparison builder & Mentor routing integration.
  - Focused tests covering multi-college comparisons, SS/Regular/Aided explanations, look-alike disambiguation, neutral non-ranking invariants, and unknown-fact honesty.
- **Verification methodology:** Automated neutrality & non-ranking checks, numerical/identity fidelity tests across Tamil/English/Tanglish queries, strict TypeScript check, and full serial regression suite.
- **Measurable acceptance criteria:**
  - 100% of governed attributes (college code, district, institution type, official URL, historical cutoffs) match governed sources exactly.
  - 0 ranking verdicts, 0 fabricated placement/fee claims, 100% look-alike campus disambiguation on known pairs.
  - Clear, scannable bilingual comparison layout verified on mobile (`360px`/`390px`) and desktop (`1440px`).
- **Owner acceptance gate:** Owner reviews representative Tamil and English comparison outputs and accepts `M11-T04`.
- **Expected student outcome:** Students and parents can compare two options calmly and objectively using verified facts and a clear checklist of what to inspect next, rather than relying on rumours or rankings.

---

### M11-T04B — College Intelligence and Institutional Knowledge Enrichment

- **Objective:** Extend the existing governed directory and `M11-T04` comparison engine with verified institutional intelligence across a prioritized 100-college cohort (3 cumulative waves: `25` → `50` → `100`) and deeper bilingual branch-career intelligence — without ranking colleges, creating Tier 1/Tier 2 labels, or introducing a parallel database/RAG/chatbot.
- **Full Research & Implementation Plan:** [`docs/planning/m11_t04b_college_intelligence_plan_v1.md`](m11_t04b_college_intelligence_plan_v1.md).
- **Dependencies:** `M11-T04` (`OWNER_ACCEPTED` at `94d7400bed5d4f45b4c7cdd05001160e65d823ec`).
- **Scope:** Authoritative source collection (TNEA/DoTE, official college websites, NIRF, NAAC, NBA, official fee circulars, Anna University curricula), governed institutional profile contract with claim-level provenance/applicability/freshness, placement and fee cohort governance, branch/career enrichment for missing high-demand programme codes, and reusable integration into `buildCollegeBranchComparison()` and existing Mentor explanation paths.
- **Status:** `PLAN_READY_FOR_OWNER_REVIEW` (Planning only; full-scale ingestion and runtime implementation not yet authorized.)

---

### M11-T05 — Practical Counselling Decision Support

- **Objective:** Strengthen situation-specific counselling guidance covering affordability and scholarship awareness, student-owned shortlist and choice-order review (explaining deterministic Choice Auditor findings), and alternative educational pathway awareness when engineering options are constrained.
- **Feedback or requirement addressed:** Student and parent confusion during active counselling around choice-list ordering risks (especially Upward Movement inversions), budget/commute constraints, and practical alternatives when cutoffs or finances are tight.
- **Scope:**
  - Connect Mentor explanations cleanly to deterministic Choice Auditor warnings (look-alike college codes, duplicate branches, Upward Movement order-inversion cautions) without mutating or reordering the student's shortlist.
  - Provide structured affordability and day-scholar/commute-first guidance grounded in `M11-T02` official concession/scholarship frameworks (without fabricating college fee quotes).
  - Add calm, non-discouraging awareness of legitimate alternative pathways (e.g., Polytechnic/Diploma lateral entry, B.Sc./integrated programmes, skill-building) when a student expresses low-cutoff anxiety or doubts about engineering fit.
  - Provide clear escalation steps to `tneaonline.org`, TFCs, and `tneacare@gmail.com` for live portal, certificate, or schedule issues.
- **Out-of-scope items:** Automatic shortlist reordering, AI-generated choice lists, admission probability estimates, or counselling-date fabrication.
- **Dependencies:** `M11-T02` (`OWNER_ACCEPTED`) and `M11-T03` (`OWNER_ACCEPTED`).
- **Authoritative inputs:** Existing `src/m5/choice-auditor.ts`, `M11-T02` official procedural/financial knowledge, `M11-T03` historical retrieval, and frozen product mission boundaries.
- **Expected deliverables:**
  - Situation-specific counselling & shortlist-review explanation templates/policies in `src/mentor/`.
  - Focused tests covering shortlist-immutability, Choice Auditor explanation accuracy, affordability/scholarship honesty, alternative pathway tone, and official escalation.
- **Verification methodology:** Automated shortlist-immutability & boundary tests, Tamil/English tone and clarity checks, strict TypeScript check, and full serial regression suite.
- **Measurable acceptance criteria:**
  - 0 unauthorized shortlist mutations or AI-imposed choice orderings.
  - 100% accuracy in explaining deterministic Choice Auditor warnings and Upward Movement mechanics.
  - Respectful, encouraging, gender-neutral Tamil and English phrasing for low-cutoff and budget-constrained scenarios.
- **Owner acceptance gate:** Owner reviews decision-support scenarios (including Choice Auditor explanations and budget/low-cutoff dialogues) and accepts `M11-T05`.
- **Expected student outcome:** Students make calmer, safer counselling choices—understanding why their own preference order matters, what financial support options exist, and what practical next step to take.

---

### M11-T06 — Integrated AI Student Experience

- **Objective:** Cohesively integrate `M11-T02`–`M11-T05` into the existing bilingual AI Mentor, Q&A catalogue, contextual follow-up suggestions, and deterministic site-action bridges so students experience one seamless, uncluttered workflow on mobile and desktop.
- **Feedback or requirement addressed:** Ensures new domain knowledge and comparison/decision-support capabilities are discoverable both inside AI Mentor conversations and in self-serve Q&A / deterministic tools, including typed and optional voice input.
- **Scope:**
  - Wire new verified TNEA procedural/financial Q&As into the existing bilingual Q&A catalogue and contextual follow-up suggestion selector.
  - Ensure all new Mentor domain intents emit accurate, allowlisted `MentorSiteAction` buttons (e.g., opening Choice Planner with matching district/branch/quota filters, opening specific governed college profiles, or opening relevant Q&A guides) without silent filter mutation.
  - Verify compatibility with `VOICE-04A` Tamil-English aliases and `VOICE-04B` optional voice composer (preserving default-OFF / feature-flagged behavior and manual Send only).
  - Verify response conciseness, mobile readability (`360px`/`390px`/`1440px`), and truthful provenance badges (`VERIFIED`, `REVIEWED_EDUCATIONAL`, `DETERMINISTIC`, `AI-assisted`, `FALLBACK`).
- **Out-of-scope items:** Broad website redesign, new UI frameworks, enabling public student AI access, or changing hosting/quota infrastructure.
- **Dependencies:** `M11-T04` (`OWNER_ACCEPTED`) and `M11-T05` (`OWNER_ACCEPTED`).
- **Authoritative inputs:** Integrated `M11-T02`–`M11-T05` outputs, existing `src/ui/m5-guidance-view.ts`, `src/mentor/`, and `docs/planning/m7_sf03_verification_v1.md`.
- **Expected deliverables:**
  - Integrated Mentor + Q&A + contextual follow-up + deterministic action bridges.
  - Real-browser responsive layout checks (`360px`, `390px`, `1440px`) in Tamil and English.
  - Updated focused integration tests and full serial regression pass.
- **Verification methodology:** Automated end-to-end integration tests, headless Chrome responsive/accessibility/touch-target checks (`min-height: 44px`, zero horizontal overflow), strict TypeScript check, and full serial regression suite.
- **Measurable acceptance criteria:**
  - All new domain flows work seamlessly across text and voice-normalized inputs with 0 broken action links and 0 silent filter mutations.
  - Zero horizontal overflow and full touch-target/keyboard accessibility at `360px`, `390px`, and `1440px` in Tamil and English.
  - Truthful provenance badges verified across 100% of response paths.
- **Owner acceptance gate:** Owner reviews integrated desktop and mobile flows and accepts `M11-T06`.
- **Expected student outcome:** Students move smoothly between asking domain questions in Tamil/English/Tanglish, browsing structured Q&As, and exploring governed colleges/cutoffs without friction or visual clutter.

---

### M11-T07 — Acceptance and Student Validation

- **Objective:** Conduct formal end-to-end domain accuracy evaluation, multilingual conversational evaluation, full regression testing, and mobile verification against the frozen `M11-T01` 40-turn benchmark and existing M10/SF regression gates, culminating in an owner acceptance decision.
- **Feedback or requirement addressed:** Provides objective, non-synthetic-inflated evidence that M11 achieves high-stakes factual/numerical accuracy and genuine educational usefulness before any controlled rollout.
- **Scope:**
  - Execute the frozen 40-turn multilingual `M11-T01` benchmark (plus held-out unseen variations) using authorized owner-only evaluation paths and score against the Milestone Acceptance Criteria (Section 5).
  - Re-verify M10 conversational invariants, VOICE-04A/04B/05B safety invariants, M5/M6/M7 deterministic regressions, strict TypeScript, and `npm run check:docs`.
  - Perform mobile usability and accessibility verification (`360px`, `390px`, `1440px`) in Tamil and English.
  - Preserve sanitized evaluation evidence (zero credentials, zero raw student PII) and submit a formal M11 acceptance report for owner decision.
  - **Separate Gate:** Actual real-student validation (e.g., supervised school/NGO sessions) remains **separately authorized** and is never conflated with synthetic owner-only evaluation.
- **Out-of-scope items:** Automatic production publication, enabling public student Gemini access without separate privacy/minors clearance, or silently starting an M12 cycle.
- **Dependencies:** `M11-T06` (`OWNER_ACCEPTED`).
- **Authoritative inputs:** Frozen `M11-T01` 40-turn benchmark, frozen M10 benchmark (`948ea2aab841c2d87351bf8bb42241906cc123ba`), and Section 5 Milestone Acceptance Criteria.
- **Expected deliverables:**
  - Final M11 evaluation and acceptance report (`docs/planning/m11_final_acceptance_report_v1.md`) with sanitized evidence.
  - Updated project control records (`PROJECT_STATUS.md`, `docs/planning/current_execution_plan.md`) reflecting owner decision.
- **Verification methodology:** Independent rubric scoring across all 40 benchmark turns + held-out probes, full serial offline regression suite (`npm test -- --test-concurrency=1`), strict TypeScript (`npm run typecheck`), `npm run check:docs`, and real-browser mobile checks.
- **Measurable acceptance criteria:** All Section 5 Milestone Acceptance Criteria met with zero critical factual, numerical, or privacy failures.
- **Owner acceptance gate:** Explicit owner decision (`ACCEPT`, `ACCEPT_WITH_DOCUMENTED_LIMITATIONS`, or `HOLD`) after reviewing the final M11 report and performing an owner walkthrough; separate explicit authorization required before any real-student validation or deployment.
- **Expected student outcome:** Confirmed, trustworthy, accurate Tamil-first TNEA domain guidance ready for separately authorized student validation.

---

## 5. Milestone-Level Measurable Acceptance Criteria

> **Non-Compensation Rule (Mandatory):** High-stakes factual, procedural, numerical, and privacy accuracy are **mandatory hard pass/fail gates**. A high conversational tone or educational-usefulness score **must never** compensate for an incorrect TNEA rule, wrong cutoff number, fabricated fee/placement figure, or privacy leak.

### Owner Acceptance Clarifications (2026-12-22)

1. **Benchmark distribution:** Proposed 40-turn benchmark distribution is **20 Tamil, 12 English, and 8 Tanglish**.
2. **Pre-baseline rubric:** Define the educational usefulness scoring rubric **before** baseline evaluation.
3. **Scoped continuity check:** Conversation continuity requirements apply to **explicitly evaluated context-retention cases**.
4. **Relevant next steps:** Practical next-step guidance is required **where relevant to the student's question**.
5. **Mandatory hard gates:** High-stakes factual and numerical accuracy remain **mandatory hard gates**.
6. **Dataset coverage check:** Actual historical dataset coverage must be **verified during `M11-T01`**.

| Dimension | Hard Gate / Target Threshold | Verification Method |
| --- | --- | --- |
| **1. Procedural accuracy** | **100%** accuracy on tested TNEA counselling, Upward Movement, TFC, 7.5% quota, scholarship, and eligibility rules; **0** fabricated dates or unsupported rules; explicit escalation to `tneaonline.org` / TFC when unpublished. | Scored against official TNEA Brochure & TN G.O.s across the 40-turn `M11-T01` benchmark + held-out probes. |
| **2. Numerical fidelity** | **100%** exact match to governed 2024–2026 allotment records (cutoff, year, round, community, quota, college code); **0** silent numeric edits or cross-quota/cross-metric confusions (e.g., rank vs. cutoff). | Automated deterministic assertions + manual audit of every numeric token in evaluated outputs. |
| **3. Educational usefulness** | **≥ 90%** of benchmark scenarios (≥ 36/40 turns, and 100% of core journeys) clearly advance student understanding and decision clarity without overwhelm or jargon (rubric defined before baseline evaluation). | Pre-defined scoring rubric applied to the frozen 40-turn benchmark (20 Tamil, 12 English, 8 Tanglish). |
| **4. Tamil, English & Tanglish quality** | Natural, respectful, gender-neutral Tamil (zero `தம்பி`/`தங்கை`, zero machine-translated stiffness, zero foreign-script leakage on critical turns); full Tamil/English parity; accurate Tanglish intent recognition. | Bilingual human/owner review + automated Tamil regression checks. |
| **5. Conversation continuity** | **100%** retention of active branch/college/comparison context across **explicitly evaluated context-retention cases** (multi-turn follow-ups and explicit topic corrections/negations), with **0** silent filter leakage or stale-state regressions. | Multi-turn context-retention benchmark cases + M10 / SF-01 regression suite. |
| **6. Practical next-step guidance** | Concrete, student-owned next step (allowlisted tool action, verification checklist, or official portal link) provided **where relevant to the student's question**, with **0** ranking verdicts or admission guarantees. | Action-contract validator tests + rubric check. |
| **7. Privacy** | **0** leaks of student marks, cutoff, community, or personal identifiers to external LLM payloads, GET URLs, or server logs; **0** audio/transcript persistence. | Provider-payload spy tests, M5 privacy regression tests, and log/secret scans. |
| **8. Factual grounding** | **100%** truthful provenance badges; **0** fabricated college placements, fees, or facilities; **100%** fail-closed preservation of `HELD` and `UNKNOWN` records. | Validator tests + benchmark factual audit. |
| **9. Existing functionality regression** | **100% PASS** on full serial offline regression suite (`npm test -- --test-concurrency=1`), strict TypeScript (`npm run typecheck`), `npm run check:docs`, and real-browser mobile audits (`360px`/`390px`/`1440px`). | Automated CI/local serial execution on integrated candidate. |
| **10. Owner acceptance & student validation** | Explicit owner acceptance after walkthrough; **separate** explicit owner authorization required for real-student validation (synthetic owner-only evaluation must never be represented as real-student validation). | Recorded owner decision in `PROJECT_STATUS.md` and `docs/planning/m11_final_acceptance_report_v1.md`. |

---

## 6. Relationship to Active Priorities & Separate Future Workstreams

- **Active Priorities (Unchanged):** Existing restricted Render pilot stability, M10 final owner walkthrough, M7 Wave 2 `SF-06` closure (when authorized), student validation, and NGO engagement remain ahead of `M11`.
- **Planned Future Enhancement (`M11`):** `MILESTONE_PLAN_STATUS = OWNER_ACCEPTED` (`2026-12-22`), `MILESTONE_EXECUTION_STATUS = NOT_AUTHORIZED`, `IMPLEMENTATION_STATUS = NOT_STARTED` until explicitly authorized by the owner starting with `M11-T01`.
- **Separate Future Workstreams (Not Part of M11):**
  - Google Cloud feasibility / infrastructure evaluation.
  - Multi-domain educational expansion beyond Tamil Nadu Engineering Admissions (TNEA).
