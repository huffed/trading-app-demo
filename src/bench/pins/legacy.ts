/**
 * The pins under scripts/canonical/data, read-only, in their older format:
 * `{ manifest: { ticker, granularity, price, from, last_bar, bar_count, sha256, ... },
 *    bars: [{ date, open, high, low, close, volume }] }`.
 *
 * Their sha256 is over `JSON.stringify(bars)`: it covers the bars' values, not
 * the file's bytes (a changed `fetched_at`, or `1184.1610` for `1184.161`,
 * passes it). So the caller also passes the whole file's sha256, which the
 * registry holds, and one changed byte anywhere is refused (07 R4.1).
 */
import { type PriceSide } from "../../engine/bars/bar";
import { type BarKeys, type PinBars, barOf, factsOf, jsonOf, readOrRefuse } from "./load";
import {
  type Json,
  instantOf,
  isObject,
  onlyKeys,
  refuse,
  sha256Hex,
  textField,
  timeframeOf,
} from "./manifest";
import { refuseProtected } from "./protected";

export interface ReadLegacyPin {
  readonly path: string;
  /** The embedded manifest, as written. */
  readonly manifest: Json;
  /** In file order; `seriesOf` in load.ts makes it a BarSeries. */
  readonly file: PinBars;
}

const LEGACY_KEYS: BarKeys = ["date", "open", "high", "low", "close", "volume"];

/** OANDA's price codes. A Map, so "constructor" or "toString" finds nothing. */
const LEGACY_PRICES: ReadonlyMap<string, PriceSide> = new Map([
  ["M", "mid"],
  ["B", "bid"],
  ["A", "ask"],
]);

function checkBytes(path: string, bytes: Buffer, fileSha256: string): void {
  const sha256 = sha256Hex(bytes);
  if (sha256 !== fileSha256) refuse(path, `sha256 ${sha256} is not the registered ${fileSha256}`);
}

function checkEmbeddedHash(path: string, manifest: Json, rawBars: unknown[]): void {
  const expected = textField(manifest, "sha256", path);
  const found = sha256Hex(JSON.stringify(rawBars));
  if (found !== expected) {
    refuse(path, `the bars' sha256 ${found} is not the manifest's ${expected}`);
  }
}

/** `from` is the request's start day (UTC), not a bar's time: the first bar may open later, not earlier. */
function checkCountAndEnds(path: string, manifest: Json, file: PinBars): void {
  const facts = factsOf(file, path);
  if (manifest.bar_count !== facts.count) {
    refuse(path, `${String(facts.count)} bars, the manifest says ${String(manifest.bar_count)}`);
  }
  const lastBar = textField(manifest, "last_bar", path);
  if (lastBar !== facts.last_open) {
    refuse(path, `the last bar opens ${facts.last_open}, the manifest says ${lastBar}`);
  }
  const from = instantOf(`${textField(manifest, "from", path)}T00:00:00.000Z`);
  if (from === undefined) refuse(path, `"from" is not a YYYY-MM-DD day`);
  if (Date.parse(facts.first_open) < from) {
    refuse(path, `the first bar opens ${facts.first_open}, before the manifest's "from"`);
  }
}

/** The bars in file order, through the same bar checks as a new pin's, the protected periods included (R4.3). */
export function readLegacyPin(path: string, fileSha256: string): ReadLegacyPin {
  const bytes = readOrRefuse(path, "the pin", path);
  checkBytes(path, bytes, fileSha256);
  const json = jsonOf(bytes, path);
  if (!isObject(json) || !isObject(json.manifest)) return refuse(path, "has no embedded manifest");
  onlyKeys(json, ["manifest", "bars"], "the file", path);
  const manifest = json.manifest;
  const rawBars = json.bars;
  if (!Array.isArray(rawBars) || rawBars.length === 0) {
    return refuse(path, `"bars" is missing or empty`);
  }
  checkEmbeddedHash(path, manifest, rawBars);
  const priceCode = textField(manifest, "price", path);
  const price = LEGACY_PRICES.get(priceCode);
  if (price === undefined) return refuse(path, `price "${priceCode}" is not M, B or A`);
  const file: PinBars = {
    ticker: textField(manifest, "ticker", path),
    timeframe: timeframeOf(textField(manifest, "granularity", path), path),
    price,
    bars: rawBars.map((raw: unknown, i) => barOf(raw, i, LEGACY_KEYS, path)),
  };
  refuseProtected(file.bars, file.timeframe, path);
  checkCountAndEnds(path, manifest, file);
  return { path, manifest, file };
}
