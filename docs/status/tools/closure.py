"""The files the installed jobs execute, by TypeScript's own resolution (tsc --listFilesOnly), compared with live-paths.txt.

argv: worktree. Writes closure-<sha>.txt and a summary to stdout. Read-only on the worktree.
"""
import fnmatch
import json
import os
import subprocess
import sys

wt = os.path.abspath(sys.argv[1])
tools = os.path.dirname(os.path.abspath(__file__))
sha = subprocess.run(["git", "-C", wt, "rev-parse", "--short=7", "HEAD"], capture_output=True, text=True).stdout.strip()

ENTRIES = [
    # routes the installed crons call (ops/crontab -> wrapper -> URL)
    "src/app/api/cron/scan-active-algorithms/route.ts",
    "src/app/api/cron/manage-positions/route.ts",
    "src/app/api/cron/heartbeat/route.ts",
    "src/app/api/cron/alpha-decay/route.ts",
    "src/app/api/cron/reconcile-broker-positions/route.ts",
    "src/app/api/admin/snapshot-oanda-positioning/route.ts",
    "src/app/api/admin/prune-sentiment-cache/route.ts",
    # the kill switch's route
    "src/app/api/admin/flatten-algo/route.ts",
    # scripts the installed wrappers run
    "scripts/canonical/m1-progress.ts",
    "scripts/canonical/snapshot-broker-health.ts",
    "scripts/cohort-report.ts",
    # runs on every /api call, cron ticks included
    "middleware.ts",
    # server actions that can scan or close a position (D-29)
    "src/app/(dashboard)/algorithms/actions.ts",
    "src/app/(dashboard)/algorithms/paper-trading-actions.ts",
    # server actions that write rows the five read (second review, 2026-12-15)
    "src/app/(dashboard)/algorithms/watchlist-actions.ts",
    "src/app/(dashboard)/portfolios/actions.ts",
]

cfg = {
    "extends": os.path.join(wt, "tsconfig.json"),
    "compilerOptions": {"incremental": False, "noEmit": True},
    "include": [],
    "files": [os.path.join(wt, e) for e in ENTRIES],
}
cfg_path = os.path.join(tools, "tsconfig.closure.json")
with open(cfg_path, "w", encoding="utf8") as f:
    json.dump(cfg, f, indent=2)

tsc = os.path.join(wt, "node_modules", ".bin", "tsc")
out = subprocess.run([tsc, "-p", cfg_path, "--listFilesOnly"], capture_output=True, text=True, cwd=wt)
if out.returncode != 0 and not out.stdout:
    sys.exit(out.stderr)
files = sorted(
    os.path.relpath(p, wt)
    for p in (line.strip() for line in out.stdout.splitlines())
    if p.startswith(wt + os.sep) and os.sep + "node_modules" + os.sep not in p
)

globs = [
    g.strip()
    for g in open(os.path.join(wt, ".claude/hooks/live-paths.txt"), encoding="utf8")
    if g.strip() and not g.startswith("#")
]


def fenced(path):
    for g in globs:
        if g.endswith("/**") and path.startswith(g[:-2]):
            return True
        if fnmatch.fnmatchcase(path, g):
            return True
    return False


tracked = subprocess.run(["git", "-C", wt, "ls-files"], capture_output=True, text=True).stdout.split()
closure = set(files)
with open(os.path.join(tools, f"closure-{sha}.txt"), "w", encoding="utf8") as f:
    f.write("\n".join(files) + "\n")

executed_unfenced = [p for p in files if not fenced(p)]
fenced_not_executed = [p for p in tracked if fenced(p) and p not in closure and (p.endswith(".ts") or p.endswith(".tsx") or p.endswith(".sh") or p.endswith(".mjs"))]

print(f"commit {sha}; entries {len(ENTRIES)}; executed files {len(files)}; of them fenced {len(files) - len(executed_unfenced)}, unfenced {len(executed_unfenced)}")
print("== executed, not on live-paths.txt:")
for p in executed_unfenced:
    print("  ", p)
print(f"== on live-paths.txt, code, not executed: {len(fenced_not_executed)}")
for p in fenced_not_executed:
    print("  ", p)
