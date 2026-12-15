This message needs your answer: five decisions, below.

The four items are done. Each proposal had two reviews, which is the most a docs file gets. Everything both reviews found is fixed. All of it is pushed at `276fbd9` on `status/2026-11-18`, read against the audit's `886ef49`.

- **1, the fence** (`docs/status/2026-12-15-p1-fence-and-landing.md`):
  - **What stays closed until the pause:** TypeScript's own resolution finds 169 executed files, 22 of them not on `live-paths.txt`. To those a short hand-kept list adds what Next runs by name, the dependencies, the deploy script, the service unit and the check's own machinery.
  - **The pause:** a ledger row of fixed shape, with the five ids held in a closed file, and an unpause row that withdraws it.
  - **The fence blocks nothing today,** because it is not a required check. So making it required is a step before the verdict lands.
- **2, quotes** (`...-p2-quote-logger.md`): FTMO's public data has no quotes (the audit's 07b).
  - The spread history can come now from OANDA's bid and ask candles, with no window. That is a download I will ask about.
  - FTMO's own quotes can come from the repo's existing MetaApi sampler, if the connection is an FTMO account.
- **3, the re-plan** (`...-p3-phase-e-replan.md`):
  1. landing;
  2. deletions nothing running reaches;
  3. about 20 bench PRs in new paths;
  4. research at `make bench-accept`;
  5. the live adapter with the placebo, after #342's full window;
  6. the old engine retired, importers first.

  The pause falls at the live adapter's migrations, months away, so nothing waits for the five.
- **4, the skill:** #364, reviewed, fixed and green.
- **Two findings for you and the audit:**
  - `dev`'s canonical gold M30 and H1 pins hold 40 bars from 10 July 2026, 01:00 to 20:30 UTC, inside the first locked window.
  - A16's "loss on fixed capital" does not match the halt code; the real differences are the UTC day and the missing swap.
- **Where I disagree with the audit:**
  - its results files stay on the branch, because some carry hold-out prices;
  - a rule's own replica comes before its hold-out leg rather than before its cheap kill;
  - D1's p can be reproduced only within Monte Carlo error;
  - E2b is dropped;
  - declining a quote source departs from R4.6.

READY TO MERGE
- #364 `b673c5b`: the `ftmo-rules` skill, corrected from the audit's 07a (one review, fixed, green). A docs PR; it can merge before Friday 20:00 UK or after the window.
- #342 `b29265f`: out of any merge until step 2 of the first full window after the verdict.

BLOCKED ON YOU
1. Approve proposal 3's order as Phase E's order?
   Recommended: yes, with the landing first, from the Sunday after the window.
2. Approve proposal 1's rule as decision 0017, built after Saturday's deploy, then the fence and closure checks made required on `protect-dev` (a settings change you authorise)?
   Recommended: yes.
3. Which accounts does the existing MetaApi connection hold, and does a `scripts/broker-spread-samples.jsonl` from earlier runs exist anywhere?
   Recommended: if one account is FTMO's, run the repo's own sampler read-only on a timer, installed in a short window after Saturday's.
4. The 40 bars of 10 July in `dev`'s M30 and H1 pins: will you ask the audit to rule on them?
   Recommended: yes; if they are in the window, new trimmed pins as new files, before the bench reads them.
5. R7.4: each rule's own replica before its hold-out leg, and before a kill that lands within a quarter of the line, rather than before every run?
   Recommended: yes, if the audit agrees.

Next action: mine. At 20:07 UTC I run the `/price` read, then the optional `manage.log` read for D-50; each asks for your approval. Then I open the small tests-and-docs PR from the reply.
