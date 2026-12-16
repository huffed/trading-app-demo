/**
 * The fixed daily times research rules name (07 R3.2). Each is a wall time in
 * its own zone, so it moves against New York and UTC with that zone's DST; a
 * rule names the time, never an offset.
 *
 * The audit read the Tokyo close, the Osaka Exchange's Nikkei 225 futures
 * close and the CME metal settlements on 16 December 2026 (07 R3.2 at
 * f6fd2c0); those ranges are verified. Every other range is unverified, and
 * its source says what must be read before a rule uses it. This file only
 * records that; refusing a rule that names an unverified time is left to
 * registration, a later unit. Early closes and holidays are the session
 * table's, not this registry's.
 */
import { NEW_YORK } from "./clocks";
import { fromWall, parseCivilDate, toWall } from "./zoned";

export interface TimeSource {
  /** "exchange": read from the exchange's or LBMA's page; "paper": from a study; "memory": from no source read. */
  readonly kind: "exchange" | "paper" | "memory";
  /** Where the time came from and, until it is verified, what must be read. */
  readonly reference: string;
  /** The date the page was read, YYYY-MM-DD. */
  readonly readOn?: string;
}

export interface EffectiveRange {
  /** The first local date the time holds, YYYY-MM-DD. */
  readonly from: string;
  /** The last local date it holds; absent while it still holds. */
  readonly until?: string;
  /** The wall time in the named time's zone, HH:MM. */
  readonly at: string;
  /** When the time ends a window (a settlement's averaging window), the window's start, HH:MM. */
  readonly windowFrom?: string;
  readonly source: TimeSource;
  /** True only once read from the exchange on `source.readOn`. */
  readonly verified: boolean;
}

export interface NamedTime {
  readonly id: string;
  readonly zone: string;
  readonly ranges: readonly EffectiveRange[];
}

const LONDON = "Europe/London";
const TOKYO = "Asia/Tokyo";
const FRANKFURT = "Europe/Berlin";
/** The registry vouches for nothing before the first year the clocks are checked (dst.ts). */
const SINCE = "2007-01-01";
/** The day the audit read the exchanges' pages (07 R3.2 at f6fd2c0). */
const READ_ON = "2026-12-16";

const memory = (reference: string): TimeSource => ({ kind: "memory", reference });
const read = (reference: string): TimeSource => ({
  kind: "exchange",
  reference: `${reference}; read by the audit, 07 R3.2 at f6fd2c0`,
  readOn: READ_ON,
});

function fixed<const Id extends string>(id: Id, zone: string, at: string, source: TimeSource) {
  return { id, zone, ranges: [{ from: SINCE, at, source, verified: false }] };
}

const CME_READ = read(
  "CME Group Client Systems Wiki (cmegroup.com refused automated reads): the settlement is the volume-weighted average of trades in the window; no other time is given for early-close days"
);
const CME_EARLIER =
  "settlement times before 16 December 2026 were not read; this is the time read then";

/** A CME metal settlement: the window read on 16 December 2026 from then on, the years before unread. */
function cmeSettlement<const Id extends string>(
  id: Id,
  windowFrom: string,
  at: string,
  earlier: TimeSource
) {
  return {
    id,
    zone: NEW_YORK,
    ranges: [
      { from: SINCE, until: "2026-12-15", at, source: earlier, verified: false },
      { from: READ_ON, at, windowFrom, source: CME_READ, verified: true },
    ],
  };
}

const UNREAD_07 = "07 R3.2 gives it with no source read; read";
const RELEASE = `${UNREAD_07} each release's time from its publisher's calendar`;
const TSE_CLOSE = read(
  "JPX (arrowhead 4.0): the close is 15:00 until 1 November 2024 and 15:30 from 5 November 2024, orders only from 15:25 and the closing auction at 15:30; JPX plans a random close between 15:29:30 and 15:30:00 from 12 October 2027"
);
const OSE_CLOSE = read(
  "JPX: the Osaka Exchange's Nikkei 225 futures day session closes with an auction at 15:45 since 5 November 2024; its close before then was not read"
);

const REGISTRY = [
  fixed("london-open", LONDON, "08:00", memory(`${UNREAD_07} the LSE's trading hours`)),
  fixed("lbma-gold-am", LONDON, "10:30", memory(`${UNREAD_07} LBMA's auction times`)),
  fixed("lbma-gold-pm", LONDON, "15:00", memory(`${UNREAD_07} LBMA's auction times`)),
  fixed("london-equity-close", LONDON, "16:30", memory(`${UNREAD_07} the LSE's trading hours`)),
  fixed("tokyo-open", TOKYO, "09:00", memory(`${UNREAD_07} JPX's trading hours`)),
  {
    id: "tokyo-close",
    zone: TOKYO,
    // 2 to 4 November 2024 (a weekend and a holiday) lie in neither range, so a rule naming them
    // is refused; so is any day from 12 October 2027, when the close becomes random.
    ranges: [
      { from: SINCE, until: "2024-11-01", at: "15:00", source: TSE_CLOSE, verified: true },
      { from: "2024-11-05", until: "2027-10-11", at: "15:30", source: TSE_CLOSE, verified: true },
    ],
  },
  {
    id: "osaka-nikkei-futures-close",
    zone: TOKYO,
    ranges: [{ from: "2024-11-05", at: "15:45", source: OSE_CLOSE, verified: true }],
  },
  cmeSettlement("comex-gold-settlement", "13:29", "13:30", {
    kind: "paper",
    reference: `${CME_EARLIER}, also Baltussen et al.'s pit hours (07 R3.2)`,
  }),
  cmeSettlement("comex-silver-settlement", "13:24", "13:25", memory(`${CME_EARLIER}, assumed`)),
  cmeSettlement("nymex-platinum-settlement", "13:03", "13:05", memory(`${CME_EARLIER}, assumed`)),
  fixed("nyse-close", NEW_YORK, "16:00", memory(`${UNREAD_07} NYSE's trading hours`)),
  fixed("release-0830", NEW_YORK, "08:30", memory(RELEASE)),
  fixed("release-1000", NEW_YORK, "10:00", memory(RELEASE)),
  fixed("release-1400", NEW_YORK, "14:00", memory(RELEASE)),
  fixed("xetra-close", FRANKFURT, "17:30", memory(`${UNREAD_07} Deutsche Boerse's Xetra hours`)),
] as const;

export type NamedTimeId = (typeof REGISTRY)[number]["id"];

export const NAMED_TIMES: readonly NamedTime[] = REGISTRY;

const HOUR_MINUTE = /^([01]\d|2[0-3]):([0-5]\d)$/;

function hourMinute(at: string): { hour: number; minute: number } {
  const match = HOUR_MINUTE.exec(at);
  if (match === null) throw new Error(`named-times: not a time (HH:MM): ${at}`);
  return { hour: Number(match[1]), minute: Number(match[2]) };
}

function checkDates(
  time: NamedTime,
  range: EffectiveRange,
  next: EffectiveRange | undefined
): void {
  parseCivilDate(range.from);
  const { until } = range;
  if (until !== undefined) {
    parseCivilDate(until);
    if (until < range.from) {
      throw new Error(`named-times: ${time.id} has a range ending before it starts`);
    }
  }
  if (next !== undefined && (until === undefined || next.from <= until)) {
    throw new Error(`named-times: ${time.id}'s ranges overlap or are out of order`);
  }
}

function checkTimeAndSource(time: NamedTime, range: EffectiveRange): void {
  hourMinute(range.at);
  if (range.windowFrom !== undefined) {
    hourMinute(range.windowFrom);
    if (range.windowFrom >= range.at) {
      throw new Error(`named-times: ${time.id}'s window does not start before it ends`);
    }
  }
  if (range.verified && (range.source.kind !== "exchange" || range.source.readOn === undefined)) {
    throw new Error(
      `named-times: ${time.id} is verified only by an exchange read on a stated date`
    );
  }
}

/** Refuses a registry with an unknown zone, a malformed time or date, overlapping ranges, a window that does not start before its end, or a verified time not read from its exchange. */
export function checkNamedTimes(times: readonly NamedTime[]): void {
  for (const time of times) {
    toWall(0, time.zone);
    if (time.ranges.length === 0) throw new Error(`named-times: ${time.id} has no range`);
    time.ranges.forEach((range, i) => {
      checkDates(time, range, time.ranges[i + 1]);
      checkTimeAndSource(time, range);
    });
  }
  if (new Set(times.map((t) => t.id)).size !== times.length) {
    throw new Error("named-times: an id repeats");
  }
}

checkNamedTimes(NAMED_TIMES);

/** The range of `time` in force on local date `date` (YYYY-MM-DD), if any. */
export function findRange(time: NamedTime, date: string): EffectiveRange | undefined {
  parseCivilDate(date);
  return time.ranges.find((r) => r.from <= date && (r.until === undefined || date <= r.until));
}

/** The range of `time` in force on local date `date` (YYYY-MM-DD); refuses a date outside them all. */
export function rangeOn(time: NamedTime, date: string): EffectiveRange {
  const range = findRange(time, date);
  if (range === undefined) throw new Error(`named-times: no range of ${time.id} holds ${date}`);
  return range;
}

/**
 * The instant `time` falls on local date `date`. Refuses a date outside every
 * range, and a wall time the zone skips or repeats that day.
 */
export function instantOf(time: NamedTime, date: string): number {
  const wall = { ...parseCivilDate(date), ...hourMinute(rangeOn(time, date).at) };
  return fromWall(wall, time.zone, "reject");
}

export function namedTime(id: NamedTimeId): NamedTime {
  const time = NAMED_TIMES.find((t) => t.id === id);
  if (time === undefined) throw new Error(`named-times: no time ${id}`);
  return time;
}

/** The instant of the named time `id` on its zone's local date `date` (YYYY-MM-DD). */
export function namedTimeInstant(id: NamedTimeId, date: string): number {
  return instantOf(namedTime(id), date);
}
