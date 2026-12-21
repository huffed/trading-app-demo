# VERDICT — the skeptical audit of QuantTrader

**Date:** 2026-12-15 · **Branch:** `review/skeptical-audit-2026-10` · **Written from:** the audit's files 00 to 06b, `docs/MODERNISATION.md` and `docs/CODE_QUALITY.md` on `origin/dev` (`a7b8ac2`, then checked again at `5bd8470`, which adds #362 and #363 and changes nothing under `src/` or `scripts/`), and `docs/DEBT.md` there. Nothing new was run for this file. One read-only database read was made on 15 December at about 09:20 UTC, for the parity events and for the table counts in §3. *The dated additions of 15 to 21 December each say what they ran: database reads, two decision-0012 statements and the forward test's script.*

**Where the cited files are.** Every path under `review/`, and the ledger rows of 2026-11-25, 2026-12-17 and 2026-12-21 in `docs/decisions/deploys.md`, are on the branch `review/skeptical-audit-2026-10`, not on `dev`, until they land there (07 §10).

**What this file releases.** `docs/MODERNISATION.md` Part 2 (P1 to P20) has waited for it since 6 November. §4 gives a recommendation for each row, and **the operator confirmed all twenty on 15 December** (§1). Deletions will be made from §3 and §4, so every count and citation in them was checked against its source. A skeptical reviewer re-checked them in a fresh context before this file was pushed (§10). Those reviews cover the file as of `c56adf8`; the dated additions after it had their own review on 21 December (§10, addition).

**Parity events since the last report:** none. Read at about 09:20 UTC on 15 December:
- no watchlist row auto-paused;
- no pause event since 23:06 UTC on 14 December;
- no position opened or closed since 15:55 UTC on 14 December;
- the two ARB positions of 4 December are still open; *(they closed at their stops on 16 December, and all five were paused by 21 December: §6, additions)*
- the last scan completed at 09:15 UTC.

---

## Page one

**What the backtest claimed.** Five long-only gold algorithms on 4-hour bars, each a chart pattern inside a daily bullish-bias filter.
- **The published baseline** (`src/lib/cohort/m1-baseline.ts:71-73`): 843 trades, mean R 0.2551 and win rate 35.6%, from a "complete-fidelity harness" (`:9`).
- **Parity:** the ROADMAP said the backtest's daily-bias, regime and ADX alignment matched live exactly (`ROADMAP:821,880`, quoted in 01 A6).
- **FTMO:** the audit's own in-sample challenge simulation, before swap, gave 84% funded in about 20 months at $50K and 0.30% risk (02 §2.6).

**What was tested.**
- The code that produced those numbers (01).
- Their statistics, including the selection they came from (02).
- FTMO's costs, above all the overnight swap (02a).
- Regimes (03), operations (04) and the dashboard (05).
- Round 1 (06, 06b). It froze the five and ran them, once, on gold history none of them had seen: 2007 to 2014. It also tested:
  - whether their entries beat random entries under the same filter (D1);
  - whether the stack beats three plain alternatives (D2): buy-and-hold, being long whenever the daily bias is bullish, and a 100-day trend rule.

**What was found.**
- **The published baseline counted the wrong trades** (01 A2). At the paper engine's sizing it is 862 trades at mean R 0.343. With FTMO's swap it is **0.255**, 95% interval 0.093 to 0.418 (02a §2).
- **It was chosen from about 3,300 configurations** tried on the same 2015 to 2026 data, with no data held back (00 §3.3, 01 A15). The deflated Sharpe gives the probability that the true Sharpe ratio is above zero, after correcting for that search. With the swap it is about 0.02 to 0.03 at a cross-trial spread of 0.060, and below 0.01 at the 0.069 the five actually show (02a §2). The usual bar is 0.95.
- **More than all of the profit came from long bullish runs:** 150% of total R (03 §3.2). The trades outside those runs lost 0.55R each. With the swap, most years from 2015 to 2021 were near zero or negative (02a §2, by year).
- **On 2007 to 2014 the five made nothing.** Mean R was **+0.004** over 638 trades (420 independent bets). The one-sided 95% lower bound was −0.19 and the 95% interval −0.23 to +0.26. If the in-sample 0.255 were the true mean, this test would have passed 92 times in 100. Formally the result is **not shown out of sample** (06b, T0).
- **The patterns beat random entries in-sample, but not on 2007 to 2014.** In-sample, random entries under the same filter did worse (p = 0.003). On 2007 to 2014 they did as well as the patterns (p = 0.52) (06b, D1).
- **The stack beat only one of the three alternatives in-sample** ("long while the bias is bullish"). On 2007 to 2014 it beat none: its Sharpe was 0.01, against 0.15 to 0.31 for the three (06b, D2).
- **Paper trading since July** has 25 trades in 18 independent bets, at −0.34R a bet with the swap (06b, forward test). That is too few to say anything about an edge. Even if the backtest's 0.256 were true, a test at 25 bets would detect it 18 times in 100. *At the pause of 21 December the record ended at 27 trades in 19 bets, at −0.38R a bet (§6, addition of 21 December).*
- **The live engine is not the backtest.** It differs in:
  - the bias timing (A6);
  - the bar series (A9);
  - entry timing (A10);
  - fills, from a different price feed (A11; F1).

  It also carried two mechanisms that would have switched every algorithm off by January 2016 had they run on the history (A3). Its halt closes would have failed silently (A4).

**How the lines of evidence read together.** None of them settles the case on its own, but they all point the same way.
- The selection says an in-sample result this size is what a search of 3,300 configurations would find by luck.
- The hold-out finds a mean of about zero where the in-sample estimate would almost surely have shown.
- D1 says the patterns' in-sample advantage over random entries did not carry over.
- D2 says the stack added nothing to "be long when the bias is bullish" on unseen data.
- The paper record agrees in sign and is too short to weigh.

The hold-out's interval just reaches the in-sample 0.255, which is why the formal words are "not shown" and not "no edge". In plain words: **treat the five as having no edge that can be used or proven.** A forward test with 80% power to show an edge as small as the backtest's would take about 279 bets, which is years at their pace (06b, forward test).

**What follows.**
1. **No challenge on the five.** The operator accepted the round-1 table on 15 December.
2. **The five keep trading on paper,** unchanged, as a parity record, until the point in §6. Nothing is tuned on them. *(Superseded: all five were paused by 21 December; §1 and §6, additions.)*
3. **The engine is rebuilt as one engine** that both the tests and the trading run. The findings support that plan (§5), with two changes of order (§8).
4. **Deleted,** because nothing with evidence depends on them, each once nothing running uses it (§3, §7). Most go with the old engine, at or after the pause; a few unfenced ones can go after the verdict:
   - the LLM paths;
   - the search machinery;
   - the self-modifying paths;
   - the news veto;
   - the M1 gate;
   - the pages and tables of features that no longer exist;
   - most research scripts.

   The map is in §3.
5. **Research waits for the bench.** It is held to the pass lines in `review/07a-challenge-numbers.md`, under the requirements in `review/07-bench-requirements.md`.

---

## 1. Decisions this file asked of the operator, and the answers

The operator answered all five on 15 December (second message). The answers are recorded here and in the sections named.

1. **Part 2's twenty rows:** confirm or change each recommendation (§4).
   - **Answer: all twenty confirmed as recommended.** Each row in §4 says so.
   - P12: both of §8's changes of order are accepted.
   - P20 and every table drop in §3 are confirmed as the plan. Each is still a production write that the operator approves at the time, in a window, after its hashed export.
2. **The pause point for the five,** and what happens to the two open positions at it (§6).
   - **Answer: yes, as §6 has it.** The five run unchanged until the first PR that changes a file they execute is ready to merge, and are paused before it merges.
   - Waiting for open positions to close is the default, and the kill switch is not a routine end.
   - If waiting would hold a PR for long, the session asks the operator then.
3. **The fence rule after the verdict.** Paths the running jobs execute stay closed until the five are paused. The pause comes before the first such PR merges, and the CI fence learns to require it (§6, §7).
   - **Answer: yes, as §7 has it,** including the executed files outside `live-paths.txt`, with a recorded pause as a condition CI checks. Dev-setup designs it.
   - **This file does not land on `dev` before the fence has learned that rule.** *(Superseded by the addition of 16 December below: the rule was not built, and the operator confirmed on 17 December that this file lands after the pause.)*
4. **The delete list,** above all the table drops. They are production writes, each after a hashed export that is kept, because nightly backups are pruned after 30 days (§3).
   - **Answer: yes, as the plan.** Each deletion is its own PR with the three proofs of §9. Each table drop is approved as in answer 1.
5. **Two "decide later" items that cost something now:**
   - the OANDA positioning collector: 256 MB, every 20 minutes;
   - the two crons that serve only mirroring (§3).

   **Answer:** all three keep running until the pause, and are decided then, with the rest of the crontab in one change.

**Addition, 16 December (the operator's message of 16 December). Answer 2 is replaced.**
- **The five stop taking new trades now.** Their two open positions close when the engine closes them; nobody closes them by hand. When the last one has closed, the operator authorises the pause statement (§6).
- **The reason given:** keeping the record would cost a closed set of 169 files and a dozen globs, a new decision with its own CI job, and the workflows, `package.json` and `tsconfig.json` shut until the pause (dev-setup's proposal 1, `docs/status/2026-12-15-p1-fence-and-landing.md` on `origin/status/2026-11-18`). This file rates the record at "very little" as evidence (§6), and its parity lessons are already requirements in 07.
- **Dev-setup's proposal 1 (a draft decision 0017, not adopted) is not built.** Decision 0015 stands as it is. Until the pause, no PR touches a file the five execute (§7).
- **If the positions are still open** when dev-setup's first merge that needs a shared file is ready, the operator decides then whether to close them by command.
- **The statement** that stops new entries: no single statement does exactly that, so none has been run, and the options went to the operator (§6, addition).

**Addition, 17 December (the operator's message of 17 December). "All five now" is withdrawn.**
- **Not the watchlist auto-pause.** With every watchlist row auto-paused, the scan returns at `src/lib/scan/engine.ts:86`, before it writes `last_scanned_at` (`:148`). About 90 minutes later the heartbeat reports the five as stale and withholds the healthchecks.io ping. `make deploy` and its rollback then cannot verify, because `scripts/ops/deploy.sh:147` needs `"stale_count":0`.
  - Dev-setup traced this (`docs/status/2026-12-16-p3-revision.md` on the status branch), and I confirmed the two lines at `origin/dev` `4b9a6bd`.
  - My table of 16 December (§6) named the `scan_overdue` rows but not what they do to deploys. The option it recommended would have stopped every deploy until the pause.
- **Instead:**
  - **The three flat algorithms are paused now.** One decision-0012 statement was run on 17 December at 12:27:33 UTC (§6, addition of 17 December).
  - **The two ARB algorithms stay active until their positions close** by the engine's own rules. Each is then paused on the operator's word. If one opens again first, the wait starts again.
- **This file lands on `dev` after the pause.** The operator confirmed the reading of §7.

**Addition, 21 December: all five are paused.**
- The ARB pair was paused on the operator's word of 21 December, at 15:16:21 UTC, by one decision-0012 statement. Neither had opened a position since its stop of 16 December.
- The record is pinned, and the forward test is reported once more: it ends at 19 bets, below its first checkpoint, and decides nothing (§6, addition of 21 December).
- This file now goes to `dev`, alone, as a docs PR (§7, addition of 21 December).

---

## 2. Critical and High findings of 01, 04 and 05, and their state today

"Today" is `origin/dev` at `5bd8470`, where #363 merged at 09:38 UTC on 15 December.
- **No file under `src/` has changed on `dev` since 30 October** (`git log -1 origin/dev -- src`: `3bb4d38`, 2026-10-30). 04 and 05 were committed on 28 October. The Phase B commits of 30 October in between were declared zero-behaviour-change (dead files, duplicate helpers, types, tests).
- **So a finding marked open is still in the code.** Its cited line numbers may have moved a little where those commits touched the file.
- Where the cited lines were read again for this file, the row says so.

### 01, correctness

| # | Severity | Finding, short | State today | What happens to it |
|---|---|---|---|---|
| A1 | Critical | The M1 band cannot judge at n = 30: standard error 0.28 to 0.32R against a band half-width of 0.077R | Unchanged. The band check runs daily at 21:30 UTC (`ops/crontab`) and the M1 tab shows it | Delete the band, its cron and its tab. The forward test of 06 §8 replaces it while the five run |
| A2 | Critical | The baseline counted a $10K pool with a lot floor: 843 trades at 0.2551, not 862 at 0.343 | Unchanged: `m1-baseline.ts:71-73` still stamps 843 and 0.2551 (read again) | Falls away with M1. The lot rule of the new engine is P4 |
| A3 | Critical | The hour-filter ratchet and the pair auto-pause exist only live; on history they leave 46 of 872 trades and pause every algorithm by January 2016 | Hour filter **off** on all five since 25 November, 17:30 UTC (decision-0012 statement, `review/log.md:126`; read again on 15 December: `time_filter.enabled = false` on all five). Auto-pause **live**, pinned by `tests/characterisation/auto-pause.test.ts` (#361, merged 14 December), whose manage-tick case is an `it.fails` (04 F11). The alert form is written as `review/patches/A3-pair-quality-alert.patch`, not applied. A third mechanism of the same kind, the alpha-decay cron, can set `status = 'paused'` (`src/lib/cohort/alpha-decay.ts:322`; 05 F2). 04 F12 found it inert for the five (`no_baseline` for all five) | Delete all three in the rebuild; the new engine alerts and never pauses itself. Until the pause, any firing is recorded as a parity event (the operator's rule of 14 December). The patch is kept as the design of the alert and is not applied |
| A4 | Critical | Halt flattens and stagnant exits write exit reasons the database rejects, and the flatten did not check its write | Latent. The fix is draft #291, open and not merged. The B9 contract test compares the CHECK lists with the code | Falls away with the old engine: the new engine has one list of exit reasons from which the CHECK is generated (P1). If a halt fires before the pause, its close fails silently. That is a known risk on a paper record, accepted rather than fixed (§6) |
| A5 | High | Live against backtest on the 14 paper trades: one NFP stop filled $49 through the level; missed and extra trades outweigh it | Pinned by `tests/characterisation/live-exit.test.ts` and `live-exit-no-quote.test.ts` (#359, merged 14 December). Exit name, fill price, R on the ounces held and the lot floor are each an `it.fails` | Requirement of the new engine: one fill model, and the venue's own fill recorded beside it (07 §2) |
| A6 | High | The daily bias is one session staler in the backtest on the 17:00 and 21:00 UTC bars | Pinned as an `it.fails` at `tests/characterisation/daily-bias-alignment.test.ts:88` (P18); not fixed | Falls away: a new rule sees only closed bars, by construction (07 §1) |
| A7 | High | Overnight swap is modelled nowhere | Still unmodelled in `src/`. Modelled in the audit's `review/scripts/lib/swap.ts` (models A, C_low and C_high) | Requirement of the bench: swap per instrument, long and short, from data (07 §2) |
| A8 | High | The archived LLM validation (the "spring report") is unusable as evidence | Unchanged; the LLM path is dormant | Delete the LLM path (§3) |

### 04, operations

| # | Severity | Finding, short | State today | What happens to it |
|---|---|---|---|---|
| F1 | Critical | A missing quote is replaced, silently, by the last 4h bar's close | Pinned by #363, merged on 15 December (`5bd8470`). On 14 December the quota was spent: at `/api_usage` (not at `/price`, which the manage job calls) Twelve Data answered 429, with 1028 credits used of 800 (dev-setup's read, `docs/status/2026-12-14-usage-and-merges.md` on `origin/status/2026-11-18`). Fills at a bar's close were seen on 7, 9 and 10 December (`review/parity-list.md`) | The Twelve Data quote path is deleted with the old engine. The new engine fails closed and records each fill's source (07 §2) |
| F2 | High | No single emergency stop, and `status = 'paused'` orphans open positions | `make kill-switch` since D.3 (1 November, decision 0008). The script fixes for its open ends are on #342, which is open: D-27, D-28 and D-35, which carries D-25's script half. Pausing still orphans an open position: the manage job selects active algorithms only (`src/lib/scan/manage.ts:193-199`, D-19) | Keep the switch, pointed at the new engine's flatten. The pause point in §6 allows for the orphaning |
| F3 | High | No timeout on any outbound call, and no guard against overlapping cron runs | Open (D-19, "Wait — Phase D") | Requirement of the new engine: every outbound call has a timeout, and one tick at a time |
| F4 | High | Opening a position is not idempotent: check-then-insert, the insert's error discarded, no unique index | Open. `src/lib/scan/entry-open.ts:247` still reads `{ data }` only (read again). The discarded error is in D-04; the missing unique index is not on `DEBT.md` | Requirement of the new engine: at most one open position per rule and instrument, enforced by the database, and every write's error read |
| F5 | High | Positions go unmanaged, with the heartbeat green, when bars cannot be loaded | Open. `manage.ts:143-147` still `continue`s when `loadBars` returns nothing (read again). Not on `DEBT.md` | Requirement of the new engine: an exit needs only a price, and a missing feed raises an alert |
| F6 | High | Alerting covers liveness only, nothing on money or data quality | Partly closed. D.4 (1 November, decision 0009) added the unclean-stop alert, the deploy result and a daily summary, and #351 counts auto-paused pairs in it. There is still no alert on drawdown, on nearing max loss, on a fallback fill or on a halt | Requirement of the new engine (07 §2) |
| F7 | High | No spend cap on the live LLM path | Open; the path is dormant (D-07) | Deleted with the LLM path |
| F8 | High (process) | No CI, migrations applied by hand, deploys by hand | Mostly closed: CI on every PR (B6), the `protect-dev` ruleset (30 October), reproducible and ledgered deploys (D.1, 31 October). Migrations are still applied by hand, and production's recorded history may not replay (D-34) | P20 |

### 05, the dashboard

| # | Severity | Finding, short | State today | What happens to it |
|---|---|---|---|---|
| F1 | Critical | No account-level loss-limit view; each algorithm's gauge hides the account's total | Open. `src/app/(dashboard)/dashboard/page.tsx` last changed on 5 May (`e1b6ec6`), before 05 read it | Rebuild the dashboard around the account (FTMO's daily loss on the Prague day, equity against the 10% floor, open risk), with the new engine |
| F2 | Critical | The M1 statistic leaves out paused algorithms (survivorship) | Open. `src/lib/cohort/m1-evidence.ts:134-141` still selects `status = 'active'` (read again) | Deleted with M1 |
| F4 | Critical | A failed query shows a healthy, empty dashboard | Open. No `isError` in `kpi-summary.tsx`, `live-status-rail.tsx` or `open-positions-panel.tsx` (counted again) | Rebuilt. Until then, an empty panel is not evidence of anything: read the daily summary or the database |
| F3 | High | The M1 verdict is shown from trade 1, with no uncertainty, under a "complete-fidelity" label | Open (the label is still at `src/components/reports/m1-tab.tsx:63`) | Deleted with M1 |
| F5 | High | The "cron heartbeat" watches the manage job only, so a dead scan is invisible | Code unchanged since 30 October; not read again | Rebuilt with the new engine's own liveness |
| F6 | High | Stale data looks live; a silent daily-bar fallback is written to the database | Code unchanged since 30 October; not read again | The feed is rebuilt (§3) |
| F7 | High | "Why no trades for 54 days" is put down to the wrong cause | Code unchanged since 30 October; not read again | Rebuilt: each refusal says its own reason |
| F8 | High | "FTMO Pass" badges come from backtests run with the gates off | Open (`src/components/algorithms/portfolio-backtest-card.tsx:158-169`, read again) | Deleted with the backtest page and card |
| F9 | High | The validate page says the gates match live and offers one-click rule changes | Open (`src/app/(dashboard)/algorithms/[algoId]/validate/page.tsx:212`) | Delete the page |
| F10 | High | Promotion eligibility can read "Eligible to promote" at n = 5 | Open (`src/components/reports/eligibility-tab.tsx:95`) | Deleted with the eligibility tab and `src/lib/cohort/live-mirror-eligibility.ts` |

---

## 3. Keep, delete, rebuild

**The five calls:**
- **Keep:** keep as it is.
- **Tidy:** keep, and Part 1 of the modernisation applies.
- **Rebuild:** replaced by the new engine or bench, then deleted.
- **Delete:** nothing with evidence depends on it.
- **Later:** decide later, with what decides.

**Counts.** File and line counts are for non-test `.ts` and `.tsx` files on `origin/dev`. They match the audit branch, which has no `src/` change from `dev`. Table counts are from 15 December.

**When.** Nothing listed here is deleted while the five still execute it (§7).

### The engine

| Area | Where | Call | Why | What would decide (if Later) |
|---|---|---|---|---|
| Live engine | `src/lib/scan` (45 files, 8,306 lines); the cron routes `src/app/api/cron/{scan-active-algorithms,manage-positions,heartbeat}` | **Rebuild** | It re-implements the backtester and has drifted (D-02, A5, A6, A10, F1). Its errors are logged, not raised (D-04). Contracts exist in three versions (D-01). It can open twice (F4) and leave positions unmanaged (F5). E0's `it.fails` list is the measured gap | — |
| Backtesters | `src/lib/market-data/portfolio-backtest.ts` (1,398 lines), `prop-firm-backtest.ts` (645), `walk-forward.ts`, `backtest-metrics.ts`; the harness library `scripts/canonical/lib/pinned-eval.ts` (497) | **Rebuild** into the bench, then delete | Two backtest engines (portfolio and prop-firm), a walk-forward runner and the harness library. None models swap (A7) or the Prague day (A16). The golden file pins today's behaviour, not correct behaviour (P8).<br>**`pinned-eval.ts` goes last.** It is imported by:<br>• the golden replay (`tests/golden/replay.ts:28`, run by `make backtest`);<br>• E0's tests (`tests/characterisation/live-entry.test.ts:24`, `tests/helpers/live-exit-harness.ts:20`);<br>• `scripts/regime-report.ts:23` (`make regime-report`);<br>• `build-spread-model.ts:28` (Later);<br>• the audit's round-1 scripts.<br>So it outlives the golden file | — |
| Rule format | `src/types/algorithm.ts` (794 lines, `AlgorithmRules`), `src/lib/validators/algorithm.ts` (521), `src/lib/conditions` (1 file), `market-data/condition-evaluator.ts`, the gate ladder in `src/lib/algorithm` (28 files, 4,193 lines) | **Delete** with the old engine | The JSON rule blob, with its optional gates, exists so that a search can write rules. With no search it has no job. A new rule is code (07 §1) | — |
| Pattern detectors | `src/lib/patterns` (23 files, 2,325 lines) | **Later** | D1: on 2007 to 2014 the patterns did no better than random entries under the same filter | A registered rule that names a detector. It is then ported into the bench with a test on hand-worked bars |
| Search machinery | `src/lib/algo-search` (10 files, 2,884 lines), `src/lib/algorithm/combinatorial-search*`, `src/lib/features` (13 files, 1,313 lines), `src/app/api/admin/{combinatorial-search,walk-forward}`, `src/app/api/cron/{wfo,quarterly-cycle}` | **Delete** | At 2,000 to 3,300 trials and the cross-trial spread the five show (0.060 to 0.069), the deflated Sharpe with swap is 0.03 or below. At the ROADMAP's optimistic 0.044 it is 0.37 to 0.44, still far from 0.95 (02a §2). The trial ledger now stands at 3,307 (06b). The operator's brief of 15 December for 07 rules out parameter sweeps and optimisers (07 §9).<br>**Order:** this goes after the `deploy-*` scripts, because `deploy-engulfing-rr25-addition.ts:40` imports `algo-search/layer-b-enumerate` and `make typecheck` covers `scripts/canonical`. The audit's own `review/scripts/lib/harness.ts:8` imports it too (07 §10) | — |
| Statistics | `src/lib/stats` (8 files, 1,632 lines) | **Rebuild** as the bench's statistics library | One formula each (P13), with tests, taken from the versions round 1 used (`review/scripts/lib/`). They are listed file by file in 07 §10 | — |
| LLM paths | `src/lib/scan/llm-trader*.ts` and `entry-llm-*.ts`, `src/lib/ai` (5 files); the table `llm_decisions` (see the tables table below). **Not** `llm_decisions_archive`: it falls under the archive row (Later) | **Delete** | A8: the evidence is unusable. A13: a dormant path can still exit. F7: no spend cap. D-07. Any future use of a model is D9's read-only job, built new | — |
| Self-modifying paths | Hour filter (`src/lib/algorithm/time-of-day-filter.ts`, `src/lib/scan/per-hour-stats.ts`); pair auto-pause (`src/lib/scan/pair-quality.ts`); alpha-decay pause (`src/lib/cohort/alpha-decay.ts:322`, cron every 6 hours) | **Delete** | A3, D-06, 05 F2. The new engine alerts; only the operator pauses | — |
| News veto | `src/lib/market-data/economic-calendar.ts` (219 lines), `finnhub.ts`; `rules.news_veto` | **Delete** from the engine | It has never fired on the five (D-32). FTMO imposes no news rule in the challenge (A16) | Whether the bench carries an event calendar is **Later**: decided when a registered rule names events (P10) |
| Risk and prop-firm layer | `src/lib/scan/daily-halt.ts`, `flatten.ts`, `helpers.ts calculatePositionSize`; the portfolio halt in the scan route; `src/lib/constants/prop-firm.ts`, `markets.ts` (lot arithmetic) | **Rebuild** | UTC day instead of Prague (A16, D-14). Daily loss on fixed capital, not the day's starting balance (A16). No max-loss halt (D-36). Lots rounded three ways (D-08) | — |
| Kill switch | `scripts/ops/{kill-switch,resume,unpause}.sh`, `/api/admin/flatten-algo` | **Keep** | Decision 0008. It is pointed at the new engine's flatten by E4's four-step rename rule (add an alias, deploy, change the caller, remove) | — |
| Market data | `src/lib/market-data/{oanda,twelve-data,prices,price-cache,yahoo-finance,alpha-vantage}.ts`; the `price_cache` table | **Rebuild** | Silent fallbacks (F1, F5, 05 F6), a second bar grid, the 401s (D-31), the bar series (A9). The new engine has one bar source per instrument and fails out loud. The Twelve Data quote path is **deleted**: it was an accident (A11), and the free quota runs out on busy days (parity list) | — |
| Positioning data | `oanda_positioning_cache` (8,612 rows, 256 MB; the 20-minute cron) | **Later** | No rule uses it | Whether D8 (rates, dollar, positioning) is registered. If not, stop the cron and keep a hashed export |
| Sentiment | `src/lib/market-data/{sentiment-cache,sentiment-evaluator,news-sentiment}.ts`, `src/lib/signals/evaluate-live.ts`; the `sentiment_cache` table (0 rows); its daily prune cron, the route it calls (`src/app/api/admin/prune-sentiment-cache/route.ts:38`) and the SQL function `prune_sentiment_cache` | **Delete** with the old engine | Empty table; no deployed rule uses sentiment. `evaluate-live.ts` is imported by the deterministic entry path (`src/lib/scan/entry.ts`, used only for sentiment conditions, which the five lack) and by `src/app/(dashboard)/algorithms/actions.ts`, so it goes with the engine, not before | — |
| Brokers and mirroring | `src/lib/brokers` (12 files, 1,594 lines: MetaApi and cTrader), `src/lib/scan/live-execution.ts`, `broker-position-sync.ts`; the reconcile and broker-health crons; `settings/brokers` | **Later**, frozen | Mirroring is off, and nothing with evidence trades. cTrader stays dormant by the operator's earlier decision | A rule that passes 07a's lines, and the operator's choice of venue. Until then, no Phase E work here |
| Scripts that turn mirroring on | `scripts/canonical/enable-broker-mirror.ts` and the five `deploy-*.ts` | **Delete** | `enable-broker-mirror.ts` sets `live_trading_enabled: true`, and three of the five `deploy-*` scripts insert algorithms with mirroring on, outside the three make targets (D-33). All five deploy scripts deployed rules that are being retired. `tests/ops/makefile-host-targets.test.ts:184-189` asserts `enable-broker-mirror.ts` exists, so its deletion PR changes that test | — |

### Everything else

| Area | Where | Call | Why | What would decide (if Later) |
|---|---|---|---|---|
| M1 and cohort reporting | `src/lib/cohort` (11 files, 2,825 lines) | **Delete:**<br>• `m1-evidence` and `live-mirror-eligibility`.<br>• `m1-baseline`, at the pause. `paper-trading-actions.ts:3,393` (closed list) and `equity-hero.tsx:19,52` use its `clock_start` for the dashboard headline's "M1" period, so the headline needs another start date in the same PR.<br>• `alpha-decay`. Its importers change in the same PR: the drift tab (`src/components/reports/drift-tab.tsx:9`, through `reports/actions.ts:9-13`) loses its alpha-decay section, and `quarterly-cycle.ts:33` goes with the search machinery.<br>• `quarterly-cycle.ts`, with the `quarterly-cycle` route.<br>**Later**, with the Reports tabs they back: `engine-activity`, `drift-summary`, `cohort-report`, `cohort-report-diff`, and `scripts/cohort-report.ts` and `scripts/cohort-report-diff.ts`.<br>**Later**, with mirroring: `broker-health*` and `broker-spread-sample` (imported by `capture-broker-spread.ts:38-41`) | A1, A2, 05 F2, F3, F10 for the deleted ones | The Reports row below; mirroring |
| Research scripts (P7) | `scripts/canonical`, 62 scripts, plus the harness library `scripts/canonical/lib/pinned-eval.ts` | See P7 in §4: **delete** 52, **keep** 2 data fetchers, **Later** 7 (venue and spread tools, with mirroring), **rebuild** 1 into the bench. The harness library is rebuilt into the bench's statistics library | Every verdict these scripts produced is superseded by round 1 for the five | — |
| Auth and settings | `src/app/(auth)/{login,signup}`, `settings` | **Tidy** (Part 1) | Needed | — |
| Dashboard | `src/app/(dashboard)/dashboard` | **Rebuild** with the new engine; **tidy** meanwhile | 05 F1, F4, F5 | — |
| Algorithms list and detail | `algorithms`, `algorithms/[algoId]` | **Tidy** while the five run; **rebuild** for registered rules | — | — |
| Validate page | `algorithms/[algoId]/validate` | **Delete** | 05 F9 | — |
| Backtest page | `backtest` | **Delete** | 05 F8. The old backtester. The bench's one-page result replaces it (07 §8) | — |
| Reports | `reports` | **Delete** the M1, search and eligibility tabs. **Later:** the engine-activity, drift and cohort tabs (`src/lib/cohort/{engine-activity,drift-summary,cohort-report}.ts`) | A1, 05 F2, F3, F10, F19 for the deleted tabs | Whether a tab shows something the operator uses while the five run, or the new engine needs |
| Performance | `performance` | **Delete** | 05 F17: adds correlated backtest returns together and assumes a 6-year horizon | — |
| Journal | `journal`, `journal/new`, `journal/[entryId]` | **Delete** | `journal_entries` has 0 rows | — |
| Trades | `trades`, `trades/import` | **Delete** | `trades` has 0 rows; manual trade import belongs to a deleted product | — |
| Analytics | `analytics` | **Later** | `src/hooks/use-analytics.ts:34` reads `trades` (0 rows). It also buckets by the browser's local time (D-14) | Whether any panel reads paper positions and the operator uses it |
| Chart | `chart` | **Later** | Looking at bars is useful. The pattern markers read `backtest_trades` (`chart-markers.ts:93`) | Kept if the operator uses it, without the markers |
| Portfolios | `portfolios`; table `portfolios` (2 rows) | **Rebuild** as the account object | The scan route reads it for the portfolio halt (`src/app/api/cron/scan-active-algorithms/route.ts:67`), so it is live | — |
| Cron jobs | `ops/crontab`: 12 lines | **Keep:** `ops-health`, `backup`.<br>**Retire with the old engine:** `scan`, `manage`, `heartbeat`.<br>**Delete:** `m1-band-check`, `prune-sentiment-cache`, `alpha-decay`.<br>**Later:** `cohort-report` (with the cohort tab); `oanda-positioning` (as above); `reconcile-broker-positions` and `broker-health-snapshot` (with mirroring).<br>A cron's crontab line, its wrapper and the script it runs go in one PR. For example, `m1-band-check-cron.sh:52` runs `m1-progress.ts` every day, so deleting the script alone would fail the job each night | Each row above | — |
| Cron wrappers that are not installed | `scripts/{broker-spread-sampler,prereg-expiration,quarterly-research-cycle,validate-algo-monthly,walk-forward-opt}-cron.sh` | **Delete:** `quarterly-research-cycle`, `validate-algo-monthly`, `walk-forward-opt` (the search and the old validator).<br>**With the script each runs:** `prereg-expiration` runs `validate-preregistration.ts` (Rebuild), so it goes when that is rebuilt; `broker-spread-sampler` runs `capture-broker-spread.ts` (Later, with mirroring) | Not in `ops/crontab`. Tests that read these files change in the same PRs:<br>• `src/lib/stats/{broker-spread-sampler,validate-algo-monthly}-cron.test.ts` read two of the wrappers;<br>• `validator-output.test.ts:183` reads `validate-algo.ts`;<br>• `validate-preregistration-cron.test.ts:35` runs `validate-preregistration.ts`. | — |
| Cache clean-up route that is not installed | `src/app/api/cron/cleanup-caches/route.ts` (prunes `sentiment_cache` and `price_cache`; `:40`) | **Later**, with the market-data rebuild | No installed cron calls it | Whether the new feed needs a cache prune |
| Archive tables of the June reset | `paper_positions_archive` (38), `activity_log_archive` (17,164), `llm_decisions_archive` (1,923), last written 11 June | **Later** | They are the only record of trading before 11 June | Export to a hashed file, then drop, if the operator agrees that the export is enough |
| `algorithms` rows | 1,059 rows, of which 5 active | **Later** | The 1,054 others are the search's output, behind the trial ledger's count | Export the trial record, then delete the rows that are not deployed |
| Golden file and E0 tests | `tests/golden/`, `tests/characterisation/` | **Keep** until the old engine is deleted, then delete with it | Its `it.fails` list is the list of defects the new engine must not have. 07 turns each into an acceptance check | — |
| Infrastructure | `ops/**`, `scripts/ops/**`, CI, hooks, backups | **Keep** | Decisions 0005 to 0015 | — |
| Constants, utils, validators, Supabase clients, types | `src/lib/{constants,utils,validators,supabase,api}`, `src/types` | **Tidy**, except the parts named above | — | — |

### Tables used mostly by old or deleted features

**How a table goes.** A table is dropped only after every reader and writer below is gone.
- **Export first.** A table with rows is first exported to a hashed file that is kept. A backup is not enough: nightly backups are pruned after 30 days (`scripts/ops/backup.sh:15-16`).
- **The drop** is a migration, and a production write that needs the operator (P20).

**How readers were found.** `git grep 'from("<table>")'` on `origin/dev`, over `src`, `scripts` and `tests`, leaving out test files. The second review added readers that this search does not see: an embed, a table name held in a variable, and `Tables<>` types. Neither search sees SQL functions, views or policies.

`scripts/archive/` also has hits for `strategies`, `backtest_trades` and `llm_decisions`. They are outside `tsconfig`, and none runs.

| Table | Rows (15 Dec) | Readers and writers on `dev` | Call |
|---|---|---|---|
| `trades` | 0 | `trades/actions.ts`, `use-trades.ts`, `journal/actions.ts:19`, `use-journal.ts:124` (pages to delete); `use-analytics.ts:34` (Analytics, **Later**) | Drop after the Analytics decision |
| `journal_entries` | 0 | `journal/actions.ts`, `use-journal.ts` (pages to delete) | Drop with the journal pages |
| `sentiment_cache` | 0 | `src/lib/market-data/sentiment-cache.ts` (to delete with the engine) and its prune cron | Drop with the old engine |
| `strategies` | 7, last 16 June | `src/hooks/use-strategies.ts:23`, which the **kept** algorithms list uses (`algorithms/page.tsx`); `strategy-matrix.ts:147` (performance, to delete); `live-mirror-eligibility.ts:183` (to delete); the type `Tables<"strategies">` in `src/lib/supabase/row-mappers.ts:42,46`, which the engine executes | **Later:** drop only once the algorithms list stops reading it and the type goes, after the pause |
| `algorithm_geometry_sweeps` | 1 | `algorithms/[algoId]/validate/actions.ts:27,202,207` (the validate page, to delete) | Drop with the validate page |
| `algorithm_rule_changes` | 12, last 30 April | **Written by kept code:** `updateAlgorithm` (`src/app/(dashboard)/algorithms/actions.ts:96`), which only logs a failed insert. It is the audit record of rule, status and mirroring-flag edits (D-29) | **Keep.** It is not a dead table |
| `backtest_trades` | 1,134, last 18 June | `backtest/actions.ts:47,149,156` (the backtest page, to delete); `chart-markers.ts:93` (Chart, **Later**, whose markers go) | Drop after the backtest page and the chart's markers |
| `llm_decisions` | 36, last 19 June | `src/lib/scan/llm-trader-audit.ts` and the embed at `llm-trader-reflection.ts:69` (to delete); `use-llm-decisions.ts:55`, read by the **kept** algorithm detail page (`algorithms/[algoId]/page.tsx:10` → `algo-llm-decisions-section.tsx:7`); `src/lib/cohort/engine-activity.ts:332` and `cohort-report.ts:291` (Reports tabs, **Later**); `scripts/live-state.ts:90-93`, which counts it through a variable table name, so its check fails after a drop | Drop after the LLM path and all of those readers |

---

## 4. Part 2, row by row

**A row's recommendation:**
- **"Falls away"** means the code it is about is deleted (§3).
- **"Wait until a rule needs it"** means the bench or engine builds it only for a registered rule.

The last column is for the operator's confirmation.

| # | Item | Recommendation now | What would decide, or when | Confirmed |
|---|---|---|---|---|
| P1 | Which contract is canonical for exit reasons and activity events | **One list per contract, defined once in the new engine; the database CHECK is generated from it.** In the old engine it falls away; draft #291 closes unmerged when the old engine is deleted | — | confirmed (operator, 15 December) |
| P2 | One implementation of the rules: live or the backtester as the reference | **Neither: one engine, which both the bench and the trading run** (the operator's plan, supported in §5). The reference for correctness is the specification plus the bench's own checks: hand-worked trades and an independent replica (07 §7) | — | confirmed (operator, 15 December) |
| P3 | Which logged errors become raised errors on the money path | **All of them, in the new engine.** A failed read or write on the money path stops that rule's tick and raises an alert. No price, bar or fill is ever substituted (F1, F5, D-04). In the old engine it falls away | — | confirmed (operator, 15 December) |
| P4 | Lot quantisation and pool capital as a parameter | **Capital is a parameter. Lots are rounded down to the venue's step, and a size under the venue's minimum is skipped and logged, never rounded up** (D-08: the broker mirror clamps up to the minimum; MODERNISATION's example, 0.0084 lots on a $10K pool becoming 0.01, is about 19% over the intended risk) | The venue's step and minimum per instrument come from its specification (07 §4) | confirmed (operator, 15 December) |
| P5 | Delete, fence or fix the self-modifying and dormant paths | **Delete** (§3; A3, A13, D-06, D-07) | — | confirmed (operator, 15 December) |
| P6 | The trading-day boundary and the reporting day | **FTMO's day: midnight in Prague (CET/CEST), for halts and for reporting.** Bars stay on OANDA's New York 17:00 grid. Both clocks are explicit (07 §3) | The server-time rule FTMO publishes (07a §1) | confirmed (operator, 15 December) |
| P7 | Which research scripts are superseded | **All 62, as verdict scripts.**<br>**Keep 2** data fetchers: `fetch-pinned-history`, `fetch-dukascopy-ticks`.<br>**Later 7,** with mirroring (venue and spread tools): `capture-broker-spread`, `sample-forex-spreads`, `build-spread-model`, `snapshot-broker-health`, `broker-mirror-readiness-check`, `metaapi-connection-doctor`, `sync-account-capital`.<br>**Rebuild 1** into the bench's registration: `validate-preregistration`. The harness library `lib/pinned-eval.ts`, not one of the 62, goes into the bench's statistics library.<br>**Delete the other 52.** 45 of them are not fenced. Those go after the verdict; `enable-broker-mirror` goes first (D-33). Of the 7 fenced ones, 6 are fenced but not executed (the five `deploy-*` and `validate-algo`). They go after the verdict with the fence's marker, and the `deploy-*` scripts before the search machinery (§3). `m1-progress` goes at the pause, in one PR with its cron (§7). The three that serve the old engine's cache or rows (`rebuild-price-row-from-pinned`, `repair-price-cache-dupes`, `inspect-algo`) are among the 45. Being manual tools, they are deleted with the old engine, not before. Each deletion PR runs `git grep` for the path, because `algo-search.ts:241`, `comprehensive-daily-bias-sweep.ts:62` and `e27.5-cell-coverage-augmented.ts:177` start other scripts by path (MODERNISATION E10).<br>The deleted scripts take with them:<br>• the two shell runners (`e2-post-sweep.sh`, `run-augmented-f-f2.sh`);<br>• their rows in `scripts/dev/checked-scripts.mjs`;<br>• their results (`e2-results/`, `bo-results/`, the `*-results.json` files), which leave the tree only by the operator's call, as E11 leaves run artifacts to the operator. `e2-results/spread-model-2026-09.json` stays in any case: the audit's `review/scripts/costs.ts:17` reads it.<br>The spec and verdict notes (`*.md`) move to a history folder. **`scripts/canonical/data/`, the pins, stays** | — | confirmed (operator, 15 December) |
| P8 | What the golden file should pin | **Falls away with the old engine.** The bench's acceptance checks replace it (07 §7). The golden file stays until the old engine is deleted, so the old engine cannot change unseen while the five run | — | confirmed (operator, 15 December) |
| P9 | The bar path on a failed OANDA call | **Fail closed:** no bars, no decision, an alert. No fallback to a second provider or grid (D-31, A9, 05 F6) | — | confirmed (operator, 15 December) |
| P10 | The news veto | **Falls away** (deleted). A calendar in the bench **waits until a rule needs it** | A registered rule that names events | confirmed (operator, 15 December) |
| P11 | The fenced half of a failed broker close | **Wait** | Mirroring returning. The requirement is written now: a failed broker close leaves the position open and raises an alert (07 §2) | confirmed (operator, 15 December) |
| P12 | Roadmap sequencing after Phase E | **The operator's order:** verdict, then the engine and bench, then research on gold, then FTMO's other markets. With two changes (§8): the bench's offline half before the live engine, and a quote and spread logger started early. `scripts/canonical/ROADMAP.md` is marked historical | — | confirmed (operator, 15 December) |
| P13 | Which formula survives where the copies differ | **One each, in the bench's statistics library, as round 1 used them:** R as the trade's result after all costs, divided by its initial risk; the mean per independent bet; the circular block bootstrap; the deflated Sharpe as `computeDeflatedSharpe` (`src/lib/stats`, used in 02 §2.4). ATR and the display components follow the rule or page that uses them | — | confirmed (operator, 15 December) |
| P14 | What fails at startup; `OPERATOR_USER_ID` | **In the new engine, every key it needs is required, and a missing one stops it at startup with an alert.** `OPERATOR_USER_ID` (or its successor) is required. In the old engine it falls away | — | confirmed (operator, 15 December) |
| P15 | Config values that differ (leverage, premium zones, timeframe fallback) | **Falls away:** premium zones go with the patterns, and the timeframe fallback becomes an error. Leverage is read from the venue's specification per instrument, not from a constant | FTMO's Swing leverage per instrument (07a §1) | confirmed (operator, 15 December) |
| P16 | Whether `algorithms.rules` is parsed on the scan path | **Falls away:** a rule is code. The registration file is parsed strictly, and the runner refuses anything else (07 §5) | — | confirmed (operator, 15 December) |
| P17 | `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes` | **On for the new engine and bench from their first commit** (a project reference of their own); for the whole tree once the old engine is deleted | — | confirmed (operator, 15 December) |
| P18 | The dropped daily-bias flag | **Falls away** with the old engine | — | confirmed (operator, 15 December) |
| P19 | Orphan adoption, the session-started dashboard, the script that turns mirroring on | **Delete the script now** (after the verdict; it is not executed by the running engine). Orphan adoption falls away with `live-execution.ts`. In the new engine, broker calls come only from the scheduler process, never from a page's server action (D-29) | Mirroring returning, for the rest | confirmed (operator, 15 December) |
| P20 | Production's recorded migration history against the files | **After the five are paused and the dead tables are dropped:** one baseline migration taken from production's schema, checked by the D.6 restore drill. It is a production write and needs the operator and a window | The D.6 drill's result | confirmed (operator, 15 December) |

---

## 5. P2: one engine

**The findings support the plan.**
- Every live-versus-backtest difference the audit measured is a second implementation of the same rule:
  - the bias alignment (A6);
  - the bar series (A9);
  - entry timing (A10);
  - fills (A5, A11, F1);
  - sizing and lots (A2, D-08);
  - the consecutive-loss and cooldown counters (D-02);
  - the halts (A16, D-36).
- Choosing either side as the reference would keep the other side's defects. E0's `it.fails` tests show the live engine differs from the backtester on:
  - the exit's name;
  - the fill price;
  - R;
  - the lot floor;
  - the auto-pause path.
- **Round 1's replica was not independent.** `review/scripts/lib/replica.ts` is a one-trade replica that calls the engine's own exported functions for the stop, the exits, the gates and the conditions (`replica.ts:3-5`; ten imports from `src/lib`). Its 0 mismatches over 638 hold-out trades (06b) confirm the sibling-aware runner's path and bookkeeping, not the shared rule logic. A defect in a shared function would have been in both. The new engine needs a replica that is truly independent, which round 1 did not have.

**What "one engine" has to mean for the evidence to hold.**
1. **One decision function per rule,** pure, seeing only closed bars. The bench and the live scheduler call the same function.
2. **One sizing function and one cost model** (spread, slippage, commission, swap), shared by both.
3. **Fills cannot be the same code.** Live fills come from the venue. So the engine records two prices for every live fill: the model's fill and the venue's fill. The difference between them is the parity record, measured from the first live trade, not assumed.
4. **The reference for correctness is outside the engine:**
   - the written specification;
   - hand-worked trades;
   - an independent replica kept as a permanent test (07 §7).

   An engine that is its own reference cannot find its own mistakes. Round 1's replica shared the engine's functions, so it could not find a mistake in them.

**What I would do differently from a plain reading of the plan.** Build the engine for new rules only; do not port the five. They are paused before the new engine trades (§6), and porting them would spend the rebuild on rules that are not going anywhere. Once the old code is deleted, what remains of their behaviour is stored output:
- the golden file's trade lists;
- round 1's results under `review/results/`;
- the pinned paper record.

The golden replay, E0 and the replica all import code on §3's delete or rebuild lists, so they cannot run after the deletion. Round 1 is reproduced from this branch at `b4aac5a`, the commit it ran at (06b), not from `dev` after the deletions.

---

## 6. The five on paper

**Recommendation.** Keep them running unchanged until the first PR that changes a file they execute is ready to merge. That means what the scan, manage and heartbeat jobs and the other installed crons actually run (§7's closed list). *(Superseded: the operator decided on 16 December to stop new entries; the five were paused on 17 and 21 December; additions below.)*
- **Pause them before that PR merges,** not at its deploy. `dev` deploys only in windows, and a merged change is on its way to the host. A pause before the merge is also what the CI fence can check (§7).
- **Do not hold the modernisation for them.**
- **A change to a fenced file nothing running executes does not end the record** (§7).

If dev-setup builds the new engine in new paths first (§8), that point comes late, perhaps when the new engine is ready to paper-trade its first rule. The record then runs for free until it.

**At the pause:**
- **If the five are flat,** pause them: five rows to `status = 'paused'`, one decision-0012 statement.
- **If a position is open,** pausing orphans it (F2). Either:
  - **wait for it to close,** if that is near (recommended); or
  - **flatten with `make kill-switch`.** It pauses the algorithms and flattens their positions with the reason `manual`, which the database accepts, and records the event. It also:
    - disables the whole crontab, including `backup` and `ops-health`;
    - stops and disables the service;

    and everything stays off until `make resume` (`scripts/ops/kill-switch.sh:9-23`). It is built for emergencies, so using it as a routine end needs the operator's say and a `make resume` straight after. The algorithms stay paused through the resume.

  A position closed at the pause is marked as such and left out of the forward test's statistics, since no backtest trade would end there. The two ARB positions have been open since 4 December. *(They closed at their stops on 16 December; §6, addition of 17 December.)*
- **Pin the record:**
  - an export of the five's positions and activity events, hashed, under the same rules as the other pins;
  - the forward test reported once more on it, as information.

**What the record is worth after the pause.**
- **As evidence of an edge,** what it is worth now: very little. At 25 bets the chance of seeing the backtest's 0.256 is 0.18, and 80% needs about 279 bets (06b).
- **As parity evidence,** it is the only measurement of how this code behaved live. The parity list (`review/parity-list.md`) turns from a list of things to fix into a list of requirements the new engine's live adapter must meet, each with an acceptance check in 07.

The old engine's record does not carry over to the new engine as the same series. The new engine starts its own parity record (§8).

**Until the pause:**
- auto-pauses, halts and fallback fills are recorded as parity events at each database read, as now;
- the A4 risk (a halt's close failing silently) is accepted for a paper record.

**Addition, 16 December: new entries stop now, and the pause follows the last close** (§1, addition). The operator authorised one decision-0012 statement: the one that stops all five from opening new positions while the engine's own rules keep managing the open ones. The operator's condition: if no single statement does exactly that, do not improvise; give the options.

**State on 16 December, about 09:45 UTC** (read-only):
- all five `active`;
- one watchlist row each (XAU/USD), none auto-paused;
- two open positions, the ARB pair from 4 December, each risking about $420 to its stop on $100K;
- no auto-pause, halt, open or close since the read of 15 December.

**What each candidate does, read from the code at `5bd8470`.** None does exactly that, so **no statement has been run.**

| Statement | Stops entries | Open positions | Also does |
|---|---|---|---|
| `algorithms.status = 'paused'` on the five | yes | **orphaned:** the manage job only takes positions whose algorithm is active (`src/lib/scan/manage.ts:192-199`), and the scan no longer runs | nothing else, but it fails the condition |
| `algorithm_watchlist.auto_paused = true` on the five rows | yes: the scan returns before anything when every ticker is paused (`src/lib/scan/engine.ts:85-86`) | managed every 5 minutes by the manage job, through the same exit function the scan uses (`manage.ts:36,154`; `engine-process-ticker.ts:160-181`) | **(a)** the scan's daily-loss halt no longer runs for them (`engine.ts:94`). It trips at −4% of $100K in a day; each open position loses about $420 at its stop (3,626), and would reach −$4,000 only with gold near $2,200. **(b)** No `scan_completed` row is written while no active algorithm scans, so the dead-man's scan check fails each run and pushes to the phone (`.github/workflows/dead-man.yml:77`, notify-failure); `last_scanned_at` freezes and the heartbeat (every 5 minutes) writes five `scan_overdue` rows a run (`src/app/api/cron/heartbeat/route.ts:66-70`). **(c)** The scan's quotes stop, so the quote quota no longer runs out, and exits fill at a quote rather than the bar-close fallback (parity list, A11). **(d)** The rows look like the engine's own pair auto-pause, which the parity list counts; the reason text tells them apart. |
| `status = 'paused'` on the three flat algorithms only | for those three | none open | the two ARB algorithms can open again from the scan after their own close until they are paused; that fails "all five" |
| A rules change: `max_positions` or `max_per_ticker` set to 0 | — | — | fails the validator (`src/lib/validators/algorithm.ts:483-484`), and `src/lib/algorithm/rules-post-process.ts:98-99` resets a `max_per_ticker` below 1 to 3 for commodities wherever it runs; any other gate used this way changes the algorithm's definition. Improvising; ruled out |
| A code switch for entries only | — | — | a PR in the files the five execute, closed until the pause; ruled out |

**At the last close:** the pause statement (five rows to `paused`), then the record pinned and the forward test reported once more, as above.

**Addition, 17 December: the three flat ones paused, the ARB pair waiting** (§1, addition of 17 December). The operator authorised one decision-0012 statement: `status = 'paused'` on those of the five that hold no open position, written so that it cannot touch one that does, expecting 3 rows. The condition: before running it, check what reads an algorithm's status, and do not run it if any of those readers gets worse.

**State read on 17 December at 12:27:20 UTC:**
- all five `active`, `live_trading_enabled` false;
- no position open on any of them.

**The ARB pair closed on 16 December at 16:00 UTC, both at their stops** (`exit_reason` `stop_loss`), by the engine:
- `6a274578` (algorithm `1ebdce3d`) at 3,617.81, for −$440.72;
- `d6673b0f` (`f4b56c3a`) at 3,619.78, for −$435.79;
- the stop was 3,626.07, and each close logged a `stop_loss_hit` event, at 16:00:03Z and 16:00:05Z;
- both filled below the stop, by $8.25 and $6.29 (corrected on 21 December from $8.26, which subtracted rounded prices). Which route closed them, and at which price source, was not read.

**Since the read of 16 December at 09:45 UTC:** 107 scans for each algorithm after the 09:30 scan that read saw (corrected on 21 December from 108, which counted it), with only `signal_no_action` rows apart from the two stop events. There was no open, no halt and no auto-pause.

**What reads `status`, checked before the statement** (code at `origin/dev` `4b9a6bd`):
- **The heartbeat** counts active algorithms, and looks for stale ones, only among `status = 'active'` (`src/app/api/cron/heartbeat/route.ts:54-70`). Three fewer active algorithms means nothing goes stale.
- **The dead-man's checks** read `last_manage_tick()`, `last_scan_tick()` and `last_alpha_decay_tick()`. The first two take any `manage_tick` or `scan_completed` row, plus a `cron_idle` row when no algorithm is active (migration 00046; the scan route at `route.ts:148-157`; the manage route at `:45-65`). `last_alpha_decay_tick()` takes `alpha_decay_tick` rows, which the alpha-decay route writes on every run, with or without an active algorithm (migration 00050; `src/app/api/cron/alpha-decay/route.ts:62`; corrected on 21 December). The two ARB algorithms keep both crons writing.
- **`deploy.sh`** waits for a manage tick, a heartbeat tick with `"stale_count":0`, and a scan tick, each logging http=200 (`scripts/ops/deploy.sh:144-158`). Unchanged.
- **The daily summary:**
  - its `held-by-kill-switch` count reads the kill switch's file, not `status` (`scripts/ops/ops-health.sh:44`);
  - its paused-pairs count takes active algorithms only (`:67`).

  Both are unchanged.
- **Everything else that selects `status = 'active'` only:** alpha-decay, the WFO cron, M1 evidence, engine activity, live-mirror eligibility, broker reconciliation and the dashboard's paper-trading actions.
- **Nothing in the code sets an algorithm back to `active`** except the dashboard and `make unpause`. The table has one trigger, which sets `updated_at`.

None gets worse, so the statement was run.

**The statement and its rows.**
- The statement: `update algorithms a set status = 'paused' where a.id in ('824b6e40-042a-49fa-8d80-61e1e92f6d79','52e911a6-b4ed-4507-b0a3-5414e40ec16c','6cea13b6-86fb-41f6-9f2c-6bef47541a6a') and a.status = 'active' and not exists (select 1 from paper_positions p where p.algorithm_id = a.id and p.status = 'open') returning a.id, a.status, a.live_trading_enabled, a.updated_at;`
- It names the three that were flat when the operator wrote. Over all five ids, the same guard would have returned 5 rows, against the 3 expected. The operator kept the ARB pair's pause for their own word.
- Expected 3; **returned 3**. Each row is `paused`, `live_trading_enabled` false, `updated_at` 2026-12-17 12:27:33.227697Z:
  - `6cea13b6-86fb-41f6-9f2c-6bef47541a6a` (OutsideBar+DailyBias);
  - `52e911a6-b4ed-4507-b0a3-5414e40ec16c` (Engulfing25+DailyBias);
  - `824b6e40-042a-49fa-8d80-61e1e92f6d79` (Engulfing+DailyBias).
- The ledger row is in `docs/decisions/deploys.md`.

**At the full pause** (the ARB pair, on the operator's word):
- With no active algorithm, the scan and manage routes write `cron_idle`, so the dead-man stays green.
- The heartbeat's `stale_count` is 0 (status `idle`), so the healthchecks.io ping and `deploy.sh`'s check pass.
- Then the record is pinned and the forward test reported once more.

**Addition, 21 December: the ARB pair paused, so all five are paused; the record pinned** (§1, addition of 21 December). The operator authorised question 1 of 17 December as written: one decision-0012 statement, `status = 'paused'` on the two ARB algorithms, guarded against an open position. The operator's expectation: 2 rows if both are flat, 1 if one holds a position, no statement if both do; stop on any other count.

**State read at 15:16:01 UTC:**
- the ARB pair `active`, `live_trading_enabled` false, **no open position**;
- neither had opened a position since 4 December at 22:00 UTC, and both had closed at their stops on 16 December;
- since the read of 17 December at 13:45 UTC: 390 scans each after the 13:45 scan that read saw, every one `signal_no_action`; no open, close, halt, auto-pause, `scan_overdue` or error row; no watchlist row auto-paused;
- the other three `paused` since 17 December.

So I expected 2 rows.

**The statement and its rows.**
- `update algorithms a set status = 'paused' where a.id in ('1ebdce3d-4ab9-4e30-b5d3-075942b7cf69','f4b56c3a-ff61-4233-a6da-224b39e1668a') and a.status = 'active' and not exists (select 1 from paper_positions p where p.algorithm_id = a.id and p.status = 'open') returning a.id, a.status, a.live_trading_enabled, a.updated_at;`
- Expected 2; **returned 2**, each `paused`, `live_trading_enabled` false, `updated_at` 2026-12-21 15:16:21.344203Z:
  - `f4b56c3a-ff61-4233-a6da-224b39e1668a` (ARB25+DailyBias);
  - `1ebdce3d-4ab9-4e30-b5d3-075942b7cf69` (ARB+DailyBias).
- It ran between the 15:15 scan and the 15:20 manage tick. Saturday's window did not run, and no deploy was in progress (the operator).
- **The ledger row is `2026-12-21T15:16:21Z`** in `docs/decisions/deploys.md`.

**The next ticks, read from the database.**
- No algorithm in the table is `active`.
- The manage ticks at 15:20:02 and 15:25:03 UTC wrote `cron_idle` (`{"cron": "manage", "active_algos": 0}`), and no `manage_tick`.
- The scan at 15:30:02Z wrote `cron_idle` (`{"cron": "scan", "active_algos": 0}`), and the manage tick at 15:30:02Z another.
- No `scan_overdue` row. The heartbeat selects active algorithms only, so its stale count is 0. Its response (`idle`) is not stored in the database and was not read; nor were the dead-man's runs or `deploy.sh`.

**The record, pinned:** `review/inputs/paper-record-2026-12-21.json`, 173,285 bytes, sha256 `b6df460ce70a89d4ecb43ff9b104f2d490720038c9943141ed6f463f156f4ded`, with its manifest beside it.
- **How it was made:** one read-only query at 15:18:47 UTC, after the pause. The file is that query's single value, written by script with its keys sorted, not retyped.
- **What it holds:**
  - the five algorithms' rows;
  - all 27 positions, every column but `user_id`. All are closed: 23 at the stop and 4 at the target, for −$6,656.39 realized;
  - the 81 trade events in full;
  - the 15 error rows of 21 August (OANDA's 520 pages, about 193 KB each) as their first 95 characters, their length and a hash;
  - the 575 `scan_overdue` rows (30 June to 19 October) as daily counts;
  - the 178,000 routine scan rows as daily counts and totals;
  - a sha256 over all 178,680 activity rows of the five, computed in the database (`2edd98c4b1bf…`), with its recipe, so the full set can be checked against a backup.
- No position was closed at the pause, so none is left out of the statistics.
- **What it answers that was not read before:** which route closed the positions. The scans' own counts record 27 opens and 3 closes. All 27 exits were stops or targets, and none `manual`, so the manage tick almost certainly made the other 24 closes. The evidence and its limits:
  - By the totals, at least four scans have a start row and no completion row, on 52e911a6, 824b6e40 and 6cea13b6. They were not paired (the query timed out).
  - No close falls on a day whose started scans outnumber its completed ones.
  - From 27 August, when the Mac stack was disabled (`docs/STACK.md`) and the scans ran every 15 minutes, 11 closes fall at minutes that scan never runs at (such as 01:10, 03:10 and 15:55), on days with all 96 scans. Those are the manage tick's, and so are the ARB pair's two of 16 December, on a day of 96 scans.
  - The six closes of 13 to 19 August, when the scans ran on no fixed grid, rest on the day counts alone. A lost start row and a lost completion row on the same day would hide an incomplete scan there.
  - *(Restated after the review of 21 December: an earlier wording settled all 24 on the close minutes.)*

**The forward test, once more** (`pnpm exec tsx review/scripts/r1-forward.ts review/inputs/paper-record-2026-12-21.json review/results/r1-forward-2026-12-21.json`, exit 0). The script now re-hashes the pin against its manifest, and its run of 14 December still reproduces.
- 27 trades, **19 bets**: one more than on 14 December, the ARB pair of 4 December, at −1.08 R with swap A.
- Mean R per bet: **−0.377** with swap A, −0.348 swap-free. Per trade: −0.613.
- The probability of a mean this low under the backtest is **0.095**. The line at a checkpoint is 0.0125, and the first checkpoint, 25 bets, is now never reached.
- The one-sided 98.75% lower bound of the paper mean is −1.27.
- Power to see the backtest's 0.256 is 0.18 at 25 bets; 80% needs about 279.
- **It decides nothing,** as §6 expected. The record ends here as parity evidence.

---

## 7. The fence after the verdict

`.claude/hooks/live-paths.txt` is the list. Decision 0015's CI job lets a PR into `dev` that touches it pass once this file is on `dev` and the PR's title carries the marker.

**Closed until the five are paused:** what is running executes.
- **What the scan, manage and heartbeat routes import, directly or not.** That is most of `src/lib/{scan,algorithm,patterns,conditions,signals,ai,market-data,brokers,api}/**`, the named constants, validators and `utils/date.ts`. Several unfenced files are executed too, so they are closed as well:
  - `middleware.ts` and `src/lib/supabase/middleware.ts`, which run on every `/api` call, cron ticks included;
  - `src/lib/supabase/{admin,server,row-mappers}.ts`;
  - `src/lib/supabase/database.types.ts`;
  - `src/lib/logger.ts`;
  - `src/types/**`.
- **The routes the installed crons call, everything they import** (`src/lib/cohort/**` through the alpha-decay and cohort-report crons), and the crons' wrappers and the scripts they run. Today's `ops/crontab` installs:
  - scan, manage, heartbeat;
  - OANDA positioning;
  - the sentiment prune;
  - the cohort report;
  - alpha decay;
  - broker health;
  - broker reconciliation;
  - the M1 band check.
- **The kill switch's route** `/api/admin/flatten-algo`.
- **`supabase/migrations/**`,** because the running engine reads and writes those tables.
- **Also outside `live-paths.txt`,** besides the executed files named above:
  - `ops/crontab` lines that start or stop those jobs;
  - the dashboard's server actions that can scan or close a position (`src/app/(dashboard)/algorithms/actions.ts`, `paper-trading-actions.ts`; D-29).
- **E1 and E12 wait for the pause** wherever they touch an executed file. E1's whole-tree formatting would change the files above. E12 renames `middleware.ts` to `proxy.ts` and moves auth from the edge to Node, on the path every cron tick takes (MODERNISATION E12).

**Fenced but not executed.** These are on `live-paths.txt`, but nothing running reaches them:
- the five `deploy-*` scripts, `validate-algo.ts`, `validate-preregistration.ts` and `capture-broker-spread.ts`;
- `scripts/canonical/lib/pinned-eval.ts`, which only tests, `make backtest` and scripts run;
- `src/lib/algo-search/walk-forward-opt.ts` (`live-paths.txt:20`), with the `wfo` and `quarterly-cycle` routes;
- `src/app/api/cron/cleanup-caches`;
- the admin routes that no cron or switch calls;
- the wrappers that are not installed.

A PR that removes a glob from `live-paths.txt` also changes `tests/hooks/cases.ts:16,17,30,33`, whose cases name those paths (MODERNISATION E10 names `:17`).

They may change after the verdict, with the fence's marker in the PR title. Changing them does not end the record. Each such PR shows, from the import graph and `ops/crontab`, that nothing running reaches the file.

**Open at the verdict** (each still a PR with the usual review):
- **new paths** for the new engine and the bench, wherever dev-setup puts them. They join the fence when they first open a paper position;
- **deleting unfenced files nothing running imports:**
  - the journal and trades pages and their hooks;
  - the performance, backtest and validate pages (the last after checking its actions call nothing in the running engine);
  - the 42 unfenced research scripts of P7 that are not tools of the old engine;
- **E1's formatting on unfenced paths that nothing running executes,** and E13;
- **documentation.**

**Recommended change to the tooling** (dev-setup designs it): the CI fence also requires a recorded pause of the five before a path in the closed list above can merge, including the executed unfenced files it names. As written, decision 0015 opens the fence as soon as this file reaches `dev`, which is earlier than this section allows. The pause is recorded the way dev-setup chooses, for example a ledger row in `docs/decisions/deploys.md` that the job reads. **The operator adopted this on 15 December, and this file does not land on `dev` before the fence has learned it.** *(Superseded by the addition of 16 December below: not built; this file lands after the pause instead.)*

**The hook-level fence** (`QT_ALLOW_LIVE_EDITS`) stays as decisions 0004 and 0006 set it: lifted per session, by the operator only.

**Addition, 16 December** (§1, addition):
- **The CI change recommended above is not built.** Dev-setup's proposal 1 (a draft decision 0017, not adopted) is not built, and decision 0015 stands as it is.
- **Until the pause the rule is plain:** no PR touches a file the five execute, which is the closed list above. It is held by dev-setup and by review, not by CI.
- **This file's landing.** The condition of 15 December, that this file waits for the fence to learn the pause rule, cannot now be met. As 0015 stands, this file on `dev` lets a PR with the marker change a fenced file. That includes the executed fenced files, and only review would stop it.
  - **My reading:** this file lands on `dev` after the pause. Nothing dev-setup needs before then is fenced: new paths and unfenced deletions are open (above).
  - **If** it is wanted earlier, the plain rule carries the closed list alone.
  - The operator can override this reading.

**Addition, 17 December:**
- The operator confirmed the reading above: this file lands on `dev` after the pause.
- Three of the five were paused on 17 December. Until the ARB pair is paused, "a file the five execute" still means the whole closed list: the two active algorithms run the same engine (§6, addition of 17 December).

**Addition, 21 December:**
- **All five are paused** (§6, addition of 21 December; ledger row `2026-12-21T15:16:21Z`). By this section's own terms, the closed list above is no longer closed for the record's sake: nothing runs the five now.
- **A deploy no longer exercises the engine.** With no algorithm active, the scan route writes `cron_idle` and returns before the engine runs (`src/app/api/cron/scan-active-algorithms/route.ts:148-157`), and the manage tick finds no position and writes `cron_idle` (`src/app/api/cron/manage-positions/route.ts:45-65`; `src/lib/scan/manage.ts:192-199`).
  - `deploy.sh` needs only `http=200` and `"stale_count":0` from the ticks (`scripts/ops/deploy.sh:144-158`). So it checks the routes' idle branches and, beyond the manage tick's query for open positions, nothing under them.
  - A change that breaks the scan, the exit path or the flatten route still deploys clean, and would first show at `make unpause` or the kill switch. Its proof has to come from tests before the merge.
  - *(Rewritten on 21 December after the review: the first version said a change to those routes is still checked at its deploy.)*
- **Decision 0015's CI fence and the hook-level fence stand as they are.**
- **This file now goes to `dev` alone,** as a docs PR (07 §10, item 1).

---

## 8. Where I think the plan is wrong, or would change it

1. **Build the bench's offline half before the live engine.** Research can start once the following exist: data, registration, the ledger, the cost model, the statistics library and the self-tests. None of that needs the live adapter. The live adapter is needed only when a rule passes. One rebuild in a single sequence puts research behind the slowest part.
2. **Start measuring spreads and fills now.** 07 asks for a spread that varies by time of the week, taken from data, for every instrument. The repo has gold tick data for March to September 2026 only (06a D4, field 7), and nothing for FTMO's other markets. A read-only logger of quotes by time of week, per instrument (D10, the fill laboratory), costs nothing to run and needs months of data. It is measurement, not trading, so it does not conflict with the fence.
3. **Part 1 of the modernisation should apply to the "Tidy" areas only.** Characterising, renaming and splitting code that §3 rebuilds or deletes is wasted work:
   - E2's money-path tests;
   - E4's renames;
   - E5's duplication merges;
   - E8's complexity splits;
   - E10's research-folder moves.

   E0's existing tests stay, as the definition of what the old engine did.

   **These stand:** E1, E3, E11, E12 and E13, with E1 and E12 waiting for the pause wherever they touch a file the running jobs execute (§7). **These stand for kept code only:** E6 (type escapes), E7 (config) and E9 (datetimes).

   E2b (logging what the money path discards) is worth doing only if the five run long enough to need it, since the new engine raises instead (P3). E9 for the rebuilt areas is replaced by the bench's clocks (07 §3).
4. **Give the new engine its own live record from the start, with a rule that claims nothing.** A placebo rule (D1's random entries, at minimum size, on paper) would exercise the live adapter, the fills and the clocks from the first day. Then by the time a real rule passes on the bench, the engine's parity is already measured.
5. **"FTMO's other markets" need FTMO's own symbol specifications:**
   - contract size;
   - lot step;
   - swap long and short;
   - trading hours and breaks;
   - leverage on the Swing account.

   Some are published (07a §1). The rest may need a read of the platform's symbol list, which is the operator's to do or to authorise read-only.

I found no reason to disagree with the order itself (verdict, engine and bench, gold, other markets), with dropping round 2 for now, or with stopping the structural patches at A3.

**The operator's answers (15 December):**
1. **Accepted:** the bench's offline half first, which is what the operator meant by the backtest adapter before the live one.
2. **Accepted, as dev-setup's first proposal.** FTMO's public symbol data carries no quotes (`review/07b-ftmo-symbol-data.md`), so the logger needs a quote source (07 R4.6).
3. **Accepted:** Part 1 for the kept areas only.
4. **Accepted,** once the offline half is done and research has started. The placebo runs beside research, not before it.
5. **Done:** FTMO's symbol data is pinned (`review/inputs/ftmo-symbols-2026-12-15.json`; coverage in 07b). *17 December: the raw file is deleted, and its manifest and hash are kept. The source of record is the operator's January capture (07b).*

**The order of research is changed by 08** (operator, 15 December):
- The first round on the bench is D11 with a drift-hours cell, D4 with London up-break fades as the primary cell, and the settlement-momentum calibration. Each has its in-sample kill before its hold-out leg.
- The multi-market design is prepared beside them and registered straight after, whatever gold shows.
- The drafts are in `review/registrations/`.

---

## 9. Least sure of, and not checked

**Least sure of:**
- **Whether every file in the delete lists is unreachable from the running engine and from the tests.** The review of this file found readers, a writer and tests I had missed (§10). §3 now lists them. Each deletion PR should show three things:
  - by `git grep`, that nothing else reads or runs the file;
  - by `make check` and the golden file, that nothing the scan, manage or heartbeat jobs run has changed;
  - by `ops/crontab`, that no installed job runs it.
- **The 05 findings marked "not read again"** (F5, F6, F7). Their code has not changed since 30 October, but I did not re-read it for this file.
- **The pause point.** It depends on how dev-setup orders its work, which this file does not know.

**Not checked:**
- the import graph of `src/app/(dashboard)/**` beyond the files named;
- which of the 1,054 non-deployed `algorithms` rows anything still reads;
- the size and content of the archive tables beyond their counts;
- FTMO's symbol specifications (07a §1 reads the published rules);
- SQL functions, views and policies that use the tables in §3 (only code was searched).

---

## 10. The skeptical review of this file

**The first pass.** One `skeptical-reviewer` pass ran in a fresh context on 15 December, for errors of fact above all.
- **Its verdict:** fix before merging. It found two Highs, seven Mediums and twelve Lows.
- **What it confirmed:**
  - every number on page one;
  - all 23 severities in §2 and every code line re-read there;
  - every file and line count in §3;
  - the cron and wrapper lists;
  - P7's 62 / 2 / 7 / 1 / 52 split;
  - §7's reading of decision 0015.
- **What it could not check:** the database reads, which it had no access to.

What was done about each finding:

| # | Finding | Done |
|---|---|---|
| H1 | The table-drop list missed readers, and `algorithm_rule_changes` is written by kept code (`updateAlgorithm`) | §3's tables are now a table of their own, with every reader and writer from `git grep` on `dev`. `algorithm_rule_changes` is **Keep**. `strategies` waits for the kept algorithms list |
| H2 | "An independent replica": `replica.ts` reuses ten engine functions, so it confirms the runner, not the shared rules; and E0, the golden replay and the replica cannot run after the deletions | §5 says so. The new engine needs a truly independent replica (07 R7.4, corrected). What survives the deletion is stored output |
| M1 | D2's hold-out Sharpes are 0.15 to 0.31, not 0.21 to 0.31 | Fixed on page one |
| M2 | #363 merged on 15 December (`5bd8470`) | Fixed in the header, §2 and §9. `dev` at `5bd8470` changes nothing under `src/` or `scripts/` |
| M3 | Deletions that would break a running cron or a test: `m1-progress.ts` run nightly; `pinned-eval.ts` imported by the golden replay, E0, `regime-report` and a Later script; `broker-spread-sample.ts` used by a Later script; wrappers and `validate-algo.ts` read by tests; `enable-broker-mirror.ts` asserted by a test; two wrappers' reasons wrong | Each is now stated in §3: a cron goes in one PR with its wrapper and script; `pinned-eval.ts` goes last; `broker-spread-sample` is Later; the tests change in the same PRs; the wrappers are split by what they run |
| M4 | The cohort row deleted files that back Reports tabs marked Later | `engine-activity`, `drift-summary` and the cohort report became Later with their tabs. The second pass found this incomplete: see its M-4 below |
| M5 | Not every fenced path is executed by the running jobs, so tying the pause to "any fenced path" would end the record early; `walk-forward-opt.ts` was missing | §6 and §7 now tie the pause to what the running jobs and installed crons execute, and list the fenced files nothing running reaches |
| M6 | `make kill-switch` also disables the whole crontab (backup, ops-health) and the service until `make resume` | Said in §6. Waiting for the positions to close is now the recommendation |
| M7 | "The operator rules out sweeps" had no source the reviewer could see | The source is the operator's brief for 07 of 15 December ("What it must not grow into"); the citation now says so |
| L1 | The ROADMAP claimed the bias, regime and ADX alignment matched live, not live trading | Fixed |
| L2 | 279 is 06b's bet count at 80% power, not "proving" | Reworded |
| L3 | The bullish runs carry 150% of total R | Fixed |
| L4 | The 19% is MODERNISATION's $10K example | Fixed in P4 |
| L5 | The deflated Sharpe was computed at N 2,000 to 3,300; "near 0" only at σ 0.060 to 0.069 | Fixed in §3 |
| L6 | #342 carries D-27, D-28 and D-35 (with D-25's script half) | Fixed |
| L7 | 04 F12 found alpha-decay inert for the five | Added |
| L8 | `src/lib/signals/evaluate-live.ts` is on the deterministic entry path | Moved to the sentiment row, deleted with the engine |
| L9 | D-33 names three of the five `deploy-*` scripts | Fixed |
| L10 | E11 leaves artifacts to the operator; `costs.ts` reads `e2-results/spread-model-2026-09.json` | Fixed in P7 |
| L11 | E2b, E6 and E9 were in neither list | Placed in §8 |
| L12 | The 429 was read at `/api_usage`, not `/price` | Fixed in §2 |

**The second pass.** Under decision 0013, a docs file whose review found a High gets one more pass after the fix. It ran on 15 December, in a fresh context.
- **What it confirmed:** the fixes for H2, M1, M2, M6, M7 and L1 to L12, against their sources.
- **What it found:** H1's main fix was in, but one High was left: a contradiction H1's rewrite had made. It also found five Mediums and eight Lows, most of them in the completeness of the fixes for M3 to M5.
- **What happened next:** each was fixed as below. Decision 0013 allows a docs file no third review, so these fixes were checked by the author only, against the evidence the second pass gave. **No Critical or High was found by either pass that is not fixed in the text.**

| # | Finding | Done |
|---|---|---|
| H-1 | The LLM row marked `llm_decisions_archive` Delete; the archive row marks it Later. And a backup does not keep a dropped table: nightly backups are pruned after 30 days | The LLM row names only `llm_decisions` and sends the archive table to its own row (Later) |
| M-1 | §7's closed list left out executed unfenced files (`middleware.ts`, `src/lib/supabase/{middleware,admin,server,row-mappers}.ts`, `database.types.ts`, `logger.ts`, `src/types/**`). It said the scan, manage and heartbeat routes import `cohort`, which they do not. E1 and E12 were not timed | All named as closed. `cohort` is reached through the other crons. E1 and E12 wait for the pause where they touch executed files (§7, §8). The CI recommendation covers them |
| M-2 | §6 paused at the deploy; §1, §7 and the CI recommendation paused before the merge | One rule now: pause before the first such PR merges (§6), which is what CI can check |
| M-3 | P7 put the `deploy-*` scripts and `validate-algo` at the pause, though §7 calls them fenced but not executed; `deploy-engulfing-rr25-addition.ts:40` imports the search machinery | P7: six go after the verdict with the marker, and `m1-progress` goes at the pause with its cron. §3's search row goes after the `deploy-*` scripts |
| M-4 | `m1-baseline` is imported by `paper-trading-actions.ts` and `equity-hero.tsx` (the dashboard headline's "M1" period); `alpha-decay` by the drift tab and `quarterly-cycle.ts` | The cohort row names them: `m1-baseline` goes at the pause with a new start date for the headline; the drift tab loses its alpha-decay section in the same PR |
| M-5 | "After a backup" does not keep dropped data | A kept, hashed export comes before any drop of a table with rows (§3, §1) |
| L-1 | Readers the search missed: `live-state.ts:90-93`, the `Tables<"strategies">` type in `row-mappers.ts`, the kept detail page's LLM section, an embed | Added to the tables table; the method note says what the search cannot see |
| L-2 | `quarterly-cycle.ts` and `cohort-report-diff.ts` were not placed | Placed in the cohort row |
| L-3 | The sentiment drop needs the SQL function `prune_sentiment_cache` and its routes; `cleanup-caches` was not placed | Added to the sentiment row; `cleanup-caches` is Later with the market-data rebuild |
| L-4 | `validate-preregistration-cron.test.ts:35` changes with the rebuild | Added |
| L-5 | §7's fenced-but-not-executed list was incomplete | `validate-preregistration`, `capture-broker-spread`, `pinned-eval` and `cleanup-caches` added |
| L-6 | Removing a fenced glob changes `tests/hooks/cases.ts` | Said in §7 |
| L-7 | Page one and "For the planner" drifted from §7 | Both now say "once nothing running uses it" |
| L-8 | Round 1 cannot run on `dev` after the deletions | §5 names `b4aac5a` on this branch as the commit that reproduces it |

**Addition, 21 December: a review of the additions.** One skeptical review in a fresh context read the additions of 15 to 21 December against their evidence, and the file's fitness for `dev` (PR #369, at `1fe3e95`).
- **Found:** no Critical or High. Two Mediums:
  - lines that read as current state were stale now that the five are paused;
  - §7 said a deploy still checks a change to the cron routes, which it no longer does.
- **And seven Lows:** $8.25, not $8.26; 107 and 390 scans after the earlier reads, not 108 and 391; the alpha-decay check's mechanism; "decision 0017", which does not exist on `dev`; the caveat on the 24 closes; where the cited files are; and `CLAUDE.md` lines that go stale when this file lands (a follow-up for dev-setup, not this file).
- **Done:** the first six fixed in the text, marked where they change an earlier line; the seventh is a follow-up for dev-setup.
- **The fixes had one review of their diff** (decision 0013): no Critical, High or Medium. It found five Lows, fixed the same day: a contradiction about the CI change, an overstated line on deploys, state lines left unmarked, this line, and two records outside this file.
- **A review of that edit** found two more Lows: the attribution of the 24 closes was overstated for August, and new entries were decided on 16 December, not stopped. Both were fixed the same day and checked by the author only, as on 15 December (under decision 0013 a docs file needs no further pass).

---

## For the planner

- **Verdict.** The five deployed algorithms are not shown out of sample. Read together with the selection and the placebo test, the evidence says to treat them as having no usable edge. No challenge is bought on them.
- **Released.** `docs/MODERNISATION.md` Part 2. §4 gives each row a recommendation, and the operator confirmed all twenty on 15 December (§1).
- **Rebuilt.** One engine for the bench and the trading (P2 supported, §5). The live engine, the backtesters, the risk layer and the feed are replaced.
- **Deleted.** The LLM paths, the search machinery, the self-modifying paths, the news veto, the M1 gate, the dead pages and tables, and 52 of 62 research scripts (§3, P7).
- **The five on paper.** All five were paused by 21 December at 15:16:21 UTC, before any PR that changes a file they execute merged. The record is pinned (`review/inputs/paper-record-2026-12-21.json`), and the parity list becomes requirements (§6).
- **Due now that the five are paused** (§1, answer 5): the OANDA positioning collector and the two crons that serve only mirroring, decided in one crontab change with the rest of §3's cron row. Dev-setup proposes it; the operator approves it, in a window.
- **The fence.** The five are paused, so the closed list is no longer closed for the record's sake (§7, addition of 21 December). With this file on `dev`, decision 0015's CI fence lets a PR with the marker through; the hook-level fence is unchanged. The CI change to require a recorded pause was adopted on 15 December and then not built (§7, addition of 16 December). A deploy no longer exercises the engine, so a change to it needs its proof from tests (§7).
- **Where the plan could change.** The bench's offline half first. The quote and spread logger now. Part 1 for kept areas only. A placebo rule on the new engine's paper record from day one (§8).
- **Next files.** `review/07-bench-requirements.md`, `review/07a-challenge-numbers.md`, `review/08-research-queue.md`.
