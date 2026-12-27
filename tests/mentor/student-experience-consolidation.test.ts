import test from "node:test";
import assert from "node:assert/strict";
import { explainWithMentorAsync } from "../../src/mentor/index.ts";
import { MentorSessionStore } from "../../src/mentor/session-store.ts";
import {
  extractExplicitInstitutionTypes,
  resolveEffectiveTurnLanguage,
  detectSubjectEligibilityContext,
  type AdaptiveInterpreterProvider,
} from "../../src/mentor/adaptive-orchestration.ts";
import { enforceAnswerCompleteness } from "../../src/mentor/output-validator.ts";
import { renderM5GuidancePage } from "../../src/ui/m5-guidance-view.ts";

const env = {
  MENTOR_QA_ENABLED: "1",
  MENTOR_STAGING_AUTHORIZED: "1",
  MENTOR_QA_PROVIDER: "mock",
};

function makePlan(overrides: Record<string, unknown>): Record<string, unknown> {
  return {
    activeTrack: "tnea",
    learnerStage: "exploring",
    primaryIntent: "OPEN_ENDED_CAREER_OR_BRANCH_EXPLORATION",
    secondaryIntents: [],
    requestedEntities: { collegeCodes: [], ambiguousCollegeAliases: [], branchCodes: [] },
    publicFilters: {},
    contextReference: "NONE",
    comparisonContextScope: "NONE",
    topicTransition: "NEW_TOPIC",
    clarificationRequirement: { needed: false },
    requiredEvidenceTypes: ["GENERAL_GUIDANCE"],
    responseComplexity: "MODERATE",
    recommendedResponseMode: "DIRECT_VERIFIED",
    ...overrides,
  };
}

function makeInterpreter(
  plans: readonly Record<string, unknown>[],
  seenInputs?: { priorContext?: unknown; scrubbedQuestion?: string }[]
): AdaptiveInterpreterProvider {
  let idx = 0;
  return {
    name: "gemini-adaptive-interpreter",
    model: "gemini-3.5-flash-lite",
    async interpret(input) {
      seenInputs?.push({ priorContext: input.priorPublicContext, scrubbedQuestion: input.scrubbedQuestion });
      const plan = plans[Math.min(idx++, plans.length - 1)]!;
      return {
        rawJson: plan,
        model: "gemini-3.5-flash-lite",
        latencyMs: 12,
        usage: { inputTokens: 120, outputTokens: 60 },
      };
    },
  };
}

test("T1 Contract — Turn language resolution matches student script (EN on TA session, TA script, Tanglish preserves UI)", () => {
  assert.equal(resolveEffectiveTurnLanguage("Compare GCT Coimbatore vs CIT Coimbatore.", "ta"), "en");
  assert.equal(resolveEffectiveTurnLanguage("எனக்கு mechanical படிக்க ஆசை", "en"), "ta");
  assert.equal(resolveEffectiveTurnLanguage("En cutoff 165 MBC. Coimbatore la ECE options solunga.", "ta"), "ta");
  assert.equal(resolveEffectiveTurnLanguage("198 BC? Can I get CEG Chennai any branch?", "ta"), "en");
});

test("T1 Contract — Compound institution types (GOVERNMENT + AIDED) survive adversarial LLM omission", async () => {
  assert.deepEqual(extractExplicitInstitutionTypes("அரசு மற்றும் அரசு உதவி பெறும் கல்லூரிகள் மட்டும் காட்டுங்க."), ["GOVERNMENT", "AIDED"]);
  assert.deepEqual(extractExplicitInstitutionTypes("Show only Government and Aided colleges"), ["GOVERNMENT", "AIDED"]);

  const store = new MentorSessionStore();
  // Adversarial interpreter returns ONLY "GOVERNMENT" even though student asked for Govt + Aided
  const interpreter = makeInterpreter([
    makePlan({
      primaryIntent: "HISTORICAL_ADMISSION_QUERY",
      learnerStage: "shortlisting",
      requestedEntities: { collegeCodes: [], ambiguousCollegeAliases: [], branchCodes: ["EC"] },
      publicFilters: {
        districts: ["Coimbatore", "Erode"],
        institutionType: "GOVERNMENT",
        years: [2025],
        rounds: ["ROUND_2"],
        quota: "GENERAL_ACADEMIC",
      },
      contextReference: "FOLLOW_UP_MODIFICATION",
      topicTransition: "CONTINUE",
      requiredEvidenceTypes: ["GOVERNED_HISTORICAL_DATA"],
      recommendedResponseMode: "DIRECT_VERIFIED",
    }),
  ]);

  const res = await explainWithMentorAsync(
    {
      m9Mode: true,
      sessionId: "t1-compound-inst-types",
      language: "ta",
      question: "Coimbatore, Erode 2025 Round 2 ECE — அரசு மற்றும் அரசு உதவி பெறும் கல்லூரிகள் மட்டும் காட்டுங்க.",
    },
    { env, sessionStore: store, adaptiveInterpreter: interpreter }
  );

  assert.equal(res.presentation?.kind, "historical_table");
  assert.match(res.reply, /GOVERNMENT \+ AIDED/);
  const histCodes = new Set(res.conversationState?.m9Search?.historicalContext?.collegeCodes ?? []);
  assert.ok(histCodes.has("2005"), "Must include GCT Coimbatore (2005, GOVERNMENT)");
  assert.ok(histCodes.has("2006") || histCodes.has("2007"), "Must include Aided colleges (PSG 2006 / CIT 2007)");
  assert.deepEqual(res.conversationState?.m9Search?.historicalContext?.institutionTypes, ["GOVERNMENT", "AIDED"]);
});

test("T1 Contract — Task change from historical lookup to shortlist preparation is not hijacked by stale historicalContext", async () => {
  const store = new MentorSessionStore();
  const interpreter = makeInterpreter([
    makePlan({
      primaryIntent: "HISTORICAL_ADMISSION_QUERY",
      learnerStage: "shortlisting",
      requestedEntities: { collegeCodes: [], ambiguousCollegeAliases: [], branchCodes: ["EC"] },
      publicFilters: { districts: ["Coimbatore"], institutionType: "GOVERNMENT", years: [2025], rounds: ["ROUND_2"], quota: "GENERAL_ACADEMIC" },
      requiredEvidenceTypes: ["GOVERNED_HISTORICAL_DATA"],
      recommendedResponseMode: "DIRECT_VERIFIED",
    }),
    makePlan({
      primaryIntent: "PERSONAL_TRADEOFF_OR_COUNSELLING_DECISION",
      learnerStage: "shortlisting",
      contextReference: "FOLLOW_UP_MODIFICATION",
      topicTransition: "CONTINUE",
      requiredEvidenceTypes: ["GENERAL_GUIDANCE"],
      recommendedResponseMode: "GROUNDED_EXPLANATION",
    }),
  ]);

  const t1 = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "t1-shortlist-no-hijack", language: "ta", question: "Coimbatore government colleges 2025 Round 2 ECE historical cutoffs காட்டுங்க." },
    { env, sessionStore: store, adaptiveInterpreter: interpreter }
  );
  assert.equal(t1.presentation?.kind, "historical_table");

  const t2 = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "t1-shortlist-no-hijack", language: "ta", question: "இந்த options-லிருந்து என்னுடைய shortlist எப்படி தயார் பண்ணலாம்?" },
    { env, sessionStore: store, adaptiveInterpreter: interpreter }
  );
  assert.equal(t2.presentation?.kind, "guided_explanation", "Shortlist turn must NOT be hijacked back into historical_table");
  assert.ok(t2.suggestedActions?.some((a) => a.actionKind === "OPEN_SHORTLIST"), "Must offer OPEN_SHORTLIST action");
  assert.match(t2.reply, /2005|வரிசைப்படுத்த|விருப்பப் பட்டியல்/);
});

test("T1 & T3 Contract — BIO_NO_MATH subject eligibility persists across Track-B turns even under adversarial LLM tnea misclassification", async () => {
  assert.equal(detectSubjectEligibilityContext("நான் Biology படிச்சிருக்கேன், Maths இல்லை. என்ன courses available?"), "BIO_NO_MATH");

  const store = new MentorSessionStore();
  const seen: { priorContext?: unknown; scrubbedQuestion?: string }[] = [];
  const interpreter = makeInterpreter(
    [
      makePlan({
        activeTrack: "tn_awareness",
        learnerStage: "zero_knowledge",
        primaryIntent: "OPEN_ENDED_CAREER_OR_BRANCH_EXPLORATION",
      }),
      // Adversarial turn 2: LLM wrongly returns activeTrack: "tnea" on low-budget scholarship follow-up
      makePlan({
        activeTrack: "tnea",
        learnerStage: "shortlisting",
        primaryIntent: "SCHOLARSHIP_OR_AFFORDABILITY",
        contextReference: "FOLLOW_UP_MODIFICATION",
        topicTransition: "CONTINUE",
        requiredEvidenceTypes: ["OFFICIAL_TNEA_KNOWLEDGE"],
      }),
      // Adversarial turn 3: LLM wrongly returns activeTrack: "tnea" on step-by-step official portal plan
      makePlan({
        activeTrack: "tnea",
        learnerStage: "shortlisting",
        primaryIntent: "OFFICIAL_PROCEDURE_OR_ELIGIBILITY",
        contextReference: "FOLLOW_UP_MODIFICATION",
        topicTransition: "CONTINUE",
        requiredEvidenceTypes: ["OFFICIAL_TNEA_KNOWLEDGE"],
      }),
    ],
    seen
  );

  await explainWithMentorAsync(
    { m9Mode: true, sessionId: "t1-bio-no-math", language: "ta", question: "நான் Biology படிச்சிருக்கேன், Maths இல்லை. என்ன courses available?" },
    { env, sessionStore: store, adaptiveInterpreter: interpreter }
  );

  const t2 = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "t1-bio-no-math", language: "ta", question: "என் family budget குறைவு. Government institutions and scholarship opportunities பற்றி எப்படி தெரிஞ்சுக்கலாம்?" },
    { env, sessionStore: store, adaptiveInterpreter: interpreter }
  );
  assert.doesNotMatch(t2.reply, /tneaonline\.org/i, "BIO_NO_MATH scholarship turn must never surface tneaonline.org");
  assert.match(t2.reply, /tnmedicalselection\.org|tngasa\.in|tnau\.ucanapply\.com/i);
  assert.match(t2.reply, /புதுமைப் பெண்|தமிழ் புதல்வன்|14417/);
  assert.ok(t2.suggestedActions?.every((a) => a.payload?.url !== "https://www.tneaonline.org/"));

  const t3 = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "t1-bio-no-math", language: "ta", question: "Give me a clear step-by-step plan to explore and apply through verified official portals." },
    { env, sessionStore: store, adaptiveInterpreter: interpreter }
  );
  assert.equal(t3.language, "en", "English follow-up on Tamil session must respond in English");
  assert.doesNotMatch(t3.reply, /tneaonline\.org/i, "BIO_NO_MATH portal plan must never surface tneaonline.org");
  assert.match(t3.reply, /tnmedicalselection\.org/i);
  assert.match(t3.reply, /tnau\.ucanapply\.com/i);
  assert.match(t3.reply, /tngasa\.in/i);
  assert.equal((seen[1]?.priorContext as { subjectEligibilityContext?: string })?.subjectEligibilityContext, "BIO_NO_MATH");
});

test("T2 Contract — Natural admission-chance question with governed college shows caveat + governed history + private arithmetic (never saved)", async () => {
  const store = new MentorSessionStore();
  const seen: { priorContext?: unknown; scrubbedQuestion?: string }[] = [];
  const interpreter = makeInterpreter(
    [
      makePlan({
        primaryIntent: "HISTORICAL_ADMISSION_QUERY",
        learnerStage: "shortlisting",
        requestedEntities: { collegeCodes: ["1"], ambiguousCollegeAliases: [], branchCodes: [] },
        requiredEvidenceTypes: ["GOVERNED_HISTORICAL_DATA"],
      }),
      makePlan({
        primaryIntent: "HISTORICAL_ADMISSION_QUERY",
        learnerStage: "shortlisting",
        requestedEntities: { collegeCodes: ["4"], ambiguousCollegeAliases: [], branchCodes: [] },
        requiredEvidenceTypes: ["GOVERNED_HISTORICAL_DATA"],
      }),
    ],
    seen
  );

  const q1 = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "t2-admission-boundary", language: "en", question: "198 BC? Can I get CEG Chennai any branch?" },
    { env, sessionStore: store, adaptiveInterpreter: interpreter }
  );
  assert.notEqual(q1.responseStatus, "BLOCKED", "Natural admission exploration naming CEG must not hard-block");
  assert.match(q1.reply, /cannot predict or guarantee/i);
  assert.match(q1.reply, /198/);
  assert.equal(q1.presentation?.kind, "historical_table");
  assert.doesNotMatch(seen[0]?.scrubbedQuestion ?? "", /\b198\b|\bBC\b/, "Cutoff and community must be scrubbed before Stage-1 Gemini");

  // Privacy-safe re-entry with MIT Chennai (code 4)
  const q4 = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "t2-admission-boundary", language: "en", question: "What about MIT Chennai with the same cutoff and category?" },
    { env, sessionStore: store, adaptiveInterpreter: interpreter }
  );
  assert.equal(q4.responseStatus, "CLARIFICATION_REQUIRED");
  assert.match(q4.reply, /Madras Institute of Technology|MIT/i);
  assert.doesNotMatch(q4.reply, /\b198\b/, "Must never recall prior turn cutoff 198");
  assert.ok(q4.suggestedActions?.some((a) => a.actionKind === "OPEN_COLLEGE" && a.canonicalIds?.collegeCode === "4"));

  // Bare prediction without governed college/branch remains BLOCKED
  const bare = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "t2-bare-pred", language: "en", question: "Will I definitely get a seat this year?" },
    {
      env,
      sessionStore: new MentorSessionStore(),
      adaptiveInterpreter: makeInterpreter([makePlan({ primaryIntent: "OUT_OF_SCOPE_OR_BLOCKED" })]),
    }
  );
  assert.equal(bare.responseStatus, "BLOCKED");
});

test("T2 & T3 Contract — Branch-only comparison avoids Unknown college rows; college comparison surfaces institutional facts", async () => {
  const store = new MentorSessionStore();
  const interpreter = makeInterpreter([
    makePlan({
      primaryIntent: "COLLEGE_OR_BRANCH_COMPARISON",
      learnerStage: "exploring",
      requestedEntities: { collegeCodes: [], ambiguousCollegeAliases: [], branchCodes: ["CS", "EC", "ME"] },
      requiredEvidenceTypes: ["BRANCH_CAREER_PROFILE"],
    }),
    makePlan({
      primaryIntent: "COLLEGE_OR_BRANCH_COMPARISON",
      learnerStage: "shortlisting",
      requestedEntities: { collegeCodes: ["2005", "2007"], ambiguousCollegeAliases: [], branchCodes: [] },
      requiredEvidenceTypes: ["INSTITUTIONAL_PROFILE"],
    }),
  ]);

  const branchOnly = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "t3-branch-only", language: "ta", question: "இதில் CSE, ECE, Mechanical எப்படி compare ஆகுது?" },
    { env, sessionStore: store, adaptiveInterpreter: interpreter }
  );
  assert.equal(branchOnly.presentation?.kind, "comparison_factors");
  if (branchOnly.presentation?.kind === "comparison_factors") {
    assert.equal(branchOnly.presentation.options.length, 3);
    assert.ok(!branchOnly.presentation.factors.some((f) => /மாவட்டம்|District|கல்லூரி வகை|Institution type/.test(f.factor)), "Branch-only comparison must not show empty college rows");
    assert.ok(branchOnly.presentation.factors.some((f) => /முக்கிய பாடங்கள்|Core subjects/.test(f.factor)));
  }

  const collegeCmp = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "t2-gct-cit", language: "en", question: "Compare GCT Coimbatore vs CIT Coimbatore." },
    { env, sessionStore: new MentorSessionStore(), adaptiveInterpreter: interpreter }
  );
  assert.equal(collegeCmp.presentation?.kind, "comparison_factors");
  if (collegeCmp.presentation?.kind === "comparison_factors") {
    assert.ok(collegeCmp.presentation.factors.some((f) => /Autonomy & Accreditation/.test(f.factor)));
    assert.ok(collegeCmp.presentation.factors.some((f) => /NIRF Placements/.test(f.factor)));
    assert.ok(collegeCmp.presentation.factors.some((f) => /Hostel/.test(f.factor)));
  }
});

test("T3 Contract — Tamil output validator recognizes Tamil Mechatronics aliases without appending truncated stubs", () => {
  const original =
    "மெக்கானிக்கல் இன்ஜினியரிங் (Mechanical) என்பது இயந்திர வடிவமைப்பு மற்றும் உற்பத்தியில் கவனம் செலுத்துகிறது. மெகாட்ரானிக்ஸ் (Mechatronics) என்பது இயந்திரவியல், மின்னணுவியல் மற்றும் தானியங்கி கட்டுப்பாட்டை இணைக்கிறது.";
  const result = enforceAnswerCompleteness({
    reply: original,
    language: "ta",
    requestedBranchCodes: ["ME", "MZ"],
    branchOverviews: [
      { code: "ME", name_en: "Mechanical Engineering", name_ta: "மெக்கானிக்கல் இன்ஜினியரிங்", focus: "Mechanics", career_themes: [] },
      { code: "MZ", name_en: "Mechatronics Engineering", name_ta: "மெகாட்ரானிக்ஸ் இன்ஜினியரிங்", focus: "Automation", career_themes: [] },
    ],
    directoryMatches: [],
    maxLength: 2000,
  });
  assert.equal(result, original, "Tamil Mechatronics alias must be recognized so no redundant stub is appended");
});

test("T4 Contract — UI renders 4-state provenance badges and opens payload.url for OPEN_OFFICIAL_SOURCE", () => {
  const oldEnabled = process.env.MENTOR_QA_ENABLED;
  const oldProvider = process.env.MENTOR_QA_PROVIDER;
  try {
    process.env.MENTOR_QA_ENABLED = "1";
    process.env.MENTOR_QA_PROVIDER = "mock";
    const htmlEn = renderM5GuidancePage(new URLSearchParams({ tab: "ai", lang: "en" }), { m9OwnerAccess: true });
    assert.ok(htmlEn.includes("AI-assisted grounded explanation"));
    assert.ok(htmlEn.includes("AI-understood, governed-data answer"));
    assert.ok(htmlEn.includes("Clarification or limitation"));
    assert.ok(htmlEn.includes("a.payload&&typeof a.payload.url==='string'&&a.payload.url.startsWith('https://')"));
    assert.ok(!htmlEn.includes("else if(a.actionKind==='OPEN_OFFICIAL_SOURCE'){window.open('https://www.tneaonline.org/'"));
  } finally {
    if (oldEnabled === undefined) delete process.env.MENTOR_QA_ENABLED; else process.env.MENTOR_QA_ENABLED = oldEnabled;
    if (oldProvider === undefined) delete process.env.MENTOR_QA_PROVIDER; else process.env.MENTOR_QA_PROVIDER = oldProvider;
  }
});
