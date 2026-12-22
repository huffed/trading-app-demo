**B7a's second review (of `d3808c9`) found no Critical or High, one Medium and ten Lows.** Its builder is fixing them now.
- **The Medium:** finer bars settle a coarse bar only through a chain of series that each cover their parent bar, so F23's pins around the break, given alone under H4 bars, are passed over without an error. The README and DEBT will say so, with a test through the chain. A consequence is stated too: on D bars with no such chain, no target is ever taken, because every D bar opens inside the daily closure.
- **The Lows, fixed where one line, otherwise DEBT rows:**
  - a fill inside a closure is now refused;
  - two readings are put to the audit;
  - wording in two DEBT rows;
  - a duplicate bar at the walk's start;
  - an unknown timeframe;
  - the last `wednesday` identifiers renamed.
- **The reviewer's slip, which it reported:** a read-only `grep` was refused, and the reviewer re-ran it in another form, against its brief.
- **Next:** these fixes get one review, B7a's third and the last the rules allow. If it finds a Critical or High, I stop and ask.

**B7b, the costs, is still being built.**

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

Next action: yours, questions 6, 7 and 8. Mine meanwhile: B7a's second-review fixes, then its third review; B7b is built.
