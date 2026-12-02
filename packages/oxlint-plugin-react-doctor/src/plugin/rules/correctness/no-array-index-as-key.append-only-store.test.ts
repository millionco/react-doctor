import { describe, expect, it, vi } from "vite-plus/test";
import { runRule } from "../../../test-utils/run-rule.js";
import { APPEND_ONLY_EXTERNAL_STORE_STOCK_FILES_SETTINGS } from "../../utils/react-state-provider-snapshot.js";
import { noArrayIndexAsKey } from "./no-array-index-as-key.js";

vi.mock("./utils/is-supported-external-store-provider.js", async (importOriginal) => ({
  ...(await importOriginal<typeof import("./utils/is-supported-external-store-provider.js")>()),
  isSupportedExternalStoreProvider: (_filename: string | undefined, source: string) =>
    source === "react" || source === "use-sync-external-store/shim",
}));

const moduleSource = ({
  write = "registry = [...registry, executor];",
  snapshot = "() => registry",
  receiver = "executors",
  render = "<Executor key={index} />",
  hook = "react",
  prelude = "",
  component = "",
}: {
  write?: string;
  snapshot?: string;
  receiver?: string;
  render?: string;
  hook?: string;
  prelude?: string;
  component?: string;
} = {}): string => `
import React from "react";
import { useSyncExternalStore } from "${hook}";
let registry = [];
${prelude}
const subscribe = () => () => {};
export const register = (executor) => { ${write} };
export function Root() {
  const executors = useSyncExternalStore(subscribe, ${snapshot});
  ${component}
  return <>{${receiver}.map((Executor, index) => ${render})}</>;
}
`;

describe("index keys for a private append-only registry", () => {
  it.each(["react", "use-sync-external-store/shim"] as const)(
    "uses the pre-lint decision for %s even when the live provider disagrees",
    (source) => {
      const filename = "/project/Registry.tsx";
      const direct = APPEND_ONLY_EXTERNAL_STORE_STOCK_FILES_SETTINGS.react;
      const shim = APPEND_ONLY_EXTERNAL_STORE_STOCK_FILES_SETTINGS["use-sync-external-store/shim"];
      const selected = APPEND_ONLY_EXTERNAL_STORE_STOCK_FILES_SETTINGS[source];
      const denied = runRule(noArrayIndexAsKey, moduleSource({ hook: source }), {
        filename,
        settings: { "react-doctor": { [direct]: [], [shim]: [] } },
      });
      const admitted = runRule(noArrayIndexAsKey, moduleSource({ hook: source }), {
        filename,
        settings: { "react-doctor": { [direct]: [], [shim]: [], [selected]: [filename] } },
      });
      expect(denied.diagnostics).toHaveLength(1);
      expect(admitted.diagnostics).toHaveLength(0);
    },
  );

  it.each(["() => registry", "() => { return registry; }"])(
    "keeps the index for a stable snapshot returned by %s",
    (snapshot) => {
      const result = runRule(noArrayIndexAsKey, moduleSource({ snapshot }));
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics).toHaveLength(0);
    },
  );

  it.each([
    { render: "index === 0 ? null : <Executor key={index} />" },
    { render: "<Row key={index} item={rows.at(index)} />", component: "const rows = getRows();" },
    { render: "{ index += offset; return <Executor key={index} />; }" },
    { render: "<Executor key={index} {...props} />" },
    { prelude: "/** @jsx customFactory */" },
    { component: "const React = { createElement: customFactory };" },
    { prelude: "React.createElement = customFactory;" },
    { prelude: "const mutableReact = React; mutableReact.createElement = customFactory;" },
    { write: "registry = [executor, ...registry];" },
    { write: "registry = [...registry, executor]; registry.reverse();" },
    { write: "registry = [...registry, executor()];" },
    { write: "registry = [...registry, ...executor];" },
    { write: "registry = [];" },
    { prelude: "export const read = () => registry;" },
    { prelude: "export { registry };" },
    { component: "publish(executors);" },
    { receiver: "executors.filter(Boolean)" },
    { hook: "./substitute" },
    { snapshot: "selectRegistry ? () => registry : () => otherRegistry" },
    { prelude: "Array.prototype.map = substitute;" },
    { prelude: "Object.getPrototypeOf([]).map = substitute;" },
    { prelude: "const prototype = [].__proto__; prototype.map = substitute;" },
    { prelude: "const { __proto__: prototype } = []; prototype.map = substitute;" },
    { prelude: 'const { ["__proto__"]: prototype } = []; prototype.map = substitute;' },
    { prelude: 'import "./rewrite-array-builtins";' },
    { prelude: "import.meta.hot.accept();" },
  ])("keeps warning when slot stability is uncertain %j", (options) => {
    const result = runRule(noArrayIndexAsKey, moduleSource(options));
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(1);
  });
});
