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
- **B:** one writer for `feat/bench`, and milestones squash-merged and then recorded with `git merge -s ours`. Decision 0018 will write this down; 0017 stays unused.
- **The audit's split:** B17 goes to the audit. The audit won't read my code until B18 is matched, so B17 and that match follow M2. Research starts in February at the earliest.
- **The earliest in-sample leg:** in practice, at B20. It also waits on four FTMO values nobody can read by script: the lot step, the minimum lot, the triple-swap weekday and the commission basis.

**The bench:**
- B1 is on #366. CI is green there at `8fe990b` (B1, B2, B5).
- B2 had its review and all eight findings are fixed. One I decided myself: the Osaka close stays unverified, because 07 lists it but records no read of it. After two load timeouts in other tests, the full suite passed on B2 rebased onto the scan fix: 170 files, 3,886 tests. **B2 is now on `feat/bench` (`c4caddd`) and pushed to #366.**
- B3's first review found one High: pins holding hold-out or locked-window bars could be written. The fixes are in.
  - The protected periods are one constant, enforced on load and on write. A bar is protected if it opens before 2015, or closes after 12 July 2026 22:00 UTC; by its close, so Sunday's first daily or 4-hour bar, which holds Monday's locked prices, is caught.
  - B3's second review found one more High: raw pins went through no date check. The fix is in, rebased onto `feat/bench`, and all 836 engine and bench tests pass:
    - raw pins are refused outright until B11's store exists;
    - a test fails on any stray file under `data/pins/`;
    - any bar opening at or after the in-sample end is refused whatever its timeframe label.

    **B3's third review found no Critical or High,** so its review cycle is closed. It confirmed that no path writes, registers or reports a protected price. Its one Medium and four Lows are fixed in a last commit, checked by me: raw pins are also refused on reading, and a pin's timeframe label is checked against its bars' spacing. B3 is rebased onto B5 with 1,131 engine and bench tests passing, and the full `make check` is running.
- B5 (bars and the look-ahead trap) had its review: no Critical or High, and the trap and the grid were found correct. Two Mediums: the real-data test read the pins without re-hashing them, and its tests cost avoidable CPU. Nine Lows. All are fixed (`8fe990b`, 1,043 tests). The trap's own proof now has the 23- and 25-hour Saturday bars under it, and a warm-up read is told apart from a peek. The full suite passed (173 files, 4,176 tests). **B5 is now on `feat/bench` (`8fe990b`) and pushed to #366.**
  - 11.5 years of gold data never show a bar near a US clock change, so the grid refuses the repeated 01:00 4-hour bar of a fall-back night rather than guess.
  - Its run timed out my repo-wide import scan once under load, so that scan now has its own 60 s limit and a quick filter (B1, `5690d62`).
- B4 waits for your answer on where its values come from.

**Corrections from earlier today still stand:** the fence has been required since 14 December (#365), and I had first read a stale audit.

READY TO MERGE
- #365 `49c8b4e`: docs only. It records that the fence is required (D-48, DEV_SETUP §12, 0015, `CLAUDE.md`'s line). It had one review; three Mediums and three Lows were found and fixed. Checks are green, and it touches no file the five execute.
- #342 `b29265f`: out of any merge until step 2 of the first full window after the verdict.

BLOCKED ON YOU
1. Where should B4's instrument values come from, now that FTMO's data can't be pinned here?
2. If you choose the audit's watchlist auto-pause to stop new entries, will you have it run only after Saturday's deploy has verified (step 2b), or after the window?
   Recommended: after step 2b on Saturday. Run before it, the window's deploy and its rollback would both fail their check. Until the pause there could then be no deploy, and you would get dead-man pushes and the external alarm.

Next action: mine. B3 joins `feat/bench` after its last commit and the full suite. B4 follows your answer to 1. With B4, milestone 1 is complete, and it merges after the pause.
