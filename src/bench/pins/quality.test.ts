import { describe, expect, it } from "vitest";
import { type Bar, type Timeframe } from "../../engine/bars/bar";
import { type QualityRules, goldRules, qualityReport } from "./quality";
import { bar } from "./testing";

const PIN = { id: "test", path: "test.json", sha256: "0".repeat(64) };
const report = (
  bars: Bar[],
  timeframe: Timeframe = "H1",
  rules: QualityRules = goldRules(timeframe)
) => qualityReport({ ticker: "XAU/USD", timeframe, price: "mid", bars }, PIN, rules);
const at = (...times: string[]): Bar[] => times.map((t) => bar(t));

// Thursday 16:00 and 18:00, Friday 16:00, Sunday 18:00, New York: one daily break, one other gap, one weekend.
const WINTER = [
  "2026-01-08T21:00:00.000Z",
  "2026-01-08T23:00:00.000Z",
  "2026-01-09T21:00:00.000Z",
  "2026-01-11T23:00:00.000Z",
];
const SUMMER = [
  "2026-06-11T20:00:00.000Z",
  "2026-06-11T22:00:00.000Z",
  "2026-06-12T20:00:00.000Z",
  "2026-06-14T22:00:00.000Z",
];

// Friday 16:00 and 17:00, Saturday 12:00, Sunday 16:00, 17:00 and 18:00, New York, winter.
const WEEKEND = [
  "2026-01-09T21:00:00.000Z",
  "2026-01-09T22:00:00.000Z",
  "2026-01-10T17:00:00.000Z",
  "2026-01-11T21:00:00.000Z",
  "2026-01-11T22:00:00.000Z",
  "2026-01-11T23:00:00.000Z",
];

describe("the data-quality report (07 R4.4)", () => {
  it.each([
    ["winter", WINTER],
    ["summer", SUMMER],
  ])(
    "tells the weekend and the daily break from other gaps on the New York clock (%s)",
    (_, times) => {
      const gaps = report(at(...times)).gaps;
      expect(gaps.weekend).toBe(1);
      expect(gaps.daily_break).toBe(1);
      expect(gaps.other).toEqual({
        count: 1,
        examples: [{ after: times[1], t: times[2], minutes: 1320 }],
      });
    }
  );

  it("calls a weekend widened by a closed Friday an other gap", () => {
    const gaps = report(at(WINTER[0] ?? "", WINTER[3] ?? "")).gaps;
    expect([gaps.weekend, gaps.daily_break, gaps.other.count]).toEqual([0, 0, 1]);
  });

  it("flags weekend bars from Friday 17:00 to Sunday 17:00 New York, and bars inside the break", () => {
    const r = report(at(...WEEKEND));
    expect(r.weekend_bars.examples).toEqual(WEEKEND.slice(1, 4));
    expect(r.break_bars.examples).toEqual([WEEKEND[4]]);
    expect(report(at(WEEKEND[4] ?? ""), "H4").break_bars.count).toBe(0);
  });

  it("counts duplicates, steps back and short steps, and moves no bar", () => {
    const times = [
      "2026-01-06T00:00:00.000Z",
      "2026-01-06T01:00:00.000Z",
      "2026-01-06T01:00:00.000Z",
      "2026-01-06T00:00:00.000Z",
      "2026-01-06T00:30:00.000Z",
    ];
    const r = report(at(...times));
    expect(r.series.count).toBe(5);
    expect(r.duplicates.examples).toEqual([times[2], times[3]]);
    expect(r.out_of_order.examples).toEqual([{ after: times[2], t: times[3], minutes: -60 }]);
    expect(r.short_steps.examples).toEqual([{ after: times[3], t: times[4], minutes: 30 }]);
  });

  it("judges a weekend bar by its whole span, so a grid aligned to UTC is not flagged every week", () => {
    // H4 on a UTC grid, winter: Friday 15:00 to 19:00, Saturday 15:00 to 19:00, Sunday 15:00 to 19:00, New York.
    const utc = [
      "2026-01-09T20:00:00.000Z",
      "2026-01-10T20:00:00.000Z",
      "2026-01-11T20:00:00.000Z",
    ];
    expect(report(at(...utc), "H4").weekend_bars.examples).toEqual([utc[1]]);
  });
});

describe("the data-quality report's findings and rules (07 R4.4)", () => {
  it("flags zero volume, flat bars and spikes; the spike threshold is a parameter", () => {
    const bars = [
      bar("2026-01-06T00:00:00.000Z"),
      bar("2026-01-06T01:00:00.000Z", { volume: 0 }),
      bar("2026-01-06T02:00:00.000Z", { high: 100, low: 100 }),
      bar("2026-01-06T03:00:00.000Z", { high: 103, close: 103 }),
    ];
    const r = report(bars);
    expect(r.zero_volume.examples).toEqual(["2026-01-06T01:00:00.000Z"]);
    expect(r.flat_bars.examples).toEqual(["2026-01-06T02:00:00.000Z"]);
    expect(r.spikes.examples.map((s) => s.t)).toEqual(["2026-01-06T03:00:00.000Z"]);
    expect(report(bars, "H1", { ...goldRules("H1"), spikeMove: 0.05 }).spikes.count).toBe(0);
  });

  it("states its rules as gold's, and lists at most `examples` of a finding while counting all", () => {
    const rules = { ...goldRules("H1"), examples: 1 };
    const r = report(at(...WEEKEND), "H1", rules);
    expect(r.rules.market).toMatch(/^gold \(XAU\/USD\) on OANDA's grid, aligned to 17:00 New York/);
    expect({ ...r.rules, market: "gold" }).toEqual({
      market: "gold",
      clock: "America/New_York",
      weekend: "Fri 17:00 to Sun 17:00",
      daily_break: "17:00 to 18:00",
      spike_move: 0.02,
      examples: 1,
    });
    expect(r.weekend_bars).toEqual({ count: 3, examples: [WEEKEND[1]] });
  });

  it("has no default rules: the caller names whose market they are", () => {
    const series = {
      ticker: "XAU/USD",
      timeframe: "H1",
      price: "mid",
      bars: at(...WEEKEND),
    } as const;
    // @ts-expect-error -- `rules` is required; the strict typecheck fails here if it becomes optional again.
    expect(() => qualityReport(series, PIN)).toThrow(TypeError);
  });

  it("is the same under any host zone (07 R3.1)", () => {
    // Each host zone with the offset `getTimezoneOffset` gives on 1 January 2026, to show the switch took effect.
    const zones = [
      ["UTC", 0],
      ["Asia/Kathmandu", -345],
      ["America/Los_Angeles", 480],
    ] as const;
    const saved = process.env.TZ;
    try {
      const texts = zones.map(([zone, offset]) => {
        process.env.TZ = zone;
        expect(new Date(Date.parse("2026-01-01T12:00:00Z")).getTimezoneOffset()).toBe(offset);
        return JSON.stringify(report(at(...WEEKEND, ...SUMMER)));
      });
      expect(new Set(texts).size).toBe(1);
    } finally {
      if (saved === undefined) delete process.env.TZ;
      else process.env.TZ = saved;
    }
  });
});
