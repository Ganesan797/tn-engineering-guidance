import assert from "node:assert/strict";
import test from "node:test";
import { SITE_SHELL_CSS } from "../../src/ui/site-shell.ts";
import { renderM5GuidancePage } from "../../src/ui/m5-guidance-view.ts";

test("UX-05: Mobile language switch meets 44px touch target and planner uses calm teal primary accent", () => {
  assert.match(
    SITE_SHELL_CSS,
    /\.site-language a,\.site-language button,\.site-language span\{[^}]*min-height:44px/
  );
  const html = renderM5GuidancePage(
    new URLSearchParams({ lang: "ta", tab: "comparison" })
  );
  assert.match(html, /class="gov-header-details"[^>]*border-left:\s*3px solid #0f766e/);
});
