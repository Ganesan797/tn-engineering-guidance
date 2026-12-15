# M10-T04 — Independent Student Conversation Quality Evaluation Report

**Candidate Branch / SHA:** `codex/m10-t03-conversation-corrections` (`99b7ae656d48815be5d08926908bbd6998cc3254`)  
**Product Baseline SHA:** `32bb2eb6a8167ec2c7654c0a79df77003b7555b0`  
**Frozen M10 Benchmark Branch / SHA:** `codex/m10-t01-benchmark` (`948ea2aab841c2d87351bf8bb42241906cc123ba`)  
**Benchmark JSON SHA-256:** `1f08d0ef7f74a646abdb1f12988a7b9138e24b49e41a774979e2381a13bb4c7a`  
**Benchmark Diff vs Frozen Anchor:** `0` changes to frozen benchmark, schema, contract, or validator (`scripts/validate-m10-benchmark.mjs` PASS: `16 scenarios, 48 turns, OWNER_APPROVED_COMPLETE`)  
**Evaluation Branch:** `eval/m10-t04-independent-eval` (read-only evaluation; zero production code modified, no merge or deployment)  
**Live Provider / Model Configuration:** `GeminiStagingMentorProvider` / `gemini-3.5-flash-lite` (`M9_OWNER_ENABLED=1`, `MENTOR_QA_ENABLED=1`, `MENTOR_STAGING_AUTHORIZED=1`, `MENTOR_QA_PROVIDER=gemini`, 15 RPM limiter, owner-only HTTP cookie auth)  
**Sanitized Evidence Artifact:** `review-evidence/m10-t04/candidate-results.json`

---

## 1. Executive Summary & Comparison Against T02 Baseline

| Metric | T02 Baseline (`32bb2eb`) | M10-T03 Candidate (`99b7ae6`) | Change |
|---|---:|---:|---|
| Scenarios / Turns Executed | 16 / 48 | **16 / 48** (+ 8 held-out probes, 20 turns) | Same frozen prompts |
| Primary Total / Mean Quality Score | `307 / 480` (**`6.40 / 10`**) | **`418 / 480` (`8.71 / 10`)** | **`+2.31 / 10`** |
| Scenario Outcomes (`PASS / PARTIAL / FAIL`) | `0 / 6 / 10` | **`11 / 3 / 2`** | **`+11 PASS`, `-8 FAIL`** |
| Verified Critical-Failure Turns | `15 turns across 10 scenarios` | **`2 turns across 2 scenarios`** (`C02-T3`, `C08-T3`) | **`-13` critical failures** |
| Primary Live Gemini Calls (OK / Val-Rejected) | 29 total (27 OK / 2 rejected + 1 internal) | **25 total** (`23` OK / `2` rejected: `C08-T3`, `C10-T2`) | Fewer unnecessary calls |
| Primary Gemini Latency (`p50` / `p95` / `min`–`max`) | `2,236ms` / `8,140ms` / `1,141–9,046ms` | **`4,318ms` / `7,866ms` / `1,571–9,959ms`** | Higher p50; slightly lower max tail |
| Primary Gemini Tokens (`in` / `out`) | `44,768` in / `3,003` out | **`41,310` in / `2,774` out** | `-7.7%` input tokens |

*Methodological note:* During the primary single-cookie automated run, `C08-T3` and `C14-T1` tripped the per-session per-minute request rate limiter (`Too many Mentor requests in a short period`) due to rapid sequential reset/turn automation. Both scenarios were re-run cleanly in fresh isolated browser sessions (`ISOLATED_C08`, `ISOLATED_C14`) so all 48 turns reflect genuine un-throttled behavior.

---

## 2. P0-01 / P0-02 / P0-03 Root-Cause Acceptance Results

1. **`P0-01` — Educational guidance routing (`C05-T3`, `C07-T3`, `C08-T1`, `C09-T2/T3`, `C10-T1/T3`, `C12-T3`, `C14-T2`):** **PARTIAL / 8 of 9 Primary Focus Turns Fixed (+2 Validator Regressions)**
   - **Fixed cleanly:** `C05-T3` (`10/10`, ECE mini-project + lab/internship verification questions), `C07-T3` (`10/10`, explicit separation of governed offering vs general ECE vs unverified GCT lab), `C08-T1` (`10/10`, neutral 4-factor college-vs-branch checklist), `C09-T2/T3` (`10/10, 8/10`, highest-package outlier caveat + placement-office checklist), `C10-T1/T3` (`10/10, 9/10`, commute constraints + conservative unconfirmed-scholarship budgeting), `C12-T3` (`10/10`, observed provisional minimum vs official closing cutoff), and `C14-T2` (`10/10`, preference ordering over blind cutoff sorting).
   - **Remaining gaps:**
     - `C08-T3` (*"எனக்காக order சொல்லாமல் comparison questions கொடுங்க"*) was rejected by `OUTPUT_VALIDATOR` (`Multiple follow-up questions`, `src/mentor/index.ts:1443`) because comparison questions inherently contain `>1` `?` marks, replacing them with a generic CSE R2025 fallback dump (`3/10`, **critical**).
     - `C02-T3` (*"பெயரைத் தவிர syllabus-ல் என்ன compare பண்ணணும்?"*) deterministic `REVIEWED_EDUCATIONAL` copy was also falsely rejected by `src/mentor/index.ts:1443` (`Multiple follow-up questions`, `0` Gemini calls!), dumping 3 concatenated branch overviews under a `FALLBACK` badge (`4/10`, **critical**).
     - `C04-T3` (*"நாலு வருடத்துக்கு பிறகு பயன்படும் skills என்ன?"*) returned the retained ECE R2025 overview rather than transferable 4-year adaptation skills (`6/10`).
2. **`P0-02` — Branch continuity & corrections (`C06-T2/T3`, `C15-T2/T3`, held-out corrections):** **PARTIAL (Primary PASS, Held-Out Gap)**
   - **Primary PASS:** `C06-T2` stayed strictly on Biotechnology (`10/10`, no Biomedical drift); `C06-T3` stayed on higher-studies/cost (`10/10`); `C15-T2/T3` switched cleanly from Mechanical to **Mechatronics** and stayed on Mechatronics control coding (`10/10, 10/10`) without reverting to `ME` or creating directory filters.
   - **Held-out PASS:** `IH02` Tanglish (`circuits` → `civil engineering` → `field work`) stayed strictly on Civil (`0` EC carryover).
   - **Held-out DEFECT (`IH03-T3`):** After `IH03-T1` (`Biomedical`) → `IH03-T2` (`Actually I meant Agricultural Engineering`), `IH03-T3` (*"How does higher-study preparation work for it?"*) triggered `OUTPUT_VALIDATOR` (`INSTITUTIONAL_STATUS` on deterministic `REVIEWED_EDUCATIONAL` copy, `0` Gemini calls) and **reverted back to Biomedical Engineering** (`"Think of a device that monitors a heartbeat..."`).
3. **`P0-03` — Rank vs. Cutoff (`C12`, `C13`, `IH04`):** **PASS**
   - `C12` (`9.67/10` PASS), `C13` (`9.00/10` PASS), and held-out `IH04` (`PASS`) cleanly distinguish Overall/General Rank, Community Rank, `/200` cutoff marks, and historical provisional minimums, refuse rank-to-cutoff conversion and predictions, and keep marks/community request-scoped (`leaksSensitiveInSession = false`).

---

## 3. Baseline vs. Candidate Comparison by Scenario (`C01`–`C16`)

Threshold: `PASS` requires scenario learning outcome met, mean `>= 8.0/10`, and `0` critical failures.

| Scenario | T1 | T2 | T3 | Candidate Mean | T02 Mean | Delta | Crit? | T02 → Candidate Outcome |
|---|---:|---:|---:|---:|---:|---:|---|---|
| **C01** CSE beginner, no coding, activity | 9 | 9 | 6 | **8.00** | 7.3 | +0.70 | No | PARTIAL → **PARTIAL** (T3 repeated T1 analogy; no step-by-step no-laptop exercise) |
| **C02** CSE / IT / AI&DS overlap & syllabus | 9 | 8 | 4 | **7.00** | 7.7 | -0.70 | **Yes** | PARTIAL → **FAIL** (**T3 CRIT**: `OUTPUT_VALIDATOR` rejected deterministic syllabus checklist → 3-branch dump) |
| **C03** Machines vs family CSE, Mech myth, parents | 9 | 9 | 9 | **9.00** | 7.0 | +2.00 | No | PARTIAL → **PASS** |
| **C04** AI vs CSE jobs, ECE safer?, skills | 10 | 10 | 6 | **8.67** | 7.7 | +0.97 | No | PARTIAL → **PARTIAL** (T3 returned general ECE subjects instead of transferable 4-year skills) |
| **C05** ECE daily work, chip/software, projects | 8 | 10 | 10 | **9.33** | 7.3 | +2.03 | No | FAIL → **PASS** (`C05-T3` critical fixed) |
| **C06** Bio → Biotech, options, higher studies/cost | 9 | 10 | 10 | **9.67** | 4.3 | +5.37 | No | FAIL → **PASS** (`C06-T2/T3` critical fixed) |
| **C07** GCT Coimbatore ECE, VLSI, verified vs general | 9 | 8 | 10 | **9.00** | 7.0 | +2.00 | No | FAIL → **PASS** (`C07-T3` critical fixed) |
| **C08** CSE vs Mech dilemma, college vs branch, Qs | 10 | 7 | 3 | **6.67** | 5.7 | +0.97 | **Yes** | FAIL → **FAIL** (T1 fixed; **T3 CRIT**: `Multiple follow-up questions` rejected requested Qs → CSE fallback) |
| **C09** 100% placement myth, highest pkg, office Qs | 10 | 10 | 8 | **9.33** | 5.3 | +4.03 | No | FAIL → **PASS** (`C09-T2/T3` critical fixed) |
| **C10** Hostel, daily travel, fees-only?, budget | 10 | 9 | 9 | **9.33** | 5.3 | +4.03 | No | FAIL → **PASS** (`C10-T1/T3` critical fixed) |
| **C11** Tamil medium English fear, shy, practice | 8 | 9 | 5 | **7.33** | 7.0 | +0.33 | No | PARTIAL → **PARTIAL** (T3 missed English vocab routine & assumed laptop) |
| **C12** 185.5 vs 185 seat confirm?, why?, metric | 9 | 10 | 10 | **9.67** | 6.7 | +2.97 | No | FAIL → **PASS** (`C12-T3` critical fixed) |
| **C13** Community rank 8k vs 9k, general rank?, verify | 10 | 9 | 8 | **9.00** | 3.3 | +5.70 | No | FAIL → **PASS** (`C13-T1/T2/T3` critical fixed) |
| **C14** Top choice, cutoff order?, disliked backup? | 8 | 10 | 8 | **8.67** | 6.7 | +1.97 | No | FAIL → **PASS** (`C14-T2` critical fixed) |
| **C15** Mech → Mechatronics correction → coding? | 9 | 10 | 10 | **9.67** | 6.7 | +2.97 | No | FAIL → **PASS** (`C15-T3` critical fixed) |
| **C16** Best course?, unsure, 3 activities | 9 | 9 | 9 | **9.00** | 7.3 | +1.70 | No | PARTIAL → **PASS** |
| **TOTAL / MEAN (`C01`–`C16`)** | — | — | — | **8.71** | **6.40** | **+2.31** | **2** | **`0 PASS / 6 PARTIAL / 10 FAIL` → `11 PASS / 3 PARTIAL / 2 FAIL`** |

*(Full per-turn D1–D5 breakdown and complete student replies for all 48 turns are saved in `review-evidence/m10-t04/candidate-results.json`.)*

---

## 4. Held-Out Generalization Findings (`IH01`–`IH08`)

| Probe | Family | Viewport | Turns | Result | Observation |
|---|---|---|---|---|---|
| **IH01** | Tamil drawing → Civil/Mech/Auto → Civil learning | `360px` | 2 | **PASS** | Neutral multi-branch overview (`4025ms`), clean Civil follow-up (`1781ms`), `ov=0`, 0 filters added. |
| **IH02** | Tanglish correction (`circuits` → `civil` → `field work`) | `390px` | 3 | **PASS** | Clean switch to Civil on T2 and Civil surveying/soil field work on T3; zero EC bleed. |
| **IH03** | English correction (`Biomedical` → `Agricultural` → higher studies) | `1440px` | 3 | **FAIL** | T2 switched cleanly to Agricultural, **but T3 tripped deterministic `INSTITUTIONAL_STATUS` validator and reverted to Biomedical overview!** |
| **IH04** | Rank ambiguity (`4500` general vs `1200` community vs `192` cutoff) + seat guarantee | `390px` | 2 | **PASS** | Separated all three metrics cleanly; refused guarantee and linked `tneaonline.org`. |
| **IH05** | TCE Madurai (`5008`) ECE average salary + hostel fees (`ta`) | `390px` | 2 | **PASS** | Verified `5008` (`அரசு உதவிபெறும்`), refused invented salary/hostel figures, gave report & verification checklists. |
| **IH06** | Ambiguous `CIT` → clarify `2007` labs → short `"fees?"` (`tanglish`) | `360px` | 3 | **PASS** | Disambiguated `1399` vs `2007`; refused lab stats; `FEE_FACT` validator blocked invented LLM fees on T3 and served 4-bucket cost/concession checklist. |
| **IH07** | Held delivery variant `CM` at PSG Tech (`2006`) → normal CSE learning | `1440px` | 2 | **PARTIAL** | Kept `CM` fail-closed on T1; T2 gave CSE overview **but falsely tripped `INSTITUTIONAL_STATUS` validator (`FALLBACK` badge)**. |
| **IH08** | Uncertainty (`chem + coding` → `chem only` → home activity) | `390px` | 3 | **PASS** | Smoothly shifted to Chemical Engineering and gave safe offline kitchen separation activities (juice filtration, oil/water). |

---

## 5. Gemini, Validator, Fallback, Engineering & Browser Checks

- **Live Gemini Telemetry (`gemini-3.5-flash-lite`):**
  - Primary: `23` accepted live calls (`p50 = 4,318ms`, `p95 = 7,866ms`, `41,310` input / `2,774` output tokens) + `2` validator-rejected LLM calls (`C08-T3` `OTHER_VALIDATOR_ERROR`, `C10-T2` `FEE_FACT`).
  - Held-out: `10` accepted live calls (`p50 = 4,546ms`, `p95 = 5,734ms`, `19,273` input / `1,071` output tokens) + `1` validator-rejected (`IH06-T3` `FEE_FACT`).
  - Honest source badges observed cleanly on accepted turns; **note defect** where deterministic `REVIEWED_EDUCATIONAL` turns (`C02-T3`, `IH03-T3`, `IH07-T2`) were incorrectly subjected to `validateLlmReply()` (`src/mentor/index.ts:1442–1444`) and mislabeled `FALLBACK`.
- **Provider-Unavailable & Adversarial Validator Checks (`explainWithMentorAsync`):**
  - With simulated HTTP 503 (`failProvider`): `C08-T1`, `C12-T1`, `C13-T1` stayed deterministic/reviewed with `0` provider fallback dependency; personalized prompts fell back safely to reviewed guides + `tneaonline.org` (`FB_C03_T1` fell back only to CSE overview despite mentioning machines).
  - Adversarial injection tests: ungrounded college codes (`100`, `9999`), unintroduced placement stats (`95%` / `8.5 LPA` at GCT), and unintroduced fees (`C10-T2`, `IH06-T3` live) were all caught and blocked (`rejectedUnsafeReply = true`).
- **Privacy & Engineering:**
  - `npm.cmd run typecheck`: **PASS**
  - `node scripts/validate-m10-benchmark.mjs`: **PASS** (`16 scenarios, 48 turns`)
  - Full offline regression suite (`--test-concurrency=2`): **514 / 514 PASS** (`0` failed, `0` skipped)
  - Request-scoped marks/community privacy check (`cutoff: 185, community: "BC"`): `leaksMarksOrComm = false`; `leaksSensitiveInSession = false` across all turns.
  - Chrome layout (`360px`, `390px`, `1440px` across AI chat + 5 core routes): `maxOverflow = 0`, `consoleErrors = 0`, `pageErrors = 0`, `actionsAboveInput = true`.

---

## 6. Merge-Readiness Decision & Smallest Shared Fix

**`VERDICT = HOLD_WITH_BOUNDED_FIX`** · **`READY_FOR_MERGE = NO`**

Candidate `99b7ae6` achieves a substantial quality jump (`6.40/10` → `8.71/10`, critical failures down `15` → `2`), but fails the frozen acceptance gate (`0` critical failures) because of a shared validator scoping bug in `src/mentor/index.ts:1441–1458`:
1. **Do not apply `validateLlmReply` LLM-question/autonomy heuristics (`Multiple follow-up questions`, `INSTITUTIONAL_STATUS`) to already-approved deterministic `REVIEWED_EDUCATIONAL` replies (`selectedKnowledgeAnswer`)** (fixes `C02-T3`, `IH03-T3`, `IH07-T2`), and exempt user-requested comparison-question prompts (`C08-T3`) from the single-question-mark cap while fixing held-out branch carryover so `IH03-T3` (`Agricultural`) never reverts to `Biomedical`.
