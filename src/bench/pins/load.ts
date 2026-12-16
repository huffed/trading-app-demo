/**
 * Loading a pin, failing closed (07 R4.1, R2.8, R4.3).
 *
 * Every refusal throws an error that starts `pin <path>:`. Reading never drops,
 * sorts or repairs: `readBarPin` gives the bars in file order, duplicates and
 * all, for the quality report (R4.4). `loadBarPin` gives a BarSeries, which is
 * in open-time order by its contract (src/engine/bars/bar.ts), so it refuses a
 * duplicate or a step back; what to do with each is a registration's rule.
 */
import { readFileSync } from "node:fs";
import { basename } from "node:path";
import {
  type Bar,
  type BarSeries,
  type PriceSide,
  type Timeframe,
  barProblem,
} from "../../engine/bars/bar";
import {
  type BarsManifest,
  type Json,
  type PinManifest,
  type RawManifest,
  type SeriesFacts,
  instantOf,
  isObject,
  isoOf,
  manifestPathOf,
  onlyKeys,
  parseManifest,
  priceSideOf,
  refuse,
  sha256Hex,
  textField,
  timeframeOf,
} from "./manifest";
import { refuseProtected } from "./protected";

/** A bar pin's content in file order, as written: it may hold duplicates and steps back. */
export interface PinBars {
  readonly ticker: string;
  readonly timeframe: Timeframe;
  readonly price: PriceSide;
  readonly bars: readonly Bar[];
}

interface Checked {
  readonly path: string;
  /** Over the manifest file's bytes, for the registry. */
  readonly manifestSha256: string;
}

export interface LoadedRawPin extends Checked {
  readonly manifest: RawManifest;
  readonly bytes: Buffer;
}

export interface ReadBarPin extends Checked {
  readonly manifest: BarsManifest;
  readonly file: PinBars;
}

export interface LoadedBarPin extends Checked {
  readonly manifest: BarsManifest;
  readonly series: BarSeries;
}

/** The JSON keys a file uses for a bar's open time, prices and volume, in that order. */
export type BarKeys = readonly [string, string, string, string, string, string];
export const BAR_KEYS: BarKeys = ["t", "o", "h", "l", "c", "v"];
const FILE_KEYS = ["ticker", "timeframe", "price", "bars"];
const BOM = [0xef, 0xbb, 0xbf];

export function readOrRefuse(path: string, what: string, where: string): Buffer {
  try {
    return readFileSync(path);
  } catch (error) {
    return refuse(where, `cannot read ${what} at ${path}`, error);
  }
}

/** Strict UTF-8 with no byte-order mark, so a byte that is not text is refused rather than read as U+FFFD. */
export function jsonOf(bytes: Uint8Array, where: string): unknown {
  if (BOM.every((byte, i) => bytes[i] === byte)) refuse(where, "starts with a byte-order mark");
  try {
    return JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
  } catch {
    // The parser's message quotes the text, which may be a manifest's secret or a protected price:
    // neither it nor the error is passed on.
    return refuse(where, "is not UTF-8 JSON");
  }
}

/** A JSON value that is not a number reads as NaN, which `barProblem` then refuses. */
function numberAt(raw: Json, key: string): number {
  const value = raw[key];
  return typeof value === "number" ? value : Number.NaN;
}

/** One bar from its JSON object, which must hold exactly `keys`; a malformed bar is refused (`barProblem`). */
export function barOf(raw: unknown, index: number, keys: BarKeys, where: string): Bar {
  const at = `bar ${String(index)}`;
  if (!isObject(raw) || Object.keys(raw).length !== keys.length || !keys.every((k) => k in raw)) {
    refuse(where, `${at} does not hold exactly ${keys.join(", ")}`);
  }
  const [t, o, h, l, c, v] = keys;
  const time = raw[t];
  const openTime = typeof time === "string" ? instantOf(time) : undefined;
  if (openTime === undefined) refuse(where, `${at}: open time is not an ISO UTC instant`);
  const bar: Bar = {
    openTime,
    open: numberAt(raw, o),
    high: numberAt(raw, h),
    low: numberAt(raw, l),
    close: numberAt(raw, c),
    volume: numberAt(raw, v),
  };
  const problem = barProblem(bar);
  if (problem !== undefined) refuse(where, `${at} (${isoOf(openTime)}): ${problem}`);
  return bar;
}

/** A bar pin's file, `{ ticker, timeframe, price, bars: [{ t, o, h, l, c, v }] }`, in file order; no protected bar (R4.3). */
export function parseBarFile(json: unknown, where: string): PinBars {
  if (!isObject(json)) return refuse(where, "the bar file is not a JSON object");
  onlyKeys(json, FILE_KEYS, "the bar file", where);
  const rawBars = json.bars;
  if (!Array.isArray(rawBars) || rawBars.length === 0) refuse(where, `"bars" is missing or empty`);
  const timeframe = timeframeOf(textField(json, "timeframe", where), where);
  const bars = rawBars.map((raw: unknown, i) => barOf(raw, i, BAR_KEYS, where));
  refuseProtected(bars, timeframe, where);
  return {
    ticker: textField(json, "ticker", where),
    timeframe,
    price: priceSideOf(textField(json, "price", where), where),
    bars,
  };
}

/** The bars as a BarSeries, whose contract is open-time order: a duplicate or a step back is refused. */
export function seriesOf(file: PinBars, where: string): BarSeries {
  file.bars.forEach((bar, i) => {
    const before = file.bars[i - 1];
    if (before !== undefined && bar.openTime <= before.openTime) {
      refuse(
        where,
        `bar ${String(i)} (${isoOf(bar.openTime)}) does not open after bar ${String(i - 1)}: a series holds no duplicate or step back`
      );
    }
  });
  return { ...file };
}

/** What the bars are, in the manifest's terms, for writing a manifest and for checking one. */
export function factsOf(file: PinBars, where: string): SeriesFacts {
  const first = file.bars[0];
  const last = file.bars.at(-1);
  if (first === undefined || last === undefined) return refuse(where, "a bar pin needs bars");
  return {
    ticker: file.ticker,
    timeframe: file.timeframe,
    price: file.price,
    first_open: isoOf(first.openTime),
    last_open: isoOf(last.openTime),
    count: file.bars.length,
  };
}

const FACT_KEYS = ["ticker", "timeframe", "price", "count", "first_open", "last_open"] as const;

function checkFacts(file: PinBars, expected: SeriesFacts, where: string): void {
  const found = factsOf(file, where);
  for (const key of FACT_KEYS) {
    if (found[key] !== expected[key]) {
      refuse(where, `${key} is ${String(found[key])}, the manifest says ${String(expected[key])}`);
    }
  }
}

/** The pin's bytes, held to its manifest: the name, the byte count, then the hash. */
function checkedPin(path: string): Checked & { manifest: PinManifest; bytes: Buffer } {
  const bytes = readOrRefuse(path, "the pin", path);
  const manifestPath = manifestPathOf(path);
  const manifestBytes = readOrRefuse(manifestPath, "its manifest", path);
  const manifest = parseManifest(jsonOf(manifestBytes, manifestPath), manifestPath);
  if (manifest.file !== basename(path)) refuse(path, `its manifest is for "${manifest.file}"`);
  if (bytes.length !== manifest.bytes) {
    refuse(path, `${String(bytes.length)} bytes, the manifest says ${String(manifest.bytes)}`);
  }
  const sha256 = sha256Hex(bytes);
  if (sha256 !== manifest.sha256) {
    refuse(path, `sha256 ${sha256} is not the manifest's ${manifest.sha256}`);
  }
  return { path, manifestSha256: sha256Hex(manifestBytes), manifest, bytes };
}

export function loadRawPin(path: string): LoadedRawPin {
  const { manifest, bytes, manifestSha256 } = checkedPin(path);
  if (manifest.kind !== "raw") return refuse(path, `is a ${manifest.kind} pin, not raw`);
  return { path, manifest, manifestSha256, bytes };
}

/** The bars in file order, for the quality report; every check but the order. */
export function readBarPin(path: string): ReadBarPin {
  const { manifest, bytes, manifestSha256 } = checkedPin(path);
  if (manifest.kind !== "bars") return refuse(path, `is a ${manifest.kind} pin, not bars`);
  const file = parseBarFile(jsonOf(bytes, path), path);
  checkFacts(file, manifest.series, path);
  return { path, manifest, manifestSha256, file };
}

/** The bars as a BarSeries: every check, the order included. */
export function loadBarPin(path: string): LoadedBarPin {
  const { manifest, manifestSha256, file } = readBarPin(path);
  return { path, manifest, manifestSha256, series: seriesOf(file, path) };
}
