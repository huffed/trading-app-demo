/**
 * What a rule emits at a bar's close (07 R1.1, R1.3): an entry intent or an
 * exit intent. "Nothing" is the rule's own return value, which the rule's
 * signature (a later unit) gives; it has no type here.
 *
 * An intent names its decision bar, the bar at whose close it was taken. It
 * fills at the next bar's open on the grid (07 §13 F1, fill.ts), an entry on
 * the side that fills and an exit on the closing side (book.ts).
 *
 * There is no intent to move a stop or take part of a position: 07 R1.1 lists
 * none, so a rule cannot express one.
 */
import { type Timeframe } from "../bars/bar";
import { gridProblem } from "../bars/grid";
import { timeExitProblem } from "./time-exit";

export type Side = "long" | "short";

/** A bar on the venue's grid (07 R1.2), named by its open instant and timeframe. Its close comes from grid.ts. */
export interface BarRef {
  /** The instant the bar opens, in milliseconds since the epoch. */
  readonly openTime: number;
  readonly timeframe: Timeframe;
}

/**
 * A time exit counted in bars (07 R1.3, §13 F10): flat at bar N's close, the
 * fill bar being bar 1 (time-exit.ts). R1.3's other kind, a wall-clock time,
 * joins this union with F11's check that the time is on the grid of the
 * rule's bars.
 */
export interface BarsTimeExit {
  readonly kind: "bars";
  /** N: a whole number of 1 or more. */
  readonly bars: number;
}

export type TimeExit = BarsTimeExit;

/** Enter long or short, with a stop, and optionally a target and a time exit (07 R1.1, R1.3). */
export interface EntryIntent {
  readonly kind: "enter";
  /** The app's ticker ("XAU/USD"). */
  readonly ticker: string;
  readonly side: Side;
  /** The bar at whose close the decision was taken. */
  readonly decision: BarRef;
  /** The stop's price: below the reference for a long, above it for a short (sizing.ts). */
  readonly stop: number;
  /** The target's price: above the stop for a long, below it for a short. */
  readonly target?: number;
  readonly timeExit?: TimeExit;
  /**
   * The registered risk, in percent of the balance at the decision (07 §13 F8):
   * 0.5 is 0.5 %, not a fraction. More than 0 and at most 100.
   */
  readonly riskPercent: number;
}

/** Close the rule's open position on `ticker` (07 R1.1). It fills at the next bar's open, on the closing side. */
export interface ExitIntent {
  readonly kind: "exit";
  readonly ticker: string;
  readonly decision: BarRef;
}

export type Intent = EntryIntent | ExitIntent;

export const isPositiveFinite = (x: number): boolean => Number.isFinite(x) && x > 0;

/** Why `bar` is not a bar on the grid, or undefined. */
export function barRefProblem(bar: BarRef): string | undefined {
  const problem = gridProblem(bar.openTime, bar.timeframe);
  return problem === undefined ? undefined : `the ${bar.timeframe} bar ${problem}`;
}

function tickerProblem(ticker: string): string | undefined {
  return ticker.trim() === "" ? "the ticker is empty" : undefined;
}

function levelsProblem(intent: EntryIntent): string | undefined {
  const { side, stop, target } = intent;
  if (!isPositiveFinite(stop)) return `the stop ${String(stop)} is not a positive finite price`;
  if (target === undefined) return undefined;
  if (!isPositiveFinite(target)) {
    return `the target ${String(target)} is not a positive finite price`;
  }
  const beyond = side === "long" ? target > stop : target < stop;
  if (beyond) return undefined;
  const where = side === "long" ? "above" : "below";
  return `a ${side}'s target must be ${where} its stop (target ${String(target)}, stop ${String(stop)})`;
}

/** Why `riskPercent` is not a percentage of the balance above 0 and at most 100, or undefined. */
export function riskPercentProblem(riskPercent: number): string | undefined {
  if (Number.isFinite(riskPercent) && riskPercent > 0 && riskPercent <= 100) return undefined;
  return `the risk ${String(riskPercent)} % is not a percentage of the balance above 0 and at most 100`;
}

/** Why `intent` cannot be acted on, or undefined. */
export function entryIntentProblem(intent: EntryIntent): string | undefined {
  return (
    tickerProblem(intent.ticker) ??
    barRefProblem(intent.decision) ??
    levelsProblem(intent) ??
    (intent.timeExit === undefined ? undefined : timeExitProblem(intent.timeExit.bars)) ??
    riskPercentProblem(intent.riskPercent)
  );
}

/** Why `intent` cannot be acted on, or undefined. */
export function exitIntentProblem(intent: ExitIntent): string | undefined {
  return tickerProblem(intent.ticker) ?? barRefProblem(intent.decision);
}

/** Why `intent` cannot be acted on, or undefined. */
export function intentProblem(intent: Intent): string | undefined {
  switch (intent.kind) {
    case "enter":
      return entryIntentProblem(intent);
    case "exit":
      return exitIntentProblem(intent);
  }
}
