I see no reason against stopping the five's new trades. But no single statement does only that, so I ran none, and the choice is question 1 below.

**Parity events, read at about 09:45 UTC: none.** There has been no pause, halt, open or close since 15 December. The two ARB positions are still open.

**Pushed:**
- to `review/skeptical-audit-2026-10`: `d971046` (section 1), `ca11f3a` (sections 3 and 4), `e56a54a` (section 2) and `41e5125` (07 §13);
- B18, on `feat/b18-hand-worked-trades` from `dev`, at `eb7f77a`.

There is no PR yet. The B18 worktree has no install, so the commit hooks did not run there.

**1. Stopping the five** (VERDICT §1, §6 and §7, dated additions). From the code at `dev`'s head:
- **`status = 'paused'`** orphans the two open positions, because the manage job only takes positions whose algorithm is active.
- **Auto-pausing the five watchlist rows** stops entries. The manage job keeps running the same exit function on the positions every 5 minutes. It also:
  - stops the scan's daily-loss halt. That halt cannot trip on these positions (each loses about $420 at its stop; the halt is at $4,000);
  - stops the scan's heartbeat. The dead-man's scan check then fails and pushes to your phone on every run, and the heartbeat writes 60 `scan_overdue` rows an hour;
  - stops the scan's quotes. The quota no longer runs out, so exits fill at quotes, not bar closes.
- **A rules change** would be improvising: a zero fails the validator.
- **The fence.** I recorded that 0017 is not built, and that no PR touches a file the five execute until the pause.
  - My reading: the verdict now lands on `dev` after the pause, because 0015 alone would let a marked PR change an executed file.
  - Overrule me if you want it earlier.

**2. FTMO's quotes (section 3).**
- **07b was wrong.** The Symbols page does show live quotes, from FTMO's own tick stream. I confirmed it by reading the page's files as text. 07b and R4.6 are corrected.
- **FTMO has no separate website terms.** The Challenge Terms and Conditions govern the site. Clause 9.4.6 forbids "automated means to view, display or collect information available through" it, and clause 9 survives termination.
- **So there is no logger on the stream.**
- **The same clause reaches my own `curl` reads,** including the pin of 15 December, which sits in this public repository (question 2). From now on the audit reads nothing on ftmo.com by script.

**3. Section 4.**
- **10 July, ruled as you leaned.**
  - The window starts at the Sunday reopen, 12 July 22:00 UTC.
  - 10 July is in-sample, and no pin is rewritten.
  - **No published number changes.** Round 1 used pins that end before 10 July, and all ten backtest trades in the window entered on or after 10 August.
- **The broker connection.**
  - There are seven MetaApi rows, all on FTMO-Demo. Each one's last error is MetaApi's 404, "account not found".
  - The five's row holds a good snapshot with no date on it. Its last probe failed on 25 October at 06:00 UTC.
  - Nothing has been probed since 25 October at 12:00 UTC, because the script skips rows with a 404.
  - The newest dated success is 29 June 2026.
- **`scripts/broker-spread-samples.jsonl`** is not in the main checkout. It is gitignored, and the sampler is in neither crontab.
- **R7.4:** your ruling is in 07.
- **The four reads are done,** and folded into CAL and MM.
  - Gold settles at 13:29–13:30 New York.
  - Silver (13:24–13:25) and platinum (13:03–13:05) fall off the 30-minute grid, so MM uses 5-minute bars for those two.
  - The Tokyo close was 15:00 until 1 November 2024 and has been 15:30 since 5 November.
  - Baltussen et al.'s predictor includes the overnight. Their gold R² of 0.25% is worth about μ/σ 0.04 a trade before costs, which is less than the costs. So CAL is even less of a candidate than drafted.
  - Li et al.'s out-of-sample R² is negative for all four indices.
  - **Still to read for MM:** Baltussen et al.'s equity-index rows, and what FTMO's JP225 prices from.
- **MM's cost screen.** A market leaves if its round-trip cost exceeds 0.10 of its window's σ. Both figures come from the spread table, fixed before any return. 0.10 is the median published gross effect.

**4. The pass lines redesigned (section 2):** 07a §3 is rewritten, and the simulation is `review/scripts/07a-evidence-design.ts`. Everything is in annualised Sharpe ratio (SR).
- **The lines.**
  - **W**, worth trading, is 1.0.
  - **H**, what the hold-out can detect, is 2.487/√(hold-out years), which is 0.88 for gold.
  - **K**, the in-sample kill, is the higher of the two: 1.0 for gold.
- **In-sample:** stop if the 90% upper bound is below K, which for gold means an estimate below 0.62.
  - **This is my departure from your wording.** The estimate itself would kill half of the rules that sit exactly at the line.
- **Hold-out:** the proof. Its lower bound must be above 0.
- **Forward test,** at least 6 months and 50 bets:
  - parity;
  - stop if the recent 90% upper bound falls below 1.0. "Recent" means the forward test, plus the locked windows for the final candidate;
  - the pooled out-of-sample lower bound must stay above 0.
- **Results** (20,000 runs a cell):

  | | New design | Withdrawn lines |
  |---|---|---|
  | True SR 1.0 reaches your decision | 71% | about 0 |
  | True SR 1.5 reaches it | 96% | 1.6% |
  | No edge, per direction, given it reached the hold-out | 3% | about 0 |
  | No edge, if the in-sample were clean | 0.05% | — |

- **Across directions,** at least one no-edge rule gets through 9% of the time with 3 directions, 14% with 5 and 26% with 10.
- **From registration to decision:** 6 to 9 months.
- **Where it is weaker:**
  - No-edge rules get through, as above.
  - A true SR of 0.5, which is not worth trading, gets through 11% of the time.
  - The proof rests on 2007–2014. An edge that has gone since then is caught only about 40% of the time in 6 months.
  - Similar directions share their luck.
- **I judge it acceptable on your costs,** with two guards:
  - the hold-out count goes with every decision;
  - the edge check keeps running on a funded account.
- **The four drafts' lines and kill tables are revised.**

**5. B18 is under way.** 7 cases are worked to the cent from 07 alone (`docs/bench/b18-hand-worked-trades.md`), and 17 more are planned. I have not read dev-setup's bench code, and will not until B18 is matched against it.

**What B18 has found in 07 so far:** 24 findings, in 07 §13, each with its fix. The main ones:
- **07 never says when an entry fills.** My fix: the next bar's open.
- **It never says how risk becomes lots, or what R is.**
  - Three formulas for R exist in the old code.
  - In T06 two of them differ by 0.13R.
- **There is no slippage requirement,** though D4 and MM refer to one.
- **The commission's basis and the swap's mechanics are unspecified:**
  - per fill or per round trip;
  - the rollover at 17:00 New York;
  - the triple-swap weekday, which FTMO's data lacks.
- **FTMO's break (16:50–18:05) is not the data's (17:00–18:00).**
  - There is no bar at FTMO's reopen.
  - OANDA's bars include minutes when FTMO is closed.
  - My fix: 5-minute bars around the break.
- **D11's 16:45 exit and 18:05 start fall inside 30-minute bars.** D11 must change before registration.
- **Smaller gaps:**
  - which spread applies to a bar longer than half an hour;
  - how half-spreads are rounded;
  - the margin check's price;
  - whether R2.6 looks at the decision or the fill.

**For dev-setup:**
- F1, F4, F6–F9, F11, F23 and F24 change B6 to B8.
- B4 gains two unverified fields.
- B4 also planned its specifications from the FTMO pin, which question 2 affects.

**Not reviewed:** today's 07a §3, the drafts and 07 §13 had no skeptical-reviewer pass.

BLOCKED ON YOU
1. Which statement stops the five's new entries? Recommended: auto-pause their five watchlist rows.
   - This keeps both positions under the engine's exit function.
   - It costs dead-man phone pushes until the pause, the scan's daily-loss halt (which cannot trip on these positions), and the bar-close fallback (exits fill at quotes).
   - The statement: `update algorithm_watchlist set auto_paused = true, auto_paused_at = now(), auto_paused_reason = 'operator 2026-12-16: no new entries until the pause' where ticker = 'XAU/USD' and auto_paused = false and algorithm_id in ('1ebdce3d-4ab9-4e30-b5d3-075942b7cf69','f4b56c3a-ff61-4233-a6da-224b39e1668a','824b6e40-042a-49fa-8d80-61e1e92f6d79','52e911a6-b4ed-4507-b0a3-5414e40ec16c','6cea13b6-86fb-41f6-9f2c-6bef47541a6a') returning id, algorithm_id, auto_paused, auto_paused_at;`
   - It should return 5 rows. I stop on any other count, and write the ledger row.
   - The alternative: pause the three flat algorithms now. The two holders could then enter again after their close, until each is paused.
2. What happens to the FTMO symbol pin, which sits in this public repository? Recommended: delete the raw file in a new commit now, and keep its manifest and hash.
   - Clauses 9.4.3 and 9.4.5 bar copying and reproducing FTMO's content.
   - The file stays in git history. Removing it from history means a force-push of this branch, which I would do only if you say so.
   - Dev-setup's B4 then needs another source for the specifications: you, reading the page by hand, or the platform with an account.
3. Which R do the statistics use? Recommended: R_fill, net P&L ÷ (|fill − stop| × lots × contract), with R_nom, net ÷ the risk planned, reported beside it.
   - 07 §13 F9 has the detail.
   - Sizing on the balance at the decision (F8) stands unless you say otherwise.

Next action: B18's remaining cases (T07–T24). I continue on your next message. The statement waits for your answer to question 1.
