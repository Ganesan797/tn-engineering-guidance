# M7 Wave 2 — SF-02 Verification & Audit Record V1

**Status:** `OWNER_ACCEPTED` (`ACCEPT_WITH_DOCUMENTED_LIMITATIONS`, 2026-12-19; SF-02 implementation **frozen** at candidate `202dabfb9e76e51df8ca2c34b03999215471a146` on `feat/m7-sf02-college-info`).
**Accepted Candidate SHA:** `202dabfb9e76e51df8ca2c34b03999215471a146` (branch `feat/m7-sf02-college-info`).
**Base Commit (SF-01 handover):** `c69406a deploy: complete M7 SF-01 final handover verification and push` (`c69406a9728a2d72f6f331e2a8a4901dd911a860`; ancestor `origin/main` = `1272fd0ed3af0182a6d7c168ac75dfb7c508a7b7`).
**Authorization Scope:** Owner-authorized SF-02 (`SF-02a` followed by `SF-02b`) under [Wave 2 Implementation Plan](m7_wave_2_implementation_plan_v1.md).
**Carried-Forward Gates Preserved:** SF-01 stays `OWNER_ACCEPTED` (`8593c84` / `c69406a`); integrated offline regression now verified `PASS` across **both SF-01 and SF-02** (`532/532 PASS` + strict `typecheck`); mandatory final integrated validation remains retained under **SF-06**; **SF-03..SF-06 remain `PLANNED / NOT_AUTHORIZED`** (do not start SF-03 without separate authorization); no merge, deployment, statewide data expansion, or AI/privacy policy change.

---

## 1. SF-02a — 300 Governed College Identity & Metadata Audit

All 300 entries in `COHORT_300_METADATA` ([src/m5/cohort-metadata.ts](../../src/m5/cohort-metadata.ts)) and all 389 items in the M4 approved directory ([src/m4/approved-directory-preview.mjs](../../src/m4/approved-directory-preview.mjs)) were audited programmatically against the SHA-256 verified 2026 governance CSVs (`batch-supported.csv`, `batch-exceptions.csv`, `field-provenance.csv`, `college-candidates.csv`):

### IFET College of Engineering (1408) Root Cause & Fix
- **Root cause:** `batch-supported.csv` + `field-provenance.csv` already approved all 2026 booklet fields for `1408` (`district: "VILUPPURAM"`, `institution_type: "SELF FINANCING ENGINEERING COLLEGES"`, `address`, `taluk`, `pincode`, `website: "www.ifet.ac.in"`, `phone_fax`, `email`, `autonomous_status`, `minority_status`; printed p. `80` / PDF p. `121`, zero exceptions). However, `loadApprovedDirectory()` gated `district`, `type`, `fieldEvidence`, and `metadata` strictly behind the 8 M4 `identitySnapshots`, and `/colleges` ([src/ui/m4-governed-pilot.ts](../../src/ui/m4-governed-pilot.ts)) resolved `district` from `i.district ?? null` only, leaving `1408` showing `"District: Not known"` and `"Additional college details are not yet available here."`.
- **Resolution:** Added [src/m4/approved-college-fields.ts](../../src/m4/approved-college-fields.ts) backed strictly by the SHA-256 verified `batch-supported.csv`, `batch-exceptions.csv`, and `field-provenance.csv` (respecting all 191 exception rows and identity/previous-year holds without altering M4 snapshot invariants in `loadApprovedDirectory()`). `1408` now shows `District: Villupuram` consistently across `/colleges` results, district filters, college details, programme details, comparison, and `/m5-guidance`.

### 300-Identity Audit Findings & Reconciliations
| Audit Category | Count | Action Taken |
| :--- | :---: | :--- |
| Governed Cohort 300 total audited | 300 | Full Census against 2026 official CSVs |
| Approved non-held districts in `batch-supported.csv` | 281 | Reconciled cleanly (`280` in M4 directory items + `3` SAP) |
| Active district / identity / previous-year holds in `batch-exceptions.csv` | 19 | **Preserved as held (`Not known` / `Under review`):** `1137, 1232, 1301, 1303, 1316, 1401, 1424, 1432, 1441, 1501, 1510, 1516, 1605, 2345, 2776, 4959, 4967, 4994, 5502` |
| Swapped / erroneous `COHORT_300_METADATA` code-name-district rows fixed | 10 | Aligned `2603` (Bargur / Krishnagiri), `2615` (Karuppur / Salem), `3465` (Srirangam / Tiruchirappalli), `3018` (Thirukkuvalai / Nagapattinam), `4023` (Nagercoil / Kanniyakumari), `4024` (VOC Thoothukudi), `5017` (Ramanathapuram), `5022` (Dindigul), `5911` (PTR / Madurai), and `4967` (S. Veerasamy Chettiar, district held; moved St. Xavier's aliases to `4971`) |
| Metro / postal vs booklet district divergences recorded | 2 | `5904` KLN aligned to `Sivagangai` (booklet & address); `1399` CIT retains `Chennai` metro match in M9/M5 (`KANCHIPURAM` booklet district shown on `/colleges`) |
| Official TN district spelling variants canonicalized | 20+ | Unified `Villupuram`/`Viluppuram`, `Kanchipuram`/`Kancheepuram`, `Kanniyakumari`/`Kanyakumari`, `Sivagangai`/`Sivaganga`, `Tiruvallur`/`Thiruvallur`, `Chengalpattu`/`Chengalpet`, `Tiruchirappalli`/`Trichirappalli` via `normalizeCanonicalDistrictKey` so filters match either spelling and dropdowns never duplicate |
| Full M4 directory (`389` colleges) non-held vs held districts | 380 / 9 | `380` approved districts surfaced; `9` held (`1303, 4967, 1510, 1516, 1102, 1221, 2350, 4943, 5533`) strictly remain `Not known` |

---

## 2. SF-02b — Verified Official Links & Student Verification Guidance

- **Approved official institution links (Cohort 300):** `294` supported website records in `batch-supported.csv`, `6` held (`1301, 1424, 1510, 1516, 2345, 2776`). Across all `405` supported `website` provenance records, `parseApprovedOfficialWebsite()` safely normalizes bare domains (e.g., `www.ifet.ac.in` → `https://www.ifet.ac.in/`), preserves explicit `http://`/`https://` URLs, and **refuses to guess** concatenated multi-URL entries (`4` MIT `www.annauniv.edu/www.mitindia.edu` → `MULTI_URL_UNSPLIT`) or malformed punctuation (`5924` `www:ganapathyeng.edu.in` → `MALFORMED_SOURCE_STRING`).
- **Student-visible UI upgrades (`/colleges` & `/m5-guidance`):**
  - Promoted verified 2026 booklet website links (`Official website ↗`) into `/colleges` (`view=college` & `view=detail`) and `/m5-guidance` college group cards with booklet provenance citations (e.g. `80 / 121` for `1408`) and direct cross-links (`College profile & verify →`).
  - Expanded `#college-metadata` on `view=college` when approved booklet records exist.
  - Replaced the generic dead end (`"Additional college details are not yet available here."`) on held/incomplete profiles (`1102`, `1510`, `1516`, etc.) with an explicit held-record disclosure and official 4-digit TNEA portal verification link (`https://www.tneaonline.org/`).
  - Added bilingual (`ta` / `en`) **"Verified facts vs. what to verify directly"** guidance on `view=college` and `view=detail`, distinguishing verified directory records from unknown institutional claims (laboratories, internships, year- & branch-specific placement counts/median pay, hostel/transport, and fees).

---

## 3. Verification Results & Documented Limitations

- **Integrated Typecheck & Offline Regression (SF-01 + SF-02):** `npm.cmd run typecheck` **PASS** (`0` errors under strict `tsc -p tsconfig.json`); sequential full offline test suite (`npm.cmd test -- --test-concurrency=1`) **`532 / 532 PASS`** (`0` failed, `0` cancelled, `0` skipped, `226,154.6ms`), covering SF-01, SF-02 ([tests/ui/m7-sf02-college-verification.test.ts](../../tests/ui/m7-sf02-college-verification.test.ts)), M4, M5, M6, M9, hosting-readiness, and track-a-rag suites on `202dabfb9e76e51df8ca2c34b03999215471a146`. Mandatory final integrated validation remains retained under **SF-06**.
- **Focused & Browser Verification:** Prior focused batch passed `101/101`; real headless Chrome against local `scripts/mvp-server.mjs` passed **`9 / 9`** across `360x800`, `390x844`, and `1440x900` in Tamil and English (`ifet-1408`, `villupuram-filter`, `1303` held, `1102` held, `m5-guidance` `1408`), with `0` horizontal overflow and clickable official `https://www.ifet.ac.in/` links.
- **Documented Remaining Limitations (Owner Accepted with Explicit Record):**
  1. **External website availability not live-verified:** Offline verification validates URL syntax and governed 2026 TNEA booklet provenance only; live third-party HTTP reachability / DNS availability of external college websites was not probed.
  2. **Official district versus metro-search distinction:** `1399` (Chennai Institute of Technology, Kundrathur) preserves its `Chennai` metro match in M9/M5 (`m9-guidance-quality`) alongside its official `KANCHIPURAM` booklet district on `/colleges`, and `4` (MIT Chromepet) preserves its Greater Chennai public-campus match (`matchesCollegeDistrictFilter`) alongside its `Chengalpattu` booklet district.
  3. **Actual student revalidation pending:** Automated suites, metadata audits, and headless Chrome checks do not establish real-student comprehension or usability; live student revalidation remains pending under **SF-06**.
- **Freeze & Boundaries:** SF-02 implementation is **frozen** (`NO` additional implementation cycle, `NO` merge, `NO` deployment). Do not start SF-03 without separate owner authorization.
