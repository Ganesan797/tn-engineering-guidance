import test from "node:test";
import assert from "node:assert/strict";
import {
  AdaptiveResourceGuard,
  AdaptiveResourceLimitError,
  explainWithMentorAsync,
  MentorSessionStore,
  scrubSensitiveInputsForLlm,
  UnsafeModelOutputError,
  validateAndSanitizeInterpretation,
  validateLlmReply,
  type AdaptiveInterpreterProvider,
  type MentorExplanationProvider,
} from "../../src/mentor/index.ts";
import { updateM9Preferences } from "../../src/mentor/m9-preferences.ts";

const MOCK_ENV = { MENTOR_QA_ENABLED: "1", MENTOR_QA_PROVIDER: "mock" };

test("M11 Adaptive Integration — Tamil script purity rejects non-Tamil Indic chars while preserving English technical terms", () => {
  // Telugu anusvara (U+0C02) inside Tamil "அர்த்தம்" (observed in live E02 E16) must be rejected
  assert.throws(
    () =>
      validateLlmReply("அங்கு இடங்கள் இல்லை என்று அர்த்தం அல்ல.", {
        language: "ta",
        student_question: "7.5% கட்-ஆஃப் ஏன் காட்டவில்லை?",
      } as any),
    (err: unknown) => err instanceof UnsafeModelOutputError && err.category === "SCRIPT_CORRUPTION"
  );

  // Legitimate Tamil + English technical terms (CSE, ECE, TNEA, G.O. 221, Round 1, B.E.) must PASS
  const validBilingual =
    "TNEA கலந்தாய்வில் CSE, ECE, Mechanical போன்ற B.E. பிரிவுகளை Round 1–3 வரலாற்றுப் பதிவுகளுடன் (G.O. 221 விதிகளின் கீழ்) ஒப்பிட்டுப் பார்க்கலாம்.";
  assert.equal(
    validateLlmReply(validBilingual, {
      language: "ta",
      student_question: "CSE பற்றி சொல்லுங்கள்",
      selected_offerings: [],
    } as any),
    validBilingual
  );

  // Unsupported procedural wording / speculative missing-record cause must be rejected
  assert.throws(
    () => validateLlmReply("Submit HM+CEO bonafide within 5 days at TFC."),
    (err: unknown) => err instanceof UnsafeModelOutputError && err.category === "EVIDENCE_FIDELITY"
  );
  assert.throws(
    () => validateLlmReply("If no candidate in a given community was allotted, the cell is blank."),
    (err: unknown) => err instanceof UnsafeModelOutputError && err.category === "EVIDENCE_FIDELITY"
  );
});

test("M11 Adaptive Integration — Negative computing preference does not falsely extract computing interest", () => {
  const prefs = updateM9Preferences(
    {},
    "I like physics and machines, not sitting in front of a computer all day. Which branches should I explore?"
  );
  assert.match(prefs.interests ?? "", /physics/);
  assert.match(prefs.interests ?? "", /machines/);
  assert.ok(!(prefs.interests ?? "").includes("computing"), `Unexpected computing in interests: ${prefs.interests}`);
});

test("M11 Adaptive Integration — Privacy-safe non-persistent sensitive re-entry (E19 -> E20) never leaks stale 7.5% context", async () => {
  const store = new MentorSessionStore();
  // Seed a prior 7.5% historical turn, then a cutoff turn, then a "same cutoff" follow-up
  await explainWithMentorAsync(
    { m9Mode: true, sessionId: "adapt-priv", language: "ta", question: "மதுரை அரசுக் கல்லூரிகளில் 7.5% 2025 ECE வரலாற்று கட்-ஆஃப் காட்டுங்க" },
    { env: MOCK_ENV, sessionStore: store }
  );
  await explainWithMentorAsync(
    { m9Mode: true, sessionId: "adapt-priv", language: "ta", question: "En cutoff 178.5 MBC — Salem la 2025 Round 2 CSE historical records kaattunga" },
    { env: MOCK_ENV, sessionStore: store }
  );
  const reentry = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "adapt-priv", language: "ta", question: "Adhe cutoff-ku 2024 Round 2 Trichy ECE check pannunga" },
    { env: MOCK_ENV, sessionStore: store }
  );
  assert.equal(reentry.responseStatus, "CLARIFICATION_REQUIRED");
  assert.equal(reentry.provider, "none");
  assert.match(reentry.reply, /கட்-ஆஃப்.*சமூகப் பிரிவை மீண்டும் உள்ளிடவும்/);
  assert.ok(!/7\.5% அரசுப் பள்ளி ஒதுக்கீடு/.test(reentry.reply), "Must not leak stale 7.5% records on sensitive re-entry");
  const snap = store.m9Snapshot("adapt-priv");
  assert.equal(snap?.m9Search?.historicalContext, undefined);
});

test("M11 Adaptive Integration — AdaptiveResourceGuard enforces pre-dispatch projected caps and accounts for failed attempts & retries", () => {
  const guard = new AdaptiveResourceGuard({
    maxTotalAttempts: 3,
    maxAttemptsPerTurn: 2,
    maxTotalTokens: 1500,
    maxBudgetInr: 5,
  });

  guard.reserveBeforeDispatch({ turnKey: "s1:1", model: "gemini-3.5-flash-lite", projectedInputTokens: 400, projectedOutputTokens: 200 });
  guard.recordSuccess("gemini-3.5-flash-lite", 380, 180);

  // Failed attempt + retry must both be counted
  guard.reserveBeforeDispatch({ turnKey: "s1:1", model: "gemini-3.5-flash-lite", projectedInputTokens: 400, projectedOutputTokens: 200, isRetry: true });
  guard.recordFailure("gemini-3.5-flash-lite", 350);

  // 3rd attempt on same turn must fail TURN_ATTEMPT_CAP before dispatch
  assert.throws(
    () => guard.reserveBeforeDispatch({ turnKey: "s1:1", model: "gemini-3.5-flash-lite", projectedInputTokens: 100, projectedOutputTokens: 50 }),
    (err: unknown) => err instanceof AdaptiveResourceLimitError && err.code === "TURN_ATTEMPT_CAP"
  );

  // Projected token cap exceeded before dispatch on next turn
  assert.throws(
    () => guard.reserveBeforeDispatch({ turnKey: "s1:2", model: "gemini-3.5-flash-lite", projectedInputTokens: 800, projectedOutputTokens: 300 }),
    (err: unknown) => err instanceof AdaptiveResourceLimitError && err.code === "TOKEN_BUDGET_CAP"
  );

  const snap = guard.snapshot();
  assert.equal(snap.totalAttempts, 2);
  assert.equal(snap.succeededCalls, 1);
  assert.equal(snap.failedAttempts, 1);
  assert.equal(snap.retryAttempts, 1);
  assert.ok(snap.estimatedCostInr > 0);
});

test("M11 Adaptive Integration — Coordinated Paths A, B, C, privacy scrubbing, and provider failure fallbacks", async () => {
  const store = new MentorSessionStore();
  const guard = new AdaptiveResourceGuard({ maxTotalAttempts: 10, maxAttemptsPerTurn: 2, maxTotalTokens: 50_000, maxBudgetInr: 50 });
  let providerCalls = 0;

  // Path A (DIRECT_VERIFIED): direct official procedure stays deterministic (0 LLM calls)
  const spyProvider: MentorExplanationProvider = {
    name: "gemini",
    async explain({ payload }) {
      providerCalls += 1;
      return {
        reply: payload.language === "ta"
          ? "உங்கள் இயற்பியல் மற்றும் இயந்திர ஆர்வத்திற்கு Mechanical மற்றும் EEE பிரிவுகளை ஆராயலாம். எந்தப் பிரிவை முதலில் பார்க்க விரும்புகிறீர்கள்?"
          : "With your interest in physics and machines, you can explore Mechanical Engineering and Electrical & Electronics Engineering (EEE) alongside practical lab work. Which branch would you like to inspect first?",
        model: "gemini-3.5-flash-lite",
        usage: { inputTokens: 420, outputTokens: 95 },
      };
    },
  };

  const directTurn = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "adapt-paths", language: "en", question: "I studied Classes 6 to 12 in Tamil Nadu, do I need a Nativity certificate?" },
    { env: MOCK_ENV, sessionStore: store, explanationProvider: spyProvider, resourceGuard: guard }
  );
  assert.equal(directTurn.responseStatus, "CANONICAL");
  assert.equal(directTurn.provider, "none");
  assert.equal(providerCalls, 0, "Direct verified procedure must not invoke LLM");

  // Path C (GROUNDED_AI_GUIDANCE): open-ended negative-preference exploration invokes grounded LLM and accounts tokens
  const openTurn = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "adapt-paths", language: "en", question: "I like physics and machines, not sitting in front of a computer all day. Which branches should I explore?" },
    { env: MOCK_ENV, sessionStore: store, explanationProvider: spyProvider, resourceGuard: guard }
  );
  assert.equal(openTurn.responseStatus, "AI_ASSISTED_MOCK");
  assert.equal(openTurn.adaptiveTelemetry?.responseClassification, "AI_LIVE");
  assert.equal(openTurn.adaptiveTelemetry?.generation.invoked, true);
  assert.equal(openTurn.adaptiveTelemetry?.interpretation.invoked, false);
  assert.equal(directTurn.adaptiveTelemetry?.responseClassification, "DETERMINISTIC");
  assert.equal(providerCalls, 1);
  assert.match(openTurn.reply, /Mechanical/i);
  assert.equal(guard.snapshot().succeededCalls, 1);

  // Provider failure (timeout / 429) falls back safely and accounts failed attempt
  const failingProvider: MentorExplanationProvider = {
    name: "gemini",
    async explain() {
      const err = new Error("Gemini staging HTTP 429: rate_limit");
      throw err;
    },
  };
  const failedTurn = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "adapt-fail", language: "en", question: "I like physics and machines, not sitting in front of a computer all day. Which branches should I explore?" },
    { env: MOCK_ENV, sessionStore: store, explanationProvider: failingProvider, resourceGuard: guard }
  );
  assert.equal(failedTurn.responseStatus, "FALLBACK");
  assert.equal(failedTurn.fallbackSource, "PROVIDER_HTTP_ERROR");
  assert.equal(guard.snapshot().failedAttempts, 1);

  // Script-corrupted Tamil LLM output is rejected by validator and safely falls back
  const corruptedTamilProvider: MentorExplanationProvider = {
    name: "gemini",
    async explain() {
      return { reply: "இயந்திரப் பொறியியல் உங்களுக்குப் பொருத்தமான அர்த்தం கொண்ட பிரிவு." };
    },
  };
  const corruptedTurn = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "adapt-corrupt", language: "ta", question: "எனக்கு இயற்பியல் மற்றும் இயந்திரங்கள் பிடிக்கும், கணினி முன் உட்காரப் பிடிக்காது" },
    { env: MOCK_ENV, sessionStore: store, explanationProvider: corruptedTamilProvider }
  );
  assert.equal(corruptedTurn.responseStatus, "FALLBACK");
  assert.equal(corruptedTurn.fallbackSource, "OUTPUT_VALIDATOR");
  assert.equal(corruptedTurn.validatorError?.category, "SCRIPT_CORRUPTION");

  // Privacy scrubbing & deterministic interpretation validation unit checks
  const scrubbed = scrubSensitiveInputsForLlm("My cutoff is 185.5 BC, phone 9876543210, Salem CSE");
  assert.ok(!scrubbed.scrubbedText.includes("185.5") && !/\bBC\b/.test(scrubbed.scrubbedText));
  const badInterp = validateAndSanitizeInterpretation({ primaryIntent: "HISTORICAL_ADMISSION_QUERY", cutoff: 185.5 });
  assert.equal(badInterp.valid, false);

  // Path B malformed interpreter output fails closed without breaking turn
  const malformedInterp: AdaptiveInterpreterProvider = {
    name: "mock-bad-interp",
    model: "gemini-3.5-flash-lite",
    async interpret() {
      return { rawJson: "NOT_JSON", model: "gemini-3.5-flash-lite", inputTokens: 120, outputTokens: 20, latencyMs: 5 };
    },
  };
  const malformedRes = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "adapt-bad-interp", language: "en", question: "Tell me something general about engineering life" },
    { env: MOCK_ENV, sessionStore: store, adaptiveInterpreter: malformedInterp, resourceGuard: guard }
  );
  assert.equal(malformedRes.status, "ok");
  assert.ok(malformedRes.reply.length > 30);

  // Structured comparison mentioning "historical records" (U04) must not be hijacked by generic filter stub
  const u04 = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "adapt-u04", language: "en", question: "Compare GCE Salem (2615) and GCE Bargur (2603) for ECE across historical records and fees." },
    { env: MOCK_ENV, sessionStore: store }
  );
  assert.match(u04.reply, /2615/);
  assert.match(u04.reply, /2603/);
  assert.ok(!/Use the comparison table filters/i.test(u04.reply), u04.reply);

  // 3-branch comparison (M11-CORE-02) must preserve ALL 3 branches (Mechanical, EEE, Mechatronics)
  const core02 = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "adapt-core02", language: "en", question: "I want to build physical machines or work with renewable energy, not software coding — how should I compare Mechanical, EEE, and Mechatronics?" },
    { env: MOCK_ENV, sessionStore: store }
  );
  assert.match(core02.reply, /Mechanical/i);
  assert.match(core02.reply, /EEE/i);
  assert.match(core02.reply, /Mechatronics/i);
});
