# Annual TNEA update runbook V1

**Illustration:** transition from TNEA 2026 to a future TNEA 2027 cycle. This document records a process, not 2027 rules, sources, data or approval. **Repository baseline:** `origin/main` at `46be59ee99b800ae03e96b85db22c4ce8bfc3190`; reviewed 2026-12-20. Use the [technical handbook](technical_handbook.md), [Project Status](../../PROJECT_STATUS.md) and [current execution plan](../planning/current_execution_plan.md) for operational and authorization context. Preserve the frozen [mission](../product/product_mission.md) and [student journey](../product/student_journey_v1.md).

## Update cadence and boundaries

| Kind | Required action | Examples |
| --- | --- | --- |
| **Annual mandatory review** | Recheck every year-scoped rule, source, identity, code assumption, bilingual claim and test before representing the new cycle. Modify only what new official evidence supports. | Eligibility brochure, directory, programme catalogue, year labels, source register, Mentor counselling knowledge. |
| **Counselling-round update** | Treat each official round/stage/route publication as a dated new source. Review and approve separately; do not overwrite earlier snapshots. | Seat matrix, provisional/final allotment, vacancy snapshot, official cutoff portal. |
| **Stable engineering content** | Retain unless a reviewed curriculum/source change warrants revision. Check that it does not claim to describe a particular college or admission year. | General branch and career explanations, interaction patterns, privacy controls. |
| **Optional future automation** | Propose separately; no ingestion or production promotion follows from this runbook. | Source diffing, provenance linting, yearly fixture generation, release dashboard. |

The 2026 directory and historical observations do **not** establish 2027 offerings, seats, vacancies, cutoffs, ranks or eligibility. A missing publication stays unknown. Keep General Academic and government-school 7.5% evidence separate. A seat matrix is not sanctioned intake; a vacancy snapshot is not a final admission outcome. A derived provisional-allotment minimum is not an official published closing value. Review the accepted [D5 methodology](../planning/m5_derived_methodology_spec_v1.md) before any historical data work; applicant-level processing, research retention and production promotion require their own authorization.

## Stage 1 — Acquire and register official sources

1. **Brochure and rules.** Locate the officially published admission brochure, eligibility criteria, counselling procedure and any amendments for the new year. Record exact title, issuing body, URL, publication/revision date, accessed date, document version/hash, printed/PDF page and rule scope. Do not treat a prior-year passage as current.
2. **Directory and catalogue.** Acquire official college identities/codes, districts, institution types and exact programme codes/names. Record route, source stage and each identity change. Compare against [2026 directory candidates](../../experiments/m4-governance-census/directory-candidates-2026/) and the [M4 loader](../../src/m4/approved-directory-preview.mjs); candidate records are not automatically governed records.
3. **Seat and round publications.** Register seat matrix and vacancy snapshots separately by year, quota/route, category, stage and round. For each provisional or final allotment publication, record its literal title and finality. Note unavailable rounds explicitly. Never derive an official closing cutoff from applicant rows.
4. **Historical cutoff and rank.** Check whether an official portal publishes an aggregate figure with a defined metric. Keep rank, calculated cutoff, provisional minimum and published closing value distinct. Record missing-record semantics and access restrictions. Reuse the [bounded source assessment](../planning/m5_source_census_v1.md) as a previous-year lead, not proof of current access.

For each source, assign a stable source ID and retain its original bytes/hash or an approved immutable reference under the applicable privacy and retention decision. Maintain [source register](../../data/sources.csv) and field-level provenance. A successful request proves access at that time only. Do not bypass access controls or ingest applicant rows without explicit authorization.

## Stage 2 — Inventory and assess the change

Create a review table for each source field: **2026 value and source → 2027 published value and source → NEW / MODIFIED / REMOVED / UNCHANGED / UNKNOWN / CONFLICT → proposed disposition → owner decision**. Review at least:

- [Admission-year constant](../../src/domain/constants.ts), [ELG rules](../../src/domain/rules.ts), [domain models](../../src/domain/models.ts), [eligibility validation](../../src/domain/eligibility.ts), [rule CSV](../../data/eligibility_rules.csv) and [2026 reference CSV](../../data/reference/tnea_2026_eligibility.csv). Check marks formula, stream, nativity, community, reservation and 7.5% evidence independently; do not reuse 2026 brochure pages for new rules.
- [Colleges](../../data/colleges.csv), [programmes](../../data/programmes.csv), [M4 governed records](../../src/m4/governed-pilot.ts), [approved directory projection](../../src/m4/approved-directory-preview.mjs), [college metadata](../../src/m5/cohort-metadata.ts) and the 2026 candidate CSVs. Audit code changes, renames, mergers, district changes, removed/new offerings and HELD identities. Never infer cross-year equivalence from a similar name.
- [Historical dataset manifest](../../src/m5/gate_a_cycles_manifest_v1.json), [loader and hash gate](../../src/m5/historical-data.ts), [exact comparison](../../src/m5/comparison-engine.ts), [M5 types](../../src/m5/types.ts) and the dated [research candidates](../../experiments/m5-derived-minimum-candidates/). Preserve 2024–2026 records as labelled historical evidence; append an approved new-year cycle rather than rewriting it. Research candidates remain isolated until explicit Gate A approval.
- [Mentor retrieval](../../src/mentor/knowledge-retriever.ts), [FAQ](../../src/mentor/faq-registry.ts), [practical guidance](../../src/mentor/m9-practical-guidance.ts), [year-aware context](../../src/mentor/context-resolver.ts), [M5 counselling copy](../../src/m5/counselling-guidance.ts), [bilingual copy](../../src/m5/bilingual-copy.ts), [M5 UI](../../src/ui/m5-guidance-view.ts) and [student entry](../../src/ui/student-entry.ts). Search for year literals, dates, round availability, source links and coverage counts. Re-review Tamil and English together.
- [Source and cutoff CSVs](../../data/sources.csv), [cutoffs.csv](../../data/cutoffs.csv), tests and fixture years. A file called “cutoffs” does not by itself establish an official aggregate closing metric; inspect its provenance and use.

Resolve source conflicts with an explicit hold and owner decision. Do not silently make a new-year claim from an older dataset. General educational branch copy may remain stable while year-scoped admission wording is updated.

## Stage 3 — Implement an authorized yearly change

1. Open a dedicated review branch from verified current main; record baseline SHA and preserve accepted prior-year data. The owner approves the exact source contract, annual scope and any applicant-data method **before** collection or production work.
2. In a bounded research area, validate official document identity, schema/layout, exact codes and row/page completeness where processing is separately authorized. Record source IDs, hashes, exceptions and unavailable evidence. Keep raw applicant material out of the repository and synced workspace under the accepted privacy contract.
3. Apply reviewed changes to the listed code/data locations. Keep source year, route/quota, stage, round, category, metric type and college–programme identity exact. Update source references and bilingual disclosures. Unknown and held records must fail closed while marks-free directory exploration remains available for governed options.
4. Obtain separate owner gates for governed identity/content, eligibility methodology, any derived historical data, bilingual wording, production promotion and publication. Acceptance of a source or method does not approve every downstream use. Record decisions in [Project Status](../../PROJECT_STATUS.md) and the [execution plan](../planning/current_execution_plan.md); preserve older records.

## Stage 4 — Release validation

- **Integrity:** Check source URLs/titles/dates, hashes, field provenance, exact code uniqueness, exceptions, route isolation, year/round availability, missing semantics and held-record behavior. Compare counts to *approved* scope, never assume parity with a new directory.
- **Deterministic authority:** Run [domain eligibility tests](../../tests/domain/eligibility.test.ts), [rule tests](../../tests/domain/rules.test.ts), [M4 approval tests](../../tests/ui/m4-approval-integrity.test.ts), [M5 comparison tests](../../tests/ui/m5-comparison.test.ts) and [owner scenarios](../../tests/ui/m5-owner-scenarios.test.ts). Test changed formula, eligibility and rank/cutoff non-equivalence with reviewed fixtures.
- **Mentor and copy:** Test [retrieval](../../tests/mentor/knowledge-retriever.test.ts), [FAQ](../../tests/mentor/faq-registry.test.ts), [Tamil regression](../../tests/mentor/tamil-regression.test.ts), validator/fallback and admission-year prompts. A model must not invent eligibility, counselling rules, fees, seats or admission results. Check Tamil/English factual equivalence and source/unknown labels.
- **Whole product:** `npm ci`, `npm run typecheck`, `npm test`, `git diff --check`, local link validation and real-browser mobile/desktop checks for zero-knowledge journey, directory, personal cutoff, comparison, shortlist and counselling. Use a normal Git checkout for SHA-sensitive hosting tests. Automated tests are engineering evidence, not real-student validation.

Release remains on **HOLD** if required source authority, privacy approval, owner review or an applicable regression gate is missing. Do not weaken tests to obtain a pass.

## Stage 5 — Release and rollback

Prepare a reviewable branch/PR containing a source-change ledger, approval references, exact commit SHA, test results and screenshots where UI wording changed. Merge and deploy only after their separate approvals. Compare the deployed [`GET /api/version`](../../scripts/mvp-server.mjs) commit with the approved SHA and smoke-test the key student routes; it is a version endpoint, not a dependency-health endpoint. Record the observed URL, time, SHA and result. The [technical handbook](technical_handbook.md) distinguishes code behavior from unverified Render configuration.

For rollback, use the last approved Git commit and the authorized deployment workflow, then recheck `/api/version` and student routes. Restore previous-year source/data labels intact; do not relabel an old cycle as current. Keep the failed release and evidence for diagnosis. Exact Render dashboard, backups and operator steps remain pending live verification; do not assume automated rollback exists.

## Reusable annual checklist

Copy this table for each admission year. `Status` begins `PENDING`; use `BLOCKED` for absent/conflicting evidence, `VERIFIED` only after the stated check, and `OWNER_ACCEPTED` only after the corresponding explicit decision. Owner roles below are proposed, not assignments.

| Task | Affected files or records | Official source / evidence | Proposed owner | Validation | Status |
| --- | --- | --- | --- | --- | --- |
| Freeze baseline and scope | `PROJECT_STATUS.md`, current plan | Approved main SHA and owner scope | Owner + maintainer | SHA, authorization and prior-year preservation | PENDING |
| Register brochure and rules | `data/sources.csv`, `data/reference/`, `src/domain/` | New-year official brochure/amendments | Source reviewer | Title, date, hash, page, rule diff | PENDING |
| Reconcile directory identities | `data/colleges.csv`, `data/programmes.csv`, `src/m4/`, `src/m5/cohort-metadata.ts` | Official directory and programme catalogue | Data steward + owner | Codes, types, districts, holds, exact offerings | PENDING |
| Record round evidence separately | M5 source records, `src/m5/gate_a_cycles_manifest_v1.json` if approved | Official matrix, vacancy, allotment and cutoff publications | Source reviewer + privacy owner | Year/route/stage/round/metric, hashes, gaps | PENDING |
| Update deterministic guidance | `src/domain/`, `data/eligibility_rules.csv`, `src/m5/` | Approved new-year rules and methodology | Maintainer + owner | Domain/M5 fixtures, fail-closed cases | PENDING |
| Review bilingual and Mentor content | `src/ui/`, `src/mentor/`, `src/m5/bilingual-copy.ts` | Reviewed rule/source ledger | Tamil/English reviewers | Factual parity, year awareness, grounding | PENDING |
| Run release gates | `tests/`, PR review evidence | Approved change set | Maintainer + reviewer | Typecheck, full suite, browser, privacy, links | PENDING |
| Approve and verify release | Status/plan, Git SHA, `/api/version` record | Explicit owner release/deploy decision | Owner + deployment operator | Approved SHA equals observed live SHA; rollback point | PENDING |
