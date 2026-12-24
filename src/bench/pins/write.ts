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
import { RAW_PINS_WAIT } from "./protected";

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

/**
 * A write failed and so did the removal of what it may have left: `leftovers`
 * are those files, also named in the message. The write's own error is the
 * cause, and its message comes first, so the cleanup never hides it.
 */
export class LeftoverError extends Error {
  readonly leftovers: readonly string[];

  constructor(cause: unknown, leftovers: readonly string[]) {
    const first = cause instanceof Error ? cause.message : String(cause);
    super(`${first}; could not remove ${leftovers.join(", ")}`, { cause });
    this.name = "LeftoverError";
    this.leftovers = leftovers;
  }
}

function codeOf(error: unknown): unknown {
  return typeof error === "object" && error !== null && "code" in error ? error.code : undefined;
}

function removed(io: PinIo, path: string): boolean {
  try {
    io.remove(path);
    return true;
  } catch {
    return false;
  }
}

/**
 * Creates `target`, or, if that fails, removes what this call made and raises
 * the failure. EEXIST means the file appeared since the check and is not this
 * call's, so it stays; any other failure may have left part of `target`, which
 * goes. `made` are the files this call created before.
 */
function createOrClean(io: PinIo, target: string, data: Uint8Array | string, made: string[]): void {
  try {
    io.create(target, data);
  } catch (error) {
    const own = codeOf(error) === "EEXIST" ? made : [target, ...made];
    const leftovers = own.filter((file) => !removed(io, file));
    if (leftovers.length > 0) throw new LeftoverError(error, leftovers);
    throw error;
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
  createOrClean(io, path, bytes, []);
  createOrClean(io, manifestPath, text, [path]);
}

/** Refuses always (07 R4.3): raw pins wait for B11's protected store. */
export function writeRawPin(path: string): never {
  return refuse(path, `a raw pin is not written here: ${RAW_PINS_WAIT}`);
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
