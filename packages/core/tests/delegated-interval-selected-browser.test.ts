import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import { expect, it, vi } from "vite-plus/test";
import * as intervalEvidence from "../src/runners/oxlint/create-delegated-class-interval-evidence.js";
import { Git } from "../src/services/git.js";
import { StagedFiles } from "../src/services/staged-files.js";

const stockHtml = `<!doctype html>
<div id="app"></div>
<script src="./react.js" integrity="sha384-DGyLxAyjq0f9SPpVevD6IgztCFlnMF6oW/XQGmfe+IsZ8TqEiDrcHkMLKI6fiB/Z"></script>
<script src="./react-dom.js" integrity="sha384-gTGxhz21lVGYNMcdJOyq01Edg0jhn/c22nsx0kyqP0TxaV5WVdsSH1fSDUf5YJj1"></script>
<script type="importmap">{"imports":{"react":"./react.mjs","react-dom/client":"./renderer.mjs"}}</script>
<script type="module" src="./entry.mjs"></script>
`;

it("binds delegated interval browser HTML to the Git index across working-tree changes", async () => {
  const temporary = fs.mkdtempSync(path.join(fs.realpathSync(os.tmpdir()), "rd-interval-index-"));
  const directory = path.join(temporary, "project");
  const capture = vi.spyOn(intervalEvidence, "recordSelectedDelegatedIntervalInputs");
  try {
    fs.mkdirSync(directory);
    const runGit = (...args: string[]): void => {
      execFileSync("git", ["-C", directory, ...args]);
    };
    const write = (filename: string, source: string): void => {
      fs.writeFileSync(path.join(directory, filename), source);
    };
    const materialize = (name: string) =>
      Effect.runPromise(
        Effect.gen(function* () {
          const staged = yield* StagedFiles;
          return yield* staged.materialize({
            directory,
            stagedFiles: ["positive.jsx"],
            tempDirectory: path.join(temporary, name),
          });
        }).pipe(Effect.provide(StagedFiles.layerNode.pipe(Layer.provide(Git.layerNode)))),
      );
    const alternateHtml = stockHtml.replace("./renderer.mjs", "./alternate.mjs");
    const authoredSource = `import { createRoot } from "react-dom/client";
export const start = () => window.setInterval(() => {}, 100);
export const stop = (timer) => window.clearInterval(timer);
`;

    runGit("init", "-q");
    write("index.html", stockHtml);
    write("positive.jsx", authoredSource);
    runGit("add", "index.html", "positive.jsx");
    write("index.html", alternateHtml);

    const stock = await materialize("stock");
    expect(stock.stagedFiles).toEqual(["positive.jsx"]);
    expect(capture).toHaveBeenCalledTimes(1);
    expect(capture).toHaveBeenLastCalledWith(
      stock.tempDirectory,
      expect.objectContaining({
        configs: expect.any(Map),
        index: expect.objectContaining({ path: path.join(directory, ".git", "index") }),
      }),
    );
    expect(capture.mock.lastCall?.[1].files.toSorted()).toEqual(["index.html", "positive.jsx"]);
    expect(capture.mock.lastCall?.[1].configs.get("index.html")).toBe(stockHtml);
    expect(capture.mock.lastCall?.[1].configs.get("positive.jsx")).toBe(authoredSource);
    stock.cleanup();

    runGit("add", "index.html");
    write("index.html", stockHtml);
    const alternate = await materialize("alternate");
    expect(capture).toHaveBeenCalledTimes(2);
    expect(capture.mock.lastCall?.[0]).toBe(alternate.tempDirectory);
    expect(capture.mock.lastCall?.[1].configs.get("index.html")).toBe(alternateHtml);
    expect(fs.readFileSync(path.join(directory, "index.html"), "utf8")).toBe(stockHtml);
    alternate.cleanup();
  } finally {
    capture.mockRestore();
    fs.rmSync(temporary, { recursive: true, force: true });
  }
}, 30_000);
