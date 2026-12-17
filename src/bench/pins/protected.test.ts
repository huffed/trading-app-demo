import { existsSync, rmSync } from "node:fs";
import { join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { type Timeframe } from "../../engine/bars/bar";
import { readBarPin } from "./load";
import { manifestPathOf } from "./manifest";
import { PROTECTED_PERIODS, protectedPeriodOf } from "./protected";
import { ORIGIN, SERIES, bar, plant, tempDir } from "./testing";
import { barFileText, writeBarPin } from "./write";

const dir = tempDir();
afterAll(() => {
  rmSync(dir, { recursive: true, force: true });
});

describe("the hold-out and the locked windows never enter the repository (07 R4.3)", () => {
  it("states the audit's bounds, and applies them to every ticker", () => {
    expect(PROTECTED_PERIODS).toMatchObject({
      holdoutBefore: "2015-01-01T00:00:00.000Z",
      inSampleEnd: "2026-07-10T21:00:00.000Z",
      lockedFrom: "2026-07-12T22:00:00.000Z",
    });
    expect(protectedPeriodOf(Date.parse("2014-06-02T00:00:00.000Z"), "H1")).toMatch(
      /every ticker, until the audit rules otherwise/
    );
  });

  it.each([Number.NaN, Number.POSITIVE_INFINITY])(
    "refuses a bar whose close is not finite (%s)",
    (t) => {
      expect(protectedPeriodOf(t, "H1")).toMatch(/its close is not a finite instant/);
    }
  );

  it.each<[string, Timeframe, RegExp | undefined]>([
    ["2014-12-31T23:59:00.000Z", "M1", /opens before 2015-01-01T00:00:00\.000Z, in the hold-out/],
    ["2015-01-01T00:00:00.000Z", "M1", undefined],
    ["2026-07-10T20:30:00.000Z", "M30", undefined],
    ["2026-07-10T20:00:00.000Z", "H1", undefined],
    ["2026-07-10T21:00:00.000Z", "M1", /opens at or after 2026-07-10T21:00:00\.000Z/],
    ["2026-07-12T21:00:00.000Z", "H1", /opens at or after 2026-07-10T21:00:00\.000Z/],
    [
      "2026-07-12T21:00:00.000Z",
      "H4",
      /closes after 2026-07-12T22:00:00\.000Z, in the locked windows/,
    ],
    ["2026-07-12T21:00:00.000Z", "D", /closes after 2026-07-12T22:00:00\.000Z/],
    ["2026-07-12T22:00:00.000Z", "M1", /in the locked windows/],
    ["2026-12-14T23:00:00.000Z", "M30", /in the locked windows/],
  ])("judges a bar opening at %s on %s by the whole bar", (t, timeframe, rule) => {
    const found = protectedPeriodOf(Date.parse(t), timeframe);
    if (rule === undefined) expect(found).toBeUndefined();
    else expect(found).toMatch(rule);
  });

  it("refuses to write a protected bar, and writes nothing", () => {
    const path = join(dir, "locked.json");
    const bars = [...SERIES.bars, bar("2026-07-12T22:00:00.000Z")];
    expect(() => writeBarPin(path, { ...SERIES, bars }, ORIGIN)).toThrow(
      /bar 3 \(2026-07-12T22:00:00\.000Z\) is protected: it closes after/
    );
    expect([existsSync(path), existsSync(manifestPathOf(path))]).toEqual([false, false]);
  });

  it("refuses a bar whose timeframe label is wrong: H4 spacing labelled M30, opening Sunday 12 July 21:00 UTC", () => {
    const path = join(dir, "mislabelled.json");
    const bars = [
      bar("2026-07-10T13:00:00.000Z"),
      bar("2026-07-10T17:00:00.000Z"),
      bar("2026-07-12T21:00:00.000Z"),
    ];
    expect(() => writeBarPin(path, { ...SERIES, timeframe: "M30", bars }, ORIGIN)).toThrow(
      /bar 2 \(2026-07-12T21:00:00\.000Z\) is protected: it opens at or after 2026-07-10T21:00:00\.000Z/
    );
    expect([existsSync(path), existsSync(manifestPathOf(path))]).toEqual([false, false]);
  });

  it("refuses to read a pin that holds a protected bar, whatever its manifest says", () => {
    const path = join(dir, "holdout.json");
    const bars = [bar("2014-12-31T23:00:00.000Z"), ...SERIES.bars];
    plant(path, barFileText({ ...SERIES, bars }));
    expect(() => readBarPin(path)).toThrow(
      /bar 0 \(2014-12-31T23:00:00\.000Z\) is protected: .*hold-out/
    );
  });
});
