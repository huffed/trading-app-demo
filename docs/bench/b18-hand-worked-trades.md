# B18 — hand-worked trades (07 R7.3)

**Status:** under way, 16 December 2026. 7 of at least 20 cases worked (T01 to T06, with T03 in two versions); the rest are planned below.
**Author:** the audit side, not the engine's author (the operator, 16 December: "you build the checks the engine's author should not").
**Source:** `review/07-bench-requirements.md` on `origin/review/skeptical-audit-2026-10` (at `e56a54a`), and nothing else. I have not read the bench's code, and will not until B18 is matched against it.
**Where it lands:** this worksheet is the table with each step. Once dev-setup's plan names the trade and bar types and the pin format, it becomes a fixture and a test that reads it (R7.3's proof), and moves to wherever that plan puts it.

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
| Risk a trade | 1% of the balance at the decision = $1,000 | test value **(F8)** |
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
10. **R** is reported two ways, because 07 does not choose **(F9)**:
    - **R_fill** = net P&L ÷ (|entry fill − stop| × lots × 100);
    - **R_nom** = net P&L ÷ the $1,000 risked.
11. **Net P&L** = gross − commission on both fills + swap. The spread is already inside the fills.
12. **The FTMO day** of an event is its Prague date (R3.1). Prague midnight is 18:00 New York, except in the weeks when US and EU DST differ, when it is 19:00.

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

---

## Planned cases (to reach R7.3's coverage)

| Case | What it covers | R7.3 / 07 item |
|---|---|---|
| T07 | Friday refusal: decision 14:30 (fill at 14:30 allowed), decision 15:00 (fill refused; event logged) | R2.6, the boundary at 14:50 |
| T08 | Short, target | exit type, short |
| T09 | Long, time exit after N bars | exit type; the bar count **(F10)** |
| T10 | Short, time exit after N bars | exit type |
| T11 | Short, wall-clock exit | exit type |
| T12 | Long, the rule's own exit intent | exit type |
| T13 | Short, the rule's own exit intent | exit type |
| T14 | Short, a gap through the stop at a news bar (08:30 release) | R2.3, both sides |
| T15 | Long, a target gapped through at the reopen (fills at the target, never better) | R2.3 |
| T16 | Short over the triple-swap night | R2.4, short |
| T17 | A trade across Prague midnight in the October split week (26–30 October 2026) | R3.1, the fourth kind of DST week |
| T18 | A market entry after the Sunday reopen (fills at the reopen ask) | R2.3 third bullet **(F21)** |
| T19 | A size below the minimum: skipped and logged | R2.9 |
| T20 | A size exactly at the minimum | R2.9 |
| T21 | A size whose margin exceeds the free margin: refused | R2.9 **(F17)** |
| T22 | A refusal an hour before a holiday close from the session table | R2.6 |
| T23 | A stop touched only in 16:50–17:00, inside an OANDA bar, when FTMO is closed | **(F24)** |
| T24 | A price exit and a time exit in the same bar | **(F13)** |

---

## The findings so far

They are listed in full, each with the fix 07 needs, in 07 §13 on the audit branch:
- F1–F4 and F6–F11: entries, spreads, rounding, slippage, commission, swap, sizing, R and time exits;
- F13: the order of exits;
- F17: margin;
- F21: the gap entry's wording;
- F23–F24: the venue's break against the data's.

F5, F12, F14 to F16, F18 to F20 and F22 are either settled by 07 as written or too minor to hold a case. 07 §13 says which.
