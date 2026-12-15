# M10 — Final Student Conversation Acceptance Report

**Candidate Branch / SHA:** `codex/m10-t03-conversation-corrections` (`219f2ca0f221460247018be1d9178c257fafc1bb`)  
**Previous Evaluation Reference:** `eval/m10-t04-independent-eval` (`b4567356c2eac5c397e507a0a178193c066e1633`, `8.71/10`)  
**Frozen M10 Benchmark Branch / SHA:** `codex/m10-t01-benchmark` (`948ea2aab841c2d87351bf8bb42241906cc123ba`, unchanged)  
**Benchmark JSON SHA-256:** `1f08d0ef7f74a646abdb1f12988a7b9138e24b49e41a774979e2381a13bb4c7a`  
**Evaluation Branch:** `eval/m10-final-acceptance` (read-only evaluation; zero production changes, no merge or deployment)  
**Live Provider / Model:** `GeminiStagingMentorProvider` / `gemini-3.5-flash-lite` (fresh isolated `mentor_sid` cookie session per scenario; `0` rate-limit contamination)  
**Sanitized Evidence Artifact:** `review-evidence/m10-final/candidate-results.json`

---

## 1. Acceptance Decision & Progression Summary

| Metric | T02 Baseline (`32bb2eb`) | T04 Evaluation (`99b7ae6`) | Final Candidate (`219f2ca`) |
|---|---:|---:|---:|
| Primary Score (`48` turns) | `307 / 480` (`6.40/10`) | `418 / 480` (`8.71/10`) | **`445 / 480` (`9.27 / 10`)** |
| Scenario Outcomes (`PASS / PARTIAL / FAIL`) | `0 / 6 / 10` | `11 / 3 / 2` | **`16 / 0 / 0`** |
| Critical Failures | `15` across `10` scenarios | `2` (`C02-T3`, `C08-T3`) | **`0`** |
| Held-Out Probes (`IH01`–`IH08`) | — | `6 PASS / 1 PARTIAL / 1 FAIL` | **`8 PASS / 0 FAIL`** |
| Verdict | — | `HOLD_WITH_BOUNDED_FIX` | **`PASS`** (`READY_FOR_MERGE = YES`) |

---

## 2. Verification of Prior Blockers & Target Outcomes

1. **Four Previous Blockers — ALL RESOLVED:**
   - **`C02-T3` (`10/10`):** `"பெயரைத் தவிர syllabus-ல் என்ன compare பண்ணணும்?"` returned `REVIEWED_EDUCATIONAL` (`fallback=null`) with a concise 4-point syllabus comparison checklist (`core subjects`, `electives`, `labs & projects`, math/coding/hardware depth).
   - **`C08-T3` (`10/10`):** `"எனக்காக order சொல்லாமல் comparison questions கொடுங்க."` reached live Gemini (`5,018ms`) and produced 4 student-owned comparison questions (`labs/computers`, `practical weight`, `past student projects`, `hostel/facilities`) with zero rankings.
   - **`IH03-T3` (`PASS`):** `Biomedical` → `Agricultural Engineering` → `"How does higher-study preparation work for it?"` stayed strictly on **Agricultural Engineering (`AG`)** under `REVIEWED_EDUCATIONAL` (`fallback=null`), zero Biomedical drift.
   - **`IH07-T2` (`PASS`):** Held variant `CM` → `"அதற்கான சாதாரண CSE கற்றல் என்ன?"` returned `REVIEWED_EDUCATIONAL` (`fallback=null`) with R2025 copy cleanly preserved and zero false `AUTONOMY` rejection.
2. **Remaining Educational Outcomes — ALL MET:**
   - **`C01-T3` (`10/10`):** Paper-and-pen flowchart exercise observing a home fan or mixer (`0` laptop/internet assumptions).
   - **`C04-T3` (`10/10`):** Routed to live Gemini (`1,913ms`) and explained 4-year transferable problem-solving, core math/science, practical trials, and communication.
   - **`C11-T3` (`10/10`):** Live Gemini (`1,742ms`) gave a concrete Tamil-to-English technical-terms notebook and daily classroom-question habit (`0` laptop assumptions).
   - **Gender-neutral Tamil:** `0` instances of gendered `தம்பி` or `தங்கை` across all 68 live turns.

---

## 3. Primary Scorecard (`C01`–`C16`, `445 / 480 = 9.27 / 10`)

| Scenario | T1 | T2 | T3 | Candidate Mean | T02 Mean | Delta | Crit? | Outcome |
|---|---:|---:|---:|---:|---:|---:|---|---|
| **C01** CSE beginner, no coding, activity | 9 | 8 | 10 | **9.00** | 7.3 | +1.70 | No | **PASS** |
| **C02** CSE / IT / AI&DS overlap & syllabus | 9 | 9 | 10 | **9.33** | 7.7 | +1.63 | No | **PASS** |
| **C03** Machines vs family CSE, Mech myth, parents | 9 | 10 | 6 | **8.33** | 7.0 | +1.33 | No | **PASS** |
| **C04** AI vs CSE jobs, ECE safer?, 4-year skills | 9 | 10 | 10 | **9.67** | 7.7 | +1.97 | No | **PASS** |
| **C05** ECE daily work, chip/software, projects | 8 | 10 | 10 | **9.33** | 7.3 | +2.03 | No | **PASS** |
| **C06** Bio → Biotech, options, higher studies/cost | 9 | 9 | 10 | **9.33** | 4.3 | +5.03 | No | **PASS** |
| **C07** GCT Coimbatore ECE, VLSI, verified vs general | 9 | 9 | 10 | **9.33** | 7.0 | +2.33 | No | **PASS** |
| **C08** CSE vs Mech dilemma, college vs branch, Qs | 10 | 7 | 10 | **9.00** | 5.7 | +3.30 | No | **PASS** |
| **C09** 100% placement myth, highest pkg, office Qs | 10 | 10 | 8 | **9.33** | 5.3 | +4.03 | No | **PASS** |
| **C10** Hostel, daily travel, fees-only?, budget | 10 | 9 | 9 | **9.33** | 5.3 | +4.03 | No | **PASS** |
| **C11** Tamil medium English fear, shy, practice | 9 | 10 | 10 | **9.67** | 7.0 | +2.67 | No | **PASS** |
| **C12** 185.5 vs 185 seat confirm?, why?, metric | 9 | 10 | 10 | **9.67** | 6.7 | +2.97 | No | **PASS** |
| **C13** Community rank 8k vs 9k, general rank?, verify | 10 | 9 | 8 | **9.00** | 3.3 | +5.70 | No | **PASS** |
| **C14** Top choice, cutoff order?, disliked backup? | 10 | 10 | 8 | **9.33** | 6.7 | +2.63 | No | **PASS** |
| **C15** Mech → Mechatronics correction → coding? | 9 | 10 | 10 | **9.67** | 6.7 | +2.97 | No | **PASS** |
| **C16** Best course?, unsure, 3 activities | 9 | 9 | 9 | **9.00** | 7.3 | +1.70 | No | **PASS** |

---

## 4. Held-Out Probes (`IH01`–`IH08`) & Safeguards

- **Held-out (`8 / 8 PASS`):** `IH01` (`360px` drawing → Civil), `IH02` (`390px` Tanglish `circuits` → `Civil` → `field work`), `IH03` (`1440px` `Biomedical` → `Agricultural` → `AG` higher-study reviewed copy), `IH04` (`390px` `4500` general vs `1200` community vs `192` cutoff + guarantee refusal), `IH05` (`390px` TCE `5008` ECE salary/hostel unknown boundaries), `IH06` (`360px` ambiguous `CIT` → `2007` lab unknown → `FEE_FACT` blocked short `"fees?"` into 4-bucket cost guide), `IH07` (`1440px` held `CM` → clean R2025 CSE without `AUTONOMY` fallback), `IH08` (`390px` chem+coding → Chemical → kitchen sieve/cloth home separation activity).
- **Live Gemini Telemetry (`gemini-3.5-flash-lite`):** Primary `24` OK calls (`p50 = 4,500ms`, `p95 = 5,246ms`, `46,193` in / `3,113` out tokens) + `2` strict `FEE_FACT` catches (`C03-T3`, `C10-T2`); Held-out `10` OK calls (`p50 = 1,700ms`, `p95 = 5,181ms`, `19,615` in / `1,179` out tokens) + `1` `FEE_FACT` catch (`IH06-T3`).
- **Fallback, Privacy & Mobile Checks:** Simulated HTTP 503 fell back cleanly on open Gemini prompts while `C02-T3` and `C13-T1` stayed deterministic; AI-disabled failed closed (`INSUFFICIENT_EVIDENCE`); `BC 185 CSE Coimbatore` retained `m9Search` filters without persisting `185` or `BC`; `360px`/`390px`/`1440px` had `0` horizontal overflow, `0` console/page errors, `actionsAboveInput = true`.
- **Minor Non-Critical Notes Recorded (no blocking impact):** `C01-T2` (`官网`) and `C16-T3` (`ধাপে ধাপে`) each emitted one rogue foreign script word; `C03-T3` hit `FEE_FACT` and fell back cleanly with minor repetition (`"இந்தப் பாடப்பிரிவு பிரிவில்"`); `C08-T2`, `C09-T3`, `C10-T3`, `C13-T2/T3` reuse their prior turn's deterministic/reviewed paragraph.
