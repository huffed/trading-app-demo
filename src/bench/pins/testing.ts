/**
 * Fixtures for the pin tests: a temporary folder, a small series, and a way to
 * plant a pin whose manifest matches its bytes but whose content the writer
 * would refuse, so the loader's own refusals can be shown.
 */
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, join } from "node:path";
import { type Bar, type BarSeries } from "../../engine/bars/bar";
import { type Json, manifestPathOf, sha256Hex } from "./manifest";
import { type PinOrigin } from "./write";

export const ORIGIN: PinOrigin = {
  source: { provider: "test", request: "none", parameters: {} },
  fetchedAt: "2026-12-16T00:00:00.000Z",
  fetchedBy: "a vitest fixture",
};

export function tempDir(): string {
  return mkdtempSync(join(tmpdir(), "bench-pins-"));
}

export function bar(t: string, over: Partial<Bar> = {}): Bar {
  return {
    openTime: Date.parse(t),
    open: 100,
    high: 101,
    low: 99,
    close: 100,
    volume: 10,
    ...over,
  };
}

export const SERIES: BarSeries = {
  ticker: "XAU/USD",
  timeframe: "H1",
  price: "mid",
  bars: [
    bar("2026-01-05T23:00:00.000Z"),
    bar("2026-01-06T00:00:00.000Z", { high: 102.5, close: 102 }),
    bar("2026-01-06T01:00:00.000Z", { low: 98.25, close: 98.5, volume: 0 }),
  ],
};

export const FACTS = {
  ticker: "XAU/USD",
  timeframe: "H1",
  price: "mid",
  first_open: "2026-01-05T23:00:00.000Z",
  last_open: "2026-01-06T01:00:00.000Z",
  count: 3,
};

/** Writes `bytes` and a manifest that matches them, with `fields` laid over the common ones. */
function plantBytes(path: string, bytes: Uint8Array, fields: Json): void {
  writeFileSync(path, bytes);
  const manifest = {
    format: 1,
    file: basename(path),
    bytes: bytes.length,
    sha256: sha256Hex(bytes),
    source: ORIGIN.source,
    fetched_at: ORIGIN.fetchedAt,
    fetched_by: ORIGIN.fetchedBy,
    ...fields,
  };
  writeFileSync(manifestPathOf(path), JSON.stringify(manifest));
}

/** Writes `text` and a bars manifest that matches its bytes, with `over` laid over the manifest. */
export function plant(path: string, text: string, over: Json = {}): void {
  plantBytes(path, Buffer.from(text, "utf8"), { kind: "bars", series: FACTS, ...over });
}

/** A raw pin in a temporary folder, for the tests that show it refused: nothing in the repository writes or reads one (07 R4.3). */
export function plantRaw(path: string, bytes: Uint8Array): void {
  plantBytes(path, bytes, { kind: "raw" });
}

/** A bar file around one bar object, as text, for planting malformed bars. */
export function barFile(barObject: Json, timeframe = "H1"): string {
  const first = { t: FACTS.first_open, o: 100, h: 101, l: 99, c: 100, v: 1 };
  return JSON.stringify({ ticker: "XAU/USD", timeframe, price: "mid", bars: [first, barObject] });
}
