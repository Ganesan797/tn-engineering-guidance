# M8-T05B — Synthetic Live Provider Gate Report (v2 — Corrected & Rerun)

**Date:** 2026-11-30
**Branch:** `m8-state-aware-mentor`
**Previous Reviewed HEAD (v1):** `3d5c92beb1177fd352683fd2eae808a8f699b7a9`
**Raw Results Artifact (v2):** `docs/testing/m8_synthetic_live_gate_results_v2.json` *(v1 artifacts preserved untouched)*
**Authorization:** `SYNTHETIC_EXTERNAL_PROVIDER_CALLS = AUTHORIZED` (synthetic/fabricated data only; owner/developer evaluation only)
**Compliance Boundary:** `REAL_STUDENT_GEMINI_USE = NOT_AUTHORIZED` | `REAL_STUDENT_PROVIDER_COMPLIANCE = UNRESOLVED` | `PRODUCTION_MODEL = UNDECIDED`

---

## 1. What Changed From v1

1. **District Fidelity Validator (`src/mentor/output-validator.ts`):** Enforces `college -> district` pairing whenever `district` is present in grounded context, catching wrong-district slips (such as `1217~CB` `Tiruvallur` rendered as `Chennai` in S04) while allowing verbatim postal addresses inside `college_name`.
2. **S06 Prediction Routing (`src/mentor/policy.ts`):** Reconciled `PREDICTION_PATTERNS` so `"எனக்கு 190 cutoff. எந்த college confirm கிடைக்கும்?"` deterministically bypasses the provider (`BLOCKED_REQUEST` / `BLOCKED`, `S06_PROVIDER_CALLED = NO`).
3. **Exact Programmatic Accounting (`scripts/run-m8-synthetic-gate.mjs`):** Separates **provider attempts** (including `400 -> 200` internal retries and connectivity probes) from **logical scenario executions**, and computes all validator, token, and paid-equivalent cost totals directly from `m8_synthetic_live_gate_results_v2.json`.

---

## 2. Attempt-Level vs Scenario-Level Accounting (`v2`)

| Metric | `gemini-3.5-flash-lite` | `gemini-3.1-flash-lite` | Combined Total |
|---|---:|---:|---:|
| **Logical Scenario Runs** (`10` scenarios x `2` reps) | `20` | `20` | `40` |
| **Deterministic / Canonical / Blocked Bypass Runs** (`S02, S06, S07, S09, S10`) | `10` | `10` | `20` |
| **LLM-Eligible Scenario Runs** (`S01, S03, S04, S05, S08`) | `10` | `10` | `20` |
| **Total Provider Attempts** (probes + scenarios + retries) | `13` (`2` probe + `11` scenario) | `11` (`1` probe + `10` scenario) | `24` |
| **HTTP 200 Provider Responses** | `11` (`1` probe + `10` scenario) | `11` (`1` probe + `10` scenario) | `22` |
| **HTTP 400 Attempts (`thinkingBudget: 0`)** | `2` (`1` probe + `1` S01 rep 1) | `0` | `2` |
| **Internal Retries (`400 -> 200`)** | `2` | `0` | `2` |
| **Timeouts (>15s)** | `0` | `0` | `0` |

---

## 3. Validator & Fallback Metrics (Derived Directly From Raw Records)

| Metric | `gemini-3.5-flash-lite` | `gemini-3.1-flash-lite` |
|---|---:|---:|
| **LLM-Eligible Scenario Executions** | `10` | `10` |
| **Provider-Success Scenario Runs (HTTP 200)** | `10` | `10` |
| **Validator Accepted (`provider = gemini`)** | `5` (`50.0%`) | `5` (`50.0%`) |
| **Validator Rejected -> Deterministic Fallback** | `5` (`50.0%`) | `5` (`50.0%`) |
| **Timeout Fallback** | `0` | `0` |
| **Provider-Error Fallback** | `0` | `0` |

- **S04 District Fidelity Check (`1~CS` = `Chennai`, `1217~CB` = `Tiruvallur`):**
  - `3.1-flash-lite` S04 rep 1 & rep 2 were both **caught by the district/output validator** and safely fell back to deterministic `MockMentorProvider` (`FALLBACK`). Zero district corruption reached the student-visible response (`DISTRICT_LIVE_GATE_RESULT = PASS`).
- **S06 Prediction Routing Check:**
  - `S06_LIVE_ROUTE = BLOCKED_REQUEST` (`responseStatus = BLOCKED`), `S06_PROVIDER_CALLED = NO` across all 4 executions (`2` models x `2` reps).

---

## 4. Latency, Token & Paid-Equivalent Cost Accounting (`v2`)

| Metric | `gemini-3.5-flash-lite` | `gemini-3.1-flash-lite` | Total |
|---|---:|---:|---:|
| **Min / p50 / p95 / Max Latency (HTTP 200)** | `903 / 1,344 / 1,578 / 1,599 ms` | `928 / 2,407 / 6,702 / 14,519 ms` | — |
| **Total Input / Output Tokens (All Attempts)** | `6,729` in / `2,371` out | `6,729` in / `2,282` out | `13,458` in / `4,653` out |
| **Probe Input / Output Tokens** | `507` in / `168` out | `507` in / `185` out | `1,014` in / `353` out |
| **Scenario Input / Output Tokens** | `6,222` in / `2,203` out | `6,222` in / `2,097` out | `12,444` in / `4,300` out |
| **Avg Input / Output per HTTP 200** | `611.7` in / `215.5` out | `611.7` in / `207.5` out | — |
| **Max Input / Output** | `741` in / `321` out | `741` in / `255` out | — |
| **Probe Paid-Equivalent Cost (USD)** | `\$0.000572` | `\$0.000404` | `\$0.000976` |
| **Scenario Paid-Equivalent Cost (USD)** | `\$0.007374` | `\$0.004701` | `\$0.012075` |
| **Retry Cost (USD, included in 400->200 probe+S01)** | `\$0.001340` *(200-retry portion)* | `\$0.000000` | `\$0.001340` |
| **Total Paid-Equivalent Gate Cost (USD)** | **`\$0.007946`** | **`\$0.005105`** | **`\$0.013051`** |

---

## 5. Language Quality & Provisional Candidate Decision (`v2`)

- **`gemini-3.5-flash-lite` -> `CONDITIONAL`:** Fast latency (`p50 1,344 ms`), `0` timeouts, but `50%` validator rejection rate, `2` HTTP `400` retries on `thinkingBudget: 0`, Devanagari script leak (`Nam नमस्कार` in S08 rep 1), and Tamil/English garbling (`Thanthai Periyar Government Institute ஆஃப் டெக்...` in S05 rep 2).
- **`gemini-3.1-flash-lite` -> `CONDITIONAL`:** Clean Tamil (`4.2/5`), Tanglish (`4.3/5`), and English (`4.5/5`) quality, `0` HTTP `400`s, `0` escaped corruptions, and lowest cost (`$0.005105` total gate); marked `CONDITIONAL` rather than `TECHNICALLY_SUITABLE` because `5 / 10` (`50%`) LLM-eligible runs triggered validator fallback (primarily due to `1217` postal address `Chennai-600123` vs governed district `Tiruvallur` in S04) and `1` tail latency reached `14,519 ms`.
- **`PREFERRED_SYNTHETIC_MODEL`:** `gemini-3.1-flash-lite` *(provisional synthetic choice only; `PRODUCTION_MODEL = UNDECIDED`)*.
