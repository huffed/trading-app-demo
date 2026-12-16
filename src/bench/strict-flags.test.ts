/**
 * VERDICT P17: the new engine and the bench compile with
 * `noUncheckedIndexedAccess` and `exactOptionalPropertyTypes` from their first
 * commit. Two planted files, each legal only without one of the flags, must
 * fail under the engine's and the bench's own tsconfig files, and pass under
 * the root's, so this test fails if either flag is dropped.
 */
import { join, resolve } from "node:path";
import ts from "typescript";
import { describe, expect, it } from "vitest";

const REPO = resolve(__dirname, "../..");

const PLANTED = {
  // Unchecked index: legal only without noUncheckedIndexedAccess.
  "planted-index.ts": "const xs: number[] = [1];\nexport const first: number = xs[0];\n",
  // An optional property set to undefined: legal only without exactOptionalPropertyTypes.
  "planted-optional.ts":
    "interface Opt {\n  b?: number;\n}\nexport const o: Opt = { b: undefined };\n",
} as const;

function diagnosticsUnder(configPath: string): Map<string, number[]> {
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
