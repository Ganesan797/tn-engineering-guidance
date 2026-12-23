# M11-T04B Combined Cycle 2 Verification Report (`T04B-02` + `T04B-03` + `T04B-04`)

- **Milestone:** `M11 — TNEA Domain Intelligence & Practical Decision Support`
- **Tasks:** `T04B-02` (Wave 1 Institutional Knowledge) + `T04B-03` (Branch & Career Intelligence) + `T04B-04` (Mentor Integration)
- **Baseline SHA:** `e0d8cecc5fa5005daa78d3e97de2b87017967aa9` (`T04B-01 = OWNER_ACCEPTED` recorded in [`m11_t04b_01_verification_v1.md`](m11_t04b_01_verification_v1.md))
- **Implementation Branch:** `feat/m11-t04b-college-intelligence`
- **Status:** `PARTIAL_SUPERSEDED_BY_WAVE_1_COMPLETION` — see [`m11_t04b_wave1_completion_v1.md`](m11_t04b_wave1_completion_v1.md) for primary-PDF acquisition, updated `91/325` coverage matrix, expired NBA lifecycle enforcement, evidence-aware guidance, and 20-question benchmarking. (Waves 2–3, `M11-T05`, `M11-T06` not started; no live Gemini/ChatGPT; unmerged, undeployed.)

---

## 1. `T04B-02` — Wave 1 Institutional Profiles (`25` Colleges) & Field-Level Coverage Matrix

Implemented in [`src/m5/institutional-profiles-wave1.ts`](../../src/m5/institutional-profiles-wave1.ts) with reusable CLI validator/coverage runner [`scripts/m11_t04b_ingest_wave.mts`](../../scripts/m11_t04b_ingest_wave.mts) (accepts `--wave 1|2|3` with zero code changes).

- **Source Manifest (`WAVE_1_SOURCE_MANIFEST`):** `18` official sources (`1` `GOVT_VERIFIED`: SHA-256 verified `Information_about_colleges_2026.pdf`; `17` `INSTITUTION_REPORTED` official `.ac.in`/`.edu.in`/`.edu`/`.org`/`.res.in` portals). **Zero** competitor portals, review aggregators, Wikipedia, or forums used.
- **Strict Authority Discipline:** Any claim appearing only on third-party sites or unverified against primary PDFs remains honestly **`UNKNOWN` / `null`** (never fabricated or laundered as verified).
- **Field-Level Coverage Matrix (`25 colleges × 13 dimensions = 325 cells`):**
  - `VERIFIED` (`GOVT_VERIFIED`): **`24`** (`autonomyValidity` for `24/25`; `4` MIT remains `UNKNOWN` because the booklet omits it)
  - `INSTITUTION_REPORTED` (official domains): **`45`** (`establishedYear`: `13/25`, `institutionalHistory`: `9/25`, `hostelInfo`: `15/25`, `accreditation`: `8/25`)
  - `UNKNOWN` (honestly unpopulated pending primary PDF acquisition): **`256`** (`feeStructures`: `0/25`, `placementCohorts`: `0/25`, `academicEnvironment`: `0/25`, `academicCurriculumRefs`: `0/25`, `labsAndResearch`: `0/25`, `industryPartnerships`: `0/25`, `connectivity`: `0/25`, `studentDevelopment`: `0/25`)
  - `CONFLICTED` / `EXPIRED`: **`0`**

| Dimension | `VERIFIED` | `INSTITUTION_REPORTED` | `UNKNOWN` |
| --- | --- | --- | --- |
| `autonomyValidity` | `24` | `0` | `1` (`4` MIT) |
| `establishedYear` | `0` | `13` | `12` |
| `institutionalHistory` | `0` | `9` | `16` |
| `hostelInfo` | `0` | `15` | `10` |
| `accreditation` | `0` | `8` | `17` |
| `feeStructures` | `0` | `0` | `25` |
| `placementCohorts` | `0` | `0` | `25` |
| `academicEnvironment`, `academicCurriculumRefs`, `labsAndResearch`, `industryPartnerships`, `connectivity`, `studentDevelopment` | `0` | `0` | `25` each |

---

## 2. `T04B-03` — Branch & Career Intelligence Enrichment

Implemented in [`src/m4/branch-career-enrichment.ts`](../../src/m4/branch-career-enrichment.ts) without overwriting existing approved M4 R2025 profiles:

- **13 new standalone bilingual profiles** (`GENERAL_BRANCH_GUIDANCE`): `PR` (Production Engineering — resolves T04 D5 gap), `CB` (CSBS), `AE` (Aeronautical), `AL` (AI & ML), `VL` (VLSI Design), `EL` (VLSI Design SS), `CJ` (M.Tech CSE Integrated 5-Yr), `CY` (Cyber Security), `IB` (Industrial Biotech), `GI` (Geo Informatics), `CA` (CSE AI), `AO` (Aerospace), `EA` (ECE Advanced Communication Tech).
- **Structured bilingual fields on every profile:** overview, typical subjects, qualitative maths/physics/computing emphasis, labs & projects, industry sectors, career pathways, higher studies, emerging tech, matching interests (zero salary figures, zero employment guarantees).
- **9 legitimate funding/medium variants** (`CM→CS`, `EM→EC`, `IM→IT`, `CN→CE`, `EY→EE`, `MS→ME`, `XM→ME`, `XC→CE`, `XS→CS`) reuse base profiles via `resolveBranchProfileInheritance()` while preserving distinct variant tags.

| Coverage Metric | Before `T04B-03` | After `T04B-03` | Gain |
| --- | --- | --- | --- |
| Governed programme codes (`of 110`) | `40 / 110` (`36.4%`) | **`62 / 110` (`56.4%`)** | **`+22` codes** (`+13` standalone, `+9` inherited variants) |
| Non-held student allotments (`of 354,389`) | `328,748` (**`92.76%`**) | **`347,871` (`98.16%`)** | **`+19,123` allotments (`+5.40 pp`)** |

---

## 3. `T04B-04` — Mentor Integration & Representative Transcripts

Integrated cleanly into [`src/mentor/college-branch-comparison.ts`](../../src/mentor/college-branch-comparison.ts) (`0` new database, RAG, or chatbot; `0` hardcoded college pairs):
- Dynamically renders active institutional claims (`buildInstitutionalSummaryLine()`, strictly gated by `isClaimActiveForDisplay()`) with explicit authority labels (`TNEA 2026 booklet` vs. `institution-reported`) and honest gap notes (`Fees & NIRF placement cohorts: unverified here`).
- Dynamically renders enriched branch & career profiles (`getBranchCareerProfile()`) alongside existing M4 R2025 profiles and exact T03 historical allotment records.
- Preserves strict non-ranking neutrality and zero external/mock LLM calls on deterministic comparisons.

### Representative Verified Transcripts (Tamil, English, Tanglish)

1. **English (non-pilot Wave 1: `2712` KCT vs. `1211` REC CSE):**
   - Surfaces `Autonomous (TNEA 2026 booklet) · Est. 1984 (institution-reported) · NAAC A++ (CGPA 3.62) (Cycle 3) · Hostels: Boys & Girls (institution-reported) | Fees & NIRF placement cohorts: unverified here` for KCT (`2712`) and `Est. 1997 · NAAC A++ · Hostels: Boys & Girls` for REC (`1211`), plus neutral trade-offs, unverified checklist, and next steps.
2. **Tamil (`2006` PSG Tech `PR` vs. `2615` GCE Salem `ME`):**
   - Surfaces enriched Tamil **உற்பத்திப் பொறியியல் (`PR`)** subjects/careers alongside `PSG Tech (2006)` (`1951`, `NAAC A+`, `Autonomous`, `விடுதி`) and `GCE Salem (2615)` (`Autonomous`, honest `கட்டணம் & NIRF வேலைவாய்ப்பு எண்கள்: இன்னும் உறுதிப்படுத்தப்படவில்லை`).
3. **Tanglish (`1211` REC `CB` vs. `AL`):**
   - Recognizes both `CB` (CSBS) and `AL` (AI & ML) directly from governed offerings and compares them neutrally in Tamil with REC's verified institutional snapshot.

---

## 4. Verification Results & Limitations

- **Educational Usefulness Check (6-sample deterministic structural + institutional rubric, sample denominator `n=6`):** **`6/6` full-credit (`100.0%`), `12/12` normalized (`100.0%`)** — all 6 samples (`EN_KCT_2712_vs_REC_1211_CSE`, `TA_PSG_2006_PR_vs_SALEM_2615_ME`, `TG_REC_1211_CB_vs_AL`, `EN_CEG_CS_vs_CM_SS`, `EN_GCT_2005_vs_PSG_2006_CS`, `TA_TCE_5008_vs_UCEN_4023_EC`) included all 6 structured sections, active institutional snapshot, honest missing-data disclosure, and zero ranking verdicts. *(Engineering check only; not a physical student comprehension study.)*
- **Focused Cycle 2 Suite (`tests/m5/m11-t04b-cycle2-integration.test.ts`):** `3/3 PASS` (all 25 Wave 1 profiles & manifest valid; branch coverage >96% verified; EN/TA/Tanglish comparisons, privacy, and `0` mock-provider calls).
- **Reusable Wave Runner (`scripts/m11_t04b_ingest_wave.mts --wave 1`):** `PASS` (`0` errors).
- **Generalization Audit (`scripts/m11_t04_generalization_audit.mts`):** `PASS` (`exit 0`, `0` fabrications).
- **Full Canonical Offline Serial Regression (`package.json` `69` files, `--test-concurrency=1`):** **`584/584 PASS`** (`0` failed, `0` cancelled, `0` skipped).
- **Strict TypeScript (`npm.cmd run typecheck`):** `PASS` (`0` errors).
- **Documentation & Diff Hygiene (`npm.cmd run check:docs`, `git diff --check`):** `PASS` (`5 living files, 263 local links, 0 credential patterns`).
- **Remaining Limitations:** Primary PDF extraction for DoTE fee circulars, NIRF DCS placement cohorts, department labs, industry MoUs, connectivity distances, and technical clubs remains `UNKNOWN` (`256/325` Wave 1 cells) and requires dedicated document acquisition before populating numeric claims; `4` MIT website URL remains `MULTI_URL_UNSPLIT`; no live Gemini evaluation; `docs/planning/m11_held_out_benchmark_v1.json` untouched/unread; Waves 2–3, `M11-T05`, and `M11-T06` not started.
