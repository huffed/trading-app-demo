/**
 * Writing a new bar pin: the file and its manifest, never over an existing one
 * (07 R4.1, "a new pin is a new file"). Everything is checked before the first
 * byte is written, protected bars included (R4.3), and the pin is read back
 * through load.ts before it is returned, so a pin that is written is a pin
 * that reads.
 *
 * A raw pin is never written here: its dates cannot be read, so nothing could
 * show it holds no protected period. Raw pins wait for B11's protected store.
 */
import { existsSync, rmSync, writeFileSync } from "node:fs";
import { basename } from "node:path";
import { barProblem } from "../../engine/bars/bar";
import { type PinBars, type ReadBarPin, factsOf, parseBarFile, readBarPin } from "./load";
import {
  MANIFEST_FORMAT,
  type ManifestCommon,
  type PinManifest,
  type PinSource,
  isoOf,
  manifestPathOf,
  parseManifest,
  refuse,
  sha256Hex,
} from "./manifest";

/** Where the bytes came from and how they were fetched; `fetchedAt` as `toISOString` writes it. */
export interface PinOrigin {
  readonly source: PinSource;
  readonly fetchedAt: string;
  readonly fetchedBy: string;
  readonly notes?: string;
}

/** The file operations the writer uses. A test passes its own to fail one at a chosen moment. */
export interface PinIo {
  /** Creates a file that must not exist yet, as `writeFileSync` with the "wx" flag. */
  readonly create: (path: string, data: Uint8Array | string) => void;
  readonly remove: (path: string) => void;
}

export const NODE_IO: PinIo = {
  create: (path, data) => {
    writeFileSync(path, data, { flag: "wx" });
  },
  remove: (path) => {
    rmSync(path, { force: true });
  },
};

function manifestFor(path: string, bytes: Uint8Array, origin: PinOrigin): ManifestCommon {
  return {
    format: MANIFEST_FORMAT,
    file: basename(path),
    bytes: bytes.length,
    sha256: sha256Hex(bytes),
    source: origin.source,
    fetched_at: origin.fetchedAt,
    fetched_by: origin.fetchedBy,
    ...(origin.notes === undefined ? {} : { notes: origin.notes }),
  };
}

function codeOf(error: unknown): unknown {
  return typeof error === "object" && error !== null && "code" in error ? error.code : undefined;
}

/** A failed removal must not replace the write's own error, which is the one raised. */
function removeQuietly(io: PinIo, path: string): void {
  try {
    io.remove(path);
  } catch {
    // Nothing to add: the caller rethrows the error that matters.
  }
}

function writeNew(path: string, bytes: Uint8Array, manifest: PinManifest, io: PinIo): void {
  const manifestPath = manifestPathOf(path);
  const text = `${JSON.stringify(manifest, null, 2)}\n`;
  // The text that will be written is the text that is checked.
  parseManifest(JSON.parse(text), manifestPath);
  if (path.endsWith(".manifest.json")) refuse(path, "a pin's name cannot end in .manifest.json");
  for (const target of [path, manifestPath]) {
    if (existsSync(target)) refuse(path, `${target} already exists: a new pin is a new file`);
  }
  // An exclusive create fails if the file appeared since the check: nothing is ever overwritten.
  io.create(path, bytes);
  try {
    io.create(manifestPath, text);
  } catch (error) {
    // EEXIST: another manifest appeared since the check, and it is not this call's to remove.
    // Any other failure may have left part of this call's manifest. Either way the pin goes.
    const own = codeOf(error) === "EEXIST" ? [path] : [manifestPath, path];
    for (const target of own) removeQuietly(io, target);
    throw error;
  }
}

/** Refuses always (07 R4.3): a raw pin's dates cannot be checked, so raw pins wait for B11's protected store. */
export function writeRawPin(path: string): never {
  return refuse(
    path,
    "a raw pin is not written here: its dates cannot be checked against the protected periods, so raw pins wait for B11's protected store"
  );
}

/** A bar pin's file, one bar to a line, so a diff or a search shows bars, not one line of megabytes. */
export function barFileText(file: PinBars): string {
  const head = JSON.stringify({
    ticker: file.ticker,
    timeframe: file.timeframe,
    price: file.price,
  });
  const rows = file.bars.map((b) =>
    JSON.stringify({
      t: isoOf(b.openTime),
      o: b.open,
      h: b.high,
      l: b.low,
      c: b.close,
      v: b.volume,
    })
  );
  return `${head.slice(0, -1)},"bars":[\n${rows.join(",\n")}\n]}\n`;
}

/** Writes the bars in the order given, which the quality report then reads; `loadBarPin` refuses disorder. */
export function writeBarPin(
  path: string,
  file: PinBars,
  origin: PinOrigin,
  io: PinIo = NODE_IO
): ReadBarPin {
  file.bars.forEach((bar, i) => {
    const problem = barProblem(bar);
    if (problem !== undefined) refuse(path, `bar ${String(i)}: ${problem}`);
  });
  const text = barFileText(file);
  parseBarFile(JSON.parse(text), path);
  const bytes = Buffer.from(text, "utf8");
  writeNew(
    path,
    bytes,
    { ...manifestFor(path, bytes, origin), kind: "bars", series: factsOf(file, path) },
    io
  );
  return readBarPin(path);
}
