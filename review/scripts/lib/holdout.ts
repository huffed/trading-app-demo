/**
 * The pre-2015 hold-out (operator, 2026-12-14). Its dates and T0's cost cases are fixed from
 * review/data/holdout-manifest-2026-12-14.json by the rules written in review/log.md (2026-12-14) before the
 * pull ran, and are pre-registered in review/06-improvements.md. No rule or parameter is chosen on this data.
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
 *  close, bp, 2007 to 2014). The bars' bid and ask were not kept, so the pooled quantiles the rule asks for
 *  cannot be computed; the stand-in is the median across the eight years of each yearly figure. */
const SPREAD_MEDIAN_BY_YEAR = [6.802721088435374, 7.65906231194192, 5.204797465489055, 2.6966292134847816, 3.2154246845227252, 2.4168767047616657, 2.4723054248072502, 2.262121028375276];
const SPREAD_P90_BY_YEAR = [10.663416863431058, 25.681853202527094, 21.01016892175813, 7.359001530672318, 17.623629762785942, 7.304619684976379, 6.096727395894062, 4.18930386935966];
const medianOf = (xs: number[]): number => {
  const s = [...xs].sort((a, b) => a - b);
  return s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2;
};

export const HOLDOUT = {
  /** S, fixed from the manifest by the rule in review/log.md: 2007 is the first year from which every year to
   *  2014 has at least 95% of the 2010-2014 median H4 count (2006 starts in March: 1,252 bars), and every
   *  intraweek gap after it is a year-end or Easter holiday or a weekend closure (06-improvements.md §1). */
  start: "2007-01-01T00:00:00.000Z",
  /** Trades count only if entered before this instant (the canonical pins' first bar is 2015-01-01T22:00Z). */
  endExclusive: "2015-01-01T00:00:00.000Z",
  /** The run continues on canonical bars to this instant so that trades entered before the end can close. */
  runThrough: "2015-04-01T00:00:00.000Z",
  /** Spread a side, in bp: the headline is the larger of 0.4 and half the median spread (1.478); the harsher
   *  case is half the 90th percentile (4.506). */
  spreadBpsHeadline: Math.max(0.4, medianOf(SPREAD_MEDIAN_BY_YEAR) / 2),
  spreadBpsHarsher: medianOf(SPREAD_P90_BY_YEAR) / 2,
  /** FTMO's commission, a side, in percent (the harsher case only). */
  commissionPctHarsher: 0.0014,
} as const;

/** Bars that open from Friday 17:00 to Sunday 17:00 New York. The canonical pins have none; the hold-out pull has
 *  720 such H4 bars and 318 such daily bars from 2007 (most flat, the rest a few ticks of Sunday pre-open quotes),
 *  so the hold-out run drops them on load. The pinned files are unchanged. */
export function isWeekendBar(date: string): boolean {
  const ms = Date.parse(date);
  const d = new Date(ms + zoneOffsetMinutes("America/New_York", ms) * 60_000);
  const dow = d.getUTCDay();
  const h = d.getUTCHours();
  return dow === 6 || (dow === 5 && h >= 17) || (dow === 0 && h < 17);
}

/** Hold-out H4 bars and close-stamped session dailies, weekend bars dropped, continued on the canonical bars to `runThrough`. */
export function holdoutSeries(): { h4: PriceBar[]; daily: PriceBar[] } {
  const h4 = mergeBars(
    loadPinnedFile(HOLDOUT_PINS.h4).bars.filter((b) => !isWeekendBar(b.date)),
    loadPinnedFile(CANONICAL_PINS.h4).bars.filter((b) => b.date < HOLDOUT.runThrough)
  );
  return { h4, daily: sessionDaily(holdoutDailyRaw()) };
}

/** Start-stamped session dailies of the hold-out, weekend bars dropped, continued to `runThrough`. */
export function holdoutDailyRaw(): PriceBar[] {
  return mergeBars(
    loadPinnedFile(HOLDOUT_PINS.d).bars.filter((b) => !isWeekendBar(b.date)),
    loadPinnedFile(CANONICAL_PINS.d).bars.filter((b) => b.date < HOLDOUT.runThrough)
  );
}

/** The members with their prop_firm spread (and commission) replaced; everything else unchanged. */
export function withCosts(members: Member[], spreadBps: number, commissionPct = 0): Member[] {
  return members.map((m) => {
    if (!m.rules.prop_firm) {
      throw new Error(`${m.label}: no prop_firm block to set costs on`);
    }
    const pf: NonNullable<Member["rules"]["prop_firm"]> = { ...m.rules.prop_firm, spread_bps: spreadBps, commission_pct: commissionPct };
    return { ...m, rules: { ...m.rules, prop_firm: pf } };
  });
}

export function inHoldout(entryDate: string): boolean {
  return entryDate >= HOLDOUT.start && entryDate < HOLDOUT.endExclusive;
}
