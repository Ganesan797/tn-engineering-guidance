import test from "node:test";
import assert from "node:assert/strict";
import { explainWithMentorAsync, MentorSessionStore, type AdaptiveInterpreterProvider } from "../../src/mentor/index.ts";

const ENV = { MENTOR_QA_ENABLED: "1", MENTOR_QA_PROVIDER: "mock" };

test("SE-01-S1 one normalized contract coordinates history, comparison and affordability", async () => {
  const store = new MentorSessionStore();
  let calls = 0;
  const interpreter: AdaptiveInterpreterProvider = {
    name: "offline-s1-contract-fixture",
    model: "recorded-synthetic",
    async interpret() {
      calls++;
      return {
        rawJson: {
          activeTrack: "tnea",
          learnerStage: "deciding",
          primaryIntent: "HISTORICAL_ADMISSION_QUERY",
          secondaryIntents: ["COLLEGE_OR_BRANCH_COMPARISON", "SCHOLARSHIP_OR_AFFORDABILITY"],
          requestedEntities: { collegeCodes: ["2005", "2006"], ambiguousCollegeAliases: [], branchCodes: ["EC"] },
          publicFilters: { years: [2025], rounds: ["ROUND_1"], quota: "GENERAL_ACADEMIC" },
          contextReference: "NONE",
          comparisonContextScope: "NEW_COMPARISON",
          topicTransition: "CONTINUE",
          clarificationRequirement: { needed: false },
          requiredEvidenceTypes: ["GOVERNED_HISTORICAL_DATA", "AFFORDABILITY_SCHOLARSHIP"],
          responseComplexity: "MODERATE",
          recommendedResponseMode: "DIRECT_VERIFIED",
        },
        model: this.model,
        inputTokens: 0,
        outputTokens: 0,
        latencyMs: 0,
      };
    },
  };

  const response = await explainWithMentorAsync(
    {
      m9Mode: true,
      sessionId: "se01-s1-compound-contract",
      language: "en",
      question: "Compare GCT 2005 and PSG Tech 2006 for ECE, show 2025 Round 1 historical records, and explain which is more affordable.",
    },
    { env: ENV, sessionStore: store, adaptiveInterpreter: interpreter },
  );

  assert.equal(calls, 1);
  assert.ok(response.adaptiveTelemetry?.selectedTools.includes("execution_contract"), response.reply);
  assert.equal(response.provider, "none", "the deterministic contract path must not dispatch Stage 3");
  assert.match(response.reply, /Government College of Technology, Coimbatore \(2005\)/);
  assert.match(response.reply, /PSG College of Technology, Peelamedu, Coimbatore \(2006\)/);
  assert.match(response.reply, /ECE|EC/);
  assert.match(response.reply, /2025/);
  assert.match(response.reply, /Derived Provisional Allotment Minimum Mark/);
  assert.match(response.reply, /Government-Aided/);
  assert.match(response.reply, /does not contain current college-specific annual tuition/i);
  assert.match(response.reply, /gct\.ac\.in/i);
  assert.equal(response.presentation?.kind, "comparison_factors", "comparison presentation must match executed operation");
  const state = store.m9Snapshot("se01-s1-compound-contract")?.m9Search;
  assert.deepEqual(state?.historicalContext?.collegeCodes, ["2005", "2006"]);
  assert.deepEqual(state?.historicalContext?.years, [2025]);
  assert.equal(state?.comparisonContext?.options.length, 2);
  assert.doesNotMatch(JSON.stringify(state), /cutoff|community|185\.5|MBC/i);
});

test("SE-01-S2A contract retains all historical programmes and uses current sensitive filters locally", async () => {
  const store = new MentorSessionStore();
  const seenInputs: unknown[] = [];
  const makeInterpreter = (multiProgramme: boolean): AdaptiveInterpreterProvider => ({
    name: "offline-s2a-contract-fixture",
    model: "recorded-synthetic",
    async interpret(input) {
      seenInputs.push(input);
      return {
        rawJson: {
          activeTrack: "tnea",
          learnerStage: "deciding",
          primaryIntent: "HISTORICAL_ADMISSION_QUERY",
          secondaryIntents: [],
          requestedEntities: {
            collegeCodes: multiProgramme ? ["3011"] : [],
            ambiguousCollegeAliases: [],
            branchCodes: multiProgramme ? ["CS", "EC"] : [],
          },
          publicFilters: multiProgramme
            ? { years: [2025], branchCodes: ["CS", "EC"] }
            : { years: [2024], rounds: ["ROUND_2"] },
          contextReference: multiProgramme ? "NONE" : "FOLLOW_UP_MODIFICATION",
          comparisonContextScope: "UNSPECIFIED",
          topicTransition: "CONTINUE",
          clarificationRequirement: { needed: false },
          requiredEvidenceTypes: ["GOVERNED_HISTORICAL_DATA"],
          responseComplexity: "MODERATE",
          recommendedResponseMode: "DIRECT_VERIFIED",
        },
        model: this.model,
        inputTokens: 0,
        outputTokens: 0,
        latencyMs: 0,
      };
    },
  });

  const first = await explainWithMentorAsync({
    m9Mode: true,
    sessionId: "se01-s2a-multi-programme",
    language: "en",
    question: "My cutoff is 167 MBC. UCE Trichy (3011) show 2025 CSE and ECE historical allotment records.",
  }, { env: ENV, sessionStore: store, adaptiveInterpreter: makeInterpreter(true) });

  assert.match(first.reply, /COMPUTER SCIENCE AND ENGINEERING \(CS\)/);
  assert.match(first.reply, /ELECTRONICS AND COMMUNICATION ENGINEERING \(EC\)/);
  assert.deepEqual(store.m9Snapshot("se01-s2a-multi-programme")?.m9Search?.historicalContext?.branchCodes, ["CS", "EC"]);

  const follow = await explainWithMentorAsync({
    m9Mode: true,
    sessionId: "se01-s2a-multi-programme",
    language: "en",
    question: "Check 2024 Round 2 observations for the same branches and college with my 167 MBC.",
  }, { env: ENV, sessionStore: store, adaptiveInterpreter: makeInterpreter(false) });

  assert.match(follow.reply, /COMPUTER SCIENCE AND ENGINEERING \(CS\)/);
  assert.match(follow.reply, /ELECTRONICS AND COMMUNICATION ENGINEERING \(EC\)/);
  assert.match(follow.reply, /2024/);
  assert.match(follow.reply, /R2/);
  assert.match(follow.reply, /MBC/);
  assert.match(follow.reply, /167 cutoff entered for this lookup was used locally only and was not saved/i);
  assert.match(follow.reply, /MBC community filter entered for this lookup was used locally only and was not saved/i);
  const state = store.m9Snapshot("se01-s2a-multi-programme")?.m9Search;
  assert.deepEqual(state?.historicalContext?.collegeCodes, ["3011"]);
  assert.deepEqual(state?.historicalContext?.branchCodes, ["CS", "EC"]);
  assert.deepEqual(state?.historicalContext?.years, [2024]);
  assert.deepEqual(state?.historicalContext?.rounds, ["ROUND_2"]);
  assert.doesNotMatch(JSON.stringify(state), /167|MBC/i);
  assert.doesNotMatch(JSON.stringify(seenInputs), /167|MBC/i);

  const overflowInterpreter: AdaptiveInterpreterProvider = {
    name: "offline-s2a-overflow-fixture",
    model: "recorded-synthetic",
    async interpret() {
      return {
        rawJson: {
          activeTrack: "tnea",
          learnerStage: "deciding",
          primaryIntent: "COLLEGE_OR_BRANCH_COMPARISON",
          secondaryIntents: [],
          requestedEntities: { collegeCodes: [], ambiguousCollegeAliases: [], branchCodes: ["CS", "EC", "ME", "CE", "EE"] },
          publicFilters: { branchCodes: ["CS", "EC", "ME", "CE", "EE"] },
          contextReference: "NONE",
          comparisonContextScope: "NEW_COMPARISON",
          topicTransition: "CONTINUE",
          clarificationRequirement: { needed: false },
          requiredEvidenceTypes: ["REVIEWED_EDUCATIONAL_KNOWLEDGE"],
          responseComplexity: "MODERATE",
          recommendedResponseMode: "DIRECT_VERIFIED",
        },
        model: this.model,
        inputTokens: 0,
        outputTokens: 0,
        latencyMs: 0,
      };
    },
  };
  const overflow = await explainWithMentorAsync({
    m9Mode: true,
    sessionId: "se01-s2a-four-programme-bound",
    language: "en",
    question: "Compare CSE, ECE, Mechanical, Civil and EEE engineering branches.",
  }, { env: ENV, sessionStore: new MentorSessionStore(), adaptiveInterpreter: overflowInterpreter });
  assert.match(overflow.reply, /up to 4 programmes/i);
  assert.match(overflow.reply, /1 additional requested programme was not included/i);
  assert.equal(overflow.presentation?.kind, "comparison_factors");
  if (overflow.presentation?.kind === "comparison_factors") {
    assert.equal(overflow.presentation.options.length, 4);
    assert.doesNotMatch(overflow.presentation.options.map((option) => option.label).join(" "), /EEE/i);
  }
});




