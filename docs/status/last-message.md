**B6a's second review, on its fixes, found no Critical or High.** It found three Mediums and some Lows, all now being fixed:
- **The reopen:** the fill check takes the closure's end as the reopen. B4's calendar can chain closures, a weekend followed by a holiday, so the input becomes the reopen itself (B4's `nextOpen`). A DEBT row for B8 records that until the runner is wired, the closure is believed rather than checked.
- **F23's limit** used the rule's timeframe, not the data's. On daily bars it let a fill through inside the next day's closure. The limit now takes the fill data's timeframe, with daily-bar and daylight-saving tests.
- **A fill whose bid is already through the stop** passed the record, with R_fill −8 against R_nom −0.03. It is now refused, as a gap past the stop is.

The next review of B6a is the last the rules allow. If it finds a Critical or High, I stop and ask you.

D3's docs-fix review and the D2 build are still running.

READY TO MERGE
- #342 `b29265f`: out of any merge until step 2 of the first full window after the verdict.

BLOCKED ON YOU
1. Withdrawn: "Will the closure check's reading of the changed Makefile lines stand in for `make -n` in the Makefile exception, since the guard refuses `make -n` beside a host target from any session?"
2. Shall I read the host's `heartbeat.log` for 7 November, 12:35 to 13:00 UTC, to show the `idle` answers and the ping lines? It is one prompted, read-only command.
3. Will the rewritten closure check (`docs/status/tools/five_check.py`, `4cd187a`) stand in for `make -n` in the Makefile exception?
4. Where do the real instrument values live, since none may enter this repository?
5. May B4's test spec hold the three values its types allow only one of, which equal 07's description of FTMO's platform: the platform clock at New York plus seven hours, the rollover at 00:00 platform time, and a point equal to the price step?
6. B4's third review, the last the rules allow, found two Highs in the closure check and none in B4's code: how shall I go on?
7. Did Saturday's window run? `../qt-window`, where its session was to leave the ledger rows, does not exist.
8. The guard refuses removing the five journal and validate files under a `[param]` folder: will you remove them yourself, so D3 can delete the rest of both features?

Next action: yours, questions 6, 7 and 8. Mine meanwhile: B6a's second fixes and their review, D3's review, D2.
