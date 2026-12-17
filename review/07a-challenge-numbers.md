# 07a — The FTMO challenge in numbers

**Date:** 2026-12-15 · **What it is:** analysis by simulation only, with no market data. It is not a recommendation to buy anything.
**Reproduce:** `pnpm exec tsx review/scripts/07a-challenge-sim.ts` → `review/results/07a-challenge.json` (seed 20261215, 2,000 runs a row, 192 rows; about 40 seconds).

**The goal, as the operator put it:** the most return in the least time, on FTMO. This file turns it into three things:
- FTMO's rules as they read today (§1);
- what a rule of a given quality can expect from a challenge (§2);
- the smallest edge that is both worth trading and provable on a forward test, which becomes research's pass line (§3).

---

## 1. FTMO's 2-Step Swing rules, read on 15 December 2026

Every value was read on an official FTMO page or document on 15 December 2026. Third-party pages were used only to find the official ones. Where a page is built by JavaScript, the value was read from the data the page loads, and the "How read" column says so.

**17 December:** every read in this table was made by fetch, by the audit and its agents, so it is automated under FTMO's terms 9.4.6 as 07b reads them.
- The values are **unverified** until the operator reads them by hand, or captures them from the platform.
- 07b lists the one page to read and the January capture.
- The "Symbols data" rows came from the pin, whose raw file is deleted.

| Rule | Value | Source | How read | Differs from the repo |
|---|---|---|---|---|
| Profit target | Phase 1 (Challenge): +10% of the initial balance. Phase 2 (Verification): +5%. Met when the balance is above the target with all positions closed. No target on the funded account | https://ftmo.com/en/trading-objectives/ (2-Step tab) | page | no |
| Maximum daily loss | Equity (balance, open P&L, swaps, commissions) must stay above the **balance at 00:00 Prague time (CE(S)T)** less 5% of the initial balance. Reset daily at Prague midnight. Floating losses, swap and commission all count. There is one limit, not "the higher of balance and equity" | trading-objectives; Prague wording in https://ftmo.com/en/blog/trading-updates/trading-update-22-oct-2026/ | page | **yes**: the `ftmo-rules` skill speaks of the day's P&L and "two boundaries"; 02a §5 mentions "the higher of balance and equity"; the simulators use a UTC day |
| Maximum loss | A fixed floor at the initial balance less 10% | trading-objectives | page | no |
| Minimum trading days | 4 in each phase, not necessarily consecutive. A trading day is a Prague calendar day on which a position is **opened**. None on the funded account | trading-objectives; https://ftmo.com/en/faq/how-long-does-it-take-to-become-an-ftmo-trader/ | page | the repo has 4 but no definition |
| Time limit | None in either phase | the FAQ above; https://ftmo.com/en/comparison-table/ | page | no |
| Inactivity | A phase must be started (first trade) within 30 days of being made available (terms 5.8.4). FTMO may terminate after 30 days with no new trade, or after a loss of 8% to 10% held more than 30 days (terms 13.2.3) | Terms and Conditions, "last updated on 1 November 2026", linked from https://ftmo.com/en/terms-and-conditions/ | PDF | **yes**: missing from the repo |
| Fee ($ account sizes, priced in euros) | $10K €89; $25K €250; $50K €345; $100K €540 (a promotion shows €439); $200K €1,080. No separate Swing price was found | https://ftmo.com/en/ and /en/2-step-challenge/ (price data in the page); "€" from /en/comparison-table/ | page data | not in the repo |
| Refund | The 2-Step fee is refunded when the first Reward withdrawal is requested | https://ftmo.com/en/faq/is-the-entry-fee-refunded/ | page | not in the repo |
| Profit split | 80% on the funded account; 90% with the Scaling Plan or the Premium programme | https://ftmo.com/en/faq/how-do-i-withdraw-my-profits/ | page | the repo has "80%, 90% with scaling" |
| Payout timing | A Reward can be requested on the 14th day after the account's first trade, or any day after, with all positions closed. Review 1–2 business days, payment about 1–2 more. A new account is issued after each Reward on Swing. Minimum $20 by bank or card ($50 crypto). No fixed cycle is stated | the withdrawal FAQ above | page | **yes**: the repo says "every 14 days" |
| Leverage on Swing | 1:30 base. **Gold (XAU/USD) 1:15 since 1 February 2026.** Other metals 1:15; FX majors 1:30, some crosses 1:20; US500, US100, US30, GER40 and US oil 1:15; some indices 1:9; crypto and stocks 1:1 | https://ftmo.com/wp-json/ftmo/symbols (the Symbols page's data); https://ftmo.com/en/blog/trading-updates/trading-update-2-feb-2026/ | page data | **yes**: the repo says metals 1:9 |
| News and weekends | The Swing account and both evaluation phases may trade news and hold over weekends, "provided that" the forbidden practices are avoided | https://ftmo.com/en/faq/can-i-trade-news/; /en/faq/can-i-hold-positions-overnight-or-over-the-weekend/ | page | no |
| Consistency or Best Day rule | **None on the 2-Step**, including its funded account; these apply to 1-Step and Instant only | https://ftmo.com/en/faq/how-does-your-consistency-rule-work/ | page | **yes**: the `ftmo-rules` skill says a funded "Best Day" review exists |
| Scaling Plan | +25% of account size every 4 months, given 10% net profit and 2 Rewards in those 4 months; 90% split; up to $2M | https://ftmo.com/en/reward-growth-and-scaling-plan/ | page | the repo has only "90% with scaling" |
| Maximum allocation | $400,000 per trader or strategy across all accounts before scaling ($600K Prime, $1M Supreme) | https://ftmo.com/en/faq/how-many-accounts-can-i-have/; terms 5.8.5(c) | page, PDF | not in the repo's two FTMO files |
| Server time | MT4/MT5 at UTC+2, plus one hour on the **US** daylight-saving calendar. Swaps and daily reports at 00:00 platform time | https://ftmo.com/en/faq/what-are-the-account-specifications/; 2026 trading updates | page | no (02a matches) |
| Gold's hours | Monday to Friday 01:05 to 23:50 platform time: a 75-minute daily break and a weekend from Friday 23:50 to Monday 01:05. Holiday hours come in trading notices | the Symbols data | page data | no |
| Gold's costs today | Commission 0.0014% of volume. Swap −85 points long, −27 points short (FTMO says it changes regularly). Contract 100 oz; at most 100 lots a trade | the Symbols data | page data | **yes**: 02a uses −58.41 and −4.2, read on 18 November |

**The clause on prohibited practices.** It is at https://ftmo.com/en/forbidden-trading-practices/ (last modified 2 November 2026). Its key sentence is short: "When performing simulated trading, you must not:". The page then lists eight practices. They are paraphrased here, not reproduced, because the page is FTMO's copyright:
1. Exploiting errors in the service, such as wrong prices, delayed or external feeds, knowingly or not.
2. Manipulative trading across connected accounts or firms. Opposite positions on a single account are allowed.
3. Trades against the terms of FTMO or the platform.
4. Software, AI or high-speed tools that manipulate or give an unfair advantage.
5. **"Gap trading."** That is either of:
   - opening trades when major news, macro events or company reports are scheduled; or
   - opening trades in the two hours before a market closes for two hours or more.
6. Trades that do not reflect real markets: over-leverage, over-exposure, one-sided bets, and **"account rolling"** (buying accounts and blowing them one after another).
7. Robots that make more than 2,000 server requests a day.
8. Splitting trades to get around Best Day or Consistency rules (1-Step and Instant only).

The same page has risk-management rules: avoid sizes or numbers of positions far from your usual, and cumulative exposure on one symbol or correlated symbols. FTMO may cap "Risk per Trade Idea" at a level it does not publish. **Algorithmic trading is allowed** (https://ftmo.com/en/faq/which-instruments-can-i-trade-and-what-strategies-am-i-allowed-to-use/).

**What could catch a deterministic gold rule.**
- **Gap trading, second limb:** any entry on a Friday after about 14:50 New York (16:50 close), or in the two hours before a holiday close. The engine must refuse these (07 R2.6).
- **Gap trading, first limb:** opening trades while news is scheduled. Read literally it conflicts with the Swing account's "no restrictions on news". It is left to FTMO's discretion and not defined. I read it as a risk, not a rule, and the bench does not enforce it (07 §12).
- **Cumulative exposure:** several rules entering gold the same way on the same bar may be read as one trade idea.
- **Account rolling:** this matters for §2's re-buy policy at high risk.
- **Inactivity:** a rule trading fewer than one trade in 30 days.

**Not read from an official page.** The operator may wish to read these:
- whether Swing costs the same as Standard (inferred from the single price list);
- the currency label in the price data (€ taken from page text);
- the funded account's own terms (no public copy found);
- a fixed payout cycle (none stated);
- the Scaling Plan's growth table (built by JavaScript);
- a number for "Risk per Trade Idea";
- whether gap-trading's news limb means the release minute or the day;
- gold's triple-swap weekday;
- the symbol specifications of FTMO's other markets beyond leverage.

**2026 changes found along the way:**
- gold leverage on Swing went from 1:9 to 1:15 (1 February);
- platform daylight-saving switches on 8 March and 1 November;
- the 1-Step Challenge (February) and the Instant account (12 October) were introduced;
- "Normal" accounts are now "Standard";
- the terms were updated on 1 November.

---

## 2. What a rule can expect from a challenge

### The model

A rule is four numbers:
- its mean R after all costs (μ);
- the spread of R (σ);
- its trades a month;
- its risk per trade, as a % of the initial balance.

**Each trade's R** is drawn from the two-point distribution with that mean and spread: a loss of exactly 1R, or a win of W R with probability p. Here p = (μ+1)² / ((μ+1)² + σ²), and W = (μ+1)/p − 1. That is the shape of a stop-and-target rule:
- σ = 1.0 is close to a 1:1 rule;
- σ = 1.75 is close to the five's 3R target (their σ was 1.74).

**The account and the rules** are $100K, with §1's rules:
- the daily loss from the Prague-midnight balance, and the 10% floor;
- 4 trading days a phase, and no time limit;
- 80% of the profit;
- a Reward on the first day from the 14th with at least $20 of profit, then a new account;
- the fee refunded with the first Reward.

**The simplifications,** each an assumption, not a reading:
- every trade opens and closes on one trading day: an intraday rule, with no swap or floating loss across midnight;
- the stop holds, with no gap through it;
- risk is a % of the initial balance;
- 21.75 weekdays a month, with trades a Poisson count per weekday;
- reviews take 2 business days after phase 1, and 9 after phase 2 (review, KYC and contract);
- after any failure, a new challenge is bought the next business day ("with re-buys"), one account at a time;
- no Scaling Plan;
- the fee is €540, at 1.15 dollars per euro (assumed; $621).

**The rows with σ = 1.0** are below. The full grid also has 5 trades a month, risk 0.25% and 2%, and σ = 1.75; it is all in the JSON.

**Reading the columns:**
- "P1", "P2 \| P1" and "Funded" are for the first attempt.
- "Months" is the first attempt's median months to funded, among those funded within 24 months.
- "Funded ≤ 12 m" includes re-buys.
- "Net" is payouts less fees, in dollars, averaged over runs.
- "Net > 0" is the share of runs with a positive 24-month net.

### σ = 1.0 (a 1:1-shaped rule)

| μ (R) | Trades a month | Risk | P1 | P2 \| P1 | Funded | Months | Funded ≤ 12 m | Challenges bought in 24 m | Net 12 m ($) | Net 24 m ($) | Net > 0 at 24 m |
|---|---|---|---|---|---|---|---|---|---|---|---|
| **0 (no edge)** | 15 | 0.5% | 26% | 37% | 9% | 16 | 2% | 1.37 | −683 | −568 | 8% |
| **0** | 15 | 1% | 47% | 64% | 30% | 8.8 | 26% | 2.79 | −11 | 1,984 | 41% |
| **0** | 25 | 0.5% | 40% | 52% | 21% | 14.2 | 7% | 1.68 | −617 | 15 | 20% |
| **0** | 25 | 1% | 46% | 65% | 30% | 5.5 | 45% | 4.15 | 829 | 4,206 | 53% |
| **0** | 40 | 0.5% | 45% | 58% | 26% | 11 | 16% | 2.21 | −376 | 642 | 28% |
| **0** | 40 | 1% | 46% | 64% | 29% | 3.5 | 65% | 6.26 | 2,141 | 6,372 | 63% |
| 0.05 | 15 | 0.5% | 61% | 60% | 37% | 15.9 | 9% | 1.11 | −455 | 924 | 32% |
| 0.05 | 15 | 1% | 73% | 81% | 59% | 7.7 | 51% | 2.05 | 2,124 | 8,523 | 74% |
| 0.05 | 25 | 0.5% | 78% | 78% | 61% | 12.7 | 27% | 1.24 | 283 | 4,201 | 59% |
| 0.05 | 25 | 1% | 77% | 83% | 64% | 5 | 75% | 2.78 | 5,887 | 17,091 | 88% |
| 0.05 | 40 | 0.5% | 87% | 87% | 76% | 9.5 | 50% | 1.44 | 1,963 | 9,675 | 80% |
| 0.05 | 40 | 1% | 72% | 83% | 60% | 3 | 89% | 4 | 11,245 | 27,796 | 95% |
| 0.10 | 15 | 0.5% | 88% | 80% | 70% | 15 | 19% | 1.03 | −167 | 4,006 | 65% |
| 0.10 | 15 | 1% | 89% | 92% | 82% | 6.7 | 71% | 1.62 | 5,040 | 18,139 | 92% |
| 0.10 | 25 | 0.5% | 97% | 95% | 92% | 10.2 | 56% | 1.07 | 2,080 | 12,592 | 91% |
| 0.10 | 25 | 1% | 90% | 92% | 83% | 4.1 | 91% | 2.02 | 13,061 | 35,129 | 98% |
| 0.10 | 40 | 0.5% | 98% | 99% | 97% | 6.7 | 84% | 1.15 | 7,267 | 25,787 | 99% |
| 0.10 | 40 | 1% | 88% | 90% | 79% | 2.6 | 98% | 2.75 | 24,391 | 58,405 | 100% |
| 0.15 | 15 | 0.5% | 98% | 94% | 92% | 12.5 | 41% | 1.01 | 856 | 9,493 | 89% |
| 0.15 | 15 | 1% | 96% | 97% | 93% | 5.6 | 88% | 1.36 | 9,603 | 29,893 | 99% |
| 0.15 | 25 | 0.5% | 100% | 100% | 99% | 7.8 | 82% | 1.02 | 5,515 | 22,839 | 100% |
| 0.15 | 25 | 1% | 96% | 96% | 92% | 3.4 | 98% | 1.62 | 21,608 | 55,464 | 100% |
| 0.15 | 40 | 0.5% | 100% | 100% | 100% | 4.9 | 98% | 1.04 | 14,989 | 43,822 | 100% |
| 0.15 | 40 | 1% | 94% | 96% | 90% | 2.2 | 100% | 2.09 | 40,229 | 93,592 | 100% |
| 0.20 | 15 | 0.5% | 100% | 99% | 99% | 9.8 | 66% | 1 | 2,507 | 16,032 | 99% |
| 0.20 | 15 | 1% | 99% | 98% | 97% | 4.6 | 96% | 1.2 | 15,323 | 43,766 | 100% |
| 0.20 | 25 | 0.5% | 100% | 100% | 100% | 5.8 | 96% | 1 | 10,677 | 34,751 | 100% |
| 0.20 | 25 | 1% | 98% | 99% | 97% | 2.8 | 100% | 1.31 | 32,252 | 79,126 | 100% |
| 0.20 | 40 | 0.5% | 100% | 100% | 100% | 3.7 | 100% | 1 | 23,661 | 62,230 | 100% |
| 0.20 | 40 | 1% | 97% | 98% | 96% | 1.8 | 100% | 1.63 | 58,007 | 131,844 | 100% |
| 0.30 | 15 | 0.5% | 100% | 100% | 100% | 6.7 | 95% | 1 | 8,164 | 29,722 | 100% |
| 0.30 | 15 | 1% | 100% | 100% | 99% | 3.3 | 100% | 1.05 | 27,940 | 71,140 | 100% |
| 0.30 | 25 | 0.5% | 100% | 100% | 100% | 4 | 100% | 1 | 21,410 | 57,586 | 100% |
| 0.30 | 25 | 1% | 100% | 100% | 99% | 2 | 100% | 1.08 | 54,919 | 127,116 | 100% |
| 0.30 | 40 | 0.5% | 100% | 100% | 100% | 2.4 | 100% | 1 | 41,737 | 99,595 | 100% |
| 0.30 | 40 | 1% | 99% | 99% | 99% | 1.2 | 100% | 1.23 | 94,291 | 208,616 | 100% |

### σ = 1.75 (a 3R-target-shaped rule, like the five), at 1% risk

| μ (R) | Trades a month | Funded, first attempt | Months | Funded ≤ 12 m | Challenges bought in 24 m | Net 24 m ($) | Net > 0 at 24 m |
|---|---|---|---|---|---|---|---|
| **0** | 5 | 29% | 8.6 | 25% | 2.66 | 1,687 | 37% |
| **0** | 15 | 30% | 3.3 | 64% | 6 | 7,691 | 65% |
| **0** | 25 | 28% | 1.9 | 80% | 9.29 | 12,306 | 74% |
| **0** | 40 | 24% | 1.2 | 91% | 15.55 | 13,874 | 73% |
| 0.10 | 15 | 49% | 3.3 | 82% | 4.68 | 19,676 | 88% |
| 0.10 | 25 | 47% | 2 | 94% | 6.97 | 33,654 | 95% |
| 0.15 | 15 | 60% | 3.3 | 89% | 3.97 | 29,365 | 96% |
| 0.15 | 25 | 57% | 1.9 | 97% | 5.87 | 49,622 | 98% |
| 0.30 | 5 | 81% | 7.9 | 64% | 1.57 | 15,961 | 88% |
| 0.30 | 25 | 80% | 1.6 | 100% | 3.54 | 110,694 | 100% |

### What the tables say

1. **Luck is large, and it pays.**
   - A rule with no edge, at 1% risk and 25 trades a month, is funded on its first attempt 30% of the time. On average it ends 24 months **ahead** by $4,206 on one $100K account, after buying 4.15 challenges.
   - At σ = 1.75 the same is +$12,306 after 9.29 challenges.
   - The reason is FTMO's shape. A funded account can lose at most 10% before it ends, while every gain above $20 is paid out and the account starts again. A zero-edge rule is worth about 8% of the account to the trader over its life, plus the refund, by the arithmetic of a fair game stopped at the floor.
   - **So payouts, passes and months to funded are not evidence of an edge.** Only registered out-of-sample evidence is (§3, revised 16 December).
   - The high-risk version of this, buying and blowing accounts one after another, is what FTMO forbids as "account rolling" (§1, practice 6). At 2% risk the no-edge rule buys from 3.4 challenges in 24 months (5 trades a month) to 27 (40 a month) (JSON).
2. **Below about 0.05R, risk decides the result, not the rule.**
   - At 0.5% risk a no-edge rule is rarely funded and loses its fee.
   - At 1% it is funded on the first attempt about 30% of the time.
   - At 2% it is funded on the first attempt 16% to 28% of the time and lives on re-buys.
3. **An edge pays for itself quickly once it is there.**
   - At μ = 0.10, 25 trades a month and 1% risk: 83% funded on the first attempt, in a median of 4.1 months, and +$35,129 in 24 months.
   - At μ = 0.15: 92%, 3.4 months, +$55,464.
   - Trades a month matter as much as μ: at 40 a month, μ = 0.10 matches μ = 0.15 at 25.
4. **1% risk is faster than 0.5% at every μ in the table, and ends 24 months further ahead,** but it costs first-attempt passes. For example, at μ = 0.10:
   - 83% against 92% at 25 trades a month;
   - 79% against 97% at 40.

   Re-buys make the difference up within the 24 months. The rows at 2% fail more on the daily limit at 40 trades a month. FTMO's own guidance is 1% to 1.5% a trade.
5. **The five at their pace** (about 4 bets a month, σ about 1.74, hold-out mean about zero) sit near the row "μ 0, 5 a month": funded 29% on the first attempt. Swap is not in this file's model, and they hold overnight, so for them it is optimistic.

---

## 3. The lines (revised 16 December 2026): evidence counted together

**What changed.** On 15 December the operator adopted the provable lines below as the pass lines of the forward test. On 16 December the operator withdrew them as that test's burden, and set the direction this section designs:
- the hold-out leg carries the proof of an edge;
- the forward test shows parity and that the edge has not gone;
- the in-sample kill is the higher of "worth trading" and what the hold-out can detect;
- all the out-of-sample evidence is counted together.

**Why the old lines asked too much.** μ/σ ≥ 2.487/√bets is the same as an annualised Sharpe ratio of at least 2.487/√(years), whatever the trade rate: 3.52 for 6 months, 2.49 for 12 and 2.03 for 18. "Worth trading" (below) sits near a Sharpe ratio of 1.
- As the drafts stood, the in-sample kill was the 18-month line and the forward test had to pass the 12-month one.
- So a rule with a true Sharpe ratio of 1.5 reached the challenge decision **1.6%** of the time, and one of 1.0 almost never: 0 to 0.03% across the cells (table below, last column).

### The unit

**Every line is an annualised Sharpe ratio (SR) of net results:** SR = (μ/σ per bet) × √(bets a year).
- A registration converts each line to μ/σ per bet with its **in-sample count of bets a year**. That count is made from the signals before any return is computed.
- For a multi-market rule the bet is the day (07 R6.3), at about 252 a year.

### The two lines

- **W, worth trading: SR 1.0.**
  - The cells of "Worth trading" below sit between SR 0.63 and 1.34 once converted. They are 0.05 or 0.10 in μ, on a grid with steps of 0.05, so the conversion is coarse:
    - 15 bets a month: 1.34 at σ 1.0, 0.77 at σ 1.75;
    - 25 bets a month: 0.87 and 0.99;
    - 40 bets a month: 1.10 and 0.63.
  - 1.0 is the round number in the middle.
- **H, what the hold-out can detect:** H = 2.487 / √(hold-out years). That is the edge the hold-out's one-sided 5% test finds with 80% power.
  - Gold's hold-out (2007–2014, 8 years): **H = 0.88.**
  - A market with 5 years: 1.11. With 3 years: 1.44.
- **K, the in-sample kill line:** K = max(W, H). For gold, K = 1.0.

### The legs, in order

1. **In-sample** (2015-01-01 to the pins' last bar, 11.5 years).
   - **Stop if the one-sided 90% upper bound of the SR is below K.** On gold that means stop if the estimate is below K − 1.2816/√11.53 = **0.62** in SR.
   - The upper bound is used, not the estimate: "below the line" read as the estimate would stop half the rules that sit exactly at the line. With the bound, a rule at SR 1.0 continues 90% of the time, against 50% with the estimate (table).
   - **This is my departure from the operator's wording, for the false-kill reason the operator gave.**
2. **Hold-out** (pre-registered, run once; 07 R5.2).
   - **Passes if the one-sided 95% lower bound of the mean per bet is above 0,** by the circular block bootstrap by day (07 R6).
   - Fails or "not shown out of sample": **stop.** This leg is the proof of an edge.
3. **Forward test,** on the new engine's paper, for **at least 50 bets** (17 December: the 6-month floor is removed; see the addition below).
   - **The locked windows join it for the final candidate only** (the standing rule), read once at the end. Their bets and the forward test's are the "recent" evidence.
   - **Parity (07 R7.5).** The engine's trades must match the bench's replay of the same weeks, trade for trade. A mismatch is an engine defect, not the rule's: it is fixed and the forward test restarts.
   - **The edge has not gone.** Fails if the recent evidence's one-sided 90% upper bound of the SR is below W. Put plainly: stop when the recent evidence says, at 90%, that the rule is below worth trading.
   - **Evidence counted together.** The hold-out and the recent bets are pooled, and their one-sided 95% lower bound must be above 0.
   - **Checkpoints during the forward test look at parity only,** not at the edge. So no multiple-look correction is needed. There is no early pass.
4. **Both hold:** the operator's challenge decision, with §2's tables read at the pooled out-of-sample estimate, the no-edge rows included.

### How often a rule reaches the decision

Simulated: `pnpm exec tsx review/scripts/07a-evidence-design.ts`, seed 20261216, 20,000 runs a cell, about 1 s, writing `review/results/07a-evidence-design.json`.
- **The model:** two-point bets, as in §2. The tests use the normal approximation on independent bets, which the bench's block bootstrap widens a little where bets cluster.
- **The cell shown:** σ 1.0, 15 bets a month, an 8-year hold-out, a 6-month forward test, the locked windows (0.43 years) included.
- **Across 6 to 40 bets a month, and σ 1.0 or 1.75,** every figure stays within about two points of this cell, because SR units absorb the trade rate. At 6 bets a month, the 50-bet minimum makes the forward test 9 months.

| True SR | In-sample continues | Hold-out passes | Forward fails, given the hold-out passed | **Reaches the decision** | Withdrawn design |
|---|---|---|---|---|---|
| 0 (no edge) | 1.8% | 5.0% | 36% | **0.05%**; **3.0% given it reached the hold-out** | 0 |
| 0.5 | 34% | 41% | 22% | **11%** | 0 |
| 1.0 | 91% | 88% | 11% | **71%** | 0 |
| 1.5 | 99.8% | 99.5% | 3% | **96%** | 1.6% |
| 2.0 | 100% | 100% | 1% | **99%** | 28% |

**No edge, per direction.** The in-sample period has been searched over for years, and a direction is chosen because something looked good there. So the in-sample kill cannot be counted on to stop a direction with no edge. The honest figure is the one given that it reached the hold-out:
- **2.2% to 3.2% per direction,** across all cells;
- with a clean in-sample, it would be 0.02% to 0.08%.

**No edge, across the directions that have spent a hold-out evaluation,** at 3% each: 1 − 0.97^k.

| Directions | 1 | 3 | 5 | 10 |
|---|---|---|---|---|
| At least one no-edge rule reaches the decision | 3% | 9% | 14% | 26% |

**Months from a registered run to the decision.**
- The bench's legs take days.
- The forward test takes **6 months**, or 9 at 6 bets a month.
- The locked windows are read at the end.
- So the decision comes **6 to 9 months** after registration, against 12 under the withdrawn design.
- **A 12-month forward test changes little:** a rule at SR 1.0 or 1.5 reaches the decision as often (71% and 96%), and a no-edge rule slightly less often (2.2% to 2.7% given the hold-out, as the forward check catches 43% to 50% of lucky passes instead of 34% to 44%). So 6 months is the default.

**Shorter hold-outs** (a multi-market rule whose markets start later; daily unit, 6-month forward):

| Hold-out years | K | True SR 1.0 reaches | True SR 1.5 reaches | No edge, given the hold-out |
|---|---|---|---|---|
| 8 | 1.0 | 71% | 95% | 3.0% |
| 5 | 1.11 | 51% | 90% | 2.8% |
| 3 | 1.44 | 21% | 73% | 2.8% |

**Without the locked windows,** a direction that reaches the forward test but is not the final candidate is decided at the forward test alone. At SR 1.0 it reaches the decision 70% of the time, at SR 1.5 93%, and with no edge 3.2% given the hold-out.

### Where it is weaker than the withdrawn lines, and whether that is acceptable

**Where it is weaker:**
1. **A no-edge rule now gets through.** It does so up to 3% of the time per direction, and about 9% across three directions or 26% across ten. Under the withdrawn lines almost nothing got through, including real edges.
2. **A small edge (SR 0.5), below worth trading, reaches the decision 11% of the time.**
3. **The proof rests on 2007–2014.**
   - An edge that existed then and has gone since is caught only by the forward check, which stops about 40% of no-edge rules in 6 months. *17 December: the recency leg, if kept, catches two-thirds of edges gone in its years (addition below).*
   - Gold's market then differed from now: other participants, other volatility, other spreads.
   - This is the main risk. The forward check cannot remove it, only lower it.
4. **One hold-out period, shared.** Every gold direction spends its own evaluation, but on the same years. Directions that resemble each other get correlated luck, so the across-directions figures are, if anything, low for similar directions.
5. **The forward test no longer proves an edge by itself.** A forward pass means "consistent and in parity", not "shown".

**Whether it is acceptable: yes, in my view, on the operator's own costs.**
- **A false kill** under the withdrawn lines was near certain for every edge of SR 1.5 or less, which are the edges published effects suggest.
- **A false pass costs one fee and some months.** In §2's model a no-edge rule at 1% risk with re-buys even ends 24 months ahead on average (+$4,206 at 25 trades a month, σ 1.0), though re-buying blown accounts is close to what FTMO forbids as account rolling. So the money cost of a false pass is small. Its real cost is the months, and a belief in an edge that is not there. The decision is the operator's either way.
- **Two guards keep it that way:**
  - **The trial and hold-out ledgers count every direction that spent a hold-out.** The across-directions figure above is reported with every decision, for the count at that time.
  - **The edge check keeps running after a challenge starts.** A funded account's trades are recent evidence too. When their one-sided 90% upper bound falls below W, the rule stops.

### Addition, 17 December: the operator's two questions

The operator accepted the design with two questions. Simulated in `pnpm exec tsx review/scripts/07a-evidence-design-2.ts`:
- seed 20261217;
- 20,000 runs a cell, and 200,000 for the no-edge cells;
- about 2 s, writing `review/results/07a-evidence-design-2.json`.

The first script is unchanged, so the figures above still reproduce. The model is the same.

#### 1. Why six months? It is not needed: the floor is 50 bets with parity

**The forward test at the 50-bet floor alone, and at 6 and 12 months.** σ 1.0, an 8-year hold-out, the locked windows included. "Given the hold-out" means the in-sample is ignored, as in the table above.

| Bets a month | Forward test | Months | No edge: the edge check stops it, given the hold-out passed | No edge reaches the decision, given the hold-out | SR 1.0 reaches | SR 1.5 reaches |
|---|---|---|---|---|---|---|
| 6 | 50 bets | 8.3 | 41% | 2.9% | 71% | 97% |
| 15 | 50 bets | 3.3 | 37% | 2.9% | 72% | 95% |
| 15 | 6 months | 6 | 36% | 2.9% | 71% | 96% |
| 15 | 12 months | 12 | 46% | 2.5% | 71% | 96% |
| 25 | 50 bets | 2 | 32% | 3.1% | 72% | 95% |
| 25 | 6 months | 6 | 36% | 2.9% | 72% | 95% |
| 40 | 50 bets | 1.25 | 29% | 3.3% | 71% | 94% |
| 40 | 6 months | 6 | 37% | 3.0% | 71% | 95% |

2 and 3 months fall between the 50-bet and 6-month rows (the JSON has every cell).

**The operator's arithmetic is borne out.**
- With the locked windows, the edge check stops a no-edge rule about a third of the time at 2 to 3 months, against 36% at 6.
- The pooled bound is carried by the eight hold-out years either way.
- **An edge gone after the in-sample** (SR 1.0, 15 bets a month): the forward check stops 36% at the 50-bet floor, against 38% at 6 months. The rule reaches the decision 51% and 49% of the time.
- **Without the locked windows** (a direction that is not the final candidate):
  - the check stops 24% of no-edge rules at 50 bets, against 31% at 6 months;
  - a no-edge rule reaches the decision 3.5% of the time given the hold-out, against 3.1%.

**So the floor is 50 bets with parity, and no month floor** (the operator's condition, met).
- The edge check goes on running on the smallest challenge, as the second guard below already says.
- **From registration to the decision:**
  - 1.25 to 3.3 months at 15 to 40 bets a month;
  - 8.3 months at 6 bets a month;
  - plus the locked windows' read at the end.

**What the paper months buy that a small account's months do not:**
- **Parity before FTMO sees a trade.**
  - A parity defect on paper costs nothing.
  - On an FTMO account, the same defect can break FTMO's rules. An entry in the two hours before the Friday close is a forbidden practice (07 R2.6), and FTMO can end the account for it.
  - So the cost is the standing with FTMO, not the fee.
- **Every candidate at once, at no cost, each run in full.** A challenge's loss limits end it at −10%, or −5% in a day. A rule with a bad start loses its evidence there.

**What paper cannot give: FTMO's own fills.**
- FTMO's quotes cannot be read by script (07b). So the paper engine fills on another feed's prices, and its cost parity is against the bench's model, not against FTMO.
- The small account's months are the only FTMO fills.

So the two are complementary:
1. 50 paper bets for parity;
2. then the edge check, and a check of FTMO's fills against the cost model, continue on the smallest challenge.

#### 2. A recency leg fixed in the registration

**As the operator proposed it:**
- **The leg's years:**
  - for a published effect, the years after its sample ends that fall in the in-sample;
  - otherwise, the in-sample's last five years.
- **Its test is the forward check's:** stop if the one-sided 90% upper bound of the SR over those years is below W.
- **The leg is part of the in-sample.** The in-sample kill still reads the whole period, and the pooled out-of-sample bound does not use the leg.

**The cells:** σ 1.0, 15 bets a month, R = 5 years, the forward test at the 50-bet floor, the locked windows included.

There are two ways to read each row:
- **registered before the data is read:** every leg counts;
- **a searched direction:** given that the in-sample kill passed, because the direction was chosen for looking good there. The first script's "given the hold-out" figure is this case without the leg.

| True SR, and when the edge went | Reaches the decision, registered before the data is read: without the leg → with it | Searched direction, given the in-sample passed: without → with | The leg stops it, given the in-sample passed |
|---|---|---|---|
| No edge | 0.1% → 0.1% | **3.2% → 2.6%** | 20% |
| 0.5, constant | 11.8% → 10.0% | 34% → 29% | 16% |
| **1.0, constant** | **71.6% → 66.7%** | 79% → 74% | 7% |
| 1.5, constant | 95.1% → 94.4% | 95.2% → 94.5% | 1% |
| 1.0, gone at the leg's start (mid-2021) | 23.5% → 7.8% | **57% → 19%** | 67% |
| 1.0, gone half-way through the leg (early 2024) | 39% → 28% | 55% → 40% | 29% |
| 1.0, gone since 2015 (only the hold-out had it) | 0.9% → 0.7% | 53% → 42% | 21% |
| 1.0, gone after the in-sample (July 2026) | 50% → 47% | 56% → 52% | 7% |
| 1.5, gone at the leg's start | 50% → 11% | 64% → 14% | 79% |

**What the leg does:**
- **To the no-edge row:**
  - for a searched direction, it cuts the rate from 3.2% to 2.6% per direction, a fifth fewer;
  - across ten directions, from 28% to 23%.

  That holds only if the leg's years were not used to choose the rule. If the rule was tuned on them, as the five were on 2024–2026, the leg tests nothing.
- **To an edge gone since 2014:**
  - **gone in the leg's years:** it is caught two times in three at SR 1.0, four in five at SR 1.5. No other leg sees this case before money is spent; the forward check stops about a third;
  - **gone half-way through the leg:** about 30%;
  - **gone before the leg:** the in-sample kill catches it if the direction was not searched; otherwise the leg catches about 20%;
  - **gone after the in-sample:** only the forward check and the locked windows can see it, about a third.
- **False stops:**
  - it stops 7% of SR 1.0 rules that passed the in-sample kill;
  - the share of SR 1.0 rules reaching the decision falls from 71.6% to 66.7%, about 5 points;
  - at SR 1.5, about 1 point.
- **The leg's length matters little:**
  - **R = 3 years:** about the same cost (71.7% → 66.8% at SR 1.0); it catches 58% of edges gone at its start;
  - **R = 8 years:** costs about 3 points (71.8% → 68.5%), and reaches back to 2018.

**My recommendation: keep it, with the operator's definition, and a floor of three years.** If a paper's sample ends less than three years before the in-sample's end, the leg is the last five years.
- **Why:**
  - the main named risk is an edge gone since 2014;
  - this is the only leg that tests it before a fee is spent;
  - it uses data already on disk.
- **The cost is about 5 points of true-SR-1.0 rules.** That is a false kill, which the operator weighs more heavily than a false pass. So keeping it is the operator's choice (BLOCKED ON YOU, 17 December).

**If kept, the legs are, in order:**
1. in-sample;
2. the recency leg;
3. hold-out;
4. forward test (at least 50 bets, parity, the edge check);
5. pooled.

The four drafts' kill tables carry the leg as a row marked "if kept".

### The provable lines (information only; withdrawn on 16 December as the forward test's burden)

A forward test proves an edge when the one-sided 95% test on its mean R per bet passes. With 80% power that needs:

> μ ≥ 2.487 × σ / √(bets)

Here 2.487 = 1.645 + 0.842, and bets = independent bets a month × months. Because it depends only on μ/σ, the line is written as a per-bet ratio below, with μ at σ = 1.0 and σ = 1.75. If the forward test looks at four checkpoints at 0.0125 each, as round 1's forward test does, the line rises by about a quarter (the "four looks" column).

| Independent bets a month | Months of forward test | Bets | μ/σ, one look | μ at σ 1.0 | μ at σ 1.75 | μ/σ, four looks |
|---|---|---|---|---|---|---|
| 15 | 6 | 90 | 0.262 | 0.26 | 0.46 | 0.325 |
| 15 | 12 | 180 | 0.185 | 0.19 | 0.32 | 0.230 |
| 15 | 18 | 270 | 0.151 | 0.15 | 0.27 | 0.188 |
| 25 | 6 | 150 | 0.203 | 0.20 | 0.36 | 0.252 |
| 25 | 12 | 300 | 0.144 | 0.14 | 0.25 | 0.178 |
| 25 | 18 | 450 | 0.117 | 0.12 | 0.21 | 0.145 |
| 40 | 6 | 240 | 0.161 | 0.16 | 0.28 | 0.199 |
| 40 | 12 | 480 | 0.113 | 0.11 | 0.20 | 0.141 |
| 40 | 18 | 720 | 0.093 | 0.09 | 0.16 | 0.115 |

### Worth trading

**Definition** (mine, for the operator to set). A rule is worth trading if, at 0.5% or 1% risk, whichever is better, both hold:
- (a) its 24-month payouts less fees beat the no-edge rule's at the same risk and pace by at least $10,000 per $100K account; and
- (b) it is funded within 12 months, with re-buys, at least half the time.

The no-edge rule is the comparison, so the money counted is the edge's, not luck's.

From the tables, the smallest μ in the simulated grid (0, 0.05, 0.10, …) that meets both:

| Bets a month | σ 1.0 | σ 1.75 |
|---|---|---|
| 15 | 0.10 (1% risk: +$16,155 over no edge; funded ≤ 12 m 71%) | 0.10 (+$11,985; 82%) |
| 25 | 0.05 (1%: +$12,885; 75%) | 0.10 (+$21,348; 94%) |
| 40 | 0.05 (1%: +$21,424; 89%) | 0.05 (+$12,105; 96%) |

### The lines a registration states (replacing "How research is held to them")

- **Stated in the registration:** its expected bets a year and its hold-out years.
- **Fixed before any return:** its in-sample count of bets a year, and with it, in μ/σ per bet:
  - K;
  - the in-sample stop threshold, K − 1.2816/√(in-sample years);
  - W, for the forward check.
- **For gold at 8 years of hold-out,** K = W = 1.0:

| Bets a year | K and W in μ/σ per bet | In-sample stop if the estimate is below (μ/σ) |
|---|---|---|
| 72 (6 a month) | 0.118 | 0.073 |
| 144 (12 a month) | 0.083 | 0.052 |
| 180 (15 a month) | 0.075 | 0.046 |
| 252 (21 a month, or daily) | 0.063 | 0.039 |
| 300 (25 a month) | 0.058 | 0.036 |
| 480 (40 a month) | 0.046 | 0.028 |

- **Round 1's lesson stays:** the five's in-sample 0.255R became +0.004R out of sample (06b). That is why the hold-out, not the in-sample, carries the proof.

## Least sure of, and not checked

**Least sure of:**
- **The two-point model of R.** Real rules have time exits, partial outcomes and gaps, so their R is not just −1 or +W. The provable lines do not depend on it; the challenge table does, mostly through how quickly a run hits +10% or −10%.
- **The intraday assumption.** Overnight holds add swap and let a floating loss cross Prague midnight, both worse for the trader.
- **Re-buying after every failure.** At high risk this is the "account rolling" FTMO forbids, and FTMO decides at its discretion. The no-edge rows at 1% to 2% risk show the arithmetic, not a plan.
- **The euro rate (1.15)** and the review delays (2 and 9 business days). Both are assumed.

**Not checked:**
- the funded account's own terms;
- the Scaling Plan's effect (left out, which understates the strong rows);
- FTMO's discretion on "Risk per Trade Idea";
- several accounts at once under the $400K cap: four $100K accounts on one rule scale the dollars by four, if FTMO accepts identical trading across them up to the cap, which the allocation FAQ suggests.

---

## For the planner

- **FTMO's rules today (§1).** Three repo statements are out of date:
  - gold leverage on Swing is 1:15, not 1:9;
  - the 2-Step has no Best Day rule;
  - the daily loss is measured from the balance at Prague midnight, with one limit.

  The `ftmo-rules` skill needs updating; that is dev-setup's, under `.claude/`. FTMO's gold swap has also moved since 02a (−85 and −27 points against −58.41 and −4.2). New to the repo:
  - the 30-day inactivity rule;
  - the fees and the refund;
  - the $400K allocation cap;
  - the **gap-trading** clause: no new position in the two hours before a closure of two hours or more. It is a requirement on the engine (07 R2.6).
- **The challenge.** A rule with no edge passes often enough, at 1% risk, to come out ahead over 24 months on re-buys. Payouts are therefore not evidence. With an edge of 0.10R to 0.15R at 25 trades a month, a $100K account is funded in about 3 to 4 months with 83% to 92% on the first attempt.
- **The lines (revised 16 December, §3).**
  - **The proof is the hold-out's.** Its one-sided 95% lower bound must be above 0.
  - **The in-sample stops a rule** whose 90% upper bound is below K = max(1.0, what the hold-out detects). In Sharpe-ratio units, K is 1.0 for gold's 8 years.
  - **The forward test** (at least 50 bets; the 6-month floor removed on 17 December) checks parity, and stops a rule whose recent 90% upper bound is below SR 1.0. All the out-of-sample evidence pooled must keep its lower bound above 0.
  - **What that gives:** a rule at SR 1.0 reaches the challenge decision 71% of the time, and one at 1.5 96%. A no-edge rule that reached the hold-out gets through 2% to 3% of the time per direction.
  - The provable lines (0.09 to 0.26 μ/σ) stay in §3 as information.
- **For research.** Trade rate no longer decides whether a rule can be proven within a year, because the proof comes from eight years of hold-out. What matters is SR: about 1.0 after costs. For a rule of the old five's kind (4 bets a month), that means μ/σ ≥ 0.144 per bet.
