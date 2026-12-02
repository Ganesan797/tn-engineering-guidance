import { buildLlmContextPayload } from "./context-resolver.ts";
import { UnsafeModelOutputError, validateLlmReply } from "./output-validator.ts";
import {
  MAX_RESPONSE_LENGTH,
  type BoundedExplanationContext,
  type LlmContextPayload,
  type LlmExplanationProvider,
  type LlmProviderResult,
  type MentorExplanationProvider,
  type MentorProviderRequest,
  type MentorProviderResult,
} from "./types.ts";

export { UnsafeModelOutputError, validateLlmReply };

export interface GeminiStagingOptions {
  readonly apiKey: string;
  readonly model?: string;
  readonly maxRpm?: number;
  readonly timeoutMs?: number;
  readonly fetchImpl?: typeof fetch;
  readonly nowFn?: () => number;
}

const DEFAULT_MODEL = "gemini-3.5-flash-lite";
const DEFAULT_MAX_RPM = 15;
const DEFAULT_TIMEOUT_MS = 15000;

export class StagingRateLimitError extends Error {
  constructor(message = "Staging 15 RPM rate limit reached") {
    super(message);
    this.name = "StagingRateLimitError";
  }
}

export class SlidingWindowRateLimiter {
  private readonly timestamps: number[] = [];
  private readonly maxRequests: number;
  private readonly windowMs: number;
  private readonly nowFn: () => number;

  constructor(maxRequests = DEFAULT_MAX_RPM, windowMs = 60_000, nowFn = () => Date.now()) {
    this.maxRequests = maxRequests;
    this.windowMs = windowMs;
    this.nowFn = nowFn;
  }

  public tryAcquire(): boolean {
    const now = this.nowFn();
    while (this.timestamps.length > 0 && now - this.timestamps[0] >= this.windowMs) {
      this.timestamps.shift();
    }
    if (this.timestamps.length >= this.maxRequests) {
      return false;
    }
    this.timestamps.push(now);
    return true;
  }
}

function buildSystemInstruction(language: "ta" | "en", payload: LlmContextPayload): string {
  const { intent } = payload;
  const hasSevenPointFive = payload.selected_offerings.some((o) => o.quota === "GOVT_SCHOOL_7_5");
  const langRule =
    language === "ta"
      ? "Write completely in natural, crisp Tamil (using 'நீங்கள்') with standard English TNEA terms in brackets only where helpful. Never mix English words mid-word (e.g., avoid 'முன்னர்observed') or insert full English sentences."
      : "Write in clear, crisp, conversational English.";

  const taskHint =
    intent === "COMPARE_SELECTED_OPTIONS"
      ? "Compare only the factual differences (branch, location, governed historical marks) between the selected options without recommending either."
      : intent === "EXPLAIN_SHORTLIST" || intent === "SIMPLIFY_FOR_PARENT"
      ? "Answer the student's specific question directly first; if explaining the shortlist for a parent, keep it simple and preserve the exact shortlist order."
      : "Answer the student's exact question directly using only the selected governed record.";

  const sevenPointFiveRule = hasSevenPointFive
    ? "Since 7.5% Govt School Quota is selected, briefly note that 7.5% benefits apply only after official TNEA verification of the Std 6–12 TN Government School bonafide certificate."
    : "Do NOT claim 7.5% free education, stipends, or fee waivers unless explicitly present in GOVERNED_CONTEXT.";

  return [
    "You are a helpful, neutral TNEA (Tamil Nadu Engineering Admissions) study assistant.",
    langRule,
    taskHint,
    "STYLE: Start directly with the answer—no greetings ('Namaste', 'வணக்கம்'), no self-introduction, and no branding names. Keep it clean, compact (2–4 short sentences or concise bullets), and conversational.",
    "STRICT NON-NEGOTIABLE RULES:",
    "1. Use ONLY the facts in GOVERNED_CONTEXT JSON. Never alter numbers or invent college codes, marks, fees, stipends, hostel, or placement facts.",
    "2. NEVER predict admission chances, label colleges as safe/target/dream/likely, or rank/recommend colleges.",
    "3. NEVER infer 7.5% eligibility, First Graduate waivers, or counselling rounds from free text.",
    `4. ${sevenPointFiveRule}`,
    "5. Include one brief clause in the same language noting that observed marks are past provisional allotment minimums (not official cutoffs or guarantees).",
    "6. Only mention tneaonline.org or seat-guarantee warnings if the question asks about counselling procedure or guarantees.",
    "7. Never choose or reorder the student's shortlist; final choice order belongs strictly to the student.",
    `8. Keep your reply concise (well under ${MAX_RESPONSE_LENGTH} characters).`,
    "9. Use the exact governed 'district' field for each college; never infer district from a postal pin-code address inside college_name.",
  ].join("\n");
}

export function validateGeneratedReply(rawText: string, payload?: LlmContextPayload): string {
  return validateLlmReply(rawText, payload);
}

/**
 * Single-model Gemini staging adapter (no discovery cascade or multi-model guessing).
 * Fails closed to MockMentorProvider on any HTTP, timeout, rate-limit, or validation error.
 */
export class GeminiStagingMentorProvider implements LlmExplanationProvider {
  public readonly name = "gemini" as const;
  public readonly model: string;
  private readonly apiKey: string;
  private readonly timeoutMs: number;
  private readonly fetchImpl: typeof fetch;
  private readonly limiter: SlidingWindowRateLimiter;
  private useThinkingBudgetZero: boolean;

  constructor(options: GeminiStagingOptions) {
    this.apiKey = options.apiKey;
    this.model = options.model ?? DEFAULT_MODEL;
    this.useThinkingBudgetZero = !this.model.startsWith("gemini-3.5-");
    this.timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
    this.fetchImpl = options.fetchImpl ?? globalThis.fetch;
    this.limiter = new SlidingWindowRateLimiter(options.maxRpm ?? DEFAULT_MAX_RPM, 60_000, options.nowFn);
  }

  private buildRequestBody(payload: LlmContextPayload, includeThinkingZero: boolean): string {
    return JSON.stringify({
      systemInstruction: {
        parts: [{ text: buildSystemInstruction(payload.language, payload) }],
      },
      contents: [
        {
          role: "user",
          parts: [
            {
              text: `GOVERNED_CONTEXT:\n${JSON.stringify(payload)}\n\nSTUDENT_QUESTION:\n${payload.student_question}`,
            },
          ],
        },
      ],
      generationConfig: {
        temperature: 0.2,
        maxOutputTokens: 1024,
        ...(includeThinkingZero ? { thinkingConfig: { thinkingBudget: 0 } } : {}),
      },
    });
  }

  public async explainWithContract(payload: LlmContextPayload): Promise<LlmProviderResult> {
    if (!this.limiter.tryAcquire()) {
      throw new StagingRateLimitError();
    }

    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(this.model)}:generateContent`;
    const send = async (includeThinkingZero: boolean) =>
      this.fetchImpl(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": this.apiKey,
        },
        body: this.buildRequestBody(payload, includeThinkingZero),
        signal: AbortSignal.timeout(this.timeoutMs),
      });

    let response = await send(this.useThinkingBudgetZero);
    if (!response.ok && response.status === 400 && this.useThinkingBudgetZero) {
      this.useThinkingBudgetZero = false;
      response = await send(false);
    }

    if (!response.ok) {
      let apiMsg = "";
      try {
        const errBody = (await response.json()) as { error?: { message?: string } };
        apiMsg = errBody?.error?.message ? `: ${errBody.error.message.slice(0, 100)}` : "";
      } catch {
        // ignore non-JSON error body
      }
      throw new Error(`Gemini staging HTTP ${response.status} (${this.model})${apiMsg}`);
    }

    const data = (await response.json()) as {
      candidates?: Array<{
        content?: { parts?: Array<{ text?: string }> };
      }>;
      usageMetadata?: { promptTokenCount?: number; candidatesTokenCount?: number };
    };
    const rawText = data.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join(" ") ?? "";
    const validated = validateLlmReply(rawText, payload);
    return {
      reply: validated,
      model: this.model,
      usage: {
        inputTokens: data.usageMetadata?.promptTokenCount,
        outputTokens: data.usageMetadata?.candidatesTokenCount,
      },
    };
  }

  public async explainAsync(context: BoundedExplanationContext, question: string): Promise<string> {
    const payload = buildLlmContextPayload(context, "EXPLAIN_SELECTED_RESULT", question);
    const result = await this.explainWithContract(payload);
    return result.reply;
  }
}

/**
 * Provider-neutral adapter isolating Gemini-specific configuration and HTTP logic
 * behind MentorExplanationProvider. Never enabled unless explicitly authorized.
 */
export class GeminiMentorProvider implements MentorExplanationProvider {
  public readonly name = "gemini";
  private readonly inner: GeminiStagingMentorProvider;

  constructor(inner: GeminiStagingMentorProvider) {
    this.inner = inner;
  }

  public async explain(request: MentorProviderRequest): Promise<MentorProviderResult> {
    return this.inner.explainWithContract(request.payload);
  }
}

let sharedGeminiProvider: GeminiStagingMentorProvider | null = null;
let sharedGeminiKey = "";

/**
 * Isolates Gemini-specific configuration, key redaction, and adapter construction
 * inside the Gemini provider module so core Mentor orchestration stays provider-neutral.
 */
export function createAuthorizedGeminiProvider(
  env: Record<string, string | undefined>,
  explicitProvider?: GeminiStagingMentorProvider
): MentorExplanationProvider {
  if (explicitProvider) {
    return new GeminiMentorProvider(explicitProvider);
  }
  const apiKey = env.GEMINI_API_KEY?.trim() ?? "";
  const configuredModel =
    env.MENTOR_STAGING_MODEL?.trim() || env.MENTOR_GEMINI_MODEL?.trim() || undefined;
  if (!sharedGeminiProvider || sharedGeminiKey !== `${apiKey}|${configuredModel ?? ""}`) {
    sharedGeminiKey = `${apiKey}|${configuredModel ?? ""}`;
    sharedGeminiProvider = new GeminiStagingMentorProvider({
      apiKey,
      model: configuredModel,
    });
  }
  return new GeminiMentorProvider(sharedGeminiProvider);
}
