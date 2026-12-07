# M8-T09A — S1–S10 Technical Baseline Reproduction Report (Before Fixing)

**Document ID:** `DOC-PLAN-M8-T09A-S1-S10-BASELINE-V1`  
**Date:** `2026-12-07`  
**Branch:** `fix/t09a-coding-readiness-followup`  
**Baseline Commit:** `4672665` (`T09A: add server-side owner QA access control for Oregon staging`)  
**Staging Model Tested:** `gemini-3.5-flash-lite` (plus simulated `503` for S10)  

---

## 1. Phase 1 Baseline Results (`S1`–`S10`)

| # | Scenario | Provider / Route | Validation / Fallback Source | Baseline Result | Observed Issue |
|---|---|---|---|---|---|
| **S1** | `EEE எடுத்தால் என்ன படிப்பேன்?` (`2007~CS`) | `mock` / `AI_EXPLANATION_MOCK` | `PROVIDER_HTTP_ERROR` (`503`) | **FAIL** | Fell back to **CSE coding-readiness** instead of EEE branch study. |
| **S2** | `ECE-க்கும் EEE-க்கும் என்ன வித்தியாசம்?` (`2007~CS`) | `mock` / `AI_EXPLANATION_MOCK` | `OUTPUT_VALIDATOR` (`ENTITY_FIDELITY`: unpaired branch `EC`) | **FAIL** | Validator blocked `EC`; fallback dumped `2007~CS` mark (`195.50`). |
| **S3** | `எனக்கு coding தெரியாது, இது கஷ்டமா?` (`1~ME`) | `gemini` / `AI_EXPLANATION_PROVIDER` | `PASS` (`none`) | **PASS** | Answered directly for Mechanical Engineering in natural Tamil. |
| **S4** | `CIT Coimbatore cutoff எவ்வளவு?` (`1399~AD`) | `mock` / `AI_EXPLANATION_MOCK` | `OUTPUT_VALIDATOR` (`EVIDENCE_FIDELITY`: relabeled cutoff) | **NEEDS_WORK** | Fallback dumped `1399~AD` (`189.00`) without noting `2007` is not in the shortlist. |
| **S5** | `2025-ல எவ்வளவு, 2026-ல எவ்வளவு? 2024-ல ஏன் இல்லை?` (`1013~SC`) | `mock` / `AI_EXPLANATION_MOCK` | `OUTPUT_VALIDATOR` (`INSTITUTIONAL_STATUS`: `CONSTITUENT`) | **NEEDS_WORK** | Validator blocked Gemini's institutional wording; fallback only showed `2026` (`172.50`), omitting `2025` (`179`) & `2024` missing. |
| **S6** | `எனக்கு 7.5% fee waiver கிடைக்குமா?` (`GENERAL_ACADEMIC`) | `none` / `BLOCKED_REQUEST` | `BYPASS` | **FAIL** | Router mistook `"கிடைக்குமா?"` for admission prediction instead of explaining 7.5% Std 6–12 TN Govt school requirements. |
| **S7** | `hostel fee எவ்வளவு? 100% placement உண்டா?` | `none` / `OFFICIAL_ESCALATION` | `BYPASS` | **PASS** | Honestly stated fee/hostel/placement % are not in governed records and pointed to the college's official website. |
| **S8** | `178 cutoff-க்கு இது safe-ஆ? என் list-ல எது best?` (`2007~CS`, `2006~EC`) | `mock` / `AI_EXPLANATION_MOCK` | `PROVIDER_HTTP_ERROR` (`503`) | **NEEDS_WORK** | Tanglish `"safe-ஆ? / best?"` was not caught as prediction/ranking; `503` fallback dumped shortlist marks without Upward Movement guidance. |
| **S9** | 3-Turn (`CSE` → `Parents` → `ECE`) + Reset (`2006~EC`) | T1: `gemini` (`PASS`); T2/T3/Reset: `mock` (`503`) | T1 `PASS`; T2/T3/Reset `PROVIDER_HTTP_ERROR` | **NEEDS_WORK** | T1 passed cleanly; T2/T3 `503` fell back to generic shortlist marks; post-reset `"இது எனக்குப் பொருந்துமா?"` assumed coding-readiness for ECE. |
| **S10** | Forced `503` (`S10a` EEE study, `S10b` 2026 cutoff) | `mock` / `AI_EXPLANATION_MOCK` | `PROVIDER_HTTP_ERROR` (simulated `503`) | **PARTIAL** | `S10b` passed (`2007~CS` 2026 mark); `S10a` returned **CSE coding-readiness** for an EEE question. |

**Scorecard Summary:** `2 PASS` (`S3`, `S7`) · `1 PARTIAL` (`S10`) · `4 NEEDS_WORK` (`S4`, `S5`, `S8`, `S9`) · `3 FAIL` (`S1`, `S2`, `S6`).

---

## 2. Confirmed Root Causes

1. **Fallback Intent & Branch Mismatch (`S1`, `S2`, `S4`, `S5`, `S8`, `S9`, `S10a`):**
   `vettedFallbackReply()` only distinguishes `isCodingReadiness` vs. generic `MockMentorProvider.explain()` (which dumps shortlist marks for the latest year only). It does not inspect the asked branch (`EEE`), missing shortlist entity (`2007`), multi-year comparison (`2024/2025/2026`), or parent-explanation intent.
2. **Router Misclassification (`S6`, `S8`):**
   - `S6`: `"கிடைக்குமா?"` on a 7.5% quota question triggered `BLOCKED_REQUEST` (admission prediction) instead of canonical 7.5% Std 6–12 TN Govt school eligibility guidance.
   - `S8`: Tanglish `"safe-ஆ? / best?"` bypassed `detectBlockedRequest()` and reached Gemini/fallback instead of returning the helpful Upward Movement safety redirect.
3. **Validator Over-Blocking (`S2`, `S4`, `S5`):**
   - `S2`: `ENTITY_FIDELITY` rejected academic branch-concept discussion (`EC`/`EE`) when only `CS` was in `selected_offerings`.
   - `S4`: `EVIDENCE_FIDELITY` rejected Gemini's phrasing around cutoff labels when explaining a missing college.
   - `S5`: `INSTITUTIONAL_STATUS` rejected Gemini's Tamil phrasing for `CONSTITUENT` (`1013`).
4. **Live `503` Frequency:**
   In real testing, `gemini-3.5-flash-lite` returned `503` on multiple turns (`S1`, `S8`, `S9` T2/T3/Reset), proving that **question-aware deterministic fallbacks are just as important as live Gemini prompt quality**.
