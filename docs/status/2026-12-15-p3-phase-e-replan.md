# Proposal 3: Phase E, re-planned on the verdict

For the operator's message of 15 December, item 3. This is a proposal for the operator's read before anything is built.

**Read at:**
- the audit's branch at `ea71af0`: `review/VERDICT.md`, `review/07-bench-requirements.md`, `review/07a-challenge-numbers.md` and `review/08-research-queue.md`. 07 is still growing (two more clocks, several instruments); this plan uses it as it stands at `ea71af0`;
- `dev` at `5bd8470`: `docs/MODERNISATION.md` and `docs/DEBT.md`.

**Its shape is the operator's:**
1. delete first;
2. the engine's offline half and the bench before the live adapter;
3. Part 1 for the kept areas only;
4. research as soon as the offline half passes 07's proofs;
5. then the live adapter, with a placebo rule on paper from its first day, beside research.

P1 to P20 are taken as confirmed, as the verdict recommends. The decisions still open are in the last section.

## The one fact that orders everything

Proposal 1 computed what the running jobs execute: 165 files (`wt/tools/closure-0a2c577.txt`). Every PR below falls into one of three sets:
- **Open:** new paths, docs, and files nothing running reaches.
- **Marker:** on `live-paths.txt` but not executed. It may merge once the verdict is on `dev`, with the title's marker.
- **Closed:** executed. It may merge only after the five are paused (VERDICT §6, §7).

The verdict's delete list splits cleanly on this line. These are **not executed**:
- the search machinery (`algo-search`, `combinatorial-search*`, `features`): 0 files in the closure;
- `finnhub.ts`, `live-mirror-eligibility.ts` and `src/lib/stats`: 0;
- the dead pages.

These **are executed**:
- the LLM paths: 16 files in the closure;
- the self-modifying paths: 4;
- `economic-calendar.ts`;
- M1's `m1-evidence` and `m1-baseline`;
- sentiment;
- `signals`;
- the Twelve Data quote path;
- the patterns: 23;
- the brokers: 13.

**So "delete first" has two halves:**
- What nothing running reaches is deleted at once, before any building.
- What the five execute is deleted when the old engine retires, all together. Deleting it piece by piece earlier would change what the five run, which ends their record. It would also spend PRs on code the retirement removes anyway.

**When the pause comes.** The first closed PR is the live adapter's first migration (V1 below), because `supabase/migrations/**` is closed. Everything before it is in open or marker paths. So the five run, as a free parity record, until the new engine is ready to paper-trade, as VERDICT §6 expects. Nothing in the plan waits for them meanwhile.

## The stages

**Columns:**
- "Lines" is an estimate, and deletions are counted separately.
- "Fence": open, marker, or closed (after the pause).
- "Proof": what the PR shows besides `make check` green and `make backtest` MATCH, which every PR shows. Every PR that touches no closed file also leaves the closed list unchanged, which proposal 1's CI step checks.

### L. Landing (proposals 1 and 2), from the Sunday after the window

| # | PR | Lines | Fence | Proof |
|---|---|---|---|---|
| L1 | The fence learns the rule: closed list, pause row, decision 0017 (proposal 1, PR A) | ~550, of which ~190 generated | open (`scripts/ci/`) | Tests for each set and for the pause row; the generator reproduces the committed list. At most three reviews |
| L2 | `review/VERDICT.md` alone | 506 | open | Blob hash equals the audit's |
| L3, L4 | The audit's reports, then its log, statuses, parity list, A3 patch and ledger row | ~3,300 and ~1,500 | open | Blob hashes. Results and data stay on the branch (proposal 1) |
| L5 | `MODERNISATION.md` rewritten to this plan; Part 2 marked released with P1 to P20's answers; `ROADMAP.md` marked historical (P12); CLAUDE.md's audit lines | ~300 | open | Docs review |
| L6 | The quote logger (proposal 2) | ~250 | open | `tests/ops/`, shellcheck; installed in its own short window |

### X. Deletions nothing running reaches (after L2)

Each PR shows three things (VERDICT §9):
- `git grep` finds no other reader of the path;
- the closure is unchanged;
- `ops/crontab` runs none of it.

| # | PR | Lines | Fence |
|---|---|---|---|
| X1 | `enable-broker-mirror.ts`, and its line in `tests/ops/makefile-host-targets.test.ts:184-189` (D-33, P19) | ~−150 | open |
| X2 | The five `deploy-*` scripts and `validate-algo.ts`, with the `validate-algo-monthly` wrapper and the tests that read them | ~−2,300 | marker |
| X3, X4 | The search machinery, after X2 because `deploy-engulfing-rr25-addition.ts:40` imports it:<br>• `src/lib/algo-search`, `combinatorial-search*` and `src/lib/features`;<br>• the `combinatorial-search` and `walk-forward` admin routes;<br>• the `wfo` and `quarterly-cycle` routes and `quarterly-cycle.ts`;<br>• the `walk-forward-opt` and `quarterly-research-cycle` wrappers.<br>Two PRs, by folder | ~−10,300 | marker |
| X5, X6 | 42 of P7's unfenced research scripts, with the two runners and their rows in `scripts/dev/checked-scripts.mjs`. Results files only by the operator's call (E11). `spread-model-2026-09.json` stays. Two PRs | ~−10,000 (the 62 scripts hold 15,400 lines) | open |
| X7 | The dead pages and their hooks:<br>• journal, trades, performance and backtest (with its card);<br>• validate, after its actions are checked;<br>• the Reports tabs for M1, search and eligibility, with `live-mirror-eligibility.ts`.<br>`m1-evidence` is executed, so it stays until O | ~−2,700 | open |
| X8 | `finnhub.ts`, and anything else on the marker list that X1 to X7 leave behind | small | marker |

The tables these pages read are dropped in stage O, after hashed exports, as production writes in a window (VERDICT §3, P20).

### B. The engine's offline half and the bench (new paths; open; beside X)

**Where:**
- `src/engine/` holds what the bench and the trading share: rules, clocks, specifications, costs, fills, sizing and the account.
- `src/bench/` holds the offline adapter: data, registration, runner, ledgers, statistics, self-tests and the result page.
- Each has its own `tsconfig` with `noUncheckedIndexedAccess` and `exactOptionalPropertyTypes` (P17), and meets the strict ESLint set from its first commit.
- Run as `pnpm bench <command>`.

**Why there and not a separate package:**
- one install;
- one CI;
- the live adapter later imports `src/engine/` as the bench does (R1.1);
- nothing under `src/bench/` is imported by a route, so Next never builds it.

| # | PR | Requirements | Lines | Proof (07's, as a test) |
|---|---|---|---|---|
| B1 | Skeleton: folders, the two tsconfigs, `make bench-check`, README | P17 | ~200 | The strict flags reject a planted unchecked index |
| B2 | Clocks: New York, FTMO's platform and Prague, plus London and Tokyo (08 §5, for D4's session ranges) | R3.1 | ~450 | Table-driven tests on every US and EU change from 2007 to 2027, run under UTC and another zone |
| B3 | Instrument specification and session table for gold on FTMO, pinned with their read date (07a §1) | R4.2, R2.5 | ~300 | A hand-worked size; break and weekend times |
| B4 | Pin loader for any instrument, with manifest and hash (`review/scripts/lib/pins.ts`); data-quality report (`data_quality.py`, in TypeScript) | R4.1, R4.4 | ~450 | A pin with one changed byte is refused; the report is written for every pin |
| B5 | The protected store: hold-out and locked pins brought from the audit's branch compressed, opened only by the runner after it writes the ledger row | R4.3 | ~350 | No hold-out price is readable as text in the tree; the ledger row comes before the first bar |
| B6 | Bars: the look-ahead trap; higher timeframes only once closed, on the venue's grid | R1.1(b), R1.2 | ~400 | A peeking rule fails; the daily bar seen at 16:59, 17:00 and 17:01 New York |
| B7, B8 | Costs: the spread table's type, with gold's first table built from Dukascopy ticks; slippage; commission; swap as a dated table, with the rate model for history (`review/scripts/lib/swap.ts`) | R2.1, R2.4 | ~450 each | The table is hashed and named in the result; doubling it lowers mean R; a triple-swap night by hand |
| B9, B10 | Fills: the side of the book; the stop first, settled by finer bars where pinned; gaps; breaks; the gap-trading refusal; each fill's source; fail closed | R2.1 to R2.3, R2.5 to R2.8 | ~450 each | Each of 07's hand-worked bars; refusals at Friday 15:00 New York and before a holiday close; a feed giving nothing, a 429 and a 200 error body each ends in no decision and one alert |
| B11 | Sizing and the account: the lot step, minimum and margin; rules sharing an account; the daily loss from the balance at Prague midnight; the max-loss floor | R2.9, R1.5, 07 §11 halts | ~450 | Sizes at, under and over the minimum; a second rule's loss trips the account's limit |
| B12 | The rule interface and the runner's core: a pure rule; intents; time and wall-clock exits; caps; one list of exit reasons | R1.1, R1.3, P1 | ~450 | Each exit type on each side |
| B13 | Registration, the two ledgers and the runner's refusals; no sweep entry point | R1.4, R5.1 to R5.4, 07 §9 | ~450 | One test per refusal; one ledger entry per cell; a one-byte change to a rule is refused |
| B14, B15 | The statistics library, from round 1's code (07 §10):<br>• the bootstrap and the deflated Sharpe (`src/lib/stats`, copied; the old copy goes in O);<br>• power;<br>• bets;<br>• the three outcomes;<br>• the doubled-cost run;<br>• the placebo sampler (`r1-d1.ts`);<br>• the challenge path, rewritten for the Prague day | R6 | ~500 each | In-sample swap-A mean 0.255 and its interval; D1's in-sample p of 0.0030 at seed 42; Bailey and López de Prado's worked example; a hand-worked challenge month across a split-DST week |
| B16 | The one-page result, generated | 07 §8 | ~250 | Every field present |
| B17 | Self-tests: random walk and planted edge | R7.1, R7.2 | ~350 | 200 seeded series; two planted sizes at two rates |
| B18 | Twenty or more hand-worked trades, as a committed table with each step | R7.3 | ~450 | Matched to the cent |
| B19 | The independent replica of the runner and fill model, importing nothing from `src/engine/` | R7.4 | ~450 | Trade-for-trade on a registered run, and a refusal on a mismatch |
| B20 | `make bench-accept`: every 07 proof above in one target. **Research starts when it is green** | all | ~100 | It runs on CI |

**About 22 PRs and 8,500 lines.** At this month's pace on `dev` (25 merges since 17 November, most of them docs), the code PRs would take about 7 to 9 weeks. That is an estimate, not a date.

### Research (after B20)

Research's own registrations, as 08 §4 ranks them:
1. D11, with a drift-hours cell;
2. D4, London up-break fades;
3. gold's momentum into the settlement, as a calibration of the cost model.

Each has its cheap in-sample kill before the hold-out leg. Writing them is research's work, not this plan's. The bench refuses anything unregistered.

### V. The live adapter and the placebo (after research starts, beside it)

| # | PR | Lines | Fence | Proof |
|---|---|---|---|---|
| V0 | **The pause:** the five paused (VERDICT §6; how, with the two open positions, is the operator's call); their record pinned and hashed; the forward test reported once more; the ledger row with `[five paused]` | docs ~100 | open | The statement's `returning` rows in the row |
| V1 | Migrations for the new engine's tables: positions; fills with the model's and the venue's price and the source; events. CHECKs generated from the engine's lists; one open position per rule and instrument, by index | ~400 | **closed** | The B9-style contract test on the generated lists; two concurrent opens make one row |
| V2, V3 | The scheduler: its own tick process on a systemd timer, not a Next route:<br>• a lock, so ticks never overlap;<br>• a timeout on every call;<br>• once per bar close;<br>• no decision without data;<br>• alerts on money and data | ~450 each | open | One test per 07 §11 row |
| V4 | The paper venue: fills recorded beside the model's from the venue's quotes (open decision 3) | ~450 | open | Fill rows show the venue as source |
| V5 | The placebo rule (D1's random entries at minimum size), registered, then installed in a window | ~300 | open | Its first paper position. Then a marker PR adds the new engine's paths to `live-paths.txt` (VERDICT §7) |
| V6 | Decision parity on a recorded week | R7.5, ~300 | open | Same decisions on the same bars |
| V7 | The kill switch pointed at the new engine's flatten (E4's four steps) | ~200 | marker | The paper re-test of `docs/runbooks/kill-switch.md` |

**Why a tick process and not a route.** A route runs inside the web service, so the host's daily upgrade restarts it (D-50) and cuts or refuses ticks. A one-shot process on a timer is not touched by that restart, and a missed tick runs at the next timer firing. This is D-50's end state reached by design, not patched into the old wrappers.

### O. The old engine retires (after V0)

1. **A window removes the old engine's crontab lines:** scan, manage, heartbeat, the M1 band check, the sentiment prune and alpha decay. The healthchecks.io ping moves to the new tick first, so the dead-man alert keeps watching something.
2. **Deletion PRs, closed, one area each** (VERDICT §3):
   - the LLM paths;
   - the self-modifying paths;
   - the news veto;
   - M1 (`m1-progress` with its cron and wrapper; `m1-evidence`; `m1-baseline`, with the headline's new start date);
   - sentiment, with its route and SQL function;
   - the Twelve Data quote path;
   - the rule format and gate ladder;
   - `src/lib/scan` and the cron routes;
   - the old risk layer and market data;
   - alpha decay, with the drift tab's section.

   **Last** come the golden file, the E0 tests and `pinned-eval.ts` (P8; VERDICT §3), then the old `src/lib/stats`.
3. **Table drops,** each after a kept, hashed export, as production writes in a window. Then P20's baseline migration, checked by the D.6 drill.
4. **The "Later" rows are decided as their condition arrives:**
   - patterns, when a rule names a detector;
   - positioning, with D8;
   - brokers and mirroring;
   - analytics, chart, the Reports tabs, the archives and the 1,054 `algorithms` rows.

### T. Part 1, kept areas only (never in the bench's way)

| Item | When | Why then |
|---|---|---|
| E1, whole-tree Prettier | After X on open paths; the rest after O | Formatting files about to be deleted is waste. After O, the tree is mostly new code, formatted from its first commit |
| E12, Next 16 | After V0 | `middleware.ts` is executed (VERDICT §7) |
| E6, E7, E9 | Kept code only: auth, settings, constants, utils, validators, Supabase clients, types. Those in the closure after V0 | §8, item 3 |
| E11 | Any time; artifacts by the operator's call | — |
| E3 | Mostly done by X and O; the remainder after O | — |
| **Dropped** | E2, E4, E5, E8, E10 (§8, item 3) | — |
| **Also dropped: E2b** | — | It logs in the old engine's money path, which is executed, so it would end the record; the new engine raises instead (P3) |
| **Frozen: E0** | — | No new scenarios (operator, 15 December). Its tests stay as the definition of the old engine and go in O |
| **Needs you: E13** | — | It changes hooks, which are frozen |

### Alongside

- **The full window with #342** (steps 3, 4 and 7, sudoers after it): no stage depends on it. I suggest a weekend in January of your choosing, after L.
- **The quote logger** runs from its window on.
- **The interim spread table** (B7) needs Dukascopy's ticks fetched, which is a download: I will ask before running it.

## Where I disagree, or see a risk

1. **The results files** (07 §10, item 3). Some carry hold-out trades with prices. Proposal 1 keeps them on the branch until B5's check exists.
2. **R7.4's replica on "every registered run".** A replica of each rule, before even its cheap in-sample kill, doubles the cost of a rule that will mostly be killed. **I propose the replica of the runner and fill model at B19, and a rule's own replica before its hold-out leg, not before its in-sample kill.** That changes 07 as written; it is the audit's and the operator's call.
3. **The live quote source** (07 §11: "the execution venue's, or none"). For FTMO there are only two:
   - MetaApi on the FTMO account, read-only: a broker connection, which the engine would make and no session runs;
   - FTMO's public symbols data, as in proposal 2: every 5 minutes, perhaps cached.

   This needs deciding before V4. The logger's first weeks show whether the public data could serve.
4. **E13 needs the hooks unfrozen,** so it waits for you, not for the plan.
5. **The bench under `src/`** rather than a separate package (above). If the audit or you want the bench in its own repository, B1 is where that changes.
6. **07 is still growing.** A requirement added later lands as its own B PR; none above needs re-doing for it. The cross-instrument bootstrap (08 §5) belongs to the stage after gold.

I see no reason against the order itself. Everything that would be built is in new paths, and everything deleted first is unreachable from what runs, so the five's record and the bench do not get in each other's way.

## Open decisions, each with a recommendation

1. **This plan's order:** approve it as the order of Phase E. Recommended: yes, with L first.
2. **R7.4's timing** (above): a rule's replica before its hold-out leg. Recommended: yes, if the audit agrees.
3. **The live quote source,** before V4: decided on the logger's first month. Recommended: wait for that month.
4. **The protected store** (B5): compressed files that only the runner opens, after its ledger row. Encryption would add a key to keep and guards only against a deliberate read, which R4.3 does not ask for. Recommended: compressed, no key.
5. **The full window's date for #342:** a January weekend of your choosing. Recommended: after L1 and L2 have merged.

## Not checked

- The closure of the dashboard pages beyond the two server actions (VERDICT §9 says the same).
- The line counts: X2, X3/X4 and X7 are `wc -l` on the files named; X5/X6 is estimated from the 62 scripts' total, since P7 names the 42 by rule, not by list.
- Checked: the in-sample M30 pin (`scripts/canonical/data/xau-usd-m30-pinned.json`) runs from 2015-01-01 to 2026-07-10, 136,290 bars, which covers 08's in-sample period.
