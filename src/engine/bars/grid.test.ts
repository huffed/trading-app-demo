/**
 * 07 R3.1's bar part and R1.2's grid: on every US and EU DST change from 2007 to
 * 2027, the close of each daily bar from Thursday's 17:00 and each 4-hour bar
 * from Friday's 13:00 before it, to the Monday after. Expected instants come from
 * dst.ts's rules and grid.ts reads ICU's zone data, so each case holds two
 * sources against each other; 2026 is also worked by hand. The bars that span a
 * US change never appear in the data, so their lengths here are the model's
 * answer, unverified by the data (grid.ts).
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { NEW_YORK } from "../time/clocks";
import {
  FIRST_DST_YEAR,
  LAST_DST_YEAR,
  euChanges,
  ruleOffsetMinutes,
  usChanges,
} from "../time/dst";
import { type CivilDate, addCivilDays, formatCivilDate } from "../time/zoned";
import { type Timeframe } from "./bar";
import { closeTime, gridProblem, latestClosedOpen } from "./grid";

const MINUTE_MS = 60_000;
const HOUR_MS = 3_600_000;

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

const YEARS = Array.from(
  { length: LAST_DST_YEAR - FIRST_DST_YEAR + 1 },
  (_, i) => FIRST_DST_YEAR + i
);

/** The instant New York reads `hour`:00 on `date`, by dst.ts's rule offsets, not ICU's. */
function ruleNewYork(date: CivilDate, hour: number): number {
  const asUtc = Date.UTC(date.year, date.month - 1, date.day, hour);
  const first = asUtc - ruleOffsetMinutes(NEW_YORK, asUtc) * MINUTE_MS;
  return asUtc - ruleOffsetMinutes(NEW_YORK, first) * MINUTE_MS;
}

type Kind = "US forward" | "US back" | "EU";

/**
 * The bars around a change whose real length is not nominal, by hand: [timeframe,
 * open day from the Sunday, open hour in New York, real hours or "refused"]. The
 * lengths are the model's answer, unverified by the data; the refusals are where
 * the model has no answer. Europe's changes move nothing: the grid is New York's.
 */
const SPECIAL: Readonly<
  Record<Kind, readonly (readonly [Timeframe, number, number, number | "refused"])[]>
> = {
  "US forward": [
    ["D", -1, 17, 23], // Saturday 17:00 EST to Sunday 17:00 EDT
    ["H4", 0, 1, 3], // Sunday 01:00 EST to 05:00 EDT
  ],
  "US back": [
    ["D", -1, 17, 25], // Saturday 17:00 EDT to Sunday 17:00 EST
    ["H4", -1, 21, "refused"], // closes at the repeated 01:00
    ["H4", 0, 1, "refused"], // opens at it
  ],
  EU: [],
};

/**
 * Each grid bar's open, as [day from the Sunday, hour]: daily bars from Thursday's 17:00, 4-hour
 * bars from Friday's 13:00, to Sunday's last, which closes on the Monday.
 */
function opensAround(timeframe: "H4" | "D"): (readonly [number, number])[] {
  const hours = timeframe === "D" ? [17] : [1, 5, 9, 13, 17, 21];
  const firstDay = timeframe === "D" ? -3 : -2;
  const opens: (readonly [number, number])[] = [];
  for (let day = firstDay; day <= 0; day += 1) {
    for (const hour of hours) {
      if (timeframe === "D" || day > -2 || hour >= 13) opens.push([day, hour]);
    }
  }
  return opens;
}

function changesOf(year: number): (readonly [Kind, number])[] {
  const us = usChanges(year);
  const eu = euChanges(year);
  return [
    ["US forward", us.forward],
    ["EU", eu.forward],
    ["EU", eu.back],
    ["US back", us.back],
  ];
}

/** Each change falls on a Sunday in UTC: 01:00 (EU), 06:00 or 07:00 (US). */
function sundayOf(instant: number): CivilDate {
  const d = new Date(instant);
  return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, day: d.getUTCDate() };
}

function checkBar(
  kind: Kind,
  sunday: CivilDate,
  timeframe: "H4" | "D",
  [day, hour]: readonly [number, number]
): void {
  const label = `${kind} ${formatCivilDate(sunday)}: ${timeframe} opening day ${String(day)} ${String(hour)}:00`;
  const open = ruleNewYork(addCivilDays(sunday, day), hour);
  const special = SPECIAL[kind].find(([tf, d, h]) => tf === timeframe && d === day && h === hour);
  const nominal = timeframe === "D" ? 24 : 4;
  const hours = special === undefined ? nominal : special[3];
  if (hours === "refused") {
    expect(gridProblem(open, timeframe), label).toMatch(/occurs twice \(the clocks go back\)/);
    expect(() => closeTime(open, timeframe), label).toThrow(/grid: a H4 bar opening/);
    return;
  }
  const close = closeTime(open, timeframe);
  const [closeDay, closeHour] =
    timeframe === "D" ? [day + 1, 17] : [hour === 21 ? day + 1 : day, (hour + 4) % 24];
  expect(close, label).toBe(ruleNewYork(addCivilDays(sunday, closeDay), closeHour));
  expect((close - open) / HOUR_MS, label).toBe(hours);
  expect(latestClosedOpen(close, timeframe), label).toBe(open);
}

/**
 * The latest closed 4-hour bar around the fall-back change, by hand: [now in milliseconds from
 * the change (01:00 EST), then the bar's open in hours from it]. Refused only where the answer
 * turns on which 01:00 OANDA uses: the first 01:00 to 01:59 (EDT), and 05:00 to 08:59 EST.
 */
const FALL_BACK_LATEST: readonly (readonly [number, number | "refused"])[] = [
  [-5 * HOUR_MS, -9], // Saturday 21:00 EDT: Saturday's 17:00 bar
  [-HOUR_MS - 1, -9], // 00:59:59.999 EDT: the same
  [-HOUR_MS, "refused"], // 01:00 EDT: Saturday's 21:00 bar has closed on one reading only
  [-1, "refused"], // 01:59:59.999 EDT
  [0, -5], // 01:00 EST: Saturday's 21:00 bar, closed on either reading
  [4 * HOUR_MS - 1, -5], // 04:59:59.999 EST
  [4 * HOUR_MS, "refused"], // 05:00 EST: the latest closed bar opened at the repeated 01:00
  [8 * HOUR_MS - 1, "refused"], // 08:59:59.999 EST
  [8 * HOUR_MS, 4], // 09:00 EST: the 05:00 EST bar
];

describe.each(HOST_ZONES)("R3.1: bars around every DST change, host zone %s", (zone, offset) => {
  underHostZone(zone, offset);

  it.each(YEARS)(
    "%i: each bar from Thursday or Friday to Monday closes on the grid; the 3-, 23- and 25-hour bars are the model's answer, unverified by the data",
    (year) => {
      for (const [kind, change] of changesOf(year)) {
        for (const timeframe of ["H4", "D"] as const) {
          for (const open of opensAround(timeframe)) {
            checkBar(kind, sundayOf(change), timeframe, open);
          }
        }
      }
    }
  );

  it.each(YEARS)(
    "%i: the fall-back night's 01:00s are refused as a 4-hour open, and the latest closed 4-hour bar only where it turns on them",
    (year) => {
      const back = usChanges(year).back; // 06:00 UTC: 01:00 EST, an hour after 01:00 EDT
      expect(gridProblem(back - HOUR_MS, "H4")).toMatch(/01:00 New York occurs twice/);
      expect(gridProblem(back, "H4")).toMatch(/01:00 New York occurs twice/);
      for (const [fromBack, answer] of FALL_BACK_LATEST) {
        const now = back + fromBack;
        const label = `${String(year)}, ${String(fromBack)} ms from the change`;
        if (answer === "refused") {
          expect(() => latestClosedOpen(now, "H4"), label).toThrow(
            /^grid: .*(one reading|occurs twice)/
          );
        } else {
          expect(latestClosedOpen(now, "H4"), label).toBe(back + answer * HOUR_MS);
        }
      }
    }
  );
});

// Worked by hand, not by the code. New York is UTC-5 in winter and UTC-4 in summer. 2026: the US
// goes forward on Sunday 8 March (07:00 UTC) and back on Sunday 1 November (06:00 UTC); Europe on
// 29 March and 25 October (01:00 UTC), when New York is on summer time either side.
const HAND_2026 = [
  ["D", "2026-03-05T22:00Z", "2026-03-06T22:00Z"], // Friday's daily bar, Thursday 17:00 EST
  ["H4", "2026-03-06T18:00Z", "2026-03-06T22:00Z"], // Friday 13:00 to 17:00 EST, the week's last
  ["D", "2026-03-07T22:00Z", "2026-03-08T21:00Z"], // Saturday 17:00 EST to Sunday 17:00 EDT: 23 h, the model's answer
  ["H4", "2026-03-08T02:00Z", "2026-03-08T06:00Z"], // Saturday 21:00 EST to Sunday 01:00 EST
  ["H4", "2026-03-08T06:00Z", "2026-03-08T09:00Z"], // Sunday 01:00 EST to 05:00 EDT: 3 h, the model's answer
  ["D", "2026-03-08T21:00Z", "2026-03-09T21:00Z"], // Sunday's reopen, 17:00 EDT
  ["D", "2026-03-28T21:00Z", "2026-03-29T21:00Z"], // Europe forward: Saturday 17:00 EDT, 24 h
  ["H4", "2026-03-29T01:00Z", "2026-03-29T05:00Z"], // Saturday 21:00 EDT to Sunday 01:00 EDT
  ["D", "2026-10-24T21:00Z", "2026-10-25T21:00Z"], // Europe back: the same
  ["H4", "2026-10-25T01:00Z", "2026-10-25T05:00Z"],
  ["D", "2026-10-29T21:00Z", "2026-10-30T21:00Z"], // Friday's daily bar, Thursday 17:00 EDT
  ["H4", "2026-10-30T17:00Z", "2026-10-30T21:00Z"], // Friday 13:00 to 17:00 EDT
  ["D", "2026-10-31T21:00Z", "2026-11-01T22:00Z"], // Saturday 17:00 EDT to Sunday 17:00 EST: 25 h, the model's answer
  ["H4", "2026-11-01T01:00Z", "refused"], // Saturday 21:00 EDT, closing at the repeated 01:00
  ["H4", "2026-11-01T05:00Z", "refused"], // 01:00 EDT
  ["H4", "2026-11-01T06:00Z", "refused"], // 01:00 EST
  ["H4", "2026-11-01T10:00Z", "2026-11-01T14:00Z"], // 05:00 to 09:00 EST
  ["D", "2026-11-01T22:00Z", "2026-11-02T22:00Z"], // Sunday's reopen, 17:00 EST
] as const;

describe.each(HOST_ZONES)(
  "R3.1 worked by hand for 2026 (the 3-, 23- and 25-hour bars: the model's answer, unverified by the data), host zone %s",
  (zone, offset) => {
    underHostZone(zone, offset);

    it.each(HAND_2026)("%s opening %s closes at %s", (timeframe, open, close) => {
      if (close === "refused") {
        expect(gridProblem(iso(open), timeframe)).toMatch(/occurs twice/);
      } else {
        expect(gridProblem(iso(open), timeframe)).toBeUndefined();
        expect(closeTime(iso(open), timeframe)).toBe(iso(close));
      }
    });
  }
);

describe.each(HOST_ZONES)("the grid, host zone %s", (zone, offset) => {
  underHostZone(zone, offset);

  it("names an open off the grid, which is New York's and not UTC's", () => {
    expect(gridProblem(iso("2026-01-13T22:00Z"), "D")).toBeUndefined(); // 17:00 EST
    expect(gridProblem(iso("2026-07-14T22:00Z"), "D")).toMatch(
      /opens at 18:00 New York, off the grid \(17\)/
    );
    expect(gridProblem(iso("2026-01-13T07:00Z"), "H4")).toMatch(/opens at 02:00 New York/);
    expect(gridProblem(iso("2026-01-13T22:00Z") + 1, "D")).toMatch(/off the grid/);
    expect(gridProblem(iso("2026-01-13T22:15Z"), "M30")).toMatch(
      /opens at 17:15:00 New York, off the 30-minute grid/
    );
    expect(gridProblem(iso("2026-01-13T22:30Z"), "H1")).toMatch(/off the 60-minute grid/);
    expect(gridProblem(Number.NaN, "M1")).toMatch(/not an instant/);
    expect(() => closeTime(iso("2026-01-13T07:00Z"), "H4")).toThrow(
      /grid: a H4 bar opening 2026-01-13T07:00:00.000Z opens at 02:00/
    );
  });

  it("keeps hourly and finer bars their real length across the changes: the model's answer, unverified by the data", () => {
    expect(closeTime(iso("2026-03-08T06:00Z"), "H1")).toBe(iso("2026-03-08T07:00Z")); // 01:00 EST to 03:00 EDT
    expect(closeTime(iso("2026-11-01T05:00Z"), "H1")).toBe(iso("2026-11-01T06:00Z")); // the first 01:00
    expect(closeTime(iso("2026-11-01T06:00Z"), "H1")).toBe(iso("2026-11-01T07:00Z")); // the second
    expect(closeTime(iso("2026-11-01T05:30Z"), "M30")).toBe(iso("2026-11-01T06:00Z"));
  });

  it("finds the latest closed bar, on a weekday, at a close and in the weekend", () => {
    const tuesday = iso("2026-01-13T18:15Z"); // 13:15 EST
    expect(latestClosedOpen(tuesday, "M30")).toBe(iso("2026-01-13T17:30Z"));
    expect(latestClosedOpen(tuesday, "H1")).toBe(iso("2026-01-13T17:00Z"));
    expect(latestClosedOpen(tuesday, "H4")).toBe(iso("2026-01-13T14:00Z"));
    expect(latestClosedOpen(iso("2026-01-13T18:00Z"), "H4")).toBe(iso("2026-01-13T14:00Z"));
    expect(latestClosedOpen(iso("2026-01-13T17:59:59.999Z"), "H4")).toBe(iso("2026-01-13T10:00Z"));
    expect(latestClosedOpen(tuesday, "D")).toBe(iso("2026-01-11T22:00Z"));
    const saturday = iso("2026-01-17T12:00Z"); // 07:00 EST: a grid bar, though the data has none
    expect(latestClosedOpen(saturday, "D")).toBe(iso("2026-01-15T22:00Z"));
    expect(latestClosedOpen(saturday, "H4")).toBe(iso("2026-01-17T06:00Z"));
    expect(latestClosedOpen(iso("2026-11-01T14:00Z"), "H4")).toBe(iso("2026-11-01T10:00Z"));
  });
});

// The sweep is the costliest check here, so it runs under UTC and one other zone, not three: Los
// Angeles keeps US DST on New York's dates, so a leak of the host's zone would move a boundary
// by an hour on exactly the weekends swept.
const SWEEP_ZONES = [
  ["UTC", 0],
  ["America/Los_Angeles", 480],
] as const;

/** Every 15 minutes, and a millisecond before each, from 36 hours before each of 2026's changes to 36 after. */
function sweepInstants(): number[] {
  return changesOf(2026).flatMap(([, change]) =>
    Array.from({ length: 289 }, (_, i) => change - 36 * HOUR_MS + i * 15 * MINUTE_MS).flatMap(
      (t) => [t - 1, t]
    )
  );
}

describe.each(SWEEP_ZONES)("the grid around 2026's DST changes, host zone %s", (zone, offset) => {
  underHostZone(zone, offset);

  it("agrees with itself: the latest closed bar closed by now, and the one after it has not", () => {
    const back = usChanges(2026).back;
    // Where the answer, or the next bar's close, turns on the repeated 01:00; checked point by
    // point in FALL_BACK_LATEST above.
    const onRepeated = (t: number): boolean => t >= back - 5 * HOUR_MS && t < back + 8 * HOUR_MS;
    const wrong: string[] = [];
    for (const now of sweepInstants()) {
      for (const timeframe of ["M30", "H4", "D"] as const) {
        if (timeframe === "H4" && onRepeated(now)) continue;
        const close = closeTime(latestClosedOpen(now, timeframe), timeframe);
        if (close > now || closeTime(close, timeframe) <= now) {
          wrong.push(`${timeframe} ${new Date(now).toISOString()}`);
        }
      }
    }
    expect(wrong).toEqual([]);
  });
});
