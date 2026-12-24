# TN Engineering Guidance — M11–M12 Review & Experience Improvement Plan (v1)

**Date:** `2026-12-24`  
**Owner:** Ganesan  
**Baseline Public `main`:** `17f50328964c1f7dfd7bed03cee7dfaba6ffea08`  
**Mission Authority:** `docs/product/product_mission.md` (**Mission V2.1**)  
**Status:** Gate 0 aligned; Release A (`T1 + T2`) locked for owner authorization.

---

## Summary of Incremental Delivery Plan (Releases A, B, C)

- **Release A (`T1 + T2` — Highest Priority):** Consolidate adaptive understanding into a single normalized request plan before premature legacy early-returns (`T1`), and build grounded, concise, decision-oriented answer synthesis with unified provenance/status (`T2`).
- **Release B (`T3 + T4`):** Thin unified evidence registry & prioritized primary-source coverage (`T3`), plus compact, scannable mobile-first dynamic presentation (`T4`).
- **Release C (`T5 + T6`):** Learner-stage personalization (`T5`) and integrated student-controlled practical decision support (`T6`).

---

## Release A Lock-In Addendum (Mission V2.1)

Following the independent third-person read-only review (`Agree with bounded changes`) and the Mission V2.1 update, **Release A (`T1 + T2`)** locks in the following bounded additions before coding begins:

### 1. Five Independent-Review Corrections Locked Into Release A
1. **Expand `priorPublicContext` in `T1` (`src/mentor/index.ts:2032–2039`):** Explicitly pass sanitized `activeTask`, `historicalContext.collegeCodes`, and `comparisonContext` (canonical college/branch IDs only — zero marks, community, or PII) into `adaptiveInterpreter.interpret()` so follow-ups (*"same college"*, *"under 7.5%"*, *"which one is more affordable"*) resolve generically.
2. **Verify `adaptiveInterpreter` runtime wiring (`scripts/mvp-server.mjs:48–61, 681–683`):** Account for the 7-condition gate (specifically confirming that `!isM9OpenPreview()` does not silently disable adaptive interpretation in authorized staging).
3. **Unify `responseStatus` & provenance telemetry in `T2` (`src/mentor/index.ts:2286–2301`):** Stop emitting `AI_ASSISTED_MOCK` when live external Gemini succeeds; drive displayed reply, source badge, and operational logs from one final response plan.
4. **Tight Gate 0 baseline trace bound:** Complete pre-code verification with `/api/version` + 8 redacted traces (`UX-01`–`UX-08`) rather than an open-ended audit.
5. **Administrative status & mission alignment:** Reconcile `PROJECT_STATUS.md` (`17f50328` pushed) and `docs/product/product_mission.md` (Mission V2.1) cleanly before coding starts.

### 2. Track-Agnostic Request-Plan Fields (Mission V2.1)
To uphold the Mission V2.1 track-agnostic architectural rule without expanding TNEA deterministic scope prematurely, the normalized `T1` request plan MUST include two track-agnostic fields:
- `activeTrack: "tnea" | "tn_awareness"`
- `learnerStage: "zero_knowledge" | "exploring" | "deciding"`

When `activeTrack === "tn_awareness"`, the Mentor provides bounded, neutral, non-hallucinated all-stream awareness pointing to official Tamil Nadu portals and schemes (`7.5%`, `Pudhumai Penn`, `Tamil Pudhalvan`, `Naan Mudhalvan`, `14417`) without invoking TNEA cutoff/college assumptions.

### 3. Frozen Release A Evaluation Set Additions (`UX-07` & `UX-08`)
Two non-engineering beginner prompts are added to the frozen Release A evaluation pack alongside `UX-01`–`UX-06`:
- **`UX-07` (Bio-Maths beginner):** `"12th Bio-Maths mudichiten, enna padikkalam?"`
- **`UX-08` (Commerce/Arts beginner):** `"12th Commerce mudichiten, engineering illama vera enna good options irukku?"`
