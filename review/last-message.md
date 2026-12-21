**All five are paused.** The ARB pair was flat, as expected, and the statement returned 2 rows of 2 at 15:16:21 UTC.

**The ledger row, for dev-setup to cite: `2026-12-21T15:16:21Z`,** in `docs/decisions/deploys.md` on `review/skeptical-audit-2026-10` (`1fe3e95`).
- `dev`'s copy of the ledger has none of the session's decision-0012 rows: `2026-11-25T17:30:00Z`, `2026-12-17T12:27:33Z` and this one.
- They are left for dev-setup's ledger PR, so that two PRs do not edit the same file.

**Parity events since 17 December at 13:45 UTC:** none.
- The ARB pair scanned 390 times each after that read, and every scan was `signal_no_action`.
- There was no open, close, halt, auto-pause, `scan_overdue` or error row.
- No watchlist row is auto-paused.
- At 16:00:46 UTC, all five are still paused. No algorithm is active and no position is open anywhere. Since the pause there are 12 rows, all `cron_idle`.

**Pushed to `review/skeptical-audit-2026-10`:**
- `1fe3e95`: the pause, the pinned record and the forward test;
- `1dab17f`, `70c944d` and `e1a35aa`: VERDICT's fixes from the three reviews of #369, with the parity list and log;
- the last commit: this message.

**1. The pause** (VERDICT §6, addition of 21 December).
- **The state, read at 15:16:01 UTC:**
  - both ARB algorithms `active`, `live_trading_enabled` false, no open position;
  - neither had opened one since 4 December at 22:00 UTC;
  - both closed at their stops on 16 December;
  - the other three `paused` since 17 December.

  So I expected 2 rows.
- **The statement:** `update algorithms a set status = 'paused' where a.id in ('1ebdce3d-4ab9-4e30-b5d3-075942b7cf69','f4b56c3a-ff61-4233-a6da-224b39e1668a') and a.status = 'active' and not exists (select 1 from paper_positions p where p.algorithm_id = a.id and p.status = 'open') returning a.id, a.status, a.live_trading_enabled, a.updated_at;`
  - It returned **2 rows**, both `paused` with `live_trading_enabled` false, `updated_at` 15:16:21.344203Z.
  - It ran between the 15:15 scan and the 15:20 manage tick.
- **The next ticks:** no algorithm in the table is `active` now.
  - The manage ticks at 15:20:02, 15:25:03 and 15:30:02 UTC wrote `cron_idle` (`manage`, 0 active), with no `manage_tick` row.
  - The scan at 15:30:02 UTC wrote `cron_idle` (`scan`, 0 active).
  - There was no `scan_overdue` row.
  - Not read: the heartbeat's response, which is not stored, the dead-man's runs, and the host.

**2. The record, pinned:** `review/inputs/paper-record-2026-12-21.json`, sha256 `b6df460c…4ded`, with its manifest.
- **How it was made:** one read-only query at 15:18:47 UTC. The file is that query's own value, written by script, not retyped.
- **What it holds:**
  - all 27 positions, every column but the user id. All are closed (23 stops, 4 targets), for −$6,656.39;
  - the 81 trade events in full;
  - the 21 August errors as a head, a length and a hash;
  - `scan_overdue` and the routine scan rows as daily counts;
  - a hash over all 178,680 activity rows of the five, computed in the database, with its recipe, so the full set can be checked against a backup.
- **It answers, almost certainly, which route closed the positions:**
  - the scans' own counts record 27 opens and 3 closes, and none of the exits was `manual`;
  - from 27 August, 11 closes fall at minutes the 15-minute scan never runs at, on days with all 96 scans. So those, and the ARB pair's two of 16 December, were the manage tick's;
  - the six closes of 13 to 19 August rest on the day counts alone.
- **No position closed at the pause,** so none is left out of the statistics.

**3. The forward test, once more** (`review/results/r1-forward-2026-12-21.json`).
- 27 trades, **19 bets**: one more than on 14 December, the ARB pair of 4 December, at −1.08 R.
- Mean R per bet **−0.377** with swap A, −0.348 swap-free.
- The chance of a mean this low under the backtest is **0.095**, against the checkpoint line of 0.0125.
- The lower bound is −1.27.
- **It decides nothing:** the record ends below its first checkpoint, 25 bets. It stays as parity evidence.
- **The script:** `r1-forward.ts` now takes its input and output as arguments and re-hashes a pin against its manifest. Its run of 14 December still reproduces: same output, apart from the timestamp.

**4. The verdict goes to `dev`: PR #369** (07 §10, item 1; VERDICT §7, addition of 21 December).
- **What it is:** `review/VERDICT.md` alone, byte for byte as on the audit branch at `e1a35aa`. The head is `776b38e`.
- **Checks:** `make check` and `pnpm build` passed in a clean worktree. CI is green.
- **Reviews:** under decision 0013 a docs PR gets one; it ran, and two more ran on the fixes.
  - **The first** found no Critical or High, two Mediums and seven Lows.
    - Medium: lines that read as current state were stale now that the five are paused. They are marked superseded.
    - **Medium, and worth knowing:** with no algorithm active, a deploy checks only the cron routes' idle branches. A change that breaks the scan, the exit path or the flatten route would deploy clean, and first show at `make unpause` or the kill switch. Its proof has to come from tests before the merge. §7 now says so.
  - **The second and third** found no Critical, High or Medium. Their seven Lows are fixed, two of them slips of mine in the fixes. The last two were checked by me only, as on 15 December.
- **Once it merges,** decision 0015's CI fence lets through a PR with the marker that changes a fenced path. The hook-level fence is unchanged.
- **Follow-ups for dev-setup:**
  - two lines of `CLAUDE.md` go stale when it merges: line 7 (the audit "in progress") and line 16 (formatting "waits for the audit verdict");
  - `dev`'s ledger lacks the three rows above.
- **Due now that the five are paused** (VERDICT §1, answer 5): a decision on the OANDA positioning collector and the two crons that serve only mirroring. They go in one crontab change with the rest of §3's cron row. Dev-setup proposes it, and you approve it, in a window.

READY TO MERGE
- #369 at `776b38e`: the audit's verdict to `dev`, `review/VERDICT.md` alone. Review-clean and green.

BLOCKED ON YOU
2. Is the forward test's floor 50 bets with parity, or 6 months? Recommended: 50 bets, with parity covering the rule's monthly events.
3. For a published effect whose sample covers 2007–2014 (all four drafts), where does the proof come from? Recommended: the years after its published sample, registered and read once, instead of the hold-out.

Next action: on your answers to 2 and 3, the legs redesigned for published effects, with §2's floating-point bug fixed and re-run; then B19 and B13–B15, as dev-setup's order allows. I start on your next message.
