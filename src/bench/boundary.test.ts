/**
 * The bench's import boundary (VERDICT §3, "one engine, two adapters").
 *
 * - `src/engine/` imports only Node's built-ins and its own files, so the old
 *   engine can be deleted under it and the live adapter can import it as the
 *   bench does.
 * - `src/bench/` imports only Node's built-ins, its own files and the engine.
 * - Tests may also import their runner and, for the compiler checks, TypeScript.
 * - A dynamic import or require must name a plain string, so the check can read it.
 * - Nothing outside `src/bench/` imports it, so Next never builds it.
 */
import { readdirSync, readFileSync } from "node:fs";
import { dirname, join, relative, resolve, sep } from "node:path";
import { describe, expect, it } from "vitest";

const REPO = resolve(__dirname, "../..");
const ENGINE = join(REPO, "src", "engine");
const BENCH = join(REPO, "src", "bench");
const CODE = /\.(ts|tsx|mts|cts|js|mjs|cjs)$/;
// Skipped only when searching the rest of the repo, never inside the engine or the bench.
const OUTSIDE_SKIP = new Set(["node_modules", ".next", ".git", "archive", "ad-hoc", "coverage"]);
const NO_SKIP = new Set<string>();
const TEST_ONLY_PACKAGES = new Set(["vitest", "typescript"]);

function filesUnder(dir: string, skip: ReadonlySet<string>): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) {
      if (!skip.has(entry.name)) out.push(...filesUnder(path, skip));
    } else if (CODE.test(entry.name)) {
      out.push(path);
    }
  }
  return out;
}

// A static import names its module in quotes only; a call may also use a template without
// substitutions. So "from" before a template string in a message is not read as an import.
const SPECIFIER =
  /(?:\bfrom\s*|\bimport\s*|\breference\s+path\s*=\s*)["']([^"'\n]+)["']|(?:\bimport\s*\(\s*|\brequire\s*\(\s*|\bimport(?:Actual|Mock)\s*\(\s*)["'`]([^"'`\n]+)["'`]/g;
const ANY_CALL = /\b(?:import|require|importActual|importMock)\s*\(/g;
const LITERAL_CALL = /\b(?:import|require|importActual|importMock)\s*\(\s*["'`][^"'`$\n]*["'`]/g;
// Built from pieces so this file does not match its own check.
const CREATE_REQUIRE = new RegExp("\\bcreate" + "Require\\b");

/**
 * The source without its comments, which are prose ("differs from `before`"),
 * not imports. A triple-slash directive is kept, and a `//` after a colon (a URL) is not a comment.
 */
function code(source: string): string {
  return source.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:/\\])\/\/(?!\/).*$/gm, "$1");
}

function importsOf(source: string): string[] {
  return [...code(source).matchAll(SPECIFIER)].map((m) => m[1] ?? m[2] ?? "");
}

/** Dynamic imports and requires whose argument is not a plain string, which nothing can check. */
function unreadableCalls(source: string): number {
  const text = code(source);
  const all = text.match(ANY_CALL)?.length ?? 0;
  const literal = text.match(LITERAL_CALL)?.length ?? 0;
  return all - literal + (CREATE_REQUIRE.test(text) ? 1 : 0);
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
  if (specifier.startsWith(".") && !specifier.includes("${")) {
    const target = resolve(dirname(file), specifier);
    if (allowedDirs.some((dir) => inside(target, dir))) return undefined;
  }
  return `${relative(REPO, file)} imports "${specifier}"`;
}

function refusalsIn(dir: string, allowedDirs: readonly string[]): string[] {
  return filesUnder(dir, NO_SKIP).flatMap((file) => {
    const source = readFileSync(file, "utf8");
    const unreadable = unreadableCalls(source);
    return [
      ...importsOf(source).map((specifier) => refusal(file, specifier, allowedDirs)),
      unreadable > 0
        ? `${relative(REPO, file)} names a module by something other than a plain string, ${String(unreadable)} times`
        : undefined,
    ].filter((r): r is string => r !== undefined);
  });
}

describe("the bench's import boundary", () => {
  it("reads import specifiers in every form the code uses", () => {
    const source = [
      'import a from "./a";',
      'export { b } from "./b";',
      'import "./c";',
      'const d = await import("./d");',
      "const e = await import(`./e`);",
      'export * from "./f";',
      'import type { G } from "./g";',
      'import h = require("./h");',
      'import {\n  i,\n} from "./i";',
      'const j = await vi.importActual("./j");',
      '/// <reference path="./k.d.ts" />',
      "// prose in a comment, as in: the offset differs from `before`",
      '/* or a block comment that names from "./nowhere" */',
      "throw new Error(`read from ${where} at ${when}`);",
    ].join("\n");
    expect(importsOf(source)).toEqual([
      "./a",
      "./b",
      "./c",
      "./d",
      "./e",
      "./f",
      "./g",
      "./h",
      "./i",
      "./j",
      "./k.d.ts",
    ]);
    expect(unreadableCalls(source)).toBe(0);
  });

  it("counts a dynamic import or require it cannot read", () => {
    // Built from pieces so this file itself holds no such call.
    const call = (fn: string, arg: string): string => `${fn}(${arg})`;
    expect(unreadableCalls(call("imp" + "ort", "name"))).toBe(1);
    expect(unreadableCalls(call("req" + "uire", "`./${name}`"))).toBe(1);
    expect(unreadableCalls("const r = create" + "Require(x);")).toBe(1);
  });

  it("keeps the engine to Node and its own files", () => {
    expect(refusalsIn(ENGINE, [ENGINE])).toEqual([]);
  });

  it("keeps the bench to Node, its own files and the engine", () => {
    expect(refusalsIn(BENCH, [BENCH, ENGINE])).toEqual([]);
  });

  // It reads every code file in the repo, so it gets its own time limit: under the full suite's load the
  // default 5 s was exceeded once (16 December). A file that never says "bench" cannot import it.
  it("is imported by nothing outside the bench, the root's files included", () => {
    const rootFiles = readdirSync(REPO, { withFileTypes: true })
      .filter((entry) => entry.isFile() && CODE.test(entry.name))
      .map((entry) => join(REPO, entry.name));
    const outside = [
      ...rootFiles,
      ...["src", "tests", "scripts"].flatMap((top) => filesUnder(join(REPO, top), OUTSIDE_SKIP)),
    ].filter((file) => !inside(file, BENCH));
    const importers = outside.filter((file) => {
      const source = readFileSync(file, "utf8");
      if (!source.includes("bench")) return false;
      return importsOf(source).some(
        (s) =>
          s.startsWith("@/bench") || (s.startsWith(".") && inside(resolve(dirname(file), s), BENCH))
      );
    });
    expect(rootFiles.map((f) => relative(REPO, f))).toContain("next.config.ts");
    expect(importers.map((f) => relative(REPO, f))).toEqual([]);
  }, 60_000);
});

/** The engine's trade fixtures, as an import resolves to them (no extension). */
const TRADE_FIXTURES = join(ENGINE, "trades", "testing");

/** Whether `specifier`, imported by `file`, names the trade fixtures, relatively or through `@/`. */
function namesTradeFixtures(file: string, specifier: string): boolean {
  let target: string | undefined;
  if (specifier.startsWith("@/")) target = join(REPO, "src", specifier.slice(2));
  else if (specifier.startsWith(".")) target = resolve(dirname(file), specifier);
  return target?.replace(/\.(ts|tsx|mts|cts|js|mjs|cjs)$/, "") === TRADE_FIXTURES;
}

describe("the engine's trade fixtures", () => {
  // Like the check above, it reads many files, so it gets the same time limit. It reads the engine
  // and the bench whole; the root's code files; and src/, tests/ and scripts/ less the folders the
  // check above skips (node_modules, .next, .git, archive, ad-hoc, coverage). Outside the engine and
  // the bench, a file that never says "testing" cannot import the fixtures.
  it("are imported by test files only, in the engine, the bench, the root, src, tests and scripts (less archive, ad-hoc and coverage)", () => {
    const rootFiles = readdirSync(REPO, { withFileTypes: true })
      .filter((entry) => entry.isFile() && CODE.test(entry.name))
      .map((entry) => join(REPO, entry.name));
    const files = [
      ...rootFiles,
      ...["src", "tests", "scripts"]
        .flatMap((top) => filesUnder(join(REPO, top), OUTSIDE_SKIP))
        .filter((file) => !inside(file, ENGINE) && !inside(file, BENCH)),
      ...filesUnder(ENGINE, NO_SKIP),
      ...filesUnder(BENCH, NO_SKIP),
    ];
    const importers = files.filter((file) => {
      const source = readFileSync(file, "utf8");
      if (!source.includes("testing")) return false;
      return importsOf(source).some((specifier) => namesTradeFixtures(file, specifier));
    });
    const named = importers.map((f) => relative(REPO, f));
    expect(named).toContain(join("src", "engine", "trades", "record.test.ts"));
    expect(named.filter((f) => !f.endsWith(".test.ts"))).toEqual([]);
  }, 60_000);

  it("are found however an import names them", () => {
    const from = join(ENGINE, "trades", "record.ts");
    expect(namesTradeFixtures(from, "./testing")).toBe(true);
    expect(namesTradeFixtures(from, "./testing.ts")).toBe(true);
    expect(namesTradeFixtures(join(REPO, "src", "lib", "x.ts"), "@/engine/trades/testing")).toBe(
      true
    );
    expect(namesTradeFixtures(from, "./sizing")).toBe(false);
    expect(namesTradeFixtures(from, "vitest")).toBe(false);
  });
});
