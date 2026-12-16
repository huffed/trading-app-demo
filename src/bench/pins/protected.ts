/**
 * The periods whose bars never enter this repository (07 R4.3), as the audit
 * ruled in review/locked-window.md at f6fd2c0 (its ruling of 16 December 2026):
 * - the hold-out: every bar that opens before 2015-01-01T00:00:00.000Z;
 * - the locked windows: from the Sunday reopen, 2026-07-12T22:00:00.000Z, to
 *   28 October 2026, extending forward as time passes. The second window,
 *   pinned on 11 December, lies inside it.
 *
 * The locked bound is held to a bar's close, not its open: on OANDA's grid a
 * D or H4 bar opens at 21:00 UTC that Sunday and holds Monday's prices. The
 * ruling's last in-sample bar closes at 21:00 UTC on Friday 10 July.
 *
 * Protected bars go only to the protected store (B11, a later unit); the
 * loader and the writer refuse them here. B11 reuses PROTECTED_PERIODS.
 */
import { type Bar, type Timeframe } from "../../engine/bars/bar";
import { TIMEFRAME_MINUTES, isoOf, refuse } from "./manifest";

export const PROTECTED_PERIODS = {
  ruling: "review/locked-window.md at f6fd2c0, the audit's ruling of 16 December 2026",
  /** A bar that opens before this instant is in the hold-out. */
  holdoutBefore: "2015-01-01T00:00:00.000Z",
  /** A bar that closes after this instant reaches into the locked windows. */
  lockedFrom: "2026-07-12T22:00:00.000Z",
} as const;

const HOLDOUT_BEFORE = Date.parse(PROTECTED_PERIODS.holdoutBefore);
const LOCKED_FROM = Date.parse(PROTECTED_PERIODS.lockedFrom);

/** The protected period a bar falls in, as the rule it breaks, or undefined when it is in-sample. */
export function protectedPeriodOf(openTime: number, timeframe: Timeframe): string | undefined {
  if (openTime < HOLDOUT_BEFORE) {
    return `it opens before ${PROTECTED_PERIODS.holdoutBefore}, in the hold-out (${PROTECTED_PERIODS.ruling})`;
  }
  if (openTime + TIMEFRAME_MINUTES[timeframe] * 60_000 > LOCKED_FROM) {
    return `it closes after ${PROTECTED_PERIODS.lockedFrom}, in the locked windows (${PROTECTED_PERIODS.ruling})`;
  }
  return undefined;
}

/** Refuses the first bar in a protected period, naming the bar and the rule. */
export function refuseProtected(bars: readonly Bar[], timeframe: Timeframe, where: string): void {
  bars.forEach((bar, i) => {
    const rule = protectedPeriodOf(bar.openTime, timeframe);
    if (rule !== undefined) {
      refuse(where, `bar ${String(i)} (${isoOf(bar.openTime)}) is protected: ${rule}`);
    }
  });
}
