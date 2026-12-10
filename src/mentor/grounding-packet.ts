import {
  MAX_CONVERSATION_TURNS,
  type BoundedExplanationContext,
  type GovernedRetrievalGroundingItem,
  type MentorGroundingPacket,
  type SeparatedMentorContext,
} from "./types.ts";

const DEFAULT_TRUTH_BOUNDARY =
  "DERIVED_PROVISIONAL_ALLOTMENT_MINIMUM_MARK is historical provisional allotment minimum only, not official closing cutoff and not admission prediction.";

/**
 * Builds a minimal, question/intent-specific server-side GroundingPacket
 * from canonical IDs and governed state. Excludes unrelated colleges, full result sets,
 * full student profile, raw +2 marks, raw DB rows, and unbounded chat history.
 */
export function buildMentorGroundingPacket(
  separated: SeparatedMentorContext,
  bounded: BoundedExplanationContext,
  retrieval: {
    readonly retrievedKnowledge?: readonly GovernedRetrievalGroundingItem[];
    readonly retrievalStatus?: MentorGroundingPacket["retrievalStatus"];
  } = {}
): MentorGroundingPacket {
  const { governedWorkspace, temporaryConversation, explicitPreferences } = separated;

  return {
    schemaVersion: "m8.t04.v1",
    topicId: temporaryConversation.topicId,
    language: bounded.language,
    selectedEntities: bounded.selected_evidence,
    provenanceRecords: governedWorkspace.historicalEvidenceRefs,
    canonicalGuidance: bounded.relevant_reviewed_guidance,
    truthBoundary: DEFAULT_TRUTH_BOUNDARY,
    recentRelevantTurns: temporaryConversation.recentTurns.slice(-MAX_CONVERSATION_TURNS * 2),
    explicitPreferences,
    shortlistIdsInOrder: governedWorkspace.shortlistIdsInOrder,
    ...(retrieval.retrievedKnowledge && retrieval.retrievedKnowledge.length > 0
      ? { retrievedKnowledge: retrieval.retrievedKnowledge }
      : {}),
    retrievalStatus: retrieval.retrievalStatus ?? "NOT_INVOKED",
    turnState: {
      turnNumber: Math.min(temporaryConversation.maxTurns ?? MAX_CONVERSATION_TURNS, temporaryConversation.turnCount + 1),
      maxTurns: temporaryConversation.maxTurns ?? MAX_CONVERSATION_TURNS,
    },
  };
}
