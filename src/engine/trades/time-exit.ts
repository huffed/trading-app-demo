/**
 * Counting bars for a time exit (07 §13 F10): the fill bar is bar 1. "Exit
 * after N bars" means flat at bar N's close, filled at bar N+1's open on the
 * closing side.
 *
 * Bars are counted as the data's bars, by their index in the rule's closed
 * series (closed.ts), not as grid slots: a weekend or a holiday holds no bar
 * and counts for nothing. F10 does not say which across a closure. This reading
 * is the one under which the fill bar is a bar of the data when a closure
 * delays the fill (R2.3): it is then the rule's bar that holds the fill's
 * instant (fill.ts), at F23's one instant, the open of the first fill-data bar
 * at or after the reopen (the reopen itself when it is on that grid), which the
 * grid's slot after the decision bar need not be (Friday's 17:00 New York slot
 * is one the data does not have). The audit's planned
 * time-exit cases (F10's T09 and T10) are where it is confirmed.
 *
 * A bar missing inside a session is missing data, which the runner refuses
 * (R2.8); this count cannot see one.
 */

/** Which bars a time exit of N bars uses, by index in the rule's closed series. */
export interface TimeExitBars {
  /** Bar N: the position is flat at this bar's close. */
  readonly flatAtCloseOf: number;
  /** Bar N+1: the exit fills at this bar's open, on the closing side. */
  readonly fillsAtOpenOf: number;
}

/** Why `bars` is not a time exit's N (a whole number of 1 or more), or undefined. */
export function timeExitProblem(bars: number): string | undefined {
  if (Number.isSafeInteger(bars) && bars >= 1) return undefined;
  return `a time exit of ${String(bars)} bars is not a whole number of 1 or more`;
}

/**
 * The bars a time exit of `bars` (N) uses, from the index of the fill bar in
 * the rule's closed series. Refuses an N that is not a whole number of 1 or
 * more, and an index that is not a whole number of 0 or more.
 */
export function timeExitBars(fillIndex: number, bars: number): TimeExitBars {
  const problem = timeExitProblem(bars);
  if (problem !== undefined) throw new Error(`trades: ${problem}`);
  if (!Number.isSafeInteger(fillIndex) || fillIndex < 0) {
    throw new Error(
      `trades: the fill bar's index ${String(fillIndex)} is not a whole number of 0 or more`
    );
  }
  const fillsAtOpenOf = fillIndex + bars;
  if (!Number.isSafeInteger(fillsAtOpenOf)) {
    throw new Error(
      `trades: bar ${String(fillIndex)} plus ${String(bars)} bars is past the last whole index`
    );
  }
  return Object.freeze({ flatAtCloseOf: fillsAtOpenOf - 1, fillsAtOpenOf });
}
