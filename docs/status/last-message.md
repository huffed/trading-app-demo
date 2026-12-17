**B4's first-review fixes are committed** on `feat/bench-b4`: `b5249a6` (code, README, DEV_SETUP §21, DEBT) and `24558bf` (0018's text). The fix agent's `make check` on its final state passed: 187 test files, 4,579 tests passed and 32 failed as expected.

- **The gate:** it is now `requireVerified(spec, run)`. It checks every field and refuses a spec that is not registered. A verified value holds only on the dates its cover gives, and the accessors refuse a date outside their covers.
- **The test values:** they now equal no figure 07 gives for FTMO. Five fields allow only the model's one value; three of those equal 07's description of the platform, and they are listed as such. I kept the lot step of 0.01 because 07 gives no lot step for FTMO.
- **What waits:** L2 and L3 are in D-56, for the loader of the real values; L5 is in D-57.
- **The grep:** B4's added lines and 0018's contain no B18 reference and none of FTMO's figures.
- **The rebase:** a test merge onto `e0ae22a` shows no conflicts.

`make check` passed on `24558bf`: 187 test files, 4,579 tests passed and 32 failed as expected, lint within budget. Still running: B4's second review in a fresh context. It covers the fixes and the rewritten closure check.

READY TO MERGE
- #342 `b29265f`: out of any merge until step 2 of the first full window after the verdict.

BLOCKED ON YOU
1. Withdrawn: "Will the closure check's reading of the changed Makefile lines stand in for `make -n` in the Makefile exception, since the guard refuses `make -n` beside a host target from any session?"
2. Shall I read the host's `heartbeat.log` for 7 November, 12:35 to 13:00 UTC, to show the `idle` answers and the ping lines? It is one prompted, read-only command.
3. Will the rewritten closure check (`docs/status/tools/five_check.py`, `4cd187a`) stand in for `make -n` in the Makefile exception?
4. Where do the real instrument values live, since none may enter this repository?

Next action: mine.
- B4's second review comes back and its findings are fixed.
- Then B4 is rebased onto `e0ae22a` and pushed to `feat/bench`, and milestone 1's whole-diff review starts.
