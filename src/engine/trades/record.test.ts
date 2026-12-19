/**
 * A closed trade built from its parts: the checks between them, the gross and
 * the net, and both R values (07 §13 F8, F9, F10, F14; R2.3, R2.9). Every
 * figure is a test value, worked by hand. Dates are in May 2025 (New York on
 * EDT, UTC−4). Run under three host zones: none of it reads the host's.
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { type EntryFill } from "./fill";
import { type EntryIntent } from "./intent";
import { type Exit, type TradeParts, tradeRecord } from "./record";
import { lotsForRisk } from "./sizing";

function iso(text: string): number {
  const t = Date.parse(text);
  if (Number.isNaN(t)) throw new Error(`not an ISO instant: ${text}`);
  return t;
}

const HOST_ZONES = [
  ["UTC", 0],
  ["Asia/Kathmandu", -345],
  ["America/Los_Angeles", 480],
] as const;

function underHostZone(zone: string, offsetJan2026: number): void {
  const saved = process.env.TZ;
  beforeAll(() => {
    process.env.TZ = zone;
  });
  afterAll(() => {
    if (saved === undefined) delete process.env.TZ;
    else process.env.TZ = saved;
  });
  it("runs under the host zone it names", () => {
    expect(new Date(iso("2026-01-01T12:00:00Z")).getTimezoneOffset()).toBe(offsetJan2026);
  });
}

const market = {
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
const longIntent: EntryIntent = {
  kind: "enter",
  ticker: "XAU/USD",
  side: "long",
  decision: { openTime: iso("2025-05-14T09:00:00Z"), timeframe: "H4" },
  stop: 2333.7,
  target: 2370.3,
  timeExit: { kind: "bars", bars: 7 },
  riskPercent: 0.6,
};
const longEntry: EntryFill = {
  bar: { openTime: iso("2025-05-14T13:00:00Z"), timeframe: "H4" },
  timing: "at-bar-open",
  time: iso("2025-05-14T13:00:00Z"),
  price: 2345.9,
};
const tradeA: TradeParts = {
  intent: longIntent,
  sizing: lotsForRisk({ ...market, side: "long", stop: 2333.7 }),
  entry: longEntry,
  lots: 0.4,
  exit: { time: iso("2025-05-15T03:40:00Z"), price: 2370.3, reason: "target" },
  commission: -1.25,
  swap: -3.75,
};

// Trade B, a short. Decided at the close of the M30 bar at 10:00 New York (14:00Z); fills at
// 10:30 New York (14:30Z) at the reference, the bid 2,345.30. Stop 2,353.30: distance 8.00,
// 0.6 lots.
const shortIntent: EntryIntent = {
  kind: "enter",
  ticker: "XAU/USD",
  side: "short",
  decision: { openTime: iso("2025-05-14T14:00:00Z"), timeframe: "M30" },
  stop: 2353.3,
  riskPercent: 0.6,
};
const tradeB: TradeParts = {
  intent: shortIntent,
  sizing: lotsForRisk({ ...market, side: "short", stop: 2353.3 }),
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

function withExit(parts: TradeParts, exit: Partial<Exit>): TradeParts {
  return { ...parts, exit: { ...parts.exit, ...exit } };
}

const REFUSALS = [
  [
    "an intent it cannot act on",
    { ...tradeA, intent: { ...longIntent, ticker: "" } },
    /ticker is empty/,
  ],
  [
    "a sizing for another stop",
    { ...tradeA, intent: { ...longIntent, stop: 2334.7 } },
    /intent's stop is 2334.7 and the sizing's 2333.7/,
  ],
  [
    "a sizing whose lots are not its inputs'",
    { ...tradeA, sizing: { ...tradeA.sizing, lots: 0.5 } },
    /its lots 0.5/,
  ],
  [
    "a fill in a bar F1 does not name",
    {
      ...tradeA,
      entry: {
        ...longEntry,
        bar: { openTime: iso("2025-05-14T17:00:00Z"), timeframe: "H4" },
        time: iso("2025-05-14T17:00:00Z"),
      },
    },
    /in the bar F1 names/,
  ],
  [
    "a long filled at its stop",
    { ...tradeA, entry: { ...longEntry, price: 2333.7 } },
    /long fills above its stop/,
  ],
  [
    "a short filled above its stop",
    { ...tradeB, entry: { ...tradeB.entry, price: 2353.8 } },
    /short fills below its stop/,
  ],
  ["zero lots", { ...tradeA, lots: 0 }, /0 lots is not a positive/],
  ["lots rounded up", { ...tradeA, lots: 0.45 }, /0.45 lots is above .* rounded up/],
  [
    "an exit before the fill",
    withExit(tradeA, { time: iso("2025-05-14T12:00:00Z") }),
    /not after the fill/,
  ],
  [
    "a time exit at the fill's instant",
    withExit(tradeA, { reason: "time", time: longEntry.time }),
    /time exit .* not after the fill/,
  ],
  [
    "an exit time that is not whole milliseconds",
    withExit(tradeA, { time: longEntry.time + 0.5 }),
    /exit time .* not an instant/,
  ],
  ["a zero exit price", withExit(tradeA, { price: 0 }), /exit price 0/],
  [
    "a target exit off the target",
    withExit(tradeA, { price: 2370.35 }),
    /at the target, never better/,
  ],
  [
    "a target exit with no target",
    withExit(tradeB, { reason: "target", price: 2321.1 }),
    /has no target/,
  ],
  ["a time exit with no time exit", withExit(tradeB, { reason: "time" }), /has no time exit/],
  [
    "a long's stop exit above its stop",
    withExit(tradeA, { reason: "stop", price: 2334.1 }),
    /long's stop fills at the stop or beyond/,
  ],
  [
    "a short's stop exit below its stop",
    withExit(tradeB, { price: 2350.1 }),
    /short's stop fills at the stop or beyond/,
  ],
  ["a positive commission", { ...tradeA, commission: 1.25 }, /commission 1.25 is not a charge/],
  ["a commission that is not a number", { ...tradeA, commission: Number.NaN }, /commission NaN/],
  ["a swap that is not a number", { ...tradeA, swap: Number.NaN }, /swap NaN is not finite/],
] satisfies [string, TradeParts, RegExp][];

describe.each(HOST_ZONES)("a closed trade's money and R, host zone %s", (zone, offset) => {
  underHostZone(zone, offset);

  it("works a long's target, where the fill was not the reference", () => {
    // Gross: (2,370.30 − 2,345.90) × 0.4 × 50 = 24.40 × 20 = 488.
    // Net: 488 − 1.25 − 3.75 = 483.
    // R_fill: 483 ÷ (12.20 × 0.4 × 50) = 483 ÷ 244 = 1.97950819672131…
    // R_nom: 483 ÷ 240 = 2.0125.
    const record = tradeRecord(tradeA);
    expect(record.gross).toBeCloseTo(488, 9);
    expect(record.net).toBeCloseTo(483, 9);
    expect(record.rFill).toBeCloseTo(483 / 244, 12);
    expect(record.rNom).toBeCloseTo(2.0125, 12);
    expect(record.sizing.balanceAtDecision).toBe(40_000);
    expect(record.sizing.reference).toBe(2345.7);
    expect(record.sizing.riskAmount).toBe(240);
  });

  it("works a short's stop, where the fill was the reference: R_fill equals R_nom", () => {
    // Gross: −(2,353.30 − 2,345.30) × 0.6 × 50 = −8.00 × 30 = −240. Net: −240 − 0.90 = −240.90.
    // R_fill: −240.90 ÷ (8.00 × 0.6 × 50) = −240.90 ÷ 240 = −1.00375; R_nom: −240.90 ÷ 240.
    const record = tradeRecord(tradeB);
    expect(record.gross).toBe(-240);
    expect(record.net).toBeCloseTo(-240.9, 9);
    expect(record.rFill).toBeCloseTo(-1.00375, 12);
    expect(record.rFill).toBe(record.rNom);
  });

  it("works a short's stop gapped through, beyond its level (R2.3)", () => {
    // Exit at 2,356.80: −(2,356.80 − 2,345.30) × 30 = −11.50 × 30 = −345. Net −345.90.
    // R: −345.90 ÷ 240 = −1.44125.
    const record = tradeRecord(withExit(tradeB, { price: 2356.8 }));
    expect(record.gross).toBeCloseTo(-345, 9);
    expect(record.rFill).toBeCloseTo(-1.44125, 12);
  });

  it("gives exactly −1 R_fill for a stop at its level with no costs", () => {
    // Gross: (2,333.70 − 2,345.90) × 0.4 × 50 = −244, the risk at the fill, so R_fill is −1.
    // R_nom: −244 ÷ 240 = −1.01666…, more than the 1R planned, since the fill was 0.20 further.
    const parts = {
      ...withExit(tradeA, { price: 2333.7, reason: "stop" }),
      commission: 0,
      swap: 0,
    };
    const record = tradeRecord(parts);
    expect(record.rFill).toBe(-1);
    expect(record.rNom).toBeCloseTo(-244 / 240, 12);
  });
});

describe.each(HOST_ZONES)("what a closed trade takes, host zone %s", (zone, offset) => {
  underHostZone(zone, offset);

  it("works a time exit on lots rounded down: R_fill and R_nom differ by the rounding alone", () => {
    // Stop 2,334.70: distance 2,345.70 − 2,334.70 = 11.00, lots 240 ÷ (11 × 50) = 0.43636…,
    // rounded down to a test lot step of 0.02: 21 steps, 0.42. It fills at the reference.
    // Time exit of 4 bars (F10): bar 1 is 13:00Z, bar 4 is 01:00Z on 15 May; flat at its close,
    // filled at 05:00Z at the bid, 2,350.10.
    // Gross: (2,350.10 − 2,345.70) × 0.42 × 50 = 4.40 × 21 = 92.4. No costs.
    // R_fill: 92.4 ÷ (11 × 0.42 × 50) = 92.4 ÷ 231 = 0.4. R_nom: 92.4 ÷ 240 = 0.385.
    const intent: EntryIntent = {
      ...longIntent,
      stop: 2334.7,
      timeExit: { kind: "bars", bars: 4 },
    };
    const sizing = lotsForRisk({ ...market, side: "long", stop: 2334.7 });
    expect(sizing.lots).toBeCloseTo(240 / 550, 12);
    const record = tradeRecord({
      intent,
      sizing,
      entry: { ...longEntry, price: 2345.7 },
      lots: 0.42,
      exit: { time: iso("2025-05-15T05:00:00Z"), price: 2350.1, reason: "time" },
      commission: 0,
      swap: 0,
    });
    expect(record.gross).toBeCloseTo(92.4, 9);
    expect(record.rFill).toBeCloseTo(0.4, 12);
    expect(record.rNom).toBeCloseTo(0.385, 12);
  });

  it("takes a rule's exit, and a price exit in the fill bar at the fill's instant (F14)", () => {
    const rule = withExit(tradeA, { reason: "rule", price: 2350.1 });
    expect(tradeRecord(rule).exit.reason).toBe("rule");
    const sameInstant = withExit(tradeA, { reason: "stop", price: 2333.7, time: longEntry.time });
    expect(tradeRecord(sameInstant).rFill).toBeLessThan(-1);
  });

  it("takes lots a billionth above the unrounded size, and nothing more", () => {
    const unrounded = tradeA.sizing.lots;
    expect(tradeRecord({ ...tradeA, lots: unrounded * (1 + 1e-10) }).lots).toBeGreaterThan(
      unrounded
    );
    expect(() => tradeRecord({ ...tradeA, lots: unrounded * (1 + 1e-8) })).toThrow(/rounded up/);
  });

  it("holds frozen copies of its parts", () => {
    const record = tradeRecord(tradeA);
    const parts = [record, record.intent, record.intent.decision, record.sizing, record.entry];
    for (const part of [...parts, record.entry.bar, record.exit]) {
      expect(Object.isFrozen(part)).toBe(true);
    }
    expect(record.intent).not.toBe(tradeA.intent);
    expect(record.intent).toEqual(tradeA.intent);
  });
});

describe.each(HOST_ZONES)("what a closed trade refuses, host zone %s", (zone, offset) => {
  underHostZone(zone, offset);

  it.each(REFUSALS)("refuses %s", (_, parts, problem) => {
    expect(() => tradeRecord(parts)).toThrow(problem);
  });

  it("refuses an exit reason outside the closed set, as an untyped row would carry it", () => {
    const exit = JSON.parse(
      `{"time": ${String(tradeA.exit.time)}, "price": 2370.3, "reason": "trailing"}`
    ) as Exit;
    expect(() => tradeRecord({ ...tradeA, exit })).toThrow(
      /reason "trailing" is not one of stop, target, time, rule/
    );
  });
});
