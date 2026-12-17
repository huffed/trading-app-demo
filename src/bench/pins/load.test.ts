import { readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { loadBarPin, loadRawPin, readBarPin } from "./load";
import { manifestPathOf } from "./manifest";
import { FACTS, ORIGIN, SERIES, bar, barFile, plant, plantRaw, tempDir } from "./testing";
import { barFileText, writeBarPin } from "./write";

const dir = tempDir();
afterAll(() => {
  rmSync(dir, { recursive: true, force: true });
});

let fresh = 0;
function nextPath(prefix: string): string {
  fresh += 1;
  return join(dir, `${prefix}-${String(fresh)}.json`);
}

/** A good bar pin under a new name, so no test sees another's edits. */
function goodPin(): string {
  const path = nextPath("pin");
  writeBarPin(path, SERIES, ORIGIN);
  return path;
}

function editManifest(path: string, edit: (m: Record<string, unknown>) => void): void {
  const manifest = JSON.parse(readFileSync(manifestPathOf(path), "utf8")) as Record<
    string,
    unknown
  >;
  edit(manifest);
  writeFileSync(manifestPathOf(path), JSON.stringify(manifest));
}

describe("a bar pin loads only as pinned (07 R4.1, R2.8)", () => {
  it("loads the bars as written, in file order, with the manifest's facts", () => {
    const path = goodPin();
    const loaded = loadBarPin(path);
    expect(loaded.series).toEqual(SERIES);
    expect(loaded.manifest.series).toEqual(FACTS);
  });

  it("refuses a pin with one changed byte", () => {
    const path = goodPin();
    const bytes = readFileSync(path);
    const at = bytes.indexOf("102.5");
    bytes.writeUInt8(bytes.readUInt8(at) ^ 1, at);
    writeFileSync(path, bytes);
    expect(() => loadBarPin(path)).toThrow(
      /pin-\d+\.json: sha256 [0-9a-f]{64} is not the manifest's/
    );
  });

  it("refuses a byte count that disagrees with the manifest", () => {
    const path = goodPin();
    const size = readFileSync(path).length;
    writeFileSync(path, "\n", { flag: "a" });
    expect(() => loadBarPin(path)).toThrow(
      `${String(size + 1)} bytes, the manifest says ${String(size)}`
    );
  });

  it("refuses a missing file, a missing manifest, and a manifest for another file", () => {
    expect(() => loadBarPin(join(dir, "absent.json"))).toThrow(/absent\.json: cannot read the pin/);
    const noManifest = goodPin();
    rmSync(manifestPathOf(noManifest));
    expect(() => loadBarPin(noManifest)).toThrow(/cannot read its manifest/);
    const renamed = goodPin();
    renameSync(renamed, join(dir, "renamed.json"));
    renameSync(manifestPathOf(renamed), manifestPathOf(join(dir, "renamed.json")));
    expect(() => loadBarPin(join(dir, "renamed.json"))).toThrow(
      /its manifest is for "pin-\d+\.json"/
    );
  });

  it.each([
    ["count", 4, "count is 3, the manifest says 4"],
    ["first_open", "2026-01-05T22:00:00.000Z", "first_open is 2026-01-05T23:00:00.000Z"],
    ["last_open", "2026-01-06T02:00:00.000Z", "last_open is 2026-01-06T01:00:00.000Z"],
    ["timeframe", "H4", "timeframe is H1, the manifest says H4"],
  ])("refuses a %s that disagrees with the manifest", (key, value, message) => {
    const path = goodPin();
    editManifest(path, (m) => {
      m.series = { ...FACTS, [key]: value };
    });
    expect(() => loadBarPin(path)).toThrow(message);
  });
});

describe("a bar pin's content is refused, not repaired (07 R2.8)", () => {
  it.each([
    [
      { t: "2026-01-06T00:00:00.000Z", o: 100, h: 101, l: 100.5, c: 100, v: 1 },
      /bar 1 .*low is above/,
    ],
    [
      { t: "2026-01-06T00:00:00.000Z", o: "100", h: 101, l: 99, c: 100, v: 1 },
      /not a positive finite number/,
    ],
    [{ t: "2026-01-06T00:00:00.000Z", o: 100, h: 101, l: 99, c: 100, v: -1 }, /volume is negative/],
    [{ t: "2026-01-06 00:00", o: 100, h: 101, l: 99, c: 100, v: 1 }, /bar 1: open time is not/],
    [{ t: "2026-01-06T00:00:00Z", o: 100, h: 101, l: 99, c: 100, v: 1 }, /bar 1: open time is not/],
    [
      { t: "2026-01-06T00:00:00.000Z", o: 100, h: 101, l: 99, c: 100 },
      /does not hold exactly t, o/,
    ],
  ])("refuses a malformed bar (%#)", (badBar, message) => {
    const path = nextPath("malformed");
    plant(path, barFile(badBar));
    expect(() => loadBarPin(path)).toThrow(message);
  });

  it("refuses a timeframe that is not in TIMEFRAMES, in the file or in the manifest", () => {
    const inFile = join(dir, "tf-file.json");
    plant(inFile, barFile({ t: FACTS.last_open, o: 1, h: 1, l: 1, c: 1, v: 1 }, "4h"));
    expect(() => loadBarPin(inFile)).toThrow(/tf-file\.json: timeframe "4h" is not one of M1/);
    const inManifest = join(dir, "tf-manifest.json");
    plant(inManifest, barFile({ t: FACTS.last_open, o: 1, h: 1, l: 1, c: 1, v: 1 }), {
      series: { ...FACTS, timeframe: "W" },
    });
    expect(() => loadBarPin(inManifest)).toThrow(/manifest\.json: timeframe "W" is not one of/);
  });
});

describe("nothing is dropped, sorted or repaired (07 R4.4)", () => {
  it("reads a duplicate and a step back exactly in file order; as a series, refuses them", () => {
    const times = [
      "2026-01-06T00:00:00.000Z",
      "2026-01-06T01:00:00.000Z",
      "2026-01-06T01:00:00.000Z",
      "2026-01-06T00:00:00.000Z",
    ];
    const bars = times.map((t, i) => bar(t, { volume: i }));
    const path = nextPath("disorder");
    writeBarPin(path, { ...SERIES, bars }, ORIGIN);
    expect(readBarPin(path).file.bars).toEqual(bars);
    expect(() => loadBarPin(path)).toThrow(
      /bar 2 \(2026-01-06T01:00:00\.000Z\) does not open after bar 1/
    );
  });

  it("refuses a key the bar file does not allow, and a leading byte-order mark", () => {
    const extra = nextPath("extra");
    plant(
      extra,
      barFile({ t: FACTS.last_open, o: 1, h: 1, l: 1, c: 1, v: 1 }).replace("{", '{"note":1,')
    );
    expect(() => loadBarPin(extra)).toThrow(/the bar file has keys it does not allow: note/);
    const bom = nextPath("bom");
    const mark = String.fromCharCode(0xfeff);
    plant(bom, `${mark}${barFile({ t: FACTS.last_open, o: 1, h: 1, l: 1, c: 1, v: 1 })}`);
    expect(() => loadBarPin(bom)).toThrow(/starts with a byte-order mark/);
  });
});

describe("a raw pin is never read (07 R4.3)", () => {
  it("is refused by the raw reader whatever the path, before anything is read", () => {
    const raw = join(dir, "raw.json");
    plantRaw(raw, Buffer.from('{"any":"bytes"}\n'));
    for (const path of [raw, goodPin(), join(dir, "absent.bin")]) {
      expect(() => loadRawPin(path)).toThrow(
        /a raw pin is not read here: .*raw pins wait for B11's protected store/
      );
    }
  });

  it("is refused by the bar reader as the wrong kind", () => {
    const raw = join(dir, "raw-kind.json");
    plantRaw(raw, Buffer.from('{"any":"bytes"}\n'));
    expect(() => loadBarPin(raw)).toThrow(/is a raw pin, not bars/);
  });
});

describe("a bar pin's timeframe label is held to its data (07 R4.3)", () => {
  it("refuses, on load, two or more bars with no step of the labelled length", () => {
    const path = nextPath("monthly");
    const monthly = [
      "2026-04-30T21:00:00.000Z",
      "2026-05-31T21:00:00.000Z",
      "2026-06-30T21:00:00.000Z",
    ];
    plant(path, barFileText({ ...SERIES, timeframe: "M1", bars: monthly.map((t) => bar(t)) }));
    expect(() => readBarPin(path)).toThrow(
      /no step between consecutive opens is 1 minutes, so the bars are not M1 bars/
    );
  });
});

describe("a manifest that is not JSON is refused without repeating it", () => {
  it("names the manifest but neither quotes its text nor passes on the parser's error", () => {
    const path = goodPin();
    writeFileSync(manifestPathOf(path), '{"fetched_by": token-abc123}');
    const error = (() => {
      try {
        loadBarPin(path);
      } catch (thrown) {
        return thrown;
      }
      return undefined;
    })();
    expect(error).toBeInstanceOf(Error);
    expect(String(error)).toMatch(/manifest\.json: is not UTF-8 JSON$/);
    expect(String(error)).not.toMatch(/abc123/);
    expect((error as Error).cause).toBeUndefined();
  });
});
