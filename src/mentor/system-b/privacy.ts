import type { CommunityCategory } from "../../m5/types.ts";
import { scrubSensitiveInputsForLlm } from "../adaptive-orchestration.ts";
import type { AcademicEligibilityContext, RequestLocalPrivateSignals } from "./types.ts";

const COMMUNITY_TOKEN_RE = /\b(OC|BC|BCM|MBC|DNC|SC|SCA|ST)\b/i;
const COMM_ALT = "(?:OC|BC|BCM|MBC|DNC|SC|SCA|ST)";

/**
 * Matches a cutoff/mark token (50–200, optionally decimal) in natural EN/TA/Tanglish phrasing
 * across punctuation (commas, slashes, hyphens, colons, semicolons, parentheses, spaces),
 * while ignoring 4-digit years, 4-digit college codes, or Class 6–12 numbers.
 */
const EXPLICIT_CUTOFF_RES: readonly RegExp[] = [
  // Label before number: "cutoff is 198", "cut-off: 172.5", "கட்-ஆஃப்: 185", "marks = 191.25"
  /(?:cutoff|cut-off|score[d]?|mark[s]?|கட்-?\s*ஆஃப்|மதிப்பெண்)\s*(?:is|was|[:=\-,;\/])?\s*(\d{2,3}(?:\.\d{1,2})?)(?![\d.])/i,
  // Number before label/community with optional punctuation: "198, BC", "198.5/MBC", "198 - cutoff", "198 கட்-ஆஃப்"
  new RegExp(`(?:^|[^\\d.])(\\d{2,3}(?:\\.\\d{1,2})?)\\s*[,;:\\-/()]*\\s*(?:cutoff|cut-off|marks?|கட்-?\\s*ஆஃப்|மதிப்பெண்|${COMM_ALT})(?=$|[^A-Za-z0-9])`, "i"),
  // Community before number with optional punctuation: "BC, 198", "MBC - 172.5", "SC 169"
  new RegExp(`\\b${COMM_ALT}\\s*[,;:\\-/()]*\\s*(\\d{2,3}(?:\\.\\d{1,2})?)(?![\\d.])`, "i"),
];

const STANDALONE_CUTOFF_RE = /\b(1\d{2}(?:\.\d{1,2})?|200(?:\.0{1,2})?|[7-9]\d(?:\.\d{1,2})?)\s*\?/;

const PHONE_RE = /(?:\+91[-\s]?)?[6-9]\d{9}\b/g;
const EMAIL_RE = /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi;
const AADHAAR_RE = /\b\d{4}[-\s]?\d{4}[-\s]?\d{4}\b/g;

// Tracks original cutoff literal tokens too (e.g. "198.0", "172.50") alongside numeric cutoffMark.
function findCutoffCandidate(text: string): { readonly value: number; readonly raw: string } | null {
  for (const re of EXPLICIT_CUTOFF_RES) {
    const m = text.match(re);
    if (!m || !m[1]) continue;
    const raw = m[1];
    const val = Number(raw);
    if (Number.isFinite(val) && val >= 50 && val <= 200) {
      return { value: val, raw };
    }
  }
  const saMatch = text.match(STANDALONE_CUTOFF_RE);
  if (saMatch && saMatch[1]) {
    const val = Number(saMatch[1]);
    if (Number.isFinite(val) && val >= 50 && val <= 200) {
      return { value: val, raw: saMatch[1] };
    }
  }
  return null;
}

export function extractRequestLocalPrivateSignals(rawQuestion: string): RequestLocalPrivateSignals {
  const text = String(rawQuestion ?? "").trim();
  const commMatch = text.match(COMMUNITY_TOKEN_RE);
  const community = commMatch ? (commMatch[1].toUpperCase() as CommunityCategory) : null;

  const foundCutoff = findCutoffCandidate(text);
  const cutoffMark = foundCutoff ? foundCutoff.value : null;

  return {
    cutoffMark,
    community,
    suppliedInCurrentTurn: cutoffMark !== null || community !== null,
  };
}

export function scrubQuestionForModel(
  rawQuestion: string,
  privateSignals: RequestLocalPrivateSignals,
): string {
  const raw = String(rawQuestion ?? "");
  let scrubbed = scrubSensitiveInputsForLlm(raw).scrubbedText;

  scrubbed = scrubbed.replace(PHONE_RE, "[PHONE_REDACTED]");
  scrubbed = scrubbed.replace(EMAIL_RE, "[EMAIL_REDACTED]");
  scrubbed = scrubbed.replace(AADHAAR_RE, "[ID_REDACTED]");

  if (privateSignals.cutoffMark !== null) {
    const exactMatch = findCutoffCandidate(raw);
    if (exactMatch && exactMatch.raw !== String(privateSignals.cutoffMark)) {
      const escRaw = exactMatch.raw.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      scrubbed = scrubbed.replace(new RegExp(`(?<![\\d.])${escRaw}(?![\\d.])`, "g"), "[CUTOFF_LOCAL]");
    }
    const escaped = String(privateSignals.cutoffMark).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    // Match numeric cutoff even with trailing decimal zeros ("198", "198.0", "198.00") while leaving 4-digit years/codes intact
    const zeroTail = String(privateSignals.cutoffMark).includes(".") ? "0*" : "(?:\\.0{1,2})?";
    scrubbed = scrubbed.replace(new RegExp(`(?<![\\d.])${escaped}${zeroTail}(?![\\d.])`, "g"), "[CUTOFF_LOCAL]");
  }
  if (privateSignals.community !== null) {
    scrubbed = scrubbed.replace(new RegExp(`\\b${privateSignals.community}\\b`, "gi"), "[COMMUNITY_LOCAL]");
  }

  // Second pass to catch bare community codes paired with admission phrasing or punctuation
  scrubbed = scrubbed.replace(/\b(OC|BC|BCM|MBC|DNC|SC|SCA|ST)\b(?=\s*(?:category|community|quota|cutoff|mark|\?|$|,|;|\/|\.))/gi, "[COMMUNITY_LOCAL]");

  return scrubbed.replace(/\s+/g, " ").trim();
}

export function verifyOutboundPrivacy(
  outboundPayloadText: string,
  privateSignals: RequestLocalPrivateSignals,
): { readonly ok: boolean; readonly reasons: readonly string[] } {
  const reasons: string[] = [];
  if (privateSignals.cutoffMark !== null) {
    const escaped = String(privateSignals.cutoffMark).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    // Ignore 4-digit years / college codes by checking non-digit/dot boundaries
    if (new RegExp(`(?<![\\d.])${escaped}(?![\\d.])`).test(outboundPayloadText)) {
      reasons.push(`LEAKED_CUTOFF_MARK:${privateSignals.cutoffMark}`);
    }
  }
  if (privateSignals.community !== null) {
    // Only flag community token when it looks like a standalone community label, not a word substring
    if (new RegExp(`(?:^|[^A-Za-z])${privateSignals.community}(?:[^A-Za-z]|$)`).test(outboundPayloadText)) {
      reasons.push(`LEAKED_COMMUNITY:${privateSignals.community}`);
    }
  }
  if (/AIza[0-9A-Za-z_-]{20,}/.test(outboundPayloadText)) {
    reasons.push("LEAKED_API_KEY");
  }
  return { ok: reasons.length === 0, reasons };
}

/**
 * Verifies the serialized sanitizedEvidence array before sending it to Stage-3 generation.
 * Enforces the exact same strict cutoff-mark and API-key checks across ALL tools and the
 * exact same strict community check across ALL non-policy tools/fields.
 * For static governed policy units returned by `get_admission_rules` and
 * `get_financial_support` ONLY, multi-category statutory enumerations (e.g.
 * "BC/MBC/DNC Post-Matric scholarships" or "SC/SCA/ST") are public policy text,
 * NOT a leaked student community attribute.
 */
const STATUTORY_POLICY_ENUM_RE =
  /\b(?:(?:OC|BC|BCM|MBC|DNC|SC|SCA|ST)\s*(?:\/|,|&|and|மற்றும்)\s*)+(?:OC|BC|BCM|MBC|DNC|SC|SCA|ST)\b/gi;

export function verifyOutboundEvidencePrivacy(
  sanitizedEvidence: readonly { readonly toolName: string; readonly [k: string]: unknown }[],
  privateSignals: RequestLocalPrivateSignals,
): { readonly ok: boolean; readonly reasons: readonly string[] } {
  const reasons = new Set<string>();
  const POLICY_TOOLS = new Set(["get_admission_rules", "get_financial_support"]);

  for (const entry of sanitizedEvidence) {
    const raw = JSON.stringify(entry);
    // API key and personal cutoff mark are strictly forbidden everywhere.
    if (/AIza[0-9A-Za-z_-]{20,}/.test(raw)) {
      reasons.add("LEAKED_API_KEY");
    }
    if (privateSignals.cutoffMark !== null) {
      const escaped = String(privateSignals.cutoffMark).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      if (new RegExp(`(?<![\\d.])${escaped}(?![\\d.])`).test(raw)) {
        reasons.add(`LEAKED_CUTOFF_MARK:${privateSignals.cutoffMark}`);
      }
    }
    if (privateSignals.community !== null) {
      // Mask ONLY multi-category statutory scheme enumerations inside governed policy tools.
      const checkText = POLICY_TOOLS.has(entry.toolName)
        ? raw.replace(STATUTORY_POLICY_ENUM_RE, "[STATUTORY_POLICY_CATEGORIES]")
        : raw;
      if (new RegExp(`(?:^|[^A-Za-z])${privateSignals.community}(?:[^A-Za-z]|$)`).test(checkText)) {
        reasons.add(`LEAKED_COMMUNITY:${privateSignals.community}`);
      }
    }
  }
  return { ok: reasons.size === 0, reasons: [...reasons] };
}

export function detectLocalAcademicStream(question: string): AcademicEligibilityContext | null {
  const q = String(question ?? "");
  if (/\b(?:commerce|accountancy|arts\s+group|history\s+group)\b|வணிகவியல்|கணக்குப்பதிவியல்/i.test(q) &&
      /\b(?:no\s+math|without\s+math|no\s+physics|math[s]?\s*illa)\b|கணிதம்\s*இல்லை|இயற்பியல்\s*இல்லை|இல்லை/i.test(q)) {
    return "COMMERCE_ARTS";
  }
  if (/\b(?:bio(?:logy)?)\b|உயிரியல்/i.test(q) &&
      /\b(?:no\s+math|without\s+math|math[s]?\s*(?:illa|illai|not\s+taken)|didn'?t\s+take\s+math|pure\s+science)\b|கணிதம்\s*(?:இல்லை|இல்லாமல்|படிக்கவில்லை)/i.test(q)) {
    return "BIO_NO_MATH";
  }
  if (/\b(?:completed|finished|did)\s+(?:my\s+)?diploma\b|டிப்ளமோ\s*(?:முடிச்சேன்|முடித்துள்ளேன்)/i.test(q) &&
      !/\b(?:not|no|never|without|didn'?t|haven'?t|illa|illai|ille|illen)\b|\b(?:mudik+|mudich+|finish|complet)\w*(?:a?la|a?lai|ille|illen|illai)\b|முடிக்கவில்லை|முடிக்கல/i.test(q)) {
    return "DIPLOMA";
  }
  if (/\b(?:12th|hsc)\s*(?:maths|math|mpc|computer\s+science|bio[- ]?maths?)\b|கணித[ம்]?\s*(?:குழு|பிரிவு)|12[- ]?(?:ஆம்|ம்)\s*வகுப்பு\s*கணிதம்/i.test(q)) {
    return "MATHS_SCIENCE";
  }
  return null;
}

export function redactSecrets(text: string): string {
  return String(text ?? "").replace(/AIza[0-9A-Za-z_-]{20,}/g, "[REDACTED_API_KEY]");
}
