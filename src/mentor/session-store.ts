import {
  MAX_CONVERSATION_TURNS,
  type ConversationTurnRecord,
  type MentorResponseStatus,
  type MentorTopicId,
  type TemporaryConversationState,
} from "./types.ts";

export interface ServerSessionRecord {
  readonly sessionId: string;
  readonly topicId: MentorTopicId;
  readonly turnCount: number;
  readonly recentTurns: readonly ConversationTurnRecord[];
  readonly workspaceRevision: string;
  readonly updatedAt: number;
}

const MAX_SESSIONS = 500;
const SESSION_TTL_MS = 30 * 60 * 1000;
const SESSION_RATE_WINDOW_MS = 60 * 1000;
const DEFAULT_MAX_REQUESTS_PER_SESSION_MINUTE = 15;

/**
 * Bounded in-memory server-authoritative session store.
 * Ignores client-supplied turn counts, conversation history, and workspace revisions.
 * Zero long-term persistence; expires idle sessions after 30 minutes.
 */
export class MentorSessionStore {
  private readonly sessions = new Map<string, ServerSessionRecord>();
  private readonly rateHits = new Map<string, number[]>();

  public checkSessionRateLimit(
    sessionId: string | undefined,
    now = Date.now(),
    maxPerMinute = DEFAULT_MAX_REQUESTS_PER_SESSION_MINUTE
  ): boolean {
    if (!sessionId) return true;
    const windowStart = now - SESSION_RATE_WINDOW_MS;
    const hits = (this.rateHits.get(sessionId) ?? []).filter((ts) => ts > windowStart);
    if (hits.length >= maxPerMinute) {
      this.rateHits.set(sessionId, hits);
      return false;
    }
    hits.push(now);
    this.rateHits.set(sessionId, hits);
    return true;
  }

  private prune(now: number): void {
    for (const [id, rec] of this.sessions.entries()) {
      if (now - rec.updatedAt > SESSION_TTL_MS) {
        this.sessions.delete(id);
      }
    }
    while (this.sessions.size > MAX_SESSIONS) {
      const oldestKey = this.sessions.keys().next().value;
      if (oldestKey === undefined) break;
      this.sessions.delete(oldestKey);
    }
  }

  public restoreState(input: {
    sessionId?: string;
    nextTopicId: MentorTopicId;
    currentWorkspaceRevision: string;
    resetRequested?: boolean;
    now?: number;
  }): TemporaryConversationState {
    const now = input.now ?? Date.now();
    this.prune(now);

    if (!input.sessionId || input.resetRequested) {
      if (input.sessionId && input.resetRequested) {
        this.sessions.delete(input.sessionId);
      }
      return {
        topicId: input.nextTopicId,
        turnCount: 0,
        recentTurns: [],
        clarificationState: "NONE",
        compactSummary: null,
        workspaceRevision: input.currentWorkspaceRevision,
        stale: false,
        resetTriggered: Boolean(input.resetRequested),
      };
    }

    const existing = this.sessions.get(input.sessionId);
    if (!existing) {
      return {
        topicId: input.nextTopicId,
        turnCount: 0,
        recentTurns: [],
        clarificationState: "NONE",
        compactSummary: null,
        workspaceRevision: input.currentWorkspaceRevision,
        stale: false,
        resetTriggered: false,
      };
    }

    const topicChanged =
      existing.topicId !== input.nextTopicId &&
      input.nextTopicId !== "GENERAL_ENGINEERING_AWARENESS";
    const workspaceChanged = existing.workspaceRevision !== input.currentWorkspaceRevision;
    if (topicChanged || workspaceChanged) {
      this.sessions.delete(input.sessionId);
      return {
        topicId: input.nextTopicId,
        turnCount: 0,
        recentTurns: [],
        clarificationState: "NONE",
        compactSummary: null,
        workspaceRevision: input.currentWorkspaceRevision,
        stale: workspaceChanged,
        resetTriggered: true,
      };
    }

    return {
      topicId: existing.topicId,
      turnCount: existing.turnCount,
      recentTurns: existing.recentTurns,
      clarificationState:
        existing.turnCount >= MAX_CONVERSATION_TURNS ? "TURN_LIMIT_REACHED" : "NONE",
      compactSummary:
        existing.recentTurns[existing.recentTurns.length - 1]?.text.slice(0, 140) ?? null,
      workspaceRevision: existing.workspaceRevision,
      stale: false,
      resetTriggered: false,
    };
  }

  public saveTurn(
    sessionId: string | undefined,
    state: TemporaryConversationState,
    now = Date.now()
  ): void {
    if (!sessionId) return;
    this.prune(now);
    this.sessions.set(sessionId, {
      sessionId,
      topicId: state.topicId,
      turnCount: state.turnCount,
      recentTurns: state.recentTurns,
      workspaceRevision: state.workspaceRevision,
      updatedAt: now,
    });
  }

  public clearSession(sessionId: string): void {
    this.sessions.delete(sessionId);
  }
}

export const defaultMentorSessionStore = new MentorSessionStore();

export function recordServerTurn(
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

  return {
    ...state,
    turnCount: nextTurnCount,
    recentTurns: nextTurns,
    clarificationState:
      nextTurnCount >= MAX_CONVERSATION_TURNS
        ? "TURN_LIMIT_REACHED"
        : status === "CLARIFICATION_REQUIRED"
        ? "AWAITING_SELECTION"
        : "NONE",
    compactSummary: mentorText.slice(0, 140),
  };
}
