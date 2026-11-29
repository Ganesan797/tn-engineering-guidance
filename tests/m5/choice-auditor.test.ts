import test from "node:test";
import assert from "node:assert/strict";
import { auditChoiceOrder } from "../../src/m5/choice-auditor.ts";

test("Milestone M8 Task 4.1: Look-alike college code warning flags shared-acronym/brand campuses", () => {
  const findings = auditChoiceOrder({
    rawShortIds: ["1399~CS"],
    lang: "en",
  });
  const lookAlike = findings.find((f) => f.kind === "LOOK_ALIKE_CODE");
  assert.ok(lookAlike, "Must flag Chennai Institute of Technology (1399) look-alike sibling 2007");
  assert.ok(lookAlike.message.includes("2007"), "Must mention Coimbatore Institute of Technology (2007)");

  const taFindings = auditChoiceOrder({
    rawShortIds: ["2006~CS"],
    lang: "ta",
  });
  const psgLookAlike = taFindings.find((f) => f.kind === "LOOK_ALIKE_CODE");
  assert.ok(psgLookAlike, "Must flag PSG Tech (2006) look-alike sibling 2377 in Tamil");
  assert.ok(psgLookAlike.message.includes("2377"));
});

test("Milestone M8 Task 4.2: Upward Movement inversion checker warns neutrally on >= 10 mark gap without ranking", () => {
  // Place lower-cutoff college above CEG (1~CS, ~199) to trigger >= 10 mark inversion
  const findings = auditChoiceOrder({
    rawShortIds: ["1111~CS", "1~CS"],
    lang: "ta",
    year: 2026,
    round: "ROUND_1",
    quota: "GENERAL_ACADEMIC",
    community: "OC",
  });
  const inv = findings.find((f) => f.kind === "UPWARD_MOVEMENT_INVERSION");
  assert.ok(inv, "Must surface neutral Upward Movement order check");
  assert.ok(inv.message.includes("#1-லிருந்து"), "Must explain TNEA #1 downward evaluation");
  assert.ok(inv.message.includes("இறுதி வரிசை உங்கள் முடிவு"), "Must preserve student autonomy");
  assert.ok(!inv.message.includes("நல்ல கல்லூரி"), "Must never label any college as better/good");

  // Properly ordered high-to-low list must not trigger inversion
  const cleanFindings = auditChoiceOrder({
    rawShortIds: ["1~CS", "1111~CS"],
    lang: "en",
    year: 2026,
    round: "ROUND_1",
    quota: "GENERAL_ACADEMIC",
    community: "OC",
  });
  assert.equal(cleanFindings.some((f) => f.kind === "UPWARD_MOVEMENT_INVERSION"), false);
});

test("Milestone M8 Task 4.3: Duplicate branch & redundant option guard flags exact duplicates", () => {
  const findings = auditChoiceOrder({
    rawShortIds: ["1~CS", "2006~EC", "1~CS"],
    lang: "en",
  });
  const dup = findings.find((f) => f.kind === "DUPLICATE_OPTION");
  assert.ok(dup, "Must detect duplicate offering 1~CS");
  assert.ok(dup.affectedIds.includes("1~CS"));
});
