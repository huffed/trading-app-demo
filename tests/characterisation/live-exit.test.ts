/**
 * E0 (decision 0014; docs/MODERNISATION.md E0): a golden position's stop and target exits through the live engine,
 * the entry through `scanAlgorithm` and each exit through the 5-minute manage tick, `manageActiveAlgorithms`
 * (src/lib/scan/manage.ts), with the database, the feed and the broker stubbed as in live-entry.test.ts.
 *
 * The two golden trades and the harness are tests/helpers/live-exit-harness.ts: the 2026-01-06 10:00Z long, stopped
 * on 2026-01-07, and the 2026-01-19 14:00Z long, which reaches its target on 2026-01-20. After each entry the tick runs
 * 30 s after every bar close, quoting the close, up to the first bar that trades the level (found in the pinned bars);
 * two hours into that bar it is quoted at the level, the first price a market trading through it prints, or at the
 * bar's extreme beyond it. live-exit-no-quote.test.ts runs the same trades with no quote. Where live and golden agree
 * the test asserts them equal; where they differ, an `it.fails` names the Part 2 item and the DEBT id. Every expected
 * value is worked by hand from the pinned bars and the golden trade, as the harness's comments show.
 *
 * Nothing here reaches out: `fetch` throws, the broker registry throws if called, and the bar, quote, cache and
 * calendar modules are mocked. The database is tests/helpers/fake-supabase.ts.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getBrokerAdapter } from "@/lib/brokers/registry";
import {
  ExitHarness,
  HOUR,
  RISK,
  SLIP,
  SPREAD,
  STOP,
  TARGET,
  USER,
  after,
  firstBarTrading,
  goldenOunces,
  goldenTrade,
  wholeLots,
  type Golden,
  type Scenario,
} from "../helpers/live-exit-harness";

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

const fetchStub = vi.fn(() => Promise.reject(new Error("E0 stub: network")));
let h: ExitHarness;

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-01-01T00:00:00.000Z"));
  vi.stubGlobal("fetch", fetchStub);
  vi.stubEnv("OPERATOR_USER_ID", USER);
  h = new ExitHarness();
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

/** The stored level the exit is tried at. */
const levelOf = (s: Scenario): number =>
  h.opened[s.kind === "stop" ? "stop_loss_price" : "take_profit_price"] as number;

describe.each([STOP, TARGET])("E0: a golden $kind exit through the manage tick ($title)", (s) => {
  const golden = goldenTrade(s.signalBar);
  const level = s.kind === "stop" ? s.stop : s.target;
  let held: unknown[];

  beforeEach(async () => {
    await h.enter(s);
    held = await h.tickCloses(s.scanAt, after(s.exitBar, 2 * HOUR), true);
  });

  it("opens at the quote, sized to 0.42% of $100,000, its stop at the swing anchor, its target 2.5 R", () => {
    const { opened } = h;
    expect(opened).toMatchObject({ status: "open", side: "long", entry_price: s.quote });
    const pinned = [s.stop, s.stop, s.target, s.quantity, s.quantity * s.quote];
    const columns = ["stop_loss_price", "initial_stop_loss_price", "take_profit_price"];
    const values = [...columns, "quantity", "notional_value"].map((c) => opened[c] as number);
    values.forEach((v, i) => {
      expect(v).toBeCloseTo(pinned[i], i < 4 ? 5 : 2);
    });
  });

  it("is open at every bar close before the first bar that trades the level, on the golden exit day", () => {
    expect(held).toEqual(Array<string>(s.closesBefore).fill("open"));
    expect(firstBarTrading(level, after(s.signalBar, 4 * HOUR))?.date).toBe(s.exitBar);
    expect(s.exitBar.slice(0, 10)).toBe(golden.exit_date);
  });

  it("has golden's level where live's is, once golden's slipped entry is allowed for", () => {
    const shifted = level + s.shift * (golden.entry_price - s.quote);
    expect(golden.exit_price / (1 - SLIP)).toBeCloseTo(shifted, 4);
  });

  it("has golden's P&L from 0.42% of its equity floored to 0.01 lots, its fills and spread, and its R at that 0.42%", () => {
    const budget = golden.equity_at_entry * RISK;
    const unfloored = budget / (golden.entry_price - s.stop);
    const ounces = Math.floor(unfloored);
    expect([unfloored.toFixed(4), ounces]).toEqual([s.unfloored.toFixed(4), s.ounces]);
    const move = golden.exit_price - golden.entry_price;
    expect(ounces * (move - golden.entry_price * 2 * SPREAD)).toBeCloseTo(golden.pnl, 2);
    expect(golden.pnl / budget).toBeCloseTo(golden.r_nominal, 4);
  });

  quoteAtTheLevel(s, golden);
  quoteThroughTheLevel(s);
});

function quoteAtTheLevel(s: Scenario, golden: Golden): void {
  describe("a quote at the level in that bar", () => {
    const at = after(s.exitBar, 2 * HOUR);
    let reads: string[];

    beforeEach(async () => {
      reads = await h.manage(at, levelOf(s));
    });

    it(`closes there with a ${s.event} event, ${String(s.r)} R, every write accepted`, () => {
      const level = levelOf(s);
      expect(h.stored()).toMatchObject({
        status: "closed",
        exit_reason: s.reason,
        exit_price: level,
        current_price: level,
        closed_at: at,
        unrealized_pnl: 0,
      });
      expect(h.realizedR()).toBeCloseTo(s.r, 6);
      expect(h.db.rows("activity_log").at(-1)).toMatchObject({
        event_type: s.event,
        position_id: h.opened.id,
        details: { exit_price: level, exit_reason: s.reason },
      });
      expect(h.refusedWrites()).toEqual([]);
    });

    it("reads the open positions, the orphan broker closes and the LLM decisions to backfill", () => {
      expect(reads).toEqual(["paper_positions", "paper_positions", "llm_decisions"]);
    });

    it.fails(`names the exit as the backtester does (P1; D-01: ${s.reason} live)`, () => {
      expect(h.stored().exit_reason).toBe(golden.exit_reason);
    });

    it.fails(`fills at the backtester's exit price (P2; D-02: ${s.fillGap})`, () => {
      expect(h.stored().exit_price).toBeCloseTo(golden.exit_price, 4);
    });

    it.fails(
      `holds whole 0.01 lots as the backtester does (P4; D-08: it holds ${String(s.ounces)} of ${String(s.unfloored)} oz)`,
      () => {
        expect(wholeLots(h.opened.quantity as number)).toBe(wholeLots(goldenOunces(golden)));
      }
    );

    it.fails("makes the backtester's R on the ounces held (P2; D-02: its fills and spread)", () => {
      const risk = (h.opened.quantity as number) * (s.quote - s.stop);
      const goldenRisk = goldenOunces(golden) * (golden.entry_price - s.stop);
      expect((h.stored().realized_pnl as number) / risk).toBeCloseTo(golden.pnl / goldenRisk, 2);
    });
  });
}

function quoteThroughTheLevel(s: Scenario): void {
  describe("a quote through the level, at that bar's extreme", () => {
    beforeEach(async () => {
      await h.manage(after(s.exitBar, 2 * HOUR), s.through);
    });

    it(`closes at the quote, not the level: ${String(s.throughR)} R`, () => {
      expect(h.stored()).toMatchObject({
        status: "closed",
        exit_reason: s.reason,
        exit_price: s.through,
      });
      expect(h.realizedR()).toBeCloseTo(s.throughR, 5);
      expect(h.refusedWrites()).toEqual([]);
    });

    it.fails(
      "fills at its stored level, as the backtester does before slippage (audit A5; D-02: live at the quote)",
      () => {
        expect(h.stored().exit_price).toBeCloseTo(levelOf(s), 6);
      }
    );
  });
}
