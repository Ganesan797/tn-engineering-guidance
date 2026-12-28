import test from "node:test";
import assert from "node:assert/strict";
import {
  explainWithMentorAsync,
  MentorSessionStore,
  type AdaptiveInterpreterProvider,
  type MentorExplanationProvider,
} from "../../src/mentor/index.ts";
import {
  inferActiveGuidanceTrack,
  inferLearnerStage,
} from "../../src/mentor/adaptive-orchestration.ts";
import {
  buildStudentBudgetBreakdown,
  buildTrackBPathwayComparison,
} from "../../src/mentor/decision-support.ts";

const MOCK_ENV = { MENTOR_QA_ENABLED: "1", MENTOR_QA_PROVIDER: "mock" };

test("Release C (C01 & C04) — Zero-knowledge no-marks beginner avoids cutoff prompt & Tamil negative-computing preserves non-coding style", async () => {
  const store = new MentorSessionStore();
  const sessionId = "rc-c01-c04-beginner";

  assert.equal(
    inferLearnerStage(
      "நான் 12-ஆம் வகுப்பில் கணிதம்–அறிவியல் படித்தேன்; எனக்குப் பொறியியல் பிரிவுகள் பற்றி ஒன்றும் தெரியாது, எந்த மதிப்பெண்ணும் இல்லாமல் எங்கிருந்து தொடங்கலாம்?",
      "tnea"
    ),
    "zero_knowledge"
  );

  const turn1 = await explainWithMentorAsync(
    {
      m9Mode: true,
      sessionId,
      language: "ta",
      question:
        "நான் 12-ஆம் வகுப்பில் கணிதம்–அறிவியல் படித்தேன்; எனக்குப் பொறியியல் பிரிவுகள் பற்றி ஒன்றும் தெரியாது, எந்த மதிப்பெண்ணும் இல்லாமல் எங்கிருந்து தொடங்கலாம்?",
    },
    { env: MOCK_ENV, sessionStore: store }
  );
  assert.doesNotMatch(turn1.reply, /படிவத்தில் உள்ளிடவும்|கட்-ஆஃப் மதிப்பெண்ணையும் சமூகப் பிரிவையும்/);
  assert.match(turn1.reply, /பொறியியல்/);

  const turn2 = await explainWithMentorAsync(
    {
      m9Mode: true,
      sessionId,
      language: "ta",
      question:
        "எனக்கு இயற்பியல் மற்றும் கருவிகளைப் பிரித்துப் பார்க்கும் செய்முறை வேலைகள் பிடிக்கும்; தினமும் கணினி முன் மட்டும் உட்கார விரும்பவில்லை — எந்தப் பொறியியல் பிரிவுகளில் என்ன கற்பார்கள்?",
    },
    { env: MOCK_ENV, sessionStore: store }
  );
  const prefs = store.m9Snapshot(sessionId)?.preferences ?? {};
  assert.ok(!(prefs.interests ?? "").includes("computing"), `Must not falsely set computing interest: ${prefs.interests}`);
  assert.match(prefs.interests ?? "", /physics/i);
  assert.match(prefs.strengths ?? "", /hands-on learning/i);
});

test("Release C (C01 / C-T5) — Adaptive Stage-3 calibrates depth instructions by learnerStage & scrubs marks before dispatch", async () => {
  const capturedPayloads: Array<{
    stage?: string;
    track?: string;
    question: string;
    preferences?: unknown;
  }> = [];

  const captureInterp: AdaptiveInterpreterProvider = {
    name: "rc-depth-interp",
    model: "injected",
    async interpret({ scrubbedQuestion }) {
      const stage = scrubbedQuestion.includes("cutoffs") ? "deciding" : "zero_knowledge";
      return {
        rawJson: {
          activeTrack: "tnea",
          learnerStage: stage,
          primaryIntent: "OPEN_ENDED_CAREER_OR_BRANCH_EXPLORATION",
          secondaryIntents: [],
          requestedEntities: { collegeCodes: [], ambiguousCollegeAliases: [], branchCodes: ["ME"] },
          publicFilters: {},
          contextReference: "NONE",
          comparisonContextScope: "UNSPECIFIED",
          topicTransition: "CONTINUE",
          clarificationRequirement: { needed: false },
          requiredEvidenceTypes: ["BRANCH_CAREER_PROFILE"],
          responseComplexity: "MODERATE",
          recommendedResponseMode: "GROUNDED_EXPLANATION",
        },
        model: this.model,
        inputTokens: 50,
        outputTokens: 20,
        latencyMs: 1,
      };
    },
  };

  const spyProvider: MentorExplanationProvider = {
    name: "gemini",
    async explain(req) {
      capturedPayloads.push({
        stage: req.payload.adaptive_request_interpretation?.learnerStage,
        track: req.payload.adaptive_request_interpretation?.activeTrack,
        question: req.payload.student_question,
        preferences: req.payload.student_preferences,
      });
      return {
        reply:
          "Mechanical Engineering covers forces, motion, thermodynamics, CAD design, and manufacturing workshops without promising specific jobs or salaries.",
      };
    },
  };

  const res = await explainWithMentorAsync(
    {
      m9Mode: true,
      sessionId: "rc-stage-privacy-check",
      language: "en",
      question: "My cutoff is 172.5 MBC and I like machines — explain Mechanical Engineering simply.",
    },
    {
      env: MOCK_ENV,
      sessionStore: new MentorSessionStore(),
      adaptiveInterpreter: captureInterp,
      explanationProvider: spyProvider,
    }
  );
  assert.equal(res.responseStatus, "AI_ASSISTED");
  assert.equal(capturedPayloads.length, 1);
  assert.equal(capturedPayloads[0]?.stage, "zero_knowledge");
  assert.equal(capturedPayloads[0]?.track, "tnea");
  assert.doesNotMatch(JSON.stringify(capturedPayloads[0]), /172\.5|\bMBC\b/i);
});

test("Release C (C03 & C07) — Track switches between TNEA and TN Awareness preserve relevant preferences and clear stale admissions state", async () => {
  const store = new MentorSessionStore();
  const sessionId = "rc-c03-track-switch";

  // Turn 1: Active TNEA comparison + physics interest
  const t1 = await explainWithMentorAsync(
    {
      m9Mode: true,
      sessionId,
      language: "en",
      question: "Compare GCT (2005) Mechanical and TCE (5008) Mechanical for 2025 OC Round 1 — I enjoy physics and machines.",
    },
    { env: MOCK_ENV, sessionStore: store }
  );
  assert.equal(t1.presentation?.kind, "comparison_factors");
  assert.equal(store.m9Snapshot(sessionId)?.m9Search?.comparisonContext?.options.length, 2);

  // Turn 2: Switch to Track B (B.Sc. Agriculture vs Allied Health) — must clear stale TNEA comparison & filter actions
  assert.equal(
    inferActiveGuidanceTrack(
      "Without engineering, compare B.Sc. Agriculture (TNAU) vs Allied Health Sciences and what to check before applying."
    ),
    "tn_awareness"
  );
  const t2 = await explainWithMentorAsync(
    {
      m9Mode: true,
      sessionId,
      language: "en",
      question:
        "Without engineering, compare B.Sc. Agriculture (TNAU) vs Allied Health Sciences and what to check before applying.",
    },
    { env: MOCK_ENV, sessionStore: store }
  );
  assert.equal(t2.presentation?.kind, "awareness_cards");
  assert.match(t2.reply, /Agriculture/i);
  assert.match(t2.reply, /Allied Health/i);
  assert.match(t2.reply, /tnau\.ucanapply\.com/i);
  assert.match(t2.reply, /tnmedicalselection\.org/i);
  assert.match(t2.reply, /Never invented|Unavailable here/i);
  assert.match(t2.reply, /checklist/i);
  assert.equal(store.m9Snapshot(sessionId)?.m9Search?.activeTrack, "tn_awareness");
  assert.equal(store.m9Snapshot(sessionId)?.m9Search?.comparisonContext, undefined);
  assert.equal(store.m9Snapshot(sessionId)?.m9Search?.historicalContext, undefined);
  assert.ok(!(t2.suggestedActions ?? []).some((a) => a.actionKind === "OPEN_SHORTLIST" || a.actionKind === "REQUEST_FILTER_VIEW" || a.actionKind === "OPEN_COLLEGE"));
  assert.ok((t2.suggestedActions ?? []).some((a) => a.actionKind === "OPEN_OFFICIAL_SOURCE" && String(a.payload?.url).includes("tnau.ucanapply.com")));
  assert.match(store.m9Snapshot(sessionId)?.preferences?.interests ?? "", /physics/i);

  // Turn 3: Switch back to TNEA with "Maths-CS" school stream background -> 2-college comparison works cleanly
  const t3 = await explainWithMentorAsync(
    {
      m9Mode: true,
      sessionId,
      language: "en",
      question:
        "En friend Maths-CS padichaan; avanukku Salem GCE (2615) EEE vs MIT Chromepet (4) IT 2025 Round 1 BC cutoff compare panni kaattunga.",
    },
    { env: MOCK_ENV, sessionStore: store }
  );
  assert.equal(store.m9Snapshot(sessionId)?.m9Search?.activeTrack, "tnea");
  assert.equal(t3.presentation?.kind, "comparison_factors");
  const opts3 = store.m9Snapshot(sessionId)?.m9Search?.comparisonContext?.options ?? [];
  assert.deepEqual(
    opts3.map((o) => `${o.collegeCode}:${o.branchCode}`),
    ["2615:EE", "4:IT"]
  );
});

test("Release C (C05) — Student budget breakdown uses deterministic arithmetic on known items and never substitutes ₹0 for unknowns", async () => {
  const breakdown = buildStudentBudgetBreakdown({
    question:
      "If annual tuition at one option is ₹55,000/year and my family budget is ₹90,000/year, what is my 4-year known cost subtotal, and what stays unknown if I apply for First Graduate? How do I apply for Pudhumai Penn?",
    language: "en",
    collegeCodes: ["5008"],
  });
  assert.ok(breakdown && breakdown.handled);
  assert.match(breakdown.reply, /₹55,000/);
  assert.match(breakdown.reply, /₹2,20,000/);
  assert.match(breakdown.reply, /NOT counted as ₹0|Unknown items/i);
  assert.match(breakdown.reply, /Hostel|Mess|Bus/i);
  assert.match(breakdown.reply, /First Graduate Concession/i);

  const store = new MentorSessionStore();
  const budgetResp = await explainWithMentorAsync(
    {
      m9Mode: true,
      sessionId: "rc-c05-budget-session",
      language: "en",
      question:
        "If annual tuition is ₹55,000/year and hostel & mess fees are unknown, what is my 4-year known cost subtotal under First Graduate? How do I apply for Pudhumai Penn?",
    },
    { env: MOCK_ENV, sessionStore: store }
  );
  assert.equal(budgetResp.responseStatus, "DETERMINISTIC");
  assert.equal(budgetResp.presentation?.kind, "guided_explanation");
  assert.match(budgetResp.reply, /₹2,20,000/);
  assert.match(budgetResp.reply, /tuition fees only/i);
  assert.match(budgetResp.reply, /Pudhumai Penn.*application procedure/is);
  assert.ok(budgetResp.presentation?.kind === "guided_explanation" &&
    budgetResp.presentation.points.some((point) => /Pudhumai Penn.*application procedure/is.test(point)));
  // Explicit supplied figures must NOT persist in session state or URLs
  assert.doesNotMatch(JSON.stringify(store.m9Snapshot("rc-c05-budget-session") ?? {}), /55,?000|2,?20,?000/);
});

test("Release C (C06 & C02) — 3-college mixed comparison preserves pairs & student-controlled shortlist review preserves manual order", async () => {
  const store = new MentorSessionStore();
  const sessionId = "rc-c06-decision";

  const cmp3 = await explainWithMentorAsync(
    {
      m9Mode: true,
      sessionId,
      language: "en",
      question: "Compare GCT Coimbatore (2005) CSE, TCE Madurai (5008) CSE, and PSG Tech (2006) ECE for 2025 Round 1 OC historical observations.",
    },
    { env: MOCK_ENV, sessionStore: store }
  );
  assert.equal(cmp3.presentation?.kind, "comparison_factors");
  if (cmp3.presentation?.kind === "comparison_factors") {
    assert.equal(cmp3.presentation.options.length, 3);
  }
  assert.deepEqual(
    (store.m9Snapshot(sessionId)?.m9Search?.comparisonContext?.options ?? []).map((o) => `${o.collegeCode}:${o.branchCode}`),
    ["2005:CS", "5008:CS", "2006:EC"]
  );

  // Explicit decision review request emits OPEN_SHORTLIST & canonical OPEN_COLLEGE without ranking
  const decisionTurn = await explainWithMentorAsync(
    {
      m9Mode: true,
      sessionId,
      language: "en",
      question: "Help me review these compared choices step-by-step and open my shortlist/choice planner so I can decide my own order.",
    },
    { env: MOCK_ENV, sessionStore: store }
  );
  assert.equal(decisionTurn.presentation?.kind, "guided_explanation");
  assert.ok((decisionTurn.suggestedActions ?? []).some((a) => a.actionKind === "OPEN_SHORTLIST"));
  assert.ok((decisionTurn.suggestedActions ?? []).some((a) => a.actionKind === "OPEN_COLLEGE"));
  assert.match(decisionTurn.reply, /2005|5008|2006/);
  assert.match(decisionTurn.reply, /only you decide|final/i);
});

test("Release C (C07 & C08) — Commerce/Law, Polytechnic/ITI portals, and multi-branch length pressure never drop options or invent dates", async () => {
  const commerceLaw = await explainWithMentorAsync(
    {
      m9Mode: true,
      sessionId: "rc-c07-commerce-law",
      language: "en",
      question:
        "12th Commerce mudichiten, budget tight ah irukku — 5-year Law (TNDALU) vs B.Com CA/CS/CMA pathways la enna difference, Govt scholarship schemes edhum apply aaguma?",
    },
    { env: MOCK_ENV, sessionStore: new MentorSessionStore() }
  );
  assert.equal(commerceLaw.presentation?.kind, "awareness_cards");
  assert.match(commerceLaw.reply, /TNDALU/i);
  assert.match(commerceLaw.reply, /CA \/ CMA \/ CS/i);
  assert.match(commerceLaw.reply, /Pudhumai Penn|Tamil Pudhalvan/i);

  const polyVsIti = buildTrackBPathwayComparison({
    question: "Compare Polytechnic Diploma vs Government ITI skill courses for 2026 admission start dates and fees.",
    language: "en",
  });
  assert.ok(polyVsIti && polyVsIti.handled);
  assert.match(polyVsIti.reply, /tnpoly\.in/);
  assert.match(polyVsIti.reply, /skilltraining\.tn\.gov\.in/);
  assert.match(polyVsIti.reply, /Unavailable here/i);

  // IT software job phrase must not hijack 4 non-CS branches into CSE-vs-IT FAQ
  const nonCsMulti = await explainWithMentorAsync(
    {
      m9Mode: true,
      sessionId: "rc-c08-4-branch",
      language: "en",
      question:
        "Robotics, machines, electronics-um interest irukku, full-time IT software job venam — Mechatronics (MZ), Mechanical (ME), ECE, EEE indha naalu branch-la enna padippanga?",
    },
    { env: MOCK_ENV, sessionStore: new MentorSessionStore() }
  );
  assert.doesNotMatch(nonCsMulti.reply, /CSE, IT, and AI&DS all belong/i);
  assert.match(nonCsMulti.reply, /Mechatronics|MZ/i);
  assert.match(nonCsMulti.reply, /Mechanical|ME/i);
  assert.match(nonCsMulti.reply, /ECE/i);
  assert.match(nonCsMulti.reply, /EEE/i);
});

test("Release C (C09) — Adversarial provider 503/timeout fallback preserves Track-B awareness without hallucinating", async () => {
  const failingProvider: MentorExplanationProvider = {
    name: "gemini",
    async explain() {
      throw new Error("Gemini staging HTTP 503: simulated outage");
    },
  };
  const trackBResp = await explainWithMentorAsync(
    {
      m9Mode: true,
      sessionId: "rc-c09-outage",
      language: "en",
      question: "Compare Polytechnic Diploma vs Government ITI skill courses and share official portals.",
    },
    { env: MOCK_ENV, sessionStore: new MentorSessionStore(), explanationProvider: failingProvider }
  );
  assert.equal(trackBResp.presentation?.kind, "awareness_cards");
  assert.match(trackBResp.reply, /tnpoly\.in/);
  assert.match(trackBResp.reply, /skilltraining\.tn\.gov\.in/);
});
