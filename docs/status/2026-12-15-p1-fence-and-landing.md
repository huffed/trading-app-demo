# Proposal 1: the fence until the five are paused, and how the verdict lands

For the operator's message of 15 December, item 1. This is a proposal; nothing in it is built.

- **Revised twice.** The first review found two Highs, four Mediums and seven Lows. A second pass, after the fixes, found four Mediums and four Lows. All are fixed below; "Review" at the end has the list. Decision 0013 allows a docs file no third review, so the second pass's fixes are checked by me only.
- **Read at:**
  - the audit's branch at **`886ef49`**, re-read after the first draft (`ea71af0`): `review/VERDICT.md` §1, §3, §5 to §7 and §9; `review/07-bench-requirements.md` R4.3 and §10; `review/07b-ftmo-symbol-data.md`;
  - `dev` at `5bd8470`: decision 0015, `scripts/ci/live-path-fence.sh`, `.claude/hooks/live-paths.txt`, `ops/crontab` and the installed wrappers.
- The scripts behind the numbers are in `wt/tools/` on the workstation, outside the repo.

## The problem

Decision 0015's CI job lets a PR into `dev` change a path on `live-paths.txt` once `review/VERDICT.md` is on `dev` and the title has the marker. The operator confirmed VERDICT §7 on 15 December, which asks for more before the five are paused:
- everything the running jobs execute stays closed, including executed files that are not on `live-paths.txt`;
- `src/types/**` and `src/lib/cohort/**` are closed whole;
- fenced files that nothing running reaches may change with the marker, as now.

"This file does not land on `dev` before the fence has learned that rule" (VERDICT §1, answer 3).

**And today the fence blocks nothing.** `live-path fence` is not yet a required check on `protect-dev` (`docs/DEV_SETUP.md` §12: "The fourth, `live-path fence`, waits"; D-48, gap 1). A red run does not stop a merge. So making it required is a precondition of the whole design, not a detail.

## The rule (a new decision, 0017, amending 0015)

| Set | What is in it | A PR that changes one passes when |
|---|---|---|
| **Closed until the pause** | The computed closure below, plus the hand-kept list | `review/VERDICT.md` and a live pause record are both on `dev`, and the title has the marker |
| **Fenced, not executed** | `live-paths.txt` minus the closed set | `review/VERDICT.md` is on `dev` and the title has the marker (0015 as it is) |
| **Everything else** | New paths, docs, tests, pages nothing running imports | Always (the usual review) |

- **The local hook does not change.** `guard-paths.sh`, `QT_ALLOW_LIVE_EDITS` and the hook's reading of `live-paths.txt` stay as decisions 0004 and 0006 set them; the guards are frozen. So a session can edit one of the unfenced executed files, but it cannot merge the edit before the pause.
- **New paths for the new engine and the bench are open.** They join `live-paths.txt` when they first open a paper position (VERDICT §7). The job only warns on a change to that file (`live-path-fence.sh:81`), but it is the frozen guard's list, so the change is the operator's call (proposal 3, V6).
- **0015's emergency override is unchanged,** and covers the new check too.

## The closed set

**Computed, read-only** (`wt/tools/closure.py` at `0a2c577`, whose `src/` and `scripts/` equal `dev`'s). It runs `tsc --listFilesOnly` on a tsconfig that extends the repo's and names 16 entry points:
- the seven routes the installed crons call: scan, manage, heartbeat, alpha decay, reconcile, OANDA positioning and the sentiment prune;
- the kill switch's `/api/admin/flatten-algo`;
- the three scripts installed wrappers run: `m1-progress.ts`, `snapshot-broker-health.ts` and `cohort-report.ts`;
- `middleware.ts`;
- the two server actions that can scan or close a position: `algorithms/actions.ts` and `paper-trading-actions.ts` (D-29);
- **the two server actions that write rows the five read** (added after the second pass):
  - `algorithms/watchlist-actions.ts`, which clears `auto_paused` on `algorithm_watchlist` (`:106-112`);
  - `portfolios/actions.ts`, which writes `portfolios` and `algorithms.portfolio_id`, which the scan's portfolio halt reads (`:23-78`).

  Both pages are kept, so deleting them is not the answer.

The first review checked the first 14 against every installed wrapper's URL or script. `ops/crontab` has 12 jobs. The other two, `ops-health` and `backup`, run from installed copies under `/usr/local/lib/quanttrader` (`ops/crontab:18-19`). They are infrastructure (decision 0006) and reach no engine code.

**The result is 169 files.** 147 are on `live-paths.txt`. 22 are not:
- the 16 that VERDICT §7 names or covers;
- three it does not name: `src/lib/supabase/get-authed-user.ts`, `src/lib/utils/pnl.ts` and `src/lib/validators/trade.ts`;
- three the two added actions bring in: the actions themselves and `src/types/watchlist.ts`.

The added actions also bring `src/lib/market-data/finnhub.ts`, which is fenced, into the executed set.

The five dynamic `import()` calls in the closure are all literal, so the listing follows them.

**The hand-kept part**, because the listing cannot see it. Each entry is a glob, and each is closed whether or not the file exists today:

| Glob | Why |
|---|---|
| `src/types/**`, `src/lib/cohort/**` | Closed whole by VERDICT §7 as the operator confirmed it. The computed set holds only 7 of the 12 and 5 of the 11 |
| `ops/crontab`, and the ten installed `scripts/*-cron.sh` | Their lines start and stop the jobs (§7) |
| `supabase/migrations/**` | §7 |
| `package.json`, `pnpm-lock.yaml`, `pnpm-workspace.yaml`, `.npmrc`, `tsconfig.json` | The dependencies, their install scripts at deploy (`scripts/ops/deploy.sh:209`) and module resolution |
| `next.config.*`, `babel.config.*`, `.babelrc*` | Next loads a `next.config.js` or `.mjs` ahead of `next.config.ts` (`next/dist/shared/lib/constants.js:359-362`), and Turbopack applies Babel when a Babel config exists (`next/dist/docs/01-app/03-api-reference/08-turbopack.md:77`) |
| `{,src/}{middleware,proxy,instrumentation,instrumentation-client}.*` | Next runs these by name, with any page extension (`next/dist/build/index.js:613-615`). `proxy` is Next 16's name for middleware (E12) |
| `.env*` (committed files only) | A committed `.env.production` would set a variable the host's env file leaves unset |
| `src/app/(auth)/login/**` | `resume.sh:30` and `deploy.sh:245` check that page, and the kill switch's resume relies on it |
| `.github/workflows/**`, `scripts/ci/**` | The check's own machinery (below). Without it a PR could switch the check off in its own copy (D-48, gap 3) |
| `scripts/ops/deploy.sh`, `ops/systemd/quanttrader.service` | The deploy's install and build steps (`deploy.sh:209`, `:215`; the driver streams it from `origin/dev`) and the unit that sets the runtime both change what the five run without touching an executed file. They are infrastructure under decision 0006, so closing them is an exception to 0006 that 0017 states. A fix to either before the pause uses 0015's emergency override |

**What closing the machinery costs:** action-pin updates, the nightly and dead-man workflows, and any fence bug fix all wait until the pause, or use 0015's emergency override. Proposal 3 puts the pause months away (V0), so this is a real cost, accepted for a fence that cannot be switched off from inside a PR.

**Two rules the list alone cannot express:**
- **No shadowing.** A new file with the same path, minus its extension, as a closed file is itself closed. The bundler can load `x.js` or `x.tsx` beside an imported `x.ts`, while `tsc` lists `x.ts` (`next/dist/build/webpack-config.js:573-581`; for Turbopack this is inferred from its docs, not tested).
- **Literal match.** Closed paths are compared as literal strings, not as globs, except the hand-kept globs above. The fence today lower-cases paths and matches globs (`live-path-fence.sh:74,93`), so a path such as `[algoId]` would never match itself.

**One gap the fence cannot close, noted for the record.** The three tsx-run wrappers call `pnpm dlx tsx` (`cohort-report-cron.sh:43`, `broker-health-snapshot-cron.sh:52`, `m1-band-check-cron.sh:52`). That fetches tsx at run time instead of using the locked one. It changes nothing a PR can merge, and it goes to DEBT.

**How the list stays current:**
- It is committed as `scripts/ci/closed-until-pause.txt`, generated by `scripts/ci/executed-closure.mjs` with the TypeScript compiler's API. No new dependency is needed.
- **The closure check runs in its own job** in a closed workflow, required by L2 below. It installs with `pnpm install --frozen-lockfile` directly and calls the script directly. It never runs `make install` or anything from the PR's Makefile, so PR-controlled code does not run before it in the same workspace. The Makefile can stay open.
- The check fails when the PR's own tree executes a file the committed list lacks. A PR that makes a new file executed must therefore change the list. The list is closed, so that PR waits for the pause.
- **The shadowing and by-name checks need only file names,** so they run in the fence job itself, from `dev`'s copy (`pull_request_target`), which reads the PR's changed paths through the API as it does today.
- The fence job reads the list from `dev`, as it reads `live-paths.txt`. A PR cannot loosen it for itself.

## The pause record

**Its shape.** One row in `docs/decisions/deploys.md`, in a fixed form that the job parses:
- the What column starts `[five paused]`;
- the five algorithm ids are listed, and must equal the five in `scripts/ci/the-five.txt`. That file is closed and written once, in PR A, from the ids the parity record names;
- the note gives the row count the statement returned, `5 rows`.

**Withdrawing it.** A row in the same shape starting `[five unpaused]` withdraws the pause. Of the rows in either shape, the last in file order wins: the ledger is append-only, so file order is time order.

**What CI cannot see.** Two things can re-activate the five without writing a row:
- `make unpause`, which re-activates exactly the ids the kill switch saved (`unpause.sh:2-3`) and writes only the host's `deploys.log`;
- the dashboard's `updateAlgorithm`.

So decision 0017 states a rule: **the five are never re-activated before an `[five unpaused]` row has merged.** The job cannot enforce that rule. A planned or failed pause carries no `[five paused]` row at all.

**Both routes write it:**
- **Waiting for the open positions to close, then one decision-0012 statement.** This is the default (VERDICT §1, answer 2: the kill switch is not a routine end). The session writes the row with the statement's `returning` output, as 0012 requires.
- **The kill switch,** only if the operator chooses it. Its own line goes to the host's `deploys.log` (`kill-switch.sh:226`). The session copies its `KILL` result into a `[five paused]` row in `deploys.md`.

**Its PR** is a docs PR with that row, opened after the pause. The review checks the row against the output. It merges before any closed-set PR, and the job enforces the order because it reads the base: a PR that adds the row and changes a closed file in one go fails.

**What CI cannot check:** the database. It trusts a reviewed ledger row, as everything in the ledger is trusted. If waiting for the two ARB positions (open since 4 December) would hold a PR for long, the session asks the operator then (VERDICT §1, answer 2).

## How the verdict and the branch land

**In this order. Nothing lands before the fence has learned the rule and is required.**

1. **PR A: the fence learns the rule.**
   - Contents:
     - decision 0017, with 0015's Status line and the README index;
     - in the job: the second list, its literal match, the shadowing and by-name checks, and the ledger read;
     - `scripts/ci/the-five.txt`;
     - the generator, the list and the closure job;
     - tests for each set, the pause and unpause rows, a wrong id list, a shadowing file and a bracketed path;
     - DEV_SETUP;
     - a DEBT row for `pnpm dlx` and the limits above.
   - Tooling, so at most three reviews.
   - About 650 lines, of which about 200 are the generated list.
   - It merges after Saturday's deploy has finished, on "merge the queue". The Friday hold stops it before then, and so does step 2's check, which would list new `scripts/ci/` files.
2. **Make `live-path fence` and the closure job required on `protect-dev`.** These are decision 0015's three commands ("Making it required"), which add the context to the ruleset, with the closure job's context added the same way. It is a settings change, so the operator authorises it. 0015's conditions have held since `#364`'s fence run of 15 December. A ruleset read shows the context before step 3.
3. **PR B: `review/VERDICT.md` byte-identical to the audit's, with its index lines** (README and CLAUDE.md say the verdict is in). One docs review, which checks the blob hash.
4. **PR C1 and C2: the audit's text.**
   - **C1, the reports:** `00` to `08`, and `07b`. Also the four drafts in `review/registrations/`, as text, for the operator's read. They become registrations only in the bench's format (proposal 3, B10).
   - **C2, the rest of the record:** `review/log.md`, the status files, `parity-list.md`, `locked-window.md`, the A3 patch as history (07 §10, item 4), and the audit's one ledger row of 25 November.
   - Each file is byte-identical, proven by blob hash. The ledger row is the exception: it is copied verbatim into `deploys.md` and checked by diff, since Saturday's rows will already be there.
   - About 3,900 and 1,500 lines. Each is over the ~500 guide, because a verbatim copy is checked by hash, not line by line, and each PR says so.
5. **What does not land:**
   - `review/data/**` and `review/results/**` (below);
   - `review/inputs/**`. Its FTMO symbol data becomes a bench pin in proposal 3's B4, not a file under `review/`;
   - `review/scripts/**`, which compiles only against the old engine (07 §10, item 3);
   - the audit's `review/last-message.md`, a status message.
6. **Keep the branch and tag it:** `audit-round1` at `b4aac5a`, the commit round 1 ran at (VERDICT §5), and `audit-verdict` at the audit's last commit. Both are annotated and pushed with the operator's approval.
   - **What this does not do:** the branch is already public on GitHub, so the hold-out pins are already in the repository's history, and the tags keep them reachable through `git show` or `git grep <tag>`.
   - **What leaving the branch does:** it takes them out of the main checkout's working tree, which is where H0d read them. R4.3 asks that no hold-out bar be readable as text in the repository's tree; the history is a known exception for the operator to accept, or to remove by rewriting the branch, which I do not recommend.
7. **The main checkout returns to `dev`** when the audit's session says its work there is done. It is that session's checkout.

## Where I disagree: the results files (07 §10, item 3)

07 recommends landing "the results JSON". What they carry, counted at `ea71af0` (dates only, never prices printed):
- `review/results/r1-t0-trades.csv` lists the 638 hold-out trades, with entry and exit prices from 2007 to 2014.
- `review/results/r1-t0.json` has 59 lines dated 2007 to 2014. I found no price keys in it, but did not read every value.
- `review/data/holdout-manifest-2026-12-14.json` has 329 lines dated 2006 to 2014, and 480 price-like fields.
- Results dated inside the first locked window (10 July to 28 October 2026) come from the paper record:
  - `paper-replay.json` (107 lines);
  - `ftmo-break.json` (56);
  - `phase3-regime.json` (21);
  - `r1-forward.json` (10);
  - `data-quality.json` (4);
  - `intrabar-h1.json` (2).
- **A plain price match cannot settle it.** At two decimals, 6,986 numbers in the in-sample `phase3-trades.csv` match some hold-out or locked price by chance, because the ranges overlap. A real check pairs dates with prices, which is R4.3's job.
- **Recommendation:** results stay on the branch until the protected store and its check exist (proposal 3, B11). Then those that pass land.
- The 21 Markdown files at `ea71af0` had no line pairing a hold-out date with a price-like number. 07b and the four drafts are to be checked the same way before C1.
- **`dev` already holds locked-window bars** (the second pass's finding). The canonical M30 pin has 40 bars dated 10 July 2026, from 01:00 to 20:30 UTC, and the H1 pin runs to 20:00 UTC that day. The window starts at 10 July 01:00 UTC (`review/locked-window.md`). This is for the audit and the operator to rule on (proposal 3, open decision 4).

## Not checked

- A build that tests each bypass above. They are read from Next 16.2.4's code and docs; Turbopack's resolution order is inferred.
- The `protect-dev` ruleset itself (proposed as step 2's read).
- Decision 0012's text against the row shape above.

## Review

**First pass,** in a fresh context. Everything is fixed above:
- **High 1, fixed:** the fence is not required yet, so the design was not a gate. Step 2 now makes it one before the verdict lands.
- **High 2, fixed:** Next runs files `tsc` does not see. The globs above, the no-shadowing rule and `.env*` cover them.
- **Medium 3, fixed:** the check ran through the PR's own Makefile and CI. It now runs from `ci.yml`, and `.github/workflows/**` and `scripts/ci/**` are closed.
- **Medium 4, fixed:** the pause row could be fooled and could not be withdrawn. It has a fixed shape now, an unpause row, and one definition for both routes.
- **Medium 5, fixed:** the draft was stale against `886ef49`. Waiting is the default; 07b and the drafts are placed.
- **Medium 6, fixed:** §7 closes `src/types/**` and `src/lib/cohort/**` whole.
- **Lows, all fixed:**
  - the date counts;
  - the hash proof for the ledger row;
  - what the tags keep;
  - `pnpm dlx`;
  - the literal match;
  - two contradictions;
  - the 12 jobs and `/login`.
- **One finding not adopted:** the review suggested closing the validate page's actions, which can rewrite a paper algorithm's rules (`validate/actions.ts:219-251`). Proposal 3 deletes that page before the pause (X5). Closing it would delay that deletion, and deleting it removes the capability.

**Second pass,** after the first pass's fixes. Four Mediums, fixed:
- **The closure check still ran after the PR's own `make install`.** It now has its own job, with a direct frozen install, and the name-only checks run in the fence job.
- **The pause record failed open.** The five ids now live in a closed file, "latest" is file order, and 0017 states that the five are never re-activated before an unpause row merges.
- **The deploy script and the service unit could change what the five run.** Both are closed, as a stated exception to decision 0006.
- **Two kept server actions write rows the five read.** The watchlist and portfolios actions are now entry points of the closure: 169 files, 22 unfenced.

Four Lows, fixed:
- the cross-references to proposal 3;
- `kill-switch.sh:226`;
- the cost of closing the CI machinery;
- `live-paths.txt` as the operator's call.
