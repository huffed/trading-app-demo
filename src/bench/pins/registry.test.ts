import { readFileSync, rmSync } from "node:fs";
import { join, resolve } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { sha256Hex } from "./manifest";
import { PINS, barsOf, loadPin, registeredPin } from "./registry";
import { reportPathOf, reportTextOf } from "./reports";
import { ORIGIN, SERIES, tempDir } from "./testing";
import { writeBarPin, writeRawPin } from "./write";

const ROOT = resolve(__dirname, "../../..");
const WRONG = "0".repeat(64);
// Loading the four gold pins (25 MB of JSON) and computing their reports takes about 1 s; the margin is for slow runners.
const SLOW = 60_000;

describe("the pin registry (07 R4.1, R4.4)", () => {
  it("has one entry per id", () => {
    expect(new Set(PINS.map((p) => p.id)).size).toBe(PINS.length);
  });

  it(
    "loads and hash-checks every registered pin",
    () => {
      for (const pin of PINS) {
        const loaded = loadPin(pin, ROOT);
        expect(loaded.pin).toBe(pin);
        expect(sha256Hex(readFileSync(join(ROOT, pin.path)))).toBe(pin.sha256);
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

  it("refuses an older pin whose bytes are not the registered ones, and an unknown id", () => {
    const daily = registeredPin("xau-usd-d-oanda-2026-07-09");
    expect(() => loadPin({ ...daily, sha256: WRONG }, ROOT)).toThrow(/is not the registered 0{64}/);
    expect(() => registeredPin("xau-usd-w")).toThrow(/xau-usd-w: is not in the registry/);
  });
});

describe("a registered pin in the new format (pins written to a temporary folder)", () => {
  const root = tempDir();
  afterAll(() => {
    rmSync(root, { recursive: true, force: true });
  });
  const bars = writeBarPin(join(root, "bars.json"), SERIES, ORIGIN).manifest;
  const raw = writeRawPin(join(root, "raw.bin"), Buffer.from([0, 255, 10]), ORIGIN).manifest;
  const barsPin = { id: "t-bars", path: "bars.json", kind: "bars", sha256: bars.sha256 } as const;
  const rawPin = { id: "t-raw", path: "raw.bin", kind: "raw", sha256: raw.sha256 } as const;

  it("loads bars and raw bytes, and reports a raw pin as holding no bars", () => {
    expect(barsOf(barsPin, root)).toEqual(SERIES);
    expect(loadPin(rawPin, root)).toMatchObject({ kind: "raw", bytes: Buffer.from([0, 255, 10]) });
    expect(JSON.parse(reportTextOf(rawPin, root))).toMatchObject({ kind: "raw", bytes: 3 });
    expect(() => barsOf(rawPin, root)).toThrow(/t-raw: is a raw pin, not bars/);
  });

  it("refuses a pin whose file and manifest agree but are not the registered bytes", () => {
    expect(() => loadPin({ ...barsPin, sha256: WRONG }, root)).toThrow(
      /is not the registered 0{64}/
    );
    expect(() => loadPin({ ...rawPin, sha256: WRONG }, root)).toThrow(
      /is not the registered 0{64}/
    );
  });
});
