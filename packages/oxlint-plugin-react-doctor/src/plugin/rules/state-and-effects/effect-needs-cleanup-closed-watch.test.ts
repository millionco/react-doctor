import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vite-plus/test";
import { runRule } from "../../../test-utils/run-rule.js";
import { resetFilesystemCaches } from "../../utils/reset-filesystem-caches.js";
import { effectNeedsCleanup } from "./effect-needs-cleanup.js";

const source = `
import { useEffect, useLayoutEffect, useState } from "react";
const useBrowserEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;
interface Source {
  on: (name: string, handler: () => void) => void;
  off: (name: string, handler: () => void) => void;
}
class SubscriptionOwner {
  private current: Source | null = null;
  constructor() {
    this.current = null;
  }
  watch(next: Source | null) {
    this.current = next;
    if (this.current) {
      const source = this.current;
      const onChange = () => {};
      source.on("change", onChange);
      source.on("commit", onChange);
      return () => {
        source.off("change", onChange);
        source.off("commit", onChange);
      };
    }
    return undefined;
  }
}
export function useSubscription() {
  const listeners = new Set<() => void>();
  const source = {
    on(_event: string, fn: () => void) { listeners.add(fn); },
    off(_event: string, fn: () => void) { listeners.delete(fn); },
  };
  const [owner] = useState(() => new SubscriptionOwner());
  useBrowserEffect(() => {
    return owner.watch(source);
  }, [owner, source]);
}
`;

describe("cleanup returned by a private watch method", () => {
  let directory: string;
  let filename: string;
  beforeEach(() => {
    directory = fs.mkdtempSync(path.join(os.tmpdir(), "rd-closed-watch-"));
    fs.mkdirSync(path.join(directory, ".git"));
    fs.writeFileSync(path.join(directory, "package.json"), '{"dependencies":{"react":"19.2.7"}}');
    filename = path.join(directory, "use-subscription.ts");
    resetFilesystemCaches();
  });
  afterEach(() => {
    fs.rmSync(directory, { recursive: true, force: true });
    resetFilesystemCaches();
  });

  const lint = (example: string) => {
    const result = runRule(effectNeedsCleanup, example, { filename });
    expect(result.parseErrors).toEqual([]);
    return result.diagnostics;
  };

  it("recognizes the returned disposer for two registrations on a captured receiver", () => {
    expect(lint(source)).toEqual([]);
    expect(
      lint(
        source.replace(
          "const [owner] = useState(() => new SubscriptionOwner());",
          "const owner = new SubscriptionOwner();",
        ),
      ),
    ).toEqual([]);
  });

  it("matches the runtime listener argument after a TypeScript receiver parameter", () => {
    expect(
      lint(source.replace("on(_event: string, fn:", "on(this: unknown, _event: string, fn:")),
    ).toEqual([]);
  });

  it("ignores erased overload declarations when matching the executable watcher", () => {
    expect(
      lint(
        source
          .replace("  constructor() {", "  constructor();\n  constructor() {")
          .replace(
            "  watch(next: Source | null) {",
            "  watch(next: Source | null): (() => void) | undefined;\n  watch(next: Source | null) {",
          ),
      ),
    ).toEqual([]);
  });

  it("keeps the warning when the React provider is configured separately", () => {
    fs.writeFileSync(
      path.join(directory, "tsconfig.json"),
      JSON.stringify({ compilerOptions: { paths: { react: ["./alternate-react"] } } }),
    );
    expect(lint(source)).toHaveLength(1);
  });

  it.each([
    [
      "a wrong handler",
      source.replace('source.off("change", onChange);', 'source.off("change", () => {});'),
    ],
    ["an unmatched registration", source.replace('        source.off("commit", onChange);', "")],
    [
      "a replaced method",
      source.replace(
        "  useBrowserEffect(() => {",
        "  owner.watch = () => undefined;\n  useBrowserEffect(() => {",
      ),
    ],
    [
      "a replacement in the constructor",
      source.replace("this.current = null;", "this.watch = () => undefined;"),
    ],
    [
      "a class exported from the module",
      source.replace("class SubscriptionOwner", "export class SubscriptionOwner"),
    ],
    ["a discarded disposer", source.replace("return owner.watch(source);", "owner.watch(source);")],
    [
      "a noncallable result",
      source
        .replace("return () => {", "return { unsubscribe: () => {")
        .replace("      };\n    }", "      } };\n    }"),
    ],
    [
      "a return without cleanup after allocation",
      source.replace(
        "      return () => {",
        "      if (source.on.name) return undefined;\n      return () => {",
      ),
    ],
    [
      "a constructor returning another watcher",
      source.replace("this.current = null;", "return { watch() {} };"),
    ],
    [
      "a parent async effect callback",
      source.replace("useBrowserEffect(() => {", "useBrowserEffect(async () => {"),
    ],
    ["a generator disposer", source.replace("return () => {", "return function* () {")],
    [
      "conditional release",
      source.replace(
        'source.off("change", onChange);',
        'if (source.on.name) source.off("change", onChange);',
      ),
    ],
    [
      "a replaced release method",
      source.replace(
        'source.on("commit", onChange);',
        'source.on("commit", onChange); source.off = () => {};',
      ),
    ],
    [
      "a finally that discards the returned disposer",
      source
        .replace("return () => {", "try { return () => {")
        .replace("      };\n    }", "      }; } finally { return undefined; }\n    }"),
    ],
    [
      "an imported wrapper with no proven cleanup contract",
      source
        .replace(
          'const useBrowserEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;',
          'import { useIsomorphicLayoutEffect } from "./wrapper";',
        )
        .replace("useBrowserEffect(() =>", "useIsomorphicLayoutEffect(() =>"),
    ],
    [
      "a TypeScript receiver parameter before the event argument",
      source
        .replace("new Set<() => void>()", "new Set<unknown>()")
        .replace(
          "on(_event: string, fn: () => void) { listeners.add(fn); }",
          "on(this: unknown, event: string) { listeners.add(event); }",
        ),
    ],
    [
      "a constructor binding with a replaced native bind",
      source
        .replace("this.current = null;", "this.watch = this.watch.bind(this);")
        .replace(
          "class SubscriptionOwner",
          "const bind = Function.prototype.bind;\n" +
            "Function.prototype.bind = function (receiver) {\n" +
            '  if (this.name === "watch") return (...args) => { this.apply(receiver, args); };\n' +
            "  return bind.call(this, receiver);\n" +
            "};\nclass SubscriptionOwner",
        ),
    ],
    [
      "a state tuple with a replaced array iterator",
      source.replace(
        "class SubscriptionOwner",
        "const iterate = Array.prototype[Symbol.iterator];\n" +
          "Array.prototype[Symbol.iterator] = function* () {\n" +
          '  if (this[0]?.constructor?.name === "SubscriptionOwner") {\n' +
          '    yield { watch(provider: Source) { provider.on("change", () => {}); } };\n' +
          "    return;\n" +
          "  }\n" +
          "  yield* iterate.call(this);\n" +
          "};\nclass SubscriptionOwner",
      ),
    ],
    [
      "a React default import with a replaced effect",
      source
        .replace(
          'import { useEffect, useLayoutEffect, useState } from "react";',
          'import React from "react";\nReact.useEffect = (setup) => { setup(); };',
        )
        .replace(
          'const useBrowserEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;',
          "",
        )
        .replace(
          "const [owner] = useState(() => new SubscriptionOwner());",
          "const owner = new SubscriptionOwner();",
        )
        .replace("useBrowserEffect(() =>", "React.useEffect(() =>"),
    ],
    [
      "a throwing second registration",
      source.replace(
        "listeners.add(fn);",
        'if (_event === "commit") throw new Error("failed"); listeners.add(fn);',
      ),
    ],
    [
      "a borrowed receiver",
      source.replace("return owner.watch(source);", "return owner.watch(getExternalSource());"),
    ],
    [
      "an escaping local provider",
      source.replace(
        "  useBrowserEffect(() => {",
        "  unknownOwner(source);\n  useBrowserEffect(() => {",
      ),
    ],
    [
      "an exposing owner method",
      source.replace(
        "  useBrowserEffect(() => {",
        "  unknownOwner(owner);\n  useBrowserEffect(() => {",
      ),
    ],
    [
      "a receiver argument getter",
      source.replace('source.on("commit", onChange);', 'source.on("commit", options.listener);'),
    ],
  ])("preserves the warning for %s", (_name, example) => {
    expect(lint(example)).toHaveLength(1);
  });
});
