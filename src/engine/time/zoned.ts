/**
 * Wall-clock time in a named IANA zone, and the instant it names.
 *
 * Every clock the engine uses is explicit (07 R3.1): nothing here reads the
 * host's zone. Instants are milliseconds since the epoch; a zone is an IANA
 * name such as "America/New_York". The zone rules come from the runtime's ICU
 * data through `Intl.DateTimeFormat`.
 */

export interface WallTime {
  readonly year: number;
  /** 1 to 12. */
  readonly month: number;
  /** 1 to 31. */
  readonly day: number;
  /** 0 to 23. */
  readonly hour: number;
  readonly minute: number;
  readonly second?: number;
}

export interface ZonedWall extends Required<WallTime> {
  /** 0 is Sunday, 6 is Saturday, as `Date.prototype.getUTCDay`. */
  readonly weekday: number;
  /** The zone's offset from UTC at that instant, in minutes (New York in winter: -300). */
  readonly offsetMinutes: number;
}

/**
 * What `fromWall` does with a wall time that names no instant (the hour skipped
 * when clocks go forward) or two instants (the hour repeated when they go back).
 * "reject" throws; "earlier" and "later" pick that end.
 */
export type Disambiguation = "reject" | "earlier" | "later";

const MINUTE_MS = 60_000;
const DAY_MS = 86_400_000;
const formatters = new Map<string, Intl.DateTimeFormat>();

function formatterFor(zone: string): Intl.DateTimeFormat {
  let formatter = formatters.get(zone);
  if (formatter === undefined) {
    formatter = new Intl.DateTimeFormat("en-US", {
      timeZone: zone,
      hourCycle: "h23",
      year: "numeric",
      month: "numeric",
      day: "numeric",
      hour: "numeric",
      minute: "numeric",
      second: "numeric",
    });
    formatters.set(zone, formatter);
  }
  return formatter;
}

function part(
  parts: readonly Intl.DateTimeFormatPart[],
  type: Intl.DateTimeFormatPartTypes
): number {
  const found = parts.find((p) => p.type === type);
  if (found === undefined) throw new Error(`zoned: Intl gave no ${type} part`);
  return Number(found.value);
}

function utcOfWall(wall: WallTime): number {
  return Date.UTC(wall.year, wall.month - 1, wall.day, wall.hour, wall.minute, wall.second ?? 0);
}

/** The wall time in `zone` at `instantMs`, with the weekday and the zone's offset then. */
export function toWall(instantMs: number, zone: string): ZonedWall {
  if (!Number.isFinite(instantMs)) throw new Error(`zoned: not an instant: ${String(instantMs)}`);
  const wholeSecond = Math.floor(instantMs / 1000) * 1000;
  const parts = formatterFor(zone).formatToParts(new Date(wholeSecond));
  const wall = {
    year: part(parts, "year"),
    month: part(parts, "month"),
    day: part(parts, "day"),
    hour: part(parts, "hour"),
    minute: part(parts, "minute"),
    second: part(parts, "second"),
  };
  const asUtc = utcOfWall(wall);
  return {
    ...wall,
    weekday: new Date(asUtc).getUTCDay(),
    offsetMinutes: Math.round((asUtc - wholeSecond) / MINUTE_MS),
  };
}

/** The zone's offset from UTC at `instantMs`, in minutes. */
export function offsetMinutes(instantMs: number, zone: string): number {
  return toWall(instantMs, zone).offsetMinutes;
}

function sameWall(a: ZonedWall, b: WallTime): boolean {
  return (
    a.year === b.year &&
    a.month === b.month &&
    a.day === b.day &&
    a.hour === b.hour &&
    a.minute === b.minute &&
    a.second === (b.second ?? 0)
  );
}

/**
 * Every instant at which the wall clock in `zone` reads `wall`, earliest first:
 * none in a skipped hour, two in a repeated one, one otherwise. Zone offsets
 * change at most once within a day either side of any date the engine uses.
 */
export function instantsOfWall(wall: WallTime, zone: string): number[] {
  const asUtc = utcOfWall(wall);
  const offsets = new Set([
    offsetMinutes(asUtc - DAY_MS, zone),
    offsetMinutes(asUtc + DAY_MS, zone),
  ]);
  const found = new Set<number>();
  for (const offset of offsets) {
    const candidate = asUtc - offset * MINUTE_MS;
    if (sameWall(toWall(candidate, zone), wall)) found.add(candidate);
  }
  return [...found].sort((a, b) => a - b);
}

function describe(wall: WallTime, zone: string): string {
  const pad = (n: number): string => String(n).padStart(2, "0");
  return `${String(wall.year)}-${pad(wall.month)}-${pad(wall.day)} ${pad(wall.hour)}:${pad(wall.minute)} ${zone}`;
}

/**
 * The instant at which the wall clock in `zone` reads `wall`. A wall time in a
 * skipped or repeated hour is refused unless `disambiguation` picks an end; for
 * a skipped hour "earlier" reads it with the offset after the change and
 * "later" with the offset before it, as Temporal does.
 */
export function fromWall(
  wall: WallTime,
  zone: string,
  disambiguation: Disambiguation = "reject"
): number {
  const instants = instantsOfWall(wall, zone);
  const [first] = instants;
  if (instants.length === 1 && first !== undefined) return first;
  if (disambiguation === "reject") {
    const kind = instants.length === 0 ? "does not exist" : "occurs twice";
    throw new Error(`zoned: ${describe(wall, zone)} ${kind} (a clock change)`);
  }
  if (instants.length === 2) {
    const picked = disambiguation === "earlier" ? instants[0] : instants[1];
    if (picked === undefined) throw new Error("zoned: unreachable");
    return picked;
  }
  const asUtc = utcOfWall(wall);
  const before = offsetMinutes(asUtc - DAY_MS, zone);
  const after = offsetMinutes(asUtc + DAY_MS, zone);
  return asUtc - (disambiguation === "earlier" ? after : before) * MINUTE_MS;
}

/** The calendar date in `zone` at `instantMs`, as YYYY-MM-DD. */
export function localDate(instantMs: number, zone: string): string {
  const wall = toWall(instantMs, zone);
  const pad = (n: number): string => String(n).padStart(2, "0");
  return `${String(wall.year)}-${pad(wall.month)}-${pad(wall.day)}`;
}

/** The civil date `days` after `year-month-day` (negative for before), with no zone involved. */
export function addCivilDays(
  date: Pick<WallTime, "year" | "month" | "day">,
  days: number
): Pick<WallTime, "year" | "month" | "day"> {
  const shifted = new Date(Date.UTC(date.year, date.month - 1, date.day) + days * DAY_MS);
  return {
    year: shifted.getUTCFullYear(),
    month: shifted.getUTCMonth() + 1,
    day: shifted.getUTCDate(),
  };
}
