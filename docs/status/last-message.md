**B4's second review found one High, in the closure check, not in B4's code.** The rewritten Makefile check passed make directives written to look like rule headers: `export : X` with a line under it that make reads as `override SSH := …`, `sinclude : x.mk`, `ifdef :` around the host targets, and `unexport : REF`. It also passed a backslash before a carriage return. With any of these, `make kill-switch` could stop reaching the host. Your `make -n` would have shown the first three. The stand-in was never accepted, so nothing relied on it.

- **The check, fixed** (status branch `9859e1d`, identical to the workstation copy):
  - a line whose first word make reads as a directive or modifier is refused, even with a colon after it;
  - such a line owns no recipe line;
  - control characters other than tab are refused;
  - all 39 cases pass, 16 of them new;
  - until you accept the stand-in, a changed Makefile stays closed and the check exits 1 (review 2's first Medium). The commit message says 17 new cases and 40 in all; it is 16 and 39.
- **The test values** (the other Medium):
  - the lot step is now 0.02 and the minimum 0.06, since 0.01 appears in 07 as FTMO's price step;
  - the test spec and README no longer restate 07's FTMO model;
  - the three values the model's types force go to you as question 5.
- **The Lows:**
  - a holiday may start the evening before the holiday list's cover begins;
  - `closureAt`'s ends past a cover are documented;
  - D-56 is corrected;
  - in 0018, `dev` is merged in during a queue only when the local branch and `origin/feat/bench` are both at the listed H, and the Status line names what B4's reviews added after your approval.
- **Commits:** `f116cbe` and `49c8ef1` on `feat/bench-b4`. The instruments tests pass (313), with strict lint and prettier clean. The grep finds no B18 reference or FTMO figure.

`make check` passed on `49c8ef1`: 187 test files, 4,581 tests passed and 32 failed as expected, lint within budget. Running now: B4's third review. It is the last one the rules allow: if it finds a Critical or High, I stop and ask you. If it is clean, B4 goes onto `feat/bench`. Two of the three forced values, the platform clock and the rollover time, are already public on that branch through B2's clocks and B5's 17:00 grid.

READY TO MERGE
- #342 `b29265f`: out of any merge until step 2 of the first full window after the verdict.

BLOCKED ON YOU
1. Withdrawn: "Will the closure check's reading of the changed Makefile lines stand in for `make -n` in the Makefile exception, since the guard refuses `make -n` beside a host target from any session?"
2. Shall I read the host's `heartbeat.log` for 7 November, 12:35 to 13:00 UTC, to show the `idle` answers and the ping lines? It is one prompted, read-only command.
3. Will the rewritten closure check (`docs/status/tools/five_check.py`, `4cd187a`) stand in for `make -n` in the Makefile exception?
   Now at `9859e1d`, after B4's second review. Recommended: yes, once B4's third review finds no Critical or High in it.
4. Where do the real instrument values live, since none may enter this repository?
5. May B4's test spec hold the three values its types allow only one of, which equal 07's description of FTMO's platform: the platform clock at New York plus seven hours, the rollover at 00:00 platform time, and a point equal to the price step?
   Recommended: yes, as the model's constants. Changing them would mean widening the types for a test alone, and the first two are already on `feat/bench` through B2 and B5.

Next action: mine.
- B4's third review comes back.
- If it is clean, B4 is rebased onto `e0ae22a` and pushed to `feat/bench`, and milestone 1's whole-diff review starts.
