# 07 — What research needs from the engine and the bench

**Date:** 2026-12-15 · **For:** dev-setup, who designs and builds the engine and the bench · **Status:** requirements and acceptance checks, not a design. Nothing here was run.

**How each requirement reads.** Each requirement has:
- an id (R1.1 and so on);
- a **reason**: the round-1 event or audit finding behind it, cited;
- a **proof**: how dev-setup shows it is met.

A proof is a test in the repo, or a committed artifact that the test checks.

**Where facts come from.**
- "06b" is `review/06b-round1-results.md`.
- "VERDICT" is `review/VERDICT.md`.
- FTMO's rules are as read on 15 December 2026 and are listed with their sources in `review/07a-challenge-numbers.md` §1.

**What I added and what I cut** against the operator's list are marked **(added)** and **(cut)**.

**The operator's decisions of 15 December** (second message), which this file now follows:
- **The bench's offline half comes first:** data, registration, ledger, costs, statistics and self-tests. The live adapter comes after it.
- **A quote and spread logger is dev-setup's first proposal** (R4.6).
- **A placebo rule runs on the new engine's paper record** once the offline half is done and research has started, beside research and not before it (R7.5).
- **07a §3's pass lines are adopted.** 12 months is the default horizon. A registration states its bets a month, its σ and its horizon, and takes its line from the table, from the four-looks column if it uses checkpoints.
- **The no-edge rows** stay in every challenge table, with the sentence that payouts, passes and months to funded are not evidence (R6).
- **`review/VERDICT.md` does not land on `dev`** until the CI fence has learned the pause rule (VERDICT §7; §10 below).
- **The multi-market design is prepared beside the first gold round** and registered straight after it, whatever gold shows. So the cross-instrument requirements (R3.2, R6.2, R6.3) are part of the first build, not a later one.

---

## 1. A rule is written once

**R1.1 — A rule is a pure function.**
- **Inputs:** closed bars, on one or more timeframes, up to "now"; the rule's own open position, if any; the clock.
- **Output:** an intent. That is one of:
  - nothing;
  - enter long or short, with a stop, a target and a time exit;
  - or exit.
- **The same file is what trades.** The bench and the live scheduler import the same function.
- **Reason:**
  - The live engine and the backtester each implemented the same rules and drifted apart: the bias alignment (01 A6), the bar series (A9), entry timing (A10), fills (A5, A11).
  - Round 1 checked every trade against a one-trade replica (06b: 0 mismatches over 638 trades). That replica called the engine's own functions for the stop, the exits, the gates and the conditions (`review/scripts/lib/replica.ts:3-5`), so it checked the runner, not the rules (VERDICT §5).
- **Proof:**
  - (a) A test that imports the rule through the bench and through the live adapter and asserts they are the same function object.
  - (b) A "look-ahead trap": the bar series handed to the rule throws on any read of a bar whose close time is after "now". A deliberately peeking test rule fails the test.

**R1.2 — Higher timeframes are seen only once closed, on the venue's grid.**
- A daily or 4h bar is visible only after its close. Its close time is on OANDA's New York 17:00 grid (the 4h bars at 17:00, 21:00, 01:00 and so on, New York time).
- **Reason:** A6. The backtest read a bias one session staler than live on the 17:00 and 21:00 UTC bars (5.26% of signals differed). Some live scans also read a second bar grid (`review/parity-list.md`).
- **Proof:** hand-built bars around a daily close, in a normal week and in each kind of DST week (§3). The test asserts which daily bar the rule sees at 16:59, 17:00 and 17:01 New York.

**R1.3 — Long or short, with a stop, a target and a time exit.**
- A time exit is either a number of bars or a wall-clock time, such as "flat by 16:45 New York".
- **(added)** A rule may also carry:
  - a cap on trades per day;
  - a personal daily stop, counted on FTMO's day.
- **Reason:**
  - D4 and D11 (06a) need a wall-clock exit and a daily cap.
  - D5 needs shorts.
  - D6's check showed a time cap must be testable before it is judged (06b).
- **Proof:** hand-worked trades (R7.3) covering each exit type on each side.

**R1.4 — A rule's parameters are fixed at registration.**
- The runner checks the rule file's hash against the registered one, and refuses a mismatch.
- Nothing reads parameters from a database row, and nothing changes them at run time.
- **Reason:**
  - `rulesFromRow` is a bare cast on the scan path (D-15, P16).
  - The old engine changed itself live: the hour filter and the auto-pause (A3).
- **Proof:** a test where the rule file differs by one byte from its registration, and the run is refused.

**R1.5 (added) — Rules on one account share the account.**
- Several rules on one FTMO account share its daily loss and its max-loss floor.
- Entries by several rules in the same direction, on the same instrument, on the same bar count as one bet in the statistics.
- **Reason:**
  - The five shared their entry bar on 35% of trades (02 §2.5), and round 1 counted bets, not trades (06b).
  - The dashboard's per-algorithm gauges hid the account's total (05 F1).
  - FTMO's risk rules look at "cumulative exposure in a specific symbol or correlated symbols" (07a §1).
- **Proof:**
  - a test with two rules entering on one bar, which the statistics count as one bet;
  - a test where the second rule's loss trips the account's daily limit.

---

## 2. Fills that lean against the rule

**R2.1 — Triggers and fills come from the side of the book that fills.**
- The bench stores mid bars and a spread. It derives bid and ask from them:
  - a long fills at the ask;
  - a long's stop triggers when the bid reaches it;
  - a short is the mirror.
- **The spread varies by instrument and by time of the week, and is taken from data,** never a constant. The data is a pinned table of spread by instrument and by half-hour of the week, built from logged quotes or ticks, with its source.
- **Reason:**
  - The harness used 0.4 bp a side. The tick model gave 1.48 bp median round trip, and 1.6 to 1.9 bp in Asian hours (01 A12).
  - On the hold-out, T0's "harsher" spread case fails at −0.12R where the headline is +0.004R (06b).
  - D4 and D11 put a small stop against the spread: at a 0.15% stop, 1.5 bp is a tenth of R (06a D11).
- **Proof:**
  - (a) A hand-worked bar where the mid's low stays above a long's stop and the bid's low reaches it. The stop is taken.
  - (b) The spread table is pinned and hashed; the run's result names its hash.
  - (c) A test that a rule's mean R falls when the spread table is doubled.

**R2.2 — When a bar holds both the stop and the target, the stop comes first.**
- Where finer pinned bars exist inside that bar, use them to settle it.
- Otherwise the stop is taken.
- **Reason:** the order inside a bar is unknown at the bar's resolution. The audit checked it with H1 bars (01, Phase 1.2), and round 1's replica took the stop first.
- **Proof:** two hand-worked bars:
  - one with no finer data, giving the stop;
  - one where finer bars show the target was reached first, giving the target.

**R2.3 — Gaps.**
- A stop that the market gaps through fills at the first price beyond it, which is worse.
- A target that the market gaps through fills at the target, never better.
- A market entry after a gap fills at the reopening price plus the spread there.
- **Reason:** the NFP stop of 4 September filled $49 through its level, and accounts for the whole gap between live and backtest on the trades that matched (01 A5).
- **Proof:** hand-worked gap bars at a weekend reopen and at a news bar, on both sides.

**R2.4 — Commission and swap, per instrument, from the venue's figures.**
- **Commission:** FTMO charges 0.0014% of volume on gold (07a §1).
- **Swap:**
  - long and short, per night;
  - with the venue's triple-swap day;
  - as a dated table, because FTMO changes it.
- **History:** for history before the table, swap comes from a rate model, as round 1's models A, C_low and C_high did (`review/scripts/lib/swap.ts`).
- **Reason:**
  - Swap was modelled nowhere (01 A7). It costs 0.088R a trade on the five (06a).
  - FTMO's gold swap read on 15 December (−85 points long, −27 short) is not the 18 November reading in 02a (−58.41 and −4.2). Both were automated reads, and both are unverified until the January capture (07b, 17 December).
  - T0's headline moves from +0.066 with no swap to +0.004 with swap A (06b).
- **Proof:**
  - a hand-worked trade held over a triple-swap night, long and short;
  - the swap table is pinned with its read date.

**R2.5 — The venue's breaks, its weekend and its holidays.**
- No fill happens inside a break. An order due inside it waits for the reopen and fills at the reopening price.
- **Breaks and holidays are per instrument,** from the venue's session table. For gold on FTMO:
  - the daily break is 23:50 to 01:05 platform time;
  - the weekend runs from Friday 23:50 to Monday 01:05;
  - holidays come from FTMO's trading notices.
- **Reason:**
  - 85 of 862 in-sample entries (9.9%) and 4 of 18 early paper entries fell at 17:00 New York, inside FTMO's break (02a §3).
  - D6's check has the same caveat (06b).
- **Proof:** hand-worked orders due at 16:55 New York and on a Friday close, filled at the reopen.

**R2.6 (added) — FTMO's "gap trading" clause is enforced by the engine.**
- No new position may open in the two hours before a closure of two hours or more. That covers:
  - the weekend;
  - a holiday close.

  The daily 75-minute break does not count.
- **Reason:** FTMO forbids this outright, on Swing too (07a §1). On gold it is every Friday after about 14:50 New York, and longer before early holiday closes.
  - A rule on 30-minute bars would break it every Friday unless the engine blocks it.
  - So would a late live entry: the old engine's late entries came 121 to 210 minutes after the bar (01 A10).
- **Proof:**
  - a test that the engine refuses an entry at 15:00 New York on a Friday;
  - a test that it refuses one an hour before a holiday close taken from the session table.

**R2.7 — Every fill records where its price came from.**
- That is the model's fill in the bench. Live, it is the model's fill **and** the venue's fill, side by side.
- A fill with no source is refused.
- **Reason:** the old engine replaced a missing quote with the last bar's close, silently (04 F1). It happened on 7, 9 and 10 December, when the quote quota ran out (`review/parity-list.md`).
- **Proof:** a schema-level test that no fill row can be written without its source.

**R2.8 — Missing data fails closed.**
- No bars, or no price, means no decision, no fill, and an alert.
- Nothing is substituted: no other provider, no other grid, no stale bar.
- **Reason:**
  - F1 (above).
  - Positions went unmanaged when bars failed to load (04 F5).
  - OANDA's intermittent 401s (D-31).
  - Fallback bars on a second grid (05 F6).
- **Proof:** tests with a feed that returns nothing, an HTTP 429 and a 200 with an error body. Each ends with no decision and one alert event.

**R2.9 (added) — Size respects the venue's lot step, its minimum and the account's margin.**
- Lots are rounded down to the step. A size below the minimum is skipped and logged, never rounded up.
- A size whose margin, at the account's leverage, exceeds the free margin is refused.
- FTMO Swing leverage is 1:15 on gold since 1 February 2026; on others it varies by instrument (07a §1).
- **Reason:**
  - The broker mirror rounds up to the minimum, about 19% over the intended risk (D-08, P4).
  - Leverage was a scattered constant (P15).
- **Proof:** hand-worked sizes at the minimum, under it, and at the margin limit.

---

## 3. The clocks

**R3.1 — Three clocks, each explicit, never the host's local time.**
- **New York, with US DST:** the bar grid, the venue's breaks, and the wall-clock exits of R1.3.
- **FTMO's platform time:** UTC+2, plus one hour on the US DST calendar. It is the time of the session table and of FTMO's notices.
- **Prague, with EU DST:** FTMO's day, which drives:
  - the daily loss;
  - the minimum trading days (a day on which a position is opened counts);
  - the personal daily stop;
  - the reporting day (P6).

**Reason:**
- Every day boundary in the old code is UTC midnight (D-14, A16).
- 47 of 859 exits fall on a different FTMO day than their UTC day (02a §5).
- Round 1's challenge path still walked UTC days (06b, "Not checked").
- In the two or three weeks a year when US and EU DST differ, Prague midnight moves from 18:00 to 19:00 New York (06a, field 6).

**Proof:**
- Table-driven tests on every US and EU DST change from 2007 to 2027. For each, assert:
  - the close time of each 4h and daily bar;
  - the break's start and end;
  - the FTMO day of a trade closed at 18:30 New York.
- The tests run under the UTC time zone and under another one, because the old and new parsing agree on a UTC host (MODERNISATION E9).

**R3.2 (added from 08 §5) — The exchange clocks and the fixed daily times that research rules name.**

Each is a named clock or a named time, with its own DST rule, and never an offset typed into a rule.
- **London (UK DST):**
  - the London open, 08:00;
  - the LBMA gold auctions, 10:30 and 15:00 London;
  - the London equity close, 16:30.
- **Tokyo (no DST):**
  - the open, 09:00;
  - the close, from the exchange's own calendar: **15:00 until 1 November 2024, 15:30 from 5 November 2024** (arrowhead 4.0), with orders only from 15:25 and the closing auction at 15:30. Read from JPX on 16 December. JPX plans a random close between 15:29:30 and 15:30:00 from 12 October 2027;
  - the Osaka Exchange's Nikkei 225 futures day session, closing auction at 15:45 since 5 November 2024.
- **New York (US DST):**
  - **the CME metal settlements, read 16 December** (the CME Group Client Systems Wiki; cmegroup.com refused automated reads). Each is a volume-weighted average of trades in a window:
    - **COMEX gold:** 13:29:00–13:30:00;
    - **COMEX silver:** 13:24:00–13:25:00;
    - **NYMEX platinum:** 13:03:00–13:05:00.

    The pages give no other time for early-close days.
  - the NYSE close, 16:00;
  - the 8:30, 10:00 and 14:00 release times.
- **Frankfurt (EU DST):** the Xetra close, 17:30.
- **Other markets** in a registered multi-market rule: each market's reference close, from the exchange.

**Reason:**
- 08's ideas are defined by these times: the PM auction, the settlement, the Asian session and each market's close.
- In the weeks when UK, EU and US DST differ, the PM auction moves between 10:00 and 11:00 New York (08 §2, D4).
- Tokyo does not change its clock, so the Tokyo open falls at 19:00 or 20:00 New York.

**Proof:**
- A table-driven test for each named time on every DST change from 2007 to 2027 in each zone involved, giving its instant in UTC and in New York time.
- The weeks when two zones differ each have a case.
- The source of each time (the exchange's or LBMA's page, read on a stated date) is in the session table's manifest.

---

## 4. Data

**R4.1 — Pinned and hashed, for any instrument.**
- **What is pinned:** bars (M30, H1, H4, D and finer where needed), spreads or ticks, swap tables, and the session and holiday tables.
- **Each pin carries a manifest:** source, pull date, counts, gaps and oddities.
- **Each pin is re-hashed on load,** and a new pin is a new file.
- **Reason:** the existing rule for verdicts (CLAUDE.md, "Pinned data is immutable"). Round 1's hold-out pins and their manifest (`review/data/holdout-manifest-2026-12-14.json`) show the shape.
- **Proof:** a test that a pin with one changed byte is refused.

**R4.2 (added) — An instrument specification, pinned per venue.**
- **What it holds:**
  - contract size;
  - point value;
  - lot step and minimum;
  - leverage on the account type;
  - currency of profit and loss;
  - trading hours and breaks;
  - the triple-swap day;
  - commission;
  - *(added 21 December, for F26 and F28)* the stops level, the freeze level, the margin calculation mode, the margin rates (initial, maintenance, hedged), and the account's margin mode (hedging or netting).
- **Reason:**
  - These were constants scattered through `src/lib/constants/markets.ts` (D-08, D-09, P15).
  - FTMO's other markets each have their own values; they are listed in the venue's symbol data (07a §1).
- **Proof:** a sizing test per instrument in the specification, against a hand-worked size.
- **Source (changed 17 December):** the platform's Specification window for each symbol, captured by the operator by hand from an FTMO free trial in January. `review/07b-ftmo-symbol-data.md` lists exactly what is captured.
  - The pin of 15 December was an automated read. Its raw file was deleted on 17 December, and its manifest and hash are kept.
  - Its figures, summarised in 07b, are provisional until the capture.
  - **It lacks:**
    - the lot step and the minimum lot;
    - the triple-swap weekday;
    - whether the forex commission is per side or per round turn;
    - any history of sessions or swap rates.
  - **The source for those:** the January capture (the Specification window, plus one demo trade for the commission's basis), together with exchange calendars and FTMO's trading notices, read by hand.

**R4.3 — The hold-out and the locked windows can be read only through a registered evaluation, which writes the ledger first.**
- **Reason:** H0d. During the second review, one `git grep` by the reviewer brought 2006 bars from the pre-2015 pin into its context (06-improvements §10). The pins are plain JSON in the repo, so any search can print them.
- **Proof:**
  - (a) No hold-out or locked-window bar is readable as text in the repository: a test greps the tree for a known hold-out price and finds nothing.
  - (b) The runner writes the ledger row before it returns the first bar.
  - (c) A second evaluation of the same direction on the hold-out is refused (R5.2).
- **What it applies to:**
  - the pre-2015 hold-out;
  - the locked window from 12 July 2026 22:00 UTC to 28 October 2026 (the start moved on 16 December: `review/locked-window.md`, ruling);
  - the second locked window pinned on 11 December (`review/data/*-locked2-2026-12-11.json`).

**R4.4 — A data-quality report, and a rule for each oddity, decided before a run.**
- **What it covers:** duplicates, weekend bars, zero-volume bars, price spikes, and gaps.
- **Reason:**
  - The live series had 39 zero-volume Friday bars the pins lacked (A9).
  - The hold-out pins carried weekend placeholder bars, which the operator decided to drop.
  - 29 spike bars were flagged and reported separately (06b).
- **Proof:** the report is written for every pin, and a registration names the rule it applies to each kind.

**R4.5 — An event calendar. Waits until a registered rule names events.** *(21 December: brought forward by F25 for the releases it lists, and needed by any rule that can hold a position, or fill, across one. §13.)*
- **What it would hold:** release times (8:30, 10:00 and 14:00 New York, and FOMC days) back to 2007, from a source with a manifest.
- **Reason:** 08 ideas 6 and 7, VERDICT P10.
- **Not built** until a registration needs it.

**R4.6 (added; the operator's choice for dev-setup's first proposal) — A quote and spread logger, read-only, from now.**
- **What it logs:** bid and ask for each instrument a registration may use, at a fixed interval and at each bar close. For gold it also logs at 17:00 and 18:05 New York, around FTMO's break.
- **Reason:**
  - R2.1 needs spreads by time of week from data. The repo has gold ticks for March to September 2026 only (06a D4), and nothing for the other markets.
  - **Corrected 16 December.** FTMO's symbol file carries no quotes, but the public Symbols page does show live quotes. Its ticker reads FTMO's own tick stream over a websocket with no login (`review/07b-ftmo-symbol-data.md`, corrected).
  - **FTMO's terms forbid it.** Clause 9.4.6 of the Challenge Terms and Conditions bars automated means to view or collect information available through the website, and clause 9 survives termination (07b, "The website terms"). So the stream is **not** a source for this logger, and nothing works around that (the operator, 16 December).
  - The other sources stay: a read-only platform connection, or another broker's feed. Choosing among them is the operator's decision.
- **Proof:** a pinned weekly export of the log, with its hash, and the R2.1 spread table built from it.

---

## 5. Registration before a run

**R5.1 — A registration is committed before any run.**
- **What it holds:**
  - the rule file and its hash;
  - its cells, at most a small declared number, and the **primary** cell that decides;
  - the periods: in-sample, hold-out leg and forward;
  - the pass lines, from 07a §3;
  - the cost model and its pinned tables, plus the cases reported beside the headline;
  - the statistics: test, block length and seed;
  - what counts as a bet;
  - **the table of what happens next for each outcome.**
- **Reason:**
  - The deployed set was chosen after more than 10 redefinitions of its out-of-sample window (01 A15).
  - Round 1 worked because its tests, cases and decision table were fixed before the runs (06-improvements; 06b).
- **Proof:** the runner refuses a run whose registration is missing, uncommitted, or changed after its first run.

**R5.2 — The runner refuses:**
- an unregistered run;
- a rule whose hash differs from its registration;
- a second hold-out evaluation of the same direction;
- a locked-window run, unless the registration is marked as the final candidate's and the operator's approval is recorded in it.

**Reason:**
- "A direction gets one evaluation on it" and "the two locked windows stay for the final candidate only" (the operator's rules, 06-improvements §10).
- Round 1 enforced them by hand.

**Proof:** one test per refusal.

**R5.3 — The runner keeps the trial ledger and the hold-out ledger itself.**
- Both are append-only and committed.
- Each run adds the date, the registration, the cells, the data touched and the outcome.
- The trial count feeds the deflated Sharpe's N.
- **Reason:** the 3,307 trials and the hold-out entries H0 to H3 were counted by hand (06b; 06-improvements §10).
- **Proof:**
  - a test that a run adds exactly one entry per cell;
  - a test that the deflated Sharpe reads N from the ledger.

**R5.4 — A bug fix after a run follows the operator's rule of 14 December.**
- **Re-run, and report both, the first labelled,** if the fix changes no pre-registered statistic, data or decision rule. The ledger records it.
- **Anything else stops,** for the operator.
- **Reason:** the operator's amendment of 14 December (06-improvements §0).
- **Proof:** the runner accepts a re-run only with a reference to the first run and a ledger note.

---

## 6. The statistics of round 1, as a library

**What the library holds.** Each item is one function, with tests, taken from the code round 1 used. The files are listed in §10.

| Function | What it does | From |
|---|---|---|
| Circular block bootstrap | 10,000 resamples, a fixed seed, and a declared block length. Gives the mean, the two-sided interval and the one-sided bound | `src/lib/stats/bootstrap.ts` (`bootstrapStatBlock`) |
| Deflated Sharpe | N from the ledger; σ across trials from the registration's cells | `src/lib/stats` (`computeDeflatedSharpe`; 02 §2.4) |
| Placebo for any rule | Random entries under the rule's own gates and exits, matched by month and time slot (D1's N2), with D1's fallbacks and their reporting; N1 as the simpler null | `review/scripts/r1-d1.ts` |
| Doubled-cost run | Every cost doubled: spread, slippage, commission and swap. Reported beside the headline, deciding nothing unless registered | New. T0's "harsher" case is the nearest (06b) |
| Power and months to evidence | Power of the one-sided test at a given mean and spread; bets needed for 80%; months from the rule's independent bets a month | `review/scripts/lib/r1-stats.ts` (`powerOneSided`); 06a's formula |
| Bets, not trades | Entries in the same direction on one instrument, within a declared window, count once | `review/scripts/r1-forward.ts` (30 minutes) |
| Three outcomes | Passes, fails, or "not shown out of sample", in the registered words | `review/scripts/lib/r1-stats.ts` (`t0Outcome`) |
| FTMO challenge path | Phases, targets, daily loss, max loss and minimum days, **on the Prague day**, with the balance at Prague midnight as the daily anchor; the fee and the refund | `review/scripts/lib/r1-stats.ts` (`challengeByYear`), which walks UTC days and has to be rewritten |

**Reason:** each was needed in round 1, and some exist in two or three versions in the old code (P13, D-11).

**R6.1 — The no-edge rows.** Every challenge table the library prints carries a no-edge row at the same risk and pace, beside the rule's own rows. It also carries the sentence that payouts, passes and months to funded are not evidence of an edge (07a §2; the operator, 15 December).

**R6.2 (added from 08 §5) — The block bootstrap resamples days across all instruments together.**
- In a registration on several instruments, the resampling unit is a block of whole days. Each resampled day carries every instrument's trades from that day.
- **Reason:** trades in several markets on one day share news, the dollar and risk appetite. Resampling each market alone would treat them as independent and make the interval too narrow (08 §5, idea 9).
- **Proof:** on generated data with a known correlation between two instruments' daily results, the bootstrap's interval for the pooled mean matches the analytic one within sampling error. A per-instrument bootstrap visibly does not.

**R6.3 (added from 08 §5) — Counting bets across correlated instruments.**
- **The unit of a multi-instrument registration is the day.** A day's result is the equal-weight mean of that day's trades across its instruments, and the pass line is in μ/σ of that daily result (07a §3, with days in place of bets).
- **The effective number of independent markets** is reported beside it, for information: M ÷ (1 + (M − 1) × ρ̄), with ρ̄ the mean pairwise correlation of the markets' daily results.
- **Within one instrument,** entries by several rules in the same direction within a declared window count once, as in round 1 (R1.5).
- **Reason:** the pass line assumes independent bets. Counting each market's trade as a bet would overstate the evidence by as much as the markets move together.
- **Proof:** on generated data with M markets and a set correlation, the reported effective count and the day-unit power both agree with the analytic values.

**Proof.**
- (a) Each function reproduces a number round 1 published **on in-sample data only**: the swap-A mean 0.255 and its interval 0.093 to 0.418 (02a §2), and D1's in-sample p of 0.0030 at seed 42 (06b). Hold-out numbers are not re-run for a software check.
- (b) The deflated Sharpe matches the worked example in Bailey and López de Prado's paper.
- (c) The challenge path matches a hand-worked month that crosses Prague midnight in a week where the US and EU clocks differ.

---

## 7. The bench tests itself

**R7.1 — On a random walk, no rule earns more than its costs.**
- Generated random-walk bars carry the real spread table, commission and swap.
- **The result:** the placebo and a fixed set of simple rules have a mean R at or below zero within their bounds. Over 200 generated series, the pass rate at the registered pass line is no more than its nominal level plus sampling error.
- **Reason:**
  - About 3,300 configurations on one tape produced an in-sample result that the selection explains (02a §2).
  - A fill model that leaks an edge would show here first.
- **Proof:** the test, with the series' seeds committed.

**R7.2 — A planted edge is found, at the power the library predicts.**
- On generated bars, a known drift follows a known signal, at the size of 07a §3's pass lines.
- The rate at which the bench finds it agrees with `powerOneSided`, within sampling error.
- **Reason:** round 1's decisions leaned on power figures (0.92 for T0, 0.18 for the forward test at 25 bets) that no test had checked.
- **Proof:** the test, at two planted sizes and two trade rates.

**R7.3 — Hand-worked trades match.**
- At least 20 trades are worked by hand and committed as a table with each step.
- **They cover:**
  - each exit type, on each side;
  - a gap through a stop;
  - an order due inside the break;
  - a Friday refusal (R2.6);
  - a triple-swap night;
  - each kind of DST week;
  - a size below the minimum.
- **The bench matches each one to the cent.**
- **Reason:** E0's `it.fails` tests show the old engine and backtester disagree on the exit's name, the fill price, R and the lot floor (VERDICT §2, A5).
- **Proof:** the table and a test that reads it.

**R7.4 — An independent replica agrees trade for trade.**
- A second implementation of each registered rule and of the fill model is written separately and imports nothing from the engine.
- On every registered run, the two produce the same trades: same bars, same prices to 1e-6, same exit reasons.
- **Reason:** round 1's checks caught nothing wrong in the runner's path: 0 mismatches over 638 hold-out trades, plus the force-close and exit-bar checks (06b). But its replica reused the engine's functions for the stop, the exits, the gates and the conditions (`review/scripts/lib/replica.ts:3-5`). A defect in one of those would have been in both, and could not show (VERDICT §5, §10 H2). So "independent" here means sharing no code with the engine.
- **Proof:** the runner reports the replica's match count with every result, and refuses to report a result with a mismatch.
- **Ruled 16 December (the operator): every rule has its own replica, from its first registered run.**
  - Dev-setup proposed a replica only before a rule's hold-out leg. The operator ruled against that: a wrongly killed rule costs more than a second implementation.
  - **To keep it cheap,** a rule's replica is written from the registration's text alone, by a fresh context that never sees the rule's code.
  - **Where the replica disagrees with the engine,** the registration's text decides. If the text does not settle the point, that is a finding against the registration, fixed before the run.
  - **The replica's author** is the audit side (B19), not the engine's author.

**R7.5 (added) — Decisions match between the bench and the live adapter.**
- Run on recorded live bars, the live adapter and the bench reach the same decisions on the same bars.
- Fills are compared, not assumed equal (R2.7).
- **Reason:**
  - On the 14 paper trades the audit replayed, 7 live trades had no backtest twin and 3 backtest trades had no live twin, worth −0.31R (01 A5).
  - Live entries also came late (A10).
- **Proof:**
  - a replay test on a recorded week;
  - the new engine's own parity record, from a placebo rule on paper. The rule is D1's random entries at minimum size. It starts once the offline half is done and research has started, and runs beside research, not before it (the operator, 15 December; VERDICT §8, item 4).

---

## 8. A one-page result in plain words

Every run writes one page beside its numbers, in this order:
1. What was registered, and where.
2. The outcome in the registered words.
3. The table that decides, and the cases that do not.
4. Trades, bets and power.
5. What the registration's table says happens next.
6. The command that reproduces it.
7. Least sure of; not checked.
8. A "For the planner" section.

**Reason:** the operator's reporting rules, and 06b's form.

**Proof:** the page is generated by the runner from the registration and the result, not written by hand. A test checks that every field is present.

---

## 9. What it must not grow into

- **No parameter sweeps and no optimiser.** The runner accepts the registered cells and nothing else, and has no function that generates cells.
- **No "best cell".** Only the registered primary cell decides.
- **No rule that changes itself, and no engine that pauses a rule on its own.** It raises an alert; the operator pauses (A3).
- **No language model in the decision path.** Any use of a model is outside it, under 06a D9's rules on leakage.

**Reason:**
- 3,307 trials on one tape (06b).
- The self-modifying mechanisms would have stopped every algorithm by January 2016 (A3).

**Proof:**
- the runner's interface has no sweep or search entry point;
- a test that a registration with more cells than declared is refused.

**(cut)**
- **Walk-forward optimisation, regime routing and the combinatorial search** are not wanted in any form (VERDICT §3).
- **A "monthly re-validation" job** of the old kind is not wanted either. A registered rule is evaluated once per period, as registered.

---

## 10. My own code under `review/scripts/`

**What is here today.** Everything below imports types or functions from the old engine:
- `src/lib/market-data/types`;
- `prop-firm-backtest`;
- `portfolio-backtest`;
- `src/lib/stats/bootstrap`;
- `src/lib/algorithm/structural-sl`.

So none of it can move unchanged into a bench that does not have the old engine.

**Ready to move after a small rewrite to the new types.** The logic is tested by use in round 1 and its checks:

| File | What moves | What changes |
|---|---|---|
| `lib/ftmo.ts` | The platform clock, the break and weekend test, rollover counting | Add the Prague day. Per-instrument sessions instead of gold's constants. The swap figures move to the dated table (R2.4) |
| `lib/swap.ts` | Swap models A, C_low and C_high; per-night charging; the notional check | Per instrument, long and short, from the dated table; the rate model only for history |
| `lib/r1-stats.ts` | `powerOneSided`, `tradeStats`, `t0Outcome`, `challengeByYear` | `challengeByYear` moves to the Prague day and the midnight-balance anchor (07a §1) |
| `lib/pins.ts` | The pinned loader with its hash check | One loader for every instrument |
| `lib/r1-checks.ts` | The mechanics checks before any statistic: replica match, exit-bar location, force-close consistency, refusal on mismatch | Written against the new engine's trade type |
| `r1-d1.ts` (its sampler) | The month- and slot-matched placebo, with its fallbacks | Made a library function over any rule's gates |
| `r1-d2.ts` (its comparators) | Daily marks per session; comparators at matched volatility | A library function |
| `fetch-holdout-pins.ts`, `refresh-gold-pins.ts` | Pull, manifest and hash | Any instrument; writes into the protected store of R4.3 |

**Ideas that move, code that stays:**
- **`lib/replica.ts`** is a one-trade replica of the old engine for the five, built from the engine's own functions, so it is not independent. Its role moves (R7.4), done independently this time; its code is specific to the five.
- **`lib/holdout.ts`** holds round 1's dates, the weekend-drop rule and the cost cases. They become a registration's fields.
- **`data_quality.py`** holds the data-quality checks. They become R4.4, in TypeScript.

**One-offs to leave behind.** They reproduce the audit's numbers on this branch and nothing else:
- `baseline-two-ways.ts`, `bias-alignment.ts`, `costs.ts`, `intrabar-h1.ts`, `paper-replay.ts`, `param-sensitivity.ts`;
- `phase2-*.ts`, `phase2.sh`, `phase3-*.ts` and `lib/phase3-*.ts`;
- `ftmo-break.ts`, `ftmo-clock.ts`, `ftmo-costs.ts`;
- `window-stats.ts`, `snapshot-rules.ts`, `lib/rules-snapshot.ts`, `lib/harness.ts`, `lib/env.ts`;
- `r1-t0.ts`, `r1-d6.ts`, `r1-forward.ts`, `r1-gates.ts`, `r1-helper-check.ts`;
- `spring_reconcile.py`;
- the four `_debug-*.ts`.

**What the branch needs before it can land on `dev`:**
1. **`review/VERDICT.md` goes first, alone,** as a docs PR, but **only after the CI fence has learned the pause rule** (the operator, 15 December). Decision 0015's fence opens on `VERDICT.md` being on `dev`. If the verdict landed first, the fence would open before the five are paused (VERDICT §7).
2. **The hold-out and locked-window pins must not land as readable files.** That covers `review/data/*-holdout-pre2015.json` and `*-locked2-2026-12-11.json` (R4.3). They move into the protected store first. Until that store exists they stay on this branch only.
3. **`review/scripts/` stops compiling once the old engine is deleted.** It must either land in a folder outside `make typecheck`, with a README saying it reproduces the audit at a named commit, or stay on this branch, with the branch kept. My recommendation is to keep the branch and land only the files that are text: the reports, the ledgers, the parity list, `review/log.md` and the results JSON.
4. **`review/patches/A3-pair-quality-alert.patch`** lands as history, not applied (VERDICT §2, A3).
5. **Line citations in `review/*.md` go stale** once code moves. That is expected. The reports name the commit they were written at.

---

## 11. The engine's live side (added)

Research needs a live side only when a rule passes. These are the audit's findings that the new engine must not repeat. Each is listed with the proof that it does not.

| Requirement | Reason | Proof |
|---|---|---|
| At most one open position per rule and instrument, enforced by the database; every write's error read | 04 F4, D-04 | Two concurrent ticks open one position |
| An exit needs only a price; a missing feed alerts | 04 F5 | A tick with no bars still takes a stop from a price |
| Every outbound call has a timeout; ticks do not overlap | 04 F3, D-19 | A stubbed slow provider times out; a second tick waits or is skipped |
| Once per bar close, at the close | 01 A10: entries 121 to 210 minutes late | A tick an hour after the close does not enter |
| Halts on FTMO's day: daily loss from the balance at Prague midnight; a max-loss halt at the fixed floor | A16, D-36, 07a §1 | Hand-worked halt days, including one in a week where the US and EU clocks differ |
| One list of exit reasons and events, from which the database CHECK is generated | 01 A4, D-01, P1 | The B9-style contract test, on the generated lists |
| Pausing a rule never orphans an open position | 04 F2 | Pause with an open position: it is still managed, or flattened, as the pause says |
| Alerts on money and data, not only on liveness: nearing max loss, a halt, a refused fill source, a stale feed | 04 F6, 05 F4 | One test per alert |
| No broker call from a page's server action | D-29 | Broker calls exist only in the scheduler's module |
| The quote source is the execution venue's, or none | 01 A11; the quota that runs out on busy days (parity list) | Fill rows show the venue as their source |

---

## 12. What I left out (cut), and why

- **"The stop first" as an absolute.** Kept, but settled by finer bars where they exist (R2.2), because the audit had them.
- **A news calendar in the bench now.** It waits until a registered rule names events (R4.5, VERDICT P10). *(Overtaken on 17 December by F25, §13: the calendar is needed for the releases F25 lists.)* FTMO's clause on opening trades around scheduled news is ambiguous (07a §1), and the old veto never fired (D-32).
- **Optimisation of execution** (limit orders, partial fills, queue position). No rule in the queue needs it, and FTMO's execution is a simulation with "up to 200 ms" delay (07a §1).
- **Multi-account copy logic.** Under FTMO's $400K cap and its rule on "identical or substantially similar trading" across accounts, this is a later question (07a §1).

---

## 13. Findings from B18, the hand-worked trades (added 16 December)

B18 is worked from this file alone (`docs/bench/b18-hand-worked-trades.md` on `feat/b18-hand-worked-trades`, a branch from `dev`). Every step this file did not settle is a finding.

**How to read this section:**
- The fix given for each finding is part of the requirements from now on. It overrides the section it names where they conflict.
- Where a fix is a choice that is not mine to make, it says so.
- **Dev-setup reads this section before B6 to B8.**

| # | What 07 did not settle | The fix | Where B18 uses it |
|---|---|---|---|
| F1 | **When and at what price an entry fills.** R2.1 gives the side, not the instant | A decision is taken at a bar's close; **the entry fills at the next bar's open,** on the side that fills, with the spread of that half-hour. That matches R1.2 (a bar is seen once closed) and R2.3 (a gap entry fills at the reopen) | every case |
| F2 | **Which spread applies to a bar longer than the spread table's half-hour** (H1, H4), whose high or low could have printed in any of its half-hours | Use the finer pinned bars where they exist. Otherwise use **the widest spread among the half-hours the bar spans.** That leans against the rule for stops and for targets alike | stated in the conventions; no H4 case yet |
| F3 | **Rounding when half the spread is not a whole number of steps** | Round **against the rule:** the ask up, the bid down, to the step | the test spreads avoid it; a case will be added |
| F4 | **Slippage.** R2.3 covers gaps only. Yet D4 and MM refer to "the bench's slippage" | **Add a requirement (R2.10): slippage on market and stop orders, per instrument and half-hour of the week, from the tick data,** pinned like the spread table. Until it is measured, a registration states its figure, and the doubled-cost run covers it. B18 uses 0 and will add one case with a stated figure | T01–T06 at 0 |
| F5 | "The first price beyond" a gapped stop | With bars, it is **the open of the first bar beyond the stop, on the closing side.** Wording only | T05 |
| F6 | **The commission's basis.** 0.0014% "of volume", but per side or per round trip, on which price, rounded how? (07b found the same gap for forex) | **On each fill, on the fill's notional** (lots × contract × fill price) in the profit currency, **rounded half-up to the cent per fill.** Unverified until a platform statement or FTMO's own text is read | every case |
| F7 | **Swap mechanics:** what a "point" is, when the rollover falls, and the triple-swap night | A point is the instrument's price step: 0.01 on gold, so −85 points is −$85 a lot a night. **The rollover is at 00:00 platform time** (17:00 New York), charged to a position open then. **The triple-swap weekday is not in FTMO's data** (07b). It must be read from the platform or FTMO before B4 is green; until then it is marked unverified, and B18 uses Wednesday as a stated test value. Saturday and Sunday have no rollover | T04, T05 |
| F8 | **How risk becomes lots.** R2.9 gives the rounding, not the inputs | Risk = the registered percentage of **the balance at the decision.** The distance is from **a reference price: the decision bar's close on the fill side, using the fill half-hour's spread,** to the stop. Then round down to the step (R2.9). The fill can differ from the reference; T06 shows $1,109 risked against $1,000 planned, after the break. **Whether the balance or FTMO's initial balance is the base is the operator's choice;** B18 uses the balance. **The operator chose the balance at the decision (17 December)** | every case; T06 |
| F9 | **What R is.** The old code has three formulas (`docs/DEBT.md` D-02, D-11), and 07 chose none | Report both: **R_fill** = net ÷ (\|fill − stop\| × lots × contract), and **R_nom** = net ÷ the risk planned. **The statistics use R_fill,** which is what the trade risked. They differ by 0.13R in T06. **The operator chose R_fill, with R_nom reported beside it (17 December)** | every case |
| F10 | **Counting bars for a time exit** | The fill bar is bar 1. "Exit after N bars" means flat at bar N's close, filled at bar N+1's open on the closing side | T09, T10 (planned) |
| F11 | **A wall-clock exit off the bar grid.** D11's "flat at 16:45 New York" falls inside the 16:30 bar on 30-minute data | **A wall-clock time must be on the grid of the rule's bars,** or the registration names finer bars. The runner refuses otherwise (R5.2). **D11's draft must change to 16:30, or name 5-minute bars, before it is registered** | T04 (on the grid) |
| F12 | An exit due inside the break | Settled: R2.5's "an order due inside it" covers exits as well as entries | — |
| F13 | **A price exit and a time or rule exit in the same bar** (R2.2 covers stop against target only) | **The price exit inside the bar comes first;** the time or rule exit acts at the bar's close | T24 (planned) |
| F14 | Whether the fill bar's own range can trigger the stop or target | Settled: yes, the position exists from the bar's open. Stated in B18 | T01–T06 |
| F15 | **Whether R2.6's refusal looks at the decision or the fill** | **The fill instant.** The refused interval is [closure − 2 h, closure) | T07 (planned) |
| F16 | Which FTMO day a cost counts on | The day it is charged: swap at the rollover, commission at each fill. One line added to R3.1 | T04, T05 |
| F17 | **The margin check's price and base** | Margin = lots × contract × the fill-side reference price ÷ leverage, in the account currency. Free margin = equity − margin in use, at the decision | T21 (planned) |
| F18 | A margin refusal's record | Settled with one word: logged, as a skip below the minimum is | T19, T21 (planned) |
| F19 | R3.2's Tokyo close and the settlement times were unread | Read on 16 December; R3.2 now gives them | — |
| F20 | A target gapped through | Settled by R2.3 (at the target, never better) | T15 (planned) |
| F21 | **"The reopening price plus the spread"** (R2.3) | **Plus half the spread:** the reopen's ask for a long, its bid for a short | T18 (planned) |
| F22 | **The spread table's clock** | Half-hours of the venue's week **in New York time** (the bar grid), from the Sunday reopen. The weeks when London or Europe shift against New York are not separated. That is a known blur of an hour around the London open, stated in the table's manifest | — |
| F23 | **The venue's reopen (18:05) is not on the data's grid** (OANDA reopens at 18:00), so "the reopening price" has no bar | **The bench pins 5-minute bars, or finer, for the half-hours around the break** (16:30–17:00 and 18:00–18:30 New York) where the provider has them. Without them, a fill due at the reopen takes the open of the first bar starting at or after 18:05, which is the 18:30 bar on 30-minute data. The registration states which | T05, T06 |
| F24 | **Data bars that include minutes when FTMO is closed** (16:50–17:00 and 18:00–18:05 New York) could print a stop or target FTMO never traded | With finer bars, those minutes are ignored. Without them, a stop touched in such a bar is taken and a target is not, by the same rule as R2.2 | T04 (no touch); T23 (planned) |
| F25 | **A news jump inside a bar (R2.3's news bar).** If the provider's bar at a release opens on a price from before it, the jump sits inside the bar, and convention 4 fills a stop at its level. The 4 September case shows that bars cannot tell a gap from a jump. It does not show the jump's size: that stop also waited for the paper engine's five-minute poll (01-audit; reworded 21 December) | **R2.10's slippage table keeps separate rows for the half-hours that hold a scheduled US tier-1 release** (payrolls, CPI, the Fed's decision), measured from tick data around past releases. A stop touched in such a half-hour fills at its level plus that slippage, or at the first tick beyond it where the release's ticks are pinned. **So R4.5's calendar is needed, for those three releases, by every rule that can hold a position across one,** not only by rules that name events | T14 (added 17 December) |
| F26 | **An entry whose stop or target is already passed at its fill** (a gap between the decision and the fill), or whose stop is nearer than the venue's stops level | **Refused and logged,** as MT5 refuses stops on the wrong side of the price or inside the stops level, measured from the bid for a long and the ask for a short (21 December; the §13 addition below). The stops level per symbol comes from the January capture (07b) | T18 (added 17 December) |
| F27 | **Rounding a size down in binary floating point** can lose a step: 0.29 ÷ 0.01 = 28.999…, which rounds down to 0.28 lots | **Size arithmetic is exact:** whole cents of risk and whole price steps, or a decimal type (one method since 21 December: the risk truncated to the cent; the §13 addition below). A size that is a whole number of lot steps stays that size | T20b (added 17 December) |
| F28 | **The margin in use** by open positions. F17 settled a new position's margin, not this | **Each open position's margin at its current fill-side price** (the ask for a long), as MT5 computes margin for CFD-leverage symbols. Unverified until the capture's calculation-mode row is read (07b). The account's margin mode and the hedged margin also apply (21 December; the §13 addition below) | T21 (added 17 December) |

**For dev-setup** (through the operator):
- F1, F4, F6–F9, F11, F23 and F24 change what B6 to B8 must do.
- F7 and F6 add two fields that B4 marks unverified: the triple-swap weekday, and the commission's basis.
- F11 changes D11's draft. It is changed: the exit is at 16:30, and the drift hours start with the 18:30 bar (17 December).
- F9: the operator chose R_fill on 17 December. F8: the balance at the decision.
- **F25 to F28 (17 December)** change B6 to B8 and R2.10. F25 also brings forward R4.5's calendar for three US releases. F26 adds the stops level to B4's fields, from the January capture.


### §13 addition, 21 December: the review of F25 to F28

One skeptical review in a fresh context (the operator's order of 21 December). **No Critical or High.** Seven Mediums and five Lows. The four defects are real, and the arithmetic of F27, F28 and the cases that cite them was re-checked by the reviewer: T14, T18, T20, T20b and T21 in full, the others by spot check. The fixes:

| # | Finding | Fix |
|---|---|---|
| F25, M1 | It said nothing for bars longer than 30 minutes: on an H1 or H4 bar the touch's half-hour is unknown | **A bar that contains a release half-hour uses the release row for any stop touched in it, unless finer pinned bars place the touch outside that half-hour.** B18 gains an H4 case (T25, planned) |
| F25, M2 | It covered stops only. A fill due at the release bar's open (F1: the 08:30 bar after an 08:00 decision) took the ordinary spread and no slippage, and so did a time or rule exit then. The 14:30 press conference and R4.5's 10:00 releases were not placed | **The release rows hold spread as well as slippage, and apply to every fill in a release half-hour:** entries, stops, targets and time or rule exits. **The releases:** payrolls and CPI (08:30), the Fed's decision (14:00) and its press conference (14:30, the same half-hour row extended). **Left out:** R4.5's 10:00 releases. They get release rows only if the tick evidence shows their half-hour's spread or slippage beyond the ordinary row's 90th percentile, which R2.10's manifest reports |
| F25, M3 | It misread its own evidence. The 4 September stop filled at the paper engine's 12:35Z poll, $49 through (01-audit:17), and part of that is the five-minute poll's delay. The tick evidence for release rows is thin | **Reworded:** the 4 September case shows that bars cannot tell a jump from a gap, not how large a jump is. **R2.10's manifest states the tick source and each release type's event count.** The source is FTMO's own ticks if the export of 07b §4 is allowed, else OANDA's gold ticks (March to September 2026, about seven events a type). A row with fewer than ten events is marked thin, and the registration says so |
| F26, M4 | It measured "already passed" from the fill. MT5 checks a buy's stop, target and stops level against the **bid**, and a sell's against the ask (from memory; B18's T18 already uses the bid) | **A long's stop, target and stops level are measured from the bid at the fill, a short's from the ask.** Unverified until the capture, like F28 |
| F26, M5 | It does not refuse a gap that inflates the risk. T18 already risks $1,329 against $1,000 planned, and a larger gap would risk 5.8% of the balance in one trade | **The operator's choice** (BLOCKED ON YOU, 21 December): resize at the fill, or refuse above a cap |
| F27, M6 | Its two allowed methods give different sizes. Balance $49,999.50 at 1% with a stop 2.50 away: exact decimal gives 1.99998, so 1.99 lots; risk rounded half-up to the cent gives 2.00 | **One method:** the risk is **truncated** to the account currency's cent; the size is floor(risk in cents ÷ (stop distance in price steps × value of a step in cents)) lot steps, in integers or a decimal type. A non-USD profit currency is converted at the decision's rate, truncated the same way. B18 gains the boundary case (T26, planned) |
| F28, M7 | It ignored the account's margin mode. On an MT5 hedging account, opposite positions on one symbol use the symbol's hedged margin; on a netting account they are one position (from memory) | **The margin in use follows the account's margin mode and the symbol's hedged-margin row,** both captured in January (07b §2, added). Until then the bench sums the margins of opposite positions on one symbol (conservative: it may refuse an entry the venue would accept), and reports each refusal the hedged margin would have allowed |
| Low 8 | F27's exactness stopped at size. F6's half-up rounding of the commission to the cent, and F3's rounding to the step, are exposed the same way | **Every rounding to cents or to steps is exact,** by F27's method |
| Low 9 | "(the ask for a long)" in F28 cannot be verified from the calculation-mode row. R4.2's fields lacked the stops level, the freeze level, the calculation mode and the margin rates | **07b §3's demo trade adds a margin reading with bid and ask beside it. R4.2 lists the four fields** (added above) |
| Low 10 | B18 does not exercise all of F26: no stops-level value in its test specification, no stops-level or target-passed case, T18's refusal stated but not worked. Its specification cites the swap and the 1:15 leverage as sources, though they are provisional | **B18 gains T27 (a stops-level refusal and a target already passed), and its specification labels every FTMO figure a test value** (planned, on `feat/b18-hand-worked-trades`) |
| Low 11 | Stale cross-references: R4.5 still waited for a rule, §12 still cut the calendar, and the planner list still said "waiting" | Marked at each line (above) |
| Low 12 | Gaps that matter once D6's trailing-stop and half-off cells are registered | **Open, to settle before any rule that modifies a stop or closes in part is registered:** the stops and freeze levels on a modification; how half a size is rounded (F27's method, floor); the margin after a partial close; whether R2.10's slippage stacks on a gapped stop's open (T14: no, the gap is the fill); and the order of a stop-out, which the reviewer believes is reachable only on a gap that already breaches the max loss |

**What it changes for dev-setup:**
- **F25:** the release rows hold spread too, cover every fill, and apply to any bar that contains a release half-hour.
- **F26:** the stops level is measured from the bid or the ask, as above. The resize-or-refuse choice waits for the operator.
- **F27:** one rounding method, everywhere.
- **F28:** the margin mode and the hedged margin.
- **B4** gains the fields listed under R4.2.

B18's three planned cases (T25 to T27) are added on its branch before B18 is matched.

## For the planner

- **What this file is:** requirements for the engine and the bench, each with a reason and a proof. Ids R1.1 to R7.5, plus §§8 to 11.
- **The ones that decide whether research can be trusted:**
  - one rule function for bench and trading (R1.1);
  - fills on the side that fills, with a measured spread by time of week (R2.1);
  - the three clocks (R3.1);
  - the protected hold-out (R4.3);
  - the registration and the runner's refusals (R5.1 to R5.3);
  - the bench's self-tests: random walk, planted edge, hand-worked trades, replica (R7.1 to R7.4).
- **Added on 15 December, from 08 and the operator's decisions:**
  - the exchange clocks and named times (R3.2);
  - the event calendar (R4.5), brought forward for F25's releases on 17 December;
  - the quote and spread logger, as dev-setup's first proposal (R4.6);
  - the no-edge rows (R6.1);
  - the cross-instrument bootstrap (R6.2);
  - counting bets across correlated instruments (R6.3);
  - FTMO's symbol data as R4.2's source (07b).
- **Added to the operator's list:**
  - accounts shared by rules (R1.5);
  - FTMO's gap-trading clause enforced (R2.6);
  - lot, minimum and margin (R2.9);
  - an instrument specification (R4.2);
  - decision parity with the live adapter (R7.5);
  - the live side's requirements (§11).
- **Cut:** sweeps, walk-forward optimisation and search in any form; the monthly re-validation; a news calendar until a rule needs one; execution optimisation.
- **Before the branch lands on `dev`:** the verdict alone first; the hold-out and locked pins never as readable files; the scripts kept on the branch or outside `make typecheck` (§10).
- **Least sure of:**
  - whether 200 random-walk series and 20 hand-worked trades are enough. They are floors, not proofs;
  - the gap-trading clause's reach on news (07a §1). Here it is enforced only for closures.
- **Not checked:**
  - FTMO's symbol specifications beyond gold and the leverage table (07a §1);
  - the triple-swap weekday on FTMO.
