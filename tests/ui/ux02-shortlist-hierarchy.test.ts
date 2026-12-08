import assert from "node:assert/strict";
import test from "node:test";
import { renderM5GuidancePage } from "../../src/ui/m5-guidance-view.ts";

test("UX-02: Populated shortlist renders choices before detailed rules, auditor, and export", () => {
  for (const lang of ["ta", "en"] as const) {
    const html = renderM5GuidancePage(
      new URLSearchParams({
        lang,
        tab: "shortlist",
        shortlist: "2007~CS,2006~EC",
      })
    );

    const tableIdx = html.indexOf('class="comparison-table shortlist-table"');
    const guideIdx = html.indexOf(
      lang === "ta" ? "விருப்ப வரிசை & குறியீடு சரிபார்ப்பு வழிகாட்டி" : "How choice order & code checks work"
    );
    const exportIdx = html.indexOf("export-details");
    assert.ok(tableIdx > 0, "Shortlist table must be present");
    assert.ok(guideIdx > tableIdx, "Detailed choice-order rules and auditor must appear after choices");
    assert.ok(exportIdx > tableIdx, "Export section must appear after choices");

    // Primary Move Up / Move Down labels and secondary grouping are present
    assert.match(html, /class="shortlist-actions-primary"/);
    assert.match(html, /class="shortlist-actions-secondary"/);
    if (lang === "ta") {
      assert.match(html, /↑ மேலே/);
      assert.match(html, /↓ கீழே/);
    } else {
      assert.match(html, /↑ Move Up/);
      assert.match(html, /↓ Move Down/);
    }
    assert.match(html, /position-jump-select/);
  }
});
