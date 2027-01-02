# SE-03 — Guided Question Discovery

- **Baseline SHA:** `89577b0e2744767e3ac849646966857fa4885276`
- **Branch:** `feature/se03-guided-question-discovery` (local only — unmerged, unpushed, undeployed)
- **Additional Gemini API Cost:** `₹0` (zero paid provider calls during implementation, browsing, category expansion, or suggestion rendering)

## 1. Student Problem

First-generation Tamil Nadu students often open the AI Guidance tab knowing they need help, yet unsure what questions they can ask about engineering, branches, colleges, scholarships, or counselling. SE-03 guides them naturally without adding another bottom navigation tab, fixed FAQ answers, or a separate recommendation model.

## 2. Curated Bilingual Question Catalogue (`src/mentor/guided-question-catalogue.ts`)

- **Total questions:** **48** reusable bilingual entries (`6` per category × `8` categories).
- **Schema per record:** `id`, `ta`, `en`, `category`, `intent`, `requiredInputs`, `optionalInputs?`, `relatedIds`, `pathway` (`tnea | tn_awareness | both`), `status` (`active`), plus `isStarter`/`starterOrder` on **exactly 4** starter questions and `templateTa`/`templateEn` for editable missing-input prompts.
- **Categories (6 each):**
  1. `beginner_awareness` — தொடக்க அறிமுகம் / Beginner awareness
  2. `branch_selection` — பிரிவுத் தேர்வு மற்றும் ஆர்வம் / Branch selection & interests
  3. `career_opportunities` — வேலை வாய்ப்புகள் / Career opportunities
  4. `college_discovery` — கல்லூரித் தேடல் / College discovery
  5. `college_comparison` — கல்லூரி ஒப்பீடு / College comparison
  6. `fees_scholarships` — கட்டணம் மற்றும் உதவித்தொகை / Fees & scholarships
  7. `eligibility_reservation` — தகுதி மற்றும் இடஒதுக்கீடு / Eligibility & reservation
  8. `counselling_decisions` — கலந்தாய்வு மற்றும் முடிவுகள் / Counselling & decisions
- **Strict rules:** Zero fixed answers, zero personal/sensitive values, zero frozen benchmark items. Every submitted question continues through the normal System B execution pipeline (`System A` rollback preserved untouched via `MENTOR_ENGINE=system_a`).

## 3. Question-Selection & UX Mechanism (`src/ui/m5-guidance-view.ts`)

- **Starter screen (`turnCount === 0`):** Displays `எங்கிருந்து தொடங்கலாம்?` / `Where would you like to start?`, supporting text, **4 exact starter rows**, free-text input composer, and `எல்லாக் கேள்விகளையும் பார்க்க →` / `Explore all questions →`.
- **Categorized question explorer:** Collapsible `<details id="mentor-ai-explorer">` with 8 collapsed category accordions so all 48 questions are never shown simultaneously. Zero API calls occur when loading or browsing categories.
- **Editable missing-input clarification:** Questions with `requiredInputs` (e.g., `GQ-COL-01` requiring `district`, optional `programme`; `GQ-CMP-01` requiring `colleges`) open an inline `#mentor-ai-clarify` card instead of submitting blindly or inventing inputs. No marks, community, or personal fields are requested or auto-populated.
- **Conversation lifecycle:**
  - Starters hide once the conversation starts (`turnCount > 0`).
  - The question explorer remains accessible throughout the conversation.
  - Explicit `Reset Topic` (`#mentor-ai-reset`) clears the thread/suggestions/clarification box, collapses the explorer, and restores the 4 starter rows.
  - Free-text input stays accessible at all times; duplicate-submission guards (`window.__mentorPending_ai`) disable buttons while a request is in flight.

## 4. Contextual Related Questions (`src/mentor/system-b/engine-adapter.ts`)

- Consolidated the existing `buildContextualFollowUps` helper directly onto `selectContextualFollowUps()` from `src/mentor/guided-question-catalogue.ts` (zero competing recommendation engines, zero extra Gemini calls).
- Renders **2–3** contextual suggestions inside `#mentor-ai-quick` under `அடுத்து நீங்கள் கேட்கலாம்` / `You can also ask` (zero duplicate suggestion panels).
- Aligns with the student's actual tools/presentation (`get_programme_guidance`, `get_historical_admissions`, `get_college_facts`, `get_financial_support`, `list_colleges_by_programme`, `tn_awareness`).
- Preserves verified single-programme context (e.g., `ME`, `CS`), suppresses recently asked questions using a **privacy-scrubbed** ring buffer (`scrubQuestionForModel`), blocks cross-pathway leaks on `tn_awareness`, excludes starter items, and returns `[]` on `CLARIFICATION_REQUIRED`.

## 5. Privacy Boundaries

- Zero marks, cutoff, community, income, or PII exist in catalogue entries, UI templates, or recent-question deduplication storage.
- `Reset Topic` clears both server session state and scrubbed deduplication history.
- No automatic provider calls on page load or while expanding/browsing categories.

## 6. Maintenance Instructions

1. Add or edit entries in `GUIDED_QUESTION_CATALOGUE` inside `src/mentor/guided-question-catalogue.ts` using stable unique IDs (`GQ-<CAT>-NN`).
2. Keep both `ta` and `en` fields natural, simple, and free of personal/sensitive tokens or fixed answers.
3. Verify every `relatedIds` entry references an existing ID and keep exactly 4 `isStarter: true` rows.
4. Run `node --import ./scripts/offline-provider-guard.mjs --experimental-strip-types --test tests/mentor/se03-guided-question-discovery.test.mjs` and `npm run typecheck`.

## 7. Verification & Mobile Review Package

- **Permanent offline suite:** `tests/mentor/se03-guided-question-discovery.test.mjs` (registered in `package.json`, covering ID uniqueness, TA/EN completeness, references, 4 starters, collapse/expand, hide/restore on reset, contextual relevance, deduplication, programme continuity, clarification, free-text, duplicate-submit guard, zero browse API calls, privacy, language switching, and Track-B relevance) — **`3/3 PASS`**.
- **Focused regression:** `se02-student-experience.test.mjs` (`13/13 PASS`), `m5-guidance-view.test.ts` (`31/31 PASS`), `tsc -p tsconfig.json --noEmit` (`exit 0`), `check:docs` (`exit 0`), `git diff --check` (`exit 0`).

## 8. SE-04 Stage A Polish & Live Verification (`9cc74ae` — `HOLD`)

- **Confirmed live UX improvements:** Explorer moved cleanly below the 4 starters and above `#mentor-ai-composer` (`STARTER_TA`, `0px` overflow at `320/360/390px`); zero ambiguous `"this branch"` follow-ups on `GQ-BA-01`; cross-language semantic dedup active; `taBrowseApiCalls: 0`, `clarifyApiCalls: 0`.
- **Live 48-question catalogue score:** **`42/48` (`87.5%` full, `48/48` meaningful; `46/52` incl. 4 dual-language starters)**. Note: `m5-guidance-view.ts:4216` hides `#mentor-ai-quick` once `conversationState.turnCount >= 8` (observed across 38 unreset turns in the SE-04 harness).
- **Status:** Held pending SE-04 runtime blockers & Render `M9_PUBLIC_PREVIEW_ENABLED=0`. See [SE-04 Final Product Acceptance](../testing/SE-04-final-product-acceptance.md).
- **Chrome Mobile Audit (`320 / 360 / 390px`):** `11` states (`33` viewport checks), **`0px` max horizontal overflow**, **`0` console errors**, **`1` suggestion panel**, **`0` API calls** during page load/browsing/clarification. AI answer bubbles in states `07–12` explicitly use **offline fixture responses** (`₹0` Gemini cost).
- **Owner Review ZIP:** `SE03-guided-question-owner-review.zip` (`1,573,229` bytes, SHA-256 `43B77B537C01C0F7434720AFC264F3E22C49E47059D3043FD9E00540FE9AB5F8`, copied to OneDrive project root).
- **Clean-clone canonical regression (`C:\Users\Ganesan S\se03-clean-clone`, `npm ci --ignore-scripts`):** `tsc=0`, `check:docs=0`, `git diff --check=0`, **`92/94` files (`788/788` tests PASS, `0` assertion failures)**; the 2 Chrome-contended `SIGTERM` timeouts (`m5-guidance-view.test.ts`, `m6-end-to-end-audit.test.ts`) passed standalone with Chrome idle (**`31/31` + `5/5` PASS**, total **`824/824` across `94/94` suites**).

## 8. Known Limitations

- Contextual follow-ups currently customize phrasing for a verified single programme code (`ME`, `CS`, etc.); multi-college comparison suggestions use generic wording referring to "these colleges" rather than repeating full college names to stay compact on 320px screens.
- Live Gemini evaluation of SE-03 starter/explorer click-through journeys is deferred until owner review (this milestone was verified offline only per task mandate).
