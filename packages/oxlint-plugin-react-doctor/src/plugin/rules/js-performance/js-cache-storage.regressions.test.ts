import { describe, expect, it } from "vite-plus/test";
import { runRule } from "../../../test-utils/run-rule.js";
import { jsCacheStorage } from "./js-cache-storage.js";

const expectFail = (code: string): void => {
  const result = runRule(jsCacheStorage, code);
  expect(result.parseErrors).toEqual([]);
  expect(result.diagnostics.length).toBeGreaterThan(0);
};

const expectPass = (code: string): void => {
  const result = runRule(jsCacheStorage, code);
  expect(result.parseErrors).toEqual([]);
  expect(result.diagnostics).toHaveLength(0);
};

describe("js-performance/js-cache-storage — regressions", () => {
  it("flags two reads of the same key within one function", () => {
    expectFail(
      `function f(){ const a = localStorage.getItem("t"); const b = localStorage.getItem("t"); return a === b; }`,
    );
  });

  it("still flags repeated reads when the `localStorage` receiver is wrapped in `as any`", () => {
    expectFail(
      `function f(){ const a = (localStorage as any).getItem("t"); const b = (localStorage as any).getItem("t"); return a === b; }`,
    );
  });

  it("does not sum the same key across the two browser storage areas", () => {
    expectPass(`function read() {
      const saved = localStorage.getItem("view");
      return [saved, sessionStorage.getItem("view")];
    }`);
  });

  it("reports each storage area at its own second read of the same key", () => {
    const result = runRule(
      jsCacheStorage,
      `function read() {
        const saved = localStorage.getItem("view");
        const recent = sessionStorage.getItem("view");
        const savedAgain = localStorage.getItem("view");
        const recentAgain = sessionStorage.getItem("view");
        return [saved, recent, savedAgain, recentAgain];
      }`,
      { includeLocations: true },
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics.map(({ message, line }) => ({ message, line }))).toEqual([
      { message: expect.stringContaining("localStorage.getItem"), line: 4 },
      { message: expect.stringContaining("sessionStorage.getItem"), line: 5 },
    ]);
  });

  it.each([
    ["sessionStorage", "localStorage"],
    ["localStorage", "sessionStorage"],
  ])("counts a direct const %s alias of ambient %s with its source", (alias, origin) => {
    expectFail(`function read() {
      const ${alias} = ${origin};
      return [${origin}.getItem("view"), ${alias}.getItem("view")];
    }`);
  });

  it("keeps an ambient alias separate from an unrelated shadowing receiver", () => {
    expectPass(`function read(otherStorage) {
      const sessionStorage = localStorage;
      {
        const localStorage = otherStorage;
        return [localStorage.getItem("view"), sessionStorage.getItem("view")];
      }
    }`);
  });

  it("does not join a module alias and a shadowing parameter", () => {
    expectPass(`const sessionStorage = localStorage;
      function read(localStorage) {
        return [localStorage.getItem("view"), sessionStorage.getItem("view")];
      }`);
  });

  it("does not join a saved ambient alias with a replacement global", () => {
    expectPass(`function read(otherStorage) {
      const sessionStorage = localStorage;
      Object.defineProperty(window, "localStorage", { value: otherStorage });
      return [localStorage.getItem("view"), sessionStorage.getItem("view")];
    }`);
  });

  it("does not join an alias with a receiver inside a classic script with statement", () => {
    const result = runRule(
      jsCacheStorage,
      `function read(scope) {
        const sessionStorage = localStorage;
        with (scope) {
          observe(localStorage.getItem("view"));
        }
        return sessionStorage.getItem("view");
      }`,
      { filename: "fixture.js" },
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toEqual([]);
  });

  it("does not join a saved alias through unresolved dynamic evaluation", () => {
    expectPass(`function read(otherStorage) {
      const sessionStorage = localStorage;
      eval('Object.defineProperty(window, "localStorage", { value: otherStorage })');
      return [localStorage.getItem("view"), sessionStorage.getItem("view")];
    }`);
  });

  it("does not join an alias used before its initialization", () => {
    expectPass(`function read() {
      const value = sessionStorage.getItem("view");
      const sessionStorage = localStorage;
      return [value, localStorage.getItem("view")];
    }`);
  });

  it("still flags two reads of the same key on a shadowed receiver", () => {
    expectFail(`function read(localStorage) {
      return [localStorage.getItem("view"), localStorage.getItem("view")];
    }`);
  });

  it("still flags a computed selector recognized by the existing matcher", () => {
    expectFail(`const getItem = "getItem";
      const read = () => [sessionStorage[getItem]("view"), sessionStorage[getItem]("view")];
    `);
  });

  it("does not combine different keys read from the same storage area", () => {
    expectPass(`function read() {
      return [localStorage.getItem("view"), localStorage.getItem("mode")];
    }`);
  });

  it("does not sum single reads across unrelated functions", () => {
    expectPass(
      `export const getToken = () => localStorage.getItem("t"); export const hasToken = () => Boolean(localStorage.getItem("t"));`,
    );
  });

  it("flags a function-body read plus a nested iteration-callback read of the same key", () => {
    expectFail(`function hydrateCart(items) {
      const raw = localStorage.getItem("cart");
      items.forEach((item) => {
        const again = localStorage.getItem("cart");
        console.log(raw, again, item);
      });
    }`);
  });

  it("flags two reads of the same key inside one reduce callback and its enclosing function", () => {
    expectFail(`function total(items) {
      const currency = localStorage.getItem("currency");
      return items.reduce((sum, item) => sum + convert(item, localStorage.getItem("currency")), 0);
    }`);
  });

  it("does not sum iteration-callback reads across unrelated functions", () => {
    expectPass(`function first(items) {
      items.forEach(() => localStorage.getItem("t"));
    }
    function second(items) {
      items.map(() => localStorage.getItem("t"));
    }`);
  });

  it("does not treat a non-iteration inline callback as part of the enclosing function", () => {
    expectPass(`function C() {
      useEffect(() => {
        const data = localStorage.getItem("slugs");
        console.log(data);
      }, []);
      const reset = () => localStorage.getItem("slugs");
      return reset;
    }`);
  });
});
