# The `/price` read of 15 to 16 December

For the operator's message of 15 December: "One refused `/price` call ... on the first weekday evening after 19:00 UTC". It answered with a price, so this records it, as that message asks, and it is not repeated without asking.

## The call

- **One prompted command from the host.** The key was read from the host's env file at run time and sent as an `Authorization: apikey` header on stdin. It was not printed and was not in the URL. The command was the same as the `/api_usage` read of 14 December, with the URL changed.
- **URL:** `https://api.twelvedata.com/price?symbol=XAU%2FUSD`.
- **It ran after midnight, not in the evening.** I sent it at about 20:08 UTC on Tuesday 15 December. It started at 00:41:31 UTC on Wednesday 16 December, when it was approved at its prompt, or when the machine woke; I cannot tell which.
- **The reply as received:** the status line, the date and the three credit headers. The body's value is left out of this public file. The whole reply is in `wt/tools/td/price-2026-12-16T004131Z.txt` on the workstation.

```
HTTP/2 200
date: Wed, 16 Dec 2026 00:41:31 GMT
api-credits-left: 7
api-credits-request: 1
api-credits-used: 1
{"price":"<the gold price, five decimals>"}
```

## What it says, and what it does not

- **The quota was not spent at 00:41:31 UTC.**
- **That says nothing about the evening.** The refusal of 14 December says "Wait for the next day". If Twelve Data's day is the UTC day, the day's count had restarted 41 minutes before this call. I have not checked when its day turns.
- **So the open point stands as D-04 and D-47 word it:** "which status `/price` gives the day's-credits refusal is not settled". E0's quote scenario already pins both statuses, a 429 and a 200, with the body read at `/api_usage`.
- **The credit headers look per minute, not per day.** Used plus left was 8 in both replies: 3 + 5 at `/api_usage` on 14 December, and 1 + 7 tonight. That fits an allowance of 8 a minute. I have not checked Twelve Data's documentation, so this is inferred.
- **The call spent one of the day's credits.**

## What follows

- **No tests-and-docs PR.** The operator's message tied it to a refusal: the new held reply, and the fixtures' sources, D-04 and D-47 corrected with it. A price is not a refusal. The fixtures' sources, D-04 and D-47 already say the refusal at `/price` is unverified, and that is still true. The worktree for it holds no change.
- **D-47's escaped pipes** move back to the window's ledger PR, where the operator's message of 15 December first put them. They are committed on `docs/window-2026-12-19-ledger` (`6ef62a8`, local until the ledger PR opens after step 6 on Sunday).
- **The `manage.log` read for D-50 was not run.** It was allowed "the same evening", and by 00:41 UTC the evening had passed. D-50 keeps its wording: the 06:35 tick was not cut, inferred, and its line was not read.
