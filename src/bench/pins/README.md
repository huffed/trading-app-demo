# Pins

A pin is a file of market data whose exact bytes are hashed, so that every result can name the data it read and nobody can change that data unnoticed.

- 07 R4.1: pinned and hashed, re-hashed on every load; a new pin is a new file.
- 07 R2.8: missing or damaged data fails closed.
- 07 R4.3: the hold-out and the locked windows never enter the repository.

| File | Holds |
|---|---|
| `manifest.ts` | The sidecar manifest: its fields and their checks |
| `protected.ts` | The protected periods, `PROTECTED_PERIODS` (07 R4.3) |
| `load.ts` | Reading and loading a new-format pin, with every refusal below |
| `legacy.ts` | Reading the older pins in `scripts/canonical/data`, read-only |
| `quality.ts` | The data-quality report (07 R4.4) |
| `registry.ts` | The pins the bench may read |
| `reports.ts`, `write-reports.ts` | The committed reports under `data/quality/`, and `make bench-quality` |
| `write.ts` | Writing a new pin, never over an existing one |

## The hold-out and the locked windows (07 R4.3)

**Protected bars never enter this repository.** They go only to the protected store, which a later unit (B11) builds. The bounds are the audit's, in `review/locked-window.md` at f6fd2c0 (its ruling of 16 December 2026), and are held in one constant, `PROTECTED_PERIODS` in `protected.ts`, for B11 to reuse.

**Every ticker.** The ruling is about gold. Until the audit rules on another market, the same periods apply to every ticker: that fails closed.

| Period | A bar is protected when it… |
|---|---|
| The hold-out | opens before `2015-01-01T00:00:00.000Z` |
| The locked windows | closes after `2026-07-12T22:00:00.000Z`, the Sunday reopen |
| After the in-sample end, whatever its timeframe label | opens at or after `2026-07-10T21:00:00.000Z` |
| Unknown | has a close (open plus timeframe) that is not a finite instant |

- **The locked windows:**
  - the first runs from the Sunday reopen to 28 October 2026 and extends forward as time passes;
  - the second, pinned on 11 December, lies inside it.
- **Why the close and not the open:** on OANDA's grid a D or H4 bar opens at 21:00 UTC that Sunday and holds Monday's prices.
- **Why a guard from the in-sample end:** a bar's close comes from its timeframe label, and a label can be wrong. An H4 bar labelled M30 opening at 21:00 UTC that Sunday would seem to close at 21:30, before the reopen.
  - So any bar that opens at or after the last in-sample close, 21:00 UTC on Friday 10 July (the M30 pin's last close), is refused whatever its label.
  - Gold trades no bar between then and the reopen, so the guard changes nothing for a true series or for the four pins.
- **The label is held to the data:** in a pin of two or more bars, at least one step between consecutive opens must equal the labelled timeframe, or the pin is refused on write and on read. So a series of monthly bars labelled M1 is refused.
- **The limit that remains:** open times cannot show the true length of a pin's last bar. A bar that is not last is bounded by the next bar's open, which is checked.
  - A single-bar pin, or a last bar longer than its label, can reach past its labelled close unseen.
  - The guard refuses such a bar only if it opens at or after the in-sample end.
- **The edge of the in-sample data:** the M30 and H1 gold pins end at that close; M30 holds 42 bars and H1 21 bars dated 10 July in UTC. Under the ruling those bars are in-sample, and no pin is rewritten. The D and H4 pins end on 7 and 9 July.
- **Who refuses a protected bar:**
  - `writeBarPin` refuses to write it;
  - every bar-pin read refuses it, naming the bar and the rule;
  - a registry test requires every registered bar pin to lie wholly outside the periods.
- **Raw pins are neither written, registered, reported nor read.** Their dates cannot be read, so nothing could show that one holds no protected price. Raw pins wait for B11's protected store. Each of these refuses before anything is read, with the same reason (`RAW_PINS_WAIT` in `protected.ts`):
  - `writeRawPin`;
  - `loadRawPin`;
  - the registry, both when it loads and in `loadPin`;
  - `reportTextOf`.
- **Nothing unregistered:** a test fails on any file in `data/pins/` or `data/quality/` that is not a registered pin, its manifest (bar pins only) or its report.
- **Not built yet:** 07 R4.3(a), a test that greps the tree for a known protected price. It needs a price from the protected data, which only B11's store will hold (`docs/DEBT.md` D-55).

## The format for new pins

A new pin is two files in `data/pins/`:

- **the pin**: a bar file (below). Raw pins, a provider's response kept as it came, are refused until B11 (above);
- **its manifest**, `<the pin's full file name>.manifest.json`. The full name is kept, extension and all, so `x.csv` and `x.json` can never share a manifest.

**Naming.** Name a pin `<what>-<provider>-<first day>-<last day>.<extension>`, by the UTC days its data spans, all lower case. For example, `xau-usd-m30-bid-oanda-2015-01-02-2026-07-10.json` has the manifest `xau-usd-m30-bid-oanda-2015-01-02-2026-07-10.json.manifest.json`. A pin is never edited or replaced: data fetched again is a new file, with a suffix if its name would repeat one.

### The manifest

A JSON object. Every field is required except `notes`, and any other key is refused, as is `series` in a raw manifest.

| Field | What it holds |
|---|---|
| `format` | `1`, the version of this manifest format |
| `file` | The pin's file name, without its folder |
| `kind` | `"bars"` for a bar file; `"raw"` (anything else) is refused everywhere until B11 |
| `bytes` | The pin's size in bytes |
| `sha256` | SHA-256 of the pin's exact bytes, 64 lower-case hex digits (`shasum -a 256 <file>`) |
| `source` | An object: `provider` (text), `request` (text: the URL or the call made), `parameters` (an object: what was asked for, such as the price side, the alignment, whether incomplete candles were dropped). Further keys are kept as written, for example response headers or where a copy came from |
| `fetched_at` | When it was fetched, as a UTC time (below) |
| `fetched_by` | How: the tool, whether an account was used (not which one), and anything done to the bytes |
| `series` | Only for `"bars"`: exactly `ticker`, `timeframe`, `price`, `first_open`, `last_open`, `count`, which must agree with the bar file |
| `notes` | Optional text |

**Never a credential.** A manifest never holds a key, token, password or account number, in `request`, anywhere else in `source`, in `fetched_by` or in `notes`. The repository is public.
- The loader refuses any key or text in those fields matching `api[_-]?key`, `token`, `secret`, `authori[sz]ation`, `password` or `bearer`, in any case. It names where the match is, never the text.
- A manifest that is not valid JSON is refused as "not UTF-8 JSON". Neither the parser's message nor its error is passed on, since that message quotes the text.

### A bar file

```json
{"ticker":"XAU/USD","timeframe":"M30","price":"bid","bars":[
{"t":"2026-06-08T22:00:00.000Z","o":3301.125,"h":3303.5,"l":3299.8,"c":3302.05,"v":412},
{"t":"2026-06-08T22:30:00.000Z","o":3302.05,"h":3304.2,"l":3301.9,"c":3303.75,"v":388}
]}
```

**The object:**
- It holds exactly `ticker`, `timeframe`, `price` and `bars`; another key is refused.
- `ticker` uses the app's names (`XAU/USD`), not a provider's or a venue's symbol.
- `timeframe` is one of `M1`, `M5`, `M15`, `M30`, `H1`, `H4`, `D` (`TIMEFRAMES` in `src/engine/bars/bar.ts`).
- `price` is `mid`, `bid` or `ask`. A file holds one side of the book.

**Each bar:**
- It holds exactly six keys: `t`, the instant the bar opens; `o`, `h`, `l`, `c`, the prices; and `v`, the provider's tick volume.
- Prices are positive, finite JSON numbers, with `low ≤ min(open, close)` and `high ≥ max(open, close)`. A zero or negative price is refused as a placeholder for missing data (`barProblem`).
- Volume is not negative. It is `0` when the provider reports none: say so in `notes`, or every bar is flagged as zero-volume.
- A key repeated within one bar is not refused: `JSON.parse` keeps the last one. The hash still covers the bytes as written.

**The file as a whole:**
- Bars are in the order the provider gave them. Do not sort, drop or fill anything: the quality report shows what is odd, and the registration decides what to do with it.
- It is UTF-8 with no byte-order mark; a leading BOM is refused.
- One bar to a line, as above (`barFileText` in `write.ts` writes exactly this). Any valid JSON loads, but one line per bar keeps a diff or a search to whole bars rather than one line of megabytes.

**Times** are written one way only, exactly as JavaScript's `new Date(ms).toISOString()` writes them: `2026-06-08T22:00:00.000Z`, in UTC, with milliseconds and a `Z`.
- Anything else is refused, including `2026-06-08T22:00:00Z` and `+00:00`. A time without a zone would otherwise be read on the host's clock.
- In Python: `datetime.now(timezone.utc).isoformat(timespec="milliseconds").replace("+00:00", "Z")`.

The shape is the one the bench was asked for. I found no reason to change it. The exact keys and the single time format are additions that make it refusable.

### Writing one

From TypeScript, use `writeBarPin(path, bars, origin)`. It:
1. checks everything first: protected bars, the timeframe label against the steps, and credentials included;
2. validates the manifest's exact text;
3. refuses if either the pin or its manifest already exists;
4. writes the pin and then the manifest, each with an exclusive create, so nothing is overwritten;
5. reads the pin back before returning it, in file order.

**If a create fails** (step 4), the write's own error is raised and what this call made goes:
- **The pin's create fails:**
  - with `EEXIST`, a file appeared since the check; it is not this call's and is kept;
  - on any other failure, the partly written pin goes.
- **The manifest's create fails:**
  - the pin goes;
  - with `EEXIST`, the manifest is not this call's and is kept;
  - on any other failure, the partly written manifest goes too.
- **A removal that fails** does not hide the write's error. The error raised is then a `LeftoverError`:
  - its message is the write's message followed by the paths it could not remove;
  - `leftovers` lists those paths;
  - `cause` is the write's own error.
- The file operations come through `PinIo`, which tests replace to fail one at a chosen moment.

`writeRawPin` always refuses (above).

Written by other means, a bar pin must load through `readBarPin` before it is registered.

## Reading refuses, and names the file

Every refusal is an error starting `pin <path>:`. A pin is refused when:

- the file is missing, or its manifest is missing;
- the manifest is not valid: a missing, mistyped or unknown field, another format, or something that looks like a credential;
- the manifest names another file;
- the byte count differs from the manifest's;
- the SHA-256 differs from the manifest's (one changed byte is enough);
- the file starts with a byte-order mark, or is not UTF-8 JSON;
- the bar file has a key it does not allow;
- the ticker, timeframe, price, bar count, first open or last open differs from the manifest's;
- the timeframe is not in `TIMEFRAMES`, or the price side is not `mid`, `bid` or `ask`;
- a bar is malformed: a missing or extra key, a time not in the format above, a value that is not a number, or one that `barProblem` refuses;
- a bar lies in a protected period;
- two or more bars have no step between consecutive opens equal to the labelled timeframe;
- a bar file has no bars;
- the pin is a raw pin: `loadRawPin` refuses any path, and `readBarPin` refuses a raw manifest as the wrong kind.

Through the registry, a pin is also refused when:
- the pin's SHA-256 or its manifest's own SHA-256 is not the one registered, so a pin rewritten together with its manifest still fails;
- its ticker, timeframe or price is not the registry's;
- it is a raw pin.

### Two ways to read bars

- **`readBarPin` (and `loadPin` in the registry)** gives the bars in file order, duplicates and steps back included, and drops, sorts and repairs nothing. The quality report reads them this way.
- **`loadBarPin` (and `barsOf` in the registry)** gives a `BarSeries`, whose contract is open-time order (`src/engine/bars/bar.ts`). So it refuses a duplicate or a step back, naming the bar.

What a run does with such a pin is its registration's rule (R4.4), which a later unit adds.

## The older pins in `scripts/canonical/data`

They use an embedded format:

```
{ "manifest": { "ticker", "instrument", "granularity", "price", "source", "from", "last_bar", "bar_count", "sha256", "fetched_at" },
  "bars": [ { "date", "open", "high", "low", "close", "volume" } ] }
```

- `legacy.ts` reads them through the same bar checks, protected periods included, into the same file-order bars.
- `price` is OANDA's code: `M` reads as `mid`, `B` as `bid` and `A` as `ask`.
- `granularity` must be in `TIMEFRAMES`.
- `bar_count` and `last_bar` must match the bars.
- `from` is the request's start day, so the first bar may open on or after it, never before.

**Their hash.** Their `sha256` is over `JSON.stringify(bars)`. Checked against all four gold pins on 16 December 2026, it matched each one. It covers the bars' values but not the file's bytes: a changed `fetched_at`, or `1184.1610` written for `1184.161`, would pass it. So the registry also holds the SHA-256 of each whole file, and the loader requires both.

These files are never written here. The hooks refuse it, and pins are immutable.

**Registered:** the four gold pins, D, H4, H1 and M30 (OANDA practice, mid, from 2015-01-01 to 7, 9, 10 and 10 July 2026). **Not registered:** the forex pins in the same folder, while the bench is gold-only, and `ticks-manifest.json` with its folder.

## The data-quality report (07 R4.4)

### What it is

- It is a deterministic JSON value, one per registered pin, committed at `data/quality/<id>.json`.
- `registry.test.ts` recomputes every report and requires the committed file to equal it byte for byte. A stale or missing report fails `make bench`.
- `make bench-quality` rewrites them all. The script writes no output of its own (make echoes the command); `git status` shows which reports changed.
- The report describes. It does not decide: before a run, a registration names the rule it applies to each kind of finding (keep, drop, or leave out the trades that touch it).

### Gold's rules, on OANDA's grid

The weekend and break rules below are **gold's**, as OANDA's grid has them: bars aligned to 17:00 New York, the week closing Friday 17:00 and reopening Sunday, and a daily break from 17:00 to 18:00 (FTMO's break is the same hour).
- `qualityReport` has no default rules: its caller passes them (`goldRules` for gold).
- Each report says so in its `rules.market`.
- `reports.ts` refuses to report on any other ticker until it has rules of its own.
- A pin on another grid still gets sensible weekend bars, since a bar must lie wholly in the weekend. Its gaps and break bars are read against gold's hours.

### The clock

Every weekday and hour below is **New York wall time** (`America/New_York`), read through `src/engine/time/zoned.ts`. So the windows move with US daylight saving, and the host's zone plays no part (a test runs the report under three host zones and checks the switch took effect). The report states the rules it used.

### What it counts

Each finding gives a full `count` and up to 50 `examples` (open times, as above).

| Finding | Definition |
|---|---|
| `duplicates` | Bars whose open time appeared earlier in the file |
| `out_of_order` | Steps where the open time goes back |
| `short_steps` | Steps forward shorter than the timeframe: bars off the grid |
| `gaps` | Steps longer than the timeframe; detail below the table |
| `weekend_bars` | Bars that lie wholly from Friday 17:00 to Sunday 17:00: they open in the weekend and close by the reopen. A bar that opens before the reopen but runs past it holds the new week's prices, and is not one |
| `break_bars` | Bars that open and close inside the 17:00 to 18:00 break, outside the weekend. An H4 or D bar that opens at 17:00 runs past the break and is not one |
| `zero_volume` | Bars with volume 0 |
| `flat_bars` | Bars with open = high = low = close, the usual placeholder |
| `malformed` | Bars that `barProblem` refuses; always 0 for a pin that loaded |
| `spikes` | Bars whose close moved more than `spike_move` from the previous bar's close, whatever the time between them |
| `open_times` | How many bars open at each New York wall time: the grid, and whether daylight saving moved it |

**Gaps.** A gap's missing span runs from the earlier bar's close (its open plus the timeframe) to the later bar's open. The gap is:
- a **weekend** gap when the span lies inside one weekend plus the daily break after it (Friday 17:00 to Sunday 18:00);
- a **daily_break** gap when it lies inside one 17:00 to 18:00 break;
- **other** otherwise: holidays, early closes, missing data.

Weekend and daily-break gaps are counted; other gaps are also listed.

### Spike thresholds

07 names spikes but gives no threshold. The defaults are the audit's own, from its hold-out fetch of 14 December: D 5%, H4 3%, H1 2%, M30 1.5%. For M15, M5 and M1 the default is 1%, which is mine, and unused until such a pin exists.

The thresholds are a parameter (`QualityRules.spikeMove`). A flagged bar is not an error: the registration, not the report, decides whether spikes are kept, dropped, or the trades that touch them left out.

### Not covered

`data_quality.py` also compares two pins on their overlap (the canonical pins against the 28 October refresh). That needs the refresh pins, which are not on this branch, so it is a later unit's.

## The registry

`registry.ts` lists the pins the bench may read. Each entry has:

- an `id`; the four older pins' ids carry the day they were fetched;
- a `path` from the repository root;
- a `kind`: `bars`, or `legacy-bars` for the older format (`raw` exists only to be refused);
- the `sha256` of the file's bytes;
- for `bars`, the `manifestSha256` of the manifest's bytes;
- the `series` it must hold: ticker, timeframe, price.

**When the registry loads,** `checkRegistry` refuses a `raw` entry and any id, path or hash that appears twice.

**To add a pin:**
1. Write it with `write.ts`, or by hand to the format above.
2. Add its entry.
3. Run `make bench-quality`.
4. Commit the pin, its manifest, the entry and its report together.

**No raw pin is registered**, nor can be until B11 (above). FTMO's public symbol data (07 R4.2's source) was meant to be the first. On 16 December the audit found that FTMO's terms (Challenge T&Cs 9.4.3, 9.4.5, 9.4.6) bar copying its site content, so it is not in the repository either way.

**What guards `data/pins` today.** The hooks refuse writes to `scripts/canonical/data` but not yet to `data/pins` (`docs/DEBT.md` D-55). Here the guards are:
- the registry's two hashes;
- the test that fails on any file there the registry does not name;
- review.

`.gitattributes` marks `data/pins` and `data/quality` `-text`, so git never converts their line endings.
