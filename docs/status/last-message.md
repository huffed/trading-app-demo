This is a progress note on your 16 December message. One question for you is at the end: where B4's instrument values come from.

**Two corrections, both mine:**
- **The fence.** `live-path fence` has been a required check on `dev` since 14 December 17:45 UTC; I added it on your order. My 15 December documents said it wasn't required. #365 records it. It's green and on READY TO MERGE.
- **I read a stale audit.** My first revision of proposal 3 was written against the audit's `886ef49`. Its review showed the audit had pushed five commits that morning (now `f6fd2c0`). Three of those change my work:
  - **New entries have not stopped yet.** No single statement does exactly what you asked, so the audit ran none. It put the choice to you, as its question 1.
  - **FTMO's terms forbid automated reading and copying of its site.** So there is no logger on FTMO's quote stream, and no FTMO symbol data in this public repository; the audit asks you about the existing file.
    - My B3 brief had copied that file in. I withdrew it before anything was committed.
  - **07 §13 adds 24 findings from B18,** with fixes that change B4 and B6 to B8. Two of them are your choices, in the audit's question 3: the sizing base and which R the statistics use.

**Done:**
- **#366,** the bench's draft PR on `feat/bench`, is open. It carries B1 after one review (no Critical or High, two Mediums fixed, the rest in D-54).
- **B2 (clocks and named times)** is built and rebased: 609 engine and bench tests pass. It now holds the audit's reads of 16 December: the Tokyo close, the Osaka close and the CME settlement windows.
- **B3 (pins and the data-quality report)** is built and rebased: 143 tests pass, and no FTMO data is in its history.
- **`five_check.py`** now covers VERDICT §7's whole closed list, plus the build, deploy and kill-switch files.
  - **B1 touches one of those: the Makefile**, because it runs the kill switch. B1 only adds lint and bench targets, but milestone 1 merges after the pause all the same.
- **The window sheet** is filled in again for `dev` at `4b9a6bd` (`0f2a354`).

**Running now:**
- B2's review is back: no Critical or High, two Mediums and six Lows. Its agent is fixing them. One Medium is that a named exchange time not yet read from its exchange is now refused unless a caller asks for it.
- B3's review is back with one High: nothing stopped a pin holding hold-out or locked-window bars from being written or committed. Also three Mediums and eight Lows. Its agent is fixing them, starting with one constant for the protected periods: before 2015 and from 12 July 2026 22:00 UTC on. B3 then gets a second review.
- B5 (bars and the look-ahead trap) by an agent, and the second review of the rewritten revision, are still running. I push the revision once that review's findings are fixed.

READY TO MERGE
- #365 `49c8b4e`: docs only. It records that the fence is required (D-48, DEV_SETUP §12, 0015, `CLAUDE.md`'s line). It had one review; three Mediums and three Lows were found and fixed. Checks are green, and it touches no file the five execute.
- #342 `b29265f`: out of any merge until step 2 of the first full window after the verdict.

BLOCKED ON YOU
1. Where should B4's instrument values come from, now that FTMO's data can't be pinned here?
   Recommended: for gold, build B4 from the values in the audit's own 07a and 07b, cited as the audit's reading of 15 December. Mark unverified what they lack: the lot step, the minimum lot, the triple-swap weekday and the commission basis. Other instruments wait until you read their values from FTMO's page by hand, or until an account exists.

Next action: mine. I fold B2 and B3 into `feat/bench` as their reviews clear and push the revision after its review. Then B4 follows your answer and B5 follows its agent.
