# 06 — Round 1: pre-registration (T0, D1, D2, D6's check, the forward test)

**Date:** 2026-12-14 · **Status:** written and committed before any run (`84e7892`). Amended the same day after the skeptical reviewer's pass (Appendix A, `cb46630`), then with the operator's four decisions and five amendments of 14 December (§0), which a second reviewer pass checked (Appendix B). **Run once each on 14 December, 22:48 to 23:05 UTC, at `b4aac5a`. Results: `review/06b-round1-results.md`.** This file is not edited after the runs, except to say where the results are.

## 0. After the reviewer's pass: what changed, and the operator's decisions

**Changed after the first pass** (each is a finding in Appendix A, with the response there; the operator's amendments below change some of them):
- **D1** draws one placebo bar per deployed bet, shared by all the bet's siblings, from the bars eligible for all of them (C2).
- **Hold-out mechanics checks run before any statistic** (M2). On the hold-out trades of every hold-out run, the scripts check four things:
  - the replica reproduces every exit (a `force_close` excepted, since the operator's amendment: it is listed instead);
  - every entry bar is eligible;
  - no trade exits by `signal_exit` (and, since the amendment, no more than five by `force_close`);
  - each member's last entry date and the warm-up trades before S are reported.

  If a check fails, the script writes the checks and stops (`review/scripts/lib/r1-checks.ts`).
- **D2's comparators pay each period's own costs** (M3). Since decision 3 that is 0.9 bp a switch in both periods.
- **The forward test's "edge supported" bound** is one-sided 1.25% at each of the four looks (M5).
- **Profit factor and drawdown** are on the fixed-risk path (R × 0.42% of capital), not the engine's compounded dollars (L2).
- **The challenge's "data ends" label** now applies at the boundary too (L3).
- **The swap** is charged to each trade's exact exit bar when the replica confirms it (L4).
- **Disclosures added:** G2b's coverage (L5), the manifest's spike prices (L6), D6's freed capacity (L7), and the forward reference's mismatches (L8).

**The operator's four decisions (14 December, second message; set in `HOLDOUT_DECISIONS`, `review/scripts/lib/holdout.ts`):**
1. **Weekend bars: dropped**, by the rule in §1 (every bar opening from Friday 17:00 to Sunday 17:00 New York, at every granularity). The canonical pins never had them, and the choice was made on timestamps, flatness and tick counts. So **S = 2007-01-01**.
2. **The per-member 10% drawdown stop: off on the hold-out** (`max_drawdown: 0`). It is an account rule, not part of the entry and exit rules; the live engine has none; it never bound in-sample. T0 reports, from each member's equity path, whether and when it would have crossed it.
3. **The spread: neither earlier option as the headline.** T0 replicates the in-sample figure, so its headline carries the in-sample cost model: the harness's 0.4 bp spread a side, 0.5 bp slippage, swap A. That is consistent with swap A, which already prices the past at today's cost. Two cases are reported beside it and decide nothing:
   - **"as it was":** each entry year's own median spread, with swap C_low;
   - **"harsher":** each entry year's 90th-percentile spread plus commission, with swap A.

   D1 and D2 on the hold-out use the headline costs, so D2's comparators pay 0.9 bp a switch in both periods. If T0 passes at the headline and not in the other two, the results report says so in its first paragraph.
   **Recorded as the operator asked:** this choice was made after the yearly spread figures (§1) were known. The reason given is the one above: T0 is a replication, so it carries the cost model it replicates, and swap A already prices the past at today's cost.
4. **The proposed rules in §9 and §8: approved, with the amendments below.**

**The operator's amendments (14 December), so the runs cannot stall:**
- **T0 has three outcomes** (this amends the operator's own table, §9):
  - **passes:** the bound is above zero;
  - **fails:** mean R is at or below zero;
  - **inconclusive:** the mean is above zero and the bound is not. For what happens next it is treated as "fails" (no challenge now; the next round goes to D4 and D11). The report's words are "not shown out of sample", not "no edge".

  This applies at any number of bets: the count and the power are given beside the result, and nothing waits if the count is under 150.
- **A `force_close` on the hold-out does not stop the run.** The trade is kept as the engine closed it and listed. T0 is reported a second way, with each such trade re-scored by the replica to its own exit. If there are more than five, or the two ways disagree on T0's outcome, the session stops and asks. A `signal_exit` still stops the run.
- **A bug found after a hold-out run,** where the fix changes no pre-registered statistic, data or decision rule: re-run without waiting, report both results with the first labelled, and enter it in the ledger. Anything else goes to the operator.
- **N2 degenerate in a period** (over 10% of its trades from the fallback): D1 passes in that period only if p < 0.05 on N1 as well. Both are reported. No wait.
- **The 29 flagged spike bars:** no bad-tick rule. T0 is reported once more without the trades whose entry or exit bar is one of them, from a script that reads the list and does not print it. It decides nothing.

**What the amendments changed in the code** (the diff `84e7892..` this commit; reviewed in Appendix B):
- `lib/holdout.ts`: the decisions set; the cost cases `headline`, `as_it_was` and `harsher`; the stand-in spreads removed. `holdoutMembers` now asserts that the snapshot carries the in-sample cost model (0.4 bp, 0.5 bp, no commission) before it sets a case's costs and the drawdown stop off.
- `lib/r1-checks.ts`: a `force_close` is listed, not treated as a failure; more than five stops the run; `engineExitBar` and `drawdownCrossings` added. After the second pass (Appendix B, M1, L3, L5) a force-close passes the checks only if its exit bar is the one bar of the exit day whose close, with exit slippage, is the exit price, and the replica, from the same entry, exits strictly after that bar.
- `r1-t0.ts`: the three cases and three outcomes, the second way, the spike-bar report, the drawdown-crossing report; it exits 3, after writing its results, if the second way changes the outcome.
- `r1-d1.ts`: headline costs on the hold-out; the N2-degenerate rule; invariants asserted on every placement (the bet's month, its slot when slot-matched, eligible and unused for each member, as many placebo trades as deployed).
- `r1-d2.ts`: 0.9 bp a switch in both periods; each stack trade's exit placed at the engine's own exit bar, with its swap to that bar. In-sample, this applies §2's "the replica's exact exit bar where it confirms the engine's" to D2 as well; the first version located D2's swap by day (reviewer L4 had been fixed in T0 only).
- **A mechanics check of the new helpers**, on the in-sample pins only (no hold-out file, no R statistic), kept after the second pass (L11): `pnpm exec tsx review/scripts/r1-helper-check.ts`, exit 0, `review/results/r1-helper-check.json`.
  - The engine's exit bar was located for 862 of 862 in-sample trades. Where the replica reproduces the exit, this is the replica's bar by construction, so the real evidence there is G1.
  - Synthetic force-closes built from those trades:
    - at the replica's own exit bar, 862 of 862 were flagged inconsistent;
    - at the first bar after entry, when the replica exits later, 798 of 798 were located at that bar and accepted;
    - at a price no bar closes at, 862 of 862 were not located.
  - The cost cases, the yearly spreads, the three outcomes and the drawdown walk come out as specified.

**What this round is.** The operator's message of 14 December chose:
- T0, the deployed set frozen on a pre-2015 hold-out, ahead of everything;
- D1, placebo entries, with two nulls;
- D2, as a benchmark of the stack against three fixed comparators;
- D6, only its one-hour check.

The budget is T0 (1), D1 (2 nulls) and D2 (3 comparators); anything more on either dataset needs the operator's yes. The operator also fixed what the results will mean (§9).

**Terms.**
- **R:** profit or loss in units of the amount risked.
- **Swap A:** FTMO's long financing charge as the operator read it on 18 November (0.0156% of price a night, Wednesday tripled); see 02a §2. That reading was automated (the planner's browser tool) and is unverified (07b, 17 December). C_low and C_high are the same charge following the fed funds rate.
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

**S = 2007-01-01**, with the weekend-bar drop the operator approved (decision 1, §0). Without the drop it would be 2010-01-01. By the rule:
- **Bar counts.** H4 bars by year are 1,578 (2007), 1,596, 1,618, 1,626, 2,018, 1,617, 1,561 and 1,544 (2014). Every year from 2007 is at least 95% of the 2010–2014 median (1,617). 2006 starts in March and has 1,252.
- **Gaps, on the bars as pulled.** Every H4 gap after 2007 longer than 6 bars is one of these:
  - a year-end holiday;
  - Easter;
  - two runs from Friday 13:00 New York into a Saturday-evening weekend bar: 2009-01-02 and 2009-02-20.

  The first draft read those two as weekend closures. The reviewer (H1) pointed out that the rule as written counts 2009-02-20 as intraweek, since it is not in the year-end window, and that gives S = 2010.
- **Gaps, with weekend bars dropped** (ledger H0c). The only gaps over 6 bars after 2007 are Christmas 2009, New Year 2009/10, Christmas 2012, and Easter 2013 and 2014. The rule as written gives 2007 with no reading needed.
- **Warm-up.** The D pin holds 229 sessions before S, at least the 150 the regime filter needs.
- **Not too short at S = 2007:** 96 months × 2.17 bets a month (2021, the in-sample year with the fewest, 26 bets) gives about 208 expected independent bets, at least 150.
- **Too short at S = 2010:** 60 months gives about 130.

**Weekend bars, a rule added after the manifest and before any run. Approved by the operator on 14 December (decision 1): it is a choice made on pre-2015 data, however mechanical (reviewer L1).**
- **What the manifest showed.** The hold-out has bars that open from Friday 17:00 to Sunday 17:00 New York, which the canonical pins never have (01 A17).
  - H4: 720 such bars from 2007 (2011 alone has 460, which is why its count is 2,018). Across all years 617 of the 749 are flat; the rest are mostly Sunday 13:00 New York bars holding a few ticks of pre-open quotes (2 to 7 ticks a bar).
  - D: 318 such bars from 2007. Daily bars stamped Friday or Saturday 17:00 New York are "weekend sessions".
- **What was looked at to decide.** Timestamps, flatness and tick counts. No return.
- **The rule.** The hold-out run drops every bar that opens from Friday 17:00 to Sunday 17:00 New York, at every granularity, when it loads the data (`isWeekendBar` in `review/scripts/lib/holdout.ts`). The pinned files are unchanged. Without the drop, the weekend sessions would enter the 20-session bias, the regime and ADX filters, and the stagnant exit's bar counts, unlike anything in-sample. The start-date rule gives 2007 with or without the drop: the 2010–2014 median after the drop is 1,551, and every year from 2007 is above 95% of it.

**The spread for the early years (decision 3, §0).** The rule asked for the hold-out's pooled median and 90th percentile of the bid–ask spread at H4 bar close. The pull kept only per-year quantiles; the per-bar bid and ask were not stored, so the pooled figures cannot be computed. The first draft's stand-in (the median of the yearly figures, 1.478 and 4.506 bp a side) is no longer used. Under the operator's decision the headline carries the in-sample cost model (0.4 bp a side), and the yearly figures enter only the two reported cases, charged at half the spread a side:
- **Yearly medians, bp:** 6.80, 7.66, 5.20, 2.70, 3.22, 2.42, 2.47 and 2.26 (2007 to 2014): "as it was".
- **Yearly 90th percentiles:** 10.66, 25.68, 21.01, 7.36, 17.62, 7.30, 6.10 and 4.19: "harsher", with 0.0014% commission a side.
- These include the weekend placeholder bars' close spreads (their share is largest in 2011). They come from OANDA's practice feed, not FTMO's.

## 2. Costs each test carries

Everything runs through the repo's engine (`runPortfolioBacktest`, sibling-aware as in Phase 2) or its one-trade replica (`review/scripts/lib/replica.ts`, gate G1).
- **The engine's own costs:** slippage of 0.5 bp a side, inside the fill prices, and a spread charged on P&L.
- **The swap:** charged per trade by `review/scripts/lib/swap.ts`, for the nights from the fill to the exit bar (the replica's exact exit bar where it confirms the engine's). It is booked in P&L and added to the trade's adverse excursion.
- **What the engine's own halts don't see:** the swap. That covers the daily-loss halt, the portfolio halt, the risk pool and the consecutive-loss halt.
- **The engine's per-member drawdown stop** (`max_drawdown: 10`) is on in-sample, where it never fired. On the hold-out it is off (decision 2, §0).
- **The hold-out spread:** the headline runs the engine with the snapshot's 0.4 bp. The two reported cases run it with no spread and charge each entry year's spread after the run (decision 3). Spread enters only P&L, never fills, so the fills are the same as in a run with that spread. But the engine's path logic reads each trade's P&L before the charge (second reviewer L1): the one-bar re-entry cooldown after a loss, the two-loss soft halt (which counts losses of 0.25R or more), the daily-loss and portfolio halts, and compounded size. So the two cases' trade lists can differ slightly from a true run. T0 reports how many trades the charge turns from a win into a loss, and how many losses it pushes past the 0.25R line. These cases decide nothing.

| Test | Spread a side | Slippage a side | Commission | Swap |
|---|---|---|---|---|
| T0, headline (decides) | 0.4 bp, the in-sample model | 0.5 bp | none | A; C_low, C_high and swap-free beside it |
| T0, "as it was" | each entry year's half-median (2007–2014: 3.40, 3.83, 2.60, 1.35, 1.61, 1.21, 1.24, 1.13 bp) | 0.5 bp | none | C_low |
| T0, "harsher" | each entry year's half-90th-percentile (5.33, 12.84, 10.51, 3.68, 8.81, 3.65, 3.05, 2.09 bp) | 0.5 bp | 0.0014% a side | A |
| D1, both periods | 0.4 bp (the harness's; T0's headline on the hold-out) | 0.5 bp | none | A, deployed and placebo alike |
| D2, stack | as D1 in each period | 0.5 bp | none | A |
| D2, comparators | 0.9 bp (0.5 slippage + 0.4 spread) each time a comparator goes long or flat, in both periods | included | none | A on every rollover held through |
| D6's check | 0.4 bp | 0.5 bp, also on the capped exit | none | A, to the exit or to the cap |
| Forward test | the paper engine's own fills, as booked | as booked | none | A added (the paper engine charges none); swap-free beside it |

## 3. Gates before any test (mechanics, in-sample only)

These test tooling, not hypotheses, so they ran before this file was committed (`pnpm exec tsx review/scripts/r1-gates.ts`, results in `review/results/r1-gates.json`). A test whose gate fails does not run.

| Gate | What it checks | Pass mark | Result, 14 December |
|---|---|---|---|
| G1 | The replica re-simulates each of the 862 in-sample trades from its entry bar: same exit day, same exit price (to 1e-6) and same exit reason | at least 99% identical | **862 of 862 identical** |
| G2a | Every entry bar of the deployed union is eligible under `eligibleBars` (all gates except the pattern) | 100% | **0 of 862 not eligible** |
| G2b | With the pattern replaced by an always-true condition and the engine's path halts switched off, every engine entry is eligible, and every eligible bar on which the engine was flat is entered | 100% both ways | **100% both ways, all five members.** The converse was tested on the 2,006 flat eligible member-bars from bar 300, out of about 29,600 eligible member-bars, because a flat always-true engine takes each one (reviewer L5) |
| G3 | The harness swap reproduces 02a's first-order headline | within 0.005R of 0.2549 | **0.2570.** The harness charges swap on each trade's actual lot-rounded notional; 02a used the nominal risk. Median ratio of the two notionals 0.985 |

One run of G2b first used `daily_loss_halt_pct: 0` to switch the daily-loss halt off. That value halts on any loss (`src/lib/market-data/prop-firm-backtest.ts:291-299`), so the converse check failed. The setting was corrected to `daily_loss_limit: 0`, which disables it, and re-run; the table shows the corrected run.

## 4. T0 — the deployed set, frozen, on the hold-out

- **What runs.** The five rules from the snapshot, sibling-aware at $100K and 0.42% risk, as in Phase 2, with the member drawdown stop off (decision 2). It runs on the hold-out from S, with the headline costs. Trades count if entered from S to 2014-12-31. `pnpm exec tsx review/scripts/r1-t0.ts`.
- **The statistic and the decision.**
  - The statistic is the mean R with swap A, R = P&L ÷ (equity at entry × 0.42%).
  - Its one-sided 95% lower bound is the lower end of the two-sided 90% interval from the repo's circular block bootstrap. That is 10,000 resamples, seed 42, the library's default block of ⌈√n⌉ trades, on trades in exit order, as in Phase 2.
  - **Three outcomes** (the operator's amendment, §0):
    - **passes:** the bound is above zero;
    - **fails:** the mean is at or below zero;
    - **inconclusive**, reported as "not shown out of sample": the mean is above zero and the bound is not.
  - At any number of bets, with the count and the power beside it.
  - "As it was", "harsher", and the headline with C_low, C_high and swap-free are reported beside it and decide nothing. **If T0 passes at the headline and not in the other two, the results report says so in its first paragraph** (§13 for how "not in the other two" is read).
- **Force-closed trades** (none in-sample). With `max_positions: 1` on all five members, the daily-loss halt can only fire after a member's single position has closed, so on these rules every force-close comes from the portfolio halt. That halt reads the siblings' P&L from their own runs (second reviewer L10).
  - They do not stop the run. Each is kept as the engine closed it and listed. The checks require that its exit bar is located without ambiguity and that the replica, from the same entry, exits strictly after it; otherwise it is a mechanics mismatch, which stops the run.
  - T0 is also computed a second way, with each such trade re-scored by the replica to its own exit, at the engine's notional. As the operator specified, the member's later trades in the engine's list are kept, although with `max_positions: 1` it could not have held both (second reviewer L2).
  - If there are more than five, or the two ways disagree on the outcome, the session stops and asks. The ">5" count and the mechanics checks apply to all four of T0's runs ($100K headline, "as it was", "harsher", $50K headline), so a stop can come from a run that decides nothing; that is conservative (second reviewer L4). More than five stops the script before any statistic; a disagreement is written to the results and the script exits 3. A `signal_exit` stops the run.
- **Without the spike bars** (decides nothing). T0's headline once more, without the trades whose entry bar or exit bar is one of the manifest's 29 flagged H4 bars. The script reads the list and prints only counts and the statistic. It reports how many listed spike bars fall in the window and how many of those are in the bars after the weekend drop (a dropped weekend bar can match no trade; second reviewer L6).
- **The drawdown stop that was switched off.** For each member, from its realised equity over the whole run (the engine's own measure, warm-up from 2006 included, entries before 2015-01-01): whether and when it would have fallen 10% below its start. This is reported without swap (what the engine's stop sees) and with swap A, at $100K / 0.42% and at $50K / 0.30%.
- **Also reported:**
  - the number of independent bets (distinct entry bars);
  - the power to see 0.255R. That is Φ(0.255 × √n_bets ÷ σ − 1.645), with σ = 1.718, the in-sample spread of per-bet R with swap A (G3 inputs);
  - mean R with the two-sided 95% interval, win rate, and profit factor and max drawdown on the fixed-risk path (each trade's R at 0.42% of a constant $100K). Phase 2 and 02a summed the engine's compounded dollars, so their drawdowns are not on this footing (reviewer L2);
  - the hold-out mechanics checks (§0), each member's last entry, and the number of warm-up trades before S. The engine runs from the first hold-out bar, so 2006 trades exist; they are reported and not counted;
  - the by-year table;
  - the $50K / 0.30% challenge from 1 January of each hold-out year:
    - Phase 1 to +10%, then Phase 2 to +5%, each against the 10% static floor and the 5% daily limit;
    - it walks UTC days with realised P&L on the exit day and open trades' adverse excursion floating, as `runUntilTarget` does;
    - status at 12 and at 24 months: funded, failed (phase and kind), or still running;
    - "running (data ends)" when the horizon passes 2014-12-31.
- **If T0's actual count of independent bets is below 150:** T0 is still decided and the table (§9) still applies (the operator's amendment); the count and the power are given beside the result. The count estimated before the run is in §1.

## 5. D1 — placebo entries

- **The question.** Is each pattern's entry worth anything over a random entry taken under the same gates, with the same stop, target and exits? `pnpm exec tsx review/scripts/r1-d1.ts`.
- **Eligible bars.** For each member, these are the bars where every entry gate except the pattern passes, as the engine evaluates them. The gates are:
  - the ATR liquidity gate;
  - the spread proxy;
  - the regime filter (ARB members) or the ADX filter (Engulfing r080);
  - `daily_bias`, with the engine's own alignment.

  Gates G2a and G2b show this agrees with the engine's own entry gating on every bar they tested: all 862 entries, and the 2,006 flat eligible member-bars of the converse check.
- **Scoring.** Every trade, deployed or placebo, is simulated by the replica (G1). It is scored in R per unit notional (no lot rounding), with the in-sample cost model in both periods (T0's headline on the hold-out: 0.4 bp spread, 0.5 bp slippage, swap A).
- **Deployed figure.** The mean of that R over the deployed union's trades in the period: in-sample, the 862 trades (557 bets) of Phase 2; on the hold-out, T0's headline trades. A deployed trade the engine force-closed is scored by the replica to its own exit, like every placebo trade.
- **Bets, not trades, are replaced** (amended after reviewer C2). A deployed bet is the set of members that entered on one bar; siblings share a bar 35% of the time. Each draw replaces every bet by one random bar, taken by all of its members, from the bars eligible for every one of them and not yet used by any of them in that draw. Each member scores its own trade on that bar. So a placebo draw keeps the deployed sample's sibling structure. Its mean's spread is close to the deployed mean's under the null, not equal to it (second reviewer L7):
  - a member's placebo trades may overlap in time, and two bets may land on one bar, which deployed trades cannot; both widen the null, which is conservative;
  - the split fallback breaks the sibling correlation and narrows it; its share is reported.
- **Null N1, month-matched.** The random bar is in the bet's calendar month.
- **Null N2, month- and slot-matched, the primary.** The random bar is also in the same 4h slot of the New York day (its opening hour in New York, one of six).
- **When a pool is used up:**
  - N2 falls back to the joint month pool;
  - then each member draws on its own from its month pool, so the siblings split;
  - then it draws with replacement.

  Each fallback's share of trades is reported for each null. Every placement is checked as it is made: the bet's month, its slot when slot-matched, eligible and unused for each member (on the split path, the member's own month pool, an assertion added after the second pass); and each draw places as many trades as were deployed.
- **Draws.** 2,000 draws per null and period. The seeds are 20261214 (in-sample) and 20261215 (hold-out).
- **Statistic.** The one-sided p-value (1 + number of draws whose mean ≥ the deployed mean) ÷ 2,001.
- **D1 passes in a period when p < 0.05 on N2. "D1 fails on its primary null" means it does not pass in-sample or on the hold-out.**
- **N2 degenerate** (the operator's amendment). When more than 10% of N2's trades in a period are placed without slot matching (the slot-to-month fallback, which counts every such trade, including those that go on to split), D1 passes in that period only if p < 0.05 on N1 as well. Both p-values are reported. Otherwise N1 is reported and decides nothing. N1 has no limit on its own fallbacks; when a pass rests on N1, its split-sibling share (which leans towards passing) is reported in the same sentence (second reviewer L8).
- **Why N2 is primary.** An entry that fires at a particular hour (ARB is an Asian-range break) would otherwise be compared with random entries at other hours. N2 removes the time of day from the comparison, so what is left is the pattern.

## 6. D2 — the stack against three fixed comparators

- **What runs.** `pnpm exec tsx review/scripts/r1-d2.ts`. Daily returns, one per New York session, in each period:
  - **in-sample:** from the first session where MA100's slope is defined (the 102nd of the canonical D pin) to the pin's end;
  - **hold-out:** sessions starting from S and closing by 2015-01-01.
- **The stack.** The deployed union with swap A, marked to market at each session close and de-compounded by each trade's equity at entry, over a fixed $100K, with the in-sample cost model in both periods (T0's headline on the hold-out). Each trade exits at the engine's own exit bar (the replica's where it reproduces the engine's, a force-close's located bar otherwise), and its swap runs to that bar. Spread goes on the exit session, and each rollover's swap on the session it ends. A check: each trade's marks must sum to its P&L less its swap (the largest gap is reported).
- **Comparators, fixed now:**
  - **BH:** long every session.
  - **BIAS:** long in session k when the engine's own `detectDailyBias` (20 sessions) on the sessions up to k−1 is bullish, flat otherwise.
  - **MA100:** long in session k when the 100-session simple average of closes up to k−1 is above the one up to k−2.

  Each comparator pays 0.9 bp (slippage plus the 0.4 bp spread) each time it goes long or flat, in both periods (§2; the operator's decision 3 restores the symmetry reviewer M3 asked for, since the stack also pays 0.4 bp on the hold-out), and swap A while held. No parameter is varied.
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
- **Two caveats:**
  - A cap at a session close falls at 17:00 New York, inside FTMO's break. On FTMO the exit would wait for the reopen (02a §3); this check uses the backtest's own convention.
  - The check does not model the trades a member could have taken after a capped exit freed it (max_positions is 1), so it leans towards dropping D6 (reviewer L7).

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
    - Definition of "parity explains the gap" (reviewer M4; approved by the operator on 14 December):
      - each flagged paper fill is replaced by its level: a fill equal to a 4h bar's close, or a stop or target fill more than 0.25R beyond its level;
      - the bets are re-scored with swap A;
      - if the probability is then at or above 0.0125, parity explains it.
      - At most one restart; after it, the count runs on with the remaining looks.
  - **Edge supported:** the one-sided 1.25% lower bound of the paper bets' mean, with swap A (circular block bootstrap, blocks of 5), is above zero. The 1.25% is 0.05 shared over four looks, as on the other side (amended after reviewer M5). The verdict then records forward support for a positive edge. At the backtest's own mean, 80% power needs about 278 bets, which is years at the live pace.
  - **The reference is not like-for-like in three ways** (reviewer L8):
    - It is the backtest's per-bet R, with lot rounding, at the backtest's member mix. The paper record is 16 of 25 trades OutsideBar and Engulfing25, and 2 ARB.
    - Paper trades before 25 November ran with the live hour filter on, which the backtest does not model; it blocked no hour.
    - December's bar-close fills are in the record.

    Any of these can move the paper mean for reasons other than the edge. The "parity explains" step is there for that.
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

- **T0's outcome** (amended by the operator on 14 December): **passes** when the one-sided 95% lower bound of mean R (headline costs, swap A) is above zero; **fails** when the mean is at or below zero; **inconclusive** when the mean is above zero and the bound is not. Inconclusive is treated as "T0 fails" for what happens next (no challenge now, the next round to D4 and D11), and is reported as "not shown out of sample", not "no edge" (§4).
- **"D1 fails on its primary null in either period":** D1 does not pass in-sample, or does not pass on the hold-out. It passes in a period when p < 0.05 on N2, and also on N1 if N2 is degenerate there (§5).
- **"Beat":** the stack's annualised excess over the volatility-matched comparator has its one-sided 95% lower bound above zero, in that period (§6). The verdict states the result for each period.
- **Cases checked while writing this table:**
  - **T0 fails, whatever D1 says:** the first line applies, and D1 is reported as information.
  - **D1 passes in one period and fails in the other:** "either period" makes that a failure.
  - **D2 beats in one period and not the other:** reported per period. The verdict's sentence applies to each period in which the stack does not beat BIAS.
  - **T0 passes at the headline costs but not in "as it was" or "harsher", or not with C:** the headline decides. The verdict reports the other cases beside it, and the results report says so in its first paragraph (decision 3).
  - **Fewer than 150 independent bets on the hold-out:** the table applies; the count and the power are given beside the result (the operator's amendment).
  - **A gate fails, so a test cannot run:** stop and report.
- **The cases the reviewer found uncovered (M6), approved by the operator on 14 December with the amendments in §0:**
  - **A member stopped or truncated on the hold-out** (C1): with the drawdown stop off (decision 2), a breach cannot truncate a member. A `signal_exit` stops the run before any statistic. A `force_close` does not: it is kept, listed, and T0 is also computed with it re-scored by the replica; more than five, or a different outcome the second way, stops the sequence and goes to the operator.
  - **The forward test against T0 and D1:** the forward test changes the verdict only in its own two directions.
    - "Inconsistent with the backtest" overrides a T0 and D1 pass: no challenge until parity explains the gap.
    - "Edge supported" does not override a T0 failure (or an inconclusive T0). T0's "no challenge on these five" stands, and the support is recorded.
  - **A bug found after a hold-out run:**
    - if the fix changes no pre-registered statistic, data or decision rule, the session re-runs without waiting;
    - both results are reported, the first labelled, and the hold-out ledger records it;
    - a bug whose fix would change any of those goes to the operator.
  - **N2 degenerating into N1:** if more than 10% of N2's trades in a period are placed without slot matching, D1 passes in that period only if p < 0.05 on N1 as well. Both are reported; nothing waits.

## 10. The hold-out ledger

Each read of pre-2015 data, what was looked at, and what it was for. A direction gets one evaluation on it. No rule or parameter is chosen on it.

| # | Date | What read it | What was looked at | Used for |
|---|---|---|---|---|
| H0 | 2026-12-14 | `fetch-holdout-pins.ts` (the manifest) | per year: bar counts, gaps, open-hour alignment, zero-volume, flat and malformed bars, the count of moves above a threshold (possible bad ticks; their list was not read), and the bid–ask spread at bar close. No return, mean or performance figure | S and the spread assumption, by the rules fixed beforehand in `review/log.md` |
| H0b | 2026-12-14 | two `node -e` reads of the H4 and D pins | per year, the count of bars opening from Friday 17:00 to Sunday 17:00 New York, flat or not, and for eight non-flat ones their New York time, tick count and range as a percentage of price. No return | the weekend-bar rule (§1) |
| H0c | 2026-12-14 | one `node -e` read of the H4 pin, after the reviewer's pass | with weekend bars dropped: H4 counts by year, and every intraweek gap over 6 bars (dates and New York times) | whether the start-date rule as written gives 2007 on the cleaned bars: it does (§0, decision 1) |
| H0d | 2026-12-14 | the second reviewer's pass: one `git grep` that did not exclude `review/data/` (accidental) | about 2 KB reached the reviewer's context: the header of the D hold-out pin and its first eight or so daily bars, 2006-03-19 to 2006-03-27, all before S. The full match output (about 19.7 MB, which probably held hold-out and second-locked-window pin contents) was written to the reviewing session's tool-output store, never opened, and deleted unopened by this session at about 22:42 UTC | nothing; reported by the reviewer itself (Appendix B) |
| H1 | 2026-12-14, results in 06b | T0 | the deployed set's trades and challenge paths in three cost cases; the force-closes; each member's equity path against the 10% stop; the spike-bar list, read by the script for the exclusion and never printed | T0's decision; the other cases, the second way and the spike-bar exclusion decide nothing |
| H2 | 2026-12-14, results in 06b | D1 | eligible bars, the replica's outcomes, deployed versus placebo means | D1's hold-out decision |
| H3 | 2026-12-14, results in 06b | D2 | session closes, the stack and three comparators | D2's hold-out comparison |

**Correction to H0 (reviewer L6).** The manifest file also holds the OHLC of up to 40 bars per series whose close moved more than a threshold (29 such H4 bars in all; 20 in 2008). "No returns" in `review/log.md` was wrong for the file. The session read only the count of these bars, not their list (on 14 December it also read the field names of one entry, to write the exclusion, and no value). The reviewer read the first two (May 2006, before S). No rule for bad ticks is applied, by the operator's decision; the canonical pins had none either.

**A re-run after a bug** (the operator's rule, §0) is entered here as its own row, with the first run labelled.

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

**Done 14 December** (about 14 minutes, read-only; it opened no hold-out or locked-window price file and ran no test). Its verdict was "do not run". It found 2 Critical, 1 High, 6 Medium and 8 Low. The operator decided the open ones the same day (§0).

**The second pass** (the operator's instruction of 14 December): one `skeptical-reviewer` pass in a fresh context over the amendments only, the diff from `84e7892` to the commit that sets the decisions, D1's new sampling above all. With no Critical or High, the runs start. Otherwise the findings are fixed and reviewed once more; a Critical or High still open after that stops the round, and the operator is asked. Its findings are in Appendix B.

**The second pass, done 14 December** (about 16 minutes, read-only). Verdict "run": no Critical or High, one Medium (fixed), twelve Low (ten fixed or disclosed, two noted). Its accidental read of pin text is in the ledger (H0d).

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
- **"If T0 passes at the headline and does not pass in either of the other two."** Read both ways, since it decides only what the first paragraph says: the first paragraph states the outcome of all three cases whenever the headline passes and at least one of the other two does not.
- **"Over 10% from the fallback."** The share of N2's trades placed without slot matching. The code's slot-to-month counter counts every such trade, including those that then split (§5).
- **"Its entry or exit bar."** The entry bar is the signal bar the engine fills at the close of; the exit bar is the engine's own exit bar (`engineExitBar`).
- **"Stop and ask" after a force-close finding.** It stops the sequence: nothing after T0 runs until the operator answers.
- **"Report, from the equity path, whether and when each member would have crossed it."** The engine's own measure (realised equity against the starting capital, from the run's start in 2006), and the same with swap A.

## For the planner

- **Where this stands.** Nothing has run. The operator's four decisions are set (`review/scripts/lib/holdout.ts`), with five amendments (§0). After the second reviewer pass (Appendix B) the scripts run once each, in the order T0, D1, D2, D6's check, then the forward test.
- **T0's headline is a replication at the in-sample costs.** It does not say what the early years cost to trade. "As it was" (each year's own spread, swap following the rate of the day) is the nearest to that, and it decides nothing.
- **The reviewer's pass changed two tests materially:**
  - D1 now keeps siblings together. Its first design understated the null's spread by about 20%, in the direction of passing.
  - Every hold-out run now checks its own mechanics before it computes anything.
- **Least sure of.**
  - Whether OANDA's early-year bid and ask at bar close are a fair spread for an FTMO account then. They are the only spread data there is.
  - Whether 10 sessions is a fair cap to judge D6 by. It is the 06a cell, unchanged.
- **Not checked.**
  - The stack's daily marks against a broker statement: there is none.
  - Whether the amended scripts are right beyond what the second pass (Appendix B), the in-sample helper check (§0) and each run's own mechanics checks cover.

## Appendix A — the skeptical reviewer's findings, verbatim (14 December, on `84e7892`)

> **Verdict: do not run.** Two findings change T0 and D1. A third, the start date, is a choice the operator kept for himself, so the runs have to wait for him.
>
> ## Critical
>
> **C1. The engine's permanent drawdown stop and the 2006 trading are live in every hold-out run, and the pre-registration mentions neither.**
> - `holdout.ts:57-63` feeds H4 and D bars from 2006-03-19. `r1-t0.ts:34-35` runs the engine from there and filters to S only afterwards. So 2006 trades (the year the S rule excluded) set each member's equity and its distance to the floor.
> - The snapshot has `max_drawdown: 10` (`deployed-rules-2026-11-21.json:32,111,189,268,341`). When a member's equity falls 10% below its starting capital, `prop-firm-backtest.ts:272-275` sets a breach flag that is never reset. After that, `portfolio-backtest.ts:358` force-closes the member's open trades as `signal_exit` and `:475` blocks all its entries for the rest of the run.
> - The trigger is about −25R at 0.42%, or −33R at $50K / 0.30%. With no edge and swap A's drift, that is likely for at least one member over 300 or more trades. In other words, it is most likely in exactly the case T0 exists to catch.
> - **Failure:** a member breaches in 2008. T0's mean R, its bet count (and so the 150 rule), D1's deployed set and D2's stack are then computed on a truncated sample. The challenge-by-year walk (`r1-t0.ts:52-58`) silently drops that member from every later start year, so later starts look better than they are.
> - G2b switched this stop off (`r1-gates.ts:36`). §2 (`06-improvements.md:61`) lists the engine halts but leaves this one out.
> - **Fix:** with the operator's yes, set `max_drawdown: 0` in the hold-out runs (it is an account-level stop, not a strategy rule). Report the 2006 trades. Assert that no hold-out trade exits `signal_exit`, and report each member's last entry date.
>
> **C2. D1's null ignores siblings, so its p-values are too small.**
> - In `r1-d1.ts:116-146` each member draws its placebo bars on its own. The deployed figure, though, is 862 trades on only 557 entry bars (`r1-gates.json` inputs). The two ARB members have identical gates (4,919 eligible bars each) and the same pattern, so they enter on the same bars.
> - Under the null, the deployed mean varies roughly 1.4–1.5× as much as the placebo mean, so the null's sd is about 20% too narrow.
> - **Failure:** a true p of 0.08 shows as about 0.04, and "the patterns come out" flips to "the five stay". The error always favours passing. N1 has the same flaw.
> - **Fix:** draw one placebo bar per deployed bet, used by every member on that bet, from the intersection of their pools (same month and slot). Or test on per-bet means.
>
> ## High
>
> **H1. S = 2007 rests on an unlabelled reading. The rule as written gives S = 2010, and that triggers "too short".**
> - The rule (`log.md:157`) excludes any intraweek H4 gap over 6 bars except year-end and Easter. The manifest classes 2009-02-20 (7 bars, Friday 13:00 New York to a Saturday 21:00 bar) as intraweek. 2009-01-02 is inside the year-end window; this one is not.
> - As written, that gives S = 2010-01-01. 60 months × 2.17 is about 130 bets, below 150, which is the operator's "stop and tell me before anything runs".
> - §1 (`06-improvements.md:43`) reclassifies the gap as a weekend. §1:52 claims "2007 with or without the drop", but that only checks bar counts: without the post-manifest weekend drop, the gap criterion moves S. §1 lists two departures, and this one is not among them.
> - The reading is mechanically sensible, but it decides 2007 versus 2010 (the 2008 crisis in or out) and whether a mandatory stop applies.
> - **Fix:** put it to the operator as a third departure before any run.
>
> ## Medium
>
> **M1. The spread stand-in is probably below what the rule asked for, and was chosen after seeing the yearly figures** (`holdout.ts:21-22,39-40`; `06-improvements.md:54-56`).
> - Three high-spread years (2007–09) and five low ones make a mixture whose pooled median sits above the median of the yearly medians. The pooled p90 sits well above the median of the yearly p90s; 2008, 2009 and 2011 have p90s of 17 to 26 bp.
> - Other natural stand-ins are dearer: the mean of the yearly medians gives 2.05 bp a side against 1.478.
> - Effect: roughly 0.01–0.02R a trade, against T0 at the margin.
> - **Fix:** have the operator choose: use each year's own median, use a stated conservative stand-in, or re-pull bid and ask only (no returns).
>
> **M2. Nothing checks the replica against the engine on the hold-out.**
> - G1 and G2a are in-sample only. On the hold-out the replica cannot reproduce `force_close` (the daily-loss halt) or post-breach `signal_exit`.
> - `r1-d2.ts:75-98` takes the exit session from `sim.exitIdx` and the price from `t.exit_price`. Misplaced daily marks still pass the identity check at `:112`, because the notional is derived from the P&L (`swap.ts:134`), so the check is close to circular.
> - D1 never asserts that hold-out deployed entries are eligible.
> - **Fix:** in each hold-out script, count G1 and G2a mismatches on the hold-out trades and stop if there are any.
>
> **M3. D2's costs are lopsided on the hold-out.** Comparators pay 0.9 bp a switch, built on the in-sample 0.4 bp spread (`r1-d2.ts:35`, `06-improvements.md:70`). The stack pays 1.478 + 0.5 bp a side. This biases "does not beat BIAS". **Fix:** 1.978 bp on the hold-out.
>
> **M4. The forward test has a branch that cannot be computed** (`06-improvements.md:166`). Nothing defines when "parity explains the gap". "The count restarts" resets the 4-look budget, so the looks are unbounded. **Fix:** define it, e.g. re-score at the backtest's fills: if p ≥ 0.0125 after that, parity explains it. Cap the number of restarts.
>
> **M5. "Edge supported" uses 5% at each of four looks** (`:167`; `r1-forward.ts:118-122`), while the other side is Bonferroni-corrected. The family-wise false-positive rate is about 12–15%. **Fix:** a 1.25% one-sided bound at each look.
>
> **M6. Cases §9 does not cover** (`:199`):
> - a member breach or truncation (C1);
> - the forward test reaching "inconsistent" or "supported" while T0 and D1 point the other way;
> - a bug found after a hold-out run (is a re-run allowed under "one evaluation"?);
> - N2 falling back to the month pool so often that it becomes N1 (there is no threshold).
>
> ## Low
>
> - **L1. The weekend-bar drop is a rule chosen on pre-2015 data.** It is justified (the canonical pins have no such bars) and disclosed, but the operator's rule is absolute, so it needs his explicit yes.
> - **L2. Max drawdown and PF are not "on the fixed $100K path"** (`06-improvements.md:98`). `r1-stats.ts:52-59` sums the engine's compounded dollars, starting from 2006.
> - **L3. Challenge label at the 12-month boundary.** For the 2014 start, h = 2015-01-01 = newEntriesEnd, and `>` at `r1-stats.ts:162` prints "running (phase 1)", not "running (data ends)" as §4:104 says.
> - **L4. The swap overcharges some stagnant exits.** `swap.ts:113-125` falls back to the last bar of the UTC day, which opens at 17:00 New York. Stagnant exits before 17:00 New York pay one extra rollover, three on Wednesday. T0 (this convention) and D1/D6 (the replica's exact exit bar) will disagree on the swap. Conservative for T0.
> - **L5. G2b's coverage is overstated.** §5:116 says eligibility "equals the engine's own entry gating exactly". The converse direction was tested on 2,006 flat bars out of about 29,600 eligible member-bars (`r1-gates.json`).
> - **L6. The manifest holds prices.** It carries OHLC for 29 spike bars (`spikes_listed`), which contradicts `log.md:156` "no returns". There is no rule for possible bad ticks; 2008 has 20. I saw the first two entries, both from May 2006 (before S).
> - **L7. D6 ignores freed capacity** (`r1-d6.ts:54-70`). Trades the member could take after a capped exit are not modelled, which biases towards dropping D6. This should be disclosed.
> - **L8. The forward reference is not like-for-like.**
>   - The reference uses nominal R (lot rounding, median ratio 0.985); paper R uses the actual risk.
>   - The paper mix is 16 of 25 trades Outside Bar and Engulfing25, and only 2 ARB.
>   - Some paper trades ran under the live time filter, which the backtest does not model (snapshot `time_filter.enabled: true`).
>   - Any of these can produce "inconsistent" for reasons other than parity.
>
> ## Checked and consistent
> - Statistics, seeds and windows for T0, D1 and D2.
> - Session and rollover assignment in D2: `sessionOf`, swap on the session before the 17:00 rollover, comparators charged only when long through it.
> - D6's cap bar and its swap cut-off (it excludes the rollover at the cap).
> - The notional and commission units in `swap.ts`.
> - Grouping the 25 paper trades gives 18 bets.
> - The spread arithmetic: 2.956 / 2 = 1.478 a side, 9.01 / 2 = 4.506.
> - `isWeekendBar`'s windows. D close-stamping after the weekend drop matches the canonical convention.
>
> ## What I ran
> - `make typecheck`: `pnpm exec tsc --noEmit -p tsconfig.json`, which covers `review/**`, exited 0 with no errors.
> - Reads: the listed scripts and libraries, `06-improvements.md`, `log.md` §2026-12-14, `r1-gates.json`, the manifest (H4 and D summaries, H4 years, intraweek gaps), the rules snapshot, the paper record, the canonical pin manifests, and the engine halt code.
> - I confirmed the S rules were committed in `684d828` at 17:28:04, before the 17:29 pull.
>
> ## What I did not check
> - I did not run `r1-gates.ts`: `pnpm exec tsx` is not on my allowlist, and it rewrites `r1-gates.json`. G1–G3 are therefore not reproduced.
> - I did not check whether any in-sample member ever came near the 10% floor.
> - I did not compare the replica's spread-proxy copy line by line against the engine's `hasWideSpreadProxy`.
> - I did not check `fetch-holdout-pins.ts`, the FTMO commission figure, the D warm-up count after the drop, the paper record against the database, or the H1/M30 files.
> - No hold-out or locked2 price file was opened, and no r1 test script was run.

### Responses

| Finding | Response |
|---|---|
| C1 | **Decided by the operator** (§0 decision 2): the stop is off on the hold-out, and each member's crossing is reported from its equity path. The proposal is the reviewer's: `max_drawdown: 0` on the hold-out. It never fired in-sample (G1 matched all 862 exit reasons and none is `signal_exit`), so in-sample results are unaffected. Every hold-out run asserts no `signal_exit`, lists any `force_close` (more than five stops it), and reports each member's last entry and the warm-up trades before S (`lib/r1-checks.ts`) |
| C2 | **Fixed.** D1 draws one bar per bet, shared by its siblings, from their joint pool (§5; `r1-d1.ts`) |
| H1 | **Decided by the operator** (decision 1): the weekend drop is approved, so S = 2007. On the cleaned bars, the rule as written gives 2007 with no reading (ledger H0c); without the drop it gives 2010 and the "too short" stop |
| M1 | **Decided by the operator** (decision 3): neither option as the headline. The headline carries the in-sample cost model; each entry year's own spread enters the two reported cases (`lib/holdout.ts postHocSpreadBps`, `lib/swap.ts applySpread`) |
| M2 | **Fixed.** The hold-out mechanics checks run in T0, D1 and D2 before anything is computed; a failure stops the script |
| M3 | **Fixed**, then overtaken by decision 3: the stack pays the in-sample 0.4 bp on the hold-out too, so the comparators pay 0.9 bp a switch in both periods |
| M4 | Definition and a single restart (§8), **approved by the operator** (decision 4) |
| M5 | **Fixed.** One-sided 1.25% at each look (`r1-forward.ts`) |
| M6 | Handling for each case (§9), **approved by the operator with amendments** (decision 4, §0) |
| L1 | **Approved by the operator** (decision 1) |
| L2 | **Fixed.** Profit factor and drawdown on the fixed-risk path (`lib/r1-stats.ts`) |
| L3 | **Fixed.** `>=` at the boundary |
| L4 | **Fixed.** The swap uses the engine's exact exit bar, the replica's where it reproduces the engine's exit (`lib/swap.ts`, `r1-t0.ts`; in D2 too since the amendments of 14 December) |
| L5 | **Fixed** in the wording of §3 |
| L6 | **Corrected** in §10 |
| L7 | **Disclosed** in §7 |
| L8 | **Disclosed** in §8 |

## Appendix B — the second skeptical reviewer's findings, verbatim (14 December, on `git diff 84e7892 f460d16 -- review/`)

> **Verdict: run.** I found no Critical or High issues. There is one Medium (M1, a one-line fix to the mechanics check), and I recommend fixing it before the run because the hold-out runs only once. The rest are Low.
>
> **Incident to record in the hold-out ledger.** During this pass, one `git grep` ran without excluding `review/data/`. It matched inside the single-line pin files. About 2 KB of output reached my context: the manifest header of `xau-usd-d-pinned-holdout-pre2015.json` and its first roughly eight daily bars (2006-03-19 to 2006-03-27, all before S). The whole match output, about 18.8 MB, was written by the tool to the reviewing session's tool-output store, outside the repository. That output probably holds hold-out and locked2 pin contents. I did not open it. It should be deleted and the read entered in §10. It affected nothing below.
>
> ### Critical
> None.
>
> ### High
> None.
>
> ### Medium
>
> **M1. The force_close exemption can let a real engine/replica divergence through the hold-out mechanics checks.**
> - **Where:** `review/scripts/lib/r1-checks.ts:101-107` (with `engineExitBar`, `:34-48`).
> - **What the check does:** for a `force_close` it only requires that some bar on the exit day has a close, with exit slippage, equal to the exit price. It never compares that bar with the replica's own exit.
> - **Why that matters:** the engine handles exits at each timestamp first (`portfolio-backtest.ts:1284-1296`) and only then applies the portfolio-halt force-close (`:1347-1365`). So a consistent replica must exit strictly after the force-close bar `j`, or not at all.
> - **Failure scenario:** suppose the engine's stop on the hold-out differs from the replica's.
>   - The replica exits the trade by stop at bar `j-2`.
>   - The engine keeps the trade open, and a sibling gap-through on a spike bar then triggers the portfolio halt at `j`.
>   - The check passes, and the trade is listed as an ordinary force-close.
>   - T0's headline, D2's stack and the ">5" count all treat it as an engine path effect, when it is a mechanics divergence.
>   - The "second way" then moves the exit earlier, which is not what "to its own exit" is meant to model.
> - **Bound on the damage:** at most five trades are affected, and a change of outcome is still caught by the exit-3 stop. So no decision flips, but the check is weaker than §0 says.
> - **Fix:** in the force_close branch, also count a mismatch when `s !== null && j !== null && s.exitIdx <= j`, and push the trade to `examples`.
>
> ### Low
>
> **L1. The two reported cases are not equal to "running with that spread".**
> - **Where:** `review/scripts/lib/swap.ts:171-175` claims they are; `06-improvements.md:119` discloses only that "the loss halts" see pre-spread P&L.
> - **What the code does:** the "as it was" and "harsher" runs use engine spread 0 and charge each year's spread after the run.
> - **Engine logic that reads P&L:** in the true run, several pieces of engine state depend on each trade's P&L, so they would change:
>   - the one-bar re-entry cooldown, set on `pnl < 0` (`portfolio-backtest.ts:424,453`);
>   - the R-aware loss streak behind `consecutive_loss_daily_halt: 2` (`prop-firm-backtest.ts:215-245,287-290`);
>   - the daily-loss halt and the portfolio halt;
>   - compounded size.
> - **Scenario:** in "harsher", 2008 is charged 12.84 bp a side, about 0.15–0.25R at a 1–1.5% stop.
>   - A trade at +0.1R at spread 0 is a win, so no cooldown follows. Charged after the run, it is a loss, which in a true run would have blocked an entry on the next bar.
>   - A trade at −0.05R is a micro-loss that does not count towards the streak. Charged after the run, it becomes about −0.3R, which counts towards the two-loss soft halt.
> - **Effect:** the trade lists can differ slightly. These cases decide nothing.
> - **Fix:** name the cooldown and the streak in §2 and in the `applySpread` comment. Report how many trades change sign or cross 0.25R under the after-run charge.
>
> **L2. The "second way" keeps trades the member could not have taken.** (`review/scripts/r1-t0.ts:99-121`)
> - The re-scored trade is held to the replica's exit. The member's later trades in the engine list are kept, even though `max_positions: 1` on all five members means it could not have held both.
> - This is what the operator specified, but §4 should say so.
>
> **L3. A force-closed trade the replica cannot close crashes the scripts instead of using the specified stop.**
> - **Where:** `r1-t0.ts:109-111`, `r1-d1.ts:118-121`.
> - If the replica finds no exit before 2015-04-01, both scripts throw and exit 1 without writing results. In T0 this happens even when the trade belongs to a non-deciding case, so the headline is never written either.
> - This fails closed, but it is not the specified "stop and ask" with the list.
> - **Fix:** in `holdoutChecks`, treat a force_close with `s === null` as a check failure. That path writes the checks and exits 2.
>
> **L4. The T0 stop applies to all four runs, not just the headline.** (`r1-t0.ts:60-71`)
> - The ">5 force_closes" rule and the mismatch rules are applied to all four runs ($100K headline, "as it was", "harsher", and $50K headline).
> - A stop can therefore come from a case that decides nothing. This is conservative.
> - §4:160 should say which runs count.
>
> **L5. The force-close exit bar is found by the first matching close.** (`r1-checks.ts:38-45`)
> - `engineExitBar` returns the first bar on the exit day whose close matches to 1e-6, about $0.001.
> - If two bars after entry on that day have identical closes (flat bars exist in the pull), the earlier bar is returned. The swap, D2's exit session and the spike exclusion would then use the wrong bar.
> - **Fix:** count the matches and fail the check if there is more than one.
>
> **L6. The in-window spike count can include bars that cannot be excluded.** (`r1-t0.ts:151`)
> - `spike_bars_in_holdout_window` counts listed spike bars by date. A spike that was a weekend bar is dropped on load, so it can never match a trade.
> - **Fix:** report how many listed spike bars are actually present in `h4`.
>
> **L7. Two D1 claims in §5 overstate the code.**
> - **"Every placement is checked"** (`06-improvements.md:196`): the split-fallback path (`r1-d1.ts:166-181`) asserts no invariant. It is correct by construction, but it is not checked.
> - **"Its mean varies as much as the deployed mean would under the null"** (`:188`) is not exact:
>   - The placebo lets one member's trades overlap in time. Deployed trades cannot overlap, because `max_positions` is 1.
>   - The placebo lets disjoint bets land on the same bar. Deployed bets by definition do not.
>   - Both effects widen the null, which is conservative.
>   - The split fallback goes the other way: it breaks sibling correlation and narrows the null.
> - **Fix:** reword both claims.
>
> **L8. N1 has no limit on its own fallbacks.** (`r1-d1.ts:189-231`)
> - When N2 is degenerate, a pass also needs N1. N1's own split-sibling share, which leans towards passing, has no rule; it is only reported.
> - **Fix:** state that N1's split share is read beside its p-value, or cap it the same way as N2.
>
> **L9. D2's successful output omits its checks.** D2 runs `holdoutChecks` but writes them only on failure; its successful output (`r1-d2.ts`, `out = { in_sample, holdout, generated_at }`) leaves them out. D1 and T0 include theirs.
>
> **L10. The force_close source is misdescribed in two places.**
> - `r1-checks.ts:7` and §4:157 attribute force_closes to "the engine's daily-loss or portfolio halt".
> - With `max_positions: 1` on all five members, the daily-loss halt only fires after the member's single position has closed (`portfolio-backtest.ts:1298-1316`). On these rules, every force_close comes from the portfolio halt.
> - That halt reads the siblings' solo-run P&L (`harness.ts:139-149`), which matters when reading the list.
>
> **L11. The evidence for the new helpers is weaker than §0 suggests.** (§0, `06-improvements.md:52`)
> - "Equals the replica's in all" is circular: `engineExitBar` returns the replica's exit bar whenever the replica matches, so the only real evidence there is G1.
> - The evidence for the force-close path (200 synthetic cases) came from a scratch script that was not kept.
>
> **L12. A log entry is out of order.** In `review/log.md:179-189`, the new entries were inserted above the earlier H0 bullet "The pull asks for price=MBA", which now reads as coming after the reviewer's pass.
>
> ### Checked and consistent
> - **The operator's decisions:**
>   - Decision 1: `isWeekendBar` drops Friday 17:00 to Sunday <17:00 New York on H4 and D, and S = 2007-01-01.
>   - Decision 2: `holdoutMembers` sets `max_drawdown: 0`. `max_drawdown` is read only in `enforcePropFirm`, so 0 disables it, and the kill switch is already 0 in the snapshot.
>   - Decision 3, headline: engine 0.4 bp, 0.5 bp slippage, no commission, swap A, with the snapshot's costs asserted first.
>   - Decision 3, "as it was": engine spread 0, each entry year's half-median charged after the run, swap C_low.
>   - Decision 3, "harsher": each entry year's half-p90 after the run, 0.0014% commission a side in the engine, swap A.
>   - The yearly arrays match the manifest's H4 `spread_close_*` figures, and the §2 half-spread table is right.
>   - D1 and D2 use the headline costs; the comparators pay 0.9 bp a switch in both periods.
> - **Engine fee arithmetic:** the after-run spread, `swapRows`' notional and the second way's fee all match `closeSimPosition` (`prop-firm-backtest.ts:127-143`).
> - **T0 outcomes:**
>   - `t0Outcome` behaves as specified at its edges: strictly > 0 passes, mean ≤ 0 fails, otherwise inconclusive.
>   - A percentile bootstrap cannot give a bound above 0 with a mean ≤ 0, so the categories do not overlap.
>   - The count and the power are given beside the outcome.
>   - The first-paragraph fields cover both readings in §13.
> - **The second way:**
>   - Notional comes from P&L, with the sizing fallback.
>   - The fee includes the case's commission.
>   - The re-scored trade matches the replica, so the swap runs to the new exit bar.
>   - Trades are re-sorted by exit for the bootstrap.
>   - Exit 2 (more than five force_closes) and exit 3 (outcomes disagree) are both reachable, and exit 3 is taken only after the results are written.
> - **Spike exclusion:**
>   - The list is read and only counts are written.
>   - 29 of 29 listed dates are in the bars' ISO open format; I checked this with a boolean jq test, no value printed. They are bar opens (`fetch-holdout-pins.ts:191`).
>   - None of the error messages include a date.
> - **Drawdown crossing:** it uses the engine's own measure: static, realised, member equity from capital, checked after each close. With `max_positions: 1`, sorting a member's trades by exit then entry gives the true close order.
> - **D1 sampling:**
>   - Each draw places one bar per bet from the joint pool: eligible for every member and unused by any of them, month-matched, and slot-matched by New York opening hour in N2.
>   - H4 bars are New York-aligned in both periods, so there are six fixed slots.
>   - The deployed bar is always in its own joint pool, so a fallback needs depletion.
>   - Deployed and placebo trades are scored by the same `score` closure: same rules, the replica, swap A, the period's costs. A force-closed deployed trade is re-scored by the replica too.
>   - The trade count is asserted on every draw.
>   - p = (1 + #≥)/2001.
>   - Pass rule: `pN2 < 0.05 && (!degenerate || pN1 < 0.05)`, where degenerate means the share of trades not slot-matched (including those that split) is above 0.1, matching §13.
>   - The RNG order is deterministic: bets come in union exit order, the pools are index-ordered, and N1 runs before N2 on one stream.
> - **D2:** exits are placed at `engineExitBar`, and the swap is charged to that bar in both periods. New York-aligned bars never straddle the 17:00 session boundary.
> - **Other changes:** in `r1-stats`, profit factor and drawdown are on the fixed-risk path and the challenge boundary uses `>=`. `r1-forward` uses `ci_level 0.975`, whose lower end is the one-sided 1.25% bound.
> - **Order and scope:** the hold-out checks run before any statistic in T0, D1 and D2. The diff touches only `review/`.
>
> ### What I ran
> - `git diff/show/log` over `84e7892..f460d16`.
> - `make typecheck`: `tsc --noEmit -p tsconfig.json`, which covers `review/**`; no errors.
> - `make lint`: "✖ 166 problems (0 errors, 166 warnings)".
> - jq reads of:
>   - the manifest's summaries: field names, per-year spread and spike counts, H4 `open_alignment` and first/last bar, and a boolean format test on the spike dates;
>   - the snapshot's `prop_firm` and `max_positions`;
>   - `r1-gates.json` inputs.
> - Reads of the engine code: `closeSimPosition`, `enforcePropFirm`, the force-close and halt paths, and the bootstrap.
> - The accidental `git grep` exposure described at the top.
>
> ### What I did not check
> - I ran no `r1-*` script and no `make test` or `make backtest` (`src/` is unchanged). G1–G3 and the scratch helper check are not reproduced.
> - Positions still open at `runThrough`: the engine drops them silently, and the checks do not count them. This predates the diff.
> - `hasPortfolioHaltBreach` in detail; `zoneOffsetMinutes` at DST edges; the FTMO commission figure; the fed funds pin.
> - `r1-d6.ts`, and `r1-forward.ts` beyond the diff.

### Responses

| Finding | Response |
|---|---|
| Incident | **Entered in the ledger** (§10, H0d). The tool output was deleted unopened at about 22:42 UTC; only its size (19.7 MB) and time (22:35) were checked first. The 2 KB the reviewer saw are 2006 bars, before S |
| M1 | **Fixed.** A force-close passes the checks only if the replica, from the same entry, exits strictly after its located bar (`lib/r1-checks.ts` `forceCloseConsistent`); otherwise it is a mismatch with an example. Tested on synthetic cases (`r1-helper-check.ts`): 862 of 862 placed at the replica's exit bar are flagged |
| L1 | **Disclosed** in §2 and the `applySpread` comment. T0 now reports, for both cases, how many trades the after-run charge turns from a win into a loss, and how many losses it pushes past the 0.25R line |
| L2 | **Disclosed** in §4 |
| L3 | **Fixed.** A force-close the replica cannot close is a check failure: the script writes its checks and exits 2 |
| L4 | **Disclosed** in §4: all four runs count, which is conservative |
| L5 | **Fixed.** `engineExitBar` requires exactly one matching bar; none or several is a check failure |
| L6 | **Fixed.** T0 reports the listed spike bars in the window and how many of them are in the bars |
| L7 | **Fixed.** An assertion was added on the split path, and §5's claim about the null's spread is reworded |
| L8 | **Disclosed** in §5: when a pass rests on N1, its split share is reported with it |
| L9 | **Fixed.** D2's output carries its checks |
| L10 | **Fixed** in `lib/r1-checks.ts` and §4 |
| L11 | **Fixed.** The helper check is kept as `review/scripts/r1-helper-check.ts`, extended to the force-close rule above, and §0 says where the real evidence is |
| L12 | **Fixed.** The bullet is moved up to the pull it belongs to |

These fixes followed a "run" verdict. By the operator's rule (no Critical or High: run), they had no further review.
