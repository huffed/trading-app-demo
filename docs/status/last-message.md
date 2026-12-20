**B6a's first review found no Critical or High.** It found three Mediums, which are being fixed now on top of `a82b9ef`:
- **A fill's timing is labelled by the caller and never checked.** A fill three hours late on a Wednesday, and one inside the weekend, both pass. The fix makes the closure an input; a fill at the reopen must follow it, as F23 says.
- **A target on the wrong side of the fill is booked as a "target" exit at a loss.** The fix refuses it at the decision and in the record. An entry that gaps past its stop or target goes to the audit as a question 07 does not settle.
- **Sizing accepts a stop inside the spread.** One test case sizes at 96 lots and loses 8R at once. The fix refuses a long's stop at or above the bid (and the mirror for a short).

Of the eight Lows, five are one-line fixes. Two go to DEBT: exit timing is not checked against the grid, and the record copies whole objects. Two more DEBT rows come from the builder: a duplicated rounding helper and a repeated test helper. The fixes get one review of their diff.

READY TO MERGE
- #342 `b29265f`: out of any merge until step 2 of the first full window after the verdict.

BLOCKED ON YOU
1. Withdrawn: "Will the closure check's reading of the changed Makefile lines stand in for `make -n` in the Makefile exception, since the guard refuses `make -n` beside a host target from any session?"
2. Shall I read the host's `heartbeat.log` for 7 November, 12:35 to 13:00 UTC, to show the `idle` answers and the ping lines? It is one prompted, read-only command.
3. Will the rewritten closure check (`docs/status/tools/five_check.py`, `4cd187a`) stand in for `make -n` in the Makefile exception?
4. Where do the real instrument values live, since none may enter this repository?
5. May B4's test spec hold the three values its types allow only one of, which equal 07's description of FTMO's platform: the platform clock at New York plus seven hours, the rollover at 00:00 platform time, and a point equal to the price step?
6. B4's third review, the last the rules allow, found two Highs in the closure check and none in B4's code: how shall I go on?

Next action: yours, question 6, for B4 and milestone 1. Mine meanwhile: B6a's fixes, then one review of their diff.
