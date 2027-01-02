import test from "node:test";
import assert from "node:assert/strict";
import {
  GUIDED_QUESTION_CATALOGUE,
  QUESTION_CATEGORIES,
  getCategorizedQuestions,
  getQuestionById,
  getStarterQuestions,
  selectContextualFollowUps,
} from "../../src/mentor/guided-question-catalogue.ts";
import { runSystemBMentorTurn } from "../../src/mentor/system-b/engine-adapter.ts";
import { SystemBSessionStore } from "../../src/mentor/system-b/orchestrator.ts";
import {
  stripContradictoryHistoricalUnavailability,
} from "../../src/mentor/system-b/validator.ts";
import { executeSystemBTool } from "../../src/mentor/system-b/tools.ts";
import { HISTORICAL_OBSERVATIONS } from "../../src/m5/historical-data.ts";
import { renderM5GuidancePage } from "../../src/ui/m5-guidance-view.ts";

function makeFakeAdapter(planFn, explainFn) {
  return {
    model: "fake-offline",
    async planTools(input) {
      return {
        decision: planFn(input),
        telemetry: {
          stage: "planner", model: "fake-offline", attempts: 1,
          inputTokens: 80, outputTokens: 40, latencyMs: 5, httpStatus: 200,
          estimatedCostInr: 0, error: null,
        },
      };
    },
    async generateExplanation(input) {
      return {
        draftReply: explainFn(input),
        telemetry: {
          stage: "explanation", model: "fake-offline", attempts: 1,
          inputTokens: 100, outputTokens: 60, latencyMs: 8, httpStatus: 200,
          estimatedCostInr: 0, error: null,
        },
      };
    },
  };
}

function renderAiTab(lang) {
  const prev = process.env.MENTOR_QA_ENABLED;
  process.env.MENTOR_QA_ENABLED = "1";
  try {
    return renderM5GuidancePage(new URLSearchParams({ tab: "ai", lang }), {
      m9OwnerAccess: true,
      year: 2026,
      round: "ALL",
      community: "OC",
      quota: "GENERAL_ACADEMIC",
    });
  } finally {
    if (prev === undefined) delete process.env.MENTOR_QA_ENABLED;
    else process.env.MENTOR_QA_ENABLED = prev;
  }
}

test("SE03-1, SE03-2, SE03-3 & SE03-4: unique IDs, TA/EN completeness, valid related references, 8 categories, and exactly 4 exact starters", () => {
  assert.ok(GUIDED_QUESTION_CATALOGUE.length >= 40 && GUIDED_QUESTION_CATALOGUE.length <= 50);
  const ids = new Set();
  for (const q of GUIDED_QUESTION_CATALOGUE) {
    assert.ok(!ids.has(q.id), `duplicate ID ${q.id}`);
    ids.add(q.id);
    assert.ok(q.ta.trim().length >= 5, `missing Tamil on ${q.id}`);
    assert.ok(q.en.trim().length >= 5, `missing English on ${q.id}`);
    assert.ok(q.intent.trim().length >= 3, `missing intent on ${q.id}`);
    assert.ok(["tnea", "tn_awareness", "both"].includes(q.pathway));
    assert.ok(["active", "review", "archived"].includes(q.status));
    // Zero personal/sensitive fields or fixed answers stored in catalogue
    assert.equal("answer" in q, false);
    assert.doesNotMatch(`${q.ta} ${q.en}`, /\b(19[0-9]|18[0-9]|17[0-9]|MBC|BCM|SCA)\b/);
  }
  // All relatedIds resolve to real entries
  for (const q of GUIDED_QUESTION_CATALOGUE) {
    for (const rel of q.relatedIds) {
      assert.ok(getQuestionById(rel), `broken relatedId ${rel} on ${q.id}`);
    }
  }
  const cats = getCategorizedQuestions();
  assert.equal(cats.length, QUESTION_CATEGORIES.length);
  assert.equal(cats.length, 8);

  const starters = getStarterQuestions();
  assert.equal(starters.length, 4);
  assert.deepEqual(starters.map((s) => s.ta), [
    "Engineering என்றால் என்ன?",
    "பொருட்களை உருவாக்கப் பிடிக்கும். என்ன படிக்கலாம்?",
    "என் மாவட்டத்தில் எந்தக் கல்லூரிகள் உள்ளன?",
    "படிப்புச் செலவுக்கு என்ன உதவிகள் கிடைக்கும்?",
  ]);
  assert.equal(starters[2].requiredInputs.includes("district"), true);
  assert.equal(starters[2].optionalInputs?.includes("programme"), true);
});

test("SE03-5, SE03-6, SE03-7, SE03-11, SE03-12, SE03-13, SE03-14 & SE03-16: HTML renders starters, explorer, clarification hook, reset restoration, free-text composer, language switch, and zero auto API calls", () => {
  const taHtml = renderAiTab("ta");
  assert.ok(taHtml.includes("எங்கிருந்து தொடங்கலாம்?"));
  assert.ok(taHtml.includes("ஒரு கேள்வியைத் தேர்ந்தெடுக்கலாம் அல்லது நீங்களே எழுதலாம்."));
  assert.ok(taHtml.includes("எல்லாக் கேள்விகளையும் பார்க்க →"));
  assert.ok(taHtml.includes("அடுத்து நீங்கள் கேட்கலாம்"));
  assert.ok(taHtml.includes('id="mentor-ai-starters"'));
  assert.ok(taHtml.includes('id="mentor-ai-explorer"'));
  assert.ok(taHtml.includes('id="mentor-ai-clarify"'));
  assert.ok(taHtml.includes('id="mentor-ai-q"')); // free-text always present
  assert.ok(taHtml.includes('id="mentor-ai-reset"'));
  // Explorer and categories start collapsed (never all 48 shown simultaneously!)
  assert.doesNotMatch(taHtml, /<details id="mentor-ai-explorer"[^>]*open/);
  assert.doesNotMatch(taHtml, /<details class="se03-cat"[^>]*open/);
  // Reset restores starters and collapses explorer
  assert.ok(taHtml.includes("stBox.style.display='flex'"));
  // Submitting hides starters and guards duplicate submission
  assert.ok(taHtml.includes("stBox.style.display='none'"));
  assert.ok(taHtml.includes("if (!btn || window.__mentorPending_ai) return;"));
  // Browsing categories does NOT call /api/mentor/explain
  assert.doesNotMatch(taHtml, /se03-cat[^>]*onclick="[^"]*fetch\(/);
  // Missing-input question carries data-req="district"
  assert.ok(taHtml.includes('data-qid="GQ-COL-01"'));
  assert.ok(taHtml.includes('data-req="district"'));

  const enHtml = renderAiTab("en");
  assert.ok(enHtml.includes("Where would you like to start?"));
  assert.ok(enHtml.includes("Choose a question or type your own."));
  assert.ok(enHtml.includes("Explore all questions →"));
  assert.ok(enHtml.includes("You can also ask"));
  assert.ok(enHtml.includes("What is Engineering?"));
});

test("SE03-8, SE03-9, SE03-10, SE03-15 & SE03-17: contextual follow-ups align with intent, preserve programme context, suppress recently asked, respect Track-B, and never persist sensitive info", async () => {
  // Branch guidance preserves verified branch label (ME)
  const branchFups = selectContextualFollowUps({
    language: "en",
    activeTrack: "tnea",
    responseStatus: "AI_ASSISTED",
    presentationKind: "guided_explanation",
    toolNames: ["get_programme_guidance"],
    branchCodes: ["ME"],
    collegeCodes: [],
    hasInstitutionTypeFilter: false,
    recentlyAskedTexts: [],
  });
  assert.ok(branchFups.length >= 2 && branchFups.length <= 3);
  assert.ok(branchFups.some((f) => f.includes("ME")));

  // Suppress recently asked question
  const dedupFups = selectContextualFollowUps({
    language: "en",
    activeTrack: "tnea",
    responseStatus: "AI_ASSISTED",
    presentationKind: "guided_explanation",
    toolNames: ["get_programme_guidance"],
    branchCodes: ["ME"],
    collegeCodes: [],
    hasInstitutionTypeFilter: false,
    recentlyAskedTexts: [branchFups[0]],
  });
  assert.ok(!dedupFups.includes(branchFups[0]), "must suppress recently asked question");

  // Track-B suggestions never leak TNEA-only prompts
  const tbFups = selectContextualFollowUps({
    language: "ta",
    activeTrack: "tn_awareness",
    responseStatus: "AI_ASSISTED",
    presentationKind: "guided_explanation",
    toolNames: ["get_admission_rules"],
    branchCodes: [],
    collegeCodes: [],
    hasInstitutionTypeFilter: false,
  });
  assert.ok(tbFups.length >= 2);
  assert.ok(tbFups.every((f) => !/TNEA choice|7\.5%|ஒதுக்கீடு/.test(f)));

  // Clarification returns zero forced suggestions
  assert.deepEqual(
    selectContextualFollowUps({
      language: "en",
      activeTrack: "tnea",
      responseStatus: "CLARIFICATION_REQUIRED",
      presentationKind: null,
      toolNames: ["resolve_entities"],
      branchCodes: [],
      collegeCodes: [],
      hasInstitutionTypeFilter: false,
    }),
    [],
  );

  // End-to-end adapter check: sensitive marks/community never appear in suggestedFollowUps or persist across reset
  const store = new SystemBSessionStore();
  const adapter = makeFakeAdapter(
    () => ({
      activeTrack: "tnea", learnerStage: "exploring", responseLanguage: "en",
      userIntentSummary: "Check financial support", topicTransition: "CONTINUE",
      academicStreamDetected: null, qualificationClaims: [], asksEligibilityDecision: false,
      searchStatePatch: null, followUpRequest: false, needsClarification: false,
      clarificationQuestion: null, needsSecondPassAfterEntityResolution: false,
      toolCalls: [{ toolName: "get_financial_support", args: { schemeIds: ["K07"] } }],
    }),
    () => "First Graduate tuition fee concession applies to tuition fee only.",
  );
  const res = await runSystemBMentorTurn(
    { sessionId: "se03-priv", intent: "GENERAL_GUIDANCE", activePage: "guidance", language: "en", question: "184 MBC First Graduate scholarship details" },
    { modelAdapter: adapter, sessionStore: store, env: { MENTOR_STAGING_AUTHORIZED: "1", MENTOR_QA_PROVIDER: "gemini" } },
  );
  assert.ok(res.suggestedFollowUps.length >= 2 && res.suggestedFollowUps.length <= 3);
  for (const f of res.suggestedFollowUps) {
    assert.doesNotMatch(f, /184|MBC/);
  }
  // Reset clears session cleanly
  const rst = await runSystemBMentorTurn(
    { sessionId: "se03-priv", intent: "GENERAL_GUIDANCE", activePage: "guidance", language: "en", question: "", resetTopic: true },
    { modelAdapter: adapter, sessionStore: store, env: { MENTOR_STAGING_AUTHORIZED: "1", MENTOR_QA_PROVIDER: "gemini" } },
  );
  assert.equal(rst.conversationState.turnCount, 0);
  assert.deepEqual(rst.suggestedFollowUps, []);
});

test("SE04-A1..A5: narrative consistency, unrelated entity exclusion, no ambiguous 'this branch', TA/EN duplicate suppression, and explorer placement", () => {
  // A1: SE02_03 wording stripped while preserving surrounding guidance and year-specific gaps
  const se0203 =
    "Verified records show 1 historical admission row for Mechanical Engineering at Government College of Engineering, Salem (college code 2615) for the year 2024. " +
    "Exact numerical cutoff marks are not listed here, but you can check the official TNEA counselling portal or local reference tables to view those specific marks.";
  const fixed = stripContradictoryHistoricalUnavailability(se0203, true);
  assert.ok(fixed.includes("1 historical admission row"));
  assert.doesNotMatch(fixed, /not listed here/i);

  // A2: Stray code 1512 passed alongside explicitly requested 3464/3465/5009 must NOT leak into results or unknowns
  const histRes = executeSystemBTool(
    "get_historical_admissions",
    { collegeCodes: ["1512", "3464", "3465", "5009"], branchCodes: ["EC", "EE"] },
    {
      rawQuestion: "GCE Thanjavur, GCE Srirangam, மற்றும் GCE Bodinayakanur கல்லூரிகளை ஒப்பிடுங்கள்",
      language: "ta",
      privateSignals: { cutoffMark: null, community: null, suppliedInCurrentTurn: false },
      repository: HISTORICAL_OBSERVATIONS,
    },
  );
  assert.ok(!histRes.effectivePublicFilters.collegeCodes.includes("1512"));
  assert.ok(histRes.unknowns.every((u) => !u.includes("1512")));

  // A3: Zero branches or multiple branches must NEVER emit ambiguous "this branch" / "this programme"
  const zeroBranch = selectContextualFollowUps({
    language: "en",
    activeTrack: "tnea",
    responseStatus: "AI_ASSISTED",
    presentationKind: "guided_explanation",
    toolNames: [],
    branchCodes: [],
    collegeCodes: [],
    hasInstitutionTypeFilter: false,
  });
  assert.ok(zeroBranch.every((f) => !/\bthis\s+(branch|programme)\b/i.test(f)));
  const multiBranch = selectContextualFollowUps({
    language: "en",
    activeTrack: "tnea",
    responseStatus: "AI_ASSISTED",
    presentationKind: "guided_explanation",
    toolNames: ["get_programme_guidance"],
    branchCodes: ["CS", "IT"],
    collegeCodes: [],
    hasInstitutionTypeFilter: false,
  });
  assert.ok(multiBranch.every((f) => !/\bthis\s+(branch|programme)\b/i.test(f)));

  // A4: Cross-language semantic duplicate suppression (EN asked -> TA suppressed)
  const crossLang = selectContextualFollowUps({
    language: "ta",
    activeTrack: "tnea",
    responseStatus: "AI_ASSISTED",
    presentationKind: "guided_explanation",
    toolNames: [],
    branchCodes: [],
    collegeCodes: [],
    hasInstitutionTypeFilter: false,
    recentlyAskedTexts: ["How does TNEA counselling work?"],
  });
  assert.ok(!crossLang.includes("TNEA கலந்தாய்வு எப்படி நடைபெறுகிறது?"));

  // A5: Explorer sits below starters and above free-text composer
  const html = renderAiTab("ta");
  const idxStarters = html.indexOf('id="mentor-ai-starters"');
  const idxExplorer = html.indexOf('id="mentor-ai-explorer"');
  const idxComposer = html.indexOf('id="mentor-ai-composer"');
  assert.ok(idxStarters > 0 && idxExplorer > idxStarters && idxComposer > idxExplorer);
});
