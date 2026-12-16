import { existsSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { manifestPathOf, sha256Hex } from "./manifest";
import { ORIGIN, SERIES, bar, tempDir } from "./testing";
import { NODE_IO, type PinIo, barFileText, writeBarPin, writeRawPin } from "./write";

const dir = tempDir();
afterAll(() => {
  rmSync(dir, { recursive: true, force: true });
});

const both = (path: string): boolean[] => [existsSync(path), existsSync(manifestPathOf(path))];

describe("writing a new pin (07 R4.1, a new pin is a new file)", () => {
  it("refuses to write a pin twice, whether the file or only its manifest is there", () => {
    const path = join(dir, "twice.json");
    writeBarPin(path, SERIES, ORIGIN);
    const before = readFileSync(path);
    expect(() => writeBarPin(path, SERIES, ORIGIN)).toThrow(
      /already exists: a new pin is a new file/
    );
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

  it("writes nothing for a series or an origin it would not load", () => {
    const path = join(dir, "malformed.json");
    const bad = { ...SERIES, bars: [bar("2026-01-05T23:00:00.000Z", { low: 100.5 })] };
    expect(() => writeBarPin(path, bad, ORIGIN)).toThrow(/bar 0: low is above/);
    expect(() => writeBarPin(path, { ...SERIES, bars: [] }, ORIGIN)).toThrow(
      /"bars" is missing or empty/
    );
    expect(() => writeBarPin(path, SERIES, { ...ORIGIN, fetchedAt: "today" })).toThrow(
      /fetched_at/
    );
    const leaky = { ...ORIGIN, fetchedBy: "curl -H 'Authorization: Bearer abc123'" };
    expect(() => writeBarPin(path, SERIES, leaky)).toThrow(/fetched_by looks like a credential/);
    const noted = { ...ORIGIN, notes: "fetched with api_key=abc123" };
    expect(() => writeBarPin(path, SERIES, noted)).toThrow(/notes looks like a credential/);
    expect(both(path)).toEqual([false, false]);
  });

  it("never writes a raw pin: raw pins wait for B11's protected store (07 R4.3)", () => {
    const path = join(dir, "raw.bin");
    expect(() => writeRawPin(path)).toThrow(/raw\.bin: a raw pin is not written here/);
    expect(() => writeRawPin(path)).toThrow(/raw pins wait for B11's protected store/);
    expect(both(path)).toEqual([false, false]);
  });
});

describe("a manifest write that fails leaves no pin behind", () => {
  const failing = (error: Error, partial: string): PinIo => ({
    ...NODE_IO,
    create: (path, data) => {
      if (path.endsWith(".manifest.json")) {
        writeFileSync(path, partial);
        throw error;
      }
      NODE_IO.create(path, data);
    },
  });
  const diskFull = (): Error => Object.assign(new Error("disk full"), { code: "ENOSPC" });

  it("removes the part-written manifest and the pin, and raises the write's own error", () => {
    const path = join(dir, "full.json");
    expect(() => writeBarPin(path, SERIES, ORIGIN, failing(diskFull(), '{"form'))).toThrow(
      "disk full"
    );
    expect(both(path)).toEqual([false, false]);
  });

  it("removes the pin but not a manifest that appeared since the check (EEXIST)", () => {
    const path = join(dir, "raced.json");
    const theirs = '{"not":"ours"}';
    const raced: PinIo = {
      ...NODE_IO,
      create: (target, data) => {
        if (target.endsWith(".manifest.json")) writeFileSync(target, theirs);
        NODE_IO.create(target, data);
      },
    };
    expect(() => writeBarPin(path, SERIES, ORIGIN, raced)).toThrow(/EEXIST/);
    expect(both(path)).toEqual([false, true]);
    expect(readFileSync(manifestPathOf(path), "utf8")).toBe(theirs);
  });

  it("raises the write's own error even when a removal fails", () => {
    const path = join(dir, "stuck.json");
    const io: PinIo = {
      ...failing(diskFull(), "{"),
      remove: () => {
        throw new Error("cannot remove");
      },
    };
    expect(() => writeBarPin(path, SERIES, ORIGIN, io)).toThrow("disk full");
    expect(readdirSync(dir)).toContain("stuck.json");
  });
});
