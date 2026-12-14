#!/usr/bin/env node
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { resolve, dirname } from "node:path";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const data = JSON.parse(readFileSync(resolve(root, "docs/planning/m10_student_conversation_benchmark_v1.json"), "utf8"));
const schema = JSON.parse(readFileSync(resolve(root, "docs/planning/m10_student_conversation_benchmark_v1.schema.json"), "utf8"));
const failures = [];
const fail = (path, issue) => failures.push(`${path}: ${issue}`);

function check(value, rule, path) {
  if (rule.const !== undefined && value !== rule.const) fail(path, `expected ${JSON.stringify(rule.const)}`);
  if (rule.enum && !rule.enum.includes(value)) fail(path, "not in enum");
  if (rule.type === "object") {
    if (!value || typeof value !== "object" || Array.isArray(value)) { fail(path, "expected object"); return; }
    for (const name of rule.required ?? []) if (!(name in value)) fail(`${path}.${name}`, "required");
    if (rule.additionalProperties === false) {
      for (const name of Object.keys(value)) if (!(name in (rule.properties ?? {}))) fail(`${path}.${name}`, "unexpected property");
    }
    for (const [name, child] of Object.entries(rule.properties ?? {})) if (name in value) check(value[name], child, `${path}.${name}`);
  }
  if (rule.type === "array") {
    if (!Array.isArray(value)) { fail(path, "expected array"); return; }
    if (rule.minItems !== undefined && value.length < rule.minItems) fail(path, `fewer than ${rule.minItems} items`);
    if (rule.maxItems !== undefined && value.length > rule.maxItems) fail(path, `more than ${rule.maxItems} items`);
    if (rule.uniqueItems && new Set(value.map((x) => JSON.stringify(x))).size !== value.length) fail(path, "duplicate items");
    if (rule.items) value.forEach((item, i) => check(item, rule.items, `${path}[${i}]`));
  }
  if (rule.type === "string") {
    if (typeof value !== "string") { fail(path, "expected string"); return; }
    if (rule.minLength !== undefined && value.length < rule.minLength) fail(path, "too short");
    if (rule.pattern && !new RegExp(rule.pattern).test(value)) fail(path, "pattern mismatch");
  }
  if (rule.type === "integer" && !Number.isInteger(value)) fail(path, "expected integer");
  if (rule.minimum !== undefined && value < rule.minimum) fail(path, `below ${rule.minimum}`);
  if (rule.maximum !== undefined && value > rule.maximum) fail(path, `above ${rule.maximum}`);
  for (const clause of rule.allOf ?? []) {
    const condition = clause.if?.properties ?? {};
    const matches = Object.entries(condition).every(([key, expected]) => value?.[key] === expected.const);
    if (matches && clause.then) check(value, clause.then, path);
  }
  // Conditional schema clauses use nested `properties` without repeating `type`.
  if (!rule.type && rule.properties && value && typeof value === "object") {
    for (const [name, child] of Object.entries(rule.properties)) if (name in value) check(value[name], child, `${path}.${name}`);
  }
}

check(data, schema, "benchmark");
const ids = data.scenarios?.map((s) => s.scenario_id) ?? [];
const expectedIds = Array.from({ length: 16 }, (_, i) => `C${String(i + 1).padStart(2, "0")}`);
if (JSON.stringify(ids) !== JSON.stringify(expectedIds)) fail("benchmark.scenarios", "IDs must be exactly C01–C16 in owner order");
for (const scenario of data.scenarios ?? []) {
  const turns = scenario.turns ?? [];
  if (turns.some((turn) => turn.scenario_id !== scenario.scenario_id)) fail(scenario.scenario_id, "turn scenario ID mismatch");
  if (turns.some((turn, i) => turn.turn_number !== i + 1)) fail(scenario.scenario_id, "turn numbers must be consecutive 1–3");
}
const turnCount = (data.scenarios ?? []).reduce((sum, scenario) => sum + scenario.turns.length, 0);
if (data.source_status === "AWAITING_OWNER_DIALOGUES" && turnCount !== 0) fail("benchmark", "awaiting-source status requires zero turns");
if (data.source_status === "OWNER_APPROVED_COMPLETE" && turnCount !== 48) fail("benchmark", "complete status requires 48 turns");
if (process.argv.includes("--require-complete") && data.source_status !== "OWNER_APPROVED_COMPLETE") fail("benchmark", "owner-approved original dialogues are missing");
if (failures.length) {
  for (const issue of failures) console.error(issue);
  process.exitCode = 1;
} else {
  console.log(`M10 schema PASS: ${ids.length} scenarios, ${turnCount} turns, status=${data.source_status}`);
}
