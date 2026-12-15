# Proposal 2: a quote and spread logger

For the operator's message of 15 December, item 2 (VERDICT §8, item 2; 07 R2.1). This is a proposal; nothing in it is built.

**Read at:** the audit's branch at `ea71af0` (`review/07-bench-requirements.md` R2.1, R4.1, R4.2; `review/07a-challenge-numbers.md` §1; `review/08-research-queue.md` §5 and §7); `dev` at `5bd8470`.

**What the bench needs:** a pinned, hashed table of spread by instrument and by half-hour of the week, built from logged quotes or ticks, with its source (R2.1). It is the input that takes longest to collect, so it starts first.

## Recommendation

**A small job on the host polls FTMO's public symbols data every 5 minutes and saves each reply as it came.**

| | |
|---|---|
| **What it calls** | One `GET` of the data behind FTMO's Symbols page (`https://ftmo.com/wp-json/ftmo/symbols`, the address 07a §1 cites). One request returns every symbol, so the rate does not grow with the number of instruments |
| **How often** | Every 5 minutes: 288 requests a day, a seventh of the 2,000 FTMO allows a trading robot (07a §1). A half-hour of the week then gets 6 samples a week, about 78 in three months, per instrument |
| **Restraint** | No retries. After a 429 or a 5xx it skips the next six polls. A generic client name with no personal detail. A `--max-time` of 20 s. FTMO's `robots.txt` is read once before it is installed, and the job is not installed if that file disallows the path |
| **What it writes** | Each reply, gzipped, as received, to `/var/lib/quanttrader/quotes/<UTC date>/<UTC time>.json.gz`, plus one line per poll in a log: time, HTTP status, bytes. Nothing is parsed on the host |
| **What it is** | A shell script under `scripts/ops/`, and a systemd service and timer under `ops/systemd/`, running as `ops`, with `Nice=10`, a memory cap and a CPU quota so it cannot starve the service. It imports nothing from `src/`, writes no database table and calls nothing on the engine |
| **How it is watched** | The daily summary gains `quotes=<replies saved in the last 24 h>`, so a stopped logger shows the next morning (`scripts/ops/ops-health.sh`) |
| **How the data leaves the host** | `make quotes-pull` on the workstation copies the files read-only over `ssh qt` and prompts, like `make status`. Once a month, a script builds the pin: per instrument, per half-hour of the week on FTMO's platform clock, the median and the 90th percentile of the spread, with counts, gaps and oddities in a manifest, hashed (R4.1). The host's copies stay until a later window removes those already pinned |

**Why the host, and why a timer.**
- It is the one machine that is always on and already calls out.
- A systemd timer keeps the logger out of `ops/crontab`. In proposal 1 that file is closed until the five are paused, because its lines start and stop the engine's jobs.
- It also gives the job its own unit, limits and journal.

**Why not the alternatives:**
- **OANDA's pricing API:** another venue's spread, and it needs an account id.
- **MetaApi on the FTMO account:** a broker connection, which no session makes.
- **GitHub Actions:** a schedule that GitHub delays and drops under load, and no place to keep the data.
- **A Supabase table:** a migration, and `supabase/migrations/**` is closed until the pause.
- **The workstation:** a work laptop that sleeps.

## What it depends on, and what would change the design

1. **The audit's check, which is in progress:** whether the data carries bid and ask, or the spread, for every symbol. If it carries them for gold only, the logger still runs and covers gold. Other markets then need another source, and FTMO's platform symbol list is the operator's to read or to authorise (VERDICT §8, item 5).
2. **Whether the reply is live.** A page's data can be served from a cache for minutes or hours. The first day's files settle it: consecutive replies must differ, or carry a time that moves. If the data is cached longer than a half-hour, it cannot fill half-hour bins. The logger is then stopped, and the spread comes from the history route below alone.
3. **The reply's size.** At 288 replies a day, a gzipped reply of 30 KB is about 9 MB a day, or about 3 GB a year. The first day gives the real figure. If it is large, the script keeps only the quote fields, which needs `jq` (not installed) or Node (installed), and that is a change to the script, not to the design.

## The history, now, with no window

The logger gives the venue's own spread, but only from the day it starts. A spread table for the bench's in-sample years can be built now, offline, from Dukascopy's historical ticks:
- `scripts/canonical/fetch-dukascopy-ticks.ts` is one of the two data fetchers P7 keeps;
- the repo has gold ticks for March to September 2026 only (VERDICT §8, item 2).

That table would be another venue's spread. So on the months where both exist, the ratio between FTMO's logged spread and Dukascopy's is measured by half-hour, and stated in the pin's manifest. This is a bench task (R2.1), not part of the logger, and proposal 3 places it.

## The PR and the window

- **One tooling PR:**
  - the script;
  - the service and the timer;
  - the `ops-health` line;
  - the `make quotes-pull` target;
  - the runbook section with the install's four host commands and their pass lines;
  - tests in `tests/ops/`, as for the other ops scripts;
  - `docs/STACK.md`, `DEV_SETUP` and a decision note.

  About 250 lines. It has host commands, so at most three reviews.
- **When it can merge:** after Saturday's window is over. The plan holds any PR that changes `ops/` or `scripts/ops/` until then (`docs/PHASE_D_PLAN.md:134`), so it cannot be installed on Saturday.
- **The window it needs:** a short one of its own, about 20 minutes on a Saturday or Sunday:
  - read `robots.txt`;
  - copy three files;
  - enable the timer;
  - see the first reply and the next one 5 minutes later;
  - a ledger row.

  The earliest is the weekend of 26–27 December, or it goes with the next full window. Each week's delay is a week less data. The history route above loses nothing meanwhile.
- **Fence:** none of its paths is on `live-paths.txt` or in proposal 1's closed set.

## Not checked

- FTMO's data itself: its fields, freshness and size. I did not call it; the audit is checking it, and the logger's first day measures the rest.
- FTMO's `robots.txt` and the site's terms for automated reads. Both are read before the install.
- The host's free disk space. It is read at the install, and the size above decides whether it matters.
