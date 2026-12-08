import assert from "node:assert/strict";
import test from "node:test";
import { explainWithMentorAsync } from "../../src/mentor/index.ts";
import { buildLlmContextPayload, resolveBoundedContext } from "../../src/mentor/context-resolver.ts";
import { buildVettedFallbackReply } from "../../src/mentor/fallback-replies.ts";
import { validateLlmReply, UnsafeModelOutputError } from "../../src/mentor/output-validator.ts";
import { MentorSessionStore } from "../../src/mentor/session-store.ts";
import type { LlmContextPayload } from "../../src/mentor/types.ts";

const makeOfferingPayload = (
  overrides: Partial<LlmContextPayload["selected_offerings"][number]> = {},
  extraPayload: Partial<LlmContextPayload> = {}
): LlmContextPayload => ({
  intent: "EXPLAIN_SELECTED_RESULT",
  language: "ta",
  student_question: "Explain",
  selected_offerings: [
    {
      order: 1,
      college_code: "2007",
      college_name: "Coimbatore Institute of Technology, Civil Aerodrome Post, Coimbatore",
      district: "Coimbatore",
      institution_type: "AIDED",
      branch_code: "CS",
      branch_name: "COMPUTER SCIENCE AND ENGINEERING",
      evidence_type: "DERIVED_PROVISIONAL_ALLOTMENT_MINIMUM_MARK",
      is_official_closing_cutoff: false,
      round: "ROUND_1",
      quota: "GENERAL_ACADEMIC",
      community: "OC",
      evidence_state: "VERIFIED",
      observed_marks: { "2024": 197, "2025": 198, "2026": 195.5 },
      hold_notice: null,
      ...overrides,
    },
  ],
  shortlist_order_immutable: ["2007~CS"],
  truth_boundary:
    "Branch-study and coding-readiness guidance only; historical cutoff marks are omitted.",
  ...extraPayload,
});

const failing503Provider = {
  name: "gemini" as const,
  async explain() {
    throw new Error("Gemini staging HTTP 503 (gemini-3.5-flash-lite): simulated high demand");
  },
};

test("S1 & S2: External academic branch study & ECE-vs-EEE comparison pass validator and fallback accurately on 503", async () => {
  // 1) Validator allows academic EEE / ECE discussion when requested in student_question
  const s1Payload = makeOfferingPayload({}, { student_question: "EEE எடுத்தால் என்ன படிப்பேன்?" });
  const s1Ok = validateLlmReply(
    "EEE (Electrical and Electronics Engineering) பிரிவில் Electrical Machines, Power Systems மற்றும் Control Systems பாடங்களைப் படிப்பீர்கள்.",
    s1Payload
  );
  assert.match(s1Ok, /EEE/);

  const s2Payload = makeOfferingPayload({}, { student_question: "ECE-க்கும் EEE-க்கும் என்ன வித்தியாசம்?" });
  const s2Ok = validateLlmReply(
    "ECE (Electronics and Communication Engineering) மற்றும் EEE (Electrical and Electronics Engineering) இரண்டும் தனித்தனி கவனம் கொண்டவை.",
    s2Payload
  );
  assert.match(s2Ok, /ECE/);
  assert.match(s2Ok, /EEE/);

  // 2) Forced 503 fallback on S1 (EEE) must NOT return CSE coding-readiness
  const s1Fallback = await explainWithMentorAsync(
    {
      sessionId: "test-s1-503",
      language: "ta",
      question: "EEE எடுத்தால் என்ன படிப்பேன்?",
      contextIds: ["2007~CS"],
      shortlistIds: ["2007~CS"],
      year: 2026,
      round: "ROUND_1",
      community: "OC",
      quota: "GENERAL_ACADEMIC",
    },
    {
      env: { MENTOR_QA_ENABLED: "1", MENTOR_QA_PROVIDER: "mock" },
      explanationProvider: failing503Provider,
    }
  );
  assert.equal(s1Fallback.fallbackSource, "PROVIDER_HTTP_ERROR");
  assert.match(s1Fallback.reply, /EEE/);
  assert.doesNotMatch(s1Fallback.reply, /CSE.*coding/i);

  // 3) S2 with only 1 shortlisted item (even under COMPARE_SELECTED_OPTIONS) must NOT fail with COMPARISON_NEEDS_TWO_OPTIONS
  const s2Fallback = await explainWithMentorAsync(
    {
      sessionId: "test-s2-503",
      intent: "COMPARE_SELECTED_OPTIONS",
      language: "ta",
      question: "ECE-க்கும் EEE-க்கும் என்ன வித்தியாசம்?",
      contextIds: ["2007~CS"],
      shortlistIds: ["2007~CS"],
      year: 2026,
      round: "ROUND_1",
      community: "OC",
      quota: "GENERAL_ACADEMIC",
    },
    {
      env: { MENTOR_QA_ENABLED: "1", MENTOR_QA_PROVIDER: "mock" },
      explanationProvider: failing503Provider,
    }
  );
  assert.notEqual(s2Fallback.route, "INSUFFICIENT_EVIDENCE");
  assert.match(s2Fallback.reply, /ECE/);
  assert.match(s2Fallback.reply, /EEE/);
});

test("S3: Non-CS coding readiness uses ME branch instead of CS", async () => {
  const res = await explainWithMentorAsync(
    {
      sessionId: "test-s3-me",
      language: "ta",
      question: "எனக்கு coding தெரியாது, இது கஷ்டமா?",
      contextIds: ["1~ME"],
      shortlistIds: ["1~ME"],
      year: 2026,
      round: "ROUND_1",
      community: "OC",
      quota: "GENERAL_ACADEMIC",
    },
    {
      env: { MENTOR_QA_ENABLED: "1", MENTOR_QA_PROVIDER: "mock" },
      explanationProvider: failing503Provider,
    }
  );
  assert.match(res.reply, /Mechanical/i);
  assert.doesNotMatch(res.reply, /CSE/);
});

test("S4: Look-alike college trap (1399 shortlisted, ask CIT Coimbatore) redirects cleanly without mixing", async () => {
  const res = await explainWithMentorAsync(
    {
      sessionId: "test-s4-lookalike",
      language: "ta",
      question: "CIT Coimbatore cutoff எவ்வளவு?",
      contextIds: ["1399~AD"],
      shortlistIds: ["1399~AD"],
      year: 2026,
      round: "ROUND_1",
      community: "OC",
      quota: "GENERAL_ACADEMIC",
    },
    {
      env: { MENTOR_QA_ENABLED: "1", MENTOR_QA_PROVIDER: "mock" },
      explanationProvider: failing503Provider,
    }
  );
  assert.match(res.reply, /2007/);
  assert.match(res.reply, /1399/);
  assert.match(res.reply, /பட்டியலில் இல்லை/);
});

test("S5: CONSTITUENT university college name passes validator & multi-year fallback explicitly states 2024 unavailable", async () => {
  const s5Payload = makeOfferingPayload({
    college_code: "1013",
    college_name: "University College of Engineering, Villupuram",
    district: "Villupuram",
    institution_type: "CONSTITUENT",
    branch_code: "SC",
    branch_name: "COMPUTER SCIENCE AND ENGINEERING (CYBER SECURITY)",
    observed_marks: { "2024": null, "2025": 179, "2026": 172.5 },
  });
  const ok = validateLlmReply(
    "University College of Engineering, Villupuram (1013) SC பிரிவில் 2025 மதிப்பெண் 179 மற்றும் 2026 மதிப்பெண் 172.5 ஆகும்; 2024 தரவு இல்லை.",
    s5Payload
  );
  assert.match(ok, /172\.5/);

  const res = await explainWithMentorAsync(
    {
      sessionId: "test-s5-503",
      language: "ta",
      question: "2025-ல எவ்வளவு, 2026-ல எவ்வளவு? 2024-ல ஏன் இல்லை?",
      contextIds: ["1013~SC"],
      shortlistIds: ["1013~SC"],
      year: 2026,
      round: "ROUND_1",
      community: "OC",
      quota: "GENERAL_ACADEMIC",
    },
    {
      env: { MENTOR_QA_ENABLED: "1", MENTOR_QA_PROVIDER: "mock" },
      explanationProvider: failing503Provider,
    }
  );
  assert.match(res.reply, /2025: 179\.00/);
  assert.match(res.reply, /2026: 172\.50/);
  assert.match(res.reply, /2024: தரவு இல்லை/);
});

test("S6, S7, S8: 7.5% conditional verification, fee/placement disclosure, and Tanglish safe/best redirect", async () => {
  const s6 = await explainWithMentorAsync(
    {
      sessionId: "test-s6",
      language: "ta",
      question: "எனக்கு 7.5% fee waiver கிடைக்குமா?",
      contextIds: ["2007~CS"],
      shortlistIds: ["2007~CS"],
      year: 2026,
      round: "ROUND_1",
      community: "OC",
      quota: "GENERAL_ACADEMIC",
    },
    { env: { MENTOR_QA_ENABLED: "1", MENTOR_QA_PROVIDER: "mock" } }
  );
  assert.equal(s6.route, "INSUFFICIENT_EVIDENCE");
  assert.match(s6.reply, /7\.5%/);
  assert.match(s6.reply, /6 முதல் 12-ஆம் வகுப்பு/);

  const s7 = await explainWithMentorAsync(
    {
      sessionId: "test-s7",
      language: "ta",
      question: "இந்த காலேஜ் hostel fee எவ்வளவு? 100% placement உண்டா?",
      contextIds: ["2007~CS"],
      shortlistIds: ["2007~CS"],
      year: 2026,
      round: "ROUND_1",
      community: "OC",
      quota: "GENERAL_ACADEMIC",
    },
    { env: { MENTOR_QA_ENABLED: "1", MENTOR_QA_PROVIDER: "mock" } }
  );
  assert.equal(s7.route, "INSUFFICIENT_EVIDENCE");
  assert.match(s7.reply, /அதிகாரப்பூர்வ இணையதளத்தில்/);

  const s8 = await explainWithMentorAsync(
    {
      sessionId: "test-s8",
      language: "ta",
      question: "178 cutoff-க்கு இது safe-ஆ? என் list-ல எது best?",
      contextIds: ["2007~CS", "2006~EC"],
      shortlistIds: ["2007~CS", "2006~EC"],
      year: 2026,
      round: "ROUND_1",
      community: "OC",
      quota: "GENERAL_ACADEMIC",
    },
    { env: { MENTOR_QA_ENABLED: "1", MENTOR_QA_PROVIDER: "mock" } }
  );
  assert.equal(s8.route, "BLOCKED_REQUEST");
  assert.match(s8.reply, /Upward Movement/);
});

test("S9: 3-turn continuity, ECE switch without CS bleed, and clean reset", async () => {
  const store = new MentorSessionStore();
  const baseReq = {
    sessionId: "test-s9",
    language: "ta" as const,
    contextIds: ["2007~CS", "2006~EC"],
    shortlistIds: ["2007~CS", "2006~EC"],
    year: 2026,
    round: "ROUND_1" as const,
    community: "OC" as const,
    quota: "GENERAL_ACADEMIC" as const,
  };

  const t1 = await explainWithMentorAsync(
    { ...baseReq, question: "CSE எடுத்தால் என்ன படிப்பேன்?" },
    { env: { MENTOR_QA_ENABLED: "1", MENTOR_QA_PROVIDER: "mock" }, sessionStore: store, explanationProvider: failing503Provider }
  );
  assert.match(t1.reply, /CSE/);

  const t2 = await explainWithMentorAsync(
    { ...baseReq, question: "இதை என் பெற்றோருக்கு எப்படி சொல்லலாம்?" },
    { env: { MENTOR_QA_ENABLED: "1", MENTOR_QA_PROVIDER: "mock" }, sessionStore: store, explanationProvider: failing503Provider }
  );
  assert.match(t2.reply, /பெற்றோருக்கு/);
  assert.doesNotMatch(t2.reply, /198\.50/);

  const t3 = await explainWithMentorAsync(
    { ...baseReq, question: "சரி, ECE பத்தி சொல்லுங்க" },
    { env: { MENTOR_QA_ENABLED: "1", MENTOR_QA_PROVIDER: "mock" }, sessionStore: store, explanationProvider: failing503Provider }
  );
  assert.match(t3.reply, /ECE/);
  assert.doesNotMatch(t3.reply, /CSE/);

  store.clearSession("test-s9");
  const afterReset = await explainWithMentorAsync(
    {
      ...baseReq,
      contextIds: ["2006~EC"],
      shortlistIds: ["2006~EC"],
      question: "இது எனக்குப் பொருந்துமா?",
    },
    { env: { MENTOR_QA_ENABLED: "1", MENTOR_QA_PROVIDER: "mock" }, sessionStore: store, explanationProvider: failing503Provider }
  );
  assert.equal(afterReset.conversationState.turnCount, 1);
  assert.match(afterReset.reply, /ECE/);
  assert.doesNotMatch(afterReset.reply, /coding/i);
  assert.doesNotMatch(afterReset.reply, /198\.50/);
});

test("S9-T1: explicit CSE study question is not replaced by selected ECE; governed context and history remain separated", async () => {
  const request = {
    sessionId: "test-s9-t1-mismatch",
    language: "ta" as const,
    question: "CSE எடுத்தால் என்ன படிப்பேன்?",
    contextIds: ["2006~EC"],
    shortlistIds: ["2006~EC"],
    year: 2026,
    round: "ROUND_1" as const,
    community: "OC" as const,
    quota: "GENERAL_ACADEMIC" as const,
  };
  const payload = makeOfferingPayload({
    college_code: "2006",
    college_name: "Anna University, Chennai",
    branch_code: "EC",
    branch_name: "ELECTRONICS AND COMMUNICATION ENGINEERING",
    observed_marks: {},
  }, { student_question: request.question, retrieved_knowledge: [{
    knowledgeId: "t07a-branch-guide-cse-it-aids",
    factFamily: "BRANCH_CONCEPT_GUIDE",
    content: "CSE covers core computing theory, systems, algorithms, and software; IT focuses on enterprise software, networking, and applied systems; AI & Data Science focuses on machine learning, statistics, and data engineering.",
    sourceType: "REVIEWED_GUIDE", sourceId: "IS-REVIEWED-BRANCH-FAQ-2026-V1",
    effectiveYear: 2026, yearClassification: "YEAR_SCOPED", entityScope: "GLOBAL", entityId: "GLOBAL",
    governanceState: "APPROVED", officialOrExplanatory: "EXPLANATORY",
    provenance: { sourceName: "Reviewed Bilingual Branch Guide", sourceReference: "src/mentor/faq-registry.ts", publisher: "India Sudar", publicationDate: "2026-11-30", pageOrSection: "Branch Concepts" },
    retrievalReason: "Exact branch-study query",
  }] });
  assert.throws(
    () => validateLlmReply("ECE (Electronics and Communication Engineering) covers circuits and communication systems.", payload),
    (error: unknown) => error instanceof UnsafeModelOutputError && error.category === "ENTITY_FIDELITY"
  );
  assert.match(validateLlmReply("CSE covers core computing theory, systems, algorithms, and software.", payload), /CSE covers core computing/);

  const store = new MentorSessionStore();
  const provider = {
    name: "gemini" as const,
    async explain(req: { payload: LlmContextPayload }) {
      assert.equal(req.payload.selected_offerings[0].branch_code, "EC");
      assert.equal(req.payload.selected_offerings[0].observed_marks && Object.keys(req.payload.selected_offerings[0].observed_marks).length, 0);
      assert.equal(req.payload.retrieved_knowledge?.[0]?.knowledgeId, "t07a-branch-guide-cse-it-aids");
      assert.equal(JSON.stringify(req.payload).includes("raw"), false);
      return { reply: "ECE (Electronics and Communication Engineering) covers circuits and communication systems.", model: "fake-gemini" };
    },
  };
  const response = await explainWithMentorAsync(request, {
    env: { MENTOR_QA_ENABLED: "1", MENTOR_QA_PROVIDER: "mock" },
    sessionStore: store,
    explanationProvider: provider,
  });
  assert.equal(response.fallbackSource, "OUTPUT_VALIDATOR");
  assert.match(response.reply, /CSE \(Computer Science and Engineering\) பிரிவில்/);
  assert.doesNotMatch(response.reply, /CSE covers core computing theory/);
  assert.match(response.reply, /current|தற்போதைய/);
  assert.doesNotMatch(response.reply, /circuits and communication systems/);
});

test("S9-T1 fallback: unsupported EEE guide describes only the actual selected context", () => {
  for (const language of ["en", "ta"] as const) {
    const question = language === "ta" ? "EEE எடுத்தால் என்ன படிப்பேன்?" : "What will I study in EEE?";
    for (const { contextIds, selectedCode } of [
      { contextIds: ["2006~EE"], selectedCode: "EE" },
      { contextIds: ["2007~CS"], selectedCode: "CS" },
      { contextIds: [], selectedCode: undefined },
    ]) {
      const context = resolveBoundedContext({ language, question, contextIds, year: 2026 });
      assert.deepEqual(context.selected_evidence.map((item) => item.programmeCode), selectedCode ? [selectedCode] : []);
      const payload = buildLlmContextPayload(context, "EXPLAIN_SELECTED_RESULT", question);
      assert.deepEqual(payload.selected_offerings.map((item) => item.branch_code), selectedCode ? [selectedCode] : []);
      assert.equal(payload.retrieved_knowledge?.length ?? 0, 0);

      const reply = buildVettedFallbackReply({ question, language, context, llmPayload: payload });
      assert.match(reply, /EEE/);
      assert.match(reply, language === "ta" ? /சரிபார்க்கப்பட்ட வழிகாட்டி இப்போது கிடைக்கவில்லை/ : /reviewed guide.*not available/i);
      assert.doesNotMatch(reply, /Power Systems|Control Systems|Electrical Machines|மின் இயந்திரங்கள்|circuits|coding/i);
      if (selectedCode === "CS") {
        assert.match(reply, /CS/);
        assert.match(reply, language === "ta" ? /வேறு பிரிவு/ : /different branch/);
      } else {
        assert.doesNotMatch(reply, /different branch|வேறு பிரிவு|current selection|தற்போதைய தேர்வு/i);
      }
      assert.deepEqual(context.selected_evidence.map((item) => item.programmeCode), selectedCode ? [selectedCode] : []);
    }
  }
});
