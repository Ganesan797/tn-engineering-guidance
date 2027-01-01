import assert from "node:assert/strict";
import test from "node:test";
import { runSystemBTurn, SystemBSessionStore } from "../../src/mentor/system-b/orchestrator.ts";
import { extractGovernedTurnProgrammeCodes, reconcileToolBranchCodes } from "../../src/mentor/system-b/programme-identity.ts";
import { normalizeAuthorizedToolName, validateToolCall } from "../../src/mentor/system-b/tool-schemas.ts";
import {
  checkHardInvariants,
  stripInternalOutputArtifacts,
  validateAndRepairDraft,
} from "../../src/mentor/system-b/validator.ts";

const NO_PRIV = { cutoffMark: null, community: null, suppliedInCurrentTurn: false };

function makeTelemetry(stage) {
  return {
    stage,
    model: "fake-offline-model",
    attempts: 1,
    inputTokens: 100,
    outputTokens: 60,
    latencyMs: 5,
    httpStatus: 200,
    estimatedCostInr: 0,
    error: null,
  };
}

function makeFakeAdapter({ planSequence = [], draftReply = "Clean educational guidance for your request." }) {
  let idx = 0;
  return {
    model: "fake-offline-model",
    async planTools() {
      const spec = planSequence[Math.min(idx++, Math.max(0, planSequence.length - 1))] ?? {};
      return {
        decision: {
          activeTrack: spec.activeTrack ?? "tnea",
          learnerStage: spec.learnerStage ?? "exploring",
          responseLanguage: spec.responseLanguage ?? "en",
          userIntentSummary: spec.userIntentSummary ?? "integrity test",
          toolCalls: spec.toolCalls ?? [],
          needsClarification: Boolean(spec.needsClarification),
          clarificationQuestion: spec.clarificationQuestion ?? null,
          topicTransition: spec.topicTransition ?? "CONTINUE",
          academicStreamDetected: spec.academicStreamDetected ?? null,
          qualificationClaims: spec.qualificationClaims ?? [],
          asksEligibilityDecision: Boolean(spec.asksEligibilityDecision),
          searchStatePatch: spec.searchStatePatch ?? null,
          followUpRequest: Boolean(spec.followUpRequest),
          needsSecondPassAfterEntityResolution: false,
        },
        telemetry: makeTelemetry("planner"),
      };
    },
    async generateExplanation() {
      return {
        draftReply: typeof draftReply === "function" ? draftReply() : draftReply,
        telemetry: makeTelemetry("explanation"),
      };
    },
  };
}

test("SB-INT-1: authoritative programme identity prevents Production->PE and Biotechnology->EC/EI substitution", async () => {
  assert.deepEqual(
    extractGovernedTurnProgrammeCodes("Compare Civil Engineering, Chemical Engineering, and Production Engineering"),
    ["CE", "CH", "PR"],
  );
  assert.deepEqual(
    extractGovernedTurnProgrammeCodes("Compare Biomedical Engineering, Medical Electronics, and Biotechnology"),
    ["BM", "BT", "MD"],
  );

  // Planner erroneously sends PE (Petroleum) for Production Engineering
  const recProd = reconcileToolBranchCodes({
    toolName: "get_programme_guidance",
    rawQuestion: "Explain Civil Engineering, Chemical Engineering, and Production Engineering.",
    proposedBranchCodes: ["CE", "CH", "PE"],
  });
  assert.deepEqual(recProd.branchCodes, ["CE", "CH", "PR"]);
  assert.deepEqual(recProd.replacedPlannerCodes, ["PE"]);
  assert.deepEqual(recProd.addedMissingCodes, ["PR"]);

  // End-to-end orchestrator check: Turn 1 fixes PR, Turn 2 follow-up inherits PR (never PE!)
  const store = new SystemBSessionStore();
  const adapter = makeFakeAdapter({
    planSequence: [
      {
        toolCalls: [{ toolName: "get_programme_guidance", args: { branchCodes: ["CE", "CH", "PE"], topics: [] } }],
      },
      {
        toolCalls: [{ toolName: "get_programme_guidance", args: { branchCodes: [], topics: [] } }],
      },
    ],
  });
  const t1 = await runSystemBTurn(
    { sessionId: "sb-int-prog", language: "en", question: "Civil Engineering, Chemical Engineering, and Production Engineering — compare labs and careers." },
    { modelAdapter: adapter, sessionStore: store },
  );
  assert.deepEqual(t1.toolExecutions[0]?.args.branchCodes, ["CE", "CH", "PR"]);
  assert.deepEqual(t1.publicState.selectedBranchCodes, ["CE", "CH", "PR"]);

  const t2 = await runSystemBTurn(
    { sessionId: "sb-int-prog", language: "en", question: "Which of these three has more factory work?" },
    { modelAdapter: adapter, sessionStore: store },
  );
  assert.deepEqual(t2.toolExecutions[0]?.args.branchCodes, ["CE", "CH", "PR"]);

  // Biotechnology substitution blocked
  const recBio = reconcileToolBranchCodes({
    toolName: "get_programme_guidance",
    rawQuestion: "Compare Biomedical Engineering, Medical Electronics, and Biotechnology.",
    proposedBranchCodes: ["BM", "EC", "EI"],
  });
  assert.deepEqual(recBio.branchCodes, ["BM", "BT", "MD"]);
});

test("SB-INT-2: tool-name whitespace normalization allows unique authorized match and rejects unknown/ambiguous names", () => {
  assert.equal(normalizeAuthorizedToolName("get_ historical_admissions"), "get_historical_admissions");
  assert.equal(normalizeAuthorizedToolName("  get_college_facts  "), "get_college_facts");
  assert.equal(normalizeAuthorizedToolName("get _programme_guidance"), "get_programme_guidance");
  assert.equal(normalizeAuthorizedToolName("delete_all_data"), null);
  assert.equal(normalizeAuthorizedToolName("get_college_facts get_admission_rules"), null);

  const ok = validateToolCall({
    toolName: "get_ historical_admissions",
    args: { districts: ["Coimbatore"], branchCodes: ["CS"] },
  });
  assert.equal(ok.ok, true);
  assert.equal(ok.call?.toolName, "get_historical_admissions");

  const bad = validateToolCall({ toolName: "get_unknown_tool", args: {} });
  assert.equal(bad.ok, false);
});

test("SB-INT-3: visible output hygiene strips [REDACTED_*] placeholders and '(sanitized evidence)' without leaking marks", () => {
  const dirty = "Ungaloda [REDACTED_CUTOFF] marks mattum [REDACTED_COMMUNITY] community vaithu (sanitized evidence) options paarkalam.";
  const issues = checkHardInvariants(dirty, "en", [], { cutoffMark: 165, community: "MBC", suppliedInCurrentTurn: true });
  assert.ok(issues.includes("INTERNAL_PROMPT_OR_SUMMARY_LEAK"));

  const repaired = validateAndRepairDraft({
    draftReply: dirty,
    language: "en",
    toolResults: [],
    privateSignals: { cutoffMark: 165, community: "MBC", suppliedInCurrentTurn: true },
    userIntentSummary: "cutoff check",
  });
  assert.equal(repaired.status, "REPAIRED");
  assert.doesNotMatch(repaired.reply, /\[REDACTED_|sanitized evidence|165|MBC/i);
  assert.equal(stripInternalOutputArtifacts("A [REDACTED_CUTOFF], B.").includes("REDACTED"), false);
});

test("SB-INT-4: multi-college summary sentence passes without false mismatch while real mismatch fails", () => {
  const factTool = {
    toolName: "get_college_facts",
    status: "PARTIAL",
    resolvedEntities: {
      colleges: [
        { collegeCode: "2025", collegeName: "Anna University Regional Campus, Coimbatore", district: "Coimbatore", institutionType: "CONSTITUENT", held: false },
        { collegeCode: "2329", collegeName: "Rathinam Technical Campus", district: "Coimbatore", institutionType: "SFC", held: false },
        { collegeCode: "2702", collegeName: "Bannari Amman Institute of Technology", district: "Erode", institutionType: "SFC", held: false },
      ],
      branchCodes: [],
      offerings: [],
      unverifiedOfferings: [],
      ambiguousCollegeMentions: [],
      unresolvedCollegeMentions: [],
      conflictingNameAndCode: false,
    },
    effectivePublicFilters: { collegeCodes: ["2025", "2329", "2702"] },
    verifiedFacts: [],
    evidenceIds: [],
    sourceReferences: [],
    applicability: "test",
    unknowns: [],
    presentationData: null,
    modelProjection: {
      colleges: [
        { collegeCode: "2025", collegeName: "Anna University Regional Campus, Coimbatore" },
        { collegeCode: "2329", collegeName: "Rathinam Technical Campus" },
        { collegeCode: "2702", collegeName: "Bannari Amman Institute of Technology" },
      ],
    },
    requestLocalPrivate: null,
  };

  // Legitimate multi-college summary where only first college shows its code -> PASS!
  const multiList = "The evidence covers matching colleges such as Anna University Regional Campus, Coimbatore (College Code: 2025), Rathinam Technical Campus, Bannari Amman Institute of Technology, and others.";
  assert.deepEqual(checkHardInvariants(multiList, "en", [factTool], NO_PRIV), []);

  // Genuine wrong-college code/name pairing -> STILL REJECTED!
  const wrongPair = "Rathinam Technical Campus (2702) is listed here.";
  const wrongIssues = checkHardInvariants(wrongPair, "en", [factTool], NO_PRIV);
  assert.ok(wrongIssues.some((i) => i.startsWith("WRONG_COLLEGE_CODE_NAME_MISMATCH:2702:2329")), `Got: ${wrongIssues}`);
});
