# M7 Wave 2 — five student reports and proposed corrections

**Status:** Feedback recorded; fixes proposed, not implemented or accepted here.
**Review baseline:** `1272fd0ed3af0182a6d7c168ac75dfb7c508a7b7` (main). The participants' exact build is unknown.

**2026-12-18 owner priority update:** All feedback correction tasks **SF-01–SF-06 are P0** and will be considered sequentially, one task at a time, under the [Wave 2 implementation plan](m7_wave_2_implementation_plan_v1.md). The P1/P2 labels and two-track framing below remain the original report snapshot, not current authorization. No task has been authorized or implemented by this update. The five accounts remain qualitative feedback; the reported AI interactions do not establish provider, deployed build, consent arrangement or authorized student AI use.

## Evidence and limits

Ganesan supplied five accounts, two annotated college-detail screenshots and Antigravity's summary. This is a consolidated, anonymized interpretation, not a copy of its local draft. Keep this set separate from [Wave 1](m7_wave_1_feedback_and_action_report_v1.md) (four students and a teacher). Wave 2 is a tracking label; formal pilot status, overlap with Wave 1, dates of individual sessions, consent, access mode and live provider use are not established. Do not count these as authenticated Gemini tests or infer authorization from feedback. Reconcile access with the [owner-only pilot plan](current_execution_plan.md) before further student AI testing. No participant identifiers, transcripts or screenshots included.

| ID | Preserve | Friction or request |
|---|---|---|
| S01 | Guided progression from engineering basics through branch differences and choice; Mentor | Short orientation video; college website, placements and facilities; district missing; replying yes did not continue the documents offer |
| S02 | Easy explanations and doubt clarification | Slow response; no measured latency supplied |
| S03 | Helpful content | More visual engagement, suggested animation |
| S04 | Cutoff calculation, search and AI | Too many simultaneous options |
| S05 | Clear detailed explanations | Reading fatigue; wants to skip familiar sections and jump to a topic |

These are qualitative signals, not a usability pass rate. Preserve the beginner path and offer shortcuts for specific questions. Do not put every lesson on one screen.

## Track 1 — correctness and useful next steps (first PR)

- [ ] **SF-01 · P0 · Codex — continue the immediately preceding offer.** Reproduce an offer to explain application documents followed by “yes”. The report describes failure unless the question is repeated; the screenshots cover only the college page. Antigravity reports missing affirmative handling; confirm the failing route before editing. Reuse existing conversation state for one pending, non-sensitive offer. Test yes / ஆமாம் / சரி / aama / sollunga, decline, explicit topic change, reset, expiry and a bare yes with no offer. Continue once with the reviewed answer or ask a short clarification. Never treat assent as permission to store data, submit choices or change a shortlist.
- [ ] **SF-02a · P0 · Antigravity — reconcile district 1408.** The IFET title includes Villupuram while the district field says “Not known”. [Cohort metadata](../../src/m5/cohort-metadata.ts) lists Villupuram; [the renderer](../../src/ui/m4-governed-pilot.ts#L339) reads the projected district only, unlike type. [The M4 projection](../../src/m4/governed-pilot.ts) suppresses conflicts and gates fields. Trace the actual directory input, identity, applicable approval and holds. Do not parse the title or bypass a hold. If approved, show the same district in results, filters, detail and comparison. Otherwise explain the verification gap and record the decision needed. Scan the existing cohort for similar mismatches; report counts, no new census.
- [ ] **SF-02b · P1 · Antigravity — replace the dead end.** The second screenshot shows the generic additional-details notice. Offer a verified institution link when available; otherwise explain how to check the college code, department facilities and year-specific placement report with the institution. Test both states in Tamil and English. Never infer outcomes or fabricate URLs.

SF-01 and SF-02 can run independently from a verified base. Keep separate commits and one integrated check. Preserve evidence, privacy, marks-free exploration and student-controlled ordering.

## Track 2 — findability and response time (separate follow-up PR)

- [ ] **SF-03 · P1 · Antigravity:** Keep one guided start plus a compact topic index. Make branch learning, cutoff, college search and counselling directly reachable. Verify students can skip ahead and return without losing context. Keep supporting detail expandable.
- [ ] **SF-04 · P1 · Codex:** Measure time to feedback and answer completion by response path before changing behavior. Compare like-for-like on mobile; test slow/error recovery and repeat-send prevention. Log no question text or personal inputs. Do not change provider based on a single report.
- [ ] **SF-05 · P2 · Ganesan:** Decide later on the Wave 1 F-04 request for an optional one-minute Tamil walkthrough with captions/text. Trial explanatory visuals only where they aid understanding. Respect reduced motion and low bandwidth; no autoplay or release dependency.

## SF-06 — one acceptance record

For each item record status, exact tested SHA, reproduction and result, relevant tests and sanitized evidence. Check Tamil and English at 360/390px and desktop, AI-off navigation and held-field behavior. Before integration run typecheck and the full offline suite. Keep engineering checks, owner acceptance and any separately authorized student retest distinct.

**Owner walkthrough:** Start without marks, understand one branch, ask a follow-up, inspect IFET 1408, identify what to verify independently and reach the official counselling next step. Also start directly from a known topic. Record remaining blockers and decisions once. No M10 closure, merge, deployment or access change follows from this report.
