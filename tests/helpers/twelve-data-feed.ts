/**
 * Twelve Data's /price for E0, under decision 0016 (#362; amends decision 0014's condition 3): a `fetch` that
 * answers one upstream address, exactly as `fetchBatchQuotes` (src/lib/market-data/twelve-data.ts:85-123) builds it
 * for XAU/USD alone with a dummy key, scheme, host, path and query alike, and rejects every other call; and `observe`,
 * which records what one engine call asked, logged and wrote. Used by tests/characterisation/quote-fallback.test.ts.
 *
 * The replies are held in tests/fixtures/twelve-data/, each file with its source. A held reply does not change once
 * merged: a different reply is a new file.
 * - quota-refused-429.json: HTTP 429 and its body, as Twelve Data answered the host's key on 2026-12-14 at 22:10:44Z.
 *   That call was to /api_usage, and was itself refused. At /price this reply, status and body alike, is unverified:
 *   it was read at /api_usage (decision 0016).
 * - quota-refused-200.json: the same body with HTTP 200. D-04 says quote failures include HTTP-200 error bodies; the
 *   audit's review/log.md:161 (branch review/skeptical-audit-2026-10) says a quota-exhausted reply is one, from a code
 *   read, not a reply read. This status-and-body pair was never observed. As evidence only: Twelve Data does send
 *   error bodies with a 2xx status, since the message at scripts/archive/2026-06-18/wf-run-20260501-154122.log line 15
 *   came from /time_series through code that reads it only after `res.ok` (twelve-data.ts as at 358dda0, lines
 *   152-158).
 * Which of the two /price sends when the day's credits are spent is not settled: the /api_usage read says 429; D-04 and
 * the audit say 200.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { vi } from "vitest";
import type { FakeDatabase, Row } from "./fake-supabase";

export const DUMMY_KEY = "e0-dummy-key";

/** The one address the feed answers. */
export const PRICE_URL = `https://api.twelvedata.com/price?symbol=XAU%2FUSD&apikey=${DUMMY_KEY}`;

export interface Reply {
  status: number;
  body: string;
}

/** A held reply: tests/fixtures/twelve-data/<name>.json, which must give a numeric `status` and a string `body`. */
export function heldReply(name: string): Reply {
  const path = join(__dirname, "..", "fixtures", "twelve-data", `${name}.json`);
  const { status, body } = JSON.parse(readFileSync(path, "utf8")) as Record<string, unknown>;
  if (typeof status !== "number" || typeof body !== "string") {
    throw new Error(`${path}: a held reply needs a numeric status and a string body`);
  }
  return { status, body };
}

/**
 * A 200 with a price. Its shape is the one-ticker reply of Twelve Data's /price docs
 * (https://twelvedata.com/docs/market-data/real-time-price, "Latest price", read 2026-12-14): `{"price": "200.99001"}`,
 * one attribute, `price`, a string, "Real-time or the latest available price"; the page shows no multi-ticker reply.
 * Only the price's value is constructed.
 */
export const priced = (price: number): Reply => ({
  status: 200,
  body: JSON.stringify({ price: String(price) }),
});

/**
 * A `fetch` stand-in: PRICE_URL gets the reply last set, and rejects while none is; any other call rejects, as
 * decision 0014's stub does. `reset()` clears the reply.
 */
export class PriceFeed {
  reply: Reply | null = null;

  readonly fetch = vi.fn((input: unknown) => {
    if (input !== PRICE_URL) return Promise.reject(new Error("E0 stub: network"));
    if (this.reply === null) return Promise.reject(new Error("E0 stub: no reply set"));
    return Promise.resolve(new Response(this.reply.body, { status: this.reply.status }));
  });

  reset(): void {
    this.reply = null;
  }
}

/** What one engine call did: the calls `fetch` got, the console lines, and the writes, their random ids masked. */
export interface Trace {
  asked: unknown[][];
  logged: unknown[][];
  written: { table: string; op: string; rows: Row[] }[];
}

const UUID = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/g;

/** Runs `step` with the feed giving `r`; `logged` is the array the test's console spies push to. */
export async function observe(
  at: { feed: PriceFeed; logged: unknown[][]; db: FakeDatabase },
  r: Reply,
  step: () => Promise<unknown>
): Promise<Trace> {
  at.feed.reply = r;
  const from = [at.feed.fetch.mock.calls.length, at.logged.length, at.db.writes.length] as const;
  await step();
  const written = at.db.writes
    .slice(from[2])
    .map((w) => ({ table: w.table, op: w.op, rows: w.rows }));
  return {
    asked: at.feed.fetch.mock.calls.slice(from[0]),
    logged: at.logged.slice(from[1]),
    written: JSON.parse(JSON.stringify(written).replace(UUID, "<id>")) as Trace["written"],
  };
}

/** A trace's writes as `table op`, or the event an activity_log row records. */
export const writes = (t: Trace): string[] =>
  t.written.map((w) => {
    const event = w.table === "activity_log" ? w.rows[0]?.event_type : undefined;
    return typeof event === "string" ? event : `${w.table} ${w.op}`;
  });
