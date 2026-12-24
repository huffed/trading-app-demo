/**
 * VERDICT P17: the new engine and the bench compile with
 * `noUncheckedIndexedAccess` and `exactOptionalPropertyTypes` from their first
 * commit. Two planted files, each legal only without one of the flags, must
 * fail under the engine's and the bench's own tsconfig files, and pass under
 * the root's, so this test fails if either flag is dropped. It also fails if
 * either tsconfig leaves out a code file under its folder, or if `make` or CI
 * stops running the strict steps (D-54).
 */
import { readdirSync, readFileSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import ts from "typescript";
import { describe, expect, it } from "vitest";

const REPO = resolve(__dirname, "../..");

const CODE_FILE = /\.[cm]?[jt]sx?$/;

const PLANTED = {
  // Unchecked index: legal only without noUncheckedIndexedAccess.
  "planted-index.ts": "const xs: number[] = [1];\nexport const first: number = xs[0];\n",
  // An optional property set to undefined: legal only without exactOptionalPropertyTypes.
  "planted-optional.ts":
    "interface Opt {\n  b?: number;\n}\nexport const o: Opt = { b: undefined };\n",
} as const;

function parseConfig(configPath: string): ts.ParsedCommandLine {
  const parsed = ts.getParsedCommandLineOfConfigFile(
    configPath,
    {},
    {
      ...ts.sys,
      onUnRecoverableConfigFileDiagnostic: (d) => {
        throw new Error(ts.flattenDiagnosticMessageText(d.messageText, "\n"));
      },
    }
  );
  if (parsed === undefined) throw new Error(`could not read ${configPath}`);
  if (parsed.errors.length > 0) {
    throw new Error(`${configPath} has errors: ${String(parsed.errors.length)}`);
  }
  return parsed;
}

/** Every code file on disk under `dir` (relative to the repo), sorted. */
function codeFilesUnder(dir: string): string[] {
  return readdirSync(join(REPO, dir), { recursive: true, encoding: "utf8" })
    .filter((name) => CODE_FILE.test(name))
    .map((name) => join(dir, name))
    .sort();
}

/** The index of the one line that defines `target`: make runs the last of several, so several are refused. */
function ruleLine(lines: readonly string[], target: string): number {
  const starts = lines.flatMap((line, index) => (line.startsWith(`${target}:`) ? [index] : []));
  const [only, ...others] = starts;
  if (only === undefined || others.length > 0) {
    throw new Error(`the Makefile defines ${target} ${String(starts.length)} times, not once`);
  }
  return only;
}

/** A Makefile target's prerequisites, the words before any `#` on its rule line. */
function prerequisitesOf(makefile: string, target: string): string[] {
  const lines = makefile.split("\n");
  const [words = ""] = (lines[ruleLine(lines, target)] ?? "").slice(target.length + 1).split("#");
  return words.trim().split(/\s+/);
}

/** A Makefile target's recipe lines, each without its leading tab. */
function recipeOf(makefile: string, target: string): string[] {
  const lines = makefile.split("\n");
  const start = ruleLine(lines, target);
  const recipe: string[] = [];
  for (const line of lines.slice(start + 1)) {
    if (!line.startsWith("\t")) break;
    recipe.push(line.slice(1));
  }
  return recipe;
}

/** One job of a workflow: its `  <job>:` line up to the next key indented two spaces or less (a comment is not one). */
function jobText(workflow: string, job: string): string {
  const lines = workflow.split("\n");
  const start = lines.indexOf(`  ${job}:`);
  if (start === -1) throw new Error(`the workflow has no job ${job}`);
  const end = lines.findIndex((line, index) => index > start && /^ {0,2}[^\s#]/.test(line));
  return lines.slice(start, end === -1 ? undefined : end).join("\n");
}

function diagnosticsUnder(configPath: string): Map<string, number[]> {
  const parsed = parseConfig(configPath);
  const dir = join(REPO, "src", "bench");
  const files = new Map(Object.entries(PLANTED).map(([name, text]) => [join(dir, name), text]));
  const host = ts.createCompilerHost(parsed.options);
  const baseGetSourceFile = host.getSourceFile.bind(host);
  host.getSourceFile = (fileName, languageVersion, onError, shouldCreate) => {
    const planted = files.get(fileName);
    return planted === undefined
      ? baseGetSourceFile(fileName, languageVersion, onError, shouldCreate)
      : ts.createSourceFile(fileName, planted, languageVersion);
  };
  const baseFileExists = host.fileExists.bind(host);
  host.fileExists = (fileName) => files.has(fileName) || baseFileExists(fileName);
  const program = ts.createProgram({
    rootNames: [...files.keys()],
    options: { ...parsed.options, noEmit: true },
    host,
  });
  const byFile = new Map<string, number[]>();
  for (const name of Object.keys(PLANTED)) byFile.set(name, []);
  for (const d of ts.getPreEmitDiagnostics(program)) {
    const name =
      d.file === undefined
        ? undefined
        : Object.keys(PLANTED).find((n) => d.file?.fileName.endsWith(n));
    if (name !== undefined) byFile.get(name)?.push(d.code);
  }
  return byFile;
}

describe("the strict flags of VERDICT P17", () => {
  it.each(["src/engine/tsconfig.json", "src/bench/tsconfig.json"])(
    "%s refuses an unchecked index and an undefined optional",
    (config) => {
      const codes = diagnosticsUnder(join(REPO, config));
      expect(codes.get("planted-index.ts")).toContain(2322);
      expect(codes.get("planted-optional.ts")).toContain(2375);
    },
    60_000
  );

  it("the root tsconfig accepts both, so the refusals above come from the two flags", () => {
    const codes = diagnosticsUnder(join(REPO, "tsconfig.json"));
    expect(codes.get("planted-index.ts")).toEqual([]);
    expect(codes.get("planted-optional.ts")).toEqual([]);
  }, 60_000);
});

describe("the strict steps reach every file and keep running (D-54)", () => {
  it.each([
    ["src/engine/tsconfig.json", "src/engine"],
    ["src/bench/tsconfig.json", "src/bench"],
  ])("%s takes in every code file under %s", (config, dir) => {
    const taken = parseConfig(join(REPO, config)).fileNames.map((file) => relative(REPO, file));
    expect(taken.sort()).toEqual(codeFilesUnder(dir));
    // Taken in is not type-checked for JavaScript (no checkJs) or a .d.ts (skipLibCheck).
    expect(
      taken.filter((file) => !/\.(?:ts|tsx|mts|cts)$/.test(file) || file.endsWith(".d.ts"))
    ).toEqual([]);
  });

  it("make typecheck and make lint run the strict steps, and make check runs both", () => {
    const makefile = readFileSync(join(REPO, "Makefile"), "utf8");
    const typecheck = recipeOf(makefile, "typecheck");
    expect(typecheck).toContain("$(PNPM) exec tsc --noEmit -p src/engine/tsconfig.json");
    expect(typecheck).toContain("$(PNPM) exec tsc --noEmit -p src/bench/tsconfig.json");
    expect(recipeOf(makefile, "lint")).toContain(
      "$(PNPM) exec eslint --config eslint.config.strict.mjs --no-ignore --max-warnings 0 src/engine src/bench"
    );
    expect(prerequisitesOf(makefile, "check")).toEqual(
      expect.arrayContaining(["lint", "typecheck"])
    );
  });

  it("CI's required job runs both, and nothing in the workflow lets them pass without running", () => {
    const ci = readFileSync(join(REPO, ".github/workflows/ci.yml"), "utf8");
    const checks = jobText(ci, "checks");
    // The check protect-dev requires is named after this job (docs/DEV_SETUP.md §12).
    expect(checks).toMatch(/^ {4}name: lint · typecheck · test · build$/m);
    // Each step is the one key, with no continuation line (`|| true`), env, shell or if under it.
    expect(checks).toMatch(/^ {6}- run: make lint\n(?! {7})/m);
    expect(checks).toMatch(/^ {6}- run: make typecheck\n(?! {7})/m);
    // A skipped or tolerated step, make told to ignore errors, or $(PNPM) replaced. In CI this
    // test runs inside the job it checks, so an edit that silences the whole job silences it
    // too; a local make check and review catch those (D-54).
    expect(checks).not.toMatch(/continue-on-error|^ +(?:- )?if:/m);
    expect(ci).not.toMatch(/MAKEFLAGS|^ +PNPM:/m);
  });
});
