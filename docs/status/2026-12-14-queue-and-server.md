# Status, 14 December (evening): the tooling checked, the queue merged, the fence required, the server's two questions answered, the cut-down window's sheet

This follows `2026-12-14-where-we-are.md` (the morning report, `71b9038`) and your answers to it. All times are UTC, which is UK time in December. "Inferred" marks what I worked out rather than read.

## A. The tooling under Claude Code 2.1.332: nothing changed

| Check | Result |
|---|---|
| `make check` on `dev` (`32533f3`), from a clean worktree, through the heavy-job script | passed, 759 s. Lint: 0 errors (166 warnings, within the budget). Tests: 156 files, 3016 passed and 12 expected fails. |
| The hook, guard and ops tests on their own (`tests/hooks`, `tests/ops`) | 13 files, 891 passed, 724 s (run beside `make check`) |
| The Bash guard, live in this session | It refused a pre-approved `vitest` with an unquoted `$`, as before |
| The phone push hook | `notify.log` shows today's permission prompts and BLOCKED ON YOU turns as `sent`, named from the session's title |
| Claude Code's changelog, 2.1.312 to 2.1.332 (`~/.claude/cache/changelog.md`) | Nothing changes how this project's hooks or ask rules run. The nearest items: a fix for a hang when a rule with several wildcards meets a long command; a PreToolUse hook's reason now shown on file prompts; auto mode runs `git status` less often. |

## B. The queue and what followed

**The four merged in your order.** Each was at a green head, and each merge prompted you.

| PR | What | Merged as | Note |
|---|---|---|---|
| #355 | E0 PR-A: the test stub's rules from the migrations | `c1d359b` | at its listed head, already on `dev` |
| #356 | the window plan without dates of its own | `4f7a2c2` | after `gh pr update-branch`, head `f9a834d` |
| #358 | the sandbox trial's report | `bff95de` | after update-branch, head `cee104f` |
| #357 | the fence's policy and same-name test, recorded | `4187fe2` | GitHub could not rebase it (DEBT rows). I rebased it locally: D-47 was taken whole from `dev` and D-48 whole from the PR, and the other three files carry the same change as the reviewed `4f54c11` (compared file by file). So it needed no review; the PR says so. Head `608a759`. |

`dev` is now `4187fe2`.

**#359, the E0 stop-and-target PR, is open.**
- It was rebased onto #355's squash with no conflict.
- Its tree is the reviewed and checked `9129258`'s exactly (`edfaecf` both). #355's squash has its head's tree, so there is no new review.
- It was green at `0e6cc9d`. Then #357's merge made it DIRTY, so I rebased it onto `4187fe2`.
  - The conflict was confined to DEBT rows: D-47 was taken whole from #359, and D-48 whole from `dev`.
  - Every other DEBT row and all 11 other files carry the reviewed change (compared file by file). So there is no review, and the PR says so.
  - The new head is `f251ad2`.

**#342 (the kill-switch fixes) is rebased and green.**
- It is CLEAN at `b29265f`.
- All 15 commits are identical patches (`git range-diff`, `=` on every line), with no conflict, so there is no review.
- It is on READY TO MERGE, and it does not merge in the cut-down window.

**#336 (guard rule 1d) is closed,** with one line pointing at the trial report's section 7. Its branch is kept.

**The fence is a required check.**
- The fence ran on #356's rebased head at 17:19:57 and on #359 at 17:20:48, `pull_request_target`, both passing. These are the first runs since 2 December, with policy 17708 active.
- I then ran decision 0015's three commands, with the files in the session's scratch folder instead of `${TMPDIR:-/tmp}`, because the guard refuses `$`.
- The diff of the old and new ruleset showed one addition: `live-path fence`, integration 15368.
- The `PUT` returned at 17:45:10, `enforcement: active`, with four required checks.

**The probe repository can go:** #357 merged at 17:40:25.

Merge times: #355 17:19:41, #356 17:26:49, #358 17:34:58, #357 17:40:25. #336 closed at 17:24:27.

## C. The server, read-only

**What restarted the service at 06:35:13. Cause found: the host's daily automatic upgrade.**
- The journal for 06:00–06:40 shows `apt-daily-upgrade.service` starting at 06:35:00.
- At 06:35:13, the same second, multipathd, polkit, qemu-guest-agent and `quanttrader.service` were each stopped and started again. Then the upgrade finished at 06:35:17.
- Restarting every service that holds an upgraded library is needrestart's pattern (inferred; the journal does not name it).
- The service's own stop line says it had run for 4 days and 25 minutes, so its previous start was 10 December at about 06:10. The tailnet proxy's start, 10 December 06:10:08, agrees. Inferred: the same cause, four days apart.
- The daily summary's `restarts=0` misses these, because NRestarts counts only systemd's automatic restarts.
- **The fix** would be either of:
  - have needrestart list rather than restart, and restart the service ourselves in a window;
  - move `apt-daily-upgrade`'s timer to a fixed early hour.

  Either is a host change for a later window. It can wait: each restart takes under a second, and the ticks after it read `http=200`.
- **What the window needs from it:** the deploy and the reboot keep clear of 06:00–07:00, as the plan already says when the journal shows this. The sheet says to start step 1 after 07:00.

**Why the dashboard does not answer on its tailnet address from this Mac. Cause found: the Mac's routing, not the server.**
- From this Mac:
  - The `qt` alias goes to the server's public address, not the tailnet (`ssh -G qt`).
  - TCP connects to the tailnet address on ports 22 and 3000 both time out, and so does an ordinary ping.
  - `tailscale ping` answers both directly and through the tunnel (TSMP), so the Tailscale link itself works.
- The routing table shows why. Two interfaces claim the tailnet range `100.64.0.0/10`, which is the same on every tailnet:
  - Tailscale's own (`utun4`, which holds this Mac's tailnet address);
  - a second VPN client's (`utun5`, OpenVPN, connected with a work profile).

  The route to the server's tailnet address resolves to `utun5`. So the browser's and curl's packets go into the work VPN and die there. Tailscale's pings take their own path, which is why they answer.
- **Ruled out on the server:**
  - the tailnet socket is active, listening on both tailnet addresses, since 7 November;
  - its proxy service is active (since 10 December 06:10);
  - `tailscaled` is connected;
  - the firewall allows everything inbound on `tailscale0`;
  - a request from the server to its own tailnet address returned `http 200` in 0.04 s;
  - `tailscaled`'s log shows this Mac's pings arriving.
- **The fix,** all on the Mac and none on the server, so nothing waits for the window. Any one of:
  - disconnect the work VPN while using the dashboard;
  - have that VPN's profile leave `100.64.0.0/10` out (a split-tunnel exclusion; its administrators' call);
  - add a host route for the server's tailnet address through Tailscale's interface (a Mac network setting; yours to decide).
- Also seen: the Mac's Tailscale app binary is dated 11 December 23:12, probably an update. Not checked whether the dashboard worked before it, or whether the work VPN was connected before today.
- **The server's Tailscale key expires on 2027-02-23 at 17:17:56.** After that the tailnet path stops until it is re-authenticated. ssh is unaffected, since it uses the public address. Disabling key expiry for this machine in the Tailscale admin console, or re-authenticating before then, is yours. It is a row for the window's ledger PR.

Reads used, each prompted you:
- `ssh -G qt`;
- the journal for 06:00–06:40, twice: the first read's 200-line cap filled with cron and firewall lines by 06:02, so I read it again without them;
- one combined read: the tailnet units' status, their and `tailscaled`'s journal since 06:00, `ufw status verbose`, the key expiry, and a request to the tailnet socket from the host.

The Mac-side reads were local: `nc`, `ping`, `route`, `netstat`, `tailscale` and `scutil --nc list`. The raw outputs are in `wt/tools/` (`journal-1214-0600b.txt`, `tailnet-1214.txt`). They are not pushed, because they hold addresses.

## D. The cut-down window

**Does the plan as #356 left it allow the shape? No. Four things had to change:**
1. It puts #342 in any window where #342 is on READY TO MERGE, and you keep #342 there without merging it.
2. Its hold for a window without #342 ran to the window's end, not to the deploy.
3. Several sentences still schedule #342's merge and steps 3, 4 and 7.
4. On a Sunday, its 14:00 merge deadline would drop the deploy, because #342 stays on the list. Review 1 found this one.

**#360 is that change, as a proposal.**
- It adds a "cut-down window" bullet.
- It writes the hold in your words.
- It keeps #342 out of any "merge the queue" until the window is over.
- It adds one rule: a PR that changes `ops/` or `scripts/ops/` waits until the window is over, because after the deploy it would stop the `CLEAN` check before `verify-full`, and a rollback.
- It records today's 06:35 evidence.
- No command changed (`NO COMMAND CHANGED 0`).
- **Its reviews, three in all:**
  - Review 1 found one High (the Sunday deadline would drop the deploy), four Mediums and two Lows.
  - Review 2 found one High: it kept #342 out only "until the window is over", while you said "until the first full window after the audit's verdict". It also found one Medium and three Lows.
  - Review 3, the last, found no Critical or High, and one Medium and three Lows.
  - All are fixed. The head is `ea76113`.
- **What it now says, in short:**
  - #342 stays on READY TO MERGE but is out of any merge until step 2 of the first full window after the verdict.
  - On a Sunday, step 1 passes by 15:20 so that the deploy starts by 15:30, and only a missed 15:30 makes steps 2 and 5 wait.
  - The switch-off of #342's merge and steps 3, 4 and 7 applies in a cut-down window only.
  - The sudoers date does not follow from a cut-down window, since sudoers is not now.
  - The hold's "finished" is labelled as my reading: the deploy reported verified, was rolled back, or failed before its restart.
- It needs your "merge the queue" by Friday 18 December 20:00. If it is not merged, the sheet and your message of 14 December decide where the plan disagrees.

**The sheet is filled in** (`docs/status/window-sheet.md`, next to this file):
- `dev` `4187fe25464f`;
- the expected list, the same three workstation and CI files as on 25 November: `.lintstagedrc.mjs`, `eslint.config.mjs` and `scripts/ci/live-path-fence.sh`;
- the third command prints nothing;
- the steps in and out;
- 1 h 35 to 2 h 30 on the Saturday, plus 5 minutes on Sunday 20 December;
- start after 07:00;
- what to have at hand. The Supabase dashboard and the ntfy account are not needed this time.

If `dev` moves before Friday 20:00, for example #359 or #360, I fill the values in again and say so. Those two are tests and docs, which the expected list leaves out, so it should not change (inferred).

## E. E0's next scenario

**The design** is `wt/tools/e0-next-design.md`, from the audit's two leads (its `review/status-2026-12-14.md`, section 4).
- **Lead 2, the auto-pause, comes first.**
  - It is checked only in the scan's close path (`engine.ts:142-144` → `runPostCloseAnalytics` → `evaluateAndPrune`, `pair-quality.ts:154-197`). `manage.ts` never calls it (audit 04 F11).
  - The scenario seeds seven closed positions and closes an eighth. Through the manage tick: no pause. Through the scan: `auto_paused`, with its reason and event.
  - The `it.fails` names F11 and D-06. One clause is added to D-06.
  - About 250 lines; no stub change.
- **Lead 1, fills booked at a bar close.**
  - The stop-and-target PR (#359) already pins a fill at a close past the target, and a stop a day late, when there is no quote.
  - What is new is a close made by the scan rather than the manage tick, which lead 2's scenario covers.
  - The cause the design infers is Twelve Data's daily quota running out in the afternoon (audit 04 F1), so later bookings fall back to bar closes. Inferred from arithmetic, not from logs.
  - A test of that path needs a `fetch` stub that answers the Twelve Data URL. Decision 0014's condition 3 says every E0 file makes `fetch` throw, so that is your call (BLOCKED ON YOU).
- **The order (decision 0002, no stacked PRs):** #359 merges, then the auto-pause PR opens on top of it.

**The auto-pause scenario's implementation:** committed locally as `14dab48` on `test/e0-auto-pause` (worktree `wt/e0b`), on top of #359. It is not pushed and has no PR yet.
- **Size:** 352 lines added in 5 files. The new test file is `tests/characterisation/auto-pause.test.ts`. The harness gained an optional seed and a `scan()`, and its `stored()` now returns the last row, with the existing exit tests unchanged and passing. D-06, DEV_SETUP §13 and MODERNISATION get one line each.
- **What it pins:** 9 passing tests and 2 `it.fails`.
  - The `it.fails` say that the pair auto-pauses after a close made by the manage tick (audit 04 F11, D-06), and that the scan fills at its stored stop (P2, D-02, D-04).
  - Each fails on its own assertion when unmarked.
- **What passes today:** the manage tick's close leaves the pair unpaused, and a later scan does not pause it either. The scan's own close pauses it, with "1/8 WR (13%) ≤ threshold 30%, net $-1890" and a `pair_auto_paused` event.
- **Checks:** `make check` passed (3104 passed, 26 expected fails, 497 s).
- **Review 1, the last:** no Critical or High, so its reviews end there. Two Mediums and five Lows, all fixed in `deb824e`:
  - D-47 gets an "Open, the auto-pause scenario" list. It includes that the harness's `scan()` passes the fixture's watchlist, so a paused pair is still scanned; the docstring now says so.
  - The header says case A's `it.fails` sees a fix only inside `manageActiveAlgorithms`, not one in the manage route.
  - D-06 now names Scan now as well as the cron.
  - One order check can no longer pass on a missing event.
  - One worked figure is rewritten.
- **What remains:** nothing before it opens. `make check` passed at `deb824e` (3104 passed, 26 expected fails, 490 s). It opens after #359 merges, rebased onto `dev` (decision 0002, no stacked PRs).

## For the planner

**Merged today:** #355, #356, #358 and #357. **Closed:** #336. **Required:** the fence.

**Open:**
- #359 (E0 stop-and-target; review-clean, green, needs update-branch);
- #342 (READY TO MERGE, not for the cut-down window);
- #360 (the cut-down plan, a proposal; three reviews, the last clean);
- #291 (the audit's draft).

**Mine next:**
1. Re-fill the sheet if `dev` moves before Friday 20:00.
2. The cut-down window on Saturday 19 December, if you confirm by Friday 18:00; step 6 on Sunday 20 December.
3. After it, the ledger PR, with the server's Tailscale key expiry and the needrestart behaviour as rows.
4. The auto-pause PR after #359 merges.

**Not now, as you said:** sudoers, the trial's runs, the move out of `~/Documents`, the firewall, the ntfy topic.
