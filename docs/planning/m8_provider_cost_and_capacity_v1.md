# M8-T02 — Provider, Cost & Trial Feasibility Report v1

- **Document ID:** `DOC-PLAN-M8-PROVIDER-COST-V1`
- **Date / `PRICING_SNAPSHOT_DATE`:** `2026-11-29`
- **Branch:** `m8-state-aware-mentor`
- **Accepted T01 Baseline `HEAD`:** `3630a31e3f6d47b170ed2d14eb40ab3d59998ab2`
- **Mode:** Analysis, local payload measurement, and official documentation review only (`0` live Gemini calls, `0` student data exposed, `REAL_STUDENT_AI_VALIDATION = NOT_AUTHORIZED`).

---

## 1. Current Branch State

- **`BRANCH`:** `m8-state-aware-mentor` (M8-T01 accepted and present at `docs/planning/m8_ai_baseline_and_gap_report_v1.md`)

---

## 2. Architecture-Grounded Session Workload (`SESSION_MODELS`)

Our architecture routes canonical FAQs, branch lists, historical exploration, unsupported-fact refusals, empty-question clicks, and blocked prediction/ranking requests **locally at `\$0` provider cost**. Only bounded explanation/comparison/parent-simplification turns reach the LLM.

- **`70% BYPASS = PLANNING ASSUMPTION`** *(not measured student behavior; future M8 usage telemetry must establish actual bypass percentages)*.

| Session Profile | Total Student Turns | Canonical / Deterministic / Blocked (`\$0`, `70%` planning assumption) | LLM-Eligible Turns (`30%` nominal; `20%–50%` sensitivity range) |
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

| Model ID | Status / Positioning | Paid Input / 1M | Paid Output / 1M *(incl. thinking)* | Free Tier / Caching | Context | Thinking Behavior |
|---|---|---:|---:|---|---|---|
| **`gemini-3.5-flash-lite`** | Current fast Flash-Lite | `\$0.30` | `\$2.50` | `MODEL_SPECIFIC` | `1M` | Tunable (`minimal`/`low`/`medium`/`high`) |
| **`gemini-3.1-flash-lite`** | Stable, low-cost, high-volume/translation/simple-processing oriented; candidate for Tamil/Tanglish synthetic eval *(quality untested)* | `\$0.25` | `\$1.50` | `MODEL_SPECIFIC` *(Paid caching: `\$0.025`/1M read, `\$1.00`/1M/hr storage)* | `1M` | Minimal/low thinking; billed in output |
| **`gemini-3.8-flash`** | Higher-capability Flash tier (conditional quality comparator) | `\$0.75` *(2026)* / `\$1.50` *(2027+)* | `\$3.75` *(2026)* / `\$7.50` *(2027+)* | `MODEL_SPECIFIC` | `1M` (`64k` out) | Tunable (`low`/`medium`/`high`); thinking billed as output |
| **`gemini-3.6-flash`** | Earlier Flash iteration (observed in repo `live-llm` & AI Studio chart; hit `503` and `TimeoutError` at `12–35s` in earlier unpinned staging runs) | `\$0.75` *(intro band)* | `\$3.75` *(intro band)* | `MODEL_SPECIFIC` | `1M` | Thinking on by default |
| **`gemini-2.5-flash-lite`** | Low-cost Flash-Lite; **access may be restricted for newer projects/users** (not a reliable default fallback unless current project confirms access) | `\$0.10` | `\$0.40` | `MODEL_SPECIFIC` | `1M` | Minimal/low overhead |

*(Note: `gemini-2.5-flash` is legacy/deprecated in Google AI Studio and returned `404` on this project key.)*

---

## 6–7. Free-Tier vs Paid-Tier Policy & Terms

- **`FREE_TIER_TERMS`:** `\$0` token cost with strict per-project `RPM`/`TPM`/`RPD` caps (`FREE_TIER_LIMITS = MODEL / PROJECT / TIER SPECIFIC`; daily `RPD` resets midnight PT). **Prompts and outputs may be used by Google to improve products and reviewed by human reviewers** (`ai.google.dev/gemini-api/terms`, accessed `2026-11-29`). Context caching availability is `MODEL_SPECIFIC`.
- **`FREE_TIER_SYNTHETIC_USE_FEASIBLE = YES`** *(strictly for developer/owner synthetic testing with zero student data)*.
- **`PAID_TIER_TERMS`:** Pay-as-you-go billing via Google Cloud (`Tier 1–3` scaling with spend/age). **Prompts and outputs are NOT used to train or improve Google AI models** (short-window abuse/security logging only). Higher `RPM`/`TPM`/`RPD` and per-model context caching supported.

---

## 8. Provider Age / Audience Compliance Constraint

Current Gemini Developer API terms include an age restriction affecting API clients directed toward or likely to be accessed by individuals under 18. Because this project explicitly serves Class 12 (`+2`) students, some of whom may be under 18:

- **`GEMINI_DEVELOPER_API_REAL_STUDENT_USE = BLOCKED_PENDING_PROVIDER_COMPLIANCE_RESOLUTION`**
- **`PAID_TIER_ALONE_SUFFICIENT = NO`**
- **Unestablished shortcuts (do NOT claim these resolve compliance):** Neither client-side age gating, parent consent wording, nor switching to Paid Tier alone is established as resolving the under-18 API terms restriction.
- **Required before any real-student Gemini path:**
  1. Authoritative provider clarification/approval for this student use case; **or**
  2. A different provider/service whose terms permit the intended minor/student audience; **or**
  3. Another compliant architecture approved through project governance.
- *(Synthetic developer/owner testing remains separate and does not expose real students.)*

---

## 9. Three-Way Decision Split

1. **Technical Feasibility:** Can the model/API work for our request contract? → **`PASS`** (subject to `M8-T05` live Tamil/latency verification).
2. **Economic Feasibility:** Can we afford expected usage? → **`PASS`** (`TECHNICAL_COST_FEASIBILITY = PASS`; Flash-Lite costs ~`\$0.53–\$0.81` per 1,000 LLM turns).
3. **Audience / Provider Compliance:** May this provider legally/contractually serve under-18 students? → **`REAL_STUDENT_PROVIDER_COMPLIANCE = UNRESOLVED / BLOCKED`** (`GEMINI_DEVELOPER_API_REAL_STUDENT_USE = BLOCKED_PENDING_PROVIDER_COMPLIANCE_RESOLUTION`).

---

## 10. Cost Per LLM Turn (Assuming `250` Output Tokens, Minimal/No Thinking)

| Model | Small (`454` in / `250` out) | Compare (`591` in / `250` out) | Follow-Up (`750` in / `250` out) | Blended Avg Turn | Follow-Up w/ `+250` Thinking (`750` in / `500` out) |
|---|---:|---:|---:|---:|---:|
| **`gemini-3.5-flash-lite`** | `\$0.00076` | `\$0.00080` | `\$0.00085` | **`\$0.00081`** | `750×0.30e-6 + 500×2.50e-6 =` **`\$0.00148`** *(`$0.001475`)* |
| **`gemini-3.1-flash-lite`** | `\$0.00049` | `\$0.00052` | `\$0.00056` | **`\$0.00053`** | `750×0.25e-6 + 500×1.50e-6 =` **`\$0.00094`** *(`$0.0009375`)* |
| **`gemini-3.8-flash` (2026)** | `\$0.00128` | `\$0.00138` | `\$0.00150` | **`\$0.00140`** | `750×0.75e-6 + 500×3.75e-6 =` **`\$0.00244`** *(`$0.0024375`)* |
| **`gemini-2.5-flash-lite`** *(if accessible)* | `\$0.00015` | `\$0.00016` | `\$0.00018` | **`\$0.00016`** | `750×0.10e-6 + 500×0.40e-6 =` **`\$0.00028`** *(`$0.000275`)* |

*(Note: starting 2027-01-01, `gemini-3.8-flash` rises to `\$1.50`/`\$7.50` per 1M: `\$0.00256` Small, `\$0.00300` Follow-Up, `\$0.00488` w/ `+250` thinking.)*

---

## 11. `COST_PER_GUIDED_STUDENT_SESSION` (`70%` Bypass Planning Assumption = `30%` LLM Turns)

| Model | 10-Turn Light (`3` LLM turns; range `2–5`) | 20-Turn Normal (`6` LLM turns; range `4–10`) | 50-Turn Heavy (`15` LLM turns; range `10–25`) |
|---|---:|---:|---:|
| **`gemini-3.5-flash-lite`** | **`\$0.00243`** (`\$0.00162–\$0.00405`) | **`\$0.00486`** (`\$0.00324–\$0.00810`) | **`\$0.01215`** (`\$0.00810–\$0.02025`) |
| **`gemini-3.1-flash-lite`** | **`\$0.00159`** (`\$0.00106–\$0.00265`) | **`\$0.00318`** (`\$0.00212–\$0.00530`) | **`\$0.00795`** (`\$0.00530–\$0.01325`) |
| **`gemini-3.8-flash` (2026)** | **`\$0.00420`** (`\$0.00280–\$0.00700`) | **`\$0.00840`** (`\$0.00560–\$0.01400`) | **`\$0.02100`** (`\$0.01400–\$0.03500`) |
| **`gemini-2.5-flash-lite`** *(if accessible)* | **`\$0.00048`** (`\$0.00032–\$0.00080`) | **`\$0.00096`** (`\$0.00064–\$0.00160`) | **`\$0.00240`** (`\$0.00160–\$0.00400`) |

---

## 12. Scale Projections (Illustrative Paid Tier Estimates, Not Committed Spend)

| Student Cohort | `gemini-3.5-flash-lite` (Light / Normal / Heavy) | `gemini-3.1-flash-lite` (Light / Normal / Heavy) | `gemini-3.8-flash` 2026 (Light / Normal / Heavy) | `gemini-2.5-flash-lite` *(if accessible)* |
|---|---:|---:|---:|---:|
| **`100` students** | `\$0.24` / **`\$0.49`** / `\$1.22` | `\$0.16` / **`\$0.32`** / `\$0.80` | `\$0.42` / **`\$0.84`** / `\$2.10` | `\$0.05` / **`\$0.10`** / `\$0.24` |
| **`1,000` students** | `\$2.43` / **`\$4.86`** / `\$12.15` | `\$1.59` / **`\$3.18`** / `\$7.95` | `\$4.20` / **`\$8.40`** / `\$21.00` | `\$0.48` / **`\$0.96`** / `\$2.40` |
| **`10,000` students** | `\$24.30` / **`\$48.60`** / `\$121.50` | `\$15.90` / **`\$31.80`** / `\$79.50` | `\$42.00` / **`\$84.00`** / `\$210.00` | `\$4.80` / **`\$9.60`** / `\$24.00` |

---

## 13–15. Sensitivity & Caching Analysis

- **`BYPASS_RATE_COST_SENSITIVITY`** (20-turn session vs `0%` bypass): `30%` bypass → `-30%` cost; `50%` bypass → `-50%` cost; `70%` bypass *(planning assumption)* → `-70%` cost; `80%` bypass → `-80%` cost (`5×` reduction).
- **`OUTPUT_LENGTH_COST_SENSITIVITY`** (`750` in tokens on `3.5-flash-lite` / `3.1-flash-lite` / `3.8-flash`):
  - `100` out: `\$0.00048` / `\$0.00034` / `\$0.00094`
  - `250` out (**Recommended default**): `\$0.00085` / `\$0.00056` / `\$0.00150`
  - `500` out: `\$0.00148` / `\$0.00094` / `\$0.00244`
- **`HISTORY_COST_SENSITIVITY`** (`250` out on `3.8-flash` 2026): current only (`454` in) `\$0.00128` | last 2 turns (`750` in) `\$0.00150` | last 5 turns (`1,250` in) `\$0.00188` | full 20-turn (`5,000+` in) `\$0.00469+`.
- **`CONTEXT_CACHING_VALUE = NOT_NEEDED_NOW`** *(availability is `MODEL_SPECIFIC`; system prompt is `~200–250` tokens so storage fees outweigh savings at current scale)*.

---

## 16–18. Telemetry & Capacity Risks

- **`CURRENT_TELEMETRY`:** Logs `mentor_route`, `mentor_status`, `mentor_mode`, plus stdout `model`, `latency_ms`, `in_tokens`, `out_tokens`, `chars`, `fallback_reason`. **Missing:** `thinking_tokens`, `http_status`, `validation_outcome`, structured `bypass_count`, and machine-readable run artifacts.
- **`M8_TELEMETRY_CONTRACT`:** `{ request_route, provider, model_id, latency_ms, input_tokens, output_tokens, thinking_tokens, http_status, validation_outcome, fallback_reason }` *(zero raw question/prompt/context/PII)*.
- **`FREE_TIER_LIMITS = MODEL / PROJECT / TIER SPECIFIC`**; **`40 REQUESTS = SYNTHETIC TEST CAP, NOT QUOTA GUARANTEE`**. Free-tier capacity is only for small owner/synthetic screening, never stress tests or student traffic.
- **`PEAK_CAPACITY_RISKS`:** Free-tier `RPM`/`RPD` exhaustion at `50–100` concurrent users (`~25–50` RPM), thinking-model latency, and Render Free Tier spin-down.

---

## 19–22. Candidate Order, Screening Gate & Guardrails

- **`RECOMMENDED_SYNTHETIC_TEST_CANDIDATE_ORDER`:**
  1. `gemini-3.5-flash-lite` *(primary synthetic candidate)*
  2. `gemini-3.1-flash-lite` *(secondary synthetic candidate)*
  3. `gemini-3.8-flash` *(conditional quality comparator only)*
  4. `gemini-2.5-flash-lite` *(only if current project access is independently confirmed)*
- **`MODEL_CONFIGURATION_POLICY`:** Model ID remains strictly environment-configured (`MENTOR_GEMINI_MODEL`) behind `LlmExplanationProvider`.
- **`BOUNDED_ENGINEERING_BUDGET_SCENARIO` (`M8-T05` Initial Screening Gate):**
  - **Hard request cap:** `10 scenarios × 2 repetitions × 2 Flash-Lite candidates = 40 max requests` *(compare `3.5-flash-lite` vs `3.1-flash-lite`, select winner, optionally test `3.8-flash` later as quality comparator; this first screen does not establish production reliability)*.
  - **Planned scenario volume:** `~40K` input + `~20K` output tokens → **`\$0.00`** on Free Tier synthetic, **`< \$0.10`** planned Paid Tier spend (`theoretical provider maximum` at full `1,024` output tokens/call across 40 calls = `40,960` out tokens → `~ \$0.11` on `3.5-flash-lite`, `~ \$0.07` on `3.1-flash-lite`).
- **`COST_GUARDRAILS`:** Per-request output cap (`1,024` tokens / `900` chars), per-session LLM-turn cap, per-session token cap, `15 RPM` staging limiter, daily billing alert, and deterministic fallback.

---

## 23. Overall Feasibility & Risk Conclusion

- **`COST_IS_PRIMARY_RISK = NO`**
- **Larger risks than API cost:**
  1. Provider audience/under-18 compliance (`GEMINI_DEVELOPER_API_REAL_STUDENT_USE = BLOCKED_PENDING_PROVIDER_COMPLIANCE_RESOLUTION`)
  2. Model availability (`404`/`503` on unverified/restricted models)
  3. Tamil/Tanglish output quality (unproven on live Flash-Lite)
  4. Entity & numeric fidelity (requires expanded `output-validator.ts`)
  5. Latency & reliability under thinking models
  6. Free-tier quota capacity
  7. Privacy / data-use terms
- **`TECHNICAL_COST_FEASIBILITY`:** `PASS`
- **`REAL_STUDENT_PROVIDER_COMPLIANCE`:** `UNRESOLVED / BLOCKED`
- **`FREE_TIER_SYNTHETIC_TRIAL`:** `SUITABLE` *(bounded `<=40`-request synthetic developer screen only; `40` is a test cap, not a quota guarantee)*
- **`PAID_TIER_PILOT_COST`:** `LOW`
- **`M8_T05_MODEL_CANDIDATE_READY`:** `YES`
