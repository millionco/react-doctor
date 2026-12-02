import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { afterEach, describe, expect, it } from "vite-plus/test";
import {
  EXTERNAL_STORE_RUNTIME_CONFIG_FILENAMES,
  hasOnlyStaticNextCompilerConfig,
} from "./has-only-static-next-compiler-config.js";

let rootDirectory: string;

const prepareImporter = () => {
  rootDirectory = fs.mkdtempSync(path.join(os.tmpdir(), "react-doctor-external-store-config-"));
  const importer = path.join(rootDirectory, "Registry.tsx");
  fs.writeFileSync(importer, "export {}");
  fs.writeFileSync(path.join(rootDirectory, "package.json"), '{"name":"external-store-fixture"}');
  const selected = new Map<string, string | undefined>(
    EXTERNAL_STORE_RUNTIME_CONFIG_FILENAMES.map((name) => [
      path.join(rootDirectory, name),
      name === "package.json" ? '{"name":"external-store-fixture"}' : undefined,
    ]),
  );
  return { importer, selected };
};

afterEach(() => {
  fs.rmSync(rootDirectory, { recursive: true, force: true });
});

describe("append-only store compiler selection", () => {
  it("uses the selected Git config when a live config would veto the provider", () => {
    const { importer, selected } = prepareImporter();
    const nextConfig = path.join(rootDirectory, "next.config.mjs");
    fs.writeFileSync(nextConfig, "export default { webpack() {} };");
    expect(hasOnlyStaticNextCompilerConfig(importer)).toBe(false);
    expect(
      hasOnlyStaticNextCompilerConfig(importer, { originalRoot: rootDirectory, configs: selected }),
    ).toBe(true);
    selected.set(nextConfig, "export default { reactStrictMode: true };");
    expect(
      hasOnlyStaticNextCompilerConfig(importer, { originalRoot: rootDirectory, configs: selected }),
    ).toBe(true);
    selected.set(nextConfig, "export default { webpack() {} };");
    expect(
      hasOnlyStaticNextCompilerConfig(importer, { originalRoot: rootDirectory, configs: selected }),
    ).toBe(false);
  });

  it("checks the selected renderer client alias and refuses an unobserved config", () => {
    const { importer, selected } = prepareImporter();
    const tsconfig = path.join(rootDirectory, "tsconfig.json");
    selected.set(tsconfig, '{"compilerOptions":{"paths":{"react-dom/client":["./Local.ts"]}}}');
    expect(
      hasOnlyStaticNextCompilerConfig(importer, { originalRoot: rootDirectory, configs: selected }),
    ).toBe(false);
    selected.set(tsconfig, '{"compilerOptions":{"paths":{"@/*":["./src/*"]}}}');
    expect(
      hasOnlyStaticNextCompilerConfig(importer, { originalRoot: rootDirectory, configs: selected }),
    ).toBe(true);
    selected.delete(tsconfig);
    expect(
      hasOnlyStaticNextCompilerConfig(importer, { originalRoot: rootDirectory, configs: selected }),
    ).toBe(false);
  });
});
