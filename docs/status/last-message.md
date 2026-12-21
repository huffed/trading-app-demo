**D3's docs fixes are committed (`21c037d`), and their one review is running.** All seven of the first review's findings are fixed by replacing lines in place, none moved. The changes:
- the duplicate counts: `fmtCurrency` 4 → 1, `StatCard` 4 → 2;
- an unused chart library, and the chart code that only the deleted backtest page reached, are recorded in D-64;
- the DEBT rows name the plan's steps;
- PROJECT_CONTEXT's two false lines are corrected;
- the CSV parser stays under D-10's "keep".

Also still running: B6a's fix review and the D2 build.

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

Next action: yours, questions 6, 7 and 8. Mine meanwhile: the D3 and B6a reviews, then D2.
