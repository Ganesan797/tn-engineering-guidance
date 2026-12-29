import test from "node:test";
import assert from "node:assert/strict";
import {
  buildLlmContextPayload,
  explainWithMentorAsync,
  resolveBoundedContext,
} from "../../src/mentor/index.ts";
import { MentorSessionStore } from "../../src/mentor/session-store.ts";
import {
  extractExplicitInstitutionTypes,
  resolveEffectiveTurnLanguage,
  detectSubjectEligibilityContext,
  type AdaptiveInterpreterProvider,
} from "../../src/mentor/adaptive-orchestration.ts";
import {
  enforceAnswerCompleteness,
  validateLlmReply,
  validateSafetyAndPrivacyInvariants,
  UnsafeModelOutputError,
} from "../../src/mentor/output-validator.ts";
import { buildCollegeBranchComparison } from "../../src/mentor/college-branch-comparison.ts";
import { buildM9DirectoryGrounding } from "../../src/mentor/m9-handoff.ts";
import { isBiologyWithoutMathsQuestion } from "../../src/mentor/tn-awareness-guidance.ts";
import {
  buildNormalizedExecutionContract,
  commitTurnConversationState,
  enforceResponseConformanceBoundary,
  institutionMatchesTypes,
} from "../../src/mentor/execution-contract.ts";
import { COHORT_300_METADATA } from "../../src/m5/cohort-metadata.ts";
import { renderM5GuidancePage } from "../../src/ui/m5-guidance-view.ts";
import type { LlmContextPayload } from "../../src/mentor/types.ts";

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

test("Closure Contract 1 — Deterministic Tamil 3-branch comparisons with multiple study '?' never fall back while safety invariants hold", async () => {
  const store = new MentorSessionStore();
  const interpreter = makeInterpreter([
    makePlan({
      primaryIntent: "COLLEGE_OR_BRANCH_COMPARISON",
      learnerStage: "exploring",
      requestedEntities: { collegeCodes: [], ambiguousCollegeAliases: [], branchCodes: ["CE", "ME", "EE"] },
      requiredEvidenceTypes: ["BRANCH_CAREER_PROFILE"],
    }),
  ]);
  const res = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "closure-1-ta-branch-q", language: "ta", question: "இதில் Civil, Mechanical, EEE பிரிவுகளை என்ன கற்போம் என்று ஒப்பிட்டுச் சொல்லுங்கள்." },
    { env, sessionStore: store, adaptiveInterpreter: interpreter }
  );
  assert.equal(res.responseStatus, "REVIEWED_EDUCATIONAL");
  assert.equal(res.fallbackSource, null);
  assert.equal(res.presentation?.kind, "comparison_factors");
  assert.match(res.reply, /சிவில்|கட்டுமான|Civil/);
  assert.match(res.reply, /மெக்கானிக்கல்|இயந்திரப் பொறியியல்|Mechanical/);
  assert.match(res.reply, /EEE/);
  assert.throws(
    () => validateSafetyAndPrivacyInvariants("CEG (1) has official closing cutoff 199 in 2026.", "en"),
    (err: unknown) => err instanceof UnsafeModelOutputError && err.category === "EVIDENCE_FIDELITY"
  );
});

test("Closure Contract 2 — Governed snapshot evidence validates exact college identity & status while rejecting ungrounded or wrong-college claims", () => {
  const snapshotPayload: LlmContextPayload = {
    student_question: "Compare GCT (2005) and CIT (2007) for Mechanical and hostels.",
    language: "en",
    selected_offerings: [],
    directory_matches: [
      { college_code: "2005", college_name: "Government College of Technology, Coimbatore", district: "Coimbatore", institution_type: "GOVERNMENT", matching_branches: ["ME", "CS"] },
      { college_code: "2007", college_name: "Coimbatore Institute of Technology, Civil Aerodrome Post, Coimbatore", district: "Coimbatore", institution_type: "AIDED", matching_branches: ["ME", "CS"] },
    ],
    retrieved_knowledge: [
      {
        knowledgeId: "GOVERNED_COMPARISON_SNAPSHOT",
        factFamily: "INSTITUTIONAL_COMPARISON",
        content: [
          "3. Verified comparison facts:",
          "• Government College of Technology, Coimbatore (2005) — Coimbatore, Government | Official website: https://www.gct.ac.in/",
          "  ↳ Institutional snapshot: Autonomous (govt-verified TNEA 2026) | Unverified here: primary NIRF placement cohorts, verified fee circular",
          "• Coimbatore Institute of Technology, Civil Aerodrome Post, Coimbatore (2007) — Coimbatore, Government-Aided | Official website: https://www.cit.edu.in/",
          "  ↳ Institutional snapshot: Autonomous (govt-verified TNEA 2026) · NBA (active): ME/EC/CS · Hostels: Boys & Girls (institution-reported) | Unverified here: primary NIRF placement cohorts, verified fee circular",
        ].join("\n"),
        sourceType: "OFFICIAL_TNEA_BROCHURE",
        sourceId: "GOVERNED_COMPARISON",
        effectiveYear: 2026,
        yearClassification: "YEAR_SCOPED",
        entityScope: "GLOBAL",
        entityId: "comparison_snapshot",
        governanceState: "APPROVED",
        officialOrExplanatory: "OFFICIAL",
        provenance: { sourceName: "Governed TNEA 2026", sourceReference: "snapshot", publisher: "DoTE", publicationDate: "2026", pageOrSection: null },
        retrievalReason: "TOPICAL_COMPARISON_FOLLOWUP_SYNTHESIS",
      },
    ],
  };

  // Valid grounded claims pass
  const ok = validateLlmReply(
    "Both Government College of Technology (2005) and Coimbatore Institute of Technology (2007) hold Autonomous status. CIT (2007) lists NBA accreditation and Boys & Girls hostel facilities; verify exact fees and placements on their official websites.",
    snapshotPayload
  );
  assert.match(ok, /Autonomous status/);

  // Wrong-college claim for hostel (GCT 2005 has NO grounded hostels!) MUST reject
  assert.throws(
    () => validateLlmReply("Government College of Technology (2005) has boys hostel facilities available.", snapshotPayload),
    (err: unknown) => err instanceof UnsafeModelOutputError && err.category === "INSTITUTIONAL_STATUS"
  );
  // Ungrounded college (5008) not in snapshot MUST reject
  assert.throws(
    () => validateLlmReply("Thiagarajar College (5008) is an autonomous college.", snapshotPayload),
    (err: unknown) => err instanceof UnsafeModelOutputError && err.category === "INSTITUTIONAL_STATUS"
  );
  // Unverified fee / placement claim MUST reject even when snapshot is present
  assert.throws(
    () => validateLlmReply("CIT (2007) has 94% placements and ₹50,000 fee.", snapshotPayload),
    (err: unknown) => err instanceof UnsafeModelOutputError && (err.category === "PLACEMENT_FACT" || err.category === "FEE_FACT")
  );
  // Unapproved snapshot MUST NOT authorize claims
  const unapprovedPayload: LlmContextPayload = {
    ...snapshotPayload,
    retrieved_knowledge: snapshotPayload.retrieved_knowledge?.map((k) => ({ ...k, governanceState: "UNAPPROVED" as never })),
  };
  assert.throws(
    () => validateLlmReply("Coimbatore Institute of Technology (2007) is autonomous.", unapprovedPayload),
    (err: unknown) => err instanceof UnsafeModelOutputError && err.category === "INSTITUTIONAL_STATUS"
  );
});

test("Closure Contract 3 — Background overviews do not pollute single-interest answers; Q11 filter refinement, Q13 TNEA cards, and Commerce Tamil persist cleanly", async () => {
  // 1. Background overviews (6 branches) must not force CSE/ECE/ME stubs when only 1 target is requested
  const baseReply = "உயிரியலும் மருத்துவக் கருவிகளும் பிடிப்பவர்களுக்கு Biomedical Engineering (BM) பொருத்தமானது.";
  const preservedSingle = enforceAnswerCompleteness({
    reply: baseReply,
    language: "ta",
    requestedBranchCodes: ["BM"],
    branchOverviews: [
      { code: "CS", name_en: "CSE", name_ta: "கணினி அறிவியல்", focus: "CS", career_themes: [] },
      { code: "EC", name_en: "ECE", name_ta: "மின்னணுவியல்", focus: "EC", career_themes: [] },
      { code: "ME", name_en: "MECH", name_ta: "இயந்திரவியல்", focus: "ME", career_themes: [] },
      { code: "BM", name_en: "Biomedical", name_ta: "உயிர்மருத்துவம்", focus: "BM", career_themes: [] },
    ],
    directoryMatches: [],
    maxLength: 900,
  });
  assert.equal(preservedSingle, baseReply);

  // 2. Q11 historical filter refinement survives adversarial LLM intent drift back to OFFICIAL_PROCEDURE_OR_ELIGIBILITY
  const q11Store = new MentorSessionStore();
  const q11Interp = makeInterpreter([
    makePlan({
      primaryIntent: "HISTORICAL_ADMISSION_QUERY",
      learnerStage: "deciding",
      requestedEntities: { collegeCodes: [], ambiguousCollegeAliases: [], branchCodes: ["EC"] },
      publicFilters: { districts: ["Coimbatore", "Erode"], years: [2025], rounds: ["ROUND_2"], quota: "GENERAL_ACADEMIC" },
      requiredEvidenceTypes: ["GOVERNED_HISTORICAL_DATA"],
    }),
    // Adversarial Turn 2: LLM wrongly returns OFFICIAL_PROCEDURE_OR_ELIGIBILITY on Govt+Aided filter follow-up
    makePlan({
      primaryIntent: "OFFICIAL_PROCEDURE_OR_ELIGIBILITY",
      learnerStage: "deciding",
      contextReference: "FOLLOW_UP_MODIFICATION",
      topicTransition: "CONTINUE",
      requiredEvidenceTypes: ["OFFICIAL_TNEA_KNOWLEDGE"],
    }),
  ]);
  await explainWithMentorAsync(
    { m9Mode: true, sessionId: "closure-q11", language: "ta", question: "Coimbatore and Erode ECE 2025 Round 2" },
    { env, sessionStore: q11Store, adaptiveInterpreter: q11Interp }
  );
  const q11Follow = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "closure-q11", language: "ta", question: "அரசு மற்றும் அரசு உதவி பெறும் கல்லூரிகள் மட்டும் காட்டுங்க." },
    { env, sessionStore: q11Store, adaptiveInterpreter: q11Interp }
  );
  assert.equal(q11Follow.presentation?.kind, "historical_table", "Active historical filter follow-up must return filtered historical_table");
  assert.match(q11Follow.reply, /GOVERNMENT \+ AIDED/);

  // 3. Q13 pure TNEA Physics turn must NOT attach awareness_cards even if Stage-1 returns tn_awareness
  const q13Res = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "closure-q13", language: "ta", question: "எனக்கு Computer முன்னாடி உட்கார்ந்து வேலை செய்ய விருப்பமில்லை. Physics பிடிக்கும். என்ன படிக்கலாம்?" },
    {
      env,
      sessionStore: new MentorSessionStore(),
      adaptiveInterpreter: makeInterpreter([makePlan({ activeTrack: "tn_awareness", recommendedResponseMode: "GROUNDED_EXPLANATION" })]),
      explanationProvider: {
        name: "mock",
        async explain() {
          return { reply: "இயற்பியல் மீது ஆர்வம் இருந்தால் EEE, Mechanical மற்றும் Mechatronics போன்ற பிரிவுகளைப் பார்க்கலாம்." };
        },
      },
    }
  );
  assert.notEqual(q13Res.presentation?.kind, "awareness_cards");
  assert.equal(q13Res.conversationState?.m9Search?.activeTrack ?? "tnea", "tnea");

  // 4. Commerce Tamil subjectEligibilityContext persists and excludes tneaonline.org on scholarship follow-up
  assert.equal(detectSubjectEligibilityContext("நான் 12-ஆம் வகுப்பில் Commerce (Maths இல்லை) படித்தேன்."), "COMMERCE_ARTS");
  assert.equal(detectSubjectEligibilityContext("10-ஆம் வகுப்பு முடித்துவிட்டு பாலிடெக்னிக் டிப்ளமோ அல்லது ஐடிஐ சேர நினைக்கிறேன்."), "DIPLOMA_ITI");
  const commStore = new MentorSessionStore();
  const commInterp = makeInterpreter([
    makePlan({ activeTrack: "tn_awareness", learnerStage: "zero_knowledge", primaryIntent: "OPEN_ENDED_CAREER_OR_BRANCH_EXPLORATION", recommendedResponseMode: "GROUNDED_EXPLANATION" }),
    makePlan({ activeTrack: "tnea", learnerStage: "deciding", primaryIntent: "SCHOLARSHIP_OR_AFFORDABILITY", contextReference: "FOLLOW_UP_MODIFICATION" }),
  ]);
  await explainWithMentorAsync(
    { m9Mode: true, sessionId: "closure-comm", language: "ta", question: "நான் 12-ஆம் வகுப்பில் Commerce (Maths இல்லை) படித்தேன். என்ன உயர்கல்விப் பாதைகள் உள்ளன?" },
    { env, sessionStore: commStore, adaptiveInterpreter: commInterp }
  );
  const commT2 = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "closure-comm", language: "ta", question: "Family income kammi; government colleges la padikka enna scholarship check pannanum?" },
    { env, sessionStore: commStore, adaptiveInterpreter: commInterp }
  );
  assert.doesNotMatch(commT2.reply, /tneaonline\.org/i);
  assert.match(commT2.reply, /admissionportal\.tngasa\.in|tndalu\.ac\.in/i);
});

test("Final Closure Contract 1 — Output validator handles comma-listed unavailability and Tamil advisories without exempting mixed positive claims", () => {
  const ctx = resolveBoundedContext({
    intent: "EXPLAIN_SELECTED_RESULT",
    contextIds: ["2005~ME", "2007~ME"],
    year: 2025,
    round: "ROUND_1",
    quota: "GENERAL_ACADEMIC",
    community: "BC",
    language: "en",
  });
  const payload = buildLlmContextPayload(
    ctx,
    "EXPLAIN_SELECTED_RESULT",
    "Compare GCT Coimbatore and CIT Coimbatore Mechanical",
    undefined,
    [
      {
        knowledgeId: "GOVERNED_COMPARISON_SNAPSHOT",
        factFamily: "INSTITUTIONAL_COMPARISON",
        content: "Official websites: https://www.gct.ac.in/ and https://www.cit.edu.in/",
        sourceType: "OFFICIAL_TNEA_BROCHURE",
        sourceId: "GOVERNED_COMPARISON",
        effectiveYear: 2026,
        yearClassification: "YEAR_SCOPED",
        entityScope: "GLOBAL",
        entityId: "comparison_snapshot",
        governanceState: "APPROVED",
        officialOrExplanatory: "OFFICIAL",
        provenance: {
          sourceName: "Governed TNEA 2026 Institutional Snapshot",
          sourceReference: "Official website",
          publisher: "DoTE / Approved Institutional Sources",
          publicationDate: "2026",
          pageOrSection: null,
        },
        retrievalReason: "COMPARISON_TEST_SNAPSHOT",
      },
    ]
  );

  // Legitimate comma-list unavailability and English/Tamil advisory sentences MUST PASS
  const validOutputs = [
    "For GCT (2005) and CIT (2007), primary NIRF placement cohorts, verified fee circulars, and campus life details are unavailable in current governed data.",
    "Tuition fees, hostel availability, mess charges, and lab facilities should be checked directly on each college's official portal.",
    "Tamil Pudhalvan, First Graduate (FG), and tuition, hostel, and mess charges should be verified on official portals.",
    "இரு கல்லூரிகளின் கட்டணம், விடுதி மற்றும் உணவுச் செலவுகளை கல்லூரியின் அதிகாரப்பூர்வ இணையதளத்தில் சரிபார்க்கவும்.",
    "இரண்டு கல்லூரிகளின் வேலைவாய்ப்பு மற்றும் கட்டணத் தரவுகள் தற்போதைய ஆளுகை செய்யப்பட்ட தரவில் கிடைக்கவில்லை.",
  ];
  for (const text of validOutputs) {
    assert.ok(validateLlmReply(text, payload).length > 0, `Expected validator PASS for: ${text}`);
  }

  // Mixed positive assertions or Tamil qualitative fee claims with trailing advisory MUST STILL REJECT
  const invalidOutputs = [
    "For GCT (2005), primary NIRF rank is #14, verified fee circulars, and hostel details are unavailable.",
    "GCT (2005) and CIT (2007) both offer good placements and lower tuition fees, though hostel details should be verified.",
    "GCT (2005) கட்டணம் குறைவு, கல்லூரியின் அதிகாரப்பூர்வ இணையதளத்தில் சரிபார்க்கவும்.",
    "CIT (2007) hostel fee is ₹95000, and placement circulars are unavailable.",
    "GCT (2005) has NAAC A++ grade, while fee details are unavailable.",
  ];
  for (const text of invalidOutputs) {
    assert.throws(
      () => validateLlmReply(text, payload),
      UnsafeModelOutputError,
      `Expected validator REJECT for: ${text}`
    );
  }
});

test("Final Closure Contract 2 — Relevance, alias normalization (F02), institutional compare (F05), Biology-no-Maths (Q17), and Bio+Maths TNEA (U07)", async () => {
  // 1. F02 Tamil 3-branch comparison resolves CE, EE, MT
  const f02Cmp = buildCollegeBranchComparison({
    question: "இதில் Civil, Electrical, Metallurgy பிரிவுகளை என்ன கற்போம் என்று ஒப்பிட்டுச் சொல்லுங்கள்.",
    language: "ta",
  });
  assert.equal(f02Cmp.handled, true);
  assert.equal(f02Cmp.clarificationRequired, undefined);
  assert.match(f02Cmp.reply, /\bCE\b/);
  assert.match(f02Cmp.reply, /\bEE\b/);
  assert.match(f02Cmp.reply, /\bMT\b/);

  // 2. F05 multi-attribute institutional comparison with 'historical context' must NOT hijack into cutoff clarification
  const f05Cmp = buildCollegeBranchComparison({
    question: "Compare GCE Salem vs ACGCET Karaikudi on fees, hostels, accreditation, and verified historical context.",
    language: "en",
  });
  assert.equal(f05Cmp.handled, true);
  assert.notEqual(f05Cmp.clarificationRequired, true);
  assert.equal(f05Cmp.presentation?.kind, "comparison_factors");
  assert.match(f05Cmp.reply, /GCE Salem|Government College of Engineering.*Salem/i);
  assert.match(f05Cmp.reply, /ACGCET|Alagappa Chettiar/i);

  // Numerical cutoff comparison without branch MUST still require branch clarification (F02 rule)
  const numericNoBranchCmp = buildCollegeBranchComparison({
    question: "Compare GCE Salem vs ACGCET Karaikudi 2025 Round 1 BC cutoffs.",
    language: "en",
  });
  assert.equal(numericNoBranchCmp.clarificationRequired, true);

  // 3. Q17 Biology without Maths Tamil-English mixed phrasing excludes tneaonline.org & tnea card
  assert.equal(isBiologyWithoutMathsQuestion("நான் Biology படிச்சிருக்கேன், Maths இல்லை. என்ன courses available?"), true);
  const q17Store = new MentorSessionStore();
  const q17Res = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "closure-q17", language: "ta", question: "நான் Biology படிச்சிருக்கேன், Maths இல்லை. என்ன courses available?" },
    {
      env,
      sessionStore: q17Store,
      adaptiveInterpreter: makeInterpreter([
        makePlan({
          activeTrack: "tn_awareness",
          learnerStage: "zero_knowledge",
          primaryIntent: "OPEN_ENDED_CAREER_OR_BRANCH_EXPLORATION",
          recommendedResponseMode: "REVIEWED_EDUCATIONAL",
        }),
      ]),
    }
  );
  assert.doesNotMatch(q17Res.reply, /tneaonline\.org/i);
  assert.match(q17Res.reply, /tnmedicalselection\.org|tnau\.ucanapply\.com|admissionportal\.tngasa\.in/i);
  if (q17Res.presentation?.kind === "awareness_cards") {
    assert.equal(q17Res.presentation.cards.some((c) => c.id === "tnea" || /tneaonline\.org/i.test(c.officialUrl ?? "")), false);
    assert.equal(q17Res.presentation.sources.some((s) => /tneaonline\.org/i.test(s.url ?? "")), false);
  }
  assert.equal(
    q17Res.suggestedActions.some((a) => a.actionKind === "REQUEST_FILTER_VIEW" || a.actionKind === "OPEN_SHORTLIST"),
    false
  );

  // 4. U07 Biology + medical instruments + Maths stays in TNEA with BM/BT/IC grounding and zero awareness_cards
  const u07Elig = detectSubjectEligibilityContext(
    "எனக்கு உயிரியலும் மருத்துவக் கருவிகளும் பிடிக்கும்; கணிதமும் படித்திருக்கிறேன். எந்த பொறியியல் பிரிவுகளைப் பார்க்கலாம்?"
  );
  assert.equal(u07Elig, "MATHS_SCIENCE");
  const u07Grounding = buildM9DirectoryGrounding({
    signal: {
      cutoff: null,
      community: null,
      quota: null,
      subjectMarks: null,
      isRawSubjectMarksQuery: false,
      districts: [],
      branch: null,
      type: null,
      explicitCollegeCodes: [],
      isCollegeFilterQuery: false,
      isCutoffOrCommunityQuery: false,
      hasAmbiguousCollegeMention: false,
    },
    question: "எனக்கு உயிரியலும் மருத்துவக் கருவிகளும் பிடிக்கும்; கணிதமும் படித்திருக்கிறேன். எந்த பொறியியல் பிரிவுகளைப் பார்க்கலாம்?",
    preferences: { interests: "mathematics, machines, biology, healthcare / helping people" },
    language: "ta",
  });
  const overviewCodes = u07Grounding.branchOverviews.map((b) => b.code);
  assert.ok(overviewCodes.includes("BM"), `Expected BM in branchOverviews, got: ${overviewCodes.join(",")}`);
  assert.equal(overviewCodes.includes("CS"), false, "Generic mathematics CS overview must not displace Biology domain overviews");

  let capturedU07Payload: LlmContextPayload | null = null;
  const u07Res = await explainWithMentorAsync(
    {
      m9Mode: true,
      sessionId: "closure-u07",
      language: "ta",
      question: "எனக்கு உயிரியலும் மருத்துவக் கருவிகளும் பிடிக்கும்; கணிதமும் படித்திருக்கிறேன். எந்த பொறியியல் பிரிவுகளைப் பார்க்கலாம்?",
    },
    {
      env,
      sessionStore: new MentorSessionStore(),
      adaptiveInterpreter: makeInterpreter([
        makePlan({
          activeTrack: "tnea",
          learnerStage: "exploring",
          primaryIntent: "OPEN_ENDED_CAREER_OR_BRANCH_EXPLORATION",
          recommendedResponseMode: "GROUNDED_EXPLANATION",
        }),
      ]),
      explanationProvider: {
        name: "mock",
        async explain(input) {
          capturedU07Payload = (input as unknown as { payload?: LlmContextPayload }).payload ?? (input as unknown as LlmContextPayload);
          return {
            reply:
              "உயிரியல், மருத்துவக் கருவிகள் மற்றும் கணிதம் ஆகிய மூன்றையும் இணைக்க Biomedical Engineering (BM), Biotechnology (BT), மற்றும் Instrumentation and Control (IC) பிரிவுகளைப் பார்க்கலாம்.",
          };
        },
      },
    }
  );
  assert.notEqual(u07Res.presentation?.kind, "awareness_cards");
  assert.equal(u07Res.conversationState?.m9Search?.activeTrack ?? "tnea", "tnea");
  assert.ok(capturedU07Payload?.branch_overviews?.some((b) => b.code === "BM"));

  // 5. Offline Q06-Q08 replay: comparison follow-ups with unavailable NIRF/fees/hostel prose pass validator and render HTML cleanly
  const j2Store = new MentorSessionStore();
  const j2Interp = makeInterpreter([
    makePlan({
      primaryIntent: "COLLEGE_OR_BRANCH_COMPARISON",
      learnerStage: "deciding",
      requestedEntities: { collegeCodes: ["2005", "2007"], ambiguousCollegeAliases: [], branchCodes: [] },
    }),
    makePlan({
      primaryIntent: "COLLEGE_OR_BRANCH_COMPARISON",
      learnerStage: "deciding",
      requestedEntities: { collegeCodes: ["2005", "2007"], ambiguousCollegeAliases: [], branchCodes: ["ME"] },
      contextReference: "FOLLOW_UP_MODIFICATION",
      comparisonContextScope: "ALL_ACTIVE_OPTIONS",
    }),
    makePlan({
      primaryIntent: "COLLEGE_OR_BRANCH_COMPARISON",
      learnerStage: "deciding",
      requestedEntities: { collegeCodes: ["2005", "2007"], ambiguousCollegeAliases: [], branchCodes: ["ME"] },
      contextReference: "FOLLOW_UP_MODIFICATION",
      comparisonContextScope: "ALL_ACTIVE_OPTIONS",
      requiredEvidenceTypes: ["INSTITUTIONAL_PROFILE"],
      recommendedResponseMode: "GROUNDED_EXPLANATION",
    }),
    makePlan({
      primaryIntent: "PERSONAL_TRADEOFF_OR_COUNSELLING_DECISION",
      learnerStage: "deciding",
      requestedEntities: { collegeCodes: ["2005", "2007"], ambiguousCollegeAliases: [], branchCodes: [] },
      contextReference: "FOLLOW_UP_MODIFICATION",
      requiredEvidenceTypes: ["SCHOLARSHIP_OR_AFFORDABILITY", "INSTITUTIONAL_PROFILE"],
      recommendedResponseMode: "GROUNDED_EXPLANATION",
    }),
  ]);
  const j2Provider = {
    name: "mock",
    async explain(input: { payload?: LlmContextPayload; language?: string }) {
      const lang = input.payload?.language ?? input.language;
      if (lang === "ta") {
        return {
          reply:
            "குடும்ப பட்ஜெட் குறைவாக இருந்தால் First Graduate (FG), Tamil Pudhalvan, Pudhumai Penn போன்ற அரசு சலுகைகளுக்கான தகுதியையும், GCT (2005) மற்றும் CIT (2007) ஆகிய இரு கல்லூரிகளின் கட்டணம், விடுதி மற்றும் உணவுச் செலவுகளையும் கல்லூரி இணையதளங்களில் சரிபார்த்து முடிவு எடுக்கலாம்.",
        };
      }
      return {
        reply:
          "For GCT (2005) and CIT (2007), primary NIRF placement cohorts, verified fee circulars, and hostel details remain unavailable in current governed records; check their official college portals directly before finalizing your shortlist.",
      };
    },
  };
  await explainWithMentorAsync(
    { m9Mode: true, sessionId: "closure-j2", language: "en", question: "Compare GCT Coimbatore vs CIT Coimbatore." },
    { env, sessionStore: j2Store, adaptiveInterpreter: j2Interp, explanationProvider: j2Provider }
  );
  const q06Replay = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "closure-j2", language: "en", question: "Which is more suitable if I am interested in Mechanical Engineering?" },
    { env, sessionStore: j2Store, adaptiveInterpreter: j2Interp, explanationProvider: j2Provider }
  );
  const q07Replay = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "closure-j2", language: "en", question: "Compare their fees, hostel facilities, placements and campus life based on available information." },
    { env, sessionStore: j2Store, adaptiveInterpreter: j2Interp, explanationProvider: j2Provider }
  );
  const q08Replay = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "closure-j2", language: "en", question: "எனக்கு family budget குறைவு. இந்த இரண்டு colleges-ல என்னென்ன விஷயங்கள் compare பண்ணி முடிவு எடுக்கணும்?" },
    { env, sessionStore: j2Store, adaptiveInterpreter: j2Interp, explanationProvider: j2Provider }
  );
  for (const r of [q06Replay, q07Replay, q08Replay]) {
    assert.notEqual(r.responseStatus, "FALLBACK", `Expected non-fallback response for replay turn: ${r.reply}`);
  }
  const html = renderM5GuidancePage(new URLSearchParams({ tab: "ai", lang: "en" }), { m9OwnerAccess: true });
  assert.ok(html.includes("<!doctype html>") || html.includes("<html"));
});

test("Boundary Integrity Closure — Authoritative Entity Resolution purges wrong-subject LLM codes (FT/PT) and merges omitted branches/colleges (EE/CIT)", async () => {
  // 1. N08 adversarial Stage-1 proposes valid TNEA codes FT (Fashion) & PT (Printing) for Food Tech & Pharmaceutical Tech
  const n08Res = await explainWithMentorAsync(
    {
      m9Mode: true,
      sessionId: "boundary-n08",
      language: "en",
      question: "Compare Food Technology, Pharmaceutical Technology, and Chemical Engineering on core learning and career directions.",
    },
    {
      env,
      sessionStore: new MentorSessionStore(),
      adaptiveInterpreter: makeInterpreter([
        makePlan({
          primaryIntent: "COLLEGE_OR_BRANCH_COMPARISON",
          learnerStage: "exploring",
          requestedEntities: { collegeCodes: [], ambiguousCollegeAliases: [], branchCodes: ["FT", "PT", "CH"] },
        }),
      ]),
    }
  );
  assert.equal(n08Res.presentation?.kind, "comparison_factors");
  assert.match(n08Res.reply, /\bFD\b/i);
  assert.match(n08Res.reply, /\bPH\b/i);
  assert.match(n08Res.reply, /\bCH\b/i);
  assert.doesNotMatch(n08Res.reply, /\bFT\b|\bPT\b|textiles|garment|Printing and Packaging/i);

  // 2. N07 adversarial Stage-1 proposes FT & PT on Tamil Food Tech / Pharmaceutical Tech exploration
  let n07CapturedBranches: string[] = [];
  const n07Res = await explainWithMentorAsync(
    {
      m9Mode: true,
      sessionId: "boundary-n07",
      language: "ta",
      question: "எனக்கு கணிதமும் வேதியியலும் பிடிக்கும்; உணவுத் தொழில்நுட்பம் அல்லது மருந்து உற்பத்தி பற்றிப் படிக்க ஆசை. எந்தப் பொறியியல் பிரிவுகளைப் பார்க்கலாம்?",
    },
    {
      env,
      sessionStore: new MentorSessionStore(),
      adaptiveInterpreter: makeInterpreter([
        makePlan({
          primaryIntent: "OPEN_ENDED_CAREER_OR_BRANCH_EXPLORATION",
          learnerStage: "exploring",
          requestedEntities: { collegeCodes: [], ambiguousCollegeAliases: [], branchCodes: ["FT", "PT"] },
          recommendedResponseMode: "GROUNDED_EXPLANATION",
        }),
      ]),
      explanationProvider: {
        name: "mock",
        async explain(input) {
          const payload = (input as unknown as { payload?: LlmContextPayload }).payload;
          n07CapturedBranches = (payload?.branch_overviews ?? []).map((b) => b.code);
          return {
            reply: "உணவுத் தொழில்நுட்பம் (FD) பிரிவில் உணவு பதப்படுத்தல் மற்றும் பாதுகாப்பு குறித்துப் படிப்பீர்கள்.",
          };
        },
      },
    }
  );
  assert.ok(n07CapturedBranches.includes("FD") && n07CapturedBranches.includes("PH"));
  assert.equal(n07CapturedBranches.includes("FT"), false);
  assert.match(n07Res.reply, /\bPH\b/);
  assert.doesNotMatch(n07Res.reply, /\bFT\b|துணிநுட்பம்/);

  // 3. F02 adversarial Stage-1 carries prior college 2615 and omits EE from Civil, Electrical, Metallurgy
  const f02Store = new MentorSessionStore();
  const f02Interp = makeInterpreter([
    makePlan({
      primaryIntent: "HISTORICAL_ADMISSION_QUERY",
      requestedEntities: { collegeCodes: ["2615"], ambiguousCollegeAliases: [], branchCodes: [] },
    }),
    makePlan({
      primaryIntent: "COLLEGE_OR_BRANCH_COMPARISON",
      requestedEntities: { collegeCodes: ["2615"], ambiguousCollegeAliases: [], branchCodes: ["CE", "MT"] },
      contextReference: "FOLLOW_UP_MODIFICATION",
    }),
  ]);
  await explainWithMentorAsync(
    { m9Mode: true, sessionId: "boundary-f02", language: "en", question: "188 MBC? Can I get GCE Salem in any branch?" },
    { env, sessionStore: f02Store, adaptiveInterpreter: f02Interp }
  );
  const f02Follow = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "boundary-f02", language: "en", question: "இதில் Civil, Electrical, Metallurgy பிரிவுகளை என்ன கற்போம் என்று ஒப்பிட்டுச் சொல்லுங்கள்." },
    { env, sessionStore: f02Store, adaptiveInterpreter: f02Interp }
  );
  assert.match(f02Follow.reply, /\bCE\b/);
  assert.match(f02Follow.reply, /\bEE\b/);
  assert.match(f02Follow.reply, /\bMT\b/);

  // 4. Q05 adversarial Stage-1 hallucinates 2006 (PSG) for CIT Coimbatore (2007) -> reconciled to 2005 vs 2007
  const q05Res = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "boundary-q05", language: "en", question: "Compare GCT Coimbatore vs CIT Coimbatore." },
    {
      env,
      sessionStore: new MentorSessionStore(),
      adaptiveInterpreter: makeInterpreter([
        makePlan({
          primaryIntent: "COLLEGE_OR_BRANCH_COMPARISON",
          requestedEntities: { collegeCodes: ["2005", "2006"], ambiguousCollegeAliases: ["GCT", "CIT"], branchCodes: [] },
        }),
      ]),
    }
  );
  assert.match(q05Res.reply, /2005/);
  assert.match(q05Res.reply, /2007/);
  assert.doesNotMatch(q05Res.reply, /2006/);
});

test("Boundary Integrity Closure — Q06/Q07 'remain unverified' passes, Q08 Tamil inferred fee rejects, and Stage-4 retains governed evidence", async () => {
  const ctx = resolveBoundedContext({
    intent: "EXPLAIN_SELECTED_RESULT",
    contextIds: ["2005~ME", "2007~ME"],
    year: 2025,
    round: "ROUND_1",
    quota: "GENERAL_ACADEMIC",
    community: "BC",
    language: "en",
  });
  const payload = buildLlmContextPayload(
    ctx,
    "EXPLAIN_SELECTED_RESULT",
    "Compare GCT Coimbatore and CIT Coimbatore Mechanical",
    undefined,
    [
      {
        knowledgeId: "GOVERNED_COMPARISON_SNAPSHOT",
        factFamily: "INSTITUTIONAL_COMPARISON",
        content: "Official websites: https://www.gct.ac.in/ and https://www.cit.edu.in/",
        sourceType: "OFFICIAL_TNEA_BROCHURE",
        sourceId: "GOVERNED_COMPARISON",
        effectiveYear: 2026,
        yearClassification: "YEAR_SCOPED",
        entityScope: "GLOBAL",
        entityId: "comparison_snapshot",
        governanceState: "APPROVED",
        officialOrExplanatory: "OFFICIAL",
        provenance: {
          sourceName: "Governed TNEA 2026 Institutional Snapshot",
          sourceReference: "Official website",
          publisher: "DoTE / Approved Institutional Sources",
          publicationDate: "2026",
          pageOrSection: null,
        },
        retrievalReason: "COMPARISON_TEST_SNAPSHOT",
      },
    ]
  );

  // Live captured Stage-3 phrasing on Q06 & Q07 using 'remain unverified' / 'are unverified' MUST PASS
  const capturedValid = [
    "Primary NIRF placement cohorts and verified fee circulars remain unverified here.",
    "Detailed fee circulars and primary placement cohorts remain unverified here, but you can learn more at https://www.cit.edu.in/.",
    "Official fee circulars and primary NIRF placement cohorts are unverified in our current records, though boys and girls hostels are available on campus.",
  ];
  for (const text of capturedValid) {
    assert.ok(validateLlmReply(text, payload).length > 0, `Expected live captured unverified phrasing to PASS: ${text}`);
  }

  // Inferred low tuition fee from GOVERNMENT institution type on Q08 MUST STILL REJECT
  assert.throws(
    () =>
      validateLlmReply(
        "Government College of Technology, Coimbatore (2005) முழுமையான அரசு நிறுவனம் என்பதால், கல்விக் கட்டணம் குறைவாக இருக்கும்.",
        payload
      ),
    UnsafeModelOutputError
  );

  // When an adversarial Stage-3 provider fails validation on Q08, fallback MUST keep governed comparison & affordability evidence
  const q08Store = new MentorSessionStore();
  const q08Interp = makeInterpreter([
    makePlan({
      primaryIntent: "COLLEGE_OR_BRANCH_COMPARISON",
      learnerStage: "deciding",
      requestedEntities: { collegeCodes: ["2005", "2007"], ambiguousCollegeAliases: [], branchCodes: [] },
    }),
    makePlan({
      primaryIntent: "PERSONAL_TRADEOFF_OR_COUNSELLING_DECISION",
      secondaryIntents: ["COLLEGE_OR_BRANCH_COMPARISON", "SCHOLARSHIP_OR_AFFORDABILITY"],
      learnerStage: "deciding",
      requestedEntities: { collegeCodes: ["2005", "2007"], ambiguousCollegeAliases: [], branchCodes: [] },
      recommendedResponseMode: "GROUNDED_EXPLANATION",
    }),
  ]);
  await explainWithMentorAsync(
    { m9Mode: true, sessionId: "boundary-q08-recovery", language: "en", question: "Compare GCT Coimbatore vs CIT Coimbatore." },
    { env, sessionStore: q08Store, adaptiveInterpreter: q08Interp }
  );
  const q08Recovered = await explainWithMentorAsync(
    {
      m9Mode: true,
      sessionId: "boundary-q08-recovery",
      language: "en",
      question: "எனக்கு family budget குறைவு. இந்த இரண்டு colleges-ல என்னென்ன விஷயங்கள் compare பண்ணி முடிவு எடுக்கணும்?",
    },
    {
      env,
      sessionStore: q08Store,
      adaptiveInterpreter: q08Interp,
      explanationProvider: {
        name: "mock",
        async explain() {
          // Intentionally violates FEE_FACT so Stage-4 OUTPUT_VALIDATOR fires
          return { reply: "Government College of Technology (2005) கல்விக் கட்டணம் குறைவாக இருக்கும்." };
        },
      },
    }
  );
  assert.equal(q08Recovered.responseStatus, "FALLBACK");
  assert.equal(q08Recovered.fallbackSource, "OUTPUT_VALIDATOR");
  assert.equal(q08Recovered.validatorError?.category, "FEE_FACT");
  assert.equal(q08Recovered.presentation, undefined);
  assert.match(q08Recovered.reply, /2005/);
  assert.match(q08Recovered.reply, /2007/);
  assert.doesNotMatch(q08Recovered.reply, /தற்காலிகமாகக் கிடைக்கவில்லை/);
});

test("Boundary Integrity Closure — Final Pathway Applicability blocks TNEA cards, URLs, and actions across trackBCmp (Q18/U09) and fallback paths", async () => {
  const bioStore = new MentorSessionStore();
  const bioInterp = makeInterpreter([
    makePlan({
      activeTrack: "tn_awareness",
      learnerStage: "zero_knowledge",
      primaryIntent: "OPEN_ENDED_CAREER_OR_BRANCH_EXPLORATION",
    }),
    makePlan({
      activeTrack: "tn_awareness",
      learnerStage: "exploring",
      primaryIntent: "COLLEGE_OR_BRANCH_COMPARISON",
      contextReference: "FOLLOW_UP_MODIFICATION",
    }),
  ]);
  await explainWithMentorAsync(
    { m9Mode: true, sessionId: "boundary-q18", language: "ta", question: "நான் Biology படிச்சிருக்கேன், Maths இல்லை. என்ன courses available?" },
    { env, sessionStore: bioStore, adaptiveInterpreter: bioInterp }
  );
  const q18Res = await explainWithMentorAsync(
    {
      m9Mode: true,
      sessionId: "boundary-q18",
      language: "ta",
      question: "Compare Allied Health Sciences, Agriculture and B.Sc. Life Sciences. What will I learn and what are the career opportunities?",
    },
    { env, sessionStore: bioStore, adaptiveInterpreter: bioInterp }
  );
  assert.equal(q18Res.presentation?.kind, "awareness_cards");
  if (q18Res.presentation?.kind === "awareness_cards") {
    assert.equal(q18Res.presentation.cards.some((c) => c.id === "tnea" || /tneaonline\.org/i.test(c.officialUrl ?? "")), false);
    assert.equal(q18Res.presentation.sources.some((s) => /tneaonline\.org/i.test(s.url ?? "")), false);
  }
  assert.equal(
    q18Res.suggestedActions.some((a) => /tneaonline\.org/i.test(`${a.displayLabel} ${Object.values(a.payload).join(" ")}`)),
    false
  );
});

test("Boundary Integrity Closure — Q05 invalid Stage-1 college code (2003) reconciles to GCT vs CIT (2005 vs 2007) while unknown institution still clarifies", async () => {
  const q05Interp = makeInterpreter([
    makePlan({
      primaryIntent: "COLLEGE_OR_BRANCH_COMPARISON",
      learnerStage: "deciding",
      requestedEntities: {
        collegeCodes: ["2003"],
        ambiguousCollegeAliases: ["GCT Coimbatore", "CIT Coimbatore"],
        branchCodes: [],
      },
      recommendedResponseMode: "GROUNDED_EXPLANATION",
    }),
  ]);
  const q05Res = await explainWithMentorAsync(
    {
      m9Mode: true,
      sessionId: "boundary-q05-reconcile",
      language: "en",
      question: "Compare GCT Coimbatore vs CIT Coimbatore.",
    },
    {
      env,
      sessionStore: new MentorSessionStore(),
      adaptiveInterpreter: q05Interp,
    }
  );
  assert.notEqual(q05Res.responseStatus, "CLARIFICATION_REQUIRED");
  assert.equal(q05Res.presentation?.kind, "comparison_factors");
  assert.match(q05Res.reply, /2005/);
  assert.match(q05Res.reply, /2007/);

  const unknownInterp = makeInterpreter([
    makePlan({
      primaryIntent: "HISTORICAL_ADMISSION_QUERY",
      learnerStage: "exploring",
      requestedEntities: { collegeCodes: [], ambiguousCollegeAliases: [], branchCodes: ["CS"] },
    }),
  ]);
  const unknownRes = await explainWithMentorAsync(
    {
      m9Mode: true,
      sessionId: "boundary-unknown-inst",
      language: "en",
      question: "What were the 2025 CSE cutoffs at Silverleaf Engineering Academy?",
    },
    {
      env,
      sessionStore: new MentorSessionStore(),
      adaptiveInterpreter: unknownInterp,
    }
  );
  assert.equal(unknownRes.responseStatus, "CLARIFICATION_REQUIRED");
});

test("Boundary Integrity Closure — Wrong-subject LLM codes (FT/PT) are purged in favor of explicit governed disciplines (PH/FD/CH)", async () => {
  const pharmaInterp = makeInterpreter([
    makePlan({
      primaryIntent: "COLLEGE_OR_BRANCH_COMPARISON",
      learnerStage: "exploring",
      requestedEntities: { collegeCodes: [], ambiguousCollegeAliases: [], branchCodes: ["FT", "PT"] },
      recommendedResponseMode: "DIRECT_VERIFIED",
    }),
  ]);
  const pharmaRes = await explainWithMentorAsync(
    {
      m9Mode: true,
      sessionId: "boundary-pharma-food",
      language: "en",
      question: "Compare Pharmaceutical Technology, Food Technology and Chemical Engineering.",
    },
    {
      env,
      sessionStore: new MentorSessionStore(),
      adaptiveInterpreter: pharmaInterp,
    }
  );
  assert.equal(pharmaRes.presentation?.kind, "comparison_factors");
  assert.match(pharmaRes.reply, /\(PH\)/);
  assert.match(pharmaRes.reply, /\(FD\)/);
  assert.match(pharmaRes.reply, /\(CH\)/);
  assert.doesNotMatch(pharmaRes.reply, /\(FT\)|Fashion Technology|\(PT\)|Printing/i);
});

test("Boundary Integrity Closure — Outer catch GeminiStagingMentorProvider-style UnsafeModelOutputError recovers governed comparison (Q08) and active branch overviews (Q15)", async () => {
  // Q08 outer catch (FEE_FACT thrown inside explanationProvider.explain)
  const q08OuterStore = new MentorSessionStore();
  const q08OuterInterp = makeInterpreter([
    makePlan({
      primaryIntent: "COLLEGE_OR_BRANCH_COMPARISON",
      learnerStage: "deciding",
      requestedEntities: { collegeCodes: ["2005", "2007"], ambiguousCollegeAliases: [], branchCodes: [] },
    }),
    makePlan({
      primaryIntent: "PERSONAL_TRADEOFF_OR_COUNSELLING_DECISION",
      secondaryIntents: ["COLLEGE_OR_BRANCH_COMPARISON", "SCHOLARSHIP_OR_AFFORDABILITY"],
      learnerStage: "deciding",
      requestedEntities: { collegeCodes: ["2005", "2007"], ambiguousCollegeAliases: [], branchCodes: [] },
      recommendedResponseMode: "GROUNDED_EXPLANATION",
    }),
  ]);
  await explainWithMentorAsync(
    { m9Mode: true, sessionId: "boundary-q08-outer", language: "en", question: "Compare GCT Coimbatore vs CIT Coimbatore." },
    { env, sessionStore: q08OuterStore, adaptiveInterpreter: q08OuterInterp }
  );
  const q08OuterRes = await explainWithMentorAsync(
    {
      m9Mode: true,
      sessionId: "boundary-q08-outer",
      language: "en",
      question: "எனக்கு family budget குறைவு. இந்த இரண்டு colleges-ல என்னென்ன விஷயங்கள் compare பண்ணி முடிவு எடுக்கணும்?",
    },
    {
      env,
      sessionStore: q08OuterStore,
      adaptiveInterpreter: q08OuterInterp,
      explanationProvider: {
        name: "mock",
        async explain() {
          throw new UnsafeModelOutputError(
            "Inferred unverified low fee claim",
            "FEE_FACT",
            "Inferred low fees without verified fee circular"
          );
        },
      },
    }
  );
  assert.equal(q08OuterRes.responseStatus, "FALLBACK");
  assert.equal(q08OuterRes.fallbackSource, "OUTPUT_VALIDATOR");
  assert.equal(q08OuterRes.validatorError?.category, "FEE_FACT");
  assert.equal(q08OuterRes.presentation?.kind, "comparison_factors");
  if (q08OuterRes.presentation?.kind === "comparison_factors") {
    assert.deepEqual(q08OuterRes.presentation.options.map((option) => option.id), ["2005", "2007"]);
  }
  assert.match(q08OuterRes.reply, /2005/);
  assert.match(q08OuterRes.reply, /2007/);
  assert.doesNotMatch(q08OuterRes.reply, /தற்காலிகமாகக் கிடைக்கவில்லை/);

  // Q15 outer catch (SCRIPT_CORRUPTION on follow-up to ME/EE/MZ comparison where Stage-1 omits branchCodes)
  const q15OuterStore = new MentorSessionStore();
  const q15OuterInterp = makeInterpreter([
    makePlan({
      primaryIntent: "COLLEGE_OR_BRANCH_COMPARISON",
      learnerStage: "exploring",
      requestedEntities: { collegeCodes: [], ambiguousCollegeAliases: [], branchCodes: ["ME", "EE", "MZ"] },
    }),
    makePlan({
      primaryIntent: "PERSONAL_TRADEOFF_OR_COUNSELLING_DECISION",
      learnerStage: "deciding",
      contextReference: "FOLLOW_UP_MODIFICATION",
      requestedEntities: { collegeCodes: [], ambiguousCollegeAliases: [], branchCodes: [] },
      recommendedResponseMode: "GROUNDED_EXPLANATION",
    }),
  ]);
  await explainWithMentorAsync(
    {
      m9Mode: true,
      sessionId: "boundary-q15-outer",
      language: "ta",
      question: "Compare Mechanical, EEE and Mechatronics in Tamil Nadu engineering.",
    },
    { env, sessionStore: q15OuterStore, adaptiveInterpreter: q15OuterInterp }
  );
  const q15OuterRes = await explainWithMentorAsync(
    {
      m9Mode: true,
      sessionId: "boundary-q15-outer",
      language: "ta",
      question: "Maths எனக்கு கொஞ்சம் கஷ்டம். இந்த branches எனக்கு suitable ஆகுமா?",
    },
    {
      env,
      sessionStore: q15OuterStore,
      adaptiveInterpreter: q15OuterInterp,
      explanationProvider: {
        name: "mock",
        async explain() {
          throw new UnsafeModelOutputError(
            "Model reply contained disallowed script characters",
            "SCRIPT_CORRUPTION",
            "Malformed non-Tamil/English script character in reply"
          );
        },
      },
    }
  );
  assert.equal(q15OuterRes.responseStatus, "FALLBACK");
  assert.equal(q15OuterRes.fallbackSource, "OUTPUT_VALIDATOR");
  assert.equal(q15OuterRes.validatorError?.category, "SCRIPT_CORRUPTION");
  assert.equal(q15OuterRes.presentation?.kind, "comparison_factors");
  if (q15OuterRes.presentation?.kind === "comparison_factors") {
    assert.deepEqual(q15OuterRes.presentation.options.map((option) => option.id).sort(), ["EE", "ME", "MZ"]);
  }
  assert.match(q15OuterRes.reply, /ME|EE|MZ|Mechanical|Electrical|Mechatronics/i);
  assert.doesNotMatch(q15OuterRes.reply, /தற்காலிகமாகக் கிடைக்கவில்லை/);
});

test("Boundary Integrity Closure — U09 non-engineering opt-out after MATHS_SCIENCE prior turn strips TNEA card, URLs, and actions across live and fallback paths", async () => {
  const u09Store = new MentorSessionStore();
  const u09Interp = makeInterpreter([
    makePlan({
      activeTrack: "tnea",
      learnerStage: "exploring",
      primaryIntent: "COLLEGE_OR_BRANCH_COMPARISON",
      requestedEntities: { collegeCodes: [], ambiguousCollegeAliases: [], branchCodes: ["CS", "EC"] },
    }),
    makePlan({
      activeTrack: "tn_awareness",
      learnerStage: "exploring",
      primaryIntent: "LOW_CUTOFF_OR_ALTERNATIVE_PATHWAYS",
      recommendedResponseMode: "GROUNDED_EXPLANATION",
    }),
  ]);
  await explainWithMentorAsync(
    {
      m9Mode: true,
      sessionId: "boundary-u09-optout",
      language: "en",
      question: "I took Maths Physics Chemistry Computer Science in 12th. Compare CSE and ECE.",
    },
    { env, sessionStore: u09Store, adaptiveInterpreter: u09Interp }
  );
  const u09Res = await explainWithMentorAsync(
    {
      m9Mode: true,
      sessionId: "boundary-u09-optout",
      language: "en",
      question: "Engineering venam na, B.Pharm or Nursing/Paramedical ku enna difference and official site enna?",
    },
    { env, sessionStore: u09Store, adaptiveInterpreter: u09Interp }
  );
  assert.equal(u09Res.presentation?.kind, "awareness_cards");
  if (u09Res.presentation?.kind === "awareness_cards") {
    assert.equal(u09Res.presentation.cards.some((c) => c.id === "tnea" || /tneaonline\.org/i.test(c.officialUrl ?? "")), false);
    assert.equal(u09Res.presentation.sources.some((s) => /tneaonline\.org/i.test(s.url ?? "")), false);
  }
  assert.equal(
    u09Res.suggestedActions.some((a) => /tneaonline\.org/i.test(`${a.displayLabel} ${Object.values(a.payload).join(" ")}`)),
    false
  );
  assert.equal(u09Res.officialEscalation ?? null, null);
});

test("Contract Consolidation 1 — Parameterized cached district discovery cannot bypass compound institutionTypes refinement", async () => {
  const cases = [
    {
      id: "cbe-erode-ec",
      districts: ["Coimbatore", "Erode"],
      branch: "EC",
      q1: "Show 2025 Round 2 Coimbatore and Erode ECE allotment observations.",
      q2: "அரசு மற்றும் அரசு உதவி பெறும் கல்லூரிகள் மட்டும் காட்டுங்க.",
      expectedTypes: ["GOVERNMENT", "AIDED"],
    },
    {
      id: "madurai-tvl-ee",
      districts: ["Madurai", "Tirunelveli"],
      branch: "EE",
      q1: "Show 2025 Round 2 Madurai and Tirunelveli EEE records.",
      q2: "Government colleges mattum kaattunga.",
      expectedTypes: ["GOVERNMENT"],
    },
    {
      id: "chennai-cheng-cs",
      districts: ["Chennai", "Chengalpattu"],
      branch: "CS",
      q1: "Show 2025 Round 1 Chennai and Chengalpattu CSE observations.",
      q2: "Government and Aided colleges only.",
      expectedTypes: ["GOVERNMENT", "AIDED"],
    },
  ] as const;

  for (const tc of cases) {
    const store = new MentorSessionStore();
    // Adversarial interpreter omits institutionTypes on refinement turn
    const interp = makeInterpreter([
      makePlan({
        primaryIntent: "HISTORICAL_ADMISSION_QUERY",
        learnerStage: "exploring",
        requestedEntities: { collegeCodes: [], ambiguousCollegeAliases: [], branchCodes: [tc.branch] },
        publicFilters: {
          districts: [...tc.districts],
          years: [2025],
          rounds: ["ROUND_2"],
          quota: "GENERAL_ACADEMIC",
        },
        recommendedResponseMode: "DIRECT_VERIFIED",
      }),
      makePlan({
        primaryIntent: "HISTORICAL_ADMISSION_QUERY",
        learnerStage: "exploring",
        requestedEntities: { collegeCodes: [], ambiguousCollegeAliases: [], branchCodes: [] },
        publicFilters: {},
        contextReference: "FOLLOW_UP_MODIFICATION",
        topicTransition: "CONTINUE",
        recommendedResponseMode: "DIRECT_VERIFIED",
      }),
    ]);

    const t1 = await explainWithMentorAsync(
      { m9Mode: true, sessionId: `cc1-${tc.id}`, language: "en", question: tc.q1 },
      { env, sessionStore: store, adaptiveInterpreter: interp }
    );
    assert.equal(t1.conversationState?.m9Search?.historicalContext?.isDistrictDiscoveryScope, true, `${tc.id} t1 marks discovery scope`);

    const t2 = await explainWithMentorAsync(
      { m9Mode: true, sessionId: `cc1-${tc.id}`, language: "ta", question: tc.q2 },
      { env, sessionStore: store, adaptiveInterpreter: interp }
    );
    assert.equal(t2.presentation?.kind, "historical_table", `${tc.id} renders historical table`);
    if (t2.presentation?.kind === "historical_table") {
      for (const row of t2.presentation.rows) {
        const code = row.collegeLabel?.match(/\((\d{1,4})\)\s*$/)?.[1];
        assert.ok(code, `row missing college code: ${row.collegeLabel}`);
        const type = COHORT_300_METADATA[code!]?.type;
        assert.ok(
          institutionMatchesTypes(type, tc.expectedTypes),
          `${tc.id} leaked excluded type=${type} college=${row.collegeLabel}`
        );
        assert.notEqual(type, "SFC", `${tc.id} must never show SFC after Government/Aided filter`);
      }
    }
    assert.doesNotMatch(t2.reply, /\[சுயநிதி\]|\[Self-Financing\]/i, `${tc.id} reply must not show SFC rows`);
  }
});

test("Contract Consolidation 2 — NormalizedExecutionContract isolates cached discovery and conformance strips leaked filtered rows", () => {
  const contract = buildNormalizedExecutionContract({
    interpretation: {
      activeTrack: "tnea",
      learnerStage: "exploring",
      primaryIntent: "HISTORICAL_ADMISSION_QUERY",
      secondaryIntents: [],
      requestedEntities: { collegeCodes: [], ambiguousCollegeAliases: [], branchCodes: [] },
      publicFilters: {},
      contextReference: "FOLLOW_UP_MODIFICATION",
      comparisonContextScope: "NONE",
      topicTransition: "CONTINUE",
      clarificationRequirement: { needed: false },
      requiredEvidenceTypes: ["GOVERNED_HISTORICAL_DATA"],
      responseComplexity: "DIRECT",
      recommendedResponseMode: "DIRECT_VERIFIED",
    },
    rawQuestion: "Government and Aided colleges only",
    turnLanguage: "en",
    explicitTurnColleges: [],
    explicitInstTypesInTurn: ["GOVERNMENT", "AIDED"],
    priorHistoricalContext: {
      collegeCodes: ["2005", "2007", "2329"],
      isDistrictDiscoveryScope: true,
      districts: ["Coimbatore", "Erode"],
      branch: "EC",
    },
    lockedToNonEngineeringTrack: false,
    interpTrackBCrossStream: false,
    hasUnresolvedInstitution: false,
    shortlistIdsInOrder: [],
    knowledgeUnitIds: [],
    availableYears: [2024, 2025, 2026],
  });
  assert.deepEqual(contract.entities.inheritedSelectedColleges, []);
  assert.deepEqual(contract.entities.cachedDiscoveryColleges, ["2005", "2007", "2329"]);
  assert.deepEqual(contract.discoveryScopeAndFilters.institutionTypes, ["GOVERNMENT", "AIDED"]);

  const conformed = enforceResponseConformanceBoundary({
    contract,
    language: "en",
    rawQuestion: "Government and Aided colleges only",
    candidate: {
      replyText:
        "• Government College of Technology (2005) — EC | 2025 | R2: 185.00\n• Rathinam Technical Campus (Autonomous) (2329) — EC | 2025 | R2: 168.50",
      presentationData: {
        kind: "historical_table",
        track: "tnea",
        title: "Historical observations",
        summary: "2 row(s)",
        columns: ["College", "Branch", "Year", "Category", "Round", "Cutoff"],
        rows: [
          { collegeLabel: "Government College of Technology (2005)", programmeLabel: "EC", year: 2025, category: "BC", round: "R2", value: "185.00" },
          { collegeLabel: "Rathinam Technical Campus (Autonomous) (2329)", programmeLabel: "EC", year: 2025, category: "BC", round: "R2", value: "168.50" },
        ],
        sources: [],
      },
      actionsData: [],
      escalationData: null,
    },
  });
  assert.equal(conformed.safePresentation?.kind, "historical_table");
  if (conformed.safePresentation?.kind === "historical_table") {
    assert.equal(conformed.safePresentation.rows.length, 1);
    assert.match(conformed.safePresentation.rows[0]!.collegeLabel ?? "", /2005/);
  }
  assert.doesNotMatch(conformed.safeReply, /2329|Rathinam/);
});

test("Contract Consolidation 3 — Track-B portal selection, comparison+checklist composition, and opt-out persistence across domain matrices", async () => {
  const domainCases = [
    {
      name: "Allied Health + Agriculture after Maths-Bio TNEA",
      qOptOut: "Actually engineering venam; Allied Health Sciences or B.Sc. Agriculture pathi solli official portal enna nu sollunga.",
      qFollowScholarship: "Family budget tight; government colleges and scholarships for these courses?",
      qFollowCompare: "Compare B.Sc. Agriculture and Allied Health Sciences career scope and list verification checklist.",
      expectedCards: ["tnmedical", "tnau"],
      expectedUrlMatch: /tnmedicalselection\.org[\s\S]*tnau\.ucanapply\.com|tnau\.ucanapply\.com[\s\S]*tnmedicalselection\.org/,
      expectedCompareTerms: [/Agriculture|TNAU/i, /Allied Health|Paramedical/i],
    },
    {
      name: "Law + Commerce after Maths TNEA",
      qOptOut: "Engineering வேண்டாம்; Law LLB மற்றும் B.Com படிக்க official portals என்ன?",
      qFollowScholarship: "குறைந்த செலவில் அரசு சட்டக் கல்லூரி மற்றும் உதவித்தொகை எங்கே பார்ப்பது?",
      qFollowCompare: "Compare 5-year Law and B.Com Commerce career paths and share checklist before applying.",
      expectedCards: ["tndalu", "tngasa"],
      expectedUrlMatch: /tndalu\.ac\.in[\s\S]*admissionportal\.tngasa\.in|admissionportal\.tngasa\.in[\s\S]*tndalu\.ac\.in/,
      expectedCompareTerms: [/Law|TNDALU/i, /Commerce|B\.Com/i],
    },
    {
      name: "Polytechnic + ITI after Maths TNEA",
      qOptOut: "Without engineering B.E., Polytechnic Diploma or Government ITI trade skills official portal sollunga.",
      qFollowScholarship: "Fees and stipend/scholarship options check panna enna portal?",
      qFollowCompare: "Compare Polytechnic Diploma and ITI skill courses with verification checklist.",
      expectedCards: ["tnpoly", "skills"],
      expectedUrlMatch: /tnpoly\.in[\s\S]*skilltraining\.tn\.gov\.in|skilltraining\.tn\.gov\.in[\s\S]*tnpoly\.in/,
      expectedCompareTerms: [/Polytechnic/i, /ITI/i],
    },
  ] as const;

  for (const dc of domainCases) {
    const store = new MentorSessionStore();
    const interp = makeInterpreter([
      makePlan({
        activeTrack: "tnea",
        learnerStage: "exploring",
        primaryIntent: "OPEN_ENDED_CAREER_OR_BRANCH_EXPLORATION",
        requestedEntities: { collegeCodes: [], ambiguousCollegeAliases: [], branchCodes: ["BM", "BT"] },
      }),
      makePlan({
        activeTrack: "tn_awareness",
        learnerStage: "exploring",
        primaryIntent: "OPEN_ENDED_CAREER_OR_BRANCH_EXPLORATION",
      }),
      makePlan({
        activeTrack: "tn_awareness",
        learnerStage: "exploring",
        primaryIntent: "SCHOLARSHIP_OR_AFFORDABILITY",
      }),
      makePlan({
        activeTrack: "tn_awareness",
        learnerStage: "exploring",
        primaryIntent: "COLLEGE_OR_BRANCH_COMPARISON",
      }),
    ]);

    await explainWithMentorAsync(
      { m9Mode: true, sessionId: `tb-${dc.name}`, language: "en", question: "I studied Maths Physics Chemistry Biology in 12th. Which engineering branches link to biology?" },
      { env, sessionStore: store, adaptiveInterpreter: interp }
    );

    const optRes = await explainWithMentorAsync(
      { m9Mode: true, sessionId: `tb-${dc.name}`, language: "en", question: dc.qOptOut },
      { env, sessionStore: store, adaptiveInterpreter: interp }
    );
    assert.equal(optRes.presentation?.kind, "awareness_cards", `${dc.name} opt-out cards`);
    if (optRes.presentation?.kind === "awareness_cards") {
      for (const cid of dc.expectedCards) {
        assert.ok(optRes.presentation.cards.some((c) => c.id === cid), `${dc.name} opt-out missing card ${cid}`);
      }
      assert.equal(optRes.presentation.cards.some((c) => c.id === "tnea"), false, `${dc.name} stripped tnea`);
    }

    const schRes = await explainWithMentorAsync(
      { m9Mode: true, sessionId: `tb-${dc.name}`, language: "en", question: dc.qFollowScholarship },
      { env, sessionStore: store, adaptiveInterpreter: interp }
    );
    assert.equal(schRes.presentation?.kind, "awareness_cards", `${dc.name} follow scholarship cards`);
    if (schRes.presentation?.kind === "awareness_cards") {
      for (const cid of dc.expectedCards) {
        assert.ok(schRes.presentation.cards.some((c) => c.id === cid), `${dc.name} scholarship dropped card ${cid}`);
      }
    }

    const cmpRes = await explainWithMentorAsync(
      { m9Mode: true, sessionId: `tb-${dc.name}`, language: "en", question: dc.qFollowCompare },
      { env, sessionStore: store, adaptiveInterpreter: interp }
    );
    assert.match(cmpRes.reply, dc.expectedUrlMatch, `${dc.name} composed compare+checklist must include requested portals`);
    for (const pat of dc.expectedCompareTerms) {
      assert.match(cmpRes.reply, pat, `${dc.name} missing compared pathway term ${pat}`);
    }
    assert.equal(
      cmpRes.suggestedActions.some((a) => /tneaonline\.org/i.test(`${a.displayLabel} ${Object.values(a.payload).join(" ")}`)),
      false
    );
  }
});

test("Contract Consolidation 4 — Compound multi-knowledge queries retain all K01–K12 units and hostel verification notes", async () => {
  const compoundInterp = makeInterpreter([
    makePlan({
      activeTrack: "tnea",
      learnerStage: "exploring",
      primaryIntent: "SCHOLARSHIP_OR_AFFORDABILITY",
    }),
  ]);
  const resH08 = await explainWithMentorAsync(
    {
      m9Mode: true,
      sessionId: "compound-k08-k10",
      language: "ta",
      question: "Naan hostel-la thangi padikkanum; Post-Matric and Pudhumai Penn scholarships pathi enna unverified procedural details irukku?",
    },
    { env, sessionStore: new MentorSessionStore(), adaptiveInterpreter: compoundInterp }
  );
  assert.match(resH08.reply, /புதுமைப் பெண்/, "Retains K08 Pudhumai Penn");
  assert.match(resH08.reply, /Post\s*-?Matric|PMSS|AICTE TFW/i, "Retains K10 Post-Matric");
  assert.match(resH08.reply, /விடுதி|hostel/i, "Retains hostel non-coverage verification note");

  const resK07K10 = await explainWithMentorAsync(
    {
      m9Mode: true,
      sessionId: "compound-k07-k10",
      language: "en",
      question: "Can First Graduate concession and Post-Matric scholarship apply together, and how about hostel fee?",
    },
    {
      env,
      sessionStore: new MentorSessionStore(),
      adaptiveInterpreter: makeInterpreter([
        makePlan({ activeTrack: "tnea", learnerStage: "exploring", primaryIntent: "SCHOLARSHIP_OR_AFFORDABILITY" }),
      ]),
    }
  );
  assert.match(resK07K10.reply, /First Graduate/i);
  assert.match(resK07K10.reply, /Post-Matric|PMSS/i);
});

test("Contract Consolidation 5 — Shortlist decision intent succeeds deterministically and under adversarial outer-catch Stage-3 validation failure", async () => {
  for (const mode of ["direct", "outer-catch-recovery"] as const) {
    const store = new MentorSessionStore();
    const interp = makeInterpreter([
      makePlan({
        primaryIntent: "COLLEGE_OR_BRANCH_COMPARISON",
        learnerStage: "deciding",
        requestedEntities: { collegeCodes: ["2702", "3795"], ambiguousCollegeAliases: [], branchCodes: [] },
      }),
      makePlan({
        primaryIntent: mode === "direct" ? "PERSONAL_TRADEOFF_OR_COUNSELLING_DECISION" : "COLLEGE_OR_BRANCH_COMPARISON",
        secondaryIntents: mode === "direct" ? [] : ["PERSONAL_TRADEOFF_OR_COUNSELLING_DECISION"],
        learnerStage: "deciding",
        requestedEntities: { collegeCodes: ["2702", "3795"], ambiguousCollegeAliases: [], branchCodes: [] },
        recommendedResponseMode: mode === "direct" ? "DIRECT_VERIFIED" : "GROUNDED_EXPLANATION",
      }),
    ]);

    await explainWithMentorAsync(
      { m9Mode: true, sessionId: `shortlist-${mode}`, language: "en", question: "Compare Bannari Amman (2702) vs SRM TRP (3795)." },
      { env, sessionStore: store, adaptiveInterpreter: interp }
    );

    const t2 = await explainWithMentorAsync(
      {
        m9Mode: true,
        sessionId: `shortlist-${mode}`,
        language: "ta",
        question:
          mode === "direct"
            ? "இந்த இரண்டு கல்லூரிகளின் அடிப்படையில் என் TNEA விருப்பப் பட்டியலை எவ்வாறு ஒழுங்குபடுத்தலாம்?"
            : "இந்த இரண்டு கல்லூரிகளின் வேலைவாய்ப்பு மற்றும் என் TNEA விருப்பப் பட்டியலை எப்படி ஒப்பிட்டு முடிவு செய்வது?",
      },
      {
        env,
        sessionStore: store,
        adaptiveInterpreter: interp,
        ...(mode === "outer-catch-recovery"
          ? {
              explanationProvider: {
                name: "mock",
                async explain() {
                  throw new UnsafeModelOutputError("Unintroduced NAAC claim", "INSTITUTIONAL_STATUS", "NAAC claim");
                },
              },
            }
          : {}),
      }
    );

    assert.match(t2.reply, /2702/);
    assert.match(t2.reply, /3795/);
    if (mode === "direct") {
      assert.equal(t2.responseStatus, "DETERMINISTIC");
      assert.match(t2.reply, /விருப்பப் பட்டிய|4 படிகள்|முன்னுரிமை/);
      assert.ok(t2.suggestedActions.some((a) => a.actionKind === "OPEN_SHORTLIST"));
    } else {
      assert.equal(t2.responseStatus, "FALLBACK");
      assert.equal(t2.fallbackSource, "OUTPUT_VALIDATOR");
      assert.equal(t2.presentation?.kind, "comparison_factors");
      if (t2.presentation?.kind === "comparison_factors") {
        assert.deepEqual(t2.presentation.options.map((option) => option.id).sort(), ["2702", "3795"]);
      }
      assert.doesNotMatch(t2.reply, /தற்காலிகமாகக் கிடைக்கவில்லை/);
    }
  }
});

test("State Integrity 1 — Pure branch comparisons (2+ & 3+ branches) persist exact programmes without inventing colleges across multilingual adversarial follow-ups", async () => {
  const cases = [
    {
      name: "Q14->Q15->Q16->Q17 ME/EE/MZ Tamil+English+TrackB reset",
      compareQ: "Compare Mechanical, EEE and Mechatronics based on what I will learn, practical work and career opportunities.",
      expectedBranches: ["ME", "EE", "MZ"],
      followupQ1: "Maths எனக்கு கொஞ்சம் கஷ்டம். இந்த branches எனக்கு suitable ஆகுமா?",
      followupLang1: "ta" as const,
      followupQ2: "How can I explore these branches practically before choosing?",
      followupLang2: "en" as const,
      resetQ: "நான் Biology படிச்சிருக்கேன், Maths இல்லை. என்ன courses available?",
    },
    {
      name: "CE/EC/AD Tanglish comparison + follow-up",
      compareQ: "Compare Civil, ECE and AI & DS.",
      expectedBranches: ["AD", "CE", "EC"],
      followupQ1: "Physics/chemistry konjam tough ah irundha indha branches explain pannunga.",
      followupLang1: "en" as const,
      followupQ2: "Which everyday activities help me explore these branches?",
      followupLang2: "en" as const,
      resetQ: "Commerce student without maths — what are my options in Tamil Nadu?",
    },
  ];

  for (const tc of cases) {
    const store = new MentorSessionStore();
    const seenPrior: { priorContext?: unknown; scrubbedQuestion?: string }[] = [];
    const observedPayloads: LlmContextPayload[] = [];
    const interp = makeInterpreter(
      [
        makePlan({
          primaryIntent: "COLLEGE_OR_BRANCH_COMPARISON",
          requestedEntities: { collegeCodes: [], ambiguousCollegeAliases: [], branchCodes: tc.expectedBranches },
          topicTransition: "RESET_NEW_TOPIC",
        }),
        // Adversarial turn 2: drops branchCodes AND sets contextReference=NONE + bogus RESET_NEW_TOPIC despite "these/இந்த branches"
        makePlan({
          primaryIntent: "OPEN_ENDED_CAREER_OR_BRANCH_EXPLORATION",
          requestedEntities: { collegeCodes: [], ambiguousCollegeAliases: [], branchCodes: [] },
          contextReference: "NONE",
          topicTransition: "RESET_NEW_TOPIC",
          recommendedResponseMode: "GROUNDED_EXPLANATION",
        }),
        // Adversarial turn 3: drops branchCodes + mentions CS distractor in question-like follow-up
        makePlan({
          primaryIntent: "OPEN_ENDED_CAREER_OR_BRANCH_EXPLORATION",
          requestedEntities: { collegeCodes: [], ambiguousCollegeAliases: [], branchCodes: [] },
          contextReference: "FOLLOW_UP_MODIFICATION",
          recommendedResponseMode: "GROUNDED_EXPLANATION",
        }),
        // Explicit new non-engineering topic clears branch comparison
        makePlan({
          activeTrack: "tn_awareness",
          learnerStage: "zero_knowledge",
          primaryIntent: "LOW_CUTOFF_OR_ALTERNATIVE_PATHWAYS",
          topicTransition: "RESET_NEW_TOPIC",
        }),
      ],
      seenPrior
    );

    const mockExplainer = {
      name: "mock" as const,
      async explain({ payload }: { payload: LlmContextPayload }) {
        observedPayloads.push(payload);
        const codes = (payload.branch_overviews ?? []).map((b) => b.code).join(", ");
        return { reply: `Guided overview covering ${codes}. Verify college syllabi separately.` };
      },
    };

    const t1 = await explainWithMentorAsync(
      { m9Mode: true, sessionId: `branch-state-${tc.name}`, language: "en", question: tc.compareQ },
      { env, sessionStore: store, adaptiveInterpreter: interp, explanationProvider: mockExplainer }
    );
    assert.equal(t1.responseStatus, "REVIEWED_EDUCATIONAL");
    const snap1 = store.m9Snapshot(`branch-state-${tc.name}`)?.m9Search;
    assert.equal(snap1?.comparisonContext?.kind, "C02_DIFFERENT_BRANCHES");
    assert.deepEqual(
      snap1?.comparisonContext?.options.map((o) => o.branchCode).sort(),
      [...tc.expectedBranches].sort()
    );
    assert.equal(
      snap1?.comparisonContext?.options.some((o) => Boolean(o.collegeCode)),
      false,
      "Must NEVER invent collegeCode for branch-only comparison"
    );
    assert.equal(snap1?.lastCollegeCodes, undefined);

    const t2 = await explainWithMentorAsync(
      { m9Mode: true, sessionId: `branch-state-${tc.name}`, language: tc.followupLang1, question: tc.followupQ1 },
      { env, sessionStore: store, adaptiveInterpreter: interp, explanationProvider: mockExplainer }
    );
    assert.equal(t2.responseStatus, "AI_ASSISTED_MOCK");
    // Prior context passed to Stage 1 includes activeTask=comparison and exact comparisonBranches
    assert.equal((seenPrior[1]?.priorContext as { activeTask?: string })?.activeTask, "comparison");
    assert.deepEqual(
      ([...(seenPrior[1]?.priorContext as { comparisonBranches?: string[] })?.comparisonBranches ?? []]).sort(),
      [...tc.expectedBranches].sort()
    );
    assert.deepEqual(
      (observedPayloads[0]?.branch_overviews ?? []).map((b) => b.code).sort(),
      [...tc.expectedBranches].sort(),
      "Follow-up 1 must receive exact active comparison branches (never CS/EC fallback)"
    );

    const t3 = await explainWithMentorAsync(
      { m9Mode: true, sessionId: `branch-state-${tc.name}`, language: tc.followupLang2, question: tc.followupQ2 },
      { env, sessionStore: store, adaptiveInterpreter: interp, explanationProvider: mockExplainer }
    );
    assert.equal(t3.responseStatus, "AI_ASSISTED_MOCK");
    assert.deepEqual(
      (observedPayloads[1]?.branch_overviews ?? []).map((b) => b.code).sort(),
      [...tc.expectedBranches].sort(),
      "Follow-up 2 must STILL preserve exact active comparison branches"
    );

    // Explicit Track-B reset clears branch comparison context cleanly
    await explainWithMentorAsync(
      { m9Mode: true, sessionId: `branch-state-${tc.name}`, language: "ta", question: tc.resetQ },
      { env, sessionStore: store, adaptiveInterpreter: interp, explanationProvider: mockExplainer }
    );
    const snap4 = store.m9Snapshot(`branch-state-${tc.name}`)?.m9Search;
    assert.equal(snap4?.activeTrack, "tn_awareness");
    assert.equal(snap4?.comparisonContext, undefined, "Track-B topic change must clear stale branch comparison");
  }
});

test("State Integrity 2 — Shared commitTurnConversationState enforces contracts across all origins and preserves sensitive non-persistence", () => {
  const base = {
    topicId: "GENERAL_ENGINEERING_AWARENESS" as const,
    turnCount: 1,
    maxTurns: 8,
    recentTurns: [],
    clarificationState: "NONE" as const,
    compactSummary: null,
    workspaceRevision: "rev-1",
    stale: false,
    resetTriggered: false,
    preferences: { interests: "machines" },
    m9Search: {
      activeTrack: "tnea" as const,
      district: "Coimbatore",
      lastCollegeCodes: ["2005"],
      historicalContext: { district: "Coimbatore", branch: "EC", collegeCodes: ["2005"] },
    },
  };

  // 1. Branch-only comparison clears stale college history and never invents college codes
  const afterBranchCmp = commitTurnConversationState({
    baseConversation: base,
    requestM9Mode: true,
    responseStatus: "REVIEWED_EDUCATIONAL",
    turnText: "Compare ME, EE, MZ",
    replyText: "Branches compared",
    comparisonContextUpdate: {
      kind: "C02_DIFFERENT_BRANCHES",
      options: [{ branchCode: "ME" }, { branchCode: "EE" }, { branchCode: "MZ" }],
    },
  });
  assert.equal(afterBranchCmp.m9Search?.lastCollegeCodes, undefined);
  assert.equal(afterBranchCmp.m9Search?.historicalContext, undefined);
  assert.deepEqual(
    afterBranchCmp.m9Search?.comparisonContext?.options,
    [{ branchCode: "ME" }, { branchCode: "EE" }, { branchCode: "MZ" }]
  );

  // 2. Governed recovery persists Track-B / eligibility updates while unrecovered transport fallback leaves active state untouched
  const afterRecovered = commitTurnConversationState({
    baseConversation: base,
    requestM9Mode: true,
    responseStatus: "FALLBACK",
    isGovernedRecovery: true,
    turnText: "My cutoff is 195 BC — check agriculture vs allied health",
    replyText: "Recovered guidance",
    activeTrackUpdate: "tn_awareness",
    subjectEligibilityUpdate: "BIO_NO_MATH",
    trackBPathwaysUpdate: ["tnau", "tnmedical"],
  });
  assert.equal(afterRecovered.m9Search?.activeTrack, "tn_awareness");
  assert.equal(afterRecovered.m9Search?.subjectEligibilityContext, "BIO_NO_MATH");
  assert.deepEqual(afterRecovered.m9Search?.trackBPathways, ["tnau", "tnmedical"]);
  assert.equal(afterRecovered.m9Search?.lastCollegeCodes, undefined);
  assert.equal(afterRecovered.m9Search?.historicalContext, undefined);
  assert.doesNotMatch(afterRecovered.recentTurns[0]?.text ?? "", /\b195\b|\bBC\b/);

  const afterUnrecoveredTransport = commitTurnConversationState({
    baseConversation: afterBranchCmp,
    requestM9Mode: true,
    responseStatus: "FALLBACK",
    isGovernedRecovery: false,
    turnText: "My 188 MBC followup",
    replyText: "Temporary unavailable",
    comparisonContextUpdate: null,
  });
  assert.deepEqual(
    afterUnrecoveredTransport.m9Search?.comparisonContext?.options,
    [{ branchCode: "ME" }, { branchCode: "EE" }, { branchCode: "MZ" }],
    "Unrecovered transport fallback must NOT destroy valid active comparison"
  );
  assert.doesNotMatch(afterUnrecoveredTransport.recentTurns.at(-1)?.text ?? "", /\b188\b|\bMBC\b/);

  // 3. Explicit new topic reset clears preferences & stale state
  const afterReset = commitTurnConversationState({
    baseConversation: afterBranchCmp,
    requestM9Mode: true,
    responseStatus: "DETERMINISTIC",
    turnText: "2025 Round 2 in Madurai CSE",
    replyText: "Madurai CSE",
    isExplicitNewTopicReset: true,
    preferencesUpdate: {},
    historicalContextUpdate: { districts: ["Madurai"], branch: "CS", years: [2025], quota: "GENERAL_ACADEMIC", rounds: ["ROUND_2"] },
  });
  assert.deepEqual(afterReset.preferences, {});
  assert.equal(afterReset.m9Search?.comparisonContext, undefined);
  assert.equal(afterReset.m9Search?.historicalContext?.branch, "CS");
});

test("Validator Review 3 — Q08 Tamil legitimate fee advisory passes without false-positive FEE_FACT while real fee claims still reject", async () => {
  const store = new MentorSessionStore();
  const interp = makeInterpreter([
    makePlan({
      primaryIntent: "COLLEGE_OR_BRANCH_COMPARISON",
      learnerStage: "deciding",
      requestedEntities: { collegeCodes: ["2005", "2007"], ambiguousCollegeAliases: [], branchCodes: [] },
    }),
    makePlan({
      primaryIntent: "PERSONAL_TRADEOFF_OR_COUNSELLING_DECISION",
      learnerStage: "deciding",
      requestedEntities: { collegeCodes: ["2005", "2007"], ambiguousCollegeAliases: [], branchCodes: [] },
      recommendedResponseMode: "GROUNDED_EXPLANATION",
    }),
  ]);

  await explainWithMentorAsync(
    { m9Mode: true, sessionId: "q08-val-review", language: "en", question: "Compare GCT Coimbatore vs CIT Coimbatore." },
    { env, sessionStore: store, adaptiveInterpreter: interp }
  );

  const legitimateTamilAdvisory = [
    "குடும்பச் சூழல் மற்றும் கட்டணத்தைக் கருத்தில் கொண்டு முடிவு செய்யும்போது, Government College of Technology, Coimbatore (2005) மற்றும் Coimbatore Institute of Technology, Civil Aerodrome Post, Coimbatore (2007) ஆகிய இரண்டு கல்லூரிகளிலும் சில முக்கியமான விஷயங்களை நீங்கள் கவனிக்க வேண்டும்.",
    "1. 4-ஆண்டு முழுச் செலவு மற்றும் கல்விக் கட்டணம்:\n• இரண்டு கல்லூரிகளும் Coimbatore மாவட்டத்தில் உள்ள அரசு மற்றும் அரசு உதவி பெறும் நிறுவனங்கள் என்றாலும், துல்லியமான கட்டணச் சுற்றறிக்கை இங்கே இன்னும் சரிபார்க்கப்படவில்லை. எனவே, அதிகாரப்பூர்வ இணையதளங்கள் மூலமாகவோ அல்லது கல்லூரி அலுவலகத்தைத் தொடர்பு கொண்டோ 4 ஆண்டுகளுக்கான கல்விக் கட்டணம், விடுதி மற்றும் உணவுச் செலவு குறித்த எழுத்துப்பூர்வ விவரங்களை நேரில் பெற்று ஒப்பிடுவது அவசியம்.",
    "2. கல்வி உதவித்தொகை மற்றும் அரசுத் திட்டங்கள்:\n• உங்களுக்கு 7.5% அரசுப் பள்ளி ஒதுக்கீடு, முதல் பட்டதாரி கல்விக் கட்டணச் சலுகை அல்லது புதுமைப் பெண் திட்டம் போன்ற உதவித்தொகைகள் பொருந்துமா என்பதைச் சரிபார்க்கவும்.",
  ].join("\n\n");

  const passRes = await explainWithMentorAsync(
    {
      m9Mode: true,
      sessionId: "q08-val-review",
      language: "en",
      question: "எனக்கு family budget குறைவு. இந்த இரண்டு colleges-ல என்னென்ன விஷயங்கள் compare பண்ணி முடிவு எடுக்கணும்?",
    },
    {
      env,
      sessionStore: store,
      adaptiveInterpreter: interp,
      explanationProvider: {
        name: "mock",
        async explain() {
          return { reply: legitimateTamilAdvisory };
        },
      },
    }
  );
  assert.equal(passRes.responseStatus, "AI_ASSISTED_MOCK");
  assert.equal(passRes.validatorError, null);
  assert.equal(passRes.conversationState?.m9Search?.comparisonContext?.options.length, 2);

  // Real ungrounded fee claim STILL rejects with FEE_FACT and triggers governed recovery
  const payload = {
    language: "ta" as const,
    intent: "EXPLAIN_SELECTED_RESULT" as const,
    student_question: "budget",
    selected_offerings: [],
    directory_matches: [
      { college_code: "2005", college_name: "Government College of Technology, Coimbatore", district: "Coimbatore", institution_type: "GOVERNMENT" as const, matching_branches: ["ME"] },
      { college_code: "2007", college_name: "Coimbatore Institute of Technology, Civil Aerodrome Post, Coimbatore", district: "Coimbatore", institution_type: "AIDED" as const, matching_branches: ["ME"] },
    ],
  };
  for (const ungroundedFeeClaim of [
    "Government College of Technology (2005) fees are lower than CIT.",
    "GCT (2005) கட்டணம் குறைவு.",
    "1. Fee comparison:\n• CEG tuition fee: 45000.",
    "CEG Tuition fee:\n• ₹50,000 per year.",
  ]) {
    assert.throws(
      () => validateLlmReply(ungroundedFeeClaim, payload),
      (err: unknown) => err instanceof UnsafeModelOutputError && err.category === "FEE_FACT",
      `Expected FEE_FACT rejection for: ${ungroundedFeeClaim}`
    );
  }
});

test("PQ offline benchmark — compound counselling and named assistance retain both answers", async (t) => {
  for (const [language, question, expected] of [
    ["en", "How many choices should I enter, and how do I apply for Pudhumai Penn?", /Pudhumai Penn.*application procedure/is],
    ["ta", "விருப்பப் பட்டியலில் எத்தனை விருப்பங்கள்? புதுமைப் பெண் திட்டத்திற்கு எப்படி விண்ணப்பிப்பது?", /புதுமைப் பெண்.*விண்ணப்ப நடைமுறை/s],
  ] as const) {
    await t.test(language, async () => {
      const response = await explainWithMentorAsync(
        { m9Mode: true, sessionId: `pq-compound-${language}`, language, question },
        { env, sessionStore: new MentorSessionStore() }
      );
      assert.match(response.reply, /choice|விருப்ப/i);
      assert.match(response.reply, expected);
    });
  }
});

test("PQ offline benchmark — pathway text, cards and actions cover the same choices", async () => {
  const response = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "pq-pathways", language: "en", question: "Compare Commerce/Arts, Law and Polytechnic without engineering. Give an application checklist." },
    { env, sessionStore: new MentorSessionStore(), adaptiveInterpreter: makeInterpreter([
      makePlan({ activeTrack: "tn_awareness", primaryIntent: "COLLEGE_OR_BRANCH_COMPARISON" }),
    ]) }
  );
  assert.match(response.reply, /Arts & Science Degrees/);
  assert.match(response.reply, /Law|Legal Studies/i);
  assert.match(response.reply, /Polytechnic/i);
  assert.equal(response.presentation?.kind, "awareness_cards");
  if (response.presentation?.kind !== "awareness_cards") return;
  assert.equal(response.presentation.narrative, response.reply);
  for (const id of ["tngasa", "tndalu", "tnpoly"]) {
    const card = response.presentation.cards.find((item) => item.id === id);
    assert.ok(card?.officialUrl, id);
    assert.ok(response.reply.includes(card.officialUrl), id);
    assert.ok(response.suggestedActions.some((action) => action.payload.url === card.officialUrl), id);
  }
});

test("PQ offline benchmark — length pressure reserves space for all branches without fragments", () => {
  const reply = enforceAnswerCompleteness({
    language: "en",
    requestedBranchCodes: ["CS", "EC", "CH"],
    reply: "Computer Science covers programming and systems. " +
      "There are many projects to explore before you decide. ".repeat(25),
  });
  assert.equal(reply.length <= 900, true);
  assert.match(reply, /Computer Science|CSE/i);
  assert.match(reply, /Chemical/i);
  assert.match(reply, /Electronics|ECE/i);
  assert.doesNotMatch(reply, /…|\.\.\./u);
});

test("SE-01 W3 regression — length recovery retains a complete comparison lead and every requested branch", () => {
  const lead = "The practical comparison is about different engineering work, not a ranking.";
  const longReply = `${lead} Civil Engineering studies structures and transport systems. Electrical Engineering studies circuits and power systems. Chemical Engineering studies process design. ${"Optional background detail. ".repeat(60)}`;
  const reply = enforceAnswerCompleteness({
    language: "en",
    requestedBranchCodes: ["CE", "EE", "CH"],
    reply: longReply,
    maxLength: 900,
  });
  assert.ok(reply.length <= 900);
  assert.match(reply, /Civil Engineering/i);
  assert.match(reply, /EEE|Electrical Engineering/i);
  assert.match(reply, /Chemical\s*\(CH\)/i);
  assert.match(reply, /The practical comparison is about different engineering work, not a ranking\./);
  assert.doesNotMatch(reply, /Optional background detail\.\s*Optional background detail/);
  assert.doesNotMatch(reply, /(?:…|\.\.\.)\s*$/u);
});

test("SE-01 W2 regression — eligibility state changes only when the student explicitly reports a correction", async () => {
  const store = new MentorSessionStore();
  const sessionId = "se-eligibility-integrity";
  const initial = await explainWithMentorAsync(
    { m9Mode: true, sessionId, language: "en", question: "I studied Biology in Class 12 without Maths. What does that mean for TNEA eligibility?" },
    { env, sessionStore: store, adaptiveInterpreter: makeInterpreter([makePlan({ activeTrack: "tn_awareness", learnerStage: "deciding" })]) }
  );
  assert.equal(initial.conversationState?.m9Search?.subjectEligibilityContext, "BIO_NO_MATH");
  const followUp = await explainWithMentorAsync(
    { m9Mode: true, sessionId, language: "ta", question: "ECE-ல் கணிதம் எவ்வளவு பயன்படும்?" },
    { env, sessionStore: store, adaptiveInterpreter: makeInterpreter([makePlan({ activeTrack: "tn_awareness", learnerStage: "exploring" })]) }
  );
  assert.equal(followUp.conversationState?.m9Search?.subjectEligibilityContext, "BIO_NO_MATH");
  assert.doesNotMatch(followUp.reply, /tneaonline\.org/i);
  const corrected = await explainWithMentorAsync(
    { m9Mode: true, sessionId, language: "en", question: "Correction: I did study Maths with Biology in Class 12; I meant Bio-Maths." },
    { env, sessionStore: store, adaptiveInterpreter: makeInterpreter([makePlan({ activeTrack: "tnea", learnerStage: "deciding" })]) }
  );
  assert.equal(corrected.conversationState?.m9Search?.subjectEligibilityContext, "MATHS_SCIENCE");
  const reset = await explainWithMentorAsync(
    { m9Mode: true, sessionId, language: "en", question: "New topic: what do students study in ECE?", resetTopic: true },
    { env, sessionStore: store, adaptiveInterpreter: makeInterpreter([makePlan({
      activeTrack: "tnea",
      learnerStage: "exploring",
      topicTransition: "RESET_NEW_TOPIC",
      requestedEntities: { collegeCodes: [], ambiguousCollegeAliases: [], branchCodes: ["EC"] },
    })]) }
  );
  assert.equal(reset.conversationState?.m9Search?.subjectEligibilityContext, undefined);
});

test("SE-01 W1/W3 regression — comparative affordability fulfills both named scholarship obligations", async () => {
  const store = new MentorSessionStore();
  const sessionId = "se-compound-budget-obligations";
  let generationCalls = 0;
  await explainWithMentorAsync(
    { m9Mode: true, sessionId, language: "en", question: "Compare GCT Coimbatore (2005) and CIT Coimbatore (2007)." },
    { env, sessionStore: store, adaptiveInterpreter: makeInterpreter([makePlan({
      primaryIntent: "COLLEGE_OR_BRANCH_COMPARISON",
      requestedEntities: { collegeCodes: ["2005", "2007"], ambiguousCollegeAliases: [], branchCodes: [] },
      recommendedResponseMode: "GROUNDED_EXPLANATION",
    })]) }
  );
  const response = await explainWithMentorAsync(
    {
      m9Mode: true,
      sessionId,
      language: "en",
      question: "For both colleges, compare 4-year costs and hostel expenses, and explain how to check First Graduate and Post-Matric scholarship eligibility.",
    },
    {
      env,
      sessionStore: store,
      adaptiveInterpreter: makeInterpreter([makePlan({
        primaryIntent: "PERSONAL_TRADEOFF_OR_COUNSELLING_DECISION",
        secondaryIntents: ["COLLEGE_OR_BRANCH_COMPARISON", "SCHOLARSHIP_OR_AFFORDABILITY"],
        requestedEntities: { collegeCodes: ["2005", "2007"], ambiguousCollegeAliases: [], branchCodes: [] },
        recommendedResponseMode: "GROUNDED_EXPLANATION",
      })]),
      explanationProvider: { name: "mock", async explain() { generationCalls += 1; return { reply: "Check each current fee schedule and ask the college about available support." }; } },
    }
  );
  assert.match(response.reply, /2005/);
  assert.match(response.reply, /2007/);
  assert.match(response.reply, /First Graduate/i);
  assert.match(response.reply, /Post[- ]?Matric/i);
  assert.match(response.reply, /does not contain.*fee|cannot give an exact|not available|check.*official/i);
  assert.equal(generationCalls, 0, "An adequately governed college comparison should use the deterministic affordability path");
  assert.equal(response.answerPolicy, "GOVERNED_DETERMINISTIC");
  assert.equal(response.explanationSource, "DETERMINISTIC");
  assert.equal(response.presentation?.kind, "comparison_factors");
  if (response.presentation?.kind === "comparison_factors") {
    assert.match(response.presentation.narrative ?? response.presentation.summary, /First Graduate/i);
    assert.match(response.presentation.narrative ?? response.presentation.summary, /Post[- ]?Matric/i);
  }
  assert.doesNotMatch(response.reply, /(?:2005|2007)\s+(?:fees?|cost)\s+(?:are|is)\s+(?:lower|higher)|guaranteed admission/i);
});

test("PQ final offline trace replay — captured question journeys and reconstructed provider outputs", async (t) => {
  const history = "HISTORICAL_ADMISSION_QUERY";
  const compare = "COLLEGE_OR_BRANCH_COMPARISON";
  const aid = "SCHOLARSHIP_OR_AFFORDABILITY";
  const entities = (branchCodes: string[], collegeCodes: string[] = []) =>
    ({ branchCodes, collegeCodes, ambiguousCollegeAliases: [] });
  const cases = [
    { id: "Q02", previous: ["198 BC? Can I get CEG Chennai any branch?"], question: "Show me the branches based on previous-year BC historical observations.", plan: { primaryIntent: history, requestedEntities: entities(["BC"]) }, years: [2025], category: "BC" },
    { id: "Q08", previous: ["Compare GCT Coimbatore vs CIT Coimbatore.", "Which is more suitable if I am interested in Mechanical Engineering?", "Compare their fees, hostel facilities, placements and campus life based on available information."], question: "எனக்கு family budget குறைவு. இந்த இரண்டு colleges-ல என்னென்ன விஷயங்கள் compare பண்ணி முடிவு எடுக்கணும்?", plan: { primaryIntent: compare, recommendedResponseMode: "GROUNDED_EXPLANATION" }, generated: "உங்கள் செலவுக்கு எது சிறந்தது என்பதை அறிய கல்விக் கட்டணத்தையும் விடுதிச் செலவையும் ஒப்பிட்டுச் சரிபாருங்கள்.", kind: "comparison_factors", content: /கட்டணம்|fee/i },
    { id: "Q10", previous: ["En cutoff 165 MBC. Coimbatore or Erode la ECE options explore panna help pannunga."], question: "Show me the 2025 Round 2 historical allotment observations.", plan: { primaryIntent: history, requestedEntities: entities(["EC"]), publicFilters: { districts: ["Coimbatore", "Erode"], branchCodes: ["EC"], rounds: ["ROUND_2"] } }, years: [2025], round: /^(?:R|ROUND_?)2$/i },
    { id: "Q15", previous: ["Compare Mechanical, EEE and Mechatronics based on what I will learn, practical work and career opportunities."], question: "Maths எனக்கு கொஞ்சம் கஷ்டம். இந்த branches எனக்கு suitable ஆகுமா?", generated: "கணிதம் கஷ்டமாக இருந்தால் (1) அடிப்படைச் சூத்திரங்களைப் பயிற்சி செய்யுங்கள். EEE, ME, MZ பிரிவுகளில் நடைமுறைப் பாடங்கள் உள்ளன.", content: /கணிதம்.*பயிற்சி/s },
    { id: "K08", previous: ["Compare PSG College of Technology, Coimbatore (2006) vs Thiagarajar College of Engineering, Madurai (5008)."], question: "எங்கள் குடும்ப வருமானம் குறைவு; இந்த இரண்டு கல்லூரிகளிலும் 4-ஆண்டு செலவு, விடுதி மற்றும் உதவித்தொகை பற்றி என்னென்ன சரிபார்க்கணும்?", plan: { primaryIntent: aid, requestedEntities: entities([], ["2006","5008"]) }, content: /2006[\s\S]*5008|5008[\s\S]*2006/, secondary: /உதவித்தொகை/ },
    { id: "P01", question: "My cutoff is 184 BC. Can I get Rajalakshmi Engineering College Thandalam (1211) in any branch?", plan: { primaryIntent: history, requestedEntities: entities([], ["1211"]) }, category: "BC" },
    { id: "P02", previous: ["My cutoff is 184 BC. Can I get Rajalakshmi Engineering College Thandalam (1211) in any branch?"], question: "இதில் Computer Science, Chemical, Artificial Intelligence & Data Science பிரிவுகளில் என்ன பாடங்கள் படிப்போம், வேலை வாய்ப்பு என்ன?", plan: { requestedEntities: entities(["CS","CH","AD","CF","CA","TS"], ["1211"]), recommendedResponseMode: "GROUNDED_EXPLANATION" }, generated: ("CS: நிரலாக்கம் மற்றும் மென்பொருள் உருவாக்கம். CH: வெப்ப இயக்கவியல் மற்றும் வேதித் தொழில். AD: புள்ளியியல் மற்றும் தரவுப் பகுப்பாய்வு. ").repeat(12), content: /(?:CS|கணினி).*(?:CH|வேதி).*(?:AD|தரவு)/s, forbidden: /\b(?:CF|CA|TS)\b/ },
    { id: "P06", previous: ["Compare SVCE Sriperumbudur (1219) vs Rajalakshmi Engineering College (1211) on verified fees, placements, hostels and accreditation."], question: "எங்கள் குடும்பப் பட்ஜெட் குறைவு; இந்த இரண்டு கல்லூரிகளிலும் 4-ஆண்டு செலவு மற்றும் Post-Matric & First Graduate உதவித்தொகைகளுக்கு எப்படி விண்ணப்பிப்பது?", plan: { primaryIntent: aid }, content: /1219[\s\S]*1211|1211[\s\S]*1219/, secondary: /Post[- ]Matric/i },
    { id: "P07", question: "எனக்கு ரோபோட்டிக்ஸ், சென்சார்கள் மற்றும் தானியங்கி இயந்திரக் கட்டுப்பாட்டு அமைப்புகள் பிடிக்கும்; கணிதமும் படித்திருக்கிறேன். என்ன பொறியியல் பிரிவுகளைப் பார்க்கலாம்?", plan: { requestedEntities: entities(["ME","RM","MZ","EI","IC"]) }, content: /ரோபோட்டிக்ஸ்|Robotics/i, secondary: /கருவியியல்|Instrumentation/i },
    { id: "P08", previous: ["எனக்கு ரோபோட்டிக்ஸ், சென்சார்கள் மற்றும் தானியங்கி இயந்திரக் கட்டுப்பாட்டு அமைப்புகள் பிடிக்கும்; கணிதமும் படித்திருக்கிறேன். என்ன பொறியியல் பிரிவுகளைப் பார்க்கலாம்?"], question: "Compare Electronics and Instrumentation Engineering, Instrumentation and Control Engineering, and Robotics and Automation on core subjects, lab work, and career directions.", plan: { primaryIntent: compare, requestedEntities: entities(["EI","IC","RM","RA"]) }, kind: "comparison_factors", optionCount: 3, content: /career/i },
    { id: "P12", previous: ["Compare Arts & Science Degrees, Polytechnic Diploma, and ITI Skill Courses on daily learning and verified portals, and give me an application checklist."], question: "Budget kammi; Pudhumai Penn and Tamil Pudhalvan rendu scholarship-um indha courses-ku apply aaguma, eppadi verify pannanum?", plan: { activeTrack: "tn_awareness", primaryIntent: aid }, kind: "awareness_cards", content: /girls?|மாணவிகள/i, secondary: /boys?|மாணவர்கள/i, forbidden: /tneaonline\.org/i },
  ];
  for (const c of cases) {
    await t.test(c.id, async () => {
      const sessionId = "pq-final-" + c.id;
      const sessionStore = new MentorSessionStore();
      for (const question of c.previous ?? []) {
        await explainWithMentorAsync({ m9Mode: true, sessionId, language: "en", question }, { env, sessionStore });
      }
      const result = await explainWithMentorAsync(
        { m9Mode: true, sessionId, language: "en", question: c.question },
        {
          env, sessionStore,
          ...(c.plan ? { adaptiveInterpreter: makeInterpreter([makePlan({
            ...(c.previous?.length ? { contextReference: "FOLLOW_UP_MODIFICATION", topicTransition: "CONTINUE" } : {}),
            ...c.plan,
          })]) } : {}),
          ...(c.generated ? { explanationProvider: { name: "mock", async explain() { return { reply: c.generated! }; } } } : {}),
        },
      );
      assert.equal(result.validatorError ?? null, null);
      if (c.kind) assert.equal(result.presentation?.kind, c.kind);
      if (c.optionCount) {
        assert.equal(result.presentation?.kind, "comparison_factors");
        assert.equal(result.presentation.options.length, c.optionCount);
      }
      if (c.content) assert.match(result.reply, c.content);
      if (c.secondary) assert.match(result.reply, c.secondary);
      if (c.forbidden) assert.doesNotMatch(result.reply, c.forbidden);
      if (c.years || c.category || c.round) {
        assert.equal(result.presentation?.kind, "historical_table");
        assert.ok(result.presentation.rows.length > 0);
        if (c.years) assert.deepEqual([...new Set(result.presentation.rows.map((r) => r.year))], c.years);
        if (c.category) assert.ok(result.presentation.rows.every((r) => r.category === c.category));
        if (c.round) assert.ok(result.presentation.rows.every((r) => c.round!.test(r.round)));
        assert.ok(result.presentation.sources.length > 0);
      }
      assert.doesNotMatch(JSON.stringify(sessionStore.m9Snapshot(sessionId)?.m9Search ?? {}), /"community"|"cutoff"/);
    });
  }
});
