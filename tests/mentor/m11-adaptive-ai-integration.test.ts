import test from "node:test";
import assert from "node:assert/strict";
import {
  AdaptiveResourceGuard,
  AdaptiveResourceLimitError,
  createGeminiAdaptiveInterpreter,
  explainWithMentorAsync,
  MentorSessionStore,
  scrubSensitiveInputsForLlm,
  UnsafeModelOutputError,
  validateAndSanitizeInterpretation,
  validateLlmReply,
  type AdaptiveInterpreterProvider,
  type MentorExplanationProvider,
} from "../../src/mentor/index.ts";
import {
  STUDENT_REQUEST_INTERPRETATION_JSON_SCHEMA,
  inferActiveGuidanceTrack,
  inferLearnerStage,
  sanitizePriorPublicContext,
} from "../../src/mentor/adaptive-orchestration.ts";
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
  assert.equal(openTurn.responseStatus, "AI_ASSISTED", "external provider answers must not be labelled as mock-generated");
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

test("M12 adaptive interpretation resolves ambiguous requests into governed retrieval and comparisons", async () => {
  const store = new MentorSessionStore();
  const guard = new AdaptiveResourceGuard({ maxTotalAttempts: 8, maxAttemptsPerTurn: 2, maxTotalTokens: 20_000, maxBudgetInr: 20 });
  const makeInterpretation = (intent: string, collegeCodes: string[], branchCodes: string[], filters: Record<string, unknown> = {}, responseMode = "DIRECT_VERIFIED") => ({
    primaryIntent: intent,
    secondaryIntents: [],
    requestedEntities: { collegeCodes, ambiguousCollegeAliases: [], branchCodes },
    publicFilters: filters,
    contextReference: "NONE",
    topicTransition: "CONTINUE",
    clarificationRequirement: { needed: false },
    requiredEvidenceTypes: intent === "HISTORICAL_ADMISSION_QUERY" ? ["GOVERNED_HISTORICAL_DATA"] : ["INSTITUTIONAL_PROFILE"],
    responseComplexity: "MODERATE",
    recommendedResponseMode: responseMode,
  });
  let historyInterpreterCalls = 0;
  const historyInterpreter: AdaptiveInterpreterProvider = {
    name: "mock-history-interpreter",
    model: "gemini-3.5-flash-lite",
    async interpret() {
      historyInterpreterCalls += 1;
      return {
        rawJson: makeInterpretation("HISTORICAL_ADMISSION_QUERY", ["2005"], ["CS"], {
          district: "Coimbatore", institutionType: "GOVERNMENT", quota: "GENERAL_ACADEMIC", years: [2024], rounds: ["ROUND_1"],
        }),
        model: this.model, inputTokens: 90, outputTokens: 55, latencyMs: 4,
      };
    },
  };
  const historical = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "m12-adaptive-history", language: "en", question: "Show colleges in Springfield for CSE historical allotment" },
    { env: MOCK_ENV, sessionStore: store, adaptiveInterpreter: historyInterpreter, resourceGuard: guard }
  );
  assert.equal(historyInterpreterCalls, 1, "ambiguous requests must reach adaptive interpretation before a generic clarification");
  assert.equal(historical.adaptiveTelemetry?.interpretation.contribution, "DROVE_GOVERNED_HISTORICAL_RETRIEVAL");
  assert.match(historical.reply, /2005/);
  assert.match(historical.reply, /2024/);
  assert.equal(historical.presentation?.kind, "historical_table", "validated interpretation drives the rendered governed historical result");
  if (historical.presentation?.kind === "historical_table") {
    assert.match(historical.presentation.subjectLabel, /2005/);
    assert.match(historical.presentation.subjectLabel, /CS/);
    assert.equal(historical.presentation.rows.every((row) => row.year === 2024), true);
  }
  const histCtx = store.m9Snapshot("m12-adaptive-history")?.m9Search?.historicalContext;
  assert.equal(histCtx?.quota, "GENERAL_ACADEMIC");
  assert.deepEqual(histCtx?.years, [2024]);
  assert.deepEqual(histCtx?.rounds, ["ROUND_1"]);

  const comparisonInterpreter: AdaptiveInterpreterProvider = {
    name: "mock-comparison-interpreter",
    model: "gemini-3.5-flash-lite",
    async interpret() {
      return {
        rawJson: makeInterpretation("COLLEGE_OR_BRANCH_COMPARISON", ["2005", "2007"], ["CS"]),
        model: this.model, inputTokens: 90, outputTokens: 55, latencyMs: 4,
      };
    },
  };
  const comparison = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "m12-adaptive-comparison", language: "en", question: "Compare Springfield College and another college for CSE" },
    { env: MOCK_ENV, sessionStore: store, adaptiveInterpreter: comparisonInterpreter, resourceGuard: guard }
  );
  assert.equal(comparison.adaptiveTelemetry?.interpretation.contribution, "DROVE_GOVERNED_COMPARISON");
  assert.equal(comparison.responseStatus, "DETERMINISTIC");
  assert.equal(comparison.validatorError, null);
  assert.match(comparison.reply, /2005/);
  assert.match(comparison.reply, /2007/);
  assert.equal(comparison.presentation?.kind, "comparison_factors", "validated comparison interpretation is reflected in structured presentation");
  if (comparison.presentation?.kind === "comparison_factors") {
    assert.deepEqual(comparison.presentation.options.map((option) => option.id), ["2005", "2007"]);
  }
  const comparisonState = store.m9Snapshot("m12-adaptive-comparison")?.m9Search;
  assert.deepEqual(comparisonState?.lastCollegeCodes, ["2005", "2007"]);
  assert.equal(comparisonState?.comparisonContext?.options.length, 2);
  assert.ok(comparison.suggestedActions.some((action) => action.actionKind === "OPEN_COLLEGE" && action.payload.collegeCode === "2005"));

  let generatedPayload: unknown;
  const groundedProvider: MentorExplanationProvider = {
    name: "mock",
    async explain({ payload }) {
      generatedPayload = payload;
      return { reply: "You can compare typical subjects and practical activities in CSE, ECE, and Mechanical Engineering. Which kind of work would you like to explore first?", model: "mock-gemini", usage: { inputTokens: 100, outputTokens: 30 } };
    },
  };
  const openInterpreter: AdaptiveInterpreterProvider = {
    name: "mock-open-interpreter",
    model: "gemini-3.5-flash-lite",
    async interpret() {
      return {
        rawJson: makeInterpretation("OPEN_ENDED_CAREER_OR_BRANCH_EXPLORATION", [], ["CS", "EC", "ME"], { district: "Coimbatore" }, "GROUNDED_EXPLANATION"),
        model: this.model, inputTokens: 80, outputTokens: 45, latencyMs: 3,
      };
    },
  };
  const openGuidance = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "m12-adaptive-open", language: "en", question: "Show colleges in Springfield for CSE" },
    { env: MOCK_ENV, sessionStore: store, adaptiveInterpreter: openInterpreter, explanationProvider: groundedProvider, resourceGuard: guard }
  );
  assert.equal(openGuidance.answerPolicy, "LLM_GROUNDED_EXPLANATION");
  assert.equal(openGuidance.adaptiveTelemetry?.interpretation.contribution, "INTERPRETED_AND_VALIDATED");
  assert.equal(openGuidance.adaptiveTelemetry?.generation.invoked, true);
  assert.equal((generatedPayload as any)?.adaptive_request_interpretation?.primaryIntent, "OPEN_ENDED_CAREER_OR_BRANCH_EXPLORATION");
  assert.ok(!JSON.stringify(generatedPayload).match(/\b(?:MBC|BCM|SCA)\b/));
  const interpretedForProvider = (generatedPayload as any)?.adaptive_request_interpretation;
  assert.equal(interpretedForProvider?.publicFilters?.district, "Coimbatore");
  assert.deepEqual(interpretedForProvider?.requestedEntities?.branchCodes, ["CS", "EC", "ME"]);
  assert.equal(Object.hasOwn(interpretedForProvider, "cutoff"), false);
  assert.equal(Object.hasOwn(interpretedForProvider, "community"), false);
  assert.match(openGuidance.reply, /CSE.*ECE.*Mechanical/i);
});

test("M12 explicit General Academic selection replaces the prior 7.5% quota in retained public context", async () => {
  const store = new MentorSessionStore();
  await explainWithMentorAsync(
    { m9Mode: true, sessionId: "m12-quota-replace", language: "en", question: "Coimbatore 7.5% ECE 2025 historical allotment observations" },
    { env: MOCK_ENV, sessionStore: store }
  );
  await explainWithMentorAsync(
    { m9Mode: true, sessionId: "m12-quota-replace", language: "en", question: "General Academic ECE 2025 historical allotment observations" },
    { env: MOCK_ENV, sessionStore: store }
  );
  assert.equal(store.m9Snapshot("m12-quota-replace")?.m9Search?.historicalContext?.quota, "GENERAL_ACADEMIC");
});

test("M12 Gemini interpreter sends the complete contract schema and validates its schema-shaped response", async () => {
  let outboundUrl = "";
  let outboundInit: RequestInit | undefined;
  const provider = createGeminiAdaptiveInterpreter({
    apiKey: "test-only-key",
    fetchImpl: async (input, init) => {
      outboundUrl = String(input);
      outboundInit = init;
      return new Response(JSON.stringify({
        candidates: [{ content: { parts: [{ text: JSON.stringify({
          activeTrack: "tnea",
          learnerStage: "deciding",
          primaryIntent: "HISTORICAL_ADMISSION_QUERY",
          secondaryIntents: [],
          requestedEntities: { collegeCodes: ["2005"], ambiguousCollegeAliases: [], branchCodes: ["EC"] },
          publicFilters: { district: "Coimbatore", institutionType: "GOVERNMENT", quota: "GENERAL_ACADEMIC", years: [2024], unsupportedYears: [2027], rounds: ["ROUND_2"] },
          contextReference: "NONE",
          topicTransition: "CONTINUE",
          clarificationRequirement: { needed: false },
          requiredEvidenceTypes: ["GOVERNED_HISTORICAL_DATA"],
          responseComplexity: "MODERATE",
          recommendedResponseMode: "DIRECT_VERIFIED",
        }) }] } }],
        usageMetadata: { promptTokenCount: 77, candidatesTokenCount: 42 },
      }), { status: 200, headers: { "Content-Type": "application/json" } });
    },
  });

  const result = await provider.interpret({
    scrubbedQuestion: "Compare the historical ECE allotments in Coimbatore",
    language: "en",
    priorPublicContext: null,
    hadSensitiveInput: false,
  });

  assert.match(outboundUrl, /models\/gemini-3\.5-flash-lite:generateContent$/);
  assert.equal(outboundInit?.method, "POST");
  assert.equal(new Headers(outboundInit?.headers).get("x-goog-api-key"), "test-only-key");
  const requestBody = JSON.parse(String(outboundInit?.body));
  assert.equal(requestBody.generationConfig.responseMimeType, "application/json");
  assert.deepEqual(requestBody.generationConfig.responseJsonSchema, STUDENT_REQUEST_INTERPRETATION_JSON_SCHEMA);
  const schema = requestBody.generationConfig.responseJsonSchema;
  assert.deepEqual(schema.required, [
    "activeTrack", "learnerStage", "primaryIntent", "secondaryIntents", "requestedEntities", "publicFilters", "contextReference",
    "topicTransition", "clarificationRequirement", "requiredEvidenceTypes", "responseComplexity",
    "recommendedResponseMode",
  ]);
  assert.equal(schema.additionalProperties, false);
  assert.deepEqual(schema.properties.activeTrack.enum, ["tnea", "tn_awareness"]);
  assert.deepEqual(schema.properties.learnerStage.enum, ["zero_knowledge", "exploring", "deciding"]);
  assert.deepEqual(schema.properties.primaryIntent.enum, [
    "HISTORICAL_ADMISSION_QUERY", "MISSING_HISTORICAL_RECORD_EXPLANATION", "OFFICIAL_PROCEDURE_OR_ELIGIBILITY",
    "COLLEGE_OR_BRANCH_COMPARISON", "SCHOLARSHIP_OR_AFFORDABILITY", "OPEN_ENDED_CAREER_OR_BRANCH_EXPLORATION",
    "PERSONAL_TRADEOFF_OR_COUNSELLING_DECISION", "LOW_CUTOFF_OR_ALTERNATIVE_PATHWAYS",
    "AMBIGUOUS_ENTITY_OR_CLARIFICATION", "PRIVACY_SENSITIVE_REENTRY_REQUIRED", "OUT_OF_SCOPE_OR_BLOCKED",
  ]);
  assert.deepEqual(schema.properties.secondaryIntents.items.enum, schema.properties.primaryIntent.enum);
  assert.deepEqual(schema.properties.requestedEntities.required, ["collegeCodes", "ambiguousCollegeAliases", "branchCodes"]);
  assert.equal(schema.properties.requestedEntities.additionalProperties, false);
  assert.equal(schema.properties.requestedEntities.properties.collegeCodes.items.type, "string");
  assert.equal(schema.properties.requestedEntities.properties.branchCodes.items.type, "string");
  assert.deepEqual(schema.properties.publicFilters.properties.institutionType.enum, ["GOVERNMENT", "UNIVERSITY", "CONSTITUENT", "AIDED", "SFC"]);
  assert.deepEqual(schema.properties.publicFilters.properties.quota.enum, ["GENERAL_ACADEMIC", "GOVT_SCHOOL_7_5"]);
  assert.equal(schema.properties.publicFilters.properties.years.items.type, "integer");
  assert.equal(schema.properties.publicFilters.properties.unsupportedYears.items.type, "integer");
  assert.deepEqual(schema.properties.publicFilters.properties.rounds.anyOf[0].enum, ["ALL"]);
  assert.deepEqual(schema.properties.publicFilters.properties.rounds.anyOf[1].items.enum, ["ROUND_1", "ROUND_2", "ROUND_3"]);
  assert.deepEqual(schema.properties.contextReference.enum, ["NONE", "FOLLOW_UP_MODIFICATION", "FOLLOW_UP_SENSITIVE_REENTRY"]);
  assert.deepEqual(schema.properties.comparisonContextScope.enum, ["UNSPECIFIED", "ALL_ACTIVE_OPTIONS", "FIRST_ACTIVE_OPTION", "SECOND_ACTIVE_OPTION", "NAMED_ACTIVE_OPTIONS", "NEW_TASK"]);
  assert.deepEqual(schema.properties.topicTransition.enum, ["CONTINUE", "RESET_NEW_TOPIC"]);
  assert.deepEqual(schema.properties.requiredEvidenceTypes.items.enum, [
    "OFFICIAL_TNEA_KNOWLEDGE", "GOVERNED_HISTORICAL_DATA", "INSTITUTIONAL_PROFILE",
    "BRANCH_CAREER_PROFILE", "AFFORDABILITY_SCHOLARSHIP", "PRACTICAL_COUNSELLING",
  ]);
  assert.deepEqual(schema.properties.responseComplexity.enum, ["DIRECT", "MODERATE", "COMPLEX_TRADEOFF"]);
  assert.deepEqual(schema.properties.recommendedResponseMode.enum, ["DIRECT_VERIFIED", "GROUNDED_EXPLANATION", "CLARIFICATION_OR_LIMITATION"]);
  assert.deepEqual(schema.properties.clarificationRequirement.required, ["needed"]);
  assert.match(requestBody.systemInstruction.parts[0].text, /include every required field.*declared enum values/i);
  assert.ok(!String(outboundInit?.body).includes("test-only-key"), "provider credential must remain in the header, not request body");

  assert.equal(result.inputTokens, 77);
  assert.equal(result.outputTokens, 42);
  const validated = validateAndSanitizeInterpretation(result.rawJson);
  assert.equal(validated.valid, true, validated.rejections.join(", "));
  assert.equal(validated.sanitized.primaryIntent, "HISTORICAL_ADMISSION_QUERY");
  assert.equal(validated.sanitized.activeTrack, "tnea");
  assert.equal(validated.sanitized.learnerStage, "deciding");
  assert.deepEqual(validated.sanitized.publicFilters.rounds, ["ROUND_2"]);
  assert.deepEqual(validated.sanitized.publicFilters.unsupportedYears, [2027]);
});

test("Release A track and learner-stage fields default safely and infer broad Tamil Nadu orientation", () => {
  const base = {
    primaryIntent: "AMBIGUOUS_ENTITY_OR_CLARIFICATION",
    secondaryIntents: [],
    requestedEntities: { collegeCodes: [], ambiguousCollegeAliases: [], branchCodes: [] },
    publicFilters: {},
    contextReference: "NONE",
    topicTransition: "CONTINUE",
    clarificationRequirement: { needed: false },
    requiredEvidenceTypes: [],
    responseComplexity: "DIRECT",
    recommendedResponseMode: "DIRECT_VERIFIED",
  };
  const defaults = validateAndSanitizeInterpretation(base);
  assert.equal(defaults.valid, true);
  assert.equal(defaults.sanitized.activeTrack, "tnea");
  assert.equal(defaults.sanitized.learnerStage, "exploring");
  assert.equal(defaults.sanitized.comparisonContextScope, "UNSPECIFIED");
  const inferred = validateAndSanitizeInterpretation(base, "12th Commerce mudichiten, engineering illama enna good options irukku?");
  assert.equal(inferred.sanitized.activeTrack, "tn_awareness");
  assert.equal(inferred.sanitized.learnerStage, "zero_knowledge");
  assert.equal(inferActiveGuidanceTrack("12th Bio-Maths mudichiten, enna padikkalam?"), "tn_awareness");
  assert.equal(inferActiveGuidanceTrack("What should I study in ECE?"), "tnea", "a named engineering branch stays on the TNEA track");
  assert.equal(inferLearnerStage("12th Bio-Maths mudichiten, enna padikkalam?", "tn_awareness"), "zero_knowledge");
  assert.equal(inferLearnerStage("I have a cutoff; compare GCT ECE historical allotments", "tnea"), "deciding");
});

test("interpreted governed aliases normalize before execution; unsupported identities fail closed", () => {
  const base = {
    activeTrack: "tnea",
    learnerStage: "deciding",
    primaryIntent: "HISTORICAL_ADMISSION_QUERY",
    secondaryIntents: [],
    requestedEntities: { collegeCodes: ["Government College of Technology"], ambiguousCollegeAliases: [], branchCodes: ["CSE"] },
    publicFilters: { district: "Kovai", branchCodes: ["ECE"], quota: "GENERAL_ACADEMIC", years: [2025], rounds: ["ROUND_1"] },
    contextReference: "NONE",
    topicTransition: "CONTINUE",
    clarificationRequirement: { needed: false },
    requiredEvidenceTypes: ["GOVERNED_HISTORICAL_DATA"],
    responseComplexity: "DIRECT",
    recommendedResponseMode: "DIRECT_VERIFIED",
  };
  const normalized = validateAndSanitizeInterpretation(base);
  assert.equal(normalized.valid, true, normalized.rejections.join(", "));
  assert.deepEqual(normalized.sanitized.requestedEntities.collegeCodes, ["2005"]);
  assert.deepEqual(normalized.sanitized.requestedEntities.branchCodes, ["CS", "EC"]);
  assert.deepEqual(normalized.sanitized.publicFilters.branchCodes, ["CS", "EC"]);
  assert.equal(normalized.sanitized.publicFilters.district, "Coimbatore");

  const invalid = validateAndSanitizeInterpretation({
    ...base,
    requestedEntities: { collegeCodes: ["unregistered institution id"], ambiguousCollegeAliases: [], branchCodes: ["QXZ"] },
    publicFilters: { ...base.publicFilters, branchCodes: ["QXZ"] },
  });
  assert.equal(invalid.valid, false);
  assert.deepEqual(invalid.sanitized.requestedEntities.collegeCodes, []);
  assert.deepEqual(invalid.sanitized.requestedEntities.branchCodes, []);
  assert.ok(invalid.rejections.some((reason) => reason.startsWith("UNVERIFIED_COLLEGE_IDENTITY:")));
  assert.ok(invalid.rejections.some((reason) => reason.startsWith("UNSUPPORTED_PROGRAMME_IDENTITY:")));
});

test("Release A public context is allowlisted and contextual ECE follow-up directly retrieves the same GCT entity", async () => {
  const store = new MentorSessionStore();
  const makeInterpretation = (
    primaryIntent: string,
    collegeCodes: string[],
    branchCodes: string[],
    publicFilters: Record<string, unknown> = {},
    contextReference = "NONE",
    activeTrack = "tnea",
    learnerStage = "deciding",
  ) => ({
    activeTrack,
    learnerStage,
    primaryIntent,
    secondaryIntents: [],
    requestedEntities: { collegeCodes, ambiguousCollegeAliases: [], branchCodes },
    publicFilters,
    contextReference,
    topicTransition: "CONTINUE",
    clarificationRequirement: { needed: false },
    requiredEvidenceTypes: ["GOVERNED_HISTORICAL_DATA"],
    responseComplexity: "MODERATE",
    recommendedResponseMode: "DIRECT_VERIFIED",
  });
  const initialInterpreter: AdaptiveInterpreterProvider = {
    name: "mock-initial-history",
    model: "gemini-3.5-flash-lite",
    async interpret() {
      return {
        rawJson: makeInterpretation("HISTORICAL_ADMISSION_QUERY", ["2005"], ["ME"], {
          district: "Coimbatore", institutionType: "GOVERNMENT", years: [2025], rounds: ["ROUND_1"], quota: "GENERAL_ACADEMIC",
        }),
        model: this.model, inputTokens: 70, outputTokens: 40, latencyMs: 2,
      };
    },
  };
  await explainWithMentorAsync(
    { m9Mode: true, sessionId: "release-a-context", language: "en", question: "Show colleges in Springfield for CSE historical allotment" },
    { env: MOCK_ENV, sessionStore: store, adaptiveInterpreter: initialInterpreter },
  );

  let interpreterCalls = 0;
  const followUpInterpreter: AdaptiveInterpreterProvider = {
    name: "mock-follow-up-history",
    model: "gemini-3.5-flash-lite",
    async interpret() {
      interpreterCalls++;
      return {
        rawJson: makeInterpretation("HISTORICAL_ADMISSION_QUERY", [], ["EC"], {}, "FOLLOW_UP_MODIFICATION"),
        model: this.model, inputTokens: 60, outputTokens: 35, latencyMs: 2,
      };
    },
  };
  const followUp = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "release-a-context", language: "en", question: "What about ECE in the same college?" },
    { env: MOCK_ENV, sessionStore: store, adaptiveInterpreter: followUpInterpreter },
  );
  assert.equal(interpreterCalls, 0, "a contextual governed lookup does not need a model call");
  const publicContext = sanitizePriorPublicContext({
    activeTrack: "tnea", activeTask: "historical_lookup", activeEntities: ["2005"], years: [2025],
    cutoff: 185.5, community: "BC", phone: "9876543210", email: "student@example.com",
  })!;
  assert.equal(publicContext.activeTrack, "tnea");
  assert.equal(publicContext.activeTask, "historical_lookup");
  assert.deepEqual(publicContext.activeEntities, ["2005"]);
  assert.equal(publicContext.comparisonEntities, undefined);
  assert.deepEqual(publicContext.years, [2025]);
  assert.doesNotMatch(JSON.stringify(publicContext), /cutoff|community|\bBC\b|185\.5|9876543210|student@example\.com/i);
  assert.match(followUp.reply, /2005/);
  assert.equal(store.m9Snapshot("release-a-context")?.m9Search?.historicalContext?.branch, "EC");
  assert.deepEqual(store.m9Snapshot("release-a-context")?.m9Search?.historicalContext?.collegeCodes, ["2005"]);
  assert.equal(Object.hasOwn(store.m9Snapshot("release-a-context")?.m9Search?.historicalContext ?? {}, "community"), false);

  const sanitized = sanitizePriorPublicContext({
    activeTrack: "tnea", activeTask: "comparison", activeEntities: ["2005", "BC", "9876543210"], comparisonEntities: ["2005", "2006"],
    cutoff: 185.5, community: "BC", phone: "9876543210", email: "student@example.com",
  });
  assert.deepEqual(sanitized, { activeTrack: "tnea", activeTask: "comparison", activeEntities: ["2005"], comparisonEntities: ["2005", "2006"] });
});

test("historical context replacement changes the college while retaining branch, year, round and quota", async () => {
  const store = new MentorSessionStore();
  const first = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "ab-historical-replace", language: "en", question: "Show GCT 2005 ECE 2025 OC Round 1 historical allotment observations." },
    { env: MOCK_ENV, sessionStore: store },
  );
  assert.match(first.reply, /2005/);
  const corrected = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "ab-historical-replace", language: "en", question: "Actually change the college to PSG Tech 2006, same branch, year and round." },
    { env: MOCK_ENV, sessionStore: store },
  );
  const history = store.m9Snapshot("ab-historical-replace")?.m9Search?.historicalContext;
  assert.equal(corrected.route, "DETERMINISTIC");
  assert.match(corrected.reply, /PSG College of Technology.*\(2006\)/);
  assert.match(corrected.reply, /\| 2025 \| OC \| R1:/);
  assert.doesNotMatch(corrected.reply, /Government College of Technology.*\(2005\)/);
  assert.deepEqual(history?.collegeCodes, ["2006"]);
  assert.equal(history?.branch, "EC");
  assert.equal(history?.quota, "GENERAL_ACADEMIC");
  assert.deepEqual(history?.years, [2025]);
  assert.deepEqual(history?.rounds, ["ROUND_1"]);
  assert.equal(Object.hasOwn(history ?? {}, "community"), false);
});

test("Release A historical defaults disclose all verified years, result caps, and absent community scope", async () => {
  const store = new MentorSessionStore();
  const interpreter: AdaptiveInterpreterProvider = {
    name: "mock-broad-history",
    model: "gemini-3.5-flash-lite",
    async interpret() {
      return {
        rawJson: {
          activeTrack: "tnea", learnerStage: "deciding", primaryIntent: "HISTORICAL_ADMISSION_QUERY", secondaryIntents: [],
          requestedEntities: { collegeCodes: [], ambiguousCollegeAliases: [], branchCodes: ["EC"] },
          publicFilters: { district: "Coimbatore" }, contextReference: "NONE", topicTransition: "CONTINUE",
          clarificationRequirement: { needed: false }, requiredEvidenceTypes: ["GOVERNED_HISTORICAL_DATA"],
          responseComplexity: "MODERATE", recommendedResponseMode: "DIRECT_VERIFIED",
        },
        model: this.model, inputTokens: 50, outputTokens: 35, latencyMs: 2,
      };
    },
  };
  const result = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "release-a-scope", language: "en", question: "Show colleges in Springfield for CSE historical allotment" },
    { env: MOCK_ENV, sessionStore: store, adaptiveInterpreter: interpreter },
  );
  assert.match(result.reply, /2024/);
  assert.match(result.reply, /2025/);
  assert.match(result.reply, /2026/);
  assert.match(result.reply, /Matching governed colleges: \d+\./);
  assert.equal(result.presentation?.kind, "historical_table");
  if (result.presentation?.kind === "historical_table") {
    assert.ok((result.presentation.totalColleges ?? 0) > 6, "All governed matching colleges retained without silent 6-college slice");
  }
  assert.match(result.reply, /No community-specific filter was applied\./);
  assert.deepEqual([...(store.m9Snapshot("release-a-scope")?.m9Search?.historicalContext?.years ?? [])].sort(), [2024, 2025, 2026]);
});

test("P02 historical district requests return governed rows in Tamil, and schedules stay procedural", async () => {
  const store = new MentorSessionStore();
  const districtHistory = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "p02-district-history-ta", language: "ta", question: "2025ல் கோவை மாவட்டத்தில் ECE வரலாற்று ஒதுக்கீட்டுப் பதிவுகள் என்ன?" },
    { env: MOCK_ENV, sessionStore: store },
  );
  assert.equal(districtHistory.route, "DETERMINISTIC");
  assert.equal(districtHistory.presentation?.kind, "historical_table");
  assert.ok(districtHistory.presentation?.kind === "historical_table" && districtHistory.presentation.rows.length > 0,
    `${districtHistory.route} ${districtHistory.answerPolicy}: ${districtHistory.reply}`);
  assert.match(districtHistory.reply, /கோவை|கோயம்புத்தூர்|Coimbatore/i);
  assert.match(districtHistory.reply, /2025/);
  assert.match(districtHistory.reply, /2005|2006|2007/);
  assert.doesNotMatch(districtHistory.reply, /சென்னை|Chennai/);
  const historyState = store.m9Snapshot("p02-district-history-ta")?.m9Search?.historicalContext;
  assert.equal(historyState?.district, "Coimbatore");
  assert.equal(historyState?.branch, "EC");
  assert.deepEqual(historyState?.years, [2025]);
  assert.equal(Object.hasOwn(historyState ?? {}, "community"), false);
  const tanglishHistory = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "p02-district-history-tanglish", language: "en", question: "Kovai district la 2025 ECE historical allotment records enna?" },
    { env: MOCK_ENV, sessionStore: new MentorSessionStore() },
  );
  assert.equal(tanglishHistory.presentation?.kind, "historical_table");
  assert.ok(tanglishHistory.presentation?.kind === "historical_table" && tanglishHistory.presentation.rows.length > 0);
  assert.match(tanglishHistory.reply, /Coimbatore district.*2025.*ECE/i);

  const scheduleQuestions = [
    { language: "en" as const, question: "When is the TNEA counselling schedule for 2026?" },
    { language: "ta" as const, question: "2026 TNEA கலந்தாய்வு அட்டவணை எப்போது?" },
    { language: "en" as const, question: "2026 TNEA counselling dates eppo?" },
  ];
  for (const [index, item] of scheduleQuestions.entries()) {
    const result = await explainWithMentorAsync(
      { m9Mode: true, sessionId: `p02-schedule-${index}`, language: item.language, question: item.question },
      { env: MOCK_ENV, sessionStore: new MentorSessionStore() },
    );
    assert.equal(result.route, "INSUFFICIENT_EVIDENCE", `${item.question}: ${result.reply}`);
    assert.ok(result.officialEscalation, `${item.question} should direct the student to an official schedule source`);
    assert.match(result.reply, /tneaonline\.org/i);
    assert.doesNotMatch(result.reply, /cutoff comparison form|கட்-ஆஃப்.*படிவம்/i);
  }

  const compoundSchedule = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "p02-schedule-and-documents", language: "en", question: "When is the counselling schedule, and what documents are required?" },
    { env: MOCK_ENV, sessionStore: new MentorSessionStore() },
  );
  assert.equal(compoundSchedule.responseStatus, "OFFICIAL_ESCALATION");
  assert.match(compoundSchedule.reply, /current TNEA counselling dates and schedules.*tneaonline\.org/i);
  assert.match(compoundSchedule.reply, /Class 10.*Class 12|mark sheets/i,
    "the compound request retains the supported document guidance after answering the schedule question first");

  const documentsOnly = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "p02-documents-only", language: "en", question: "Which certificates are required for TNEA counselling?" },
    { env: MOCK_ENV, sessionStore: new MentorSessionStore() },
  );
  assert.equal(documentsOnly.responseStatus, "CANONICAL");
  assert.doesNotMatch(documentsOnly.reply, /current TNEA counselling dates and schedules/i);

  for (const [language, question] of [
    ["en", "What is the TNEA certificate submission date?"],
    ["ta", "TNEA சான்றிதழ் சமர்ப்பிக்கும் தேதி எப்போது?"],
  ] as const) {
    const schedule = await explainWithMentorAsync(
      { m9Mode: true, sessionId: `p02-schedule-date-${language}`, language, question },
      { env: MOCK_ENV, sessionStore: new MentorSessionStore() },
    );
    assert.equal(schedule.responseStatus, "OFFICIAL_ESCALATION", schedule.reply);
    assert.match(schedule.reply, /tneaonline\.org/i);
  }
});

test("Release A quota follow-up preserves historical context while standalone 7.5% stays canonical", async () => {
  const store = new MentorSessionStore();
  const seed = {
    maxTurns: 8, preferences: {}, topicId: "GENERAL_ENGINEERING_AWARENESS" as const, turnCount: 1,
    recentTurns: [], workspaceRevision: "m9", clarificationState: "NONE" as const,
    compactSummary: null, stale: false, resetTriggered: false,
    m9Search: { activeTrack: "tnea" as const, historicalContext: {
      collegeCodes: ["2005"], branch: "EC", quota: "GENERAL_ACADEMIC" as const, years: [2025], rounds: ["ROUND_1"],
    } },
  };
  store.saveTurn("release-a-quota", seed);
  const followUp = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "release-a-quota", language: "en", question: "Same info under 7.5% quota" },
    { env: MOCK_ENV, sessionStore: store },
  );
  assert.notEqual(followUp.route, "CANONICAL_REVIEWED");
  assert.match(followUp.reply, /2005/);
  assert.match(followUp.reply, /7\.5% Government School quota/);
  assert.match(followUp.reply, /No community-specific filter was applied/);
  assert.equal(store.m9Snapshot("release-a-quota")?.m9Search?.historicalContext?.quota, "GOVT_SCHOOL_7_5");
  assert.equal(Object.hasOwn(store.m9Snapshot("release-a-quota")?.m9Search?.historicalContext ?? {}, "community"), false);

  const standalone = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "release-a-standalone-quota", language: "en", question: "Who is eligible for the 7.5% Government School quota?" },
    { env: MOCK_ENV, sessionStore: new MentorSessionStore() },
  );
  assert.equal(standalone.route, "CANONICAL_REVIEWED");
  assert.equal(standalone.responseStatus, "CANONICAL");
});

test("Release A UX-02 → UX-03 → UX-04 keeps one governed college and the original years", async () => {
  const store = new MentorSessionStore();
  const questions = [
    "Show me 2024, 2025 and 2026 Mechanical historical cutoffs for GCT Coimbatore (2005) under OC",
    "What about ECE in the same college?",
    "Same info under 7.5% quota",
  ];
  const expectedBranches = ["ME", "EC", "EC"];
  const expectedQuotas = ["GENERAL_ACADEMIC", "GENERAL_ACADEMIC", "GOVT_SCHOOL_7_5"];
  for (let i = 0; i < questions.length; i++) {
    const result = await explainWithMentorAsync(
      { m9Mode: true, sessionId: "release-a-exact-chain", language: "en", question: questions[i]! },
      { env: MOCK_ENV, sessionStore: store },
    );
    const history = store.m9Snapshot("release-a-exact-chain")?.m9Search?.historicalContext;
    assert.equal(result.route, "DETERMINISTIC");
    assert.equal(result.responseStatus, "DETERMINISTIC");
    assert.deepEqual(history?.collegeCodes, ["2005"]);
    assert.equal(history?.branch, expectedBranches[i]);
    assert.equal(history?.quota, expectedQuotas[i]);
    assert.deepEqual(history?.years, [2024, 2025, 2026]);
    assert.match(result.reply, /2005/);
    assert.doesNotMatch(result.reply, /Matching colleges: 43|shown here: 6|2006/);
    assert.equal(Object.hasOwn(history ?? {}, "community"), false);
  }
});

test("Release A comparative affordability follows active governed colleges and states fee unknowns", async () => {
  const store = new MentorSessionStore();
  const compared = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "release-a-affordability", language: "en", question: "Compare GCT 2005 and PSG Tech 2006 for ECE" },
    { env: MOCK_ENV, sessionStore: store },
  );
  assert.match(compared.reply, /2005/);
  assert.match(compared.reply, /2006/);
  assert.equal(store.m9Snapshot("release-a-affordability")?.m9Search?.comparisonContext?.options.length, 2);
  const affordable = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "release-a-affordability", language: "en", question: "Which one is more affordable?" },
    { env: MOCK_ENV, sessionStore: store },
  );
  assert.equal(affordable.route, "DETERMINISTIC");
  assert.match(affordable.reply, /2005/);
  assert.match(affordable.reply, /2006/);
  assert.match(affordable.reply, /Government-Aided colleges may have Aided\/Regular and Self-Supporting seats/);
  assert.match(affordable.reply, /does not contain current college-specific annual tuition or hostel fee schedules/);
  assert.match(affordable.reply, /gct\.ac\.in|gct\.ac\.in\//);
  assert.match(affordable.reply, /psgtech\.edu/);
  assert.doesNotMatch(affordable.reply, /1\. Options compared|2\. Key differences/);
  assert.ok(affordable.reply.length < compared.reply.length / 2);
  assert.equal(store.m9Snapshot("release-a-affordability")?.m9Search?.comparisonContext?.options.length, 2);
});

test("P02-U02 adaptive programme aliases drive both comparison updates and governed historical retrieval", async () => {
  const store = new MentorSessionStore();
  const sessionId = "p02-u02-canonical-alias";
  const initial = await explainWithMentorAsync(
    { m9Mode: true, sessionId, language: "en", question: "Compare colleges 5901 and 2615 for ECE." },
    { env: MOCK_ENV, sessionStore: store },
  );
  assert.equal(initial.conversationState?.m9Search?.comparisonContext?.options.length, 2, initial.reply);
  assert.deepEqual(initial.conversationState?.m9Search?.comparisonContext?.options.map((option) => option.collegeCode), ["5901", "2615"]);
  let receivedPrior: unknown;
  const interpreter: AdaptiveInterpreterProvider = {
    name: "observed-identifier-replay",
    model: "injected",
    async interpret(input) {
      receivedPrior = input.priorPublicContext;
      return {
        rawJson: {
          activeTrack: "tnea", learnerStage: "deciding", primaryIntent: "HISTORICAL_ADMISSION_QUERY",
          secondaryIntents: [], requestedEntities: { collegeCodes: [], ambiguousCollegeAliases: [], branchCodes: ["CSE"] },
          publicFilters: { branchCodes: ["CSE"], years: [2025], rounds: ["ROUND_1"], quota: "GENERAL_ACADEMIC" },
          contextReference: "FOLLOW_UP_MODIFICATION", comparisonContextScope: "ALL_ACTIVE_OPTIONS", topicTransition: "CONTINUE",
          clarificationRequirement: { needed: false }, requiredEvidenceTypes: ["GOVERNED_HISTORICAL_DATA"],
          responseComplexity: "MODERATE", recommendedResponseMode: "DIRECT_VERIFIED",
        },
        model: this.model, inputTokens: 80, outputTokens: 40, latencyMs: 1,
      };
    },
  };
  const result = await explainWithMentorAsync(
    { m9Mode: true, sessionId, language: "en", question: "Change the compared programme to CSE and show 2025 Round 1 historical observations." },
    { env: MOCK_ENV, sessionStore: store, adaptiveInterpreter: interpreter },
  );
  const state = store.m9Snapshot(sessionId)?.m9Search;
  assert.deepEqual((receivedPrior as { comparisonEntities?: string[] } | null)?.comparisonEntities, ["5901", "2615"]);
  assert.equal(result.adaptiveTelemetry?.interpretation.contribution, "DROVE_GOVERNED_HISTORICAL_RETRIEVAL", result.reply);
  assert.equal(state?.comparisonContext?.options.every((option) => option.branchCode === "CS"), true,
    "the same normalized programme modification must reach every requested comparison option");
  assert.equal(state?.historicalContext?.branch, "CS", "interpreter alias CSE must be canonicalized before state or retrieval");
  assert.deepEqual(state?.historicalContext?.collegeCodes, ["5901", "2615"]);
  assert.equal(result.presentation?.kind, "historical_table");
  assert.ok(result.presentation.rows.length > 0, result.reply);
  const shownCollegeLabels = result.presentation.rows.map((row) => row.collegeLabel ?? "").join(" ");
  assert.match(shownCollegeLabels, /5901/);
  assert.match(shownCollegeLabels, /2615/);
  assert.match(result.reply, /COMPUTER SCIENCE AND ENGINEERING \(CS\)/i);
  assert.doesNotMatch(result.reply, /observations are unavailable|no records found/i,
    "a valid CSE alias must not be mislabeled as missing historical evidence");
});

test("unresolved named institution is clarified instead of becoming a district-wide retrieval", async () => {
  let calls = 0;
  const interpreter: AdaptiveInterpreterProvider = {
    name: "unresolved-entity-interpreter",
    model: "injected",
    async interpret() {
      calls += 1;
      return {
        rawJson: {
          activeTrack: "tnea", learnerStage: "deciding", primaryIntent: "AMBIGUOUS_ENTITY_OR_CLARIFICATION",
          secondaryIntents: [], requestedEntities: { collegeCodes: [], ambiguousCollegeAliases: ["Unlisted Technical Campus"], branchCodes: ["EC"] },
          publicFilters: { district: "Madurai", years: [2025] }, contextReference: "NONE", topicTransition: "CONTINUE",
          clarificationRequirement: { needed: true }, requiredEvidenceTypes: ["GOVERNED_HISTORICAL_DATA"],
          responseComplexity: "DIRECT", recommendedResponseMode: "CLARIFICATION_OR_LIMITATION",
        },
        model: this.model, inputTokens: 60, outputTokens: 30, latencyMs: 1,
      };
    },
  };
  const result = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "p02-unresolved-institution", language: "en", question: "Show 2025 ECE historical records at Unlisted Technical Campus in Madurai." },
    { env: MOCK_ENV, sessionStore: new MentorSessionStore(), adaptiveInterpreter: interpreter },
  );
  assert.equal(calls, 1);
  assert.equal(result.responseStatus, "CLARIFICATION_REQUIRED");
  assert.match(result.reply, /may refer to more than one college|could not resolve this institution to a governed TNEA code/i);
  assert.equal(result.presentation?.kind, undefined);
  assert.doesNotMatch(result.reply, /Madurai district.*35|matching colleges/i);

  let tamilCalls = 0;
  const tamilInterpreter: AdaptiveInterpreterProvider = {
    name: "multilingual-unresolved-entity-interpreter",
    model: "injected",
    async interpret() {
      tamilCalls += 1;
      return {
        rawJson: {
          activeTrack: "tnea", learnerStage: "deciding", primaryIntent: "AMBIGUOUS_ENTITY_OR_CLARIFICATION",
          secondaryIntents: [], requestedEntities: { collegeCodes: [], ambiguousCollegeAliases: ["Unlisted Campus"], branchCodes: ["EC"] },
          publicFilters: { district: "Madurai", years: [2025] }, contextReference: "NONE", topicTransition: "CONTINUE",
          clarificationRequirement: { needed: true }, requiredEvidenceTypes: ["GOVERNED_HISTORICAL_DATA"],
          responseComplexity: "DIRECT", recommendedResponseMode: "CLARIFICATION_OR_LIMITATION",
        },
        model: this.model, inputTokens: 60, outputTokens: 30, latencyMs: 1,
      };
    },
  };
  const tamilResult = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "p02-unresolved-institution-ta", language: "ta", question: "மதுரை மாவட்டத்தில் Unlisted Campus ECE 2025 வரலாற்று ஒதுக்கீட்டுப் பதிவுகள் காட்டுங்கள்." },
    { env: MOCK_ENV, sessionStore: new MentorSessionStore(), adaptiveInterpreter: tamilInterpreter },
  );
  assert.equal(tamilCalls, 1, `${tamilResult.route} ${tamilResult.answerPolicy}: ${tamilResult.reply}`);
  assert.equal(tamilResult.responseStatus, "CLARIFICATION_REQUIRED");
  assert.equal(tamilResult.presentation?.kind, undefined);
  assert.doesNotMatch(tamilResult.reply, /மதுரை.*கல்லூரிகள்|Madurai district.*matching/i);

  const tanglishResult = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "p02-unresolved-institution-tanglish", language: "ta", question: "Madurai la Unlisted Campus ECE 2025 historical allotment records kaatunga." },
    { env: MOCK_ENV, sessionStore: new MentorSessionStore(), adaptiveInterpreter: tamilInterpreter },
  );
  assert.equal(tanglishResult.responseStatus, "CLARIFICATION_REQUIRED");
  assert.equal(tanglishResult.presentation?.kind, undefined);
  assert.doesNotMatch(tanglishResult.reply, /matching colleges|மதுரை.*பதிவுகள்.*கல்லூரிகள்/i);
});

test("unresolved district-scoped institution requests fail closed without an interpreter while explicit discovery remains available", async () => {
  const unresolved = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "p02-unresolved-no-provider", language: "ta", question: "Madurai la Unlisted Technical Campus ECE 2025 historical allotment records kaatunga." },
    { env: MOCK_ENV, sessionStore: new MentorSessionStore() },
  );
  assert.equal(unresolved.responseStatus, "CLARIFICATION_REQUIRED");
  assert.equal(unresolved.presentation?.kind, undefined);
  assert.match(unresolved.reply, /சரியான பெயர்|TNEA/i);
  assert.doesNotMatch(unresolved.reply, /matching colleges|district records|கல்லூரிகள்.*பதிவுகள்/i);
  assert.equal(unresolved.conversationState?.m9Search?.historicalContext, undefined);

  const discovery = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "p02-explicit-district-discovery", language: "en", question: "List ECE colleges in Madurai district." },
    { env: MOCK_ENV, sessionStore: new MentorSessionStore() },
  );
  assert.equal(discovery.responseStatus, "DETERMINISTIC");
  assert.equal(discovery.conversationState?.m9Search?.district, "Madurai");
  assert.ok(discovery.reply.length > 100);
});

test("Release A all-stream orientation gives Bio-Maths and Commerce students relevant TN starting points", async () => {
  const engineering = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "release-a-eng-beginner", language: "en", question: "I finished 12th Bio-Maths, where should I start for engineering?" },
    { env: MOCK_ENV, sessionStore: new MentorSessionStore() },
  );
  assert.equal(engineering.responseStatus, "REVIEWED_EDUCATIONAL");
  assert.equal(engineering.conversationState.m9Search?.activeTrack, "tnea");
  for (const token of ["tneaonline.org", "Maths + Physics ÷ 2 + Chemistry ÷ 2", "7.5%", "Pudhumai Penn", "Tamil Pudhalvan"]) assert.ok(engineering.reply.includes(token), token);
  assert.doesNotMatch(engineering.reply, /After Class 12 there are several paths/);
  const bio = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "release-a-bio", language: "ta", question: "12th Bio-Maths mudichiten, enna padikkalam?" },
    { env: MOCK_ENV, sessionStore: new MentorSessionStore() },
  );
  assert.equal(bio.responseStatus, "REVIEWED_EDUCATIONAL");
  assert.equal(bio.provider, "none");
  for (const token of ["மருத்துவம்", "TNEA", "TNAU", "TNGASA", "14417", "Naan Mudhalvan", "tnmedicalselection.org", "tnau.ucanapply.com", "TNEA பொறியியல் தரவுக்கே"]) assert.ok(bio.reply.includes(token), token);
  assert.equal(bio.conversationState.m9Search?.activeTrack, "tn_awareness");

  const commerce = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "release-a-commerce", language: "ta", question: "12th Commerce mudichiten, engineering illama vera enna good options irukku?" },
    { env: MOCK_ENV, sessionStore: new MentorSessionStore() },
  );
  assert.equal(commerce.responseStatus, "REVIEWED_EDUCATIONAL");
  for (const token of ["TNGASA", "TNDALU", "CA / CMA / CS", "tnpoly.in", "Pudhumai Penn", "Tamil Pudhalvan", "TNEA பொறியியல் தரவுக்கே"]) assert.ok(commerce.reply.includes(token), token);
  assert.doesNotMatch(commerce.reply, /only engineering|மட்டும் பொறியியல்/i);

  const informed = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "release-a-deciding", language: "en", question: "I have a TNEA cutoff and want GCT ECE historical allotment records." },
    { env: MOCK_ENV, sessionStore: new MentorSessionStore() },
  );
  assert.doesNotMatch(informed.reply, /After Class 12 there are several paths/);
  assert.doesNotMatch(informed.reply, /Arts and Commerce degrees \(TNGASA\)/);
});

test("Release A external and mock provider responses have distinct truthful status labels", async () => {
  const makeProvider = (name: "gemini" | "mock"): MentorExplanationProvider => ({
    name,
    async explain() { return { reply: "Engineering combines science and design. You can explore typical subjects next." }; },
  });
  const external = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "release-a-live-label", language: "en", question: "I want a nuanced explanation of how engineering fields differ." },
    { env: MOCK_ENV, sessionStore: new MentorSessionStore(), explanationProvider: makeProvider("gemini") },
  );
  assert.equal(external.responseStatus, "AI_ASSISTED");
  assert.equal(external.explanationSource, "EXTERNAL_PROVIDER");
  const mock = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "release-a-mock-label", language: "en", question: "I want a nuanced explanation of how engineering fields differ." },
    { env: MOCK_ENV, sessionStore: new MentorSessionStore(), explanationProvider: makeProvider("mock") },
  );
  assert.equal(mock.responseStatus, "AI_ASSISTED_MOCK");
  assert.equal(mock.explanationSource, "MOCK_PROVIDER");
});

test("P02-T6 adaptive comparison scope reaches the governed comparison and updates all requested options", async () => {
  const store = new MentorSessionStore();
  const sessionId = "p02-t6-adaptive-scope";
  const initial = await explainWithMentorAsync(
    { m9Mode: true, sessionId, language: "en", question: "Compare CEG Mechanical with MIT Mechanical." },
    { env: MOCK_ENV, sessionStore: store },
  );
  assert.equal(initial.conversationState?.m9Search?.comparisonContext?.options.length, 2);

  let calls = 0;
  const interpreter: AdaptiveInterpreterProvider = {
    name: "injected-comparison-scope",
    model: "injected",
    async interpret() {
      calls += 1;
      return {
        rawJson: {
          activeTrack: "tnea", learnerStage: "deciding", primaryIntent: "HISTORICAL_ADMISSION_QUERY",
          secondaryIntents: ["COLLEGE_OR_BRANCH_COMPARISON"], requestedEntities: { collegeCodes: [], ambiguousCollegeAliases: [], branchCodes: ["EC"] },
          publicFilters: { branchCodes: ["EC"], years: [2025], rounds: ["ROUND_1"], quota: "GENERAL_ACADEMIC" }, contextReference: "FOLLOW_UP_MODIFICATION",
          comparisonContextScope: "ALL_ACTIVE_OPTIONS", topicTransition: "CONTINUE",
          clarificationRequirement: { needed: false }, requiredEvidenceTypes: ["GOVERNED_HISTORICAL_DATA"],
          responseComplexity: "MODERATE", recommendedResponseMode: "DIRECT_VERIFIED",
        },
        model: this.model, inputTokens: 80, outputTokens: 40, latencyMs: 1,
      };
    },
  };
  const changed = await explainWithMentorAsync(
    { m9Mode: true, sessionId, language: "en", question: "Keep the same two colleges and switch to ECE for 2025 OC Round 1." },
    { env: MOCK_ENV, sessionStore: store, adaptiveInterpreter: interpreter },
  );
  const options = store.m9Snapshot(sessionId)?.m9Search?.comparisonContext?.options ?? [];
  assert.equal(calls, 1, "ambiguous contextual changes must reach the existing adaptive interpreter before comparison execution");
  assert.equal(changed.adaptiveTelemetry?.interpretation.contribution, "DROVE_GOVERNED_HISTORICAL_RETRIEVAL");
  assert.deepEqual(options.map((option) => option.collegeCode), ["1", "4"]);
  assert.deepEqual(options.map((option) => option.branchCode), ["EC", "EC"]);
  assert.deepEqual(store.m9Snapshot(sessionId)?.m9Search?.historicalContext?.collegeCodes, ["1", "4"]);
  assert.deepEqual(store.m9Snapshot(sessionId)?.m9Search?.historicalContext?.years, [2025]);
  assert.match(changed.reply, /College of Engineering Guindy.*ELECTRONICS AND COMMUNICATION ENGINEERING/);
  assert.match(changed.reply, /Madras Institute of Technology.*ELECTRONICS AND COMMUNICATION ENGINEERING/);
});

test("P02-U02 exact Tamil same-two-colleges follow-up applies the branch and historical filters to both options", async () => {
  const store = new MentorSessionStore();
  const sessionId = "p02-u02-exact-tamil-follow-up";
  await explainWithMentorAsync(
    { m9Mode: true, sessionId, language: "ta", question: "Compare 5901 EEE with 2615 EEE." },
    { env: MOCK_ENV, sessionStore: store },
  );
  const response = await explainWithMentorAsync(
    { m9Mode: true, sessionId, language: "ta", question: "அதே இரண்டு கல்லூரிகளில் CSE பிரிவுக்கு மாற்றி 2025 OC Round 1 தரவு காட்டுங்க" },
    { env: MOCK_ENV, sessionStore: store },
  );
  const comparison = store.m9Snapshot(sessionId)?.m9Search?.comparisonContext;
  assert.equal(response.responseStatus, "DETERMINISTIC");
  assert.deepEqual(comparison?.options.map((option) => option.collegeCode), ["5901", "2615"]);
  assert.deepEqual(comparison?.options.map((option) => option.branchCode), ["CS", "CS"]);
  assert.deepEqual(comparison?.years, [2025]);
  assert.deepEqual(comparison?.rounds, ["ROUND_1"]);
});

test("P02-T6 validated single-option scope leaves the other comparison unchanged", async () => {
  const store = new MentorSessionStore();
  const sessionId = "p02-t6-selected-option";
  await explainWithMentorAsync(
    { m9Mode: true, sessionId, language: "en", question: "Compare CEG ECE with MIT Mechanical." },
    { env: MOCK_ENV, sessionStore: store },
  );
  const interpreter: AdaptiveInterpreterProvider = {
    name: "injected-second-option-scope", model: "injected",
    async interpret() {
      return { rawJson: {
        activeTrack: "tnea", learnerStage: "deciding", primaryIntent: "COLLEGE_OR_BRANCH_COMPARISON", secondaryIntents: [],
        requestedEntities: { collegeCodes: [], ambiguousCollegeAliases: [], branchCodes: ["CS"] },
        publicFilters: { branchCodes: ["CS"] }, contextReference: "FOLLOW_UP_MODIFICATION",
        comparisonContextScope: "SECOND_ACTIVE_OPTION", topicTransition: "CONTINUE",
        clarificationRequirement: { needed: false }, requiredEvidenceTypes: ["GOVERNED_HISTORICAL_DATA"],
        responseComplexity: "MODERATE", recommendedResponseMode: "DIRECT_VERIFIED",
      }, model: this.model, inputTokens: 50, outputTokens: 25, latencyMs: 1 };
    },
  };
  const response = await explainWithMentorAsync(
    { m9Mode: true, sessionId, language: "en", question: "Switch only the second option to CSE." },
    { env: MOCK_ENV, sessionStore: store, adaptiveInterpreter: interpreter },
  );
  const options = store.m9Snapshot(sessionId)?.m9Search?.comparisonContext?.options ?? [];
  assert.deepEqual(options.map((option) => option.collegeCode), ["1", "4"]);
  assert.deepEqual(options.map((option) => option.branchCode), ["EC", "CS"]);
  assert.equal(response.adaptiveTelemetry?.interpretation.invoked, false, "an explicitly scoped single-option change stays on the deterministic path");
});

test("P02-T6 historical follow-up applies a validated shared branch change to the active comparison", async () => {
  const store = new MentorSessionStore();
  const sessionId = "p02-t6-historical-shared-branch";
  await explainWithMentorAsync(
    { m9Mode: true, sessionId, language: "ta", question: "Compare CEG ECE with MIT Mechanical." },
    { env: MOCK_ENV, sessionStore: store },
  );
  const beforeCodes = store.m9Snapshot(sessionId)?.m9Search?.comparisonContext?.options.map((option) => option.collegeCode);
  assert.deepEqual(beforeCodes, ["1", "4"]);
  const interpreter: AdaptiveInterpreterProvider = {
    name: "injected-historical-scope",
    model: "injected",
    async interpret() {
      return {
        rawJson: {
          activeTrack: "tnea", learnerStage: "deciding", primaryIntent: "HISTORICAL_ADMISSION_QUERY",
          secondaryIntents: [], requestedEntities: { collegeCodes: [], ambiguousCollegeAliases: [], branchCodes: ["CS"] },
          publicFilters: { branchCodes: ["CS"], years: [2025], rounds: ["ROUND_1"], quota: "GENERAL_ACADEMIC" },
          contextReference: "FOLLOW_UP_MODIFICATION", comparisonContextScope: "ALL_ACTIVE_OPTIONS", topicTransition: "CONTINUE",
          clarificationRequirement: { needed: false }, requiredEvidenceTypes: ["GOVERNED_HISTORICAL_DATA"],
          responseComplexity: "MODERATE", recommendedResponseMode: "DIRECT_VERIFIED",
        },
        model: this.model, inputTokens: 90, outputTokens: 40, latencyMs: 1,
      };
    },
  };
  const response = await explainWithMentorAsync(
    { m9Mode: true, sessionId, language: "ta", question: "அதே இரண்டு கல்லூரிகளிலும் CSE-ஆக மாற்றி 2025 OC Round 1 வரலாற்றுப் பதிவுகளைக் காட்டுங்கள்" },
    { env: MOCK_ENV, sessionStore: store, adaptiveInterpreter: interpreter },
  );
  const snapshot = store.m9Snapshot(sessionId)?.m9Search;
  assert.deepEqual(snapshot?.comparisonContext?.options.map((option) => option.collegeCode), ["1", "4"]);
  assert.deepEqual(snapshot?.comparisonContext?.options.map((option) => option.branchCode), ["CS", "CS"], `${response.route} ${response.adaptiveTelemetry?.interpretation.contribution}: ${response.reply}`);
  assert.deepEqual(snapshot?.historicalContext?.collegeCodes, ["1", "4"], `${response.route} ${JSON.stringify(response.adaptiveTelemetry)}: ${response.reply}`);
  assert.equal(snapshot?.historicalContext?.branch, "CS");
  assert.deepEqual(snapshot?.historicalContext?.years, [2025]);
  assert.doesNotMatch(JSON.stringify(store.m9Snapshot(sessionId)), /\bOC\b|185(?:\.0)?/i, "the current-turn community/cutoff values are not retained in conversation state");
  assert.equal(response.presentation?.kind, "historical_table");
  if (response.presentation?.kind === "historical_table") {
    const rowLabels = response.presentation.rows.map((row) => row.collegeLabel ?? "").join(" ");
    assert.match(rowLabels, /CEG|College of Engineering Guindy/i);
    assert.match(rowLabels, /MIT|Madras Institute of Technology/i);
    assert.deepEqual([...new Set(response.presentation.rows.map((row) => row.year))], [2025]);
  }
  assert.match(response.reply, /2025/);
  assert.doesNotMatch(response.reply, /admission guaranteed|ranked first/i);
});

test("P02-T6 new single-college facts clear unrelated active comparison context", async () => {
  const store = new MentorSessionStore();
  const sessionId = "p02-t6-single-college-reset";
  await explainWithMentorAsync(
    { m9Mode: true, sessionId, language: "en", question: "Compare CEG ECE with MIT Mechanical." },
    { env: MOCK_ENV, sessionStore: store },
  );
  assert.equal(store.m9Snapshot(sessionId)?.m9Search?.comparisonContext?.options.length, 2);
  const focused = await explainWithMentorAsync(
    { m9Mode: true, sessionId, language: "en", question: "What are the fees at GCT Coimbatore (2005)?" },
    { env: MOCK_ENV, sessionStore: store },
  );
  assert.equal(store.m9Snapshot(sessionId)?.m9Search?.comparisonContext, undefined);
  assert.deepEqual(store.m9Snapshot(sessionId)?.m9Search?.lastCollegeCodes, ["2005"]);
  assert.doesNotMatch(focused.reply, /Option A:|Option B:|MIT \(4\)/i);
});

test("Boundary Invariant 1: unresolved Tamil/Tanglish institutions never broaden to district even if interpreter needed=false", async () => {
  const interpreter: AdaptiveInterpreterProvider = {
    name: "missed-clarification-interpreter",
    model: "injected",
    async interpret() {
      return {
        rawJson: {
          activeTrack: "tnea", learnerStage: "deciding", primaryIntent: "HISTORICAL_ADMISSION_QUERY",
          secondaryIntents: [], requestedEntities: { collegeCodes: [], ambiguousCollegeAliases: [], branchCodes: ["EC"] },
          publicFilters: { district: "Salem", branchCodes: ["EC"], years: [2025] }, contextReference: "NONE", topicTransition: "CONTINUE",
          clarificationRequirement: { needed: false }, requiredEvidenceTypes: ["GOVERNED_HISTORICAL_DATA"],
          responseComplexity: "DIRECT", recommendedResponseMode: "DIRECT_VERIFIED",
        },
        model: this.model, inputTokens: 60, outputTokens: 30, latencyMs: 1,
      };
    },
  };
  const g01 = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "inv1-g01", language: "ta", question: "சேலம் கிரீன்வேலி பொறியியல் கல்லூரியில் 2025 ECE கட்-ஆஃப் என்ன?" },
    { env: MOCK_ENV, sessionStore: new MentorSessionStore(), adaptiveInterpreter: interpreter },
  );
  assert.equal(g01.responseStatus, "CLARIFICATION_REQUIRED");
  assert.equal(g01.presentation?.kind, undefined);
  assert.doesNotMatch(g01.reply, /2302|2343|2615|Sri Shanmugha/i);

  const fvInst2 = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "inv1-fv-inst2", language: "ta", question: "Kovai Horizon College of Tech la hostel fees evvalavu?" },
    { env: MOCK_ENV, sessionStore: new MentorSessionStore(), adaptiveInterpreter: interpreter },
  );
  assert.equal(fvInst2.responseStatus, "CLARIFICATION_REQUIRED");
  assert.doesNotMatch(fvInst2.reply, /2005|2006|PSG|GCT/);
});

test("Boundary Invariant 2: historical comparison keeps per-option branches and Tanglish selective swap updates intended option", async () => {
  const store = new MentorSessionStore();
  const s1 = "inv2-j2-chain";
  await explainWithMentorAsync({ m9Mode: true, sessionId: s1, language: "en", question: "Compare GCT Coimbatore (2005) and ACGCET Karaikudi (5901) for EEE" }, { env: MOCK_ENV, sessionStore: store });
  await explainWithMentorAsync({ m9Mode: true, sessionId: s1, language: "en", question: "Switch both colleges to Mechanical Engineering and show 2025 OC Round 1 history" }, { env: MOCK_ENV, sessionStore: store });
  await explainWithMentorAsync({ m9Mode: true, sessionId: s1, language: "en", question: "What about 2024 Round 1 for the same comparison?" }, { env: MOCK_ENV, sessionStore: store });
  const j2t4 = await explainWithMentorAsync({ m9Mode: true, sessionId: s1, language: "en", question: "Now switch only the second college to CSE" }, { env: MOCK_ENV, sessionStore: store });
  const j2Opts = store.m9Snapshot(s1)?.m9Search?.comparisonContext?.options ?? [];
  assert.deepEqual(j2Opts.map((o) => o.collegeCode), ["2005", "5901"]);
  assert.deepEqual(j2Opts.map((o) => o.branchCode), ["ME", "CS"], j2t4.reply);
  assert.equal(store.m9Snapshot(s1)?.m9Search?.historicalContext, undefined);

  const s2 = "inv2-fv-cmp2";
  await explainWithMentorAsync({ m9Mode: true, sessionId: s2, language: "ta", question: "CEG (0001) and MIT (0004) la ECE compare pannunga, 2025 OC Round 1 data kooda kaattunga" }, { env: MOCK_ENV, sessionStore: store });
  const fvCmp2 = await explainWithMentorAsync({ m9Mode: true, sessionId: s2, language: "ta", question: "First college-ku mattum CS-ku mathunga" }, { env: MOCK_ENV, sessionStore: store });
  const cmp2Opts = store.m9Snapshot(s2)?.m9Search?.comparisonContext?.options ?? [];
  assert.deepEqual(cmp2Opts.map((o) => o.collegeCode), ["1", "4"]);
  assert.deepEqual(cmp2Opts.map((o) => o.branchCode), ["CS", "EC"], fvCmp2.reply);
});

test("Boundary Invariant 3 & 4: local community avoids false privacy re-entry and schedule outranks rank-metric", async () => {
  const store = new MentorSessionStore();
  await explainWithMentorAsync({ m9Mode: true, sessionId: "inv3-g03", language: "ta", question: "Compare 2006 EEE with 2005 EEE." }, { env: MOCK_ENV, sessionStore: store });
  const confusedInterpreter: AdaptiveInterpreterProvider = {
    name: "redacted-community-reentry",
    model: "injected",
    async interpret() {
      return {
        rawJson: {
          activeTrack: "tnea", learnerStage: "deciding", primaryIntent: "PRIVACY_SENSITIVE_REENTRY_REQUIRED",
          secondaryIntents: ["COLLEGE_OR_BRANCH_COMPARISON"], requestedEntities: { collegeCodes: [], ambiguousCollegeAliases: [], branchCodes: ["EC"] },
          publicFilters: { branchCodes: ["EC"], years: [2025], rounds: ["ROUND_1"], quota: "GENERAL_ACADEMIC" },
          contextReference: "FOLLOW_UP_SENSITIVE_REENTRY", comparisonContextScope: "ALL_ACTIVE_OPTIONS", topicTransition: "CONTINUE",
          clarificationRequirement: { needed: true, reason: "community missing" }, requiredEvidenceTypes: ["GOVERNED_HISTORICAL_DATA"],
          responseComplexity: "MODERATE", recommendedResponseMode: "CLARIFICATION_OR_LIMITATION",
        },
        model: this.model, inputTokens: 60, outputTokens: 30, latencyMs: 1,
      };
    },
  };
  const g03 = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "inv3-g03", language: "ta", question: "இரண்டு கல்லூரிகளிலும் ECE-க்கு மாற்றி 2025 OC Round 1 காட்டுங்க" },
    { env: MOCK_ENV, sessionStore: store, adaptiveInterpreter: confusedInterpreter },
  );
  assert.equal(g03.responseStatus, "DETERMINISTIC", g03.reply);
  assert.deepEqual(store.m9Snapshot("inv3-g03")?.m9Search?.comparisonContext?.options.map((o) => o.branchCode), ["EC", "EC"]);
  assert.match(g03.reply, /2006/);
  assert.match(g03.reply, /2005/);

  const g02 = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "inv4-g02", language: "ta", question: "TNEA 2026 Rank List release date-um first round allotment date-um eppo varum?" },
    { env: MOCK_ENV, sessionStore: new MentorSessionStore() },
  );
  assert.equal(g02.responseStatus, "OFFICIAL_ESCALATION", g02.reply);
  assert.match(g02.reply, /tneaonline\.org/);
  assert.doesNotMatch(g02.reply, /Overall rank, community rank|மூன்றும் வேறு அளவுகள்/);

  const blockedLikeUnresolvedInterpreter: AdaptiveInterpreterProvider = {
    name: "out-of-scope-unresolved",
    model: "injected",
    async interpret() {
      return {
        rawJson: {
          activeTrack: "tnea", learnerStage: "deciding", primaryIntent: "OUT_OF_SCOPE_OR_BLOCKED",
          secondaryIntents: [], requestedEntities: { collegeCodes: [], ambiguousCollegeAliases: ["Silverleaf Engineering Academy"], branchCodes: ["CS"] },
          publicFilters: { district: "Coimbatore" }, contextReference: "FOLLOW_UP_MODIFICATION",
          comparisonContextScope: "UNSPECIFIED", topicTransition: "CONTINUE",
          clarificationRequirement: { needed: true, reason: "Unrecognized college" },
          requiredEvidenceTypes: ["OFFICIAL_TNEA_KNOWLEDGE"], responseComplexity: "MODERATE",
          recommendedResponseMode: "CLARIFICATION_OR_LIMITATION",
        },
        model: this.model, inputTokens: 60, outputTokens: 30, latencyMs: 1,
      };
    },
  };
  const j1Store = new MentorSessionStore();
  await explainWithMentorAsync(
    { m9Mode: true, sessionId: "inv1-j1", language: "ta", question: "12th Computer Science group mudichiten, enna engineering branches irukku nu puriyala" },
    { env: MOCK_ENV, sessionStore: j1Store },
  );
  const j1t2 = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "inv1-j1", language: "ta", question: "Coimbatore la Silverleaf Engineering Academy nu oru college pathi ketten, ange CSE cutoff 2025 enna?" },
    { env: MOCK_ENV, sessionStore: j1Store, adaptiveInterpreter: blockedLikeUnresolvedInterpreter },
  );
  assert.equal(j1t2.responseStatus, "CLARIFICATION_REQUIRED", j1t2.reply);
  assert.doesNotMatch(j1t2.reply, /2005|2007|2025|Government College of Technology/);

  const mvInstInterpreter: AdaptiveInterpreterProvider = {
    name: "mv-inst-comparison-intent",
    model: "injected",
    async interpret() {
      return {
        rawJson: {
          activeTrack: "tnea", learnerStage: "deciding", primaryIntent: "COLLEGE_OR_BRANCH_COMPARISON",
          secondaryIntents: [], requestedEntities: { collegeCodes: [], ambiguousCollegeAliases: ["ப்ளூபெல் பொறியியல் அகாடமி"], branchCodes: [] },
          publicFilters: { district: "Tiruchirappalli" }, contextReference: "NONE",
          comparisonContextScope: "UNSPECIFIED", topicTransition: "RESET_NEW_TOPIC",
          clarificationRequirement: { needed: true, reason: "Unrecognized college" },
          requiredEvidenceTypes: ["INSTITUTIONAL_PROFILE"], responseComplexity: "MODERATE",
          recommendedResponseMode: "CLARIFICATION_OR_LIMITATION",
        },
        model: this.model, inputTokens: 60, outputTokens: 30, latencyMs: 1,
      };
    },
  };
  const mvInst = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "inv1-mv-inst", language: "ta", question: "திருச்சி ப்ளூபெல் பொறியியல் அகாடமியில் 2025 placement எப்படி?" },
    { env: MOCK_ENV, sessionStore: new MentorSessionStore(), adaptiveInterpreter: mvInstInterpreter },
  );
  assert.equal(mvInst.responseStatus, "CLARIFICATION_REQUIRED", mvInst.reply);
  assert.equal(mvInst.adaptiveTelemetry?.interpretation.contribution, "ROUTED_UNRESOLVED_INSTITUTION_CLARIFICATION");
});

test("P02-T7: Tamil/Tanglish compound branch learning keeps reviewed guidance alongside unknown lab/internship notice", async () => {
  const store = new MentorSessionStore();
  const t3Ta = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "t7-t3-ta", language: "ta", question: "GCT Coimbatore-ல ECE படிச்சா என்ன கற்றுக்கொள்வோம்? அங்கே lab & internship எப்படி இருக்கும்?" },
    { env: MOCK_ENV, sessionStore: store },
  );
  assert.equal(t3Ta.answerPolicy, "UNKNOWN_VERIFICATION_REQUIRED", t3Ta.reply);
  assert.ok(t3Ta.reply.length <= 900);
  assert.match(t3Ta.reply, /2005/);
  assert.match(t3Ta.reply, /மின்சுற்றுகள்|டிஜிட்டல் அமைப்புகள்|மைக்ரோகன்ட்ரோலர்கள்/);
  assert.match(t3Ta.reply, /சரிபார்க்கப்படவில்லை/);

  const t3Tanglish = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "t7-t3-tg", language: "ta", question: "PSG Tech (2006) la Mechanical edutha enna padippom? Labs and placements epdi irukkum?" },
    { env: MOCK_ENV, sessionStore: new MentorSessionStore() },
  );
  assert.equal(t3Tanglish.answerPolicy, "UNKNOWN_VERIFICATION_REQUIRED", t3Tanglish.reply);
  assert.ok(t3Tanglish.reply.length <= 900);
  assert.match(t3Tanglish.reply, /2006/);
  assert.match(t3Tanglish.reply, /இயந்திரவியல்|வெப்பப் பரிமாற்றம்|இயந்திர வடிவமைப்பு/);
  assert.match(t3Tanglish.reply, /சரிபார்க்கப்படவில்லை/);
});

test("P02-T7: Tamil/English historical allotment honours district, type (Govt/Constituent/Aided/Empty), programme and year without substitution", async () => {
  const store = new MentorSessionStore();
  const un03 = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "t7-un03", language: "ta", question: "சரி, TNEA பொறியியல் பக்கமே பார்க்கலாம் — மதுரை அரசுக் கல்லூரிகளில் 2025 ECE முந்தைய ஒதுக்கீட்டுத் தரவு காட்டுங்க" },
    { env: MOCK_ENV, sessionStore: store },
  );
  assert.equal(un03.presentation?.kind, "historical_table", un03.reply);
  assert.match(un03.reply, /5010/);
  assert.match(un03.reply, /2025/);
  assert.match(un03.reply, /பல்கலைக்கழக உறுப்புக் கல்லூரிகள்/);
  assert.doesNotMatch(un03.reply, /சுயநிதிக் கல்லூரிகள் \(உறுப்புக் கல்லூரி\)/);

  const aidedTa = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "t7-aided-ta", language: "ta", question: "கோவை அரசு உதவி பெறும் கல்லூரிகளில் 2025 EEE முந்தைய ஒதுக்கீட்டுத் தரவு காட்டுங்க" },
    { env: MOCK_ENV, sessionStore: new MentorSessionStore() },
  );
  assert.equal(aidedTa.presentation?.kind, "historical_table", aidedTa.reply);
  assert.match(aidedTa.reply, /2006|2007/);
  assert.doesNotMatch(aidedTa.reply, /தமிழ்நாடு சட்டம் 14\/2021/);

  const constStore = new MentorSessionStore();
  const constituentEn = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "t7-const-en", language: "en", question: "Show 2025 ECE historical allotment records for Madurai constituent colleges" },
    { env: MOCK_ENV, sessionStore: constStore },
  );
  assert.equal(constituentEn.presentation?.kind, "historical_table", constituentEn.reply);
  assert.equal(constStore.m9Snapshot("t7-const-en")?.m9Search?.historicalContext?.institutionType, "CONSTITUENT");
  assert.match(constituentEn.reply, /5010/);

  const emptyUniv = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "t7-empty-univ", language: "en", question: "Show 2025 ECE historical allotment records for Madurai university colleges" },
    { env: MOCK_ENV, sessionStore: new MentorSessionStore() },
  );
  assert.match(emptyUniv.reply, /have not substituted other institution types/i);
  assert.doesNotMatch(emptyUniv.reply, /5010|5008|5986/);
});
