**Decision 0018 is on `feat/bench`** (`df65f7f`, CI green). Its second review found no Critical or High. It found four Mediums, all now fixed:
- **H moves with `dev`:** if `dev` moves while the queue is being merged, the milestone PR's head is set again. A merge ahead of it in the same queue no longer sends it back for a new review.
- **The closure check runs before the freeze, until the pause.** Milestone 1 touches the Makefile, so it won't start a freeze it cannot finish.
- **The milestone review's findings have a route:** its Mediums and Lows go on as units, or to `docs/DEBT.md`.
- **The index row no longer says `-s ours`.**

The Lows are fixed too: a fetch before reading the squash, ` (#n)` kept in the squash subject, a wait for green after `gh pr ready`, and the attribution check before a unit goes on. Milestone 1's whole-diff review reads these fixes again.

**Three more units for milestone 1, none needing anything from you:**
- **The grid test now reads gold's pins through B3's registry,** which checks every byte, instead of through its own loader.
  - Its review found nothing Critical, High or Medium.
  - `make check` passed: 180 files, 4,264 tests.
  - It is on `feat/bench` at `1a25899`.
- **D-54's items (2) and (4):**
  - The strict-flags test now fails if either strict tsconfig misses a file, or if `make` or CI stops running the strict steps.
  - DEV_SETUP §7, §11 and §21 name those steps.
  - Item (3) is withdrawn: a reviewer can run `make typecheck`, which includes the bench's strict step. The first review checked this, and I confirmed it in the allowlist.
  - Its review found no Critical or High, and one Medium, now fixed: the test matched `make check`'s line as text, so `lint-shell` stood in for `lint`. It now reads the prerequisites as words, and I ran the review's three sample lines through the new parse: only the real line passes.
  - Four one-line Lows are fixed. `make check` passed after the fixes (180 files, 4,267 tests), and the unit is on `feat/bench` at `2ece540`. The closure check there still shows only the Makefile, and #366's body is updated.
- **D-54 (5),** the review's longer Low:
  - The CI check found the two lines anywhere in `ci.yml`, not in the required job, and could not see a `continue-on-error`.
  - It now reads the required job's text, needs both steps in it, and refuses `continue-on-error`, `if:`, `MAKEFLAGS` and a `PNPM` override.
  - I ran those checks on the real file and on six broken copies; only the real file passed.
  - `make check` passed on `155f5bd` (180 files, 4,268 tests). Its review is running.

`dev` is unchanged at `4b9a6bd`, so the window sheet stands. The audit has not moved since `f6fd2c0`.

READY TO MERGE
- #365 `49c8b4e`: docs only. It records that the fence is required (D-48, DEV_SETUP §12, 0015, `CLAUDE.md`'s line). It had one review; three Mediums and three Lows were found and fixed. Checks are green, the PR is up to date with `dev`, and it touches no file the five execute.
- #342 `b29265f`: out of any merge until step 2 of the first full window after the verdict.

BLOCKED ON YOU
1. Where should B4's instrument values come from, now that FTMO's data can't be pinned here?
2. If you choose the audit's watchlist auto-pause to stop new entries, will you have it run only after Saturday's deploy has verified (step 2b), or after the window?

Next action: mine, then yours.
- **Mine:** when D-54 (5)'s review is back, I fix what it finds, put the unit on `feat/bench`, and update #366.
- **Yours:** B4, the last unit of milestone 1, starts from your answer to question 1. M2's first unit, the intent and trade-record types, waits for your choices on F8 and F9 (the audit's question 3).
