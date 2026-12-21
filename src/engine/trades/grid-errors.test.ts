/**
 * The grid's throws: a refusal by design ("grid: …", "zoned: not a wall time: …")
 * becomes a problem; anything else is rethrown, so a runtime without New York's
 * zone, or Intl dropping a part, stops a run instead of reading every H4 and D
 * bar as refused (D-04). The grid module is wrapped for this file alone: each test may
 * make one of its functions throw a chosen error, and otherwise the real
 * function runs. These tests are about errors, not time, so they run under the
 * host's zone only.
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import { type ClosureAtF1, type EntryFill, entryFillProblem } from "./fill";
import { type BarRef, barRefProblem, gridRefusalOrRethrow } from "./intent";
import type * as GridModule from "../bars/grid";

interface Injected {
  gridProblem: Error | undefined;
  latestClosedOpen: Error | undefined;
}

const inject = vi.hoisted(
  (): Injected => ({ gridProblem: undefined, latestClosedOpen: undefined })
);

vi.mock("../bars/grid", async (importOriginal) => {
  const actual = await importOriginal<typeof GridModule>();
  return {
    ...actual,
    gridProblem: (...args: Parameters<typeof actual.gridProblem>): string | undefined => {
      if (inject.gridProblem !== undefined) throw inject.gridProblem;
      return actual.gridProblem(...args);
    },
    latestClosedOpen: (...args: Parameters<typeof actual.latestClosedOpen>): number => {
      if (inject.latestClosedOpen !== undefined) throw inject.latestClosedOpen;
      return actual.latestClosedOpen(...args);
    },
  };
});

afterEach(() => {
  inject.gridProblem = undefined;
  inject.latestClosedOpen = undefined;
});

// What a runtime without the zone throws: Intl's own RangeError, which no module here prefixes.
const noZone = new RangeError("Invalid time zone specified: America/New_York");

// Wednesday 14 May 2025: the H4 bar at 17:00Z closes at 21:00Z, F1's instant, in a closure that
// reopens at 22:14Z; on M5 data the fill is at 22:15Z, in the H4 bar at 21:00Z.
const decision: BarRef = { openTime: Date.parse("2025-05-14T17:00:00Z"), timeframe: "H4" };
const closure: ClosureAtF1 = {
  start: Date.parse("2025-05-14T20:57:00Z"),
  reopen: Date.parse("2025-05-14T22:14:00Z"),
};
const fill: EntryFill = {
  bar: { openTime: Date.parse("2025-05-14T21:00:00Z"), timeframe: "H4" },
  timing: "at-reopen",
  time: Date.parse("2025-05-14T22:15:00Z"),
  price: 2345.9,
};

describe("the grid's refusals by design, and everything else", () => {
  it.each([
    ["grid: a H4 bar opening at 01:00 New York occurs twice"],
    ["zoned: not a wall time: year 2200 is not 1900 to 2199"],
  ])("returns a refusal by design: %s", (message) => {
    expect(gridRefusalOrRethrow(new Error(message))).toBe(message);
  });

  it.each([
    ["Intl's RangeError for a zone it lacks", noZone],
    ["Intl giving no part", new Error("zoned: Intl gave no hour part")],
    ["a zoned error that is not a wall-time refusal", new Error("zoned: unreachable")],
    ["a thrown string", "grid: a string, not an Error"],
  ])("rethrows %s", (_, error) => {
    expect(() => gridRefusalOrRethrow(error)).toThrow();
    try {
      gridRefusalOrRethrow(error);
    } catch (caught) {
      expect(caught).toBe(error);
    }
  });

  it("works the real grid when nothing is injected", () => {
    expect(barRefProblem(decision)).toBeUndefined();
    expect(entryFillProblem(decision, fill, closure, "M5")).toBeUndefined();
  });
});

describe("a bar whose grid check throws", () => {
  it("is refused when the wall clock refuses its year", () => {
    inject.gridProblem = new Error("zoned: not a wall time: year 2200 is not 1900 to 2199");
    expect(barRefProblem(decision)).toMatch(/the H4 bar zoned: not a wall time/);
  });

  it("stops the run when the runtime lacks New York's zone", () => {
    inject.gridProblem = noZone;
    expect(() => barRefProblem(decision)).toThrow(noZone);
  });
});

describe("F23's instant when the grid throws", () => {
  it("is refused when the grid refuses the bar after the reopen", () => {
    inject.latestClosedOpen = new Error("grid: the latest closed M5 bar is refused");
    expect(entryFillProblem(decision, fill, closure, "M5")).toMatch(/^grid: the latest closed/);
  });

  it("stops the run when the runtime lacks New York's zone", () => {
    inject.latestClosedOpen = noZone;
    expect(() => entryFillProblem(decision, fill, closure, "M5")).toThrow(noZone);
  });
});
