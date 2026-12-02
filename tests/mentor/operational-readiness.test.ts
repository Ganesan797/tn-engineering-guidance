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
    assert.ok(html.includes("Choice Order Planner"));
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
