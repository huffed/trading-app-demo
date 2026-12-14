# 14 December, late: the quota read, the merges, the amendment, the rows

For the operator's message of 14 December (the third). The order was:
1. the usage read;
2. the merges, the sheet and the auto-pause PR;
3. the amendment's PR;
4. the quote scenario;
5. question 7's rows.

All times are UTC.

## 1. The usage read: the quota was spent, and the refusal came as a 429

**It does not contradict the audit's explanation.** At 22:10:44 the host's key had used 1028 credits of its 800 for the day, and Twelve Data refused the usage call itself. Neither contradicting result came up: `daily_usage` was not short of the limit, and the plan does have a daily cap.

- **How it was read.** One prompted command on the host:
  - `GET https://api.twelvedata.com/api_usage`;
  - the key in an `Authorization: apikey` header, read from the env file at run time and fed to curl on stdin;
  - the key was in no command line, no output and no transcript.
  - Twelve Data's Introduction page lists that header as its recommended method (read 2026-12-14). Its "API usage" page documents `daily_usage` and `plan_daily_limit` as returned only on the Basic plan, where the limit is 800, and the call as costing 1 credit.
- **What came back, as received:**
  - `HTTP/2 429`, with `api-credits-used: 3`, `api-credits-left: 5` and `api-credits-request: 1`. These are the per-minute counters: 8 a minute on Basic, by the pricing page.
  - The body: `{"code":429,"message":"You have run out of API credits for the day. 1028 API credits were used, with the current limit being 800. Wait for the next day or consider switching to a paid plan that will remove daily limits at https://twelvedata.com/pricing","status":"error"}`.
  - No usage fields came back, so the time the quota ran out today is not in it.
  - Saved at `wt/tools/td/api_usage-2026-12-14T221044Z.txt`, off the repo. The same status and body are in decision 0016's Evidence (#362).
- **One new fact, and one open question.**
  - This refusal arrived as a **non-OK status (429)**.
  - The repo says the quota refusal is an **HTTP 200 error body**: D-04, D-47, and the audit's `review/log.md:161`, which reasons from the code and did not read a reply.
  - This read was at `/api_usage`, not at `/price`, which `fetchBatchQuotes` calls. Which of the two `/price` sends is not settled. Either way the engine gets no price and falls back to a bar close; only the path differs (a throw swallowed, or an empty map).
  - One refused call to `/price` with the host's key, after the quota is spent, settles it. That is BLOCKED ON YOU item 3.
- **What 1028 means (inferred).** The engine kept calling after the cap, and the refused calls are counted in "used". This is consistent with the audit's arithmetic, which has the quota running out on days with two or more algorithms holding.

## 2. The merges, the sheet and the auto-pause PR

| PR | At | Merged | `dev` after |
|---|---|---|---|
| #360, the cut-down window in the plan | `ea76113` | 22:13:15 | `50021fc` |
| #359, E0 stop and target | `f21e70b` (rebased by `gh pr update-branch`; `range-diff` all `=`, tree unchanged outside the plan) | 22:18:43 | `32c8aac` |
| #361, E0 auto-pause | `5daac04` | 22:24:06 | `a7b8ac2` |

- **My error first.** The first `gh pr merge 360` carried a full SHA I wrote out from the short one instead of reading it. GitHub refused it ("Head branch was modified"), and nothing merged. I read the real SHA and merged with it. Every later merge used a SHA read from `gh`.
- **#361 merged under your question 3.** It was open on #359's squash and green (all checks `SUCCESS`, `CLEAN`), with `deb824e`'s content and a rebase CLAUDE.md lets through without a review:
  - **The one conflict** was in `docs/DEBT.md`, between adjacent rows. The resolver took D-47 from the branch and D-48 from `dev` (#357's fence row), both whole.
  - **Proof that the content is `deb824e`'s:** for each of the 5 files, the added and removed lines from the old base to the old head equal those from the new base to the new head (`git diff -U0`).
  - **Proof of the tree:** it equals a trial rebase onto #359's head `f21e70b`, whose tree is the squash's tree.
  - The PR body says all of this.
- **The sheet** (`docs/status/window-sheet.md`, next to this file) is filled in again for `a7b8ac2`:
  - Step 2's second command prints the same three files as for `4187fe2`, and the third prints nothing (both run on the workstation).
  - It says the window is not confirmed, and that the hold applies only if you confirm.
  - The plan now carries the cut-down window (#360).
  - The dashboard paragraph says what you use with the VPN connected and disconnected.
  - #342 stays `b29265f`: mergeable, three docs-and-tests merges behind `dev`, and not rebased for a window it is not in.

## 3. The amendment: #362, decision 0016

- **How it amends,** as 0006, 0012 and 0015 did:
  - a new decision, 0016, "An E0 test file may answer one named upstream address from replies held in the repo";
  - 0014's Status line and a dated line under its condition 3;
  - the README index;
  - MODERNISATION's copy of the four conditions.
- **The condition-3 text** carries your sentence. 0016 lists what such a file also does, and says which parts are yours and which are mine:
  - it answers only the queries it expects;
  - never a broker's address;
  - replies under `tests/`, frozen once merged;
  - real replies where a source exists, and a part no source settles marked unverified;
  - a dummy key;
  - every URL `fetch` was called with, asserted.
- **Review:** one round, as a docs PR. It found no Critical or High. All four Mediums and seven Lows are fixed in the second commit:
  - the review caught that a reply read at `/api_usage` must not pass for one read at `/price`;
  - "address" is defined;
  - the credit is split.
  - One pre-existing gap it noted is not this PR's: 0004's README row and Status line do not mention 0015. It is a proposal at the end of the queue.
- It waits for your read. It is green and `CLEAN` at `3432c0b`, on READY TO MERGE. The quote scenario merges only after it.

## 4. The quote scenario (E0, lead 1)

**#363 is open, at `f82ccd0`, on `a7b8ac2`.** It merges only after #362. Decision 0002 is met: the auto-pause PR has merged.
- **The fetch fake** answers exactly `https://api.twelvedata.com/price?symbol=XAU%2FUSD&apikey=e0-dummy-key`. Every other URL rejects, and each test asserts every URL `fetch` was called with.
- **What you asked to know, for the manage tick, the entry scan and a scan at the stop:**
  - **Logged:** nothing, at any console level. Your expectation holds.
  - **Recorded:** a refusal leaves no row, column or field that says the quote failed. Each refusal run writes and logs exactly what a 200 quoting that bar's close does. A twin database checks this.
  - **What the engine does instead:**
    - The manage tick does not take the stop. It marks the position at the last 4h close: 4452.96 on 7 January, a bar whose low went through the stop.
    - The entry scan opens at the signal bar's close, 4468.09, against the quote's 4468.165.
    - The scan at the stop also leaves the position open.
  - **Beside them, a 200 with a price** closes at the stored stop exactly, −1 R.
- **Both refusal shapes behave the same** at the engine. Two direct calls show the routes differ: the 429 makes `fetchBatchQuotes` reject; the 200 gives an empty Map.
- **Six `it.fails`** (D-04, the fallback is silent), each checked by an unmarked copy.
- **The replies and their sources:**
  - the 429 is today's read, unverified at `/price`;
  - the 200 pair was never observed; it rests on D-04 and the audit's code read;
  - the priced reply's shape is Twelve Data's documented `{"price": "…"}`, with only the value constructed.
- **Review:** one round, with no Critical or High, so it was the last. Three Mediums and nine Lows, all fixed, or recorded in D-47 where the fix belongs to a later PR.
- **Checks:** `make check` passed on `f82ccd0`: 3133 passed, 32 expected fail. CI is green, and the PR is `CLEAN`. When #362 merges, #363 is one behind `dev` and is rebased first, as the merge rule says.
- **Size:** 531 lines, a little over the ~500 guide.

## 5. Question 7's rows

These are on the local branch `docs/restart-and-key-rows` (`82cda3a`, then `56020c1`, on `a7b8ac2`). They are reviewed: one round, as docs, with no Critical or High. Four Mediums and nine Lows are fixed. The Mediums:
- D-50 now answers the 06:35:00 tick (below).
- A lost manage tick can change whether and where a paper position exits, not only when. The exit check compares only the quote with the stop and target, so a level touched only in the ten-minute gap is not seen.
- With a broker attached, the broker holds the stop and target. What waits for the next tick is the engine's own exits and the sync of broker-side closes.
- `make status`'s `since` already shows a restart; the daily push does not.
- D-50 counts the restarts as read once (14 December), inferred once (10 December), and one start of 14 November whose cause was not read.
- **Where they go:** into the window's ledger PR if the window runs on Saturday. Otherwise they open as a docs PR by Friday 18 December 18:00 UK.
- **D-50, the upgrade's restarts, marked before mirroring.**
  - **A refused tick is lost.** Each wrapper calls curl once, with no `--retry` in any wrapper (`manage-cron.sh:33`, `scan-cron.sh:32`, `heartbeat-cron.sh:46`). It logs `http=000`, exits 1, and the work waits for the next tick.
  - **A request in flight at the stop gets its response.** That is read from the code, and it is not your reading. Next 16.2.4, which `package.json` and the deployed commit's lockfile both pin, catches SIGTERM itself: it stops taking connections, lets pending requests finish, then calls `process.exit(143)` (`node_modules/next/dist/server/lib/start-server.js:322-391`). So 143 is Next's own exit after a clean shutdown; the process does not die on the signal. systemd would already count a death by SIGTERM as clean, so `SuccessExitStatus=143` is there only for Next's own exit.
  - **That exit cuts only work left running without being awaited.** Today that is the price-cache writes, so only the cache is affected.
  - **The bound is systemd's stop timeout.** The unit sets none, so the host's default applies: 90 s unless changed there, which I have not read.
  - **The end state is written as you put it.** The retry is in the fenced wrappers, so the choice waits for the verdict. Windows keep clear of 06:00–07:00.
- **The 06:35:00 manage tick is not settled by what I hold.**
  - My journal reads of 14 December left out cron and node lines, and I did not read `manage.log` at 06:35.
  - What I can say is inferred: it was not cut. The stop began and ended within 06:35:13 at the journal's one-second resolution, and Next waits for pending requests.
  - Whether it returned 200 is in `manage.log`'s 06:35 line.
- **D-51, `restarts=`.** The 07:05 summaries of 10 and 14 December both say `restarts=0` after a morning restart. That is read from `ops-health.log`. The fix is in `scripts/ops/ops-health.sh`, and its PR waits until the cut-down window is over (#360's rule).
- **D-52, the Tailscale key:** it expires 2027-02-23 17:17:56. The row stays open with its date until you say expiry is off.
- **STACK.md, "UI access":** the tunnel with the VPN connected, and the tailnet address without it. The laptop stays as it is.

## Proposals, at the end of the queue (the session's own findings)

- **The app sends the Twelve Data key as a URL query parameter** (`apikey=`, `twelve-data.ts`), not in the header Twelve Data recommends. So any logged or reported URL carries the key. This is a DEBT row to write; the fix is in the engine's market-data code, after the verdict.
- **0004's README row and Status line do not mention 0015,** which amends it. A one-line docs fix.
- **Two older DEBT rows have extra table cells:** D-35 and D-47, from pipes inside code spans. GitHub drops the text past the sixth cell. The fix is to escape the pipes, in a docs PR.

## What I did not do or check

- No host command beyond the one usage read.
- No `/price` call.
- No read of `manage.log`.
- #342 was not rebased.
- Nothing was merged except #360, #359 and #361.
