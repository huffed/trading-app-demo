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
  - the kill switch: scripts/ops/{kill-switch,resume,unpause}.sh and the Makefile, whose host targets run them,
    and a GNUmakefile or makefile, which make would read before the Makefile.
The Makefile exception (operator, 17 December; decision 0018) is in makefile_problems below. A changed Makefile
passes only when both hold:
  - every host target's rule, and the rule of anything it depends on, is the same text in both files;
  - every added or removed line is one of: a blank line; a comment; a rule header of literal names, none a host
    target, a special target or a makefile; a .PHONY line; a recipe line of such a rule. No such line names a
    host target, ends in a backslash or follows one, lies inside a define, or starts with a word make reads as a
    directive or a modifier (DIRECTIVES), even one written to look like a rule header (`export : X`); and a
    recipe line counts only under a header this check can read, with only blanks, comments and recipe lines
    between them. Neither file may hold a control character other than tab.
  So a line make reads as an assignment, a directive or a conditional is refused, whatever it names.
The operator's condition is that `make -n` prints the same for each host target before and after. The guard
refuses `make -n <host target>` from any session, so this check is proposed as the stand-in. The operator has not
accepted it (STAND_IN_ACCEPTED), so a changed Makefile stays closed even when the check holds; the output says
whether it holds. It is stricter than comparing `make -n` output in two ways: a changed assignment such as PATH,
which make exports to every recipe, and an `unexport`, which takes a variable from every recipe, leave `make -n`
unchanged, and both are refused here.
Run the copy in wt/tools/: closure.py writes its lists and tsconfig beside itself. Read-only on the worktrees.
The reference worktree is optional; without it, a deleted or moved executed file is caught only if it is an entry point.
Not covered: what the login page renders through (layouts, components), data the running code reads at run time,
and what make reads from outside the file (the environment, MAKEFLAGS, the command line).
"""
import difflib
import fnmatch
import os
import re
import subprocess
import sys

# ---- The Makefile exception (decision 0018) ---------------------------------------------------------------------

HOST = ("deploy", "deploy-pointer", "status", "logs", "kill-switch", "resume", "unpause")
HOST_WORD = re.compile(r"(?<![\w-])(deploy|deploy-pointer|status|logs|kill-switch|resume|unpause)(?![\w-])")
MAKEFILES = {"Makefile", "makefile", "GNUmakefile"}
NAME = r"[A-Za-z0-9_][A-Za-z0-9_.-]*"
# A rule header with literal names: single colon, literal prerequisites, an optional comment; no `=`, `;`, `$`, `%`.
HEADER = re.compile(rf"^({NAME}(?: +{NAME})*) *:(?![:=])((?:[ \t]+[A-Za-z0-9_./-]+)*)[ \t]*(?:#.*)?$")
PHONY = re.compile(rf"^\.PHONY:((?: +{NAME})+)[ \t]*(?:#.*)?$")
# Any rule header, to find rules and their recipes in both files: names, then a colon that is not `:=`.
ANY_HEADER = re.compile(rf"^((?:{NAME}|\.[A-Z_]+)(?: +{NAME})*) *:(?!=)(.*)$")
COMMENT = re.compile(r"^ *#")
DEFINE_START = re.compile(r"^ *(?:(?:override|export) +)*define\b")
DEFINE_END = re.compile(r"^ *endef\b")
# GNU make reads these first words as a directive or a modifier before it parses rules (read.c, eval), so a line
# that starts with one is never a rule, even when it looks like one (`export : X`, `ifdef :`, `sinclude : x.mk`).
DIRECTIVES = frozenset((
    "define", "endef", "undefine", "ifdef", "ifndef", "ifeq", "ifneq", "else", "endif",
    "include", "-include", "sinclude", "override", "export", "unexport", "private", "vpath", "load", "-load",
))
# make drops a carriage return before a newline, so `\` CR LF continues a line that Python sees as not ending in `\`.
CONTROL = re.compile(r"[\x00-\x08\x0b-\x1f\x7f]")
# The operator has not accepted this check as the stand-in for `make -n` (decision 0018). Until they do, a changed
# Makefile stays a closed file even when the check holds; the output says whether it holds.
STAND_IN_ACCEPTED = False


def is_directive(line):
    """True when make's first word of the line, with any trailing colons, is a directive or a modifier."""
    words = line.split(None, 1)
    return bool(words) and (words[0] in DIRECTIVES or words[0].rstrip(":") in DIRECTIVES)


def define_mask(lines):
    """True for every line of a define ... endef block, both ends included."""
    mask, depth = [], 0
    for line in lines:
        if not line.startswith("\t") and DEFINE_START.match(line):
            depth += 1
            mask.append(True)
        elif depth:
            mask.append(True)
            if DEFINE_END.match(line):
                depth -= 1
        else:
            mask.append(False)
    return mask


def in_recipe_context(line):
    """A recipe line, a blank line or a comment: what make passes over inside a rule's recipe."""
    return line.startswith("\t") or not line.strip() or bool(COMMENT.match(line))


def rule_blocks(lines):
    """Every rule: target -> [(its header and recipe lines, trailing blanks and comments trimmed; its prerequisites)]."""
    inside = define_mask(lines)
    blocks = {}
    for i, line in enumerate(lines):
        if inside[i] or line.startswith("\t") or is_directive(line):
            continue
        m = ANY_HEADER.match(line)
        if not m:
            continue
        j = i + 1
        while j < len(lines) and not inside[j] and in_recipe_context(lines[j]):
            j += 1
        while j > i + 1 and (not lines[j - 1].strip() or COMMENT.match(lines[j - 1])):
            j -= 1
        prerequisites = m.group(2).split("#", 1)[0].replace("|", " ").replace(":", " ").split()
        for name in m.group(1).split():
            blocks.setdefault(name, []).append((tuple(lines[i:j]), prerequisites))
    return blocks


def host_closure(blocks):
    """The host targets and every target they depend on, directly or not."""
    seen, todo = set(), list(HOST)
    while todo:
        target = todo.pop()
        if target in seen:
            continue
        seen.add(target)
        for _, prerequisites in blocks.get(target, []):
            todo.extend(p for p in prerequisites if p in blocks)
    return seen


def owner_of(lines, i, inside):
    """The names on the rule header whose recipe line i is, or None when it is not under a readable header."""
    j = i - 1
    while j >= 0 and not inside[j] and in_recipe_context(lines[j]):
        j -= 1
    if j < 0 or inside[j] or is_directive(lines[j]):
        return None
    m = ANY_HEADER.match(lines[j])
    return m.group(1).split() if m else None


def line_problem(lines, i, inside):
    """Why changed line i is outside the exception's allowlist, or None."""
    line = lines[i]
    if inside[i]:
        return "inside a define block"
    if line.endswith("\\"):
        return "ends in a backslash, which joins the next line to it"
    if i > 0 and lines[i - 1].endswith("\\"):
        return "follows a line ending in a backslash, so make reads it as part of that line"
    if not line.strip() or COMMENT.match(line):
        return None
    if not line.startswith("\t") and is_directive(line):
        return "starts with a make directive or modifier, which make reads before any rule"
    if line.startswith("\t"):
        if HOST_WORD.search(line):
            return "a recipe line naming a host target"
        owner = owner_of(lines, i, inside)
        if owner is None:
            return "a recipe line not under a rule header this check can read"
        if any(n in HOST or n.startswith(".") or n in MAKEFILES for n in owner):
            return f"a recipe line of {' '.join(owner)}"
        return None
    if HOST_WORD.search(line.split("#", 1)[0]):
        return "names a host target"
    if PHONY.match(line):
        return None
    m = HEADER.match(line)
    if m:
        if any(n in MAKEFILES for n in m.group(1).split()):
            return "a rule for a makefile, which make would run before any goal, even under -n"
        return None
    return ("not a blank line, a comment, a rule header of literal names, a .PHONY line or a recipe line: "
            "an assignment, a directive or a conditional changes how make reads the file")


def makefile_problems(old_text, new_text):
    """(changed line count, [problems]) for the Makefile exception; no problem means it holds."""
    old, new = old_text.split("\n"), new_text.split("\n")
    problems = []
    for label, lines in (("the base's", old), ("the head's", new)):
        for n, line in enumerate(lines, 1):
            if CONTROL.search(line):
                problems.append(f"{label} line {n} holds a control character other than tab, which make and this "
                                f"check may read differently: {line!r}")
    old_blocks, new_blocks = rule_blocks(old), rule_blocks(new)
    for target in HOST:
        if len(old_blocks.get(target, [])) != 1:
            problems.append(f"the base's Makefile does not have exactly one rule for {target}, so it cannot be compared")
    for target in sorted(host_closure(old_blocks) | host_closure(new_blocks)):
        if [b for b, _ in old_blocks.get(target, [])] != [b for b, _ in new_blocks.get(target, [])]:
            problems.append(f"the rule of {target}, a host target or one it depends on, is not the same text")
    matcher = difflib.SequenceMatcher(None, old, new, autojunk=False)
    removed, added = [], []
    for tag, i1, i2, j1, j2 in matcher.get_opcodes():
        if tag != "equal":
            removed.extend(range(i1, i2))
            added.extend(range(j1, j2))
    for sign, lines, indices in (("-", old, removed), ("+", new, added)):
        inside = define_mask(lines)
        for i in indices:
            why = line_problem(lines, i, inside)
            if why:
                problems.append(f"{sign}{i + 1}: {why}: {lines[i]}")
    return len(removed) + len(added), problems


# ---- The closure check ------------------------------------------------------------------------------------------

def main():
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

    closed_globs = [
        # VERDICT §7
        "src/types/*", "src/lib/cohort/*", "supabase/migrations/*", "ops/crontab",
        # build and deploy (proposal 1)
        "package.json", "pnpm-lock.yaml", "pnpm-workspace.yaml", ".npmrc", ".nvmrc", "tsconfig.json",
        "next.config.*", "postcss.config.*", "babel.config.*", ".babelrc*",
        "middleware.*", "src/middleware.*", "proxy.*", "src/proxy.*",
        "instrumentation.*", "src/instrumentation.*", "instrumentation-client.*", "src/instrumentation-client.*",
        "scripts/ops/deploy.sh", "scripts/ops/deploy-driver.sh", "ops/systemd/*",
        ".env", ".env.*", "*/.env", "*/.env.*", "src/app/(auth)/login/*",
        # the kill switch's own path; make reads GNUmakefile, then makefile, before Makefile
        "scripts/ops/kill-switch.sh", "scripts/ops/resume.sh", "scripts/ops/unpause.sh",
        "Makefile", "GNUmakefile", "makefile",
    ]

    merge_base = git("merge-base", base, "HEAD").strip()
    changed = [p for p in git("diff", "--name-only", "--no-renames", merge_base, "HEAD").split("\n") if p]
    # .env.example only lists names (make env-check); nothing reads it at run time.
    not_closed = {".env.example"}
    hits = sorted(
        p for p in changed
        if p not in not_closed and (p in executed or any(fnmatch.fnmatchcase(p, g) for g in closed_globs))
    )

    makefile_exception = None
    if "Makefile" in hits:
        makefile_exception = makefile_problems(git("show", f"{merge_base}:Makefile"), git("show", "HEAD:Makefile"))
        if not makefile_exception[1] and STAND_IN_ACCEPTED:
            hits.remove("Makefile")

    print(f"five_check: {wt} at {git('rev-parse', '--short=7', 'HEAD').strip()}, against {base} (merge base {merge_base[:7]})")
    print(f"  HEAD: {summary}")
    if ref_summary:
        print(f"  reference {ref}: {ref_summary}")
    print(f"  closed set: {len(executed)} files plus {len(closed_globs)} globs; changed files (renames split): {len(changed)}")
    failed = False
    if makefile_exception is not None:
        count, problems = makefile_exception
        if problems:
            print(f"  Makefile: {count} changed line(s); the exception does not hold:")
            for problem in problems:
                print(f"    | {problem}")
        elif STAND_IN_ACCEPTED:
            print(f"  Makefile: {count} changed line(s), each on the exception's allowlist, and the {len(HOST)} host "
                  f"targets' rules the same text: passes under the exception (decision 0018)")
        else:
            print(f"  Makefile: {count} changed line(s), each on the allowlist, and the {len(HOST)} host targets' "
                  f"rules the same text: the proposed stand-in holds, but the operator has not accepted it, so the "
                  f"Makefile stays closed until the operator runs `make -n` on both checkouts (decision 0018)")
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


if __name__ == "__main__":
    main()
