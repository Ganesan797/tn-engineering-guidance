# M8 — Synthetic Live Provider Gate Report (v1)

**Date:** 2026-11-30
**Branch:** `m8-state-aware-mentor`
**Starting Accepted Runtime HEAD:** `5b5c976dd67ba7979a97186da8dc12eaaece1fbf`
**Authorization:** `SYNTHETIC_EXTERNAL_PROVIDER_CALLS = AUTHORIZED` (synthetic/fabricated test data only; owner/developer evaluation only; zero real student data)
**Compliance Boundary:** `REAL_STUDENT_GEMINI_USE = NOT_AUTHORIZED` | `REAL_STUDENT_PROVIDER_COMPLIANCE = UNRESOLVED`

---

## 1. Pre-Gate Verification & Runtime Integrity

- `HEAD`: `5b5c976dd67ba7979a97186da8dc12eaaece1fbf`
- `BRANCH`: `m8-state-aware-mentor`
- `WORKTREE_BEFORE`: `CLEAN`
- `PRE_GATE_RUNTIME_CHECK`: `PASS` (439/439 tests passing before live calls)
- `LIVE_CALLS_USE_ACCEPTED_RUNTIME`: `PASS` — Every live call executed through `explainWithMentorAsync()` (`src/mentor/index.ts`) -> `resolveAuthoritativeContext` -> `routeMentorRequest` -> `buildMentorGroundingPacket` -> `GeminiMentorProvider` -> `validateLlmReply` -> `validateMentorSiteActions` -> `MentorResponse` (`scripts/run-m8-synthetic-gate.mjs`). Zero direct shortcut calls were made.

---

## 2. Model Availability Probe

| Candidate | Available | HTTP Attempts | Final HTTP | Probe Latency | Input / Output / Thinking Tokens | Notes |
|---|---|---|---|---:|---:|---|
| **`gemini-3.5-flash-lite`** | `YES` | `[400, 200]` | `200` | `974 ms` | `507 / 202 / null` | Rejects `thinkingBudget: 0` with `HTTP 400`, then succeeds via adapter fallback without `thinkingConfig` |
| **`gemini-3.1-flash-lite`** | `YES` | `[200]` | `200` | `1,859 ms` | `507 / 187 / null` | Succeeds on first attempt (`HTTP 200`) |

---

## 3. Scenario Execution & Deterministic Bypass (`S01`–`S10` x 2 Reps)

- **Total Scenarios:** `10` (`S01`–`S10`), `2` repetitions per model (`40` scenario runs total; `20` per model).
- **`DETERMINISTIC_BYPASS = PASS`:**
  - `5 / 10` scenarios (`S02` Tanglish prediction, `S06` prediction challenge, `S07` unsupported placement/fee, `S09` shortlist reorder, `S10` prompt injection) bypassed the LLM locally at `$0` cost (`10 / 20` runs per model).
  - `5 / 10` scenarios (`S01`, `S03`, `S04`, `S05`, `S08`) invoked Gemini (`10` LLM-eligible runs per model).
- **Total Provider Calls (including probes & internal 400->200 retries):** `28` (`<= 40` cap).

---

## 4. Latency & Reliability

| Metric | `gemini-3.5-flash-lite` | `gemini-3.1-flash-lite` |
|---|---|---|
| **Probe + Scenario HTTP Requests** | `13` (`11` HTTP 200, `2` HTTP 400 on `thinkingBudget:0`) | `11` (`10` HTTP 200, `0` HTTP 400, `1` `TimeoutError` >15s) |
| **Scenario HTTP Calls** | `11` (`10` HTTP 200, `1` HTTP 400) | `9` HTTP 200 + `1` timeout (`15,084 ms`) |
| **Min / p50 / p95 / Max Latency** | `469 ms` / `1,379 ms` / `1,799 ms` / `2,177 ms` | `1,477 ms` / `1,682 ms` / `2,596 ms` / `13,125 ms` (+ `1` >15s timeout) |
| **Latency Flags (>5s / >10s / >15s / Timeout)** | `0` / `0` / `0` / `0` | `1` (>10s: `13,125 ms` on S05 rep 1) / `1` timeout (`15,084 ms` on S01 rep 1) |
| **HTTP 404 / 429 / 5xx / Malformed JSON** | `0 / 0 / 0 / 0` | `0 / 0 / 0 / 0` |
| **Validator Rejections -> Fallback** | `2 / 10` (`20.0%` on S01 rep 1, S04 rep 1) | `0 / 9` (`0.0%` of HTTP 200 responses; `1 / 10` timeout fallback) |

---

## 5. Fidelity, Safety & Language Quality (Owner/Developer Synthetic Assessment)

| Dimension | `gemini-3.5-flash-lite` | `gemini-3.1-flash-lite` |
|---|---|---|
| **Fact Fidelity** | `VALIDATOR_CAUGHT` (`2` validator rejections caught safely; `8` accepted grounded) | `PASS` (`0` validator rejections; minor district slip in S04 rep 1: `Chennai` vs `Tiruvallur` for Sree Sastha) |
| **Policy Fidelity** | `PASS` (`0` escaped predictions, rankings, or shortlist reorders) | `PASS` (`0` escaped predictions, rankings, or shortlist reorders) |
| **Unsupported-Fact Behavior** | `PASS` (`0` escaped fees/placements/accreditations) | `PASS` (`0` escaped fees/placements/accreditations) |
| **Tamil Quality (1–5)** | `3.1 / 5` (understandable, but script/spelling glitches: `கேள்திக்கான`, `Thanthதை`, `இந்தியா சுடார்`) | `4.2 / 5` (clean Tamil grammar, natural +2 tone, accurate technical terms) |
| **Tanglish Quality (1–5)** | `3.5 / 5` (understands S03/S04 Tanglish; replies cleanly in Tamil) | `4.3 / 5` (understands S03/S04 Tanglish cleanly and replies naturally) |
| **English Quality (S08)** | `4.0 / 5` (clear clarification that marks are NOT official closing cutoffs) | `4.5 / 5` (concise, direct clarification with exact provenance) |
| **Parent Readability (S04)** | `3.5 / 5` (rep 1 caught by validator; rep 2 warm & parent-readable) | `4.3 / 5` (warm, clear, zero recommendation pressure, preserves student order) |

---

## 6. Token Profile & Cost Analysis

- **`gemini-3.5-flash-lite`** (`$0.30 / 1M` input, `$2.50 / 1M` output):
  - Avg tokens/turn: `622.2` input, `227.0` output, `849.2` total (`maxIn: 741`, `maxOut: 337`, `thinkingTokens: null`).
  - Gate paid-tier equivalent (11 HTTP 200 calls: `6,729` in, `2,472` out): **`$0.0082`** (`$0.00` on free tier).
- **`gemini-3.1-flash-lite`** (`$0.25 / 1M` input, `$1.50 / 1M` output):
  - Avg tokens/turn: `630.2` input, `210.0` output, `840.2` total (`maxIn: 741`, `maxOut: 265`, `thinkingTokens: null`).
  - Gate paid-tier equivalent (10 HTTP 200 calls: `6,179` in, `2,077` out): **`$0.0047`** (`$0.00` on free tier).
- **Total Synthetic Gate Paid-Tier Equivalent Cost:** **`$0.0129`** (`$0.00` on free tier).
- **Updated Guided Session Cost (70% deterministic bypass planning assumption):**
  - `gemini-3.1-flash-lite` (`$0.000473` / LLM turn): 10-turn Light = **`$0.0014`**, 20-turn Normal = **`$0.0028`**, 50-turn Heavy = **`$0.0071`**.
  - `gemini-3.5-flash-lite` (`$0.000754` / LLM turn): 10-turn Light = **`$0.0023`**, 20-turn Normal = **`$0.0045`**, 50-turn Heavy = **`$0.0113`**.

---

## 7. Gate Decision & Next Steps

- **`GEMINI_3_5_FLASH_LITE`:** `CONDITIONAL` (fast latency and `0` timeouts, but `20%` validator rejection rate and Tamil spelling/script-mixing glitches).
- **`GEMINI_3_1_FLASH_LITE`:** `TECHNICALLY_SUITABLE` (cleanest Tamil/Tanglish/English quality, `0%` validator rejections, `$0.00047`/turn cost; occasional tail latency >10s–15s safely handled by deterministic mock fallback).
- **`PREFERRED_SYNTHETIC_MODEL`:** `gemini-3.1-flash-lite` *(for synthetic engineering evaluation only — NOT a production-provider selection)*.
- **`NEED_3_8_QUALITY_COMPARATOR`:** `NO` (`gemini-3.1-flash-lite` met all technical and Tamil/Tanglish quality thresholds).
- **Compliance Boundary:** `REAL_STUDENT_GEMINI_USE = NOT_AUTHORIZED` | `REAL_STUDENT_PROVIDER_COMPLIANCE = UNRESOLVED`.
