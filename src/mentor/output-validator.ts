import { HISTORICAL_OBSERVATIONS } from "../m5/historical-data.ts";
import { MAX_RESPONSE_LENGTH, type LlmContextPayload } from "./types.ts";

export class UnsafeModelOutputError extends Error {
  constructor(message = "Model output failed post-generation safety validation") {
    super(message);
    this.name = "UnsafeModelOutputError";
  }
}

const UNSAFE_OUTPUT_PATTERNS: readonly RegExp[] = [
  /\b(safe\s+college|target\s+college|dream\s+college|guaranteed\s+admission|sure\s+seat|\d+%\s*chance|will\s+definitely\s+get|i\s+recommend\s+(?:this|choosing|joining)|you\s+should\s+choose)\b/i,
  /(பாதுகாப்பான\s*கல்லூரி|உறுதியாக\s*கிடைக்கும்|சேர்க்கை\s*உத்தரவாதம்|இதைத்\s*தேர்ந்தெடுக்கவும்)/i,
];

const UNSUPPORTED_FACT_CLAIM_RE =
  /(?:\b(?:hostel|tuition)\s+fee\s*(?:is|of|:)\s*(?:₹|rs\.?|inr)?\s*\d+|\b\d+%\s*placement|\b(?:average|highest)\s+package\s*(?:is|of|:)\s*(?:₹|rs\.?)?\s*\d+)/i;

const MISLABELED_CUTOFF_RE = /\bofficial\s+closing\s+cutoff\b/i;
const NEGATED_MISLABEL_RE = /\bnot\s+(?:an?\s+)?official\s+closing\s+cutoff\b/i;

const CANONICAL_DECIMALS_OR_TOTALS = new Set([7.5, 200]);

function getGovernedYearStrings(): Set<string> {
  return new Set(HISTORICAL_OBSERVATIONS.getAvailableYears().map((y) => String(y)));
}

/**
 * Provider-independent post-generation validator checking:
 * 1) Non-empty & length <= MAX_RESPONSE_LENGTH
 * 2) Policy / prediction / ranking prohibition
 * 3) Entity fidelity: any cited college code must belong to supplied selected_offerings
 * 4) Numeric fidelity: any cited mark/decimal/3-digit score must match supplied observed_marks or canonical constants
 */
export function validateLlmReply(rawText: string, payload?: LlmContextPayload): string {
  const cleaned = rawText.replace(/\s+/g, " ").trim();
  if (!cleaned) {
    throw new UnsafeModelOutputError("Empty model reply");
  }
  if (UNSAFE_OUTPUT_PATTERNS.some((re) => re.test(cleaned))) {
    throw new UnsafeModelOutputError("Generated text contained prohibited prediction/ranking wording");
  }
  if (UNSUPPORTED_FACT_CLAIM_RE.test(cleaned)) {
    throw new UnsafeModelOutputError("Generated text contained unintroduced fee/placement claim");
  }
  if (MISLABELED_CUTOFF_RE.test(cleaned) && !NEGATED_MISLABEL_RE.test(cleaned)) {
    throw new UnsafeModelOutputError("Generated text relabeled historical minimum mark as official closing cutoff");
  }

  if (payload) {
    const governedYears = getGovernedYearStrings();
    const allowedCodes = new Set<string>();
    const allowedMarks: number[] = [];

    for (const off of payload.selected_offerings) {
      const normalized = String(parseInt(off.college_code, 10));
      allowedCodes.add(off.college_code);
      allowedCodes.add(normalized);
      allowedCodes.add(normalized.padStart(4, "0"));

      for (const mark of Object.values(off.observed_marks)) {
        if (mark !== null && Number.isFinite(mark)) {
          allowedMarks.push(mark);
        }
      }
    }

    // Check 1 (College Codes):
    // a) Any standalone 4-digit number that is not a governed year
    const fourDigitMatches = cleaned.match(/\b\d{4}\b/g) ?? [];
    for (const token of fourDigitMatches) {
      if (governedYears.has(token)) continue;
      if (!allowedCodes.has(token)) {
        throw new UnsafeModelOutputError(`Entity mismatch: ungrounded 4-digit code ${token}`);
      }
    }

    // b) Explicit parenthesized or "college/code <1-4 digits>" citations (catches short codes like 1, 4, 2006)
    const explicitCodeRegex = /(?:college\s*(?:code)?\s*#?\s*|code\s*#?\s*|\()(\d{1,4})\b/gi;
    let codeMatch: RegExpExecArray | null;
    while ((codeMatch = explicitCodeRegex.exec(cleaned)) !== null) {
      const num = codeMatch[1];
      if (governedYears.has(num) || num === "200") continue;
      const normalized = String(parseInt(num, 10));
      if (!allowedCodes.has(num) && !allowedCodes.has(normalized)) {
        throw new UnsafeModelOutputError(`Entity mismatch: ungrounded college code ${num}`);
      }
    }

    // Check 2 (Cutoff / Mark Numbers):
    // Any decimal mark (e.g. 186.50, 198.5) or 3-digit score (100-200) must match supplied marks or canonical constants
    const numericMatches = cleaned.match(/\b\d{2,3}\.\d{1,2}\b|\b(?:1\d{2}|200)\b/g) ?? [];
    for (const numStr of numericMatches) {
      const val = Number(numStr);
      if (!Number.isFinite(val)) continue;
      if (CANONICAL_DECIMALS_OR_TOTALS.has(val)) continue;
      const matchesSupplied = allowedMarks.some((m) => Math.abs(m - val) < 0.005);
      if (!matchesSupplied) {
        throw new UnsafeModelOutputError(`Numeric fidelity mismatch: ungrounded mark ${numStr}`);
      }
    }
  }

  return cleaned.length <= MAX_RESPONSE_LENGTH ? cleaned : cleaned.slice(0, MAX_RESPONSE_LENGTH - 1) + "…";
}
