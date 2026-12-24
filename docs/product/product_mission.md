# TN Engineering Guidance — Product Mission & Goal V2.1

`VERSION = V2.1`  
`STATUS = OWNER_APPROVED`  
`SCOPE = TNEA_ENGINEERING_DECISION_SUPPORT_PLUS_ALL_STREAM_AWARENESS`  
`SUPERSEDES = V2 (local commit 45c370e7d9b61408dee886e79833a901ca7048f3) & V1`

This document is the current product-mission and goal authority for design, architecture, and implementation review. It preserves the Booklet-First, Zero-Knowledge Entry, Think-Further, Trusted Engine, student-agency, and mission-review principles while explicitly separating our long-term Tamil Nadu student vision from the active delivery scope. This is a product goal, not a claim that every capability below is already implemented or validated.

---

## 1. Vision (Long-Term)

Serve as a **free, bilingual (Tamil / English / Tanglish) higher-education and career decision companion for all Tamil Nadu Class 10 and Class 12 students** across rural government, government-aided, and matriculation/private schools — covering **Engineering, Arts & Science, Diploma/Polytechnic, Paramedical, Agriculture, Law, and ITI**, regardless of family background, language, or access to paid counselling.

Give particular attention to rural, first-generation, and economically underserved students without excluding any student group. Parents, teachers, mentors, and NGO volunteers remain key facilitators.

---

## 2. Active Delivery Scope (V2.1)

Active engineering and data-governance delivery is bounded to two clear tiers:

1. **Deep Verified Decision Support — TNEA Engineering (Primary Active Track):**
   - Zero-knowledge engineering awareness, branch understanding, and career exploration.
   - Governed college/programme directory, deterministic cutoff & eligibility checks, verified multi-year (2024–2026) provisional allotment observations, institutional evidence, and student-controlled manual Choice Order Planner & Choice Auditor.
   - Contextual, privacy-safe AI-assisted explanation within strict factual and non-predictive guardrails.
2. **Lightweight, Bounded All-Stream Awareness Layer (Secondary Awareness Track):**
   - For Class 10/12 students asking non-engineering questions (e.g., Bio-Maths, Commerce, Arts, Diploma/Polytechnic, Paramedical, Agriculture, Law, ITI), provide clear, neutral, zero-hallucination orientation and point directly to **official Tamil Nadu portals and statutory schemes** — including **7.5% Government School Reservation**, **Pudhumai Penn**, **Tamil Pudhalvan**, **Naan Mudhalvan**, and the **14417** Tamil Nadu student guidance helpline — without fabricating non-TNEA cutoffs, seat matrices, or admission rules.

Deep deterministic admission engines for non-TNEA streams require separate scope approval and governed primary-source ingestion.

---

## 3. Track-Agnostic Architectural Rule

**Core orchestration, conversation context, evidence contracts, and UI presentation contracts MUST remain track-agnostic** so future Tamil Nadu education streams (Arts & Science, Diploma/Polytechnic, Paramedical, Agriculture, Law, ITI) can plug in as **modular governed data packs** without rewriting the conversation pipeline, state model, or student UI.

---

## 4. Product Priority & Student Guidance Journey

`Awareness → Understanding → Personalization → Think Further → Informed Decision Support`

1. Awareness
2. Understanding
3. Personalization
4. Think further
5. Informed decision support

Support students entering at any knowledge or admission-readiness stage — from zero-knowledge beginners (no marks or branch required) to informed students seeking direct comparisons or verification.

---

## 5. Core Product Principles

- **Student usefulness before technical complexity.**
- **Booklet-First & Zero-Knowledge Entry:** Preserve simple orientation without requiring TNEA jargon, cutoff formulas, or marks to begin.
- **Tamil-First Bilingual Accessibility:** Clear Tamil, English, and natural Tanglish on mobile devices.
- **Trusted Engine:** Deterministic rules and governed official data own all admissions-critical facts (eligibility, cutoffs, historical observations, filters, shortlist order). AI explains, translates, clarifies, and helps students reason — it never invents cutoffs, fees, placements, rankings, or guarantees.
- **Student Autonomy:** Students own their shortlist and choice order; no *"Safe/Target/Dream"* predictions or automatic reordering.
- **Think-Further & Simplicity:** Surface helpful next considerations and keep backend complexity hidden unless useful.
- **Value Validation:** Demonstrate actual usefulness, clarity, and factual reliability through real rendered answers and student/mentor walkthroughs — never assume superiority from architecture or test counts alone.

---

## 6. Mission Alignment Review Gate

Every major student-facing milestone requires:
- `TECHNICAL_DOD = PASS` (deterministic correctness, authoritative evidence, privacy, tests, uncertainty handling)
- `MISSION_ALIGNMENT = PASS` (serves V2.1 Vision & Active Delivery Scope, clear to zero-knowledge learners, hides backend complexity, preserves agency)
- `STUDENT_SCENARIO_REVIEW = PASS` (manual review across zero-knowledge, partial-info, informed, and personalized-next-step journeys)
