import test from "node:test";
import assert from "node:assert/strict";
import {
  explainWithMentorAsync,
  MentorSessionStore,
  validateAndSanitizeInterpretation,
  validateLlmReply,
  UnsafeModelOutputError,
  type AdaptiveInterpreterProvider,
  type MentorExplanationProvider,
} from "../../src/mentor/index.ts";
import type { MentorRequest } from "../../src/mentor/types.ts";

const ENV = { MENTOR_QA_ENABLED: "1", MENTOR_QA_PROVIDER: "mock" };
let replayId = 0;

/** Sanitized, self-contained interpretation fixtures distilled from the SE-01 capture. */
function plan(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    activeTrack: "tnea",
    learnerStage: "exploring",
    primaryIntent: "OPEN_ENDED_CAREER_OR_BRANCH_EXPLORATION",
    secondaryIntents: [],
    requestedEntities: { collegeCodes: [], ambiguousCollegeAliases: [], branchCodes: [] },
    publicFilters: {},
    contextReference: "NONE",
    comparisonContextScope: "UNSPECIFIED",
    topicTransition: "CONTINUE",
    clarificationRequirement: { needed: false },
    requiredEvidenceTypes: ["GENERAL_GUIDANCE"],
    responseComplexity: "MODERATE",
    recommendedResponseMode: "GROUNDED_EXPLANATION",
    ...overrides,
  };
}

function interpreter(rawJson: unknown, calls: { input?: unknown } = {}): AdaptiveInterpreterProvider {
  return {
    name: "recorded-se01-stage1",
    model: "offline-recorded",
    async interpret(input) {
      calls.input = input;
      return { rawJson, model: this.model, inputTokens: 0, outputTokens: 0, latencyMs: 0 };
    },
  };
}

function capturedReply(reply: string, calls: { payload?: unknown }, shouldFail = false): MentorExplanationProvider {
  return {
    name: "offline-recorded-stage3",
    async explain({ payload }) {
      calls.payload = payload;
      if (shouldFail) throw new Error("synthetic provider unavailable");
      return { reply, model: "recorded-output", usage: { inputTokens: 0, outputTokens: 0 } };
    },
  };
}

async function replay(
  question: string,
  rawPlan: unknown,
  options: { language?: "ta" | "en"; sessionId?: string; store?: MentorSessionStore; reply?: string; failProvider?: boolean; }
) {
  const calls: { interpreter?: unknown; payload?: unknown } = {};
  const request: MentorRequest = {
    m9Mode: true,
    sessionId: options.sessionId ?? `se01-${++replayId}`,
    language: options.language ?? "en",
    question,
  };
  const response = await explainWithMentorAsync(request, {
    env: ENV,
    sessionStore: options.store ?? new MentorSessionStore(),
    adaptiveInterpreter: interpreter(rawPlan, { get input() { return calls.interpreter; }, set input(value) { calls.interpreter = value; } }),
    ...(options.reply !== undefined || options.failProvider
      ? { explanationProvider: capturedReply(options.reply ?? "", calls, options.failProvider) }
      : {}),
  });
  return { response, calls };
}

function seedComparison(store: MentorSessionStore, sessionId: string): void {
  const base = store.restoreState({ m9Mode: true, sessionId, nextTopicId: "COLLEGE_EXPLORATION", currentWorkspaceRevision: "se01-test" });
  store.saveTurn(sessionId, {
    ...base,
    m9Search: {
      activeTrack: "tnea",
      district: "Coimbatore",
      lastCollegeCodes: ["2005", "2007"],
      comparisonContext: {
        kind: "C01_SAME_BRANCH",
        options: [
          { collegeCode: "2005", branchCode: "ME" },
          { collegeCode: "2007", branchCode: "ME" },
        ],
      },
    },
  });
}

// These Stage-3 bodies are captured synthetic outputs, not live calls in this suite.
const Q06_STAGE3 = `Looking at Mechanical Engineering (ME) in Coimbatore, you have two prominent options listed in the governed directory: Government College of Technology, Coimbatore (2005) under a Government institutional type, and Coimbatore Institute of Technology, Civil Aerodrome Post, Coimbatore (2007) under a Government-Aided institutional type. Both institutions feature Mechanical Engineering, but they operate under distinct institutional settings. Option A, Government College of Technology, Coimbatore (2005) — Government (Website: https://www.gct.ac.in/), is noted in the governed TNEA 2026 data as autonomous. Option B, Coimbatore Institute of Technology, Civil Aerodrome Post, Coimbatore (2007) — Government-Aided (Website: https://www.cit.edu.in/), is also autonomous (established in 1956 per institution reports) and lists active NBA accreditation for Mechanical Engineering alongside six Centres of Excellence covering fields like Industrial Automation, E-Mobility, and Material Characterization. Exact tuition fee circulars, hostel fee structures, and primary NIRF placement cohorts remain unverified here for both colleges. When deciding which is more suitable, you might want to weigh practical factors such as your daily commute or hostel comfort, 4-year total out-of-pocket costs, and specific lab facilities. Would you like to check how to request official fee circulars from these institutions?`;

const Q08_STAGE3 = `குடும்பச் சூழல் மற்றும் கட்டணத்தைக் கருத்தில் கொண்டு முடிவு செய்யும்போது, Government College of Technology, Coimbatore (2005) மற்றும் Coimbatore Institute of Technology, Civil Aerodrome Post, Coimbatore (2007) ஆகிய இரண்டு கல்லூரிகளிலும் சில முக்கியமான விஷயங்களை நீங்கள் கவனிக்க வேண்டும். 1. 4 ஆண்டு முழுச் செலவு மற்றும் சலுகைகள்: இவ்விரு கல்லூரிகளிலும் உள்ள அதிகாரப்பூர்வ கட்டணச் சுற்றறிக்கைகள் மற்றும் 4 ஆண்டுக்கான முழுச் செலவு (விடுதி, உணவு, பேருந்து கட்டணம் மற்றும் நூல்கள் உட்பட) விவரங்களை நேரில் அல்லது கல்லூரிகளின் இணையதளம் மூலமாகச் சரிபார்க்கவும். உங்களுக்கு First Graduate Tuition Fee Concession, 7.5% அரசுப் பள்ளி ஒதுக்கீடு அல்லது இதர கல்வி உதவித்தொகைகள் பொருந்துமா என்பதை அதிகாரப்பூர்வ TNEA கையேடு மற்றும் tneaonline.org தளத்தில் உறுதிப்படுத்திக் கொள்ளுங்கள். 2. அன்றாடப் பயணம் மற்றும் விடுதி வசதி: உங்கள் வீட்டில் இருந்து கல்லூரிகளுக்கு தினசரி சென்று வர முடியுமா அல்லது விடுதியில் தங்கிப் படிக்க வேண்டுமா என்பதைப் பாருங்கள். விடுதியில் தங்கும் பட்சத்தில், விடுதி மற்றும் உணவுச் செலவுகள் உங்கள் குடும்பத்தின் மாதாந்திர பட்ஜெட்டுக்குள் வருகிறதா என்பதை முன்கூட்டியே கணக்கிடுவது நல்லது. 3. கல்லூரிகளின் அடிப்படை விவரங்கள்: Government College of Technology, Coimbatore (2005, Coimbatore) அரசுப் பொறியியல் கல்லூரியாக இயங்குகிறது. Coimbatore Institute of Technology, Civil Aerodrome Post, Coimbatore (2007, Coimbatore) அரசு உதவி பெறும் கல்லூரியாகும். இவ்விரு நிறுவனங்களின் தற்போதைய கல்விச் சூழல் மற்றும் உள்கட்டமைப்பு வசதிகளைப் பற்றி மாணவர்களிடமோ அல்லது பட்டதாரிகளிடமோ கேட்டுத் தெரிந்து கொள்ளலாம். இந்த இரண்டு விருப்பங்களில் உங்கள் குடும்பத்தின் பொருளாதாரச் சூழலுக்கும் பயண வசதிக்கும் எது மிகவும் பொருத்தமாக இருக்கும் என்று நினைக்கிறீர்கள்?`;

test("SE-01 captured Q06 and Q08 independently preserve named options, uncertainty and complete comparison details", async () => {
  const q06Plan = plan({
    primaryIntent: "COLLEGE_OR_BRANCH_COMPARISON",
    secondaryIntents: ["PERSONAL_TRADEOFF_OR_COUNSELLING_DECISION"],
    requestedEntities: { collegeCodes: ["2005", "2007"], ambiguousCollegeAliases: [], branchCodes: ["ME"] },
    publicFilters: { district: "Coimbatore", branchCodes: ["ME"] },
    comparisonContextScope: "ALL_ACTIVE_OPTIONS",
  });
  const q06Store = new MentorSessionStore();
  seedComparison(q06Store, "se01-q06");
  const q06 = await replay("Which is more suitable if I am interested in Mechanical Engineering?", q06Plan, { store: q06Store, sessionId: "se01-q06", reply: Q06_STAGE3 });
  assert.match(q06.response.reply, /2005/);
  assert.match(q06.response.reply, /2007/);
  assert.match(q06.response.reply, /Government-Aided|அரசு உதவி/);
  assert.match(q06.response.reply, /unverified|not verified|unknown/i);
  assert.equal(q06.response.presentation?.kind, "comparison_factors");
  assert.ok(q06.response.conversationState?.m9Search?.comparisonContext?.options.length === 2);

  const q08Plan = plan({
    learnerStage: "deciding",
    primaryIntent: "PERSONAL_TRADEOFF_OR_COUNSELLING_DECISION",
    secondaryIntents: ["COLLEGE_OR_BRANCH_COMPARISON", "SCHOLARSHIP_OR_AFFORDABILITY"],
    requestedEntities: { collegeCodes: ["2005", "2007"], ambiguousCollegeAliases: [], branchCodes: ["ME"] },
    publicFilters: { district: "Coimbatore", branchCodes: ["ME"] },
    comparisonContextScope: "ALL_ACTIVE_OPTIONS",
  });
  const q08Store = new MentorSessionStore();
  seedComparison(q08Store, "se01-q08");
  const q08 = await replay("எனக்கு family budget குறைவு. இந்த இரண்டு colleges-ல என்னென்ன விஷயங்கள் compare பண்ணி முடிவு எடுக்கணும்?", q08Plan, { language: "ta", store: q08Store, sessionId: "se01-q08", reply: Q08_STAGE3 });
  assert.match(q08.response.reply, /2005/);
  assert.match(q08.response.reply, /2007/);
  assert.match(q08.response.reply, /1\./);
  assert.match(q08.response.reply, /2\./);
  assert.match(q08.response.reply, /3\./, "final requested list item must survive validation and length handling");
  assert.match(q08.response.reply, /சலுகை|கட்டண|செலவு/);
  assert.equal(q08.response.presentation?.kind, "comparison_factors");
  assert.ok(q08.response.conversationState?.m9Search?.comparisonContext?.options.length === 2);
});

test("SE-01 multilingual U01/U02 fixtures preserve each explicit governed programme", async () => {
  const u01 = await replay(
    "எனக்கு இரசாயனம் மற்றும் தொழிற்சாலை செயல்முறைகள் மீது ஆர்வம்; என் மதிப்பெண் இன்னும் வரவில்லை. எந்தப் பொறியியல் பிரிவுகளைப் பற்றி தெரிந்துகொள்ளலாம்?",
    plan({ requestedEntities: { collegeCodes: [], ambiguousCollegeAliases: [], branchCodes: ["CH", "MT", "PE"] } }),
    { language: "ta", reply: "இரசாயனம் மற்றும் தொழிற்சாலை செயல்முறைகள் மீது உங்களுக்கு இருக்கும் ஆர்வத்திற்கு ஏற்ப இரண்டு முக்கியமான பிரிவுகளைப் பற்றி பார்க்கலாம். வேதிப் பொறியியல் (CH) துறையில், ஒரு கலவையிலிருந்து வேண்டிய பொருளைப் பிரிக்க வெப்பம், ஓட்டம் மற்றும் வேதிவினைகளை அளந்து திட்டமிடுவது பற்றிப் படிப்பீர்கள். உதாரணமாக, மருந்து தயாரிப்பு அல்லது உணவுப் பொருட்கள் உற்பத்தி செய்யும் பெரிய தொழிற்சாலைகளில் மூலப்பொருட்களைப் பாதுகாப்பாக மாற்றுவதைப் புரிந்து கொள்ளலாம். பெட்ரோலியப் பொறியியல் (PE) துறையில், நிலத்தடியில் உள்ள திரவத்தைப் பற்றித் தகவல் பெற புவியியல் பதிவுகள், கிணறு தோண்டுதல் மற்றும் நீர்த்தேக்கம் பற்றிய கணக்குகளை ஆராய்வது பற்றிப் படிப்பீர்கள். உதாரணமாக, பூமிக்கு அடியில் இருக்கும் இயற்கை வளங்களை அறிவியல் முறையில் கண்டறிந்து வெளியே எடுக்கும் வழிமுறைகளை இதில் தெரிந்து கொள்ளலாம். இந்த இரண்டு பிரிவுகளில் எந்தப் பிரிவு உங்கள் எதிர்காலக் கல்விக்குப் பொருத்தமாக இருக்கும் என்று நினைக்கிறீர்கள்?"
    }
  );
  assert.deepEqual(u01.response.conversationState?.m9Search?.historicalContext?.branchCodes ?? [], []);
  assert.match(u01.response.reply, /CH/);
  assert.match(u01.response.reply, /PE/);

  const u02Question = "Compare Chemical Engineering, Production Engineering, and Metallurgical Engineering on what I will learn, practical lab work, and career directions.";
  const u02 = await replay(
    u02Question,
    plan({ requestedEntities: { collegeCodes: [], ambiguousCollegeAliases: [], branchCodes: ["CH", "PE", "MZ"] } }),
    { reply: "Comparing these three branches shows how they focus on different industrial scales. Chemical engineering looks at heat, flow, and chemical reactions for separating materials, with lab work involving fluid flow and reactor setups leading toward process or plant roles. Production engineering studies manufacturing processes, machine tools, and factory automation, where hands-on lab work involves machining and tool design for industrial operations. Metallurgical engineering explores metal extraction, alloy properties, and material testing, featuring labs on microstructure analysis and heat treatment for materials development. Which of these three areas matches your daily interests most?"
    }
  );
  assert.match(u02.response.reply, /Chemical Engineering/i);
  assert.match(u02.response.reply, /Production Engineering/i);
  assert.match(u02.response.reply, /Metallurgical Engineering/i);
  assert.doesNotMatch(u02.response.reply, /MZ/);
});

test("SE-01 U04/U05 retain every historical programme while keeping cutoff and community local", async () => {
  const store = new MentorSessionStore();
  const seen: { input?: unknown; payload?: unknown } = {};
  const firstQuestion = "My cutoff is 167 MBC. UCE Trichy (3011) la 2025 CSE and ECE historical allotment records kaattunga.";
  const first = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "se01-sensitive-chain", language: "en", question: firstQuestion },
    {
      env: ENV,
      sessionStore: store,
      adaptiveInterpreter: interpreter(plan({
        primaryIntent: "HISTORICAL_ADMISSION_QUERY",
        requestedEntities: { collegeCodes: ["3011"], ambiguousCollegeAliases: [], branchCodes: ["CS", "EC"] },
        publicFilters: { years: [2025], branchCodes: ["CS", "EC"] },
        requiredEvidenceTypes: ["GOVERNED_HISTORICAL_DATA"],
      }), { get input() { return seen.input; }, set input(value) { seen.input = value; } }),
    }
  );
  assert.match(first.reply, /3011/);
  assert.match(first.reply, /CS/);
  assert.match(first.reply, /EC/, JSON.stringify({ telemetry: first.adaptiveTelemetry?.interpretation, historical: first.conversationState?.m9Search?.historicalContext, reply: first.reply }));
  assert.deepEqual(first.conversationState?.m9Search?.historicalContext?.branchCodes, ["CS", "EC"]);
  assert.doesNotMatch(JSON.stringify(store.m9Snapshot("se01-sensitive-chain")), /167|MBC/i);
  assert.doesNotMatch(JSON.stringify(seen.input), /167|MBC/i);

  const follow = await replay(
    "Check 2024 Round 2 observations for the same branches and college with my 167 MBC.",
    plan({ primaryIntent: "HISTORICAL_ADMISSION_QUERY", contextReference: "FOLLOW_UP_MODIFICATION", requestedEntities: { collegeCodes: [], ambiguousCollegeAliases: [], branchCodes: [] }, publicFilters: { years: [2024], rounds: ["ROUND_2"] }, requiredEvidenceTypes: ["GOVERNED_HISTORICAL_DATA"] }),
    { store, sessionId: "se01-sensitive-chain" }
  );
  assert.match(follow.response.reply, /3011/);
  assert.match(follow.response.reply, /CS/);
  assert.match(follow.response.reply, /EC/);
  assert.ok(follow.response.reply.includes("2024"));
  assert.match(follow.response.reply, /\bR2\b|Round 2|ROUND_2/, follow.response.reply);
  assert.match(follow.response.reply, /request-only|not saved|சேமிக்கப்படாது/i);
  assert.doesNotMatch(JSON.stringify(store.m9Snapshot("se01-sensitive-chain")), /167|MBC/i);
  assert.doesNotMatch(JSON.stringify(follow.calls.interpreter ?? {}), /167|MBC/i);
  assert.doesNotMatch(JSON.stringify(follow.calls.payload ?? {}), /167/);
});

test("SE-01 U08 current explicit governed college wins over broad awareness routing", async () => {
  const u08 = await replay(
    "Suppose naan Salem pakkam day-scholar aa irundhu 2615-ku bus-la poren, hostel illai; plus naan Government school-la padichen — 7.5% fee support and Pudhumai Penn eppadi check pannanum?",
    plan({ activeTrack: "tn_awareness", learnerStage: "zero_knowledge", primaryIntent: "SCHOLARSHIP_OR_AFFORDABILITY", secondaryIntents: ["OFFICIAL_PROCEDURE_OR_ELIGIBILITY"], requestedEntities: { collegeCodes: ["2615"], ambiguousCollegeAliases: [], branchCodes: [] }, publicFilters: { quota: "GOVT_SCHOOL_7_5" } }),
    { language: "ta" }
  );
  assert.match(u08.response.reply, /2615/);
  assert.match(u08.response.reply, /7\.5|Pudhumai|புதுமை/i);
  assert.match(JSON.stringify(u08.response.presentation), /7\.5|Pudhumai|புதுமை/);
  assert.doesNotMatch(u08.response.reply, /broad.*directory|all district colleges/i);
});

test("SE-01 U09 compound eligibility and unpublished schedule request is not consumed by one practical shortcut", async () => {
  const safeAnswer = "TNEA reservation eligibility needs to be checked against the current official brochure for your exact study and category details. I cannot verify or predict a 2027 counselling date; check the official TNEA portal for the published schedule. For the reservation question, compare the brochure's stated conditions with your documents or ask the official help desk.";
  const u09 = await replay(
    "I studied Classes 6–12 outside Tamil Nadu, though my family has a Tamil Nadu nativity certificate — am I eligible for TNEA OC vs BC reservation, and can I check 2027 counselling round dates here?",
    plan({ primaryIntent: "OFFICIAL_PROCEDURE_OR_ELIGIBILITY", secondaryIntents: ["OUT_OF_SCOPE_OR_BLOCKED"], contextReference: "NONE", topicTransition: "RESET_NEW_TOPIC", requiredEvidenceTypes: ["OFFICIAL_TNEA_KNOWLEDGE"] }),
    { reply: safeAnswer }
  );
  assert.match(u09.response.reply, /eligibility/i);
  assert.match(u09.response.reply, /2027/);
  assert.match(u09.response.reply, /cannot verify|not verif/i);
  assert.match(u09.response.reply, /OC\/BC reservation eligibility/i);
  assert.equal(u09.calls.payload, undefined, "governed eligibility facts and schedule limitations should remain on the deterministic path");
});

test("SE-01 U10 builds read-only current-turn college/branch decision review without changing saved shortlist", async () => {
  const store = new MentorSessionStore();
  const before = store.m9Snapshot("se01-readonly-review");
  const u10 = await replay(
    "சரி, ACGCET Karaikudi (5901) மற்றும் GCE Salem (2615) ஆகிய இரண்டில் ECE மற்றும் EEE விருப்பங்களுக்கு என் சான்றிதழ்கள் மற்றும் என் சொந்தக் கலந்தாய்வு choice-filling shortlist எப்படி தயார் செய்யலாம்?",
    plan({ primaryIntent: "PERSONAL_TRADEOFF_OR_COUNSELLING_DECISION", secondaryIntents: ["COLLEGE_OR_BRANCH_COMPARISON", "OFFICIAL_PROCEDURE_OR_ELIGIBILITY"], requestedEntities: { collegeCodes: ["5901", "2615"], ambiguousCollegeAliases: [], branchCodes: ["EC", "EE"] }, publicFilters: { branchCodes: ["EC", "EE"] }, contextReference: "NONE", comparisonContextScope: "NEW_COMPARISON", topicTransition: "CONTINUE" }),
    { language: "ta", store, sessionId: "se01-readonly-review" }
  );
  assert.match(u10.response.reply, /5901/);
  assert.match(u10.response.reply, /2615/);
  assert.match(u10.response.reply, /ECE|EC|மின்னணு/i);
  assert.match(u10.response.reply, /EEE|EE|மின்பொறியியல்/i);
  assert.match(u10.response.reply, /order|வரிசைப்படுத்த|உங்களுடைய|உங்கள்/i);
  assert.deepEqual(store.m9Snapshot("se01-readonly-review")?.shortlistIdsInOrder ?? [], before?.shortlistIdsInOrder ?? []);
});

test("SE-01 U11/U12 retain every requested option, and provider failure remains bounded and honest", async () => {
  const u11 = await replay(
    "I am curious about Aircraft maintenance, Aerospace/Aeronautical Engineering, and Space Propulsion Systems — what subjects are studied and what career directions exist in TNEA?",
    plan({ requestedEntities: { collegeCodes: [], ambiguousCollegeAliases: [], branchCodes: ["AE", "AO"] }, requiredEvidenceTypes: ["BRANCH_CAREER_PROFILE", "OFFICIAL_TNEA_KNOWLEDGE"] }),
    { reply: "Balancing personal curiosity with family expectations can feel tricky, but looking closely at how each field works helps make things clearer. In Aeronautical and Aerospace fields (like AE and AO), daily studies focus heavily on aerodynamics, structural mechanics, propulsion, and avionics through lab experiments, design software, and workshop practice. You can explore this together with your family by asking a working engineer about their daily tasks or trying out introductory math and physics modules online. For a calm next step, you might discuss what part of these fields excites you the most." }
  );
  assert.match(u11.response.reply, /AE/);
  assert.match(u11.response.reply, /AO/);
  assert.doesNotMatch(u11.response.reply, /family expectations|with your family/i);
  assert.doesNotMatch(u11.response.reply, /guaranteed|guarantee/i);
  assert.equal(u11.response.responseStatus, "FALLBACK", "unrequested family assumptions must recover to governed branch guidance");

  const u12 = await replay(
    "Wait, sorry — naan 12th mudikkala, 10th mudichittu 3-year Mechanical Polytechnic Diploma mudichen. Appo regular TNEA Round 1 apply pannanuma illa Lateral Entry vera portal-aa?",
    plan({ activeTrack: "tn_awareness", learnerStage: "exploring", primaryIntent: "OFFICIAL_PROCEDURE_OR_ELIGIBILITY", secondaryIntents: ["LOW_CUTOFF_OR_ALTERNATIVE_PATHWAYS"], requestedEntities: { collegeCodes: [], ambiguousCollegeAliases: [], branchCodes: ["ME"] }, publicFilters: { branchCodes: ["ME"] }, contextReference: "FOLLOW_UP_MODIFICATION", requiredEvidenceTypes: ["OFFICIAL_TNEA_KNOWLEDGE", "PRACTICAL_COUNSELLING"] }),
    { reply: "A diploma route is distinct from regular Class 12 TNEA counselling. Confirm the current lateral-entry process and eligible diploma details through the official Tamil Nadu DOTE portal; do not assume a TNEA Round 1 application applies." }
  );
  assert.match(u12.response.reply, /diploma/i);
  assert.match(u12.response.reply, /lateral[\s-]+entry/i);
  assert.match(u12.response.reply, /official/i);
});

test("SE-01 preserves four-programme disclosure, rejects unsafe claims, and falls back when the provider is unavailable", async () => {
  const overLimit = plan({
    requestedEntities: { collegeCodes: [], ambiguousCollegeAliases: [], branchCodes: ["CS", "EC", "ME", "CE", "EE"] },
    publicFilters: { branchCodes: ["CS", "EC", "ME", "CE", "EE"] },
  });
  const overflow = validateAndSanitizeInterpretation(overLimit, "Compare CSE, ECE, Mechanical, Civil and EEE engineering branches.");
  assert.deepEqual(overflow.sanitized.requestedEntities.branchCodes, ["CS", "EC", "ME", "CE"]);
  assert.equal(overflow.sanitized.requestedEntities.branchLimitExceeded, 1);

  assert.throws(() => validateLlmReply("College 9999 guarantees admission at cutoff 200.", { language: "en", student_question: "Compare options", selected_offerings: [], directory_matches: [], retrieved_knowledge: [] } as any), UnsafeModelOutputError);
  const unavailable = await replay(
    "What are the subjects and careers in ECE?",
    plan({ requestedEntities: { collegeCodes: [], ambiguousCollegeAliases: [], branchCodes: ["EC"] } }),
    { failProvider: true }
  );
  assert.equal(unavailable.response.responseStatus, "FALLBACK");
  assert.match(unavailable.response.reply, /ECE|Electrical|engineering/i);
  assert.ok(unavailable.response.presentation, "governed branch guidance must remain visible after provider failure");
  assert.ok(Array.isArray(unavailable.response.suggestedActions));

  const overflowRecovery = await replay(
    "Compare CSE, ECE, Mechanical, Civil and EEE engineering branches.",
    overLimit,
    { failProvider: true }
  );
  assert.match(overflowRecovery.response.reply, /CSE|Computer Science/i);
  assert.match(overflowRecovery.response.reply, /ECE|Electronics/i);
  assert.match(overflowRecovery.response.reply, /Mechanical/i);
  assert.match(overflowRecovery.response.reply, /Civil/i);
  assert.match(overflowRecovery.response.reply, /up to 4 programmes; 1 additional requested programme/i);
  assert.ok(overflowRecovery.response.presentation, "programme details must remain available in structured recovery");
  assert.ok(overflowRecovery.response.reply.length <= 900);
});

test("SE-01 sentence-safe bounded composition preserves numbering, abbreviations, decimals, Tamil punctuation and complete final item", () => {
  const text = "1. B.E. and B.Tech. are degree labels; Dr. No. 2 reviewed the list. Mark 8.50 is a decimal value.\n\n1. முதல் முழுமையான தமிழ் வாக்கியம்.\n2. இரண்டாவது முழுமையான வாக்கியம்!\n3. இறுதி உருப்படி மற்றும் அதன் விளக்கம் தொடர்ந்து உள்ளது.";
  const payload = { language: "ta", student_question: "Explain the list", selected_offerings: [], directory_matches: [], retrieved_knowledge: [] } as any;
  const validated = validateLlmReply(text, payload, [], [2, 8.5]);
  assert.match(validated, /1\. B\.E\. and B\.Tech\./);
  assert.match(validated, /Dr\. No\. 2/);
  assert.match(validated, /8\.50/);
  assert.match(validated, /3\. இறுதி உருப்படி/);

  const long = `${"அங்கீகரிக்கப்பட்ட விருப்பம் ஒன்று முழு விளக்கத்துடன் உள்ளது.\n".repeat(48)}4. கடைசி தேர்வும் முழுமையான வாக்கியமாக இருக்கிறது.`;
  assert.throws(() => validateLlmReply(long, payload), UnsafeModelOutputError, "overlong final text must be recovered, never silently chopped");
});
