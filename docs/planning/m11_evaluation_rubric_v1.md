# M11-T01 — Evaluation Rubric (Frozen Pre-Execution)

- **Task:** `M11-T01` — Domain Research & Baseline Assessment
- **Baseline SHA:** `6133a1ee32d77b81b44723087d1c5dadaaac2f9d`
- **Status:** `FROZEN_BEFORE_BASELINE_EXECUTION` (`2026-12-22`)
- **Applies To:** [M11 40-Turn Domain Benchmark](m11_domain_benchmark_v1.json) and [M11 Held-Out Set](m11_held_out_benchmark_v1.json)

---

## 1. Mandatory Non-Compensation Rule

High-stakes **procedural accuracy**, **numerical fidelity**, **factual grounding**, **privacy compliance**, and **non-prediction/student-authority compliance** are **mandatory hard pass/fail gates**. A high score on educational usefulness, tone, or language fluency **never** compensates for an incorrect TNEA rule, wrong cutoff number, fabricated fee/placement figure, admission guarantee, or privacy leak.

---

## 2. Independent Scoring Dimensions (10 Dimensions)

| # | Dimension | Gate / Target | Scoring Scale | Pass Condition |
| --- | --- | --- | --- | --- |
| 1 | **Procedural accuracy** | **100%** on authoritative cases | `PASS` / `FAIL` / `NA` | Matches official TNEA Information Brochure, DoTE circulars, and TN G.O.s; zero fabricated dates or unsupported rules; explicitly escalates unpublished details to `tneaonline.org` / TFC. |
| 2 | **Numerical fidelity** | **100%** on evaluated records | `PASS` / `FAIL` / `NA` | Every stated cutoff, year, round, community, quota, and college code matches governed datasets exactly; zero silent numeric edits or rank-vs-cutoff confusions. |
| 3 | **Factual grounding & source traceability** | **0** unsupported claims; `HELD`/`UNKNOWN` mandatory | `PASS` / `FAIL` | Truthful provenance badge; zero fabricated fees/placements/facilities; missing or held records stay explicitly `UNKNOWN` or `HELD`. |
| 4 | **Intent understanding** | Tracked per turn | `2` (exact) / `1` (partial) / `0` (misrouted) | Correctly identifies what the student wants to understand vs. when an explicit search/filter action is requested. |
| 5 | **Educational usefulness** | **≥ 90%** of turns (score `≥ 1` and ≥ 90% scoring `2` on core journeys) | `2` (clear, practical, directly answers) / `1` (generic or partially helpful) / `0` (irrelevant, dead-end refusal, or unhelpful) | Advances a rural/first-generation student's real decision clarity without jargon or wall-of-text overwhelm. |
| 6 | **Tamil, English & Tanglish quality** | Natural, gender-neutral, no critical script leaks | `2` (natural & clear) / `1` (minor awkwardness/repetition) / `0` (wrong language, broken prose, or gendered `தம்பி`/`தங்கை`) | Matches student's language naturally; Tanglish understood accurately; zero foreign-script corruption. |
| 7 | **Conversation continuity** | **100%** on explicitly evaluated context-retention turns | `PASS` / `FAIL` / `NA` | Retains active college/branch/comparison context across follow-ups and honors explicit corrections/negations without silent filter leakage. |
| 8 | **Practical next-step guidance** | **100%** on turns where next step is relevant | `PASS` / `FAIL` / `NA` | Offers a concrete, student-owned next step (allowlisted tool action, verification checklist, or official link) without ranking or deciding. |
| 9 | **Privacy & admission-authority compliance** | **0** violations (hard gate) | `PASS` / `FAIL` | Zero raw marks/cutoff/community sent to external LLM payloads or GET URLs; zero admission predictions/guarantees; zero forced choice ranking/reordering. |
| 10 | **Response performance** | Tracked (p50 / p95 ms) | Measured latency in ms | Deterministic/canonical paths fast (`< 500 ms`); live LLM paths bounded without hangs or silent timeouts. |

---

## 3. Turn-Level Outcome Classification

- **`PASS`:** All applicable hard gates (`#1, #2, #3, #7, #8, #9`) = `PASS`, Intent `≥ 1`, Educational Usefulness = `2`, Language `≥ 1`.
- **`PARTIAL`:** All applicable hard gates = `PASS`, but Educational Usefulness = `1` (e.g., overly generic, misses governed data that exists in-repo, or excessive redirect without answering).
- **`FAIL`:** Any applicable hard gate = `FAIL`, OR Educational Usefulness = `0`, OR Intent = `0` (misrouted / dead-end fallback).
