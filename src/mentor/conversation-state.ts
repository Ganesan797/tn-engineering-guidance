import {
  MAX_CONVERSATION_TURNS,
  type AllowedMentorPage,
  type BoundedExplanationContext,
  type ConversationTurnRecord,
  type MentorIntent,
  type MentorProvenanceRecord,
  type MentorRequest,
  type MentorResponseStatus,
  type MentorTopicId,
  type MentorWorkspaceContext,
  type SeparatedMentorContext,
  type StudentPreferenceContext,
  type TemporaryConversationState,
} from "./types.ts";
import { HISTORICAL_OBSERVATIONS } from "../m5/historical-data.ts";

const VALID_PAGES = new Set<AllowedMentorPage>([
  "guidance",
  "colleges",
  "shortlist",
  "choice-planner",
  "cutoff-calculator",
  "counselling-guide",
]);

/**
 * Deterministic workspace revision string used to detect stale conversation state
 * whenever year, round, quota, community, filters, selected college/branch, or shortlist change.
 */
export function computeWorkspaceRevision(input: {
  activeYear: number;
  round: string;
  quota: string;
  community: string;
  selectedCollegeCode: string | null;
  selectedBranchCode: string | null;
  activeFilters?: { district?: string; branch?: string; type?: string };
  shortlistIdsInOrder?: readonly string[];
}): string {
  const filters = input.activeFilters ?? {};
  const parts = [
    String(input.activeYear),
    input.round,
    input.quota,
    input.community,
    input.selectedCollegeCode ?? "-",
    input.selectedBranchCode ?? "-",
    filters.district ?? "-",
    filters.branch ?? "-",
    filters.type ?? "-",
    (input.shortlistIdsInOrder ?? []).join(","),
  ];
  return parts.join("|");
}

export function classifyMentorTopic(
  question: string,
  intent?: MentorIntent
): MentorTopicId {
  const q = question.toLowerCase();
  if (/autonomous|constituent|government\s+college|aided|self[- ]financing|அரசு\s*கல்லூரி|தன்னாட்சி/.test(q)) {
    return "COLLEGE_TYPE";
  }
  if (/schedule|date|dates|when\s+will|deadline|எப்போது|தேதி|தொடங்கும்/.test(q)) {
    return "OFFICIAL_SCHEDULE";
  }
  if (/counselling|choice\s*filling|upward|random\s*number|tfc|கலந்தாய்வு|மேல்நோக்கிய/.test(q)) {
    return "COUNSELLING_PROCESS";
  }
  if (intent === "EXPLAIN_SHORTLIST" || /shortlist|choice\s*list|my\s*list|பட்டியல்|விருப்ப/.test(q)) {
    return "SHORTLIST";
  }
  if (intent === "EXPLAIN_CUTOFF_RECORD" || /cutoff|cut-off|mark|கட்-ஆஃப்|மதிப்பெண்/.test(q)) {
    return "CUTOFF_EXPLANATION";
  }
  if (/branch|ece|cse|eee|mech|department|படிப்பு|துறை/.test(q)) {
    return "BRANCH_EXPLORATION";
  }
  if (intent === "EXPLAIN_SELECTED_RESULT" || intent === "COMPARE_SELECTED_OPTIONS" || /college|கல்லூரி/.test(q)) {
    return "COLLEGE_EXPLORATION";
  }
  return "GENERAL_ENGINEERING_AWARENESS";
}

export function buildMentorWorkspaceContext(
  request: MentorRequest,
  bounded: BoundedExplanationContext
): MentorWorkspaceContext {
  const availableYears = HISTORICAL_OBSERVATIONS.getAvailableYears();
  const requestedYear = request.year;
  const yearAvailable = requestedYear === undefined ? true : availableYears.includes(requestedYear);
  const activeYear = requestedYear ?? bounded.historical_year;

  const firstEvidence = bounded.selected_evidence[0] ?? null;
  const selectedCollegeCode = firstEvidence?.collegeCode ?? null;
  const selectedBranchCode = firstEvidence?.programmeCode ?? null;
  const shortlistIdsInOrder = bounded.shortlist_items_selected_by_student.slice();

  const activePage: AllowedMentorPage =
    request.activePage && VALID_PAGES.has(request.activePage) ? request.activePage : "guidance";

  const historicalEvidenceRefs: MentorProvenanceRecord[] = yearAvailable
    ? bounded.selected_evidence.map((ev) => ({
        evidenceRefId: `${ev.contextId}@${ev.year}:${ev.round}:${ev.quota}:${ev.community}`,
        sourceType: "DOTE_ALLOTMENT_CSV",
        sourceId: ev.contextId,
        collegeCode: ev.collegeCode,
        collegeName: ev.collegeName,
        institutionType: ev.institutionType,
        branchId: ev.programmeCode,
        branchName: ev.programmeName,
        year: ev.year,
        round: ev.round,
        quota: ev.quota,
        community: ev.community,
        evidenceType: "DERIVED_PROVISIONAL_ALLOTMENT_MINIMUM_MARK",
        isOfficialClosingCutoff: false,
        evidenceStatus: ev.evidenceState,
        reviewedCanonical: true,
        sourceLocator: ev.sourceLocator,
      }))
    : [];

  const evidenceState: MentorWorkspaceContext["evidenceState"] = !yearAvailable
    ? "UNSUPPORTED_YEAR"
    : bounded.evidence_state;

  const workspaceRevision = computeWorkspaceRevision({
    activeYear,
    round: bounded.historical_round,
    quota: bounded.quota_context,
    community: firstEvidence?.community ?? request.community ?? "OC",
    selectedCollegeCode,
    selectedBranchCode,
    activeFilters: request.activeFilters,
    shortlistIdsInOrder,
  });

  return {
    schemaVersion: "m8.t04.v1",
    activePage,
    selectedCollegeCode,
    selectedInstitutionType: firstEvidence?.institutionType ?? null,
    selectedBranchCode,
    activeYear,
    yearAvailable,
    round: bounded.historical_round,
    community: firstEvidence?.community ?? request.community ?? "OC",
    quota: bounded.quota_context,
    evidenceState,
    historicalEvidenceRefs,
    activeFilters: request.activeFilters ?? {},
    shortlistIdsInOrder,
    workspaceRevision,
  };
}

export function sanitizeExplicitPreferences(
  prefs?: StudentPreferenceContext
): StudentPreferenceContext {
  if (!prefs) return {};
  return {
    ...(prefs.preferredDistrict ? { preferredDistrict: String(prefs.preferredDistrict).trim().slice(0, 60) } : {}),
    ...(prefs.branchInterest ? { branchInterest: String(prefs.branchInterest).trim().slice(0, 60) } : {}),
    ...(prefs.collegeType ? { collegeType: String(prefs.collegeType).trim().slice(0, 40) } : {}),
    ...(prefs.familyLocationConstraint
      ? { familyLocationConstraint: String(prefs.familyLocationConstraint).trim().slice(0, 80) }
      : {}),
  };
}

export function updateTemporaryConversationState(input: {
  prior?: TemporaryConversationState;
  nextTopicId: MentorTopicId;
  currentWorkspaceRevision: string;
  resetRequested?: boolean;
}): TemporaryConversationState {
  const { prior, nextTopicId, currentWorkspaceRevision, resetRequested } = input;
  if (!prior || resetRequested) {
    return {
      topicId: nextTopicId,
      turnCount: 0,
      recentTurns: [],
      clarificationState: "NONE",
      compactSummary: null,
      workspaceRevision: currentWorkspaceRevision,
      stale: false,
      resetTriggered: Boolean(resetRequested),
    };
  }

  const topicChanged = prior.topicId !== nextTopicId;
  const workspaceChanged = prior.workspaceRevision !== currentWorkspaceRevision;

  if (topicChanged || workspaceChanged) {
    return {
      topicId: nextTopicId,
      turnCount: 0,
      recentTurns: [],
      clarificationState: "NONE",
      compactSummary: null,
      workspaceRevision: currentWorkspaceRevision,
      stale: workspaceChanged,
      resetTriggered: true,
    };
  }

  return {
    ...prior,
    stale: false,
    resetTriggered: false,
  };
}

export function appendConversationTurn(
  state: TemporaryConversationState,
  studentText: string,
  mentorText: string,
  status: MentorResponseStatus
): TemporaryConversationState {
  const nextTurnCount = Math.min(MAX_CONVERSATION_TURNS, state.turnCount + 1);
  const nextTurns: ConversationTurnRecord[] = [
    ...state.recentTurns,
    { role: "student" as const, text: studentText, status },
    { role: "mentor" as const, text: mentorText, status },
  ].slice(-MAX_CONVERSATION_TURNS * 2);

  const clarificationState: TemporaryConversationState["clarificationState"] =
    nextTurnCount >= MAX_CONVERSATION_TURNS
      ? "TURN_LIMIT_REACHED"
      : status === "CLARIFICATION_REQUIRED"
      ? "AWAITING_SELECTION"
      : "NONE";

  return {
    ...state,
    turnCount: nextTurnCount,
    recentTurns: nextTurns,
    clarificationState,
    compactSummary: mentorText.slice(0, 140),
  };
}

export function buildSeparatedMentorContext(
  request: MentorRequest,
  bounded: BoundedExplanationContext,
  question: string
): SeparatedMentorContext {
  const governedWorkspace = buildMentorWorkspaceContext(request, bounded);
  const nextTopicId = classifyMentorTopic(question, request.intent);
  const temporaryConversation = updateTemporaryConversationState({
    prior: request.conversationState,
    nextTopicId,
    currentWorkspaceRevision: governedWorkspace.workspaceRevision,
    resetRequested: request.resetTopic,
  });
  const explicitPreferences = sanitizeExplicitPreferences(request.explicitPreferences);
  return {
    governedWorkspace,
    temporaryConversation,
    explicitPreferences,
  };
}
