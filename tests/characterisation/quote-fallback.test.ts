/**
 * E0 (decision 0014, its condition 3 as amended by decision 0016 (#362; amends decision 0014's condition 3);
 * docs/MODERNISATION.md E0): the quote's own code. Lead 1 of the audit's status of 2026-12-14 is that live fills were
 * booked at a 4h bar's close, which is what the engine does when it has no quote. The other E0 files mock
 * `fetchBatchQuotes` (src/lib/market-data/twelve-data.ts:85-123) as a module, so its code never runs. Here it runs,
 * and it has two ways to give no price that leave no sign: a non-OK status makes it throw (:97-99), and the manage tick
 * (src/lib/scan/manage.ts:120-124) and the scan (src/lib/scan/engine.ts:170-176) swallow the throw; a 200 whose body
 * has no price gives an empty Map and no throw (:104-120). Each is pinned for the manage tick, the entry scan and a
 * scan at the stop, beside the ordinary case, a 200 with a price. The trade is the golden stop of
 * tests/helpers/live-exit-harness.ts, its levels worked by hand there and in the comments below.
 *
 * `fetch` answers one upstream address, exactly: Twelve Data's /price as `fetchBatchQuotes` builds it for the
 * fixture's one ticker with a dummy key, `https://api.twelvedata.com/price?symbol=XAU%2FUSD&apikey=e0-dummy-key`.
 * Every other call rejects, and every test checks each call made. The replies are held in tests/fixtures/twelve-data/,
 * and tests/helpers/twelve-data-feed.ts gives each one's source. The day's-credits refusal as HTTP 429 with the body
 * Twelve Data sent the host's key on 2026-12-14: read at /api_usage, so at /price its status and body alike are
 * unverified (decision 0016). The same body as HTTP 200: D-04 says quote failures include HTTP-200 error bodies, and
 * the audit's review/log.md:161 says a quota-exhausted reply is one, from a code read, not a reply read; this
 * status-and-body pair was never observed. Which of the two /price sends is not settled, so both are pinned. A held
 * reply does not change once merged: a different reply is a new file. The broker registry throws if called; the bar,
 * cache and calendar modules are mocked as in live-exit.test.ts. The database is tests/helpers/fake-supabase.ts.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getBrokerAdapter } from "@/lib/brokers/registry";
import { fetchBatchQuotes } from "@/lib/market-data/twelve-data";
import type { ScanResult } from "@/lib/scan/engine";
import { ExitHarness, HOUR, STOP, USER, after } from "../helpers/live-exit-harness";
import {
  DUMMY_KEY,
  PRICE_URL,
  PriceFeed,
  heldReply,
  observe,
  priced,
  writes,
  type Reply,
  type Trace,
} from "../helpers/twelve-data-feed";

vi.mock("@/lib/market-data/prices", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/market-data/prices")>()),
  getFreshPricesForScan: vi.fn(),
  fetchDailyPrices: vi.fn(() => Promise.reject(new Error("E0 stub: fetchDailyPrices"))),
}));
vi.mock("@/lib/market-data/price-cache", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/market-data/price-cache")>()),
  getCachedPrices: vi.fn(),
  savePricesToCache: vi.fn(() => Promise.resolve()),
}));
vi.mock("@/lib/market-data/economic-calendar", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/market-data/economic-calendar")>()),
  fetchEconomicCalendar: vi.fn(() => Promise.resolve([])),
}));
vi.mock("@/lib/brokers/registry", () => ({
  getBrokerAdapter: vi.fn(() => {
    throw new Error("E0 stub: the broker adapter was reached");
  }),
}));

const FAILURES = [
  { name: "the day's-credits refusal as a 429", reply: heldReply("quota-refused-429") },
  { name: "the same refusal as a 200", reply: heldReply("quota-refused-200") },
];

const feed = new PriceFeed();
const LEVELS = ["debug", "info", "log", "warn", "error"] as const;
const logged: unknown[][] = [];
let h: ExitHarness;
/** A second database seeded at the same moment, for the same steps with Twelve Data quoting the fallback's price. */
let twin: ExitHarness;

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-01-01T00:00:00.000Z"));
  vi.stubGlobal("fetch", feed.fetch);
  vi.stubEnv("OPERATOR_USER_ID", USER);
  vi.stubEnv("TWELVE_DATA_API_KEY", DUMMY_KEY);
  logged.length = 0;
  for (const level of LEVELS) {
    vi.spyOn(console, level).mockImplementation((...args: unknown[]) => {
      logged.push([level, ...args]);
    });
  }
  h = new ExitHarness();
  twin = new ExitHarness();
});

afterEach(() => {
  try {
    for (const call of feed.fetch.mock.calls) expect(call).toEqual([PRICE_URL]);
    expect(getBrokerAdapter).not.toHaveBeenCalled();
  } finally {
    feed.reset();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
    vi.useRealTimers();
    vi.clearAllMocks();
  }
});

/** Runs `step` on `x`'s database with Twelve Data giving `r`, and returns what it did. */
const watch = (x: ExitHarness, r: Reply, step: () => Promise<unknown>): Promise<Trace> =>
  observe({ feed, logged, db: x.db }, r, step);

/** The golden stop's long, entered by the 2026-01-06 14:00:30Z scan with Twelve Data quoting the scenario's quote. */
async function enter(x: ExitHarness): Promise<void> {
  feed.reply = priced(STOP.quote);
  await x.enter(STOP, "upstream");
}

/** Two hours into the 2026-01-07 14:00Z bar, the first to trade the stop. */
const AT_STOP = after(STOP.exitBar, 2 * HOUR);
/**
 * By hand: at 16:00Z the last closed bar is 2026-01-07 10:00Z, its close 4452.96, above the stop 4423.920203; a mark
 * there is 9.492642 × (4452.96 − 4468.165) = −$144.335616.
 */
const LAST_CLOSE = 4452.96;
const MARK_PNL = -144.335616;

const storedStop = (x: ExitHarness): number => x.opened.stop_loss_price as number;

describe("E0: fetchBatchQuotes itself on each held refusal: two routes to no price", () => {
  it('rejects on the 429 with "Twelve Data batch price failed: 429", asking the one address once', async () => {
    feed.reply = heldReply("quota-refused-429");
    await expect(fetchBatchQuotes(["XAU/USD"])).rejects.toThrow(
      "Twelve Data batch price failed: 429"
    );
    expect(feed.fetch.mock.calls).toEqual([[PRICE_URL]]);
  });

  it("resolves the 200 to an empty Map, with no throw, asking the one address once", async () => {
    feed.reply = heldReply("quota-refused-200");
    await expect(fetchBatchQuotes(["XAU/USD"])).resolves.toEqual(new Map());
    expect(feed.fetch.mock.calls).toEqual([[PRICE_URL]]);
  });
});

describe("E0: the manage tick two hours into the bar that trades the stop (2026-01-07 16:00Z)", () => {
  describe("Twelve Data quoting the stored stop", () => {
    let t: Trace;

    beforeEach(async () => {
      await enter(h);
      t = await watch(h, priced(storedStop(h)), () => h.manage(AT_STOP, "upstream"));
    });

    it("asks the one address and closes there, at the stored stop: −1 R, a stop_loss_hit event, nothing logged", () => {
      expect(t.asked).toEqual([[PRICE_URL]]);
      expect(h.stored()).toMatchObject({
        status: "closed",
        exit_reason: "stop_loss",
        exit_price: storedStop(h),
        closed_at: AT_STOP,
      });
      expect(h.realizedR()).toBeCloseTo(-1, 6);
      expect(writes(t)).toEqual(["paper_positions update", "stop_loss_hit"]);
      expect(t.logged).toEqual([]);
      expect(h.refusedWrites()).toEqual([]);
    });
  });

  describe.each(FAILURES)("Twelve Data giving $name", ({ reply: failure }) => {
    let t: Trace;
    let quotedAtTheClose: Trace;

    beforeEach(async () => {
      await enter(h);
      t = await watch(h, failure, () => h.manage(AT_STOP, "upstream"));
      await enter(twin);
      quotedAtTheClose = await watch(twin, priced(LAST_CLOSE), () =>
        twin.manage(AT_STOP, "upstream")
      );
    });

    it("asks the one address once, throws nothing and reports no error", () => {
      expect(t.asked).toEqual([[PRICE_URL]]);
    });

    it("stays open, marked at the last close, 4452.96 (−$144.34), the stop not taken", () => {
      expect(h.stored()).toMatchObject({ status: "open", current_price: LAST_CLOSE });
      expect(h.stored().exit_reason ?? null).toBeNull();
      expect(h.stored().unrealized_pnl).toBeCloseTo(MARK_PNL, 5);
      expect(h.refusedWrites()).toEqual([]);
    });

    it("logs nothing and records no event: its one write is the position's mark", () => {
      expect(t.logged).toEqual([]);
      expect(writes(t)).toEqual(["paper_positions update"]);
    });

    it("writes and logs exactly what a 200 quoting that close does", () => {
      expect(t).toEqual(quotedAtTheClose);
    });

    it.fails(
      "is told apart from a 200 quoting the bar's close (D-04: the fallback is silent)",
      () => {
        expect(t).not.toEqual(quotedAtTheClose);
      }
    );
  });
});

/**
 * By hand: the signal bar's (2026-01-06 10:00Z) close is 4468.09; from it the stop distance is 4468.09 − 4423.920203 =
 * 44.169797, the quantity 420 / 44.169797 = 9.508760 and the target 4468.09 + 2.5 × 44.169797 = 4578.514492
 * (as live-entry.test.ts's no-quote case). From the quote 4468.165 they are 9.492642 and 4578.776992.
 */
describe("E0: the entry scan (2026-01-06 14:00:30Z)", () => {
  const SIGNAL_CLOSE = 4468.09;
  const ENTRY_WRITES = [
    "scan_started",
    "signal_detected",
    "paper_positions insert",
    "position_opened",
    "scan_completed",
    "algorithms update",
  ];

  describe("Twelve Data quoting the scenario's quote", () => {
    let t: Trace;

    beforeEach(async () => {
      t = await watch(h, priced(STOP.quote), () => h.scan(STOP.scanAt, "upstream"));
    });

    it("asks the one address and opens at the quote, 4468.165, sized and targeted from it, nothing logged", () => {
      expect(t.asked).toEqual([[PRICE_URL]]);
      expect(h.stored()).toMatchObject({ status: "open", entry_price: STOP.quote });
      expect(h.stored().take_profit_price).toBeCloseTo(STOP.target, 5);
      expect(h.stored().quantity).toBeCloseTo(STOP.quantity, 5);
      expect(writes(t)).toEqual(ENTRY_WRITES);
      expect(t.logged).toEqual([]);
    });
  });

  describe.each(FAILURES)("Twelve Data giving $name", ({ reply: failure }) => {
    let t: Trace;
    let result: ScanResult;
    let quotedAtTheClose: Trace;

    beforeEach(async () => {
      t = await watch(h, failure, async () => {
        result = await h.scan(STOP.scanAt, "upstream");
      });
      quotedAtTheClose = await watch(twin, priced(SIGNAL_CLOSE), () =>
        twin.scan(STOP.scanAt, "upstream")
      );
    });

    it("asks the one address once and opens anyway, with no error", () => {
      expect(t.asked).toEqual([[PRICE_URL]]);
      expect([result.errors, result.positions_opened]).toEqual([[], 1]);
    });

    it("books the entry at the signal bar's close, 4468.09, and sizes and targets from it", () => {
      expect(h.stored()).toMatchObject({
        status: "open",
        entry_price: SIGNAL_CLOSE,
        current_price: SIGNAL_CLOSE,
      });
      const values = ["stop_loss_price", "take_profit_price", "quantity"].map(
        (c) => h.stored()[c] as number
      );
      [STOP.stop, 4578.514492, 9.50876].forEach((v, i) => {
        expect(values[i]).toBeCloseTo(v, 5);
      });
      expect(h.refusedWrites()).toEqual([]);
    });

    it("logs nothing; its writes are a quoted entry's, its position_opened the close's price", () => {
      expect(t.logged).toEqual([]);
      expect(writes(t)).toEqual(ENTRY_WRITES);
      const opened = h.db.rows("activity_log").find((r) => r.event_type === "position_opened");
      expect(opened?.details).toMatchObject({ entry_price: SIGNAL_CLOSE });
    });

    it("writes and logs exactly what a 200 quoting that close does", () => {
      expect(t).toEqual(quotedAtTheClose);
    });

    it.fails(
      "is told apart from a 200 quoting the bar's close (D-04: the fallback is silent)",
      () => {
        expect(t).not.toEqual(quotedAtTheClose);
      }
    );
  });
});

describe("E0: a scan two hours into the bar that trades the stop (2026-01-07 16:00Z)", () => {
  describe("Twelve Data quoting the stored stop", () => {
    let t: Trace;
    let result: ScanResult;

    beforeEach(async () => {
      await enter(h);
      t = await watch(h, priced(storedStop(h)), async () => {
        result = await h.scan(AT_STOP, "upstream");
      });
    });

    it("asks the one address and closes there, at the stored stop: −1 R, nothing logged", () => {
      expect(t.asked).toEqual([[PRICE_URL]]);
      expect([result.positions_closed, result.positions_opened]).toEqual([1, 0]);
      expect(h.stored()).toMatchObject({
        status: "closed",
        exit_reason: "stop_loss",
        exit_price: storedStop(h),
        closed_at: AT_STOP,
      });
      expect(h.realizedR()).toBeCloseTo(-1, 6);
      expect(writes(t)).toEqual([
        "scan_started",
        "paper_positions update",
        "stop_loss_hit",
        "signal_no_action",
        "scan_completed",
        "algorithms update",
      ]);
      expect(t.logged).toEqual([]);
      expect(h.refusedWrites()).toEqual([]);
    });
  });

  describe.each(FAILURES)("Twelve Data giving $name", ({ reply: failure }) => {
    let t: Trace;
    let result: ScanResult;
    let quotedAtTheClose: Trace;

    beforeEach(async () => {
      await enter(h);
      t = await watch(h, failure, async () => {
        result = await h.scan(AT_STOP, "upstream");
      });
      await enter(twin);
      quotedAtTheClose = await watch(twin, priced(LAST_CLOSE), () =>
        twin.scan(AT_STOP, "upstream")
      );
    });

    it("asks the one address once and reports the position updated, not closed, with no error", () => {
      expect(t.asked).toEqual([[PRICE_URL]]);
      expect(result).toMatchObject({ errors: [], positions_closed: 0, positions_updated: 1 });
    });

    it("stays open, marked at the last close, 4452.96 (−$144.34), the stop not taken", () => {
      expect(h.stored()).toMatchObject({ status: "open", current_price: LAST_CLOSE });
      expect(h.stored().exit_reason ?? null).toBeNull();
      expect(h.stored().unrealized_pnl).toBeCloseTo(MARK_PNL, 5);
      expect(h.refusedWrites()).toEqual([]);
    });

    it("logs nothing; it writes the mark, the scan's events and last_scanned_at, none about the quote", () => {
      expect(t.logged).toEqual([]);
      expect(writes(t)).toEqual([
        "scan_started",
        "paper_positions update",
        "signal_no_action",
        "scan_completed",
        "algorithms update",
      ]);
    });

    it("writes and logs exactly what a 200 quoting that close does", () => {
      expect(t).toEqual(quotedAtTheClose);
    });

    it.fails(
      "is told apart from a 200 quoting the bar's close (D-04: the fallback is silent)",
      () => {
        expect(t).not.toEqual(quotedAtTheClose);
      }
    );
  });
});
