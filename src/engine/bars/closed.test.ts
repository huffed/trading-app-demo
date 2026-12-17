/**
 * The look-ahead trap's proofs (07 R1.1(b), R1.2):
 * - a deliberately peeking rule fails with the trap's error, and one that does not peek runs;
 *   a warm-up read is told apart from a peek;
 * - hand-built daily bars around a daily close, in a normal week and in each kind of DST week,
 *   the 23- and 25-hour Saturday bars included: the daily bar a rule sees at 16:59, 17:00 and
 *   17:01 New York, worked out by hand;
 * - M30, H4 and D views at one now each show only their own closed bars;
 * - nothing on a view leads to a bar that has not closed, a patched Array.prototype included.
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { type Bar, type BarSeries, type Timeframe } from "./bar";
import {
  type ClosedBars,
  type ClosedSeries,
  LookAheadError,
  WarmUpError,
  closedSeries,
} from "./closed";
import { closeTime } from "./grid";

function iso(text: string): number {
  const t = Date.parse(text);
  if (Number.isNaN(t)) throw new Error(`not an ISO instant: ${text}`);
  return t;
}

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

function series(timeframe: Timeframe, opens: readonly number[]): BarSeries {
  const bars = opens.map((openTime, i): Bar => {
    const price = 100 + i;
    return {
      openTime,
      open: price,
      high: price + 1,
      low: price - 1,
      close: price + 0.5,
      volume: 1,
    };
  });
  return { ticker: "XAU/USD", timeframe, price: "mid", bars };
}

/** `count` bars back to back from `first`, each opening at the close of the one before. */
function backToBack(timeframe: Timeframe, first: string, count: number): BarSeries {
  const opens = [iso(first)];
  for (let open = iso(first); opens.length < count; opens.push(open)) {
    open = closeTime(open, timeframe);
  }
  return series(timeframe, opens);
}

const lastOpen = (view: ClosedBars): number => view.at(view.length - 1).openTime;

const PATCHED = ["slice", "map", "forEach", "filter", "find", "at", "push", "concat", "splice"];

/**
 * Runs `body` with those array methods patched, as a rule could, to record each array they are
 * called on; restores them in finally. It records by index, since push is patched too.
 */
function recordArrayCalls(body: () => void): unknown[][] {
  const seen: unknown[][] = [];
  const saved = PATCHED.map((name) => ({
    name,
    descriptor: Object.getOwnPropertyDescriptor(Array.prototype, name),
  }));
  try {
    for (const { name, descriptor } of saved) {
      const original: unknown = descriptor?.value;
      if (typeof original !== "function") throw new Error(`no Array.prototype.${name}`);
      Object.defineProperty(Array.prototype, name, {
        ...descriptor,
        value: function patched(this: unknown[], ...args: unknown[]): unknown {
          seen[seen.length] = this;
          return Reflect.apply(original, this, args);
        },
      });
    }
    body();
  } finally {
    for (const { name, descriptor } of saved) {
      if (descriptor !== undefined) Object.defineProperty(Array.prototype, name, descriptor);
    }
  }
  return seen;
}

type Rule = (h4: ClosedBars) => "long" | "none";

/** Long when the last closed bar closed above the one before it. */
const honest: Rule = (h4) => {
  if (h4.length < 2) return "none";
  const [before, last] = h4.last(2);
  return before !== undefined && last !== undefined && last.close > before.close ? "long" : "none";
};

/** The same, but it reads the bar still forming: the look-ahead the trap is for. */
const peeking: Rule = (h4) =>
  h4.at(h4.length).close > h4.at(h4.length - 1).close ? "long" : "none";

/** Peeks, and swallows the error. */
const sly: Rule = (h4) => {
  try {
    return h4.at(h4.length).close > 0 ? "long" : "none";
  } catch {
    return "none";
  }
};

/** Calls `rule` at each bar's close, as a runner would, with the view as of that instant. */
function runAtCloses(rule: Rule, source: ClosedSeries, closes: readonly number[]): string[] {
  return closes.map((now) => rule(source.asOf(now)));
}

/**
 * Twelve 4-hour bars from Sunday 11 January 2026 17:00 EST (22:00, 02:00, 06:00 ... UTC), and
 * their closes. Built inside each test, so under the host zone the test names.
 */
function twelveH4(): { readonly source: ClosedSeries; readonly closes: number[] } {
  const h4 = backToBack("H4", "2026-01-11T22:00Z", 12);
  return { source: closedSeries(h4), closes: h4.bars.map((b) => closeTime(b.openTime, "H4")) };
}

describe.each(HOST_ZONES)("R1.1(b): the look-ahead trap, host zone %s", (zone, offset) => {
  underHostZone(zone, offset);

  it("lets a rule that reads only closed bars run at every close", () => {
    const { source, closes } = twelveH4();
    expect(runAtCloses(honest, source, closes)).toEqual([
      "none",
      ...Array<string>(11).fill("long"),
    ]);
    expect(source.refusedReads()).toBe(0);
  });

  it("fails a peeking rule with the trap's error, naming the bar's close and now", () => {
    const { source, closes } = twelveH4();
    expect(() => runAtCloses(peeking, source, closes)).toThrow(LookAheadError);
    expect(() => runAtCloses(peeking, source, closes)).toThrow(
      "closed: XAU/USD H4: bar 1 closes at 2026-01-12T06:00:00.000Z, and now is 2026-01-12T02:00:00.000Z"
    );
  });

  it("still catches a peeking rule that swallows the error", () => {
    const { source, closes } = twelveH4();
    expect(runAtCloses(sly, source, closes)).toHaveLength(12);
    expect(source.refusedReads()).toBe(12);
  });

  it("refuses every other read outside the closed bars, unlike an array", () => {
    const view = twelveH4().source.asOf(iso("2026-01-12T06:00Z"));
    expect(view.length).toBe(2);
    for (const read of [() => view.at(1.5), () => view.at(99), () => view.last(-1)]) {
      expect(read).toThrow(LookAheadError);
    }
    expect(() => view.at(-1)).toThrow(WarmUpError);
    expect(() => view.last(3)).toThrow(/index -1 is before the first bar/);
    expect(view.last(0)).toEqual([]);
  });

  it("tells a warm-up read from a peek, and counts each apart (only a peek voids a run)", () => {
    const { source } = twelveH4();
    const view = source.asOf(iso("2026-01-12T06:00Z")); // two bars closed
    expect(() => view.last(20)).toThrow(WarmUpError);
    expect(() => view.last(20)).not.toThrow(LookAheadError);
    expect(() => view.at(-1)).toThrow(WarmUpError);
    expect([source.warmUpReads(), source.refusedReads()]).toEqual([3, 0]);
    expect(() => view.at(2)).toThrow(LookAheadError);
    expect(() => view.at(2)).not.toThrow(WarmUpError);
    expect([source.warmUpReads(), source.refusedReads()]).toEqual([3, 2]);
  });
});

// Worked by hand. Each week: the daily bars' opens in UTC (the one before, the one closing, then
// the next), and what a rule sees at 16:59, 17:00 and 17:01 New York on the closing day, in UTC.
// New York is UTC-5 in winter (17:00 is 22:00 UTC) and UTC-4 in summer (21:00 UTC). 2026: the US
// goes forward on 8 March and back on 1 November; Europe on 29 March and back on 25 October. The
// Saturday bars are grid bars the data never has, built to put the 23- and 25-hour bars (the
// model's answer, unverified by the data: grid.ts) under the trap.
const WEEKS = [
  {
    week: "a normal winter week: Tuesday 13 January",
    opens: ["2026-01-11T22:00Z", "2026-01-12T22:00Z", "2026-01-13T22:00Z"],
    at: ["2026-01-13T21:59Z", "2026-01-13T22:00Z", "2026-01-13T22:01Z"],
    sees: ["2026-01-11T22:00Z", "2026-01-12T22:00Z", "2026-01-12T22:00Z"],
  },
  {
    week: "Friday 16 January: Friday's bar closes at 17:00, then the weekend",
    opens: ["2026-01-14T22:00Z", "2026-01-15T22:00Z", "2026-01-18T22:00Z"],
    at: ["2026-01-16T21:59Z", "2026-01-16T22:00Z", "2026-01-16T22:01Z"],
    sees: ["2026-01-14T22:00Z", "2026-01-15T22:00Z", "2026-01-15T22:00Z"],
  },
  {
    week: "the US spring change: Monday 9 March, Thursday's bar then Sunday 17:00 EDT's",
    opens: ["2026-03-05T22:00Z", "2026-03-08T21:00Z", "2026-03-09T21:00Z"],
    at: ["2026-03-09T20:59Z", "2026-03-09T21:00Z", "2026-03-09T21:01Z"],
    sees: ["2026-03-05T22:00Z", "2026-03-08T21:00Z", "2026-03-08T21:00Z"],
  },
  {
    // Saturday 17:00 EST (22:00 UTC) to Sunday 17:00 EDT (21:00 UTC): 23 hours.
    week: "the US spring change: Sunday 8 March, Saturday's 23-hour bar closes at 17:00 EDT",
    opens: ["2026-03-05T22:00Z", "2026-03-07T22:00Z", "2026-03-08T21:00Z"],
    at: ["2026-03-08T20:59Z", "2026-03-08T21:00Z", "2026-03-08T21:01Z"],
    sees: ["2026-03-05T22:00Z", "2026-03-07T22:00Z", "2026-03-07T22:00Z"],
  },
  {
    week: "the spring split, Europe not yet changed: Wednesday 18 March",
    opens: ["2026-03-16T21:00Z", "2026-03-17T21:00Z", "2026-03-18T21:00Z"],
    at: ["2026-03-18T20:59Z", "2026-03-18T21:00Z", "2026-03-18T21:01Z"],
    sees: ["2026-03-16T21:00Z", "2026-03-17T21:00Z", "2026-03-17T21:00Z"],
  },
  {
    week: "a normal summer week: Wednesday 15 July",
    opens: ["2026-07-13T21:00Z", "2026-07-14T21:00Z", "2026-07-15T21:00Z"],
    at: ["2026-07-15T20:59Z", "2026-07-15T21:00Z", "2026-07-15T21:01Z"],
    sees: ["2026-07-13T21:00Z", "2026-07-14T21:00Z", "2026-07-14T21:00Z"],
  },
  {
    week: "the autumn split, Europe already changed back: Wednesday 28 October",
    opens: ["2026-10-26T21:00Z", "2026-10-27T21:00Z", "2026-10-28T21:00Z"],
    at: ["2026-10-28T20:59Z", "2026-10-28T21:00Z", "2026-10-28T21:01Z"],
    sees: ["2026-10-26T21:00Z", "2026-10-27T21:00Z", "2026-10-27T21:00Z"],
  },
  {
    week: "the US autumn change: Monday 2 November, Thursday's bar then Sunday 17:00 EST's",
    opens: ["2026-10-29T21:00Z", "2026-11-01T22:00Z", "2026-11-02T22:00Z"],
    at: ["2026-11-02T21:59Z", "2026-11-02T22:00Z", "2026-11-02T22:01Z"],
    sees: ["2026-10-29T21:00Z", "2026-11-01T22:00Z", "2026-11-01T22:00Z"],
  },
  {
    // Saturday 17:00 EDT (21:00 UTC) to Sunday 17:00 EST (22:00 UTC): 25 hours. A 24-hour bar
    // would have closed at 21:00 UTC and been seen at 16:59.
    week: "the US autumn change: Sunday 1 November, Saturday's 25-hour bar closes at 17:00 EST",
    opens: ["2026-10-29T21:00Z", "2026-10-31T21:00Z", "2026-11-01T22:00Z"],
    at: ["2026-11-01T21:59Z", "2026-11-01T22:00Z", "2026-11-01T22:01Z"],
    sees: ["2026-10-29T21:00Z", "2026-10-31T21:00Z", "2026-10-31T21:00Z"],
  },
] as const;

describe.each(HOST_ZONES)(
  "R1.2: the daily bar seen around 17:00 New York, host zone %s",
  (zone, offset) => {
    underHostZone(zone, offset);

    it.each(WEEKS)("$week", ({ opens, at, sees }) => {
      const daily = closedSeries(series("D", opens.map(iso)));
      const views = at.map((now) => daily.asOf(iso(now)));
      expect(views.map(lastOpen)).toEqual(sees.map(iso));
      expect(views.map((v) => v.length)).toEqual([1, 2, 2]);
      // At 16:59 the bar closing at 17:00 is still forming: reading it is refused, by name.
      const [atFiveToFive] = views;
      expect(() => atFiveToFive?.at(1)).toThrow(LookAheadError);
      expect(() => atFiveToFive?.at(1)).toThrow(`closes at ${new Date(iso(at[1])).toISOString()}`);
    });
  }
);

describe.each(HOST_ZONES)("several timeframes at one now, host zone %s", (zone, offset) => {
  underHostZone(zone, offset);

  // [now, then the last bar each view shows: M30, H4, D], by hand. 18:00 UTC is 13:00 EST, an
  // M30 and an H4 close but not a daily one; 22:00 UTC is 17:00 EST, a close of all three.
  it.each([
    ["2026-01-13T17:59Z", "2026-01-13T17:00Z", "2026-01-13T10:00Z", "2026-01-11T22:00Z"],
    ["2026-01-13T18:00Z", "2026-01-13T17:30Z", "2026-01-13T14:00Z", "2026-01-11T22:00Z"],
    ["2026-01-13T22:00Z", "2026-01-13T21:30Z", "2026-01-13T18:00Z", "2026-01-12T22:00Z"],
  ])("as of %s each shows only its own closed bars", (now, lastM30, lastH4, lastDaily) => {
    const all = [
      closedSeries(backToBack("M30", "2026-01-13T12:00Z", 24)),
      closedSeries(backToBack("H4", "2026-01-11T22:00Z", 13)),
      closedSeries(backToBack("D", "2026-01-11T22:00Z", 3)),
    ];
    const views = all.map((s) => s.asOf(iso(now)));
    expect(views.map(lastOpen)).toEqual([lastM30, lastH4, lastDaily].map(iso));
    for (const view of views) expect(() => view.at(view.length)).toThrow(LookAheadError);
  });
});

describe.each(HOST_ZONES)("what a view exposes, host zone %s", (zone, offset) => {
  underHostZone(zone, offset);
  const viewAtSix = (): ClosedBars => twelveH4().source.asOf(iso("2026-01-12T06:00Z"));

  it("has no member but the length, the indexed read and the last-k read, beside its labels", () => {
    const view = viewAtSix();
    // A key added to ClosedBars fails to compile here until it is listed.
    const keys: Record<keyof ClosedBars, true> = {
      ticker: true,
      timeframe: true,
      price: true,
      now: true,
      length: true,
      at: true,
      last: true,
    };
    expect(Object.keys(view).sort()).toEqual(Object.keys(keys).sort());
    expect(JSON.stringify(view)).toBe(
      `{"ticker":"XAU/USD","timeframe":"H4","price":"mid","now":${String(iso("2026-01-12T06:00Z"))},"length":2}`
    );
  });

  it("cannot be widened, and hands out frozen copies", () => {
    const view = viewAtSix();
    expect(Reflect.set(view, "length", 6)).toBe(false);
    expect(view.length).toBe(2);
    const lastTwo = view.last(2);
    expect(Object.isFrozen(view) && Object.isFrozen(lastTwo) && Object.isFrozen(view.at(0))).toBe(
      true
    );
    expect(Reflect.set(lastTwo, 2, view.at(0))).toBe(false);
    expect(lastTwo).toHaveLength(2);
  });

  it("calls no method of an array that holds bars, so a patched Array.prototype learns nothing", () => {
    const raw = backToBack("H4", "2026-01-11T22:00Z", 12);
    let read: readonly Bar[] = [];
    const seen = recordArrayCalls(() => {
      const view = closedSeries(raw).asOf(iso("2026-01-12T06:00Z")); // bars 0 and 1 closed
      read = view.last(2);
      view.at(1);
    });
    const holdsBar = (array: unknown[]): boolean =>
      array.some((item) => typeof item === "object" && item !== null && "openTime" in item);
    expect(seen.filter(holdsBar)).toEqual([]);
    expect(read.map((b) => b.openTime)).toEqual([raw.bars[0]?.openTime, raw.bars[1]?.openTime]);
  });

  it("refuses a malformed bar (07 R2.8), a series off the grid, or bars that overlap", () => {
    const openTime = iso("2026-01-12T22:00Z");
    const malformed: BarSeries = {
      ...series("D", [openTime]),
      bars: [{ openTime, open: 10, high: 9, low: 8, close: 9.5, volume: 1 }],
    };
    expect(() => closedSeries(malformed)).toThrow(
      "closed: XAU/USD D bar 0: high is below the open or the close"
    );
    expect(() => closedSeries(series("H4", [iso("2026-01-13T07:00Z")]))).toThrow(
      /closed: XAU\/USD H4 bar 0: opens at 02:00 New York/
    );
    const twice = series("D", [iso("2026-01-12T22:00Z"), iso("2026-01-12T22:00Z")]);
    expect(() => closedSeries(twice)).toThrow(
      "bar 1 opens at 2026-01-12T22:00:00.000Z, before bar 0 closes"
    );
    expect(() => twelveH4().source.asOf(Number.NaN)).toThrow(/now is not an instant/);
  });
});
