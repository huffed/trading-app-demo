**B4's first review is back: merge after fixes.** It hand-checked B4's session, swap and lot cases and found them right. It found four Highs, all in text, and six Mediums in the code.
- **H1, the stand-in for `make -n` was written as decided.** 0018 now says your condition binds (`make -n` the same for each host target, the PR showing both). The closure check standing in for it is marked proposed, not accepted. Until you accept it, a milestone that changes the `Makefile` does not merge before the pause unless you have run `make -n` on both checkouts.
- **H2, the line check was weaker than 0018 said.** Three changes would have passed it:
  - a conditional around the host targets;
  - a computed target name, `$(K)itch:`;
  - `PATH := …`, which `make -n` would not show either.

  I rewrote the check:
  - each changed line must be a blank, a comment, a `.PHONY` line, a literal rule header naming no host target, or a recipe line under one;
  - so any assignment, directive or conditional is refused;
  - the seven host targets' rules must be the same text before and after.

  It refuses all three and 17 more, and passes the bench's own change: 23 cases, run with `python3`, in `docs/status/tools/makefile_cases.py`, `4cd187a`.
- **H3, a milestone could merge holding units nobody listed.** Now `dev` is merged in at merge time only if the branch is still at the listed head; otherwise the new commits are reviewed and the milestone is listed again.
- **H4, the README put the real FTMO values in `registry.ts`, in this public repository.** I am taking that out: the registry stays empty here, and where the real values live is question 4.
- **The code fixes are running in an agent:**
  - the gate checks every field, only for a registered spec, and only over the run's dates;
  - leverage becomes a dated table (07 R2.9);
  - the swap table gets an end date, so a stale rate is not charged;
  - the rollover weekdays, the naming convention, holidays and "a point is the price step" become fields that B20 lists;
  - the test spec moves to contract 50 and price step 0.05, away from figures 07 gives for FTMO's gold.

  Review 2 follows.
- **Milestone 1 has started:** `dev` is merged into a local copy of the bench (`e0ae22a`). `CLAUDE.md`'s conflict is resolved by keeping dev's line and the bench's two. `make check` and one review of the resolution are running.

READY TO MERGE
- #342 `b29265f`: out of any merge until step 2 of the first full window after the verdict.

BLOCKED ON YOU
1. Withdrawn: "Will the closure check's reading of the changed Makefile lines stand in for `make -n` in the Makefile exception, since the guard refuses `make -n` beside a host target from any session?" B4's review showed that reading weaker than 0018 said, and question 3 replaces it.
2. Shall I read the host's `heartbeat.log` for 7 November, 12:35 to 13:00 UTC, to show the `idle` answers and the ping lines? It is one prompted, read-only command.
3. Will the rewritten closure check (`docs/status/tools/five_check.py`, `4cd187a`) stand in for `make -n` in the Makefile exception?
   Recommended: yes.
   - It refuses every assignment, directive and conditional, and compares the host targets' rules as text. So it catches the review's three cases and a `PATH` change that `make -n` would miss.
   - Without it, milestone 1 waits for the pause, or for you to run `make -n` for each of the seven targets on both checkouts.
4. Where do the real instrument values live, since none may enter this repository?
   Recommended: a private file outside the repository, hashed, read by a loader that checks the hash and runs the registry's checks. It is not needed before the January capture.

Next action: mine.
- B4's code fixes come back, get review 2, and go onto `feat/bench`.
- Then milestone 1's whole-diff review, and the listing on READY TO MERGE with its condition.
