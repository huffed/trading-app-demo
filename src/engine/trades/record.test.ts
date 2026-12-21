/**
 * A closed trade built from its parts: the checks between them, the gross and
 * the net, and both R values (07 §13 F8, F9, F10, F14; R2.3, R2.9). Every
 * figure is a test value, worked by hand; the trades are in testing.ts. Run
 * under three host zones: none of it reads the host's.
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { type EntryIntent } from "./intent";
import { type Exit, type TradeParts, tradeRecord } from "./record";
import { lotsForRisk } from "./sizing";
import {
  iso,
  longEntry,
  longIntent,
  market,
  shortIntent,
  tradeA,
  tradeB,
  tradeW,
  weekend,
  withExit,
  withPrice,
} from "./testing";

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
  ["a long filled at its stop", withPrice(tradeA, 2333.7), /long fills above its stop/],
  ["a short filled above its stop", withPrice(tradeB, 2353.8), /short fills below its stop/],
  // An entry that gapped past its target: 07 does not say what such an entry does.
  [
    "a long filled at its target",
    withPrice(tradeA, 2370.3),
    /long fills below its target .* gapped/,
  ],
  ["a long filled above its target", withPrice(tradeA, 2371.1), /long fills below its target/],
  [
    "a short filled below its target",
    {
      ...tradeB,
      intent: { ...shortIntent, target: 2340.1 },
      entry: { ...tradeB.entry, price: 2339.9 },
    },
    /short fills above its target .* gapped past it/,
  ],
  [
    "a short filled at its target",
    {
      ...tradeB,
      intent: { ...shortIntent, target: 2340.1 },
      entry: { ...tradeB.entry, price: 2340.1 },
    },
    /short fills above its target .* gapped past it/,
  ],
  // The closing side at the fill, a whole spread of 0.40 away, at or beyond the stop: taken at once.
  // A long at 2,333.75: its bid 2,333.35 is through its stop, 2,333.70 (R_fill would be −8). A long
  // at 2,334.10: its bid 2,333.70 is at its stop. A short at 2,352.90: its ask 2,353.30 is at its
  // stop, 2,353.30; at 2,353.00, the ask 2,353.40 is through it.
  ["a long's bid through its stop", withPrice(tradeA, 2333.75), /long's bid at the fill, 2333.35,/],
  ["a long's bid at its stop", withPrice(tradeA, 2334.1), /long's bid at the fill, 2333.7,/],
  ["a short's ask at its stop", withPrice(tradeB, 2352.9), /short's ask at the fill, 2353.3,/],
  ["a short's ask through its stop", withPrice(tradeB, 2353), /short's ask at the fill, 2353.4,/],
  // Off the step, the rounding decides. A long at 2,334.12: 2,334.12 − 0.40 = 2,333.72, rounded down
  // to 2,333.70, at its stop. A short at 2,352.88: 2,353.28, rounded up to 2,353.30, at its stop.
  ["a long's bid, down to its stop", withPrice(tradeA, 2334.12), /long's bid at the fill, 2333.7,/],
  ["a short's ask, up to its stop", withPrice(tradeB, 2352.88), /short's ask at the fill, 2353.3,/],
  [
    "a long's target at the reference, decided as a loss",
    { ...tradeA, intent: { ...longIntent, target: 2345.7 } },
    /target must be above the reference/,
  ],
  [
    "a fill at-bar-open when a closure holds F1's instant",
    {
      ...tradeW,
      entry: {
        bar: { openTime: iso("2025-05-16T21:00:00Z"), timeframe: "H4" },
        timing: "at-bar-open",
        time: iso("2025-05-16T21:00:00Z"),
        price: 2346.1,
      },
    },
    /falls in a closure/,
  ],
  [
    "a fill at-reopen when no closure holds F1's instant",
    { ...tradeW, closureAtF1: undefined },
    /needs the closure that holds F1's instant/,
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
      closureAtF1: undefined,
      fillBars: "H4",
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

  it("takes a fill whose closing side is one step short of the stop", () => {
    // A long at 2,334.15: its bid 2,333.75 is one step of 0.05 above its stop, 2,333.70.
    expect(tradeRecord({ ...tradeA, entry: { ...longEntry, price: 2334.15 } }).lots).toBe(0.4);
    // A short at 2,352.85: its ask 2,353.25 is one step below its stop, 2,353.30.
    const short = { ...tradeB, entry: { ...tradeB.entry, price: 2352.85 } };
    expect(tradeRecord(short).lots).toBe(0.6);
    // Off the step: a long at 2,334.16 has its bid at 2,333.76, down to 2,333.75; a short at
    // 2,352.84 has its ask at 2,353.24, up to 2,353.25. Each is a step clear of its stop.
    expect(tradeRecord({ ...tradeA, entry: { ...longEntry, price: 2334.16 } }).lots).toBe(0.4);
    const offStep = { ...tradeB, entry: { ...tradeB.entry, price: 2352.84 } };
    expect(tradeRecord(offStep).lots).toBe(0.6);
  });

  it("works a long filled at the M5 instant after a weekend closure", () => {
    // Gross: (2,333.70 − 2,346.10) × 0.4 × 50 = −12.40 × 20 = −248, the risk at the fill: R_fill
    // is −1. R_nom: −248 ÷ 240 = −1.0333…: the gap put the fill 0.40 further from the stop.
    const record = tradeRecord(tradeW);
    expect(record.rFill).toBe(-1);
    expect(record.rNom).toBeCloseTo(-248 / 240, 12);
    expect(record.closureAtF1).toEqual(weekend);
    expect(Object.isFrozen(record.closureAtF1)).toBe(true);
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
