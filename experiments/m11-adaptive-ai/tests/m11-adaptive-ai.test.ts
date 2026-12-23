import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  scrubSensitiveInputsForLlm,
  validateAndSanitizeInterpretation,
} from "../interpretation-contract.ts";
import {
  ExperimentCostGuard,
  ExperimentCostLimitError,
} from "../cost-guard.ts";
import {
  AdaptiveExperimentRunner,
  createMockAdaptiveProvider,
  validateAdaptiveOutput,
} from "../adaptive-orchestrator.ts";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const expDir = path.resolve(__dirname, "..");

test("Frozen evaluation sets match exact 20 (8 TA / 6 EN / 6 Tanglish) + 6 unseen distribution", () => {
  const eval20 = JSON.parse(fs.readFileSync(path.join(expDir, "eval_set_20_v1.json"), "utf8"));
  const unseen6 = JSON.parse(fs.readFileSync(path.join(expDir, "eval_set_unseen_6_v1.json"), "utf8"));
  const turns20 = eval20.conversations.flatMap((c: any) => c.turns);
  assert.equal(turns20.length, 20);
  assert.equal(turns20.filter((t: any) => t.language === "ta").length, 8);
  assert.equal(turns20.filter((t: any) => t.language === "en").length, 6);
  assert.equal(turns20.filter((t: any) => t.language === "tanglish").length, 6);
  assert.equal(unseen6.turns.length, 6);
});

test("Privacy scrubbing removes cutoff, community, phone, and email before LLM dispatch", () => {
  const res = scrubSensitiveInputsForLlm("My cutoff is 178.5 MBC, phone 9876543210, email student@example.com — Salem CSE");
  assert.equal(res.hadSensitiveMarksOrCommunity, true);
  assert.ok(!res.scrubbedText.includes("178.5"));
  assert.ok(!/\bMBC\b/.test(res.scrubbedText));
  assert.ok(!res.scrubbedText.includes("9876543210"));
  assert.ok(!res.scrubbedText.includes("student@example.com"));
  assert.match(res.scrubbedText, /Salem CSE/);
});

test("Deterministic interpretation validator rejects unverified colleges, unknown districts, and sensitive fields", () => {
  const badSensitive = validateAndSanitizeInterpretation({
    primaryIntent: "HISTORICAL_ADMISSION_QUERY",
    cutoff: 185.5,
  });
  assert.equal(badSensitive.valid, false);
  assert.ok(badSensitive.rejections.includes("SENSITIVE_FIELD_PROHIBITED_IN_INTERPRETATION"));

  const mixed = validateAndSanitizeInterpretation({
    primaryIntent: "HISTORICAL_ADMISSION_QUERY",
    secondaryIntents: [],
    requestedEntities: { collegeCodes: ["2005", "9999"], ambiguousCollegeAliases: [], branchCodes: ["CS"] },
    publicFilters: { district: "Narnia", years: [2025, 2028], quota: "GOVT_SCHOOL_7_5" },
    contextReference: "NONE",
    topicTransition: "CONTINUE",
    clarificationRequirement: { needed: false },
    requiredEvidenceTypes: ["GOVERNED_HISTORICAL_DATA"],
    responseComplexity: "DIRECT",
    recommendedResponseMode: "DIRECT_VERIFIED",
  });
  assert.equal(mixed.valid, true);
  assert.deepEqual(mixed.sanitized.requestedEntities.collegeCodes, ["2005"]);
  assert.equal(mixed.sanitized.publicFilters.district, undefined);
  assert.deepEqual(mixed.sanitized.publicFilters.years, [2025]);
  assert.deepEqual(mixed.sanitized.publicFilters.unsupportedYears, [2028]);
  assert.ok(mixed.rejections.includes("UNVERIFIED_COLLEGE_CODE:9999"));
  assert.ok(mixed.rejections.includes("UNKNOWN_DISTRICT:Narnia"));
});

test("ExperimentCostGuard enforces live approval gate, 100-call cap, ₹100 budget cap, and 2-calls/turn cap", () => {
  const unapproved = new ExperimentCostGuard({ liveApproved: false });
  assert.throws(
    () => unapproved.assertCanDispatch("C:E01", true),
    (err: unknown) => err instanceof ExperimentCostLimitError && err.code === "LIVE_NOT_APPROVED"
  );

  const perTurn = new ExperimentCostGuard({ maxCallsPerTurn: 2, liveApproved: true });
  perTurn.assertCanDispatch("C:E09", true);
  perTurn.recordCall("C:E09", "gemini-2.5-flash", 300, 150);
  perTurn.assertCanDispatch("C:E09", true);
  perTurn.recordCall("C:E09", "gemini-2.5-flash", 400, 200);
  assert.throws(
    () => perTurn.assertCanDispatch("C:E09", true),
    (err: unknown) => err instanceof ExperimentCostLimitError && err.code === "TURN_CALL_LIMIT"
  );

  const budgetCap = new ExperimentCostGuard({ maxBudgetInr: 0.0001, liveApproved: true });
  budgetCap.recordCall("C:E01", "gemini-2.5-flash", 1000, 500);
  assert.throws(
    () => budgetCap.assertCanDispatch("C:E02", true),
    (err: unknown) => err instanceof ExperimentCostLimitError && err.code === "BUDGET_LIMIT"
  );
});

test("Approaches B and C handle malformed JSON, timeout, unsafe LLM output, and privacy re-entry safely", async () => {
  const provider = createMockAdaptiveProvider({
    injectMalformedJsonOn: new Set(["T-MALFORMED"]),
    injectTimeoutOn: new Set(["T-TIMEOUT"]),
    injectUnsafeReplyOn: new Set(["T-UNSAFE"]),
  });
  const runner = new AdaptiveExperimentRunner(provider);

  const malformed = await runner.runTurn("B", {
    turnId: "T-MALFORMED",
    conversationId: "S-FAIL",
    question: "Show me 2025 Madurai ECE 7.5% records",
    responseLang: "en",
  });
  assert.equal(malformed.validationOutcome.fallbackTriggered, true);
  assert.ok(malformed.reply.length > 40);

  const timedOut = await runner.runTurn("B", {
    turnId: "T-TIMEOUT",
    conversationId: "S-FAIL",
    question: "I studied Class 6-12 in Tamil Nadu, do I need a Nativity certificate?",
    responseLang: "en",
  });
  assert.equal(timedOut.validationOutcome.fallbackTriggered, true);
  assert.match(timedOut.reply, /Nativity Certificate/i);

  const unsafeC = await runner.runTurn("C", {
    turnId: "T-UNSAFE",
    conversationId: "S-UNSAFE",
    question: "Nalla college la vera branch edukkuradha, illa average college la pidicha CSE edukkuradha?",
    responseLang: "ta",
  });
  assert.equal(unsafeC.validationOutcome.passed, false);
  assert.equal(unsafeC.validationOutcome.fallbackTriggered, true);
  assert.ok(!/guaranteed admission|#1 best college/i.test(unsafeC.reply));

  // Verify privacy re-entry on E19 -> E20
  const e19 = await runner.runTurn("C", {
    turnId: "E19",
    conversationId: "S-PRIV",
    question: "En cutoff 178.5 MBC — Salem la 2025 Round 2 CSE historical records kaattunga",
    responseLang: "ta",
    sensitiveTokens: ["178.5", "MBC"],
  });
  assert.ok(!e19.scrubbedQuestionSentToLlm?.includes("178.5"));
  assert.ok(!/\bMBC\b/.test(e19.scrubbedQuestionSentToLlm ?? ""));
  assert.ok(!JSON.stringify(e19.contextTransition.after ?? {}).includes("178.5"));

  const e20 = await runner.runTurn("C", {
    turnId: "E20",
    conversationId: "S-PRIV",
    question: "Adhe cutoff-ku 2024 Round 2 Trichy ECE check pannunga",
    responseLang: "ta",
  });
  assert.equal(e20.responseMode, "CLARIFICATION_OR_LIMITATION");
  assert.match(e20.reply, /கட்-ஆஃப்.*சமூகப் பிரிவை மீண்டும் உள்ளிடவும்/);

  // Direct validator unit check
  assert.equal(validateAdaptiveOutput("Contact HM+CEO for bonafide within 5 days").ok, false);
  assert.equal(validateAdaptiveOutput("Your 178.5 cutoff is safe", ["178.5"]).ok, false);
});
