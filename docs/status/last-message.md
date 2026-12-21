**B6a's third-review fixes are committed (`85632f7`), and their one review is running.**
- **The at-reopen fill takes the one instant F23 gives on its fill data,** and the fixtures moved to those instants.
- **A daily rule filling inside the next day's break** is recorded as a passing test, as D-80's check for B8, and as a question for the audit.
- **`acrossSpread`** has off-step tests that the review's mutation now fails.
- **The Lows are fixed:** DST tests on daily and H1 rules, and grid throws returned as refusals.
- **Checks:** `make check` passed (188 files, 4695 passed, 32 expected fail), and the test values were checked against 07 again.
- **A coincidence, disclosed:** two H1 grid opens in the tests fall on Prague midnight, which 07 gives as FTMO's day boundary. They are the grid's bar opens, not chosen values, and no test names that time.

READY TO MERGE
- #342 `b29265f`: out of any merge until step 2 of the first full window after the verdict.
- #367 `9d9fd25`: Phase E D3, first part (the trades, performance and backtest pages and three Reports tabs). Out of any merge until question 7 is answered.
- #368 `02f4278`: Phase E D2 (41 superseded research scripts, their two runners and 10 results files). Out of any merge until question 7 is answered.

BLOCKED ON YOU
1. Withdrawn: "Will the closure check's reading of the changed Makefile lines stand in for `make -n` in the Makefile exception, since the guard refuses `make -n` beside a host target from any session?"
2. Shall I read the host's `heartbeat.log` for 7 November, 12:35 to 13:00 UTC, to show the `idle` answers and the ping lines? It is one prompted, read-only command.
3. Will the rewritten closure check (`docs/status/tools/five_check.py`, `4cd187a`) stand in for `make -n` in the Makefile exception?
4. Where do the real instrument values live, since none may enter this repository?
5. May B4's test spec hold the three values its types allow only one of, which equal 07's description of FTMO's platform: the platform clock at New York plus seven hours, the rollover at 00:00 platform time, and a point equal to the price step?
6. B4's third review, the last the rules allow, found two Highs in the closure check and none in B4's code: how shall I go on?
7. Did Saturday's window run? `../qt-window`, where its session was to leave the ledger rows, does not exist.
8. The guard refuses removing the five journal and validate files under a `[param]` folder: will you remove them yourself, so D3 can delete the rest of both features?

Next action: yours, questions 6, 7 and 8. Mine meanwhile: B6a's review of `85632f7`; then, if it is clean, B6a is rebased onto `feat/bench` and pushed.
