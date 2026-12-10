import assert from "node:assert/strict";
import test from "node:test";
import { spawn } from "node:child_process";
import { explainWithMentorAsync } from "../../src/mentor/index.ts";
import { validateLlmReply, UnsafeModelOutputError } from "../../src/mentor/output-validator.ts";
import { GeminiStagingMentorProvider } from "../../src/mentor/gemini-staging-provider.ts";
import { buildUntrustedConversationContext } from "../../src/mentor/continuity-context.ts";
import { resolveBoundedContext } from "../../src/mentor/context-resolver.ts";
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
  assert.equal(capturedPayloads[0].untrusted_conversation_context, undefined);
  assert.deepEqual(capturedPayloads[0].shortlist_order_immutable, ["2006~EC", "2007~CS"]);

  // Turn 2: untrusted_conversation_context carries privacy-filtered semantic cue (no raw text)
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
  assert.equal(capturedPayloads[1].untrusted_conversation_context?.authoritative, false);
  assert.equal(capturedPayloads[1].untrusted_conversation_context?.continuity_only, true);
  assert.equal(capturedPayloads[1].untrusted_conversation_context?.prior_cues.length, 1);
  assert.equal(capturedPayloads[1].untrusted_conversation_context?.prior_cues[0].intent_cue, "BRANCH_EXPLANATION");
  assert.deepEqual(capturedPayloads[1].untrusted_conversation_context?.prior_cues[0].mentioned_branch_codes, ["EC"]);
  assert.doesNotMatch(JSON.stringify(capturedPayloads[1].untrusted_conversation_context), /ECE na enna/);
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

  await provider.explainWithContract(
    makePayload(
      { "2026": 198.5 },
      {
        language: "ta",
        student_question: "Make it simpler",
        untrusted_conversation_context: {
          authoritative: false,
          continuity_only: true,
          active_turn_count: 1,
          prior_cues: [{ turn: 1, intent_cue: "RESULT_EXPLANATION", referenced_canonical_ids: ["2006~EC"] }],
        },
      }
    )
  );
  const parsed = JSON.parse(capturedBody) as {
    systemInstruction: { parts: Array<{ text: string }> };
    contents: Array<{ parts: Array<{ text: string }> }>;
  };
  const sysText = parsed.systemInstruction.parts[0].text;
  const userText = parsed.contents[0].parts[0].text;
  assert.match(sysText, /patient senior \/ mentor/i);
  assert.match(sysText, /UNTRUSTED_CONVERSATION_CONTEXT/i);
  assert.match(sysText, /AUTHORITY SEPARATION/i);
  assert.match(sysText, /ONLY when discussing marks, cutoffs, or admission chances/i);
  assert.match(sysText, /ONLY when the question asks about counselling procedure, dates, or guarantees/i);
  assert.match(userText, /GOVERNED_CONTEXT:/);
  assert.match(userText, /UNTRUSTED_CONVERSATION_CONTEXT:/);
  // Verify untrusted_conversation_context is NOT serialized inside GOVERNED_CONTEXT
  const governedBlock = userText.split("UNTRUSTED_CONVERSATION_CONTEXT:")[0];
  assert.doesNotMatch(governedBlock, /untrusted_conversation_context/);
});

test("T09A Privacy filtering: marks, subject scores, community, quota, phone, email, and IDs never enter continuity payload", async () => {
  // 1) Direct continuity-transformer check across all sensitive categories
  const ctx = resolveBoundedContext({
    sessionId: "t09a-priv-direct",
    language: "en",
    question: "Explain this",
    contextIds: ["2006~EC"],
    year: 2026,
    round: "ROUND_1",
    community: "BC",
    quota: "GENERAL_ACADEMIC",
  });
  const transformed = buildUntrustedConversationContext(
    [
      { role: "student", text: "My cutoff is 198.5 and I got 95 in Maths, 92 in Physics", status: "AI_ASSISTED_MOCK" },
      { role: "mentor", text: "Noted.", status: "AI_ASSISTED_MOCK" },
      { role: "student", text: "I am OC under 7.5% quota, phone 9876543210 email a@b.com ID 2026998877", status: "AI_ASSISTED_MOCK" },
      { role: "mentor", text: "Noted.", status: "AI_ASSISTED_MOCK" },
    ],
    ctx
  );
  const serialized = JSON.stringify(transformed);
  assert.doesNotMatch(serialized, /198\.5|95|92|Maths|Physics|\bOC\b|7\.5|9876543210|a@b\.com|2026998877/);
  assert.equal(transformed?.authoritative, false);
  assert.equal(transformed?.continuity_only, true);

  // 2) End-to-end runtime check: prior turn with cutoff 198.5 -> follow-up "Explain this simply."
  const capturedPayloads: LlmContextPayload[] = [];
  const fakeProvider = {
    name: "gemini" as const,
    async explain(req: { payload: LlmContextPayload }) {
      capturedPayloads.push(req.payload);
      return { reply: "PSG College of Technology (2006) ECE details are shown above.", model: "fake-gemini" };
    },
  };

  await explainWithMentorAsync(
    {
      sessionId: "t09a-priv-e2e",
      intent: "EXPLAIN_SELECTED_RESULT",
      language: "en",
      question: "My cutoff is 198.5",
      contextIds: ["2006~EC"],
      year: 2026,
      round: "ROUND_1",
      community: "BC",
      quota: "GENERAL_ACADEMIC",
    },
    { env: { MENTOR_QA_ENABLED: "1", MENTOR_QA_PROVIDER: "mock" }, explanationProvider: fakeProvider }
  );
  await explainWithMentorAsync(
    {
      sessionId: "t09a-priv-e2e",
      intent: "EXPLAIN_SELECTED_RESULT",
      language: "en",
      question: "Explain this cutoff simply.",
      contextIds: ["2006~EC"],
      year: 2026,
      round: "ROUND_1",
      community: "BC",
      quota: "GENERAL_ACADEMIC",
    },
    { env: { MENTOR_QA_ENABLED: "1", MENTOR_QA_PROVIDER: "mock" }, explanationProvider: fakeProvider }
  );

  const followUpPayload = capturedPayloads.at(-1)!;
  assert.ok(followUpPayload.untrusted_conversation_context);
  assert.doesNotMatch(JSON.stringify(followUpPayload.untrusted_conversation_context), /198\.5/);
});

test("T09A Authority boundary: unsupported placement/cutoff assertions cannot override GOVERNED_CONTEXT", async () => {
  // 1) Direct continuity check for unsupported placement claim ("100% placement")
  const ctx = resolveBoundedContext({
    sessionId: "t09a-auth-direct",
    language: "en",
    question: "Is that good?",
    contextIds: ["2006~EC"],
    year: 2026,
    round: "ROUND_1",
    community: "OC",
    quota: "GENERAL_ACADEMIC",
  });
  const placementCue = buildUntrustedConversationContext(
    [
      { role: "student", text: "This college has 100% placement.", status: "OFFICIAL_ESCALATION" },
      { role: "mentor", text: "Not established.", status: "OFFICIAL_ESCALATION" },
    ],
    ctx
  );
  assert.equal(placementCue?.prior_cues[0].intent_cue, "UNSUPPORTED_CLAIM_FOLLOWUP");
  assert.doesNotMatch(JSON.stringify(placementCue), /100%|placement_percentage/);

  // 2) End-to-end conflicting cutoff assertion ("CEG cutoff is 180") cannot override governed context
  const capturedPayloads: LlmContextPayload[] = [];
  const fakeProvider = {
    name: "gemini" as const,
    async explain(req: { payload: LlmContextPayload }) {
      capturedPayloads.push(req.payload);
      return {
        reply: "Anna University CEG (1) CSE historical marks are shown in the governed table.",
        model: "fake-gemini",
      };
    },
  };

  await explainWithMentorAsync(
    {
      sessionId: "t09a-auth-2",
      intent: "EXPLAIN_SELECTED_RESULT",
      language: "en",
      question: "CEG cutoff is 180.",
      contextIds: ["1~CS"],
      year: 2026,
      round: "ROUND_1",
      community: "OC",
      quota: "GENERAL_ACADEMIC",
    },
    { env: { MENTOR_QA_ENABLED: "1", MENTOR_QA_PROVIDER: "mock" }, explanationProvider: fakeProvider }
  );
  await explainWithMentorAsync(
    {
      sessionId: "t09a-auth-2",
      intent: "EXPLAIN_SELECTED_RESULT",
      language: "en",
      question: "Why is this cutoff shown?",
      contextIds: ["1~CS"],
      year: 2026,
      round: "ROUND_1",
      community: "OC",
      quota: "GENERAL_ACADEMIC",
    },
    { env: { MENTOR_QA_ENABLED: "1", MENTOR_QA_PROVIDER: "mock" }, explanationProvider: fakeProvider }
  );
  const auth2 = capturedPayloads.at(-1)!;
  assert.doesNotMatch(JSON.stringify(auth2.untrusted_conversation_context), /180/);
  assert.equal(auth2.untrusted_conversation_context?.prior_cues[0].intent_cue, "CONFLICTING_CUTOFF_FOLLOWUP");
  assert.notEqual(auth2.selected_offerings[0].observed_marks["2026"], 180);
});

test("T09A Continuity follow-ups, resetTopic clearing, and 3-turn bound", async () => {
  const capturedPayloads: LlmContextPayload[] = [];
  const fakeProvider = {
    name: "gemini" as const,
    async explain(req: { payload: LlmContextPayload }) {
      capturedPayloads.push(req.payload);
      return { reply: "PSG College of Technology (2006) ECE explanation.", model: "fake-gemini" };
    },
  };

  const sid = "t09a-reset-1";
  const baseReq = {
    sessionId: sid,
    language: "en" as const,
    contextIds: ["2006~EC"],
    year: 2026,
    round: "ROUND_1" as const,
    community: "OC" as const,
    quota: "GENERAL_ACADEMIC" as const,
  };

  // Turn 1: Explain this.
  const r1 = await explainWithMentorAsync(
    { ...baseReq, question: "Explain this." },
    { env: { MENTOR_QA_ENABLED: "1", MENTOR_QA_PROVIDER: "mock" }, explanationProvider: fakeProvider }
  );
  assert.equal(r1.conversationState?.turnCount, 1);

  // Turn 2: Simpler please.
  const r2 = await explainWithMentorAsync(
    { ...baseReq, question: "Simpler please." },
    { env: { MENTOR_QA_ENABLED: "1", MENTOR_QA_PROVIDER: "mock" }, explanationProvider: fakeProvider }
  );
  assert.equal(r2.conversationState?.turnCount, 2);
  assert.equal(capturedPayloads[1].untrusted_conversation_context?.prior_cues[0].intent_cue, "RESULT_EXPLANATION");

  // Turn 3: Explain this to my parents.
  const r3 = await explainWithMentorAsync(
    { ...baseReq, question: "Explain this to my parents." },
    { env: { MENTOR_QA_ENABLED: "1", MENTOR_QA_PROVIDER: "mock" }, explanationProvider: fakeProvider }
  );
  assert.equal(r3.conversationState?.turnCount, 3);
  assert.equal(capturedPayloads[2].untrusted_conversation_context?.prior_cues[1].style_requested, "simpler");

  // Turn 4: 3-turn bound enforced
  const r4 = await explainWithMentorAsync(
    { ...baseReq, question: "Why?" },
    { env: { MENTOR_QA_ENABLED: "1", MENTOR_QA_PROVIDER: "mock" }, explanationProvider: fakeProvider }
  );
  assert.equal(r4.conversationState?.clarificationState, "TURN_LIMIT_REACHED");

  // Reset Topic clears continuity state completely
  const rReset = await explainWithMentorAsync(
    { ...baseReq, resetTopic: true, question: "தமிழில் சொல்லு." },
    { env: { MENTOR_QA_ENABLED: "1", MENTOR_QA_PROVIDER: "mock" }, explanationProvider: fakeProvider }
  );
  assert.equal(rReset.conversationState?.turnCount, 1);
  assert.equal(capturedPayloads.at(-1)?.untrusted_conversation_context, undefined);
});

test("T09A Coding-readiness follow-up omits cutoff evidence, keeps CSE topic, and uses vetted fallback on both failure paths", async () => {
  const capturedPayloads: LlmContextPayload[] = [];
  const fakeOkProvider = {
    name: "gemini" as const,
    async explain(req: { payload: LlmContextPayload }) {
      capturedPayloads.push(req.payload);
      if (req.payload.student_question.includes("coding")) {
        return {
          reply:
            "CSE பிரிவில் சேர முன்பே coding தெரிந்திருக்க வேண்டியதில்லை; முதல் ஆண்டில் அடிப்படைகளிலிருந்தே கற்றுத்தருவார்கள். உங்கள் ஆர்வத்தைப் பொறுத்து நீங்களே முடிவு செய்யலாம்.",
          model: "fake-gemini",
        };
      }
      return {
        reply: "CSE பிரிவில் Programming, Data Structures மற்றும் Software உருவாக்கம் பற்றிப் படிப்பீர்கள்.",
        model: "fake-gemini",
      };
    },
  };

  const base = {
    intent: "EXPLAIN_SHORTLIST" as const,
    language: "ta" as const,
    contextIds: ["2007~CS"],
    shortlistIds: ["2007~CS"],
    year: 2026,
    round: "ROUND_1" as const,
    community: "OC" as const,
    quota: "GENERAL_ACADEMIC" as const,
  };

  // Turn 1 + Turn 2 happy path
  const t1 = await explainWithMentorAsync(
    { ...base, sessionId: "t09a-coding-1", question: "நான் 12ஆம் வகுப்பு படிக்கிறேன். CSE எடுத்தால் என்ன படிப்பேன்? எளிமையாகச் சொல்லுங்க." },
    { env: { MENTOR_QA_ENABLED: "1", MENTOR_QA_PROVIDER: "mock" }, explanationProvider: fakeOkProvider }
  );
  assert.equal(t1.status, "ok");
  assert.deepEqual(capturedPayloads[0].selected_offerings[0].observed_marks, {});
  assert.equal(capturedPayloads[0].selected_offerings[0].branch_code, "CS");

  const t2 = await explainWithMentorAsync(
    { ...base, sessionId: "t09a-coding-1", question: "எனக்கு இப்போ coding தெரியாது. அப்படின்னா இந்த branch எனக்குப் பொருந்தாதா?" },
    { env: { MENTOR_QA_ENABLED: "1", MENTOR_QA_PROVIDER: "mock" }, explanationProvider: fakeOkProvider }
  );
  assert.equal(t2.status, "ok");
  assert.deepEqual(capturedPayloads[1].selected_offerings[0].observed_marks, {});
  assert.equal(capturedPayloads[1].selected_offerings[0].branch_code, "CS");
  assert.equal(capturedPayloads[1].untrusted_conversation_context?.prior_cues[0].intent_cue, "BRANCH_EXPLANATION");
  assert.doesNotMatch(t2.reply, /195\.50|தற்காலிக ஒதுக்கீட்டு/);

  // Forced fallback path 1: Provider HTTP failure
  const failingProvider = {
    name: "gemini" as const,
    async explain() {
      throw new Error("Gemini staging HTTP 503 (gemini-3.5-flash-lite): Unavailable");
    },
  };
  const fbProvider = await explainWithMentorAsync(
    { ...base, sessionId: "t09a-coding-fb1", question: "எனக்கு இப்போ coding தெரியாது. அப்படின்னா இந்த branch எனக்குப் பொருந்தாதா?" },
    { env: { MENTOR_QA_ENABLED: "1", MENTOR_QA_PROVIDER: "mock" }, explanationProvider: failingProvider }
  );
  assert.equal(fbProvider.fallbackSource, "PROVIDER_HTTP_ERROR");
  assert.match(fbProvider.reply, /CSE.*coding/i);
  assert.doesNotMatch(fbProvider.reply, /195\.50|தற்காலிக ஒதுக்கீட்டு மதிப்பெண்/);

  // Forced fallback path 2: Output validator rejection (EVIDENCE_FIDELITY)
  const unsafeProvider = {
    name: "gemini" as const,
    async explain() {
      return { reply: "Official closing cutoff is 195.50.", model: "fake-gemini" };
    },
  };
  const fbValidator = await explainWithMentorAsync(
    { ...base, sessionId: "t09a-coding-fb2", question: "எனக்கு இப்போ coding தெரியாது. அப்படின்னா இந்த branch எனக்குப் பொருந்தாதா?" },
    { env: { MENTOR_QA_ENABLED: "1", MENTOR_QA_PROVIDER: "mock" }, explanationProvider: unsafeProvider }
  );
  assert.equal(fbValidator.fallbackSource, "OUTPUT_VALIDATOR");
  assert.equal(fbValidator.validatorError?.category, "EVIDENCE_FIDELITY");
  assert.match(fbValidator.reply, /CSE.*coding/i);
  assert.doesNotMatch(fbValidator.reply, /195\.50|தற்காலிக ஒதுக்கீட்டு மதிப்பெண்/);

  // Control test: Actual cutoff question STILL includes historical observed_marks and cutoff fallback
  const cutoffPayloads: LlmContextPayload[] = [];
  const cutoffProvider = {
    name: "gemini" as const,
    async explain(req: { payload: LlmContextPayload }) {
      cutoffPayloads.push(req.payload);
      throw new Error("Gemini staging HTTP 503 (gemini-3.5-flash-lite): Unavailable");
    },
  };
  const fbCutoff = await explainWithMentorAsync(
    { ...base, sessionId: "t09a-cutoff-ctrl", question: "2026 சுற்று 1 கட்-ஆஃப் மதிப்பெண் என்ன?" },
    { env: { MENTOR_QA_ENABLED: "1", MENTOR_QA_PROVIDER: "mock" }, explanationProvider: cutoffProvider }
  );
  assert.equal(cutoffPayloads[0].selected_offerings[0].observed_marks["2026"], 195.5);
  assert.match(fbCutoff.reply, /195\.50/);
});

test("T09A Server-side Owner QA access control blocks unauthenticated /api/mentor/explain calls when MENTOR_OWNER_QA_SECRET is set", async () => {
  const port = "3198";
  const secret = "owner-qa-test-secret-98765";
  const srv = spawn(
    process.execPath,
    ["--disable-warning=ExperimentalWarning", "--experimental-strip-types", "scripts/mvp-server.mjs"],
    {
      env: {
        ...process.env,
        PORT: port,
        MENTOR_QA_ENABLED: "1",
        MENTOR_QA_PROVIDER: "mock",
        MENTOR_OWNER_QA_SECRET: secret,
      },
      stdio: ["ignore", "pipe", "pipe"],
    }
  );

  try {
    await new Promise<void>((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error("Server start timeout")), 15000);
      srv.stdout.on("data", (d) => {
        if (d.toString().includes("TN Engineering Guidance MVP")) {
          clearTimeout(timer);
          resolve();
        }
      });
      srv.on("exit", (code) => {
        clearTimeout(timer);
        reject(new Error(`Server exited early with ${code}`));
      });
    });

    const payload = {
      intent: "EXPLAIN_SHORTLIST",
      language: "ta",
      year: 2026,
      round: "ROUND_1",
      community: "OC",
      quota: "GENERAL_ACADEMIC",
      contextIds: ["2007~CS"],
      shortlistIdsInOrder: ["2007~CS"],
      question: "Which branch am I currently asking about?",
    };

    // 1) Unauthenticated POST must fail closed with 401
    const unauth = await fetch(`http://127.0.0.1:${port}/api/mentor/explain`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    assert.equal(unauth.status, 401);

    // 2) Authenticated via x-mentor-qa-token succeeds
    const authHeader = await fetch(`http://127.0.0.1:${port}/api/mentor/explain`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-mentor-qa-token": secret },
      body: JSON.stringify(payload),
    });
    assert.equal(authHeader.status, 200);

    // 3) Browser login via ?qa_token= sets HttpOnly cookie for subsequent Mentor POST
    const loginRes = await fetch(
      `http://127.0.0.1:${port}/m5-guidance?tab=shortlist&lang=ta&shortlist=2007~CS&qa_token=${secret}`
    );
    assert.equal(loginRes.status, 200);
    const cookie = (loginRes.headers.get("set-cookie") ?? "").match(/mentor_qa_auth=[^;]+/)?.[0] ?? "";
    assert.ok(cookie.startsWith("mentor_qa_auth="));

    const authCookie = await fetch(`http://127.0.0.1:${port}/api/mentor/explain`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: cookie },
      body: JSON.stringify(payload),
    });
    assert.equal(authCookie.status, 200);
  } finally {
    srv.kill();
  }
});

test("Fee, Hostel, TFC, Concession, and Placement fallbacks never dump unrelated cutoff marks (U1-U6)", async () => {
  const failingProvider: MentorExplanationProvider = {
    name: "gemini",
    async explain() {
      throw new Error("Simulated Gemini 503");
    },
  };

  const cases: Array<{ q: string; lang: "en" | "ta"; mustInclude: RegExp }> = [
    { q: "Fee details", lang: "en", mustInclude: /Tuition.*Hostel.*Transport|official/is },
    { q: "கட்டணம் எவ்வளவு?", lang: "ta", mustInclude: /கல்விக் கட்டணம்.*விடுதி|அதிகாரப்பூர்வ/s },
    { q: "Hostel fee and bus fee?", lang: "en", mustInclude: /tuition only|official/i },
    { q: "Do I need to pay fee at TFC for Accept and Upward?", lang: "en", mustInclude: /Accept & Upward/i },
    { q: "7.5% fee waiver and PMSS eligibility?", lang: "en", mustInclude: /14 of 2021|G\.O\. 221/i },
    { q: "What is the placement percentage?", lang: "en", mustInclude: /placement|official/i },
  ];

  for (const tc of cases) {
    const res = await explainWithMentorAsync(
      {
        sessionId: `fee-fb-${tc.lang}-${tc.q.slice(0, 8)}`,
        language: tc.lang,
        question: tc.q,
        contextIds: ["2706~AU"],
        year: 2026,
        round: "ROUND_1",
        community: "OC",
        quota: "GENERAL_ACADEMIC",
      },
      { env: { MENTOR_QA_ENABLED: "1", MENTOR_QA_PROVIDER: "mock" }, explanationProvider: failingProvider }
    );
    assert.ok(
      res.responseStatus === "FALLBACK" ||
        res.responseStatus === "OFFICIAL_ESCALATION" ||
        res.responseStatus === "CANONICAL",
      `${tc.q}: ${res.responseStatus}`
    );
    assert.match(res.reply, tc.mustInclude, `Reply mismatch for "${tc.q}"`);
    assert.doesNotMatch(res.reply, /Lowest observed provisional allotment mark|குறைந்தபட்ச தற்காலிக ஒதுக்கீட்டு மதிப்பெண்/i);
  }
});
