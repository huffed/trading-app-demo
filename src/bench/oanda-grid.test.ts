/**
 * The venue's grid (src/engine/bars/grid.ts) against the pinned gold data: OANDA's mid H4 and
 * daily bars from 1 January 2015 to 9 July 2026 (07 R1.2, R3.1). Reads the pins through B3's
 * registry, which checks each file's bytes and its bars' hash (07 R4.1), and never writes them.
 * What the data shows:
 * - every bar opens on the grid, in summer, in winter and in the split periods;
 * - a bar's close is the next bar's open, except across the weekend (Friday 17:00 to Sunday 17:00
 *   New York) and the gaps listed below, which hold hours of the trading week;
 * - no bar opens between Friday's close and Sunday's 17:00 reopen on any US clock change, so the
 *   data cannot say which of the fall-back night's two 01:00s OANDA's grid uses (grid.ts refuses
 *   both), nor show the spring night's 3-hour 01:00 bar (grid.ts gives the model's answer);
 * - 19 bars open inside the weekend, at Friday 17:00, each one or two ticks.
 */
import { resolve } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { type Bar, type BarSeries } from "../engine/bars/bar";
import { closeTime } from "../engine/bars/grid";
import { NEW_YORK } from "../engine/time/clocks";
import { usChanges } from "../engine/time/dst";
import { formatCivilDate, toWall } from "../engine/time/zoned";
import { barsOf, registeredPin } from "./pins/registry";

const ROOT = resolve(__dirname, "../..");
const HOUR_MS = 3_600_000;

function iso(text: string): number {
  const t = Date.parse(text);
  if (Number.isNaN(t)) throw new Error(`not an ISO instant: ${text}`);
  return t;
}

// UTC and one other zone, not three, to spare the CPU: Los Angeles keeps US DST on New York's
// dates, so a leak of the host's zone would move a boundary by an hour on the nights that matter.
const HOST_ZONES = [
  ["UTC", 0],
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

// Read and checked once, as the file loads: the registry refuses a changed byte, a bar hash that
// is not the manifest's, a count or last bar the manifest does not name, and a step back (B3).
// The bars' instants do not depend on the host zone; the grid's work is redone under each below.
const SERIES: Readonly<Record<"H4" | "D", BarSeries>> = {
  H4: barsOf(registeredPin("xau-usd-h4-oanda-2026-07-09"), ROOT),
  D: barsOf(registeredPin("xau-usd-d-oanda-2026-07-09"), ROOT),
};
const PINS: Readonly<Record<"H4" | "D", readonly Bar[]>> = { H4: SERIES.H4.bars, D: SERIES.D.bars };

/** The venue's regular week in New York: Sunday 17:00 to Friday 17:00. */
function inTradingWeek(instant: number): boolean {
  const { weekday, hour } = toWall(instant, NEW_YORK);
  if (weekday === 6) return false;
  if (weekday === 5) return hour < 17;
  return weekday !== 0 || hour >= 17;
}

interface Scan {
  /** Why each bar off the grid is off it. */
  readonly problems: string[];
  /** Each bar's close (NaN for a bar off the grid), from one call per bar. */
  readonly closes: number[];
}

function scan(bars: readonly Bar[], timeframe: "H4" | "D"): Scan {
  const problems: string[] = [];
  const closes: number[] = [];
  for (const bar of bars) {
    try {
      closes.push(closeTime(bar.openTime, timeframe));
    } catch (error) {
      problems.push(error instanceof Error ? error.message : "not an Error");
      closes.push(Number.NaN);
    }
  }
  return { problems, closes };
}

/**
 * Each pair of bars in turn: an overlap (the next opens before this one closes) is a fault; a gap
 * holding trading-week hours is listed as "YYYY-MM-DDTHH+N", its first such New York hour and
 * how many there are. A gap of weekend hours alone is the weekend.
 */
function gapsOf(
  bars: readonly Bar[],
  closes: readonly number[]
): Record<"overlaps" | "gaps", string[]> {
  const found = { overlaps: [] as string[], gaps: [] as string[] };
  for (let i = 1; i < bars.length; i += 1) {
    const [close, next] = [closes[i - 1], bars[i]];
    if (close === undefined || next === undefined) throw new Error("unreachable: a missing bar");
    if (close > next.openTime) found.overlaps.push(new Date(next.openTime).toISOString());
    const hours: number[] = [];
    for (let t = close; t < next.openTime; t += HOUR_MS) {
      if (inTradingWeek(t)) hours.push(t);
    }
    const [first] = hours;
    if (first === undefined) continue;
    const w = toWall(first, NEW_YORK);
    const hour = String(w.hour).padStart(2, "0");
    found.gaps.push(`${formatCivilDate(w)}T${hour}+${String(hours.length)}`);
  }
  return found;
}

const list = (block: string): string[] => block.trim().split(/\s+/);

// Whole trading days missing from both files, each from 17:00 New York the evening before: Good
// Friday, Christmas and New Year's Day, or the weekday each was observed on.
const WHOLE_DAYS = list(`
2015-12-24T17+24 2016-03-24T17+24 2016-12-25T17+24 2017-01-01T17+24 2017-04-13T17+24 2017-12-24T17+24
2017-12-31T17+24 2018-03-29T17+24 2018-12-31T17+24 2019-04-18T17+24 2019-12-24T17+24 2019-12-31T17+24
2020-04-09T17+24 2020-12-24T17+24 2020-12-31T17+24 2021-04-01T17+24 2021-12-23T17+24 2022-04-14T17+24
2022-12-25T17+24 2023-01-01T17+24 2023-04-06T17+24 2023-12-24T17+24 2023-12-31T17+24 2024-03-28T17+24
2024-12-24T17+24 2024-12-31T17+24 2025-04-17T17+24 2025-12-24T17+24 2025-12-31T17+24 2026-04-02T17+24
`);

// Gaps in the 4-hour file only. "T13+4": the 13:00 bar of a US holiday's early close (King,
// Presidents, Memorial, Independence, Labor, Thanksgiving, Juneteenth 2026). The rest: Good Friday
// 2015 from 21:00, New Year 2016's night and early close, Christmas 2018 from 21:00, and one
// that is no holiday, Sunday 12 January 2020, when the first tick came at 22:30 New York (the first
// M30 bar opens 2020-01-13T03:30Z) though the daily bar is still stamped 17:00.
const H4_ONLY = list(`
2015-01-19T13+4 2015-02-16T13+4 2015-04-02T21+20 2015-05-25T13+4 2015-07-03T13+4 2015-09-07T13+4
2015-11-26T13+4 2015-12-31T21+8 2016-01-01T13+4 2016-02-15T13+4 2016-05-30T13+4 2016-07-04T13+4
2016-09-05T13+4 2016-11-24T13+4 2017-01-16T13+4 2017-02-20T13+4 2017-05-29T13+4 2017-07-04T13+4
2017-09-04T13+4 2017-11-23T13+4 2018-01-15T13+4 2018-02-19T13+4 2018-05-28T13+4 2018-07-04T13+4
2018-09-03T13+4 2018-11-22T13+4 2018-12-24T21+20 2019-01-21T13+4 2019-02-18T13+4 2019-05-27T13+4
2019-07-04T13+4 2019-09-02T13+4 2019-11-28T13+4 2020-01-12T17+4 2020-01-20T13+4 2020-02-17T13+4
2020-05-25T13+4 2020-07-03T13+4 2020-09-07T13+4 2020-11-26T13+4 2021-01-18T13+4 2021-02-15T13+4
2021-05-31T13+4 2021-07-05T13+4 2021-09-06T13+4 2021-11-25T13+4 2025-07-04T13+4 2026-06-19T13+4
2026-07-03T13+4
`);

describe("the pins", () => {
  it("are OANDA's mid gold H4 and daily pins, loaded through the registry (07 R4.1)", () => {
    // The refusals themselves are tested in pins/legacy.test.ts and pins/registry.test.ts.
    expect([PINS.H4.length, PINS.D.length]).toEqual([17_810, 2_993]);
    expect([SERIES.H4.ticker, SERIES.H4.timeframe, SERIES.H4.price]).toEqual([
      "XAU/USD",
      "H4",
      "mid",
    ]);
    expect([SERIES.D.ticker, SERIES.D.timeframe, SERIES.D.price]).toEqual(["XAU/USD", "D", "mid"]);
  });
});

describe.each(HOST_ZONES)("OANDA's gold bars against the grid, host zone %s", (zone, offset) => {
  underHostZone(zone, offset);
  // Redone under each host zone, once it is switched.
  const scans: Record<"H4" | "D", Scan> = {
    H4: { problems: [], closes: [] },
    D: { problems: [], closes: [] },
  };
  beforeAll(() => {
    scans.H4 = scan(PINS.H4, "H4");
    scans.D = scan(PINS.D, "D");
  });

  it("opens every bar on the grid", () => {
    expect([scans.H4.problems, scans.D.problems]).toEqual([[], []]);
    expect([scans.H4.closes.length, scans.D.closes.length]).toEqual([17_810, 2_993]);
  });

  it("closes each bar at the next one's open but across the weekend and the listed gaps", () => {
    const h4 = gapsOf(PINS.H4, scans.H4.closes);
    const daily = gapsOf(PINS.D, scans.D.closes);
    expect([h4.overlaps, daily.overlaps]).toEqual([[], []]);
    expect(daily.gaps).toEqual(WHOLE_DAYS);
    expect(h4.gaps).toEqual([...WHOLE_DAYS, ...H4_ONLY].sort());
  });

  it("has 19 bars inside the weekend, at Friday 17:00 New York, each one or two ticks", () => {
    const inWeekend = (bars: readonly Bar[]): Bar[] =>
      bars.filter((b) => !inTradingWeek(b.openTime));
    const [h4, daily] = [inWeekend(PINS.H4), inWeekend(PINS.D)];
    expect(h4.map((b) => b.openTime)).toEqual(daily.map((b) => b.openTime));
    expect(h4).toHaveLength(19);
    const odd = [...h4, ...daily].filter((b) => {
      const w = toWall(b.openTime, NEW_YORK);
      return w.weekday !== 5 || w.hour !== 17 || b.volume > 2;
    });
    expect(odd).toEqual([]);
    expect([h4.at(0)?.openTime, h4.at(-1)?.openTime]).toEqual([
      iso("2015-08-28T21:00Z"),
      iso("2019-10-18T21:00Z"),
    ]);
  });

  it("has no bar near a US clock change: Friday 17:00 on the old offset, Sunday 17:00 on the new", () => {
    const seen: string[] = [];
    for (let year = 2015; year <= 2026; year += 1) {
      const { forward, back } = usChanges(year);
      for (const [change, reopen] of [
        [forward, 14],
        [back, 16],
      ] as const) {
        for (const timeframe of ["H4", "D"] as const) {
          const bars = PINS[timeframe];
          const after = bars.findIndex((b) => b.openTime > change);
          const [before, first] = [bars[after - 1], bars[after]];
          if (after <= 0 || before === undefined || first === undefined) continue;
          // Sunday 02:00 New York is 07:00 UTC in spring and 06:00 in autumn; Friday 17:00 is 33
          // hours earlier either way, and Sunday 17:00 is 14 hours later in spring, 16 in autumn.
          expect(change - closeTime(before.openTime, timeframe), timeframe).toBe(33 * HOUR_MS);
          expect(first.openTime - change, timeframe).toBe(reopen * HOUR_MS);
          seen.push(timeframe);
        }
      }
    }
    expect(seen).toHaveLength(46); // 12 spring and 11 autumn changes, in each file
  });

  it("shows the two most recent changes by their instants", () => {
    const opens = PINS.H4.map((b) => b.openTime);
    // Fall-back, Sunday 2 November 2025 06:00 UTC: Friday 13:00 EDT, then Sunday 17:00 EST.
    const autumn = opens.indexOf(iso("2025-10-31T17:00Z"));
    expect(opens[autumn + 1]).toBe(iso("2025-11-02T22:00Z"));
    expect(closeTime(iso("2025-10-31T17:00Z"), "H4")).toBe(iso("2025-10-31T21:00Z"));
    // Spring-forward, Sunday 8 March 2026 07:00 UTC: Friday 13:00 EST, then Sunday 17:00 EDT.
    const spring = opens.indexOf(iso("2026-03-06T18:00Z"));
    expect(opens[spring + 1]).toBe(iso("2026-03-08T21:00Z"));
    expect(closeTime(iso("2026-03-06T18:00Z"), "H4")).toBe(iso("2026-03-06T22:00Z"));
  });
});
