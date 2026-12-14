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

## Parity events (auto-pauses)

Each auto-pause is recorded here with its row and time, whenever the database is next read, and at the top of the next report (the operator, 14 December).

| Read at (UTC) | Auto-paused rows | Note |
|---|---|---|
| 2026-12-14, about 17:40 | none | Engulfing r080 (1 of 8) and OutsideBar (2 of 8) past the line, Engulfing25 at 1 of 7 (status of 14 December §4) |
| 2026-12-14, 22:25 | none | no pause event and no position opened or closed since 16:00 UTC; two open; last scan 22:15 UTC |
| 2026-12-14, 23:06 | none | still no position opened or closed since 16:00 UTC; two open; last scan 23:00 UTC |
