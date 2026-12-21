**D2 is committed (`7e76989`, not pushed), and its review is running.**
- **What it deletes:**
  - 41 superseded research scripts: P7's unfenced deletions, less the three old-engine tools and the broker-mirror switch, which is D1;
  - their two runners and 33 checked-script rows;
  - 9 results files that nothing cites.

  That comes to about 12,700 lines out.
- **What stays:** 68 results files that a kept doc or file cites, as your rule says, and every `.md` note. I restored one note the builder had deleted, the retraction of 29 June's portfolio acceptance: the packet it retracts stays, so the retraction stays beside it.
- **Checks passed:**
  - `make check`;
  - `make backtest`: golden MATCH;
  - the closure check against `dev`: exit 0, it touches no file the five execute.
- **The ESLint warning budget** ratchets from 166 to 148.
- **New DEBT rows:** D-65 to D-68, covering files that still name deleted scripts, the Python sidecar now without a caller, modules only their own tests import, and results that outlived their writers.

D3's last docs review, and B6a's second fixes, are still running.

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

Next action: yours, questions 6, 7 and 8. Mine meanwhile: the D2 and D3 reviews, B6a's second fixes and their review.
