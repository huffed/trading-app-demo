# Draft registration — D11: a long pullback inside a bullish day, on 30-minute gold bars

**Status:** draft for the bench's format and for the operator's read, written 2026-12-15. Not registered, nothing run, no market data read. When the bench exists, it becomes a registration in the bench's own format and gets a skeptical-reviewer pass before it is committed (07 R5.1).
**Origin:** `review/06a-directions.md` D11, written on 25 November, before any pre-2015 bar was read. Refined by `review/08-research-queue.md` §2 and §4, which add the drift-hours cell.

## The rule in full

**Instrument and bars.**
- **Instrument:** FTMO's `XAU/USD` (`review/inputs/ftmo-symbols-2026-12-15.json`).
- **Bars:** 30-minute mid bars on OANDA's New York grid. The hourly average is built from closed hours only. The daily context uses the session dailies closing at 17:00 New York.

**The day's context.** A session is "bullish" when the previous completed session's close is above the 20-session simple moving average of session closes. This is the daily-bias definition 06a's D11 named on 25 November, the one the five used. It was not chosen on D2's hold-out result, which came later.

**The rising hourly average.** The 20-period simple moving average of closed 1-hour closes is above its value one closed hour earlier.

**Entry.** Long, at the close of a 30-minute bar, filled at the ask (07 R2.1), when all of the following hold:
1. the session is bullish;
2. the hourly average is rising;
3. the bar's low is at or below the hourly average and its close is above it (the pullback touches the average and closes back above it);
4. no position is open;
5. fewer than two entries have been made this session;
6. the entry is allowed by FTMO's gap-trading clause, so not in the two hours before a closure of two hours or more (07 R2.6);
7. the bar is inside the cell's entry hours (below).

**Stop.** Entry less 1.0 × ATR(14) of the 30-minute bars, triggered on the bid (07 R2.1).

**Target.** Entry plus 1.5 × the stop distance (1.5R).

**Time exit.** Flat at 16:45 New York, at the bid, if neither the stop nor the target has been hit. No position is held through FTMO's 16:50 to 18:05 break, a weekend or a swap rollover.

**A bar that holds both the stop and the target:** the stop, unless finer pinned bars settle it (07 R2.2).

## Parameters and where each value comes from

| Parameter | Value | Source |
|---|---|---|
| Daily bias length | 20 sessions | The five's existing definition, named in 06a D11 on 25 November (a round number) |
| Hourly average length | 20 hours | A round number, the same as the bias |
| ATR length | 14 | Wilder's original default (published convention) |
| Stop | 1.0 × ATR | The lower end of 06a D11's "1 to 1.5 × M30 ATR" (a round number) |
| Target | 1.5R | 06a D11 |
| Entries a session | at most 2 | 06a D11 |
| Time exit | 16:45 New York | FTMO's daily break starts at 16:50 New York (07a §1); five minutes before it |
| Drift hours (cell A) | 18:05 to 02:30 New York, and from the LBMA PM auction (15:00 London) to 16:45 New York | 18:05 is FTMO's reopen. 02:30 New York and the PM-auction turn are the published session pattern (Donati and Jung 2019, positive drift 18:00 to 02:30 and from the PM fix to 17:00; 08 §2–§3) |
| Costs | the bench's cost model: the spread table by time of week (07 R2.1), FTMO's 0.0014% commission a side, slippage on stops as the bench sets it | 07 R2.1, R2.4; 07a §1 |

## Cells

| Cell | Entry hours | Primary |
|---|---|---|
| **A** | Drift hours only (above) | **yes** |
| B | Any hour from 18:05 to 16:45 New York | no |

**Trial ledger:** +2.

## Expected bets, σ and the line

- **Bets a month (est.):**
  - cell B, 15 to 30 (06a D11);
  - cell A, fewer, perhaps 10 to 20 (est.; no count has been made).

  The line uses the **in-sample count of independent bets a month**. The runner computes it from the signals before any return is computed, and the line is fixed then.
- **σ:** with a 1.5R target, a trade with no edge has σ ≈ 1.22R. That is (W+1)·√(p₀(1−p₀)) with p₀ = 1/(1+W), W = 1.5; time exits make it smaller. The line is in μ/σ, so it does not depend on this figure.
- **The line from 07a §3, 12 months, one look:** μ/σ ≥ 2.487 / √(12 × bets a month). In R at σ 1.22:

  | Bets a month | μ/σ | μ (R) |
  |---|---|---|
  | 10 | 0.227 | 0.28 |
  | 15 | 0.185 | 0.23 |
  | 25 | 0.144 | 0.18 |

  With four checkpoints in the forward test, the four-looks column applies: 2.241 + 0.842 = 3.083 in place of 2.487.
- **The kill line, 18 months:** μ/σ ≥ 2.487 / √(18 × bets a month). That is 0.151 at 15 bets and 0.185 at 10.

## Periods and data

| Period | Dates | Data |
|---|---|---|
| In-sample | 2015-01-01 to 2026-07-09 | The canonical M30, H1 and D pins |
| Hold-out | 2007-01-01 to 2014-12-31 | The pre-2015 M30 and D pins. S, the weekend-bar drop and the spike-bar report are as fixed for round 1 (06-improvements §0). Read only through a registered evaluation (07 R4.3) |
| Forward | From the day the new engine paper-trades it | The new engine's paper record |
| Locked windows | 2026-07-10 to 2026-10-28, and the second window | Not touched; final candidate only |

## Statistics

- **Primary cell's mean R per independent bet,** after all costs.
- **Circular block bootstrap by day:** 10,000 resamples, a fixed seed, blocks of 5 trading days (one week, a round number).
- **One-sided 95% lower bound.**
- **Three outcomes:**
  - passes: the bound is above 0;
  - fails: the mean is at or below 0;
  - not shown out of sample: the mean is above 0 and the bound is not.
- **Reported, deciding nothing:**
  - cell B;
  - a doubled-cost run (07 §6);
  - D1's placebo (random entries under the same context, matched by month and slot).

## The kill and what happens next

| Stage | Outcome | What happens next |
|---|---|---|
| In-sample | Primary cell's μ/σ after costs **below the 18-month kill line** | **Stop.** Recorded; the hold-out is not read, so it stays unspent for D11 |
| In-sample | At or above the kill line | The hold-out leg runs, once (the operator's rule: one evaluation per direction) |
| Hold-out | **Fails** or **not shown out of sample** | **Stop.** Recorded in the hold-out and trial ledgers; no tuning, no second look |
| Hold-out | **Passes** | The forward test on the new engine's paper, at the 12-month line, with four checkpoints at α 0.0125 each, if the registration chooses checkpoints |
| Forward | Passes its line | The operator decides on a challenge, with 07a's tables, including the no-edge rows |
| Forward | Fails, or not shown by 12 months | Stop and record; the paper record stays as parity evidence |

## What it needs from the bench

- 07 R1.1 to R1.3: the rule as code, multi-timeframe, with a time exit and a daily cap.
- R2.1: the spread table.
- R2.6: the gap-trading refusal.
- R3.1 and R3.2: the London clock, for the PM auction.
- R4.3: the protected hold-out.
- R5: registration and refusals.
- R6: statistics and the placebo.
- R7: the self-tests.
