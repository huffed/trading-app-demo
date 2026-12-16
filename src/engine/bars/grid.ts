/**
 * The venue's bar grid (07 R1.2): where a bar opens and when it closes.
 *
 * The data provider is OANDA, whose daily and 4-hour bars are aligned to 17:00
 * New York. A daily bar opens at 17:00 and closes at the next 17:00; 4-hour bars
 * open at 17:00, 21:00, 01:00, 05:00, 09:00 and 13:00. These are wall times, so
 * a bar that spans a US clock change is not its nominal length: the 01:00 4-hour
 * bar on the spring-forward night is 3 real hours, Saturday's daily bar 23 or 25.
 * Hourly and finer bars sit on the hour grid. New York's offset is a whole number
 * of hours, so that grid is the same in New York and in UTC, and each such bar is
 * its nominal length in real time.
 *
 * The fall-back night repeats New York's 01:00, a 4-hour boundary. The pinned
 * data cannot say which 01:00 OANDA uses: every US change falls at 02:00 on a
 * Sunday, inside the weekend, and no bar opens between Friday's close and
 * Sunday's 17:00 reopen (src/bench/oanda-grid.test.ts). So the grid refuses a
 * 4-hour bar that opens or closes at that 01:00 rather than guess (07 R2.8).
 *
 * A bar is stamped with its open instant and its close is computed here, never
 * stored (bar.ts). The grid knows nothing of weekends or holidays, which are gaps
 * in the data: a Friday bar closes at its normal grid time, and Friday's daily
 * bar at 17:00 New York.
 */
import { NEW_YORK } from "../time/clocks";
import {
  type CivilDate,
  addCivilDays,
  formatCivilDate,
  instantsOfWall,
  toWall,
} from "../time/zoned";
import type { Timeframe } from "./bar";

const MINUTE_MS = 60_000;

/** A fixed length in real time, or the New York wall hours at which bars open. */
type Grid =
  | { readonly kind: "fixed"; readonly minutes: number }
  | { readonly kind: "wall"; readonly hours: readonly [number, ...number[]] };

const GRIDS: Readonly<Record<Timeframe, Grid>> = {
  M1: { kind: "fixed", minutes: 1 },
  M5: { kind: "fixed", minutes: 5 },
  M15: { kind: "fixed", minutes: 15 },
  M30: { kind: "fixed", minutes: 30 },
  H1: { kind: "fixed", minutes: 60 },
  H4: { kind: "wall", hours: [1, 5, 9, 13, 17, 21] },
  D: { kind: "wall", hours: [17] },
};

/** A point of a wall grid: a New York date and an hour, on the hour. */
interface Boundary {
  readonly date: CivilDate;
  readonly hour: number;
}

type Found = { readonly instant: number } | { readonly problem: string };

const pad = (n: number): string => String(n).padStart(2, "0");

function describeBoundary(b: Boundary): string {
  return `${formatCivilDate(b.date)} ${pad(b.hour)}:00 New York`;
}

/** The boundary's one instant, or why it has none or two. */
function boundaryInstant(b: Boundary): Found {
  const instants = instantsOfWall({ ...b.date, hour: b.hour, minute: 0 }, NEW_YORK);
  const [only] = instants;
  if (instants.length === 1 && only !== undefined) return { instant: only };
  if (instants.length === 0) return { problem: `${describeBoundary(b)} does not exist` };
  return {
    problem:
      `${describeBoundary(b)} occurs twice (the clocks go back), and the data never ` +
      "shows which one OANDA's grid uses, so the grid refuses it",
  };
}

function lastOf(hours: readonly [number, ...number[]]): number {
  return hours[hours.length - 1] ?? hours[0];
}

/** The grid point after `b`. */
function nextBoundary(b: Boundary, hours: readonly [number, ...number[]]): Boundary {
  const later = hours.find((h) => h > b.hour);
  return later === undefined
    ? { date: addCivilDays(b.date, 1), hour: hours[0] }
    : { date: b.date, hour: later };
}

/** The grid point before `b`. */
function previousBoundary(b: Boundary, hours: readonly [number, ...number[]]): Boundary {
  const earlier = hours.filter((h) => h < b.hour).at(-1);
  return earlier === undefined
    ? { date: addCivilDays(b.date, -1), hour: lastOf(hours) }
    : { date: b.date, hour: earlier };
}

function fixedClose(openTime: number, minutes: number): Found {
  const step = minutes * MINUTE_MS;
  if (openTime % step === 0) return { instant: openTime + step };
  const w = toWall(openTime, NEW_YORK);
  return {
    problem: `opens at ${pad(w.hour)}:${pad(w.minute)}:${pad(w.second)} New York, off the ${String(minutes)}-minute grid`,
  };
}

function wallClose(openTime: number, hours: readonly [number, ...number[]]): Found {
  const w = toWall(openTime, NEW_YORK);
  const open: Boundary = { date: { year: w.year, month: w.month, day: w.day }, hour: w.hour };
  if (openTime % MINUTE_MS !== 0 || w.minute !== 0 || !hours.includes(w.hour)) {
    const at = `${pad(w.hour)}:${pad(w.minute)}`;
    return { problem: `opens at ${at} New York, off the grid (${hours.map(pad).join(", ")})` };
  }
  const self = boundaryInstant(open);
  if ("problem" in self) return { problem: `opens at ${self.problem}` };
  const close = boundaryInstant(nextBoundary(open, hours));
  return "problem" in close ? { problem: `closes at ${close.problem}` } : close;
}

function closeOf(openTime: number, timeframe: Timeframe): Found {
  if (!Number.isSafeInteger(openTime)) {
    return { problem: "the open time is not an instant in whole milliseconds" };
  }
  const grid = GRIDS[timeframe];
  return grid.kind === "fixed"
    ? fixedClose(openTime, grid.minutes)
    : wallClose(openTime, grid.hours);
}

/**
 * Why a `timeframe` bar cannot open at `openTime` on the venue's grid, or
 * undefined when it can. A 4-hour bar that opens or closes at New York's
 * repeated 01:00 is refused (see above).
 */
export function gridProblem(openTime: number, timeframe: Timeframe): string | undefined {
  const found = closeOf(openTime, timeframe);
  return "problem" in found ? found.problem : undefined;
}

/** The instant a `timeframe` bar opening at `openTime` closes; throws when it is off the grid. */
export function closeTime(openTime: number, timeframe: Timeframe): number {
  const found = closeOf(openTime, timeframe);
  if ("problem" in found) {
    const at = Number.isFinite(openTime) ? new Date(openTime).toISOString() : String(openTime);
    throw new Error(`grid: a ${timeframe} bar opening ${at} ${found.problem}`);
  }
  return found.instant;
}

function instantOrThrow(b: Boundary): number {
  const found = boundaryInstant(b);
  if ("problem" in found) throw new Error(`grid: ${found.problem}`);
  return found.instant;
}

/**
 * The open instant of the grid's latest `timeframe` bar to have closed at or
 * before `now`, whether or not the data has that bar (a weekend has none).
 * Throws inside the fall-back night, when the answer turns on the repeated 01:00.
 */
export function latestClosedOpen(now: number, timeframe: Timeframe): number {
  if (!Number.isFinite(now)) throw new Error(`grid: not an instant: ${String(now)}`);
  const grid = GRIDS[timeframe];
  if (grid.kind === "fixed") {
    const step = grid.minutes * MINUTE_MS;
    return Math.floor(now / step) * step - step;
  }
  const w = toWall(now, NEW_YORK);
  const date = { year: w.year, month: w.month, day: w.day };
  const today = grid.hours.filter((h) => h <= w.hour).at(-1);
  const closing =
    today === undefined
      ? { date: addCivilDays(date, -1), hour: lastOf(grid.hours) }
      : { date, hour: today };
  if (instantOrThrow(closing) > now) {
    throw new Error(`grid: ${describeBoundary(closing)} is after ${new Date(now).toISOString()}`);
  }
  return instantOrThrow(previousBoundary(closing, grid.hours));
}
