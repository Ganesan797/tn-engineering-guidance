import assert from "node:assert/strict";
import test from "node:test";
import { explainWithMentorAsync, MentorSessionStore } from "../../src/mentor/index.ts";

const env = { MENTOR_QA_ENABLED: "1", MENTOR_QA_PROVIDER: "mock" };

function journey() {
  const sessionStore = new MentorSessionStore();
  return async (question, language, spec) => {
    const primaryIntent = spec.intent;
    return explainWithMentorAsync({ question, language, m9Mode: true, activePage: "shortlist", sessionId: "s5-synthetic" }, {
      env, sessionStore,
      adaptiveInterpreter: {
        model: "synthetic-stage2",
        async interpret() {
          return { rawJson: {
            activeTrack: spec.track ?? "tnea", learnerStage: "deciding", primaryIntent,
            secondaryIntents: spec.secondary ?? [],
            requestedEntities: { branchCodes: spec.branches ?? [], collegeCodes: spec.colleges ?? [], ambiguousCollegeAliases: [] },
            publicFilters: spec.filters ?? {},
            contextReference: spec.follow ? "FOLLOW_UP_MODIFICATION" : "NONE",
            comparisonContextScope: spec.follow ? "ALL_ACTIVE_OPTIONS" : "UNSPECIFIED",
            topicTransition: "CONTINUE", clarificationRequirement: { needed: false },
            requiredEvidenceTypes: spec.evidence ?? [], responseComplexity: "MODERATE",
            recommendedResponseMode: "DIRECT_VERIFIED",
          } };
        },
      },
    });
  };
}

test("S5 Stage 2 keeps governed branch comparisons on TNEA across languages", async () => {
  const variants = [
    ["en", "Compare Medical Electronics and Biomedical Engineering for subjects and lab work."],
    ["ta", "Medical Electronics மற்றும் Biomedical Engineering பாடங்களையும் ஆய்வகப் பயிற்சியையும் ஒப்பிடுங்கள்."],
    ["en", "Medical Electronics vs Biomedical Engineering la subjects and lab work epdi compare panrathu?"],
  ];
  for (const [language, question] of variants) {
    const result = await journey()(question, language, {
      intent: "COLLEGE_OR_BRANCH_COMPARISON", branches: ["MD", "BM"], evidence: ["BRANCH_CAREER_PROFILE"],
    });
    assert.equal(result.presentation?.kind, "comparison_factors", question);
    assert.equal(result.conversationState?.m9Search?.activeTrack, "tnea");
    assert.match(result.reply, /Medical Electronics/i);
    assert.doesNotMatch(result.reply, /tnmedicalselection\.org/i);
  }
});

test("S5 Stage 2 retains a governed college and both requested assistance schemes", async () => {
  const result = await journey()("12th mudichiten. At GCT Coimbatore (2005), 7.5% quota fee support and Tamil Pudhalvan epdi verify?", "en", {
    intent: "SCHOLARSHIP_OR_AFFORDABILITY", track: "tn_awareness", colleges: ["2005"],
    filters: { quota: "GOVT_SCHOOL_7_5" }, evidence: ["AFFORDABILITY_SCHOLARSHIP", "OFFICIAL_TNEA_KNOWLEDGE"],
  });
  assert.equal(result.conversationState?.m9Search?.activeTrack, "tnea");
  for (const term of [/2005/, /221/, /Tamil Pudhalvan/i]) assert.match(result.reply, term);
  assert.notEqual(result.presentation?.kind, "awareness_cards");
});

test("S5 Stage 2 keeps the requested comparison when adding scholarship guidance", async () => {
  const run = journey();
  await run("Compare GCT Coimbatore (2005) and CIT Coimbatore (2007) for Mechanical Engineering.", "ta", {
    intent: "COLLEGE_OR_BRANCH_COMPARISON", colleges: ["2005", "2007"], branches: ["ME"],
    evidence: ["INSTITUTIONAL_PROFILE", "BRANCH_CAREER_PROFILE"],
  });
  const result = await run("இந்த இரண்டு கல்லூரிகளின் கல்வி மற்றும் விடுதிச் செலவை ஒப்பிட்டு, First Graduate மற்றும் AICTE TFW எப்படி சரிபார்ப்பது?", "ta", {
    intent: "SCHOLARSHIP_OR_AFFORDABILITY", secondary: ["COLLEGE_OR_BRANCH_COMPARISON"],
    colleges: ["2005", "2007"], branches: ["ME"], follow: true, evidence: ["AFFORDABILITY_SCHOLARSHIP"],
  });
  assert.equal(result.presentation?.kind, "comparison_factors");
  for (const term of [/2005/, /2007/, /First Graduate/i, /TFW/i]) assert.match(result.reply, term);
  const codes = result.conversationState?.m9Search?.comparisonContext?.options.map(option => option.collegeCode);
  assert.deepEqual([...new Set(codes)].sort(), ["2005", "2007"]);
});

test("S5 Stage 2 keeps eligibility and explicit schedule year despite Stage 1 omission", async () => {
  const result = await journey()("I studied Classes 6 to 12 in a government-aided school in Tamil Nadu. Do I need a Nativity certificate, qualify for 7.5%, and are 2027 TNEA counselling dates announced?", "en", {
    intent: "OFFICIAL_PROCEDURE_OR_ELIGIBILITY", filters: { quota: "GOVT_SCHOOL_7_5" }, evidence: ["OFFICIAL_TNEA_KNOWLEDGE"],
  });
  for (const term of [/Nativity Certificate/i, /government-aided and private schools are not eligible/i, /2027 counselling schedule date is not verified/i]) {
    assert.match(result.reply, term);
  }
});

test("S5 Stage 2 historical replies name the missing programme with the exact quota and round", async () => {
  const run = journey();
  const spec = {
    intent: "HISTORICAL_ADMISSION_QUERY", colleges: ["2709"], branches: ["EC", "EE", "BT"],
    filters: { quota: "GENERAL_ACADEMIC", years: [2024], rounds: ["ROUND_2"] },
    evidence: ["GOVERNED_HISTORICAL_DATA"],
  };
  const result = await run("GCE Erode (2709) ECE and EEE, BC, General Academic, 2024 Round 2. Is Biotechnology listed?", "en", spec);
  assert.equal(result.presentation?.kind, "historical_table");
  assert.match(result.reply, /EC \(2024, R2, General Academic, BC\)/);
  assert.match(result.reply, /172\.50/);
  assert.match(result.reply, /BT is not verified/);
  assert.doesNotMatch(result.reply, /178\.00/);
  assert.doesNotMatch(JSON.stringify(result.conversationState?.m9Search), /"BC"/);
});

test("S5 Stage 2 keeps explicit non-engineering choices and missing-Maths eligibility restrictions", async () => {
  const result = await journey()("I studied Biology without Maths. Compare nursing and polytechnic without engineering.", "en", {
    intent: "COLLEGE_OR_BRANCH_COMPARISON", track: "tnea", branches: ["BM"],
  });
  assert.equal(result.presentation?.kind, "awareness_cards");
  assert.doesNotMatch(result.reply, /tneaonline\.org/);
  assert.equal(result.conversationState?.m9Search?.subjectEligibilityContext, "BIO_NO_MATH");
});
