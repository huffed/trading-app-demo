**B6a's review of `428971f` found nothing above a Low, so its reviews end here.** It confirmed that the narrowed catches return every refusal the grid throws on purpose and rethrow every environment fault, and it listed each throw and which way it goes.

Its four Lows are fixed in `d2e15a1` as one-line changes, with no further review:
- **A citation of mine corrected:** the logged-not-raised class is D-04, not D-02. I had written D-02 in the brief.
- the doc claim is narrowed to a missing zone or a dropped part;
- a grid test pins the `grid: ` prefix the catch relies on;
- one sentence in `time-exit.ts` says "need not be".

The engine and bench tests pass (1571), and the final `make check` is running.

**Where B6a goes:** `feat/bench` is still at `e0ae22a`, so B6a sits directly on it. I am holding it off `feat/bench` until milestone 1's head is settled. Pushed now, it would join milestone 1, whose review and listing would then have to cover an M2 unit. It waits on its own branch, which loses no work. If you would rather it land now, say so.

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

Next action: yours, questions 6, 7 and 8. Mine meanwhile: B6a's final `make check`, then the branch pushed (not `feat/bench`); then M2's next unit.
