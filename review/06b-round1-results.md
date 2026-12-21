# 06b — Round 1 results: T0, D1, D2, D6's check, the forward test

**Date:** 2026-12-14 · **Code:** `b4aac5a` (pre-registration `review/06-improvements.md`, amended with the operator's decisions and reviewed twice, Appendices A and B) · **Runs:** each test once, in the pre-registered order, 22:48 to 23:05 UTC, every script exit 0.

## Parity events (auto-pauses)

None. Two read-only reads of the database since the last report, at 22:25 and 23:06 UTC:
- no watchlist row auto-paused;
- no pause event in `activity_log`;
- no position opened or closed since 16:00 UTC; the two ARB positions of 4 December are still open;
- the last scan completed at 23:00:13 UTC.

The running record is in `review/parity-list.md`.

## In one paragraph

**T0 is inconclusive: the deployed five are not shown out of sample.** On the pre-2015 hold-out (entries from 2007-01-01 to 2014-12-31), with the in-sample cost model and swap A:
- mean R was +0.004 over 638 trades (420 independent bets);
- the one-sided 95% lower bound was −0.19, and the two-sided 95% interval −0.23 to +0.26;
- the power to see the in-sample 0.255 was 0.92.

The two reported cases decide nothing: "as it was" (each year's spread, swap C_low) is also inconclusive, at +0.001, and "harsher" fails, at −0.12. The headline did not pass, so the operator's first-paragraph rule (headline passes, another case does not) did not trigger.

The other tests:
- **D1:** the patterns beat random entries under the same gates in-sample (p = 0.003 on N2), but not on the hold-out (p = 0.52).
- **D2:** the stack beats "long while the bias is bullish" in-sample, and on the hold-out does not.
- **D6's check:** a 10-session cap loses 25.6R; D6 is dropped.
- **The forward test:** 18 bets, below its first checkpoint; reported, not judged.

## What the table says happens next

The operator's table (06-improvements §9), as amended on 14 December: an inconclusive T0 is treated as "T0 fails" for what happens next, and is reported as "not shown out of sample".

> T0 fails: no challenge is bought on these five. They keep trading on paper as a parity record, nothing more is tuned on them, and the next round goes to the directions with a one-year evidence path (D4, D11).

- **D1** is reported as information, by the pre-registered case "T0 fails, whatever D1 says" (§9). It does fail on its primary null in one period (the hold-out).
- **D2**, for the verdict, in the table's words, for the hold-out: **the stack does not beat "long while the bias is bullish" at matched volatility.** In-sample it does.
- **D6** is dropped and recorded (§7's rule).
- **The forward test** changes nothing at 18 bets.

## T0 — the deployed set, frozen, on 2007–2014

`pnpm exec tsx review/scripts/r1-t0.ts` → `review/results/r1-t0.json`, `review/results/r1-t0-trades.csv`

**Mechanics checks, in all four runs** ($100K headline, "as it was", "harsher", $50K / 0.30% headline). All passed:
- 638 hold-out trades in each run;
- 0 replica mismatches;
- 0 ineligible entries;
- 0 `signal_exit`;
- 0 `force_close`, so the second way is the same as the first;
- 55 warm-up trades before S, not counted.

Every member's last entry is in October to December 2014, so no member stopped trading.

| Case | Costs | Mean R | 95% interval | One-sided 95% lower bound | Outcome |
|---|---|---|---|---|---|
| **Headline (decides)** | 0.4 bp spread, 0.5 bp slippage, swap A | **+0.004** | −0.227 to +0.259 | **−0.191** | **not shown out of sample** |
| As it was | each year's median spread, swap C_low | +0.001 | −0.230 to +0.253 | −0.192 | not shown out of sample |
| Harsher | each year's 90th-percentile spread + 0.0014% commission, swap A | −0.120 | −0.345 to +0.127 | −0.308 | fails |

**The headline with each swap model** (decides nothing):

| Swap | Mean R | Lower bound | Profit factor | Total R |
|---|---|---|---|---|
| A | +0.004 | −0.191 | 1.01 | +2.8 |
| C_high | +0.016 | −0.178 | 1.02 | +10.0 |
| C_low | +0.034 | −0.161 | 1.05 | +22.0 |
| none | +0.066 | −0.132 | 1.09 | +42.4 |

- **Win rate** 28.5% (182 of 638 at the target, 443 at the stop, 13 stagnant). In-sample it was 36.3% (`02-validation.md`).
- **Max drawdown** on the fixed-risk path, 0.42% of a constant $100K a trade: 27.7%, which is about 66R.
- **Independent bets** 420; power to see 0.255R: 0.92.
  - The in-sample mean (0.255) sits just inside the upper end of the hold-out's two-sided interval (0.259).
  - So the hold-out neither shows the edge nor rules out one as large as the in-sample estimate. Its point estimate is close to zero.

**By entry year** (headline, swap A, mean R and number of trades):

| 2007 | 2008 | 2009 | 2010 | 2011 | 2012 | 2013 | 2014 |
|---|---|---|---|---|---|---|---|
| +0.50 (88) | −0.22 (101) | +0.31 (81) | −0.41 (80) | +0.41 (104) | −0.23 (58) | −0.50 (60) | −0.17 (66) |

Not tested: whether these swings follow gold's own direction. The year table was not pre-registered as a decision, and the pins were not read for yearly returns.

**Without the spike-bar trades** (decides nothing).
- Of the manifest's 29 flagged H4 bars, 27 fall in the window, and all 27 are in the bars after the weekend drop.
- 8 trades had an entry or exit bar among them.
- Without them: mean R +0.017 over 630 trades, lower bound −0.178, not shown out of sample.
- The script read the list and printed only counts.

**The 10% member drawdown stop, switched off** (decision 2). No member would have crossed it, at either size, on the engine's own measure or with swap A.
- The lowest member equity was 93.75% of its start: Engulfing r080, with swap A, at $100K / 0.42%.
- On the engine's own measure, the lowest was 94.77%, on 2009-09-10.

**After-run spread charge** (second reviewer L1). In both reported cases it turned no trade from a win into a loss and pushed no loss past the engine's 0.25R streak line. The nearest trade to zero was more than 0.3R away. So the re-entry cooldown and the loss streak would not have differed in a run with that spread, and no halt fired. Compounded size would differ slightly; R removes the compounding.

**The challenge from 1 January of each year** ($50K, 0.30%, headline costs, swap A):

| Start | Phase 1 | Status at 12 months | Status at 24 months |
|---|---|---|---|
| 2007 | passed 2007-10-16 | funded (2007-11-05) | funded |
| 2008 | max loss 2009-01-07 | running (phase 1) | failed in phase 1 (max loss) |
| 2009 | passed 2011-08-19 | running (phase 1) | running (phase 1); phase 2 later failed on max loss |
| 2010 | max loss 2011-01-13 | running (phase 1) | failed in phase 1 (max loss) |
| 2011 | passed 2011-08-18 | running (phase 2) | running (phase 2); phase 2 later failed on max loss |
| 2012 | max loss 2013-05-08 | running (phase 1) | failed in phase 1 (max loss) |
| 2013 | max loss 2014-10-20 | running (phase 1) | failed in phase 1 (max loss) |
| 2014 | not resolved | running (data ends 2014-12-31) | running (data ends) |

At 24 months: 1 of 7 complete start years funded, 4 failed, 2 still running.

## D1 — placebo entries

`pnpm exec tsx review/scripts/r1-d1.ts` → `review/results/r1-d1.json`. Every trade is scored by the replica, in R per unit notional, with swap A. Each null has 2,000 draws.

| Period | Deployed mean R (trades, bets) | N2 placebo mean (95th pct) | p, N2 (primary) | N1 placebo mean | p, N1 | Passes |
|---|---|---|---|---|---|---|
| In-sample 2015 to 2026-07-09 | +0.264 (862, 557) | +0.064 (0.169) | **0.0030** | +0.102 | 0.0095 | **yes** |
| Hold-out 2007–2014 | +0.003 (638, 420) | +0.006 (0.131) | **0.518** | +0.015 | 0.558 | **no** |

- **No fallback in either period:** 0% of trades slot-to-month, split or with replacement. So N2 is not degenerate, and N1 decides nothing.
- **The hold-out's mechanics checks passed** (the same 638 trades as T0's headline).
- **Read as information** (T0 decides first). In-sample, the deployed entries beat random entries taken under the same gates by about 0.2R. That is the sample the patterns were chosen on. On the hold-out, both are near zero, and random entries under the same gates did slightly better.

## D2 — the stack against three fixed comparators

`pnpm exec tsx review/scripts/r1-d2.ts` → `review/results/r1-d2.json`.
- Daily marks per New York session, with swap A. Comparators pay 0.9 bp a switch in both periods.
- Each trade's marks sum to its P&L less swap within $7e-13.
- The hold-out's mechanics checks passed.

**In-sample**, 2,891 sessions from 2015-05-25 to 2026-07-07. The stack: Sharpe 0.75, 8.2% a year, volatility 11.0%.

| Comparator | Its Sharpe | Stack's excess at matched volatility, % a year | 95% interval | Lower bound | Correlation | Beats |
|---|---|---|---|---|---|---|
| BH | 0.41 | +3.7 | −1.5 to +9.1 | −0.8 | 0.57 | no |
| BIAS | 0.20 | +6.0 | +1.8 to +10.5 | +2.4 | 0.70 | **yes** |
| MA100 | 0.50 | +2.7 | −2.3 to +8.0 | −1.5 | 0.56 | no |

**Hold-out**, 2,079 sessions from 2007-01-01 to 2014-12-29. The stack: Sharpe 0.01, 0.1% a year, volatility 10.8%.

| Comparator | Its Sharpe | Stack's excess at matched volatility, % a year | 95% interval | Lower bound | Correlation | Beats |
|---|---|---|---|---|---|---|
| BH | 0.21 | −2.2 | −8.5 to +4.3 | −7.4 | 0.55 | no |
| BIAS | 0.31 | −3.2 | −8.6 to +2.2 | −7.7 | 0.72 | **no** |
| MA100 | 0.15 | −1.5 | −8.2 to +5.1 | −7.1 | 0.58 | no |

## D6 — the one-hour check

`pnpm exec tsx review/scripts/r1-d6.ts` → `review/results/r1-d6.json`. In-sample, Phase 2's 862 trades, swap A.
- 98 trades were held more than 10 sessions (22.7 on average). They earned 94.5R as they were, and 68.9R if closed at the cap.
- After the cap point:
  - the trades that went on to their target earned +84.7R;
  - those that went on to their stop lost −59.1R;
  - the swap paid after the cap was 14.5R.
- Total R with the cap is 201.9, against 227.5 without it: **the cap loses 25.6R. D6 is dropped and recorded.**
- §7's two caveats apply: the cap falls inside FTMO's break, and the capacity a capped exit frees is not modelled. That leans towards dropping.

## The forward test

`pnpm exec tsx review/scripts/r1-forward.ts` → `review/results/r1-forward.json`, on the pinned record of 14 December (25 closed paper trades).
- **Bets:** 18 (siblings within 30 minutes counted once).
- **Mean R per bet:** −0.339 with swap A, −0.309 swap-free. Per trade: −0.576.
- **Against the backtest:** the probability of a mean this low under the in-sample reference is 0.116. The line at a checkpoint is 0.0125, and the first checkpoint is at 25 bets, not reached.
- **Evidence of an edge:** the one-sided 98.75% lower bound of the paper mean is −1.27.
- **Power** to see the backtest's 0.256 is 0.18 at 25 bets; 80% needs about 279 bets.
- **State:** reported, not judged. The record keeps running as parity evidence.
- *21 December, at the pause of all five:* on the pinned record of that day (`review/inputs/paper-record-2026-12-21.json`, 27 trades), 19 bets, −0.377 R per bet with swap A, a probability of 0.095 under the backtest, and a lower bound of −1.27 (`review/results/r1-forward-2026-12-21.json`). The record ends below the first checkpoint, so the forward test decides nothing (VERDICT §6, addition of 21 December).

## The hold-out ledger and the trial ledger

- **Hold-out ledger** (06-improvements §10):
  - H1 (T0): the headline decided; the other cases, the second way and the spike exclusion decided nothing.
  - H2 (D1): the hold-out period.
  - H3 (D2): the hold-out period.
  - H0d: the second reviewer's accidental read, before the runs.

  Each direction had its one evaluation. No bug was found after a run, so there was no re-run.
- **Trial ledger:** T0 1, D1 2, D2 3, D6 1. The running total goes from 3,300 to **3,307**.

## Reproducing

Every command above runs from the repo root on `b4aac5a`, reading only pinned files: the rules snapshot, the canonical and hold-out pins, and the paper record input. They were run with the Supabase URL pointed at a closed port, by `run-round1.sh` (a scratch wrapper that ran them in order and stopped on any non-zero exit).

**Least sure of:**
- Why the hold-out mean is near zero. D1's hold-out result says the patterns add nothing over random entries under the same gates there. Whether the gates and the market's direction explain the rest was not tested.
- The pre-2015 spread. Only the "as it was" case uses it, and that case decides nothing.

**Not checked:**
- The pre-2015 bars against a second source.
- Whether OANDA's early data matches what FTMO's feed would have shown.
- The challenge path's day boundary against Prague time. As before, it walks UTC days.

## For the planner

- **Outcome.** The five deployed algorithms are **not shown out of sample** on 2007–2014. Their hold-out mean is about zero, and random entries under the same gates did as well (D1). By the operator's table:
  - no challenge on these five;
  - they keep trading on paper as a parity record, and nothing more is tuned on them;
  - the next round goes to D4 and D11.
- **What is still true.** In-sample, the patterns beat random gated entries (p = 0.003) and the stack beats "long while the bias is bullish". The hold-out does not reproduce either. The hold-out's interval is wide enough to include the in-sample mean at its edge. So the honest wording is "not shown", not "no edge".
- **What it rules out.** A 10-session cap (D6), on its own one-hour check. Phase 7 (the challenge by start year with the FTMO fee) was to follow only if T0 and D1 passed; it does not follow now.
- **What next needs the operator.** The go-ahead for round 2 on D4 and D11.
  - Both are intraday designs on M30 bars, with no swap.
  - Both plan a hold-out leg, and the pre-2015 M30 pin now exists.
  - Each gets one evaluation on the hold-out.
- **Live system.** No auto-pause so far. The paper record has 25 trades and 18 bets; the forward test's first checkpoint comes at 25 bets.
- **Structural candidates.** A3 (the auto-pause becomes an alert) is written as `review/patches/A3-pair-quality-alert.patch` against `dev` `c1d359b`. A6, A9, A10, A11/F1, D-31 and D-32 are next.
