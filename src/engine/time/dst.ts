/**
 * The US and EU daylight-saving changes, computed from the rules rather than
 * read from the zone data, so the tests can hold the two sources against each
 * other (07 R3.1, R3.2). Years outside 2007 to 2027 are refused: the US rule
 * began in 2007, and either rule may change after the years the tests check.
 */

export const FIRST_DST_YEAR = 2007;
export const LAST_DST_YEAR = 2027;

export type DstRegion = "US" | "EU";

/** One region's two changes in one year. */
export interface DstYear {
  readonly region: DstRegion;
  readonly year: number;
  /** The instant clocks go forward. */
  readonly forward: number;
  /** The instant clocks go back. */
  readonly back: number;
}

/**
 * A stretch, [start, end), when the US and Europe disagree: in spring the US
 * has gone forward and Europe has not; in autumn Europe has gone back and the
 * US has not.
 */
export interface SplitPeriod {
  readonly year: number;
  /** "spring": the US has gone forward; "autumn": Europe has gone back. */
  readonly season: "spring" | "autumn";
  readonly start: number;
  readonly end: number;
}

const HOUR_MS = 3_600_000;

function checkYear(year: number): void {
  if (!Number.isInteger(year) || year < FIRST_DST_YEAR || year > LAST_DST_YEAR) {
    throw new Error(
      `dst: ${String(year)} is outside ${String(FIRST_DST_YEAR)}-${String(LAST_DST_YEAR)}`
    );
  }
}

/** The day of the month of the `nth` Sunday of `month` (1 to 12). */
function nthSunday(year: number, month: number, nth: number): number {
  const firstWeekday = new Date(Date.UTC(year, month - 1, 1)).getUTCDay();
  return 1 + ((7 - firstWeekday) % 7) + (nth - 1) * 7;
}

/** The day of the month of the last Sunday of `month` (1 to 12). */
function lastSunday(year: number, month: number): number {
  const last = new Date(Date.UTC(year, month, 0));
  return last.getUTCDate() - last.getUTCDay();
}

/**
 * New York's changes under the US rule since 2007: the second Sunday of March
 * and the first Sunday of November, each at 02:00 local time, which is 07:00
 * UTC from EST (UTC-5) and 06:00 UTC from EDT (UTC-4).
 */
export function usChanges(year: number): DstYear {
  checkYear(year);
  return {
    region: "US",
    year,
    forward: Date.UTC(year, 2, nthSunday(year, 3, 2), 2) + 5 * HOUR_MS,
    back: Date.UTC(year, 10, nthSunday(year, 11, 1), 2) + 4 * HOUR_MS,
  };
}

/**
 * The EU's changes, which the UK's match: the last Sunday of March and of
 * October at 01:00 UTC, in every zone at once.
 */
export function euChanges(year: number): DstYear {
  checkYear(year);
  return {
    region: "EU",
    year,
    forward: Date.UTC(year, 2, lastSunday(year, 3), 1),
    back: Date.UTC(year, 9, lastSunday(year, 10), 1),
  };
}

/**
 * Every US and EU change from 2007 to 2027: each year's US pair, then its EU
 * pair. Not in time order: the EU goes back before the US does.
 */
export function allDstChanges(): DstYear[] {
  const years: DstYear[] = [];
  for (let year = FIRST_DST_YEAR; year <= LAST_DST_YEAR; year += 1) {
    years.push(usChanges(year), euChanges(year));
  }
  return years;
}

/**
 * The year's two split periods. The US goes forward two or three weeks before
 * Europe and back one week after it; in both stretches New York is an hour
 * nearer Europe than usual, so Prague midnight is 19:00 New York, not 18:00.
 */
export function splitPeriods(year: number): readonly [SplitPeriod, SplitPeriod] {
  const us = usChanges(year);
  const eu = euChanges(year);
  return [
    { year, season: "spring", start: us.forward, end: eu.forward },
    { year, season: "autumn", start: eu.back, end: us.back },
  ];
}

function yearOf(instantMs: number): number {
  return new Date(instantMs).getUTCFullYear();
}

function within(instantMs: number, start: number, end: number): boolean {
  return instantMs >= start && instantMs < end;
}

/** Whether New York is on summer time (EDT) at `instantMs`, by the rule. */
export function inUsSummer(instantMs: number): boolean {
  const us = usChanges(yearOf(instantMs));
  return within(instantMs, us.forward, us.back);
}

/** Whether the EU and the UK are on summer time at `instantMs`, by the rule. */
export function inEuSummer(instantMs: number): boolean {
  const eu = euChanges(yearOf(instantMs));
  return within(instantMs, eu.forward, eu.back);
}

/** Whether `instantMs` falls in one of its year's split periods. */
export function inSplitPeriod(instantMs: number): boolean {
  return splitPeriods(yearOf(instantMs)).some((p) => within(instantMs, p.start, p.end));
}

/** The zones whose offsets the rules give: New York, the European zones the bench names, Tokyo. */
export type RuleZone =
  | "America/New_York"
  | "Europe/London"
  | "Europe/Berlin"
  | "Europe/Prague"
  | "Asia/Tokyo";

/**
 * The zone's offset from UTC at `instantMs`, in minutes, from the rules above
 * and not from the zone data; the tests hold it against ICU's.
 */
export function ruleOffsetMinutes(zone: RuleZone, instantMs: number): number {
  switch (zone) {
    case "America/New_York":
      return inUsSummer(instantMs) ? -240 : -300;
    case "Europe/London":
      return inEuSummer(instantMs) ? 60 : 0;
    case "Europe/Berlin":
    case "Europe/Prague":
      return inEuSummer(instantMs) ? 120 : 60;
    case "Asia/Tokyo":
      return 540;
  }
}
