# 07c — The proof legs, redesigned

**Date:** 2026-12-21, revised 2026-12-22 after two reviews · **Status:** reviewed.
- **The first review** found a Critical and a High, both fixed.
- **The second review** found no Critical and no High. Its three Mediums and five Lows are fixed and checked by the author only; under decision 0013 that ends this text's review count (§6).
- It decides kills from the operator's word on registering P1. It does not decide one before.

**What it replaces:**
- **For published effects,** 07a §3's legs and its additions of 16 and 17 December.
- **For in-house directions,** 07a §3 stands, with the new W (§2.5) and the funded check's spending (§2.6).

**Reproduce** (simulation only, no market data):
- `pnpm exec tsx review/scripts/07c-proof-legs.ts --w=0.8 --proof-years=7.5` → `review/results/07c-proof-legs.json` (seed 20261221).
- `pnpm exec tsx review/scripts/07a-challenge-sim.ts --wgrid` → `review/results/07a-challenge-wgrid.json`, about 30 minutes.
- `pnpm exec tsx review/scripts/07a-challenge-sim.ts --table` → `review/results/07a-challenge-portfolio.json`.
- **Then** `python3 -I review/scripts/07c-fill.py`. It rewrites every block between `fill` markers in this file from those three results files, so a re-run reproduces them. The text outside the markers is written by hand. It also quotes figures from 07a's own results (§2.5's first lines) and a few derived from the blocks (§3's "one in six", §5's "24–46%"), which are checked by hand *(second review, 22 December)*.

**The first review** (22 December, fresh context) found one Critical, one High, five Mediums and five Lows. They are fixed here, and §6 lists them.

---

## 1. The principle, and the legs

**The principle (the operator, 21 December): a direction's proof comes from data nobody chose it on.**

**A published effect, or a rule built on one,** is proved on every year after its published sample ends that we hold and have not run it on, wherever those years fall. A rule is built on a published effect only if nothing in it was shaped on our own data (§2.3):
- for D4 and D11: January 2019 to July 2026;
- for MM: May 2020 to July 2026;
- for the turn of the month: every year we hold, subject to §2.3.

**Our years inside a published sample prove nothing for that effect.** They are its **replication check:** does the bench find the effect where the authors did?
- The in-sample ones are read together with the proof.
- The hold-out ones are read only after the proof has passed, and only if the check has power (leg 3).

**An in-house direction,** found or shaped on our in-sample, is proved on the hold-out, as 07a §3 has it.

### The legs for a published effect, in order

1. **The registration,** fixed before any return is read (below).
2. **One read: the proof span and the in-sample replication years, together.** Three tests, all on that one read:
   - **The proof.**
     - **The statistic, per trade:** the rule's **net** R, less the mean **gross** R of its placebo trades (§2.2). That is the rule's net return with the exposure's drift taken out.
     - The per-trade excess is summed into the daily unit, by each trade's exit day.
     - **It passes** if the one-sided 95% lower bound of that SR is above 0, by the day-block bootstrap with the settings the registration fixes.
     - A VIF, measured from the proof span by the same bootstrap, is reported with it.
   - **The kill, on the same statistic.** It stops if the one-sided 90% upper bound is below W.
     - It can bite only on a proof span longer than T* = VIF × ((1.645 + 1.282)/W)² years (§2.1).
     - It uses the proof's statistic because that is what W measures: in 07a §2's model, a rule's own edge, with no market drift (§2.5).
   - **The replication, on the in-sample years inside the published sample.**
     - **Like with like:** our **gross** statistic (before our costs) against the paper's gross figure, the same statistic it published (an SR, or a regression coefficient).
     - **It stops** if the published figure lies above our one-sided 99% upper bound. That is a bench check, not evidence for the effect: the bench, or our market, does not show what the authors showed where they looked.
     - **Its power is low** on a few years (§2.9), so it catches gross errors (a sign, a clock, a unit) and little else. The bench's own checks (B17 to B19) do the finer calibration.
3. **The hold-out replication,** the same test on our hold-out years inside the published sample. It is read only if two things hold:
   - leg 2 passed;
   - **the registration shows, before any read, that it has at least 50% power** to stop a bench that finds half the published effect.

   **Otherwise it is not read, and the hold-out stays clean.** For D4's paper trade its power is about 9% on the hold-out (§2.9), so it is not read. For MM it is worked at registration, and read only if it reaches 50% *(second review, 22 December)*.
4. **The forward paper test.**
   - At least 50 bets. It runs on until parity has covered each kind of event the rule meets monthly: weekend holds, rollovers, reopen fills, a Friday refusal, a month-end.
   - It stops if the one-sided 90% upper bound of its SR is below W, on the absolute net R plus the registration's stated expected drift on the member's side (§2.2), which is the same measure the kill uses. With no stated drift, the two differ only by the drift that was realised; over 50 days that moves the stop rate by a few points *(second review, 22 December)*.
5. **The challenge decision,** the operator's.
6. **The funded check:**
   - looks at 50, 100, 200, 400 and 800 live bets;
   - 2% of α at each look;
   - it stops if the 98% upper bound of the live SR is below W (§2.6). **The live SR is the absolute net R:** over 800 bets the drift is not small beside the noise, and live money is what the check protects *(second review, 22 December)*.

### For an in-house direction

07a §3 stands:
- **the in-sample kill:** the 90% upper bound below K = max(W, H) stops it;
- **the hold-out proof:** the 95% lower bound must be above 0;
- **the forward test:** as leg 4 above;
- **the pooled out-of-sample bound;**
- **the funded check:** as leg 6.

H = 2.487 × √VIF / √(hold-out years).

### What a registration fixes before any return is read

- **The rule.** Its markets and its cost model.
- **The bet rate,** and σ in R, from the rule's definition or its paper.
- **The proof span, by dates.** The replication spans, by dates. The published gross figure each replication is tested against. The hold-out replication's power, and so whether it is read.
- **The placebo** (§2.2): its sampler, its draw space, the number of series and the seed.
- **The bootstrap:** a circular block bootstrap of trading days (R6.2's days, across all members together), blocks of 5 days, 10,000 resamples, percentile bounds, a stated seed *(second review, 22 December)*. The same settings serve the proof, the kill, the VIF and the replication.
- **W, and the risk per bet** (§2.5).
- **What was known** about the proof years when it was written (§2.3), and the proof start that follows from it.
- **For a portfolio,** the members, their weights, and each member's entry date (§2.4).
- **The trial ledger entry.** One registration is one trial. Its proof span is spent for every member, and no member is later evaluated alone on it.

---

## 2. The operator's eight points, and one more

### 2.1 What is left of the in-sample kill and of K

**The operator's arithmetic holds,** with the VIF in it.
- A proof that passes has an estimate of at least 1.645 standard errors. Its 90% upper bound is then at least 2.927 standard errors, which is 2.927 × √VIF / √T in SR.
- H = 2.487 × √VIF / √T is always below that, so **H never bites on a proof span that passed.**
- **W bites only when T > T* = VIF × (2.927/W)²:**

<!-- fill:TSTAR -->
| W | T* at VIF 1 (years) | T* at VIF 1.29 (years) |
|---|---|---|
| 0.6 | 23.8 | 30.7 |
| 0.8 | 13.4 | 17.3 |
| 1 | 8.6 | 11.0 |
<!-- /fill:TSTAR -->

<!-- fill:KILL -->
**Simulated** (120 bets a year, 20,000 runs a cell, VIF 1): the share of passing proofs the kill then stops.

| Proof years | W | True SR 0.3 | 0.6 | 1.0 |
|---|---|---|---|---|
| 6.2 | 0.6 | 0% | 0% | 0% |
| 6.2 | 0.8 | 0% | 0% | 0% |
| 6.2 | 1 | 0% | 0% | 0% |
| 7.5 | 0.6 | 0% | 0% | 0% |
| 7.5 | 0.8 | 0% | 0% | 0% |
| 7.5 | 1 | 0% | 0% | 0% |
| 17.5 | 0.6 | 0% | 0% | 0% |
| 17.5 | 0.8 | 39% | 16% | 1% |
| 17.5 | 1 | 85% | 56% | 10% |
<!-- /fill:KILL -->

- **So for D4, D11 and MM (6.2–7.5 proof years), the kill adds nothing.**
- **It decides only on long proof spans,** such as the turn of the month's (§2.3, up to about 18 years). At W = 0.8 that span is above T* (13.4 years) at VIF 1, and about at it (17.3 years) at VIF 1.29. So whether the kill bites there depends on the VIF the proof span shows.
- **K's remaining job** is in-house directions, where the in-sample kill runs before the hold-out is spent.
- **For a published effect, H is information:** the SR the proof span can show with 80% power. The registration states it beside its expected net SR, so that a proof too short for the size expected is seen before it is spent.
  - H on 6.2 years is 1.00; on 7.5 years, 0.91; on 17.5 years, 0.59 (VIF 1). A VIF of 1.29 multiplies each by 1.14.

### 2.2 Exposure: the placebo, fixed in advance

**Gold more than doubled between 2019 and 2026.** A rule that is net long earns part of that by being long, and a net short pays it. **So the proof measures the rule against its exposure-matched placebo, not against zero.**

**The placebo is D1's sampler in its month-only form** (`review/scripts/r1-d1.ts`, its null N1; a library function under 07 §10). For each real trade it makes placebo trades that keep:
- its side;
- **its time in market:** the real trade's actual holding duration, entry to exit, whatever closed it. The placebo is held that long and closed at the market, with no stop and no target *(second review, 22 December)*.
  - The first fix replayed the rule's exits on the placebo's path. But a clock exit is undefined for an entry drawn after it, and stops at the same distance are hit less often in quiet hours, so placebo trades stayed in longer and the excess for a short in a rising month was inflated by about 0.15–0.3 SR (the second review's estimate).
  - Matching the duration matches the exposure. The payoff's shape is the rule's own, and is part of what the proof tests.
  - Each placebo trade's R is its gross move over the duration ÷ the real trade's stop distance.
- its risk;
- its calendar month.

**It draws** the entry time uniformly over that month's tradable times: FTMO's sessions, less the times its gap-trading clause refuses.
- **The rule's clock slot is not kept.** Keeping it would take out a published time-of-day effect, such as D4's London-morning decline. (The first version kept it; the first review's High.)
- **Fallback** if a month has too few tradable times: the quarter. That is fixed in advance, and the count of fallbacks is reported.

**No costs.** The placebo measures the exposure's gross return only. The rule pays its own costs, so the proof is net of them. (The first version charged the placebo the same costs, so costs cancelled and the proof was gross; the first review's Critical.)

**The statistic:** per real trade, its net R less the mean gross R of its placebo trades. Summed into the daily unit by the real trade's exit day. 1,000 placebo trades per real trade, seed stated.

**What each member's placebo leaves in, stated in the registration:**
- **D4:** the London-morning timing and the trade's own exits, against a short held as long at a random time in the month.
- **MM:** the signal's sign at the last half-hour, against a 30-minute trade on the same side at a random time in the month.
- **The turn of the month:** the window, against a 4-day long at a random start in the month.

**What it removes:** the month's drift on the same exposure (gold's bull market, an equity index's premium).
- **Its sign, stated plainly** *(second review, 22 December)*:
  - it **flatters a short in a rising market.** On gold over 2019–2026 the realised drift is worth about 0.5 SR to the paper's 9-hour daily short (the second review's estimate). A short that only broke even net would pass the proof about 39% of the time;
  - it **is strict on a long equity effect.** The equity premium is likely to persist, and the placebo takes it out: about 0.16 SR on the turn of the month.
- **So every registration states, for each member, the expected drift on that member's side,** with a reason, fixed in advance.
  - It is added to the proof's statistic for the kill and the forward check (not for the proof itself), and the route table is read at it.
  - **Zero is allowed, with a reason.**
  - **A long equity member must state one:** for example, a premium of so many % a year over the time it holds.
- The proof keeps the drift removed: whether the timing is real does not depend on the drift.

**Power.**
- The placebo's mean over 1,000 draws is nearly constant, so the excess varies about as much as the rule's own net R.
- §2.7's power figures assume exactly that.

### 2.3 What was known

**Every registration lists what was read or run about its proof years before it was written:** later papers, the authors' own updates, our own runs. With dates.

- **Dropping an effect on such evidence costs nothing:** nothing is run.
- **Keeping an effect because a later study found it alive uses that study's years.** Its proof then starts after that study's sample ends.
- **A rule whose design was shaped by our own runs on the proof years is an in-house direction there,** and its proof is the hold-out.

**For the candidates now:**

**D4.**
- **Known about 2019–2026:**
  - gold's path (it more than doubled);
  - round 1, which ran the five deployed rules on 2015–2026 and the hold-out;
  - the cost screen of 16 December, which was desk arithmetic.
- **And, found by the first review, our own runs before the audit** (`scripts/canonical/ROADMAP.md`, June–July 2026):
  - the project's search ran the `asian_range_break` primitive on gold, both directions, over the pinned in-sample (2015 on);
  - it deployed "AsianRangeBreak-Long 4h" with a daily-bias filter: two of the five, the ARB pair;
  - round 1 then read them on 2015–2026.
- **D4's trigger, the failed up-break of the Asian range, comes from that in-house primitive,** not from Donati and Jung, whose effect is a time-of-day decline. So the registered D4 rule was partly shaped by our own runs on its proof years.
- **Two ways out, the operator's to pick** (the turn's question):
  - D4 joins as the paper's own trade, the daily London-morning short, a published effect with proof from 2019;
  - or the up-break fade is an in-house direction, outside P1. **But its hold-out is not clean either** *(second review, 22 December)*.
    - Round 1 read the ARB pair, its trigger family, on 2007–2014. A 4-hour breakout long with a daily-bias filter is not a 30-minute fade, but both read gold's Asian-range breaks in the same years.
    - So the fade has no clean span on disk, and **its proof could only be forward:** paper months registered now, read later.
- **No study of the London-morning decline after 2018 was read.**

**D11.** Not a member (08b §8.1).

**MM.**
- **Known:**
  - Li, Sakkas and Urquhart, cash indices 2005–2017, which is before the proof years;
  - Baltussen et al.'s own sample, which ends in May 2020.
- No intraday index momentum rule was run by the project, as far as the roadmap and round 1 show.
- **Proof:** May 2020 to July 2026, 6.2 years.

**The turn of the month.**
- McConnell and Xu's sample ends in 2005 (January 2006 abroad).
- Carchano and Pardo (S&P 500 futures alive to April 2008) was read before any registration. **If the turn of the month is kept partly because of it, the proof starts in May 2008.**
- Maberly and Waggoner (gone in S&P futures in 1991–1999) is evidence for dropping, which costs nothing.
- **Proof:** May 2008 on, as far back as OANDA's index history goes. That is up to about 18 years.

**Breedon and Ranaldo** (08b §8.4 (d)).
- Krohn, Mueller and Whelan find the same EUR pattern alive in 1999–2019. If it is kept partly because of that, **the proof starts in January 2020** (6.5 years), not July 2007.

### 2.4 Portfolios: one common span, or members entering at their own starts

<!-- fill:PORT -->
**Simulated** (daily unit, two members at equal volatility, uncorrelated, 8,000 runs). Member 1 enters 1.33 years before member 2, as D4 (January 2019) before MM (May 2020). Common span: both, May 2020 to July 2026, 6.2 years. Staggered: member 1 alone from January 2019, both from May 2020, 7.5 years in all. The share of runs whose proof passes:

| Member 1's SR | Member 2's SR | Common, 6.2 years | Staggered, 7.5 years |
|---|---|---|---|
| 0 | 0 | 4.9% | 5.2% |
| 0.3 | 0.3 | 26.9% | 28.5% |
| 0.6 | 0.6 | 68.8% | 73.0% |
| 0.6 | 0.3 | 49.2% | 54.6% |
| 0.3 | 0.6 | 48.0% | 49.2% |
| 0.6 | 0 | 28.3% | 34.5% |
| 0 | 0.6 | 27.6% | 26.1% |
| 1 | 1 | 96.9% | 98.2% |

- **Staggered has more power in 6 of the 7 cells with an edge.** It loses only where the member that enters first has no edge: 27.6% against 26.1% at member SRs 0 and 0.6.
- **It is as clean:** each member's years are its own post-sample years, and its entry date is fixed in the registration. Running member 1 alone at the portfolio's volatility changes nothing that matters (in the JSON).
- **So: staggered,** each member at its own fixed risk from its own post-sample start. For D4 and MM: 7.5 years, with MM from May 2020.
<!-- /fill:PORT -->

### 2.5 W: the bug fixed, then a grid of risks

**The phase-target bug in 07a §2 is fixed,** and §2 and its fine grid were re-run on the same seeds.
- The no-edge rows rose: at 1% risk and 25 trades a month, +$4,206 became +$4,839.
- So the fine grid's W rose a little at σ 1.0: 0.95, 0.74 and 0.60 at 15, 25 and 40 bets a month, against 0.92, 0.70 and 0.55. The σ 1.75 cells did not change.

<!-- fill:WGRID -->
**The definition** (07a §3, unchanged): at the best risk, (a) the 24-month payouts less fees beat the no-edge rule's at the same risk and pace by at least $10,000, and (b) the rule is funded within 12 months at least half the time. Now the best risk comes from a grid, 0.25% to 3%, at 5 to 40 bets a month (10,000 runs a row, `--wgrid`).

**One choice is mine: a sizing at which a no-edge rule buys more than 5 challenges in 24 months is left out as account rolling,** which FTMO forbids (07a §1). Above 1.5% the model pays a no-edge rule well by re-buying, so the unrestricted grid finds W at sizings nobody may use. Both are shown.

| σ | Bets a month | W, any risk (risk) | W, no account rolling (risk) |
|---|---|---|---|
| 1 | 5 | 0.73 (3%) | 0.85 (2%) |
| 1 | 8 | 0.66 (3%) | 0.93 (1.5%) |
| 1 | 10 | 0.58 (2%) | 0.84 (1.5%) |
| 1 | 12 | 0.53 (2%) | 0.77 (1.5%) |
| 1 | 15 | 0.47 (2%) | 0.72 (1.5%) |
| 1 | 21.75 | 0.41 (2%) | 0.80 (1%) |
| 1 | 25 | 0.41 (2%) | 0.75 (1%) |
| 1 | 40 | 0.40 (2%) | 0.82 (0.75%) |
| 1.75 | 5 | 0.45 (3%) | 0.69 (1.5%) |
| 1.75 | 8 | 0.44 (3%) | 0.81 (1%) |
| 1.75 | 10 | 0.47 (3%) | 0.75 (1%) |
| 1.75 | 12 | 0.46 (1.5%) | 0.85 (0.75%) |
| 1.75 | 15 | 0.39 (1.5%) | 0.78 (0.75%) |
| 1.75 | 21.75 | 0.35 (1.5%) | 0.95 (0.5%) |
| 1.75 | 25 | 0.35 (1.5%) | 0.88 (0.5%) |
| 1.75 | 40 | 0.38 (1.5%) | 0.72 (0.5%) |

- **Without account rolling, W runs from 0.69 to 0.95 across the cells; the middle cell is 0.81.** It does not climb for slow rules: a slow rule takes a larger risk, which the grid now allows.
- **The cutoff of 5 challenges is mine, and W rests on it:** at 4 the middle is 0.93 (range 0.78–1.41); at 6 it is 0.75 (range 0.61–0.85). It is the operator's to change.
- **So one W for every registration: 0.8,** the middle of the cells, rounded (the operator's rule: if W comes out near one number across bet rates, fix one).
- **H** comes from the proof years and the VIF (§2.1). W is the size worth trading; H is the size a proof span can show.
<!-- /fill:WGRID -->

### 2.6 The funded check: even spending against halving

<!-- fill:FUNDED -->
**Simulated** (20,000 runs a cell, W = 0.8). The looks are at 50, 100, 200, 400 and 800 live bets, and the check stops when the upper bound is below W:
- **halving:** α of 5%, 2.5%, 1.25%, 0.63% and 0.31% at the five looks;
- **even:** 2% at each look.

The share stopped by the given look:

| Bets a year | True SR | Halving, by 100 bets | Halving, by 800 | Even, by 100 bets | Even, by 800 |
|---|---|---|---|---|---|
| 180 | 0 | 15.1% | 29.6% | 9.8% | 43.6% |
| 180 | 0.3 | 11.0% | 17.1% | 6.9% | 24.6% |
| 180 | 0.6 | 7.6% | 9.8% | 4.3% | 12.1% |
| 180 | 0.8 (= W) | 6.4% | 7.4% | 3.6% | 7.5% |
| 180 | 1.5 | 2.5% | 2.6% | 1.5% | 1.7% |
| 261 | 0 | 13.0% | 23.2% | 9.7% | 34.5% |
| 261 | 0.3 | 10.2% | 15.0% | 7.4% | 21.1% |
| 261 | 0.6 | 7.9% | 9.9% | 5.6% | 12.0% |
| 261 | 0.8 (= W) | 6.2% | 7.4% | 4.2% | 8.1% |
| 261 | 1.5 | 3.3% | 3.4% | 1.4% | 1.8% |

- **Both stay inside 10%** for a rule exactly at W: halving 7.4%, 7.4%; even 7.5%, 8.1% by the last look.
- **Even spending stops more dead rules by the last look:** 43.6%, 34.5% against 29.6%, 23.2% at SR 0 (180 and 261 bets a year).
- **Halving stops more early:** 15.1%, 13.0% against 9.8%, 9.7% by 100 bets.
- **By the operator's rule** (keep the one that stops more dead rules within the same 10%): **even spending.** The cost is that a dead rule is caught later. 800 bets is about four and a half years at 180 a year, and three at 261.
<!-- /fill:FUNDED -->

### 2.7 What H3 named, and the proof's power

<!-- fill:H3POWER -->
**An effect with no edge, published because its authors found t ≥ 2 over their sample, then put through the legs.**
- 400,000 runs a shape at 120 bets a year, W 0.8. About 2.3% of runs are "published".
- Our years inside the authors' sample are their years, so they carry the same luck.

| Shape | Published runs | Old design: the hold-out (inside the sample) as proof | New: in-sample replication passes | New: the proof passes | New: reaches the challenge decision |
|---|---|---|---|---|---|
| D4/D11-like: authors 2001–2018; ours inside: hold-out 2007–2014, in-sample 2015–2018; proof 2019–Jul 2026 | 9,081 | **46.3%** | 99.6% | 4.9% | **3.7%** |
| MM-like: authors 1974–Apr 2020; ours inside: hold-out 2007–2014, in-sample 2015–Apr 2020; proof May 2020–Jul 2026 | 9,229 | **23.8%** | 99.3% | 5.0% | **3.9%** |

- **The old design passed a selected no-edge effect a quarter to a half of the time.** That confirms the second review's estimate for the D4 shape (about 45–50%).
- **The new proof passes it at its nominal 5%.** The replication passes it almost always, because those years carry the authors' luck. That is why replication proves nothing.
- **The forward check then stops a little of what is left.**

**The proof's power** (the daily unit, 261 bets a year; simulated at VIF 1 with 20,000 runs, analytic at VIF 1.29):

| True SR | 6.2 years, VIF 1 | 6.2 years, VIF 1.29 | 7.5 years, VIF 1 | 7.5 years, VIF 1.29 |
|---|---|---|---|---|
| 0 | 4.5% | 5% | 5.4% | 5% |
| 0.3 | 19.2% | 16% | 19.6% | 18% |
| 0.6 | 44.6% | 37% | 51.2% | 42% |
| 1 | 80.2% | 71% | 86.8% | 78% |
| 1.5 | 98.2% | 95% | 99.3% | 98% |

**At a true SR of 0.3, a proof of 6.2–7.5 years passes 19%–20% of the time.** No length we hold changes that much.
<!-- /fill:H3POWER -->

### 2.8 The table: the odds of the whole route

<!-- fill:ROUTE -->
**A portfolio on the daily unit** (one bet a weekday, σ 1.0):
- proved on 7.5 years (§2.4), with the replication on 4 in-sample years (the hold-out replication is not read, §2.9);
- W = 0.8; the forward floor is 50 days.
- The SR estimate in each leg is drawn on the normal approximation with the VIF shown.
- Pay is 07a §2's model at the registration's risk, 1% a day (the W grid's best sizing without account rolling at this pace), 20,000 runs a row, at the same true SR.

| True SR | Reaches the challenge decision, VIF 1 | VIF 1.29 | Months from registration to that decision | Then in 24 months: net payouts less fees, mean | Funded within 12 months | Challenges bought | Expected value of the route, VIF 1 (chance × pay) |
|---|---|---|---|---|---|---|---|
| 0 | 4% | 4% | about 2.3 | $3,949 | 44% | 3.81 | $165 |
| 0.3 | 17% | 15% | about 2.3 | $7,297 | 52% | 3.06 | $1,255 |
| 0.6 | 44% | 37% | about 2.3 | $11,317 | 62% | 2.74 | $5,002 |
| 1 | 78% | 71% | about 2.3 | $17,323 | 73% | 2.36 | $13,546 |
| 1.5 | 93% | 91% | about 2.3 | $26,962 | 84% | 1.98 | $24,966 |

- **The months** are the forward test alone: 50 weekdays is 2.3 months, and two month-ends and ten weekends fall inside it. More if parity needs longer.
  - **Before registration** come the review of this file, the January capture, OANDA's history depth and the operator's word.
  - **The forward test also needs** the new engine able to paper-trade the portfolio.
- **The no-edge row pays because §2's model pays luck** (re-buys and the 10% floor; 07a §2). It is not evidence; it is why only the proof counts.
- **The forward check stops few no-edge rules after a passed proof:** the proof passes 5.1% and the route 4.2% at VIF 1.
- **Plainly:**
  - **At a true SR of 0.3,** the route reaches the challenge about 17% of the time at VIF 1, and 15% at VIF 1.29.
  - **At a true SR of 0.6,** the route reaches the challenge about 44% of the time at VIF 1, and 37% at VIF 1.29.
  - **At a true SR of 0,** the route reaches the challenge about 4% of the time at VIF 1, and 4% at VIF 1.29.
  - 08b's central for the portfolio is about −0.1 at the 58% haircut and about 0.4 at 26% (08b §8.3).
  - The route's value lies almost all in the true SR, which only the proof can find out.
<!-- /fill:ROUTE -->

### 2.9 The replication's power (the first review's M1)

**On the normal approximation,** with a published gross SR of s and our estimate over T years having an error of √(VIF/T):
- the 99% test stops a bench that finds only half the effect when our estimate falls below s − 2.326 × √(VIF/T);
- its power is Φ((s/2 − 2.326 √(VIF/T)) / √(VIF/T)) = Φ(s√T / (2√VIF) − 2.326).

**For D4's paper trade** (s = 0.69, the paper's gross):
- on 4 in-sample years: Φ(0.69 − 2.326) = **5%**;
- on 8 hold-out years: Φ(0.98 − 2.326) = **9%**.

**So for P1 the hold-out replication is not read** (leg 3), and 2007–2014 stays clean. The in-sample replication is read with the proof, as the operator asked, and catches gross errors only.

**MM's object** is Baltussen et al.'s βROD (a regression coefficient, gross). Its power is worked at registration from the per-market t-statistics.

---

## 3. Where W still decides

- **The forward paper test** (leg 4): stop if the 90% upper bound is below W. At 50 daily bets that bound is wide. At W = 0.8 it stops about one in six of the no-edge rules that passed the proof (§2.8).
- **The funded check** (leg 6).
- **The kill on the proof span,** only beyond T* years (§2.1). Of the current candidates, only the turn of the month's span can be that long.
- **The in-house in-sample kill,** through K.

**Not the proof.** The proof's line is 0, against the placebo.

---

## 4. What this changes elsewhere

- **07a §3's legs for published effects,** the recency leg among them, are replaced by §1.
  - **The dated note in 07a §3 that says so is not yet written.** The shell guard refused the command that would have written it, and under the operator's rule of 21 December a refusal is not met by another route.
  - It waits for the operator. Until it is written, this file governs where the two differ.
- **08b:** its proof spans and its in-sample read are restated (08b §8.1, §8.3).
- **The registration drafts:**
  - CAL is dropped (the operator);
  - D11 is not a member (08b §8.1);
  - D4 and MM are members of `review/registrations/P1-portfolio-draft.md`, which uses §1's legs. D4's form waits for the operator (§2.3).
- **07 R6.4,** as 08b §5 proposed it, takes §2.4's staggered entry in place of "the span where every member has data".

---

## 5. Least sure of, and not checked

- **The bets are two-point and independent** in every simulation but the route table. The route table draws the SR estimate on the normal approximation, with a VIF. Fat tails widen the bounds further.
- **The placebo's variance** is not simulated (§2.2).
- **The replication test's line** (99%, gross against gross) is mine.
- **The H3 simulation** gives the authors our cost-free returns and selects on t ≥ 2 over their whole sample. Real selection is messier. The new proof's 5% does not depend on it; the old design's 24–46% does.
- **W** rests on 07a §2's model, its shapes, and my account-rolling cutoff. Each cell's W is the least over seven noisy risks, which pulls it down a little.
- **The route table** takes the proof's SR (drift removed) to be the SR the challenge pays on: it assumes no market drift, and no decay over the 24 paid months.
- **Multiplicity:** each registration is one 5% trial. Three registrations of no-edge effects give at least one proof pass about 14% of the time.

---

## 6. The first review (22 December), and what was done

| # | Finding | Done |
|---|---|---|
| Critical | The placebo paid the rule's costs, so costs cancelled and the proof was gross. A member that loses money net could pass, and the 50-day forward check stops few | **The placebo carries no costs.** The statistic is the rule's net R less the exposure's gross R (§1, §2.2) |
| High | Keeping the clock slot subtracted D4's published effect (the London-morning decline). "D1's sampler" did not replay the rule's exits | **Month-only draws, slot not kept; exits replayed. Each member's registration says what its placebo leaves in** (§2.2) |
| M1 | The replication had almost no power, yet reading the hold-out spends it. P1's MM object was a gross β, while 07c said net SR | **Gross against gross. The hold-out replication is read only if its stated power is at least 50%;** for P1 it is not read (§1 leg 3, §2.9) |
| M2 | The kill used the excess, but W is defined on absolute net payouts | **The kill uses the proof's statistic,** which is what W measures in 07a §2's model (a rule with no market drift). An expected premium may be stated in advance (§1, §2.2) |
| M3 | "What was known" left out the project's own Asian-range-break runs on gold over 2015–2026 | **Listed. D4's form is put to the operator** (§2.3) |
| M4 | The bootstrap's settings were a free choice on the pass line | **Fixed in the registration:** 5-day blocks, 10,000 resamples, a seed (§1) |
| M5 | The route table ran at VIF 1, with one SR for proof and pay, and no decay | **VIF 1.29 rows added.** The single SR and no decay are stated as assumptions (§2.8, §5) |
| L1 | T* left out the VIF | **T* = VIF × (2.927/W)²** (§1, §2.1) |
| L2 | The cutoff barely changes the forward leg; each cell's W is a minimum over noisy risks; an unused JSON mean could be taken for W | **Stated** (§2.5, §5). The JSON field is renamed `w_mean_any_risk_unused` |
| L3 | The fill script could not reproduce the document | **Marker blocks.** The fill rewrites them on every run, and the prose outside quotes no simulated figure that is not in a block |
| L4 | P1's MM figures were stale. The H3 simulation used W = 1 | **P1 corrected (08b §8.3). H3 now uses the adopted W** |
| L5 | Multiplicity was not reported | **Stated** (§5) |

**The second review** (22 December, fresh context): **no Critical and no High.** Its fixes were checked by the author only (decision 0013 asks no further pass).

| # | Finding | Done |
|---|---|---|
| M1 | Replaying the exits on a placebo entered at a random time did not match time in market. A clock exit was undefined, and stops in quiet hours held longer, which inflated a short's excess in a rising month by about 0.15–0.3 SR | **The placebo keeps the real trade's holding duration,** with no stop and no target (§2.2) |
| M2 | The up-break fade's hold-out is not clean: round 1 read its trigger family (the ARB pair) on 2007–2014 | **Stated in §2.3 and P1 §8.** Its proof could only be forward |
| M3 | Removing the drift flatters a short in a rising market (about 0.5 SR for gold's 2019–2026), and the text called it only conservative | **Its sign and size are stated. Every registration states the expected drift on each member's side,** for the kill, the forward check and the route table; zero is allowed with a reason (§2.2) |
| L3 | P1 compared published per-market β with our pooled β | **The same estimand:** our equal-weight mean of per-market β |
| L4 | Leg 3's "5–9%" mixed the in-sample test's figure in; MM's power was not computed, yet P1 said "not read, the same" | **Reworded** (§1, P1 §5) |
| L5 | The claim that no simulated figure sits outside a block was false | **Reworded** (header) |
| L6 | The bootstrap's construction was not fixed | **Circular blocks, percentile bounds** (§1, P1 §5) |
| L7 | Stale script comments | **Updated.** The H3 run still applies a hold-out replication; it stops no run (4.9% either way) |
| Q3 | The forward check is absolute while the proof removes drift, and the funded check did not name its statistic | **Both forward checks now use the absolute net R, the forward one with the stated drift added. Both are named** (§1) |
