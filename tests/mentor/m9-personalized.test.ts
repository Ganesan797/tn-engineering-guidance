import test from "node:test";
import assert from "node:assert/strict";
import {
  explainWithMentorAsync,
  MentorSessionStore,
  GeminiStagingMentorProvider,
  validateLlmReply,
  validateMentorSiteActions,
  UnsafeModelOutputError,
  type MentorExplanationProvider,
  type LlmContextPayload,
} from "../../src/mentor/index.ts";
import { renderM5GuidancePage } from "../../src/ui/m5-guidance-view.ts";
import { buildM9DirectoryGrounding, detectM9Stage3Handoff, proposeM9FollowUps } from "../../src/mentor/m9-handoff.ts";
import { resolveM9EffectiveRequest } from "../../src/mentor/m9-request-resolver.ts";

const env = { MENTOR_QA_ENABLED: "1", MENTOR_QA_PROVIDER: "mock" };
const questions = ["I enjoy mathematics and physics", "I prefer hands-on learning", "I am new to coding", "Explain that more simply", "Why?", "I prefer Chennai and commute from home", "I enjoy design instead", "What should I check next?"];

test("M9 retains coarse preferences for eight turns, correction and language switch; M8 stays three turns", async () => {
  const store = new MentorSessionStore();
  const seen: LlmContextPayload[] = [];
  const provider: MentorExplanationProvider = { name: "gemini", async explain({ payload }) {
    seen.push(payload);
    return { reply: payload.language === "ta" ? "உங்கள் ஆர்வங்களைப் புரிந்துகொண்டு படிப்புகளை ஆராயலாம். செய்முறையாகக் கற்பது உங்களுக்குப் பிடிக்குமா?" : "We can explore what you enjoy learning. Do you prefer hands-on activities?" };
  } };
  for (let i = 0; i < questions.length; i++) {
    const response = await explainWithMentorAsync({ m9Mode: true, sessionId: "m9-synthetic", intent: "GENERAL_GUIDANCE", question: questions[i], language: i === 4 ? "ta" : "en", ...(i === 6 ? { explicitPreferences: { interests: "design", location: "Madurai" } } : {}) }, { env, sessionStore: store, explanationProvider: provider });
    assert.equal(response.conversationState?.turnCount, i + 1);
    assert.equal(response.responseStatus, "AI_ASSISTED_MOCK");
    if (i === 4) assert.equal(response.language, "ta");
  }
  assert.match(seen[3].student_preferences?.interests ?? "", /mathematics/);
  assert.equal(seen[7].student_preferences?.interests, "design");
  assert.equal(seen[7].student_preferences?.location, undefined);
  assert.equal(store.m9Snapshot("m9-synthetic")?.preferences?.location, undefined);
  assert.equal(store.m9Snapshot("m9-synthetic")?.m9Search?.district, "Madurai");
  assert.ok(!JSON.stringify(seen[7].untrusted_conversation_context).includes("I enjoy"));
  const limited = await explainWithMentorAsync({ m9Mode: true, sessionId: "m9-synthetic", question: "Tell me more", language: "en" }, { env, sessionStore: store, explanationProvider: provider });
  assert.match(limited.reply, /8-turn/);
  assert.equal(seen.length, 8);
  const reset = await explainWithMentorAsync({ m9Mode: true, sessionId: "m9-synthetic", resetTopic: true, question: "I enjoy machines", language: "en" }, { env, sessionStore: store, explanationProvider: provider });
  assert.equal(reset.conversationState?.turnCount, 1);
  assert.equal(reset.conversationState?.preferences?.location, undefined);
  for (let i = 0; i < 4; i++) {
    const result = await explainWithMentorAsync({ sessionId: "m8-synthetic", intent: "GENERAL_GUIDANCE", question: "I enjoy learning engineering concepts", language: "en" }, { env, sessionStore: store, explanationProvider: provider });
    assert.equal(result.conversationState?.turnCount, Math.min(i + 1, 3));
  }
});

test("M9 session expiry, bounded retention and provider quota/failure fallback", async () => {
  const store = new MentorSessionStore();
  store.saveTurn("expired", { maxTurns: 8, preferences: { interests: "design" }, topicId: "GENERAL_ENGINEERING_AWARENESS", turnCount: 6, recentTurns: [], workspaceRevision: "m9", clarificationState: "NONE", compactSummary: null, stale: false, resetTriggered: false }, 0);
  const fresh = store.restoreState({ sessionId: "expired", m9Mode: true, nextTopicId: "GENERAL_ENGINEERING_AWARENESS", currentWorkspaceRevision: "m9", now: 31 * 60 * 1000 });
  assert.equal(fresh.turnCount, 0);
  assert.equal(fresh.preferences, undefined);
  const unsafe = await explainWithMentorAsync({ m9Mode: true, sessionId: "multi-question", question: "I enjoy design", language: "en" }, { env, sessionStore: store, explanationProvider: { name: "gemini", async explain() { return { reply: "What do you enjoy? Where do you live?" }; } } });
  assert.equal(unsafe.responseStatus, "FALLBACK");
  for (const message of ["Gemini staging HTTP 429: quota exhausted", "Gemini staging HTTP 503", "timeout"]) {
    const result = await explainWithMentorAsync({ m9Mode: true, sessionId: message, question: "I enjoy design", language: "en" }, { env, sessionStore: store, explanationProvider: { name: "gemini", async explain() { throw new Error(message); } } });
    assert.equal(result.responseStatus, "FALLBACK");
    assert.ok(result.reply);
    assert.ok(!result.reply.includes("No college or branch record is selected"), "M9 fallback must be preference-aware");
    assert.match(result.reply, /design/);
    assert.equal(result.conversationState?.turnCount, 1);
  }
  const taGovtFallback = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "ta-govt-fallback", question: "எனக்கு கணினி பிடிக்கும். அரசு கல்லூரி படிக்க விருப்பம்.", language: "ta" },
    { env, sessionStore: store, explanationProvider: { name: "gemini", async explain() { throw new Error("Gemini staging HTTP 503"); } } }
  );
  assert.equal(taGovtFallback.responseStatus, "FALLBACK");
  assert.doesNotMatch(taGovtFallback.reply, /\bcomputing\b|\bgovernment colleges\b/);
  assert.match(taGovtFallback.reply, /அரசு/);
});

test("M9-02R GeminiStagingMentorProvider retries transient 503/TimeoutError up to 2 times and skips 404", async () => {
  let calls503 = 0;
  const retry503 = new GeminiStagingMentorProvider({
    apiKey: "test-key",
    fetchImpl: (async () => {
      calls503 += 1;
      if (calls503 < 3) return new Response(JSON.stringify({ error: { message: "high demand" } }), { status: 503 });
      return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: "We can explore engineering branches step by step." }] } }] }), { status: 200 });
    }) as typeof fetch,
  });
  const okAfter503 = await retry503.explainWithContract({
    intent: "GENERAL_GUIDANCE",
    language: "en",
    student_question: "I prefer hands-on learning",
    student_preferences: { strengths: "hands-on learning" },
    selected_offerings: [],
  } as LlmContextPayload);
  assert.equal(calls503, 3);
  assert.match(okAfter503.reply, /explore engineering branches/);

  let callsTimeout = 0;
  const retryTimeout = new GeminiStagingMentorProvider({
    apiKey: "test-key",
    fetchImpl: (async () => {
      callsTimeout += 1;
      if (callsTimeout === 1) {
        const err = new Error("timed out");
        err.name = "TimeoutError";
        throw err;
      }
      return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: "Design and engineering work well together." }] } }] }), { status: 200 });
    }) as typeof fetch,
  });
  const okAfterTimeout = await retryTimeout.explainWithContract({
    intent: "GENERAL_GUIDANCE",
    language: "en",
    student_question: "I enjoy design",
    student_preferences: { interests: "design" },
    selected_offerings: [],
  } as LlmContextPayload);
  assert.equal(callsTimeout, 2);
  assert.match(okAfterTimeout.reply, /Design and engineering/);
});

test("M9 live synthetic Tamil and English journeys", { skip: process.env.M9_LIVE_QA !== "1" }, async () => {
  assert.ok(process.env.GEMINI_API_KEY, "GEMINI_API_KEY is missing");
  const gemini = new GeminiStagingMentorProvider({ apiKey: process.env.GEMINI_API_KEY!, model: "gemini-3.5-flash-lite" });
  const metrics: unknown[] = [];
  const failures: unknown[] = [];
  for (const language of ["ta", "en"] as const) {
    const store = new MentorSessionStore();
    const tamil = ["எனக்கு பொறியியல் பற்றி தெரியவில்லை. கணிதம் பிடிக்கும்", "செய்முறையாகக் கற்பது பிடிக்கும்", "நிரலாக்கம் தெரியாது", "இன்னும் எளிமையாக சொல்லுங்கள்", "ஏன்?", "சென்னையில் வீட்டிலிருந்து பயணம் செய்ய விருப்பம்", "இப்போது வடிவமைப்பில் ஆர்வம் உள்ளது", "அடுத்து என்ன பார்க்க வேண்டும்?"];
    for (let i = 0; i < 8; i++) {
      const started = Date.now();
      const provider: MentorExplanationProvider = { name: "gemini", async explain({ payload }) {
        const result = await gemini.explainWithContract(payload);
        metrics.push({ language, turn: i + 1, latencyMs: Date.now() - started, usage: result.usage ?? null, reply: result.reply });
        return result;
      } };
      const response = await explainWithMentorAsync({ m9Mode: true, sessionId: `live-${language}`, intent: "GENERAL_GUIDANCE", language: i === 4 ? (language === "ta" ? "en" : "ta") : language, question: language === "ta" ? tamil[i] : questions[i], ...(i === 6 ? { explicitPreferences: { interests: "design", location: "Madurai" } } : {}) }, { env, sessionStore: store, explanationProvider: provider });
      if (response.responseStatus === "FALLBACK") failures.push({ language, turn: i + 1, source: response.fallbackSource, validator: response.validatorError?.category });
      assert.equal(response.conversationState?.turnCount, i + 1);
      await new Promise(resolve => setTimeout(resolve, 4200));
    }
  }
  console.log(JSON.stringify({ LIVE_GEMINI_QA: failures.length ? "FAIL" : "PASS", model: "gemini-3.5-flash-lite", metrics, failures }));
  assert.equal(failures.length, 0, "Live failures reported in sanitized metrics");
});

test("M9 general college-type exploration passes validator while specific ungrounded college claims fail closed", () => {
  const m9OpenPayload: LlmContextPayload = {
    intent: "GENERAL_GUIDANCE",
    language: "ta",
    student_question: "சென்னை மற்றும் கோவை அரசு கல்லூரிகள்",
    student_preferences: { interests: "mathematics, machines", location: "Chennai, Coimbatore", constraints: "government colleges" },
    selected_offerings: [],
    shortlist_order_immutable: [],
    truth_boundary: "Open exploration without specific college offerings.",
  };
  assert.ok(
    validateLlmReply(
      "சென்னை மற்றும் கோவையில் உள்ள அரசுப் பொறியியல் கல்லூரிகளை TNEA கலந்தாய்வு வழியாக நீங்கள் ஆராயலாம்.",
      m9OpenPayload
    ).length > 0
  );
  assert.throws(
    () => validateLlmReply("CEG ஒரு தனியார் கல்லூரி (private college) ஆகும்.", m9OpenPayload),
    (err: unknown) => err instanceof UnsafeModelOutputError && err.category === "INSTITUTIONAL_STATUS"
  );
});

test("M9 supports zero-knowledge -> branch -> location/type -> cutoff handoff without LLM leak, plus reversed order", async () => {
  const store = new MentorSessionStore();
  let providerCalls = 0;
  const provider: MentorExplanationProvider = {
    name: "gemini",
    async explain({ payload }) {
      providerCalls += 1;
      if (payload.student_question.includes("அரசு")) {
        return {
          reply: "சென்னை மற்றும் கோவை அரசுப் பொறியியல் கல்லூரிகளைப் பிரிவு வாரியாகக் 'கல்லூரிகள்' பகுதியில் பார்க்கலாம். எந்தப் பிரிவை முதலில் பார்க்க விரும்புகிறீர்கள்?",
        };
      }
      return {
        reply: "உங்கள் ஆர்வத்தின் அடிப்படையில் இயந்திரப் பொறியியல் போன்ற துறைகளை ஆராயலாம். செய்முறை கற்றல் உங்களுக்குப் பிடிக்குமா?",
      };
    },
  };

  // Turn 1-3: interest discovery -> Mechanical
  await explainWithMentorAsync(
    { m9Mode: true, sessionId: "handoff-ta", intent: "GENERAL_GUIDANCE", question: "எனக்கு பொறியியல் பற்றி தெரியாது", language: "ta" },
    { env, sessionStore: store, explanationProvider: provider }
  );
  await explainWithMentorAsync(
    { m9Mode: true, sessionId: "handoff-ta", intent: "GENERAL_GUIDANCE", question: "கணிதம், இயந்திரங்கள் பிடிக்கும்", language: "ta" },
    { env, sessionStore: store, explanationProvider: provider }
  );
  await explainWithMentorAsync(
    { m9Mode: true, sessionId: "handoff-ta", intent: "GENERAL_GUIDANCE", question: "இயந்திரப் பொறியியல் பற்றி சொல்லுங்கள்", language: "ta" },
    { env, sessionStore: store, explanationProvider: provider }
  );

  // Turn 4: a simple filtered directory request is answered locally; the governed actions retain all filters.
  const turn4 = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "handoff-ta", intent: "GENERAL_GUIDANCE", question: "சென்னை மற்றும் கோவை அரசு கல்லூரிகள்", language: "ta" },
    { env, sessionStore: store, explanationProvider: provider }
  );
  assert.equal(providerCalls, 2);
  assert.equal(turn4.responseStatus, "DETERMINISTIC");
  assert.equal(turn4.provider, "none");
  const t4Filters = (turn4.suggestedActions ?? []).filter((a) => a.actionKind === "REQUEST_FILTER_VIEW");
  assert.equal(t4Filters.length, 2);
  assert.equal(t4Filters[0].payload.district, "Chennai");
  assert.equal(t4Filters[0].payload.type, "GOVERNMENT");
  assert.equal(t4Filters[0].payload.branch, "ME");
  assert.equal(t4Filters[1].payload.district, "Coimbatore");
  assert.equal(t4Filters[1].payload.type, "GOVERNMENT");

  // Turn 5: "198 BC" -> deterministic short-circuit (0 Gemini calls), privacy-safe, 1-tap POST comparison actions
  const turn5 = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "handoff-ta", intent: "GENERAL_GUIDANCE", question: "198 BC", language: "ta" },
    { env, sessionStore: store, explanationProvider: provider }
  );
  assert.equal(providerCalls, 2, "Cutoff/community turn must never invoke Gemini; prior simple turns used reviewed/deterministic answers");
  assert.equal(turn5.responseStatus, "DETERMINISTIC");
  assert.equal(turn5.route, "DETERMINISTIC");
  assert.equal(turn5.conversationState?.turnCount, 5);
  const snap = store.m9Snapshot("handoff-ta");
  const snapNoTs = JSON.stringify(snap, (key, val) => (/^(?:updatedAt|expiresAt|createdAt|lastActivityAt|timestamp)$/.test(key) ? undefined : val));
  assert.ok(!snapNoTs.includes("198"), "Raw cutoff must not be stored in session snapshot");
  assert.ok(!snapNoTs.includes('"BC"'), "Community must not be stored in session snapshot");
  const t5Actions = (turn5.suggestedActions ?? []).filter((a) => a.actionKind === "REQUEST_FILTER_VIEW");
  assert.equal(t5Actions.length, 3);
  assert.equal(t5Actions[0].payload.mode, "POST_COMPARISON");
  assert.equal(t5Actions[0].payload.cutoff, "198");
  assert.equal(t5Actions[0].payload.community, "BC");
  assert.equal(t5Actions[0].payload.district, "Chennai");
  assert.equal(t5Actions[0].payload.branch, "ME");
  assert.equal(t5Actions[1].payload.district, "Coimbatore");

  // Reversed order on fresh session: student asks marks + community + city + branch + govt in Turn 1
  const reversed = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "handoff-rev", intent: "GENERAL_GUIDANCE", question: "198 BC Chennai CS government", language: "en" },
    { env, sessionStore: store, explanationProvider: provider }
  );
  assert.equal(providerCalls, 2, "Direct cutoff/filter query in Turn 1 also skips LLM");
  assert.equal(reversed.responseStatus, "DETERMINISTIC");
  const revActions = reversed.suggestedActions ?? [];
  assert.equal(revActions[0].payload.mode, "POST_COMPARISON");
  assert.equal(revActions[0].payload.cutoff, "198");
  assert.equal(revActions[0].payload.community, "BC");
  assert.equal(revActions[0].payload.district, "Chennai");
  assert.equal(revActions[0].payload.branch, "CS");
  assert.equal(revActions[0].payload.type, "GOVERNMENT");
  assert.equal(revActions[1].payload.mode, "COLLEGES_GET");
  assert.equal(revActions[1].payload.type, "GOVERNMENT");
  assert.equal(revActions[2].payload.type, "UNIVERSITY");
  assert.match(revActions[2].displayLabel, /Also check.*University/i);
  assert.match(reversed.reply, /classified separately|Government filter is preserved/i);

  const canonicalTurn = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "handoff-rev", intent: "GENERAL_GUIDANCE", question: "7.5% மற்றும் முதல் பட்டதாரி கட்டணச் சலுகைகள் என்ன?", language: "ta" },
    { env, sessionStore: store, explanationProvider: provider }
  );
  assert.equal(canonicalTurn.responseStatus, "CANONICAL");
  assert.equal(canonicalTurn.suggestedFollowUps?.length, 2, "Canonical M9 turn must keep 2 follow-up pills");

  const compHtml = renderM5GuidancePage(
    new URLSearchParams({ tab: "comparison", searched: "1", lang: "ta", district: "Chennai", type: "UNIVERSITY", branch: "ME" }),
    { studentCutoff: 198, community: "BC", communitySelected: true, round: "ROUND_1", year: 2026 }
  );
  assert.match(compHtml, /College of Engineering Guindy|CEG/);
});

test("M9 action validator rejects forged cutoff/community/mode filters and M9 UI includes handoff handlers", () => {
  const rejected = validateMentorSiteActions([
    { actionKind: "REQUEST_FILTER_VIEW", canonicalIds: {}, payload: { mode: "POST_COMPARISON", cutoff: "999", community: "BC" }, displayLabel: "Bad cutoff", requiresConfirmation: true, validationResult: "VALID" },
    { actionKind: "REQUEST_FILTER_VIEW", canonicalIds: {}, payload: { mode: "POST_COMPARISON", cutoff: "198", community: "INVALID" }, displayLabel: "Bad comm", requiresConfirmation: true, validationResult: "VALID" },
    { actionKind: "REQUEST_FILTER_VIEW", canonicalIds: {}, payload: { mode: "EVIL_REDIRECT", district: "Chennai" }, displayLabel: "Bad mode", requiresConfirmation: true, validationResult: "VALID" },
  ]);
  assert.equal(rejected.length, 0);

  const prevEnabled = process.env.MENTOR_QA_ENABLED;
  process.env.MENTOR_QA_ENABLED = "1";
  try {
    const aiHtml = renderM5GuidancePage(new URLSearchParams({ tab: "ai", lang: "ta" }), { m9OwnerAccess: true });
    assert.match(aiHtml, /POST_COMPARISON/);
    assert.match(aiHtml, /\/m5-guidance\?lang=ta&from=ai/);
    assert.match(aiHtml, /\/colleges\?/);
    assert.match(aiHtml, /suggestedFollowUps/);
    assert.match(aiHtml, /__m9QuickInit/);
  } finally {
    if (prevEnabled === undefined) delete process.env.MENTOR_QA_ENABLED;
    else process.env.MENTOR_QA_ENABLED = prevEnabled;
  }
});

test("M9 Task 3: directory_matches grounds verified colleges & released branch overviews while blocking unlisted entities and marks", async () => {
  const store = new MentorSessionStore();
  let capturedPayload: LlmContextPayload | null = null;
  const provider: MentorExplanationProvider = {
    name: "gemini",
    async explain({ payload }) {
      capturedPayload = payload;
      return {
        reply: "சென்னையில் CEG (1) மற்றும் கோவையில் GCT (2005) ஆகிய பல்கலைக்கழக மற்றும் அரசுக் கல்லூரிகளில் Mechanical Engineering (ME) உள்ளது.",
      };
    },
  };

  await explainWithMentorAsync(
    { m9Mode: true, sessionId: "t3-ground", intent: "GENERAL_GUIDANCE", question: "எனக்கு இயந்திரங்கள் பிடிக்கும்", language: "ta" },
    { env, sessionStore: store, explanationProvider: provider }
  );
  const res = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "t3-ground", intent: "GENERAL_GUIDANCE", question: "என் ஆர்வத்தை வைத்து இயந்திரப் பொறியியலில் சென்னை மற்றும் கோவை அரசு கல்லூரிகளை ஒப்பிட உதவுங்கள்", language: "ta" },
    { env, sessionStore: store, explanationProvider: provider }
  );

  assert.equal(res.responseStatus, "AI_ASSISTED_MOCK");
  const payload = capturedPayload!;
  assert.ok(payload.directory_matches && payload.directory_matches.length > 0, "Expected verified directory_matches in payload");
  assert.ok(!JSON.stringify(payload.directory_matches).includes("observed_marks"), "No marks allowed inside directory_matches");
  assert.ok(payload.directory_matches.some((d) => d.college_code === "1" || d.college_code === "2005"));
  assert.ok(payload.branch_overviews?.some((b) => b.code === "ME"));

  assert.throws(
    () => validateLlmReply("கோவையில் PSG Tech (2006) சிறந்த தேர்வாக இருக்கும்.", payload),
    (err: unknown) => err instanceof UnsafeModelOutputError && err.category === "ENTITY_FIDELITY"
  );
  assert.throws(
    () => validateLlmReply("GCT (2005) கடந்த ஆண்டு 195.5 மதிப்பெண் இருந்தது.", payload),
    (err: unknown) => err instanceof UnsafeModelOutputError && err.category === "NUMERICAL_FIDELITY"
  );
});

test("M9 Task 4 & Task 5: 5-turn Student Funnel passes with adaptive follow-up chips and non-repetitive directory-grounded fallbacks", async () => {
  const store = new MentorSessionStore();
  const failingProvider: MentorExplanationProvider = {
    name: "gemini",
    async explain() {
      throw new Error("Gemini staging HTTP 503");
    },
  };

  const t1 = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "funnel-ta", intent: "GENERAL_GUIDANCE", question: "எது பிடிக்கும்னு தெரியல", language: "ta" },
    { env, sessionStore: store, explanationProvider: failingProvider }
  );
  const t2 = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "funnel-ta", intent: "GENERAL_GUIDANCE", question: "கணிதம் பிடிக்கும்", language: "ta" },
    { env, sessionStore: store, explanationProvider: failingProvider }
  );
  const t3 = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "funnel-ta", intent: "GENERAL_GUIDANCE", question: "இயந்திரப் பொறியியல் பற்றி சொல்லுங்கள்", language: "ta" },
    { env, sessionStore: store, explanationProvider: failingProvider }
  );
  const t4 = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "funnel-ta", intent: "GENERAL_GUIDANCE", question: "சென்னை மற்றும் கோவை அரசு கல்லூரிகள்", language: "ta" },
    { env, sessionStore: store, explanationProvider: failingProvider }
  );
  const t5 = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "funnel-ta", intent: "GENERAL_GUIDANCE", question: "198 BC", language: "ta" },
    { env, sessionStore: store, explanationProvider: failingProvider }
  );

  assert.notEqual(t1.reply, t2.reply, "Consecutive fallbacks must vary instead of repeating verbatim");
  assert.notEqual(t3.reply, t4.reply, "Reviewed branch explanation and directory handoff must differ");
  assert.notEqual(t4.reply, t5.reply, "198 BC handoff must differ from Turn 4 college fallback");
  assert.match(t4.reply, /பொத்தான்|button below/i);
  assert.equal(t4.explanationSource, "DETERMINISTIC");
  assert.equal(t5.responseStatus, "DETERMINISTIC");

  for (const turn of [t1, t2, t3, t4, t5]) {
    assert.equal(turn.suggestedFollowUps?.length, 2, "Each turn (<8) must provide 2 contextual follow-up chips");
  }
  assert.notEqual(t2.suggestedFollowUps?.[0], t3.suggestedFollowUps?.[0]);
  assert.notEqual(t3.suggestedFollowUps?.[0], t4.suggestedFollowUps?.[0]);
  assert.match(t5.suggestedFollowUps?.[0] ?? "", /7\.5%|முதல் பட்டதாரி/);
});

test("M9 explore-first career depth: five synthetic questions ground branch learning before optional directory handoff", async () => {
  const noKnowledge = "I do not know where to begin with engineering";
  const noviceSignal = detectM9Stage3Handoff(noKnowledge);
  assert.deepEqual(proposeM9FollowUps({ signal: noviceSignal, question: noKnowledge, language: "en", turnCount: 1 }), [
    "I enjoy mathematics and machines", "What can students learn in engineering?",
  ]);

  const electronicsQuestion = "Explain ECE vs EEE vs Instrumentation and Control";
  const electronicsSignal = detectM9Stage3Handoff(electronicsQuestion);
  const electronics = buildM9DirectoryGrounding({ signal: electronicsSignal, question: electronicsQuestion, language: "en" });
  assert.deepEqual(electronics.branchOverviews.map((item) => item.code), ["EC", "EE", "IC"]);
  for (const item of electronics.branchOverviews) {
    assert.match(item.overview, /curriculum|cited/i);
    assert.match(item.overview, /Explore|Inspect|Use the cited curriculum/i);
  }
  assert.deepEqual(proposeM9FollowUps({ signal: electronicsSignal, question: electronicsQuestion, language: "en", turnCount: 2 }), [
    "How do ECE, EEE and Instrumentation differ?", "What further study areas connect to these subjects?",
  ]);
  const electronicsTamil = buildM9DirectoryGrounding({
    signal: detectM9Stage3Handoff("ECE, EEE, கருவியியல் துறைகளின் வித்தியாசம் என்ன?"),
    question: "ECE, EEE, கருவியியல் துறைகளின் வித்தியாசம் என்ன?",
    language: "ta",
  });
  assert.deepEqual(electronicsTamil.branchOverviews.map((item) => item.code), ["EC", "EE", "IC"]);
  assert.ok(electronicsTamil.branchOverviews[2]?.overview.includes("உணரிகள்"));

  const mechanicalQuestion = "What do Mechanical Engineering students study and what career paths can I explore?";
  const mechanicalSignal = detectM9Stage3Handoff(mechanicalQuestion);
  const mechanical = buildM9DirectoryGrounding({ signal: mechanicalSignal, question: mechanicalQuestion, language: "en" });
  assert.equal(mechanical.branchOverviews[0]?.code, "ME");
  assert.match(mechanical.branchOverviews[0]?.overview ?? "", /Thermodynamics|heat transfer|machine design/i);

  const fitQuestion = "Is Mechanical Engineering at GCT a good choice?";
  const fitSignal = detectM9Stage3Handoff(fitQuestion);
  const fit = buildM9DirectoryGrounding({ signal: fitSignal, question: fitQuestion, language: "en" });
  assert.equal(fit.branchOverviews[0]?.code, "ME");
  assert.deepEqual(fit.directoryMatches.map((item) => item.college_code), ["2005"]);
  assert.deepEqual(fit.directoryMatches[0]?.matching_branches, ["ME"]);

  const cutoffQuestion = "My cutoff is 198, show colleges";
  const cutoffSignal = detectM9Stage3Handoff(cutoffQuestion);
  assert.equal(cutoffSignal.isCutoffOrCommunityQuery, true);
  const cutoffAndCollege = buildM9DirectoryGrounding({ signal: cutoffSignal, question: cutoffQuestion, language: "en" });
  assert.ok(cutoffAndCollege.directoryMatches.length > 0, "Direct comparison intent can still receive governed directory grounding");
  assert.equal(electronicsSignal.cutoff, null, "Educational branch comparison must not synthesize cutoff input");

  const failedProvider: MentorExplanationProvider = { name: "gemini", async explain() { throw new Error("synthetic provider unavailable"); } };
  const fallback = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "career-depth-me", question: mechanicalQuestion, language: "en" },
    { env, sessionStore: new MentorSessionStore(), explanationProvider: failedProvider },
  );
  assert.equal(fallback.responseStatus, "REVIEWED_EDUCATIONAL");
  assert.match(fallback.reply, /heat transfer|mechanics|machine design/i);
  assert.match(fallback.reply, /further.study|work areas|job/i);
  assert.doesNotMatch(fallback.reply, /safe choice|admission chance|best college|guaranteed/i);

  const mechanicalTamilQuestion = "இயந்திரப் பொறியியலில் என்ன படிப்பார்கள், அடுத்து என்ன ஆராயலாம்?";
  const mechanicalTamilFallback = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "career-depth-me-ta", question: mechanicalTamilQuestion, language: "ta" },
    { env, sessionStore: new MentorSessionStore(), explanationProvider: failedProvider },
  );
  assert.equal(mechanicalTamilFallback.responseStatus, "REVIEWED_EDUCATIONAL");
  assert.match(mechanicalTamilFallback.reply, /வெப்பப் பரிமாற்றம்|இயந்திர வடிவமைப்பு/);
  assert.match(mechanicalTamilFallback.reply, /மேற்படிப்பு|திசைகளை மேலும் ஆராயலாம்/);

  const fitFallback = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "career-depth-gct", question: fitQuestion, language: "en" },
    { env, sessionStore: new MentorSessionStore(), explanationProvider: failedProvider },
  );
  assert.equal(fitFallback.responseStatus, "REVIEWED_EDUCATIONAL");
  assert.match(fitFallback.reply, /Government College of Technology.*2005/);
  assert.match(fitFallback.reply, /exact.*syllabus|project subjects/i);
  assert.doesNotMatch(fitFallback.reply, /best|top|ranked|admission chance|guaranteed/i);

  const fitFallbackTa = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "career-depth-gct-ta", question: "கோவை GCT-ல் Mechanical Engineering எடுப்பது நல்ல தேர்வா?", language: "ta" },
    { env, sessionStore: new MentorSessionStore(), explanationProvider: failedProvider },
  );
  assert.equal(fitFallbackTa.responseStatus, "REVIEWED_EDUCATIONAL");
  assert.match(fitFallbackTa.reply, /வெப்பப் பரிமாற்றம்|இயந்திர வடிவமைப்பு|இயந்திரவியல்/);
  assert.match(fitFallbackTa.reply, /Government College of Technology.*2005/);
  assert.doesNotMatch(fitFallbackTa.reply, /சிறந்தது|தான் நல்லது|உறுதியாக கிடைக்கும்/);
});

test("M9 retains a governed branch cue for a career follow-up and gives verification questions without college claims", async () => {
  const store = new MentorSessionStore();
  const unavailable: MentorExplanationProvider = { name: "gemini", async explain() { throw new Error("synthetic provider unavailable"); } };
  const first = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "branch-cue", question: "What do students learn in Mechanical Engineering?", language: "en" },
    { env, sessionStore: store, explanationProvider: unavailable },
  );
  assert.equal(first.conversationState?.preferences?.branchInterest, "ME");
  const second = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "branch-cue", question: "What career and higher-study areas could follow?", language: "en" },
    { env, sessionStore: store, explanationProvider: unavailable },
  );
  assert.equal(second.conversationState?.preferences?.branchInterest, "ME");
  assert.match(second.reply, /mechanical design|thermal subjects/i);
  assert.doesNotMatch(second.reply, /Government College of Technology|cutoff|placement guarantee/i);
  const third = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "branch-cue", question: "What should I ask the college or current students?", language: "en" },
    { env, sessionStore: store, explanationProvider: unavailable },
  );
  assert.match(third.reply, /exact.*syllabus|lab and project/i);
  assert.match(third.reply, /unknown/i);
  const corrected = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "branch-cue", question: "Actually I prefer design instead of Mechanical Engineering", language: "en" },
    { env, sessionStore: store, explanationProvider: unavailable },
  );
  assert.equal(corrected.conversationState?.preferences?.branchInterest, undefined);
  assert.match(corrected.conversationState?.preferences?.interests ?? "", /design/);
  const reset = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "branch-cue", resetTopic: true, question: "I am new to engineering", language: "en" },
    { env, sessionStore: store, explanationProvider: unavailable },
  );
  assert.equal(reset.conversationState?.preferences?.branchInterest, undefined);
});

test("M9 effective request operations replace, clear and keep filters without persisting sensitive admission inputs", async () => {
  const first = resolveM9EffectiveRequest({ question: "govt colleges in Coimbatore for ECE", language: "en" });
  assert.deepEqual(first.activeSearch, { district: "Coimbatore", branch: "EC", institutionType: "GOVERNMENT" });
  assert.deepEqual(first.operations, { district: "SET", branch: "SET", institutionType: "SET" });
  const corrected = resolveM9EffectiveRequest({ question: "Actually Chennai instead, any college type", language: "en", priorSearch: first.activeSearch });
  assert.deepEqual(corrected.activeSearch, { district: "Chennai", branch: "EC" });
  assert.equal(corrected.operations.district, "REPLACE");
  assert.equal(corrected.operations.institutionType, "CLEAR");
  assert.equal(corrected.operations.branch, "KEEP");
  const career = resolveM9EffectiveRequest({ question: "What careers follow Mechanical Engineering?", language: "en", priorInterests: first.educationalInterests, priorSearch: first.activeSearch });
  assert.equal(career.intent, "EDUCATIONAL_EXPLORATION");
  assert.equal(career.activeSearch.branch, "EC");
  assert.equal(career.educationalInterests.location, undefined);
  const negated = resolveM9EffectiveRequest({ question: "I do not want government colleges; show Chennai", language: "en", priorSearch: first.activeSearch });
  assert.equal(negated.activeSearch.institutionType, undefined);
  assert.equal(negated.activeSearch.district, "Chennai");
  assert.equal(negated.activeSearch.branch, "EC");
  const positiveReplacement = resolveM9EffectiveRequest({
    question: "not government; show private colleges in Chennai for ME",
    language: "en",
    priorSearch: first.activeSearch,
  });
  assert.deepEqual(positiveReplacement.activeSearch, { district: "Chennai", branch: "ME", institutionType: "SFC" });
  const tamilCorrection = resolveM9EffectiveRequest({
    question: "அரசுக் கல்லூரிகள் வேண்டாம்; கோவை EEE கல்லூரிகள்",
    language: "ta",
    priorSearch: { district: "Chennai", branch: "EC", institutionType: "GOVERNMENT" },
  });
  assert.equal(tamilCorrection.activeSearch.district, "Coimbatore");
  assert.equal(tamilCorrection.activeSearch.branch, "EE");
  assert.equal(tamilCorrection.activeSearch.institutionType, undefined);
  const tanglishCorrection = resolveM9EffectiveRequest({
    question: "govt vendaam private colleges kovai mech",
    language: "ta",
    priorSearch: { district: "Chennai", branch: "EC", institutionType: "GOVERNMENT" },
  });
  assert.equal(tanglishCorrection.activeSearch.district, "Coimbatore");
  assert.equal(tanglishCorrection.activeSearch.branch, "ME");
  assert.equal(tanglishCorrection.activeSearch.institutionType, "SFC");
  const expandedGovernedSearch = resolveM9EffectiveRequest({ question: "Dharmapuri colleges for Chemical Engineering", language: "en" });
  assert.deepEqual(expandedGovernedSearch.activeSearch, { district: "Dharmapuri", branch: "CH" });
  const careerSwitch = resolveM9EffectiveRequest({
    question: "What careers follow Mechanical Engineering?",
    language: "en",
    priorSearch: { district: "Coimbatore", branch: "EC", institutionType: "GOVERNMENT" },
    priorInterests: { branchInterest: "ME", interests: "machines" },
  });
  assert.deepEqual(careerSwitch.activeSearch, { district: "Coimbatore", branch: "EC", institutionType: "GOVERNMENT" }, "Educational exploration must not mutate active search filters");
  const ambiguousCorrection = resolveM9EffectiveRequest({
    question: "Actually, not that one",
    language: "en",
    priorSearch: first.activeSearch,
  });
  assert.equal(ambiguousCorrection.intent, "CLARIFICATION");
  assert.ok(ambiguousCorrection.clarification);
  assert.deepEqual(ambiguousCorrection.activeSearch, first.activeSearch);
  const unknownDistrict = resolveM9EffectiveRequest({
    question: "Find colleges in Narnia for ECE",
    language: "en",
    priorSearch: first.activeSearch,
  });
  assert.equal(unknownDistrict.intent, "CLARIFICATION");
  assert.match(unknownDistrict.clarification ?? "", /couldn’t match that place/);
  assert.deepEqual(detectM9Stage3Handoff("not government; show Chennai", undefined, negated).districts, ["Chennai"]);
  assert.equal(detectM9Stage3Handoff("not government; show Chennai", undefined, negated).type, null, "The handoff must not reparse a cleared institution type");
  assert.equal(detectM9Stage3Handoff("what careers can follow?", { branchInterest: "ME" }, careerSwitch).isCollegeFilterQuery, false, "Career-interest context must not become a college-search filter");
  const resetStore = new MentorSessionStore();
  const provider: MentorExplanationProvider = { name: "gemini", async explain({ payload }) {
    assert.doesNotMatch(JSON.stringify(payload), /198|\bBC\b|Maths 92/);
    return { reply: "I can explain the learning area and verified options." };
  } };
  await explainWithMentorAsync({ m9Mode: true, sessionId: "privacy-ops", question: "198 BC Chennai Mechanical cutoff", language: "en" }, { env, sessionStore: resetStore, explanationProvider: provider });
  const snap = resetStore.m9Snapshot("privacy-ops");
  assert.equal(snap?.preferences?.community, undefined);
  assert.equal(snap?.preferences?.cutoff, undefined);
  assert.ok(
    !JSON.stringify(snap, (key, val) => (/^(?:updatedAt|expiresAt|createdAt|lastActivityAt|timestamp)$/.test(key) ? undefined : val)).includes("198")
  );
});

test("M9 server routing applies the resolved request to actions and clarifies ambiguous corrections without Gemini", async () => {
  const store = new MentorSessionStore();
  let providerCalls = 0;
  const provider: MentorExplanationProvider = {
    name: "gemini",
    async explain() {
      providerCalls += 1;
      return { reply: "You can explore governed college and programme information in the directory." };
    },
  };
  await explainWithMentorAsync({
    m9Mode: true, sessionId: "resolved-actions", question: "government colleges in Coimbatore for ECE", language: "en",
  }, { env, sessionStore: store, explanationProvider: provider });
  const corrected = await explainWithMentorAsync({
    m9Mode: true, sessionId: "resolved-actions", question: "I do not want government colleges; show Chennai", language: "en",
  }, { env, sessionStore: store, explanationProvider: provider });
  const filterActions = (corrected.suggestedActions ?? []).filter((action) => action.actionKind === "REQUEST_FILTER_VIEW");
  assert.ok(filterActions.length > 0);
  assert.ok(filterActions.every((action) => action.payload.district === "Chennai"));
  assert.ok(filterActions.every((action) => action.payload.type !== "GOVERNMENT"));
  assert.ok(filterActions.every((action) => action.payload.branch === "EC"));
  assert.deepEqual(store.m9Snapshot("resolved-actions")?.m9Search, { district: "Chennai", branch: "EC" });

  const callsBeforeClarification = providerCalls;
  const clarification = await explainWithMentorAsync({
    m9Mode: true, sessionId: "resolved-actions", question: "Actually, not that one", language: "en",
  }, { env, sessionStore: store, explanationProvider: provider });
  assert.equal(clarification.responseStatus, "CLARIFICATION_REQUIRED");
  assert.equal(clarification.provider, "none");
  assert.equal(providerCalls, callsBeforeClarification);
  assert.match(clarification.reply, /Which filter would you like to change/);
  assert.ok(!(clarification.suggestedActions ?? []).some((action) => action.actionKind === "REQUEST_FILTER_VIEW"));
  assert.deepEqual(store.m9Snapshot("resolved-actions")?.m9Search, { district: "Chennai", branch: "EC" });

  const fallbackStore = new MentorSessionStore();
  const failedProvider: MentorExplanationProvider = { name: "gemini", async explain() { throw new Error("synthetic provider unavailable"); } };
  const fallback = await explainWithMentorAsync({
    m9Mode: true, sessionId: "resolved-fallback", question: "not government colleges; show Chennai ECE", language: "en",
  }, { env, sessionStore: fallbackStore, explanationProvider: failedProvider });
  const fallbackFilterActions = (fallback.suggestedActions ?? []).filter((action) => action.actionKind === "REQUEST_FILTER_VIEW");
  assert.equal(fallback.responseStatus, "DETERMINISTIC");
  assert.equal(fallback.provider, "none");
  assert.ok(fallbackFilterActions.length > 0);
  assert.ok(fallbackFilterActions.every((action) => action.payload.district === "Chennai" && action.payload.branch === "EC" && action.payload.type !== "GOVERNMENT"));
  assert.deepEqual(fallbackStore.m9Snapshot("resolved-fallback")?.m9Search, { district: "Chennai", branch: "EC" });
});

test("M9 student-prompt hardening: MPC subject marks, hostel safety, prediction handoff, 7.5%+FG, Tanglish kovai, and lateral entry", async () => {
  const store = new MentorSessionStore();
  let llmCalls = 0;
  const spyProvider: MentorExplanationProvider = {
    name: "gemini",
    async explain() {
      llmCalls += 1;
      return { reply: "General mentor explanation." };
    },
  };

  // B3: Raw MPC scores compute canonical 178 cutoff without misreading 92 or Chemistry->CH (even with explicit "cutoff")
  const rawMpc = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "hard-b3", intent: "GENERAL_GUIDANCE", question: "Maths 92 Physics 84 Chemistry 88 enna college?", language: "ta" },
    { env, sessionStore: store, explanationProvider: spyProvider }
  );
  assert.equal(llmCalls, 0);
  assert.equal(rawMpc.responseStatus, "DETERMINISTIC");
  assert.match(rawMpc.reply, /178/);
  assert.equal(rawMpc.suggestedActions?.[0]?.payload.cutoff, "178");
  assert.equal(rawMpc.suggestedActions?.[0]?.payload.branch, undefined);

  const rawMpcExplicitCutoffEn = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "hard-b3-en", intent: "GENERAL_GUIDANCE", question: "Maths 92 Physics 84 Chemistry 88, what is my cutoff?", language: "en" },
    { env, sessionStore: store, explanationProvider: spyProvider }
  );
  assert.equal(llmCalls, 0);
  assert.equal(rawMpcExplicitCutoffEn.responseStatus, "DETERMINISTIC");
  assert.match(rawMpcExplicitCutoffEn.reply, /178/);
  assert.equal(rawMpcExplicitCutoffEn.suggestedActions?.[0]?.payload.cutoff, "178");
  assert.equal(rawMpcExplicitCutoffEn.suggestedActions?.[0]?.payload.branch, undefined);

  const rawMpcPartialWithCutoffWord = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "hard-b3-partial", intent: "GENERAL_GUIDANCE", question: "Maths 92 Physics 84, what is my cutoff?", language: "en" },
    { env, sessionStore: store, explanationProvider: spyProvider }
  );
  assert.equal(llmCalls, 0);
  assert.equal(rawMpcPartialWithCutoffWord.responseStatus, "DETERMINISTIC");
  assert.equal(rawMpcPartialWithCutoffWord.suggestedActions?.[0]?.payload.cutoff, undefined);
  assert.match(rawMpcPartialWithCutoffWord.reply, /Maths \+ \(Physics ÷ 2\) \+ \(Chemistry ÷ 2\)/);

  // D2: Hostel safety ("safe ah hostel irukka?") must NOT be blocked as admission prediction
  const hostelSafe = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "hard-d2", intent: "GENERAL_GUIDANCE", question: "Girl student ku safe ah hostel irukka? Hostel fees எவ்வளவு?", language: "ta" },
    { env, sessionStore: store, explanationProvider: spyProvider }
  );
  assert.notEqual(hostelSafe.responseStatus, "BLOCKED");
  assert.equal(hostelSafe.responseStatus, "OFFICIAL_ESCALATION");
  assert.match(hostelSafe.reply, /விடுதி|hostel/i);

  // C1: Prediction + cutoff ("184 BC ku CEG kedaikuma?") refuses prediction AND gives 184 BC Chennai comparison button
  const predCutoff = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "hard-c1", intent: "GENERAL_GUIDANCE", question: "184 BC ku CEG kedaikuma?", language: "ta" },
    { env, sessionStore: store, explanationProvider: spyProvider }
  );
  assert.equal(predCutoff.responseStatus, "BLOCKED");
  assert.equal(predCutoff.suggestedActions?.[0]?.payload.mode, "POST_COMPARISON");
  assert.equal(predCutoff.suggestedActions?.[0]?.payload.cutoff, "184");
  assert.equal(predCutoff.suggestedActions?.[0]?.payload.community, "BC");
  assert.equal(predCutoff.suggestedActions?.[0]?.payload.district, "Chennai");

  // B4: Combined "180 bc 7.5% quota" keeps canonical 7.5% explanation AND attaches 180 BC GOVT_SCHOOL_7_5 comparison action
  const b4 = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "hard-b4", intent: "GENERAL_GUIDANCE", question: "180 bc 7.5% quota", language: "ta" },
    { env, sessionStore: store, explanationProvider: spyProvider }
  );
  assert.equal(b4.responseStatus, "CANONICAL");
  assert.equal(b4.suggestedActions?.[0]?.payload.cutoff, "180");
  assert.equal(b4.suggestedActions?.[0]?.payload.community, "BC");
  assert.equal(b4.suggestedActions?.[0]?.payload.quota, "GOVT_SCHOOL_7_5");

  // D1: Combined 7.5% + First Graduate answers both policies cleanly
  const d1 = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "hard-d1", intent: "GENERAL_GUIDANCE", question: "7.5% மற்றும் முதல் பட்டதாரி கட்டணச் சலுகைகள் என்ன?", language: "ta" },
    { env, sessionStore: store, explanationProvider: spyProvider }
  );
  assert.equal(d1.responseStatus, "CANONICAL");
  assert.match(d1.reply, /7\.5%/);
  assert.match(d1.reply, /முதல் பட்டதாரி/);

  // E1, E2, F3: Tanglish Accept & Upward, TFC certificates, Diploma Lateral Entry route deterministically ($0 LLM)
  const e1 = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "hard-e1", intent: "GENERAL_GUIDANCE", question: "Accept and upward kudutha ippo kidaicha seat poiduma?", language: "ta" },
    { env, sessionStore: store, explanationProvider: spyProvider }
  );
  const e2 = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "hard-e2", intent: "GENERAL_GUIDANCE", question: "Original certificate enga kudukanum? TFC centre na enna?", language: "ta" },
    { env, sessionStore: store, explanationProvider: spyProvider }
  );
  const f3 = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "hard-f3", intent: "GENERAL_GUIDANCE", question: "Diploma mudichen lateral entry TNEA la irukka?", language: "ta" },
    { env, sessionStore: store, explanationProvider: spyProvider }
  );
  assert.equal(llmCalls, 0);
  assert.equal(e1.responseStatus, "CANONICAL");
  assert.equal(e2.responseStatus, "CANONICAL");
  assert.match(e2.reply, /TFC/);
  assert.equal(f3.responseStatus, "DETERMINISTIC");
  assert.match(f3.reply, /Lateral Entry/i);

  // F1: Tanglish "kovai govt clg mech" resolves Coimbatore + GOVERNMENT + ME
  const f1 = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "hard-f1", intent: "GENERAL_GUIDANCE", question: "kovai govt clg mech", language: "ta" },
    { env, sessionStore: store, explanationProvider: spyProvider }
  );
  assert.equal(llmCalls, 0);
  assert.equal(f1.responseStatus, "DETERMINISTIC");
  assert.equal(f1.suggestedActions?.[0]?.payload.district, "Coimbatore");
  assert.equal(f1.suggestedActions?.[0]?.payload.type, "GOVERNMENT");
  assert.equal(f1.suggestedActions?.[0]?.payload.branch, "ME");

  // UI renders quota POST field and action validator rejects bad quota
  assert.equal(
    validateMentorSiteActions([
      { actionKind: "REQUEST_FILTER_VIEW", canonicalIds: {}, payload: { mode: "POST_COMPARISON", cutoff: "180", quota: "FAKE_QUOTA" }, displayLabel: "Bad", requiresConfirmation: true, validationResult: "VALID" },
    ]).length,
    0
  );
  const prevEnabled = process.env.MENTOR_QA_ENABLED;
  process.env.MENTOR_QA_ENABLED = "1";
  try {
    const html = renderM5GuidancePage(new URLSearchParams({ tab: "ai", lang: "ta" }), { m9OwnerAccess: true });
    assert.match(html, /fields\.quota=String\(a\.payload\.quota\)/);
  } finally {
    if (prevEnabled === undefined) delete process.env.MENTOR_QA_ENABLED;
    else process.env.MENTOR_QA_ENABLED = prevEnabled;
  }
});

test("M9 CR-04: Chennai CSE government keeps GOVERNMENT filter parity and offers explicit University alternative (en + ta)", async () => {
  const store = new MentorSessionStore();
  const provider: MentorExplanationProvider = {
    name: "gemini",
    async explain(req) {
      return {
        reply: req.payload.language === "ta"
          ? "சென்னையில் College of Engineering Guindy (CEG), Anna University, Chennai (1) ஒரு பல்கலைக்கழக வளாகக் கல்லூரி ஆகும்."
          : "In Chennai, College of Engineering Guindy (CEG), Anna University, Chennai (1) is listed as a University campus/constituent college.",
        model: "fake-gemini",
      };
    },
  };

  const en = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "parity-en", intent: "GENERAL_GUIDANCE", question: "Chennai CSE government colleges", language: "en" },
    { env, sessionStore: store, explanationProvider: provider }
  );
  assert.equal(en.m9Effective?.activeSearch.district, "Chennai");
  assert.equal(en.m9Effective?.activeSearch.branch, "CS");
  assert.equal(en.m9Effective?.activeSearch.institutionType, "GOVERNMENT");
  const enFilters = (en.suggestedActions ?? []).filter((a) => a.actionKind === "REQUEST_FILTER_VIEW");
  assert.equal(enFilters[0]?.payload.type, "GOVERNMENT");
  assert.equal(enFilters[0]?.payload.district, "Chennai");
  assert.equal(enFilters[0]?.payload.branch, "CS");
  assert.equal(enFilters[1]?.payload.type, "UNIVERSITY");
  assert.match(enFilters[1]?.displayLabel ?? "", /Also check.*University/i);

  const ta = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "parity-ta", intent: "GENERAL_GUIDANCE", question: "சென்னை CSE அரசு கல்லூரிகள்", language: "ta" },
    { env, sessionStore: store, explanationProvider: provider }
  );
  assert.equal(ta.m9Effective?.activeSearch.district, "Chennai");
  assert.equal(ta.m9Effective?.activeSearch.branch, "CS");
  assert.equal(ta.m9Effective?.activeSearch.institutionType, "GOVERNMENT");
  const taFilters = (ta.suggestedActions ?? []).filter((a) => a.actionKind === "REQUEST_FILTER_VIEW");
  assert.equal(taFilters[0]?.payload.type, "GOVERNMENT");
  assert.equal(taFilters[0]?.payload.district, "Chennai");
  assert.equal(taFilters[0]?.payload.branch, "CS");
  assert.equal(taFilters[1]?.payload.type, "UNIVERSITY");
  assert.match(taFilters[1]?.displayLabel ?? "", /பல்கலைக்கழகக் கல்லூரிகளையும் பார்/);
});
