import assert from "node:assert/strict";
import test from "node:test";
import { explainWithMentorAsync, MentorSessionStore } from "../../src/mentor/index.ts";
import { buildSystemInstruction } from "../../src/mentor/gemini-staging-provider.ts";

const ENV = {
  MENTOR_QA_ENABLED: "1",
  MENTOR_QA_PROVIDER: "gemini",
  MENTOR_STAGING_AUTHORIZED: "1",
  GEMINI_API_KEY: "offline-p2-fixture",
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

function makeHarness({ plans, stage3Reply }) {
  const store = new MentorSessionStore();
  let turn = 0;
  let stage3Calls = 0;
  let lastStage3Payload = null;
  const options = {
    env: ENV,
    sessionStore: store,
    adaptiveInterpreter: {
      model: "offline-p2-stage1",
      async interpret() {
        return { rawJson: plans[Math.min(turn++, plans.length - 1)] };
      },
    },
    explanationProvider: {
      name: "offline-p2-stage3",
      async explain({ payload }) {
        stage3Calls++;
        lastStage3Payload = payload;
        const reply = typeof stage3Reply === "function" ? stage3Reply(payload) : stage3Reply;
        return { reply, model: "offline-p2-stage3", usage: { inputTokens: 0, outputTokens: 0 } };
      },
    },
  };
  return {
    ask: (question, language = "ta", sessionId = "p2-session") =>
      explainWithMentorAsync({ m9Mode: true, activePage: "shortlist", sessionId, question, language }, options),
    get stage3Calls() { return stage3Calls; },
    get lastStage3Payload() { return lastStage3Payload; },
  };
}

test("P2-1: Stage 3 receives governed career pathways for all requested programmes, prompt reinforces natural Tamil/English, and duplicate bullets are stripped", async () => {
  const bulletedReply =
    "இந்த மூன்று பிரிவுகளிலும் என்ன கற்போம் மற்றும் வேலைப் பாதைகள் என்ன என்பதை எளிமையாகப் பார்ப்போம்.\n\n" +
    "- Mechanical Engineering (ME): இயந்திரங்கள், வெப்பம், வடிவமைப்பு மற்றும் உற்பத்தி ஆய்வகப் பயிற்சிகளைக் கற்பீர்கள்; வாகனத் துறை, உற்பத்தி, வடிவமைப்பு மற்றும் மேற்படிப்பு வழிகள் உள்ளன.\n" +
    "• Information Technology (IT): மென்பொருள் உருவாக்கம், தரவுத்தளம் மற்றும் வலையமைப்புப் பாடங்களைக் கற்பீர்கள்; மென்பொருள் பொறியியல், அமைப்பு ஆதரவு மற்றும் மேற்படிப்பு வாய்ப்புகள் உள்ளன.\n" +
    "• Artificial Intelligence & Data Science (AD): தரவுப் பகுப்பாய்வு, இயந்திரக் கற்றல் மற்றும் நிரலாக்கத்தைக் கற்பீர்கள்; தரவுப் பகுப்பாய்வு, மென்பொருள் மற்றும் ஆராய்ச்சிப் பாதைகள் உள்ளன.\n\n" +
    "இவை பொதுவான கல்வி வழிகாட்டல்; கல்லூரி சார்ந்த ஆய்வக விவரங்களை அதிகாரப்பூர்வத் தளத்தில் சரிபார்க்கவும்.";

  const harness = makeHarness({
    plans: [makePlan({
      activeTrack: "tnea",
      learnerStage: "exploring",
      primaryIntent: "OPEN_ENDED_CAREER_OR_BRANCH_EXPLORATION",
      requestedEntities: { collegeCodes: [], ambiguousCollegeAliases: [], branchCodes: ["ME", "IT", "AD"] },
      requiredEvidenceTypes: ["BRANCH_CAREER_PROFILE"],
    })],
    stage3Reply: bulletedReply,
  });

  const res = await harness.ask(
    "இதில் Mechanical, Information Technology, Artificial Intelligence & Data Science பிரிவுகளில் என்ன கற்போம், வேலை வாய்ப்புகள் என்ன?",
    "ta",
    "p2-career-ta",
  );
  assert.equal(res.responseStatus, "AI_ASSISTED");
  assert.equal(harness.stage3Calls, 1);

  const overviews = harness.lastStage3Payload?.branch_overviews ?? [];
  const overviewCodes = overviews.map((b) => b.code);
  assert.ok(overviewCodes.includes("ME"), "ME overview must reach Stage 3");
  assert.ok(overviewCodes.includes("IT"), "IT overview must reach Stage 3");
  assert.ok(overviewCodes.includes("AD"), "AD overview must reach Stage 3");
  for (const ov of overviews) {
    assert.ok(ov.overview.length >= 80, `${ov.code} overview must carry full approved educational profile to Stage 3`);
  }

  // Presentation points must split cleanly and NEVER retain leading "- " or "• " bullet glyphs
  assert.equal(res.presentation?.kind, "guided_explanation");
  const pts = res.presentation?.kind === "guided_explanation" ? res.presentation.points : [];
  assert.ok(pts.length >= 3, "Each programme bullet should be a separate clean point");
  for (const pt of pts) {
    assert.doesNotMatch(pt, /^\s*(?:[•▪▫‣◦●○]|[-*–—])\s+/, `Point must not start with a duplicate bullet glyph: ${pt}`);
  }

  // System prompt must instruct natural Tamil, no foreign-language words, no personal assumptions, and complete requested career coverage
  const taPrompt = buildSystemInstruction("ta", harness.lastStage3Payload);
  assert.match(taPrompt, /unrelated foreign-language words/i);
  assert.match(taPrompt, /EVERY requested programme/i);
  assert.match(taPrompt, /Do not infer or assert personal family pressure/i);
  assert.match(taPrompt, /without inventing salaries, placement percentages, or job guarantees/i);
});

test("P2-2: multi-programme college comparisons (A_V06, B06, B11) render structured comparison_factors instead of 6.8k-16.4k raw text walls and preserve historical follow-ups", async () => {
  const b06Plan = makePlan({
    activeTrack: "tnea",
    learnerStage: "deciding",
    primaryIntent: "COLLEGE_OR_BRANCH_COMPARISON",
    requestedEntities: { collegeCodes: ["2702", "1419"], ambiguousCollegeAliases: [], branchCodes: ["EE", "IT"] },
    requiredEvidenceTypes: ["INSTITUTIONAL_PROFILE", "GOVERNED_HISTORICAL_DATA", "BRANCH_CAREER_PROFILE"],
  });
  const followUpHistPlan = makePlan({
    activeTrack: "tnea",
    learnerStage: "deciding",
    primaryIntent: "HISTORICAL_ADMISSION_QUERY",
    requestedEntities: { collegeCodes: ["2702", "1419"], ambiguousCollegeAliases: [], branchCodes: ["IT"] },
    publicFilters: { year: 2025, round: "R1", quota: "GENERAL_ACADEMIC" },
    contextReference: "FOLLOW_UP_MODIFICATION",
    requiredEvidenceTypes: ["GOVERNED_HISTORICAL_DATA"],
  });

  const harness = makeHarness({
    plans: [b06Plan, followUpHistPlan],
    stage3Reply: "unused deterministic comparison",
  });

  const cmpRes = await harness.ask(
    "Compare Bannari Amman Institute of Technology Erode (2702) vs Sri Sai Ram Engineering College Chennai (1419) for EEE and IT — highlight verified strengths and clearly state what is unverified.",
    "en",
    "p2-mobile-wall",
  );
  assert.equal(cmpRes.responseStatus, "DETERMINISTIC");
  assert.ok(cmpRes.reply.length < 3600, `Expected concise comparison reply (<3600 chars), got ${cmpRes.reply.length}`);
  assert.equal(cmpRes.presentation?.kind, "comparison_factors", "Multi-programme comparison must emit structured comparison_factors");
  assert.match(cmpRes.reply, /2702/);
  assert.match(cmpRes.reply, /1419/);
  assert.match(cmpRes.reply, /EE/);
  assert.match(cmpRes.reply, /IT/);
  assert.match(cmpRes.reply, /historical allotment observations|verified records/i);

  // Follow-up asking for a specific year/round/community historical slice must still return full governed records
  const histRes = await harness.ask(
    "Show 2025 Round 1 BC historical allotment observations for IT in both colleges.",
    "en",
    "p2-mobile-wall",
  );
  assert.match(histRes.reply, /2025/);
  assert.match(histRes.reply, /2702|1419/);
  assert.ok(histRes.presentation?.kind === "historical_table" || histRes.presentation?.kind === "comparison_factors");
});

test("P2-3: TNEA certificate follow-up stays on TNEA without Track-B portal leakage while explicit non-engineering switches remain on Track B", async () => {
  // Turn 1: TNEA 7.5% / college query establishes TNEA session
  // Turn 2 (C08 pattern): Stage 1 erroneously drifts activeTrack to "tn_awareness" on a Tamil certificate question
  const t1Plan = makePlan({
    activeTrack: "tnea",
    learnerStage: "deciding",
    primaryIntent: "SCHOLARSHIP_OR_AFFORDABILITY",
    requestedEntities: { collegeCodes: ["2615"], ambiguousCollegeAliases: [], branchCodes: [] },
    publicFilters: { quota: "GOVT_SCHOOL_7_5" },
    requiredEvidenceTypes: ["OFFICIAL_TNEA_KNOWLEDGE"],
  });
  const c08DriftedPlan = makePlan({
    activeTrack: "tn_awareness",
    learnerStage: "deciding",
    primaryIntent: "OFFICIAL_PROCEDURE_OR_ELIGIBILITY",
    requestedEntities: { collegeCodes: [], ambiguousCollegeAliases: [], branchCodes: [] },
    contextReference: "FOLLOW_UP_MODIFICATION",
    requiredEvidenceTypes: ["OFFICIAL_TNEA_KNOWLEDGE"],
  });

  const c08Harness = makeHarness({
    plans: [t1Plan, c08DriftedPlan],
    stage3Reply:
      "TNEA கலந்தாய்விற்குப் 10th/12th மதிப்பெண் பட்டியல், மாற்றுச் சான்றிதழ், சாதிச் சான்றிதழ், 6–12 அரசுப் பள்ளி படிப்புச் சான்று மற்றும் முதல் பட்டதாரி சான்று (பொருந்தினால்) ஆகியவற்றைத் தயார் செய்து tneaonline.org-ல் சரிபார்க்கவும்.",
  });

  await c08Harness.ask("2615 கல்லூரிக்கு 7.5% அரசுப் பள்ளி சலுகை பற்றி சொல்லுங்கள்.", "ta", "p2-c08-session");
  const c08Res = await c08Harness.ask(
    "சரி, முதலில் என்னென்ன சான்றிதழ்களைத் தயார் செய்யணும், எங்கே போய் அதிகாரப்பூர்வமா சரிபார்க்கணும்?",
    "ta",
    "p2-c08-session",
  );
  assert.notEqual(c08Res.presentation?.kind, "awareness_cards", "TNEA certificate follow-up must not render Track-B awareness_cards");
  if (c08Res.presentation) {
    assert.equal(c08Res.presentation.track, "tnea");
  }
  assert.doesNotMatch(JSON.stringify(c08Res.presentation ?? {}), /\b(?:TNGASA|TNDALU|TNMedical|Polytechnic|ITI)\b/i);

  // Legitimate explicit Bio-without-Maths non-engineering switch must still route to Track B safely
  const trackBHarness = makeHarness({
    plans: [makePlan({
      activeTrack: "tn_awareness",
      learnerStage: "exploring",
      primaryIntent: "LOW_CUTOFF_OR_ALTERNATIVE_PATHWAYS",
      requiredEvidenceTypes: ["OFFICIAL_TNEA_KNOWLEDGE"],
    })],
    stage3Reply: "unused reviewed Track-B orientation",
  });
  const trackBRes = await trackBHarness.ask(
    "நான் Biology படிச்சிருக்கேன், Maths இல்லை. Agriculture, Allied Health மற்றும் Law பற்றி அதிகாரப்பூர்வத் தளங்கள் சொல்லுங்கள்.",
    "ta",
    "p2-trackb-session",
  );
  assert.equal(trackBRes.presentation?.track, "tn_awareness");
  assert.doesNotMatch(JSON.stringify(trackBRes.actions ?? []), /OPEN_SHORTLIST|POST_COMPARISON/);
});

test("P2-4: enriched standalone branches carry career pathways to Stage 3, missing evidence stays explicit, and UI renders bullet-clean guided points + collapsible comparison narrative", async () => {
  const harness = makeHarness({
    plans: [makePlan({
      activeTrack: "tnea",
      learnerStage: "exploring",
      primaryIntent: "OPEN_ENDED_CAREER_OR_BRANCH_EXPLORATION",
      requestedEntities: { collegeCodes: [], ambiguousCollegeAliases: [], branchCodes: ["PR", "AE"] },
      requiredEvidenceTypes: ["BRANCH_CAREER_PROFILE"],
    })],
    stage3Reply:
      "Production Engineering (PR) focuses on factory manufacturing, CNC labs, and operations roles.\n\n" +
      "- Aeronautical Engineering (AE) focuses on aircraft structures, aerodynamics labs, and aerospace design roles.\n\n" +
      "College-specific lab facilities and fees are unverified here — check each college's official website.",
  });

  const res = await harness.ask(
    "Compare Production Engineering and Aeronautical Engineering on subjects, labs, and career directions.",
    "en",
    "p2-enriched-careers",
  );
  assert.equal(res.responseStatus, "AI_ASSISTED");
  const overviews = harness.lastStage3Payload?.branch_overviews ?? [];
  assert.ok(overviews.some((b) => b.code === "PR" && /Production Engineer|Quality\/Process/i.test(b.overview)));
  assert.ok(overviews.some((b) => b.code === "AE" && /career|Higher study|Aerospace|Aeronautical|Engineer/i.test(b.overview)));
  assert.match(res.reply, /unverified here/i);
  const pts = res.presentation?.kind === "guided_explanation" ? res.presentation.points : [];
  assert.ok(pts.length >= 2);
  for (const pt of pts) {
    assert.doesNotMatch(pt, /^\s*(?:[•▪▫‣◦●○]|[-*–—])\s+/);
  }
});
