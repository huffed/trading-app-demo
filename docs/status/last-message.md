**D2 is pushed as #368, at `02f4278`.**
- **Its reviews are done.**
- **Its checks passed:**
  - `make check`: 162 files, 3,133 passed, 32 expected fail;
  - the closure check at that head: it touches no file the five execute.
- **Its CI is running.** It is listed once green, out of any merge until question 7, as #367 is.
- **Its PR body is the squash body,** because the branch's commit messages carry superseded counts.
- **D2 and D3 both add DEBT rows in the same place.** Whichever merges second keeps both sides' rows and updates D-65, which names the robustness card D3 deletes. A conflict confined to DEBT rows needs no review.

B6a's last fixes are still being made.

READY TO MERGE
- #342 `b29265f`: out of any merge until step 2 of the first full window after the verdict.
- #367 `9d9fd25`: Phase E D3, first part (the trades, performance and backtest pages and three Reports tabs). Out of any merge until question 7 is answered.

BLOCKED ON YOU
1. Withdrawn: "Will the closure check's reading of the changed Makefile lines stand in for `make -n` in the Makefile exception, since the guard refuses `make -n` beside a host target from any session?"
2. Shall I read the host's `heartbeat.log` for 7 November, 12:35 to 13:00 UTC, to show the `idle` answers and the ping lines? It is one prompted, read-only command.
3. Will the rewritten closure check (`docs/status/tools/five_check.py`, `4cd187a`) stand in for `make -n` in the Makefile exception?
4. Where do the real instrument values live, since none may enter this repository?
5. May B4's test spec hold the three values its types allow only one of, which equal 07's description of FTMO's platform: the platform clock at New York plus seven hours, the rollover at 00:00 platform time, and a point equal to the price step?
6. B4's third review, the last the rules allow, found two Highs in the closure check and none in B4's code: how shall I go on?
7. Did Saturday's window run? `../qt-window`, where its session was to leave the ledger rows, does not exist.
8. The guard refuses removing the five journal and validate files under a `[param]` folder: will you remove them yourself, so D3 can delete the rest of both features?

Next action: yours, questions 6, 7 and 8. Mine meanwhile: #368's CI, B6a's last fixes and their review.
