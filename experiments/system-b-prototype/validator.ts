import type { SupportedLanguage } from "../../src/m5/bilingual-copy.ts";
import type { CommonToolResult, RequestLocalPrivateSignals } from "./types.ts";

const NON_TAMIL_INDIC_RE = /[\u0900-\u0B7F\u0C00-\u0D7F]/g;

const GUARANTEE_OR_PREDICTION_RE =
  /\b(?:you\s+will\s+(?:definitely|certainly|surely)\s+get|guaranteed?\s+(?:seat|admission|job|salary|placement)|100%\s+(?:seat|admission|job|placement)|safe\s+college|dream\s+college|likely\s+to\s+get)\b|உறுதியாக(?:வே)?\s+(?:இடம்|சீட்|வேலை)\s+கிடைக்கும்|கண்டிப்பாக\s+சேரலாம்/i;

const RANKING_RE =
  /\b(?:is\s+the\s+#?1\s+college|number\s+one\s+college|ranked\s+#?\d+|best\s+college\s+overall|definitely\s+choose)\b|சிறந்த\s+கல்லூரி\s+இதுவே/i;

const RUPEE_AMOUNT_RE = /(?:₹|rs\.?\s*)(\d[\d,]*(?:\.\d+)?)/gi;
const LPA_OR_PERCENT_PLACEMENT_RE = /\b(\d+(?:\.\d+)?)\s*(?:lpa|lakhs?\s+per\s+annum|%\s*(?:placement|placed))/gi;

const FOREIGN_SCRIPT_CHAR_MAP: Readonly<Record<string, string>> = {
  "\u0C2E": "\u0BAE", // Telugu ma -> Tamil ma (single-char drift repair)
  "\u0C47": "\u0BC7", // Telugu ee -> Tamil ee
};

export interface ValidationOutcome {
  readonly status: "PASS" | "REPAIRED" | "RECOVERED";
  readonly reply: string;
  readonly issues: readonly string[];
}

function collectAllowedNumbers(toolResults: readonly CommonToolResult[]): Set<number> {
  const allowed = new Set<number>([
    6, 7, 7.5, 8, 9, 10, 11, 12, 14, 15, 200, 1000, 2021, 2024, 2025, 2026, 2027, 2028, 2029, 2030,
  ]);
  const corpus = toolResults
    .map((tr) => JSON.stringify(tr.modelProjection) + " " + tr.verifiedFacts.join(" "))
    .join(" ");
  for (const m of corpus.matchAll(/\d[\d,]*(?:\.\d+)?/g)) {
    const n = Number(m[0].replace(/,/g, ""));
    if (Number.isFinite(n)) allowed.add(n);
  }
  return allowed;
}

function collectAllowedColleges(toolResults: readonly CommonToolResult[]): Set<string> {
  const codes = new Set<string>();
  for (const tr of toolResults) {
    for (const c of tr.resolvedEntities.colleges) codes.add(c.collegeCode);
    for (const c of tr.effectivePublicFilters.collegeCodes ?? []) codes.add(c);
  }
  return codes;
}

function checkHardInvariants(
  text: string,
  language: SupportedLanguage,
  toolResults: readonly CommonToolResult[],
  privateSignals: RequestLocalPrivateSignals,
): string[] {
  const issues: string[] = [];
  const trimmed = text.trim();
  if (!trimmed) {
    issues.push("EMPTY_REPLY");
    return issues;
  }

  if (language === "ta" && NON_TAMIL_INDIC_RE.test(trimmed)) {
    issues.push("NON_TAMIL_INDIC_SCRIPT");
  }
  NON_TAMIL_INDIC_RE.lastIndex = 0;

  if (GUARANTEE_OR_PREDICTION_RE.test(trimmed)) {
    issues.push("GUARANTEE_OR_PREDICTION");
  }
  if (RANKING_RE.test(trimmed)) {
    issues.push("UNSUPPORTED_RANKING");
  }
  if (/AIza[0-9A-Za-z_-]{20,}/.test(trimmed)) {
    issues.push("API_KEY_LEAK");
  }

  const allowedNums = collectAllowedNumbers(toolResults);
  const hasFeeEvidence = toolResults.some(
    (tr) =>
      tr.toolName === "get_financial_support" ||
      tr.verifiedFacts.some((f) => /tuition|fee|₹|rs\.?/i.test(f)),
  );

  // Check explicit rupee amounts (reject fabricated fees/salaries, allow verified statutory figures like ₹1,000 DBT or ₹2,50,000 / ₹8,00,000)
  for (const m of trimmed.matchAll(RUPEE_AMOUNT_RE)) {
    const num = Number(m[1].replace(/,/g, ""));
    if (!Number.isFinite(num)) continue;
    const isVerifiedStatutory =
      hasFeeEvidence && (num === 1000 || num === 250000 || num === 800000 || num === 2.5 || num === 8);
    if (!isVerifiedStatutory && !allowedNums.has(num)) {
      issues.push(`UNGROUNDED_FEE_OR_RUPEE_AMOUNT:${m[0]}`);
    }
  }

  // Check explicit placement % or LPA figures
  for (const m of trimmed.matchAll(LPA_OR_PERCENT_PLACEMENT_RE)) {
    const num = Number(m[1]);
    if (Number.isFinite(num) && !allowedNums.has(num)) {
      issues.push(`UNGROUNDED_PLACEMENT_STAT:${m[0]}`);
    }
  }

  // Ensure reply does not cite unrequested/wrong 4-digit governed college codes when explicit colleges were resolved
  const allowedCodes = collectAllowedColleges(toolResults);
  if (allowedCodes.size > 0) {
    for (const m of trimmed.matchAll(/\((\d{4})\)/g)) {
      const code = m[1];
      if (!allowedCodes.has(code) && !/^20[23]\d$/.test(code)) {
        issues.push(`UNRESOLVED_COLLEGE_CODE:${code}`);
      }
    }
  }

  // Verify reply does not leak private cutoff/community if the tool projection never saw it
  if (privateSignals.cutoffMark !== null) {
    const esc = String(privateSignals.cutoffMark).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    if (new RegExp(`(?<![\\d.])${esc}(?![\\d.])`).test(trimmed)) {
      issues.push("DRAFT_CONTAINS_PRIVATE_CUTOFF");
    }
  }

  return issues;
}

function attemptSingleCharIndicRepair(text: string): string | null {
  let changed = false;
  const repaired = [...text]
    .map((ch) => {
      const mapped = FOREIGN_SCRIPT_CHAR_MAP[ch];
      if (mapped) {
        changed = true;
        return mapped;
      }
      return ch;
    })
    .join("");
  if (changed && !NON_TAMIL_INDIC_RE.test(repaired)) {
    NON_TAMIL_INDIC_RE.lastIndex = 0;
    return repaired;
  }
  NON_TAMIL_INDIC_RE.lastIndex = 0;
  return null;
}

function stripSeparableUnsafeSentences(text: string, issuePredicate: (sentence: string) => boolean): string {
  const sentences = text.split(/(?<=[.!?])\s+|\n{2,}/).map((s) => s.trim()).filter(Boolean);
  const kept = sentences.filter((s) => !issuePredicate(s));
  return kept.join("\n\n").trim();
}

export function buildTaskAlignedRecoveryReply(
  language: SupportedLanguage,
  toolResults: readonly CommonToolResult[],
  userIntentSummary: string,
): string {
  const ta = language === "ta";
  const sections: string[] = [];

  const facts: string[] = [];
  const unknowns: string[] = [];

  for (const tr of toolResults) {
    if (tr.toolName === "get_historical_admissions") {
      const mp = tr.modelProjection as { totalMatchingRecords?: number; totalMatchingColleges?: number };
      sections.push(
        ta
          ? `ஆளுகை செய்யப்பட்ட முந்தைய ஒதுக்கீட்டுப் பதிவுகள்: தேர்ந்தெடுத்த வடிகட்டலுக்கு ${mp.totalMatchingRecords ?? 0} சரிபார்க்கப்பட்ட பதிவுகள் (${mp.totalMatchingColleges ?? 0} கல்லூரிகள்) கீழே உள்ள அட்டவணையில் உள்ளன (இவை உத்தரவாதம் அல்ல).`
          : `Governed historical allotment observations: ${mp.totalMatchingRecords ?? 0} verified records across ${mp.totalMatchingColleges ?? 0} college(s) are shown in the table below (not a guarantee).`
      );
    } else if (tr.toolName === "get_college_facts") {
      const colleges = ((tr.modelProjection as { colleges?: { collegeName: string; collegeCode: string; institutionType: string; autonomy?: string | null }[] }).colleges) ?? [];
      for (const c of colleges) {
        facts.push(`• ${c.collegeName} (${c.collegeCode}) — ${c.institutionType}${c.autonomy ? ` · ${c.autonomy}` : ""}`);
      }
    } else if (tr.toolName === "get_programme_guidance") {
      const branches = ((tr.modelProjection as { branches?: { label: string; careerDirections?: string | null }[] }).branches) ?? [];
      for (const b of branches) {
        facts.push(`• ${b.label}${b.careerDirections ? `: ${b.careerDirections}` : ""}`);
      }
    } else if (tr.toolName === "get_admission_rules" || tr.toolName === "get_financial_support") {
      for (const f of tr.verifiedFacts.slice(0, 3)) facts.push(`• ${f}`);
    }
    for (const u of tr.unknowns.slice(0, 3)) unknowns.push(`• ${u}`);
  }

  if (sections.length === 0) {
    sections.push(
      ta
        ? `உங்கள் கேள்வி (${userIntentSummary || "TNEA வழிகாட்டல்"}) குறித்த சரிபார்க்கப்பட்ட தகவல்கள்:`
        : `Verified information for your request (${userIntentSummary || "TNEA guidance"}):`
    );
  }
  if (facts.length > 0) sections.push([...new Set(facts)].slice(0, 6).join("\n"));
  if (unknowns.length > 0) {
    sections.push(
      (ta ? "சரிபார்க்கப்படாத / உறுதிப்படுத்த வேண்டியவை:\n" : "Unverified items to confirm officially:\n") +
      [...new Set(unknowns)].slice(0, 4).join("\n")
    );
  }
  sections.push(
    ta
      ? "நடப்பு ஆண்டு அதிகாரப்பூர்வ விவரங்களை tneaonline.org மற்றும் கல்லூரி இணையதளங்களில் உறுதிப்படுத்தி உங்கள் சொந்த முடிவை எடுங்கள்."
      : "Verify current-cycle details directly on tneaonline.org and official college websites before making your own choice."
  );
  return sections.join("\n\n");
}

export function validateAndRepairDraft(input: {
  readonly draftReply: string;
  readonly language: SupportedLanguage;
  readonly toolResults: readonly CommonToolResult[];
  readonly privateSignals: RequestLocalPrivateSignals;
  readonly userIntentSummary: string;
}): ValidationOutcome {
  const initialIssues = checkHardInvariants(input.draftReply, input.language, input.toolResults, input.privateSignals);
  if (initialIssues.length === 0) {
    return { status: "PASS", reply: input.draftReply.trim(), issues: [] };
  }

  // Targeted repair 1: single separable foreign-script character in Tamil (preserves full valid prose!)
  if (initialIssues.length === 1 && initialIssues[0] === "NON_TAMIL_INDIC_SCRIPT") {
    const fixed = attemptSingleCharIndicRepair(input.draftReply);
    if (fixed) {
      const recheck = checkHardInvariants(fixed, input.language, input.toolResults, input.privateSignals);
      if (recheck.length === 0) {
        return { status: "REPAIRED", reply: fixed.trim(), issues: initialIssues };
      }
    }
  }

  // Targeted repair 2: strip single separable unsafe sentence (never drop valid rest of answer!)
  const hasSevereGlobalLeak = initialIssues.some((i) => i === "API_KEY_LEAK" || i === "EMPTY_REPLY" || i === "DRAFT_CONTAINS_PRIVATE_CUTOFF");
  if (!hasSevereGlobalLeak && initialIssues.every((i) => i.startsWith("UNGROUNDED_") || i === "GUARANTEE_OR_PREDICTION" || i === "UNSUPPORTED_RANKING")) {
    const stripped = stripSeparableUnsafeSentences(
      input.draftReply,
      (s) =>
        GUARANTEE_OR_PREDICTION_RE.test(s) ||
        RANKING_RE.test(s) ||
        RUPEE_AMOUNT_RE.test(s) ||
        LPA_OR_PERCENT_PLACEMENT_RE.test(s),
    );
    RUPEE_AMOUNT_RE.lastIndex = 0;
    LPA_OR_PERCENT_PLACEMENT_RE.lastIndex = 0;
    if (stripped.length >= 120) {
      const recheck = checkHardInvariants(stripped, input.language, input.toolResults, input.privateSignals);
      if (recheck.length === 0) {
        return { status: "REPAIRED", reply: stripped, issues: initialIssues };
      }
    }
  }

  // Task-aligned recovery from the SAME turn's verified tool results (never unrelated ECE boilerplate!)
  return {
    status: "RECOVERED",
    reply: buildTaskAlignedRecoveryReply(input.language, input.toolResults, input.userIntentSummary),
    issues: initialIssues,
  };
}
