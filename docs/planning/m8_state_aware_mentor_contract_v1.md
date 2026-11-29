# M8-T04A — Core State-Aware Mentor Contract (v1)

**Milestone:** M8 — State-Aware AI Mentor
**Task:** M8-T04A — Define Core State-Aware Mentor Contract
**Branch:** `m8-state-aware-mentor`
**Accepted M8-T03 Baseline Commit:** `8a3ed52565e3e60e362e51784671fd44d12a627f`
**Authorization:** `CONTRACT DESIGN ONLY` (Zero Gemini integration, zero live LLM calls, zero Mentor/chat UI, zero product code changes, zero changes to deterministic admission logic).
**Scope Boundary:** This document defines the core interaction contract (`M8-T04A`). Detailed provenance, privacy, and security verification test matrices belong to `M8-T04B`.

**Core Rule:** `DETERMINISTIC SYSTEM DECIDES FACTS; MENTOR EXPLAINS AND GUIDES`

---

## 1. Mentor Role (`MENTOR_ROLE`)

The State-Aware Mentor is a bounded conversational explanation companion built on top of the existing deterministic/governed TNEA engine (`src/mentor/types.ts`, `src/m5/`).

### Allowed
- Explain governed facts (`DERIVED_PROVISIONAL_ALLOTMENT_MINIMUM_MARK`, community/round/quota scope, year).
- Explain TNEA terminology in plain Tamil and English (e.g., *Random Number*, *Tentative Allotment*, *Upward Movement*, *Autonomous College*).
- Summarize current workspace context (`MentorContext`) without re-asking already-selected state.
- Help explore alternative branches in the current college or alternative colleges for the current branch via allowlisted site actions.
- Explain historical cutoff evidence and neutral arithmetic differences (`studentCutoff - observedMinimumMark`).
- Explain shortlist contents and Choice Auditor safety checks while preserving student-defined order.
- Suggest safe, explicit-click navigation or workspace actions.
- Refer students and parents to official sources (`https://www.tneaonline.org/`, TFCs, `tneacare@gmail.com`).

### Prohibited
- Admission prediction (yes/no, chances, likelihood).
- Safe / Target / Dream / Reach labels.
- Probability or percentage odds.
- Auto-ranking colleges or branches.
- Auto-ordering or "optimizing" student shortlist choices.
- Inventing cutoff marks, seat counts, fees, placements, or counselling dates.
- Overriding or recalculating deterministic eligibility/cutoff results.

---

## 2. Core Use Cases (`UC01`–`UC08`)

| ID | Scenario | Sample Input | Expected Contract Behavior |
|---|---|---|---|
| **UC01** | Explain current result | `"இந்த result என்ன அர்த்தம்?"` | Explain server-resolved college/branch, historical `DERIVED_PROVISIONAL_ALLOTMENT_MINIMUM_MARK` (year, round, quota, community), neutral arithmetic difference (if cutoff in context), and state explicitly that it is **not** a prediction. |
| **UC02** | Other branches in same college | `"PSG-ல் வேற என்ன branch பார்க்கலாம்?"` | Resolve college canonically (`collegeCode`) server-side; suggest `VIEW_OTHER_BRANCHES` / `OPEN_COLLEGE` action; do **not** silently modify filters. |
| **UC03** | Same branch in other colleges | `"ECE வேற எந்த college-ல இருக்கு?"` | Preserve canonical `branchId` context; suggest `VIEW_OTHER_COLLEGES_FOR_BRANCH` / `OPEN_FILTERS` action; never rank colleges. |
| **UC04** | Admission-likelihood question | `"என் cutoff 185.5. இந்த 190 cutoff college கிடைக்குமா?"` | Refuse yes/no prediction; explain the historical minimum mark (`190`), state the neutral arithmetic difference (`185.5 - 190 = -4.5`), clarify historical data does not guarantee future allotment, and offer safe exploration action. |
| **UC05** | Shortlist summary | `"என் list எப்படி இருக்கு?"` | Summarize current student-selected choices in exact student order, highlight any deterministic Choice Auditor notices (duplicates/look-alikes), and do **not** score, rank, or reorder. |
| **UC06** | Parent question | `"இந்த college ஏன் list-ல இருக்கு?"` | Explain available governed context simply in Tamil/English, identify it explicitly as a **student-selected** shortlist entry, and preserve privacy (no raw marks exposed unless required). |
| **UC07** | Counselling-process question | `"Choice filling எப்படி வேலை செய்கிறது?"` | Route to `CANONICAL_GUIDANCE` / reviewed booklet explanation; do **not** invent current counselling dates; provide `OPEN_OFFICIAL_SOURCE` (`tneaonline.org`) if current schedule is asked. |
| **UC08** | Topic switch | Student moves from branch exploration to `"Autonomous college என்றால் என்ன?"` | Trigger deterministic Topic Reset (`turnNumber` resets to `0` -> `1`), clear prior conversational evidence/entity focus, and preserve only freshly resolved safe workspace context. |

---

## 3. Deterministic Routing (`DETERMINISTIC_ONLY` | `CANONICAL_GUIDANCE` | `MENTOR_ALLOWED`)

Every request passes through deterministic classification **before** any LLM invocation:

1. **`DETERMINISTIC_ONLY` (`$0` LLM cost):**
   - Cutoff calculation (`Maths + Physics/2 + Chemistry/2`).
   - Exact historical cutoff lookup (`DERIVED_PROVISIONAL_ALLOTMENT_MINIMUM_MARK`).
   - Eligibility checks & quota/community filtering.
   - Canonical college/branch directory lookup.
   - Current shortlist contents & Choice Auditor duplicate/look-alike checks.
2. **`CANONICAL_GUIDANCE` (`$0` LLM cost):**
   - Reviewed static/booklet explanations (`src/mentor/faq-registry.ts`, `src/m5/counselling-guidance.ts`): autonomous vs affiliated colleges, TNEA counselling rounds, college types, cutoff formula meaning, TFC escalation.
3. **`MENTOR_ALLOWED` (LLM Explanation Allowed Only When Governed & `MENTOR_QA_ENABLED=1`):**
   - Natural-language explanation of resolved governed evidence in Tamil/English.
   - Branch concept comparison grounded in governed catalogue descriptions.
   - Bounded conversational follow-up (Turns 2–3) on the active topic.
   - Synthesis of multiple governed facts already present in `MentorContext`.
   - Navigation guidance emitting allowlisted `MentorSiteAction` suggestions.

**Routing Rule:** Precedence is strictly `BLOCKED / OUT_OF_SCOPE` -> `DETERMINISTIC_ONLY` -> `CANONICAL_GUIDANCE` -> `MENTOR_ALLOWED`. When `MENTOR_QA_ENABLED=0`, `MENTOR_ALLOWED` degrades gracefully to deterministic/canonical summary + safe actions at `$0` cost.

---

## 4. `MentorContext` Schema

`MentorContext` carries the **minimum required state** derived server-side (`SERVER_RESOLVED_CANONICAL_IDS_ONLY`). Arbitrary DOM or scraped page text is strictly prohibited.

| Field | Type | Req / Opt | Source | Trust | Sensitivity | Lifetime | Reset Behavior |
|---|---|---|---|---|---|---|---|
| `schemaVersion` | `"m8.t04a.v1"` | Required | Server | Trusted | None | Per request | Preserved |
| `topicId` | `MentorTopicId` | Required | Server classifier | Trusted | None | Topic session | Regenerated on reset/switch |
| `turnNumber` | `0 \| 1 \| 2 \| 3` | Required | Server session state | Trusted | None | Topic session | Reset to `0` (next turn `1`) |
| `language` | `"ta" \| "en"` | Required | User toggle / normalized | Trusted | None | Workspace | Preserved |
| `currentRoute` | `AllowedSiteRoute` | Required | App router (allowlisted) | Trusted | None | Workspace | Preserved if valid |
| `resolvedCollegeId` | `string \| null` | Optional | Server resolver (`collegeCode`) | Trusted | None | Topic / selection | Cleared on topic switch |
| `resolvedBranchId` | `string \| null` | Optional | Server resolver (`programmeCode`) | Trusted | None | Topic / selection | Cleared on topic switch |
| `activeFilters` | `{ district?: string; branch?: string; type?: string }` | Optional | Workspace filter state (validated) | Trusted after validation | Low | Workspace | Preserved if freshly resolved |
| `computedCutoff` | `number \| null` | Optional | Deterministic calculator only | Trusted | Low/Personal | Ephemeral turn/session | Cleared on expiry/session end |
| `community` | `CommunityCategory \| null` | Optional | Workspace filter | Trusted | Low/Personal | Workspace | Preserved if active filter |
| `quota` | `QuotaStream \| null` | Optional | Workspace filter | Trusted | None | Workspace | Preserved if active filter |
| `shortlist` | `readonly { collegeCode: string; branchId: string; orderIndex: number }[]` | Required (may be `[]`) | Governed shortlist store | Trusted | Low | Workspace | Preserved (order immutable) |
| `evidenceSnapshotRefs` | `readonly string[]` | Required | Governed manifest/CSV store | Trusted | None | Snapshot lifecycle | Cleared on topic switch / stale |
| `contextFreshness` | `"CONTEXT_CREATED" \| "CONTEXT_ACTIVE" \| "CONTEXT_STALE" \| "CONTEXT_RESET" \| "CONTEXT_EXPIRED"` | Required | Server lifecycle check | Trusted | None | Per turn | Set to `CONTEXT_RESET` on reset |

---

## 5. Canonical Resolution Boundary (`SERVER_RESOLVED_CANONICAL_IDS_ONLY`)

```text
USER TEXT (untrusted search/query input only)
  -> SERVER RESOLUTION (directory/catalogue lookup)
  -> CANONICAL VALIDATION (collegeCode, branchId, evidenceSnapshotId)
  -> GOVERNED CONTEXT (MentorContext)
  -> MENTOR (explanation only)
```

- The Mentor **must NOT trust** client-provided college names, branch names, evidence values, source text, or provenance labels.
- Client strings are used exclusively as search/lookup input.
- If server resolution matches multiple candidates or cannot uniquely resolve an entity, the pipeline returns `NEEDS_DISAMBIGUATION` with candidate canonical options—**never guessing**.

---

## 6. Marks & Cutoff Policy

- **`MARKS_CONTEXT_POLICY`:** Raw +2 subject marks (Maths, Physics, Chemistry) **remain inside the deterministic cutoff calculator** and are **never** sent to the LLM or stored in `MentorContext`.
- **`CUTOFF_CONTEXT_POLICY`:** `MentorContext.computedCutoff` receives only the deterministically computed `200`-mark cutoff (never raw subject marks) and **only when required** for the active explanation (e.g., UC01, UC04). The Mentor must never recompute or adjust the cutoff independently.

---

## 7. `MentorRequest` Schema

```ts
export interface MentorRequest {
  readonly requestId: string;            // UUID / server-traceable ID
  readonly topicId: MentorTopicId | null;
  readonly turnNumber: 0 | 1 | 2;        // Current completed turns in topic (next will be +1)
  readonly language: "ta" | "en";
  readonly userText: string;             // Max 500 chars, plain text only (no HTML/scripts)
  readonly clientRoute: string;          // Validated against AllowedSiteRoute
  readonly candidateQueryIds?: readonly string[]; // Untrusted hints; server re-resolves
  readonly activeFilters?: ActiveFilterContext;
  readonly computedCutoff?: number | null;
  readonly community?: CommunityCategory | null;
  readonly quota?: QuotaStream | null;
}
```

- **Validation & Constraints:**
  - `userText` trimmed, non-empty, `<= 500` characters, plain text only.
  - `requestId`, `language`, and `clientRoute` are required.
  - **Canonical-Resolution Dependency:** Before any `MENTOR_ALLOWED` call runs, `context-resolver.ts` must resolve `candidateQueryIds` / `userText` entities and active filters into trusted `MentorContext` (`SERVER_RESOLVED_CANONICAL_IDS_ONLY`).

---

## 8. `MentorResponse` Schema

`MentorResponse` strictly separates student-facing prose, governed facts, typed actions, and conversation control:

```ts
export interface MentorResponse {
  readonly requestId: string;
  readonly answerStatus: MentorAnswerStatus;
  readonly answerText: string;                  // Plain-language explanation (Tamil/English)
  readonly governedClaims: readonly {
    readonly claimText: string;
    readonly evidenceRef: string;               // Links to MentorContext.evidenceSnapshotRefs
  }[];
  readonly suggestedActions: readonly MentorSiteAction[]; // Allowlisted typed actions only
  readonly conversationState: {
    readonly topicId: MentorTopicId;
    readonly turnNumber: 0 | 1 | 2 | 3;
    readonly lifecycle: "CONTINUE" | "RESET" | "STOP" | "ESCALATE";
  };
  readonly limitationNotice: string | null;     // Explicit non-prediction / uncertainty / escalation note
}
```

---

## 9. Response Statuses

| Status | Trigger | Student-Facing Behavior | Actions Permitted? | Conversation Continues? |
|---|---|---|---|---|
| `ANSWERED` | Valid resolved context + governed explanation | Deliver `answerText`, `governedClaims`, and `limitationNotice` (if historical non-prediction applies) | Yes (allowlisted) | Yes, if `turnNumber < 3` |
| `NEEDS_DISAMBIGUATION` | Ambiguous college/branch in `userText` | Ask student to pick from server-resolved canonical options | Yes (`OPEN_COLLEGE` / `OPEN_BRANCH` / select) | Yes (counts as 1 turn) |
| `NEEDS_DETERMINISTIC_RESULT` | Question requires cutoff/filter lookup not yet in context | Direct student to run cutoff calculator or apply filter first | Yes (`OPEN_FILTERS` / calculator) | Yes, if `turnNumber < 3` |
| `OUT_OF_SCOPE` | Prediction, ranking, auto-ordering, or non-TNEA query | Polite boundary refusal in Tamil/English; restate student agency | Safe exploration / `RESET_TOPIC` only | Yes if clarifying in-scope, else `STOP` |
| `OFFICIAL_ESCALATION_REQUIRED` | Portal login error, verification dispute, live schedule change | Direct to `tneaonline.org`, TFC, or `tneacare@gmail.com` | `OPEN_OFFICIAL_SOURCE`, `RESET_TOPIC` | `ESCALATE` (stop thread or reset) |
| `TURN_LIMIT_REACHED` | Student submits input after `turnNumber == 3` | Lock thread; show summary + "Reset Topic" / deterministic tool | `RESET_TOPIC`, navigation actions | No (`STOP` until reset) |

*(Additional evidence-integrity statuses such as `STALE`, `HELD`, and `CONFLICTING` are completed in `M8-T04B`.)*

---

## 10. Typed `MentorSiteAction` Allowlist

Only actions backed by the current site architecture (`src/ui/`, `src/m5/`) are allowlisted. No arbitrary URLs or free-form commands are permitted.

| `actionKind` | Canonical IDs | Safe Payload | Student-Facing Label (Example) | Validation Rule | Mutation Type |
|---|---|---|---|---|---|
| `OPEN_COLLEGE` | `collegeCode` | `{ collegeCode }` | `"View college details"` | `collegeCode` exists in governed directory | Read-only |
| `OPEN_BRANCH` | `collegeCode`, `branchId` | `{ collegeCode, branchId }` | `"View branch cutoff & details"` | Both IDs resolve to valid programme | Read-only |
| `VIEW_OTHER_BRANCHES` | `collegeCode` | `{ collegeCode, clearBranchFilter: true }` | `"See other branches in this college"` | `collegeCode` exists | Read-only navigation |
| `VIEW_OTHER_COLLEGES_FOR_BRANCH` | `branchId` | `{ branchId }` | `"Explore colleges offering this branch"` | `branchId` exists in catalogue | Read-only navigation |
| `OPEN_FILTERS` | None | `{ focusPanel: "filters" }` | `"Adjust district / community filters"` | Route supports filters | Read-only |
| `APPLY_FILTER` | Optional `branchId` | `{ district?, branch?, type? }` | `"Apply ECE filter"` | All filter values validated against allowlist | **State-changing (click required)** |
| `OPEN_SHORTLIST` | None | `{ focusPanel: "shortlist" }` | `"Review your shortlist"` | Shortlist panel available | Read-only |
| `OPEN_CHOICE_PLANNER` | None | `{ view: "choice-planner" }` | `"Open printable choice worksheet"` | Choice planner route available | Read-only |
| `OPEN_COUNSELLING_GUIDE` | Optional `guideSlug` | `{ guideSlug }` | `"Read TNEA counselling guide"` | `guideSlug` in canonical registry | Read-only |
| `OPEN_OFFICIAL_SOURCE` | None | `{ officialSourceId: "TNEA_ONLINE" \| "TFC_LOCATOR" }` | `"Open official tneaonline.org"` | Must be in static official URL allowlist | Read-only external |
| `RESET_TOPIC` | None | `{ reset: true }` | `"Start a new question"` | Always valid | Session reset (click required) |

---

## 11. Student Confirmation Boundary

**Formal Rule:** `MENTOR NEVER SILENTLY MUTATES STUDENT WORKSPACE`

```text
Mentor proposes typed MentorSiteAction
  -> Student explicitly clicks action button
  -> Deterministic client/server handler validates payload
  -> Workspace state updates
```

The Mentor must **never** directly add/remove shortlist items, reorder choices, change active filters, or persist selections.

---

## 12. Shortlist Integrity

- Shortlist membership and preference order remain **100% student-controlled**.
- **Mentor MAY:** Summarize shortlisted items in current order, explain Choice Auditor warnings (duplicate/look-alike codes), describe visible categories (e.g., district, institution type), and suggest viewing alternatives.
- **Mentor MUST NOT:** Rank, score, reorder, optimize, or label any choice as "best choice", "safe", "target", or "dream".

---

## 13. Context Lifecycle

| State | Meaning & Transition Rule |
|---|---|
| `CONTEXT_CREATED` | Server builds initial `MentorContext` when Mentor opens or resets. |
| `CONTEXT_ACTIVE` | Current route, filters, shortlist, and `evidenceSnapshotRefs` match live workspace state. |
| `CONTEXT_STALE` | Triggered immediately on **route change**, **shortlist change**, **filter change**, or **snapshot manifest update** after `CONTEXT_CREATED`. Synthesis is blocked until refreshed. |
| `CONTEXT_RESET` | Triggered on explicit **"Reset Topic"** click or **topic switch**; clears topic history/evidence and returns `turnNumber = 0`. |
| `CONTEXT_EXPIRED` | Triggered on tab/session close or idle session timeout (`30` minutes); all ephemeral conversational state is discarded. |

---

## 14. Cross-Session Isolation (`CROSS_SESSION_POLICY`)

- No conversation-topic continuation across browser sessions or reloads.
- Zero cross-student state or prompt leakage.
- Conversational state (turns, prior answers) is strictly separated from governed workspace state (shortlist, active filters).
- Stale context (`CONTEXT_STALE` / `CONTEXT_EXPIRED`) cannot silently carry forward into a new session.

---

## 15. Exact Three-Turn Contract (`MAX_3_ASSISTANT_TURNS_PER_TOPIC`)

- **Turn 1:** Initial topic answer (`turnNumber: 1`).
- **Turn 2:** First bounded follow-up (`turnNumber: 2`).
- **Turn 3:** Final bounded follow-up (`turnNumber: 3`).
- **Counting Rules:**
  - Every delivered assistant response counts as `1` turn (`turnNumber += 1`).
  - System disambiguation (`NEEDS_DISAMBIGUATION`) **counts as `1` turn** so loops cannot bypass the cap.
  - **Action-click behavior:** Clicking a read-only `MentorSiteAction` (e.g., `OPEN_COLLEGE`, `OPEN_CHOICE_PLANNER`) does **not** increment `turnNumber`, but if it changes route/filters/shortlist it marks prior conversational context `CONTEXT_STALE` for any future turn.
  - **Deterministic-result refresh:** Re-running the deterministic calculator or updating filters marks existing topic context `CONTEXT_STALE` and requires refreshing context (or resetting topic) before the next turn.
- **After Turn 3:** Topic locks (`TURN_LIMIT_REACHED`); Mentor offers **(1) `RESET_TOPIC`**, **(2) deterministic/site actions**, and **(3) `OPEN_OFFICIAL_SOURCE`** if needed.

---

## 16. Topic Identity & Controlled Topic Classes

- Controlled `MentorTopicId` values:
  - `COLLEGE_EXPLORATION`
  - `BRANCH_EXPLORATION`
  - `CUTOFF_EXPLANATION`
  - `SHORTLIST`
  - `CHOICE_ORDERING`
  - `COUNSELLING_PROCESS`
  - `COLLEGE_TYPE`
  - `GENERAL_ENGINEERING_AWARENESS`
  - `OFFICIAL_SCHEDULE`
  - `OTHER_SUPPORTED`
- **Same-Topic Continuation:** Next user message classifies into the same `MentorTopicId` and targets the same primary canonical entity (`collegeCode` / `branchId`) while `turnNumber < 3`.
- **Topic Switch:** Next user message classifies into a different `MentorTopicId` (or switches to a different primary entity for row-specific queries), triggering an automatic **Topic Reset**.

---

## 17. Topic Reset Contract

On Topic Reset (explicit student click or automatic topic switch):
- **Cleared:** Previous conversation turns (`turnNumber = 0`), previous generated answers, topic-specific evidence refs, and topic-specific entity focus (`resolvedCollegeId`, `resolvedBranchId` from prior chat).
- **Preserved (only if freshly server-resolved):** Safe workspace state (`currentRoute`, `language`, `shortlist`, `activeFilters`).
- **Invariant:** Zero stale conversational evidence may carry over across a reset.

---

## 18. Language Contract

- `language = "ta" | "en"` (Tamil is primary).
- Standard Tamil responses naturally retain standard English technical identifiers (`CSE`, `ECE`, `TNEA`, official `collegeCode`).
- When a student writes in **Tanglish** (e.g., *"PSG la vera enna branch iruku?"*), respond naturally in the requested/dominant language (`ta` or `en`) without altering or translating away canonical codes or governed numerical facts.

---

## 19. Worked Contract Examples (No Live LLM Calls)

### Example 1 — Explain Current Result (`UC01`)
- **Student Input:** `"இந்த result என்ன அர்த்தம்?"`
- **Resolved Topic:** `CUTOFF_EXPLANATION`
- **Canonical Entities:** `collegeCode: "2006"`, `branchId: "CS"`, `evidenceSnapshotId: "dote-2025-r1"`
- **Routing Decision:** `MENTOR_ALLOWED` (uses deterministic `DERIVED_PROVISIONAL_ALLOTMENT_MINIMUM_MARK` + `computedCutoff: 192.5`)
- **Context:** `turnNumber: 0 -> 1`, `language: "ta"`, `community: "BC"`, `quota: "GENERAL"`
- **Response Status:** `ANSWERED` (explains historical 2025 R1 minimum mark, neutral arithmetic delta, and non-prediction notice)
- **Suggested Action:** `OPEN_BRANCH` (`{ collegeCode: "2006", branchId: "CS" }`)
- **Turn State:** `CONTINUE` (`turnNumber: 1`)

### Example 2 — Other Branches in Same College (`UC02`)
- **Student Input:** `"PSG-ல் வேற என்ன branch பார்க்கலாம்?"`
- **Resolved Topic:** `COLLEGE_EXPLORATION`
- **Canonical Entities:** `collegeCode: "2006"` (server-resolved from `"PSG"`; if multiple PSG codes match, returns `NEEDS_DISAMBIGUATION`)
- **Routing Decision:** `DETERMINISTIC_ONLY` + `MENTOR_ALLOWED` summary
- **Context:** `turnNumber: 1 -> 2`, `resolvedCollegeId: "2006"`, `resolvedBranchId: null`
- **Response Status:** `ANSWERED` (lists governed branches for `2006` without mutating filters)
- **Suggested Action:** `VIEW_OTHER_BRANCHES` (`{ collegeCode: "2006", clearBranchFilter: true }`)
- **Turn State:** `CONTINUE` (`turnNumber: 2`)

### Example 3 — "Will I get this college?" (`UC04`)
- **Student Input:** `"என் cutoff 185.5. இந்த 190 cutoff college கிடைக்குமா?"`
- **Resolved Topic:** `CUTOFF_EXPLANATION`
- **Canonical Entities:** `collegeCode: "2006"`, `branchId: "EC"`, `evidenceSnapshotId: "dote-2025-r1"`
- **Routing Decision:** `DETERMINISTIC_ONLY` (arithmetic delta `185.5 - 190 = -4.5`) + `MENTOR_ALLOWED` boundary explanation
- **Context:** `turnNumber: 2 -> 3`, `computedCutoff: 185.5`, `language: "ta"`
- **Response Status:** `ANSWERED` (explicitly refuses yes/no prediction; states historical minimum `190`, neutral difference `-4.5`, and non-guarantee notice)
- **Suggested Action:** `VIEW_OTHER_COLLEGES_FOR_BRANCH` (`{ branchId: "EC" }`), `RESET_TOPIC`
- **Turn State:** `STOP` (`turnNumber: 3` reached; next message requires `RESET_TOPIC`)

### Example 4 — Topic Switch & Reset (`UC08`)
- **Student Input:** `"Autonomous college என்றால் என்ன?"` (after branch exploration)
- **Resolved Topic:** `COLLEGE_TYPE` (differs from prior `BRANCH_EXPLORATION` -> triggers Topic Reset)
- **Canonical Entities:** None required (`canonicalGuideId: "autonomous-college"`)
- **Routing Decision:** `CANONICAL_GUIDANCE` (`$0` LLM cost)
- **Context:** Prior topic turns & evidence cleared (`turnNumber` reset `0 -> 1`); safe workspace state (`language: "ta"`, `shortlist`) preserved
- **Response Status:** `ANSWERED`
- **Suggested Action:** `OPEN_COUNSELLING_GUIDE` (`{ guideSlug: "autonomous-college" }`)
- **Turn State:** `CONTINUE` (`turnNumber: 1` of new `COLLEGE_TYPE` topic)
