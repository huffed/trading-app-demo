# 0016 — An E0 test file may answer one named upstream address from replies held in the repo

**Date:** 2026-12-14 · **Status:** active, amends [0014](0014-e0-tests-before-the-verdict.md) (condition 3) · **Decided by:** the operator (the exception, quoted under Evidence). The requirements on a file that uses it come partly from the operator's instructions for the first such file (real replies, a dummy key, the assertions on `fetch`), made general by the session. The rest are the session's.

## Decision

Decision 0014's condition 3 has one exception. An E0 test file may answer one named upstream address from replies held in the repo. Every other call still throws. An address is a scheme, a host and a path, for example `https://api.twelvedata.com/price`.

Condition 3 now reads: "They use fixtures and stubs only, and pinned data, never the live tables, a broker or the network. Each E0 test file stubs `fetch` to throw and mocks the broker adapter as a module, so that a missed mock fails the test instead of reaching out. One exception (decision 0016): a file may answer one named upstream address from replies held in the repo, with every other call still throwing; the file's header names the address and the reason. Decision 0016 lists what such a file also does."

A file that uses the exception also:

- answers only the queries its tests expect at that address;
- never names a broker's address, and still mocks the broker adapter as a module. The exception lifts the `fetch` stub for one address only;
- keeps its replies in files under `tests/`, so that condition 1 is unchanged. A held reply does not change once merged: a different reply is a new file;
- uses real replies where a source exists. A source is a reply read from the named address, with the time and the way it was read recorded, or the upstream's own documentation, and the header names which. A reply read at another address of the same service counts as unverified for this one. Where no source settles a part of a reply, such as its status line at this address, the file may construct only that part around a body that was read or documented. The header marks that part unverified;
- uses a dummy key;
- asserts every URL `fetch` was called with, and that it was called with no other.

## Why

`fetchBatchQuotes` (`src/lib/market-data/twelve-data.ts`) calls `/price` (`:95`). It has two silent ways to give no price:

- a non-OK status makes it throw, and both of its callers in the engine swallow the throw: the manage tick at `src/lib/scan/manage.ts:120-124`, and the scan at `src/lib/scan/engine.ts:171-175` (the call is at `:172`);
- a 200 whose body has no price, an error body for instance, gives an empty map and no throw.

The E0 files so far mock `fetchBatchQuotes` as a module, so its own code never runs and neither path can be pinned. A fake at `fetch` runs it.

The audit attributes, by inference, the fills booked at a 4h bar's close to Twelve Data's daily quota running out. See `review/log.md`, "The fills booked at a bar's close", on the audit's branch; its arithmetic is marked inferred there. The reply that matters is the refusal at `/price` once the quota is spent.

## Alternatives considered

- **Keep mocking `fetchBatchQuotes` as a module.** Rejected: its two no-price paths never run.
- **Let the test reach Twelve Data.** Rejected: it would need the network, a real key and credits, and would not be repeatable.
- **Allow any address, or several in one file.** Rejected: one named address per file keeps every other missed mock visible, which is what condition 3 is for.

## Consequences

- Condition 3's catch still holds for every other address. A call to any other URL throws, and the assertion on `fetch`'s calls fails the test even where the engine swallows the throw.
- Review checks the exception, as it checks condition 3 today. It looks for one named address and its reason in the header, the replies' sources, and the requirements above.
- `docs/MODERNISATION.md` copies 0014's four conditions. Its condition 3 is amended to match.

## Evidence

- **The operator's message of 2026-12-14.**
  - The session had asked whether an E0 file may fake Twelve Data's reply. The operator answered "yes".
  - On what the exception allows: "an E0 file may answer one named upstream address from replies held in the repo, with every other call still throwing. The file's header names the address and the reason."
  - On why it is its own PR: "Decision 0014's condition 1 lets an E0 PR change three docs outside `tests/`, and the decisions log is not one of them."
  - For the first such file, the operator said: "The replies are real ones" and "The test's key is a dummy. The file asserts the address `fetch` was called with, and that nothing else was called."
- **A quota refusal, read with the host's key.**
  - The call was `GET https://api.twelvedata.com/api_usage`, with the key in an `Authorization: apikey` header read from the host's env file at run time.
  - It was made on 2026-12-14 at 22:10:44 UTC, from the host, as one prompted command.
  - The status was `HTTP/2 429`.
  - The body was `{"code":429,"message":"You have run out of API credits for the day. 1028 API credits were used, with the current limit being 800. Wait for the next day or consider switching to a paid plan that will remove daily limits at https://twelvedata.com/pricing","status":"error"}`.
- **The refusal's status at `/price` has not been read.**
  - The 429 above came from `/api_usage`.
  - `docs/DEBT.md` D-04 and D-47, and the audit's passage above, say the quota refusal arrives as an HTTP 200 error body.
  - Which of the two `/price` sends is unsettled.
- **Twelve Data's documentation, read 2026-12-14.**
  - `twelvedata.com/docs/introduction`, "Errors", says an error is "a JSON object with `code`, `message`, and `status` keys". It lists 429 as "API request limit reached for your key".
  - It does not say in words whether an error arrives with a non-OK status line or with a 200.
