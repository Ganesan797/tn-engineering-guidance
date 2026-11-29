# M8-T02 — Provider, Cost & Trial Feasibility Report v1

- **Document ID:** `DOC-PLAN-M8-PROVIDER-COST-V1`
- **Date / `PRICING_SNAPSHOT_DATE`:** `2026-11-29`
- **Branch:** `m8-state-aware-mentor`
- **Accepted T01 Baseline `HEAD`:** `3630a31e3f6d47b170ed2d14eb40ab3d59998ab2`
- **Mode:** Analysis, local payload measurement, and official documentation review only (`0` live Gemini calls, `0` student data exposed, `REAL_STUDENT_AI_VALIDATION = NOT_AUTHORIZED`).

---

## 1. Current Branch State

- **`HEAD`:** `3630a31e3f6d47b170ed2d14eb40ab3d59998ab2`
- **`BRANCH`:** `m8-state-aware-mentor`
- **`WORKTREE`:** `CLEAN` (M8-T01 accepted and present at `docs/planning/m8_ai_baseline_and_gap_report_v1.md`)

---

## 2. Architecture-Grounded Session Workload (`SESSION_MODELS`)

Our architecture routes canonical FAQs, branch lists, historical exploration, unsupported-fact refusals, empty-question clicks, and blocked prediction/ranking requests **locally at `\$0` provider cost**. Only bounded explanation/comparison/parent-simplification turns reach the LLM.

| Session Profile | Total Student Turns | Canonical / Deterministic / Blocked (`\$0`) | LLM-Eligible Turns (`30%` nominal; `20%–50%` range) |
|---|---:|---:|---:|
| **Session A — Light** | `10` | `7` (`5–8`) | `3` (`2–5`) |
| **Session B — Normal** | `20` | `14` (`10–16`) | `6` (`4–10`) |
| **Session C — Heavy** | `50` | `35` (`25–40`) | `15` (`10–25`) |

---

## 3. Local Request Size Measurements (`REQUEST_SIZE_PROFILE`)

Measured locally against `buildLlmContextPayload()` (`src/mentor/context-resolver.ts`) and `buildSystemInstruction()` (`~820` chars) with synthetic Tamil inputs (`0` API calls):

| Intent Scenario | Context JSON Chars | System + Question + Context Chars | Est. Tokens (`chars/4`) | Est. Tokens (Tamil-aware) | Configured Output Cap |
|---|---:|---:|---:|---:|---:|
| **Selected Result (`1~CS`)** | `809` | `1,663` | `416` | `454` | `1,024` tokens (`900` chars) |
| **Compare Two (`1~CS`, `2006~EC`)** | `1,285` | `2,141` | `536` | `591` | `1,024` tokens (`900` chars) |
| **Parent Shortlist (3 items)** | `1,749` | `2,613` | `654` | `727` | `1,024` tokens (`900` chars) |
| **Held Follow-Up (`1516~CS`)** | `932` | `1,799` | `450` | `495` | `1,024` tokens (`900` chars) |

---

## 4. Expected Bounded Multi-Turn Context Size

Assuming bounded conversation state (current question + selected governed entities/evidence + deterministic summary + last `2` relevant turns [`~250` tokens], **never** full chat history):
- **`TYPICAL_CONVERSATIONAL_INPUT_RANGE`:** `650 – 900` input tokens/turn (nominal `~750` tokens).
- **`HEAVY_CONVERSATIONAL_INPUT_RANGE`:** `1,000 – 1,400` input tokens/turn (3+ shortlisted items + 5 recent turns + short session summary).

---

## 5. Official Gemini Model Options (`GEMINI_CANDIDATES`)

*Source: Official Google AI Developer Docs (`ai.google.dev/gemini-api/docs/models`, `ai.google.dev/gemini-api/docs/pricing`, accessed `2026-11-29`).*

| Model ID | Status | Paid Input / 1M | Paid Output / 1M *(incl. thinking)* | Free Tier | Context | Thinking Behavior |
|---|---|---:|---:|---|---|---|
| **`gemini-2.5-flash-lite`** | Current ultra-low-cost Flash-Lite | `\$0.10` | `\$0.40` | Yes (strict limits, product-improvement terms) | `1M` | Minimal/low overhead |
| **`gemini-3.5-flash-lite`** | Current fast Flash-Lite | `\$0.30` | `\$2.50` | Yes (strict limits, product-improvement terms) | `1M` | Tunable (`minimal`/`low`/`medium`/`high`) |
| **`gemini-3.8-flash`** | Current flagship Flash | `\$0.75` *(2026)* / `\$1.50` *(2027+)* | `\$3.75` *(2026)* / `\$7.50` *(2027+)* | Yes (strict limits, product-improvement terms) | `1M` (`64k` out) | Tunable (`low`/`medium`/`high`); thinking tokens billed as output |
| **`gemini-3.6-flash`** | Earlier Flash (observed in repo/AI Studio) | `\$0.75` *(intro band)* | `\$3.75` *(intro band)* | Yes (showed `503` & `>25s` latency spikes in staging) | `1M` | Thinking on by default; high latency risk |
| **`gemini-2.5-flash`** | **Legacy / Deprecated** | `\$0.30` | `\$2.50` | Legacy (returned `404` on project key) | `1M` | Thinking billed as output |

---

## 6–7. Free-Tier vs Paid-Tier Policy & Terms

- **`FREE_TIER_TERMS`:** `\$0` token cost with strict per-project `RPM`/`TPM`/`RPD` caps (daily `RPD` resets midnight PT). **Prompts and outputs may be used by Google to improve products and reviewed by human reviewers** (`ai.google.dev/gemini-api/terms`, accessed `2026-11-29`). Context caching is unavailable on free tier.
- **`FREE_TIER_SYNTHETIC_USE_FEASIBLE = YES`** *(strictly for developer/owner synthetic testing with zero student data)*.
- **`PAID_TIER_TERMS`:** Pay-as-you-go billing via Google Cloud (`Tier 1–3` scaling with spend/age). **Prompts and outputs are NOT used to train or improve Google AI models** (short-window abuse/security logging only). Higher `RPM`/`TPM`/`RPD` and context caching supported.
- **`PAID_TIER_REAL_STUDENT_PREREQUISITE = YES`** *(mandatory before any real-student AI use, though paid tier alone does NOT authorize student deployment — separate safety & owner gates apply)*.

---

## 8. Cost Per LLM Turn (Assuming `250` Output Tokens, Minimal/No Thinking)

| Model | Small (`454` in / `250` out) | Compare (`591` in / `250` out) | Follow-Up (`750` in / `250` out) | Blended Avg Turn |
|---|---:|---:|---:|---:|
| **`gemini-2.5-flash-lite`** | `\$0.000045` + `\$0.000100` = **`\$0.00015`** | `\$0.000059` + `\$0.000100` = **`\$0.00016`** | `\$0.000075` + `\$0.000100` = **`\$0.00018`** | **`\$0.00016`** |
| **`gemini-3.5-flash-lite`** | `\$0.000136` + `\$0.000625` = **`\$0.00076`** | `\$0.000177` + `\$0.000625` = **`\$0.00080`** | `\$0.000225` + `\$0.000625` = **`\$0.00085`** | **`\$0.00081`** |
| **`gemini-3.8-flash` (2026)** | `\$0.000341` + `\$0.000938` = **`\$0.00128`** | `\$0.000443` + `\$0.000938` = **`\$0.00138`** | `\$0.000563` + `\$0.000938` = **`\$0.00150`** | **`\$0.00140`** |
| **`gemini-3.8-flash` (2027+)** | **`\$0.00256`** | **`\$0.00276`** | **`\$0.00300`** | **`\$0.00280`** |

*(Warning: If thinking adds `+250` hidden thinking tokens per turn on `3.5-flash-lite` or `3.8-flash`, output cost doubles: `\$0.00144/turn` on `3.5-flash-lite`, `\$0.00234/turn` on `3.8-flash` [2026].)*

---

## 9. `COST_PER_GUIDED_STUDENT_SESSION` (`70%` Bypass = `30%` LLM Turns)

| Model | 10-Turn Light (`3` LLM turns; range `2–5`) | 20-Turn Normal (`6` LLM turns; range `4–10`) | 50-Turn Heavy (`15` LLM turns; range `10–25`) |
|---|---:|---:|---:|
| **`gemini-2.5-flash-lite`** | **`\$0.00048`** (`\$0.00032–\$0.00080`) | **`\$0.00096`** (`\$0.00064–\$0.00160`) | **`\$0.00240`** (`\$0.00160–\$0.00400`) |
| **`gemini-3.5-flash-lite`** | **`\$0.00243`** (`\$0.00162–\$0.00405`) | **`\$0.00486`** (`\$0.00324–\$0.00810`) | **`\$0.01215`** (`\$0.00810–\$0.02025`) |
| **`gemini-3.8-flash` (2026)** | **`\$0.00420`** (`\$0.00280–\$0.00700`) | **`\$0.00840`** (`\$0.00560–\$0.01400`) | **`\$0.02100`** (`\$0.01400–\$0.03500`) |

---

## 10. Scale Projections (Paid Tier Estimates, Not Committed Spend)

| Student Cohort | `gemini-2.5-flash-lite` (Light / Normal / Heavy) | `gemini-3.5-flash-lite` (Light / Normal / Heavy) | `gemini-3.8-flash` 2026 (Light / Normal / Heavy) |
|---|---:|---:|---:|
| **`100` students** | `\$0.05` / **`\$0.10`** / `\$0.24` | `\$0.24` / **`\$0.49`** / `\$1.22` | `\$0.42` / **`\$0.84`** / `\$2.10` |
| **`1,000` students** | `\$0.48` / **`\$0.96`** / `\$2.40` | `\$2.43` / **`\$4.86`** / `\$12.15` | `\$4.20` / **`\$8.40`** / `\$21.00` |
| **`10,000` students** | `\$4.80` / **`\$9.60`** / `\$24.00` | `\$24.30` / **`\$48.60`** / `\$121.50` | `\$42.00` / **`\$84.00`** / `\$210.00` |

---

## 11–14. Sensitivity & Caching Analysis

- **`BYPASS_RATE_COST_SENSITIVITY`** (on a 20-turn session vs `0%` bypass):
  - `30%` bypass (`14` LLM turns) → `30%` savings
  - `50%` bypass (`10` LLM turns) → `50%` savings
  - `70%` bypass (`6` LLM turns) → `70%` savings
  - `80%` bypass (`4` LLM turns) → `80%` savings *(cuts cost 5× through architecture before model pricing even matters)*
- **`OUTPUT_LENGTH_COST_SENSITIVITY`** (`750` input tokens on `3.5-flash-lite` / `3.8-flash`):
  - `100` out tokens: `\$0.00048` / `\$0.00094`
  - `250` out tokens (**Recommended default**: concise 2–4 Tamil sentences): `\$0.00085` / `\$0.00150`
  - `500` out tokens: `\$0.00148` / `\$0.00244` *(~2–2.6× output spend)*
- **`HISTORY_COST_SENSITIVITY`** (`250` out tokens on `3.8-flash` 2026):
  - Current context only (`~454` in): `\$0.00128`
  - Last 2 turns (`~750` in): `\$0.00150` (`+17%`)
  - Last 5 turns (`~1,250` in): `\$0.00188` (`+47%`)
  - Full 20-turn history (`~5,000+` in): `\$0.00469+` (`+266%`+, plus higher distraction/drift risk)
- **`CONTEXT_CACHING_VALUE = NOT_NEEDED_NOW`** (system prompt + rules are only `~200–250` tokens; caching storage fees outweigh read savings at low/medium volume).

---

## 15–16. Telemetry Gap & M8 Telemetry Contract

- **`CURRENT_TELEMETRY`:** Logs `mentor_route`, `mentor_status`, `mentor_mode`, plus stdout `mentor_gemini_ok` (`model`, `latency_ms`, `in_tokens`, `out_tokens`, `chars`) or `mentor_gemini_fallback` (`reason`). **Missing:** `thinking_tokens`, `http_status`, `validation_outcome`, structured `bypass_count`, and machine-readable run artifacts.
- **`M8_TELEMETRY_CONTRACT`:** Privacy-safe event `{ request_route, provider, model_id, latency_ms, input_tokens, output_tokens, thinking_tokens, http_status, validation_outcome, fallback_reason }` — **zero** raw question, full prompt, full context, or student identity.

---

## 17–18. Capacity & Peak Counselling Risks

- **`FREE_TIER_DEV_CAPACITY`:** Adequate for local owner testing and a bounded `15–20` case synthetic suite (`<=15 RPM`), **insufficient** for repeated stress-testing or any multi-user traffic (`503` spikes, `RPD` caps).
- **`PEAK_CAPACITY_RISKS`** (`10` / `50` / `100` concurrent students, assuming ~`1` LLM call every `2` min per active student = `5` / `25` / `50` RPM):
  - **Primary bottlenecks:** Free-tier `RPM`/`RPD` caps (`100%` blocked at 50–100 concurrent), **model latency** (thinking models >10s degrade mobile UX), and **Render Free Tier** single-instance CPU/spin-down (`Paid Tier 1` Google Cloud + `non-thinking` Flash resolves API bottlenecks; Render paid instance resolves server spin-down).

---

## 19–21. Model Comparison & M8-T05 Candidates

| Criteria | `gemini-2.5-flash-lite` | `gemini-3.5-flash-lite` | `gemini-3.8-flash` |
|---|---|---|---|
| **Cost** | Lowest (`\$0.10`/`\$0.40`) | Low (`\$0.30`/`\$2.50`) | Moderate (`\$0.75`/`\$3.75`) |
| **Latency & Thinking** | Very fast (low thinking) | Very fast (`minimal` thinking) | Fast if thinking capped; slow if high |
| **Tamil Capability** | Good for simple templates | Strong | Strongest reasoning/Tamil nuance |
| **Free Tier & API** | Yes (verify active on key) | Yes (verify active on key) | Yes (`3.6`/`3.8` seen in AI Studio) |

- **`PRIMARY_SYNTHETIC_TEST_CANDIDATE`:** `gemini-3.5-flash-lite` *(if enabled on project key; otherwise `gemini-2.5-flash-lite`)* — lowest latency and cost with tunable minimal thinking.
- **`SECONDARY_SYNTHETIC_TEST_CANDIDATE`:** `gemini-3.8-flash` *(for Tamil quality & complex two-choice comparison benchmarking)*.
- **`MODEL_CONFIGURATION_POLICY`:** Model IDs remain strictly environment-configured (`MENTOR_GEMINI_MODEL`) behind `LlmExplanationProvider`; zero hardcoded model IDs in product logic.

---

## 22–23. Cost Guardrails & `M8-T05` Synthetic Gate Budget

- **`COST_GUARDRAILS`:** Per-request output cap (`1,024` tokens / `900` chars), per-session LLM-turn cap (e.g., `10` LLM turns/session), per-session token cap, `15 RPM` staging / configurable production limiter, daily Cloud billing alert (`\$5` / `\$20`), and automatic deterministic fallback.
- **`RECOMMENDED_SYNTHETIC_GATE_BUDGET`:** `20` scenarios × `2` repetitions = **`40` max requests** (`<=50` hard cap), worst-case `~40,000` input + `~20,000` output tokens → **`< \$0.15` worst-case spend** even on Paid Tier (`\$0.00` on Free Tier synthetic). *(Documenting this budget does NOT authorize live calls.)*

---

## 24–25. Official Sources & Feasibility Decision

- **Official Sources (`PRICING_SNAPSHOT_DATE = 2026-11-29`):**
  - Google Gemini API Pricing: `https://ai.google.dev/gemini-api/docs/pricing`
  - Google Gemini Models: `https://ai.google.dev/gemini-api/docs/models`
  - Google Gemini Rate Limits & Terms: `https://ai.google.dev/gemini-api/docs/rate-limits`, `https://ai.google.dev/gemini-api/terms`
- **`PROVIDER_COST_FEASIBILITY`:** `PASS` *(with `70%` deterministic bypass, Paid Tier cost is ~`\$0.96–\$4.86` per `1,000` guided students on Flash-Lite)*
- **`FREE_TIER_SYNTHETIC_TRIAL`:** `SUITABLE` *(for bounded `<=40`-request synthetic developer tests only)*
- **`PAID_TIER_PILOT_COST`:** `LOW`
- **`M8_T05_MODEL_CANDIDATE_READY`:** `YES`
