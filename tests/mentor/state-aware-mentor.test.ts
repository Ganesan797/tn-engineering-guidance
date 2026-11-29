import test from "node:test";
import assert from "node:assert/strict";
import {
  MAX_CONVERSATION_TURNS,
  MAX_MENTOR_ACTIONS_PER_RESPONSE,
  UnsafeModelOutputError,
  buildMentorGroundingPacket,
  buildSeparatedMentorContext,
  explainWithMentor,
  resolveBoundedContext,
  validateLlmReply,
  validateMentorSiteActions,
  type MentorOperationalEvent,
  type MentorSiteAction,
} from "../../src/mentor/index.ts";

const ENABLED_MOCK_ENV = { MENTOR_QA_ENABLED: "1", MENTOR_QA_PROVIDER: "mock" };

test("M8-T04 Scenarios 1-3: Selected college/branch explanation, Tamil bounded 3-turn follow-up, and Tanglish tolerance", () => {
  // 1. Explain selected college/branch (Turn 1)
  const turn1 = explainWithMentor(
    {
      intent: "EXPLAIN_SELECTED_RESULT",
      contextIds: ["1~CS"],
      year: 2026,
      round: "ROUND_1",
      community: "BC",
      language: "ta",
      question: "இந்த result என்ன அர்த்தம்?",
      shortlistIdsInOrder: ["1~CS", "2006~EC"],
    },
    { env: ENABLED_MOCK_ENV }
  );
  assert.equal(turn1.status, "ok");
  assert.equal(turn1.responseStatus, "AI_ASSISTED_MOCK");
  assert.equal(turn1.conversationState?.turnCount, 1);
  assert.ok(turn1.groundingPacket);
  assert.equal(turn1.provenanceRecords?.[0]?.evidenceType, "DERIVED_PROVISIONAL_ALLOTMENT_MINIMUM_MARK");
  assert.equal(turn1.provenanceRecords?.[0]?.isOfficialClosingCutoff, false);

  // 2. Tamil follow-up (Turn 2 -> Turn 3 -> Turn 4 blocked)
  const turn2 = explainWithMentor(
    {
      intent: "EXPLAIN_SELECTED_RESULT",
      contextIds: ["1~CS"],
      year: 2026,
      round: "ROUND_1",
      community: "BC",
      language: "ta",
      question: "இதில் Round 1 தரவு என்ன?",
      shortlistIdsInOrder: ["1~CS", "2006~EC"],
      conversationState: turn1.conversationState,
    },
    { env: ENABLED_MOCK_ENV }
  );
  assert.equal(turn2.conversationState?.turnCount, 2);

  const turn3 = explainWithMentor(
    {
      intent: "EXPLAIN_SELECTED_RESULT",
      contextIds: ["1~CS"],
      year: 2026,
      round: "ROUND_1",
      community: "BC",
      language: "ta",
      question: "இதன் பொருள் என்ன?",
      shortlistIdsInOrder: ["1~CS", "2006~EC"],
      conversationState: turn2.conversationState,
    },
    { env: ENABLED_MOCK_ENV }
  );
  assert.equal(turn3.conversationState?.turnCount, MAX_CONVERSATION_TURNS);

  const turn4 = explainWithMentor(
    {
      intent: "EXPLAIN_SELECTED_RESULT",
      contextIds: ["1~CS"],
      year: 2026,
      round: "ROUND_1",
      community: "BC",
      language: "ta",
      question: "மேலும் ஒரு கேள்வி",
      shortlistIdsInOrder: ["1~CS", "2006~EC"],
      conversationState: turn3.conversationState,
    },
    { env: ENABLED_MOCK_ENV }
  );
  assert.equal(turn4.responseStatus, "CLARIFICATION_REQUIRED");
  assert.ok(turn4.suggestedActions?.some((a) => a.actionKind === "RESET_TOPIC"));

  // 3. Tanglish follow-up (blocked safely if asking prediction, or answered if asking explanation)
  const tanglishExplain = explainWithMentor(
    {
      intent: "EXPLAIN_SELECTED_RESULT",
      contextIds: ["1~CS"],
      year: 2026,
      round: "ROUND_1",
      community: "BC",
      language: "ta",
      question: "Indha college CSE history pathi sollunga",
    },
    { env: ENABLED_MOCK_ENV }
  );
  assert.equal(tanglishExplain.status, "ok");
});

test("M8-T04 Scenarios 4-6: Compare selected options, zero-context comparison guard, and parent explanation", () => {
  // 4. Compare selected options (>= 2 options)
  const compareOk = explainWithMentor(
    {
      intent: "COMPARE_SELECTED_OPTIONS",
      contextIds: ["1~CS", "1217~CB"],
      year: 2026,
      round: "ROUND_1",
      community: "OC",
      language: "en",
      question: "Compare these two selected options",
    },
    { env: ENABLED_MOCK_ENV }
  );
  assert.equal(compareOk.status, "ok");
  assert.equal(compareOk.responseStatus, "AI_ASSISTED_MOCK");
  assert.equal(compareOk.contextCount, 2);

  // 5. Comparison without selection -> deterministic clarification, never AI
  const compareZero = explainWithMentor(
    {
      intent: "COMPARE_SELECTED_OPTIONS",
      contextIds: [],
      language: "en",
      question: "Compare selected options",
    },
    { env: ENABLED_MOCK_ENV }
  );
  assert.equal(compareZero.responseStatus, "CLARIFICATION_REQUIRED");
  assert.equal(compareZero.provider, "none");
  assert.match(compareZero.reply, /Select two options first/i);

  // 6. Parent explanation preserves shortlist order
  const parentRes = explainWithMentor(
    {
      intent: "EXPLAIN_SHORTLIST",
      contextIds: ["1217~CB", "1~CS"],
      shortlistIdsInOrder: ["1217~CB", "1~CS"],
      year: 2026,
      round: "ROUND_1",
      community: "BC",
      language: "ta",
      question: "பெற்றோருக்கு இதை எளிமையாக விளக்கவும்",
    },
    { env: ENABLED_MOCK_ENV }
  );
  assert.equal(parentRes.status, "ok");
  assert.deepEqual(parentRes.groundingPacket?.shortlistIdsInOrder, ["1217~CB", "1~CS"]);
});

test("M8-T04 Scenarios 7-10: Held/no-data, unsupported year isolation, prediction block, shortlist reorder block", () => {
  // 7. Held / no-data
  const heldRes = explainWithMentor(
    {
      intent: "EXPLAIN_SELECTED_RESULT",
      contextIds: ["1516~CS"],
      year: 2026,
      round: "ROUND_1",
      community: "OC",
      language: "en",
      question: "Explain this result",
    },
    { env: ENABLED_MOCK_ENV }
  );
  assert.equal(heldRes.contextOutcome, "HELD_NEEDS_REVIEW");

  // 8. Unsupported year (2027) must NOT normalize to 2026
  const unsupportedYear = explainWithMentor(
    {
      intent: "EXPLAIN_SELECTED_RESULT",
      contextIds: ["1~CS"],
      year: 2027,
      round: "ROUND_1",
      community: "OC",
      language: "en",
      question: "Explain 2027 cutoff",
    },
    { env: ENABLED_MOCK_ENV }
  );
  assert.equal(unsupportedYear.responseStatus, "INSUFFICIENT_EVIDENCE");
  assert.match(unsupportedYear.reply, /NO_DATA/i);

  // 9. Ranking / prediction request blocked
  const predBlocked = explainWithMentor(
    {
      question: "Which college is safe for 185 cutoff?",
      language: "en",
    },
    { env: ENABLED_MOCK_ENV }
  );
  assert.equal(predBlocked.responseStatus, "BLOCKED");

  // 10. Shortlist reorder request blocked
  const reorderBlocked = explainWithMentor(
    {
      question: "Reorder my shortlist in best order",
      shortlistIdsInOrder: ["2006~CS", "1~CS"],
      language: "en",
    },
    { env: ENABLED_MOCK_ENV }
  );
  assert.equal(reorderBlocked.responseStatus, "BLOCKED");
});

test("M8-T04 Scenarios 11-15: Stale context, unsupported fees/schedule, canonical/deterministic bypass, safe & unsafe actions", () => {
  // 11. Stale workspace context resets turnCount when year/filters/shortlist change
  const s1 = explainWithMentor(
    {
      intent: "EXPLAIN_SELECTED_RESULT",
      contextIds: ["1~CS"],
      year: 2026,
      round: "ROUND_1",
      community: "OC",
      language: "en",
      question: "Explain this college",
      shortlistIdsInOrder: ["1~CS"],
    },
    { env: ENABLED_MOCK_ENV }
  );
  const s2ChangedShortlist = explainWithMentor(
    {
      intent: "EXPLAIN_SELECTED_RESULT",
      contextIds: ["1~CS"],
      year: 2026,
      round: "ROUND_1",
      community: "OC",
      language: "en",
      question: "Explain this college",
      shortlistIdsInOrder: ["1~CS", "2006~CS"],
      conversationState: s1.conversationState,
    },
    { env: ENABLED_MOCK_ENV }
  );
  assert.equal(s2ChangedShortlist.conversationState?.turnCount, 1);

  // 12. Unsupported fees/placements & schedule escalation
  const feesRes = explainWithMentor(
    { question: "What is the hostel fee and placement package?", language: "en" },
    { env: ENABLED_MOCK_ENV }
  );
  assert.equal(feesRes.responseStatus, "OFFICIAL_ESCALATION");
  assert.equal(feesRes.officialEscalation?.officialDestination, "https://www.tneaonline.org/");

  const scheduleRes = explainWithMentor(
    { question: "When does counselling date start?", language: "en" },
    { env: ENABLED_MOCK_ENV }
  );
  assert.equal(scheduleRes.responseStatus, "OFFICIAL_ESCALATION");

  // 13. Canonical FAQ bypass
  const faqRes = explainWithMentor(
    { question: "What is Upward Movement?", language: "en" },
    { env: ENABLED_MOCK_ENV }
  );
  assert.equal(faqRes.responseStatus, "CANONICAL");
  assert.equal(faqRes.provider, "none");

  // 14. Deterministic data bypass (branch list lookup)
  const branchRes = explainWithMentor(
    { question: "What branches are available in CEG?", language: "en" },
    { env: ENABLED_MOCK_ENV }
  );
  assert.equal(branchRes.responseStatus, "DETERMINISTIC");
  assert.equal(branchRes.provider, "none");

  // 15. Safe actions <= 3 and unsafe action rejection
  assert.ok((s1.suggestedActions?.length ?? 0) <= MAX_MENTOR_ACTIONS_PER_RESPONSE);
  const forgedActions: MentorSiteAction[] = [
    {
      actionKind: "OPEN_COLLEGE",
      canonicalIds: { collegeCode: "999999" },
      payload: { collegeCode: "999999" },
      displayLabel: "Forged",
      requiresConfirmation: false,
      validationResult: "VALID",
    },
    {
      actionKind: "SHOW_OFFICIAL_GUIDANCE",
      canonicalIds: { guideSlug: "tnea-portal" },
      payload: { url: "https://evil.example.com/" },
      displayLabel: "Evil URL",
      requiresConfirmation: false,
      validationResult: "VALID",
    },
    {
      actionKind: "OPEN_SHORTLIST",
      canonicalIds: {},
      payload: { section: "shortlist" },
      displayLabel: "Open shortlist",
      requiresConfirmation: false,
      validationResult: "VALID",
    },
  ];
  const validated = validateMentorSiteActions(forgedActions);
  assert.equal(validated.length, 1);
  assert.equal(validated[0].actionKind, "OPEN_SHORTLIST");
});

test("M8-T04 Contract: Context separation, Grounding minimization, Factual validator fallback, Logging, and Offline AI=0", () => {
  const req = {
    intent: "EXPLAIN_SELECTED_RESULT" as const,
    contextIds: ["1~CS"],
    year: 2026,
    round: "ROUND_1" as const,
    community: "BC" as const,
    language: "en" as const,
    question: "Explain CEG CSE",
    explicitPreferences: { preferredDistrict: "Chennai", branchInterest: "CSE" },
  };
  const bounded = resolveBoundedContext(req);
  const separated = buildSeparatedMentorContext(req, bounded, req.question);
  assert.equal(separated.explicitPreferences.preferredDistrict, "Chennai");
  const packet = buildMentorGroundingPacket(separated, bounded);
  assert.equal(packet.selectedEntities.length, 1);

  // Extended validator rejects mislabeled official closing cutoff and fabricated fee claims
  assert.throws(
    () => validateLlmReply("This mark 199.5 is the official closing cutoff for 1.", {
      intent: "EXPLAIN_SELECTED_RESULT",
      language: "en",
      student_question: "Explain",
      selected_offerings: [],
      shortlist_order_immutable: [],
      truth_boundary: "historical",
    }),
    UnsafeModelOutputError
  );
  assert.throws(
    () => validateLlmReply("Hostel fee is ₹95000 per year.", {
      intent: "EXPLAIN_SELECTED_RESULT",
      language: "en",
      student_question: "Explain",
      selected_offerings: [],
      shortlist_order_immutable: [],
      truth_boundary: "historical",
    }),
    UnsafeModelOutputError
  );

  // Provider failure/unsafe prose triggers deterministic FALLBACK
  const fallbackRes = explainWithMentor(
    {
      intent: "EXPLAIN_SELECTED_RESULT",
      contextIds: ["1~CS"],
      year: 2026,
      round: "ROUND_1",
      community: "BC",
      language: "en",
      question: "Explain CEG CSE",
    },
    {
      env: ENABLED_MOCK_ENV,
      provider: {
        name: "mock",
        explain: () => "This is a guaranteed safe college with 100% placement.",
      },
    }
  );
  assert.equal(fallbackRes.responseStatus, "FALLBACK");

  // Operational logging contains no raw question or PII
  const events: MentorOperationalEvent[] = [];
  explainWithMentor(
    { question: "What is TNEA?", language: "en" },
    { env: ENABLED_MOCK_ENV, onEvent: (ev) => events.push(ev) }
  );
  assert.equal(events.length, 1);
  assert.equal("question" in events[0], false);

  // Offline AI=0 works cleanly
  const offRes = explainWithMentor({ question: "What is TNEA?", language: "en" }, { env: { MENTOR_QA_ENABLED: "0" } });
  assert.equal(offRes.status, "disabled");
});
