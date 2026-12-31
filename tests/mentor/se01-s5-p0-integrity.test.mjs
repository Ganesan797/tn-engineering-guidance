import assert from "node:assert/strict";
import test from "node:test";
import { explainWithMentorAsync, MentorSessionStore } from "../../src/mentor/index.ts";
import { GeminiStagingMentorProvider } from "../../src/mentor/gemini-staging-provider.ts";
import { updateM9Preferences } from "../../src/mentor/m9-preferences.ts";

const env = { MENTOR_QA_ENABLED: "1", MENTOR_QA_PROVIDER: "gemini", MENTOR_STAGING_AUTHORIZED: "1", GEMINI_API_KEY: "offline-fixture" };
const plan = ({ intent = "HISTORICAL_ADMISSION_QUERY", secondary = [], colleges = [], branches = [], filters = {}, context = "NONE", evidence = [] } = {}) => ({
  activeTrack: "tnea", learnerStage: "deciding", primaryIntent: intent, secondaryIntents: secondary,
  requestedEntities: { collegeCodes: colleges, branchCodes: branches, ambiguousCollegeAliases: [] },
  publicFilters: filters, contextReference: context, comparisonContextScope: "ALL_ACTIVE_OPTIONS",
  topicTransition: "CONTINUE", clarificationRequirement: { needed: false },
  requiredEvidenceTypes: evidence, responseComplexity: "COMPLEX_TRADEOFF", recommendedResponseMode: "DIRECT_VERIFIED",
});
function journey(plans) {
  const store = new MentorSessionStore();
  let turn = 0, externalCalls = 0;
  const geminiProvider = new GeminiStagingMentorProvider({ apiKey: "offline-fixture", fetchImpl: async () => {
    externalCalls++;
    throw new Error("Offline fixture provider unavailable");
  } });
  const options = { env, sessionStore: store, geminiProvider, adaptiveInterpreter: {
    model: "offline-p0", async interpret() { return { rawJson: plans[Math.min(turn++, plans.length - 1)] }; },
  } };
  return {
    ask: (question, language = "en") => explainWithMentorAsync({
      m9Mode: true, activePage: "shortlist", sessionId: "p0-journey", question, language,
    }, options),
    get externalCalls() { return externalCalls; },
  };
}
const visible = (response) => JSON.stringify({
  reply: response.reply, presentation: response.presentation,
  actions: response.suggestedActions, search: response.conversationState?.m9Search,
});

test("single explicit college governs historical answer, card, actions and follow-up", async () => {
  const run = journey([
    plan({ colleges: ["2377"], branches: ["CS", "EC", "MZ"], secondary: ["PERSONAL_TRADEOFF_OR_COUNSELLING_DECISION", "OPEN_ENDED_CAREER_OR_BRANCH_EXPLORATION"], filters: { years: [2025] }, evidence: ["GOVERNED_HISTORICAL_DATA"] }),
    plan({ colleges: ["2006", "2377"], branches: ["CS", "EC", "MZ"], filters: { years: [2024], rounds: ["ROUND_1"] }, context: "FOLLOW_UP_MODIFICATION", evidence: ["GOVERNED_HISTORICAL_DATA"] }),
  ]);
  const first = await run.ask("I am torn between CSE, ECE and Mechatronics. Show 2025 historical allotment observations for PSG Institute of Technology and Applied Research (2377) for CSE and ECE.");
  assert.match(first.reply, /2377/);
  assert.doesNotMatch(visible(first), /2006/);
  assert.deepEqual(first.conversationState?.m9Search?.comparisonContext?.options.map((o) => o.collegeCode).filter(Boolean).filter((v,i,a) => a.indexOf(v) === i), ["2377"]);
  const next = await run.ask("Same college and branches in 2024 Round 1. Should I enter my cutoff and community again?");
  assert.match(next.reply, /2377/);
  assert.doesNotMatch(visible(next), /2006/);
  assert.deepEqual([...new Set(next.conversationState?.m9Search?.comparisonContext?.options.map((o) => o.collegeCode).filter(Boolean))], ["2377"]);
  assert.deepEqual(next.conversationState?.m9Search?.comparisonContext?.years, [2024]);
  assert.deepEqual(next.conversationState?.m9Search?.comparisonContext?.rounds, ["ROUND_1"]);
  assert.equal(run.externalCalls, 0);
});

test("external mode does not substitute mock guidance for a governed comparison", async () => {
  const run = journey([plan({
    intent: "COLLEGE_OR_BRANCH_COMPARISON",
    secondary: ["SCHOLARSHIP_OR_AFFORDABILITY", "PERSONAL_TRADEOFF_OR_COUNSELLING_DECISION"],
    colleges: ["2603", "2615"], filters: { institutionTypes: ["GOVERNMENT"], quota: "GOVT_SCHOOL_7_5" },
    evidence: ["INSTITUTIONAL_PROFILE", "AFFORDABILITY_SCHOLARSHIP", "GOVERNED_HISTORICAL_DATA"],
  })]);
  const result = await run.ask("நான் 6 முதல் 12-ஆம் வகுப்பு வரை அரசுப் பள்ளியில் படித்தேன். செலவு முக்கியம். Bargur (2603) மற்றும் Salem (2615) கல்லூரிகளை ஒப்பிடுங்கள்.", "ta");
  assert.match(result.reply, /2603/);
  assert.match(result.reply, /2615/);
  assert.ok(result.presentation);
  assert.notEqual(result.route, "AI_EXPLANATION_MOCK");
  assert.notEqual(result.provider, "mock");
  assert.doesNotMatch(visible(result), /ஆர்வம்: வடிவமைப்பு|"interests":"design"/);
  assert.equal(run.externalCalls, 0);
});

test("duration is not a design interest; stated drawing interest is", () => {
  assert.doesNotMatch(JSON.stringify(updateM9Preferences({}, "6 முதல் 12-ஆம் வகுப்பு வரை அரசுப் பள்ளியில் படித்தேன்")), /design/);
  assert.doesNotMatch(JSON.stringify(updateM9Preferences({}, "6 முதல் 12-ஆம் வகுப்பு வரையில் அரசுப் பள்ளியில் படித்தேன்")), /design/);
  assert.equal(updateM9Preferences({}, "I studied biology; compare CSE and ECE").interests, undefined);
  assert.match(updateM9Preferences({}, "எனக்கு வரைவது பிடிக்கும்; வடிவமைப்பில் ஆர்வம் உள்ளது").interests ?? "", /design/);
});

test("conflicting governed name and code require clarification", async () => {
  const run = journey([plan({ intent: "COLLEGE_OR_BRANCH_COMPARISON", colleges: ["2377"], branches: ["CS", "EC"] })]);
  const result = await run.ask("Compare PSG College of Technology (2377) for CSE and ECE.");
  assert.equal(result.responseStatus, "CLARIFICATION_REQUIRED");
  assert.equal(run.externalCalls, 0);
  assert.ok(!result.conversationState?.m9Search?.historicalContext);
});

test("Tamil name and code conflict clarifies while a matching governed pair executes", async () => {
  const conflicting = journey([plan({ intent: "COLLEGE_OR_BRANCH_COMPARISON", colleges: ["2377"], branches: ["CS", "EC"] })]);
  const bad = await conflicting.ask("PSG College of Technology (2377) கல்லூரியில் CSE மற்றும் ECE ஒப்பிடுங்கள்", "ta");
  assert.equal(bad.responseStatus, "CLARIFICATION_REQUIRED");
  assert.equal(conflicting.externalCalls, 0);
  const matching = journey([plan({ intent: "COLLEGE_OR_BRANCH_COMPARISON", colleges: ["2377"], branches: ["CS", "EC"] })]);
  const good = await matching.ask("PSG Institute of Technology and Applied Research (2377) la CSE vs ECE compare pannunga", "en");
  assert.match(good.reply, /2377/);
  assert.doesNotMatch(visible(good), /2006/);
  assert.notEqual(good.responseStatus, "CLARIFICATION_REQUIRED");
  assert.equal(matching.externalCalls, 0);
});
