/**
 * The data-quality report of a bar series (07 R4.4): a deterministic JSON value.
 *
 * It describes and decides nothing. Before a run, a registration names the rule
 * it applies to each kind of finding (keep, drop, or leave out the trades that
 * touch it); the loader never repairs a series. README.md here defines each
 * finding. The only rules so far are gold's (XAU/USD) on OANDA's grid
 * (`goldRules`); reports.ts refuses any other ticker until it has rules of its
 * own, and the caller always passes the rules. In short, on the New York wall
 * clock (America/New_York, through src/engine/time/zoned.ts, so DST moves the
 * windows and the host zone plays no part):
 * - a weekend bar lies wholly from Friday 17:00 to Sunday 17:00;
 * - a break bar opens and closes inside the daily break, 17:00 to 18:00;
 * - a gap is a step longer than the timeframe; its missing span runs from the
 *   earlier bar's close (open plus timeframe) to the later bar's open. It is a
 *   weekend gap inside one weekend and the daily break after it (Friday 17:00
 *   to Sunday 18:00), a daily-break gap inside one 17:00 to 18:00 break, and
 *   "other" otherwise (holidays, early closes, missing data);
 * - a spike is a close more than `spikeMove` from the previous close.
 */
import { type Bar, type Timeframe, barProblem } from "../../engine/bars/bar";
import { toWall } from "../../engine/time/zoned";
import { type PinBars, factsOf } from "./load";
import { type SeriesFacts, TIMEFRAME_MINUTES, isoOf } from "./manifest";

export const REPORT_FORMAT = 1;
const MINUTE_MS = 60_000;
const DAY_MINUTES = 1440;
const WEEK_MINUTES = 7 * DAY_MINUTES;
const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;

/**
 * The audit's spike thresholds for D to M30 (its fetch-holdout-pins.ts, the
 * hold-out manifest of 14 December); 1% below M30 is this unit's guess, unused
 * until a pin at those timeframes exists.
 */
export const SPIKE_MOVE: Readonly<Record<Timeframe, number>> = {
  M1: 0.01,
  M5: 0.01,
  M15: 0.01,
  M30: 0.015,
  H1: 0.02,
  H4: 0.03,
  D: 0.05,
};

export interface QualityRules {
  /** Whose rules these are, written into the report. */
  readonly market: string;
  readonly zone: string;
  /** Minutes of the week on the zone's clock, Sunday 00:00 = 0. */
  readonly weekendFrom: number;
  readonly weekendTo: number;
  /** Minutes of the day on the zone's clock. */
  readonly breakFrom: number;
  readonly breakTo: number;
  /** A close more than this fraction away from the previous close is a spike. */
  readonly spikeMove: number;
  /** How many examples a finding lists; its count is always complete. */
  readonly examples: number;
}

/** Gold's week and daily break as OANDA's grid has them, bars aligned to 17:00 New York; FTMO's break is the same hour. */
export function goldRules(timeframe: Timeframe): QualityRules {
  return {
    market:
      "gold (XAU/USD) on OANDA's grid, aligned to 17:00 New York: the week closes Friday 17:00 and reopens Sunday at 17:00 or 18:00; the daily break is 17:00 to 18:00",
    zone: "America/New_York",
    weekendFrom: 5 * DAY_MINUTES + 17 * 60,
    weekendTo: 17 * 60,
    breakFrom: 17 * 60,
    breakTo: 18 * 60,
    spikeMove: SPIKE_MOVE[timeframe],
    examples: 50,
  };
}

export interface Finding<T> {
  readonly count: number;
  readonly examples: readonly T[];
}

/** Two consecutive bars' open times and the minutes between them (negative when out of order). */
export interface Step {
  readonly after: string;
  readonly t: string;
  readonly minutes: number;
}

export interface PinIdentity {
  readonly id: string;
  readonly path: string;
  readonly sha256: string;
}

export interface QualityReport {
  readonly format: typeof REPORT_FORMAT;
  readonly pin: PinIdentity;
  readonly series: SeriesFacts;
  readonly rules: Readonly<Record<string, string | number>>;
  readonly duplicates: Finding<string>;
  readonly out_of_order: Finding<Step>;
  readonly short_steps: Finding<Step>;
  readonly gaps: {
    readonly weekend: number;
    readonly daily_break: number;
    readonly other: Finding<Step>;
  };
  readonly weekend_bars: Finding<string>;
  /** Bars that open and close inside the daily break, which the market should not have. */
  readonly break_bars: Finding<string>;
  readonly zero_volume: Finding<string>;
  readonly flat_bars: Finding<string>;
  readonly malformed: Finding<{ readonly t: string; readonly problem: string }>;
  readonly spikes: Finding<{ readonly t: string; readonly move: number }>;
  /** How many bars open at each wall time on the zone's clock: the grid, and whether DST moved it. */
  readonly open_times: Readonly<Record<string, number>>;
}

interface Wall {
  /** Minutes since the weekend began on the zone's clock. */
  readonly sinceWeekend: number;
  readonly minuteOfDay: number;
}

const pad = (n: number): string => String(n).padStart(2, "0");
const clock = (minuteOfDay: number): string =>
  `${pad(Math.floor(minuteOfDay / 60))}:${pad(minuteOfDay % 60)}`;
const weekClock = (minuteOfWeek: number): string =>
  `${DAYS[Math.floor(minuteOfWeek / DAY_MINUTES)] ?? "?"} ${clock(minuteOfWeek % DAY_MINUTES)}`;
const weekendLength = (r: QualityRules): number =>
  (r.weekendTo - r.weekendFrom + WEEK_MINUTES) % WEEK_MINUTES;

function wallOf(ms: number, rules: QualityRules): Wall {
  const wall = toWall(ms, rules.zone);
  const minuteOfDay = wall.hour * 60 + wall.minute;
  const minuteOfWeek = wall.weekday * DAY_MINUTES + minuteOfDay;
  return {
    sinceWeekend: (minuteOfWeek - rules.weekendFrom + WEEK_MINUTES) % WEEK_MINUTES,
    minuteOfDay,
  };
}

function summary<T>(hits: readonly T[], rules: QualityRules): Finding<T> {
  return { count: hits.length, examples: hits.slice(0, rules.examples) };
}

function pairs(bars: readonly Bar[]): [Bar, Bar][] {
  const out: [Bar, Bar][] = [];
  for (let i = 1; i < bars.length; i++) {
    const [a, b] = [bars[i - 1], bars[i]];
    if (a !== undefined && b !== undefined) out.push([a, b]);
  }
  return out;
}

const stepOf = (a: Bar, b: Bar): Step => ({
  after: isoOf(a.openTime),
  t: isoOf(b.openTime),
  minutes: (b.openTime - a.openTime) / MINUTE_MS,
});

/** A bar that opens in the weekend at `open` and closes at `close` closes in that same weekend. */
function closesInWeekend(open: Wall, close: number, rules: QualityRules): boolean {
  const end = wallOf(close, rules).sinceWeekend;
  return open.sinceWeekend <= end && end <= weekendLength(rules);
}

/** The missing span [from, to] lies inside one weekend and the daily break that ends it. */
function inWeekend(from: number, to: number, rules: QualityRules): boolean {
  const [a, b] = [wallOf(from, rules), wallOf(to, rules)];
  const end = weekendLength(rules) + rules.breakTo - rules.breakFrom;
  const withinDays = to - from < 3 * DAY_MINUTES * MINUTE_MS;
  return withinDays && a.sinceWeekend <= b.sinceWeekend && b.sinceWeekend <= end;
}

/** The missing span [from, to] lies inside one daily break. */
function inBreak(from: number, to: number, rules: QualityRules): boolean {
  const [a, b] = [wallOf(from, rules).minuteOfDay, wallOf(to, rules).minuteOfDay];
  const length = (rules.breakTo - rules.breakFrom) * MINUTE_MS;
  return rules.breakFrom <= a && a <= b && b <= rules.breakTo && to - from <= length;
}

type GapKind = "weekend" | "daily_break" | "other";

function gapKind(from: number, to: number, rules: QualityRules): GapKind {
  if (inWeekend(from, to, rules)) return "weekend";
  return inBreak(from, to, rules) ? "daily_break" : "other";
}

function stepFindings(
  series: PinBars,
  rules: QualityRules
): Pick<QualityReport, "out_of_order" | "short_steps" | "gaps"> {
  const frame = TIMEFRAME_MINUTES[series.timeframe] * MINUTE_MS;
  const backwards: Step[] = [];
  const short: Step[] = [];
  const gaps: Record<GapKind, Step[]> = { weekend: [], daily_break: [], other: [] };
  for (const [a, b] of pairs(series.bars)) {
    const step = b.openTime - a.openTime;
    if (step < 0) backwards.push(stepOf(a, b));
    else if (step > 0 && step < frame) short.push(stepOf(a, b));
    else if (step > frame) gaps[gapKind(a.openTime + frame, b.openTime, rules)].push(stepOf(a, b));
  }
  return {
    out_of_order: summary(backwards, rules),
    short_steps: summary(short, rules),
    gaps: {
      weekend: gaps.weekend.length,
      daily_break: gaps.daily_break.length,
      other: summary(gaps.other, rules),
    },
  };
}

function duplicates(bars: readonly Bar[]): string[] {
  const seen = new Set<number>();
  return bars.flatMap((bar) => {
    const repeat = seen.has(bar.openTime);
    seen.add(bar.openTime);
    return repeat ? [isoOf(bar.openTime)] : [];
  });
}

function spikes(bars: readonly Bar[], rules: QualityRules): { t: string; move: number }[] {
  return pairs(bars).flatMap(([a, b]) => {
    const move = b.close / a.close - 1;
    return Math.abs(move) > rules.spikeMove ? [{ t: isoOf(b.openTime), move }] : [];
  });
}

function malformed(bars: readonly Bar[]): { t: string; problem: string }[] {
  return bars.flatMap((bar) => {
    const problem = barProblem(bar);
    return problem === undefined ? [] : [{ t: isoOf(bar.openTime), problem }];
  });
}

function openTimes(walls: readonly Wall[]): Record<string, number> {
  const counts = new Map<string, number>();
  for (const wall of walls) {
    const key = clock(wall.minuteOfDay);
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return Object.fromEntries([...counts].sort(([a], [b]) => (a < b ? -1 : 1)));
}

function rulesOf(rules: QualityRules): QualityReport["rules"] {
  return {
    market: rules.market,
    clock: rules.zone,
    weekend: `${weekClock(rules.weekendFrom)} to ${weekClock(rules.weekendTo)}`,
    daily_break: `${clock(rules.breakFrom)} to ${clock(rules.breakTo)}`,
    spike_move: rules.spikeMove,
    examples: rules.examples,
  };
}

/**
 * The report on a pin's bars in file order (`readBarPin`, not a BarSeries, so
 * duplicates and steps back are counted, not refused). `rules` are required:
 * the caller names whose market they are (`goldRules` for gold on OANDA's grid).
 */
export function qualityReport(
  series: PinBars,
  pin: PinIdentity,
  rules: QualityRules
): QualityReport {
  const bars = series.bars;
  const frame = TIMEFRAME_MINUTES[series.timeframe];
  const walls = bars.map((bar) => ({ bar, ...wallOf(bar.openTime, rules) }));
  const where = (keep: (w: Wall & { bar: Bar }) => boolean): Finding<string> =>
    summary(
      walls.filter(keep).map((w) => isoOf(w.bar.openTime)),
      rules
    );
  const opensInWeekend = (w: Wall): boolean => w.sinceWeekend < weekendLength(rules);
  // The whole bar must lie in the weekend: on a grid not aligned to 17:00 New York, a bar opening
  // before the Sunday reopen runs past it and holds the new week's prices.
  const weekendBar = (w: Wall & { bar: Bar }): boolean =>
    opensInWeekend(w) && closesInWeekend(w, w.bar.openTime + frame * MINUTE_MS, rules);
  // Friday's 17:00 hour is the weekend's, so a bar is counted as one or the other, never both.
  const breakBar = (w: Wall): boolean =>
    w.minuteOfDay >= rules.breakFrom &&
    w.minuteOfDay + frame <= rules.breakTo &&
    !opensInWeekend(w);
  return {
    format: REPORT_FORMAT,
    pin,
    series: factsOf(series, pin.path),
    rules: rulesOf(rules),
    duplicates: summary(duplicates(bars), rules),
    ...stepFindings(series, rules),
    weekend_bars: where(weekendBar),
    break_bars: where(breakBar),
    zero_volume: where((w) => w.bar.volume === 0),
    flat_bars: where(({ bar: b }) => b.open === b.high && b.high === b.low && b.low === b.close),
    malformed: summary(malformed(bars), rules),
    spikes: summary(spikes(bars, rules), rules),
    open_times: openTimes(walls),
  };
}
