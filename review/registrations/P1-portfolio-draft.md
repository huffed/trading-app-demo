# P1 — Portfolio registration, D4 and MM (draft)

**Date:** 2026-12-21, revised 2026-12-22 after the first review of 07c · **Status:** a draft. **Nothing here is registered or run** until four things hold:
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

> **22 December: D4's form waits for the operator** (07c §2.3). This up-break fade takes its trigger from the project's own Asian-range-break primitive, run on gold over 2015–2026 before the audit, so it is partly shaped by our runs on its proof years. Either D4 joins as the paper's own trade (the daily London-morning short, proof from 2019), or the up-break fade below leaves P1 for an in-house registration proved on the hold-out. The text below describes the up-break fade as drafted on 21 December.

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
| **Hold-out replication** | not read: its power is under 50% (§5; 07c §2.9) | not read, the same |
| **Locked, untouched** | 07 R4.3's protected periods: closing after 2026-07-12 22:00Z; opening at or after 2026-07-10 21:00Z | the same |

- **The portfolio's proof span is staggered** (07c §2.4). D4 alone runs 2019-01-01 to 2020-04-30, then both run to 2026-07-10. That is 7.5 years.
- **H on 7.5 years is 0.91** (VIF 1). It is reported beside the VIF the proof span gives.

---

## 5. The tests

*Revised 22 December after the first review of 07c: the proof is net of costs, the placebo leaves in each member's published effect, the replication compares gross with gross, and the hold-out replication is not read.*

As 07c §1. In short:
1. **One read** of the proof span and the in-sample replication years. It runs three tests:
   - **The proof:**
     - per trade, the member's net R less the mean gross R of its placebo trades (§6);
     - summed on the daily unit by exit day, at the members' weights;
     - it passes if the one-sided 95% lower bound of the SR is above 0.
   - **The kill:** on the same statistic, it stops if the one-sided 90% upper bound is below W. On 7.5 years it cannot bite at W 0.8, even at VIF 1.29 (07c §2.1).
   - **The replication,** per member, gross against gross. It stops if the published figure lies above our one-sided 99% upper bound on the in-sample replication years. It catches gross errors only: its power against a bench that finds half the effect is about 5% (07c §2.9).
     - **D4:**
       - the object depends on the operator's pick (§1);
       - if D4 joins as the paper's own trade, the object is that trade's gross SR, 0.69 (Donati and Jung), on 2015–2018;
       - **before registration,** the clock Donati and Jung's 02:00–11:00 is in must be read from the thesis.
     - **MM:**
       - the object is the mean of the screened markets' βROD (gross): ES 6.18, DAX 3.42, FTSE 4.28, Nikkei (SGX) 2.70, ×10⁻², Baltussen et al. Table B1 Panel B;
       - it is tested against our equal-weight mean of the same markets' per-market β on 2015-01-01 to 2020-04-30, the same estimand *(second review, 22 December)*;
       - its power is worked from the per-market t-statistics before registration.
2. **The hold-out replication is not read.** Its power for D4's paper trade is about 9% (07c §2.9), under the 50% that leg 3 requires. For MM it is worked at registration, and read only if it reaches 50% *(second review, 22 December)*.
3. **The forward paper test:**
   - at least 50 trading days;
   - it runs on until parity has covered a month-end, a rollover, a reopen fill and a Friday refusal;
   - it stops if the one-sided 90% upper bound of the absolute net SR is below W.
4. **The challenge decision:** the operator's.
5. **The funded check,** with even spending (07c §2.6).

**W is 0.8** (07c §2.5).

**The bootstrap:** a circular block bootstrap of trading days across both members together, blocks of 5 days, 10,000 resamples, percentile bounds, seed 20261222. The same settings serve the proof, the kill, the VIF and the replication.

**Reported, deciding nothing:**
- each member's own proof-span statistic, beside the portfolio's;
- each member's absolute net SR on the proof span;
- the VIF;
- the effective number of members (R6.3);
- the count of placebo fallbacks.

---

## 6. The placebo, fixed (07c §2.2)

**Per member: 1,000 placebo trades for each real trade, seed 20261222 + the member's index (D4 = 1, MM = 2). No costs: the placebo measures the exposure's gross return only.**

**D4:**
- Each placebo trade keeps the real trade's side (short), its stop distance (for R) and **its actual holding duration**. It is held that long at a random time in the month and closed at the market, with no stop and no target (07c §2.2, second review).
- Its entry time is drawn uniformly over the same calendar month's tradable times, not at the rule's clock slot.
- **What it leaves in:** the London-morning timing and the failed-break trigger.
- **What it removes:** gold's drift that month on a short of the same shape.

**MM, per market:**
- Each placebo trade keeps the real trade's side (the signal's sign), its size, and a 30-minute holding window.
- Its start is drawn uniformly over the same month's tradable times for that market.
- **What it leaves in:** the signal's sign at the last half-hour.
- **What it removes:** the month's drift on the same side over 30 minutes.

**Fallback,** if a month has too few tradable times: the quarter. The count is reported.

**The expected drift on each member's side,** for the kill and the forward check (07c §2.2):
- **D4 (short gold): 0, because gold's future drift is not forecast.** The proof's excess removes 2019–2026's realised drift, which flatters a short by about 0.5 SR. So the member's absolute net SR is reported beside it, and the route is read at zero drift.
- **MM: 0.** Its side is the signal's, long and short, and its 30-minute windows hold little drift.

---

## 7. What was known about the proof years when this was written

- **Gold's path:** it more than doubled between 2019 and 2026. The placebo takes that out of the proof.
- **The project's own Asian-range-break runs, before the audit** (`scripts/canonical/ROADMAP.md`, June–July 2026; found by the first review of 07c):
  - the search ran `asian_range_break`, both directions, on gold over the pinned in-sample (2015 on);
  - it deployed "AsianRangeBreak-Long 4h" with a daily-bias filter (the ARB pair).
  - **D4's up-break fade takes its trigger from that primitive,** so that form of D4 was partly shaped by our own runs on its proof years (07c §2.3). The operator picks D4's form (§1).
- **Round 1 (06b):** the five deployed rules, the ARB pair among them, on 2007–2014 and 2015–2026. MM's direction was not run.
- **The cost screen of 16 December, and 08b:** desk arithmetic, no run.
- **Li, Sakkas and Urquhart:** cash indices 2005–2017, before MM's proof years.
- **No study of gold's London-morning pattern after 2018 was read,** and none of intraday index momentum after May 2020.

So MM's proof start does not move. D4's follows from the operator's pick: from 2019 for the paper's own trade; the hold-out, outside P1, for the up-break fade.

---

## 8. The trial ledger

- **This is one trial.** It spends D4's 2019–2026 and MM's 2020–2026 as proof, for both members.
- **No member is later evaluated alone on those years.** Neither D4's cell B nor MM's cell B is run on them.
- **The hold-out replication is not read** (§5). So 2007–2014 stays clean for later directions, **except the Asian-range-break family on gold,** which round 1 already read there through the ARB pair (07c §2.3).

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
