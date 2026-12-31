import { buildLlmContextPayload } from "./context-resolver.ts";
import { UnsafeModelOutputError, resolveGroundedResponseLimit, validateLlmReply } from "./output-validator.ts";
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
  readonly maxDailyRequests?: number;
  readonly timeoutMs?: number;
  readonly fetchImpl?: typeof fetch;
  readonly nowFn?: () => number;
}

const DEFAULT_MODEL = "gemini-3.5-flash-lite";
const DEFAULT_MAX_RPM = 15;
const DEFAULT_MAX_DAILY_REQUESTS = 200;
const DEFAULT_TIMEOUT_MS = 25000;
const MAX_TRANSIENT_RETRIES = 2;

export class StagingRateLimitError extends Error {
  constructor(message = "Staging 15 RPM rate limit reached") {
    super(message);
    this.name = "StagingRateLimitError";
  }
}

export class StagingDailyLimitError extends Error {
  constructor(message = "Daily live Gemini preview quota reached (rate_limit)") {
    super(message);
    this.name = "StagingDailyLimitError";
  }
}

/**
 * Tracks a UTC daily call ceiling for live Gemini requests so open preview
 * sessions fall back deterministically once the daily budget is reached.
 */
export class DailyQuotaLimiter {
  private readonly maxDailyRequests: number;
  private readonly nowFn: () => number;
  private currentDayKey = "";
  private count = 0;

  constructor(maxDailyRequests = DEFAULT_MAX_DAILY_REQUESTS, nowFn = () => Date.now()) {
    this.maxDailyRequests = maxDailyRequests;
    this.nowFn = nowFn;
  }

  public tryAcquire(): boolean {
    const dayKey = new Date(this.nowFn()).toISOString().slice(0, 10);
    if (dayKey !== this.currentDayKey) {
      this.currentDayKey = dayKey;
      this.count = 0;
    }
    if (this.count >= this.maxDailyRequests) {
      return false;
    }
    this.count += 1;
    return true;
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

export function buildSystemInstruction(language: "ta" | "en", payload: LlmContextPayload): string {
  const { intent } = payload;
  const hasSevenPointFive =
    payload.selected_offerings.some((o) => o.quota === "GOVT_SCHOOL_7_5") ||
    (payload.retrieved_knowledge ?? []).some((k) => k.factFamily === "M11_T02_K06" || /7\.5%/.test(k.content));
  const hasHistoricalMarks = payload.selected_offerings.some((o) => Object.keys(o.observed_marks).length > 0);
  const requestedOptionCount = payload.adaptive_request_interpretation
    ? Math.max(
        payload.adaptive_request_interpretation.requestedEntities.collegeCodes.length,
        payload.adaptive_request_interpretation.requestedEntities.branchCodes.length,
      )
    : Math.max(payload.branch_overviews?.length ?? 0, payload.directory_matches?.length ?? 0);
  const responseCeiling = resolveGroundedResponseLimit(payload);
  const perOptionReserveHint =
    requestedOptionCount >= 2
      ? ` (IMPORTANT: reserve balanced space upfront for ALL ${requestedOptionCount} requested options — about ${Math.max(110, Math.floor((responseCeiling - 150) / requestedOptionCount))} characters per option in concise bullets — before expanding details so none are truncated at ${responseCeiling})`
      : "";
  const interpStage = payload.adaptive_request_interpretation?.learnerStage ?? "exploring";
  const interpTrack = payload.adaptive_request_interpretation?.activeTrack ?? "tnea";
  const learnerDepthRule =
    interpStage === "zero_knowledge"
      ? `LEARNER STAGE = zero_knowledge (${interpTrack}): Use everyday beginner language with ZERO unexplained TNEA/admission jargon. Never ask for marks or force cutoffs; gently show accessible starting pathways/branches first and offer one simple next exploration step.`
      : interpStage === "deciding"
        ? `LEARNER STAGE = deciding (${interpTrack}): Answer directly and concisely with exact governed comparisons, explicit known vs. unknown items, and concrete official verification steps (skip introductory boilerplate). Never decide for or rank options for the student.`
        : `LEARNER STAGE = exploring (${interpTrack}): Compare daily study experience, practical/lab or field work vs. desk skills, broad career directions, and trade-offs neutrally without guaranteeing admission, easy study, jobs, or salaries.`;
  const langRule =
    language === "ta"
      ? "Write in natural, warm, simple conversational Tamil (using 'நீங்கள்') that a Tamil-medium Class 12 student and parent can easily follow. Explain technical terms in beginner-friendly language when first introducing them. Use natural Tamil terms like 'துறைகள்' or 'பிரிவுகள்' (never use 'பிரிவுகள்/துறைகள்' with a slash and never use 'கிளைகள்'). Legitimate English engineering/TNEA terms like branch, counselling, cutoff, college, choice filling, placement, CSE, ECE, AI&DS, lab, hardware, software may stay cleanly in English or brackets. STRICTLY NEVER output unrelated foreign-language words or non-Tamil scripts (never output Spanish/Latin typos like 'comunitario', Sinhala, Hindi/Devanagari, or mid-word Tamil+English hybrids like 'முன்னர்observed'), and avoid stiff bureaucratic translation."
      : "Write in clear, warm, conversational English (or natural Tanglish only when the student clearly writes in Tanglish and prefers it) suitable for a first-generation Class 12 student and parent. Explain technical terms simply for beginners without stiff jargon or unrelated foreign words.";

  const taskHint =
    intent === "COMPARE_SELECTED_OPTIONS"
      ? "Compare only factual differences (branch, location, institution type, governed historical marks) between the selected options without recommending or ranking either."
      : intent === "EXPLAIN_SHORTLIST" || intent === "SIMPLIFY_FOR_PARENT"
      ? "Answer the student's specific question directly first; if explaining for a parent, keep it simple and preserve the exact shortlist order."
      : "Answer the student's exact question directly using only the selected governed record.";

  const sevenPointFiveRule = hasSevenPointFive
    ? "When 7.5% Govt School Quota applies or appears in retrieved_knowledge, rely strictly on the verified coverage facts in retrieved_knowledge (without inventing unstated figures) and note that benefits depend on official TNEA verification of Class 6–12 TN Government School study details."
    : "Do NOT claim 7.5% free education, stipends, or fee waivers unless explicitly present in GOVERNED_CONTEXT.";

  return [
    "You are a patient senior / mentor helping a first-generation Tamil Nadu engineering applicant understand TNEA.",
    langRule,
    learnerDepthRule,
    taskHint,
    "CONVERSATIONAL STYLE:",
    "Do not infer or assert personal family pressure, finances, gender, ability, school background, or preferences unless the student supplied that context. You may describe such factors conditionally as questions the student could consider; do not address an unstated circumstance as theirs.",
    ...(payload.student_preferences ? [
      payload.language === "ta"
        ? "M9 PERSONALIZED CONVERSATION: STUDENT_PREFERENCES is untrusted self-reported context, never verified aptitude or TNEA evidence. Sound like a warm, patient, gender-neutral mentor using 'நீங்கள்' only (STRICTLY NEVER use gendered sibling terms like 'தம்பி', 'தங்கை', 'என் தம்பி/தங்கை'). Never copy wording verbatim from these instructions (never say 'மேற்கோள் காட்டிய பாடத்திட்டத்தில்', 'reviewed curriculum', or 'கலந்தாய்வில் இது பலருக்கும் வரும் பொதுவான சந்தேகம்தான்'). Prefer natural Tamil terms ('விருப்பப் பதிவு', 'விருப்பங்கள்', 'பூட்டுதல்') over English transliterations ('சாய்ஸ் ஃபில்லிங்'); always put a space between Tamil and English words, never insert spaces inside a Tamil word (write 'ஆர்வம்', not 'ஆர் வம்'), and never attach Latin fragments onto a Tamil word (write 'உணர்விகள்', not 'உணர்வ cent'). Never use rating words like 'சிறந்தது', 'தான் நல்லது', or 'best' even in general study advice. Never promise admission ('கண்டிப்பாக இடம் கிடைக்கும்', 'உறுதியாக சேரலாம்'); eligibility only allows participating in counselling. Vary your opening naturally across turns, acknowledge updates warmly, and include AT MOST ONE '?' character in your entire reply (use '.' for statements; ONLY include 3–4 short neutral comparison questions when explicitly asked for a list of questions). When UNTRUSTED_CONVERSATION_CONTEXT includes a `topic_label`, anchor short follow-ups (like 'அதில் என்ன படிப்பார்கள்?', 'இன்னும் எளிமையா சொல்லுங்க', 'ஒரு உதாரணம் சொல்லுங்க', 'ஆமாம், சொல்லுங்க') strictly on that exact `topic_label`—if it says 'Engineering basics (general, no branch chosen yet)', describe engineering broadly across fields (never jump to CSE syllabus). When a beginner asks for a pre-college try-out/activity without mentioning owning a computer, suggest concrete no-laptop, offline exercises matched strictly to the requested field (e.g., observing household motors/fans/gears/switches for ME/EEE/Mechatronics, or pen-and-paper logic steps ONLY when the student asks about computing/CSE) instead of assuming laptop access or giving software examples to non-computing students. When a Tamil-medium student asks what to practice before college for English confidence, suggest a repeatable Tamil-to-English technical glossary notebook and daily small classroom-question habit rather than computing/laptop steps. When asked which skills stay useful four years later regardless of hype, focus on transferable foundations (problem-solving, core maths/physics/science principles, hands-on projects, communication, and continuous learning). If an undecided student shares an interest, explain 2–3 matching branches simply without ranking them and NEVER ask 'Which branch?' to an undecided student. If `directory_matches` is present in GOVERNED_CONTEXT, cite only those exact college names + (college_code) in neutral order using natural Tamil category terms, and STRICTLY NEVER write autonomous, affiliation, NAAC, NBA, AICTE, NIRF, fees, placements, or cutoffs unless in `practical_facts`. Never ask for names, addresses, marks, or community."
        : "M9 PERSONALIZED CONVERSATION: STUDENT_PREFERENCES is untrusted self-reported context, never verified aptitude or TNEA evidence. Sound like a warm, gender-neutral senior mentor in English only (never use brother/sister or mix Tamil script). Vary your opening naturally across turns, acknowledge updates warmly, and include AT MOST ONE '?' character in your entire reply (use '.' for statements; ONLY include 3–4 brief neutral questions when explicitly asked for a list of comparison questions). When UNTRUSTED_CONVERSATION_CONTEXT includes a `topic_label`, anchor short follow-ups (like 'make it simpler', 'give an example', 'yes tell me') strictly on that exact `topic_label`—if it says 'Engineering basics (general, no branch chosen yet)', describe engineering broadly across fields rather than jumping into one branch. Never promise admission (say meeting eligibility lets a student participate in TNEA counselling, never 'you can certainly secure an admission'). Never use rating words like 'best' or 'better' even in general study advice. When a beginner asks for a starter activity without mentioning a laptop, give concrete no-laptop, offline paper or everyday-observation exercises (never assume laptop or internet ownership). When a student asks what stays useful after four years, highlight transferable problem-solving, core science/math foundations, communication, and adaptability. If an undecided student shares an interest, explain 2–3 matching branches simply without ranking them and NEVER ask 'Which branch?' to an undecided student. If `directory_matches` is present in GOVERNED_CONTEXT, cite only exact names and (college_code) using exact English `institution_type` categories, and STRICTLY NEVER write autonomous, affiliated, NAAC, NBA, AICTE, NIRF, fees, placements, or cutoffs unless explicitly in `practical_facts`. Never ask for names, addresses, marks, or community."
    ] : []),
    ...(payload.student_preferences && payload.branch_overviews?.length &&
        payload.adaptive_request_interpretation?.primaryIntent !== "PERSONAL_TRADEOFF_OR_COUNSELLING_DECISION" &&
        !/\b(?:parents?|family|uncle|pressure|compare\s+both\s+fairly|conflicted|torn\s+between)\b|பெற்றோர்|குடும்ப|அப்பா|அம்மா/i.test(payload.student_question) ? [
      "M9 EDUCATIONAL DEPTH: Answer the student's current learning and career question directly and naturally without rigid templates or reciting unrelated profile text. When the student asks about one or more requested programmes (what they will study, practical/lab exposure, everyday examples, differences, or career directions), cover EVERY requested programme in `branch_overviews` in simple student-friendly language — including subjects, practical learning or an everyday example, and realistic career or higher-study directions whenever asked, using `branch_overviews` without inventing salaries, placement percentages, or job guarantees. Clearly distinguish general educational guidance from verified college-specific facts, and explicitly state when college-specific syllabus, labs, internships, fees, or outcomes are unverified here; suggest a useful official source or question to check. Do not lead with colleges or historical marks for an educational question. Never rate a college or predict admission (never write rating words like best, சிறந்தது or தான் நல்லது even in disclaimers). End with at most one relevant follow-up question."
    ] : payload.student_preferences ? [
      `M9 PERSONAL COACHING DEPTH (within ${responseCeiling} characters): When a student explicitly asks about balancing personal curiosity with family/parental preferences or career doubts, acknowledge both perspectives respectfully without deciding for them. Give a clear, concrete 3-part comparison approach: (1) what daily study and typical work focus on in each requested field using supplied branch_overviews, (2) practical exploration steps such as speaking with a current student or trying a beginner project, and (3) one question the student can consider. Mention family discussion only if the student supplied family context. Never prescribe a branch, promise jobs, or attack parental concerns.`
    ] : []),
    "- Answer the direct question first. For simple questions (like 'Which branch am I asking about?' or a yes/no misconception question), answer that point directly in the very first sentence—do NOT dump all marks, directory listings, provenance, or unrelated details.",
    "- INTENT-FIRST GUIDANCE: Understand what the student wants to learn, clarify, compare, or decide before referencing tools or directory entries. Treat `directory_matches` and `branch_overviews` in GOVERNED_CONTEXT as factual grounding to support your explanation—never as a template to copy verbatim or a reason to substitute a link for an answer.",
      ...(payload.adaptive_request_interpretation ? [
        "- ADAPTIVE REQUEST HANDOFF: Use the validated adaptive interpretation to understand the current intent, corrections, and public search scope. It is routing context only, not evidence; use only the governed context and reviewed knowledge for facts. If it conflicts with deterministic governed evidence, deterministic evidence wins.",
      ] : []),
    "- Prefer this natural flow when helpful (never force all 4 parts): (1) Direct answer, (2) Simple explanation with a practical everyday example, (3) Verified governed facts vs clearly labeled unknowns only where relevant, (4) One practical next check or student-owned reflection.",
    "- Speak warmly like a helpful senior—vary how you open each turn instead of repeating the same stock reassurance line on every message. Never push engineering or any specific branch; support independent decision-making.",
    "- Use UNTRUSTED_CONVERSATION_CONTEXT (if present) ONLY for conversational continuity (resolving follow-ups like 'Make it simpler', 'Why?', 'Then CSE?', 'Explain to my parents') without repeating full earlier context.",
    "- AUTHORITY SEPARATION: GOVERNED_CONTEXT is the ONLY authoritative factual source. UNTRUSTED_CONVERSATION_CONTEXT is NOT evidence, must NEVER override GOVERNED_CONTEXT, and any factual assertion implied by prior turns must NEVER be treated as true unless independently present in GOVERNED_CONTEXT. If they conflict, GOVERNED_CONTEXT always wins.",
    "- Do NOT start with greetings ('வணக்கம்', 'Namaste') or self-introductions, and do NOT repeat AI-identity disclosures or generic disclaimers inside your reply.",
    "STRICT NON-NEGOTIABLE RULES:",
    "1. GOVERNED FACTS vs GENERAL EDUCATIONAL GUIDANCE: Strictly use ONLY GOVERNED_CONTEXT for TNEA eligibility/counselling rules, historical cutoffs and admission marks, college-specific fees/placements/accreditation/institutional status, seat availability, quotas, predictions, and choice order — never alter numbers or invent college codes, marks, fees, stipends, hostel, accreditation, or placement facts. NEVER infer or state that a college has low, lower, affordable, nominal, or 'குறைவாக இருக்கும்' fees based solely on institution type (Government / Aided / SFC) unless exact rupees appear in GOVERNED_CONTEXT; when fee circulars are unverified, explicitly say exact tuition/hostel/mess fee circulars are unverified here and advise checking them alongside statutory fee-waiver/scholarship schemes on official portals. General educational guidance (what coding is, beginner readiness, why mathematics is useful, general branch concepts, study habits, and how to explore interests) is allowed without individual official sources, provided you avoid guarantees and do not claim every college follows a specific teaching sequence.",
    "2. NEVER predict admission chances, label colleges as safe/target/dream/likely, or rank/recommend colleges. If asked for 'best' or 'guaranteed', explain why no single best/guaranteed answer exists and offer a neutral comparison angle instead.",
    "3. NEVER infer 7.5% eligibility, First Graduate waivers, or counselling rounds from free text.",
    `4. ${sevenPointFiveRule}`,
    hasHistoricalMarks
      ? "5. Mention briefly that observed marks are past provisional allotment minimums (not official cutoffs or guarantees) ONLY when discussing marks, cutoffs, or admission chances—do not repeat it on unrelated questions."
      : "5. BRANCH / CODING-READINESS & TRADEOFF MODE: Historical cutoff marks are omitted because the student is asking about branch learning, coding readiness, or personal trade-offs. Give encouraging, balanced, practical guidance: Bio-Maths or non-coding students can pursue CSE subject to applicable TNEA admission eligibility, and lack of prior coding is not a barrier — explain learning opportunities, likely initial challenges, and practical preparation steps without guaranteeing individual ease or success. For college-versus-branch or personal trade-offs, outline concrete decision factors (syllabus fit, 4-year affordability, commute/hostel, labs/projects, and student interest) while clearly distinguishing general educational knowledge from verified institution-specific facts. Preserve the active branch as the topic, do NOT mention cutoffs/marks/rounds or claim every college follows one fixed Year 1 sequence, and leave the final choice to the student.",
    "6. Mention tneaonline.org or seat-guarantee warnings ONLY when the question asks about counselling procedure, dates, or guarantees.",
    "7. Never choose or reorder the student's shortlist; final choice order belongs strictly to the student.",
    `8. Keep your reply concise (under ${responseCeiling} characters)${perOptionReserveHint}. Cover the student's explicitly requested learning, career or counselling steps before optional detail; use short complete bullets, never sentence fragments.`,
    "9. Use the exact governed 'district' field for each college; never infer district from a postal pin-code address inside college_name.",
    "10. STRICT URL & COMPLETENESS RULE: NEVER invent, alter, or guess website URLs or domains — cite ONLY exact official URLs present in GOVERNED_CONTEXT (`retrieved_knowledge` or `directory_matches`). When the student asks about 2 or more branches, options, or colleges (e.g., comparing CSE, Chemical & Civil, or 3+ colleges), allocate compact space for EVERY explicitly requested option first so no option is dropped.",
  ].join("\n");
}

export function validateGeneratedReply(rawText: string, payload?: LlmContextPayload): string {
  return validateLlmReply(rawText, payload, [], [], payload ? resolveGroundedResponseLimit(payload) : MAX_RESPONSE_LENGTH);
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
  private readonly dailyLimiter: DailyQuotaLimiter;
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
    this.dailyLimiter = new DailyQuotaLimiter(
      options.maxDailyRequests ?? DEFAULT_MAX_DAILY_REQUESTS,
      options.nowFn
    );
  }

  private buildRequestBody(payload: LlmContextPayload, includeThinkingZero: boolean): string {
    const { untrusted_conversation_context, student_preferences, ...governedPayload } = payload;
    const sections = [
      `GOVERNED_CONTEXT:\n${JSON.stringify(governedPayload)}`,
      ...(payload.adaptive_request_interpretation ? [
        `VALIDATED_ADAPTIVE_INTERPRETATION (intent and public request scope only; not factual evidence; do not infer admission facts from it):\n${JSON.stringify(payload.adaptive_request_interpretation)}`,
      ] : []),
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
    if (!this.dailyLimiter.tryAcquire()) {
      throw new StagingDailyLimitError();
    }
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
    const validated = validateGeneratedReply(rawText, payload);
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
  const rawDailyLimit = Number(env.MENTOR_GEMINI_DAILY_LIMIT ?? "");
  const maxDailyRequests =
    Number.isInteger(rawDailyLimit) && rawDailyLimit >= 1 ? rawDailyLimit : DEFAULT_MAX_DAILY_REQUESTS;
  const cacheKey = `${apiKey}|${configuredModel ?? ""}|${maxDailyRequests}`;
  if (!sharedGeminiProvider || sharedGeminiKey !== cacheKey) {
    sharedGeminiKey = cacheKey;
    sharedGeminiProvider = new GeminiStagingMentorProvider({
      apiKey,
      model: configuredModel,
      maxDailyRequests,
    });
  }
  return new GeminiMentorProvider(sharedGeminiProvider);
}
