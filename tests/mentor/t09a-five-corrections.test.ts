import assert from "node:assert/strict";
import test from "node:test";
import { explainWithMentorAsync } from "../../src/mentor/index.ts";
import { validateLlmReply, UnsafeModelOutputError } from "../../src/mentor/output-validator.ts";
import { MentorSessionStore } from "../../src/mentor/session-store.ts";
import type { LlmContextPayload } from "../../src/mentor/types.ts";

const makePayload = (
  branchCode: string,
  branchName: string,
  question: string
): LlmContextPayload => ({
  intent: "EXPLAIN_SELECTED_RESULT",
  language: "ta",
  student_question: question,
  selected_offerings: [
    {
      order: 1,
      college_code: "2007",
      college_name: "Coimbatore Institute of Technology, Civil Aerodrome Post, Coimbatore",
      district: "Coimbatore",
      institution_type: "AIDED",
      branch_code: branchCode,
      branch_name: branchName,
      evidence_type: "DERIVED_PROVISIONAL_ALLOTMENT_MINIMUM_MARK",
      is_official_closing_cutoff: false,
      round: "ROUND_1",
      quota: "GENERAL_ACADEMIC",
      community: "OC",
      evidence_state: "VERIFIED",
      observed_marks: { "2024": 197, "2025": 198, "2026": 195.5 },
      hold_notice: null,
    },
  ],
  shortlist_order_immutable: [`2007~${branchCode}`],
  truth_boundary: "Branch-study and coding-readiness guidance only.",
});

test("1. Entity validator accepts CSE/CS, ECE/EC, EEE/EE aliases and rejects unsupported codes", () => {
  const csPayload = makePayload("CS", "COMPUTER SCIENCE AND ENGINEERING", "CSE படிக்க முடியுமா?");
  assert.match(
    validateLlmReply("முதல் ஆண்டிலிருந்தே (CSE) அடிப்படைகளைச் சொல்லித் தருவார்கள்.", csPayload),
    /\(CSE\)/
  );

  const ecPayload = makePayload("EC", "ELECTRONICS AND COMMUNICATION ENGINEERING", "ECE படிக்க முடியுமா?");
  assert.match(
    validateLlmReply("மின்னணுவியல் மற்றும் தொடர்பு (ECE) பாடங்கள் இருக்கும்.", ecPayload),
    /\(ECE\)/
  );

  const eePayload = makePayload("EE", "ELECTRICAL AND ELECTRONICS ENGINEERING", "EEE எடுத்தால் என்ன படிப்பேன்?");
  assert.match(
    validateLlmReply("மின்சுற்றுகள் மற்றும் மின் இயந்திரங்கள் (EEE) பற்றி படிப்பீர்கள்.", eePayload),
    /\(EEE\)/
  );

  assert.throws(
    () => validateLlmReply("இதில் (BM) பாடப்பிரிவு உள்ளது.", csPayload),
    (err: unknown) => err instanceof UnsafeModelOutputError && err.category === "ENTITY_FIDELITY"
  );
});

test("2 & 3. Same-session continuity preserves Maths follow-up, enforces 3-turn provider cap, and Reset Topic starts fresh", async () => {
  const store = new MentorSessionStore();
  let providerCalls = 0;
  let turn2Continuity: unknown = null;
  let turn3Continuity: unknown = null;

  const baseReq = {
    sessionId: "fix-continuity-3turn",
    language: "ta" as const,
    contextIds: ["2007~CS"],
    shortlistIds: ["2007~CS"],
    year: 2026,
    round: "ROUND_1" as const,
    community: "OC" as const,
    quota: "GENERAL_ACADEMIC" as const,
  };

  const opts = {
    env: { MENTOR_QA_ENABLED: "1", MENTOR_QA_PROVIDER: "mock" },
    sessionStore: store,
    explanationProvider: {
      name: "gemini" as const,
      async explain({ payload }: { payload: LlmContextPayload }) {
        providerCalls++;
        if (providerCalls === 2) turn2Continuity = payload.untrusted_conversation_context ?? null;
        if (providerCalls === 3) turn3Continuity = payload.untrusted_conversation_context ?? null;
        return { reply: `Controlled response ${providerCalls} (CS).`, model: "stub" };
      },
    },
  };

  const t1 = await explainWithMentorAsync({ ...baseReq, question: "எனக்கு coding தெரியாது. CSE படிக்க முடியுமா?" }, opts);
  assert.equal(t1.conversationState.turnCount, 1);
  assert.equal(providerCalls, 1);

  const t2 = await explainWithMentorAsync({ ...baseReq, question: "எனக்கு Maths கொஞ்சம் கஷ்டம். அப்போ?" }, opts);
  assert.equal(t2.conversationState.turnCount, 2);
  assert.equal(providerCalls, 2);
  assert.ok(turn2Continuity, "Turn 2 must receive Turn 1 continuity");

  const t3 = await explainWithMentorAsync({ ...baseReq, question: "நான் இப்போ என்ன கற்றுக்கொள்ள ஆரம்பிக்கலாம்?" }, opts);
  assert.equal(t3.conversationState.turnCount, 3);
  assert.equal(providerCalls, 3);
  assert.ok(turn3Continuity, "Turn 3 must receive Turn 1-2 continuity");

  // Fourth request in same topic/session must NOT invoke provider
  const t4 = await explainWithMentorAsync({ ...baseReq, question: "நான்காவது கேள்வி கேட்கலாமா?" }, opts);
  assert.equal(providerCalls, 3);
  assert.equal(t4.route, "DETERMINISTIC");
  assert.equal(t4.responseStatus, "CLARIFICATION_REQUIRED");

  // Reset Topic starts a fresh bounded conversation
  const afterReset = await explainWithMentorAsync(
    { ...baseReq, resetTopic: true, question: "CSE எடுத்தால் என்ன படிப்பேன்?" },
    opts
  );
  assert.equal(afterReset.conversationState.turnCount, 1);
  assert.equal(providerCalls, 4);
});

test("4 & 5. Fallback answers Maths difficulty & historical provenance accurately and keeps Tamil replies in Tamil", async () => {
  const store = new MentorSessionStore();
  const failingProvider = {
    name: "gemini" as const,
    async explain() {
      throw new Error("Gemini staging HTTP 503: simulated");
    },
  };
  const base = {
    language: "ta" as const,
    year: 2026,
    round: "ROUND_1" as const,
    community: "OC" as const,
    quota: "GENERAL_ACADEMIC" as const,
  };

  const mathsFb = await explainWithMentorAsync(
    {
      ...base,
      sessionId: "fix-fb-maths",
      question: "எனக்கு Maths கொஞ்சம் கஷ்டம். அப்போ?",
      contextIds: ["2007~CS"],
      shortlistIds: ["2007~CS"],
    },
    { env: { MENTOR_QA_ENABLED: "1", MENTOR_QA_PROVIDER: "mock" }, sessionStore: store, explanationProvider: failingProvider }
  );
  assert.match(mathsFb.reply, /கணித/);
  assert.match(mathsFb.reply, /மெதுவாகக் கற்றுக்கொள்ளலாம்/);
  assert.doesNotMatch(mathsFb.reply, /முதல் ஆண்டில்/);
  assert.doesNotMatch(mathsFb.reply, /195\.50/);

  const heldWhyFb = await explainWithMentorAsync(
    {
      ...base,
      sessionId: "fix-fb-why-held",
      question: "இந்த கல்லூரி மற்றும் பாடப்பிரிவின் முந்தைய ஒதுக்கீட்டு மதிப்பெண் ஏன் காட்டப்படுகிறது?",
      contextIds: ["1516~CS"],
      shortlistIds: ["1516~CS"],
    },
    { env: { MENTOR_QA_ENABLED: "1", MENTOR_QA_PROVIDER: "mock" }, sessionStore: store, explanationProvider: failingProvider }
  );
  assert.match(heldWhyFb.reply, /1516/);
  assert.match(heldWhyFb.reply, /2026.*ROUND_1.*OC.*GENERAL_ACADEMIC/);
  assert.match(heldWhyFb.reply, /கிடைக்கவில்லை அல்லது நிறுத்தி வைக்கப்பட்டுள்ளது/);

  const whyFb = await explainWithMentorAsync(
    {
      ...base,
      sessionId: "fix-fb-why",
      question: "இந்த கல்லூரி மற்றும் பாடப்பிரிவின் முந்தைய ஒதுக்கீட்டு மதிப்பெண் ஏன் காட்டப்படுகிறது?",
      contextIds: ["2007~CS"],
      shortlistIds: ["2007~CS"],
    },
    { env: { MENTOR_QA_ENABLED: "1", MENTOR_QA_PROVIDER: "mock" }, sessionStore: store, explanationProvider: failingProvider }
  );
  assert.match(whyFb.reply, /2007/);
  assert.match(whyFb.reply, /195\.5/);
  assert.match(whyFb.reply, /வடிகட்டிகளுடன் பொருந்துவதால்/);

  const tamilBranchFb = await explainWithMentorAsync(
    {
      ...base,
      sessionId: "fix-fb-ta",
      question: "CSE எடுத்தால் என்ன படிப்பேன்?",
      contextIds: ["2006~EC"],
      shortlistIds: ["2006~EC"],
    },
    { env: { MENTOR_QA_ENABLED: "1", MENTOR_QA_PROVIDER: "mock" }, sessionStore: store, explanationProvider: failingProvider }
  );
  assert.match(tamilBranchFb.reply, /CSE/);
  assert.doesNotMatch(tamilBranchFb.reply, /CSE covers core computing theory/);
});
