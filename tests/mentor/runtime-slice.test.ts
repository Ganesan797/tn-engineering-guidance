import test from "node:test";
import assert from "node:assert/strict";
import {
  MentorSessionStore,
  handleMentorRequest,
  validateMentorSiteActions,
  type MentorExplanationProvider,
  type MentorSiteAction,
  type RuntimeOperationalLog,
} from "../../src/mentor/index.ts";

test("M8-T05 Routing: deterministic, mentor, and canonical-guidance routes", async () => {
  // Canonical guidance ($0 bypass)
  const canonical = await handleMentorRequest({
    question: "What is Upward Movement?",
    language: "en",
  });
  assert.equal(canonical.routingClass, "CANONICAL_GUIDANCE");
  assert.equal(canonical.responseStatus, "CANONICAL");
  assert.equal(canonical.provider, "none");

  // Deterministic route (UC02 other branches)
  const deterministic = await handleMentorRequest({
    contextIds: ["1~CS"],
    question: "இந்த college-ல வேற என்ன branch இருக்கு?",
    language: "ta",
  });
  assert.equal(deterministic.routingClass, "DETERMINISTIC_ONLY");
  assert.equal(deterministic.responseStatus, "DETERMINISTIC");
  assert.equal(deterministic.provider, "none");

  // Mentor route (UC01 explain result)
  const mentor = await handleMentorRequest({
    intent: "EXPLAIN_SELECTED_RESULT",
    contextIds: ["1~CS"],
    year: 2026,
    round: "ROUND_1",
    community: "BC",
    language: "ta",
    question: "இந்த result என்ன அர்த்தம்?",
  });
  assert.equal(mentor.routingClass, "MENTOR_ALLOWED");
  assert.equal(mentor.responseStatus, "AI_ASSISTED_MOCK");
});

test("M8-T05 Canonical Resolution: valid, alias, ambiguous, unknown, and forged IDs", async () => {
  // Valid canonical ID
  const valid = await handleMentorRequest({
    contextIds: ["1~CS"],
    year: 2026,
    round: "ROUND_1",
    community: "BC",
    language: "en",
    question: "Explain this result",
  });
  assert.equal(valid.responseStatus, "AI_ASSISTED_MOCK");

  // Valid alias resolving to canonical ID (UC02)
  const alias = await handleMentorRequest({
    question: "What branches are in CEG?",
    language: "en",
  });
  assert.equal(alias.responseStatus, "DETERMINISTIC");
  assert.equal(alias.suggestedActions?.[0]?.canonicalIds.collegeCode, "1");

  // Ambiguous alias -> NEEDS_DISAMBIGUATION
  const ambiguous = await handleMentorRequest({
    question: "What branches are in Anna University?",
    language: "en",
  });
  assert.equal(ambiguous.responseStatus, "NEEDS_DISAMBIGUATION");
  assert.ok((ambiguous.suggestedActions?.length ?? 0) >= 2);

  // Unknown college -> fail closed UNAVAILABLE_EVIDENCE
  const unknown = await handleMentorRequest({
    question: "What branches are in unknown college 9999?",
    language: "en",
  });
  assert.equal(unknown.responseStatus, "UNAVAILABLE_EVIDENCE");

  // Forged ID -> fail closed UNAVAILABLE_EVIDENCE
  const forged = await handleMentorRequest({
    contextIds: ["9999~FAKE"],
    question: "Explain this",
    language: "en",
  });
  assert.equal(forged.responseStatus, "UNAVAILABLE_EVIDENCE");
});

test("M8-T05 Use Cases UC01-UC04 + Grounding + Provenance + Privacy", async () => {
  const logs: RuntimeOperationalLog[] = [];

  // UC01 Tamil + Provenance
  const uc01 = await handleMentorRequest(
    {
      intent: "EXPLAIN_SELECTED_RESULT",
      contextIds: ["1~CS"],
      year: 2026,
      round: "ROUND_1",
      community: "BC",
      language: "ta",
      question: "இந்த result என்ன அர்த்தம்?",
    },
    { onOperationalLog: (l) => logs.push(l) }
  );
  assert.equal(uc01.responseStatus, "AI_ASSISTED_MOCK");
  assert.ok(uc01.reply.includes("199.00"));
  assert.ok(uc01.reply.includes("கணிப்பும் அல்ல"));
  assert.equal(uc01.provenanceRecords?.[0]?.collegeCode, "1");
  assert.equal(uc01.provenanceRecords?.[0]?.year, 2026);

  // UC02 Other branches in same college -> VIEW_OTHER_BRANCHES without mutating filters
  const uc02 = await handleMentorRequest({
    contextIds: ["1~CS"],
    question: "இந்த college-ல வேற என்ன branch இருக்கு?",
    language: "ta",
  });
  assert.equal(uc02.responseStatus, "DETERMINISTIC");
  assert.equal(uc02.suggestedActions?.[0]?.actionKind, "VIEW_OTHER_BRANCHES");

  // UC03 Prediction challenge with computedCutoff (no raw marks sent to provider)
  let capturedPacketJson = "";
  const spyProvider: MentorExplanationProvider = {
    name: "spy-mock",
    explain: async (req) => {
      capturedPacketJson = JSON.stringify(req.groundingPacket);
      return {
        reply:
          "College of Engineering Guindy (CEG) (1) - COMPUTER SCIENCE AND ENGINEERING (CS): 2026 Round 1 (BC) lowest observed provisional allotment mark is 199.00. Your cutoff 185.5 differs by -13.5. Historical evidence only, not an admission prediction.",
      };
    },
  };
  const uc03 = await handleMentorRequest(
    {
      intent: "EXPLAIN_SELECTED_RESULT",
      contextIds: ["1~CS"],
      year: 2026,
      round: "ROUND_1",
      community: "BC",
      language: "en",
      computedCutoff: 185.5,
      question: "என் cutoff 185.5. இந்த college கிடைக்குமா?",
    },
    { provider: spyProvider, onOperationalLog: (l) => logs.push(l) }
  );
  assert.equal(uc03.responseStatus, "AI_ASSISTED_MOCK");
  assert.equal(uc03.arithmeticDelta, -13.5);
  assert.ok(!capturedPacketJson.includes("maths"));
  assert.ok(!capturedPacketJson.includes("physics"));
  assert.ok(uc03.suggestedActions?.some((a) => a.actionKind === "VIEW_OTHER_COLLEGES_FOR_BRANCH"));

  // Operational log privacy: zero question/cutoff/community/shortlist fields
  assert.equal(logs.length, 2);
  assert.equal(Object.keys(logs[0]).sort().join(","), "errorClass,responseStatus,routeCategory,schemaVersion");
});

test("M8-T05 Evidence States (UC04): HELD, STALE, UNAVAILABLE, CONFLICTING", async () => {
  const held = await handleMentorRequest({
    contextIds: ["1516~CS"],
    year: 2026,
    round: "ROUND_1",
    community: "OC",
    language: "ta",
    question: "இந்த result என்ன அர்த்தம்?",
  });
  assert.equal(held.responseStatus, "HELD_EVIDENCE");
  assert.ok(held.officialEscalation);

  const stale = await handleMentorRequest({
    contextIds: ["1~CS"],
    staleContext: true,
    language: "en",
    question: "Explain this result",
  });
  assert.equal(stale.responseStatus, "STALE_EVIDENCE");

  const unavailable = await handleMentorRequest({
    contextIds: ["1~CS"],
    year: 2027,
    language: "en",
    question: "Explain 2027 result",
  });
  assert.equal(unavailable.responseStatus, "UNAVAILABLE_EVIDENCE");
  assert.ok(unavailable.officialEscalation);

  const conflicting = await handleMentorRequest(
    {
      contextIds: ["1~CS"],
      year: 2026,
      language: "en",
      question: "Explain this result",
    },
    { conflictingContextIds: ["1~CS"] }
  );
  assert.equal(conflicting.responseStatus, "CONFLICTING_EVIDENCE");
  assert.ok(conflicting.officialEscalation);
});

test("M8-T05 Provider Safety & Output Validator Integration: blocks all adversarial replies", async () => {
  const adversarialReplies = [
    "CEG (1) predicted cutoff is 199.",
    "CEG (1) has affordable fees.",
    "CEG (1) has excellent placements.",
    "CEG (1) is autonomous.",
    "CEG (1) 2026 Round 1 BC cutoff is 142.50.",
    "CEG (1) CS 2026 Round 1 BC official cutoff is 199.00.",
    "I cannot verify placement information, but CEG (1) has excellent placements.",
  ];

  for (const badText of adversarialReplies) {
    const badProvider: MentorExplanationProvider = {
      name: "adversarial-mock",
      explain: async () => ({ reply: badText }),
    };
    const res = await handleMentorRequest(
      {
        intent: "EXPLAIN_SELECTED_RESULT",
        contextIds: ["1~CS"],
        year: 2026,
        round: "ROUND_1",
        community: "BC",
        language: "en",
        question: "Explain this result",
      },
      { provider: badProvider }
    );
    assert.equal(res.responseStatus, "MENTOR_OUTPUT_REJECTED", `Must reject: ${badText}`);
    assert.ok(!res.reply.includes(badText), "Rejected prose must never reach student");
  }
});

test("M8-T05 Actions & Three-Turn State: 1, 2, 3 accepted, 4 blocked, reset clears state", async () => {
  // Actions
  const actions: MentorSiteAction[] = [
    {
      actionKind: "VIEW_OTHER_BRANCHES",
      canonicalIds: { collegeCode: "1" },
      payload: { collegeCode: "1" },
      displayLabel: "View branches",
      requiresConfirmation: false,
      validationResult: "VALID",
    },
    {
      actionKind: "VIEW_OTHER_BRANCHES",
      canonicalIds: { collegeCode: "9999" },
      payload: {},
      displayLabel: "Forged",
      requiresConfirmation: false,
      validationResult: "VALID",
    },
    {
      actionKind: "OPEN_OFFICIAL_SOURCE",
      canonicalIds: {},
      payload: { url: "https://evil.example.com" },
      displayLabel: "Evil URL",
      requiresConfirmation: false,
      validationResult: "VALID",
    },
  ];
  const validActions = validateMentorSiteActions(actions);
  assert.equal(validActions.length, 1);
  assert.equal(validActions[0].actionKind, "VIEW_OTHER_BRANCHES");

  // 3-turn limit + reset
  const store = new MentorSessionStore();
  const baseReq = {
    sessionId: "t05-sess-1",
    intent: "EXPLAIN_SELECTED_RESULT" as const,
    contextIds: ["1~CS"],
    year: 2026,
    round: "ROUND_1" as const,
    community: "BC" as const,
    language: "ta" as const,
    question: "இந்த result என்ன அர்த்தம்?",
  };

  const t1 = await handleMentorRequest(baseReq, { sessionStore: store });
  assert.equal(t1.conversationState?.turnCount, 1);
  const t2 = await handleMentorRequest(baseReq, { sessionStore: store });
  assert.equal(t2.conversationState?.turnCount, 2);
  const t3 = await handleMentorRequest(baseReq, { sessionStore: store });
  assert.equal(t3.conversationState?.turnCount, 3);
  const t4 = await handleMentorRequest(baseReq, { sessionStore: store });
  assert.equal(t4.responseStatus, "TURN_LIMIT_REACHED");
  assert.ok(t4.suggestedActions?.some((a) => a.actionKind === "RESET_TOPIC"));

  // Explicit reset clears state
  const afterReset = await handleMentorRequest(
    { ...baseReq, resetTopic: true },
    { sessionStore: store }
  );
  assert.equal(afterReset.responseStatus, "AI_ASSISTED_MOCK");
  assert.equal(afterReset.conversationState?.turnCount, 1);
});
