import { describe, expect, it } from "vite-plus/test";
import { runRule } from "../../../test-utils/run-rule.js";
import { exhaustiveDeps } from "./exhaustive-deps.js";

const filename = "/synthetic/private-native-search-params/fixture.tsx";
const sourcePrefix = `import { useMemo } from "react";
  export function useQuery(search: unknown) {
    const params = new URLSearchParams(typeof search === "string" ? search : "");
`;
const direct = `${sourcePrefix}
    return useMemo(() => params.get("kind"), [params.toString()]);
  }
`;
const alias = `${sourcePrefix}
    const serial = params.toString();
    return useMemo(() => params.get("kind"), [serial]);
  }
`;
const retainedCases = [
  [
    "caller carrier",
    `import { useMemo } from "react";
    export function useQuery(params: URLSearchParams) {
      return useMemo(() => params.get("kind"), [params.toString()]);
    }`,
  ],
  [
    "constructor with typed-only input",
    direct
      .replace("search: unknown", "search: string")
      .replace('typeof search === "string" ? search : ""', "search"),
  ],
  [
    "mutation",
    direct.replace("    return useMemo", '    params.set("kind", "new");\n    return useMemo'),
  ],
  [
    "distinct lookup key dependency",
    direct
      .replace("search: unknown", "search: unknown, key: string")
      .replace('params.get("kind")', "params.get(key)"),
  ],
  [
    "prototype observer",
    direct.replace("  export function", "  observe(URLSearchParams.prototype);\n  export function"),
  ],
  [
    "additional callback capture",
    direct
      .replace("search: unknown", "search: unknown, other: string")
      .replace('params.get("kind")', '[params.get("kind"), other]'),
  ],
  [
    "replacement after an aliased read",
    alias.replace("    return useMemo", '    params.set("kind", "new");\n    return useMemo'),
  ],
] as const;

describe.each(["curated", "upstream"])(
  "native URLSearchParams memo dependencies (%s)",
  (portedRuleMode) => {
    const lint = (code: string, stock = true) => {
      const result = runRule(exhaustiveDeps, code, {
        filename,
        settings: {
          "react-doctor": {
            portedRuleMode,
            reactStateProviderStockFiles: stock ? [filename] : [],
          },
        },
      });
      expect(result.parseErrors).toEqual([]);
      return result.diagnostics;
    };

    it.each([
      ["direct", direct],
      ["serialized alias", alias],
    ])("accepts %s on a closed carrier", (_, code) => {
      expect(lint(code)).toEqual([]);
      expect(lint(code, false)).toEqual([
        expect.objectContaining({ message: expect.stringContaining("params.get") }),
      ]);
    });

    it.each(retainedCases)("keeps the warning for %s", (_, code) => {
      expect(lint(code)).toContainEqual(
        expect.objectContaining({ message: expect.stringContaining("params.get") }),
      );
    });
  },
);
