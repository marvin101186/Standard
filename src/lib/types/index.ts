export type CategoryType = "income" | "expense";

export interface LiquidityCategory {
  id: string;
  name: string;
  type: CategoryType;
  /** Values in EUR cents (integer) for 12 months. Only meaningful for leaf nodes. */
  values: number[];
  subCategories: LiquidityCategory[];
}

export interface LiquidityDependency {
  id: string;
  /** Category whose values act as the source */
  sourceCategoryId: string;
  /** Category that receives the computed values */
  targetCategoryId: string;
  /** Percentage (0–100+) applied to the source value */
  percentage: number;
  /** Month offset: target[i] = source[i + offset]. Negative = earlier. */
  timingOffset: number;
}

export interface LiquidityScenario {
  id: string;
  name: string;
  categories: LiquidityCategory[];
  manualStartingBalances: (number | null)[];
  createdAt: string;
}

export interface LiquidityPlanDocument {
  categories: LiquidityCategory[];
  /** Per-month override for the starting balance (null = auto-calculated from previous month) */
  manualStartingBalances: (number | null)[];
  scenarios: LiquidityScenario[];
}

export type LogLevel = "info" | "navigation" | "update" | "error" | "warning";

export interface LogEntry {
  id: string;
  timestamp: string;
  level: LogLevel;
  message: string;
  meta?: Record<string, unknown>;
}

/** Computed cash-flow summary for one month */
export interface MonthSummary {
  monthIndex: number;
  startingBalance: number;
  totalIncome: number;
  totalExpense: number;
  netChange: number;
  endingBalance: number;
}

export type ViewMode = "monthly" | "weekly" | "daily";

export const MONTHS = [
  "Jan", "Feb", "Mär", "Apr", "Mai", "Jun",
  "Jul", "Aug", "Sep", "Okt", "Nov", "Dez",
] as const;

export const MONTHS_FULL = [
  "Januar", "Februar", "März", "April", "Mai", "Juni",
  "Juli", "August", "September", "Oktober", "November", "Dezember",
] as const;
