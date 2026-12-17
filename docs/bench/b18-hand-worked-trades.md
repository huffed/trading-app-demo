# B18 — hand-worked trades (07 R7.3)

**Status:** 17 December 2026. **26 cases are worked:** T01 to T24, with T03b, plus T20b. The match against the runner comes after dev-setup's M2 (its revision of 16 December).
**Author:** the audit side, not the engine's author (the operator, 16 December: "you build the checks the engine's author should not").
**Source:** `review/07-bench-requirements.md` on `origin/review/skeptical-audit-2026-10`, and nothing else. T01–T06 were worked at `e56a54a`; T07–T24 at `dc6bcb0`, which adds F25–F28 to 07 §13.
- I have not read the bench's code, and will not until B18 is matched against it.
- On 17 December I read the two documents the blinding allows: dev-setup's pin format (`src/bench/pins/README.md` at `dccb311`) and `src/bench/README.md`. The bar type's code (`src/engine/bars/bar.ts`) was not read.
**Where it lands:**
- This worksheet is docs, and can reach `dev` as its own PR at any time.
- **The fixture and the test that matches it against the runner** come onto `feat/bench` through dev-setup, after M2.
- **The fixture follows the pin format:**
  - one mid bar file per timeframe used, M30 and M5;
  - plus the test spread table.
- Rows marked "(all bars)" give only a range, so the fixture lists each bar inside it, consistent with that range.
- Every date is in the in-sample period (2015 to 10 July 2026), so the protected-period guard passes them. That is why T17 and T22 use 2025's October split week and Christmas Eve.

Every place where 07 did not settle a step is a finding. Each finding is listed in 07 §13 with the fix it needs. The convention used below is marked **(F*n*)**.

---

## The test specification

These values are for the worked trades only. Where FTMO's data does not carry a field (07b), the value is a **test value**, chosen to be easy to check by hand, and the real one comes from B4.

| Field | Value | Source |
|---|---|---|
| Instrument | `GOLD-TEST`, modelled on FTMO's `XAU/USD` | — |
| Contract size | 100 oz a lot | 07b (FTMO carries it) |
| Price step | 0.01 | 07b (`digits` 2) |
| Profit currency | USD | 07b |
| Commission | 0.0014% of the fill's notional (lots × 100 × price), **on each fill**, rounded half-up to the cent per fill | 07 R2.4; the basis is a test value **(F6)** |
| Swap | long −85, short −27 points a lot a night. A point is 0.01 of price, so −$85.00 and −$27.00 a lot a night | 07a §1 values; the point rule **(F7)** |
| Rollover | 00:00 platform time = 17:00 New York, charged to a position open at that instant | **(F7)**; test value |
| Triple-swap night | the rollover at the end of Wednesday, charged ×3. Saturday and Sunday have no rollover | **test value (F7)**; FTMO's data lacks it (07b) |
| Lot step and minimum | 0.01 and 0.01 | **test values**; FTMO's data lacks them (07b) |
| Leverage | 1:15 | 07 R2.9 |
| Account | $100,000; balance $100,000 at each decision unless stated | — |
| Risk a trade | 1% of the balance at the decision = $1,000 | **(F8)**: the balance at the decision, the operator's choice of 17 December; 1% is a test value |
| Spread | 0.30 in every half-hour, except 0.60 in the 18:00–18:30 New York half-hour | test spread table (R2.1) |
| Bars | 30-minute mid bars on OANDA's New York grid; finer 5-minute bars where a case says so | R1.2 |
| FTMO's gold hours | break 16:50–18:05 New York every day; weekend Friday 16:50 to Sunday 18:05 New York (23:50 and 01:05 platform time; platform = New York + 7) | 07 R2.5, R3.1 |

## The conventions, where 07 is silent

1. **Bid and ask** are the mid minus and plus half the spread of the half-hour the price falls in, for the open, high, low and close alike. In these cases half the spread is always a whole number of steps **(F2, F3)**.
2. **A decision** is taken at a bar's close. **The entry fills at the next bar's open**, on the side that fills: a long at the ask, a short at the bid **(F1)**.
3. **Size** = lots rounded down to the step, from risk ÷ (distance × 100). The distance is measured from a reference price, **the decision bar's close on the fill side, using the spread of the fill's half-hour**, to the stop **(F8)**.
4. **A stop or target touched inside a bar** fills at its level. A long's stop triggers when the bid's low reaches it, and its target when the bid's high reaches it. A short is the mirror, on the ask. There is **no slippage** on a stop that is not gapped **(F4)**.
5. **A bar that opens beyond a stop** fills the stop at that open, on the closing side (R2.3). A target gapped through fills at the target (R2.3).
6. **Stop and target both inside one bar:** the stop, unless finer pinned bars settle it (R2.2).
7. **A price exit inside a bar comes before a time or rule exit** at that bar's close **(F13)**.
8. **A wall-clock exit** at time *t* on the grid fills at the open of the bar starting at *t*, on the closing side **(F10, F11)**.
9. **Nothing fills inside FTMO's break or weekend.** An order due then fills at the venue's reopen. The reopen price is the open of the first pinned bar starting at or after 18:05 New York, here a 5-minute bar **(F23)**.
10. **R** is reported two ways **(F9)**:
    - **R_fill** = net P&L ÷ (|entry fill − stop| × lots × 100). The statistics use it (the operator, 17 December);
    - **R_nom** = net P&L ÷ the risk planned, reported beside it.
11. **Net P&L** = gross − commission on both fills + swap. The spread is already inside the fills.
12. **The FTMO day** of an event is its Prague date (R3.1). Prague midnight is 18:00 New York, except in the weeks when US and EU DST differ, when it is 19:00.
13. **An entry whose stop or target is already on the wrong side of its fill,** or nearer than the venue's stops level, is refused and logged, as the venue would refuse it **(F26)**.
14. **Sizes are rounded down in exact arithmetic:** whole cents of risk and whole price steps, or a decimal type. A size that is a whole number of lot steps stays that size **(F27)**.
15. **Margin** = lots × 100 × the fill-side reference price ÷ 15. **The margin in use** is each open position's margin at its current fill-side price. **Free margin** = equity − the margin in use, at the decision **(F17, F28)**.

---

## The worked cases

Times are New York time unless marked. Bars are given as open, high, low, close (O/H/L/C), mid.

### T01 — Long, target; a normal winter week

**Week:** Tuesday 13 January 2026. US and EU standard time: New York UTC−5, Prague UTC+1, platform UTC+2.

**Intent** at the close of the 09:30 bar (10:00): long, stop 1,995.00, target 2,010.00, no time exit.

| Bar | O | H | L | C | Bid L | Bid H |
|---|---|---|---|---|---|---|
| 09:30 (decision) | 1999.40 | 2000.20 | 1998.90 | 2000.00 | — | — |
| 10:00 (fill) | 2000.10 | 2003.50 | 1999.20 | 2003.00 | 1999.05 | 2003.35 |
| 10:30 | 2003.00 | 2008.40 | 2002.60 | 2008.00 | 2002.45 | 2008.25 |
| 11:00 | 2008.00 | 2010.30 | 2007.10 | 2009.50 | 2006.95 | **2010.15** |

1. **Size.** Reference = 2,000.00 + 0.15 = 2,000.15. Distance = 2,000.15 − 1,995.00 = 5.15. 1,000 ÷ (5.15 × 100) = 1.9417, so **1.94 lots**.
2. **Entry.** The 10:00 bar's open ask = 2,000.10 + 0.15 = **2,000.25**.
3. **Bars.**
   - 10:00 and 10:30: no bid low reaches 1,995.00, and no bid high reaches 2,010.00.
   - 11:00: the bid high 2,010.15 ≥ 2,010.00, and the bid low 2,006.95 > 1,995.00. **Target at 2,010.00.**
4. **Gross:** (2,010.00 − 2,000.25) × 194 = 9.75 × 194 = **+1,891.50.**
5. **Commission:**
   - entry: 0.000014 × 194 × 2,000.25 = 5.4327, so 5.43;
   - exit: 0.000014 × 194 × 2,010.00 = 5.4592, so 5.46;
   - total **10.89.**
6. **Swap:** none (no 17:00 rollover).
7. **Net:** 1,891.50 − 10.89 = **+1,880.61.**
8. **R:**
   - R_fill = 1,880.61 ÷ (5.25 × 194 = 1,018.50) = **1.8465**;
   - R_nom = **1.8806**.
9. **FTMO day:** opened and closed on Prague Tuesday 13 January (10:00 New York is 16:00 Prague).

### T02 — Long, stopped by the bid when the mid never reaches the stop (R2.1 proof a); a summer week

**Week:** Thursday 11 June 2026. Both on summer time: New York UTC−4, Prague UTC+2, platform UTC+3.

**Intent** at the close of the 14:00 bar (14:30): long, stop 2,296.00, target 2,310.00.

| Bar | O | H | L | C | Bid O | Bid L | Bid H |
|---|---|---|---|---|---|---|---|
| 14:00 (decision) | 2299.00 | 2300.30 | 2298.60 | 2300.00 | — | — | — |
| 14:30 (fill) | 2300.05 | 2301.00 | 2297.40 | 2298.00 | — | 2297.25 | 2300.85 |
| 15:00 | 2298.00 | 2298.50 | **2296.10** | 2296.50 | 2297.85 | **2295.95** | 2298.35 |

1. **Size.** Reference 2,300.15; distance 4.15; 1,000 ÷ 415 = 2.4096, so **2.40 lots**.
2. **Entry:** the ask 2,300.05 + 0.15 = **2,300.20** (14:30).
3. **The 15:00 bar.**
   - The mid low, 2,296.10, stays above the stop.
   - The bid low, 2,295.95, reaches it.
   - The bid open, 2,297.85, is above the stop, so there is no gap.
   - **Stop at 2,296.00.**
4. **Gross:** (2,296.00 − 2,300.20) × 240 = **−1,008.00.**
5. **Commission:** 7.73 + 7.71 = **15.44.**
6. **Net:** **−1,023.44.**
7. **R:** R_fill = −1,023.44 ÷ 1,008.00 = **−1.0153**; R_nom = **−1.0234**.

### T03 — Short; the stop and the target in one bar, no finer data (R2.2 proof, first bar); a summer week

**Week:** Monday 15 June 2026.

**Intent** at the close of the 09:30 bar (10:00): short, stop 2,305.00, target 2,290.00.

| Bar | O | H | L | C | Ask L | Ask H |
|---|---|---|---|---|---|---|
| 09:30 (decision) | 2300.50 | 2301.00 | 2299.40 | 2300.00 | — | — |
| 10:00 (fill) | 2299.95 | 2302.00 | 2298.00 | 2301.00 | 2298.15 | 2302.15 |
| 10:30 | 2301.00 | 2305.20 | 2289.50 | 2295.00 | **2289.65** | **2305.35** |

1. **Size.** Reference = bid 2,300.00 − 0.15 = 2,299.85; distance 5.15; **1.94 lots**.
2. **Entry:** the bid 2,299.95 − 0.15 = **2,299.80**.
3. **The 10:30 bar.**
   - The ask high, 2,305.35, reaches the stop.
   - The ask low, 2,289.65, reaches the target.
   - With no finer bars, **the stop is taken at 2,305.00.**
4. **Gross:** (2,299.80 − 2,305.00) × 194 = **−1,008.80.**
5. **Commission:** 6.25 + 6.26 = **12.51.**
6. **Net:** **−1,021.31.**
7. **R:** R_fill **−1.0124**; R_nom **−1.0213**.

### T03b — The same, with 5-minute bars that settle it (R2.2 proof, second bar)

The 10:30 bar's 5-minute bars. They aggregate to O 2301.00, H 2305.20, L 2289.50, C 2295.00. Spread 0.30.

| 5-min bar | O | H | L | C | Ask L | Ask H |
|---|---|---|---|---|---|---|
| 10:30 | 2301.00 | 2301.20 | 2298.00 | 2298.40 | 2298.15 | 2301.35 |
| 10:35 | 2298.40 | 2298.60 | 2293.00 | 2293.50 | 2293.15 | 2298.75 |
| 10:40 | 2293.50 | 2294.00 | 2289.50 | 2290.40 | **2289.65** | 2294.15 |
| 10:45 | 2290.40 | 2299.00 | 2290.10 | 2298.80 | — | — |
| 10:50 | 2298.80 | 2303.00 | 2298.50 | 2302.50 | — | — |
| 10:55 | 2302.50 | 2305.20 | 2294.80 | 2295.00 | — | — |

1. **The target is reached first,** in the 10:40 bar, and the stop is not touched before it. **Target at 2,290.00.**
2. **Gross:** (2,299.80 − 2,290.00) × 194 = **+1,901.20.**
3. **Commission:** 6.25 + 6.22 = **12.47.**
4. **Net:** **+1,888.73.**
5. **R:** R_fill **1.8723**; R_nom **1.8887**.

### T04 — Long over the triple-swap night, wall-clock exit; the March split week

**Week:** Wednesday 18 to Thursday 19 March 2026.
- US daylight time began on 8 March; EU on 29 March.
- So New York is UTC−4, Prague UTC+1 and the platform UTC+3. **Prague midnight is 19:00 New York.**

**Intent** at the close of the 15:30 bar on Wednesday (16:00): long, stop 1,990.00, target 2,030.00, **flat at 10:00 on Thursday.**

| Bar | O | H | L | C |
|---|---|---|---|---|
| Wed 15:30 (decision) | 2004.20 | 2005.10 | 2003.80 | 2004.90 |
| Wed 16:00 (fill) | 2005.00 | 2006.10 | 2004.70 | 2005.60 |
| Wed 16:30 | 2005.60 | 2006.00 | 2004.90 | 2005.20 |
| Wed 18:00 to Thu 09:30 (all bars) | mid high 2,018.40; mid low 1,996.20 | | | |
| Thu 10:00 (exit) | 2012.30 | — | — | — |

1. **Size.** Reference 2,005.05; distance 15.05; 1,000 ÷ 1,505 = 0.6645, so **0.66 lots**.
2. **Entry:** the ask 2,005.00 + 0.15 = **2,005.15**, at 16:00 Wednesday.
3. **Bars to the exit.**
   - The lowest bid low is at least 1,995.90: 1,996.20 less half the spread, which is at most 0.30, in the 18:00 half-hour. That is above 1,990.00.
   - The highest bid high is at most 2,018.25, below 2,030.00.
   - The 16:30 bar contains 16:50–17:00, when FTMO is closed. Its range touches neither level **(F24)**.
4. **Exit:** the 10:00 bar's open bid = 2,012.30 − 0.15 = **2,012.15.**
5. **Gross:** (2,012.15 − 2,005.15) × 66 = **+462.00.**
6. **Commission:** 1.85 + 1.86 = **3.71.**
7. **Swap.**
   - One rollover is held: 17:00 Wednesday, 00:00 Thursday platform time.
   - It is Wednesday's, charged ×3: −85 × 0.01 × 100 × 0.66 × 3 = **−168.30.**
8. **Net:** 462.00 − 3.71 − 168.30 = **+289.99.**
9. **R:** R_fill = 289.99 ÷ (15.15 × 66 = 999.90) = **0.2900**; R_nom **0.2900**.
10. **FTMO days.**
    - **Opened:** 16:00 New York is 21:00 Prague Wednesday, so Wednesday 18 March is a trading day.
    - **Swap:** charged at 22:00 Prague, so in Wednesday's FTMO day, before Prague midnight at 19:00 New York.
    - **Closed:** 10:00 New York is 15:00 Prague Thursday, so the close is in Thursday's day.

### T05 — Long; a gap through the stop at the weekend reopen

**Week:** Friday 23 to Sunday 25 January 2026, standard time.

**Intent** at the close of the 12:30 bar on Friday (13:00): long, stop 2,040.00, target 2,070.00, no time exit.
- The fill at 13:00 is before 14:50, so R2.6 allows it.

| Bar | O | H | L | C |
|---|---|---|---|---|
| Fri 12:30 (decision) | 2049.60 | 2050.40 | 2049.20 | 2050.00 |
| Fri 13:00 (fill) | 2050.05 | 2051.00 | 2049.50 | 2050.70 |
| Fri 13:30 to 16:30 (all bars) | mid high 2,052.80; mid low 2,046.10 | | | |
| Sun 18:00, 5-minute bar (FTMO closed until 18:05) | 2036.00 | 2036.50 | 2035.80 | 2036.40 |
| Sun 18:05, 5-minute bar | **2036.40** | 2036.90 | 2035.10 | 2036.50 |

1. **Size.** Reference 2,050.15; distance 10.15; 1,000 ÷ 1,015 = 0.9852, so **0.98 lots**.
2. **Entry:** the ask 2,050.05 + 0.15 = **2,050.20**.
3. **Friday's bars:** the lowest bid low is 2,045.95, above the stop.
4. **The reopen.**
   - FTMO reopens at 18:05.
   - The 18:00 5-minute bar is OANDA's and is not tradable on FTMO, so it is ignored **(F23)**.
   - The 18:05 bar's open bid is 2,036.40 − 0.30 = **2,036.10** (the 18:00 half-hour spreads 0.60). That is below the stop, so **the stop fills at 2,036.10** (R2.3).
5. **Gross:** (2,036.10 − 2,050.20) × 98 = **−1,381.80.**
6. **Commission:** 2.81 + 2.79 = **5.60.**
7. **Swap.**
   - Friday's rollover (17:00 Friday, 00:00 Saturday platform time) is held, ×1: −85 × 0.98 = **−83.30.**
   - There is no rollover on Saturday or Sunday.
8. **Net:** **−1,470.70.**
9. **R:** R_fill = −1,470.70 ÷ (10.20 × 98 = 999.60) = **−1.4713**; R_nom **−1.4707**.
10. **FTMO day of the loss.**
    - 18:05 Sunday New York is 00:05 Prague **Monday 26 January**.
    - So the whole gap loss falls in Monday's FTMO day, against the balance at Prague midnight, which was 18:00 Sunday New York, before the reopen.

### T06 — Long; an entry due inside the daily break, filled at the reopen; a normal winter week

**Week:** Tuesday 13 January 2026.

**Intent** at the close of the 16:30 bar (17:00): long, stop 1,997.00, target 2,010.00.
- 17:00 falls inside FTMO's break (16:50–18:05). The break is 75 minutes, so R2.6 does not apply, and the order waits (R2.5).

| Bar | O | H | L | C |
|---|---|---|---|---|
| 16:30 (decision) | 2001.80 | 2002.40 | 2001.20 | 2002.00 |
| 18:05, 5-minute bar (fill) | **2002.60** | 2003.10 | 2002.20 | 2002.90 |
| 18:05 to 20:30 (all bars) | mid high 2,009.80; mid low 1,998.40 | | | |
| 21:00 | 2009.50 | **2010.40** | 2009.10 | 2010.10 |

1. **Size.**
   - The reference uses the spread of the fill's half-hour (18:00–18:30, 0.60): 2,002.00 + 0.30 = 2,002.30.
   - Distance 5.30; 1,000 ÷ 530 = 1.8868, so **1.88 lots**.
2. **Entry:** the 18:05 open ask = 2,002.60 + 0.30 = **2,002.90.**
3. **Bars.**
   - The lowest bid low to 20:30 is 1,998.10, above the stop. That uses 0.60 in the 18:00 half-hour; with 0.30 later the bid lows are higher.
   - 21:00: the bid high 2,010.25 ≥ 2,010.00, so **target at 2,010.00.**
4. **Gross:** (2,010.00 − 2,002.90) × 188 = **+1,334.80.**
5. **Commission:** 5.27 + 5.29 = **10.56.**
6. **Swap:** none. The 17:00 rollover came before the fill.
7. **Net:** **+1,324.24.**
8. **R:**
   - R_fill = 1,324.24 ÷ (5.90 × 188 = 1,109.20) = **1.1939**;
   - R_nom = **1.3242**.
   - **The two differ by 0.13R.** The fill came 0.60 above the reference, after the break, so the trade risked $1,109 rather than the $1,000 planned **(F8, F9)**.

### T07 — The Friday refusal (R2.6), at the fill instant; a normal winter week

**Week:** Friday 6 February 2026. The weekend closure starts at 16:50 New York, so **new positions are refused for fills in [14:50, 16:50)** (F15).

**(a) Allowed.** Intent at the close of the 14:00 bar (14:30): long, stop 2,040.00, target 2,052.00. The fill at 14:30 is before 14:50.

| Bar | O | H | L | C | Bid L | Bid H |
|---|---|---|---|---|---|---|
| 14:00 (decision) | 2044.60 | 2045.30 | 2044.10 | 2045.00 | — | — |
| 14:30 (fill) | 2045.10 | 2047.00 | 2044.50 | 2046.80 | 2044.35 | 2046.85 |
| 15:00 | 2046.80 | 2052.40 | 2046.20 | 2051.90 | 2046.05 | **2052.25** |

1. **Size.** Reference 2,045.15; distance 5.15; 1,000 ÷ 515 = 1.9417, so **1.94 lots**.
2. **Entry:** the ask 2,045.10 + 0.15 = **2,045.25**, at 14:30.
3. **The 15:00 bar:** the bid high 2,052.25 ≥ 2,052.00, and the bid low stays above the stop. **Target at 2,052.00.**
4. **Gross:** 6.75 × 194 = **+1,309.50.**
5. **Commission:** 5.55 + 5.57 = **11.12.**
6. **Net:** **+1,298.38.**
7. **R:** R_fill = 1,298.38 ÷ 1,018.50 = **1.2748**; R_nom **1.2984**.

**(b) Refused.** Suppose the same intent came at the close of the 14:30 bar (15:00) instead.
- The fill would be at 15:00, inside [14:50, 16:50). **The entry is refused.**
- It is logged as a refusal, giving the rule and the closure (Friday 16:50 New York).
- No position opens and no cost is charged.

**(c) The boundary, with 5-minute bars.**
- An intent at the close of the 14:40 bar fills at 14:45: allowed.
- An intent at the close of the 14:45 bar would fill at 14:50: refused, because the interval is closed at its start.

### T08 — Short, target; a summer week

**Week:** Tuesday 12 May 2026. New York UTC−4, Prague UTC+2, platform UTC+3.

**Intent** at the close of the 11:00 bar (11:30): short, stop 2,318.00, target 2,300.00.

| Bar | O | H | L | C | Ask L | Ask H |
|---|---|---|---|---|---|---|
| 11:00 (decision) | 2311.20 | 2312.40 | 2310.80 | 2312.00 | — | — |
| 11:30 (fill) | 2311.90 | 2313.00 | 2308.50 | 2309.00 | 2308.65 | 2313.15 |
| 12:00 | 2309.00 | 2309.80 | 2303.20 | 2304.00 | 2303.35 | 2309.95 |
| 12:30 | 2304.00 | 2305.10 | 2299.70 | 2300.50 | **2299.85** | 2305.25 |

1. **Size.** Reference = bid 2,312.00 − 0.15 = 2,311.85; distance 6.15; 1,000 ÷ 615 = 1.6260, so **1.62 lots**.
2. **Entry:** the bid 2,311.90 − 0.15 = **2,311.75.**
3. **Bars.**
   - A short's target triggers when the ask's low reaches it, and its stop when the ask's high does.
   - 12:30: the ask low 2,299.85 ≤ 2,300.00, and no ask high reaches 2,318.00. **Target at 2,300.00.**
4. **Gross:** (2,311.75 − 2,300.00) × 162 = **+1,903.50.**
5. **Commission:** 5.24 + 5.22 = **10.46.**
6. **Net:** **+1,893.04.**
7. **R:** R_fill = 1,893.04 ÷ (6.25 × 162 = 1,012.50) = **1.8697**; R_nom **1.8930**.

### T09 — Long, time exit after N bars (F10); a normal winter week

**Week:** Wednesday 4 February 2026.

**Intent** at the close of the 09:30 bar (10:00): long, stop 2,030.00, target 2,050.00, **exit after 3 bars.**

| Bar | O | H | L | C | Bid L | Bid H |
|---|---|---|---|---|---|---|
| 09:30 (decision) | 2035.40 | 2036.30 | 2035.00 | 2036.00 | — | — |
| 10:00 (fill; bar 1) | 2036.20 | 2038.00 | 2035.10 | 2037.50 | 2034.95 | 2037.85 |
| 10:30 (bar 2) | 2037.50 | 2039.20 | 2036.80 | 2038.90 | 2036.65 | 2039.05 |
| 11:00 (bar 3) | 2038.90 | 2040.10 | 2038.00 | 2039.60 | 2037.85 | 2039.95 |
| 11:30 (exit) | **2039.70** | — | — | — | — | — |

1. **Size.** Reference 2,036.15; distance 6.15; **1.62 lots.**
2. **Entry:** the ask 2,036.20 + 0.15 = **2,036.35.**
3. **Counting.**
   - The fill bar is bar 1. Bars are counted on the data's grid, so a bar that holds FTMO's closed minutes still counts.
   - Flat at bar 3's close (11:30), filled at bar 4's open on the closing side.
   - No bid low reaches 2,030.00 and no bid high reaches 2,050.00 in bars 1 to 3.
4. **Exit:** the bid 2,039.70 − 0.15 = **2,039.55.**
5. **Gross:** 3.20 × 162 = **+518.40.**
6. **Commission:** 4.62 + 4.63 = **9.25.**
7. **Net:** **+509.15.**
8. **R:** R_fill = 509.15 ÷ (6.35 × 162 = 1,028.70) = **0.4949**; R_nom **0.5092**.

### T10 — Short, time exit after N bars, falling due at the Friday close (R2.5)

**Week:** Friday 27 February to Sunday 1 March 2026, standard time.

**Intent** at the close of the 12:30 bar on Friday (13:00): short, stop 2,066.00, target 2,045.00, **exit after 8 bars.**
- The fill at 13:00 is before 14:50, so R2.6 allows it.

| Bar | O | H | L | C |
|---|---|---|---|---|
| Fri 12:30 (decision) | 2057.20 | 2058.40 | 2056.90 | 2058.00 |
| Fri 13:00 (fill; bar 1) | 2058.10 | — | — | — |
| Fri 13:00 to 16:30 (bars 1 to 8, all bars) | mid high 2,061.40; mid low 2,050.20 | | | |
| Sun 18:00, 5-minute bar (FTMO closed until 18:05) | 2052.00 | 2052.60 | 2051.70 | 2052.40 |
| Sun 18:05, 5-minute bar (exit) | **2052.40** | 2053.00 | 2052.10 | 2052.80 |

1. **Size.** Reference = bid 2,058.00 − 0.15 = 2,057.85; distance 8.15; 1,000 ÷ 815 = 1.2270, so **1.22 lots**.
2. **Entry:** the bid 2,058.10 − 0.15 = **2,057.95.**
3. **Friday's bars:** the ask high is at most 2,061.55 and the ask low at least 2,050.35. Neither level is touched.
4. **The exit falls due at bar 8's close, 17:00 Friday,** inside the weekend.
   - It waits for the reopen (R2.5).
   - The 18:00 bar is ignored **(F23).**
   - It fills at the 18:05 bar's open ask: 2,052.40 + 0.30 = **2,052.70.**
   - Neither level is gapped: the ask is below the stop and above the target.
5. **Gross:** (2,057.95 − 2,052.70) × 122 = **+640.50.**
6. **Commission:** 3.51 + 3.51 = **7.02.**
7. **Swap:** Friday's rollover is held, ×1, short: −27 × 1.22 = **−32.94.**
8. **Net:** **+600.54.**
9. **R:** R_fill = 600.54 ÷ (8.05 × 122 = 982.10) = **0.6115**; R_nom **0.6005**.
10. **FTMO day of the exit:** 18:05 Sunday New York is 00:05 Prague, **Monday 2 March.**

### T11 — Short, wall-clock exit at 16:30 New York (D11's exit, F11); a normal winter week

**Week:** Thursday 15 January 2026.

**Intent** at the close of the 13:30 bar (14:00): short, stop 2,028.00, target 2,008.00, **flat at 16:30.**

| Bar | O | H | L | C |
|---|---|---|---|---|
| 13:30 (decision) | 2020.60 | 2021.10 | 2019.70 | 2020.00 |
| 14:00 (fill) | 2019.90 | — | — | — |
| 14:00 to 16:00 (all bars) | mid high 2,023.10; mid low 2,012.40 | | | |
| 16:30 (exit) | **2014.80** | — | — | — |

1. **Size.** Reference 2,019.85; distance 8.15; **1.22 lots.**
2. **Entry:** the bid 2,019.90 − 0.15 = **2,019.75.**
3. **Bars:** the ask high is at most 2,023.25 and the ask low at least 2,012.55. Neither level is touched.
4. **Exit.**
   - 16:30 is on the 30-minute grid, so the exit fills at the 16:30 bar's open ask: 2,014.80 + 0.15 = **2,014.95.**
   - At 16:45, the draft's old time, the runner would refuse the rule unless it named finer bars (F11, R5.2).
5. **Gross:** 4.80 × 122 = **+585.60.**
6. **Commission:** 3.45 + 3.44 = **6.89.**
7. **Swap:** none, because the position is flat before 17:00.
8. **Net:** **+578.71.**
9. **R:** R_fill = 578.71 ÷ (8.25 × 122 = 1,006.50) = **0.5750**; R_nom **0.5787**.

### T12 — Long, the rule's own exit intent, due inside the daily break; a normal winter week

**Week:** Monday 9 February 2026.

**Intent** at the close of the 13:00 bar (13:30): long, stop 2,060.00, target 2,080.00. **The rule's own exit** comes at the close of the 16:30 bar (17:00).

| Bar | O | H | L | C |
|---|---|---|---|---|
| 13:00 (decision) | 2065.20 | 2066.40 | 2064.90 | 2066.00 |
| 13:30 (fill) | 2066.10 | — | — | — |
| 13:30 to 16:30 (all bars; the exit decided at the 16:30 bar's close) | mid high 2,071.20; mid low 2,063.40 | | | |
| 18:00, 5-minute bar (FTMO closed until 18:05) | 2068.80 | 2069.20 | 2068.50 | 2069.00 |
| 18:05, 5-minute bar (exit) | **2069.00** | 2069.60 | 2068.70 | 2069.40 |

1. **Size.** Reference 2,066.15; distance 6.15; **1.62 lots.**
2. **Entry:** the ask 2,066.10 + 0.15 = **2,066.25.**
3. **Bars:** the bid low is at least 2,063.25 and the bid high at most 2,071.05. Neither level is touched.
4. **The exit is due at 17:00, inside FTMO's break** (F12; R2.5).
   - It fills at the reopen's bid: 2,069.00 − 0.30 = **2,068.70.**
5. **Gross:** 2.45 × 162 = **+396.90.**
6. **Commission:** 4.69 + 4.69 = **9.38.**
7. **Swap.**
   - The position is still open at the 17:00 rollover, because its exit fills at 18:05. So Monday's night is charged, ×1: −85 × 1.62 = **−137.70.**
   - A rule that means to avoid the swap must exit before 16:50, as D11 does.
8. **Net:** **+249.82.**
9. **R:** R_fill = 249.82 ÷ 1,012.50 = **0.2467**; R_nom **0.2498**.
10. **FTMO days:**
    - the swap is charged at 23:00 Prague, in Monday's day;
    - the close is at 00:05 Prague, in Tuesday's day.

### T13 — Short, the rule's own exit intent; a summer week

**Week:** Wednesday 10 June 2026.

**Intent** at the close of the 09:00 bar (09:30): short, stop 2,312.00, target 2,290.00. **The rule's exit** comes at the close of the 11:00 bar (11:30).

| Bar | O | H | L | C |
|---|---|---|---|---|
| 09:00 (decision) | 2305.60 | 2306.20 | 2304.60 | 2305.00 |
| 09:30 (fill) | 2304.90 | — | — | — |
| 09:30 to 11:00 (all bars) | mid high 2,307.30; mid low 2,299.10 | | | |
| 11:30 (exit) | **2300.60** | — | — | — |

1. **Size.** Reference = bid 2,304.85; distance 7.15; 1,000 ÷ 715 = 1.3986, so **1.39 lots**.
2. **Entry:** the bid 2,304.90 − 0.15 = **2,304.75.**
3. **Bars:** the ask high is at most 2,307.45 and the ask low at least 2,299.25. Neither level is touched.
4. **Exit:** at the 11:30 bar's open ask: 2,300.60 + 0.15 = **2,300.75.**
5. **Gross:** 4.00 × 139 = **+556.00.**
6. **Commission:** 4.49 + 4.48 = **8.97.**
7. **Net:** **+547.03.**
8. **R:** R_fill = 547.03 ÷ (7.25 × 139 = 1,007.75) = **0.5428**; R_nom **0.5470**.

### T14 — Short, a gap through the stop at a news bar (R2.3; the 08:30 release)

**Week:** Friday 6 March 2026, standard time. A US payrolls release at 08:30 New York (a test value).

**Intent** at the close of the 07:30 bar (08:00): short, stop 2,110.00, target 2,090.00.

| Bar | O | H | L | C | Ask O | Ask H |
|---|---|---|---|---|---|---|
| 07:30 (decision) | 2100.80 | 2101.30 | 2099.60 | 2100.00 | — | — |
| 08:00 (fill) | 2099.90 | 2101.20 | 2098.70 | 2100.40 | — | 2101.35 |
| 08:30 (the release bar) | **2114.60** | 2119.00 | 2112.80 | 2116.20 | **2114.75** | 2119.15 |

1. **Size.** Reference = bid 2,099.85; distance 10.15; **0.98 lots.**
2. **Entry:** the bid 2,099.90 − 0.15 = **2,099.75.**
3. **The 08:30 bar opens beyond the stop.**
   - The 08:00 bar closed at 2,100.40, before the release. The 08:30 bar's first price came after it.
   - The ask at its open, 2,114.75, is above 2,110.00, so the stop is gapped.
   - **It fills at 2,114.75,** the first price beyond it on the closing side (R2.3, F5).
4. **Gross:** (2,099.75 − 2,114.75) × 98 = **−1,470.00.**
5. **Commission:** 2.88 + 2.90 = **5.78.**
6. **Net:** **−1,475.78.**
7. **R:** R_fill = −1,475.78 ÷ (10.25 × 98 = 1,004.50) = **−1.4692**; R_nom **−1.4758**.

**What bars cannot show (F25).**
- If the provider's 08:30 bar had opened on a price from before the release, say 2,100.50, the jump would sit inside the bar.
- Convention 4 would then fill the stop at its level, 2,110.00. The net would be −$1,010.27 rather than −$1,475.78.
- That is the 4 September case R2.3 was written for, and bars alone cannot tell the two apart. 07 §13 F25 gives the fix.

### T15 — Long, a target gapped through at the reopen (R2.3); a summer week

**Week:** Friday 10 to Sunday 12 April 2026. New York UTC−4, Prague UTC+2.

**Intent** at the close of the 11:00 bar on Friday (11:30): long, stop 2,280.00, target 2,300.00.

| Bar | O | H | L | C |
|---|---|---|---|---|
| Fri 11:00 (decision) | 2285.30 | 2286.40 | 2285.00 | 2286.00 |
| Fri 11:30 (fill) | 2286.10 | — | — | — |
| Fri 11:30 to 16:30 (all bars) | mid high 2,293.40; mid low 2,283.10 | | | |
| Sun 18:00, 5-minute bar (FTMO closed) | 2305.40 | 2306.20 | 2305.10 | 2306.00 |
| Sun 18:05, 5-minute bar | **2306.00** | 2306.80 | 2305.60 | 2306.50 |

1. **Size.** Reference 2,286.15; distance 6.15; **1.62 lots.**
2. **Entry:** the ask 2,286.10 + 0.15 = **2,286.25.**
3. **Friday:** the bid low is at least 2,282.95 and the bid high at most 2,293.25. Neither level is touched.
4. **The reopen.**
   - The 18:05 bar's open bid is 2,306.00 − 0.30 = 2,305.70, above the target.
   - **The target fills at 2,300.00,** never better (R2.3).
5. **Gross:** 13.75 × 162 = **+2,227.50.**
6. **Commission:** 5.19 + 5.22 = **10.41.**
7. **Swap:** Friday's rollover is held, ×1, long: **−137.70.**
8. **Net:** **+2,079.39.**
9. **R:** R_fill = 2,079.39 ÷ 1,012.50 = **2.0537**; R_nom **2.0794**.
10. **FTMO day of the close:** 18:05 Sunday New York is 00:05 Prague, **Monday 13 April.**

### T16 — Short over the triple-swap night (R2.4, short); a normal winter week

**Week:** Wednesday 21 to Thursday 22 January 2026.

**Intent** at the close of the 15:00 bar on Wednesday (15:30): short, stop 2,045.00, target 2,020.00, **flat at 10:00 on Thursday.**

| Bar | O | H | L | C |
|---|---|---|---|---|
| Wed 15:00 (decision) | 2035.60 | 2036.10 | 2034.70 | 2035.00 |
| Wed 15:30 (fill) | 2034.90 | — | — | — |
| Wed 15:30 to Thu 09:30 (all bars) | mid high 2,041.20; mid low 2,027.60 | | | |
| Thu 10:00 (exit) | **2029.40** | — | — | — |

1. **Size.** Reference = bid 2,034.85; distance 10.15; **0.98 lots.**
2. **Entry:** the bid 2,034.90 − 0.15 = **2,034.75.**
3. **Bars.**
   - The highest ask is at most 2,041.50: the mid high plus 0.30 if the high fell in the 18:00 half-hour. That is below 2,045.00.
   - The lowest ask low is at least 2,027.75, above 2,020.00.
4. **Exit:** the 10:00 bar's open ask: 2,029.40 + 0.15 = **2,029.55.**
5. **Gross:** 5.20 × 98 = **+509.60.**
6. **Commission:** 2.79 + 2.78 = **5.57.**
7. **Swap:** Wednesday's rollover, ×3, short: −27 × 0.98 × 3 = **−79.38.**
8. **Net:** **+424.65.**
9. **R:** R_fill = 424.65 ÷ (10.25 × 98 = 1,004.50) = **0.4227**; R_nom **0.4247**.

### T17 — Across Prague midnight in the October split week (R3.1)

**Week:** Tuesday 28 October 2025.
- EU daylight time ended on 26 October; US daylight time ends on 2 November.
- So New York is UTC−4, Prague UTC+1 and the platform UTC+3. **Prague midnight is 19:00 New York.**

**Intent** at the close of the 18:00 bar (18:30): long, stop 2,394.00, target 2,415.00.

| Bar | O | H | L | C | Bid O | Bid L |
|---|---|---|---|---|---|---|
| 18:00 (decision) | 2399.10 | 2400.40 | 2398.80 | 2400.00 | — | — |
| 18:30 (fill) | 2400.20 | 2401.00 | 2397.80 | 2398.20 | — | 2397.65 |
| 19:00 | 2398.20 | 2398.90 | 2393.70 | 2394.50 | 2398.05 | **2393.55** |

1. **Size.** The fill's half-hour is 18:30–19:00, spread 0.30. Reference 2,400.15; distance 6.15; **1.62 lots.**
2. **Entry:** the ask 2,400.20 + 0.15 = **2,400.35**, at 18:30.
3. **The 19:00 bar.**
   - The bid low, 2,393.55, reaches the stop.
   - The bid open, 2,398.05, is above it, so there is no gap.
   - **Stop at 2,394.00.**
4. **Gross:** −6.35 × 162 = **−1,028.70.**
5. **Commission:** 5.44 + 5.43 = **10.87.**
6. **Net:** **−1,039.57.**
7. **R:** R_fill = −1,039.57 ÷ 1,028.70 = **−1.0106**; R_nom **−1.0396**.
8. **FTMO days.**
   - **Opened:** 18:30 New York is 23:30 Prague **Tuesday**, so Tuesday 28 October is a trading day. Its entry commission (5.44) counts in Tuesday's day.
   - **Stopped:** inside the 19:00 bar, so at or after 00:00 Prague **Wednesday**. The realised loss and the exit commission (−1,034.13) count against Wednesday's balance at Prague midnight. That balance is $99,994.56, because a floating loss does not enter a balance.
   - **In a normal week** (Tuesday 4 November 2025, both on standard time), Prague midnight is 18:00 New York. The same trade would open at 00:30 Prague Wednesday, and both legs would fall in Wednesday's day.

### T18 — A market entry after the weekend gap (R2.3, third bullet; F21)

**Week:** Friday 20 to Sunday 22 February 2026, standard time.

**Intent** at the close of Friday's 16:30 bar (17:00): long, stop 2,020.00, target 2,045.00.
- The order is due at 17:00 Friday, inside the weekend, so it waits for the reopen (R2.5).
- R2.6 looks at the fill instant, Sunday 18:05, which is not before a closure, so it allows it (F15).

| Bar | O | H | L | C |
|---|---|---|---|---|
| Fri 16:30 (decision) | 2029.40 | 2030.20 | 2029.10 | 2030.00 |
| Sun 18:00, 5-minute bar (FTMO closed) | 2033.00 | 2033.50 | 2032.80 | 2033.40 |
| Sun 18:05, 5-minute bar (fill) | **2033.40** | 2034.10 | 2033.00 | 2033.90 |
| Sun 18:05 to 20:30 (all bars) | mid high 2,041.80; mid low 2,029.40 | | | |
| Sun 21:00 | 2041.50 | 2045.40 | 2041.00 | 2044.90 |

1. **Size.**
   - The fill's half-hour is 18:00–18:30, spread 0.60. Reference 2,030.00 + 0.30 = 2,030.30.
   - Distance 10.30; 1,000 ÷ 1,030 = 0.9709, so **0.97 lots**.
2. **Entry:** the reopen's ask, 2,033.40 + 0.30 = **2,033.70** (F21: plus half the spread).
   - The bid at the reopen, 2,033.10, is above the stop, so the entry stands (F26).
3. **Bars.**
   - To 20:30, the bid low is at least 2,029.10 and the bid high at most 2,041.65.
   - At 21:00, the bid high is 2,045.25. **Target at 2,045.00.**
4. **Gross:** 11.30 × 97 = **+1,096.10.**
5. **Commission:** 2.76 + 2.78 = **5.54.**
6. **Swap:** none. There is no rollover on Saturday or Sunday, and the trade closes before Monday's.
7. **Net:** **+1,090.56.**
8. **R:**
   - R_fill = 1,090.56 ÷ (13.70 × 97 = 1,328.90) = **0.8206**;
   - R_nom = **1.0906**.
   - The weekend gap raised the risk taken to $1,329, against the $1,000 planned (F8).
9. **If the reopen's bid had been at or below 2,020.00,** the stop would have been on the wrong side of the fill. **The entry is refused and logged** (F26).

### T19 — A size below the minimum: skipped and logged (R2.9)

**Account:** $10,000; risk 0.5% = **$50**. Tuesday 10 February 2026.

**Intent** at the close of the 10:00 bar (10:30), whose close is 2,039.85: long, stop 1,980.00.

1. **Reference:** 2,039.85 + 0.15 = 2,040.00. **Distance:** 60.00.
2. **Lots:** 50 ÷ (60.00 × 100) = 0.0083, which rounds down to 0.00. **That is below the minimum of 0.01.**
3. **Skipped and logged,** with the computed size (0.0083) and the minimum. No position, no cost.
4. **Not rounded up.** At 0.01 lots, the trade would risk 60.00 × 1 = $60, which is 20% over the $50 planned (R2.9's reason).

### T20 — A size exactly at the minimum (R2.9), and a size that floating point gets wrong (F27)

**(a)** **Account:** $10,000; risk 0.5% = **$50**. Tuesday 10 February 2026.

**Intent** at the close of the 10:00 bar (10:30), close 2,039.85: long, stop 1,990.00, target 2,060.00.

| Bar | O | H | L | C | Bid L | Bid H |
|---|---|---|---|---|---|---|
| 10:30 (fill) | 2039.90 | 2045.00 | 2038.20 | 2044.60 | 2038.05 | 2044.85 |
| 11:00 | 2044.60 | 2052.30 | 2044.00 | 2051.80 | 2043.85 | 2052.15 |
| 11:30 | 2051.80 | 2060.40 | 2051.10 | 2059.70 | 2050.95 | **2060.25** |

1. **Size.** Reference 2,040.00; distance 50.00; 50 ÷ 5,000 = 0.0100, so **0.01 lots**: exactly the minimum, and kept.
2. **Entry:** the ask 2,039.90 + 0.15 = **2,040.05.**
3. **11:30:** the bid high 2,060.25 ≥ 2,060.00. **Target at 2,060.00.**
4. **Gross:** 19.95 × 1 = **+19.95.**
5. **Commission.**
   - Entry: 0.000014 × 1 × 2,040.05 = 0.0286, so 0.03.
   - Exit: 0.0288, so 0.03.
   - Total **0.06.** At this size, rounding each fill to the cent raises the commission by about 5% (F6).
6. **Net:** **+19.89.**
7. **R:** R_fill = 19.89 ÷ 50.05 = **0.3974**; R_nom **0.3978**.

**(b) The step and binary floating point.**
- **Account** $29,000; risk 1% = **$290**. Reference 2,010.15, stop 2,000.15, so the distance is 10.00.
- **Lots** = 290 ÷ (10.00 × 100) = **0.29 exactly,** a whole number of steps, so **0.29 lots**.
- **In binary floating point,** 0.29 ÷ 0.01 = 28.999999999999996, which rounds down to 28 steps, or 0.28 lots. That is wrong by a step.
- **The expected answer is 0.29** (F27).

### T21 — A size whose margin exceeds the free margin: refused (R2.9; F17, F28)

**Account at the decision,** Tuesday 17 February 2026, at the close of the 11:00 bar (11:30), whose mid close is 2,000.00:
- balance **$100,000.00**;
- another rule holds a long of **3.00 lots** from 1,990.00.

| Item | Working | Value |
|---|---|---|
| Floating P&L of the open long, at its closing side (bid 1,999.85) | (1,999.85 − 1,990.00) × 300 | +2,955.00 |
| Equity | 100,000.00 + 2,955.00 | 102,955.00 |
| Margin in use, at the long's current fill-side price (ask 2,000.15), 1:15 **(F28)** | 3.00 × 100 × 2,000.15 ÷ 15 | 40,003.00 |
| **Free margin** | 102,955.00 − 40,003.00 | **62,952.00** |

**Intent:** long, stop 1,998.15.
1. **Size.** Reference 2,000.15; distance 2.00; 1,000 ÷ 200 = **5.00 lots** (1% of the balance, F8).
2. **Margin.** 5.00 × 100 × 2,000.15 ÷ 15 = **66,671.67**, which exceeds 62,952.00.
3. **Refused and logged,** with both figures. It is not shrunk to fit: R2.9 says refused.

**The same with stop 1,997.65:** distance 2.50, so 4.00 lots. The margin is 53,337.33, which is within 62,952.00. **Allowed.**

### T22 — A refusal before a holiday close from the session table (R2.6)

**Session table (test values; FTMO's notice for the day is not read):**
- Wednesday 24 December 2025: gold closes at **13:45 New York**;
- it reopens on Thursday 25 December at 18:05.

That is a closure of more than two hours, so **fills in [11:45, 13:45) are refused.**

| Intent at the close of | Fill at | Result |
|---|---|---|
| the 11:00 bar | 11:30 | allowed |
| the 11:30 bar | 12:00 | **refused**, logged with the closure taken from the session table |
| the 12:40 bar (5-minute bars) | 12:45, one hour before the close | **refused** |
| the 11:35 bar (5-minute bars) | 11:40 | allowed |
| the 11:40 bar (5-minute bars) | 11:45 | **refused**: the interval is closed at its start |

**13:45 is off the 30-minute grid.** That changes nothing here, because R2.6 looks at the fill instant (F15). A position open at 13:45 waits for the reopen (R2.5).

### T23 — A stop touched only while FTMO is closed (F24)

**Week:** Thursday 5 February 2026.

**Intent** at the close of the 14:00 bar (14:30): long, stop 2,050.00, target 2,070.00.

| Bar | O | H | L | C | Bid L |
|---|---|---|---|---|---|
| 14:00 (decision) | 2055.30 | 2056.40 | 2055.00 | 2056.00 | — |
| 14:30 (fill) | 2056.10 | — | — | — | — |
| 14:30 to 16:00 (all bars) | mid high 2,058.90; mid low 2,052.40 | | | | ≥ 2,052.25 |
| **16:30 (30-minute)** | 2053.00 | 2053.60 | **2049.90** | 2052.80 | **2049.75** |
| 16:30, 5-minute | 2053.00 | 2053.60 | 2052.20 | 2052.50 | 2052.05 |
| 16:35, 5-minute | 2052.50 | 2053.10 | 2051.90 | 2052.20 | 2051.75 |
| 16:40, 5-minute | 2052.20 | 2052.60 | 2051.40 | 2051.80 | 2051.25 |
| 16:45, 5-minute | 2051.80 | 2052.30 | 2051.10 | 2051.50 | 2050.95 |
| 16:50, 5-minute (FTMO closed) | 2051.50 | 2051.60 | **2049.90** | 2050.40 | 2049.75 |
| 16:55, 5-minute (FTMO closed) | 2050.40 | 2052.90 | 2050.20 | 2052.80 | 2050.05 |
| 18:00, 5-minute (FTMO closed) | 2052.90 | 2053.30 | 2052.60 | 2053.20 | — |
| 18:05, 5-minute | 2053.20 | 2053.80 | 2052.90 | 2053.50 | 2052.60 |
| 18:05 to 19:30 (all bars) | mid high 2,066.90; mid low 2,051.60 | | | | ≥ 2,051.30 |
| 20:00 | 2066.80 | 2070.40 | 2066.20 | 2069.90 | bid H **2,070.25** |

The six 5-minute bars make up the 30-minute bar: O 2,053.00, H 2,053.60, L 2,049.90, C 2,052.80.

1. **Size.** Reference 2,056.15; distance 6.15; **1.62 lots.**
2. **Entry:** the ask 2,056.10 + 0.15 = **2,056.25.**

**(a) With the 5-minute bars,** the 16:50 and 16:55 bars are ignored, because FTMO is closed then.
- No bid low reaches 2,050.00 while FTMO is open.
- The position is held through the break, and pays Thursday's rollover, ×1: **−137.70.**
- At 20:00 the bid high is 2,070.25. **Target at 2,070.00.**
- **Gross:** 13.75 × 162 = +2,227.50.
- **Commission:** 4.66 + 4.69 = 9.35.
- **Net: +2,080.45.**
- **R:** R_fill **2.0548**; R_nom **2.0805**.

**(b) With 30-minute bars only,** the 16:30 bar's bid low, 2,049.75, reaches the stop.
- That bar holds minutes when FTMO is closed, and a stop touched in such a bar is taken (F24).
- **Stop at 2,050.00.** The fill is before 17:00, so there is no swap.
- **Gross:** −6.25 × 162 = −1,012.50.
- **Commission:** 4.66 + 4.65 = 9.31.
- **Net: −1,021.81.**
- **R:** R_fill **−1.0092**; R_nom **−1.0218**.

**The two differ by $3,102.26 on one trade.** That is why F23 pins finer bars around the break.

### T24 — A price exit and a time exit in the same bar (F13)

**Week:** Monday 2 March 2026.

**Intent** at the close of the 10:00 bar (10:30): long, stop 2,094.00, target 2,110.00, **exit after 2 bars.**

| Bar | O | H | L | C | Bid L |
|---|---|---|---|---|---|
| 10:00 (decision) | 2099.30 | 2100.40 | 2099.00 | 2100.00 | — |
| 10:30 (fill; bar 1) | 2100.10 | 2101.50 | 2099.20 | 2100.90 | 2099.05 |
| 11:00 (bar 2) | 2100.90 | 2101.20 | 2093.90 | 2095.10 | **2093.75** |
| 11:30 | 2095.30 | — | — | — | — |

1. **Size.** Reference 2,100.15; distance 6.15; **1.62 lots.**
2. **Entry:** the ask 2,100.10 + 0.15 = **2,100.25.**
3. **Bar 2.**
   - Its bid low, 2,093.75, reaches the stop inside the bar.
   - The time exit would act only at its close.
   - **The price exit comes first: stop at 2,094.00.**
4. **Gross:** −6.25 × 162 = **−1,012.50.**
5. **Commission:** 4.76 + 4.75 = **9.51.**
6. **Net:** **−1,022.01.**
7. **R:** R_fill **−1.0094**; R_nom **−1.0220**.
8. **Had the time exit been taken first,** at bar 3's open bid of 2,095.15, the net would be −835.71. F13 leans against the rule by $186.30.

---

## What the cases cover

| 07 item | Its proof, as 07 states it | Cases |
|---|---|---|
| R2.1 | a bar where the mid stays above a long's stop and the bid reaches it | T02 |
| R2.2 | both levels in one bar: no finer data (stop), finer data (target) | T03, T03b |
| R2.3 | gaps at a weekend reopen and at a news bar, both sides; a target gapped; an entry after a gap | T05 (long stop, weekend), T14 (short stop, news), T15 (target), T18 (entry) |
| R2.4 | a trade over a triple-swap night, long and short | T04 (long), T16 (short); single nights in T05, T10, T12, T15 and T23a |
| R2.5 | orders due in the break and at a Friday close, filled at the reopen | T06 (entry, 17:00), T12 (exit, 17:00), T10 (exit, Friday 17:00), T18 (entry, Friday 17:00). "16:55" cannot fall due on 30-minute bars; on 5-minute bars it is the same case as T12 |
| R2.6 | refused at 15:00 on a Friday; refused an hour before a holiday close | T07, T22 |
| R2.9 | sizes under the minimum, at it, and at the margin limit | T19, T20, T21 |
| R3.1 | FTMO's day across the DST weeks | T04 (March split), T17 (October split), T05, T10 and T15 (Monday's day from a Sunday reopen) |
| Exit types | target, stop, time after N bars, wall clock, the rule's own; long and short | T01, T08; T02, T03; T09, T10; T04, T11; T12, T13 |
| F-fixes | each fix of 07 §13 in at least one case | F1–F3 and F8–F9 in every case; F4 at 0; F6 in T20; F7 in T04 and T16; F10 in T09 and T10; F11 in T11; F13 in T24; F15 in T07, T18 and T22; F17 and F28 in T21; F21 and F26 in T18; F23 in T05, T06, T10, T12, T15, T18 and T23; F24 in T23; F25 in T14; F27 in T20b |

**Not yet a case:**
- **A stated slippage figure (R2.10, F4).** It waits for R2.10's table, or for a registration's stated figure.
- **A spread that is not a whole number of steps (F3).** It is added when the bench's spread table exists.
- **An H4 bar over several spread half-hours (F2).** It waits for an H4 rule.

---

## The findings

They are listed in full, each with the fix 07 needs, in 07 §13 on the audit branch:
- F1–F4 and F6–F11: entries, spreads, rounding, slippage, commission, swap, sizing, R and time exits;
- F13: the order of exits;
- F17: margin;
- F21: the gap entry's wording;
- F23–F24: the venue's break against the data's;
- **from T07 to T24 (17 December):**
  - **F25:** a news jump inside a bar;
  - **F26:** an entry whose stop is already passed, or nearer than the venue's stops level;
  - **F27:** rounding a size down in exact arithmetic;
  - **F28:** the margin in use.

F5, F12, F14 to F16, F18 to F20 and F22 are either settled by 07 as written or too minor to hold a case. 07 §13 says which.

**The operator's choices of 17 December:**
- R_fill is the statistic, with R_nom reported beside it (F9);
- size is computed on the balance at the decision (F8);
- the other fixes stand as written.
