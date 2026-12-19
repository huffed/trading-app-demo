/**
 * 07 §13 F8: risk is the registered percentage of the balance at the decision
 * (the operator's choice); the reference is the decision bar's mid close on
 * the side that fills, with the fill half-hour's spread, on the step (F3);
 * lots before rounding = risk ÷ (|reference − stop| × contract size).
 *
 * Test values throughout: a balance of 40,000, risk 0.6 %, a mid close of
 * 2,345.50, a spread of 0.40, a price step of 0.05 and a contract size of 50.
 */
import { describe, expect, it } from "vitest";
import {
  type LotsForRisk,
  type LotsForRiskInput,
  checkedLotsForRisk,
  lotsForRisk,
  referencePrice,
} from "./sizing";

const longInput: LotsForRiskInput = {
  side: "long",
  stop: 2333.7,
  riskPercent: 0.6,
  balanceAtDecision: 40_000,
  decisionClose: 2345.5,
  closeSide: "mid",
  spread: 0.4,
  priceStep: 0.05,
  contractSize: 50,
};

const shortInput: LotsForRiskInput = { ...longInput, side: "short", stop: 2353.3 };

describe("F8: how risk becomes lots", () => {
  it("sizes a long from the ask", () => {
    // Risk: 40,000 × 0.6 / 100 = 240.
    // Reference: the ask, 2,345.50 + 0.40 / 2 = 2,345.70 (46,914 steps of 0.05).
    // Distance: 2,345.70 − 2,333.70 = 12.00. Lots: 240 ÷ (12 × 50) = 240 ÷ 600 = 0.4.
    const sized = lotsForRisk(longInput);
    expect(sized.riskAmount).toBe(240);
    expect(sized.reference).toBe(2345.7);
    expect(sized.distance).toBeCloseTo(12, 12);
    expect(sized.lots).toBeCloseTo(0.4, 12);
  });

  it("sizes a short from the bid", () => {
    // Risk 240. Reference: the bid, 2,345.50 − 0.20 = 2,345.30.
    // Distance: 2,353.30 − 2,345.30 = 8.00. Lots: 240 ÷ (8 × 50) = 240 ÷ 400 = 0.6.
    const sized = lotsForRisk(shortInput);
    expect(sized.riskAmount).toBe(240);
    expect(sized.reference).toBe(2345.3);
    expect(sized.distance).toBeCloseTo(8, 12);
    expect(sized.lots).toBeCloseTo(0.6, 12);
  });

  it("takes the reference on the step, rounded against the rule (F3)", () => {
    // Mid 2,345.53: the ask 2,345.73 rounds up to 2,345.75, the bid 2,345.33 down to 2,345.30.
    // Long: 2,345.75 − 2,333.75 = 12.00, 0.4 lots. Short: 2,353.30 − 2,345.30 = 8.00, 0.6 lots.
    const long = lotsForRisk({ ...longInput, decisionClose: 2345.53, stop: 2333.75 });
    expect(long.reference).toBe(2345.75);
    expect(long.lots).toBeCloseTo(0.4, 12);
    const short = lotsForRisk({ ...shortInput, decisionClose: 2345.53 });
    expect(short.reference).toBe(2345.3);
    expect(short.lots).toBeCloseTo(0.6, 12);
  });

  it("keeps the inputs that made the lots, and nothing else, frozen", () => {
    const withExtra = { ...longInput, note: "not an input" };
    const sized = lotsForRisk(withExtra);
    expect(sized).toMatchObject(longInput);
    expect(Object.keys(sized)).not.toContain("note");
    expect(Object.isFrozen(sized)).toBe(true);
  });

  it("refuses only the wrong side of the reference: a long's stop above the bid still sizes", () => {
    // The bid is 2,345.30 and the ask 2,345.70. A stop at 2,345.40 is below the ask, so F8
    // sizes it: 240 ÷ (0.30 × 50) = 16 lots. The bid is already through it at the fill.
    const sized = lotsForRisk({ ...longInput, stop: 2345.4 });
    expect(sized.distance).toBeCloseTo(0.3, 9);
    expect(sized.lots).toBeCloseTo(16, 9);
  });
});

describe("F8: what sizing refuses", () => {
  it.each([
    [
      "a long's stop above the reference",
      { ...longInput, stop: 2350.1 },
      /long's stop must be below/,
    ],
    [
      "a short's stop below the reference",
      { ...shortInput, stop: 2340.1 },
      /short's stop must be above/,
    ],
    ["a long's stop at the reference", { ...longInput, stop: 2345.7 }, /zero distance/],
    ["a short's stop at the reference", { ...shortInput, stop: 2345.3 }, /zero distance/],
    ["a bid close", { ...longInput, closeSide: "bid" }, /bid price; .* mid close only/],
    ["an ask close", { ...shortInput, closeSide: "ask" }, /ask price; .* mid close only/],
    [
      "a balance that is not a number",
      { ...longInput, balanceAtDecision: Number.NaN },
      /balance at the decision NaN/,
    ],
    ["a zero balance", { ...longInput, balanceAtDecision: 0 }, /balance at the decision 0/],
    [
      "a negative balance",
      { ...longInput, balanceAtDecision: -40_000 },
      /balance at the decision -40000/,
    ],
    [
      "an infinite balance",
      { ...longInput, balanceAtDecision: Number.POSITIVE_INFINITY },
      /balance at the decision Infinity/,
    ],
    ["a zero risk", { ...longInput, riskPercent: 0 }, /risk 0 %/],
    ["a risk above 100 %", { ...longInput, riskPercent: 101 }, /risk 101 %/],
    ["a zero close", { ...longInput, decisionClose: 0 }, /mid 0/],
    ["a zero spread", { ...longInput, spread: 0 }, /spread 0/],
    ["a zero price step", { ...longInput, priceStep: 0 }, /price step 0/],
    ["a zero contract size", { ...longInput, contractSize: 0 }, /contract size 0/],
    ["a zero stop", { ...longInput, stop: 0 }, /stop 0/],
  ] satisfies [string, LotsForRiskInput, RegExp][])("refuses %s", (_, input, problem) => {
    expect(() => lotsForRisk(input)).toThrow(problem);
  });

  it("never returns an infinite size", () => {
    // 240 ÷ (12 × 5e-324) overflows to Infinity: refused.
    expect(() => lotsForRisk({ ...longInput, contractSize: Number.MIN_VALUE })).toThrow(
      /lots comes to Infinity/
    );
    // The largest balance × 100 overflows before the division by 100: refused.
    expect(() =>
      lotsForRisk({ ...longInput, balanceAtDecision: Number.MAX_VALUE, riskPercent: 100 })
    ).toThrow(/risk amount comes to Infinity/);
  });

  it("gives the reference alone, and refuses it from a bid or ask close", () => {
    expect(referencePrice(longInput)).toBe(2345.7);
    expect(referencePrice(shortInput)).toBe(2345.3);
    expect(() => referencePrice({ ...longInput, closeSide: "ask" })).toThrow(/mid close only/);
  });
});

describe("a sizing record checked against its inputs", () => {
  it("is worked again to the same values", () => {
    const sized = lotsForRisk(longInput);
    expect(checkedLotsForRisk(sized)).toEqual(sized);
  });

  it.each([
    ["lots", { lots: 0.5 }],
    ["reference", { reference: 2345.9 }],
    ["riskAmount", { riskAmount: 241 }],
    ["distance", { distance: 12.2 }],
  ] satisfies [string, Partial<LotsForRisk>][])("refuses a changed %s", (name, change) => {
    const changed: LotsForRisk = { ...lotsForRisk(longInput), ...change };
    expect(() => checkedLotsForRisk(changed)).toThrow(new RegExp(`its ${name} `));
  });
});
