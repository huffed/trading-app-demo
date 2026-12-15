# Proposal 3: Phase E, re-planned on the verdict

For the operator's message of 15 December, item 3. This is a proposal for the operator's read before anything is built.

- **Revised twice.**
  - The first review found four Highs.
  - A second pass, after the fixes, found two more Highs and five Mediums.
  - All are fixed below. Decision 0013 allows a docs file no third review, so the last fixes are checked by me only, against the evidence the second pass gave. "Review" at the end has the list.
- **Read at:**
  - the audit's branch at **`886ef49`**: `review/VERDICT.md`, with the operator's answers of 15 December in §1, §4 and §8; `review/07-bench-requirements.md`, with R3.2, R4.5, R4.6 and R6.1 to R6.3 added; `07a`, `07b`, `08`, `locked-window.md` and the four drafts in `review/registrations/`;
  - `dev` at `5bd8470`.
- **Its shape is the operator's:**
  1. delete first;
  2. the engine's offline half and the bench before the live adapter;
  3. Part 1 for the kept areas only;
  4. research as soon as the offline half passes 07's proofs;
  5. then the live adapter, with a placebo rule on paper beside research.

  The audit's record of 15 December adds three things:
  - the multi-market design is prepared beside the first gold round, so the cross-instrument requirements are in the first build;
  - waiting for open positions is the default way to pause;
  - the crons that were to be decided later are decided at the pause, in one crontab change.

## The one fact that orders everything

Proposal 1 sorts every PR into one of three sets:
- **Open:** new paths, docs, and files nothing running reaches.
- **Marker:** on `live-paths.txt` but not executed. It may merge once the verdict is on `dev`, with the title's marker.
- **Closed:** executed (169 files from 16 entry points, `wt/tools/closure-0a2c577.txt`) or on proposal 1's hand-kept list. It may merge only after the five are paused.

The hand-kept list includes, among other things:
- `src/types/**` and `src/lib/cohort/**`, whole;
- `package.json` and `tsconfig.json`;
- `supabase/migrations/**`;
- `.github/workflows/**` and `scripts/ci/**`.

**So "delete first" has two halves:**
- What nothing running reaches is deleted at once.
- What the five execute is deleted when the old engine retires, in an order that keeps every PR green. Deleting it piece by piece earlier would change what the five run, which ends their record.

**When the pause comes.** The first closed PR is the live adapter's migrations (V1), provided the bench needs no closed file. B1 is designed for that:
- the bench runs through `make` targets and `pnpm exec tsx`, so `package.json` gets no new script;
- its strict settings are in standalone tsconfigs under `src/engine/` and `src/bench/`, checked by an extra `tsc -p` step in `make typecheck`, so the root `tsconfig.json` gets no project reference;
- its tests run inside `make test` (vitest already includes `src/**/*.test.ts`), so `ci.yml` does not change;
- it adds no dependency.

If a B PR ever needs a closed file, it waits for the pause, or the operator moves the pause earlier. The five run, as a free parity record, until V1.

## The stages

**Columns:**
- "Lines" is an estimate.
- "Fence": open, marker or closed.
- **"Proof"** is what the PR shows besides two standing checks:
  - `make check` is green;
  - for any PR touching no closed file, `make backtest` prints MATCH and the closed list is unchanged (proposal 1's CI step).

### L. Landing, from the Sunday after the window (proposal 1)

| # | PR or step | Lines | Fence | Proof |
|---|---|---|---|---|
| L1 | The fence learns the rule: closed list, the five's ids, pause and unpause rows, decision 0017 | ~650, of which ~200 generated | open | Tests for each set; the generator reproduces the list. At most three reviews |
| L2 | `live-path fence` and the new closure check made required (decision 0015's commands). A settings change you authorise | — | — | A ruleset read shows both contexts |
| L3 | `review/VERDICT.md` at the audit's final commit, with its index lines | ~530 | open | The blob hash equals the audit's |
| L4, L5 | **L4:** the audit's reports, 07b and the four drafts. **L5:** its log, statuses, parity list, `locked-window.md`, the A3 patch and its ledger row | ~3,900 and ~1,500 | open | Blob hashes; the ledger row by diff. Results and data stay on the branch |
| L6 | `MODERNISATION.md` rewritten to this plan; Part 2 marked released with the confirmed answers; `ROADMAP.md` marked historical (P12); CLAUDE.md's audit lines | ~300 | open | Docs review |

### X. Deletions nothing running reaches, importers first

Each PR shows three things (VERDICT §9):
- `git grep` finds no other reader;
- the closure is unchanged;
- `ops/crontab` runs none of it.

The root tsconfig covers every `.ts` file outside `scripts/archive` and `scripts/ad-hoc`. So a file goes only after everything that imports it, closed importers included.

| # | PR | When | Lines | Fence |
|---|---|---|---|---|
| X1 | `enable-broker-mirror.ts`, and its lines in `tests/ops/makefile-host-targets.test.ts:184-189` (D-33, P19) | after L3 | −150 | open |
| X2 | The five `deploy-*` scripts and `validate-algo.ts`, with the `validate-algo-monthly` wrapper and the tests that read them | after L3 | −2,300 | marker |
| X3, X4 | P7's 42 unfenced research scripts, among them the 18 or more that import `algo-search` or `features`, and the two runners with their rows in `scripts/dev/checked-scripts.mjs`. Results files go only by your call (E11); `spread-model-2026-09.json` stays | after X2 | about −10,000 | open |
| X5 | The dead pages and their hooks:<br>• journal, trades, performance and backtest (the card's use in `algo-setup-zone.tsx:20` goes with it);<br>• validate;<br>• the Reports tabs for M1, search and eligibility, with their imports in `reports/actions.ts:6-7`.<br>Closed files stay until O: the route entries in both middleware files, and `live-mirror-eligibility.ts` and `m1-evidence` under `src/lib/cohort/**` | after L3 | −2,700 | open |
| X6, X7 | The search machinery:<br>• `src/lib/algo-search` and `combinatorial-search*`;<br>• the `combinatorial-search` and `walk-forward` admin routes;<br>• the `wfo` and `quarterly-cycle` routes;<br>• the `walk-forward-opt` and `quarterly-research-cycle` wrappers;<br>• anything else on the marker list X1 to X5 leave behind.<br>**Not `src/lib/features`:** the closed `src/lib/cohort/quarterly-cycle.ts:34` imports it, so both wait for O | after X3 to X5 | about −8,700 | marker |
| X8 | The old `validate-preregistration.ts`, its `prereg-expiration` wrapper and its test, replaced by B10 | after B10 | −600 | marker |
| X9 | `src/lib/stats`, after B13 to B15 have their copy and X3 to X8 have removed its last importers. The tests of two wrappers live in that folder, `broker-health-snapshot-cron.test.ts` (an installed wrapper) and `broker-spread-sampler-cron.test.ts`; they move to `tests/ops/` first | after X8 and B15 | −1,600 | open |

The tables the dead pages read are dropped in O, after hashed exports, as production writes in a window.

### B. The engine's offline half and the bench (new paths; open; beside X)

**Where:**
- `src/engine/` holds what bench and trading share.
- `src/bench/` holds the offline adapter.
- Each has a standalone strict tsconfig (P17's flags) and meets the strict ESLint set from its first commit.
- Nothing under `src/bench/` is imported by a route, so Next never builds it.
- One repository, one install and one CI. The live adapter later imports `src/engine/` exactly as the bench does (R1.1).

**In dependency order, so that each proof needs only what earlier PRs built:**

| # | PR | Requirements | Lines | Proof (07's, as tests) |
|---|---|---|---|---|
| B1 | Skeleton: folders, the two tsconfigs, `make bench`, `make bench-check`, README | P17 | ~200 | A planted unchecked index fails |
| B2 | Clocks: New York, FTMO's platform and Prague (R3.1). The named times (R3.2):<br>• London's open, the LBMA auctions and London's close;<br>• Tokyo;<br>• the COMEX gold and silver and the NYMEX platinum settlements, the NYSE close and the release times;<br>• the Xetra close.<br>Each source is read from the exchange and pinned in the manifest. The Tokyo close and the settlement times are checked before any rule uses them | R3.1, R3.2 | ~500 | Table-driven tests on every DST change from 2007 to 2027 in each zone, with a case for each split-DST week, run under UTC and another zone |
| B3 | Pins for any instrument, with manifest and hash (`review/scripts/lib/pins.ts`); the data-quality report (`data_quality.py`, in TypeScript); a missing or changed pin fails closed | R4.1, R4.4, R2.8 (offline half) | ~450 | A one-byte change is refused; the report is written for every pin |
| B4 | Instrument specifications from FTMO's pinned symbol data (07b), for gold and the multi-market list. The session table comes from this week's `tradingHours` rows and exchange calendars, and holidays from FTMO's notices. The lot step, minimum lot and triple-swap day are not in FTMO's data (07b), so they are marked unverified until open decision 3 | R4.2, R2.5 | ~350 | Each field traced to the pin; gold's break and weekend times |
| B5 | Bars: the look-ahead trap; higher timeframes only once closed, on the venue's grid | R1.1(b), R1.2 | ~400 | A peeking rule fails; the daily bar seen at 16:59, 17:00 and 17:01 New York, in a normal week and in each kind of DST week |
| B6, B7 | Fills and costs:<br>• the side of the book;<br>• the stop first, settled by finer bars where pinned;<br>• gaps and breaks;<br>• the gap-trading refusal, including before holiday closes;<br>• every bench fill's source, and no fill without data;<br>• the spread table's type, tested on a test table;<br>• slippage and commission;<br>• swap as a dated table, with the rate model for history (`lib/swap.ts`) | R2.1 to R2.8 (bench half), R2.4 | ~450 each | 07's hand-worked bars; refusals at Friday 15:00 New York and an hour before a holiday close; a triple-swap night by hand, long and short |
| B8 | Sizing and the account:<br>• the lot step, minimum and margin, with hand-worked sizes at the minimum, under it and at the margin limit;<br>• rules sharing an account;<br>• the daily loss from the balance at Prague midnight;<br>• the max-loss floor | R2.9, R1.5 (account half), 07 §11 halts | ~450 | The sizes; a hand-worked halt day in a split-DST week |
| B9 | The rule interface and the runner's core:<br>• a pure rule, with intents;<br>• time and wall-clock exits;<br>• trade caps;<br>• the personal daily stop;<br>• one list of exit reasons | R1.1, R1.3, P1 | ~450 | Each exit type on each side; a second rule's loss trips the account's limit; doubling the spread table lowers a test rule's mean R (R2.1(c)) |
| B10 | Registration, the two ledgers and the runner's refusals: the hash check, no sweep entry point. P7's `validate-preregistration` is rebuilt here; the old one goes in X8 | R1.4, R5.1 to R5.4, §9 | ~450 | One test per refusal; one ledger entry per cell |
| B11 | The protected store, covering the hold-out and **both** locked windows. Their pins are brought from the audit's branch compressed and opened only by the runner, after B10's ledger row | R4.3 | ~350 | No hold-out or locked-window bar is readable as text in the tree; the ledger row comes before the first bar. Needs open decision 4 first (the 10 July bars) |
| B12 | Data the bench needs that does not exist yet:<br>• OANDA's bid and ask history, from which the spread tables by half-hour are built (proposal 2), with Dukascopy's ticks as a check for gold;<br>• M30 pins for the multi-market draft's other markets.<br>Raw data that crosses a protected period goes into B11's store; only aggregated tables enter the tree. Each pull is a download, so I ask you first. Its own client; `oanda.ts` is closed | R2.1, R4.1, R4.6 (history) | ~450 | Tables hashed and named in a result; the leak test of B11 passes |
| B13 to B15 | The statistics library, from round 1's code (07 §6, §10):<br>• the bootstrap and the deflated Sharpe (`src/lib/stats`, copied);<br>• power, bets (two rules on one bar count once) and the three outcomes;<br>• the doubled-cost run and the no-edge rows (R6.1);<br>• the placebo sampler (`r1-d1.ts`) and the comparators (`r1-d2.ts`);<br>• the mechanics checks (`lib/r1-checks.ts`);<br>• the cross-instrument day-block bootstrap (R6.2), and the day unit with the effective number of markets (R6.3);<br>• the challenge path on the Prague day | R6, R6.1 to R6.3, R1.5 (bet half) | ~450 each | In-sample swap-A mean 0.255 and its interval; D1's in-sample p of 0.0030 at seed 42 (see "Where I disagree", 4); Bailey and López de Prado's worked example; R6.2 and R6.3 on generated correlated data; a hand-worked challenge month across a split-DST week. The round-1 inputs are in-sample fixtures exported from the audit's branch, hashed, and checked by B11's leak test |
| B16 | The one-page result, generated | 07 §8 | ~250 | Every field present |
| B17 | Self-tests: random walk and planted edge | R7.1, R7.2 | ~350 | 200 seeded series; two planted sizes at two rates |
| B18 | Twenty or more hand-worked trades, committed as a table with each step | R7.3 | ~450 | Matched to the cent |
| B19 | The independent replica of the runner and the fill model, importing nothing from `src/engine/` | R7.4 | ~450 | Trade for trade on a registered run; a mismatch refuses the result |
| B20 | `make bench-accept`: every 07 proof above, inside `make test`. It lists any specification field still unverified. **Research starts when it is green** | all | ~100 | Green in CI's existing test step |

**About 20 PRs and 7,900 lines.** At this month's pace on `dev` (25 merges since 17 November, most of them docs), the code PRs would take about 7 to 9 weeks. That is an estimate, not a date.

**R4.5, the event calendar, is not built:** no draft in `review/registrations/` names events.

### Research (after B20)

1. **The first round:** D11 with its drift-hours cell, D4 with London up-break fades as the primary cell, and the settlement-momentum calibration. Each has its in-sample kill before its hold-out leg.
2. **The multi-market design** is prepared beside them and registered straight after, whatever gold shows.
3. **The drafts** become registrations in B10's format.

This is research's work, not this plan's. The bench refuses anything unregistered.

### V. The live adapter and the placebo (after research starts, beside it)

**Two preconditions:**
- **The full window with #342.** The live tick must stop on the kill switch, and #342 carries the switch's fixes D-27, D-28 and D-35, and its paper re-test.
- **A venue quote source** (open decision 3). 07 §11 says the venue's quotes or none, so V4 cannot run without one.

| # | PR | Lines | Fence | Proof |
|---|---|---|---|---|
| V0 | **The pause.** Waiting for the open positions to close is the default; if that would hold V1 for long, the session asks you then. The kill switch only by your choice. The record is pinned and hashed, the forward test reported once more, and the `[five paused]` row written | docs ~100 | open | The statement's `returning` rows |
| V1 | Migrations for the new engine's tables: positions; fills with the model's and the venue's price and the source; events. CHECKs generated from the engine's lists; one open position per rule and instrument, by index | ~450 | **closed** | A fill row without a source is refused (R2.7); two concurrent opens make one row; the B9-style contract test on the generated lists |
| V2, V3 | The scheduler: its own tick process on a systemd timer, not a Next route | ~450 each | open | One test per 07 §11 row, below |
| V4 | The paper venue: quotes from the chosen source; the model's and the venue's fills recorded side by side | ~450 | open | Fill rows show the venue as their source |
| V5 | The kill switch also stops the new tick's timer, and `/api/admin/flatten-algo` is pointed at the new engine's flatten (E4's four steps). Installed in a window, then the paper re-test | ~250 | closed (the route) | The runbook's paper re-test |
| V6 | The placebo rule (D1's random entries at minimum size), registered, then installed in a window | ~300 | open | Its first paper position |
| V7 | Decision parity on a recorded week | R7.5, ~300 | open | The same decisions on the same bars |

**What V2 and V3 test, one test per 07 §11 row:**
- every outbound call has a timeout, and ticks never overlap (a lock);
- once per bar close, at the close;
- no entry decision without bars, while **an exit needs only a price**;
- the feed half of R2.8: nothing, a 429 and a 200 error body each end in no decision and one alert;
- pausing a rule never orphans its position;
- broker calls live only in the scheduler's module, never in a server action;
- alerts on money and data;
- **R1.1(a):** the rule reached through the bench and through the live adapter is the same function object.

**After V6's first position,** the new engine's paths join `live-paths.txt`. That file is the frozen guard's list, so you decide it then.

**Why a tick process and not a route.** A route runs inside the web service, which the host's daily upgrade restarts (D-50). A one-shot process on a timer is not touched by that restart, and a missed tick runs at the timer's next firing. That is D-50's end state, reached by design.

### O. The old engine retires (after V0, and after V5 for the engine itself), keeping every PR green

1. **One crontab change, in a window** (VERDICT §1, answer 5):
   - the old engine's lines are retired: scan, manage, heartbeat, the M1 band check, the sentiment prune and alpha decay;
   - the crons that were to be decided later are decided: OANDA positioning, the cohort report, reconcile and broker health.

   The healthchecks.io ping moves to the new tick first.
2. **The old engine's importers go first:**
   - the golden replay (`tests/golden/`);
   - the E0 tests and their helpers;
   - `scripts/regime-report.ts`;
   - a decision on `build-spread-model.ts` (Later, imports `pinned-eval.ts`).

   **Then `pinned-eval.ts` goes.**
3. **Then the engine, one area per PR, after V5** (`flatten-algo` imports `scan/flatten.ts` until V5 re-points it):
   - the LLM paths;
   - the self-modifying paths, with alpha decay and the drift tab's section;
   - the news veto, and `finnhub.ts` with the watchlist action's use of it;
   - M1 (`m1-progress`, `m1-evidence`, `m1-baseline` with the headline's new start date, and `live-mirror-eligibility`);
   - `quarterly-cycle.ts` and then `src/lib/features`;
   - sentiment, with its route and SQL function;
   - the Twelve Data quote path;
   - the rule format and gate ladder;
   - `src/lib/scan` and the cron routes;
   - the old risk layer;
   - the stale route entries in the middleware files.

   **Market data goes last, after the patterns decision:** the 23 pattern files import it, and the patterns are Later.
4. **Table drops,** each after a kept, hashed export, as production writes in a window. Then P20's baseline migration, checked by the D.6 drill.
5. **The other "Later" rows** are decided as their condition arrives: brokers and mirroring, analytics, chart, the remaining Reports tabs, the archives, and the 1,054 `algorithms` rows.

### T. Part 1, kept areas only (never in the bench's way)

| Item | When |
|---|---|
| E1, whole-tree Prettier | On open paths after X; the rest after O |
| E12, Next 16 | After V0 (`middleware.ts` is closed) |
| E6, E7, E9 | Kept code only (auth, settings, constants, utils, validators, Supabase clients, types); the closed ones after V0 |
| E11 | Any time; artifacts by your call |
| E3 | Mostly done by X and O; the remainder after O |
| Dropped | E2, E4, E5, E8, E10 (VERDICT §8, item 3); E2b (see "Where I disagree") |
| Frozen | E0: no new scenarios (operator, 15 December); its tests go in O |
| Needs you | E13: it changes hooks, which are frozen |

**The cost of closing `.github/workflows/**` and `scripts/ci/**` until V0:** action-pin updates, the nightly and dead-man workflows, and any fence bug fix all wait for the pause, or use decision 0015's emergency override.

## Where I disagree, or see a risk

1. **The results files** (07 §10, item 3). Some carry hold-out trades with prices. Proposal 1 keeps them on the branch until B11's check exists.
2. **`dev` already holds locked-window bars as text.** `scripts/canonical/data/xau-usd-m30-pinned.json` has 40 bars dated 10 July 2026, from 01:00 to 20:30 UTC, and the H1 pin runs to 20:00 UTC that day. `review/locked-window.md` starts the window at 10 July 01:00 UTC, and says every gold pin ends on 9 July.
   - This is the second pass's finding; I confirmed the M30 pin's last bar.
   - Pins are immutable, so trimming them means new pins as new files.
   - It is the audit's and your ruling (open decision 4). B11's leak test fails until it is settled.
3. **R7.4's replica on "every registered run."** A replica of each rule before its cheap in-sample kill doubles the cost of rules that will mostly be killed.
   - **I propose:**
     - the replica of the runner and fill model at B19;
     - each rule's own replica before its hold-out leg;
     - also before a kill stands, when the kill lands within a quarter of the line.
   - **The cost:** a bug in a rule's own code that understates its in-sample result could kill it unseen. A rule killed far below the line is not re-checked.
4. **R6(a)'s D1 figure.** The bench does not port the five. So the placebo sampler can only be checked on a test rule that carries the five's daily-bias gate and their exits, against the in-sample trades exported from the audit's branch.
   - The bench reads the bias only from closed bars (R1.2), where the old backtester read it one session staler (A6).
   - So the sampler's p will match 0.0030 within its Monte Carlo error at best, not exactly. Only the p arithmetic can be checked exactly, on the exported draws.
5. **E2b is dropped,** where VERDICT §8 kept it conditional on the five running long. It logs inside the old engine's money path, which is executed, so it would end the record it is meant to serve. The new engine raises instead (P3).
6. **P17's form.** Standalone strict tsconfigs rather than a project reference, until the pause, because the root `tsconfig.json` is closed. The effect is the same; the reference is added in O.
7. **No new dependency before the pause.** `package.json` is closed. If the bench needs one, the pause moves earlier, by your call.
8. **E13, and adding the new engine's paths to `live-paths.txt`,** both touch the frozen guards, so both wait for you.
9. **R4.6 if no quote source is chosen.** 07 asks for a logger from now. Without a source there is none, and R2.1's tables stay OANDA's (proposal 2). The live adapter needs a venue source anyway (07 §11), so the choice cannot be avoided, only deferred to V.

I see no reason against the order itself. Everything built before the pause is in new paths. Everything deleted before it is unreachable from what runs. So the five's record and the bench do not get in each other's way.

## Open decisions, each with a recommendation

1. **This plan's order:** approve it as Phase E's order. Recommended: yes, with L first.
2. **R7.4's timing** (above). Recommended: yes, if the audit agrees.
3. **The quote source and the platform read** (R4.6; 07b). Recommended: say which accounts the existing MetaApi connection holds. If one is an FTMO account, use it read-only: the repo's own sampler already reads quotes that way (proposal 2), and the platform read also gives the lot step, the minimum lot and the triple-swap day.
4. **The 10 July bars in `dev`'s M30 and H1 pins.** Recommended: the audit rules on them; if they are in the window, new trimmed pins are made as new files before B11.
5. **The protected store** (B11): compressed files that only the runner opens, after its ledger row, rather than encryption with a key to keep. Recommended: compressed.
6. **The full window's date for #342,** now V's precondition. Recommended: a January weekend after L3.

## Not checked

- The closure of the dashboard pages beyond the four server actions now in it (VERDICT §9 says the same).
- The line counts: X2, X5 and X6/X7 are `wc -l` on the files named; X3/X4 is estimated from the 62 scripts' total.
- OANDA's bid and ask coverage for the multi-market instruments, and where the Dukascopy ticks of March to September are stored.

## Review

**First pass,** on `98c73ed`. Four Highs, fixed:
- O's order now deletes importers first;
- X's order puts scripts and pages before the search machinery;
- B no longer touches `package.json` or `tsconfig.json`;
- the plan is re-based on `886ef49`.

Its Mediums and Lows are fixed too:
- the quote source is an open choice;
- the 07 rows that were unmapped or misplaced are placed;
- B's internal order;
- X5's closed files;
- the kill switch before the placebo, and #342 before V;
- `src/lib/stats` in X;
- the counts;
- E2b and R7.4 under disagreements.

**Second pass,** on `3edb7bb`. Two Highs:
- **`quarterly-cycle.ts`, closed, imports `src/lib/features`:** `features` now waits for O.
- **R4.3 covers the locked windows, and `dev` already breaks it:** B11 now covers both windows, B12's pulls are routed into the store, and the 10 July bars are disagreement 2 and open decision 4.

Five Mediums, fixed:
- X8 removes the old pre-registration script, the last importer X9 needed, and X9 moves two wrapper tests out first;
- B is re-ordered so the runner and ledger come before the proofs that need them;
- R6(a)'s D1 check is stated as a disagreement;
- B20 runs inside `make test`, not a new CI job;
- the watchlist and portfolios actions are now closed (proposal 1), so `finnhub.ts` waits for O.

Lows, fixed:
- the two extra settlements;
- R4.5 marked unbuilt;
- X8's marker label;
- `locked-window.md` in L5;
- O's engine after V5;
- B20 lists unverified fields.
