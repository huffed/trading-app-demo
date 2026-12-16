/**
 * Writing a new pin: the file and its manifest, never over an existing one
 * (07 R4.1, "a new pin is a new file"). Everything is checked before the first
 * byte is written, protected bars included (R4.3), and the pin is read back
 * through load.ts before it is returned, so a pin that is written is a pin
 * that reads. A raw pin's dates are for review to check: the writer cannot.
 */
import { existsSync, rmSync, writeFileSync } from "node:fs";
import { basename } from "node:path";
import { barProblem } from "../../engine/bars/bar";
import {
  type LoadedRawPin,
  type PinBars,
  type ReadBarPin,
  factsOf,
  loadRawPin,
  parseBarFile,
  readBarPin,
} from "./load";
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

function writeNew(path: string, bytes: Uint8Array, manifest: PinManifest): void {
  const manifestPath = manifestPathOf(path);
  const text = `${JSON.stringify(manifest, null, 2)}\n`;
  // The text that will be written is the text that is checked.
  parseManifest(JSON.parse(text), manifestPath);
  if (path.endsWith(".manifest.json")) refuse(path, "a pin's name cannot end in .manifest.json");
  for (const target of [path, manifestPath]) {
    if (existsSync(target)) refuse(path, `${target} already exists: a new pin is a new file`);
  }
  // "wx" fails if the file appeared since the check: nothing is ever overwritten.
  writeFileSync(path, bytes, { flag: "wx" });
  try {
    writeFileSync(manifestPath, text, { flag: "wx" });
  } catch (error) {
    // A pin without its manifest would never load; remove the file this call created.
    rmSync(path);
    throw error;
  }
}

export function writeRawPin(path: string, bytes: Uint8Array, origin: PinOrigin): LoadedRawPin {
  writeNew(path, bytes, { ...manifestFor(path, bytes, origin), kind: "raw" });
  return loadRawPin(path);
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
export function writeBarPin(path: string, file: PinBars, origin: PinOrigin): ReadBarPin {
  file.bars.forEach((bar, i) => {
    const problem = barProblem(bar);
    if (problem !== undefined) refuse(path, `bar ${String(i)}: ${problem}`);
  });
  const text = barFileText(file);
  parseBarFile(JSON.parse(text), path);
  const bytes = Buffer.from(text, "utf8");
  writeNew(path, bytes, {
    ...manifestFor(path, bytes, origin),
    kind: "bars",
    series: factsOf(file, path),
  });
  return readBarPin(path);
}
