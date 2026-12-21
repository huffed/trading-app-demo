/**
 * 07 §13 F1: a decision at a bar's close fills at the next bar's open on the
 * grid. Its basic cases, with the venue open; the closures are in
 * fill-closure.test.ts. Dates are in May 2025, when New York is on EDT (UTC−4);
 * every instant is worked by hand. Run under three host zones: none of it reads
 * the host's.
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
const laterH4: BarRef = { openTime: iso("2025-05-14T17:00:00Z"), timeframe: "H4" };

const onTime: EntryFill = {
  bar: fillH4,
  timing: "at-bar-open",
  time: fillH4.openTime,
  price: 2345.9,
};

/** A bar as an untyped row would carry it, with a timeframe the type does not allow. */
function untypedBar(value: object): BarRef {
  return JSON.parse(JSON.stringify(value)) as BarRef;
}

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
    // Friday 16 May's H4 bar at 13:00 New York (17:00Z) closes at Friday 21:00Z.
    const friday: BarRef = { openTime: iso("2025-05-16T17:00:00Z"), timeframe: "H4" };
    expect(fillBarOf(friday)).toEqual({ openTime: iso("2025-05-16T21:00:00Z"), timeframe: "H4" });
  });

  it("returns a frozen bar, and refuses a decision bar off the grid", () => {
    expect(Object.isFrozen(fillBarOf(decisionH4))).toBe(true);
    // 06:00 New York is not an H4 open.
    const offGrid: BarRef = { openTime: iso("2025-05-14T10:00:00Z"), timeframe: "H4" };
    expect(() => fillBarOf(offGrid)).toThrow(/decision bar: .*off the grid/);
  });

  it("refuses a timeframe the grid does not know, and an open beyond a Date, with its reason", () => {
    const h3 = untypedBar({ openTime: decisionH4.openTime, timeframe: "H3" });
    expect(() => fillBarOf(h3)).toThrow(
      /decision bar: the timeframe "H3" is not one the grid knows/
    );
    // 8.7e15 ms is past the ±8.64e15 a Date holds; it is a safe integer, so only the bound refuses it.
    const far: BarRef = { openTime: 8.7e15, timeframe: "H4" };
    expect(() => fillBarOf(far)).toThrow(/decision bar: .* is not an instant/);
  });
});

describe.each(HOST_ZONES)("F1: a fill with the venue open, host zone %s", (zone, offset) => {
  underHostZone(zone, offset);

  it("takes a fill at the open of the bar F1 names", () => {
    expect(entryFillProblem(decisionH4, onTime, undefined, "H4")).toBeUndefined();
    expect(entryFillProblem(decisionH4, onTime, undefined, "M5")).toBeUndefined();
  });

  it.each([
    ["in a later bar", { ...onTime, bar: laterH4, time: laterH4.openTime }, /in the bar F1 names/],
    ["after its bar's open", { ...onTime, time: fillH4.openTime + 60_000 }, /at its bar's open/],
    [
      "on another timeframe",
      { ...onTime, bar: { openTime: fillH4.openTime, timeframe: "M30" } },
      /fill bar is M30 and the decision bar H4/,
    ],
    ["at a time that is not whole milliseconds", { ...onTime, time: 0.5 }, /not an instant/],
    // A safe integer past what a Date holds: refused, not a RangeError from printing it.
    ["at a time beyond a Date", { ...onTime, time: 8.7e15 }, /fill time 8700000000000000/],
    ["at a zero price", { ...onTime, price: 0 }, /fill price 0/],
    ["at a price that is not a number", { ...onTime, price: Number.NaN }, /fill price NaN/],
    [
      // A late fill on a Wednesday with no closure: the venue was open, so it is not a reopen.
      "labelled at-reopen",
      { ...onTime, timing: "at-reopen", time: fillH4.openTime + 60_000 },
      /needs the closure that holds F1's instant/,
    ],
  ] satisfies [string, EntryFill, RegExp][])("refuses a fill %s", (_, fill, problem) => {
    expect(entryFillProblem(decisionH4, fill, undefined, "H4")).toMatch(problem);
  });

  it("refuses a timing it does not know with its own message", () => {
    const atClose = JSON.parse(JSON.stringify({ ...onTime, timing: "at-close" })) as EntryFill;
    expect(entryFillProblem(decisionH4, atClose, undefined, "H4")).toMatch(
      /fill's timing "at-close" is not one of at-bar-open, at-reopen/
    );
  });

  it("names the bar whose timeframe the grid does not know: the decision bar or the fill bar", () => {
    const h3Decision = untypedBar({ openTime: decisionH4.openTime, timeframe: "H3" });
    expect(entryFillProblem(h3Decision, onTime, undefined, "H4")).toMatch(
      /^the decision bar: the timeframe "H3"/
    );
    const h3Fill = { ...onTime, bar: untypedBar({ openTime: fillH4.openTime, timeframe: "H3" }) };
    expect(entryFillProblem(decisionH4, h3Fill, undefined, "H4")).toMatch(
      /^the fill bar: the timeframe "H3"/
    );
  });

  it("refuses fill data coarser than the rule's bars, or on a timeframe the grid does not know", () => {
    const m30: BarRef = { openTime: iso("2025-05-14T14:00:00Z"), timeframe: "M30" };
    const m30Fill: EntryFill = {
      ...onTime,
      bar: fillBarOf(m30),
      time: iso("2025-05-14T14:30:00Z"),
    };
    expect(entryFillProblem(m30, m30Fill, undefined, "M30")).toBeUndefined();
    expect(entryFillProblem(m30, m30Fill, undefined, "H1")).toMatch(/H1, is coarser than .* M30/);
    const h3 = untypedBar({ openTime: 0, timeframe: "H3" }).timeframe;
    expect(entryFillProblem(m30, m30Fill, undefined, h3)).toMatch(/fill data's timeframe "H3"/);
  });
});
