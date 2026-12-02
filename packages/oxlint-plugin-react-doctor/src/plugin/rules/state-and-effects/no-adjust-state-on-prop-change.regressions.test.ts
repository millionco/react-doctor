import { describe, expect, it } from "vite-plus/test";
import { runRule } from "../../../test-utils/run-rule.js";
import { noAdjustStateOnPropChange } from "./no-adjust-state-on-prop-change.js";

describe("no-adjust-state-on-prop-change — regressions", () => {
  it.each([
    ["React local state", 'import { useEffect, useState } from "react";', "useState", "enabled", 0],
    [
      "Preact local state",
      'import { useEffect, useState } from "preact/hooks";',
      "useState",
      "enabled",
      0,
    ],
    [
      "Preact aliased state",
      'import { useEffect, useState, useState as useLocalState } from "preact/hooks";',
      "useLocalState",
      "enabled",
      0,
    ],
    [
      "Preact compat local state",
      'import { useEffect, useState } from "preact/compat";',
      "useState",
      "enabled",
      0,
    ],
    [
      "Preact state with a separate prop dependency",
      'import { useEffect, useState } from "preact/hooks";',
      "useState",
      "enabled, available",
      1,
    ],
    [
      "unrelated state provider",
      'import { useEffect } from "preact/hooks"; import { useState } from "renderer-shim";',
      "useState",
      "enabled",
      1,
    ],
  ])("tracks prop origin for %s", (_description, imports, initializer, dependencies, expected) => {
    const result = runRule(
      noAdjustStateOnPropChange,
      `${imports}
      function Panel({ available }) {
        const [enabled, setEnabled] = ${initializer}(available);
        const [ready, setReady] = useState(false);
        useEffect(() => {
          if (enabled) setReady(true);
        }, [${dependencies}]);
        return <button onClick={() => setEnabled(!enabled)}>{String(ready)}</button>;
      }`,
      { forceJsx: true },
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(expected);
  });

  it.each([
    ["reassigned local binding", "let [enabled] = useLocalState(available); enabled = available;"],
    [
      "mutated tuple before destructuring",
      "const tuple = useLocalState(available); tuple[0] = available; const [enabled] = tuple;",
    ],
  ])("reports a prop-driven update with a %s", (_description, stateSetup) => {
    const result = runRule(
      noAdjustStateOnPropChange,
      `import { useEffect, useState, useState as useLocalState } from "preact/hooks";
      function Panel({ available }) {
        ${stateSetup}
        const [ready, setReady] = useState(false);
        useEffect(() => {
          if (enabled) setReady(true);
        }, [enabled]);
        return <span>{String(ready)}</span>;
      }`,
      { forceJsx: true },
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(1);
  });

  it.each([
    ["nested state field", "options.selected", 1],
    ["whole state object", "options", 0],
  ])("tracks the identity of the %s", (_description, dependency, expected) => {
    const result = runRule(
      noAdjustStateOnPropChange,
      `import { useEffect, useState } from "preact/hooks";
      function Panel({ available }) {
        const [options] = useState({ selected: available });
        options.selected = available;
        const [ready, setReady] = useState(false);
        useEffect(() => {
          if (options.selected) setReady(true);
        }, [${dependency}]);
        return <span>{String(ready)}</span>;
      }`,
      { forceJsx: true },
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(expected);
  });

  describe("deferred event marker resets", () => {
    const setup = 'const phases = { ready: "ready", idle: "idle" };';
    const idle = '{ phase: phases.idle, label: "", count: -1 }';
    const directReset = `setTimeout(() => setEvent(${idle}), 0);`;
    const queuedReset = `setTimeout(() => {
      setEvent(previous => {
        if (previous.phase === phases.ready) return ${idle};
        return previous;
      });
    }, 0);`;
    const snapshot = "setMessage(`Item saved: ${event.label}`);";

    const runMarkerEffect = (
      timer: string,
      write = snapshot,
      intervening = "",
      extraSetup = "",
      markerDeclaration = "const",
      renderStatus = '<div role="status" aria-live="polite">{message}</div>',
    ) =>
      runRule(
        noAdjustStateOnPropChange,
        `import { useEffect, useState } from "react";
        function StatusPanel({ label, paused }) {
          ${setup}
          ${markerDeclaration} [event, setEvent] = useState(${idle});
          const [message, setMessage] = useState("");
          const [highlight, setHighlight] = useState(false);
          ${extraSetup}
          useEffect(() => {
            if (event.phase === phases.ready) {
              ${write}
              ${intervening}
              ${timer}
            }
          }, [event, label, paused]);
          return <>
            <button onClick={() => setEvent({ phase: phases.ready, label, count: 0 })}>{highlight}</button>
            ${renderStatus}
          </>;
        }`,
      );

    it.each([directReset, queuedReset])(
      "keeps the event-derived message with its deferred marker reset",
      (timer) => {
        const result = runMarkerEffect(timer, snapshot, "if (paused) publish();");
        expect(result.parseErrors).toEqual([]);
        expect(result.diagnostics).toEqual([]);
      },
    );

    it.each([
      ["an unrelated timer", "setTimeout(() => setHighlight(false), 0);", snapshot, "", ""],
      ["a constant write", directReset, 'setMessage("waiting");', "", ""],
      ["a conditional timer", `if (paused) { ${directReset} }`, snapshot, "", ""],
      ["a bypassed timer", directReset, snapshot, "if (paused) return;", ""],
      [
        "an explicit throw before the timer",
        directReset,
        snapshot,
        "if (paused) throw Error();",
        "",
      ],
      [
        "an unrelated callback",
        directReset,
        snapshot,
        "",
        "const setTimeout = (callback) => callback();",
      ],
      [
        "the active value again",
        directReset.replace("phases.idle", "phases.ready"),
        snapshot,
        "",
        "",
      ],
      [
        "a mismatched updater guard",
        queuedReset.replace("phases.ready", "phases.idle"),
        snapshot,
        "",
        "",
      ],
      [
        "a changed phase constant",
        directReset,
        snapshot,
        "",
        "if (paused) phases.idle = phases.ready;",
      ],
      ["an escaped phase lookup", directReset, snapshot, "", "remember(phases);"],
      [
        "a reassigned global timer",
        directReset,
        snapshot,
        "",
        "({ schedule: globalThis.setTimeout } = fakeScheduler);",
      ],
      [
        "a reassigned timer through a global alias",
        directReset,
        snapshot,
        "",
        "let host = globalThis; host.setTimeout = replaceScheduler();",
      ],
      ["an optional timer", directReset.replace("setTimeout(", "setTimeout?.("), snapshot, "", ""],
    ])("keeps the warning for %s", (_, timer, write, intervening, extraSetup) => {
      const result = runMarkerEffect(timer, write, intervening, extraSetup);
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics).toHaveLength(1);
    });
    it("follows a local wrapper that forwards the message to a live region", () => {
      const result = runMarkerEffect(
        queuedReset,
        snapshot,
        "",
        'const Announcer = ({ text }) => <span role="status" aria-live="assertive">{text}</span>;',
        "const",
        "{message && <Announcer text={message} />}",
      );
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics).toEqual([]);
    });

    it.each([
      "<output>{message}</output>",
      '<section hidden><div role="status" aria-live="polite">{message}</div></section>',
      '<div role="status" aria-live="polite" style={{ display: "none" }}>{message}</div>',
      '<section>{false && <div role="status" aria-live="polite">{message}</div>}</section>',
      '<div role="status" aria-live="off">{message}</div>',
      '<div role="status" aria-live="polite" aria-hidden="true">{message}</div>',
      '<div role="status" aria-live="polite" {...other}>{message}</div>',
      '<><div role="status" aria-live="polite">{message}</div><output>{message}</output></>',
    ])("retains the warning for an unqualified output %s", (renderStatus) => {
      const result = runMarkerEffect(queuedReset, snapshot, "", "", "const", renderStatus);
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics).toHaveLength(1);
    });

    it("keeps the warning when an ancestor has a known hiding style", () => {
      const result = runMarkerEffect(
        directReset,
        snapshot,
        "",
        'const hiddenStyle = { display: "none" };',
        "const",
        '<section style={hiddenStyle}><div role="status" aria-live="polite">{message}</div></section>',
      );
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics).toHaveLength(1);
    });

    it("keeps the warning for an unused live region expression", () => {
      const result = runMarkerEffect(
        directReset,
        snapshot,
        "",
        'const unused = <div role="status" aria-live="polite">{message}</div>;',
        "const",
        "<output />",
      );
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics).toHaveLength(1);
    });

    it("retains the warning when the marker setter can be replaced", () => {
      const result = runMarkerEffect(
        directReset,
        snapshot,
        "",
        "const activate = setEvent; setEvent = replaceSetter(activate);",
        "let",
      );
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics).toHaveLength(1);
    });
  });
  it("ships at warn severity, matching the derived-state family", () => {
    expect(noAdjustStateOnPropChange.severity).toBe("warn");
    expect(noAdjustStateOnPropChange.recommendation).toContain(
      "Avoid tracking the previous prop in more state",
    );
  });

  it("leaves the exact Brainly guarded prop mirror outside this effect rule", () => {
    const result = runRule(
      noAdjustStateOnPropChange,
      `function RadioGroup({ value }) {
        const [selectedValue, setSelectedValue] = useState(value ?? null);
        const [prevValue, setPrevValue] = useState(value);
        if (value !== prevValue) {
          setPrevValue(value);
          setSelectedValue(value ?? null);
        }
        return selectedValue;
      }`,
    );

    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toEqual([]);
  });

  it("leaves a guarded previous-render trend tracker outside this effect rule", () => {
    const result = runRule(
      noAdjustStateOnPropChange,
      `function Counter({ count }) {
        const [previousCount, setPreviousCount] = useState(count);
        const [trend, setTrend] = useState(null);
        if (count !== previousCount) {
          setPreviousCount(count);
          setTrend(count > previousCount ? "increasing" : "decreasing");
        }
        return trend;
      }`,
    );

    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toEqual([]);
  });

  it("reports constant transition flags unrelated to a setTimeout sibling", () => {
    const result = runRule(
      noAdjustStateOnPropChange,
      `function FloatingSheet({ isOpen }) {
        const [isClosing, setIsClosing] = useState(false);
        const [isAnimating, setIsAnimating] = useState(false);
        const [height, setHeight] = useState(0);
        useEffect(() => {
          if (isOpen) {
            setIsClosing(false);
            setIsAnimating(true);
            setHeight(0);
            setTimeout(() => setIsAnimating(false), 300);
          }
        }, [isOpen]);
        return null;
      }`,
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(2);
  });

  it("stays silent on a literal reset with cleanup", () => {
    const result = runRule(
      noAdjustStateOnPropChange,
      `function List({ items }) {
        const [selection, setSelection] = useState();
        useEffect(() => {
          setSelection(null);
          return () => setSelection(undefined);
        }, [items]);
      }`,
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toEqual([]);
  });

  it("stays silent on synchronous resets beside subscription setup", () => {
    const result = runRule(
      noAdjustStateOnPropChange,
      `function Feed({ source }) {
        const [selection, setSelection] = useState(null);
        useEffect(() => {
          setSelection(null);
          source.subscribe(() => refresh());
          window.addEventListener("focus", refresh);
          source.events.on("change", refresh);
        }, [source]);
        return selection;
      }`,
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toEqual([]);
  });

  it("stays silent on a synchronous reset beside observer registration", () => {
    const result = runRule(
      noAdjustStateOnPropChange,
      `function Feed({ source }) {
        const [selection, setSelection] = useState(null);
        useEffect(() => {
          setSelection(null);
          const observer = new ResizeObserver(() => refresh());
          observer.observe(source);
        }, [source]);
        return selection;
      }`,
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toEqual([]);
  });

  it("stays silent on a synchronous reset beside a member-style HTTP request", () => {
    const result = runRule(
      noAdjustStateOnPropChange,
      `function Search({ query }) {
        const [selection, setSelection] = useState(null);
        useEffect(() => {
          setSelection(null);
          void axios.get("/search", { params: { query } });
        }, [query]);
        return selection;
      }`,
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toEqual([]);
  });

  it("still reports a synchronous reset beside an unrelated get method", () => {
    const result = runRule(
      noAdjustStateOnPropChange,
      `function Selection({ itemId, cache }) {
        const [selection, setSelection] = useState(null);
        useEffect(() => {
          setSelection(null);
          cache.get(itemId);
        }, [itemId, cache]);
        return selection;
      }`,
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(1);
  });

  it("still reports when external work only exists in an uninvoked nested function", () => {
    const result = runRule(
      noAdjustStateOnPropChange,
      `function Selection({ itemId, source }) {
        const [selection, setSelection] = useState(null);
        useEffect(() => {
          setSelection(null);
          const subscribeLater = () => source.subscribe(refresh);
        }, [itemId, source]);
        return selection;
      }`,
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(1);
  });

  it("reports a reset keyed by a prop unrelated to a nested subscription helper", () => {
    const result = runRule(
      noAdjustStateOnPropChange,
      `function Selection({ itemId, source }) {
        const [selection, setSelection] = useState(null);
        useEffect(() => {
          setSelection(null);
          const subscribe = () => source.subscribe(refresh);
          subscribe();
        }, [itemId, source]);
        return selection;
      }`,
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(1);
  });

  it("reports a literal reset beside a timer callback for other state", () => {
    const result = runRule(
      noAdjustStateOnPropChange,
      `function List({ items }) {
        const [selection, setSelection] = useState();
        const [flash, setFlash] = useState(false);
        useEffect(() => {
          setSelection(null);
          setTimeout(() => setFlash(true), 100);
        }, [items]);
      }`,
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(1);
  });

  it("reports the published prop-keyed constant reset", () => {
    const result = runRule(
      noAdjustStateOnPropChange,
      `function List({ items }) {
        const [selection, setSelection] = useState();
        useEffect(() => {
          setSelection(null);
        }, [items]);
      }`,
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(1);
  });

  it("stays silent on an opaque hook result member read", () => {
    const result = runRule(
      noAdjustStateOnPropChange,
      `function Table({ pageSize }) {
        const pagination = usePaginationStore();
        const [page, setPage] = useState(1);
        useEffect(() => {
          setPage(pagination.current);
        }, [pageSize]);
        return null;
      }`,
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toEqual([]);
  });

  it("stays silent on the async fetch signature (.then flow) with a sync setLoading toggle", () => {
    const result = runRule(
      noAdjustStateOnPropChange,
      `function Results({ query }) {
        const [loading, setLoading] = useState(false);
        const [data, setData] = useState(null);
        useEffect(() => {
          setLoading(true);
          fetchResults(query).then((result) => {
            setData(result);
            setLoading(false);
          });
        }, [query]);
        return null;
      }`,
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toEqual([]);
  });

  it("stays silent on the async fetch signature (await in an async IIFE)", () => {
    const result = runRule(
      noAdjustStateOnPropChange,
      `function Results({ query }) {
        const [loading, setLoading] = useState(false);
        const [data, setData] = useState(null);
        useEffect(() => {
          setLoading(true);
          (async () => {
            const result = await fetchResults(query);
            setData(result);
            setLoading(false);
          })();
        }, [query]);
        return null;
      }`,
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toEqual([]);
  });

  it("stays silent on a DOM measurement re-triggered by a prop", () => {
    const result = runRule(
      noAdjustStateOnPropChange,
      `function Box({ visible }) {
        const ref = useRef(null);
        const [mobile, setMobile] = useState(false);
        useEffect(() => {
          if (ref.current) setMobile(ref.current.offsetWidth < 600);
        }, [visible]);
        return null;
      }`,
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toEqual([]);
  });

  it("stays silent when the measurement is stored in a local before the setter (nexu-io AvatarMenu)", () => {
    const result = runRule(
      noAdjustStateOnPropChange,
      `function AvatarMenu({ open }) {
        const anchorRef = useRef(null);
        const [popoverStyle, setPopoverStyle] = useState(null);
        useEffect(() => {
          const updatePosition = () => {
            const node = anchorRef.current;
            if (!node) return;
            const rect = node.getBoundingClientRect();
            const top = rect.bottom + 8;
            const available = Math.max(160, window.innerHeight - top - 12);
            setPopoverStyle({ position: "fixed", top, maxHeight: Math.min(520, available) });
          };
          updatePosition();
          window.addEventListener("resize", updatePosition);
          return () => window.removeEventListener("resize", updatePosition);
        }, [open]);
        return null;
      }`,
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toEqual([]);
  });

  it("stays silent when prop-driven state accompanies scrolling a highlighted row into view", () => {
    const result = runRule(
      noAdjustStateOnPropChange,
      `import { useEffect, useRef, useState } from "react";
      function ActivityRow({ highlighted }) {
        const [isExpanded, setIsExpanded] = useState(false);
        const rowRef = useRef<HTMLDivElement>(null);
        useEffect(() => {
          if (highlighted && rowRef.current) {
            rowRef.current.scrollIntoView({ behavior: "smooth", block: "center" });
            setIsExpanded(true);
          }
        }, [highlighted]);
        return null;
      }`,
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toEqual([]);
  });

  it("stays silent when a prop change synchronizes state with measured element height", () => {
    const result = runRule(
      noAdjustStateOnPropChange,
      `import { useEffect, useRef, useState } from "react";
      function AnimatedCollapsible({ children, collapsed }) {
        const sectionRef = useRef<HTMLHeadingElement>(null);
        const [height, setHeight] = useState(collapsed ? 0 : undefined);
        useEffect(() => {
          if (!collapsed) {
            if (sectionRef.current) {
              setHeight(sectionRef.current.getBoundingClientRect().height);
            }
          } else {
            setHeight(0);
          }
        }, [collapsed, children]);
        return null;
      }`,
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toEqual([]);
  });

  it("stays silent on the initial-sync call of a subscription effect (appflowy awareness selector)", () => {
    const result = runRule(
      noAdjustStateOnPropChange,
      `function useAwarenessUsers({ awareness }) {
        const [users, setUsers] = useState([]);
        useEffect(() => {
          const renderUsers = () => {
            setUsers(collectStates(awareness));
          };
          awareness.on("change", renderUsers);
          renderUsers();
          return () => awareness.off("change", renderUsers);
        }, [awareness]);
        return users;
      }`,
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toEqual([]);
  });

  it("stays silent on the reset branch of a scroll-subscription effect (cloudscape use-token-mode)", () => {
    const result = runRule(
      noAdjustStateOnPropChange,
      `function Tokens({ items }) {
        const [triggerVisible, setTriggerVisible] = useState(true);
        useEffect(() => {
          setTriggerVisible(true);
          const onScroll = () => {
            setTriggerVisible(computeVisibility());
          };
          window.addEventListener("scroll", onScroll, true);
          return () => window.removeEventListener("scroll", onScroll, true);
        }, [items]);
        return null;
      }`,
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toEqual([]);
  });

  it("stays silent on a module-constant reset inside an async fetch effect (psysonic useShareQueuePreview)", () => {
    const result = runRule(
      noAdjustStateOnPropChange,
      `const IDLE = { status: "idle" };
      function useShareQueuePreview({ open, payload }) {
        const [state, setState] = useState(IDLE);
        useEffect(() => {
          if (!open || !payload) {
            setState(IDLE);
            return;
          }
          let cancelled = false;
          setState({ status: "loading" });
          resolvePayload(payload).then((result) => {
            if (!cancelled) setState({ status: "ok", songs: result.songs });
          });
          return () => {
            cancelled = true;
          };
        }, [open, payload]);
        return state;
      }`,
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toEqual([]);
  });

  it("stays silent on a literal-merge functional updater beside an async setter (loading toggle)", () => {
    const result = runRule(
      noAdjustStateOnPropChange,
      `function Results({ query }) {
        const [response, setResponse] = useState({ loading: false, items: [] });
        useEffect(() => {
          setResponse((prev) => ({ ...prev, loading: true, error: false }));
          fetchItems(query).then((items) => {
            setResponse({ loading: false, items });
          });
        }, [query]);
        return null;
      }`,
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toEqual([]);
  });

  it("reports an immutable module-constant reset with no external work", () => {
    const result = runRule(
      noAdjustStateOnPropChange,
      `const EMPTY = { items: [] };
      function List({ source }) {
        const [bucket, setBucket] = useState(EMPTY);
        useEffect(() => {
          setBucket(EMPTY);
        }, [source]);
        return null;
      }`,
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(1);
  });

  it("reports a prop-keyed constant reset inside memo and forwardRef", () => {
    const result = runRule(
      noAdjustStateOnPropChange,
      `const VideoBlock = memo(forwardRef(({ url }, ref) => {
        const [error, setError] = useState(undefined);
        useEffect(() => {
          setError(undefined);
        }, [url]);
        return null;
      }));`,
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(1);
  });

  it("stays silent on a timer-driven two-phase transition", () => {
    const result = runRule(
      noAdjustStateOnPropChange,
      `function Sheet({ isOpen }) {
        const [isAnimating, setIsAnimating] = useState(false);
        useEffect(() => {
          setIsAnimating(true);
          const timer = setTimeout(() => setIsAnimating(false), 300);
          return () => clearTimeout(timer);
        }, [isOpen]);
        return null;
      }`,
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toEqual([]);
  });

  describe("delta audit vs 0.7.1", () => {
    it("stays silent on an object-URL lifecycle effect with revoke cleanup (mezzanine UploadPictureCard)", () => {
      const result = runRule(
        noAdjustStateOnPropChange,
        `const UploadPictureCard = forwardRef(function UploadPictureCard({ file, url, isImage }, ref) {
          const [imageUrl, setImageUrl] = useState('');
          useEffect(() => {
            if (url && isImage) {
              setImageUrl(url);
              return undefined;
            }
            if (file && isImage) {
              try {
                const blobUrl = URL.createObjectURL(file);
                setImageUrl(blobUrl);
                return () => {
                  URL.revokeObjectURL(blobUrl);
                };
              } catch (error) {
                setImageUrl('');
              }
            } else {
              setImageUrl('');
            }
            return undefined;
          }, [file, url, isImage]);
          return null;
        });`,
      );
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics).toEqual([]);
    });

    it("stays silent on a batch object-URL preview map with revoke cleanup (open-design HomeHero)", () => {
      const result = runRule(
        noAdjustStateOnPropChange,
        `function HomeHero({ stagedFiles }) {
          const [stagedFilePreviewUrls, setStagedFilePreviewUrls] = useState(new Map());
          useEffect(() => {
            const urls = new Map();
            stagedFiles.forEach((file, index) => {
              if (isImageFile(file)) urls.set(homeFileKey(file, index), URL.createObjectURL(file));
            });
            setStagedFilePreviewUrls(urls);
            return () => {
              urls.forEach((url) => URL.revokeObjectURL(url));
            };
          }, [stagedFiles]);
          return null;
        }`,
      );
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics).toEqual([]);
    });

    it("stays silent on a readiness latch whose deps are local state seeded from a prop (mezzanine CropperElement)", () => {
      const result = runRule(
        noAdjustStateOnPropChange,
        `const CropperElement = forwardRef(function CropperElement({ initialCropArea, src }, ref) {
          const [cropArea, setCropArea] = useState(initialCropArea || null);
          const [imageLoaded, setImageLoaded] = useState(false);
          const [initReady, setInitReady] = useState(false);
          const lastCanvasSizeRef = useRef(null);
          useEffect(() => {
            if (!imageLoaded || !cropArea) return;
            if (!lastCanvasSizeRef.current) return;
            setInitReady(true);
          }, [cropArea, imageLoaded]);
          return null;
        });`,
      );
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics).toEqual([]);
    });

    it("stays silent on async loading lifecycle behind a scheduler wrapper with cancellation cleanup (freecut compound-clip-waveform)", () => {
      const result = runRule(
        noAdjustStateOnPropChange,
        `function CompoundClipWaveform({ isVisible, mediaIds, sourceDuration }) {
          const [waveformsByMediaId, setWaveformsByMediaId] = useState(new Map());
          const [isLoading, setIsLoading] = useState(false);
          const [hasError, setHasError] = useState(false);
          const requestTokenRef = useRef(0);
          useEffect(() => {
            requestTokenRef.current += 1;
            const requestToken = requestTokenRef.current;
            if (!isVisible || mediaIds.length === 0) {
              setWaveformsByMediaId(new Map());
              setIsLoading(false);
              setHasError(false);
              return;
            }
            let cancelled = false;
            setIsLoading(true);
            setHasError(false);
            const cancelScheduledStart = schedulePreviewWork(() => {
              void Promise.allSettled(
                mediaIds.map(async (mediaId) => {
                  const blobUrl = await resolveMediaUrl(mediaId);
                  return [mediaId, blobUrl];
                }),
              ).then((results) => {
                if (cancelled || requestToken !== requestTokenRef.current) return;
                setWaveformsByMediaId(new Map(results));
                setHasError(false);
                setIsLoading(false);
              });
            });
            return () => {
              cancelled = true;
              cancelScheduledStart();
            };
          }, [isVisible, mediaIds, sourceDuration]);
          return null;
        }`,
      );
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics).toEqual([]);
    });

    it("reports a constant reset keyed on a prop dependency", () => {
      const result = runRule(
        noAdjustStateOnPropChange,
        `function List({ items }) {
          const [selection, setSelection] = useState(null);
          useEffect(() => {
            setSelection(null);
          }, [items]);
          return null;
        }`,
      );
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics).toHaveLength(1);
    });

    it("stays silent on a nested two-phase timer toggle", () => {
      const result = runRule(
        noAdjustStateOnPropChange,
        `function Sheet({ isOpen }) {
          const [isAnimating, setIsAnimating] = useState(false);
          useEffect(() => {
            setIsAnimating(true);
            const cancel = scheduleWork(() => {
              setTimeout(() => setIsAnimating(false), 300);
            });
            return () => cancel();
          }, [isOpen]);
          return null;
        }`,
      );
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics).toEqual([]);
    });
  });

  describe("docs-validation round 2", () => {
    it("stays silent when a media failure latch resets for a new resource", () => {
      const result = runRule(
        noAdjustStateOnPropChange,
        `function AnimatedBackground({ src, mime }) {
          const [hasFailed, setHasFailed] = useState(false);
          useEffect(() => {
            setHasFailed(false);
          }, [src, mime]);
          const handleLoadedData = (event) => {
            event.currentTarget.play()?.catch(() => setHasFailed(true));
          };
          const handlePlaybackError = () => setHasFailed(true);
          return (
            <video
              src={src}
              type={mime}
              onLoadedData={handleLoadedData}
              onError={handlePlaybackError}
            />
          );
        }`,
        { forceJsx: true },
      );
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics).toEqual([]);
    });

    it("stays silent when a media failure latch stores the failed resource key", () => {
      const result = runRule(
        noAdjustStateOnPropChange,
        `function AnimatedBackground({ src, mime }) {
          const [failedKey, setFailedKey] = useState(null);
          const sourceKey = useMemo(() => src + "|" + mime, [src, mime]);
          useEffect(() => {
            setFailedKey(null);
          }, [sourceKey]);
          const handlePlaybackError = () => setFailedKey(sourceKey);
          return (
            <video
              src={src}
              type={mime}
              onError={handlePlaybackError}
              hidden={failedKey === sourceKey}
            />
          );
        }`,
        { forceJsx: true },
      );
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics).toEqual([]);
    });

    it("still reports a draft reset when unrelated media also has an error handler", () => {
      const result = runRule(
        noAdjustStateOnPropChange,
        `function Editor({ documentId, previewUrl }) {
          const [draft, setDraft] = useState("");
          const [previewFailed, setPreviewFailed] = useState(false);
          useEffect(() => {
            setDraft("");
          }, [documentId]);
          return (
            <>
              <input value={draft} onChange={(event) => setDraft(event.target.value)} />
              <img src={previewUrl} onError={() => setPreviewFailed(true)} />
            </>
          );
        }`,
        { forceJsx: true },
      );
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics).toHaveLength(1);
    });

    it("still reports a failure reset when the changed prop does not identify the resource", () => {
      const result = runRule(
        noAdjustStateOnPropChange,
        `function Preview({ userId, previewUrl }) {
          const [hasFailed, setHasFailed] = useState(false);
          useEffect(() => {
            setHasFailed(false);
          }, [userId]);
          return (
            <img
              src={previewUrl}
              onError={() => {
                logFailure(userId);
                setHasFailed(true);
              }}
            />
          );
        }`,
        { forceJsx: true },
      );
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics).toHaveLength(1);
    });

    it("still reports when a dependency is only read by a non-resource attribute", () => {
      const result = runRule(
        noAdjustStateOnPropChange,
        `function Preview({ userId, previewUrl }) {
          const [hasFailed, setHasFailed] = useState(false);
          useEffect(() => {
            setHasFailed(false);
          }, [userId]);
          return (
            <img
              src={previewUrl}
              aria-label={userId}
              onError={() => setHasFailed(true)}
            />
          );
        }`,
        { forceJsx: true },
      );
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics).toHaveLength(1);
    });

    it("still reports an editable value reset despite a resource error writer", () => {
      const result = runRule(
        noAdjustStateOnPropChange,
        `function Editor({ documentId }) {
          const [draft, setDraft] = useState("");
          useEffect(() => {
            setDraft("");
          }, [documentId]);
          return (
            <>
              <input value={draft} onChange={(event) => setDraft(event.target.value)} />
              <img src={documentId} onError={() => setDraft("unavailable")} />
            </>
          );
        }`,
        { forceJsx: true },
      );
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics).toHaveLength(1);
    });

    it("stays silent when a resource failure latch is written by a playback effect", () => {
      const result = runRule(
        noAdjustStateOnPropChange,
        `import { useEffect, useRef, useState } from "react";
        function Preview({ src, mime }) {
          const videoRef = useRef<HTMLVideoElement>(null);
          const [playbackFailed, setPlaybackFailed] = useState(false);
          useEffect(() => {
            setPlaybackFailed(false);
          }, [src, mime]);
          useEffect(() => {
            const video = videoRef.current;
            if (!video) return;
            video.play().catch(() => setPlaybackFailed(true));
          }, [src, mime]);
          return <video ref={videoRef} src={src} />;
        }`,
        { forceJsx: true },
      );
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics).toEqual([]);
    });

    it("still reports an editable reset written during a playback effect", () => {
      const result = runRule(
        noAdjustStateOnPropChange,
        `import { useEffect, useRef, useState } from "react";
        function Editor({ documentId }) {
          const videoRef = useRef<HTMLVideoElement>(null);
          const [draft, setDraft] = useState("");
          useEffect(() => {
            setDraft("");
          }, [documentId]);
          useEffect(() => {
            videoRef.current?.play().catch(() => setDraft("unavailable"));
          }, [documentId]);
          return <video ref={videoRef} src={documentId} />;
        }`,
        { forceJsx: true },
      );
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics).toHaveLength(1);
    });

    it("stays silent for a resource-key reconciliation through handler wrappers", () => {
      const result = runRule(
        noAdjustStateOnPropChange,
        `function Preview({ src, mime }) {
          const mediaKey = src + "|" + mime;
          const [failedKey, setFailedKey] = useState(null);
          useEffect(() => {
            setFailedKey((previousFailedKey) =>
              previousFailedKey === mediaKey ? previousFailedKey : null,
            );
          }, [mediaKey]);
          const markFailed = (key) => setFailedKey(key);
          const handleError = () => markFailed(mediaKey);
          return <video src={src} onError={handleError} />;
        }`,
        { forceJsx: true },
      );
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics).toEqual([]);
    });

    it("stays silent on an async probe whose on* handler assignments set the same state (psysonic artistHero)", () => {
      const result = runRule(
        noAdjustStateOnPropChange,
        `function ArtistHeroCover({ artistInfo }) {
          const [externalUrl, setExternalUrl] = useState('');
          const [externalFailed, setExternalFailed] = useState(false);
          const candidateUrl = artistInfo?.largeImageUrl ?? '';
          useEffect(() => {
            setExternalFailed(false);
            setExternalUrl('');
            if (!candidateUrl) return;
            let cancelled = false;
            const probe = new Image();
            probe.onload = () => { if (!cancelled) setExternalUrl(candidateUrl); };
            probe.onerror = () => { if (!cancelled) setExternalFailed(true); };
            probe.src = candidateUrl;
            return () => { cancelled = true; };
          }, [candidateUrl]);
          return externalUrl;
        }`,
      );
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics).toEqual([]);
    });

    it("reports a sync constant reset when an external handler sets other state", () => {
      const result = runRule(
        noAdjustStateOnPropChange,
        `function Cover({ url }) {
          const [failed, setFailed] = useState(false);
          const [cleared, setCleared] = useState(false);
          useEffect(() => {
            setCleared(false);
            const probe = new Image();
            probe.onerror = () => setFailed(true);
            probe.src = url;
          }, [url]);
          return failed || cleared;
        }`,
      );
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics).toHaveLength(1);
    });
  });
});

describe("callback-only prop dependencies", () => {
  it.each(["notify(null)", "notify?.(null)"])(
    "does not treat local state as a prop reset: %s",
    (notification) => {
      expect(
        runRule(
          noAdjustStateOnPropChange,
          `import {useState, useEffect} from 'react'; const Panel = ({notify}) => { const [shown, setShown] = useState(false); const [ready, setReady] = useState(false); useEffect(() => { if (ready && !shown) { ${notification}; setShown(true); } }, [ready, shown, notify]); return null; };`,
        ).diagnostics,
      ).toEqual([]);
    },
  );
  it.each([
    `if (ready && !shown) { notify(null); setShown(true); }`,
    `if (notify) setShown(true);`,
    `if (notify()) setShown(true);`,
  ])("retains real prop-driven adjustments: %s", (body) => {
    expect(
      runRule(
        noAdjustStateOnPropChange,
        `import {useState, useEffect} from 'react'; const Panel = ({notify, ready}) => { const [shown, setShown] = useState(false); useEffect(() => { ${body} }, [ready, shown, notify]); return null; };`,
      ).diagnostics,
    ).toHaveLength(1);
  });
});

describe("released object URL state", () => {
  it.each([
    ["URL.revokeObjectURL(preview);", "setPreview(null);", 0],
    ["URL.revokeObjectURL(other);", "setPreview(null);", 1],
    ["", "setPreview(null); URL.revokeObjectURL(preview);", 1],
    ["if (shouldRelease) URL.revokeObjectURL(preview);", "setPreview(null);", 1],
    ["URL.revokeObjectURL(preview);", "setDraft(null);", 1],
  ])("checks release before handle reset %s %s", (release, reset, expected) => {
    const result = runRule(
      noAdjustStateOnPropChange,
      `
      import { useEffect, useState } from "react";
      function Preview({ open, other, shouldRelease }) {
        const [preview, setPreview] = useState(null);
        const [draft, setDraft] = useState(null);
        useEffect(() => {
          if (!open && preview) { ${release} ${reset} }
        }, [open, preview, other, shouldRelease]);
        return preview || draft;
      }
    `,
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(expected);
  });
});

describe("portal mount readiness", () => {
  it.each([
    [
      "mounted && target.current ? createPortal(children, target.current) : null",
      "target.current = document.querySelector(selector);",
      0,
    ],
    [
      "mounted && createPortal(children, target.current)",
      "target.current = document.querySelector(selector);",
      0,
    ],
    [
      "mounted && target.current ? createPortal(children, target.current) : null",
      "document.querySelector(selector);",
      1,
    ],
    [
      "mounted && target.current ? createPortal(children, other.current) : null",
      "target.current = document.querySelector(selector);",
      1,
    ],
    [
      "!mounted ? createPortal(children, target.current) : null",
      "target.current = document.querySelector(selector);",
      1,
    ],
    ["mounted ? children : null", "target.current = document.querySelector(selector);", 1],
  ])("checks portal ownership %s %s", (render, discovery, expected) => {
    const result = runRule(
      noAdjustStateOnPropChange,
      `
      import { useEffect, useRef, useState } from "react";
      import { createPortal } from "react-dom";
      function Layer({ selector, children }) {
        const target = useRef(null);
        const other = useRef(null);
        const [mounted, setMounted] = useState(false);
        useEffect(() => { ${discovery} setMounted(true); }, [selector]);
        return ${render};
      }
    `,
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(expected);
  });
  it("keeps an ordinary reset after an unrelated DOM read", () => {
    const result = runRule(
      noAdjustStateOnPropChange,
      `
      import { useEffect, useState } from "react";
      function Editor({ selector }) {
        const [draft, setDraft] = useState("");
        useEffect(() => { document.querySelector(selector); setDraft(""); }, [selector]);
        return draft;
      }
    `,
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(1);
  });
});

describe("request-map cancellation bookkeeping", () => {
  it.each([
    ["request.controller.abort()", "pending.current.clear();", "setLoading(new Set());", 0],
    ["request.controller.inspect()", "pending.current.clear();", "setLoading(new Set());", 1],
    ["request.controller.abort()", "", "setLoading(new Set());", 1],
    ["request.controller.abort()", "pending.current.clear();", "setDraft(new Set());", 1],
  ])("checks request ownership %s %s %s", (release, clear, reset, expected) => {
    const result = runRule(
      noAdjustStateOnPropChange,
      `
      import { useEffect, useCallback, useRef, useState } from "react";
      function Downloads({ query }) {
        const pending = useRef(new Map());
        const [loading, setLoading] = useState(new Set());
        const [draft, setDraft] = useState(new Set());
        const cancel = useCallback(() => {
          if (pending.current.size === 0) return;
          pending.current.forEach((request) => ${release});
          ${clear}
          ${reset}
        }, []);
        useEffect(() => { cancel(); }, [query]);
        const start = (id) => {
          const request = { controller: new AbortController() };
          pending.current.set(id, request);
          setLoading((previous) => new Set(previous).add(id));
        };
        return <button onClick={() => start('row')}>{loading.size + draft.size}</button>;
      }
    `,
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(expected);
  });
});

describe("request-record cancellation bookkeeping", () => {
  it.each([
    [
      "controller.abort()",
      "requests.current = {};",
      "setLoading({});",
      "entryId",
      "new AbortController()",
      0,
    ],
    [
      "controller.inspect()",
      "requests.current = {};",
      "setLoading({});",
      "entryId",
      "new AbortController()",
      1,
    ],
    ["controller.abort()", "", "setLoading({});", "entryId", "new AbortController()", 1],
    [
      "controller.abort()",
      "requests.current = {};",
      "setDraft({});",
      "entryId",
      "new AbortController()",
      1,
    ],
    [
      "controller.abort()",
      "requests.current = {};",
      "setLoading({});",
      "query",
      "new AbortController()",
      1,
    ],
    [
      "controller.abort()",
      "requests.current = {};",
      "setLoading({});",
      "entryId",
      "{ abort() {} }",
      1,
    ],
  ])("checks record ownership %s %s %s %s %s", (release, clear, reset, key, resource, expected) => {
    const result = runRule(
      noAdjustStateOnPropChange,
      `
      import { useEffect, useRef, useState } from "react";
      const Downloads = ({ query }) => {
        const requests = useRef({});
        const [loading, setLoading] = useState({});
        const [draft, setDraft] = useState({});
        useEffect(() => {
          Object.values(requests.current).forEach((controller) => { ${release}; });
          ${clear}
          ${reset}
        }, [query]);
        const start = (entryId) => {
          const controller = ${resource};
          requests.current[entryId] = controller;
          setLoading((previous) => ({ ...previous, [${key}]: true }));
        };
        return <button onClick={() => start("file")}>{Object.keys(loading).length + Object.keys(draft).length}</button>;
      };
    `,
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(expected);
  });

  it.each([
    [
      "if (query) Object.values(requests.current).forEach((controller) => controller.abort()); requests.current = {}; setLoading({});",
      "",
      1,
    ],
    [
      "setLoading({}); Object.values(requests.current).forEach((controller) => controller.abort()); requests.current = {};",
      "",
      1,
    ],
    [
      "Object.values(requests.current).forEach((controller) => controller.abort()); setLoading({}); requests.current = {};",
      "",
      1,
    ],
    [
      "Object.values(requests.current).forEach((controller) => { if (query) controller.abort(); }); requests.current = {}; setLoading({});",
      "",
      1,
    ],
    [
      "Object.values(requests.current).forEach((controller) => controller.abort()); requests.current = {}; setLoading({});",
      "const Object = customObject;",
      1,
    ],
    [
      "Object.values(requests.current).forEach((controller) => controller.abort()); requests.current = {}; setLoading({});",
      "const AbortController = customController;",
      1,
    ],
    [
      "Object.values(requests.current).forEach(async (controller) => controller.abort()); requests.current = {}; setLoading({});",
      "",
      1,
    ],
    [
      "Object.values(requests.current).forEach((controller) => controller.abort()); requests.current = {}; setLoading({});",
      "",
      0,
    ],
  ])("requires synchronous dominating cancellation %s %s", (body, shadow, expected) => {
    const result = runRule(
      noAdjustStateOnPropChange,
      `
      import { useEffect, useRef, useState } from "react";
      const Downloads = ({ query }) => {
        ${shadow}
        const requests = useRef({});
        const [loading, setLoading] = useState({});
        useEffect(() => { ${body} }, [query]);
        const start = (entryId) => {
          const controller = new AbortController();
          requests.current[entryId] = controller;
          setLoading((previous) => ({ ...previous, [entryId]: true }));
        };
        return <button onClick={() => start("file")}>{Object.keys(loading).length}</button>;
      };
    `,
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(expected);
  });
});

describe("request-record stable identity", () => {
  it.each(["entryId += '-other';", "entryId = query;"])(
    "retains reset warnings after key reassignment %s",
    (mutation) => {
      const result = runRule(
        noAdjustStateOnPropChange,
        `
      import { useEffect, useRef, useState } from "react";
      const Downloads = ({ query }) => {
        const requests = useRef({});
        const [loading, setLoading] = useState({});
        useEffect(() => {
          Object.values(requests.current).forEach((controller) => controller.abort());
          requests.current = {};
          setLoading({});
        }, [query]);
        const start = (entryId) => {
          const controller = new AbortController();
          requests.current[entryId] = controller;
          ${mutation}
          setLoading((previous) => ({ ...previous, [entryId]: true }));
        };
        return <button onClick={() => start("file")}>{Object.keys(loading).length}</button>;
      };
    `,
      );
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics).toHaveLength(1);
    },
  );
});
