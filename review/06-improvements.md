# 06 — Round 1: pre-registration (T0, D1, D2, D6's check, the forward test)

**Date:** 2026-12-14 · **Status:** written and committed before any run of T0, D1, D2, D6's check or the forward test. Each test runs once, after the skeptical-reviewer pass (§12) and the fixes it asks for. Results go in a separate report; this file is not edited after the runs, except to add the reviewer's appendix and to say where the results are.

**What this round is.** The operator's message of 14 December chose:
- T0, the deployed set frozen on a pre-2015 hold-out, ahead of everything;
- D1, placebo entries, with two nulls;
- D2, as a benchmark of the stack against three fixed comparators;
- D6, only its one-hour check.

The budget is T0 (1), D1 (2 nulls) and D2 (3 comparators); anything more on either dataset needs the operator's yes. The operator also fixed what the results will mean (§9).

**Terms.**
- **R:** profit or loss in units of the amount risked.
- **Swap A:** FTMO's long financing charge as the operator read it on 18 November (0.0156% of price a night, Wednesday tripled); see 02a §2. C_low and C_high are the same charge following the fed funds rate.
- **Sibling:** two of the five algorithms entering on the same 4h bar. An **independent bet** counts such entries once.
- **Hold-out:** the gold history before 2015, which no rule was ever fitted to.
- **Locked windows:** 10 July to 28 October 2026, and the sessions of 29 October to 11 December 2026. Neither is read before the final candidate.

## 1. Data

| Period | Source | Used by |
|---|---|---|
| In-sample, 2015-01-01 to 2026-07-09 | the canonical pins (H4, D), as in Phases 2 and 3 | D1, D2, D6's check, the forward test's reference |
| Hold-out, S to 2014-12-31 | the pull of 14 December (`review/data/*-pinned-holdout-pre2015.json`), continued on the canonical bars to 2015-03-31 so that trades entered before 2015 can close | T0, D1, D2 |
| Locked windows | `review/data/*-pinned-2026-10-28.json` (the first), `review/data/*-pinned-locked2-2026-12-11.json` (the second) | nothing in this round |
| Rules | `review/inputs/deployed-rules-2026-11-21.json`, the five rows; the live rows differ only in `time_filter.enabled` (status of 14 December §4) | every test |

**The hold-out's dates, fixed from the manifest alone** (the rule was written in `review/log.md` before the pull ran; `review/data/holdout-manifest-2026-12-14.json`).

**What the pull returned:**
- OANDA has XAU/USD from **19 March 2006**: D and H4 from 2006-03-19T22:00Z, H1 and M30 from 20:00Z.
- The hold-out pins end with the last bar before the canonical pins' first bar (2015-01-01T22:00Z).
- January 2015, fetched as an overlap check, is identical to the canonical pins bar for bar: D 21 of 21, H4 125 of 125, H1 494 of 494, M30 973 of 973. So the price type and alignment are the same.
- The second locked window holds 32 D, 192 H4, 732 H1 and 1,463 M30 bars, from 2026-10-28T21:00Z to 2026-12-11T18:00Z (H4). Its pre-window bars match the 2026-10-28 review pins (H4 10 of 10, H1 40 of 40).
- The monthly fed funds series runs 1954-07 to 2026-11.

**S = 2007-01-01**, by the rule:
- **Bar counts.** H4 bars by year are 1,578 (2007), 1,596, 1,618, 1,626, 2,018, 1,617, 1,561 and 1,544 (2014). Every year from 2007 is at least 95% of the 2010–2014 median (1,617). 2006 starts in March and has 1,252.
- **Gaps.** Every H4 gap after S longer than 6 bars is one of these:
  - a year-end holiday (24 December to 4 January);
  - Easter (2013-03-28, 2014-04-17);
  - two weekend closures that the manifest's classifier counts as intraweek: 2009-01-02 and 2009-02-20, each from Friday 13:00 New York into a Saturday-evening bar. Those are the weekend bars below. They are holes in no trading week, so they do not move S.
- **Warm-up.** The D pin holds 229 sessions before S, at least the 150 the regime filter needs.
- **Not too short.** 96 months × 2.17 bets a month (2021, the in-sample year with the fewest, 26 bets) gives about 208 expected independent bets, at least 150.

**Weekend bars, a rule added after the manifest and before any run.**
- **What the manifest showed.** The hold-out has bars that open from Friday 17:00 to Sunday 17:00 New York, which the canonical pins never have (01 A17).
  - H4: 720 such bars from 2007 (2011 alone has 460, which is why its count is 2,018). Across all years 617 of the 749 are flat; the rest are mostly Sunday 13:00 New York bars holding a few ticks of pre-open quotes (2 to 7 ticks a bar).
  - D: 318 such bars from 2007. Daily bars stamped Friday or Saturday 17:00 New York are "weekend sessions".
- **What was looked at to decide.** Timestamps, flatness and tick counts. No return.
- **The rule.** The hold-out run drops every bar that opens from Friday 17:00 to Sunday 17:00 New York, at every granularity, when it loads the data (`isWeekendBar` in `review/scripts/lib/holdout.ts`). The pinned files are unchanged. Without the drop, the weekend sessions would enter the 20-session bias, the regime and ADX filters, and the stagnant exit's bar counts, unlike anything in-sample. The start-date rule gives 2007 with or without the drop: the 2010–2014 median after the drop is 1,551, and every year from 2007 is above 95% of it.

**The spread assumption for the early years.** The rule asked for the hold-out's pooled median and 90th percentile of the bid–ask spread at H4 bar close. The pull kept only per-year quantiles; the per-bar bid and ask were not stored, so the pooled figures cannot be computed. The stand-in is the median across 2007–2014 of the yearly figures.
- **Yearly medians, bp:** 6.80, 7.66, 5.20, 2.70, 3.22, 2.42, 2.47 and 2.26 (2007 to 2014). The stand-in median is 2.96 bp, so the headline spread is **1.48 bp a side**, against the harness's 0.4. This is the stated spread assumption for the early years.
- **Yearly 90th percentiles:** 10.66, 25.68, 21.01, 7.36, 17.62, 7.30, 6.10 and 4.19. The stand-in is 9.01 bp, so the harsher case is **4.51 bp a side plus 0.0014% commission a side**.
- These include the weekend placeholder bars' close spreads (their share is largest in 2011). They come from OANDA's practice feed, not FTMO's.

## 2. Costs each test carries

Everything runs through the repo's engine (`runPortfolioBacktest`, sibling-aware as in Phase 2) or its one-trade replica (`review/scripts/lib/replica.ts`, gate G1). The engine's own costs are slippage of 0.5 bp a side, inside the fill prices, and a spread charged on P&L. The swap is charged per trade by `review/scripts/lib/swap.ts`: nights from the fill to the exit bar, booked in P&L and added to the trade's adverse excursion. The engine's own halts (daily-loss halt, portfolio halt, risk pool, the consecutive-loss halt) do not see the swap.

| Test | Spread a side | Slippage a side | Commission | Swap |
|---|---|---|---|---|
| T0, headline | 1.478 bp (§1) | 0.5 bp | none | A; C_low and C_high beside it; swap-free for reference |
| T0, harsher case | 4.506 bp (§1) | 0.5 bp | 0.0014% a side | A |
| D1, in-sample | 0.4 bp (the harness's) | 0.5 bp | none | A, deployed and placebo alike |
| D1, hold-out | T0's headline | 0.5 bp | none | A |
| D2, stack | as D1 in each period | 0.5 bp | none | A |
| D2, comparators | 0.9 bp each time a comparator goes long or flat (slippage plus spread) | included | none | A on every rollover held through |
| D6's check | 0.4 bp | 0.5 bp, also on the capped exit | none | A, to the exit or to the cap |
| Forward test | the paper engine's own fills, as booked | as booked | none | A added (the paper engine charges none); swap-free beside it |

## 3. Gates before any test (mechanics, in-sample only)

These test tooling, not hypotheses, so they ran before this file was committed (`pnpm exec tsx review/scripts/r1-gates.ts`, results in `review/results/r1-gates.json`). A test whose gate fails does not run.

| Gate | What it checks | Pass mark | Result, 14 December |
|---|---|---|---|
| G1 | The replica re-simulates each of the 862 in-sample trades from its entry bar: same exit day, same exit price (to 1e-6) and same exit reason | at least 99% identical | **862 of 862 identical** |
| G2a | Every entry bar of the deployed union is eligible under `eligibleBars` (all gates except the pattern) | 100% | **0 of 862 not eligible** |
| G2b | With the pattern replaced by an always-true condition and the engine's path halts switched off, every engine entry is eligible, and every eligible bar on which the engine was flat is entered | 100% both ways | **100% both ways, all five members** |
| G3 | The harness swap reproduces 02a's first-order headline | within 0.005R of 0.2549 | **0.2570.** The harness charges swap on each trade's actual lot-rounded notional; 02a used the nominal risk. Median ratio of the two notionals 0.985 |

One run of G2b first used `daily_loss_halt_pct: 0` to switch the daily-loss halt off. That value halts on any loss (`src/lib/market-data/prop-firm-backtest.ts:291-299`), so the converse check failed. The setting was corrected to `daily_loss_limit: 0`, which disables it, and re-run; the table shows the corrected run.

## 4. T0 — the deployed set, frozen, on the hold-out

- **What runs.** The five rules from the snapshot, unchanged, sibling-aware at $100K and 0.42% risk, as in Phase 2. It runs on the hold-out from S, with the headline costs. Trades count if entered from S to 2014-12-31. `pnpm exec tsx review/scripts/r1-t0.ts`.
- **The statistic and the decision.**
  - The statistic is the mean R with swap A, R = P&L ÷ (equity at entry × 0.42%).
  - Its one-sided 95% lower bound is the lower end of the two-sided 90% interval from the repo's circular block bootstrap. That is 10,000 resamples, seed 42, the library's default block of ⌈√n⌉ trades, on trades in exit order, as in Phase 2.
  - **T0 passes when that bound is above zero.**
  - C_low, C_high, swap-free and the harsher case are reported beside it and decide nothing.
- **Also reported:**
  - the number of independent bets (distinct entry bars);
  - the power to see 0.255R. That is Φ(0.255 × √n_bets ÷ σ − 1.645), with σ = 1.718, the in-sample spread of per-bet R with swap A (G3 inputs);
  - mean R with the two-sided 95% interval, win rate, profit factor, and max drawdown on the fixed $100K path;
  - the by-year table;
  - the $50K / 0.30% challenge from 1 January of each hold-out year:
    - Phase 1 to +10%, then Phase 2 to +5%, each against the 10% static floor and the 5% daily limit;
    - it walks UTC days with realised P&L on the exit day and open trades' adverse excursion floating, as `runUntilTarget` does;
    - status at 12 and at 24 months: funded, failed (phase and kind), or still running;
    - "running (data ends)" when the horizon passes 2014-12-31.
- **If T0's actual count of independent bets is below 150:** T0 is reported, but the decision table (§9) is not applied until the operator says so. The count estimated before the run is in §1.

## 5. D1 — placebo entries

- **The question.** Is each pattern's entry worth anything over a random entry taken under the same gates, with the same stop, target and exits? `pnpm exec tsx review/scripts/r1-d1.ts`.
- **Eligible bars.** For each member, these are the bars where every entry gate except the pattern passes, as the engine evaluates them. The gates are:
  - the ATR liquidity gate;
  - the spread proxy;
  - the regime filter (ARB members) or the ADX filter (Engulfing r080);
  - `daily_bias`, with the engine's own alignment.

  Gates G2a and G2b show this equals the engine's own entry gating exactly.
- **Scoring.** Every trade, deployed or placebo, is simulated by the replica (G1). It is scored in R per unit notional (no lot rounding), with the period's costs and swap A.
- **Deployed figure.** The mean of that R over the deployed union's entries in the period: in-sample, the 862 trades of Phase 2; on the hold-out, T0's trades.
- **Null N1, month-matched.** Each draw gives each member, in every calendar month, as many random eligible bars as it has deployed entries that month.
- **Null N2, month- and slot-matched, the primary.** Each deployed entry is replaced by a random eligible bar of the same member, in the same month, opening at the same hour of the New York day (one of six 4h slots). When that pool is used up, the draw falls back to the month pool; fallbacks are counted and reported.
- **Draws.** Sampling is without replacement within a draw; 2,000 draws per null and period. The seeds are 20261214 (in-sample) and 20261215 (hold-out).
- **Statistic.** The one-sided p-value (1 + number of draws whose mean ≥ the deployed mean) ÷ 2,001.
- **D1 passes in a period when p < 0.05 on N2. "D1 fails on its primary null" means p ≥ 0.05 on N2 in-sample or on the hold-out.** N1 is reported and decides nothing.
- **Why N2 is primary.** An entry that fires at a particular hour (ARB is an Asian-range break) would otherwise be compared with random entries at other hours. N2 removes the time of day from the comparison, so what is left is the pattern.

## 6. D2 — the stack against three fixed comparators

- **What runs.** `pnpm exec tsx review/scripts/r1-d2.ts`. Daily returns, one per New York session, in each period:
  - **in-sample:** from the first session where MA100's slope is defined (the 102nd of the canonical D pin) to the pin's end;
  - **hold-out:** sessions starting from S and closing by 2015-01-01.
- **The stack.** The deployed union with swap A, marked to market at each session close and de-compounded by each trade's equity at entry, over a fixed $100K. Spread goes on the exit session, and each rollover's swap on the session it ends. A check: each trade's marks must sum to its P&L less its swap (the largest gap is reported).
- **Comparators, fixed now:**
  - **BH:** long every session.
  - **BIAS:** long in session k when the engine's own `detectDailyBias` (20 sessions) on the sessions up to k−1 is bullish, flat otherwise.
  - **MA100:** long in session k when the 100-session simple average of closes up to k−1 is above the one up to k−2.

  Each comparator pays 0.9 bp a switch and swap A while held. No parameter is varied.
- **Reported for each comparator and period:**
  - its annualised Sharpe and the stack's;
  - the scale k = sd(stack) ÷ sd(comparator), which matches volatility over the period;
  - the stack's annualised excess (stack − k × comparator), with a two-sided 95% interval and a one-sided 95% lower bound (circular block bootstrap, 10,000, seed 7, default block);
  - the correlation.
- **"The stack beats the comparator" when that lower bound is above zero.** D2 decides nothing alone (§9).

## 7. D6 — the one-hour check

- **What runs.** On the in-sample trade list (Phase 2's union, swap A), with no new configuration. `pnpm exec tsx review/scripts/r1-d6.ts`.
  - A trade is "held longer" when it exits more than 10 New York sessions after its fill session.
  - The cap closes it at the close of the 10th session, with exit slippage and spread, paying swap only for rollovers before that close.
- **Reported:**
  - total R with swap, with and without the cap;
  - for the trades held longer: how many, their total R, their R at the cap, the R earned after it, and the swap paid after it, by final exit reason.
- **Decision.** If total R with the cap is below total R without it, the cap loses more than it saves: D6 is dropped and recorded. Otherwise its cells (06a D6, field 8) are pre-registered in a later file, and the operator is asked before they run.
- **A caveat.** A cap at a session close falls at 17:00 New York, inside FTMO's break. On FTMO the exit would wait for the reopen (02a §3); this check uses the backtest's own convention.

## 8. The forward test

**Live against backtest, with every closed paper trade.** `pnpm exec tsx review/scripts/r1-forward.ts`, on `review/inputs/paper-record-2026-12-14.json` (25 trades).
- **Scoring.** R per paper trade = P&L ÷ (|entry − initial stop| × quantity). Swap A is added, because the paper engine charges none; the swap-free figure is shown beside it.
- **Bets.** Paper trades opened within 30 minutes of each other are one bet (siblings on one signal bar), scored as the mean of their R.
- **Reference.** The in-sample per-bet R with swap A, siblings averaged (557 bets; mean 0.256, sd 1.718).
- **Checkpoints at 25, 50, 100 and 200 bets. At each:**
  - **Inconsistent with the backtest:**
    - the condition is that the probability of a mean this low under the reference is below 0.0125. That probability comes from a circular block bootstrap of the reference bets, blocks of 5, 10,000 resamples. The 0.0125 is 0.05 shared over four looks.
    - Then the parity list is worked first: the bar-close fills (A11 and F1, status of 14 December §4), the bias alignment (A6) and late entries (A10).
    - If parity explains the gap, it is fixed and the count restarts. If it does not, the verdict changes to "the backtest does not describe live trading", and no challenge is bought on this configuration.
  - **Edge supported:** the one-sided 95% lower bound of the paper bets' mean, with swap A (circular block bootstrap, blocks of 5), is above zero. The verdict then records forward support for a positive edge. At the backtest's own mean, 80% power needs about 278 bets, which is years at the live pace.
  - **Otherwise the verdict does not change.** The record is parity evidence only, as the operator said: no reset.
- **Today's state is reported, not judged.** About 18 bets, below the first checkpoint.

**"Filter off", the one pre-registered forward hypothesis** (the operator's answer of 21 November).
- **The hypothesis.** The five rules without `daily_bias` beat the deployed five on data neither has seen.
- **How it would be evaluated.** Once only, on bars from the session of 14 December 2026 onward, 12 calendar months of them (to 2027-12-10). Those bars are fetched and pinned then, with the operator's yes.
- **Setup.** Both versions run sibling-aware at $100K / 0.42% with swap A, and at $50K / 0.30% for the tail.
- **Accepted only if all three hold:**
  1. total R with swap, filter off, is above filter on;
  2. mean R per trade, filter off, is at least filter on's less 0.05;
  3. the worst 60-day floating loss at $50K / 0.30%, filter off, is no more than 1.5 percentage points worse than filter on.
- **Ledger.** No interim look. +1 to the trial ledger.

## 9. What the results will mean (the operator's table, verbatim, then the definitions used)

> - T0 fails: no challenge is bought on these five. They keep trading on paper as a parity record, nothing more is tuned on them, and the next round goes to the directions with a one-year evidence path (D4, D11).
> - T0 passes and D1 fails on its primary null in either period: the patterns come out. Propose the simplest rule that D1 and D2 show carries the result, and ask me before testing it.
> - T0 and D1 both pass: the five stay the candidate, and D6, D7 and Phase 7 follow.
> - D2 decides nothing alone. If the stack does not beat "long while the bias is bullish" at matched volatility, the verdict says so in those words.

- **"T0 fails":** the one-sided 95% lower bound of mean R (headline costs, swap A) is at or below zero (§4).
- **"D1 fails on its primary null in either period":** p ≥ 0.05 on N2 in-sample, or on the hold-out (§5).
- **"Beat":** the stack's annualised excess over the volatility-matched comparator has its one-sided 95% lower bound above zero, in that period (§6). The verdict states the result for each period.
- **Cases checked while writing this table:**
  - **T0 fails, whatever D1 says:** the first line applies, and D1 is reported as information.
  - **D1 passes in one period and fails in the other:** "either period" makes that a failure.
  - **D2 beats in one period and not the other:** reported per period. The verdict's sentence applies to each period in which the stack does not beat BIAS.
  - **T0 passes at the headline costs but fails at the harsher ones, or with C:** the headline decides. The verdict reports the harsher result beside it.
  - **Fewer than 150 independent bets on the hold-out:** the table waits for the operator (§4).
  - **A gate fails, so a test cannot run:** stop and report.

  None of these needed a new rule from the operator, so nothing here stopped the run. If the reviewer (§12) finds a case not covered, the runs wait.

## 10. The hold-out ledger

Each read of pre-2015 data, what was looked at, and what it was for. A direction gets one evaluation on it. No rule or parameter is chosen on it.

| # | Date | What read it | What was looked at | Used for |
|---|---|---|---|---|
| H0 | 2026-12-14 | `fetch-holdout-pins.ts` (the manifest) | per year: bar counts, gaps, open-hour alignment, zero-volume, flat and malformed bars, the count of moves above a threshold (possible bad ticks; their list was not read), and the bid–ask spread at bar close. No return, mean or performance figure | S and the spread assumption, by the rules fixed beforehand in `review/log.md` |
| H0b | 2026-12-14 | two `node -e` reads of the H4 and D pins | per year, the count of bars opening from Friday 17:00 to Sunday 17:00 New York, flat or not, and for eight non-flat ones their New York time, tick count and range as a percentage of price. No return | the weekend-bar rule (§1) |
| H1 | (to run) | T0 | the deployed set's trades and challenge paths | T0's decision |
| H2 | (to run) | D1 | eligible bars, the replica's outcomes, deployed versus placebo means | D1's hold-out decision |
| H3 | (to run) | D2 | session closes, the stack and three comparators | D2's hold-out comparison |

## 11. Trial ledger for this round

| Test | Configurations added | Note |
|---|---|---|
| T0 | 1 | the deployed set as it is; cost cases are not configurations |
| D1 | 2 | the two nulls |
| D2 | 3 | the three comparators, fixed now |
| D6's check | 1 | a single 10-session cap on the existing list |
| The forward test | 0 | the paper record as it is |
| "Filter off" | 1 when evaluated | December 2027 at the earliest |

The running total before this round is 3,300 plausible configurations (00-project-map §3.3). Gate runs are not trials.

## 12. The skeptical-reviewer pass

One `skeptical-reviewer` pass, in a fresh context, over this file and the scripts it names, before any run. Its findings are quoted verbatim in Appendix A, with what was changed for each. If it finds a case the table (§9) does not cover, or a rule that cannot be computed as written, the runs wait for the operator.

## 13. Instructions interpreted

- **"Random bars inside the bullish bias."** Read as: every entry gate except the pattern, which includes the bias. The ATR, spread, regime and ADX gates are also part of each rule set, so keeping them isolates the pattern. With the bias alone, the comparison would also measure those filters.
- **"Matched on the hour-of-day slot."** The 4h bar's opening hour in New York time, one of six slots.
- **"Matched on the per-month count."** Per member, per calendar month.
- **"Scaled to the stack's volatility."** One constant per comparator and period, chosen after the fact. That scaling leaves each comparator's Sharpe unchanged and makes the excess comparable.
- **"The one-sided 95% lower bound."** The lower end of the two-sided 90% circular block bootstrap interval, the Phase 2 method.
- **"Independent trades."** Distinct entry bars.
- **"A 10-trading-day cap."** 10 New York sessions after the fill session.
- **"The forward test uses all 25 closed trades."** This includes the December trades booked at bar closes (status of 14 December §4); the defect is on the parity list.
- **"Pin 29 October 2026 to last Friday."** Read as the sessions of 29 October, from 17:00 New York on 28 October, through Friday 11 December's close.
- **"The same pull."** The pull asked for bid and ask beside mid. Only mid is pinned; bid and ask set the spread assumption T0 has to state.

## For the planner

- **What would change these plans.** A gate failing, or the reviewer finding an uncovered case.
- **Least sure of.**
  - Whether OANDA's early-year bid and ask at bar close are a fair spread for an FTMO account then. They are the only spread data there is.
  - Whether 10 sessions is a fair cap to judge D6 by. It is the 06a cell, unchanged.
- **Not checked.** The stack's daily marks against a broker statement: there is none.
