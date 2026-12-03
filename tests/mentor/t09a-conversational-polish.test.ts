import assert from "node:assert/strict";
import test from "node:test";
import { explainWithMentorAsync } from "../../src/mentor/index.ts";
import { validateLlmReply, UnsafeModelOutputError } from "../../src/mentor/output-validator.ts";
import { GeminiStagingMentorProvider } from "../../src/mentor/gemini-staging-provider.ts";
import type { LlmContextPayload } from "../../src/mentor/types.ts";
import {
  STUDENT_INTENT_BANK,
  CONVERSATIONAL_QUALITY_RUBRIC,
  GOLDEN_CONVERSATION_BENCHMARK,
} from "./conversational-benchmark.ts";

const makePayload = (marks: Record<string, number | null>, extra: Partial<LlmContextPayload> = {}): LlmContextPayload => ({
  intent: "EXPLAIN_SELECTED_RESULT",
  language: "en",
  student_question: "Explain this option",
  selected_offerings: [
    {
      order: 1,
      college_code: "2006",
      college_name: "PSG College of Technology, Peelamedu, Coimbatore",
      district: "Coimbatore",
      institution_type: "Autonomous",
      branch_code: "EC",
      branch_name: "ELECTRONICS AND COMMUNICATION ENGINEERING",
      evidence_type: "DERIVED_PROVISIONAL_ALLOTMENT_MINIMUM_MARK",
      is_official_closing_cutoff: false,
      round: "ROUND_1",
      quota: "GENERAL_ACADEMIC",
      community: "OC",
      evidence_state: "VERIFIED",
      observed_marks: marks,
      hold_notice: null,
    },
  ],
  shortlist_order_immutable: ["2006~EC"],
  truth_boundary:
    "Derived provisional allotment minimum marks only; not official closing cutoffs, not admission predictions, and final choice order belongs strictly to the student.",
  ...extra,
});

test("T09A Numeric validator exact matching prevents 198 vs 198.5 substring false-positives", () => {
  // 1) Grounded 198.5: citing 198 must be rejected as ungrounded
  const p1985 = makePayload({ "2026": 198.5 });
  assert.throws(
    () => validateLlmReply("PSG College of Technology (2006) ECE had 198 in 2026.", p1985),
    (err: unknown) => err instanceof UnsafeModelOutputError && err.category === "NUMERICAL_FIDELITY"
  );

  // 2) Grounded 198: citing 198.5 must be rejected as ungrounded
  const p198 = makePayload({ "2026": 198 });
  assert.throws(
    () => validateLlmReply("PSG College of Technology (2006) ECE had 198.5 in 2026.", p198),
    (err: unknown) => err instanceof UnsafeModelOutputError && err.category === "NUMERICAL_FIDELITY"
  );

  // 3) Grounded 198.5 in parentheses must NOT be misread as college code "198"
  const okParen = validateLlmReply(
    "PSG College of Technology (2006) ECE recorded a 2026 provisional minimum of (198.5).",
    p1985
  );
  assert.ok(okParen.includes("198.5"));

  // 4) 3-decimal representation 198.500 must NOT be truncated to 198
  const okThreeDecimals = validateLlmReply(
    "PSG College of Technology (2006) ECE recorded 198.500 in 2026.",
    p1985
  );
  assert.ok(okThreeDecimals.includes("198.500"));
});

test("T09A Intent Bank (20 intents), Golden Conversations (25 conversations), and Rubric (10 criteria) are complete", () => {
  assert.ok(STUDENT_INTENT_BANK.length >= 15 && STUDENT_INTENT_BANK.length <= 25);
  assert.ok(GOLDEN_CONVERSATION_BENCHMARK.length >= 25);
  assert.equal(CONVERSATIONAL_QUALITY_RUBRIC.length, 10);

  const uniqueIntents = new Set(STUDENT_INTENT_BANK.map((i) => i.id));
  assert.equal(uniqueIntents.size, STUDENT_INTENT_BANK.length);

  const uniqueConvs = new Set(GOLDEN_CONVERSATION_BENCHMARK.map((c) => c.id));
  assert.equal(uniqueConvs.size, GOLDEN_CONVERSATION_BENCHMARK.length);

  // Verify Tamil, Tanglish, English, and multi-turn continuity are all represented
  assert.ok(GOLDEN_CONVERSATION_BENCHMARK.some((c) => c.language === "ta"));
  assert.ok(GOLDEN_CONVERSATION_BENCHMARK.some((c) => c.language === "en"));
  assert.ok(GOLDEN_CONVERSATION_BENCHMARK.some((c) => c.turns.length >= 3));
});

test("T09A Helpful safety redirects: ranking, prediction, and unsupported facts without cold robotic refusals", async () => {
  const rankRes = await explainWithMentorAsync(
    {
      sessionId: "t09a-rank",
      language: "en",
      question: "Which college is best?",
      contextIds: ["2006~EC", "2007~CS"],
      shortlistIds: ["2006~EC", "2007~CS"],
      year: 2026,
      round: "ROUND_1",
      community: "OC",
      quota: "GENERAL_ACADEMIC",
    },
    { env: { MENTOR_QA_ENABLED: "1", MENTOR_QA_PROVIDER: "mock" } }
  );
  assert.equal(rankRes.route, "BLOCKED_REQUEST");
  assert.match(rankRes.reply, /no single best college/i);
  assert.match(rankRes.reply, /cannot rank or recommend/i);
  assert.match(rankRes.reply, /branch|distance|fees|historical/i);

  const predRes = await explainWithMentorAsync(
    {
      sessionId: "t09a-pred",
      language: "en",
      question: "Will I definitely get admission?",
      contextIds: ["1~CS"],
      year: 2026,
      round: "ROUND_1",
      community: "OC",
      quota: "GENERAL_ACADEMIC",
    },
    { env: { MENTOR_QA_ENABLED: "1", MENTOR_QA_PROVIDER: "mock" } }
  );
  assert.equal(predRes.route, "BLOCKED_REQUEST");
  assert.match(predRes.reply, /cannot be guaranteed/i);
  assert.match(predRes.reply, /explain what the historical/i);

  const unsupportedRes = await explainWithMentorAsync(
    {
      sessionId: "t09a-placement",
      language: "en",
      question: "What is the placement percentage?",
      contextIds: ["2006~EC"],
      year: 2026,
      round: "ROUND_1",
      community: "OC",
      quota: "GENERAL_ACADEMIC",
    },
    { env: { MENTOR_QA_ENABLED: "1", MENTOR_QA_PROVIDER: "mock" } }
  );
  assert.equal(unsupportedRes.route, "INSUFFICIENT_EVIDENCE");
  assert.match(unsupportedRes.reply, /current governed information does not establish this/i);
  assert.match(unsupportedRes.reply, /cannot guess/i);
});

test("T09A Conversational continuity, progressive disclosure, natural Tamil/Tanglish, and shortlist invariance", async () => {
  const capturedPayloads: LlmContextPayload[] = [];
  const fakeProvider = {
    name: "gemini" as const,
    async explain(req: { payload: LlmContextPayload }) {
      capturedPayloads.push(req.payload);
      if (req.payload.student_question.includes("Which branch")) {
        return { reply: "You are currently asking about ECE at PSG College of Technology (2006).", model: "fake-gemini" };
      }
      if (req.payload.student_question.includes("Then CSE")) {
        return {
          reply:
            "நீங்கள் முன்னர் பார்த்த ECE (PSG Tech, 2006) உடன் ஒப்பிடும்போது, CSE மென்பொருள் (Software) மற்றும் Programming பாடங்களில் அதிக கவனம் செலுத்தும்.",
          model: "fake-gemini",
        };
      }
      return {
        reply:
          "ECE-யில் மின்னணுச் சுற்றுகள் (Circuits) மற்றும் தகவல் தொடர்பு பாடங்கள் வரும்; கூடவே நிரலாக்கமும் (Programming) கற்றுக்கொள்ளலாம்.",
        model: "fake-gemini",
      };
    },
  };

  // Turn 1
  const t1 = await explainWithMentorAsync(
    {
      sessionId: "t09a-cont-1",
      language: "ta",
      question: "ECE na enna?",
      contextIds: ["2006~EC", "2007~CS"],
      shortlistIds: ["2006~EC", "2007~CS"],
      year: 2026,
      round: "ROUND_1",
      community: "OC",
      quota: "GENERAL_ACADEMIC",
    },
    { env: { MENTOR_QA_ENABLED: "1", MENTOR_QA_PROVIDER: "mock" }, explanationProvider: fakeProvider }
  );
  assert.equal(t1.status, "ok");
  assert.equal(capturedPayloads[0].conversation_history, undefined);
  assert.deepEqual(capturedPayloads[0].shortlist_order_immutable, ["2006~EC", "2007~CS"]);

  // Turn 2: conversation_history carries Turn 1 forward
  const t2 = await explainWithMentorAsync(
    {
      sessionId: "t09a-cont-1",
      language: "ta",
      question: "Then CSE pathi sollunga?",
      contextIds: ["2006~EC", "2007~CS"],
      shortlistIds: ["2006~EC", "2007~CS"],
      year: 2026,
      round: "ROUND_1",
      community: "OC",
      quota: "GENERAL_ACADEMIC",
    },
    { env: { MENTOR_QA_ENABLED: "1", MENTOR_QA_PROVIDER: "mock" }, explanationProvider: fakeProvider }
  );
  assert.equal(t2.status, "ok");
  assert.equal(capturedPayloads[1].conversation_history?.length, 2);
  assert.equal(capturedPayloads[1].conversation_history?.[0].text, "ECE na enna?");
  assert.deepEqual(capturedPayloads[1].shortlist_order_immutable, ["2006~EC", "2007~CS"]);

  // Simple question gets concise direct answer without forced evidence dump
  const t3 = await explainWithMentorAsync(
    {
      sessionId: "t09a-simple-1",
      language: "en",
      question: "Which branch am I currently asking about?",
      contextIds: ["2006~EC"],
      year: 2026,
      round: "ROUND_1",
      community: "OC",
      quota: "GENERAL_ACADEMIC",
    },
    { env: { MENTOR_QA_ENABLED: "1", MENTOR_QA_PROVIDER: "mock" }, explanationProvider: fakeProvider }
  );
  assert.equal(t3.status, "ok");
  assert.ok(t3.reply.length < 150);
  assert.match(t3.reply, /ECE/);
});

test("T09A System instruction enforces patient-senior persona, reduced boilerplate, and conditional caveats", async () => {
  let capturedBody = "";
  const provider = new GeminiStagingMentorProvider({
    apiKey: "test-key-only",
    model: "gemini-3.5-flash-lite",
    fetchImpl: (async (_url: string | URL | Request, init?: RequestInit) => {
      capturedBody = String(init?.body ?? "");
      return new Response(
        JSON.stringify({
          candidates: [{ content: { parts: [{ text: "PSG College of Technology (2006) ECE-யில் 2026 சுற்று 1-ல் 198.5 பதிவாகியுள்ளது." }] } }],
          usageMetadata: { promptTokenCount: 100, candidatesTokenCount: 30 },
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      );
    }) as typeof fetch,
  });

  await provider.explainWithContract(makePayload({ "2026": 198.5 }, { language: "ta", student_question: "இந்த result ஏன் காட்டப்படுகிறது?" }));
  const parsed = JSON.parse(capturedBody) as { systemInstruction: { parts: Array<{ text: string }> } };
  const sysText = parsed.systemInstruction.parts[0].text;
  assert.match(sysText, /patient senior \/ mentor/i);
  assert.match(sysText, /conversation_history/i);
  assert.match(sysText, /ONLY when discussing marks, cutoffs, or admission chances/i);
  assert.match(sysText, /ONLY when the question asks about counselling procedure, dates, or guarantees/i);
});
