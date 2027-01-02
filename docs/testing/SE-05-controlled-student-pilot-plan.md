# SE-05 — Controlled Student Pilot Plan (Draft — Entry Blocked Pending SE-04 Closure)

- **Status:** **`NOT AUTHORIZED TO START`** *(pending SE-04 material blocker closure + Render `M9_PUBLIC_PREVIEW_ENABLED=0` confirmation + owner sign-off)*
- **Reference Release Baseline:** `fa9d1004975b7c7fe24077143f3b068c2f32b575` (`system_b`, rollback intact via `MENTOR_ENGINE=system_a`)
- **Predecessor Acceptance Report:** [SE-04 Final Product Acceptance](SE-04-final-product-acceptance.md) (`9cc74ae` — **`HOLD`**)

## 1. Mandatory Entry Criteria (ALL Must Pass First)

1. **Close SE-04 critical & moderate blockers** in one bounded shared fix branch (no scenario patches):
   - Comma/punctuation-tolerant cutoff & community privacy extraction (`privacy.ts:12`, closing `OM01`).
   - Authoritative comparison entity scope: explicitly named colleges override stale session codes, and conceptual/generic turns never inherit prior `selectedCollegeCodes` (closing `J4_T2` and `J3_T4`/`GQ-CMP-05`).
   - Unparenthesized subject-absence handling in `qualification.ts:92` (closing `SU09`).
   - Track-B continuity & portal alignment across multi-turn non-engineering journeys (closing `J5_T3/T4`).
   - Consistent directory filtering on `"government and aided only"` follow-ups (closing `J2_T2`, `GQ-COL-02_en`).
2. **Re-verify cleanly:**
   - Monolithic clean-clone offline regression (`94/94` suites, `0` fail, `tsc=0`, `check:docs=0`, `git diff --check=0`).
   - Bounded live acceptance replay on affected blockers + fresh unseen turns with **explicit `resetTopic` between independent scenarios/language switches**.
   - **Zero** privacy/identity/hallucinated-college defects and `>=4/5` journeys passing with `0` critical errors.
3. **Lock Render access protection:**
   - Owner confirms `M9_PUBLIC_PREVIEW_ENABLED=0` in Render dashboard.
   - Verify unauthenticated `GET /m5-guidance?tab=ai` returns `HTTP 403` and `POST /api/mentor/explain` returns `HTTP 401`.
4. **Explicit owner authorization** before widening access beyond owner-only testing.

## 2. Bounded Pilot Cohort & Design

- **Cohort size:** `10–15` supervised Tamil Nadu Class 12 students (mix of Tamil-medium, English-medium, government/aided/private schools, including first-generation learners and at least `2` non-Maths students).
- **Duration:** `1` week supervised testing window with guardian/coordinator awareness (no public link sharing).
- **Access mechanism:** Controlled pilot invite/token only; keep public preview disabled (`M9_PUBLIC_PREVIEW_ENABLED=0`).
- **Privacy rule:** Zero storage of student names, phone numbers, Aadhaar, cutoff marks, or community categories; remind students not to enter personal contact details.
- **Device mix:** Primary target is `360px` Android mobile browsers (`Chrome`).

## 3. Budget, Rate Limits & Monitoring

- **Observed baseline cost:** `₹17.2544 / 125` turns = **`₹0.138/turn`** average (`gemini-3.5-flash-lite`).
- **Pilot budget cap:** **`₹250` hard ceiling** (supports `~1,500–1,800` turns with headroom for retries).
- **Latency & fallback watch:** Target `p95 < 5s`, fallback rate `< 5%`, `0` unrecovered `5xx` errors.
- **Review cadence:** Daily sanitized telemetry + feedback review (zero raw personal transcripts published).

## 4. Mandatory Stop & Rollback Conditions

**Pause pilot immediately and roll back** (revert `MENTOR_ENGINE=system_a` or redeploy `fa9d1004` / prior accepted SHA) if ANY of the following occurs:
- Any unredacted cutoff/community/PII leak to the external model.
- Any fabricated fee, salary, admission guarantee, cutoff, or wrong-college comparison card.
- Any ineligible TNEA recommendation for a non-Maths student.
- Render auth gate fails open (`HTTP 200` unauthenticated on `/m5-guidance?tab=ai` or `/api/mentor/explain`).
- Fallback rate exceeds `10%` over any `25`-turn window or daily spend exceeds `₹50` unexpectedly.

## 5. Pilot Feedback Capture & Exit Metrics

Measure per student session (anonymized ratings only):
- Task clarity (`1–5`): Did the student understand what question to ask and what to do next?
- Trust & honesty: Did unknown/unverified items stay clearly labelled?
- Tamil naturalness & readability on mobile (`360px`).
- Proportion of sessions where starters/explorer/follow-ups helped discovery without confusion.
- Exit decision: Proceed to wider controlled pilot, fix prioritized UX items, or revert.
