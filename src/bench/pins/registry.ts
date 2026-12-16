/**
 * The pins the bench may read (07 R4.1). A pin that is not here cannot be
 * loaded through the registry, and each entry carries the sha256 of the
 * file's bytes, so a pin rewritten together with its manifest is still refused:
 * changing a pin means changing this file, in review.
 *
 * Kinds: "bars" and "raw" are the format in README.md here; "legacy-bars" is
 * the older embedded format of scripts/canonical/data (legacy.ts).
 */
import { join } from "node:path";
import { type BarSeries } from "../../engine/bars/bar";
import { loadLegacyPin } from "./legacy";
import { loadBarPin, loadRawPin } from "./load";
import { refuse } from "./manifest";

export type RegisteredKind = "bars" | "raw" | "legacy-bars";

export interface RegisteredPin {
  readonly id: string;
  /** From the repository root, with forward slashes. */
  readonly path: string;
  readonly kind: RegisteredKind;
  /** Over the file's exact bytes. */
  readonly sha256: string;
}

export const PINS: readonly RegisteredPin[] = [
  {
    id: "xau-usd-d-oanda-2026-07-09",
    path: "scripts/canonical/data/xau-usd-d-pinned.json",
    kind: "legacy-bars",
    sha256: "e4d16d858708e5e12e503bcb5fb182232b9fa5f33c053c9d5660fafd7f949e03",
  },
  {
    id: "xau-usd-h4-oanda-2026-07-09",
    path: "scripts/canonical/data/xau-usd-h4-pinned.json",
    kind: "legacy-bars",
    sha256: "b42615f2d5f0fb8fc91d621379a9e372c3cde89258e9ea73a3d4b69238c17eda",
  },
  {
    id: "xau-usd-h1-oanda-2026-07-11",
    path: "scripts/canonical/data/xau-usd-h1-pinned.json",
    kind: "legacy-bars",
    sha256: "aafca4b4c2fb1177c99f9fe51e74916ba4601d4fedcfc85466f54f94a20f2f3c",
  },
  {
    id: "xau-usd-m30-oanda-2026-07-11",
    path: "scripts/canonical/data/xau-usd-m30-pinned.json",
    kind: "legacy-bars",
    sha256: "05893c83880e01970cdc5512a60f032ff5b887bcc9d2ba14217fda6bd4d8676d",
  },
];

export type LoadedPin =
  | { readonly pin: RegisteredPin; readonly kind: "bars"; readonly series: BarSeries }
  | { readonly pin: RegisteredPin; readonly kind: "raw"; readonly bytes: Buffer };

export function registeredPin(id: string): RegisteredPin {
  const pin = PINS.find((p) => p.id === id);
  if (pin === undefined) return refuse(id, "is not in the registry");
  return pin;
}

function checkRegistered(path: string, manifestSha256: string, pin: RegisteredPin): void {
  if (manifestSha256 !== pin.sha256) {
    refuse(path, `the manifest's sha256 ${manifestSha256} is not the registered ${pin.sha256}`);
  }
}

/** Loads a registered pin from the repository at `root`, with every refusal of load.ts and legacy.ts. */
export function loadPin(pin: RegisteredPin, root: string): LoadedPin {
  const path = join(root, pin.path);
  switch (pin.kind) {
    case "legacy-bars":
      return { pin, kind: "bars", series: loadLegacyPin(path, pin.sha256).series };
    case "bars": {
      const loaded = loadBarPin(path);
      checkRegistered(path, loaded.manifest.sha256, pin);
      return { pin, kind: "bars", series: loaded.series };
    }
    case "raw": {
      const loaded = loadRawPin(path);
      checkRegistered(path, loaded.manifest.sha256, pin);
      return { pin, kind: "raw", bytes: loaded.bytes };
    }
  }
}

/** The bars of a registered pin (`barsOf(registeredPin(id), root)`); refuses a raw pin. */
export function barsOf(pin: RegisteredPin, root: string): BarSeries {
  const loaded = loadPin(pin, root);
  if (loaded.kind !== "bars") return refuse(pin.id, "is a raw pin, not bars");
  return loaded.series;
}
