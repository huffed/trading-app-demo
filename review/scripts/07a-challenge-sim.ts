/**
 * 07a — FTMO 2-Step Swing challenge numbers by simulation only (no market data).
 *
 * A rule is described by its mean R (mu, after all costs), the spread of R (sigma), its trades a month
 * (lambda) and its risk per trade (% of the initial balance). Each trade's R is drawn from the two-point
 * distribution with that mean and spread: a loss of exactly -1R, or a win of +W R with probability p, where
 * p = (mu+1)^2 / ((mu+1)^2 + sigma^2) and W = (mu+1)/p - 1. That is the shape of a stop-and-target rule.
 *
 * FTMO's rules as read on 2026-12-15 (review/07a-challenge-numbers.md §1): phase 1 target +10%, phase 2
 * +5%, both with all positions closed; daily loss: equity must stay above the balance at Prague midnight
 * less 5% of the initial balance; max loss: a fixed floor at 90% of the initial balance; at least 4 trading
 * days (a day on which a position is opened) per phase; no time limit; on the funded account, 80% of the
 * profit, a Reward first requestable on the 14th day after the account's first trade, a new account after
 * each Reward, and the fee refunded with the first Reward.
 *
 * Simplifications, each stated in 07a §2: every trade opens and closes on one trading day (intraday rules,
 * no swap, no floating loss across midnight); a trade's worst point is its stop (no gap through it); risk is
 * a fixed % of the initial balance; days are weekdays (21.75 a month); reviews take 2 business days after
 * phase 1 and 9 after phase 2 (review, KYC, contract: assumed); a Reward is requested on the first eligible
 * day with at least $20 of closed profit; a failed account is replaced by a new challenge the next business
 * day; no scaling plan; one account at a time.
 *
 * Run: pnpm exec tsx review/scripts/07a-challenge-sim.ts  →  review/results/07a-challenge.json
 *
 * Added 2026-12-17 (the skeptical review of 07a §3, H1): with --fine, it runs only a finer grid of mu
 * (0 to 0.10 in steps of 0.01) at 15, 25 and 40 trades a month, 0.5% and 1% risk, both sigmas, 10,000 runs
 * a row, with its own seeds, and writes review/results/07a-challenge-fine.json with the "worth trading"
 * threshold per cell. The default run, its seeds and its output are unchanged.
 *   pnpm exec tsx review/scripts/07a-challenge-sim.ts --fine
 *
 * Changed 2026-12-21: the phase targets and loss floors are exact (see EPS below); every output was re-run.
 * Added 2026-12-21: --wgrid (risk grid 0.25%–3%, 5 to 40 bets a month, mu to 0.40; 10,000 runs a row, seeds
 * SEED+700000 on; review/results/07a-challenge-wgrid.json) and --table (the daily-unit portfolio at true SR
 * 0 to 1.5 over the risk grid; 20,000 runs a row, seeds SEED+900000 on; review/results/07a-challenge-portfolio.json).
 */
import { writeFileSync } from "node:fs";

const SEED = 20261215;
const FINE = process.argv.includes("--fine");
const RUNS = process.argv.includes("--table") ? 20000 : FINE || process.argv.includes("--wgrid") ? 10000 : 2000;
const B0 = 100_000;
const FEE_EUR = 540; // $100K 2-Step, list price (07a §1); the €439 promotion is not used
const USD_PER_EUR = 1.15; // assumption, not read
const FEE_USD = FEE_EUR * USD_PER_EUR;
const SPLIT = 0.8;
const DAYS_PER_MONTH = 30.4375;
const WEEKDAYS_PER_MONTH = 21.75;
const HORIZON_MONTHS = 24;
const REVIEW_AFTER_P1 = 2;
const REVIEW_AFTER_P2 = 9;
// 21 December (the second review of 07a §3, Medium 1): the targets and floors are exact sums, compared with a
// tolerance. Before, `balance >= 1.1 * B0` compared against 110,000.00000000001, so a balance of exactly
// $110,000 did not pass phase 1 and a σ 1.0 rule needed one more win. Reaching a target counts as reaching it;
// touching a loss limit counts as breaching it.
const EPS = 1e-6;
const P1_TARGET = B0 + B0 / 10;
const P2_TARGET = B0 + B0 / 20;
const MAX_LOSS_FLOOR = B0 - B0 / 10;
const DAILY_LOSS = B0 / 20;
const WGRID = process.argv.includes("--wgrid");
const TABLE = process.argv.includes("--table");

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

function poisson(rand: () => number, mean: number): number {
  const l = Math.exp(-mean);
  let k = 0;
  let p = 1;
  for (;;) {
    p *= rand();
    if (p <= l) return k;
    k += 1;
  }
}

interface Row {
  mu: number;
  sigma: number;
  tradesPerMonth: number;
  riskPct: number;
}

interface RowResult extends Row {
  win_prob: number;
  win_r: number;
  first_attempt: { p_pass_p1: number; p_pass_p2_given_p1: number; p_funded: number; median_months_to_funded: number | null };
  with_rebuys: {
    p_funded_by_12m: number;
    p_funded_by_24m: number;
    median_months_to_first_funded: number | null;
    mean_challenges_bought_24m: number;
    net_usd_12m: { mean: number; median: number; p_positive: number };
    net_usd_24m: { mean: number; median: number; p_positive: number };
    mean_payouts_usd_24m: number;
  };
}

type Stage = "p1" | "p2" | "funded";

function isWeekday(day: number): boolean {
  const dow = day % 7; // day 0 is a Monday
  return dow < 5;
}

function addBusinessDays(day: number, n: number): number {
  let d = day;
  let left = n;
  while (left > 0) {
    d += 1;
    if (isWeekday(d)) left -= 1;
  }
  return d;
}

function quantile(xs: number[], q: number): number {
  const s = [...xs].sort((a, b) => a - b);
  const i = Math.min(s.length - 1, Math.max(0, Math.floor(q * (s.length - 1))));
  return s[i];
}

function simulateRow(row: Row, seed: number): RowResult {
  const rand = mulberry32(seed);
  const p = (row.mu + 1) ** 2 / ((row.mu + 1) ** 2 + row.sigma ** 2);
  const w = (row.mu + 1) / p - 1;
  const riskUsd = (row.riskPct / 100) * B0;
  const perDay = row.tradesPerMonth / WEEKDAYS_PER_MONTH;
  const horizonDays = Math.round(HORIZON_MONTHS * DAYS_PER_MONTH);
  const day12 = Math.round(12 * DAYS_PER_MONTH);

  let firstP1 = 0;
  let firstP2 = 0;
  const firstFundedMonths: number[] = [];
  let fundedBy12 = 0;
  let fundedBy24 = 0;
  const firstFundedAnyMonths: number[] = [];
  const net12: number[] = [];
  const net24: number[] = [];
  let bought24 = 0;
  let payouts24 = 0;

  for (let run = 0; run < RUNS; run += 1) {
    let stage: Stage = "p1";
    let attempt = 1;
    let balance = B0;
    let tradingDays = 0;
    let startDay = 0;
    let firstTradeDay = -1;
    let net = -FEE_USD;
    let bought = 1;
    let refunded = false;
    let firstFundedDay = -1;
    let net12Recorded = false;
    let paid = 0;
    let resumeDay = 0;

    for (let day = 0; day < horizonDays; day += 1) {
      if (!net12Recorded && day >= day12) {
        net12.push(net);
        net12Recorded = true;
      }
      if (day < resumeDay || !isWeekday(day)) continue;
      const dayStart = balance;
      const n = poisson(rand, perDay);
      let failed = false;
      for (let k = 0; k < n; k += 1) {
        if (firstTradeDay < 0) firstTradeDay = day;
        const r = rand() < p ? w : -1;
        balance += r * riskUsd;
        if (balance <= dayStart - DAILY_LOSS + EPS || balance <= MAX_LOSS_FLOOR + EPS) {
          failed = true;
          break;
        }
      }
      if (n > 0) tradingDays += 1;

      const restart = (): void => {
        stage = "p1";
        attempt += 1;
        balance = B0;
        tradingDays = 0;
        firstTradeDay = -1;
        resumeDay = addBusinessDays(day, 1);
        startDay = resumeDay;
        net -= FEE_USD;
        bought += 1;
      };

      if (failed) {
        restart();
        continue;
      }
      if (stage === "p1" && balance >= P1_TARGET - EPS && tradingDays >= 4) {
        if (attempt === 1) firstP1 += 1;
        stage = "p2";
        balance = B0;
        tradingDays = 0;
        firstTradeDay = -1;
        resumeDay = addBusinessDays(day, REVIEW_AFTER_P1);
        continue;
      }
      if (stage === "p2" && balance >= P2_TARGET - EPS && tradingDays >= 4) {
        if (attempt === 1) {
          firstP2 += 1;
          firstFundedMonths.push((day - startDay) / DAYS_PER_MONTH);
        }
        stage = "funded";
        balance = B0;
        tradingDays = 0;
        firstTradeDay = -1;
        resumeDay = addBusinessDays(day, REVIEW_AFTER_P2);
        if (firstFundedDay < 0) firstFundedDay = resumeDay;
        continue;
      }
      if (stage === "funded" && firstTradeDay >= 0 && day >= firstTradeDay + 14 && balance - B0 >= 20) {
        const reward = SPLIT * (balance - B0);
        net += reward;
        paid += reward;
        if (!refunded) {
          net += FEE_USD;
          refunded = true;
        }
        balance = B0;
        firstTradeDay = -1;
        resumeDay = addBusinessDays(day, 1);
      }
    }
    if (!net12Recorded) net12.push(net);
    net24.push(net);
    bought24 += bought;
    payouts24 += paid;
    if (firstFundedDay >= 0) {
      firstFundedAnyMonths.push(firstFundedDay / DAYS_PER_MONTH);
      if (firstFundedDay < day12) fundedBy12 += 1;
      if (firstFundedDay < horizonDays) fundedBy24 += 1;
    }
  }

  const mean = (xs: number[]): number => xs.reduce((a, b) => a + b, 0) / xs.length;
  const round = (x: number, d = 3): number => Math.round(x * 10 ** d) / 10 ** d;
  return {
    ...row,
    win_prob: round(p),
    win_r: round(w),
    first_attempt: {
      p_pass_p1: round(firstP1 / RUNS),
      p_pass_p2_given_p1: firstP1 > 0 ? round(firstP2 / firstP1) : 0,
      p_funded: round(firstP2 / RUNS),
      median_months_to_funded: firstFundedMonths.length > 0 ? round(quantile(firstFundedMonths, 0.5), 1) : null,
    },
    with_rebuys: {
      p_funded_by_12m: round(fundedBy12 / RUNS),
      p_funded_by_24m: round(fundedBy24 / RUNS),
      median_months_to_first_funded: firstFundedAnyMonths.length > 0 ? round(quantile(firstFundedAnyMonths, 0.5), 1) : null,
      mean_challenges_bought_24m: round(bought24 / RUNS, 2),
      net_usd_12m: { mean: Math.round(mean(net12)), median: Math.round(quantile(net12, 0.5)), p_positive: round(net12.filter((x) => x > 0).length / RUNS) },
      net_usd_24m: { mean: Math.round(mean(net24)), median: Math.round(quantile(net24, 0.5)), p_positive: round(net24.filter((x) => x > 0).length / RUNS) },
      mean_payouts_usd_24m: Math.round(payouts24 / RUNS),
    },
  };
}

/** Smallest mean R a one-sided test finds with 80% power at alpha, after n independent bets. */
function provableMu(sigma: number, n: number, zAlpha: number): number {
  return ((zAlpha + 0.8416) * sigma) / Math.sqrt(n);
}

/** "Worth trading" (07a §3): at 0.5% or 1% risk, whichever is better, (a) 24-month payouts less fees beat
 *  the no-edge rule's at the same risk and pace by at least $10,000, and (b) funded within 12 months at
 *  least half the time. Returns the smallest grid mu meeting both, and the mu where (a) and (b) are met by
 *  linear interpolation between grid points (the larger of the two, per risk; the smaller over risks). */
/** 21 December (the operator's point 5): the same "worth trading" test over a grid of risks, 0.25% to 3%,
 *  and bet rates from 5 to 40 a month, so a slow rule is not marked down for a sizing it would not use. The
 *  threshold is the smallest over risks; the risk that gives it is reported. */
function runFine(opts?: { rates: number[]; risks: number[]; mus: number[]; seedBase: number; outFile: string; generatedBy: string }): void {
  const o = opts ?? {
    rates: [15, 25, 40],
    risks: [0.5, 1.0],
    mus: [0, 0.01, 0.02, 0.03, 0.04, 0.05, 0.06, 0.07, 0.08, 0.09, 0.1],
    seedBase: SEED + 500_000,
    outFile: "review/results/07a-challenge-fine.json",
    generatedBy: "review/scripts/07a-challenge-sim.ts --fine",
  };
  const mus = o.mus;
  const fineRows: RowResult[] = [];
  let j = 0;
  const thresholds = [] as Array<Record<string, number | null>>;
  for (const sigma of [1.0, 1.75]) {
    for (const tradesPerMonth of o.rates) {
      const perRisk: Array<{ risk: number; grid: number | null; interp: number | null }> = [];
      for (const riskPct of o.risks) {
        const rs = mus.map((mu) => {
          const r = simulateRow({ mu, sigma, tradesPerMonth, riskPct }, o.seedBase + j);
          j += 1;
          fineRows.push(r);
          return r;
        });
        const base = rs[0].with_rebuys.net_usd_24m.mean;
        const a = rs.map((r) => r.with_rebuys.net_usd_24m.mean - base - 10_000);
        const b = rs.map((r) => r.with_rebuys.p_funded_by_12m - 0.5);
        const cross = (v: number[]): number | null => {
          for (let k = 1; k < v.length; k += 1) {
            if (v[k] >= 0 && v.slice(k).every((x) => x >= 0)) {
              if (v[k - 1] >= 0) return mus[k - 1];
              return mus[k - 1] + ((mus[k] - mus[k - 1]) * -v[k - 1]) / (v[k] - v[k - 1]);
            }
          }
          return null;
        };
        const gridIdx = mus.findIndex((_, k) => k > 0 && a[k] >= 0 && b[k] >= 0);
        const ia = cross(a);
        const ib = cross(b);
        perRisk.push({ risk: riskPct, grid: gridIdx > 0 ? mus[gridIdx] : null, interp: ia === null || ib === null ? null : Math.max(ia, ib) });
      }
      const grids = perRisk.map((x) => x.grid).filter((x): x is number => x !== null);
      const withInterp = perRisk.filter((x): x is { risk: number; grid: number | null; interp: number } => x.interp !== null);
      const bpy = 12 * tradesPerMonth;
      const toSr = (mu: number) => Math.round((mu / sigma) * Math.sqrt(bpy) * 100) / 100;
      const g = grids.length ? Math.min(...grids) : null;
      const best = withInterp.length ? withInterp.reduce((a, b) => (b.interp < a.interp ? b : a)) : null;
      const it = best === null ? null : best.interp;
      thresholds.push({
        sigma,
        tradesPerMonth,
        mu_grid: g,
        sr_grid: g === null ? null : toSr(g),
        mu_interpolated: it === null ? null : Math.round(it * 10000) / 10000,
        sr_interpolated: it === null ? null : toSr(it),
        risk_pct_at_threshold: best === null ? null : best.risk,
      });
    }
  }
  writeFileSync(
    o.outFile,
    JSON.stringify({ generated_by: o.generatedBy, seed_base: o.seedBase, runs_per_row: RUNS, rates: o.rates, risks: o.risks, mus: o.mus, thresholds, rows: fineRows }, null, 1) + "\n",
  );
  console.log(`fine rows ${fineRows.length} → ${o.outFile}`);
}

/** 21 December (the operator's point 8): a portfolio on the daily unit, one bet a weekday (21.75 a month),
 *  σ 1.0, at true SR 0, 0.3, 0.6, 1.0 and 1.5, over the risk grid; 20,000 runs a row, its own seeds. */
function runTable(): void {
  const srs = [0, 0.3, 0.6, 1.0, 1.5];
  const risks = [0.25, 0.5, 0.75, 1.0, 1.5, 2.0, 3.0];
  const rate = WEEKDAYS_PER_MONTH;
  const out: RowResult[] = [];
  let j = 0;
  for (const sr of srs) {
    const mu = sr / Math.sqrt(12 * rate);
    for (const riskPct of risks) {
      out.push(simulateRow({ mu, sigma: 1.0, tradesPerMonth: rate, riskPct }, SEED + 900_000 + j));
      j += 1;
    }
  }
  writeFileSync(
    "review/results/07a-challenge-portfolio.json",
    JSON.stringify({ generated_by: "review/scripts/07a-challenge-sim.ts --table", seed_base: SEED + 900_000, runs_per_row: RUNS, true_srs: srs, rows: out }, null, 1) + "\n",
  );
  console.log(`table rows ${out.length} → review/results/07a-challenge-portfolio.json`);
}

if (FINE) {
  runFine();
  process.exit(0);
}
if (WGRID) {
  runFine({
    rates: [5, 8, 10, 12, 15, 21.75, 25, 40],
    risks: [0.25, 0.5, 0.75, 1.0, 1.5, 2.0, 3.0],
    mus: [0, 0.01, 0.02, 0.03, 0.04, 0.05, 0.06, 0.07, 0.08, 0.09, 0.1, 0.12, 0.15, 0.2, 0.25, 0.3, 0.4],
    seedBase: SEED + 700_000,
    outFile: "review/results/07a-challenge-wgrid.json",
    generatedBy: "review/scripts/07a-challenge-sim.ts --wgrid",
  });
  process.exit(0);
}
if (TABLE) {
  runTable();
  process.exit(0);
}

const MUS = [0, 0.05, 0.1, 0.15, 0.2, 0.3];
const SIGMAS = [1.0, 1.75];
const RATES = [5, 15, 25, 40];
const RISKS = [0.25, 0.5, 1.0, 2.0];

const rows: RowResult[] = [];
let i = 0;
for (const sigma of SIGMAS) {
  for (const mu of MUS) {
    for (const tradesPerMonth of RATES) {
      for (const riskPct of RISKS) {
        rows.push(simulateRow({ mu, sigma, tradesPerMonth, riskPct }, SEED + i));
        i += 1;
      }
    }
  }
}

const lines = [] as Array<{ sigma: number; tradesPerMonth: number; months: number; bets: number; mu_one_look: number; mu_four_looks: number }>;
for (const sigma of SIGMAS) {
  for (const tradesPerMonth of [15, 25, 40]) {
    for (const months of [6, 12, 18]) {
      const n = tradesPerMonth * months;
      lines.push({
        sigma,
        tradesPerMonth,
        months,
        bets: n,
        mu_one_look: Math.round(provableMu(sigma, n, 1.6449) * 1000) / 1000,
        mu_four_looks: Math.round(provableMu(sigma, n, 2.2414) * 1000) / 1000,
      });
    }
  }
}

const out = {
  generated_by: "review/scripts/07a-challenge-sim.ts",
  seed: SEED,
  runs_per_row: RUNS,
  account_usd: B0,
  fee_eur: FEE_EUR,
  usd_per_eur_assumed: USD_PER_EUR,
  split: SPLIT,
  horizon_months: HORIZON_MONTHS,
  rows,
  provable_lines: lines,
};
writeFileSync("review/results/07a-challenge.json", JSON.stringify(out, null, 1) + "\n");
console.log(`rows ${rows.length}, lines ${lines.length} → review/results/07a-challenge.json`);
