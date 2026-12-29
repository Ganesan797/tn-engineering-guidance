import test from "node:test";
import assert from "node:assert/strict";
import {
  explainWithMentorAsync,
  MentorSessionStore,
  type AdaptiveInterpreterProvider,
  type MentorExplanationProvider,
} from "../../src/mentor/index.ts";

const env = { MENTOR_QA_ENABLED: "1", MENTOR_QA_PROVIDER: "mock" };

function interpreter(rawJson: Record<string, unknown>): AdaptiveInterpreterProvider {
  return {
    name: "se01-s3b-offline",
    model: "synthetic-recorded",
    async interpret() {
      return { rawJson, model: this.model, inputTokens: 0, outputTokens: 0, latencyMs: 0 };
    },
  };
}

function failingProvider(): MentorExplanationProvider {
  return { name: "mock", async explain() { throw new Error("synthetic provider unavailable"); } };
}

function interpretation(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    activeTrack: "tnea",
    learnerStage: "exploring",
    primaryIntent: "OPEN_ENDED_CAREER_OR_BRANCH_EXPLORATION",
    secondaryIntents: [],
    requestedEntities: { collegeCodes: [], ambiguousCollegeAliases: [], branchCodes: [] },
    publicFilters: {},
    contextReference: "NONE",
    comparisonContextScope: "UNSPECIFIED",
    topicTransition: "CONTINUE",
    clarificationRequirement: { needed: false },
    requiredEvidenceTypes: ["BRANCH_CAREER_PROFILE"],
    responseComplexity: "COMPLEX_TRADEOFF",
    recommendedResponseMode: "GROUNDED_EXPLANATION",
    ...overrides,
  };
}

test("S3B recovery retains all bounded requested branches and discloses overflow after provider failure", async () => {
  const branchCodes = ["CS", "EC", "ME", "CE"];
  const response = await explainWithMentorAsync({
    m9Mode: true,
    sessionId: "se01-s3b-overflow",
    language: "en",
    question: "Compare CSE, ECE, Mechanical, Civil and EEE engineering branches.",
  }, {
    env,
    sessionStore: new MentorSessionStore(),
    adaptiveInterpreter: interpreter(interpretation({
      requestedEntities: { collegeCodes: [], ambiguousCollegeAliases: [], branchCodes: [...branchCodes, "EE"] },
      publicFilters: { branchCodes: [...branchCodes, "EE"] },
    })),
    explanationProvider: failingProvider(),
  });
  assert.equal(response.responseStatus, "FALLBACK");
  assert.equal(response.explanationSource, "DETERMINISTIC");
  for (const label of ["CSE", "ECE", "Mechanical", "Civil"]) assert.match(response.reply, new RegExp(label, "i"));
  assert.match(response.reply, /up to 4 programmes; 1 additional requested programme was not included/i);
  assert.equal(response.presentation?.kind, "guided_explanation");
  assert.ok(response.suggestedActions.length > 0);
  assert.ok(response.reply.length <= 900);
});

test("S3B comparison recovery keeps verified identities, unknown fees and applicable assistance guidance", async () => {
  const response = await explainWithMentorAsync({
    m9Mode: true,
    sessionId: "se01-s3b-comparison",
    language: "en",
    question: "Compare GCT (2005) and CIT (2007) for Mechanical study, fees and scholarships; tell me what is not verified.",
  }, {
    env,
    sessionStore: new MentorSessionStore(),
    adaptiveInterpreter: interpreter(interpretation({
      primaryIntent: "PERSONAL_TRADEOFF_OR_COUNSELLING_DECISION",
      secondaryIntents: ["COLLEGE_OR_BRANCH_COMPARISON", "SCHOLARSHIP_OR_AFFORDABILITY"],
      requestedEntities: { collegeCodes: ["2005", "2007"], ambiguousCollegeAliases: [], branchCodes: ["ME"] },
      publicFilters: { branchCodes: ["ME"] },
      comparisonContextScope: "NEW_COMPARISON",
      requiredEvidenceTypes: ["INSTITUTIONAL_PROFILE", "AFFORDABILITY_SCHOLARSHIP"],
    })),
    explanationProvider: failingProvider(),
  });
  assert.equal(response.responseStatus, "FALLBACK");
  assert.match(response.reply, /2005/);
  assert.match(response.reply, /2007/);
  assert.match(response.reply, /does not contain|not verified|unknown|not available/i);
  assert.match(response.reply, /scholarship|concession|financial assistance/i);
  assert.equal(response.presentation?.kind, "comparison_factors");
  assert.deepEqual(response.conversationState?.m9Search?.comparisonContext?.options.map((option) => option.collegeCode), ["2005", "2007"]);
});
