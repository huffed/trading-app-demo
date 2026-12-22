# 07c — The proof legs, redesigned

**Date:** 2026-12-21 · **Status:** a draft for review. It decides no kill until a skeptical review of it comes back clean (the operator: new text, its own review count).

**What it replaces:**
- **For published effects,** 07a §3's legs and its additions of 16 and 17 December.
- **For in-house directions,** 07a §3 stands, with the new W (§2.5) and the funded check's spending (§2.6).

**Reproduce** (simulation only, no market data):
- `pnpm exec tsx review/scripts/07c-proof-legs.ts --w=0.8 --proof-years=7.5` → `review/results/07c-proof-legs.json` (seed 20261221).
- `pnpm exec tsx review/scripts/07a-challenge-sim.ts --wgrid` → `review/results/07a-challenge-wgrid.json`.
- `pnpm exec tsx review/scripts/07a-challenge-sim.ts --table` → `review/results/07a-challenge-portfolio.json`.

---

## 1. The principle, and the legs

**The principle (the operator, 21 December): a direction's proof comes from data nobody chose it on.**

**A published effect, or a rule built on one,** is proved on every year after its published sample ends that we hold and have not run it on, wherever those years fall:
- for D4 and D11: January 2019 to July 2026;
- for MM: May 2020 to July 2026;
- for the turn of the month: every year we hold, subject to §2.3.

**Our years inside a published sample prove nothing for that effect.** They are its **replication check:** does the bench find the effect where the authors did?
- The in-sample ones are read together with the proof.
- The hold-out ones are read only after the proof has passed, in the same registration, so that a failed proof leaves the hold-out unread.

**An in-house direction,** found or shaped on our in-sample, is proved on the hold-out, as 07a §3 has it.

### The legs for a published effect, in order

1. **The registration,** fixed before any return is read (below).
2. **One read: the proof span and the in-sample replication years, together.** Three tests, all on that one read:
   - **The proof.** The rule's net R on the proof span, less its exposure-matched placebo's (§2.2). It passes if the one-sided 95% lower bound of the SR is above 0.
     - The bound uses the day-block bootstrap error. A VIF, measured from the proof span itself by the same bootstrap, is reported with it.
   - **The kill on the proof span** (what is left of the in-sample kill, §2.1). It stops if the one-sided 90% upper bound of the same SR is below W.
     - It can bite only on a proof span longer than T* = ((1.645 + 1.282)/W)² years.
   - **The replication on the in-sample years inside the published sample.** It stops if the published SR, net of our costs (fixed in the registration), lies above the one-sided 99% upper bound of our SR on those years.
     - That is a bench check, not evidence for the effect: the bench, or our market, does not show what the authors showed where they looked.
     - At 99% it stops a true effect about 1% of the time.
3. **The hold-out replication,** read only if leg 2 passed. The same test, on our hold-out years inside the published sample.
4. **The forward paper test.**
   - At least 50 bets. It runs on until parity has covered each kind of event the rule meets monthly: weekend holds, rollovers, reopen fills, a Friday refusal, a month-end.
   - It stops if the one-sided 90% upper bound of its SR (absolute net R, no placebo) is below W.
5. **The challenge decision,** the operator's.
6. **The funded check:**
   - looks at 50, 100, 200, 400 and 800 live bets;
   - 2% of α at each look;
   - it stops if the 98% upper bound of the live SR is below W (§2.6).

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
- **The proof span, by dates.** The replication spans, by dates. The published SR the replication is tested against, net of our costs.
- **The placebo** (§2.2): its sampler, matching keys, number of draws and seed.
- **W, and the risk per bet** (§2.5).
- **What was known** about the proof years when it was written (§2.3), and the proof start that follows from it.
- **For a portfolio,** the members, their weights, and each member's entry date (§2.4).
- **The trial ledger entry.** One registration is one trial. Its proof span is spent for every member, and no member is later evaluated alone on it.

---

## 2. The operator's eight points

### 2.1 What is left of the in-sample kill and of K

**Checked: the operator's arithmetic holds.**
- A proof that passes has an estimate of at least 1.645 standard errors. Its 90% upper bound is then at least (1.645 + 1.282) = 2.927 standard errors, which is 2.927 √VIF / √T in SR.
- H = 2.487 √VIF / √T is always below that. So **H never bites on a proof span that passed.**
- **W bites only when T > T* = (2.927/W)²:**

| W | T* (years) |
|---|---|
| 0.6 | 23.8 |
| 0.8 | 13.4 |
| 1.0 | 8.6 |

**Simulated** (120 bets a year, 20,000 runs a cell): the share of passing proofs the kill then stops.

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

- **So for D4, D11 and MM (6.2–7.5 proof years), the kill adds nothing.** It decides only on long proof spans, such as the turn of the month's (§2.3), and then only if W is above about 0.69.
- **With W = 0.8 (§2.5), T* is 13.4 years.** The kill can bite on the turn of the month's span (up to about 18 years), and not on D4's or MM's.
- **K's remaining job** is in-house directions, where the in-sample kill runs before the hold-out is spent.
- **For a published effect, H is information:** the SR the proof span can show with 80% power. The registration states it beside its expected net SR, so that a proof too short for the size expected is seen before it is spent.
  - H on 6.2 years is 1.00; on 7.5 years, 0.91; on 17.5 years, 0.59 (VIF 1).

### 2.2 Exposure: the placebo, fixed in advance

**Gold more than doubled between 2019 and 2026.** A rule that is net long earns part of that by being long, and a net short pays it. **So the proof measures the rule against its exposure-matched placebo, not against zero.**

**The placebo is D1's sampler** (`review/scripts/r1-d1.ts`, a library function under 07 §10). The registration fixes:
- **What is kept from each real trade:**
  - its side;
  - its holding time, entry to exit by the clock;
  - its risk;
  - its cost model;
  - the calendar month it falls in;
  - its clock slot (the hour band the rule enters in).
- **What is drawn:** the trade's day, uniformly among the same month's trading days on which the rule's own gates allow an entry in that slot.
  - Fallback if a month has too few such days: the neighbouring month, then any day in the quarter. That is fixed in advance, and the count of fallbacks is reported.
- **The number of placebo series and the seed:** 1,000 series, seed stated.
- **The statistic:** each day's rule R, less the mean over the 1,000 placebo series of that day's R, summed on the daily unit.
  - The proof's bound is the day-block bootstrap of that daily difference.
  - The VIF is measured on the difference.
- **Costs:** the placebo pays the same costs as the rule.
- **A rule with no net exposure still runs it.** It is cheap, and it removes any calendar drift the rule rides by its timing.

**What the proof then says:** the rule's timing earns more than the same exposure at random times in the same months. A portfolio's statistic sums each member's difference.

**What the placebo cannot do:** remove a drift the rule meets only by its timing within the slot. That part is the effect.

**Power.**
- The difference's variance is about the rule's own: the placebo mean over 1,000 series is nearly constant.
- If the rule and its placebo move together (the same market, overlapping hours), the variance is lower, and the proof stronger.
- §2.7's power figures assume no gain.

### 2.3 What was known

**Every registration lists what was read about its proof years before it was written:** later papers, the authors' own updates, our round 1. With dates.

- **Dropping an effect on such evidence costs nothing:** nothing is run.
- **Keeping an effect because a later study found it alive uses that study's years.** Its proof then starts after that study's sample ends.

**For the candidates now:**

**D4 and D11.**
- **Known about 2019–2026:**
  - gold's path (it more than doubled);
  - round 1, which ran the five deployed rules, not D4's or D11's direction, on 2015–2026 and the hold-out;
  - the cost screen of 16 December, which was desk arithmetic, not a run.
- **No study of the London-morning decline after 2018 was read.**
- **Proof:** January 2019 to July 2026, 7.5 years.

**MM.**
- **Known:** Li, Sakkas and Urquhart, cash indices 2005–2017, which is before the proof years. Baltussen et al.'s own sample ends in May 2020.
- **Proof:** May 2020 to July 2026, 6.2 years.

**The turn of the month.**
- McConnell and Xu's sample ends in 2005 (January 2006 abroad).
- Carchano and Pardo (S&P 500 futures alive to April 2008) was read before any registration. **If the turn of the month is kept partly because of it, the proof starts in May 2008.**
- Maberly and Waggoner (gone in S&P futures in 1991–1999) is evidence for dropping, which costs nothing.
- **Proof:** May 2008 on, as far back as OANDA's index history goes. That is up to about 18 years, so the kill of §2.1 can bite.

**Breedon and Ranaldo** (08b §8.4 (d)).
- Krohn, Mueller and Whelan find the same EUR pattern alive in 1999–2019. If it is kept partly because of that, **the proof starts in January 2020** (6.5 years), not July 2007.

### 2.4 Portfolios: one common span, or members entering at their own starts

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
- **So: staggered,** each member at its own fixed risk from its own post-sample start. For D4 and MM, 7.5 years, with MM from May 2020.

### 2.5 W: the bug fixed, then a grid of risks

**The phase-target bug in 07a §2 is fixed,** and §2 and its fine grid were re-run on the same seeds.
- The no-edge rows rose: at 1% risk and 25 trades a month, +$4,206 became +$4,839.
- So the fine grid's W rose a little at σ 1.0:
  - 0.95, 0.74 and 0.60 at 15, 25 and 40 bets a month;
  - it was 0.92, 0.70 and 0.55.
- The σ 1.75 cells did not change.

**The definition** (07a §3, unchanged): at the best risk, (a) the 24-month payouts less fees beat the no-edge rule's at the same risk and pace by at least $10,000, and (b) the rule is funded within 12 months at least half the time. Now the best risk comes from a grid, 0.25% to 3%, at 5 to 40 bets a month (10,000 runs a row, `--wgrid`).

**One change, which is mine: a sizing at which a no-edge rule buys more than 5 challenges in 24 months is left out.** That is account rolling, which FTMO forbids (07a §1). Above 1.5% the model pays a no-edge rule well by re-buying, at 40 bets a month and 2% risk, 27 challenges, so the unrestricted grid finds W at sizings nobody may use. Both are shown.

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

- **Without account rolling, W runs from 0.69 to 0.95 across the cells; the middle cell is 0.81.** It does not climb for slow rules: at 5 bets a month a slow rule takes a larger risk, which the grid now allows.
- **The cutoff of 5 challenges is mine.** At 4 the middle is 0.93 (range 0.78–1.41); at 6 it is 0.75 (range 0.61–0.85).
- **So one W for every registration: 0.8,** the middle of the cells, rounded. The operator's rule: if W comes out near one number across bet rates, fix one. The cells run 0.69 to 0.95. **The cutoff moves the middle between 0.75 and 0.93,** so W rests on that choice as much as on the model. It is the operator's to change.
- **H** comes from the proof years and the VIF (§2.1). W is not H: W is the size worth trading, H the size a proof span can show.

### 2.6 The funded check: even spending against halving

**Simulated** (20,000 runs a cell, W = 0.8): looks at 50, 100, 200, 400 and 800 live bets; stop when the upper bound is below W. Halving spends 5%, 2.5%, 1.25%, 0.63% and 0.31%; even spending 2% at each look. The share stopped by the given look:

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
- **Even spending stops more dead rules by the last look:** 43.6%, 34.5% against 29.6%, 23.2% at SR 0. **Halving stops more early:** 15.1%, 13.0% against 9.8%, 9.7% by 100 bets.
- **By the operator's rule** (keep the one that stops more dead rules within the same 10%): **even spending.** The cost is that a dead rule is caught later; 800 bets is about four and a half years at 180 a year, three at 261.

### 2.7 What H3 named, and the proof's power

**An effect with no edge, published because its authors found t ≥ 2 over their sample, then put through the legs** (400,000 runs a shape at 120 bets a year, W 1; about 2.3% of runs are "published"). Our years inside the authors' sample are their years, so they carry the same luck.

| Shape | Published runs | Old design: the hold-out (inside the sample) as proof | New: in-sample replication passes | New: the proof passes | New: reaches the challenge decision |
|---|---|---|---|---|---|
| D4/D11-like: authors 2001–2018; ours inside: hold-out 2007–2014, in-sample 2015–2018; proof 2019–Jul 2026 | 9,081 | **46.3%** | 99.6% | 4.9% | **3.7%** |
| MM-like: authors 1974–Apr 2020; ours inside: hold-out 2007–2014, in-sample 2015–Apr 2020; proof May 2020–Jul 2026 | 9,229 | **23.8%** | 99.3% | 5.0% | **3.9%** |

- **The old design passed a selected no-edge effect a quarter to a half of the time,** as the second review estimated for the D4 shape (about 45–50%).
- **The new proof passes it at its nominal 5%.** The replication passes it almost always, since those years carry the authors' luck, which is why replication proves nothing. The forward check then stops about a quarter of what is left.

**The proof's power** (the daily unit, 261 bets a year; simulated at VIF 1, 20,000 runs; analytic at VIF 1.29):

| True SR | 6.2 years, VIF 1 | 6.2 years, VIF 1.29 | 7.5 years, VIF 1 | 7.5 years, VIF 1.29 |
|---|---|---|---|---|
| 0 | 4.5% | 5% | 5.4% | 5% |
| 0.3 | 19.2% | 16% | 19.6% | 18% |
| 0.6 | 44.6% | 37% | 51.2% | 42% |
| 1 | 80.2% | 71% | 86.8% | 78% |
| 1.5 | 98.2% | 95% | 99.3% | 98% |

**At a true SR of 0.3, about the size 08b expects after decay, a proof of 6.2–7.5 years passes 19%–20% of the time.** No length we hold changes that much.

### 2.8 The table: the odds of the whole route

**A portfolio on the daily unit** (one bet a weekday, σ 1.0), proved on 7.5 years (§2.4), replicated on 4 in-sample years and then 8 hold-out years, W = 0.8, the forward floor 50 days. The replication's published SR is taken as the true SR (no selection, no decay). Pay is 07a §2's model at the registration's risk, 1% a day (the W grid's best sizing without account rolling at this pace), 20,000 runs a row.

| True SR | Chance it reaches the challenge decision | Months from registration to that decision | Then, in 24 months: net payouts less fees, mean | Funded within 12 months | Challenges bought | Expected value of the route (chance × pay) |
|---|---|---|---|---|---|---|
| 0 | 4% | about 2.5 | $3,949 | 44% | 3.81 | $161 |
| 0.3 | 18% | about 2.5 | $7,297 | 52% | 3.06 | $1,284 |
| 0.6 | 44% | about 2.5 | $11,317 | 62% | 2.74 | $4,956 |
| 1 | 79% | about 2.5 | $17,323 | 73% | 2.36 | $13,615 |
| 1.5 | 92% | about 2.5 | $26,962 | 84% | 1.98 | $24,832 |

- **The months** are the forward test alone: 50 weekdays is 2.3 months, and two month-ends, ten weekends and as many Friday cuts fall inside it, so parity is covered by then. The bench run itself takes days. Before registration come the review of this file, the January capture, OANDA's history depth and the operator's word; and the forward test needs the new engine able to paper-trade the portfolio.
- **The no-edge row pays because §2's model pays luck** (re-buys and the 10% floor; 07a §2). It is not evidence; it is why only the proof counts.
- **Plainly:**
  - If the portfolio's true SR is 0.3, about what 08b expects after decay, it reaches the challenge about one time in five or six (18%).
  - At 0.6, a little under one time in two (44%).
  - With no edge, one time in twenty-five (4%). That is the proof's 5% less what the forward check catches.
  - The route's value lies almost all in the true SR, which only the proof can find out.

---

## 3. Where W still decides

- **The forward paper test** (leg 4): stop if the 90% upper bound is below W. At 50 daily bets that bound is wide. At W = 0.8 it stops about one in six of the no-edge rules that passed the proof (4.9% to 4.1% in §2.8's table), and about one in four at W = 1.0 (§2.7).
- **The funded check** (leg 6).
- **The kill on the proof span,** only beyond T* years (§2.1). Of the current candidates, only the turn of the month's span can be that long.
- **The in-house in-sample kill,** through K.

**Not the proof.** The proof's line is 0, against the placebo.

---

## 4. What this changes elsewhere

- **07a §3's legs for published effects,** the recency leg among them, are replaced by §1. **The dated note in 07a §3 that says so is not yet written:** the shell guard refused the command that would have written it, and under the operator's rule of 21 December a refusal is not met by another route. It waits for the operator (the turn's message, BLOCKED ON YOU). Until it is written, this file governs where the two differ.
- **08b:** its proof spans and its in-sample read are restated (08b §8.1, §8.3).
- **The registration drafts:**
  - CAL is dropped (the operator);
  - D11 is not a member (08b §8.1);
  - D4 and MM become members of `review/registrations/P1-portfolio-draft.md`, which uses §1's legs.

  The single drafts keep their rule definitions. Their legs rows are superseded by P1's.
- **07 R6.4,** as 08b §5 proposed it, takes §2.4's staggered entry in place of "the span where every member has data".

---

## 5. Least sure of, and not checked

- **The bets are two-point and independent** in every simulation here. Fat tails and dependence widen the bounds. The VIF covers the second only through the bootstrap.
- **The placebo's variance gain** (§2.2) is not simulated.
- **The replication test's line** (99%, against the published SR net of our costs) is mine.
  - It tests the bench, not the effect.
  - A looser line stops fewer true effects and catches fewer bench errors.
  - Its 1% false stop on a true effect is assumed, not measured with real costs.
- **The H3 simulation** gives the authors our cost-free returns and selects on t ≥ 2 over their whole sample. Real selection is messier. The new proof's 5% does not depend on it; the old design's 24–46% does.
- **W** rests on 07a §2's model and its shapes. The model's simplifications are stated there.
- **The portfolio route** assumes a constant SR over every span. It does not model decay between the replication and the proof years.
