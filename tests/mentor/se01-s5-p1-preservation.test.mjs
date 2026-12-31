import assert from "node:assert/strict";
import test from "node:test";
import { explainWithMentorAsync, MentorSessionStore } from "../../src/mentor/index.ts";
import {
  enforceAnswerCompleteness,
  resolveGroundedResponseLimit,
  validateLlmReply,
} from "../../src/mentor/output-validator.ts";

const ENV = {
  MENTOR_QA_ENABLED: "1",
  MENTOR_QA_PROVIDER: "gemini",
  MENTOR_STAGING_AUTHORIZED: "1",
  GEMINI_API_KEY: "offline-p1-fixture",
};

function makePlan(overrides = {}) {
  return {
    activeTrack: "tnea",
    learnerStage: "exploring",
    primaryIntent: "OPEN_ENDED_CAREER_OR_BRANCH_EXPLORATION",
    secondaryIntents: [],
    requestedEntities: { collegeCodes: [], ambiguousCollegeAliases: [], branchCodes: [] },
    publicFilters: {},
    contextReference: "NONE",
    comparisonContextScope: "NEW_TASK",
    topicTransition: "CONTINUE",
    clarificationRequirement: { needed: false },
    requiredEvidenceTypes: ["BRANCH_CAREER_PROFILE"],
    responseComplexity: "MODERATE",
    recommendedResponseMode: "GROUNDED_EXPLANATION",
    ...overrides,
  };
}

function makeHarness({ plans, stage3Reply, failStage3 = false }) {
  const store = new MentorSessionStore();
  let turn = 0;
  let stage3Calls = 0;
  let lastStage3Payload = null;
  const options = {
    env: ENV,
    sessionStore: store,
    adaptiveInterpreter: {
      model: "offline-p1-stage1",
      async interpret() {
        return { rawJson: plans[Math.min(turn++, plans.length - 1)] };
      },
    },
    explanationProvider: {
      name: "offline-p1-stage3",
      async explain({ payload }) {
        stage3Calls++;
        lastStage3Payload = payload;
        if (failStage3) throw new Error("Synthetic Stage 3 unavailable");
        const reply = typeof stage3Reply === "function" ? stage3Reply(payload) : stage3Reply;
        return { reply, model: "offline-p1-stage3", usage: { inputTokens: 0, outputTokens: 0 } };
      },
    },
  };
  return {
    ask: (question, language = "ta", sessionId = "p1-session") =>
      explainWithMentorAsync({ m9Mode: true, activePage: "shortlist", sessionId, question, language }, options),
    get stage3Calls() { return stage3Calls; },
    get lastStage3Payload() { return lastStage3Payload; },
  };
}

test("P1A: multi-branch Tanglish/Tamil lab+career explanation survives without static-bullet overwrite while simple queries keep 900 cap", async () => {
  const simpleLimit = resolveGroundedResponseLimit({
    intent: "EXPLAIN_SELECTED_RESULT",
    language: "en",
    student_question: "What is TNEA cutoff formula?",
    selected_offerings: [],
    shortlist_order_immutable: [],
    truth_boundary: "",
  });
  assert.equal(simpleLimit, 900);

  const b02RawTamil =
    "உணவுத் தொழில்நுட்பம், மருந்துத் தொழில்நுட்பம் மற்றும் மருத்துவ மின்னணுவியல் ஆகிய மூன்று பிரிவுகளும் தனித்தனி நோக்கங்களைக் கொண்டுள்ளன. " +
    "உணவுத் தொழில்நுட்பத்தில் உணவு வேதியியல், பதப்படுத்தல் மற்றும் பாதுகாப்பு முறைகளைப் படிப்போம்; இதில் உணவின் தரம் மற்றும் நுண்ணுயிர்களைச் சோதிக்கும் ஆய்வகப் பணிகள் இருக்கும். " +
    "மருந்துத் தொழில்நுட்பத்தில் மருந்து வடிவாக்கம் மற்றும் தயாரிப்பு முறைகளைப் படிப்போம்; இதில் மருந்துகளின் அளவும் தரமும் ஒரேபோல் இருக்கிறதா எனச் சோதிக்கும் செய்முறைகள் இடம்பெறும். " +
    "மருத்துவ மின்னணுவியல் பிரிவில் மின்னணு மின்சுற்றுகள், மருத்துவக் கருவிகள் மற்றும் சமிக்ஞை செயலாக்கம் பற்றிப் படிப்போம்; இதில் மருத்துவக் கருவிகளின் சமிக்ஞைகளை அளந்து வரம்பைப் புரிந்து கொள்ளும் ஆய்வகப் பயிற்சி முக்கியமானது. " +
    "உணவுத் தயாரிப்பு நிறுவனங்கள், மருந்து உற்பத்தித் துறைகள் மற்றும் மருத்துவமனை உபகரணத் தயாரிப்புப் பிரிவுகளில் இவற்றுக்கான வேலை வாய்ப்புகள் வெவ்வேறாக அமைகின்றன. " +
    "இதில் உங்களுக்கு எந்தப் பிரிவின் பாடத்திட்டம் மிகவும் ஈர்க்கிறது?";

  const run = makeHarness({
    plans: [makePlan({ requestedEntities: { collegeCodes: [], ambiguousCollegeAliases: [], branchCodes: ["FD", "PH", "MD"] }, publicFilters: { branchCodes: ["FD", "PH", "MD"] }, responseComplexity: "MODERATE" })],
    stage3Reply: b02RawTamil,
  });
  const res = await run.ask(
    "Food Technology, Pharmaceutical Technology and Medical Electronics — indha moonu B.E./B.Tech branches-la enna padippom, lab work and real career options epdi differ aagum?",
    "ta",
    "p1a-b02",
  );
  assert.equal(res.responseStatus, "AI_ASSISTED");
  assert.equal(run.stage3Calls, 1);
  assert.match(res.reply, /உணவுத் தயாரிப்பு நிறுவனங்கள்/);
  assert.match(res.reply, /மருத்துவமனை உபகரணத் தயாரிப்பு/);
  assert.doesNotMatch(res.reply, /இது அந்தப் பாடத்திட்டத்திற்கான எடுத்துக்காட்டு; எல்லாக் கல்லூரிகளுக்கும் உறுதி அல்ல/);

  // Direct near-boundary completeness check: sentence-safe trim preserves valid prose rather than replacing with static bullets.
  const trimmed = enforceAnswerCompleteness({
    reply: b02RawTamil,
    language: "ta",
    requestedBranchCodes: ["FD", "PH", "MD"],
    maxLength: 900,
  });
  assert.ok(trimmed.length <= 900);
  assert.match(trimmed, /உணவுத் தொழில்நுட்பத்தில்/);
  assert.match(trimmed, /மருந்துத் தொழில்நுட்பத்தில்/);
  assert.match(trimmed, /மருத்துவ மின்னணுவியல்/);
  assert.doesNotMatch(trimmed, /இது அந்தப் பாடத்திட்டத்திற்கான எடுத்துக்காட்டு/);
});

test("P1A: multilingual branch recognition avoids redundant AD bullet and preserves beginner orientation closing question", async () => {
  const r02Reply =
    "• Mechanical (இயந்திரவியல்): விசை, இயக்கம், வெப்பப் பரிமாற்றம் மற்றும் இயந்திர வடிவமைப்பு பாடங்கள் உள்ளன.\n" +
    "• Information Technology (தகவல் தொழில்நுட்பம்): நிரலாக்கம், தரவுத்தளங்கள் மற்றும் கணினி வலையமைப்புகள் கற்பிக்கப்படும்.\n" +
    "• Artificial Intelligence & Data Science (செயற்கை நுண்ணறிவு மற்றும் தரவு அறிவியல்): கணிதம், புள்ளியியல் மற்றும் தரவுப் பகுப்பாய்வு பாடங்கள் உள்ளன.\n" +
    "இந்தத் துறைகளில் மென்பொருள், உற்பத்தி மற்றும் தரவுப் பகுப்பாய்வு வேலை வாய்ப்புகள் உள்ளன.";
  const checked = enforceAnswerCompleteness({
    reply: r02Reply,
    language: "ta",
    requestedBranchCodes: ["ME", "IT", "AD"],
    requireCareerGuidance: true,
    maxLength: 1800,
  });
  assert.equal(checked, r02Reply);
  assert.doesNotMatch(checked, /• AD \(AI & DS\): பாடத்திட்டத்தைச் சரிபாருங்கள்/);

  const v01Long =
    "மதிப்பெண்கள் வருவதற்கு முன்பே உங்களது விருப்பங்களைத் தெளிவாகத் தெரிந்து வைத்திருப்பது பாராட்டுக்குரியது. " +
    "நீங்கள் குறிப்பிட்ட மருத்துவக் கருவிகள், உடல் சிக்னல்கள் மற்றும் சென்சார் தொழில்நுட்பம் சார்ந்த ஆர்வம் கொண்டிருப்பதால், உயிர்மருத்துவப் பொறியியல் (BM), உயிர்தொழில்நுட்பம் (BT) மற்றும் அளவீட்டு மற்றும் கட்டுப்பாட்டுப் பொறியியல் (IC) ஆகிய துறைகளைப் பற்றித் தெரிந்துகொள்ளலாம்.\n\n" +
    "உயிர்மருத்துவப் பொறியியல் துறையில் மனித உடலமைப்பு, மின்சுற்றுகள், சென்சார்கள் மற்றும் மருத்துவக் கருவிகளின் செயல்பாடுகள் பற்றிப் படிப்பீர்கள்; இதயத் துடிப்பைக் கண்காணிக்கும் கருவி இதற்கு ஓர் எடுத்துக்காட்டாகும். " +
    "உயிர்தொழில்நுட்பம் நுண்ணுயிரிகளின் செயல்முறைகளையும் உயிர்வேதிப் பொறியியலையும் ஆராய்கிறது. " +
    "அளவீட்டு மற்றும் கட்டுப்பாட்டுப் பொறியியல் தொழிற்சாலைகளில் அளவிடுதல் மற்றும் சென்சார் மூலம் கட்டுப்பாட்டு முடிவு எடுப்பதைக் கற்றுக்கொடுக்கிறது.\n\n" +
    "இந்த மூன்று பிரிவுகளில் எதைப் பற்றி இன்னும் விரிவாகத் தெரிந்துகொள்ள விரும்புகிறீர்கள்?";
  const run = makeHarness({
    plans: [makePlan({ learnerStage: "zero_knowledge", topicTransition: "RESET_NEW_TOPIC" })],
    stage3Reply: v01Long,
  });
  const v01Res = await run.ask(
    "எனக்கு மருத்துவக் கருவிகள், மனித உடல் சிக்னல்கள் மற்றும் சென்சார் தொழில்நுட்பம் பிடிக்கும்; இன்னும் மதிப்பெண் வரவில்லை. எந்தப் பொறியியல் பிரிவுகளைப் பற்றி தெரிந்துகொள்ளலாம்?",
    "ta",
    "p1a-v01",
  );
  assert.equal(v01Res.responseStatus, "AI_ASSISTED");
  assert.match(v01Res.reply, /எதைப் பற்றி இன்னும் விரிவாகத் தெரிந்துகொள்ள விரும்புகிறீர்கள்\?$/);
});

test("P1B: Tamil and English multi-programme snapshot validation accepts verified autonomy/accreditation and rejects fabricated or wrong-college claims", () => {
  const payload = {
    intent: "EXPLAIN_SELECTED_RESULT",
    language: "ta",
    student_question: "PSG iTech (2377) மற்றும் Loyola-ICAM (1450) ஆகிய இரண்டில் ECE மற்றும் Mechanical விருப்பங்களுக்கு சான்றிதழ் தயாரிப்பு மற்றும் choice-filling வரிசை எப்படி அமைக்கலாம்?",
    selected_offerings: [],
    shortlist_order_immutable: [],
    truth_boundary: "Derived provisional allotment minimum marks only.",
    directory_matches: [
      { college_code: "1450", college_name: "Loyola-ICAM College of Engineering and Technology (LICET), Chennai", district: "Chennai", institution_type: "SFC", matching_branches: ["EC", "ME"] },
      { college_code: "2377", college_name: "PSG Institute of Technology and Applied Research, Neelambur, Coimbatore", district: "Coimbatore", institution_type: "SFC", matching_branches: ["EC", "ME"] },
    ],
    retrieved_knowledge: [
      {
        knowledgeId: "GOVERNED_COMPARISON_SNAPSHOT",
        factFamily: "INSTITUTIONAL_COMPARISON",
        content: [
          "1. பல-பாடப்பிரிவு ஒப்பீடு (EC & ME @ 1450 vs 2377):",
          "• Loyola-ICAM College of Engineering and Technology (LICET), Chennai (1450, Chennai — சுயநிதி கல்லூரி (Self-Financing / Private))",
          "  ↳ நிறுவன விவரம்: தன்னாட்சி (TNEA 2026 அரசுக் கையேடு) · NBA (செயலில்): CS/EC/EE/ME/IT · விடுதி: மாணவர்/மாணவி | இன்னும் சரிபார்க்கப்படாதவை: NIRF வேலைவாய்ப்பு எண்கள், கட்டணச் சுற்றறிக்கை",
          "• PSG Institute of Technology and Applied Research, Neelambur, Coimbatore (2377, Coimbatore — சுயநிதி கல்லூரி (Self-Financing / Private))",
          "  ↳ நிறுவன விவரம்: தன்னாட்சி (TNEA 2026 அரசுக் கையேடு) · NAAC A+ (Cycle 1) · NIRF UG-4yr 2024-25: 269/311 பணியில், நடுநிலைச் சம்பளம் ₹7.5L/ஆண்டு | இன்னும் சரிபார்க்கப்படாதவை: கட்டணச் சுற்றறிக்கை",
        ].join("\n"),
        sourceType: "OFFICIAL_TNEA_BROCHURE",
        sourceId: "SRC-CMP",
        effectiveYear: 2026,
        yearClassification: "CURRENT_CYCLE",
        entityScope: "COLLEGE",
        entityId: "1450,2377",
        governanceState: "APPROVED",
        officialOrExplanatory: "OFFICIAL",
        provenance: { sourceName: "TNEA 2026", sourceReference: "snapshot", publisher: "DoTE", publicationDate: null, pageOrSection: null },
        retrievalReason: "COMPARISON",
      },
    ],
  };

  const validTamilChoiceReply =
    "PSG Institute of Technology and Applied Research (2377) தன்னாட்சி கல்லூரி, NAAC A+ மற்றும் NIRF 269/311 பணியில் உள்ள தரவுடன் உள்ளது. " +
    "Loyola-ICAM (1450) தன்னாட்சி கல்லூரி மற்றும் NBA அங்கீகாரம் கொண்டது. இரு கல்லூரிகளின் கட்டணச் சுற்றறிக்கை இங்கு சரிபார்க்கப்படவில்லை.\n\n" +
    "சான்றிதழ் தயாரிப்பு: 10th, 12th மதிப்பெண் சான்றிதழ்கள், மாற்றுச் சான்றிதழ் (TC), சாதிச் சான்றிதழ் மற்றும் முதல் பட்டதாரி சான்று தயாராக வைத்திருங்கள். " +
    "உங்கள் உண்மையான விருப்பப்படி #1 முதல் வரிசைப்படுத்தி tneaonline.org-ல் சரிபார்க்கவும்.";

  const validated = validateLlmReply(validTamilChoiceReply, payload, [], [], 1800);
  assert.match(validated, /சான்றிதழ் தயாரிப்பு/);
  assert.match(validated, /தன்னாட்சி/);

  // Adversarial negative 1: fabricated fee despite "இன்னும் சரிபார்க்கப்படாதவை: கட்டணச் சுற்றறிக்கை"
  assert.throws(
    () => validateLlmReply(`${validTamilChoiceReply}\n1450 கல்லூரியின் ஆண்டு கல்விக் கட்டணம் ₹95,000 ஆகும்.`, payload, [], [], 1800),
    (err) => err?.category === "FEE_FACT",
  );
  // Adversarial negative 2: ungrounded autonomy for a different college not marked autonomous in snapshot
  assert.throws(
    () => validateLlmReply("Anna University Regional Campus, Coimbatore (2025) தன்னாட்சி கல்லூரி ஆகும்.", payload, [], [], 1800),
    (err) => err?.category === "INSTITUTIONAL_STATUS",
  );
  // Adversarial negative 3: unverified NIRF claim attributed to 1450 (where NIRF is after இன்னும் சரிபார்க்கப்படாதவை)
  assert.throws(
    () => validateLlmReply("Loyola-ICAM (1450) NIRF median package ₹9L/yr with 95% placement.", payload, [], [], 1800),
    (err) => err?.category === "PLACEMENT_FACT" || err?.category === "INSTITUTIONAL_STATUS" || err?.category === "EVIDENCE_FIDELITY",
  );
});

test("P1C: contextual day-scholar + scheme question hands off verified facts to Stage 3, recovers safely on provider failure, and keeps direct factual lookups deterministic", async () => {
  const dayScholarReply =
    "திருநெல்வேலி அருகிலிருந்து Government College of Engineering, Tirunelveli (4974) கல்லூரிக்கு தினமும் பேருந்தில் (day-scholar) சென்றால் விடுதி மற்றும் மெஸ் செலவுகள் தவிர்க்கப்படும்; " +
    "ஆனால் தினசரி பேருந்து கட்டணத்தைத் தனியாகக் கணக்கிட வேண்டும் (கல்லூரி கட்டண விவரங்கள் இங்கு சரிபார்க்கப்படவில்லை).\n\n" +
    "7.5% அரசுப் பள்ளி ஒதுக்கீட்டின் (G.O. 221) கீழ் சரிபார்க்கப்பட்ட சேர்க்கைக்குக் கல்விக் கட்டணம் மற்றும் மேம்பாட்டுக் கட்டணத்தைத் தமிழ்நாடு அரசு செலுத்தும். " +
    "தமிழ்ப் புதல்வன் திட்டத்தின் கீழ் தகுதியுள்ள மாணவர்களுக்கு மாதம் ₹1,000 DBT கிடைக்கும்; துல்லியமான விண்ணப்ப நடைமுறையை tneaonline.org மற்றும் tn.gov.in-ல் உறுதிப்படுத்தவும்.";

  const v08Plan = makePlan({
    activeTrack: "tn_awareness",
    learnerStage: "deciding",
    primaryIntent: "SCHOLARSHIP_OR_AFFORDABILITY",
    secondaryIntents: ["OFFICIAL_PROCEDURE_OR_ELIGIBILITY"],
    requestedEntities: { collegeCodes: ["4974"], ambiguousCollegeAliases: [], branchCodes: [] },
    publicFilters: { district: "Tirunelveli", quota: "GOVT_SCHOOL_7_5" },
    contextReference: "FOLLOW_UP_MODIFICATION",
    requiredEvidenceTypes: ["AFFORDABILITY_SCHOLARSHIP", "OFFICIAL_TNEA_KNOWLEDGE", "INSTITUTIONAL_PROFILE"],
  });

  const liveRun = makeHarness({ plans: [v08Plan], stage3Reply: dayScholarReply });
  const liveRes = await liveRun.ask(
    "Suppose naan Tirunelveli pakkam day-scholar aa irundhu 4974-ku poren, hostel thevai illai; plus naan 6th to 12th Government school-la padichen — 7.5% quota fee support and Tamil Pudhalvan epdi check pannanum?",
    "ta",
    "p1c-v08-live",
  );
  assert.equal(liveRes.responseStatus, "AI_ASSISTED");
  assert.equal(liveRun.stage3Calls, 1);
  const suppliedKnowledgeIds = (liveRun.lastStage3Payload?.retrieved_knowledge ?? []).map((k) => k.knowledgeId);
  assert.ok(suppliedKnowledgeIds.includes("M11_T02_K06"), "K06 (7.5% G.O. 221) must be supplied to Stage 3");
  assert.ok(suppliedKnowledgeIds.includes("M11_T02_K09"), "K09 (Tamil Pudhalvan) must be supplied to Stage 3");
  assert.match(liveRes.reply, /day-scholar|பேருந்தில்/);
  assert.match(liveRes.reply, /4974/);
  assert.equal(liveRes.presentation?.track, "tnea");
  assert.doesNotMatch(JSON.stringify(liveRes.presentation ?? {}), /\b(?:TNGASA|Polytechnic|ITI)\b/i);

  // Provider failure recovery must remain safe, on TNEA, and keep both schemes without Track-B portals
  const failRun = makeHarness({ plans: [v08Plan], failStage3: true });
  const failRes = await failRun.ask(
    "Suppose naan Tirunelveli pakkam day-scholar aa irundhu 4974-ku poren, hostel thevai illai; plus naan 6th to 12th Government school-la padichen — 7.5% quota fee support and Tamil Pudhalvan epdi check pannanum?",
    "ta",
    "p1c-v08-fail",
  );
  assert.equal(failRun.stage3Calls, 1);
  assert.match(failRes.reply, /G\.O\.\s*\(Ms\.\)\s*No\.\s*221|221/);
  assert.match(failRes.reply, /தமிழ்ப்?\s*புதல்வன்|Tamil Pudhalvan/i);
  assert.equal(failRes.presentation?.track, "tnea");
  assert.doesNotMatch(JSON.stringify(failRes.presentation ?? {}), /\b(?:TNGASA|Polytechnic|ITI)\b/i);

  // Straightforward factual lookup (no day-scholar/commute contextual reasoning) remains deterministic
  const directRun = makeHarness({
    plans: [makePlan({
      activeTrack: "tnea",
      learnerStage: "deciding",
      primaryIntent: "SCHOLARSHIP_OR_AFFORDABILITY",
      secondaryIntents: ["OFFICIAL_PROCEDURE_OR_ELIGIBILITY"],
      publicFilters: { quota: "GOVT_SCHOOL_7_5" },
      requiredEvidenceTypes: ["OFFICIAL_TNEA_KNOWLEDGE"],
    })],
    stage3Reply: "should not be called",
  });
  const directRes = await directRun.ask(
    "7.5% அரசுப் பள்ளி ஒதுக்கீட்டில் இடம் கிடைத்தால் கல்விக் கட்டணம், விடுதி மற்றும் மெஸ் உணவுச் செலவு எல்லாமே இலவசமா?",
    "ta",
    "p1c-direct",
  );
  assert.equal(directRun.stage3Calls, 0);
  assert.equal(directRes.responseStatus, "CANONICAL");
  assert.match(directRes.reply, /221/);
  assert.match(directRes.reply, /உணவுச் செலவு/);
});

test("P1C: topic reset + future-year supplementary counselling discloses unverified 2028 date without irrelevant Regular/SS text", async () => {
  const run = makeHarness({
    plans: [makePlan({
      activeTrack: "tnea",
      learnerStage: "deciding",
      primaryIntent: "OFFICIAL_PROCEDURE_OR_ELIGIBILITY",
      publicFilters: { years: [2028] },
      topicTransition: "RESET_NEW_TOPIC",
      recommendedResponseMode: "DIRECT_VERIFIED",
      requiredEvidenceTypes: ["OFFICIAL_TNEA_KNOWLEDGE"],
    })],
    stage3Reply: "should not be needed for deterministic official rules",
  });
  const res = await run.ask(
    "Different question: my father works in a Central Government PSU outside Tamil Nadu where I studied Classes 9–12, and I also want to know when TNEA 2028 supplementary counselling starts.",
    "en",
    "p1c-b03",
  );
  assert.match(res.reply, /e-Nativity Certificate/i);
  assert.match(res.reply, /Central Government\/PSU/i);
  assert.match(res.reply, /2028.*not verified here|not verified here.*2028/i);
  assert.doesNotMatch(res.reply, /three funding structures|Self-Supporting \(SS\) streams/i);
});
