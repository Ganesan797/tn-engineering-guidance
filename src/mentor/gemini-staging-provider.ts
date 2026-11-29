import { buildLlmContextPayload } from "./context-resolver.ts";
import { UnsafeModelOutputError, validateLlmReply } from "./output-validator.ts";
import {
  MAX_RESPONSE_LENGTH,
  type BoundedExplanationContext,
  type LlmContextPayload,
  type LlmExplanationProvider,
  type LlmProviderResult,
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

const DEFAULT_MODEL = "gemini-3.6-flash";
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

function buildSystemInstruction(language: "ta" | "en", intent: LlmContextPayload["intent"]): string {
  const langRule =
    language === "ta"
      ? "Respond in warm, clear, parent-readable Tamil (தமிழ்) using simple everyday words."
      : "Respond in clear, empathetic, parent-readable English.";

  const taskHint =
    intent === "COMPARE_SELECTED_OPTIONS"
      ? "Compare only factual differences (branch, location, governed historical marks) between the selected options without recommending either."
      : intent === "EXPLAIN_SHORTLIST" || intent === "SIMPLIFY_FOR_PARENT"
      ? "Explain the student's selected shortlist simply for a parent while preserving the exact shortlist order."
      : "Explain the selected governed historical record clearly and neutrally.";

  return [
    "You are an AI-assisted TNEA (Tamil Nadu Engineering Admissions) explanation helper.",
    langRule,
    taskHint,
    "STRICT NON-NEGOTIABLE RULES:",
    "1. Use ONLY the facts in GOVERNED_CONTEXT JSON. Never alter numbers or invent college codes, marks, fees, hostel, or placement facts.",
    "2. NEVER predict admission chances, label colleges as safe/target/dream/likely, or rank/recommend colleges.",
    "3. NEVER infer 7.5% eligibility, fee waivers, or counselling rounds.",
    "4. Always note that observed marks are historical provisional allotment minimums (not official closing cutoffs or admission guarantees).",
    "5. Never choose or reorder the student's shortlist; final choice order belongs strictly to the student.",
    `6. Keep your reply concise (under ${MAX_RESPONSE_LENGTH} characters).`,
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
  private useThinkingBudgetZero = true;

  constructor(options: GeminiStagingOptions) {
    this.apiKey = options.apiKey;
    this.model = options.model ?? DEFAULT_MODEL;
    this.timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
    this.fetchImpl = options.fetchImpl ?? globalThis.fetch;
    this.limiter = new SlidingWindowRateLimiter(options.maxRpm ?? DEFAULT_MAX_RPM, 60_000, options.nowFn);
  }

  private buildRequestBody(payload: LlmContextPayload, includeThinkingZero: boolean): string {
    return JSON.stringify({
      systemInstruction: {
        parts: [{ text: buildSystemInstruction(payload.language, payload.intent) }],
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
