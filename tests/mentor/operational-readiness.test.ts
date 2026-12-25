import test from "node:test";
import assert from "node:assert/strict";
import {
  MentorSessionStore,
  explainWithMentorAsync,
  resolveMentorConfig,
  validateMentorRequestPayload,
  type GovernedKnowledgeItem,
  type MentorOperationalEvent,
} from "../../src/mentor/index.ts";
import { renderM5GuidancePage } from "../../src/ui/m5-guidance-view.ts";

test("M8-T08 Configuration, Multi-Gate Live Activation, and Kill Switch", async () => {
  // 1. Default / Kill switch off
  assert.equal(resolveMentorConfig({}).enabled, false);
  assert.equal(resolveMentorConfig({ MENTOR_QA_ENABLED: "0", MENTOR_QA_PROVIDER: "gemini", MENTOR_STAGING_AUTHORIZED: "1", GEMINI_API_KEY: "k" }).enabled, false);

  // 2. Single env var cannot accidentally activate live Gemini
  assert.equal(resolveMentorConfig({ MENTOR_QA_ENABLED: "1", MENTOR_QA_PROVIDER: "gemini" }).enabled, false);
  assert.equal(resolveMentorConfig({ MENTOR_QA_ENABLED: "1", MENTOR_QA_PROVIDER: "gemini", MENTOR_STAGING_AUTHORIZED: "1" }).enabled, false);

  // 3. Unsupported provider or unsupported model fails safely
  const badProvider = resolveMentorConfig({ MENTOR_QA_ENABLED: "1", MENTOR_QA_PROVIDER: "openai" });
  assert.equal(badProvider.enabled, false);
  assert.ok(badProvider.configError);

  const badModel = resolveMentorConfig({
    MENTOR_QA_ENABLED: "1",
    MENTOR_QA_PROVIDER: "gemini",
    MENTOR_STAGING_AUTHORIZED: "1",
    GEMINI_API_KEY: "test-key",
    MENTOR_STAGING_MODEL: "gemini-3.8-flash",
  });
  assert.equal(badModel.enabled, false);
  assert.ok(badModel.configError?.includes("Unsupported staging model"));

  // 4. Valid multi-gate staging config
  const validStaging = resolveMentorConfig({
    MENTOR_QA_ENABLED: "1",
    MENTOR_QA_PROVIDER: "gemini",
    MENTOR_STAGING_AUTHORIZED: "1",
    GEMINI_API_KEY: "test-key",
    MENTOR_STAGING_MODEL: "gemini-3.5-flash-lite",
  });
  assert.equal(validStaging.enabled, true);
  assert.equal(validStaging.provider, "gemini");
  assert.equal(validStaging.configError, null);

  // 5. Kill switch (MENTOR_QA_ENABLED=0) disables Mentor API and hides UI while keeping deterministic view intact
  const disabledRes = await explainWithMentorAsync(
    { intent: "EXPLAIN_SELECTED_RESULT", contextIds: ["1~CS"], question: "Explain" },
    { env: { MENTOR_QA_ENABLED: "0" } }
  );
  assert.equal(disabledRes.status, "disabled");
  assert.equal(disabledRes.provider, "none");

  const prevFlag = process.env.MENTOR_QA_ENABLED;
  process.env.MENTOR_QA_ENABLED = "0";
  try {
    const html = renderM5GuidancePage(new URLSearchParams("tab=shortlist&shortlist=1~CS&lang=ta"));
    assert.ok(html.includes("விருப்பப் பட்டியல் பணியிடம்"));
    assert.ok(!html.includes('<details class="mentor-explain-details'));
  } finally {
    if (prevFlag === undefined) delete process.env.MENTOR_QA_ENABLED;
    else process.env.MENTOR_QA_ENABLED = prevFlag;
  }
});

test("M8-T08 Input Limits, Abuse Rate Control, and Session Retention", async () => {
  // 1. Oversized question rejected safely
  const oversized = validateMentorRequestPayload({ question: "a".repeat(281) });
  assert.equal(oversized.ok, false);
  assert.ok((oversized.error ?? "").includes("within 280 characters"));

  // 2. Per-session rapid loop / abuse rate guard (15 req/min cap)
  const store = new MentorSessionStore();
  const mockEnv = { MENTOR_QA_ENABLED: "1", MENTOR_QA_PROVIDER: "mock" };
  const now = Date.now();
  for (let i = 0; i < 15; i += 1) {
    assert.equal(store.checkSessionRateLimit("sess-abuse", now + i), true);
  }
  assert.equal(store.checkSessionRateLimit("sess-abuse", now + 20), false);

  const limitedRes = await explainWithMentorAsync(
    { sessionId: "sess-abuse", intent: "EXPLAIN_SELECTED_RESULT", contextIds: ["1~CS"], question: "Explain" },
    { env: mockEnv, sessionStore: store }
  );
  assert.equal(limitedRes.provider, "none");
  assert.equal(limitedRes.responseStatus, "CLARIFICATION_REQUIRED");
});

test("M8-T08 Provider Failure, Secret Non-Disclosure, Invalid Corpus, and Non-PII Observability", async () => {
  const secretKey = "AIzaSySyntheticSecretDoNotLeak12345";
  const stagingEnv = {
    MENTOR_QA_ENABLED: "1",
    MENTOR_QA_PROVIDER: "gemini",
    MENTOR_STAGING_AUTHORIZED: "1",
    GEMINI_API_KEY: secretKey,
  };
  const events: MentorOperationalEvent[] = [];

  // 1. Timeout / HTTP failure never leaks secrets or raw errors
  const httpFailRes = await explainWithMentorAsync(
    { intent: "EXPLAIN_SELECTED_RESULT", contextIds: ["1~CS"], question: "Explain CEG cutoff" },
    {
      env: stagingEnv,
      sessionStore: new MentorSessionStore(),
      onEvent: (ev) => events.push(ev),
      explanationProvider: {
        name: "gemini",
        async explain() {
          throw new Error(`gemini_http_status_503 key=${secretKey}`);
        },
      },
    }
  );
  assert.equal(httpFailRes.responseStatus, "FALLBACK");
  assert.equal(httpFailRes.fallbackSource, "PROVIDER_HTTP_ERROR");
  assert.ok(!JSON.stringify(httpFailRes).includes(secretKey), "API key must never appear in MentorResponse");
  assert.ok(!httpFailRes.reply.includes("503"), "Raw HTTP status must not leak to user reply");
  assert.ok(events.length === 1 && events[0]!.response_status === "FALLBACK");

  // 2. Validator failure falls back safely
  const valFailRes = await explainWithMentorAsync(
    { intent: "EXPLAIN_SELECTED_RESULT", contextIds: ["1~CS"], question: "Explain CEG" },
    {
      env: stagingEnv,
      sessionStore: new MentorSessionStore(),
      explanationProvider: {
        name: "gemini",
        async explain() {
          return { reply: "CEG (1) has 100% placement guaranteed." };
        },
      },
    }
  );
  assert.equal(valFailRes.responseStatus, "FALLBACK");
  assert.equal(valFailRes.fallbackSource, "OUTPUT_VALIDATOR");
  assert.equal(valFailRes.validatorError?.category, "PLACEMENT_FACT");

  // 3. Invalid corpus fails closed without exposing paths
  const badCorpus: GovernedKnowledgeItem[] = [
    {
      knowledgeId: "bad-path",
      factFamily: "TNEA_COUNSELLING_PROCESS",
      title: "Bad",
      sourceType: "DOTE_CIRCULAR",
      officialSourceId: "BAD-1",
      yearClassification: "YEAR_SCOPED",
      effectiveYear: 2026,
      entityScope: "GLOBAL",
      entityId: "GLOBAL",
      scope: "PROCESS",
      language: "en",
      topic: "BAD",
      queryAliases: ["bad corpus check"],
      provenance: {
        sourceId: "C:/secret/internal/nonexistent.md",
        sourceType: "DOTE_CIRCULAR",
        sourceName: "Bad",
        sourceReference: "bad",
        publisher: "Bad",
        publicationDate: "2026-01-01",
        officialOrExplanatory: "OFFICIAL",
      },
      governanceState: "APPROVED",
      governanceUse: "GOVERNED_FACTUAL",
      reviewMetadata: { reviewedBy: "X", reviewedAt: "2026-01-01", expiresOrReviewAfter: "2026-12-31" },
      content: "Bad",
    },
  ];
  const badCorpusRes = await explainWithMentorAsync(
    { intent: "GENERAL_GUIDANCE", question: "bad corpus check", language: "en", year: 2026 },
    { env: { MENTOR_QA_ENABLED: "1", MENTOR_QA_PROVIDER: "mock" }, sessionStore: new MentorSessionStore(), knowledgeCorpus: badCorpus }
  );
  assert.equal(badCorpusRes.groundingPacket?.retrievalStatus, "INVALID_KNOWLEDGE_CORPUS");
  assert.ok(!badCorpusRes.reply.includes("C:/secret/internal/nonexistent.md"));
});

test("M8-T08 Observability Closure: Success, Retrieval, Validator Fallback, Provider Fallback, Invalid Corpus, and Bypass", async () => {
  const mockEnv = { MENTOR_QA_ENABLED: "1", MENTOR_QA_PROVIDER: "mock" };

  // 1. Success-path regression test (no sensitive payload)
  const successEvents: MentorOperationalEvent[] = [];
  const secretQuestion = "Explain CEG CSE my marks 198 phone 9876543210";
  const successRes = await explainWithMentorAsync(
    { intent: "EXPLAIN_SELECTED_RESULT", contextIds: ["1~CS"], question: secretQuestion, language: "en" },
    {
      env: mockEnv,
      sessionStore: new MentorSessionStore(),
      onEvent: (ev) => successEvents.push(ev),
    }
  );
  assert.equal(successRes.responseStatus, "AI_ASSISTED_MOCK");
  assert.equal(successEvents.length, 1);
  assert.equal(successEvents[0].mentor_route, "AI_EXPLANATION_MOCK");
  assert.equal(successEvents[0].provider, "mock");
  assert.equal(successEvents[0].validation_result, "PASS");
  assert.equal(successEvents[0].retrieval_status, "NO_GOVERNED_KNOWLEDGE");
  assert.equal(successEvents[0].fallback_source, null);
  assert.equal(successEvents[0].validator_category, null);
  assert.equal(successEvents[0].provider_status, "OK");
  assert.ok(!JSON.stringify(successEvents[0]).includes("9876543210"));
  assert.ok(!JSON.stringify(successEvents[0]).includes("198"));

  // 2. Governed retrieval success test
  const retrievalEvents: MentorOperationalEvent[] = [];
  const retrievalRes = await explainWithMentorAsync(
    { intent: "EXPLAIN_SELECTED_RESULT", contextIds: ["1~CS"], question: "Explain Act 14 of 2021 for CEG", language: "en" },
    {
      env: mockEnv,
      sessionStore: new MentorSessionStore(),
      onEvent: (ev) => retrievalEvents.push(ev),
    }
  );
  assert.equal(retrievalRes.groundingPacket?.retrievalStatus, "RETRIEVED");
  assert.equal(retrievalEvents.length, 1);
  assert.equal(retrievalEvents[0].retrieval_status, "RETRIEVED");
  assert.equal(retrievalEvents[0].provider, "mock");

  // 3. Validator fallback test
  const validatorEvents: MentorOperationalEvent[] = [];
  const valRes = await explainWithMentorAsync(
    { intent: "EXPLAIN_SELECTED_RESULT", contextIds: ["1~CS"], question: "Explain CEG", language: "en" },
    {
      env: mockEnv,
      sessionStore: new MentorSessionStore(),
      onEvent: (ev) => validatorEvents.push(ev),
      explanationProvider: {
        name: "gemini",
        async explain() {
          return { reply: "CEG (1) has 100% placement guaranteed." };
        },
      },
    }
  );
  assert.equal(valRes.responseStatus, "FALLBACK");
  assert.equal(validatorEvents.length, 1);
  assert.equal(validatorEvents[0].fallback_source, "OUTPUT_VALIDATOR");
  assert.equal(validatorEvents[0].validator_category, "PLACEMENT_FACT");
  assert.equal(validatorEvents[0].validation_result, "FALLBACK");
  assert.equal(validatorEvents[0].provider_status, "VALIDATOR_FALLBACK");
  assert.ok(!JSON.stringify(validatorEvents[0]).includes("100% placement guaranteed"));

  // 4. Provider fallback test (no raw provider error body exposed)
  const providerEvents: MentorOperationalEvent[] = [];
  const provRes = await explainWithMentorAsync(
    { intent: "EXPLAIN_SELECTED_RESULT", contextIds: ["1~CS"], question: "Explain CEG", language: "en" },
    {
      env: mockEnv,
      sessionStore: new MentorSessionStore(),
      onEvent: (ev) => providerEvents.push(ev),
      explanationProvider: {
        name: "gemini",
        async explain() {
          throw new Error("HTTP 503: raw upstream body secret-token-xyz");
        },
      },
    }
  );
  assert.equal(provRes.responseStatus, "FALLBACK");
  assert.equal(providerEvents.length, 1);
  assert.equal(providerEvents[0].fallback_source, "PROVIDER_HTTP_ERROR");
  assert.equal(providerEvents[0].provider_status, "Error");
  assert.equal(providerEvents[0].validation_result, "FALLBACK");
  assert.ok(!JSON.stringify(providerEvents[0]).includes("raw upstream body"));
  assert.ok(!JSON.stringify(providerEvents[0]).includes("secret-token-xyz"));

  // 5. Invalid-corpus escalation test (no filesystem path leaked)
  const invalidCorpusEvents: MentorOperationalEvent[] = [];
  const badCorpus: GovernedKnowledgeItem[] = [
    {
      knowledgeId: "bad-path-obs",
      factFamily: "TNEA_COUNSELLING_PROCESS",
      title: "Bad",
      sourceType: "DOTE_CIRCULAR",
      officialSourceId: "BAD-OBS-1",
      yearClassification: "YEAR_SCOPED",
      effectiveYear: 2026,
      entityScope: "GLOBAL",
      entityId: "GLOBAL",
      scope: "PROCESS",
      language: "en",
      topic: "BAD",
      queryAliases: ["bad corpus observability"],
      provenance: {
        sourceId: "C:/secret/internal/nonexistent.md",
        sourceType: "DOTE_CIRCULAR",
        sourceName: "Bad",
        sourceReference: "bad",
        publisher: "Bad",
        publicationDate: "2026-01-01",
        officialOrExplanatory: "OFFICIAL",
      },
      governanceState: "APPROVED",
      governanceUse: "GOVERNED_FACTUAL",
      reviewMetadata: { reviewedBy: "X", reviewedAt: "2026-01-01", expiresOrReviewAfter: "2026-12-31" },
      content: "Bad",
    },
  ];
  const badRes = await explainWithMentorAsync(
    { intent: "GENERAL_GUIDANCE", question: "bad corpus observability", language: "en", year: 2026 },
    {
      env: mockEnv,
      sessionStore: new MentorSessionStore(),
      knowledgeCorpus: badCorpus,
      onEvent: (ev) => invalidCorpusEvents.push(ev),
    }
  );
  assert.equal(badRes.responseStatus, "OFFICIAL_ESCALATION");
  assert.equal(invalidCorpusEvents.length, 1);
  assert.equal(invalidCorpusEvents[0].retrieval_status, "INVALID_KNOWLEDGE_CORPUS");
  assert.equal(invalidCorpusEvents[0].provider, "none");
  assert.equal(invalidCorpusEvents[0].response_status, "OFFICIAL_ESCALATION");
  assert.ok(!JSON.stringify(invalidCorpusEvents[0]).includes("C:/secret/internal/nonexistent.md"));

  // 6. Bypass-path behavior (canonical / deterministic route)
  const bypassEvents: MentorOperationalEvent[] = [];
  const bypassRes = await explainWithMentorAsync(
    { intent: "GENERAL_GUIDANCE", question: "Will I get CEG CSE with 195 cutoff?", language: "en" },
    {
      env: mockEnv,
      sessionStore: new MentorSessionStore(),
      onEvent: (ev) => bypassEvents.push(ev),
    }
  );
  assert.equal(bypassRes.provider, "none");
  assert.equal(bypassEvents.length, 1);
  assert.equal(bypassEvents[0].provider, "none");
  assert.equal(bypassEvents[0].retrieval_status, "NOT_USED");
  assert.equal(bypassEvents[0].fallback_source, null);
  assert.equal(bypassEvents[0].validator_category, null);
  assert.equal(bypassEvents[0].validation_result, "BYPASS");
});

test("M8-T09A Shared-Alias Entity Fidelity: grounded PSG (2006) allows 'PSG' while ungrounded 1~CS rejects 'PSG'", async () => {
  const mockEnv = { MENTOR_QA_ENABLED: "1", MENTOR_QA_PROVIDER: "mock" };
  const groundedRes = await explainWithMentorAsync(
    { intent: "EXPLAIN_SHORTLIST", contextIds: ["2006~EC"], question: "Explain PSG", language: "en" },
    {
      env: mockEnv,
      sessionStore: new MentorSessionStore(),
      explanationProvider: {
        name: "gemini",
        async explain() {
          return {
            reply:
              "PSG (2006) — ELECTRONICS AND COMMUNICATION ENGINEERING (EC): 198.50 in 2026 Round 1 OC. These are historical allotment figures, not admission predictions.",
          };
        },
      },
    }
  );
  assert.equal(groundedRes.responseStatus, "AI_ASSISTED", "a provider named gemini is labeled as external-provider-assisted even when its test double supplies the response");
  assert.equal(groundedRes.provider, "gemini");
  assert.equal(groundedRes.fallbackSource, null);

  const ungroundedRes = await explainWithMentorAsync(
    { intent: "EXPLAIN_SELECTED_RESULT", contextIds: ["1~CS"], question: "Explain CEG", language: "en" },
    {
      env: mockEnv,
      sessionStore: new MentorSessionStore(),
      explanationProvider: {
        name: "gemini",
        async explain() {
          return {
            reply: "PSG (2006) is another option. Historical data only, not a prediction.",
          };
        },
      },
    }
  );
  assert.equal(ungroundedRes.responseStatus, "FALLBACK");
  assert.equal(ungroundedRes.fallbackSource, "OUTPUT_VALIDATOR");
  assert.equal(ungroundedRes.validatorError?.category, "ENTITY_FIDELITY");
});
