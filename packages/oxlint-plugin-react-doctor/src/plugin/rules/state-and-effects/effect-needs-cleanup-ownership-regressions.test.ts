import { describe, expect, it } from "vite-plus/test";
import { runRule } from "../../../test-utils/run-rule.js";
import { effectNeedsCleanup } from "./effect-needs-cleanup.js";

const validCases: ReadonlyArray<readonly [string, string]> = [
  [
    "returns an imported addEventListener disposer",
    `import NetInfo from "@react-native-community/netinfo";
import { useEffect } from "react";
export const Component = () => {
  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener(() => {});
    return unsubscribe;
  }, []);
  return null;
};`,
  ],
  [
    "calls an imported addEventListener disposer from a cleanup",
    `import NetInfo from "@react-native-community/netinfo";
import { useEffect } from "react";
export const Component = () => {
  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener(() => {});
    return () => unsubscribe();
  }, []);
  return null;
};`,
  ],
  [
    "calls every mapped addListener disposer with forEach",
    `import { useEffect } from "react";
export const Component = ({ tabs }) => {
  useEffect(() => {
    const unsubscribers = tabs.map((tab) => tab.addListener("tabPress", () => {}));
    return () => unsubscribers.forEach((unsubscribe) => unsubscribe());
  }, [tabs]);
  return null;
};`,
  ],
  [
    "calls every mapped addListener disposer with for-of",
    `import { useEffect } from "react";
export const Component = ({ tabs }) => {
  useEffect(() => {
    const unsubscribers = tabs.map((tab) => tab.addListener("tabPress", () => {}));
    return () => {
      for (const unsubscribe of unsubscribers) unsubscribe();
    };
  }, [tabs]);
  return null;
};`,
  ],
  [
    "removes every mapped React Native subscription",
    `import { useEffect } from "react";
import { AppState } from "react-native";
export const Component = ({ events }) => {
  useEffect(() => {
    const subscriptions = events.map((event) => AppState.addEventListener(event, () => {}));
    return () => subscriptions.forEach((subscription) => subscription.remove());
  }, [events]);
  return null;
};`,
  ],
  [
    "owns a guarded timer helper invoked directly and by an owned listener",
    `import { useEffect } from "react";
import { AppState } from "react-native";
export const Component = () => {
  useEffect(() => {
    let timer = null;
    const disarm = () => {
      if (timer != null) {
        clearTimeout(timer);
        timer = null;
      }
    };
    const arm = () => {
      if (timer != null) return;
      timer = setTimeout(() => {}, 30000);
    };
    const handleChange = (state) => state === "active" ? arm() : disarm();
    const subscription = AppState.addEventListener("change", handleChange);
    arm();
    return () => {
      disarm();
      subscription.remove();
    };
  }, []);
  return null;
};`,
  ],
  [
    "cleans an effect-local object member timer through dispose",
    `import { useEffect } from "react";
export const Component = () => {
  useEffect(() => {
    const resource = {
      timer: null,
      arm() {
        resource.timer = setTimeout(() => {}, 30000);
      },
      dispose() {
        clearTimeout(resource.timer);
      },
    };
    resource.arm();
    return () => resource.dispose();
  }, []);
  return null;
};`,
  ],
  [
    "cleans a listener timer retained in a React ref",
    `import { useEffect, useRef } from "react";
export const Component = () => {
  const timerRef = useRef(null);
  useEffect(() => {
    const handleResize = () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => {}, 30000);
    };
    window.addEventListener("resize", handleResize);
    return () => {
      window.removeEventListener("resize", handleResize);
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);
  return null;
};`,
  ],
  [
    "cleans a listener timer through an exact local helper",
    `import { useEffect, useRef } from "react";
export const Component = () => {
  const timerRef = useRef(null);
  useEffect(() => {
    const clearTimer = () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
    const handleResize = () => {
      clearTimer();
      timerRef.current = setTimeout(() => {}, 30000);
    };
    window.addEventListener("resize", handleResize);
    return () => {
      window.removeEventListener("resize", handleResize);
      clearTimer();
    };
  }, []);
  return null;
};`,
  ],
  [
    "cleans every timer retained by an owned listener",
    `import { useEffect } from "react";
export const Component = () => {
  useEffect(() => {
    const timers = [];
    const handleResize = () => {
      timers.push(setTimeout(() => {}, 100));
      timers.push(setTimeout(() => {}, 200));
    };
    window.addEventListener("resize", handleResize);
    return () => {
      window.removeEventListener("resize", handleResize);
      timers.forEach(clearTimeout);
    };
  }, []);
  return null;
};`,
  ],
  [
    "cleans every listener timer retained from a loop",
    `import { useEffect } from "react";
export const Component = ({ delays }) => {
  useEffect(() => {
    const timers = [];
    const handleResize = () => {
      for (const delay of delays) {
        timers.push(setTimeout(() => {}, delay));
      }
    };
    window.addEventListener("resize", handleResize);
    return () => {
      window.removeEventListener("resize", handleResize);
      timers.forEach(clearTimeout);
    };
  }, [delays]);
  return null;
};`,
  ],
  [
    "cleans the latest handle in a recursive one-shot timer",
    `import { useEffect } from "react";
export const Component = () => {
  useEffect(() => {
    let timer = null;
    const schedule = () => {
      timer = setTimeout(schedule, 30000);
    };
    schedule();
    return () => clearTimeout(timer);
  }, []);
  return null;
};`,
  ],
];

const invalidCases: ReadonlyArray<readonly [string, string]> = [
  [
    "does not treat a DOM addEventListener return value as callable cleanup",
    `import { useEffect } from "react";
export const Component = () => {
  useEffect(() => {
    const cleanup = window.addEventListener("resize", () => {});
    return cleanup;
  }, []);
  return null;
};`,
  ],
  [
    "does not treat a typed EventTarget return value as callable cleanup",
    `import { useEffect } from "react";
export const Component = ({ target }: { target: EventTarget }) => {
  useEffect(() => {
    const cleanup = target.addEventListener("change", () => {});
    return () => cleanup();
  }, [target]);
  return null;
};`,
  ],
  [
    "does not treat a React Native subscription object as callable cleanup",
    `import { useEffect } from "react";
import { AppState } from "react-native";
export const Component = () => {
  useEffect(() => {
    const subscription = AppState.addEventListener("change", () => {});
    return subscription;
  }, []);
  return null;
};`,
  ],
  [
    "rejects a reassigned listener disposer handle",
    `import NetInfo from "@react-native-community/netinfo";
import { useEffect } from "react";
export const Component = () => {
  useEffect(() => {
    let unsubscribe = NetInfo.addEventListener(() => {});
    unsubscribe = () => {};
    return unsubscribe;
  }, []);
  return null;
};`,
  ],
  [
    "does not call mapped DOM listener return values cleanup",
    `import { useEffect } from "react";
export const Component = ({ targets }: { targets: EventTarget[] }) => {
  useEffect(() => {
    const cleanups = targets.map((target) => target.addEventListener("change", () => {}));
    return () => cleanups.forEach((cleanup) => cleanup());
  }, [targets]);
  return null;
};`,
  ],
  [
    "rejects cleanup of a different disposer collection",
    `import { useEffect } from "react";
export const Component = ({ tabs, previousUnsubscribers }) => {
  useEffect(() => {
    tabs.map((tab) => tab.addListener("tabPress", () => {}));
    return () => previousUnsubscribers.forEach((unsubscribe) => unsubscribe());
  }, [tabs, previousUnsubscribers]);
  return null;
};`,
  ],
  [
    "rejects conditional cleanup within forEach",
    `import { useEffect } from "react";
export const Component = ({ tabs, enabled }) => {
  useEffect(() => {
    const unsubscribers = tabs.map((tab) => tab.addListener("tabPress", () => {}));
    return () => unsubscribers.forEach((unsubscribe) => {
      if (enabled) unsubscribe();
    });
  }, [tabs, enabled]);
  return null;
};`,
  ],
  [
    "rejects non-exhaustive collection iteration",
    `import { useEffect } from "react";
export const Component = ({ tabs }) => {
  useEffect(() => {
    const unsubscribers = tabs.map((tab) => tab.addListener("tabPress", () => {}));
    return () => unsubscribers.some((unsubscribe) => unsubscribe());
  }, [tabs]);
  return null;
};`,
  ],
  [
    "rejects a disposer collection that drops entries",
    `import { useEffect } from "react";
export const Component = ({ tabs }) => {
  useEffect(() => {
    const unsubscribers = tabs.map((tab) => tab.addListener("tabPress", () => {}));
    unsubscribers.pop();
    return () => unsubscribers.forEach((unsubscribe) => unsubscribe());
  }, [tabs]);
  return null;
};`,
  ],
  [
    "rejects a timer helper that can overwrite a live handle",
    `import { useEffect } from "react";
export const Component = () => {
  useEffect(() => {
    let timer = null;
    const arm = () => {
      timer = setTimeout(() => {}, 30000);
    };
    arm();
    arm();
    return () => clearTimeout(timer);
  }, []);
  return null;
};`,
  ],
  [
    "rejects a timer helper invoked by a listener that is not removed",
    `import { useEffect } from "react";
import { AppState } from "react-native";
export const Component = () => {
  useEffect(() => {
    let timer = null;
    const arm = () => {
      if (timer != null) return;
      timer = setTimeout(() => {}, 30000);
    };
    AppState.addEventListener("change", arm);
    return () => clearTimeout(timer);
  }, []);
  return null;
};`,
  ],
  [
    "rejects a timer helper whose reference escapes",
    `import { useEffect } from "react";
export const Component = ({ register }) => {
  useEffect(() => {
    let timer = null;
    const arm = () => {
      if (timer != null) return;
      timer = setTimeout(() => {}, 30000);
    };
    register(arm);
    arm();
    return () => clearTimeout(timer);
  }, [register]);
  return null;
};`,
  ],
  [
    "keeps reporting a timer owned by a sibling effect",
    `import { useEffect, useLayoutEffect, useRef } from "react";
export const Component = ({ videoId }) => {
  const timerRef = useRef(null);
  useLayoutEffect(() => {
    timerRef.current = setTimeout(() => {}, 4000);
  }, [videoId]);
  useEffect(() => () => clearTimeout(timerRef.current), []);
  return null;
};`,
  ],
  [
    "does not treat an imported DOM wrapper as a callable disposer",
    `import { document as importedDocument } from "global-jsdom";
import { useEffect } from "react";
export const Component = () => {
  useEffect(() => {
    const dispose = importedDocument.addEventListener("change", () => {});
    return () => dispose();
  }, []);
  return null;
};`,
  ],
  [
    "does not treat a Node EventEmitter instance as a callable disposer",
    `import { EventEmitter } from "node:events";
import { useEffect } from "react";
export const Component = () => {
  useEffect(() => {
    const emitter = new EventEmitter();
    const dispose = emitter.addListener("change", () => {});
    return () => dispose();
  }, []);
  return null;
};`,
  ],
  [
    "clears a different listener timer ref",
    `import { useEffect, useRef } from "react";
export const Component = () => {
  const timerRef = useRef(null);
  const previousTimerRef = useRef(null);
  useEffect(() => {
    const handleResize = () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => {}, 30000);
    };
    window.addEventListener("resize", handleResize);
    return () => {
      window.removeEventListener("resize", handleResize);
      clearTimeout(previousTimerRef.current);
    };
  }, []);
  return null;
};`,
  ],
  [
    "drops a listener timer before collection cleanup",
    `import { useEffect } from "react";
export const Component = () => {
  useEffect(() => {
    const timers = [];
    const handleResize = () => {
      timers.push(setTimeout(() => {}, 30000));
      timers.pop();
    };
    window.addEventListener("resize", handleResize);
    return () => {
      window.removeEventListener("resize", handleResize);
      timers.forEach(clearTimeout);
    };
  }, []);
  return null;
};`,
  ],
  [
    "leaves the listener that owns a retained timer active",
    `import { useEffect, useRef } from "react";
export const Component = () => {
  const timerRef = useRef(null);
  useEffect(() => {
    const handleResize = () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => {}, 30000);
    };
    window.addEventListener("resize", handleResize);
    return () => clearTimeout(timerRef.current);
  }, []);
  return null;
};`,
  ],
  [
    "allows a listener timer ref to overwrite a live handle",
    `import { useEffect, useRef } from "react";
export const Component = () => {
  const timerRef = useRef(null);
  useEffect(() => {
    const handleResize = () => {
      timerRef.current = setTimeout(() => {}, 30000);
    };
    window.addEventListener("resize", handleResize);
    return () => {
      window.removeEventListener("resize", handleResize);
      clearTimeout(timerRef.current);
    };
  }, []);
  return null;
};`,
  ],
  [
    "conditionally calls a listener timer cleanup helper",
    `import { useEffect, useRef } from "react";
export const Component = ({ shouldRelease }) => {
  const timerRef = useRef(null);
  useEffect(() => {
    const clearTimer = () => {
      if (shouldRelease) clearTimeout(timerRef.current);
    };
    const handleResize = () => {
      clearTimer();
      timerRef.current = setTimeout(() => {}, 30000);
    };
    window.addEventListener("resize", handleResize);
    return () => {
      window.removeEventListener("resize", handleResize);
      clearTimer();
    };
  }, [shouldRelease]);
  return null;
};`,
  ],
  [
    "starts more than one recursive timer chain",
    `import { useEffect } from "react";
export const Component = () => {
  useEffect(() => {
    let timer = null;
    const schedule = () => {
      timer = setTimeout(schedule, 30000);
      timer = setTimeout(schedule, 30000);
    };
    schedule();
    return () => clearTimeout(timer);
  }, []);
  return null;
};`,
  ],
];

const timerAllocationVariants: ReadonlyArray<readonly [string, string, boolean]> = [
  [
    "early-return guard",
    `if (timer != null) return;
      timer = setTimeout(() => {}, 30000);`,
    true,
  ],
  [
    "release-before-replace guard",
    `if (timer != null) clearTimeout(timer);
      timer = setTimeout(() => {}, 30000);`,
    true,
  ],
  [
    "unconditional release before replace",
    `clearTimeout(timer);
      timer = setTimeout(() => {}, 30000);`,
    true,
  ],
  [
    "conditional release before replace",
    `if (condition) clearTimeout(timer);
      timer = setTimeout(() => {}, 30000);`,
    false,
  ],
  ["unprotected replacement", `timer = setTimeout(() => {}, 30000);`, false],
];

const timerInvocationVariants: ReadonlyArray<readonly [string, string, string, boolean]> = [
  ["direct calls", `arm(); arm();`, `clearTimeout(timer);`, true],
  [
    "owned listener calls",
    `const unsubscribe = NetInfo.addEventListener(arm);`,
    `clearTimeout(timer); unsubscribe();`,
    true,
  ],
  ["deferred promise call", `Promise.resolve().then(arm);`, `clearTimeout(timer);`, false],
];

const generatedTimerCases = timerAllocationVariants.flatMap(
  ([allocationName, allocationBody, doesProtectLiveHandle]) =>
    timerInvocationVariants.map(
      ([invocationName, invocationBody, cleanupBody, doesEffectOwnInvocation]): readonly [
        string,
        string,
        boolean,
      ] => [
        `${allocationName} with ${invocationName}`,
        `import NetInfo from "@react-native-community/netinfo";
import { useEffect } from "react";
export const Component = ({ condition }) => {
  useEffect(() => {
    let timer = null;
    const arm = () => {
      ${allocationBody}
    };
    ${invocationBody}
    return () => { ${cleanupBody} };
  }, []);
  return null;
};`,
        doesProtectLiveHandle && doesEffectOwnInvocation,
      ],
    ),
);

const collectionStorageVariants: ReadonlyArray<readonly [string, string, boolean]> = [
  [
    "direct collection",
    `const ownedUnsubscribers = sources.map((source) => source.addListener("change", () => {}));`,
    true,
  ],
  [
    "stable alias",
    `const unsubscribers = sources.map((source) => source.addListener("change", () => {}));
    const ownedUnsubscribers = unsubscribers;`,
    true,
  ],
  [
    "full slice copy",
    `const unsubscribers = sources.map((source) => source.addListener("change", () => {}));
    const ownedUnsubscribers = unsubscribers.slice();`,
    true,
  ],
  [
    "full spread copy",
    `const unsubscribers = sources.map((source) => source.addListener("change", () => {}));
    const ownedUnsubscribers = [...unsubscribers];`,
    true,
  ],
  [
    "Array.from copy",
    `const unsubscribers = sources.map((source) => source.addListener("change", () => {}));
    const ownedUnsubscribers = Array.from(unsubscribers);`,
    true,
  ],
  [
    "empty concat copy",
    `const unsubscribers = sources.map((source) => source.addListener("change", () => {}));
    const ownedUnsubscribers = unsubscribers.concat();`,
    true,
  ],
  [
    "reversed copy",
    `const unsubscribers = sources.map((source) => source.addListener("change", () => {}));
    const ownedUnsubscribers = unsubscribers.toReversed();`,
    true,
  ],
  [
    "sorted copy",
    `const unsubscribers = sources.map((source) => source.addListener("change", () => {}));
    const ownedUnsubscribers = unsubscribers.toSorted();`,
    true,
  ],
  [
    "source mutation after snapshot",
    `const unsubscribers = sources.map((source) => source.addListener("change", () => {}));
    const ownedUnsubscribers = unsubscribers.slice();
    unsubscribers.length = 0;`,
    true,
  ],
  [
    "source escape after snapshot",
    `const unsubscribers = sources.map((source) => source.addListener("change", () => {}));
    const ownedUnsubscribers = unsubscribers.slice();
    register(unsubscribers);`,
    true,
  ],
  [
    "partial slice copy",
    `const unsubscribers = sources.map((source) => source.addListener("change", () => {}));
    const ownedUnsubscribers = unsubscribers.slice(1);`,
    false,
  ],
  [
    "source mutation before snapshot",
    `const unsubscribers = sources.map((source) => source.addListener("change", () => {}));
    unsubscribers.length = 0;
    const ownedUnsubscribers = unsubscribers.slice();`,
    false,
  ],
  [
    "snapshot mutation after copy",
    `const unsubscribers = sources.map((source) => source.addListener("change", () => {}));
    const ownedUnsubscribers = unsubscribers.slice();
    ownedUnsubscribers.length = 0;`,
    false,
  ],
  [
    "source escape before snapshot",
    `const unsubscribers = sources.map((source) => source.addListener("change", () => {}));
    register(unsubscribers);
    const ownedUnsubscribers = unsubscribers.slice();`,
    false,
  ],
  [
    "filtered copy",
    `const unsubscribers = sources.map((source) => source.addListener("change", () => {}));
    const ownedUnsubscribers = unsubscribers.filter(Boolean);`,
    false,
  ],
  [
    "escaped collection",
    `const ownedUnsubscribers = sources.map((source) => source.addListener("change", () => {}));
    register(ownedUnsubscribers);`,
    false,
  ],
];

const collectionCleanupVariants: ReadonlyArray<readonly [string, string, boolean]> = [
  ["forEach", `ownedUnsubscribers.forEach((unsubscribe) => unsubscribe());`, true],
  [
    "for-of with continue after release",
    `for (const unsubscribe of ownedUnsubscribers) {
        unsubscribe();
        if (condition) continue;
      }`,
    true,
  ],
  [
    "for-of with continue before release",
    `for (const unsubscribe of ownedUnsubscribers) {
        if (condition) continue;
        unsubscribe();
      }`,
    false,
  ],
  [
    "for-of with break after release",
    `for (const unsubscribe of ownedUnsubscribers) {
        unsubscribe();
        if (condition) break;
      }`,
    false,
  ],
  [
    "for-of with nested break before release",
    `for (const unsubscribe of ownedUnsubscribers) {
        for (const item of []) {
          if (item) break;
        }
        unsubscribe();
      }`,
    true,
  ],
  [
    "for-of with nested continue before release",
    `for (const unsubscribe of ownedUnsubscribers) {
        for (const item of []) {
          if (item) continue;
        }
        unsubscribe();
      }`,
    true,
  ],
  [
    "for-of with caught throw before release",
    `for (const unsubscribe of ownedUnsubscribers) {
        try {
          if (condition) throw new Error("retry");
        } catch {}
        unsubscribe();
      }`,
    true,
  ],
];

const generatedCollectionCases = collectionStorageVariants.flatMap(
  ([storageName, storageBody, doesStorageRetainEveryEntry]) =>
    collectionCleanupVariants.map(
      ([cleanupName, cleanupBody, doesCleanupVisitEveryEntry]): readonly [
        string,
        string,
        boolean,
      ] => [
        `${storageName} with ${cleanupName}`,
        `import { useEffect } from "react";
export const Component = ({ sources, condition, register }) => {
  useEffect(() => {
    ${storageBody}
    return () => {
      ${cleanupBody}
    };
  }, [sources, condition, register]);
  return null;
};`,
        doesStorageRetainEveryEntry && doesCleanupVisitEveryEntry,
      ],
    ),
);

describe("effect-needs-cleanup issue #1558", () => {
  it.each(validCases)("accepts %s", (_name, source) => {
    const result = runRule(effectNeedsCleanup, source);
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(0);
  });

  it.each(invalidCases)("reports when cleanup %s", (_name, source) => {
    const result = runRule(effectNeedsCleanup, source);
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics.length).toBeGreaterThan(0);
  });

  it.each(generatedTimerCases)(
    "proves generated timer ownership for %s",
    (_name, source, isSafe) => {
      const result = runRule(effectNeedsCleanup, source);
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics.length > 0).toBe(!isSafe);
    },
  );

  it.each(generatedCollectionCases)(
    "proves generated collection ownership for %s",
    (_name, source, isSafe) => {
      const result = runRule(effectNeedsCleanup, source);
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics.length > 0).toBe(!isSafe);
    },
  );
});

describe("intrinsic callback-ref listener cleanup on detach", () => {
  const makeComponent = ({
    options = "{ passive: true }",
    removalOptions = "",
    beforeAttach = "",
    afterAttach = "",
    beforeDetach = "",
    afterDetach = "",
    beforeReset = "",
    reset = "attached.current = null;",
    declaration = "const onScroll = () => {};",
    imports = "",
    callbackParameters = "el",
    beforeBinding = "",
    declarationPrefix = "function Scroller({ rows }) {",
    declarationSuffix = "}",
    afterComponent = "",
    render = "<div ref={bind} />",
  } = {}) => `
    import { useCallback, useRef } from "react";
    ${imports}

    ${declarationPrefix}
      const attached = useRef(null);
      ${beforeBinding}
      ${declaration}
      const bind = useCallback((${callbackParameters}) => {
        if (el) {
          ${beforeAttach}
          attached.current = el;
          el.addEventListener("scroll", onScroll, ${options});
          ${afterAttach}
        } else if (attached.current) {
          ${beforeDetach}
          attached.current.removeEventListener("scroll", onScroll${removalOptions});
          ${beforeReset}
          ${reset}
          ${afterDetach}
        }
      }, [onScroll]);
      return ${render};
    ${declarationSuffix}
    function App() { return <Scroller />; }
    ${afterComponent}
  `;

  it("matches a passive listener through the previous ref receiver", () => {
    const result = runRule(effectNeedsCleanup, makeComponent(), { filename: "src/scroller.tsx" });
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(0);
  });

  const secondListener = {
    declaration: "const onScroll = () => {}; const onWheel = () => {};",
    afterAttach: 'el.addEventListener("wheel", onWheel, true);',
    beforeReset: 'attached.current.removeEventListener("wheel", onWheel, true);',
  };

  const fixedHostAlias = {
    beforeBinding: 'const Host = ("div" as const);',
    render: "<Host ref={bind} />",
  };

  it.each([
    ["clears one paired listener on a fixed host alias", fixedHostAlias, 0],
    [
      "clears two paired listeners on a fixed host alias",
      { ...secondListener, ...fixedHostAlias },
      0,
    ],
    [
      "keeps the warning for a component shadowing an intrinsic alias",
      {
        ...secondListener,
        ...fixedHostAlias,
        imports: 'const Host = "div";',
        beforeBinding: "const Host = chooseHost();",
      },
      1,
    ],
    [
      "keeps the warning for a mutable host",
      { ...secondListener, ...fixedHostAlias, beforeBinding: 'let Host = "div";' },
      1,
    ],
    [
      "keeps the warning for a custom-element string",
      { ...secondListener, ...fixedHostAlias, beforeBinding: 'const Host = "custom-panel";' },
      1,
    ],
    [
      "keeps the warning for a ref override",
      { ...secondListener, ...fixedHostAlias, render: "<Host ref={bind} {...rows} />" },
      1,
    ],
    [
      "keeps the warning for a mismatched capture flag",
      {
        ...secondListener,
        ...fixedHostAlias,
        beforeReset: 'attached.current.removeEventListener("wheel", onWheel, false);',
      },
      1,
    ],
    [
      "keeps the warning for a missing listener release",
      { ...secondListener, ...fixedHostAlias, beforeReset: "" },
      1,
    ],
  ])("%s", (_name, options, diagnosticCount) => {
    const filename = "/authored/native-ref-listener/host-alias.tsx";
    const result = runRule(effectNeedsCleanup, makeComponent(options), {
      filename,
      settings: {
        "react-doctor": {
          reactStateProviderStockFiles: [filename],
          reactStateJsxRuntimeStockFiles: [filename],
        },
      },
    });
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(diagnosticCount);
  });

  it("requires stock JSX evidence even for one paired listener on a fixed host alias", () => {
    const filename = "/authored/native-ref-listener/alternate-renderer/host-alias.tsx";
    const result = runRule(effectNeedsCleanup, makeComponent(fixedHostAlias), {
      filename,
      settings: { "react-doctor": { reactStateJsxRuntimeStockFiles: [] } },
    });
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(1);
  });

  const namedFactoryImport = 'import { createElement } from "react";';
  const moduleFactory = `function makeHost(type, props, ...children) {
    return createElement(type, {...props}, ...children);
  }`;

  it.each([
    ["clears both adjacent pairs", secondListener, 0],
    [
      "clears adjacent pairs alongside an unreferenced private element factory",
      { ...secondListener, imports: namedFactoryImport, afterComponent: moduleFactory },
      0,
    ],
    [
      "keeps the warning when an opaque factory is exported",
      {
        ...secondListener,
        imports: namedFactoryImport,
        afterComponent: moduleFactory + " export { makeHost as render };",
      },
      1,
    ],
    [
      "keeps the warning when an opaque factory is the default export",
      {
        ...secondListener,
        imports: namedFactoryImport,
        afterComponent: "export default " + moduleFactory,
      },
      1,
    ],
    [
      "keeps the warning when an opaque factory is called by an exported renderer",
      {
        ...secondListener,
        imports: namedFactoryImport,
        afterComponent:
          moduleFactory +
          ' export function Parent({ forward }) { return makeHost("section", { onClick: forward }, <Scroller />); }',
      },
      1,
    ],
    [
      "keeps the warning when an opaque local factory escapes through an alias",
      {
        ...secondListener,
        imports: namedFactoryImport,
        afterComponent: moduleFactory + " const alias = makeHost; register(alias);",
      },
      1,
    ],
    [
      "keeps the warning when an opaque local factory is read as a JSX component",
      {
        ...secondListener,
        imports: namedFactoryImport,
        afterComponent:
          moduleFactory.replace("makeHost", "MakeHost") +
          " export function Parent() { return <MakeHost><Scroller /></MakeHost>; }",
      },
      1,
    ],
    [
      "keeps the warning when a custom JSX pragma selects the otherwise private factory",
      {
        ...secondListener,
        imports: "/** @jsx makeHost */\n" + namedFactoryImport,
        afterComponent: moduleFactory,
      },
      1,
    ],
    [
      "clears adjacent pairs with literal sibling props and a passive event handler",
      {
        ...secondListener,
        render:
          '<div ref={bind} className="panel" aria-busy={false} onClick={(event) => event.currentTarget.nodeName} />',
      },
      0,
    ],
    [
      "clears adjacent pairs when a named sibling handler only reads an event scalar",
      {
        ...secondListener,
        beforeBinding:
          "const onClick = (event: { currentTarget: HTMLDivElement }) => event.currentTarget.id;",
        render: '<div ref={bind} data-state="ready" onClick={onClick} />',
      },
      0,
    ],
    [
      "keeps the warning when a JSX sibling replaces the mounted host's remover",
      {
        ...secondListener,
        render:
          "<div ref={bind} onClick={(event) => { event.currentTarget.removeEventListener = () => {}; }} />",
      },
      1,
    ],
    [
      "keeps the warning when a JSX handler writes a cast target with a computed method",
      {
        ...secondListener,
        render:
          '<div ref={bind} onClick={(event) => { const method = "removeEventListener" as const; (event.currentTarget as EventTarget)![method] = () => {}; }} />',
      },
      1,
    ],
    [
      "keeps the warning when an event can deliver the receiver to a caller",
      {
        ...secondListener,
        render: "<div ref={bind} onClick={(event) => rows(event.currentTarget)} />",
      },
      1,
    ],
    [
      "keeps the warning when a same-module ancestor event can replace the remover",
      {
        ...secondListener,
        afterComponent:
          "function Parent() { return <main onClick={(event) => { event.target.removeEventListener = () => {}; }}><Scroller /></main>; }",
      },
      1,
    ],
    [
      "keeps the warning when a custom element's lowercase handler delivers the receiver",
      {
        ...secondListener,
        afterComponent:
          "export function Parent({ forward }) { return <x-surface onclick={(event) => forward(event.target)}><Scroller /></x-surface>; }",
      },
      1,
    ],
    [
      "clears adjacent pairs with a passive custom-element lowercase handler",
      {
        ...secondListener,
        afterComponent:
          "function Parent() { return <x-surface onclick={(event) => event.type}><Scroller /></x-surface>; }",
      },
      0,
    ],
    [
      "clears adjacent pairs when a standard host ignores a lowercase handler",
      {
        ...secondListener,
        afterComponent:
          "export function Parent({ forward }) { return <section onclick={(event) => forward(event.target)}><Scroller /></section>; }",
      },
      0,
    ],
    [
      "keeps the warning when a same-module ancestor has opaque spread handlers",
      {
        ...secondListener,
        afterComponent: "function Parent(props) { return <main {...props}><Scroller /></main>; }",
      },
      1,
    ],
    [
      "keeps the warning when an ancestor delivers a native node to an opaque ref",
      {
        ...secondListener,
        afterComponent:
          "export function Parent({ forward }) { return <section ref={forward}><Scroller /></section>; }",
      },
      1,
    ],
    [
      "clears adjacent pairs with a null ancestor ref",
      {
        ...secondListener,
        afterComponent: "function Parent() { return <section ref={null}><Scroller /></section>; }",
      },
      0,
    ],
    [
      "keeps the warning for an opaque event handler in named createElement",
      {
        ...secondListener,
        imports: 'import { createElement as element } from "react";',
        afterComponent:
          'export function Parent({ forward }) { return element("section", { onClick: forward }, <Scroller />); }',
      },
      1,
    ],
    [
      "keeps the warning for a lowercase custom event in named createElement",
      {
        ...secondListener,
        imports: 'import { createElement as element } from "react";',
        afterComponent:
          'export function Parent({ forward }) { return element("x-surface", { onclick: (event) => forward(event.target) }, <Scroller />); }',
      },
      1,
    ],
    [
      "clears adjacent pairs when a standard createElement host ignores a lowercase handler",
      {
        ...secondListener,
        imports: 'import { createElement as element } from "react";',
        afterComponent:
          'export function Parent({ forward }) { return element("section", { onclick: (event) => forward(event.target) }, <Scroller />); }',
      },
      0,
    ],
    [
      "clears adjacent pairs with a direct stock createElement consumer",
      {
        ...secondListener,
        imports: 'import { createElement } from "react";',
        afterComponent: "function Parent() { return createElement(Scroller, { rows: 0 }); }",
      },
      0,
    ],
    [
      "keeps the warning when a legacy React factory can deliver an opaque native ref",
      {
        ...secondListener,
        imports: 'import { createFactory as factory } from "react";',
        afterComponent:
          'export function Parent({ forward }) { const section = factory("section"); return section({ref: forward}, <Scroller />); }',
      },
      1,
    ],
    ["supports a detach branch without a reset", { ...secondListener, reset: "" }, 0],
    [
      "admits passive lexical reads with unused event parameters",
      {
        ...secondListener,
        declaration:
          "const onScroll = (event) => rows; const onWheel = function (event) { return rows; };",
      },
      0,
    ],
    [
      "keeps warnings when a handler replaces the mounted host's remover",
      {
        ...secondListener,
        declaration:
          "const onScroll = (event) => { event.currentTarget.removeEventListener = () => {}; }; const onWheel = () => {};",
      },
      1,
    ],
    [
      "keeps warnings when a handler accesses the listener receiver through this",
      {
        ...secondListener,
        declaration:
          "const onScroll = function () { this.removeEventListener = () => {}; }; const onWheel = () => {};",
      },
      1,
    ],
    [
      "keeps warnings when another listener calls opaque code",
      {
        ...secondListener,
        declaration: "const onScroll = () => {}; const onWheel = () => informConsumer();",
      },
      1,
    ],
    [
      "keeps warnings when event binding executes a parameter expression",
      {
        ...secondListener,
        declaration: "const onScroll = ({ [readKey()]: target }) => {}; const onWheel = () => {};",
      },
      1,
    ],
    ["keeps the unpaired listener", { ...secondListener, beforeReset: "" }, 1],
    [
      "keeps the listener with a different capture",
      {
        ...secondListener,
        beforeReset: 'attached.current.removeEventListener("wheel", onWheel, false);',
      },
      1,
    ],
    [
      "keeps the warning after an opaque cleanup argument",
      {
        ...secondListener,
        beforeDetach: 'attached.current.removeEventListener("wheel", onWheel, capture());',
      },
      1,
    ],
    [
      "keeps warnings when a sibling registration can interrupt attachment",
      {
        ...secondListener,
        declaration: "const onScroll = () => {}; const onWheel = getListener();",
      },
      1,
    ],
    [
      "keeps warnings for an arbitrary call between removals",
      { ...secondListener, beforeReset: `checkReady(); ${secondListener.beforeReset}` },
      1,
    ],
    [
      "keeps warnings when a sibling uses another receiver",
      {
        ...secondListener,
        beforeReset: 'another.removeEventListener("wheel", onWheel, true);',
      },
      1,
    ],
    [
      "keeps warnings for an escaped receiver",
      { ...secondListener, beforeAttach: "remember(el);" },
      1,
    ],
    [
      "keeps warnings for a custom host",
      { ...secondListener, render: "<Wrapper ref={bind} />" },
      1,
    ],
  ])("%s", (_name, options, diagnosticCount) => {
    const filename = "/authored/native-ref-listener/scroller.tsx";
    const result = runRule(effectNeedsCleanup, makeComponent(options), {
      filename,
      settings: {
        "react-doctor": {
          reactStateProviderStockFiles: [filename],
          reactStateJsxRuntimeStockFiles: [filename],
        },
      },
    });
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(diagnosticCount);
  });

  it.each([
    ["capture mismatch", { options: "{ passive: true, capture: true }" }],
    ["receiver overwrite", { afterAttach: "attached.current = document.body;" }],
    ["ref escape", { afterAttach: "escape(attached);" }],
    ["cleanup bypass", { beforeDetach: "if (skipRemoval()) return;" }],
    ["receiver reset before removal", { beforeDetach: "attached.current = null;" }],
    ["cleanup returned from attachment", { afterAttach: "return () => {};" }],
    [
      "mutable handler",
      { declaration: "let onScroll = () => {};", afterAttach: "onScroll = () => {};" },
    ],
    [
      "a live imported handler",
      { declaration: "", imports: 'import { onScroll } from "./handlers";' },
    ],
    [
      "a handler created separately for each ref call",
      { declaration: "", callbackParameters: "el, onScroll = () => {}" },
    ],
    [
      "a reused element returned from a direct component call",
      {
        afterComponent:
          "function Parent() { const child = Scroller({}); return <>{child}{child}</>; }",
      },
    ],
    ["an externally callable component", { afterComponent: "export { Scroller };" }],
    [
      "a wrapper that repeats the rendered value",
      {
        imports:
          "function wrap(render) { return () => { const view = render({}); return <>{view}{view}</>; }; }",
        declarationPrefix: "const Scroller = wrap(({ rows }) => {",
        declarationSuffix: "});",
      },
    ],
    ["a substituted JSX factory", { imports: "/** @jsx custom */" }],
    ["a replaced remover", { afterAttach: "el.removeEventListener = () => {};" }],
    ["an alias to the retained receiver", { beforeBinding: "remember(attached.current);" }],
    [
      "registration options with a getter",
      { options: "{ get passive() { el.removeEventListener = () => {}; return true; } }" },
    ],
    ["cleanup options that may throw", { removalOptions: ", verifyReady() ? false : false" }],
    ["arguments that may throw before cleanup", { removalOptions: ", false, verifyReady()" }],
    [
      "a capture value that changes between calls",
      {
        imports: "let capture = false;",
        declaration: "const onScroll = () => { capture = !capture; };",
        options: "{ capture }",
        removalOptions: ", { capture }",
      },
    ],
    [
      "an internal recursive call to a named function expression",
      {
        declarationPrefix: "const Scroller = function Render({ rows }) {",
        declarationSuffix: "};",
        beforeBinding: "if (rows) { const view = Render({}); return <>{view}{view}</>; }",
      },
    ],
    ["custom ref forwarding", { render: "<CustomScroller ref={bind} />" }],
    ["repeatable ref use", { render: "rows.map(() => <div ref={bind} />)" }],
    ["shared ref use", { render: "<><div ref={bind}/><div ref={bind}/></>" }],
  ])("still reports %s", (_name, options) => {
    const result = runRule(effectNeedsCleanup, makeComponent(options), {
      filename: "src/scroller.tsx",
    });
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(1);
  });
});

describe("single-use file readers", () => {
  const makeCase = ({
    prelude = "",
    callback = "() => setPreview(handle.result)",
    read = "handle.readAsDataURL(input);",
    afterRead = "",
    extraStart = "",
  } = {}) => `
    import { useEffect, useState } from "react";
    ${prelude}
    export function FilePreview({ file }) {
      const [preview, setPreview] = useState(null);
      const readPreview = (input) => {
        const handle = new FileReader();
        handle.addEventListener("load", ${callback});
        ${read}
        ${afterRead}
      };
      const onChoose = () => readPreview(file);
      ${extraStart}
      return <button onClick={onChoose}>{preview}</button>;
    }
  `;

  it("recognizes the completion listener of a private reader started from a DOM event", () => {
    const { parseErrors, diagnostics } = runRule(effectNeedsCleanup, makeCase(), {
      filename: "src/file-preview.tsx",
    });
    expect(parseErrors).toEqual([]);
    expect(diagnostics).toHaveLength(0);
  });

  it.each([
    ["the returned reader", { afterRead: "return handle;" }],
    ["a retained reader", { afterRead: "keepReader(handle);" }],
    ["an event target passed to another function", { callback: "(event) => report(event.target)" }],
    ["a read restarted by its callback", { callback: "() => handle.readAsDataURL(input)" }],
    ["a missing read", { read: "" }],
    ["multiple reads of the same reader", { afterRead: "handle.readAsText(input);" }],
    ["a shadowed constructor", { prelude: "const FileReader = createTestReader();" }],
    ["a replacement constructor", { prelude: "window.FileReader = createTestReader();" }],
    [
      "a change to the inherited listener method",
      { prelude: "EventTarget.prototype.addEventListener = register;" },
    ],
    ["a direct effect start", { extraStart: "useEffect(() => { readPreview(file); }, [file]);" }],
    ["a delegated effect start", { extraStart: "useEffect(() => { onChoose(); }, [file]);" }],
    ["a direct render start", { extraStart: "onChoose();" }],
    ["a handler passed to an unknown function", { extraStart: "sendHandler(onChoose);" }],
    ["an explicit JSX factory", { prelude: "/** @jsx custom */" }],
  ])("still reports %s", (_name, amendments) => {
    const { parseErrors, diagnostics } = runRule(effectNeedsCleanup, makeCase(amendments), {
      filename: "src/file-preview.tsx",
    });
    expect(parseErrors).toEqual([]);
    expect(diagnostics).toHaveLength(1);
  });
});
