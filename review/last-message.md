**Both ARB algorithms are flat.** Their positions closed at their stops on 16 December at 16:00 UTC, by the engine. So their pause waits only for your word: question 1 below.

**Parity events.** Read at 12:27 and at 13:45 UTC:
- the ARB pair's two stop-outs on 16 December, at −$440.72 and −$435.79. Both filled below the 3,626.07 stop, by $8.26 and $6.29;
- nothing else: no open, halt or auto-pause, and no `scan_overdue` row since the pause.

**Pushed to `review/skeptical-audit-2026-10`:**
- `a0e240f`: section 1;
- `d56b6d0`: section 2 and the capture list;
- `dc6bcb0`: 07 §13 F25–F28 and D11;
- `d4502b0`: section 4;
- `0761ae3`: section 5's draft;
- `1e05bf5`: the first review's fixes;
- `e59025f`: the second review's findings, stated and withdrawn where they apply;
- the last commit: this message.

B18 is on `feat/b18-hand-worked-trades` at `e2aba39`, with no PR. That worktree has no install, so its commit hooks did not run.

**1. Three of the five are paused** (VERDICT §1, §6 and §7, additions of 17 December; ledger row `2026-12-17T12:27:33Z`).
- **The statement.** `status = 'paused'` on 824b6e40, 52e911a6 and 6cea13b6, guarded so that it cannot touch an algorithm with an open position. Expected 3 rows; returned 3, at 12:27:33 UTC.
- **I named the three ids.** The same guard over all five would have returned 5, because the ARB pair was already flat, and you kept their pause for your own word.
- **What reads `status`, checked first,** at `dev` `4b9a6bd`. None gets worse with three paused:
  - the heartbeat counts and checks active algorithms only;
  - the dead-man's checks take the two ARB scans, or `cron_idle` when none is active;
  - `deploy.sh` needs `stale_count` 0;
  - the daily summary reads the kill switch's file, and its paused-pairs count takes active algorithms only.
- **After the 12:30 scan:** only the ARB pair scans, the manage ticks run, and there is no `scan_overdue` row.
- **At the full pause,** the heartbeat answers `idle` with `stale_count` 0 and both crons write `cron_idle`, so the alarms and deploys stay quiet. Dev-setup's check of today says the same.
- **My table of 16 December** named the `scan_overdue` rows but missed what they do to deploys. Dev-setup's trace was right.

**2. FTMO's pin, and the capture list** (07b).
- **The raw file is deleted,** and its manifest and hash are kept. The hash still checks from history at `6741301`. There was no force-push.
- **Recorded as automated, with their figures unverified:**
  - the browser readings of 18 November and 16 December;
  - the pin;
  - **and also my own fetches behind 07a §1, and the terms PDF,** which the same reading of 9.4.6 reaches.

  They are labelled where they are used: 02a, 06, 06a, 07 R2.4 and R4.2, 07a §1, D11, MM, and VERDICT's item 5.
- **The January capture** (07b, "The January capture"):
  - **MT5,** a Swing trial in USD at $100K if it is offered. Screenshots of the account details, and of the platform clock beside a UTC clock.
  - **The Specification window** for 7 symbols: gold, silver, platinum, US500, GER40, UK100 and JP225. Tier 2 (at most about 20 more) follows section 5's queue. The rows I need are listed, including volume step and minimum, 3-days swap, stops level, margin and sessions.
  - **One demo trade, needed:** 1.00 lot of gold, held about a minute at 10:00–12:00 New York, with the Deals view of both fills. It settles the commission's basis.
    - Optional: the same in EURUSD.
    - Optional: a 0.10-lot gold long held Tuesday to Thursday, to see the swap's unit, its time and the triple night.
  - **Market Watch readings,** for scaling OANDA's spread table:
    - each one is a screenshot of MT5's Market Watch beside OANDA's practice quote list, three shots 15 seconds apart;
    - at 01:15, 03:15, 10:00, 11:15, 13:10, 15:45, 16:25 and 18:10 New York;
    - on Tuesday to Thursday of one January week (19–21 January looks clear; I check the week you pick against the calendars);
    - the least that works: two days, without 01:15. Keep 18:10, the reopen.
  - **The screenshots show your login,** so they stay out of this public repository: the protected store, or your own files.
  - **One page to read by hand, when convenient:** FTMO's Trading Objectives, 2-Step tab. It verifies 07a §1's rules.

**3. B18 to T24** (`docs/bench/b18-hand-worked-trades.md`; 26 cases from 07 alone).
- **What the cases cover:**
  - Friday and holiday refusals at the fill instant;
  - every exit type, long and short;
  - gaps at a news bar, through a target, and an entry after the weekend gap;
  - the October split week;
  - sizes under and at the minimum, and at the margin limit;
  - a stop touched only while FTMO is closed (T23: +$2,080.45 with 5-minute bars against −$1,021.81 without);
  - a price exit against a time exit.
- **Checked:** each figure by a scratch calculator outside the repository.
- **Dates:** all in-sample, so the fixture passes the pin format's protected-period guard.
- **D11's exit moved to 16:30,** and its drift hours now start with the 18:30 bar (T11 works it).
- **New findings, in 07 §13:**
  - **F25:** a news jump inside a bar fills the stop at its level. Bars cannot tell this from a gap, which is the 4 September case. Fix: R2.10 keeps separate slippage rows for half-hours with a payrolls, CPI or Fed release, so R4.5's calendar is needed for those three by any rule that holds across one.
  - **F26:** an entry whose stop is already passed at the fill, or nearer than the stops level, is refused and logged, as MT5 would.
  - **F27:** in floating point, 0.29 ÷ 0.01 rounds down to 0.28 lots. Size arithmetic must be exact.
  - **F28:** the margin in use is taken at each position's current price (unverified until the capture).
- **For dev-setup:**
  - F25–F28 change B6 to B8 and R2.10;
  - F26 adds the stops level to B4;
  - F8 and F9 are decided (the balance at the decision; R_fill);
  - B18's fixture follows the pin format: mid M30 and M5 bar files plus the test spread table.
- **The blinding:** I read only `src/bench/pins/README.md` and `src/bench/README.md` at `dccb311`, and no code.

**4. The pass lines: your two questions, two reviews, and a problem that predates today** (07a §3, "Addition, 17 December").
- **The first review** (fresh context) found three Highs of mine. I fixed them:
  - W was set above my own "worth trading" definition: the grid cells were upper bounds, not the threshold;
  - the recency leg's benefit was misstated;
  - the funded account's edge check looked again and again at 90%, which stopped 29–41% of true SR 1.0 rules. It now spends α at 50, 100, 200, 400 and 800 live bets, and stops 6.4% of them.
- **The second review** found three more Highs. Under decision 0013 there is no third pass, so they are stated at the top of the addition, and **my recommendations on W and the leg are withdrawn:**
  - **W per registration** lowers W for fast rules: 0.55 at 40 a month against 0.92 at 15 (σ 1.0). It raises W above 1.0 for slow ones: above 1.55 at 5 a month, where D4's and D11's cells A (6–20 a month) sit. So it is not the "fewer false kills" I claimed.
  - **The leg's "clean" figure (83% of no-edge stopped)** counts runs the in-sample kill already stops. Read after the in-sample kill, the leg adds little unless the years before it are strong.
  - **The deepest one, which predates today:** gold's hold-out, 2007–2014, lies inside the published samples of all four drafts:
    - D11 and D4: Donati and Jung, 2001–2018;
    - CAL and MM: Baltussen et al., to 2020.

    The authors searched those years. A no-edge effect found that way passes the hold-out about half the time (the reviewer's estimate, not simulated), not 5%. **So for published effects the hold-out is not the proof §3 says it is.** Their proof has to come from the years after their samples. That is question 3.
  - Also open: a floating-point bug in §2's challenge model (`balance >= 1.1 * B0` fails at exactly $110,000), which biases the σ 1.0 no-edge rows a little.
- **What stands: six months, at a 50-bet floor with parity.**
  - **For a constant edge the length barely matters:** true SR 1.0 reaches the decision 71–72% of the time at every length, and a no-edge rule 3.2% against 2.9%, given the hold-out (15 a month).
  - **For an edge gone after the data on disk,** the case the forward check exists for, six paper months catch 6 to 12 points more: 23% against 16% at 15 a month.
  - **So your condition holds for constant edges, not for a recently gone one** (question 2).
  - The forward test runs past 50 bets until parity has seen each kind of event the rule meets monthly: weekend holds, rollovers, reopen fills, a Friday refusal and a month-end.
- **Paper months against a small account's:**
  - **Paper buys parity before FTMO sees a trade.** A bug that enters in the two hours before the Friday close breaks FTMO's rules, so it risks the account standing, not just the fee.
  - **Paper buys every candidate at once,** each run in full.
  - **The small account buys FTMO's own fills,** which nothing else can give now.
- **Also fixed:**
  - H takes the in-sample's VIF, and every bound uses the same bootstrap error;
  - the decision reads §2's tables at the pooled estimate and at its lower bound;
  - stale lines are marked;
  - correlated passes make "at least one" less likely, not more.

**5. Where section 5 stands:** a draft is pushed (`review/08b-queue-under-the-new-lines.md`).
- **How it was made:** the reading was a research agent's on my brief. I rechecked its arithmetic, not its papers.
- **No single daily or multi-day effect is expected to reach SR 1 net on FTMO:**
  - the three that did in their papers have since gone or reversed: the overnight drift after 2020, the pre-FOMC drift after 2015, the FOMC cycle in 2017–2021;
  - FTMO's swaps cost about 0.2 SR a market a year beyond the interest rate, which sinks multi-day effects and carry;
  - swap-free effects held within one session barely clear the spread.
- **The best, central net SR:** turn of the month on indices 0.3; MM 0.2; D4's direction 0.2.
- **A portfolio of the survivors** reaches about 0.3–0.4 decayed, and 1.2–1.5 at the papers' sizes. The in-sample, mostly after publication, tests the decay before a hold-out is spent.
- **The second review's H3 applies here too:** of 08b's candidate members, only the turn of the month (sample to 2005) has a clean hold-out.
- **Of the four:**
  - **CAL: no,** not even as a calibration: t of about 2 even if the bench is right;
  - **D11: not alone;**
  - **D4 and MM: as members of one portfolio registration.**
- **A portfolio as one registration** is drafted as a proposed 07 R6.4:
  - the daily unit is the sum of the members' R, with zero days;
  - equal risk in annual volatility;
  - the hold-out is the span all members cover;
  - one trial, which spends every member's hold-out.
- **Still open:**
  - FTMO's figures, which wait for January;
  - OANDA's index history depth;
  - the turn of the month after 2008.
- **The per-market swap table is not in the public file,** for the pin's reason.

**Not reviewed:** 08b, 07b's capture list, B18's T07–T24 and 07 §13 F25–F28 had no skeptical-reviewer pass. Only 07a §3 and its scripts did.

BLOCKED ON YOU
1. The ARB pair's pause: both are flat. Do you authorise it? Recommended: yes, as one decision-0012 statement.
   - The statement: `status = 'paused'` on 1ebdce3d-4ab9-4e30-b5d3-075942b7cf69 and f4b56c3a-ff61-4233-a6da-224b39e1668a, guarded against an open position. 2 rows expected; I stop on any other count.
   - Then the record is pinned and the forward test reported once more.
   - If either opens a position before your answer, I say so and we wait again.
2. Is the forward test's floor 50 bets with parity, or 6 months? Recommended: 50 bets, with parity covering the rule's monthly events.
   - For a constant edge the length barely matters.
   - For an edge gone after the data on disk, 6 months catch 6 to 12 points more (23% against 16% at 15 a month). The funded check, now with a spending boundary, carries the rest on FTMO's fills.
3. For a published effect whose sample covers 2007–2014 (all four drafts), where does the proof come from? Recommended: the years after its published sample, registered and read once, instead of the hold-out.
   - The hold-out stays the proof only for effects whose sample ended before 2007, such as the turn of the month.
   - I redesign and simulate the legs on that basis, with W and the recency leg settled inside it, and it gets a fresh review before it decides any kill.

Next action: on your answers, the ARB pause statement, the record pinned and the forward test reported; then the legs redesigned for published effects, with §2's floating-point bug fixed and re-run. B19 and B13–B15 follow, as dev-setup's order allows. I start on your next message.
