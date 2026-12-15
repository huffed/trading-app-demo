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
   - **So payouts, passes and months to funded are not evidence of an edge.** Only a forward test against the rule's own registered numbers is.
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

## 3. The lines: the smallest edge that is worth trading and provable

### Provable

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

### The lines

**In every cell the provable line is above the worth-trading line, so provability decides.** The smallest edge both worth trading and provable is the provable μ above:

| Forward test of | 15 bets a month | 25 bets a month | 40 bets a month |
|---|---|---|---|
| 6 months | μ/σ ≥ 0.26 | μ/σ ≥ 0.20 | μ/σ ≥ 0.16 |
| 12 months | μ/σ ≥ 0.19 | μ/σ ≥ 0.14 | μ/σ ≥ 0.11 |
| 18 months | μ/σ ≥ 0.15 | μ/σ ≥ 0.12 | μ/σ ≥ 0.09 |

**How research is held to them** (proposed).
- A registration states its expected bets a month, σ and the forward months it accepts.
- Its pass line is the cell above, in μ after all costs.
- The bench's in-sample and hold-out legs must show a lower bound that does not rule that μ out. A registration whose in-sample estimate is below the line is not worth a forward test.
- Round 1's lesson: the in-sample 0.255 became +0.004 out of sample (06b). So an in-sample estimate near the line is not enough, and the hold-out leg decides whether a forward test starts.

**What the lines mean in plain words.** To prove a rule within a year, it needs about 25 independent bets a month and a mean of at least 0.14R per bet at σ = 1, after costs. Evidence a month grows with (μ/σ)² times bets a month, so that is about six times the rate the five would have had even at their in-sample estimate. The five had 0.255R at σ 1.74 (μ/σ 0.15) but only about 4 bets a month, so about 279 bets, or six years (06b). At 15 bets a month the year's line is 0.19R. At 40 it is 0.11R.

---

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
- **The pass lines.** μ/σ per independent bet of 0.14 for a 12-month forward test at 25 bets a month. The full table is in §3: 0.09 to 0.26 across 6 to 18 months and 15 to 40 bets. Four checkpoints raise them by about a quarter.
- **For research.** Only rules with about 15 or more independent bets a month can meet a line within 18 months unless their μ/σ is large. Of the old five's kind (4 a month), none can.
