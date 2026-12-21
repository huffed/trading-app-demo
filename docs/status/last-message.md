**B6a's third review, the last the rules allow, found no Critical or High,** so B6a's review cap ends clean.

It found three Mediums. Under 0013 they are fixed, and that edit gets one review of its diff:
- **A fill at the reopen** is accepted anywhere up to F23's limit, where the fill data gives exactly one instant. It becomes exact, and the fixtures move to the instants their data gives.
- **A daily rule on daily fill data** still fills inside the next day's break. Refusing that needs the calendar, so D-80 gains the check for B8, and the clash between F23 and R2.5 on daily data goes to the audit as a question.
- **The spread rounding at the fill** has no test that moves a price. Off-step cases are added for both sides.

The one-line Lows are fixed, and the DST tests are extended to daily and H1 rules.

The fixes start once B6a's `make check` re-run, which is running alone on the same worktree, ends, so that no edit lands under it.

D2's review is still running.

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

Next action: yours, questions 6, 7 and 8. Mine meanwhile: B6a's `make check`, then its last fixes and their review; D2's review.
