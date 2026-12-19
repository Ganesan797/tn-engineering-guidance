# M7 Wave 2 — SF-03 Verification & Audit Record V1

**Status:** `OWNER_ACCEPTED` (`ACCEPT_WITH_DOCUMENTED_LIMITATIONS`, 2026-12-19; SF-03 implementation **frozen** at accepted candidate `a9f4cf017292fcf3e5417802ef88d71253a7a446` on `feat/m7-sf03-navigation-simplification`).
**Accepted Candidate SHA:** `a9f4cf017292fcf3e5417802ef88d71253a7a446` (branch `feat/m7-sf03-navigation-simplification`).
**Baseline Handover SHA:** `95e24b6b6b9a1056b5cae1767d035c22219cc782` (`feat/m7-sf02-college-info`, combining owner-accepted `SF-01` + `SF-02`).
**Authorization & Acceptance Basis:** Owner-authorized `SF-03 — Navigation and Content Simplification` under [Wave 2 Implementation Plan](m7_wave_2_implementation_plan_v1.md); accepted on 2026-12-19 based on engineering verification (`536/536` regression tests, `45/45` headless Chrome checks, and strict `typecheck` PASS). **Manual owner walkthrough is explicitly deferred to SF-06** after controlled integration of all accepted Wave 2 fixes into `main` (manual walkthrough is **not** claimed complete here).
**Carried-Forward Gates Preserved:** `SF-01` and `SF-02` stay `OWNER_ACCEPTED` and preserved unchanged; mandatory final integrated validation, manual owner walkthrough, and actual student revalidation remain retained under **SF-06**; **SF-04..SF-06 remain `PLANNED / NOT_AUTHORIZED`** (do not start `SF-04`, merge, deploy, or alter AI/privacy controls without separate authorization).

---

## 1. Student Friction Identified (S04 & S05)

1. **Homepage choice & chip clutter (`/` in `src/ui/student-entry.ts`):**
   - Desktop showed 4 simultaneous ask chips below the Hero, Step 1/Step 2 cards, AI card, and ask form (while mobile hid chips 3–4 via CSS), creating uneven desktop clutter (`S04`) while omitting a direct branch-exploration or cutoff shortcut in the bottom guide bar (`S05`).
2. **Reading fatigue & missing skip/return paths on `/journey` (`src/ui/m2-journey.ts`):**
   - Step 1 (`awareness` TA) expanded long Q&A prose (`A01` + `A04` family/special lists) inline before action buttons.
   - Step 4 (`route` TA & EN) rendered two long expanded callout walls (`collegeCodeWarningCard` examples and `cutoffSensitivityCard` 6-step statutory tie-breaker rules) above/alongside the 5-step TNEA flowchart.
   - Guided pages lacked a single consistent skip-ahead strip for informed learners (`S05`), and `study`, `compare`, and English `prepare` omitted a `Back to Home` action.
3. **Hidden topic index on `/beginner` (`src/ui/student-entry.ts`):**
   - The 5-section `group-nav` (`Contents`) was collapsed inside `<details>`, hiding direct skip-ahead options behind an extra click, and post-calculation `/personal` lacked a return/branches link.
4. **Missing mobile breadcrumbs & back navigation on `/colleges?view=branches` (`src/ui/m4-governed-pilot.ts`) and `/journey/questions` (`src/ui/explore-questions.ts`):**
   - `/colleges?view=branches` suppressed `.back-nav` when `baseRoute === "/colleges"`, `@media(max-width:767px)` hid `.breadcrumbs` completely on mobile, and `/journey/questions` index lacked a top Home link.

---

## 2. Before / After Navigation & Disclosure Improvements

| Surface | Before SF-03 | After SF-03 |
| :--- | :--- | :--- |
| **Homepage (`/`)** | 4 ask chips (2 CSS-hidden on mobile); quiet bar had only Counselling, FAQs, Colleges. | Streamlined to **2** focused starter chips cleanly across desktop & mobile; upgraded bottom bar to a compact **Jump to a topic / நேரடித் தலைப்புகள்** index reaching Branches (`/colleges?view=branches`), Cutoff (`/personal`), Colleges (`/colleges`), Counselling (`/counselling`), and FAQs (`/journey/questions`), alongside optional AI Mentor (`/internal/m9-auth`). |
| **Guided Journey (`/journey`)** | Stepper pills only; long inline Q&A (`A01`/`A04` TA) and uncollapsed alert prose (`0.5` mark tie-breakers, look-alike code list); missing Home link on `study`/`compare`/`prepare` EN. | Added bilingual **Skip ahead / நேரடியாக** topic bar (`Branches · Cutoff · Colleges · Counselling · FAQs · AI Mentor`) on `awareness..prepare`; folded secondary examples & statutory tie-break rules into accessible `<details>` without removing any fact (`6(a)(ii)`, `1450/2006`, etc.); ensured consistent Next / Previous / Back to Home links on every step. |
| **Beginner View (`/beginner`)** | 5-topic `<nav class="group-nav">` hidden inside `<details>`; no direct tool jump strip. | Made 5-topic `<nav class="group-nav">` directly visible plus compact `<nav class="topic-tool-links">` shortcuts and clear `Previous` / `Continue` / `Home` steps; kept progressive `<details class="learn-more">` intact with zero `<details open>` or `<form>`. |
| **Cutoff Result (`/personal`)** | Post-calc result ended at comparison/recalc without Home or branch-exploration links. | Added `<nav class="steps">` with `← Return to guidance overview` and `Explore Branches →`. |
| **Directories (`/colleges`, `/journey/questions`)** | `/colleges?view=branches` omitted `<nav class="back-nav">`; mobile CSS hid `.breadcrumbs`; FAQ catalogue index had no top Home breadcrumb. | Restored `<nav class="back-nav">` on `/colleges?view=branches`, enabled compact `.breadcrumbs` on mobile `<767px`, cross-linked Branches from `/colleges`, and added top `← Home` breadcrumb on `/journey/questions`. |

---

## 3. Verification Evidence

- **Typecheck & Regression Suites:**
  - `npm.cmd run typecheck` (`tsc -p tsconfig.json`): **PASS** (`0` errors).
  - Dedicated SF-03 tests ([tests/ui/m7-sf03-navigation-simplification.test.ts](../../tests/ui/m7-sf03-navigation-simplification.test.ts)): **`4 / 4 PASS`**.
  - Focused UI regression run (`student-entry`, `m2-journey`, `m4-governed-pilot`, `m7-sf02-college-verification`, `m7-student-experience-corrections`): **`62 / 62 PASS`**.
  - Full serial offline regression (`node --test --test-concurrency=1` across all 56 suites in `package.json`, incorporating `SF-01`, `SF-02`, and `SF-03`): verified **`536 / 536 PASS`** after all code, test, and documentation updates (`0` failures, `0` skipped, preserving `SF-01` & `SF-02`). Note: pre-existing browser polling timeout in `tests/mentor/mock-mentor-browser.test.ts` line 159 was widened from `3s` (`30×100ms`) to `8s` (`80×100ms`) after measuring first-request local server Mentor response at `3.9s` (`no assertions altered or relaxed`).
- **Real Headless Chrome Verification (`scripts/mvp-server.mjs`, Tamil & English across `360x800`, `390x844`, `1440x900`):**
  - Audited **`45 / 45`** rendered viewport-route checks (`/`, `/?lang=en`, `/journey?step=awareness|route`, `/beginner`, `/personal`, `/colleges?view=branches|colleges`, `/counselling`, `/journey/questions`): **`0` horizontal overflow failures**.
  - Verified interactive keyboard focus & `<details>` progressive disclosure toggle on `/journey?step=route&lang=ta` (`focused: true`, `beforeOpen: false`, `afterOpen: true`, `6(a)(ii)` disclosed), direct 5-topic skip-ahead reachability + AI Mentor href, and visible mobile breadcrumbs + `.back-nav` on `/colleges?view=branches&lang=ta`.
- **Documented Remaining Limitations & Owner Decision Record (`ACCEPT_WITH_DOCUMENTED_LIMITATIONS`, 2026-12-19):**
  1. **Manual owner walkthrough deferred to SF-06:** Accepted based on engineering verification (`536/536` offline regression, `45/45` headless Chrome checks, strict `typecheck` PASS); manual owner walkthrough is deferred to **SF-06** after controlled integration of all accepted Wave 2 fixes into `main` (not claimed completed here).
  2. **Actual student revalidation pending:** Browser automation and offline suites verify DOM structure, keyboard accessibility, layout parity, and progressive disclosure fidelity, not real-student comprehension; live student revalidation remains pending under **SF-06**.
  3. **Test poll timeout note preserved:** Pre-existing browser polling timeout in `tests/mentor/mock-mentor-browser.test.ts` line 159 was widened from `3s` (`30×100ms`) to `8s` (`80×100ms`) after measuring first-request local server Mentor response at `3.9s` (`no assertions relaxed`).
- **Freeze & Boundaries:** SF-03 implementation is **frozen** (`a9f4cf017292fcf3e5417802ef88d71253a7a446`). No additional verification cycle, no immediate merge or deployment, and **SF-04..SF-06 remain `PLANNED / NOT_AUTHORIZED`** without separate authorization.
