import assert from "node:assert/strict";
import test from "node:test";
import { renderM5GuidancePage } from "../../src/ui/m5-guidance-view.ts";

test("UX-03: Task-specific framing replaces Stage 4/4 100% and gives each tab its own heading", () => {
  const shortlistEn = renderM5GuidancePage(
    new URLSearchParams({ lang: "en", tab: "shortlist", shortlist: "2007~CS" })
  );
  assert.match(shortlistEn, /<h1>Choice-list workspace<\/h1>/);
  assert.doesNotMatch(shortlistEn, /Stage 4 \/ 4 • Choice Order Planner/);
  assert.doesNotMatch(shortlistEn, />100%</);

  const shortlistTa = renderM5GuidancePage(
    new URLSearchParams({ lang: "ta", tab: "shortlist", shortlist: "2007~CS" })
  );
  assert.match(shortlistTa, /<h1>விருப்பப் பட்டியல் பணியிடம்<\/h1>/);

  const counsellingEn = renderM5GuidancePage(
    new URLSearchParams({ lang: "en", tab: "counselling" })
  );
  assert.match(counsellingEn, /<h1>Counselling guide<\/h1>/);
});

test("UX-03: Pre-search comparison offers Explore without marks vs Compare using my cutoff", () => {
  for (const lang of ["en", "ta"] as const) {
    const html = renderM5GuidancePage(new URLSearchParams({ lang, tab: "comparison" }));
    assert.match(html, /href="\/colleges\?lang=/);
    if (lang === "en") {
      assert.match(html, /Explore without marks/);
      assert.match(html, /Compare using my cutoff/);
    } else {
      assert.match(html, /மதிப்பெண் இல்லாமல் தேடு/);
      assert.match(html, /என் கட்-ஆஃப் கொண்டு ஒப்பிடு/);
    }
  }
});
