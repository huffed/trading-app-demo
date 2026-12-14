/**
 * The pre-2015 hold-out and the second locked window, authorised by the operator on 2026-12-14 (answer 2):
 * "One read-only OANDA pull of XAU/USD from the earliest date it has to 2014-12-31, for D, H4, H1 and M30,
 * same price type and bar alignment as the canonical pins, pinned with hashes, with a manifest ... In the same
 * pull, pin 29 October 2026 to last Friday as a second locked window."
 *
 * What it does (OANDA practice, complete candles, default alignment, as scripts/canonical/fetch-pinned-history.ts
 * and review/scripts/refresh-gold-pins.ts):
 *  - For each of D, H4, H1, M30: pages from 1990-01-01 (OANDA returns its earliest candle) through January 2015.
 *    Bars before the canonical pin's first bar become the hold-out pin; January 2015 is compared bar by bar with
 *    the canonical pin, to prove the price type and the alignment are the same.
 *  - The same granularities for the sessions of 29 October to 11 December 2026: bars opening at or after
 *    2026-10-28T21:00Z (17:00 New York, the start of the 29 October session) and before 2026-12-11T22:00Z
 *    (17:00 New York on Friday 11 December, the close). Bars before the window are compared with the
 *    2026-10-28 review pins where they overlap.
 *  - The requests ask for price=MBA. Only the mid prices are pinned (the canonical price type); the bid and
 *    ask at each bar's close feed the manifest's spread table, which sets T0's stated spread assumption.
 *  - The monthly fed funds rate (FRED FEDFUNDS), for swap model C, pinned the same way.
 * Writes NEW files under review/data/ only (pins are never overwritten: it refuses if a target exists).
 * It computes no returns, means or any performance figure; the manifest is counts, gaps, alignment,
 * oddities and spreads. Usage: pnpm exec tsx review/scripts/fetch-holdout-pins.ts
 */
import { createHash } from "node:crypto";
import { existsSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { loadPinnedBars } from "../../scripts/canonical/lib/pinned-eval";
import type { PriceBar } from "../../src/lib/market-data/types";
import { loadEnvLocal } from "./lib/env";
import { zoneOffsetMinutes } from "./lib/ftmo";
import { loadPinnedFile, REVIEW_PINS } from "./lib/pins";

loadEnvLocal();

const BASE_URL = "https://api-fxpractice.oanda.com";
const INSTRUMENT = "XAU_USD";
const TICKER = "XAU/USD";
const MAX_PAGES = 120;
const GRANS = ["D", "H4", "H1", "M30"] as const;
type Gran = (typeof GRANS)[number];
const GRAN_MS: Record<Gran, number> = { D: 86_400_000, H4: 4 * 3_600_000, H1: 3_600_000, M30: 1_800_000 };
const EARLIEST = "1990-01-01T00:00:00Z";
const OVERLAP_END = "2015-02-01T00:00:00Z";
const LOCKED2_START = "2026-10-28T21:00:00.000Z";
const LOCKED2_END = "2026-12-11T22:00:00.000Z";
const LOCKED2_FETCH_FROM = "2026-10-27T00:00:00Z";
const LOCKED2_FETCH_STOP = "2026-12-12T00:00:00Z";
const SPIKE: Record<Gran, number> = { D: 0.05, H4: 0.03, H1: 0.02, M30: 0.015 };
const TAG_HOLDOUT = "holdout-pre2015";
const TAG_LOCKED2 = "locked2-2026-12-11";
const OUT_DIR = resolve(process.cwd(), "review/data");

interface Candle {
  time: string;
  volume: number;
  complete: boolean;
  mid: { o: string; h: string; l: string; c: string };
  bid?: { c: string };
  ask?: { c: string };
}
interface Row {
  bar: PriceBar;
  bidC: number | null;
  askC: number | null;
}

async function fetchRange(token: string, gran: Gran, fromIso: string, stopIso: string): Promise<Row[]> {
  const byDate = new Map<string, Row>();
  let from = new Date(fromIso).toISOString();
  const stop = Date.parse(stopIso);
  for (let page = 0; page < MAX_PAGES; page++) {
    const url = `${BASE_URL}/v3/instruments/${INSTRUMENT}/candles?granularity=${gran}&price=MBA&count=5000&from=${encodeURIComponent(from)}`;
    const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
    if (!res.ok) {
      throw new Error(`OANDA ${gran} page ${page}: ${res.status} ${await res.text()}`);
    }
    const data = (await res.json()) as { candles?: Candle[]; errorMessage?: string };
    if (data.errorMessage) {
      throw new Error(`OANDA error: ${data.errorMessage}`);
    }
    const candles = data.candles ?? [];
    let added = 0;
    for (const c of candles) {
      if (!c.complete) {
        continue;
      }
      const date = new Date(c.time).toISOString();
      if (!byDate.has(date)) {
        added++;
      }
      byDate.set(date, {
        bar: { date, open: parseFloat(c.mid.o), high: parseFloat(c.mid.h), low: parseFloat(c.mid.l), close: parseFloat(c.mid.c), volume: c.volume },
        bidC: c.bid ? parseFloat(c.bid.c) : null,
        askC: c.ask ? parseFloat(c.ask.c) : null,
      });
    }
    const last = candles.length ? candles[candles.length - 1].time : from;
    process.stdout.write(`  ${gran} page ${page}: ${candles.length} candles (+${added}, total ${byDate.size}) to ${last}\n`);
    if (candles.length < 2 || added === 0 || Date.parse(last) >= stop) {
      break;
    }
    from = last;
  }
  return [...byDate.values()].sort((a, b) => a.bar.date.localeCompare(b.bar.date));
}

function sha(bars: unknown[]): string {
  return createHash("sha256").update(JSON.stringify(bars)).digest("hex");
}

function writePin(fname: string, manifest: Record<string, unknown>, bars: unknown[]): string {
  const path = resolve(OUT_DIR, fname);
  if (existsSync(path)) {
    throw new Error(`refusing to overwrite an existing pin: review/data/${fname}`);
  }
  const hash = sha(bars);
  writeFileSync(path, JSON.stringify({ manifest: { ...manifest, sha256: hash }, bars }));
  return hash;
}

/** New York wall-clock parts of an instant. */
function ny(ms: number): { dow: number; hour: number; minute: number } {
  const d = new Date(ms + zoneOffsetMinutes("America/New_York", ms) * 60_000);
  return { dow: d.getUTCDay(), hour: d.getUTCHours(), minute: d.getUTCMinutes() };
}

const median = (xs: number[]): number | null => {
  if (!xs.length) {
    return null;
  }
  const s = [...xs].sort((a, b) => a - b);
  return s[Math.floor(s.length / 2)];
};
const pct = (xs: number[], q: number): number | null => {
  if (!xs.length) {
    return null;
  }
  const s = [...xs].sort((a, b) => a - b);
  return s[Math.min(s.length - 1, Math.floor(s.length * q))];
};

/** Counts, gaps, alignment, oddities and spreads. No returns or performance figures. */
function describe(gran: Gran, rows: Row[]): Record<string, unknown> {
  const g = GRAN_MS[gran];
  const byYear = new Map<number, { n: number; zeroVol: number; flat: number; badOhlc: number; vol: number[]; sprBps: number[]; sprUsd: number[]; crossed: number; spikes: number }>();
  const yearOf = (r: Row): number => Number(r.bar.date.slice(0, 4));
  const gapsIntraweek: Array<{ after: string; before: string; missing_bars: number; ny_after: string }> = [];
  let weekendGaps = 0;
  let dailyBreakGaps = 0;
  const openHours = new Map<string, number>();
  let saturday = 0;
  const spikes: Array<{ date: string; prev_close: number; open: number; high: number; low: number; close: number; volume: number }> = [];
  rows.forEach((r, i) => {
    const y = yearOf(r);
    if (!byYear.has(y)) {
      byYear.set(y, { n: 0, zeroVol: 0, flat: 0, badOhlc: 0, vol: [], sprBps: [], sprUsd: [], crossed: 0, spikes: 0 });
    }
    const s = byYear.get(y)!;
    const b = r.bar;
    s.n++;
    s.vol.push(b.volume ?? 0);
    if (!b.volume) {
      s.zeroVol++;
    }
    if (b.open === b.high && b.high === b.low && b.low === b.close) {
      s.flat++;
    }
    if (b.high < Math.max(b.open, b.close) || b.low > Math.min(b.open, b.close) || b.high < b.low) {
      s.badOhlc++;
    }
    if (r.bidC != null && r.askC != null) {
      const spr = r.askC - r.bidC;
      if (spr <= 0) {
        s.crossed++;
      }
      s.sprUsd.push(spr);
      s.sprBps.push((spr / ((r.askC + r.bidC) / 2)) * 10_000);
    }
    const ms = Date.parse(b.date);
    const t = ny(ms);
    if (t.dow === 6) {
      saturday++;
    }
    const key = gran === "D" || gran === "H4" ? `${String(new Date(ms).getUTCHours()).padStart(2, "0")}Z` : `${String(new Date(ms).getUTCMinutes()).padStart(2, "0")}m`;
    openHours.set(key, (openHours.get(key) ?? 0) + 1);
    if (i > 0) {
      const prev = rows[i - 1].bar;
      const dt = ms - Date.parse(prev.date);
      const ret = b.close / prev.close - 1;
      if (Math.abs(ret) > SPIKE[gran]) {
        s.spikes++;
        spikes.push({ date: b.date, prev_close: prev.close, open: b.open, high: b.high, low: b.low, close: b.close, volume: b.volume ?? 0 });
      }
      if (dt > g * 1.5) {
        const pa = ny(Date.parse(prev.date));
        const missing = Math.round(dt / g) - 1;
        // Weekend: the previous bar opened on Friday (NY) or later and the next opens Sunday/Monday (NY).
        if ((pa.dow === 5 || pa.dow === 6) && (t.dow === 0 || t.dow === 1)) {
          weekendGaps++;
        } else if (gran !== "D" && gran !== "H4" && missing <= Math.round(3_600_000 / g) && (pa.hour === 16 || pa.hour === 17)) {
          dailyBreakGaps++; // OANDA's daily 17:00-18:00 New York break on hourly and finer bars
        } else {
          gapsIntraweek.push({ after: prev.date, before: b.date, missing_bars: missing, ny_after: `${pa.dow}@${String(pa.hour).padStart(2, "0")}:${String(pa.minute).padStart(2, "0")}` });
        }
      }
    }
  });
  const years = Object.fromEntries(
    [...byYear.entries()].map(([y, s]) => [
      String(y),
      {
        bars: s.n,
        zero_volume: s.zeroVol,
        flat_bars: s.flat,
        bad_ohlc: s.badOhlc,
        median_volume: median(s.vol),
        spikes: s.spikes,
        spread_close_median_bps: median(s.sprBps),
        spread_close_p90_bps: pct(s.sprBps, 0.9),
        spread_close_median_usd: median(s.sprUsd),
        spread_crossed_or_zero: s.crossed,
        spread_observations: s.sprBps.length,
      },
    ])
  );
  const bigGaps = [...gapsIntraweek].sort((a, b) => b.missing_bars - a.missing_bars);
  return {
    granularity: gran,
    first_bar: rows[0]?.bar.date ?? null,
    last_bar: rows[rows.length - 1]?.bar.date ?? null,
    bar_count: rows.length,
    years,
    weekend_gaps: weekendGaps,
    daily_break_gaps: dailyBreakGaps,
    intraweek_gaps: { count: gapsIntraweek.length, missing_bars_total: gapsIntraweek.reduce((a, x) => a + x.missing_bars, 0), largest: bigGaps.slice(0, 25) },
    open_alignment: Object.fromEntries([...openHours.entries()].sort()),
    saturday_ny_bars: saturday,
    spike_threshold: SPIKE[gran],
    spikes_listed: spikes.slice(0, 40),
    spikes_total: spikes.length,
  };
}

function compare(fetched: PriceBar[], reference: PriceBar[]): { compared: number; identical: number; mismatches: Array<{ date: string; fetched: PriceBar; reference: PriceBar }>; missing_in_fetch: number } {
  const byDate = new Map(fetched.map((b) => [b.date, b]));
  let compared = 0;
  let identical = 0;
  let missing = 0;
  const mismatches: Array<{ date: string; fetched: PriceBar; reference: PriceBar }> = [];
  for (const r of reference) {
    const f = byDate.get(r.date);
    if (!f) {
      missing++;
      continue;
    }
    compared++;
    if (f.open === r.open && f.high === r.high && f.low === r.low && f.close === r.close && (f.volume ?? 0) === (r.volume ?? 0)) {
      identical++;
    } else if (mismatches.length < 10) {
      mismatches.push({ date: r.date, fetched: f, reference: r });
    }
  }
  return { compared, identical, mismatches, missing_in_fetch: missing };
}

async function fetchFedFunds(): Promise<Array<{ date: string; value: number }>> {
  const res = await fetch("https://fred.stlouisfed.org/graph/fredgraph.csv?id=FEDFUNDS");
  if (!res.ok) {
    throw new Error(`FRED FEDFUNDS: ${res.status}`);
  }
  const text = await res.text();
  const lines = text.trim().split("\n");
  const out: Array<{ date: string; value: number }> = [];
  for (const line of lines.slice(1)) {
    const [date, v] = line.trim().split(",");
    const value = Number(v);
    if (/^\d{4}-\d{2}-\d{2}$/.test(date) && Number.isFinite(value)) {
      out.push({ date, value });
    }
  }
  if (out.length < 100) {
    throw new Error(`FRED FEDFUNDS: only ${out.length} rows parsed; header was ${lines[0]}`);
  }
  return out;
}

async function main(): Promise<void> {
  const token = process.env.OANDA_API_KEY;
  if (!token) {
    throw new Error("OANDA_API_KEY is not set");
  }
  const fetchedAt = new Date().toISOString();
  const manifest: Record<string, unknown> = {
    purpose: "pre-2015 hold-out and the second locked window (operator, 2026-12-14, answer 2)",
    source: "oanda-practice v3 candles, price=MBA requested, mid pinned, complete candles, default alignment",
    fetched_at: fetchedAt,
    locked2: { start_inclusive: LOCKED2_START, end_exclusive: LOCKED2_END, rule: "bars whose open is in [start, end): the sessions of 29 Oct to Fri 11 Dec 2026" },
    holdout: {},
    locked2_series: {},
    fed_funds: {},
  };
  const reviewPinByGran: Partial<Record<Gran, string>> = { D: REVIEW_PINS.d, H4: REVIEW_PINS.h4, H1: REVIEW_PINS.h1 };

  for (const gran of GRANS) {
    console.log(`\n${gran}: hold-out pull from ${EARLIEST}`);
    const canonical = loadPinnedBars(TICKER, gran.toLowerCase()).bars;
    const canonFirst = canonical[0].date;
    const rows = await fetchRange(token, gran, EARLIEST, OVERLAP_END);
    const hold = rows.filter((r) => r.bar.date < canonFirst);
    const overlapFetched = rows.filter((r) => r.bar.date >= canonFirst && r.bar.date < OVERLAP_END).map((r) => r.bar);
    const overlapCanon = canonical.filter((b) => b.date < OVERLAP_END);
    const overlap = compare(overlapFetched, overlapCanon);
    if (!hold.length) {
      throw new Error(`${gran}: no bars before the canonical first bar ${canonFirst}`);
    }
    const holdBars = hold.map((r) => r.bar);
    const fname = `xau-usd-${gran.toLowerCase()}-pinned-${TAG_HOLDOUT}.json`;
    const hash = writePin(
      fname,
      {
        ticker: TICKER,
        instrument: INSTRUMENT,
        granularity: gran,
        price: "M",
        source: "oanda-practice",
        from: holdBars[0].date,
        last_bar: holdBars[holdBars.length - 1].date,
        to_exclusive: canonFirst,
        bar_count: holdBars.length,
        fetched_at: fetchedAt,
        review_note: "Pre-2015 hold-out (review/scripts/fetch-holdout-pins.ts, operator 2026-12-14). No rule or parameter is chosen on it; each read is entered in the hold-out ledger.",
      },
      holdBars
    );
    (manifest.holdout as Record<string, unknown>)[gran] = { file: `review/data/${fname}`, sha256: hash, canonical_first_bar: canonFirst, overlap_check_jan_2015: overlap, ...describe(gran, hold) };
    console.log(`  hold-out ${gran}: ${holdBars.length} bars ${holdBars[0].date} → ${holdBars[holdBars.length - 1].date}; overlap ${overlap.identical}/${overlap.compared} identical`);

    console.log(`${gran}: second locked window`);
    const lrows = await fetchRange(token, gran, LOCKED2_FETCH_FROM, LOCKED2_FETCH_STOP);
    const win = lrows.filter((r) => r.bar.date >= LOCKED2_START && r.bar.date < LOCKED2_END);
    if (!win.length) {
      throw new Error(`${gran}: no bars in the second locked window`);
    }
    let reviewOverlap: unknown = "no review pin at this granularity";
    let firstWindowLastBar: string | null = null;
    const rp = reviewPinByGran[gran];
    if (rp) {
      const ref = loadPinnedFile(rp).bars;
      firstWindowLastBar = ref[ref.length - 1].date;
      reviewOverlap = compare(
        lrows.filter((r) => r.bar.date < LOCKED2_START).map((r) => r.bar),
        ref.filter((b) => b.date >= LOCKED2_FETCH_FROM.slice(0, 19))
      );
    }
    const winBars = win.map((r) => r.bar);
    const lname = `xau-usd-${gran.toLowerCase()}-pinned-${TAG_LOCKED2}.json`;
    const lhash = writePin(
      lname,
      {
        ticker: TICKER,
        instrument: INSTRUMENT,
        granularity: gran,
        price: "M",
        source: "oanda-practice",
        from: winBars[0].date,
        last_bar: winBars[winBars.length - 1].date,
        bar_count: winBars.length,
        fetched_at: fetchedAt,
        review_note: "Second locked window, sessions of 29 Oct to 11 Dec 2026 (operator 2026-12-14). Nothing reads it before the final candidate (review/locked-window.md).",
      },
      winBars
    );
    const d = describe(gran, win);
    (manifest.locked2_series as Record<string, unknown>)[gran] = {
      file: `review/data/${lname}`,
      sha256: lhash,
      first_bar: d.first_bar,
      last_bar: d.last_bar,
      bar_count: d.bar_count,
      weekend_gaps: d.weekend_gaps,
      intraweek_gaps: (d.intraweek_gaps as { count: number }).count,
      first_window_pin_last_bar: firstWindowLastBar,
      overlap_with_2026_10_28_review_pin: reviewOverlap,
    };
    console.log(`  locked2 ${gran}: ${winBars.length} bars ${winBars[0].date} → ${winBars[winBars.length - 1].date}`);
  }

  console.log("\nFRED FEDFUNDS (monthly)");
  const ff = await fetchFedFunds();
  const ffName = "fedfunds-monthly-pinned-2026-12-14.json";
  const ffHash = writePin(ffName, { series: "FEDFUNDS", source: "FRED fredgraph.csv", unit: "percent, monthly average", from: ff[0].date, last_bar: ff[ff.length - 1].date, bar_count: ff.length, fetched_at: fetchedAt }, ff);
  manifest.fed_funds = { file: `review/data/${ffName}`, sha256: ffHash, first: ff[0].date, last: ff[ff.length - 1].date, rows: ff.length };
  console.log(`  ${ff.length} months ${ff[0].date} → ${ff[ff.length - 1].date}`);

  const mpath = resolve(OUT_DIR, "holdout-manifest-2026-12-14.json");
  if (existsSync(mpath)) {
    throw new Error("refusing to overwrite the manifest");
  }
  writeFileSync(mpath, JSON.stringify(manifest, null, 1));
  console.log("\n→ review/data/holdout-manifest-2026-12-14.json");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
