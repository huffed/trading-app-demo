# Draft registration — CAL: gold's intraday momentum into the settlement, as a calibration

> **21 December: dropped by the operator.** The bench is calibrated by B17 to B19 instead. This draft is kept as a record.

**Status:** draft for the bench's format and for the operator's read, written 2026-12-15. Not registered, nothing run, no market data read. When the bench exists, it becomes a registration in the bench's own format and gets a skeptical-reviewer pass before it is committed (07 R5.1).
**Origin:** `review/08-research-queue.md` §3 (idea 5) and §4 (rank 3).

**What it is for.** It checks the bench and its cost model against a published effect. 07 R7.2's planted-edge test shows the bench finds a synthetic effect; this shows whether it reproduces a real one before costs, and how much of it FTMO's costs leave. **It is not a trading candidate** unless its net result survives the in-sample stop at K (07a §3, revised 16 December), which at published sizes it is not expected to (08 §3).

## The rule in full

The rule follows Baltussen, Da, Lammers and Martens (2021, *J. Financial Economics* 142(1)), the gold row of their commodity-futures tests. Their gold sample is COMEX GC, 1984–2020, pit hours 08:20 to 13:30 New York.

**Instrument and bars.** FTMO's `XAU/USD`, on 30-minute mid bars on OANDA's New York grid.

**Signal (cell A, primary).** The return from the previous trading day's 13:30 New York bar close to today's 13:00 New York bar close.

**Trade.**
- At 13:00 New York: long if the signal is positive, short if it is negative, none if it is zero. Filled at the ask or the bid (07 R2.1).
- At 13:30 New York: flat, at the bid or the ask.
- **No stop and no target:** it is a 30-minute hold.
- **Size:** a fixed notional. Its result is measured as a return per trade in basis points, so the line, being in μ/σ, needs no R.

**Cell B (the first-half-hour predictor of Gao, Han, Li and Zhou 2018, and of Li, Sakkas and Urquhart 2022).** The signal is the return from the previous trading day's 13:30 New York bar close to the session's first half-hour, which **includes the overnight**, as Li et al. define it (their Eq. 1, read 16 December). Gao et al.'s own definition was not re-read.
- On gold's pit hours the first half-hour ends at 08:50 New York. That is not a bar close on the 30-minute grid, so the signal ends at the last bar close before it, **08:30**. That is 20 minutes short of the published window, and it is stated here before any data.
- The trade is the same 13:00 to 13:30 window.

**Early-close days are left out,** as Baltussen et al. do (their filter iii). They come from the session table (07 R2.5), before any data.

**The two checks, read on 16 December:**
- **Baltussen et al.'s definitions** (the journal version, *JFE* 142(1), 377–403, §2 and Eq. 2):
  - **The predictor** r_ROD runs from the previous day's close to 30 minutes before today's close, **overnight included**.
  - **The "close"** is the authors' chosen closing time for each contract, not the exchange's settlement price. For gold it is 13:30 New York, on prices from one-minute bars of trades.
  - **Gold's hours** are 08:20 to 13:30 New York; sample 1984-01-05 to 2020-05-01 (Table A3).
  - **So cell A's signal,** the previous 13:30 bar close to today's 13:00 bar close, matches theirs on the 30-minute grid.
- **CME's gold settlement:** the volume-weighted average of trades from 13:29:00 to 13:30:00 New York. This is from the CME Group Client Systems Wiki, gold page, version 10, modified 2026-04-15; cmegroup.com refused automated reads.
  - So **13:30 New York is the reference close,** and 13:00 to 13:30 is the last full 30-minute bar ending at or before it.
  - The clock goes into the session table's manifest (07 R3.2).

## Parameters and where each value comes from

| Parameter | Value | Source |
|---|---|---|
| Hold window | 13:00 to 13:30 New York | Baltussen et al.'s last half-hour of gold's pit session |
| Signal window, cell A | previous 13:30 to 13:00 New York | Baltussen et al.'s "rest of the day" predictor (Eq. 2; read 16 December) |
| Signal window, cell B | previous 13:30 to 08:30 New York (overnight included; 08:50 is off the grid) | The first-half-hour predictor (Li et al., Eq. 1; Gao et al.) on gold's pit open |
| Costs | the bench's cost model: spread table (07 R2.1) and FTMO's 0.0014% a side | 07 R2.1, R2.4 |

## Cells

| Cell | Signal | Primary |
|---|---|---|
| **A** | Rest of the day (previous 13:30 to 13:00 New York) | **yes** |
| B | First half-hour (previous 13:30 to 08:30 New York) | no |

**Trial ledger:** +2.

## Two questions, two tests

**1. Reproduced, before costs?**
- **Test:** the primary cell's mean gross return per trade, in-sample, with its one-sided 95% lower bound from the circular block bootstrap by day (10,000 resamples, a fixed seed, blocks of 5 trading days).
- **"Reproduced"** if the bound is above 0. **"Not reproduced"** otherwise.

**2. A candidate, after costs?**
- **Test:** the primary cell's net result per trade, in-sample, against K (07a §3 as revised on 16 December).
  - It is a candidate unless its one-sided 90% upper bound of the SR after costs is below K = 1.0.
  - At about 252 trades a year that bound is μ/σ 0.063 a trade, and an estimate below 0.039 stops it.
  - The line uses the in-sample count of trades a year, computed before any return.
- **Expected bets:** about 21 a month, one a trading day (est.).
- **Published size** (Baltussen et al., Table B3, Panel B, gold):
  - coefficient 1.09 (×100), Newey–West t 2.95;
  - adjusted R² 0.25%; out-of-sample R² 0.08%;
  - no costs netted (their §3.5).
- **What that is worth as a trade.** A sign trade on a predictor with that R² has a gross μ/σ of about √(2/π) × √R² ≈ **0.04 a trade**. That is an approximation (normal returns, a linear relation), not their figure.
  - It is SR 0.63 gross at 252 trades a year.
  - Costs of 1 to 3 bp against a 30-minute σ of about 15 bp take 0.07 to 0.2 of σ. That is more than the whole gross effect.
  - So the expected answer is "not a candidate", more firmly than the first draft said (it had put the gross μ/σ at 0.07 to 0.2).

## Periods and data

| Period | Use |
|---|---|
| In-sample, 2015-01-01 to the pin's last bar (2026-07-10 21:00 UTC, ruling of 16 December), canonical M30 pin | Both questions |
| Hold-out, 2007–2014 | **Not used** unless question 2 says "candidate". The calibration does not spend the hold-out on a question about the bench |
| Locked windows | Untouched |

## What happens next

| Question 1 | Question 2 | What happens next |
|---|---|---|
| Reproduced | Stopped by K (expected) | **The bench passes its calibration.** The net figure is reported as what FTMO's costs leave of a published gold effect. Stop |
| Reproduced | Not stopped by K | It becomes a candidate. The hold-out leg runs once, then the forward test, as in D11's table (07a §3 as revised on 16 December). If the operator keeps the recency leg (07a §3, 17 December), it runs first, over 1 May 2020 to the in-sample's end: the years after Baltussen et al.'s sample. It stops if its one-sided 90% upper bound is below W |
| Not reproduced | — | **The bench is checked first,** with its own tests: clocks, the settlement time, bar alignment and the hand-worked trades (07 R3, R7.3). A bug found is fixed and the run repeated under the operator's rule of 14 December (07 R5.4). With no bug, the report says the published effect does not show in 2015–2026 on FTMO's gold CFD data, which is information, not a failure of the bench. Stop |

## What it needs from the bench

- 07 R3.2: the COMEX settlement time.
- R2.1: the spread table at 13:00 to 13:30 New York, which is in the London–New York overlap.
- R6: the bootstrap.
- No hold-out access unless it becomes a candidate.
