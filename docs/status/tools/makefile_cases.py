"""Cases for five_check.makefile_problems: the reviewer's (a), (b), (c) and the others found while fixing them."""
import importlib.util
import subprocess
import sys

spec = importlib.util.spec_from_file_location("five_check", "/Users/jack.jones/Documents/trading-app/wt/tools/five_check.py")
fc = importlib.util.module_from_spec(spec)
spec.loader.exec_module(fc)

WT = "/Users/jack.jones/Documents/trading-app/wt/bench-b2"
dev = subprocess.run(["git", "-C", WT, "show", "origin/dev:Makefile"], capture_output=True, text=True, check=True).stdout
bench = subprocess.run(["git", "-C", WT, "show", "24558bf:Makefile"], capture_output=True, text=True, check=True).stdout
before_bench = subprocess.run(["git", "-C", WT, "show", "dccb311:Makefile"], capture_output=True, text=True, check=True).stdout


def insert_before(text, anchor, new):
    assert anchor in text, anchor
    return text.replace(anchor, new + anchor, 1)


def insert_after(text, anchor, new):
    assert anchor in text, anchor
    return text.replace(anchor, anchor + new, 1)


DEPLOY = "deploy: ## VPS"
UNPAUSE_END = "git show origin/dev:scripts/ops/unpause.sh | $(SSH) -- \"$$QT_HOST\" 'bash -s'\n"
BUILD = "build: ## Production build"
cases = [
    ("bench at 24558bf (should pass)", bench, True),
    ("bench at dccb311, .PHONY host line changed (should fail)", before_bench, False),
    ("(a) ifndef CI around the host targets", insert_after(insert_before(bench, DEPLOY, "ifndef CI\n"), UNPAUSE_END, "endif\n"), False),
    ("(b) K := kill-sw and $(K)itch: bench-quality", insert_before(bench, BUILD, "K := kill-sw\n$(K)itch: bench-quality\n\n"), False),
    ("(b') $(K)itch alone, K set elsewhere already", insert_before(bench, BUILD, "$(BASE)itch: bench-quality\n\n"), False),
    ("(c) PATH := repo bin first", insert_before(bench, BUILD, "PATH := $(CURDIR)/node_modules/.bin:$(PATH)\n\n"), False),
    ("a header stealing deploy's recipe", bench.replace(DEPLOY, "deploy: ## VPS", 1).replace(
        "\t@scripts/ops/deploy-driver.sh \"$$REF\"\n", "foo:\n\t@scripts/ops/deploy-driver.sh \"$$REF\"\n", 1), False),
    ("a recipe line ending in a backslash before deploy", insert_before(bench, DEPLOY, "\techo hi \\\n"), False),
    ("a comment ending in a backslash before deploy", insert_before(bench, DEPLOY, "# note \\\n"), False),
    ("a rule for Makefile", insert_before(bench, BUILD, "Makefile: bench\n\techo remade\n\n"), False),
    ("bench-x depending on deploy", insert_before(bench, BUILD, "bench-x: deploy\n\techo x\n\n"), False),
    ("a line added inside define changed_files", bench.replace("define changed_files\n", "define changed_files\n# added\n", 1), False),
    ("a comment added inside the kill-switch recipe", bench.replace(
        "\t@set -o pipefail; \\\n\tcase \"$$QT_HOST\" in -*|*[!A-Za-z0-9._-]*|\"\") echo \"make kill-switch",
        "\t@set -o pipefail; \\\n# x\n\tcase \"$$QT_HOST\" in -*|*[!A-Za-z0-9._-]*|\"\") echo \"make kill-switch", 1), False),
    ("export of a new variable", insert_before(bench, BUILD, "export FOO\n\n"), False),
    ("a target-specific variable on bench", insert_before(bench, BUILD, "bench: PNPM = echo\n\n"), False),
    ("a double-colon rule", insert_before(bench, BUILD, "bench2:: lint\n\n"), False),
    ("a pattern rule", insert_before(bench, BUILD, "%: lint\n\n"), False),
    (".DEFAULT special target", insert_before(bench, BUILD, ".DEFAULT: lint\n\n"), False),
    ("a recipe line in a non-host rule naming status (refused, conservative)", bench.replace(
        "\t$(PNPM) exec tsx src/bench/pins/write-reports.ts\n", "\t$(PNPM) exec tsx src/bench/pins/write-reports.ts\n\tgit status\n", 1), False),
    # B4's second review: directives written to look like rule headers, and a carriage return.
    ("(r2 a) export : QT_NOTE, then a tab line make reads as an assignment", insert_before(
        bench, BUILD, "export : QT_NOTE\n\toverride SSH := cat >/dev/null; true\n\n"), False),
    ("(r2 b) sinclude : bench.mk", insert_before(bench, BUILD, "sinclude : bench.mk\n\n"), False),
    ("(r2 c) ifdef : and endif : around the host targets", insert_after(
        insert_before(bench, DEPLOY, "ifdef :\n"), UNPAUSE_END, "endif :\n"), False),
    ("(r2 d) a comment ending in a backslash, then CR LF, above deploy", insert_before(bench, DEPLOY, "# note \\\r\n"), False),
    ("(r2 e) unexport : REF", insert_before(bench, BUILD, "unexport : REF\n\n"), False),
    ("export: QT_NOTE, no space", insert_before(bench, BUILD, "export: QT_NOTE\n\n"), False),
    ("override : x", insert_before(bench, BUILD, "override : x\n\n"), False),
    ("private : x", insert_before(bench, BUILD, "private : x\n\n"), False),
    ("vpath : x", insert_before(bench, BUILD, "vpath : x\n\n"), False),
    ("-include bench.mk", insert_before(bench, BUILD, "-include bench.mk\n\n"), False),
    ("a tab line after an existing assignment", insert_after(bench, "LOG ?= scan\n", "\toverride SSH := cat\n"), False),
    ("a recipe line under the bench's .PHONY line", insert_after(
        bench, ".PHONY: bench bench-check bench-quality\n", "\techo x\n"), False),
    (".EXPORT_ALL_VARIABLES:", insert_before(bench, BUILD, ".EXPORT_ALL_VARIABLES:\n\n"), False),
    (".ONESHELL:", insert_before(bench, BUILD, ".ONESHELL:\n\n"), False),
    (".POSIX:", insert_before(bench, BUILD, ".POSIX:\n\n"), False),
    ("./kill-switch: bench-quality", insert_before(bench, BUILD, "./kill-switch: bench-quality\n\n"), False),
    ("a new non-host rule with a recipe (should pass)", insert_before(bench, BUILD, "bench-x: lint ## x\n\techo x\n\n"), True),
    ("a blank line removed after the unpause rule (should pass)", bench.replace(UNPAUSE_END + "\n", UNPAUSE_END, 1), True),
    ("a comment added above deploy (should pass)", insert_before(bench, DEPLOY, "# a note\n"), True),
    ("a line after a continued .PHONY line", dev.replace("        deploy deploy-pointer status logs kill-switch resume unpause\n",
        "        deploy deploy-pointer status logs kill-switch resume unpause\n# trailing\n", 1), True),
]
bad = 0
for name, text, want in cases:
    count, problems = fc.makefile_problems(dev, text)
    got = not problems
    mark = "ok " if got == want else "BAD"
    bad += got != want
    print(f"{mark} {name}: {'passes' if got else 'refused'} ({count} changed lines)")
    for p in problems[:3]:
        print(f"      {p[:150]}")
sys.exit(1 if bad else 0)
