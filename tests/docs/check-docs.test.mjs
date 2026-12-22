import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, test } from "node:test";
import { checkDocs } from "../../scripts/check-docs.mjs";

const roots = [];
afterEach(() => {
  for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true });
});

function fixture(markdown, extra = {}) {
  const root = mkdtempSync(join(tmpdir(), "tn-docs-check-"));
  roots.push(root);
  mkdirSync(join(root, "docs"));
  writeFileSync(join(root, "README.md"), markdown);
  for (const [name, content] of Object.entries(extra)) writeFileSync(join(root, "docs", name), content);
  return root;
}

test("accepts existing relative links and ignores web and in-page links", () => {
  const root = fixture("[guide](docs/guide.md) [site](https://example.test) [section](#one)", { "guide.md": "# Guide" });
  const result = checkDocs({ root, files: ["README.md"] });
  assert.equal(result.localLinks, 1);
  assert.deepEqual(result.findings, []);
});

test("reports missing links, invalid encoding and path escape", () => {
  const root = fixture("[lost](docs/missing.md) [bad](%ZZ) [escape](../outside.md)");
  const rules = checkDocs({ root, files: ["README.md"] }).findings.map((finding) => finding.rule);
  assert.ok(rules.some((rule) => rule.startsWith("missing local link")));
  assert.ok(rules.includes("invalid link encoding"));
  assert.ok(rules.includes("local link leaves repository"));
});

test("detects credential shapes without returning their values", () => {
  const syntheticKey = "AIza" + "A".repeat(32);
  const root = fixture(`Example ${syntheticKey}`);
  const findings = checkDocs({ root, files: ["README.md"] }).findings;
  assert.equal(findings.length, 1);
  assert.equal(findings[0].rule, "possible Google API key");
  assert.ok(!JSON.stringify(findings).includes(syntheticKey));
});

test("reports a missing living document", () => {
  const root = fixture("# Home");
  assert.equal(checkDocs({ root, files: ["docs/absent.md"] }).findings[0].rule, "missing living document");
});
