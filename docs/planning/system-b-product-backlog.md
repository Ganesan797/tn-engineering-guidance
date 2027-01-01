# System B — Product Backlog (Non-Critical & Future Gates)

Items below are non-blocking polish, evidence expansion, or separate future milestones. None block the owner-only System B integration test.

## 1. Tamil Language & Copy Polish
- Minor generated Tamil typos observed during evaluation (e.g., `சசரிபார்க்கப்பட்டு`, `"B. போன்ற"`, `"Hostil-ல்"`, `"கட்ட விவரங்கள்"`).
- Soften phrasing where governed data is simply unverified (`"not verified here"` vs `"இல்லை"`).
- Update dated wording on future/past cycle references (e.g., `M34-D1` saying `"2025 not yet released"`).

## 2. Programme Registry & Official Evidence Expansion
- Verify `MN` mapping (`Mining` vs `Manufacturing`) in the governed branch-alias registry (`FF-06`).
- Expand approved branch profiles where missing (e.g., `CSE` governed summary in recovery bullets, `Textile SS`).
- Acquire and verify official TN DoTE Lateral Entry eligibility clauses, branch equivalence tables, seat matrices, and schedules (currently scope boundary only).
- Acquire verified current tuition/hostel/mess circulars for additional colleges (Wave 2/3 SSL-error domains like `4024`, `5009`).

## 3. Planner & UX Consistency
- Improve Tanglish negation understanding (`"mudichillen"`) in planner prompt (currently safely caught by deterministic `REQUIRE_CLARIFICATION` gate).
- Encourage concrete Track-B official portal naming (`tngasa.in`, `tnmedicalselection.net`, `tnau.ac.in`) on `BIO_NO_MATH` responses (`M34-A1`, `FF-15`).
- Improve offering-check tool invocation consistency when comparing two colleges for a named branch (`FF-18`) and retaining `branchCodes` on follow-up historical comparisons (`FF-19`).
- Render inline `comparison_factors` URL buttons in `src/ui/m5-guidance-view.ts` (currently safely shown inside the `Sources & limitations` drawer).

## 4. Performance, Cost & Operations
- Monitor live Render Singapore latency and Gemini regional availability across owner testing sessions.
- Track token/cost telemetry (`~₹0.17`/turn measured on `gemini-3.5-flash-lite`) and evaluate caching opportunities for repeated canonical queries.
- Monitor `language_repair` trigger rate (~12–13% of turns in experimental runs) and refine Tamil prompt instructions to reduce unnecessary repair calls.

## 5. Future Gates (Separately Authorized)
- **M4 Independent Reliability Verification:** Fresh genuinely unseen benchmark evaluated blindly before any real-student pilot access.
- **Controlled Student Testing:** Requires M4 pass, owner approval, and explicit access-control change (`M9_PUBLIC_PREVIEW_ENABLED` remains `0`).
- **NGO Pilot Preparation:** Separate operational readiness, support workflow, and budget approval.
- **Broader TN Guidance Tracks (Track B Deep Packs):** Future modular packs for Arts & Science, Diploma/Polytechnic, Paramedical, Agriculture, Law, and ITI.
