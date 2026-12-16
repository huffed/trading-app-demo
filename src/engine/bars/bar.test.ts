import { describe, expect, it } from "vitest";
import { type Bar, barProblem, isTimeframe } from "./bar";

const good: Bar = {
  openTime: Date.parse("2026-01-05T22:00:00Z"),
  open: 10,
  high: 12,
  low: 9,
  close: 11,
  volume: 5,
};

describe("bars", () => {
  it("knows its timeframes", () => {
    expect(isTimeframe("H4")).toBe(true);
    expect(isTimeframe("4h")).toBe(false);
  });

  it("accepts an ordered bar", () => {
    expect(barProblem(good)).toBeUndefined();
  });

  it.each([
    [{ ...good, low: 10.5 }, /low is above/],
    [{ ...good, high: 10.5 }, /high is below/],
    [{ ...good, close: Number.NaN }, /not a positive finite number/],
    [{ ...good, open: 0, high: 0, low: 0, close: 0 }, /not a positive finite number/],
    [{ ...good, low: -1 }, /not a positive finite number/],
    [{ ...good, openTime: Number.POSITIVE_INFINITY }, /not an instant/],
    [{ ...good, openTime: good.openTime + 0.5 }, /not an instant/],
    [{ ...good, volume: -1 }, /volume/],
  ])("names the first problem of a malformed bar (%#)", (bar, problem) => {
    expect(barProblem(bar)).toMatch(problem);
  });
});
