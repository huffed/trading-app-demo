import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { join, relative, resolve, sep } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { manifestPathOf, sha256Hex } from "./manifest";
import { protectedPeriodOf } from "./protected";
import {
  type BarsEntry,
  PINS,
  type RawEntry,
  type RegisteredPin,
  barsOf,
  checkRegistry,
  loadPin,
  registeredPin,
} from "./registry";
import { reportPathOf, reportTextOf } from "./reports";
import { ORIGIN, SERIES, bar, plantRaw, tempDir } from "./testing";
import { writeBarPin } from "./write";

const ROOT = resolve(__dirname, "../../..");
const WRONG = "0".repeat(64);
// Loading the four gold pins (25 MB of JSON) and computing their reports takes about 1 s; the margin is for slow runners.
const SLOW = 60_000;

function filesUnder(dir: string): string[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    return entry.isDirectory() ? filesUnder(path) : [path];
  });
}

/** Files in data/pins and data/quality that are not a registered pin, its manifest (bar pins only) or its report. */
function strayFiles(root: string, pins: readonly RegisteredPin[]): string[] {
  const allowed = new Set(
    pins.flatMap((pin) => [
      pin.path,
      ...(pin.kind === "bars" ? [manifestPathOf(pin.path)] : []),
      reportPathOf(pin),
    ])
  );
  return ["data/pins", "data/quality"]
    .flatMap((dir) => filesUnder(join(root, dir)))
    .map((file) => relative(root, file).split(sep).join("/"))
    .filter((file) => !allowed.has(file));
}

describe("the pin registry (07 R4.1, R4.3, R4.4)", () => {
  it("holds the four gold pins", () => {
    expect(PINS.map((p) => p.id)).toEqual([
      "xau-usd-d-oanda-2026-07-09",
      "xau-usd-h4-oanda-2026-07-09",
      "xau-usd-h1-oanda-2026-07-11",
      "xau-usd-m30-oanda-2026-07-11",
    ]);
  });

  it(
    "loads and hash-checks every registered pin, and its bars lie wholly outside the protected periods",
    () => {
      for (const pin of PINS) {
        const { file } = loadPin(pin, ROOT);
        expect(sha256Hex(readFileSync(join(ROOT, pin.path)))).toBe(pin.sha256);
        const inside = file.bars.filter((b) => protectedPeriodOf(b.openTime, file.timeframe));
        expect(inside).toEqual([]);
        expect(barsOf(pin, ROOT).bars).toHaveLength(file.bars.length);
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

  it("holds no file in data/pins or data/quality that is not a registered pin, its manifest or its report", () => {
    expect(strayFiles(ROOT, PINS)).toEqual([]);
    const root = tempDir();
    try {
      mkdirSync(join(root, "data", "pins"), { recursive: true });
      const files = [
        "dropped.json",
        "b.json",
        "b.json.manifest.json",
        "l.json",
        "l.json.manifest.json",
      ];
      for (const name of files) writeFileSync(join(root, "data", "pins", name), "{}");
      const [first] = PINS;
      if (first?.kind !== "legacy-bars") throw new Error("the first pin is in the older format");
      const pins: RegisteredPin[] = [
        { ...first, kind: "bars", id: "b", path: "data/pins/b.json", manifestSha256: WRONG },
        { ...first, id: "l", path: "data/pins/l.json" },
      ];
      // Only a bar pin has a manifest beside it; one beside an older-format pin is stray.
      expect(strayFiles(root, pins)).toEqual([
        "data/pins/dropped.json",
        "data/pins/l.json.manifest.json",
      ]);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  it("refuses an older pin that is not the registered bytes or series, and an unknown id", () => {
    const daily = registeredPin("xau-usd-d-oanda-2026-07-09");
    expect(() => loadPin({ ...daily, sha256: WRONG }, ROOT)).toThrow(/is not the registered 0{64}/);
    if (daily.kind !== "legacy-bars") throw new Error("the D pin is in the older format");
    const asH4 = { ...daily, series: { ...daily.series, timeframe: "H4" as const } };
    expect(() => loadPin(asH4, ROOT)).toThrow(/timeframe is D, the registry says H4/);
    expect(() => registeredPin("xau-usd-w")).toThrow(/xau-usd-w: is not in the registry/);
  });
});

describe("the registry's own rules (07 R4.3)", () => {
  const root = tempDir();
  afterAll(() => {
    rmSync(root, { recursive: true, force: true });
  });
  plantRaw(join(root, "raw.bin"), Buffer.from([0, 255, 10]));
  const rawPin: RawEntry = {
    id: "t-raw",
    path: "raw.bin",
    kind: "raw",
    sha256: sha256Hex(Buffer.from([0, 255, 10])),
    manifestSha256: sha256Hex(readFileSync(manifestPathOf(join(root, "raw.bin")))),
  };
  const RAW = /t-raw: is a raw pin, not registered: .* raw pins wait for B11's protected store/;

  it("refuses a registry that holds a raw pin, and a raw entry passed to the loader", () => {
    expect(() => checkRegistry([...PINS, rawPin])).toThrow(RAW);
    expect(() => loadPin(rawPin, root)).toThrow(RAW);
  });

  it("refuses a raw entry's report itself, before loadPin would, with nothing read", () => {
    const nowhere = { ...rawPin, path: "nowhere.bin" };
    expect(() => reportTextOf(nowhere, root)).toThrow(
      /t-raw: has no quality report: it is a raw pin; .* raw pins wait for B11's protected store/
    );
  });

  it("refuses a registry that repeats an id, a path or a hash", () => {
    const [first] = PINS;
    if (first === undefined) throw new Error("the registry is empty");
    expect(checkRegistry(PINS)).toBe(PINS);
    const twins = [
      ["id", { ...first, path: "twin.json", sha256: WRONG }],
      ["path", { ...first, id: "twin", sha256: WRONG }],
      ["sha256", { ...first, id: "twin", path: "twin.json" }],
    ] as const;
    for (const [key, twin] of twins) {
      expect(() => checkRegistry([...PINS, twin])).toThrow(`repeats the ${key} of another`);
    }
  });
});

describe("a registered pin in the new format (pins written to a temporary folder)", () => {
  const root = tempDir();
  afterAll(() => {
    rmSync(root, { recursive: true, force: true });
  });
  const entry = (id: string, path: string, ticker = "XAU/USD"): BarsEntry => ({
    id,
    path,
    kind: "bars",
    sha256: sha256Hex(readFileSync(join(root, path))),
    manifestSha256: sha256Hex(readFileSync(manifestPathOf(join(root, path)))),
    series: { ticker, timeframe: "H1", price: "mid" },
  });
  writeBarPin(join(root, "bars.json"), SERIES, ORIGIN);
  writeBarPin(join(root, "eur.json"), { ...SERIES, ticker: "EUR/USD" }, ORIGIN);
  // One step of the timeframe (the label check), then a step back.
  const back = ["2026-01-06T00:00", "2026-01-06T01:00", "2026-01-06T00:30"].map((t) =>
    bar(`${t}:00.000Z`)
  );
  writeBarPin(join(root, "back.json"), { ...SERIES, bars: back }, ORIGIN);
  const barsPin = entry("t-bars", "bars.json");

  it("loads bars as a series, and refuses a registered pin whose bars step back", () => {
    expect(barsOf(barsPin, root)).toEqual(SERIES);
    const backPin = entry("t-back", "back.json");
    expect(loadPin(backPin, root).file.bars).toEqual(back);
    expect(() => barsOf(backPin, root)).toThrow(
      /bar 2 \(2026-01-06T00:30:00\.000Z\) does not open after bar 1/
    );
  });

  it("refuses a pin or a manifest that is not the registered bytes", () => {
    expect(() => loadPin({ ...barsPin, sha256: WRONG }, root)).toThrow(
      /manifest's sha256 .* is not the registered 0{64}/
    );
    expect(() => loadPin({ ...barsPin, manifestSha256: WRONG }, root)).toThrow(
      /manifest's own sha256 .* is not the registered 0{64}/
    );
  });

  it("refuses a ticker other than the registered one, and reports on gold only", () => {
    expect(() => loadPin(entry("t-eur", "eur.json"), root)).toThrow(
      /ticker is EUR\/USD, the registry says XAU\/USD/
    );
    expect(() => reportTextOf(entry("t-eur", "eur.json", "EUR/USD"), root)).toThrow(
      /t-eur: has no quality rules for EUR\/USD yet/
    );
  });
});
