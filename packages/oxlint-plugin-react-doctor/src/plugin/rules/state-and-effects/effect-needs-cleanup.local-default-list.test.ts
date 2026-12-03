import { describe, expect, it } from "vite-plus/test";
import { runRule } from "../../../test-utils/run-rule.js";
import { effectNeedsCleanup } from "./effect-needs-cleanup.js";

const source = `
import { useEffect } from "react";
const defaultEvents = ["mousedown", "touchstart"];
function useOutside(onOutside: (event: Event) => void, events: string[] = defaultEvents) {
  useEffect(() => {
    const handler = (event: Event) => onOutside(event);
    for (const eventName of events) {
      document.addEventListener(eventName, handler);
    }
    return () => {
      for (const eventName of events) {
        document.removeEventListener(eventName, handler);
      }
    };
  }, [events, onOutside]);
}
export function View() {
  useOutside(() => {});
  return null;
}
`;

const withArgument = (argument: string) =>
  source.replace("useOutside(() => {});", `useOutside(() => {}, ${argument});`);

describe("cleanup for a closed local listener-list default", () => {
  it.each([
    ["a direct omission", source, 0],
    ["global undefined selects the default", withArgument("(undefined)"), 0],
    ["inert void selects the default", withArgument("void (0)"), 0],
    [
      "mixed direct omissions and explicit defaults",
      withArgument("undefined").replace(
        "  return null;",
        "  useOutside(() => {}); useOutside(() => {}, void 0);\n  return null;",
      ),
      0,
    ],
    ["null keeps the warning", withArgument("null"), 1],
    ["an explicit array keeps the warning", withArgument('["resize"]'), 1],
    ["effectful void keeps the warning", withArgument("void mutate()"), 1],
    ["trailing arguments keep the warning", withArgument("undefined, mutate()"), 1],
    ["a spread keeps the warning", withArgument("...events"), 1],
    [
      "shadowed undefined keeps the warning",
      withArgument("undefined").replace("function View()", "function View(undefined: string[])"),
      1,
    ],
    [
      "a constant callable",
      source
        .replace("function useOutside(", "const useOutside = (")
        .replace("events: string[] = defaultEvents) {", "events: string[] = defaultEvents) => {"),
      0,
    ],
    [
      "all direct callers omit the argument",
      source.replace("  return null;", "  useOutside(() => {});\n  return null;"),
      0,
    ],
    [
      "another caller can pass a list",
      source.replace("  return null;", "  useOutside(() => {}, customList);\n  return null;"),
      1,
    ],
    ["the function can escape", `${source}\nexport const helpers = { useOutside };`, 1],
    [
      "the helper is exported without verified call ownership",
      source.replace("function useOutside", "export function useOutside"),
      1,
    ],
    [
      "the default list can be changed",
      `${source}\nexport function mutate() { defaultEvents.length = 0; }`,
      1,
    ],
    [
      "the default-list iterator can change",
      `${source}\nArray.prototype[Symbol.iterator] = customIterator;`,
      1,
    ],
    [
      "an unrelated read of an array intrinsic",
      `${source}
Array.isArray([]);`,
      0,
    ],
    [
      "an aliased native array iterator can change",
      `${source}
const ActualArray = globalThis.Array; ActualArray.prototype[Symbol.iterator] = customIterator;`,
      1,
    ],
    [
      "a reflective iterator overwrite",
      `${source}
Object.defineProperty(Array.prototype, Symbol.iterator, { value: customIterator });`,
      1,
    ],
    ["a closed native window", source.replaceAll("document.", "window."), 0],
    [
      "explicit native capture false",
      source.replaceAll("Listener(eventName, handler)", "Listener(eventName, handler, false)"),
      0,
    ],
    [
      "the receiver remover can be replaced",
      `${source}
document.removeEventListener = replacement;`,
      1,
    ],
    [
      "the shared listener prototype can be replaced",
      `${source}
EventTarget.prototype.removeEventListener = replacement;`,
      1,
    ],
    [
      "the native document remover can be replaced",
      `${source}
Document.prototype.removeEventListener = replacement;`,
      1,
    ],
    [
      "the native window remover can be replaced",
      `${source.replaceAll("document.", "window.")}
window.removeEventListener = replacement;`,
      1,
    ],
    [
      "the event list escapes",
      source.replace("const handler =", "publish(events); const handler ="),
      1,
    ],
    [
      "the release uses another receiver",
      source.replace("document.removeEventListener", "window.removeEventListener"),
      1,
    ],
    [
      "the release uses another handler",
      source.replace(
        "removeEventListener(eventName, handler)",
        "removeEventListener(eventName, onOutside)",
      ),
      1,
    ],
    [
      "the release uses another capture mode",
      source.replace(
        "removeEventListener(eventName, handler)",
        "removeEventListener(eventName, handler, true)",
      ),
      1,
    ],
  ])("checks %s in both port profiles", (_name, code, expected) => {
    for (const portedRuleMode of ["curated", "upstream"] as const) {
      const result = runRule(effectNeedsCleanup, code, {
        filename: "local-default.tsx",
        settings: { "react-doctor": { capabilities: ["react"], portedRuleMode } },
      });
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics).toHaveLength(expected);
    }
  });
});
