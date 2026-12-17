/**
 * The fixed daily times research rules name (07 R3.2). Each is a wall time in
 * its own zone, so it moves against New York and UTC with that zone's DST; a
 * rule names the time, never an offset.
 *
 * The audit read the Tokyo close, the Osaka Exchange's Nikkei 225 futures
 * close and the CME metal settlements on 16 December 2026 (07 R3.2 and the MM
 * draft at f6fd2c0); the ranges those reads cover are verified. Every other
 * range is unverified, and its source says what must be read before a rule
 * uses it. `instantOf` fails closed: it refuses an unverified range unless the
 * caller passes `{ unverified: "allow" }`. Early closes and holidays are the
 * session table's, not this registry's.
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
  /**
   * When the time ends a window (a settlement's averaging window), the
   * window's start, HH:MM. On an unverified range, absent means the window was
   * not read, not that there is none.
   */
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

/** Where the audit records its reads of 16 December: 07 R3.2, and the MM draft's sources line. */
const AUDIT_07 = "07 R3.2 at f6fd2c0";
const MM_DRAFT =
  "the audit's MM draft at f6fd2c0 (review/registrations/MM-intraday-momentum-draft.md), its sources, read 16 December";

const memory = (reference: string): TimeSource => ({ kind: "memory", reference });
const read = (reference: string): TimeSource => ({ kind: "exchange", reference, readOn: READ_ON });

function fixed<const Id extends string>(id: Id, zone: string, at: string, source: TimeSource) {
  return { id, zone, ranges: [{ from: SINCE, at, source, verified: false }] };
}

const CME_EARLIER =
  "settlement times and windows before 16 December 2026 were not read; this is the time read then";

/**
 * A CME metal settlement: the window read on 16 December 2026 from `page` (the
 * wiki page and its version, as the MM draft records them), held from then on;
 * the years before are a separate, unverified range.
 */
function cmeSettlement<const Id extends string>(
  id: Id,
  [windowFrom, at]: readonly [string, string],
  page: string,
  earlier: TimeSource
) {
  const source = read(
    `CME Group Client Systems Wiki, ${page} (cmegroup.com refused automated reads), per ${MM_DRAFT} and ${AUDIT_07}: the settlement is the volume-weighted average of trades in the window; no other time is given for early-close days`
  );
  return {
    id,
    zone: NEW_YORK,
    ranges: [
      { from: SINCE, until: "2026-12-15", at, source: earlier, verified: false },
      { from: READ_ON, at, windowFrom, source, verified: true },
    ],
  };
}

const UNREAD_07 = "07 R3.2 gives it with no source read; read";
const RELEASE = `${UNREAD_07} each release's time from its publisher's calendar`;
const JPX = `JPX's news releases of 20 September 2023 and 5 November 2024 and its trading-hours pages, per ${MM_DRAFT}`;
const TSE_CLOSE = read(
  `${JPX}, with the times as ${AUDIT_07} records them (arrowhead 4.0): 15:30 from 5 November 2024, orders only from 15:25 and the closing auction at 15:30; a random close between 15:29:30 and 15:30:00 is planned from 12 October 2027`
);
const TSE_CLOSE_BEFORE = read(
  `${JPX}: the read gives when the 15:00 close ended (1 November 2024), not since when it held; read JPX's earlier trading hours before a rule uses it`
);
// 07 R3.2 lists this close beside the JPX read of 16 December, but neither it nor the MM draft records a read of it,
// so it stays unverified until it is read from JPX.
const OSE_CLOSE = memory(
  `the Osaka Exchange's Nikkei 225 futures day session closes with an auction at 15:45 since 5 November 2024, as ${AUDIT_07} lists it; no read of this close is recorded (the MM draft lists JPX's pages, not this close); read it from JPX before a rule uses it; its close before then was not read`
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
      { from: SINCE, until: "2024-11-01", at: "15:00", source: TSE_CLOSE_BEFORE, verified: false },
      { from: "2024-11-05", until: "2027-10-11", at: "15:30", source: TSE_CLOSE, verified: true },
    ],
  },
  {
    id: "osaka-nikkei-futures-close",
    zone: TOKYO,
    ranges: [{ from: "2024-11-05", at: "15:45", source: OSE_CLOSE, verified: false }],
  },
  cmeSettlement("comex-gold-settlement", ["13:29", "13:30"], "gold, version 10 (2026-04-15)", {
    kind: "paper",
    reference: `${CME_EARLIER}; 13:30 is also the end of gold's pit hours in Baltussen et al., cited in ${MM_DRAFT}`,
  }),
  cmeSettlement(
    "comex-silver-settlement",
    ["13:24", "13:25"],
    "silver, version 7 (2026-02-10)",
    memory(`${CME_EARLIER}, assumed for the years before`)
  ),
  cmeSettlement(
    "nymex-platinum-settlement",
    ["13:03", "13:05"],
    "platinum, version 3 (2025-10-13)",
    memory(`${CME_EARLIER}, assumed for the years before`)
  ),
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
  if (range.source.readOn !== undefined) parseCivilDate(range.source.readOn);
  if (range.verified && (range.source.kind !== "exchange" || range.source.readOn === undefined)) {
    throw new Error(
      `named-times: ${time.id} is verified only by an exchange read on a stated date`
    );
  }
}

/** Refuses a registry with an unknown zone, a malformed time or date (a read date included), overlapping ranges, a window that does not start before its end, or a verified time not read from its exchange. */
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

/** What `instantOf` does with a range not read from its exchange: "refuse" (the default) or "allow". */
export interface InstantOptions {
  readonly unverified?: "refuse" | "allow";
}

/**
 * The instant `time` falls on local date `date`. Refuses a date outside every
 * range, a wall time the zone skips or repeats that day, and, unless
 * `options.unverified` is "allow", a range that is not verified, so a caller
 * cannot use an unread time without saying so.
 */
export function instantOf(time: NamedTime, date: string, options: InstantOptions = {}): number {
  const range = rangeOn(time, date);
  if (!range.verified && options.unverified !== "allow") {
    throw new Error(
      `named-times: ${time.id} on ${date} is unverified, not read from its exchange (${range.source.reference}); pass { unverified: "allow" } to use it anyway`
    );
  }
  const wall = { ...parseCivilDate(date), ...hourMinute(range.at) };
  return fromWall(wall, time.zone, "reject");
}

export function namedTime(id: NamedTimeId): NamedTime {
  const time = NAMED_TIMES.find((t) => t.id === id);
  if (time === undefined) throw new Error(`named-times: no time ${id}`);
  return time;
}

/** The instant of the named time `id` on its zone's local date `date` (YYYY-MM-DD), as `instantOf`. */
export function namedTimeInstant(
  id: NamedTimeId,
  date: string,
  options: InstantOptions = {}
): number {
  return instantOf(namedTime(id), date, options);
}
