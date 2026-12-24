/**
 * The committed quality reports, one per registered pin, at
 * data/quality/<id>.json (07 R4.4, "the report is written for every pin").
 * registry.test.ts recomputes each and requires the committed file to equal it
 * byte for byte, so a stale or missing report fails; `make bench-quality`
 * rewrites them (write-reports.ts).
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { type PinBars } from "./load";
import { refuse } from "./manifest";
import { RAW_PINS_WAIT } from "./protected";
import { type QualityRules, goldRules, qualityReport } from "./quality";
import { PINS, type RegisteredPin, loadPin } from "./registry";

export function reportPathOf(pin: RegisteredPin): string {
  return `data/quality/${pin.id}.json`;
}

/** The weekend and break rules are gold's: another ticker is refused until it has its own. */
function rulesFor(file: PinBars, pin: RegisteredPin): QualityRules {
  if (file.ticker !== "XAU/USD") {
    return refuse(pin.id, `has no quality rules for ${file.ticker} yet`);
  }
  return goldRules(file.timeframe);
}

/** The report's text: two-space JSON and a final newline. A raw pin is refused here, before anything is read. */
export function reportTextOf(pin: RegisteredPin, root: string): string {
  if (pin.kind === "raw") {
    refuse(pin.id, `has no quality report: it is a raw pin; ${RAW_PINS_WAIT}`);
  }
  const { file } = loadPin(pin, root);
  const identity = { id: pin.id, path: pin.path, sha256: pin.sha256 };
  return `${JSON.stringify(qualityReport(file, identity, rulesFor(file, pin)), null, 2)}\n`;
}

/** Rewrites every registered pin's report under `root`; returns the paths written. */
export function writeReports(root: string): string[] {
  return PINS.map((pin) => {
    const path = join(root, reportPathOf(pin));
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, reportTextOf(pin, root));
    return path;
  });
}
