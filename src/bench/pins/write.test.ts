import { existsSync, readFileSync, rmSync } from "node:fs";
import { join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { manifestPathOf, sha256Hex } from "./manifest";
import { ORIGIN, SERIES, bar, tempDir } from "./testing";
import { barFileText, writeBarPin, writeRawPin } from "./write";

const dir = tempDir();
afterAll(() => {
  rmSync(dir, { recursive: true, force: true });
});

describe("writing a new pin (07 R4.1, a new pin is a new file)", () => {
  it("refuses to write a pin twice, whether the file or only its manifest is there", () => {
    const path = join(dir, "twice.json");
    writeBarPin(path, SERIES, ORIGIN);
    const before = readFileSync(path);
    expect(() => writeBarPin(path, SERIES, ORIGIN)).toThrow(
      /already exists: a new pin is a new file/
    );
    expect(() => writeRawPin(path, Buffer.from("x"), ORIGIN)).toThrow(/already exists/);
    expect(readFileSync(path).equals(before)).toBe(true);
    rmSync(path);
    expect(() => writeBarPin(path, SERIES, ORIGIN)).toThrow(
      /twice\.json\.manifest\.json already exists/
    );
    expect(existsSync(path)).toBe(false);
  });

  it("writes one bar to a line, and its manifest holds the hash of those bytes", () => {
    const path = join(dir, "lines.json");
    const loaded = writeBarPin(path, SERIES, ORIGIN);
    const text = readFileSync(path, "utf8");
    expect(text).toBe(barFileText(SERIES));
    expect(text.split("\n")).toHaveLength(SERIES.bars.length + 3);
    expect(loaded.manifest).toMatchObject({
      kind: "bars",
      sha256: sha256Hex(text),
      bytes: text.length,
    });
  });

  it("writes nothing for a series it would not load", () => {
    const path = join(dir, "malformed.json");
    const bad = { ...SERIES, bars: [bar("2026-01-05T23:00:00.000Z", { low: 100.5 })] };
    expect(() => writeBarPin(path, bad, ORIGIN)).toThrow(/bar 0: low is above/);
    expect(() => writeBarPin(path, { ...SERIES, bars: [] }, ORIGIN)).toThrow(
      /"bars" is missing or empty/
    );
    expect(() => writeRawPin(path, Buffer.from("x"), { ...ORIGIN, fetchedAt: "today" })).toThrow(
      /fetched_at/
    );
    const leaky = { ...ORIGIN, fetchedBy: "curl -H 'Authorization: Bearer abc123'" };
    expect(() => writeRawPin(path, Buffer.from("x"), leaky)).toThrow(
      /fetched_by looks like a credential/
    );
    expect([existsSync(path), existsSync(manifestPathOf(path))]).toEqual([false, false]);
  });
});
