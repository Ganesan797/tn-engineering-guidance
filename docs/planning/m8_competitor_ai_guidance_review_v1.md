# M8-T03 — Competitor & Conversational Guidance Review (v1)

**Milestone:** M8 — State-Aware AI Mentor  
**Task:** M8-T03 — Competitor & Conversational Guidance Review  
**Observation Date:** 2026-11-29  
**Scope:** Research and competitive analysis only. Zero product code edits, zero Gemini calls, zero Mentor UI implementation, no merge to `main`.

---

## 1. Repository & Branch State

- `HEAD`: `b4ce418a06e06f8c3f886d3b7e41c8a9d0593161`
- `BRANCH`: `m8-state-aware-mentor`
- `WORKTREE`: `CLEAN`
- **Prerequisite Reports Verified Present:**
  - `docs/planning/m8_ai_baseline_and_gap_report_v1.md` (`M8-T01 = ACCEPTED`)
  - `docs/planning/m8_provider_cost_and_capacity_v1.md` (`M8-T02 = technically/cost feasible; real-student provider compliance unresolved`)
- **Existing Product Reference:** `docs/product/pre_llm_product_differentiation_review_v1.md` establishes that third-party portals (`tneacolleges.com`, `tneahelp.in`) are competitive references only and must never be used as production RAG sources, and defines our Booklet-First zero-knowledge differentiation.

---

## 2. Competitor Matrix (Observed 2026-11-29)

| Platform | URL | Status | Primary Purpose | Target User | Conversational AI | Evidence Basis |
|---|---|---|---|---|---|---|
| **Official TNEA Portal (DoTE Chennai / Anna University)** | `https://www.tneaonline.org/` (with `annauniv.edu` oversight context) | Active | Official single-window registration, fee payment, certificate verification, rank lists, choice filling, tentative/provisional allotment, allotment order download | All TNEA applicants & parents | None | Web search (`2026-11-29`) |
| **TNEA Cutoff** | `https://tneacutoff.com/` | Active | 200-mark cutoff calculator, multi-year historical opening/closing cutoffs (400+ colleges), community/round filtering, Safe/Realistic/Ambitious predictor, Tamil video guides | +2 students exploring marks-to-college ranges | None (static forms + video guides) | Web search (`2026-11-29`) |
| **TNEA Colleges** | `https://tneacolleges.com/` | Active | Historical cutoff lookup, college/branch discovery, mark-based filtering and predictor-style categorization | +2 students & parents comparing colleges | None | Web search (`2026-11-29`) & repo pre-LLM review |
| **TNEA Help** | `https://tneahelp.in/` | Active | Login-less College Finder, multi-year cutoffs, Tamil AI chat assistant (*"TNEAhelp-இடம் கேளுங்கள்"* / *"AI-யிடம் கேளுங்கள்"*), paid personalized choice-list & Safe/Target/Reach review, blogs/FAQs | +2 students seeking quick Tamil answers & choice-list help | **Yes** — Tamil AI chatbot with daily free question limit | Web search (`2026-11-29`) |
| **TNEA Guide** | `https://tneaguide.in/` | Active | Step-by-step counselling process guidance, cutoff/schedule tracking, TFC locator, bilingual Tamil video tips, Dream/Realistic/Safe choice-list strategy (50–100+ choices) | First-time TNEA applicants needing process & strategy tips | None (articles + video outreach) | Web search (`2026-11-29`) |

---

## 3. Conversational & AI Guidance Behavior

- **`tneahelp.in`** is the primary active TNEA competitor offering an embedded **Tamil AI chat assistant** (*"TNEAhelp-இடம் கேளுங்கள்"* / *"AI-யிடம் கேளுங்கள்"*). It allows students to ask general TNEA questions in Tamil, capped by a **daily free question limit**, alongside free deterministic search tools and paid choice-list services.
- **Official `tneaonline.org`**, **`tneacutoff.com`**, **`tneacolleges.com`**, and **`tneaguide.in`** do not provide a live conversational AI Mentor; they rely on static PDFs, forms, calculators, blog articles, or YouTube/social video walkthroughs.
- **Critical Gap Across Competitors:** Even where conversational AI exists (`tneahelp.in`), it operates as a **stateless/generic Q&A chat** rather than a **state-aware workspace companion** grounded in the exact college, branch, community quota, round, and shortlist currently open on the student's screen.

---

## 4. Tamil / Tanglish Usability

- **Official `tneaonline.org`:** Provides bilingual Tamil and English circulars/guidelines, but the actual counselling workflow and dense PDF notifications remain administrative and intimidating for first-generation +2 students.
- **`tneacutoff.com` & `tneaguide.in`:** Use Tamil video explanations and simple mark-band walkthroughs (e.g., `140–160`, `170–185`), which resonate strongly with rural and Tamil-medium families, though interactive UI controls remain predominantly English.
- **`tneahelp.in`:** Offers native Tamil UI labels and Tamil AI Q&A, lowering the language barrier for quick questions.
- **Tanglish Reality:** +2 students in Tamil Nadu frequently type mixed Tamil-English (*Tanglish*, e.g., *"BC ku CSE kidaikuma"*, *"Round 2 upward movement epdi work aagum"*). None of the reviewed platforms demonstrate deterministic canonical FAQ matching across English, Tamil script, and Tanglish paired with verified local data.

---

## 5. Zero-Knowledge First-Time User Onboarding

- **`tneaonline.org`:** Assumes users already understand TNEA terminology (*Random Number*, *General Rank vs Community Rank*, *Tentative Allotment*, *Upward Movement*, *TFC*).
- **`tneaguide.in` & `tneahelp.in`:** Address zero-knowledge anxiety through step-by-step blogs and FAQs, which helps conceptually—but disconnects the explanation from the student's actual shortlist and college exploration flow.
- **Opportunity:** Our Booklet-First onboarding (`docs/product/pre_llm_product_differentiation_review_v1.md`) bridges terminology directly into live exploration without forcing students to leave the page or read 40-page PDFs.

---

## 6. Historical Cutoff & Allotment Semantics

- Third-party sites (`tneacutoff.com`, `tneacolleges.com`, `tneahelp.in`, `tneaguide.in`) frequently present "cutoffs" as simple pass/fail thresholds or future predictors, often blurring:
  - official provisional allotment minimum marks vs final closing ranks;
  - Round 1 vs Round 2/3 availability;
  - community-specific vs general seats.
- **Our Standard:** We enforce strict `DERIVED_PROVISIONAL_ALLOTMENT_MINIMUM_MARK` semantics—explicitly stating the exact year, round, and community quota from verified DoTE allotment CSVs and never disguising historical minimums as future guarantees.

---

## 7. Prediction, Ranking & Auto-Ordering Practices

- **Competitor Norm:** `tneacutoff.com`, `tneacolleges.com`, `tneahelp.in`, and `tneaguide.in` all center heavily on **Safe / Realistic (Target) / Ambitious (Dream/Reach)** predictors or **auto-generated / paid choice-order lists**.
- **Risk to +2 Students:** Automated "Safe/Dream" labels and paid choice-ordering create false certainty, encourage students to surrender agency, and risk misordering choices if seat matrices, fees, hostel distance, or personal branch preferences differ from generic popularity heuristics.
- **Our Hard Boundary:** Zero prediction, zero college/branch ranking, and zero automated choice-list ordering. The student retains 100% ownership of their shortlist order.

---

## 8. Choice-List Preparation & Safety Support

- **`tneaguide.in`** advises students to prepare 50–100+ choices using a Dream/Realistic/Safe heuristic.
- **`tneahelp.in`** monetizes personalized choice-list preparation and review.
- **Our Approach:** Keep choice-list safety **free, transparent, and deterministic**—duplicate code detection, look-alike code warnings, missing-choice reminders, and printable offline worksheets (`M7 Wave 2`)—without ever telling the student which college is "better."

---

## 9. Parent & Family Decision Support

- In Tamil Nadu, final TNEA choice locking is almost always a **family decision** involving parents who may prefer clear Tamil explanations, fee/location/hostel awareness, and a **printable paper worksheet** to review together before logging into `tneaonline.org`.
- Competitors largely optimize for quick mobile lookups or YouTube videos, lacking a structured offline/printable family review artifact paired with plain-language Tamil explanations.

---

## 10. Source Transparency & Provenance

- **`tneaonline.org`** is the authoritative primary source, though its historical data is spread across separate yearly PDFs/tables.
- Third-party portals generally do **not** expose row-level or chunk-level provenance (e.g., exact source file, SHA-256 verification, round, and provisional vs final status) alongside every figure shown to the student.
- **Our Standard:** Every deterministic fact and RAG snippet carries verifiable source provenance, and annual data is decoupled via verified CSV + SHA-256 manifests (`M9`).

---

## 11. Monetization, Lead-Gen & Commercial Incentives

- **`tneaonline.org`:** Government-run, non-commercial.
- **`tneahelp.in`:** Freemium model—free College Finder and daily-limited Tamil AI chat, paired with **paid/premium tiers** for personalized choice-list preparation and Safe/Target/Reach analysis.
- **`tneacutoff.com` / `tneacolleges.com` / `tneaguide.in`:** Free web utilities on public pages; full private monetization details (such as ad networks or private counselling fees) are **not publicly confirmed** from the reviewed search evidence (`2026-11-29`) and are not inferred here.
- **Our Positioning:** `$0` student cost, zero paid choice-list upsells, zero college-lead-generation bias, and 100% offline/no-cost deterministic resilience when `MENTOR_QA_ENABLED=0`.

---

## 12. Human Support & Escalation Channels

- **Official Escalation (`tneaonline.org`):** TNEA Facilitation Centres (TFCs), toll-free helpline, and official support email (`tneacare@gmail.com`) for application, certificate verification, and allotment disputes.
- **Third-Party Community (`tneahelp.in`, `tneaguide.in`):** WhatsApp/social media updates and paid/community guidance.
- **Our Rule:** Whenever a student asks about account-specific TNEA portal errors, certificate verification disputes, or fee refunds, the Mentor must clearly direct them to **official `tneaonline.org` / TFC / `tneacare@gmail.com`** rather than improvising procedural advice.

---

## 13. Competitor Strengths & Weaknesses Synthesis

| Dimension | Competitor Strengths | Competitor Weaknesses |
|---|---|---|
| **Process Authority** | `tneaonline.org` has official circulars, schedules, and TFC escalation. | Dense administrative language; poor zero-knowledge onboarding. |
| **Quick Discovery** | `tneacutoff.com` & `tneacolleges.com` make 200-mark lookup fast and visual. | Blurs historical minimums with predictions; weak provenance. |
| **Tamil Reach** | `tneahelp.in` (Tamil AI chat) and `tneaguide.in` (Tamil videos) lower language anxiety. | Stateless Q&A (`tneahelp.in` daily cap) or non-interactive video; paid upsells for choice lists. |
| **Family Workflow** | Simple mobile calculators. | No offline printable family review + state-aware explanation loop. |

---

## 14. Our Differentiation

Our State-Aware TNEA Mentor differentiates on five non-negotiable pillars:

1. **State-Aware Workspace Grounding:** Reads the student's active workspace state (selected college, branch, community filter, round, and shortlist) so students never re-type marks or codes to get an explanation.
2. **Deterministic-First / `$0` Bypass:** Canonical FAQs, cutoff formulas, deterministic college lookups, and blocked/policy queries resolve locally at `$0` LLM cost—even when `MENTOR_QA_ENABLED=0`.
3. **Strict Truth & Provenance:** Historical figures are labeled as `DERIVED_PROVISIONAL_ALLOTMENT_MINIMUM_MARK` with explicit year, round, and community—never presented as admission guarantees.
4. **Student Agency (No Prediction / No Ranking):** Never predicts admission probability, never ranks colleges, and never auto-orders the student's choice list.
5. **Tamil-First & Parent-Readable:** Explains TNEA rules, worksheet items, and safety checks in clear Tamil, English, or Tanglish suitable for both +2 students and their parents.

---

## 15. Patterns to Adopt

- **Zero-Jargon Tamil & Bilingual Explanations:** Plain-language Tamil + English/Tanglish support for first-time applicants.
- **Login-Less Immediate Utility:** Let students explore, calculate cutoffs, inspect historical data, and use the Mentor without mandatory account creation.
- **Contextual Next-Step Clarity:** After answering a question, point to the exact deterministic tool or official TNEA step (e.g., checking a TFC, reviewing the printable worksheet).
- **Clear Official Escalation:** Explicit pointers to `tneaonline.org` and TFCs for live portal/verification issues.

---

## 16. Patterns to Reject

- **Safe / Target / Dream Predictors:** Reject probabilistic admission labels or cut-off forecasting.
- **Paid Choice-List Ordering / Upsells:** Reject freemium paywalls or "expert" auto-ordered lists that erode student agency.
- **Unattributed "Cutoff" Numbers:** Reject displaying marks without year, round, community, and provisional/derived qualifiers.
- **Stateless Generic Chatbots:** Reject open-ended chatbots that hallucinate college names, fees, or placement claims without deterministic state grounding.

---

## 17. Core Value Proposition for +2 Students & Parents

> **"Understand every TNEA rule and historical allotment number on your screen—in simple Tamil or English—without predictions, hidden rankings, or paid upsells, and print your own verified choice worksheet for your family."**

---

## 18. Initial 5–6 Bounded Mentor Entry Points

1. **Explain This College/Branch Row:** *"Why does this row show `DERIVED_PROVISIONAL_ALLOTMENT_MINIMUM_MARK` for my selected community and round?"*
2. **Explain TNEA Process Term (Booklet-First):** *"What do Random Number, Tentative Allotment, and Upward Movement mean for my next step?"*
3. **Explain My Cutoff & Filter State:** *"How was my 200-mark cutoff calculated, and why are these filters showing these results?"*
4. **Explain Shortlist Safety Check:** *"Why did the Choice Auditor flag a duplicate or look-alike college code in my list?"*
5. **Parent / Family Summary (Worksheet Companion):** *"Summarize my current shortlisted choices in simple Tamil/English so my parents and I can review them on the printed worksheet."*
6. **Official Escalation & Schedule Guidance:** *"Where do I check official dates, TFC locations, or certificate verification issues on `tneaonline.org`?"*

---

## 19. Bounded 2–3 Turn Conversation Scope & Exit Rules

To control cost (`M8-T02`), prevent drift, and keep students focused on verified tools:
- **Turn 1 (Grounded Answer):** Answer using the active workspace context + canonical/RAG evidence in ≤ 150–200 words, citing exact year/round/community and any uncertainty.
- **Turn 2 (Follow-Up Clarification):** Allow 1–2 focused follow-up turns (e.g., switching to Tamil/Tanglish, clarifying upward movement vs sliding, or explaining a specific shortlisted item).
- **Turn 3 / Exit Rule:** Summarize the verified takeaway and hand back to a deterministic action (inspecting the filtered table, editing the choice list, printing the worksheet, or visiting `tneaonline.org` / TFC). Offer a clean **"New Question / Reset Topic"** action rather than unbounded multi-topic chat.

---

## 20. Safe vs Unsafe Mentor -> Site Actions

| Action Type | Examples | Allowed? | Rationale |
|---|---|---|---|
| **Safe Read-Only Context Reads** | Read active cutoff, community filter, round, selected college/branch code, current shortlist count, and Choice Auditor warnings | **YES** | Enables state-aware explanation without altering student decisions |
| **Safe Non-Destructive UI Navigation Hints** | Suggest opening the Cutoff Calculator, Choice Worksheet print view, or Booklet glossary tab (requiring explicit user click) | **YES** | Preserves student agency and guides workflow |
| **Unsafe State Mutations** | Auto-adding, removing, or reordering choices in the shortlist; changing the student's community/round filter silently | **NO** | Violates student agency and deterministic control |
| **Unsafe Decision/Prediction Claims** | Labeling a choice "Safe/Dream", predicting 2027 cutoffs, recommending "top 5 colleges", or fabricating unverified fees/placements | **NO** | Violates core M8 deterministic truth and no-prediction invariant |

---

## 21. M8-T04 Contract Requirements

Before any live Gemini evaluation (`M8-T05`) or UI implementation, **M8-T04 (State-Aware Context & Grounded Response Contract)** must define:

1. **Read-Only `MentorWorkspaceContext` Schema:** Exact typed payload passed from UI state (cutoff, community, active filters, selected college/branch record, shortlist items, deterministic auditor warnings, language preference).
2. **Strict Output Grounding & Fact-Check Gate:** Post-generation validator verifying that any mentioned college code, college name, branch name, year, round, community, or minimum mark matches the deterministic context/RAG evidence (`GENERATED_PROSE_FACT_CONSTRAINT` gap identified in M8-T01).
3. **Zero-LLM Routing Precedence:** Canonical FAQ, deterministic data queries, and blocked prediction/ranking requests must short-circuit before any LLM call (`$0` cost).
4. **Mandatory Refusal & Escalation Templates:** Standardized Tamil/English/Tanglish refusals for prediction/ranking requests and official `tneaonline.org` / TFC redirects for portal/verification issues.
5. **Turn-Bound & Offline Fallback Contract:** Enforced 2–3 turn topic bound and seamless fallback to deterministic/canonical help when `MENTOR_QA_ENABLED=0`.

---

## 22. Mission Alignment Check

- `NO_ELIGIBILITY_DECISION_BY_LLM`: **PASS**
- `NO_CUTOFF_CALCULATION_BY_LLM`: **PASS**
- `NO_PREDICTION_OR_RANKING`: **PASS**
- `NO_AUTO_ORDERING_OF_CHOICES`: **PASS**
- `TAMIL_FIRST_AND_PARENT_READABLE`: **PASS**
- `ZERO_DOLLAR_OFFLINE_RESILIENCE_PRESERVED`: **PASS**
- `MISSION_ALIGNMENT_CHECK = PASS`

---

## 23. Verdict & Next Step Readiness

- **M8-T03 Status:** Complete. Competitive landscape confirms that while `tneahelp.in` offers a daily-capped Tamil AI chatbot alongside paid choice-list upsells, **no reviewed TNEA platform combines state-aware workspace grounding, strict historical provenance, zero-prediction student agency, Tamil/parent readability, and `$0` offline resilience**.
- **Readiness:** Ready to proceed to **M8-T04 — State-Aware Context & Grounded Response Contract** on `m8-state-aware-mentor` (without enabling live Gemini calls or touching `main`).
