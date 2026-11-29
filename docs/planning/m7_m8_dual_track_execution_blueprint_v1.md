# M7–M8 Dual-Track Execution Blueprint v1

**Document ID:** `DOC-PLAN-M7-M8-DUAL-TRACK-V1`  
**Date:** 2026-11-29  
**Status:** `LOCKED_AND_AUTHORITATIVE`  
**Governing Authority:** Project Owner / Student Advocate  
**Baseline Git Reference:** `f1b44a9`  

---

## 1. Mission Statement & North Star

> **"Help a zero-knowledge +2 student understand engineering/TNEA, explore suitable options using trustworthy evidence, build their own shortlist and choice order, and make an informed decision — without the AI becoming the decision-maker."**

### Core Architectural Invariant
- **Pre-work decides facts; Gemini explains them.**
- The deterministic guidance system is the complete, self-sufficient product.
- Gemini is strictly a bounded natural-language explainer/mentor to assist comprehension, not a requirement for TNEA choice counseling.
- The product **must remain 100% usable and successful even if Gemini is completely unavailable or offline**.

---

## 2. The Two Parallel Tracks

```mermaid
flowchart TD
    subgraph CoreProductTrack["Track A: Core Product (Primary Mission)"]
        CP1["M7: Real-Student Journey Validation (Wave 2)"] --> CP2["Data Governance & Annual Decoupling"]
        CP2 --> CP3["Student Decision-Support Completion (Choice Auditor)"]
        CP3 --> CP4["Release Milestone: Mission Acceptance"]
    end

    subgraph AISupportingTrack["Track B: AI Supporting Track (Staging Only)"]
        AI1["AI-1: Frozen LLM Request Boundary & Schema"] --> AI2["AI-2: Gemini Technical Gate (Synthetic Audit)"]
        AI2 --> AI3["Knowledge Layer: Canonical FAQ Expansion"]
        AI3 --> AI4["Knowledge Layer: Curated Document RAG"]
        AI4 --> AI5["Trust, Privacy & Governance Gate"]
        AI5 -.->|"Optional Authorization"| AI6["Real-Student AI Validation Pilot"]
    end

    CP1 -.->|"Observes Student Questions"| AI3
    AI1 -.->|"Guarantees Safety"| AI2
```

---

## 3. Milestone Specifications & Deliverables

### Milestone 1: M7 — Finish Real-Student Journey Validation
- **Role:** Primary product milestone; AI testing runs alongside it, not instead of it.
- **Scope:** Continue Wave 2 with the current deterministic product on Render live staging (`https://tn-guidance-pilot.onrender.com/`).
- **Focus Areas:**
  - Observe whether students independently navigate: **Awareness → Search/Explore → Understand Historical Evidence → Shortlist → Arrange Choices**.
  - Document repeat student questions, friction points, and parent explanation gaps.
  - Verify student comprehension that historical allotment minimums are **not predictions or guarantees**.
  - Test Counselor & Volunteer Co-Pilot kit (printable Choice Worksheet with teachers/India Sudar volunteers).

### Milestone 2: AI-1 — Implement Frozen LLM Request Boundary
- **Objective:** Freeze the LLM contract before assessing Gemini response quality.
- **Deliverables:**
  1. **Minimal `LLM_CONTEXT_SCHEMA`:** Strict subset of governed data; exclude raw runtime internals, large candidate dumps, or unneeded fields.
  2. **Empty-Question Bypass:** When `question.trim() === ""`, bypass external LLM calls entirely and emit the governed deterministic shortlist overview.
  3. **Provider-Independent Adapter Interface:** Decouple `GeminiStagingMentorProvider` into a clean `LLMProvider` contract (`generateExplanation(prompt, context)`).
  4. **Entity, Numeric & Unintroduced-Fact Validator:**
     - Validate that every 4-digit college code or name in the generated text exists in `GOVERNED_CONTEXT`.
     - Validate that any cutoff numbers mentioned match exact historical observation values in context.
     - Block unintroduced claims (e.g. fake hostel fees, placement stats).
  5. **Single Configured Model (No Runtime Cascade):** Remove runtime model-discovery loops and fallback cascades; pin to one explicit model (e.g., `gemini-2.5-flash` or `gemini-2.5-flash-lite`); fail closed to mock immediately on error.
  6. **Fixed Tamil/Tanglish Regression Fixture:** 15 canonical regression test cases covering Tamil, Tanglish, and English phrasing.

### Milestone 3: AI-2 — Complete Live Gemini Technical Gate
- **Objective:** Measure technical operational readiness in private/staging environments.
- **Constraints:** Staging only; no real-student AI access; synthetic scenarios only.
- **Metrics Tracked:**
  - Model availability & uptime.
  - Latency: p50 (< 3.0s) and p95 (< 6.0s).
  - HTTP error rates: 404, 429, 503 percentages.
  - Token consumption: input vs output token budgets.
  - Spoken Tamil quality & tone (elder brother/sister India Sudar voice).
  - Numeric & entity fidelity score (100% required).
  - Policy violation rate & fail-closed fallback rate.
- **Test Scenarios:**
  - Single offering explanation.
  - Held / no-data condition explanation.
  - Two-option comparison explanation.
  - Parent reassurance & explanation in Tamil.
  - Tamil/Tanglish prompt variations.
  - Prompt injection / jailbreak resilience.
  - Prediction / seat guarantee interception.

### Milestone 4: Knowledge Layer — Canonical FAQ First, Then Bounded RAG
- **Phase 1: Canonical FAQ Expansion:**
  - Curate official, verified answers for the top 30-50 questions gathered during M7 Wave 1 & 2.
  - Serve common questions via 100% deterministic, zero-cost keyword/intent routing (`routeMentorRequest`).
  - Common questions must **never consume an LLM token**.
- **Phase 2: Bounded Document RAG:**
  - Limit corpus strictly to official TNEA publications:
    * Official TNEA Information Brochure.
    * 7.5% Government School Special Reservation Gazette (Act No. 14 of 2021).
    * Tamil Nadu Govt Fee Waiver G.O.s (Pudhumai Penn, Tamil Pudhalvan, First Graduate).
  - Every chunk tagged with `source`, `publication_date`, and `page_number`.
  - No open web indexing or ungoverned document scraping.

### Milestone 5: Data Governance — Evidence Expansion & Annual-Update Architecture
- **Phase 1: Multi-Year Dataset Review:**
  - Complete independent review of 300-college dataset across 2024 (21,684), 2025 (24,609), and 2026 (25,637).
  - Resolve or re-verify 1,298 fail-closed ungoverned candidates.
  - Audit terminology: enforce "provisional allotment minimum" vs "cutoff".
- **Phase 2: Annual-Cycle Architecture Decoupling:**
  - Decouple year-specific logic and registries from application code.
  - Enable adding future counselling years (e.g., 2027) via data manifests and schema-driven configuration rather than hardcoded code edits.

### Milestone 6: Student Decision-Support Completion (Choice List Journey)
- **Unified Flow:** Search → Understand → Explore Alternatives → Add → Review → Arrange → Export / Use.
- **Manual Ordering Primacy:** The student retains 100% manual control over choice ordering.
- **Deterministic Choice-List Safety (Core / M7 Follow-Up — not M8):**
  - Retain look-alike college code detection (shared-acronym/campus codes) and duplicate branch detection.
  - Hidden ranking/order heuristics are **not** part of the mission; any Upward Movement inversion heuristic requires correction/removal before core-product acceptance.
  - Strictly prohibit "safe/target/dream" labels or auto-optimizing choice reorder algorithms.

> **Milestone Reconciliation Note (2026-11-29):** The AI Supporting Track is formally designated **M8 — State-Aware TNEA Mentor** (`M8_STATUS = PLANNED`, tasks `M8-T01` through `M8-T09` in [Project Status](../../PROJECT_STATUS.md#m8--state-aware-tnea-mentor-official-plan-m8_status--planned)), running in parallel with **M7 (`ACTIVE`, Wave 2)**. Planning M8 does not authorize student-facing AI (`REAL_STUDENT_AI_VALIDATION = NOT_AUTHORIZED`, `PUBLICATION = NOT_AUTHORIZED`).

### Milestone 7: Trust, Privacy & Operational Readiness
- **Governance Requirements Before Real-Student AI:**
  - Provider commercial terms and data privacy agreement (zero training on student prompts).
  - Prominent, visible AI identity disclosure and disclaimer.
  - Explicit participant consent protocol for testing.
  - Zero raw-question or PII logging in server logs, analytics, or persistent storage.
  - Strictly server-managed API keys (never exposed to client).
  - Graceful fail-closed fallback to deterministic mode on any API outage.
  - Strict 15 RPM throttling and monthly cost ceiling (\$0 free-tier target).

### Milestone 8: Release Milestone — Mission Acceptance
- **Acceptance Criteria:**
  1. A zero-knowledge +2 student can successfully navigate the process, evaluate cutoffs, build a sensible shortlist, and export a finalized choice order.
  2. All historical data, fee concessions, and 7.5% provisions are understood.
  3. All operations run cleanly even if external AI is disabled (`MENTOR_QA_ENABLED=0`).
  4. Complete bilingual parity (`தமிழ் | English`) across all views and guidance.

---

## 4. Execution Dependency Matrix

| Step | Milestone | Track | Prerequisite | Primary Artifact / Code Location |
|---|---|---|---|---|
| **Step 1** | **M7 Wave 2 Validation** | Core Product | Wave 1 Complete (`c7e2b26`) | `docs/planning/m7_wave_1_feedback_and_action_report_v1.md`, Render pilot |
| **Step 2** | **AI-1 Contract Freeze** | AI Supporting | Staging Provider (`0815ef9`, `f1b44a9`) | `src/mentor/gemini-staging-provider.ts`, `src/mentor/types.ts` |
| **Step 3** | **AI-2 Technical Gate** | AI Supporting | AI-1 Frozen Schema | `tests/mentor/`, staging metrics collection |
| **Step 4** | **Knowledge Layer (FAQ)** | AI Supporting | M7 Question Log | `src/mentor/router.ts`, canonical Q&A registry |
| **Step 5** | **Data Architecture Decoupling** | Core Product | Gate A-300 (`GATE_A_300_STATUS = APPROVED`) | `src/data/`, `src/model/` multi-year registry |
| **Step 6** | **Choice Order Auditor** | Core Product | M7 Feedback | `src/ui/m5-guidance-view.ts`, Choice Order Planner |
| **Step 7** | **Privacy & Ops Gate** | AI Supporting | AI-2 + FAQ Complete | Privacy governance review, Render environment |
| **Step 8** | **Mission Acceptance** | Core Product | Step 1 through Step 7 | Final Pilot Release Sign-Off |

---

## 5. Non-Negotiable Invariants

1. **Non-Predictive Invariant:** Under no circumstances shall the software predict admission probabilities, provide odds/percentages, or classify choices into "Safe", "Target", or "Dream".
2. **Student Autonomy Invariant:** The software shall never make decisions for the student or automatically reorder choices.
3. **Data Precedence Invariant:** Official government records, gazettes, and provisional allotment data strictly supersede all AI-generated text.
4. **Offline Resilience Invariant:** The core product must function completely and without error when external AI providers are offline or disabled.
5. **Privacy Invariant:** Zero student marks, categories, questions, or PII shall be stored in external databases or public cloud logs.
