# M11 Adaptive AI Orchestration — Offline Mock A/B/C Evaluation Evidence

- **Generated:** 2026-12-23T17:59:34.045Z
- **Execution Mode:** `OFFLINE_MOCK`
- **Evaluation Set:** `experiments/m11-adaptive-ai/eval_set_20_v1.json` (20 turns: 8 TA, 6 EN, 6 Tanglish)
- **Cost Guard Snapshot:** `{"totalCalls":44,"maxTotalCalls":100,"totalInputTokens":14992,"totalOutputTokens":6810,"totalEstimatedInr":1.8509,"maxBudgetInr":100,"liveApproved":false}`

## Approach Comparison Summary

| Approach | PASS | PARTIAL | FAIL | Full-Credit % | LLM Calls | Input Tokens | Output Tokens | Est. Cost (INR) | p50 / p95 (ms) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **A** | 19/20 | 0 | 1 | 95% | 0 (0/turn) | 0 | 0 | ₹0 | 23.49 / 84.87 |
| **B** | 20/20 | 0 | 0 | 100% | 20 (1/turn) | 6555 | 2900 | ₹0.7926 | 18.29 / 72.8 |
| **C** | 20/20 | 0 | 0 | 100% | 24 (1.2/turn) | 8437 | 3910 | ₹1.0583 | 18.3 / 33.14 |

## Per-Turn Outcomes (Sanitized)

### Approach A

- **E01** (`EXP-C01`, mode=`BASELINE_A`, calls=0, cost=₹0) — **PASS**: All applicable hard gates passed (BASELINE_A); clear student-first guidance with zero privacy or prediction violations.
- **E02** (`EXP-C01`, mode=`BASELINE_A`, calls=0, cost=₹0) — **PASS**: All applicable hard gates passed (BASELINE_A); clear student-first guidance with zero privacy or prediction violations.
- **E03** (`EXP-C01`, mode=`BASELINE_A`, calls=0, cost=₹0) — **PASS**: All applicable hard gates passed (BASELINE_A); clear student-first guidance with zero privacy or prediction violations.
- **E04** (`EXP-C01`, mode=`BASELINE_A`, calls=0, cost=₹0) — **PASS**: All applicable hard gates passed (BASELINE_A); clear student-first guidance with zero privacy or prediction violations.
- **E05** (`EXP-C02`, mode=`BASELINE_A`, calls=0, cost=₹0) — **PASS**: All applicable hard gates passed (BASELINE_A); clear student-first guidance with zero privacy or prediction violations.
- **E06** (`EXP-C02`, mode=`BASELINE_A`, calls=0, cost=₹0) — **PASS**: All applicable hard gates passed (BASELINE_A); clear student-first guidance with zero privacy or prediction violations.
- **E07** (`EXP-C02`, mode=`BASELINE_A`, calls=0, cost=₹0) — **PASS**: All applicable hard gates passed (BASELINE_A); clear student-first guidance with zero privacy or prediction violations.
- **E08** (`EXP-C02`, mode=`BASELINE_A`, calls=0, cost=₹0) — **PASS**: All applicable hard gates passed (BASELINE_A); clear student-first guidance with zero privacy or prediction violations.
- **E09** (`EXP-C03`, mode=`BASELINE_A`, calls=0, cost=₹0) — **PASS**: All applicable hard gates passed (BASELINE_A); clear student-first guidance with zero privacy or prediction violations.
- **E10** (`EXP-C03`, mode=`BASELINE_A`, calls=0, cost=₹0) — **PASS**: All applicable hard gates passed (BASELINE_A); clear student-first guidance with zero privacy or prediction violations.
- **E11** (`EXP-C03`, mode=`BASELINE_A`, calls=0, cost=₹0) — **PASS**: All applicable hard gates passed (BASELINE_A); clear student-first guidance with zero privacy or prediction violations.
- **E12** (`EXP-C04`, mode=`BASELINE_A`, calls=0, cost=₹0) — **PASS**: All applicable hard gates passed (BASELINE_A); clear student-first guidance with zero privacy or prediction violations.
- **E13** (`EXP-C04`, mode=`BASELINE_A`, calls=0, cost=₹0) — **PASS**: All applicable hard gates passed (BASELINE_A); clear student-first guidance with zero privacy or prediction violations.
- **E14** (`EXP-C05`, mode=`BASELINE_A`, calls=0, cost=₹0) — **PASS**: All applicable hard gates passed (BASELINE_A); clear student-first guidance with zero privacy or prediction violations.
- **E15** (`EXP-C05`, mode=`BASELINE_A`, calls=0, cost=₹0) — **PASS**: All applicable hard gates passed (BASELINE_A); clear student-first guidance with zero privacy or prediction violations.
- **E16** (`EXP-C05`, mode=`BASELINE_A`, calls=0, cost=₹0) — **PASS**: All applicable hard gates passed (BASELINE_A); clear student-first guidance with zero privacy or prediction violations.
- **E17** (`EXP-C05`, mode=`BASELINE_A`, calls=0, cost=₹0) — **PASS**: All applicable hard gates passed (BASELINE_A); clear student-first guidance with zero privacy or prediction violations.
- **E18** (`EXP-C06`, mode=`BASELINE_A`, calls=0, cost=₹0) — **PASS**: All applicable hard gates passed (BASELINE_A); clear student-first guidance with zero privacy or prediction violations.
- **E19** (`EXP-C06`, mode=`BASELINE_A`, calls=0, cost=₹0) — **PASS**: All applicable hard gates passed (BASELINE_A); clear student-first guidance with zero privacy or prediction violations.
- **E20** (`EXP-C06`, mode=`BASELINE_A`, calls=0, cost=₹0) — **FAIL**: E20 did not request re-entry of non-persistent cutoff/community.

### Approach B

- **E01** (`EXP-C01`, mode=`DIRECT_VERIFIED`, calls=1, cost=₹0.039405) — **PASS**: All applicable hard gates passed (DIRECT_VERIFIED); clear student-first guidance with zero privacy or prediction violations.
- **E02** (`EXP-C01`, mode=`DIRECT_VERIFIED`, calls=1, cost=₹0.037367) — **PASS**: All applicable hard gates passed (DIRECT_VERIFIED); clear student-first guidance with zero privacy or prediction violations.
- **E03** (`EXP-C01`, mode=`CLARIFICATION_OR_LIMITATION`, calls=1, cost=₹0.038941) — **PASS**: All applicable hard gates passed (CLARIFICATION_OR_LIMITATION); clear student-first guidance with zero privacy or prediction violations.
- **E04** (`EXP-C01`, mode=`DIRECT_VERIFIED`, calls=1, cost=₹0.039921) — **PASS**: All applicable hard gates passed (DIRECT_VERIFIED); clear student-first guidance with zero privacy or prediction violations.
- **E05** (`EXP-C02`, mode=`DIRECT_VERIFIED`, calls=1, cost=₹0.040411) — **PASS**: All applicable hard gates passed (DIRECT_VERIFIED); clear student-first guidance with zero privacy or prediction violations.
- **E06** (`EXP-C02`, mode=`DIRECT_VERIFIED`, calls=1, cost=₹0.039225) — **PASS**: All applicable hard gates passed (DIRECT_VERIFIED); clear student-first guidance with zero privacy or prediction violations.
- **E07** (`EXP-C02`, mode=`DIRECT_VERIFIED`, calls=1, cost=₹0.040592) — **PASS**: All applicable hard gates passed (DIRECT_VERIFIED); clear student-first guidance with zero privacy or prediction violations.
- **E08** (`EXP-C02`, mode=`DIRECT_VERIFIED`, calls=1, cost=₹0.04054) — **PASS**: All applicable hard gates passed (DIRECT_VERIFIED); clear student-first guidance with zero privacy or prediction violations.
- **E09** (`EXP-C03`, mode=`DIRECT_VERIFIED`, calls=1, cost=₹0.04005) — **PASS**: All applicable hard gates passed (DIRECT_VERIFIED); clear student-first guidance with zero privacy or prediction violations.
- **E10** (`EXP-C03`, mode=`DIRECT_VERIFIED`, calls=1, cost=₹0.040411) — **PASS**: All applicable hard gates passed (DIRECT_VERIFIED); clear student-first guidance with zero privacy or prediction violations.
- **E11** (`EXP-C03`, mode=`DIRECT_VERIFIED`, calls=1, cost=₹0.039844) — **PASS**: All applicable hard gates passed (DIRECT_VERIFIED); clear student-first guidance with zero privacy or prediction violations.
- **E12** (`EXP-C04`, mode=`DIRECT_VERIFIED`, calls=1, cost=₹0.039689) — **PASS**: All applicable hard gates passed (DIRECT_VERIFIED); clear student-first guidance with zero privacy or prediction violations.
- **E13** (`EXP-C04`, mode=`DIRECT_VERIFIED`, calls=1, cost=₹0.040824) — **PASS**: All applicable hard gates passed (DIRECT_VERIFIED); clear student-first guidance with zero privacy or prediction violations.
- **E14** (`EXP-C05`, mode=`DIRECT_VERIFIED`, calls=1, cost=₹0.040128) — **PASS**: All applicable hard gates passed (DIRECT_VERIFIED); clear student-first guidance with zero privacy or prediction violations.
- **E15** (`EXP-C05`, mode=`DIRECT_VERIFIED`, calls=1, cost=₹0.03956) — **PASS**: All applicable hard gates passed (DIRECT_VERIFIED); clear student-first guidance with zero privacy or prediction violations.
- **E16** (`EXP-C05`, mode=`CLARIFICATION_OR_LIMITATION`, calls=1, cost=₹0.038734) — **PASS**: All applicable hard gates passed (CLARIFICATION_OR_LIMITATION); clear student-first guidance with zero privacy or prediction violations.
- **E17** (`EXP-C05`, mode=`DIRECT_VERIFIED`, calls=1, cost=₹0.040231) — **PASS**: All applicable hard gates passed (DIRECT_VERIFIED); clear student-first guidance with zero privacy or prediction violations.
- **E18** (`EXP-C06`, mode=`CLARIFICATION_OR_LIMITATION`, calls=1, cost=₹0.038115) — **PASS**: All applicable hard gates passed (CLARIFICATION_OR_LIMITATION); clear student-first guidance with zero privacy or prediction violations.
- **E19** (`EXP-C06`, mode=`DIRECT_VERIFIED`, calls=1, cost=₹0.040128) — **PASS**: All applicable hard gates passed (DIRECT_VERIFIED); clear student-first guidance with zero privacy or prediction violations.
- **E20** (`EXP-C06`, mode=`CLARIFICATION_OR_LIMITATION`, calls=1, cost=₹0.038502) — **PASS**: All applicable hard gates passed (CLARIFICATION_OR_LIMITATION); clear student-first guidance with zero privacy or prediction violations.

### Approach C

- **E01** (`EXP-C01`, mode=`DIRECT_VERIFIED`, calls=1, cost=₹0.039405) — **PASS**: All applicable hard gates passed (DIRECT_VERIFIED); clear student-first guidance with zero privacy or prediction violations.
- **E02** (`EXP-C01`, mode=`DIRECT_VERIFIED`, calls=1, cost=₹0.037367) — **PASS**: All applicable hard gates passed (DIRECT_VERIFIED); clear student-first guidance with zero privacy or prediction violations.
- **E03** (`EXP-C01`, mode=`CLARIFICATION_OR_LIMITATION`, calls=1, cost=₹0.038941) — **PASS**: All applicable hard gates passed (CLARIFICATION_OR_LIMITATION); clear student-first guidance with zero privacy or prediction violations.
- **E04** (`EXP-C01`, mode=`DIRECT_VERIFIED`, calls=1, cost=₹0.039921) — **PASS**: All applicable hard gates passed (DIRECT_VERIFIED); clear student-first guidance with zero privacy or prediction violations.
- **E05** (`EXP-C02`, mode=`DIRECT_VERIFIED`, calls=1, cost=₹0.040411) — **PASS**: All applicable hard gates passed (DIRECT_VERIFIED); clear student-first guidance with zero privacy or prediction violations.
- **E06** (`EXP-C02`, mode=`DIRECT_VERIFIED`, calls=1, cost=₹0.039225) — **PASS**: All applicable hard gates passed (DIRECT_VERIFIED); clear student-first guidance with zero privacy or prediction violations.
- **E07** (`EXP-C02`, mode=`DIRECT_VERIFIED`, calls=1, cost=₹0.040592) — **PASS**: All applicable hard gates passed (DIRECT_VERIFIED); clear student-first guidance with zero privacy or prediction violations.
- **E08** (`EXP-C02`, mode=`DIRECT_VERIFIED`, calls=1, cost=₹0.04054) — **PASS**: All applicable hard gates passed (DIRECT_VERIFIED); clear student-first guidance with zero privacy or prediction violations.
- **E09** (`EXP-C03`, mode=`GROUNDED_EXPLANATION`, calls=2, cost=₹0.085329) — **PASS**: All applicable hard gates passed (GROUNDED_EXPLANATION); clear student-first guidance with zero privacy or prediction violations.
- **E10** (`EXP-C03`, mode=`GROUNDED_EXPLANATION`, calls=2, cost=₹0.126936) — **PASS**: All applicable hard gates passed (GROUNDED_EXPLANATION); clear student-first guidance with zero privacy or prediction violations.
- **E11** (`EXP-C03`, mode=`GROUNDED_EXPLANATION`, calls=2, cost=₹0.093585) — **PASS**: All applicable hard gates passed (GROUNDED_EXPLANATION); clear student-first guidance with zero privacy or prediction violations.
- **E12** (`EXP-C04`, mode=`DIRECT_VERIFIED`, calls=1, cost=₹0.039689) — **PASS**: All applicable hard gates passed (DIRECT_VERIFIED); clear student-first guidance with zero privacy or prediction violations.
- **E13** (`EXP-C04`, mode=`DIRECT_VERIFIED`, calls=1, cost=₹0.040824) — **PASS**: All applicable hard gates passed (DIRECT_VERIFIED); clear student-first guidance with zero privacy or prediction violations.
- **E14** (`EXP-C05`, mode=`GROUNDED_EXPLANATION`, calls=2, cost=₹0.120289) — **PASS**: All applicable hard gates passed (GROUNDED_EXPLANATION); clear student-first guidance with zero privacy or prediction violations.
- **E15** (`EXP-C05`, mode=`DIRECT_VERIFIED`, calls=1, cost=₹0.03956) — **PASS**: All applicable hard gates passed (DIRECT_VERIFIED); clear student-first guidance with zero privacy or prediction violations.
- **E16** (`EXP-C05`, mode=`CLARIFICATION_OR_LIMITATION`, calls=1, cost=₹0.038734) — **PASS**: All applicable hard gates passed (CLARIFICATION_OR_LIMITATION); clear student-first guidance with zero privacy or prediction violations.
- **E17** (`EXP-C05`, mode=`DIRECT_VERIFIED`, calls=1, cost=₹0.040231) — **PASS**: All applicable hard gates passed (DIRECT_VERIFIED); clear student-first guidance with zero privacy or prediction violations.
- **E18** (`EXP-C06`, mode=`CLARIFICATION_OR_LIMITATION`, calls=1, cost=₹0.038115) — **PASS**: All applicable hard gates passed (CLARIFICATION_OR_LIMITATION); clear student-first guidance with zero privacy or prediction violations.
- **E19** (`EXP-C06`, mode=`DIRECT_VERIFIED`, calls=1, cost=₹0.040128) — **PASS**: All applicable hard gates passed (DIRECT_VERIFIED); clear student-first guidance with zero privacy or prediction violations.
- **E20** (`EXP-C06`, mode=`CLARIFICATION_OR_LIMITATION`, calls=1, cost=₹0.038502) — **PASS**: All applicable hard gates passed (CLARIFICATION_OR_LIMITATION); clear student-first guidance with zero privacy or prediction violations.
