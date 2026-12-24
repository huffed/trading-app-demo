# 0018 — The bench reaches `dev` in milestones, from one integration branch

**Date:** 2026-12-16 · **Status:** proposed; active from the merge of the bench's milestone 1, which carries it, by the operator's "merge the queue"; milestone 1 itself merges by the steps below · **Phase:** E, operator decision 2026-12-16 (the bench built "without waiting for me between units"). Amends [0002](0002-one-pr-at-a-time.md) and [0013](0013-working-with-the-operator.md) for the branch `feat/bench` only. 0017 is not used: it was the number of a proposal the operator declined on 2026-12-16.

## Decision

The bench (`src/engine/`, `src/bench/`) is built on one integration branch, `feat/bench`, and reaches `dev` in a few milestone PRs that the operator approves.

**The three conditions, which nothing here loosens:**
- `dev` stays protected (`protect-dev`: PR required, the required checks with the up-to-date rule, linear history);
- nothing deploys from the branch (`scripts/ops/deploy-driver.sh:86,106` refuses a commit not on `origin/dev`);
- no hook or guard changes.

**Units:**
- Each unit is built on its own branch (`feat/bench-bN`), reviewed in a fresh context as code (0013: at most three reviews), and passes `make check`.
- Only then is it rebased onto `feat/bench` and pushed, once CI's attribution check prints nothing for its commits: `git log --format=%B origin/feat/bench..HEAD | grep -niE '^co-authored-by:|^(🤖 )?generated (with|by) \[?claude'`. A rebase that needed a conflict resolved gets one review of the resolution (0013).
- One session writes to `feat/bench`: the tooling session. Other sessions' units, the audit's included, come onto it the same way, through that session.
- A draft PR from `feat/bench` to `dev` stays open. Every push runs CI anyway (`ci.yml` runs on a push to any branch); the PR adds the PR-only jobs and the fence. It is marked ready (`gh pr ready`) only at a milestone.

**A milestone, in order:**
1. **Freeze** `feat/bench`: no unit is pushed until step 6. Units go on in their own branches. Before the five are paused, the freeze begins only once the closure check (below) passes at the branch's head. A milestone given up at any step ends its freeze.
2. **If the branch is behind `dev`,** `origin/dev` is merged into it locally, with `make check` passing, then pushed. It is never rebased, and never updated with `gh pr update-branch`, which would leave the local branch behind. A rebase would rewrite the shared branch and replay units that `dev` holds only as a squash. A merge without conflicts needs green CI only; a resolved conflict gets one review. The head after this step is **H**.
3. **One fresh-context review of the whole milestone diff at H.**
   - Each fix it calls for (a Critical or High, a Medium in scope, a one-line Low) is made as a unit, and the freeze lifts only for those units. Any other Medium or Low goes to `docs/DEBT.md` in such a unit.
   - After a Critical or High is fixed, the review reads the diff since the reviewed head, at most three rounds as in 0013. Otherwise the session stops and asks the operator.
   - A fix moves H, so this step ends with a new H.
4. **The milestone PR is listed** on READY TO MERGE at H, with the closure check's output (below). On "merge the queue":
   - `gh pr ready <n>`; once the checks are green again (`ready_for_review` re-runs the fence), `gh pr merge <n> --squash --match-head-commit <H> --subject "<title> (#<n>)" --body-file <file>`;
   - the body lists only this milestone's units, because the default would list every unit commit since the branch began.
   - If `dev` has moved, for example because an earlier PR in the same queue merged, step 2 runs again and its head is the new H. The closure check runs again at it, and the PR merges at that H once green, as 0013 merges a PR rebased onto `dev`; a merge that needed a conflict resolved leaves the list until its review.
   - If the head has moved any other way, `--match-head-commit` refuses: the added commits are reviewed and the PR is listed again.
5. **Take in the squash:**
   - `git fetch origin`, then `S=$(gh pr view <n> --json mergeCommit --jq .mergeCommit.oid)` and `H=$(gh pr view <n> --json headRefOid --jq .headRefOid)`;
   - on a checkout where `HEAD` equals `origin/feat/bench` equals H, run `git diff --quiet S HEAD`: exit 0 means the trees are equal, 1 that they differ, and any other exit is an error to report, not a difference;
   - if the trees are equal, `git merge --no-edit S`, then push. Equal trees make that merge clean, its tree H's, and S becomes the branch's merge base with `dev`. So later diffs, the fence's file list and the added-file lint see only new work, and no add/add conflict can arise.
   - If the trees differ, nothing is merged: the freeze holds and the session reports to the operator.
6. **The freeze lifts,** and a new draft PR opens for the next milestone.

**Before the five are paused,** no milestone merges if it touches a file the five execute (the operator's plain rule of 2026-12-16). The closed set is the one the closure check computes, wider than VERDICT §7's closed list (the audit's branch `review/skeptical-audit-2026-10`, commit `f6fd2c0`, `review/VERDICT.md:373-394`): that list, the code the installed jobs, the live routes and the kill switch's route import, the scripts `ops/crontab` runs, what the build and the deploy run on, and the kill switch's scripts with the `Makefile` whose host targets run them. Each milestone PR shows the check's output: `python3 -I ~/Documents/trading-app/wt/tools/five_check.py <worktree at H> origin/dev <reference worktree at dev>` on the workstation. A copy is on the status branch, `docs/status/tools/five_check.py`, at `50b4c58`.

## Why

Decision 0002 prevents the add/add state that squash-merging the base of a stack creates (#293). The operator asked for the bench to be built without waiting between units, so units must build on units that are not yet on `dev`. Merging each squash back once its tree is shown equal gives the branch the squash as an ancestor, so that state cannot arise. Where the trees differ, nothing is merged and the operator is told.

## Alternatives considered

- **Each unit as its own PR to `dev`, one at a time (0002 as written):** rejected by the operator's request.
- **Rebase `feat/bench` onto `dev` after each milestone:** rejected. It needs a force-push of a shared branch, and conflicts in every unit commit already squashed.
- **`git merge -s ours S`:** rejected. It keeps the local tree even where it differs from S.
- **A milestone branch per milestone:** workable, but it needs a re-cut after each squash.

## Consequences

- **The rules bent, for `feat/bench` only:**
  - CLAUDE.md's "PRs under ~500 lines" and "one concern per PR": a milestone is one stage of the bench, a few thousand lines; the units' own reviews and the milestone review replace the small PR;
  - 0002's "each merges before the next opens";
  - 0013's `gh pr update-branch --rebase`, replaced by a local merge of `dev`.
- **The commit list grows:** later milestones' commit lists, and the attribution and secret scans over them, keep covering every unit commit since the branch began. So an attribution line in any unit commit would fail every later milestone. The hooks refuse such lines at commit time.
- **Until this merges,** `dev`'s index ends at 0016. A PR to `dev` that needs a decision number takes 0019.
- **Where the rule lives:** this file; CLAUDE.md's Git section and its merge rule; `docs/DEV_SETUP.md` §15 and §21; the Status lines of 0002 and 0013.

## Evidence

- The operator's message of 16 December, "The calendar, and a split with the audit".
- The Phase E revision on the status branch (`docs/status/2026-12-16-p3-revision.md`, `50b4c58`), whose two reviews checked an earlier form of the milestone mechanics, a `git merge -s ours` of each squash, against `protect-dev`.
- This file's two reviews: the first replaced `-s ours` with a merge after an equal-tree check and pinned H and S; the second set H again when `dev` moves during a queue, moved the closure check before the freeze, and gave the milestone review's Mediums and Lows a route.
- The repository's `delete_branch_on_merge` is off (`gh api repos/huffed/trading-app-demo`, read 2026-12-16), so the squash does not delete `feat/bench`.
