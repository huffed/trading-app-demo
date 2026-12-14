/**
 * E0 (decision 0014; docs/MODERNISATION.md E0): the golden stop and target of live-exit.test.ts with no quote at all,
 * the live engine's fallback to the last bar close (D-04: silently). After the entry through `scanAlgorithm` the
 * 5-minute manage tick, `manageActiveAlgorithms`, runs 30 s after every bar close until it exits. Every expected value
 * is worked by hand from the pinned bars (tests/helpers/live-exit-harness.ts has the trades and the levels).
 *
 * Nothing here reaches out: `fetch` throws, the broker registry throws if called, and the bar, quote, cache and
 * calendar modules are mocked. The database is tests/helpers/fake-supabase.ts.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getBrokerAdapter } from "@/lib/brokers/registry";
import { ExitHarness, STOP, TARGET, USER, goldenTrade } from "../helpers/live-exit-harness";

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

/**
 * By hand: the closes after the entry are 4489.51, 4494.635, 4465.58, 4454.38, 4463.59, 4452.96, 4451.93 and 4456.65
 * through 2026-01-07, all above the stop 4423.920203; on 2026-01-08 4448.4, 4425.815 and 4432.77 are too, and the
 * 10:00Z bar's 4423.835 is the first at or below it, seen at 14:00:30Z: (4423.835 − 4468.165) / 44.244797 = −1.001926 R.
 */
describe("E0: the golden stop with no quote, on bar closes alone (2026-01-06 10:00Z long)", () => {
  const golden = goldenTrade(STOP.signalBar);
  let held: unknown[];
  let mark: unknown;

  beforeEach(async () => {
    await h.enter(STOP);
    held = await h.tickCloses(STOP.scanAt, "2026-01-07T22:00:30.000Z", false);
    mark = h.stored().current_price;
    held.push(
      ...(await h.tickCloses("2026-01-07T22:00:30.000Z", "2026-01-08T14:00:30.000Z", false))
    );
  });

  it("stays open through the golden exit day, marked at its last close (4456.65)", () => {
    expect(held.slice(0, 8)).toEqual(Array<string>(8).fill("open"));
    expect(mark).toBe(4456.65);
  });

  it("takes the stop a day late, at 2026-01-08 14:00:30Z on the 10:00Z bar's close (4423.835)", () => {
    expect(held).toEqual([...Array<string>(11).fill("open"), "closed"]);
    expect(h.stored()).toMatchObject({
      exit_reason: "stop_loss",
      exit_price: 4423.835,
      closed_at: "2026-01-08T14:00:30.000Z",
    });
    expect(h.realizedR()).toBeCloseTo(-1.001926, 5);
    expect(h.refusedWrites()).toEqual([]);
  });

  it.fails(
    "closes on the golden exit day (P2; D-02: live detects on a price, the backtester on the bar's low; D-04: with no quote, on a close)",
    () => {
      expect(String(h.stored().closed_at).slice(0, 10)).toBe(golden.exit_date);
    }
  );
});

/**
 * By hand: the closes after the entry are 4670.295, 4669.805, 4714.63, 4732.51, 4737.265 and 4759.19, all below the
 * target 4760.065660; the 18:00Z bar's 4763.37 is the first at or above it, seen at 22:00:30Z on 2026-01-20:
 * (4763.37 − 4676.35) / 33.486264 = 2.598677 R.
 */
describe("E0: the golden target with no quote, on bar closes alone (2026-01-19 14:00Z long)", () => {
  const golden = goldenTrade(TARGET.signalBar);
  let held: unknown[];

  beforeEach(async () => {
    await h.enter(TARGET);
    held = await h.tickCloses(TARGET.scanAt, "2026-01-20T22:00:30.000Z", false);
  });

  it("closes at the first close through the target, the 18:00Z bar's (4763.37), on the golden exit day", () => {
    expect(held).toEqual([...Array<string>(6).fill("open"), "closed"]);
    expect(h.stored()).toMatchObject({
      exit_reason: "take_profit",
      exit_price: 4763.37,
      closed_at: "2026-01-20T22:00:30.000Z",
    });
    expect(String(h.stored().closed_at).slice(0, 10)).toBe(golden.exit_date);
    expect(h.realizedR()).toBeCloseTo(2.598677, 5);
    expect(h.refusedWrites()).toEqual([]);
  });

  it.fails(
    "fills at its stored target, as the backtester does before slippage (P2; D-02: live fills at a close past the target; D-04: with no quote, silently)",
    () => {
      expect(h.stored().exit_price).toBeCloseTo(h.opened.take_profit_price as number, 6);
    }
  );
});
