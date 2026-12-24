import test from "node:test";
import assert from "node:assert/strict";
import { explainWithMentorAsync, MentorSessionStore } from "../../src/mentor/index.ts";
import { detectM9Stage3Handoff, detectM9NamedCollegeCodes } from "../../src/mentor/m9-handoff.ts";
import { resolveM9EffectiveRequest } from "../../src/mentor/m9-request-resolver.ts";
import { selectM9AnswerPolicy } from "../../src/mentor/m9-answer-policy.ts";
import { detectRequestedBranchCodes } from "../../src/mentor/context-resolver.ts";

const env = { MENTOR_QA_ENABLED: "1", MENTOR_QA_PROVIDER: "mock" };

async function ask(question: string, language: "en" | "ta" = "en", sessionId = "gq05b") {
  const store = new MentorSessionStore();
  let providerCalls = 0;
  const result = await explainWithMentorAsync(
    { m9Mode: true, sessionId, question, language },
    {
      env,
      sessionStore: store,
      explanationProvider: {
        name: "gemini-test-double",
        async explain({ payload }: { payload: { student_question: string } }) {
          providerCalls += 1;
          return { reply: `Grounded response to: ${payload.student_question}` };
        },
      },
    },
  );
  return { result, providerCalls, store };
}

test("GQ-05B S1-S8 reproduction matrix exercises real resolver, policy, actions and provider routing", async () => {
  const prompts = [
    ["S1", "I don't know where to begin", "en"],
    ["S2", "What is engineering and what kinds of things do engineers make?", "en"],
    ["S3", "இயந்திரவியல் பாடம் CIT-ல் உள்ளதா?", "ta"],
    ["S4", "What are the hostel and transport fees at CIT Coimbatore?", "en"],
    ["S5", "CIT Mechanical fees and placements enna?", "ta"],
    ["S6", "Compare CEG Anna University and PSG Tech for Mechanical Engineering", "en"],
    ["S7", "CIT CSE cutoff enna?", "en"],
    ["S8", "I enjoy mathematics and building things. Based on my interests, help me choose which engineering branch suits me.", "en"],
  ] as const;
  const results = [] as Array<{ id: string; intent: string; branch: string | null; handoff: boolean; policy: string | undefined; calls: number; result: Awaited<ReturnType<typeof ask>>["result"] }>;

  for (const [id, question, language] of prompts) {
    const resolved = resolveM9EffectiveRequest({ question, language });
    const handoff = detectM9Stage3Handoff(question, undefined, resolved);
    const { result, providerCalls } = await ask(question, language, `gq05b-${id}`);
    results.push({ id, intent: resolved.intent, branch: handoff.branch, handoff: handoff.isCutoffOrCommunityQuery, policy: result.answerPolicy, calls: providerCalls, result });
  }

  const at = results.find((item) => item.id === "S4")!;
  assert.equal(at.branch, null, "ordinary preposition 'at' must not become a short programme code");
  assert.match(at.result.reply, /college-specific fee amounts are not verified/i);

  const personal = results.find((item) => item.id === "S8")!;
  assert.equal(personal.policy, "LLM_GROUNDED_EXPLANATION");
  assert.equal(personal.calls, 1, "nuanced personalized guidance reaches the injected authorized provider once");
  const beginner = results.find((item) => item.id === "S1")!;
  assert.match(beginner.result.reply, /You don’t need to choose a branch now/i);
  assert.ok(beginner.result.suggestedFollowUps?.length, "the open prompt offers useful exploration starters");

  const compare = results.find((item) => item.id === "S6")!;
  assert.match(compare.result.reply, /College of Engineering Guindy/i);
  assert.match(compare.result.reply, /PSG/i, "both requested institutions must be represented in the answer");
  assert.deepEqual(compare.result.suggestedActions?.filter((a) => a.actionKind === "OPEN_COLLEGE").map((a) => a.canonicalIds.collegeCode), ["1", "2006"]);

  const cutoff = results.find((item) => item.id === "S7")!;
  assert.equal(cutoff.intent, "CLARIFICATION");
  assert.equal(cutoff.handoff, true);
  assert.match(cutoff.result.reply, /Chennai Institute of Technology.*Coimbatore Institute of Technology/i);
  assert.equal(cutoff.result.suggestedActions?.some((a) => a.actionKind === "REQUEST_FILTER_VIEW" && a.payload.mode === "POST_COMPARISON"), false);
  assert.ok(cutoff.result.conversationState.m9PendingTask?.missingSlots.includes("college"));
  assert.ok(cutoff.result.conversationState.m9PendingTask?.missingSlots.includes("community"));
  assert.equal(cutoff.calls, 0, "admission comparison is deterministic and does not use Gemini");
});

test("GQ-05B handles unseen short-code prose and explicit programme contexts generically", () => {
  for (const q of [
    "What are the hostel and transport fees at CIT Coimbatore?",
    "Is the hostel at PSG affordable?",
    "Can you help me with fees at CEG?",
    "Compare ECE at CEG and EEE at PSG",
  ]) {
    const signal = detectM9Stage3Handoff(q);
    assert.notEqual(signal.branch, "AT", q);
  }
  assert.equal(detectM9Stage3Handoff("Does CIT Coimbatore offer AT programme?").branch, "AT");
  assert.equal(detectM9Stage3Handoff("AT at CIT Coimbatore?").branch, "AT", "uppercase short codes remain recognizable in explicit code context");
  assert.deepEqual(detectRequestedBranchCodes("Is it available at CIT in Coimbatore?"), []);
  assert.deepEqual(detectRequestedBranchCodes("What is CSE at CIT?"), ["CS"]);
});

test("GQ-05B Tamil availability wording recognizes a programme and clarifies ambiguous college aliases", async () => {
  const question = "இயந்திரவியல் பாடம் CIT-ல் உள்ளதா?";
  assert.deepEqual(detectM9NamedCollegeCodes(question).sort(), ["1399", "2007"]);
  const signal = detectM9Stage3Handoff(question);
  assert.equal(signal.branch, "ME");
  const resolved = resolveM9EffectiveRequest({ question, language: "ta" });
  assert.equal(resolved.intent, "COLLEGE_EVIDENCE");
  const { result, providerCalls } = await ask(question, "ta", "gq05b-tamil-offering");
  assert.equal(result.answerPolicy, "CLARIFICATION");
  assert.equal(providerCalls, 0);
  assert.match(result.reply, /சுருக்கப்பெயர்|கல்லூரிப் பெயர்|குறியீடு/);

  const exactTamil = "இயந்திரவியல் பாடம் CEG-ல் உள்ளதா?";
  const exact = await ask(exactTamil, "ta", "gq05b-tamil-exact-offering");
  assert.equal(exact.result.m9Effective?.intent, "COLLEGE_EVIDENCE");
  assert.equal(exact.result.m9Effective?.activeSearch.branch, "ME");
  assert.equal(exact.result.answerPolicy, "GOVERNED_DETERMINISTIC");
  assert.equal(exact.providerCalls, 0);
  assert.match(exact.result.reply, /College of Engineering Guindy|பொறியியல் கல்லூரி/i);
});

test("GQ-05B missing cutoff details are requested via the private deterministic form", async () => {
  for (const [q, lang] of [
    ["GCT CSE cutoff enna?", "en"],
    ["GCT CSE cut off evlo?", "en"],
    ["GCT CSE-க்கு கட் ஆஃப் எவ்வளவு?", "ta"],
    ["GCT CSE கட்-ஆஃப் எவ்வளவு?", "ta"],
    ["GCT CSE cutoff evalo?", "ta"],
  ] as const) {
    const resolved = resolveM9EffectiveRequest({ question: q, language: lang });
    assert.equal(resolved.intent, "HISTORICAL_COMPARISON", q);
    const signal = detectM9Stage3Handoff(q, undefined, resolved);
    assert.equal(signal.isCutoffOrCommunityQuery, true, q);
    assert.equal(signal.cutoff, null, q);
    assert.equal(signal.community, null, q);
    const { result, providerCalls, store } = await ask(q, lang, `gq05b-cutoff-${lang}-${q.length}`);
    assert.equal(result.provider, "none");
    assert.equal(providerCalls, 0);
    assert.ok(result.suggestedActions?.some((a) => a.actionKind === "REQUEST_FILTER_VIEW" && a.payload.mode === "POST_COMPARISON"));
    assert.match(result.reply, /community|சமூகப் பிரிவை|வகுப்பு/i);
    assert.doesNotMatch(JSON.stringify(store.m9Snapshot(`gq05b-cutoff-${lang}-${q.length}`)), /cutoff|community|CSE/i);
  }

  const privateValues = await ask("GCT CSE cutoff 180 BC", "en", "gq05b-private-cutoff");
  assert.equal(privateValues.result.answerPolicy, "GOVERNED_DETERMINISTIC");
  assert.equal(privateValues.providerCalls, 0);
  const formAction = privateValues.result.suggestedActions?.find((a) => a.actionKind === "REQUEST_FILTER_VIEW" && a.payload.mode === "POST_COMPARISON");
  assert.equal(formAction?.payload.cutoff, "180");
  assert.equal(formAction?.payload.community, "BC");
const stripTimestamps = (value: unknown): string =>
  JSON.stringify(value, (key, val) => (/^(?:updatedAt|expiresAt|createdAt|lastActivityAt|timestamp)$/.test(key) ? undefined : val));

  assert.doesNotMatch(stripTimestamps(privateValues.store.m9Snapshot("gq05b-private-cutoff")), /180|\bBC\b|cutoff|community/i);
  assert.doesNotMatch(stripTimestamps(privateValues.result.groundingPacket), /180|\bBC\b/i);
});

test("GQ-05B resolves ambiguous CIT before private comparison, then re-asks only for non-persistent sensitive values", async () => {
  const store = new MentorSessionStore();
  const first = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "gq05b-cit-pending", question: "CIT CSE cutoff enna?", language: "en" },
    { env, sessionStore: store },
  );
  assert.equal(first.m9Effective?.intent, "CLARIFICATION");
  assert.match(first.reply, /Coimbatore Institute of Technology/);
  assert.doesNotMatch(first.reply, /185|\bBC\b/);
  assert.equal(store.m9Snapshot("gq05b-cit-pending")?.m9PendingTask?.missingSlots.includes("college"), true);

  const selected = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "gq05b-cit-pending", question: "Coimbatore Institute of Technology", language: "en" },
    { env, sessionStore: store },
  );
  assert.equal(selected.m9Effective?.intent, "HISTORICAL_COMPARISON");
  assert.match(selected.reply, /aren’t retained|aren't retained/i);
  const privateForm = selected.suggestedActions?.find((a) => a.actionKind === "REQUEST_FILTER_VIEW" && a.payload.mode === "POST_COMPARISON");
  assert.equal(privateForm?.payload.district, "Coimbatore");
  assert.equal(privateForm?.payload.branch, "CS");
  assert.equal(privateForm?.payload.cutoff, undefined);
  assert.equal(privateForm?.payload.community, undefined);
  assert.doesNotMatch(
    JSON.stringify(store.m9Snapshot("gq05b-cit-pending"), (k, v) => (/^(?:updatedAt|expiresAt|createdAt|lastActivityAt|timestamp)$/.test(k) ? undefined : v)),
    /185|\bBC\b/i
  );
});

test("GQ-05B beginner entry gives a first explanation and bilingual starter questions", async () => {
  const en = await ask("I don't know where to begin", "en", "gq05b-beginner-en");
  assert.match(en.result.reply, /You don’t need to choose a branch now/i);
  assert.deepEqual(en.result.suggestedFollowUps, ["What is engineering, and what might students learn?", "Which branches could I explore from a subject or activity I enjoy?"]);
  const ta = await ask("எனக்கு எது பிடிக்கும் என்று தெரியவில்லை", "ta", "gq05b-beginner-ta");
  assert.match(ta.result.reply, /எந்தப் பிரிவை இப்போது தேர்ந்தெடுக்க வேண்டிய அவசியமில்லை/);
  assert.deepEqual(ta.result.suggestedFollowUps, ["பொறியியல் என்றால் என்ன, இதில் என்ன கற்கலாம்?", "எனக்குப் பிடித்த பாடம் அல்லது செயலை வைத்து எந்தப் பிரிவுகளை ஆராயலாம்?"]);
});

test("GQ-05B meaningful personalized reasoning is not swallowed by an upstream clarification label", () => {
  assert.equal(selectM9AnswerPolicy({
    intent: "CLARIFICATION",
    question: "Based on my interests, help me choose which engineering branch suits me",
    hasReviewedBranchContent: true,
    hasGovernedDirectoryMatch: false,
    hasNamedCollege: false,
    hasExplicitDirectoryRequest: false,
    hasExplicitReviewedBranchQuestion: false,
    hasGovernedDirectoryAction: false,
  }), "LLM_GROUNDED_EXPLANATION");
});

test("GQ-05B preserves multi-college identity and does not infer a shared type from proper names", async () => {
  const q = "Compare CEG Anna University and PSG Tech for Mechanical Engineering";
  const resolved = resolveM9EffectiveRequest({ question: q, language: "en" });
  const signal = detectM9Stage3Handoff(q, undefined, resolved);
  assert.deepEqual(signal.explicitCollegeCodes, ["1", "2006"]);
  assert.equal(signal.type, null);
  assert.equal(resolved.activeSearch.institutionType, undefined);
  const { result } = await ask(q, "en", "gq05b-multi-college");
  assert.match(result.reply, /College of Engineering Guindy/i);
  assert.match(result.reply, /PSG College of Technology/i);
  assert.match(result.reply, /governed programme directory lists Mechanical/i);
  assert.match(result.reply, /not a ranking/i);
  assert.doesNotMatch(result.reply, /best|better|ranked/i);
  assert.deepEqual(result.suggestedActions?.filter((a) => a.actionKind === "OPEN_COLLEGE").map((a) => a.canonicalIds.collegeCode), ["1", "2006"]);
});

test("GQ-05B Tanglish preference question uses grounded reasoning; direct branch facts stay governed", async () => {
  const personal = await ask("Enakku maths and making things pudikkum; based on my interests which branch choose panlam?", "ta", "gq05b-tanglish-personal");
  assert.equal(personal.result.answerPolicy, "LLM_GROUNDED_EXPLANATION");
  assert.equal(personal.providerCalls, 1);

  const availability = await ask("PSG Tech-la Mechanical course irukka?", "ta", "gq05b-tanglish-offering");
  assert.equal(availability.result.answerPolicy, "GOVERNED_DETERMINISTIC");
  assert.equal(availability.result.m9Effective?.activeSearch.branch, "ME");
  assert.equal(availability.providerCalls, 0);

  const privateFee = await ask("CIT Mechanical fees and placements enna?", "ta", "gq05b-tanglish-practical");
  assert.equal(privateFee.result.answerPolicy, "UNKNOWN_VERIFICATION_REQUIRED");
  assert.match(privateFee.result.reply, /சரிபார்க்க|உறுதிப்படுத்த/);
  assert.doesNotMatch(privateFee.result.reply, /₹\s*\d|\b\d{2,3}%\b|லட்சம்.*சம்பளம்/);
});
