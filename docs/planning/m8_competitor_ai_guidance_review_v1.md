# M8-T03 — Competitor & Conversational Guidance Review (v1 — Corrected)

**Milestone:** M8 — State-Aware AI Mentor
**Task:** M8-T03 — Competitor & Conversational Guidance Review (Codex HOLD Correction Pass)
**Observation Date:** 2026-11-29
**Scope:** Research and T04 contract-definition update only. Zero product code edits, zero Gemini calls, zero Mentor UI implementation, no merge to `main`.

---

## 1. Exact Repository & Baseline State

- `CURRENT_MAIN_SHA`: `5fedcf38c8423ebbd109ac11822cf01e93a73b87` (`origin/main`)
- `T03_REPORT_BASELINE`: `e31cd0fd1121d47d00001aabb60cd6680a23c0e9` (initial M8-T03 commit on `m8-state-aware-mentor`)
- `BRANCH`: `m8-state-aware-mentor`
- `WORKTREE_BEFORE_EDIT`: `CLEAN`
- **Prerequisite Reports Verified Present:**
  - `docs/planning/m8_ai_baseline_and_gap_report_v1.md` (`M8-T01 = ACCEPTED`)
  - `docs/planning/m8_provider_cost_and_capacity_v1.md` (`M8-T02 = technically/cost feasible; real-student provider compliance unresolved`)
- **Existing Product Reference:** `docs/product/pre_llm_product_differentiation_review_v1.md` establishes that third-party portals (`tneacolleges.com`, `tneahelp.in`) are competitive references only and must never be used as production RAG sources, and defines our Booklet-First zero-knowledge differentiation.

---

## 2. Competitor Evidence Matrix (Strict Evidence Discipline)

Every claim in this matrix uses one of four explicit epistemic labels:
- `OBSERVED`: Directly observed in indexed page summaries / tool output on `2026-11-29`.
- `VERIFIED_PUBLIC_CLAIM`: Publicly advertised/stated on the platform's own indexed pages on `2026-11-29`, without independent runtime audit of internal behavior.
- `UNVERIFIED`: Not publicly established in the reviewed evidence on `2026-11-29`; not inferred.
- `INFERRED`: Analytical deduction clearly separated from observed fact.

| Platform | URL & Date Observed | Active Status | Primary Purpose & Visible Features | AI Capability | Language Support | Login / Statefulness | Monetization | Confidence / Evidence Basis |
|---|---|---|---|---|---|---|---|---|
| **Official TNEA Portal (DoTE Chennai / Anna University)** | `https://www.tneaonline.org/` (`2026-11-29`) | `OBSERVED` (Active) | Official registration, fee payment, certificate verification, rank lists, choice filling, tentative/provisional allotment, allotment order download, TFC/`tneacare@gmail.com` support | `OBSERVED`: No conversational AI chatbot | `OBSERVED`: Bilingual Tamil & English guidelines/circulars | `OBSERVED`: Official applicant login required for counselling workflow | `OBSERVED`: Government-run, non-commercial (official application fee only) | High (`OBSERVED` across `tneaonline.org` & official circulars, `2026-11-29`) |
| **TNEA Guide** | `https://tneaguide.in/` (`2026-11-29`) | `OBSERVED` (Active) | Counselling step-by-step guides, 500+ college directory, cutoff search/analysis, *"Know Your Cut Off & Counselling Schedule"*, TFC & school block info | `VERIFIED_PUBLIC_CLAIM`: Publicly advertises **"AI-Powered TNEA Assistant"** to answer queries and assist with choice filling (`UNVERIFIED`: multi-turn depth, personalization, stored state, grounding) | `OBSERVED`: English portal with Tamil video/outreach tips; AI Tamil/Tanglish depth `UNVERIFIED` | `UNVERIFIED` (public tools accessible; login/session persistence for AI assistant `UNVERIFIED`) | `VERIFIED_PUBLIC_CLAIM`: Legal/privacy disclosures reference **Google AdSense** display ads; paid upsells `UNVERIFIED` | High for public claims (`VERIFIED_PUBLIC_CLAIM` on `tneaguide.in`, `2026-11-29`); internal AI mechanics marked `UNVERIFIED` |
| **TNEA Help** | `https://tneahelp.in/` (`2026-11-29`) | `OBSERVED` (Active) | Login-less College Finder, multi-year cutoff database (2017–2025), Safe/Target/Reach choice-filling strategy, blogs/FAQs | `VERIFIED_PUBLIC_CLAIM`: Integrated **Ask TNEAhelp AI** in Tamil & English with **5 free AI questions per day** | `OBSERVED` / `VERIFIED_PUBLIC_CLAIM`: Tamil & English UI and AI Q&A; Tanglish handling `UNVERIFIED` | `OBSERVED`: Core College Finder requires no login; optional login / premium personalized review exists; **AI chat statefulness = `UNVERIFIED`** | `VERIFIED_PUBLIC_CLAIM`: Freemium (free finder + 5/day AI; **paid/premium** personalized Safe/Target/Reach choice-list review) | High for observed features (`2026-11-29`); chat statefulness explicitly `UNVERIFIED` |
| **TNEA Cutoff** | `https://tneacutoff.com/` (`2026-11-29`) | `OBSERVED` (Active) | 200-mark cutoff calculator, historical opening/closing cutoffs (400+ colleges), Safe/Realistic/Ambitious predictor, Tamil video guides | `OBSERVED`: Static calculators/predictors + video guides; conversational AI `UNVERIFIED` (none visibly advertised) | `OBSERVED`: English tools + Tamil video explanations | `UNVERIFIED` (public calculator/lookup without forced login observed; account state `UNVERIFIED`) | `UNVERIFIED` (free public web utility observed; private ad/counselling monetization `UNVERIFIED`) | Medium-High (`OBSERVED` on `2026-11-29`; unverified items explicitly marked `UNVERIFIED`) |
| **TNEA Colleges** | `https://tneacolleges.com/` (`2026-11-29`) | `OBSERVED` (Active) | Historical cutoff lookup, college/branch discovery, mark-based filtering and predictor-style categorization | `OBSERVED`: Filter/predictor UI; conversational AI `UNVERIFIED` (none visibly advertised) | `OBSERVED`: English web interface; Tamil UI coverage `UNVERIFIED` | `UNVERIFIED` | `UNVERIFIED` (free public web utility observed; ad/lead-gen details `UNVERIFIED`) | Medium-High (`OBSERVED` on `2026-11-29` & repo pre-LLM review) |

---

## 3. Detailed TNEA Guide (`tneaguide.in`) Assessment

- **Observed / Verified Public Capability (`2026-11-29`):**
  - `tneaguide.in` publicly advertises an **"AI-Powered TNEA Assistant"** alongside cutoff search/analysis, a 500+ college directory, *"Know Your Cut Off & Counselling Schedule"*, TFC centre info, and Google AdSense disclosures in its legal/privacy pages.
  - Prior draft claim that `tneaguide.in` has "no conversational AI" is **removed as inaccurate**.
- **Explicitly `UNVERIFIED` Aspects of `tneaguide.in` AI Assistant:**
  - **Multi-turn behavior:** `UNVERIFIED` (not established whether it supports single-turn Q&A or stateful multi-turn dialogue).
  - **Personalization:** `UNVERIFIED` (not established whether responses adapt to saved student profile/shortlist).
  - **Stored state:** `UNVERIFIED` (session/server persistence not publicly documented).
  - **Grounding & provenance:** `UNVERIFIED` (source citation, round/quota qualification, and fail-closed behavior cannot be verified externally).
  - **AI-specific monetization / quota caps:** `UNVERIFIED` (AdSense is documented on the site; whether the AI assistant has usage caps or paid tiers is `UNVERIFIED`).
  - **Cutoff semantics:** `UNVERIFIED` (whether the AI assistant distinguishes provisional allotment minimums from predicted cutoffs is not publicly established).

---

## 4. Detailed TNEAhelp (`tneahelp.in`) Assessment

- **OBSERVED PRODUCT BEHAVIOR (`2026-11-29`):**
  - Offers **Ask TNEAhelp AI** in **Tamil and English** with **5 free AI questions per day**.
  - Provides a **login-less College Finder** and multi-year cutoff lookup (2017–2025).
  - Offers optional login and **paid/premium personalized choice-list review** labeling colleges as **Safe / Target / Reach** against an applicant's mark.
- **Statefulness:** **`UNVERIFIED`**. Because optional login and personalized choice-list services exist on `tneahelp.in`, claiming the AI chat is stateless is unsupported without direct runtime inspection.
- **ARCHITECTURAL INFERENCE (Clearly Separated):**
  - Given the combination of free login-less search, a 5-question/day cap on AI Q&A, and paid Safe/Target/Reach choice-list reviews, the AI assistant appears positioned as a top-of-funnel Q&A aid rather than an offline-resilient, zero-prediction deterministic workspace companion (`INFERRED`).

---

## 5. Platform-Specific Historical Cutoff & Allotment Semantics

| Platform | Community / Category Exposed | Year Exposed | Round Exposed | Quota Exposed | Cutoff Source / Context | Historical vs Predictive Distinction | Actual Semantic Weakness (Platform-Specific) |
|---|---|---|---|---|---|---|---|
| **`tneaonline.org`** | `OBSERVED`: Yes (OC, BC, BCM, MBC, SC, SCA, ST) | `OBSERVED`: Yes (yearly official archives) | `OBSERVED`: Yes (Round 1–3/4 official schedules & allotments) | `OBSERVED`: Yes (General, 7.5% Govt School, Vocational, Special categories) | `OBSERVED`: Authoritative DoTE / Anna University primary tables & PDFs | `OBSERVED`: Strictly historical/official (no predictor) | Dense administrative PDFs across separate yearly pages; weak zero-knowledge explanation for first-time +2 students (`OBSERVED`) |
| **`tneaguide.in`** | `OBSERVED`: Yes (OC, BC, BCM, MBC, SC, SCA, ST) | `OBSERVED`: Multi-year historical lookup (`VERIFIED_PUBLIC_CLAIM`) | `OBSERVED`: Counselling round mapping (*"Know Your Cut Off & Counselling Schedule"*) | `UNVERIFIED` (7.5%/special quota parity in all tools not fully verified) | `UNVERIFIED` (references past TNEA cutoffs without verified row-level SHA/snapshot provenance) | `UNVERIFIED` (strategy guides use Dream/Realistic/Safe framing; exact tool-level label clarity `UNVERIFIED`) | Strategy content encourages Dream/Realistic/Safe framing (`OBSERVED`); row-level provenance and provisional-vs-final distinction `UNVERIFIED` |
| **`tneahelp.in`** | `OBSERVED`: Yes | `OBSERVED`: Multi-year (2017–2025) | `UNVERIFIED` (round-by-round filter granularity in public finder not fully verified) | `UNVERIFIED` | `VERIFIED_PUBLIC_CLAIM`: Claims official multi-year TNEA statistics; row-level snapshot provenance `UNVERIFIED` | `OBSERVED`: Explicitly converts historical closing cutoffs into **Safe / Target / Reach** bands | Predictive/band framing (*Reach: 5–15 marks above; Target: ±5; Safe: 10–20+ below*) and paid choice-list review encourage relying on heuristics rather than student-owned preferences (`OBSERVED`) |
| **`tneacutoff.com`** | `OBSERVED`: Yes (OC..ST) | `OBSERVED`: Multi-year | `OBSERVED`: Round 1–4 / Round 1–3 references | `OBSERVED`: General & 7.5% Govt School quota references in predictor ecosystem | `UNVERIFIED` (historical closing ranks/marks without verifiable manifest/snapshot provenance) | `OBSERVED`: Combines historical lookup with **Safe / Realistic / Ambitious** predictor | Predictive framing blurs historical minimum marks with future admission likelihood (`OBSERVED`) |
| **`tneacolleges.com`** | `OBSERVED`: Yes (OC..ST) | `OBSERVED`: Multi-year | `OBSERVED`: Round filters present | `OBSERVED`: General / 7.5% quota filter context present in predictor workflows | `UNVERIFIED` (lacks verifiable row-level manifest/snapshot IDs) | `OBSERVED`: Predictor-style categorization alongside historical filters | **Semantic weakness is not absence of community/round filters**, but **predictive categorization, unclear row-level provenance, and weak explanation** of provisional allotment minimums (`OBSERVED`) |

---

## 6. CURRENT Product Differentiation vs PLANNED M8 Differentiation

### CURRENT PRODUCT DIFFERENTIATION (Verified Present Today on `m8-state-aware-mentor` / `main`)
Only capabilities already implemented and verified in the repository (`docs/planning/m8_ai_baseline_and_gap_report_v1.md` & M7/M9 deliverables):
1. **Deterministic Eligibility & Routing:** Cutoff calculation, community/round/quota filtering, and canonical FAQ matching execute deterministically with zero LLM authority.
2. **Governed Provenance & Annual Decoupling:** Verified DoTE allotment CSVs paired with SHA-256 manifests (`M9`) and strict `DERIVED_PROVISIONAL_ALLOTMENT_MINIMUM_MARK` labeling.
3. **Fail-Closed Evidence & AI-1 Boundary:** Frozen LLM boundary prohibits the LLM from calculating cutoffs, deciding eligibility, or ranking/ordering choices.
4. **Non-Predictive Cutoff Comparison & Manual Choice Control:** Zero Safe/Target/Dream labels; students retain 100% manual control of shortlist membership and order, backed by deterministic Choice Auditor checks (duplicate & look-alike code warnings).
5. **Tamil-First Booklet & Printable Artifacts:** Zero-knowledge Booklet-First onboarding and printable offline worksheet (`M7 Wave 2`).
6. **100% Offline / `$0` Resilience (`MENTOR_QA_ENABLED=0`):** Full search, comparison, cutoff calculator, choice planner, and print worksheet work with zero LLM dependency.
7. **Official Escalation Paths:** Explicit pointers to `tneaonline.org`, TFCs, and `tneacare@gmail.com`.

### PLANNED M8 DIFFERENTIATION (Proposed in M8-T04 / M8-T05 — NOT Yet Implemented)
1. **State-Aware Workspace Grounding:** Reading server-resolved canonical workspace context (route, resolved college/branch IDs, active filters, shortlist IDs/order) so students do not re-type context.
2. **Bounded Multi-Turn Conversation:** Deterministic, turn-capped follow-up clarifications within a single admission topic.
3. **Contextual Follow-Up Using Shortlist / Filter State:** Explaining why specific filtered rows or Choice Auditor warnings appear for the student's current workspace.
4. **Allowlisted `MentorSiteAction` Suggestions:** Typed, student-confirmed navigation/action chips (never silent mutations).
5. **Post-Generation Fact-Check Gate (`GENERATED_PROSE_FACT_CONSTRAINT`):** Server-side verification of college codes, branch names, years, rounds, and minimum marks in generated prose.

---

## 7. Retained Interaction-Pattern Conclusions (`INTERACTION_PATTERN_ALIGNMENT = PASS`)

The accepted interaction principles remain unchanged:
- **Student agency:** The student owns every filter, shortlist addition, and preference order.
- **No ranking / no prediction:** Never label colleges Safe/Target/Dream or forecast 2027 cutoffs.
- **Deterministic authority:** All numbers, eligibility rules, and canonical answers come from governed deterministic/RAG data.
- **Official escalation:** Portal errors, certificate verification, and live schedule changes escalate to `tneaonline.org` / TFC / `tneacare@gmail.com`.
- **Bounded mentor role:** Conversational explanation companion only—never a decision-maker.

---

## 8. Initial 6 Bounded Mentor Entry Points (Corrected)

1. **Explain This College/Branch Row:** Explain `DERIVED_PROVISIONAL_ALLOTMENT_MINIMUM_MARK` for the server-resolved college code, branch ID, year, round, and community.
2. **Explain TNEA Process Term (Booklet-First):** Explain Random Number, General vs Community Rank, Tentative Allotment, or Upward Movement in Tamil/English/Tanglish using canonical Booklet definitions.
3. **Cutoff & Filter Questions (`DETERMINISTIC-FIRST`):** Explain how the deterministic cutoff calculator and active community/round/quota filters produced the visible results. **The conversational layer may explain governed results only and must NOT independently calculate cutoffs or infer admission outcomes.**
4. **Explain Shortlist Safety Check:** Explain why the deterministic Choice Auditor flagged a duplicate or look-alike college code in the student's shortlist.
5. **Parent / Family Worksheet Summary:** Summarize the student's current shortlisted choices in plain Tamil or English for family/worksheet review. **Shortlist order must remain strictly immutable unless the student explicitly changes it; the Mentor must never reorder, re-rank, or reinterpret preference order.**
6. **Schedule / Date & Official Escalation Guidance:** **Do NOT generate current counselling dates from model memory.** Use only governed current official information if present in the verified store, provide a direct official `tneaonline.org` link, and explicitly escalate to `tneaonline.org` / TFC when current date information is unavailable.

---

## 9. Exact Deterministic Conversation-Turn Semantics

- **Maximum Total Assistant Turns per Bounded Conversation:** Exactly **`3` assistant turns** (`Turn 1`, `Turn 2`, `Turn 3`) per active topic session.
- **What Counts as a Turn:** Every delivered assistant response generated for a student prompt (whether canonical/deterministic or LLM-explained) counts as `1` assistant turn (`turnCount += 1`).
- **System Clarification Rule:** If the system emits a deterministic disambiguation prompt (e.g., asking the student to pick between two matched college codes before answering), that clarification **counts as `1` assistant turn** toward the `3`-turn cap so infinite clarification loops cannot bypass the cap.
- **Reset Behavior:**
  - **Explicit Student Restart:** Clicking **"New Question / Reset Topic"** resets `turnCount = 0`, clears prior conversational message history and prior topic evidence bindings, and preserves only safe workspace state (route, language, active filters, shortlist).
  - **Topic-Switch Behavior:** Switching to an unrelated admission topic (defined in Section 16) **automatically triggers a Topic Reset** (`turnCount = 0` for the new topic, clearing prior topic evidence context).
- **Post-Limit Behavior (After `turnCount == 3`):**
  - Input for continuing that thread is locked/disabled with a deterministic notice in Tamil/English summarizing the governed takeaway and offering two explicit buttons: **(a) Start New Topic (`turnCount = 0`)** or **(b) Return to Deterministic Tool / Official `tneaonline.org`**.
  - No 4th assistant turn is permitted within the same bounded conversation.

---

## 10. Required T04 Canonical-ID Boundary (`SERVER_RESOLVED_CANONICAL_IDS_ONLY`)

- **Rule:** `SERVER_RESOLVED_CANONICAL_IDS_ONLY`.
- **Untrusted Client Inputs:** The conversational layer and M8 backend **must NOT trust** client-provided:
  - college names;
  - branch names;
  - marks / cutoff scores;
  - evidence text;
  - cutoff evidence;
  - provenance labels
  as authoritative.
- **Allowed Use of Client Text:** Client/user text may be used as **search/query input text only**.
- **Authoritative Server Resolution:** All referenced entities must be resolved server-side against governed datasets into canonical IDs before prompt assembly or response rendering:
  - `collegeCode` (official TNEA college code);
  - `branchId` / `programmeId` (governed branch identifier);
  - `evidenceSnapshotId` (verified manifest/snapshot identifier where applicable).
- If server resolution fails or is ambiguous, the Mentor must fail closed (`NOT_RESOLVED`) rather than trusting client strings.

---

## 11. Typed `MentorSiteAction` Schema Requirement

Only allowlisted, typed, non-destructive action descriptors may be emitted by the Mentor:

- **Allowlisted `actionKind` Values:**
  - `OPEN_COLLEGE`
  - `OPEN_BRANCH`
  - `APPLY_FILTER`
  - `OPEN_SHORTLIST`
  - `ADD_RESOLVED_OPTION` (requires resolved `collegeCode` + `branchId` + explicit user click)
  - `OPEN_COUNSELLING_EXPLANATION`
  - `OPEN_OFFICIAL_SOURCE`
- **Prohibited Actions:** Arbitrary tool instructions, free-form URLs/navigation commands, or silent state mutations.
- **Required Fields per `MentorSiteAction`:**
  - `actionKind`: allowlisted enum above;
  - `canonicalIds`: `{ collegeCode?: string, branchId?: string, evidenceSnapshotId?: string }`;
  - `displayLabel`: safe student-facing label (Tamil/English);
  - `payload`: typed, schema-validated destination/state delta;
  - `validationResult`: server-side validation status (`VALID` | `REJECTED_UNRESOLVED` | `REJECTED_UNSAFE`).
- **Explicit Confirmation Invariant:** Any action that changes student workspace state (`APPLY_FILTER`, `ADD_RESOLVED_OPTION`, etc.) **must require an explicit student click/confirmation**. The Mentor must never silently mutate shortlist, preference order, filters, or stored selections.

---

## 12. Context Lifecycle Contract

- **Creation:** Created server-side per Mentor open/turn from current workspace state after canonical ID resolution.
- **Minimum Allowed Context Fields:**
  - `currentRoute`;
  - `resolvedCollegeId` / `resolvedBranchId` (canonical IDs only);
  - `activeNonSensitiveFilters` (e.g., district, branch group, year, round);
  - `ephemeralCutoffContext` (only if required for current deterministic explanation; never persisted long-term);
  - `shortlistIdsAndOrder` (read-only canonical IDs in student's exact order);
  - `language` (`ta` | `en` | `tanglish`).
- **Freshness & Expiration:** Every context object carries `contextIssuedAt` and `evidenceSnapshotId`. Context expires on tab close, explicit reset, topic switch, or when `evidenceSnapshotId` no longer matches the active governed dataset manifest.
- **Cross-Session Isolation:** Zero indefinite conversation memory; no cross-session conversational transcript recall.
- **Stale Context Handling:** If workspace filters, shortlist, or dataset manifest change after `contextIssuedAt`, context is marked `STALE`, conversational synthesis is blocked, and the client must re-resolve fresh server state before continuing.

---

## 13. Provenance / Citation Payload Contract

Every conversational claim grounded in project data must attach a machine-readable `MentorProvenanceRecord`:

```json
{
  "sourceType": "DOTE_ALLOTMENT_CSV | CANONICAL_FAQ | BOOKLET_GUIDE | OFFICIAL_TNEA_CIRCULAR",
  "sourceId": "string",
  "evidenceSnapshotId": "string",
  "year": "string | null",
  "round": "string | null",
  "governedStatus": "VERIFIED | PROVISIONAL_DERIVED | CANONICAL",
  "freshness": "CURRENT | STALE",
  "heldOrConflictState": "NONE | HELD | CONFLICTING"
}
```

- The UI may render a concise student-facing source line (e.g., *"Source: DoTE 2025 Round 2 Provisional Allotment Minimum Mark"*), while the underlying API contract preserves the full `MentorProvenanceRecord`.

---

## 14. Fail-Closed Conversational Behavior

The Mentor must **never** synthesize a confident answer or fall back to model memory for governed admission facts in any of these states:

| State | Required Fail-Closed Behavior |
|---|---|
| `STALE` | Stop synthesis; state that the workspace or dataset snapshot changed; prompt student to refresh/re-open the current item. |
| `HELD` | Stop synthesis; state that the data/claim is currently held pending verification; direct student to `tneaonline.org` / TFC. |
| `CONFLICTING` | Stop synthesis; explicitly disclose that governed sources conflict rather than picking one; point to `tneaonline.org` for authoritative confirmation. |
| `UNAVAILABLE` | Stop synthesis (or serve `$0` deterministic/canonical fallback if applicable); state clearly that live explanation or date data is unavailable and link to `tneaonline.org`. |
| `OUT_OF_SCOPE` | Refuse politely (e.g., 2027 cutoff prediction, "best college" ranking, non-TNEA admissions); restate student-agency boundary. |
| `NOT_RESOLVED` | Do not guess college/branch identity; ask student to select from resolved search results or clarify exact code/branch. |

---

## 15. Data-Minimization & Retention Boundary

| Data Element | Transient Request Scope | URLs | Server Logs | Cross-Session Storage | Governed Workspace State | Passed to LLM |
|---|---|---|---|---|---|---|
| **Marks / Cutoff** | Allowed only if needed for current turn | **NEVER** | **NEVER** (redact/omit) | **NEVER** in Mentor logs | Ephemeral client/workspace state only | **NO** unless explicitly required for an explanation turn (prefer deterministic summary) |
| **Community / Quota** | Allowed for active filter explanation | **NEVER** in Mentor share URLs | **NEVER** | **NEVER** in Mentor logs | Active workspace filter state only | Minimal label only when needed to explain filtered row |
| **Shortlist IDs & Order** | Read-only canonical IDs | **NEVER** | **NEVER** | **NEVER** in Mentor history | Client/governed workspace shortlist only | Only canonical IDs/labels needed for current explanation |
| **Filter State** | Allowed | Non-sensitive filters only | Aggregate metrics only | Workspace UI state | Workspace UI state | Minimal active filter summary |
| **Parent / Student Free-Text Inputs** | Transient turn only (max 3 turns) | **NEVER** | **NEVER** store raw PII/free-text | **NEVER** | **NEVER** | Current bounded turn + sanitized prior turn (no PII) |

---

## 16. Deterministic Topic-Reset Contract

- **Scenario Example:** Conversation starts with *"What colleges can I explore for ECE?"* (`TOPIC_EXPLORATION`), then student asks *"What is autonomous college?"* (`TOPIC_BOOKLET_CONCEPT`).
- **Deterministic Rule:**
  1. Intent/topic classifier assigns each user message a canonical `topicKey` (e.g., `ROW_EXPLANATION`, `BOOKLET_CONCEPT`, `CUTOFF_FILTER`, `SHORTLIST_AUDIT`, `PARENT_SUMMARY`, `OFFICIAL_SCHEDULE`).
  2. When `newTopicKey !== activeTopicKey` (or the primary resolved entity `collegeCode`/`branchId` changes for a row-specific query):
     - **Resets the conversational task** (`turnCount` resets to `0` before processing the new message, so the new topic gets a fresh `1..3` turn budget);
     - **Clears previous conversational message history and prior topic evidence context**;
     - **Preserves only safe workspace state** (route, language, active filters, student shortlist).
  3. This rule is deterministic, stateless across resets, and unit-testable in T04.

---

## 17. Re-Checked Differentiation Summary (Post-Correction)

- **What Competitors Do Well:** `tneaonline.org` provides authoritative schedules, official bilingual circulars, and TFC support; `tneahelp.in` provides login-less multi-year lookup plus Tamil/English AI Q&A (5/day); `tneaguide.in` advertises an AI-Powered TNEA Assistant alongside schedule/TFC guides; `tneacutoff.com` & `tneacolleges.com` offer fast 200-mark calculators and community/round filtering.
- **Where Our CURRENT Product Is Different:** Deterministic eligibility/routing, SHA-256 governed CSV provenance (`M9`), `DERIVED_PROVISIONAL_ALLOTMENT_MINIMUM_MARK` truth labels, zero prediction/ranking, manual student shortlist control + Choice Auditor, printable family worksheet (`M7 Wave 2`), and 100% `$0` offline fallback (`MENTOR_QA_ENABLED=0`).
- **What M8 Is Intended to Add (Planned):** State-aware workspace grounding (`SERVER_RESOLVED_CANONICAL_IDS_ONLY`), bounded 3-turn conversation, fail-closed `GENERATED_PROSE_FACT_CONSTRAINT` validation, and allowlisted student-confirmed `MentorSiteAction` chips.
- **Why M8 Still Matters (Not "because competitors lack AI"):** Because existing AI/guidance tools (`tneahelp.in`, `tneaguide.in`) do not combine **governed provenance, deterministic authority, Tamil-first parent-readable explanation, state-aware student workspace grounding, zero prediction/ranking, bounded actions, student-controlled decisions, and explicit fail-closed uncertainty**.

---

## 18. Evidence Matrix Quality Gate

- Every competitor URL checked and dated `2026-11-29`: **PASS**
- Direct evidence vs inference explicitly separated (`OBSERVED`, `VERIFIED_PUBLIC_CLAIM`, `UNVERIFIED`, `INFERRED`): **PASS**
- `tneaguide.in` AI-Powered TNEA Assistant corrected and unverified internals marked `UNVERIFIED`: **PASS**
- `tneahelp.in` statefulness marked `UNVERIFIED` with behavior vs inference separated: **PASS**
- Platform-specific historical semantics recorded without manufactured common weaknesses: **PASS**
- Current vs Planned differentiation strictly separated: **PASS**
- All T04 contract boundaries (exact 3-turn cap, canonical IDs, `MentorSiteAction`, context lifecycle, provenance payload, fail-closed states, data minimization, topic reset) defined testably: **PASS**
