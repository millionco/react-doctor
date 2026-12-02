import * as fs from "node:fs";
import { tmpdir } from "node:os";
import * as path from "node:path";
import { fileURLToPath } from "node:url";
import { resetManifestCaches } from "../../utils/read-nearest-package-manifest.js";
import { afterEach, beforeEach, describe, expect, it } from "vite-plus/test";
import { runRule } from "../../../test-utils/run-rule.js";
import { asyncAwaitInLoop } from "./async-await-in-loop.js";

const NODE_PACKAGE = {
  type: "module",
  engines: { node: ">=20" },
  scripts: { build: "tsc" },
  devDependencies: { typescript: "5.9.3" },
};
const compilerMembers = ["package.json", "bin/tsc", "lib/tsc.js", "lib/_tsc.js"];
const compilerRoot = fileURLToPath(
  new URL("../../../../../react-doctor/node_modules/typescript", import.meta.url),
);
const copyStockCompiler = (directory: string): void => {
  const modules = path.join(directory, "node_modules");
  for (const member of compilerMembers) {
    const target = path.join(modules, "typescript", member);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.copyFileSync(path.join(compilerRoot, member), target);
  }
  fs.chmodSync(path.join(modules, "typescript", "bin", "tsc"), 0o755);
  fs.mkdirSync(path.join(modules, ".bin"));
  fs.symlinkSync("../typescript/bin/tsc", path.join(modules, ".bin", "tsc"));
};
const NODE_TYPESCRIPT = {
  compilerOptions: { module: "NodeNext", moduleResolution: "NodeNext", outDir: "dist" },
};
const IMMEDIATE = `export const relinquish = () => new Promise((resolve) => { setImmediate(resolve); });`;

describe.skipIf(process.platform === "win32")("async-await-in-loop imported Node immediate", () => {
  let workspace: string;
  let directory: string;
  beforeEach(() => {
    workspace = fs.mkdtempSync(
      path.join(fs.realpathSync.native(tmpdir()), "react-doctor-immediate-"),
    );
    directory = path.join(workspace, "package");
    fs.mkdirSync(directory);
    fs.writeFileSync(path.join(directory, "package.json"), JSON.stringify(NODE_PACKAGE));
    fs.writeFileSync(path.join(directory, "tsconfig.json"), JSON.stringify(NODE_TYPESCRIPT));
    fs.writeFileSync(path.join(directory, "yield.ts"), IMMEDIATE);
    copyStockCompiler(directory);
  });
  afterEach(() => fs.rmSync(workspace, { recursive: true, force: true }));

  const run = (modulePrelude = "", effect = "", consumerPrelude = "") => {
    resetManifestCaches();
    const filename = path.join(directory, "consumer.ts");
    const source = [
      'import "node:fs";',
      'import { relinquish } from "./yield.js";',
      modulePrelude,
      "export async function read(rows: readonly string[]) {",
      consumerPrelude,
      "  for (const row of rows) {",
      "    row.toString();",
      "    await relinquish();",
      effect,
      "  }",
      "}",
    ].join("\n");
    fs.writeFileSync(filename, source);
    const result = runRule(asyncAwaitInLoop, source, { filename, includeLocations: true });
    expect(result.parseErrors).toEqual([]);
    return result.diagnostics;
  };

  it("recognizes an owned immediate and preserves the subsequent genuine await", () => {
    expect(run()).toEqual([]);
    const reported = run(
      "",
      "    await request(row);",
      "  await Promise.all([]);\n  await Promise.resolve(1);",
    );
    expect(reported).toHaveLength(1);
    expect(reported[0]?.line).toBe(10);
  });

  it.each([
    "globalThis.setImmediate = replacement;",
    "const observe = setImmediate;",
    "Promise.resolve = replacement;",
    "const snapshot = Promise.all;",
    "Array.prototype[Symbol.iterator] = replacement;",
    'import "./alternate-provider.js";',
    'import "node:module";',
  ])("keeps a warning under an open runtime operation: %s", (prelude) => {
    expect(run(prelude)).toHaveLength(1);
  });

  it("keeps a warning for unknown Promise inputs", () => {
    expect(run("", "", "await Promise.all(unknownItems);")).toHaveLength(1);
    expect(run("", "", "await Promise.resolve({then: replacement});")).toHaveLength(1);
  });

  it("rejects a local shadow and a provider that calls its resolver early", () => {
    fs.writeFileSync(
      path.join(directory, "yield.ts"),
      "const setImmediate = (callback) => callback(); " + IMMEDIATE,
    );
    expect(run()).toHaveLength(1);
    fs.writeFileSync(
      path.join(directory, "yield.ts"),
      IMMEDIATE.replace("setImmediate(resolve);", "setImmediate(resolve); resolve();"),
    );
    expect(run()).toHaveLength(1);
  });

  it("requires independent declared ownership of the build and resolver", () => {
    fs.writeFileSync(
      path.join(directory, "package.json"),
      JSON.stringify({ ...NODE_PACKAGE, engines: {} }),
    );
    expect(run()).toHaveLength(1);
    fs.writeFileSync(path.join(directory, "package.json"), JSON.stringify(NODE_PACKAGE));
    fs.writeFileSync(
      path.join(directory, "tsconfig.json"),
      JSON.stringify({
        compilerOptions: {
          ...NODE_TYPESCRIPT.compilerOptions,
          paths: { "./yield.js": ["./other.ts"] },
        },
      }),
    );
    expect(run()).toHaveLength(1);
  });

  it("keeps a warning when the declared compiler launcher or its physical bytes differ", () => {
    const binary = path.join(directory, "node_modules", ".bin", "tsc");
    const compiled = path.join(directory, "node_modules", "typescript", "lib", "_tsc.js");
    fs.unlinkSync(binary);
    fs.writeFileSync(binary, "#!/bin/sh");
    expect(run()).toHaveLength(1);

    fs.unlinkSync(binary);
    fs.symlinkSync("../typescript/bin/tsc", binary);
    fs.appendFileSync(compiled, "\n// Other compiler bytes");
    expect(run()).toHaveLength(1);
  });

  it.each([".npmrc", "node_modules/.bin/node"])(
    "rechecks competing npm launch configuration in an ancestor: %s",
    (filename) => {
      expect(run()).toHaveLength(0);
      const alternate = path.join(workspace, filename);
      fs.mkdirSync(path.dirname(alternate), { recursive: true });
      fs.writeFileSync(alternate, "# Alternate workflow");
      expect(run()).toHaveLength(1);
      fs.unlinkSync(alternate);
      expect(run()).toHaveLength(0);
    },
  );

  it("keeps a warning when a competing explicit JS module exists", () => {
    fs.writeFileSync(
      path.join(directory, "yield.js"),
      "export const relinquish = () => Promise.resolve();",
    );
    expect(run()).toHaveLength(1);
  });
});
