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




