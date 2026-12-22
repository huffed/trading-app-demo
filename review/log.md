# review/log.md — commands run and what they showed

Convention: UTC timestamps; `ran` = executed, `read` = inspected only. Branch: `review/skeptical-audit-2026-10` (off `dev`).

## Phase 0 — Discovery (read-only)

- 2026-10-28 — `git checkout -b review/skeptical-audit-2026-10` off `dev` (clean working tree). Created `review/`.
- 2026-10-28 — `git log --oneline --since=2026-10-19` → see 00-project-map.md §3 for the list.
- 2026-10-28 — Supabase read-only SQL (via the project's MCP connection; no credentials read by the reviewer): active algorithms + rules JSON; algorithms status counts (variant-count proxy); paper_positions totals; llm_decisions range; activity_log event-type census. Results summarised in 00-project-map.md §2/§6.
- 2026-10-28 — `grep -rn time_filter src` + read `src/lib/algorithm/time-of-day-filter.ts`, `src/lib/scan/per-hour-stats.ts`, `src/lib/scan/entry-deterministic-gates.ts` (step markers). Showed: `time_filter` is a LIVE-ONLY, data-driven per-hour win-rate filter learned from the algo's own closed `paper_positions` (min 5 samples/hour, blocks hours with WR < 45%); no backtest counterpart found by grep (only `entry-deterministic-gates.ts:211`). All 5 active algos have it enabled.
- 2026-10-28 — `head -12 docs/*.md` → the three `docs/` files are April-2026 proposals (status "planning"/"proposal"), pre-dating the current roadmap; treated as historical.
- 2026-10-28 — `ls scripts/canonical/data` → 18 pinned OHLC files (XAU/EUR/GBP/JPY × D/H4/H1/M30, dated 2026-07-09/17/29) + `ticks/` + `ticks-manifest.json` (2026-09-03). Each pinned JSON embeds a manifest (`source: oanda-practice`, `price: "M"` = mid, `from: 2015-01-01`, `sha256`, `fetched_at`).
- 2026-10-28 — WebSearch ×3 (FTMO rules; blog results conflicting) → WebFetch of ftmo.com/en/trading-objectives/ and the FAQ pages for news, weekend holding, consistency, instruments/strategies. Results in 00-project-map.md §4.
- 2026-10-28 — Delegated four read-only Explore agents (code map; strategy spec + LLM contract; change history + spring report + variant count; roadmap/gates/logging/firm docs). Each returned file:line-cited reports; load-bearing claims re-verified first-hand below.
- 2026-10-28 — SQL: `pg_get_constraintdef` for `paper_positions_exit_reason_check` + `activity_log_event_type_check` → exit CHECK allows {stop_loss,take_profit,exit_signal,manual,stagnant_no_excursion,broker_rejected}; code writes `stagnant_exit` (engine-position-mgmt.ts:92-94), `daily_loss_halt`, `portfolio_halt` (flatten.ts) → latent CHECK violations. VPS `journalctl -u quanttrader | grep -c "close update failed"` → 0 since 2026-08-27 (not yet triggered).
- 2026-10-28 — SQL: 14 M1 trades with open/close timestamps, R, fill-past-level; per-hour WR (time_filter exposure: no hour informative yet, hour 21 at 4 samples/0 wins); per-algo WR.
- 2026-10-28 — Read: pair-quality.ts:24-27 (minTrades 8, wrThreshold 0.3), engine.ts:218-246 (always-on post-close eval); e2.22-layer-b-pinned.ts:549,585 (`sharpe_r` = mean(R)/std(R)); pinned-eval.ts:258-290,355 (calendar-day path × 7/5); entry-llm-trader.ts:118-135 (LLM exit honoured); engine.ts/manage.ts/twelve-data.ts (live quotes = Twelve Data /price); markets.ts:410-425 (gross P&L); condition-evaluator.ts:125-145 + evaluate.ts:245-260 (higherTfCloseStamped dropped); pinned-eval.ts:15-24, prop-firm-backtest.ts:430-460, portfolio-backtest.ts:1015-1035 ($10k pool, 0.01-lot floor, 0 → skip); validate-algo.ts:805-818 (default set excludes Deploy:); llm-trader-providers.ts:54-71 (no temperature); .github/workflows (no CI on PR).
- 2026-10-28 — `git log --first-parent dev --since=2026-06-19` → 108 non-PR commits vs 5 PR merges. `git log -- scripts/canonical/preregistration.json` → edits 07-20 (53df836) and 07-21 (3b3423c) after registered_at 2026-07-20T00:00.
- 2026-10-28 — `grep -rin "iran|\bwar\b"` over ROADMAP/CLAUDE/docs/README/memory → no reference to a US/Iran war or 2026-02-28.
- 2026-10-28 — Derived: sd(R) = mean_r/sharpe_r per algo = 1.36–1.60R → SE at n=30 ≈ 0.25–0.29R vs band half-width 0.0765R → P(in band | true mean = baseline) ≈ 21–24%.
- 2026-10-28 — Wrote `review/00-project-map.md`. Committed on the review branch. CHECK-IN: waiting for operator reply before Phase 1.

## Phase 1 — Correctness audit (2026-10-28)

- Safety fix (operator instruction): branch `fix/exit-reason-check-constraint` → draft PR #291. Migration 00053 widens both CHECKs; runtime `EXIT_REASONS`/`ACTIVITY_EVENT_TYPES`; checked flatten write + `error` activity rows; `db-check-contract.test.ts`. `pnpm vitest run` 1,929 pass; `pnpm build` clean; `pnpm lint` 0 errors. Migration NOT applied. (`drift_warn` found afterwards by the Phase 4 reviewer — added in a follow-up commit.)
- `review/inputs/spring-report-reconstructed.md` created from the operator's figures (the file was not in the repo).
- ran `pnpm dlx tsx review/scripts/refresh-gold-pins.ts` (OANDA practice → `review/data/xau-usd-{h4,d,h1}-pinned-2026-10-28.json`, sha-stamped; canonical pins untouched). H4 645 bars to 2026-10-28T13Z, D 107 to 10-26T21Z, H1 2,468 to 10-28T16Z.
- ran `python3 review/scripts/spring_reconcile.py` → exact match on all operator figures; held-out max DD $4,002 (4.0%); re-run spread PF 3.33–6.25.
- ran `python3 review/scripts/data_quality.py` → all files sha OK, no dups/weekend/bad OHLC; overlap identical; 23 DST phase shifts.
- ran `pnpm dlx tsx review/scripts/baseline-two-ways.ts` → reproduces g8-baseline exactly at $10K (843 / 0.2551); $100K: 862 / 0.3430 / sd 1.774; $1M: 862 / 0.3512; 101 signals skipped at $10K (2025: 49/123, 2026: 31/39); account for <5% skipped: $16.6K all-years, $45.6K since 2025-07.
- ran `pnpm dlx tsx review/scripts/intrabar-h1.ts` (after fixing the date-only exit_date lookup) → 864 price exits, 0 same-bar SL+TP, 0 H1 disagreements.
- ran `pnpm dlx tsx review/scripts/costs.ts` → table in 01-audit §6.
- ran `pnpm dlx tsx review/scripts/param-sensitivity.ts` (background, ~5 min) → `review/results/param-sensitivity.{json,log}`.
- ran `pnpm dlx tsx review/scripts/bias-alignment.ts` → 3.76% bars / 5.26% signals differ; mini-sim live-only +0.209 (n=315).
- ran `pnpm dlx tsx review/scripts/paper-replay.ts` → 10 backtest trades in window; 7/14 matched; fill provenance 0/14 entries, 1/14 exits at a bar close; blocker table; live-filter simulation 872→46; live cache vs OANDA 1,961 common / 0 mismatches / 39 zero-volume Friday bars.
- DB: `signal_no_action` reasons by week since 2026-09-04 (ATR gate dominant from 09-21); activity 2026-08-16 20:00 → 08-17 06:00 (scheduler stall 01:30Z; `scan_overdue` daily 08-10 → 08-27); zero-volume bars in the live 4h row (all Friday 21:00 UTC, non-flat OHLC).
- git: `git log -S fetchBatchQuotes` → PR #16 `c172bff` 2026-04-27 (Twelve Data primary at the time), `487d58a` 2026-04-28 reused for the manage tick.
- web: Haiku 4.5 reliable cutoff Feb 2025 / training data Jul 2025 (platform.claude.com docs); FTMO XAUUSD swap not found on official pages.
- ran `pnpm dlx tsx review/scripts/window-stats.ts` → rolling 110-day trade-count/mean-R distributions for the locked-window pre-registration.
- Wrote `review/01-audit.md`.
- Wrote `review/locked-window.md` (pre-registration: 2026-07-10 → 2026-10-28; consistency = trade count in [7, 46] AND mean R > 0; window touched once by the Phase 1 parity replay, mechanics only).

## Phase 2 — Statistical validation (2026-10-28)

- ran `pnpm dlx tsx review/scripts/window-stats.ts` → 569 rolling 110-day windows: trade count p5/p50/p95 = 7/22/46; mean R positive in 66%.
- ran `pnpm dlx tsx review/scripts/phase2-stats.ts` → folds (10/12 years positive; 2018 −0.17, 2019 −0.03; 2025 = 39% of P&L), block-bootstrap CIs (mean R [0.180, 0.507], PF [1.29, 1.90], max DD [16%, 53%] on a fixed-$100K cumulative path), power (166 trades for 80% power; band power 25% at n=30; 2,334 trades for the band), deflated Sharpe grid (DSR 0.87–0.995 at σ_SR=0.044; 0.25–0.91 at 0.06; ≈0 at 0.10; observed cross-algo σ_SR 0.069), independence (ρ1=0.52, top-5% months 51% of P&L, max 25 consecutive losses), demo-vs-backtest noise test (P=19%).
- launched `pnpm dlx tsx review/scripts/phase2-propfirm.ts` in the background (3 capitals × 6 risks; results → `review/results/phase2-propfirm.{json,log}`).
- `review/scripts/phase2.sh` = one-command reproduction of every number in 02-validation.md.
- fix branch: `9f72caf` adds `drift_warn` (4th rejected event type, found by the Phase 4 reviewer); tests 800/800 (scan), build + lint clean; pushed to PR #291.
- prop-firm sweep completed (18 rows, ~15 min) → `review/results/phase2-propfirm.{json,log}`; §2.6 of 02-validation.md filled (MC P(ML>x) values ÷100 vs the first run's display; script fixed for future runs).
- Wrote `review/02-validation.md`. CHECK-IN: Phase 2 go/no-go point — waiting for operator reply.

## Housekeeping before Phase 3 (2026-11-17)

- Operator's go-ahead after the Phase 2 check-in received 2026-11-17 (scope: housekeeping, Phase 3, Phase 6 structural candidates, Phase 7, VERDICT; check-in after Phase 3).
- git: `git merge --no-edit origin/dev` into `review/skeptical-audit-2026-10` → `ee5a8a0` (46 commits from dev, no conflicts; dev had not touched `review/`). A concurrent session rebased the branch by mistake and restored it with `git update-ref` to `ee5a8a0` (same tree); verified with `git reflog`.
- read: `docs/DEBT.md` (D-01 to D-41), `docs/CODE_QUALITY.md` §1–§3.1, `docs/DEV_SETUP.md`, `docs/MODERNISATION.md`, `docs/decisions/0001` to `0011` and `docs/decisions/evidence/oanda-finnhub-trace-2026-11-06.md`. Decisions 0012 to 0014 do not exist on `dev` (0013 is "proposed" in CLAUDE.md; 0014 is on open PR #340).
- `review/scripts/phase2.sh`: `pnpm dlx tsx` → `pnpm exec tsx` (the lockfile's tsx; DEBT D-39).
- ran `bash review/scripts/phase2.sh` → baseline two ways and 2.1–2.5/2.7 reproduce every number in `02-validation.md` exactly (n=843/0.2551 at $10K; n=862/0.3430/sd 1.774 at $100K; folds, CIs, power, DSR grid, independence, noise test all identical). `phase2-propfirm.ts` failed to parse: the 2026-10-28 patch left a `//` comment inside a one-line object literal (line 43), so the committed script never ran as committed; the committed JSON carries the pre-patch ×100 MC values (e.g. `mc_p_ml_gt10: 992` = 9.92%). Fixed (block comment) and re-run with `window-stats.ts` (log below).
- Debt the operator assigned to the audit: D-31 and D-32 → Phase 6 parity list; D-01, D-04, D-25, D-26, D-27, D-33, D-36 → VERDICT "before any real account".
- Noted for the audit's PR: CI's "target rules on files added in this PR" job lints every added `*.ts` outside `scripts/archive` and `scripts/ad-hoc` with `eslint.config.strict.mjs`, and lint-staged holds files new in a commit to the same config; the 20 `review/scripts/*.ts` committed on 2026-10-28 predate the hooks and would fail that job at PR time (console output, long functions). The three Phase 3 scripts are strict-clean. To settle with the `make parity`/`make validate` PR after Phase 6.
- prop-firm sweep re-run after the fix (18 rows, ≈15 min) → every row of 02-validation §2.6 reproduces (e.g. $50K/0.42%: 83.2%/8.7 mo, 88.5%/3.8, funded 73.6%, worst 60-day ML 9.03%, MC P(ML>10%) 9.9%; $50K/0.30%: 91.0/14.8, 92.3/5.7, 84.0%, 6.38%, 3.5%); `phase2-propfirm.json` now carries the MC percentages un-scaled. `window-stats.ts` → 569 windows, count p5/p50/p95 = 7/22/46, mean R positive in 66%: unchanged.
- DB (read-only): deployed paper positions since 2026-07-20 → 18 closed, 3 wins, sum −9.87R, −$4,145, 0 open; the four November entries (OB 11-05, Engulfing25 + Engulfing 11-06, OB 11-09) all stopped; the three 11-10 exits filled at 4,018.52 on the same 18:00 manage tick. `signal_no_action` reasons by week from 2026-10-26: ATR gate 1,531/992/1,040, conditions-not-met 918/1,405/1,370, capped 0/29/92, cooldown 0/16/48 (trading resumed in the week of 11-02).

## Phase 3 — Regime analysis (2026-11-17)

- wrote `review/scripts/lib/phase3-lib.ts`, `review/scripts/phase3-regime.ts`, `review/scripts/phase3-stress.ts` (held to `eslint.config.strict.mjs` as new files; prettier applied by the commit hook).
- ran `pnpm exec tsx review/scripts/phase3-regime.ts` (≈5 min; three runs, the last after the strict-lint rewrite, all identical) → `review/results/phase3-regime.json`, `phase3-trades.csv` (5,392 annotated trades). L_on = Phase 2 baseline exactly (862 / 0.343). L_off 1,365 / 0.329 / $224K / DD 20.3%; S_on 653 / −0.103 / −$28K / DD 63%; S_off 1,261 / −0.090; LS_on 1,251 / 0.223 / $130K. Bias runs: 68 of 372 ≥15 sessions (29 bearish = 692 sessions, 39 bullish = 1,081); L_on 1 trade inside bearish runs, 589 / +0.756 inside bullish runs, 272 / −0.546 outside any run; L_off 343 / −0.216 inside bearish runs; S_on 329 / +0.400 inside, 324 / −0.613 outside. Run-age tables: non-monotonic for L_on, negative at every age for S_on, positive at every age for the trades the filter removes. Regime variables: coincident gold return ρ_s 0.58 / ρ 0.65 (sum R 0.85), LOO best 7/12; predictive best |ρ| 0.26 (ATR/price, 42 quarters). 2026 bias runs on the refresh (description only): 03-12→04-07 18 sessions −9.1%, 05-14→07-02 36 −12.1%, 09-06→10-27 38 −9.2%.
- ran `pnpm exec tsx review/scripts/phase3-stress.ts` (≈8 min) → `review/results/phase3-stress.json`: L_on $50K/0.30% funded 84.0% / worst 60-day ML 6.38% / MC P(ML>10%) 3.5%; L_off 97.2% / 8.11% / 6.1%; at $100K/0.42% L_off worst 60-day 11.59% with 3 breaching windows vs L_on 9.23% / 0; S_on funded 12–19%; LS_on breaches in 2018, 2019, 2022.
- Wrote `review/03-regime.md`. CHECK-IN after Phase 3.

## Status for the planner (2026-11-17)

- Wrote `review/status-2026-11-17.md` (commit `9415d6a`). Read-only: git, the database, and PR #291 rebased and checked in a throwaway worktree that was then deleted.

## Operator's answers and the snapshot (2026-11-21)

- **Answers of 2026-11-21 to the six status questions:**
  1. `daily_bias` stays on in the Phase 6 candidate. "Filter off" is pre-registered as the one forward hypothesis, with its acceptance test written now.
  2. The hour filter is switched off by the session under decision 0012, in a later message the operator sends after the window's re-test. It will name the ids, carry a returning clause, expect 5 rows, show the before-values first and write the ledger line. Not in this turn. If a row auto-pauses before the Phase 6 change, the session tells the operator, who authorises clearing `auto_paused` the same way, and the session records it as a parity event.
  3. #291 waits for the verdict, and the fence stays. It is the first engine PR afterwards.
  4. Done by #345 and #350.
  5. Authorised, quoted: "Phase 6 patches are written and tested in a throwaway worktree outside the project and outside /tmp, under /Users/jack.jones/Documents/trading-app/wt/. Run pnpm install --frozen-lockfile in it when you create it, and treat a tool that cannot start as a failure to report, not as a check that was skipped. Only .patch files are committed, under review/patches/, each naming the dev commit it applies to. No branch carrying them is pushed, and the worktree is deleted when the phase ends."
  6. Merge `dev` now (done below).
- **Constraints of 2026-11-21, until the operator says the host window is over:** no database writes; expect a restart, paused algorithms and test rows in reads. The session's guard hook still has the old 10 s timeout, so commands stay short until the operator restarts the session. Files that must outlive three days live outside `/tmp`.
- **FTMO's XAU/USD costs as the operator read them** (symbols page, Metals CFD tab, 2026-11-18 about 15:45 UTC; data to check, not settled):
  - swap long −58.41 and swap short −4.2, in points, contract size 100;
  - spread 0.39 at that moment;
  - commission 0.0014% of volume, per side or round turn not stated;
  - leverage 1:50, and 1:15 on Swing;
  - hours Monday to Friday, 01:05 to 23:50 platform time, shown as GMT+2;
  - the triple-swap day is not on the page; FTMO's swap article says Wednesday for most instruments (unverified).
- **Merged `origin/dev` (`ea75c40`) into the branch:** merge commit `6b834d2`, pushed. It brought #338, #344, #345, #346, #347, #348, #349, #350 and #351. Nothing under `review/` changed.
- **Snapshot.** The database read at 18:48 UTC showed the five deployed rows `active` (`updated_at` 18:45 UTC, which is the scan's own `last_scanned_at` write; this line first called it the re-test's un-pause, corrected 2026-11-25: the window of 21 and 22 November did not run), no other active algorithm, no algorithm or paper position created since 20 November, and no open position. Then:
  - `pnpm exec tsx review/scripts/snapshot-rules.ts` → `review/inputs/deployed-rules-2026-11-21.json`, taken 18:50:53 UTC. It holds the nine rows the review scripts read: the five deployed rows (active) and the four harness-source rows (draft), each with a sha-256 of its rules. The script refuses unless exactly the five deployed rows are active.
  - `review/scripts/lib/harness.ts` reads rules from the snapshot by default (`lib/rules-snapshot.ts`, which re-checks each hash on load); `QT_REVIEW_RULES=live` reads the database instead.
- **typecheck and lint at the merge:** `make typecheck` had the 4 errors the other session measured, all in `review/`. `make lint` had 9 errors, all in `review/`, and 166 warnings (budget 166). Fixed without restructuring:
  - casts through `unknown` (`_debug-cache.ts:9`, `_debug-sunday.ts:7`, `paper-replay.ts:162`);
  - a `Map<string, string>` type (`paper-replay.ts:50`);
  - unused imports removed (`costs.ts`, `intrabar-h1.ts`, `paper-replay.ts`);
  - `const` for two never-reassigned bindings (`costs.ts:45`, `intrabar-h1.ts:48`);
  - typed declarations instead of object-literal assertions (`baseline-two-ways.ts:66-67`, `bias-alignment.ts:59`, `lib/harness.ts` `withDailyBias`).
  
  After the fixes, `make typecheck` exits 0 and `make lint` exits 0 (0 errors, 166 warnings). No line moved in any file a report cites by line, except `lib/harness.ts`, which no report cites by line.
- **Read for the FTMO items** (web search, 2026-11-21; FTMO's trading-update notices, not yet checked against the platform):
  - FTMO's MetaTrader server time follows the US daylight-saving calendar. It was GMT+3 until 3 November 2025 and GMT+2 after it, and moved to GMT+3 on Sunday 8 March 2026; the 2023 and 2024 changes match the US dates too. FTMO's notices: https://ftmo.com/en/blog/trading-updates/trading-update-02-nov-2023/, https://ftmo.com/en/blog/trading-updates/trading-update-6-mar-2025/, https://ftmo.com/en/blog/trading-updates/trading-update-26-oct-2023/.
  - If that holds, 01:05 to 23:50 platform time is 18:05 to 16:50 New York time all year. The nightly break is then 20:50 to 22:05 UTC in US summer time and 21:50 to 23:05 UTC in winter **(inferred)**.
  - Max Daily Loss resets at midnight Prague time, not server time (same notices).
  - FTMO's swap article puts the triple charge on the Wednesday-to-Thursday night: https://ftmo.com/en/blog/what-is-a-swap-and-for-whom-is-it-important/.
- **Leads for the nightly-break list** (read from `review/results/phase3-trades.csv`, not yet analysed):
  - The backtest's 862 deployed-set entries are stamped on the New York-aligned 4h grid: 01, 05, 09, 13, 17 and 21 UTC in US summer time, and 02, 06, 10, 14, 18 and 22 UTC in winter. One slot a day therefore sits at 17:00 New York, which is inside FTMO's break if the platform follows US daylight saving. Which slot it is depends on whether `entry_date` is the signal bar's or the fill bar's timestamp; to be checked in the backtester.
  - Backtest exits carry a date only, so placing an exit inside the break needs intrabar data.
  - Four of the 18 live entries opened at 21:00 UTC. That was 17:00 New York in September **(inferred; the dates are to be checked)**.
- **Re-run from the snapshot** (18:57 to 19:29 UTC, with the Supabase URL pointed at a closed local port, so any database read would have failed):
  - `bash review/scripts/phase2.sh`: exit 0.
  - `pnpm exec tsx review/scripts/phase3-regime.ts`: exit 0.
  - `pnpm exec tsx review/scripts/phase3-stress.ts`: exit 0.
  - Each regenerated file was compared with the committed one, parsed, ignoring `generated_at` and the runtime fields `ms` and `seconds`. All seven are identical: `baseline-two-ways.json`, `phase2-stats.json`, `phase2-propfirm.json`, `window-stats.json`, `phase3-regime.json`, `phase3-stress.json`, and `phase3-trades.csv` as text.
  - The rewritten files were restored to their committed text, because they differed only in formatting and timestamps.
  - No number moved. The runs were not slowed noticeably: load average about 5, and prop-firm rows took 40 to 63 s against 39 to 60 s on 28 October.
- **For the planner.** The three "First" steps are done, and the rules every review number rests on are now a committed file. Not done in this turn: the window re-reads (they wait for the operator's word), the FTMO items, Phase 6A and the `time_filter` statement (it waits for the operator's authorisation). One lead for the FTMO items: if FTMO's platform clock follows US daylight saving, as its notices say, one 4h bar close a day falls at 17:00 New York, inside FTMO's break, so some backtest and live entries could not have been filled there. It is counted properly in the next step.

## 2026-11-25 — status, the hour-filter switch, and the FTMO items started

- Wrote `review/status-2026-11-25.md` (commit `e8bbbc4`): the session's restart, the live paper record, the auto-pause distances, `notify.log`, what is left. No row auto-paused; no trade opened or closed since 10 November.
- **Hour filter switched off (decision 0012), 17:30:00 UTC.** The operator's message of 2026-11-25 authorised it. Before-values read 17:29:53: the five deployed rows `active`, mirroring off, `time_filter` `{"enabled": true, "min_wr_pct": 45, "min_samples": 5}`. One `update … jsonb_set(rules, '{time_filter,enabled}', 'false') … returning`, ids named; expected 5 rows, returned 5; the md5 of every row's rules without `time_filter` is the same before and after. The 17:30 scan ran on all five afterwards and logged no other event type. Ledger row: `docs/decisions/deploys.md`, on this branch only until the audit's next PR.
- **Parity note.** The live rows now differ from the snapshot of 2026-11-21 in this one field (snapshot: `enabled: true`). The review harness keeps reading the snapshot. A trade the filter would have blocked before 17:30 UTC on 25 November could not exist (it blocked no hour), so no result changes.
- **Merged `origin/dev`** (`7fe3a8e` #352, `e0480d1` #354) into the branch as `ad6a5c3`. Neither touches `review/`, `src/` or `scripts/`.
- **FTMO items, done and written up in `review/02a-ftmo-costs.md`:**
  - The headline with FTMO's swap (first order): mean R 0.255, interval [0.093, 0.418], against 0.343 [0.180, 0.507] without it. Deflated Sharpe at N 2,000–3,300: 0.03–0.02 at σ 0.060 (was 0.34–0.25) and 0.003–0.001 at σ 0.069 (was 0.08–0.05). Variants in the file.
  - The nightly-break list: 85 of 862 backtest entries (9.9%, 55 distinct bars) are filled at 17:00 New York; 69 are nightly and 16 weekend; 60 summer and 25 winter. 4 of 18 paper entries and 1 of 18 paper exits. 44 of 859 placed exits fall in a straddling M30 bar. Nothing is re-priced or modelled.
  - The platform clock confirmed against fills on this machine (gold and FX trades in the operator's friend's journal, and archived demo fills), independently of FTMO's notices; the autumn change rests on the notice alone.
  - Commission: 0.0014% of entry notional in 22 of 22 journal gold trades.
  - The σ label in 02-validation is wrong by one grid point; an erratum is appended to it.
- **Checks:** `make typecheck` 0, `make lint` 0 errors and 166 warnings. The two scripts were run from the committed folder and reproduced the results.
- **Notes for the planner.** (1) `entry_date` is the signal bar's open; the fill is 4h later. (2) The Bash guard timed out twice on long heredocs today and refused them (60 s, fail-closed), so long text goes through the Write tool. (3) The harness's UTC-day daily-loss check is not FTMO's Prague-midnight day: 47 of 859 exits fall on different days. (4) The trace of the guard's timing out is the behaviour the new setting intends.
- **Phase 6A written:** `review/06a-directions.md`, 11 directions (D1 to D11), each with the ten fields, the ranking, the three to test first (D1 placebo entries, D6 swap-aware exits, D2 the daily trend benchmark), what I would stop, and what I would have asked for. No backtests were run. New facts it uses: with the swap, 80% power for mean R above zero needs 289 trades (166 is swap-free), about 72 months at 4.0 independent trades a month. Not merged: `dev` is already the branch's base (`e0480d1`).
- **Not started, waiting for picks:** the Phase 6 pre-registration, the structural candidates, the swap in the harness, Phase 7.

## 2026-12-14 — status, then the round of 14 December

- Wrote `review/status-2026-12-14.md` (commits `65d8469`, `a8a765b`, `84658bc`): read-only, git, GitHub, transcript, notes and nine read-only database queries.
- **The operator's answers (2026-12-14):** picks D1, D2 and D6's one-hour check, with T0 (the deployed set frozen on the pre-2015 hold-out) ahead of them; the pre-2015 pull and a second locked window (29 Oct to 11 Dec 2026) yes; M1 bars not yet; the friend's trade redacted, no history rewrite; server reads are the other session's.
- **Merged `origin/dev`** (`32533f3`, #353) as `71cfbb1`. CI, docs and tests only; nothing under `review/`, `src/` or `scripts/canonical/`.
- **Redaction.** `02a-ftmo-costs.md` §1 and `review/scripts/ftmo-costs.ts` no longer carry the individual journal trade (size, price, date, charge) or the date and time of a second one; only the derived rate (0.0196% a night) and the month (February 2026) remain. `FRACTION_B` is now the derived constant itself, equal to the old expression to the last bit. Re-run with the Supabase URL pointed at a closed port: `pnpm exec tsx review/scripts/ftmo-costs.ts`, exit 0; `review/results/ftmo-costs.json` identical to the committed one, parsed, apart from `generated_at` and the B label. The figures stay in the branch's history; no rewrite, per the operator.
- **The tidy-up's checks.** At 16:46 UTC on the code of `444172a` (the tidy-up changes text only):
  - `make typecheck` exit 0; `make lint` exit 0 (0 errors, 166 warnings).
  - With `NEXT_PUBLIC_SUPABASE_URL` pointed at a closed port, these all exit 0:
    - `bash review/scripts/phase2.sh`
    - `pnpm exec tsx review/scripts/phase3-regime.ts`
    - `pnpm exec tsx review/scripts/phase3-stress.ts`
    - `pnpm exec tsx review/scripts/ftmo-break.ts`
    - `pnpm exec tsx review/scripts/ftmo-costs.ts`
  - Eleven regenerated result files compared with the committed ones, parsed, ignoring `generated_at`, `ms` and `seconds`: all identical. The rewritten files were restored to their committed text.
  - The 06a and 02a text fixes are listed in 06a "Corrections of 14 December" and in 02a's "For the planner". Each line of the status file's §8 is closed or explained in its new §10.
- **Rules fixed before the pull runs (written 2026-12-14, before any pre-2015 bar was fetched).** They turn the manifest into the hold-out's dates and T0's costs; the manifest holds counts, gaps, alignment, oddities and spreads only, no returns.
  - *Start date S.* S is 1 January of the earliest year Y such that every calendar year from Y to 2014 has an H4 bar count of at least 95% of the median yearly H4 count of 2010–2014, and no intraweek H4 gap after S is longer than 6 bars (one day) apart from the year-end and Easter holidays, and the D pin holds at least 150 sessions before S (the warm-up the regime filter needs: 110 sessions, plus the 20-session bias). The hold-out ends with the last bar before the canonical pins' first bar. To let trades open at the end close, the run continues on the canonical bars to 2015-03-31, and only trades entered from S to 2014-12-31 count.
  - *Too short.* If (months from S to December 2014) × (the in-sample rate of independent trades per month in the in-sample calendar year with the fewest) is below 150, stop and tell the operator before anything runs. If T0's actual independent count turns out below 150 anyway, T0 is reported but the decision table is not applied until the operator says so.
  - *Spread for T0.* The headline keeps the harness's slippage (0.5 bp a side, in prices) and sets the spread to the larger of the harness's 0.4 bp a side and half of the hold-out's median H4 close spread from the manifest (bid and ask at bar close, all hold-out years pooled). The harsher case uses half of the pooled 90th percentile, plus FTMO's commission at 0.0014% a side.
- **The fills booked at a bar's close (the operator's 30 minutes, read-only).**
  - **Code read.** The manage job asks Twelve Data for one quote per algorithm with an open position every 5 minutes (`src/lib/scan/manage.ts:118-124`). `fetchBatchQuotes` (`src/lib/market-data/twelve-data.ts`) returns an empty map when the reply has no `price`, which is what a quota-exhausted HTTP 200 error body gives, and nothing is logged. The exit check then uses the last completed 4h bar's close (`src/lib/scan/engine-position-mgmt.ts:77`, `livePrice ?? closes[last]`).
  - **Logs read.** `manage_tick` details carry counts only (`positions_inspected`, `positions_updated`, `errors_count`), not the price used; errors were 0 on every tick since 25 November.
  - **Arithmetic (inferred).** It uses the free tier's 800 credits a day (`src/lib/market-data/prices.ts:10`), 1 credit per quote, a reset at 00:00 UTC, scans at 480 credits a day and manage at 288 a day per algorithm holding a position (04 F1). On that basis the quota runs out at about 18:10 UTC on 7 December (two rows holding) and about 14:15 UTC on 10 December (three rows, five from 14:00).
  - **The fit.** All 7 fills equal to a bar close (7, 9 and 10 December, at 22:00–22:15 UTC) come after those times. All quote fills (4 December 22:00 with no row holding before it, 9 December 02:35, 10 December 14:00, 14 December 14:00 and 15:55) come before them.
  - **Not checked.** Twelve Data's usage dashboard, which is the operator's.
  - **On the parity list** with A11 and F1. The fix is not a review matter (fenced).
- **Gates for round 1 (`review/scripts/r1-gates.ts`, in-sample mechanics only, before the pre-registration).**
  - G1: the replica reproduced 862 of 862 exits exactly.
  - G2a: 0 of 862 entries were ineligible.
  - G2b first failed, because `daily_loss_halt_pct: 0` halts on any loss (`prop-firm-backtest.ts:291-299`). With `daily_loss_limit: 0` it passed at 100% both ways for all five members. The debug script used to find this, `_debug-g2.ts`, was deleted after use.
  - G3: harness swap A gives 0.2570 against 02a's 0.2549 (actual against nominal notional).
- **The pull (`pnpm exec tsx review/scripts/fetch-holdout-pins.ts`, exit 0, 17:29 UTC).**
  - OANDA has XAU/USD from 2006-03-19.
  - January 2015 is identical to the canonical pins bar for bar: D 21 of 21, H4 125 of 125, H1 494 of 494, M30 973 of 973.
  - Pinned, with hashes: the hold-out D, H4, H1 and M30 (2,627, 14,410, 55,387 and 108,453 bars); the second locked window (32, 192, 732 and 1,463 bars); FRED FEDFUNDS monthly (869 rows).
  - Manifest: `review/data/holdout-manifest-2026-12-14.json`.
  - **S = 2007-01-01** by the rule. "Too short" does not apply: about 208 bets expected.
  - **Weekend bars** (720 H4 and 318 D from 2007, most of them flat) are dropped on load by a rule added before any run (06-improvements §1). The pooled spread quantiles could not be computed, because bid and ask were not kept per bar; the median of the yearly figures stands in (headline 1.478 bp a side, harsher 4.506). Both are recorded as departures from the rules as written.
- **The pull asks for price=MBA.** Only mid prices are pinned, the canonical price type. Bid and ask at each bar's close feed only the manifest's spread table, which the spread rule above needs. That reads "state the spread assumption for the early years" as wanting it measured, not assumed.
- **Pre-registration committed before any run** (`84e7892`): `review/06-improvements.md`, the scripts `r1-*.ts`, the hold-out and locked2 pins, the manifest, the paper record input (25 trades, −$5,779.88, read-only from the database) and the gate results.
- **The skeptical-reviewer pass (fresh context, read-only, about 14 minutes).**
  - Verdict "do not run": 2 Critical, 1 High, 6 Medium and 8 Low, verbatim in 06-improvements Appendix A.
  - Fixed: C2 (D1 draws per bet), M2 (hold-out mechanics checks before any statistic), M3, M5, and L2 to L8.
  - Waiting for the operator: C1 (the per-member drawdown stop on the hold-out), H1 and L1 (the weekend drop decides S: 2007 with it, 2010 and "too short" without), M1 (the spread), M4 and M6 (cases the table does not cover).
  - Every hold-out script now refuses to run while `HOLDOUT_DECISIONS` is pending: `pnpm exec tsx review/scripts/r1-t0.ts` exit 1 before loading any hold-out price. No test has run.
  - H0c: one read of the H4 pin's timestamps after the weekend drop. The only gaps over 6 bars after 2007 are holidays, so the rule as written gives 2007 on the cleaned bars.
  - `make typecheck` exit 0; `make lint` exit 0, 0 errors, 166 warnings (17:54 UTC).
- **Parity events (auto-pause), read-only at about 17:40 UTC: none.** No watchlist row is auto-paused and no position opened or closed since 16:20 UTC. The two ARB positions of 4 December are still open; the last scan was 17:30:20 UTC.
- **Patch worktree** created for the structural candidates: `~/Documents/trading-app/wt/phase6-patches`, detached at `origin/dev` `c1d359b` (`dev` moved during the session: #355 merged). `pnpm install --frozen-lockfile` exit 0. No patch written yet.
- **The operator's four decisions and five amendments (14 December, second message).** In full in 06-improvements §0:
  - weekend bars dropped (S = 2007);
  - the member drawdown stop off on the hold-out, with each member's crossing reported;
  - the headline at the in-sample cost model, with "as it was" and "harsher" beside it. The operator chose this after the yearly spread figures were known, recorded as asked;
  - §8 and §9 approved.

  The amendments: T0's three outcomes; force-closes kept and re-scored a second way; re-runs after a bug; the N2-degenerate rule; T0 without the spike bars.
- **Amendments written** (`review/scripts/lib/holdout.ts`, `lib/r1-checks.ts`, `lib/r1-stats.ts`, `r1-t0.ts`, `r1-d1.ts`, `r1-d2.ts`, 06-improvements).
  - `make typecheck` exit 0; `make lint` exit 0, 0 errors, 166 warnings (22:19 UTC).
  - A scratch check of the new helpers on the in-sample pins only (no hold-out file, no R statistic), with the Supabase URL pointed at a closed port, exit 0:
    - the engine's exit bar was located for 862 of 862 trades and equals the replica's in all;
    - 200 of 200 synthetic force-closes were located at their bar;
    - the cost cases, yearly spreads and outcomes came out as specified.
  - To read the spike list's field names for the exclusion, one `node -e` printed the keys and types of the first entry and the list's length, and no value.
- **The parity list** now has a file, `review/parity-list.md`. It records the quota answer: the quota runs out only on busy days (two or more algorithms holding), which every day since 5 December has been (inferred).
- **The second skeptical-reviewer pass** (fresh context, read-only, about 16 minutes, on `git diff 84e7892 f460d16 -- review/`).
  - Verdict "run": no Critical or High, one Medium, twelve Low. Verbatim in 06-improvements Appendix B.
  - Fixed: M1 (a force-close must sit strictly before the replica's own exit), L3, L5, L6, L7, L9, L10, L11 and L12. Disclosed: L1, L2, L4 and L8.
  - **An accidental read during the pass.** One of the reviewer's `git grep` calls did not exclude `review/data/`.
    - About 2 KB reached its context: the D hold-out pin's header and its first eight or so daily bars, 2006-03-19 to 2006-03-27, all before S.
    - The full output went to the session's tool-output store. Its size (19.7 MB) and time (22:35 UTC) were checked, not its content, and it was deleted unopened at about 22:42 UTC.
    - Entered in the hold-out ledger as H0d.
  - `pnpm exec tsx review/scripts/r1-helper-check.ts` (in-sample pins only), exit 0. Synthetic force-closes:
    - placed at the replica's exit bar, 862 of 862 were flagged;
    - placed before it, 798 of 798 were located and accepted;
    - at an unmatched price, 862 of 862 were not located.
- **Parity events (auto-pause), read-only at 22:25 UTC: none.** No pause event and no position opened or closed since 16:00 UTC. Two positions are open; the last scan was 22:15 UTC.
- **Fixes after the second pass** committed at `b4aac5a` (M1, L3, L5, L6, L7, L9, L10, L11 and L12; L1, L2, L4 and L8 disclosed). `make typecheck` exit 0; `make lint` exit 0, 0 errors, 166 warnings (22:48 UTC).
- **Round 1 ran once each**, in order, at `b4aac5a`, 22:48 to 23:05 UTC. It ran through a scratch wrapper with the Supabase URL at a closed port; every script exited 0. Results in `review/06b-round1-results.md`:
  - **T0: not shown out of sample** (inconclusive). Mean R +0.004 with swap A, lower bound −0.19, 638 trades, 420 bets, power 0.92. "As it was" is inconclusive, "harsher" fails. No force-close, no mismatch, and no member would have crossed the 10% stop.
  - **D1:** passes in-sample (N2 p = 0.003); fails on the hold-out (N2 p = 0.52). No fallback in either period.
  - **D2:** in-sample, the stack beats BIAS only; on the hold-out it beats none.
  - **D6:** the cap loses 25.6R and is dropped.
  - **Forward:** 18 bets, p = 0.116, below the first checkpoint.
  - By the table: no challenge on these five; the next round goes to D4 and D11.
- **Parity events, read-only at 23:06 UTC: none.**
- **Structural candidate A3** (the auto-pause becomes an alert) is written as `review/patches/A3-pair-quality-alert.patch` against `dev` `c1d359b`, in `wt/phase6-patches`:
  - `tsc` exit 0;
  - eslint on the changed files exit 0;
  - `vitest run` exit 0: 157 files, 3,041 passed, 12 expected fail;
  - `git apply --check -R` on the worktree exit 0.

## 2026-12-15 — the verdict and the three files after it

- **The operator accepted round 1 and changed the order** (message of 15 December): the verdict, then dev-setup rebuilds the engine with a test bench, then research on gold, then FTMO's other markets. No pre-registration for D4 or D11 yet, no run on market data, and the structural patches stop at A3.
- **Parity events, read-only at about 09:20 UTC: none.** No pause event since 23:06 UTC on 14 December; no position opened or closed since 15:55 UTC on 14 December; two open; last scan 09:15 UTC; `time_filter.enabled = false` on all five. Table counts for the verdict's §3 read in the same pass (counts and last-write times only).
- **FTMO's 2-Step Swing rules read on official pages** by a research agent on my instruction (sources in `07a-challenge-numbers.md` §1). Three repo statements are out of date: gold leverage on Swing (1:15 since 1 February 2026), the Best Day rule (none on the 2-Step), and the daily-loss anchor (the balance at Prague midnight, one limit). New: the gap-trading clause, inactivity, fees, the $400K cap.
- **Published research on intraday gold effects read** by a research agent (about two hours; sources and what was verified in `08-research-queue.md` §6).
- **The challenge simulation:** `pnpm exec tsx review/scripts/07a-challenge-sim.ts` → `review/results/07a-challenge.json`, exit 0, 41 s. Simulation only, no market data.
- **The verdict had two `skeptical-reviewer` passes in fresh contexts.**
  - First pass: 2 Highs (the table readers and writers; the replica called independent), 7 Mediums and 12 Lows, all fixed.
  - Second pass, on the fixes: 1 High (a contradiction on `llm_decisions_archive` made by the rewrite), 5 Mediums and 8 Lows, all fixed. Decision 0013 allows no third pass for a docs file, so the second pass's citations were checked by `sed` on the cited lines.
  - Both tables are in `VERDICT.md` §10. `07-bench-requirements.md`'s replica wording was corrected to match.
- **The phase-6 patch worktree was deleted** (`git worktree remove --force wt/phase6-patches`, exit 0), after `cmp` showed its diff byte-identical to the body of `review/patches/A3-pair-quality-alert.patch` (exit 0). It had no branch.
- **Checks:** `make typecheck` exit 0; `pnpm exec eslint review/scripts/07a-challenge-sim.ts` exit 0.

## 2026-12-15 (second message) — the operator's answers, the symbol pin, the draft registrations

- **The operator confirmed all twenty Part 2 rows and the five decisions** (pause before the first closed-list merge, waiting for positions to close by default; the closed list with a CI-checked pause; the delete list as a plan, each drop approved at the time after a kept export; the three crons decided at the pause). It accepted §8's five changes, adopted 07a's pass lines (12 months default) and the "worth trading" definition, and changed the research order: D11, D4 and the calibration first, the multi-market design prepared beside them. Recorded in `VERDICT.md` §1, §4, §7 and §8.
- **FTMO's symbol data pinned:** `curl` of `https://ftmo.com/wp-json/ftmo/symbols` at 10:44:38 UTC, HTTP 200, no credentials, `cf-cache-status: DYNAMIC`. Raw body stored as `review/inputs/ftmo-symbols-2026-12-15.json`, sha-256 `939495a3…12f0`, with a manifest. It carries no bid, ask or spread. The Symbols page's own script (`symbols-table-*.js`, read as text with `grep`, not run) calls only `/wp-json/ftmo/symbols` and `/wp-json/ftmo/symbols-i18n`. Coverage of 07 R4.2 in `review/07b-ftmo-symbol-data.md`.
- **07 updated** with 08 §5 (R3.2 clocks and named times, R6.2 bootstrap by day across instruments, R6.3 bets across correlated instruments), R4.5 (event calendar, waiting for a rule), R4.6 (the quote logger), R6.1 (no-edge rows) and the operator's decisions.
- **Four draft registrations** in `review/registrations/` (D11, D4, CAL, MM). Drafts only: nothing registered, nothing run, no market data read. Each gets a skeptical-reviewer pass when it is turned into a real registration.

## 2026-12-16 — new entries to stop, the pass-line redesign, the cost screen, B18

- **The operator's message of 16 December:** the five stop taking new trades now (answer 2 of 15 December replaced); one decision-0012 statement authorised for exactly that; the pass lines of 07a §3 withdrawn as the forward test's burden; FTMO's Symbols page shows live quotes from a websocket 07b did not read; rulings asked on dev's 10 July bars and the broker connection; B18, B19 and B13 to B15 are the audit's.
- **Section 1: no statement run.** Read-only at about 09:45 UTC: five active, one XAU/USD watchlist row each, none auto-paused, two open (the ARB pair). No single statement stops entries and changes nothing else (VERDICT §6, addition): pausing orphans the two positions; auto-pausing the watchlist rows also stops the scan's daily-loss halt, the scan heartbeat (the dead-man's scan check would push to the phone each run) and the scan's quotes. Options to the operator.
- **Parity events at the same read: none** (parity list).
- **Section 3, FTMO's quotes.**
  - 07b said the Symbols page shows no quotes. That was wrong: I had read the table's script and not the ticker's.
  - Checked by reading the page and the ticker's files as text at 09:47 UTC (curl; nothing run, no connection made). `urlTicker` is `wss://gw2.ftmo.com/market/v1/ticks/ws/`; `TickerContent.js` names `wsTickStreamAddSymbols`, `wsTickStreamRemoveSymbols` and `symbolTick`.
  - **FTMO's website terms:** there are none separate. The Challenge Terms and Conditions (last updated 1 November 2026) govern the website. **Clause 9.4.6 forbids automated means to view or collect information available through it**, and clause 9 survives termination.
  - So no logger on the stream. My own `curl` reads of ftmo.com, the pin of 15 December among them, fall under the same clause; the published pin goes to the operator (BLOCKED ON YOU). From now on the audit reads nothing on ftmo.com by script.
- **Section 4.**
  - **10 July:** ruled in `locked-window.md`. The window starts at the Sunday reopen, 12 July 22:00 UTC; 10 July is in-sample; no pin is rewritten; no published number changes. All ten window backtest trades entered on or after 10 August, per `paper-replay.json`'s two counts.
  - **The broker connection, read-only, no token columns:**
    - seven MetaApi rows, all on the FTMO-Demo server;
    - every row's last error is a MetaApi 404 ("account not found");
    - the row the five link to has an undated good snapshot, and its last probe failed on 25 October at 06:00 UTC;
    - the newest dated success is 29 June 2026;
    - no row has been probed since 25 October at 12:00 UTC, because the script skips rows with a 404.
  - **`scripts/broker-spread-samples.jsonl`** does not exist in the main checkout. It is gitignored, and the sampler is in neither crontab.
  - **R7.4:** the operator's ruling recorded.
  - **The four reads** were done by a research agent; CME's site refused automated reads, so its client wiki was used. They are folded into CAL and MM.

## 2026-12-17 — the three flat ones paused, the pin deleted, B18 to T24, the pass-line questions

- **The operator's message of 17 December:**
  - not the watchlist auto-pause (it would have stopped deploys);
  - the three flat algorithms are paused now, and the ARB pair on the operator's word after its close;
  - the FTMO pin is deleted, and the planner's browser readings count as automated;
  - R_fill and the balance at the decision;
  - two questions on the pass lines, then a review;
  - the queue re-ranked under the new lines;
  - B18 to T24;
  - the instrument capture list.
- **Section 1.**
  - Read at 12:27:20 UTC: all five active, none open. The ARB pair closed at its stops on 16 December at 16:00 UTC, by the engine.
  - What reads `status` was checked at `origin/dev` `4b9a6bd`: the heartbeat, the dead-man's ticks, `deploy.sh` and the daily summary. None gets worse with three paused.
  - One decision-0012 statement was run at 12:27:33 UTC on the three named ids, guarded against an open position. 3 rows were expected and 3 returned (VERDICT §6; the ledger row).
  - The ARB pair stays active until the operator's word.
- **Section 2.**
  - The raw FTMO pin is deleted (`git rm`). Its manifest is unchanged, and the hash still checks from history: `git show 6741301:… | shasum -a 256` gives `939495a3…12f0`. No force-push.
  - Recorded in 07b as automated under 9.4.6, with their figures unverified:
    - the readings of 18 November and 16 December, made through the planner's browser tool;
    - the pin;
    - 07a §1's fetches;
    - the terms download.
  - Labels added where those figures are used: 02a, 06, 06a, 07 R2.4 and R4.2, 07a §1, D11, MM and VERDICT's item 5.
  - Nobody reads ftmo.com by script, the planner included.
- **Section 6's capture list** is in 07b:
  - the account details;
  - the Specification windows (7 symbols needed, Tier 2 after section 5);
  - one gold demo trade for the commission's basis;
  - Market Watch readings paired with OANDA's at the same second, at 8 New York times on 3 days;
  - one page to read by hand.
- **B18 to T24** (on `feat/b18-hand-worked-trades`):
  - 26 cases worked from 07 alone, each figure checked by a scratch calculator outside the repository.
  - New findings in 07 §13:
    - F25: a news jump inside a bar;
    - F26: an entry whose stop is already passed, or inside the stops level;
    - F27: exact arithmetic for size;
    - F28: the margin in use.
  - The operator's choices for F8 and F9 are recorded.
  - D11's exit moves to 16:30, and its drift hours start with the 18:30 bar.
  - Read as the blinding allows: dev-setup's pin format and the bench README at `dccb311`. No bench code was read.
- **Section 4, the two questions** (07a §3, addition of 17 December; `review/scripts/07a-evidence-design-2.ts`, seed 20261217, exit 0, about 2 s):
  - **The six-month floor goes.** The 50-bet floor with parity gives the same outcomes:
    - true SR 1.0 reaches the decision 71–72% of the time;
    - no edge, given the hold-out, 2.9–3.3% against 2.8–3.0%;
    - the edge check stops a no-edge rule 29–37% against 36–37%.
  - **The recency leg (R = 5):**
    - no edge, for a searched direction: 3.2% → 2.6%;
    - an edge gone at the leg's start: 57% → 19%;
    - true SR 1.0: 71.6% → 66.7%.

    Recommended, with a three-year floor. The choice is the operator's.
  - The drafts' forward rows now read "at least 50 bets", and the leg is an "if kept" row.
- **The skeptical review of 07a §3** (fresh context, read-only, at d4502b0) found three Highs, three Mediums and six Lows. All of them lean towards killing real edges. Fixed in 07a §3 (addition rewritten) and the second script:
  - H1: W = 1.0 is above the definition, whose finer grid gives 0.55–0.92 (`07a-challenge-sim.ts --fine`);
  - H2: the recency leg is a real test only on clean post-sample years;
  - H3: the funded check now has a spending boundary;
  - M1: stale text marked;
  - M2: the cost of an edge gone after the data on disk is stated;
  - M3: H takes a VIF;
  - the Lows: corrected.
- **The second review** (fresh context, at 1e05bf5) found three more Highs, two Mediums and several Lows.
  - **H1:** W per registration raises W above 1.0 for slow rules such as D4's and D11's cells A.
  - **H2:** the leg's clean column overstates its added effect.
  - **H3 (predates today):** gold's hold-out lies inside the published samples of all four drafts.
  - The recommendations on W and the leg are withdrawn in 07a. The Lows are fixed.
  - Under decision 0013 there is no third review. The redesign of the legs for published effects goes to the operator first.

## 2026-12-21 — the ARB pair paused, so all five; the record pinned; the forward test once more

- **The operator's message:** the ARB pair's pause authorised as question 1 of 17 December put it. Read the state first and say what is expected (2 rows if both flat, 1 if one holds a position, no statement if both do); stop on any other count.
- **State at 15:16:01 UTC:** both ARB algorithms active and flat, nothing opened since 4 December; no parity event since the read of 17 December at 13:45 UTC (390 scans each after the 13:45 scan, all `signal_no_action`). Expected 2.
- **The statement** (decision 0012) returned 2 rows at 15:16:21.344203Z, both `paused`. Ledger row `2026-12-21T15:16:21Z`. No algorithm is now active.
- **The next ticks:** the manage ticks at 15:20 and 15:25 UTC wrote `cron_idle`; the scan at 15:30:02Z wrote `cron_idle` (`{"cron": "scan", "active_algos": 0}`), and the manage tick at 15:30:02Z another; no `scan_overdue` row.
- **The record pinned:** `review/inputs/paper-record-2026-12-21.json` with its manifest (sha256 `b6df460c…4ded`). One read-only query; the file is the query's own value, written by script from the saved result.
- **The forward test** (`review/scripts/r1-forward.ts`, now taking its input and output as arguments and re-hashing a pin with a manifest; the 14 December run reproduces): 27 trades, 19 bets, −0.377 R per bet with swap A, p = 0.095, lower bound −1.27. It ends below its first checkpoint and decides nothing.
- **From the pin:** the scans opened all 27 positions and closed 3; the manage tick almost certainly closed the other 24. No close falls on a day whose started scans outnumber its completed ones; from 27 August, 11 closes fall at minutes the 15-minute scan never runs at, on days with all 96 scans; the six closes of 13 to 19 August rest on the day counts alone.
- **Not done:** pairing each scan's start and completion rows (the query timed out); the daily counts are in the pin.

## 2026-12-21 (second message) — #369 merged; §2's bug; the proof legs redesigned; 08b reviewed; P1 drafted; the capture's export; F25–F28 reviewed

- **The operator's message:**
  - merge #369;
  - Q2 answered (50 bets with parity);
  - Q3 answered as a principle: proof comes from data nobody chose the direction on;
  - an eight-point redesign;
  - 08b's review, four papers, six candidates and a swap column;
  - the portfolio registration as a draft;
  - 07b §4 with the MT5 export first, and the terms question;
  - F25–F28's review;
  - a new rule: a guard's refusal is not met by another route.
- **#369 merged** at 776b38e (squash 1855870). VERDICT.md is on dev.
- **§2's bug fixed** (exact targets with a tolerance) and §2 re-run on its seeds:
  - 57 of 192 rows changed, almost all no-edge; +$4,206 became +$4,839;
  - the fine grid's W at σ 1.0 is now 0.95, 0.74 and 0.60 (15, 25, 40 a month).
  - Pushed 4b9be93.
- **The redesign:** review/07c-proof-legs.md, with review/scripts/07c-proof-legs.ts (seed 20261221) and review/scripts/07c-fill.py.
  - Its tables are generated from the results files, not typed.
  - One defect of mine was caught before publishing: the first run "simulated" the proof at VIF 1.29 on independent bets, which only widened the error. That is now analytic only.
- **Background agents,** each briefed with the stop-and-report rule:
  - **F25–F28 review:** no Critical or High; seven Mediums, five Lows; fixed in 07 §13's addition, with T25–T27 planned for B18.
  - **08b review:** one Critical (the in-sample read would spend each member's only clean proof span), two Highs (D4's and MM's centrals), three Mediums, seven Lows; fixed in 08b §8.
  - **Four papers:** McConnell and Xu, and Maberly and Waggoner, in full. Li et al. and Carchano and Pardo, abstract only: every host refused, and nothing was worked around.
  - **Six candidates:** (a), (d) and Baltussen et al. in full. (b) as the 2013 draft. (c) as the authors' AFA copy, because NBER refused.
    - That agent installed pypdf in a scratch virtual environment outside the repository to read the PDFs. That was not asked for, and is reported here.
- **B18 and the blinding** (the operator): dev-setup's B4 agent read parts of B18 at eb7f77a on 17 December (docs/status/2026-12-17-b18-read.md on the status branch). When B18 is matched, agreement on the naming of the rollover day, the triple night and the swap row's start is therefore not independent evidence. The rest is unaffected. Dev-setup's briefs now forbid the audit's branches.
- **22 December, the reviews:**
  - **07c, first review:** a Critical (the placebo paid the rule's costs, so the proof was gross) and a High (keeping the clock slot removed D4's published effect), plus five Mediums and five Lows. Fixed in f2cb1e5.
    - The Mediums included D4's provenance: its Asian-range trigger comes from the project's own asian_range_break runs over 2015–2026.
  - **07c, second review:** no Critical, no High; three Mediums and five Lows, fixed in 2260204 and checked by the author only. 07c's review count ends there.
  - **08b §8 and 07b §4:** a High (the portfolio central contradicted its own formula: D4+MM is −0.09 at 58%), a pre-existing High (FTMO per-symbol figures in public files: the operator's call), seven Mediums and seven Lows. Fixed in e9d28cd, except the pre-existing High, which is asked.
  - **Two reviewers ran a plain command after a refused `git -C` form** (git log, grep, git diff), and said so. By the operator's rule that is another spelling; later briefs forbid it by name.
- **The state on 22 December at 13:16 UTC:** all five paused, none active, no position open; only cron_idle and alpha-decay rows since the last read.
- **Guard refusals this turn:**
  - **Mine:** the shell guard refused a command that would have written a dated note into 07a §3, because the command text held backticks. Per the new rule, it was not retried by any other route. The note is not written; it is asked in BLOCKED ON YOU.
  - **The agents' refusals:** reported in their findings; each stopped on that line.
