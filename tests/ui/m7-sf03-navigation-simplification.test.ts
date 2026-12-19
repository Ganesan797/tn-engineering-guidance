import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { createPilotRuntime } from "../../src/application/pilot-runtime.ts";
import { answerJourneyQuestion, EMPTY_JOURNEY } from "../../src/m2/journey.ts";
import { applyApprovedTamilStudentCopy, parseAwarenessPack } from "../../src/student-semantics/awareness.ts";
import { loadQuestionCollection, renderQuestionCollection } from "../../src/ui/explore-questions.ts";
import { renderGovernedPilot } from "../../src/ui/m4-governed-pilot.ts";
import { renderM2Journey } from "../../src/ui/m2-journey.ts";
import { renderStudentEntryPage } from "../../src/ui/student-entry.ts";

const load = (path: string) => readFileSync(new URL(`../../${path}`, import.meta.url), "utf8");
const pack = applyApprovedTamilStudentCopy(
  parseAwarenessPack(
    load("data/m1_awareness_content_pack_v1.json"),
    load("docs/content/m1/m1_awareness_content_pack_v1.md"),
    load("data/sources.csv"),
  ),
  load("docs/content/m1/m1_tamil_student_copy_v1.md"),
);
const reviewedBatch = load("docs/content/admission/student_pov_admission_batch_int05_int08_v1.md");
const awarenessReviewed = load("docs/content/awareness/student_pov_awareness_batch_a01_a07_v2.md");
const admissionCoverage = load("docs/content/admission/student_pov_admission_coverage_int05_int08_v1.md");
const collection = loadQuestionCollection(
  awarenessReviewed,
  reviewedBatch,
  admissionCoverage,
  load("docs/content/awareness/student_pov_awareness_evidence_v2.md"),
  load("docs/content/admission/student_pov_admission_evidence_int05_int08_v1.md"),
  load("data/m2_question_answers_v1.json"),
);
const runtime = () =>
  createPilotRuntime({
    sources_csv: load("data/sources.csv"),
    colleges_csv: load("data/colleges.csv"),
    programmes_csv: load("data/programmes.csv"),
  });

test("SF-03: Homepage simplifies search chips and exposes direct topic index for all key destinations", () => {
  for (const lang of ["ta", "en"] as const) {
    const html = renderStudentEntryPage({ route: "home", language: lang }, pack);
    // S04: capped to 2 clean starter search chips rather than 4 simultaneous chips
    const chips = html.match(/class="home-ask-chip"/g) ?? [];
    assert.equal(chips.length, 2, `${lang}: homepage must keep 2 focused search chips`);
    assert.doesNotMatch(html, /\.home-ask-chip:nth-child\(n\+3\)\{display:none\}/);

    // Direct topic index reaches branches, cutoff, colleges, counselling, and FAQs
    assert.match(html, /class="home-quiet-links home-topic-index"/);
    assert.ok(html.includes(`href="/colleges?view=branches&amp;lang=${lang}"`));
    assert.ok(html.includes(`href="/personal?lang=${lang}"`));
    assert.ok(html.includes(`href="/colleges?lang=${lang}"`));
    assert.ok(html.includes(`href="/counselling?lang=${lang}"`));
    assert.ok(html.includes(`href="/journey/questions?lang=${lang}"`));
    // Secondary AI Mentor entry remains discoverable with owner-preview framing preserved
    assert.ok(html.includes('href="/internal/m9-auth"'));
  }
});

test("SF-03: Guided journey supports skip-ahead topic index, progressive disclosure, and clear return links", () => {
  const engine = runtime();
  for (const lang of ["ta", "en"] as const) {
    const steps = ["awareness", "study", "compare", "route", "prepare"] as const;
    for (const step of steps) {
      const html = renderM2Journey(step, pack, reviewedBatch, awarenessReviewed, engine, EMPTY_JOURNEY, undefined, {}, lang);
      // Skip-ahead topic strip reaches branches, cutoff, colleges, counselling, FAQs, and AI mentor
      assert.match(html, /class="stepper-topics-nav"/);
      assert.ok(html.includes(`href="/colleges?view=branches&amp;lang=${lang}"`));
      assert.ok(html.includes(`href="/personal?lang=${lang}"`));
      assert.ok(html.includes(`href="/colleges?lang=${lang}"`));
      assert.ok(html.includes(`href="/counselling?lang=${lang}"`));
      assert.ok(html.includes(`href="/journey/questions?lang=${lang}"`));
      assert.ok(html.includes(`href="/internal/m9-auth?lang=${lang}"`));

      // Every guided step retains exactly one bottom action bar with Home return path
      const actionBlocks = html.match(/<nav class="actions">/g) ?? [];
      assert.equal(actionBlocks.length, 1, `${lang}/${step} must have one bottom <nav class="actions">`);
      const actionsStart = html.indexOf('<nav class="actions">');
      const actionsSlice = html.slice(actionsStart, html.indexOf("</nav>", actionsStart));
      assert.ok(actionsSlice.includes(`href="/?lang=${lang}"`), `${lang}/${step} missing Home return action`);
    }

    // Progressive disclosure keeps statutory tie-breaker and look-alike codes inside expandable <details> without deleting facts
    const routeHtml = renderM2Journey("route", pack, reviewedBatch, awarenessReviewed, engine, EMPTY_JOURNEY, undefined, {}, lang);
    assert.match(routeHtml, /<details><summary>[^<]*(?:tie-break|சம மதிப்பெண் வரும்போது ரேங்க்)[^<]*<\/summary>[\s\S]*?6\(a\)\(ii\)[\s\S]*?<\/details>/);
    assert.match(routeHtml, /<details><summary>[^<]*(?:examples|எடுத்துக்காட்டுகளைப்)[^<]*<\/summary>[\s\S]*?1450[\s\S]*?2006[\s\S]*?<\/details>/);
  }

  // In-progress check step keeps quiz stepper focused without adding extra skip strip inside quiz form
  const inCheck = renderM2Journey(
    "check",
    pack,
    reviewedBatch,
    awarenessReviewed,
    engine,
    answerJourneyQuestion(EMPTY_JOURNEY, "2026"),
  );
  assert.doesNotMatch(inCheck, /class="stepper-topics-nav"/);
});

test("SF-03: Beginner section exposes visible topic index, direct shortcuts, and return links without forms", () => {
  for (const lang of ["ta", "en"] as const) {
    const html = renderStudentEntryPage({ route: "beginner", language: lang }, pack, undefined, { section: "engineering" });
    // Topic index must be visible directly outside any <details>
    const outsideDetails = html.replace(/<details[\s\S]*?<\/details>/g, "");
    assert.match(outsideDetails, /<nav class="group-nav"/);
    assert.match(outsideDetails, /<nav class="topic-tool-links"/);
    assert.ok(outsideDetails.includes(`href="/colleges?view=branches&amp;lang=${lang}"`));
    assert.ok(outsideDetails.includes(`href="/personal?lang=${lang}"`));
    assert.ok(outsideDetails.includes(`href="/?lang=${lang}"`));
    assert.doesNotMatch(html, /<details[^>]*\bopen\b|<form|<input/);
  }

  // Cutoff calculation result page preserves clear return and branch navigation
  const calcTa = renderStudentEntryPage(
    { route: "personal", language: "ta" },
    pack,
    undefined,
    { maths: "90", physics: "80", chemistry: "80" },
  );
  assert.match(calcTa, /href="\/\?lang=ta"/);
  assert.match(calcTa, /href="\/colleges\?view=branches&amp;lang=ta"/);
});

test("SF-03: Colleges branch explorer and FAQ catalogue preserve mobile breadcrumbs and back paths", () => {
  for (const lang of ["ta", "en"] as const) {
    const branchesHtml = renderGovernedPilot(new URLSearchParams({ lang, view: "branches" }), undefined, undefined, undefined, "/colleges");
    assert.match(branchesHtml, /<nav class="back-nav">/);
    assert.ok(branchesHtml.includes(`href="/?lang=${lang}"`));
    assert.doesNotMatch(branchesHtml, /\.breadcrumbs,\.notice\{display:none !important\}/);

    const collegesHtml = renderGovernedPilot(new URLSearchParams({ lang, view: "colleges" }), undefined, undefined, undefined, "/colleges");
    assert.ok(collegesHtml.includes(`view=branches`), "colleges search links directly to branches explorer");
    assert.match(collegesHtml, /<nav class="breadcrumbs"/);

    const faqIndex = renderQuestionCollection(collection, null, null, lang);
    assert.equal(faqIndex.status, 200);
    assert.ok(faqIndex.html.includes(`href="/?lang=${lang}"`));
  }
});
