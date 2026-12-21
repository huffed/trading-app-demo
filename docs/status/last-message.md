**B6a is done:** `d2e15a1`, with its final `make check` passing (190 files, 4704 passed, 32 expected fail). Its branch is pushed as `origin/feat/bench-b6a`. It is held off `feat/bench` until milestone 1's head is settled, so that milestone 1 holds no M2 unit.

**M2's next unit, B7a, has started:** the price exits inside bars, on top of B6a (`src/engine/fills/`).
- **The rules it implements, from 07:**
  - the closing side (R2.1);
  - the stop before the target in one bar (R2.2);
  - gaps (R2.3, F5, F20);
  - exits due inside a break (F12);
  - slippage as a stated figure (R2.10);
  - the widest spread for long bars (F2), and rounding against the rule (F3);
  - a price exit before a time or rule exit (F13), and the fill bar's range (F14);
  - bars that include closed minutes (F24).
- **Plain values:** like B6a, it takes instrument values as plain numbers, so it does not wait on B4.
- **The brief:** it carries the blinding and figure rules, and now also says that a guard refusal is met with the Edit tool or a stop, never a script.

READY TO MERGE
- #342 `b29265f`: out of any merge until step 2 of the first full window after the verdict.
- #367 `9d9fd25`: Phase E D3, first part (the trades, performance and backtest pages and three Reports tabs). Out of any merge until question 7 is answered.
- #368 `02f4278`: Phase E D2 (41 superseded research scripts, their two runners and 10 results files). Out of any merge until question 7 is answered.

BLOCKED ON YOU
1. Withdrawn: "Will the closure check's reading of the changed Makefile lines stand in for `make -n` in the Makefile exception, since the guard refuses `make -n` beside a host target from any session?"
2. Shall I read the host's `heartbeat.log` for 7 November, 12:35 to 13:00 UTC, to show the `idle` answers and the ping lines? It is one prompted, read-only command.
3. Will the rewritten closure check (`docs/status/tools/five_check.py`, `4cd187a`) stand in for `make -n` in the Makefile exception?
4. Where do the real instrument values live, since none may enter this repository?
5. May B4's test spec hold the three values its types allow only one of, which equal 07's description of FTMO's platform: the platform clock at New York plus seven hours, the rollover at 00:00 platform time, and a point equal to the price step?
6. B4's third review, the last the rules allow, found two Highs in the closure check and none in B4's code: how shall I go on?
7. Did Saturday's window run? `../qt-window`, where its session was to leave the ledger rows, does not exist.
8. The guard refuses removing the five journal and validate files under a `[param]` folder: will you remove them yourself, so D3 can delete the rest of both features?

Next action: yours, questions 6, 7 and 8. Mine meanwhile: B7a is built, then reviewed.
