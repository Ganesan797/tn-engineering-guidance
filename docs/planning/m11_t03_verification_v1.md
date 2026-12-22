# M11-T03 — Governed Admission Data Integration Verification Report & Independent Codex Review Pack (T02 + T03)

- **Milestone:** `M11 — TNEA Domain Intelligence & Practical Decision Support`
- **Task ID:** `M11-T03`
- **Task Priority:** `P0` (All ten M11 gaps remain P0 mandatory milestone acceptance requirements.)
- **Original M11 Main Baseline SHA:** `7913f24c19448309efb93b1b06ca1b761262c0e3` (`origin/main`)
- **Accepted T02 Implementation SHA:** `443c7001b3608d3b591df282f42d249e0ac9a3d0`
- **Accepted T02 Handover SHA:** `1065237c85e42ea50e6debcbb46627be49374b63` (`feat/m11-t02-official-knowledge`)
- **Cumulative Implementation Branch:** `feat/m11-t03-governed-admission-data`
- **Status:** `READY_FOR_INDEPENDENT_CODEX_REVIEW` (Unmerged, undeployed; `M11-T04` not started.)

---

## 1. Governed Admission Data Audit Reconciliation

Verified directly against [`src/m5/historical-data.ts`](../../src/m5/historical-data.ts), [`src/m5/gate_a_cycles_manifest_v1.json`](../../src/m5/gate_a_cycles_manifest_v1.json), and [`src/m5/cohort-metadata.ts`](../../src/m5/cohort-metadata.ts):

| Audited Dimension | Verified Value | Reconciliation Note |
| --- | --- | --- |
| Raw manifest records (`GATE_A_APPROVED_DATASETS`) | `73,228` | Matches M11-T01 audit across 2024, 2025, and 2026 Gate A JSON manifests |
| Registered governed observations (`HISTORICAL_OBSERVATIONS.getAll()`) | `71,930` | `2024: 21,684` · `2025: 24,609` · `2026: 25,637` (`1,298` ungoverned-offering rows rejected fail-closed) |
| Governed colleges (`COHORT_300_METADATA`) | `300` | Exact cohort-300 governed college directory |
| Governed programme offerings | `2,628` | Includes `58` Self-Supporting `(SS)` offerings and `24` same-college Regular/`(SS)` dual-variant pairs |
| Quota streams | `2` | `GENERAL_ACADEMIC`, `GOVT_SCHOOL_7_5` (strictly isolated) |
| Community categories | `7` | `OC`, `BC`, `BCM`, `MBC`, `SC`, `SCA`, `ST` |
| Counselling rounds | `3` | `ROUND_1`, `ROUND_2`, `ROUND_3` (individual rounds preserved; `ALL` never synthesizes a combined cutoff) |
| Held historical observations | `218` | College `1516` held; governance generalized to any held college or offering via `O(1)` indexed checks |

---

## 2. Root Causes Fixed (`GAP-04A` & `GAP-05`)

1. **`GAP-04A` — Held College Data Exposure (Mandatory P0 Governance Correction):**
   - **Root cause:** `buildM9DeterministicCollegePreview()` and `buildM9DirectoryGrounding()` in [`src/mentor/m9-handoff.ts`](../../src/mentor/m9-handoff.ts) iterated `COHORT_300_METADATA` without checking `HISTORICAL_OBSERVATIONS.isCollegeHeld(collegeCode)`, allowing college `1516` to leak into preview rows and Gemini directory grounding. In addition, `isCollegeHeld` was hardcoded only to `"1516"`.
   - **Fix:** Generalized held-data tracking in [`src/m5/historical-data.ts`](../../src/m5/historical-data.ts) (`heldColleges`, `nonHeldColleges`, `heldOfferings`, `isObservationHeld`, `isOfferingHeld` in `O(1)` time), updated [`src/m5/comparison-engine.ts`](../../src/m5/comparison-engine.ts) to block both held colleges and held offerings, enforced fail-closed held exclusion in [`src/mentor/governed-admission-retrieval.ts`](../../src/mentor/governed-admission-retrieval.ts), and blocked held institutions from `buildM9DeterministicCollegePreview` and `buildM9DirectoryGrounding`.

2. **`GAP-05` — Incomplete Historical Admission Data Retrieval (Mandatory P0):**
   - **Root cause:** `buildM9DeterministicCollegePreview()` hardcoded `year: 2026` and `round: "ROUND_1"`, missing 2024/2025 records, missing Round 2/Round 3 observations (especially critical for `GOVT_SCHOOL_7_5`), and lacking exact dual-variant (`CS` vs. `CM (SS)`) governed retrieval.
   - **Fix:** Implemented [`src/mentor/governed-admission-retrieval.ts`](../../src/mentor/governed-admission-retrieval.ts) reusing `HISTORICAL_OBSERVATIONS` with exact multi-year (`2024`–`2026`), multi-round (`R1`, `R2`, `R3`, `ALL` individual rounds), quota/category isolation, exact Regular vs. `(SS)` variant identity (`MIT 4:CS` vs. `4:CM`), unsupported future-year (`2027`) fail-closed handling, and deterministic numerical presentation (`0` LLM number synthesis). Updated `buildM9DeterministicCollegePreview` to expose `R1–R3` for `7.5%` quota and added bounded FAQ guards in [`src/mentor/faq-registry.ts`](../../src/mentor/faq-registry.ts) so historical cutoff queries are not hijacked by generic FAQs.

---

## 3. T01 Regression Traceability & Metrics

| Benchmark Turn | Root Cause | T03 Verification Result | Remaining Downstream Dependency |
| --- | --- | --- | --- |
| `M11-J02-T1` | 7.5% FAQ hijack + R1-only preview | `PASS` — routes to `DETERMINISTIC`, returns `2026 (7.5%)` `R1–R3` observations for Coimbatore CSE BC with `0` LLM calls | Integrated live evaluation in `M11-T07` |
| `M11-J02-T3` | Hardcoded 2026 R1 preview only | `PASS` — retrieves exact governed `2024`, `2025`, `2026` records for GCT (`2005`) `CS` with `0` LLM calls and no 2027 extrapolation | Integrated live evaluation in `M11-T07` |
| `M11-J05-T4` | Held college `1516` leaked via preview | `PASS` — routes to T02 `K02` (`CANONICAL_REVIEWED`), zero `1516` leakage; direct `1516` queries return `HELD_NEEDS_REVIEW` with zero numbers | None |
| `M11-J07-T3` | Missing dual-variant governed lookup | `PASS` — retrieves exact governed `2026 R1 BC` marks for MIT (`4`) `CS [Regular]` and `CM [Self-Supporting (SS)]` matching `HISTORICAL_OBSERVATIONS` to 2 decimal places (`0` LLM calls) | Broader multi-college comparison remains `M11-T04` |

### Independent T03 Metrics

- **Numerical accuracy:** `100%` (every retrieved cutoff mark, allotment count, and locator verified directly against `HISTORICAL_OBSERVATIONS.getExactObservation()`).
- **Required data completeness:** `100%` across supported governed retrieval test cases (`2024`–`2026`, `R1`–`R3`/`ALL`, `GENERAL_ACADEMIC`/`GOVT_SCHOOL_7_5`, all `7` communities, Regular & `(SS)` variants).
- **College & programme identity correctness:** `100%` (exact canonical codes; Regular vs. `(SS)` never silently substituted).
- **Year/round/quota/category correctness:** `100%` (zero synthetic combined cutoffs; missing combinations explicitly distinguished from impossible admission; `2027` fails closed).
- **Held-data exposure:** `0` (verified on `1516` AND synthetic non-`1516` held offering across retrieval, comparison, preview, and Gemini grounding).
- **Privacy compliance:** `PASS` (`0` external LLM calls on deterministic governed retrieval paths; marks/community stay out of LLM).

---

## 4. Independent Codex Review Pack (`M11-T02` + `M11-T03` Cumulative)

- **Original M11 Baseline (`origin/main`):** `7913f24c19448309efb93b1b06ca1b761262c0e3`
- **Accepted T02 Implementation / Handover SHAs:** `443c7001b3608d3b591df282f42d249e0ac9a3d0` / `1065237c85e42ea50e6debcbb46627be49374b63`
- **T03 Cumulative Branch:** `feat/m11-t03-governed-admission-data`
- **Cumulative Changed Files (`7913f24c..HEAD`):**
  - `src/m5/historical-data.ts` (O(1) general held-data governance + `getObservationsForOffering` + `getDualVariantOfferings`)
  - `src/m5/comparison-engine.ts` (general `isOfferingHeld` fail-closed guard)
  - `src/mentor/official-tnea-knowledge.ts` (T02 `K01`–`K12` bilingual official knowledge catalog)
  - `src/mentor/governed-admission-retrieval.ts` (T03 multi-year/multi-round/dual-variant governed retrieval & formatter)
  - `src/mentor/faq-registry.ts` (T02 `K01`–`K12` FAQ integration + T03 bounded historical-cutoff precedence guard)
  - `src/mentor/router.ts` (T02 Pudhumai Penn / Tamil Pudhalvan verified scheme enrichment)
  - `src/mentor/knowledge-retriever.ts` (T02 `K01`–`K12` year-scoped governed corpus items)
  - `src/mentor/m9-handoff.ts` (T03 held-data exclusion in preview & Gemini grounding + 7.5% R1–R3 + direct governed lookup)
  - `src/mentor/index.ts` (re-exports)
  - `tests/mentor/m11-t02-official-knowledge.test.ts`, `tests/mentor/m11-t03-governed-admission-data.test.ts`, `package.json`
  - `PROJECT_STATUS.md`, `docs/planning/current_execution_plan.md`, `docs/planning/m11_tnea_domain_intelligence_implementation_plan_v1.md`, `docs/planning/m11_t02_verification_v1.md`, `docs/planning/m11_t03_verification_v1.md`
- **Verification Commands:**
  - `npm.cmd run typecheck`
  - Serial full regression: `node --test --test-concurrency=1 <all 65 test files in package.json>` (`570/570 PASS`)
  - `npm.cmd run check:docs` & `node --test tests/docs/check-docs.test.mjs`
- **Frozen Files Preserved Untouched:** `docs/planning/m11_domain_benchmark_v1.json`, `docs/planning/m11_held_out_benchmark_v1.json` *(never inspected or executed)*, `docs/planning/m11_evaluation_rubric_v1.md`, `review-evidence/m11-t01/baseline-transcripts.json`.
- **Known Limitations & Remaining Downstream Dependencies:**
  - Live Gemini evaluation not performed in T02/T03 (`M11-T07`).
  - Actual student comprehension not validated (`M11-T07` / separate authorization).
  - Remaining P0 tasks: `M11-T04` (multi-college & look-alike comparison), `M11-T05` (broad intent-routing & false-positive refusal fixes), `M11-T06` (integrated presentation & EN fallback polish), `M11-T07` (held-out benchmark & final milestone gate).

---

## 5. Gate A Independent Codex Review & Consolidated Corrections (`M11-GATE-A-CORRECTIONS`)

- **Reviewed Candidate SHA:** `5a9f34be84b00315566641ecdc676425ecf6d002`
- **Codex Gate A Review Decision:** `BLOCKED_PENDING_CORRECTIONS` (`T04_READINESS = HOLD`).
- **Detailed Review Report Availability Limitation:** Local branch `codex/m11-gate-a-review` (`44bc1407`) was not present in this checkout (`NOT_AVAILABLE_LOCALLY`); all corrections below were executed against the supplied authoritative Gate A findings (`F01`, `F02`, `F03`, and bounded held-data/privacy verification gaps) without claiming inspection of unavailable local artifacts.

### Authoritative Claim Correction Table (`F01`)

| ID | Previous Claim | Corrected Claim (TA + EN Parity) | Official Source, Authority, Clause & Year |
| --- | --- | --- | --- |
| `F01-A` (`K06`) | Claimed State Government covers `"tuition, counselling, and eligible hostel/mess expenses"` under G.O. 221 | States Government pays applicable **tuition fee, hostel fee, and development fee** for verified students allotted & admitted under 7.5% single-window counselling; explicitly distinguishes **hostel fees** from **mess expenses**; does not claim counselling fee or mess coverage without separate official proof | TNEA 2026 Information Brochure Section 7.1 & G.O. (Ms.) No. 221 (Higher Education (J2) Dept., 15.11.2021) · DoTE / Govt of TN · `https://www.tneaonline.org/` · `2026-27` |
| `F01-B` (`K03` + `router.ts` duplicate) | Asserted a universal `"Headmaster & CEO-countersigned"` Class 6–12 bonafide certificate requirement | Distinguishes primary **EMIS / Class 6–12 school study record** verification from conditional **Headmaster-issued bonafide study certificate** and district/CEO vetting where instructed by DoTE or for discrepancies; removes unsupported universal HM+CEO claim from both `K03` and `router.ts` | TN Act No. 14 of 2021 & TNEA 2026 Information Brochure Section 7.1 · Govt of TN & DoTE · `https://www.tneaonline.org/` · `2026-27` |
| `F01-C` (`K08`) | Directed students to apply directly through `pudhumaipenn.tn.gov.in` | Removes `pudhumaipenn.tn.gov.in` as a direct student self-application URL; cites `https://www.tnsocialwelfare.tn.gov.in/` for public scheme information and directs admitted students to coordinate with their **College Scholarship Nodal Officer** through the official institutional/UMIS workflow | Social Welfare & Women Empowerment Dept. — Pudhumai Penn Higher Education Assurance Scheme Guidelines · Govt of TN · `https://www.tnsocialwelfare.tn.gov.in/` · `2026-27` |

### Engineering Corrections (`F02`, `F03`, & Bounded Verification Gaps)

- **`F02` (`src/mentor/m9-handoff.ts`):** Removed the implicit `CS` / first-offering fallback when a student asks for a college's historical cutoffs without specifying a programme. College-only historical queries (generalized across all 300 governed colleges) now return a neutral programme-clarification prompt listing the college's available governed programmes (preserving exact Regular vs. `(SS)` labels, zero automatic ranking). Valid explicit programme requests and applicable carried-over context continue to work; switching to a college that does not offer a prior branch asks for clarification instead of defaulting to `CS`.
- **`F03-A` & `F03-B` (`src/mentor/governed-admission-retrieval.ts`):** Preserved exact `sourceTitle` and `locator` (publication title + page/source locator) directly in student-facing rendered output, explicitly distinguished `Derived Provisional Allotment Minimum Mark` from unavailable official closing cutoffs (`NOT_ESTABLISHED_BY_D5`), and corrected missing-record wording (TA + EN) so it states *"We do not have a verified approved historical observation..."* without ever implying that no allotment occurred or that admission was impossible.
- **Bounded Verification Gaps (`tests/mentor/m11-gate-a-corrections.test.ts`):**
  - **Held-data integration probes:** Added synthetic non-1516 college-level (`2005`) and offering-level (`4~EC` held while `4~CS` approved) probes across `HistoricalRepository`, `compareOffering`, `retrieveGovernedHistoricalRecords`, `formatGovernedHistoricalReply` (offering-specific notice), `buildM9DeterministicCollegePreview`, and `buildM9DirectoryGrounding` (`0` held numerical values leaked).
  - **Mock-provider privacy capture:** Verified actual outbound `LlmContextPayload` and `question` sent to an injected spy provider on mixed educational/PII prompts (`0` phone numbers, `0` emails, `0` raw `studentCutoff` fields).
- **Post-Correction Verification:** Strict `typecheck` PASS; focused Gate A (`4/4`) + T02 (`3/3`) + T03 (`4/4`) PASS; full offline serial regression **`574/574 PASS`** (`0` failures, `0` skipped, `0` assertions weakened); `check:docs` PASS. **Status:** `READY_FOR_FOCUSED_CODEX_RE_REVIEW` (`T04_READINESS = HOLD`).

### Final F01-B & F01-C Closure Correction (Post-Codex Re-Review of `0589f6a2`)

Codex independently closed `F01-A`, `F02`, and `F03` on `0589f6a26406e351728777806c9a0b3435e20e13` (`574/574 PASS`), leaving only `F01-B` (`K03` + `router.ts`) and `F01-C` (`K08`) open:
- **`F01-B` (`K03` + `src/mentor/router.ts`):** Removed all unsupported EMIS, Headmaster, and district/CEO procedural claims; retained officially substantiated Class 6–12 TN Government school study details (`TN Act No. 14 of 2021`, qualifying school categories, aided/private exclusion) and directed students to verify exact current documentation procedures in official TNEA instructions on `https://www.tneaonline.org/`.
- **`F01-C` (`K08`):** Removed all unsupported College Nodal Officer and institutional UMIS application workflow claims; retained verified scheme facts (`Rs. 1,000/month` DBT for eligible girl students in recognized higher education including B.E./B.Tech) and the official Social Welfare & Women Empowerment Department reference (`https://www.tnsocialwelfare.tn.gov.in/`), explicitly stating that the applicable application procedure and portal require official verification.
- **Verification:** Tamil and English parity verified; updated assertions in `m11-gate-a-corrections.test.ts` and `m11-t02-official-knowledge.test.ts`; strict `typecheck` PASS; full offline serial regression **`574/574 PASS`**; `check:docs` PASS. **Next action:** `FOCUSED_F01_CLOSURE_VERIFICATION`.
- **Owner Gate A & T03 Acceptance (`2026-12-23`):** `GATE_A_DECISION = PASS`; `M11-T03 = OWNER_ACCEPTED` at runtime baseline `e1ef22c8f4debe1e36254eac064de87615abb88f` (documented limitations preserved: exact K03/K08 procedural verification via official portals, live Gemini evaluation, and real-student validation remain pending for later gates). `M11-T04` authorized on cumulative branch `feat/m11-t04-college-branch-comparison`.
