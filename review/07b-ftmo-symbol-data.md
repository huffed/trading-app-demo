# 07b — FTMO's symbol data, pinned

**Date:** 2026-12-15 · **What it is:** the source for 07 R4.2 (the instrument specification), and the answer to the operator's question about a quote logger. No market data was read.

## The pin

| | |
|---|---|
| File | `review/inputs/ftmo-symbols-2026-12-15.json`: the raw response body, byte for byte. **Deleted from the tree on 17 December** on the operator's instruction, with the manifest and hash kept (below). It remains in git history, added in `6741301`; the history is not rewritten unless the operator says so |
| Manifest | `review/inputs/ftmo-symbols-2026-12-15.manifest.json` |
| Source | `https://ftmo.com/wp-json/ftmo/symbols`: the data behind FTMO's public Symbols page |
| Read | 2026-12-15 10:44:38 UTC, by `curl`, with no credentials and no cookies; HTTP 200 |
| Size and hash | 233,778 bytes; sha-256 `939495a3d52753eaff191739db39365b993beaeaf7887bca74f10e92738712f0` |
| Caching | `cf-cache-status: DYNAMIC`; no `cache-control`, `last-modified` or `etag` headers. The body is built when it is asked for, so it is FTMO's figures at that minute |
| Contents | `symbols` (167 rows); `tradingHours` (925 rows, one per symbol per trading day, 13 to 19 December 2026); `platformTimeOffset` (`UTC: 2`, `Europe/Prague: 1` on the day read); `expiringContracts` (empty) |

**Check it with:** `git show 6741301:review/inputs/ftmo-symbols-2026-12-15.json | shasum -a 256`. The file is gone from the tree since 17 December.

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

## 17 December: the raw file deleted, and every automated reading marked

**The operator's instruction of 17 December:**
- delete the raw file in a new commit;
- keep its manifest and hash;
- no force-push, so the history stays as it is unless the operator says otherwise.

That is done:
- `review/inputs/ftmo-symbols-2026-12-15.json` is gone from the tree;
- `review/inputs/ftmo-symbols-2026-12-15.manifest.json` is unchanged, with sha-256 `939495a3…12f0` and 233,778 bytes.

**Nobody reads ftmo.com by script from now on, the planner included.** FTMO's site is read by the operator, by hand. When a page is needed, the audit says which page and what for.

**The readings that were automated** under 9.4.6 as this file reads it. Their figures are **unverified** until read by hand or captured from the platform (below):

| Reading | How it was made | Where its figures are used |
|---|---|---|
| The operator's reading of 18 November: gold's long swap −58.41 and short −4.2 points, the session 01:05 to 23:50, and the 0.39 gold spread | Through the planner's browser tool, not by hand (the operator, 17 December) | 02a §1; 06 (swap A); 06a; 07 R2.4; 07a §1's last row |
| The readings passed on 16 December (the table above: bid, ask and spread at 19:52 New York on 15 December) | The same browser tool | This file; the MM draft's cost-screen note |
| The pin of 15 December | `curl` (the audit) | 07 R4.2; 07a §1 (leverage, gold's hours and costs); this file's coverage tables; the D11 and MM drafts' market lists |
| 07a §1's FTMO pages, read on 15 December | Fetched by the audit and its agents | 07a §1, and the `ftmo-rules` skill's correction on `dev` (#364) |
| FTMO's terms PDF, read on 16 December | Downloaded by an agent | This file's terms section. Nothing now depends on it: no scripted read of ftmo.com is made either way |

**What still stands:**
- This file's coverage tables summarise specifications. They are now provisional.
- The source of record for every instrument value is the operator's capture from the platform in January (the next section).
- 07a §1's rules have a by-hand check listed there too.

---

## The January capture: what the operator records by hand

**The source of record** for each instrument's values is the platform's own Specification window. The operator captures it by hand, as screenshots, once, in January, from an FTMO free trial (the operator, 17 December). It carries the four fields nobody can read today:
- the lot step;
- the minimum lot;
- the triple-swap weekday;
- the commission's basis. This one is not in the window and needs a trade (step 3).

**Where the screenshots go.**
- They show the trial's login number and name, so **they do not go into this public repository.** They go to the protected store (B11) or the operator's own files.
- The values the bench uses are transcribed into B4's specification, with each screenshot's sha-256 in its manifest.
- Whether those few values may sit in a public file is the pin's question in small: 9.4.3 and 9.4.5 reach FTMO's content. My recommendation is that B4's specification also lives in the protected store, with only its hash public.
- **Decided by the operator, 21 December:**
  - a private repository of the operator's, created in January, holds B4's real values and every table derived from the platform;
  - screenshots and exports stay in a folder of the operator's, each named by its sha-256;
  - this public repository carries hashes only;
  - dev-setup builds B4's loader to that.

### 1. The account

- **Platform: MT5.** The engine's broker adapter is MT5 (`src/lib/brokers/metaapi-mt5.ts`), and the February journal was MT5.
- **If the trial offers a choice:**
  - a Swing account;
  - US dollars;
  - $100,000.

  If it does not offer one, note which type it is. Leverage and margin differ between Standard and Swing.
- **One screenshot of the account details:** the type, the leverage and the server.
- **One screenshot of MT5 with a UTC clock beside it** (a phone, or the computer's clock set to UTC). The Market Watch header shows the platform's time. This checks the offset: UTC+2 in January.

### 2. The Specification windows

**Where to find it:** in MT5, Market Watch → right-click the symbol → Specification. Capture the whole window, scrolled if needed, so that every row shows (usually two screenshots).

**The rows I need:**
- digits and tick size, tick value;
- contract size;
- the calculation mode;
- the margin and profit currencies;
- stops level and freeze level;
- the filling and execution modes;
- minimal volume, maximal volume, volume step and volume limit;
- swap type, swap long, swap short, and the 3-days swap weekday;
- the margin rates, or the initial and maintenance margin;
- the quote and trade sessions for each weekday;
- *(added 21 December, from the review of F25 to F28):* the hedged margin row, and the account's margin mode, hedging or netting (from the account details or the Trade tab). F28's margin sum depends on both.

**Which symbols,** under the names the platform gives them. *21 December: the operator fixes the full list by 8 January, from the portfolio's members. Today's draft:*
- *gold; US500, GER40, JP225 (D4 and MM);*
- *EURUSD (if Breedon and Ranaldo's legs are picked; its forex commission basis then also needs step 3's optional trade);*
- *the turn of the month, if picked, uses US500 and GER40, already in the list (08b §8.6);*
- *BTCUSD and ETHUSD, the Specification window only (08b §8.4 (f), a cost check).*

*Silver and platinum leave the list: CAL is dropped and MM's commodity legs fail on cost (08b §8.4 (e)). The list of 17 December follows, for reference.*

- **Tier 1, needed (the four drafts):**
  - gold, silver and platinum against the dollar;
  - US500, GER40, UK100 and JP225 (the `.cash` CFDs).
- **Tier 2, provisional:** the markets section 5's queue keeps. Its list is fixed before January, and it will name at most about twenty symbols. The likely ones:
  - the rest of the cash indices;
  - US and UK oil;
  - the seven dollar majors in forex, if a carry or forex direction is kept.

### 3. One demo trade: the commission's basis (needed)

**Gold, 1.00 lot, long, at market.**
- **When:** at an ordinary liquid hour, 10:00 to 12:00 New York (15:00 to 17:00 UK). Not within two hours of a close.
- **Close it** after about a minute.
- **What to capture:**
  - before the close: the Trade tab, with the Commission and Swap columns shown;
  - after the close: the History tab in the **Deals** view, both deals (in and out). Each deal shows its time, price, volume, commission, fee, swap and profit.
- **What it settles** (07 §13, F6):
  - whether the 0.0014% falls on each fill or once a round trip;
  - on which price;
  - how it is rounded.

  At about $3,700 an ounce, 1 lot is about $370,000 of notional, so 0.0014% is about $5.18 on each fill.
- *(Added 21 December, from the review of F28):* while the trade is open, one screenshot of the Trade tab and the account's margin line, with the Market Watch bid and ask beside it. It shows on which side's price the margin is taken. At 1 lot, the difference between the two is about $2.
- **Optional, the same way: EURUSD, 1.00 lot.** It settles the forex flat $5's basis (per side or per round turn). It is needed only if a forex direction is registered.
- **Optional, the swap's unit and its time (F7).**
  - Hold 0.10 lot of gold long from Tuesday 16:30 New York to Thursday 17:30 New York.
  - Capture the Trade tab's Swap column just after each rollover, on Tuesday, Wednesday and Thursday at 17:10 New York (22:10 UK).
  - The three charges should read one night, three nights and one night, if Wednesday is the triple day.

### 4. FTMO's own history, exported by hand: first choice (rewritten 21 December)

**The change** (the operator, 21 December, to evaluate before doing any of it). MT5's Symbols window (View → Symbols, Ctrl+U) has **Bars** and **Ticks** tabs. Each requests a symbol's history from the broker's server and exports it to a CSV file, by hand (from memory; the first file confirms it).

**If FTMO's server gives tick history with bid and ask,** one export a symbol replaces most of the screenshot sessions below, and gives more than they could:
- **the spread by half-hour of the week** (07 R2.1), from FTMO's own quotes rather than OANDA's scaled;
- **the slippage around releases** (07 §13, F25), from FTMO's own ticks around each payrolls, CPI and Fed release the server holds, rather than OANDA's gold ticks of March to September 2026;
- **the minutes around the daily break** (F23, F24): the last quote before it, the first after, and the spread in each minute;
- **as far back as the server holds them,** which nobody knows yet.

**My evaluation: worth doing, first.** Three things are unknown until the first export, and the plan is built to find them out at once:
1. **Whether the trial's server holds tick history at all,** and how far back. Demo servers often hold weeks or months, not years (from memory).
2. **Whether the Ticks tab carries both bid and ask.** From memory, MT5's tick export has the columns `<DATE> <TIME> <BID> <ASK> <LAST> <VOLUME> <FLAGS>`. Forex and CFD ticks fill bid and ask; `<LAST>` is empty.
3. **What the Bars tab's `<SPREAD>` column holds.** From memory, MT5's bar export carries `<SPREAD>` per bar, in points: the bar's minimum spread, which is not its mean.
   - If that is right, M1 bars give a long but lower-bound spread history.
   - Ticks give the true spread.

All three are from memory, unverified. The first file answers them (step 4.1).

**One question comes before any of it:** whether FTMO's terms allow a hand export for private analysis (below, "The terms question"). If the operator asks FTMO's support, the export waits for the answer, and so do the screenshots, which the same clauses reach in small.

#### 4.1 The first export: a test, one file

- **Symbol:** gold (FTMO's name for XAU/USD).
- **Ticks tab:** request the week of 7 to 11 December 2026, Monday to Friday, which is clear of holidays. Export it.
- **Bars tab:** M1, the same week. Export it.
- **Then send me only these facts, typed, not the files:**
  - the column header line of each file;
  - the number of rows;
  - the first and last timestamps;
  - the count of rows with an empty BID or an empty ASK. From memory, MT5's tick export can leave one side blank on a row where only the other changed, with `<FLAGS>` saying which;
  - the earliest date the server holds on each tab: request from 1 January 2015 and read the first row returned. From memory, the date picker does not stop at the server's first day.

  From those I say whether the plan below holds.

#### 4.2 The exports

**The symbols:** the list fixed by 8 January (§2). Today's draft, from the portfolio and its two proposed additions (08b §8.6):
- gold;
- US500, GER40, JP225;
- EURUSD, if Breedon and Ranaldo's legs are picked;
- the turn of the month, if picked, on US500 and GER40, already listed.

**The ranges:**
- **Ticks:** the most recent 15 months the server holds, or all of it if less. **One file a calendar month.** The export is made after the screenshots of 4.4, so that its ticks cover 19 to 21 January.
  - 15 months holds about 15 payrolls, 15 CPI releases and 10 Fed decisions. That is the least for a row that is not thin (07 §13, F25: fewer than ten events and a row is marked thin). With less history, the Fed row is marked thin.
  - A month of gold ticks may run to a few hundred megabytes. That is why the files are monthly.
- **M1 bars:** everything the server holds, one file a calendar year.

**The file names.** Each export is renamed to the name below, which the manifest records. It is then stored under its sha-256 in the operator's folder:
- `ftmo_<SYMBOL>_ticks_<YYYY-MM>.csv`;
- `ftmo_<SYMBOL>_M1_<YYYY>.csv`.

The symbol is exactly as the platform shows it.

**Where they go** (the operator, 21 December):
- the files: the operator's own folder, each stored under its sha-256;
- the derived tables and B4's real values: the operator's private repository, created in January;
- **this public repository: the hashes only,** in a manifest (`review/inputs/ftmo-capture-2027-01.manifest.json`). It lists each file's name and sha-256, and nothing else: no size, no dates, no counts, no prices (the operator's rule, hashes only).

#### 4.3 How I check them

A script in this repository, holding no data and reading only the operator's files where they are, prints per file:
- **the header and column count,** and any malformed row;
- **the first and last timestamps, and the server's offset from UTC, found at every Sunday reopen.** The US and European clock changes fall inside monthly files, so the offset is checked weekly: at most one change a file, on the expected date. The expected offsets (UTC+2 in winter, UTC+3 in summer) come from the automated pin and are unverified; the capture's clock screenshot (§1) checks them.
- **empty fields:** a row with an empty BID or ASK takes that side from the last row that had it, by `<FLAGS>`, before any check below. The count of such rows is reported.
- **monotonic time:** the count of out-of-order or duplicate timestamps;
- **bid ≤ ask:** the count of crossed or locked quotes;
- **gaps:** minutes without a tick inside each session, by weekday;
- **the spread's distribution by half-hour of the week** (median, 90th percentile, maximum).
  - This, and every table derived from it, is FTMO's data, so it goes to the private repository, not here.
  - Here only the check's pass or fail goes.
- **The cross-check:** the median spread at each of a few screenshot times (4.4) against the ticks' spread at the same second. **The export fails as a source if more than 3 of the 12 pairs differ by more than one tick.**

#### 4.4 The screenshot pairs: now the cross-check only

- **Each reading:**
  - MT5's Market Watch, with the Bid, Ask, Spread and Time columns, beside OANDA's practice quote list;
  - three screenshots about 15 seconds apart.
- **When:** 19 to 21 January 2027 stands. I check it against the calendars before you start.
- **How many:** fewer than before. One day, at four of the eight times:
  - 03:15 (the London open);
  - 10:00 (the PM fix);
  - 15:45 (US500's last half-hour);
  - 18:10 (just after the reopen, usually the day's widest spread, by the automated readings: unverified).

  That is twelve screenshot pairs.
- **If the export fails** (no tick history, no bid and ask, or the terms answer is no), the plan of 17 December below comes back whole: eight times, Tuesday to Thursday, about 72 pairs a symbol.

#### The terms question: is a hand export for private analysis in doubt?

**Yes,** on my notes of 16 December (above, "The website terms"). The terms are not fetched again.

- **Not clause 9.4.6, as I read it.** That clause forbids "automated means to view, display or collect information" available through the Website, the Services or the Content. A hand export from the platform's own menu is the platform's own feature, used by hand, so it is not plainly automated means.
  - It is arguable either way: the export tool collects in bulk.
- **Clause 9.4.3 is the doubt.** It says no copies or back-ups of the Website, the Services or the Content, and clause 21 defines the Content to include data and information.
  - A file of FTMO's ticks is a copy of Content.
  - So, in small, is a screenshot of a Specification window, which the capture already plans.
- **Clause 9.1 frames it.** The Content is FTMO's or its licensors', used under a limited, revocable licence for personal use of the Services.
  - Private analysis of one's own trading may well be personal use.
  - Keeping a copy of the price history for that use is the open point.
- **9.4.5** (no distributing or reproducing): keeping the files private meets "distributing". It does not by itself meet "reproducing", which is part of the question below. Nothing derived from them goes into this public repository but hashes.
- **So my recommendation is to ask FTMO's support in writing before the capture,** covering the whole plan. Wording for the operator to adapt (corrected 21 December after its review: the first wording was narrower than the plan, and described the use as analysis of one's own trading when it is strategy research):

  > "I would like to research trading strategies for my own FTMO accounts. May I, by hand and from the MT5 platform: (1) export the bar and tick history FTMO's server shows in the Symbols window for a few instruments (for example XAUUSD, US500, GER40, JP225); (2) take screenshots of the Specification windows, of Market Watch, and of the Trade and History tabs of a free-trial account; and (3) keep these files, their back-ups, and tables derived from them, in my own private storage, including a private hosted code repository, and process them with software tools, including an AI assistant? Nothing would be published or given to anyone else. If not all of this, which parts may I do? And may I rely on your written reply as permission under the Terms and Conditions?"
- **Whether a support reply counts as permission** under the terms is itself asked (the last sentence above). The terms could also change before January, so clause 9 is added to §5's pages to read by hand.

- **A breach of clause 9 ends every agreement (11.1), and clause 9 survives termination (13.3).** So asking costs a few days; not asking risks the account.

#### Earlier plan (17 December), kept for reference

The section below, "Market Watch readings", was the first choice until 21 December. It is now the fallback (4.4).

#### Market Watch readings: scaling OANDA's spread table to FTMO's (the plan of 17 December, now the fallback)

**The idea.** The bench's spread table is OANDA's (07 R2.1). Each FTMO reading is paired with OANDA's quote **at the same second**, and the scale factor is FTMO's spread ÷ OANDA's, per symbol and per window.
- Pairing at the same second takes the market's own spread out of the ratio.
- Comparing a January reading with the table's median for that half-hour would mix in how January differs from the table's years.

**Each reading** is one screenshot showing two things side by side:
- MT5's Market Watch, with the Bid, Ask, Spread and Time columns shown, and the platform's time in its header;
- OANDA's practice platform quote list, with the same seven Tier 1 markets.

Take three screenshots about 15 seconds apart. If the OANDA screen cannot be had, FTMO alone still works, against the table's median for the half-hour. That is weaker, for the reason above.

**When: Tuesday to Thursday of one January week,** at these New York times (UK in brackets). The week of 19 to 21 January 2027 looks clear of US, UK, German and Japanese holidays and of the Fed's meeting. I check the week you pick against the calendars before you start.

| New York (UK) | Window it measures | Rule |
|---|---|---|
| 01:15 (06:15) | JP225's last half-hour (Tokyo closes 15:30); gold overnight | MM; D11's drift hours |
| 03:15 (08:15) | The London open | D4's entries |
| 10:00 (15:00) | The PM fix (15:00 London) | D4's exit; D11's afternoon start |
| 11:15 (16:15) | GER40's and UK100's last half-hour | MM |
| 13:10 (18:10) | The metals' last half-hour before settlement | CAL; MM (gold, silver, platinum) |
| 15:45 (20:45) | US500's last half-hour | MM |
| 16:25 (21:25) | Just before FTMO's 16:50 break | D11's 16:30 exit |
| 18:10 (23:10) | Just after FTMO's 18:05 reopen, usually the day's widest spread | D11's and D4's start |

**How much is enough.** Three days × eight times × three screenshots gives about 72 pairs a symbol.
- That is enough for one factor per symbol, and for a factor per window to within about ±8% if a reading varies by ±20%.
- **The least that still works:** two days, and dropping 01:15. Then JP225 gets no window of its own and takes its class's factor.
- **The reopen at 18:10** is the one window I would not drop. It is where two brokers' spreads differ most.

### 5. Pages to read by hand, when convenient

These verify 07a §1, which was read by fetch. None blocks the bench.
- **FTMO's Trading Objectives page, the 2-Step tab:** the profit targets, the maximum daily loss (its Prague-midnight wording), the maximum loss and the minimum trading days. 07a's challenge simulation and the engine's halts rest on these.
- **The account-specifications FAQ:** the server time and when swaps are charged. The capture's clock screenshot covers the offset.
- *(Added 21 December):* **clause 9 of the Terms and Conditions,** read by hand in January before the capture, in case it changed since 1 November.
- *(Added 21 December):* **whether FTMO offers a swap-free account for the 2-Step Swing,** and what it charges in place of the swap: an administration fee per night, a wider spread, or a higher commission, and from which night. It bears on 08b §8.5's swap column.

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

- **Pinned, then deleted:** FTMO's symbol data as read on 15 December, raw and hashed: 167 symbols, a week of trading hours, and the platform's time offset. The raw file was deleted on 17 December, and the manifest and hash are kept. The source of record is now the operator's January capture (above).
- **R4.2 coverage:** the file covers contract size, precision, currencies, leverage (Standard and Swing), margin, commission, swap and maximum volume for every class, and this week's sessions. It lacks the lot step and minimum, the triple-swap day, the forex commission's basis, and any history of sessions or swaps.
- **The logger:** the file and the Symbols page carry no quotes, so a quote logger needs a quote source: a read-only platform connection, or another feed.
- **Not checked:**
  - where the 18 November bid and ask came from;
  - `/wp-json/ftmo/symbols-i18n`, which the page also loads (named only, not read).
