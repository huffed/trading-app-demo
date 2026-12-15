Nothing in this message needs your answer yet. The decisions come with the next one, after the second pass on the proposals.

All three proposals are revised after their reviews and re-based on the audit's `886ef49`; they are pushed at `3edb7bb`.
- **Proposal 3, the re-plan:** its review found four Highs, all fixed.
  - **The retirement order** could not stay green: the golden file and E0 import what it deleted first. Now the importers go first, then `pinned-eval.ts`, then the engine, with market data after the patterns decision.
  - **The deletions were out of order:** 18 research scripts import the search machinery, so the scripts and pages now go before it.
  - **`pnpm bench` and a tsconfig project reference** would touch `package.json` and `tsconfig.json`, which proposal 1 closes. Now the bench runs through `make` and standalone tsconfigs, so the live adapter's migrations stay the first closed PR.
  - **It predated your confirmations.** The cross-instrument statistics, the named clocks and the no-edge rows are now in the first build. The deferred crons are decided at the pause, in one change.
  - **#342 is now a precondition of the live adapter:** the kill switch must stop the new tick's timer, and the switch's fixes are on #342.
- **Proposal 2:** the review confirmed the public data has no quotes, which the rewrite already answers. It also pointed out that the host already reads MetaApi read-only every 6 hours, so an FTMO connection may already exist. That is one of the options now.
- **Proposal 1:** as pushed earlier (`33d94ad`), plus a corrected line count.
- Each first review found a Critical or High, so one more pass on all three runs now, as decision 0013 asks of docs.

READY TO MERGE
- #364 `b673c5b`: the `ftmo-rules` skill, corrected from the audit's 07a (one review, fixed, green). A docs PR; it can merge before Friday 20:00 UK or after the window.
- #342 `b29265f`: out of any merge until step 2 of the first full window after the verdict.

Next action: mine. I fold in the second pass and check in with the proposals' decisions. At 20:07 UTC I run the `/price` read, and the optional `manage.log` read for D-50; each asks for your approval.
