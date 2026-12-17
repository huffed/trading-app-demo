/**
 * The named-time registry's refusals and shape: a date in no range, an
 * unverified range unless allowed, a skipped or repeated wall time; which
 * ranges the audit's reads of 16 December verify; and a malformed registry.
 * named-times.test.ts holds R3.2's clock proofs.
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { NEW_YORK } from "./clocks";
import {
  type NamedTime,
  NAMED_TIMES,
  checkNamedTimes,
  instantOf,
  namedTime,
  namedTimeInstant,
  rangeOn,
} from "./named-times";

const iso = (s: string): number => Date.parse(s);
const ALLOW = { unverified: "allow" } as const;

const HOST_ZONES = [
  ["UTC", 0],
  ["Asia/Kathmandu", -345],
  ["America/Los_Angeles", 480],
] as const;

function underHostZone(zone: string, offsetJan2026: number): void {
  const saved = process.env.TZ;
  beforeAll(() => {
    process.env.TZ = zone;
  });
  afterAll(() => {
    if (saved === undefined) delete process.env.TZ;
    else process.env.TZ = saved;
  });
  it("runs under the host zone it names", () => {
    expect(new Date(iso("2026-01-01T12:00:00Z")).getTimezoneOffset()).toBe(offsetJan2026);
  });
}

const sample = (at: string, verified = false, windowFrom?: string): NamedTime => ({
  id: "sample",
  zone: NEW_YORK,
  ranges: [
    {
      from: "2007-01-01",
      at,
      ...(windowFrom === undefined ? {} : { windowFrom }),
      source: { kind: "memory", reference: "a test" },
      verified,
    },
  ],
});

describe.each(HOST_ZONES)("refusals, host zone %s", (hostZone, offsetJan2026) => {
  underHostZone(hostZone, offsetJan2026);

  it("refuses a date outside every range and a date the calendar lacks", () => {
    expect(() => namedTimeInstant("lbma-gold-pm", "2006-12-31", ALLOW)).toThrow(
      /no range of lbma-gold-pm/
    );
    expect(() => namedTimeInstant("nyse-close", "2026-02-30", ALLOW)).toThrow(
      /not a calendar date/
    );
  });

  it("refuses an unverified range unless the caller allows it", () => {
    expect(() => namedTimeInstant("comex-gold-settlement", "2020-03-02")).toThrow(
      /comex-gold-settlement on 2020-03-02 is unverified.*pass \{ unverified: "allow" \}/
    );
    expect(namedTimeInstant("comex-gold-settlement", "2020-03-02", ALLOW)).toBe(
      iso("2020-03-02T18:30:00Z")
    );
    expect(namedTimeInstant("comex-gold-settlement", "2026-12-16")).toBe(
      iso("2026-12-16T18:30:00Z")
    );
    expect(() => namedTimeInstant("tokyo-close", "2024-11-01")).toThrow(/is unverified/);
    expect(namedTimeInstant("tokyo-close", "2024-11-05")).toBe(iso("2024-11-05T06:30:00Z"));
    expect(() => instantOf(sample("08:00"), "2026-03-09", { unverified: "refuse" })).toThrow(
      /is unverified/
    );
  });

  it("refuses a wall time the zone skips or repeats that day", () => {
    expect(() => instantOf(sample("02:30"), "2026-03-08", ALLOW)).toThrow(/does not exist/);
    expect(() => instantOf(sample("01:30"), "2026-11-01", ALLOW)).toThrow(/occurs twice/);
    expect(instantOf(sample("02:30"), "2026-03-09", ALLOW)).toBe(iso("2026-03-09T06:30:00Z"));
  });

  it("refuses the days between the Tokyo close's two times, and its random close from 12 October 2027", () => {
    expect(rangeOn(namedTime("tokyo-close"), "2024-11-01").at).toBe("15:00");
    expect(rangeOn(namedTime("tokyo-close"), "2024-11-05").at).toBe("15:30");
    for (const day of ["2024-11-02", "2024-11-03", "2024-11-04", "2027-10-12"]) {
      expect(() => namedTimeInstant("tokyo-close", day, ALLOW)).toThrow(/no range of tokyo-close/);
    }
    expect(() => namedTimeInstant("osaka-nikkei-futures-close", "2024-11-04", ALLOW)).toThrow(
      /no range of osaka-nikkei-futures-close/
    );
    // Listed by 07 R3.2 but not recorded as read, so refused unless the caller allows it.
    expect(() => namedTimeInstant("osaka-nikkei-futures-close", "2026-03-09")).toThrow(
      /unverified/
    );
  });
});

const SETTLEMENTS = [
  "comex-gold-settlement",
  "comex-silver-settlement",
  "nymex-platinum-settlement",
] as const;

describe.each(HOST_ZONES)("which ranges are verified, host zone %s", (hostZone, offset) => {
  underHostZone(hostZone, offset);

  it("verifies only the audit's reads of 16 December 2026, each from its exchange", () => {
    const verified = NAMED_TIMES.flatMap((t) =>
      t.ranges
        .filter((r) => r.verified)
        .map((r) => `${t.id} ${r.from} ${r.source.kind} ${r.source.readOn ?? "unread"}`)
    );
    expect(verified).toEqual([
      "tokyo-close 2024-11-05 exchange 2026-12-16",
      "comex-gold-settlement 2026-12-16 exchange 2026-12-16",
      "comex-silver-settlement 2026-12-16 exchange 2026-12-16",
      "nymex-platinum-settlement 2026-12-16 exchange 2026-12-16",
    ]);
    // The Tokyo 15:00 range cites the read that gives its end, but the read does not give its start.
    const partlyRead = NAMED_TIMES.flatMap((t) =>
      t.ranges.filter((r) => !r.verified && r.source.readOn !== undefined).map(() => t.id)
    );
    expect(partlyRead).toEqual(["tokyo-close"]);
    const ranges = NAMED_TIMES.flatMap((t) => t.ranges);
    expect(ranges.filter((r) => r.source.reference.length < 20)).toEqual([]);
  });

  it("holds each CME settlement's window from 16 December 2026; the years before are unverified", () => {
    const seen = SETTLEMENTS.map((id) => {
      const before = rangeOn(namedTime(id), "2026-12-15");
      const after = rangeOn(namedTime(id), "2026-12-16");
      return [before.verified, before.windowFrom, after.verified, after.windowFrom, after.at];
    });
    expect(seen).toEqual([
      [false, undefined, true, "13:29", "13:30"],
      [false, undefined, true, "13:24", "13:25"],
      [false, undefined, true, "13:03", "13:05"],
    ]);
  });

  it("cites the CME wiki page versions the MM draft records", () => {
    const versions = SETTLEMENTS.map(
      (id) =>
        /version \d+ \(\d{4}-\d{2}-\d{2}\)/.exec(
          rangeOn(namedTime(id), "2026-12-16").source.reference
        )?.[0]
    );
    expect(versions).toEqual([
      "version 10 (2026-04-15)",
      "version 7 (2026-02-10)",
      "version 3 (2025-10-13)",
    ]);
  });
});

describe.each(HOST_ZONES)("a malformed registry, host zone %s", (hostZone, offset) => {
  underHostZone(hostZone, offset);

  it("refuses a malformed read date", () => {
    const badRead: NamedTime = {
      id: "sample",
      zone: NEW_YORK,
      ranges: [
        {
          from: "2007-01-01",
          at: "08:00",
          source: { kind: "exchange", reference: "a test", readOn: "2026-13-01" },
          verified: true,
        },
      ],
    };
    expect(() => {
      checkNamedTimes([badRead]);
    }).toThrow(/not a calendar date/);
  });

  it("refuses a malformed registry", () => {
    expect(() => {
      checkNamedTimes([sample("08:00", true)]);
    }).toThrow(/exchange read/);
    expect(() => {
      checkNamedTimes([sample("8:00")]);
    }).toThrow(/HH:MM/);
    expect(() => {
      checkNamedTimes([sample("13:30", false, "1:29")]);
    }).toThrow(/HH:MM/);
    expect(() => {
      checkNamedTimes([sample("13:30", false, "13:30")]);
    }).toThrow(/window does not start before it ends/);
    expect(() => {
      checkNamedTimes([sample("13:30", false, "13:29")]);
    }).not.toThrow();
    expect(() => {
      checkNamedTimes([{ ...sample("08:00"), zone: "Mars/Olympus" }]);
    }).toThrow();
    expect(() => {
      checkNamedTimes([sample("08:00"), sample("09:00")]);
    }).toThrow(/id repeats/);
    const open = sample("08:00").ranges;
    expect(() => {
      checkNamedTimes([{ ...sample("08:00"), ranges: [...open, ...open] }]);
    }).toThrow(/overlap/);
  });
});
