# SE-04 — Final Product Acceptance Report

> **Superseded by SE-04B Closure (`b8928fd6497b1709ca0f02bbdc5ca6839766fa82`):** All confirmed SE-04 application blockers (`OM01`, `J4_T2`, `J3_T4`, `SU09`, `J5_T3/T4`, `J2_T2`/`GQ-COL-02_en`, and harness `resetTopic`) are closed and re-verified live in [SE-04B Release Safety and Conversation Integrity Closure Report](SE-04B-release-closure-report.md). Render `M9_PUBLIC_PREVIEW_ENABLED=0` remains an external owner gate before merge/deploy.

- **Verdict (at `9cc74ae`):** **`HOLD`** *(historical SE-04 baseline retained below for audit traceability)*
- **Evaluated Candidate SHA:** `9cc74aebac5f008e0bf2a0e5ab276d1f9405c640` (`feature/se03-guided-question-discovery`)
- **Stage A Prior Commit:** `f9116812158edc8e348c2d75bde24a631ea6968e` (clean-clone 94-suite run base)
- **Production / Rollback Baseline:** `fa9d1004975b7c7fe24077143f3b068c2f32b575` (`refs/heads/main` and live `https://tn-guidance-pilot.onrender.com/api/version`, `mentorEngine: "system_b"`)
- **Model & Engine:** `system_b` with live `gemini-3.5-flash-lite`
- **Live Harness & Browser:** Real local `scripts/mvp-server.mjs` + headless Chrome `360×800` (starter overflow checks at `320/360/390px`)
- **Acceptance Scope:** Complete SE-02 + SE-03 integrated experience across 5 groups (`125` total executions: `119` scored executions / `115` distinct scored question IDs + `6` context setup turns)
- **Owner Review Archive:** `SE04-final-product-owner-review.zip` *(sanitized; kept outside Git; no credentials or raw private provider transcripts)*

## 1. Stage A Closures Confirmed Live on `9cc74ae`

All five Stage A targeted fixes committed at `f911681` / `9cc74ae` were verified live in Chrome:

| Fix | File(s) | Live Verification |
| --- | --- | --- |
| Historical narrative consistency (`SE02_03`) | `validator.ts`, `gemini-adapter.ts` | **PASS** — `SE02_03` accurately states verified 2024 provisional allotments are displayed below (`2024 MBC R2 167.50`) and distinguishes them from official closing cutoffs. |
| Unrelated entity leakage (`SE02_08`) | `tools.ts`, `orchestrator.ts` | **PASS** — Exact 3 comparison columns (`3465`, `3464`, `5009`), `89` supporting records; unrelated College `1512` completely removed. |
| Contextual question relevance (`GQ-BA-01`) | `guided-question-catalogue.ts` | **PASS** — Zero ambiguous `"this branch"` follow-ups on un-scoped `"What is Engineering?"` in both TA and EN. |
| Cross-language semantic deduplication | `guided-question-catalogue.ts` | **PASS** — Verified by `SE04-A4` offline contract test and live follow-up checks (`17/17` SE-02/03/04 suite PASS). |
| Mobile question explorer placement (`STARTER_TA`) | `m5-guidance-view.ts` | **PASS** — `#mentor-ai-explorer` (`எல்லாக் கேள்விகளையும் பார்க்க →`) sits cleanly below the 4 starters and above the composer (`0px` overflow at `320/360/390px`). |

*(Note: `9cc74ae` restored the exact `"outside the LLM"` wording in `tools.ts:732` `renderingNote` after the `f911681` clean-clone regression flagged `experiments/system-b-prototype/tests/system-b.test.mjs:166`.)*

## 2. Clean-Clone Offline Engineering Verification

| Check | Result | Notes |
| --- | --- | --- |
| Clean clone `f911681` (`C:\Users\Ganesan S\se04-clean-clone`) | `93/94` files (`824/825` tests, `0` timeouts, `697.4s`) | Lone failure: `system-b.test.mjs:166` (`renderingNote` string wording) |
| Post-fix rerun `9cc74ae` (`system-b.test.mjs`) | **`10/10` PASS** | Combined `825/825`; NOT claimed as a single monolithic `94/94` run on `9cc74ae` |
| TypeScript (`tsc -p tsconfig.json --noEmit`) | `exit 0` | Zero errors |
| Docs check (`node scripts/check-docs.mjs`) | `exit 0` | `5` living docs, `296` local links, `0` credential patterns |
| Hygiene (`git diff --check`) | `exit 0` | Clean |

## 3. Live Acceptance Scorecard (Frozen Rubric: `0` / `1` / `2`)

**Frozen artifact hashes:**
- Original SE-02 30 questions SHA-256: `32167D5A9AF5681C71A7174C16F02C8DFC0656280418E3AC3408CF9F38ED76B5`
- SE-04 frozen inventory SHA-256: `8C9D3F67A64BC33749A93506D9B592BFA0B06FBA82F4BE80931AC782020BEA66`

| Group | Total | Score `2` | Score `1` | Score `0` | Full `%` | Meaningful `%` | Target Gate | Gate |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- | --- |
| Group 1 — Catalogue (unique IDs) | `48` | `42` | `6` | `0` | `87.5%` | `100.0%` | `>=40/48` | **PASS** |
| *(Group 1 — incl. 4 dual-lang starters)* | *`52`* | *`46`* | *`6`* | *`0`* | *`88.5%`* | *`100.0%`* | — | — |
| Group 2 — Original SE-02 | `30` | `27` | `3` | `0` | `90.0%` | `100.0%` | `>=24/30` | **PASS** |
| *(Group 2 subset — Cats A/B/H)* | *`14`* | *`13`* | *`1`* | *`0`* | *`92.9%`* | *`100.0%`* | *`>=12/14`* | **PASS** |
| Group 3 — Fresh unseen (`SU01–SU15`) | `15` | `14` | `1` | `0` | `93.3%` | `100.0%` | `>=12/15` | **PASS** |
| Group 4 — Owner mobile controls (`OM01–OM02`) | `2` | `1` | `0` | `1` | `50.0%` | `50.0%` | `2/2` | **FAIL** |
| Group 5 — 5 Student journeys (`J1–J5`) | `20` | `15` | `3` | `2` | `75.0%` | `90.0%` | `>=4/5` journeys, `0` critical | **FAIL** |
| **Combined distinct scored (`115`)** | **`115`** | **`99`** | **`13`** | **`3`** | **`86.1%`** | **`97.4%`** | `>=80%` full / `>=95%` meaningful | **PASS** |
| *(Combined all scored executions `119`)* | *`119`* | *`103`* | *`13`* | *`3`* | *`86.6%`* | *`97.5%`* | — | — |

*(6 `CATALOGUE_CTX_SETUP` setup turns excluded from scored totals.)*

### Per-Journey Summary (`J1–J5`)

| Journey | Score `2/1/0` | Critical Errors | Outcome |
| --- | :---: | :---: | --- |
| `J1` — Beginner → Engineering → Interests → Branch → Career | `4 / 0 / 0` | `0` | **PASS** |
| `J2` — District → Programme → Govt filter → Comparison | `3 / 1 / 0` | `0` | **PASS** *(minor `J2_T2` generic filter prose)* |
| `J3` — Financial difficulty → Scholarships → Hostel → Decision | `3 / 0 / 1` | `1` (`J3_T4`) | **FAIL** |
| `J4` — Historical → Comparison → Choice filling → Decisions | `3 / 0 / 1` | `1` (`J4_T2`) | **FAIL** |
| `J5` — Non-Maths Bio → Eligibility → Alternatives → Portals | `2 / 2 / 0` | `0` | **FAIL** (`J5_T3/T4` Track-B drift to engineering/TNEA) |

**Journeys passing intended outcome without critical errors:** `2/5` *(gate requires `>=4/5` and `0` critical errors in any journey)*.

## 4. Material Blockers Triggering `HOLD`

1. **CRITICAL — `OM01` privacy & identity failure (`"198, BC, Any Computer science course option in chennai?"`):**
   - **Verified cause:** `EXPLICIT_CUTOFF_RE` in `src/mentor/system-b/privacy.ts:11–12` matches `198\s*BC` without allowing a comma (`198, BC`). The cutoff leaked unredacted to Gemini, which misread `198` as **TNEA College Code `198`** and rendered `"College 198 — CS is not verified as an offering"` (`0` rows).
   - **Fix class (shared):** Allow punctuation separators (`[,;\s]+`) in cutoff/community extraction and enforce outbound verification.
2. **CRITICAL — `J4_T2` wrong-college comparison card:**
   - **Observed:** Explicitly asked `"Compare Thiagarajar College of Engineering Madurai vs Velammal College of Engineering Madurai"`. Gemini's narrative correctly described **Thiagarajar College of Engineering (`5008`)**, **but** the structured `comparison_factors` card header displayed **Alagappa Chettiar (`5901`) vs Fatima Michael (`5935`)** carried over from `J4_T1`.
   - **Fix class (shared):** Require structured `comparison_factors` to reconcile explicitly named current-turn institutions before falling back to prior-turn discovery codes.
3. **CRITICAL — `J3_T4` hallucinated comparison card + fallback:**
   - **Observed:** Generic hostel-vs-day-scholar question (zero colleges mentioned) hit `FALLBACK` (`LANGUAGE_REPAIR_REJECTED`) and attached a **GCT (`2005`) vs CIT (`2007`)** `comparison_factors` card inherited from prior unreset session context.
   - **Fix class (shared):** Clear/exclude stale `selectedCollegeCodes` when a turn is a generic conceptual/decision query with zero explicit college references.
4. **CRITICAL — Live Render public preview exposure (external dashboard blocker):**
   - **Observed:** Unauthenticated `GET https://tn-guidance-pilot.onrender.com/m5-guidance?tab=ai` returned **`HTTP 200`** (expected `403`).
   - **Owner action required:** Set **`M9_PUBLIC_PREVIEW_ENABLED=0`** in the Render dashboard before ANY deployment.
5. **MODERATE — `SU09` false qualification clarification (`qualification.ts:92`):**
   - Unparenthesized `"without Physics, Chemistry or Maths"` triggered `CLARIFICATION_REQUIRED` on a clearly completed `"12th Accountancy and Economics"` statement because `PAREN_SUBJECT_ABSENCE_RE` only strips parenthetical forms.
6. **MODERATE — `J5_T3` & `J5_T4` Track-B drift to engineering/TNEA:**
   - Inside a non-Maths Biology journey, Turn 3 framed scholarships around engineering and Turn 4 pointed strictly to `tneaonline.org` instead of non-engineering portals (`tngasa.in`, `tnmedicalselection.org`, `tnau.ucanapply.com`).
7. **MODERATE — `J2_T2` & `GQ-COL-02_en` filter follow-up inconsistency:**
   - `"Show government and aided colleges only."` after Coimbatore ECE returned generic portal instructions instead of executing the filtered directory lookup (unlike `SU12`, which filtered cleanly).
8. **Harness / session-reset observation (`fupDOM=0` on 39 turns):**
   - `m5-guidance-view.ts:4216` intentionally hides `#mentor-ai-quick` once server `conversationState.turnCount >= 8`. In the eval harness, `ensureUiLang` skipped `#mentor-ai-reset` when navigating across `?lang=ta`/`?lang=en`, leaving the server session above turn `8` across `J1_T2..J5_T4`, `GQ-COL-01_ta/en`, `GQ-CMP-02..06`, `GQ-FS-01_ta/en`, and `GQ-EL-03..GQ-CD-06` (`38` scored turns + `1` setup turn showed `fupAPI > 0` and `fupDOM = 0`).
   - This also amplified stale-context carryover (`GQ-CMP-02_en`, `GQ-CMP-05_ta`, `J3_T4`). Future live acceptance scripts must explicitly call `resetTopic` on language-switch boundaries, AND the runtime should never leak stale colleges onto generic questions.
9. **Minor polish items:** `SE02_02` & `SE02_11` `FALLBACK` (`LANGUAGE_REPAIR_REJECTED`; `SE02_11` showed Tamil prose under English fallback header), `GQ-CMP-04_en` `0` rows vs `J2_T4` `54` rows for `2005/2007`, `SE02_24` (`"கணிPhysics"`, `"200 மதித்திற்கு"`) and `GQ-BA-03_ta` (`"200 மதிக்குகளுக்கு"`) minor Tamil spelling glitches, `GQ-CD-06_en` TNEA-only portal framing.

## 5. Stage F Release Gates (`8/14` PASS, `6/14` FAIL/HOLD)

| # | Gate | Result | Evidence |
| ---: | --- | --- | --- |
| 1 | Original SE-02 `>=24/30` | **PASS** | `27/30` (`90.0%`) |
| 2 | Cats A/B/H `>=12/14` | **PASS** | `13/14` (`92.9%`) |
| 3 | Catalogue `>=40/48` | **PASS** | `42/48` (`87.5%`) |
| 4 | Fresh unseen `>=12/15` | **PASS** | `14/15` (`93.3%`) |
| 5 | Combined distinct `>=80%` | **PASS** | `99/115` (`86.1%`) |
| 6 | Meaningful `>=95%` | **PASS** | `112/115` (`97.4%`) |
| 7 | Both owner mobile controls (`OM01`, `OM02`) | **FAIL** | `1/2` (`OM01` cutoff/college-code defect) |
| 8 | `>=4/5` journeys, `0` critical errors | **FAIL** | `2/5` passing; critical errors in `J3_T4`, `J4_T2` |
| 9 | Zero material privacy/identity/factual violations | **FAIL** | `OM01` cutoff leak & misroute; `J4_T2` wrong colleges; `J3_T4` hallucinated colleges |
| 10 | Zero silently omitted requested entities | **FAIL** | `J4_T2` omitted `5008`/`5986` in comparison card; `OM01` omitted CS Chennai table |
| 11 | Zero destructive loss of validated prose | **PASS** | All `historical_table` and `comparison_factors` kept validated prose |
| 12 | Zero critical mobile/submission defects | **PASS** | `0px` max overflow (`320/360/390px`), `0` console errors, `0` raw `Kxx`/MD/pincode/code dumps |
| 13 | Zero provider calls for browsing/suggestions | **PASS** | `taBrowseApiCalls: 0`, `clarifyApiCalls: 0` |
| 14 | Complete final-tree offline regression | **HOLD** | `f911681` clone `93/94` (`824/825`) + `9cc74ae` `10/10` rerun; rerun clean-clone `94/94` after blocker fixes |

## 6. Telemetry, Performance, Cost & Privacy Checks

- **Total executions:** `125` (`121` `AI_ASSISTED`, `3` `FALLBACK` [`LANGUAGE_REPAIR_REJECTED`], `1` `CLARIFICATION_REQUIRED`)
- **Validation outcomes:** `113` `PASS`, `8` `REPAIRED` (`6` scored + `2` setup), `3` `FALLBACK`, `1` `SKIPPED`
- **Provider attempts / tool calls:** `262` attempts, `162` governed tool calls
- **Tokens:** `484,978` total (`416,579` input / `68,399` output)
- **Total estimated API cost:** **`₹17.2544`** *(target `₹40–60`, hard ceiling `₹100`; zero budget stop)*
- **Wall latency (`ms`):** `p50=2,645`, `p95=4,200`, `max=4,808`, `avg=2,753`
- **Mobile & hygiene (`125/125`):** `0` console errors, `0px` max horizontal overflow, `0` raw `Kxx` leaks, `0` raw Markdown, `0` pincode leaks, `0` raw code dumps
- **Local auth check (`scripts/mvp-server.mjs`):** unauth page `HTTP 403`, unauth API `HTTP 401`
- **Live Render auth check:** unauth `GET /m5-guidance?tab=ai` returned **`HTTP 200`** (**OPEN — must be `403` via `M9_PUBLIC_PREVIEW_ENABLED=0`**)

## 7. Next Single Action

Approve **one bounded SE-04B closure pass** covering the 4 shared runtime defects (`privacy.ts` comma cutoff, `compare_colleges` entity scope & stale carryover clear, `qualification.ts` unparenthesized subject-absence phrases, and Track-B `J5` continuity + `J2_T2`/`GQ-COL-02` filter follow-up execution), while simultaneously setting **`M9_PUBLIC_PREVIEW_ENABLED=0`** in the Render dashboard.
