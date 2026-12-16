# Pins

A pin is a file of market data whose exact bytes are hashed, so that every result can name the data it read and nobody can change that data unnoticed. 07 R4.1: pinned and hashed, re-hashed on every load, and a new pin is a new file. 07 R2.8: missing or damaged data fails closed.

| File | Holds |
|---|---|
| `manifest.ts` | The sidecar manifest: its fields and their checks |
| `load.ts` | Loading a new-format pin, with every refusal below |
| `legacy.ts` | Loading the older pins in `scripts/canonical/data`, read-only |
| `quality.ts` | The data-quality report (07 R4.4) |
| `registry.ts` | The pins the bench may read |
| `reports.ts`, `write-reports.ts` | The committed reports under `data/quality/`, and `make bench-quality` |
| `write.ts` | Writing a new pin, never over an existing one |

## The format for new pins

A new pin is two files in `data/pins/`:

- **the pin**, any bytes: a provider's response as it came, or a bar file (below);
- **its manifest**, `<the pin's full file name>.manifest.json`. For example, `xau-usd-m30-oanda-2026-12-20.json` has `xau-usd-m30-oanda-2026-12-20.json.manifest.json`. The full name is kept, extension and all, so `x.csv` and `x.json` can never share a manifest.

Name a pin `<what>-<provider>-<the day it was fetched>.<extension>`, all lower case. A later fetch of the same data is a new file with a new day in its name; a pin is never edited or replaced.

### The manifest

A JSON object. Every field is required except `notes`.

| Field | What it holds |
|---|---|
| `format` | `1`, the version of this manifest format |
| `file` | The pin's file name, without its folder |
| `kind` | `"bars"` for a bar file, `"raw"` for anything else |
| `bytes` | The pin's size in bytes |
| `sha256` | SHA-256 of the pin's exact bytes, 64 lower-case hex digits (`shasum -a 256 <file>`) |
| `source` | An object: `provider` (text), `request` (text: the URL or the call made), `parameters` (an object: what was asked for, such as the price side, the alignment, whether incomplete candles were dropped). Further keys are kept as written, for example response headers or where a copy came from |
| `fetched_at` | When it was fetched, as a UTC time (below) |
| `fetched_by` | How: the tool, the account or none, and anything done to the bytes |
| `series` | Only for `"bars"`: `ticker`, `timeframe`, `price`, `first_open`, `last_open`, `count`, which must agree with the bar file |
| `notes` | Optional text |

### A bar file

```json
{"ticker":"XAU/USD","timeframe":"M30","price":"mid","bars":[
{"t":"2026-12-14T23:00:00.000Z","o":4301.125,"h":4303.5,"l":4299.8,"c":4302.05,"v":412},
{"t":"2026-12-14T23:30:00.000Z","o":4302.05,"h":4304.2,"l":4301.9,"c":4303.75,"v":388}
]}
```

- `ticker` uses the app's names (`XAU/USD`), not a provider's or a venue's symbol.
- `timeframe` is one of `M1`, `M5`, `M15`, `M30`, `H1`, `H4`, `D` (`TIMEFRAMES` in `src/engine/bars/bar.ts`).
- `price` is `mid`, `bid` or `ask`. A file holds one side of the book.
- Each bar holds exactly six keys: `t`, the instant the bar opens; `o`, `h`, `l`, `c`, the prices as JSON numbers; and `v`, the provider's tick volume, `0` when it reports none (say so in `notes`, or every bar is flagged as zero-volume).
- `low ≤ min(open, close)` and `high ≥ max(open, close)`; volume is not negative.
- Bars are in the order the provider gave them. Do not sort, drop or fill anything: the quality report shows what is odd, and the registration decides what to do with it.
- One bar to a line, as above (`barFileText` in `write.ts` writes exactly this). Any valid JSON loads, but one line per bar keeps a diff or a search to whole bars rather than one line of megabytes.

**Times** are written one way only, exactly as JavaScript's `new Date(ms).toISOString()` writes them: `2026-12-14T23:00:00.000Z`, in UTC, with milliseconds and a `Z`. Anything else is refused, including `2026-12-14T23:00:00Z` and `+00:00`. A time without a zone would otherwise be read on the host's clock. In Python: `datetime.now(timezone.utc).isoformat(timespec="milliseconds").replace("+00:00", "Z")`.

The shape is the one the bench was asked for. I found no reason to change it. The six-key rule and the single time format are additions that make it refusable.

### Writing one

From TypeScript, `writeBarPin(path, series, origin)` or `writeRawPin(path, bytes, origin)`. Each checks everything first and refuses if either the pin or its manifest already exists. It writes with an exclusive create, so nothing is overwritten, and loads the pin back before returning it.

Written by other means, a pin must load through `loadBarPin` or `loadRawPin` before it is registered.

## Loading refuses, and names the file

Every refusal is an error starting `pin <path>:`. A pin is refused when:

- the file is missing, or its manifest is missing;
- the manifest is not valid, or names another file;
- the byte count differs from the manifest's;
- the SHA-256 differs from the manifest's (one changed byte is enough);
- the file is not UTF-8 JSON;
- the ticker, timeframe, price, bar count, first open or last open differs from the manifest's;
- the timeframe is not in `TIMEFRAMES`, or the price side is not `mid`, `bid` or `ask`;
- a bar is malformed: a missing or extra key, a time not in the format above, a value that is not a number, or one that `barProblem` refuses;
- a bar file has no bars;
- the pin is loaded as the wrong kind.

Through the registry, it is also refused when the manifest's SHA-256 is not the one registered. A pin rewritten together with its manifest therefore still fails.

Nothing is dropped, sorted or repaired. A series comes back in file order, duplicates and all, even though `BarSeries` is meant to be in open-time order. The report says whether it is.

## The older pins in `scripts/canonical/data`

They use an embedded format:

```
{ "manifest": { "ticker", "instrument", "granularity", "price", "source", "from", "last_bar", "bar_count", "sha256", "fetched_at" },
  "bars": [ { "date", "open", "high", "low", "close", "volume" } ] }
```

- `legacy.ts` reads them through the same bar checks, into the same `BarSeries`.
- `price` is OANDA's code: `M` reads as `mid`, `B` as `bid` and `A` as `ask`.
- `granularity` must be in `TIMEFRAMES`.
- `bar_count` and `last_bar` must match the bars.
- `from` is the request's start day, so the first bar may open on or after it, never before.

Their `sha256` is over `JSON.stringify(bars)`. Checked against all four gold pins on 16 December 2026, it matched each one. It covers the bars' values but not the file's bytes: a changed `fetched_at`, or `1184.1610` written for `1184.161`, would pass it. So the registry also holds the SHA-256 of each whole file, and the loader requires both.

These files are never written here. The hooks refuse it, and pins are immutable.

Registered: the four gold pins, D, H4, H1 and M30 (OANDA practice, mid, 2015-01-01 to July 2026). Not registered: the forex pins in the same folder, while the bench is gold-only, and `ticks-manifest.json` with its folder.

## The data-quality report (07 R4.4)

### What it is

- It is a deterministic JSON value, one per registered pin, committed at `data/quality/<id>.json`.
- `registry.test.ts` recomputes every report and requires the committed file to equal it byte for byte. A stale or missing report fails `make bench`.
- `make bench-quality` rewrites them all and prints nothing; `git status` shows which ones changed.
- The report describes. It does not decide: before a run, a registration names the rule it applies to each kind of finding (keep, drop, or leave out the trades that touch it).

### The clock

Every weekday and hour below is **New York wall time** (`America/New_York`), read through `src/engine/time/zoned.ts`. So the windows move with US daylight saving, and the host's zone plays no part (a test runs the report under three host zones). The report states the rules it used.

### What it counts

Each finding gives a full `count` and up to 50 `examples` (open times, as above).

| Finding | Definition |
|---|---|
| `duplicates` | Bars whose open time appeared earlier in the file |
| `out_of_order` | Steps where the open time goes back |
| `short_steps` | Steps forward shorter than the timeframe: bars off the grid |
| `gaps` | Steps longer than the timeframe. The missing span runs from the earlier bar's close (its open plus the timeframe) to the later bar's open. It is a **weekend** gap when the span lies inside one weekend plus the daily break after it (Friday 17:00 to Sunday 18:00); a **daily_break** gap when it lies inside one 17:00 to 18:00 break; **other** otherwise: holidays, early closes, missing data. Weekend and daily-break gaps are counted; other gaps are also listed |
| `weekend_bars` | Bars that open from Friday 17:00 up to, but not including, Sunday 17:00: the FX and gold week's close and reopen. A Sunday bar at 17:00 or later is the new week's |
| `break_bars` | Bars that open and close inside the 17:00 to 18:00 break (gold's break at OANDA and FTMO), outside the weekend. An H4 or D bar that opens at 17:00 runs past the break and is not one |
| `zero_volume` | Bars with volume 0 |
| `flat_bars` | Bars with open = high = low = close, the usual placeholder |
| `malformed` | Bars that `barProblem` refuses; always 0 for a pin that loaded |
| `spikes` | Bars whose close moved more than `spike_move` from the previous bar's close, whatever the time between them |
| `open_times` | How many bars open at each New York wall time: the grid, and whether daylight saving moved it |

### Spike thresholds

07 names spikes but gives no threshold. The defaults are the audit's own, from its hold-out fetch of 14 December: D 5%, H4 3%, H1 2%, M30 1.5%. For M15, M5 and M1 the default is 1%, which is mine, and unused until such a pin exists.

The thresholds are a parameter (`QualityRules.spikeMove`). A flagged bar is not an error: the registration, not the report, decides whether spikes are kept, dropped, or the trades that touch them left out.

### Not covered

`data_quality.py`'s comparison of two pins on their overlap (the canonical pins against the 28 October refresh) compares two files, not one. It needs the refresh pins, which are not on this branch, so it is a later unit's.

## The registry

`registry.ts` lists the pins the bench may read. Each entry has:

- an `id`: what, provider, fetch day;
- a `path` from the repository root;
- a `kind`: `bars`, `raw`, or `legacy-bars` for the older format;
- the `sha256` of the file's bytes.

To add a pin:

1. Write it with `write.ts`, or by hand to the format above.
2. Add its entry.
3. Run `make bench-quality`.
4. Commit the pin, its manifest, the entry and its report together.

No raw pin is registered yet. FTMO's public symbol data (07 R4.2's source) was meant to be the first. On 16 December the audit found that FTMO's terms (Challenge T&Cs 9.4.3, 9.4.5, 9.4.6) bar copying its site content, so it is not in the repository. The raw path is tested on pins the tests write to a temporary folder.

The hooks refuse writes to `scripts/canonical/data` but not yet to `data/pins`. Here, the registry's hashes and review are the guard.

## The hold-out and the locked windows (07 R4.3)

Nothing here filters by date. A hold-out or locked-window bar must not be in the repository as readable text at all, so no such pin is registered; those pins wait for the protected store (07 §10).

The audit's ruling of 16 December puts the first locked window's start at the Sunday reopen, **12 July 2026 22:00 UTC**. The M30 and H1 gold pins end on Friday 10 July 2026: M30 holds 42 bars and H1 21 bars dated 10 July in UTC (46 and 23 counted from the session that opened on 9 July at 17:00 New York). Those bars are therefore in-sample, and no pin is rewritten. The D and H4 pins end on 7 and 9 July.
