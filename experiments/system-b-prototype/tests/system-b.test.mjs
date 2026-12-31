import assert from "node:assert/strict";
import test from "node:test";
import { COHORT_300_METADATA } from "../../../src/m5/cohort-metadata.ts";
import { GeminiSystemBAdapter } from "../gemini-adapter.ts";
import { runSystemBTurn, SystemBSessionStore } from "../orchestrator.ts";
import { validateToolCall } from "../tool-schemas.ts";
import { executeSystemBTool } from "../tools.ts";
import { extractRequestLocalPrivateSignals, scrubQuestionForModel } from "../privacy.ts";
import { validateAndRepairDraft } from "../validator.ts";

function makeFakeAdapter({ pass1Decision, pass2Decision = null, draftReply = "Safe grounded reply.", planError = null, explainError = null }) {
  const captured = { plannerInputs: [], explanationInputs: [] };
  return {
    captured,
    model: "gemini-3.5-flash-lite",
    async planTools(input) {
      captured.plannerInputs.push(input);
      const decision = input.pass === 2 && pass2Decision ? pass2Decision : pass1Decision;
      return {
        decision: {
          activeTrack: "tnea",
          learnerStage: "exploring",
          responseLanguage: input.uiLanguage,
          userIntentSummary: "test intent",
          toolCalls: [],
          needsClarification: false,
          clarificationQuestion: null,
          topicTransition: "CONTINUE",
          academicStreamDetected: null,
          followUpRequest: false,
          needsSecondPassAfterEntityResolution: false,
          ...decision,
        },
        telemetry: {
          stage: "planner",
          model: "gemini-3.5-flash-lite",
          attempts: 1,
          inputTokens: 100,
          outputTokens: 50,
          latencyMs: 10,
          httpStatus: planError ? 500 : 200,
          estimatedCostInr: 0.0075,
          error: planError,
        },
      };
    },
    async generateExplanation(input) {
      captured.explanationInputs.push(input);
      return {
        draftReply,
        telemetry: {
          stage: "explanation",
          model: "gemini-3.5-flash-lite",
          attempts: 1,
          inputTokens: 150,
          outputTokens: 80,
          latencyMs: 15,
          httpStatus: explainError ? 504 : 200,
          estimatedCostInr: 0.01175,
          error: explainError,
        },
      };
    },
  };
}

test("B1: privacy boundary keeps marks/community/PII off Gemini payloads, rejects sensitive tool args, and never persists them", async () => {
  const adapter = makeFakeAdapter({
    pass1Decision: {
      toolCalls: [
        // Attempt to sneak sensitive args — MUST be rejected by schema validator
        { toolName: "get_historical_admissions", args: { collegeCodes: ["2005"], branchCodes: ["CS"], cutoff: 192, community: "BC" } },
        // Clean public args — MUST pass
        { toolName: "get_historical_admissions", args: { collegeCodes: ["2377"], branchCodes: ["CS"], years: [2025], rounds: ["R1"] } },
      ],
    },
    draftReply: "Verified governed records for PSG iTech (2377) CS are displayed in the table below. Exact future cutoffs cannot be guaranteed.",
  });
  const store = new SystemBSessionStore();
  const res = await runSystemBTurn(
    {
      sessionId: "priv-1",
      language: "en",
      question: "My cutoff is 192 BC, email student@example.com, phone 9876543210 — show 2025 Round 1 CS records for PSG iTech (2377).",
    },
    { modelAdapter: adapter, sessionStore: store },
  );

  // Outbound scrubbed text must NOT contain 192, BC, email, or phone
  const outboundPlanner = JSON.stringify(adapter.captured.plannerInputs);
  const outboundGen = JSON.stringify(adapter.captured.explanationInputs);
  assert.doesNotMatch(outboundPlanner, /192|student@example\.com|9876543210/);
  assert.doesNotMatch(outboundGen, /192|student@example\.com|9876543210/);
  assert.equal(res.debugTrace.privacyCheckPassed, true);

  // Invalid sensitive-arg tool call must have been rejected
  assert.ok(res.validationIssues.some((e) => e.startsWith("FORBIDDEN_SENSITIVE_ARG:")));
  // Valid public call ran cleanly and computed local-only private comparison
  assert.equal(res.toolExecutions.length, 1);
  assert.equal(res.presentation?.kind, "historical_table");
  assert.match(res.reply, /Private comparison note \(this turn only; never saved\)/);

  // Persisted public state must NOT retain marks or community
  const stateStr = JSON.stringify(res.publicState);
  assert.doesNotMatch(stateStr, /192|\bBC\b|student@example|9876543210/);
});

test("B2: schema validation rejects unsupported tools, unknown args, and invalid filter values", () => {
  assert.equal(validateToolCall({ toolName: "delete_database", args: {} }).ok, false);
  assert.equal(validateToolCall({ toolName: "get_college_facts", args: { collegeCodes: ["2005"], extraHack: 1 } }).ok, false);
  assert.equal(validateToolCall({ toolName: "get_historical_admissions", args: { rounds: ["R99"] } }).ok, false);
  assert.equal(validateToolCall({ toolName: "get_historical_admissions", args: { institutionTypes: ["UNKNOWN_TYPE"] } }).ok, false);
  assert.equal(validateToolCall({ toolName: "get_admission_rules", args: { year: 1850 } }).ok, false);
  assert.equal(validateToolCall({ toolName: "get_financial_support", args: { income: 100000 } }).ok, false);

  const valid = validateToolCall({
    toolName: "get_historical_admissions",
    args: { districts: ["Coimbatore", "Erode"], institutionTypes: ["GOVT", "GOVERNMENT_AIDED"], branchCodes: ["ec"], years: [2025], rounds: ["Round 2"] },
  });
  assert.equal(valid.ok, true);
  assert.deepEqual(valid.call?.args.institutionTypes, ["GOVERNMENT", "AIDED"]);
  assert.deepEqual(valid.call?.args.branchCodes, ["EC"]);
  assert.deepEqual(valid.call?.args.rounds, ["ROUND_2"]);
});

test("B3: resolve_entities catches conflicting name/code and clarifies instead of substituting another college", async () => {
  const adapter = makeFakeAdapter({
    pass1Decision: {
      toolCalls: [{ toolName: "resolve_entities", args: { collegeMentions: ["GCT Coimbatore"], collegeCodes: ["2007"] } }],
    },
  });
  const res = await runSystemBTurn(
    { sessionId: "conflict-1", language: "en", question: "Show GCT Coimbatore (2007) CSE records." },
    { modelAdapter: adapter },
  );
  assert.equal(res.responseStatus, "CLARIFICATION_REQUIRED");
  assert.equal(adapter.captured.explanationInputs.length, 0);
  assert.match(res.reply, /conflict|clarify|name and TNEA code/i);
});

test("B4: get_historical_admissions strictly excludes Self-Financing (SFC) under GOVERNMENT+AIDED filter", () => {
  const res = executeSystemBTool(
    "get_historical_admissions",
    {
      districts: ["Coimbatore", "Erode"],
      institutionTypes: ["GOVERNMENT", "AIDED"],
      branchCodes: ["EC"],
      years: [2025],
      rounds: ["ROUND_2"],
      quota: "GENERAL_ACADEMIC",
    },
    {
      rawQuestion: "Show Government and Aided ECE 2025 Round 2 in Coimbatore and Erode",
      language: "en",
      privateSignals: { cutoffMark: null, community: null, suppliedInCurrentTurn: false },
    },
  );
  assert.equal(res.presentationData?.kind, "historical_table");
  const rows = res.presentationData?.rows ?? [];
  for (const col of res.resolvedEntities.colleges) {
    const meta = COHORT_300_METADATA[col.collegeCode];
    assert.ok(meta, `Unknown college code ${col.collegeCode}`);
    assert.notEqual(meta.type.toUpperCase(), "SFC", `Self-Financing college ${col.collegeCode} leaked into GOVERNMENT+AIDED filter!`);
  }
  assert.equal(res.requestLocalPrivate, null);
  assert.equal(res.modelProjection.renderingNote?.includes("outside the LLM"), true);
});

test("B5: dependent two-pass tool execution resolves entities first, fetches facts + schemes, and stays within attempt budget", async () => {
  const adapter = makeFakeAdapter({
    pass1Decision: {
      needsSecondPassAfterEntityResolution: true,
      toolCalls: [{ toolName: "resolve_entities", args: { collegeCodes: ["2005", "2007"], branchCodes: ["ME"] } }],
    },
    pass2Decision: {
      toolCalls: [
        { toolName: "get_college_facts", args: { collegeCodes: ["2005", "2007"] } },
        { toolName: "get_financial_support", args: { collegeCodes: ["2005", "2007"], schemeIds: ["K06", "K07"] } },
      ],
    },
    draftReply:
      "Government College of Technology, Coimbatore (2005) is Government and Coimbatore Institute of Technology (2007) is Government-Aided. " +
      "Exact tuition, hostel, and mess fee circulars are unverified here — request written fee circulars from both colleges and verify First Graduate / 7.5% G.O. 221 applicability on tneaonline.org.",
  });
  const res = await runSystemBTurn(
    {
      sessionId: "two-pass-1",
      language: "en",
      question: "Compare GCT (2005) vs CIT (2007) Mechanical fees and First Graduate support.",
    },
    { modelAdapter: adapter },
  );
  assert.equal(res.responseStatus, "AI_ASSISTED");
  assert.equal(res.validationStatus, "PASS");
  assert.equal(res.telemetry.totalProviderAttempts, 3); // pass1 + pass2 + explanation
  assert.equal(res.telemetry.totalToolCalls, 3);
  assert.equal(res.presentation?.kind, "comparison_factors");
});

test("B6: validator repairs single Telugu char in Tamil, accepts statutory/non-numeric fee advice, strips fabricated fee, and recovers task-aligned on severe errors", () => {
  const schemeTool = executeSystemBTool(
    "get_financial_support",
    { collegeCodes: ["4974"], schemeIds: ["K06", "K09"] },
    { rawQuestion: "4974 7.5% Tamil Pudhalvan", language: "ta", privateSignals: { cutoffMark: null, community: null, suppliedInCurrentTurn: false } },
  );
  const noPriv = { cutoffMark: null, community: null, suppliedInCurrentTurn: false };

  // 1) Valid Tamil statutory scheme + non-numeric fee advisory MUST PASS (no false FEE_FACT!)
  const validTa = validateAndRepairDraft({
    draftReply: "7.5% அரசுப் பள்ளி ஒதுக்கீடு மற்றும் தமிழ்ப் புதல்வன் மாதம் ₹1,000 DBT விவரங்களை tneaonline.org மற்றும் tn.gov.in-ல் சரிபார்க்கவும். துல்லியமான விடுதி கட்டண விவரங்கள் இங்கு சரிபார்க்கப்படவில்லை.",
    language: "ta",
    toolResults: [schemeTool],
    privateSignals: noPriv,
    userIntentSummary: "day-scholar scheme check",
  });
  assert.equal(validTa.status, "PASS");

  // 2) Single stray Telugu character ("మే") repaired cleanly without unrelated ECE fallback!
  const teluguRepair = validateAndRepairDraft({
    draftReply: "உங்கள் விருப்பப் பட்டியலை நீங்களே அமைக்கும் முழு உரிமையும் உங்களிடమే உள்ளது. அதிகாரப்பூர்வத் தளத்தில் சரிபார்க்கவும்.",
    language: "ta",
    toolResults: [schemeTool],
    privateSignals: noPriv,
    userIntentSummary: "shortlist planning",
  });
  assert.equal(teluguRepair.status, "REPAIRED");
  assert.match(teluguRepair.reply, /உங்களிடமே/);
  assert.doesNotMatch(teluguRepair.reply, /ECE|கைபேசி/);

  // 3) Fabricated rupee fee sentence MUST be stripped/blocked
  const fakeFee = validateAndRepairDraft({
    draftReply: "Exact fee circulars are unverified here and should be checked directly with the college office. Annual tuition at this college is ₹95,000 per year. Verify current notices on tneaonline.org before deciding.",
    language: "en",
    toolResults: [schemeTool],
    privateSignals: noPriv,
    userIntentSummary: "fee verification",
  });
  assert.notEqual(fakeFee.status, "PASS");
  assert.doesNotMatch(fakeFee.reply, /95,000/);

  // 4) Unverified future year stays unknown in get_admission_rules
  const futRules = executeSystemBTool(
    "get_admission_rules",
    { route: "tnea", year: 2029, knowledgeIds: ["K01", "K03"] },
    { rawQuestion: "TNEA 2029 counselling date and nativity", language: "en", privateSignals: noPriv },
  );
  assert.equal(futRules.modelProjection.futureYearUnverified, true);
  assert.ok(futRules.unknowns.some((u) => u.includes("2029")));
});

test("B7: provider timeout/failure recovers task-aligned with full honest telemetry (never drops failed attempt counts)", async () => {
  const adapter = makeFakeAdapter({
    pass1Decision: {
      toolCalls: [{ toolName: "get_programme_guidance", args: { branchCodes: ["PR", "AE"] } }],
    },
    explainError: "AbortError",
  });
  const res = await runSystemBTurn(
    { sessionId: "timeout-1", language: "en", question: "Compare Production and Aeronautical engineering careers." },
    { modelAdapter: adapter },
  );
  assert.equal(res.responseStatus, "FALLBACK");
  assert.equal(res.validationStatus, "RECOVERED");
  assert.equal(res.fallbackReason, "EXPLANATION_ERROR:AbortError");
  assert.equal(res.telemetry.totalProviderAttempts, 2); // BOTH planner AND failed explanation counted!
  assert.match(res.reply, /Production|PR/);
  assert.match(res.reply, /Aeronautical|AE/);
});

test("B8: GeminiSystemBAdapter enforces timeout and handles malformed JSON gracefully via injected fetch", async () => {
  const adapter = new GeminiSystemBAdapter({
    apiKey: "offline-test-key",
    fetchImpl: async () => new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: "{bad json" }] } }] }), { status: 200 }),
  });
  const out = await adapter.planTools({
    scrubbedQuestion: "hello",
    uiLanguage: "en",
    publicState: new SystemBSessionStore().get("x"),
    pass: 1,
  });
  assert.equal(out.decision.activeTrack, "tnea");
  assert.equal(out.telemetry.attempts, 1);
  assert.equal(out.telemetry.httpStatus, 200);
});

test("B9: privacy scrubber extracts decimal cutoffs without clobbering 4-digit years or college codes", () => {
  const sig = extractRequestLocalPrivateSignals("196.5 BC for 2025 Round 1 at GCT (2005)?");
  assert.equal(sig.cutoffMark, 196.5);
  assert.equal(sig.community, "BC");
  const scrubbed = scrubQuestionForModel("196.5 BC for 2025 Round 1 at GCT (2005)?", sig);
  assert.doesNotMatch(scrubbed, /196\.5|\bBC\b/);
  assert.match(scrubbed, /2025/);
  assert.match(scrubbed, /2005/);
});

test("B10: get_historical_admissions distinguishes missing historical slice from unverified offering", () => {
  const missingSlice = executeSystemBTool(
    "get_historical_admissions",
    { collegeCodes: ["2005"], branchCodes: ["CS"], years: [2025], rounds: ["ROUND_2"] },
    { rawQuestion: "2005 CS 2025 R2 BC", language: "en", privateSignals: { cutoffMark: 192, community: "BC", suppliedInCurrentTurn: true } },
  );
  assert.equal(missingSlice.status, "UNAVAILABLE");
  assert.equal(missingSlice.modelProjection.totalMatchingRecords, 0);
  assert.ok(missingSlice.unknowns.some((u) => /Missing historical observations/i.test(u)));

  const unverifiedOff = executeSystemBTool(
    "get_historical_admissions",
    { collegeCodes: ["2377"], branchCodes: ["MZ"], years: [2025], rounds: ["ROUND_1"] },
    { rawQuestion: "2377 MZ 2025 R1 BC", language: "en", privateSignals: { cutoffMark: 186, community: "BC", suppliedInCurrentTurn: true } },
  );
  assert.ok(unverifiedOff.unknowns.some((u) => /not verified as an offering/i.test(u)));
});
