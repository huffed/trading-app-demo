# 0016 — An E0 test file may answer one named upstream address from replies held in the repo

**Date:** 2026-12-14 · **Status:** active, amends [0014](0014-e0-tests-before-the-verdict.md) (condition 3) · **Decided by:** the operator, 2026-12-14.

## Decision

Decision 0014's condition 3 has one exception. An E0 test file may answer one named upstream address from replies held in the repo. Every other call still throws.

Condition 3 now reads: "They use fixtures and stubs only, and pinned data, never the live tables, a broker or the network. Each E0 test file stubs `fetch` to throw and mocks the broker adapter as a module, so that a missed mock fails the test instead of reaching out. One exception (decision 0016): a file may answer one named upstream address from replies held in the repo, with every other call still throwing; the file's header names the address and the reason."

A file that uses the exception also:

- keeps its replies in files under `tests/`, so that condition 1 is unchanged;
- uses real replies. Each one is either read from the upstream, with the time and the way it was read recorded, or taken from the upstream's own documentation, and the header names which. A shape that no source settles is marked unverified in the header;
- uses a dummy key;
- asserts the address `fetch` was called with, and that nothing else was called.

## Why

`fetchBatchQuotes` (`src/lib/market-data/twelve-data.ts`) has two silent ways to give no price:

- a non-OK status makes it throw, and both callers swallow the throw: the manage tick at `src/lib/scan/manage.ts:120-124`, and the scan at `src/lib/scan/engine.ts:171-175` (the call is `:172`);
- a 200 whose body has no price, an error body for instance, gives an empty map and no throw.

The E0 files so far mock `fetchBatchQuotes` as a module, so its own code never runs and neither path can be pinned. A fake at `fetch` runs it.

The audit explains the bookings at a 4h bar's close by Twelve Data's daily quota running out. That is the reply this exception is for.

## Alternatives considered

- **Keep mocking `fetchBatchQuotes` as a module.** Rejected: its two no-price paths never run.
- **Let the test reach Twelve Data.** Rejected: it would need the network, a real key and credits, and would not be repeatable.
- **Allow any address, or several in one file.** Rejected: one named address per file keeps every other missed mock failing, which is what condition 3 is for.

## Consequences

- Condition 3's catch still holds for every other address: a call to any other URL throws, as before.
- Review checks the exception, as it checks condition 3 today. It looks for: one named address and its reason in the header, the replies' sources, and the two assertions on `fetch`.
- `docs/MODERNISATION.md` copies 0014's four conditions; its condition 3 is amended to match.

## Evidence

- **The operator's message of 2026-12-14.** On the fake: "yes". On what it allows: "an E0 file may answer one named upstream address from replies held in the repo, with every other call still throwing. The file's header names the address and the reason." On why the change gets its own PR: the decisions log is not one of the three docs that 0014's condition 1 lets an E0 PR change.
- **The quota reply, read with the host's key.**
  - The call was `GET https://api.twelvedata.com/api_usage`, with the key in an `Authorization: apikey` header read from the host's env file at run time. It was made on 2026-12-14 at 22:10:44 UTC, from the host, as one prompted command.
  - The status was `HTTP/2 429`. The body was `{"code":429,"message":"You have run out of API credits for the day. 1028 API credits were used, with the current limit being 800. Wait for the next day or consider switching to a paid plan that will remove daily limits at https://twelvedata.com/pricing","status":"error"}`.
- **Twelve Data's documentation.**
  - `twelvedata.com/docs/introduction`, "Errors", says an error is "a JSON object with `code`, `message`, and `status` keys". It lists 429 as "API request limit reached for your key". It does not say in words whether an error arrives with a non-OK status line or with a 200.
  - The read above is the first observation in this repo of the daily refusal's status line, from `/api_usage` (read 2026-12-14).
