import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { addCivilDays, fromWall, instantsOfWall, localDate, offsetMinutes, toWall } from "./zoned";

const NY = "America/New_York";
const LONDON = "Europe/London";
const PRAGUE = "Europe/Prague";
const TOKYO = "Asia/Tokyo";
const LORD_HOWE = "Australia/Lord_Howe";

// The host zones the tests run under: the results must not depend on them (07 R3.1, MODERNISATION E9).
const HOST_ZONES = ["UTC", "Asia/Kathmandu", "America/Los_Angeles"] as const;

const iso = (s: string): number => Date.parse(s);

function underHostZone(zone: string): void {
  const saved = process.env.TZ;
  beforeAll(() => {
    process.env.TZ = zone;
  });
  afterAll(() => {
    if (saved === undefined) delete process.env.TZ;
    else process.env.TZ = saved;
  });
}

// What `getTimezoneOffset` gives on 1 January 2026 under each host zone, to show the switch took effect.
const HOST_OFFSET_JAN_2026: Record<(typeof HOST_ZONES)[number], number> = {
  UTC: 0,
  "Asia/Kathmandu": -345,
  "America/Los_Angeles": 480,
};

describe.each(HOST_ZONES)("toWall and offsets, host zone %s", (hostZone) => {
  underHostZone(hostZone);

  it("runs under the host zone it names", () => {
    expect(new Date(iso("2026-01-01T12:00:00Z")).getTimezoneOffset()).toBe(
      HOST_OFFSET_JAN_2026[hostZone]
    );
  });

  it("reads the wall time, weekday and offset in the named zone", () => {
    expect(toWall(iso("2026-07-01T12:00:00Z"), NY)).toEqual({
      year: 2026,
      month: 7,
      day: 1,
      hour: 8,
      minute: 0,
      second: 0,
      weekday: 3,
      offsetMinutes: -240,
    });
    expect(toWall(iso("2026-12-31T23:30:00Z"), TOKYO)).toMatchObject({
      year: 2027,
      month: 1,
      day: 1,
      hour: 8,
    });
  });

  it.each([
    [NY, "2026-03-08T06:59:59Z", -300, "2026-03-08T07:00:00Z", -240],
    [NY, "2026-11-01T05:59:59Z", -240, "2026-11-01T06:00:00Z", -300],
    [LONDON, "2026-03-29T00:59:59Z", 0, "2026-03-29T01:00:00Z", 60],
    [LONDON, "2026-10-25T00:59:59Z", 60, "2026-10-25T01:00:00Z", 0],
    [PRAGUE, "2026-03-29T00:59:59Z", 60, "2026-03-29T01:00:00Z", 120],
    [PRAGUE, "2026-10-25T00:59:59Z", 120, "2026-10-25T01:00:00Z", 60],
    [TOKYO, "2026-03-08T06:59:59Z", 540, "2026-03-08T07:00:00Z", 540],
    [LORD_HOWE, "2026-04-04T14:59:59Z", 660, "2026-04-04T15:00:00Z", 630],
  ])("%s changes offset at the right instant (%s)", (zone, before, offBefore, after, offAfter) => {
    expect(offsetMinutes(iso(before), zone)).toBe(offBefore);
    expect(offsetMinutes(iso(after), zone)).toBe(offAfter);
  });
});

describe.each(HOST_ZONES)("fromWall, host zone %s", (hostZone) => {
  underHostZone(hostZone);

  it("names one instant for an ordinary wall time", () => {
    expect(fromWall({ year: 2026, month: 1, day: 15, hour: 17, minute: 0 }, NY)).toBe(
      iso("2026-01-15T22:00:00Z")
    );
    expect(fromWall({ year: 2026, month: 7, day: 15, hour: 17, minute: 0 }, NY)).toBe(
      iso("2026-07-15T21:00:00Z")
    );
    expect(fromWall({ year: 2026, month: 7, day: 15, hour: 10, minute: 30 }, LONDON)).toBe(
      iso("2026-07-15T09:30:00Z")
    );
  });

  it("refuses a skipped wall time unless told which end", () => {
    const skipped = { year: 2026, month: 3, day: 8, hour: 2, minute: 30 };
    expect(instantsOfWall(skipped, NY)).toEqual([]);
    expect(() => fromWall(skipped, NY)).toThrow(/does not exist/);
    expect(fromWall(skipped, NY, "earlier")).toBe(iso("2026-03-08T06:30:00Z"));
    expect(fromWall(skipped, NY, "later")).toBe(iso("2026-03-08T07:30:00Z"));
  });

  it("refuses a repeated wall time unless told which end", () => {
    const repeated = { year: 2026, month: 11, day: 1, hour: 1, minute: 30 };
    expect(instantsOfWall(repeated, NY)).toEqual([
      iso("2026-11-01T05:30:00Z"),
      iso("2026-11-01T06:30:00Z"),
    ]);
    expect(() => fromWall(repeated, NY)).toThrow(/occurs twice/);
    expect(fromWall(repeated, NY, "earlier")).toBe(iso("2026-11-01T05:30:00Z"));
    expect(fromWall(repeated, NY, "later")).toBe(iso("2026-11-01T06:30:00Z"));
  });
});

describe.each(HOST_ZONES)("round trips 2007 to 2027, host zone %s", (hostZone) => {
  underHostZone(hostZone);

  it.each([NY, LONDON, PRAGUE, TOKYO])(
    "every 13 hours in %s, the wall time names the instant back",
    (zone) => {
      const step = 13 * 3_600_000;
      for (let t = iso("2007-01-01T00:00:00Z"); t < iso("2028-01-01T00:00:00Z"); t += step) {
        const instants = instantsOfWall(toWall(t, zone), zone);
        expect(instants).toContain(t);
      }
    }
  );
});

describe("dates", () => {
  it("gives the local calendar date", () => {
    expect(localDate(iso("2026-07-01T22:30:00Z"), PRAGUE)).toBe("2026-07-02");
    expect(localDate(iso("2026-07-01T22:30:00Z"), NY)).toBe("2026-07-01");
  });

  it("adds civil days across month, year and leap-day ends", () => {
    expect(addCivilDays({ year: 2024, month: 2, day: 28 }, 1)).toEqual({
      year: 2024,
      month: 2,
      day: 29,
    });
    expect(addCivilDays({ year: 2026, month: 12, day: 31 }, 1)).toEqual({
      year: 2027,
      month: 1,
      day: 1,
    });
    expect(addCivilDays({ year: 2026, month: 3, day: 1 }, -1)).toEqual({
      year: 2026,
      month: 2,
      day: 28,
    });
  });

  it("refuses a value that is not an instant", () => {
    expect(() => toWall(Number.NaN, NY)).toThrow(/not an instant/);
  });
});
