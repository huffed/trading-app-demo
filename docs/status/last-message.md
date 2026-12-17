**CI is green on `feat/bench` at `e0ae22a`** (ci and fence).

Still running: the agent fixing B4's code after its first review. It is on its last lint and typecheck pass. Meanwhile I added DEBT row D-56 for the two Lows that wait: the accessors do not check the spec they are given, and the one-value fields are checked only by their types. The row is in B4's worktree, uncommitted. When the agent is back, B4 gets review 2 and is rebased onto `e0ae22a`.

READY TO MERGE
- #342 `b29265f`: out of any merge until step 2 of the first full window after the verdict.

BLOCKED ON YOU
1. Withdrawn: "Will the closure check's reading of the changed Makefile lines stand in for `make -n` in the Makefile exception, since the guard refuses `make -n` beside a host target from any session?"
2. Shall I read the host's `heartbeat.log` for 7 November, 12:35 to 13:00 UTC, to show the `idle` answers and the ping lines? It is one prompted, read-only command.
3. Will the rewritten closure check (`docs/status/tools/five_check.py`, `4cd187a`) stand in for `make -n` in the Makefile exception?
4. Where do the real instrument values live, since none may enter this repository?

Next action: mine.
- B4's code fixes come back, get review 2, and go onto `feat/bench`.
- Then milestone 1's whole-diff review.
