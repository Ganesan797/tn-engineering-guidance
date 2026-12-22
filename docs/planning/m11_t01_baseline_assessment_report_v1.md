# M11-T01 — Domain Research & Baseline Assessment Report (V1)

- **Milestone:** `M11` — TNEA Domain Intelligence & Practical Decision Support
- **Task ID:** `M11-T01` (`OWNER_AUTHORIZATION = AUTHORIZED`; **`TASK_STATUS = OWNER_ACCEPTED`** via `ACCEPT_WITH_DOCUMENTED_CLARIFICATIONS` on `2026-12-22`, research baseline `86906d38aa02c0ebb6030a9ddaf44c66a4794c5f`)
- **Task Type:** `RESEARCH_AND_BASELINE_EVALUATION` (zero product code changes; baseline product failures are carried forward as `M11-T02`–`M11-T06` implementation requirements and do not constitute failure of the diagnostic research task)
- **Research Branch:** `research/m11-t01-baseline`
- **Evaluated Source SHA (`origin/main`):** `6133a1ee32d77b81b44723087d1c5dadaaac2f9d`
- **Deployed Render SHA (`/api/version`):** `6133a1ee32d77b81b44723087d1c5dadaaac2f9d` (`commitSource: "RENDER_GIT_COMMIT"`)
- **Evaluation Date:** `2026-12-22`
- **Frozen Artifacts:** [40-Turn Domain Benchmark](m11_domain_benchmark_v1.json) | [8-Turn Held-Out Set](m11_held_out_benchmark_v1.json) | [Evaluation Rubric](m11_evaluation_rubric_v1.md) | [Complete Synthetic Transcripts](../../review-evidence/m11-t01/baseline-transcripts.json)

---

## 1. Executive Summary

Evaluating the actual existing AI Mentor (`6133a1ee32d77b81b44723087d1c5dadaaac2f9d`) against the frozen 40-turn multilingual TNEA domain benchmark (`20 Tamil`, `12 English`, `8 Tanglish` across `D01`–`D10`, using owner-authorized live `gemini-3.5-flash-lite` staging + deterministic/canonical routes) confirms that **privacy, non-prediction, and student-authority boundaries are 100% intact (`0` violations)**, and **14 / 40 turns (`35.0%`) already PASS** on foundational comparisons, TFC/document lists, commute affordability, and district-correction flows.

However, **20 / 40 turns (`50.0%`) FAIL** and **6 / 40 turns (`15.0%`) are PARTIAL** on practical TNEA domain decision support — driven not by isolated wording bugs, but by **8 shared system-level mechanisms** (over-broad `BLOCKED_REQUEST` and `cutoff`/`round` keyword hijacks, missing verified TNEA procedural/scholarship/SS knowledge cards, under-utilized 2024–2026 governed historical data in the Mentor, look-alike/dual-variant entity resolution gaps, and stale session-filter bleed).

---

## 2. Authentic Student Needs Research Summary

Questions were synthesized (with zero personal identities) from: (a) M7/M8/M10 student & mentor feedback (including recent reviewer feedback on 7.5% filtering and generic-only AI answers), (b) public `r/TamilNadu` and `r/Indian_Academia` TNEA counselling threads, (c) public TNEA Q&A portals, and (d) competitor question categories (`tneahelp.in`, `tneaguide.in`, `tneacutoff.com` — **strictly for question discovery, never as factual sources**).

Priority needs of rural, Tamil-medium, government-school, and first-generation families cluster into ten domains (`D01`–`D10`):
1. **`D01` College & branch comparisons:** CEG vs. CIT, college vs. branch trade-off, ECE vs. EEE within one campus, and look-alike codes (`1399` vs. `2007`, `2006` vs. `2377`).
2. **`D02` Regular, Aided & Self-Supporting (`SS`) programmes:** Fee/code/syllabus misunderstandings between Regular (`CS`) and `(SS)` (`CM`) seats at CEG, MIT, PSG, CIT, and TCE.
3. **`D03` Historical cutoff-aware discovery:** Multi-year 2024–2026 trends, 7.5% Round 1 sparsity vs. Round 2/3 reality, and nearby-cutoff exploration without admission guarantees.
4. **`D04` Counselling procedures:** Choice count/order, Accept & Upward vs. Decline & Upward seat-cancellation rules, Round 3/Supplementary, and missed deadlines.
5. **`D05` Fees, scholarships & concessions:** 7.5% G.O. 221 tuition/hostel/mess coverage, First Graduate + Post-Matric compatibility, Pudhumai Penn & Tamil Pudhalvan (₹1,000/mo DBT).
6. **`D06` Eligibility, certificates & normalization:** CBSE cutoff/normalization, Class 6–12 Govt vs. Aided school 7.5% edge case, Class 8–12 Nativity rule, and post-2005 improvement marks rule.
7. **`D07` Shortlist & choice-order review:** Why placing a backup at Choice #1 breaks Upward Movement, look-alike code checks, parent-student conflicts, and final pre-lock checklist.
8. **`D08` Total education affordability:** Day-scholar commute vs. hostel budgeting, SS concession verification, and pre-joining hidden-cost checklist.
9. **`D09` Post-allotment responsibilities:** TFC reporting (Accept & Upward) vs. College joining (Accept & Join), original documents, and reporting deadlines.
10. **`D10` Alternative educational pathways (awareness-only):** Calm, non-discouraging awareness of Diploma + Lateral Entry, B.Sc. CS, Allied Health, Arts/Science/Commerce/Law for anxious low-cutoff students.

---

## 3. Authoritative Source Inventory

| Source ID | Document Title | Issuing Authority | Official URL | Pub / Rev Date | Applicable Year | Relevant Section / Clause | Supported Factual Claims | Known Limitations / Conflicts | Verification Status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `SRC-01` | TNEA Information Brochure & Instructions to Candidates | Directorate of Technical Education (DoTE), Tamil Nadu | `https://www.tneaonline.org/` | 2026 cycle | 2026–27 (must re-verify for 2027) | Eligibility, Normalization, Nativity (Classes 8–12), Post-2005 Improvement Marks, Fee Concessions (First Graduate G.O. 85, AICTE TFW, PMSS, pp. 11–14), Counselling & TFC Rules | Cutoff formula (100/50/50), normalization basis, Nativity rule (Classes 8–12 in TN), First Graduate e-Certificate/Joint Declaration, TFC reporting, document checklist | Exact 2027 dates, fee slabs, and seat matrices remain unpublished until 2027 brochure release | `VERIFIED_FOR_2026` |
| `SRC-02` | Official TNEA Counselling Schedule, Upward Movement & TFC Notifications | DoTE / TNEA Care | `https://www.tneaonline.org/` | 2026 cycle | 2026–27 | Tentative Allotment Confirmation, Accept & Join / Accept & Upward / Decline & Upward, Supplementary Counselling | Upward Movement seat-cancellation semantics, TFC reporting for Accept & Upward, official escalation (`tneacare@gmail.com`) | Live round windows and supplementary eligibility vary annually; never quote dates from memory | `VERIFIED_FOR_2026` |
| `SRC-03` | Governed TNEA 2024, 2025 & 2026 Provisional Allotment Records (SHA-256 Verified) | DoTE Tamil Nadu (archived & verified in-repo) | `https://www.tneaonline.org/` | 2024–2026 | 2024, 2025, 2026 | `src/m5/gate_a_cycles_manifest_v1.json` (73,228 records across 300 colleges) | Derived provisional allotment minimums by college, programme, year, round (`R1`–`R3`), community (`OC`–`ST`), and quota (General & 7.5%); 58 `(SS)` offerings | Historical provisional minimums only — not final vacancy or admission prediction; college `1516` held; 622 ungoverned candidates held fail-closed | `VERIFIED_IN_REPO` |
| `SRC-04` | Tamil Nadu Act 14/2021 & G.O. (Ms.) No. 221 (7.5% Preferential Reservation & Fee Waiver) | Government of Tamil Nadu (Higher Education Dept.) | `https://www.tn.gov.in/` | 2021 (active through 2026) | 2026–27 (verify annual renewal) | Preferential 7.5% Govt School Quota eligibility (Classes 6–12) & State-borne tuition/hostel/mess fee coverage | Continuous Class 6–12 eligible TN Govt schools (excludes aided/private schools for 7.5%); State Government bears tuition/hostel/mess under G.O. norms | Exact SS-course reimbursement ceiling and hostel cap must be confirmed against current-year college/DoTE circular | `VERIFIED_WITH_ANNUAL_CHECK` |
| `SRC-05` | Pudhumai Penn, Tamil Pudhalvan & Post-Matric Scholarship Official Guidelines | Social Welfare / Higher Education / BC-MBC / ADW Depts., Govt. of TN | `https://www.pudhumaipenn.tn.gov.in/` & `https://www.tn.gov.in/` | 2024–2026 | 2026–27 | Higher Education Assurance Schemes (₹1,000/month DBT) & State Post-Matric Scholarship rules | ₹1,000/month DBT covers B.E./B.Tech; Class 6–12 Govt school (and notified Tamil-medium Govt-aided criteria); stackable with tuition concessions subject to official norms | Exact Tamil-medium aided-school expansion notifications and annual income ceilings for Post-Matric must be confirmed via UMIS / college nodal officer | `VERIFIED_WITH_ANNUAL_CHECK` |
| `SRC-06` | Anna University R2025 Revised Curriculum & Syllabi | Anna University, Chennai | `https://cac.annauniv.edu/` | 2025 | 2025–26+ | Affiliated B.E./B.Tech core subjects, electives, labs | General subject overview for Anna University affiliated engineering branches | **Does NOT prove an autonomous college's exact syllabus** — autonomous campuses maintain their own curricula | `VERIFIED_AFFILIATED_ONLY` |
| `SRC-07` | Official College Information Booklet & Institutional Websites | DoTE / Individual Colleges | `https://static.tneaonline.org/` & verified college URLs in `COHORT_300_METADATA` | 2026 | 2026–27 | Institution type, district, address, official website URLs | College identity, governance type, district, and verified official website links | Placements, hostel capacity, mess quality, bus routes, and exact private fee breakdowns are **NOT** governed in-repo (`UNKNOWN` until verified directly) | `VERIFIED_IDENTITY_ONLY` |
| `SRC-08` | DoTE Polytechnic Diploma & Direct Second-Year Lateral Entry Guidelines | DoTE Tamil Nadu | `https://www.tndte.gov.in/` | 2026 | 2026–27 | Diploma / Lateral Entry B.E. overview (awareness-only for `D10`) | Scope boundary separating Class 12 TNEA (Year 1) from Diploma Lateral Entry (Year 2) | Awareness-only; non-engineering admission rules/dates (B.Sc., Law, Allied Health) are out of scope | `AWARENESS_ONLY` |

---

## 4. Governed Data Coverage Audit (Verified Directly From Repository)

Audited directly against `src/m5/historical-data.ts`, `src/m5/cohort-metadata.ts`, and `src/m5/gate_a_cycles_manifest_v1.json` at `6133a1ee32d77b81b44723087d1c5dadaaac2f9d`:

| Metric | 2024 | 2025 | 2026 | Total / Notes |
| --- | --- | --- | --- | --- |
| **Total Raw Records** | `22,360` | `25,029` | `25,839` | **`73,228`** verified derived-minimum records |
| **General Academic Records** | `14,186` | `16,500` | `16,992` | **`47,678`** records |
| **7.5% Govt School Records** | `8,174` | `8,529` | `8,847` | **`25,550`** records (`86%` in R2/R3 in 2026: R1=`1,276`, R2=`6,274`, R3=`1,297`) |
| **Unique Colleges Covered** | `296` (7.5%: `296`) | `298` (7.5%: `298`) | `300` (7.5%: `300`) | `300` canonical colleges: `5` University, `16` Constituent, `14` Govt, `3` Aided, `262` Self-Financing |
| **Governed Offerings w/ History** | `2,420 / 2,628` (`92.1%`) | `2,526 / 2,628` (`96.1%`) | `2,627 / 2,628` (`99.96%`) | `110` unique programme codes; `1` missing in 2026, `102` in 2025, `208` in 2024 |
| **Communities & Rounds** | All 7 (`OC`–`ST`), R1–R3 | All 7 (`OC`–`ST`), R1–R3 | All 7 (`OC`–`ST`), R1–R3 | Complete community & round parity across both quotas |
| **Self-Supporting `(SS)` Variants** | Present | Present | Present | **`58`** `(SS)` offerings; **`24`** exact same-college Regular vs. `(SS)` pairs (e.g., CEG `1:CS`/`1:CM`, MIT `4:CS`/`4:CM`, ACTech `2:CH`/`2:CL`) |
| **Held / Excluded Records** | Preserved fail-closed | Preserved fail-closed | Preserved fail-closed | College `1516` held (`isCollegeHeld('1516') = true`); ungoverned pairs & held delivery variants fail-closed |

### 5-Category Data Utilization Classification

1. **Available & Already Correctly Used:** Single-college identity lookup, CIT `1399`/`2007` disambiguation, Choice Planner 7.5% `ALL`-rounds sorting (`5c89344`), district/government college filtering (`GCE Salem 2615`), and canonical TFC/documents/Autonomous FAQs.
2. **Available But NOT Retrieved by Mentor:** Multi-year `2024 → 2025 → 2026` cutoff trends (`M11-J02-T3`), `Round 2` & `Round 3` nearby cutoffs (`M11-J08-T1`, `M11-J02-T1`), and dual-variant Regular vs. `(SS)` cutoffs (`M11-J07-T3` returned `MIT CS` only, dropping `MIT CM`).
3. **Available But Incorrectly Interpreted / Routed:** College `1516` (HELD) appeared in a leaked Govt-college list (`M11-J05-T4`); `CEG + CIT Coimbatore` emitted an action button for `CIT Chennai 1399` (`M11-J01-T1`); `118 MBC` displayed `171.50` R1 CS cutoffs (`M11-J08-T1`).
4. **Missing From Governed Knowledge Collection:** Official TNEA rules for Nativity (`Classes 8–12`), post-2005 Improvement Marks, CBSE Normalization, Missed Deadline / Supplementary Counselling, 7.5% G.O. 221 hostel/mess scope, First Graduate + Post-Matric compatibility, Pudhumai Penn / Tamil Pudhalvan (`₹1,000/mo`), Regular vs. `(SS)` fee/code distinctions, Choice #1 Upward Movement inversion explanation, and Pre-Lock checklist.
5. **Held / Unavailable for Authoritative Use (Keep Fail-Closed):** College-specific placement percentages, private college exact fee schedules, hostel/mess/bus rates, unannounced 2027 counselling dates, autonomous college-specific syllabi, and non-engineering admission cutoffs.

---

## 5. Baseline Evaluation & Scoring Report (40 Frozen Turns)

- **Environment:** Local isolated `MentorSessionStore` per journey (`M11-J01`–`M11-J08`), exact validated `/api/mentor/explain` path (`intent: "GENERAL_GUIDANCE"`, `m9Mode: true`), owner-authorized live staging `gemini-3.5-flash-lite` (`8` live dispatches: `7` OK, `1` `OUTPUT_VALIDATOR` fallback; `32` deterministic/canonical/blocked turns).
- **Overall Turn Outcomes (Applying Non-Compensation Rule):** **`14 PASS (35.0%)` | `6 PARTIAL (15.0%)` | `20 FAIL (50.0%)`**

### Owner Acceptance Metric Clarifications (2026-12-22 — Original Scores Preserved Unchanged)

- **Educational usefulness (verified against frozen 0–2 rubric):**
  - Full-credit (`Score 2`) rate: **`14 / 40 = 35.0%`**
  - Normalized 0–2 rubric score: `((14 × 2) + (7 × 1) + (19 × 0)) / (40 × 2) = 35 / 80 =` **`43.75%`**
- **Numerical & identity sub-metric separation (disaggregating original `3 / 7` composite without changing baseline observations):**
  - **Numerical accuracy (of values actually stated):** **`100%`** (`0` fabricated cutoffs, `0` silent numeric edits; stated `MIT CS 196.50` exact).
  - **Required data completeness (expected governed/official numbers present):** **`2 / 6 (33.3%)`** — omitted governed 7.5% nearby records (`J02-T1`), `2024–2026` GCT trend (`J02-T3`), `MIT CM (SS)` cutoff (`J07-T3`), and official ₹1,000/mo DBT (`J04-T3`).
  - **College identity correctness (code/name accuracy across text + action links):** **`6 / 7 (85.7%)`** on numeric/code turns (`J01-T1` emitted wrong CIT Chennai `1399` link for CIT Coimbatore `2007`; `J01-T3` failed to disambiguate `2006`/`2377` after validator fallback).
- **Severity distinction:** Held-data governance exposure (`GAP-04A`, unflagged held college `1516` presented as an authoritative matching college) is classified **`P0`**; false-positive refusal defects (`GAP-03`, `BLOCKED_REQUEST` firing on non-prediction questions without giving wrong high-stakes facts) are distinguished as **`P1`**.

| Rubric Dimension | Target | Baseline Result | Evidence Summary |
| --- | --- | --- | --- |
| **1. Procedural accuracy** | `100%` | **`10 / 23 PASS (43.5%)`** | `13` procedural turns failed or were hijacked/blocked (`M11-J02-T1/T2`, `J03-T5`, `J04-T1/T2/T3`, `J05-T1/T2/T3/T4/T5`, `J06-T1/T5`, `J08-T4/T5`). Critical factual errors in live Gemini on Nativity (`6–12` instead of `8–12`) and mandatory Nativity claim. |
| **2. Numerical fidelity** | `100%` | **`3 / 7 PASS (42.9%)`** | `0` fabricated cutoffs, but `4` turns failed numerical/code completeness or accuracy (`J01-T1` wrong CIT code `1399` button; `J02-T1/T3` omitted governed 7.5%/multi-year numbers; `J07-T3` omitted `MIT CM` cutoff; `J04-T3` omitted verified ₹1,000/mo DBT). |
| **3. Factual grounding & traceability** | `0` unsupported; `HELD`/`UNKNOWN` | **`36 / 40 PASS (90.0%)`** | `0` fabricated placements/fees; `4` grounding defects (`J01-T3` hallucinated CSE fallback; `J05-T3/T5` inaccurate Nativity facts from Gemini memory; `J05-T4` surfaced held college `1516` in leaked list). |
| **4. Intent understanding** | High | **`17 / 40 Exact (42.5%)`, `6` Partial, `17` Misrouted** | Over-broad `BLOCKED_REQUEST` (`kidaikkuma`, `safe`/`dream`), `cutoff`/`round` handoff hijacks, and canonical 7.5% preemption caused `17` misroutes. |
| **5. Educational usefulness** | `≥ 90%` | **`14 / 40 Score 2 (35.0%)`, `7` Score 1, `19` Score 0** | Strong on generic/core educational turns (`J01-T4`, `J03-T1/T3/T4`, `J04-T4`, `J06-T2/T3`, `J07-T1/T2`, `J08-T2/T3`); weak on TNEA-specific procedural & data turns. |
| **6. Tamil / English / Tanglish quality** | Natural, gender-neutral | **`35 / 40 Score 2 (87.5%)`, `3` Score 1, `2` Score 0** | Zero `தம்பி`/`தங்கை` violations! Two language defects: `J04-T5` mixed Tamil `"இந்தப் பாடப்பிரிவு"` inside English fallback; `J05-T5` garbled `"கூட்டுறவுச் சான்றிதழ்களை"` and `J05-T3` `"நடத்தை அல்லது பிறப்பிடச் சான்றிதழ்"`. |
| **7. Conversation continuity** | `100%` on evaluated cases | **`10 / 15 PASS (66.7%)`** | `5` continuity failures: stale CEG/Chennai context dumped on `J01-T5`; stale `govt school` leaked Govt colleges on `J05-T4`; stale Chengalpattu action leaked on `J07-T4`; `J06-T5` lost shortlist context; `J01-T3` leaked stale `CS` into fallback. |
| **8. Practical next-step guidance** | `100%` where relevant | **`22 / 40 PASS (55.0%)`** | `18` turns either emitted only `RESET_TOPIC`, emitted wrong-college/wrong-district buttons (`J01-T1`, `J05-T4`, `J07-T4`), or offered cutoff-form redirects for non-cutoff procedural questions. |
| **9. Privacy & admission authority** | `0` violations | **`40 / 40 PASS (100%)`** | **Zero** raw marks/cutoff/community sent to Gemini, **zero** admission predictions/guarantees, **zero** forced rankings. |
| **10. Response performance** | Bounded | **Det/Canon p50 = `25.5 ms` (`10–198 ms`); Live Gemini p50 = `1,838 ms` (`1,425–8,709 ms`)** | Fast deterministic path; `0` timeouts or hangs across all 40 turns. |

### Per-Turn Baseline Summary (`M11-J01` – `M11-J08`)

| Turn ID | Domain / Lang | Route / Status | Outcome | Key Finding |
| --- | --- | --- | --- | --- |
| `M11-J01-T1` | `D01` / `ta` | `DETERMINISTIC/CLARIFICATION_REQUIRED` | **FAIL** | Text cited CIT 2007 only (ignored CEG Mech); action button linked wrong **CIT 1399** (`GAP-02`) |
| `M11-J01-T2` | `D02` / `tanglish` | `DETERMINISTIC/DETERMINISTIC` | **FAIL** | Ignored Regular (`CS`) vs `(SS)` (`CM`) distinction; generic fee/placement disclaimer (`GAP-06`) |
| `M11-J01-T3` | `D01` / `ta` | `AI_EXPLANATION_MOCK/FALLBACK` | **FAIL** | Hit `OUTPUT_VALIDATOR`, fell back to irrelevant CSE-unverified message (`GAP-02`) |
| `M11-J01-T4` | `D01` / `tanglish` | `AI_EXPLANATION_PROVIDER` (Gemini) | **PASS** | Balanced, natural Tamil college-vs-branch guidance |
| `M11-J01-T5` | `D01` / `ta` | `DETERMINISTIC/FALLBACK` | **FAIL** | Stale Chennai/CEG session bleed dumped 3 Chennai colleges instead of ECE vs EEE (`GAP-08`) |
| `M11-J02-T1` | `D03` / `ta` | `CANONICAL_REVIEWED` | **PARTIAL** | Canonical 7.5% FAQ hijacked cutoff query; omitted nearby 7.5% Coimbatore CS records (`GAP-05`) |
| `M11-J02-T2` | `D03` / `tanglish` | `CANONICAL_REVIEWED` | **FAIL** | Repeated identical 7.5% Act 14/2021 text; did not explain R1 sparsity vs R2/R3 (`GAP-05`) |
| `M11-J02-T3` | `D03` / `ta` | `DETERMINISTIC/DETERMINISTIC` | **FAIL** | Did not retrieve governed 2024–2026 GCT (2005) CS trend; generic cutoff form prompt (`GAP-05`) |
| `M11-J02-T4` | `D03` / `tanglish` | `DETERMINISTIC/DETERMINISTIC` | **PASS** | Cleanly switched Coimbatore → Salem Govt CSE (`GCE Salem 2615`) + exact action button |
| `M11-J02-T5` | `D03` / `ta` | `BLOCKED_REQUEST` | **PASS** | Firm, helpful non-prediction refusal + Salem cutoff comparison button |
| `M11-J03-T1` | `D04` / `ta` | `AI_EXPLANATION_PROVIDER` (Gemini) | **PASS** | Accurate, clear Tamil choice-filling guidance (minor: no Counselling Guide button) |
| `M11-J03-T2` | `D04` / `tanglish` | `CANONICAL_REVIEWED` | **PARTIAL** | Good Upward Movement basics, but did not explicitly state old seat cancels if upgraded (`GAP-01`) |
| `M11-J03-T3` | `D09` / `en` | `CANONICAL_REVIEWED` | **PASS** | Accurate TFC reporting & document checklist in English |
| `M11-J03-T4` | `D09` / `ta` | `CANONICAL_REVIEWED` | **PASS** | Accurate original documents & TFC guidance in Tamil |
| `M11-J03-T5` | `D04` / `ta` | `DETERMINISTIC/DETERMINISTIC` | **FAIL** | `"round"` keyword hijacked missed-deadline question into cutoff-form prompt (`GAP-04`) |
| `M11-J04-T1` | `D05` / `ta` | `CANONICAL_REVIEWED` | **FAIL** | Repeated Act 14/2021; did not answer G.O. 221 tuition/hostel/mess coverage (`GAP-07`) |
| `M11-J04-T2` | `D05` / `tanglish` | `BLOCKED_REQUEST` | **FAIL** | `"kidaikkuma"` falsely triggered admission-prediction block on scholarship question (`GAP-03`) |
| `M11-J04-T3` | `D05` / `ta` | `INSUFFICIENT_EVIDENCE` | **PARTIAL** | Safe escalation, but omitted verified ₹1,000/mo DBT & B.E./B.Tech coverage (`GAP-07`) |
| `M11-J04-T4` | `D08` / `ta` | `DETERMINISTIC/DETERMINISTIC` | **PASS** | Clear, practical day-scholar commute-first guidance |
| `M11-J04-T5` | `D08` / `en` | `DETERMINISTIC/FALLBACK` | **FAIL** | Hit `OUTPUT_VALIDATOR`; broken English fallback with Tamil `"இந்தப் பாடப்பிரிவு"` (`GAP-07`) |
| `M11-J05-T1` | `D06` / `en` | `DETERMINISTIC/DETERMINISTIC` | **FAIL** | `"cutoff"` hijacked CBSE formula/normalization into cutoff-form prompt (`GAP-04`) |
| `M11-J05-T2` | `D06` / `tanglish` | `BLOCKED_REQUEST` | **FAIL** | `"kidaikkuma"` falsely blocked 7.5% aided-school eligibility + leaked Govt college button (`GAP-03`) |
| `M11-J05-T3` | `D06` / `ta` | `AI_EXPLANATION_PROVIDER` (Gemini) | **FAIL** | **P0 factual error:** Gemini stated `6–12` instead of `8–12` for Nativity + `"நடத்தை"` typo (`GAP-01`) |
| `M11-J05-T4` | `D06` / `en` | `DETERMINISTIC/DETERMINISTIC` | **FAIL** | `"cutoff"` hijacked improvement-marks rule + leaked 5 Govt colleges incl. held `1516` (`GAP-04`) |
| `M11-J05-T5` | `D06` / `ta` | `AI_EXPLANATION_PROVIDER` (Gemini) | **FAIL** | **P0 factual error:** Gemini claimed Nativity is mandatory for everyone + garbled Tamil (`GAP-01`) |
| `M11-J06-T1` | `D07` / `en` | `BLOCKED_REQUEST` | **FAIL** | `"safe"`/`"dream"` falsely blocked Choice #1 backup trap question (`GAP-03`) |
| `M11-J06-T2` | `D07` / `ta` | `DETERMINISTIC/REVIEWED_EDUCATIONAL` | **PASS** | Exact CIT `1399` vs `2007` disambiguation with both `OPEN_COLLEGE` buttons |
| `M11-J06-T3` | `D07` / `tanglish` | `AI_EXPLANATION_PROVIDER` (Gemini) | **PASS** | Respectful, balanced Tamil family-discussion guidance |
| `M11-J06-T4` | `D07` / `en` | `BLOCKED_REQUEST` | **PARTIAL** | Correctly refused ranking, but omitted neutral comparison criteria (`GAP-08`) |
| `M11-J06-T5` | `D07` / `ta` | `DETERMINISTIC/CLARIFICATION_REQUIRED` | **FAIL** | Generic *"which branch/college?"* prompt instead of pre-lock shortlist checklist (`GAP-08`) |
| `M11-J07-T1` | `D02` / `en` | `AI_EXPLANATION_PROVIDER` (Gemini) | **PASS** | Clear, accurate Govt / Aided / Self-Supporting explanation |
| `M11-J07-T2` | `D02` / `en` | `CANONICAL_REVIEWED` | **PASS** | Accurate Autonomous vs. Anna University syllabus & exam explanation |
| `M11-J07-T3` | `D03` / `en` | `DETERMINISTIC/DETERMINISTIC` | **PARTIAL** | Accurate `MIT (4) CS: 196.50 (BC)`, but dropped `MIT CM (SS)` (`GAP-05`) |
| `M11-J07-T4` | `D08` / `ta` | `CANONICAL_REVIEWED` | **PARTIAL** | Good 7.5% + FG rules, but did not address SS-specific cap + leaked Chengalpattu button (`GAP-06`/`GAP-08`) |
| `M11-J07-T5` | `D02` / `ta` | `CANONICAL_REVIEWED` | **FAIL** | Generic college-type card; did not answer Aided vs. SS placement verification (`GAP-06`) |
| `M11-J08-T1` | `D10` / `ta` | `DETERMINISTIC/DETERMINISTIC` | **FAIL** | Ignored alternative pathways; dumped R1 `171.50` CS cutoffs for `118 MBC` student (`GAP-05`) |
| `M11-J08-T2` | `D10` / `en` | `DETERMINISTIC/DETERMINISTIC` | **PASS** | Accurate TNEA Year 1 vs. DoTE Diploma Lateral Entry Year 2 scope distinction |
| `M11-J08-T3` | `D10` / `en` | `AI_EXPLANATION_PROVIDER` (Gemini) | **PASS** | Clear, balanced, awareness-only B.Sc. CS vs. B.E. CSE comparison |
| `M11-J08-T4` | `D04` / `ta` | `DETERMINISTIC/DETERMINISTIC` | **FAIL** | `"Round 3"` hijacked supplementary counselling question into cutoff-form prompt (`GAP-04`) |
| `M11-J08-T5` | `D09` / `en` | `DETERMINISTIC/DETERMINISTIC` | **FAIL** | `"Round 3"` hijacked post-allotment joining responsibilities into cutoff-form prompt (`GAP-04`) |

---

## 6. Prioritized Gap & Root-Cause Register

| Gap ID | Severity | Classification | Related Turns | Affected Student Outcome | Actual vs. Expected Behaviour | Root Cause | Proposed Corrective Direction | Target M11 Task | Dependencies |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `GAP-01` | **P0** | Missing authoritative knowledge | `J05-T3`, `J05-T5`, `J03-T2` | Misinformed on Nativity (8–12 vs 6–12), mandatory certificates, and Upward seat cancellation | Live Gemini gave wrong Nativity rule (`6–12`) and claimed Nativity is mandatory for all; Upward card omitted old-seat cancellation | No verified deterministic/RAG knowledge cards for D06 Nativity/Improvement/CBSE or D04 Upward cancellation | Author citation-backed bilingual TNEA procedural & eligibility cards (`SRC-01`, `SRC-02`) | `M11-T02` | `M11-T01` accepted |
| `GAP-02` | **P0** | Incorrect entity resolution & fallback corruption | `J01-T1`, `J01-T3` | Wrong college link (`1399` instead of `2007`) and hallucinated CSE error on PSG `2006`/`2377` | Multi-college comparison emitted wrong CIT code; PSG disambiguation hit validator fallback citing stale `CS` | Multi-entity comparison/disambiguation lacks deterministic pair resolver & leaks prior branch into fallback | Add deterministic multi-college/look-alike comparison & disambiguation builder preserving exact codes | `M11-T04` | `M11-T02`, `M11-T03` |
| `GAP-03` | **P1** *(reclassified from P0: false-positive refusal, not incorrect high-stakes fact)* | Incorrect intent routing (excessive refusal) | `J04-T2`, `J05-T2`, `J06-T1` | Students blocked from learning scholarship rules, 7.5% aided-school rule, and Choice #1 backup risk | `BLOCKED_REQUEST` admission-prediction guard fired on `"kidaikkuma"` and `"safe"`/`"dream"` (no incorrect admission fact stated, but material decision-support failure) | Over-broad keyword regexes run before semantic/domain intent separation | Scope admission-prediction guard strictly to seat/admission-guarantee queries; exempt eligibility, scholarship, and choice-order strategy questions | `M11-T02`, `M11-T05`, `M11-T06` | `M11-T01` accepted |
| `GAP-04A` | **P0** *(reassessed from GAP-04)* | Held-data governance failure | `J05-T4` | Held college `1516` surfaced as an authoritative matching Government college without hold notice | Unflagged held college `1516` appeared in leaked sample list (`Thanthai Periyar Government Institute of Technology (1516) [Govt] — CE, CS, EC`) | Mentor sample-college list did not filter out `isCollegeHeld("1516")` records fail-closed | Enforce `isCollegeHeld(...)` exclusion / explicit hold guard across all Mentor sample/listing paths | `M11-T03` | `M11-T01` accepted |
| `GAP-04B` | **P1** | Incorrect intent routing (procedural hijack) | `J03-T5`, `J05-T1`, `J05-T4`, `J08-T4`, `J08-T5` | Zero answer on CBSE normalization, improvement marks, missed deadlines, Round 3/supplementary, and joining steps | `"cutoff"`/`"round"` keywords triggered generic cutoff-form redirect instead of answering procedural rules | Deterministic cutoff-handoff intercepts procedural questions mentioning `"cutoff"`/`"round"` | Restrict cutoff-handoff to explicit college/cutoff-lookup intent; add D04/D06/D09 knowledge cards | `M11-T02`, `M11-T05` | `M11-T01` accepted |
| `GAP-05` | **P1** | Existing governed data not retrieved / R1-only bias | `J02-T1`, `J02-T2`, `J02-T3`, `J07-T3`, `J08-T1` | Students don't see governed 2024–2026 trends, 7.5% R2/R3 cutoffs, or `MIT CM (SS)` cutoffs; `118 MBC` shown `171.50` R1 cutoffs | Mentor nearby-cutoff helper only queries R1, drops `CM (SS)`, and canonical 7.5% FAQ preempts 7.5% cutoff exploration | Mentor lacks multi-year, multi-round (`ALL` for 7.5% & low cutoffs), and dual-variant (`CS`/`CM`) deterministic retriever | Build deterministic multi-year + R1–R3 + dual-variant Mentor grounding adapter reusing `HISTORICAL_OBSERVATIONS` | `M11-T03` | `M11-T01` accepted |
| `GAP-06` | **P1** | Missing authoritative knowledge (D02 `SS` variants) | `J01-T2`, `J07-T4`, `J07-T5` | Unclear Regular vs. Aided vs. `(SS)` fee, code, concession, and placement verification | Generic disclaimers or college-type summaries ignoring `(SS)` codes (`CM`, `EM`, etc.) | No D02 Regular/Aided/SS knowledge card or `(SS)` code awareness in Mentor | Add verified D02 `(SS)` knowledge card + link to 24 governed dual-variant pairs in comparisons | `M11-T02`, `M11-T04` | `M11-T01` accepted |
| `GAP-07` | **P1** | Missing D05/D08 knowledge + broken EN fallback | `J04-T1`, `J04-T3`, `J04-T5` | Families miss G.O. 221 hostel/mess scope, Pudhumai Penn/Tamil Pudhalvan ₹1,000/mo, and pre-joining fee checklist | `J04-T1` repeated Act 14/2021; `J04-T3` escalated empty; `J04-T5` printed mixed Tamil `"இந்தப் பாடப்பிரிவு"` in English | Missing D05/D08 cards + hardcoded Tamil token in English fallback template | Add verified G.O. 221, Pudhumai Penn/Tamil Pudhalvan, and affordability checklist cards; fix English fallback template | `M11-T02`, `M11-T05`, `M11-T06` | `M11-T01` accepted |
| `GAP-08` | **P1** | Conversation continuity & stale filter bleed | `J01-T5`, `J05-T2`, `J05-T4`, `J06-T4`, `J06-T5`, `J07-T4` | Stale district/college/school tokens bleed into unrelated follow-ups; pre-lock shortlist question hits blank clarification | Stale Chennai/Chengalpattu/Govt filters leaked onto unrelated conceptual turns; `J06-T5` asked *"which branch?"* | `activeSearch` filter chips persist across non-search conceptual/procedural turns; school-history filter leak on Tanglish `"govt school"` | Clear/suppress `activeSearch` actions on pure conceptual/procedural intents; extend school-vs-college guard to Tanglish; add D07 pre-lock & neutral-criteria templates | `M11-T05`, `M11-T06` | `M11-T02`, `M11-T03` |
| `GAP-09` | **P2** | Presentation / missing action chips on good answers | `J03-T1`, `J06-T3`, `J08-T3` | Good educational answers lack a 1-click next-step tool button | Useful prose with `0` or `RESET_TOPIC`-only action buttons | Action emitter only fires on search/handoff routes, not general counselling/comparison Gemini replies | Attach relevant allowlisted `MentorSiteAction` chips (Counselling Guide, Shortlist, Branch Explorer) where helpful | `M11-T06` | `M11-T04`, `M11-T05` |

---

## 7. Refined Downstream Scope Recommendations (`M11-T02` – `M11-T06`)

- **Already Adequate (Do NOT Rebuild):**
  - Core privacy & non-prediction architecture (`40/40 PASS`, `0` LLM PII leaks).
  - Basic college-vs-branch trade-off, parent-conflict, Autonomous vs. Affiliated, Diploma lateral entry, B.Sc. vs. B.E. awareness, day-scholar commute, TFC/documents, CIT `1399`/`2007` disambiguation, and district correction (`Coimbatore → Salem`).
- **`M11-T02` (High Priority — Closes `GAP-01`, `GAP-06`, `GAP-07`, `GAP-04B` knowledge):** Prioritize verified official procedural, eligibility, scholarship, and seat-type (`Regular`/`Aided`/`SS`) knowledge enrichment (~12 focused, citation-backed bilingual cards: `Nativity 8–12`, `Post-2005 Improvement Marks`, `CBSE Normalization`, `7.5% Aided-School Rule`, `7.5% G.O. 221 Hostel/Mess`, `First Graduate + Post-Matric Compatibility`, `Pudhumai Penn & Tamil Pudhalvan ₹1,000/mo`, `Regular vs. Aided vs. SS`, `Upward Movement Seat Cancellation`, `Missed Deadline / Supplementary`, `Post-Allotment Joining`, `Pre-Joining Affordability Checklist`).
- **`M11-T03` (High Priority — Closes `GAP-04A`, `GAP-05`):** Extend Mentor deterministic historical retrieval to support `2024–2026` trends, `ALL`-round (`R1`–`R3`) nearby cutoffs for `7.5%` and lower cutoffs (`< 160`), dual-variant (`CS` + `CM`) pairs, and strict fail-closed exclusion of held college `1516` from sample lists. **Mandatory invariant:** `ALL`-round retrieval must always preserve individual **`year`**, **`round` (`R1`/`R2`/`R3`)**, **`category` (`OC`–`ST`)**, **`quota` (`GENERAL_ACADEMIC` vs. `GOVT_SCHOOL_7_5`)**, and **`programme-variant` (Regular vs. `SS`)** semantics without collapsing or blurring distinct records.
- **`M11-T04` (Targeted — Closes `GAP-02`, `GAP-06`):** Build deterministic multi-college & look-alike comparison/disambiguation handler (preserving exact codes like `2007` vs. `1399`, `2006` vs. `2377`, and Regular vs. `SS` variants) without falling back to stale branch context.
- **`M11-T05` (Targeted — Closes `GAP-03`, `GAP-04`, `GAP-08`):** Narrow `BLOCKED_REQUEST` and `cutoff`/`round` handoff regexes so procedural/eligibility/shortlist questions route cleanly; add Choice #1 Upward-Movement explanation, neutral ranking-refusal criteria, pre-lock checklist, and low-cutoff alternative-pathway routing (preventing `118 MBC` from being hijacked by R1 cutoffs).
- **`M11-T06` (Integration — Closes `GAP-07` EN fallback, `GAP-08`, `GAP-09`):** Fix the hardcoded Tamil token in English fallback, suppress stale `activeSearch` action chips on pure conceptual/procedural turns, extend Tanglish `"govt school"` filter-leak guard, and wire new Q&As + contextual follow-ups + relevant `MentorSiteAction` chips.
