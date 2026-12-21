/**
 * When an entry fills (07 §13 F1). A decision is taken at a bar's close, and
 * the entry fills at the next bar's open on the venue's grid (grid.ts), on the
 * side that fills (book.ts). An exit intent's fill bar is found the same way.
 *
 * Two things move a fill:
 * - the spread of the fill's half-hour (B12's tables) sets its price, which is
 *   an input here;
 * - a closure of the venue at F1's instant (the decision bar's close) delays
 *   the fill to the reopen (R2.3, R2.5). The closure is an input: the one that
 *   holds F1's instant, or none when the venue is open then. Once the runner
 *   is wired, it comes from the venue's calendar (B4's sessions); here it is
 *   taken as given, and only its agreement with the fill is checked.
 *
 * What is checked against the closure:
 * - with none, the fill is "at-bar-open": in F1's bar, at its open;
 * - with one, the closure holds F1's instant and the fill is "at-reopen": at or
 *   after the reopen, and at or before the open of the first bar of the rule's
 *   timeframe that starts at or after the reopen (F23: without finer bars the
 *   fill takes that bar's open; finer bars fill earlier, never later). Its bar
 *   is the grid bar that holds its instant.
 */
import { closeTime, latestClosedOpen } from "../bars/grid";
import { type BarRef, barRefProblem, isPositiveFinite } from "./intent";

/**
 * A span in which the venue takes no fill, [start, end), instants in
 * milliseconds: `end` is the reopen. B8 unifies it with B4's closure type.
 */
export interface Closure {
  readonly start: number;
  readonly end: number;
}

/**
 * The bar whose open an intent decided at `decision`'s close fills at: the
 * grid's next bar (F1). Throws when either bar is off the grid. Across a
 * closure it names the grid's slot; the fill then waits for the reopen.
 */
export function fillBarOf(decision: BarRef): BarRef {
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
 * "at-reopen": a closure held F1's instant, and it filled at the reopen.
 */
export type FillTiming = "at-bar-open" | "at-reopen";

/** An entry's fill. */
export interface EntryFill {
  /**
   * The bar the entry filled in, on the rule's timeframe: F1's bar when
   * "at-bar-open", else the grid bar that holds the fill's instant. It is bar 1
   * of a time exit (time-exit.ts).
   */
  readonly bar: BarRef;
  readonly timing: FillTiming;
  /** The instant it filled. */
  readonly time: number;
  /** The price, on the side that fills: the ask for a long, the bid for a short. */
  readonly price: number;
}

const iso = (t: number): string => new Date(t).toISOString();

/** The open of the first `timeframe` bar on the grid that starts at or after `instant`, or why there is none. */
function firstOpenAtOrAfter(instant: number, timeframe: BarRef["timeframe"]): number | string {
  try {
    const holding = closeTime(latestClosedOpen(instant, timeframe), timeframe);
    return holding === instant ? holding : closeTime(holding, timeframe);
  } catch (error) {
    return error instanceof Error ? error.message : String(error);
  }
}

function closureProblem(scheduled: BarRef, closure: Closure): string | undefined {
  const { start, end } = closure;
  if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || start >= end) {
    return `the closure ${String(start)} to ${String(end)} is not a span of whole-millisecond instants`;
  }
  if (scheduled.openTime >= start && scheduled.openTime < end) return undefined;
  return `the closure ${iso(start)} to ${iso(end)} does not hold F1's instant, ${iso(scheduled.openTime)}`;
}

function atReopenProblem(scheduled: BarRef, fill: EntryFill, closure: Closure): string | undefined {
  const problem = closureProblem(scheduled, closure);
  if (problem !== undefined) return problem;
  if (fill.timing !== "at-reopen") {
    return "F1's instant falls in a closure, so the fill is at-reopen, not at-bar-open";
  }
  if (fill.time < closure.end) {
    return `a fill at-reopen is at or after the reopen, ${iso(closure.end)}, not ${iso(fill.time)}`;
  }
  const latest = firstOpenAtOrAfter(closure.end, fill.bar.timeframe);
  if (typeof latest === "string") return latest;
  if (fill.time > latest) {
    return `a fill at-reopen is at or before ${iso(latest)}, the open of the first bar from the reopen (F23), not ${iso(fill.time)}`;
  }
  const holds =
    fill.bar.openTime <= fill.time && fill.time < closeTime(fill.bar.openTime, fill.bar.timeframe);
  return holds ? undefined : "a fill at-reopen is in the grid bar that holds its instant";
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

/**
 * Why `fill` cannot be the fill of an entry decided at `decision`'s close,
 * given `closure`, the venue's closure that holds F1's instant (undefined when
 * the venue is open then), or undefined.
 */
export function entryFillProblem(
  decision: BarRef,
  fill: EntryFill,
  closure: Closure | undefined
): string | undefined {
  const problem = barRefProblem(decision) ?? barRefProblem(fill.bar);
  if (problem !== undefined) return problem;
  if (fill.bar.timeframe !== decision.timeframe) {
    return `the fill bar is ${fill.bar.timeframe} and the decision bar ${decision.timeframe}`;
  }
  if (!Number.isSafeInteger(fill.time)) {
    return `the fill time ${String(fill.time)} is not an instant in whole milliseconds`;
  }
  if (!isPositiveFinite(fill.price)) {
    return `the fill price ${String(fill.price)} is not a positive finite price`;
  }
  const scheduled = nextBar(decision);
  const scheduledProblem = barRefProblem(scheduled);
  if (scheduledProblem !== undefined) return `the fill bar F1 names: ${scheduledProblem}`;
  return closure === undefined
    ? atBarOpenProblem(scheduled, fill)
    : atReopenProblem(scheduled, fill, closure);
}
