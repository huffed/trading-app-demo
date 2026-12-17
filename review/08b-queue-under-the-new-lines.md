# 08b — The queue under the new lines (draft)

**Date:** 2026-12-17 · **Status:** a draft for the operator, and proposals only. Section 5 of the operator's message of 17 December.

**How it was made:**
- Desk research: papers and arithmetic, no market data.
- The reading was done by a research agent on my brief.
- **I rechecked the arithmetic** of every figure in §2, §3's turn of the month, and §5's portfolio and pass-line figures. I did not re-read the papers. The sources list (§7) says which were read in full, which by abstract only, and which are from memory.
- No page on ftmo.com was read.

**The new question** (the operator): which registered rule, or registered portfolio of rules, reaches SR 1 net of FTMO's costs, with a hold-out long enough to prove it?

> **17 December, after the second review of 07a §3 (its H3):** gold's hold-out (2007–2014) is clean proof only for an effect whose published sample ended before 2007. Inside a published sample, the authors searched those years.
> - Of the members below, only **the turn of the month** (McConnell and Xu's sample ends in 2005) has a clean hold-out.
> - **These do not:**
>   - D4 and D11 (Donati and Jung, 2001–2018);
>   - MM and CAL (Baltussen et al., to 2020; Gao et al., 1993–2013; Li et al., 2005–2017);
>   - trend (Moskowitz et al., 1985–2009; Hurst et al., to 2016);
>   - reversal (1999–2016).
> - Their proof must come from the years after their samples. 07a §3's legs are being redesigned for that (BLOCKED ON YOU, 17 December).

---

## 1. The answer in brief

- **No single published daily or multi-day effect is expected to reach a net SR of 1 on FTMO.** Three came close in their own papers, and all three have since gone or reversed, by their authors' own later work or close follow-ups:
  - the overnight drift at the European open, after negative closing order flow (Boyarchenko, Larsen and Whelan): net SR 1.10 over 2004–2020, about zero over 2021–2025;
  - the pre-FOMC drift (Lucca and Moench): SR 1.14 over 1994–2011, essentially gone after 2015;
  - the FOMC cycle (Cieslak, Morse and Vissing-Jorgensen): SR 0.92 over 1994–2016, reversed over 2017–2021.
- **FTMO's swaps sink effects held for days.** On the provisional figures (§2), the swap costs about 0.2 SR units a market a year beyond the interest rate. Published single-market trend is about 0.4 SR. Carry gets 10–35% of the rate gap the swaps imply.
- **Effects held inside one session pay no swap, but barely clear the spread.** They earn 1.5–5 bp a trade gross, against 0.9–4 bp of round-trip cost.
- **Central net SR, after costs and decay, is −1 to 0.3 per effect.** The best:
  - turn of the month on indices, 0.3;
  - MM, 0.2;
  - gold's London-morning decline (D4's direction), 0.2.
- **A portfolio of the survivors, at equal risk, reaches about 0.3–0.4 on decayed sizes,** and 1.2–1.5 on the papers' own sizes. **Whether the effects have decayed is the whole question.**
- **The in-sample, 2015 to July 2026, is mostly after the papers' samples,** so the in-sample kill tests decay directly, before a hold-out is spent. At a true SR of 0.37, a portfolio is stopped in-sample about 80% of the time.

---

## 2. FTMO's costs, as used here (provisional)

**Where they come from:**
- the swap and commission figures of the pin of 15 December, whose raw file is deleted (07b), so they are unverified;
- the spreads: the single readings of 15 December, also unverified.

The January capture replaces both. The figures below are derived summaries. FTMO's per-symbol values are not repeated here.

**Swap beyond the interest rate.** m is the average of the long and short swap, as a percentage a year. For a rule long and short equally often, it is what the swap costs beyond the interest rate:
- forex: 1.1–3.0% a year;
- indices: 3.6–4.9% (one small index 1.8%);
- metals: 5.5–12%, with gold 5.5%;
- **median m/σ: 0.22 SR units a market** (range 0.09–0.48).

**Energy swaps look wrong** (short Brent receiving about 67% a year; long natural gas paying about 155%). They may be a roll adjustment caught on the day. No energy rule is costed on them.

**Carry.** The swaps imply the interest-rate gap, and pass on only part of it to the carry side:
- USD/MXN: 10%;
- USD/ZAR: 25%;
- AUD/JPY: 32%.

**Round trips, swap excluded:**
- **gold:** about 1.7 bp (spread 1.4 bp plus commission 0.28 bp); assume 2–4 bp at the 18:05 reopen;
- **US500:** 0.9 bp;
- **GER40:** 1.5 bp;
- **JP225:** 1.7 bp;
- **UK100:** 5.6 bp, read out of hours;
- **silver:** 11.5 bp;
- **platinum:** 67.6 bp;
- **forex majors:** 0.6–1.2 bp, depending on whether the $5 is charged per side.

---

## 3. The effects, ranked by central net SR

"Decay" means McLean and Pontiff's haircuts (26% out of sample, 58% after publication) wherever no specific later evidence exists. That is a convention: their numbers come from US stocks.

| # | Effect | Published (sample) | Since | Net SR, central (range) | Bets a year | Hold-out years, K |
|---|---|---|---|---|---|---|
| 1 | Turn of the month, 5 indices | 0.15% a day over the 4 days; ≈ SR 0.95 gross (McConnell and Xu, CRSP 1926–2005; 31 of 35 countries) | Mixed: gone in S&P futures after 1990 (Maberly and Waggoner); persistent in S&P, DAX, Nikkei futures 1991–2008 (Carchano and Pardo, search summary). No post-2008 test read | 0.3 (0.1–0.9) | 12 an index | 4–8?, 1.0–1.24 |
| 2 | MM, intraday momentum, 3 indices | 1/N index futures, 6.9% a year, SR 1.73 gross (Baltussen et al., 1974–2020) | Li, Sakkas and Urquhart: out-of-sample R² negative in the DAX, FTSE, Nikkei and S&P 500 (the audit's read) | 0.2 (−0.3–0.9) | ~250 days | 4–8?, 1.0–1.24 |
| 3 | Gold, London-morning decline (D4's direction) | Short 02:00–11:00, 10% a year, SR 0.69 gross; 2013–2018 13.5%, SR 0.86 (Donati and Jung, an MSc thesis, COMEX 2001–2018) | The up-break rule itself has no published test; 2013–2018 was a falling gold market | 0.2 (0–0.6) | ~250 | 8, 1.0 |
| 4 | Trend, FTMO's markets | single market ≈ 0.4 gross (Hurst, Ooi and Pedersen, 1880–2016) | Little evidence asset by asset (Huang et al. 2020, abstract) | 0.1 (−0.1–0.35) | few independent | 8 for forex and metals |
| 5 | Overnight drift, buy the dip | net SR 1.10 (2004–2020) | ≈ 0 over 2021–2025 (the authors, July 2026). Needs futures order flow, which OANDA lacks | 0.1 (0–1.3) | ~126 | 4–8? |
| 6 | Gold drift hours (D11) | 18:00–02:00 +12.3% a year gross (Donati and Jung) | Their costed long leg: SR −0.10 over 2013–2018; the shape holds in only half the years | 0.1 (−0.5–0.8) | ~500 | 8, 1.0 |
| 7 | Index short-term reversal | SR 0.63 gross (Baltussen, van Bekkum and Da, 20 indices, 1999–2016) | none read | 0.1 (−0.1–0.3) | ~250 | 4–8? |
| 8 | Pre-holiday | 0.37% against 0.03% (Ariel, 1963–1982) | t 1.19 for 1990–2019 (Ko and Yang 2024) | ≈ 0 | 9 | — |
| 9 | Cross-sectional momentum | indices SR 0.63 (Asness, Moskowitz and Pedersen, 1978–2011) | — | ≤ 0: a long–short pair pays both swaps, 8–9% a year, about its gross 8.7% | 12 | — |
| 10 | Pre-FOMC drift | SR 1.14 (1994–2011) | gone after 2015 (Kurov et al., abstract) | ≈ 0 | 8 | — |
| 11 | FOMC cycle | SR 0.92 (1994–2016) | reversed in 2017–2021 (Knox and Vissing-Jorgensen 2025) | < 0 | ~26 | — |
| 12 | Carry (forex, index, commodity) | across classes SR 1.49 (Koijen et al., 2012 working paper) | forex flat after 2008 (memory) | ≤ 0 on FTMO's swaps | — | — |
| 13 | Overnight, close to open | 4.6% a year gross (E-mini 2004–2020) | — | < 0: the long swap, about 5.3% a year, exceeds it | 252 | — |
| 14 | CAL, gold into the settlement | R² 0.25%, t 2.95 (Baltussen et al., GC 1984–2020) | — | ≈ −1: about 0.7 bp a trade against 1.7 bp of cost | 252 | 8, 1.0 |

**None reaches K = 1.0 alone.** The hold-out depth beyond gold is unverified: OANDA's index CFDs probably start in 2008–2011, which would give 4–7 hold-out years (H 0.94–1.24). Dev-setup's pull, with the operator's approval, checks it.

**The rows from 6 to 14 are not worth registering alone.** Rows 1 to 5 are worth registering only as members of a portfolio.

---

## 4. The current four: which I would still register

- **CAL: no.**
  - **As a candidate:** the gross effect is below the cost.
  - **As the bench's calibration, which is what it was for:**
    - the gross gold effect, μ/σ of about 0.04 a trade, gives t of about 2 over the 11.5 in-sample years even if the bench is right;
    - so a failure to reproduce it says little.
  - The bench's own checks (B17 to B19) do the calibration's job better.
- **D11: not alone.** Its source's own costed version was negative in 2013–2018. It is a possible portfolio member at about 0.1, adding little.
- **D4: yes, as a portfolio member.** Its short leg was the strongest after 2012, but in a falling market, and the up-break rule is untested. Alone, its central 0.2 is far below K.
- **MM: yes, as a portfolio member.** It is already a portfolio of markets. Li et al.'s negative out-of-sample R² is the case against it. Its recency leg, from 1 May 2020, tests that directly.

**What I would register next, as a proposal: one portfolio,** fixed before any of its in-sample is read. The members:
- turn of the month on five indices;
- MM's index markets, after its cost screen;
- D4;
- trend on the markets whose m/σ is below the median.

They trade different days, hours and markets.

**What it would mean:**
- **Decayed** (about 0.3–0.4, the range of the draft's six- and seven-member portfolios): the in-sample kill stops it about 80% of the time, without spending a hold-out.
- **The papers' sizes holding** (about 1.2 for such a portfolio): it passes the in-sample about 97% of the time.

So the in-sample read is cheap, and it is the decay test.

**It waits on:**
- the January capture (swaps and spreads);
- the pull that settles each market's hold-out depth;
- the operator's word on the recency leg (07a §3).

---

## 5. A portfolio is one registration: how the bench would count and test it (a proposed 07 R6.4)

**R6.4 (proposed) — A portfolio of effects is one registration, one trial and one hold-out evaluation.**
- **Fixed in advance:** the members, their rules, and their risk weights, before any member's data is read.
  - **Equal risk** means equal expected annual volatility in R: a member's risk a trade is proportional to 1 ÷ √(its expected bets a year).
  - The bet rate comes from the rule's definition or its paper, never from the in-sample.
- **The unit is the trading day.**
  - The day's result is the sum of the members' R that day, at their weights.
  - A day with no trade counts as 0, so the SR annualises over all trading days.
  - This differs from R6.3's equal-weight mean of the day's trades, which suits one rule on several markets, not members that trade on different days.
- **The lines are the portfolio's:**
  - K and H on the daily series;
  - the bootstrap by blocks of whole days across all members (R6.2);
  - the effective number of members reported beside it (R6.3).
- **The hold-out is the span where every member has data,** stated in the registration. The shortest member sets it. No member is phased in or dropped after any result is seen.
- **The trial ledger:**
  - the evaluation spends the hold-out for every member;
  - no member is later evaluated alone on it;
  - a member already evaluated alone cannot join.
- **Each member's cost screen,** as MM's, runs before any return is read.
- **The recency leg,** if kept, starts at the latest post-sample start among the members.
- **Proof:** on generated data with set member rates and correlations, the daily-unit SR, its bootstrap interval and the effective count agree with the analytic values. A test also shows that a day with no trade enters as 0.

---

## 6. What is not checked

- **FTMO's figures:**
  - the swap time and the triple-charge day;
  - the energy swaps;
  - the spreads at 02:00, 18:05 and 15:30 New York;
  - whether the forex commission is per side.
- **OANDA's history depth** beyond gold.
- **The literature:**
  - the turn of the month in index futures after 2008;
  - gold's session pattern after 2018;
  - Gao et al.'s SPY effect after 2013;
  - Lustig, Roussanov and Verdelhan, whose NBER copy returned a web page (not worked around).
- **Correlations** between members: reasoned (different hours, markets and days; betas of 0.02–0.04), not measured.

---

## 7. Sources

**Read in full or in the tables used:**
- Donati and Jung (2019);
- Boyarchenko, Larsen and Whelan (NY Fed SR 917), and their Liberty Street post of July 2026;
- Lucca and Moench (SR 512);
- McLean and Pontiff (2016);
- Baltussen, Da, Lammers and Martens (2021);
- Moskowitz, Ooi and Pedersen (2012);
- Hurst, Ooi and Pedersen (2017);
- Asness, Moskowitz and Pedersen (2013), Table I;
- Koijen, Moskowitz, Pedersen and Vrugt (2012 working paper);
- Baltussen, van Bekkum and Da (2019);
- Etula et al. (2020), introduction;
- Ko and Yang (2024);
- Cieslak, Morse and Vissing-Jorgensen (2014 draft);
- Knox and Vissing-Jorgensen (2025).

**Abstract or summary only:**
- McConnell and Xu (2008);
- Kurov, Wolfe and Gilbert (2021);
- Huang et al. (2020);
- Li, Sakkas and Urquhart (2022), whose out-of-sample table the audit read on 16 December;
- Maberly and Waggoner (2000);
- Carchano and Pardo (2011);
- a CFA digest.

**From memory:**
- Cliff, Cooper and Gulen;
- Lou, Polk and Skouras;
- trend and carry after 2012;
- the volatilities used for m/σ.
