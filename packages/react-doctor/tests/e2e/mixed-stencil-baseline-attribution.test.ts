import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterAll, describe, expect, it } from "vite-plus/test";
import { commitAll, initGitRepo, setupReactProject, writeFile } from "../regressions/_helpers.js";

const builtCliPath = path.resolve(import.meta.dirname, "../../dist/cli.js");
const hasBuiltCli = fs.existsSync(builtCliPath);
const temporaryRoot = fs.mkdtempSync(path.join(os.tmpdir(), "rd-mixed-stencil-base-"));

afterAll(() => {
  fs.rmSync(temporaryRoot, { recursive: true, force: true });
});

const STENCIL_SOURCE = `// 😀 establishes UTF-8 offsets
import { Component, h } from "@stencil/core";
@Component({ tag: "demo-panel" })
export class DemoPanel {
  render() {
    return <div class="panel" htmlfor="panel" />;
  }
}
`;

const REACT_SOURCE = `import React from "react";
export const View = () => <label htmlfor="status">Status</label>;
`;

const COMPILER_OPTIONS = '"compilerOptions": {"jsx":"react","jsxFactory":"h"}';

const CASES = [
  { name: "ordinary React peer with ignored override", compiler: "ignored", output: "peer" },
  { name: "ordinary React peer with JSONC", compiler: "jsonc", output: "peer" },
  { name: "same path converted to React", compiler: "ignored", output: "react-conversion" },
  { name: "new htmlfor in the Stencil file", compiler: "ignored", output: "new-htmlfor" },
] as const;

const scanChanged = (project: string, baseRef?: string) =>
  spawnSync(
    process.execPath,
    [
      builtCliPath,
      ".",
      "--scope",
      "changed",
      ...(baseRef ? ["--base", baseRef] : []),
      "--offline",
      "--json",
      "--no-score",
      "--no-dead-code",
      "--no-supply-chain",
      "--no-telemetry",
      "--no-cache",
      "--blocking",
      "warning",
      "--yes",
    ],
    {
      cwd: project,
      encoding: "utf8",
      env: { ...process.env, CI: "1", FORCE_COLOR: "0" },
      timeout: 60_000,
    },
  );

describe.skipIf(!hasBuiltCli)("mixed Stencil baseline attribution", () => {
  it.each(CASES)(
    "still gates a new unknown DOM property in $name",
    ({ compiler, output }) => {
      const project = setupReactProject(temporaryRoot, `${compiler}-${output}`, {
        files: {
          "package.json": JSON.stringify({
            name: "mixed-stencil",
            private: true,
            dependencies: { react: "19.2.5", "@stencil/core": "4.41.4" },
          }),
          "doctor.config.json": '{"rules":{"react-doctor/no-unknown-property":"error"}}',
          "tsconfig.json":
            compiler === "jsonc"
              ? `{\n  // compiler options\n  ${COMPILER_OPTIONS},\n}\n`
              : `{${COMPILER_OPTIONS}}\n`,
          ...(compiler === "ignored"
            ? {
                ".gitignore": "/tsconfig.build.json\n",
                "tsconfig.build.json": '{"compilerOptions":{"jsx":"react-jsx"}}\n',
              }
            : {}),
          "src/Panel.tsx": STENCIL_SOURCE,
          "src/ReactView.tsx": REACT_SOURCE,
        },
      });
      initGitRepo(project);
      const baseRef = commitAll(project, "base");
      const isPeer = output === "peer";
      const convertsToReact = output === "react-conversion";
      const panel = convertsToReact
        ? 'import React from "react";\nexport const Panel = () => <div class="panel" />;\n'
        : output === "new-htmlfor"
          ? STENCIL_SOURCE.replace("return <div", 'return <section htmlfor="new"><div').replace(
              'htmlfor="panel" />;',
              'htmlfor="panel" /></section>;',
            )
          : `${STENCIL_SOURCE}\n// Select the file.\n`;
      writeFile(path.join(project, "src/Panel.tsx"), panel);
      const peer = isPeer
        ? REACT_SOURCE.replace('htmlfor="status"', 'htmlfor="status" class="current"')
        : `${REACT_SOURCE}\n// Keep the existing peer occurrence.\n`;
      writeFile(path.join(project, "src/ReactView.tsx"), peer);
      commitAll(project, "change both files");

      const result = scanChanged(project, baseRef);
      expect(result.error).toBeUndefined();
      expect(result.status, result.stderr).toBe(1);
      expect(result.stderr).toContain(
        'Baseline skipped react-doctor/no-unknown-property in "src/Panel.tsx"',
      );
      const report = JSON.parse(result.stdout);
      expect(report.mode).toBe("baseline");
      expect(report.baselineDegraded).toBeUndefined();
      expect(report.baseline).toMatchObject({
        matchedCount: convertsToReact ? 1 : 2,
        newCount: 1,
        fixedCount: convertsToReact ? 1 : 0,
      });
      expect(report.diagnostics).toMatchObject([
        {
          filePath: isPeer ? "src/ReactView.tsx" : "src/Panel.tsx",
          plugin: "react-doctor",
          rule: "no-unknown-property",
        },
      ]);
      const [diagnostic] = report.diagnostics;
      const source = Buffer.from(isPeer ? peer : panel);
      expect(
        source.subarray(diagnostic.offset, diagnostic.offset + diagnostic.length).toString(),
      ).toBe(output === "new-htmlfor" ? "htmlfor" : "class");
    },
    90_000,
  );

  it("uses the selected HEAD compiler configuration for an unstaged Stencil edit", () => {
    const project = setupReactProject(temporaryRoot, "dirty-stencil-head", {
      files: {
        "package.json": JSON.stringify({
          name: "dirty-stencil-head",
          private: true,
          dependencies: { react: "19.2.5", "@stencil/core": "4.41.4" },
        }),
        "doctor.config.json": '{"rules":{"react-doctor/no-unknown-property":"error"}}',
        "tsconfig.json": `{${COMPILER_OPTIONS}}\n`,
        "src/Panel.tsx": STENCIL_SOURCE,
      },
    });
    initGitRepo(project);
    commitAll(project, "base");
    writeFile(path.join(project, "src/Panel.tsx"), `${STENCIL_SOURCE}\n// Unstaged edit.\n`);

    const result = scanChanged(project);
    expect(result.error).toBeUndefined();
    expect(result.status, result.stderr).toBe(0);
    expect(result.stderr).not.toContain("Baseline skipped");
    const report = JSON.parse(result.stdout);
    expect(report.mode).toBe("baseline");
    expect(report.baseline).toMatchObject({ baseRef: "HEAD", newCount: 0, fixedCount: 0 });
    expect(report.diagnostics).toEqual([]);
  }, 90_000);
});
