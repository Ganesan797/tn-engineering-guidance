import assert from "node:assert/strict";
import { performance } from "node:perf_hooks";
import test from "node:test";

import {
  detectM9EducationalBranchCodes,
  detectM9NamedCollegeCodes,
  detectM9Stage3Handoff,
  hasAmbiguousM9CollegeMention,
  hasNegatedM9SearchFilter,
} from "../../src/mentor/m9-handoff.ts";
import { renderM5GuidancePage } from "../../src/ui/m5-guidance-view.ts";

test("SF-04: Precompiled M9 college/branch matchers preserve accuracy, ambiguity, and negation while staying fast", () => {
  // Correct college & ambiguity detection
  assert.ok(detectM9NamedCollegeCodes("Tell me about IFET 1408").includes("1408"));
  assert.ok(detectM9NamedCollegeCodes("GCT Coimbatore ECE").includes("2005"));
  assert.equal(hasAmbiguousM9CollegeMention("CIT"), true);
  assert.ok(detectM9NamedCollegeCodes("CIT").length >= 2);

  // Branch & negation accuracy
  assert.ok(detectM9EducationalBranchCodes("Mechatronics coding syllabus").includes("MZ"));
  assert.ok(detectM9EducationalBranchCodes("CSE எடுத்தா என்ன படிப்பேன்?").includes("CS"));
  assert.equal(hasNegatedM9SearchFilter("I didn't mention government college").institutionType, true);
  assert.equal(hasNegatedM9SearchFilter("நான் government college-ன்னு சொல்லவே இல்ல").institutionType, true);

  // Stage 3 handoff accuracy
  const sig = detectM9Stage3Handoff("BC 185 CSE Coimbatore", undefined);
  assert.equal(sig.community, "BC");
  assert.equal(sig.cutoff, "185");
  assert.equal(sig.branch, "CS");
  assert.deepEqual(sig.districts, ["Coimbatore"]);

  // Warm throughput sanity guard (precompiled matchers should stay well under 25ms avg per call even on CI)
  const queries = [
    "BC 185 CSE Coimbatore",
    "Tell me about GCT Coimbatore ECE",
    "எனக்கு electronics பிடிக்கும், எந்த branch பார்க்கலாம்?",
    "CIT ಬಗ್ಗೆ சொல்லுங்க",
    "Chennai CSE any colleges",
  ];
  // Warm up JIT once
  for (const q of queries) {
    detectM9NamedCollegeCodes(q);
    detectM9EducationalBranchCodes(q);
    detectM9Stage3Handoff(q, undefined);
  }
  const t0 = performance.now();
  const iterations = 20;
  for (let i = 0; i < iterations; i++) {
    for (const q of queries) {
      detectM9NamedCollegeCodes(q);
      detectM9EducationalBranchCodes(q);
      detectM9Stage3Handoff(q, undefined);
    }
  }
  const avgMs = (performance.now() - t0) / (iterations * queries.length);
  assert.ok(avgMs < 25, `Expected precompiled M9 matching average < 25ms, got ${avgMs.toFixed(2)}ms`);
});

test("SF-04: Mentor UI provides accessible loading states, timeout abort, duplicate prevention, and context-preserving retry", () => {
  const prevEnabled = process.env.MENTOR_QA_ENABLED;
  const prevProvider = process.env.MENTOR_QA_PROVIDER;
  try {
    process.env.MENTOR_QA_ENABLED = "1";
    process.env.MENTOR_QA_PROVIDER = "mock";

    for (const lang of ["ta", "en"] as const) {
      const html = renderM5GuidancePage(
        new URLSearchParams({ lang, tab: "shortlist", shortlist: "1~CS" })
      );
      // Accessible busy/loading UI with reduced-motion safeguard
      assert.match(html, /mentor-loading-box/);
      assert.match(html, /mentor-spinner/);
      assert.match(html, /prefers-reduced-motion:\s*reduce/);
      assert.match(html, /setAttribute\('aria-busy','true'\)/);
      // Progressive waiting messages in both languages
      if (lang === "ta") {
        assert.ok(html.includes("விளக்கம் தயாராகிறது..."));
        assert.ok(html.includes("இன்னும் சில வினாடிகள் காத்திருக்கவும்..."));
        assert.ok(html.includes("பதில் வர அதிக நேரம் ஆனது"));
      } else {
        assert.ok(html.includes("Preparing explanation..."));
        assert.ok(html.includes("Still working — thanks for waiting..."));
        assert.ok(html.includes("The request took too long"));
      }
      // Client timeout AbortController, clean cancel on reset, duplicate guard, and retry payload snapshot
      assert.match(html, /new AbortController\(\)/);
      assert.match(html, /22000/);
      assert.match(html, /window\.__mentorAbort_shortlist/);
      assert.match(html, /window\.__mentorLastReq_shortlist=req/);
      assert.match(html, /window\.__mentorRetryReq_shortlist=window\.__mentorLastReq_shortlist/);
      assert.match(html, /setQuickDisabled\(true\)/);
      // Privacy guard: no persistent client storage or model-name leak
      assert.ok(!html.includes("localStorage") && !html.includes("sessionStorage"));
      assert.ok(!html.includes("gemini-3.5-flash-lite"));
    }
  } finally {
    process.env.MENTOR_QA_ENABLED = prevEnabled;
    process.env.MENTOR_QA_PROVIDER = prevProvider;
  }
});
