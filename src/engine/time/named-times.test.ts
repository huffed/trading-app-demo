/**
 * 07 R3.2's proof: each named time's instant, in UTC and in New York time, on
 * every DST change from 2007 to 2027 in each zone involved and in each split
 * period. Expected values come from the rules in dst.ts; the registry's
 * instants come from ICU's zone data. 2026, the Tokyo close's move in 2024 and
 * the CME settlements read on 16 December 2026 are also worked by hand.
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { NEW_YORK } from "./clocks";
import {
  FIRST_DST_YEAR,
  LAST_DST_YEAR,
  type RuleZone,
  allDstChanges,
  ruleOffsetMinutes,
  splitPeriods,
} from "./dst";
import {
  type NamedTime,
  NAMED_TIMES,
  checkNamedTimes,
  findRange,
  instantOf,
  namedTime,
  namedTimeInstant,
  rangeOn,
} from "./named-times";
import { type CivilDate, addCivilDays, formatCivilDate, toWall } from "./zoned";

const MINUTE_MS = 60_000;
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
const RULE_ZONES: readonly RuleZone[] = [
  "America/New_York",
  "Europe/London",
  "Europe/Berlin",
  "Europe/Prague",
  "Asia/Tokyo",
];

function ruleZone(zone: string): RuleZone {
  const found = RULE_ZONES.find((z) => z === zone);
  if (found === undefined) throw new Error(`no rule for ${zone}`);
  return found;
}

function localCivil(instantMs: number, zone: string): CivilDate {
  const { year, month, day } = toWall(instantMs, zone);
  return { year, month, day };
}

/** In the time's zone: the day before, of and after each US and EU change, and a day in each split period. */
function datesFor(zone: string): CivilDate[] {
  const dates: CivilDate[] = [];
  for (const change of allDstChanges()) {
    for (const at of [change.forward, change.back]) {
      const local = localCivil(at, zone);
      dates.push(addCivilDays(local, -1), local, addCivilDays(local, 1));
    }
  }
  for (const year of YEARS) {
    for (const split of splitPeriods(year)) {
      dates.push(addCivilDays(localCivil(split.start, zone), 3));
    }
  }
  return dates;
}

/** The instant `zone` reads `at` (HH:MM) on `date`, by the rules' offsets; no named time is near a change. */
function ruleInstant(zone: RuleZone, date: CivilDate, at: string): number {
  const asUtc = Date.UTC(
    date.year,
    date.month - 1,
    date.day,
    Number(at.slice(0, 2)),
    Number(at.slice(3))
  );
  const first = asUtc - ruleOffsetMinutes(zone, asUtc) * MINUTE_MS;
  return asUtc - ruleOffsetMinutes(zone, first) * MINUTE_MS;
}

function newYorkText(wall: {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
}): string {
  const pad = (n: number): string => String(n).padStart(2, "0");
  return `${formatCivilDate(wall)} ${pad(wall.hour)}:${pad(wall.minute)}`;
}

function mismatches(time: NamedTime): string[] {
  const zone = ruleZone(time.zone);
  const wrong: string[] = [];
  let checked = 0;
  for (const date of datesFor(time.zone)) {
    const day = formatCivilDate(date);
    // A date in no range (the Tokyo close's gap, the Osaka close before 2024) is refused, below.
    const range = findRange(time, day);
    if (range === undefined) continue;
    checked += 1;
    const actual = instantOf(time, day);
    const expected = ruleInstant(zone, date, range.at);
    const ruleNewYork = newYorkText(
      toWall(expected + ruleOffsetMinutes(NEW_YORK, expected) * MINUTE_MS, "UTC")
    );
    const icuNewYork = newYorkText(toWall(actual, NEW_YORK));
    if (actual !== expected || icuNewYork !== ruleNewYork) {
      wrong.push(`${time.id} on ${day}: ${icuNewYork} New York, the rules give ${ruleNewYork}`);
    }
  }
  if (checked < 20) wrong.push(`${time.id}: only ${String(checked)} dates checked`);
  return wrong;
}

describe.each(HOST_ZONES)("R3.2 on every DST change, host zone %s", (hostZone, offsetJan2026) => {
  underHostZone(hostZone, offsetJan2026);

  it.each(NAMED_TIMES.map((t) => t.id))(
    "%s: its instant in UTC and New York agrees with the rules, 2007 to 2027",
    (id) => {
      const time = NAMED_TIMES.find((t) => t.id === id);
      expect(time && mismatches(time)).toEqual([]);
    }
  );

  it.each(YEARS)("%i: the LBMA PM auction is 11:00 New York in both split periods", (year) => {
    const [spring, autumn] = splitPeriods(year);
    const hourIn = (instantMs: number, days: number): number => {
      const day = formatCivilDate(addCivilDays(localCivil(instantMs, "Europe/London"), days));
      return toWall(namedTimeInstant("lbma-gold-pm", day), NEW_YORK).hour;
    };
    // A week before the US goes forward, inside each split, and the day after each split ends.
    expect([hourIn(spring.start, -7), hourIn(spring.start, 1), hourIn(spring.end, 1)]).toEqual([
      10, 11, 10,
    ]);
    expect([hourIn(autumn.start, -1), hourIn(autumn.start, 1), hourIn(autumn.end, 1)]).toEqual([
      10, 11, 10,
    ]);
  });
});

// Worked by hand from the calendar, not by the code. 2026: US forward 8 March, back 1 November;
// UK and EU forward 29 March, back 25 October. 2024: US back 3 November. 2027: US forward
// 14 March, back 7 November. Tokyo is UTC+9 always.
const HAND = [
  ["lbma-gold-pm", "2026-03-02", "2026-03-02T15:00:00Z", "2026-03-02 10:00"],
  ["lbma-gold-pm", "2026-03-09", "2026-03-09T15:00:00Z", "2026-03-09 11:00"],
  ["lbma-gold-pm", "2026-03-30", "2026-03-30T14:00:00Z", "2026-03-30 10:00"],
  ["lbma-gold-pm", "2026-10-23", "2026-10-23T14:00:00Z", "2026-10-23 10:00"],
  ["lbma-gold-pm", "2026-10-26", "2026-10-26T15:00:00Z", "2026-10-26 11:00"],
  ["lbma-gold-pm", "2026-11-02", "2026-11-02T15:00:00Z", "2026-11-02 10:00"],
  ["lbma-gold-am", "2026-03-09", "2026-03-09T10:30:00Z", "2026-03-09 06:30"],
  ["lbma-gold-am", "2026-03-30", "2026-03-30T09:30:00Z", "2026-03-30 05:30"],
  ["london-open", "2026-03-09", "2026-03-09T08:00:00Z", "2026-03-09 04:00"],
  ["london-equity-close", "2026-03-02", "2026-03-02T16:30:00Z", "2026-03-02 11:30"],
  ["london-equity-close", "2026-03-09", "2026-03-09T16:30:00Z", "2026-03-09 12:30"],
  ["tokyo-open", "2026-03-02", "2026-03-02T00:00:00Z", "2026-03-01 19:00"],
  ["tokyo-open", "2026-03-09", "2026-03-09T00:00:00Z", "2026-03-08 20:00"],
  ["tokyo-open", "2026-11-02", "2026-11-02T00:00:00Z", "2026-11-01 19:00"],
  ["tokyo-close", "2024-11-01", "2024-11-01T06:00:00Z", "2024-11-01 02:00"],
  ["tokyo-close", "2024-11-05", "2024-11-05T06:30:00Z", "2024-11-05 01:30"],
  ["tokyo-close", "2026-03-09", "2026-03-09T06:30:00Z", "2026-03-09 02:30"],
  ["tokyo-close", "2027-10-11", "2027-10-11T06:30:00Z", "2027-10-11 02:30"],
  ["osaka-nikkei-futures-close", "2024-11-05", "2024-11-05T06:45:00Z", "2024-11-05 01:45"],
  ["osaka-nikkei-futures-close", "2026-03-09", "2026-03-09T06:45:00Z", "2026-03-09 02:45"],
  ["comex-gold-settlement", "2026-03-06", "2026-03-06T18:30:00Z", "2026-03-06 13:30"],
  ["comex-gold-settlement", "2026-03-09", "2026-03-09T17:30:00Z", "2026-03-09 13:30"],
  ["comex-gold-settlement", "2026-10-30", "2026-10-30T17:30:00Z", "2026-10-30 13:30"],
  ["comex-gold-settlement", "2026-11-02", "2026-11-02T18:30:00Z", "2026-11-02 13:30"],
  ["comex-gold-settlement", "2026-12-16", "2026-12-16T18:30:00Z", "2026-12-16 13:30"],
  ["comex-gold-settlement", "2027-03-12", "2027-03-12T18:30:00Z", "2027-03-12 13:30"],
  ["comex-gold-settlement", "2027-03-15", "2027-03-15T17:30:00Z", "2027-03-15 13:30"],
  ["comex-silver-settlement", "2026-03-09", "2026-03-09T17:25:00Z", "2026-03-09 13:25"],
  ["comex-silver-settlement", "2027-03-15", "2027-03-15T17:25:00Z", "2027-03-15 13:25"],
  ["nymex-platinum-settlement", "2026-03-02", "2026-03-02T18:05:00Z", "2026-03-02 13:05"],
  ["nymex-platinum-settlement", "2026-12-16", "2026-12-16T18:05:00Z", "2026-12-16 13:05"],
  ["nyse-close", "2026-03-09", "2026-03-09T20:00:00Z", "2026-03-09 16:00"],
  ["nyse-close", "2026-11-02", "2026-11-02T21:00:00Z", "2026-11-02 16:00"],
  ["release-0830", "2026-03-02", "2026-03-02T13:30:00Z", "2026-03-02 08:30"],
  ["release-0830", "2026-03-09", "2026-03-09T12:30:00Z", "2026-03-09 08:30"],
  ["release-1000", "2026-10-26", "2026-10-26T14:00:00Z", "2026-10-26 10:00"],
  ["release-1400", "2026-11-02", "2026-11-02T19:00:00Z", "2026-11-02 14:00"],
  ["xetra-close", "2026-03-02", "2026-03-02T16:30:00Z", "2026-03-02 11:30"],
  ["xetra-close", "2026-03-09", "2026-03-09T16:30:00Z", "2026-03-09 12:30"],
  ["xetra-close", "2026-03-30", "2026-03-30T15:30:00Z", "2026-03-30 11:30"],
  ["xetra-close", "2026-10-26", "2026-10-26T16:30:00Z", "2026-10-26 12:30"],
] as const;

describe.each(HOST_ZONES)("R3.2 worked by hand, host zone %s", (hostZone, offsetJan2026) => {
  underHostZone(hostZone, offsetJan2026);

  it.each(HAND)("%s on %s is %s, %s New York", (id, day, utc, newYork) => {
    const instant = namedTimeInstant(id, day);
    expect(new Date(instant).toISOString()).toBe(new Date(iso(utc)).toISOString());
    expect(newYorkText(toWall(instant, NEW_YORK))).toBe(newYork);
  });

  it("covers every named time", () => {
    expect(new Set(HAND.map(([id]) => id))).toEqual(new Set(NAMED_TIMES.map((t) => t.id)));
  });
});

const sample = (at: string, verified = false, windowFrom?: string): NamedTime => ({
  id: "sample",
  zone: NEW_YORK,
  ranges: [
    {
      from: "2007-01-01",
      at,
      ...(windowFrom === undefined ? {} : { windowFrom }),
      source: { kind: "memory", reference: "a test" },
      verified,
    },
  ],
});

describe("refusals", () => {
  it("refuses a date outside every range and a date the calendar lacks", () => {
    expect(() => namedTimeInstant("lbma-gold-pm", "2006-12-31")).toThrow(
      /no range of lbma-gold-pm/
    );
    expect(() => namedTimeInstant("nyse-close", "2026-02-30")).toThrow(/not a calendar date/);
  });

  it("refuses a wall time the zone skips or repeats that day", () => {
    expect(() => instantOf(sample("02:30"), "2026-03-08")).toThrow(/does not exist/);
    expect(() => instantOf(sample("01:30"), "2026-11-01")).toThrow(/occurs twice/);
    expect(instantOf(sample("02:30"), "2026-03-09")).toBe(iso("2026-03-09T06:30:00Z"));
  });

  it("refuses the days between the Tokyo close's two times, and its random close from 12 October 2027", () => {
    expect(rangeOn(namedTime("tokyo-close"), "2024-11-01").at).toBe("15:00");
    expect(rangeOn(namedTime("tokyo-close"), "2024-11-05").at).toBe("15:30");
    for (const day of ["2024-11-02", "2024-11-03", "2024-11-04", "2027-10-12"]) {
      expect(() => namedTimeInstant("tokyo-close", day)).toThrow(/no range of tokyo-close/);
    }
    expect(() => namedTimeInstant("osaka-nikkei-futures-close", "2024-11-04")).toThrow(
      /no range of osaka-nikkei-futures-close/
    );
  });
});

describe("the registry's shape", () => {
  it("verifies only the audit's reads of 16 December 2026, each from its exchange", () => {
    const verified = NAMED_TIMES.flatMap((t) =>
      t.ranges
        .filter((r) => r.verified)
        .map((r) => `${t.id} ${r.from} ${r.source.kind} ${r.source.readOn ?? "unread"}`)
    );
    expect(verified).toEqual([
      "tokyo-close 2007-01-01 exchange 2026-12-16",
      "tokyo-close 2024-11-05 exchange 2026-12-16",
      "osaka-nikkei-futures-close 2024-11-05 exchange 2026-12-16",
      "comex-gold-settlement 2026-12-16 exchange 2026-12-16",
      "comex-silver-settlement 2026-12-16 exchange 2026-12-16",
      "nymex-platinum-settlement 2026-12-16 exchange 2026-12-16",
    ]);
    const ranges = NAMED_TIMES.flatMap((t) => t.ranges);
    expect(ranges.filter((r) => !r.verified && r.source.readOn !== undefined)).toEqual([]);
    expect(ranges.filter((r) => r.source.reference.length < 20)).toEqual([]);
  });

  it("holds each CME settlement's window from 16 December 2026; the years before are unverified", () => {
    const settlements = [
      "comex-gold-settlement",
      "comex-silver-settlement",
      "nymex-platinum-settlement",
    ] as const;
    const seen = settlements.map((id) => {
      const before = rangeOn(namedTime(id), "2026-12-15");
      const after = rangeOn(namedTime(id), "2026-12-16");
      return [before.verified, before.windowFrom, after.verified, after.windowFrom, after.at];
    });
    expect(seen).toEqual([
      [false, undefined, true, "13:29", "13:30"],
      [false, undefined, true, "13:24", "13:25"],
      [false, undefined, true, "13:03", "13:05"],
    ]);
  });

  it("refuses a malformed registry", () => {
    expect(() => {
      checkNamedTimes([sample("08:00", true)]);
    }).toThrow(/exchange read/);
    expect(() => {
      checkNamedTimes([sample("8:00")]);
    }).toThrow(/HH:MM/);
    expect(() => {
      checkNamedTimes([sample("13:30", false, "1:29")]);
    }).toThrow(/HH:MM/);
    expect(() => {
      checkNamedTimes([sample("13:30", false, "13:30")]);
    }).toThrow(/window does not start before it ends/);
    expect(() => {
      checkNamedTimes([sample("13:30", false, "13:29")]);
    }).not.toThrow();
    expect(() => {
      checkNamedTimes([{ ...sample("08:00"), zone: "Mars/Olympus" }]);
    }).toThrow();
    expect(() => {
      checkNamedTimes([sample("08:00"), sample("09:00")]);
    }).toThrow(/id repeats/);
    const open = sample("08:00").ranges;
    expect(() => {
      checkNamedTimes([{ ...sample("08:00"), ranges: [...open, ...open] }]);
    }).toThrow(/overlap/);
  });
});
