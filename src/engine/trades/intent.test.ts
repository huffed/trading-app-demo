/**
 * The intents (07 R1.1, R1.3): what a rule may emit, and what is refused.
 * Every value is a test value, none of them a venue's figure.
 */
import { describe, expect, it } from "vitest";
import {
  type BarRef,
  type EntryIntent,
  type ExitIntent,
  barRefProblem,
  entryIntentProblem,
  exitIntentProblem,
  intentProblem,
} from "./intent";

// Wednesday 14 May 2025, 05:00 New York (EDT, UTC−4): an H4 bar on OANDA's grid.
const H4_0500_NY = Date.parse("2025-05-14T09:00:00Z");

const long: EntryIntent = {
  kind: "enter",
  ticker: "XAU/USD",
  side: "long",
  decision: { openTime: H4_0500_NY, timeframe: "H4" },
  stop: 2333.7,
  target: 2370.3,
  timeExit: { kind: "bars", bars: 7 },
  riskPercent: 0.6,
};

const short: EntryIntent = {
  kind: "enter",
  ticker: "XAU/USD",
  side: "short",
  decision: { openTime: H4_0500_NY, timeframe: "H4" },
  stop: 2353.3,
  target: 2321.1,
  riskPercent: 0.6,
};

const exit: ExitIntent = {
  kind: "exit",
  ticker: "XAU/USD",
  decision: { openTime: H4_0500_NY, timeframe: "H4" },
};

describe("an entry intent", () => {
  it("is taken long or short, and with no target or time exit", () => {
    expect(entryIntentProblem(long)).toBeUndefined();
    expect(entryIntentProblem(short)).toBeUndefined();
    const bare: EntryIntent = {
      kind: "enter",
      ticker: "XAU/USD",
      side: "long",
      decision: long.decision,
      stop: 2333.7,
      riskPercent: 0.6,
    };
    expect(entryIntentProblem(bare)).toBeUndefined();
  });

  it("takes a risk of exactly 100 %, the top of the range", () => {
    expect(entryIntentProblem({ ...long, riskPercent: 100 })).toBeUndefined();
  });

  it.each([
    ["an empty ticker", { ...long, ticker: " " }, /ticker is empty/],
    // 06:00 New York is not an H4 open (01, 05, 09, 13, 17, 21).
    [
      "a decision bar off the grid",
      { ...long, decision: { openTime: Date.parse("2025-05-14T10:00:00Z"), timeframe: "H4" } },
      /off the grid/,
    ],
    ["a stop that is not a number", { ...long, stop: Number.NaN }, /stop NaN/],
    ["a zero stop", { ...long, stop: 0 }, /stop 0 is not a positive/],
    ["a long's target below its stop", { ...long, target: 2330.1 }, /long's target must be above/],
    ["a long's target at its stop", { ...long, target: 2333.7 }, /long's target must be above/],
    [
      "a short's target above its stop",
      { ...short, target: 2360.9 },
      /short's target must be below/,
    ],
    ["an infinite target", { ...long, target: Number.POSITIVE_INFINITY }, /target Infinity/],
    ["a time exit of 0 bars", { ...long, timeExit: { kind: "bars", bars: 0 } }, /0 bars/],
    ["a time exit of 2.5 bars", { ...long, timeExit: { kind: "bars", bars: 2.5 } }, /2\.5 bars/],
    ["a risk of 0 %", { ...long, riskPercent: 0 }, /risk 0 %/],
    ["a negative risk", { ...long, riskPercent: -0.6 }, /risk -0\.6 %/],
    ["a risk above 100 %", { ...long, riskPercent: 100.5 }, /risk 100\.5 %/],
    ["a risk that is not a number", { ...long, riskPercent: Number.NaN }, /risk NaN %/],
  ] satisfies [string, EntryIntent, RegExp][])("refuses %s", (_, intent, problem) => {
    expect(entryIntentProblem(intent)).toMatch(problem);
    expect(intentProblem(intent)).toMatch(problem);
  });
});

describe("an exit intent", () => {
  it("names a ticker and a decision bar on the grid", () => {
    expect(exitIntentProblem(exit)).toBeUndefined();
    expect(intentProblem(exit)).toBeUndefined();
  });

  it("refuses an empty ticker and a decision bar off the grid", () => {
    expect(intentProblem({ ...exit, ticker: "" })).toMatch(/ticker is empty/);
    const offGrid = { openTime: H4_0500_NY + 60_000, timeframe: "H4" } as const;
    expect(intentProblem({ ...exit, decision: offGrid })).toMatch(/off the grid/);
  });
});

// An intent as an untyped row would carry it: through JSON, with no type to stop a bad field.
function untypedEntry(value: object): EntryIntent {
  return JSON.parse(JSON.stringify(value)) as EntryIntent;
}

function untypedExit(value: object): ExitIntent {
  return JSON.parse(JSON.stringify(value)) as ExitIntent;
}

describe("values from outside the types, as an untyped row would carry them", () => {
  it("refuses a side that is neither long nor short, rather than reading it as a short", () => {
    const sideways = untypedEntry({ ...short, side: "sideways" });
    expect(entryIntentProblem(sideways)).toMatch(/side "sideways" is not long or short/);
  });

  it("refuses a timeframe the grid does not know, rather than throwing", () => {
    const decision = { openTime: H4_0500_NY, timeframe: "H3" };
    expect(() => entryIntentProblem(untypedEntry({ ...long, decision }))).not.toThrow();
    expect(entryIntentProblem(untypedEntry({ ...long, decision }))).toMatch(
      /timeframe "H3" is not one the grid knows/
    );
    expect(exitIntentProblem(untypedExit({ ...exit, decision }))).toMatch(/"H3"/);
  });

  it("refuses a bar outside the wall clock's years 1900 to 2199, rather than throwing", () => {
    // Inside a Date's range (±8.64e15 ms), but outside the years zoned.ts reads: an H4 bar on
    // Friday 3 January 2200 and a D bar on Friday 3 January 1890, each at 22:00Z.
    const h4In2200: BarRef = { openTime: Date.UTC(2200, 0, 3, 22), timeframe: "H4" };
    const dIn1890: BarRef = { openTime: Date.UTC(1890, 0, 3, 22), timeframe: "D" };
    for (const bar of [h4In2200, dIn1890]) {
      expect(() => barRefProblem(bar)).not.toThrow();
      expect(barRefProblem(bar)).toMatch(/not a wall time/);
    }
    expect(entryIntentProblem({ ...long, decision: h4In2200 })).toMatch(/not a wall time/);
  });

  it("refuses an intent kind and a time-exit kind it does not know", () => {
    expect(intentProblem(untypedEntry({ ...long, kind: "modify" }))).toMatch(
      /kind "modify" is not enter or exit/
    );
    const wall = { kind: "wall", bars: 7 };
    expect(entryIntentProblem(untypedEntry({ ...long, timeExit: wall }))).toMatch(
      /time exit's kind "wall"/
    );
  });
});
