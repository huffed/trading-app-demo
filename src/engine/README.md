# The engine

What the bench (`src/bench/`) and, later, the live adapter share: one implementation of the clocks, bars, instruments, rules, fills and sizing (VERDICT §3, "one engine, two adapters"; 07 R1.1).

- It imports only Node's built-ins and its own files (`src/bench/boundary.test.ts`).
- It compiles with `noUncheckedIndexedAccess` and `exactOptionalPropertyTypes` (`tsconfig.json` here; VERDICT P17).
- It never reads the host's time zone (07 R3.1): `time/zoned.ts` converts between instants and wall times in named zones.

| Folder | Holds | 07 |
|---|---|---|
| `time/` | Instants and wall times in named zones; the three clocks (New York, FTMO's platform time, FTMO's Prague day); the US and EU DST changes and split periods, from the rules; the named daily times, each unverified until read from its exchange | R3.1, R3.2 |
| `bars/` | The bar and series types | R1.1, R1.2 |

The bench's README has the rules for code in both folders.
