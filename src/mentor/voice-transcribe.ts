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
export const QUOTA_STORE_TIMEOUT_MS = 3_000;
export const QUOTA_KEY_TTL_SECONDS = 62 * 24 * 3600; // 62 days for automatic post-rollover cleanup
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
  | "VOICE_QUOTA_UNAVAILABLE"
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

export interface QuotaConsumeResult {
  readonly allowed: boolean;
  readonly usedSeconds: number;
  readonly remainingSeconds: number;
  readonly unavailable?: boolean;
}

export interface VoiceMonthlyQuotaStore {
  readonly kind: "upstash-redis" | "file" | "fail-closed";
  tryConsume(durationSec: number, nowMs?: number): Promise<QuotaConsumeResult> | QuotaConsumeResult;
}

/**
 * Atomic file-backed monthly audio quota store (zero PII, zero transcripts, zero audio).
 * Used for local/offline runs; hosted deployments require Upstash Redis and fail closed if unconfigured.
 */
export class FileBackedMonthlyQuotaStore implements VoiceMonthlyQuotaStore {
  readonly kind = "file" as const;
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

  tryConsume(durationSec: number, nowMs = Date.now()): QuotaConsumeResult {
    try {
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
    } catch {
      return { allowed: false, usedSeconds: 0, remainingSeconds: 0, unavailable: true };
    }
  }
}

const UPSTASH_ATOMIC_RESERVE_LUA = [
  "local cur = tonumber(redis.call('GET', KEYS[1]) or '0')",
  "local delta = tonumber(ARGV[1])",
  "local limit = tonumber(ARGV[2])",
  "local ttl = tonumber(ARGV[3])",
  "if (cur + delta) > limit then return {0, cur} end",
  "local nextVal = redis.call('INCRBY', KEYS[1], delta)",
  "if redis.call('TTL', KEYS[1]) < 0 then redis.call('EXPIRE', KEYS[1], ttl) end",
  "return {1, nextVal}",
].join("\n");

/**
 * Durable hosted monthly audio quota store using Upstash Redis REST API (zero npm dependencies).
 * - Executes atomic check-and-reserve via Lua EVAL BEFORE Azure dispatch.
 * - Stores ONLY an integer millisecond counter keyed by UTC YYYY-MM (zero audio, transcripts, or PII).
 * - Fails closed (unavailable: true) on timeout, network error, or non-200 response.
 * - Conservative accounting: reserved audio is NOT refunded on uncertain upstream failures.
 */
export class UpstashRedisMonthlyQuotaStore implements VoiceMonthlyQuotaStore {
  readonly kind = "upstash-redis" as const;
  private readonly restUrl: string;
  private readonly restToken: string;
  private readonly maxSeconds: number;
  private readonly keyPrefix: string;
  private readonly fetchImpl: typeof fetch;
  private readonly timeoutMs: number;

  constructor(options: {
    readonly restUrl: string;
    readonly restToken: string;
    readonly maxSeconds?: number;
    readonly keyPrefix?: string;
    readonly fetchImpl?: typeof fetch;
    readonly timeoutMs?: number;
  }) {
    this.restUrl = options.restUrl.trim().replace(/\/+$/, "");
    this.restToken = options.restToken.trim();
    this.maxSeconds = options.maxSeconds ?? MONTHLY_VOICE_QUOTA_SECONDS;
    this.keyPrefix = options.keyPrefix ?? "tn-guidance:voice:quota:v1";
    this.fetchImpl = options.fetchImpl ?? fetch;
    this.timeoutMs = options.timeoutMs ?? QUOTA_STORE_TIMEOUT_MS;
  }

  getMonthKey(nowMs = Date.now()): string {
    return `${this.keyPrefix}:${currentMonthKey(nowMs)}`;
  }

  async tryConsume(durationSec: number, nowMs = Date.now()): Promise<QuotaConsumeResult> {
    if (!this.restUrl || !this.restToken || !Number.isFinite(durationSec) || durationSec <= 0) {
      return { allowed: false, usedSeconds: 0, remainingSeconds: 0, unavailable: true };
    }
    const key = this.getMonthKey(nowMs);
    const deltaMs = Math.max(1, Math.ceil(durationSec * 1000));
    const maxMs = Math.max(1, Math.round(this.maxSeconds * 1000));
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.timeoutMs);

    try {
      const resp = await this.fetchImpl(this.restUrl, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${this.restToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify([
          "EVAL",
          UPSTASH_ATOMIC_RESERVE_LUA,
          "1",
          key,
          String(deltaMs),
          String(maxMs),
          String(QUOTA_KEY_TTL_SECONDS),
        ]),
        signal: controller.signal,
      });
      if (!resp.ok) {
        return { allowed: false, usedSeconds: 0, remainingSeconds: 0, unavailable: true };
      }
      const data = (await resp.json()) as { result?: unknown; error?: string };
      if (data.error || !Array.isArray(data.result) || data.result.length < 2) {
        return { allowed: false, usedSeconds: 0, remainingSeconds: 0, unavailable: true };
      }
      const allowedFlag = Number(data.result[0]);
      const usedMs = Number(data.result[1]);
      if (!Number.isFinite(allowedFlag) || !Number.isFinite(usedMs) || usedMs < 0) {
        return { allowed: false, usedSeconds: 0, remainingSeconds: 0, unavailable: true };
      }
      const usedSeconds = Number((usedMs / 1000).toFixed(3));
      const remainingSeconds = Math.max(0, Number((this.maxSeconds - usedSeconds).toFixed(3)));
      return {
        allowed: allowedFlag === 1,
        usedSeconds,
        remainingSeconds,
      };
    } catch {
      return { allowed: false, usedSeconds: 0, remainingSeconds: 0, unavailable: true };
    } finally {
      clearTimeout(timer);
    }
  }
}

export class FailClosedMonthlyQuotaStore implements VoiceMonthlyQuotaStore {
  readonly kind = "fail-closed" as const;
  tryConsume(): QuotaConsumeResult {
    return { allowed: false, usedSeconds: 0, remainingSeconds: 0, unavailable: true };
  }
}

export function isDurableQuotaRequired(env?: VoiceEnvMap): boolean {
  const e = getRuntimeEnv(env);
  return (
    e.MENTOR_VOICE_REQUIRE_DURABLE_QUOTA === "1" ||
    e.RENDER === "true" ||
    e.NODE_ENV === "production"
  );
}

export function resolveMonthlyQuotaStore(
  env?: VoiceEnvMap,
  fetchImpl?: typeof fetch
): VoiceMonthlyQuotaStore {
  const e = getRuntimeEnv(env);
  const upstashUrl = (e.UPSTASH_REDIS_REST_URL ?? "").trim();
  const upstashToken = (e.UPSTASH_REDIS_REST_TOKEN ?? "").trim();
  if (upstashUrl && upstashToken) {
    return new UpstashRedisMonthlyQuotaStore({
      restUrl: upstashUrl,
      restToken: upstashToken,
      fetchImpl,
    });
  }
  if (isDurableQuotaRequired(e)) {
    return new FailClosedMonthlyQuotaStore();
  }
  return new FileBackedMonthlyQuotaStore(e.MENTOR_VOICE_QUOTA_FILE);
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
  readonly quotaStore?: VoiceMonthlyQuotaStore;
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

  const quotaStore = options.quotaStore ?? resolveMonthlyQuotaStore(env, options.fetchImpl);
  let quotaCheck: QuotaConsumeResult;
  try {
    quotaCheck = await quotaStore.tryConsume(validation.durationSec, nowMs);
  } catch {
    quotaCheck = { allowed: false, usedSeconds: 0, remainingSeconds: 0, unavailable: true };
  }
  if (!quotaCheck.allowed) {
    return {
      ok: false,
      status: 503,
      errorCode: quotaCheck.unavailable ? "VOICE_QUOTA_UNAVAILABLE" : "VOICE_QUOTA_REACHED",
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
