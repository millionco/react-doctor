import { beforeEach, describe, expect, it, vi } from "vite-plus/test";

const packageLookupMocks = vi.hoisted(() => ({
  findNearestPackageDirectory: vi.fn(() => null),
}));

vi.mock("./utils/read-nearest-package-manifest.js", async (importOriginal) => ({
  ...(await importOriginal<typeof import("./utils/read-nearest-package-manifest.js")>()),
  ...packageLookupMocks,
}));

import { collectCrossFileDependencyProbes } from "./cross-file-dependencies.js";

beforeEach(() => {
  packageLookupMocks.findNearestPackageDirectory.mockClear();
});

describe("collectCrossFileDependencyProbes collector deduplication", () => {
  it("runs a collector shared by multiple rules once", () => {
    const trace = collectCrossFileDependencyProbes({
      absoluteFilePath: "/project/src/App.tsx",
      sourceText: "export const App = () => null;\n",
      ruleIds: ["no-dynamic-import-path", "no-full-lodash-import", "prefer-dynamic-import"],
    });

    expect(trace).not.toBeNull();
    expect(packageLookupMocks.findNearestPackageDirectory).toHaveBeenCalledTimes(1);
  });
});
