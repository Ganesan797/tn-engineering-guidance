/**
 * VOICE-04B Server-Side Azure Fast Transcription Proxy & F0 Free-Tier Guardrails.
 *
 * Contract:
 * - Provider: Azure Fast Transcription (api-version=2025-10-15, locales: ["ta-IN", "en-IN"]).
 * - Region: centralindia (from AZURE_SPEECH_REGION; server-side credentials only).
 * - Enhanced Mode: DISABLED. Phrase List: DISABLED.
 * - Feature flag: MENTOR_VOICE_ENABLED=1 (default OFF).
 * - Hard limits: <= 20s audio, <= 680 KB WAV, 15 req/min global, 8/session, 4s cooldown,
 *   4.0 hrs/month (14,400 s) file-backed atomic quota surviving server restarts.
 * - Zero permanent audio storage; zero audio or raw transcript logging.
 */

export const MAX_VOICE_BODY_BYTES = 680 * 1024; // 20s @ 16kHz mono 16-bit PCM (~640 KB) + header headroom
export const MIN_VOICE_DURATION_SEC = 0.4;
export const MAX_VOICE_DURATION_SEC = 20.5;
export const GLOBAL_VOICE_LIMIT_PER_MIN = 15;
export const GLOBAL_VOICE_WINDOW_MS = 60_000;
export const SESSION_VOICE_MAX_REQUESTS = 8;
export const SESSION_VOICE_COOLDOWN_MS = 4_000;
export const MONTHLY_VOICE_QUOTA_SECONDS = 4 * 3600; // 4.0 hours = 14,400 seconds (80% of F0 5-hour allowance)
export const AZURE_VOICE_TIMEOUT_MS = 8_000;
export const AZURE_VOICE_API_VERSION = "2025-10-15";

export type VoiceEnvMap = Readonly<Record<string, string | undefined>>;

export type VoiceErrorCode =
  | "VOICE_DISABLED"
  | "INVALID_AUDIO_FORMAT"
  | "AUDIO_TOO_SHORT"
  | "AUDIO_TOO_LONG"
  | "PAYLOAD_TOO_LARGE"
  | "VOICE_RATE_LIMITED"
  | "VOICE_SESSION_LIMIT"
  | "VOICE_COOLDOWN"
  | "VOICE_QUOTA_REACHED"
  | "VOICE_UPSTREAM_BUSY"
  | "VOICE_TIMEOUT"
  | "VOICE_UPSTREAM_ERROR"
  | "VOICE_EMPTY_TRANSCRIPT";

export interface VoiceTranscribeSuccess {
  readonly ok: true;
  readonly status: 200;
  readonly transcript: string;
  readonly detectedLocale: string | null;
  readonly durationMs: number;
  readonly latencyMs: number;
}

export interface VoiceTranscribeFailure {
  readonly ok: false;
  readonly status: number;
  readonly errorCode: VoiceErrorCode;
  readonly retryAfterSec?: number;
  readonly latencyMs: number;
}

export type VoiceTranscribeResult = VoiceTranscribeSuccess | VoiceTranscribeFailure;

export interface WavValidationResult {
  readonly ok: boolean;
  readonly errorCode?: "INVALID_AUDIO_FORMAT" | "AUDIO_TOO_SHORT" | "AUDIO_TOO_LONG" | "PAYLOAD_TOO_LARGE";
  readonly durationSec?: number;
  readonly dataBytes?: number;
}

interface NodeProcLike {
  env?: VoiceEnvMap;
  pid?: number;
  getBuiltinModule?: (name: string) => unknown;
}

function getNodeProcess(): NodeProcLike | undefined {
  return (globalThis as { process?: NodeProcLike }).process;
}

function getRuntimeEnv(env?: VoiceEnvMap): VoiceEnvMap {
  return env ?? getNodeProcess()?.env ?? {};
}

interface FsLike {
  readFileSync(p: string, enc: "utf-8"): string;
  writeFileSync(p: string, data: string, enc: "utf-8"): void;
  renameSync(oldP: string, newP: string): void;
  mkdirSync(p: string, opts: { recursive: boolean }): void;
}
interface OsLike { tmpdir(): string; }
interface PathLike { join(...parts: string[]): string; dirname(p: string): string; }

function getNodeModules(): { fs: FsLike; os: OsLike; path: PathLike } {
  const getMod = getNodeProcess()?.getBuiltinModule;
  const fsMod = getMod?.("node:fs") as FsLike | undefined;
  const osMod = getMod?.("node:os") as OsLike | undefined;
  const pathMod = getMod?.("node:path") as PathLike | undefined;
  if (!fsMod || !osMod || !pathMod) {
    throw new Error("Node builtin fs/os/path unavailable in this runtime");
  }
  return { fs: fsMod, os: osMod, path: pathMod };
}

export function isVoiceInputEnabled(env?: VoiceEnvMap): boolean {
  const e = getRuntimeEnv(env);
  return (
    e.MENTOR_VOICE_ENABLED === "1" &&
    Boolean((e.AZURE_SPEECH_KEY ?? "").trim()) &&
    Boolean((e.AZURE_SPEECH_REGION ?? "").trim())
  );
}

function readAscii(bytes: Uint8Array, start: number, len: number): string {
  let out = "";
  for (let i = 0; i < len; i++) out += String.fromCharCode(bytes[start + i]);
  return out;
}

/**
 * Strictly validates 16 kHz, mono, 16-bit PCM WAV binary input and computes
 * authoritative audio duration from the PCM data chunk byte length.
 */
export function validatePcm16kMonoWav(bytes: Uint8Array): WavValidationResult {
  if (!(bytes instanceof Uint8Array) || bytes.byteLength === 0) {
    return { ok: false, errorCode: "INVALID_AUDIO_FORMAT" };
  }
  if (bytes.byteLength > MAX_VOICE_BODY_BYTES) {
    return { ok: false, errorCode: "PAYLOAD_TOO_LARGE" };
  }
  if (bytes.byteLength < 44) {
    return { ok: false, errorCode: "INVALID_AUDIO_FORMAT" };
  }
  if (readAscii(bytes, 0, 4) !== "RIFF" || readAscii(bytes, 8, 4) !== "WAVE") {
    return { ok: false, errorCode: "INVALID_AUDIO_FORMAT" };
  }

  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let offset = 12;
  let fmtValid = false;
  let dataBytes: number | null = null;

  while (offset + 8 <= bytes.byteLength) {
    const chunkId = readAscii(bytes, offset, 4);
    const chunkSize = view.getUint32(offset + 4, true);
    const chunkStart = offset + 8;
    const chunkEnd = chunkStart + chunkSize;
    if (chunkEnd > bytes.byteLength) {
      return { ok: false, errorCode: "INVALID_AUDIO_FORMAT" };
    }
    if (chunkId === "fmt ") {
      if (chunkSize < 16) return { ok: false, errorCode: "INVALID_AUDIO_FORMAT" };
      const audioFormat = view.getUint16(chunkStart, true);
      const numChannels = view.getUint16(chunkStart + 2, true);
      const sampleRate = view.getUint32(chunkStart + 4, true);
      const bitsPerSample = view.getUint16(chunkStart + 14, true);
      if (audioFormat !== 1 || numChannels !== 1 || sampleRate !== 16000 || bitsPerSample !== 16) {
        return { ok: false, errorCode: "INVALID_AUDIO_FORMAT" };
      }
      fmtValid = true;
    } else if (chunkId === "data") {
      dataBytes = chunkSize;
    }
    offset = chunkEnd + (chunkSize % 2);
  }

  if (!fmtValid || dataBytes === null) {
    return { ok: false, errorCode: "INVALID_AUDIO_FORMAT" };
  }

  const durationSec = dataBytes / 32000; // 16000 samples/sec * 2 bytes/sample * 1 channel
  if (durationSec < MIN_VOICE_DURATION_SEC) {
    return { ok: false, errorCode: "AUDIO_TOO_SHORT", durationSec, dataBytes };
  }
  if (durationSec > MAX_VOICE_DURATION_SEC) {
    return { ok: false, errorCode: "AUDIO_TOO_LONG", durationSec, dataBytes };
  }
  return { ok: true, durationSec, dataBytes };
}

interface QuotaRecord {
  month: string;
  usedSeconds: number;
  updatedAt: string;
}

function currentMonthKey(nowMs: number): string {
  const d = new Date(nowMs);
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
}

/**
 * Atomic file-backed monthly audio quota store (zero PII, zero transcripts, zero audio).
 * Survives server process restarts when pointed at durable storage via MENTOR_VOICE_QUOTA_FILE.
 */
export class FileBackedMonthlyQuotaStore {
  private readonly filePath: string;
  private readonly maxSeconds: number;

  constructor(filePath?: string, maxSeconds = MONTHLY_VOICE_QUOTA_SECONDS) {
    const { os, path } = getNodeModules();
    this.filePath =
      (filePath ?? "").trim() ||
      path.join(os.tmpdir(), "tn-guidance-voice-quota-v1.json");
    this.maxSeconds = maxSeconds;
  }

  getFilePath(): string {
    return this.filePath;
  }

  readUsedSeconds(nowMs = Date.now()): number {
    const { fs } = getNodeModules();
    const month = currentMonthKey(nowMs);
    try {
      const raw = fs.readFileSync(this.filePath, "utf-8");
      const parsed = JSON.parse(raw) as Partial<QuotaRecord>;
      if (parsed.month === month && typeof parsed.usedSeconds === "number" && Number.isFinite(parsed.usedSeconds)) {
        return Math.max(0, parsed.usedSeconds);
      }
    } catch {
      // Missing or uninitialized file starts at 0 for the current month.
    }
    return 0;
  }

  tryConsume(durationSec: number, nowMs = Date.now()): { allowed: boolean; usedSeconds: number; remainingSeconds: number } {
    const { fs, path } = getNodeModules();
    const month = currentMonthKey(nowMs);
    const current = this.readUsedSeconds(nowMs);
    const next = Number((current + durationSec).toFixed(3));
    if (next > this.maxSeconds) {
      return {
        allowed: false,
        usedSeconds: current,
        remainingSeconds: Math.max(0, Number((this.maxSeconds - current).toFixed(3))),
      };
    }
    const record: QuotaRecord = {
      month,
      usedSeconds: next,
      updatedAt: new Date(nowMs).toISOString(),
    };
    fs.mkdirSync(path.dirname(this.filePath), { recursive: true });
    const pid = getNodeProcess()?.pid ?? 0;
    const tmpPath = `${this.filePath}.${pid}.${Math.random().toString(36).slice(2, 8)}.tmp`;
    fs.writeFileSync(tmpPath, JSON.stringify(record), "utf-8");
    fs.renameSync(tmpPath, this.filePath);
    return {
      allowed: true,
      usedSeconds: next,
      remainingSeconds: Math.max(0, Number((this.maxSeconds - next).toFixed(3))),
    };
  }
}

export class VoiceRateLimiter {
  private readonly globalTimestamps: number[] = [];
  private readonly sessionUsage = new Map<string, { count: number; lastMs: number }>();
  private upstreamBlockedUntilMs = 0;

  checkAndRecord(
    sessionId: string,
    nowMs = Date.now()
  ): { allowed: true } | { allowed: false; errorCode: "VOICE_RATE_LIMITED" | "VOICE_SESSION_LIMIT" | "VOICE_COOLDOWN" | "VOICE_UPSTREAM_BUSY"; retryAfterSec: number } {
    if (nowMs < this.upstreamBlockedUntilMs) {
      return {
        allowed: false,
        errorCode: "VOICE_UPSTREAM_BUSY",
        retryAfterSec: Math.max(1, Math.ceil((this.upstreamBlockedUntilMs - nowMs) / 1000)),
      };
    }

    while (this.globalTimestamps.length > 0 && nowMs - this.globalTimestamps[0] >= GLOBAL_VOICE_WINDOW_MS) {
      this.globalTimestamps.shift();
    }
    if (this.globalTimestamps.length >= GLOBAL_VOICE_LIMIT_PER_MIN) {
      const oldest = this.globalTimestamps[0];
      const retryAfterSec = Math.max(1, Math.ceil((GLOBAL_VOICE_WINDOW_MS - (nowMs - oldest)) / 1000));
      return { allowed: false, errorCode: "VOICE_RATE_LIMITED", retryAfterSec };
    }

    const sess = this.sessionUsage.get(sessionId);
    if (sess) {
      if (sess.count >= SESSION_VOICE_MAX_REQUESTS) {
        return { allowed: false, errorCode: "VOICE_SESSION_LIMIT", retryAfterSec: 60 };
      }
      const elapsed = nowMs - sess.lastMs;
      if (elapsed < SESSION_VOICE_COOLDOWN_MS) {
        return {
          allowed: false,
          errorCode: "VOICE_COOLDOWN",
          retryAfterSec: Math.max(1, Math.ceil((SESSION_VOICE_COOLDOWN_MS - elapsed) / 1000)),
        };
      }
    }

    // Record synchronously before any await so concurrent requests cannot bypass caps.
    this.globalTimestamps.push(nowMs);
    this.sessionUsage.set(sessionId, {
      count: (sess?.count ?? 0) + 1,
      lastMs: nowMs,
    });
    return { allowed: true };
  }

  noteUpstreamRateLimit(retryAfterSec: number, nowMs = Date.now()): void {
    const boundedSec = Math.min(120, Math.max(5, Math.ceil(retryAfterSec || 15)));
    this.upstreamBlockedUntilMs = Math.max(this.upstreamBlockedUntilMs, nowMs + boundedSec * 1000);
  }
}

export interface VoiceTranscribeOptions {
  readonly env?: VoiceEnvMap;
  readonly rateLimiter?: VoiceRateLimiter;
  readonly quotaStore?: FileBackedMonthlyQuotaStore;
  readonly fetchImpl?: typeof fetch;
  readonly timeoutMs?: number;
  readonly nowFn?: () => number;
}

const defaultRateLimiter = new VoiceRateLimiter();

export async function transcribeMentorVoiceAudio(
  input: { readonly wavBuffer: Uint8Array; readonly sessionId: string },
  options: VoiceTranscribeOptions = {}
): Promise<VoiceTranscribeResult> {
  const started = Date.now();
  const env = getRuntimeEnv(options.env);
  const nowFn = options.nowFn ?? Date.now;
  const nowMs = nowFn();

  if (!isVoiceInputEnabled(env)) {
    return { ok: false, status: 503, errorCode: "VOICE_DISABLED", latencyMs: Date.now() - started };
  }

  const validation = validatePcm16kMonoWav(input.wavBuffer);
  if (!validation.ok || validation.durationSec === undefined) {
    const status = validation.errorCode === "PAYLOAD_TOO_LARGE" ? 413 : 400;
    return {
      ok: false,
      status,
      errorCode: validation.errorCode ?? "INVALID_AUDIO_FORMAT",
      latencyMs: Date.now() - started,
    };
  }

  const rateLimiter = options.rateLimiter ?? defaultRateLimiter;
  const limitCheck = rateLimiter.checkAndRecord(input.sessionId, nowMs);
  if (!limitCheck.allowed) {
    return {
      ok: false,
      status: 429,
      errorCode: limitCheck.errorCode,
      retryAfterSec: limitCheck.retryAfterSec,
      latencyMs: Date.now() - started,
    };
  }

  const quotaStore = options.quotaStore ?? new FileBackedMonthlyQuotaStore(env.MENTOR_VOICE_QUOTA_FILE);
  const quotaCheck = quotaStore.tryConsume(validation.durationSec, nowMs);
  if (!quotaCheck.allowed) {
    return {
      ok: false,
      status: 503,
      errorCode: "VOICE_QUOTA_REACHED",
      latencyMs: Date.now() - started,
    };
  }

  const key = (env.AZURE_SPEECH_KEY ?? "").trim();
  const region = (env.AZURE_SPEECH_REGION ?? "centralindia").trim();
  const url = `https://${encodeURIComponent(region)}.api.cognitive.microsoft.com/speechtotext/transcriptions:transcribe?api-version=${AZURE_VOICE_API_VERSION}`;
  const fetchImpl = options.fetchImpl ?? fetch;
  const timeoutMs = options.timeoutMs ?? AZURE_VOICE_TIMEOUT_MS;

  const form = new FormData();
  const audioCopy = new Uint8Array(input.wavBuffer.byteLength);
  audioCopy.set(input.wavBuffer);
  form.append("audio", new Blob([audioCopy.buffer], { type: "audio/wav" }), "question.wav");
  form.append("definition", JSON.stringify({ locales: ["ta-IN", "en-IN"] }));

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const resp = await fetchImpl(url, {
      method: "POST",
      headers: { "Ocp-Apim-Subscription-Key": key },
      body: form,
      signal: controller.signal,
    });
    const latencyMs = Date.now() - started;

    if (resp.status === 429) {
      const retryHeader = Number(resp.headers.get("retry-after") ?? "15");
      const retryAfterSec = Number.isFinite(retryHeader) && retryHeader > 0 ? Math.min(120, Math.ceil(retryHeader)) : 15;
      rateLimiter.noteUpstreamRateLimit(retryAfterSec, nowFn());
      return { ok: false, status: 429, errorCode: "VOICE_UPSTREAM_BUSY", retryAfterSec, latencyMs };
    }

    if (!resp.ok) {
      return { ok: false, status: 502, errorCode: "VOICE_UPSTREAM_ERROR", latencyMs };
    }

    const payload = (await resp.json()) as {
      combinedPhrases?: Array<{ text?: string }>;
      phrases?: Array<{ locale?: string }>;
      durationMilliseconds?: number;
    };
    const transcript = (payload.combinedPhrases ?? [])
      .map((p) => (typeof p.text === "string" ? p.text : ""))
      .join(" ")
      .replace(/\s+/g, " ")
      .trim();

    if (!transcript) {
      return { ok: false, status: 200, errorCode: "VOICE_EMPTY_TRANSCRIPT", latencyMs };
    }

    const detectedLocale =
      (payload.phrases ?? []).find((p) => typeof p.locale === "string" && p.locale.trim())?.locale ?? null;

    return {
      ok: true,
      status: 200,
      transcript,
      detectedLocale,
      durationMs: typeof payload.durationMilliseconds === "number"
        ? payload.durationMilliseconds
        : Math.round(validation.durationSec * 1000),
      latencyMs,
    };
  } catch (err) {
    const latencyMs = Date.now() - started;
    if (err && typeof err === "object" && "name" in err && (err as { name: string }).name === "AbortError") {
      return { ok: false, status: 504, errorCode: "VOICE_TIMEOUT", latencyMs };
    }
    return { ok: false, status: 502, errorCode: "VOICE_UPSTREAM_ERROR", latencyMs };
  } finally {
    clearTimeout(timer);
  }
}
