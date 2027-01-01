# Documentation guide

## Start here: five living documents

| Document | Update when… |
| --- | --- |
| [Root README](../README.md) | Student-visible capabilities, stack or local commands change. |
| [Project Status](../PROJECT_STATUS.md) | A decision, verified source/deployed SHA, acceptance gate, test result or pilot limitation changes. Preserve dated evidence below the current summary. |
| [This guide](README.md) | The documentation map or maintenance rule changes. |
| [Technical handbook](operations/technical_handbook.md) | Runtime, service configuration, quotas, monitoring or recovery procedures change. Mark account settings pending until checked. |
| [Annual TNEA update runbook](operations/annual_update_runbook.md) | The controlled official-source, year transition, validation or release procedure changes. |

Keep these five current for their respective subjects. Do not rewrite frozen contracts or remove historical decisions to make a summary shorter. The [current execution plan](planning/current_execution_plan.md) and [Project Status](../PROJECT_STATUS.md) record task sequencing, verified SHAs, Mission V2.1 boundaries, and owner gates. The active TNEA student-experience scope and metrics are in the [SE-01 milestone plan V2](planning/tn_guidance_tnea_student_experience_milestone_plan_v2.md); its execution record separates synthetic engineering checks from unavailable private/live student evidence.

## Authority and preserved evidence

- **Product mission & frozen contracts:** [Mission V2.1](product/product_mission.md) (Long-Term all-TN Class 10/12 Vision + Active V2.1 TNEA deep support & bounded all-stream awareness), [Student Journey V1](product/student_journey_v1.md) and [Input/Output contract](product/student_input_output_v1.md).
- **Architecture and governed data:** [architecture/](architecture/), [M5 contract](planning/m5_contract_spec_v1.md), [D5 methodology](planning/m5_derived_methodology_spec_v1.md), acceptance manifests and source records in [planning/](planning/).
- **System B owner-pilot release (active integration):** [SE-01 System B Experiment Report](planning/SE-01-system-b-experiment-report.md), [System B Runtime Architecture](architecture/system-b-runtime.md), [Render Owner-Pilot Runbook](deployment/render-system-b-owner-pilot.md), [Owner Mobile Walkthrough](testing/system-b-owner-mobile-walkthrough.md), and [System B Product Backlog](planning/system-b-product-backlog.md).
- **Active planning & modular stream roadmap:** [M11–M12 Review & Release A Plan](planning/tn_guidance_m11_m12_review_and_experience_improvement_plan_v1.md) (Release A–C incremental plan under Mission V2.1) and [M11 — TNEA Domain Intelligence & Practical Decision Support](planning/m11_tnea_domain_intelligence_implementation_plan_v1.md). Bounded cross-stream awareness is active in V2.1, while deep deterministic non-TNEA track packs (Arts & Science, Diploma/Polytechnic, Paramedical, Agriculture, Law, ITI) are future modular releases plugging into the track-agnostic core.
- **Dated review history:** [planning/](planning/), [content/](content/), [research/](research/), [experiments/](experiments/), [observation/](observation/) and repository [review-evidence/](../review-evidence/). A dated report describes its own baseline; it does not override newer accepted decisions.

Run `npm run check:docs` from the repository root to verify local links and credential patterns in the five living documents. Historical documents retain their original content and are outside this recurring check.

<details>
<summary>Earlier documentation index and milestone snapshots (preserved)</summary>


For the owner-facing runtime, services, commands and maintenance inventory, see the [Project technical handbook](operations/technical_handbook.md) (code baseline `46be59e`, operational review 2026-12-21).

For controlled admission-year and counselling-round maintenance, use the [Annual TNEA update runbook](operations/annual_update_runbook.md). It illustrates a 2026-to-2027 transition without claiming unpublished 2027 facts.

**Current planning (2026-12-21):** [M7 Wave 2 five-student feedback](planning/m7_wave_2_5student_feedback_report_v1.md) and the [single P0 sequential implementation plan](planning/m7_wave_2_implementation_plan_v1.md) record the Wave 2 follow-up. SF-01–SF-05 are owner accepted with documented limitations where applicable; SF-06 remains `PLANNED / NOT_AUTHORIZED`. See [Project Status](../PROJECT_STATUS.md) for exact decisions, integrated M10 engineering state, and separate owner, pilot-access and student-AI gates; older snapshots below are historical records.

**Historical integrated snapshot (2026-12-10):** `main` was at `8e0873dd07afa55e9380696717aed8d74aeae0ea` with UX Modernization, M7 Mobile UX Cleanup, Batch 1 + 2A branch explanations, and M8-T09A + U1–U6 fee/concession/TFC Mentor guidance. See [Project Status](../PROJECT_STATUS.md) for current state.

**Historical M4 experience baseline (2026-11-15):** `f3c83d6499302bd49d8a33d4d067437e86cfba61` on `origin/main`. `M4_ACCEPTANCE = PASS`; `M4_TECHNICAL_CLOSEOUT = COMPLETE`; `M0_M4_EXPERIENCE_REFINEMENT = PASS`. Full test baseline 333/333 PASS; typecheck PASS. Governance remains 41 approved profiles / 116 codes; 38 identity, 26 delivery-variant, five evidence and six scope holds; family navigation INACTIVE. `REAL_STUDENT_VALIDATION = NOT_RUN`. Acceptance tag `v0.4.0-m4-acceptance` remains at `7458cc8`; no tag movement. Milestone M5 is in a bounded planning and authorization-reconciliation state.

Start with [Project Status](../PROJECT_STATUS.md) for the project state and [Current execution plan](planning/current_execution_plan.md) for the single current task map, owners, dependencies, authorization and next decisions.

**Historical M4 authority:** The [Option A owner decision](../review-evidence/m4-bounded-pilot/comprehensive-41-owner-decision.md) accepted 41 programme-level bilingual profiles. The technical closeout linked the unchanged 35-profile catalogue blob to the six existing immutable copies while retaining the nine exact college-offering associations, all holds and inactive family navigation. The [directory package](../experiments/m4-governance-census/directory-candidates-2026/README.md) remains dated source evidence, not current availability or admission evidence.

**Historical M4-era note:** The guided journey remained primary; governed Q&A was optional exploration. M2, M3 and M4 retained their recorded bounded acceptance. At that time `REAL_STUDENT_VALIDATION = NOT_RUN`, pilot readiness was not approved, M5 was in planning reconciliation, Gemini was paused and future conversational work was separate from the frozen roadmap. Current gates are in [Project Status](../PROJECT_STATUS.md).

## Milestone M5 Planning & Identity Records

- [M5-T01 input provenance and privacy contract](planning/m5_contract_spec_v1.md) — ACCEPTED
- [M5-T02 bounded official-source assessment](planning/m5_source_census_v1.md) — ACCEPTED (authorized at commit `9a6fd5c`, accepted at commit `51bb945bb4b2b591ba528b5b7885ffec9583e9bb`)
- [M5-D5 derived provisional-allotment minimum methodology](planning/m5_derived_methodology_spec_v1.md) — ACCEPTED (exact blob `3b885d3f3b05cbedbcbf9741ed72ad402abf321d` at commit `74351fcb51ac1ec699d436c1a5ae7093fda43ce4`; administrative acceptance recorded at commit `9c9ec585562c0f1e3917093034b15acb080221ba`)
- [M5 revised cohort and T03 amendment proposal](planning/m5_revised_cohort_and_t03_amendment_proposal_v1.md) — ACCEPTED (Option 3: 55 institutions, 2025/2026 scope, dual ceilings, privacy incident closed)
- [M5-T03 bounded historical identity-audit task](planning/m5_t03_identity_audit_task_v1.md) — AUTHORIZED BY OWNER
- [M5-T03 55-institution non-applicant identity audit report](planning/m5_t03_identity_audit_report_v1.md) — COMPLETED (54 SUPPORTED_EXACT, 1 HELD_NEEDS_REVIEW, 555 offerings)
- [M5-T04 clean-room extraction feasibility report](planning/m5_t04_extraction_report_v1.md) — VERIFIED & GATE A APPROVED (4,332 D5 candidate buckets across 55 colleges, 0 applicant data, benchmark spot checks PASS)
- [M5 technical closeout report](planning/m5_technical_closeout_report_v1.md) — COMPLETE & ACCEPTED (M5 decision support fully verified, Gate A approved, 536/555 offerings with history active at runtime)
- [M5 decision support execution proposal](planning/m5_decision_support_proposal_v1.md) — Planning proposal
- [M6 technical closeout report](planning/m6_technical_closeout_report_v1.md) — COMPLETE & ACCEPTED (End-to-end product V1 integration & hosting readiness)
- [M7 student validation contract](planning/m7_student_validation_contract_v1.md) — ACCEPTED (Evaluation dimensions, privacy boundaries, and participant observation protocol)
- [M7 Wave 1 feedback, audit & baseline report](planning/m7_wave_1_feedback_and_action_report_v1.md) — COMPLETE (4 student observations, 1 teacher review, F-01 to F-14 commit links, Gate A-300 baseline reconciliation)

## Content to review

- [M4 complete 84-profile / 116-code catalogue](content/m4/m4_t03_comprehensive_branch_content_review_v1.md), [six-copy decision](../review-evidence/m4-bounded-pilot/six-explanations-owner-decision.md), and [Option A decision](../review-evidence/m4-bounded-pilot/comprehensive-41-owner-decision.md) — 41 exact programme-level explanations are accepted; 38 identity holds, 26 delivery-variant holds, five evidence holds and six scope holds remain. Only L01–L09 are approved as college-offering/profile associations, and family navigation remains inactive.

- [T03 factual-scope and human Tamil review worksheet](planning/t03_factual_tamil_review_worksheet_2026-10-04.md) — start with the practical order, then J01; 20 journey/control items and all 70 question pairs, with independent NOT REVIEWED outcomes.

- [Admission answers B01–B08](content/admission/student_pov_admission_batch_int05_int08_v1.md) — INT-05–INT-08; [owner answer review accepted](content/admission/student_pov_admission_owner_review_decision_v1.md), with remaining release reviews identified there.
- [Admission evidence](content/admission/student_pov_admission_evidence_int05_int08_v1.md) and [question coverage](content/admission/student_pov_admission_coverage_int05_int08_v1.md).
- [Awareness answers A01–A07 V2](content/awareness/student_pov_awareness_batch_a01_a07_v2.md) — content direction accepted; see the [review decision](content/awareness/student_pov_awareness_review_decision_v1.md) for approval limits.
- [Awareness evidence](content/awareness/student_pov_awareness_evidence_v2.md) and [question coverage](content/awareness/student_pov_awareness_coverage_review_v1.md).
- [Student question and intent map](content/student_question_intent_review_v1.md).
- [M2 one-journey readiness proposal](planning/m2_one_journey_readiness_proposal_v1.md) and [dated bounded authorization](planning/m2_one_journey_authorization_decision_2026-10-03.md) — the bounded journey is accepted; real-student validation remains outstanding.

The [M2 question-to-domain map](planning/m2_one_journey_question_domain_map_v1.md) records the single progressive path. Tamil-equivalence review and actual student validation remain pending. Answer coverage is not final release approval.

## Folder guide

- [M4 college discovery contract](planning/m4_college_discovery_contract_v1.md) — approved for planning; later decisions separately authorize bounded owner-only implementation, but not production ingestion or student access.
- [product/](product/) — frozen mission, student journey, input/output contract and product responsibility/review documents.
- [planning/](planning/) — implementation plan and technical gap mapping. The [release roadmap](../PLAN_V1.md) remains at repository root.
- [architecture/](architecture/) — domain/data contracts, schema, data model and AI/RAG architecture addendum.
- [content/](content/) — question/intent map; [awareness/](content/awareness/) and [admission/](content/admission/) each keep answers, evidence and reviews together. [m1/](content/m1/) contains the existing approved awareness pack and Tamil copy used by the local MVP.
- [experiments/](experiments/) — Track A specifications/results and Live LLM evaluation records. Executable experiments remain in [the repository experiments folder](../experiments/track-a-rag/).
- [templates/](templates/) — reusable document templates.

## Product authority

Read [Product Mission](product/product_mission.md), [Student Journey V1](product/student_journey_v1.md) and [Student Input/Output V1](product/student_input_output_v1.md) before proposing changes. Moving documents does not change their status or authority.

## Versions and preserved records

Keep previous versions beside the current document so its review history stays easy to follow. Use the current task and dated review decisions to determine what is accepted; a version number alone does not establish approval.

The original [A01–A07 V1 response](content/awareness/student_pov_awareness_batch_a01_a07_v1.md) and intent-map response are preserved byte-for-byte, including historical machine-local links. Use this index and current evidence/review files for portable navigation. Frozen document wording and existing guidance answers are retained; link/path edits elsewhere support relocation only.

## Adding documents

Place new work in the matching folder and link review-ready content from this index. Keep descriptive filenames and version suffixes. Update repository references when a file moves, including code or data that loads a document. Keep PROJECT_STATUS.md at the repository root as the current project entry point.

</details>
