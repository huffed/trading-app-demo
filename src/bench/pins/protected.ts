/**
 * The periods whose bars never enter this repository (07 R4.3), as the audit
 * ruled in review/locked-window.md at f6fd2c0 (its ruling of 16 December 2026):
 * - the hold-out: every bar that opens before 2015-01-01T00:00:00.000Z;
 * - the locked windows: from the Sunday reopen, 2026-07-12T22:00:00.000Z, to
 *   28 October 2026, extending forward as time passes. The second window,
 *   pinned on 11 December, lies inside it.
 *
 * The ruling is about gold. Until the audit rules on another market, these
 * periods apply to every ticker: that fails closed.
 *
 * The locked bound is held to a bar's close, not its open: on OANDA's grid a
 * D or H4 bar opens at 21:00 UTC that Sunday and holds Monday's prices. A
 * timeframe label can be wrong, so a guard that does not depend on it also
 * refuses any bar that opens at or after the last in-sample close, 21:00 UTC
 * on Friday 10 July (the M30 pin's last close). Gold trades no bar between
 * then and the reopen, so the guard changes nothing for a true series. The
 * label itself is held to the data: in two or more bars, some step between
 * consecutive opens must equal it. The limit that remains: open times cannot
 * show the true length of a pin's last bar. A single-bar pin, or a last bar
 * longer than its label, can reach past its labelled close unseen; the guard
 * refuses only such a bar that opens at or after the in-sample end. (A bar
 * that is not last is bounded by the next bar's open, which is checked.)
 *
 * Protected bars go only to the protected store (B11, a later unit); the
 * reader and the writer refuse them here, and raw pins, whose dates cannot be
 * read, are neither written, registered nor read. B11 reuses PROTECTED_PERIODS.
 */
import { type Bar, type Timeframe } from "../../engine/bars/bar";
import { TIMEFRAME_MINUTES, isoOf, refuse } from "./manifest";

export const PROTECTED_PERIODS = {
  ruling: "review/locked-window.md at f6fd2c0, the audit's ruling of 16 December 2026",
  /** A bar that opens before this instant is in the hold-out. */
  holdoutBefore: "2015-01-01T00:00:00.000Z",
  /** A bar that opens at or after this instant is protected, whatever its timeframe label says. */
  inSampleEnd: "2026-07-10T21:00:00.000Z",
  /** A bar that closes after this instant reaches into the locked windows. */
  lockedFrom: "2026-07-12T22:00:00.000Z",
} as const;

const HOLDOUT_BEFORE = Date.parse(PROTECTED_PERIODS.holdoutBefore);
const IN_SAMPLE_END = Date.parse(PROTECTED_PERIODS.inSampleEnd);
const LOCKED_FROM = Date.parse(PROTECTED_PERIODS.lockedFrom);
const RULING = `(${PROTECTED_PERIODS.ruling}; every ticker, until the audit rules otherwise)`;

/** The protected period a bar falls in, as the rule it breaks, or undefined when it is in-sample. */
export function protectedPeriodOf(openTime: number, timeframe: Timeframe): string | undefined {
  const close = openTime + TIMEFRAME_MINUTES[timeframe] * 60_000;
  if (!Number.isFinite(close)) return `its close is not a finite instant, so its period is unknown`;
  if (openTime < HOLDOUT_BEFORE) {
    return `it opens before ${PROTECTED_PERIODS.holdoutBefore}, in the hold-out ${RULING}`;
  }
  if (close > LOCKED_FROM) {
    return `it closes after ${PROTECTED_PERIODS.lockedFrom}, in the locked windows ${RULING}`;
  }
  if (openTime >= IN_SAMPLE_END) {
    return `it opens at or after ${PROTECTED_PERIODS.inSampleEnd}, the last in-sample close; gold has no bar before the locked windows' reopen, so its timeframe label is wrong or it is locked ${RULING}`;
  }
  return undefined;
}

/** An open time as ISO text, or as the number when no date has it, so the refusal itself cannot throw. */
function label(ms: number): string {
  return Number.isNaN(new Date(ms).getTime()) ? String(ms) : isoOf(ms);
}

/**
 * A bar's close comes from its timeframe label, so the label is held to the
 * data: in two or more bars, at least one step between consecutive opens must
 * equal the timeframe's length. Otherwise a monthly bar labelled M1 would seem
 * to close a minute after it opens.
 */
function refuseUncheckedLabel(bars: readonly Bar[], timeframe: Timeframe, where: string): void {
  const length = TIMEFRAME_MINUTES[timeframe] * 60_000;
  const steps = bars.slice(1).map((bar, i) => bar.openTime - (bars[i]?.openTime ?? Number.NaN));
  if (steps.length > 0 && !steps.includes(length)) {
    refuse(
      where,
      `no step between consecutive opens is ${String(TIMEFRAME_MINUTES[timeframe])} minutes, so the bars are not ${timeframe} bars and their closes cannot be known`
    );
  }
}

/**
 * Refuses the first bar in a protected period, naming the bar and the rule,
 * then a series whose steps contradict its timeframe label. What open times
 * cannot show is the true length of a pin's last bar (above).
 */
export function refuseProtected(bars: readonly Bar[], timeframe: Timeframe, where: string): void {
  bars.forEach((bar, i) => {
    const rule = protectedPeriodOf(bar.openTime, timeframe);
    if (rule !== undefined) {
      refuse(where, `bar ${String(i)} (${label(bar.openTime)}) is protected: ${rule}`);
    }
  });
  refuseUncheckedLabel(bars, timeframe, where);
}

/** Why a raw pin is refused everywhere: by the writer, the registry, the reports and the reader. */
export const RAW_PINS_WAIT =
  "its dates cannot be checked against the protected periods (07 R4.3), so raw pins wait for B11's protected store: here they are neither written, registered, reported nor read";
