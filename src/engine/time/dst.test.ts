import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  FIRST_DST_YEAR,
  LAST_DST_YEAR,
  type RuleZone,
  allDstChanges,
  euChanges,
  inSplitPeriod,
  ruleOffsetMinutes,
  splitPeriods,
  usChanges,
} from "./dst";
import { offsetMinutes } from "./zoned";

const MINUTE_MS = 60_000;
const HOUR_MS = 3_600_000;
const DAY_MS = 86_400_000;
const iso = (s: string): number => Date.parse(s);

// Host zones and what getTimezoneOffset gives under each on 1 January 2026 (07 R3.1, MODERNISATION E9).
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

/** The first minute in (from, from + 1 day] at which ICU's offset for `zone` differs from `before`. */
function firstChangedMinute(zone: string, from: number, before: number): number {
  let lo = 0;
  let hi = 24 * 60;
  while (hi - lo > 1) {
    const mid = Math.floor((lo + hi) / 2);
    if (offsetMinutes(from + mid * MINUTE_MS, zone) === before) lo = mid;
    else hi = mid;
  }
  return from + hi * MINUTE_MS;
}

/** Every instant ICU's offset for `zone` changes from 2007 to 2027, found by scanning each day. */
function icuChanges(zone: string): number[] {
  const found: number[] = [];
  const end = Date.UTC(LAST_DST_YEAR + 1, 0, 1);
  let before = offsetMinutes(Date.UTC(FIRST_DST_YEAR, 0, 1), zone);
  for (let day = Date.UTC(FIRST_DST_YEAR, 0, 1); day < end; day += DAY_MS) {
    const next = offsetMinutes(day + DAY_MS, zone);
    if (next !== before) found.push(firstChangedMinute(zone, day, before));
    before = next;
  }
  return found;
}

const US = allDstChanges().filter((c) => c.region === "US");
const EU = allDstChanges().filter((c) => c.region === "EU");
const ZONES: readonly RuleZone[] = [
  "America/New_York",
  "Europe/London",
  "Europe/Berlin",
  "Europe/Prague",
  "Asia/Tokyo",
];

describe.each(HOST_ZONES)("the rules against ICU, host zone %s", (hostZone, offsetJan2026) => {
  underHostZone(hostZone, offsetJan2026);

  it("New York changes exactly when the US rule says, 2007 to 2027", () => {
    expect(icuChanges("America/New_York")).toEqual(US.flatMap((c) => [c.forward, c.back]));
  });

  it.each(["Europe/London", "Europe/Berlin", "Europe/Prague"])(
    "%s changes exactly when the EU rule says, 2007 to 2027",
    (zone) => {
      expect(icuChanges(zone)).toEqual(EU.flatMap((c) => [c.forward, c.back]));
    }
  );

  it("Tokyo never changes", () => {
    expect(icuChanges("Asia/Tokyo")).toEqual([]);
  });

  it.each(ZONES)("the rule's offset for %s is ICU's either side of every change", (zone) => {
    for (const change of allDstChanges()) {
      for (const t of [change.forward - 1, change.forward, change.back - 1, change.back]) {
        expect(ruleOffsetMinutes(zone, t), `${zone} at ${new Date(t).toISOString()}`).toBe(
          offsetMinutes(t, zone)
        );
      }
    }
  });
});

// Worked by hand from the calendar (1 January 2007 a Monday, 2026 a Thursday, 2027 a Friday),
// not from the code: US 02:00 local is 07:00 UTC in March and 06:00 UTC in November.
const HAND: readonly (readonly [string, number, string, string])[] = [
  ["US", 2007, "2007-03-11T07:00:00Z", "2007-11-04T06:00:00Z"],
  ["EU", 2007, "2007-03-25T01:00:00Z", "2007-10-28T01:00:00Z"],
  ["US", 2026, "2026-03-08T07:00:00Z", "2026-11-01T06:00:00Z"],
  ["EU", 2026, "2026-03-29T01:00:00Z", "2026-10-25T01:00:00Z"],
  ["US", 2027, "2027-03-14T07:00:00Z", "2027-11-07T06:00:00Z"],
  ["EU", 2027, "2027-03-28T01:00:00Z", "2027-10-31T01:00:00Z"],
];

describe.each(HOST_ZONES)("the changes and split periods, host zone %s", (hostZone, offset) => {
  underHostZone(hostZone, offset);

  it.each(HAND)("%s %i: forward %s, back %s (by hand)", (region, year, forward, back) => {
    const changes = region === "US" ? usChanges(year) : euChanges(year);
    expect(changes).toEqual({ region, year, forward: iso(forward), back: iso(back) });
  });

  it("2026's split periods, by hand", () => {
    const [spring, autumn] = splitPeriods(2026);
    expect([spring.start, spring.end]).toEqual([
      iso("2026-03-08T07:00:00Z"),
      iso("2026-03-29T01:00:00Z"),
    ]);
    expect([autumn.start, autumn.end]).toEqual([
      iso("2026-10-25T01:00:00Z"),
      iso("2026-11-01T06:00:00Z"),
    ]);
    expect(inSplitPeriod(spring.start - 1)).toBe(false);
    expect(inSplitPeriod(spring.start)).toBe(true);
    expect(inSplitPeriod(spring.end - 1)).toBe(true);
    expect(inSplitPeriod(spring.end)).toBe(false);
  });

  it("every year: spring's split lasts two or three weeks, autumn's one, less the hours between the changes", () => {
    for (let year = FIRST_DST_YEAR; year <= LAST_DST_YEAR; year += 1) {
      const [spring, autumn] = splitPeriods(year);
      expect([14 * DAY_MS - 6 * HOUR_MS, 21 * DAY_MS - 6 * HOUR_MS]).toContain(
        spring.end - spring.start
      );
      expect(autumn.end - autumn.start).toBe(7 * DAY_MS + 5 * HOUR_MS);
    }
  });

  it("refuses years outside 2007 to 2027, where a rule may differ", () => {
    expect(() => usChanges(2006)).toThrow(/outside 2007-2027/);
    expect(() => euChanges(2028)).toThrow(/outside 2007-2027/);
    expect(() => ruleOffsetMinutes("America/New_York", iso("2028-07-01T00:00:00Z"))).toThrow(
      /outside/
    );
  });
});
