# Proposal 2: quotes and spreads for the bench

For the operator's message of 15 December, item 2 (VERDICT §8, item 2; 07 R2.1 and R4.6). This is a proposal; nothing in it is built.

**Read at:** the audit's branch at `886ef49` (07 R2.1, R4.2 and R4.6; `review/07b-ftmo-symbol-data.md`); `dev` at `5bd8470`.

**Rewritten.** The first draft (`ad9a6a0`) polled FTMO's public symbols data. The audit's 07b, pushed the same morning, shows that data carries **no bid, ask, spread or price field** for any of its 167 symbols. The Symbols page as served today calls nothing else. So that design cannot work, and this one replaces it.

## What the bench needs

- **R2.1:** a pinned, hashed table of spread by instrument and by half-hour of the week, from logged quotes or ticks, with its source.
- **R4.6:** a read-only logger of bid and ask for each instrument a registration may use, at a fixed interval and at each bar close. For gold it also logs at 17:00 and 18:05 New York, around FTMO's break. The proof is a pinned weekly export, and the R2.1 table built from it.
- **Which instruments:** gold first, and the markets of the multi-market draft, which 07 now puts in the first build (`review/registrations/MM-intraday-momentum-draft.md`; 07b's list).

## Recommendation: two sources, in this order

### 1. Now, with no window and no new account: OANDA's own bid and ask history

- **What it is.** OANDA's candles endpoint, the one the app and `fetch-pinned-history.ts` already call, returns the mid price because they ask for `price=M` (`src/lib/market-data/oanda.ts:119`). Asked for `price=BA`, it returns bid and ask candles, by OANDA's v20 documentation. I know this from memory and have not tried it here; one request settles it before anything is built.
- **What it gives.** At M1, years of bid and ask for gold and for most of the multi-market list. That is enough to build R2.1's table by half-hour of the week **today**, from history rather than from months of logging.
- **Which venue.** OANDA's spread, not FTMO's. It is, however, the same provider as the bench's bars (VERDICT §3, market data: one bar source per instrument), so bars and spreads come from one feed. Dukascopy's ticks (`fetch-dukascopy-ticks.ts`, kept by P7) are a second venue to check it against.
- **Restraint and cost.**
  - No new credential: the existing OANDA key, read by the script at run time and never printed.
  - Free: OANDA does not charge for its API.
  - About one request a second. At 5,000 candles a request, M1 from 2015 is about 800 requests per instrument.
- **Where.** A bench script in proposal 3's B12, run on the workstation, with its own small OANDA client. `oanda.ts` is executed and closed, so it is not edited.
  - The script writes a pin with its manifest and hash (R4.1).
  - The raw M1 history crosses the hold-out years and both locked windows, so it goes into the protected store (B11). Only the aggregated spread table enters the tree.
  - It is a download, so I ask you before running it.
- **Window:** none.

### 2. FTMO's own quotes: a logger on a read-only platform connection, if you choose one

- **Why.** The bench's costs should be the venue's own (R2.1). Only FTMO's platform has FTMO's quotes. 07b names the read-only platform connection as the operator's decision, as 06a D10 did.
- **The repo already has such a sampler,** found by the second pass:
  - `scripts/canonical/capture-broker-spread.ts` loops over every MetaApi connection and a list of tickers, calls the adapter's `fetchQuote`, and appends one line per quote to `scripts/broker-spread-samples.jsonl`, which is gitignored.
  - Its wrapper, `scripts/broker-spread-sampler-cron.sh`, exists but is not installed. P7 keeps both as Later, with mirroring.
  - If the MetaApi connection is an FTMO account, **the cheapest logger is that sampler, run as it is, on a timer:** no new code, and only the ticker list and the interval to set.
  - Its limits:
    - it imports the broker adapter, which is executed and closed, so it runs the adapter as it stands and cannot change it before the pause;
    - it samples on an interval, not at each bar close;
    - its output file is on whichever machine runs it.
  - **One question for you:** does a `scripts/broker-spread-samples.jsonl` exist from earlier runs, on your machine or the host? There is none in this worktree. If one exists, it is FTMO's spread history from those dates, and worth keeping.
- **If you choose the sampler, what follows describes it. If not, it describes a new job of the same shape.**
- **What it would be:**
  - a small job on the host, on a systemd timer, outside `ops/crontab`, which proposal 1 closes until the pause;
  - it reads quotes only, through a token that cannot trade, if the provider offers one;
  - it records bid and ask for the registered instruments at a fixed interval, at each bar close, and for gold at 17:00 and 18:05 New York (R4.6);
  - it imports nothing from `src/`, writes no database table, and has its own unit, with `Nice=10`, a memory cap and a CPU quota;
  - the daily summary gains `quotes=<samples in the last 24 h>`. The host runs `ops-health.sh` from its installed copy under `/usr/local/lib/quanttrader/` (`ops/crontab`), so the window installs that file again too;
  - `make quotes-pull` copies the files read-only to the workstation, and a weekly export is pinned (R4.6's proof).
- **What the logger then measures:** the ratio of FTMO's spread to OANDA's, by half-hour of the week. The bench scales the OANDA table by that ratio, stated in the pin's manifest, so the history in (1) carries FTMO's level.
- **Restraint.** Among its forbidden practices, FTMO lists robots that make more than 2,000 requests a day to its trading servers (07a §1). That is a prohibition, not an allowance. Through a platform connection the logger is such a robot, so its count must stay well under it. Polling ten instruments every 5 minutes would be 2,880 a day. So the logger subscribes to prices on one connection, or samples fewer instruments or less often, and the design states its daily count.
- **What it needs from you: the choice of source** (R4.6). The options:
  - **FTMO's platform through MetaApi.** The host already reaches MetaApi read-only: the `broker-health-snapshot` cron calls `fetchAccountInfo` every 6 hours (`scripts/canonical/snapshot-broker-health.ts:13,37`). So a connection, and its cost, may already exist. Which accounts it holds, and whether one is an FTMO account, is yours to say; I have not read the connection rows.
  - **cTrader,** for which the repo has a client (`src/lib/brokers/ctrader*`), if a cTrader venue is the one to measure.
  - **None:** see "If you decline" below.
- **Also needed from you:**
  - **its cost,** against the £150 a month ceiling, if a new account or a MetaApi seat is needed: not read here, nor whether a read-only token exists;
  - **the account's login,** entered by you;
  - **a window** to install the job: about 20 minutes on a weekend after Saturday's. The plan holds any `ops/` or `scripts/ops/` PR until a window is over (`docs/PHASE_D_PLAN.md:134`).
- **If you decline:** R2.1's table stays OANDA's, and says so. This departs from 07 R4.6, which asks for a logger from now, so it is a disagreement with 07 rather than a way of meeting it. It also only defers the choice: the live adapter needs the venue's quotes or none (07 §11), so proposal 3's V4 cannot run without a source either.

## Why not the alternatives

- **FTMO's public data:** no quotes (07b).
- **An OANDA live logger:** history already gives OANDA's spread by time of week, so logging it live adds nothing until a live adapter trades there.
- **GitHub Actions:** a schedule GitHub delays and drops, and no place to keep the data.
- **A Supabase table:** a migration, and `supabase/migrations/**` is closed until the pause.
- **The workstation for a live logger:** it sleeps.

## Not checked

- That OANDA's candles return bid and ask with `price=BA`, for which instruments, and how far back. One request settles the first part.
- Where the bid and ask you saw on FTMO's Symbols page on 18 November came from (07b leaves it open). If FTMO shows quotes anywhere public, (2) might need no account.
- MetaApi's current price and token scopes.
- FTMO's terms on reading an account's quotes through a third party.

## Review

One round on the first draft, in a fresh context. Its Critical (the public data has no quotes) is what this rewrite answers. Also fixed:
- **High:** MetaApi was ruled out as a connection no session makes. It is now an option: CLAUDE.md allows read-only broker access, and the host already reads MetaApi every 6 hours. cTrader is listed too.
- **Medium:** FTMO's 2,000-request rule is a prohibition on trading-server requests, not an allowance for web reads.
- **Medium:** the window also reinstalls `ops-health.sh`.
- **Lows:** the caching question is answered by 07b (not cached), and the claim about `jq` on the host is gone.

A second pass, after those fixes, found two Mediums and two Lows. All are fixed; a docs file gets no third review, so these fixes are checked by me only:
- the repo's own MetaApi sampler (`capture-broker-spread.ts`) is now the first option if the connection is FTMO's;
- declining a source is now stated as a departure from 07 R4.6, and V4 needs a source anyway;
- the pull is in B12 with its own client, and the raw history goes into the protected store.
