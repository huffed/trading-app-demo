# Draft registration — D11: a long pullback inside a bullish day, on 30-minute gold bars

> **21 December: not a member of the portfolio.** Its central net SR is at most 0 (08b §8.1), so it adds nothing; the operator's condition for joining is not met. This draft is kept as a record.

**Status:** draft for the bench's format and for the operator's read, written 2026-12-15. Not registered, nothing run, no market data read. When the bench exists, it becomes a registration in the bench's own format and gets a skeptical-reviewer pass before it is committed (07 R5.1).
**Origin:** `review/06a-directions.md` D11, written on 25 November, before any pre-2015 bar was read. Refined by `review/08-research-queue.md` §2 and §4, which add the drift-hours cell.

## The rule in full

**Instrument and bars.**
- **Instrument:** FTMO's `XAU/USD`, with its specification from the January capture (07 R4.2; 07b).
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

**Time exit.** Flat at 16:30 New York, at the 16:30 bar's open bid, if neither the stop nor the target has been hit. No position is held through FTMO's 16:50 to 18:05 break, a weekend or a swap rollover.

**Settled on 17 December (07 §13, F11 and F23; the operator).** The draft's 16:45 and 18:05 were not on the 30-minute grid.
- **The exit moves to 16:30.**
- **The drift hours start with the 18:30 bar,** on 30-minute bars. No 5-minute bars are needed.
- Made before any data is read. B18's T11 works this exit.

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
| Time exit | 16:30 New York | The last 30-minute bar that opens before FTMO's 16:50 break (07a §1; 07 §13 F11) |
| Drift hours (cell A) | From the 18:30 bar to 02:30 New York, and from the LBMA PM auction (15:00 London) to 16:30 New York | The 18:30 bar is the first 30-minute bar that opens after FTMO's 18:05 reopen. 02:30 New York and the PM-auction turn are the published session pattern (Donati and Jung 2019, positive drift 18:00 to 02:30 and from the PM fix to 17:00; 08 §2–§3) |
| Costs | the bench's cost model: the spread table by time of week (07 R2.1), FTMO's 0.0014% commission a side, slippage on stops as the bench sets it | 07 R2.1, R2.4; 07a §1 |

## Cells

| Cell | Entry hours | Primary |
|---|---|---|
| **A** | Drift hours only (above) | **yes** |
| B | Any hour from the 18:30 bar to 16:30 New York | no |

**Trial ledger:** +2.

## Expected bets, σ and the line

- **Bets a month (est.):**
  - cell B, 15 to 30 (06a D11);
  - cell A, fewer, perhaps 10 to 20 (est.; no count has been made).

  The line uses the **in-sample count of independent bets a month**. The runner computes it from the signals before any return is computed, and the line is fixed then.
- **σ:** with a 1.5R target, a trade with no edge has σ ≈ 1.22R. That is (W+1)·√(p₀(1−p₀)) with p₀ = 1/(1+W), W = 1.5; time exits make it smaller. The line is in μ/σ, so it does not depend on this figure.
- **The lines, from 07a §3 as revised on 16 December,** in Sharpe-ratio units, converted with the in-sample count of bets a year:
  - **K = max(W 1.0, H 0.88) = 1.0** for gold's 8-year hold-out.
  - **The in-sample stop:** the one-sided 90% upper bound below K. That is an estimate below SR 0.62.
  - **The forward check:** the recent 90% upper bound below W = 1.0.

  | Bets a month | K and W, in μ/σ per bet | In-sample stop if the estimate is below | μ (R) at σ 1.22, for K |
  |---|---|---|---|
  | 10 | 0.091 | 0.057 | 0.11 |
  | 15 | 0.075 | 0.046 | 0.09 |
  | 25 | 0.058 | 0.036 | 0.07 |

- **The withdrawn lines** (0.185 at 15 bets for 12 months, 0.151 for 18) stay in 07a §3 as information only.

## Periods and data

| Period | Dates | Data |
|---|---|---|
| In-sample | 2015-01-01 to the pins' last bar, 2026-07-10 21:00 UTC (`review/locked-window.md`, ruling of 16 December) | The canonical M30, H1 and D pins |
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

From 07a §3 as revised on 16 December.

| Stage | Outcome | What happens next |
|---|---|---|
| In-sample | Primary cell's one-sided 90% upper bound, in SR after costs, **below K = 1.0** | **Stop.** Recorded; the hold-out is not read, so it stays unspent for D11 |
| Recency leg (if the operator keeps it; 07a §3, 17 December) | One-sided 90% upper bound, in SR after costs, below W (SR 1.0 until the operator sets W; 07a §3, 17 December) over the years after Donati and Jung's 2001–2018 sample: from 1 January 2019 to the in-sample's end, 7.5 years (08b; the sample end is to be confirmed against the thesis before registration) | **Stop.** Recorded; the hold-out is not read |
| In-sample | Otherwise (and the recency leg, if kept, does not stop it) | The hold-out leg runs, once (the operator's rule: one evaluation per direction) |
| Hold-out | **Fails** or **not shown out of sample** | **Stop.** Recorded in the hold-out and trial ledgers; no tuning, no second look |
| Hold-out | **Passes** (one-sided 95% lower bound above 0) | The forward test on the new engine's paper: at least 50 bets (07a §3, 17 December). If D11 is the final candidate, the locked windows join it, read once at the end |
| Forward | Parity mismatch with the bench's replay (07 R7.5) | An engine defect: fixed, and the forward test restarts. It does not count against D11 |
| Forward | Recent one-sided 90% upper bound below W (SR 1.0 until the operator sets W; 07a §3, 17 December), or the pooled out-of-sample lower bound at or below 0 | Stop and record; the paper record stays as parity evidence |
| Forward | Neither | The operator decides on a challenge, with 07a's tables read at the pooled out-of-sample estimate, the no-edge rows included |

**Reported with the decision:** the number of directions that have spent a hold-out evaluation, and 07a §3's chance that at least one no-edge rule among them got this far.

## What it needs from the bench

- 07 R1.1 to R1.3: the rule as code, multi-timeframe, with a time exit and a daily cap.
- R2.1: the spread table.
- R2.6: the gap-trading refusal.
- R3.1 and R3.2: the London clock, for the PM auction.
- R4.3: the protected hold-out.
- R5: registration and refusals.
- R6: statistics and the placebo.
- R7: the self-tests.
