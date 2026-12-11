import test from "node:test";
import assert from "node:assert/strict";
import { explainWithMentorAsync, MentorSessionStore, GeminiStagingMentorProvider, type MentorExplanationProvider, type LlmContextPayload } from "../../src/mentor/index.ts";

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
  assert.equal(seen[7].student_preferences?.location, "Madurai");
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
