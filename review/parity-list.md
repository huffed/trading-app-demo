# Parity list: where the live paper engine and the backtest differ

**Started 2026-12-14**, to keep in one place the items earlier files call "the parity list". If the forward test reaches "inconsistent with the backtest", these are worked first (06-improvements §8). Their fixes are in fenced live paths; the audit writes them only as patches against `dev`.

| Item | What differs | Where it is written up |
|---|---|---|
| A6 | Daily-bias alignment: the backtest reads the bias one session staler than live on the 17:00 and 21:00 UTC bars | `01-audit.md` A6 |
| A9 | The live 4h series is not the pinned series: zero-volume Friday 21:00 UTC bars that neither OANDA pull has | `01-audit.md` A9 |
| A10 | Late entries: 3 of 14 live entries fired 121 to 210 minutes after the bar close, at a quote price | `01-audit.md` A10 |
| A11 and F1 | Paper fills come from Twelve Data quotes, with a silent fallback to the last 4h bar's close | `01-audit.md` A11, `04-operations.md` F1; the section below |
| The second bar grid | Some scans read a bar stamped on the UTC grid rather than OANDA's New York-aligned grid | `status-2026-11-25.md` |
| D-31 | Intermittent OANDA 401s on the bar path, and what the scan then sees | `docs/DEBT.md` D-31 |
| D-32 | The news veto has never fired on any of the five deployed algorithms | `docs/DEBT.md` D-32 |

## The bar-close fills and the quote quota (A11, F1)

**What was read** (14 December, read-only, about 30 minutes; `review/log.md` 2026-12-14):
- **The code.** Every 5 minutes the manage job asks Twelve Data for one quote per algorithm holding a position (`src/lib/scan/manage.ts:118-124`). `fetchBatchQuotes` (`src/lib/market-data/twelve-data.ts`) returns an empty map when the reply has no `price`, which is what a quota-exhausted reply gives, and it logs nothing. The exit check then uses the last completed 4h bar's close (`src/lib/scan/engine-position-mgmt.ts:77`, `livePrice ?? closes[last]`).
- **The logs.** The `manage_tick` rows carry only counts, not the price used. Their error count was 0 on every tick since 25 November.
- **The quota.** The free tier gives 800 credits a day (`src/lib/market-data/prices.ts:10`), at 1 credit a quote, reset at 00:00 UTC. Scans use about 480 credits a day, and the manage job 288 a day for each algorithm holding a position (04 F1).
- **The fit (inferred).** On that arithmetic the quota ran out at about 18:10 UTC on 7 December (two algorithms holding) and about 14:15 UTC on 10 December (three holding, from 14:00).
  - All 7 fills equal to a bar's close (7, 9 and 10 December, 22:00 to 22:15 UTC) fall after those times.
  - All the quote fills fall before them: 4 December 22:00, 9 December 02:35, 10 December 14:00, and 14 December 14:00 and 15:55.

**Every day, or only on busy ones?** Only on busy ones, on the arithmetic above (inferred).
- With no algorithm holding a position, a day uses about 480 of the 800 credits. With one holding all day, about 768. Neither runs out.
- With two holding, it runs out at about 18:10 UTC; with three, at about 14:15.
- The two ARB positions opened on 4 December are still open, so every day since 5 December on which the manage job ran with both open has been a busy day: on this arithmetic the quota has run out each of those afternoons. Fills before about 18:10 UTC on those days used quotes; fills after it fell back to the bar's close.

**Not read:** Twelve Data's usage dashboard, which is the operator's, and the quotes the manage job actually received (they are not logged). Not chased further this round, as the operator asked.

**Read by dev-setup, passed on by the operator on 15 December.**
- **The read:** Twelve Data's usage, with the host's key, on 14 December at 22:10:44 UTC.
- **The reply:** HTTP 429. Its body said 1028 API credits had been used against a limit of 800.
- **What it settles:** the quota was spent that day, which fits the arithmetic above.
- **What it leaves open:** `review/log.md:161`, which says a quota-exhausted reply is an HTTP 200 error body.
  - This refusal came as a 429, not a 200.
  - It was read at `/api_usage`, not at `/price`, which is the endpoint the manage job calls.
  - Either way the engine gets no price and falls back to a bar close; only the path differs.
- **Next:** a read at `/price` is planned by dev-setup, and the operator will pass it on.
- **Source:** `docs/status/2026-12-14-usage-and-merges.md` on `origin/status/2026-11-18`.

**Saturday 19 December:** a server window after 07:00 UTC deploys `dev` and reboots the host. It changes no app code. Expect a gap in scans and manage ticks around the restart in the next parity reads; a gap there is the window, not a parity event.

## Parity events (auto-pauses)

Each auto-pause is recorded here with its row and time, whenever the database is next read, and at the top of the next report (the operator, 14 December).

| Read at (UTC) | Auto-paused rows | Note |
|---|---|---|
| 2026-12-14, about 17:40 | none | Engulfing r080 (1 of 8) and OutsideBar (2 of 8) past the line, Engulfing25 at 1 of 7 (status of 14 December §4) |
| 2026-12-14, 22:25 | none | no pause event and no position opened or closed since 16:00 UTC; two open; last scan 22:15 UTC |
| 2026-12-14, 23:06 | none | still no position opened or closed since 16:00 UTC; two open; last scan 23:00 UTC |
| 2026-12-15, about 09:20 | none | no pause event since 23:06 UTC on 14 December; no position opened or closed since 15:55 UTC on 14 December; two open; last scan 09:15 UTC; hour filter still off on all five |
| 2026-12-16, about 09:45 | none | since the read of 15 December: no pause, halt, open or close, only `signal_no_action` rows (485); two open (the ARB pair of 4 December); last scan 09:30 UTC; none of the five's watchlist rows auto-paused |
| 2026-12-17, 12:27 | none | the ARB pair closed at its stops on 16 December at 16:00:03 and 16:00:05 UTC (−$440.72 and −$435.79, filled $8.25 and $6.29 below the 3,626.07 stop; $8.25 corrected on 21 December from $8.26), by the engine; no open, halt or auto-pause since; 107 scans each after the 09:30 scan the read of 16 December saw (corrected on 21 December from 108), last 12:15 UTC; no position open. The three flat algorithms were then paused at 12:27:33 UTC under decision 0012 (VERDICT §6, addition of 17 December). The ARB pair stays active until the operator authorises its pause |
| 2026-12-17, 13:45 | none | since the pause at 12:27:33 UTC: no open, close, halt, auto-pause, `scan_overdue` or error row; the ARB pair flat and scanning (last 13:45 UTC); the three paused algorithms last scanned 12:15 UTC, as expected; no watchlist row auto-paused |
| 2026-12-21, 15:16 | none | since 13:45 UTC on 17 December: 390 scans each for the ARB pair after the 13:45 scan, all `signal_no_action`; no open, close, halt, auto-pause, `scan_overdue` or error row; no watchlist row auto-paused. The ARB pair was paused at 15:16:21 UTC under decision 0012, so all five are paused (VERDICT §6, addition of 21 December). The manage ticks at 15:20 and 15:25 UTC wrote `cron_idle`; the scan at 15:30:02Z wrote `cron_idle` (`{"cron": "scan", "active_algos": 0}`), and the manage tick at 15:30:02Z another; no `scan_overdue` row. From the pinned record (`review/inputs/paper-record-2026-12-21.json`): the scans opened all 27 positions and closed 3, so the manage tick closed the other 24. On a few days the counts of scans started and completed differ by one; some are scans that crossed midnight, and the rest were not paired (the query timed out). No close falls on a day whose started scans outnumber its completed ones; from 27 August, 11 closes fall at minutes the 15-minute scan never runs at, on days with all 96 scans; the six closes of 13 to 19 August rest on the day counts alone; so the 24 were almost certainly the manage tick's. The record ends here |
