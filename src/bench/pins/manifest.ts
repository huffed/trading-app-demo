/**
 * The sidecar manifest of a pin (README.md here has the format).
 *
 * A pin is a file whose exact bytes are hashed; its manifest sits beside it as
 * `<file name>.manifest.json`. Parsing refuses anything missing or mistyped and
 * names the manifest, so no pin loads on a half-written manifest (07 R2.8).
 */
import { createHash } from "node:crypto";
import { type PriceSide, type Timeframe, TIMEFRAMES, isTimeframe } from "../../engine/bars/bar";

export const MANIFEST_FORMAT = 1;
export const PRICE_SIDES: readonly PriceSide[] = ["mid", "bid", "ask"];

export type Json = Readonly<Record<string, unknown>>;

/** Where the bytes came from. Keys beyond these three (a copy's origin, response headers) are kept as written. */
export interface PinSource {
  readonly provider: string;
  readonly request: string;
  readonly parameters: Json;
  readonly [more: string]: unknown;
}

/** What a bar pin's file holds, stated before it is read so the loader can hold the file to it. */
export interface SeriesFacts {
  readonly ticker: string;
  readonly timeframe: Timeframe;
  readonly price: PriceSide;
  readonly first_open: string;
  readonly last_open: string;
  readonly count: number;
}

export interface ManifestCommon {
  readonly format: typeof MANIFEST_FORMAT;
  readonly file: string;
  readonly bytes: number;
  readonly sha256: string;
  readonly source: PinSource;
  readonly fetched_at: string;
  readonly fetched_by: string;
  readonly notes?: string;
}

export interface RawManifest extends ManifestCommon {
  readonly kind: "raw";
}

export interface BarsManifest extends ManifestCommon {
  readonly kind: "bars";
  readonly series: SeriesFacts;
}

export type PinManifest = RawManifest | BarsManifest;

export function refuse(where: string, what: string, cause?: unknown): never {
  throw new Error(`pin ${where}: ${what}`, cause === undefined ? undefined : { cause });
}

export function isObject(value: unknown): value is Json {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function sha256Hex(bytes: Uint8Array | string): string {
  return createHash("sha256").update(bytes).digest("hex");
}

export function manifestPathOf(pinPath: string): string {
  return `${pinPath}.manifest.json`;
}

/** Times are written one way only, as `Date.prototype.toISOString` writes them, so none is read on a host clock. */
export function instantOf(text: string): number | undefined {
  const ms = Date.parse(text);
  return Number.isFinite(ms) && new Date(ms).toISOString() === text ? ms : undefined;
}

export function isoOf(ms: number): string {
  return new Date(ms).toISOString();
}

export function textField(o: Json, key: string, where: string): string {
  const value = o[key];
  if (typeof value !== "string" || value === "") refuse(where, `"${key}" is missing or not text`);
  return value;
}

function countField(o: Json, key: string, where: string): number {
  const value = o[key];
  if (typeof value !== "number" || !Number.isSafeInteger(value) || value < 0) {
    refuse(where, `"${key}" is missing or not a whole number`);
  }
  return value;
}

function instantField(o: Json, key: string, where: string): string {
  const value = textField(o, key, where);
  if (instantOf(value) === undefined) refuse(where, `"${key}" is not an ISO UTC instant: ${value}`);
  return value;
}

export function timeframeOf(value: string, where: string): Timeframe {
  if (!isTimeframe(value)) {
    refuse(where, `timeframe "${value}" is not one of ${TIMEFRAMES.join(", ")}`);
  }
  return value;
}

export function priceSideOf(value: string, where: string): PriceSide {
  const side = PRICE_SIDES.find((s) => s === value);
  if (side === undefined) refuse(where, `price "${value}" is not one of ${PRICE_SIDES.join(", ")}`);
  return side;
}

function sourceOf(o: Json, where: string): PinSource {
  const source = o.source;
  if (!isObject(source)) refuse(where, `"source" is missing or not an object`);
  const parameters = source.parameters;
  if (!isObject(parameters)) refuse(where, `"source.parameters" is missing or not an object`);
  return {
    ...source,
    provider: textField(source, "provider", where),
    request: textField(source, "request", where),
    parameters,
  };
}

function seriesOf(o: Json, where: string): SeriesFacts {
  const series = o.series;
  if (!isObject(series)) refuse(where, `a bars manifest needs "series"`);
  return {
    ticker: textField(series, "ticker", where),
    timeframe: timeframeOf(textField(series, "timeframe", where), where),
    price: priceSideOf(textField(series, "price", where), where),
    first_open: instantField(series, "first_open", where),
    last_open: instantField(series, "last_open", where),
    count: countField(series, "count", where),
  };
}

/** The manifest in `json`, read from `where`; refuses a missing or mistyped field. */
export function parseManifest(json: unknown, where: string): PinManifest {
  if (!isObject(json)) refuse(where, "the manifest is not a JSON object");
  if (json.format !== MANIFEST_FORMAT) refuse(where, `"format" is not ${String(MANIFEST_FORMAT)}`);
  const sha256 = textField(json, "sha256", where);
  if (!/^[0-9a-f]{64}$/.test(sha256)) refuse(where, `"sha256" is not 64 lower-case hex digits`);
  const notes = json.notes;
  if (notes !== undefined && typeof notes !== "string") refuse(where, `"notes" is not text`);
  const common: ManifestCommon = {
    format: MANIFEST_FORMAT,
    file: textField(json, "file", where),
    bytes: countField(json, "bytes", where),
    sha256,
    source: sourceOf(json, where),
    fetched_at: instantField(json, "fetched_at", where),
    fetched_by: textField(json, "fetched_by", where),
    ...(notes === undefined ? {} : { notes }),
  };
  const kind = json.kind;
  if (kind === "raw") return { ...common, kind };
  if (kind === "bars") return { ...common, kind, series: seriesOf(json, where) };
  return refuse(where, `"kind" is not "bars" or "raw"`);
}
