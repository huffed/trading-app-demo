Nothing in this message needs your answer yet. The decisions come in the next one, once the reviews of the proposals are back.

All four items are pushed; the detail is in the files named.
- **Proposal 1, the fence and the landing:** `docs/status/2026-12-15-p1-fence-and-landing.md` (`de1c79b`). The closed set is computed rather than guessed. TypeScript's own resolution, from the 14 entry points the installed jobs, the kill switch and the two server actions reach, gives 165 files. 19 of them are not on `live-paths.txt`, and three of those the verdict does not name: `get-authed-user.ts`, `utils/pnl.ts` and `validators/trade.ts`. The pause is a ledger row with a fixed marker, which CI reads from `dev`. The order is: the fence PR, then the verdict alone, then the audit's text.
  - **One disagreement:** `review/results/r1-t0-trades.csv` lists the 638 hold-out trades with their prices, and the hold-out manifest carries prices too. So results and data stay on the branch until the protected store exists (07 R4.3). The reports are clean by my check.
- **Proposal 2, the quote logger:** `2026-12-15-p2-quote-logger.md` (`ad9a6a0`).
  - It calls FTMO's public symbols data once every 5 minutes, 288 requests a day, saving each reply raw.
  - It runs on a host timer, outside the crontab the fence closes, with no database and no engine code.
  - It needs its own short window after Saturday's, because the plan holds `ops/` PRs until a window is over.
  - Dukascopy's tick history can give an interim spread table meanwhile, with no window.
- **Proposal 3, Phase E re-planned:** `2026-12-15-p3-phase-e-replan.md` (`98c73ed`).
  - **Deleting first:** whatever nothing running reaches goes at once, about 25,000 lines. What the five execute goes all together when the old engine retires.
  - **The bench** is about 22 PRs in new paths. Research starts when `make bench-accept` is green.
  - **The pause** falls at the live adapter's first migration, because migrations are closed.
  - **The scheduler** is a tick process on a timer, not a route, which ends D-50 by design.
- **Item 4, the `ftmo-rules` skill:** #364 (`2a2895d`, green). It fixes the three statements 07a lists, and the payout timing, which 07a's table also marks as out of date. Its one review is running.
- **From my message that did not reach you:**
  - The sheet now says the window's session writes the ledger rows `make deploy` does not.
  - My D-35 proposal was wrong: GitHub's renderer shows D-35 whole. Only D-47 loses cells, so its escape goes in the `/price` follow-up PR, which edits D-47 anyway, rather than in the ledger PR.

READY TO MERGE
- #342 `b29265f`: out of any merge until step 2 of the first full window after the verdict.

Next action: mine. I fold in the three reviews (proposal 1; proposals 2 and 3; #364) and push again. At 20:07 UTC I run the `/price` read, and the optional `manage.log` read for D-50; each asks for your approval.
