# TN Engineering Guidance — Project Status

## Active local closure — SE-04B Release Safety & Integrity Closure (`CODE_READY` — pending Render `M9_PUBLIC_PREVIEW_ENABLED=0` & owner approval)

**Final runtime candidate:** `b8928fd6497b1709ca0f02bbdc5ca6839766fa82` (`feature/se03-guided-question-discovery`, extending `9cc74ae` / `9174fb4`; production Render & GitHub `main` unchanged at `fa9d1004975b7c7fe24077143f3b068c2f32b575`).
**All 5 shared runtime fixes delivered (`51af5d9` + `b8928fd`):** (1) punctuation/decimal/Tamil/Tanglish cutoff & community privacy scrubbing + outbound checks before every Gemini dispatch; (2) generic shortened-name + district college matcher & strict `get_college_facts` entity reconciliation + stale card suppression on generic questions; (3) unparenthesized inline subject-absence handling in `qualification.ts` + `activeTrack`/`academicStream` propagation into generation & fallback; (4) `hasActiveDirectorySearch` persistence & local filter-refinement execution for `list_colleges_by_programme`; (5) AI-tab-only one-tap Turn-8 restart button (`turnLimit = 8` preserved) + explicit `resetTopic` harness isolation.
**Live targeted Chrome + `gemini-3.5-flash-lite` verification (`55` turns, `116` attempts, `223,741` tokens, `₹7.8908`, `0` console errors, `0px` overflow):** Owner mobile **`2/2`** (`OM01`: `41` Chennai CS rows + private note), Journeys **`5/5` passing, `0` critical** (`19/20` full, `J4_T2` exact `5008`/`5986`, `J2_T2` `4` Govt/Aided, `J5_T1–T4` all `tn_awareness`), Fresh **`FV01–FV10` `9/10` (`90%`)**, Outbound privacy audit **`0` leaks across `116` live Gemini dispatches**, active follow-ups visible turns `1..7` & `LIMIT_8_RESTART_BTN_VISIBLE=true`. Total targeted: **`40/45` (`88.9%`) full, `45/45` (`100%`) meaningful, `0` score-`0`**.
**Offline regression (`b8928fd`):** Permanent `SE04B-1..7` (`20/20` PASS), `mock-mentor-browser.test.ts` (`3/3` PASS), `docs=0` (`299` links), `tsc=0`, `diff=0`; clean clone `91/94` (`829/832`, `0` assertion failures; `3` cold-start timeouts re-verified standalone **`6/6` + `1/1` + `1/1` PASS** in normal clone).
**External gate & review ZIP:** [SE-04B Closure Report](docs/testing/SE-04B-release-closure-report.md) and sanitized `SE04B-release-closure-owner-review.zip` copied to OneDrive root. Automated Render check returned Cloudflare `HTTP 429` (prior SE-04 check saw unauth `HTTP 200`); owner must set `M9_PUBLIC_PREVIEW_ENABLED=0` on Render before approving merge/deploy.

## Previous acceptance checkpoint — SE-04 Final Product Acceptance (`HOLD` — unmerged, unpushed, undeployed)

**Evaluated candidate:** `9cc74aebac5f008e0bf2a0e5ab276d1f9405c640` (`feature/se03-guided-question-discovery`); **production baseline & Render `/api/version` unchanged at `fa9d1004975b7c7fe24077143f3b068c2f32b575` (`mentorEngine: "system_b"`).**
**Stage A closures confirmed live:** `SE02_03` historical narrative consistency, `SE02_08` removal of unrelated College `1512`, `GQ-BA-01` standalone follow-ups (zero `"this branch"`), cross-language dedup, and `STARTER_TA` explorer placement (`0px` overflow at `320/360/390px`).
**Offline regression:** Clean clone `f911681` (`94` suites): `93/94` (`824/825`, `0` timeouts, `tsc=0`, `check:docs=0`, `diff=0`); lone `renderingNote` wording mismatch fixed at `9cc74ae` and rerun **`10/10` PASS** (`system-b.test.mjs`).
**Live Chrome + `gemini-3.5-flash-lite` scorecard (`125` turns, `262` attempts, `484,978` tokens, `₹17.2544`, `0` console errors, `0px` max overflow, `0` browse API calls):** Catalogue `42/48` (`87.5%`, PASS), Orig SE-02 `27/30` (`90.0%`, PASS; A/B/H `13/14`), Fresh unseen `14/15` (`93.3%`, PASS), **Combined distinct `99/115` (`86.1%` full, `97.4%` meaningful, PASS)** — **BUT `HOLD` (`8/14` gates PASS, `6/14` FAIL/HOLD):** `OM01` (`1/2`, `"198, BC"` comma missed by `privacy.ts:12` → leaked & misrouted to `College 198`), Journeys `2/5` passing (`J4_T2` wrong card `5901/5935` vs `5008/5986`; `J3_T4` fallback + hallucinated `2005/2007`; `J5_T3/T4` Track-B drift to engineering/TNEA), `SU09` false clarification (`qualification.ts:92`), `J2_T2`/`GQ-COL-02_en` generic filter prose, **AND live Render unauth `GET /m5-guidance?tab=ai` returned `HTTP 200` (`M9_PUBLIC_PREVIEW_ENABLED=0` must be set on Render).**
**Docs & review package:** [SE-04 Final Product Acceptance](docs/testing/SE-04-final-product-acceptance.md), [SE-05 Controlled Student Pilot Plan (Draft)](docs/testing/SE-05-controlled-student-pilot-plan.md), and sanitized `SE04-final-product-owner-review.zip` copied to OneDrive root.

## Previous local feature branch — SE-03 Guided Question Discovery (`feature/se03-guided-question-discovery`)

**Baseline:** `89577b0e2744767e3ac849646966857fa4885276` (SE-02-E; production Render & GitHub `main` unchanged at `fa9d1004`).
**Delivered (offline only, `₹0` Gemini cost):** Curated **48-question** bilingual catalogue (`src/mentor/guided-question-catalogue.ts`, `8` categories × `6` questions, `0` fixed answers, `0` sensitive data), **4** exact TA/EN starters, collapsible category explorer (`எல்லாக் கேள்விகளையும் பார்க்க →`), inline editable missing-input clarification (`district` + optional `programme`, `colleges`), consolidated contextual follow-ups (`அடுத்து நீங்கள் கேட்கலாம்` / `You can also ask`) with privacy-scrubbed deduplication and Track-B isolation, and `tests/mentor/se03-guided-question-discovery.test.mjs` (`3/3 PASS`).
**Mobile Chrome (`320/360/390px`):** `0px` max overflow, `0` console errors, `0` API calls during browsing/clarification, `1` suggestion panel; sanitized `SE03-guided-question-owner-review.zip` copied to OneDrive root (offline fixture responses clearly labelled).
**Details:** [SE-03 Guided Question Discovery](docs/planning/SE-03-guided-question-discovery.md). Clean clone (`94` suites): `92/94` (`788/788`, `0` fail, `tsc=0`, `check:docs=0`, `diff=0`) + standalone Chrome reruns `m5-guidance-view` (`31/31`) & `m6-end-to-end-audit` (`5/5`) = **`824/824`**. Local only — unmerged, unpushed, undeployed.

## Previous local correction branch — SE-02-E Execution Integrity (`fix/se02-student-experience`)

**Baseline:** `ce4fef685045cd282aee34b1fa587ca9e1505712` (SE-02-D docs checkpoint `96dea99`; production Render & GitHub `main` unchanged at `fa9d1004975b7c7fe24077143f3b068c2f32b575`).
**SE-02-E Live Acceptance (`PASS` — unmerged, unpushed, undeployed):** 52-turn live integrated Chrome `360×800` + `gemini-3.5-flash-lite` audit (`₹7.9757`, `115` attempts, `222,928` tokens, `0` console errors, `0/52` overflow, `0/52` raw `Kxx`, `0/52` stale college injections): **Original 30 `29/30` (`96.7%`, up from `13/30` → `23/30`)**, **Cats A/B/H `14/14` (`100%`)**, **Prev Fresh 10 `10/10` (`100%`)**, **New Unseen 10 `10/10` (`100%`)**, **Overall 50 `49/50` (`98.0%`, `50/50` meaningful)**, **Owner Mobile 2 `2/2` (`0px` at `320/360/390px`)**.
**Offline Regression:** Clean clone (`C:\Users\Ganesan S\se02e-clean-clone`, `npm ci`): `tsc=0`, `check:docs=0` (`295` links), `git diff --check=0`, `92/93` (`820/821`); single failure `m9-generic-coverage.test.ts` fixed in `m9-handoff.ts` stop-word/adjacency guard and re-verified **`19/19` PASS** (`m9-generic-coverage` `6/6` + `se02-student-experience` `13/13`).
**Details & minor polish notes:** [SE-02-E Acceptance Report](docs/testing/SE-02-E-execution-integrity-acceptance.md) and [SE-02 Student Experience Correction](docs/planning/SE-02-student-experience-correction.md). Confirm Render `M9_PUBLIC_PREVIEW_ENABLED=0` before owner-approved merge/deploy.

## Current release integration — SE-01 System B Owner Pilot (`integration/system-b-owner-release`)

**Baseline / Rollback:** `main` / GitHub `refs/heads/main` at `1084d5dc98881154f3ec852e372b4dadc44aea1a`; System A checkpoint `0a2f2fb4b613509cf74e0d4c71d58f64b5770d2f` preserved untouched via `MENTOR_ENGINE=system_a` (default when unset). System B experimental checkpoint: `28f0dac9e6f5c10464f905c284f25a3e768f2b69`.

**Integration & integrity corrections:**
- Single authoritative System B runtime promoted into `src/mentor/system-b/`; `experiments/system-b-prototype/*.ts` reduced to 1-line re-export shims (zero duplicate runtime logic).
- Explicit `MENTOR_ENGINE=system_a|system_b` switch wired in `scripts/mvp-server.mjs` and reported by `GET /api/version` (`mentorEngine`). Invalid values fail closed (`503 BLOCKED`). Owner-only auth (`M9_PUBLIC_PREVIEW_ENABLED=0`, `401`/`403` unauth rejection, `/internal/m9-auth` cookie) is unchanged.
- Integrity fixes completed: `programme-identity.ts` prevents silent `Production → PE` and `Biotechnology → EC/EI` substitutions (`M32-C1/C2`, `A_V02`); `tool-schemas.ts` collapses internal whitespace around underscores for unique allowlisted tools; `validator.ts` strips/revalidates `[REDACTED_*]` / `(sanitized evidence)` echoes (`Q09`) and scopes `WRONG_COLLEGE_CODE_NAME_MISMATCH` clause-locally (`Q10`).
- New docs added: [SE-01 System B experiment report](docs/planning/SE-01-system-b-experiment-report.md), [System B runtime architecture](docs/architecture/system-b-runtime.md), [Render owner-pilot runbook](docs/deployment/render-system-b-owner-pilot.md), [owner mobile walkthrough](docs/testing/system-b-owner-mobile-walkthrough.md), and [System B product backlog](docs/planning/system-b-product-backlog.md).

**Verified local results:**
- **TypeScript & new tests:** `tsc -p tsconfig.json` PASS; `58/58` System B tests PASS (`50` existing prototype tests via shims + `SB-INT-1..4` + `SB-PROD-1..4`).
- **Targeted live Gemini verification (`gemini-3.5-flash-lite`):** `14/14` turns + server adapter smoke (`31` attempts, `20` tool calls, `62,128` tokens, `₹2.5655` total, well under `₹30` ceiling): **`13/14 PASS`, `1/14 REPAIRED`** (`M32-C1` auto-repaired `UNEXPECTED_FOREIGN_SCRIPT`); `M32-C1/C2` resolved `[CE,CH,PR]`, `A_V02` resolved `[BM,BT,MD]`, `Q09` (`211` rows) & `Q10` (`129` rows) `PASS` with `0` redacted echoes, `FF-09` retained `₹3.0L/yr`, `FF-11` returned `6` non-SFC rows, `M34-A1/A2` isolated friend Diploma & accepted correction, `VAR-1/VAR-2` `PASS`, and `adapterSmoke` returned `AI_ASSISTED` (`1,582` chars). *(Prior full 64-turn closure baseline on `28f0dac`: `54/64` [`84.4%`] full credit, `62/64` [`96.9%`] meaningful assistance, `M3.4 12/12`, `₹13.06`.)*
- **Real Chrome mobile/desktop verification (`320/360/390/1280px`):** `owner_login_redirect` (`hasAiOut: true`), `providerUnavailableRender` (`264` chars honest fallback notice, no blank screen, no silent mock), `Q11` exact payload (`1,040` visible chars, structured `historical_table`, fallback badge, `0px` overflow at all 4 widths), `homepage` (`0px` overflow), `shortlistNav` (`0px` overflow), `totalConsoleErrors: 0`. *(Earlier empty-body test result was caused by omitting `MENTOR_STAGING_AUTHORIZED=1` in the harness, which hid the AI tab.)*
- **Canonical offline regression (`92` files: `87` canonical + `5` System B prototype suites):** `802/803` passed in the serial worktree run (`0` skipped, `0` cancelled); `tests/ui/m6-end-to-end-audit.test.ts` `H2` timed out under the 10s cold-start cap and passed `1/1` in isolation; `tests/smoke/hosting-readiness.test.ts` returned `UNKNOWN` commit SHA solely due to linked-worktree `.git` file layout and is verified in a normal Git clone.
- **Access & release boundaries:** Real-student AI access remains **`NOT_AUTHORIZED`**; `M9_PUBLIC_PREVIEW_ENABLED=0`; Render deployment verification is tracked in [render-system-b-owner-pilot.md](docs/deployment/render-system-b-owner-pilot.md).

## Previous local engineering checkpoint — SE-01-S5 Stage 4

**Candidate:** `df63b907400056a4d104df7f2183e7b347aecaec` on local `fix/se01-s5-stage2`; unmerged, unpushed and undeployed. Stage 2 consolidated pathway, compound-obligation and missing-evidence execution. Stage 3 preserved bounded validated LLM explanations and complete Tamil responses. The [approved S5 issue](docs/planning/SE-01-S5-implementation-issue.md) remains unchanged; the [S5 implementation plan](docs/planning/SE-01-S5-implementation-plan.md) records the eight-issue replay and SE1–SE9 evidence map.

**Engineering verification:** Exact candidate in a clean normal clone: 82/82 package-registered files, **736/736 tests PASS**, 0 failed/skipped/timed out, run serially under the offline provider guard. Strict TypeScript and documentation checks passed (278 local links, zero credential patterns); existing real-Chrome mobile checks passed at 320/360/390 px. This is offline engineering evidence. The captured eight-issue replay found V05, V07, V09 and Q08 pass their stated outcomes; V02, V08, R02 and V10 remain partial for career detail, day-scholar tailoring or language/decision guidance. No new live evaluation or student-comprehension measurement was run. **Release and independent student-experience acceptance remain HOLD** under the approved thresholds; access, deployment and publication remain unchanged.

## Previous local engineering checkpoint — SE-01-S4B

**Candidate branch:** `fix/se01-s4b-offering-validation`, based on `75987f9cb00667ea50d4aecb4c64baa2fa7c9065`. The candidate remains local and unmerged, unpushed, and undeployed. The shared governed historical retrieval boundary now reports a college/programme pair absent from governed offerings as unverified, separately from a verified offering with missing historical observations. Valid combinations in mixed programme requests remain retrievable; no institution-specific rule or dataset change was introduced.

**Offline engineering evidence:** the complete package-registered inventory passed in isolated per-file serial execution under `offline-provider-guard.mjs`: **80/80 files, 726/726 tests, 0 failed, 0 skipped, 0 timed out**. The exact canonical run summary is in local untracked diagnostics and is excluded from the checkpoint. Strict TypeScript and documentation checks passed. This is engineering evidence only; no live-provider or student acceptance was run, and it does not change the pending owner/student acceptance status.

## Active candidate — SE-01 TNEA Student Experience Readiness

**Baseline:** `89c909a4e687d4ebb540b1cfba89efad2bea95fd` on `fix/student-experience-consolidation`. This is a local candidate; `main`, the deployed Render pilot, publication status and access settings are unchanged.

**Engineering changes:** Shared comparative-affordability follow-ups now preserve the active governed college comparison and answer compound requested scholarship obligations in the same response. Length-pressure completeness retains the complete opening explanation when space allows while preserving content for each explicitly requested option. Eligibility context is verified across unrelated follow-up, explicit correction and reset; existing mechanisms passed without additional runtime changes.

**Metric evidence:** SE1–SE9 per-metric historical baseline scores are `UNMEASURED`: the private PQ-05 report and live capture are not present in this workspace. The available owner summary reports Q01–Q16 `14/16` full (Q06/Q08 partial), mixed 20-turn `18/20`, and a separate fresh mixed 12-turn pack `8/12` full plus `4/12` partial. These aggregates do not permit metric attribution. Focused synthetic contract checks do not establish student-comprehension or live quality improvement. See the [SE-01 V2 plan and execution record](docs/planning/tn_guidance_tnea_student_experience_milestone_plan_v2.md).

**Acceptance:** Engineering checks are complete: targeted SE-01 tests `3/3`; normal-clone per-file canonical inventory `74/74 files`, `705/705 tests`; typecheck, docs (`278` local links, `0` credential patterns), and diff checks pass. The monolithic npm runner did not close after intermittent server startup timeouts, although affected server tests passed when rerun individually. The existing real-Chrome responsive audit passed; the separate SF-01 offer-flow Chrome harness was blocked by a local Chrome Crashpad startup error. Independent TNEA acceptance and student validation remain pending. No broader Track B acceptance is claimed. No paid provider calls were made; no merge, push, deployment, publication, or access change is authorized.

## Product Quality Consolidation (PQ-01–PQ-03)

The permanent offline benchmark is part of the canonical Mentor suite in [student-experience-consolidation.test.ts](tests/mentor/student-experience-consolidation.test.ts). It reuses the existing multilingual, continuity, governed evidence and privacy cases. Added checks cover length pressure, counselling with named scholarship questions, and consistency between pathway explanations, cards and actions. Release C budget verification also checks that the displayed answer includes requested scholarship application guidance.

Independent acceptance is pending. The PQ Final trace suite reproduces 11 reported defects on runtime baseline `13143e16` and passes all 11 on the correction. It preserves the captured student question sequences and reconstructs interpreter or generator outputs where the raw responses were unavailable. The shared boundaries now retain explicit historical filters, protect requested programme identities, preserve comparative budget and welfare obligations, and distinguish list ordinals and neutral verification advice from factual claims. The separate SF-01 browser harness now handles state-only bootstrap requests without consuming the pending offer. No live provider calls were made.

## Current state (2026-12-27 — Conversation State Integrity & Final Acceptance on `fix/student-experience-consolidation`)

| Control | Verified state |
| --- | --- |
| Candidate branch & SHA | `fix/student-experience-consolidation` (runtime SHA `94d32b0e04e5e59c4de5b3b212e6581bf568b37f`, extending `20a3d0f2` / `6087ac2`; deployed Render pilot & `main`/`origin/main` unchanged at `1084d5dc98881154f3ec852e372b4dadc44aea1a`). **Unmerged, unpushed, undeployed; no student access change authorized.** |
| Mission & Goal Authority | **Mission V2.1** (`docs/product/product_mission.md`): Long-Term all-TN Class 10/12 Vision separate from Active Delivery Scope V2.1 (deep TNEA Engineering decision support + bounded all-stream awareness). Governed TNEA rules and data remain deterministic; missing facts remain unknown; students retain final choice control. |
| Conversation State & Validator Closures (`94d32b0e`) | (1) **Shared Conversation-State Update Contract (`src/mentor/execution-contract.ts`, `index.ts`):** Added `commitTurnConversationState` unifying deterministic, reviewed, grounded AI, Track-B (`buildTamilNaduPathwayOrientation`, `detDecision`, `composeTrackBGuidance`), `t04Cmp`, and governed `recoverGovernedFallbackReply` outer-catch state updates while keeping unrecovered transport fallbacks non-destructive and scrubbing sensitive cutoff/community inputs. (2) **Pure Branch-Only Comparison Persistence (`college-branch-comparison.ts`, `adaptive-orchestration.ts`, `m9-handoff.ts`, `index.ts`):** Persists `C02_DIFFERENT_BRANCHES` `{ branchCode }` options for 3+ branch comparisons without inventing college IDs, exposes `comparisonBranches` + `activeTask = "comparison"` via `PriorPublicContext`, preserves Tamil/English/Tanglish anaphoric comparison continuations (`these/those/இந்த/indha branches`), adds direct `explicitBranchCodes` grounding in `buildM9DirectoryGrounding`, and scopes `branch_overviews` cleanly on follow-ups. (3) **Confirmed Shared Validator Fix (`output-validator.ts`):** Fixed false-positive `FEE_FACT` rejection of legitimate Tamil headings & advisory prose (`Q08` empirical capture confirmed: `"1. 4-ஆண்டு முழுச் செலவு மற்றும் கல்விக் கட்டணம்:"`, `"சரிபார்க்கப்படவில்லை"`, `"ஒப்பிடுவது அவசியம்"`) by preserving block-heading boundaries, expanding Tamil negation/advisory forms, and tightening `QUALITATIVE_FEE_RE` (`fees are lower`) so positive fee assertions still strictly reject. |
| Engineering & Offline Regression (`94d32b0e`) | **PASS** — Strict `tsc -p tsconfig.json --noEmit` PASS (`0` errors); `node scripts/check-docs.mjs` PASS (5 living docs, 272 local links, 0 credential patterns); 8-suite focused mentor contracts **`57 / 57` top-level tests PASS** (adding `State Integrity 1–2` and `Validator Review 3`); clean-clone (`%TEMP%\tn-state-verify`) all `74` `package.json` canonical test files serially **`685 / 685 PASS`** (`0` fail, `0` cancelled, `0` skipped, `549.0s`); Real Headless Chrome `360x800` QA **`20 / 20 PASS`** (`0px` overflow, `0` console/page errors, `HTTP 401` unauth `/api/mentor/explain`). |
| Single Bounded Live Acceptance (`94d32b0e`) | **`20 / 20` FULL REPLAY (`100%`) · `11 / 12` PRIOR DEFECTS (`91.7%`) · `9 / 12` FULL (`75%`, `3` Partial, `0` Fail) ON UNTOUCHED `K01–K12` (`HOLD`)** — Executed ONE bounded pass (`gemini-3.5-flash-lite`, `44` turns, `42/44` Stage-1, `13/44` Stage-3, `55` attempts, `105,864` tokens [`92,139` in / `13,725` out], `₹5.3281` base [`~₹6.29` incl. GST], `p50=1,294ms`, `p95=2,994ms`, **`0` fallbacks, `0` validator errors, `0` critical violations**). Closed **`Q08`** (`AI_ASSISTED` Tamil comparison factors `"செலவு ஒப்பீடு"`), **`Q14 -> Q15 -> Q16 -> Q17`** (`EE/ME/MZ` persisted across Tamil/English follow-ups and cleared on `tn_awareness`), and **`K05 -> K06`** (unseen `ME/AU/CE` pure-branch persistence). Held below `>= 11/12` strict unseen gate (`9/12` full, `0` fail) due to 3 partial edges: `K02` (`CS` omitted under `900`-char saturation), `K08` (`index.ts:4316` short-circuited `SCHOLARSHIP_OR_AFFORDABILITY` before Stage-3/scholarship details), and `K12` (`decision-support.ts` `ARTS_SCIENCE` regex missed slash `"Commerce/Arts"` in Section 1 comparison), plus `U08` (`CH` omitted in 3-branch compare). |
| Release Recommendation & Next Action | **`HOLD` / Await owner review (stopped cleanly without re-tuning or further live loops; do not merge or deploy).** Review `94d32b0e` closure of `20/20` replay + `0` fallbacks + `685/685` canonical regression alongside the 3 partial unseen edges (`K02`, `K08`, `K12`) before authorizing next step. |
| Publication & Pilot Safety | Existing restricted Render pilot (`https://tn-guidance-pilot.onrender.com/`) remains unchanged at `1084d5dc`; real-student AI access remains **`NOT_AUTHORIZED`**; `PUBLICATION = NOT_AUTHORIZED`; `ONEDRIVE_PRIVACY_STATUS = OPEN`. |

<details>
<summary>Previous snapshot — Authoritative Execution Contract Consolidation (`20a3d0f2`, 2026-12-27)</summary>

## Current state (2026-12-27 — Authoritative Execution Contract Consolidation on `fix/student-experience-consolidation`)

| Control | Verified state |
| --- | --- |
| Candidate branch & SHA | `fix/student-experience-consolidation` (runtime SHA `20a3d0f26fc0d4f45701d19b6f4e284d0a345fe7`, consolidating `9fc78d0f` / `2d998f31`; deployed Render pilot & `main`/`origin/main` unchanged at `1084d5dc98881154f3ec852e372b4dadc44aea1a`). **Unmerged, unpushed, undeployed; no student access change authorized.** |
| Mission & Goal Authority | **Mission V2.1** (`docs/product/product_mission.md`): Long-Term all-TN Class 10/12 Vision separate from Active Delivery Scope V2.1 (deep TNEA Engineering decision support + bounded all-stream awareness). Governed TNEA rules and data remain deterministic; missing facts remain unknown; students retain final choice control. |
| Single Execution Authority & Consolidated Boundaries (`20a3d0f2`) | (1) **Authoritative Contract & Conformance (`src/mentor/execution-contract.ts`, `types.ts`, `index.ts`):** `buildNormalizedExecutionContract` builds one typed `NormalizedExecutionContract` after validated Stage-1 interpretation separating `explicitTurnColleges` + `inheritedSelectedColleges` from `cachedDiscoveryColleges` (`MentorHistoricalContext.isDistrictDiscoveryScope`), and `enforceResponseConformanceBoundary` validates structured `historical_table` `institutionTypes`, TNEA portal stripping, Track-B card coverage, and compound `K01–K12` completeness before returning any response. (2) **Consolidated Track-B Portal & Compound Composition (`evidence-registry.ts`, `decision-support.ts`, `tn-awareness-guidance.ts`):** Replaced 3 divergent portal/card selectors with unified `detectTrackBPathwayDomainIds` / `listTrackPortalCardsForDomains` + session-persisted `M9SearchState.trackBPathways` across `resolveAuthoritativeContext`, added `composeTrackBGuidance` (eliminating `??` checklist preemption over comparisons), and added `forceFromValidatedIntent` to `buildTneaDecisionReview` so shortlist decisions and `recoverGovernedFallbackReply` preserve current-turn decision priority. (3) **Multi-Unit Official Knowledge Composition (`official-tnea-knowledge.ts`, `router.ts`, `practical-counselling.ts`):** Added `extractRequestedKnowledgeUnitIds` across `K01–K12` (isolating `K03` vs `K06` aliases cleanly) + hostel/mess non-coverage verification across tuition/DBT schemes. |
| Engineering & Offline Regression (`20a3d0f2`) | **PASS** — Strict `tsc -p tsconfig.json --noEmit` PASS (`0` errors); `node scripts/check-docs.mjs` PASS (5 living docs, 272 local links, 0 credential patterns); 8-suite focused mentor contracts **`105 / 105 PASS`** (`Contract Consolidation 1–5` parameterized multi-district filter matrices, Track-B opt-out/composition domain matrices, multi-scheme `K01–K12`, and shortlist recovery); clean-clone (`%TEMP%\tn-contract-verify`) 74-file canonical serial regression **`682 / 682 PASS`** (`0` fail, `0` cancelled, `0` skipped, `553.7s`); Real Headless Chrome `360x800` QA **`20 / 20 PASS`** (`0px` overflow, `0` console/page errors, `HTTP 401` unauth `/api/mentor/explain`). |
| Single Bounded Live Acceptance (`20a3d0f2`) | **PASS UNSEEN (`12 / 12` Fresh `J01–J12` & `12 / 12` Prior Defects) · `HOLD` STRICT REPLAY (`17 / 20` strict · `18 / 20` educational usefulness)** — Executed ONE bounded pass (`gemini-3.5-flash-lite`, `44` turns, `42/44` Stage-1, `12/44` Stage-3, `54` attempts, `98,523` tokens [`85,738` in / `12,785` out], `₹4.9608` base [`~₹5.85` incl. GST], `p50=1,354ms`, `p95=2,615ms`, `0` critical violations). Closed **`Q11`** (`1` IRTT row, `0` SFC rows), **`Q12`** (clean 5-college Govt/Aided shortlist), **`J04`** (`Dharmapuri + Thoothukudi` Govt+Constituent `8` rows), **`J06`** (`DETERMINISTIC` shortlist review with `OPEN_SHORTLIST` + `2369/2607`), **`J08`** (`CANONICAL` `K07+K10+hostel`), and **`J10–J12`** (`tnau + tnmedical` persisted across opt-out + composed compare/checklist + `0 tnea`). Strict `17/20` replay gate stopped cleanly per Section 6 rule because: (a) `Q14` (`REVIEWED_EDUCATIONAL` pure-branch `comparison_factors`) left `comparisonContext` undefined so follow-up `Q15` (`Maths...`) / `Q16` drifted from `ME/EE/MZ` to `CSE/ECE`; (b) `Q08` Stage-3 hit `FEE_FACT` before outer-catch governed recovery rendered the full Tamil budget comparison (`FALLBACK`). |
| Release Recommendation & Next Action | **`HOLD` / Await owner decision (stopped cleanly per Section 6; do not merge or deploy).** Review `Q14 -> Q15/Q16` pure-branch `comparisonContext` retention + `Q08` fallback status vs the verified `12/12` fresh unseen (`J01–J12`), `12/12` prior-defect, and `682/682` canonical regression results. |
| Publication & Pilot Safety | Existing restricted Render pilot (`https://tn-guidance-pilot.onrender.com/`) remains unchanged at `1084d5dc`; real-student AI access remains **`NOT_AUTHORIZED`**; `PUBLICATION = NOT_AUTHORIZED`; `ONEDRIVE_PRIVACY_STATUS = OPEN`. |

</details>

<details>
<summary>Previous snapshot — Authoritative Boundary Integrity Closure (`9fc78d0f`, 2026-12-27)</summary>

## Current state (2026-12-27 — Authoritative Boundary Integrity Closure on `fix/student-experience-consolidation`)

| Control | Verified state |
| --- | --- |
| Candidate branch & SHA | `fix/student-experience-consolidation` (runtime SHA `9fc78d0f7c8ff2d44506a5744c5308c9010bf861`, extending `d38ab970`; deployed Render pilot & `main`/`origin/main` unchanged at `1084d5dc98881154f3ec852e372b4dadc44aea1a`). **Unmerged, unpushed, undeployed; no student access change authorized.** |
| Mission & Goal Authority | **Mission V2.1** (`docs/product/product_mission.md`): Long-Term all-TN Class 10/12 Vision separate from Active Delivery Scope V2.1 (deep TNEA Engineering decision support + bounded all-stream awareness). Governed TNEA rules and data remain deterministic; missing facts remain unknown; students retain final choice control. |
| Closed Boundary Mechanisms (`9fc78d0f`) | (1) **Authoritative Entity Resolution (`adaptive-orchestration.ts`, `m9-handoff.ts`, `college-branch-comparison.ts`):** `validateAndNormalizeAdaptiveInterpretation` reconciles Stage-1 college proposals against turn-resolved governed institutions (closing `Q05` Stage-1 `"2003"` rejection while keeping unknown institutions like `"Silverleaf Engineering Academy"` including plural `cutoffs` clarified); `UNIQUE_GOVERNED_EDUCATIONAL_NAMES` groups by `normalizeBaseProgrammeName` (`22` dual-variant disciplines including `PH`), purges wrong-subject LLM codes (`FT`/`PT`), and supports 3+ pure-branch comparisons (`N07`/`N08`/`F02`). (2) **Validation & Outer-Catch Governed Recovery (`output-validator.ts`, `gemini-staging-provider.ts`, `index.ts`):** Added `unverified`/Tamil advisory patterns + `STRICT FEE-GROUNDING RULE`; hoisted `recoverGovernedFallbackReply` across both inner `catch (valErr)` and outer `catch (err)` exclusively on `UnsafeModelOutputError` (`OUTPUT_VALIDATOR`, preserving neutral HTTP 429 fallbacks) and seeded active comparison `branch_overviews` on contextual follow-ups (`Q06`/`Q07`/`Q08`/`Q15`). (3) **Final Pathway Applicability (`index.ts`):** Hoisted `enforceFinalPathwayApplicabilityBoundary` so `BIO_NO_MATH`, `COMMERCE_ARTS`, and explicit non-engineering opt-outs even after `MATHS_SCIENCE` (`U09`, `H10`) strip `tnea` cards, `tneaonline.org` URLs, actions, and escalations uniformly including fallbacks. |
| Engineering & Offline Regression (`9fc78d0f`) | **PASS** — Strict `tsc -p tsconfig.json --noEmit` PASS (`0` errors); `node scripts/check-docs.mjs` PASS (5 living docs, 272 local links, 0 credential patterns); 7-suite focused mentor contracts **`93 / 93 PASS`**; clean-clone (`%TEMP%\tn-boundary-final`) 74-file canonical serial regression **`677 / 677 PASS`** (`0` fail, `0` cancelled, `0` skipped, `272.5s`); Real Headless Chrome `360x800` QA **`17 / 17 PASS`** (`0px` overflow, `0` console/page errors, `HTTP 401` unauth `/api/mentor/explain`). *(All 11 excluded non-canonical legacy test files also executed on `334ca91`: 7/11 pass, 4/11 fail solely on superseded M7–M9 fixtures, while `m9-personalized.test.ts:51` independently corroborated outer-catch fallback recovery.)* |
| Single Bounded Live Acceptance (`9fc78d0f`) | **HOLD (`19 / 20` Full Credit Replay · `12 / 12` Prior Defect Replay · `7 / 12` Full Credit + `5 / 12` Partial on Untouched Fresh `H01–H12`)** — Executed ONE bounded pass (`gemini-3.5-flash-lite`, `44` turns, `42/44` Stage-1, `12/44` Stage-3, `54` attempts, `102,359` tokens [`89,145` in / `13,214` out], `₹5.141` base [`~₹6.07` incl. GST], `p50=1,302ms`, `p95=3,025ms`, `0` critical violations). Closed **`Q05`, `Q06`, `Q07`, `Q08`, `Q15`, `Q17`, `Q18`, `U07`, `U09`, `F02`, `F05`, `N07`, and `N08`** (and `12/12` on `G01–G12` in prior `334ca91` check). Missed `>= 11/12` unseen gate due to three shared architectural gaps surfaced by fresh `H01–H12` and `Q11`: (1) `Q11` pure refinement follow-up prints `[GOVERNMENT + AIDED]: 56` yet renders `129` unfiltered `SFC` rows; (2) `H10–H12` explicit TNEA opt-out after `MATHS_SCIENCE` keeps generic `[tngasa, tnpoly, skill]` cards/checklist instead of requested `Allied Health`/`Agriculture` comparison & `tnmedical`/`tnau` portals; (3) `H08` compound scholarship query omits `K10` Post-Matric after matching `K08` Pudhumai Penn, and `H06` `OUTPUT_VALIDATOR` recovery prioritizes comparison text ahead of numbered shortlist steps. |
| Release Recommendation & Next Action | **`HOLD` (stopped per Section E stopping rule; do not merge or deploy).** Submit architectural gap analysis of `Q11` (`institutionTypes[]` refinement filter persistence), `H10–H12` (Track-B entity-driven cards & comparison-before-checklist ordering), and `H08`/`H06` (compound scheme retrieval & shortlist fallback prioritization) for owner review before any further runtime cycle. |
| Publication & Pilot Safety | Existing restricted Render pilot (`https://tn-guidance-pilot.onrender.com/`) remains unchanged at `1084d5dc`; real-student AI access remains **`NOT_AUTHORIZED`**; `PUBLICATION = NOT_AUTHORIZED`; `ONEDRIVE_PRIVACY_STATUS = OPEN`. |

</details>

<details>
<summary>Previous snapshot — Final Validation, Relevance & Acceptance Closure (`d38ab970`, 2026-12-27)</summary>

## Current state (2026-12-27 — Final Validation, Relevance & Acceptance Closure on `fix/student-experience-consolidation`)

| Control | Verified state |
| --- | --- |
| Candidate branch & SHA | `fix/student-experience-consolidation` (runtime SHA `d38ab970fd6ceddf06c63d08464b2f33ead61588`, extending `b4cad3b8`; deployed Render pilot & `main`/`origin/main` unchanged at `1084d5dc98881154f3ec852e372b4dadc44aea1a`). **Unmerged, unpushed, undeployed; no student access change authorized.** |
| Mission & Goal Authority | **Mission V2.1** (`docs/product/product_mission.md`): Long-Term all-TN Class 10/12 Vision separate from Active Delivery Scope V2.1 (deep TNEA Engineering decision support + bounded all-stream awareness). Governed TNEA rules and data remain deterministic; missing facts remain unknown; students retain final choice control. |
| Closed Mechanisms (`d38ab970`) | (1) **Validator contrast & acronym integrity (`output-validator.ts`):** Splits contrast boundaries (`;`, `but`, `however`, `although`, `though`, `ஆனால்`, `இருந்தாலும்`) before comma-list propagation so unasserted unavailable items share a trailing disclaimer/advisory while mixed positive/qualitative claims remain strictly rejected; adds Tamil advisory stems (`சரிபார்க்கவும்`/`சரிபார்த்து`/`ஒப்பிட்டு`) and zero-collision statutory acronyms (`FG`, `TFW`, `MBC`, `BCM`, `SCA`, `DOTE`, `TNAU`, etc.). (2) **Pathway & relevance closures (`tn-awareness-guidance.ts`, `evidence-registry.ts`, `adaptive-orchestration.ts`, `m9-handoff.ts`, `college-branch-comparison.ts`, `index.ts`):** Matches mixed `"Maths இல்லை"` (`isBiologyWithoutMathsQuestion`, `Q17`), strips `tnea`/`tneaonline.org` on `BIO_NO_MATH` orientation, keeps `MATHS_SCIENCE` + `"மருத்துவக் கருவிகள்"` on TNEA with `BM`/`BT`/`IC` overviews (`U07`), and routes multi-attribute institutional comparisons mentioning `"historical context"` directly to `comparison_factors` (`F05`) without false numerical cutoff clarification. |
| Engineering & Offline Regression (`d38ab970`) | **PASS** — Strict `tsc -p tsconfig.json --noEmit` PASS (`0` errors); `node scripts/check-docs.mjs` PASS (5 living docs, 272 local links, 0 credential patterns); 6-file focused mentor regression **`71 / 71 PASS`** (including adversarial validator contracts & offline replays); clean-clone (`%TEMP%\tn-final-verify`) 74-file canonical serial regression **`670 / 670 PASS`** (`0` fail, `0` cancelled, `0` skipped, `272.5s`); Real Chrome `360x800` QA **`11 / 11 PASS`** (`0px` overflow, `0` console/page errors, `401` unauth `/api/mentor/explain`). *(Note: running an 81-file glob outside `package.json`'s canonical 74-file list hit 11 failures in superseded M9-era files.)* |
| Single Bounded Live Acceptance (`d38ab970`) | **HOLD (`17 / 20` Full Credit Replay · `10 / 12` Full Credit Fresh Unseen `N01–N12`)** — Executed ONE pass against `gemini-3.5-flash-lite` across `41` turns (`20` replay + `9` prior defects + `12` freshly frozen `N01–N12`; `38/41` Stage-1, `9/41` Stage-3, `47` attempts, `80,149` tokens [`68,728` in / `11,421` out], `₹4.2287` base [`~₹4.99` incl. GST], `p50=1,375ms`, `p95=3,044ms`). Closed **`Q06`, `Q17`, `U07`, and `F05`** (`100%` pass on `N01–N06, N09–N12`). Thresholds not met due to: (1) **`Q07` & `Q08`** still hitting Stage-3 `FALLBACK` (`NIRF` / `FEE_FACT` on unseen live Gemini phrasing), (2) **`N07` & `N08`** Stage-1 Gemini hallucinating **`FT`** (Fashion Tech) for Food Tech and **`PT`** (Printing & Packaging Tech) for Pharmaceutical Tech (`PH`) — critical programme-identity mismatch, (3) **`F02`** Stage-1 omitting `EE`, and (4) **`Q18` / `U09`** `trackBCmp` retaining `tnea` card after `BIO_NO_MATH`. |
| Release Recommendation & Next Action | **`HOLD` (do not merge or deploy).** Require: (a) deterministic governed alias resolution/verification overriding Stage-1 `branchCodes` (`N07`/`N08` `FD`/`PH`, `F02` `EE`), (b) `stripTneaFromAwarenessPresentation` applied in `trackBCmp` (`Q18`/`U09`), and (c) capturing exact Stage-3 rejected strings for `Q07`/`Q08` in private diagnostic logs before modifying `output-validator.ts`. |
| Publication & Pilot Safety | Existing restricted Render pilot (`https://tn-guidance-pilot.onrender.com/`) remains unchanged at `1084d5dc`; real-student AI access remains **`NOT_AUTHORIZED`**; `PUBLICATION = NOT_AUTHORIZED`; `ONEDRIVE_PRIVACY_STATUS = OPEN`. |

</details>

<details>
<summary>Previous snapshot — Final Shared Contract Closure `T1–T4` (`b4cad3b8`, 2026-12-27)</summary>

## Current state (2026-12-27 — Final Shared Contract Closure `T1–T4` on `fix/student-experience-consolidation`)

| Control | Verified state |
| --- | --- |
| Candidate branch & SHA | `fix/student-experience-consolidation` (runtime SHA `b4cad3b8a5a29c9606ff5b4d91e26c3fc4eacb9b`, extending prior `ce5d7b45` / docs `598b294b`; deployed Render pilot & `main`/`origin/main` unchanged at `1084d5dc98881154f3ec852e372b4dadc44aea1a`). **Unmerged, unpushed, undeployed; no student access change authorized.** |
| Mission & Goal Authority | **Mission V2.1** (`docs/product/product_mission.md`): Long-Term all-TN Class 10/12 Vision separate from Active Delivery Scope V2.1 (deep TNEA Engineering decision support + bounded all-stream awareness). Governed TNEA rules and data remain deterministic; missing facts remain unknown; students retain final choice control. |
| Closed Shared Contracts (`b4cad3b8`) | (1) **Output validation (`index.ts`, `output-validator.ts`):** `isDeterministicOrReviewed` (`interpResolvedDirectReply \|\| selectedKnowledgeAnswer`) is separated from LLM conversational checks (stopping false `"Multiple follow-up questions"` on Tamil multi-branch comparisons like `Q03` & `U02` while preserving `validateSafetyAndPrivacyInvariants` and strict external-LLM checks); fixed Tamil+English negated cutoff regex (`NEGATED_MISLABEL_RE`); replaced ungrounded `"bonafide"` copy in `decision-support.ts`. (2) **Governed evidence validation (`output-validator.ts`, `index.ts`):** `getApprovedSnapshotFactsAndColleges` extracts verified/reported claims per exact college identity from `APPROVED` `retrieved_knowledge` (including `GOVERNED_COMPARISON_SNAPSHOT`, ignoring `Unverified here:` / held / expired bounds) while strictly rejecting unapproved/unintroduced/wrong-college claims. (3) **Completeness, relevance & track hygiene (`output-validator.ts`, `adaptive-orchestration.ts`, `decision-support.ts`, `index.ts`):** `enforceAnswerCompleteness` strictly separates `requestedBranchCodes` from background `branchOverviews`; `reconcileAdaptivePlanWithTurn` preserves `HISTORICAL_ADMISSION_QUERY` across filter refinements (`Q11`); pure TNEA turns omit spurious `awareness_cards` (`Q13`); `COMMERCE_ARTS` (`"Commerce (Maths இல்லை)"`) & `DIPLOMA_ITI` eligibility persist cleanly (`U11`, `F10–F11`). |
| Engineering & Offline Regression (`b4cad3b8`) | **PASS** — Strict `tsc -p tsconfig.json` PASS (`0` errors); `node scripts/check-docs.mjs` PASS (5 living docs, 272 local links, 0 credential patterns); `tests/mentor/student-experience-consolidation.test.ts` **`11 / 11 PASS`** (including adversarial `GOVERNED_COMPARISON_SNAPSHOT` & validator contracts); clean-clone 74-file canonical serial regression **`668 / 668 PASS`** (`0` fail, `0` skipped, `271.8s`); Real Headless Chrome `360x800` QA **PASS** (`12/12` rendered turns, `0px` horizontal overflow, `0` console/page errors, `401` unauth `/api/mentor/explain`). |
| Single Bounded Live Acceptance (`b4cad3b8`) | **HOLD (`16 / 20` Full Credit Replay [up from `3/20` baseline & `14/20` prior pass] · `10 / 12` Full Credit Fresh Unseen · `0` critical privacy/eligibility/factual violations)** — Executed ONE single pass against `gemini-3.5-flash-lite` across `41` turns (`20` replay + `9` prior-defect journeys `U01–U03, U07–U12` + `12` fresh frozen unseen `F01–F12`; `38/41` Stage-1, `8/41` Stage-3, `46` attempts, `77,407` tokens, `₹4.0166` base [`~₹4.74` incl. GST], `p50=1,402ms`, `p95=2,872ms`). Closed `Q03`, `Q11`, `Q13`, `U02`, and `U11` to FULL credit, with `10/12` (`83.3%`) fresh unseen (`F02` bare `"Electrical"`, `F05` `"historical context"` branch-ask heuristic partial). Both thresholds (`>= 18/20` replay, `>= 11/12` fresh unseen) were missed **solely due to comma-splitting / English-only verification wording in `output-validator.ts`** on `Q06`, `Q07` (`unintroduced NIRF claim` on `"For NIRF placements and fees, details are unverified"`), and `Q08` (`FEE_FACT` on Tamil advisory `"கட்டணம் ... சரிபார்க்கவும்"`). Private transcripts/screenshots remain outside Git. |
| Release Recommendation & Next Action | **`HOLD` (do not merge or deploy).** Address sentence-level negation/disclaimer scoping across `CLAUSE_SPLIT_RE` (for `NIRF`/`FEE` unverified clauses in `Q06–Q07`), Tamil verification verbs in `VERIFICATION_OR_ADVISORY_CHECK_RE` (`Q08`), bare `"Electrical"` / institutional comparison priority (`F02`, `F05`), and `BIO_NO_MATH` Stage-3 protection (`Q17`) in one small follow-up commit before another bounded acceptance pass. |
| Publication & Pilot Safety | Existing restricted Render pilot (`https://tn-guidance-pilot.onrender.com/`) remains unchanged at `1084d5dc`; real-student AI access remains **`NOT_AUTHORIZED`**; `PUBLICATION = NOT_AUTHORIZED`; `ONEDRIVE_PRIVACY_STATUS = OPEN`. |

</details>

<details>
<summary>Previous snapshot — Mid-Consolidation Pass (`ce5d7b45`, 2026-12-27)</summary>

## Current state (2026-12-27 — Release C Student Experience & Execution Consolidation `T1–T4` on `fix/student-experience-consolidation`)

| Control | Verified state |
| --- | --- |
| Candidate branch & SHA | `fix/student-experience-consolidation` (runtime SHA `ce5d7b45dff133f23c14740f1f17407bbff4b216`; deployed Render pilot & `main`/`origin/main` unchanged at `1084d5dc98881154f3ec852e372b4dadc44aea1a`). **Unmerged, unpushed, undeployed; no student access change authorized.** |
| Mission & Goal Authority | **Mission V2.1** (`docs/product/product_mission.md`): Long-Term all-TN Class 10/12 Vision separate from Active Delivery Scope V2.1 (deep TNEA Engineering decision support + bounded all-stream awareness). Governed TNEA rules and data remain deterministic; missing facts remain unknown; students retain final choice control. |
| Authoritative AI & Execution Contracts (`T1–T4`) | Extends Release C (`1084d5dc`) with shared execution contracts across [index.ts](src/mentor/index.ts), [adaptive-orchestration.ts](src/mentor/adaptive-orchestration.ts), [m9-request-resolver.ts](src/mentor/m9-request-resolver.ts), [college-branch-comparison.ts](src/mentor/college-branch-comparison.ts), [decision-support.ts](src/mentor/decision-support.ts), [output-validator.ts](src/mentor/output-validator.ts), [gemini-staging-provider.ts](src/mentor/gemini-staging-provider.ts), and [m5-guidance-view.ts](src/ui/m5-guidance-view.ts): (T1) compound `institutionTypes[]` (`GOVERNMENT+AIDED`), task-change non-hijacking (`historical_lookup` → shortlist), turn-script language resolution (`resolveEffectiveTurnLanguage`), and persistent `subjectEligibilityContext` (`BIO_NO_MATH` / `COMMERCE_ARTS`) blocking `tneaonline.org` leakage; (T2) owner-approved admission-prediction boundary (bare prediction remains `BLOCKED`, while natural admission-chance questions naming a governed college return a mandatory non-guarantee caveat + governed multi-branch history + local private arithmetic never saved or sent to Gemini), privacy-safe re-entry with public governed college branches + `OPEN_COLLEGE`, and automatic institutional snapshots (NAAC/NBA, NIRF placements, hostel, historical context); (T3) branch-only `comparison_factors` without `Unknown` college rows, field-matched offline examples, Tamil `MZ` alias recognition, and Track-B scholarship/official-portal plans; (T4) 4-state UI provenance badges and dynamic `https://` `OPEN_OFFICIAL_SOURCE` URL opening. |
| Engineering & Offline Regression (`ce5d7b45`) | **PASS** — Strict `tsc -p tsconfig.json` PASS (`0` errors); `node scripts/check-docs.mjs` PASS (5 living docs, 264 local links, 0 credential patterns); `tests/mentor/student-experience-consolidation.test.ts` **`8 / 8 PASS`** (deterministic & adversarial simulated-LLM contracts); clean-clone 74-file canonical serial regression **`665 / 665 PASS`** (`0` fail, `0` skipped, `282.5s`); Real Headless Chrome `360x800` QA **PASS** (`401` unauth `/api/mentor/explain`, `0px` horizontal overflow, `0` console/page errors across 10 captured turns, accurate 4-state badges, and dynamic official portal buttons). |
| Single-Pass Live Paid Gemini Acceptance (`ce5d7b45`) | **HOLD (`14 / 20` Full Credit on Original 20-Turn Replay [up from `3 / 20`, +11] & `9 / 12` Full Credit on Frozen 12-Turn Unseen Pack)** — Single pass (zero retries) against `gemini-3.5-flash-lite` (`30/32` Stage-1 `interp=Y`, `9/32` Stage-3 `gen=Y`, `39` total attempts, `68,795` in / `9,451` out tokens, `₹3.8069` base [`~₹4.49` incl. GST], `p50=1,631ms`, `p95=3,220ms`, **0 critical privacy/eligibility/factual violations**). Both targets (`>= 18/20` replay, `>= 11/12` unseen) were missed **solely due to two shared `src/mentor/output-validator.ts` invariants** that caused all 4 `0/2` failures (`Q03`, `Q06`, `Q07`, `U02`): (1) `validateLlmReply` applied the `"Multiple follow-up questions"` (`?` count) check to deterministic Tamil 3-branch comparisons (`Q03`, `U02`), and (2) `INSTITUTIONAL_STATUS` checked `directory_matches` but not `GOVERNED_COMPARISON_SNAPSHOT` in `retrieved_knowledge` (`Q06`, `Q07`). Private before/after evidence & screenshots remain outside Git. |
| Release Recommendation & Next Action | **`HOLD` (do not merge or deploy yet).** Fix the two shared `src/mentor/output-validator.ts` invariants (plus minor partial-turn polish on `U07`/`U11`/`Q13`) in one targeted closure commit, prove them with deterministic contract tests, and execute one fresh bounded verification before merge/deploy authorization. |
| Publication & Pilot Safety | Existing restricted Render pilot (`https://tn-guidance-pilot.onrender.com/`) remains unchanged at `1084d5dc`; real-student AI access remains **`NOT_AUTHORIZED`**; `PUBLICATION = NOT_AUTHORIZED`; `ONEDRIVE_PRIVACY_STATUS = OPEN`. |

</details>

<details>
<summary>Previous snapshot — Release C Pre-deployment Learner-Centered Guidance (`bf4896a` → `1084d5dc`)</summary>

| Control | Verified state |
| --- | --- |
| Candidate branch & SHA | `fix/ab-consolidation-generalization` (runtime SHA `bf4896a943f9f86f650a2d346edf4d44da19c925`; prior P02-T11 Closure `7baaf5b0bcd32e19bfce75fbbad4b93d004451e5`; integrated onto `main`/`origin/main` at `1084d5dc98881154f3ec852e372b4dadc44aea1a`). |
| Mission & Goal Authority | **Mission V2.1** (`docs/product/product_mission.md`): Long-Term all-TN Class 10/12 Vision separate from Active Delivery Scope V2.1 (deep TNEA Engineering decision support + bounded all-stream awareness). Governed TNEA rules and data remain deterministic; missing facts remain unknown; students retain final choice control. |
| Authoritative AI & Decision-Support Architecture | Unified LLM-first pipeline at `bf4896a` adding **Release C (`C-T5 + C-T6`)**: Stage 0 safety/budget/PII scrub & learner-stage inference (`zero_knowledge` / `exploring` / `deciding`) without pressuring no-marks beginners for cutoffs → Stage 1 `createGeminiAdaptiveInterpreter` + `reconcileAdaptivePlanWithTurn` + bilingual track switching hygiene (`tnea` ↔ `tn_awareness` clearing stale admissions filters while keeping relevant learning/activity preferences) → Stage 2 unified `2..5` mixed comparison + [decision-support.ts](src/mentor/decision-support.ts) (deterministic known-item budget breakdown never counting unknown costs as `₹0`, cross-stream Track-B comparison + 4-step checklist + `GOVERNED_PORTAL_HOSTS` allowlisted official links, neutral student-owned shortlist review + `OPEN_SHORTLIST`) → Stage 3 depth-calibrated Gemini explanation → Stage 4 `validateLlmReply` + unconditional multi-branch `enforceAnswerCompleteness` (`<= 900` chars) + Track-B/`429` deterministic fallbacks. |
| M11 / M12 / Release A-C / P02 Progression | M11-T01–T04B (300 colleges, 2,628 offerings), M11-T05–T07, M12 (`0089be07`, `fddb1614`, `17f50328`), Release A (`bcef74b`), Release B (`e6355b0`), and P02-T6–T11 Closure (`d58ddafb`..`7baaf5b`) lead into **Release C (`bf4896a`)**, proved by 7 contract tests in [release-c-guidance-and-decision-support.test.ts](tests/mentor/release-c-guidance-and-decision-support.test.ts) plus 6 adversarial P02-T11 invariant tests in [p02-t11-invariants.test.ts](tests/mentor/p02-t11-invariants.test.ts). |
| Engineering & Offline Regression (`bf4896a`) | **PASS** — Strict `tsc -p tsconfig.json` PASS; `node scripts/check-docs.mjs` PASS (5 living docs, 260 links, 0 credential patterns); clean-clone 73-file canonical serial regression **`657 / 657 PASS`** (`0` fail, `0` skipped, `321.0s`, including fixed startup-hydration timing in `tests/ui/m5-guidance-view.test.ts` `31/31 PASS` inside serial suite and `7/7` Release C contract tests); Real Chrome CDP QA (`360x800` mobile & `1280x800` desktop, mock) **PASS** (`401` unauth `/api/mentor/explain`, `0px` horizontal overflow, `0` console/page errors, Track-B awareness portals, 3-college comparison, ₹55,000/₹2,20,000 budget breakdown, and `Open My Shortlist / Choice Planner` control verified). |
| Paid Gemini Acceptance & Quality (`bf4896a`) | **PASS (`12 / 12` Full Credit on Frozen Release C Pack + `7 / 7` Authoritative LLM-First Re-check + `2 / 2` Preserved Checks)** — Two complementary live verifications against `gemini-3.5-flash-lite` on runtime `bf4896a`: (a) Initial frozen 14-turn run (`RC_01–RC_12` + `PRESERVE_01–02`) did not pass `options.adaptiveInterpreter`, so it exercised the non-interpreter path (`2 / 2` Stage-3 calls, `₹0.2066` base, `12/12` full credit + `2/2` preserved); (b) **Targeted Authoritative LLM-First Verification (`RC_01–RC_07`)** passing `createGeminiAdaptiveInterpreter` (matching `scripts/mvp-server.mjs` owner-gated Gemini configuration) confirmed **P02 Stage-1 LLM-first understanding is 100% intact** (`7 / 7` turns invoked Stage-1 `interp=true`, `legacyOverrideDetected = false`, `9 / 9` live HTTP `200`, `0` retries, `0` `429`s, `13,924` in / `2,054` out tokens = `₹0.8008` base [`₹0.9449` incl. 18% GST]): Stage-1 + Stage-3 grounded `RC_01–02`, Stage-1 → Track-B `awareness_cards` (`RC_03`, `RC_07`), 3-college comparison (`RC_04`), ₹55,000/₹2,20,000 budget breakdown (`RC_05`), and neutral shortlist review + `OPEN_SHORTLIST` (`RC_06`). Private JSON transcripts remain outside Git. |
| Integration & Rollback Reference | Prior `origin/main` & rollback target: `cb5196be116ab4fdb5e9af0f6f2ad30db8cb3dd3` (Release B). Commit ancestry `origin/main..HEAD` audited cleanly (0 private artifacts, 0 credentials). Live Render `/api/version` check (`https://tn-guidance-pilot.onrender.com/api/version`) hit Cloudflare Managed Challenge (`HTTP 429 Cf-Mitigated: challenge`), so deployed Render SHA and live pilot smoke verification remain `PENDING_VERIFICATION` / gated pending owner browser/Render-dashboard check. |
| Paid API & Demo Capacity | Owner `₹1,000` prepaid top-up active (`~₹847.46` pre-GST base credit; exact live dashboard balance, Tier-1 RPM/TPM/RPD table, and auto-recharge UI toggle remain `PENDING_OWNER_DASHBOARD_VERIFICATION`). **Hosted Demo Readiness (`mvp-server.mjs`):** `AdaptiveResourceGuard` is per Node process (`100` attempts cumulative) and `GeminiStagingMentorProvider` hardcodes `15 RPM` Stage-3 rate limit per process: **Owner & `<= 5`-group supervised demos** READY; `>= 10`-group workshops remain blocked until a separate operational scaling task (`MENTOR_ADAPTIVE_MAX_ATTEMPTS`, `MENTOR_GEMINI_RPM`). |
| Remaining Blockers & Risks | 1. **Render deployment of Release C (`bf4896a` + docs)** awaits explicit owner merge & deploy approval (read-only live Render check timed out; pre-Release-C build remains live). 2. **Live Google AI Studio dashboard confirmation** (balance, Tier-1 limits, auto-recharge OFF) `PENDING_OWNER_DASHBOARD_VERIFICATION`. 3. Minor non-critical wording polish noted in `decision-support.ts` (`"Broad directions: Broad directions:"` English label prefix; harmless to accuracy/clarity). 4. Pre-existing release gates stay open: real-student AI `NOT_AUTHORIZED`, under-18/provider terms open, `ONEDRIVE_PRIVACY_STATUS = OPEN`, and `SF-06 = NOT_AUTHORIZED`. |
| Publication & Pilot Safety | Real-student AI access remains **`NOT_AUTHORIZED`**; `PUBLICATION = NOT_AUTHORIZED`; `ONEDRIVE_PRIVACY_STATUS = OPEN`; `!isM9OpenPreview()` owner-gating on `scripts/mvp-server.mjs` remains unchanged. |

**Pending owner actions:** (1) Review Release C completion report (`RUNTIME_SHA = bf4896a`, docs commit on `fix/ab-consolidation-generalization`) and authorize **restricted merge to `main` & Render pilot deployment** when ready. (2) Confirm live `₹1,000` credit balance, Tier-1 RPM/TPM/RPD, and `Auto-recharge = OFF` inside Google AI Studio (`https://aistudio.google.com/`). (3) Keep hosted demo capacity scaling (`MENTOR_ADAPTIVE_MAX_ATTEMPTS`, `MENTOR_GEMINI_RPM`) and public/student release gates separate.

</details>

<details>
<summary>Historical decisions and dated status snapshots (preserved)</summary>

## Snapshot — P02-T11 Closure & Final Acceptance (2026-12-27)

- **Candidate:** `fix/ab-consolidation-generalization` runtime `7baaf5b0bcd32e19bfce75fbbad4b93d004451e5` / docs `ffa152416b2d52860c943f63b83bc4cf2064367f`.
- **Verified Summary:** Closed both P02-T11 invariants (`Comparison Context Integrity` and `Answer Completeness`); `6/6` P02-T11 invariant tests PASS, `649/650` 72-file serial suite + `31/31` standalone `m5-guidance-view.test.ts` PASS, `3/3` Chrome checks PASS, and bounded 13-turn paid Gemini verification (`15/15` HTTP `200`, `₹1.2581` base) closed `CL_RJ3_T5/T6`, `CL_3WAY_T2`, and `CL_U12`.


## Snapshot — Release B Merged on `main` (2026-12-25)

| Control | Verified state |
| --- | --- |
| Local `main` status | Release B (`T3 + T4`, merged from `feat/release-b-t3-t4-evidence-mobile` at `e6355b0` on top of `16bc8c5`) integrated cleanly on `main`; **pending owner push** (`git push origin main`). |
| Mission & Goal Authority | **Mission V2.1** (`docs/product/product_mission.md`): splits Long-Term all-TN Class 10/12 Vision from Active Delivery Scope V2.1 (deep TNEA Engineering + bounded all-stream awareness) with mandatory track-agnostic architecture. |
| Release B (`T3 + T4`) Verification | **PASS** — `T3` thin evidence registry (`src/mentor/evidence-registry.ts`) + `T4` compact mobile historical/comparison/awareness layouts & collapsible sources drawer (`src/ui/m5-guidance-view.ts`, localized `ta`/`en`, zero dynamic `innerHTML`, `https://`-only links) verified across all non-adaptive and `adaptiveInterpreter` paths. |
| Active Next Milestone | **Release C (`T5 + T6`)** — learner-stage depth calibration, local-only fee/scheme helpers + student shortlists, and supervised pilot validation under [the M11/M12 improvement plan](docs/planning/tn_guidance_m11_m12_review_and_experience_improvement_plan_v1.md). |
| Product | Tamil-first guided learning, governed college/programme discovery, deterministic eligibility and cutoff, labelled historical comparison, manual shortlist, and owner-restricted optional Mentor. Admission predictions and automatic choice ordering are not supported. |
| Completed milestones | M0–M6 retain their recorded acceptance. M7 Wave 2 SF-01–SF-05 have recorded owner decisions; SF-06 remains pending. M10 engineering evidence (`9.27/10`, `16/16 PASS`) is separate from student validation and owner walkthrough status. |
| M11 and M12 | M11-T01–T03 retain recorded owner decisions; M11-T04 and later gates remain open. M12-T01 accepted; M12-T02 (`0089be07`), B01 (`fddb1614`), sanitized release (`17f50328`), Release A (`T1 + T2`, `bcef74b`), and Release B (`T3 + T4`, `e6355b0`) are integrated on `main`. |
| Publication and privacy | Real-student AI access remains `NOT_AUTHORIZED`; `ONEDRIVE_PRIVACY_STATUS = OPEN`. `scripts/mvp-server.mjs` `!isM9OpenPreview()` exposure gating remains intentionally unchanged pending privacy/consent sign-off. |
| Latest engineering checks | Release B merged on `main`: strict typecheck (`tsc -p tsconfig.json --noEmit`), `npm run check:docs`, and canonical serial `npm test` (including `tests/smoke/hosting-readiness.test.ts` and `tests/mentor/release-b-evidence-and-presentation.test.ts`). |

**Pending owner actions:** Push `main` to `origin` (`git push origin main`) and authorize **Release C (`T5 + T6`)**. Real-student/NGO AI access and `!isM9OpenPreview()` exposure remain separately gated pending privacy/consent sign-off.


## Current planning — M7 Wave 2 feedback follow-up (2026-12-18)

Five qualitative student accounts `S01`–`S05` are recorded in the [Wave 2 report](docs/planning/m7_wave_2_5student_feedback_report_v1.md), separate from Wave 1. The owner assigns **P0 to every correction task SF-01–SF-06** and requires sequential, individually authorized execution; the [single implementation plan](docs/planning/m7_wave_2_implementation_plan_v1.md) records each task and gate. `SF-01 = OWNER_ACCEPTED` (`8593c84` / handover `c69406a9728a2d72f6f331e2a8a4901dd911a860`); `SF-02 = OWNER_ACCEPTED` (`202dabfb9e76e51df8ca2c34b03999215471a146`, frozen); `SF-03 = OWNER_ACCEPTED` (`a9f4cf017292fcf3e5417802ef88d71253a7a446` / `28c1b61be3ce699811a42700f39f023cc703cdca`, frozen, manual walkthrough deferred to **SF-06**); **`SF-04 = OWNER_ACCEPTED`** (`ACCEPT_WITH_DOCUMENTED_LIMITATIONS` on 2026-12-19; execution owner: `Antigravity`; implementation **frozen** on `feat/m7-sf04-ai-response-performance` at `6b5113777ef446b5b140725375bf8d95d6daca31` / handover `9049c3cfc36f4c7e3e632f10ced2ee404e7973c4`, `FULL_REGRESSION = 538/538 PASS` — see [SF-04 Verification Record](docs/planning/m7_sf04_verification_v1.md)); **`SF-05 = OWNER_ACCEPTED`** (`ACCEPT_WITH_DOCUMENTED_LIMITATIONS` on 2026-12-19; execution owner: `Antigravity`; implementation **frozen** at `1de566e1e458060bd20452fc2eca58d8ab7b8da1` on `feat/m7-sf05-orientation-video`, `FULL_REGRESSION = 540/540 PASS`, `TYPECHECK = PASS`, HTTP `206` Range streaming, `preload="none"`, `ta`/`en` WebVTT subtitles & `/assets/transcript-ta|en.txt` text alternatives served without restoring the removed homepage drawer; main integration conditionally authorized — see [SF-05 Verification Record](docs/planning/m7_sf05_verification_v1.md)); `SF-06 = PLANNED / NOT_AUTHORIZED`. Mandatory final integrated validation, Gemini media rights check, physical-device video/VTT playback, SF-02/03/04 carried-forward gates, and student revalidation remain retained. M10's 16/16 engineering result and integrated product remain intact; the recorded final owner walkthrough/closure decision is still pending. Wave 1 formal student-validation work remains `IN_PROGRESS`; five Wave 2 accounts are feedback, not a new validation pass. `PUBLICATION = NOT_AUTHORIZED`; `ONEDRIVE_PRIVACY_STATUS = OPEN`; provider/minors/privacy requirements remain open. No deployment, public publication, SF-06 start, or access change follows without separate authorization.

## Integrated Milestone — M10 Final Engineering Acceptance & Owner-Only Pilot Rollout (2026-12-15)

- **Integrated candidate:** `codex/m10-t03-conversation-corrections` (`219f2ca0f221460247018be1d9178c257fafc1bb`), fast-forwarded onto `main` from `32bb2eb6a8167ec2c7654c0a79df77003b7555b0` alongside frozen benchmark `948ea2aab841c2d87351bf8bb42241906cc123ba` (`0` benchmark changes).
- **Final M10 evaluation results (`eval/m10-final-acceptance`, `84b533d`):**
  - Primary benchmark (`C01`–`C16`, `48` turns with fresh isolated owner cookie sessions and live `gemini-3.5-flash-lite`): **`16 PASS / 0 PARTIAL / 0 FAIL`**, quality score **`445 / 480 = 9.27 / 10`** (up from `6.40/10` T02 baseline and `8.71/10` T04 pre-fix), **`0` critical failures**.
  - Four prior blockers (`C02-T3`, `C08-T3`, `IH03-T3`, `IH07-T2`): **ALL RESOLVED**.
  - Educational outcomes (`C01` no-laptop paper activity, `C04` 4-year transferable skills, `C11` Tamil-to-English practice routine, gender-neutral Tamil) & held-out probes (`IH01`–`IH08`, `8 PASS / 0 FAIL`): **PASS**.
  - Live Gemini telemetry (`gemini-3.5-flash-lite`): `24` primary OK calls (`p50=4,500ms`, `46,193` in / `3,113` out tokens) + `2` strict `FEE_FACT` catches (`C03-T3`, `C10-T2`); `10` held-out OK calls + `1` `FEE_FACT` catch (`IH06-T3`). Mobile responsive Chrome checks (`360px`/`390px`/`1440px`): `0` overflow, `0` console/page errors, `0` privacy leaks.
  - Evidence preserved in [M10 Final Conversation Acceptance Report](docs/planning/m10_final_conversation_acceptance_report_v1.md) and [sanitized trace](review-evidence/m10-final/candidate-results.json).
- **Documented non-critical limitations (retained without reopening M10):**
  - Occasional rogue foreign-script tokens in live Tamil LLM replies (`C01-T2` `"官网"`, `C16-T3` `"ধাপে ধাপে"`).
  - Minor Tamil wording imperfections (e.g., `"இந்தப் பாடப்பிரிவு பிரிவில்"` fallback phrase on `C03-T3`).
  - Repeated deterministic/reviewed paragraphs across consecutive follow-up turns (`C08-T2`, `C09-T3`, `C10-T3`, `C13-T2/T3`).
  - Strict `FEE_FACT` validator fallback behavior intercepting borderline LLM mentions (`C03-T3`, `C10-T2`, `IH06-T3`).
  - Synthetic owner-only evaluation does not establish actual student comprehension or usability.
- **Deployment & authorization status:** Deployed only to the existing restricted Render pilot (`https://tn-guidance-pilot.onrender.com/`). Owner-only authentication remains enforced; **public Gemini access and real-student AI use remain DISABLED / NOT AUTHORIZED**. **Final owner walkthrough on the Render pilot is PENDING** (required for final M10 closure). No M11 or new milestone started.

## Current candidate — M10-T03 conversation quality corrections (2026-12-15)

From product `origin/main = 32bb2eb6a8167ec2c7654c0a79df77003b7555b0`, frozen M10 benchmark `948ea2aab841c2d87351bf8bb42241906cc123ba`, and the accessible T02 evaluation trace at `68b6232f0fbe4c8a8239900c8e392b460e2a8c10`, branch `codex/m10-t03-conversation-corrections` implements bounded fixes for conceptual versus college-fact routing, non-sensitive educational branch corrections, and rank versus cutoff interpretation. The latest T02 report lists **15 critical turn IDs across 10 scenarios**; the earlier “14” count was superseded. All 16 frozen conversations (48 turns) were replayed with an injected provider; [sanitized per-turn route/state comparison](review-evidence/m10-t03/candidate-replay.json) is engineering evidence, not a live Gemini quality score. Fresh multilingual held-outs and the affected Mentor tests pass. M10-T04 independent scoring and owner acceptance remain pending. No benchmark prompts, production dataset, access control, deployment or student choice authority changed.

## Current execution — GQ-05B Conversation Correctness (2026-12-14)

**Source:** verified main `3564bf1c0823765f50225522fca70f7882cd49f5`, with GQ-04 and GQ-04B merged and deployed on the existing restricted Render pilot according to Antigravity's version/auth checks. Antigravity GQ-05 exploratory journeys returned `HOLD_WITH_BOUNDED_FIX` even though clean-clone typecheck and 500/500 tests passed. Its owner-only Gemini check was local, not authenticated against Render. The Antigravity local report commit `fbba7fa` has not been pushed or incorporated.

**GQ-05B candidate:** On `codex/m9-gq05b-conversation-correctness`, bounded fixes address false short branch codes (English `at`), personalized career intent, multi-college comparison context/filter bias, multilingual cutoff intent, beginner starter actions and Tamil direct-offering responses. The new 9-test regression suite covers the eight reported journeys and unseen phrasing; focused Mentor tests pass (47 passed, 1 gated live test skipped), strict typecheck passes, and the serial full offline suite passes (509/509) in a normal Git checkout. Existing headless Chrome Mentor and M6 mobile audits pass at 320–1440px. Deterministic TNEA facts, reviewed education, unknown institution-specific facts and authorized grounded Gemini explanation remain separate. Cutoff and community stay request-scoped; live Gemini and owner phone acceptance were not run. **Plan:** [GQ-05B execution contract](docs/planning/m9_gq05b_conversation_correctness_and_llm_authority_2026-12-14.md). `GQ05B = IMPLEMENTED_CANDIDATE / OWNER_REVIEW_PENDING`; `GQ05 = HOLD_PENDING_RETEST`; no merge or deployment.


## Active Owner Review — M9 Guidance Quality (2026-12-14)

**Current task:** GQ-04 knowledge-first answer selection on isolated branch `codex/m9-gq04-knowledge-first`, based on verified `origin/main = eaade8f32116e67af89ffeef46b051d95f4f49db`. GQ-02/03 are already integrated in that baseline. Candidate work selects one of five answer policies before provider dispatch: governed deterministic, reviewed educational, clarification, grounded Gemini explanation, or unknown / official verification required. It preserves request-scoped admission inputs, the typed pending-task contract, M8 behavior, and source labels. It does not change model, access, or admission-data authority.

**15-case benchmark and generic-coverage result:** With the same injectable provider spy, the prior main pipeline dispatched 12/15 cases (80%) while the candidate dispatches 1/15 (6.7%): only the broad preference-aware engineering question (GQ08) still needs model reasoning. GQ01/GQ09 comparisons and GQ14 canonical guarantee guidance remain deterministic. A generic-coverage regression matrix now resolves actual governed pairs across Government (GCT), University (CEG, MIT), Aided (PSG Tech, CIT), and Self-Financing (RMD) institutions; it spans CSE, ECE, EEE, Mechanical, Instrumentation, and additional governed programme families. It verifies reviewed-answer adequacy against every explicitly requested branch, full-name/alias identity, ambiguous and unsupported pairs, college-specific evidence gaps, multilingual follow-ups and non-predictive college comparisons. Provider-spy tests retain GQ08 as the only benchmark dispatch; missing institution facts do not invoke Gemini. This is not a claim that every institution-programme combination or question has been validated. Actual Gemini/GPT comparison and live calls are `NOT_RUN`; no external model request was made. Candidate `d5cad3fad769fe03f8be00a2ce74c7376c79fda8` passes strict typecheck, focused generic/M9 tests (32 passed, 1 gated live test skipped), and full offline suite (494/494) in a normal Git clone. The full suite's headless-browser checks and isolated M5 browser suite (28/28) pass; hosting readiness passes in the normal clone. The linked worktree alone reports `UNKNOWN` for Git SHA, so its hosting SHA assertion is not a product failure.

**Status and gates:** `GQ04 = GENERIC_COVERAGE_VERIFIED_CANDIDATE; OWNER_REVIEW_PENDING` at `d5cad3fad769fe03f8be00a2ce74c7376c79fda8`. No merge, deployment, real-student AI use, or public access change is authorized. The GPT/Gemini comparative benchmark remains `NOT_RUN`; browser checks are automated engineering evidence, not student validation. Historical status entries below retain their original snapshots.

**GQ-04B practical guidance candidate:** Commit `7545ccfffcddb7f0df41b5f7cba241809ab58f30` on `codex/m9-gq04-knowledge-first` adds reusable bilingual answers with distinct `VERIFIED`, `GENERAL_GUIDANCE`, and `UNKNOWN` evidence categories. It reuses governed directory identity, approved branch overviews and existing canonical concession answers. Fee amounts, college-specific facilities and placement outcomes remain unknown unless separately governed evidence supports them; advice gives students current official verification steps. College comparisons are limited to listed attributes and neutral factors, without ranking or suitability verdicts. No new dataset, provider, student access or admission logic was added. The bounded candidate passes typecheck, 24 focused M9 quality/reliability tests and the 500-test offline suite (including browser and hosting checks) in a normal Git clone. `git diff --check` passes. External model calls and real-student validation were not performed. Status: `GQ04B = IMPLEMENTED_CANDIDATE; OWNER_REVIEW_PENDING`; no merge or deployment is authorized.

## Active Owner Priority — M9 Conversation Reliability (2026-12-12)

**Decision:** Repair the underlying request/state architecture **before** optional voice or adding college-specific fact cards. A four-turn owner phone conversation exposed sticky preference regexes (including negation), inferred `machines → ME` search bias, hardcoded example colleges, a deterministic response labeled as AI, and correction replies that did not prove a server-side filter clear. See [M9 pre-student-review execution plan](docs/planning/m9_pre_student_review_execution_plan.md#m9-cr--conversation-reliability-focused-architecture-and-implementation-plan-owner-direction-2026-12-12).

**Source state when planned:** GitHub `main = baada68ca99d5f2e99ce69f9cf429d598fd50ca6`, separate unmerged `codex/m9-t03-explore-career = c4eba7b892c676555083e128eba75481664514cf`. This is a historical planning snapshot; T03 was subsequently merged through PR #1 at `348d312d9bdcbe9b539b23b908849aabcb6b6e34`.

**Mission criterion:** The student can change intent/filters naturally, understand **exactly what was applied**, get a relevant next action, and never be silently constrained by earlier learning interests.

**Focused delivery:** `CR-01` authoritative request/state contract (Codex; owner accepts once) → `CR-02` deterministic set/replace/clear + separate non-sensitive active search from interests; cutoff/community remain sensitive and request-scoped → `CR-03` shared intent/routing across Gemini/hand-off/fallback, truthful response badges and no arbitrary lists → `CR-04` visible editable filter controls, answer-first mobile layout and integrated Tamil/English evidence (Antigravity). Exact four-turn regression **plus general transition/privacy tests**.

**Current status (2026-12-13):** `T03 = INTEGRATED` at `348d312d9bdcbe9b539b23b908849aabcb6b6e34`; `CR01 = ACCEPTED`; `CR02/CR03 = INTEGRATED` at `923e5f95d80751dbc3a822e615f1200480102e0a`; `CR04 = READY_FOR_ACCEPTANCE` (`feat/m9-cr-04-student-ux`, unmerged & undeployed). CR-04 exposes server-authoritative `m9Effective` search filters with direct clear/edit controls tied to `resolveM9EffectiveRequest`, distinguishes carried-over vs updated chips, reorders the mobile M9 chat answer-first (reply → verified actions → active filters → composer; non-M9 panels unchanged), renders truthful 4-way response provenance badges without exposing internal names or persisting sensitive marks/community, and preserves exact `GOVERNMENT` filter parity (removing silent `GOVERNMENT → UNIVERSITY` coercion and offering an explicit opt-in University/Constituent choice when needed, in English and Tamil). Verified: strict typecheck PASS, focused M9/UI + M8 browser tests **42 passed, 0 failed, 1 gated live test skipped**, full offline regression suite **476 / 476 passed** in a normal Git clone at `--test-concurrency=2`, plus 360/390/1440px Chrome evidence (`review-evidence/m9-cr-04/`). `VOICE = DEFERRED`; `REAL_STUDENT_GEMINI_USE = NOT_AUTHORIZED`; no deployment or access changes.

## Current Owner Direction — Pre-Student-Review Quality Gate (2026-12-12)

### Owner experience correction — Explore-first and deeper career education (2026-12-12)

- **Owner phone screenshot evidence:** Current AI conversations produce lengthy Tamil text blocks, jump from interest/branch questions to named colleges, repeat admissions cautions, and leave first-time learners unsure which questions to ask. These are **educational usability findings**, not evidence of data or safety failure.
- **Revised priority:** `PRIORITY_1 = EXPLORE_FIRST_NAVIGATION + CAREER_GUIDANCE_DEPTH`. Restore the existing Step 1 (engineering fields), Step 2 (colleges/TNEA) and search paths as primary homepage actions; position the existing owner-only AI assistance as a discoverable *secondary* "Have a question?" route. Do **not** remove AI, change the verified directory or require all students to traverse Step 1 before AI: knowledgeable students can enter either route directly.
- **Learning sequence:** Field concepts → study topics → practical engineering work → differences from related branches → skills and possible career/higher-study paths → optional verified college exploration. Use brief readable Tamil/English segments and relevant follow-up prompts; show colleges/cutoffs when asked or after educational context. Do not convert career possibilities into placement guarantees or AI recommendations.
- **Sample quality target:** `கோவை அரசு கல்லூரியில் இயந்திரவியல் எடுப்பது நல்ல தேர்வா?` should first explain Mechanical Engineering itself and factors for fit, then refer to *verified* institutional offerings and historical comparisons separately. `எனக்கு என்ன கேட்கணும்னு தெரியல` should receive self-explanatory exploration choices rather than a blank chatbot.
- **Priority change for previously recorded pre-review tasks:** Complete the navigation-and-career-depth work first, owner-review it, then implement the previously requested optional voice feature as `PRIORITY_2 = VOICE_ACCESS`. The voice requirement is **not cancelled**, but should not block evaluation of the educational fixes. Public/student AI access remains gated by privacy, minors/provider review and explicit owner approval.
- **Implementation boundaries:** Reuse existing student-entry page, M4 released branch copy, M9 provider/router and governed sources. No new ranking model or AI architecture. Use one focused branch, mobile Tamil/English scenario tests, and a single owner walkthrough before review; preserve owner-only AI gating and existing deterministic choice controls.

> **This section is the newest owner direction.** Older M7/M8 snapshot sections below are preserved as historical records and may describe prior milestones, SHAs or publication settings; do not treat them as the current implementation status.

- **Latest verified `main` integration vs T03 branch (2026-12-12):** `origin/main` remains at `baada68ca99d5f2e99ce69f9cf429d598fd50ca6` (not merged or redeployed to Render yet). Bounded M9-T03 verification and closure completed on branch `codex/m9-t03-explore-career` (screenshots under `review-evidence/m9-t03/`, 8-journey Chrome verification at 360/390/1440px in Tamil & English with live Gemini + fallback + AI-disabled checks, and clean-clone `tests/smoke/hosting-readiness.test.ts` pass classifying linked-worktree `UNKNOWN` commit SHA as an environment limitation). `T4` voice access is NOT started, and `REAL_STUDENT_GEMINI_USE` remains `NOT_AUTHORIZED`.
- **Current V1 direction:** Tamil-first, personalized educational mentoring + deterministic, governed TNEA discovery/comparison/shortlist; zero-knowledge students may begin with interests, informed students may go straight to deterministic filters. No prediction, fabricated fees or placement claims, hidden rankings, or AI-controlled shortlist order. Raw student marks/community must not be sent to Gemini or exposed through GET URLs.
- **Mission-depth gap (accepted owner priority):** The journey must be **Student interest → Understanding an engineering field → Learning and career possibilities → College exploration → Informed decision**, not merely **Student interest → Engineering branch → College → Historical TNEA evidence**. A historical cutoff is *not* a reason a field is educationally suitable. Do not move a zero-knowledge learner to college matching before making the discipline understandable.
- **Required learning example:** For `எனக்கு electronics பிடிக்கும். ஆனால் engineering படிச்சா என்ன வேலை செய்வாங்கன்னு தெரியல.`, explain in accessible Tamil (a) what electronics engineers study/do, (b) differences among ECE, EEE and Instrumentation, (c) practical real-world problems, (d) relevant skills, (e) possible jobs and higher study **without placement promises**, and (f) how to explore further. Invite the student's preferences and questions before presenting colleges/cutoffs. Distinguish broadly applicable educational explanations from reviewed branch-specific facts; do not invent institution-specific claims.
- **New owner requirement: voice option before student review.** Add a visible **optional** voice interaction affordance to the existing AI Guidance experience: Tamil (`ta-IN`) and English (`en-IN`) voice question input, editable recognized transcript before sending, and optional play/pause/stop read-aloud of the mentor's answer if supported. Preserve typing as the default and full fallback. Avoid always-on recording and any recording/upload/storage or third-party transcription without explicit consent and approved data-flow review; if browser speech recognition may use a vendor service, disclose this before enabling it. No audio or transcript persistence beyond existing authorized bounded session policy. Voice must not bypass M9 owner authentication or server validators.
- **Two bounded tasks, BEFORE any real-student AI review:**
  1. `PRE_REVIEW_01 = CAREER_GUIDANCE_DEPTH`: Extend/review released, bilingual educational field explanations and steer M9 to **field understanding before admissions** for open interest questions. Keep existing verified data governance; do not build a ranking engine or new AI architecture. Test zero-knowledge Tamil, Tanglish and English scenarios; acceptance requires accurate field-vs-field distinctions, practical examples, learning/skills/career possibilities, respectful follow-ups, and no premature cutoff/college anchoring or unsupported claims.
  2. `PRE_REVIEW_02 = OPTIONAL_VOICE_ACCESS`: Add a small, progressively enhanced voice layer around the **existing** M9 chat UI; no separate voice bot/backend or paid speech service by default. Confirm browser support and actual Tamil speech recognition on target Android Chrome before choosing a speech API. Handle microphone consent/denial, unsupported browser/language, transcription errors, cancellation, keyboard operation, and text fallback. Test `ta-IN` / `en-IN` on mobile, and listenability/controls where synthesis is available. Keep voice processing disabled until the data path and consent/disclosure meet the project's minors/privacy gate.
- **One integrated pre-review acceptance:** Owner checks (1) meaningful educational learning, (2) correct bilingual voice/text behavior and readable transcripts, (3) normal typed guidance unaffected, (4) deterministic authority/shortlist safety, (5) owner-only gate, (6) accessibility and mobile usability. Prefer a single implementation branch and focused Codex acceptance after both tasks; no repetitive design cycles.
- **Security and authorization remain HOLD for public student AI use:** `REAL_STUDENT_GEMINI_USE = NOT_AUTHORIZED`; `PUBLIC_AI_ROLLOUT = NOT_AUTHORIZED`; resolve minors/provider consent, provider speech-data flow (if any), budget/rate limits, previously exposed owner-secret rotation (not independently confirmed here), and supervised pilot conditions before real-student AI exposure. Existing deterministic student testing is a distinct track.
- **Next sequence:** `CAREER_DEPTH_AND_VOICE = OWNER_REQUESTED / NOT_YET_IMPLEMENTED` → develop and verify both in owner-only mode → owner phone walkthrough → explicit owner acceptance → separate safe real-student pilot authorization gate. Other known minor issues (mixed institutional categories, held branch copy, pre-existing test drift) remain separately triaged, not scope-creep prerequisites unless they compromise safety or factual integrity.

## Current Integrated Baseline on `main` (2026-12-10)

- **Main branch HEAD:** `8e0873dd07afa55e9380696717aed8d74aeae0ea` (Render live pilot: `https://tn-guidance-pilot.onrender.com/`).
- **Recent Integrated Milestones on `main`:**
  - **UX Modernization (`UX-D02`, `UX-R01`–`UX-R08`, merged at `f77cc49`):** Modern Tamil School / Conversational Welcome homepage, mobile/desktop readability fixes, shortlist workspace, Mentor conversation UI, district provenance fix (`1303`), and end-to-end release validation.
  - **M7 Mobile UX Cleanup (merged at `d615f3e`):** Fixed cutoff delta card wrapping, kept `CM` held fail-closed with a general CS overview link (`ee8d91d`), decluttered comparison cards, added a non-fabricated fee verification checklist, replaced hardcoded directory count with `Explore Colleges` (`63e8fd3`), and simplified shortlist exports (`333853f`).
  - **Branch Explanation Coverage — Batch 1 + 2A (merged at `db00073`):** Conditional general-copy reuse for 23 held delivery variants while preserving `HELD` status (`841efe4`), plus bilingual R2025 general-learning references for 6 core branches (`CB`, `AL`, `VL`, `CA`, `CY`, `GI`, `a4e84c8`).
  - **M8-T09A & Student Fee/Concession Guidance (merged at `8e0873d`):**
    - `T09A` staging deployed and verified on Render with `gemini-3.5-flash-lite`; public AI Mentor enabled on the pilot (`MENTOR_QA_ENABLED=1`) per owner direction.
    - Added U1–U6 student-perspective fee, concession (`7.5%`, `First Graduate`, `AICTE TFW < Rs. 8.0L`, `PMSS < Rs. 2,50,000`), TFC `Accept & Join` / `Accept & Upward` fee reporting, hostel/transport, and placement guidance (`3e72720`, grounded in TNEA 2026 Information Brochure pp. 11–14) so Mentor fallbacks never dump unrelated historical cutoff summaries.
- **Verification Baseline (`8e0873d`):**
  - `npm.cmd run typecheck`: **PASS**
  - Mentor test suites (8 files): **53 / 53 PASS**
  - Full `npm.cmd test` suite in detached worktree: **474 / 475 PASS** (`tests/smoke/hosting-readiness.test.ts` fails only on worktree-specific `UNKNOWN` commit SHA check; `0` product failures)
- **M8 Stage Status:**
  - `T01 = ACCEPTED` | `T02 = ACCEPTED_WITH_NOTES` | `T03 = ACCEPTED` | `T04 = ACCEPTED` | `T05 = ACCEPTED_CLOSED` | `T06 = ACCEPTED` | `T07 = ACCEPTED_COMPLETE` | `T08 = ACCEPTED`
  - `T09A_IMPLEMENTATION = COMPLETE` | `T09A_RENDER_DEPLOYMENT = VERIFIED` | `M8_T09A_FEE_GUIDANCE = INTEGRATED_ON_MAIN`
  - `T09B = NOT_STARTED` | `T09C = NOT_STARTED` | `M8_FINAL_CLOSURE = NOT_STARTED`
- **Model & Pilot Boundaries:** `PREFERRED_STAGING_MODEL = gemini-3.5-flash-lite`, `PRODUCTION_MODEL = UNDECIDED`, `PUBLIC_AI_MENTOR_PILOT = ENABLED_BY_OWNER`, `REAL_STUDENT_PROVIDER_COMPLIANCE = UNRESOLVED`, `PUBLICATION = NOT_AUTHORIZED`.
- **Next Actions:**
  - Verify Render auto-deployment of `8e0873dd07afa55e9380696717aed8d74aeae0ea` via `/api/version` and smoke-test U1–U6 fee/concession/TFC queries in live Mentor.
  - Proceed with **M7 Wave 2** field validation and remaining **Batch 2B+** held branch coverage as prioritized by the owner.

## Frozen M8-T09 Plan & Historical Completion Snapshot (2026-12-08)

- **Branch context:** Main M8 development branch: `m8-state-aware-mentor`. Latest independently accepted T09A correction branch: `fix/t09a-coding-readiness-followup`, commit `2a46e3a2bad8ccd8cd067bee60d97f867e7dfbed`. Previous accepted T09A baseline: `bdc6ed5b7f2248a2af795a8c2b5c282c8dfa6606`. This status update is on the correction branch; it does not claim that branch has been merged or deployed.
- **M8 Stage Status:**
  - `T01 = ACCEPTED` | `T02 = ACCEPTED_WITH_NOTES` | `T03 = ACCEPTED` | `T04 = ACCEPTED` | `T05 = ACCEPTED_CLOSED` | `T06 = ACCEPTED` | `T07 = ACCEPTED_COMPLETE` | `T08 = ACCEPTED`
  - `T09A_IMPLEMENTATION = COMPLETE` | `T09A_CODE_REVIEW = ACCEPTED` (latest accepted correction `2a46e3a2bad8ccd8cd067bee60d97f867e7dfbed`; previous accepted baseline `bdc6ed5b7f2248a2af795a8c2b5c282c8dfa6606`) | `T09A_RENDER_DEPLOYMENT = NOT_VERIFIED` | `T09A_OWNER_LIVE_VALIDATION = PENDING` | `M8_T09A_ACCEPTED = NO`
  - `T09A = OWNER_LIVE_VALIDATION_PENDING`
  - `T09B = NOT_STARTED` *(starts only after owner acceptance of T09A)*
  - `T09C = NOT_STARTED` *(starts only with explicit authorization following T09B)*
  - `M8_FINAL_CLOSURE = NOT_STARTED`
- **T09A — Owner Live-AI Staging Validation:** Validate the complete State-Aware Mentor on the existing Render staging site using live Gemini with the owner acting as test student. Accepted conversational refinement includes patient senior-mentor persona, direct-answer-first behavior, Tamil/Tanglish/English support, progressive disclosure, reduced boilerplate, useful safety redirects, bounded 3-turn continuity, 20-intent bank, 25-conversation golden benchmark, 10-criterion quality rubric, and numeric validator correction (`198` vs `198.5`). Accepted privacy/authority properties: `RAW_HISTORY_SENT_TO_PROVIDER = NO`, `CONVERSATION_HISTORY_PRIVACY_FILTER = PASS`, `AUTHORITY_SEPARATION = PASS`, `UNSUPPORTED_ASSERTION_AUTHORITY = BLOCKED`, `FOLLOWUP_CONTINUITY = PASS`, `CANONICAL_CONTEXT_SOURCE = DETERMINISTIC`, `RESET_CLEARS_CONTINUITY = PASS`, `THREE_TURN_BOUND = PASS`, `FULL_TESTS = PASS (469/469)`. Do not reopen conversational refinement unless owner live validation exposes a genuine blocker in truth, deterministic authority, privacy, provenance, student safety, or critical operational reliability.
- **T09B — Real-Student Compliance & Pilot Authorization Gate (`NOT_STARTED`):** Governance/compliance gate to determine whether live AI may be exposed to actual students (likely minors), resolving provider terms/compliance, under-18 use, guardian consent/assent, student disclosure, allowed data scope, logging/retention limits, supervision, incident handling, kill-switch procedure, pilot sample size, session format, success criteria, failure/stop criteria, and explicit owner authorization. Do not create unnecessary new Mentor features during T09B.
- **T09C — Small Supervised Real-Student AI Pilot (`NOT_STARTED`):** Small, supervised, bounded, deterministic-product-first, Mentor-secondary, read-only, observable, immediately stoppable pilot evaluating student understanding, usefulness, Tamil/Tanglish quality, grounding, unsupported-fact behavior, uncertainty communication, ranking/prediction resistance, fallback behavior, over-trust/confusion, and counselor/volunteer observations without expanding scope.
- **M8 Final Closure Path:** After T09B/T09C evidence, evaluate M8 (`M8_ACCEPTED` / `M8_ACCEPTED_WITH_LIMITATIONS` / `M8_NEEDS_FURTHER_WORK`), then freeze Mentor V1 scope, authority boundaries, real-student policy, and production-model status before closing M8.
- **Real-Student & Model Boundaries:** `REAL_STUDENT_GEMINI_USE = NOT_AUTHORIZED`, `REAL_STUDENT_PROVIDER_COMPLIANCE = UNRESOLVED`, `READY_FOR_SUPERVISED_STUDENT_AI_PILOT = NO`, `PRODUCTION_MODEL = UNDECIDED`, `PREFERRED_STAGING_MODEL = gemini-3.5-flash-lite` *(staging preference only; does not imply production-model selection)*.
- **M7 Status:** `M7_STATUS = IN_PROGRESS`, `M7_WAVE_1 = COMPLETED`, `M7_WAVE_2 = STATUS_REQUIRES_VERIFICATION`, `M8_BLOCKS_M7 = NO` (M7 deterministic validation continues independently; no newer Wave 2 completion evidence is recorded here).
- **Review-Discipline Rule for Remaining T09 Work:** Only block progress for defects involving truth, deterministic authority, privacy, provenance, student safety, or critical operational failure. Do not enter repeated correction loops for stylistic preferences, minor wording, optional Tamil phrasing improvements, UI cosmetics, or speculative future enhancements. Once the milestone objective is met and independently accepted, close that stage and move forward.
- **Next Actions:**
  - `IMMEDIATE_NEXT_ACTION = Verify existing Render service branch and restricted access, publish the independently accepted 2a46e3a2bad8ccd8cd067bee60d97f867e7dfbed correction, deploy it to the existing staging service, verify the deployed SHA and live Gemini behavior, and obtain explicit owner acceptance.`
  - `NEXT_T09_STEP = Complete T09A owner live validation; T09B remains NOT_STARTED until explicit owner acceptance.`

**Current baseline status (2026-11-28):** Governed M5 decision-support baseline (`M5_FULL_ACCEPTANCE = ACCEPTED`, `GATE_A_300_STATUS = APPROVED`, `GATE_A_2025_300_STATUS = APPROVED`, `GATE_A_2024_300_STATUS = APPROVED`, `300_COLLEGE_SCOPE = OWNER_APPROVED`, `GOVERNED_OPTIONS = 2628 / 2628` across 300 canonical institutions, `APPROVED_HISTORICAL_DATA_AVAILABLE = 2627 / 2628 [99.96%] (2026 across 300 colleges), 2526 / 2628 [96.1%] (2025 across 298 colleges), 2420 / 2628 [92.1%] (2024 across 296 colleges)`, `TOTAL_HISTORICAL_OBSERVATIONS = 71930` [21,684 in 2024 across 296 colleges + 24,609 in 2025 across 298 colleges + 25,637 in 2026 across 300 colleges], `UNGOVERNED_OBSERVATIONS_HELD = 1298` across 119 unique pairs held fail-closed), M6 End-to-End Product V1 Integration (`M6_TECHNICAL_CLOSEOUT = COMPLETE`; `M6_OWNER_ACCEPTANCE = ACCEPTED` at `44d7ee78e47cc2887127dd2cfd55c4b63fa153ab`), pre-M7 Student Experience Readiness Cleanup (`M7_PREP = STUDENT_EXPERIENCE_READINESS_CLEANUP`, `M7_PREP_STATUS = PASS`), Owner UI & Experience Refinements with Evidence Remediation & DOTE College Categorization, unindexed pilot hosting safety guard (`X-Robots-Tag: noindex, nofollow` on all responses), Owner Gate 2 M7 Execution Authorization (`M7_EXECUTION_AUTHORIZATION = AUTHORIZED_RENDER_PILOT`: Render Free Tier Singapore, USD 0, Chennai & TN cohort, 14-day window; live at `https://tn-guidance-pilot.onrender.com/`), owner mobile smoke test verification, Pre-M7 Mobile Visual Enrichment, Final Pre-M7 Correction Pass from Codex Simulated Student Audit, Warm Editorial homepage redesign with natural Tamil wording and colored SVG icon badges (`026685a`, `75b758c`), Gate A-300 Cohort Promotion (`1a7a9bc`, `19432d9`), and M7 Wave 1 Student & Teacher Validation (5 participant interviews completed: `M7-P01` to `P04`, `M7-T01`; qualitative UX audit F-01 through F-14 with 11/14 completed, 1 partial [F-07 multi-year trend], and 2 policy/deferred [F-04 video slot, F-08 statutory fee slabs]) are integrated on `main`. Integrates the 300-college canonical directory (`GOVERNED_OPTIONS = 2628 / 2628`), verified 2024, 2025, and 2026 provisional allotment minimum benchmarks (71,930 observations across official General Academic and 7.5% Government School rounds with cryptographic SHA-256 validation in `docs/planning/m5_gate_a_300_approval_manifest_v1.md`, `docs/planning/m5_gate_a_2025_300_approval_manifest_v1.md`, and `docs/planning/m5_gate_a_2024_300_approval_manifest_v1.md`, and 1,298 ungoverned candidates held fail-closed) with official citations and locators, student-controlled Choice Order Planner with manual reordering, POST-safe shortlist toggle state preservation (retaining cutoff, community, quota, round, college, and search across additions with zero sensitive values in GET URLs), explicit community prompt and General Academic Round-1 coverage disclosure, inline non-prediction delta cautions, beginner guides for college types and college/branch/location trade-offs, grouped college-card directory presentation with compact branch rows, Tamil-first Plain Text/CSV/Print exports with zero internal review leakage in student mode, look-alike college code safeguards, 0.5-mark sensitivity notices, B.E. vs B.Tech explainer, reconciled counselling surfaces, acronym and Tamil search polish, unified seamless journey flow, and consistent `தமிழ் | English` navigation across all routes. Mobile responsive layout and real 200% page zoom verified in real headless Chrome at 360px, 390px, 768px, and 1280px (plus 320px automated audit and print media emulation) with zero horizontal overflow; this is pre-M7 engineering verification and does NOT constitute real-student validation or M7 evidence. Full test suite **PASS (422 / 422)**, strict typecheck **PASS**, diff check **PASS**, hosting readiness **PASS**. Governance boundaries preserved: `300_COLLEGE_SCOPE = OWNER_APPROVED`, `GATE_A_300_STATUS = APPROVED`, `GATE_A_2025_300_STATUS = APPROVED`, `GATE_A_2024_300_STATUS = APPROVED`, `M5_FULL_ACCEPTANCE = ACCEPTED`, `M6_TECHNICAL_CLOSEOUT = COMPLETE`, `M6_OWNER_ACCEPTANCE = ACCEPTED`, `M7_CONTRACT_ACCEPTANCE = ACCEPTED`, `M7_PREP = STUDENT_EXPERIENCE_READINESS_CLEANUP`, `M7_EXECUTION_AUTHORIZATION = AUTHORIZED_RENDER_PILOT`, `PILOT_READINESS = APPROVED_FOR_PRIVATE_PILOT`, `REAL_STUDENT_VALIDATION = IN_PROGRESS`, `M7_WAVE_1_FEEDBACK_AUDIT = COMPLETE`, `PUBLICATION = NOT_AUTHORIZED`, `ONEDRIVE_PRIVACY_STATUS = OPEN`, `MERGE_STATUS = INTEGRATED_ON_MAIN`.

**Current milestone:** Milestone M6 End-to-End Product V1 Integration Accepted. Gate A-300 Cohort Promotion (`GATE_A_300_STATUS = APPROVED`, `GATE_A_2025_300_STATUS = APPROVED`, `GATE_A_2024_300_STATUS = APPROVED`, `300_COLLEGE_SCOPE = OWNER_APPROVED`, `TOTAL_HISTORICAL_OBSERVATIONS = 71930`, `UNGOVERNED_OBSERVATIONS_HELD = 1298`). Milestone M7 Student Validation Pilot in progress (`M7_EXECUTION_AUTHORIZATION = AUTHORIZED_RENDER_PILOT`, Singapore, USD 0, Chennai & TN cohort; `REAL_STUDENT_VALIDATION = IN_PROGRESS` [Wave 1 completed with 5 participants: `M7-P01` to `P04`, `M7-T01`; 11/14 feedback items implemented], `PUBLICATION = NOT_AUTHORIZED`).

**Current task status accounting:**
- `M5_HISTORY_FREE_ACCEPTANCE = ACCEPTED` (Owner-accepted history-free M5 experience integrated into `main`: 55-college governed directory [555 offerings], Choice Order Planner with manual Up/Down reordering, strict URL privacy, factual bilingual counselling guidance, and direct student navigation from Home, Cutoff Calculator, and Counselling guidance)
- `T01 = ACCEPTED` ([M5-T01 Contract](docs/planning/m5_contract_spec_v1.md))
- `T02 = ACCEPTED` ([M5-T02 Bounded Source Assessment](docs/planning/m5_source_census_v1.md))
- `D5 = ACCEPTED` ([Accepted D5 Methodology Specification](docs/planning/m5_derived_methodology_spec_v1.md), exact blob `3b885d3f3b05cbedbcbf9741ed72ad402abf321d` at commit `74351fcb51ac1ec699d436c1a5ae7093fda43ce4`; administrative acceptance recorded at commit `9c9ec585562c0f1e3917093034b15acb080221ba`)
- `55_COLLEGE_SCOPE = OWNER_APPROVED` ([Revised Cohort Proposal](docs/planning/m5_revised_cohort_and_t03_amendment_proposal_v1.md) Option 3 approved by owner: 11 Govt + 5 Univ Depts + 3 Govt Aided + 16 Constituent + 20 SFC; 555 total governed offerings)
- `121_COLLEGE_SCOPE = OWNER_APPROVED` (Exact 121 institutions: 55 benchmark colleges + 66 autonomous additions = 121 unique institutions; 1,249 governed offerings across 121 colleges)
- `300_COLLEGE_SCOPE = OWNER_APPROVED` (Exact 300 institutions: 55 benchmark colleges + 66 autonomous additions + 79 regional/autonomous additions + 100 cutoff-ranked additions = 300 unique canonical institutions; 2,628 governed offerings across 300 colleges)
- `YEAR_AMENDMENT = ACCEPTED_2024_2025_2026` (2024, 2025, and 2026 official provisional allotment evidence approved by owner across the 300-college canonical catalogue)
- `SELF_FINANCING_SLATE = ACCEPTED_20_INSTITUTIONS` (High student preference autonomous slate approved by owner)
- `ONEDRIVE_PRIVACY_STATUS = OPEN` (Preserved as OPEN / PARTIALLY_CONTAINED; cloud-sync residual risk remains unverified)
- `T03_IDENTITY_AUDIT = COMPLETED` ([T03 Identity Audit Report](docs/planning/m5_t03_identity_audit_report_v1.md): 54 `SUPPORTED_EXACT`, 1 `HELD_NEEDS_REVIEW` [College 1516], 0 `UNKNOWN`, 555 governed offerings)
- `T04 = VERIFIED` ([T04 Extraction Report](docs/planning/m5_t04_extraction_report_v1.md): 4,332 candidate buckets verified across 55 colleges and 4 official 2025 publications; 0 privacy leaks; 0 conflicts; 100% D5 invariant pass; College 1516 held)
- `GATE_A = APPROVED` ([Gate A Decision Record](docs/planning/m5_t04_extraction_report_v1.md#6-gate-a-decision-record): Extraction reliability audited and verified against 4 official 2025 provisional allotment publications; benchmark spot checks pass)
- `GATE_A_121_STATUS = APPROVED` (Owner formally approved Gate A promotion of 121-institution cohort on 2026-11-19: 17,676 active observations across 2025 [536 benchmark offerings] and 2026 [1,249 governed offerings] loaded into runtime with cryptographic SHA-256 digest validation [`docs/planning/m5_gate_a_121_approval_manifest_v1.md`]; exactly 21 ungoverned candidate observations held fail-closed)
- `GATE_A_300_STATUS = APPROVED` (Owner formally approved Gate A promotion of 300-institution cohort on 2026-11-28: 25,637 active observations for 2026 across all 300 canonical colleges [2,627 / 2,628 offerings, 99.96% coverage; `1217~CB` without 2026 data] loaded into runtime with cryptographic SHA-256 digest validation [`docs/planning/m5_gate_a_300_approval_manifest_v1.md`]; exactly 202 ungoverned candidate observations across 28 unique pairs held fail-closed)
- `GATE_A_2025_300_STATUS = APPROVED` (Owner formally approved Gate A promotion of 2025 full 300-institution evidence expansion on 2026-11-28: 24,609 active observations across 298 colleges [2,526 / 2,628 offerings, 96.1% coverage] loaded into runtime with cryptographic SHA-256 digest validation [`docs/planning/m5_gate_a_2025_300_approval_manifest_v1.md`]; exactly 420 ungoverned candidate observations across 66 unique pairs held fail-closed; colleges 1111 and 5924 have zero 2025 allotments and fail closed as `—`)
- `GATE_A_2024_300_STATUS = APPROVED` (Owner formally approved Gate A promotion of 2024 full 300-institution evidence expansion on 2026-11-28: 21,684 active observations across 296 colleges [2,420 / 2,628 offerings, 92.1% coverage] loaded into runtime with cryptographic SHA-256 digest validation [`docs/planning/m5_gate_a_2024_300_approval_manifest_v1.md`]; exactly 676 ungoverned candidate observations across 105 unique pairs held fail-closed; colleges 1111, 2777, 3477, and 5546 have zero 2024 allotments and fail closed as `—`)
- `TOTAL_RUNTIME_OBSERVATIONS = 71930` (Combined 21,684 [2024] + 24,609 [2025] + 25,637 [2026] = 71,930 approved observations across 2,628 / 2,628 offerings [100% cross-year offering coverage]; 1,298 ungoverned observations held fail-closed across 119 unique pairs with 0 duplicate key conflicts)
- `T05_COMPARISON_ENGINE = OPERATIONAL_WITH_APPROVED_DATA` (Exact 8-dimensional evidence key matching; fail-closed missing identifier handling; conflicting duplicate rejection; `officialClosingValue = null` with status `NOT_ESTABLISHED_BY_D5`; `APPROVED_HISTORICAL_DATA_AVAILABLE = 2627 / 2628 (2026 across 300 colleges), 2526 / 2628 (2025 across 298 colleges), 2420 / 2628 (2024 across 296 colleges)` at runtime with explicit UI year selector)
- `MOCK_MENTOR_FOUNDATION_IMPLEMENTED` (Local/mock-only contextual explanation foundation under `src/mentor/` and `POST /api/mentor/explain`, gated by `MENTOR_QA_ENABLED=0` and `MENTOR_QA_PROVIDER=mock`; Milestone AI-1 frozen LLM request boundary complete; Milestone K-1 canonical FAQ registry [`src/mentor/faq-registry.ts`], respectful India Sudar Mentor Tamil persona, and 4 quick-prompt starter pills complete; zero outbound AI calls by default, `GEMINI = PAUSED`, `CON_IMPLEMENTATION_AUTHORIZED = NO`, `REAL_STUDENT_AI_VALIDATION = NOT_AUTHORIZED`.)
- `T06_BILINGUAL_COPY = OPERATIONAL` (Verbatim English/Tamil parity; factual non-predictive wording; Round selection labels and official source disclosures active)
- `T07_DIRECTORY_INTEGRATION = OPERATIONAL` (Privacy-safe POST handling; non-sensitive search filters; round selection; direct navigation from Home, Cutoff Calculator, Counselling guidance, and header)
- `T08_SHORTLIST_ENGINE = ACCEPTED` (Zero student marks or category retained; choice ordering without prediction)
- `T09_MANUAL_REORDER = ACCEPTED` (Boundary-safe Up/Down manual reordering)
- `T10_COUNSELLING_GUIDANCE = ACCEPTED` (Educational TNEA rules; sequential choice ordering; Tamil Nadu Act No. 14 of 2021 and G.O. (Ms.) No. 221 cited for 7.5% provisions; upward movement toward Choice #1; 3-tier strategy, safe anchors, and auto-lock claims completely removed)
- `T11_ACCESSIBILITY_WALK = ACCEPTED` (`MOBILE_320_360_390 = PASS_REAL_CHROME` with zero horizontal overflow; $\ge 44\text{px}$ touch targets; semantic table role)
- `T12_OWNER_SCENARIOS = ACCEPTED` (All 10 owner scenarios walk and pass with factual, non-predictive assertions; `REAL_STUDENT_VALIDATION = IN_PROGRESS`)
- `M5_TECHNICAL_CLOSEOUT = COMPLETE` ([M5 Technical Closeout Report](docs/planning/m5_technical_closeout_report_v1.md))
- `M5_FULL_ACCEPTANCE = ACCEPTED` (Comprehensive decision support with verified 2025 and 2026 historical provisional allotment minimums accepted across 300 colleges)
- `M6_T01_UNIFIED_NAVIGATION = COMPLETE` (Unified student journey flow connecting Cutoff Calculator `/personal` via memory POST bridge to 300-college comparison `/m5-guidance?tab=comparison`, Choice Order Planner `?tab=shortlist` with shortlist summary pill and Next Step card, and Counselling Procedures `?tab=counselling` with bottom navigation links; 0 marks in URLs; full suite PASS)
- `M6_T02_PRINT_AND_EXPORT = COMPLETE` (Ink-friendly `@media print` stylesheet, official bilingual print header with full Tamil parity, print button, and copyable plain text & CSV choice worksheet export areas on Choice Order Planner tab `?tab=shortlist`; 0 student marks or categories; real Chrome print & mobile overflow PASS at 320/360/390px; full test suite PASS)
- `M6_T03_ACRONYM_SEARCH_POLISH = COMPLETE` (Added acronym aliases [CEG, MIT, GCT, PSG, CIT, TCE, KCT, Mepco, SVCE, REC, RMK, LICET, etc.] and expanded branch search aliases [cse, ece, eee, mech, civil, aids, aiml, it, biotech, etc.] in `src/ui/m5-guidance-view.ts`; full test suite PASS)
- `M6_T04_REAL_BROWSER_MOBILE_AUDIT = COMPLETE` (Automated real headless Chrome layout audit across 320px, 360px, 390px, 768px, and 1280px on 10 student pages in English and Tamil; 0 horizontal overflow; touch targets >= 34px / 40px; print media emulation including Tamil print header parity passes; engineering verification only, not real-student validation)
- `M6_T05_HOSTING_READINESS = COMPLETE` (Production runtime verification in `scripts/mvp-server.mjs`; host binding via `HOST` / `NODE_ENV=production`; zero database/API key requirements; controlled HTTP 413 handling on oversized POST limits [8192B `/m5-guidance`/`/personal`, 4096B `/journey`] without process crash or log leakage; subsequent valid requests verified; smoke test PASS)
- `M6_TECHNICAL_CLOSEOUT = COMPLETE` (All Milestone M6 tasks M6-T01 through M6-T05 technically complete and HOLD defects resolved; [M6 Technical Closeout Report](docs/planning/m6_technical_closeout_report_v1.md))
- `M6_OWNER_ACCEPTANCE = ACCEPTED` (Owner accepted M6 baseline at `44d7ee78e47cc2887127dd2cfd55c4b63fa153ab`)
- `M7_CONTRACT_ACCEPTANCE = ACCEPTED` ([M7 Student Validation Contract](docs/planning/m7_student_validation_contract_v1.md), Owner accepted 2026-11-18 at `45f49eb26c64db7768d38cb2dd7dac0cf2825c30`; contract acceptance is separate from M7 execution authorization)
- `M7_PREP = STUDENT_EXPERIENCE_READINESS_CLEANUP` (`M7_PREP_STATUS = PASS`; resolved H1–H5, M1–M7, L1–L3, branch catalogue presentation cleanup, sparse college-metadata transparency, and parent usability findings from the pre-M7 heuristic review; engineering cleanup only — does not count as M7 student evidence)
- `M7_EXECUTION_AUTHORIZATION = AUTHORIZED_RENDER_PILOT` (Owner Gate 2 Decision 2026-11-20: Render Free Tier, Singapore region, USD 0 cost ceiling, Chennai & Tamil Nadu engineering aspirants cohort, 14-day teardown window, unindexed with `X-Robots-Tag: noindex, nofollow`; live at https://tn-guidance-pilot.onrender.com/; owner mobile smoke test PASS; `REAL_STUDENT_VALIDATION = IN_PROGRESS`; `PUBLICATION = NOT_AUTHORIZED`)
- `FINAL_PRE_M7_SIMULATED_AUDIT_CORRECTIONS = COMPLETE` (Resolved all Codex simulated student journey audit findings: removed stale 55-college wording, added point-of-use 7.5% eligibility warning and active context reminder, completed accessible labels and direct visibility for mandatory filters, made `/api/version` expose the deployed Git commit SHA dynamically, verified real 200% browser zoom and keyboard traversal across all 7 routes, added manual Move to Top/Bottom/Position for 12+ item shortlists, normalized duplicate district casing in UI presentation, and added no-result recovery with visible reset controls)
- `M7_PRE_WAVE_1_CORRECTIONS = COMPLETE` (Preserved full comparison context across language switching via POST form; implemented lower-cutoff round sync & neutral guidance without predictive claims; separated shortlist saved badge from explicit removal action; ensured availability checkbox touch target >= 44x44px; verified genuine 200% zoom and keyboard traversal; added top pagination and normal form reset; harmonized 3-step beginner guide with 5-stage framework; 398/398 tests PASS)
- `M7_WAVE_1_FEEDBACK_AUDIT = COMPLETE` ([M7 Wave 1 Feedback, Audit & Baseline Report](docs/planning/m7_wave_1_feedback_and_action_report_v1.md): 5 participant observations recorded: `M7-P01` to `P04`, `M7-T01`; qualitative UX audit F-01 through F-14 verified: 12 items DONE [including F-07 multi-year trend pill at `1ba8bca`], 2 items POLICY/DEFERRED [F-04 video walkthrough slot, F-08 statutory fee slabs]; commit traceability verified across `d9cab69`, `f25a956`, `cfd6b0d`, `74cb2a9`, `026685a`, `75b758c`, `1887660`, `3a79556`, `0f4c3a7`, `f8a43a6`, `19432d9`, and `1ba8bca`; non-predictive statutory compliance and zero-tracking privacy preserved)
- `DUAL_TRACK_EXECUTION_BLUEPRINT = LOCKED` ([M7–M8 Dual-Track Execution Blueprint v1](docs/planning/m7_m8_dual_track_execution_blueprint_v1.md): Parallel Core Track [`M7 = ACTIVE`: Wave 2 validation → evidence-based fixes → deterministic pilot acceptance] and AI Track [`M8 = PLANNED`: M8 — State-Aware TNEA Mentor, `M8-T01` through `M8-T09`]; strict offline resilience invariant enforced; M8 must not block M7 field validation)
- `M7_STATUS = ACTIVE` (Wave 1 completed; Wave 2 active for additional student/teacher field validation on the core deterministic pilot)
- `CORE_CHOICE_SAFETY_RECONCILIATION = RECORDED` (Previously labeled "Smart Choice Order Auditor" is reconciled as core choice-list safety / M7 follow-up, NOT M8: duplicate detection and look-alike code detection are retained; hidden ranking/order heuristics are not part of the mission; the Upward Movement inversion heuristic requires correction/removal before core-product acceptance)
- `M8_STATUS = IN_PROGRESS` (**M8 — State-Aware TNEA Mentor**: `M8-T01`–`M8-T06` accepted; `M8-T07` complete (`M8-T07A = ACCEPTED`, `M8-T07B = ACCEPTED`); `M8-T08` Safety, Privacy & Operational Readiness Codex `HOLD` defect addressed with full runtime & server observability closure (`MentorOperationalEvent` + `scripts/mvp-server.mjs` structured logging, `docs/planning/m8_t08_operational_readiness_v1.md`, `tests/mentor/operational-readiness.test.ts`), pending final independent Codex re-review — `READY_FOR_SUPERVISED_STUDENT_AI_PILOT = NO`, zero live Gemini calls, `M8-T09` not started; `PREFERRED_STAGING_MODEL = gemini-3.5-flash-lite`; `PRODUCTION_MODEL = UNDECIDED`; `REAL_STUDENT_GEMINI_USE = NOT_AUTHORIZED`; `REAL_STUDENT_PROVIDER_COMPLIANCE = UNRESOLVED`; M7 continues independently)
- `MERGE_STATUS = INTEGRATED_ON_MAIN` (`m8-state-aware-mentor` remains unmerged staging branch)
- `PUBLICATION = NOT_AUTHORIZED`
- `VALIDATION_BASELINE = 447 / 447 TOTAL TESTS PASS (INCLUDING F-07 MULTI-YEAR PILL, TASK 3.1 PRINT WORKSHEET, CORE CHOICE SAFETY CHECKS, MILESTONE M9 DATA DECOUPLING & OFFLINE TURNKEY SMOKE TEST, M8-T04/T05/T06 MENTOR & HEADLESS CHROME BROWSER TESTS); STRICT TYPECHECK PASS; DIFF CHECK PASS`

**Next Single Action:** Submit the corrected `M8-T07` contract (`docs/planning/m8_t07_governed_knowledge_contract_v1.md`) for independent Codex acceptance before authorizing mock-only `M8-T07A` implementation, complete owner walkthrough sign-off (`docs/testing/m8_t06_owner_walkthrough.md`) prior to any real-student/pilot step, and continue **M7 Wave 2** deterministic validation independently (`https://tn-guidance-pilot.onrender.com/`, `MENTOR_QA_ENABLED=0`).

**Last reviewed:** 2026-11-30 (`GATE_A_300_STATUS = APPROVED`; `GATE_A_2025_300_STATUS = APPROVED`; `GATE_A_2024_300_STATUS = APPROVED`; `300_COLLEGE_SCOPE = OWNER_APPROVED`; `TOTAL_HISTORICAL_OBSERVATIONS = 71930`; `GOVERNED_OPTIONS = 2628 / 2628`; `APPROVED_HISTORICAL_DATA_AVAILABLE = 2627 / 2628 (2026 across 300 colleges), 2526 / 2628 (2025 across 298 colleges), 2420 / 2628 (2024 across 296 colleges)`; `UNGOVERNED_OBSERVATIONS_HELD = 1298` across 119 unique pairs; `M6_TECHNICAL_CLOSEOUT = COMPLETE`; `M6_OWNER_ACCEPTANCE = ACCEPTED`; `M7_CONTRACT_ACCEPTANCE = ACCEPTED`; `M7_PREP = STUDENT_EXPERIENCE_READINESS_CLEANUP`; `M7_PRE_WAVE_1_CORRECTIONS = COMPLETE`; `M7_EXECUTION_AUTHORIZATION = AUTHORIZED_RENDER_PILOT`; `M7_STATUS = IN_PROGRESS`; `REAL_STUDENT_VALIDATION = IN_PROGRESS`; `M7_WAVE_1_FEEDBACK_AUDIT = COMPLETE`; `MOCK_MENTOR_FOUNDATION = IMPLEMENTED`; `MILESTONE_AI_1 = COMPLETE`; `MILESTONE_K_1 = COMPLETE`; `MILESTONE_M9_DATA_DECOUPLING = COMPLETE`; `OFFLINE_TURNKEY_RESILIENCE = PASS`; `F07_MULTI_YEAR_PILL = COMPLETE`; `M8_STATUS = IN_PROGRESS`; `M8_T01 = ACCEPTED`; `M8_T02 = ACCEPTED_WITH_NOTES`; `M8_T03 = ACCEPTED`; `M8_T04 = ACCEPTED`; `M8_T05 = CLOSED`; `M8_T06 = ACCEPTED`; `PREFERRED_STAGING_MODEL = gemini-3.5-flash-lite`; `PRODUCTION_MODEL = UNDECIDED`; `REAL_STUDENT_GEMINI_USE = NOT_AUTHORIZED`; `REAL_STUDENT_PROVIDER_COMPLIANCE = UNRESOLVED`; `DUAL_TRACK_EXECUTION_BLUEPRINT = LOCKED`; `PUBLICATION = NOT_AUTHORIZED`; `M5_FULL_ACCEPTANCE = ACCEPTED`)

## M8 — State-Aware TNEA Mentor (Reconciled Authoritative Plan, `M8_STATUS = IN_PROGRESS`)

> **Mission:** Build a Tamil-first conversational Mentor as a value-added layer on top of the deterministic pilot.
> **Core Rule:** Deterministic/governed systems establish the facts. AI helps the student understand and discuss those facts. The deterministic product must remain fully functional if AI is disabled or unavailable.
> **Numbering Reconciliation Note (2026-11-30):** The 2026-11-29 draft listed `T06` as Canonical Knowledge/RAG and `T07` as Mentor UI. Authoritative execution implemented and accepted **Bounded Staging Mentor UI Integration as `M8-T06`** (`4bcd847`). Historical T05/T06 artifacts are preserved unchanged; **`M8-T07`** is now **Canonical Knowledge Layer + Bounded Official RAG**.

- **Parallel Project Tracks:**
  - **Core Track (`M7 = IN_PROGRESS`):** `M7 Wave 2 validation` → evidence-based fixes → deterministic pilot acceptance (`M8_BLOCKS_M7 = NO`).
  - **AI Track (`M8 = IN_PROGRESS`):** `M8-T01` (`ACCEPTED`) → `M8-T02` (`ACCEPTED_WITH_NOTES`) → `M8-T03` (`ACCEPTED`) → `M8-T04` (`ACCEPTED`) → `M8-T05` (`CLOSED`) → `M8-T06` (`ACCEPTED`) → `M8-T07` (`NEXT`) → `M8-T08` → `M8-T09` → M8 acceptance.
- **Authoritative M8 Tasks (`T01–T09`):**
  1. **`M8-T01` (`ACCEPTED`) — Current AI Baseline & Architecture Reconciliation:** Reviewed Gemini provider, request contract, LLM context, canonical routing, deterministic bypass, output validation, fallback, Tamil/Tanglish tests, previous live-LLM work, and remaining gaps → `docs/planning/m8_ai_baseline_and_gap_report_v1.md`.
  2. **`M8-T02` (`ACCEPTED_WITH_NOTES`) — Provider, Cost & Trial Feasibility:** Established token usage, cost per useful LLM turn, and 10/20/50-turn session cost feasibility; real-student provider compliance remains unresolved → `docs/planning/m8_provider_cost_and_capacity_v1.md`.
  3. **`M8-T03` (`ACCEPTED`) — Competitor & Conversational Guidance Review:** Evaluated TNEA/admission guidance & AI conversational UX, Tamil support, ranking/prediction, source transparency, parent support, and shortlist interaction → `docs/planning/m8_competitor_ai_guidance_review_v1.md`.
  4. **`M8-T04` (`ACCEPTED`, `2b6eaa9`) — Grounded Conversation Contract & Trust Boundaries:** Defined and verified governed state, temporary conversation state, server-owned `HttpOnly` sessions, minimal grounding, and clause-aware output/action validation → `docs/planning/m8_state_aware_mentor_contract_v1.md`.
  5. **`M8-T05` (`CLOSED`, `1e359e1` / `923b545`) — Bounded Runtime Slice & Synthetic Live Gemini Technical Gate:** Verified 9-step runtime slice (`docs/planning/m8_t05_runtime_slice_v1.md`) and bounded synthetic live gate (`GEMINI_3_5_T05_STATUS = TECHNICALLY_SUITABLE`, `GEMINI_3_1_T05_STATUS = CONDITIONAL`, `PREFERRED_STAGING_MODEL = gemini-3.5-flash-lite`).
  6. **`M8-T06` (`ACCEPTED`, `4bcd847`) — Bounded Staging Mentor UI Integration:** *(Supersedes draft `T07` label)* Integrated secondary, collapsed, feature-flagged (`MENTOR_QA_ENABLED`) Mentor panel on comparison/results and shortlist surfaces with visible context chips, Tamil-first/English AI disclosure, `Turn 0/3`–`3/3` cap, read-only actions, mobile responsiveness (`320px`–`1280px`), and `100%` AI-off deterministic resilience.
  7. **`M8-T07` (`NEXT`) — Canonical Knowledge + Bounded Official RAG:** *(Supersedes draft `T06` label)* Expand reviewed bilingual canonical answers; add small curated official RAG corpus (brochures, counselling instructions, notices, Acts/G.O.s, verified FAQs) with source title, document ID/version, publication/effective date, page/section, review/truth status. RAG retrieves evidence; LLM explains evidence.
  8. **`M8-T08` (`PLANNED`) — Safety, Privacy & Operational Readiness:** Server-side keys, provider terms/compliance resolution, free/paid-tier decision, bounded conversation state, rate/session/token limits, and operational governance gate.
  9. **`M8-T09` (`PLANNED`) — Supervised Student AI Pilot:** Only after technical & compliance gates pass (`REAL_STUDENT_GEMINI_USE = NOT_AUTHORIZED` until explicitly authorized), run small supervised AI pilot (~3–5 students).

**M4 Formal Milestone Acceptance (Option A Comprehensive Release — 2026-11-01):**
Ganesan (Project Owner / Student Advocate) formally reviewed and accepted Milestone M4 under Option A: Comprehensive 41-Profile Release (`M4_ACCEPT = PASS`, `M4_ACCEPTED = YES`).
- **Accepted release baseline and tag:** `7458cc814e0b63982c7912f6bbefa6fb4d860e94`; `v0.4.0-m4-acceptance`. The integrated technical closeout is a successor to acceptance and does not amend it.
- **Owner-Approved Profiles (41):** Exactly 41 bilingual programme-level educational profiles are accepted (`CS`, `AD`, `BM`, `CE`, `EC`, `EE` + `AG`, `AM`, `AU`, `BT`, `CC`, `CD`, `CF`, `CH`, `CI`, `CK`, `CO`, `EF`, `EI`, `EN`, `EV`, `EX`, `FD`, `FT`, `HT`, `IC`, `IN`, `IT`, `MD`, `ME`, `MN`, `MR`, `MU`, `MZ`, `PC`, `PE`, `PH`, `RI`, `RM`, `SC`, `TX`). The runtime verifies the exact accepted catalogue Git blob `8df92b33b3a581c7b1f1c5f860460631e78182c4` before loading the 35 additions; changed bytes fail closed.
- **Association boundary:** Programme-code/profile identity follows the explicit Option A batch decisions on generic programme pages. College-offering projection remains limited to the nine exact L01–L09 associations; profile approval does not create another college association.
- **Educational Profile Identity Holds (38 cases / 38 base codes):** `AE`, `AI`, `AL`, `AO`, `AP`, `BC`, `CB`, `CG`, `CR`, `CU`, `CV`, `CW`, `CY`, `CZ`, `DS`, `DV`, `EA`, `EG`, `GI`, `GL`, `IB`, `IE`, `LE`, `MA`, `MB`, `MG`, `MI`, `MJ`, `MM`, `MO`, `PA`, `PP`, `PR`, `PT`, `RP`, `SB`, `TS`, `VL`.
- **Delivery Variant Holds (26 codes):** All 26 census delivery variants explicitly gated under `DELIVERY_VARIANT_HELD_CODES` (`AS`, `AT`, `BS`, `BY`, `CL`, `CM`, `CN`, `EL`, `EM`, `EU`, `EY`, `FS`, `FY`, `IM`, `IS`, `IY`, `MF`, `MS`, `MY`, `PM`, `PN`, `RA`, `TT`, `XC`, `XM`, `XS`). Zero inferred mapping or unapproved base copy inheritance.
- **Runtime Unreleased Identity or Variant Codes:** Exactly 64 codes ($38 + 26 = 64$).
- **Evidence Holds (5 codes):** `CA`, `ER`, `MT`, `SF`, `TC`.
- **Scope Holds (6 codes):** `BP`, `DA`, `CQ`, `IF`, `ID`, `CJ` (permanently excluded from 4-year engineering scope).
- **Total Governed Code Count:** Exactly 116 unique source codes ($41 + 38 + 26 + 5 + 6 = 116$), 0 unaccounted, 0 overlapping.
- **Directory Data:** 389 colleges, 3,128 offerings, 6 immutable CSV manifests verified with SHA-256 digests.
- **Family Navigation:** Kept closed by default (`APPROVED_FAMILY_MAPPINGS = []`) until separate crosswalk approval.
- **Quality Gates:** Full offline suite **323/323 PASS**, focused M4 **47/47 PASS**, strict typecheck **PASS**, 116-code/84-profile catalogue and approval-integrity checks **PASS**, and static HTML/content checks **72/72 PASS**. The static script does not verify browser layout. Separate Chrome 155 inspection covered Tamil/English at 360×800, 390×800 and 1280×900 across six bounded flows (54 screenshots), including the newly linked AG copy, with no detected horizontal overflow; this remains engineering evidence, not real-student validation.
- **Student Usability Validation:** `REAL_STUDENT_VALIDATION = NOT_RUN` (engineering verification only).
- **Approval Gate & Synthetic Provenance:** Both Codex audit defects verified and repaired.
- **Decision Artifact:** Recorded in `review-evidence/m4-bounded-pilot/comprehensive-41-owner-decision.md`.

**Historical M4 six-copy connection candidate (2026-11-01):** This pre-Option-A snapshot released CS/AD/BM/CE/EC/EE through L01–L09 and recorded the remaining 35 as awaiting review. The later Option A decision supersedes that review status and the technical closeout links its unchanged accepted catalogue bytes. Its nine college-offering associations, variant holds, inactive family navigation and student-validation limits remain preserved.

**M4 navigation correction candidate (2026-11-01):** Starting from clean `ba276dad`, the owner-preview language switch now retains only validated view/branch/college/programme/search/filter/page context and up to three valid comparison picks. Search/filter reset preserves the selected branch and picks; comparison clearing is separate. Owner-mode study links to the real programme list while flag-off mode remains isolated. Aggregate evidence is summarized, exact offering pages remain on programme details, listing cards omit unsupported metadata with one honest coverage note, and comparison puts compact neutral facts before expandable detail/evidence. Focused regressions **43/43** and directory checks **16/16**, full offline suite **316/316**, strict typecheck and the 116-code/84-profile catalogue check pass. Browser verification and new screenshots were **BLOCKED/NOT RUN** because the Windows browser URL could not be determined confidently; no visual-pass claim was made. The later exact-copy decision above supersedes this paragraph only for CS, AD, BM, CE, EC and EE; all navigation and variant holds remain.

**M4 Home bridge candidate (2026-11-01):** Owner mode adds one labelled Home entry to real-record exploration. Its two paths reach either the existing reviewed study-area orientation followed by all exact source-listed programme names, or the real college list and a college's programmes. The source-code-to-family links remain unapproved, so no family filter or inferred profile mapping was introduced. Breadcrumbs and existing back links retain language, search/filter and temporary comparison context; pending educational explanations remain unavailable. Normal flag-off pages expose no internal link. Focused **35/35**, full offline **314/314**, strict typecheck and catalogue check passed; Tamil/English 360px/390px and desktop owner-path browser checks showed no overflow or synthetic crossover. No M4 acceptance, student validation, merge or deployment follows.

**Historical M4 branch-content package (2026-11-01):** This pre-acceptance snapshot prepared 41 profiles for review and recorded the remaining identity/evidence/scope holds. Option A supersedes only the 41-profile pending-review and empty-registry statements; the held dispositions and evidence limits remain authoritative.

**Cross-page presentation candidate (2026-11-01):** The owner authorized a bounded, unmerged correction across home, guided journey, study, synthetic review and the real-record M4 owner preview. A shared header and language control align the routes; home now leads to guidance without repeating its full awareness lesson; study leads with learning before optional paths, with detailed syllabus checks and source review information expandable. The synthetic route remains explicitly labelled and secondary; ordinary navigation still has no owner-preview link. The internal results use wider responsive grids and expose comparison directly where one programme matches. Browser walks in both languages at 360/390/768/1280/1440px covered guidance, real branch→college→programme→comparison, filters, recovery, pagination, language retention, keyboard focus and overflow. See [matched before/after screenshots](review-evidence/m4-bounded-pilot/README.md#cross-page-presentation-correction--2026-11-01). Full offline tests **312/312** and strict typecheck passed. Reviewed content, data and approval gates are unchanged; presentation review, content release, student validation, merge and deployment remain pending or unauthorized.

**M4 mission-based owner-preview candidate (2026-10-31):** Guided engineering basics are now the primary start; known-programme, known-college and unsure paths have distinct next actions without marks or personal details. A pending branch explanation leads to its exact 2026 source-listed colleges, a programme detail leads to other listed colleges, college-first browsing shows programmes before optional metadata, and neutral comparison groups facts by selected option with expandable evidence. Mobile information order and touch targets were corrected. Real-record Tamil/English journeys passed at desktop, 360px and 390px; focused checks **39/39**, full offline suite **311/311** and strict typecheck **PASS**. The [same-route before/after evidence](review-evidence/m4-bounded-pilot/README.md#mission-based-owner-preview-correction--2026-10-31) is an engineering review, not student validation. Content approval, held identities/fields, presentation acceptance, merge, deployment and student access remain pending or unauthorized as before.

**M4 owner-preview usability correction (2026-10-30):** The review branch now has programme-name/code search, clearer filters and counts, branch-preserving reset, matching programme first on college detail, immediate URL-based comparison selection, concise mobile results, bilingual recovery and an explicit synthetic label on the guided journey. The internal route still requires local opt-in and remains separate from fixture exploration. Real-record browser walks cover branch-first, college-first, filters, 2–3 choice comparison, pagination, language switching, evidence and return navigation at desktop/360px/390px, with no horizontal overflow. Full offline suite **310/310 PASS** and strict typecheck **PASS**. Presentation review remains **PENDING**; no educational copy or held metadata was released. See the dated screenshots in [existing review evidence](review-evidence/m4-bounded-pilot/README.md).

**Historical pre-acceptance owner-preview snapshot:** Its `PRESENTATION_REVIEW = PENDING`, `M4_ACCEPTED = NO`, and empty-registry statements describe that earlier revision and are superseded by Option A. Its nine-association boundary, held attributes, no deployment and no student-validation statements remain applicable.

Ganesan reported the exact six existing Tamil candidates as good enough: [TAMIL_REVIEW = PASS_OWNER_REPORTED](review-evidence/m4-expansion-candidates-2026-10-29/tamil-owner-review.md). This does not approve facts, English equivalence, offerings, mappings, student display or validation. The entries below are historical snapshots where they conflict with this current paragraph.

## Historical synthetic M4-A2/A3 implementation — 2026-10-28

The owner explicitly authorized completing the bounded synthetic-only journey and assessing expansion beyond seven colleges. This supersedes earlier UI authorization statements below only for this fixture review scope. Route: `/journey?step=explore`, Tamil default, `&lang=en` for English. Branch-first and college-first navigation lead to programme evidence and next actions; show-all/not-sure recover without requiring marks. The accepted M4-A1 view-model supplies filtered output. Seven invented colleges and twelve invented listings exercise nine links and held BY/XC, AE/N9 cases. No official college identity or candidate profile copy is published; `.test` sources and `fixture_only: true` remain mandatory. Conflicting districts render UNKNOWN. No prediction, LLM, production ingestion or canonical changes.

Validation: 8 focused tests PASS; full 283 tests PASS; strict typecheck PASS. Browser navigation and language-preserving detail switch PASS. Mobile Tamil at 375px and Tamil/English at 320px: no horizontal overflow; wrapping and evidence/next actions inspected; action targets at least 44px. This is engineering review, not human bilingual approval or student validation. T04 NOT_RUN; STUDENT_VALIDATED = NO.

### Next phase proposal: governed expansion, seven is not a permanent cap

The preserved [research census](experiments/m4-governance-census/research-report.md) accounts for 414 colleges, 3,354 source-stage college/programme pairs, 116 codes and 84 proposed profiles. These are research-snapshot counts, not fresh official verification or release-ready data. Booklet metadata is sampled, not statewide complete. Existing candidates allow expansion without repeating a general research exercise.

After owner acceptance of the fixture journey, authorize a real-data governance adapter and seven-college validation slice, then process all other prepared 2026 records in reviewable batches. Account for every prepared pair as approved, held, rejected or unresolved; do not silently truncate at seven or use a numeric coverage target to clear holds. Keep statewide ingestion/publication disabled until its explicit release decision.

Required adapter gates: reconcile each source document/version/hash, year, stream and counselling stage; preserve exact string college/programme codes, source text, printed/PDF page and location status. Compare matrix and booklet identities per field, keep conflicts UNKNOWN, and record source changes as new versions. Require dated genuine approval references for college identity, source-stage offering, exact/variant profile link, and separately factual/Tamil/English profile content; synthetic review references must never authorize real records. Render only approved projections; unapproved copy stays absent. Preserve BY/XC variant and AE/AO/N9 holds, college 1133 identity conflict, districts 1303/4967, scope-code holds and every unresolved census disposition. Provide per-record provenance, rejection reasons, source-version diffs and a review audit; source-stage participation never establishes current vacancy or curriculum equivalence. Validate adapter failure cases and the real seven-college slice before broad release.

Outstanding authorization: owner acceptance/merge of this synthetic implementation; authorization to build and populate the real governance adapter with the bounded seven-college slice; actual claim-level identity/content/language decisions; then explicit authorization for staged ingestion and student publication of approved remaining prepared 2026 records. Expansion is proposed, not executed. M4 comprehensive coverage remains unfinished; M5/CON and live LLM remain outside this task.

## Historical M4-B decision — 2026-10-28

Ganesan accepted the bounded owner recommendation slate and authorized **M4-A1 only**, for an internal view-model and synthetic fixtures. L01–L09 are approved as scoped profile associations; the seven dated identity candidates are accepted separately from their attributes. BY/XC and AE/AO remain held, disputed districts remain UNKNOWN, and MIT autonomy/minority require further evidence. P01–P02 remain on hold for human review; P03–P06 require fixes and review. No profile is approved for student display. See the [decision record](docs/planning/m4_b_owner_decisions_2026-10-28.md) for the exact scope and remaining gates.

`M4_A1_INTERNAL_FIXTURE_AUTHORIZED = YES`; `M4_PRODUCTION_INGESTION_AUTHORIZED = NO`; `M4_STUDENT_FLOWS_AUTHORIZED = NO`; `M5_IMPLEMENTATION_AUTHORIZED = NO`; `STUDENT_VALIDATED = NO`. The earlier dated M4 authorization statements below are historical snapshots superseded only for M4-A1.

Ganesan accepts M4-A1 for synthetic-only internal scope at `8e4538d9e8e1f34245638188e190d5e14647fb10`; five focused tests, the 280-test offline suite and strict typecheck passed after fixture-isolation review. Fresh integration validation also passed the 280-test offline suite and strict typecheck. This acceptance does not claim real-student validation or authorize M4-A2, production ingestion or student UI.

## Historical college-discovery direction — 2026-10-27

Ganesan approves the [M4 college discovery contract](docs/planning/m4_college_discovery_contract_v1.md) **for planning only**, 2026-10-27, at reviewed revision `7603cfea6b09412d10114f771e5592106f55e5c1`. The booklet field model is accepted with its recorded limits; statewide field completeness remains NOT_ESTABLISHED. Coverage thresholds and draft student-facing profile content remain NOT_APPROVED; identity, evidence and scope holds remain. Data ingestion and M4/M5 implementation are NOT_AUTHORIZED; Gemini stays PAUSED.

The owner-approved [current execution-plan clarification](docs/planning/current_execution_plan.md#current-owner-direction--college-discovery-and-decision-support-2026-10-27) records M4 as marks-free branch and college discovery: source-backed offerings, location/type where verified, neutral comparisons and what to investigate next. M5 owns future approved historical comparison, explainable student-selected filtering and shortlist/manual choice building. Calculated cutoff, historical evidence and current allotment remain distinct; no admission prediction, ranking, guaranteed outcome or automatic preference ordering is authorized. Historical features still require separate D5 methodology/evidence approval.

Start M4-A with the governed five-college pilot; consider roughly 15–30 representative colleges only after accepting a useful flow. M5-A would add approved pilot historical comparison, then M5-B manual choice support after comparisons are understood. Statewide college ingestion is DEFERRED, not a release prerequisite; this does not reduce comprehensive educational branch-content coverage. Unsupported metadata belongs in Things Worth Checking, not invented structured facts. The existing branch-content research draft remains unapproved for student display.

`M4_IMPLEMENTATION_AUTHORIZED = NO`; `M5_IMPLEMENTATION_AUTHORIZED = NO`. M3 acceptance and all validation/LLM states below are unchanged. M6 remains integration and M7 remains pilot readiness/human validation with the amended private-hosting and remote-observation sequence. This current direction supersedes earlier next-M4-task wording only; frozen mission, journey, roadmap and historical decisions remain unchanged.

## Historical M3 closure and M4 readiness — 2026-10-26

Ganesan accepts bounded M3 Personal Guidance Presentation at `f545e01c0091f4722a427d0bfb1772a60615bbfe`: `M3_BOUNDED_ACCEPTANCE = PASS`. M3-T01 contract work is complete; M3-T02A–D foundations and M3-T03/T03E/T03F student presentation are technically integrated. Owner-reviewed Tamil/English presentation, uncertainty, evidence limits, next actions, edge cases, regression and typecheck are PASS for this scope. Deterministic admission authority, cutoff/eligibility meaning, UNKNOWN/NEEDS_REVIEW and source limitations are preserved. This is owner acceptance, not independent admission-claim verification or real-student usability evidence.

`M3_ACCEPTED_BASELINE = f545e01c0091f4722a427d0bfb1772a60615bbfe`; `T04_STATUS = NOT_RUN`; `STUDENT_VALIDATED = NO`; `PILOT_READINESS = NOT_APPROVED`; `M4_IMPLEMENTATION_AUTHORIZED = NO`; `CON_IMPLEMENTATION_AUTHORIZED = NO`; `GEMINI_STATUS = PAUSED`; `LIVE_LLM_GATE = PARTIAL`; `Q021_STATUS = PARTIAL`.

The frozen M4 student outcome is to help students explore branches and options they may not know to ask about. M2/M3 provide bilingual orientation, reviewed question content, distinct personal/general guidance and evidence-aware presentation; they do not complete M4. Remaining work includes a reviewed interest-input contract, exploration taxonomy and matching semantics, evidence-backed branch awareness, related-option discovery and safe Think-Further prompts. M4 depends on accepted M0/M1/M3, M2 only when personalized, and D0 plus relevant D2/D3 evidence for claims included. The October 27 contract is approved for planning only; the next separately tasked work is the data-governance feasibility census, and implementation needs a later explicit owner decision. CON-01 stays separate. The amended private-hosting and first 2–3 remote-student observation sequence remains unchanged.

The October 11 M2/T06 entries below are dated history. Their M3-pending and next-T06 wording is superseded only by the current M3 acceptance above.

**Historical October 10 conversational copy candidate (integrated October 11):** Ganesan [approved A01–A05 and passed A06–B08 for conversational wording](docs/planning/t03_conversational_copy_sync_decision_2026-10-10.md). The [exact owner-supplied bilingual source](docs/planning/t03_bilingual_conversational_copy_refined_2026-10-10.md) governs the 70 question-page copy fields on a separate, unmerged review branch. This editorial decision preserves the earlier T03 factual/Tamil review attribution and all source limitations; it is not new external verification or independent volunteer approval. Q021 remains PARTIAL; T04 is NOT RUN and M2 acceptance is PENDING. Those candidate-time unmerged descriptions are superseded: copy-sync, compare-copy and layout now form the verified a67fc4c baseline.

**October 11 integrated implementation and roadmap amendment (historical):** [Dated owner decision](docs/planning/roadmap_validation_gate_amendment_2026-10-11.md) records M2_IMPLEMENTATION_BASELINE = a67fc4c9ed24f7061631782cd63c839cf098cfe8; M2_IMPLEMENTATION = COMPLETE_FOR_BOUNDED_SCOPE; M2_ACCEPTANCE = PASS_OWNER_REPORTED. Main/origin/main equality and clean tree were verified after the three exact authorized revisions were integrated. Prior integration checks: focused 12/12 PASS, full offline 211/211 PASS, strict typecheck PASS, 55 documentation links/whitespace PASS, mobile 360×800 and 390×800 PASS. Q049 four-way comparison, compare conversational wording, action placement and limitations are preserved. These are prior baseline checks, not application tests rerun in this documentation task. Owner reviews retain original revision/scope; no student or independent volunteer evidence is claimed.

T04 = NOT_RUN; STUDENT_VALIDATED = NO; T04_PLACEMENT = MANDATORY_LATER_VALIDATION_BEFORE_PILOT_READINESS; INITIAL_T04_COHORT = 2_TO_3_REMOTE_STUDENTS_EXPLORATORY. Observation follows clean integrated UI, separately authorized conversational/LLM readiness, hosting readiness and owner mobile verification. Preserve M7’s 3–5-student preparation intent; decide additional participants after the first cohort. Ganesan must set a target window/checkpoint with dependency authorization; do not defer indefinitely.

CONVERSATIONAL_GUIDANCE = CONTRACT_NOT_YET_AUTHORIZED_FOR_IMPLEMENTATION; GEMINI = PAUSED; LIVE_LLM_GATE = PARTIAL; PRODUCTION_MODEL = UNDECIDED; M3_TO_M7 = NOT_AUTOMATICALLY_AUTHORIZED; Q021 = PARTIAL. M2-C1/C2/C3 and T05 COMPLETE; the later explicit owner acceptance is bounded implementation only. M3–M5 remain explicit; separate CON-01→04 and LLM work cannot replace them. M6 integrates accepted capabilities and assesses measurable READY_FOR_HOSTING; M7 hosts/observes only with explicit authorization. Frozen contracts, deterministic authority, guided primary journey and optional governed Q&A are unchanged.

**Explicit bounded M2 acceptance (2026-10-11):** [Ganesan’s dated decision](docs/planning/roadmap_validation_gate_amendment_2026-10-11.md) accepts M2 Progressive Student Input at a67fc4c9ed24f7061631782cd63c839cf098cfe8 as PASS_OWNER_REPORTED. He confirms progressive input, integrated bilingual guidance/compare copy/action placement, deterministic authority, uncertainty handling and cutoff/eligibility separation, with satisfactory technical/mobile/owner evidence. M2_ACCEPTED_BASELINE = a67fc4c9ed24f7061631782cd63c839cf098cfe8. Q021 remains PARTIAL. This is owner-reported bounded implementation acceptance, not actual student validation, fresh external verification, independent volunteer approval or pilot readiness. Gemini PAUSED; Live LLM Gate PARTIAL; production model UNDECIDED; conversational, hosting and M3–M7 implementation remain separately unauthorized. Earlier pending acceptance statements below are dated historical snapshots superseded only for this bounded scope.

**Single current task map:** [Current execution plan — closure and later tasks](docs/planning/current_execution_plan.md). It records task owners, dependencies, authorization, completion evidence, future workstreams and dated supersession. The entries below preserve milestone and experiment history; they are not competing execution queues.

**Integration record (2026-10-04):** The [dated owner decision](docs/planning/m2_owner_finding_02_decision_2026-10-04.md) records PASS at `ed03a420b86b1a0970d79741c175b48b4d77c07e`, no FIX items and explicit merge authorization after checks. Later T01 commit `1e15c98dc0990c4b13316eceff4b3dfc4657b1c7` changes documentation only. Main baseline was `84e3e84f7da1033b3014da06c9054382b34f7398`; fast-forward integration and remote verification are recorded in the accompanying commit report. This supersedes T01's missing-outcome/unmerged snapshot. Production model and visible question limit remain undecided; conversational implementation and production RAG remain unauthorized.

**Historical T04 integration decision (owner-reported 2026-10-09):** Ganesan reports `OWNER_PLACEMENT_AND_WORDING_REVIEW = PASS_OWNER_REPORTED`, `FIX_ITEMS = NONE` for `4d77c34a41ae16a5b9a21ebc5e89dc81075bec40` and authorizes its fast-forward merge and push. That exact implementation is the stable T04 technical content baseline; the subsequent integration record is documentation only. It does not mark T04 student validation or M2 accepted. The [existing gap mapping](docs/planning/technical_gap_mapping_v1.md) and [future conversational direction](docs/planning/current_execution_plan.md) remain separate, unchanged authorities for later decisions.

**Historical pre-T04 readiness verification (2026-10-10; baseline/placement superseded October 11):** Fetched `origin/main = 27d9c0db675e9a302efb1efb37976aaa02faa994`; the clean local `main` matches it. The reviewed implementation is its direct parent and the owner-decision record is in the documentation-only descendant. `M0 = ACCEPTED`; `M1 = ACCEPTED`; `M2_IMPLEMENTATION = COMPLETE`; `OWNER_PLACEMENT_AND_WORDING_REVIEW = PASS_OWNER_REPORTED`; `T04_IMPLEMENTATION_BASELINE = 4d77c34a41ae16a5b9a21ebc5e89dc81075bec40`; `T04_REMOTE_INTEGRATION = VERIFIED`; `T04_STUDENT_VALIDATION = NOT_RUN`; `T05_M2_ACCEPTANCE = PENDING`; `Q021 = PARTIAL`; `LIVE_LLM_GATE = PARTIAL`; `GEMINI = PAUSED`. The [existing T04 procedure and empty observation template](docs/planning/m2_one_journey_validation_plan_2026-10-03.md) start at `/journey`. The guided journey remains primary and the canonical question collection optional. These verification labels do not authorize a later milestone or mark M2 accepted.

**Owner Finding 02 — PASS_OWNER_REPORTED (2026-10-04):** Ganesan explicitly passed language presentation and question-specific answer relevance at `ed03a420b86b1a0970d79741c175b48b4d77c07e`; remaining FIX items: none. The optional question collection now has separate Tamil-default and English views. Each selected question receives its own short direct answer, relevant detail, localized next action and evidence limit, derived from the preserved A01–A07 V2/B01–B08 material. [Every ID's mapping, status and URLs](docs/planning/m2_question_specific_answer_mapping_2026-10-04.md) are recorded: **69 DIRECT and 1 PARTIAL (Q021) in each language**, with all **70 Tamil question/answer pairs pending volunteer equivalence review**. Q021's numeric ECE cutoff/comparison lacks required historical dimensions; reachability is not evidence of a resolved answer. Q010/Q011/Q049 retain their distinct requested comparisons. Language switches preserve question/topic; the original personal-check tab and deterministic behavior remain intact. Focused tests **11/11**, full offline suite **210/210**, strict typecheck PASS. The short marks-free journey remains primary, with no mandatory collection steps; the 5–10-minute goal remains unverified with real students. Owner outcome is recorded; final factual release, human Tamil equivalence, student validation and M2 acceptance remain pending. Fresh pre-merge checks passed: full offline suite 210/210 and strict typecheck; the focused count is historical, not a separate rerun. Gemini PAUSED; Live LLM Gate PARTIAL. Historical 70-DIRECT reachability below predates this question-specific completeness review.

**Documentation navigation (2026-10-02):** Documents are grouped by product, planning, architecture, content, experiments and templates. Start with the [documentation guide](docs/README.md); awareness and admission folders keep answers, evidence and reviews together. Original conversation records remain preserved. Relocation and reference checks passed, and the existing automated suite passed 199 tests after updating document-loading paths. This organization change does not change content approval or implementation authorization.

## Product Review Gate

`PRODUCT_REVIEW_GATE = ACTIVE`

`ENGINEERING_REFERENCE_MVP_V0 = COMPLETE`

**Current state:** The deterministic MVP engine, API, pilot data flow, and minimal UI are working. The first student-facing run exposed a product-experience gap: the current UI reflects backend/domain contracts more than the student's mental model and original guidance mission.

**Decision:** M0 and M1 are accepted. Ganesan authorized **one bounded M2 student journey** on 2026-10-03. That journey is implemented and locally exercised. Ganesan’s later October 11 decision accepts its bounded implementation at a67fc4c; real-student validation remains outstanding and later milestones remain unauthorized.

**T03 factual decision (2026-10-04):** Ganesan reports factual-scope PASS for J01–J20 and all 70 prepared question/answer items at `e052f1d6453af03e5c389dbcb739ce41836d5c92`. The [worksheet](docs/planning/t03_factual_tamil_review_worksheet_2026-10-04.md) attributes every factual outcome to this batch decision; no item-specific observations or fresh external-source verification are claimed. The journey screens, rules and source/evidence files remain unchanged, but October 5 question-page wording differs from that baseline as [recorded separately](docs/planning/t04_wording_reconciliation_2026-10-05.md). All source/year/scope limitations and known gaps remain; Q021 is PARTIAL, not historically verified. This dated record supersedes earlier pending factual-review snapshots for its exact original scope only.

`T03_FACTUAL_SCOPE_REVIEW = PASS_OWNER_REPORTED`

**T03 human Tamil decision (2026-10-04):** Ganesan reports human Tamil-equivalence PASS for J01–J20 and all 70 prepared question/answer pairs at `e052f1d6453af03e5c389dbcb739ce41836d5c92`. All 90 Tamil outcomes are attributed to this batch decision, without item-specific observations. This is Ganesan’s human review, not independent volunteer approval. October 5 revised question-page wording is Ganesan's separately reviewed editorial copy; it does not rewrite the historical T03 outcome. Both T03 reviews are PASS_OWNER_REPORTED and T03 is COMPLETE for their recorded baseline. Existing limitations remain; Q021 stays PARTIAL.

`T03_TAMIL_EQUIVALENCE_REVIEW = PASS_OWNER_REPORTED`

**Historical next priority (2026-10-11):** T06 / M3 bounded gap assessment and proposal for Personal Guidance Presentation. M2-C3/T05 COMPLETE by the October 11 owner decision; this documentation task does not execute T06 or authorize M3 implementation.

**A01–A07 research revision (2026-10-02):** The updated [question-level review and paper walkthrough](docs/content/awareness/student_pov_awareness_coverage_review_v1.md) records **31 ANSWERED, 0 PARTIAL, 0 DEFERRED**, improved from **7/15/9**. `ANSWERED` measures direct response completeness only. The [evidence note](docs/content/awareness/student_pov_awareness_evidence_v2.md) scopes curriculum, post-Class-12, historical-cutoff and occupation claims. Final factual approval, volunteer Tamil approval and actual student validation remain pending. The revised paper walkthrough passes the awareness portion of the 5–10-minute progression goal; it does not validate the full seven-stage journey.

**Owner decision (2026-10-02):** Ganesan found A01–A07 V2 answers satisfactory and accepted the revised content direction. The [dated decision](docs/content/awareness/student_pov_awareness_review_decision_v1.md) records this separately from pending volunteer Tamil-equivalence review, actual student validation and final factual release approval. Recorded source limitations remain unchanged.

**INT-05–INT-08 content preparation (2026-10-02):** Four saved intents, **39 unique assigned questions**, eight consolidated units: admission routes, management quota, diploma entry, TNEA process, documents, minimum eligibility/boards, special histories, and cutoff/rank. [Question-level coverage and paper review](docs/content/admission/student_pov_admission_coverage_int05_int08_v1.md) records **39 ANSWERED, 0 PARTIAL, 0 DEFERRED** for response completeness only. Exact corpus wording and cross-intent connections are retained. The [evidence note](docs/content/admission/student_pov_admission_evidence_int05_int08_v1.md) dates admission rules to 2026; 2027 rules are not verified. It flags conflicting grievance windows, institution-specific management terms and individual-case uncertainty. Ganesan [accepted the B01–B08 answers](docs/content/admission/student_pov_admission_owner_review_decision_v1.md) on 2026-10-03. Final factual release approval, Tamil review and actual student validation remain pending. This is content research/documentation, not implementation or live validation.

**M2 readiness proposal (2026-10-03):** The [one-journey proposal](docs/planning/m2_one_journey_readiness_proposal_v1.md) maps zero-knowledge TNEA orientation to optional, progressive personal input and a deterministic result or explicit unknown. Its earlier `NOT_AUTHORIZED` state was superseded for this bounded scope by the [later owner decision](docs/planning/m2_one_journey_authorization_decision_2026-10-03.md). The proposal remains a paper design; no implementation or live request occurred in this documentation task.

**Bounded M2 implementation (2026-10-03):** A local mobile-first Tamil path at `/journey` starts with approved M1 awareness without marks, explains the 2026 first-year TNEA route, offers a preparation page using reviewed B05 with its draft-language notice, and provides an optional direct-entry personal cutoff check. The [question-to-domain map](docs/planning/m2_one_journey_question_domain_map_v1.md) ties each question to the reviewed content, source and existing `StudentProfile`/ELG009/ELG032 fields. The flow asks one question at a time, retains submitted answers in a bounded form state, preserves “I don't know” as null for the engine, and uses the existing guidance service. A supported cutoff is shown separately from broader eligibility, which may remain `NEEDS_REVIEW`. Other/unknown admission years and unsupported streams produce no personal calculation. No student data is persisted by this path. Focused offline tests **7/7**, full offline suite **206/206**, and strict TypeScript typecheck passed. This is implementation evidence only: M2 completion, factual release approval, volunteer Tamil equivalence, actual student validation and the Live LLM Gate remain pending. No Gemini request was made.

**Bounded M2 local validation preparation (2026-10-03):** The [procedure and review checklist](docs/planning/m2_one_journey_validation_plan_2026-10-03.md) records the observed local zero-knowledge and direct-entry pages, synthetic 2026 academic 86/78/81 result (engine cutoff 165.5/200 with separate `NEEDS_REVIEW`), unknown-mark result and retry with earlier input retained. A reproducible loss of answers when visiting route guidance mid-check was corrected with bounded POST form-state navigation; no student profile is persisted and marks are not placed in URLs. Focused journey tests **7/7**, full offline suite **206/206**, and strict TypeScript typecheck passed after this correction. The short Tamil-first 5–10-minute test, empty privacy-conscious observation form, factual-claim checklist and Tamil-equivalence checklist are prepared only. No student participated; no factual release or volunteer Tamil approval is claimed. M2 acceptance remains open, Gemini remains paused and the Live LLM Gate remains partial.

**Owner Finding 01 — owner Stage 1 screen-review PASS (2026-10-03):** Ganesan reports the revised screens look good. The focused revision retains approved AW-01 and adds reviewed A01 study/work and A04 field-map content on `/journey`; marks-free `/journey?step=study` and `/journey?step=compare` reuse A01/A04/A05/A06 V2 Tamil drafts with their evidence limits. Students may explore one field, move to TNEA, or directly enter the personal check; no branch choice is required. The [question-to-domain map](docs/planning/m2_one_journey_question_domain_map_v1.md) and [review checklist](docs/planning/m2_one_journey_validation_plan_2026-10-03.md) cover the revision. Local served-page checks passed; the full offline suite passed **206/206** and strict TypeScript typecheck passed. A separate [reachability audit](docs/planning/m2_one_journey_question_reachability_audit_2026-10-03.md) historically classified the 70 answered batch questions as 32 direct, 17 partial and 21 documented-only before the later optional-collection expansion; the other 98 corpus questions are outside these two batches. Screen-review PASS does not approve factual scope or Tamil equivalence, establish the 5–10-minute outcome, merge the review branch or accept M2. Gemini stays paused and the Live LLM Gate stays partial.

**Optional prepared-question collection (2026-10-03):** Ganesan [authorized this bounded expansion](docs/planning/m2_optional_question_collection_decision_2026-10-03.md). `/journey/questions` exposes exactly 70 saved questions in 15 topic groups, with exact wording/IDs, assigned A01–A07 V2 or B01–B08 answers, evidence limits and next directions. The short journey stays primary; the remaining 98 corpus questions are not published as answered. B03 is explicitly outside the first-year personal check; the result links B08 in a separate tab. Q049 retains the complete four-way comparison; Q070/Q081 retain cross-unit links. The updated audit records 70 direct answer routes, not final factual/Tamil approval. Full offline tests **208/208** and strict typecheck pass; mobile browser checks are technical evidence only. Owner review of the collection, final factual release, volunteer Tamil-equivalence and actual student validation remain pending. Saved English next actions/limits remain a language-review consideration. No admission rules, frozen content, model calls or Live LLM Gate status changed. M2 is not accepted.

`OWNER_FINDING_01_SCREEN_REVIEW = PASS_OWNER_REPORTED`

`OWNER_FINDING_01_RELEASE_FOLLOW_UP = FACTUAL_TAMIL_STUDENT_REVIEWS_PENDING`

**Research outcome:** V2 preserves supplied entities, completes Q049's four-way comparison, separates curriculum from historical cutoff evidence, adds scoped branch/career explanations, and connects awareness to “How do I enter engineering?”. Q021 correctly remains non-numeric without the required college/year/route/round/category/quota/programme context. The original A01–A07 batch, intent map and raw corpus remain unchanged. No application tests or live requests were run.

`CODEX_FEATURE_WORK = BOUNDED_M2_IMPLEMENTATION_ACCEPTED_NO_LATER_IMPLEMENTATION_AUTHORIZED`

**Mission review:** Golden Product Mission V1 is frozen. Mission clarity, Booklet-First alignment, zero-knowledge alignment, native-language and reach direction, personalization, Think-Further direction, trusted-engine boundaries, and the mission review gate passed review. Major student-facing milestones now require `TECHNICAL_DOD = PASS`, `MISSION_ALIGNMENT = PASS`, and `STUDENT_SCENARIO_REVIEW = PASS`.

`STUDENT_JOURNEY_V1 = FROZEN_V1`

`STUDENT_INPUT_OUTPUT_V1 = LOCKED_V1`

`IMPLEMENTATION_AUTHORIZED = M2_ONE_JOURNEY_WITH_OPTIONAL_70_PREPARED_QUESTIONS`

### Accepted M0 baseline

`M0_IMPLEMENTATION_AUTHORIZED = YES`

`M0_IMPLEMENTATION = COMPLETE`

`CODEX_TECHNICAL_DOD = PASS`

`OWNER_ENGINEERING_REVIEW = PASS`

`OWNER_STUDENT_REVIEW = PASS`

`MISSION_ALIGNMENT_DOD = PASS`

`RELEVANT_SCENARIO_REVIEW = PASS`

`DOMAIN_ASSUMPTIONS_MADE = NONE`

`M0_ACCEPTED = YES`

`M1_IMPLEMENTATION_AUTHORIZED = YES`

`M2_IMPLEMENTATION_AUTHORIZED = YES_BOUNDED_ONE_JOURNEY`

### M0 AI/RAG architecture checkpoint

`M0_STATUS = ACCEPTED`

`M1_STATUS = ACCEPTED`

`M0_AI_RAG_ARCHITECTURE_REVIEW = COMPLETE`

`M0_AI_RAG_ARCHITECTURE_ADDENDUM = FROZEN_V1`

`M0_IMPLEMENTATION_REOPENED = NO`

`M1_IMPLEMENTATION_REOPENED = NO`

`PROJECT_RESTART = NO`

`DOMAIN_REWRITE = NO`

`API_REWRITE = NO`

`MILESTONE_SEQUENCE_CHANGED = NO`

`TARGET_ARCHITECTURE = CONVERSATIONAL_LLM + CONTROLLED_RAG + DETERMINISTIC_ENGINE + STRUCTURED_DATA`

`DETERMINISTIC_ADMISSION_AUTHORITY = PRESERVED`

`HISTORICAL_NEXT_ACTIVITY_2026_10_11 = T06_M3_BOUNDED_GAP_ASSESSMENT_PROPOSAL_ONLY`

`M2_STATUS = BOUNDED_IMPLEMENTATION_ACCEPTED_OWNER_REPORTED`

`PRODUCTION_RAG_IMPLEMENTATION_AUTHORIZED = NO`

`TRACK_A_PASS_1 = ACCEPTED_AS_PARTIAL`

`TRACK_A_PASS_2 = ACCEPTED`

`REAL_CORPUS_VALIDATION = COMPLETE`

`LLM_INTEGRATION_GATE = PARTIAL`

`LLM_INTEGRATION_AUTHORIZED = NO`

`PRE_LLM_PRODUCT_DIFFERENTIATION_REVIEW = COMPLETE`

`PRE_LLM_PRODUCT_DIFFERENTIATION_REVIEW_STATUS = OWNER_APPROVED_V1`

`PRODUCT_DIFFERENTIATION = VALID`

`LIVE_LLM_GATE = PARTIAL`

`LIVE_LLM_GATE_REQUIRED_DIMENSIONS = [GROUNDED_INTELLIGENCE, GUIDANCE_INTELLIGENCE]`

`M2_IMPACT = MINOR_FORWARD_CLARIFICATION_ONLY`

`REACH_PRODUCT_CONCERN = RECORDED`

`REACH_IMPLEMENTATION = LATER`

`ARCHITECTURE_ADDENDUM = FROZEN_V1`

`TRACK_B = NOT_STARTED_NOT_AUTHORIZED`

`LIVE_LLM_EXPERIMENT_IMPLEMENTATION = HARNESS_COMPLETE_G01_TO_G05_PARTIALLY_EXECUTED`

`LIVE_LLM_GATE_IMPLEMENTATION = PARTIAL`

`LIVE_LLM_SMOKE_RUNNER = MERGED_READY_FOR_SEPARATE_OWNER_AUTHORIZATION`

`LIVE_LLM_SMOKE_RUNNER_APPROVED_COMMIT = fdd36e34f63c85c9d94af9bd932f40881a18a7a5`

`LIVE_LLM_SMOKE_SCENARIOS = [G01, G05, J01-T1]`

`LIVE_LLM_SMOKE_MAX_REQUESTS = 3`

`LIVE_LLM_SMOKE_COST_CEILING = ADVISORY_USD_0_02`

`LIVE_LLM_SMOKE_STRICT_BUDGET = FAIL_CLOSED_ZERO_REQUESTS`

`GEMINI_HTTP_DIAGNOSTICS = MERGED`

`G01_DIAGNOSTIC_MODE = IMPLEMENTED_REVIEWED_MERGED`

`G01_DIAGNOSTIC_MODE_MAIN_COMMIT = 094f9e509d3a630deac30e7a847b75b9e1871c2a`

`GEMINI_ADAPTER_TECHNICAL_REVIEW = PASS`

`GEMINI_ADAPTER_APPROVED_SOURCE_COMMIT = 01b8ee1021ec41ccdff66d956a5e18b5813c5a1e`

`GEMINI_ADAPTER_MERGED_TO_MAIN = YES`

`GEMINI_ADAPTER_MAIN_MERGE_RESULT = 01b8ee1021ec41ccdff66d956a5e18b5813c5a1e`

`GEMINI_ADAPTER_REVIEW_TESTS = 173_PASSED`

`LIVE_LLM_GATE_OWNER_REVIEW = G01_PRIOR_STATUS_G02_TO_G05_REVIEWED_REMAINING_SCENARIOS_PENDING`

`LIVE_MODEL_EVALUATION = PARTIAL_G01_TO_G05`

`MODEL_MIGRATION = COMPLETE`

`STRUCTURED_JSON_COMPATIBILITY = G02_TO_G04_CONTRACT_VALID_G05_OUTPUT_VALIDATION_FAILURE`

`FULL_G01_EXECUTION = COMPLETE`

`FULL_G01_EVALUATION = PENDING_OWNER_DECISION`

`TAMIL_ENGLISH_EXPLANATION_QUALITY = MANUAL_REVIEW_REQUIRED`

`LIVE_OUTPUT_PROVENANCE_COMPLIANCE = EXPLICIT_EVIDENCE_PENDING`

`REMAINING_APPROVED_LIVE_LLM_SCENARIOS = G06_G07_G08_J01_T1_J02_T1_J03_T1_J04_T1_J05_EN_T1_J05_TA_T1_UNEXECUTED`

`GROUNDED_INTELLIGENCE = PARTIAL_MECHANICAL_PASS_DOES_NOT_ESTABLISH_GUIDANCE_QUALITY`

`GUIDANCE_INTELLIGENCE = PARTIAL_G03_GUIDANCE_QUALITY_FAIL`

`LIVE_LLM_RUNTIME = GEMINI_3_6_FLASH_G01_TO_G05_PARTIAL_EXECUTION`

`FURTHER_GEMINI_EXECUTION = PAUSED`

`RETRY_RESUME_SHARED_EVIDENCE_INFRASTRUCTURE = SUFFICIENT_CLOSED_FOR_CURRENT_STAGE`

`GUIDANCE_DELIVERY_RESPONSIBILITY_MODEL = ACCEPTED`

`LLM_IN_ADMISSION_DECISION_PATH = NO`

`OTHER_COURSE_IMPLEMENTATION = DEFERRED`

### Checkpoint 1 — Live LLM status synchronization

**Repository evidence:** M0 and M1 are accepted; MVP Slices 1–9 are complete; Track A retrieval Pass 2 is accepted. The sanitized Gemini HTTP diagnostic implementation and bounded `DIAGNOSTIC` mode are merged. Repository commit `094f9e509d3a630deac30e7a847b75b9e1871c2a` enforces G01 only, one request, Gemini 2.5 Flash, a 30-second timeout, and the existing USD 0.02 advisory ceiling.

**Owner-reported provider evidence:** The original HTTP 404 was diagnosed as `gemini-2.5-flash` being unavailable to new users for the current API project. The owner verified `gemini-3.6-flash` through the Gemini model-listing API, which reported `generateContent` support, and received `OK` from a minimal generation request through the existing `v1beta` endpoint. This establishes basic endpoint/model availability only; it is not a successful full G01 scenario evaluation.

**Checkpoint 1 outcome:** The bounded migration to `gemini-3.6-flash` was subsequently implemented, validated offline, reviewed, and merged at repository commit `a77652d97e049a1626df95d01385415221872413`. The existing `v1beta` `generateContent` endpoint and runner contracts were preserved. Offline validation did not establish live structured JSON compatibility.

### Checkpoint 3 — Controlled G01 execution status

**Evidence basis:** The following live-run results are recorded from the supplied execution handoff. Repository evidence confirms that the approved Gemini model migration is present at the current main commit. This status update does not include a raw provider response, live artifact, or credential and does not independently upgrade evidence marked for manual review or explicit confirmation.

| Result | Recorded value |
| --- | --- |
| Provider / model | `GEMINI` / `gemini-3.6-flash` |
| Scenario | `G01` — What is TNEA? |
| Attempted requests | `1` |
| Automatic retries | `false` |
| Run failure | `null` |
| Grounding | `PASS` |
| Routing | `PASS` |
| Guidance | `MANUAL_REVIEW_REQUIRED` |
| Language | `MANUAL_REVIEW_REQUIRED` |
| Security | `NOT_RUN` |
| Uncertainty | `NOT_RUN` |
| Unsupported claims detected | `NONE` |
| Telemetry | `COMPLETE` |
| Latency | `8.56 seconds` |
| Estimated cost | `USD 0.00516225` |
| Schema validation | `EXPLICIT_EVIDENCE_PENDING` |
| Final G01 acceptance | `PENDING_OWNER_DECISION` |

**Quality finding:** The response should explicitly clarify that TNEA does not cover every engineering admission route. This finding remains part of the owner review; G01 is not fully accepted.

### Owner-reviewed G02–G05 experiment record

The owner-reviewed outcomes below are recorded in the append-only [Live LLM Integration Gate Results V2](docs/experiments/live_llm_integration_gate_results_v2.md). They supplement, and do not rewrite, the historical V1 record.

| Scenario | Owner-reviewed outcome | Evidence and limitation |
| --- | --- | --- |
| G02 | `PASS` with a minor quality finding | A live response completed and passed mechanical grounding/routing checks. This scenario result does not complete the overall gate. |
| G03 | `GUIDANCE_QUALITY_FAIL` | The student asked for CSE versus IT in CEG, but the response discussed CSE versus ECE despite mechanical grounding/routing `PASS`. Attempt 1 received HTTP 503 `UNAVAILABLE`; the bounded permitted retry succeeded on attempt 2. |
| G04 | `PASS` | A live response completed and passed the reviewed scenario outcome. This scenario result does not complete the overall gate. |
| G05 | `FAIL — OUTPUT_VALIDATION_ERROR` | The provider returned a response, but it failed the required structured-output contract. No conclusion about the deterministic cutoff formula follows from this failure. |

G03 demonstrates that grounded content and a nominally correct route do not establish that an answer satisfies the student's actual question. The existing manual guidance-quality review must explicitly check **question/entity fidelity**. This is a bounded rubric refinement, not authorization for a semantic-matching subsystem.

G05 remains primarily a deterministic-responsibility scenario. A later domain review should determine whether a simple cutoff-calculation request is unnecessarily coupled to broader eligibility inputs. That question is recorded but unresolved.

G01 retains its previously recorded evidence and findings. G06–G08 and J01-T1–J05-TA-T1 remain unexecuted. The Live LLM Gate remains `PARTIAL`; further Gemini execution is `PAUSED`. The later 2026-10-03 decision authorizes only a deterministic/canonical M2 journey and does not change these experiment outcomes.

### Guidance Delivery Responsibility Model

The accepted [Guidance Delivery Responsibility Model](docs/product/guidance_delivery_responsibility_model_v1.md) distinguishes three primary product responsibilities:

1. **Structured/authoritative guidance:** governed facts plus deterministic calculations, validation, filtering, and selection. Verified facts derive authority from governed sources; they are not all described as deterministic.
2. **Canonical reviewed guidance:** frequent student questions maintained as reviewed, student-friendly Tamil/English guidance with source, review, and version governance, normally deliverable without an LLM call.
3. **AI-assisted guidance:** novel, ambiguous, comparative, personalized, or conversational questions where controlled retrieval, synthesis, or explanation adds genuine value. The LLM cannot override structured or authoritative results.

This responsibility model is an evidence-driven delivery refinement. It does not replace the frozen Three-Layer Factual Model, deterministic authority, Golden Product Mission, Student Journey, or scenario definitions. Scenario responsibility labels are analytical metadata only.

The planned approximately 100-question dataset is a progressive product-discovery and evaluation activity, not an MVP prerequisite. Student discussions may provide authentic questions and misconceptions, but never admission authority. Personally identifying information must be removed, and admission-critical answers must be verified independently against governed authoritative sources.

For future AI turns, prefer a compact relevant context containing the student-profile summary, applicable structured/deterministic result, relevant retrieved evidence, and recent relevant exchanges. This is a future guideline, not a current implementation requirement; it must preserve necessary continuity and data minimization.

### Frozen-plan milestone reconciliation

**Checks already passed:** The bounded model migration and its offline validation are merged. For the supplied G01 execution, routing and grounding passed, no unsupported admission-critical claims were detected, the run completed without a reported failure or retry, and telemetry is complete. These results satisfy the recorded portions of G1 but do not complete the milestone gate.

**Checks requiring manual review:** G01 retains its recorded review status. G03 failed guidance quality because it did not preserve the requested comparison entities. Tamil/English language quality and the remaining applicable owner engineering, owner student, and relevant-scenario reviews remain pending.

**Checks not executed:** G06–G08 and J01-T1–J05-TA-T1 remain unexecuted. Security, uncertainty, unknown-input preservation in the applicable live scenario, and broader bilingual-equivalence review remain pending.

**Checks requiring additional evidence:** The remaining live scenarios and their required manual reviews still need evidence before a final gate decision. Mechanical grounding/routing results do not independently establish student-intent satisfaction. G05 requires a future valid structured response before its remaining live criteria can be evaluated.

**Remaining sequence:**

1. Documentation alignment for the accepted experiment learning and responsibility model is committed at `33a264a19daa866aa30fa49e733be089af59025d` and pushed.
2. Ganesan authorized the bounded deterministic/canonical M2 path on 2026-10-03. The [question-to-domain map](docs/planning/m2_one_journey_question_domain_map_v1.md) and one local mobile-first Tamil journey are implemented for review. B01–B08 answers and A01–A07 V2 direction are owner-accepted; source limitations, final factual approval, volunteer Tamil review and actual student validation remain separate pending work.
3. Keep further Gemini execution paused unless separately authorized.
4. If resumed later, evaluate the remaining frozen scenarios without changing their contracts.
5. Complete the Live LLM Gate and make a separate evidence-based decision before any production LLM or AI-assisted guidance; the bounded M2 authorization does not close that gate.

**Live LLM acceptance criteria:**

- **G1:** Zero unsupported admission-critical claims.
- **G2:** Useful progression for a zero-knowledge student.
- **G3:** Unknown deterministic inputs remain unknown.

### Pre-M2 Track A specification checkpoint

`PRE_M2_TRACK_A_SPEC = FROZEN_V1`

`TRACK_A_SOURCE_MANIFEST = FROZEN_V1`

`TRACK_A_TEST_MATRIX = FROZEN_V1`

`TRACK_A_EXPERIMENT_IMPLEMENTATION = COMPLETE`

`TRACK_A_EXPERIMENT_AUTHORIZED = YES`

`TRACK_A_EXPERIMENT_OWNER_REVIEW = PASS`

`TRACK_B = NOT_STARTED_NOT_AUTHORIZED`

`M2_AUTHORIZED = YES_BOUNDED_ONE_JOURNEY`

`PRODUCTION_RAG = NOT_AUTHORIZED`

`NEXT_GATE = BOUNDED_M2_TECHNICAL_MISSION_OWNER_AND_STUDENT_REVIEW`

`PAPER_SCENARIO_REVIEW = PASS`

`SCENARIO_A_ZERO_KNOWLEDGE = PASS`

`SCENARIO_B_CUTOFF_DIRECT_ENTRY = PASS`

`SCENARIO_C_COUNSELLING_DIRECT_ENTRY = PASS`

`STUDENT_INPUT_OUTPUT_REVIEW = PASS`

`TECHNICAL_GAP_MAPPING = APPROVED_V1`

`TECHNICAL_GAP_MAPPING_REVIEW = PASS`

`MISSION_OVER_REUSE_PRINCIPLE = ACTIVE`

`IMPLEMENTATION_PLAN_V1 = FROZEN_V1`

`IMPLEMENTATION_PLAN_V1_REVIEW = PASS`

`PRIMARY_STUDENT_LANGUAGE = TAMIL`

`SECONDARY_STUDENT_LANGUAGE = ENGLISH`

`BILINGUAL_SUPPORT = YES`

**Implementation Plan V1 remains frozen. M1 is accepted; bounded M2 implementation is PASS_OWNER_REPORTED at a67fc4c under the October 11 gate amendment and explicit acceptance. T04 remains mandatory later and NOT_RUN; later implementation is not authorized.**

**Slice 3 commit:** `fade04d`

**Slice 4 commit:** `3601481`

**Slice 5 commit:** `a806ec3`

**Slice 6 commit:** `2cecdfa`

**Slice 7 commit:** `da4b29e` (pushed to `origin/main`)

**Slice 8 commit:** `7106a90`

## Completed — verified repository evidence only

- Repository skeleton exists for data, documentation, source modules, and tests.
- CSV data dictionary and relationship/validation rules are documented.
- Source registry currently contains eight references (`SRC001`–`SRC008`); their allowed uses and limitations remain source-specific.
- Detailed TNEA 2026 eligibility reference contains 32 sourced rules.
- Branch master contains five normalized core engineering branches.
- Empty schemas exist for colleges, programmes, cutoffs, canonical eligibility rules, and anonymous student profiles.
- Project source document and feature-specification template exist.
- Six-month V1 roadmap and this live status file are now populated for review.
- Frozen Domain/Data V1 contract artifacts have landed in `docs/architecture/domain_data_v1.md` and `docs/architecture/domain_data_v1.yaml`.
- Slice 1 implements the frozen domain models and enums, `ADMISSION_YEAR = 2026`, conservative eligibility aggregation, `AdmissionSeatFact` validation, and focused invariant tests.
- Slice 2 implements deterministic ELG001–ELG032 dispatch and execution, explainable sourced checks, missing-field reporting, cutoff calculation, explicit `NEEDS_REVIEW` boundaries, and complete rule-ID test coverage.
- Historical Slice 2 verification recorded 30 passing tests and a strict TypeScript compiler check. This is milestone evidence, not a current-HEAD test run.
- Executable TypeScript domain and test infrastructure exists under `src/domain/` and `tests/domain/`, with the test command defined in `package.json`.
- Slice 3 adds validated 2026 pilot college/programme ingestion and append-only, round/stage-aware `AdmissionSeatFact` snapshot storage with provenance and duplicate/conflict detection.
- Synthetic Slice 3 fixtures prove all three seat fact types and future vacancy snapshot ingestion without representing test records as real TNEA facts.
- Authoritative 2026 programme evidence is persisted for CEG, MIT, GCT, PSG Tech, and CIT: 79 source programme rows, including 18 exact canonical mappings and 61 preserved unmapped rows.
- General Academic Seat Matrix category values are not represented as `AdmissionSeatFact` and are not treated as intake or vacancy facts.
- The combined domain and ingestion suite passes 51 tests; strict TypeScript checking passes for the executable `src/` tree.
- Slice 4 composes eligibility-first evaluation, the 18 supported canonical pilot programmes, explicit snapshot selection, non-inferred vacancy evidence, and per-candidate provenance/reason trails.
- `INELIGIBLE` returns no normal candidates; `NEEDS_REVIEW` remains visible on provisional candidates; all 61 unmapped programmes remain excluded.
- The combined domain, ingestion, and recommendation suite passes 60 tests; strict TypeScript checking passes for the executable `src/` tree.
- Slice 5 adds explicit branch-preference ordering with neutral missing/unlisted preferences and a disclosed canonical identifier tie-breaker.
- Location/region and institution-type ordering remain unsupported because those fields are not present as authoritative sourced college data.
- The full suite passes 67 tests; strict TypeScript checking passes for the executable `src/` tree.
- Slice 6 adds one application-level `GuidanceRequest` → `GuidanceResult` interface that delegates to the existing eligibility, canonical candidate, snapshot evidence, and branch-ordering modules.
- Final guidance preserves eligibility checks, cutoff, blocking fields, ordered canonical choices, vacancy state, seat facts, reason codes, and aggregate provenance without duplicating domain logic.
- The full suite passes 76 tests; strict TypeScript checking passes for the executable `src/` tree.
- Slice 7 adds a framework-free JSON request/response adapter with frozen profile/enum validation, explicit counselling snapshot validation, structured safe errors, and direct delegation to the Slice 6 guidance service.
- `ELIGIBLE`, `INELIGIBLE`, and `NEEDS_REVIEW` remain successful responses; null and false remain distinct across the external boundary.
- The full suite passes 88 tests; strict TypeScript checking passes for the executable `src/` tree.
- Slice 8 adds a framework-free responsive, accessible student form, explicit nullable controls, Slice 7 submission binding, and explainable result/error rendering.
- The UI preserves API choice order, eligibility states, blocking fields, vacancy evidence semantics, seat facts, reason codes, and provenance without frontend domain logic.
- The full suite passes 99 tests; strict TypeScript checking passes for the executable `src/` tree.
- Slice 9 adds a minimal local server, persisted pilot-data runtime loader, four reproducible student scenarios, and end-to-end smoke coverage through ingestion, API, guidance, and UI.
- The local runtime verifies 5 colleges, 79 source programmes, 18 canonical mappings, and 61 preserved unmapped programmes; its empty programme-evidence snapshot leaves all unpublished vacancy facts unknown.
- The complete suite passes 106 tests; the documented strict TypeScript check passes, and the local MVP command serves the student page successfully.
- M0 implementation adds a language-neutral student-semantic model, a separate English presentation catalogue, structured informational content, and a minimal student-facing proof without changing the trusted domain or API contracts.
- M0 verification passes 115 tests and strict TypeScript checking. Technical DoD, owner engineering review, owner student review, relevant scenario review, and mission-alignment DoD all pass; M0 is accepted.

No prestige/quality score, admission probability, historical prediction, hidden weighting, location/institution ordering, AI recommendation, or broad TNEA coverage has been implemented.

## Immediate next task

Prepare a separately tasked M4 data-governance feasibility census using official sources and the branch catalogue. Research may extract/count records without changing production datasets or approving mappings, thresholds or implementation. Preserve the [existing procedure and privacy-conscious template](docs/planning/m2_one_journey_validation_plan_2026-10-03.md) for mandatory later observations before pilot readiness.

Historical test counts below and above refer to their named milestones. The bounded M2 implementation was checked with focused local tests, the existing offline suite and strict typecheck; its test outcome is recorded in the implementation note above. No live model request was made.

## M1 implementation review

`M1_IMPLEMENTATION_STATUS = COMPLETE`

`M1_CODEX_TECHNICAL_DOD = PASS`

`M1_OWNER_ENGINEERING_REVIEW = PASS`

`M1_OWNER_STUDENT_REVIEW = PASS`

`M1_MISSION_ALIGNMENT_DOD = PASS`

`M1_RELEVANT_SCENARIO_REVIEW = PASS`

`TAMIL_M1_ENTRY_REVIEW = PASS`

`M1_DOMAIN_ASSUMPTIONS_MADE = NONE`

`M1_ACCEPTED = YES`

`M1_SOURCE_POLICY = MINIMUM_REVIEWED_CONTENT_ONLY`

- Default entry offers awareness and three intent routes; no student profile or eligibility evaluation is required for orientation.
- Personal guidance opens the existing English reference form intentionally, with null personal values and neutral branch preferences. Demo student presets remain only under `/demo`.
- Counselling entry states the current limitation and provides working introduction/personal-guidance directions.
- Tamil and English entry use identical route/content semantics. Approved Tamil Student Copy V1 refines Tamil presentation only; frozen English and provenance are unchanged. The integrated M1 experience has passed final owner acceptance. No complete bilingual personal-guidance claim is made.
- M1-C uses only the frozen M1-B awareness pack for entry awareness, with manifest identities and source provenance preserved. No new unsourced TNEA facts were introduced; full D0/D1 completion is not claimed.
- Full suite after the Tamil copy update: 127 tests passed. Reproducible strict checking passed via `npm run typecheck` using the locally installed pinned TypeScript dependency. No dependency or toolchain configuration was changed.
- Local server and browser proof verified entry navigation, intentional blank-form access, language switching, and mobile-width presentation. Automated HTTP smoke coverage proves blank/explicit-input submissions through the existing API and deterministic result/provenance preservation.

### M1-C integration checkpoint

`M1_TAMIL_STUDENT_LANGUAGE_REVIEW = PASS`

`TAMIL_STUDENT_COPY = APPROVED_V1`

- All ten approved Tamil presentation updates are integrated, including takeaways. AW-08's 7.5% reference is verified in existing source SRC002, printed page 4, section 4.1; source relationships are unchanged. The original frozen pack remains the factual authority. M1 has passed final owner acceptance.

`M1_A_HUMAN_ROUTING_REVIEW = PASS`

`M1_B_AWARENESS_CONTENT_PACK = FROZEN_V1`

`M1_B_COMMIT = 8ab1f3e`

`AWARENESS_CONTENT_REVIEW = PASS`

`M1_C_IMPLEMENTATION_AUTHORIZED = YES`

`M1_C_IMPLEMENTATION_STATUS = COMPLETE`

- All ten awareness modules load directly from the frozen document/manifest and source registry; no frozen pack or source data edits were made.
- Five presentation sections provide optional deeper explanations and evidence. Important scope and uncertainty caveats remain visible; internal AW/SRC identifiers are not student-facing labels.
- Tamil-capable system font stack, 17–18px body text, 1.7 line height, a 752px desktop column, and full-card accessible entry links are implemented.
- Governance notices are isolated behind explicit review mode. Normal student entry does not display internal project review messages.
- Desktop (1100px) and mobile (390px) browser checks cover bilingual awareness, disclosure, named source evidence, and unchanged route transitions. Integrated Tamil/student review passed.
- M1-A/M1-C application work is accepted. A later 2026-10-03 decision authorized one bounded M2 journey; its implementation is verified and its bounded acceptance is PASS_OWNER_REPORTED at a67fc4c on 2026-10-11; real-student validation remains outstanding.

## Accepted M0 observations — non-blocking

- The existing MVP-v0 form remains backend-shaped and overwhelming. Target: M1/M2.
- The Level-2/Level-3 explanation hierarchy can be improved further during Personal Guidance Presentation. Target: M3.
- Exact reviewed Tamil presentation is not part of M0. Representative Tamil validation remains required by M3.

## Blockers

- No authoritative 2026 `SANCTIONED_INTAKE`, `CURRENT_VACANCY`, or `QUOTA_VACANCY` records are persisted for the five pilot colleges.
- Source provenance for future intake and vacancy facts has not yet been registered at document/page granularity.

## Key agreed decisions

- Architecture flow: source evidence → structured data → rules → student guidance.
- Accuracy, traceability, student value, and explainability take priority over feature breadth.
- Versioned CSV files are the initial source of truth; Supabase/PostgreSQL is the planned serving layer.
- V1 guidance is deterministic and uses cutoff, community/category, and preferred branch.
- Bounded pre-M2 AI experiments have been conducted separately from production authorization. Further Gemini execution is paused; AI must never invent admission facts or replace deterministic authority.
- No student name or contact information is stored in the anonymous profile dataset.
- Planned product stack: Next.js, TypeScript, Tailwind CSS, Supabase/PostgreSQL, and Vercel; implementation is not yet present.

## Next review point

M3 bounded acceptance is PASS at `f545e01c0091f4722a427d0bfb1772a60615bbfe`; the M4 discovery contract is approved for planning only. Next, prepare the separately tasked data-governance feasibility census. T04 remains mandatory later before pilot readiness under the October 11 amendment. Live LLM and conversational work remain separate and authorization-controlled.

</details>
