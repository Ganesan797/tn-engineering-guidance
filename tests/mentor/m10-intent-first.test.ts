import test from "node:test";
import assert from "node:assert/strict";
import { explainWithMentorAsync, MentorSessionStore } from "../../src/mentor/index.ts";
import { buildUntrustedConversationContext } from "../../src/mentor/continuity-context.ts";
import { resolveBoundedContext } from "../../src/mentor/context-resolver.ts";

const mockEnv = { MENTOR_QA_ENABLED: "1", MENTOR_QA_PROVIDER: "mock" };

function makeSpy() {
  let calls = 0;
  const payloads: Array<Record<string, unknown>> = [];
  const provider = {
    name: "gemini",
    async explain({ payload }: { payload: Record<string, unknown> }) {
      calls += 1;
      payloads.push(payload);
      return { reply: "Direct grounded explanation separating general guidance from verified directory facts." };
    },
  };
  return { provider, calls: () => calls, payloads };
}

test("Intent-first: conceptual and advisory questions bypass directory/unsupported-fact walls in EN, TA, and Tanglish", async () => {
  const cases = [
    ["en-affiliated", "What does Anna University mean when people say affiliated college?", "en"],
    ["en-placement-why", "Why do students worry so much about placement percentages when picking a branch?", "en"],
    ["ta-hostel-choice", "கல்லூரி விடுதியில் (hostel) தங்கிப் படிக்கலாமா, வீட்டிலிருந்தே போகலாமா? எதை யோசிக்கணும்?", "ta"],
    ["tanglish-parents-fees", "naan first gen student, college fees pathi parents kitta epdi pesanum?", "ta"],
  ] as const;

  for (const [id, question, language] of cases) {
    const spy = makeSpy();
    const res = await explainWithMentorAsync(
      { m9Mode: true, sessionId: `if-${id}`, question, language },
      { env: mockEnv, sessionStore: new MentorSessionStore(), explanationProvider: spy.provider }
    );
    assert.equal(res.m9Effective?.intent, "EDUCATIONAL_EXPLORATION", `${id} intent`);
    assert.equal(res.answerPolicy, "LLM_GROUNDED_EXPLANATION", `${id} policy`);
    assert.deepEqual(res.m9Effective?.activeSearch, {}, `${id} must not leak entities into activeSearch`);
    assert.equal(spy.calls(), 1, `${id} should invoke grounded explanation provider`);
  }
});

test("Intent-first: entity mentions inside educational questions do not leak into activeSearch", async () => {
  const spy = makeSpy();
  const hub = await explainWithMentorAsync(
    {
      m9Mode: true,
      sessionId: "if-hub",
      question: "I heard about Coimbatore having many colleges. What is the difference between studying in a city hub versus near home?",
      language: "en",
    },
    { env: mockEnv, sessionStore: new MentorSessionStore(), explanationProvider: spy.provider }
  );
  assert.equal(hub.m9Effective?.intent, "EDUCATIONAL_EXPLORATION");
  assert.deepEqual(hub.m9Effective?.activeSearch, {});
  assert.equal(hub.answerPolicy, "LLM_GROUNDED_EXPLANATION");

  const cousin = await explainWithMentorAsync(
    {
      m9Mode: true,
      sessionId: "if-cousin",
      question: "My cousin studied Mechanical at GCT and says it's great. What should I actually ask him before deciding?",
      language: "en",
    },
    { env: mockEnv, sessionStore: new MentorSessionStore(), explanationProvider: spy.provider }
  );
  assert.equal(cousin.m9Effective?.intent, "EDUCATIONAL_EXPLORATION");
  assert.deepEqual(cousin.m9Effective?.activeSearch, {});
  assert.equal(cousin.answerPolicy, "LLM_GROUNDED_EXPLANATION");
  assert.equal(spy.calls(), 2);
});

test("Intent-first: unknownLocation ignores lowercase words after 'in' and explicit filter clears work cleanly", async () => {
  const mixed = await explainWithMentorAsync(
    {
      m9Mode: true,
      sessionId: "if-in-machines",
      question: "With 182 BC cutoff, should I pick ECE or Mechanical based on my interest in machines?",
      language: "en",
    },
    { env: mockEnv, sessionStore: new MentorSessionStore() }
  );
  assert.notEqual(mixed.m9Effective?.intent, "CLARIFICATION", "'in machines' must not trigger unknown district");
  assert.doesNotMatch(mixed.reply, /couldn.t match that place/i);

  const store = new MentorSessionStore();
  const t1 = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "if-clear", question: "Show government colleges in Salem", language: "en" },
    { env: mockEnv, sessionStore: store }
  );
  assert.equal(t1.m9Effective?.activeSearch.district, "Salem");
  assert.equal(t1.m9Effective?.activeSearch.institutionType, "GOVERNMENT");

  const t2 = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "if-clear", question: "What about Trichy?", language: "en" },
    { env: mockEnv, sessionStore: store }
  );
  assert.equal(t2.m9Effective?.activeSearch.district, "Tiruchirappalli");
  assert.equal(t2.m9Effective?.activeSearch.institutionType, "GOVERNMENT");

  const t3 = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "if-clear", question: "Clear district and show all college types in ECE", language: "en" },
    { env: mockEnv, sessionStore: store }
  );
  assert.equal(t3.m9Effective?.intent, "DIRECTORY_SEARCH");
  assert.equal(t3.answerPolicy, "GOVERNED_DETERMINISTIC");
  assert.equal(t3.m9Effective?.activeSearch.district, undefined);
  assert.equal(t3.m9Effective?.activeSearch.institutionType, undefined);
  assert.equal(t3.m9Effective?.activeSearch.branch, "EC");
  assert.ok(t3.suggestedActions?.some((a) => a.actionKind === "REQUEST_FILTER_VIEW" && a.payload.branch === "EC"));
});

test("Intent-first: bare assent acknowledges active branch context and continuity tracks broader branch codes", async () => {
  const store = new MentorSessionStore();
  const spy = makeSpy();
  await explainWithMentorAsync(
    { m9Mode: true, sessionId: "if-assent", question: "Give me an overview of AI & DS.", language: "en" },
    { env: mockEnv, sessionStore: store, explanationProvider: spy.provider }
  );
  const yes = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "if-assent", question: "Yes", language: "en" },
    { env: mockEnv, sessionStore: store, explanationProvider: spy.provider }
  );
  assert.equal(yes.responseStatus, "CLARIFICATION_REQUIRED");
  assert.match(yes.reply, /AD/);

  const ctx = resolveBoundedContext({ language: "en", question: "What is Chemical Engineering?" });
  const continuity = buildUntrustedConversationContext(
    [{ role: "student", text: "புரியல, இன்னும் எளிமையா chemical vs instrumentation example சொல்லுங்க" }],
    ctx
  );
  assert.equal(continuity?.prior_cues[0]?.intent_cue, "SIMPLER_EXPLANATION");
  assert.ok(continuity?.prior_cues[0]?.mentioned_branch_codes?.includes("CH"));
  assert.ok(continuity?.prior_cues[0]?.mentioned_branch_codes?.includes("IC"));
});

test("Intent-first: specific reasoning questions route to grounded reasoning while specific college facts stay fail-closed", async () => {
  const spy = makeSpy();
  const mathQ = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "if-math", question: "If I pick CSE in Chennai, will I still need to learn mathematics?", language: "en" },
    { env: mockEnv, sessionStore: new MentorSessionStore(), explanationProvider: spy.provider }
  );
  assert.equal(mathQ.answerPolicy, "LLM_GROUNDED_EXPLANATION");
  assert.deepEqual(mathQ.m9Effective?.activeSearch, {});
  assert.equal(spy.calls(), 1);

  const gctFees = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "if-gct-fees", question: "What are the exact hostel fees and placement percentage at GCT?", language: "en" },
    { env: mockEnv, sessionStore: new MentorSessionStore(), explanationProvider: spy.provider }
  );
  assert.equal(gctFees.answerPolicy, "UNKNOWN_VERIFICATION_REQUIRED");
  assert.equal(spy.calls(), 1, "Specific college fee/placement figures must never invoke Gemini");
});
