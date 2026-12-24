# The bench

The offline half of Phase E: the adapter that runs a registered rule over pinned data and reports the result. The audit's `review/07-bench-requirements.md` (07) lists what it must do and how each requirement is proved; `MODERNISATION.md` and the Phase E plan on the status branch give the order.

## Where things are

- `src/engine/`: what the bench and, later, the live adapter share: clocks, bars, instruments, rules, fills, sizing. It imports only Node's built-ins and its own files.
- `src/bench/`: the offline adapter: pins, the runner, registration and ledgers, statistics, the one-page result. It imports only Node's built-ins, its own files and `src/engine/`.
- Nothing outside `src/bench/` imports it, so Next never builds it.
- `src/bench/boundary.test.ts` checks all three rules on every run.
- `src/bench/pins/`: pinned data (07 R4.1, R4.3, R4.4). It covers the format for new pins, loading that fails closed, the protected periods (`protected.ts`), the older pins (read-only), the registry, and the quality reports committed under `data/quality/`. Its README has the format.

## Rules for code here

- **Strict from the first commit (VERDICT P17).** `src/engine/tsconfig.json` adds `noUncheckedIndexedAccess` and `exactOptionalPropertyTypes` to the root's settings, and `src/bench/tsconfig.json` extends it. `make typecheck` runs `tsc -p` on both. `src/bench/strict-flags.test.ts` fails if either flag is dropped.
- **The target lint set always.** `make lint` runs `eslint.config.strict.mjs` on both folders, not only on added files.
- **No host clock.** Every time is an instant (milliseconds since the epoch) or a wall time in a named zone (`src/engine/time/zoned.ts`). Tests that touch time run under more than one host zone.
- **Missing data fails closed (07 R2.8).** No fallback, no substitute provider, no stale bar.
- **A pin is immutable.** A new pin is a new file, re-hashed on every load (07 R4.1).
- **No protected bar enters the repository (07 R4.3).** The hold-out and the locked windows are in `src/bench/pins/protected.ts`; the bar writer and every bar read refuse a bar inside them. Raw pins, whose dates cannot be read, are neither written, registered nor read. All of them wait for the protected store (B11).

## Commands

```bash
make bench        # the engine's and the bench's tests only
make bench-check  # their strict typecheck, the target lint set and their tests
make bench-quality  # rewrite data/quality/<id>.json for every registered pin
make check        # everything CI runs; includes all of the above
```
