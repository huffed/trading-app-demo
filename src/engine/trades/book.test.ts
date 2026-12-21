/**
 * 07 R2.1's sides of the book, and §13 F3's rounding of a side derived from a
 * mid: against the rule, the ask up and the bid down, to the step. The step
 * here is a test value of 0.05.
 */
import { describe, expect, it } from "vitest";
import { acrossSpread, bookPrice, closingBook, entryBook } from "./book";

const STEP = 0.05;

describe("the side of the book a fill takes (R2.1)", () => {
  it("enters a long at the ask and a short at the bid", () => {
    expect(entryBook("long")).toBe("ask");
    expect(entryBook("short")).toBe("bid");
  });

  it("closes a long at the bid and a short at the ask", () => {
    expect(closingBook("long")).toBe("bid");
    expect(closingBook("short")).toBe("ask");
  });
});

describe("a side's price from a mid and a spread (F3)", () => {
  it("adds half the spread for the ask and takes it off for the bid", () => {
    // 2345.50 ± 0.40 / 2 = 2345.70 and 2345.30, each a whole number of 0.05 steps.
    expect(bookPrice(2345.5, 0.4, "ask", STEP)).toBe(2345.7);
    expect(bookPrice(2345.5, 0.4, "bid", STEP)).toBe(2345.3);
  });

  it("keeps a bid that floating point puts a hair under a step", () => {
    // 2345.20 − 0.30 / 2 = 2345.05, 46,901 steps of 0.05. In floating point the quotient is
    // 46900.99999999999: a bare floor would give 46,900 steps, 2345.00.
    expect((2345.2 - 0.3 / 2) / STEP).toBeLessThan(46901);
    expect(bookPrice(2345.2, 0.3, "bid", STEP)).toBe(2345.05);
  });

  it("keeps an ask that floating point puts a hair over a step", () => {
    // 2345.30 + 0.60 / 2 = 2345.60, 46,912 steps of 0.05. In floating point the quotient is
    // 46912.00000000001: a bare ceiling would give 46,913 steps, 2345.65.
    expect((2345.3 + 0.6 / 2) / STEP).toBeGreaterThan(46912);
    expect(bookPrice(2345.3, 0.6, "ask", STEP)).toBe(2345.6);
  });

  it("keeps a side on its step above 2^23 steps, where a billionth is under a double's spacing", () => {
    // Step 0.005 at a price near 60,000: about 12,000,000 steps, above 2^23 = 8,388,608.
    // 60,000.035 + 0.10 / 2 = 60,000.085, 12,000,017 steps; the quotient is 12000017.000000002,
    // 2e-9 over, so a fixed tolerance of 1e-9 would take the ceiling, 60,000.090.
    expect((60000.035 + 0.1 / 2) / 0.005 - 12000017).toBeGreaterThan(1e-9);
    expect(bookPrice(60000.035, 0.1, "ask", 0.005)).toBe(60000.085);
    // 60,000.14 − 0.05 = 60,000.09, 12,000,018 steps; the quotient is 12000017.999999998,
    // so a fixed tolerance would take the floor, 60,000.085.
    expect(12000018 - (60000.14 - 0.1 / 2) / 0.005).toBeGreaterThan(1e-9);
    expect(bookPrice(60000.14, 0.1, "bid", 0.005)).toBe(60000.09);
  });

  it("still rounds by a whole step at 1e9 steps: the tolerance stays far below one", () => {
    // Step 0.0001 at a price near 100,000: 1e9 steps. 99,999.99991 + 0.0002 / 2 = 100,000.00001,
    // a tenth of a step over 1e9 steps: up to 100,000.0001. Down for the bid: 99,999.99981,
    // a tenth over 999,999,998 steps, to 99,999.9998. A tolerance of 1e-9 of the quotient would
    // be a whole step here, and would snap both to the nearer step.
    expect(bookPrice(99999.99991, 0.0002, "ask", 0.0001)).toBe(100000.0001);
    expect(bookPrice(99999.99991, 0.0002, "bid", 0.0001)).toBe(99999.9998);
  });

  it("rounds the ask up and the bid down when the mid is off the step", () => {
    // 2345.53 + 0.20 = 2345.73, up to 2345.75; 2345.53 − 0.20 = 2345.33, down to 2345.30.
    expect(bookPrice(2345.53, 0.4, "ask", STEP)).toBe(2345.75);
    expect(bookPrice(2345.53, 0.4, "bid", STEP)).toBe(2345.3);
  });

  it("rounds the ask up and the bid down when half the spread is off the step", () => {
    // Half of 0.34 is 0.17: 2345.50 + 0.17 = 2345.67, up to 2345.70; 2345.33, down to 2345.30.
    expect(bookPrice(2345.5, 0.34, "ask", STEP)).toBe(2345.7);
    expect(bookPrice(2345.5, 0.34, "bid", STEP)).toBe(2345.3);
  });

  it.each([
    ["a zero spread", 2345.5, 0, STEP, /spread 0 is not/],
    ["a negative spread", 2345.5, -0.4, STEP, /spread -0\.4 is not/],
    ["a spread that is not a number", 2345.5, Number.NaN, STEP, /spread NaN is not/],
    ["a zero mid", 0, 0.4, STEP, /mid 0 is not/],
    ["an infinite mid", Number.POSITIVE_INFINITY, 0.4, STEP, /mid Infinity is not/],
    ["a zero step", 2345.5, 0.4, 0, /price step 0 is not/],
  ])("refuses %s", (_, mid, spread, step, problem) => {
    expect(() => bookPrice(mid, spread, "ask", step)).toThrow(problem);
  });

  it("refuses a bid that comes to zero or less", () => {
    // 0.10 − 0.40 / 2 = −0.10.
    expect(() => bookPrice(0.1, 0.4, "bid", STEP)).toThrow(/bid .* is not a positive price/);
  });
});

describe("the other side of the book at a fill, a whole spread away (F3)", () => {
  it("finds a long's bid below its ask, rounded down to the step", () => {
    // 2,334.12 − 0.40 = 2,333.72, off the 0.05 step: down to 2,333.70, not up to 2,333.75.
    expect(acrossSpread(2334.12, 0.4, "ask", STEP)).toBe(2333.7);
    // 2,334.16 − 0.40 = 2,333.76: down to 2,333.75.
    expect(acrossSpread(2334.16, 0.4, "ask", STEP)).toBe(2333.75);
  });

  it("rounds against the rule where the nearest step lies the other way", () => {
    // 2,334.13 − 0.40 = 2,333.73: nearest is 2,333.75, but a long's bid goes down, to 2,333.70.
    expect(acrossSpread(2334.13, 0.4, "ask", STEP)).toBe(2333.7);
    // 2,352.86 + 0.40 = 2,353.26: nearest is 2,353.25, but a short's ask goes up, to 2,353.30.
    expect(acrossSpread(2352.86, 0.4, "bid", STEP)).toBe(2353.3);
  });

  it("finds a short's ask above its bid, rounded up to the step", () => {
    // 2,352.88 + 0.40 = 2,353.28: up to 2,353.30, not down to 2,353.25.
    expect(acrossSpread(2352.88, 0.4, "bid", STEP)).toBe(2353.3);
    // 2,352.84 + 0.40 = 2,353.24: up to 2,353.25.
    expect(acrossSpread(2352.84, 0.4, "bid", STEP)).toBe(2353.25);
  });

  it("keeps a side that lands on the step", () => {
    // 2,334.10 − 0.40 = 2,333.70, 46,674 steps; 2,352.90 + 0.40 = 2,353.30, 47,066 steps.
    expect(acrossSpread(2334.1, 0.4, "ask", STEP)).toBe(2333.7);
    expect(acrossSpread(2352.9, 0.4, "bid", STEP)).toBe(2353.3);
  });

  it.each([
    ["a zero spread", 2334.12, 0, STEP, /spread 0 is not/],
    ["a zero price", 0, 0.4, STEP, /price 0 is not/],
    ["a price that is not a number", Number.NaN, 0.4, STEP, /price NaN is not/],
    ["a zero step", 2334.12, 0.4, 0, /price step 0 is not/],
  ])("refuses %s", (_, price, spread, step, problem) => {
    expect(() => acrossSpread(price, spread, "ask", step)).toThrow(problem);
  });

  it("refuses a bid that comes to zero or less", () => {
    // 0.30 − 0.40 = −0.10.
    expect(() => acrossSpread(0.3, 0.4, "ask", STEP)).toThrow(/bid .* is not a positive price/);
  });
});
