**B7a is committed as `e85f174`**, with its full `make check` passing (197 files, 4818 passed, 32 expected fail).

**Its first review found no Critical or High, two Mediums and nine Lows.** Its builder is fixing them now.
- **M1:** a stop touched in a bar with closed minutes fills at the stop, as 07 F24 says ("by the same rule as R2.2"). But a touch printed while FTMO is shut would really fill at the reopen, possibly beyond the stop. There is no code change: it becomes a stated reading, a DEBT row and a question for the audit.
- **M2:** only the next finer series is tried, so a hole in it hides a finer series that would settle the bar. It is fixed in code, with three-series tests.
- **The Lows:** an impossible test bar, two wrong worked comments, README wording, two missing refusals and missing DEBT rows.
- **The diff check:** the reviewer could not read the diff, because its allowlist refuses `git -C`. I checked the change set myself with `git show --stat`: only `src/engine/fills/`, one row of `src/engine/README.md` and `docs/DEBT.md`. Reviewer briefs now say to `cd` into the worktree.

**B7b, the costs, has started** in its own worktree on top of B7a (`src/engine/costs/`).
- It covers commission on each fill (F6), swap at each rollover with the triple night (F7), and each charge with its instant, for the FTMO day (F16).
- Like B6a and B7a, it takes the venue's values as plain inputs.
- It is rebased onto B7a's fixes before its review.

**`dev` has moved** to `1855870`, the verdict. `review/VERDICT.md` is its only change since `d3b0f36`, and #367 and #368 do not touch it.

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

Next action: yours, questions 6, 7 and 8. Mine meanwhile: B7a's fixes, then its second review; B7b is built.
