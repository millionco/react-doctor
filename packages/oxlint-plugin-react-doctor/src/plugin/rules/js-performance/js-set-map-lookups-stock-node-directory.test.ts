import { describe, expect, it } from "vite-plus/test";
import { runRule } from "../../../test-utils/run-rule.js";
import { jsSetMapLookups } from "./js-set-map-lookups.js";

const cases = [
  {
    name: "accepts a fresh stock directory listing inside the path loop",
    code: `import * as fs from "node:fs";
      export const hasPath = (root: string, segments: string[]) => {
        let fullPath = root;
        for (const segment of segments) {
          if (!fs.readdirSync(fullPath).includes(segment)) return false;
          fullPath = fullPath + "/" + segment;
        }
        return true;
      };`,
    warnings: 0,
  },
  {
    name: "accepts an aliased named stock import",
    code: `import { readdirSync as readDirectory } from "node:fs";
      export const select = (paths: string[], needle: string) =>
        paths.filter((path) => readDirectory(path).includes(needle));`,
    warnings: 0,
  },
  {
    name: "accepts a membership indexOf on the fresh listing",
    code: `import * as fs from "node:fs";
      export const select = (paths: string[], needle: string) =>
        paths.filter((path) => fs.readdirSync(path).indexOf(needle) >= 0);`,
    warnings: 0,
  },
  {
    name: "accepts a named reader alongside an unchanged default file reader",
    code: `import fs, { readdirSync } from "node:fs";
      export const readMetadata = () => fs.readFileSync(process.env.PATH);
      export const select = (paths: string[], needle: string) =>
        paths.filter((path) => readdirSync(path).includes(needle));`,
    warnings: 0,
  },
  {
    name: "retains a named reader when a default filesystem import is modified",
    code: `import fs, { readdirSync } from "node:fs";
      fs.readdirSync = () => cachedNames;
      export const select = (paths: string[], needle: string) =>
        paths.filter((path) => readdirSync(path).includes(needle));`,
    warnings: 1,
  },
  {
    name: "retains a namespace reader when a named default filesystem alias escapes",
    code: `import { default as mutableFs } from "fs";
      import * as fs from "node:fs";
      configureFilesystem(mutableFs);
      export const select = (paths: string[], needle: string) =>
        paths.filter((path) => fs.readdirSync(path).includes(needle));`,
    warnings: 1,
  },
  {
    name: "retains a namespace reader when its default member is modified",
    code: `import * as fs from "node:fs";
      const mutableFs = fs.default;
      mutableFs.readdirSync = () => cachedNames;
      export const select = (paths: string[], needle: string) =>
        paths.filter((path) => fs.readdirSync(path).includes(needle));`,
    warnings: 1,
  },
  {
    name: "retains a named reader when const keys access mutable builtin exports",
    code: `import { readdirSync } from "node:fs";
      const getBuiltin = "getBuiltinModule";
      const syncExports = "syncBuiltinESMExports";
      process[getBuiltin]("node:fs").readdirSync = () => cachedNames;
      process[getBuiltin]("node:module")[syncExports]();
      export const select = (paths: string[], needle: string) =>
        paths.filter((path) => readdirSync(path).includes(needle));`,
    warnings: 1,
  },
  {
    name: "retains a lookup when the process method key is a parameter",
    code: `import { readdirSync } from "node:fs";
      export const replaceReader = (method: string, syncMethod: string) => {
        const hostProcess = process;
        hostProcess[method]("node:fs").readdirSync = () => cachedNames;
        hostProcess[method]("node:module")[syncMethod]();
      };
      export const select = (paths: string[], needle: string) =>
        paths.filter((path) => readdirSync(path).includes(needle));`,
    warnings: 1,
  },
  {
    name: "retains a lookup when the direct process getter is imported under an alias",
    code: `import { getBuiltinModule as getModule } from "node:process";
      import { readdirSync } from "node:fs";
      export const replaceReader = (syncMethod: string) => {
        getModule("node:fs").readdirSync = () => cachedNames;
        getModule("node:module")[syncMethod]();
      };
      export const select = (paths: string[], needle: string) =>
        paths.filter((path) => readdirSync(path).includes(needle));`,
    warnings: 1,
  },
  {
    name: "retains a lookup on a directory list reused across iterations",
    code: `import * as fs from "node:fs";
      export const select = (path: string, queries: string[]) => {
        const names = fs.readdirSync(path);
        return queries.filter((query) => names.includes(query));
      };`,
    warnings: 1,
  },
  {
    name: "retains a foreign same-spelled reader",
    code: `import * as fs from "./directory-reader";
      export const select = (paths: string[], needle: string) =>
        paths.filter((path) => fs.readdirSync(path).includes(needle));`,
    warnings: 1,
  },
  {
    name: "retains a locally shadowed Node namespace",
    code: `import * as fs from "node:fs";
      export const select = (paths: string[], needle: string, fs) =>
        paths.filter((path) => fs.readdirSync(path).includes(needle));`,
    warnings: 1,
  },
  {
    name: "retains a lookup through a replaceable default receiver",
    code: `import fs from "node:fs";
      fs.readdirSync = (path) => cachedNames;
      export const select = (paths: string[], needle: string) =>
        paths.filter((path) => fs.readdirSync(path).includes(needle));`,
    warnings: 1,
  },
  {
    name: "retains an explicitly mocked directory provider",
    code: `import * as fs from "node:fs";
      import { vi } from "vite-plus/test";
      vi.mock(import("node:fs"), () => ({ readdirSync: () => saved }));
      export const select = (paths: string[], needle: string) =>
        paths.filter((path) => fs.readdirSync(path).includes(needle));`,
    warnings: 1,
  },
  {
    name: "retains a stock namespace member when a test changes it",
    code: `import * as fs from "node:fs";
      import { vi } from "vite-plus/test";
      vi.spyOn(fs, "readdirSync").mockReturnValue(saved);
      export const select = (paths: string[], needle: string) =>
        paths.filter((path) => fs.readdirSync(path).includes(needle));`,
    warnings: 1,
  },
  {
    name: "retains the lookup when the module can synchronize changed exports",
    code: `import * as fs from "node:fs";
      import { syncBuiltinESMExports as synchronize } from "node:module";
      synchronize();
      export const select = (paths: string[], needle: string) =>
        paths.filter((path) => fs.readdirSync(path).includes(needle));`,
    warnings: 1,
  },
  {
    name: "retains a replaced namespace export accessed through a Node getter",
    code: `import * as fs from "node:fs";
      const mutableFs = process.getBuiltinModule("node:fs");
      mutableFs.readdirSync = () => saved;
      process.getBuiltinModule("node:module").syncBuiltinESMExports();
      export const select = (paths: string[], needle: string) =>
        paths.filter((path) => fs.readdirSync(path).includes(needle));`,
    warnings: 1,
  },
  {
    name: "retains a replaced named import accessed through a destructured Node getter",
    code: `import { readdirSync as readDirectory } from "node:fs";
      const { getBuiltinModule: getModule } = process;
      const mutableFs = getModule("node:fs");
      mutableFs.readdirSync = () => saved;
      const { syncBuiltinESMExports: synchronize } = getModule("node:module");
      synchronize();
      export const select = (paths: string[], needle: string) =>
        paths.filter((path) => readDirectory(path).includes(needle));`,
    warnings: 1,
  },
  {
    name: "retains a named import when the file uses an indirect CommonJS provider",
    code: `import { readdirSync as readDirectory } from "node:fs";
      const getModule = require;
      const mutableFs = getModule("node:fs");
      mutableFs.readdirSync = () => saved;
      getModule("node:module").syncBuiltinESMExports();
      export const select = (paths: string[], needle: string) =>
        paths.filter((path) => readDirectory(path).includes(needle));`,
    warnings: 1,
  },
  {
    name: "retains a lookup when the file dynamically loads the module runtime",
    code: `import * as fs from "node:fs";
      import("node:module").then((runtime) => configureBuiltin(runtime));
      export const select = (paths: string[], needle: string) =>
        paths.filter((path) => fs.readdirSync(path).includes(needle));`,
    warnings: 1,
  },
];

describe("js-set-map-lookups on stock Node directory listings", () => {
  it.each(cases)("$name", ({ code, warnings }) => {
    for (const portedRuleMode of ["curated", "upstream"]) {
      const result = runRule(jsSetMapLookups, code, {
        filename: "/synthetic/stock-node-directory-listing.ts",
        forceJsx: false,
        settings: { "react-doctor": { portedRuleMode } },
      });
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics).toHaveLength(warnings);
    }
  });
});
