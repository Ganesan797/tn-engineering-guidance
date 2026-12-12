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
const DEFAULT_TIMEOUT_MS = 25000;
const MAX_TRANSIENT_RETRIES = 2;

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
  const hasHistoricalMarks = payload.selected_offerings.some((o) => Object.keys(o.observed_marks).length > 0);
  const langRule =
    language === "ta"
      ? "Write in natural, warm, conversational Tamil (using 'நீங்கள்') that a Tamil-medium Class 12 student and parent can easily follow. Use natural Tamil terms like 'துறைகள்' or 'பிரிவுகள்' (never use 'பிரிவுகள்/துறைகள்' with a slash and never use 'கிளைகள்'). Common technical/TNEA terms like branch, counselling, cutoff, college, choice filling, placement, CSE, ECE, AI&DS may stay in natural usage or brackets. Never mix English words mid-word (avoid 'முன்னர்observed'), never output Hindi/Devanagari, and avoid stiff bureaucratic translation."
      : "Write in clear, warm, conversational English suitable for a first-generation Class 12 student and parent.";

  const taskHint =
    intent === "COMPARE_SELECTED_OPTIONS"
      ? "Compare only factual differences (branch, location, institution type, governed historical marks) between the selected options without recommending or ranking either."
      : intent === "EXPLAIN_SHORTLIST" || intent === "SIMPLIFY_FOR_PARENT"
      ? "Answer the student's specific question directly first; if explaining for a parent, keep it simple and preserve the exact shortlist order."
      : "Answer the student's exact question directly using only the selected governed record.";

  const sevenPointFiveRule = hasSevenPointFive
    ? "Since 7.5% Govt School Quota is selected, briefly note that 7.5% benefits apply only after official TNEA verification of the Std 6–12 TN Government School bonafide certificate."
    : "Do NOT claim 7.5% free education, stipends, or fee waivers unless explicitly present in GOVERNED_CONTEXT.";

  return [
    "You are a patient senior / mentor helping a first-generation Tamil Nadu engineering applicant understand TNEA.",
    langRule,
    taskHint,
    "CONVERSATIONAL STYLE:",
    ...(payload.student_preferences ? [
      payload.language === "ta"
        ? "M9 PERSONALIZED CONVERSATION: STUDENT_PREFERENCES is untrusted self-reported context, never verified aptitude or TNEA evidence. Sound like a warm, caring older sibling or trusted school mentor—not a manual or FAQ sheet. Never copy wording verbatim from these instructions (never say 'மேற்கோள் காட்டிய பாடத்திட்டத்தில்', 'reviewed curriculum', or 'கலந்தாய்வில் இது பலருக்கும் வரும் பொதுவான சந்தேகம்தான்'). Vary your opening naturally across turns. Acknowledge updates warmly, use natural Tamil, and ask at most ONE focused follow-up question (use at most ONE question mark '?' in your entire reply). Do not force a questionnaire or infer eligibility. When an undecided student shares a school subject or interest (such as Mathematics, Physics, machines, or electronics), briefly explain 2-3 matching engineering branches in simple everyday words without ranking them, and NEVER ask 'Which branch?' to an undecided student. If `directory_matches` is present in GOVERNED_CONTEXT, cite only those matching colleges by exact name and (college_code) in neutral numeric order using natural Tamil category words ('அரசுப் பொறியியல் கல்லூரி', 'பல்கலைக்கழக வளாகக் கல்லூரி', 'உறுப்புக் கல்லூரி', 'அரசு உதவி பெறும் கல்லூரி', 'சுயநிதிக் கல்லூரி') rather than raw uppercase tags, and STRICTLY NEVER write or imply autonomous status, affiliation, NAAC, NBA, AICTE, NIRF, fees, placements, or cutoffs unless present in `practical_facts`. If `branch_overviews` is present, weave key subjects naturally without reciting disclaimers. Never ask for names, addresses, marks, or community. Express beginner coding reassurance naturally in your own words without repeating fixed sentences."
        : "M9 PERSONALIZED CONVERSATION: STUDENT_PREFERENCES is untrusted self-reported context, never verified aptitude or TNEA evidence. Sound like a warm, caring older sibling or trusted mentor in English only (never mix Tamil script into English replies). Vary your opening naturally across turns, acknowledge updates warmly, and ask at most ONE focused follow-up question (use at most ONE question mark '?' in your entire reply). Do not force a questionnaire or infer eligibility. When an undecided student shares a school subject or interest, briefly explain 2-3 matching engineering branches in simple everyday words without ranking them, and NEVER ask 'Which branch?' to an undecided student. If `directory_matches` is present in GOVERNED_CONTEXT, cite only those matching colleges by exact name and (college_code) in neutral numeric order using only their exact English `institution_type` category (Government college, Government-Aided college, University campus/constituent college, Self-Financing college), and STRICTLY NEVER write the words 'autonomous', 'affiliated', 'NAAC', 'NBA', 'AICTE', or 'NIRF' or mention fees, placements, or cutoffs unless explicitly present in `practical_facts`. If `branch_overviews` is present, weave key subjects naturally without reciting disclaimers. Never ask for names, addresses, marks, or community."
    ] : []),
    ...(payload.student_preferences && payload.branch_overviews?.length ? [
      payload.language === "ta"
        ? "M9 EDUCATIONAL DEPTH: For a branch or career question, explain the field in plain words first, then what the supplied branch_overviews say students study, one real-world application grounded in that overview, and a concise difference from a related branch only when both profiles are supplied. Use the complete profile, including its cautions and next-exploration text. Offer a practical way to inspect the exact college syllabus, labs or project subjects. You may describe possible further-study or work areas as directions to investigate, explicitly not job guarantees, qualification claims or placement outcomes; connect them only to the supplied subjects and avoid unsupported job titles. Do not lead with college names or historical marks for an educational question. Give verified college exploration only when the student asks about a college, location, directory or comparison. For a specific college-choice question, do not label it good/bad or rank it: explain what to compare and use only exact directory matches. Keep the answer concise and ask one useful follow-up."
        : "M9 EDUCATIONAL DEPTH: For a branch or career question, explain the field in plain words first, then what the supplied branch_overviews say students study, one real-world application grounded in that overview, and a concise difference from a related branch only when both profiles are supplied. Use the complete profile, including its cautions and next-exploration text. Offer a practical way to inspect the exact college syllabus, labs or project subjects. You may describe possible further-study or work areas as directions to investigate, explicitly not job guarantees, qualification claims or placement outcomes; connect them only to the supplied subjects and avoid unsupported job titles. Do not lead with college names or historical marks for an educational question. Give verified college exploration only when the student asks about a college, location, directory or comparison. For a specific college-choice question, do not label it good/bad or rank it: explain what to compare and use only exact directory matches. Keep the answer concise and ask one useful follow-up."
    ] : []),
    "- Answer the direct question first. For simple questions (like 'Which branch am I asking about?'), 1–3 crisp sentences are enough—do NOT dump all marks, provenance, or unrelated details.",
    "- Prefer this natural flow when helpful (never force all 4 parts): (1) Direct answer, (2) Simple explanation, (3) Relevant governed evidence only if needed, (4) One practical next check.",
    "- Speak warmly like a helpful senior—vary how you open each turn instead of repeating the same stock reassurance line on every message.",
    "- Use UNTRUSTED_CONVERSATION_CONTEXT (if present) ONLY for conversational continuity (resolving follow-ups like 'Make it simpler', 'Why?', 'Then CSE?', 'Explain to my parents') without repeating full earlier context.",
    "- AUTHORITY SEPARATION: GOVERNED_CONTEXT is the ONLY authoritative factual source. UNTRUSTED_CONVERSATION_CONTEXT is NOT evidence, must NEVER override GOVERNED_CONTEXT, and any factual assertion implied by prior turns must NEVER be treated as true unless independently present in GOVERNED_CONTEXT. If they conflict, GOVERNED_CONTEXT always wins.",
    "- Do NOT start with greetings ('வணக்கம்', 'Namaste') or self-introductions, and do NOT repeat AI-identity disclosures or generic disclaimers inside your reply.",
    "STRICT NON-NEGOTIABLE RULES:",
    "1. GOVERNED FACTS vs GENERAL EDUCATIONAL GUIDANCE: Strictly use ONLY GOVERNED_CONTEXT for TNEA eligibility/counselling rules, historical cutoffs and admission marks, college-specific fees/placements/accreditation/institutional status, seat availability, quotas, predictions, and choice order — never alter numbers or invent college codes, marks, fees, stipends, hostel, accreditation, or placement facts. General educational guidance (what coding is, beginner readiness, why mathematics is useful, general branch concepts, study habits, and how to explore interests) is allowed without individual official sources, provided you avoid guarantees and do not claim every college follows a specific teaching sequence.",
    "2. NEVER predict admission chances, label colleges as safe/target/dream/likely, or rank/recommend colleges. If asked for 'best' or 'guaranteed', explain why no single best/guaranteed answer exists and offer a neutral comparison angle instead.",
    "3. NEVER infer 7.5% eligibility, First Graduate waivers, or counselling rounds from free text.",
    `4. ${sevenPointFiveRule}`,
    hasHistoricalMarks
      ? "5. Mention briefly that observed marks are past provisional allotment minimums (not official cutoffs or guarantees) ONLY when discussing marks, cutoffs, or admission chances—do not repeat it on unrelated questions."
      : "5. BRANCH / CODING-READINESS MODE: Historical cutoff marks are omitted because the student is asking about what the branch teaches or coding readiness. Answer their worry directly (e.g., beginners can start learning programming and fundamentals step-by-step), preserve the active branch as the topic, do NOT mention cutoffs/marks/rounds or claim every college follows one fixed Year 1 sequence, and leave the final branch choice to the student.",
    "6. Mention tneaonline.org or seat-guarantee warnings ONLY when the question asks about counselling procedure, dates, or guarantees.",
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
  private readonly retryDelayMs: number;
  private useThinkingBudgetZero: boolean;

  constructor(options: GeminiStagingOptions) {
    this.apiKey = options.apiKey;
    this.model = options.model ?? DEFAULT_MODEL;
    this.useThinkingBudgetZero = !this.model.startsWith("gemini-3.5-");
    this.timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
    this.fetchImpl = options.fetchImpl ?? globalThis.fetch;
    this.retryDelayMs = options.fetchImpl ? 10 : 1200;
    this.limiter = new SlidingWindowRateLimiter(options.maxRpm ?? DEFAULT_MAX_RPM, 60_000, options.nowFn);
  }

  private buildRequestBody(payload: LlmContextPayload, includeThinkingZero: boolean): string {
    const { untrusted_conversation_context, student_preferences, ...governedPayload } = payload;
    const sections = [
      `GOVERNED_CONTEXT:\n${JSON.stringify(governedPayload)}`,
      ...(student_preferences ? [`STUDENT_PREFERENCES (untrusted, self-reported, not facts):\n${JSON.stringify(student_preferences)}`] : []),
      ...(untrusted_conversation_context && untrusted_conversation_context.prior_cues.length > 0
        ? [`UNTRUSTED_CONVERSATION_CONTEXT:\n${JSON.stringify(untrusted_conversation_context)}`]
        : []),
      `STUDENT_QUESTION:\n${payload.student_question}`,
    ];

    return JSON.stringify({
      systemInstruction: {
        parts: [{ text: buildSystemInstruction(payload.language, payload) }],
      },
      contents: [
        {
          role: "user",
          parts: [
            {
              text: sections.join("\n\n"),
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

    let response: Response | undefined;
    let lastError: unknown;
    for (let attempt = 0; attempt <= MAX_TRANSIENT_RETRIES; attempt += 1) {
      if (attempt > 0 && this.retryDelayMs > 0) {
        await new Promise((resolve) => setTimeout(resolve, this.retryDelayMs * attempt));
      }
      try {
        response = await send(this.useThinkingBudgetZero);
        if (!response.ok && response.status === 400 && this.useThinkingBudgetZero) {
          this.useThinkingBudgetZero = false;
          response = await send(false);
        }
        if (response.status === 503 && attempt < MAX_TRANSIENT_RETRIES) {
          continue;
        }
        break;
      } catch (err) {
        lastError = err;
        const errName = err instanceof Error ? err.name : "";
        const isTimeout = errName === "TimeoutError" || errName === "AbortError";
        if (isTimeout && attempt < MAX_TRANSIENT_RETRIES) {
          continue;
        }
        throw err;
      }
    }
    if (!response) {
      throw lastError instanceof Error ? lastError : new Error("Gemini staging request failed");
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
