/**
 * 07a §3 (revised 2026-12-16): how often a rule reaches the operator's challenge decision under the
 * evidence design that replaces the provable-forward-test lines, and under the lines it replaces.
 *
 * Model: each bet is two-point (−1 or +W), set by the per-bet mean μ and spread σ (07a §2), with
 * μ/σ = SR / √(bets a year). Stages, in order:
 *   1. In-sample, 11.53 years (2015-01-01 to 2026-07-10): stop if the one-sided 90% upper bound of
 *      the annualised Sharpe ratio is below K = max(W, H), where W = 1.0 (worth trading) and
 *      H = 2.487 / √(hold-out years) (what the hold-out detects with 80% power at one-sided 5%).
 *   2. Hold-out, 8 years (2007–2014): passes if the one-sided 95% lower bound of the mean is above 0.
 *   3. Recent: the forward test (F months, at least 50 bets) plus the two locked windows (0.43 years),
 *      for the candidate that reaches the decision. Fails if its one-sided 90% upper bound is below W
 *      ("the edge has gone"). Parity is a mechanical check and is assumed to hold here.
 *   4. All out-of-sample evidence together (hold-out + recent): one-sided 95% lower bound above 0.
 * The withdrawn design: in-sample estimate ≥ the 18-month provable line (SR 2.03); hold-out as 2;
 * forward 12 months, one-sided 95% lower bound above 0 (the 12-month provable line's test).
 *
 * Tests use the normal approximation on i.i.d. bets (the bench's block bootstrap widens intervals a
 * little when bets cluster). Bet counts per stage are drawn exactly, as binomial win counts.
 * Run: pnpm exec tsx review/scripts/07a-evidence-design.ts  →  review/results/07a-evidence-design.json
 */
import { writeFileSync } from "node:fs";

const SEED = 20261216;
const RUNS = 20000;
const T_IS = 11.53;
const T_LOCKED = 0.43;
const W_LINE = 1.0;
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
  // Lanczos approximation, g = 7, n = 9.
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

/** Cumulative binomial table for one (n, p), sampled by binary search. */
function binomialSampler(n: number, p: number): () => number {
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

/** Two-point bet: −1 with probability 1−p, +W with probability p, mean μ and sd σ. */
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
  const n = a.n + b.n;
  const mean = (a.n * a.mean + b.n * b.mean) / n;
  const ss =
    (a.n - 1) * a.sd ** 2 + a.n * (a.mean - mean) ** 2 + (b.n - 1) * b.sd ** 2 + b.n * (b.mean - mean) ** 2;
  return { n, mean, sd: Math.sqrt(ss / (n - 1)) };
}
/** Annualised Sharpe of a stat, and the same shifted by z standard errors. */
function srBound(s: Stat, betsPerYear: number, z: number): number {
  const se = s.sd / Math.sqrt(s.n);
  return ((s.mean + z * se) / s.sd) * Math.sqrt(betsPerYear);
}

interface Cell {
  sr: number;
  betsPerMonth: number;
  sigma: number;
  holdoutYears: number;
  forwardMonths: number;
  withLocked: boolean;
}

function runCell(c: Cell) {
  const bpy = 12 * c.betsPerMonth;
  const muOverSigma = c.sr / Math.sqrt(bpy);
  const mu = muOverSigma * c.sigma;
  const { p, w } = twoPoint(mu, c.sigma);
  const H = (Z95 + Z80P) / Math.sqrt(c.holdoutYears);
  const K = Math.max(W_LINE, H);
  const fwdMonths = Math.max(c.forwardMonths, Math.ceil(MIN_FORWARD_BETS / c.betsPerMonth));
  const nIS = Math.round(bpy * T_IS);
  const nH = Math.round(bpy * c.holdoutYears);
  const nF = Math.round(c.betsPerMonth * fwdMonths);
  const nL = c.withLocked ? Math.round(bpy * T_LOCKED) : 0;
  const nR = nF + nL;
  const nOld = Math.round(c.betsPerMonth * 12);
  const sIS = binomialSampler(nIS, p);
  const sH = binomialSampler(nH, p);
  const sR = binomialSampler(nR, p);
  const sOld = binomialSampler(nOld, p);
  const oldIsLine = 2.487 / Math.sqrt(18 / 12); // the 18-month provable line, in SR

  let isOk = 0;
  let isStrictOk = 0;
  let hOkGivenAll = 0; // hold-out passes, whatever in-sample said
  let reach = 0;
  let reachGivenHoldout = 0; // recent and pooled pass, given hold-out passed (in-sample ignored)
  let recentFailGivenH = 0;
  let oldReach = 0;
  for (let r = 0; r < RUNS; r++) {
    const IS = statFromWins(nIS, sIS(), w);
    const HO = statFromWins(nH, sH(), w);
    const RE = statFromWins(nR, sR(), w);
    const OLDF = statFromWins(nOld, sOld(), w);
    const isPass = srBound(IS, bpy, Z90) >= K;
    const isStrict = srBound(IS, bpy, 0) >= K;
    const hPass = srBound(HO, bpy, -Z95) > 0;
    const recentPass = srBound(RE, bpy, Z90) >= W_LINE;
    const pooledPass = srBound(pooled(HO, RE), bpy, -Z95) > 0;
    if (isPass) isOk++;
    if (isStrict) isStrictOk++;
    if (hPass) {
      hOkGivenAll++;
      if (recentPass && pooledPass) reachGivenHoldout++;
      if (!recentPass) recentFailGivenH++;
    }
    if (isPass && hPass && recentPass && pooledPass) reach++;
    const oldIs = srBound(IS, bpy, 0) >= oldIsLine;
    const oldF = srBound(OLDF, bpy, -Z95) > 0;
    if (oldIs && hPass && oldF) oldReach++;
  }
  const f = (x: number) => Math.round((x / RUNS) * 10000) / 10000;
  return {
    ...c,
    forward_months_used: fwdMonths,
    bets: { in_sample: nIS, holdout: nH, forward: nF, locked: nL },
    mu_over_sigma: Math.round(muOverSigma * 10000) / 10000,
    two_point: { p: Math.round(p * 10000) / 10000, w: Math.round(w * 1000) / 1000 },
    lines_sr: { W: W_LINE, H: Math.round(H * 1000) / 1000, K: Math.round(K * 1000) / 1000 },
    p_in_sample_continues: f(isOk),
    p_in_sample_continues_if_estimate_must_reach_K: f(isStrictOk),
    p_holdout_passes: f(hOkGivenAll),
    p_recent_fails_given_holdout_passed: hOkGivenAll ? Math.round((recentFailGivenH / hOkGivenAll) * 10000) / 10000 : null,
    p_reach_decision: f(reach),
    p_reach_given_reached_holdout: f(reachGivenHoldout),
    p_reach_decision_withdrawn_design: f(oldReach),
  };
}

const cells: Cell[] = [];
for (const sigma of [1.0, 1.75])
  for (const betsPerMonth of [6, 15, 25, 40])
    for (const sr of [0, 0.5, 1.0, 1.5, 2.0])
      for (const forwardMonths of [6, 12])
        cells.push({ sr, betsPerMonth, sigma, holdoutYears: 8, forwardMonths, withLocked: true });
// Sensitivity: a shorter hold-out (MM markets whose S_m is later), the daily unit (21 a month).
for (const holdoutYears of [8, 5, 3])
  for (const sr of [0, 0.5, 1.0, 1.5, 2.0])
    cells.push({ sr, betsPerMonth: 21, sigma: 1.0, holdoutYears, forwardMonths: 6, withLocked: true });
// Without the locked windows (a direction that reaches the forward test but is not the final candidate).
for (const sr of [0, 1.0, 1.5]) cells.push({ sr, betsPerMonth: 15, sigma: 1.0, holdoutYears: 8, forwardMonths: 6, withLocked: false });

const t0 = Date.now();
const results = cells.map(runCell);
const out = {
  generated_at: new Date().toISOString(),
  seed: SEED,
  runs_per_cell: RUNS,
  constants: { T_IS, T_LOCKED, W_LINE, MIN_FORWARD_BETS, holdout_alpha_one_sided: 0.05, kill_and_recent_bound: "one-sided 90%" },
  results,
};
writeFileSync("review/results/07a-evidence-design.json", JSON.stringify(out, null, 2) + "\n");
console.log(`cells ${results.length}, ${((Date.now() - t0) / 1000).toFixed(1)} s`);
