import { readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { readLegacyPin } from "./legacy";
import { type Json, sha256Hex } from "./manifest";
import { SERIES, tempDir } from "./testing";

const dir = tempDir();
afterAll(() => {
  rmSync(dir, { recursive: true, force: true });
});

const BARS = SERIES.bars.map((b) => ({
  date: new Date(b.openTime).toISOString(),
  open: b.open,
  high: b.high,
  low: b.low,
  close: b.close,
  volume: b.volume,
}));

/** A pin in the older format, its sha256 over JSON.stringify(bars) as the real ones are. */
function legacyText(bars: readonly Json[], over: Json = {}): string {
  const manifest = {
    ticker: "XAU/USD",
    instrument: "XAU_USD",
    granularity: "H1",
    price: "M",
    source: "oanda-practice",
    from: "2026-01-05",
    last_bar: "2026-01-06T01:00:00.000Z",
    bar_count: bars.length,
    sha256: sha256Hex(JSON.stringify(bars)),
    fetched_at: "2026-01-07T00:00:00.000Z",
    ...over,
  };
  return JSON.stringify({ manifest, bars });
}

let fresh = 0;
/** Writes `text` and returns its path and the sha256 of its bytes, as the registry would hold it. */
function plantLegacy(text: string): { path: string; sha256: string } {
  fresh += 1;
  const path = join(dir, `legacy-${String(fresh)}.json`);
  writeFileSync(path, text);
  return { path, sha256: sha256Hex(readFileSync(path)) };
}

describe("the older pins under scripts/canonical/data, read-only (07 R4.1)", () => {
  it("read into the engine's bars in file order, M read as mid", () => {
    const { path, sha256 } = plantLegacy(legacyText(BARS));
    expect(readLegacyPin(path, sha256).file).toEqual(SERIES);
  });

  it("refuse a bar in a protected period (07 R4.3)", () => {
    const early = [{ ...BARS[0], date: "2014-12-31T23:00:00.000Z" }, ...BARS.slice(1)];
    const { path, sha256 } = plantLegacy(legacyText(early, { from: "2014-12-31" }));
    expect(() => readLegacyPin(path, sha256)).toThrow(/bar 0 .* is protected: .*hold-out/);
  });

  it("refuse a changed byte that their own hash does not cover", () => {
    const { path, sha256 } = plantLegacy(legacyText(BARS));
    const edited = readFileSync(path, "utf8").replace("2026-01-07T00", "2026-01-08T00");
    writeFileSync(path, edited);
    expect(() => readLegacyPin(path, sha256)).toThrow(/sha256 .* is not the registered/);
  });

  it("refuse bars that their own hash does not match, even with the file's hash right", () => {
    const text = legacyText(BARS).replace('"close":102', '"close":102.25');
    const { path, sha256 } = plantLegacy(text);
    expect(() => readLegacyPin(path, sha256)).toThrow(/the bars' sha256 .* is not the manifest's/);
  });

  it.each([
    [{ bar_count: 4 }, "3 bars, the manifest says 4"],
    [{ last_bar: "2026-01-06T02:00:00.000Z" }, "the last bar opens 2026-01-06T01:00:00.000Z"],
    [{ from: "2026-01-06" }, `before the manifest's "from"`],
    [{ price: "X" }, `price "X" is not M, B or A`],
    [{ price: "constructor" }, `price "constructor" is not M, B or A`],
    [{ granularity: "W" }, `timeframe "W" is not one of`],
  ])("refuse a manifest that disagrees with the bars or the engine (%#)", (over, message) => {
    const { path, sha256 } = plantLegacy(legacyText(BARS, over));
    expect(() => readLegacyPin(path, sha256)).toThrow(message);
  });

  it("refuse a malformed bar, a missing manifest and a missing file", () => {
    const bad = [...BARS.slice(0, 2), { ...BARS[2], high: 90 }];
    const malformed = plantLegacy(legacyText(bad));
    expect(() => readLegacyPin(malformed.path, malformed.sha256)).toThrow(/bar 2 .*high is below/);
    const bare = plantLegacy(JSON.stringify({ bars: BARS }));
    expect(() => readLegacyPin(bare.path, bare.sha256)).toThrow(/has no embedded manifest/);
    expect(() => readLegacyPin(join(dir, "absent.json"), "0".repeat(64))).toThrow(
      /cannot read the pin/
    );
  });
});
