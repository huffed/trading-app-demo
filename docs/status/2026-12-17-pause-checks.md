# The pause: the two checks (17 December 2026)

Asked by the operator on 17 December, under question 2. Read at `dev` `4b9a6bd`, from `git show origin/dev:<file>`. Both pass.

## 1. Three of the five paused, the two ARB algorithms active

The three are paused with `status = 'paused'` (one decision-0012 statement, the audit's). The two ARB algorithms stay active and scanning.

What Saturday's sheet reads, step by step, and whether it changes:

- **Step 1, `make status` and the plan's four bullets:** the service, the commits, the crontab counts, the reboot flag, and `http=200` scan, manage and heartbeat ticks with `"stale_count":0`.
  - The heartbeat counts and checks `status = 'active'` rows only (`src/app/api/cron/heartbeat/route.ts:54-57`, `:66-70`).
  - The two active algorithms are scanned every 15 minutes, and each scan writes `last_scanned_at` at its end (`src/lib/scan/engine.ts:146-149`). So the stale count stays 0.
  - **Unchanged.**
- **Step 1, the daily summary's `held-by-kill-switch=0`:** it counts the kill switch's own file of paused ids (`scripts/ops/ops-health.sh:44`), not paused rows. A pause by statement leaves it at 0. `crons=12` and `backup=` read nothing about algorithms. **Unchanged.**
- **Step 2b, the deploy's tick check** (`scripts/ops/deploy.sh:144-161`): the next manage, heartbeat and scan ticks must log `http=200`, and the heartbeat `"stale_count":0`. **Unchanged** with two active.
- **Step 2c, the reboot:** `http=200` ticks. **Unchanged.**
- **Step 2d, `verify-full`:** the backups. It reads no algorithm. **Unchanged.**
- **Step 2e, the paused-pairs count:** it counts auto-paused watchlist pairs on active algorithms only (`scripts/ops/ops-health.sh:67`). The number falls if one of the three has an auto-paused pair. The step passes on any number, and fails only on `?`. **Passes.**
- **Steps 5 and 6:** the crontab copy, `/tmp`, and the backup logs. They read no algorithm. **Unchanged.**

## 2. All five paused

- **The heartbeat:** with no active row and no stale row, it answers HTTP 200 with `"status":"idle"` and `"stale_count":0` (`route.ts:102-110`).
- **The wrapper's healthchecks.io ping:** sent when the answer is HTTP 200 with `stale_count` 0 (`scripts/heartbeat-cron.sh:52-66`). The idle answer is both.
- **The dead-man** (`.github/workflows/dead-man.yml`) has four jobs, three of them on the pipeline:
  - **manage:** with no active algorithm, the manage route writes `cron_idle` with `cron = 'manage'` in place of `manage_tick` (`src/app/api/cron/manage-positions/route.ts:49-66`). `last_manage_tick()` counts both (migration 00052).
  - **scan:** with no active algorithm, the scan route writes `cron_idle` with `cron = 'scan'` (`src/app/api/cron/scan-active-algorithms/route.ts:148-159`). `last_scan_tick()` counts it (migrations 00046 and 00052).
  - **alpha-decay:** the route writes `alpha_decay_tick` on every successful run, with or without active algorithms (`src/app/api/cron/alpha-decay/route.ts:58-65`; migration 00050).
  - **the broker API:** reads no database.
- **`deploy.sh`'s tick check:** `http=200` from the three ticks, and `"stale_count":0` from the heartbeat (`deploy.sh:147-156`). The idle answers give both.

**The record of 7 November, between the kill switch and the un-pause:**
- `docs/decisions/deploys.md`, rows `2026-11-07T12:45:05Z` and `2026-11-07T13:00:04Z`: `make resume` with `active_algorithms=0`, and the manage, heartbeat and scan ticks answered `http=200`. `resume.sh` checks `http=200` only (`scripts/ops/resume.sh:86-91`), so the rows do not show the heartbeat's body.
- **`activity_log`, read today with one read-only query** for 12:25 to 13:20 UTC:
  - `cron_idle` (manage) at 12:35, 12:40, 12:45, 12:50, 12:55 and 13:00, and `cron_idle` (scan) at 12:45 and 13:00, each with `active_algos` 0;
  - then `manage_tick` from 13:05 and `scan_completed` from 13:15, after the re-activation at 13:04.
  These are the rows the dead-man's two RPCs read.
- **No dead-man run fell in that half hour.** The runs of 7 November were at 01:28, 07:37, 14:32, 19:12 and 22:51 UTC, all `success`. So the record shows the rows its checks read, not a run that read them.
- **The heartbeat's `idle` answer and the wrapper's `dead-man ping sent` lines for those minutes are in the host's `heartbeat.log`. Not read:** a host read needs the operator's word.

## Outside the two checks: what keeps the two positions closing

- **The manage tick manages only open positions whose algorithm is active** (`src/lib/scan/manage.ts:196-199`). A paused algorithm's position gets no stop, no target and no time exit. So each ARB algorithm stays active until its position has closed, as the operator's message says.
- **One automatic path could pause an ARB algorithm earlier:**
  - The alpha-decay cron runs every six hours (`ops/crontab`). It auto-pauses an active algorithm whose rolling Sharpe has decayed against its baseline (`src/lib/cohort/alpha-decay.ts:167-201`).
  - If it paused an ARB algorithm with its position open, that position would stop being managed, and would not close by the engine's rules.
  - An `alpha_decay_pause` row in `activity_log` would show it.
- **A daily-loss halt** (`engine.ts:94`) returns before the scan writes `last_scanned_at`, so the heartbeat turns stale 90 minutes later. That is so today, with five active, and the pause does not change it.
