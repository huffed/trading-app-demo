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

**No.** No symbol row has a bid, ask, spread or price field. The fields are the 35 listed below, and all are specifications.

**The page shows no quotes today either.** The Symbols page's own script (`symbols-table-*.js`, read as text, not run) calls only `/wp-json/ftmo/symbols` and its translation twin `/wp-json/ftmo/symbols-i18n`. So the page as served today shows no quotes. Where the bid, ask and spread the operator read on 18 November came from is not settled here. It may be another FTMO view, or the platform's own symbol window. I did not look further.

**So a logger cannot run on this file.** A quote logger needs a quote source: the platform through an account (read-only), or another broker's feed. 06a D10 already named the read-only demo connection as the operator's decision.

**How fresh the file is.** The specifications are as of the moment of the request, because nothing is cached. Swaps change "regularly", by FTMO's own words (07a §1). So the pin is dated, and a later pin is a new file.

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
