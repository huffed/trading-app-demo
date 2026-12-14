/**
 * E0 (decision 0014; docs/MODERNISATION.md E0): the pair auto-pause, through the live engine. `evaluateAndPrune`
 * (src/lib/scan/pair-quality.ts) pauses a watchlist pair at 8 or more decided trades (realized P&L not 0) with a win
 * rate of 30% or less. Its one engine caller is the scan's post-close analytics, which `scanAlgorithm` runs only when
 * that scan closed a position; the 5-minute manage tick, `manageActiveAlgorithms`, never runs it, whatever it closes
 * (audit 04 F11; docs/DEBT.md D-06). Case A's `it.fails` sees a fix only inside `manageActiveAlgorithms`: one in the
 * manage route (src/app/api/cron/manage-positions/route.ts), which these tests do not run, would leave it failing.
 *
 * The algorithm is Engulfing25+DailyBias 4h, seeded with one watchlist row and seven closed XAU/USD longs, one win and
 * six losses (by hand below). Its eighth trade is the golden stop of tests/helpers/live-exit-harness.ts, entered by
 * the 2026-01-06 14:00:30Z scan, then ticked by the manage tick 30 s after every bar close. The eighth close is made
 * three ways: with each close quoted, by the manage tick at the stop two hours into the first bar that trades it, then
 * a quiet scan; by the scan instead, at the same moment and quote; and, with no quote, by the scan at the first bar
 * close below the stop. Drift, the other post-close check, returns before it reads a trade: the seeded algorithm has
 * no `backtest_results`.
 *
 * Nothing here reaches out: `fetch` throws, the broker registry throws if called, and the bar, quote, cache and
 * calendar modules are mocked. The database is tests/helpers/fake-supabase.ts.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getBrokerAdapter } from "@/lib/brokers/registry";
import type { ScanResult } from "@/lib/scan/engine";
import { ALGO_ID, ExitHarness, HOUR, STOP, USER, after } from "../helpers/live-exit-harness";
import type { Row } from "../helpers/fake-supabase";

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
vi.mock("@/lib/market-data/twelve-data", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/market-data/twelve-data")>()),
  fetchBatchQuotes: vi.fn(),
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

/**
 * By hand: seven closed longs of December 2025, each 10 oz from 4200 with its stop at 4158, so 1 R = 10 × 42 = $420
 * (0.42% of $100,000). The first reaches its 2.5 R target at 4305 (+$1,050), the other six their stop (−$420 each):
 * 1 win of 7 decided, net 1,050 − 6 × 420 = −$1,470. Each opens at 02:00:30, 06:00:30, 10:00:30, 18:00:30 or
 * 22:00:30Z, at most two in an hour, so no hour reaches the time filter's 5 samples and none is in hour 14, the entry
 * scan's. They close eight hours later, in December: outside every day-scoped halt, the 240-minute re-entry cooldown
 * long over. No broker position id, so the manage tick's orphan pass finds none.
 */
const HOURS = [2, 6, 10, 18, 22, 2, 6];

function december(): Row[] {
  return HOURS.map((hour, i) => {
    const opened = Date.UTC(2025, 11, 1 + i, hour, 0, 30);
    const exit = i === 0 ? 4305 : 4158;
    return {
      user_id: USER,
      algorithm_id: ALGO_ID,
      ticker: "XAU/USD",
      side: "long",
      status: "closed",
      quantity: 10,
      notional_value: 42_000,
      entry_price: 4200,
      stop_loss_price: 4158,
      take_profit_price: 4305,
      current_price: exit,
      exit_price: exit,
      unrealized_pnl: 0,
      realized_pnl: 10 * (exit - 4200),
      exit_reason: i === 0 ? "take_profit" : "stop_loss",
      opened_at: new Date(opened).toISOString(),
      closed_at: new Date(opened + 8 * HOUR).toISOString(),
      broker_position_id: null,
    };
  });
}

/** The algorithm's one watchlist row, unpaused, as the scan route reads it. */
const WATCHLIST: Row = {
  user_id: USER,
  algorithm_id: ALGO_ID,
  ticker: "XAU/USD",
  name: "Gold",
  auto_paused: false,
  auto_paused_at: null,
  auto_paused_reason: null,
};

const fetchStub = vi.fn(() => Promise.reject(new Error("E0 stub: network")));
let h: ExitHarness;

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-01-01T00:00:00.000Z"));
  vi.stubGlobal("fetch", fetchStub);
  vi.stubEnv("OPERATOR_USER_ID", USER);
  h = new ExitHarness({ algorithm_watchlist: [WATCHLIST], paper_positions: december() });
});

afterEach(() => {
  try {
    expect(fetchStub).not.toHaveBeenCalled();
    expect(getBrokerAdapter).not.toHaveBeenCalled();
  } finally {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
    vi.useRealTimers();
    vi.clearAllMocks();
  }
});

/** Two hours into the 2026-01-07 14:00Z bar, the first to trade the stop. */
const AT_STOP = after(STOP.exitBar, 2 * HOUR);

const watchlist = (): Row => h.db.rows("algorithm_watchlist")[0];
const pauseEvents = (): Row[] =>
  h.db.rows("activity_log").filter((r) => r.event_type === "pair_auto_paused");
/** The stored stop, the level a quote at the stop prints. */
const stopLevel = (): number => h.opened.stop_loss_price as number;

/** The reads and writes from this point on. */
function mark(): { reads: () => string[]; writes: () => string[] } {
  const reads = h.db.reads.length;
  const writes = h.db.writes.length;
  return {
    reads: () => h.db.reads.slice(reads),
    writes: () =>
      h.db.writes.slice(writes).map((w) => {
        const event = w.table === "activity_log" ? w.rows[0]?.event_type : undefined;
        return typeof event === "string" ? event : `${w.table} ${w.op}`;
      }),
  };
}

/** The eighth position's close at a stop exit, and the realized P&L it adds. */
function expectStopped(at: string, price: number, r: number): void {
  expect(h.stored()).toMatchObject({
    status: "closed",
    exit_reason: "stop_loss",
    exit_price: price,
    closed_at: at,
  });
  expect(h.realizedR()).toBeCloseTo(r, 5);
  expect(h.refusedWrites()).toEqual([]);
}

describe("E0: the manage tick closes the eighth trade at its stop (2026-01-07 16:00Z)", () => {
  let reads: string[];

  beforeEach(async () => {
    await h.enter(STOP);
    await h.tickCloses(STOP.scanAt, AT_STOP, true);
    reads = await h.manage(AT_STOP, stopLevel());
  });

  /** By hand: 8 decided, 1 win: 1 / 8 = 12.5% ≤ 30%; net −1,470 − 420 = −$1,890. */
  it("closes it at −1 R, which leaves 8 decided trades, 1 win (12.5%), net −$1,890: past the line", () => {
    expectStopped(AT_STOP, stopLevel(), -1);
    const pnl = h.db.rows("paper_positions").map((r) => r.realized_pnl as number);
    expect([pnl.length, pnl.filter((p) => p > 0).length]).toEqual([8, 1]);
    expect(pnl.reduce((a, b) => a + b, 0)).toBeCloseTo(-1890, 6);
  });

  it("does not check the pair: reads no watchlist, leaves it unpaused, logs no pair_auto_paused", () => {
    expect(reads).toEqual(["paper_positions", "paper_positions", "llm_decisions"]);
    expect(watchlist()).toMatchObject({
      auto_paused: false,
      auto_paused_at: null,
      auto_paused_reason: null,
    });
    expect(pauseEvents()).toEqual([]);
  });

  it.fails(
    "auto-pauses the pair once the manage tick's close leaves 8 decided trades at ≤ 30% (audit 04 F11; D-06)",
    () => {
      expect(watchlist().auto_paused).toBe(true);
    }
  );

  /**
   * By hand: the quote is 4446.3, the pinned 15:30Z M30 bar's close, above the stop. The 240-minute cooldown from the
   * 16:00Z stop runs to 20:00Z.
   */
  describe("then a scan at 16:15Z that closes nothing", () => {
    let result: ScanResult;
    let since: ReturnType<typeof mark>;

    beforeEach(async () => {
      since = mark();
      result = await h.scan("2026-01-07T16:15:00.000Z", 4446.3);
    });

    it("closes and opens nothing: the 16:00Z stop's re-entry cooldown blocks the entry", () => {
      expect([result.tickers_scanned, result.positions_closed, result.positions_opened]).toEqual([
        1, 0, 0,
      ]);
      const writes = ["scan_started", "signal_no_action", "scan_completed", "algorithms update"];
      expect(since.writes()).toEqual(writes);
      const blocked = h.db.rows("activity_log").at(-2)?.details as Row | undefined;
      expect(String(blocked?.reason)).toMatch(/^Re-entry cooldown/);
    });

    it("does not check the pair either: no watchlist read, still unpaused, no event", () => {
      expect(since.reads()).not.toContain("algorithm_watchlist");
      expect(watchlist().auto_paused).toBe(false);
      expect(pauseEvents()).toEqual([]);
      expect(h.refusedWrites()).toEqual([]);
    });
  });
});

/** The pause a scan's close makes at `at`, by hand from the closes' realized P&L (`net` the reason's dollars). */
function expectPaused(at: string, net: string, netPnl: number, avgLoss: number): void {
  const reason = `1/8 WR (13%) ≤ threshold 30%, net $${net}`;
  expect(watchlist()).toMatchObject({
    auto_paused: true,
    auto_paused_at: at,
    auto_paused_reason: reason,
  });
  expect(pauseEvents()).toEqual([
    expect.objectContaining({
      algorithm_id: ALGO_ID,
      ticker: "XAU/USD",
      details: {
        reason,
        stats: {
          ticker: "XAU/USD",
          trades: 8,
          wins: 1,
          losses: 7,
          win_rate: 0.125,
          net_pnl: expect.closeTo(netPnl, 5) as number,
          avg_win: 1050,
          avg_loss: expect.closeTo(avgLoss, 5) as number,
        },
      },
    }),
  ]);
}

/**
 * By hand: the eighth close is 9.492642 × (4423.920203 − 4468.165) = −$420.00, so net −1,470 − 420 = −$1,890 and the
 * average loss (−2,520 − 420) / 7 = −$420; 1 win of 8 is 0.125. The reason's figures are JavaScript's toFixed(0):
 * 12.5 → "13", 0.3 × 100 → "30", −1,890 → "-1890".
 */
describe("E0: the scan closes the eighth trade at its stop instead (2026-01-07 16:00Z)", () => {
  let result: ScanResult;
  let since: ReturnType<typeof mark>;

  beforeEach(async () => {
    await h.enter(STOP);
    await h.tickCloses(STOP.scanAt, AT_STOP, true);
    since = mark();
    result = await h.scan(AT_STOP, stopLevel());
  });

  it("closes it at −1 R", () => {
    expect([result.positions_closed, result.positions_opened]).toEqual([1, 0]);
    expectStopped(AT_STOP, stopLevel(), -1);
  });

  it("auto-pauses the pair, 1/8 WR (13%), net $-1890, and logs pair_auto_paused with the stats", () => {
    expectPaused(AT_STOP, "-1890", -1890, -420);
  });

  it("checks after scan_completed: the watchlist, the reset time, the closed trades, drift's baseline", () => {
    expect(since.reads().slice(-4)).toEqual([
      "algorithm_watchlist",
      "algorithms",
      "paper_positions",
      "algorithms",
    ]);
    const writes = since.writes();
    expect(writes).toContain("stop_loss_hit");
    expect(writes.indexOf("stop_loss_hit")).toBeLessThan(writes.indexOf("scan_completed"));
    expect(writes.slice(-4)).toEqual([
      "scan_completed",
      "algorithm_watchlist update",
      "pair_auto_paused",
      "algorithms update",
    ]);
  });
});

/**
 * By hand (as live-exit-no-quote.test.ts): no close is at or below the stop 4423.920203 until the 2026-01-08 10:00Z
 * bar's 4423.835, which the 14:00:30Z scan sees: (4423.835 − 4468.165) / 44.244797 = −1.001926 R, or
 * 420 × −44.33 / 44.244797 = −$420.808802. Net −1,470 − 420.808802 = −$1,890.808802, "-1891" in the reason; average loss
 * (−2,520 − 420.808802) / 7 = −$420.115543.
 */
describe("E0: with no quote, the scan closes the eighth trade at a bar close (2026-01-08 14:00:30Z)", () => {
  const at = "2026-01-08T14:00:30.000Z";
  let held: unknown[];
  let result: ScanResult;

  beforeEach(async () => {
    await h.enter(STOP);
    held = await h.tickCloses(STOP.scanAt, "2026-01-08T10:00:30.000Z", false);
    result = await h.scan(at, null);
  });

  it("closes it at the 10:00Z bar's close, 4423.835: −1.001926 R", () => {
    expect(held).toEqual(Array<string>(11).fill("open"));
    expect([result.positions_closed, result.positions_opened]).toEqual([1, 0]);
    expectStopped(at, 4423.835, -1.001926);
  });

  it("auto-pauses the pair, 1/8 WR (13%), net $-1891", () => {
    expectPaused(at, "-1891", -1890.808802, -420.115543);
  });

  it.fails(
    "fills at its stored stop, as the backtester does before slippage (P2; D-02: the scan fills at the bar's close; D-04: with no quote, silently)",
    () => {
      expect(h.stored().exit_price).toBeCloseTo(stopLevel(), 6);
    }
  );
});
