# M11-T04B — Final Consolidated Verification & Acceptance Report (`T04B-01` – `T04B-06`)

- **Milestone:** `M11 — TNEA Domain Intelligence & Practical Decision Support`
- **Task:** `M11-T04B — Combined Execution Cycle 3 (T04B-05 + T04B-06)`
- **Branch:** `feat/m11-t04b-college-intelligence`
- **Baseline SHA:** `51748d9eda1f17021b97e9e06ea1e35b1e6df8a7` (`WAVE_1_ACCEPTANCE = ACCEPT_WITH_DOCUMENTED_SOURCE_LIMITATIONS`)
- **Date:** `2026-12-23`
- **Status:** `OWNER_ACCEPTED` (`T04B_ACCEPTANCE = ACCEPT_WITH_DOCUMENTED_LIMITATIONS` recorded `2026-12-23` at `98cbb81c1c5dce22311932165cbd519039e9fd30`; handed over to `feat/m11-t05-t06-integrated-guidance`. No live Gemini/ChatGPT API calls, held-out benchmark untouched/unread, unmerged to `main`, undeployed.)

---

## 1. Executive Summary

Combined Cycle 3 expanded governed institutional intelligence from **25 Wave 1 colleges** to the complete **100-college research cohort** (`Waves 1 + 2 + 3`, `1,300` field cells), resolved the **scanned MIT (`4`) fee PDF** via visual inspection & arithmetic verification, honestly reclassified **CIT (`2007`)**'s payment-deadline-only circular, raised branch & career intelligence coverage to **`82/110` codes (`99.38%` of non-held allotments)**, enforced strict **non-campus-isolated Anna University (`IR-E-U-0439`)** boundaries, and completed integrated verification across all `100` profiles.

---

## 2. Primary Source Acquisition & Scanned Fee PDF Resolution

### Wave 1 Scanned Fee PDFs Resolved (Zero Blind OCR / Zero Guessing)
- **`4` MIT Campus, Anna University (`MIT_UG_Fee_Structure.pdf`, SHA-256 `6fafed477429`, signed `15/5/25`):** Visually transcribed & arithmetic-verified across all totals (`Total-I + Total-II + Total-III == Grand Total`):
  - **Regular Aeronautical (`AE`, p. 2):** `₹8,000/sem` tuition (`₹16,000/yr`) + `₹10,200/sem` recurring (`₹20,400/yr`); one-time `₹9,800` + deposit `₹7,000` separate (Grand Total `₹35,000`; FG `₹27,000`; SC/ST/SCA `₹27,000`; DA `₹11,900`).
  - **Other Regular Branches (`ALL_UG_REGULAR_OTHER`, p. 2):** `₹6,000/sem` tuition (`₹12,000/yr`) + `₹9,200/sem` recurring (`₹18,400/yr`); Grand Total `₹32,000` (FG `₹26,000`).
  - **Self-Supporting (`ALL_UG_SELF_SUPPORTING`, p. 3):** `₹14,800/sem` tuition (`₹29,600/yr`) + `₹10,200/sem` recurring (`₹20,400/yr`); Grand Total `₹41,800` (FG `₹27,000`; SC/ST/SCA PMSS `₹11,900`).
- **`2007` CIT Coimbatore (`1796267806_26-27_Even_Sem_Fees_Circular.pdf`, dated `02.12.2026`, SHA-256 `1fe73bd43a08`):** Visually verified as a **deadline-only notice** (`07.01.2027` B.E./B.Tech, `28.01.2027` MBA) pointing behind `https://portal.cit.edu.in/mob` login. `feeStructures` remains `UNKNOWN`; gap updated to **`NO_AMOUNT_IN_PUBLISHED_NOTICE`**.

### Waves 2 & 3 Official-Domain Acquisition (`75` Colleges, `2m20s`)
Reusable pipeline [`scripts/m11_t04b_acquire_cohort.py`](../../scripts/m11_t04b_acquire_cohort.py) probed all `75/75` official TNEA-booklet domains (`0` competitor/aggregator sites, TLS & HTTP 403 honored strictly):
- **`80` `%PDF`-verified official PDFs downloaded** and byte-level SHA-256 hashed (`68` new manifest entries in [`src/m5/institutional-profiles-cohort100.ts`](../../src/m5/institutional-profiles-cohort100.ts)).
- **`27` NEW verified `IR-E-*` NIRF Engineering DCS PDFs** extracted cleanly (`3801` `IR-O-C-24992` Overall PDF and `2618` `IR-B-C-37028` Sustainable Institutions PDF strictly excluded as non-Engineering!).
- **`3` primary fee PDFs acquired:**
  - `3019` UCE Panruti (`Hostel Fee Structure`, active `2025-26`: `₹16,700/yr` hostel + `₹24,000/yr` mess advance; one-time `₹6,100` incl. `₹5,000` refundable).
  - `5022` UCE Dindigul (`2019-20` circular, held `EXPIRED_NEEDS_REFRESH`: `₹12,000/yr` tuition + `₹18,000/yr` recurring).
  - `2718` SKCET (`2017-20` TN Fee Fixation baseline order, held `EXPIRED_NEEDS_REFRESH`: `₹55,000/yr` accredited / `₹50,000/yr` non-accredited govt quota).
- **Precision audit:** Rejected false-positive NAAC regex hits (`1307`, `1317`) and required dedicated official `/hostel` subpage URLs before recording `hostelInfo` on Waves 2–3 (`27` new colleges).

---

## 3. Field-Level Coverage Matrix — Before vs. After (`100 × 13 = 1,300` cells)

| Status | Cycle 2 Baseline (`25` colleges, `325` cells) | Wave 1 Completion (`25` colleges, `325` cells) | **Cycle 3 Final (`100` colleges, `1,300` cells)** |
| --- | --- | --- | --- |
| `VERIFIED` (`GOVT_VERIFIED` / `REGULATORY_SUBMITTED`) | `24` | `36` | **`138` (`10.6%`)** |
| `INSTITUTION_REPORTED` | `45` | `55` | **`116` (`8.9%`)** |
| `EXPIRED` (held historical lifecycle records) | `0` | `0` *(individual NBA)* | **`2` (`0.2%`)** *(`5022`, `2718` + individual NBA on `1, 4, 2712`)* |
| `UNKNOWN` | `256` | `234` | **`1,044` (`80.3%`)** |
| **Total non-`UNKNOWN` cells** | **`69`** | **`91`** | **`256 / 1,300` (`19.7%`, `3.7×` Cycle 2)** |

| Dimension (`of 100`) | `VERIFIED` | `INSTITUTION_REPORTED` | `EXPIRED` | `UNKNOWN` |
| --- | --- | --- | --- | --- |
| `autonomyValidity` | **`99`** | `0` | `0` | `1` (`4` MIT omitted in booklet) |
| `placementCohorts` | **`39`** | `0` | `0` | `61` *(12 W1 + 27 W2/W3 `IR-E-*` PDFs)* |
| `feeStructures` | `0` | **`4`** | **`2`** | `94` *(active: `1, 4, 1211, 3019`; expired: `5022, 2718`)* |
| `hostelInfo` | `0` | **`42`** | `0` | `58` |
| `accreditation` | `0` | **`30`** | `0`* | `70` *(`1, 4, 2712` hold expired NBA individually)* |
| `establishedYear` | `0` | **`27`** | `0` | `73` |
| `institutionalHistory` | `0` | **`10`** | `0` | `90` |
| `labsAndResearch` | `0` | **`1`** | `0` | `99` (`2007` CIT 6 CoEs) |
| `connectivity` | `0` | **`1`** | `0` | `99` (`2712` KCT rail) |
| `studentDevelopment` | `0` | **`1`** | `0` | `99` (`2007` CIT clubs) |
| `academicEnvironment`, `academicCurriculumRefs`, `industryPartnerships` | `0` | `0` | `0` | `100` each |

### Unresolved Source Gaps (`ALL_100_SOURCE_GAP_REGISTRY`)
- **Wave 1 (`14` entries):** `nirfindia.org` `HTTP 403`, `2006` PSG Tech `TLS DH_KEY_TOO_SMALL`, `2007` CIT `NO_AMOUNT_IN_PUBLISHED_NOTICE`, `2005` GCT `404`, `1013/1026/5012/1211` site/DNS errors, `5/1399/1432/1450/2712/2739` no static PDF.
- **Waves 2–3 (`48` entries):** `12` `INACCESSIBLE_SSL`, `17` `ONLY_NON_NIRF_PDF`, `7` `SITE_ERROR_OR_TIMEOUT`, `6` `NO_PDF_LINK_ON_PROBED_PAGE`, `3` `PDF_DOWNLOAD_FAILED`, `2` `NON_ENGINEERING_NIRF_PDF` (`3801`, `2618`), `1` `INACCESSIBLE_HTTP_403` (`5910`), `1` `INACCESSIBLE_HTTP_308` (`2710`). *(Zero blocks bypassed.)*

---

## 4. Branch & Career Intelligence Coverage (`110` Governed Codes)

Updated [`src/m4/branch-career-enrichment.ts`](../../src/m4/branch-career-enrichment.ts) (+13 new standalone bilingual core/university profiles: `MT, MB, RP, PT, IE, SF, CR, LE, PM, PA, PP, MJ, MM`, total **`26` standalone enriched profiles**) and [`src/m5/institutional-validation.ts`](../../src/m5/institutional-validation.ts) (verified SS variants `MF→ME, BY→BM, AT→AD, CL→CH, RA→RM`, plus `CG→AL, CW→CB`).

| Stage | Covered Programme Codes (`of 110`) | Non-Held Allotments (`of 354,389`) |
| --- | --- | --- |
| Baseline (M4 R2025 released) | `40 / 110` (`36.4%`) | `328,748` (`92.76%`) |
| Cycle 2 (`T04B-03`) | `62 / 110` (`56.4%`) | `347,871` (`98.16%`) |
| **Cycle 3 Final** | **`82 / 110` (`74.5%`)** | **`352,175` (`99.38%`)** |

**Remaining gap:** `28` niche single-offering codes (`0.62%` of allotments; top remaining: `CZ(144), FY(143), AS(123), MG(123), BS(121), IY(121), FS(119), BP(113), SB(110), BC(104)`).

---

## 5. Evidence-Aware Mentor Guidance, Transcripts & External Benchmarking

- **Anna University non-attribution boundary strengthened:** `1, 2, 3, 4` explicitly label NIRF UG-4yr numbers as **`AU university-wide combined (CEG/ACT/SAP/MIT) — NOT campus-isolated`** / **`AU 4-வளாகக் கூட்டுத் தரவு — தனி வளாகத் தரவு அல்ல`**.
- **Cycle 3 multilingual transcripts (`6` Wave 1–3 probes):**
  - **`5/5` unambiguous comparisons** (`W2_EN_MEPCO_SAIRAM`, `W3_TA_SAVEETHA_SVCE`, `W1_EN_MIT_AE_CS`, `W23_EN_PANRUTI_DINDIGUL`, `W2_TG_AVCC_SNU_NON_IRE`): `100%` `DETERMINISTIC`, `5`-tier evidence legend, practical verification steps, contextual follow-ups, `0` ranking/guarantee violations.
  - **`W1_EN_CIT_RP_MT`** (`Compare MIT 4 RP vs PSG Tech 2006 MT`): routed cleanly to neutral non-ranking M9 directory fallback (`398c`, `0` hallucinations; minor limitation noted: uncommon 2-letter codes without branch-keyword context bypass structured comparison trigger).
- **Retained external AI benchmarking findings** (from [`m11_t04b_wave1_completion_v1.md`](m11_t04b_wave1_completion_v1.md)):
  - **Google Search (`search_web`)** empirical catches preserved (`KPRIET 2023-24` +245 placement error, `GCT vs PSG` fee/salary confusion, `GCE Bargur` missing YoY context).
  - **Gemini & ChatGPT live APIs:** **`NOT_RUN_NO_LIVE_AUTH`** (pending separate owner live authorization; never simulated).

---

## 6. Verification Results & Limitations

- **Dual-seed randomized 100-college cohort audit:** `seed=20261223` (`en`, `20` colleges: `15 PARTIAL, 5 EXPIRED, 0 leaks`), `seed=99117733` (`en`, `20` colleges: `19 PARTIAL, 1 EXPIRED, 0 leaks`).
- **Generalization audit (`scripts/m11_t04_generalization_audit.mts`):** `PASS` (`exit 0`, log `gen_audit_cycle3.log`).
- **Focused T04B/T04 suites (`tests/m5/m11-t04b-*.test.ts`, `tests/mentor/m11-t04-*.test.ts`):** **`11/11 PASS` (`6.46s`)**.
- **Reusable cohort validator (`scripts/m11_t04b_ingest_wave.mts --wave 3`):** **`PASS`** (`manifestValid: true`, `totalValidationErrors: 0`, `100` colleges).
- **Strict TypeScript (`npm.cmd run typecheck`):** **`PASS`** (`0` errors).
- **Full Canonical 69-File Serial Regression (`--test-concurrency=1 --test-timeout=45000`, log `regression_cycle3.log`):** **`585/585 PASS`** (`0` fail, `0` cancelled, `0` skipped, `0` todo; `302.0s`).
- **Documentation & Hygiene (`npm.cmd run check:docs`, `git diff --check`):** **`PASS`** (`5 living files, 263 local links, 0 credential patterns`).
- **Remaining Limitations:** `1,044/1,300` cells remain `UNKNOWN` (notably `academicEnvironment`, `academicCurriculumRefs`, `industryPartnerships`, and `94` tuition fee circulars where colleges publish fees behind portals or omit them); `4` MIT website URL stays `MULTI_URL_UNSPLIT`; `13` Wave 2/3 sites block automated TLS/HTTP connections; `28` niche branch codes (`0.62%` allotments) lack standalone profiles; no live Gemini/ChatGPT evaluation (`NOT_RUN_NO_LIVE_AUTH`); no real-student comprehension testing (gated under `M11-T07`); `docs/planning/m11_held_out_benchmark_v1.json` untouched/unread.
