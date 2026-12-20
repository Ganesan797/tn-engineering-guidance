import {
  MAX_CONVERSATION_TURNS,
  type ConversationTurnRecord,
  type MentorResponseStatus,
  type MentorTopicId,
  type TemporaryConversationState,
  type M9SearchState,
  type M9PendingTask,
} from "./types.ts";
import type { PendingOffer } from "./offered-question.ts";
import { classifyTopicLabel } from "./continuity-context.ts";

export interface ServerSessionRecord {
  readonly maxTurns?: number;
  readonly preferences?: TemporaryConversationState["preferences"];
  readonly m9Search?: M9SearchState;
  readonly m9PendingTask?: M9PendingTask;
  readonly pendingOffer?: PendingOffer;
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
  private readonly askedQaIds = new Map<string, Set<string>>();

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
    m9Mode?: boolean;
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
        this.askedQaIds.delete(input.sessionId);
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
    if (!input.m9Mode && (topicChanged || workspaceChanged)) {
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
      maxTurns: input.m9Mode ? 8 : MAX_CONVERSATION_TURNS,
      preferences: existing.preferences,
      m9Search: input.m9Mode ? existing.m9Search : undefined,
      m9PendingTask: input.m9Mode && (existing.m9PendingTask?.expiresAt ?? 0) > now ? existing.m9PendingTask : undefined,
      topicId: existing.topicId,
      turnCount: existing.turnCount,
      recentTurns: existing.recentTurns,
      clarificationState:
        existing.turnCount >= (input.m9Mode ? 8 : MAX_CONVERSATION_TURNS) ? "TURN_LIMIT_REACHED" : "NONE",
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
      maxTurns: state.maxTurns,
      preferences: state.preferences,
      m9Search: state.m9Search,
      m9PendingTask: state.m9PendingTask,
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
    this.askedQaIds.delete(sessionId);
  }

  public getAskedQaIds(sessionId: string | undefined): string[] {
    if (!sessionId) return [];
    const set = this.askedQaIds.get(sessionId);
    return set ? [...set] : [];
  }

  public recordAskedQaIds(sessionId: string | undefined, ids: readonly string[]): void {
    if (!sessionId || ids.length === 0) return;
    const set = this.askedQaIds.get(sessionId) ?? new Set<string>();
    for (const id of ids) set.add(id);
    this.askedQaIds.set(sessionId, set);
  }

  public pendingOffer(sessionId: string, now = Date.now()): PendingOffer | null {
    this.prune(now);
    const offer = this.sessions.get(sessionId)?.pendingOffer;
    return offer && offer.expiresAt > now ? offer : null;
  }

  public setPendingOffer(sessionId: string, offer: PendingOffer | null): void {
    const current = this.sessions.get(sessionId);
    if (!current) return;
    this.sessions.set(sessionId, { ...current, pendingOffer: offer ?? undefined });
  }

  public m9Snapshot(sessionId: string, now = Date.now()) {
    this.prune(now);
    const rec = this.sessions.get(sessionId);
    return rec ? {
      turnCount: rec.turnCount,
      preferences: rec.preferences ?? {},
      m9Search: rec.m9Search ?? {},
      m9PendingTask: rec.m9PendingTask && rec.m9PendingTask.expiresAt > now ? rec.m9PendingTask : null,
    } : null;
  }
}

export const defaultMentorSessionStore = new MentorSessionStore();

export function recordServerTurn(
  state: TemporaryConversationState,
  studentText: string,
  mentorText: string,
  status: MentorResponseStatus
): TemporaryConversationState {
  const limit = state.maxTurns ?? MAX_CONVERSATION_TURNS;
  const nextTurnCount = Math.min(limit, state.turnCount + 1);
  const topicLabel = state.maxTurns === 8 ? classifyTopicLabel(studentText) : undefined;
  const nextTurns: ConversationTurnRecord[] = [
    ...state.recentTurns,
    {
      role: "student" as const,
      text: state.maxTurns === 8 ? (/why|ஏன்/i.test(studentText) ? "why?" : /simpl|எளிமை/i.test(studentText) ? "simpler" : "general followup") : studentText,
      status,
      ...(topicLabel ? { topicLabel } : {}),
    },
    { role: "mentor" as const, text: state.maxTurns === 8 ? "" : mentorText, status },
  ].slice(-limit * 2);

  return {
    ...state,
    turnCount: nextTurnCount,
    recentTurns: nextTurns,
    clarificationState:
      nextTurnCount >= limit
        ? "TURN_LIMIT_REACHED"
        : status === "CLARIFICATION_REQUIRED"
        ? "AWAITING_SELECTION"
        : "NONE",
    compactSummary: state.maxTurns === 8 ? null : mentorText.slice(0, 140),
  };
}
