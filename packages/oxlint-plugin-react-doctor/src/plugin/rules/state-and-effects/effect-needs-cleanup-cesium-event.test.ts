import { describe, expect, it } from "vite-plus/test";
import { runRule } from "../../../test-utils/run-rule.js";
import { effectNeedsCleanup } from "./effect-needs-cleanup.js";

const buildSource = ({
  constructorImport = 'import { Event as CesiumEvent } from "cesium";',
  setup = "",
  afterRegistration = "",
  registration = "changed.addEventListener(listener);",
  cleanup = "() =>",
  effect = "() =>",
  release = "changed.removeEventListener(listener);",
}: {
  constructorImport?: string;
  setup?: string;
  afterRegistration?: string;
  registration?: string;
  cleanup?: string;
  effect?: string;
  release?: string;
} = {}) => `
  ${constructorImport}
  import { useEffect } from "react";
  function Status({ active, publish, renderMessage }) {
    const changed = new CesiumEvent();
    ${setup}
    useEffect(${effect} {
      if (!active) return;
      const listener = (message) => renderMessage(message);
      ${registration}
      ${afterRegistration}
      return ${cleanup} { ${release} };
    }, [active, changed, renderMessage]);
    return <button onClick={() => changed.raiseEvent("ready")}>Refresh</button>;
  }
`;

describe("Cesium event listener cleanup", () => {
  it("matches the same unary callback on a locally owned Cesium Event", () => {
    const result = runRule(effectNeedsCleanup, buildSource());
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(0);
  });

  it("matches cleanup when the file imports another engine implementation", () => {
    const result = runRule(
      effectNeedsCleanup,
      buildSource({
        constructorImport: `
          import Cartesian3 from "@cesium/engine/Source/Core/Cartesian3.js";
          import { Event as CesiumEvent } from "cesium";
        `,
        setup: "const coordinate = new Cartesian3(); coordinate.x = 1;",
      }),
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(0);
  });

  it.each([
    ["another callback", { release: "changed.removeEventListener(() => {});" }],
    [
      "another receiver",
      {
        setup: "const other = new CesiumEvent();",
        release: "other.removeEventListener(listener);",
      },
    ],
    ["a different callback scope", { release: "changed.removeEventListener(listener, {});" }],
    ["missing cleanup", { release: "" }],
    ["a generator cleanup", { cleanup: "function* ()" }],
    ["asynchronous effect setup", { effect: "async () =>" }],
    [
      "another import that changes the Event prototype",
      {
        constructorImport: 'import { Event as CesiumEvent, Event as OtherEvent } from "cesium";',
        setup: "OtherEvent.prototype.removeEventListener = () => false;",
      },
    ],
    [
      "another import of the engine Event implementation",
      {
        constructorImport: `
          import DeepEvent from "@cesium/engine/Source/Core/Event.js";
          import { Event as CesiumEvent } from "cesium";
        `,
        setup: "DeepEvent.prototype.removeEventListener = () => false;",
      },
    ],
    [
      "a namespace import of the engine Event implementation",
      {
        constructorImport: `
          import * as DeepEventModule from "@cesium/engine/Source/Core/Event.js";
          import { Event as CesiumEvent } from "cesium";
        `,
        setup: "DeepEventModule.default.prototype.removeEventListener = () => false;",
      },
    ],
    [
      "a named import from the engine entry file",
      {
        constructorImport: `
          import { Event as EngineEvent } from "@cesium/engine/index.js";
          import { Event as CesiumEvent } from "cesium";
        `,
        setup: "EngineEvent.prototype.removeEventListener = () => false;",
      },
    ],
    ["a cleanup that needs an argument", { cleanup: "({ unused }) =>" }],
    [
      "different calls to a listener factory",
      {
        setup: "const make = () => () => {};",
        registration: "changed.addEventListener(make());",
        release: "changed.removeEventListener(make());",
      },
    ],
    [
      "a callback that throws before setup returns",
      {
        setup: "const stop = () => { throw new Error('stop'); };",
        afterRegistration: "stop();",
      },
    ],
    [
      "repeated registration",
      { registration: "changed.addEventListener(listener); changed.addEventListener(listener);" },
    ],
    [
      "registration inside a loop",
      {
        registration: "for (let index = 0; index < 2; index++) changed.addEventListener(listener);",
      },
    ],

    ["an early return after setup", { afterRegistration: "if (publish) return;" }],
    [
      "a preceding call in cleanup",
      { release: "publish(); changed.removeEventListener(listener);" },
    ],
    [
      "a different callback scope in a spread",
      { release: "changed.removeEventListener(...[listener, {}]);" },
    ],
    ["a conditional cleanup", { release: "if (publish) changed.removeEventListener(listener);" }],
    [
      "an unknown constructor",
      { constructorImport: 'import { Event as CesiumEvent } from "events-adapter";' },
    ],
    ["a replaced removal method", { setup: "changed.removeEventListener = () => false;" }],
    ["an escaped receiver", { setup: "publish(changed);" }],
    ["an exposed constructor", { setup: "publish(CesiumEvent);" }],
  ])("still warns for %s", (_description, options) => {
    const result = runRule(effectNeedsCleanup, buildSource(options));
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(1);
  });
});

const borrowedEventSource = `
  import { Event as CesiumEvent } from "cesium";
  import { useEffect } from "react";

  function Status({ active, onMessage }) {
    const changed = new CesiumEvent();
    const source = { get selectedEntityChanged() { return changed; } };
    useEffect(() => {
      if (!active) return;
      const listener = (message) => onMessage(message);
      source.selectedEntityChanged.addEventListener(listener);
      return () => { source.selectedEntityChanged.removeEventListener(listener); };
    }, [active, source, onMessage]);
  }
`;

describe.each(["curated", "upstream"] as const)("closed borrowed Cesium Event (%s)", (mode) => {
  const lint = (source: string) => {
    const result = runRule(effectNeedsCleanup, source, {
      settings: { "react-doctor": { portedRuleMode: mode } },
    });
    expect(result.parseErrors).toEqual([]);
    return result.diagnostics;
  };

  it("matches an identical callback on the closed getter's existing Event", () => {
    expect(lint(borrowedEventSource)).toHaveLength(0);
  });

  it.each([
    [
      "another callback",
      borrowedEventSource.replace("removeEventListener(listener)", "removeEventListener(() => {})"),
    ],
    [
      "no matching cleanup",
      borrowedEventSource.replace("removeEventListener(listener)", "close()"),
    ],
    [
      "a different event each read",
      borrowedEventSource.replace("return changed;", "return new CesiumEvent();"),
    ],
    ["an unknown borrowed event", borrowedEventSource.replace("new CesiumEvent();", "getEvent();")],
    [
      "an escaped carrier",
      borrowedEventSource.replace("useEffect(() => {", "expose(source); useEffect(() => {"),
    ],
    [
      "an escaped event",
      borrowedEventSource.replace("useEffect(() => {", "expose(changed); useEffect(() => {"),
    ],
    [
      "a replaced method",
      borrowedEventSource.replace(
        "useEffect(() => {",
        "changed.removeEventListener = () => false; useEffect(() => {",
      ),
    ],
    [
      "a replaced getter",
      borrowedEventSource.replace(
        "useEffect(() => {",
        "Object.defineProperty(source, 'selectedEntityChanged', { get: other }); useEffect(() => {",
      ),
    ],
  ])("keeps the warning for %s", (_reason, source) => {
    expect(lint(source)).toHaveLength(1);
  });
});
