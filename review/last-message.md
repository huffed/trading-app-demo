Everything you asked for is done and pushed:
- `6741301` — your confirmations in the verdict, the additions to 07, FTMO's symbol data pinned, and `07b`, which says what that data covers;
- `76870a8` — the four draft registrations.

Nothing was registered or run, and no market data was read. This message is also in `review/last-message.md`.

**Files to read:**
- the drafts in `review/registrations/`: D11, D4, CAL and MM;
- `review/07b-ftmo-symbol-data.md`;
- the changed parts of `review/07-bench-requirements.md`: the decisions block at the top, R3.2, R4.5, R4.6 and R6.1 to R6.3;
- `review/VERDICT.md` §1.

**The verdict.**
- All twenty Part 2 rows now read "confirmed (operator, 15 December)".
- §1 records your five answers.
- §7 says the verdict does not land on `dev` until the fence has learned the pause rule.
- §8 has your answers to my five changes, and the new research order.

**07.** It now includes what 08 said it lacked:
- **Named times:** the London, Tokyo, Frankfurt and New York times the rules use, such as the PM auction, the settlement and the exchange closes, each with DST tests.
- **A bootstrap across markets:** it resamples whole days across all markets together.
- **Bets on correlated markets:** for a multi-market rule, the unit is the day, and the effective number of markets is reported beside it.
- **The event calendar:** marked as waiting for a rule.
- **The quote logger:** now requirement R4.6.

**FTMO's symbol data** is pinned as read at 10:44 UTC: 167 symbols plus this week's trading hours, with a SHA-256 hash (`939495a3…12f0`).
- **It carries**, for every asset class: contract size, price precision, currencies, Standard and Swing leverage, margin, commission, swap and maximum volume.
- **It lacks:**
  - the lot step and minimum lot;
  - the triple-swap weekday;
  - whether the forex commission is per side or per round trip;
  - any history.

**Your logger question: no.**
- The file has no bid, ask or spread.
- The Symbols page's own script loads only that file and a translation file, so the page shows no quotes today.
- A logger therefore needs a quote source: a read-only platform connection or another feed.
- On freshness: the file is built on each request, not cached, so its figures are as of the minute it is read.
- Where the bid and ask you saw on 18 November came from is not settled.

**The four drafts.** Every parameter is a session time, a published figure or a round number.
- **D11:** the drift-hours cell is the primary. At 15 bets a month its 12-month line is a mean of at least 0.185 of its spread per bet.
- **D4:** London up-break fades are the primary. At 6 to 12 bets a month the 12-month line is 0.29 to 0.21.
- **CAL:** it follows Baltussen et al.'s published gold result. I expect it to reproduce the effect before costs and fall short after them. It does not use up the pre-2015 hold-out.
- **MM:** US500, GER40, UK100, JP225, gold, silver and platinum, with the day as the unit and a 12-month line of 0.157. Each market's hold-out start is fixed by round 1's rule, from counts and gaps only, before any of its returns are read.

**Still to read before registering:**
- CME's metal settlement times;
- the Tokyo close;
- Baltussen et al.'s exact signal definition;
- Li, Sakkas and Urquhart's market list.

MM also needs your yes to fetch price history for six new markets, later.

**Not reviewed:** the drafts and the additions to 07 and 07b had no skeptical-reviewer pass. Each registration gets one when it becomes real.

Stopped, as you asked.

Next action: reading dev-setup's bench design against 07. You start it when the design exists.
