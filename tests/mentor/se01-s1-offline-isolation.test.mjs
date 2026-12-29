import test from "node:test";
import assert from "node:assert/strict";

test("canonical test runner blocks external Gemini fetch before dispatch", async () => {
  await assert.rejects(
    fetch("https://generativelanguage.googleapis.com/v1beta/models/gemini:generateContent"),
    /Offline test isolation blocked external Gemini dispatch/,
  );
});
