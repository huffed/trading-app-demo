# Draft registration — MM: one mechanism across several markets: intraday momentum into each market's close

> **21 December: MM is a member of the portfolio registration P1 (review/registrations/P1-portfolio-draft.md), cell A only, indices only** (US500, GER40, UK100, JP225 before the cost screen; the metals are out). Its rule and cost screen stand as written here. Its legs, spans and lines are superseded by P1 and by review/07c-proof-legs.md: proof May 2020 to July 2026, W 0.8. Baltussen et al.'s equity rows are now read (08b §8.2).

**Status:** draft for the bench's format and for the operator's read, written 2026-12-15. Not registered, nothing run, no market data read. When the bench exists, it becomes a registration in the bench's own format and gets a skeptical-reviewer pass before it is committed (07 R5.1).
**Origin:** `review/08-research-queue.md` §5, idea 9. On 15 December the operator chose to prepare it beside the first gold round and register it straight after, whatever gold shows.

**Why several markets.**
- **On one market,** the published effects are worth about μ/σ 0.04 to 0.15 a trade before costs (the cost screen's table). After costs that leaves a single market's net near or below the revised line, K = 0.063 a day (07a §3, revised 16 December).
- **Several weakly correlated markets** traded on the same mechanism give more evidence a day, and they share the costs' drag across a larger mean.
- 08 found this to be the one design that can reach the lines with effects of published size. That was true under the withdrawn lines, and it holds, with more room, under the revised ones.

## The markets

The markets are chosen before any of their returns are seen. Each one is chosen for two things only:
- **(a)** published evidence of intraday momentum into its close;
- **(b)** being offered by FTMO (07b's list, from the pin whose raw file is deleted; confirmed by the January capture).

One index is taken per region, so that the list is not three versions of the US market.

| FTMO code | Market | Reference close | Published evidence |
|---|---|---|---|
| `US500.cash` | S&P 500 | 16:00 New York (NYSE close) | Gao, Han, Li and Zhou (2018, *JFE* 129(2)), SPY 1993–2013; Li, Sakkas and Urquhart (2022, *J. Financial Markets* 57), `.SPX` 2005–2017 |
| `GER40.cash` | DAX | 17:30 Frankfurt (Xetra close) | Li et al., `.GDAXI` |
| `UK100.cash` | FTSE 100 | 16:30 London (LSE close) | Li et al., `.FTSE` |
| `JP225.cash` | Nikkei 225 | the Tokyo close: **15:00 Tokyo until 1 November 2024, 15:30 from 5 November 2024** (JPX, arrowhead 4.0; closing auction at 15:30 after orders only from 15:25) | Li et al., `.N225` (their sample used the 15:00 close) |
| `XAU/USD` | Gold | 13:30 New York: CME's settlement is the volume-weighted average of 13:29:00–13:30:00 | Baltussen, Da, Lammers and Martens (2021, *JFE* 142(1)), GC, 08:20–13:30, 1984–2020 |
| `XAG/USD` | Silver | **13:25 New York:** CME's settlement window is 13:24:00–13:25:00 | Baltussen et al., silver, 08:25–13:25, 1983–2020 |
| `XPT/USD` | Platinum | **13:05 New York:** CME's settlement is a 2-minute average, 13:03:00–13:05:00 | Baltussen et al., PL, 08:20–13:05, 2007–2020 |

**Sources, read 16 December.**
- **CME's settlement procedures:** the CME Group Client Systems Wiki pages for gold (version 10, modified 2026-04-15), silver (version 7, 2026-02-10) and platinum (version 3, 2025-10-13). cmegroup.com refused automated reads.
  - Each metal's close in Baltussen et al. equals the end of its settlement window today. The paper says so only for bond futures; for the metals it is my reading of their Table A3.
- **JPX:** its news releases of 20 September 2023 and 5 November 2024, and its trading-hours pages.
- **Li et al.:** the authors' accepted manuscript (University of Reading repository), so its table numbers may differ from the journal's.
  - All 16 of their markets, the DAX, FTSE 100, Nikkei 225 and S&P 500 among them, are cash indices, 2005–2017, in US dollars.
  - **Their predictor is cell B's,** not cell A's: the first half-hour from the previous close, overnight included.
  - **In-sample** it is significant at 1% in all four.
  - **Out of sample** their R² is negative in all four. The Clark–West test is significant only for the Nikkei (1%) and the S&P 500 (5%).
- **Not read: Baltussen et al.'s equity-index rows,** which are cell A's evidence for the four indices. That is a read still needed before registration.

**Left out, with reasons given before any data:**
- **`US100` and `US30`:** the same region as `US500`.
- **`USOIL` and `UKOIL`:** not significant in Baltussen et al.
- **Bonds:** not offered by FTMO (`review/07b-ftmo-symbol-data.md`).
- **Crypto:** a different mechanism in the one source (Shen, Urquhart and Wang 2022, abstract only), and 1:1 leverage on Swing.
- **Other indices:** a second market from a region already in the list.

If a market's reference close cannot be traded on FTMO's hours, it leaves the list before any data is read. This week's `tradingHours` rows in the pin, and FTMO's notices, decide it.

## The rule in full, per market

**Bars:** mid bars on the provider's grid.
- **30-minute bars** for gold and the four indices, whose reference closes fall on the 30-minute grid.
- **5-minute bars for silver and platinum,** whose closes (13:25 and 13:05 New York) do not.
- For each market, the **window** is the 30 minutes ending at its reference close: for example 13:00–13:30 for gold, 12:55–13:25 for silver, 12:35–13:05 for platinum, and 06:00–06:30 UTC for the Nikkei since November 2024 (05:30–06:00 before).

**Signal (cell A, primary):** the market's return from its previous trading day's reference close to the start of the window. This is the "rest of the day" predictor of Baltussen et al.; for gold it is CAL's signal.

**Trade.**
- At the window's start: long if the signal is positive, short if it is negative, none if it is zero. Filled at the ask or the bid (07 R2.1).
- At the window's end: flat. No stop and no target.

**Size.** Each market's trade is sized to the same risk: notional ∝ 1 ÷ the standard deviation of that market's window returns over the previous 20 trading days. That uses only past windows. 20 is a round number, one trading month. This makes the day's result an equal-risk average, not one dominated by the most volatile market.

**FTMO's gap-trading clause** (07 R2.6) applies per market. **`US500`'s window on a Friday (15:30 to 16:00 New York) is inside the two hours before FTMO's weekend close, so it is refused.** Each market's Fridays and holiday closes are checked the same way from the session table.

**Cell B:** the signal is the return from the previous reference close to 30 minutes after the main session's open, **overnight included**, as Li et al. define it (Eq. 1).
- The opens: 09:30 New York, 09:00 Frankfurt, 08:00 London and 09:00 Tokyo.
- For the metals, the pit opens in Baltussen et al.'s Table A3: gold 08:20, silver 08:25, platinum 08:20 New York. On gold's 30-minute bars the signal ends at 08:30, as in CAL.
- The trade is the same window.

**Early-close days are left out,** per market, from the session table, before any data (Baltussen et al.'s filter iii).

## The cost screen, fixed before any return is read

**The rule.** A market leaves the list if its round-trip cost in the window is more than **0.10 of its window's σ**:
- **cost** = the median spread over the window's quotes in the spread table (07 R2.1), plus FTMO's round-trip commission (0.0028% for the metals; 0 for the indices; 07b), plus the bench's slippage for a market order at each end;
- **σ** = the standard deviation of the window's mid-to-mid return.

**What σ is taken from.**
- σ is computed from the same quote or tick data as the spread table, over the same dates.
- It carries no sign and is never conditioned on a signal.
- Both figures are written into the registration with the market list, before any signal or return is computed.

**Coverage.** A market whose spread table does not yet meet 07 R2.1's coverage waits. It does not join on a guess.

**The decision is final.** A market that leaves is recorded with its cost ratio. The list after the screen is final, and no market is added back after returns are seen.

**Why 0.10. It comes from the cost model and the published effect sizes, not from any return of ours.**
- A sign trade on a predictor with in-sample R² has a gross μ/σ of about √(2/π) × √R². That is an approximation: normal returns, a linear relation.
- On the published R² it is:

| Market | R² (source) | Gross μ/σ a trade, approx. |
|---|---|---|
| Gold | 0.25% (Baltussen et al., Table B3) | 0.040 |
| Silver | 1.42% (same) | 0.095 |
| Platinum | 0.79% (same) | 0.071 |
| DAX | 0.78% (Li et al., Table 3; cell B's predictor) | 0.070 |
| FTSE 100 | 1.44% (same) | 0.096 |
| Nikkei 225 | 2.97% (same) | 0.138 |
| S&P 500 | 3.41% (same) | 0.147 |

- **The median is 0.095.** A market whose cost exceeds about 0.10 of σ has an expected net at or below zero at the median published effect. At equal-risk weights it would add cost and variance to the day's result, not evidence.
- All the published figures are in-sample and before costs. Li et al.'s out-of-sample R² is negative for all four indices. So 0.10 is generous.

**For information, deciding nothing:**
- The operator's single readings at 19:52 New York on 15 December were taken out of most markets' hours (07b). They were also made through the planner's browser tool, so they are unverified. The January capture's Market Watch readings replace them.
- They put silver's spread at 11.5 bp and platinum's at 67.6 bp. Against a 30-minute σ of perhaps 20 to 30 bp (est.), that is a ratio of about 0.4 to 0.6 for silver and 2 to 3 for platinum.
- If the spread table confirms anything near that in their windows, both leave.

## Parameters and where each value comes from

| Parameter | Value | Source |
|---|---|---|
| Window | the 30 minutes ending at each market's reference close | Gao et al., Baltussen et al. (the last half-hour) |
| Reference closes | the exchange or settlement times in the table, with their dated changes | CME (client wiki) and JPX, read 16 December; pinned in the session table's manifest (07 R3.2) |
| Signal, cell A | previous close to the window's start | Baltussen et al. |
| Signal, cell B | previous close to 30 minutes after the main session's open, overnight included | Li et al. (Eq. 1); Gao et al. |
| Sizing lookback | 20 trading days | A round number (one month) |
| Costs | each market's spread table (07 R2.1); commission: 0 on the four indices, 0.0014% a side on the three metals (07b) | 07 R2.1, R4.2; 07b |
| Cost screen | a market leaves if its round-trip cost exceeds 0.10 of its window's σ | The published effect sizes (above) |

## Cells

| Cell | Signal | Primary |
|---|---|---|
| **A** | Rest of the day | **yes** |
| B | First 30 minutes | no |

**Trial ledger:** +2.

## The unit, the expected count, σ and the line

- **The unit is the day** (07 R6.3). A day's result is the equal-risk average of that day's trades across the markets.
- **Bets a month:** about 21 days (est.). The line uses the in-sample count of trading days with at least one trade, computed before any return.
- **The lines, from 07a §3 as revised on 16 December,** with the day as the bet (about 252 a year):
  - **K = max(W 1.0, H).** H = 2.487/√(the hold-out leg's years). The hold-out's daily series runs from the earliest S_m in the leg to 2014-12-31. If gold is in it (S = 2007), H = 0.88 and K = 1.0.
  - **In μ/σ of the daily result:** K = 0.063.
  - **The in-sample stop:** an estimate below 0.039, which is a 90% upper bound below K.
  - **The forward check:** a recent 90% upper bound below W (SR 1.0 until the operator sets W; 07a §3, 17 December).
- **What it would take (est.).** Suppose the markets' daily results correlate at ρ̄ ≈ 0.3. Then the effective number of markets is about 2.5 with seven, or about 2.1 with five after the screen.
  - The daily μ/σ is about the per-market net times √(effective markets). So reaching K needs a per-market net of about 0.04 a day.
  - Gross, the published sizes are 0.04 to 0.15 (the screen's table). Costs that pass the screen take up to 0.10.
  - **So it is reachable only with effects near the published in-sample sizes and costs well under the screen.** Li et al.'s negative out-of-sample R² argues against the indices.
  - This is arithmetic on assumed figures, not a forecast.
- **The withdrawn lines** (0.157 for 12 months, 0.128 for 18) stay in 07a §3 as information only.
- **Reported for information:** the effective number of markets (07 R6.3).

## Periods, and how the hold-out is set for each market before any return is seen

**In-sample:** 2015-01-01 to 2026-07-10 21:00 UTC for every market (gold's pins end there; `review/locked-window.md`, ruling of 16 December). It uses new pins from one provider: M30, and M5 for silver and platinum. **The operator said yes on 16 December to price history for the six new markets, through dev-setup's pull once the protected store exists.** None exists today except gold's.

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

From 07a §3 as revised on 16 December.

| Stage | Outcome | What happens next |
|---|---|---|
| Before any return | The cost screen | Markets above 0.10 leave. The list is final, and the lines are computed on it |
| In-sample | The daily result's one-sided 90% upper bound, in SR after costs, **below K** | **Stop.** Recorded; no hold-out read for any market |
| Recency leg (if the operator keeps it; 07a §3, 17 December) | The daily result's one-sided 90% upper bound, in SR after costs, below W (SR 1.0 until the operator sets W; 07a §3, 17 December) from 1 May 2020 to the in-sample's end. That date is the latest end among its sources' samples (Baltussen et al.), so every source's post-sample years are in the leg | **Stop.** Recorded; no hold-out read for any market |
| In-sample | Otherwise (and the recency leg, if kept, does not stop it) | The hold-out leg runs once, on the markets that have one |
| Hold-out | Fails, or not shown out of sample | **Stop.** Recorded in both ledgers. No market is dropped after its result is seen. Choosing a subset afterwards would be a new direction, with its own registration and no hold-out left |
| Hold-out | Passes | The forward test on the new engine's paper, on all the markets: at least 50 days with a trade (07a §3, 17 December). The locked windows (gold's only) join it if MM is the final candidate |
| Forward | Parity mismatch (07 R7.5) | An engine defect: fixed, and the forward test restarts |
| Forward | Recent one-sided 90% upper bound below W (SR 1.0 until the operator sets W; 07a §3, 17 December), or the pooled out-of-sample lower bound at or below 0 | Stop and record |
| Forward | Neither | The operator decides on a challenge, with 07a's tables at the pooled out-of-sample estimate, and the count of directions that spent a hold-out |

## What it needs from the bench, and before it

- 07 R3.2: the exchange clocks and each reference close, read and pinned with their sources.
- R4.1 and R4.2: M30 pins and FTMO specifications for six more markets. **The pins need the operator's yes to fetch.**
- R2.1: a spread table per market, which needs the quote logger (R4.6) or tick data per market.
- R6.2 and R6.3: the cross-instrument bootstrap and the day unit.
- R2.6: the gap-trading refusal per market.
- **Read on 16 December:**
  - Li, Sakkas and Urquhart's market list;
  - Baltussen et al.'s exact signal definition and their metals rows;
  - CME's metal settlement times;
  - the Tokyo close.

  They are in the tables above.
- **Still to read before registration:**
  - Baltussen et al.'s equity-index rows, which are cell A's evidence for the four indices;
  - what FTMO's `JP225.cash` prices from (the cash index or a future), which decides whether the 15:30 window is tradable as a close.
- **The spread table per market,** from a quote source the operator chooses. FTMO's tick stream is ruled out by FTMO's terms (07b).
