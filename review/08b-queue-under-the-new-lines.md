# 08b — The queue under the new lines (draft)

**Date:** 2026-12-17 · **Status:** a draft for the operator, and proposals only. Section 5 of the operator's message of 17 December.

**How it was made:**
- Desk research: papers and arithmetic, no market data.
- The reading was done by a research agent on my brief.
- **I rechecked the arithmetic** of every figure in §2, §3's turn of the month, and §4's portfolio figures (withdrawn on 21 December). I did not re-read the papers. The sources list (§7) says which were read in full, which by abstract only, and which are from memory.
- No page on ftmo.com was read.

**The new question** (the operator): which registered rule, or registered portfolio of rules, reaches SR 1 net of FTMO's costs, with a hold-out long enough to prove it?

> **17 December, after the second review of 07a §3 (its H3):** gold's hold-out (2007–2014) is clean proof only for an effect whose published sample ended before 2007. Inside a published sample, the authors searched those years.
> - Of the members below, only **the turn of the month** (McConnell and Xu's sample ends in 2005) has a clean hold-out.
> - **These do not:**
>   - D4 and D11 (Donati and Jung, 2001–2018);
>   - MM and CAL (Baltussen et al., to 2020; Gao et al., 1993–2013; Li et al., 2005–2017);
>   - trend (Moskowitz et al., 1985–2009; Hurst et al., to 2016);
>   - reversal (1999–2016).
> - Their proof must come from the years after their samples. 07a §3's legs are being redesigned for that (BLOCKED ON YOU, 17 December). *(Done on 21 December: `review/07c-proof-legs.md`.)*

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
  - *(Restated on 21 December at the convention's 58% after publication: about 0.1, below 0, and 0.0. §8.3.)*
- **A portfolio of the survivors, at equal risk, reaches about 0.3–0.4 on decayed sizes,** and 1.2–1.5 on the papers' own sizes. *(Withdrawn 21 December: §8.3 and §8.6 give the restated figures.)* **Whether the effects have decayed is the whole question.**
- **The in-sample, 2015 to July 2026, is mostly after the papers' samples,** so the in-sample kill tests decay directly, before a hold-out is spent. At a true SR of 0.37, a portfolio is stopped in-sample about 80% of the time. *(Withdrawn 21 December: §8.1.)* That read would spend each member's only clean proof span.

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
| 1 | Turn of the month, 5 indices | 0.15% a day over the 4 days; 0.79 gross for the five together, 0.39–1.04 an index (McConnell and Xu's country rows; restated in §8.3) | Mixed: gone in S&P futures after 1990 (Maberly and Waggoner); persistent only in S&P 500 futures, 1991–2008 (Carchano and Pardo, abstract; §8.2). No post-2008 test read | 0.3 (0.1–0.9) | 12 an index | 4–8?, 1.0–1.24 |
| 2 | MM, intraday momentum, 3 indices | 1/N index futures, 6.9% a year, SR 1.73 gross (Baltussen et al., 1974–2020) | Li, Sakkas and Urquhart: out-of-sample R² negative in the DAX, FTSE, Nikkei and S&P 500 (the audit's read) | 0.2 (−0.3–0.9) | ~250 days | 4–8?, 1.0–1.24 |
| 3 | Gold, London-morning decline (D4's direction) | Short 02:00–11:00, 10% a year, SR 0.69 gross; 2013–2018 13.5%, SR 0.86 (Donati and Jung, an MSc thesis, COMEX 2001–2018) | The up-break rule itself has no published test; 2013–2018 was a falling gold market | 0.2 (0–0.6) | ~250 | 8, 1.0 |
| 4 | Trend, FTMO's markets | single market ≈ 0.4 gross (Hurst, Ooi and Pedersen, 1880–2016) | Little evidence asset by asset (Huang et al. 2020, abstract) | 0.1 (−0.1–0.35) | few independent | 8 for forex and metals |
| 5 | Overnight drift, buy the dip | net SR 1.10 (2004–2020) | ≈ 0 over 2021–2025 (the authors, July 2026). Needs futures order flow, which OANDA lacks | 0.1 (0–1.1) | ~126 | 4–8? |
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

*21 December: the last column is superseded. Under 07c a published effect's proof is the years after its sample, not the hold-out. The restated spans are in §8.3.*

**The rows from 6 to 14 are not worth registering alone.** Rows 1 to 5 are worth registering only as members of a portfolio.

---

## 4. The current four: which I would still register

- **CAL: no.**
  - **As a candidate:** the gross effect is below the cost.
  - **As the bench's calibration, which is what it was for:**
    - the gross gold effect, μ/σ of about 0.04 a trade, gives t of about 2 over the 11.5 in-sample years even if the bench is right;
    - so a failure to reproduce it says little.
  - The bench's own checks (B17 to B19) do the calibration's job better.
- **D11: not alone.** Its source's own costed version was negative in 2013–2018. It is a possible portfolio member at about 0.1, adding little. *(Withdrawn 21 December: its central is ≤ 0, and it is not a member. §8.1.)*
- **D4: yes, as a portfolio member.** Its short leg was the strongest after 2012, but in a falling market, and the up-break rule is untested. Alone, its central 0.2 is far below K. *(Restated 21 December: 0.00 at the convention's 58%, 0.22 at 26%. §8.3.)*
- **MM: yes, as a portfolio member.** It is already a portfolio of markets. Li et al.'s negative out-of-sample R² is the case against it. Its recency leg, from 1 May 2020, tests that directly. *(Restated 21 December: Li et al.'s negative R² is for cell B's signal. Cell A's is positive out of sample in Baltussen et al. to 2020. Its proof is May 2020 on, under 07c. §8.2, §8.3.)*

**What I would register next, as a proposal: one portfolio,** fixed before any of its in-sample is read. The members:
- turn of the month on five indices;
- MM's index markets, after its cost screen;
- D4;
- trend on the markets whose m/σ is below the median.

They trade different days, hours and markets.

**What it would mean:**
- **Decayed** (about 0.3–0.4, the range of the draft's six- and seven-member portfolios): the in-sample kill stops it about 80% of the time, without spending a hold-out.
- **The papers' sizes holding** (about 1.2 for such a portfolio): it passes the in-sample about 97% of the time.

So the in-sample read is cheap, and it is the decay test. *(Withdrawn 21 December: §8.1.)*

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
- **The hold-out is the span where every member has data,** stated in the registration. The shortest member sets it. No member is phased in or dropped after any result is seen. *(Replaced 21 December: each member's proof is its own post-sample years, and members enter at their own starts on dates fixed in the registration. 07c §2.4.)*
- **The trial ledger:**
  - the evaluation spends the hold-out for every member;
  - no member is later evaluated alone on it;
  - a member already evaluated alone cannot join.
- **Each member's cost screen,** as MM's, runs before any return is read.
- **The recency leg,** if kept, starts at the latest post-sample start among the members. *(Superseded 21 December by 07c's legs.)*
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

*Added 21 December, read in full (§8.2):* McConnell and Xu (2008); Maberly and Waggoner (2000); Baltussen et al.'s equity, forex and commodity rows; Krohn, Mueller and Whelan (2024, accepted manuscript); Melvin and Prins (2013 draft); Harvey, Mazzoleni and Melone (2025, authors' copy); Breedon and Ranaldo (2012 working paper).

**Abstract or summary only:**
- McConnell and Xu (2008) *(read in full on 21 December)*;
- Kurov, Wolfe and Gilbert (2021);
- Huang et al. (2020);
- Li, Sakkas and Urquhart (2022), whose out-of-sample table the audit read on 16 December;
- Maberly and Waggoner (2000) *(read in full on 21 December)*;
- Carchano and Pardo (2011) *(still abstract only: SSRN refused)*;
- a CFA digest.

**From memory:**
- Cliff, Cooper and Gulen;
- Lou, Polk and Skouras;
- trend and carry after 2012;
- the volatilities used for m/σ.

---

## 8. Addition, 21 December: the review, the papers, six more candidates, and the swap column

The operator's message of 21 December accepted this file as the working draft. The operator picks what is tested:
- CAL is dropped;
- D11 joins only if I can say what it adds;
- D4 and MM are portfolio members;
- the portfolio is the first registration.

It asked for:
- one skeptical pass;
- four papers read in full;
- six candidates read and costed;
- a swap column.

Everything here is desk work: papers and arithmetic, no market data, nothing on ftmo.com.

### 8.1 What the review found, and what changes

One skeptical review ran in a fresh context on 21 December. It found one Critical, two Highs, three Mediums and seven Lows. Each is fixed below or in the line it names.

- **Critical: the proof spans, and the in-sample read, broke the operator's new principle** (a direction's proof comes from data nobody chose it on; 07c).
  - The column "Hold-out years, K" gave the hold-out (2007–2014) as proof for effects whose published samples cover it.
  - §1's last bullet and §4's "What it would mean" had the in-sample read run every member over 2015 to July 2026. That is each member's only clean proof span, so the read could not be undone.
  - **Both are withdrawn.** The proof spans are restated in 8.3. R6.4's hold-out line is replaced by 07c's proof spans.
- **High 1: D4's central 0.2 used the milder haircut.**
  - 08b's own convention takes 58% after publication, and D4's whole proof span (2019 on) is after Donati and Jung.
  - At 58% the paper's daily short nets 0.00. At 26% it nets 0.22.
  - The registered rule, an up-break fade at 6–12 bets a month, has no published test of its own. At its bet rate, the same per-trade edge gives 0.66 times the SR.
  - Restated in 8.3.
- **High 2: MM's central 0.2 followed from no stated haircut, and the case against it misread its source.**
  - Baltussen et al.'s equity rows, now read in full, show cell A's signal positive out of sample in 14 of 17 markets to 2020. The figures are in 8.2.
  - Li, Sakkas and Urquhart's negative out-of-sample R² is for the first half-hour (cell B's signal), on cash indices, 2005–2017.
  - Restated in 8.3 with the haircut shown.
- **Medium 1: the turn of the month.**
  - Its sources were abstracts.
  - Its swap was not shown: about 67 nights a year, long.
  - Its range excluded "gone".
  - Restated in 8.3.
- **Medium 2: D11's "possible member at about 0.1" is unsupported.**
  - At its own bet rate the costs exceed its gross.
  - Its source's costed long leg was −0.10.
  - **Withdrawn: D11's central is ≤ 0.** I cannot say what it adds to the portfolio, so it is not a member (the operator's condition).
- **Medium 3: R6.4's mechanics were incomplete.**
  - No day key was set across sessions.
  - Holds of several days had no daily attribution.
  - The weights ignored σ in R, and several indices sharing one turn-of-month window.
  - The portfolio registration (`review/registrations/P1-portfolio-draft.md`) fixes all three. It sets the day key at the 17:00 New York rollover, attributes a multi-day hold to each day by its close-to-close mark, and weights each member to equal expected annual volatility from its rule's own σ and bet rate.
- **The Lows:**
  - **Carry's pass-through shares** were a selection of the pairs in the provisional file. The conclusion stands.
  - **The forex round trip** is 0.6 bp if FTMO's $5 is per round trip and 1.2 bp if it is per side. Both are carried below.
  - **Row 13 counted the interest rate twice.** The conclusion holds against the markup alone.
  - **Row 5's top, 1.3, exceeded its source's 1.10.** The top is now 1.10.
  - **The header and §4 cited figures and portfolios this file does not hold.** Withdrawn.
  - **CAL's t** implied a shorter sample. CAL is dropped anyway.
  - **§2's m** cannot be reproduced from a public file. The private notes hold the inputs; the January capture replaces them.

### 8.2 The papers, read

The reads were done by two research agents on my brief, with legitimate free copies only. A host that refused, or showed a bot check, was not worked around. The agents' scratch extracts are outside the repository.

- **McConnell and Xu (2008),** read in full: the FAJ article, from McConnell's own publications page.
  - **The window** is the last trading day of the month and the first three of the next.
  - **United States, value-weighted, 1987–2005:** 0.15% a day in the window against −0.00% on days −10 to −2 and +4 to +10 (t 3.78).
  - **By sub-period:** mid-1996 to 2005, 0.14 (t 2.00); 1998–2005, 0.12.
  - **Other countries,** from their Datastream start to January 2006: Germany 0.16, the United Kingdom 0.11, Japan 0.08 and France 0.07. France's t is 1.46, which is not significant.
  - **No Sharpe ratio is given.** The "≈ SR 0.95" in row 1 was arithmetic, not theirs.
- **Maberly and Waggoner (2000),** read in full: Atlanta Fed working paper 2000-11.
  - **S&P 500 futures, 1982–1990:** 0.168% a day in the window against −0.002% (p 0.028).
  - **1991–1999:** 0.079% against 0.049% (p 0.54). Gone, and the same in the cash index.
- **Carchano and Pardo (2011),** abstract only (SSRN refused).
  - Of 188 calendar effects in S&P 500, DAX and Nikkei futures, 1991–2008, only the turn of the month **in the S&P 500** is significant and persistent.
  - Row 1's "persistent in S&P, DAX and Nikkei" overstated it.
- **Li, Sakkas and Urquhart (2022),** abstract only today; every host refused. The MM draft's read of 16 December, from the accepted manuscript, stands:
  - cash indices, 2005–2017;
  - the first half-hour predictor;
  - out-of-sample R² negative in all four markets, with Clark–West significant for the Nikkei and the S&P 500.
- **Baltussen, Da, Lammers and Martens (2021), equity rows,** read in full: the JFE copy on Da's page.
  - **The 1/N** has 17 equity futures, 1982–2020: gross 6.86% a year, σ 3.96%, SR 1.73.
  - **Out-of-sample R² for cell A's signal** (rest of day to the last half-hour, trade the last half-hour into the cash close):
    - S&P 500 2.29%, DAX 0.42%, FTSE 100 2.03%, Nikkei (SGX) 1.20%, Euro Stoxx 50 3.67%;
    - positive and significant in 14 of 17.
  - **By sub-period:** βROD 5.96 (t 4.80) for 1974–99 and 3.98 (6.65) for 2000–20.
  - **Costs:** none, except that the S&P 500 stays positive net at one tick.
  - **The forex legs:** not significant in 2000–20 (β 0.33, t 1.45), and the 1/N earns 0.85% a year gross on a σ of 0.98%.
  - **The commodity legs:** significant in silver, platinum, heating oil and natural gas.

### 8.3 Rows 1, 2, 3 and 6 restated, with each haircut shown

**Assumptions,** stated once:
- σ per index day: 1.00–1.35%;
- index levels: US500 6,500, GER40 24,000, UK100 9,500, JP225 45,000, FRA40 8,000;
- the correlation between indices' turn-of-month windows: 0.7;
- FRA40's round trip: 2 bp (not read).

All cost figures are §2's provisional ones. They are worked privately, and only summaries appear here.

| # | Effect | Gross SR (source) | Net, no haircut | Net at 26% | Net at 58% (the convention after publication) | Proof span under 07c |
|---|---|---|---|---|---|---|
| 1 | Turn of the month, US500, GER40, UK100, JP225, FRA40, equal risk | 0.79 for the five together (per index 0.39–1.04, McConnell and Xu's country rows) | 0.55 | 0.34 | **0.09** | May 2008 on, since Carchano and Pardo's sample (to April 2008) is a later study found alive; Feb 2006 on if registered on McConnell and Xu alone. As far back as OANDA's index history goes |
| 2 | MM, cell A, US500 + GER40 + JP225 | the 1/N's 6.86% a year is each market's mean too (equal weights): 2.72 bp a day a market; σ a market from the 1/N's at a correlation of 0.4–0.5 *(corrected 22 December after the review of §8)* | 0.73–0.81 | 0.35–0.39 | **−0.13 to −0.12** | May 2020 to July 2026, 6.2 years |
| 3 | D4: the paper's daily London-morning short | 0.69 (Donati and Jung 2001–2018) | 0.40 | 0.22 | **0.00** | January 2019 to July 2026, 7.5 years |
| 6 | D11 | 18:00–02:00 long, +12.3% a year gross | — | — | **≤ 0** (costs at its bet rate exceed the gross; its source's costed leg −0.10) | not registered |

- **Row 1's swap:** about 67 nights a year long. It costs about 0.20 SR for the five together, and trading costs about 0.04 more. *(corrected 22 December after the review of §8)* The per-index figures are not given, since with the stated levels they would give FTMO's swaps back.
- **UK100** carries the largest swap and the largest round trip of the five. It is the first index to drop.
- **Row 2's UK100** nets below −1 at every haircut on its round trip, so it is left out. MM's draft already flags UK100's spread as unverified.
- **The registered D4** (the up-break fade, 6–12 bets a month) is lower again unless its per-trade edge is larger than the daily short's. Nothing published says it is.

**What this does to the memberships.**
- **D4 and MM stay as the operator picked them.**
- **Their central under the convention is about 0.**
  - A two-member portfolio at equal risk, with no correlation, has SR (s₁ + s₂)/√2.
  - **So the portfolio's central is negative at the convention: −0.09 at 58%.** It is 0.40–0.43 at 26%, and 0.80–0.86 with no haircut. *(corrected 22 December after the review of §8)* An earlier line here said "0 to 0.3", which its own formula contradicts.
- 07c's route table gives the odds at those values.

### 8.4 The six candidates the queue lacked

Each is costed on §3's footing: the same haircuts, §2's provisional costs, central net SR.

**(a) Krohn, Mueller and Whelan (2024), FX fixings around the clock.** Read in full: the accepted manuscript, January 2023.
- **The trade:**
  - long USD from 17:00 New York to the Tokyo fix, then short until 02:00;
  - long USD from 02:00 to the ECB fix, then short from the London 4 p.m. fix to 17:00.
  - Nine majors, 1999–2019.
- **Gross:** the dollar portfolio earns 4.09 bp a day in the Tokyo trade and 3.51 bp in the Europe trade, with daily σ of 20.5 and 36.2 bp.
  - It falls to 1.45 and 2.11 bp over 2014–2019.
  - The authors find it significantly negative after crossing the dealer bid and ask.
- **Each leg needs two round trips a day.** At the 2014–2019 size that gives:
  - Tokyo: −0.73 to 0.19;
  - Europe: −0.13 to 0.40,

  depending on whether the forex round trip is 1.2 or 0.6 bp.
- **The Tokyo leg starts at 17:00 New York,** inside FTMO's daily break, so it cannot be traded as published.
- **Central: about 0.1** for the Europe leg, and ≤ 0 for Tokyo.
- **Proof:** 2020 on. The sample ends in December 2019.
- **A member at most,** and it shares its hours and its pair with (d).

**(b) Melvin and Prins (2015), equity hedging into the London month-end fix.** Read in full: the November 2013 draft. The published version was abstract only.
- **The trade:** sell a currency in the hour before the 4 p.m. London fix on the month's last business day when its country's equities outperformed over the month.
- **Size:** 10% of relative equity outperformance predicts 14 bp of currency depreciation. In-sample R² 3%, 2004–2012.
- **Bets:** 12 a year a currency.
- **No strategy return, cost or sub-period is given.**
- **On assumed sizes** (a monthly relative equity move of σ 3.5%, an hour's σ of 18 bp), it gives a gross of about 0.75 a currency, about 0.5–0.65 net of costs, and **0.1–0.2 at 58%** *(corrected 22 December after the review of §8)*, before any effect of the 2015 widening of the fix window to five minutes.
- **Proof:** 2013 to July 2026, 13.5 years. That is the longest clean span here, and 2013–2014 lie in our hold-out.
- **A member at most,** as the operator said.

**(c) Harvey, Mazzoleni and Melone (2025), rebalancing pressure.** Read in full: the authors' AFA copy of 15 December 2025. NBER's copy refused.
- **The trade:** a daily position in S&P 500 futures minus 10-year T-note futures, sized by simulated 60/40 rebalancing needs.
- **Size:** gross SR 1.11 for 1997–2023. 0.90 without the 2008–09 and March 2020 crises. Net "close to 1" by the authors' cost assumption.
- **Not tradable on FTMO as published.** FTMO offers no bond CFD, and the S&P-alone version (Table 3) has no strategy figures.
- **It holds overnight,** so it pays the index swap both ways (§2).
- **What could prove it:** only the years after March 2023.
  - That is 3.3 years today. At that length the proof has 80% power only at SR 1.37 (H = 2.487/√3.3).
  - The authors' footnote says they extended the sample "through 2025" and the results "become even stronger". If that is a reason to keep it, the proof starts in 2026, which leaves under a year.
  - So nothing can prove it for some years. **Not a candidate now.** Revisit when four or more clean years exist: about 2027 on its own sample's end, about 2030 if the authors' extension to 2025 is a reason to keep it *(corrected 22 December after the review of §8)*. It needs a venue with bond futures.

**(d) Breedon and Ranaldo (2013), currencies weaken in their own trading hours.** Read in full: QMUL working paper 694, April 2012. The journal version was abstract only.
- **The trade:** EUR/USD short EUR 02:00–08:00 New York, long EUR 08:00–16:00. Intraday, so no swap.
- **The sample:** EBS, 1997 to June 2007.
- **After EBS costs,** only EUR/USD is positive, with SR 1.3 and 0.9 for its two legs. GBP, CHF, JPY, AUD and EUR/JPY are negative.
- **Krohn et al. find the same shape in EUR over 1999–2019:** −3.53 bp from 02:00 to 08:15 New York and +2.73 bp from 11:00 to 17:00.
- **Net on FTMO,** each leg and the two together, at a forex round trip of 1.2 or 0.6 bp *(corrected 22 December after the review of §8)*:
  - **The morning leg** (02:00–08:00 New York, from Krohn et al.'s EUR, 02:00–08:15, 1999–2019): 1.35–1.70 at that size; 0.04–0.40 at the 2014–2019 shrinkage of their dollar portfolio; 0.16–0.51 at 58%.
  - **The afternoon leg** (08:00–16:00 New York, from Breedon and Ranaldo's USD session, 1997–2007; Krohn et al.'s 11:00–17:00 window is a different trade and is not used): 1.39–1.71 at that size; 0.11–0.42 at the same shrinkage; 0.22–0.54 at 58%.
  - **The two together,** taken as uncorrelated: **0.11–0.58 at the shrinkage, 0.27–0.74 at 58%.**
- **Central: about 0.2,** by §3's convention, which puts specific later evidence (the 2014–2019 shrinkage) ahead of the 58% haircut. It depends on the round trip: 0.1 at 1.2 bp, 0.6 at 0.6 bp. The capture's forex trade settles that.
- **A selection to state:** EUR/USD was the only one of Breedon and Ranaldo's six pairs positive after costs. A pair picked as the best of six is expected to do less well after.
- **The afternoon leg ends at 16:00 New York,** an hour before the daily break. Its costing does not use the 17:00 window, for the reason (a)'s Tokyo leg was rejected.
- Even so, it is the best of the new candidates: on the cheapest round trip, and with no swap.
- **Proof** (the operator's point 3):
  - Krohn et al. were read before any registration, and they find the pattern alive through 2019.
  - **If D is kept partly because of that, its proof starts in January 2020,** which gives 6.5 years.
  - On Breedon and Ranaldo alone it would run from July 2007, 19 years. But Krohn et al. are now known, so 2020 is the honest start.
- **A portfolio member, proposed.** It is the operator's to pick.

**(e) Baltussen et al.'s forex and commodity legs, as MM markets.**
- **Forex:** not significant in 2000–2020, with gross of about a third of a basis point a day per market against 0.6–1.2 bp of cost. **Drop.**
- **Commodities:** significant in silver and platinum, but their round trips are many times their gross (§2). **Drop.**
  - Gold's leg is CAL, already dropped.
  - Natural gas's swap looks like a roll adjustment (§2), and its costs are unread.

**(f) Crypto on FTMO: a cost check only.**
- The provisional notes hold no crypto row, and nothing on ftmo.com is read by script.
- **So it waits for the January capture:** BTCUSD and ETHUSD in the Specification window, for swap, commission and stops level.
- The MM draft records crypto at 1:1 leverage on Swing. If its swap is of the size of the metals', no multi-day crypto effect survives. That is a guess until the capture.

### 8.5 The swap column: rows 1 to 9 with the swap at the interest rate alone

FTMO charges the interest rate plus a markup. The figures below remove the markup only:
- a long pays the rate;
- a short receives it;
- the rates are assumed: USD 3.75%, EUR 2.0%, GBP 3.75%, JPY 0.75% (round levels, not read).

They are information for the operator. FTMO stays the venue.

| # | Effect | Holds overnight? | Central net on FTMO | Central net at the rate alone |
|---|---|---|---|---|
| 1 | Turn of the month (restated, 58%) | yes, about 67 nights long | 0.09 | 0.22 |
| 2 | MM (restated, 58%) | no | −0.13 to −0.12 | the same |
| 3 | D4's direction (restated, 58%) | no | 0.00 | the same |
| 4 | Trend | yes, long and short | 0.1 | about 0.3 (the median markup is 0.22 SR) |
| 5 | Overnight drift, buy the dip | yes, one night a trade | 0.1 | about 0.2 |
| 6 | D11 | no | ≤ 0 | the same |
| 7 | Index short-term reversal | yes, one night a trade, long and short | 0.1 | about 0.3 |
| 8 | Pre-holiday | 9 nights a year | ≈ 0 | ≈ 0 |
| 9 | Cross-sectional momentum, long–short | yes, both sides | ≤ 0 | about 0.3–0.4 (gross 8.7% less trading costs, at the 26–58% haircuts) |

**FTMO's markup is what sinks the multi-day effects:** trend, reversal and cross-sectional momentum rise to about 0.3 at the rate alone. None reaches 1 alone at the rate alone either.

### 8.6 What I would propose to the operator now

- **The first registration:** D4 and MM, as picked, on the daily unit, with the proof spans of 8.3 and 07c's legs. Draft: `review/registrations/P1-portfolio-draft.md`.
- **Two additions, the operator's to pick:**
  - **Breedon and Ranaldo's EUR/USD session legs:** central about 0.2 (0.1–0.6 by the round trip), proof from 2020.
  - **The turn of the month on US500 and GER40 only:** 0.25 at 58% for the pair. These are McConnell and Xu's two best gross rows, a selection to discount. It has the longest clean proof span (2008 on, if OANDA's index history goes back that far).

  **What they do to the portfolio's central** at 58%, with D4 at 0.00 and MM at −0.13 *(corrected 22 December after the review of §8)*:
  - D4 and MM alone: −0.09;
  - with the turn of the month: about 0.07;
  - with Breedon and Ranaldo at 0.1–0.25: −0.02 to 0.07;
  - with both: about 0.16.

  At 26% the same run 0.40–0.43, 0.67–0.69, 0.39–0.49 and 0.68–0.70. **At the convention, no combination of these reaches 0.2.**
- **Not proposed:**
  - D11;
  - (a), except as part of (d)'s pair;
  - (b), until its size is measured on its post-2012 years by the registration's own proof;
  - (c), (e) and (f), for the reasons above.
- **The odds, plainly:** at a true SR of 0.3 a portfolio passes a 6.2–7.5-year proof about 19–20% of the time. At 0.6 it passes about 45–51%. 07c's route table carries this to the challenge decision.
