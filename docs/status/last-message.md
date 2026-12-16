**Before you answer the audit's question 1, on how to stop the five's new entries:** its recommended option, auto-pausing their five watchlist rows, makes every deploy fail its check until the pause, Saturday's included.
- The scan then returns before it records the scan time (`src/lib/scan/engine.ts:86`).
- About 90 minutes later the heartbeat counts the five as stale. It then holds back the healthchecks.io ping, so the external alarm fires, and `make deploy` cannot verify, because it needs `"stale_count":0` (`scripts/ops/deploy.sh:147,156`). The rollback, being a deploy, fails the same way.
- I checked this chain in the code myself.
- The window sheet's step 1 now stops the window if the heartbeat shows any other count (`878e11f`).

**Proposal 3's revision is pushed:** `docs/status/2026-12-16-p3-revision.md` (`50b4c58`). It is read at the audit's `f6fd2c0` and has had both its reviews; everything they found is fixed.
- **L, the landing:** after the pause. The audit reads it the same way.
- **D, the deletions,** in dependency order, each step with what it needs from you:
  - D1 to D3 after the window;
  - a liveness change before the crontab change, so deploys don't break when the ticks retire;
  - what the kill switch reaches stays until V5;
  - the brokers stay Later.
- **B:** one writer for `feat/bench`. Milestones are squash-merged, and the squash is then merged back into the branch once `git diff` shows the trees equal. Decision 0018 writes this down; 0017 stays unused.
- **The audit's split:** B17 goes to the audit. The audit won't read my code until B18 is matched, so B17 and that match follow M2. Research starts in February at the earliest.
- **The earliest in-sample leg:** in practice, at B20. It also waits on four FTMO values nobody can read by script: the lot step, the minimum lot, the triple-swap weekday and the commission basis.

**The bench: four of milestone 1's five units are on `feat/bench` (#366, at `8a4778c`).** Each was reviewed in a fresh context, fixed, and passed `make check` or the full suite before it went on.
- **B1:** the skeleton. Strict tsconfigs, the import boundary, wall times in named zones, and the bar types.
- **B2:** the three clocks, every DST change from 2007 to 2027, and the named exchange times.
  - A time not read from its exchange is refused unless the caller asks for it.
  - The Osaka close stays unverified, my call: 07 lists it but records no read.
- **B3:** pins and the data-quality report. It took three reviews, two of which found a High.
  - **No hold-out or locked-window bar can now enter the repository.** A bar is refused if it opens before 2015 or closes after 12 July 2026 22:00 UTC. For gold, any bar from the in-sample end on is refused whatever its label, and raw pins are neither written nor read until B11's store exists.
  - The third review found no Critical or High.
- **B5:** the venue's grid and the look-ahead trap.
  - In 11.5 years of gold data no bar falls near a US clock change, so the grid refuses the repeated 01:00 of a fall-back night rather than guess.
- **Full-suite timeouts:** the full suite timed out twice under load in tests that don't belong to the bench. My own import scan now has its own limit; the shell-spawning fence test passed on every later run.
- **The plain rule:** the branch touches one closed file, the Makefile, so milestone 1 merges only after the pause.
- **B4 waits** for your answer to question 1 below.

**Corrections from earlier today still stand:** the fence has been required since 14 December (#365), and I had first read a stale audit.

READY TO MERGE
- #365 `49c8b4e`: docs only. It records that the fence is required (D-48, DEV_SETUP §12, 0015, `CLAUDE.md`'s line). It had one review; three Mediums and three Lows were found and fixed. Checks are green, and it touches no file the five execute.
- #342 `b29265f`: out of any merge until step 2 of the first full window after the verdict.

BLOCKED ON YOU
1. Where should B4's instrument values come from, now that FTMO's data can't be pinned here?
2. If you choose the audit's watchlist auto-pause to stop new entries, will you have it run only after Saturday's deploy has verified (step 2b), or after the window?

Next action: mine, then yours.
- **Mine:** decision 0018, the record of the milestone shape that milestone 1 carries.
  - Its first review found no Critical or High; the four Mediums are fixed (`7ac75dd`).
  - H and S are now pinned to exact commands, and a plain merge replaces `-s ours`. The merge rule in CLAUDE.md, and decisions 0002 and 0013, are amended for `feat/bench`.
  - The fix diff is in its review. 0018 joins `feat/bench` after that.
- **CI on #366:** one run was red only because CI's download of actionlint failed; the push run passed. I re-ran the failed job.
- **Yours:** after that, B4, the last unit of milestone 1, starts from your answer to question 1. M2's first unit, the intent and trade-record types, waits for your choices on F8 and F9 (the audit's question 3).
