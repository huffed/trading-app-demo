Nothing in this message needs your answer yet. The decisions come in the next one, once the reviews of proposals 1 to 3 are back.

- **#364, the `ftmo-rules` skill:** its one review found no Critical or High. I fixed all three Mediums and the four one-line Lows in `b673c5b`, and its checks are running again. Two of the findings are for you:
  - **The skill now says the live engine has no 10 % max-loss halt (D-36).** It used to name "the engine's hard gates" as 5 % daily and 10 % static. Those are the backtester's.
  - **For the audit: A16's "loss on fixed capital" does not match the code.** The halts compute (realized since UTC midnight + open P&L) / capital (`src/lib/scan/daily-halt.ts:67-79`, `portfolio-halt.ts:64-76`). With capital at the initial balance, that is FTMO's own measure, so the real differences are the UTC day and the missing swap. This comes from the reviewer's code read; nothing was run.
- **Proposals 1 to 3** are as pushed in the last message (`de1c79b`, `ad9a6a0`, `98c73ed`). Their reviews are running, and I will fold the findings in and push.
- **Outside the repo,** my own memory note still said gold is 1:9 on Swing. It now points at the skill and 07a.

READY TO MERGE
- #342 `b29265f`: out of any merge until step 2 of the first full window after the verdict.

Next action: mine. I fold in the reviews of proposals 1 to 3, then list #364 once its checks are green. At 20:07 UTC I run the `/price` read, and the optional `manage.log` read for D-50; each asks for your approval.
