# Draft registration — D4: fade the failed break of the Asian range in London hours, on 30-minute gold bars

**Status:** draft for the bench's format and for the operator's read, written 2026-12-15. Not registered, nothing run, no market data read. When the bench exists, it becomes a registration in the bench's own format and gets a skeptical-reviewer pass before it is committed (07 R5.1).
**Origin:** `review/06a-directions.md` D4, written on 25 November, before any pre-2015 bar was read. Refined by `review/08-research-queue.md` §2 and §4. The primary cell is the operator's choice of 15 December: London up-break fades.

## The rule in full

**Instrument and bars.**
- **Instrument:** FTMO's `XAU/USD`.
- **Bars:** 30-minute mid bars on OANDA's New York grid. Clocks come from 07 R3.1 and R3.2.

**The Asian range.** The highest high and lowest low of the 30-minute bars from FTMO's reopen (18:05 New York) up to the London open (08:00 London). Both instants come from their own clocks, so the range's length changes in the weeks when US and UK DST differ.

**The London window.** From 08:00 London up to the LBMA PM auction at 15:00 London.

**An up-break.** A 30-minute bar in the London window closes above the Asian high. Only the first up-break of the window counts.

**Its failure.** A later bar in the London window closes back below the Asian high.

**Entry (cell A, primary).** Short at the failure bar's close, filled at the bid (07 R2.1), when all of the following hold:
1. the failure bar's close is above the range midpoint, so the target is still ahead;
2. no D4 trade has been taken this session;
3. the entry is allowed by FTMO's gap-trading clause (07 R2.6). A London-window entry ends by 11:00 New York at the latest, so on a normal Friday it falls before the two hours ahead of the 16:50 close. A holiday close comes from the session table.

**Stop.** The highest high from the break bar to the failure bar, triggered on the ask.

**Target.** The Asian range's midpoint, filled at the ask.

**Time exit.** At the PM auction (15:00 London), at the ask, if neither the stop nor the target has been hit.

**A bar that holds both the stop and the target:** the stop, unless finer pinned bars settle it (07 R2.2).

**Cell B** adds the mirror: a failed **down**-break of the Asian low gives a long at the ask. Its stop is the lowest low from the break to the failure, its target the midpoint, and its time exit the same. At most one D4 trade a session, whichever comes first.

## Parameters and where each value comes from

| Parameter | Value | Source |
|---|---|---|
| Range start | 18:05 New York | FTMO's daily reopen (07a §1) |
| Range end, window start | 08:00 London | The London open (a session time) |
| Window end and time exit | 15:00 London | The LBMA PM gold auction; the published London-morning decline ends at the PM fix (Donati and Jung 2019; 08 §2) |
| Break and failure | a 30-minute close beyond the range, then a close back inside | 06a D4's "failed break" (the bar's close, no threshold) |
| Stop | The break's own extreme | Structural, no parameter |
| Target | Range midpoint (50%) | A round number; the fade's target is the range's centre |
| Trades a session | at most 1 | A round number; one break a session |
| Costs | the bench's cost model: spread table (07 R2.1), FTMO's 0.0014% a side, slippage on stops as the bench sets it | 07 R2.1, R2.4 |

## Cells

| Cell | Breaks faded | Primary |
|---|---|---|
| **A** | Up-breaks only (short) | **yes** |
| B | Up- and down-breaks | no |

**Trial ledger:** +2.

## Expected bets, σ and the line

- **Bets a month (est.):**
  - cell A, 6 to 12 (08 §2; no source, no count made);
  - cell B, perhaps 12 to 24 (est.).

  The line uses the in-sample count of bets a month, computed before any return, as in D11.
- **σ:** the target in R varies from trade to trade. Its median W is computed from the entries alone, before outcomes. With no edge, a two-point trade has σ = √W. So at W = 1, σ = 1.
- **The line from 07a §3, 12 months, one look:**

  | Bets a month | μ/σ |
  |---|---|
  | 6 | 0.293 |
  | 12 | 0.207 |

  A cell at 6 bets a month can be proven in a year only if its μ/σ per bet is near 0.3. With four checkpoints in the forward test, the four-looks factor 3.083 replaces 2.487.
- **The kill line, 18 months:** 0.239 at 6 bets a month, 0.169 at 12.

## Periods and data

As D11: in-sample 2015-01-01 to 2026-07-09 on the canonical M30 pin; the hold-out 2007–2014 on the pre-2015 M30 pin, read only through a registered evaluation; the forward test on the new engine's paper; the locked windows untouched.

## Statistics

As D11:
- mean R per bet after costs, for the primary cell;
- the circular block bootstrap by day: 10,000 resamples, a fixed seed, blocks of 5 trading days;
- the one-sided 95% bound;
- the three outcomes.

**Reported, deciding nothing:** cell B, a doubled-cost run, and a placebo of random short entries in the London window on up-break days, matched by month.

## The kill and what happens next

| Stage | Outcome | What happens next |
|---|---|---|
| In-sample | Primary cell's μ/σ after costs **below the 18-month kill line** | **Stop.** Recorded; the hold-out is not read |
| In-sample | At or above the kill line | The hold-out leg runs, once |
| Hold-out | Fails, or not shown out of sample | **Stop.** Recorded in both ledgers |
| Hold-out | Passes | The forward test on the new engine's paper, at the 12-month line |
| Forward | Passes its line | The operator decides on a challenge, with 07a's tables |
| Forward | Fails, or not shown by its horizon | Stop and record |

## What it needs from the bench

- 07 R3.2: the London clock, for the open and the PM auction, with the weeks when US and UK DST differ.
- R2.1: bid and ask from the spread table, because a short fills at the bid and its stop triggers on the ask.
- R2.6: the gap-trading refusal.
- R4.3, R5, R6 and R7, as for D11.
