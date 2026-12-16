# 08 — The research queue, for when the bench exists

**Date:** 2026-12-15 · **Status:** proposals only. Nothing here was run, and no market data was read for it.

**What it covers.**
- D4 and D11 as they stand in `review/06a-directions.md`.
- What published research adds on intraday and short-horizon effects in gold.
- A line each on FTMO's other markets.

**Where the evidence came from.** The reading was done on 15 December by a research agent on my instruction, over about two hours of reading: 36 gold sources considered and 25 opened at least to the abstract. Each source below says what was verified: full text, abstract only, or not verified. Many publisher sites refused automated reading, so several items are abstract-only. Effect sizes in basis points per trade marked **(est.)** are arithmetic on a paper's annual figure (annual % ÷ 252), not the paper's own number.

**How each idea is placed against the lines.** The pass line is μ/σ per independent bet: 0.14 for a 12-month forward test at 25 bets a month, and 0.09 to 0.26 across 6 to 18 months and 15 to 40 bets (`review/07a-challenge-numbers.md` §3). For a time-of-day effect:
- μ is the effect per trade after a round-trip cost of 2 to 4 bp;
- σ is gold's typical move over the holding time.

That move is roughly 15 bp over 30 minutes and 40 to 70 bp over a session of several hours **(est.**, from gold's daily volatility of about 1%; to be measured on the pins).

---

## 1. The one thing to know first

**No well-documented gold effect reaches 07a's lines on its own.** The published intraday effects in gold are worth roughly 1 to 5 bp a trade before costs, against moves of 15 to 70 bp. That is a μ/σ of about 0.05 to 0.15 before costs, and under 0.05 after them **(est.)**. A 12-month line at 25 bets a month is 0.14.

So D4 and D11 have to find an edge that is larger than anything published for gold, or research has to multiply the bets. The second is possible: one mechanism in several markets at once (§5). That needs one thing from the bench that 07 lacks: statistics that count bets across correlated instruments honestly (§5, idea 9).

This is not a reason to stop. It is a reason to register the gold ideas with a cheap kill on their in-sample size, so that a rule that cannot reach the line is dropped before any forward test.

---

## 2. D4 and D11 as they stand

### D4. Fade the failed break of the Asian or London session range, flat by 16:45 New York (06a D4)
- **Mechanism and the other side.** Traders who buy a break of the overnight range get stopped when it fails. The other side is the late breakout buyer, and the stops clustered beyond the range. Osler (2002, NY Fed Staff Report 150; opening pages read) finds stop-loss orders cluster just beyond round numbers in FX and drive short cascades. That supports the cascade, but it argues as much for continuation as for a fade.
- **What the reading adds:**
  - **No academic test of a range-fade setup was found in any market.**
  - The best-supported gold pattern by time of day leans one way for London hours. Gold has tended to fall from the London morning into the PM auction (15:00 London). Donati and Jung (2019, Copenhagen Business School MSc thesis, not peer-reviewed; main sections read): COMEX gold 2001–2018, low around 10:00 New York. So fading **upward** breaks in London hours points the same way as the drift.
- **Trades a month:**
  - 20 to 40 **(est.**, 06a);
  - 6 to 12 for the up-breaks-only variant **(est.**, no source).
- **Against the lines.** The size is unknown, since nothing is published. To be proven in 12 months at 25 bets a month it needs μ/σ ≥ 0.14, so at σ ≈ 1 (a 1:1 rule) about 0.14R after costs. At 6 to 12 bets a month (up-breaks only) the 18-month line is about 0.17 to 0.24.
- **What it needs from the bench that 07 lacks:**
  - session ranges on local exchange clocks: Tokyo, which has no daylight saving, and London, with its own DST;
  - the PM auction time (15:00 London, which is 10:00 New York in most weeks and 11:00 when the US and UK clocks differ).

  07 R3.1 has New York, FTMO's platform and Prague, but not Tokyo or London.
- **Also:** FTMO's gap-trading clause (07a §1) forbids opening in the two hours before Friday's close. A rule flat by 16:45 has no Friday entries after about 14:50 New York (07 R2.6).

### D11. A long-only pullback to a rising 1-hour average inside a bullish day, on 30-minute bars, 1.5R target, at most two trades a day, flat by 16:45 New York (06a D11)
- **Mechanism and the other side.** Buying a pullback inside a directional day; the other side is the late momentum trader who is stopped out on the dip. It costs chop days (41% of sessions, 03 §3.2).
- **What the reading adds:**
  - Nothing tests a pullback entry in gold at 30 minutes.
  - **Two pieces suggest *when* to hold:**
    - gold's positive drift in Asian hours and after the PM auction (Donati and Jung 2019; Blose, Gondhalekar and Kort 2018, *J. Economics and Finance* 42(3), abstract only, find gold's overnight return positive and its day return negative);
    - momentum into the COMEX settlement. Baltussen, Da, Lammers and Martens (2021, *J. Financial Economics* 142(1); full text read) find the return up to 13:00 New York predicts gold's last half-hour, t ≈ 2.95, R² 0.25%, 1984–2020, without costs.
  - **Against it:** Batten, Lucey, McGroarty, Peat and Urquhart (2018, *J. Int. Fin. Markets, Inst. & Money* 52; abstract only) find standard intraday moving-average rules do not predict precious metals.
- **Trades a month:** 15 to 30 **(est.**, 06a).
- **Against the lines.** The size is unknown. At σ ≈ 1.2 (a 1.5R target), a 12-month forward test at 25 bets a month needs about 0.17R after costs; at 15 bets, about 0.22R.
- **What it needs from the bench that 07 lacks:** the COMEX settlement time (13:30 New York, from memory, to be checked against CME), if a cell holds into it.

---

## 3. What the reading adds, idea by idea

Each idea gives: the mechanism and the other side; trades a month; the published size; where it sits against the lines; and what it needs beyond 07. Sources are in §6.

**3. Gold is long in Asian hours** (18:05 to about 02:30 New York).
- **Mechanism:** physical and investment buying in Asian hours, against Western-hours sellers and dealers unloading inventory into Asia (Donati and Jung 2019; Blose et al. 2018; Iwatsubo, Watkins and Xu 2017, abstract only).
- **Trades a month:** about 21.
- **Size:** about 4.9 bp a session **(est.**, from 12.3% a year, 2001–2018).
- **Against the line:** after 2 to 4 bp of round-trip cost, about 1 to 3 bp against a session move of 40 to 70 bp, so μ/σ about 0.02 to 0.07 **(est.)**. Below every line. Most of the sample is a rising market. The reopen at 18:05 is where spreads are widest (01 A12).
- **Needs:** the spread table by time of week (07 R2.1) decides it.

**4. The "auction V":** flat or short from the London morning into the PM auction, long from the auction to 16:45.
- **Mechanism:** benchmark sellers, such as miners, central banks and fund holders, trade at the fix and pay dealers for it. The same shape is documented around the FX fixes (Krohn, Mueller and Whelan 2024, *J. Finance* 79(1); working paper read).
- **Trades a month:** 21 to 42.
- **Size:** about 3 to 4.5 bp a leg **(est.)**, 2001–2018. Whether it lasted after the 2015 auction reform is not known. Zhang (2018, job-market paper; LBMA section read) finds no sign of an exploitable distortion in the auction itself.
- **Against the line:** below every line on its own **(est.)**.
- **Needs:** the London clock and the auction times.

**5. Momentum into the settlement,** as an exit rule only.
- **Mechanism:** short-gamma hedgers and late rebalancers trade with the day's move near the close (Baltussen et al. 2021; Gao, Han, Li and Zhou 2018, *JFE* 129(2), on the S&P 500 ETF, working paper read).
- **Trades a month:** about 21.
- **Size:** about 1 to 3 bp **(est.)**.
- **Against the line:** below, and negative after costs as a trade. Useful only to decide whether a D11 long is held into 13:30.

**6. News: flat before 8:30 and 14:00 releases; follow-through after a looser-than-expected FOMC.**
- **Reaction speed:** most of gold's reaction to US data happens within 90 seconds (Smales and Yang 2015, *Int. Rev. Financial Analysis* 41; abstract only). Bars of 30 minutes cannot catch it.
- **FOMC:** looser-than-expected decisions move gold more, and keep moving past 5 minutes (Awartani, Hussain and Virk 2024, *IRFA* 95; abstract only). There are about 8 decisions a year.
- **Against the line:** not testable within a year. Use it as a veto, D9, not a rule. FTMO's news clause is ambiguous (07a §1).

**7. Reversal the day after a large daily move,** as a filter.
- **Evidence:** gold partly reverses the day after an abnormal-return day, 2009–2020 (Caporale and Plastun 2021, *Financial Markets and Portfolio Management* 35(3); abstract only, no gold figures given). Large intraday moves in commodity futures reverse in proportion (Borgards, Czudaj and Hoang 2021, *Resources Policy* 71; abstract only; Covid sample, a few months).
- **Trades a month:** 2 to 4, which is too few to stand alone.

**8. Drop these.**
- **Drift before the fix:** about 1.5 bp **(est.)**, mostly 2007–2012. Its mechanism, the telephone fixing, ended in 2015 (Caminschi and Heaney 2014, *J. Futures Markets* 34(11), abstract only).
- **The Monday effect:** weak in the mean even in its source (Lucey and Tully 2006, *Applied Financial Economics* 16(4); abstract only).

---

## 4. Ranked, for gold

1. **D11, with a cell restricted to the positive-drift hours.** The right shape: short holds, no swap, 15 to 30 trades a month, FTMO-native. The only gold evidence on *when* to hold supports a restricted cell. The size is unknown.
2. **D4, with London-hours up-break fades as the primary cell.** No published test, but a mechanism (stop cascades) and a direction consistent with the London-morning drift.
3. **Gold intraday momentum into the settlement, as a calibration of the cost model against a published effect.** It is not a trading candidate unless its net μ/σ clears a line, which on published sizes it will not. Its value: the bench's planted-edge test (07 R7.2) shows the bench finds a synthetic effect, and this shows whether it reproduces a real one (Baltussen et al.'s gold row) before costs, and what FTMO's costs leave of it.
4. **The auction V,** registered as two legs. Below the lines on published sizes; its post-2015 size is unknown.
5. **Asian-hours long.** Below the lines; most of its sample rose.
6. **A daily-reversal filter,** only as a cell inside 1 or 2.
7. **News and FOMC.** A veto (D9), not a rule.
8. **Dropped:** pre-fix drift; the Monday effect.

**The first three I would register: 1, 2 and 3.**
- **D11 and D4** are the only gold ideas whose size is not already known to be below the line.
- **The calibration study** is cheap, and tells whether the bench's cost model reproduces a published effect.

**Each registration states:**
- at most 8 cells, and a primary cell;
- the in-sample period 2015 to the pins' last bar (10 July 2026, 21:00 UTC; `review/locked-window.md`, ruling of 16 December), on the M30 pins;
- a hold-out leg on the pre-2015 M30 pin, which exists;
- the pass line from 07a §3 for its expected bets a month;
- **a cheapest kill:** if the primary cell's in-sample μ/σ after costs is below the 18-month line, stop before the hold-out.

**On the hold-out.** Pre-2015 data includes 2012 to 2015, a falling gold market. That is the test every long-biased session effect above needs, because all were measured in mostly rising markets.

---

## 5. Needs from the bench that 07 lacks

- **Local exchange clocks:**
  - Tokyo (no DST);
  - London (UK DST), with the LBMA auction times (10:30 and 15:00 London);
  - Shanghai's day and night sessions, if Asian-hours ideas are tested;
  - the COMEX settlement time.

  07 R3.1 should add them as named clocks with the same DST tests.
- **Idea 9: one mechanism, many markets.** Intraday momentum is documented in equity indices (Gao et al. 2018; Li, Sakkas and Urquhart 2022, *J. Financial Markets* 57, abstract), in silver more strongly than gold, in platinum and in bond futures (Baltussen et al. 2021). Traded in five weakly correlated markets at once, one mechanism gives about 100 bets a month instead of 21. The 12-month line then falls from 0.157 to about 0.07 **(est.**, if the bets were independent; they are not quite).

  It needs from the bench:
  - per-instrument pins, specifications and spread tables (07 R4.1, R4.2, R2.1);
  - **a bootstrap that resamples days across all instruments together,** so correlated bets on one day are not counted as independent;
  - a rule that counts bets across correlated instruments.

  This is the stage after gold in the operator's order. It is listed here because it is the one design that reaches the lines with effects of the size the literature reports.
- **An event calendar with exact release times** (8:30, 10:00 and 14:00 New York), back to 2007. Only if idea 6 or a news cell is registered (VERDICT P10).

---

## 6. Sources, and what could not be verified

**Read in full or in their main sections:**
- Baltussen, Da, Lammers and Martens (2021), *JFE* 142(1): https://academicweb.nd.edu/~zda/intramom.pdf
- Gao, Han, Li and Zhou (2018), *JFE* 129(2), working-paper copy: https://c.mql5.com/forextsd/forum/173/intraday_momentum_-_the_first_half-hour_return_predicts_the_last_half-hour_return.pdf
- Donati and Jung (2019), CBS thesis: https://research-api.cbs.dk/ws/portalfiles/portal/59803241/651553_Thesis_Contract_13383.pdf
- Batten, Lucey, McGroarty, Peat and Urquhart (2017), *PLoS ONE* 12(4), on intraday volume, volatility and spreads: https://journals.plos.org/plosone/article?id=10.1371/journal.pone.0174232
- Krohn, Mueller and Whelan (2024), *J. Finance* 79(1), working paper: https://www.bankofcanada.ca/wp-content/uploads/2021/10/swp2021-48.pdf
- Zhang (2018), job-market paper, the LBMA section: https://economics.sas.upenn.edu/system/files/2019-01/ZhangAnthony_jmp.pdf
- O'Connor, Lucey, Batten and Baur (2015), *IRFA* 41, the survey's intraday passages: https://mpra.ub.uni-muenchen.de/65484/1/MPRA_paper_65484.pdf
- Fertig, LBMA *Alchemist* 73, an opinion piece rebutting the fix-manipulation draft: https://www.lbma.org.uk/alchemist/issue-73/has-there-been-a-decade-of-london-pm-gold-fixing-manipulation
- Lucca and Moench, NY Fed Staff Report 512 (pre-FOMC drift); the Liberty Street posts on the overnight drift (Boyarchenko, Larsen and Whelan).

**Read partly:**
- Xu, Bouri, Saeed and Wen (2020), *Resources Policy*, on GLD. A third-party text copy was read in part. Its GLD finding: the 11:30–12:00 New York half-hour predicts the last half-hour, only on high-volatility days.

**Abstract only:**
- Blose, Gondhalekar and Kort (2018);
- Batten et al. (2018);
- Caminschi and Heaney (2014);
- Cai, Cheung and Wong (2001, *J. Futures Markets* 21(3));
- Christie-David, Chaudhry and Koch (2000);
- Elder, Miao and Ramchander (2012, *J. Banking & Finance* 36(1));
- Smales and Yang (2015);
- Awartani, Hussain and Virk (2024);
- Lucey and Tully (2006);
- Caporale and Plastun (2021);
- Borgards, Czudaj and Hoang (2021);
- Hauptfleisch, Putniņš and Lucey (2016);
- Iwatsubo, Watkins and Xu (2017);
- Jiang, Kellard and Liu (2020);
- Ma, Bouri, Xu and Zhou (2025);
- Li, Sakkas and Urquhart (2022);
- Evans (2018);
- Osler (2002), opening pages;
- Kurov, Wolfe and Gilbert (2021);
- Geman and Li (2018);
- Wen, Gong, Ma and Xu (2021);
- Holmberg, Lönnbark and Lundström (2013);
- Shen, Urquhart and Wang (2022);
- Baur, Cahill, Godfrey and Liu (2019);
- Kurov, Sancetta, Strasser and Wolfe (2019).

**Could not verify.** These are named where seen; none of their numbers is used here.
- the Abrantes-Metz and Metz draft on the PM fix (seen only through press coverage and Fertig's rebuttal);
- Wei (2026, SSRN 7257240), on sessions in gold since 2024 (fetch refused);
- a 2026 broker commentary on Asian-hours buying (fetch refused);
- a Smales (2015) letter on 30-second gold data;
- Ball, Torous and Tschoegl (1982) and Blose and Gondhalekar (2013) on weekend effects (citations confirmed, findings only from snippets);
- CME articles on Asian-hours liquidity;
- several student theses and market write-ups.

**Not checked:**
- whether Donati and Jung annualise by 252;
- any study that measures returns around the LBMA auction after 2015;
- any academic test of range-fade or London-breakout setups (only practitioner pages were found);
- FTMO's own spreads by hour;
- whether any of these patterns holds on this repo's M30 pins. That needs a registered run.

---

## 7. FTMO's other markets, for the stage after gold

One line each: the best-documented short-horizon effect.

- **FX majors.** The dollar rises into the Tokyo, ECB and London 4pm fixes and reverses after, about 2.5 bp a window, 1999–2019. Its Sharpe is negative at the full spread, and positive only at half of it (Krohn, Mueller and Whelan 2024, *J. Finance* 79(1)).
- **Equity indices.** The first half-hour predicts the last, on the S&P 500 ETF, 1993–2013, still positive after a spread of about 1.2 bp (Gao et al. 2018). The pre-FOMC drift (Lucca and Moench) has been about zero since 2015 (Kurov, Wolfe and Gilbert 2021, *Finance Research Letters* 40).
- **Crude oil.** The Wednesday EIA inventory report moves WTI within about 25 minutes, then prices revert (Geman and Li 2018, *J. Energy Markets* 11(2), abstract). Crude futures show no significant intraday momentum in Baltussen et al. (2021).
- **Silver and platinum.** The strongest intraday momentum of the metals: silver t ≈ 5.4, R² 1.42%, against gold's 0.25% (Baltussen et al. 2021).
- **Crypto.** Bitcoin shows intraday time-series momentum (Shen, Urquhart and Wang 2022, *Financial Review* 57(2), abstract via search). Time-of-day patterns across exchanges did not persist (Baur et al. 2019, *Finance Research Letters* 31). FTMO's Swing leverage on crypto is 1:1 (07a §1).
- **Bond futures** (if offered as CFDs). Intraday momentum with a high Sharpe but about 0.9 bp a day before costs **(est.)** (Baltussen et al. 2021). Part of the price move for several US releases starts about 30 minutes early (Kurov, Sancetta, Strasser and Wolfe 2019, *JFQA* 54(1), abstract).
- **Opening-range breakout.** Positive on crude futures and state-dependent (Holmberg, Lönnbark and Lundström 2013, *Finance Research Letters* 10(1), abstract). No study on gold was found.

---

## For the planner

- **What this file is.** A ranked queue of proposals, for when the bench exists. Nothing was run.
- **The main finding.** The published intraday effects in gold are a few basis points a trade: real, but below 07a's pass lines on their own after FTMO's costs. D4 and D11 have no published test, so their size is open.
- **First three to register:**
  1. D11, with a drift-hours cell;
  2. D4, London up-break fades as the primary cell;
  3. gold momentum into the settlement, as a cost-model calibration against a published effect, not a candidate.

  Each has a cheap in-sample kill against the 18-month line before its hold-out leg.
- **Bench additions** beyond 07:
  - the Tokyo and London clocks, the auction and the settlement times;
  - a bootstrap by day across instruments, for the multi-market design;
  - an event calendar only if a news cell is registered.
- **The stage after gold.** One mechanism across several of FTMO's markets is the one design that reaches the lines with published-size effects. It needs the cross-instrument statistics first.
- **Least sure of:**
  - every **(est.)** size, which is arithmetic on annual figures;
  - σ per holding time, until it is measured on the pins;
  - the abstract-only sources.
- **Not checked:**
  - FTMO's spreads by hour;
  - post-2015 auction returns;
  - any range-fade study.
