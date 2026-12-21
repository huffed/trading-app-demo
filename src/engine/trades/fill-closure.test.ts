/**
 * 07 §13 F1 with a closure at F1's instant (R2.3, R2.5): the fill waits for
 * the reopen, which is `nextOpen`'s answer past a chain of closures, and takes
 * one instant, the open of the first bar of the fill data's timeframe at or
 * after the reopen (F23). Every instant is worked by hand. The closures are
 * test values, 16:57 to 18:14 New York, none of them a venue's hours. Run
 * under three host zones: none of it reads the host's.
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { type Timeframe } from "../bars/bar";
import { closeTime } from "../bars/grid";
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

const HOUR_MS = 3_600_000;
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
// 21:00Z, F1's instant. The weekend closure runs from 16:57 New York on Friday (20:57Z) to the
// reopen at 18:14 on Sunday 18 May (22:14Z).
const fridayH4 = bar("2025-05-16T17:00:00Z", "H4");
const weekend = closure("2025-05-16T20:57:00Z", "2025-05-18T22:14:00Z");
const sundayH4 = bar("2025-05-18T21:00:00Z", "H4"); // holds 22:14Z and 22:15Z
const mondayH4 = bar("2025-05-19T01:00:00Z", "H4"); // the first H4 open at or after the reopen

// Wednesday 14 May: the H4 bar at 13:00 New York (17:00Z) closes at 21:00Z, F1's instant. The daily
// closure runs from 20:57Z to the reopen at 22:14Z (16:57 to 18:14 New York).
const breakDecision = bar("2025-05-14T17:00:00Z", "H4");
const daily = closure("2025-05-14T20:57:00Z", "2025-05-14T22:14:00Z");
const breakBar = bar("2025-05-14T21:00:00Z", "H4");
const nextH4 = bar("2025-05-15T01:00:00Z", "H4");

describe.each(HOST_ZONES)("F23: the one instant a fill takes, host zone %s", (zone, offset) => {
  underHostZone(zone, offset);

  it.each([
    // The first open at or after Sunday's 22:14Z reopen: H4 Monday 01:00Z, M5 22:15Z, and on M1
    // the reopen itself, 22:14Z, which is a minute's open.
    ["the weekend, H4 data", fridayH4, weekend, at(mondayH4, "2025-05-19T01:00:00Z"), "H4"],
    ["the weekend, M5 data", fridayH4, weekend, at(sundayH4, "2025-05-18T22:15:00Z"), "M5"],
    ["the weekend, M1 data", fridayH4, weekend, at(sundayH4, "2025-05-18T22:14:00Z"), "M1"],
    ["the daily closure, H4 data", breakDecision, daily, at(nextH4, "2025-05-15T01:00:00Z"), "H4"],
    [
      "the daily closure, M5 data",
      breakDecision,
      daily,
      at(breakBar, "2025-05-14T22:15:00Z"),
      "M5",
    ],
    [
      "the daily closure, M1 data",
      breakDecision,
      daily,
      at(breakBar, "2025-05-14T22:14:00Z"),
      "M1",
    ],
  ] as const)("takes a fill after %s", (_, decision, closed, fill, fillBars) => {
    expect(entryFillProblem(decision, fill, closed, fillBars)).toBeUndefined();
  });

  it.each([
    // On M5 data the fill is 22:15Z: the reopen itself is too early, a bar later too late.
    ["at the reopen itself, on M5 data", at(breakBar, "2025-05-14T22:14:00Z"), "M5"],
    ["a bar later, on M5 data", at(breakBar, "2025-05-14T22:20:00Z"), "M5"],
    // On the rule's own H4 data the fill is Thursday 01:00Z: not 22:15Z, not 01:20Z inside that bar.
    ["before its instant, on H4 data", at(breakBar, "2025-05-14T22:15:00Z"), "H4"],
    ["after its instant, on H4 data", at(nextH4, "2025-05-15T01:20:00Z"), "H4"],
    // On H4 data Thursday 01:00Z is the instant; on M5 data it is hours late.
    ["at the H4 instant, on M5 data", at(nextH4, "2025-05-15T01:00:00Z"), "M5"],
  ] as const)("refuses a daily fill %s", (_, fill, fillBars) => {
    expect(entryFillProblem(breakDecision, fill, daily, fillBars)).toMatch(
      new RegExp(`the first ${fillBars} bar at or after the reopen \\(F23\\)`)
    );
  });

  it("works a D rule across the daily closure, on M5 data", () => {
    // D Tuesday 13 May 17:00 New York (21:00Z) closes Wednesday 21:00Z, F1's instant, in the closure.
    // The M5 instant is 22:15Z, inside Wednesday's D bar.
    const decision = bar("2025-05-13T21:00:00Z", "D");
    const wednesdayD = bar("2025-05-14T21:00:00Z", "D");
    const fill = at(wednesdayD, "2025-05-14T22:15:00Z");
    expect(entryFillProblem(decision, fill, daily, "M5")).toBeUndefined();
    const thursdayD = bar("2025-05-15T21:00:00Z", "D");
    expect(entryFillProblem(decision, at(thursdayD, "2025-05-15T21:00:00Z"), daily, "M5")).toMatch(
      /first M5 bar/
    );
  });

  it("takes a D fill on D data at Thursday 21:00Z, inside Thursday's closure: B8 will refuse it (D-80)", () => {
    // On D data the first open from Wednesday's 22:14Z reopen is Thursday's D open, 21:00Z, inside
    // Thursday's own closure (20:57Z to 22:14Z here), where R2.5 says nothing fills. Refusing it
    // needs the calendar; today the fill is taken. When B8 checks isOpen at the fill, this flips.
    const decision = bar("2025-05-13T21:00:00Z", "D");
    const thursdayD = bar("2025-05-15T21:00:00Z", "D");
    const fill = at(thursdayD, "2025-05-15T21:00:00Z");
    expect(entryFillProblem(decision, fill, daily, "D")).toBeUndefined();
  });

  it("works an H1 rule across the daily closure, on M15 and on H1 data", () => {
    // H1 16:00 New York (20:00Z) closes at 21:00Z, F1's instant. M15: the instant is 22:15Z, in the
    // H1 bar at 22:00Z. H1: it is 23:00Z, the H1 bar at 23:00Z.
    const decision = bar("2025-05-14T20:00:00Z", "H1");
    const h1At22 = bar("2025-05-14T22:00:00Z", "H1");
    const h1At23 = bar("2025-05-14T23:00:00Z", "H1");
    expect(entryFillProblem(decision, at(h1At22, "2025-05-14T22:15:00Z"), daily, "M15")).toBe(
      undefined
    );
    expect(entryFillProblem(decision, at(h1At23, "2025-05-14T23:00:00Z"), daily, "H1")).toBe(
      undefined
    );
    expect(entryFillProblem(decision, at(h1At22, "2025-05-14T22:15:00Z"), daily, "H1")).toMatch(
      /first H1 bar/
    );
    expect(entryFillProblem(decision, at(h1At23, "2025-05-14T23:00:00Z"), daily, "H4")).toMatch(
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
    expect(entryFillProblem(fridayH4, at(sundayH4, "2025-05-18T22:15:00Z"), chain, "M5")).toMatch(
      /cannot come before the reopen, 2025-05-19T22:14:00.000Z/
    );
  });

  it("takes the fill at the M5 instant after the holiday", () => {
    expect(entryFillProblem(fridayH4, at(mondayEvening, "2025-05-19T22:15:00Z"), chain, "M5")).toBe(
      undefined
    );
  });
});

describe.each(HOST_ZONES)("a closure across a US clock change, host zone %s", (zone, offset) => {
  underHostZone(zone, offset);

  // Spring, 9 March 2025. Friday 7 March is on EST (UTC−5): F1's instant at 17:00 EST is 22:00Z and
  // the closure starts at 16:57 EST (21:57Z). Sunday 9 March is on EDT (UTC−4): the reopen at 18:14
  // EDT is 22:14Z and the M5 or M15 instant 22:15Z. 23:15Z would be 18:15 on a clock that did not move.
  const spring = closure("2025-03-07T21:57:00Z", "2025-03-09T22:14:00Z");

  it("spring, an H4 rule: the fill is at 22:15Z, not 23:15Z", () => {
    const decision = bar("2025-03-07T18:00:00Z", "H4"); // 13:00 EST
    const sunday = bar("2025-03-09T21:00:00Z", "H4"); // 17:00 EDT
    expect(entryFillProblem(decision, at(sunday, "2025-03-09T22:15:00Z"), spring, "M5")).toBe(
      undefined
    );
    expect(entryFillProblem(decision, at(sunday, "2025-03-09T23:15:00Z"), spring, "M5")).toMatch(
      /F23/
    );
  });

  it("spring, a D rule: Saturday's slot is 23 hours and Sunday's D bar opens at 21:00Z", () => {
    // D Thursday 6 March 17:00 EST (22:00Z) closes Friday 22:00Z, F1's instant. Saturday's slot
    // opens 22:00Z and closes at 17:00 EDT on Sunday, 21:00Z: 23 hours. Sunday's D bar, which holds
    // the 22:15Z fill, opens at 21:00Z; a D bar at 22:00Z on Sunday is off the grid.
    const decision = bar("2025-03-06T22:00:00Z", "D");
    expect(fillBarOf(decision).openTime).toBe(iso("2025-03-07T22:00:00Z"));
    const saturday = iso("2025-03-08T22:00:00Z");
    expect(closeTime(saturday, "D") - saturday).toBe(23 * HOUR_MS);
    const sundayD = bar("2025-03-09T21:00:00Z", "D");
    expect(entryFillProblem(decision, at(sundayD, "2025-03-09T22:15:00Z"), spring, "M5")).toBe(
      undefined
    );
    const wrongD = bar("2025-03-09T22:00:00Z", "D");
    expect(entryFillProblem(decision, at(wrongD, "2025-03-09T22:15:00Z"), spring, "M5")).toMatch(
      /the fill bar: .*off the grid/
    );
  });

  it("spring, an H1 rule on M15 data: the fill is at 22:15Z, in the H1 bar at 22:00Z", () => {
    const decision = bar("2025-03-07T21:00:00Z", "H1"); // 16:00 EST, closing at F1's instant
    const sunday = bar("2025-03-09T22:00:00Z", "H1");
    expect(entryFillProblem(decision, at(sunday, "2025-03-09T22:15:00Z"), spring, "M15")).toBe(
      undefined
    );
    const clockUnmoved = bar("2025-03-09T23:00:00Z", "H1");
    expect(
      entryFillProblem(decision, at(clockUnmoved, "2025-03-09T23:15:00Z"), spring, "M15")
    ).toMatch(/first M15 bar/);
  });

  it("fall, 2 November 2025, an H4 rule: the fill is at 23:15Z, not 22:15Z", () => {
    // Friday 31 October, EDT (UTC−4): H4 13:00 New York is 17:00Z, F1's instant 21:00Z; the closure
    // starts at 20:57Z. Sunday 2 November, EST (UTC−5): the reopen at 18:14 is 23:14Z, the M5
    // instant 23:15Z, in the H4 bar at 17:00 EST, 22:00Z.
    const decision = bar("2025-10-31T17:00:00Z", "H4");
    const fall = closure("2025-10-31T20:57:00Z", "2025-11-02T23:14:00Z");
    const sunday = bar("2025-11-02T22:00:00Z", "H4");
    expect(entryFillProblem(decision, at(sunday, "2025-11-02T23:15:00Z"), fall, "M5")).toBe(
      undefined
    );
    // 22:15Z is 18:15 on a clock that did not move: before the reopen.
    expect(entryFillProblem(decision, at(sunday, "2025-11-02T22:15:00Z"), fall, "M5")).toMatch(
      /cannot come before the reopen/
    );
  });
});

// F23 on the rule's own H4 and D bars, which sit on New York's wall clock, across each 2025 clock
// change. The reopen is 18:14 New York on the Sunday: 22:14Z in spring (EDT), 23:14Z in fall (EST).
// The first H4 open from it is 21:00 New York on the Sunday; the first D open is 17:00 New York on
// the Monday. Each is an hour off on a clock that did not move.
const springWeekend = closure("2025-03-07T21:57:00Z", "2025-03-09T22:14:00Z");
const fallWeekend = closure("2025-10-31T20:57:00Z", "2025-11-02T23:14:00Z");

describe.each(HOST_ZONES)(
  "F23 on New York's grids across a clock change, host zone %s",
  (zone, offset) => {
    underHostZone(zone, offset);

    it.each([
      // Spring: H4 Friday 7 March 13:00 EST (18:00Z) closes at 22:00Z, F1's instant. The first H4
      // open from the reopen is 21:00 EDT, Monday 10 March 01:00Z, not 02:00Z (21:00 EST).
      [
        "spring, H4",
        "2025-03-07T18:00:00Z",
        springWeekend,
        "H4",
        ["2025-03-10T01:00:00Z", "2025-03-10T02:00:00Z"],
      ],
      // Spring: D Thursday 6 March 17:00 EST (22:00Z) closes at Friday 22:00Z. The first D open from
      // the reopen is Monday 17:00 EDT, 21:00Z, not 22:00Z (17:00 EST).
      [
        "spring, D",
        "2025-03-06T22:00:00Z",
        springWeekend,
        "D",
        ["2025-03-10T21:00:00Z", "2025-03-10T22:00:00Z"],
      ],
      // Fall: H4 Friday 31 October 13:00 EDT (17:00Z) closes at 21:00Z. The first H4 open from the
      // reopen is 21:00 EST, Monday 3 November 02:00Z, not 01:00Z (21:00 EDT).
      [
        "fall, H4",
        "2025-10-31T17:00:00Z",
        fallWeekend,
        "H4",
        ["2025-11-03T02:00:00Z", "2025-11-03T01:00:00Z"],
      ],
      // Fall: D Thursday 30 October 17:00 EDT (21:00Z) closes at Friday 21:00Z. The first D open from
      // the reopen is Monday 17:00 EST, 22:00Z, not 21:00Z (17:00 EDT).
      [
        "fall, D",
        "2025-10-30T21:00:00Z",
        fallWeekend,
        "D",
        ["2025-11-03T22:00:00Z", "2025-11-03T21:00:00Z"],
      ],
    ] as const)(
      "%s data: the fill takes the first open on the moved clock",
      (_, open, closed, tf, [due, unmoved]) => {
        const decision = bar(open, tf);
        const fillBar = bar(due, tf);
        expect(entryFillProblem(decision, at(fillBar, due), closed, tf)).toBeUndefined();
        expect(entryFillProblem(decision, at(fillBar, unmoved), closed, tf)).toMatch(/F23/);
      }
    );

    it("takes a reopen that falls on an H4 open as its own instant, on H4 and on M5 data", () => {
      // The daily closure reopening at 01:00Z on Thursday 15 May (21:00 New York), an H4 open: the
      // fill is at the reopen itself on either data; the next H4 open, 05:00Z, is refused.
      const onH4Open = closure("2025-05-14T20:57:00Z", "2025-05-15T01:00:00Z");
      for (const fillBars of ["H4", "M5"] as const) {
        const fill = at(nextH4, "2025-05-15T01:00:00Z");
        expect(entryFillProblem(breakDecision, fill, onH4Open, fillBars)).toBeUndefined();
      }
      const later = at(bar("2025-05-15T05:00:00Z", "H4"), "2025-05-15T05:00:00Z");
      expect(entryFillProblem(breakDecision, later, onH4Open, "H4")).toMatch(/F23/);
    });
  }
);

describe.each(HOST_ZONES)("a closure's edges and refusals, host zone %s", (zone, offset) => {
  underHostZone(zone, offset);

  const fill = at(breakBar, "2025-05-14T22:15:00Z");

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
    ["a minute before the reopen", at(breakBar, "2025-05-14T22:13:00Z"), /cannot come before/],
    ["in a later bar that does not hold it", at(nextH4, "2025-05-14T22:15:00Z"), /holds its/],
    ["in a bar before F1's bar", at(breakDecision, "2025-05-14T22:15:00Z"), /holds its/],
  ] as const)("refuses a fill %s", (_, refused, problem) => {
    expect(entryFillProblem(breakDecision, refused, daily, "M5")).toMatch(problem);
  });

  it("refuses an at-bar-open fill at Friday 21:00Z, inside the weekend", () => {
    const fridaySlot = fillBarOf(fridayH4);
    const fill0: EntryFill = { ...at(fridaySlot, "2025-05-16T21:00:00Z"), timing: "at-bar-open" };
    expect(entryFillProblem(fridayH4, fill0, weekend, "H4")).toMatch(/falls in a closure/);
  });

  it("refuses a weekend fill at Sunday 21:00Z, before the reopen at 22:14Z", () => {
    expect(entryFillProblem(fridayH4, at(sundayH4, "2025-05-18T21:00:00Z"), weekend, "M5")).toMatch(
      /cannot come before the reopen/
    );
  });
});
