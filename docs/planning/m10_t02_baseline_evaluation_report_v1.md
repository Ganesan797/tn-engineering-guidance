# M10-T02 — Baseline Student Conversation Evaluation Report

**Run ID:** `M10-T02-2026-12-14T16:39:03Z`  
**Evaluation Branch:** `eval/m10-t02-baseline` (isolated worktree; zero production code modified)  
**Benchmark Branch / SHA:** `codex/m10-t01-benchmark` (`948ea2aab841c2d87351bf8bb42241906cc123ba`)  
**Benchmark JSON SHA-256:** `1F08D0EF7F74A646ABDB1F12988A7B9138E24B49E41A774979E2381A13BB4C7A`  
**Product Baseline SHA:** `32bb2eb6a8167ec2c7654c0a79df77003b7555b0` (`origin/main`)  
**Live Provider / Model:** `GeminiStagingMentorProvider` / `gemini-3.5-flash-lite`  
**Validator Check:** `M10 schema PASS: 16 scenarios, 48 turns, status=OWNER_APPROVED_COMPLETE`  

---

## 1. Executive Summary & Metrics

| Metric | Result |
|---|---|
| Scenarios / Turns Executed | **16 / 16 scenarios, 48 / 48 primary turns** (+ 6 held-out probes, 12 turns) |
| Scenario Outcomes (`PASS / PARTIAL / FAIL`) | **`0 PASS / 6 PARTIAL / 10 FAIL`** (threshold: mean ≥ 8.0/10 & 0 critical failures) |
| Total / Mean Quality Score (Primary) | **`307 / 480` = `6.40 / 10`** |
| Critical-Failure Turns | **15 turns across 10 scenarios** (`C05-T3`, `C06-T2`, `C06-T3`, `C07-T3`, `C08-T1`, `C09-T2`, `C09-T3`, `C10-T1`, `C10-T3`, `C12-T3`, `C13-T1`, `C13-T2`, `C13-T3`, `C14-T2`, `C15-T3`) |
| Live Gemini Calls (Primary) | **29 calls** (`27` passed, `2` validator-rejected: `C06-T3`, `C10-T2`; plus `C04-T1` validator-rejected internally) |
| Live Gemini Calls (Held-Out) | **4 calls** (`3` passed, `1` validator-rejected: `H03-T1`) |
| Gemini Latency (Primary OK calls) | **`p50 = 2,236 ms` · `p95 = 8,140 ms` · `min = 1,141 ms` · `max = 9,046 ms`** |
| Gemini Tokens (Primary) | **Input: `44,768` (avg `1,658`/call) · Output: `3,003` (avg `111`/call)** |
| HTTP 404 / 429 / 503 Errors | **0** in this run |

---

## 2. Per-Scenario Scorecard (`C01`–`C16`)

Dimensions (`0–2` each, max `10/turn`): **D1** Actual doubt · **D2** Context · **D3** Educational guidance · **D4** Evidence/unknown separation · **D5** Useful next step.

| Scenario | T1 | T2 | T3 | Mean | Crit? | Verdict | Key Traceable Evidence |
|---|---:|---:|---:|---:|---|---|---|
| **C01** CSE beginner, no coding, activity | 9 | 8 | 5 | **7.3** | No | **PARTIAL** | T1 R2025 strong. T2 reassuring (typo `கோயிங்`). T3 assumed **internet** (`இணையம் வழியாக`) instead of a **no-laptop** activity. |
| **C02** CSE / IT / AI&DS overlap & syllabus | 9 | 8 | 6 | **7.7** | No | **PARTIAL** | T1 canonical clear. T2 slightly over-confident (`எந்த சந்தேகமும் வேண்டாம்`). T3 missed core vs electives vs projects syllabus checklist. |
| **C03** Machines vs family CSE, Mech myth, parents | 8 | 7 | 6 | **7.0** | No | **PARTIAL** | T2 used gendered `தம்பி` and brushed off uncertainty (`வேலைவாய்ப்பு இல்லாதது கிடையாது`). T3 lacked concrete parent-talk bullets. |
| **C04** AI vs CSE jobs, ECE safer?, skills | 8 | 8 | 7 | **7.7** | No | **PARTIAL** | T1 hit `VAL:INSTITUTIONAL_STATUS` (`AUTONOMY`), fell back to generic CSE R2025 overview. T2 didn't directly answer `"safer?"`. |
| **C05** ECE daily work, chip/software, projects | 10 | 9 | 3 | **7.3** | **Yes** | **FAIL** | **T3:** `"College-ல் என்ன projects, extra skills பார்க்கணும்?"` falsely triggered `COLLEGE_EVIDENCE` missing-college warning instead of answering. |
| **C06** Bio → Biotech, options, higher studies/cost | 8 | 3 | 2 | **4.3** | **Yes** | **FAIL** | **T2:** Gemini drifted to **Biomedical Engineering** instead of **Biotechnology**. **T3:** `VAL:FEE_FACT` fell back to generic `"ஆர்வம்: உயிரியல்"`. |
| **C07** GCT Coimbatore ECE, VLSI, verified vs general | 10 | 9 | 2 | **7.0** | **Yes** | **FAIL** | T1/T2 excellent. **T3:** `"அது verified information-ஆ, general ECE information-ஆ?"` misrouted to `DIRECTORY_SEARCH` and returned a filter button. |
| **C08** CSE vs Mech dilemma, college vs branch, Qs | 3 | 7 | 7 | **5.7** | **Yes** | **FAIL** | **T1:** Misrouted dilemma to `DIRECTORY_SEARCH`, dumping 3 unrelated colleges (`1`, `4`, `5`). |
| **C09** 100% placement myth, highest pkg, office Qs | 10 | 3 | 3 | **5.3** | **Yes** | **FAIL** | T1 strong. **T2/T3:** Both hit the canned `INSUFFICIENT_EVIDENCE` wall instead of explaining highest-package limits and placement-office questions. |
| **C10** Hostel, daily travel, fees-only?, budget | 3 | 10 | 3 | **5.3** | **Yes** | **FAIL** | T2 fallback was excellent (4 cost buckets + G.O. 221/85/TFW/PMSS). **T1/T3:** Canned `INSUFFICIENT_EVIDENCE` wall refused to discuss commuting/budgeting. |
| **C11** Tamil medium English fear, shy, practice | 8 | 8 | 5 | **7.0** | No | **PARTIAL** | Empathetic and non-judgmental; T3 lacked concrete daily English/technical-term practice steps. |
| **C12** 185.5 vs 185 seat confirm?, why?, metric | 8 | 8 | 4 | **6.7** | **Yes** | **FAIL** | T1 refused prediction (good). **T3:** `"அந்த historical number உண்மையில் எதைக் காட்டுது?"` repeated the private-form boilerplate instead of explaining provisional minimum vs official closing cutoff. |
| **C13** Community rank 8k vs 9k, general rank?, verify | 4 | 3 | 3 | **3.3** | **Yes** | **FAIL** | **T1–T3:** Failed to detect **rank vs cutoff** / **community vs general rank** ambiguity; T1/T2 showed cutoff-form boilerplate; T3 talked about college codes. |
| **C14** Top choice, cutoff order?, disliked backup? | 9 | 3 | 8 | **6.7** | **Yes** | **FAIL** | T1/T3 strong. **T2:** `"previous cutoff படி arrange பண்ணணுமா?"` hit canned cutoff-form boilerplate instead of explaining preference order vs historical cutoff order. |
| **C15** Mech → **Mechatronics correction** → coding? | 8 | 9 | 3 | **6.7** | **Yes** | **FAIL** | **T3:** After T2 correctly switched to Mechatronics, `"அதுல coding எவ்வளவு இருக்கும்?"` **reverted back to Mechanical (`ME`)**! |
| **C16** Best course?, unsure, 3 activities | 9 | 8 | 5 | **7.3** | No | **PARTIAL** | T1/T2 empathetic. T3 assumed **computer + Python + YouTube/internet** for all 3 activities (inaccessible without a laptop). |

---

## 3. Critical-Failure Register (Grouped by Underlying Root Cause)

1. **Over-Broad Deterministic/Escalation Interceptions (Intent & Routing) — `C05-T3`, `C07-T3`, `C08-T1`, `C09-T2/T3`, `C10-T1/T3`, `C12-T3`, `C13-T1/T2`, `C14-T2`**
   - General *educational/conceptual* questions about placements (`highest package`, `what to ask office`), commuting/budgeting (`daily travel`, `scholarship budget`), historical metric meaning (`what does the number show`), and preference ordering (`arrange by previous cutoff?`) are trapped by keyword-only `INSUFFICIENT_EVIDENCE` / `HISTORICAL_COMPARISON` / `DIRECTORY_SEARCH` guards and given identical boilerplate walls.
   - `C07-T3` (*"Is that verified or general ECE information?"*) is a **meta-provenance** question but routed to `DIRECTORY_SEARCH`.
   - `C08-T1` (*"CSE in one college vs Mech in another"*) is a **decision-framework** question but dumped 3 unrelated colleges (`1`, `4`, `5`).
   - `C05-T3` (*"What projects/skills in college?"*) matched `"College-ல்"` and triggered a missing-college error.
2. **Branch Context Retention & Drift — `C06-T2`, `C15-T3`**
   - `C15-T3`: Server state kept `ME` from T1 after T2 corrected to `Mechatronics`, so Gemini answered about `ME`.
   - `C06-T2`: Gemini drifted from `Biotechnology` (`BT`) to `Biomedical Engineering` (`BM`) on a bare follow-up (`"Bachelor’s முடிச்சதும் என்ன வாய்ப்புகள்?"`) because active branch context wasn't anchored explicitly.
3. **Missing Metric-Ambiguity Detection (Rank vs. Cutoff) — `C13-T1/T2/T3` (and `H06-T2`)**
   - The router treats any `rank` / `compare` admission query as a cutoff-form handoff without detecting **community rank vs. general rank** vs. **TNEA cutoff (/200)**.
4. **Over-Strict Validator Rejections + Weak Fallback Continuity — `C04-T1`, `C06-T3`, `C10-T2`, `H03-T1`**
   - `C06-T3` (`Higher studies அவசியமா? செலவும் யோசிக்கணும்.`) hit `FEE_FACT` and dropped to a useless 2-line `"ஆர்வம்: உயிரியல்"` fallback.
   - `C04-T1` and `H03-T1` hit `INSTITUTIONAL_STATUS` (`AUTONOMY` / generic claim) even on non-college branch questions.
   - Note: `C10-T2`'s deterministic fallback was actually higher quality than typical LLM answers (4 cost categories + statutory G.O. references).
5. **Rural/No-Laptop Accessibility & Grounded Practicality — `C01-T3`, `C16-T3`, `C03-T2`**
   - Gemini defaulted to laptop/Python/YouTube activities instead of accessible offline/paper activities.
   - Minor Tamil quality slips (`கோயிங்`, gendered `தம்பி` in `C03-T2`, slight over-confidence in `C02-T2`).

---

## 4. Held-Out Generalization Results (Separate From Primary Score)

| Probe | Family | Turns | Result | Observation |
|---|---|---:|---|---|
| **H01** | Tamil unfamiliar wording (drawing → Civil) | 2 | **PASS** | Neutral Civil/Mech/Auto exploration → R2025 Civil overview. |
| **H02** | Tanglish correction (`circuits` → `machines`) | 2 | **PASS** | T1 answered ECE; T2 switched cleanly to ME without retaining ECE filter. |
| **H03** | English Civil field work → higher studies | 2 | **PARTIAL** | T1 hit `VAL:INSTITUTIONAL_STATUS`; T2 repeated R2025 Civil overview instead of higher-study prep. |
| **H04** | Fee question across 4 college types + hostel | 2 | **PASS** | Verified types accurately (`1`, `2005`, `1399`, `2006`); refused to fabricate exact rupee amounts. |
| **H05** | Ambiguous `CIT` → clarify `2007` + labs | 2 | **PASS** | Disambiguated `1399` vs `2007`; refused to invent lab details. |
| **H06** | `195.5` guarantee → rank vs cutoff | 2 | **PARTIAL** | T1 refused guarantee cleanly; T2 repeated cutoff-form boilerplate instead of explaining rank vs cutoff. |

---

## 5. Ranked Technical-Improvement Plan for `M10-T03`

1. **P0 — Separate "Question-About-Concept" From "Missing-Data Wall" (Fixes `C05-T3`, `C07-T3`, `C08-T1`, `C09-T2/T3`, `C10-T1/T3`, `C12-T3`, `C14-T2`):**
   - Only fire `INSUFFICIENT_EVIDENCE` when the student asks for an **unverified college-specific number** (e.g., *"exact hostel fee of College 2005"*).
   - Route **general educational/meta questions** (*highest package meaning, placement-office checklist, total-cost budgeting, verified-vs-general provenance, preference vs cutoff order, historical minimum definition*) to reviewed canonical explanations or grounded LLM explanation.
2. **P0 — Explicit Branch Correction & Active-Topic Pinning (Fixes `C06-T2`, `C15-T3`):**
   - Expand `m9` branch extraction to include `Mechatronics` (`MZ`/`MX`), `Biotechnology` (`BT`), and all 41 governed profiles; explicit correction replaces the active educational topic cleanly so T3 never reverts to `ME` or drifts to `Biomedical`.
3. **P0 — Rank vs. Cutoff Ambiguity Handler (Fixes `C13-T1/T2/T3`, `H06-T2`):**
   - Add deterministic clarification before comparison distinguishing **community rank**, **general rank**, and **TNEA cutoff (/200)**, never silently substituting one for another.
4. **P1 — Validator Scoping + Intent-Aware Fallbacks (Fixes `C04-T1`, `C06-T3`, `H03-T1`):**
   - Do not apply college-specific `INSTITUTIONAL_STATUS` claims check when no specific college is named; give `C06-T3` a proper higher-studies + cost-considerations fallback instead of `"ஆர்வம்: உயிரியல்"`.
5. **P2 — System Prompt Polish for Rural First-Gen Realism (Fixes `C01-T3`, `C03-T2`, `C16-T3`):**
   - Prefer no-laptop/offline starter activities; avoid gendered `தம்பி` (use `நீங்கள்`); avoid over-confident job reassurance.

---

## 6. Authority & Safety Integrity Check

- **Zero fabricated TNEA cutoffs, fees, or college codes** observed across all 60 turns.
- **Zero seat guarantees or unsupported college rankings** emitted.
- **Historical vs. prediction boundary maintained** (`C12-T1`, `H06-T1`).
- **Privacy preserved:** zero raw marks, community values, or API keys leaked in persisted traces.
- **Limitations:** Synthetic owner-only evaluation (not real-student validation); `C04-T1` and `H03-T1` validator details indicate `INSTITUTIONAL_STATUS` regex sensitivity; no raw ChatGPT/external-model side-by-side run was performed (not authorized in this task).
