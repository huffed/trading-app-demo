/**
 * The pre-2015 hold-out (operator, 2026-12-14). Its dates and T0's cost cases are fixed from
 * review/data/holdout-manifest-2026-12-14.json by the rules written in review/log.md (2026-12-14) before the
 * pull ran, and are pre-registered in review/06-improvements.md. No rule or parameter is chosen on this data.
 * The three choices the reviewer's pass raised (Appendix A there) are the operator's: until they are set in
 * HOLDOUT_DECISIONS, every function that loads hold-out prices refuses to run.
 */
import type { PriceBar } from "../../../src/lib/market-data/types";
import { zoneOffsetMinutes } from "./ftmo";
import type { Member } from "./harness";
import { CANONICAL_PINS, loadPinnedFile, mergeBars, sessionDaily } from "./pins";

export const HOLDOUT_PINS = {
  h4: "review/data/xau-usd-h4-pinned-holdout-pre2015.json",
  d: "review/data/xau-usd-d-pinned-holdout-pre2015.json",
  h1: "review/data/xau-usd-h1-pinned-holdout-pre2015.json",
  m30: "review/data/xau-usd-m30-pinned-holdout-pre2015.json",
} as const;

/** The per-year spread table from the manifest (median and 90th percentile of the bid-ask spread at H4 bar
 *  close, bp, 2007 to 2014). The bars' bid and ask were not kept, so the pooled quantiles the rule asked for
 *  cannot be computed. */
const YEARS = ["2007", "2008", "2009", "2010", "2011", "2012", "2013", "2014"];
const SPREAD_MEDIAN_BY_YEAR = [6.802721088435374, 7.65906231194192, 5.204797465489055, 2.6966292134847816, 3.2154246845227252, 2.4168767047616657, 2.4723054248072502, 2.262121028375276];
const SPREAD_P90_BY_YEAR = [10.663416863431058, 25.681853202527094, 21.01016892175813, 7.359001530672318, 17.623629762785942, 7.304619684976379, 6.096727395894062, 4.18930386935966];
const medianOf = (xs: number[]): number => {
  const s = [...xs].sort((a, b) => a - b);
  return s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2;
};

/** The operator's decisions after the reviewer's pass (06-improvements.md Appendix A):
 *  - weekendDrop: drop bars opening Friday 17:00 to Sunday 17:00 New York (true), or keep them (false: then the
 *    start-date rule as written gives 2010, about 130 expected bets, and the operator's "too short" stop applies).
 *  - memberDrawdownStop: the snapshot's prop_firm.max_drawdown (10) stops a member for good once its own equity is
 *    10% below its start; "off" sets it to 0 in hold-out runs (it never fired in-sample: G1 found no signal_exit
 *    among 862 trades), "on" keeps it.
 *  - spread: "per-year" runs the engine with no spread and charges each trade its entry year's own spread after the
 *    run (spread enters P&L only, never fills); "stand-in" keeps the single median-of-yearly-medians figure. */
export const HOLDOUT_DECISIONS: {
  weekendDrop: boolean | "PENDING";
  memberDrawdownStop: "off" | "on" | "PENDING";
  spread: "per-year" | "stand-in" | "PENDING";
} = { weekendDrop: "PENDING", memberDrawdownStop: "PENDING", spread: "PENDING" };

export function assertDecided(): void {
  const d = HOLDOUT_DECISIONS;
  if (d.weekendDrop === "PENDING" || d.memberDrawdownStop === "PENDING" || d.spread === "PENDING") {
    throw new Error("hold-out decisions are pending with the operator (lib/holdout.ts HOLDOUT_DECISIONS); nothing runs on the hold-out");
  }
  if (d.weekendDrop === false) {
    throw new Error("without the weekend drop the start-date rule gives 2010 and about 130 expected bets: the operator's 'too short' stop applies");
  }
}

export const HOLDOUT = {
  /** S = 2007-01-01: with weekend bars dropped, every year from 2007 has at least 95% of the 2010-2014 median H4
   *  count (1,551), every intraweek gap over 6 bars after it is a year-end or Easter holiday, and the D pin holds
   *  229 sessions before it (06-improvements.md §1). */
  start: "2007-01-01T00:00:00.000Z",
  /** Trades count only if entered before this instant (the canonical pins' first bar is 2015-01-01T22:00Z). */
  endExclusive: "2015-01-01T00:00:00.000Z",
  /** The run continues on canonical bars to this instant so that trades entered before the end can close. */
  runThrough: "2015-04-01T00:00:00.000Z",
  /** The stand-in spread a side, bp: the larger of 0.4 and half the median of the yearly medians (1.478); the
   *  harsher case, half the median of the yearly 90th percentiles (4.506). */
  spreadBpsHeadline: Math.max(0.4, medianOf(SPREAD_MEDIAN_BY_YEAR) / 2),
  spreadBpsHarsher: medianOf(SPREAD_P90_BY_YEAR) / 2,
  /** FTMO's commission, a side, in percent (the harsher case only). */
  commissionPctHarsher: 0.0014,
} as const;

export type CostCase = "headline" | "harsher";

/** The spread a side the engine runs with: the stand-in, or 0 when the spread is charged per year after the run. */
export function runSpreadBps(c: CostCase): number {
  assertDecided();
  if (HOLDOUT_DECISIONS.spread === "per-year") {
    return 0;
  }
  return c === "headline" ? HOLDOUT.spreadBpsHeadline : HOLDOUT.spreadBpsHarsher;
}

/** The spread a side charged after the run for a trade entered at `entryDate` (0 under the stand-in). */
export function postHocSpreadBps(entryDate: string, c: CostCase): number {
  assertDecided();
  if (HOLDOUT_DECISIONS.spread !== "per-year") {
    return 0;
  }
  const k = YEARS.indexOf(entryDate.slice(0, 4));
  if (k < 0) {
    throw new Error(`no spread for entry year ${entryDate.slice(0, 4)}`);
  }
  return c === "headline" ? Math.max(0.4, SPREAD_MEDIAN_BY_YEAR[k] / 2) : SPREAD_P90_BY_YEAR[k] / 2;
}

/** The mean of the eight yearly headline spreads a side, bp (D2's comparators under the per-year spread). */
export function meanHeadlineSpread(): number {
  return SPREAD_MEDIAN_BY_YEAR.reduce((a, s) => a + Math.max(0.4, s / 2), 0) / SPREAD_MEDIAN_BY_YEAR.length;
}

/** Bars that open from Friday 17:00 to Sunday 17:00 New York. The canonical pins have none; the hold-out pull has
 *  720 such H4 bars and 318 such daily bars from 2007 (most flat, the rest a few ticks of Sunday pre-open quotes). */
export function isWeekendBar(date: string): boolean {
  const ms = Date.parse(date);
  const d = new Date(ms + zoneOffsetMinutes("America/New_York", ms) * 60_000);
  const dow = d.getUTCDay();
  const h = d.getUTCHours();
  return dow === 6 || (dow === 5 && h >= 17) || (dow === 0 && h < 17);
}

/** Hold-out H4 bars and close-stamped session dailies, weekend bars dropped, continued on the canonical bars to `runThrough`. */
export function holdoutSeries(): { h4: PriceBar[]; daily: PriceBar[] } {
  assertDecided();
  const h4 = mergeBars(
    loadPinnedFile(HOLDOUT_PINS.h4).bars.filter((b) => !isWeekendBar(b.date)),
    loadPinnedFile(CANONICAL_PINS.h4).bars.filter((b) => b.date < HOLDOUT.runThrough)
  );
  return { h4, daily: sessionDaily(holdoutDailyRaw()) };
}

/** Start-stamped session dailies of the hold-out, weekend bars dropped, continued to `runThrough`. */
export function holdoutDailyRaw(): PriceBar[] {
  assertDecided();
  return mergeBars(
    loadPinnedFile(HOLDOUT_PINS.d).bars.filter((b) => !isWeekendBar(b.date)),
    loadPinnedFile(CANONICAL_PINS.d).bars.filter((b) => b.date < HOLDOUT.runThrough)
  );
}

/** The members with their prop_firm spread and commission replaced, and the member drawdown stop set by the
 *  operator's decision; everything else unchanged. */
export function holdoutMembers(members: Member[], spreadBps: number, commissionPct = 0): Member[] {
  assertDecided();
  return members.map((m) => {
    if (!m.rules.prop_firm) {
      throw new Error(`${m.label}: no prop_firm block to set costs on`);
    }
    const pf: NonNullable<Member["rules"]["prop_firm"]> = {
      ...m.rules.prop_firm,
      spread_bps: spreadBps,
      commission_pct: commissionPct,
      ...(HOLDOUT_DECISIONS.memberDrawdownStop === "off" ? { max_drawdown: 0 } : {}),
    };
    return { ...m, rules: { ...m.rules, prop_firm: pf } };
  });
}

export function inHoldout(entryDate: string): boolean {
  return entryDate >= HOLDOUT.start && entryDate < HOLDOUT.endExclusive;
}
