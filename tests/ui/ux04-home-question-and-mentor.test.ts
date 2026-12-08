import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { applyApprovedTamilStudentCopy, parseAwarenessPack } from "../../src/student-semantics/awareness.ts";
import { renderM5GuidancePage } from "../../src/ui/m5-guidance-view.ts";
import { renderStudentEntryPage, routeHomeQuestion } from "../../src/ui/student-entry.ts";

const packDocument = readFileSync(
  new URL("../../docs/content/m1/m1_awareness_content_pack_v1.md", import.meta.url),
  "utf8"
).replaceAll("\r\n", "\n");
const frozenPack = parseAwarenessPack(
  readFileSync(new URL("../../data/m1_awareness_content_pack_v1.json", import.meta.url), "utf8"),
  packDocument,
  readFileSync(new URL("../../data/sources.csv", import.meta.url), "utf8")
);
const tamilCopyDocument = readFileSync(
  new URL("../../docs/content/m1/m1_tamil_student_copy_v1.md", import.meta.url),
  "utf8"
).replaceAll("\r\n", "\n");
const pack = applyApprovedTamilStudentCopy(frozenPack, tamilCopyDocument);

test("UX-04: Home question bar renders with starter chips and routes deterministically even with AI=0", () => {
  const htmlTa = renderStudentEntryPage({ route: "home", language: "ta" }, pack);
  assert.match(htmlTa, /TNEA பற்றி என்ன தெரிந்துகொள்ள விரும்புகிறீர்கள்\?/);
  assert.match(htmlTa, /action="\/ask"/);
  assert.match(htmlTa, /என் கட்-ஆஃப் கணக்கிடு/);

  assert.equal(routeHomeQuestion("என் கட்-ஆஃப் கணக்கிடு", "ta"), "/personal?lang=ta");
  assert.equal(routeHomeQuestion("7.5% இட ஒதுக்கீடு", "ta"), "/m5-guidance?tab=counselling&lang=ta");
  assert.match(routeHomeQuestion("கோவையில் CSE படிப்புகள்", "ta"), /^\/colleges\?lang=ta&q=/);
  assert.equal(routeHomeQuestion("random doubt", "en"), "/journey/questions?lang=en");
});

test("UX-04: Planner Mentor UI removes internal Staging/Live/Mock and Turn 0/3 badges", () => {
  const prevEnabled = process.env.MENTOR_QA_ENABLED;
  const prevProvider = process.env.MENTOR_QA_PROVIDER;
  const prevAuth = process.env.MENTOR_STAGING_AUTHORIZED;
  try {
    process.env.MENTOR_QA_ENABLED = "1";
    process.env.MENTOR_QA_PROVIDER = "gemini";
    process.env.MENTOR_STAGING_AUTHORIZED = "1";

    const htmlTa = renderM5GuidancePage(
      new URLSearchParams({ lang: "ta", tab: "shortlist", shortlist: "2007~CS" })
    );
    assert.doesNotMatch(htmlTa, /சோதனை · Live|சோதனை · Mock/);
    assert.doesNotMatch(htmlTa, /சுற்று 0\/3/);
    assert.match(htmlTa, /AI உதவி வழிகாட்டி/);
    assert.match(htmlTa, /3 கேள்விகள் வரை/);
  } finally {
    process.env.MENTOR_QA_ENABLED = prevEnabled;
    process.env.MENTOR_QA_PROVIDER = prevProvider;
    process.env.MENTOR_STAGING_AUTHORIZED = prevAuth;
  }
});
