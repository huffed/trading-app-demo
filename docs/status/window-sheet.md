# The window: the sheet

**This sheet is for a cut-down window on Saturday 19 December 2026** (operator, 2026-12-14). **Confirmed (operator, 15 December).** You start after 07:00 UTC. The full-window version of this sheet is in this file's history (`c7bba01`), and the 21 November sheet stays as the record of that plan.

**For whom:** you, and the session you start in `../qt-window`.

**The plan:** `docs/PHASE_D_PLAN.md`, section "The next window", on `dev` (`d3b0f36`; neither #364 nor #365 changed it). This sheet only points at it.
- What is in and what is out comes from your message of 14 December.
- The plan says it in its own words: #360 put the cut-down window in, as the bullet "A cut-down window (operator, 2026-12-14)" (merged 14 December 22:13 UTC). Where the plan and this sheet differ, the plan decides.

**The hold: nothing merges into `dev`** from Friday 18 December 20:00 UK until step 2's deploy has finished, or until the window is over or moved (operator, 2026-12-14; the plan's words). "Finished" is read as: the deploy reported verified, was rolled back, or failed before its restart. A PR that changes `ops/` or `scripts/ops/` waits until the window is over. While the window's session is working, the tooling session runs nothing on the host and merges nothing (operator, 15 December).

**Times:**
- Nothing starts before Friday 22:00 UK.
- Step 1 runs after 03:00 UTC (the plan). The deploy and the reboot keep clear of 06:00–07:00 UTC: the host's daily upgrade restarted the service at 06:35 UTC on 14 December, and, inferred from its runtime, at about 06:10 on 10 December. You start after 07:00 UTC (07:00 UK in December), which keeps clear of it.
- Anything unfinished by Sunday 18:00 UK waits a week, except a step already started: it is finished, or put back by its own rollback, that evening.
- Every host command prompts, and the session runs one only when you ask.

**In:**
- step 1, the pre-flight;
- step 2 without the merge: the deploy of `dev`, the reboot, `verify-full` and the paused-pairs count;
- step 5, the clean-ups;
- step 6, read on the Sunday morning.

**Out, until the first full window after the audit's verdict:**
- #342's merge (2a). #342 stays on READY TO MERGE at `<#342 head>`, out of any merge until step 2 of the first full window after the audit's verdict;
- step 3, the kill switch's paper re-test;
- step 4, the firewall;
- step 7, the ntfy topic.

**Also not in this window:**
- sudoers (D-23);
- drill (b), the disaster-recovery drill on a throwaway server;
- D-38's fix;
- any other merge into `dev` until the hold ends, and a PR that changes `ops/` or `scripts/ops/` until the window is over.

**Values, filled in again after the last merge so far** (17 December 13:48 UTC, #365, docs only: the record that the fence is a required check, in `CLAUDE.md`, `docs/DEBT.md`, `docs/DEV_SETUP.md` and decision 0015; before it #364 on 16 December, #363 and #362 on 15 December, and #361, #359 and #360 on 14 December, all seven docs or tests only). If `dev` moves before Friday 20:00 UK, the session fills them in again and says so:
- `<dev head>` = `d3b0f36dff9d`.
- `<expected list>`, what step 2's second command prints for `d3b0f36dff9d` (read 17 December on the workstation; unchanged since `4187fe2`). None of these three files is run by the host:
  - `.lintstagedrc.mjs`: the commit-time hooks (#345, #353);
  - `eslint.config.mjs`: lint (#350), which `next build` no longer runs;
  - `scripts/ci/live-path-fence.sh`: a GitHub job (#353).
- Step 2's third command prints nothing (read 17 December, for `d3b0f36dff9d`).
- `<#342 head>` = `b29265f`: rebased on `4187fe2` and green on 14 December, so now seven docs-and-tests merges behind `dev`. It is not merged in this window, so it is not rebased again for it.

| # | Step | Where it is written | Who, and where | You approve or type | Passed when | About |
|---|---|---|---|---|---|---|
| 0 | The window's checkout and session | The plan's bullet "Run every workstation command from the root of a checkout of `origin/dev`…" (two commands) | You, in your terminal, at the main checkout's root | The two commands | A session is running in `../qt-window`, newly started there | 5 min |
| 1 | Pre-flight | The plan, "Step 1 passes when", and the four commands after it | The session | Four prompts | The plan's four bullets. Run after 03:00 UTC. `make status`: the service `active (enabled)`, all three commits `2a7d7f7210de`, `ops 12 entries; root 0 entries`, `reboot: REQUIRED`, and `http=200` scan, manage and heartbeat ticks, and the heartbeat's line showing `"stale_count":0`. **If it shows any other count, stop before step 2:** the deploy's tick check needs it, so the deploy and its rollback could not verify. That happens if the five's watchlist rows have been auto-paused, the audit's recommended way to stop new entries (added 16 December). An `OK` line for each of the 14 nights the two backup logs hold (6 to 19 December), and no `FAILED`. The latest summary: `held-by-kill-switch=0`, `crons=12`, and a `backup=` of the night before. The fourth command (the 14 November journal) may print nothing by then; it is not a pass criterion | 10 min |
| 2b | Deploy | The plan, "Step 2", "Then the check", four commands | The session | Each prompt, `make deploy` among them | The second command prints exactly `<expected list>`, the third nothing; the deploy reports itself verified. Any other file: stop | 10 to 45 min |
| 2c | Reboot | The plan, "Then the reboot", six commands | The session. You at the Hetzner console only if the host is not back in about five minutes | Each prompt | Active, restarts 0, `reboot: not required`, 12 entries, the listener and the tailnet socket, `http=200` ticks | 30 to 50 min |
| 2d | `verify-full` | The plan's `CLEAN` check, then `docs/runbooks/d6-backups.md`, "`verify-full`, in the next window that runs on a Saturday" | The session | Each prompt | `db-public ok`, `db-auth ok` and one `OK nightly/<date>` | 20 min |
| 2e | Paused-pairs count (#351) | `docs/runbooks/d4-alerts-and-rotation.md`, "The paused-pairs count (2026-11-17)", after 2d | The session | Each prompt | An extra daily summary with `paused-pairs=` and a number, not `?` | 10 min |
| 5 | Clean-ups | The plan, "Step 5" and "The saved crontab" | The session reads; it removes only what the read showed | The read's prompts, then the removes' | The listing shows only the owners and dates the plan expects. Then `12` and `SAME`, and `REMOVED`: step 3 does not run, so the 7 November crontab copy goes | 10 min |
| 6 | Rotation check | The plan, "Step 6" | The session, on Sunday 20 December, after 02:30 UTC; read by 12:00 UK | One prompt | `backup.log`'s status line dated 20 December, a `backup.log.1`, a new `backup.log`, and `OK nightly/2026-12-20` last, `verify-full`'s first scheduled night | 5 min |

**How long:** about 1 h 35 to 2 h 30 on the Saturday, at the floors and the ceilings (steps 0, 1, 2b, 2c, 2d, 2e and 5), plus 5 minutes on the Sunday. These are estimates.

**What to expect:**
- After the reboot, the M1 band check's false "first run" push, which is urgent while its band is OUTSIDE (D-38: the reboot empties `/tmp`).
- No healthchecks.io alert. It calls the host down only about 20 minutes after the last ping (period 5 + grace 15, `docs/runbooks/d4-alerts-and-rotation.md`), which is longer than the reboot should take. A "down" means the host has been off that long: look at it, do not dismiss it.
- An extra daily summary from 2e.
- Three of the five algorithms may be paused by then (the audit's statement, operator, 17 December), with the two ARB algorithms active. Nothing this sheet reads changes: the heartbeat counts active algorithms only, `held-by-kill-switch` counts the kill switch's own pauses, and `paused-pairs=` may show a smaller number (`2026-12-17-pause-checks.md`, next to this file). If the heartbeat's `stale_count` is not 0, step 1 stops as above.

**At hand before step 1 (names only):**
- the workstation, with `ssh qt` answering and `gh` logged in;
- the Hetzner Cloud console login and its second factor;
- the server's root password from the 7 November window's step 9a, for the console;
- the phone, with the ntfy app;
- the healthchecks.io login;
- the password manager.

Not needed this time: the Supabase dashboard (no step 3) and the ntfy.sh account (no step 7).

**The dashboard on this Mac:** `ssh qt` goes to the server's public address, so the window does not depend on Tailscale. With the work VPN connected, use the tunnel: `ssh -N -L 3000:localhost:3000 qt`, then `http://localhost:3000`. With it disconnected, use the tailnet address. The laptop's routes and VPN profile stay as they are (operator, 2026-12-14; `2026-12-14-queue-and-server.md`, next to this file, section C).

**After the window: who does what.**
- **The window's session**, when it has finished (step 5 on Saturday, step 6 on Sunday):
  - reports to you, in its chat, what ran, what passed and what was left out;
  - leaves `../qt-window` as it is, with the rows `make deploy` appended to `docs/decisions/deploys.md`, uncommitted;
  - writes, in that same file below them and also uncommitted, one row for each step it ran that the driver does not write: step 1, the reboot, `verify-full`, the paused-pairs count, step 5 and step 6. Each row says how its commands were approved, as the 7 November rows do;
  - commits nothing, pushes nothing and opens no PR.
- **You** keep `../qt-window` until the tooling session says the ledger PR has copied its rows, then remove it.
- **The tooling session**, after step 6 on Sunday:
  - reads `../qt-window` and writes nothing there;
  - copies its rows unchanged into its own branch;
  - opens the window's ledger PR. It is a docs PR: one review, then READY TO MERGE.
- **The ledger PR also carries:**
  - the stale targets of D-18, D-23, D-24, D-25, D-27, D-28, D-35 and D-38, rewritten from what ran;
  - if anything of this window waits, step 1's commits and reboot line, the rollback target and the base of step 2's check, rewritten to the new deployed commit;
  - question 7's rows (D-50 to D-52 and STACK's "UI access");
  - two of the session's proposals you accepted on 15 December: the Twelve Data key in the URL as a DEBT row, and 0004's index row and Status line.
- **What the plan says, and what it leaves open.**
  - The plan says the driver leaves its rows uncommitted in this checkout, which is kept "until the window's ledger PR has copied them", and that each step gets a ledger row in the next PR.
  - It does not say who opens that PR, or who writes the rows the driver does not.
  - This sheet says both: the PR is the tooling session's (operator, 15 December); the rows are the window's session's, because it ran the commands (the session's reading).
