export interface ModelPricingUsdPerMillion {
  readonly model: string;
  readonly inputUsdPer1M: number;
  readonly outputUsdPer1M: number;
  readonly verifiedSourceDate: string;
}

export const VERIFIED_GEMINI_PRICING: Readonly<Record<string, ModelPricingUsdPerMillion>> = {
  "gemini-3.5-flash-lite": {
    model: "gemini-3.5-flash-lite",
    inputUsdPer1M: 0.30,
    outputUsdPer1M: 2.50,
    verifiedSourceDate: "2026-12-23",
  },
  "gemini-3.1-flash-lite": {
    model: "gemini-3.1-flash-lite",
    inputUsdPer1M: 0.25,
    outputUsdPer1M: 1.50,
    verifiedSourceDate: "2026-12-23",
  },
  "gemini-2.5-flash": {
    model: "gemini-2.5-flash",
    inputUsdPer1M: 0.30,
    outputUsdPer1M: 2.50,
    verifiedSourceDate: "2026-12-23",
  },
  "gemini-2.5-flash-lite": {
    model: "gemini-2.5-flash-lite",
    inputUsdPer1M: 0.10,
    outputUsdPer1M: 0.40,
    verifiedSourceDate: "2026-12-23",
  },
};

export const USD_TO_INR_CONSERVATIVE = 86;

export interface CostGuardConfig {
  readonly maxTotalCalls: number;
  readonly maxBudgetInr: number;
  readonly maxCallsPerTurn: number;
  readonly maxRetries: number;
  readonly liveApproved: boolean;
}

export const DEFAULT_EXPERIMENT_COST_GUARD: CostGuardConfig = {
  maxTotalCalls: 100,
  maxBudgetInr: 100,
  maxCallsPerTurn: 2,
  maxRetries: 1,
  liveApproved: false,
};

export class ExperimentCostLimitError extends Error {
  public readonly code: "CALL_LIMIT" | "BUDGET_LIMIT" | "TURN_CALL_LIMIT" | "LIVE_NOT_APPROVED";
  constructor(
    code: "CALL_LIMIT" | "BUDGET_LIMIT" | "TURN_CALL_LIMIT" | "LIVE_NOT_APPROVED",
    message: string
  ) {
    super(message);
    this.name = "ExperimentCostLimitError";
    this.code = code;
  }
}

export function estimateCallCostInr(
  model: string,
  inputTokens: number,
  outputTokens: number
): number {
  const pricing = VERIFIED_GEMINI_PRICING[model] ?? VERIFIED_GEMINI_PRICING["gemini-2.5-flash"];
  const usd =
    (inputTokens / 1_000_000) * pricing.inputUsdPer1M +
    (outputTokens / 1_000_000) * pricing.outputUsdPer1M;
  return Math.round(usd * USD_TO_INR_CONSERVATIVE * 1_000_000) / 1_000_000;
}

export class ExperimentCostGuard {
  public readonly config: CostGuardConfig;
  private totalCalls = 0;
  private totalInputTokens = 0;
  private totalOutputTokens = 0;
  private totalEstimatedInr = 0;
  private turnCalls = new Map<string, number>();

  constructor(config: Partial<CostGuardConfig> = {}) {
    this.config = { ...DEFAULT_EXPERIMENT_COST_GUARD, ...config };
  }

  public assertCanDispatch(turnId: string, isLiveHttpCall: boolean): void {
    if (isLiveHttpCall && !this.config.liveApproved) {
      throw new ExperimentCostLimitError(
        "LIVE_NOT_APPROVED",
        "Live Gemini API calls are blocked until LIVE_EXPERIMENT_APPROVED=1 is explicitly authorized by the owner."
      );
    }
    if (this.totalCalls >= this.config.maxTotalCalls) {
      throw new ExperimentCostLimitError(
        "CALL_LIMIT",
        `Experiment provider call cap reached (${this.totalCalls}/${this.config.maxTotalCalls}).`
      );
    }
    if (this.totalEstimatedInr >= this.config.maxBudgetInr) {
      throw new ExperimentCostLimitError(
        "BUDGET_LIMIT",
        `Experiment estimated budget cap reached (₹${this.totalEstimatedInr.toFixed(4)}/₹${this.config.maxBudgetInr}).`
      );
    }
    const perTurn = this.turnCalls.get(turnId) ?? 0;
    if (perTurn >= this.config.maxCallsPerTurn) {
      throw new ExperimentCostLimitError(
        "TURN_CALL_LIMIT",
        `Per-turn provider call cap reached for ${turnId} (${perTurn}/${this.config.maxCallsPerTurn}).`
      );
    }
  }

  public recordCall(
    turnId: string,
    model: string,
    inputTokens: number,
    outputTokens: number
  ): { readonly callCostInr: number } {
    this.totalCalls += 1;
    this.turnCalls.set(turnId, (this.turnCalls.get(turnId) ?? 0) + 1);
    this.totalInputTokens += inputTokens;
    this.totalOutputTokens += outputTokens;
    const callCostInr = estimateCallCostInr(model, inputTokens, outputTokens);
    this.totalEstimatedInr = Math.round((this.totalEstimatedInr + callCostInr) * 1_000_000) / 1_000_000;
    return { callCostInr };
  }

  public snapshot() {
    return {
      totalCalls: this.totalCalls,
      maxTotalCalls: this.config.maxTotalCalls,
      totalInputTokens: this.totalInputTokens,
      totalOutputTokens: this.totalOutputTokens,
      totalEstimatedInr: Math.round(this.totalEstimatedInr * 10000) / 10000,
      maxBudgetInr: this.config.maxBudgetInr,
      liveApproved: this.config.liveApproved,
    };
  }
}
