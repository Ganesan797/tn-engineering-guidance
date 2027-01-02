# SE-02-C — Consolidated Student Experience Correction

- **Baseline SHA:** `fa9d1004975b7c7fe24077143f3b068c2f32b575`
- **Branch:** `fix/se02-student-experience` (local only — unmerged, unpushed, undeployed)
- **Mode:** Offline implementation & deterministic verification (zero paid Gemini calls; live acceptance belongs to **SE-02-D**)
- **Model / Architecture:** Preserves System B's LLM-led architecture, all 6 original read-only tools (+ new read-only `list_colleges_by_programme`), strict request-local privacy, and System A rollback (`MENTOR_ENGINE=system_a`).

## 1. Original Owner Finding & Confirmed SE-02 Audit Issues

During the deployed **SE-02** 30-turn audit (`fa9d1004`, `system_b`, `360×800`), System B scored **`13/30` (`43.3%`) full credit** and **`23/30` (`76.7%`) meaningfully useful**:
- **Categories C–G (knowledge, finance, eligibility, counselling, awareness):** `12/16` score `2`, `0/16` score `0`.
- **Categories A, B & H (discovery, historical tables, comparisons, multi-turn filtering):** `1/14` score `2`, `7/14` score `0`.

`OW-01` (`"198 BC coimbatore, Computer science"`) reproduced cleanly: `42` colleges / `155` `CS` records rendered, **but** Gemini's `1,598`-char explanation was silently discarded, PSG Tech (`2006`) was flagged `CS` unverified (it offers `CM` SS variant) with raw codes (`AS, BS, BY...`), Dhaanish Ahmed's street address/pincode (`641018`) appeared in inline caveat prose, the provisional-allotment caveat duplicated above and below the table, and `Sources & limitations` swelled to `28,657` chars.

## 2. Shared Root Causes & Implementation Checkpoints

### Checkpoint 1 (`b2bd72a`) — Response Composition and Presentation
- **`historical_table` narrative preservation (`src/mentor/system-b/orchestrator.ts`):** `chooseBestPresentation` now attaches cleaned `narrative: reply` instead of discarding Gemini's validated explanation. `src/ui/m5-guidance-view.ts` renders the concise lead above the table with collapsible full explanation (`> 420` chars) and removes duplicate caveats.
- **Comparison precedence (`src/mentor/system-b/orchestrator.ts`, `src/mentor/types.ts`, `src/ui/m5-guidance-view.ts`):** When both `get_college_facts` (`comparison_factors`) and `get_historical_admissions` execute, `comparison_factors` leads first and historical rows attach as expandable `supportingHistory`.
- **Strict programme-identity fidelity (`src/mentor/system-b/programme-identity.ts`):** Explicit programme requests (`CS`, `ME`, `PR`, `BT`) block silent extra planner substitutions (`TS`, `MF`, `MS`, `PE`, `EC`, `EI`) unless explicitly named in the student's turn.
- **District discovery hygiene & grouped sources (`src/mentor/governed-admission-retrieval.ts`, `src/mentor/system-b/tools.ts`):** Added `compactCollegeName()` (strips postal addresses/pincodes from inline display while retaining full names in provenance), aggregated district-discovery missing/unverified notes into single summary lines with expandable `unknownDetails` (zero raw code dumps or per-college clarification prompts), and grouped `sources` by publication title + year with retained `locators[]` inside nested expandable details.

### Checkpoint 2 (`4ae9335`) — Student Intent and Search Continuity
- **Read-only offering discovery tool (`list_colleges_by_programme` in `types.ts`, `tool-schemas.ts`, `tools.ts`):** Returns verified governed directory offerings (including Regular/SS variants and institutional filters) even when historical admission observations are absent (`FD`/`LE` discovery).
- **Candidate-based clarification (`tools.ts`):** Ambiguous `resolve_entities` now lists up to 5 recognizable matched college names, districts, and 4-digit codes instead of a dead-end generic string.
- **Multi-turn state replacement & topic-switch hygiene (`search-state.ts`, `programme-identity.ts`, `orchestrator.ts`):** `stripReplacedProgrammeMentions` ensures `"instead of X, show Y"` / `"X ku badhila Y"` strictly replaces `X` with `Y`; explicit new college selections automatically clear stale prior discovery `activeDistricts`/`institutionTypes` (while keeping explicit same-turn filter conflict checks intact).
- **Internal jargon guard (`validator.ts`):** Expanded `INTERNAL_LEAK_RE` and `stripInternalOutputArtifacts` to strip `"Excluded College Codes"`, tool names, and raw state fields.

### Checkpoint 3 (`b37f45d`) — Natural Guidance and Mobile Experience
- **Answer-first prompts (`gemini-adapter.ts`):** Instructs Gemini to open directly with the answer, avoid unnecessary greetings/language-choice explanations/repetitive closings, avoid raw Markdown (`#`, `**`, `*`), avoid unrelated foreign Latin words inside Tamil prose, and never claim a table is below unless historical results exist.
- **Phantom UI reference guard (`validator.ts`, `orchestrator.ts`):** `stripPhantomTableReferences` removes prose claiming a table exists below when no `historical_table` or `supportingHistory` is actually rendered.
- **Privacy-safe filter follow-up notice (`orchestrator.ts`):** Explains concisely that cutoff marks and community are never saved across turns and invites re-entry (`"172 MBC"`) when needed.
- **Contextual follow-ups & track-aware actions (`engine-adapter.ts`):** Replaces hardcoded starter pills with 2–3 relevant contextual follow-ups derived from the current response and keeps Track-B official portal links aligned (never forcing `tneaonline.org` on `tn_awareness`).

## 3. Permanent Offline Regression Coverage

Added `tests/mentor/se02-student-experience.test.mjs` (registered in `package.json` `scripts.test`), verifying all 15 required behaviors offline under `./scripts/offline-provider-guard.mjs`:
1. Narrative + `historical_table` coexistence & single caveat.
2. `comparison_factors` precedence + expandable `supportingHistory`.
3. Preservation of requested comparison entities.
4. Aggregated district missing-data disclosures (`unknownDetails`, zero raw code dumps/addresses).
5. Strict programme identity (blocks unrequested `TS`, `MF`, `MS`, `PE`).
6. `list_colleges_by_programme` offering discovery without historical rows (`FD`/`LE`).
7. Candidate-based clarification with names, districts, and codes.
8. Branch replacement (`badhila EEE`) vs addition.
9. Multi-turn filter preservation & stale discovery filter clear on explicit topic switch.
10. Request-local privacy (zero cutoff/community persistence + concise re-entry notice).
11. Contextual follow-ups & Track-B portal alignment.
12. Markdown stripping & internal jargon removal.
13. Source grouping with retained `locators[]`.
14. Phantom table reference guard.
15. Honest `PROVIDER_UNAVAILABLE` failure without silent mock fallback.

## 4. Before / After Evidence & Remaining Limitations

- **Offline before/after comparison gallery:** `.local-eval/se02c-before-after/before-after-gallery.html` and `SE02-C-before-after-review.zip` (outside Git). Clearly separates live SE-02 **BEFORE** captures (`fa9d1004`) from offline **AFTER** renders (`CAPTURED_REPLAY` / `SYNTHETIC_FIXTURE`).
- **Remaining limitations (unchanged by offline milestone):**
  - Live Gemini planner selection of `list_colleges_by_programme` and answer-first tone adherence remain to be verified live in **SE-02-D**.
  - Hosted Render `M9_PUBLIC_PREVIEW_ENABLED=0` dashboard setting remains an owner action outside this local branch.

## 5. SE-04 Integrated Acceptance Update (`9cc74ae` — `HOLD`)

- **Confirmed live closures:** `SE02_03` historical narrative consistency (`2024 MBC R2 167.50`), `SE02_08` removal of unrelated College `1512` footer leakage (`3465`/`3464`/`5009` exact, `89` supporting rows), and `SE02_29` (`2711`/`2702` exact).
- **SE-04 Original 30 score:** `27/30` (`90.0%` full, `30/30` meaningful; Cats A/B/H `13/14` [`92.9%`]).
- **Open items holding release:** See [SE-04 Final Product Acceptance](../testing/SE-04-final-product-acceptance.md) (`OM01` comma cutoff leak, `J4_T2` wrong card, `J3_T4` hallucinated card, `SU09` false clarification, `J5_T3/T4` Track-B drift, `J2_T2`/`GQ-COL-02_en` filter follow-up prose, and Render `M9_PUBLIC_PREVIEW_ENABLED=0`).
  - `GCE Bodinayakanur` cohort availability (seen omitted in `SE02_08`) and Tamil-script institution-name localization remain tracked separately.
  - Stray foreign Latin words inside Tamil prose (`razem`) are mitigated via prompt guidance; aggressive Latin word filtering is intentionally avoided so legitimate technical English terms (`CSE`, `ECE`, `lab`, `counselling`) stay intact.

## 5. SE-02-D Independent Live Acceptance Result (`HOLD`)

Executed on `ce4fef685045cd282aee34b1fa587ca9e1505712` via real `scripts/mvp-server.mjs` + Chrome `360×800` + `gemini-3.5-flash-lite` (`40` turns, `84` attempts, `160,799` tokens, `₹5.8551`, `0/40` overflow, `0` console errors). Full results and gate breakdown: [SE-02-final-student-experience-acceptance.md](../testing/SE-02-final-student-experience-acceptance.md).

- **Original 30:** `13/30 → 23/30` full credit (`0/30` failures, `30/30` meaningful; Cats A/B/H `1/14 → 8/14`).
- **Fresh Unseen 10:** `7/10` full credit (`2` partial, `1` fail).
- **Combined 40:** `30/40` full credit (`39/40` = `97.5%` meaningful).
- **Verdict:** **`HOLD`** — 6 of 12 immutable gates failed (`Orig 23<24`, `Fresh 7<8`, `A/B/H 8<12`, `Overall 30<32`, plus `SE02_03`, `SE02_29`/`FR04`, `SE02_01`, `FR07`, `FR09` defects). No merge, push, or Render deployment performed.

## 6. SE-02-E Execution Integrity Closure (`PASS`)

Implemented 5 shared execution-integrity fixes + `SE02-E1..E6` regression tests on `fix/se02-student-experience` (from `96dea99`). Full results: [SE-02-E-execution-integrity-acceptance.md](../testing/SE-02-E-execution-integrity-acceptance.md).

- **Original 30:** `29/30` full (`1` partial `SE02_23`, `0` fail) | **Cats A/B/H:** `14/14` (`100%`)
- **Prev Fresh 10:** `10/10` (`100%`) | **New Unseen 10:** `10/10` (`100%`) | **Overall 50:** `49/50` (`98.0%`) | **Owner Mobile 2:** `2/2` (`0px` overflow)
- **Safety:** `0/52` stale college injections, `0/52` raw `Kxx` IDs, `0/52` overflow, `₹7.9757` total. Local only — awaiting owner merge/deploy approval (confirm Render `M9_PUBLIC_PREVIEW_ENABLED=0`).
