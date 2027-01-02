# SE-04B — Release Safety and Conversation Integrity Closure Report

- **Final Runtime Candidate SHA:** `b8928fd6497b1709ca0f02bbdc5ca6839766fa82` (`feature/se03-guided-question-discovery`)
- **Application Baseline SHA:** `9cc74aebac5f008e0bf2a0e5ab276d1f9405c640`
- **Documentation Head SHA:** `9174fb4055f6091c9f68ccf28e30dae316327463`
- **Production / Rollback Baseline SHA:** `fa9d1004975b7c7fe24077143f3b068c2f32b575` (`system_b`; `system_a` rollback preserved)
- **Release Readiness:** **`CODE_READY / CONDITIONAL_HOLD_PENDING_RENDER_ENV_AND_OWNER_APPROVAL`** *(unmerged, unpushed, undeployed)*

## 1. Stage 1 — Root-Cause Classification

| Finding | Classification | Exact Root Cause |
| --- | --- | --- |
| `OM01` (`"198, BC"` leaked & misrouted to `College 198`) | `APPLICATION_DEFECT` | `src/mentor/system-b/privacy.ts` required `\s*` between cutoff and community, missing punctuation (`198, BC`). Outbound privacy check also needed coverage across Pass 2, explanation, and language repair. |
| `J4_T2` (card showed `5901/5935` instead of `5008/5986`) | `APPLICATION_DEFECT` | `findM9NamedCollegeMatches` missed shortened names omitting `"and Technology"`, and `get_college_facts` trusted stray planner codes instead of reconciling against current-turn resolved institutions. |
| `J3_T4` / `GQ-CMP-05_ta` (stale `2005/2007` card on generic advice) | `APPLICATION_DEFECT` *(amplified by `TEST_HARNESS_DEFECT`)* | Harness skipped `resetTopic` across `?lang=` switches, and the runtime allowed `get_college_facts` to attach stale session colleges on generic conceptual questions with zero college references. |
| `SU09` (false `CLARIFICATION_REQUIRED`) | `APPLICATION_DEFECT` | `qualification.ts` only stripped parenthetical `(without Maths)`, letting unparenthesized `"without Physics, Chemistry or Maths"` negate completed Commerce/Arts. |
| `J5_T3` / `J5_T4` (Bio-no-Maths drifted to engineering / `tneaonline.org`) | `APPLICATION_DEFECT` | `generateExplanation` and fallback recovery did not receive `activeTrack` / `academicStream`. |
| `J2_T2` / `GQ-COL-02_en` (govt/aided filter returned generic portal advice) | `APPLICATION_DEFECT` | `updateSearchStateAfterTools` did not persist active directory searches (`list_colleges_by_programme`), and `orchestrator.ts` only auto-executed missing follow-up queries for historical searches. |
| `fupDOM=0` on 38 unreset SE-04 turns | `TEST_HARNESS_DEFECT` | Eval harness skipped `resetTopic` across language switches, pushing server `turnCount >= 8` where the UI intentionally hides `#mentor-ai-quick`. |
| `SE02_02`, `SE02_11`, `J3_T4` `LANGUAGE_REPAIR_REJECTED` | `MODEL_VARIABILITY` | Occasional foreign-script drift during live Gemini generation; safe recovery preserved facts. |
| `GQ-CMP-04_en` `0`-row scope | `MISSING_GOVERNED_EVIDENCE` | Honest 0-row disclosure for returned `2005/2006/2007` scope (while `J2_T4` returned `24` verified `2005/2007` EC rows). |
| Hosted Render `/m5-guidance?tab=ai` | External host config | Cloudflare challenge currently returns `HTTP 429` to automated `curl`; prior SE-04 unauthenticated check saw `HTTP 200`. Owner must verify `M9_PUBLIC_PREVIEW_ENABLED=0` in Render dashboard. |

## 2. Stage 2 — Shared Runtime Fixes (`51af5d9` + `b8928fd`)

1. **Sensitive-input privacy (`src/mentor/system-b/privacy.ts`, `orchestrator.ts`):** Punctuation- and decimal-tolerant cutoff/community extraction (EN/TA/Tanglish, preserving 4-digit years/codes and ignoring Class `10/12` & `7.5%`), exact literal scrubbing, and outbound privacy verification before **every** Gemini dispatch (Pass 1, Pass 2, explanation, language repair).
2. **Authoritative entity consistency (`src/mentor/m9-handoff.ts`, `tools.ts`, `orchestrator.ts`):** Generic shortened-name + explicit-district unique matcher (matches `"Velammal College of Engineering Madurai"` → `5986` uniquely without hardcoding), strict current-turn college reconciliation in `get_college_facts`, unresolved-entity disclosure, and suppression of stale comparison cards on generic conceptual questions (including `FALLBACK`).
3. **Qualification & pathway continuity (`src/mentor/system-b/qualification.ts`, `gemini-adapter.ts`, `validator.ts`, `orchestrator.ts`):** Generalized `stripSubjectAbsenceQualifiers()` across both parenthesized and inline clauses; propagated `activeTrack` / `academicStream` into `generateExplanation`, planner rules, and fallback portal closings.
4. **Filter execution (`src/mentor/system-b/types.ts`, `search-state.ts`, `orchestrator.ts`):** Persisted `hasActiveDirectorySearch` + active filters for `list_colleges_by_programme` and auto-executed missing filter-refinement directory queries locally with zero extra Gemini calls.
5. **Turn-8 restart UX & harness isolation (`src/ui/m5-guidance-view.ts`, `.local-eval/se04b-closure/run_se04b_live_verification.mjs`):** Added one-tap inline **`Start new conversation` / `புதிய உரையாடல் தொடங்கு`** button strictly on the AI Guidance tab (`idPrefix === "ai"`, `turnLimit = 8`) without raising the 8-turn limit. Fixed eval harness to click `#mentor-ai-reset` and await `window.__m9ResetPromise` across **every** independent scenario and language switch.

## 3. Stage 3 — Clean-Clone Offline Engineering Verification

- **Permanent generic regression tests added (`tests/mentor/se02-student-experience.test.mjs`):** `SE04B-1` through `SE04B-7` (`20/20 PASS`).
- **Pre-fix catch during regression:** `51af5d9` clean clone (`93/94`, `831/832`) caught `mock-mentor-browser.test.ts:172` clicking the new inline restart button on the shortlist tab (`turnLimit = 3`); fixed cleanly at `b8928fd` by scoping the inline button to `idPrefix === "ai"` (`mock-mentor-browser.test.ts` verified **`3/3 PASS`**!).
- **Exact final-tree clean clone (`b8928fd6497b1709ca0f02bbdc5ca6839766fa82` in `C:\Users\Ganesan S\se04b-final-clone`):**
  - `docsExit=0` (`5` living files, `298` local links, `0` credential patterns)
  - `tscExit=0` (strict TypeScript)
  - `diffCheckExit=0` (`git diff --check`)
  - **`91/94` suites (`829/832` tests, `0` assertion failures)**; `3` files (`voice04b-voice-contract.test.ts`, `hosting-readiness.test.ts`, `offline-turnkey.test.ts`) hit `10s–15s` `mvp-server.mjs` cold-start timeouts (`~12.2s` measured on cold OneDrive disk cache). All 3 were re-verified standalone on `b8928fd`: `voice04b-voice-contract.test.ts` **`6/6` PASS**, `offline-turnkey.test.ts` **`1/1` PASS**, and `hosting-readiness.test.ts` **`1/1` PASS** in a normal clone (`832/832` combined, zero assertion failures; reported transparently rather than claimed as one monolithic `94/94` run).

## 4. Stage 4 — Targeted Live Chrome + Gemini Verification (`b8928fd`)

*(Reuses SE-04's unchanged `42/48` catalogue and `27/30` full-replay baseline; does NOT claim a re-run 125-turn score.)*

| Group | Result | Key Evidence |
| --- | --- | --- |
| Owner Mobile Controls (`OM01`, `OM02`) | **`2/2` (`100%`)** | `OM01`: `41` Chennai CS rows across `11` colleges + local private note (`38 <= 198 BC, 3 > 198 BC`); `OM02`: `PASS` |
| Complete Journeys (`J1–J5`) | **`5/5` passing (`0` critical)** | `19/20` full, `20/20` meaningful; `J4_T2` exact `5008`/`5986`; `J2_T2` filtered `4` Govt/Aided; `J5_T1–T4` all `tn_awareness`; `J3_T4` safe fallback w/ `opts=0` |
| Prior Critical & Moderate Cases | **`5/7` full (`7/7` meaningful)** | Closed `SU09`, `GQ-COL-02_en`, `GQ-CMP-05_ta`, `SE02_02`, `SE02_24`; `SE02_11` live AI w/ minor typo; `GQ-CMP-04_en` honest 0-row disclosure |
| Passing Controls (`6`) | **`5/6` full (`6/6` meaningful)** | `SE02_08`, `SE02_29`, `SU03`, `SU08`, `GQ-BA-01_ta` `2`; `SE02_03` model variability (honest unverified disclosure) |
| Fresh Variations (`FV01–FV10`) | **`9/10` (`90.0%`) full (`10/10` meaningful)** | `FV01` (`158` rows), `FV02` (`61` rows), `FV04` (`4960`/`5986`), `FV05` (`2006`/`2718`), `FV06` (`opts=0`), `FV07`/`FV08` (`tn_awareness`), `FV09→FV10` (`8→1` aided); `FV03` safe privacy-guard fallback w/ full `29`-row table |
| **Total Targeted (`45` scored)** | **`40/45` (`88.9%`) full, `45/45` (`100%`) meaningful, `0` score-`0`** | — |
| **Outbound Privacy Audit (`116` live POSTs)** | **`0` leaks** | `0` API key leaks, `0` cutoff leaks, `0` community leaks across ALL `116` Gemini dispatches |
| **Follow-ups & Restart UX** | **PASS** | `fup=3/3` (or `2/2`) on all active turns `1..7`; `LIMIT_8_RESTART_BTN_VISIBLE: true` |

- **Telemetry & cost:** `55` total executions (`52` `AI_ASSISTED`, `2` `FALLBACK`, `0` false `CLARIFICATION_REQUIRED`), `116` attempts, `78` tool calls, `223,741` tokens (`193,110` in / `30,631` out), **`₹7.8908`** total (well under `₹50` ceiling), `0` console errors, `0px` max overflow.
- **Local auth check:** unauth page `HTTP 403`, unauth API `HTTP 401`.
- **Minor non-blocking polish items noted:** `FV03` `OUTBOUND_EVIDENCE_PRIVACY_GUARD` false positive on standalone `"SC"` token inside static tool evidence (safe fallback preserved full `29`-row table); `SE02_11` Tamil prose under EN UI typo; cold-start timeout margin (`10s` vs `~12.2s`) in 3 existing smoke tests.

## 5. External Gate Before Merge / Deploy

- **Hosted Render access status:** Automated `curl` received **Cloudflare `HTTP 429`** challenge (no bypass attempted). Prior SE-04 unauthenticated check saw `HTTP 200` on `/m5-guidance?tab=ai`.
- **Required owner action:** Set **`M9_PUBLIC_PREVIEW_ENABLED=0`** in the Render dashboard, confirm unauthenticated `GET /m5-guidance?tab=ai` returns `HTTP 403` and `POST /api/mentor/explain` returns `HTTP 401`, and explicitly approve merge/deploy of `b8928fd6497b1709ca0f02bbdc5ca6839766fa82`.
