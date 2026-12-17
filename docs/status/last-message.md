**Your two checks under question 2 both pass.** The detail, with file and line for each claim, is in `docs/status/2026-12-17-pause-checks.md` (`cc71fcb`).
- **Three paused: nothing Saturday's sheet reads changes.**
  - The heartbeat counts active algorithms only, and the two ARB algorithms keep scanning, so its stale count stays 0.
  - `held-by-kill-switch` counts only the kill switch's own pauses.
  - `paused-pairs=` may show a smaller number, which still passes.
- **All five paused: everything you listed stays green.**
  - The heartbeat answers `idle` with `stale_count` 0, so the wrapper pings healthchecks.io.
  - The scan and manage ticks write `cron_idle` rows, and the alpha-decay tick writes on every run. Those are what the dead-man's checks read.
  - `deploy.sh`'s tick check gets its `http=200` answers and `stale_count` 0.
- **The record of 7 November shows the rows the dead-man reads.**
  - Between 12:35 and 13:00 UTC, with nothing active, the database holds a manage-tick `cron_idle` row every five minutes, and scan rows at 12:45 and 13:00. I read these with one read-only query today.
  - No dead-man run fell in that half hour.
  - The heartbeat's `idle` answer and the ping lines are only in the host's log, which I did not read (question 2 below).

**One thing about the two positions.** The manage tick manages only positions whose algorithm is active (`src/lib/scan/manage.ts:196-199`).
- A paused ARB algorithm's position gets no stop, no target and no time exit, so each must stay active until it closes, as you said.
- One automatic path could pause one earlier: the alpha-decay cron, every six hours, pauses an active algorithm whose rolling Sharpe has decayed. An `alpha_decay_pause` row would show it.

**#365 is merged** (`d3b0f36`, 13:48 UTC). CI on `dccb311` had passed.
- `dev` moved, so the window sheet is filled in again (`3ac7db8`): the same expected list, the third command empty, and #342 now seven merges behind.
- The sheet now also says that three of the five may be paused by Saturday, and that nothing it reads changes.

**B4 is being built** in the background, to your rules:
- each value is a field with its source and a verified flag;
- the tests use stated test values;
- there is a gate that refuses unverified fields, and a listing of them for B20;
- no FTMO value goes in.

**0018's changes are written** (`ef3afd4`); they go on with B4 as one unit.
- 0018 is marked active, approved on 17 December.
- **The Makefile exception is written in.** Step 1 now freezes the branch only once a milestone can merge, and milestone 1 merges after Saturday's window, on your word.
- **`make -n` cannot run here.** The frozen guard refuses any flag beside a host target (`.claude/hooks/guard-bash.sh:440-465`).
- **So the closure check now reads every changed Makefile line.** It refuses any line that names a host target, or anything those targets' recipes expand or run on. Those recipes expand only `$(SSH)` and `$$`, so unchanged lines mean unchanged `make -n` output (question 1 below).
- **The branch's one line that named the host targets is fixed.** It had added the bench's targets to the shared `.PHONY` line that lists them; they now have a line of their own. The check refuses `feat/bench` as it is today for exactly that line, and passes the fixed branch.

**Milestone 1's merge of `dev` will conflict in one place.** In `CLAUDE.md`, #365's line 35 and the bench's lines 36-37 are adjacent. Keeping both resolves it, and that resolution gets its one review with the milestone.

READY TO MERGE
- #342 `b29265f`: out of any merge until step 2 of the first full window after the verdict.

BLOCKED ON YOU
1. Will the closure check's reading of the changed Makefile lines stand in for `make -n` in the Makefile exception, since the guard refuses `make -n` beside a host target from any session?
   Recommended: yes. Those recipes expand nothing else, so it proves the same thing. If you want the printout in milestone 1's PR as well, only you can run the seven `make -n` commands, on a checkout of `dev` and one of `feat/bench`.
2. Shall I read the host's `heartbeat.log` for 7 November, 12:35 to 13:00 UTC, to show the `idle` answers and the ping lines? It is one prompted, read-only command.
   Recommended: yes, any time before the last ARB algorithm is paused. The log may have rotated away since then; if so, I say so and the code path stands alone.

Next action: mine.
- When B4 is back, I review it, add `ef3afd4`, run `make check`, and put the unit on `feat/bench`.
- Then milestone 1 is whole: `dev` merged in, the whole-diff review, and the listing on READY TO MERGE, without a freeze.
- Then M2's first unit: the intent and trade-record types, with F8 as the balance at the decision and F9 as R_fill with R_nom beside it.
