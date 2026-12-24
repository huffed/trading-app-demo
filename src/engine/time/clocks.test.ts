/**
 * 07 R3.1's proof: on every US and EU DST change from 2007 to 2027, and inside
 * each split period, the FTMO day of a trade closed at 18:30 New York, platform
 * time against New York's, and gold's daily break. Expected values come from
 * the rules in dst.ts, the code under test reads ICU's zone data, so each case
 * holds two sources against each other; 2026 is also worked by hand. Also
 * F16, the FTMO day of the swap rollover, and wall times off the calendar.
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  NEW_YORK,
  PRAGUE,
  fromPlatformWall,
  ftmoDay,
  ftmoDayStart,
  platformOffsetMinutes,
  toPlatformWall,
} from "./clocks";
import {
  FIRST_DST_YEAR,
  LAST_DST_YEAR,
  euChanges,
  inSplitPeriod,
  inUsSummer,
  ruleOffsetMinutes,
  splitPeriods,
  usChanges,
} from "./dst";
import {
  type CivilDate,
  type WallTime,
  addCivilDays,
  formatCivilDate,
  fromWall,
  parseCivilDate,
  toWall,
} from "./zoned";

const MINUTE_MS = 60_000;
const HOUR_MS = 3_600_000;
const iso = (s: string): number => Date.parse(s);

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

function newYorkDate(instantMs: number): CivilDate {
  const { year, month, day } = toWall(instantMs, NEW_YORK);
  return { year, month, day };
}

interface Case {
  readonly date: CivilDate;
  readonly label: string;
}

/** The New York dates of each change and the day after it, and two dates inside each split period. */
function casesOf(year: number): Case[] {
  const us = usChanges(year);
  const eu = euChanges(year);
  const changes: [string, number][] = [
    ["US forward", us.forward],
    ["EU forward", eu.forward],
    ["EU back", eu.back],
    ["US back", us.back],
  ];
  const cases = changes.flatMap(([what, at]) => [
    { date: newYorkDate(at), label: `day of ${what}` },
    { date: addCivilDays(newYorkDate(at), 1), label: `day after ${what}` },
  ]);
  for (const split of splitPeriods(year)) {
    cases.push({ date: addCivilDays(newYorkDate(split.start), 3), label: `${split.season} split` });
    cases.push({
      date: addCivilDays(newYorkDate(split.end), -1),
      label: `${split.season} split's last day`,
    });
  }
  return cases.map((c) => ({ ...c, label: `${c.label}, ${formatCivilDate(c.date)}` }));
}

/** The instant New York reads `hour:minute` on `date`, by the rule's offset (none of these is near a change). */
function ruleNewYork(date: CivilDate, hour: number, minute: number): number {
  const asUtc = Date.UTC(date.year, date.month - 1, date.day, hour, minute);
  const first = asUtc - ruleOffsetMinutes(NEW_YORK, asUtc) * MINUTE_MS;
  return asUtc - ruleOffsetMinutes(NEW_YORK, first) * MINUTE_MS;
}

function wallMs(wall: WallTime): number {
  return Date.UTC(wall.year, wall.month - 1, wall.day, wall.hour, wall.minute, wall.second ?? 0);
}

describe.each(HOST_ZONES)("R3.1 on every DST change, host zone %s", (hostZone, offsetJan2026) => {
  underHostZone(hostZone, offsetJan2026);

  it.each(YEARS)("%i: FTMO's day of a trade closed at 18:30 New York", (year) => {
    for (const { date, label } of casesOf(year)) {
      const close = fromWall({ ...date, hour: 18, minute: 30 }, NEW_YORK);
      expect(close, label).toBe(ruleNewYork(date, 18, 30));
      // Prague midnight is 18:00 New York, so 18:30 is already the next FTMO day; 19:00 in a split period.
      const split = inSplitPeriod(close);
      const next = addCivilDays(date, 1);
      expect(ftmoDay(close), label).toBe(formatCivilDate(split ? date : next));
      const midnight = toWall(ftmoDayStart(formatCivilDate(next)), NEW_YORK);
      expect([midnight.day, midnight.hour, midnight.minute], label).toEqual([
        date.day,
        split ? 19 : 18,
        0,
      ]);
    }
  });

  it.each(YEARS)("%i: platform time is UTC+2, plus an hour on US summer time", (year) => {
    for (const { date, label } of casesOf(year)) {
      const close = ruleNewYork(date, 18, 30);
      expect(platformOffsetMinutes(close), label).toBe(inUsSummer(close) ? 180 : 120);
      expect(toPlatformWall(close), label).toMatchObject({
        ...addCivilDays(date, 1),
        hour: 1,
        minute: 30,
      });
    }
  });

  it.each(YEARS)(
    "%i: gold's break, 23:50 to 01:05 platform time, is 16:50 to 18:05 New York",
    (year) => {
      for (const { date, label } of casesOf(year)) {
        const start = fromPlatformWall({ ...date, hour: 23, minute: 50 });
        const end = fromPlatformWall({ ...addCivilDays(date, 1), hour: 1, minute: 5 });
        expect(start, label).toBe(ruleNewYork(date, 16, 50));
        expect(end, label).toBe(ruleNewYork(date, 18, 5));
      }
    }
  );

  it("platform time is New York's plus seven hours, every 13 hours and at every US change, 2007 to 2027", () => {
    const instants: number[] = [];
    for (let t = iso("2007-01-01T00:00:00Z"); t < iso("2028-01-01T00:00:00Z"); t += 13 * HOUR_MS) {
      instants.push(t);
    }
    for (const year of YEARS) {
      const us = usChanges(year);
      instants.push(us.forward - 1, us.forward, us.back - 1, us.back);
    }
    const wrong = instants.filter(
      (t) => wallMs(toPlatformWall(t)) !== wallMs(toWall(t, NEW_YORK)) + 7 * HOUR_MS
    );
    expect(wrong.map((t) => new Date(t).toISOString())).toEqual([]);
  });
});

// Worked by hand, not by the code. 2026: the US goes forward on 8 March and back on 1 November,
// Europe on 29 March and 25 October. 9 March and 26 October are in split periods.
// Each row: the New York date; FTMO's day of 18:30 New York; then, in UTC on that same date,
// 18:30 New York, the start of the next FTMO day (Prague midnight), and the break's start and end.
const HAND_2026 = [
  ["2026-03-02", "2026-03-03", "23:30", "23:00", ["21:50", "23:05"]],
  ["2026-03-09", "2026-03-09", "22:30", "23:00", ["20:50", "22:05"]],
  ["2026-03-30", "2026-03-31", "22:30", "22:00", ["20:50", "22:05"]],
  ["2026-10-26", "2026-10-26", "22:30", "23:00", ["20:50", "22:05"]],
  ["2026-11-02", "2026-11-03", "23:30", "23:00", ["21:50", "23:05"]],
] as const;

describe.each(HOST_ZONES)(
  "R3.1 worked by hand for 2026, host zone %s",
  (hostZone, offsetJan2026) => {
    underHostZone(hostZone, offsetJan2026);

    it.each(HAND_2026)("%s", (day, ftmo, close, nextStart, [breakStart, breakEnd]) => {
      const date = parseCivilDate(day);
      const utc = (hhmm: string): number => iso(`${day}T${hhmm}:00Z`);
      expect(fromWall({ ...date, hour: 18, minute: 30 }, NEW_YORK)).toBe(utc(close));
      expect(ftmoDay(utc(close))).toBe(ftmo);
      expect(ftmoDayStart(formatCivilDate(addCivilDays(date, 1)))).toBe(utc(nextStart));
      expect(ftmoDay(utc(nextStart) - 1)).toBe(day);
      expect(fromPlatformWall({ ...date, hour: 23, minute: 50 })).toBe(utc(breakStart));
      expect(fromPlatformWall({ ...addCivilDays(date, 1), hour: 1, minute: 5 })).toBe(
        utc(breakEnd)
      );
    });

    it("reads platform time at noon UTC either side of the US change", () => {
      expect(toPlatformWall(iso("2026-03-02T12:00:00Z"))).toMatchObject({
        day: 2,
        hour: 14,
        offsetMinutes: 120,
      });
      expect(toPlatformWall(iso("2026-03-09T12:00:00Z"))).toMatchObject({
        day: 9,
        hour: 15,
        offsetMinutes: 180,
      });
    });

    it("refuses the platform hour skipped on 8 March and repeated on 1 November unless told which end", () => {
      const skipped = { year: 2026, month: 3, day: 8, hour: 9, minute: 30 };
      expect(() => fromPlatformWall(skipped)).toThrow(
        /2026-03-08 09:30 platform time does not exist/
      );
      expect(fromPlatformWall(skipped, "earlier")).toBe(iso("2026-03-08T06:30:00Z"));
      expect(fromPlatformWall(skipped, "later")).toBe(iso("2026-03-08T07:30:00Z"));
      const repeated = { year: 2026, month: 11, day: 1, hour: 8, minute: 30 };
      expect(() => fromPlatformWall(repeated)).toThrow(/occurs twice/);
      expect(fromPlatformWall(repeated, "earlier")).toBe(iso("2026-11-01T05:30:00Z"));
      expect(fromPlatformWall(repeated, "later")).toBe(iso("2026-11-01T06:30:00Z"));
    });
  }
);

// F16: the swap rollover, 00:00 platform time, is 23:00 Prague the day before, or 22:00 in a split
// period, so it falls on the previous FTMO day. Worked by hand: platform time is UTC+2 in US winter
// and UTC+3 in US summer; Prague is UTC+1 in EU winter and UTC+2 in EU summer.
const ROLLOVER_2026 = [
  // Platform date; the rollover in UTC; its FTMO day; Prague's hour then.
  ["2026-03-03", "2026-03-02T22:00:00Z", "2026-03-02", 23],
  ["2026-03-10", "2026-03-09T21:00:00Z", "2026-03-09", 22],
  ["2026-07-01", "2026-06-30T21:00:00Z", "2026-06-30", 23],
  ["2026-10-27", "2026-10-26T21:00:00Z", "2026-10-26", 22],
] as const;

describe.each(HOST_ZONES)(
  "F16 and wall times off the calendar, host zone %s",
  (hostZone, offsetJan2026) => {
    underHostZone(hostZone, offsetJan2026);

    it.each(ROLLOVER_2026)(
      "F16: the rollover at 00:00 platform time on %s is %s, FTMO day %s, %i:00 Prague",
      (day, utc, ftmo, pragueHour) => {
        const rollover = fromPlatformWall({ ...parseCivilDate(day), hour: 0, minute: 0 });
        expect(rollover).toBe(iso(utc));
        expect(ftmoDay(rollover)).toBe(ftmo);
        expect(toWall(rollover, PRAGUE).hour).toBe(pragueHour);
      }
    );

    it.each(YEARS)("%i: F16, every case's rollover is on the previous FTMO day", (year) => {
      for (const { date, label } of casesOf(year)) {
        const rollover = fromPlatformWall({ ...date, hour: 0, minute: 0 });
        expect(ftmoDay(rollover), label).toBe(formatCivilDate(addCivilDays(date, -1)));
        expect(toWall(rollover, PRAGUE).hour, label).toBe(inSplitPeriod(rollover) ? 22 : 23);
      }
    });

    it.each([
      { year: 2026, month: 2, day: 30, hour: 23, minute: 50 },
      { year: 2026, month: 7, day: 1, hour: 24, minute: 0 },
      { year: 2026, month: 0, day: 15, hour: 23, minute: 50 },
      { year: 2026, month: 7, day: 1, hour: 23, minute: 30.5 },
      { year: 99, month: 7, day: 1, hour: 23, minute: 50 },
    ])("refuses the platform wall time %o in every mode, never rolling it over", (wall) => {
      for (const mode of ["reject", "earlier", "later"] as const) {
        expect(() => fromPlatformWall(wall, mode)).toThrow(/not a platform wall time/);
      }
    });
  }
);
