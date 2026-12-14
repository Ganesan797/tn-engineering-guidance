import test from "node:test";
import assert from "node:assert/strict";
import { APPROVED_BRANCH_COPY, isReleasedBranchCopy } from "../../src/m4/branch-copy.ts";
import { discoverM9Fields } from "../../src/mentor/m9-discovery.ts";
import { updateM9Preferences } from "../../src/mentor/m9-preferences.ts";
import { renderM5GuidancePage } from "../../src/ui/m5-guidance-view.ts";
import { renderGovernedPilot } from "../../src/ui/m4-governed-pilot.ts";

const released = new Map(APPROVED_BRANCH_COPY.filter(isReleasedBranchCopy).map(profile => [profile.id, profile]));

test("five synthetic discovery journeys use only released branch copy and equal-status cards", () => {
  const tamil = updateM9Preferences({}, "எனக்கு மின்னணு சுற்றுகள் பிடிக்கும். வேறு துறைகள் தெரியாது.");
  const electronics = discoverM9Fields(tamil, "", "ta");
  assert.equal(electronics.status, "READY");
  assert.ok(electronics.cards.some(card => card.code === "EC"));
  assert.ok(electronics.cards.some(card => card.code === "BM"), "interdisciplinary field remains discoverable");

  const design = updateM9Preferences({}, "I like design and making things");
  const making = discoverM9Fields(design, "", "en");
  assert.deepEqual(new Set(making.cards.map(card => card.code)), new Set(["ME", "AU", "CE"]));

  const nearHome = updateM9Preferences(design, "I prefer Madurai and commute from home");
  const located = discoverM9Fields(nearHome, "", "en");
  assert.equal(located.status, "READY");
  assert.match(located.locationReminder ?? "", /location, travel and costs/);
  assert.deepEqual(located.cards.map(card => card.code), making.cards.map(card => card.code), "location cannot rank or silently remove fields");

  const changed = updateM9Preferences(nearHome, "Actually I prefer biology instead");
  const corrected = discoverM9Fields(changed, "", "en");
  assert.equal(changed.interests, "biology");
  assert.ok(corrected.cards.some(card => card.code === "BT"));
  assert.ok(!corrected.cards.some(card => card.code === "ME"), "superseded interest is not retained in cards");
  const tamilCorrected = updateM9Preferences(design, "இப்போது உயிரியல் பிடிக்கும்; வடிவமைப்புக்கு பதிலாக");
  assert.equal(tamilCorrected.interests, "biology");
  assert.ok(!discoverM9Fields(tamilCorrected, "", "ta").cards.some(card => card.code === "ME"));

  const asked = discoverM9Fields(tamil, "What about biotechnology?", "en");
  assert.equal(asked.cards[0].code, "BT");
  assert.ok(asked.cards.length >= 2);
  assert.equal(discoverM9Fields({}, "What about branch BY?", "en").status, "HELD");
  assert.equal(discoverM9Fields({}, "", "ta").status, "NEED_INTEREST");

  for (const result of [electronics, making, located, corrected, asked]) {
    assert.ok(result.cards.length >= 2 && result.cards.length <= 4);
    assert.equal(new Set(result.cards.map(card => card.code)).size, result.cards.length);
    for (const card of result.cards) {
      const approved = released.get(card.code);
      assert.ok(approved, `Unreleased code ${card.code}`);
      const language = result === electronics ? "ta" : "en";
      assert.equal(card.learning, approved.copy[language].split("\n")[1]);
      assert.equal(card.investigate, approved.copy[language].split("\n")[4]);
      assert.match(card.reason, /interest|asked|ஆர்வம்|கேட்டதால்/);
      assert.doesNotMatch(JSON.stringify(card), /probability|admission chance|safe choice|ranking score/i);
    }
  }
});

test("owner AI panel contains governed discovery region and safe navigation; normal mode is unchanged", () => {
  const old = process.env.MENTOR_QA_ENABLED;
  process.env.MENTOR_QA_ENABLED = "1";
  try {
  const ai = renderM5GuidancePage(new URLSearchParams("tab=ai&lang=en"), { m9OwnerAccess: true });
  assert.match(ai, /mentor-ai-discovery/);
  assert.match(ai, /m9-discovery-grid/);
  assert.match(ai, /view=branch&branch=/);
  assert.match(ai, /view=colleges&branch=/);
  assert.match(ai, /tab=comparison/);
  assert.match(ai, /order is not a ranking or admission prediction/);
  const normal = renderM5GuidancePage(new URLSearchParams("tab=shortlist&lang=en"));
  assert.doesNotMatch(normal, /mentor-ai-discovery/);

  // M9-UX-02 & UX-03: dedicated AI framing, no wrongly highlighted shortlist bottom tab, and owner-only return path
  assert.doesNotMatch(ai, /gov-header-details/);
  assert.match(ai, /AI help — may be wrong/);
  assert.match(ai, /What is engineering, and what might students learn\?/);
  assert.match(ai, /&from=ai&lang=en/);
  assert.doesNotMatch(ai, /<a href="\/m5-guidance\?tab=shortlist&lang=en" class="nav-tab-item active"/);
  assert.ok(ai.indexOf('id="mentor-ai-q"') < ai.indexOf('id="mentor-ai-discovery"'), "Composer must stay above discovery cards");

  const collegesReturnOwner = renderGovernedPilot(new URLSearchParams("view=branch&branch=EC&from=ai&lang=en"), undefined, undefined, undefined, "/colleges", { fromAi: true, m9Enabled: true });
  assert.match(collegesReturnOwner, /Back to AI Guidance/);
  const collegesReturnPublic = renderGovernedPilot(new URLSearchParams("view=branch&branch=EC&from=ai&lang=en"), undefined, undefined, undefined, "/colleges", { fromAi: true, m9Enabled: false });
  assert.doesNotMatch(collegesReturnPublic, /Back to AI Guidance/);
  assert.notEqual(discoverM9Fields({}, "I enjoy designing and building things, but I don't know which engineering branch to explore.", "en").status, "HELD");
  } finally {
    if (old === undefined) delete process.env.MENTOR_QA_ENABLED;
    else process.env.MENTOR_QA_ENABLED = old;
  }
});
