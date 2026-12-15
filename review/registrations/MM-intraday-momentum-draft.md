# Draft registration — MM: one mechanism across several markets: intraday momentum into each market's close

**Status:** draft for the bench's format and for the operator's read, written 2026-12-15. Not registered, nothing run, no market data read. When the bench exists, it becomes a registration in the bench's own format and gets a skeptical-reviewer pass before it is committed (07 R5.1).
**Origin:** `review/08-research-queue.md` §5, idea 9. On 15 December the operator chose to prepare it beside the first gold round and register it straight after, whatever gold shows.

**Why several markets.** On one market the published effects are worth about μ/σ 0.05 to 0.15 a trade before costs, which is below 07a's lines (08 §1). Several weakly correlated markets traded on the same mechanism give more independent evidence a day. That is the one design 08 found that can reach the lines with published-size effects.

## The markets

The markets are chosen before any of their returns are seen. Each one is chosen for two things only:
- **(a)** published evidence of intraday momentum into its close;
- **(b)** being offered by FTMO (`review/inputs/ftmo-symbols-2026-12-15.json`).

One index is taken per region, so that the list is not three versions of the US market.

| FTMO code | Market | Reference close | Published evidence |
|---|---|---|---|
| `US500.cash` | S&P 500 | 16:00 New York (NYSE close) | Gao, Han, Li and Zhou (2018, *JFE* 129(2)), SPY 1993–2013; working paper read |
| `GER40.cash` | DAX | 17:30 Frankfurt (Xetra close) | Li, Sakkas and Urquhart (2022, *J. Financial Markets* 57), 16 developed markets; abstract only, so **the market list must be read from the paper before registration** |
| `UK100.cash` | FTSE 100 | 16:30 London (LSE close) | as GER40 |
| `JP225.cash` | Nikkei 225 | the Tokyo close, from the exchange's calendar (15:30 Tokyo since November 2024, from memory; **to be read**) | as GER40 |
| `XAU/USD` | Gold | 13:30 New York (COMEX settlement, **to be read from CME**) | Baltussen, Da, Lammers and Martens (2021, *JFE* 142(1)), GC row; full text read |
| `XAG/USD` | Silver | COMEX silver settlement time (**to be read from CME**) | Baltussen et al., silver row, the strongest of the metals |
| `XPT/USD` | Platinum | NYMEX platinum settlement time (**to be read from CME**) | Baltussen et al., significant |

**Left out, with reasons given before any data:**
- **`US100` and `US30`:** the same region as `US500`.
- **`USOIL` and `UKOIL`:** not significant in Baltussen et al.
- **Bonds:** not offered by FTMO (`review/07b-ftmo-symbol-data.md`).
- **Crypto:** a different mechanism in the one source (Shen, Urquhart and Wang 2022, abstract only), and 1:1 leverage on Swing.
- **Other indices:** a second market from a region already in the list.

If a market's reference close cannot be traded on FTMO's hours, it leaves the list before any data is read. This week's `tradingHours` rows in the pin, and FTMO's notices, decide it.

## The rule in full, per market

**Bars:** 30-minute mid bars on the provider's grid. For each market, the **window** is the last full 30-minute bar ending at or before its reference close.

**Signal (cell A, primary):** the market's return from its previous trading day's reference close to the start of the window. This is the "rest of the day" predictor of Baltussen et al.; for gold it is CAL's signal.

**Trade.**
- At the window's start: long if the signal is positive, short if it is negative, none if it is zero. Filled at the ask or the bid (07 R2.1).
- At the window's end: flat. No stop and no target.

**Size.** Each market's trade is sized to the same risk: notional ∝ 1 ÷ the standard deviation of that market's window returns over the previous 20 trading days. That uses only past windows. 20 is a round number, one trading month. This makes the day's result an equal-risk average, not one dominated by the most volatile market.

**FTMO's gap-trading clause** (07 R2.6) applies per market. **`US500`'s window on a Friday (15:30 to 16:00 New York) is inside the two hours before FTMO's weekend close, so it is refused.** Each market's Fridays and holiday closes are checked the same way from the session table.

**Cell B:** the signal is the return over the first 30 minutes of the market's main session (Gao et al.'s predictor). The trade window is the same.

## Parameters and where each value comes from

| Parameter | Value | Source |
|---|---|---|
| Window | the last 30 minutes before each market's reference close | Gao et al., Baltussen et al. (the last half-hour) |
| Reference closes | the exchange or settlement times in the table | The exchanges and CME, to be read and pinned in the session table's manifest (07 R3.2) |
| Signal, cell A | previous close to the window's start | Baltussen et al. |
| Signal, cell B | the main session's first 30 minutes | Gao et al. |
| Sizing lookback | 20 trading days | A round number (one month) |
| Costs | each market's spread table (07 R2.1); commission from the pin: 0 on the four indices, 0.0014% a side on the three metals (07b) | 07 R2.1, R4.2; 07b |

## Cells

| Cell | Signal | Primary |
|---|---|---|
| **A** | Rest of the day | **yes** |
| B | First 30 minutes | no |

**Trial ledger:** +2.

## The unit, the expected count, σ and the line

- **The unit is the day** (07 R6.3). A day's result is the equal-risk average of that day's trades across the markets.
- **Bets a month:** about 21 days (est.). The line uses the in-sample count of trading days with at least one trade, computed before any return.
- **The line from 07a §3, in μ/σ of the daily result:** **0.157 at 12 months** (21 × 12 = 252 days). With four checkpoints, 3.083 replaces 2.487: 0.194.
- **The kill line, 18 months:** 0.128.
- **What it would take (est.):** if each market's net μ/σ is about 0.05 and the markets' daily results correlate at ρ̄ ≈ 0.3, the effective number of markets is 7 ÷ (1 + 6 × 0.3) ≈ 2.5. The daily result's μ/σ is then about 0.05 × √2.5 ≈ 0.08, below the line. At 0.1 a market it is about 0.16, at the line. So the design needs per-market net effects near the top of the published range. This is arithmetic on assumed figures, not a forecast.
- **Reported for information:** the effective number of markets (07 R6.3).

## Periods, and how the hold-out is set for each market before any return is seen

**In-sample:** 2015-01-01 to 2026-07-09 for every market, on new M30 pins from one provider. **New pins need the operator's yes to fetch; none exist today except gold's.**

**Hold-out, per market.** It runs from that market's own start S_m to 2014-12-31. S_m is set by the same rule round 1 used for gold (06-improvements, "Start date S"), applied to each market's own manifest:
- **The rule:** S_m is 1 January of the earliest year Y such that:
  - every calendar year from Y to 2014 has a 30-minute bar count of at least 95% of the median yearly count of 2010–2014; and
  - no intraweek gap after S_m is longer than one trading day, apart from exchange holidays.
- **What the manifest holds:** counts, gaps, alignment and oddities only, **no returns**, as round 1's hold-out manifest did (`review/data/holdout-manifest-2026-12-14.json`).
- **When it is fixed:** S_m is written into the registration before any hold-out bar's price is read. The manifest's own read is entered in the hold-out ledger as round 1's H0 was.
- **A market with S_m after 2012-01-01** (fewer than three years of hold-out) is left out of the hold-out leg. It stays in the in-sample leg and the forward test. That decision comes from the manifest, before returns.
- **The weekend-bar drop and the spike-bar report** are applied as for gold.

**Locked windows:** untouched.

## Statistics

- **The circular block bootstrap by day, across all markets together** (07 R6.2): 10,000 resamples, a fixed seed, blocks of 5 trading days.
- **One-sided 95% lower bound** on the daily result's mean, after costs.
- **Three outcomes:** passes, fails, or not shown out of sample.
- **Reported, deciding nothing:**
  - each market's own result;
  - the effective number of markets;
  - a doubled-cost run;
  - cell B.

## The kill and what happens next

| Stage | Outcome | What happens next |
|---|---|---|
| In-sample | The daily result's μ/σ after costs **below the 18-month kill line (0.128)** | **Stop.** Recorded; no hold-out read for any market |
| In-sample | At or above it | The hold-out leg runs once, on the markets that have one |
| Hold-out | Fails, or not shown out of sample | **Stop.** Recorded in both ledgers. No market is dropped after its result is seen. Choosing a subset afterwards would be a new direction, with its own registration and no hold-out left |
| Hold-out | Passes | The forward test on the new engine's paper, on all the markets, at the 12-month line |
| Forward | Passes its line | The operator decides on a challenge, with 07a's tables |
| Forward | Fails, or not shown by its horizon | Stop and record |

## What it needs from the bench, and before it

- 07 R3.2: the exchange clocks and each reference close, read and pinned with their sources.
- R4.1 and R4.2: M30 pins and FTMO specifications for six more markets. **The pins need the operator's yes to fetch.**
- R2.1: a spread table per market, which needs the quote logger (R4.6) or tick data per market.
- R6.2 and R6.3: the cross-instrument bootstrap and the day unit.
- R2.6: the gap-trading refusal per market.
- **Read before registration:**
  - Li, Sakkas and Urquhart's market list;
  - Baltussen et al.'s exact signal definition;
  - CME's metal settlement times;
  - the Tokyo close.
