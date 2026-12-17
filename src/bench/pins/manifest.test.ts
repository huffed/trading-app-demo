import { describe, expect, it } from "vitest";
import { parseManifest } from "./manifest";
import { FACTS, ORIGIN } from "./testing";

const RAW = {
  format: 1,
  file: "x.json",
  kind: "raw",
  bytes: 1,
  sha256: "0".repeat(64),
  source: ORIGIN.source,
  fetched_at: ORIGIN.fetchedAt,
  fetched_by: ORIGIN.fetchedBy,
};
const parse = (manifest: object): unknown => parseManifest(manifest, "x.json.manifest.json");

describe("a manifest holds what the format says and nothing else", () => {
  it("reads a raw and a bars manifest", () => {
    expect(parse(RAW)).toEqual(RAW);
    expect(parse({ ...RAW, kind: "bars", series: FACTS })).toMatchObject({ series: FACTS });
  });

  it.each([
    [{ ...RAW, fetched: "today" }, /the manifest has keys it does not allow: fetched/],
    [{ ...RAW, series: FACTS }, /the manifest has keys it does not allow: series/],
    [
      { ...RAW, kind: "bars", series: { ...FACTS, side: "mid" } },
      /"series" has keys it does not allow: side/,
    ],
    [{ ...RAW, format: 2 }, /"format" is not 1/],
  ])("refuses a key it does not allow or another format (%#)", (manifest, message) => {
    expect(() => parse(manifest)).toThrow(message);
  });

  it.each([
    [
      "source.parameters.api_key",
      { ...RAW, source: { ...RAW.source, parameters: { api_key: "x" } } },
    ],
    ["source.request", { ...RAW, source: { ...RAW.source, request: "GET /v3?token=abc123" } }],
    [
      "source.headers[0]",
      { ...RAW, source: { ...RAW.source, headers: ["Authorization: Bearer abc123"] } },
    ],
    ["fetched_by", { ...RAW, fetched_by: "curl with the account's password" }],
  ])("refuses what looks like a credential at %s, and does not repeat it", (path, manifest) => {
    expect(() => parse(manifest)).toThrow(`${path} looks like a credential`);
    expect(() => parse(manifest)).not.toThrow(/abc123/);
  });
});
