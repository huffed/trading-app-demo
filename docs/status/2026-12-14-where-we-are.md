# Where we are, 14 December 2026

The tooling session's report after three weeks away. Today I made no change except this file. "Read today" means I read it on 14 December between 16:06 and 16:30 UTC (UK time is the same in December). "Not checked" means I did not read it today. "Inferred" means I worked it out from something else I read. `wt/` is `~/Documents/trading-app/wt/`, where my worktrees and working files live.

## 1. What this session is for

- **The mission:** development of QuantTrader stays easy and accurate. Every change is checked by a machine (local hooks and GitHub CI), reviewed in a fresh context, and merged only when green.
- **The server (the VPS):** brought to a known state that can be recovered, through weekend windows you run. That means deploys, backups, the kill switch, alerts, the firewall and narrower sudo rights.
- **E0:** tests that pin what the live engine does today, so that it can be changed safely after the audit's verdict.
- **Finished means:**
  - the server's remaining window steps are done and in the ledger;
  - the fence on trading code is a required check on GitHub;
  - E0's first scenarios are on `dev`;
  - every gap this work leaves is a ranked row in `docs/DEBT.md`.

## 2. Where I stopped

**This session.**
- Id `16c30c82-8ba1-4fd3-8a0c-b7d90e544910`.
- Title (the one Claude Code gave it): "Repository tooling and modernisation plan".
- The audit is a different session (`efe10428…`) working in the same folder.

**Your last message before this one** was on 25 November 2026 at 17:24 UTC (read today from the transcript). Its first line: "Read: your pick-up at 74a60e0 (docs/status/2026-11-19-guards-and-access.md). It was exactly what I needed; nothing was lost." It listed eight items in order: the host read, the merge queue, E0, the fence, the window plan, #342, the trial report and the rest.

**What I was doing when I stopped.** My last turn ended on 26 November at 11:29 UTC, with the status file at `efb289d` (`docs/status/2026-11-25-queue-and-fence.md`).
- I had finished items 1, 2, 4, 5 and 7.
  - Item 4's required check had to wait for 2 December.
  - Items 5 and 7 are written and review-clean, but not merged.
- I was waiting for your "merge the queue" for #355, #356, #358 and #357 (all described in section 3).

**Left half-done:**
- **#342 (the kill-switch fixes) was not rebased or put on READY TO MERGE by Friday 27 November 20:00 UK, as item 6 asked.**
  - I read "rebased last" as "after the plan PR #356 has merged".
  - So the date depended on a "merge the queue" that never came.
  - I should have rebased it by the date whatever had merged, and I did not say in my last report that the date would be missed otherwise.
- **The E0 stop-and-target branch is committed in `wt/e0c` but not pushed.** This is on purpose: it opens after #355 merges.
- **The throwaway repository from the fence test, huffed/fence-check-probe, still exists** (public; read today). Deleting it is yours, because `gh` has no delete scope.
- **No background agent or job was left running when I stopped.** Each one had reported before my last report (inferred from the transcript).

**This process, and what I am remembering from.**
- **The process is new.** It started today at 16:05:54 UTC as `claude --resume 16c30c82…` (`ps`, read today).
- **The old process was still alive on 5 December.** That day the transcript has one harness entry: a watched page's connection was lost. A 1 December entry links #357 to this session. Neither is an action of mine; both are inferred to be the app's own. When the old process ended: not checked.
- **The conversation has been compacted 19 times.** The last time was 26 November at 01:16 UTC.
- **What I am relying on:**
  - the last compaction's summary;
  - my notes (`MEMORY.md`, and the pick-up note `project_tooling_pickup_2026_11_21.md`);
  - the status files on `status/2026-11-18`: `2026-11-25-queue-and-fence.md`, `2026-11-19-guards-and-access.md` and `window-sheet.md`;
  - the working files in `wt/tools/` (scripts, reviews, PR body drafts);
  - this turn's reads.

**Uncommitted, unpushed, stashed** (every worktree, read today):
- **`wt/e0c`** (`test/e0-stop-target`): three local commits, `a25976e`, `ba9f1c4` and `9129258`, not pushed. The copy on GitHub is an older one, from before the rebase (20 November). This is intentional.
- **`wt/trial`** (`trial/sandbox-committed`, local only): five untracked output files from the sandbox trial.
- **`wt/trialrep`**: one untracked folder, `docs/spikes/`, the first draft of the trial report. The committed version is #358.
- **`wt/qtrial`**: detached at `9ee9604`, a trial rebase of #342 onto `dev`. Nothing in it needs keeping.
- **Every other worktree** is clean and level with GitHub: `e0`, `e0b`, `fence`, `k342`, `pel`, `plan`, `status`.
- **The stash list** (shared by every checkout) has two entries, both from other work (`feat/oanda-positioning-pipeline`, `spike/forex-backtest-harness`). None is mine.

**17 to 26 November, in ten lines:**
1. 17–18 Nov: on your word I merged #338 to #351 in batches. These covered the guards, CI jobs, the hook tests, decisions 0012 (one live-table statement per authorising message) and 0013 (the review and reporting rules), and the paused-pairs count in the daily summary (#351).
2. 17–24 Nov: the sandbox trial, a week of committed sandbox settings. Only 2 of its 7 days ran.
3. 18–21 Nov: the 21–22 November window was prepared, with a sheet and #342. It did not run, and you cancelled it on 25 Nov.
4. 21 Nov: the fence on GitHub (#353) and the post-edit lint fix (#354) were written and reviewed.
5. 25 Nov: a read-only host check, all routine except a reboot pending since at least 17 Nov. Then #352, #354 and #353 merged.
6. 25 Nov: the fence's GitHub Actions policy was created (id 17708), ahead of GitHub's 2 December change.
7. 25 Nov: the same-name test ran in a throwaway repository. A same-named check from another workflow did not override a failed or running fence run. It is recorded in #357.
8. 25 Nov: E0 PR-A (#355) was rebased and green. The stop-and-target scenario was written; its two reviews were done by 26 Nov.
9. 25–26 Nov: the window plan was rewritten to name no date (#356, three reviews), with a sheet for either day.
10. 25–26 Nov: the trial's report (#358, three reviews), and three wrong sentences in my 19 November status file corrected.

## 3. What exists now (read today)

**The branches and what is deployed:**
- **`dev`** is `32533f3`, the merge of #353 on 25 November at 18:19 UTC. Nothing has merged since.
- **`main`** is `2a7d7f7`, from 7 November (#324). Only the deploy script moves `main`, so nothing has been deployed since 7 November (inferred).
- **On the host,** the deployed commit was `2a7d7f7` on 25 November. Today's reading is in section 6.

**Open PRs.** All are under the account huffed. Their states are as GitHub shows them today; CI last ran on 25 and 26 November and has not been re-run.

| PR | What it is | Reviewed | Today | Waits for |
|---|---|---|---|---|
| #355 | E0 PR-A: the test database stub reads its rules from the migrations and fails a test on any call it does not support (closes most of D-47, the list of E0 harness gaps) | yes, review-clean | green, CLEAN (mergeable) | your "merge the queue" |
| #356 | The window plan in `docs/PHASE_D_PLAN.md` without a date of its own, plus what changes on a Sunday | three reviews, the last with no Critical or High; all findings fixed | green, CLEAN | "merge the queue"; it must merge before #342's last rebase |
| #357 | The record of the fence's GitHub policy and the same-name test: decision 0015 (the fence in CI) and D-48 (the fence's gaps) | three reviews, last clean | green, CLEAN | "merge the queue" |
| #358 | The sandbox trial's report, `docs/spikes/sandbox-trial-2026-11.md` | three reviews, last clean | green, CLEAN | "merge the queue" |
| #342 | The kill-switch fixes (D-35): the switch keeps flatten answers it lost, and removes the crontab even when it cannot save it | reviewed 18 Nov | BEHIND `dev` (needs a rebase; the trial rebase on 25 Nov was clean) | a rebase after #356, then it merges at the window's step 2 and nowhere else |
| #336 | Rule 1d of the guards (git commands kept to plain text) | reviewed | DIRTY (conflicts) | your decision to close it (the trial report recommends closing it, as you had decided) |
| #291 | Draft: widens the `exit_reason` CHECK constraint (trading code) | not this session's: it came from the audit on 28 October (inferred from its body) | draft, BEHIND | the audit's verdict |

**Mergeable** means GitHub's state CLEAN, read today. If `dev` moves, each needs `gh pr update-branch` and new CI first.

**Branches not opened as PRs:**
- **`test/e0-stop-target`** (local `9129258`): E0's stop-and-target scenario, two golden trades exiting through the live manage tick.
  - Two reviews; the second had no Critical or High, and its findings are fixed.
  - `make check` passed at `9129258` on 26 November (3095 tests passed, 24 expected failures).
  - About 1,100 lines, over the ~500 guideline; I kept it as one PR, as you listed it.
  - Its body is ready, in `wt/tools/e0c-pr-body.md`. It opens after #355 merges.
- **`trial/sandbox-committed`** (local) and **`spike/sandbox`** (pushed 17 November): the trial's and the spike's own branches. Not for PRs.
- **`pr342`** on GitHub: a copy of #342's head `c531812`.
- **`status/2026-11-18`**: these status files. Never a PR.
- **Many older branches** are still on GitHub after their squash merges (55 are not merged in git's sense). Removing them is housekeeping I have not done.

## 4. The plan as I understand it

**The whole project, in eight lines:**
1. The goal: a personal trading system that passes FTMO challenges. Five rules-based algorithms paper-trade gold on the 4-hour chart, on one server. Broker mirroring is off.
2. The audit (another session, branch `review/skeptical-audit-2026-10`) checks whether the engine's results hold up. Its verdict gates every change to trading code. Its branch has not moved since 25 November (read today).
3. Until the verdict, the fence blocks edits to the trading code (engine, runner, strategies, risk, sizing, execution, the engine's migrations). Locally the hooks enforce it; on GitHub the fence job does. It is not yet a required check.
4. The server changes only in weekend windows (from Friday 22:00 UK, to be done by Sunday 18:00), with you at the keyboard approving each command. That covers deploys, reboots, the firewall, the backup job's TLS and sudo rights.
5. Mirroring to a broker waits for its own list: a disaster-recovery drill on a throwaway server, among other items.
6. My part: tooling, CI and docs (Phases A to C, done), the server's safety (Phase D, in windows) and E0, the tests that make post-verdict engine changes safe.
7. E0's tests may land before the verdict (decision 0014). The engine changes they prepare may not.
8. Nothing in my list needs the audit's verdict except lifting the fence.

**My remaining work, in order:**

| # | What | Who | Depends on | Size |
|---|---|---|---|---|
| 1 | Merge #355, #356, #358 and #357: each brought up to date with `dev`, green, then merged (each merge prompts you) | you say "merge the queue"; I run it | nothing | about 1 to 2 hours, mostly CI |
| 2 | Open the E0 stop-and-target PR, rebased on `dev`. A conflict beyond DEBT rows gets one review | me | #355 merged | 1 to 2 hours |
| 3 | Rebase #342, get it green, put it on READY TO MERGE, and fill the sheet's three blanks (`dev`'s head, #342's head, the expected file list) | me | #356 merged; done by the Friday 20:00 UK before the window | about 1 hour |
| 4 | Pick the window's day and confirm it by Friday 18:00 UK | you | nothing | minutes |
| 5 | The window (below) | you and me | 1 to 4 | half a day |
| 6 | After the window: its log; the ledger PR (the `deploys.md` rows and the stale targets of D-18, D-23, D-24, D-25, D-27, D-28, D-35 and D-38, plus a few small rows); and the kill-switch test case run alone, for its time | me | the window | half a day |
| 7 | The sudoers PR (D-23, narrower sudo rights), on READY TO MERGE by 20:00 UK on the Friday after the window, to run in a later window | me, then you in that window | the window's ledger; the first scheduled `verify-full` night read | 2 to 3 hours plus review |
| 8 | Make the fence a required check (decision 0015's ruleset `PUT`; it prompts you) | me, on your word | a fence run on a PR on or after 2 December (none yet; section 6), with the policy in place | small |
| 9 | Delete huffed/fence-check-probe | you | #357 merged | minutes |
| 10 | The trial's follow-ups: the six missing runs M1 to M6 if you want a recommendation; closing #336; the reviewer hook's 60 s limit | you decide; I write the change | #358 | small each |
| 11 | E0's next scenarios, one PR each: a stagnant exit, each halt, a flatten, then the route's `applyPortfolioHalts` | me | 2 merged | about 1 to 2 days each |
| 12 | A proposal to move the project out of `~/Documents`, last | me (a proposal only) | everything above | an hour |

**The next window, in plain words.** I am reading it from #356 and the sheet, neither of which is merged; the plan on `dev` still has the old 21–22 November text.
- **It is one block, on a Saturday or a Sunday.** You confirm the day by Friday 18:00 UK.
- **It contains:**
  - (0) a fresh checkout and session;
  - (1) a read-only check of the server, its backups and its daily summaries;
  - (2) merge #342, deploy `dev`, which the server has not had since 7 November, and reboot for the pending kernel update;
  - also on a Saturday only: switch the backup job's database connection to full certificate checking (`verify-full`) and install the paused-pairs count;
  - (3) a paper re-test of the kill switch with a synthetic position;
  - (4) the Hetzner firewall;
  - (5) clean-ups of leftover files;
  - (6) a check of the weekly log rotation (for a Saturday window, read on the Sunday morning);
  - (7) rotate the server's ntfy alert topic.
- **How long:** about 4 h 15 to 5 h 20 on a Saturday, plus 5 minutes on the Sunday morning; 3 h 50 to 4 h 55 on a Sunday.
- **What you do:**
  - confirm the day;
  - say "merge the queue" for #342 at step 2;
  - approve every host command, each of which prompts;
  - make step 3's database writes in the Supabase SQL editor, or authorise them;
  - attach the firewall in the Hetzner console (step 4);
  - rotate the topic in your own terminal and the web pages (step 7);
  - on a Saturday window, be there before noon on the Sunday for step 6.

## 5. What went stale while I was away

| What | Its date | What it means now | What I would re-check first |
|---|---|---|---|
| The windows of 28/29 November, 5/6 and 12/13 December | passed | None ran, inferred: `dev`, `main` and #342 have not moved, and no message from you named a day. The next possible weekend is 19/20 December, then the Christmas weeks | section 6: whether anything changed on the server; and you, whether you did anything there by hand |
| The Friday hold from 27 November 20:00 UK ("nothing merges into `dev` until window step 2 has merged #342") | passed | Nothing merged, so it was never tested. I read it as returning from the Friday 20:00 before each confirmed window (section 8) | your reading of it |
| #342 on READY TO MERGE by 27 November 20:00 UK | missed | My miss (section 2). It needs a rebase (`dev` has not moved, so the 25 November trial rebase should still apply; inferred) | a rebase onto `dev` and its CI |
| GitHub's change of 2 December: `pull_request_target` workflows are blocked by default in public repositories unless an Actions event policy allows them | passed | Our policy (id 17708) was created on 25 November. No PR has had a push or an open since 26 November, so the fence has probably not run since 2 December (inferred), and the required check's condition is not yet met | section 6: the policy reads active, and fence runs since 2 December |
| The sudoers PR "by 20:00 UK on the Friday after the window that produces its ledger" | not reached | No window, so no ledger, so no date yet | nothing |
| The sandbox trial (17 to 24 November) | ended | Its report (#358) recommends nothing on committed settings, because only 2 of 7 days ran. Nothing has changed since | nothing until you decide on its follow-ups |
| The pending reboot | at least since 17 November | Four more weeks of package updates are probably waiting (inferred). On 25 November the flag file's time was that morning's, so it is probably rewritten daily (inferred) | section 6 |
| The backup logs | weekly rotation, 8 kept | The nights since 25 November now span 4 files, 3 of them rotated. Window step 1 reads only the two newest | section 6 |
| Claude Code | 2.1.311 on 26 November | 2.1.332 today (read). How hooks and prompts behave may have changed. The guards are frozen and were tested on older versions | the hook and guard tests, before relying on a guard |
| GitHub login | — | `gh` is logged in as huffed with scopes gist, read:org, repo and workflow (read today) | nothing more |
| Other tokens and keys: Supabase, the market-data key, ntfy, healthchecks.io, Hetzner, Tailscale (whose node keys expire), the server's certificates | — | not checked | Tailscale's key expiry on the server, then the healthchecks.io dashboard |
| The probe repository | — | still there, public (read today) | nothing; it waits on you |

## 6. The server and GitHub, read-only, today

Five reads, from 16:15:11 to 16:16:02 UTC. Each one prompted you, and you approved each one once. The transcript records each as `user_temporary`, scope `once` (read today).

| What | Reading | Routine? |
|---|---|---|
| `make status` | The service is `active (enabled)` since 2026-12-14 06:35:13 UTC, restarts 0. The checkout, the live and the verified commit are all `2a7d7f7`; the last deploy was 7 November. Scan, manage and heartbeat ticks `http=200` at 16:00–16:15Z. `reboot: REQUIRED`. Disk 26% used. Crontab: ops 12 entries, root 0. Listening on localhost and the tailnet, the socket matching the host's addresses. The host has been up 5 weeks and 2 days (no reboot). | everything but the start time and the reboot |
| Backup lines since 25 November: four files, `backup.log` and three rotated (two compressed), read with `zgrep` | `OK nightly/<date>` for every night from 22 November to 14 December (23 lines). None is missing, and there is no `FAILED` line. | routine |
| Daily summaries since 25 November: `ops-health.log` and its three rotated files | One summary for each of the 20 days from 25 November to 14 December. Each reads `service=active restarts=0 crons=12`, live and verified `2a7d7f7` (25 commits behind `dev`), `held-by-kill-switch=0`, `failed-units=none`, `backup=` that night, disk 26%. Each was sent at `high`, because of the pending reboot. `paused-pairs=?` every day. | routine, apart from the reboot |
| The fence's Actions policy | One policy: id 17708, "fence: allow pull_request_target", enforcement `active`, unchanged since its creation on 25 November at 18:24 UTC. | routine |
| Fence runs on or after 2 December | None. There are 15 fence runs in all; the latest was on 26 November at 09:12 UTC (#356's last push). | expected, since no PR has changed since; see below |

**Not routine:**
1. **The service started again today at 06:35:13 UTC, without a reboot.**
   - On 25 November it read "since 2026-11-14 06:31:09Z". Both starts are just after 06:30 UTC.
   - "restarts 0" counts only systemd's own automatic restarts.
   - The cause is not read. The likely one is unattended-upgrades and needrestart restarting the service after a library update (inferred, not checked). The plan's step 1 already reads the 14 November start in the journal for this reason.
   - The ticks since are `http=200`, and the 07:05 summary is normal.
   - The same read for today (a journal read from 06:00 to 06:40 UTC) would settle it. It is question 10 in section 7.
2. **The reboot has been pending since at least 17 November,** four weeks now. Every daily summary has gone out at `high` for it.
3. **No fence run since 2 December.** Policy 17708 is active, but whether GitHub now runs `pull_request_target` under it is seen only at the next push to a PR. Until then the required check's condition ("seen on a PR on or after 2 December") is not met.

**Expected, not a fault:**
- `paused-pairs=?`: the count needs the certificate that window step 2 installs on a Saturday. Without it, the script reports `?` and never 0 (`scripts/ops/ops-health.sh:55-60` on `dev`).
- Being 25 commits behind `dev`: there has been no deploy since 7 November.

## 7. Waiting on you

1. Delete the throwaway repository huffed/fence-check-probe in its Settings: `gh` has no delete scope, so I didn't try. Recommended: delete it once #357 is merged, so the record's evidence is still live while you review it.
   (Open since 25 November. My last report on 26 November cut this line short by mistake.)
2. **"Merge the queue"** for #355, #356, #358 and #357, in that order. Recommended: yes, this week, before any Friday hold.
3. **The next window's day.** Recommended: Saturday 19 December, if you can, because `verify-full` starts only on a Saturday. Confirm by Friday 18 December 18:00 UK. If not, the first Saturday in January.
4. **#342's rebase now,** before the queue merges (and again after #356 if needed). Recommended: yes, so it is ready whatever day you pick.
5. **The Friday hold:** does it come back from the Friday 20:00 before each confirmed window, and end when that window moves? Recommended: yes.
6. **#336:** close it, as the trial report recommends. Recommended: yes; you close it, or tell me to.
7. **The sandbox trial's missing runs** (M1 to M6). Recommended: do not run them now. Keep the guards frozen and leave the committed-settings question open.
8. **The required check:** once the first PR after 2 December shows a fence run with the policy in place, may I run decision 0015's ruleset `PUT`? It prompts you. Recommended: yes.
9. **The E0 stop-and-target PR as one PR of about 1,100 lines.** Recommended: keep it as one; a split would make the second half wait for the first to merge.
10. **Today's 06:35 UTC service start (section 6):** may I read the host journal from 06:00 to 06:40 UTC today? It is one read, and it prompts you. Recommended: yes, before the window, so step 2 can keep clear of whatever restarts it.

## 8. Least sure of, and not checked

**Your instructions I am interpreting:**
- **"#342, rebased last, on READY TO MERGE by Friday 27 November 20:00 UK."**
  - My reading: "last" means after #356 merged, so I waited for "merge the queue".
  - That made the date depend on a message that did not come.
  - The better reading, which I would use now: the date stands whatever has merged.
- **"From Friday 27 November 20:00 UK nothing merges into dev until window step 2 has merged #342"**, together with **"If I can do neither, it moves a week and nothing else changes."**
  - My reading: when a window moves, its hold ends; it returns from the Friday 20:00 before the next confirmed window.
  - Nothing merged either way.
- **"The required check as agreed: after the result is recorded and the job has been seen on a PR on or after 2 December."**
  - My reading: "recorded" means #357 is on `dev`, and "seen" means a fence run on a PR event on or after 2 December, with policy 17708 in place.
- **"The move out of ~/Documents stays last."**
  - My reading: a written proposal, after everything else, and nothing moved by me.

**Least sure of:**
- **Whether nothing happened on the server or in Supabase** between 25 November and today. Section 6 covers the server. The database (positions, algorithm states) is not checked.
- **Whether you did anything by hand,** such as the firewall, Hetzner or GitHub settings. Not checked beyond section 6's reads.
- **Whether CI still passes on GitHub's current runners.** Nothing has run since 26 November.
- **Whether the guards still behave the same under Claude Code 2.1.332.** Not checked.
- **The window's time estimates** (a deploy 10 to 45 minutes, the reboot up to about 50). They are estimates, and step 3's comes from its runbook.
- **The E0 branch's rebase after #355 squash-merges.** It may conflict in DEBT rows next to #357's D-48. The 25 November prediction said DEBT rows only.
- **`wt/tools/heavy-run.sh`** (the script that keeps heavy jobs to two at once) is not executable. I ran it with `bash`. Since when, not checked.

## 9. If you said "carry on" now

The first three things I would do:
1. **Re-run the guard and hook tests and `make check` on `dev`** (through the heavy-job script) under the new Claude Code. This shows the tooling still works after three weeks, before anything relies on it. With your yes to question 10, also the journal read of today's service start.
2. **Rebase #342 onto `dev`,** get it green and put it on READY TO MERGE, so it is ready whatever day the window is. It is rebased again after #356 merges if that is needed.
3. **Bring #356 and the sheet up to date** with anything section 6 shows (for example the reboot or the backup files), with one review of that diff.

Not without asking you again:
- any merge (only on "merge the queue");
- any host command;
- the ruleset `PUT`;
- deleting anything (the probe repository, worktrees, branches);
- closing #336;
- starting a window;
- extending the trial;
- the move out of `~/Documents`.

## For the planner

**The queue:** #355, #356, #358 and #357 are review-clean, green and CLEAN today, waiting for "merge the queue". #342 is behind and was not ready by its 27 November date. The E0 stop-and-target branch is ready to open after #355.

**The next window:** none has run since 7 November. The earliest is the weekend of 19/20 December, confirmed by Friday 18 December 18:00 UK.

**Section 6** is the only part that reads the server.
- Routine since 25 November: every backup night is OK, every daily summary is there, nothing is held, and nothing has failed.
- Not routine:
  - the service started at 06:35 UTC today without a reboot (cause not read);
  - the reboot has been pending for four weeks or more;
  - the fence has not run since 2 December. Its policy reads active.
