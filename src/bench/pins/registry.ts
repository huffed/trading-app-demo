/**
 * The pins the bench may read (07 R4.1). A pin that is not here cannot be
 * loaded through the registry. Each entry carries the sha256 of the file's
 * bytes and, for the new format, of its manifest's bytes, so neither can be
 * rewritten without changing this file, in review. A bar pin's entry also
 * names the ticker, timeframe and price it must hold.
 *
 * Kinds: "bars" is the format in README.md here; "legacy-bars" is the older
 * embedded format of scripts/canonical/data (legacy.ts). "raw" exists only to
 * be refused: a raw pin's dates cannot be checked against the protected
 * periods (07 R4.3), so raw pins wait for B11's protected store.
 */
import { join } from "node:path";
import { type BarSeries, type PriceSide, type Timeframe } from "../../engine/bars/bar";
import { readLegacyPin } from "./legacy";
import { type PinBars, readBarPin, seriesOf } from "./load";
import { refuse } from "./manifest";

export interface ExpectedSeries {
  readonly ticker: string;
  readonly timeframe: Timeframe;
  readonly price: PriceSide;
}

interface Entry {
  readonly id: string;
  /** From the repository root, with forward slashes. */
  readonly path: string;
  /** Over the file's exact bytes. */
  readonly sha256: string;
}

export interface LegacyBarsEntry extends Entry {
  readonly kind: "legacy-bars";
  readonly series: ExpectedSeries;
}

export interface BarsEntry extends Entry {
  readonly kind: "bars";
  readonly manifestSha256: string;
  readonly series: ExpectedSeries;
}

export interface RawEntry extends Entry {
  readonly kind: "raw";
  readonly manifestSha256: string;
}

export type RegisteredPin = LegacyBarsEntry | BarsEntry | RawEntry;

const gold = (timeframe: Timeframe): ExpectedSeries => ({
  ticker: "XAU/USD",
  timeframe,
  price: "mid",
});

const RAW_REFUSED =
  "is a raw pin: its dates cannot be checked against the protected periods (07 R4.3), so raw pins are not registered until B11's protected store";

/** The registry's own rules, checked as it loads: no raw pin, and each id, path and hash at most once. */
export function checkRegistry(pins: readonly RegisteredPin[]): readonly RegisteredPin[] {
  for (const pin of pins) {
    if (pin.kind === "raw") refuse(pin.id, RAW_REFUSED);
  }
  for (const key of ["id", "path", "sha256"] as const) {
    const seen = new Set<string>();
    for (const pin of pins) {
      if (seen.has(pin[key])) refuse(pin.id, `repeats the ${key} of another registered pin`);
      seen.add(pin[key]);
    }
  }
  return pins;
}

export const PINS: readonly RegisteredPin[] = checkRegistry([
  {
    id: "xau-usd-d-oanda-2026-07-09",
    path: "scripts/canonical/data/xau-usd-d-pinned.json",
    kind: "legacy-bars",
    sha256: "e4d16d858708e5e12e503bcb5fb182232b9fa5f33c053c9d5660fafd7f949e03",
    series: gold("D"),
  },
  {
    id: "xau-usd-h4-oanda-2026-07-09",
    path: "scripts/canonical/data/xau-usd-h4-pinned.json",
    kind: "legacy-bars",
    sha256: "b42615f2d5f0fb8fc91d621379a9e372c3cde89258e9ea73a3d4b69238c17eda",
    series: gold("H4"),
  },
  {
    id: "xau-usd-h1-oanda-2026-07-11",
    path: "scripts/canonical/data/xau-usd-h1-pinned.json",
    kind: "legacy-bars",
    sha256: "aafca4b4c2fb1177c99f9fe51e74916ba4601d4fedcfc85466f54f94a20f2f3c",
    series: gold("H1"),
  },
  {
    id: "xau-usd-m30-oanda-2026-07-11",
    path: "scripts/canonical/data/xau-usd-m30-pinned.json",
    kind: "legacy-bars",
    sha256: "05893c83880e01970cdc5512a60f032ff5b887bcc9d2ba14217fda6bd4d8676d",
    series: gold("M30"),
  },
]);

export interface LoadedPin {
  readonly pin: RegisteredPin;
  /** In file order; `barsOf` makes it a BarSeries. */
  readonly file: PinBars;
}

export function registeredPin(id: string): RegisteredPin {
  const pin = PINS.find((p) => p.id === id);
  if (pin === undefined) return refuse(id, "is not in the registry");
  return pin;
}

function checkRegistered(
  path: string,
  loaded: { manifest: { sha256: string }; manifestSha256: string },
  pin: BarsEntry
): void {
  if (loaded.manifest.sha256 !== pin.sha256) {
    refuse(
      path,
      `the manifest's sha256 ${loaded.manifest.sha256} is not the registered ${pin.sha256}`
    );
  }
  if (loaded.manifestSha256 !== pin.manifestSha256) {
    refuse(
      path,
      `the manifest's own sha256 ${loaded.manifestSha256} is not the registered ${pin.manifestSha256}`
    );
  }
}

function checkExpected(file: PinBars, expected: ExpectedSeries, path: string): PinBars {
  for (const key of ["ticker", "timeframe", "price"] as const) {
    if (file[key] !== expected[key]) {
      refuse(path, `${key} is ${file[key]}, the registry says ${expected[key]}`);
    }
  }
  return file;
}

/** Loads a registered pin from the repository at `root`, bars in file order, with every refusal of load.ts and legacy.ts. */
export function loadPin(pin: RegisteredPin, root: string): LoadedPin {
  const path = join(root, pin.path);
  switch (pin.kind) {
    case "legacy-bars": {
      const file = readLegacyPin(path, pin.sha256).file;
      return { pin, file: checkExpected(file, pin.series, path) };
    }
    case "bars": {
      const loaded = readBarPin(path);
      checkRegistered(path, loaded, pin);
      return { pin, file: checkExpected(loaded.file, pin.series, path) };
    }
    case "raw":
      return refuse(pin.id, RAW_REFUSED);
  }
}

/** The bars of a registered pin as a BarSeries (`barsOf(registeredPin(id), root)`): refuses a duplicate or a step back. */
export function barsOf(pin: RegisteredPin, root: string): BarSeries {
  return seriesOf(loadPin(pin, root).file, join(root, pin.path));
}
