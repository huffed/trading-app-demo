# Decisions log

One short file per choice that shapes the system: what was decided, why, when, and what the alternatives were. A decision is logged when it is made — in the same PR — or retroactively when it is discovered undocumented (marked `retro`). Reversed decisions are not deleted; a new entry supersedes the old one and both link.

Format: `NNNN-short-slug.md` with the fields **Date · Status (active / superseded by NNNN / proposed / not used) · Decision · Why · Alternatives considered · Consequences · Evidence**. Keep each under a screen. Anything that changes `algorithms.rules` in the database, a deploy or cron script, a halt threshold, a provider, a hosting or billing choice, or a tooling rule gets an entry.

| # | Decision | Status |
|---|---|---|
| [0001](0001-remove-dead-llm-strategy-selector.md) | Remove the dead LLM strategy-template selector and 21 other unreachable files | active |
| [0002](0002-one-pr-at-a-time.md) | One PR at a time against `dev`; no stacked PRs | active, amended by 0018 (`feat/bench`) |
| [0003](0003-paper-fills-from-twelve-data.md) | Paper fills come from Twelve Data quotes, not the OANDA bar feed (`retro`, reason not recorded) | active, under audit review |
| [0004](0004-live-path-guard-is-a-hook.md) | Live-runner paths are guarded by a hook with a session override; secrets, pinned data and the golden file by deny rules | active |
| [0005](0005-reproducible-deploy-and-production-pointer.md) | Deploys run one reviewed script on the host from `make deploy`; `main` is the production pointer that script moves; `ops/` captures the host | active |
| [0006](0006-fence-covers-trading-code-not-infrastructure.md) | The live-path fence covers trading code (exact list inside), not infrastructure; `ops/**` and `scripts/ops/**` are not fenced | active, amends 0004 |
| [0007](0007-node-26-ops-user-loopback-tailscale.md) | Node 26 LTS system-wide, the `ops` process user, loopback + Tailscale, HTTPS git remote (revisit if the repo goes private) | active |
| [0008](0008-kill-switch.md) | One kill switch: pause, flatten (paper rows and the broker side of mirrored positions), stop the service and the crons, alert, record; resume never un-pauses | active, amended by 0010 |
| [0009](0009-alerts-and-rotation.md) | The host alerts on its own (OnFailure, deploy result, daily summary via ntfy), weekly log rotation, nightly gate on dev | active |
| [0010](0010-live-table-rule.md) | A MetaApi redeploy without `APPLY=1` is infrastructure, prompted, with a ledger row. The live-table rule: `make kill-switch`, `make resume` and `make unpause` are the only session path that writes the live tables; they prompt every time, no committed make rule can pre-approve them, they write a ledger row; the kill switch may flatten mirrored positions, and once mirroring is on resume and unpause count as acting on the broker account; read-only broker access is allowed | active, amends 0008; amended by 0012 |
| [0011](0011-backups-and-restore-drill.md) | Nightly age-encrypted backups to the Storage Box through a read-only role, 30 nights, a drilled restore | active; restore drilled 2026-11-07 to 11-10 |
| [0012](0012-one-authorised-live-table-statement.md) | A session may run one live-table statement when the operator's message in that turn authorises it: before-values shown, ids named, `returning`, the expected row count, a stop on a mismatch, its own ledger line; a `CLAUDE.md` rule, no hook | active, amends 0010 |
| [0013](0013-working-with-the-operator.md) | A session's waits reach the operator's phone; questions only at the end of a turn; the operator merges; one review round for plain docs, at most three for code, tooling and runbooks | active, amended by 0018 (`feat/bench`) |
| [0014](0014-e0-tests-before-the-verdict.md) | E0's live-path tests may land before the audit verdict: tests only, nothing fenced, no live data | active, amended by 0016 |
| [0015](0015-live-path-fence-in-ci.md) | The live-path fence also runs on GitHub: a PR into `dev` that changes a fenced path fails unless `review/VERDICT.md` is on `dev` and the title says `[changes fenced live paths]`; it runs `dev`'s copy (`pull_request_target`) and reads the PR only through the API | active, amends 0004; the event policy is in place (2026-11-25) and the required check comes once the job is seen running on a PR on or after 2 December |
| [0016](0016-e0-held-replies-for-one-address.md) | An E0 test file may answer one named upstream address from replies held in the repo; every other call still throws, and the header names the address and the reason | active, amends 0014 |
| 0017 | Not used: the number of a proposal (a CI-checked closed list until the five's pause) that the operator declined on 2026-12-16 | not used |
| [0018](0018-bench-integration-branch.md) | The bench reaches `dev` in operator-approved milestones from one integration branch, `feat/bench`: units reviewed on their own branches, one writer, `dev` merged in rather than rebased, and after each squash a plain merge of it once `git diff --quiet S HEAD` shows the trees equal | proposed; active from the merge of the bench's milestone 1; amends 0002 and 0013 for `feat/bench` |
| [deploys](deploys.md) | Ledger: one row per deploy and per host change | running |

`evidence/` holds raw host output that ledger rows cite. Temporary files do not survive on the workstation (a session's scratch space is cleaned within days), so evidence a row depends on is committed with that row. The repo is public: before committing, read the file for the ntfy topic, the ping URL, tokens, credentials and anything new that D-18 would keep private. Verbatim yields to secrets, and a redaction is noted in the file's header.
