Nothing in this message needs your answer yet. The decisions come with proposal 3's revision.

Proposals 1 and 2 are revised and pushed (`33d94ad`).
- **Proposal 1, the fence:** its review found two Highs, both fixed.
  - **The fence blocks nothing today.** `live-path fence` is not yet a required check on `protect-dev`. Making it required, with decision 0015's own three commands, is now a step before the verdict lands, and you authorise it.
  - **Next runs files that TypeScript's listing never sees.** These are a `next.config.js` beside the `.ts`, Babel configs, middleware, proxy and instrumentation files with any extension, and committed `.env*` files. They are now closed by glob, with a rule against a new file that shadows a closed one.
  - **The Mediums, also fixed:** the check's own machinery is closed; the pause row has a fixed shape and can be withdrawn by an unpause row; `src/types/**` and `src/lib/cohort/**` are closed whole, as you confirmed §7. Waiting for the positions to close is the default way to pause.
- **Proposal 2 is rewritten.** The audit's 07b, pushed this morning, shows FTMO's public symbols data carries no quotes at all, so my first design could not work.
  - The cheapest source now needs no logger and no window: **OANDA's bid and ask candles** (`price=BA`), from the provider the app already uses for bars. That gives years of history for gold and for the multi-market list. I have not tried it yet; one request settles it, and the pull is a download I will ask you about first.
  - **FTMO's own quotes** need a read-only platform connection, which is your decision (07b; 06a D10). If you choose one, a host job logs them and measures FTMO's spread against OANDA's.
- **The audit's branch moved to `886ef49`.** It records your confirmations, adds 07b and four registration drafts, and adds the cross-instrument requirements to the first build (07 R3.2, R6.1 to R6.3). Proposal 3 is being revised for it.
- **#364, the `ftmo-rules` skill:** reviewed, fixed and green at `b673c5b`.

READY TO MERGE
- #364 `b673c5b`: the `ftmo-rules` skill, corrected from the audit's 07a (one review, fixed). A docs PR; it can merge before Friday 20:00 UK or after the window.
- #342 `b29265f`: out of any merge until step 2 of the first full window after the verdict.

Next action: mine. Proposal 3 is revised with its review and the audit's `886ef49`, then I check in with the decisions. At 20:07 UTC I run the `/price` read, and the optional `manage.log` read for D-50; each asks for your approval.
