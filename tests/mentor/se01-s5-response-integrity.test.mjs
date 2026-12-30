import assert from "node:assert/strict";
import test from "node:test";
import { explainWithMentorAsync, MentorSessionStore } from "../../src/mentor/index.ts";
import { GeminiStagingMentorProvider } from "../../src/mentor/gemini-staging-provider.ts";
import {
  enforceAnswerCompleteness,
  resolveGroundedResponseLimit,
  UnsafeModelOutputError,
  validateLlmReply,
} from "../../src/mentor/output-validator.ts";

const interpreted = (branches, colleges = [], complexity = "MODERATE") => ({
  activeTrack: "tnea", learnerStage: "exploring",
  primaryIntent: "OPEN_ENDED_CAREER_OR_BRANCH_EXPLORATION", secondaryIntents: [],
  requestedEntities: { collegeCodes: colleges, branchCodes: branches, ambiguousCollegeAliases: [] },
  publicFilters: {}, contextReference: "NONE", topicTransition: "CONTINUE",
  clarificationRequirement: { needed: false }, requiredEvidenceTypes: ["BRANCH_CAREER_PROFILE"],
  responseComplexity: complexity, recommendedResponseMode: "GROUNDED_EXPLANATION",
});

const payload = (question, interpretation) => ({
  intent: "EXPLAIN_SELECTED_RESULT", language: "en", student_question: question,
  selected_offerings: [], shortlist_order_immutable: [], branch_overviews: [], directory_matches: [],
  retrieved_knowledge: [], adaptive_request_interpretation: interpretation, truth_boundary: "governed facts only",
});

test("Stage 3 uses one bounded response budget for provider, prompt and Mentor", async () => {
  const longReply = "Compare the course subjects and practical projects without assuming the same facilities at every college. ".repeat(10) +
    "\n1. Check the current syllabus.\n2. Ask about project work.\n3. Compare the complete costs using official fee notices.";
  assert.ok(longReply.length > 900 && longReply.length < 1800);
  const complex = payload("Compare two colleges, their study experience and costs.", interpreted(["ME"], ["2005", "2007"], "COMPLEX_TRADEOFF"));
  const simple = payload("Explain a branch.", interpreted(["ME"], [], "DIRECT"));
  assert.equal(resolveGroundedResponseLimit(complex), 1800);
  assert.equal(resolveGroundedResponseLimit(simple), 900);
  let sentInstruction = "";
  const provider = new GeminiStagingMentorProvider({
    apiKey: "offline-fixture", fetchImpl: async (_url, init) => {
      sentInstruction = JSON.parse(init.body).systemInstruction.parts[0].text;
      return Response.json({ candidates: [{ content: { parts: [{ text: longReply }] } }] });
    },
  });
  const result = await provider.explainWithContract(complex);
  assert.match(sentInstruction, /under 1800 characters/);
  assert.match(result.reply, /\n3\. Compare the complete costs/);
  assert.equal(result.reply.replace(/\s+/g, " ").trim(), longReply.replace(/\s+/g, " ").trim());
  await assert.rejects(() => provider.explainWithContract(simple), UnsafeModelOutputError);
});

test("Stage 3 keeps explicit educational examples and adds only requested career guidance", async () => {
  const original = "Mechanical explores motion and machine design. IT explores software systems. AI & DS explores data patterns. Check each college's actual syllabus separately.";
  const completed = enforceAnswerCompleteness({
    reply: original, language: "en", requestedBranchCodes: ["ME", "IT", "AD"],
    requireCareerGuidance: true, maxLength: 1800,
  });
  assert.match(completed, /machine design/);
  assert.match(completed, /software systems/);
  assert.match(completed, /data patterns/);
  for (const label of [/ME/, /IT/, /AI & DS/]) assert.match(completed, label);
  assert.match(completed, /career paths/);
  assert.doesNotMatch(completed, /2718/);
  assert.equal(validateLlmReply(completed, payload("What will I study and what career paths can I explore?", interpreted(["ME", "IT", "AD"]))), completed);
});

test("Stage 3 final response retains the injected explanation and does not append background colleges", async () => {
  const question = "What will I study and what careers can I explore in Mechanical, IT and AI & DS?";
  const explanation = "Mechanical covers forces and machine design. IT covers software and networks. AI & DS explores statistics and data patterns. Check each programme's current syllabus.";
  const response = await explainWithMentorAsync(
    { question, language: "en", m9Mode: true, sessionId: "s5-stage3-portable", activePage: "home" },
    {
      env: { MENTOR_QA_ENABLED: "1", MENTOR_QA_PROVIDER: "mock" },
      sessionStore: new MentorSessionStore(),
      adaptiveInterpreter: { name: "offline-interpreter", model: "fixture", async interpret() { return { rawJson: interpreted(["ME", "IT", "AD"]) }; } },
      explanationProvider: { name: "mock", async explain() { return { reply: explanation, model: "offline-generator" }; } },
    },
  );
  assert.match(response.reply, /forces and machine design/);
  assert.match(response.reply, /software and networks/);
  assert.match(response.reply, /statistics and data patterns/);
  assert.match(response.reply, /career paths/);
  assert.doesNotMatch(response.reply, /\(2718\)/);
  assert.equal(response.responseStatus, "AI_ASSISTED_MOCK");
});

test("Stage 3 retains complete Tamil lists and keeps unsupported facts blocked", () => {
  const tamil = "சரிபார்க்கப்பட்ட விவரத்தை முதலில் பாருங்கள்.\n1. பாடங்களை ஒப்பிடுங்கள்.\n2. பயிற்சி வாய்ப்பைக் கல்லூரியில் சரிபார்க்கவும்.\n3. உங்கள் விருப்ப வரிசையை நீங்களே அமைக்கவும்.";
  const validated = validateLlmReply(tamil, payload("Explain my counselling steps.", interpreted(["EC", "ME"], ["2005", "2007"], "COMPLEX_TRADEOFF")), [], [], 1800);
  assert.match(validated, /\n3\. உங்கள் விருப்ப வரிசையை/);
  assert.throws(() => validateLlmReply("Check the syllabus. College 9999 guarantees admission at ₹99,999.", payload("Explain study options.", interpreted(["ME"]))), UnsafeModelOutputError);
  assert.throws(() => validateLlmReply("Your parents are pressuring you. Compare the course subjects.", payload("Compare course subjects.", interpreted(["ME", "IT"]))), UnsafeModelOutputError);
});
