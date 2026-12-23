# M11-T04B — Wave 1 Knowledge Completion & Evidence-Aware Benchmarking Report

- **Milestone:** `M11 — TNEA Domain Intelligence & Practical Decision Support`
- **Task:** `M11-T04B — Wave 1 Knowledge Completion` + `Evidence-Aware Guidance & External AI Benchmarking`
- **Branch:** `feat/m11-t04b-college-intelligence`
- **Baseline SHA:** `c342be4549462ab56f9662c06384e6b2e65f179d`
- **Date:** `2026-12-23`
- **Status:** `ACCEPT_WITH_DOCUMENTED_SOURCE_LIMITATIONS` (Wave 1 accepted by owner; superseded as latest consolidated report by [`m11_t04b_final_verification_v1.md`](m11_t04b_final_verification_v1.md). `docs/planning/m11_held_out_benchmark_v1.json` untouched/unread.)

---

## 1. Primary Official Documents Acquired & Hashed (SHA-256)

All primary PDFs were fetched strictly from official institutional/statutory domains (`HTTP 200`, `%PDF` magic-verified) and hashed with byte-level SHA-256. **Zero** competitor portals, review aggregators, Wikipedia, or forums were used as authoritative evidence. HTTP `403` (`nirfindia.org`) and OpenSSL 3 TLS `DH_KEY_TOO_SMALL` (`psgtech.edu`) restrictions were **honored without bypass**.

| Source ID | Primary Document | Wave 1 College(s) | Authority Tier | SHA-256 (prefix) |
| --- | --- | --- | --- | --- |
| `SRC-TNEA-BOOKLET-2026` | `Information_about_colleges_2026.pdf` | All `24/25` (exc. `4` MIT) | `GOVT_VERIFIED` | Verified in `m4/approved-college-fields.ts` |
| `SRC-AU-NIRF-2026` | `Engineering_Anna University_09.03.2026.pdf` (28p) | `1, 2, 3, 4` *(AU combined)* | `REGULATORY_SUBMITTED` | `4bb840665097` *(x-chk 2025 `1d66be253e9f`, 2024 `41d2a2541ed3`)* |
| `SRC-AU-MD-2025` | `MandatoryDisclosure_2024-25.pdf` (20p) | `1` CEG, `4` MIT (NBA dates) | `INSTITUTION_REPORTED` | `1a5e3df66257` |
| `SRC-CEG-FEE-2025` | `CEG_UG_Fee_Structure.pdf` (4p) | `1` CEG (Regular/SS + Hostel) | `INSTITUTION_REPORTED` | `0ed9cdd85879` |
| `SRC-REC-MD-2025` | `Mandatory_Disclosure.pdf` (26p) | `1211` REC (Govt quota fees) | `INSTITUTION_REPORTED` | `9d56909cdca0` |
| `SRC-CIT-BROCHURE-2026` | `1770898826_BE_Brochure_2026-compressed.pdf` (8p) | `2007` CIT (6 CoEs, NBA, clubs) | `INSTITUTION_REPORTED` | `be68d8a2249d` |
| `SRC-PSGITECH-NIRF-2026` | `NIRF_2026_PSGiTech.pdf` (7p) | `2377` PSG iTech | `REGULATORY_SUBMITTED` | `c5d183f2ee20` |
| `SRC-GCEBARGUR-NIRF-2026` | `GCEB NIRF 2026 ENGINEERING DISCIPLINE.pdf` (5p) | `2603` GCE Bargur | `REGULATORY_SUBMITTED` | `93072290f0ba` *(x-chk 2025 `c92400b0f9ea`)* |
| `SRC-GCESALEM-NIRF-2026` | `NIRF 2026 Engg.pdf` (7p) | `2615` GCE Salem | `REGULATORY_SUBMITTED` | `9095a645ef9e` *(x-chk 2024 `a4a9e52584cc`)* |
| `SRC-GCEE-NIRF-2024` | `NIRF2024.pdf` (6p, older cycle) | `2709` GCE Erode (IRTT) | `REGULATORY_SUBMITTED` | `394c7db5756b` |
| `SRC-KCT-MD-2025` | `Mandatory-Disclosure-2024-25.pdf` (42p) | `2712` KCT (NBA dates, rail) | `INSTITUTION_REPORTED` | `1d7b32d86cb3` |
| `SRC-KPRIET-NIRF-2026` | `[IR-E-C-36999 - Engg Category.pdf` (12p) | `2764` KPRIET | `REGULATORY_SUBMITTED` | `f7d01ce2eda7` |
| `SRC-UCEN-NIRF-2025` | `NIRF-UCEN-2025-ENGINEERING.pdf` (5p) | `4023` UCEN Nagercoil | `REGULATORY_SUBMITTED` | `e70fc6c6ff30` |
| `SRC-GCETLY-NIRF-2026` | `nirf2026_engineering.pdf` (7p) | `4974` GCE Tirunelveli | `REGULATORY_SUBMITTED` | `678d0857a9aa` *(x-chk 2025 `fd7d3d522aa6`)* |
| `SRC-TCE-NIRF-2026` | `NIRF-2026-Engineering.pdf` (12p) | `5008` TCE Madurai | `REGULATORY_SUBMITTED` | `33be3cc8ef7b` *(x-chk 2025 `49f6c5ebd40b`)* |

**Additional downloaded image-only PDFs requiring OCR (honestly held, zero invented numbers):**
- `4_MIT_UG_Fee_Structure.pdf` (`650 KB`, SHA-256 `6fafed477429`) — `SCANNED_IMAGE_PDF_NEEDS_OCR`.
- `2007_CITCBE_fees_2627.pdf` (`419 KB`, SHA-256 `1fe73bd43a08`) — `SCANNED_IMAGE_PDF_NEEDS_OCR`.

**Cross-cycle & third-party accuracy catches verified directly from primary PDFs:**
1. **KPRIET (`2764`) `2023-24` UG 4-yr:** Primary PDF proves **`657` placed / `₹4,76,000` median** (`2024-25`: **`875/950`, `₹5,00,000`**), refuting search/aggregator claims (`careers360.com`) stating `902` placed / `₹5,00,000` for `2023-24` (**+245 student error**).
2. **GCE Bargur (`2603`):** Both NIRF'2026 and NIRF'2025 PDFs report a sharp YoY median swing (`2022-23`: `₹3.2L`, `2023-24`: **`₹10.0L`**, `2024-25`: `₹7.2L` on `69–97` placed students). Stored verbatim with explicit verification warning limitation.
3. **Expired NBA lifecycle enforcement (as of `2026-12-23`):** Primary Mandatory Disclosures surfaced real expired validity windows — `1` CEG (`IT` ended `2026-06-30`), `4` MIT (`AU` ended `2025-06-30`; `CS/IT/PR` ended `2026-06-30`), `2712` KCT (`ME/EI/AE/MT` ended `2025-06-30`, marked renewal/visit awaited). All held as `EXPIRED_NEEDS_REFRESH` and **never displayed as active**.

---

## 2. Field-Level Coverage Matrix — Before vs. After (`25 × 13 = 325` cells)

| Status | Before (`c342be45`) | After (Wave 1 Completion) | Change |
| --- | --- | --- | --- |
| `VERIFIED` (`GOVT_VERIFIED` / `REGULATORY_SUBMITTED`) | `24` (`7.4%`) | **`36` (`11.1%`)** | **`+12`** (`+12` NIRF DCS PDF colleges) |
| `INSTITUTION_REPORTED` (official domains / PDFs) | `45` (`13.8%`) | **`55` (`16.9%`)** | **`+10`** (`+2` fees, `+2` acc, `+1` est, `+1` hist, `+1` labs, `+1` conn, `+1` clubs, net of `1` dup) |
| `UNKNOWN` | `256` (`78.8%`) | **`234` (`72.0%`)** | **`-22` cells** |
| Total populated | `69/325` (`21.2%`) | **`91/325` (`28.0%`)** | **`+22` cells (`+6.8 pp`)** |

| Dimension (`of 25`) | Before | After | Notes |
| --- | --- | --- | --- |
| `autonomyValidity` | `24` | `24` | `4` MIT omitted from booklet (`UNKNOWN`) |
| `placementCohorts` | `0` | **`12`** | Real primary NIRF DCS PDFs (`1–4` AU combined; `2377, 2603, 2615, 2709, 2764, 4023, 4974, 5008`) |
| `feeStructures` | `0` | **`2`** | `1` CEG (Regular ₹12k+₹18.4k/yr, SS ₹29.6k+₹20.4k/yr, Hostel ₹42,625) & `1211` REC (₹55k+₹20k/yr); `4` MIT & `2007` CIT scanned PDFs awaiting OCR |
| `establishedYear` | `13` | **`14`** | +CIT (`1956`, brochure p. 2) |
| `institutionalHistory` | `9` | **`10`** | +CIT brochure p. 2 |
| `accreditation` | `9` | **`11`** | +CEG/MIT exact NBA validity dates, +CIT 7 NBA progs, +KCT exact NBA dates |
| `hostelInfo` | `15` | `15` | Unchanged |
| `labsAndResearch` | `0` | **`1`** | `2007` CIT — 6 Centres of Excellence (brochure p. 2) |
| `connectivity` | `0` | **`1`** | `2712` KCT — Coimbatore Junction (MD p. 2) |
| `studentDevelopment` | `0` | **`1`** | `2007` CIT — active clubs (brochure p. 3) |
| `academicEnvironment`, `academicCurriculumRefs`, `industryPartnerships` | `0` | `0` | Explicitly `UNKNOWN` pending dedicated primary extraction |

### Unresolved Source Gaps (`WAVE_1_SOURCE_GAP_REGISTRY`, `15` entries)
- **`INACCESSIBLE_HTTP_403`:** `nirfindia.org/nirfpdfcdn/*` blocks automated retrieval (honored; never bypassed).
- **`INACCESSIBLE_SSL_DH_KEY_TOO_SMALL`:** `2006` PSG Tech (`psgtech.edu` rejected by default OpenSSL 3 TLS security level; honored).
- **`SCANNED_IMAGE_PDF_NEEDS_OCR`:** `4` MIT (`MIT_UG_Fee_Structure.pdf`), `2007` CIT (`26-27_Even_Sem_Fees_Circular.pdf`).
- **`SITE_ERROR_OR_TIMEOUT`:** `1013` AUCEV, `1026` AUCEK, `5012` CECRI, `1211` REC (`www.cms.rajalakshmi.org` DNS failure).
- **`NO_PDF_LINK_ON_PROBED_PAGE`:** `5` FEAT, `1399` CIT Chennai (JS-rendered), `1432` RIT (404), `1450` LICET (0 static PDFs), `2005` GCT (`gct.ac.in/nirf` 404), `2007` CIT (no NIRF DCS PDF), `2712` KCT (no NIRF DCS PDF on `/nirf-nba/`), `2739` SECE (404).

---

## 3. Reusable Acquisition & Extraction Tooling

- [`scripts/m11_t04b_acquire_wave1.py`](../../scripts/m11_t04b_acquire_wave1.py) — official-domain crawler (zero aggregator sites).
- [`scripts/m11_t04b_download_wave_pdfs.py`](../../scripts/m11_t04b_download_wave_pdfs.py) — 1-hop `%PDF`-verified downloader with SHA-256 hashing.
- [`scripts/m11_t04b_fetch_nirf_subpages.py`](../../scripts/m11_t04b_fetch_nirf_subpages.py) — 2nd-hop official NIRF/fee subpage fetcher with safe URL quoting.
- [`scripts/m11_t04b_extract_nirf_pdf.py`](../../scripts/m11_t04b_extract_nirf_pdf.py) — `pypdf` extractor (fixed to select `year_matches[-1]` graduation year + per-file `try/except` + `%PDF` header guard).
  - **Known parser limitation:** When NIRF PDFs wrap long rupee-in-words cells across lines, `higherStudyCount` can return `null`; all populated `higherStudyCount` values in `institutional-profiles-wave1.ts` were verified verbatim against raw `pypdf` page dumps.
- [`scripts/m11_t04b_ingest_wave.mts`](../../scripts/m11_t04b_ingest_wave.mts) — reusable validator & coverage matrix runner (`--wave 1|2|3`).

---

## 4. Evidence-Aware Guidance & External AI Benchmarking (`20` Questions)

### Platform Coverage & Authorization Status
- **Existing Mentor (offline deterministic / canonical reviewed):** **`20/20` executed** (`0` live/paid LLM calls).
- **Google Search (`search_web` tool):** Executed on targeted institutional probes (`KPRIET 2023-24`, `GCT vs PSG Tech`, `GCE Bargur NIRF 2024`) on `2026-12-23`.
- **Gemini live API / ChatGPT live API:** **`NOT_RUN_NO_LIVE_AUTH`** — live/paid external model APIs were NOT authorized and were **never simulated**.

### Google Search vs. Primary PDF / Mentor Observations
| Probe | Google Search Observation | Primary PDF / Mentor Behavior | Risk Avoided |
| --- | --- | --- | --- |
| `KPRIET (2764)` `2023-24` | `careers360.com` reports **`902` placed / `₹5.0L` median** | Primary NIRF'2026 PDF proves **`657` placed / `₹4.76L` median** (`2024-25`: `875/950`, `₹5.0L`) | Eliminates `+245` student placement overstatement & cross-year mix-up |
| `GCT (2005)` vs `PSG Tech (2006)` | Mixes Quora/YouTube/Shiksha, quotes **"up to 30+ LPA"**, claims GCT govt tuition is **`₹2,00,000 (~₹50k/yr)`** | Honestly marks NIRF & fees unverified (404 / TLS block), lists active autonomy/NAAC/hostel facts, preserves non-ranking neutrality | Eliminates headline salary bias & private/govt fee confusion |
| `GCE Bargur (2603)` | `shiksha.com` highlights **`₹10 LPA`** without multi-year context | Reports primary PDF figure with explicit YoY swing warning (`₹3.2L → ₹10.0L → ₹7.2L` on `69–97` placed) | Prevents misreading single-year spike as typical starting salary |

### 20-Question Mentor Benchmark Summary
- **`13/13` unambiguous comparisons** (`Q01–Q03, Q05–Q10, Q13–Q14, Q16, Q18`): `100%` `DETERMINISTIC`, `100%` **5-tier epistemic legend**, `100%` **practical verification steps**, `100%` **contextual follow-ups**, `0` unsupported guarantees/rankings.
- **`4/4` ambiguous `"CIT"` queries** (`Q04, Q15, Q19, Q20`): safely triggered **CIT Chennai (`1399`) vs. CIT Coimbatore (`2007`) clarification** without silent guessing.
- **`2/2` scholarship/quota queries** (`Q11, Q12`): routed to `CANONICAL_REVIEWED` (`M11-T02`).
- **`1/1` unknown-code query** (`Q17`, `1315` non-directory code): safe neutral factor-based fallback (zero invented institution).

### Evidence-State Verification (`5/5` States Verified)
- **`MISSING`:** non-Wave-1 / unlisted code (`1315`).
- **`PARTIAL`:** `2377` PSG iTech (`269/311`, `₹7.5L/yr`, missing fees), `2005` GCT, `2006` PSG Tech, `2007` CIT.
- **`EXPIRED`:** `2712` KCT (`ME/EI/AE/MT` NBA ended `2025-06-30`), `1` CEG (`IT` ended `2026-06-30`), `4` MIT (`AU/CS/IT/PR`).
- **`CONFLICTED`:** synthetic `CONFLICT_HELD` unit fixture rejected by `isClaimActiveForDisplay()` and flagged `CLAIM_CONFLICT_HELD`.
- **`COMPLETE`:** structural state supported in `assessInstitutionalEvidence()` once all core dimensions are active and unexpired.

### Representative Mentor Transcript Highlights
1. **`Q01` (`GCT 2005` vs `PSG Tech 2006 CSE`):** Surfaces GCT (`Autonomous`, govt-verified) vs PSG Tech (`Autonomous`, `Est. 1951`, `NAAC A+`, Hostels), accurately notes governed directory lists `CS` at GCT and not Regular `CS` at PSG Tech, discloses missing primary NIRF/fees + TLS restriction, gives 5-tier legend + verification checklist + follow-ups.
2. **`Q05` (`PSG iTech 2377` vs `KPRIET 2764 CSE`):** Surfaces `269/311 placed, median ₹7.5L/yr, higher studies 26` vs `875/950 placed, median ₹5.0L/yr, higher studies 70` (both `NIRF UG-4yr 2024-25, self-submitted`).
3. **`Q09` (`CEG 1` Regular vs `CM` Self-Supporting):** Surfaces Regular vs Aided vs SS explanation, `Est. 1794`, active NBA `EE/CE/CS/EC/ME` (IT held expired), **Regular `₹12,000+₹18,400/yr` vs SS `₹29,600+₹20,400/yr` (2025-26)**, and **AU 4-campus combined NIRF `2024-25` (`1289/2000`, `₹7.5L/yr`)**.
4. **`Q10` (`KCT 2712` vs `REC 1211 CSE`):** Surfaces KCT `Est. 1984`, `NAAC A++`, active NBA `AU/CE/CS/EE/EC/IT/BT`, `Coimbatore Junction`, expired-NBA warning (`ME/EI/AE/MT`), and REC `Est. 1997`, `NAAC A++`, govt quota fees `₹55,000+₹20,000/yr`.
5. **`Q13` (Tamil `PSG Tech 2006 PR` vs `GCE Salem 2615 ME`):** Enriched Tamil Production Engineering profile + GCE Salem primary NIRF `287/455`, `₹3.6L/yr`.

### Substantive Educational Usefulness Rubric (`n = 13` unambiguous comparisons)
- Structural clarity + epistemic transparency + practical verification + follow-up questions + zero ranking/guarantee violations: **`13/13` (`100%`)** full structural pass in automated offline evaluation. *(Engineering evaluation only; real student comprehension testing remains separately gated under `M11-T07`.)*

---

## 5. Final Verification Gates (`2026-12-23`)

- **Full Canonical 69-File Serial Regression (`--test-concurrency=1 --test-timeout=45000`):** **`584/584 PASS`** (`0` fail, `0` cancelled, `0` skipped, `0` todo; `304.2s`).
- **Focused Suites (`m11-t04`, `m11-t04b-01`, `m11-t04b-cycle2-integration`):** **`10/10 PASS`**.
- **Strict TypeScript (`npm.cmd run typecheck`):** **`PASS`** (`0` errors).
- **Reusable Wave Validation (`scripts/m11_t04b_ingest_wave.mts --wave 1`):** **`PASS`** (`manifestValid: true`, `totalValidationErrors: 0`, `36 VERIFIED`, `55 INSTITUTION_REPORTED`, `234 UNKNOWN`).
- **Generalization Audit (`scripts/m11_t04_generalization_audit.mts`):** **`PASS`** (`exit 0`).
- **Documentation & Hygiene (`npm.cmd run check:docs`, `git diff --check`):** **`PASS`** (`5 living files, 263 local links, 0 credential patterns`).
- **Boundaries Preserved:** Zero Waves 2–3 edits, zero live Gemini/ChatGPT API calls (`NOT_RUN_NO_LIVE_AUTH`), `docs/planning/m11_held_out_benchmark_v1.json` untouched/unread, unmerged to `main`, undeployed.
