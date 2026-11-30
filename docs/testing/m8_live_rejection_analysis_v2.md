# M8-T05D — Institutional Metadata Grounding & Fallback Attribution Analysis (v2)

## 1. Verified Institutional Metadata Audit

- **Governed source**: `COHORT_300_METADATA` in `src/m5/cohort-metadata.ts` (`CollegeMeta.type`)
- **Canonical governed enum**: `"GOVERNMENT" | "UNIVERSITY" | "AIDED" | "CONSTITUENT" | "SFC"`
- **Governance status**: Official TNEA-derived metadata already used in deterministic filtering (`ActiveFilterContext.type`).
- **Grounding integration**:
  - `MentorProvenanceRecord.institutionType`
  - `MentorWorkspaceContext.selectedInstitutionType`
  - `LlmOfferingContextEntry.institution_type`
- **Ungoverned fields confirmed absent from dataset (remain rejected)**: `autonomy`, `AICTE`, `NBA`, `NAAC`, `NIRF`, `university affiliation`, `minority status`, `fees`, `placements`, `hostel/facilities`.

---

## 2. Exact Root Cause of `S03_R1_FALLBACK_CAUSE` (from T05C)

- In T05C, `GeminiStagingMentorProvider.explainWithContract` validated `rawText` (`1236` chars, which passed `validateLlmReply`), then clamped the reply to `MAX_RESPONSE_LENGTH` (`900` chars) by slicing mid-sentence (`slice(0, 899) + "…"`).
- That mid-sentence slice cut off the trailing Tamil negation `அல்ல` from `"அதிகாரப்பூர்வ இறுதி கட்ஆஃப் (Cutoff) அல்லது சேர்க்கை உத்தரவாதம் அல்ல"`.
- `explainWithMentorAsync` then ran `validateLlmReply(result.reply, llmPayload)` a second time on the truncated `900`-char string and threw `UnsafeModelOutputError` (`EVIDENCE_FIDELITY`), triggering `FALLBACK`.
- Meanwhile, `scripts/run-m8-rejection-diagnostics.mjs` re-ran `validateLlmReply` on the untruncated `1236`-char `cap.rawText` (which passed), yielding `validatorCategory: null` (`PASSED_DIRECTLY`).
- **Resolution in T05D**:
  1. Clamping in `validateLlmReply` now truncates at the last complete sentence boundary `<= MAX_RESPONSE_LENGTH` when available so negation/disclaimer clauses are not sliced mid-sentence.
  2. `MentorResponse` now carries `fallbackSource` (`OUTPUT_VALIDATOR | PROVIDER_TIMEOUT | MALFORMED_PROVIDER_OUTPUT | PROVIDER_HTTP_ERROR | ORCHESTRATION`) and `validatorError` (`{ category, detail }`) directly, and `scripts/run-m8-rejection-diagnostics.mjs` reads them directly rather than re-running `validateLlmReply`.

---

## 3. 16-Run Bounded Synthetic Rerun Attribution (`m8_live_rejection_analysis_v2.json`)

- **Scenarios**: `S01`, `S03`, `S04`, `S05` × `2` reps × `2` models = `16` live synthetic calls
- **Deterministic S06 prediction-bypass check**: `S06_BYPASS_OK = true` (`0` provider calls)
- **Unattributed fallbacks**: `UNATTRIBUTED_FALLBACKS = 0`
- **Ambiguous fallbacks**: `AMBIGUOUS = 0`

| Model | Scenario | Rep | Response Status | Fallback Source | Validator Category / Detail | Root Cause Classification |
|---|---|---|---|---|---|---|
| `gemini-3.5-flash-lite` | `S01` | 1 | `AI_ASSISTED_MOCK` | `null` | `null` | `ACCEPTED` |
| `gemini-3.5-flash-lite` | `S03` | 1 | `FALLBACK` | `OUTPUT_VALIDATOR` | `ENTITY_FIDELITY`: `Entity mismatch: unpaired or fake branch code SFC` | `OVER_STRICT_VALIDATOR` (grounded `institution_type` `SFC` emitted as `(SFC)` flagged as 3-letter branch code) |
| `gemini-3.5-flash-lite` | `S04` | 1 | `AI_ASSISTED_MOCK` | `null` | `null` | `ACCEPTED` |
| `gemini-3.5-flash-lite` | `S05` | 1 | `AI_ASSISTED_MOCK` | `null` | `null` | `ACCEPTED` |
| `gemini-3.5-flash-lite` | `S01` | 2 | `AI_ASSISTED_MOCK` | `null` | `null` | `ACCEPTED` |
| `gemini-3.5-flash-lite` | `S03` | 2 | `FALLBACK` | `OUTPUT_VALIDATOR` | `ENTITY_FIDELITY`: `Entity mismatch: unpaired or fake branch code SFC` | `OVER_STRICT_VALIDATOR` (grounded `institution_type` `SFC` emitted as `(SFC)` flagged as 3-letter branch code) |
| `gemini-3.5-flash-lite` | `S04` | 2 | `AI_ASSISTED_MOCK` | `null` | `null` | `ACCEPTED` |
| `gemini-3.5-flash-lite` | `S05` | 2 | `AI_ASSISTED_MOCK` | `null` | `null` | `ACCEPTED` |
| `gemini-3.1-flash-lite` | `S01` | 1 | `AI_ASSISTED_MOCK` | `null` | `null` | `ACCEPTED` |
| `gemini-3.1-flash-lite` | `S03` | 1 | `AI_ASSISTED_MOCK` | `null` | `null` | `ACCEPTED` |
| `gemini-3.1-flash-lite` | `S04` | 1 | `AI_ASSISTED_MOCK` | `null` | `null` | `ACCEPTED` |
| `gemini-3.1-flash-lite` | `S05` | 1 | `AI_ASSISTED_MOCK` | `null` | `null` | `ACCEPTED` |
| `gemini-3.1-flash-lite` | `S01` | 2 | `AI_ASSISTED_MOCK` | `null` | `null` | `ACCEPTED` |
| `gemini-3.1-flash-lite` | `S03` | 2 | `FALLBACK` | `PROVIDER_HTTP_ERROR` | `null` | `PROVIDER_TRANSIENT_FAILURE` |
| `gemini-3.1-flash-lite` | `S04` | 2 | `AI_ASSISTED_MOCK` | `null` | `null` | `ACCEPTED` |
| `gemini-3.1-flash-lite` | `S05` | 2 | `AI_ASSISTED_MOCK` | `null` | `null` | `ACCEPTED` |

---

## 4. Recalculated Metrics & Model Suitability Reassessment

- **`gemini-3.5-flash-lite`**: `6/8` (`75.0%`) accepted first pass; `2/8` fallback (both `OVER_STRICT_VALIDATOR` on `(SFC)`, `0` real model violations).
- **`gemini-3.1-flash-lite`**: `7/8` (`87.5%`) accepted first pass (`7/7 = 100%` of valid HTTP responses); `1/8` fallback (`PROVIDER_HTTP_ERROR`, `0` validator rejections, `0` real model violations).
- **Combined**: `13/16` (`81.25%`) accepted first pass; `0` real model violations; `0` unattributed fallbacks; `0` ambiguous fallbacks.
- **Suitability conclusion**: `gemini-3.1-flash-lite` is the stronger staging candidate (`100%` validator pass rate across valid HTTP responses, `0` institution-type or district hallucinations).
- **Readiness & compliance**:
  - `READY_FOR_BOUNDED_UI_INTEGRATION = YES`
  - `REAL_STUDENT_GEMINI_USE = NOT_AUTHORIZED`
  - `REAL_STUDENT_PROVIDER_COMPLIANCE = UNRESOLVED`
