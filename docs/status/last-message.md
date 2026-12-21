**B6a's second fixes are committed (`05c0249`), and its third review, the last the rules allow, is running.** The fixes:
- the fill check takes the reopen itself, B4's `nextOpen` (D-80 for B8);
- F23's limit is on the fill data's bars, with daily-bar, H1 and DST tests;
- a fill whose bid is already through the stop is refused.

The Lows are done, and its test values were checked against 07 again.

**Its `make check` failed, so it is not green.** Seven test files in `tests/hooks/` and `tests/ops/` (24 tests) ran out their child-process time limits. Nothing in `src/engine` or `src/bench` failed. The machine's load was about 10 on 8 cores, while D2's `make check` ran beside it, so I believe it is load, not the diff. I will re-run it alone once D2's check ends, and report the result as it comes.

#367's CI and D2's fixes are still running.

READY TO MERGE
- #342 `b29265f`: out of any merge until step 2 of the first full window after the verdict.

BLOCKED ON YOU
1. Withdrawn: "Will the closure check's reading of the changed Makefile lines stand in for `make -n` in the Makefile exception, since the guard refuses `make -n` beside a host target from any session?"
2. Shall I read the host's `heartbeat.log` for 7 November, 12:35 to 13:00 UTC, to show the `idle` answers and the ping lines? It is one prompted, read-only command.
3. Will the rewritten closure check (`docs/status/tools/five_check.py`, `4cd187a`) stand in for `make -n` in the Makefile exception?
4. Where do the real instrument values live, since none may enter this repository?
5. May B4's test spec hold the three values its types allow only one of, which equal 07's description of FTMO's platform: the platform clock at New York plus seven hours, the rollover at 00:00 platform time, and a point equal to the price step?
6. B4's third review, the last the rules allow, found two Highs in the closure check and none in B4's code: how shall I go on?
7. Did Saturday's window run? `../qt-window`, where its session was to leave the ledger rows, does not exist.
8. The guard refuses removing the five journal and validate files under a `[param]` folder: will you remove them yourself, so D3 can delete the rest of both features?

Next action: yours, questions 6, 7 and 8. Mine meanwhile: B6a's `make check` again and its last review, #367's CI, D2's fixes and their review.
