# 0018 — The bench reaches `dev` in milestones, from one integration branch

**Date:** 2026-12-16 · **Status:** proposed with the bench's milestone 1; active when the operator merges it · **Phase:** E, operator decision 2026-12-16 (the bench built "without waiting for me between units"). Amends [0002](0002-one-pr-at-a-time.md) and [0013](0013-working-with-the-operator.md) for the branch `feat/bench` only. 0017 is unused: it was the number of a proposal the operator declined on 2026-12-16.

## Decision

The bench (`src/engine/`, `src/bench/`) is built on one integration branch, `feat/bench`, and reaches `dev` in a few milestone PRs that the operator approves.

**The three conditions, which nothing here loosens:**
- `dev` stays protected (`protect-dev`: PR required, the required checks, linear history);
- nothing deploys from the branch (`scripts/ops/deploy-driver.sh` refuses a commit not on `origin/dev`);
- no hook or guard changes.

**Units:**
- Each unit is built on its own branch (`feat/bench-bN`), reviewed in a fresh context as a PR would be (0013: at most three reviews for code), and passes `make check` or the full test suite.
- Only then is it rebased onto `feat/bench` and pushed.
- One session writes to `feat/bench`, the tooling session. Other sessions' units, the audit's included, come onto it the same way, through that session.
- A draft PR from `feat/bench` to `dev` exists so that CI runs on every push. It is never merged as it stands.

**A milestone:**
1. One fresh-context review of the whole milestone diff, besides the units' own reviews.
2. `feat/bench` is frozen at a listed head H. Units go on in their own branches.
3. If H is behind `dev`, `dev` is merged into `feat/bench`, not rebased: a rebase would rewrite the shared branch and replay units that `dev` holds only as a squash. A merge that needed a conflict resolved gets one review of that resolution (0013).
4. On "merge the queue", the PR is squash-merged at H, as S, with a squash message written by hand that lists only this milestone's units.
5. On `feat/bench`: check that `git diff H S` is empty. If it is not, stop and report. If it is, run `git merge -s ours S`, which records S as merged without changing the tree. The next PR's diff against `dev` then shows only new work, with no add/add conflicts.
6. The freeze lifts and the next draft PR opens.

**Before the five are paused:** no milestone merges if it touches a file the five execute (VERDICT §7's closed list; the operator's plain rule of 2026-12-16). Each milestone PR shows the closure check's output.

## Why

Decision 0002 prevents the add/add state that squash-merging the base of a stack creates (#293). The operator asked for the bench to be built without waiting between units, so units must build on units that are not yet on `dev`. `merge -s ours S` after each squash gives the branch the squash as an ancestor, so the state 0002 prevents cannot arise. The check that the trees are equal makes the merge exact.

## Alternatives considered

- **Each unit as its own PR to `dev`, one at a time (0002 as written)**: rejected by the operator's request; each unit would wait for a merge.
- **Rebase `feat/bench` onto `dev` after each milestone**: rejected. It needs a force-push of a shared branch and conflicts in every unit commit already squashed.
- **A milestone branch per milestone**: workable, but it needs a stack or a re-cut after each squash. The `-s ours` merge does the same with one branch.

## Consequences

- **The rules bent, for `feat/bench` only:**
  - CLAUDE.md's "PRs under ~500 lines" and "one concern per PR": a milestone is one stage of the bench, a few thousand lines; the units' own reviews replace the small PR;
  - 0002's "each merges before the next opens": units build on units not yet on `dev`;
  - 0013's `gh pr update-branch --rebase`, replaced by a merge of `dev`.
- **The next PR's commit list** repeats the earlier milestones' unit commits, because a squash is not their descendant. That is why the squash message is written by hand.
- **Where the rule lives:** this file, `docs/DEV_SETUP.md` §15 and §21, and CLAUDE.md's Git section.

## Evidence

- The operator's message of 16 December, "The calendar, and a split with the audit".
- The Phase E revision on the status branch (`docs/status/2026-12-16-p3-revision.md`, `50b4c58`), whose two reviews checked these mechanics against `protect-dev` (strict up-to-date, linear history).
- The repository's `delete_branch_on_merge` is off (read 2026-12-16), so the squash does not delete `feat/bench`.
