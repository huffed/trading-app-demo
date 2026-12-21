/**
 * When an entry fills (07 §13 F1). A decision is taken at a bar's close, and
 * the entry fills at the next bar's open on the venue's grid (grid.ts), on the
 * side that fills (book.ts). An exit intent's fill bar is found the same way.
 *
 * Two things move a fill:
 * - the spread of the fill's half-hour (B12's tables) sets its price, which is
 *   an input here;
 * - the venue being closed at F1's instant (the decision bar's close) delays
 *   the fill to the reopen (R2.3, R2.5). That is an input, `ClosureAtF1`: when
 *   the closure holding F1's instant began, and when the venue is next open,
 *   past any closures that follow it. Once the runner is wired, it comes from
 *   the venue's calendar (B4's `closureAt` and `nextOpen`); here it is taken as
 *   given, and only its agreement with the fill is checked (D-80).
 *
 * What is checked:
 * - with no closure, the fill is "at-bar-open": in F1's bar, at its open;
 * - with one, it holds F1's instant and the fill is "at-reopen", at one
 *   instant: the open of the first bar of the fill data's timeframe that
 *   starts at or after the reopen (F23). The fill data are the bars the fill is
 *   read from: finer bars around the break where the registration names them,
 *   else the rule's own. On M1 data a reopen on the minute is that instant
 *   itself; on M5 data a reopen at 18:14 fills at 18:15. Its bar is the rule's
 *   grid bar that holds the instant.
 * - The fill data's timeframe is never coarser than the rule's.
 *
 * Not checked: that the venue is open at that instant. On D fill data the
 * first bar from an evening reopen is the next day's, which opens inside that
 * day's closure, and R2.5 forbids a fill there; refusing it needs the calendar
 * (B4's `isOpen`), which B8 wires (D-80). On H4 data, after an evening reopen,
 * the first H4 open is 21:00 New York, when the venue is open.
 */
import { TIMEFRAMES, type Timeframe, isTimeframe } from "../bars/bar";
import { closeTime, latestClosedOpen } from "../bars/grid";
import {
  type BarRef,
  barRefProblem,
  gridRefusalOrRethrow,
  isInstant,
  isPositiveFinite,
} from "./intent";

/**
 * The venue closed at F1's instant, as far as its reopen. B8 replaces it with
 * B4's types and fills it from B4's calendar (D-80).
 */
export interface ClosureAtF1 {
  /** When the closure that holds F1's instant began: B4's `closureAt(spec, F1).start`. */
  readonly start: number;
  /**
   * When the venue is next open: B4's `nextOpen(spec, F1)`, past any closures
   * that follow one another (a weekend into a holiday). Never
   * `closureAt(spec, F1).end`, which is only the first link of such a chain.
   */
  readonly reopen: number;
}

/**
 * The bar whose open an intent decided at `decision`'s close fills at: the
 * grid's next bar (F1). Throws when either bar is off the grid, or the
 * timeframe is not one the grid knows. Across a closure it names the grid's
 * slot; the fill then waits for the reopen.
 */
export function fillBarOf(decision: BarRef): BarRef {
  const decisionProblem = barRefProblem(decision);
  if (decisionProblem !== undefined) {
    throw new Error(`trades: the decision bar: ${decisionProblem}`);
  }
  const fillBar = nextBar(decision);
  const problem = barRefProblem(fillBar);
  if (problem !== undefined) throw new Error(`trades: the fill bar: ${problem}`);
  return Object.freeze(fillBar);
}

/** The grid's bar after `bar`, which may itself be off the grid; throws when `bar` is. */
function nextBar(bar: BarRef): BarRef {
  return { openTime: closeTime(bar.openTime, bar.timeframe), timeframe: bar.timeframe };
}

/**
 * "at-bar-open": at the open of the bar F1 names, the venue open then.
 * "at-reopen": the venue was closed at F1's instant, and it filled at F23's one
 * instant, the open of the first fill-data bar at or after the reopen (the
 * reopen itself when it is on that grid).
 */
export type FillTiming = "at-bar-open" | "at-reopen";

const TIMINGS: readonly string[] = ["at-bar-open", "at-reopen"];

/** An entry's fill. */
export interface EntryFill {
  /**
   * The bar the entry filled in, on the rule's timeframe: F1's bar when
   * "at-bar-open", else the rule's grid bar that holds the fill's instant. It
   * is bar 1 of a time exit (time-exit.ts).
   */
  readonly bar: BarRef;
  readonly timing: FillTiming;
  /** The instant it filled. */
  readonly time: number;
  /** The price, on the side that fills: the ask for a long, the bid for a short. */
  readonly price: number;
}

/** Instants here are bounded to Date's range, so every one can be printed. */
const iso = (t: number): string => new Date(t).toISOString();

/**
 * The open of the first `timeframe` bar on the grid that starts at or after
 * `instant`, or the grid's refusal of it; any other throw is rethrown
 * (`gridRefusalOrRethrow`).
 */
function firstOpenAtOrAfter(instant: number, timeframe: Timeframe): number | string {
  try {
    const holding = closeTime(latestClosedOpen(instant, timeframe), timeframe);
    return holding === instant ? holding : closeTime(holding, timeframe);
  } catch (error) {
    return gridRefusalOrRethrow(error);
  }
}

function closureProblem(scheduled: BarRef, closure: ClosureAtF1): string | undefined {
  const { start, reopen } = closure;
  if (!isInstant(start) || !isInstant(reopen) || start >= reopen) {
    return `the closure from ${String(start)} to the reopen at ${String(reopen)} is not a span of instants`;
  }
  if (scheduled.openTime >= start && scheduled.openTime < reopen) return undefined;
  return `the closure from ${iso(start)} to the reopen at ${iso(reopen)} does not hold F1's instant, ${iso(scheduled.openTime)}`;
}

function atReopenProblem(
  scheduled: BarRef,
  fill: EntryFill,
  closure: ClosureAtF1,
  fillBars: Timeframe
): string | undefined {
  const problem = closureProblem(scheduled, closure);
  if (problem !== undefined) return problem;
  if (fill.timing !== "at-reopen") {
    return "F1's instant falls in a closure, so the fill is at-reopen, not at-bar-open";
  }
  if (fill.time < closure.reopen) {
    return `a fill at-reopen cannot come before the reopen, ${iso(closure.reopen)}; it is at ${iso(fill.time)}`;
  }
  const due = firstOpenAtOrAfter(closure.reopen, fillBars);
  if (typeof due === "string") return due;
  if (fill.time !== due) {
    return `a fill at-reopen is at ${iso(due)}, the open of the first ${fillBars} bar at or after the reopen (F23), not ${iso(fill.time)}`;
  }
  const holds =
    fill.bar.openTime <= fill.time && fill.time < closeTime(fill.bar.openTime, fill.bar.timeframe);
  return holds ? undefined : "a fill at-reopen is in the rule's grid bar that holds its instant";
}

function atBarOpenProblem(scheduled: BarRef, fill: EntryFill): string | undefined {
  if (fill.timing !== "at-bar-open") {
    return "a fill at-reopen needs the closure that holds F1's instant; with none, the venue is open then";
  }
  if (fill.bar.openTime !== scheduled.openTime) {
    return "a fill at-bar-open is in the bar F1 names, the next after the decision bar";
  }
  return fill.time === fill.bar.openTime ? undefined : "a fill at-bar-open is at its bar's open";
}

function fillBarsProblem(fillBars: Timeframe, rule: Timeframe): string | undefined {
  if (!isTimeframe(fillBars)) {
    return `the fill data's timeframe "${String(fillBars)}" is not one the grid knows`;
  }
  if (TIMEFRAMES.indexOf(fillBars) <= TIMEFRAMES.indexOf(rule)) return undefined;
  return `the fill data's timeframe, ${fillBars}, is coarser than the rule's, ${rule}`;
}

/** The fill's own fields, its bar and the decision bar's agreement, before its timing. */
function fieldsProblem(decision: BarRef, fill: EntryFill): string | undefined {
  const decisionProblem = barRefProblem(decision);
  if (decisionProblem !== undefined) return `the decision bar: ${decisionProblem}`;
  const fillBarProblem = barRefProblem(fill.bar);
  if (fillBarProblem !== undefined) return `the fill bar: ${fillBarProblem}`;
  if (fill.bar.timeframe !== decision.timeframe) {
    return `the fill bar is ${fill.bar.timeframe} and the decision bar ${decision.timeframe}`;
  }
  if (!TIMINGS.includes(fill.timing)) {
    return `the fill's timing "${fill.timing}" is not one of ${TIMINGS.join(", ")}`;
  }
  if (!isInstant(fill.time)) return `the fill time ${String(fill.time)} is not an instant`;
  if (!isPositiveFinite(fill.price)) {
    return `the fill price ${String(fill.price)} is not a positive finite price`;
  }
  return undefined;
}

/**
 * Why `fill` cannot be the fill of an entry decided at `decision`'s close, or
 * undefined. `closure` is the venue's closure at F1's instant, as far as its
 * reopen, or undefined when the venue is open then; `fillBars` is the
 * timeframe of the bars the fill is read from, which sets the one instant an
 * at-reopen fill takes (F23).
 */
export function entryFillProblem(
  decision: BarRef,
  fill: EntryFill,
  closure: ClosureAtF1 | undefined,
  fillBars: Timeframe
): string | undefined {
  const problem = fieldsProblem(decision, fill) ?? fillBarsProblem(fillBars, decision.timeframe);
  if (problem !== undefined) return problem;
  const scheduled = nextBar(decision);
  const scheduledProblem = barRefProblem(scheduled);
  if (scheduledProblem !== undefined) return `the fill bar F1 names: ${scheduledProblem}`;
  return closure === undefined
    ? atBarOpenProblem(scheduled, fill)
    : atReopenProblem(scheduled, fill, closure, fillBars);
}
