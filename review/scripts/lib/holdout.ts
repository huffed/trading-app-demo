/**
 * The pre-2015 hold-out (operator, 2026-12-14). Its dates are fixed from review/data/holdout-manifest-2026-12-14.json
 * by the rules written in review/log.md (2026-12-14) before the pull ran, and are pre-registered in
 * review/06-improvements.md. No rule or parameter is chosen on this data.
 * The choices the reviewer's pass raised (Appendix A there) were the operator's; they are set in HOLDOUT_DECISIONS
 * (2026-12-14, second message).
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
 *  close, bp, 2007 to 2014). The bars' bid and ask were not kept, so pooled quantiles cannot be computed; under the
 *  operator's decision 3 these figures enter only the two reported cases, never the headline. */
const YEARS = ["2007", "2008", "2009", "2010", "2011", "2012", "2013", "2014"];
const SPREAD_MEDIAN_BY_YEAR = [6.802721088435374, 7.65906231194192, 5.204797465489055, 2.6966292134847816, 3.2154246845227252, 2.4168767047616657, 2.4723054248072502, 2.262121028375276];
const SPREAD_P90_BY_YEAR = [10.663416863431058, 25.681853202527094, 21.01016892175813, 7.359001530672318, 17.623629762785942, 7.304619684976379, 6.096727395894062, 4.18930386935966];

/** The operator's decisions of 2026-12-14 (second message), after the reviewer's pass (06-improvements.md §0):
 *  - weekendDrop: bars opening Friday 17:00 to Sunday 17:00 New York are dropped at every granularity, so S = 2007.
 *  - memberDrawdownStop "off": the snapshot's prop_firm.max_drawdown (10) is set to 0 in hold-out runs. It is an
 *    account rule, not an entry or exit rule; the live engine has none; it never bound in-sample. Whether and when
 *    each member would have crossed it is reported from the equity path.
 *  - spread "in-sample-model": T0 replicates the in-sample figure, so its headline carries the in-sample cost model
 *    (the snapshot's 0.4 bp spread a side, 0.5 bp slippage, swap A). Two cases are reported beside it and decide
 *    nothing: "as it was" (each entry year's own median spread, swap C_low) and "harsher" (each entry year's 90th
 *    percentile spread plus commission, swap A). Chosen by the operator after the yearly spread figures were known. */
export const HOLDOUT_DECISIONS = {
  decided: "2026-12-14",
  weekendDrop: true,
  memberDrawdownStop: "off",
  spread: "in-sample-model",
} as const;

/** Kept as a guard: every function that loads hold-out prices calls it. */
export function assertDecided(): void {
  const d: { weekendDrop: boolean; memberDrawdownStop: string } = HOLDOUT_DECISIONS;
  if (!d.weekendDrop || d.memberDrawdownStop !== "off") {
    throw new Error("hold-out decisions differ from the operator's of 2026-12-14 (lib/holdout.ts HOLDOUT_DECISIONS)");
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
  /** The in-sample cost model the headline carries (the snapshot's own prop_firm values; asserted in holdoutMembers). */
  headlineSpreadBps: 0.4,
  headlineSlippageBps: 0.5,
  /** FTMO's commission, a side, in percent (the harsher case only). */
  commissionPctHarsher: 0.0014,
} as const;

/** T0's three cost cases. Only the headline decides. */
export type CostCase = "headline" | "as_it_was" | "harsher";
export const COST_CASES: Record<CostCase, { swap: "A" | "C_low"; commissionPct: number; note: string }> = {
  headline: { swap: "A", commissionPct: 0, note: "the in-sample model: 0.4 bp spread and 0.5 bp slippage a side, swap A" },
  as_it_was: { swap: "C_low", commissionPct: 0, note: "each entry year's own median spread (half a side), 0.5 bp slippage, swap C_low" },
  harsher: { swap: "A", commissionPct: HOLDOUT.commissionPctHarsher, note: "each entry year's 90th-percentile spread (half a side), 0.5 bp slippage, 0.0014% commission a side, swap A" },
};

/** The spread a side the engine runs with: the snapshot's 0.4 bp for the headline; 0 for the per-year cases, whose
 *  spread is charged after the run (the engine charges spread on P&L only, never in fills). */
export function runSpreadBps(c: CostCase): number {
  return c === "headline" ? HOLDOUT.headlineSpreadBps : 0;
}

/** The spread a side charged after the run for a trade entered at `entryDate`: 0 for the headline; the entry year's
 *  half-median ("as it was") or half-90th-percentile ("harsher") from the manifest. */
export function postHocSpreadBps(entryDate: string, c: CostCase): number {
  if (c === "headline") {
    return 0;
  }
  const k = YEARS.indexOf(entryDate.slice(0, 4));
  if (k < 0) {
    throw new Error(`no spread for entry year ${entryDate.slice(0, 4)}`);
  }
  return c === "as_it_was" ? SPREAD_MEDIAN_BY_YEAR[k] / 2 : SPREAD_P90_BY_YEAR[k] / 2;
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

/** The members for a cost case: the engine's spread a side per `runSpreadBps`, the case's commission, and the member
 *  drawdown stop off (decision 2); everything else unchanged. It first asserts that the snapshot carries the in-sample
 *  cost model the headline claims to replicate. */
export function holdoutMembers(members: Member[], c: CostCase): Member[] {
  assertDecided();
  return members.map((m) => {
    const pf0 = m.rules.prop_firm;
    if (!pf0) {
      throw new Error(`${m.label}: no prop_firm block to set costs on`);
    }
    if (pf0.spread_bps !== HOLDOUT.headlineSpreadBps || pf0.slippage_bps !== HOLDOUT.headlineSlippageBps || (pf0.commission_pct ?? 0) !== 0) {
      throw new Error(`${m.label}: the snapshot's costs are not the in-sample model`);
    }
    const pf: NonNullable<Member["rules"]["prop_firm"]> = { ...pf0, spread_bps: runSpreadBps(c), commission_pct: COST_CASES[c].commissionPct, max_drawdown: 0 };
    return { ...m, rules: { ...m.rules, prop_firm: pf } };
  });
}

export function inHoldout(entryDate: string): boolean {
  return entryDate >= HOLDOUT.start && entryDate < HOLDOUT.endExclusive;
}
