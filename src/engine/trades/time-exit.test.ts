/**
 * 07 §13 F10: the fill bar is bar 1; "exit after N bars" is flat at bar N's
 * close, filled at bar N+1's open. Bars are indexes in the rule's closed series.
 */
import { describe, expect, it } from "vitest";
import { timeExitBars, timeExitProblem } from "./time-exit";

describe("F10: counting bars for a time exit", () => {
  it("counts the fill bar as bar 1", () => {
    // Fill bar at index 4 is bar 1; bar 7 is index 4 + 7 − 1 = 10, flat at its close;
    // bar 8 is index 11, where the exit fills at the open.
    expect(timeExitBars(4, 7)).toEqual({ flatAtCloseOf: 10, fillsAtOpenOf: 11 });
  });

  it("is flat at the fill bar's own close after 1 bar", () => {
    // Bar 1 is the fill bar, index 4; the exit fills at index 5's open.
    expect(timeExitBars(4, 1)).toEqual({ flatAtCloseOf: 4, fillsAtOpenOf: 5 });
    expect(timeExitBars(0, 1)).toEqual({ flatAtCloseOf: 0, fillsAtOpenOf: 1 });
  });

  it("returns a frozen answer", () => {
    expect(Object.isFrozen(timeExitBars(4, 7))).toBe(true);
  });

  it.each([0, -3, 2.5, Number.NaN, Number.POSITIVE_INFINITY])("refuses N = %s", (n) => {
    expect(timeExitProblem(n)).toMatch(/not a whole number of 1 or more/);
    expect(() => timeExitBars(4, n)).toThrow(/not a whole number of 1 or more/);
  });

  it.each([-1, 2.5, Number.NaN])("refuses a fill bar index of %s", (index) => {
    expect(() => timeExitBars(index, 7)).toThrow(/index .* is not a whole number of 0 or more/);
  });

  it("refuses a count past the last whole index", () => {
    expect(() => timeExitBars(Number.MAX_SAFE_INTEGER, 1)).toThrow(/past the last whole index/);
  });
});
