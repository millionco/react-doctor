import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vite-plus/test";
import { runRule } from "../../../test-utils/run-rule.js";
import { collectCrossFileDependencyProbes } from "../../cross-file-dependencies.js";
import { resetManifestCaches } from "../../utils/read-nearest-package-manifest.js";
import { rulesOfHooks } from "./rules-of-hooks.js";

const PAGE_SOURCE = `
  import { useState } from "react";
  const caseStudy = () => {
    const [count] = useState(0);
    return <main>{count}</main>;
  };
  export default caseStudy;
`;

let directory: string;

const placeFile = (relativePath: string, source: string): string => {
  const filename = join(directory, relativePath);
  mkdirSync(dirname(filename), { recursive: true });
  writeFileSync(filename, source);
  return filename;
};

const runPage = (source = PAGE_SOURCE, relativePath = "pages/case-studies/[slug].tsx") => {
  const filename = placeFile(relativePath, source);
  const result = runRule(rulesOfHooks, source, { filename, forceJsx: true });
  expect(result.parseErrors).toEqual([]);
  return result.diagnostics;
};

beforeEach(() => {
  directory = mkdtempSync(join(tmpdir(), "rd-next-pages-hooks-"));
  placeFile(
    "package.json",
    JSON.stringify({ dependencies: { next: "12.1.0", react: "17.0.2", "react-dom": "17.0.2" } }),
  );
  placeFile(
    "pages/_app.js",
    `function App({ Component, pageProps }) { return <Component {...pageProps} />; }
     export default App;`,
  );
  resetManifestCaches();
});

afterEach(() => {
  rmSync(directory, { recursive: true, force: true });
  resetManifestCaches();
});

describe("rules-of-hooks in stock Next.js Pages Router components", () => {
  it("recognizes a lowercase dynamic page through an App that uses JSX in a JS file", () => {
    expect(runPage()).toEqual([]);
  });

  it("reports a Hook after an early return in a recognized page", () => {
    const result = runPage(
      PAGE_SOURCE.replace("const [count]", "if (!ready) return null; const [count]"),
    );
    expect(result).toEqual([
      expect.objectContaining({ message: expect.stringContaining("changes Hook order") }),
    ]);
  });

  it("retains the page warning when an API module directly calls an imported page", () => {
    placeFile(
      "pages/api/build/preview.ts",
      `import * as route from "../../case-studies/[slug]";
       const invoke = route.default;
       export default () => invoke();`,
    );
    expect(runPage()).toEqual([
      expect.objectContaining({ message: expect.stringContaining("is not a component or Hook") }),
    ]);
  });

  it("records the directory and caller for a caller outside the lint selection", () => {
    const filename = placeFile("pages/case-studies/[slug].js", PAGE_SOURCE);
    const caller = placeFile(
      "pages/api/preview.js",
      `import Page from "../case-studies/[slug]";
       export default () => Page();`,
    );
    const dependencies = collectCrossFileDependencyProbes({
      absoluteFilePath: filename,
      sourceText: PAGE_SOURCE,
      ruleIds: ["rules-of-hooks"],
    });
    expect(dependencies?.directoryPaths.has(dirname(caller))).toBe(true);
    expect(dependencies?.contentPaths.has(caller)).toBe(true);
  });
});

const ERROR_PAGE_SOURCE = `
  import React from "react";
  export default function _error() {
    React.useEffect(() => {}, []);
    return <main />;
  }
`;

describe("rules-of-hooks in the stock Next.js custom error page", () => {
  it("recognizes the default function of a root pages/_error.js", () => {
    placeFile(
      "package.json",
      JSON.stringify({ dependencies: { next: "10.0.6", react: "17.0.1", "react-dom": "17.0.1" } }),
    );
    expect(runPage(ERROR_PAGE_SOURCE, "pages/_error.js")).toEqual([]);
  });

  it("recognizes src/pages/_error.tsx when the project has no root pages directory", () => {
    rmSync(join(directory, "pages"), { recursive: true });
    expect(runPage(ERROR_PAGE_SOURCE, "src/pages/_error.tsx")).toEqual([]);
  });

  it("recognizes a normally named default component at the reserved route", () => {
    expect(
      runPage(
        ERROR_PAGE_SOURCE.replace("function _error()", "function renderError()"),
        "pages/_error.tsx",
      ),
    ).toEqual([]);
  });

  it("still reports a conditional hook in a recognized error page", () => {
    const source = ERROR_PAGE_SOURCE.replace("React.useEffect", "if (showError) React.useEffect");
    expect(runPage(source, "pages/_error.tsx")).toEqual([
      expect.objectContaining({ message: expect.stringContaining("changes Hook order") }),
    ]);
  });

  it.each([
    "pages/admin/_error.tsx",
    "pages/api/_error.tsx",
    "pages/_error/index.tsx",
    "src/pages/_error.tsx",
    "pages/_document.tsx",
    "app/_error.tsx",
    "pages/admin.tsx",
  ])("does not give a different file the custom error page exemption (%s)", (relativePath) => {
    expect(runPage(ERROR_PAGE_SOURCE, relativePath)).toEqual([
      expect.objectContaining({ message: expect.stringContaining("is not a component or Hook") }),
    ]);
  });

  it("retains the warning without a Next.js dependency", () => {
    placeFile("package.json", JSON.stringify({ dependencies: { react: "17.0.2" } }));
    expect(runPage(ERROR_PAGE_SOURCE, "pages/_error.js")).toHaveLength(1);
  });

  it("retains the warning for a non-default helper or an async default", () => {
    expect(
      runPage(ERROR_PAGE_SOURCE.replace("export default", "export"), "pages/_error.tsx"),
    ).toHaveLength(1);
    expect(
      runPage(
        ERROR_PAGE_SOURCE.replace("default function", "default async function"),
        "pages/_error.tsx",
      ),
    ).toHaveLength(1);
  });

  it("retains the warning for a direct invocation outside the route", () => {
    placeFile(
      "pages/api/preview.ts",
      `import ErrorPage from "../_error"; export default () => ErrorPage();`,
    );
    expect(runPage(ERROR_PAGE_SOURCE, "pages/_error.tsx")).toHaveLength(1);
  });

  it("retains the warning when the error page calls itself as an ordinary function", () => {
    const source = ERROR_PAGE_SOURCE.replace(
      "function _error()",
      "function _error({ nested })",
    ).replace("return <main />;", "if (nested) return _error({ nested: false }); return <main />;");
    expect(runPage(source, "pages/_error.tsx")).toHaveLength(1);
  });

  it("retains the warning for a named function expression that exposes its self binding", () => {
    const source = `
      import React from "react";
      const _error = function inner() {
        React.useEffect(() => {}, []);
        register(inner);
        return <main />;
      };
      export default _error;
    `;
    expect(runPage(source, "pages/_error.tsx")).toHaveLength(1);
  });

  it("retains the warning when page selection has an alternate extension", () => {
    placeFile("pages/_error.js", "export default function ErrorPage() { return null; }");
    expect(runPage(ERROR_PAGE_SOURCE, "pages/_error.tsx")).toHaveLength(1);
  });

  it("retains the warning under a custom page extension configuration", () => {
    placeFile("next.config.js", "module.exports = { pageExtensions: ['page.tsx'] };");
    expect(runPage(ERROR_PAGE_SOURCE, "pages/_error.tsx")).toHaveLength(1);
  });
});
