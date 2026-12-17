**B4 is built, and I have sent it back before review for two fixes.** It is three commits on `feat/bench-b4`, and `make check` passed: 186 files, 4,540 tests.
- **It had read B18.** Its tests quoted three lot sizes and one case from B18's hand-worked trades. Those numbers are not in 07, so they came from the audit's B18 branch. B18 is the audit's independent check of this code, and that check is only worth something if the code was not written from it.
  - The fix: every B18 reference and number comes out, and is replaced with cases worked by hand from 07's text.
  - The agent will list exactly what it read, so I can tell you and the audit.
- **Its test values were FTMO's numbers, and that was my mistake.** My brief suggested the values 07 records as FTMO's: −85/−27 swap, 0.0014 % commission, 1:15, and the 23:50–01:05 break. Labelled "test values" or not, that is FTMO's data in a public repository.
  - The fix: every such value is replaced with one nobody could mistake for FTMO's (0.002 %, −60/−20, 1:20, a 23:55–01:00 break, a 0.05 minimum lot, Thursday). Every expected value is re-derived from them.
  - Contract size 100, price step 0.01 and point value 1 stay: they are generic conventions, not readings.
- **What B4 is otherwise:**
  - each field carries its source and a verified flag;
  - a gate refuses unverified fields, and will also refuse a malformed spec first;
  - a listing gives the unverified fields for B20;
  - the venue's breaks, weekend and holidays are checked across 2007 to 2027 under three host zones;
  - the swap rollover, with the triple night;
  - lots rounded down to the step, with a size below the minimum skipped;
  - an empty registry of real specs, waiting for January's capture.
- After the rework: a fresh-context review, then `ef3afd4` (0018's exception) joins it, `make check` runs, and the unit goes on `feat/bench`.

Everything else in my last message stands:
- the two pause checks pass (`docs/status/2026-12-17-pause-checks.md`, `cc71fcb`);
- #365 is merged as `d3b0f36`, and the sheet is filled in again (`3ac7db8`);
- a paused algorithm's position is not managed (`src/lib/scan/manage.ts:196-199`), so the two ARB algorithms must stay active until they close.

READY TO MERGE
- #342 `b29265f`: out of any merge until step 2 of the first full window after the verdict.

BLOCKED ON YOU
1. Will the closure check's reading of the changed Makefile lines stand in for `make -n` in the Makefile exception, since the guard refuses `make -n` beside a host target from any session?
2. Shall I read the host's `heartbeat.log` for 7 November, 12:35 to 13:00 UTC, to show the `idle` answers and the ping lines? It is one prompted, read-only command.

Next action: mine.
- B4's rework is running.
- Then its review, and the unit with 0018's exception goes on `feat/bench`.
- Then milestone 1 is whole: `dev` merged in, the whole-diff review, and the listing on READY TO MERGE, without a freeze.
