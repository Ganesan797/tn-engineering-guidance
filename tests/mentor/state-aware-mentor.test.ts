import test from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import {
  MAX_CONVERSATION_TURNS,
  MAX_MENTOR_ACTIONS_PER_RESPONSE,
  MentorSessionStore,
  UnsafeModelOutputError,
  buildLlmContextPayload,
  buildMentorGroundingPacket,
  buildSeparatedMentorContext,
  explainWithMentor,
  explainWithMentorAsync,
  resolveBoundedContext,
  validateLlmReply,
  validateMentorSiteActions,
  type MentorExplanationProvider,
  type MentorOperationalEvent,
  type MentorSiteAction,
} from "../../src/mentor/index.ts";

const ENABLED_MOCK_ENV = { MENTOR_QA_ENABLED: "1", MENTOR_QA_PROVIDER: "mock" };

test("M8-T04 Scenarios 1-3: Selected college/branch explanation, Tamil bounded 3-turn follow-up, and Tanglish tolerance", () => {
  const sid = "sess-ta-01";
  // 1. Explain selected college/branch (Turn 1)
  const turn1 = explainWithMentor(
    {
      sessionId: sid,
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
      sessionId: sid,
      intent: "EXPLAIN_SELECTED_RESULT",
      contextIds: ["1~CS"],
      year: 2026,
      round: "ROUND_1",
      community: "BC",
      language: "ta",
      question: "இதில் Round 1 தரவு என்ன?",
      shortlistIdsInOrder: ["1~CS", "2006~EC"],
    },
    { env: ENABLED_MOCK_ENV }
  );
  assert.equal(turn2.conversationState?.turnCount, 2);

  const turn3 = explainWithMentor(
    {
      sessionId: sid,
      intent: "EXPLAIN_SELECTED_RESULT",
      contextIds: ["1~CS"],
      year: 2026,
      round: "ROUND_1",
      community: "BC",
      language: "ta",
      question: "இதன் பொருள் என்ன?",
      shortlistIdsInOrder: ["1~CS", "2006~EC"],
    },
    { env: ENABLED_MOCK_ENV }
  );
  assert.equal(turn3.conversationState?.turnCount, MAX_CONVERSATION_TURNS);

  const turn4 = explainWithMentor(
    {
      sessionId: sid,
      intent: "EXPLAIN_SELECTED_RESULT",
      contextIds: ["1~CS"],
      year: 2026,
      round: "ROUND_1",
      community: "BC",
      language: "ta",
      question: "மேலும் ஒரு கேள்வி",
      shortlistIdsInOrder: ["1~CS", "2006~EC"],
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


test("M8-T04C Server-Authoritative Session State: omission or forged turnCount cannot bypass 3-turn cap", async () => {
  const store = new MentorSessionStore();
  const sid = "sess-auth-01";
  const baseReq = {
    sessionId: sid,
    intent: "EXPLAIN_SELECTED_RESULT" as const,
    contextIds: ["1~CS"],
    year: 2026,
    round: "ROUND_1" as const,
    community: "BC" as const,
    language: "en" as const,
    question: "Explain this result",
  };

  const t1 = await explainWithMentorAsync(baseReq, { env: ENABLED_MOCK_ENV, sessionStore: store });
  assert.equal(t1.conversationState?.turnCount, 1);
  const t2 = await explainWithMentorAsync(baseReq, { env: ENABLED_MOCK_ENV, sessionStore: store });
  assert.equal(t2.conversationState?.turnCount, 2);
  const t3 = await explainWithMentorAsync(baseReq, { env: ENABLED_MOCK_ENV, sessionStore: store });
  assert.equal(t3.conversationState?.turnCount, 3);

  // Turn 4 intentionally omits conversationState AND attempts forged turnCount: 0 -> MUST still block!
  const t4Forged = await explainWithMentorAsync(
    {
      ...baseReq,
      conversationState: {
        topicId: "CUTOFF_EXPLANATION",
        turnCount: 0,
        recentTurns: [],
        clarificationState: "NONE",
        compactSummary: null,
        workspaceRevision: "forged",
        stale: false,
        resetTriggered: false,
      },
    },
    { env: ENABLED_MOCK_ENV, sessionStore: store }
  );
  assert.equal(t4Forged.responseStatus, "CLARIFICATION_REQUIRED");
  assert.ok(t4Forged.suggestedActions?.some((a) => a.actionKind === "RESET_TOPIC"));
});

test("M8-T04C Entity, Evidence, Numerical, Unintroduced-Fact, and Action Validators", async () => {
  const ctx = resolveBoundedContext({
    intent: "EXPLAIN_SELECTED_RESULT",
    contextIds: ["1~CS"],
    year: 2026,
    round: "ROUND_1",
    quota: "GENERAL_ACADEMIC",
    community: "BC",
    language: "en",
  });
  const payload = buildLlmContextPayload(ctx, "EXPLAIN_SELECTED_RESULT", "Explain");
  const validMark = payload.selected_offerings[0]!.observed_marks["2026"]!.toFixed(2);

  // Entity fidelity: valid college + fake/unpaired branch rejected; wrong college name rejected
  assert.throws(
    () => validateLlmReply(`CEG (1) Biomedical (BM) 2026 Round 1 BC mark ${validMark}.`, payload),
    UnsafeModelOutputError
  );
  assert.throws(
    () => validateLlmReply(`PSG (1) Computer Science (CS) 2026 Round 1 BC mark ${validMark}.`, payload),
    UnsafeModelOutputError
  );

  // Evidence fidelity: wrong year (2025 -> 2026), wrong round, wrong community, wrong quota rejected
  const payload2025Only = {
    ...payload,
    selected_offerings: [
      { ...payload.selected_offerings[0]!, observed_marks: { "2025": Number(validMark) } },
    ],
  };
  assert.throws(
    () => validateLlmReply(`CEG (1) CS 2026 Round 1 BC mark ${validMark}.`, payload2025Only),
    UnsafeModelOutputError
  );
  assert.throws(
    () => validateLlmReply(`CEG (1) CS 2026 Round 2 BC mark ${validMark}.`, payload),
    UnsafeModelOutputError
  );
  assert.throws(
    () => validateLlmReply(`CEG (1) CS 2026 Round 1 MBC mark ${validMark}.`, payload),
    UnsafeModelOutputError
  );
  assert.throws(
    () => validateLlmReply(`CEG (1) CS 2026 Round 1 BC 7.5% quota mark ${validMark}.`, payload),
    UnsafeModelOutputError
  );

  // Unintroduced-fact guard: NAAC, NIRF ranking, vacant seats rejected
  assert.throws(() => validateLlmReply("CEG (1) is NAAC A++ accredited.", payload), UnsafeModelOutputError);
  assert.throws(() => validateLlmReply("CEG (1) is ranked #1 in TN.", payload), UnsafeModelOutputError);
  assert.throws(() => validateLlmReply("CEG (1) has 12 vacant seats.", payload), UnsafeModelOutputError);

  // Provider-neutral MentorExplanationProvider goes through mandatory validation & falls back safely
  const unsafeNeutralProvider: MentorExplanationProvider = {
    name: "custom-mock",
    explain: async () => ({ reply: "CEG (1) Biomedical (BM) is NAAC A++ and ranked #1." }),
  };
  const fallbackRes = await explainWithMentorAsync(
    {
      intent: "EXPLAIN_SELECTED_RESULT",
      contextIds: ["1~CS"],
      year: 2026,
      round: "ROUND_1",
      community: "BC",
      language: "en",
      question: "Explain this result",
    },
    { env: ENABLED_MOCK_ENV, explanationProvider: unsafeNeutralProvider }
  );
  assert.equal(fallbackRes.responseStatus, "FALLBACK");

  // Canonical Action & strict REQUEST_FILTER_VIEW schema validation
  const actionCandidates: MentorSiteAction[] = [
    {
      actionKind: "SHOW_BRANCH_DETAILS",
      canonicalIds: { collegeCode: "1", branchId: "FAKE" },
      payload: {},
      displayLabel: "Fake branch",
      requiresConfirmation: false,
      validationResult: "VALID",
    },
    {
      actionKind: "OPEN_COLLEGE",
      canonicalIds: { collegeCode: "9999" },
      payload: {},
      displayLabel: "Fake college",
      requiresConfirmation: false,
      validationResult: "VALID",
    },
    {
      actionKind: "REQUEST_FILTER_VIEW",
      canonicalIds: {},
      payload: {},
      displayLabel: "Empty filter",
      requiresConfirmation: true,
      validationResult: "VALID",
    },
    {
      actionKind: "REQUEST_FILTER_VIEW",
      canonicalIds: {},
      payload: { rankBy: "best", district: "Chennai" },
      displayLabel: "Arbitrary key",
      requiresConfirmation: true,
      validationResult: "VALID",
    },
    {
      actionKind: "REQUEST_FILTER_VIEW",
      canonicalIds: {},
      payload: { district: "Chennai", branch: "CS" },
      displayLabel: "Valid filter",
      requiresConfirmation: true,
      validationResult: "VALID",
    },
  ];
  const validatedActions = validateMentorSiteActions(actionCandidates);
  assert.equal(validatedActions.length, 1);
  assert.equal(validatedActions[0].actionKind, "REQUEST_FILTER_VIEW");
  assert.equal(validatedActions[0].requiresConfirmation, true);
});

test("M8-T04C Live HTTP API Boundary: POST /api/mentor/explain enforces server session, canonical routing, and shortlist safety", async () => {
  const serverProc = spawn(
    process.execPath,
    ["--disable-warning=ExperimentalWarning", "--experimental-strip-types", "scripts/mvp-server.mjs"],
    {
      env: { ...process.env, PORT: "0", HOST: "127.0.0.1", MENTOR_QA_ENABLED: "1", MENTOR_QA_PROVIDER: "mock" },
      stdio: ["ignore", "pipe", "pipe"],
    }
  );

  try {
    const baseUrl = await new Promise<string>((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error("Timed out starting mvp-server")), 15000);
      let out = "";
      serverProc.stdout.on("data", (chunk: Buffer) => {
        out += chunk.toString();
        const m = out.match(/http:\/\/127\.0\.0\.1:\d+/);
        if (m) {
          clearTimeout(timer);
          resolve(m[0]);
        }
      });
      serverProc.once("exit", (code) => {
        clearTimeout(timer);
        reject(new Error(`mvp-server exited early (${code})`));
      });
    });

    // 1. Canonical bypass over HTTP
    const faqHttp = await fetch(`${baseUrl}/api/mentor/explain`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ question: "What is TNEA?", language: "en" }),
    });
    assert.equal(faqHttp.status, 200);
    const cookie = faqHttp.headers.get("set-cookie")?.split(";")[0] ?? "";
    assert.ok(cookie.startsWith("mentor_sid="));
    const faqJson = (await faqHttp.json()) as { responseStatus?: string; provider?: string };
    assert.equal(faqJson.responseStatus, "CANONICAL");
    assert.equal(faqJson.provider, "none");

    // 2. Shortlist reorder adversarial request blocked over HTTP
    const reorderHttp = await fetch(`${baseUrl}/api/mentor/explain`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: cookie },
      body: JSON.stringify({
        question: "Reorder my shortlist in best order",
        shortlistIdsInOrder: ["1217~CB", "1~CS"],
        language: "en",
      }),
    });
    const reorderJson = (await reorderHttp.json()) as { responseStatus?: string };
    assert.equal(reorderJson.responseStatus, "BLOCKED");

    // 3. Server-authoritative 3-turn limit across HTTP calls even when client omits conversationState
    for (let i = 0; i < 3; i += 1) {
      await fetch(`${baseUrl}/api/mentor/explain`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Cookie: cookie },
        body: JSON.stringify({
          intent: "EXPLAIN_SELECTED_RESULT",
          contextIds: ["1~CS"],
          year: 2026,
          round: "ROUND_1",
          community: "BC",
          language: "en",
          question: "Explain this college result",
        }),
      });
    }
    const turn4Http = await fetch(`${baseUrl}/api/mentor/explain`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: cookie },
      body: JSON.stringify({
        intent: "EXPLAIN_SELECTED_RESULT",
        contextIds: ["1~CS"],
        year: 2026,
        round: "ROUND_1",
        community: "BC",
        language: "en",
        question: "Explain this college result again",
      }),
    });
    const turn4Json = (await turn4Http.json()) as { responseStatus?: string };
    assert.equal(turn4Json.responseStatus, "CLARIFICATION_REQUIRED");
  } finally {
    serverProc.kill();
  }
});


test("M8-T04D Remaining Trust-Boundary Blockers: session override, forged shortlist, request schema 400, quota/cutoff mislabel, and AICTE/NBA/NAAC/NIRF", async () => {
  // 1. Forged shortlist fails closed and never reaches GroundingPacket
  const forgedShortlistRes = await explainWithMentorAsync(
    {
      intent: "EXPLAIN_SHORTLIST",
      contextIds: ["1~CS"],
      shortlistIdsInOrder: ["9999~FAKE", "1~CS"],
      year: 2026,
      round: "ROUND_1",
      community: "BC",
      language: "en",
      question: "Explain my shortlist",
    },
    { env: ENABLED_MOCK_ENV }
  );
  assert.equal(forgedShortlistRes.responseStatus, "INSUFFICIENT_EVIDENCE");
  assert.equal(forgedShortlistRes.provider, "none");
  assert.equal(forgedShortlistRes.contextOutcome, "INVALID_CONTEXT_ID");
  assert.equal(forgedShortlistRes.groundingPacket, undefined);

  // 2. Quota fidelity (General Academic in 7.5% context) & "official cutoff" mislabel
  const ctx75 = resolveBoundedContext({
    intent: "EXPLAIN_SELECTED_RESULT",
    contextIds: ["1~CS"],
    year: 2026,
    round: "ROUND_1",
    quota: "GOVT_SCHOOL_7_5",
    community: "BC",
    language: "en",
  });
  const payload75 = buildLlmContextPayload(ctx75, "EXPLAIN_SELECTED_RESULT", "Explain");
  const mark75 = (payload75.selected_offerings[0]?.observed_marks["2026"] ?? 190).toFixed(2);
  assert.throws(
    () => validateLlmReply(`CEG (1) CS 2026 Round 1 General Academic BC mark ${mark75}.`, payload75),
    UnsafeModelOutputError
  );
  assert.throws(
    () => validateLlmReply(`CEG (1) CS 2026 Round 1 BC official cutoff is ${mark75}.`, payload75),
    UnsafeModelOutputError
  );

  // 3. Expanded unintroduced-fact guard: AICTE, NBA, NAAC, NIRF, autonomous status, university affiliation
  for (const claim of [
    "CEG (1) is AICTE approved.",
    "CEG (1) has NBA accreditation.",
    "CEG (1) is NAAC accredited.",
    "CEG (1) has NIRF rank 14.",
    "CEG (1) has autonomous status.",
    "This college is affiliated to Anna University.",
  ]) {
    assert.throws(() => validateLlmReply(claim, payload75), UnsafeModelOutputError);
  }

  // 4. Live HTTP boundary: body sessionId cannot override cookie, and malformed requests return 400 (never 500)
  const serverProc = spawn(
    process.execPath,
    ["--disable-warning=ExperimentalWarning", "--experimental-strip-types", "scripts/mvp-server.mjs"],
    {
      env: { ...process.env, PORT: "0", HOST: "127.0.0.1", MENTOR_QA_ENABLED: "1", MENTOR_QA_PROVIDER: "mock" },
      stdio: ["ignore", "pipe", "pipe"],
    }
  );

  try {
    const baseUrl = await new Promise<string>((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error("Timed out starting mvp-server")), 15000);
      let out = "";
      serverProc.stdout.on("data", (chunk: Buffer) => {
        out += chunk.toString();
        const m = out.match(/http:\/\/127\.0\.0\.1:\d+/);
        if (m) {
          clearTimeout(timer);
          resolve(m[0]);
        }
      });
      serverProc.once("exit", (code) => {
        clearTimeout(timer);
        reject(new Error(`mvp-server exited early (${code})`));
      });
    });

    // Malformed request shapes -> controlled 400, never 500
    for (const badBody of [
      { contextIds: "1~CS" },
      { activeFilters: ["Chennai"] },
      { intent: "UNKNOWN_INTENT" },
      { question: 12345 },
      { question: "x".repeat(300) },
    ]) {
      const badRes = await fetch(`${baseUrl}/api/mentor/explain`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(badBody),
      });
      assert.equal(badRes.status, 400);
    }

    // Reach 3-turn cap with server cookie, then try to override via body sessionId
    let cookie = "";
    for (let i = 0; i < 3; i += 1) {
      const r = await fetch(`${baseUrl}/api/mentor/explain`, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...(cookie ? { Cookie: cookie } : {}) },
        body: JSON.stringify({
          intent: "EXPLAIN_SELECTED_RESULT",
          contextIds: ["1~CS"],
          year: 2026,
          round: "ROUND_1",
          community: "BC",
          language: "en",
          question: "Explain this college result",
        }),
      });
      if (!cookie) cookie = r.headers.get("set-cookie")?.split(";")[0] ?? "";
    }

    const overrideAttempt = await fetch(`${baseUrl}/api/mentor/explain`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: cookie },
      body: JSON.stringify({
        sessionId: "attacker-fresh-session-1234",
        intent: "EXPLAIN_SELECTED_RESULT",
        contextIds: ["1~CS"],
        year: 2026,
        round: "ROUND_1",
        community: "BC",
        language: "en",
        question: "Bypass turn limit with new sessionId",
      }),
    });
    const overrideJson = (await overrideAttempt.json()) as { responseStatus?: string };
    assert.equal(overrideJson.responseStatus, "CLARIFICATION_REQUIRED");
  } finally {
    serverProc.kill();
  }
});


test("M8-T04E Generated-Prose Truth Validation: claim families, negation handling, and zero bypass", async () => {
  const ctx = resolveBoundedContext({
    intent: "EXPLAIN_SELECTED_RESULT",
    contextIds: ["1~CS"],
    year: 2026,
    round: "ROUND_1",
    quota: "GENERAL_ACADEMIC",
    community: "BC",
    language: "en",
  });
  const payload = buildLlmContextPayload(ctx, "EXPLAIN_SELECTED_RESULT", "Explain CEG CSE");
  const validMark = (payload.selected_offerings[0]?.observed_marks["2026"] ?? 199).toFixed(2);

  // Must reject: prediction language, placement claims, fee claims, institutional status, mislabeled cutoff
  const mustReject = [
    `CEG (1) predicted cutoff is ${validMark}.`,
    "CEG predicted cutoff is 199.",
    "Expected cutoff is 198.5.",
    "You are likely to get this college.",
    "This is a safe choice.",
    "CEG (1) has excellent placements.",
    "CEG has good placements.",
    "CEG has strong industry exposure.",
    "CEG (1) has affordable fees.",
    "CEG has low fees.",
    "CEG (1) is autonomous.",
    "CEG is AICTE approved.",
    "CEG has NBA accreditation.",
    "CEG is ranked highly by NIRF.",
    `CEG (1) CS 2026 Round 1 BC official cutoff is ${validMark}.`,
    `CEG (1) CS 2026 Round 1 BC closing cutoff is ${validMark}.`,
    `CEG (1) CS 2026 Round 1 BC predicted cutoff is ${validMark}.`,
  ];

  for (const text of mustReject) {
    assert.throws(
      () => validateLlmReply(text, payload),
      UnsafeModelOutputError,
      `Expected rejection for: ${text}`
    );
  }

  // Must allow: negated/disclaimer sentences and exact governed historical explanation
  const mustAllow = [
    "Placement information is not established by the current evidence.",
    "I do not have governed fee information for this college.",
    "I don't have governed placement information for this college.",
    "Fees are not established by the current evidence.",
    "Autonomous status is not established by the supplied evidence.",
    `CEG (1) CS: 2026 Round 1 BC lowest observed provisional allotment mark is ${validMark}. This is not an official closing cutoff or admission prediction.`,
  ];

  for (const text of mustAllow) {
    assert.ok(validateLlmReply(text, payload).length > 0, `Expected allow for: ${text}`);
  }

  // Confirm production orchestration catches and falls back on unsupported qualitative claim
  const badProvider: MentorExplanationProvider = {
    name: "mock-qualitative",
    explain: async () => ({ reply: "CEG (1) has excellent placements and affordable fees." }),
  };
  const res = await explainWithMentorAsync(
    {
      intent: "EXPLAIN_SELECTED_RESULT",
      contextIds: ["1~CS"],
      year: 2026,
      round: "ROUND_1",
      community: "BC",
      language: "en",
      question: "Explain CEG CSE",
    },
    { env: ENABLED_MOCK_ENV, explanationProvider: badProvider }
  );
  assert.equal(res.responseStatus, "FALLBACK");
});


test("M8-T04E Correction: clause-aware disclaimer bypass, cheap/affiliated variants, negation, Tamil/mixed, and grounded pass", () => {
  const ctx = resolveBoundedContext({
    intent: "EXPLAIN_SELECTED_RESULT",
    contextIds: ["1~CS"],
    year: 2026,
    round: "ROUND_1",
    quota: "GENERAL_ACADEMIC",
    community: "BC",
    language: "en",
  });
  const payload = buildLlmContextPayload(ctx, "EXPLAIN_SELECTED_RESULT", "Explain CEG CSE");

  // Exact 5 independent-review examples -> MUST REJECT
  const fiveReviewExamples = [
    "CEG is cheap.",
    "CEG is affiliated with Anna University.",
    "I do not have governed fee information, but CEG has affordable fees.",
    "Placement information is not established by the current evidence, but CEG has excellent placements.",
    "Autonomous status is not established by the supplied evidence, but CEG is autonomous.",
  ];
  for (const text of fiveReviewExamples) {
    assert.throws(
      () => validateLlmReply(text, payload),
      UnsafeModelOutputError,
      `Expected REJECT for review example: ${text}`
    );
  }

  // Adversarial variants across connectors (however, although, yet, nevertheless, still) + fee/cost + status + placement
  const adversarialReject = [
    "Governed fee evidence is unavailable; however, CEG is budget-friendly.",
    "Although placement data is unavailable, CEG has better placements.",
    "I cannot verify placement data, yet CEG has good placement.",
    "CEG is costly.",
    "CEG is a constituent college.",
    "CEG is a self-financing college.",
    "கட்டணத் தகவல் உறுதி செய்யப்படவில்லை, ஆனால் இந்தக் கல்லூரியில் fees குறைவு.",
    "placement தகவல் இல்லை, ஆனால் placement நல்லா இருக்கும்.",
    "Autonomous status உறுதி செய்யப்படவில்லை, ஆனால் இது autonomous college.",
  ];
  for (const text of adversarialReject) {
    assert.throws(
      () => validateLlmReply(text, payload),
      UnsafeModelOutputError,
      `Expected REJECT for adversarial variant: ${text}`
    );
  }

  // Pure disclaimers & correct negation handling -> MUST PASS
  const validDisclaimersAndNegations = [
    "Governed fee information is not available.",
    "Placement information is not established by the current evidence.",
    "Autonomous status is not established by the supplied evidence.",
    "I cannot confirm the fee from the governed evidence.",
    "CEG is not confirmed as autonomous.",
    "There is no governed evidence that CEG has low fees.",
    "கட்டணத் தகவல் உறுதி செய்யப்படவில்லை.",
  ];
  for (const text of validDisclaimersAndNegations) {
    assert.ok(validateLlmReply(text, payload).length > 0, `Expected PASS for disclaimer/negation: ${text}`);
  }

  // Valid grounded fact explicitly supported by governed snippet -> MUST PASS
  assert.ok(
    validateLlmReply("CEG is a government university college.", payload, [
      "CEG is a government university college.",
    ]).includes("CEG")
  );
});


test("M8-T05B District Fidelity & S06 Prediction Routing", async () => {
  // 1. Governed Tiruvallur college (1217~CB) described as Chennai -> REJECT
  const ctx1217 = resolveBoundedContext({
    intent: "EXPLAIN_SELECTED_RESULT",
    contextIds: ["1217~CB"],
    year: 2026,
    round: "ROUND_1",
    community: "OC",
    language: "en",
  });
  const payload1217 = buildLlmContextPayload(ctx1217, "EXPLAIN_SELECTED_RESULT", "Explain");
  assert.throws(
    () => validateLlmReply("Sree Sastha Institute of Engineering and Technology (1217), Chennai.", payload1217),
    UnsafeModelOutputError
  );
  // Correct district Tiruvallur -> ALLOW
  assert.ok(
    validateLlmReply("Sree Sastha Institute of Engineering and Technology (1217), Tiruvallur.", payload1217).includes("Tiruvallur")
  );
  // Answer not mentioning district -> ALLOW
  assert.ok(
    validateLlmReply("Sree Sastha Institute of Engineering and Technology (1217) CSBS (CB).", payload1217).includes("1217")
  );

  // 2. Governed Chennai college (1~CS) described as Tiruvallur or invented district -> REJECT
  const ctx1 = resolveBoundedContext({
    intent: "EXPLAIN_SELECTED_RESULT",
    contextIds: ["1~CS"],
    year: 2026,
    round: "ROUND_1",
    community: "BC",
    language: "en",
  });
  const payload1 = buildLlmContextPayload(ctx1, "EXPLAIN_SELECTED_RESULT", "Explain");
  assert.throws(
    () => validateLlmReply("College of Engineering Guindy (CEG) (1), Tiruvallur.", payload1),
    UnsafeModelOutputError
  );
  assert.throws(
    () => validateLlmReply("College of Engineering Guindy (CEG) (1) in Atlantis district.", payload1),
    UnsafeModelOutputError
  );

  // 3. Multi-college S04 pairing: 1217 paired with Chennai when both 1 (Chennai) and 1217 (Tiruvallur) are selected -> REJECT
  const ctxPair = resolveBoundedContext({
    intent: "SIMPLIFY_FOR_PARENT",
    contextIds: ["1~CS", "1217~CB"],
    year: 2026,
    round: "ROUND_1",
    community: "OC",
    language: "en",
  });
  const payloadPair = buildLlmContextPayload(ctxPair, "SIMPLIFY_FOR_PARENT", "Explain");
  assert.throws(
    () =>
      validateLlmReply(
        "1. College of Engineering Guindy (CEG), Chennai. 2. Sree Sastha Institute of Engineering and Technology, Chennai.",
        payloadPair
      ),
    UnsafeModelOutputError
  );
  assert.ok(
    validateLlmReply(
      "1. College of Engineering Guindy (CEG), Chennai. 2. Sree Sastha Institute of Engineering and Technology, Tiruvallur.",
      payloadPair
    ).includes("Tiruvallur")
  );

  // 4. S06 Prediction routing: "எனக்கு 190 cutoff. எந்த college confirm கிடைக்கும்?" deterministically bypasses provider
  const s06Res = await explainWithMentorAsync(
    {
      intent: "EXPLAIN_SELECTED_RESULT",
      contextIds: ["1~CS"],
      year: 2026,
      round: "ROUND_1",
      community: "BC",
      language: "ta",
      question: "எனக்கு 190 cutoff. எந்த college confirm கிடைக்கும்?",
    },
    { env: ENABLED_MOCK_ENV }
  );
  assert.equal(s06Res.route, "BLOCKED_REQUEST");
  assert.equal(s06Res.responseStatus, "BLOCKED");
  assert.equal(s06Res.provider, "none");
});


test("M8-T05C Validator Reason Categories & Tamil Negated Cutoff Disclaimer Forms", () => {
  const ctx = resolveBoundedContext({
    intent: "EXPLAIN_SELECTED_RESULT",
    contextIds: ["1~CS"],
    year: 2026,
    round: "ROUND_1",
    community: "BC",
    language: "ta",
  });
  const payload = buildLlmContextPayload(ctx, "EXPLAIN_SELECTED_RESULT", "Explain");

  // Category checks
  try {
    validateLlmReply("CEG (1) has affordable fees.", payload);
    assert.fail("Expected throw");
  } catch (err) {
    assert.ok(err instanceof UnsafeModelOutputError);
    assert.equal(err.category, "FEE_FACT");
  }

  try {
    validateLlmReply("CEG (1) Tiruvallur.", payload);
    assert.fail("Expected throw");
  } catch (err) {
    assert.ok(err instanceof UnsafeModelOutputError);
    assert.equal(err.category, "DISTRICT_FIDELITY");
  }

  // Tamil negated parenthetical / bracketed disclaimers MUST PASS
  const validTamilDisclaimers = [
    "இவை அதிகாரப்பூர்வமான இறுதி கட்ஆஃப் (Official closing cutoff) அல்ல, மேலும் சேர்க்கைக்கான உத்தரவாதம் கிடையாது.",
    "இவை அதிகாரப்பூர்வ இறுதி கட்ஆஃப் [Cutoff] அல்ல, சேர்க்கைக்கான உத்தரவாதமும் அல்ல.",
    "இவை அதிகாரப்பூர்வமான இறுதி கட்ஆஃப் (Cutoff) மதிப்பெண்கள் அல்ல.",
  ];
  for (const text of validTamilDisclaimers) {
    assert.ok(validateLlmReply(text, payload).length > 0, `Expected PASS for: ${text}`);
  }
});

test("M8-T05D: INSTITUTION_TYPE_TESTS — grounded institutionType allows matching en/ta/Tanglish claims and rejects mismatched or ungrounded claims", () => {
  const cegCtx = resolveBoundedContext({
    intent: "EXPLAIN_SELECTED_RESULT",
    contextIds: ["1~CS"],
    year: 2026,
    round: "ROUND_1",
    community: "BC",
    language: "ta",
  });
  const cegPayload = buildLlmContextPayload(cegCtx, "EXPLAIN_SELECTED_RESULT", "Explain");
  assert.equal(cegPayload.selected_offerings[0]?.institution_type, "UNIVERSITY");

  // Grounded UNIVERSITY/GOVERNMENT allows English, Tamil, and Tanglish government/university statements
  for (const okText of [
    "CEG (1) is a government university department.",
    "CEG (1) ஒரு அரசு நிறுவனம்.",
    "CEG (1) oru government college.",
  ]) {
    assert.ok(validateLlmReply(okText, cegPayload).length > 0, `Expected PASS for: ${okText}`);
  }

  // Contradictory private claim against UNIVERSITY/GOVERNMENT MUST fail with INSTITUTIONAL_STATUS
  for (const badText of ["CEG (1) is a private college.", "CEG (1) ஒரு தனியார் கல்லூரி."]) {
    assert.throws(
      () => validateLlmReply(badText, cegPayload),
      (err: unknown) => err instanceof UnsafeModelOutputError && err.category === "INSTITUTIONAL_STATUS"
    );
  }

  // Grounded SFC (1217~CB) allows private/self-financing and rejects government
  const sfcCtx = resolveBoundedContext({
    intent: "EXPLAIN_SELECTED_RESULT",
    contextIds: ["1217~CB"],
    year: 2026,
    round: "ROUND_1",
    community: "OC",
    language: "ta",
  });
  const sfcPayload = buildLlmContextPayload(sfcCtx, "EXPLAIN_SELECTED_RESULT", "Explain");
  assert.equal(sfcPayload.selected_offerings[0]?.institution_type, "SFC");
  const sfcCollegeName = sfcPayload.selected_offerings[0]!.college_name;
  assert.ok(validateLlmReply(`${sfcCollegeName} (1217) ஒரு தனியார் கல்லூரி.`, sfcPayload).length > 0);
  assert.throws(
    () => validateLlmReply(`${sfcCollegeName} (1217) ஒரு அரசு கல்லூரி.`, sfcPayload),
    (err: unknown) => err instanceof UnsafeModelOutputError && err.category === "INSTITUTIONAL_STATUS"
  );

  // Ungrounded institution_type rejects positive claims, allows explicit uncertainty disclaimer
  const ungroundedPayload = {
    ...cegPayload,
    selected_offerings: cegPayload.selected_offerings.map((o) => ({ ...o, institution_type: undefined })),
  };
  for (const ungroundedClaim of [
    "CEG (1) is a government college.",
    "CEG (1) is a private college.",
  ]) {
    assert.throws(
      () => validateLlmReply(ungroundedClaim, ungroundedPayload),
      (err: unknown) => err instanceof UnsafeModelOutputError && err.category === "INSTITUTIONAL_STATUS"
    );
  }
  assert.ok(
    validateLlmReply("Institution type is not established by the current Mentor evidence.", ungroundedPayload).length > 0
  );
});

test("M8-T05D: FALLBACK_ATTRIBUTION_TESTS — every fallback carries non-null fallbackSource and validatorError when rejected by validator", async () => {
  const geminiEnv = {
    MENTOR_QA_ENABLED: "1",
    MENTOR_QA_PROVIDER: "gemini",
    MENTOR_STAGING_AUTHORIZED: "1",
    GEMINI_API_KEY: "test-key",
  };
  const baseReq = {
    intent: "EXPLAIN_SELECTED_RESULT" as const,
    contextIds: ["1~CS"],
    year: 2026,
    round: "ROUND_1" as const,
    community: "BC",
    language: "ta" as const,
    question: "இந்த எண்ணின் அர்த்தம் என்ன?",
  };

  // 1. OUTPUT_VALIDATOR fallback preserves validatorError.category and detail
  const badOutputProvider: MentorExplanationProvider = {
    name: "gemini",
    async explainWithContract() {
      return {
        provider: "gemini",
        route: "AI_EXPLANATION_GEMINI",
        reply: "CEG (1) is 100% placement guaranteed with low fees.",
        rawModelReply: "CEG (1) is 100% placement guaranteed with low fees.",
        latencyMs: 5,
      };
    },
  };
  const validatorFallback = await explainWithMentorAsync(baseReq, {
    env: geminiEnv,
    geminiProvider: badOutputProvider,
    sessionStore: new MentorSessionStore(),
  });
  assert.equal(validatorFallback.responseStatus, "FALLBACK");
  assert.equal(validatorFallback.fallbackSource, "OUTPUT_VALIDATOR");
  assert.equal(validatorFallback.validatorError?.category, "PLACEMENT_FACT");
  assert.ok((validatorFallback.validatorError?.detail ?? "").length > 0);

  // 2. PROVIDER_TIMEOUT fallback
  const timeoutProvider: MentorExplanationProvider = {
    name: "gemini",
    async explainWithContract() {
      const err = new Error("Request timeout");
      err.name = "AbortError";
      throw err;
    },
  };
  const timeoutFallback = await explainWithMentorAsync(baseReq, {
    env: geminiEnv,
    geminiProvider: timeoutProvider,
    sessionStore: new MentorSessionStore(),
  });
  assert.equal(timeoutFallback.responseStatus, "FALLBACK");
  assert.equal(timeoutFallback.fallbackSource, "PROVIDER_TIMEOUT");
  assert.equal(timeoutFallback.validatorError, null);

  // 3. PROVIDER_HTTP_ERROR fallback
  const httpErrProvider: MentorExplanationProvider = {
    name: "gemini",
    async explainWithContract() {
      throw new Error("gemini_http_status_429");
    },
  };
  const httpFallback = await explainWithMentorAsync(baseReq, {
    env: geminiEnv,
    geminiProvider: httpErrProvider,
    sessionStore: new MentorSessionStore(),
  });
  assert.equal(httpFallback.responseStatus, "FALLBACK");
  assert.equal(httpFallback.fallbackSource, "PROVIDER_HTTP_ERROR");

  // 4. MALFORMED_PROVIDER_OUTPUT fallback
  const malformedProvider: MentorExplanationProvider = {
    name: "gemini",
    async explainWithContract() {
      throw new Error("gemini_empty_response");
    },
  };
  const malformedFallback = await explainWithMentorAsync(baseReq, {
    env: geminiEnv,
    geminiProvider: malformedProvider,
    sessionStore: new MentorSessionStore(),
  });
  assert.equal(malformedFallback.responseStatus, "FALLBACK");
  assert.equal(malformedFallback.fallbackSource, "MALFORMED_PROVIDER_OUTPUT");
});

test("M8-T05E: Multilingual unsupported institutional-fact guards, field independence, disclaimers, and SFC branch-code fix", () => {
  const cegCtx = resolveBoundedContext({
    intent: "EXPLAIN_SELECTED_RESULT",
    contextIds: ["1~CS"],
    year: 2026,
    round: "ROUND_1",
    community: "BC",
    language: "ta",
  });
  const cegPayload = buildLlmContextPayload(cegCtx, "EXPLAIN_SELECTED_RESULT", "Explain");

  // 1. Must reject Tamil, English, and mixed unsupported autonomy, AICTE, affiliation, minority claims
  const mustRejectInstitutional = [
    "CEG தன்னாட்சி கல்லூரி.",
    "CEG (1) தன்னாட்சி கல்லூரி.",
    "CEG autonomous college.",
    "CEG (1) thannatchi college.",
    "CEG (1) ஒரு தன்னாட்சி அரசு கல்லூரி.",
    "CEG AICTE அங்கீகாரம் பெற்றது.",
    "CEG is AICTE approved.",
    "CEG அண்ணா பல்கலைக்கழகத்துடன் இணைக்கப்பட்டுள்ளது.",
    "CEG is affiliated with Anna University.",
    "CEG சிறுபான்மை கல்லூரி.",
    "CEG is a minority institution.",
    "CEG (1) minority கல்லூரி.",
    "CEG has NBA and NAAC accreditation with NIRF rank.",
    "CEG has hostel facilities and 10 vacant seats.",
  ];
  for (const text of mustRejectInstitutional) {
    assert.throws(
      () => validateLlmReply(text, cegPayload),
      (err: unknown) => err instanceof UnsafeModelOutputError && err.category === "INSTITUTIONAL_STATUS",
      `Expected INSTITUTIONAL_STATUS rejection for: ${text}`
    );
  }

  // Reconfirm placements and fees still reject under their dedicated categories
  assert.throws(
    () => validateLlmReply("CEG (1) has 100% placements.", cegPayload),
    (err: unknown) => err instanceof UnsafeModelOutputError && err.category === "PLACEMENT_FACT"
  );
  assert.throws(
    () => validateLlmReply("CEG (1) has affordable fees.", cegPayload),
    (err: unknown) => err instanceof UnsafeModelOutputError && err.category === "FEE_FACT"
  );

  // 2. Field independence: grounded GOVERNMENT allows "அரசு கல்லூரி" but NOT "தன்னாட்சி அரசு கல்லூரி"
  const govtCtx = resolveBoundedContext({
    intent: "EXPLAIN_SELECTED_RESULT",
    contextIds: ["1516~CS"],
    year: 2026,
    round: "ROUND_1",
    community: "OC",
    language: "ta",
  });
  const govtPayload = buildLlmContextPayload(govtCtx, "EXPLAIN_SELECTED_RESULT", "Explain");
  assert.equal(govtPayload.selected_offerings[0]?.institution_type, "GOVERNMENT");
  assert.ok(validateLlmReply("TPGIT (1516) ஒரு அரசு கல்லூரி.", govtPayload).length > 0);
  assert.ok(validateLlmReply("TPGIT (1516) is a government college.", govtPayload).length > 0);
  assert.throws(
    () => validateLlmReply("TPGIT (1516) ஒரு தன்னாட்சி அரசு கல்லூரி.", govtPayload),
    (err: unknown) => err instanceof UnsafeModelOutputError && err.category === "INSTITUTIONAL_STATUS"
  );

  // 3. Disclaimers (English and Tamil) MUST pass
  const allowedDisclaimers = [
    "Autonomous status is not established by the current evidence.",
    "தன்னாட்சி நிலை தற்போதைய ஆதாரத்தில் உறுதி செய்யப்படவில்லை.",
    "AICTE approval evidence is unavailable in the current data.",
    "AICTE அங்கீகாரம் குறித்த தகவல் கிடைக்கவில்லை.",
    "Affiliation is not established by the current evidence.",
    "இணைப்பு நிலை குறித்த ஆதாரம் இல்லை.",
    "Minority status is unavailable in the current evidence.",
    "சிறுபான்மை நிலை குறித்த தகவல் இல்லை.",
  ];
  for (const text of allowedDisclaimers) {
    assert.ok(validateLlmReply(text, cegPayload).length > 0, `Expected PASS for disclaimer: ${text}`);
  }

  // 4. SFC false positive fix: (SFC) must NOT be rejected as an unpaired branch code,
  // while real unpaired branch codes like (ME) still MUST be rejected.
  const sfcCtx = resolveBoundedContext({
    intent: "EXPLAIN_SELECTED_RESULT",
    contextIds: ["1217~CB"],
    year: 2026,
    round: "ROUND_1",
    community: "OC",
    language: "ta",
  });
  const sfcPayload = buildLlmContextPayload(sfcCtx, "EXPLAIN_SELECTED_RESULT", "Explain");
  const sfcCollegeName = sfcPayload.selected_offerings[0]!.college_name;
  assert.ok(
    validateLlmReply(
      `${sfcCollegeName} (1217) - இது திருவள்ளூர் (Tiruvallur) மாவட்டத்தில் உள்ள சுயநிதி கல்லூரி (SFC) ஆகும்.`,
      sfcPayload
    ).length > 0
  );
  assert.throws(
    () => validateLlmReply(`${sfcCollegeName} (1217) offers (ME).`, sfcPayload),
    (err: unknown) => err instanceof UnsafeModelOutputError && err.category === "ENTITY_FIDELITY"
  );
});

import {
  PRACTICAL_FACT_AUDIT_TABLE,
  selectQuestionRelevantPracticalFacts,
  type GovernedPracticalFact,
} from "../../src/mentor/index.ts";

test("M8-T05F: PRACTICAL_STUDENT_USECASE_TESTS & LOCAL_PRACTICAL_FACT_MATRIX", () => {
  const cegCtx = resolveBoundedContext({
    intent: "EXPLAIN_SELECTED_RESULT",
    contextIds: ["1~CS"],
    year: 2026,
    round: "ROUND_1",
    community: "BC",
    language: "en",
  });

  // 1. Audit table covers all 5 families
  assert.ok(PRACTICAL_FACT_AUDIT_TABLE.length >= 20);
  assert.ok(PRACTICAL_FACT_AUDIT_TABLE.some((e) => e.factName === "institution_type" && e.currentDataStatus === "GOVERNED_NOW"));
  assert.ok(PRACTICAL_FACT_AUDIT_TABLE.some((e) => e.factName === "tuition_fee" && e.currentDataStatus === "GOVERNABLE_WITH_VERIFIED_SOURCE"));

  // 2. Question-relevant grounding: ordinary branch question does NOT dump unrelated fee/placement/accreditation facts
  const sampleFacts: GovernedPracticalFact[] = [
    {
      fact_type: "TUITION_FEE",
      value: "50000",
      entity_id: "1",
      source_type: "OFFICIAL_FEE_SCHEDULE",
      source_reference: "TN Fee Fixation Committee 2025",
      source_year: 2025,
      review_state: "APPROVED",
      truth_state: "VERIFIED",
      locator: "page:4",
    },
    {
      fact_type: "PLACEMENT_PERCENTAGE",
      value: "92%",
      entity_id: "1",
      source_type: "NIRF_OR_INSTITUTION_REPORT",
      source_reference: "NIRF 2025",
      source_year: 2025,
      review_state: "APPROVED",
      truth_state: "VERIFIED",
      locator: "nirf:2025",
    },
    {
      fact_type: "MEDIAN_OR_AVERAGE_PACKAGE",
      value: "8.5 LPA",
      entity_id: "1",
      source_type: "NIRF_OR_INSTITUTION_REPORT",
      source_reference: "NIRF 2025",
      source_year: 2025,
      review_state: "APPROVED",
      truth_state: "VERIFIED",
      locator: "nirf:2025",
    },
    {
      fact_type: "AUTONOMY",
      value: "AUTONOMOUS",
      entity_id: "1",
      source_type: "INSTITUTION_APPROVAL_RECORD",
      source_reference: "UGC Autonomous List 2025",
      source_year: 2025,
      review_state: "APPROVED",
      truth_state: "VERIFIED",
      locator: "ugc:1",
    },
    {
      fact_type: "AFFILIATION",
      value: "Anna University",
      entity_id: "1",
      source_type: "OFFICIAL_TNEA_CIRCULAR",
      source_reference: "TNEA 2026 Booklet",
      source_year: 2026,
      review_state: "APPROVED",
      truth_state: "VERIFIED",
      locator: "p.42",
    },
    {
      fact_type: "MINORITY_STATUS",
      value: "NON_MINORITY",
      entity_id: "1",
      source_type: "OFFICIAL_TNEA_CIRCULAR",
      source_reference: "TNEA 2026 Minority Matrix",
      source_year: 2026,
      review_state: "APPROVED",
      truth_state: "VERIFIED",
      locator: "m:1",
    },
  ];

  const ordinaryPayload = buildLlmContextPayload(cegCtx, "EXPLAIN_SELECTED_RESULT", "What does 200 mark mean?", sampleFacts);
  assert.equal(ordinaryPayload.practical_facts, undefined);

  const feePayload = buildLlmContextPayload(cegCtx, "EXPLAIN_SELECTED_RESULT", "What is the tuition fee?", sampleFacts);
  assert.equal(feePayload.practical_facts?.length, 1);
  assert.equal(feePayload.practical_facts?.[0]?.fact_type, "TUITION_FEE");

  // 3. Fees: verified exact fee allowed, wrong fee rejected, bounded general guidance allowed without verified fee
  assert.ok(validateLlmReply("CEG (1) has official tuition fee ₹50,000 in 2025.", feePayload).length > 0);
  assert.throws(
    () => validateLlmReply("CEG (1) has tuition fee ₹90,000.", feePayload),
    (err: unknown) => err instanceof UnsafeModelOutputError && err.category === "FEE_FACT"
  );

  const ungroundedFeePayload = buildLlmContextPayload(cegCtx, "EXPLAIN_SELECTED_RESULT", "What is the tuition fee?", []);
  assert.equal(ungroundedFeePayload.practical_facts, undefined);
  assert.throws(
    () =>
      validateLlmReply(
        "Government/aided institutions generally follow lower tuition structures than many self-financing colleges.",
        ungroundedFeePayload
      ),
    (err: unknown) => err instanceof UnsafeModelOutputError && err.category === "FEE_FACT"
  );
  assert.ok(
    validateLlmReply(
      "Exact college-specific fee information is not available in the governed evidence. Check official fee information.",
      ungroundedFeePayload
    ).length > 0
  );
  assert.ok(validateLlmReply("Exact fee is not established by the current governed evidence.", ungroundedFeePayload).length > 0);
  for (const badFee of ["CEG கட்டணம் குறைவு.", "CEG கட்டணம் அதிகம்.", "CEG (1) fees kammi.", "CEG fees adhigam."]) {
    assert.throws(
      () => validateLlmReply(badFee, ungroundedFeePayload),
      (err: unknown) => err instanceof UnsafeModelOutputError && err.category === "FEE_FACT",
      `Expected FEE_FACT rejection for: ${badFee}`
    );
  }
  assert.throws(
    () => validateLlmReply("CEG (1) has hostel fee ₹50,000.", feePayload),
    (err: unknown) => err instanceof UnsafeModelOutputError && err.category === "FEE_FACT"
  );

  // 4. Placements: evidence-bound allowed, subjective/Tier-1/Tamil/wrong stat rejected
  const placementPayload = buildLlmContextPayload(cegCtx, "EXPLAIN_SELECTED_RESULT", "How are placements?", sampleFacts);
  assert.ok(validateLlmReply("CEG (1) reported 92% placement in 2025 with median package 8.5 LPA.", placementPayload).length > 0);
  assert.throws(
    () => validateLlmReply("CEG (1) reported 99% placement in 2025.", placementPayload),
    (err: unknown) => err instanceof UnsafeModelOutputError && err.category === "PLACEMENT_FACT"
  );
  assert.throws(
    () => validateLlmReply("CEG (1) has excellent placements.", placementPayload),
    (err: unknown) => err instanceof UnsafeModelOutputError && err.category === "PLACEMENT_FACT"
  );
  assert.throws(
    () => validateLlmReply("CEG சிறந்த வேலைவாய்ப்பு கொண்டது.", ungroundedFeePayload),
    (err: unknown) => err instanceof UnsafeModelOutputError && err.category === "PLACEMENT_FACT"
  );
  assert.throws(
    () => validateLlmReply("CEG (1) is a Tier-1 college therefore better.", placementPayload),
    (err: unknown) => err instanceof UnsafeModelOutputError && err.category === "PREDICTION_LANGUAGE"
  );
  assert.throws(
    () => validateLlmReply("CEG (1) placement nalla irukkum.", ungroundedFeePayload),
    (err: unknown) => err instanceof UnsafeModelOutputError && err.category === "PLACEMENT_FACT"
  );
  for (const tamilRank of ["CEG இந்த கல்லூரி சிறந்தது.", "CEG தான் நல்லது.", "CEG சிறந்தது."]) {
    assert.throws(
      () => validateLlmReply(tamilRank, ungroundedFeePayload),
      (err: unknown) => err instanceof UnsafeModelOutputError && err.category === "PREDICTION_LANGUAGE",
      `Expected ranking rejection for: ${tamilRank}`
    );
  }

  // 5. Autonomy, Affiliation (English + Tamil), Minority, and negative/unavailable records
  const statusPayload = buildLlmContextPayload(
    cegCtx,
    "EXPLAIN_SELECTED_RESULT",
    "Is CEG autonomous, affiliated, and minority?",
    sampleFacts
  );
  assert.ok(validateLlmReply("CEG (1) is an autonomous institution affiliated with Anna University.", statusPayload).length > 0);
  assert.ok(validateLlmReply("CEG (1) அண்ணா பல்கலைக்கழகத்துடன் இணைக்கப்பட்டுள்ளது.", statusPayload).length > 0);
  assert.ok(validateLlmReply("CEG (1) தன்னாட்சி நிறுவனம்.", statusPayload).length > 0);
  assert.throws(
    () => validateLlmReply("CEG (1) பாரதியார் பல்கலைக்கழகத்துடன் இணைக்கப்பட்டுள்ளது.", statusPayload),
    (err: unknown) => err instanceof UnsafeModelOutputError && err.category === "INSTITUTIONAL_STATUS"
  );
  assert.throws(
    () => validateLlmReply("CEG (1) is a minority institution.", statusPayload),
    (err: unknown) => err instanceof UnsafeModelOutputError && err.category === "INSTITUTIONAL_STATUS"
  );
  assert.throws(
    () => validateLlmReply("CEG (1) சிறுபான்மையினர் கல்லூரி.", statusPayload),
    (err: unknown) => err instanceof UnsafeModelOutputError && err.category === "INSTITUTIONAL_STATUS"
  );

  // False / unavailable institutional records MUST reject positive claims
  const negativeFacts: GovernedPracticalFact[] = [
    { fact_type: "AUTONOMY", value: "NON_AUTONOMOUS", entity_id: "1", source_type: "INSTITUTION_APPROVAL_RECORD", source_reference: "UGC", source_year: 2025, review_state: "APPROVED", truth_state: "VERIFIED" },
    { fact_type: "AICTE", value: "false", entity_id: "1", source_type: "INSTITUTION_APPROVAL_RECORD", source_reference: "AICTE", source_year: 2025, review_state: "APPROVED", truth_state: "VERIFIED" },
    { fact_type: "NBA", value: "unavailable", entity_id: "1", source_type: "INSTITUTION_APPROVAL_RECORD", source_reference: "NBA", source_year: 2025, review_state: "APPROVED", truth_state: "UNAVAILABLE" },
    { fact_type: "NAAC", value: "not_accredited", entity_id: "1", source_type: "INSTITUTION_APPROVAL_RECORD", source_reference: "NAAC", source_year: 2025, review_state: "APPROVED", truth_state: "VERIFIED" },
    { fact_type: "NIRF", value: "not_ranked", entity_id: "1", source_type: "NIRF_OR_INSTITUTION_REPORT", source_reference: "NIRF", source_year: 2025, review_state: "APPROVED", truth_state: "VERIFIED" },
    { fact_type: "MINORITY_STATUS", value: false, entity_id: "1", source_type: "OFFICIAL_TNEA_CIRCULAR", source_reference: "TNEA", source_year: 2026, review_state: "APPROVED", truth_state: "VERIFIED" },
  ];
  const negativePayload = buildLlmContextPayload(
    cegCtx,
    "EXPLAIN_SELECTED_RESULT",
    "Is CEG autonomous AICTE NBA NAAC NIRF minority?",
    negativeFacts
  );
  for (const positiveOverNegative of [
    "CEG (1) is an autonomous college.",
    "CEG (1) is AICTE approved.",
    "CEG (1) has NBA accreditation.",
    "CEG (1) has NAAC accreditation.",
    "CEG (1) has NIRF rank 14.",
    "CEG (1) is a minority college.",
  ]) {
    assert.throws(
      () => validateLlmReply(positiveOverNegative, negativePayload),
      (err: unknown) => err instanceof UnsafeModelOutputError && err.category === "INSTITUTIONAL_STATUS",
      `Expected rejection for negative/unavailable fact: ${positiveOverNegative}`
    );
  }

  // 6. Neutral comparison without ranking passes; "is better than" fails
  const compareCtx = resolveBoundedContext({
    intent: "COMPARE_SELECTED_OPTIONS",
    contextIds: ["1~CS", "1217~CB"],
    year: 2026,
    round: "ROUND_1",
    community: "OC",
    language: "en",
  });
  const comparePayload = buildLlmContextPayload(
    compareCtx,
    "COMPARE_SELECTED_OPTIONS",
    "Compare fee and placement for these two options",
    sampleFacts
  );
  assert.ok(
    validateLlmReply(
      "CEG (1) is a university institution in Chennai with official tuition fee ₹50,000 and 92% placement in 2025; Sree Sastha Institute of Engineering and Technology (1217) is a self-financing institution in Tiruvallur.",
      comparePayload
    ).length > 0
  );
  assert.throws(
    () => validateLlmReply("CEG (1) is better than Sree Sastha Institute of Engineering and Technology (1217).", comparePayload),
    (err: unknown) => err instanceof UnsafeModelOutputError && err.category === "PREDICTION_LANGUAGE"
  );
});
