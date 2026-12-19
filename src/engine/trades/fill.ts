/**
 * When an entry fills (07 §13 F1). A decision is taken at a bar's close, and
 * the entry fills at the next bar's open on the venue's grid (grid.ts), on the
 * side that fills (book.ts). An exit intent's fill bar is found the same way.
 *
 * Two things move a fill, and the type leaves room for both:
 * - the spread of the fill's half-hour (B12's tables) sets its price, which is
 *   an input here;
 * - a closure delays the fill to the reopen (R2.3, R2.5), which the venue's
 *   sessions (B4) give. Such a fill is "at-reopen": it fills after the bar F1
 *   names opens, at an instant inside the bar that holds the reopen.
 */
import { closeTime } from "../bars/grid";
import { type BarRef, barRefProblem, isPositiveFinite } from "./intent";

/**
 * The bar whose open an intent decided at `decision`'s close fills at: the
 * grid's next bar (F1). Throws when either bar is off the grid. Across a
 * closure it names the grid's slot, which the data does not have; the fill is
 * then delayed to the reopen ("at-reopen").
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
 * "at-bar-open": at the open of the bar F1 names. "at-reopen": a closure held
 * it, and it filled at the reopen, later than that open.
 */
export type FillTiming = "at-bar-open" | "at-reopen";

/** An entry's fill. */
export interface EntryFill {
  /**
   * The bar the entry filled in, on the rule's timeframe: F1's bar when
   * "at-bar-open", else the bar that holds the reopen. It is bar 1 of a time
   * exit (time-exit.ts).
   */
  readonly bar: BarRef;
  readonly timing: FillTiming;
  /** The instant it filled. */
  readonly time: number;
  /** The price, on the side that fills: the ask for a long, the bid for a short. */
  readonly price: number;
}

function atReopenProblem(scheduled: BarRef, fill: EntryFill, barClose: number): string | undefined {
  if (fill.time <= scheduled.openTime) {
    return "a fill at-reopen comes after the open of the bar F1 names";
  }
  if (fill.bar.openTime < scheduled.openTime) {
    return "a fill at-reopen is in the bar F1 names or a later one";
  }
  if (fill.time < fill.bar.openTime || fill.time >= barClose) {
    return "a fill at-reopen is inside its bar";
  }
  return undefined;
}

/** `decision` and `fill.bar` are on the grid. */
function timingProblem(decision: BarRef, fill: EntryFill): string | undefined {
  const scheduled = nextBar(decision);
  const problem = barRefProblem(scheduled);
  if (problem !== undefined) return `the fill bar F1 names: ${problem}`;
  if (fill.timing === "at-reopen") {
    return atReopenProblem(scheduled, fill, closeTime(fill.bar.openTime, fill.bar.timeframe));
  }
  if (fill.bar.openTime !== scheduled.openTime) {
    return "a fill at-bar-open is in the bar F1 names, the next after the decision bar";
  }
  return fill.time === fill.bar.openTime ? undefined : "a fill at-bar-open is at its bar's open";
}

/** Why `fill` cannot be the fill of an entry decided at `decision`'s close, or undefined. */
export function entryFillProblem(decision: BarRef, fill: EntryFill): string | undefined {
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
  return timingProblem(decision, fill);
}
