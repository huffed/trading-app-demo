/**
 * The bench's import boundary (VERDICT §3, "one engine, two adapters").
 *
 * - `src/engine/` imports only Node's built-ins and its own files, so the old
 *   engine can be deleted under it and the live adapter can import it as the
 *   bench does.
 * - `src/bench/` imports only Node's built-ins, its own files and the engine.
 * - Tests may also import their runner and, for the compiler checks, TypeScript.
 * - Nothing outside `src/bench/` imports it, so Next never builds it.
 */
import { readdirSync, readFileSync } from "node:fs";
import { dirname, join, relative, resolve, sep } from "node:path";
import { describe, expect, it } from "vitest";

const REPO = resolve(__dirname, "../..");
const ENGINE = join(REPO, "src", "engine");
const BENCH = join(REPO, "src", "bench");
const CODE = /\.(ts|tsx|mts|js|mjs|cjs)$/;
const SKIP_DIRS = new Set(["node_modules", ".next", ".git", "archive", "ad-hoc", "coverage"]);
const TEST_ONLY_PACKAGES = new Set(["vitest", "typescript"]);

function filesUnder(dir: string): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) {
      if (!SKIP_DIRS.has(entry.name)) out.push(...filesUnder(path));
    } else if (CODE.test(entry.name)) {
      out.push(path);
    }
  }
  return out;
}

const SPECIFIER = /(?:\bfrom\s*|\bimport\s*\(?\s*|\brequire\s*\(\s*)["']([^"'\n]+)["']/g;

function importsOf(source: string): string[] {
  return [...source.matchAll(SPECIFIER)].map((m) => m[1] ?? "");
}

function inside(path: string, dir: string): boolean {
  return path === dir || path.startsWith(dir + sep);
}

function refusal(
  file: string,
  specifier: string,
  allowedDirs: readonly string[]
): string | undefined {
  if (specifier.startsWith("node:")) return undefined;
  if (file.endsWith(".test.ts") && TEST_ONLY_PACKAGES.has(specifier)) return undefined;
  if (specifier.startsWith(".")) {
    const target = resolve(dirname(file), specifier);
    if (allowedDirs.some((dir) => inside(target, dir))) return undefined;
  }
  return `${relative(REPO, file)} imports "${specifier}"`;
}

function refusalsIn(dir: string, allowedDirs: readonly string[]): string[] {
  return filesUnder(dir).flatMap((file) =>
    importsOf(readFileSync(file, "utf8"))
      .map((specifier) => refusal(file, specifier, allowedDirs))
      .filter((r): r is string => r !== undefined)
  );
}

describe("the bench's import boundary", () => {
  it("reads import specifiers in every form the code uses", () => {
    const source =
      'import a from "./a";\nexport { b } from "./b";\nimport "./c";\nconst d = await import("./d");';
    expect(importsOf(source)).toEqual(["./a", "./b", "./c", "./d"]);
  });

  it("keeps the engine to Node and its own files", () => {
    expect(refusalsIn(ENGINE, [ENGINE])).toEqual([]);
  });

  it("keeps the bench to Node, its own files and the engine", () => {
    expect(refusalsIn(BENCH, [BENCH, ENGINE])).toEqual([]);
  });

  it("is imported by nothing outside the bench", () => {
    const outside = ["src", "tests", "scripts"]
      .flatMap((top) => filesUnder(join(REPO, top)))
      .filter((file) => !inside(file, BENCH));
    const importers = outside.filter((file) =>
      importsOf(readFileSync(file, "utf8")).some(
        (s) =>
          s.startsWith("@/bench") || (s.startsWith(".") && inside(resolve(dirname(file), s), BENCH))
      )
    );
    expect(importers.map((f) => relative(REPO, f))).toEqual([]);
  });
});
