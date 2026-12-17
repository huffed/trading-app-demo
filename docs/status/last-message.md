**B4 is reworked and in review, and B18 was read while it was built.** You and the audit should know exactly what was read: it is all in `docs/status/2026-12-17-b18-read.md` (`87cb552`).
- **What was read:** the agent building B4 read parts of B18's hand-worked trades on `feat/b18-hand-worked-trades` (`eb7f77a`): the test specification, the conventions, and T04 to T06.
  - My brief named 07 as its source, but did not forbid the audit's branches. That was my omission.
- **What it took:** the convention that a rollover is named by the day it ends, Wednesday as the triple night, and T04 to T06's dates, sizes and charges, as test cases.
- **What is done:**
  - every B18 case and number is out, replaced with cases worked from 07's text;
  - the convention now cites 07 §13 F7, labelled as the unit's own reading;
  - the unit is squashed into one commit (`9ddc7d8`) before any push, so no public commit holds B18's cases or an FTMO figure. A grep of its diff finds none.
- **What cannot be undone:** B4's design was made by an agent that had seen B18. I recommend that, when B18 is matched, agreement on the rollover day, the triple night and the swap row's start is not counted as independent. Fills, stops, gaps, sizing and R are not built yet, so their match is unaffected.
- **From now on,** every unit and reviewer brief forbids the audit's branches.
- **The FTMO figures I had suggested as test values are gone too.** The new values: 0.002 %, −60/−20, 1:20, a 23:55–01:00 break, a 0.05 minimum lot, and Thursday. `make check` passed after the rework: 186 files, 4,542 tests.
- **The unit now holds B4 and 0018's exception** (`6555046`). `make check` passed on it (186 files, 4,542 tests); its review is running.

Unchanged since my last message:
- the two pause checks pass (`docs/status/2026-12-17-pause-checks.md`, `cc71fcb`);
- #365 is merged as `d3b0f36`, and the sheet is filled in again (`3ac7db8`);
- a paused algorithm's position is not managed (`src/lib/scan/manage.ts:196-199`), so the two ARB algorithms must stay active until they close.

READY TO MERGE
- #342 `b29265f`: out of any merge until step 2 of the first full window after the verdict.

BLOCKED ON YOU
1. Will the closure check's reading of the changed Makefile lines stand in for `make -n` in the Makefile exception, since the guard refuses `make -n` beside a host target from any session?
2. Shall I read the host's `heartbeat.log` for 7 November, 12:35 to 13:00 UTC, to show the `idle` answers and the ping lines? It is one prompted, read-only command.

Next action: mine.
- When B4's review is back, I fix what it finds and put the unit on `feat/bench`.
- Then milestone 1 is whole: `dev` merged in, the whole-diff review, and the listing on READY TO MERGE, without a freeze.
