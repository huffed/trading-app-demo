/**
 * 07 §13 F9: R_fill = net ÷ (|fill − stop| × lots × contract size), R_nom =
 * net ÷ the planned risk. Test values: a contract size of 50 and a planned
 * risk of 240 (0.6 % of 40,000, sizing.test.ts).
 */
import { describe, expect, it } from "vitest";
import { type RFillInput, rFill, rNom, riskAtFill } from "./r";

// A long filled at 2,345.90, 0.20 above its reference of 2,345.70, stop 2,333.70, 0.4 lots.
const longA: RFillInput = {
  net: 483,
  fillPrice: 2345.9,
  stop: 2333.7,
  lots: 0.4,
  contractSize: 50,
};

describe("F9: what R is", () => {
  it("divides R_fill by what the trade risked at its fill", () => {
    // |2,345.90 − 2,333.70| × 0.4 × 50 = 12.20 × 20 = 244; 483 ÷ 244 = 1.97950819672131…
    expect(riskAtFill(longA)).toBeCloseTo(244, 9);
    expect(rFill(longA)).toBeCloseTo(483 / 244, 12);
  });

  it("divides R_nom by the planned risk", () => {
    // 483 ÷ 240 = 2.0125.
    expect(rNom(483, 240)).toBe(2.0125);
  });

  it("gives the two different values when the fill is not the reference", () => {
    // 1.9795… against 2.0125: the fill took 12.20 of room where 12.00 was planned.
    expect(rFill(longA)).toBeLessThan(rNom(483, 240));
  });

  it("gives a loss a negative R, long or short", () => {
    // A short filled at 2,345.30, stop 2,353.30, 0.6 lots: 8.00 × 0.6 × 50 = 240 at risk.
    // A net of −240.90 is −240.90 ÷ 240 = −1.00375 on both, since the fill was the reference.
    const short: RFillInput = {
      net: -240.9,
      fillPrice: 2345.3,
      stop: 2353.3,
      lots: 0.6,
      contractSize: 50,
    };
    expect(rFill(short)).toBeCloseTo(-1.00375, 12);
    expect(rNom(-240.9, 240)).toBeCloseTo(-1.00375, 12);
    expect(rFill({ ...longA, net: -96.4 })).toBeCloseTo(-96.4 / 244, 12);
  });

  it("does not round R", () => {
    // 80 ÷ 240 is a third, kept to the last place, not 0.33.
    expect(rNom(80, 240)).toBe(1 / 3);
    // 2,345.90 − 2,333.70 is 12.200000000000273 in floating point, so R_fill is
    // 1.9795081967212749, a few units in the last place from 483 ÷ 244: kept as it comes.
    expect(Math.abs(rFill(longA) - 483 / 244)).toBeGreaterThan(0);
    expect(Math.abs(rFill(longA) - 483 / 244)).toBeLessThan(1e-12);
  });

  it.each([
    ["a fill at the stop", { ...longA, fillPrice: 2333.7 }, /risks nothing/],
    ["zero lots", { ...longA, lots: 0 }, /lots 0 is not/],
    ["a zero contract size", { ...longA, contractSize: 0 }, /contract size 0 is not/],
    ["a fill price that is not a number", { ...longA, fillPrice: Number.NaN }, /fill price NaN/],
    ["a net that is not a number", { ...longA, net: Number.NaN }, /net NaN is not finite/],
    ["an infinite net", { ...longA, net: Number.NEGATIVE_INFINITY }, /net -Infinity/],
  ] satisfies [string, RFillInput, RegExp][])("refuses R_fill with %s", (_, input, problem) => {
    expect(() => rFill(input)).toThrow(problem);
  });

  it.each([
    ["a zero planned risk", 483, 0, /planned risk 0 is not/],
    ["a negative planned risk", 483, -240, /planned risk -240 is not/],
    ["a planned risk that is not a number", 483, Number.NaN, /planned risk NaN is not/],
    ["a net that is not a number", Number.NaN, 240, /net NaN is not finite/],
    ["a ratio that overflows", Number.MAX_VALUE, 0.5, /R_nom comes to Infinity/],
  ])("refuses R_nom with %s", (_, net, plannedRisk, problem) => {
    expect(() => rNom(net, plannedRisk)).toThrow(problem);
  });
});
