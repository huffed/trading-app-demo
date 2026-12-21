/**
 * 07 §13 F1: a decision at a bar's close fills at the next bar's open on the
 * grid; a closure at that instant delays it to the reopen (R2.3, R2.5), no later
 * than the open of the first bar from the reopen (F23). Dates are in May 2025,
 * when New York is on EDT (UTC−4); every instant is worked by hand. The closures
 * are test values (16:57 to 18:14 New York), none of them a venue's hours. Run
 * under three host zones: none of it reads the host's.
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { type Closure, type EntryFill, entryFillProblem, fillBarOf } from "./fill";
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

// Wednesday 14 May 2025: H4 05:00 New York is 09:00Z; the next H4 bar, 09:00 New York, is 13:00Z.
const decisionH4: BarRef = { openTime: iso("2025-05-14T09:00:00Z"), timeframe: "H4" };
const fillH4: BarRef = { openTime: iso("2025-05-14T13:00:00Z"), timeframe: "H4" };

const onTime: EntryFill = {
  bar: fillH4,
  timing: "at-bar-open",
  time: fillH4.openTime,
  price: 2345.9,
};

// Friday 16 May 2025: the H4 bar at 13:00 New York (17:00Z) closes at 17:00 New York (21:00Z),
// OANDA's weekly close; F1's instant is Friday 21:00Z. The weekend closure runs from 16:57 New
// York on Friday (20:57Z) to 18:14 New York on Sunday 18 May (22:14Z). The first H4 bar from the
// reopen opens at 21:00 New York on Sunday (01:00Z on Monday 19 May).
const fridayH4: BarRef = { openTime: iso("2025-05-16T17:00:00Z"), timeframe: "H4" };
const weekend: Closure = { start: iso("2025-05-16T20:57:00Z"), end: iso("2025-05-18T22:14:00Z") };
const sundayH4: BarRef = { openTime: iso("2025-05-18T21:00:00Z"), timeframe: "H4" };
const mondayH4: BarRef = { openTime: iso("2025-05-19T01:00:00Z"), timeframe: "H4" };

// Wednesday 14 May 2025: the H4 bar at 13:00 New York (17:00Z) closes at 17:00 New York (21:00Z),
// OANDA's daily close; F1's instant is 21:00Z. The daily closure runs from 16:57 to 18:14 New
// York (20:57Z to 22:14Z). The H4 bar at 21:00Z holds the reopen; the first H4 bar from the
// reopen opens at 01:00Z on 15 May (21:00 New York).
const breakDecision: BarRef = { openTime: iso("2025-05-14T17:00:00Z"), timeframe: "H4" };
const daily: Closure = { start: iso("2025-05-14T20:57:00Z"), end: iso("2025-05-14T22:14:00Z") };
const breakBar: BarRef = { openTime: iso("2025-05-14T21:00:00Z"), timeframe: "H4" };
const nextH4: BarRef = { openTime: iso("2025-05-15T01:00:00Z"), timeframe: "H4" };

describe.each(HOST_ZONES)("F1: the bar an entry fills at, host zone %s", (zone, offset) => {
  underHostZone(zone, offset);

  it.each([
    // M30 10:00 New York (14:00Z) → 10:30 New York (14:30Z).
    ["M30", "2025-05-14T14:00:00Z", "2025-05-14T14:30:00Z"],
    // H1 13:00 New York (17:00Z) → 14:00 New York (18:00Z).
    ["H1", "2025-05-14T17:00:00Z", "2025-05-14T18:00:00Z"],
    // H4 05:00 New York (09:00Z) → 09:00 New York (13:00Z).
    ["H4", "2025-05-14T09:00:00Z", "2025-05-14T13:00:00Z"],
    // D Tuesday 17:00 New York (21:00Z) → Wednesday 17:00 New York (21:00Z).
    ["D", "2025-05-13T21:00:00Z", "2025-05-14T21:00:00Z"],
  ] as const)("fills a %s decision at the next bar's open", (timeframe, decision, fill) => {
    expect(fillBarOf({ openTime: iso(decision), timeframe })).toEqual({
      openTime: iso(fill),
      timeframe,
    });
  });

  it("names the grid's slot after the week's last bar, which the data does not have", () => {
    expect(fillBarOf(fridayH4)).toEqual({
      openTime: iso("2025-05-16T21:00:00Z"),
      timeframe: "H4",
    });
  });

  it("returns a frozen bar, and refuses a decision bar off the grid", () => {
    expect(Object.isFrozen(fillBarOf(decisionH4))).toBe(true);
    // 06:00 New York is not an H4 open.
    const offGrid: BarRef = { openTime: iso("2025-05-14T10:00:00Z"), timeframe: "H4" };
    expect(() => fillBarOf(offGrid)).toThrow(/off the grid/);
  });
});

describe.each(HOST_ZONES)("F1: a fill with the venue open, host zone %s", (zone, offset) => {
  underHostZone(zone, offset);

  it("takes a fill at the open of the bar F1 names", () => {
    expect(entryFillProblem(decisionH4, onTime, undefined)).toBeUndefined();
  });

  it.each([
    [
      "in a later bar",
      { ...onTime, bar: breakDecision, time: breakDecision.openTime },
      /in the bar F1 names/,
    ],
    ["after its bar's open", { ...onTime, time: fillH4.openTime + 60_000 }, /at its bar's open/],
    [
      "on another timeframe",
      { ...onTime, bar: { openTime: fillH4.openTime, timeframe: "M30" } },
      /fill bar is M30 and the decision bar H4/,
    ],
    ["at a time that is not whole milliseconds", { ...onTime, time: 0.5 }, /not an instant/],
    ["at a zero price", { ...onTime, price: 0 }, /fill price 0/],
    ["at a price that is not a number", { ...onTime, price: Number.NaN }, /fill price NaN/],
    [
      // A late fill on a Wednesday with no closure: the venue was open, so it is not a reopen.
      "labelled at-reopen",
      { ...onTime, timing: "at-reopen", time: fillH4.openTime + 60_000 },
      /needs the closure that holds F1's instant/,
    ],
  ] satisfies [string, EntryFill, RegExp][])("refuses a fill %s", (_, fill, problem) => {
    expect(entryFillProblem(decisionH4, fill, undefined)).toMatch(problem);
  });
});

describe.each(HOST_ZONES)("F1: a fill after a closure, host zone %s", (zone, offset) => {
  underHostZone(zone, offset);

  it.each([
    ["at the reopen, with finer bars, in the bar that holds it", sundayH4, "2025-05-18T22:14:00Z"],
    ["at the open of the first bar from the reopen (F23)", mondayH4, "2025-05-19T01:00:00Z"],
  ] as const)("takes a weekend fill %s", (_, bar, time) => {
    const fill: EntryFill = { bar, timing: "at-reopen", time: iso(time), price: 2345.9 };
    expect(entryFillProblem(fridayH4, fill, weekend)).toBeUndefined();
  });

  it.each([
    ["at the reopen, inside the bar F1 names", breakBar, "2025-05-14T22:14:00Z"],
    ["at the open of the first bar from the reopen (F23)", nextH4, "2025-05-15T01:00:00Z"],
  ] as const)("takes a daily fill %s", (_, bar, time) => {
    const fill: EntryFill = { bar, timing: "at-reopen", time: iso(time), price: 2345.9 };
    expect(entryFillProblem(breakDecision, fill, daily)).toBeUndefined();
  });

  it("refuses an at-bar-open fill at Friday 21:00Z, inside the weekend", () => {
    const fridaySlot = fillBarOf(fridayH4);
    const fill: EntryFill = {
      bar: fridaySlot,
      timing: "at-bar-open",
      time: fridaySlot.openTime,
      price: 2345.9,
    };
    expect(entryFillProblem(fridayH4, fill, weekend)).toMatch(/falls in a closure/);
  });

  it("refuses a weekend fill at Sunday 21:00Z, before the venue reopens at 22:14Z", () => {
    const fill: EntryFill = {
      bar: sundayH4,
      timing: "at-reopen",
      time: sundayH4.openTime,
      price: 2345.9,
    };
    expect(entryFillProblem(fridayH4, fill, weekend)).toMatch(/at or after the reopen/);
  });

  it.each([
    ["a minute before the reopen", breakBar, "2025-05-14T22:13:00Z", /at or after the reopen/],
    // 01:20Z is inside the 01:00Z bar, after its open: finer bars never fill later than that open.
    ["after the open of the first bar from the reopen", nextH4, "2025-05-15T01:20:00Z", /F23/],
    ["in a bar that does not hold its instant", nextH4, "2025-05-14T22:14:00Z", /holds its/],
  ] as const)("refuses a daily fill %s", (_, bar, time, problem) => {
    const fill: EntryFill = { bar, timing: "at-reopen", time: iso(time), price: 2345.9 };
    expect(entryFillProblem(breakDecision, fill, daily)).toMatch(problem);
  });

  it.each([
    // 21:10Z to 22:14Z starts after F1's instant, 21:00Z.
    [
      "that does not hold F1's instant",
      "2025-05-14T21:10:00Z",
      "2025-05-14T22:14:00Z",
      /does not hold F1's instant/,
    ],
    ["that ends where it starts", "2025-05-14T20:57:00Z", "2025-05-14T20:57:00Z", /not a span/],
  ] as const)("refuses a closure %s", (_, start, end, problem) => {
    const closure: Closure = { start: iso(start), end: iso(end) };
    const fill: EntryFill = {
      bar: breakBar,
      timing: "at-reopen",
      time: iso("2025-05-14T22:14:00Z"),
      price: 2345.9,
    };
    expect(entryFillProblem(breakDecision, fill, closure)).toMatch(problem);
  });
});
