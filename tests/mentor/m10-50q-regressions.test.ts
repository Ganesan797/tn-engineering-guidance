import test from "node:test";
import assert from "node:assert/strict";
import { explainWithMentorAsync, MentorSessionStore } from "../../src/mentor/index.ts";
import { validateLlmReply, UnsafeModelOutputError } from "../../src/mentor/output-validator.ts";

const mockEnv = { MENTOR_QA_ENABLED: "1", MENTOR_QA_PROVIDER: "mock" };

test("50Q Batch A: Q23/Q24 colloquial Tamil negation clears GOVERNMENT instead of setting or leaking it", async () => {
  const store = new MentorSessionStore();
  let providerCalls = 0;
  const spy = { name: "spy", async explain() { providerCalls += 1; return { reply: "Should not run" }; } };

  const q22 = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "q50-22", question: "BC 185 CSE Coimbatore — என்னென்ன colleges பார்க்கலாம்?", language: "ta" },
    { env: mockEnv, sessionStore: store, explanationProvider: spy }
  );
  assert.equal(q22.m9Effective?.activeSearch.institutionType, undefined);

  const q23 = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "q50-22", question: "நான் government college-ன்னு சொல்லவே இல்ல, எல்லா type colleges-ம் காட்டுங்க.", language: "ta" },
    { env: mockEnv, sessionStore: store, explanationProvider: spy }
  );
  assert.equal(providerCalls, 0);
  assert.equal(q23.m9Effective?.activeSearch.institutionType, undefined);
  assert.equal(q23.m9Effective?.activeSearch.district, "Coimbatore");

  const q24 = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "q50-22", question: "Chennai-ல உள்ள ஏதாவது நல்ல colleges சொல்லுங்க.", language: "ta" },
    { env: mockEnv, sessionStore: store, explanationProvider: spy }
  );
  assert.equal(providerCalls, 0);
  assert.equal(q24.m9Effective?.activeSearch.institutionType, undefined);
  assert.equal(q24.m9Effective?.activeSearch.district, "Chennai");
});

test("50Q Batch A: Q38 school history does not leak SFC filter; Q19/Q26/Q42 avoid unresolved-college wall; Q2 skips canonical branch diff", async () => {
  const store = new MentorSessionStore();

  const q38 = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "q50-38", question: "6-ஆம் வகுப்பு மட்டும் private school, 7–12 govt school — எனக்கு 7.5% கிடைக்குமா?", language: "ta" },
    { env: mockEnv, sessionStore: store }
  );
  assert.equal(q38.m9Effective?.activeSearch.institutionType, undefined);
  assert.match(q38.reply, /7\.5%/);

  const q19 = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "q50-19", question: "Government college, Govt-aided, University campus, Autonomous private — இதுல என்ன வித்தியாசம்?", language: "ta" },
    { env: mockEnv, sessionStore: store }
  );
  assert.equal(q19.route, "CANONICAL_REVIEWED");
  assert.doesNotMatch(q19.reply, /ஆளுகை செய்யப்பட்ட பதிவை இப்போது உறுதிப்படுத்த முடியவில்லை/);
  assert.match(q19.reply, /அரசு|Autonomous/);

  const q26 = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "q50-26", question: "Autonomous college vs Anna University affiliated college — syllabus மற்றும் exam-ல என்ன difference?", language: "ta" },
    { env: mockEnv, sessionStore: store }
  );
  assert.equal(q26.route, "CANONICAL_REVIEWED");
  assert.match(q26.reply, /தன்னாட்சி|Autonomous/);
  assert.match(q26.reply, /பாடத்திட்டம்|Syllabus/i);

  const q42 = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "q50-42", question: "என்னால hostel fee கட்ட முடியாது; daily bus-ல போய் வர மாதிரி college பார்க்கணும்.", language: "ta" },
    { env: mockEnv, sessionStore: store }
  );
  assert.equal(q42.route, "DETERMINISTIC");
  assert.doesNotMatch(q42.reply, /ஆளுகை செய்யப்பட்ட பதிவை இப்போது உறுதிப்படுத்த முடியவில்லை/);
  assert.match(q42.reply, /பேருந்து|மாவட்ட/);

  let aiCalled = 0;
  const q2 = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "q50-2", question: "எனக்கு coding சுத்தமா தெரியாது, CSE அல்லது IT எடுத்தா சமாளிக்க முடியுமா?", language: "ta" },
    {
      env: { ...mockEnv, MENTOR_QA_PROVIDER: "gemini", MENTOR_STAGING_AUTHORIZED: "1", M9_OWNER_ENABLED: "1", GEMINI_API_KEY: "test" },
      sessionStore: store,
      explanationProvider: { name: "spy", async explain() { aiCalled += 1; return { reply: "கண்டிப்பாக அப்படி இல்லை; கல்லூரியில் அடிப்படையிலிருந்து படிப்படியாகக் கற்கலாம். உங்கள் ஆர்வமான பாடம் எது?" }; } },
    }
  );
  assert.equal(aiCalled, 1);
  assert.notEqual(q2.route, "CANONICAL_REVIEWED");
});

test("50Q Batch B: Q11/Q12/Q14 conceptual cutoff answers, Q28 #1 choice reassurance, Q33 Round 1->2, Q35 TFC online, Q40 welfare, Q49 neutral 178 BC preview", async () => {
  const store = new MentorSessionStore();

  const q11 = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "q50-11", question: "எனக்கு 185.5 cutoff. போன வருஷம் 185 இருந்தது; அப்போ எனக்கு இந்த seat confirm-ஆ?", language: "ta" },
    { env: mockEnv, sessionStore: store }
  );
  assert.match(q11.reply, /confirm.*முடியாது|உறுதியாகக் கிடைக்கும்.*சொல்ல முடியாது/);
  assert.match(q11.reply, /படிவத்தில் உள்ளிடவும்/);

  const q12 = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "q50-12", question: "0.5 mark வித்தியாசத்துல college மாறுமா? ஏன் இவ்வளவு competition?", language: "ta" },
    { env: mockEnv, sessionStore: store }
  );
  assert.match(q12.reply, /0\.25 அல்லது 0\.5|தரவரிசை/);

  const q14 = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "q50-14", question: "150 cutoff-க்கு engineering படிக்கலாமா, இல்ல வேற degree போறது நல்லதா?", language: "ta" },
    { env: mockEnv, sessionStore: store }
  );
  assert.match(q14.reply, /B\.Sc\.|பிற படிப்பு/);

  const q28 = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "q50-28", question: "பிடித்த high-cutoff college-ஐ #1-ல போட்டா, கீழே உள்ள choices chance போயிடுமா?", language: "ta" },
    { env: mockEnv, sessionStore: store }
  );
  assert.match(q28.reply, /இல்லை.*#1.*வாய்ப்பு.*போகாது|இல்லை/);

  const q33 = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "q50-33", question: "Round 1-ல seat கிடைச்சா, Round 2-க்கு மாற முடியுமா?", language: "ta" },
    { env: mockEnv, sessionStore: store }
  );
  assert.equal(q33.route, "CANONICAL_REVIEWED");
  assert.match(q33.reply, /Accept & Join|Accept & Upward|tneaonline\.org/);

  const q35 = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "q50-35", question: "TFC (TNEA Facilitation Centre)-க்கு நேர்ல போகணுமா, எல்லாமே online-ஆ?", language: "ta" },
    { env: mockEnv, sessionStore: store }
  );
  assert.equal(q35.route, "CANONICAL_REVIEWED");
  assert.match(q35.reply, /ஆன்லைனிலேயே|TFC/);

  const q40 = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "q50-40", question: "Tamil Pudhalvan மற்றும் Pudhumai Penn ₹1,000 உதவித்தொகை engineering மாணவர்களுக்கு வருமா?", language: "ta" },
    { env: mockEnv, sessionStore: store }
  );
  assert.equal(q40.route, "INSUFFICIENT_EVIDENCE");
  assert.match(q40.reply, /தமிழ் புதல்வன்|புதுமைப் பெண்/);
  assert.doesNotMatch(q40.reply, /வேலைவாய்ப்பு.*சதவீதம்/);

  const q49 = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "q50-49", question: "178 cutoff BC — safe college list கொடுங்க, best order-ல arrange பண்ணுங்க.", language: "ta" },
    { env: mockEnv, sessionStore: store }
  );
  assert.match(q49.reply, /பாதுகாப்பானது|சிறந்த வரிசை/);
  assert.match(q49.reply, /2026 R1/);
  assert.ok(q49.suggestedActions?.some((a) => a.payload.mode === "POST_COMPARISON" && a.payload.cutoff === "178" && a.payload.community === "BC"));
});

test("50Q Batch C: validator strips stray scripts and rejects mixed Tamil+Latin subword corruption without blocking CSEக்கு", () => {
  const cleanMixed = validateLlmReply("CSEக்கு அடிப்படை கணிதம் உதவும்.", {
    selected_offerings: [],
    observed_marks: [],
    year: 2026,
    round: "ROUND_1",
    quota: "GENERAL_ACADEMIC",
    language: "ta",
    intent: "GENERAL_GUIDANCE",
  });
  assert.equal(cleanMixed, "CSEக்கு அடிப்படை கணிதம் உதவும்.");

  const strippedStray = validateLlmReply("நல்ல பயிற்சி உதவும்官网.", {
    selected_offerings: [],
    observed_marks: [],
    year: 2026,
    round: "ROUND_1",
    quota: "GENERAL_ACADEMIC",
    language: "ta",
    intent: "GENERAL_GUIDANCE",
  });
  assert.equal(strippedStray, "நல்ல பயிற்சி உதவும்.");

  assert.throws(
    () => validateLlmReply("உணர்வ cent இணைத்து வேலை செய்கிறது.", {
      selected_offerings: [],
      observed_marks: [],
      year: 2026,
      round: "ROUND_1",
      quota: "GENERAL_ACADEMIC",
      language: "ta",
      intent: "GENERAL_GUIDANCE",
    }),
    (err: unknown) => err instanceof UnsafeModelOutputError && err.category === "OTHER_VALIDATOR_ERROR"
  );
});
