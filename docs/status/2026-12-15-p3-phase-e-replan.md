# Proposal 3: Phase E, re-planned on the verdict

For the operator's message of 15 December, item 3. This is a proposal for the operator's read before anything is built.

- **Revised after one review in a fresh context.** It found four Highs, which are fixed; "Review" at the end has the full list.
- **Read at:**
  - the audit's branch at **`886ef49`**: `review/VERDICT.md`, with the operator's answers of 15 December recorded in §1, §4 and §8; `review/07-bench-requirements.md`, with R3.2, R4.5, R4.6 and R6.1 to R6.3 added; `07a`, `07b`, `08`, and the four drafts in `review/registrations/`;
  - `dev` at `5bd8470`.
- **Its shape is the operator's:**
  1. delete first;
  2. the engine's offline half and the bench before the live adapter;
  3. Part 1 for the kept areas only;
  4. research as soon as the offline half passes 07's proofs;
  5. then the live adapter, with a placebo rule on paper beside research.

  To that the audit's record of 15 December adds:
  - the multi-market design is prepared beside the first gold round, so the cross-instrument requirements are in the first build;
  - waiting for open positions is the default way to pause;
  - the crons that were to be decided later are decided at the pause, in one crontab change.

## The one fact that orders everything

Proposal 1 sorts every PR into one of three sets:
- **Open:** new paths, docs, and files nothing running reaches.
- **Marker:** on `live-paths.txt` but not executed. It may merge once the verdict is on `dev`, with the title's marker.
- **Closed:** executed or hand-kept closed. It may merge only after the five are paused.

The closed set includes, among other things:
- `src/types/**` and `src/lib/cohort/**`, whole;
- `package.json` and `tsconfig.json`;
- `supabase/migrations/**`;
- `.github/workflows/**`.

**So "delete first" has two halves:**
- What nothing running reaches is deleted at once.
- What the five execute is deleted when the old engine retires, in an order that keeps every PR green. Deleting it piece by piece earlier would change what the five run, which ends their record. It would also spend PRs on code the retirement removes anyway.

**When the pause comes.** The first closed PR is the live adapter's migrations (V1), provided the bench needs no closed file. B1 is designed for that:
- the bench runs through `make` targets and `pnpm exec tsx`, so there is no new `package.json` script;
- its strict settings are in standalone tsconfigs under `src/engine/` and `src/bench/`, checked by an extra `tsc -p` step in `make typecheck`, so the root `tsconfig.json` gets no project reference;
- it adds no dependency.

If a B PR ever needs one of those, it waits for the pause, or the operator moves the pause earlier. The five run, as a free parity record, until V1. Nothing in the plan waits for them meanwhile.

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
| L1 | The fence learns the rule: closed list, pause and unpause rows, decision 0017 | ~600, of which ~190 generated | open | Tests for each set; the generator reproduces the list. At most three reviews |
| L2 | `live-path fence` made a required check (decision 0015's three commands). A settings change you authorise | — | — | A ruleset read shows the context |
| L3 | `review/VERDICT.md` at the audit's final commit, with its index lines | ~530 | open | The blob hash equals the audit's |
| L4, L5 | The audit's reports, 07b and the four drafts; then its log, statuses, parity list, A3 patch and ledger row | ~3,900 and ~1,500 | open | Blob hashes; the ledger row by diff. Results and data stay on the branch |
| L6 | `MODERNISATION.md` rewritten to this plan; Part 2 marked released with the confirmed answers; `ROADMAP.md` marked historical (P12); CLAUDE.md's audit lines | ~300 | open | Docs review |

### X. Deletions nothing running reaches (after L3), importers first

Each PR shows three things (VERDICT §9):
- `git grep` finds no other reader;
- the closure is unchanged;
- `ops/crontab` runs none of it.

The root tsconfig covers every `.ts` file outside `scripts/archive` and `scripts/ad-hoc`. So a file goes only after everything that imports it.

| # | PR | Lines | Fence |
|---|---|---|---|
| X1 | `enable-broker-mirror.ts`, and its lines in `tests/ops/makefile-host-targets.test.ts:184-189` (D-33, P19) | −150 | open |
| X2 | The five `deploy-*` scripts and `validate-algo.ts`, with the `validate-algo-monthly` wrapper and the tests that read them | −2,300 | marker |
| X3, X4 | P7's 42 unfenced research scripts, among them the 18 or more that import `algo-search` or `features`. Also the two runners and their rows in `scripts/dev/checked-scripts.mjs`. Results files go only by your call (E11), and `spread-model-2026-09.json` stays | about −10,000 | open |
| X5 | The dead pages and their hooks:<br>• journal, trades, performance and backtest (the card's use in `algo-setup-zone.tsx:20` goes with it);<br>• validate;<br>• the Reports tabs for M1, search and eligibility, with their imports in `reports/actions.ts:6-7`.<br>Their route entries in `middleware.ts` and `src/lib/supabase/middleware.ts` are closed, so they stay until O. `live-mirror-eligibility.ts` and `m1-evidence` are under the closed `src/lib/cohort/**`, so they also wait for O | −2,700 | open |
| X6, X7 | The search machinery, now with no importers:<br>• `src/lib/algo-search`, `combinatorial-search*` and `src/lib/features`;<br>• the `combinatorial-search` and `walk-forward` admin routes;<br>• the `wfo` and `quarterly-cycle` routes;<br>• the `walk-forward-opt` and `quarterly-research-cycle` wrappers.<br>`src/lib/cohort/quarterly-cycle.ts` is closed and waits for O | −10,000 | marker |
| X8 | `finnhub.ts`, and anything else on the marker list that X1 to X7 leave behind | small | marker |
| X9 | `src/lib/stats`, once B14 has its copy and X3 to X7 have removed its last importers (12 scripts and `algo-search`) | −1,600 | open |

The tables these pages read are dropped in O, after hashed exports, as production writes in a window.

### B. The engine's offline half and the bench (new paths; open; beside X)

**Where:**
- `src/engine/` holds what bench and trading share: rules, clocks, specifications, costs, fills, sizing and the account.
- `src/bench/` holds the offline adapter.
- Each has a standalone strict tsconfig (P17's flags) and meets the strict ESLint set from its first commit.
- Nothing under `src/bench/` is imported by a route, so Next never builds it.
- It is one repository, with one install and one CI, and the live adapter later imports `src/engine/` exactly as the bench does (R1.1).

**In dependency order:**

| # | PR | Requirements | Lines | Proof (07's, as tests) |
|---|---|---|---|---|
| B1 | Skeleton: folders, the two tsconfigs, `make bench`, `make bench-check`, README | P17 | ~200 | A planted unchecked index fails |
| B2 | Clocks: New York, FTMO's platform and Prague (R3.1). The named times (R3.2):<br>• London's open, the LBMA auctions and London's close;<br>• Tokyo;<br>• the COMEX settlement, the NYSE close and the release times;<br>• the Xetra close.<br>Each time's source is read from the exchange and pinned in the manifest, and the Tokyo close and COMEX settlement are checked before any rule uses them | R3.1, R3.2 | ~500 | Table-driven tests on every DST change from 2007 to 2027 in each zone, with a case for each split-DST week, run under UTC and another zone |
| B3 | Pins for any instrument, with manifest and hash (`review/scripts/lib/pins.ts`); the data-quality report (`data_quality.py`, in TypeScript); a missing or changed pin fails closed | R4.1, R4.4, R2.8 (offline half) | ~450 | A one-byte change is refused; the report is written for every pin |
| B4 | Instrument specifications from FTMO's pinned symbol data (07b) for gold and the multi-market list. The session table comes from this week's `tradingHours` rows and exchange calendars, holidays from FTMO's notices. The lot step, minimum lot and triple-swap day are absent from FTMO's data (07b), so they are marked unverified until open decision 3 | R4.2, R2.5 | ~350 | Each field traced to the pin; the break and weekend times for gold |
| B5 | Registration, the two ledgers and the runner's refusals: the hash check, no sweep entry point. P7's `validate-preregistration` is rebuilt here, with its `prereg-expiration` wrapper and test | R1.4, R5.1 to R5.4, §9 | ~450 | One test per refusal; one ledger entry per cell |
| B6 | The protected store: hold-out and locked pins brought from the audit's branch compressed, opened only by the runner, after B5's ledger row | R4.3 | ~350 | No hold-out price is readable as text in the tree; the ledger row comes before the first bar |
| B7 | Bars: the look-ahead trap; higher timeframes only once closed, on the venue's grid | R1.1(b), R1.2 | ~400 | A peeking rule fails; the daily bar seen at 16:59, 17:00 and 17:01 New York, in a normal week and in each kind of DST week |
| B8, B9 | Costs:<br>• the spread table's type, and the tables for gold and the multi-market list from OANDA's bid and ask history (proposal 2, item 1), checked against Dukascopy's ticks for gold;<br>• slippage;<br>• commission from the pin;<br>• swap as a dated table, with the rate model for history (`lib/swap.ts`).<br>The pulls are downloads, so I ask you first | R2.1, R2.4, R4.6 (history) | ~450 each | The table is hashed and named in the result; doubling it lowers mean R; a triple-swap night by hand, long and short |
| B10, B11 | Fills:<br>• the side of the book;<br>• the stop first, settled by finer bars where pinned;<br>• gaps;<br>• breaks;<br>• the gap-trading refusal, including before holiday closes;<br>• every bench fill's source;<br>• no fill without data | R2.1 to R2.3, R2.5 to R2.7 (bench half), R2.8 (offline half) | ~450 each | 07's hand-worked bars; refusals at Friday 15:00 New York and an hour before a holiday close |
| B12 | Sizing and the account:<br>• the lot step, minimum and margin;<br>• hand-worked sizes, at the minimum, under it and at the margin limit;<br>• rules sharing an account;<br>• the daily loss from the balance at Prague midnight;<br>• the max-loss floor | R2.9, R1.5, 07 §11 halts | ~450 | Two rules entering on one bar count as one bet, and a second rule's loss trips the account's limit; a hand-worked halt day in a split-DST week |
| B13 | The rule interface and the runner's core:<br>• a pure rule, with intents;<br>• time and wall-clock exits;<br>• trade caps;<br>• the personal daily stop;<br>• one list of exit reasons | R1.1, R1.3, P1 | ~450 | Each exit type on each side |
| B14 to B16 | The statistics library, from round 1's code (07 §6, §10):<br>• the bootstrap and the deflated Sharpe (`src/lib/stats`, copied);<br>• power, bets and the three outcomes;<br>• the doubled-cost run and the no-edge rows (R6.1);<br>• the placebo sampler (`r1-d1.ts`) and the comparators (`r1-d2.ts`);<br>• the mechanics checks (`lib/r1-checks.ts`);<br>• the cross-instrument day-block bootstrap (R6.2) and the day unit with the effective number of markets (R6.3);<br>• the challenge path on the Prague day | R6, R6.1 to R6.3 | ~450 each | In-sample swap-A mean 0.255 and its interval; D1's in-sample p of 0.0030 at seed 42; Bailey and López de Prado's worked example; R6.2 and R6.3 on generated correlated data; a hand-worked challenge month across a split-DST week. The round-1 numbers are reproduced from **in-sample fixtures exported from the audit's branch** (the trade R values and the placebo draws), hashed and checked to hold no hold-out data, because the bench does not port the five |
| B17 | The one-page result, generated | 07 §8 | ~250 | Every field present |
| B18 | Self-tests: random walk and planted edge | R7.1, R7.2 | ~350 | 200 seeded series; two planted sizes at two rates |
| B19 | Twenty or more hand-worked trades, committed as a table with each step | R7.3 | ~450 | Matched to the cent |
| B20 | The independent replica of the runner and the fill model, importing nothing from `src/engine/` | R7.4 | ~450 | Trade for trade on a registered run; a mismatch refuses the result |
| B21 | `make bench-accept`: every 07 proof above in one target. **Research starts when it is green** | all | ~100 | Runs on CI |

**About 21 PRs and 8,300 lines.** At this month's pace on `dev` (25 merges since 17 November, most of them docs), the code PRs would take about 7 to 9 weeks. That is an estimate, not a date.

**Data the bench needs that does not exist yet:**
- M30 pins for the multi-market draft's other markets;
- OANDA's bid and ask history.

Both are downloads, and each needs your yes when its PR is due.

### Research (after B21)

1. **The first round:** D11 with its drift-hours cell, D4 with London up-break fades as the primary cell, and the settlement-momentum calibration. Each has its in-sample kill before its hold-out leg.
2. **The multi-market design** is prepared beside them and registered straight after, whatever gold shows (VERDICT §8; 07).
3. **The drafts** in `review/registrations/` become registrations in B5's format.

That is research's work, not this plan's. The bench refuses anything unregistered.

### V. The live adapter and the placebo (after research starts, beside it)

**Before V0: the full window with #342.** The live tick must stop on the kill switch, and #342 carries the switch's fixes D-27, D-28 and D-35 and its paper re-test. So #342 is a precondition of V, not a side item.

| # | PR | Lines | Fence | Proof |
|---|---|---|---|---|
| V0 | **The pause.** Waiting for open positions to close is the default; if that would hold V1 for long, the session asks you then. The kill switch only by your choice. The record is pinned and hashed, the forward test reported once more, and the `[five paused]` row written | docs ~100 | open | The statement's `returning` rows |
| V1 | Migrations for the new engine's tables: positions; fills with the model's and the venue's price and the source; events. CHECKs generated from the engine's lists; one open position per rule and instrument, by index | ~450 | **closed** | A fill row without a source is refused (R2.7); two concurrent opens make one row; the B9-style contract test on the generated lists |
| V2, V3 | The scheduler: its own tick process on a systemd timer, not a Next route | ~450 each | open | One test per 07 §11 row, below |
| V4 | The paper venue: quotes from the source you choose (R4.6); the model's and the venue's fills recorded side by side | ~450 | open | Fill rows show the venue as their source |
| V5 | The kill switch also stops the new tick's timer, and is pointed at the new engine's flatten (E4's four steps). Installed in a window, then the paper re-test | ~250 | marker | The runbook's paper re-test |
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

**Why a tick process and not a route.** A route runs inside the web service, which the host's daily upgrade restarts (D-50). A one-shot process on a timer is not touched by that restart, and a missed tick runs at the timer's next firing. This is D-50's end state reached by design.

### O. The old engine retires (after V0), in an order that keeps every PR green

1. **One crontab change, in a window** (VERDICT §1, answer 5):
   - the old engine's lines are retired: scan, manage, heartbeat, the M1 band check, the sentiment prune and alpha decay;
   - the crons that were to be decided later are decided: OANDA positioning, the cohort report, reconcile and broker health.

   The healthchecks.io ping moves to the new tick first.
2. **The old engine's importers go first:**
   - the golden replay (`tests/golden/`);
   - the E0 tests and their helpers;
   - `scripts/regime-report.ts`;
   - a decision on `build-spread-model.ts` (Later, imports `pinned-eval.ts`).

   Each of these imports the engine, the backtester or `pinned-eval.ts`. **Then `pinned-eval.ts` goes.**
3. **Then the engine, one area per PR:**
   - the LLM paths;
   - the self-modifying paths, with alpha decay and the drift tab's section;
   - the news veto;
   - M1 (`m1-progress`, `m1-evidence`, `m1-baseline` with the headline's new start date, and `live-mirror-eligibility`);
   - sentiment, with its route and SQL function;
   - the Twelve Data quote path;
   - the rule format and gate ladder;
   - `src/lib/scan` and the cron routes;
   - the old risk layer;
   - the stale route entries in `middleware.ts`;
   - `quarterly-cycle.ts`.

   **Market data goes last, after the patterns decision:** the 23 pattern files import it, and the patterns are Later.
4. **Table drops,** each after a kept, hashed export, as production writes in a window. Then P20's baseline migration, checked by the D.6 drill.
5. **The other "Later" rows** are decided as their condition arrives: brokers and mirroring, analytics, chart, the remaining Reports tabs, the archives, and the 1,054 `algorithms` rows.

### T. Part 1, kept areas only (never in the bench's way)

| Item | When |
|---|---|
| E1, whole-tree Prettier | On open paths after X; the rest after O, when the tree is mostly new code formatted from its first commit |
| E12, Next 16 | After V0 (`middleware.ts` is closed) |
| E6, E7, E9 | Kept code only (auth, settings, constants, utils, validators, Supabase clients, types); the closed ones after V0 |
| E11 | Any time; artifacts by your call |
| E3 | Mostly done by X and O; the remainder after O |
| Dropped | E2, E4, E5, E8, E10 (VERDICT §8, item 3); E2b (see "Where I disagree") |
| Frozen | E0: no new scenarios (operator, 15 December); its tests go in O |
| Needs you | E13: it changes hooks, which are frozen |

### Alongside

- **The full window with #342:** January, on a weekend of your choosing, after L1 to L3. It is V's precondition, above.
- **FTMO's own quotes, if you choose a source** (proposal 2, item 2): a host job installed in its own short window.

## Where I disagree, or see a risk

1. **The results files** (07 §10, item 3). Some carry hold-out trades with prices. Proposal 1 keeps them on the branch until B6's check exists.
2. **R7.4's replica on "every registered run".** A replica of each rule before its cheap in-sample kill doubles the cost of rules that will mostly be killed.
   - **I propose:**
     - the replica of the runner and fill model at B20;
     - each rule's own replica before its hold-out leg;
     - also before its kill stands, when the kill lands within a quarter of the line.
   - **The cost:** a bug in a rule's own code that understates its in-sample result could kill it unseen. Rules killed far below the line are not re-checked.
   - This changes 07 as written; it is the audit's and your call.
3. **E2b is dropped,** where VERDICT §8 kept it conditional on the five running long. It logs inside the old engine's money path. Those files are executed, so the change would end the record it is meant to serve. The new engine raises instead (P3).
4. **P17's form.** The bench gets standalone strict tsconfigs, not a project reference, until the pause, because the root `tsconfig.json` is closed. The effect is the same; the reference is added in O.
5. **No new dependency before the pause.** `package.json` is closed. If the bench needs one, the pause moves earlier, and that is your call.
6. **E13, and adding the new engine's paths to `live-paths.txt`,** both touch the frozen guards, so both wait for you.
7. **The quote source is R4.6's open choice,** not two fixed routes. The options:
   - FTMO's platform through MetaApi: the host already reaches MetaApi read-only every 6 hours (`snapshot-broker-health.ts:13,37`), so a connection may exist; which accounts it holds is yours to say;
   - cTrader: the repo has a client (`src/lib/brokers/ctrader*`);
   - OANDA's feed: another venue, whose history proposal 2 uses anyway.

I see no reason against the order itself. Everything built before the pause is in new paths. Everything deleted before it is unreachable from what runs. So the five's record and the bench do not get in each other's way.

## Open decisions, each with a recommendation

1. **This plan's order:** approve it as Phase E's order. Recommended: yes, with L first.
2. **R7.4's timing** (above). Recommended: yes, if the audit agrees.
3. **The quote source and the platform read** (R4.6; 07b). The platform read is what gives the lot step, the minimum lot and the triple-swap day. Recommended: say which accounts the existing MetaApi connection holds; if one is an FTMO account, use it read-only for both.
4. **The protected store** (B6): compressed files that only the runner opens, after its ledger row, rather than encryption with a key to keep. Recommended: compressed.
5. **The full window's date for #342,** now V's precondition. Recommended: a January weekend after L3.

## Not checked

- The closure of the dashboard pages beyond the two server actions (VERDICT §9 says the same).
- The line counts: X2, X6/X7 and X5 are `wc -l` on the files named; X3/X4 is estimated from the 62 scripts' total.
- Checked: the in-sample M30 pin runs from 2015-01-01 to 2026-07-10 (136,290 bars), which covers 08's in-sample period. Whether its last day overlaps the first locked window (10 July) was not checked.

## Review

One round, in a fresh context, on the first draft (`98c73ed`). What changed:
- **Four Highs, fixed:**
  - O's order is now importers first, then `pinned-eval.ts`, then the engine, with market data after the patterns decision.
  - X's order is now scripts and pages before the search machinery they import.
  - B no longer touches `package.json` or `tsconfig.json`, so V1 is the first closed PR.
  - The plan is re-based on `886ef49`: R3.2, R6.1 to R6.3, R4.6, the crons in one change, and waiting as the default pause.
- **Mediums, fixed:**
  - the quote source is R4.6's open choice;
  - the 07 rows that were unmapped or misplaced: R1.1(a), R2.7's schema test, R2.8 split between the bench and the feed, §11's rows, the margin limit, R1.2's DST weeks, `r1-checks.ts`, `r1-d2.ts` and `validate-preregistration`;
  - B's internal order: ledger before the protected store, sizing tests in B12, a source for the round-1 fixtures, the spec fields marked unverified;
  - X5's closed files left for O;
  - the kill switch now stops the new tick before the placebo starts, and #342 is V's precondition.
- **Lows, fixed:**
  - `live-paths.txt` is the operator's to change;
  - `src/lib/stats` goes in X9;
  - the counts;
  - the verdict's size at the final commit;
  - E2b under disagreements;
  - R7.4's cost stated.
