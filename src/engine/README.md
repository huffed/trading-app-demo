# The engine

What the bench (`src/bench/`) and, later, the live adapter share: one implementation of the clocks, bars, instruments, rules, fills and sizing (VERDICT §3, "one engine, two adapters"; 07 R1.1).

- It imports only Node's built-ins and its own files (`src/bench/boundary.test.ts`).
- It compiles with `noUncheckedIndexedAccess` and `exactOptionalPropertyTypes` (`tsconfig.json` here; VERDICT P17).
- It never reads the host's time zone (07 R3.1): `time/zoned.ts` converts between instants and wall times in named zones.

| Folder | Holds | 07 |
|---|---|---|
| `time/` | Instants and wall times in named zones; the three clocks (New York, FTMO's platform time, FTMO's Prague day); the US and EU DST changes and split periods, from the rules; the named daily times, each unverified until read from its exchange | R3.1, R3.2 |
| `bars/` | The bar and series types; the venue's grid, OANDA's daily and 4-hour bars on 17:00 New York, each bar's close computed from its open, a 4-hour bar at the fall-back night's repeated 01:00 refused (the data never shows one); the look-ahead trap, a series seen as of now that holds only closed bars, with look-ahead and warm-up reads refused and counted apart | R1.1, R1.2, R3.1 |
| `trades/` | The entry and exit intents; when an entry fills (the grid's next bar) and on which side, and after a closure of the venue at that instant, at F23's one instant, the open of the first fill-data bar at or after the reopen (the reopen itself when it is on that grid), the reopen an input until B8 wires the calendar; risk to unrounded lots from the balance at the decision and a reference on the fill side; R_fill and R_nom; the bars a time exit counts; the closed trade record, its exit reasons and its checks | R1.1, R1.3, R2.1, R2.3, R2.5, R2.9; §13 F1, F3, F8, F9, F10, F14, F23 |

The bench's README has the rules for code in both folders.
