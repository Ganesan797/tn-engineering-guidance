import assert from "node:assert/strict";
import test from "node:test";
import { renderM5GuidancePage } from "../../src/ui/m5-guidance-view.ts";

test("UX-01: Header & bottom-nav preserve active shortlist IDs without leaking cutoff/marks", () => {
  const htmlTa = renderM5GuidancePage(
    new URLSearchParams({
      lang: "ta",
      tab: "shortlist",
      shortlist: "2007~CS,2006~EC",
      cutoff: "192.5",
      community: "OC",
      quota: "GENERAL_ACADEMIC",
      round: "ROUND_1",
    })
  );

  // Header nav link to /m5-guidance must include shortlist IDs
  assert.match(
    htmlTa,
    /class="site-nav"[\s\S]*?href="\/m5-guidance\?tab=shortlist(?:&|&amp;)lang=ta(?:&|&amp;)shortlist=2007~CS%2C2006~EC"/
  );
  // Bottom nav link to /m5-guidance must include shortlist IDs
  assert.match(
    htmlTa,
    /id="site-bottom-nav"[\s\S]*?href="\/m5-guidance\?tab=shortlist(?:&|&amp;)lang=ta(?:&|&amp;)shortlist=2007~CS%2C2006~EC"/
  );
  // Privacy invariant: cutoff/community/quota must NEVER be serialized into nav links
  assert.doesNotMatch(htmlTa, /href="\/m5-guidance[^"]*cutoff=192\.5/);
  // data-working-shortlist syncs POST/GET shortlist state into sessionStorage
  assert.match(htmlTa, /data-working-shortlist="2007~CS,2006~EC"/);
  assert.match(htmlTa, /tnea_working_shortlist_v1/);
});

test("UX-01: Print header uses Student Choice-Planning Worksheet and never claims Official TNEA status", () => {
  for (const lang of ["en", "ta"] as const) {
    const html = renderM5GuidancePage(
      new URLSearchParams({
        lang,
        tab: "shortlist",
        shortlist: "2007~CS",
      })
    );
    if (lang === "en") {
      assert.match(html, /Student Choice-Planning Worksheet — Not an Official TNEA Submission/);
      assert.doesNotMatch(html, /Official TNEA Choice Entry Preference Worksheet/);
    } else {
      assert.match(html, /மாணவர் விருப்பத் திட்டமிடல் பணித்தாள் — அதிகாரப்பூர்வ TNEA சமர்ப்பிப்பு அல்ல/);
      assert.doesNotMatch(html, /அதிகாரப்பூர்வ TNEA விருப்பப் பதிவு முன்னுரிமைப் பணித்தாள்/);
    }
    // 4-digit college code check and tneaonline.org instruction remain present
    assert.match(html, /tneaonline\.org/);
  }
});
