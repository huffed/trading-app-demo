/**
 * 07 §13 F1: a decision at a bar's close fills at the next bar's open on the
 * grid; a closure delays it to the reopen (R2.3, R2.5), which the type allows.
 * Dates are in May 2025, when New York is on EDT (UTC−4); every instant is
 * worked by hand. Run under three host zones: none of it reads the host's.
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { type EntryFill, entryFillProblem, fillBarOf } from "./fill";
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
// the week's close. The grid's next H4 slot is Friday 21:00Z; the data's next bar is Sunday
// 18 May's 17:00 New York (21:00Z) bar, after OANDA's weekend.
const fridayH4: BarRef = { openTime: iso("2025-05-16T17:00:00Z"), timeframe: "H4" };
const sundayH4: BarRef = { openTime: iso("2025-05-18T21:00:00Z"), timeframe: "H4" };

// Wednesday 14 May 2025: the H4 bar at 13:00 New York (17:00Z) closes at 17:00 New York (21:00Z),
// the start of the daily break. The next H4 bar runs from 21:00Z to 01:00Z on 15 May.
const breakDecision: BarRef = { openTime: iso("2025-05-14T17:00:00Z"), timeframe: "H4" };
const breakBar: BarRef = { openTime: iso("2025-05-14T21:00:00Z"), timeframe: "H4" };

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

describe.each(HOST_ZONES)("F1: an entry fill's timing, host zone %s", (zone, offset) => {
  underHostZone(zone, offset);

  it("takes a fill at the open of the bar F1 names", () => {
    expect(entryFillProblem(decisionH4, onTime)).toBeUndefined();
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
  ] satisfies [string, EntryFill, RegExp][])(
    "refuses a fill at-bar-open %s",
    (_, fill, problem) => {
      expect(entryFillProblem(decisionH4, fill)).toMatch(problem);
    }
  );

  it("takes a fill delayed by the weekend to the reopen's bar", () => {
    // Due at Friday 21:00Z, inside the weekend; filled at Sunday's 21:00Z bar's open.
    const atReopen: EntryFill = {
      bar: sundayH4,
      timing: "at-reopen",
      time: sundayH4.openTime,
      price: 2345.9,
    };
    expect(entryFillProblem(fridayH4, atReopen)).toBeUndefined();
    // The same fill is not at the open of the bar F1 names.
    expect(entryFillProblem(fridayH4, { ...atReopen, timing: "at-bar-open" })).toMatch(
      /in the bar F1 names/
    );
  });

  it("takes a fill delayed by the daily break, inside the bar F1 names", () => {
    // Due at 21:00Z, inside the break; filled at a reopen of 22:20Z (18:20 New York, a test
    // value, where B4's sessions would give the venue's), inside the 21:00Z bar.
    const afterBreak: EntryFill = {
      bar: breakBar,
      timing: "at-reopen",
      time: iso("2025-05-14T22:20:00Z"),
      price: 2345.9,
    };
    expect(entryFillProblem(breakDecision, afterBreak)).toBeUndefined();
  });

  it.each([
    [
      "at the open of the bar F1 names",
      { bar: breakBar, time: breakBar.openTime },
      /comes after the open of the bar F1 names/,
    ],
    [
      "in a bar before the one F1 names",
      { bar: breakDecision, time: iso("2025-05-14T22:20:00Z") },
      /in the bar F1 names or a later one/,
    ],
    [
      // The 21:00Z bar closes at 01:00Z on 15 May (21:00 New York).
      "at its bar's close",
      { bar: breakBar, time: iso("2025-05-15T01:00:00Z") },
      /inside its bar/,
    ],
  ] as const)("refuses a fill at-reopen %s", (_, where, problem) => {
    const fill: EntryFill = { ...where, timing: "at-reopen", price: 2345.9 };
    expect(entryFillProblem(breakDecision, fill)).toMatch(problem);
  });
});
