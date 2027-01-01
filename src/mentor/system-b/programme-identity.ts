import { detectM9EducationalBranchCodes, detectM9ExplicitProgrammeCodes } from "../m9-handoff.ts";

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

export function extractGovernedTurnProgrammeCodes(rawQuestion: string): string[] {
  const edu = detectM9EducationalBranchCodes(rawQuestion);
  const explicit = detectM9ExplicitProgrammeCodes(rawQuestion);
  // Prefer edu matches when present because they avoid spurious dual-code expansion
  // (e.g. "Computer Science" -> ["CS"] instead of ["CS", "TS"] unless explicitly asked).
  const combined = edu.length > 0 ? edu : explicit;
  return uniqueSorted(combined);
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
    (input.toolName !== "get_programme_guidance" && input.toolName !== "get_historical_admissions")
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
  const explicitSet = new Set(explicitTurn);
  // Allow governed explicit programme expansion variants (e.g. CS + TS when user says "Computer Science")
  const explicitBroadSet = new Set([
    ...explicitTurn,
    ...uniqueSorted(detectM9ExplicitProgrammeCodes(input.rawQuestion)),
  ]);

  const replacedPlannerCodes = proposed.filter((c) => !explicitBroadSet.has(c));
  const addedMissingCodes = explicitTurn.filter((c) => !proposed.includes(c));

  // If the planner already included EVERY explicitly detected governed programme code,
  // never strip additional planner-proposed codes (e.g. aliases like "AD" or "Production"
  // that the alias detector may not have matched separately).
  if (addedMissingCodes.length === 0) {
    return {
      branchCodes: proposed,
      explicitTurnBranchCodes: explicitTurn,
      replacedPlannerCodes: [],
      addedMissingCodes: [],
    };
  }

  // Planner omitted >=1 explicitly named programme code (substitution signal!):
  // Keep explicit governed codes plus any proposed code actually referenced as a token
  // in the student's question; drop ungrounded silent substitutions (e.g. PE for PR, EC/EI for BT).
  const isCodeMentioned = (code: string): boolean =>
    new RegExp(`(?<![A-Za-z0-9])${code}(?![A-Za-z0-9])`, "i").test(input.rawQuestion);

  const keptProposed = proposed.filter((c) => explicitBroadSet.has(c) || isCodeMentioned(c));
  const dropped = proposed.filter((c) => !keptProposed.includes(c));
  return {
    branchCodes: uniqueSorted([...keptProposed, ...explicitTurn]),
    explicitTurnBranchCodes: explicitTurn,
    replacedPlannerCodes: dropped,
    addedMissingCodes,
  };
}
