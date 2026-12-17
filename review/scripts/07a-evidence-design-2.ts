/**
 * 07a §3, the operator's two questions of 2026-12-17, by simulation. The first script
 * (07a-evidence-design.ts) is left unchanged, so its published figures reproduce.
 *
 * 1. How long the forward test must be: cells at the 50-bet floor alone, and at 2, 3, 6 and 12 months
 *    (the 50-bet floor always applies), for constant edges and for an edge that is gone after the
 *    in-sample end.
 * 2. A recency leg fixed in the registration: the in-sample's last R years (R = 5 by default; for a
 *    published effect, the years after its sample ends that fall in the in-sample). Its test is the
 *    forward check's: stop if its one-sided 90% upper bound of the SR is below W. It is part of the
 *    in-sample, so the in-sample kill reads the whole in-sample, recency leg included, and the pooled
 *    out-of-sample bound does not use it.
 *
 * Stages (two-point bets, μ/σ = SR / √(bets a year), as in the first script):
 *   in-sample early part (11.53 − R years, SR s_early) + recency leg (R years, SR s_leg; optionally
 *   split into halves with SRs s_leg1, s_leg2), hold-out (8 years, s_h), recent = forward + locked
 *   windows (s_fwd).
 *
 * Reported per cell:
 *   p_reach: every leg passes (a direction registered before its in-sample was read);
 *   p_reach_given_is: the same, given the in-sample kill passed (a direction chosen because its
 *     in-sample looked good; the honest figure for searched directions);
 *   p_reach_from_holdout: the hold-out, forward and pooled legs all pass, in-sample ignored (the first
 *     script's per-direction "given it reached the hold-out" figure, for comparison; no recency leg);
 *   each with and without the recency leg; the recency leg's stop rate given the in-sample kill
 *   passed; the forward check's stop rate given the hold-out passed; months of forward test.
 *
 * Revised 2026-12-17 after the skeptical review of 07a §3:
 *   - W is a cell parameter (1.0, and the value the finer "worth trading" grid gives, W_DEF below);
 *     constant-SR cells now include SR 0.6 to 0.9 (review H1);
 *   - the locked windows have their own SR, so an edge gone after the data on disk (locked windows still
 *     at the edge, forward test at 0) is a cell of its own (review M2);
 *   - the recency leg's stop rate is also reported unconditionally: for a published effect's post-sample
 *     years, which no search touched, that is the rate that applies (review H2d);
 *   - σ 1.75 cells for question 1, since σ 1.0 bets are a ±1 lattice (review L2);
 *   - T_LOCKED is 0.416 years, the windows' length since the start moved to 12 July (review L5);
 *   - the edge check on a funded account, which looks again and again, is simulated (review H3): looks at
 *     50, 100, 200, 400 and 800 live bets; naive (one-sided 90% at every look), near-continuous (every
 *     10 bets from 50 to 800 at 90%), and with α spent as 10%/2^k at look k, so that a rule exactly at W
 *     is stopped at most 10% of the time over all looks.
 *
 * Run: pnpm exec tsx review/scripts/07a-evidence-design-2.ts  →  review/results/07a-evidence-design-2.json
 */
import { writeFileSync } from "node:fs";

const SEED = 20261217;
const RUNS = 20000;
const T_IS = 11.53;
const T_LOCKED = 0.416; // 12 July to 11 December 2026 (07 R4.3; review L5); the first script keeps 0.43
const W_LINE = 1.0;
/** "Worth trading" from the finer grid of 07a §2's model (07a-challenge-fine.json), the middle of its cells. */
const W_DEF = 0.6;
const Z90 = 1.2815515655446004;
const Z95 = 1.6448536269514722;
const Z80P = 0.8416212335729143;
const MIN_FORWARD_BETS = 50;

function mulberry32(a: number): () => number {
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rand = mulberry32(SEED);

function logGamma(x: number): number {
  const c = [
    0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313,
    -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6,
    1.5056327351493116e-7,
  ];
  if (x < 0.5) return Math.log(Math.PI / Math.sin(Math.PI * x)) - logGamma(1 - x);
  x -= 1;
  let a = c[0];
  const t = x + 7.5;
  for (let i = 1; i < 9; i++) a += c[i] / (x + i);
  return 0.5 * Math.log(2 * Math.PI) + (x + 0.5) * Math.log(t) - t + Math.log(a);
}

function binomialSampler(n: number, p: number): () => number {
  if (n === 0) return () => 0;
  const cdf = new Float64Array(n + 1);
  const lp = Math.log(p);
  const lq = Math.log(1 - p);
  const lnf = logGamma(n + 1);
  let acc = 0;
  for (let k = 0; k <= n; k++) {
    acc += Math.exp(lnf - logGamma(k + 1) - logGamma(n - k + 1) + k * lp + (n - k) * lq);
    cdf[k] = acc;
  }
  return () => {
    const u = rand() * acc;
    let lo = 0;
    let hi = n;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (cdf[mid] < u) lo = mid + 1;
      else hi = mid;
    }
    return lo;
  };
}

function twoPoint(mu: number, sigma: number): { p: number; w: number } {
  const p = (mu + 1) ** 2 / ((mu + 1) ** 2 + sigma ** 2);
  return { p, w: (mu + 1) / p - 1 };
}

interface Stat {
  n: number;
  mean: number;
  sd: number;
}
function statFromWins(n: number, k: number, w: number): Stat {
  const mean = (k * w - (n - k)) / n;
  const v = (k * (w - mean) ** 2 + (n - k) * (-1 - mean) ** 2) / (n - 1);
  return { n, mean, sd: Math.sqrt(v) };
}
function pooled(a: Stat, b: Stat): Stat {
  if (a.n === 0) return b;
  if (b.n === 0) return a;
  const n = a.n + b.n;
  const mean = (a.n * a.mean + b.n * b.mean) / n;
  const ss =
    (a.n - 1) * a.sd ** 2 + a.n * (a.mean - mean) ** 2 + (b.n - 1) * b.sd ** 2 + b.n * (b.mean - mean) ** 2;
  return { n, mean, sd: Math.sqrt(ss / (n - 1)) };
}
function srBound(s: Stat, betsPerYear: number, z: number): number {
  const se = s.sd / Math.sqrt(s.n);
  return ((s.mean + z * se) / s.sd) * Math.sqrt(betsPerYear);
}

/** A stage's sampler at a given SR: draws a Stat of n bets. */
function stage(n: number, sr: number, bpy: number, sigma: number): () => Stat {
  const mu = (sr / Math.sqrt(bpy)) * sigma;
  const { p, w } = twoPoint(mu, sigma);
  const draw = binomialSampler(n, p);
  return () => statFromWins(n, draw(), w);
}

interface Cell {
  label: string;
  betsPerMonth: number;
  sigma: number;
  holdoutYears: number;
  /** 0 = the 50-bet floor alone. */
  forwardMonths: number;
  withLocked: boolean;
  recencyYears: number;
  /** Runs for this cell; more for the no-edge cells, whose in-sample passes are rare. */
  runs: number;
  /** W, worth trading, in SR. K = max(W, H). */
  w: number;
  sr: { holdout: number; early: number; leg1: number; leg2: number; forward: number; locked: number };
}

function runCell(c: Cell) {
  const bpy = 12 * c.betsPerMonth;
  const H = (Z95 + Z80P) / Math.sqrt(c.holdoutYears);
  const K = Math.max(c.w, H);
  const fwdMonths = Math.max(c.forwardMonths, MIN_FORWARD_BETS / c.betsPerMonth);
  const nEarly = Math.round(bpy * (T_IS - c.recencyYears));
  const nLeg = Math.round(bpy * c.recencyYears);
  const nLeg1 = Math.floor(nLeg / 2);
  const nLeg2 = nLeg - nLeg1;
  const nH = Math.round(bpy * c.holdoutYears);
  const nF = Math.max(MIN_FORWARD_BETS, Math.round(c.betsPerMonth * c.forwardMonths));
  const nL = c.withLocked ? Math.round(bpy * T_LOCKED) : 0;
  const sEarly = stage(nEarly, c.sr.early, bpy, c.sigma);
  const sLeg1 = stage(nLeg1, c.sr.leg1, bpy, c.sigma);
  const sLeg2 = stage(nLeg2, c.sr.leg2, bpy, c.sigma);
  const sH = stage(nH, c.sr.holdout, bpy, c.sigma);
  const sF = stage(nF, c.sr.forward, bpy, c.sigma);
  const sL = stage(nL, c.sr.locked, bpy, c.sigma);

  let isPass = 0;
  let legPassGivenIs = 0;
  let hPass = 0;
  let fwdFailGivenH = 0;
  let reach = 0;
  let reachLeg = 0;
  let reachGivenIs = 0;
  let reachLegGivenIs = 0;
  let reachGivenH = 0;
  let legFail = 0;
  const runs = c.runs;
  for (let r = 0; r < runs; r++) {
    const leg = pooled(sLeg1(), sLeg2());
    const IS = pooled(sEarly(), leg);
    const HO = sH();
    const RE = pooled(sF(), sL());
    const okIs = srBound(IS, bpy, Z90) >= K;
    const okLeg = srBound(leg, bpy, Z90) >= c.w;
    if (!okLeg) legFail++;
    const okH = srBound(HO, bpy, -Z95) > 0;
    const okFwd = srBound(RE, bpy, Z90) >= c.w;
    const okPool = srBound(pooled(HO, RE), bpy, -Z95) > 0;
    const okOut = okH && okFwd && okPool;
    if (okIs) {
      isPass++;
      if (okLeg) legPassGivenIs++;
      if (okOut) reachGivenIs++;
      if (okOut && okLeg) reachLegGivenIs++;
    }
    if (okH) {
      hPass++;
      if (!okFwd) fwdFailGivenH++;
      if (okFwd && okPool) reachGivenH++;
    }
    if (okIs && okOut) reach++;
    if (okIs && okLeg && okOut) reachLeg++;
  }
  const f = (x: number, d = runs) => (d ? Math.round((x / d) * 10000) / 10000 : null);
  return {
    ...c,
    forward_months_used: Math.round(fwdMonths * 100) / 100,
    bets: { in_sample_early: nEarly, recency_leg: nLeg, holdout: nH, forward: nF, locked: nL },
    lines_sr: { W: c.w, H: Math.round(H * 1000) / 1000, K: Math.round(K * 1000) / 1000 },
    p_in_sample_continues: f(isPass),
    p_recency_leg_stops_given_is: isPass ? f(isPass - legPassGivenIs, isPass) : null,
    p_recency_leg_stops: f(legFail),
    p_holdout_passes: f(hPass),
    p_forward_check_stops_given_holdout: hPass ? f(fwdFailGivenH, hPass) : null,
    p_reach: f(reach),
    p_reach_with_recency_leg: f(reachLeg),
    p_reach_given_is: isPass ? f(reachGivenIs, isPass) : null,
    p_reach_given_is_with_recency_leg: isPass ? f(reachLegGivenIs, isPass) : null,
    p_reach_from_holdout: f(reachGivenH),
  };
}

const constant = (s: number) => ({ holdout: s, early: s, leg1: s, leg2: s, forward: s, locked: s });
const cells: Cell[] = [];
const base = { sigma: 1.0, holdoutYears: 8, withLocked: true, recencyYears: 5, runs: RUNS, w: W_LINE };
const runsFor = (s: number) => (s === 0 ? 10 * RUNS : RUNS);
const CONST_SRS = [0, 0.5, 0.6, 0.7, 0.8, 0.9, 1.0, 1.5];

// Question 1: forward-test length, constant edges, 6 to 40 bets a month (σ 1.0), and σ 1.75 at 15 and 40.
for (const betsPerMonth of [6, 15, 25, 40])
  for (const forwardMonths of [0, 2, 3, 6, 12])
    for (const s of [0, 0.5, 0.7, 1.0, 1.5])
      cells.push({ ...base, label: `q1 const SR ${s}`, betsPerMonth, forwardMonths, runs: runsFor(s), sr: constant(s) });
for (const betsPerMonth of [15, 40])
  for (const forwardMonths of [0, 6, 12])
    for (const s of [0, 1.0, 1.5])
      cells.push({ ...base, sigma: 1.75, label: `q1 sigma 1.75 const SR ${s}`, betsPerMonth, forwardMonths, runs: runsFor(s), sr: constant(s) });
// Question 1: an edge gone after the in-sample end (the locked windows and the forward test both at 0),
// and gone after the data on disk (the locked windows at the edge, the forward test at 0).
for (const betsPerMonth of [15, 40])
  for (const forwardMonths of [0, 6, 12])
    for (const s of [1.0, 1.5]) {
      cells.push({ ...base, label: `q1 gone after in-sample, SR ${s}`, betsPerMonth, forwardMonths, sr: { ...constant(s), forward: 0, locked: 0 } });
      cells.push({ ...base, label: `q1 gone after the data on disk, SR ${s}`, betsPerMonth, forwardMonths, sr: { ...constant(s), forward: 0 } });
      cells.push({ ...base, label: `q1 gone after the data on disk, no locked, SR ${s}`, betsPerMonth, forwardMonths, withLocked: false, sr: { ...constant(s), forward: 0 } });
    }
// Question 1 without the locked windows (a direction that is not the final candidate).
for (const forwardMonths of [0, 2, 3, 6])
  for (const s of [0, 0.7, 1.0, 1.5])
    cells.push({ ...base, label: `q1 no locked, SR ${s}`, betsPerMonth: 15, forwardMonths, withLocked: false, runs: runsFor(s), sr: constant(s) });

// Question 2: the recency leg, R = 3, 5, 8 years, 15 bets a month, at the 6-month and the 50-bet forward test.
for (const recencyYears of [3, 5, 8])
  for (const forwardMonths of [6, 0]) {
    const q = { ...base, betsPerMonth: 15, forwardMonths, recencyYears };
    for (const s of [0, 0.5, 0.7, 1.0, 1.5]) cells.push({ ...q, label: `q2 const SR ${s}`, runs: runsFor(s), sr: constant(s) });
    for (const s of [1.0, 1.5]) {
      cells.push({ ...q, label: `q2 gone after in-sample, SR ${s}`, sr: { ...constant(s), forward: 0, locked: 0 } });
      cells.push({ ...q, label: `q2 gone at the leg's start, SR ${s}`, sr: { holdout: s, early: s, leg1: 0, leg2: 0, forward: 0, locked: 0 } });
      cells.push({ ...q, label: `q2 gone half-way through the leg, SR ${s}`, sr: { holdout: s, early: s, leg1: s, leg2: 0, forward: 0, locked: 0 } });
      cells.push({ ...q, label: `q2 gone since 2015, SR ${s}`, runs: 10 * RUNS, sr: { holdout: s, early: 0, leg1: 0, leg2: 0, forward: 0, locked: 0 } });
    }
  }

// W: the design at W = 1.0 and at W_DEF, 15 bets a month, the 50-bet floor, R = 5, gold's 8-year hold-out and a
// 5-year one (review H1).
for (const holdoutYears of [8, 5])
  for (const w of [W_LINE, W_DEF])
    for (const s of CONST_SRS)
      cells.push({ ...base, label: `w const SR ${s}`, betsPerMonth: 15, forwardMonths: 0, holdoutYears, w, runs: runsFor(s), sr: constant(s) });

/** The edge check on a funded account (review H3): live bets only, cumulative, looked at repeatedly. */
const LOOKS = [50, 100, 200, 400, 800];
const Z_SPEND = [1.6448536269514715, 1.9599639845400534, 2.2414027276049464, 2.4977054744123737, 2.7343687865331763]; // α = 10%/2^k
function runLive(sr: number, w: number, betsPerMonth: number, sigma: number) {
  const bpy = 12 * betsPerMonth;
  const mu = (sr / Math.sqrt(bpy)) * sigma;
  const { p, w: win } = twoPoint(mu, sigma);
  const upper = (n: number, sum: number, sq: number, z: number) => {
    const mean = sum / n;
    const sd = Math.sqrt((sq - n * mean * mean) / (n - 1));
    return ((mean + (z * sd) / Math.sqrt(n)) / sd) * Math.sqrt(bpy);
  };
  const stops = { naive_at_looks: [0, 0, 0, 0, 0], near_continuous_by_look: [0, 0, 0, 0, 0], spending_at_looks: [0, 0, 0, 0, 0] };
  for (let r = 0; r < RUNS; r++) {
    let sum = 0;
    let sq = 0;
    let naive = false;
    let cont = false;
    let spend = false;
    let li = 0;
    for (let n = 1; n <= LOOKS[LOOKS.length - 1]; n++) {
      const x = rand() < p ? win : -1;
      sum += x;
      sq += x * x;
      if (n >= 50 && n % 10 === 0 && !cont && upper(n, sum, sq, Z90) < w) cont = true;
      if (n === LOOKS[li]) {
        if (!naive && upper(n, sum, sq, Z90) < w) naive = true;
        if (!spend && upper(n, sum, sq, Z_SPEND[li]) < w) spend = true;
        if (naive) stops.naive_at_looks[li]++;
        if (cont) stops.near_continuous_by_look[li]++;
        if (spend) stops.spending_at_looks[li]++;
        li++;
      }
    }
  }
  const f = (xs: number[]) => xs.map((x) => Math.round((x / RUNS) * 10000) / 10000);
  return {
    sr,
    w,
    betsPerMonth,
    sigma,
    looks_bets: LOOKS,
    looks_months: LOOKS.map((n) => Math.round((n / betsPerMonth) * 10) / 10),
    p_stopped_by_look: { naive_90_at_each_look: f(stops.naive_at_looks), near_continuous_90_every_10_bets: f(stops.near_continuous_by_look), alpha_spending: f(stops.spending_at_looks) },
  };
}
const live = [] as Array<ReturnType<typeof runLive>>;
for (const w of [W_LINE, W_DEF]) for (const sr of [0, 0.5, 0.7, 1.0, 1.5]) live.push(runLive(sr, w, 15, 1.0));

const t0 = Date.now();
const results = cells.map(runCell);
writeFileSync(
  "review/results/07a-evidence-design-2.json",
  JSON.stringify(
    {
      generated_at: new Date().toISOString(),
      seed: SEED,
      runs_per_cell: `${RUNS}; ${10 * RUNS} for the no-edge cells`,
      constants: { T_IS, T_LOCKED, W_LINE, W_DEF, MIN_FORWARD_BETS, holdout_alpha_one_sided: 0.05, kill_recent_and_leg_bound: "one-sided 90%" },
      results,
      funded_edge_check: live,
    },
    null,
    2,
  ) + "\n",
);
console.log(`cells ${results.length}, ${((Date.now() - t0) / 1000).toFixed(1)} s`);
