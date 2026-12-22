/**
 * 07c — the proof legs redesigned on the operator's principle of 2026-12-21: a direction's proof comes from
 * data nobody chose it on. Simulation only, no market data. Seed 20261221.
 *
 * Model: a direction's bets are two-point (loss −1R, win +w R; mean μ, spread σ), as in 07a; its SR is
 * μ/σ·√(bets a year). A span of T years at b bets a year is a binomial draw of ⌊bT⌉ bets. Bounds use the
 * normal approximation on the mean R (as 07a-evidence-design-2.ts does); a VIF, where given, widens the
 * standard error by √VIF.
 *
 * Parts (each writes one key of review/results/07c-proof-legs.json):
 *  1. kill_on_proof  — what is left of the in-sample kill: P(the proof span's 90% upper bound < W | the
 *     proof passed), on 6.2, 7.5 and 17.5 proof years, for W 0.6–1.0 and true SR 0.3–1.0; and the analytic
 *     span T* = VIF × (z95 + z90)² / W² below which a passing proof always clears W (VIF 1 and 1.29 reported).
 *  2. h3_selected    — the second review's H3: an effect with no edge, published because its authors found
 *     t ≥ 2 over their sample, put through the old legs (hold-out inside the sample as proof) and the new
 *     (post-sample proof; replication on our years inside the sample, the in-sample ones read with the
 *     proof and the hold-out ones only after it passes; forward check). Two shapes: D4/D11-like (authors'
 *     sample 2001–2018, proof 2019–July 2026) and MM-like (1974–April 2020, proof May 2020–July 2026).
 *  3. proof_power    — P(proof passes) at true SR 0.3, 0.6, 1.0, 1.5 on 6.2 and 7.5 proof years, at VIF 1
 *     and 1.29, simulated and analytic.
 *  4. portfolio_span — a two-member portfolio on the daily unit (equal annual volatility, independent
 *     members): one common proof span (6.2 years, both members) against members entering at their own
 *     post-sample starts (member 1 alone for 1.33 years, then both for 6.2). Power and no-edge pass rate.
 *  5. funded_check   — the funded account's edge check at looks of 50, 100, 200, 400 and 800 live bets:
 *     α halved at each look (10%/2^k) against the reviewer's even 2% a look; stop rates by look.
 *  6. route_table    — the closing table's odds: a daily-unit portfolio at true SR 0, 0.3, 0.6, 1.0, 1.5
 *     through replication (in-sample years), the proof, the kill and the forward (no hold-out replication since 22
 *     December: 07c §2.9; the H3 part still applies one, which stops no run there)
 *     check; the months the forward check takes. (What §2's model then pays is read from
 *     review/results/07a-challenge-portfolio.json.)
 *
 * Run: pnpm exec tsx review/scripts/07c-proof-legs.ts  →  review/results/07c-proof-legs.json
 */
import { readFileSync, writeFileSync } from "node:fs";

const SEED = 20261221;
const Z90 = 1.2815515655446004;
const Z95 = 1.6448536269514722;
const Z99 = 2.3263478740408408;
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

function normal(): number {
  let u = 0;
  while (u === 0) u = rand();
  const v = rand();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

function phi(x: number): number {
  // Abramowitz–Stegun 7.1.26 via erf
  const t = 1 / (1 + 0.3275911 * (Math.abs(x) / Math.SQRT2));
  const y =
    1 -
    ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) *
      t *
      Math.exp(-(x * x) / 2);
  return x >= 0 ? 0.5 * (1 + y) : 0.5 * (1 - y);
}

function logGamma(x: number): number {
  const c = [
    0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059,
    12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7,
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

interface Stat {
  n: number;
  mean: number;
  sd: number;
}
function twoPoint(mu: number, sigma: number): { p: number; w: number } {
  const p = (mu + 1) ** 2 / ((mu + 1) ** 2 + sigma ** 2);
  return { p, w: (mu + 1) / p - 1 };
}
function statFromWins(n: number, k: number, w: number): Stat {
  const mean = (k * w - (n - k)) / n;
  const v = (k * (w - mean) ** 2 + (n - k) * (-1 - mean) ** 2) / Math.max(1, n - 1);
  return { n, mean, sd: Math.sqrt(v) };
}
function pooled(...xs: Stat[]): Stat {
  const ys = xs.filter((x) => x.n > 0);
  const n = ys.reduce((a, b) => a + b.n, 0);
  const mean = ys.reduce((a, b) => a + b.n * b.mean, 0) / n;
  let ss = 0;
  for (const y of ys) ss += (y.n - 1) * y.sd ** 2 + y.n * (y.mean - mean) ** 2;
  return { n, mean, sd: Math.sqrt(ss / (n - 1)) };
}
/** The SR bound at z standard errors (z > 0 upper, z < 0 lower), annualised. */
function srBound(s: Stat, bpy: number, z: number, vif = 1): number {
  const se = (s.sd / Math.sqrt(s.n)) * Math.sqrt(vif);
  return ((s.mean + z * se) / s.sd) * Math.sqrt(bpy);
}
function srEst(s: Stat, bpy: number): number {
  return (s.mean / s.sd) * Math.sqrt(bpy);
}
function tStat(s: Stat): number {
  return s.mean / (s.sd / Math.sqrt(s.n));
}
function stage(years: number, sr: number, bpy: number, sigma = 1): () => Stat {
  const n = Math.round(bpy * years);
  const mu = (sr / Math.sqrt(bpy)) * sigma;
  const { p, w } = twoPoint(mu, sigma);
  const draw = binomialSampler(n, p);
  return () => statFromWins(n, draw(), w);
}
const r3 = (x: number): number => Math.round(x * 1000) / 1000;

// ---------------------------------------------------------------- 1. the kill on the proof span
function killOnProof() {
  const bpy = 120;
  const out: Array<Record<string, number>> = [];
  for (const years of [6.2, 7.5, 17.5]) {
    for (const w of [0.6, 0.8, 1.0]) {
      for (const sr of [0.3, 0.6, 1.0]) {
        const s = stage(years, sr, bpy);
        let pass = 0;
        let killed = 0;
        const runs = 20000;
        for (let r = 0; r < runs; r++) {
          const x = s();
          if (srBound(x, bpy, -Z95) > 0) {
            pass++;
            if (srBound(x, bpy, Z90) < w) killed++;
          }
        }
        out.push({ proof_years: years, w, true_sr: sr, p_proof: r3(pass / runs), p_killed_given_proof: pass ? r3(killed / pass) : 0 });
      }
    }
  }
  const tStar = Object.fromEntries([0.6, 0.8, 1.0].map((w) => [w, r3(((Z95 + Z90) / w) ** 2)]));
  const tStarVif = Object.fromEntries([0.6, 0.8, 1.0].map((w) => [w, r3(1.29 * ((Z95 + Z90) / w) ** 2)]));
  return { rows: out, t_star_years_by_w: tStar, t_star_years_by_w_at_vif_1_29: tStarVif, note: "a passing proof always has its 90% upper bound ≥ (z95+z90)·√VIF/√T in SR; it clears W whenever T ≤ T* = VIF·((z95+z90)/W)²" };
}

// ---------------------------------------------------------------- 2. H3: no edge, selected at t ≥ 2
interface H3Shape {
  label: string;
  /** Authors' years before our data (not ours), our hold-out years inside their sample, our in-sample years inside it, proof years. */
  authorsOnly: number;
  holdInside: number;
  rinInside: number;
  proof: number;
}
function h3Selected(w: number) {
  const bpy = 120;
  const shapes: H3Shape[] = [
    { label: "D4/D11-like: authors 2001–2018; ours inside: hold-out 2007–2014, in-sample 2015–2018; proof 2019–Jul 2026", authorsOnly: 6, holdInside: 8, rinInside: 4, proof: 7.5 },
    { label: "MM-like: authors 1974–Apr 2020; ours inside: hold-out 2007–2014, in-sample 2015–Apr 2020; proof May 2020–Jul 2026", authorsOnly: 33, holdInside: 8, rinInside: 5.33, proof: 6.2 },
  ];
  const out = [];
  for (const sh of shapes) {
    const sA = stage(sh.authorsOnly, 0, bpy);
    const sH = stage(sh.holdInside, 0, bpy);
    const sR = stage(sh.rinInside, 0, bpy);
    const sP = stage(sh.proof, 0, bpy);
    const sF = stage(MIN_FORWARD_BETS / bpy, 0, bpy);
    const runs = 400000;
    let sel = 0;
    let oldProof = 0;
    let repIn = 0;
    let proof = 0;
    let proofAndRep = 0;
    let kill = 0;
    let repHold = 0;
    let fwd = 0;
    for (let r = 0; r < runs; r++) {
      const A = sA();
      const Hh = sH();
      const R = sR();
      const pub = pooled(A, Hh, R);
      if (tStat(pub) < 2) continue;
      sel++;
      const srPub = srEst(pub, bpy);
      // old design: the hold-out (inside the sample) is the proof
      if (srBound(Hh, bpy, -Z95) > 0) oldProof++;
      // new design
      const okRepIn = srBound(R, bpy, Z99) >= srPub;
      if (okRepIn) repIn++;
      const P = sP();
      const okProof = srBound(P, bpy, -Z95) > 0;
      if (okProof) proof++;
      if (!(okProof && okRepIn)) continue;
      proofAndRep++;
      if (srBound(P, bpy, Z90) < w) continue;
      kill++;
      if (srBound(Hh, bpy, Z99) < srPub) continue;
      repHold++;
      if (srBound(sF(), bpy, Z90) < w) continue;
      fwd++;
    }
    out.push({
      shape: sh.label,
      runs,
      p_selected: r3(sel / runs),
      selected: sel,
      old_design_p_holdout_proof_passes: r3(oldProof / sel),
      new_p_replication_in_sample_passes: r3(repIn / sel),
      new_p_proof_passes: r3(proof / sel),
      new_p_proof_and_replication: r3(proofAndRep / sel),
      new_p_after_kill: r3(kill / sel),
      new_p_after_holdout_replication: r3(repHold / sel),
      new_p_reach_decision: r3(fwd / sel),
    });
  }
  return { bets_per_year: bpy, w, replication_rule: "stop if the published SR lies above our replication's one-sided 99% upper bound", rows: out };
}

// ---------------------------------------------------------------- 3. the proof's power
function proofPower() {
  const out = [];
  for (const bpy of [120, 261]) {
    for (const years of [6.2, 7.5]) {
      for (const vif of [1, 1.29]) {
        for (const sr of [0, 0.3, 0.6, 1.0, 1.5]) {
          // Simulated only at VIF 1: the bets drawn here are independent, so widening their error by √VIF
          // would misstate the test. At VIF 1.29 the figure is analytic (the error is √VIF wider because
          // the data are dependent, and the bound uses the matching bootstrap error).
          let sim: number | null = null;
          if (vif === 1) {
            const s = stage(years, sr, bpy);
            let pass = 0;
            const runs = 20000;
            for (let r = 0; r < runs; r++) if (srBound(s(), bpy, -Z95) > 0) pass++;
            sim = r3(pass / runs);
          }
          out.push({ bets_per_year: bpy, proof_years: years, vif, true_sr: sr, p_pass_sim: sim, p_pass_analytic: r3(phi((sr * Math.sqrt(years)) / Math.sqrt(vif) - Z95)) });
        }
      }
    }
  }
  return { rows: out };
}

// ---------------------------------------------------------------- 4. portfolio proof span
function portfolioSpan() {
  const dpy = 261;
  const nLead = Math.round(1.33 * dpy);
  const nBoth = Math.round(6.2 * dpy);
  const combos: Array<[number, number]> = [
    [0, 0],
    [0.3, 0.3],
    [0.6, 0.6],
    [0.6, 0.3],
    [0.3, 0.6],
    [0.6, 0],
    [0, 0.6],
    [1.0, 1.0],
  ];
  const out = [];
  for (const [s1, s2] of combos) {
    const m1 = s1 / Math.sqrt(dpy);
    const m2 = s2 / Math.sqrt(dpy);
    let passCommon = 0;
    let passStag = 0;
    let passStagScaled = 0;
    const runs = 8000;
    for (let r = 0; r < runs; r++) {
      let sumC = 0;
      let sqC = 0;
      let sumS = 0;
      let sqS = 0;
      let sumSS = 0;
      let sqSS = 0;
      for (let d = 0; d < nLead; d++) {
        const x = m1 + normal();
        sumS += x;
        sqS += x * x;
        const y = x * Math.SQRT2; // member 1 alone, scaled to the portfolio's volatility
        sumSS += y;
        sqSS += y * y;
      }
      for (let d = 0; d < nBoth; d++) {
        const x = m1 + normal() + m2 + normal();
        sumC += x;
        sqC += x * x;
        sumS += x;
        sqS += x * x;
        sumSS += x;
        sqSS += x * x;
      }
      const lb = (sum: number, sq: number, n: number): number => {
        const mean = sum / n;
        const sd = Math.sqrt((sq - n * mean * mean) / (n - 1));
        return ((mean - Z95 * (sd / Math.sqrt(n))) / sd) * Math.sqrt(dpy);
      };
      if (lb(sumC, sqC, nBoth) > 0) passCommon++;
      if (lb(sumS, sqS, nLead + nBoth) > 0) passStag++;
      if (lb(sumSS, sqSS, nLead + nBoth) > 0) passStagScaled++;
    }
    out.push({
      member1_sr: s1,
      member2_sr: s2,
      portfolio_sr_both: r3((s1 + s2) / Math.SQRT2),
      p_pass_common_6_2y: r3(passCommon / runs),
      p_pass_staggered_7_5y: r3(passStag / runs),
      p_pass_staggered_scaled_7_5y: r3(passStagScaled / runs),
    });
  }
  return { note: "member 1 enters 1.33 years before member 2 (D4 from January 2019, MM from May 2020); 'scaled' runs member 1 alone at the portfolio's volatility", rows: out };
}

// ---------------------------------------------------------------- 5. the funded check's spending
function fundedCheck(wLine: number) {
  const looks = [50, 100, 200, 400, 800];
  const zHalf = [1.6448536, 1.959964, 2.2414027, 2.4977055, 2.7343672];
  const zEven = looks.map(() => 2.0537489);
  const out = [];
  for (const bpy of [180, 261]) {
    for (const sr of [0, 0.3, 0.6, wLine, 1.5]) {
      const incs = looks.map((n, k) => stage((n - (k ? looks[k - 1] : 0)) / bpy, sr, bpy));
      const runs = 20000;
      const stopHalf = looks.map(() => 0);
      const stopEven = looks.map(() => 0);
      for (let r = 0; r < runs; r++) {
        let acc: Stat | null = null;
        let doneH = false;
        let doneE = false;
        for (let k = 0; k < looks.length; k++) {
          const x = incs[k]();
          acc = acc ? pooled(acc, x) : x;
          if (!doneH && srBound(acc, bpy, zHalf[k]) < wLine) {
            doneH = true;
            for (let j = k; j < looks.length; j++) stopHalf[j]++;
          }
          if (!doneE && srBound(acc, bpy, zEven[k]) < wLine) {
            doneE = true;
            for (let j = k; j < looks.length; j++) stopEven[j]++;
          }
        }
      }
      out.push({
        bets_per_year: bpy,
        true_sr: sr,
        w: wLine,
        p_stopped_by_look_halving: stopHalf.map((x) => r3(x / runs)),
        p_stopped_by_look_even: stopEven.map((x) => r3(x / runs)),
      });
    }
  }
  return { looks_bets: looks, z_halving: zHalf, z_even: zEven[0], rows: out };
}

// ---------------------------------------------------------------- 6. the route table
// 22 December, after the first review of 07c (its M1 and M5): the hold-out replication is not on the route (its power
// against a half-size bench error is about 5–9%, so it is not read; 07c §1). The legs are drawn on the normal
// approximation of the SR estimate, so that a VIF can be applied to the data as well as to the bound:
// estimate ~ N(SR, VIF / years). The replication on 4 in-sample years is kept (published = true SR here).
function routeTable(wLine: number, proofYears: number) {
  const dpy = 261;
  const fwdYears = MIN_FORWARD_BETS / dpy;
  const out = [];
  for (const vif of [1, 1.29]) {
    for (const sr of [0, 0.3, 0.6, 1.0, 1.5]) {
      const runs = 40000;
      let reach = 0;
      let proof = 0;
      const seR = Math.sqrt(vif / 4);
      const seP = Math.sqrt(vif / proofYears);
      const seF = Math.sqrt(vif / fwdYears);
      for (let r = 0; r < runs; r++) {
        if (sr + seR * normal() + Z99 * seR < sr) continue;
        const p = sr + seP * normal();
        if (p - Z95 * seP <= 0) continue;
        proof++;
        if (p + Z90 * seP < wLine) continue;
        if (sr + seF * normal() + Z90 * seF < wLine) continue;
        reach++;
      }
      out.push({ vif, true_sr: sr, p_proof: r3(proof / runs), p_reach_decision: r3(reach / runs) });
    }
  }
  const forwardMonths = MIN_FORWARD_BETS / 21.75;
  return { proof_years: proofYears, w: wLine, forward_months_floor: r3(forwardMonths), rows: out };
}

// ---------------------------------------------------------------- W from the risk grid, if run
let wFromGrid: number | null = null;
try {
  const g = JSON.parse(readFileSync("review/results/07a-challenge-wgrid.json", "utf-8")) as {
    thresholds: Array<{ sigma: number; tradesPerMonth: number; sr_interpolated: number | null }>;
  };
  const xs = g.thresholds.filter((t) => t.sr_interpolated !== null).map((t) => t.sr_interpolated as number);
  if (xs.length) wFromGrid = Math.round((xs.reduce((a, b) => a + b, 0) / xs.length) * 100) / 100;
} catch {
  wFromGrid = null;
}
const W_ARG = process.argv.find((a) => a.startsWith("--w="));
const W = W_ARG ? Number(W_ARG.slice(4)) : 1.0;
const PROOF_ARG = process.argv.find((a) => a.startsWith("--proof-years="));
const PROOF_YEARS = PROOF_ARG ? Number(PROOF_ARG.slice(14)) : 6.2;

const result = {
  generated_by: "review/scripts/07c-proof-legs.ts" + (W_ARG ? " " + W_ARG : "") + (PROOF_ARG ? " " + PROOF_ARG : ""),
  seed: SEED,
  w_used: W,
  // the mean over cells of W at any risk, account rolling included: not used, kept only for comparison (07c §2.5 uses the
  // grid without account rolling, from 07c-fill.py)
  w_mean_any_risk_unused: wFromGrid,
  h_by_proof_years: Object.fromEntries([6.2, 7.5, 17.5].map((t) => [t, r3((Z95 + Z80P) / Math.sqrt(t))])),
  kill_on_proof: killOnProof(),
  h3_selected: h3Selected(W),
  proof_power: proofPower(),
  portfolio_span: portfolioSpan(),
  funded_check: fundedCheck(W),
  route_table: routeTable(W, PROOF_YEARS),
};
writeFileSync("review/results/07c-proof-legs.json", JSON.stringify(result, null, 1) + "\n");
console.log(JSON.stringify({ ...result, proof_power: "(in the file)", kill_on_proof: "(in the file)" }, null, 1));
