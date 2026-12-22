# P1 — Portfolio registration, D4 and MM (draft)

**Date:** 2026-12-21 · **Status:** a draft. **Nothing here is registered or run** until four things hold:
- 07c (the redesigned legs) has a clean review;
- the January capture is in;
- OANDA's history depth for each market is known;
- the operator says so.

**Its rules:**
- 08b's R6.4: a portfolio is one registration, one trial and one proof;
- `review/07c-proof-legs.md` §1: the legs for a published effect.

Everything below is fixed before any return of either member is read.

**What decided the members:**
- **The operator, 21 December:** D4 and MM are the members; D11 joins only if it adds something; CAL is dropped.
- **08b §8.1:** D11's central is ≤ 0, so it is not a member.
- **Proposed additions,** the operator's to pick, are listed at the end. They are not included.

---

## 1. The members

### D4: gold's failed up-break of the Asian range, short into London

- **The rule:** `review/registrations/D4-draft.md`, "The rule in full", **cell A only**:
  - **entry:** a short at the failure bar's close;
  - **stop:** the highest high from the break to the failure;
  - **target:** the Asian range's midpoint;
  - **time exit:** at the 15:00 London PM auction;
  - at most one trade a session.
- **Cell B (the mirror long) is not run.** Running it on the proof years would read them for a second rule.
- **Bars:** 30-minute mid bars, with 5-minute or finer bars pinned around the break (07 F23).

### MM: intraday momentum into the cash close, indices only

- **The rule:** `review/registrations/MM-intraday-momentum-draft.md`, "The rule in full, per market", **cell A only**.
  - The signal is the return from the previous reference close to the start of the last half-hour.
  - The trade: long or short over the last 30 minutes, flat at the close, with no stop and no target.
  - The size in each market is set by the previous 20 days' window σ.
- **The markets:**
  - **before the cost screen:** US500, GER40, UK100 and JP225;
  - **left out:** gold (CAL, dropped by the operator), silver and platinum (their round trips are many times their gross; 08b §8.4 (e)).
- **The cost screen** is the MM draft's, unchanged:
  - a market leaves if its window round trip exceeds 0.10 of its window's σ;
  - it is run on the spread table and quote data before any signal or return;
  - its result is final.
- **Cell B is not run.**
- **US500's Friday window** is refused by FTMO's clause on the two hours before the weekend close. Early-close days are left out, as the draft says.

---

## 2. The unit, the weights and the size

- **The unit is the trading day,** keyed at the 17:00 New York rollover: a day runs from one rollover to the next.
  - A trade belongs to the day of its exit.
  - Both members close every trade within the day, so no position is marked across a rollover.
- **The day's result** is the sum of the members' R that day, at their weights. A day with no trade counts as 0.
- **Weights: equal expected annual volatility.**
  - **Member D4's risk per trade** ∝ 1 ÷ (σ_D4 × √b_D4).
    - σ_D4 is the spread of R implied by D4's stop and target geometry, computed from the rule's definition on the stop and target distances (never from returns).
    - b_D4 = 108 bets a year, the middle of the draft's 6–12 a month.
  - **Member MM's daily result** is the equal-risk average of its screened markets' R, with R = the trade's P&L ÷ one window σ of its notional.
    - Its weight ∝ 1 ÷ (σ_MM,day × √(trading days a year)).
    - σ_MM,day = 1 ÷ √(n markets), taking the markets as uncorrelated. That is a stated simplification, not measured.
  - The constant of proportionality is set so that the portfolio's expected daily σ, with both members active, equals the daily risk of 07c §2.5.
- **The risk per day:** 07c §2.5's choice for the daily pace, from the W grid without account rolling.
  - D4 alone trades at its own weight from January 2019 to April 2020 (07c §2.4). It is not scaled up while MM is absent.

---

## 3. Costs

- **Spreads:**
  - FTMO's own, by half-hour of the week, if the export of 07b §4 is allowed and passes its checks;
  - otherwise OANDA's table scaled by the capture's factors (07 R2.1).
- **Commission:** the capture's basis (07b §3).
- **Slippage:** R2.10, with the release rows of F25 (§13 addition of 21 December) for any fill in a payrolls, CPI, Fed decision or press-conference half-hour.
- **Swaps:** none. Both members are flat before every rollover.
- **The figures are written into the registration** with the date of the capture they come from. A later capture does not change a registered run.

---

## 4. The spans, by date

| | D4 | MM |
|---|---|---|
| **Published sample** | Donati and Jung, COMEX 2001–2018 | Baltussen et al., to 1 May 2020 |
| **Proof** (07c §1) | 2019-01-01 to 2026-07-10 | 2020-05-01 to 2026-07-10 |
| **Replication, read with the proof** | 2015-01-01 to 2018-12-31 | 2015-01-01 to 2020-04-30 |
| **Replication, read only after the proof passes** | 2007-01-01 to 2014-12-31 | 2007-01-01 to 2014-12-31, or the market's first OANDA day if later |
| **Locked, untouched** | 07 R4.3's protected periods: closing after 2026-07-12 22:00Z; opening at or after 2026-07-10 21:00Z | the same |

- **The portfolio's proof span is staggered** (07c §2.4). D4 alone runs 2019-01-01 to 2020-04-30, then both run to 2026-07-10. That is 7.5 years.
- **H on 7.5 years is 0.91** (VIF 1). It is reported beside the VIF the proof span gives.

---

## 5. The tests

As 07c §1. In short:
1. **One read** of the proof span and the in-sample replication years. It runs three tests:
   - **the proof:** the portfolio's daily R less its placebo's (§6). It passes if the one-sided 95% lower bound of the SR is above 0, by the day-block bootstrap;
   - **the kill:** it stops if the one-sided 90% upper bound of the same SR is below W. On 7.5 years it cannot bite at W ≤ 1 (07c §2.1);
   - **the replication,** per member, against the published figure:
     - **D4's replication object is the paper's own trade,** the daily London-morning short. The registered rule has no published size.
       - The published gross SR is 0.69. Net of our costs, the figure is computed from §3's cost model on the paper's trade definition at registration.
       - It stops if that figure lies above our one-sided 99% upper bound on the replication years.
       - **Before registration:** the clock Donati and Jung's 02:00–11:00 is in must be read from the thesis (the second review flagged it unchecked).
     - **MM's replication object is cell A's regression,** per screened market, pooled. Its published figure is the mean of the screened markets' βROD:
       - ES 6.18;
       - DAX 3.42;
       - FTSE 4.28;
       - Nikkei (SGX) 2.70;

       all ×10⁻², from Baltussen et al.'s Table B1 Panel B. It stops if that mean lies above our pooled β's one-sided 99% upper bound.
2. **The hold-out replication,** only if step 1 passed. It is the same test on 2007–2014.
3. **The forward paper test:**
   - at least 50 trading days;
   - it runs on until parity has covered a month-end, a rollover, a reopen fill and a Friday refusal;
   - it stops if the one-sided 90% upper bound of the absolute net SR is below W.
4. **The challenge decision:** the operator's.
5. **The funded check,** with even spending (07c §2.6).

**W is 07c §2.5's.**

**Reported, deciding nothing:**
- each member's own proof-span SR, beside the portfolio's;
- the VIF;
- the effective number of members (R6.3);
- the count of placebo fallbacks.

---

## 6. The placebo, fixed (07c §2.2)

**Per member, 1,000 series, seed 20261221 + the member's index (D4 = 1, MM = 2).**

**D4:**
- Each real trade keeps its side (short), its clock entry time, its holding time to its actual exit, its risk and its costs.
- Its day is drawn uniformly from the same calendar month's trading days on which a short can be entered at that clock time under FTMO's clause and the session table.
- Fallbacks: the next month, then the quarter.

**MM, per market:**
- Each real trade keeps its side (the signal's sign), the window, its size and its costs.
- Its day is drawn from the same month's trading days with that market's window open.

**The statistic:** each day's portfolio R, less that day's mean over the 1,000 placebo portfolios (each member's placebo at the member's weight).

---

## 7. What was known about the proof years when this was written

- **Gold's path:** it more than doubled between 2019 and 2026. The placebo takes that out of the proof.
- **Round 1 (06b):** the five deployed rules on 2007–2014 and 2015–2026. Neither D4's direction nor MM's was run.
- **The cost screen of 16 December, and 08b:** desk arithmetic, no run.
- **Li, Sakkas and Urquhart:** cash indices 2005–2017, before MM's proof years.
- **No study of gold's London-morning pattern after 2018 was read,** and none of intraday index momentum after May 2020.

So neither proof start moves (07c §2.3).

---

## 8. The trial ledger

- **This is one trial.** It spends D4's 2019–2026 and MM's 2020–2026 as proof, for both members.
- **No member is later evaluated alone on those years.** Neither D4's cell B nor MM's cell B is run on them.
- **The hold-out replication reads 2007–2014 for these two effects only after the proof passes.** Once read, it is no longer clean for any later in-house direction that shares a market and hours with them:
  - gold's London morning, for D4;
  - the four indices' last half-hour, for MM.

  The ledger records that. For in-house directions elsewhere, 2007–2014 stays clean.

---

## 9. What to expect, stated before anything is run

- **The central net SR** at 08b §8.3's haircuts:
  - D4: 0.00 at 58%, 0.22 at 26%;
  - MM's three indices: −0.13 to −0.12 at 58%, 0.35–0.39 at 26%.

  **So the portfolio's central is negative at the convention: −0.09 at 58%.** It is 0.40–0.43 at 26% (08b §8.3; corrected 22 December from "about 0 to 0.4", which its own formula contradicted).
- **The proof's power on 7.5 years:** about 20% at a true SR of 0.3, 51% at 0.6, and 87% at 1.0 (07c §2.7).
- **The odds of the whole route** are 07c §2.8's table.

---

## 10. Proposed additions: the operator's to pick, not included

- **Breedon and Ranaldo's EUR/USD session legs:**
  - short EUR 02:00–08:00 New York, long EUR 08:00–16:00;
  - intraday;
  - central about 0.2, 0.1–0.6 by the forex round trip (08b §8.4 (d));
  - proof 2020-01-01 to 2026-07-10, because Krohn et al. were read first (07c §2.3).
- **The turn of the month on US500 and GER40:**
  - 0.25 at 58% for the pair, its two best gross rows (08b §8.6);
  - proof from 2008-05-01, as far back as OANDA's index history goes.
  - It holds 4 days across rollovers, so the unit's day key and the swap apply. The registration would add each night's mark to its day.
- **What they do:** at 58% the portfolio goes from −0.09 to about 0.07 with either, and about 0.16 with both. At the convention no combination reaches 0.2 (08b §8.6).
- **If either is picked,** it is added before anything is run, with its own replication object, placebo and proof start. The staggered span then starts at the earliest member's proof start.
