/**
 * Fixtures for the trade-record tests: three trades worked by hand (record.test.ts
 * gives the arithmetic). Every figure is a test value. Dates are in May 2025, when
 * New York is on EDT (UTC−4); the weekend closure, 16:57 New York on Friday to 18:14
 * on Sunday, is a test value, not a venue's hours. Nothing outside the tests imports it.
 */
import { type ClosureAtF1, type EntryFill } from "./fill";
import { type EntryIntent } from "./intent";
import { type Exit, type TradeParts } from "./record";
import { lotsForRisk } from "./sizing";

export function iso(text: string): number {
  const t = Date.parse(text);
  if (Number.isNaN(t)) throw new Error(`not an ISO instant: ${text}`);
  return t;
}

export const market = {
  riskPercent: 0.6,
  balanceAtDecision: 40_000,
  decisionClose: 2345.5,
  closeSide: "mid",
  spread: 0.4,
  priceStep: 0.05,
  contractSize: 50,
} as const;

// Trade A, a long. Decided at the close of Wednesday 14 May 2025's H4 bar at 05:00 New York
// (09:00Z); fills at the next bar's open, 09:00 New York (13:00Z). Risk 240, reference 2,345.70,
// distance 12.00, 0.4 lots (sizing.test.ts). It fills at 2,345.90, 0.20 above the reference.
// Its target is taken at 23:40 New York (03:40Z on 15 May), after a rollover: a swap of −3.75 and
// a commission of −1.25, test values the costs unit (B7) will compute.
export const longIntent: EntryIntent = {
  kind: "enter",
  ticker: "XAU/USD",
  side: "long",
  decision: { openTime: iso("2025-05-14T09:00:00Z"), timeframe: "H4" },
  stop: 2333.7,
  target: 2370.3,
  timeExit: { kind: "bars", bars: 7 },
  riskPercent: 0.6,
};
export const longEntry: EntryFill = {
  bar: { openTime: iso("2025-05-14T13:00:00Z"), timeframe: "H4" },
  timing: "at-bar-open",
  time: iso("2025-05-14T13:00:00Z"),
  price: 2345.9,
};
export const tradeA: TradeParts = {
  intent: longIntent,
  sizing: lotsForRisk({ ...market, side: "long", stop: 2333.7 }),
  closureAtF1: undefined,
  fillBars: "H4",
  entry: longEntry,
  lots: 0.4,
  exit: { time: iso("2025-05-15T03:40:00Z"), price: 2370.3, reason: "target" },
  commission: -1.25,
  swap: -3.75,
};

// Trade B, a short. Decided at the close of the M30 bar at 10:00 New York (14:00Z); fills at
// 10:30 New York (14:30Z) at the reference, the bid 2,345.30. Stop 2,353.30: distance 8.00,
// 0.6 lots.
export const shortIntent: EntryIntent = {
  kind: "enter",
  ticker: "XAU/USD",
  side: "short",
  decision: { openTime: iso("2025-05-14T14:00:00Z"), timeframe: "M30" },
  stop: 2353.3,
  riskPercent: 0.6,
};
export const tradeB: TradeParts = {
  intent: shortIntent,
  sizing: lotsForRisk({ ...market, side: "short", stop: 2353.3 }),
  closureAtF1: undefined,
  fillBars: "M30",
  entry: {
    bar: { openTime: iso("2025-05-14T14:30:00Z"), timeframe: "M30" },
    timing: "at-bar-open",
    time: iso("2025-05-14T14:30:00Z"),
    price: 2345.3,
  },
  lots: 0.6,
  exit: { time: iso("2025-05-14T16:00:00Z"), price: 2353.3, reason: "stop" },
  commission: -0.9,
  swap: 0,
};

// Trade W, a long decided at the close of Friday 16 May's H4 bar at 13:00 New York (17:00Z).
// F1's instant, Friday 21:00Z, is in the weekend closure, 20:57Z on Friday, reopening at 22:14Z on
// Sunday 18 May. On M5 fill data it fills at the first M5 open from the reopen, 22:15Z (F23), in
// Sunday's 21:00Z bar, at 2,346.10, 0.40 above the reference after the gap.
export const weekend: ClosureAtF1 = {
  start: iso("2025-05-16T20:57:00Z"),
  reopen: iso("2025-05-18T22:14:00Z"),
};
export const tradeW: TradeParts = {
  ...tradeA,
  intent: { ...longIntent, decision: { openTime: iso("2025-05-16T17:00:00Z"), timeframe: "H4" } },
  closureAtF1: weekend,
  fillBars: "M5",
  entry: {
    bar: { openTime: iso("2025-05-18T21:00:00Z"), timeframe: "H4" },
    timing: "at-reopen",
    time: iso("2025-05-18T22:15:00Z"),
    price: 2346.1,
  },
  exit: { time: iso("2025-05-19T05:20:00Z"), price: 2333.7, reason: "stop" },
  commission: 0,
  swap: 0,
};

export function withExit(parts: TradeParts, exit: Partial<Exit>): TradeParts {
  return { ...parts, exit: { ...parts.exit, ...exit } };
}

/** `parts` filled at `price` instead, everything else kept. */
export function withPrice(parts: TradeParts, price: number): TradeParts {
  return { ...parts, entry: { ...parts.entry, price } };
}
