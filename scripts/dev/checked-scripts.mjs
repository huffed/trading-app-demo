/**
 * Single source of truth for which files under scripts/ are checked.
 *
 * Live-path scripts (cron wrappers, deploy, VPS-run tooling, the verdict and
 * baseline scripts, data-pin tooling, operator diagnostics) are everything
 * under scripts/ that is not listed below. They are linted, type-checked and
 * formatted like src/.
 *
 * RESEARCH_SCRIPTS, the research one-offs excluded by name, has been empty since
 * Phase E step D2 deleted its 33 scripts (VERDICT P7; docs/DEBT.md D-20). An
 * entry would be skipped by ESLint (eslint.config.mjs spreads the list into its
 * ignores) and by `make env-check` (env-names-check.mjs, via livePathScriptFiles);
 * tsc and Prettier never read it. Adding a script here needs a DEBT.md line.
 *
 * Rule (operator, 2026-10-29): a script whose output feeds a decision — a
 * baseline, a verdict, a roadmap gate — is live-path by definition and must not
 * be on this list. Nine such scripts were removed from it on 2026-10-30.
 *
 * `node scripts/dev/checked-scripts.mjs` prints the live-path TypeScript files
 * (one per line) for tools that cannot import this module (prettier, xargs).
 */
import { readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";

export const SCRIPT_IGNORE_GLOBS = [
  "scripts/archive/**",
  "scripts/ad-hoc/**",
  "scripts/.llm-replay-cache/**",
  "scripts/python/**",
];

export const RESEARCH_SCRIPTS = [
  // Empty since Phase E step D2 deleted the 33 scripts listed here (VERDICT P7; docs/DEBT.md D-20).
];

const IGNORED_DIRS = new Set(["archive", "ad-hoc", ".llm-replay-cache", "python", "node_modules"]);

/** All live-path TypeScript files under scripts/, repo-relative, sorted. */
export function livePathScriptFiles(repoRoot) {
  const research = new Set(RESEARCH_SCRIPTS);
  const out = [];
  const walk = (dir) => {
    for (const entry of readdirSync(dir)) {
      const full = join(dir, entry);
      if (statSync(full).isDirectory()) {
        if (!IGNORED_DIRS.has(entry)) walk(full);
      } else if (entry.endsWith(".ts") || entry.endsWith(".mjs")) {
        const rel = relative(repoRoot, full);
        if (!research.has(rel)) out.push(rel);
      }
    }
  };
  walk(join(repoRoot, "scripts"));
  return out.sort();
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const repoRoot = fileURLToPath(new URL("../..", import.meta.url));
  for (const f of livePathScriptFiles(repoRoot)) process.stdout.write(`${f}\n`);
}
