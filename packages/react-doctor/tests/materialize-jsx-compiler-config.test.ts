import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, expect, it } from "vite-plus/test";
import { materializeStagedFiles } from "../src/cli/utils/get-staged-files.js";
import { materializeBaselineFiles } from "../src/cli/utils/materialize-baseline-files.js";
import { commitAll, initGitRepo, setupReactProject, writeFile } from "./regressions/_helpers.js";

const sourcePath = "src/Surface.tsx";
const source = `import { useCallback, useRef } from "react";
export const Surface = () => {
  const stored = useRef(null);
  const ref = useCallback((node) => node?.addEventListener("scroll", () => stored), []);
  return <div ref={ref} />;
};
`;
const stock = '{"compilerOptions":{"jsx":"react-jsx"}}\n';
const alternate = '{"compilerOptions":{"jsx":"react","jsxFactory":"makeHost"}}\n';
let fixtureRoot: string;
let snapshotRoot: string;

beforeEach(() => {
  fixtureRoot = fs.mkdtempSync(path.join(os.tmpdir(), "rd-jsx-compiler-config-"));
  snapshotRoot = path.join(fixtureRoot, "snapshot");
  fs.mkdirSync(snapshotRoot);
});

afterEach(() => {
  fs.rmSync(fixtureRoot, { recursive: true, force: true });
});

it("keeps the staging index's inherited JSX compiler when the live dependency differs", async () => {
  const inheritedPath = "config/browser.json";
  const directory = setupReactProject(fixtureRoot, "staged", {
    files: {
      "tsconfig.json": '{"extends":"./config/browser"}\n',
      [inheritedPath]: stock,
      [sourcePath]: source,
    },
  });
  initGitRepo(directory);
  execFileSync("git", ["add", "-A"], { cwd: directory });
  writeFile(path.join(directory, inheritedPath), alternate);

  const snapshot = await materializeStagedFiles({
    directory,
    stagedFiles: [sourcePath],
    tempDirectory: snapshotRoot,
  });

  expect(
    snapshot.reactStateProviderScope?.selectedJsxCompilerConfigs?.get(
      path.join(snapshotRoot, inheritedPath),
    ),
  ).toBe(stock);
  expect(fs.existsSync(path.join(snapshotRoot, inheritedPath))).toBe(false);
  expect(fs.readFileSync(path.join(directory, inheritedPath), "utf8")).toBe(alternate);
});

it("keeps the selected baseline JSX compiler when HEAD changes the primary config", async () => {
  const directory = setupReactProject(fixtureRoot, "baseline", {
    files: { "tsconfig.json": stock, [sourcePath]: source },
  });
  initGitRepo(directory);
  const ref = commitAll(directory, "stock JSX compiler");
  writeFile(path.join(directory, "tsconfig.json"), alternate);
  writeFile(path.join(directory, sourcePath), `${source}\n`);
  commitAll(directory, "custom JSX compiler");

  const snapshot = await materializeBaselineFiles({
    directory,
    ref,
    files: [sourcePath],
    baseFiles: [sourcePath],
    headFiles: [sourcePath],
    tempDirectory: snapshotRoot,
  });

  const projectedPrimary = path.join(snapshotRoot, "tsconfig.json");
  expect(snapshot?.isComplete).toBe(true);
  expect(snapshot?.reactStateProviderScope?.selectedJsxCompilerConfigs?.get(projectedPrimary)).toBe(
    stock,
  );
  expect(fs.readFileSync(projectedPrimary, "utf8")).toBe(stock);
  expect(fs.readFileSync(path.join(directory, "tsconfig.json"), "utf8")).toBe(alternate);
});
