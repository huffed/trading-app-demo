# 07b — FTMO's symbol data, pinned

**Date:** 2026-12-15 · **What it is:** the source for 07 R4.2 (the instrument specification), and the answer to the operator's question about a quote logger. No market data was read.

## The pin

| | |
|---|---|
| File | `review/inputs/ftmo-symbols-2026-12-15.json`: the raw response body, byte for byte |
| Manifest | `review/inputs/ftmo-symbols-2026-12-15.manifest.json` |
| Source | `https://ftmo.com/wp-json/ftmo/symbols`: the data behind FTMO's public Symbols page |
| Read | 2026-12-15 10:44:38 UTC, by `curl`, with no credentials and no cookies; HTTP 200 |
| Size and hash | 233,778 bytes; sha-256 `939495a3d52753eaff191739db39365b993beaeaf7887bca74f10e92738712f0` |
| Caching | `cf-cache-status: DYNAMIC`; no `cache-control`, `last-modified` or `etag` headers. The body is built when it is asked for, so it is FTMO's figures at that minute |
| Contents | `symbols` (167 rows); `tradingHours` (925 rows, one per symbol per trading day, 13 to 19 December 2026); `platformTimeOffset` (`UTC: 2`, `Europe/Prague: 1` on the day read); `expiringContracts` (empty) |

**Check it with:** `shasum -a 256 review/inputs/ftmo-symbols-2026-12-15.json`.

The 167 symbols are in six asset classes:
- forex (28);
- exotics (15);
- metals (9);
- "Cash CFD" (25): indices, energies and soft commodities;
- equities (60);
- crypto (30).

There are no government-bond CFDs in the list.

---

## The logger question: does it carry bid and ask?

**Corrected 16 December.** The first version of this section said the Symbols page shows no quotes. That was wrong. I had read one of the page's two scripts, the table's (`symbols-table-*.js`), and not the ticker's. The operator found the second on 16 December. I checked it the same morning by reading the page and the ticker's files as text, without running them or connecting to anything (09:47 UTC).

**The symbol file:** no quotes. No row of `/wp-json/ftmo/symbols` has a bid, ask, spread or price field. Its 35 fields, listed below, are all specifications. That part stands.

**The page: yes, live quotes.**
- **What shows them.** A second script on the page is a ticker (`cdn.ftmo.com/static/react/prod/script/static/ca0e/BLLu9Bsb/ticker.js`, which loads `DQAIEP3I/TickerContent.js`).
- **Where its quotes come from.** The page sets `window.environment.urlTicker` to `wss://gw2.ftmo.com/market/v1/ticks/ws/`, FTMO's own tick stream. `TickerContent.js` names the events `wsTickStreamAddSymbols`, `wsTickStreamRemoveSymbols` and `symbolTick`. No login is involved.
- **That is where the operator's reading of 18 November came from.**
- **What it shows** (the operator, 16 December, 00:52 UTC):
  - live bid, ask and spread for about forty symbols, in four tabs;
  - the values changed between two reads eight seconds apart.

**The operator's single reading, 19:52 New York on 15 December** (off-hours for Europe). Bid / ask, spread, and the spread in basis points of the mid:

| Symbol | Bid / ask | Spread | bp |
|---|---|---|---|
| Gold | 3,696.55 / 3,697.07 | 0.52 (0.39 on 18 November) | 1.4 |
| Silver | 42.673 / 42.722 | 0.049 | 11.5 |
| Platinum | 1,307.06 / 1,315.92 | 8.86 | 67.6 |
| US500 | 6,876.65 / 6,877.25 | 0.60 | 0.9 |
| GER40 | 24,864.24 / 24,867.97 | 3.73 | 1.5 |
| UK100 | 10,533.70 / 10,539.55 | 5.85 | 5.6 |
| JP225 | 57,155.50 / 57,165.50 | 10.00 | 1.7 |

**What these readings are.** One reading, out of each market's own hours for most of them. They prove nothing about a spread table, and no rule is chosen from them. They show only that silver's and platinum's spreads can be far above any published intraday effect. That is why MM gets a cost screen, set from the spread table before any return is read (`review/registrations/MM-intraday-momentum-draft.md`).

**What it means for a logger.**
- **The stream is a candidate quote source for R4.6,** and it is FTMO's own prices, which no other feed is.
- **Nobody builds on it until FTMO's website terms allow automated reading.** Nothing ever works around a refusal or a bot check (the operator, 16 December). The terms' answer is below.
- **The other sources stay:**
  - a read-only platform connection, through an account;
  - another broker's feed.

  06a D10 already named the read-only demo connection as the operator's decision.

**FTMO's website terms on automated reading: forbidden** ("The website terms", below).

**How fresh the file is.** The specifications are as of the moment of the request, because nothing is cached. FTMO's own words say swaps change "regularly" (07a §1). So the pin is dated, and a later pin is a new file.

---

## The website terms: automated reading is forbidden

**Read 16 December** by a research agent on my instruction; I checked the decisive clause in the downloaded text myself.

**There are no separate website terms of use.**
- FTMO's terms hub (`ftmo.com/en/terms-and-policies/`) lists, for CFDs: Terms and Conditions, Trading Objectives, Forbidden Trading Practices and the Referral Program. It also lists Privacy, Cookies and the Imprint.
- The site's page sitemap has no terms-of-use page.
- **The website is governed by the FTMO Challenge Terms and Conditions** ("last updated on 1 November 2026"; the PDF read had sha-256 `70a83c86…2b9d`). They define the Website as ftmo.com, and they bind whoever accepts them when placing an order.

**Clause 9.4, "When accessing the Services and the Content you agree that you will not":**
- **9.4.6 (decisive):** "use automated means to view, display or collect information available through" the Website, the Services or the Content.
  - The tick stream is served from `gw2.ftmo.com`. But its quotes are information available through the Website's Symbols page, so the clause reaches them.
- **9.4.3:** no copies or back-ups of the Website, the Services or the Content.
- **9.4.5:** no distributing, reproducing or streaming them, beyond what the terms permit.
- **9.4.2:** no circumventing technical restrictions. The cookie policy lists Cloudflare's bot-management cookie as essential.

**What follows from the clause:**
- **9.1:** the Content, defined in 21 to include data and information, is FTMO's or its licensors'. Use is under a limited, revocable licence, for personal use of the Services. The site footer credits the data feed to FTMO's liquidity providers.
- **11.1:** a breach of 9 ends every agreement.
- **13.3:** clause 9 survives termination.
- **20.9:** FTMO may seek an injunction.

The Futures terms (8.4) carry the same wording. Nothing else read (privacy, cookies, imprint) addresses automated access. `ftmo.com/robots.txt` disallows nothing, but robots.txt is not a permission under the terms.

**The answer for R4.6: no.**
- **A logger on FTMO's tick stream is ruled out.**
  - The operator has held FTMO demo accounts (seven connection rows, from April 2026). Whether opening them accepted these terms is not confirmed (clause 5.7 lists the Free Trial among the Services).
  - Any challenge bought later accepts the terms, and clause 9 survives termination.
  - So a logger built now would be in breach from the first order, if not before.
- **This is not worked around.** No other client and no other route to the same stream.
- **What remains:**
  - a read-only platform connection under an account, whose own terms then govern;
  - another broker's or vendor's feed, under its own licence.

**The same clause reaches the audit's own reads. Stated plainly:**
- **The pin of 15 December** (`review/inputs/ftmo-symbols-2026-12-15.json`) was fetched by `curl`.
- **This morning's check of the ticker's files** (above) was fetched by `curl`, as was the agent's download of the terms.
- **The pin is a byte-for-byte copy of FTMO's data in a public repository,** which 9.4.3 and 9.4.5 also reach.

From now on the audit reads nothing on ftmo.com by script. What to do with the published pin is the operator's decision (BLOCKED ON YOU, 16 December). This file's tables are a summary of specifications, not the data itself.

---

## Which of 07 R4.2's fields it carries

"Carried" means a field in every row of that class. "Derived" means it follows from carried fields by a rule that is stated. "Absent" means it must come from elsewhere.

| R4.2 field | Forex and exotics | Metals | Cash CFDs (indices, energy, softs) | Equities | Crypto |
|---|---|---|---|---|---|
| Contract size | carried (100,000) | carried (100 oz gold and platinum; 5,000 oz silver) | carried (1, 10, 100 or 1,000) | carried (1) | carried (1 to 100,000) |
| Price precision (tick) | carried (`digits` 3 or 5) | carried (2 or 3) | carried (1 to 3) | carried | carried |
| Point value | derived: contract size × 10^−digits, in the profit currency | derived | derived | derived | derived |
| Currency of profit and loss | carried (`profitCurrency`) | carried | carried | carried | carried |
| Leverage, Standard and Swing | carried (forex 1:100 / 1:30; exotics 1:66.67 or 1:100 / 1:20 or 1:30) | carried (1:50 / 1:15) | carried (Swing 1:1 to 1:15) | carried (1:3.33 / 1:1) | carried (1:3.33 / 1:1) |
| Margin rule | carried (`marginCalculation`, `marginPercent`, `marginCurrency`) | carried | carried | carried | carried |
| Commission | carried: `flat_USD` 5. The file does not say whether that is per side or per round turn | carried: 0.0014% of volume | carried: 0 on every index and on US and UK oil (the cost is the spread only); 0.0014% on natural gas, heating oil and the dollar index; softs typed `flat_USD` at 0 | carried: 0.004% | carried: 0.065% |
| Swap, long and short | carried, in points a night (`swapType: points`) | carried, in points | carried, in points | carried, in points | carried, as a **percentage** (`swapType: percentage`) |
| Triple-swap day | **absent** | **absent** | **absent** | **absent** | **absent** |
| Lot step and minimum lot | **absent** | **absent** | **absent** | **absent** | **absent** |
| Maximum volume a trade | carried (100 lots) | carried (100) | carried (50 to 1,000) | carried (10,000) | carried (1 or 5) |
| Trading hours and daily breaks | carried for **this week only**: the `tradingHours` rows, from which each break and the weekend follow (gold: 23:05 to 21:50 UTC, Monday to Friday) | as forex | as forex | as forex | as forex |
| Holidays | carried for this week only; past and future holidays come from FTMO's trading notices | as forex | as forex | as forex | as forex |
| Platform time offset | carried on the day read (UTC+2, Prague +1); the DST rule is in FTMO's account FAQ (07a §1) | — | — | — | — |

**What R4.2 still needs from elsewhere:**
- **Lot step and minimum lot.** These are platform symbol properties, read from the platform with an account, or from FTMO if it publishes them.
- **The triple-swap weekday,** per class.
- **The commission's basis** for forex: per side or per round turn.
- **A history of sessions and holidays** before this week, for any backtest. Exchange calendars, plus FTMO's notices, are the sources. The bench's session table (07 R2.5) is built from them, with this week's FTMO rows as a check.
- **A history of swap rates,** for the same reason (07 R2.4).

**Fields in the file that R4.2 did not list,** kept for the bench:
- `maxTotalVolume`;
- `usdCommission`;
- `pipCommissionPerLot`;
- `spreadConversionToUsd`;
- `pipConversion`;
- `isExpiringContract` and `expiringContractInstrument`, for futures-based CFDs that roll;
- `start` and `end`, the symbol's validity;
- `region` and `tickerGroup`.

---

## The markets the multi-market draft can use

From the pin (codes as FTMO writes them):
- **Metals:** `XAU/USD`, `XAG/USD`, `XPT/USD`, `XPD/USD`, plus gold and silver in EUR and AUD, and `XCU/USD`.
- **Indices:** `US500.cash`, `US100.cash`, `US30.cash`, `US2000.cash`, `GER40.cash`, `UK100.cash`, `FRA40.cash`, `EU50.cash`, `SPN35.cash`, `N25.cash`, `JP225.cash`, `HK50.cash`, `AUS200.cash`.
- **Energy:** `USOIL.cash`, `UKOIL.cash`, `NATGAS.cash`, `HEATOIL.c`.
- **Not offered:** bonds. Baltussen et al.'s bond-futures leg cannot be traded on FTMO.

---

## For the planner

- **Pinned:** FTMO's symbol data as read on 15 December, raw and hashed: 167 symbols, a week of trading hours, and the platform's time offset.
- **R4.2 coverage:** the file covers contract size, precision, currencies, leverage (Standard and Swing), margin, commission, swap and maximum volume for every class, and this week's sessions. It lacks the lot step and minimum, the triple-swap day, the forex commission's basis, and any history of sessions or swaps.
- **The logger:** the file and the Symbols page carry no quotes, so a quote logger needs a quote source: a read-only platform connection, or another feed.
- **Not checked:**
  - where the 18 November bid and ask came from;
  - `/wp-json/ftmo/symbols-i18n`, which the page also loads (named only, not read).
