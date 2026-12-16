"""The plain rule until the pause (operator, 16 December): no PR touches a file the five execute.

argv: worktree [base, default origin/dev] [reference worktree at the base's code, default none].
Prints the files the branch changes against its merge base with `base` (renames split into the old and the new
path), and which of them are closed, then exits 1 if any. "Closed" follows VERDICT §7's closed list (audit f6fd2c0)
and adds proposal 1's build and deploy files and the kill switch's own scripts:
  - closure.py's list at HEAD, and at the reference worktree when given (so a deleted or moved executed file is
    caught): the TypeScript the installed jobs, the live routes and the kill switch's route reach;
  - every entry point closure.py starts from must still exist at HEAD;
  - the scripts ops/crontab runs, read from the branch's ops/crontab; the files under /usr/local/lib/quanttrader/
    are installed from scripts/ops/;
  - VERDICT §7's named globs: src/types/**, src/lib/cohort/**, supabase/migrations/**, ops/crontab;
  - what the build and the deploy run on, committed .env* files, the login route deploy.sh checks;
  - the kill switch: scripts/ops/{kill-switch,resume,unpause}.sh and the Makefile, whose host targets run them.
Run the copy in wt/tools/: closure.py writes its lists and tsconfig beside itself. Read-only on the worktrees.
The reference worktree is optional; without it, a deleted or moved executed file is caught only if it is an entry point.
Not covered: what the login page renders through (layouts, components), data the running code reads at run time.
"""
import fnmatch
import os
import re
import subprocess
import sys

wt = os.path.abspath(sys.argv[1])
base = sys.argv[2] if len(sys.argv) > 2 else "origin/dev"
ref = os.path.abspath(sys.argv[3]) if len(sys.argv) > 3 else None
tools = os.path.dirname(os.path.abspath(__file__))


def git(*args, cwd=wt):
    return subprocess.run(["git", "-C", cwd, *args], capture_output=True, text=True, check=True).stdout


def closure_of(tree):
    sha = git("rev-parse", "--short=7", "HEAD", cwd=tree).strip()
    run = subprocess.run([sys.executable, "-I", os.path.join(tools, "closure.py"), tree], capture_output=True, text=True)
    if run.returncode != 0:
        sys.exit(f"closure.py failed on {tree}: {run.stderr.strip()}")
    with open(os.path.join(tools, f"closure-{sha}.txt"), encoding="utf8") as f:
        return {line.strip() for line in f if line.strip()}, run.stdout.splitlines()[0]


executed, summary = closure_of(wt)
ref_summary = None
if ref:
    ref_files, ref_summary = closure_of(ref)
    executed |= ref_files

entries = re.findall(r'^\s+"([^"]+)",', open(os.path.join(tools, "closure.py"), encoding="utf8").read(), re.M)
missing_entries = [e for e in entries if not os.path.exists(os.path.join(wt, e))]

crontab = git("show", "HEAD:ops/crontab")
for path in re.findall(r"/opt/quanttrader/(scripts/[\w./-]+)", crontab):
    executed.add(path)
for name in re.findall(r"/usr/local/lib/quanttrader/([\w.-]+)", crontab):
    executed.add(f"scripts/ops/{name}")

CLOSED_GLOBS = [
    # VERDICT §7
    "src/types/*", "src/lib/cohort/*", "supabase/migrations/*", "ops/crontab",
    # build and deploy (proposal 1)
    "package.json", "pnpm-lock.yaml", "pnpm-workspace.yaml", ".npmrc", ".nvmrc", "tsconfig.json",
    "next.config.*", "postcss.config.*", "babel.config.*", ".babelrc*",
    "middleware.*", "src/middleware.*", "proxy.*", "src/proxy.*",
    "instrumentation.*", "src/instrumentation.*", "instrumentation-client.*", "src/instrumentation-client.*",
    "scripts/ops/deploy.sh", "scripts/ops/deploy-driver.sh", "ops/systemd/*",
    ".env", ".env.*", "*/.env", "*/.env.*", "src/app/(auth)/login/*",
    # the kill switch's own path
    "scripts/ops/kill-switch.sh", "scripts/ops/resume.sh", "scripts/ops/unpause.sh", "Makefile",
]

merge_base = git("merge-base", base, "HEAD").strip()
changed = [p for p in git("diff", "--name-only", "--no-renames", merge_base, "HEAD").split("\n") if p]
# .env.example only lists names (make env-check); nothing reads it at run time.
NOT_CLOSED = {".env.example"}
hits = sorted(
    p for p in changed
    if p not in NOT_CLOSED and (p in executed or any(fnmatch.fnmatchcase(p, g) for g in CLOSED_GLOBS))
)

print(f"five_check: {wt} at {git('rev-parse', '--short=7', 'HEAD').strip()}, against {base} (merge base {merge_base[:7]})")
print(f"  HEAD: {summary}")
if ref_summary:
    print(f"  reference {ref}: {ref_summary}")
print(f"  closed set: {len(executed)} files plus {len(CLOSED_GLOBS)} globs; changed files (renames split): {len(changed)}")
failed = False
if missing_entries:
    failed = True
    print(f"  MISSING ENTRY POINTS at HEAD: {missing_entries}")
if hits:
    failed = True
    print(f"  TOUCHES {len(hits)} closed file(s):")
    for p in hits:
        print(f"    {p}")
if failed:
    sys.exit(1)
print("  touches no file the five execute")
