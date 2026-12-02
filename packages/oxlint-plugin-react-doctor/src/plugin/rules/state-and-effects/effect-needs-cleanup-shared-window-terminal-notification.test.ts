import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vite-plus/test";
import { runRule } from "../../../test-utils/run-rule.js";
import { hasQualifiedSharedWindowTimeoutReactHost } from "../../utils/has-qualified-shared-window-timeout-react-host.js";
import { resetFilesystemCaches } from "../../utils/reset-filesystem-caches.js";
import { effectNeedsCleanup } from "./effect-needs-cleanup.js";

vi.mock("../../utils/has-qualified-shared-window-timeout-react-host.js", () => ({
  hasQualifiedSharedWindowTimeoutReactHost: vi.fn(),
}));

const fixture = `
  import { createElement, useEffect, useState } from "react";
  import { createRoot } from "react-dom/client";

  function TimerPanel({ report }: { report: (name: string) => void }) {
    const [pending, setPending] = useState(false);
    useEffect(() => {
      let handle: ReturnType<typeof setTimeout>;
      const onFocus = () => {
        clearTimeout(handle);
        handle = setTimeout(() => report("focus"), 20);
        setPending(true);
      };
      const onBlur = () => {
        clearTimeout(handle);
        handle = setTimeout(() => report("blur"), 20);
      };
      window.addEventListener("focus", onFocus);
      window.addEventListener("blur", onBlur);
      return () => {
        clearTimeout(handle);
        window.removeEventListener("focus", onFocus);
        window.removeEventListener("blur", onBlur);
      };
    }, [report]);
    return pending ? null : createElement("div", {}, "waiting");
  }

  export function mount(container: Element, report: (name: string) => void) {
    const root = createRoot(container);
    root.render(createElement(TimerPanel, { report }));
    return () => root.unmount();
  }
`;

describe.each(["curated", "upstream"] as const)(
  "shared timeout terminal notification in %s mode",
  (mode) => {
    let directory: string;
    let filename: string;

    beforeEach(() => {
      directory = fs.mkdtempSync(path.join(os.tmpdir(), "rd-terminal-timeout-"));
      filename = path.join(directory, "Panel.tsx");
      fs.mkdirSync(path.join(directory, ".git"));
      fs.writeFileSync(
        path.join(directory, "package.json"),
        '{"name":"fixture","dependencies":{"react":"18.3.1","react-dom":"18.3.1"}}',
      );
      vi.mocked(hasQualifiedSharedWindowTimeoutReactHost).mockReset();
      vi.mocked(hasQualifiedSharedWindowTimeoutReactHost).mockReturnValue(true);
      resetFilesystemCaches();
    });

    afterEach(() => {
      fs.rmSync(directory, { recursive: true, force: true });
      resetFilesystemCaches();
    });

    const lint = (source: string) => {
      fs.writeFileSync(filename, source);
      const result = runRule(effectNeedsCleanup, source, {
        filename,
        settings: { "react-doctor": { portedRuleMode: mode } },
      });
      expect(result.parseErrors).toEqual([]);
      return result.diagnostics.filter(({ message }) => message.includes("creates a timer"));
    };

    it("accepts the notification after the stored handle", () => {
      expect(lint(fixture)).toEqual([]);
      expect(hasQualifiedSharedWindowTimeoutReactHost).toHaveBeenCalledWith(filename);
    });

    it("keeps the warning when the resolved host is unknown", () => {
      vi.mocked(hasQualifiedSharedWindowTimeoutReactHost).mockReturnValue(false);
      expect(lint(fixture)).toHaveLength(1);
    });

    it("preserves the original two-statement handler without provider qualification", () => {
      vi.mocked(hasQualifiedSharedWindowTimeoutReactHost).mockReturnValue(false);
      const legacy = fixture
        .slice(0, fixture.indexOf("  export function mount"))
        .replace('  import { createRoot } from "react-dom/client";\n', "")
        .replace("setPending(true);", "");
      expect(lint(legacy)).toEqual([]);
      expect(hasQualifiedSharedWindowTimeoutReactHost).not.toHaveBeenCalled();
    });

    it.each([
      [
        "a setter before publication",
        fixture.replace(
          'handle = setTimeout(() => report("focus"), 20);\n        setPending(true);',
          'setPending(true);\n        handle = setTimeout(() => report("focus"), 20);',
        ),
      ],
      [
        "a state updater argument",
        fixture.replace("setPending(true);", "setPending(previous => !previous);"),
      ],
      ["an opaque tail", fixture.replace("setPending(true);", 'report("after");')],
      [
        "a change after the setter",
        fixture.replace("setPending(true);", "setPending(true); handle = undefined as never;"),
      ],
    ])("retains the uncovered timer for %s", (_name, code) => {
      expect(lint(code)).toHaveLength(1);
    });
  },
);
