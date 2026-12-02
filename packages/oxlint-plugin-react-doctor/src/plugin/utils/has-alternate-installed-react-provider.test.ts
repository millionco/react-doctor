import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { expect, it } from "vite-plus/test";
import { hasAlternateInstalledReactProvider } from "./has-alternate-installed-react-provider.js";

it("checks the physical React provider within a linked configuration root", () => {
  const directory = fs.mkdtempSync(path.join(fs.realpathSync(os.tmpdir()), "react-provider-root-"));
  try {
    const projectDirectory = path.join(directory, "project");
    const linkedProject = path.join(directory, "linked");
    const outsideDirectory = path.join(directory, "outside");
    fs.mkdirSync(projectDirectory);
    fs.mkdirSync(outsideDirectory);
    fs.writeFileSync(path.join(projectDirectory, "entry.ts"), "import 'react';");
    fs.writeFileSync(path.join(outsideDirectory, "entry.ts"), "import 'react';");
    fs.symlinkSync(projectDirectory, linkedProject, "junction");
    fs.symlinkSync(outsideDirectory, path.join(projectDirectory, "outside"), "junction");

    expect(
      hasAlternateInstalledReactProvider(
        path.join(linkedProject, "entry.ts"),
        "react",
        linkedProject,
      ),
    ).toBe(false);
    expect(
      hasAlternateInstalledReactProvider(
        path.join(linkedProject, "outside", "entry.ts"),
        "react",
        linkedProject,
      ),
    ).toBe(true);
  } finally {
    fs.rmSync(directory, { recursive: true, force: true });
  }
});
