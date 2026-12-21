/**
 * Round 1, the forward test (review/06-improvements.md §F): live versus backtest with every closed paper trade
 * (review/inputs/paper-record-2026-12-14.json, 25 trades), sibling entries counted as one bet.
 *  - R per paper trade = realized pnl / (|entry - initial stop| x quantity); swap A added as the engine does
 *    not charge it (nights from open to close, 17:00 New York, Wednesday x3); swap-free shown beside.
 *  - Bets: paper trades on the five rows opened within 30 minutes of each other are one bet (siblings on one
 *    signal bar); a bet's R is the mean of its trades' R.
 *  - Reference: the in-sample per-bet R with swap A (the Phase 2 union, siblings on one entry bar averaged),
 *    in entry order.
 *  - Consistency: P(mean of n bets <= the paper mean) under the reference, by circular block bootstrap of
 *    the reference bets in blocks of 5, 10,000 resamples, seed 11.
 *  - Evidence of an edge: the one-sided 98.75% lower bound of the paper bets' mean (0.05 shared over four looks;
 *    circular block bootstrap of the paper bets, blocks of 5, 10,000, seed 12).
 * Checkpoints and what changes the verdict are pre-registered in 06-improvements.md §F; this script reports
 * the state at today's n.
 * Reproduce: pnpm exec tsx review/scripts/r1-forward.ts   → review/results/r1-forward.json
 * At the pause (21 December, 27 trades): pnpm exec tsx review/scripts/r1-forward.ts review/inputs/paper-record-2026-12-21.json review/results/r1-forward-2026-12-21.json
 */
import { createHash } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import type { BacktestTrade } from "../../src/lib/market-data/types";
import { bootstrapStatBlock } from "../../src/lib/stats/bootstrap";
import { rollovers, SWAP_FRACTION } from "./lib/ftmo";
import { ACTIVE, dateIndexOf, loadDeployedMembers, mean, nominalR, runSiblingAware, sd } from "./lib/harness";
import { CANONICAL_PINS, loadPinnedFile, sessionDaily } from "./lib/pins";
import { powerOneSided } from "./lib/r1-stats";
import { applySwap, swapRows } from "./lib/swap";

type T = BacktestTrade & { algo: string };
interface PaperRow {
  id: string;
  algorithm_id: string;
  opened_at: string;
  closed_at: string;
  entry_price: number;
  exit_price: number;
  initial_stop_loss_price: number;
  quantity: number;
  realized_pnl: number;
  exit_reason: string;
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Distribution of the mean of n items drawn as circular blocks of `block` from `xs`. */
function blockMeans(xs: number[], n: number, block: number, iters: number, seed: number): number[] {
  const rng = mulberry32(seed);
  const out: number[] = [];
  for (let it = 0; it < iters; it++) {
    let sum = 0;
    let c = 0;
    while (c < n) {
      const start = Math.floor(rng() * xs.length);
      for (let j = 0; j < block && c < n; j++, c++) {
        sum += xs[(start + j) % xs.length];
      }
    }
    out.push(sum / n);
  }
  return out;
}

async function main(): Promise<void> {
  // 21 December: the input and output are arguments; with none, the run of 14 December is reproduced as before.
  // A pin with a manifest beside it (paper-record-2026-12-21 on) is re-hashed against it on load.
  const inPath = process.argv[2] ?? "review/inputs/paper-record-2026-12-14.json";
  const outPath = process.argv[3] ?? "review/results/r1-forward.json";
  const manifestPath = inPath.replace(/\.json$/, ".manifest.json");
  if (existsSync(manifestPath)) {
    const want = (JSON.parse(readFileSync(manifestPath, "utf-8")) as { sha256: string }).sha256;
    const got = createHash("sha256").update(readFileSync(inPath)).digest("hex");
    if (got !== want) {
      throw new Error(`${inPath}: sha256 ${got} does not match its manifest (${want})`);
    }
  }
  const doc = JSON.parse(readFileSync(inPath, "utf-8")) as { rows?: PaperRow[]; positions?: PaperRow[] };
  const paper = (doc.rows ?? doc.positions ?? []).filter((p) => p.closed_at !== null);
  const labelOf = new Map<string, string>(ACTIVE.map((a) => [a.id, a.label]));
  const scored = paper
    .map((p) => {
      const risk = Math.abs(p.entry_price - p.initial_stop_loss_price) * p.quantity;
      const rFree = p.realized_pnl / risk;
      const units = rollovers(Date.parse(p.opened_at), Date.parse(p.closed_at)).reduce((a, r) => a + r.units, 0);
      const swapRA = (units * SWAP_FRACTION * p.entry_price) / Math.abs(p.entry_price - p.initial_stop_loss_price);
      return { algo: labelOf.get(p.algorithm_id) ?? p.algorithm_id, opened: Date.parse(p.opened_at), opened_at: p.opened_at, rFree, rA: rFree - swapRA, units };
    })
    .sort((a, b) => a.opened - b.opened);
  const bets: Array<{ first: string; members: string[]; rFree: number; rA: number }> = [];
  let group: typeof scored = [];
  const flush = (): void => {
    if (group.length) {
      bets.push({ first: group[0].opened_at, members: group.map((g) => g.algo), rFree: mean(group.map((g) => g.rFree)), rA: mean(group.map((g) => g.rA)) });
    }
    group = [];
  };
  for (const s of scored) {
    if (group.length && s.opened - group[0].opened > 30 * 60_000) {
      flush();
    }
    group.push(s);
  }
  flush();

  // Reference: in-sample per-bet R with swap A, in entry order.
  const h4 = loadPinnedFile(CANONICAL_PINS.h4).bars;
  const daily = sessionDaily(loadPinnedFile(CANONICAL_PINS.d).bars);
  const members = await loadDeployedMembers();
  const union = runSiblingAware(members, h4, daily, 100_000, { uniformRisk: 0.42 }).union as T[];
  const rows = swapRows(union, new Map(members.map((m) => [m.label, m.rules])), h4, dateIndexOf(h4), 100_000, 0.42);
  const withA = applySwap(union, rows, "A");
  const byBar = new Map<string, number[]>();
  withA.forEach((t) => {
    if (!byBar.has(t.entry_date)) {
      byBar.set(t.entry_date, []);
    }
    byBar.get(t.entry_date)!.push(nominalR(t, 100_000, 0.42));
  });
  const ref = [...byBar.entries()].sort((a, b) => a[0].localeCompare(b[0])).map(([, xs]) => mean(xs));

  const n = bets.length;
  const paperMeanA = mean(bets.map((b) => b.rA));
  const refMeans = blockMeans(ref, n, 5, 10_000, 11);
  const pLow = refMeans.filter((x) => x <= paperMeanA).length / refMeans.length;
  const lb = bootstrapStatBlock(
    bets.map((b) => b.rA),
    (xs: unknown[]) => mean(xs as number[]),
    // One-sided 1.25% at each of four looks (0.05 shared, as the "inconsistent" side; reviewer finding M5):
    // the lower end of the two-sided 97.5% interval.
    { n_iterations: 10_000, ci_level: 0.975, seed: 12, block_size: 5 }
  );
  const out = {
    paper_trades: scored.length,
    bets: n,
    bet_list: bets,
    paper_mean_r_per_bet: { swap_A: paperMeanA, swap_free: mean(bets.map((b) => b.rFree)) },
    paper_mean_r_per_trade: { swap_A: mean(scored.map((s) => s.rA)), swap_free: mean(scored.map((s) => s.rFree)) },
    reference: { in_sample_bets: ref.length, mean: mean(ref), sd: sd(ref) },
    consistency: { p_mean_this_low_under_backtest: pLow, threshold_at_checkpoint: 0.0125, checkpoints_bets: [25, 50, 100, 200], next_checkpoint: [25, 50, 100, 200].find((c) => c > n) ?? null },
    evidence: { lower_one_sided_98_75_of_paper_bet_mean: lb.lower },
    bets_needed_for_80pct_power: Math.ceil(((1.6448536 + 0.8416212) * sd(ref) / mean(ref)) ** 2),
    power_at_each_checkpoint: Object.fromEntries([25, 50, 100, 200].map((c) => [c, powerOneSided(mean(ref), sd(ref), c)])),
    generated_at: new Date().toISOString(),
  };
  writeFileSync(outPath, JSON.stringify({ input: inPath, ...out }, null, 1));
  console.log(JSON.stringify({ ...out, bet_list: undefined }, null, 1));
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
