/**
 * The three clocks of 07 R3.1, each named, none the host's:
 * - New York, with US DST: the bar grid, the venue's breaks, wall-clock exits.
 * - FTMO's platform time: UTC+2, plus one hour on the US DST calendar; the
 *   time of FTMO's session table and notices.
 * - Prague, with EU DST: FTMO's day (the daily loss, trading days, the
 *   personal daily stop, the reporting day).
 */
import {
  type Disambiguation,
  type WallTime,
  type ZonedWall,
  formatCivilDate,
  fromWall,
  instantsOfWall,
  localDate,
  offsetMinutes,
  parseCivilDate,
  toWall,
} from "./zoned";

export const NEW_YORK = "America/New_York";
export const PRAGUE = "Europe/Prague";

const MINUTE_MS = 60_000;
const NEW_YORK_STANDARD_OFFSET = -300;
const PLATFORM_STANDARD_OFFSET = 120;
/** Platform time is always New York's wall time plus this: seven hours. */
const PLATFORM_AHEAD_OF_NEW_YORK = PLATFORM_STANDARD_OFFSET - NEW_YORK_STANDARD_OFFSET;

/**
 * Platform time's offset from UTC at `instantMs`, in minutes: UTC+2 plus the
 * hour New York gains on summer time, taken from New York's own offset so the
 * two clocks cannot drift apart.
 */
export function platformOffsetMinutes(instantMs: number): number {
  const summerShift = offsetMinutes(instantMs, NEW_YORK) - NEW_YORK_STANDARD_OFFSET;
  if (summerShift !== 0 && summerShift !== 60) {
    throw new Error(`clocks: New York's offset at ${String(instantMs)} is not EST or EDT`);
  }
  return PLATFORM_STANDARD_OFFSET + summerShift;
}

/** Platform wall time at `instantMs`, with its weekday and offset. */
export function toPlatformWall(instantMs: number): ZonedWall {
  const offset = platformOffsetMinutes(instantMs);
  return { ...toWall(instantMs + offset * MINUTE_MS, "UTC"), offsetMinutes: offset };
}

function shiftWall(wall: WallTime, minutes: number): ZonedWall {
  const asUtc = Date.UTC(
    wall.year,
    wall.month - 1,
    wall.day,
    wall.hour,
    wall.minute,
    wall.second ?? 0
  );
  return toWall(asUtc + minutes * MINUTE_MS, "UTC");
}

function describePlatform(wall: WallTime): string {
  const pad = (n: number): string => String(n).padStart(2, "0");
  return `${formatCivilDate(wall)} ${pad(wall.hour)}:${pad(wall.minute)} platform time`;
}

/**
 * The instant platform time reads `wall`. Platform time moves with New York,
 * so it skips 09:00-09:59 on the second Sunday of March and repeats
 * 08:00-08:59 on the first Sunday of November (New York's 02:00 and 01:00
 * hours plus seven); both fall inside gold's weekend. Such a wall time is
 * refused unless `disambiguation` picks an end, exactly as `fromWall` does.
 */
export function fromPlatformWall(
  wall: WallTime,
  disambiguation: Disambiguation = "reject"
): number {
  const newYorkWall = shiftWall(wall, -PLATFORM_AHEAD_OF_NEW_YORK);
  const count = instantsOfWall(newYorkWall, NEW_YORK).length;
  if (count !== 1 && disambiguation === "reject") {
    const kind = count === 0 ? "does not exist" : "occurs twice";
    throw new Error(`clocks: ${describePlatform(wall)} ${kind} (New York's clock change)`);
  }
  return fromWall(newYorkWall, NEW_YORK, disambiguation);
}

/** FTMO's day at `instantMs`: Prague's calendar date, YYYY-MM-DD. */
export function ftmoDay(instantMs: number): string {
  return localDate(instantMs, PRAGUE);
}

/**
 * The instant FTMO's day `day` (YYYY-MM-DD) starts: midnight in Prague.
 * Prague changes its clock at 02:00 and 03:00, so midnight exists once a day.
 */
export function ftmoDayStart(day: string): number {
  return fromWall({ ...parseCivilDate(day), hour: 0, minute: 0 }, PRAGUE);
}
