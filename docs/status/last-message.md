**B6a is committed (`a82b9ef`, not pushed), and its fresh-context review is running.** Its `make check` passed with exit 0: 187 test files, 4513 passed and 32 expected fail. It adds `src/engine/trades/` (the intents, F1's fill bar, F8's sizing, F9's R_fill and R_nom, F10's time exit, the trade record) and one row in `src/engine/README.md`. It touches no closed file.

Where it reads 07 in a way you may want to see:
- **F3 on the reference:** a bid or ask derived from a mid is rounded against the rule to the price step, so the reference sits on the step.
- **Sizing takes mid series only:** a bid or ask series is refused, since F8's spread comes from the fill half-hour.
- **F10 counts the series' bars, not the grid's slots,** so a weekend counts for nothing. 07 does not say which; B9 is to confirm it with the audit.
- **Exit reasons:** stop, target, time and rule. The halts, a pause that flattens and the end of a run's data are left to the units that settle them.
- **One case it does not refuse:** a long whose stop lies between the bid and the ask sizes to many lots. A test records this; whether to refuse it is a later choice.

None of its test values equals a figure 07 gives for FTMO, or a B18 figure. I checked every number in its files against 07 with my own script. 17:00 New York appears, but only as OANDA's grid boundary, which `bars/` already uses; 07 also names it as FTMO's rollover.

READY TO MERGE
- #342 `b29265f`: out of any merge until step 2 of the first full window after the verdict.

BLOCKED ON YOU
1. Withdrawn: "Will the closure check's reading of the changed Makefile lines stand in for `make -n` in the Makefile exception, since the guard refuses `make -n` beside a host target from any session?"
2. Shall I read the host's `heartbeat.log` for 7 November, 12:35 to 13:00 UTC, to show the `idle` answers and the ping lines? It is one prompted, read-only command.
3. Will the rewritten closure check (`docs/status/tools/five_check.py`, `4cd187a`) stand in for `make -n` in the Makefile exception?
4. Where do the real instrument values live, since none may enter this repository?
5. May B4's test spec hold the three values its types allow only one of, which equal 07's description of FTMO's platform: the platform clock at New York plus seven hours, the rollover at 00:00 platform time, and a point equal to the price step?
6. B4's third review, the last the rules allow, found two Highs in the closure check and none in B4's code: how shall I go on?

Next action: yours, question 6, for B4 and milestone 1. Mine meanwhile: B6a's review, then its fixes.
