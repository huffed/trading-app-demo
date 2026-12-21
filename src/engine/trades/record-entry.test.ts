/**
 * A trade record's entry against its stop and target: an entry that gapped past
 * either is refused, on the price that fills and on the closing side at the
 * fill, a whole spread (`sizing.spread`, 0.40 here) away and rounded against the
 * rule to the 0.05 step. Every figure is a test value, worked by hand; the
 * trades are in testing.ts. These cases move only the fill's price, so they run
 * under the host's zone alone; the same trades' timing runs under three host
 * zones in record.test.ts.
 */
import { describe, expect, it } from "vitest";
import { type TradeParts, tradeRecord } from "./record";
import { shortIntent, tradeA, tradeB, withPrice } from "./testing";

// Trade A is a long, stop 2,333.70, target 2,370.30. Trade B is a short, stop 2,353.30.
const shortWithTarget: TradeParts = { ...tradeB, intent: { ...shortIntent, target: 2340.1 } };

const GAPPED = [
  // At or beyond the stop on the price that fills.
  [
    "a long filled at its stop",
    withPrice(tradeA, 2333.7),
    /a long fills above its stop \(fill 2333.7, stop 2333.7\)/,
  ],
  [
    "a short filled above its stop",
    withPrice(tradeB, 2353.8),
    /a short fills below its stop \(fill 2353.8, stop 2353.3\)/,
  ],
  // At or beyond the target on the price that fills.
  [
    "a long filled at its target",
    withPrice(tradeA, 2370.3),
    /a long fills below its target \(fill 2370.3, target 2370.3\): an entry that gapped past it/,
  ],
  [
    "a long filled above its target",
    withPrice(tradeA, 2371.1),
    /a long fills below its target \(fill 2371.1, target 2370.3\): an entry that gapped past it/,
  ],
  [
    "a short filled below its target",
    withPrice(shortWithTarget, 2339.9),
    /a short fills above its target \(fill 2339.9, target 2340.1\): an entry that gapped past it/,
  ],
  [
    "a short filled at its target",
    withPrice(shortWithTarget, 2340.1),
    /a short fills above its target \(fill 2340.1, target 2340.1\): an entry that gapped past it/,
  ],
  // The closing side at the fill at or beyond the stop: taken at once. A long at 2,333.75: its bid
  // 2,333.35 is through its stop, 2,333.70 (R_fill would be −8). A long at 2,334.10: its bid
  // 2,333.70 is at its stop. A short at 2,352.90: its ask 2,353.30 is at its stop; at 2,353.00, the
  // ask 2,353.40 is through it.
  [
    "a long's bid through its stop",
    withPrice(tradeA, 2333.75),
    /a long's bid at the fill, 2333.35, is at or beyond its stop, 2333.7: .* gapped past it/,
  ],
  [
    "a long's bid at its stop",
    withPrice(tradeA, 2334.1),
    /a long's bid at the fill, 2333.7, is at or beyond its stop, 2333.7/,
  ],
  [
    "a short's ask at its stop",
    withPrice(tradeB, 2352.9),
    /a short's ask at the fill, 2353.3, is at or beyond its stop, 2353.3/,
  ],
  [
    "a short's ask through its stop",
    withPrice(tradeB, 2353),
    /a short's ask at the fill, 2353.4, is at or beyond its stop, 2353.3/,
  ],
  // Off the step, the rounding decides. A long at 2,334.12: 2,333.72, down to 2,333.70, at its stop.
  // A short at 2,352.88: 2,353.28, up to 2,353.30, at its stop.
  [
    "a long's bid, rounded down to its stop",
    withPrice(tradeA, 2334.12),
    /a long's bid at the fill, 2333.7, is at or beyond its stop, 2333.7/,
  ],
  [
    "a short's ask, rounded up to its stop",
    withPrice(tradeB, 2352.88),
    /a short's ask at the fill, 2353.3, is at or beyond its stop, 2353.3/,
  ],
  // Where the nearest step lies the other way. A long at 2,334.13: 2,333.73, nearest 2,333.75, but
  // down to 2,333.70, at its stop. A short at 2,352.86: 2,353.26, nearest 2,353.25, but up to 2,353.30.
  [
    "a long's bid, down to its stop though the nearest step is above it",
    withPrice(tradeA, 2334.13),
    /a long's bid at the fill, 2333.7, is at or beyond its stop, 2333.7/,
  ],
  [
    "a short's ask, up to its stop though the nearest step is below it",
    withPrice(tradeB, 2352.86),
    /a short's ask at the fill, 2353.3, is at or beyond its stop, 2353.3/,
  ],
] satisfies [string, TradeParts, RegExp][];

describe("an entry that gapped past its stop or its target", () => {
  it.each(GAPPED)("is refused: %s", (_, parts, problem) => {
    expect(() => tradeRecord(parts)).toThrow(problem);
  });

  it.each([
    // A long at 2,334.15: its bid 2,333.75 is one step of 0.05 above its stop, 2,333.70. Off the
    // step, a long at 2,334.16 has its bid at 2,333.76, down to 2,333.75.
    ["a long's bid one step above its stop", withPrice(tradeA, 2334.15)],
    ["a long's bid off the step, one step above its stop", withPrice(tradeA, 2334.16)],
    // A short at 2,352.85: its ask 2,353.25 is one step below its stop, 2,353.30. Off the step, a
    // short at 2,352.84 has its ask at 2,353.24, up to 2,353.25.
    ["a short's ask one step below its stop", withPrice(tradeB, 2352.85)],
    ["a short's ask off the step, one step below its stop", withPrice(tradeB, 2352.84)],
  ] satisfies [string, TradeParts][])("is taken short of it: %s", (_, parts) => {
    expect(tradeRecord(parts).lots).toBe(parts.lots);
  });
});
