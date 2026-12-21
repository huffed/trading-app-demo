/**
 * 07 §13 F1 with a closure at F1's instant (R2.3, R2.5): the fill waits for
 * the reopen, which is `nextOpen`'s answer past a chain of closures, and comes
 * no later than the open of the first bar of the fill data's timeframe from
 * the reopen (F23). Every instant is worked by hand. The closures are test
 * values, 16:57 to 18:14 New York, none of them a venue's hours. Run under
 * three host zones: none of it reads the host's.
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { type Timeframe } from "../bars/bar";
import { type ClosureAtF1, type EntryFill, entryFillProblem, fillBarOf } from "./fill";
import { type BarRef } from "./intent";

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

const bar = (open: string, timeframe: Timeframe): BarRef => ({ openTime: iso(open), timeframe });
const at = (b: BarRef, time: string): EntryFill => ({
  bar: b,
  timing: "at-reopen",
  time: iso(time),
  price: 2345.9,
});
const closure = (start: string, reopen: string): ClosureAtF1 => ({
  start: iso(start),
  reopen: iso(reopen),
});

// May 2025, New York on EDT (UTC−4). Friday 16 May's H4 bar at 13:00 New York (17:00Z) closes at
// 17:00 New York (21:00Z), F1's instant. The weekend closure runs from 16:57 New York on Friday
// (20:57Z) to 18:14 on Sunday 18 May (22:14Z).
const fridayH4 = bar("2025-05-16T17:00:00Z", "H4");
const weekend = closure("2025-05-16T20:57:00Z", "2025-05-18T22:14:00Z");
const sundayH4 = bar("2025-05-18T21:00:00Z", "H4"); // 17:00 New York, holds the reopen
const mondayH4 = bar("2025-05-19T01:00:00Z", "H4"); // 21:00 New York, the first H4 open after it

// Wednesday 14 May: the H4 bar at 13:00 New York (17:00Z) closes at 21:00Z, F1's instant. The daily
// closure runs from 20:57Z to 22:14Z (16:57 to 18:14 New York).
const breakDecision = bar("2025-05-14T17:00:00Z", "H4");
const daily = closure("2025-05-14T20:57:00Z", "2025-05-14T22:14:00Z");
const breakBar = bar("2025-05-14T21:00:00Z", "H4");
const nextH4 = bar("2025-05-15T01:00:00Z", "H4");

describe.each(HOST_ZONES)("F23: the latest fill after a reopen, host zone %s", (zone, offset) => {
  underHostZone(zone, offset);

  it.each([
    // With only H4 data, the first H4 open from Sunday's 22:14Z reopen is Monday 01:00Z.
    ["H4 data, at the reopen", fridayH4, weekend, at(sundayH4, "2025-05-18T22:14:00Z"), "H4"],
    [
      "H4 data, at the first H4 open",
      fridayH4,
      weekend,
      at(mondayH4, "2025-05-19T01:00:00Z"),
      "H4",
    ],
    // With M5 data, the first M5 open from 22:14Z is 22:15Z.
    [
      "M5 data, at the first M5 open",
      fridayH4,
      weekend,
      at(sundayH4, "2025-05-18T22:15:00Z"),
      "M5",
    ],
    ["the daily closure, H4 data", breakDecision, daily, at(nextH4, "2025-05-15T01:00:00Z"), "H4"],
    [
      "the daily closure, M5 data",
      breakDecision,
      daily,
      at(breakBar, "2025-05-14T22:15:00Z"),
      "M5",
    ],
  ] as const)("takes %s", (_, decision, closed, fill, fillBars) => {
    expect(entryFillProblem(decision, fill, closed, fillBars)).toBeUndefined();
  });

  it("limits the fill by the fill data's bars, not the rule's: M5 data refuses Monday 01:00Z", () => {
    const fill = at(mondayH4, "2025-05-19T01:00:00Z");
    expect(entryFillProblem(fridayH4, fill, weekend, "M5")).toMatch(/first M5 bar .* \(F23\)/);
    const daily0100 = at(nextH4, "2025-05-15T01:00:00Z");
    expect(entryFillProblem(breakDecision, daily0100, daily, "M5")).toMatch(/first M5 bar/);
  });

  it("works a D rule across the daily closure, on M5 data", () => {
    // D Tuesday 13 May 17:00 New York (21:00Z) closes Wednesday 21:00Z, F1's instant, in the closure.
    const decision = bar("2025-05-13T21:00:00Z", "D");
    const wednesdayD = bar("2025-05-14T21:00:00Z", "D");
    expect(entryFillProblem(decision, at(wednesdayD, "2025-05-14T22:14:00Z"), daily, "M5")).toBe(
      undefined
    );
    // The next D open, Thursday 21:00Z, is the D grid's first open from the reopen; on M5 data it is
    // a day late, and inside Thursday's own closure.
    const thursdayD = bar("2025-05-15T21:00:00Z", "D");
    const late = at(thursdayD, "2025-05-15T21:00:00Z");
    expect(entryFillProblem(decision, late, daily, "M5")).toMatch(/first M5 bar/);
  });

  it("works an H1 rule across the daily closure, on M15 and on H1 data", () => {
    // H1 16:00 New York (20:00Z) closes at 21:00Z, F1's instant. The H1 bar at 22:00Z holds the reopen.
    const decision = bar("2025-05-14T20:00:00Z", "H1");
    const h1 = bar("2025-05-14T22:00:00Z", "H1");
    // M15: the first open from 22:14Z is 22:15Z. H1: it is 23:00Z.
    expect(entryFillProblem(decision, at(h1, "2025-05-14T22:15:00Z"), daily, "M15")).toBe(
      undefined
    );
    expect(entryFillProblem(decision, at(h1, "2025-05-14T22:40:00Z"), daily, "M15")).toMatch(
      /first M15 bar/
    );
    expect(entryFillProblem(decision, at(h1, "2025-05-14T22:40:00Z"), daily, "H1")).toBe(undefined);
    expect(entryFillProblem(decision, at(h1, "2025-05-14T22:40:00Z"), daily, "H4")).toMatch(
      /H4, is coarser than the rule's, H1/
    );
  });
});

describe.each(HOST_ZONES)("the reopen past a chain of closures, host zone %s", (zone, offset) => {
  underHostZone(zone, offset);

  // A holiday on Monday 19 May follows the weekend: closed until 18:14 New York on Monday (22:14Z).
  // `closureAt(F1).end` would be Sunday 22:14Z, the weekend's end; `nextOpen(F1)` is Monday 22:14Z.
  const chain = closure("2025-05-16T20:57:00Z", "2025-05-19T22:14:00Z");
  const mondayEvening = bar("2025-05-19T21:00:00Z", "H4");

  it("refuses a fill at the weekend's end while the holiday still holds", () => {
    expect(entryFillProblem(fridayH4, at(sundayH4, "2025-05-18T22:14:00Z"), chain, "M5")).toMatch(
      /at or after the reopen, 2025-05-19T22:14:00.000Z/
    );
  });

  it("takes the fill at the reopen after the holiday", () => {
    expect(entryFillProblem(fridayH4, at(mondayEvening, "2025-05-19T22:14:00Z"), chain, "M5")).toBe(
      undefined
    );
  });
});

describe.each(HOST_ZONES)("a closure across a US clock change, host zone %s", (zone, offset) => {
  underHostZone(zone, offset);

  it("spring, 9 March 2025: the reopen at 18:14 EDT is 22:14Z, not 23:14Z", () => {
    // Friday 7 March, EST (UTC−5): H4 13:00 New York is 18:00Z, F1's instant 22:00Z; the closure
    // starts at 16:57 EST (21:57Z). Sunday 9 March, EDT (UTC−4): the reopen 18:14 is 22:14Z, the
    // H4 bar 17:00 EDT is 21:00Z, and the first M5 open from the reopen is 22:15Z.
    const decision = bar("2025-03-07T18:00:00Z", "H4");
    const spring = closure("2025-03-07T21:57:00Z", "2025-03-09T22:14:00Z");
    const sunday = bar("2025-03-09T21:00:00Z", "H4");
    expect(entryFillProblem(decision, at(sunday, "2025-03-09T22:14:00Z"), spring, "M5")).toBe(
      undefined
    );
    // 23:14Z is 18:14 on a clock that did not move: an hour past the M5 limit.
    expect(entryFillProblem(decision, at(sunday, "2025-03-09T23:14:00Z"), spring, "M5")).toMatch(
      /F23/
    );
  });

  it("fall, 2 November 2025: the reopen at 18:14 EST is 23:14Z, not 22:14Z", () => {
    // Friday 31 October, EDT (UTC−4): H4 13:00 New York is 17:00Z, F1's instant 21:00Z; the closure
    // starts at 20:57Z. Sunday 2 November, EST (UTC−5): the reopen 18:14 is 23:14Z, and the H4 bar
    // 17:00 EST is 22:00Z.
    const decision = bar("2025-10-31T17:00:00Z", "H4");
    const fall = closure("2025-10-31T20:57:00Z", "2025-11-02T23:14:00Z");
    const sunday = bar("2025-11-02T22:00:00Z", "H4");
    expect(entryFillProblem(decision, at(sunday, "2025-11-02T23:14:00Z"), fall, "M5")).toBe(
      undefined
    );
    // 22:14Z is 18:14 on a clock that did not move: an hour before the reopen.
    expect(entryFillProblem(decision, at(sunday, "2025-11-02T22:14:00Z"), fall, "M5")).toMatch(
      /at or after the reopen/
    );
  });
});

describe.each(HOST_ZONES)("a closure's edges and refusals, host zone %s", (zone, offset) => {
  underHostZone(zone, offset);

  const fill = at(breakBar, "2025-05-14T22:14:00Z");

  it("takes a closure that starts at F1's instant", () => {
    const fromF1 = closure("2025-05-14T21:00:00Z", "2025-05-14T22:14:00Z");
    expect(entryFillProblem(breakDecision, fill, fromF1, "M5")).toBeUndefined();
  });

  it.each([
    // A reopen at F1's instant: the venue is open then, so this is no closure at F1.
    ["that reopens at F1's instant", "2025-05-14T20:57:00Z", "2025-05-14T21:00:00Z", /not hold F1/],
    [
      "that starts after F1's instant",
      "2025-05-14T21:10:00Z",
      "2025-05-14T22:14:00Z",
      /not hold F1/,
    ],
    ["that reopens where it starts", "2025-05-14T20:57:00Z", "2025-05-14T20:57:00Z", /not a span/],
  ] as const)("refuses a closure %s", (_, start, reopen, problem) => {
    expect(entryFillProblem(breakDecision, fill, closure(start, reopen), "M5")).toMatch(problem);
  });

  it("refuses a reopen beyond a Date with a reason, not a RangeError", () => {
    const far: ClosureAtF1 = { start: daily.start, reopen: 8.7e15 };
    expect(entryFillProblem(breakDecision, fill, far, "M5")).toMatch(/not a span of instants/);
  });

  it.each([
    ["a minute before the reopen", at(breakBar, "2025-05-14T22:13:00Z"), /at or after the reopen/],
    ["in a later bar that does not hold it", at(nextH4, "2025-05-14T22:14:00Z"), /holds its/],
    ["in a bar before F1's bar", at(breakDecision, "2025-05-14T22:14:00Z"), /holds its/],
  ] as const)("refuses a fill %s", (_, refused, problem) => {
    expect(entryFillProblem(breakDecision, refused, daily, "H4")).toMatch(problem);
  });

  it("refuses an at-bar-open fill at Friday 21:00Z, inside the weekend", () => {
    const fridaySlot = fillBarOf(fridayH4);
    const fill0: EntryFill = { ...at(fridaySlot, "2025-05-16T21:00:00Z"), timing: "at-bar-open" };
    expect(entryFillProblem(fridayH4, fill0, weekend, "H4")).toMatch(/falls in a closure/);
  });

  it("refuses a weekend fill at Sunday 21:00Z, before the reopen at 22:14Z", () => {
    expect(entryFillProblem(fridayH4, at(sundayH4, "2025-05-18T21:00:00Z"), weekend, "H4")).toMatch(
      /at or after the reopen/
    );
  });
});
