import test from "node:test";
import assert from "node:assert/strict";
import {
  explainWithMentorAsync,
  GeminiStagingMentorProvider,
  resolveMentorConfig,
  validateLlmReply,
  UnsafeModelOutputError,
  buildLlmContextPayload,
  resolveBoundedContext,
} from "../../src/mentor/index.ts";

const STAGING_ENV = {
  MENTOR_QA_ENABLED: "1",
  MENTOR_QA_PROVIDER: "gemini",
  MENTOR_STAGING_AUTHORIZED: "1",
  GEMINI_API_KEY: "test-staging-key",
};

test("Gemini Staging Config: requires both MENTOR_STAGING_AUTHORIZED=1 and GEMINI_API_KEY", () => {
  const noAuth = resolveMentorConfig({ MENTOR_QA_ENABLED: "1", MENTOR_QA_PROVIDER: "gemini", GEMINI_API_KEY: "k" });
  assert.equal(noAuth.enabled, false);
  assert.ok(noAuth.configError?.includes("MENTOR_STAGING_AUTHORIZED=1"));

  const noKey = resolveMentorConfig({
    MENTOR_QA_ENABLED: "1",
    MENTOR_QA_PROVIDER: "gemini",
    MENTOR_STAGING_AUTHORIZED: "1",
  });
  assert.equal(noKey.enabled, false);
  assert.ok(noKey.configError?.includes("GEMINI_API_KEY"));

  const valid = resolveMentorConfig(STAGING_ENV);
  assert.equal(valid.enabled, true);
  assert.equal(valid.provider, "gemini");
  assert.equal(valid.configError, null);
});

test("Task 1.2 Empty-Question Bypass & Non-AI Routing: 0 Gemini calls on empty question or non-AI routes", async () => {
  let fetchCalls = 0;
  const gemini = new GeminiStagingMentorProvider({
    apiKey: "test-staging-key",
    fetchImpl: (async () => {
      fetchCalls += 1;
      throw new Error("Should not be called");
    }) as typeof fetch,
  });

  const nonAiQueries = [
    { intent: "EXPLAIN_SHORTLIST" as const, contextIds: ["1~CS"], question: "", language: "ta" as const },
    { intent: "EXPLAIN_SHORTLIST" as const, contextIds: ["1~CS"], question: "   ", language: "en" as const },
    { question: "Rank the colleges for me.", language: "en" as const },
    { question: "Recommend top colleges for me.", language: "en" as const },
    { question: "Will I get CEG?", language: "en" as const },
    { question: "What is TNEA?", language: "ta" as const },
    { question: "What branches are available in CEG?", language: "en" as const },
    { question: "What is the hostel fee in CEG?", language: "en" as const },
  ];

  for (const req of nonAiQueries) {
    const res = await explainWithMentorAsync(req, { env: STAGING_ENV, geminiProvider: gemini });
    assert.notEqual(res.route, "AI_EXPLANATION_PROVIDER");
    assert.notEqual(res.provider, "gemini");
  }
  assert.equal(fetchCalls, 0, "Empty questions and non-AI routes must make 0 Gemini calls");
});

test("Task 1.1 & 1.3: Minimal LLM_CONTEXT_SCHEMA excludes unverified waivers and validates entity/numeric fidelity", () => {
  const ctx = resolveBoundedContext({
    intent: "EXPLAIN_SELECTED_RESULT",
    contextIds: ["1~CS"],
    year: 2026,
    round: "ROUND_1",
    quota: "GENERAL_ACADEMIC",
    community: "OC",
    language: "ta",
  });
  const payload = buildLlmContextPayload(ctx, "EXPLAIN_SELECTED_RESULT", "இதை எளிமையாக விளக்கவும்");
  const serialized = JSON.stringify(payload);

  assert.ok(!serialized.includes("eligible_fee_waivers"), "Must not include unverified fee waivers");
  assert.ok(!serialized.includes("relevant_reviewed_guidance"), "Must strip internal guidance arrays");
  assert.ok(!serialized.includes("source_provenance"), "Must strip internal provenance arrays");
  assert.equal(payload.selected_offerings[0]?.college_code, "1");
  assert.equal(payload.selected_offerings[0]?.evidence_type, "DERIVED_PROVISIONAL_ALLOTMENT_MINIMUM_MARK");

  const validMark = payload.selected_offerings[0]!.observed_marks["2026"]!;
  const okReply = `CEG (1) கணினி அறிவியல் (CS): 2026 சுற்று 1 மதிப்பெண் ${validMark.toFixed(2)} (200-க்கு).`;
  assert.ok(validateLlmReply(okReply, payload).includes("CEG"));

  // Check 1: wrong 4-digit or short college code fails closed
  assert.throws(
    () => validateLlmReply("PSG (2006) college record.", payload),
    UnsafeModelOutputError
  );
  assert.throws(
    () => validateLlmReply("MIT (4) college record.", payload),
    UnsafeModelOutputError
  );

  // Check 2: ungrounded cutoff mark fails closed
  assert.throws(
    () => validateLlmReply("CEG (1) 2026 cutoff is 142.50.", payload),
    UnsafeModelOutputError
  );
});

test("Task 1.4 & Staging Adapter: Single pinned model (no discovery cascade), 15 RPM throttle, and fail-closed fallback", async () => {
  let now = 1_000_000;
  const mockFetch = (async () =>
    new Response(
      JSON.stringify({
        candidates: [
          {
            content: {
              parts: [
                {
                  text: "CEG (1) கணினி அறிவியல் பிரிவில் 2026 சுற்று 1-ல் காணப்பட்ட குறைந்தபட்ச தற்காலிக மதிப்பெண் மட்டுமே; சேர்க்கை கணிப்பு அல்ல.",
                },
              ],
            },
          },
        ],
      }),
      { status: 200, headers: { "Content-Type": "application/json" } }
    )) as typeof fetch;

  const gemini = new GeminiStagingMentorProvider({
    apiKey: "test-staging-key",
    maxRpm: 15,
    fetchImpl: mockFetch,
    nowFn: () => now,
  });

  for (let i = 0; i < 15; i += 1) {
    const res = await explainWithMentorAsync(
      {
        intent: "EXPLAIN_CUTOFF_RECORD",
        question: "இதை எளிமையாக விளக்கவும்",
        contextIds: ["1~CS"],
        year: 2026,
        round: "ROUND_1",
        community: "BC",
        language: "ta",
      },
      { env: STAGING_ENV, geminiProvider: gemini }
    );
    assert.equal(res.route, "AI_EXPLANATION_PROVIDER");
    assert.equal(res.provider, "gemini");
    assert.equal(res.mentorMode, "EXTERNAL_PROVIDER");
    assert.ok(res.reply.includes("CEG"));
  }

  // 16th request within 60s hits 15 RPM cap and safely falls back to MockMentorProvider
  const throttled = await explainWithMentorAsync(
    {
      intent: "EXPLAIN_CUTOFF_RECORD",
      question: "இதை எளிமையாக விளக்கவும்",
      contextIds: ["1~CS"],
      year: 2026,
      round: "ROUND_1",
      community: "BC",
      language: "ta",
    },
    { env: STAGING_ENV, geminiProvider: gemini }
  );
  assert.equal(throttled.status, "ok");
  assert.equal(throttled.route, "AI_EXPLANATION_MOCK");
  assert.equal(throttled.provider, "mock");

  // Single pinned model: 404 makes exactly 1 fetch call (no v1beta/models cascade) and falls back to mock
  let cascadeCalls = 0;
  const pinned404 = new GeminiStagingMentorProvider({
    apiKey: "test-staging-key",
    model: "gemini-pinned-test",
    fetchImpl: (async () => {
      cascadeCalls += 1;
      return new Response(JSON.stringify({ error: { message: "Not found" } }), { status: 404 });
    }) as typeof fetch,
  });
  const fallbackOn404 = await explainWithMentorAsync(
    {
      intent: "EXPLAIN_CUTOFF_RECORD",
      question: "Explain this simply",
      contextIds: ["1~CS"],
      year: 2026,
      round: "ROUND_1",
      community: "BC",
      language: "en",
    },
    { env: STAGING_ENV, geminiProvider: pinned404 }
  );
  assert.equal(cascadeCalls, 1, "Must not run discovery cascade on 404");
  assert.equal(fallbackOn404.route, "AI_EXPLANATION_MOCK");
  assert.equal(fallbackOn404.provider, "mock");
});

test("Daily Gemini cap blocks requests cleanly after limit and falls back deterministically", async () => {
  let fetchCalls = 0;
  let nowMs = Date.UTC(2026, 11, 16, 10, 0, 0);
  const capped = new GeminiStagingMentorProvider({
    apiKey: "test-staging-key",
    maxDailyRequests: 2,
    nowFn: () => nowMs,
    fetchImpl: (async () => {
      fetchCalls += 1;
      return new Response(
        JSON.stringify({
          candidates: [
            {
              content: {
                parts: [
                  {
                    text: "This is historical Round 1 OC minimum mark 200.00 for Computer Science and Engineering (CS) at College of Engineering Guindy (1).",
                  },
                ],
              },
            },
          ],
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      );
    }) as typeof fetch,
  });

  const ask = () =>
    explainWithMentorAsync(
      {
        intent: "EXPLAIN_CUTOFF_RECORD",
        question: "Explain this record",
        contextIds: ["1~CS"],
        year: 2026,
        round: "ROUND_1",
        community: "OC",
        language: "en",
      },
      { env: STAGING_ENV, geminiProvider: capped }
    );

  const r1 = await ask();
  const r2 = await ask();
  const r3 = await ask();
  assert.equal(r1.provider, "gemini");
  assert.equal(r2.provider, "gemini");
  assert.equal(r3.status, "ok");
  assert.equal(r3.responseStatus, "FALLBACK");
  assert.equal(r3.provider, "mock");
  assert.equal(fetchCalls, 2, "3rd call must be blocked before external Gemini fetch");

  // Rolls over cleanly on next UTC day
  nowMs += 24 * 60 * 60 * 1000;
  const r4 = await ask();
  assert.equal(r4.provider, "gemini");
  assert.equal(fetchCalls, 3);
});
