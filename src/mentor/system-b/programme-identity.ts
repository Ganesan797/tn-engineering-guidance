import {
  detectM9EducationalBranchCodes,
  detectM9ExplicitProgrammeCodes,
  formatM9BranchLabel,
} from "../m9-handoff.ts";

/**
 * M3.5-E Phase 2A — Authoritative Programme Identity Reconciliation.
 * Reuses governed alias detection (`detectM9EducationalBranchCodes` +
 * `detectM9ExplicitProgrammeCodes`) from `src/mentor/m9-handoff.ts` with zero
 * benchmark-specific hardcodes.
 *
 * Invariants:
 * - When the student explicitly names governed programme(s) in the current turn
 *   (e.g. "Production Engineering", "Biotechnology"), planner-proposed codes
 *   that silently substitute unrelated programmes (e.g. "PE" Petroleum or "EC"/"EI")
 *   are removed and replaced with the governed resolved programme identities.
 * - On anaphoric follow-ups without explicit new programme names, validated
 *   prior-turn programme identities stay untouched.
 * - Related/suggested programmes are never merged into directly requested codes.
 */
export interface ProgrammeReconciliationOutcome {
  readonly branchCodes: string[];
  readonly explicitTurnBranchCodes: string[];
  readonly replacedPlannerCodes: string[];
  readonly addedMissingCodes: string[];
}

function uniqueSorted(codes: readonly string[]): string[] {
  return [...new Set(codes.map((c) => c.trim().toUpperCase()).filter((c) => /^[A-Z0-9]{2,4}$/.test(c)))].sort();
}

export function stripReplacedProgrammeMentions(rawQuestion: string): string {
  // Handle "instead of X[, ] Y", "X ku badhila Y", "X-க்கு பதிலா Y", "change from X to Y"
  const mEn = rawQuestion.match(/instead\s+of\s+[^,.;]+(?:,\s*|\s+show\s+|\s+check\s+|\s+view\s+|\s+give\s+)(.+)$/i);
  if (mEn?.[1]) return mEn[1];
  const mTa = rawQuestion.match(/(?:badhila|badila|bathila|பதிலாக|பதிலா)\s+(.+)$/i);
  if (mTa?.[1]) return mTa[1];
  const mFrom = rawQuestion.match(/\bfrom\s+[^,.;]+\s+to\s+(.+)$/i);
  if (mFrom?.[1]) return mFrom[1];
  return rawQuestion;
}

export function extractGovernedTurnProgrammeCodes(rawQuestion: string): string[] {
  const scoped = stripReplacedProgrammeMentions(rawQuestion);
  const edu = detectM9EducationalBranchCodes(scoped);
  const explicit = detectM9ExplicitProgrammeCodes(scoped);
  // Prefer edu matches when present because they avoid spurious dual-code expansion
  // (e.g. "Computer Science" -> ["CS"] instead of ["CS", "TS"] unless explicitly asked).
  const combined = edu.length > 0 ? edu : explicit;
  return uniqueSorted(combined);
}

const GENERIC_LABEL_WORDS = new Set([
  "engineering", "technology", "science", "sciences", "computer", "systems",
  "and", "the", "for", "with", "branch", "course", "degree", "programme",
  "regular", "aided", "supporting", "self", "honours", "general",
]);

function extractLabelWords(code: string): string[] {
  const label = formatM9BranchLabel(code, "en").toLowerCase();
  return label
    .replace(/\([^)]*\)/g, " ")
    .split(/[^a-z]+/)
    .filter((w) => w.length >= 4 && !GENERIC_LABEL_WORDS.has(w));
}

function isProgrammeCodeNamedInText(
  code: string,
  text: string,
  alreadyClaimedWords: ReadonlySet<string>,
): boolean {
  if (new RegExp(`(?<![A-Za-z0-9])${code}(?![A-Za-z0-9])`, "i").test(text)) return true;
  const lower = text.toLowerCase();
  return extractLabelWords(code).some(
    (w) => !alreadyClaimedWords.has(w) && new RegExp(`\\b${w}\\b`, "i").test(lower),
  );
}

export function reconcileToolBranchCodes(input: {
  readonly toolName: string;
  readonly rawQuestion: string;
  readonly proposedBranchCodes: readonly string[];
  readonly resolvedBranchCodesFromPass1?: readonly string[];
  readonly isTopicReset?: boolean;
}): ProgrammeReconciliationOutcome {
  const proposed = uniqueSorted(input.proposedBranchCodes);
  const explicitTurn = extractGovernedTurnProgrammeCodes(input.rawQuestion);
  const resolvedPass1 = uniqueSorted(input.resolvedBranchCodesFromPass1 ?? []);

  // Only override when the student's current message explicitly names governed programmes
  // AND this is a programme-scoped tool (get_programme_guidance or get_historical_admissions).
  if (
    explicitTurn.length === 0 ||
    (input.toolName !== "get_programme_guidance" &&
      input.toolName !== "get_historical_admissions" &&
      input.toolName !== "list_colleges_by_programme")
  ) {
    return {
      branchCodes: proposed.length > 0 ? proposed : resolvedPass1,
      explicitTurnBranchCodes: explicitTurn,
      replacedPlannerCodes: [],
      addedMissingCodes: [],
    };
  }

  // On get_historical_admissions, only reconcile when the planner proposed branchCodes
  // OR when no explicit historical branch switch is cleared/omitted on a pure filter turn.
  // Note: If the student explicitly named e.g. "Biotechnology" or "Production Engineering"
  // in this turn, ALWAYS enforce exact governed identity (removing silent substitutions!).
  const scopedQuestion = stripReplacedProgrammeMentions(input.rawQuestion);
  const explicitSet = new Set(explicitTurn);
  const alreadyClaimedWords = new Set(explicitTurn.flatMap(extractLabelWords));

  // SE-02-C Checkpoint 1: Strict discipline identity integrity.
  // Keep proposed codes ONLY if they are in the governed explicit turn match OR
  // their code token / an unclaimed distinctive governed programme-name word
  // (e.g. "production" for PR beside "aeronautical" for AE) appears in the scoped question.
  // Blocks silent expansions/substitutions (TS beside CS, MF/MS beside ME, PE for PR, EI beside MD/BT).
  const keptProposed = proposed.filter(
    (c) => explicitSet.has(c) || isProgrammeCodeNamedInText(c, scopedQuestion, alreadyClaimedWords),
  );
  const dropped = proposed.filter((c) => !keptProposed.includes(c));
  const addedMissingCodes = explicitTurn.filter((c) => !proposed.includes(c));

  if (dropped.length === 0 && addedMissingCodes.length === 0) {
    return {
      branchCodes: proposed,
      explicitTurnBranchCodes: explicitTurn,
      replacedPlannerCodes: [],
      addedMissingCodes: [],
    };
  }

  return {
    branchCodes: uniqueSorted([...keptProposed, ...explicitTurn]),
    explicitTurnBranchCodes: explicitTurn,
    replacedPlannerCodes: dropped,
    addedMissingCodes,
  };
}
