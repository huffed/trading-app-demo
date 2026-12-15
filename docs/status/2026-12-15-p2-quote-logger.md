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
- **Where.** A bench script in proposal 3's B7, run on the workstation, writing a pin with its manifest and hash (R4.1). It is a download, so I ask you before running it.
- **Window:** none.

### 2. FTMO's own quotes: a logger on a read-only platform connection, if you choose one

- **Why.** The bench's costs should be the venue's own (R2.1). Only FTMO's platform has FTMO's quotes. 07b names the read-only platform connection as the operator's decision, as 06a D10 did.
- **What it would be:**
  - a small job on the host, on a systemd timer, outside `ops/crontab`, which proposal 1 closes until the pause;
  - it reads quotes only, through a token that cannot trade, if the provider offers one;
  - it records bid and ask for the registered instruments at a fixed interval, at each bar close, and for gold at 17:00 and 18:05 New York (R4.6);
  - it imports nothing from `src/`, writes no database table, and has its own unit, with `Nice=10`, a memory cap and a CPU quota;
  - the daily summary gains `quotes=<samples in the last 24 h>`;
  - `make quotes-pull` copies the files read-only to the workstation, and a weekly export is pinned (R4.6's proof).
- **What the logger then measures:** the ratio of FTMO's spread to OANDA's, by half-hour of the week. The bench scales the OANDA table by that ratio, stated in the pin's manifest, so the history in (1) carries FTMO's level.
- **Restraint.** FTMO forbids robots that make more than 2,000 server requests a day (07a §1). Polling ten instruments every 5 minutes would be 2,880. So the logger subscribes to prices on one connection, or samples fewer instruments or less often, and the design states its daily count against 2,000.
- **What it needs from you:**
  - **the choice of connection:** an FTMO account (a challenge or free-trial account) reached through a provider such as MetaApi, which the repo's broker adapter already uses;
  - **its cost,** against the £150 a month ceiling: MetaApi's current price for one account, and whether a read-only token exists, are not read here;
  - **the account's login,** entered by you;
  - **a window** to install the job: about 20 minutes on a weekend after Saturday's. The plan holds any `ops/` or `scripts/ops/` PR until a window is over (`docs/PHASE_D_PLAN.md:134`).
- **If you decline:** R2.1's table stays OANDA's, and says so. FTMO's level is then first measured by the live adapter's parity record, which records the venue's fill beside the model's (07 R2.7; proposal 3, V4).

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
