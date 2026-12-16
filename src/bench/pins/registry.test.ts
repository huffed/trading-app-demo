import { readFileSync, rmSync } from "node:fs";
import { join, resolve } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { manifestPathOf, sha256Hex } from "./manifest";
import { protectedPeriodOf } from "./protected";
import { type BarsEntry, PINS, type RawEntry, barsOf, loadPin, registeredPin } from "./registry";
import { reportPathOf, reportTextOf } from "./reports";
import { ORIGIN, SERIES, tempDir } from "./testing";
import { writeBarPin, writeRawPin } from "./write";

const ROOT = resolve(__dirname, "../../..");
const WRONG = "0".repeat(64);
// Loading the four gold pins (25 MB of JSON) and computing their reports takes about 1 s; the margin is for slow runners.
const SLOW = 60_000;

describe("the pin registry (07 R4.1, R4.3, R4.4)", () => {
  it("holds the four gold pins, each id, path and hash once", () => {
    expect(PINS.map((p) => p.id)).toEqual([
      "xau-usd-d-oanda-2026-07-09",
      "xau-usd-h4-oanda-2026-07-09",
      "xau-usd-h1-oanda-2026-07-11",
      "xau-usd-m30-oanda-2026-07-11",
    ]);
    for (const key of ["id", "path", "sha256"] as const) {
      expect(new Set(PINS.map((p) => p[key])).size).toBe(PINS.length);
    }
  });

  it(
    "loads and hash-checks every registered pin, and its bars lie wholly outside the protected periods",
    () => {
      for (const pin of PINS) {
        const loaded = loadPin(pin, ROOT);
        expect(sha256Hex(readFileSync(join(ROOT, pin.path)))).toBe(pin.sha256);
        if (loaded.kind !== "bars") continue;
        const tf = loaded.file.timeframe;
        const inside = loaded.file.bars.filter((b) => protectedPeriodOf(b.openTime, tf));
        expect(inside).toEqual([]);
        expect(barsOf(pin, ROOT).bars).toHaveLength(loaded.file.bars.length);
      }
    },
    SLOW
  );

  it(
    "holds a committed quality report for every pin, equal byte for byte to the recomputed one",
    () => {
      for (const pin of PINS) {
        const committed = readFileSync(join(ROOT, reportPathOf(pin)), "utf8");
        expect(committed, `${reportPathOf(pin)} is stale: run make bench-quality`).toBe(
          reportTextOf(pin, ROOT)
        );
      }
    },
    SLOW
  );

  it("refuses an older pin that is not the registered bytes or series, and an unknown id", () => {
    const daily = registeredPin("xau-usd-d-oanda-2026-07-09");
    expect(() => loadPin({ ...daily, sha256: WRONG }, ROOT)).toThrow(/is not the registered 0{64}/);
    if (daily.kind !== "legacy-bars") throw new Error("the D pin is in the older format");
    const asH4 = { ...daily, series: { ...daily.series, timeframe: "H4" as const } };
    expect(() => loadPin(asH4, ROOT)).toThrow(/timeframe is D, the registry says H4/);
    expect(() => registeredPin("xau-usd-w")).toThrow(/xau-usd-w: is not in the registry/);
  });
});

describe("a registered pin in the new format (pins written to a temporary folder)", () => {
  const root = tempDir();
  afterAll(() => {
    rmSync(root, { recursive: true, force: true });
  });
  const manifestSha = (path: string): string =>
    sha256Hex(readFileSync(manifestPathOf(join(root, path))));
  const bars = writeBarPin(join(root, "bars.json"), SERIES, ORIGIN).manifest;
  const raw = writeRawPin(join(root, "raw.bin"), Buffer.from([0, 255, 10]), ORIGIN).manifest;
  const eur = writeBarPin(join(root, "eur.json"), { ...SERIES, ticker: "EUR/USD" }, ORIGIN);
  const entry = (id: string, path: string, sha256: string): BarsEntry => ({
    id,
    path,
    kind: "bars",
    sha256,
    manifestSha256: manifestSha(path),
    series: { ticker: "XAU/USD", timeframe: "H1", price: "mid" },
  });
  const barsPin = entry("t-bars", "bars.json", bars.sha256);
  const rawPin: RawEntry = {
    id: "t-raw",
    path: "raw.bin",
    kind: "raw",
    sha256: raw.sha256,
    manifestSha256: manifestSha("raw.bin"),
  };

  it("loads bars and raw bytes, and reports a raw pin as holding no bars", () => {
    expect(barsOf(barsPin, root)).toEqual(SERIES);
    expect(loadPin(rawPin, root)).toMatchObject({ kind: "raw", bytes: Buffer.from([0, 255, 10]) });
    expect(JSON.parse(reportTextOf(rawPin, root))).toMatchObject({ kind: "raw", bytes: 3 });
    expect(() => barsOf(rawPin, root)).toThrow(/t-raw: is a raw pin, not bars/);
  });

  it("refuses a pin or a manifest that is not the registered bytes", () => {
    for (const pin of [barsPin, rawPin]) {
      expect(() => loadPin({ ...pin, sha256: WRONG }, root)).toThrow(
        /manifest's sha256 .* is not the registered 0{64}/
      );
      expect(() => loadPin({ ...pin, manifestSha256: WRONG }, root)).toThrow(
        /manifest's own sha256 .* is not the registered 0{64}/
      );
    }
  });

  it("refuses a ticker other than the registered one, and reports on gold only", () => {
    const eurAsGold = entry("t-eur", "eur.json", eur.manifest.sha256);
    expect(() => loadPin(eurAsGold, root)).toThrow(
      /ticker is EUR\/USD, the registry says XAU\/USD/
    );
    const eurPin = { ...eurAsGold, series: { ...eurAsGold.series, ticker: "EUR/USD" } };
    expect(() => reportTextOf(eurPin, root)).toThrow(
      /t-eur: has no quality rules for EUR\/USD yet/
    );
  });
});
