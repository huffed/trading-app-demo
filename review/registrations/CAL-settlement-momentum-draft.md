# Draft registration — CAL: gold's intraday momentum into the settlement, as a calibration

**Status:** draft for the bench's format and for the operator's read, written 2026-12-15. Not registered, nothing run, no market data read. When the bench exists, it becomes a registration in the bench's own format and gets a skeptical-reviewer pass before it is committed (07 R5.1).
**Origin:** `review/08-research-queue.md` §3 (idea 5) and §4 (rank 3).

**What it is for.** It checks the bench and its cost model against a published effect. 07 R7.2's planted-edge test shows the bench finds a synthetic effect; this shows whether it reproduces a real one before costs, and how much of it FTMO's costs leave. **It is not a trading candidate** unless its net result clears the kill line, which, at published sizes, it is not expected to (08 §3).

## The rule in full

The rule follows Baltussen, Da, Lammers and Martens (2021, *J. Financial Economics* 142(1)), the gold row of their commodity-futures tests. Their gold sample is COMEX GC, 1984–2020, pit hours 08:20 to 13:30 New York.

**Instrument and bars.** FTMO's `XAU/USD`, on 30-minute mid bars on OANDA's New York grid.

**Signal (cell A, primary).** The return from the previous trading day's 13:30 New York bar close to today's 13:00 New York bar close.

**Trade.**
- At 13:00 New York: long if the signal is positive, short if it is negative, none if it is zero. Filled at the ask or the bid (07 R2.1).
- At 13:30 New York: flat, at the bid or the ask.
- **No stop and no target:** it is a 30-minute hold.
- **Size:** a fixed notional. Its result is measured as a return per trade in basis points, so the line, being in μ/σ, needs no R.

**Cell B (Gao, Han, Li and Zhou 2018's predictor on gold's pit hours).** The signal is the return over the session's first half-hour, 08:20 to 08:50 New York. The trade is the same 13:00 to 13:30 window.

**Before registration, two things must be checked:**
- **Baltussen et al.'s exact definitions:** the previous close, and the "rest of the day" window. They must be read again from the paper (§3 of their text), and the signal brought into line with it.
- **The 13:30 New York settlement time,** which must be read from CME (07 R3.2). If the true settlement is not on a 30-minute boundary, the window is the last full 30-minute bar ending at or before it.

## Parameters and where each value comes from

| Parameter | Value | Source |
|---|---|---|
| Hold window | 13:00 to 13:30 New York | Baltussen et al.'s last half-hour of gold's pit session |
| Signal window, cell A | previous 13:30 to 13:00 New York | Baltussen et al.'s "rest of the day" predictor (to be checked as above) |
| Signal window, cell B | 08:20 to 08:50 New York | Gao et al.'s first-half-hour predictor, on gold's pit open |
| Costs | the bench's cost model: spread table (07 R2.1) and FTMO's 0.0014% a side | 07 R2.1, R2.4 |

## Cells

| Cell | Signal | Primary |
|---|---|---|
| **A** | Rest of the day (previous 13:30 to 13:00 New York) | **yes** |
| B | First half-hour (08:20 to 08:50 New York) | no |

**Trial ledger:** +2.

## Two questions, two tests

**1. Reproduced, before costs?**
- **Test:** the primary cell's mean gross return per trade, in-sample, with its one-sided 95% lower bound from the circular block bootstrap by day (10,000 resamples, a fixed seed, blocks of 5 trading days).
- **"Reproduced"** if the bound is above 0. **"Not reproduced"** otherwise.

**2. A candidate, after costs?**
- **Test:** the primary cell's net μ/σ per trade, in-sample, against the 18-month kill line.
- **Expected bets:** about 21 a month, one a trading day (est.).
- **The lines** from 07a §3 at 21 bets a month: 0.157 at 12 months, and **0.128 at 18 months (the kill)**. The line uses the in-sample count of bets a month, computed before any return.
- **Published size:** about 1 to 3 bp before costs against a 30-minute move of about 15 bp (08 §3; est.). That is a gross μ/σ of perhaps 0.07 to 0.2, and less than zero after 2 to 4 bp of costs. So the expected answer is "not a candidate".

## Periods and data

| Period | Use |
|---|---|
| In-sample, 2015-01-01 to 2026-07-09, canonical M30 pin | Both questions |
| Hold-out, 2007–2014 | **Not used** unless question 2 says "candidate". The calibration does not spend the hold-out on a question about the bench |
| Locked windows | Untouched |

## What happens next

| Question 1 | Question 2 | What happens next |
|---|---|---|
| Reproduced | Below the kill line (expected) | **The bench passes its calibration.** The net figure is reported as what FTMO's costs leave of a published gold effect. Stop |
| Reproduced | At or above the kill line | It becomes a candidate. The hold-out leg runs once, then the forward test as in D11's table |
| Not reproduced | — | **The bench is checked first,** with its own tests: clocks, the settlement time, bar alignment and the hand-worked trades (07 R3, R7.3). A bug found is fixed and the run repeated under the operator's rule of 14 December (07 R5.4). With no bug, the report says the published effect does not show in 2015–2026 on FTMO's gold CFD data, which is information, not a failure of the bench. Stop |

## What it needs from the bench

- 07 R3.2: the COMEX settlement time.
- R2.1: the spread table at 13:00 to 13:30 New York, which is in the London–New York overlap.
- R6: the bootstrap.
- No hold-out access unless it becomes a candidate.
