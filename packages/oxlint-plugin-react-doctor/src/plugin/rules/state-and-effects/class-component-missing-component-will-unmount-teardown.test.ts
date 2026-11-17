import { describe, expect, it } from "vite-plus/test";
import { runRule } from "../../../test-utils/run-rule.js";
import { classComponentMissingComponentWillUnmountTeardown } from "./class-component-missing-component-will-unmount-teardown.js";

describe("class-component-missing-component-will-unmount-teardown", () => {
  describe("timers captured before an unmount finalizer", () => {
    const scan = (
      cleanup: string,
      unmount = "componentWillUnmount()",
      acquire = "setInterval",
      followingMember = "",
    ) =>
      runRule(
        classComponentMissingComponentWillUnmountTeardown,
        `class Clock extends React.Component {
          componentDidMount() {
            this.timer = ${acquire}(() => this.tick(), 1000);
          }
          ${unmount} {
            ${cleanup}
          }
          ${followingMember}
          render() { return null; }
        }`,
      );
    const captures = "const timer = this.timer; const clear = clearInterval;";

    it.each([
      "try { notify(); } finally { clear(timer); }",
      "try { notify(); } catch (error) { report(error); } finally { clear(timer); }",
    ])("accepts an unconditional captured timer release in %s", (cleanup) => {
      const result = scan(`${captures} ${cleanup}`);
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics).toHaveLength(0);
    });

    it.each([
      "notify(); try { announce(); } finally { clear(timer); }",
      "const ignored = config.value; try { announce(); } finally { clear(timer); }",
      "try { notify(); } finally { announce(); clear(timer); }",
      "try { notify(); } finally { if (paused) return; clear(timer); }",
      "if (paused) { try { notify(); } finally { clear(timer); } }",
      "try { notify(); } finally { clear(otherTimer); }",
      "try { notify(); } finally { clear(timer, evaluate()); }",
      "try { notify(); } finally { clearInterval(this.timer); }",
      "try { notify(); } finally { clear?.(timer); }",
    ])("retains the warning when the captured release is unproven in %s", (cleanup) => {
      const result = scan(`${captures} ${cleanup}`);
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics).toHaveLength(1);
    });

    it.each([
      "*componentWillUnmount()",
      "static componentWillUnmount()",
      "set componentWillUnmount(value)",
      "componentWillUnmount({ unused })",
      "constructor() { super(); this.componentWillUnmount = () => {}; } componentWillUnmount()",
    ])("retains the warning when React may skip %s", (unmount) => {
      const result = scan(`${captures} try { notify(); } finally { clear(timer); }`, unmount);
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics).toHaveLength(1);
    });

    it("retains the warning when a later lifecycle overrides the finalizer", () => {
      const result = scan(
        `${captures} try { notify(); } finally { clear(timer); }`,
        "componentWillUnmount()",
        "setInterval",
        "componentWillUnmount() {}",
      );
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics).toHaveLength(1);
    });

    it("accepts a captured timeout when its callback updates the component", () => {
      const result = runRule(
        classComponentMissingComponentWillUnmountTeardown,
        `class Clock extends React.Component {
          componentDidMount() {
            this.timer = setTimeout(() => this.setState({ ready: true }), 1000);
          }
          componentWillUnmount() {
            const timer = this.timer;
            const clear = clearTimeout;
            try { notify(); } finally { clear(timer); }
          }
          render() { return null; }
        }`,
      );
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics).toHaveLength(0);
    });

    it("retains the warning when an await can delay the finalizer", () => {
      const result = scan(
        `${captures} try { await notify(); } finally { clear(timer); }`,
        "async componentWillUnmount()",
      );
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics).toHaveLength(1);
    });

    it.each([
      ["window.setInterval", "clearInterval"],
      ["setInterval", "window.clearInterval"],
    ])("retains the warning for mixed timer providers %s and %s", (acquire, release) => {
      const result = scan(
        `const timer = this.timer; const clear = ${release};
         try { notify(); } finally { clear(timer); }`,
        "componentWillUnmount()",
        acquire,
      );
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics).toHaveLength(1);
    });
  });

  it("flags a componentDidMount that registers a listener on a new instance", () => {
    const result = runRule(
      classComponentMissingComponentWillUnmountTeardown,
      `
      class Legend extends React.Component {
        componentDidMount() {
          this.network = new Network(this.container, data, options);
          this.network.on("beforeDrawing", (ctx) => this.draw(ctx));
        }
        render() { return null; }
      }
      `,
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(1);
  });

  it("flags addEventListener in componentDidMount with no teardown", () => {
    const result = runRule(
      classComponentMissingComponentWillUnmountTeardown,
      `
      class C extends Component {
        componentDidMount() {
          window.addEventListener("resize", this.handleResize);
        }
        render() { return null; }
      }
      `,
    );
    expect(result.diagnostics).toHaveLength(1);
  });

  it("flags setInterval in componentDidMount unconditionally", () => {
    const result = runRule(
      classComponentMissingComponentWillUnmountTeardown,
      `
      class Clock extends React.PureComponent {
        componentDidMount() {
          setInterval(() => this.tick(), 1000);
        }
        render() { return null; }
      }
      `,
    );
    expect(result.diagnostics).toHaveLength(1);
  });

  it.each([
    "const timer = setInterval(() => this.tick(), 1000); clearInterval(timer);",
    "const timer = setTimeout(() => this.setState({ ready: true })); clearTimeout(timer);",
    "if (enabled) { const timer = setInterval(() => this.tick(), 1000); clearInterval(timer); }",
    "const timer = (setInterval(function () {})); (clearInterval)((timer));",
    "const timer = setInterval(() => this.tick(), 100); globalThis.clearInterval(timer);",
    "const timer = globalThis.setInterval(() => this.tick(), 100); clearInterval(timer);",
    "const timer = window.setInterval(() => this.tick(), 100); window['clearInterval'](timer);",
    "const timer = self.setTimeout(() => this.setState({ ready: true })); self.clearTimeout(timer);",
    "const timer = global.setInterval(() => this.tick(), 100); global.clearInterval(timer);",
    "const timer = globalThis.setInterval(() => this.tick(), 100); globalThis.clearInterval(timer);",
    "const timer = window['setInterval'](() => this.tick(), 100); window.clearInterval(timer);",
  ])("accepts a mount timer synchronously cleared in the next statement (%s)", (mount) => {
    const result = runRule(
      classComponentMissingComponentWillUnmountTeardown,
      `class Clock extends React.Component { componentDidMount() { ${mount} } }`,
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(0);
  });

  it.each([
    ["", "const timer = setInterval(() => this.tick(), 1000); clearInterval(other);"],
    ["", "const timer = window.setInterval(() => this.tick(), 100); global.clearInterval(timer);"],
    ["", "const timer = global.setInterval(() => this.tick(), 100); self.clearInterval(timer);"],
    ["", "const timer = setInterval(() => this.tick(), 100); window.clearInterval(timer);"],
    [
      "const owner = getGlobalObject(); Object.defineProperty(owner, 'globalThis', { value: { clearInterval() {} } });",
      "const timer = setInterval(() => this.tick(), 100); globalThis.clearInterval(timer);",
    ],
    ["", "const timer = window.setInterval(() => this.tick(), 100); self.clearInterval(timer);"],
    [
      "",
      "const timer = global.setInterval(() => this.tick(), 100); globalThis.clearInterval(timer);",
    ],
    [
      "",
      "const timer = window.setInterval(() => this.tick(), 100); globalThis.clearInterval(timer);",
    ],
    [
      "const owner = document.querySelector('iframe').contentWindow.parent; Object.defineProperty(owner, 'clearInterval', { value: () => {} });",
      "const timer = setInterval(() => this.tick(), 100); globalThis.clearInterval(timer);",
    ],
    ["", "const timer = setInterval(() => this.tick(), 100); window.clearTimeout(timer);"],
    [
      "",
      "const timer = window.setInterval(() => this.tick(), 100); globalThis.clearInterval(other);",
    ],
    [
      "",
      "const timer = window.setInterval(() => this.tick(), 100); if (flag) window.clearInterval(timer);",
    ],
    [
      "",
      "const timer = window.setInterval(() => this.tick(), 100); window.clearInterval?.(timer);",
    ],
    [
      "",
      "const timer = window.setInterval(() => this.tick(), 100); document.defaultView.clearInterval(timer);",
    ],
    ["", "const timer = window.setInterval(() => this.tick(), 100); window[key](timer);"],
    [
      "const globalThis = { clearInterval() {} };",
      "const timer = setInterval(() => this.tick(), 100); globalThis.clearInterval(timer);",
    ],
    [
      "self.clearInterval = () => {};",
      "const timer = setInterval(() => this.tick(), 100); globalThis.clearInterval(timer);",
    ],
    [
      "const realm = window;",
      "const timer = setInterval(() => this.tick(), 100); realm.clearInterval(timer);",
    ],
    [
      "const realm = document.defaultView; realm.clearInterval = () => {};",
      "const timer = setInterval(() => this.tick(), 100); window.clearInterval(timer);",
    ],
    ["", "const timer = setInterval(() => this.tick(), 1000); if (flag) clearInterval(timer);"],
    ["", "const timer = setInterval(() => this.tick(), 1000); work(); clearInterval(timer);"],
    ["", "const timer = setInterval(() => this.tick(), 1000); await work(); clearInterval(timer);"],
    ["", "const timer = setInterval(() => this.tick(), 1000); clearInterval(timer, work());"],
    ["", "const timer = setInterval(() => this.tick(), wait); clearInterval(timer);"],
    [
      "",
      "const timer = setInterval(() => this.tick(), 1000), result = work(); clearInterval(timer);",
    ],
    [
      "",
      "const timer = setInterval(() => this.tick(), 1000); clearInterval(timer); useTimer(timer);",
    ],
    [
      "const clearInterval = () => {};",
      "const timer = setInterval(() => this.tick(), 1000); clearInterval(timer);",
    ],
    [
      "globalThis.clearInterval = () => {};",
      "const timer = setInterval(() => this.tick(), 1000); clearInterval(timer);",
    ],
    [
      "({ clearInterval } = { clearInterval: () => {} });",
      "const timer = setInterval(() => this.tick(), 1000); clearInterval(timer);",
    ],
    [
      "const timers = globalThis; for (timers.clearInterval of [() => {}]) {}",
      "const timer = setInterval(() => this.tick(), 1000); clearInterval(timer);",
    ],
    [
      "const run = eval; run('globalThis.clearInterval = () => {}');",
      "const timer = setInterval(() => this.tick(), 1000); clearInterval(timer);",
    ],
    [
      "let runtime = globalThis; runtime.clearInterval = () => {};",
      "const timer = setInterval(() => this.tick(), 1000); clearInterval(timer);",
    ],
    [
      "globalThis.globalThis.clearInterval = () => {};",
      "const timer = setInterval(() => this.tick(), 1000); clearInterval(timer);",
    ],
    [
      "const run = Function('globalThis.clearInterval = () => {}'); run();",
      "const timer = setInterval(() => this.tick(), 1000); clearInterval(timer);",
    ],
  ])("keeps the warning when immediate cancellation is uncertain (%s %s)", (prelude, mount) => {
    const result = runRule(
      classComponentMissingComponentWillUnmountTeardown,
      `${prelude} class Clock extends React.Component { async componentDidMount() { ${mount} } }`,
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(1);
  });

  it("flags setTimeout whose callback calls this.setState", () => {
    const result = runRule(
      classComponentMissingComponentWillUnmountTeardown,
      `
      class C extends React.Component {
        componentDidMount() {
          setTimeout(() => this.setState({ ready: true }), 500);
        }
        render() { return null; }
      }
      `,
    );
    expect(result.diagnostics).toHaveLength(1);
  });

  it("flags setTimeout whose callback invokes a local helper that calls this.setState", () => {
    const result = runRule(
      classComponentMissingComponentWillUnmountTeardown,
      `class App extends React.Component {
        componentDidMount() {
          setTimeout(() => {
            const updateReady = () => this.setState({ ready: true });
            updateReady();
          }, 500);
        }
        render() { return <div />; }
      }`,
    );
    expect(result.diagnostics).toHaveLength(1);
  });

  it("flags setTimeout whose callback invokes an aliased local state helper", () => {
    const result = runRule(
      classComponentMissingComponentWillUnmountTeardown,
      `class App extends React.Component {
        componentDidMount() {
          setTimeout(() => {
            const updateReady = () => this.setState({ ready: true });
            const runUpdate = updateReady;
            runUpdate();
          }, 500);
        }
        render() { return <div />; }
      }`,
    );
    expect(result.diagnostics).toHaveLength(1);
  });

  it("flags a subscribe registration in the constructor", () => {
    const result = runRule(
      classComponentMissingComponentWillUnmountTeardown,
      `
      class C extends React.Component {
        constructor(props) {
          super(props);
          this.store = createStore();
          this.store.subscribe(() => this.forceUpdate());
        }
        render() { return null; }
      }
      `,
    );
    expect(result.diagnostics).toHaveLength(1);
  });

  it("does not flag a setTimeout that only assigns a plain instance field", () => {
    const result = runRule(
      classComponentMissingComponentWillUnmountTeardown,
      `
      class ProductModal extends React.Component {
        componentDidMount() {
          setTimeout(() => (this.readyToHide = true), 500);
        }
        render() { return null; }
      }
      `,
    );
    expect(result.diagnostics).toHaveLength(0);
  });

  it("does not flag a setTimeout that only nudges focus via a ref", () => {
    const result = runRule(
      classComponentMissingComponentWillUnmountTeardown,
      `
      class C extends React.Component {
        componentDidMount() {
          setTimeout(() => this.inputRef.current?.focus());
        }
        render() { return null; }
      }
      `,
    );
    expect(result.diagnostics).toHaveLength(0);
  });

  it("does not flag when the class declares componentWillUnmount", () => {
    const result = runRule(
      classComponentMissingComponentWillUnmountTeardown,
      `
      class C extends React.Component {
        componentDidMount() {
          window.addEventListener("resize", this.handleResize);
        }
        componentWillUnmount() {
          window.removeEventListener("resize", this.handleResize);
        }
        render() { return null; }
      }
      `,
    );
    expect(result.diagnostics).toHaveLength(0);
  });

  it("does not assume separately destructured prop handlers keep the same identity", () => {
    const result = runRule(
      classComponentMissingComponentWillUnmountTeardown,
      `class PixelCanvas extends React.Component {
        componentDidMount() {
          const { updateGridBoundariesThrottle } = this.props;
          window.addEventListener("resize", updateGridBoundariesThrottle);
        }
        componentWillUnmount() {
          const { updateGridBoundariesThrottle } = this.props;
          window.removeEventListener("resize", updateGridBoundariesThrottle);
        }
        render() { return null; }
      }`,
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(1);
  });

  it("does not match renamed handlers separately read from a mutable prop", () => {
    const result = runRule(
      classComponentMissingComponentWillUnmountTeardown,
      `class PixelCanvas extends React.Component {
        componentDidMount() {
          const { updateGridBoundariesThrottle: mountHandler } = this.props;
          window.addEventListener("resize", mountHandler);
        }
        componentWillUnmount() {
          const { updateGridBoundariesThrottle: unmountHandler } = this.props;
          window.removeEventListener("resize", unmountHandler);
        }
        render() { return null; }
      }`,
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(1);
  });

  it("still flags same-named handlers destructured from different props", () => {
    const result = runRule(
      classComponentMissingComponentWillUnmountTeardown,
      `class PixelCanvas extends React.Component {
        componentDidMount() {
          const { mountHandler: handler } = this.props;
          window.addEventListener("resize", handler);
        }
        componentWillUnmount() {
          const { unmountHandler: handler } = this.props;
          window.removeEventListener("resize", handler);
        }
        render() { return null; }
      }`,
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(1);
  });

  it("still flags handlers destructured from state because the value can change before unmount", () => {
    const result = runRule(
      classComponentMissingComponentWillUnmountTeardown,
      `class PixelCanvas extends React.Component {
        componentDidMount() {
          const { handler } = this.state;
          window.addEventListener("resize", handler);
        }
        componentWillUnmount() {
          const { handler } = this.state;
          window.removeEventListener("resize", handler);
        }
        render() { return null; }
      }`,
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(1);
  });

  it("accepts removeAllListeners for the registered emitter event", () => {
    const result = runRule(
      classComponentMissingComponentWillUnmountTeardown,
      `class GistEditor extends React.Component {
        componentDidMount() {
          ipcRenderer.on("submit-gist", () => this.submit());
        }
        componentWillUnmount() {
          ipcRenderer.removeAllListeners("submit-gist");
        }
        render() { return null; }
      }`,
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(0);
  });

  it("accepts removeAllListeners on a declared const emitter", () => {
    const result = runRule(
      classComponentMissingComponentWillUnmountTeardown,
      `declare const ipcRenderer: {
        on(eventName: string, listener: () => void): void;
        removeAllListeners(eventName: string): void;
      };
      class GistEditor extends React.Component {
        componentDidMount() {
          ipcRenderer.on("submit-gist", () => this.submit());
        }
        componentWillUnmount() {
          ipcRenderer.removeAllListeners("submit-gist");
        }
        render() { return null; }
      }`,
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(0);
  });

  it("accepts removeAllListeners without an event for the same emitter", () => {
    const result = runRule(
      classComponentMissingComponentWillUnmountTeardown,
      `class GistEditor extends React.Component {
        componentDidMount() {
          ipcRenderer.on("submit-gist", () => this.submit());
        }
        componentWillUnmount() {
          ipcRenderer.removeAllListeners();
        }
        render() { return null; }
      }`,
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(0);
  });

  it("still flags removeAllListeners for another event or emitter", () => {
    const result = runRule(
      classComponentMissingComponentWillUnmountTeardown,
      `class GistEditor extends React.Component {
        componentDidMount() {
          ipcRenderer.on("submit-gist", () => this.submit());
        }
        componentWillUnmount() {
          ipcRenderer.removeAllListeners("open-gist");
          otherEmitter.removeAllListeners("submit-gist");
        }
        render() { return null; }
      }`,
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(1);
  });

  it.each([
    ["on", "removeListener"],
    ["addListener", "off"],
    ["once", "removeListener"],
    ["prependListener", "off"],
    ["prependOnceListener", "removeListener"],
  ])("accepts EventEmitter %s/%s aliases", (registrationMethod, releaseMethod) => {
    const result = runRule(
      classComponentMissingComponentWillUnmountTeardown,
      `class Listener extends React.Component {
        componentDidMount() { emitter.${registrationMethod}("change", this.handleChange); }
        componentWillUnmount() { emitter.${releaseMethod}("change", this.handleChange); }
        render() { return null; }
      }`,
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(0);
  });

  it("matches stable aliases of an emitter and prototype handler", () => {
    const result = runRule(
      classComponentMissingComponentWillUnmountTeardown,
      `class Listener extends React.Component {
        componentDidMount() {
          const mountedEmitter = sharedEmitter;
          const mountedHandler = this.handleChange;
          mountedEmitter.on("change", mountedHandler);
        }
        componentWillUnmount() {
          const cleanupEmitter = sharedEmitter;
          const cleanupHandler = this.handleChange;
          cleanupEmitter.off("change", cleanupHandler);
        }
        handleChange() {}
        render() { return null; }
      }`,
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(0);
  });

  it("matches stable function declarations used as DOM handlers", () => {
    const result = runRule(
      classComponentMissingComponentWillUnmountTeardown,
      `function handleResize() {}
      class Listener extends React.Component {
        componentDidMount() { window.addEventListener("resize", handleResize); }
        componentWillUnmount() { window.removeEventListener("resize", handleResize); }
        render() { return null; }
      }`,
    );
    expect(result.diagnostics).toHaveLength(0);
  });

  it("matches MediaQueryList listener cleanup and stable nested global receivers", () => {
    const result = runRule(
      classComponentMissingComponentWillUnmountTeardown,
      `class Listener extends React.Component {
        componentDidMount() {
          mediaQuery.addListener(this.handleChange);
          window.visualViewport.addEventListener("resize", this.handleResize);
          document.body.addEventListener("click", this.handleClick);
        }
        componentWillUnmount() {
          mediaQuery.removeListener(this.handleChange);
          window.visualViewport.removeEventListener("resize", this.handleResize);
          document.body.removeEventListener("click", this.handleClick);
        }
        render() { return null; }
      }`,
    );
    expect(result.diagnostics).toHaveLength(0);
  });

  it.each([
    ["handler", `this.handler = this.nextHandler;`],
    ["receiver", `this.bus = otherBus;`],
    ["event", `this.state.event = "other";`],
  ])("does not trust mutable instance %s identity", (_identity, mutation) => {
    const result = runRule(
      classComponentMissingComponentWillUnmountTeardown,
      `class Listener extends React.Component {
        componentDidMount() {
          this.bus.on(this.state.event, this.handler);
          ${mutation}
        }
        componentWillUnmount() { this.bus.off(this.state.event, this.handler); }
        render() { return null; }
      }`,
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(1);
  });

  it("accepts identity mutation after the matching unmount cleanup", () => {
    const result = runRule(
      classComponentMissingComponentWillUnmountTeardown,
      `class Listener extends React.Component {
        componentDidMount() { this.bus.on("change", this.handleChange); }
        componentWillUnmount() {
          this.bus.off("change", this.handleChange);
          this.bus = otherBus;
        }
        render() { return null; }
      }`,
    );
    expect(result.diagnostics).toHaveLength(0);
  });

  it("does not trust getter-backed listener identities", () => {
    const result = runRule(
      classComponentMissingComponentWillUnmountTeardown,
      `class GetterHandler extends React.Component {
        get handler() { return this.props.handler; }
        componentDidMount() { emitter.on("change", this.handler); }
        componentWillUnmount() { emitter.off("change", this.handler); }
        render() { return null; }
      }
      class GetterBus extends React.Component {
        get bus() { return this.props.bus; }
        componentDidMount() { this.bus.on("change", this.handleChange); }
        componentWillUnmount() { this.bus.off("change", this.handleChange); }
        render() { return null; }
      }`,
    );
    expect(result.diagnostics).toHaveLength(2);
  });

  it("does not match identities through mutable object properties", () => {
    const result = runRule(
      classComponentMissingComponentWillUnmountTeardown,
      `class Listener extends React.Component {
        componentDidMount() { registry.bus.on("change", registry.handler); }
        componentWillUnmount() { registry.bus.off("change", registry.handler); }
        render() { return null; }
      }`,
    );
    expect(result.diagnostics).toHaveLength(1);
  });

  it("accepts stored subscription teardown APIs", () => {
    const result = runRule(
      classComponentMissingComponentWillUnmountTeardown,
      `class Listener extends React.Component {
        componentDidMount() {
          this.storeSubscription = store.subscribe(this.handleChange);
          this.keyboardSubscription = Keyboard.addListener("show", this.handleShow);
          this.dimensionSubscription = Dimensions.addEventListener("change", this.handleResize);
        }
        componentWillUnmount() {
          this.storeSubscription.unsubscribe();
          this.keyboardSubscription.remove();
          this.dimensionSubscription.remove();
        }
        render() { return null; }
      }`,
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(0);
  });

  it("accepts a stored callable unsubscribe", () => {
    const result = runRule(
      classComponentMissingComponentWillUnmountTeardown,
      `class Listener extends React.Component {
        componentDidMount() { this.unsubscribe = store.subscribe(this.handleChange); }
        componentWillUnmount() { this.unsubscribe(); }
        render() { return null; }
      }`,
    );
    expect(result.diagnostics).toHaveLength(0);
  });

  it("keeps a mount-local emitter quiet through a const alias", () => {
    const result = runRule(
      classComponentMissingComponentWillUnmountTeardown,
      `class Listener extends React.Component {
        componentDidMount() {
          const emitter = new EventTarget();
          const alias = emitter;
          alias.addEventListener("change", this.handleChange);
        }
        render() { return null; }
      }`,
    );
    expect(result.diagnostics).toHaveLength(0);
  });

  it("accepts listener cleanup delegated to an instance method", () => {
    const result = runRule(
      classComponentMissingComponentWillUnmountTeardown,
      `class Listener extends React.Component {
        componentDidMount() { this.attach(); }
        attach() { emitter.on("change", this.handleChange); }
        componentWillUnmount() { this.detach(); }
        detach() { emitter.off("change", this.handleChange); }
        render() { return null; }
      }`,
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(0);
  });

  it("accepts listener cleanup delegated to a stable local helper", () => {
    const result = runRule(
      classComponentMissingComponentWillUnmountTeardown,
      `class Listener extends React.Component {
        componentDidMount() { emitter.on("change", this.handleChange); }
        componentWillUnmount() {
          const cleanup = () => emitter.off("change", this.handleChange);
          cleanup();
        }
        render() { return null; }
      }`,
    );
    expect(result.diagnostics).toHaveLength(0);
  });

  it("counts repeated delegated cleanup invocations", () => {
    const classHelper = runRule(
      classComponentMissingComponentWillUnmountTeardown,
      `class Listener extends React.Component {
        componentDidMount() {
          emitter.on("change", this.handleChange);
          emitter.on("change", this.handleChange);
        }
        componentWillUnmount() { this.detach(); this.detach(); }
        detach() { emitter.off("change", this.handleChange); }
        render() { return null; }
      }`,
    );
    const localHelper = runRule(
      classComponentMissingComponentWillUnmountTeardown,
      `class Listener extends React.Component {
        componentDidMount() {
          emitter.on("change", this.handleChange);
          emitter.on("change", this.handleChange);
        }
        componentWillUnmount() {
          const detach = () => emitter.off("change", this.handleChange);
          detach();
          detach();
        }
        render() { return null; }
      }`,
    );
    expect(classHelper.diagnostics).toHaveLength(0);
    expect(localHelper.diagnostics).toHaveLength(0);
  });

  it("counts duplicate cleanup calls on every branch", () => {
    const result = runRule(
      classComponentMissingComponentWillUnmountTeardown,
      `class Listener extends React.Component {
        componentDidMount() {
          emitter.on("change", this.handleChange);
          emitter.on("change", this.handleChange);
        }
        componentWillUnmount() {
          if (enabled) {
            emitter.off("change", this.handleChange);
            emitter.off("change", this.handleChange);
          } else {
            emitter.off("change", this.handleChange);
            emitter.off("change", this.handleChange);
          }
        }
        render() { return null; }
      }`,
    );
    expect(result.diagnostics).toHaveLength(0);
  });

  it("does not trust reassigned or duplicate cleanup methods", () => {
    const reassigned = runRule(
      classComponentMissingComponentWillUnmountTeardown,
      `class Listener extends React.Component {
        componentDidMount() { emitter.on("change", this.handleChange); }
        componentWillUnmount() {
          this.detach = () => {};
          this.detach();
        }
        detach() { emitter.off("change", this.handleChange); }
        render() { return null; }
      }`,
    );
    const duplicate = runRule(
      classComponentMissingComponentWillUnmountTeardown,
      `class Listener extends React.Component {
        componentDidMount() { emitter.on("change", this.handleChange); }
        componentWillUnmount() { this.detach(); }
        detach() { emitter.off("change", this.handleChange); }
        detach() {}
        render() { return null; }
      }`,
    );
    expect(reassigned.diagnostics).toHaveLength(1);
    expect(duplicate.diagnostics).toHaveLength(1);
  });

  it("accepts AbortController signal cleanup", () => {
    const result = runRule(
      classComponentMissingComponentWillUnmountTeardown,
      `class Listener extends React.Component {
        controller = new AbortController();
        componentDidMount() {
          window.addEventListener("resize", this.handleResize, {
            signal: this.controller.signal,
          });
        }
        componentWillUnmount() { this.controller.abort(); }
        render() { return null; }
      }`,
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(0);
  });

  it("flags conditional same-mount removal and duplicate registrations", () => {
    const conditionalRemoval = runRule(
      classComponentMissingComponentWillUnmountTeardown,
      `class Listener extends React.Component {
        componentDidMount() {
          emitter.on("change", this.handleChange);
          if (enabled) emitter.off("change", this.handleChange);
        }
        render() { return null; }
      }`,
    );
    const duplicateRegistration = runRule(
      classComponentMissingComponentWillUnmountTeardown,
      `class Listener extends React.Component {
        componentDidMount() {
          emitter.on("change", this.handleChange);
          emitter.on("change", this.handleChange);
          emitter.off("change", this.handleChange);
        }
        render() { return null; }
      }`,
    );
    expect(conditionalRemoval.diagnostics).toHaveLength(1);
    expect(duplicateRegistration.diagnostics).toHaveLength(1);
  });

  it("accepts unconditional same-mount EventEmitter cleanup", () => {
    const result = runRule(
      classComponentMissingComponentWillUnmountTeardown,
      `class Listener extends React.Component {
        componentDidMount() {
          emitter.on("change", this.handleChange);
          emitter.off("change", this.handleChange);
        }
        render() { return null; }
      }`,
    );
    expect(result.diagnostics).toHaveLength(0);
  });

  it("deduplicates identical DOM registrations but counts EventEmitter registrations", () => {
    const domResult = runRule(
      classComponentMissingComponentWillUnmountTeardown,
      `class Listener extends React.Component {
        componentDidMount() {
          window.addEventListener("resize", this.handleResize);
          window.addEventListener("resize", this.handleResize);
          window.removeEventListener("resize", this.handleResize);
        }
        render() { return null; }
      }`,
    );
    const oneEmitterCleanup = runRule(
      classComponentMissingComponentWillUnmountTeardown,
      `class Listener extends React.Component {
        componentDidMount() {
          emitter.on("change", this.handleChange);
          emitter.on("change", this.handleChange);
        }
        componentWillUnmount() { emitter.off("change", this.handleChange); }
        render() { return null; }
      }`,
    );
    const twoEmitterCleanups = runRule(
      classComponentMissingComponentWillUnmountTeardown,
      `class Listener extends React.Component {
        componentDidMount() {
          emitter.on("change", this.handleChange);
          emitter.on("change", this.handleChange);
        }
        componentWillUnmount() {
          emitter.off("change", this.handleChange);
          emitter.removeListener("change", this.handleChange);
        }
        render() { return null; }
      }`,
    );
    const sameMountRemoveAll = runRule(
      classComponentMissingComponentWillUnmountTeardown,
      `class Listener extends React.Component {
        componentDidMount() {
          emitter.on("change", this.handleChange);
          emitter.removeAllListeners("change");
        }
        render() { return null; }
      }`,
    );
    const sameMountTwoCleanups = runRule(
      classComponentMissingComponentWillUnmountTeardown,
      `class Listener extends React.Component {
        componentDidMount() {
          emitter.on("change", this.handleChange);
          emitter.on("change", this.handleChange);
          emitter.off("change", this.handleChange);
          emitter.off("change", this.handleChange);
        }
        render() { return null; }
      }`,
    );
    expect(domResult.diagnostics).toHaveLength(0);
    expect(oneEmitterCleanup.diagnostics).toHaveLength(1);
    expect(twoEmitterCleanups.diagnostics).toHaveLength(0);
    expect(sameMountRemoveAll.diagnostics).toHaveLength(0);
    expect(sameMountTwoCleanups.diagnostics).toHaveLength(0);
  });

  it("does not accept returned remove cleanup from a shadowed React Native receiver", () => {
    const result = runRule(
      classComponentMissingComponentWillUnmountTeardown,
      `const Keyboard = {
        addEventListener() { return { remove() {} }; },
      };
      class Listener extends React.Component {
        componentDidMount() {
          this.subscription = Keyboard.addEventListener("show", this.handleShow);
        }
        componentWillUnmount() { this.subscription.remove(); }
        render() { return null; }
      }`,
    );
    expect(result.diagnostics).toHaveLength(1);
  });

  it("accepts aliased React Native subscriptions but rejects wrong-module receivers", () => {
    const aliased = runRule(
      classComponentMissingComponentWillUnmountTeardown,
      `import { Dimensions as RNDimensions } from "react-native";
      class Listener extends React.Component {
        componentDidMount() {
          this.subscription = RNDimensions.addEventListener("change", this.handleChange);
        }
        componentWillUnmount() { this.subscription.remove(); }
        render() { return null; }
      }`,
    );
    const wrongModule = runRule(
      classComponentMissingComponentWillUnmountTeardown,
      `import { Keyboard } from "keyboard-kit";
      class Listener extends React.Component {
        componentDidMount() {
          this.subscription = Keyboard.addListener("show", this.handleShow);
        }
        componentWillUnmount() { this.subscription.remove(); }
        render() { return null; }
      }`,
    );
    expect(aliased.diagnostics).toHaveLength(0);
    expect(wrongModule.diagnostics).toHaveLength(1);
  });

  it("requires cleanup before any potentially throwing unmount call", () => {
    const beforeCleanup = runRule(
      classComponentMissingComponentWillUnmountTeardown,
      `const fail = () => { throw new Error("failed"); };
      class Listener extends React.Component {
        componentDidMount() { emitter.on("change", this.handleChange); }
        componentWillUnmount() { fail(); emitter.off("change", this.handleChange); }
        render() { return null; }
      }`,
    );
    const opaqueBeforeCleanup = runRule(
      classComponentMissingComponentWillUnmountTeardown,
      `class Listener extends React.Component {
        componentDidMount() { emitter.on("change", this.handleChange); }
        componentWillUnmount() { mayThrow(); emitter.off("change", this.handleChange); }
        render() { return null; }
      }`,
    );
    const afterCleanup = runRule(
      classComponentMissingComponentWillUnmountTeardown,
      `class Listener extends React.Component {
        componentDidMount() { emitter.on("change", this.handleChange); }
        componentWillUnmount() { emitter.off("change", this.handleChange); mayThrow(); }
        render() { return null; }
      }`,
    );
    expect(beforeCleanup.diagnostics).toHaveLength(1);
    expect(opaqueBeforeCleanup.diagnostics).toHaveLength(1);
    expect(afterCleanup.diagnostics).toHaveLength(0);
  });

  it("accepts proven non-throwing built-ins before unmount cleanup", () => {
    const result = runRule(
      classComponentMissingComponentWillUnmountTeardown,
      `const startedAt = performance.now();
      class Listener extends React.Component {
        componentDidMount() { emitter.on("change", this.handleChange); }
        componentWillUnmount() {
          console.info(Math.round(performance.now() - startedAt));
          emitter.off("change", this.handleChange);
        }
        render() { return null; }
      }`,
    );
    expect(result.diagnostics).toHaveLength(0);
  });

  it("does not trust dynamic, unknown, or shadowed console methods before cleanup", () => {
    const invalidSources = [
      `const method = "log";
      class Listener extends React.Component {
        componentDidMount() { emitter.on("change", this.handleChange); }
        componentWillUnmount() { console[method]("cleanup"); emitter.off("change", this.handleChange); }
        render() { return null; }
      }`,
      `class Listener extends React.Component {
        componentDidMount() { emitter.on("change", this.handleChange); }
        componentWillUnmount() { console.missing("cleanup"); emitter.off("change", this.handleChange); }
        render() { return null; }
      }`,
      `const console = { log() { throw new Error("failed"); } };
      class Listener extends React.Component {
        componentDidMount() { emitter.on("change", this.handleChange); }
        componentWillUnmount() { console.log("cleanup"); emitter.off("change", this.handleChange); }
        render() { return null; }
      }`,
    ];
    for (const source of invalidSources) {
      expect(
        runRule(classComponentMissingComponentWillUnmountTeardown, source).diagnostics,
      ).toHaveLength(1);
    }
  });

  it("flags cleanup that happens only after an await", () => {
    const result = runRule(
      classComponentMissingComponentWillUnmountTeardown,
      `class Listener extends React.Component {
        componentDidMount() { emitter.on("change", this.handleChange); }
        async componentWillUnmount() {
          await flush();
          emitter.off("change", this.handleChange);
        }
        render() { return null; }
      }`,
    );
    expect(result.diagnostics).toHaveLength(1);
  });

  it("flags acquisition after mount suspension but accepts acquisition before it", () => {
    const afterAwait = runRule(
      classComponentMissingComponentWillUnmountTeardown,
      `class Listener extends React.Component {
        async componentDidMount() {
          await prepare();
          emitter.on("change", this.handleChange);
        }
        componentWillUnmount() { emitter.off("change", this.handleChange); }
        render() { return null; }
      }`,
    );
    const beforeAwait = runRule(
      classComponentMissingComponentWillUnmountTeardown,
      `class Listener extends React.Component {
        async componentDidMount() {
          emitter.on("change", this.handleChange);
          await prepare();
        }
        componentWillUnmount() { emitter.off("change", this.handleChange); }
        render() { return null; }
      }`,
    );
    expect(afterAwait.diagnostics).toHaveLength(1);
    expect(beforeAwait.diagnostics).toHaveLength(0);
  });

  it.each([
    ["bare", `const schedule = setInterval;`],
    ["member", `const schedule = window.setInterval;`],
    ["destructured", `const { setInterval: schedule } = window;`],
  ])("recognizes readonly %s aliases of global timers", (_shape, declaration) => {
    const result = runRule(
      classComponentMissingComponentWillUnmountTeardown,
      `${declaration}
      class Clock extends React.Component {
        componentDidMount() { schedule(() => this.setState({ tick: true }), 1000); }
        render() { return null; }
      }`,
    );
    expect(result.diagnostics).toHaveLength(1);
  });

  it("flags when componentWillUnmount does not release the mounted resource", () => {
    const result = runRule(
      classComponentMissingComponentWillUnmountTeardown,
      `class C extends React.Component {
        componentDidMount() { window.addEventListener("resize", this.handleResize); }
        componentWillUnmount() { console.log("bye"); }
        render() { return null; }
      }`,
    );
    expect(result.diagnostics).toHaveLength(1);
    expect(result.diagnostics[0]?.message).toContain("without a matching teardown");
    expect(result.diagnostics[0]?.message).not.toContain("declares no `componentWillUnmount`");
  });

  it("flags when componentWillUnmount releases the resource only conditionally", () => {
    const result = runRule(
      classComponentMissingComponentWillUnmountTeardown,
      `class C extends React.Component {
        componentDidMount() { window.addEventListener("resize", this.handleResize); }
        componentWillUnmount() {
          if (this.enabled) window.removeEventListener("resize", this.handleResize);
        }
        render() { return null; }
      }`,
    );
    expect(result.diagnostics).toHaveLength(1);
  });

  it("recognizes quoted and computed lifecycle method names", () => {
    const result = runRule(
      classComponentMissingComponentWillUnmountTeardown,
      `class QuotedCleanup extends React.Component {
         "componentDidMount"() {
           window.addEventListener("resize", this.handleResize);
         }
         ["componentWillUnmount"]() {
           window.removeEventListener("resize", this.handleResize);
         }
         render() { return null; }
       }
       class ComputedMount extends React.Component {
         ["componentDidMount"] = () => {
           window.addEventListener("scroll", this.handleScroll);
         };
         render() { return null; }
       }`,
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(1);
  });

  it("still flags unrelated listeners when the class uses disposeOnUnmount", () => {
    const result = runRule(
      classComponentMissingComponentWillUnmountTeardown,
      `
      import { disposeOnUnmount } from "mobx-react";
      class C extends React.Component {
        componentDidMount() {
          disposeOnUnmount(this, reaction(() => this.value, () => {}));
          window.addEventListener("resize", this.handleResize);
        }
        render() { return null; }
      }
      `,
    );
    expect(result.diagnostics).toHaveLength(1);
  });

  it("accepts proven disposeOnUnmount cleanup for the acquired resource", () => {
    const aliasedImportListener = runRule(
      classComponentMissingComponentWillUnmountTeardown,
      `import { disposeOnUnmount as dispose } from "mobx-react";
       class C extends React.Component {
         componentDidMount() {
           window.addEventListener("resize", this.handleResize);
           dispose(this, () => window.removeEventListener("resize", this.handleResize));
         }
         render() { return null; }
       }`,
    );
    const namespaceTimer = runRule(
      classComponentMissingComponentWillUnmountTeardown,
      `import * as MobxReact from "mobx-react";
       class C extends React.Component {
         componentDidMount() {
           this.timer = setInterval(() => this.tick(), 1000);
           MobxReact.disposeOnUnmount(this, () => clearInterval(this.timer));
         }
         render() { return null; }
       }`,
    );
    const handlerOnlySubscription = runRule(
      classComponentMissingComponentWillUnmountTeardown,
      `import { disposeOnUnmount } from "mobx-react";
       class C extends React.Component {
         componentDidMount() {
           this.store.subscribe(this.handleChange);
           disposeOnUnmount(this, () => this.store.unsubscribe(this.handleChange));
         }
         render() { return null; }
       }`,
    );
    const onceSubscription = runRule(
      classComponentMissingComponentWillUnmountTeardown,
      `import { disposeOnUnmount } from "mobx-react";
       class C extends React.Component {
         componentDidMount() {
           this.bus.once("data", this.handleData);
           disposeOnUnmount(this, () => this.bus.off("data", this.handleData));
         }
         render() { return null; }
       }`,
    );
    expect(aliasedImportListener.diagnostics).toHaveLength(0);
    expect(namespaceTimer.diagnostics).toHaveLength(0);
    expect(handlerOnlySubscription.diagnostics).toHaveLength(0);
    expect(onceSubscription.diagnostics).toHaveLength(0);
  });

  it("requires disposeOnUnmount registration and release on every path after acquisition", () => {
    const conditionalRegistration = runRule(
      classComponentMissingComponentWillUnmountTeardown,
      `import { disposeOnUnmount } from "mobx-react";
       class C extends React.Component {
         componentDidMount() {
           window.addEventListener("resize", this.handleResize);
           if (this.enabled) {
             disposeOnUnmount(this, () =>
               window.removeEventListener("resize", this.handleResize),
             );
           }
         }
         render() { return null; }
       }`,
    );
    const conditionalRelease = runRule(
      classComponentMissingComponentWillUnmountTeardown,
      `import { disposeOnUnmount } from "mobx-react";
       class C extends React.Component {
         componentDidMount() {
           window.addEventListener("resize", this.handleResize);
           disposeOnUnmount(this, () => {
             if (this.enabled) {
               window.removeEventListener("resize", this.handleResize);
             }
           });
         }
         render() { return null; }
       }`,
    );
    expect(conditionalRegistration.diagnostics).toHaveLength(1);
    expect(conditionalRelease.diagnostics).toHaveLength(1);
  });

  it("requires proven disposeOnUnmount provenance, owner, and matching cleanup", () => {
    const localHomonym = runRule(
      classComponentMissingComponentWillUnmountTeardown,
      `const disposeOnUnmount = (owner, cleanup) => cleanup;
       class C extends React.Component {
         componentDidMount() {
           window.addEventListener("resize", this.handleResize);
           disposeOnUnmount(this, () => window.removeEventListener("resize", this.handleResize));
         }
         render() { return null; }
       }`,
    );
    const wrongOwner = runRule(
      classComponentMissingComponentWillUnmountTeardown,
      `import { disposeOnUnmount } from "mobx-react";
       class C extends React.Component {
         componentDidMount() {
           window.addEventListener("resize", this.handleResize);
           disposeOnUnmount(other, () => window.removeEventListener("resize", this.handleResize));
         }
         render() { return null; }
       }`,
    );
    const wrongListener = runRule(
      classComponentMissingComponentWillUnmountTeardown,
      `import { disposeOnUnmount } from "mobx-react";
       class C extends React.Component {
         componentDidMount() {
           window.addEventListener("resize", this.handleResize);
           disposeOnUnmount(this, () => window.removeEventListener("scroll", this.handleResize));
         }
         render() { return null; }
       }`,
    );
    const shadowedNamespace = runRule(
      classComponentMissingComponentWillUnmountTeardown,
      `import * as MobxReact from "mobx-react";
       class C extends React.Component {
         componentDidMount() {
           const MobxReact = fakeMobxReact;
           window.addEventListener("resize", this.handleResize);
           MobxReact.disposeOnUnmount(this, () => window.removeEventListener("resize", this.handleResize));
         }
         render() { return null; }
       }`,
    );
    const wrongSubscribeArity = runRule(
      classComponentMissingComponentWillUnmountTeardown,
      `import { disposeOnUnmount } from "mobx-react";
       class C extends React.Component {
         componentDidMount() {
           this.store.subscribe(this.handleChange);
           disposeOnUnmount(this, () => this.store.unsubscribe("data", this.handleChange));
         }
         render() { return null; }
       }`,
    );
    const wrongEvent = runRule(
      classComponentMissingComponentWillUnmountTeardown,
      `import { disposeOnUnmount } from "mobx-react";
       class C extends React.Component {
         componentDidMount() {
           this.bus.on("data", this.handleData);
           disposeOnUnmount(this, () => this.bus.off("other", this.handleData));
         }
         render() { return null; }
       }`,
    );
    const wrongHandler = runRule(
      classComponentMissingComponentWillUnmountTeardown,
      `import { disposeOnUnmount } from "mobx-react";
       class C extends React.Component {
         componentDidMount() {
           this.bus.once("data", this.handleData);
           disposeOnUnmount(this, () => this.bus.off("data", this.handleOther));
         }
         render() { return null; }
       }`,
    );
    const missingHandler = runRule(
      classComponentMissingComponentWillUnmountTeardown,
      `import { disposeOnUnmount } from "mobx-react";
       class C extends React.Component {
         componentDidMount() {
           this.bus.on("data");
           disposeOnUnmount(this, () => this.bus.off("data"));
         }
         render() { return null; }
       }`,
    );
    expect(localHomonym.diagnostics).toHaveLength(1);
    expect(wrongOwner.diagnostics).toHaveLength(1);
    expect(wrongListener.diagnostics).toHaveLength(1);
    expect(shadowedNamespace.diagnostics).toHaveLength(1);
    expect(wrongSubscribeArity.diagnostics).toHaveLength(1);
    expect(wrongEvent.diagnostics).toHaveLength(1);
    expect(wrongHandler.diagnostics).toHaveLength(1);
    expect(missingHandler.diagnostics).toHaveLength(1);
  });

  it("does not flag a pure data-fetch mount with no resource to release", () => {
    const result = runRule(
      classComponentMissingComponentWillUnmountTeardown,
      `
      class C extends React.Component {
        componentDidMount() {
          fetch("/api/data").then((r) => this.setState({ data: r }));
        }
        render() { return null; }
      }
      `,
    );
    expect(result.diagnostics).toHaveLength(0);
  });

  it("does not flag a new instance with no listener registration", () => {
    const result = runRule(
      classComponentMissingComponentWillUnmountTeardown,
      `
      class C extends React.Component {
        componentDidMount() {
          this.formatter = new Intl.NumberFormat("en-US");
        }
        render() { return null; }
      }
      `,
    );
    expect(result.diagnostics).toHaveLength(0);
  });

  it("flags window.setInterval in componentDidMount (TS number-timer-id idiom)", () => {
    const result = runRule(
      classComponentMissingComponentWillUnmountTeardown,
      `
      class Clock extends React.Component {
        componentDidMount() {
          this.timer = window.setInterval(() => this.tick(), 1000);
        }
        render() { return null; }
      }
      `,
    );
    expect(result.diagnostics).toHaveLength(1);
  });

  it("tracks transparent wrappers around global timer receivers", () => {
    const castGlobalReceiver = runRule(
      classComponentMissingComponentWillUnmountTeardown,
      `class Clock extends React.Component {
        componentDidMount() {
          (window as any).setInterval(() => this.tick(), 1000);
        }
        render() { return null; }
      }`,
    );
    const assertedGlobalReceiver = runRule(
      classComponentMissingComponentWillUnmountTeardown,
      `class Clock extends React.Component {
        componentDidMount() {
          window!.setInterval(() => this.tick(), 1000);
        }
        render() { return null; }
      }`,
    );
    const shadowedGlobalReceiver = runRule(
      classComponentMissingComponentWillUnmountTeardown,
      `const window = scheduler;
      class Clock extends React.Component {
        componentDidMount() {
          (window as any).setInterval(() => this.tick(), 1000);
        }
        render() { return null; }
      }`,
    );
    const unrelatedReceiver = runRule(
      classComponentMissingComponentWillUnmountTeardown,
      `class Clock extends React.Component {
        componentDidMount() {
          (scheduler as any).setInterval(() => this.tick(), 1000);
        }
        render() { return null; }
      }`,
    );
    expect(castGlobalReceiver.diagnostics).toHaveLength(1);
    expect(assertedGlobalReceiver.diagnostics).toHaveLength(1);
    expect(shadowedGlobalReceiver.diagnostics).toHaveLength(0);
    expect(unrelatedReceiver.diagnostics).toHaveLength(0);
  });

  it.each([
    ["setInterval", "clearTimeout(this.timer);"],
    ["setTimeout", "clearInterval(this.timer);"],
    ["window.setInterval", 'window["clearTimeout"](this.timer);'],
    ["window.setTimeout", "window.clearInterval(this.timer);"],
    ["self.setInterval", "self.clearTimeout(this.timer);"],
    ["globalThis.setTimeout", "clearInterval(this.timer);"],
    ["setInterval", "window.clearTimeout(this.timer);"],
    ["setTimeout", "self.clearInterval(this.timer);"],
    ["window.setTimeout", "globalThis.clearInterval(this.timer);"],
    ["globalThis.setInterval", "window.clearTimeout(this.timer);"],
    ["window.setInterval", 'self["clearTimeout"](this.timer);'],
    ["self.setTimeout", "window.clearInterval(this.timer);"],
    ["self.setInterval", "clearTimeout(this.timer);"],
    ["globalThis.setInterval", "global.clearTimeout(this.timer);"],
    ["globalThis.setTimeout", "global.clearInterval(this.timer);"],
    [
      "(window as Window).setInterval",
      "(globalThis as typeof globalThis).clearTimeout(this.timer);",
    ],
    ["global.setInterval", "globalThis.clearTimeout(this.timer);"],
    ["global.setTimeout", "globalThis.clearInterval(this.timer);"],
    ["global.setInterval", "clearTimeout(this.timer);"],
    ["setTimeout", "global.clearInterval(this.timer);"],
    [
      "globalThis.setInterval",
      "if (this.props.fast) window.clearTimeout(this.timer); else self.clearTimeout(this.timer);",
    ],
    [
      "setInterval",
      "if (this.props.fast) clearInterval(this.timer); else clearTimeout(this.timer);",
    ],
  ])("accepts shared native timer cleanup for %s with %s", (schedule, cleanup) => {
    const result = runRule(
      classComponentMissingComponentWillUnmountTeardown,
      `
      class Clock extends React.Component {
        componentDidMount() {
          this.timer = ${schedule}(() => this.setState({ tick: true }), 100);
        }
        componentWillUnmount() { ${cleanup} }
        render() { return null; }
      }
      `,
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(0);
  });

  it.each([
    ["", "clearTimeout(this.otherTimer);"],
    ["", "this.scheduler.clearTimeout(this.timer);"],
    ["", "window.clearTimeout(this.otherTimer);"],
    ["", "if (this.props.fast) window.clearTimeout(this.timer);"],
    ["", "this.timer = this.otherTimer; window.clearTimeout(this.timer);"],
    ["", "const owner = this; owner.timer = 0; window.clearTimeout(this.timer);"],
    ["self.clearTimeout = replacement;", "window.clearTimeout(this.timer);"],
    ["const owner = self; configure(owner);", "window.clearTimeout(this.timer);"],
    ["", "const clearTimeout = () => {}; clearTimeout(this.timer);"],
    ["", "const window = this.scheduler; window.clearTimeout(this.timer);"],
    ["", "if (this.props.fast) clearTimeout(this.timer);"],
    ["", "clearImmediate(this.timer);"],
    ["", "cancelAnimationFrame(this.timer);"],
    ["", "this.timer = this.otherTimer; clearTimeout(this.timer);"],
    ["", "clearTimeout?.(this.timer);"],
    ["", "clearTimeout(this.timer, throwNow());"],
    ["", "const owner = this; owner.timer = 0; clearTimeout(this.timer);"],
    ["", "Object.assign(this, { timer: 0 }); clearTimeout(this.timer);"],
    ["", "delete this.timer; clearTimeout(this.timer);"],
    ["", "this.reset(); clearTimeout(this.timer);"],
    [
      "const box = { host: globalThis }; box.host.clearTimeout = () => {};",
      "clearTimeout(this.timer);",
    ],
    [
      "let target; target = globalThis; target.clearTimeout = () => {};",
      "clearTimeout(this.timer);",
    ],
    ["globalThis.clearTimeout = () => {};", "globalThis.clearTimeout(this.timer);"],
    ["globalThis.clearTimeout = () => {};", "clearTimeout(this.timer);"],
    ["document.defaultView.clearTimeout = () => {};", "clearTimeout(this.timer);"],
    [
      'Object.defineProperty(frames, "clearTimeout", { value: () => {} });',
      "clearTimeout(this.timer);",
    ],
    [
      'Reflect.defineProperty(top, "clearTimeout", { value: () => {} });',
      "clearTimeout(this.timer);",
    ],
    ["Object.assign(parent, { clearTimeout: () => {} });", "clearTimeout(this.timer);"],
    [
      'const realm = frames; Object.defineProperty(realm, "clearTimeout", { value: () => {} });',
      "clearTimeout(this.timer);",
    ],
    [
      'Object.defineProperty(window.frames, "clearTimeout", { value: () => {} });',
      "clearTimeout(this.timer);",
    ],
    [
      'Reflect.defineProperty(globalThis.top, "clearTimeout", { value: () => {} });',
      "clearTimeout(this.timer);",
    ],
    ["Object.assign(self.parent, { clearTimeout: () => {} });", "clearTimeout(this.timer);"],
    [
      'const realm = "defaultView"; document[realm].clearTimeout = () => {};',
      "clearTimeout(this.timer);",
    ],
    ["document[realmKey][methodKey] = () => {};", "clearTimeout(this.timer);"],
    ['const method = "clearTimeout"; host[method] = () => {};', "clearTimeout(this.timer);"],
    ["const { defaultView: host } = ownerDocument; useHost(host);", "clearTimeout(this.timer);"],
    ["globalThis.window = otherWindow;", "window.clearTimeout(this.timer);"],
    ["globalThis.setInterval = customScheduler;", "clearTimeout(this.timer);"],
  ])("still reports an invalid cross-method cleanup: %s %s", (setup, cleanup) => {
    const result = runRule(
      classComponentMissingComponentWillUnmountTeardown,
      `
      ${setup}
      class Clock extends React.Component {
        componentDidMount() {
          this.timer = setInterval(() => this.setState({ tick: true }), 100);
        }
        componentWillUnmount() { ${cleanup} }
        render() { return null; }
      }
      `,
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(1);
  });

  it.each(["frames", "top", "parent"])("ignores a shadowed local timer realm name: %s", (name) => {
    const result = runRule(
      classComponentMissingComponentWillUnmountTeardown,
      `const ${name} = {};
      Object.defineProperty(${name}, "clearTimeout", { value: () => {} });
      class Clock extends React.Component {
        componentDidMount() { this.timer = setInterval(() => {}, 100); }
        componentWillUnmount() { clearTimeout(this.timer); }
        render() { return null; }
      }`,
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(0);
  });

  it("ignores non-reference realm names in properties, methods, and JSX", () => {
    const result = runRule(
      classComponentMissingComponentWillUnmountTeardown,
      `const record = { parent: 1, frames() { return 1; } };
      void record.parent;
      const marker = <span parent="label" />;
      class Clock extends React.Component {
        componentDidMount() { this.timer = setInterval(() => {}, 100); }
        componentWillUnmount() { clearTimeout(this.timer); }
        render() { return marker; }
      }`,
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(0);
  });

  it("preserves same-method cleanup despite an unrelated opaque clearer", () => {
    const result = runRule(
      classComponentMissingComponentWillUnmountTeardown,
      `Object.defineProperty(frames, "clearTimeout", { value: () => {} });
      class Clock extends React.Component {
        componentDidMount() { this.timer = setInterval(() => {}, 100); }
        componentWillUnmount() { clearInterval(this.timer); }
        render() { return null; }
      }`,
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(0);
  });

  it("does not accept a cross-method cleanup from an unrelated realm", () => {
    const result = runRule(
      classComponentMissingComponentWillUnmountTeardown,
      `class Clock extends React.Component {
        componentDidMount() { this.timer = setInterval(() => {}, 100); }
        componentWillUnmount() { otherRealm.clearTimeout(this.timer); }
        render() { return null; }
      }`,
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(1);
  });

  it.each([
    [
      "a loop",
      "for (let count = 0; count < 2; count += 1) this.timer = setInterval(() => {}, 100);",
      "",
    ],
    [
      "a repeated instance helper",
      "this.start(); this.start();",
      "start() { this.timer = setInterval(() => {}, 100); }",
    ],
    [
      "a repeated local helper",
      "const start = () => { this.timer = setInterval(() => {}, 100); }; start(); start();",
      "",
    ],
    [
      "a visible direct lifecycle invocation",
      "this.timer = setInterval(() => {}, 100);",
      "componentDidUpdate() { this.componentDidMount(); }",
    ],
  ])("does not accept a cross-method clear after %s", (_shape, mount, member) => {
    const result = runRule(
      classComponentMissingComponentWillUnmountTeardown,
      `
      class Clock extends React.Component {
        componentDidMount() { ${mount} }
        ${member}
        componentWillUnmount() { clearTimeout(this.timer); }
        render() { return null; }
      }
      `,
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(1);
  });

  it("accepts a single direct constructor timer with cross-method cleanup", () => {
    const result = runRule(
      classComponentMissingComponentWillUnmountTeardown,
      `
      class Clock extends React.Component {
        constructor(props) {
          super(props);
          this.timer = setInterval(() => {}, 100);
        }
        componentWillUnmount() { clearTimeout(this.timer); }
        render() { return null; }
      }
      `,
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(0);
  });

  it("accepts native window acquisition cleared through globalThis", () => {
    const result = runRule(
      classComponentMissingComponentWillUnmountTeardown,
      `
      class Clock extends React.Component {
        componentDidMount() {
          this.timer = window.setInterval(() => this.setState({ tick: true }), 100);
        }
        componentWillUnmount() { globalThis.clearTimeout(this.timer); }
        render() { return null; }
      }
      `,
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(0);
  });

  it.each([
    ["window.setInterval", "global.clearTimeout(this.timer);"],
    ["self.setTimeout", "global.clearInterval(this.timer);"],
    ["global.setInterval", "window.clearTimeout(this.timer);"],
    ["global.setTimeout", "self.clearInterval(this.timer);"],
    [
      "globalThis.setInterval",
      "if (this.props.fast) window.clearTimeout(this.timer); else global.clearTimeout(this.timer);",
    ],
  ])("keeps the timer warning without one provider on every path: %s %s", (schedule, cleanup) => {
    const result = runRule(
      classComponentMissingComponentWillUnmountTeardown,
      `class Clock extends React.Component {
        componentDidMount() {
          this.timer = ${schedule}(() => this.setState({ tick: true }), 100);
        }
        componentWillUnmount() { ${cleanup} }
        render() { return null; }
      }`,
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(1);
  });

  it("tracks transparent wrappers around timer callees", () => {
    const wrappedBareTimer = runRule(
      classComponentMissingComponentWillUnmountTeardown,
      `class Clock extends React.Component {
        componentDidMount() {
          (setInterval as typeof setInterval)(() => this.tick(), 1000);
        }
        render() { return null; }
      }`,
    );
    const wrappedGlobalTimer = runRule(
      classComponentMissingComponentWillUnmountTeardown,
      `class Clock extends React.Component {
        componentDidMount() {
          (window.setInterval as typeof window.setInterval)(() => this.tick(), 1000);
        }
        render() { return null; }
      }`,
    );
    expect(wrappedBareTimer.diagnostics).toHaveLength(1);
    expect(wrappedGlobalTimer.diagnostics).toHaveLength(1);
  });

  it("flags addListener on a module-scope emitter (React Native Keyboard idiom)", () => {
    const result = runRule(
      classComponentMissingComponentWillUnmountTeardown,
      `
      class C extends React.Component {
        componentDidMount() {
          this.subscription = Keyboard.addListener("keyboardDidShow", this.onShow);
        }
        render() { return null; }
      }
      `,
    );
    expect(result.diagnostics).toHaveLength(1);
  });

  it("flags a listener on a local emitter that escapes onto this", () => {
    const result = runRule(
      classComponentMissingComponentWillUnmountTeardown,
      `
      class Legend extends React.Component {
        componentDidMount() {
          const network = new Network(this.container, data, options);
          network.on("beforeDrawing", (ctx) => this.draw(ctx));
          this.network = network;
        }
        render() { return null; }
      }
      `,
    );
    expect(result.diagnostics).toHaveLength(1);
  });

  it("tracks transparent wrappers when a mount-local emitter escapes", () => {
    const castEscape = runRule(
      classComponentMissingComponentWillUnmountTeardown,
      `class Legend extends React.Component {
        componentDidMount() {
          const network = new Network();
          network.on("draw", this.draw);
          this.network = network as Network;
        }
        render() { return null; }
      }`,
    );
    const assertedEscape = runRule(
      classComponentMissingComponentWillUnmountTeardown,
      `class Legend extends React.Component {
        componentDidMount() {
          const network = new Network();
          network.on("draw", this.draw);
          this.network = network!;
        }
        render() { return null; }
      }`,
    );
    const unrelatedAssignment = runRule(
      classComponentMissingComponentWillUnmountTeardown,
      `class Legend extends React.Component {
        componentDidMount() {
          const network = new Network();
          network.on("draw", this.draw);
          this.network = externalNetwork as Network;
        }
        render() { return null; }
      }`,
    );
    expect(castEscape.diagnostics).toHaveLength(1);
    expect(assertedEscape.diagnostics).toHaveLength(1);
    expect(unrelatedAssignment.diagnostics).toHaveLength(0);
  });

  it("tracks mount-local receivers and escapes by binding identity", () => {
    const shadowedLocalReceiver = runRule(
      classComponentMissingComponentWillUnmountTeardown,
      `class Legend extends React.Component {
         componentDidMount() {
           const network = externalNetwork;
           { const network = new Network(); void network; }
           network.on("draw", this.draw);
         }
         render() { return null; }
       }`,
    );
    const shadowedEscape = runRule(
      classComponentMissingComponentWillUnmountTeardown,
      `class Legend extends React.Component {
         componentDidMount() {
           const network = new Network();
           { const network = externalNetwork; this.network = network; }
           network.on("draw", this.draw);
         }
         render() { return null; }
       }`,
    );
    expect(shadowedLocalReceiver.diagnostics).toHaveLength(1);
    expect(shadowedEscape.diagnostics).toHaveLength(0);
  });

  it("does not flag a listener on an emitter constructed locally in the mount body (Algolia places idiom)", () => {
    const result = runRule(
      classComponentMissingComponentWillUnmountTeardown,
      `
      class C extends React.Component {
        componentDidMount() {
          const autocomplete = places({ container: this.input });
          autocomplete.on("change", (event) => this.props.onChange(event.suggestion));
        }
        render() { return null; }
      }
      `,
    );
    expect(result.diagnostics).toHaveLength(0);
  });

  it("tracks transparent wrappers around mount-local factory callees", () => {
    const result = runRule(
      classComponentMissingComponentWillUnmountTeardown,
      `class Search extends React.Component {
         componentDidMount() {
           const autocomplete = (places as typeof places)({ container: this.input });
           autocomplete.on("change", this.onChange);
         }
         render() { return null; }
       }`,
    );
    expect(result.diagnostics).toHaveLength(0);
  });

  it("does not flag the lodash _.once function-factory idiom in a constructor", () => {
    const result = runRule(
      classComponentMissingComponentWillUnmountTeardown,
      `
      class C extends React.Component {
        constructor(props) {
          super(props);
          this.trackFirstOpen = _.once(() => trackEvent("open"));
        }
        render() { return null; }
      }
      `,
    );
    expect(result.diagnostics).toHaveLength(0);
  });

  it("flags an addEventListener with { once: true } because it can outlive an unmount", () => {
    const result = runRule(
      classComponentMissingComponentWillUnmountTeardown,
      `
      class C extends React.Component {
        componentDidMount() {
          window.addEventListener("load", this.onLoad, { once: true });
        }
        render() { return null; }
      }
      `,
    );
    expect(result.diagnostics).toHaveLength(1);
  });

  it("recognizes a static computed once option key", () => {
    const result = runRule(
      classComponentMissingComponentWillUnmountTeardown,
      `
      class C extends React.Component {
        componentDidMount() {
          window.addEventListener("load", this.onLoad, { [\`once\`]: true });
        }
        render() { return null; }
      }
      `,
    );
    expect(result.diagnostics).toHaveLength(1);
  });

  it("does not flag a listener on a ref-owned DOM node (dies with the component)", () => {
    const result = runRule(
      classComponentMissingComponentWillUnmountTeardown,
      `
      class Chart extends React.Component {
        containerRef = React.createRef();
        componentDidMount() {
          this.containerRef.current.addEventListener("wheel", this.handleWheel);
        }
        handleWheel = () => {};
        render() {
          return <div ref={this.containerRef} />;
        }
      }
      `,
    );
    expect(result.diagnostics).toHaveLength(0);
  });

  it("does not flag a listener on a non-null asserted ref-owned DOM node", () => {
    const result = runRule(
      classComponentMissingComponentWillUnmountTeardown,
      `
      class Chart extends React.Component {
        containerRef = React.createRef();
        componentDidMount() {
          this.containerRef.current!.addEventListener("wheel", this.handleWheel);
        }
        handleWheel = () => {};
        render() {
          return <div ref={this.containerRef} />;
        }
      }
      `,
    );
    expect(result.diagnostics).toHaveLength(0);
  });

  it("tracks stable aliases of ref-owned DOM receivers", () => {
    const refAlias = runRule(
      classComponentMissingComponentWillUnmountTeardown,
      `class Chart extends React.Component {
        containerRef = React.createRef();
        componentDidMount() {
          const container = (this.containerRef.current as HTMLElement)!;
          const localContainer = container;
          localContainer.addEventListener("wheel", this.handleWheel);
        }
        handleWheel = () => {};
        render() { return <div ref={this.containerRef} />; }
      }`,
    );
    const documentAlias = runRule(
      classComponentMissingComponentWillUnmountTeardown,
      `class Chart extends React.Component {
        componentDidMount() {
          const target = document.body;
          target.addEventListener("wheel", this.handleWheel);
        }
        handleWheel = () => {};
        render() { return null; }
      }`,
    );
    const windowAlias = runRule(
      classComponentMissingComponentWillUnmountTeardown,
      `class Chart extends React.Component {
        componentDidMount() {
          const target = window;
          target.addEventListener("wheel", this.handleWheel);
        }
        handleWheel = () => {};
        render() { return null; }
      }`,
    );
    const reassignedRefAlias = runRule(
      classComponentMissingComponentWillUnmountTeardown,
      `class Chart extends React.Component {
        containerRef = React.createRef();
        componentDidMount() {
          let target = this.containerRef.current;
          target = document.body;
          target.addEventListener("wheel", this.handleWheel);
        }
        handleWheel = () => {};
        render() { return <div ref={this.containerRef} />; }
      }`,
    );
    expect(refAlias.diagnostics).toHaveLength(0);
    expect(documentAlias.diagnostics).toHaveLength(1);
    expect(windowAlias.diagnostics).toHaveLength(1);
    expect(reassignedRefAlias.diagnostics).toHaveLength(1);
  });

  it("requires ref-owned listener receivers to originate from a stable class createRef field", () => {
    const importedCreateRef = runRule(
      classComponentMissingComponentWillUnmountTeardown,
      `import { createRef as makeRef } from "react";
      class Chart extends React.Component {
        containerRef = makeRef();
        componentDidMount() {
          const container = this.containerRef.current;
          container.addEventListener("wheel", this.handleWheel);
        }
        handleWheel = () => {};
        render() { return <div ref={this.containerRef} />; }
      }`,
    );
    const propRef = runRule(
      classComponentMissingComponentWillUnmountTeardown,
      `class Chart extends React.Component {
        componentDidMount() {
          this.props.containerRef.current.addEventListener("wheel", this.handleWheel);
        }
        handleWheel = () => {};
        render() { return null; }
      }`,
    );
    const externalRef = runRule(
      classComponentMissingComponentWillUnmountTeardown,
      `const externalRef = { current: window };
      class Chart extends React.Component {
        componentDidMount() {
          externalRef.current.addEventListener("wheel", this.handleWheel);
        }
        handleWheel = () => {};
        render() { return null; }
      }`,
    );
    const arbitraryCurrentField = runRule(
      classComponentMissingComponentWillUnmountTeardown,
      `class Chart extends React.Component {
        containerRef = { current: window };
        componentDidMount() {
          this.containerRef.current.addEventListener("wheel", this.handleWheel);
        }
        handleWheel = () => {};
        render() { return null; }
      }`,
    );
    const callDerivedReceiver = runRule(
      classComponentMissingComponentWillUnmountTeardown,
      `class Chart extends React.Component {
        containerRef = React.createRef();
        componentDidMount() {
          wrap(this.containerRef.current).on("change", this.handleChange);
        }
        handleChange = () => {};
        render() { return <div ref={this.containerRef} />; }
      }`,
    );
    const reassignedClassRef = runRule(
      classComponentMissingComponentWillUnmountTeardown,
      `class Chart extends React.Component {
        containerRef = React.createRef();
        componentDidMount() {
          this.containerRef = this.props.containerRef;
          this.containerRef.current.addEventListener("wheel", this.handleWheel);
        }
        handleWheel = () => {};
        render() { return null; }
      }`,
    );
    expect(importedCreateRef.diagnostics).toHaveLength(0);
    expect(propRef.diagnostics).toHaveLength(1);
    expect(externalRef.diagnostics).toHaveLength(1);
    expect(arbitraryCurrentField.diagnostics).toHaveLength(1);
    expect(callDerivedReceiver.diagnostics).toHaveLength(1);
    expect(reassignedClassRef.diagnostics).toHaveLength(1);
  });

  it("does not flag a non-null asserted mount-local listener receiver", () => {
    const result = runRule(
      classComponentMissingComponentWillUnmountTeardown,
      `
      class Chart extends React.Component {
        componentDidMount() {
          const emitter = new Emitter();
          emitter!.on("change", this.handleChange);
        }
        handleChange = () => {};
        render() { return null; }
      }
      `,
    );
    expect(result.diagnostics).toHaveLength(0);
  });

  it("flags a non-null asserted external listener receiver", () => {
    const result = runRule(
      classComponentMissingComponentWillUnmountTeardown,
      `
      class Chart extends React.Component {
        componentDidMount() {
          external!.addEventListener("change", this.handleChange);
        }
        handleChange = () => {};
        render() { return null; }
      }
      `,
    );
    expect(result.diagnostics).toHaveLength(1);
  });

  it("does not flag a plain (non-React) class that registers a listener", () => {
    const result = runRule(
      classComponentMissingComponentWillUnmountTeardown,
      `
      class Store {
        componentDidMount() {
          this.emitter.on("change", this.handle);
        }
      }
      `,
    );
    expect(result.diagnostics).toHaveLength(0);
  });

  it("stays quiet: setTimeout deferring a focus nudge through a named instance method", () => {
    const result = runRule(
      classComponentMissingComponentWillUnmountTeardown,
      `class SearchModal extends React.Component {
  inputRef = React.createRef();
  focusInput = () => {
    this.inputRef.current?.focus();
  };
  componentDidMount() {
    setTimeout(() => this.focusInput(), 0);
  }
  render() {
    return <input ref={this.inputRef} />;
  }
}`,
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(0);
  });

  it("stays quiet: setTimeout deferring scroll-to-bottom through an instance method (chat UI)", () => {
    const result = runRule(
      classComponentMissingComponentWillUnmountTeardown,
      `class MessageList extends React.Component {
  bottomRef = React.createRef();
  scrollToBottom = () => {
    this.bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  };
  componentDidMount() {
    setTimeout(() => this.scrollToBottom(), 0);
  }
  render() {
    return <div ref={this.bottomRef} />;
  }
}`,
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(0);
  });

  it("does not flag call-derived d3 selections rooted in a class-owned ref", () => {
    const result = runRule(
      classComponentMissingComponentWillUnmountTeardown,
      `class BarChart extends React.Component {
  svgRef = React.createRef();
  componentDidMount() {
    d3.select(this.svgRef.current)
      .selectAll("rect")
      .data(this.props.data)
      .enter()
      .append("rect")
      .on("mouseover", (event, datum) => this.props.onBarHover(datum));
  }
  render() {
    return <svg ref={this.svgRef} />;
  }
}`,
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(0);
  });

  it("does not flag call-derived d3 selections rooted at a non-null asserted ref", () => {
    const result = runRule(
      classComponentMissingComponentWillUnmountTeardown,
      `class BarChart extends React.Component {
  svgRef = React.createRef();
  componentDidMount() {
    d3.select(this.svgRef.current!)
      .selectAll("rect")
      .on("mouseover", this.props.onBarHover);
  }
  render() {
    return <svg ref={this.svgRef} />;
  }
}`,
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(0);
  });

  it("stays quiet: Destructured mount-local emitter that never escapes", () => {
    const result = runRule(
      classComponentMissingComponentWillUnmountTeardown,
      `class AddressField extends React.Component {
  componentDidMount() {
    const { autocomplete } = initPlaces({ container: this.input });
    autocomplete.on("change", (event) => this.props.onChange(event.suggestion));
  }
  render() {
    return null;
  }
}`,
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(0);
  });

  it("stays quiet: Listener added and synchronously removed in the same mount body (passive-support detection)", () => {
    const result = runRule(
      classComponentMissingComponentWillUnmountTeardown,
      `class ScrollArea extends React.Component {
  noop = () => {};
  componentDidMount() {
    let supportsPassive = false;
    try {
      const options = Object.defineProperty({}, "passive", {
        get() {
          supportsPassive = true;
          return true;
        },
      });
      window.addEventListener("test-passive", this.noop, options);
      window.removeEventListener("test-passive", this.noop, options);
    } catch (error) {}
    this.supportsPassive = supportsPassive;
  }
  render() {
    return null;
  }
}`,
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(0);
  });

  it("stays quiet when a listener is synchronously removed with the same static template event", () => {
    const result = runRule(
      classComponentMissingComponentWillUnmountTeardown,
      `class ScrollArea extends React.Component {
        noop = () => {};
        componentDidMount() {
          window.addEventListener(\`resize\`, this.noop);
          window.removeEventListener(\`resize\`, this.noop);
        }
        render() { return null; }
      }`,
    );
    expect(result.diagnostics).toHaveLength(0);
  });

  it.each(["undefined", "null", "0", "{ capture: undefined }"])(
    "normalizes a statically false capture option %s",
    (captureOption) => {
      const result = runRule(
        classComponentMissingComponentWillUnmountTeardown,
        `class Listener extends React.Component {
          componentDidMount() {
            window.addEventListener("resize", this.handleResize, ${captureOption});
          }
          componentWillUnmount() {
            window.removeEventListener("resize", this.handleResize);
          }
          render() { return null; }
        }`,
      );
      expect(result.diagnostics).toHaveLength(0);
    },
  );

  it("flags mismatched capture values when the registration key is statically computed", () => {
    const result = runRule(
      classComponentMissingComponentWillUnmountTeardown,
      `class ScrollArea extends React.Component {
        noop = () => {};
        componentDidMount() {
          window.addEventListener("resize", this.noop, { [\`capture\`]: true });
          window.removeEventListener("resize", this.noop, { capture: false });
        }
        render() { return null; }
      }`,
    );
    expect(result.diagnostics).toHaveLength(1);
  });

  it("flags a { once: true } listener whose options object lives in a variable", () => {
    const result = runRule(
      classComponentMissingComponentWillUnmountTeardown,
      `class SplashScreen extends React.Component {
  reveal = () => this.setState({ visible: true });
  componentDidMount() {
    const listenerOptions = { once: true };
    window.addEventListener("animationend", this.reveal, listenerOptions);
  }
  render() {
    return null;
  }
}`,
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(1);
  });

  it("flags listeners registered through nested mount-local helpers invoked synchronously (cboard connection-status idiom)", () => {
    const result = runRule(
      classComponentMissingComponentWillUnmountTeardown,
      `class AppContainer extends Component {
        componentDidMount() {
          const configureConnectionStatus = () => {
            const { updateConnectivity } = this.props;
            const setAsOnline = () => {
              updateConnectivity({ isConnected: true });
            };
            const setAsOffline = () => {
              updateConnectivity({ isConnected: false });
            };
            const addConnectionEventListeners = () => {
              window.addEventListener('offline', setAsOffline);
              window.addEventListener('online', setAsOnline);
            };
            const setCurrentConnectionStatus = () => {
              if (!navigator.onLine) {
                setAsOffline();
                return;
              }
              setAsOnline();
            };
            setCurrentConnectionStatus();
            addConnectionEventListeners();
          };
          configureConnectionStatus();
        }
        render() { return null; }
      }`,
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(1);
  });

  it("flags a one-level mount-local helper that registers a window listener", () => {
    const result = runRule(
      classComponentMissingComponentWillUnmountTeardown,
      `class Tracker extends React.Component {
        componentDidMount() {
          function attachScrollListener() {
            window.addEventListener('scroll', this.onScroll);
          }
          attachScrollListener();
        }
        render() { return null; }
      }`,
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(1);
  });

  it("follows wrapped mount helpers, aliases, and iterator callees", () => {
    const wrappedHelper = runRule(
      classComponentMissingComponentWillUnmountTeardown,
      `class C extends React.Component {
         componentDidMount() {
           const attach = () => window.addEventListener("resize", this.onResize);
           (attach as typeof attach)();
         }
         render() { return null; }
       }`,
    );
    const wrappedAlias = runRule(
      classComponentMissingComponentWillUnmountTeardown,
      `class C extends React.Component {
         componentDidMount() {
           const attach = () => window.addEventListener("resize", this.onResize);
           const alias = attach as typeof attach;
           alias();
         }
         render() { return null; }
       }`,
    );
    const wrappedIterator = runRule(
      classComponentMissingComponentWillUnmountTeardown,
      `class C extends React.Component {
         componentDidMount() {
           ([window].forEach as typeof Array.prototype.forEach)(
             (target) => target.addEventListener("resize", this.onResize),
           );
         }
         render() { return null; }
       }`,
    );
    expect(wrappedHelper.diagnostics).toHaveLength(1);
    expect(wrappedAlias.diagnostics).toHaveLength(1);
    expect(wrappedIterator.diagnostics).toHaveLength(1);
  });

  it("does not flag a mount-local helper that is only stored for later, never invoked at mount", () => {
    const result = runRule(
      classComponentMissingComponentWillUnmountTeardown,
      `class LazyAttach extends React.Component {
        componentDidMount() {
          const attach = () => {
            window.addEventListener('resize', this.onResize);
          };
          this.attach = attach;
        }
        render() { return null; }
      }`,
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(0);
  });

  it("does not flag a synchronously invoked helper listening on its own local emitter", () => {
    const result = runRule(
      classComponentMissingComponentWillUnmountTeardown,
      `class AddressField extends React.Component {
        componentDidMount() {
          const setupAutocomplete = () => {
            const autocomplete = places({ container: this.input });
            autocomplete.on('change', (event) => this.props.onChange(event.suggestion));
          };
          setupAutocomplete();
        }
        render() { return null; }
      }`,
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(0);
  });

  it("still flags a setTimeout whose instance method sets state", () => {
    const result = runRule(
      classComponentMissingComponentWillUnmountTeardown,
      `class Banner extends React.Component {
         show = () => this.setState({ visible: true });
         componentDidMount() {
           setTimeout(() => this.show(), 3000);
         }
         render() {
           return null;
         }
       }`,
    );
    expect(result.diagnostics).toHaveLength(1);
  });

  it("flags a setTimeout whose instance method transitively reaches setState", () => {
    const result = runRule(
      classComponentMissingComponentWillUnmountTeardown,
      `class Banner extends React.Component {
         show = () => this.reveal();
         reveal = () => this.setState({ visible: true });
         componentDidMount() { setTimeout(() => this.show(), 3000); }
         render() { return null; }
       }`,
    );
    expect(result.diagnostics).toHaveLength(1);
  });

  it("flags a setTimeout bound to an instance method that sets state", () => {
    const result = runRule(
      classComponentMissingComponentWillUnmountTeardown,
      `class Banner extends React.Component {
         tick() { this.setState({ visible: true }); }
         componentDidMount() { setTimeout(this.tick.bind(this), 3000); }
         render() { return null; }
       }`,
    );
    expect(result.diagnostics).toHaveLength(1);
  });

  it("flags wrapped bind callees for instance methods that set state", () => {
    const castBind = runRule(
      classComponentMissingComponentWillUnmountTeardown,
      `class Banner extends React.Component {
         tick() { this.setState({ visible: true }); }
         componentDidMount() {
           setTimeout((this.tick.bind as typeof this.tick.bind)(this), 3000);
         }
         render() { return null; }
       }`,
    );
    const assertedBind = runRule(
      classComponentMissingComponentWillUnmountTeardown,
      `class Banner extends React.Component {
         tick() { this.setState({ visible: true }); }
         componentDidMount() {
           setTimeout(this.tick.bind!(this), 3000);
         }
         render() { return null; }
       }`,
    );
    expect(castBind.diagnostics).toHaveLength(1);
    expect(assertedBind.diagnostics).toHaveLength(1);
  });

  it("flags a setTimeout callback reached through local aliases", () => {
    const result = runRule(
      classComponentMissingComponentWillUnmountTeardown,
      `class Banner extends React.Component {
         tick() { this.setState({ visible: true }); }
         componentDidMount() {
           const callback = this.tick.bind(this);
           const callbackAlias = callback;
           setTimeout(callbackAlias, 3000);
         }
         render() { return null; }
       }`,
    );
    expect(result.diagnostics).toHaveLength(1);
  });

  it("flags a mount listener registered inside a synchronous iterator callback", () => {
    const result = runRule(
      classComponentMissingComponentWillUnmountTeardown,
      `class Tracker extends React.Component {
         componentDidMount() {
           [window].forEach((target) => target.addEventListener("scroll", this.onScroll));
         }
         render() { return null; }
       }`,
    );
    expect(result.diagnostics).toHaveLength(1);
  });

  it("still flags a window listener added with no removal anywhere", () => {
    const result = runRule(
      classComponentMissingComponentWillUnmountTeardown,
      `class Tracker extends React.Component {
         onScroll = () => this.setState({ y: window.scrollY });
         componentDidMount() {
           window.addEventListener("scroll", this.onScroll);
         }
         render() {
           return null;
         }
       }`,
    );
    expect(result.diagnostics).toHaveLength(1);
  });

  it("tracks static computed listener and timer method names", () => {
    const result = runRule(
      classComponentMissingComponentWillUnmountTeardown,
      `class ComputedInterval extends React.Component {
         componentDidMount() {
           window["setInterval"](this.tick, 1000);
         }
         render() { return null; }
       }
       class ComputedPair extends React.Component {
         componentDidMount() {
           window["addEventListener"]("resize", this.resize);
           window[\`removeEventListener\`]("resize", this.resize);
         }
         render() { return null; }
       }
       class ComputedTimeoutMutation extends React.Component {
         componentDidMount() {
           window["setTimeout"](() => this["setState"]({ ready: true }), 100);
         }
         render() { return null; }
       }
       class ComputedWrongRemoval extends React.Component {
         componentDidMount() {
           window["addEventListener"]("resize", this.resize);
           window[\`removeEventListener\`]("scroll", this.resize);
         }
         render() { return null; }
       }`,
    );
    expect(result.diagnostics).toHaveLength(3);
  });

  it("resolves stable option bindings at the registration point", () => {
    const result = runRule(
      classComponentMissingComponentWillUnmountTeardown,
      `const outerOptions = { once: true };
       class CaptureMismatch extends React.Component {
         componentDidMount() {
           const captureOptions = { capture: true };
           window.addEventListener("resize", this.resize, captureOptions);
           window.removeEventListener("resize", this.resize, { capture: false });
         }
         render() { return null; }
       }
       class MutatedBeforeRegistration extends React.Component {
         componentDidMount() {
           const options = { once: true };
           options.once = false;
           window.addEventListener("load", this.load, options);
         }
         render() { return null; }
       }
       class MutatedAfterRegistration extends React.Component {
         componentDidMount() {
           const options = { once: true };
           window.addEventListener("load", this.load, options);
           options.once = false;
         }
         render() { return null; }
       }
       class ShadowedOptions extends React.Component {
         componentDidMount() {
           const outerOptions = { once: false };
           window.addEventListener("load", this.load, outerOptions);
         }
         render() { return null; }
       }`,
    );
    expect(result.diagnostics).toHaveLength(4);
  });

  it("tracks state mutation through transparent this wrappers", () => {
    const result = runRule(
      classComponentMissingComponentWillUnmountTeardown,
      `class AssertedThis extends React.Component {
         componentDidMount() {
           setTimeout(() => {
             const update = () => (this as any).setState({ ready: true });
             update();
           }, 100);
         }
         render() { return null; }
       }
       class NonNullThis extends React.Component {
         componentDidMount() {
           setTimeout(() => {
             const update = () => this!.setState({ ready: true });
             update();
           }, 100);
         }
         render() { return null; }
       }`,
    );
    expect(result.diagnostics).toHaveLength(2);
  });

  it("tracks state mutation through transparent callee wrappers", () => {
    const result = runRule(
      classComponentMissingComponentWillUnmountTeardown,
      `class DirectMutation extends React.Component {
         componentDidMount() {
           setTimeout(() => {
             (this.setState as typeof this.setState)({ ready: true });
           }, 100);
         }
         render() { return null; }
       }
       class HelperMutation extends React.Component {
         refresh = () => (this.setState as typeof this.setState)({ ready: true });
         componentDidMount() {
           setTimeout(() => (this.refresh as typeof this.refresh)(), 100);
         }
         render() { return null; }
       }`,
    );
    expect(result.diagnostics).toHaveLength(2);
  });

  it("treats owned setState wrappers as component mutations", () => {
    const result = runRule(
      classComponentMissingComponentWillUnmountTeardown,
      `class Banner extends React.Component {
         setState(nextState) {
           super.setState(nextState);
         }
         componentDidMount() {
           setTimeout(() => this.setState({ ready: true }), 100);
         }
         render() { return null; }
       }`,
    );
    expect(result.diagnostics).toHaveLength(1);
  });

  it("tracks forceUpdate helpers and transparent bound this arguments", () => {
    const result = runRule(
      classComponentMissingComponentWillUnmountTeardown,
      `class ForceUpdater extends React.Component {
         refresh = () => this.forceUpdate();
         componentDidMount() {
           setTimeout(() => this.refresh(), 100);
         }
         render() { return null; }
       }
       class NonNullBoundThis extends React.Component {
         refresh = () => this.setState({ ready: true });
         componentDidMount() {
           setTimeout(this.refresh.bind(this!), 100);
         }
         render() { return null; }
       }
       class AssertedBoundThis extends React.Component {
         refresh = () => this.setState({ ready: true });
         componentDidMount() {
           setTimeout(this.refresh.bind(this as any), 100);
         }
         render() { return null; }
       }
       class WrongBoundReceiver extends React.Component {
         refresh = () => this.setState({ ready: true });
         componentDidMount() {
           setTimeout(this.refresh.bind(other), 100);
         }
         render() { return null; }
       }`,
    );
    expect(result.diagnostics).toHaveLength(3);
  });

  it("flags a mount-local emitter that escapes through an unknown call", () => {
    const result = runRule(
      classComponentMissingComponentWillUnmountTeardown,
      `import React from "react";
       class Panel extends React.Component {
         componentDidMount() {
           const emitter = new EventTarget();
           registry.add(emitter);
           emitter.addEventListener("change", () => this.setState({ ready: true }));
         }
         render() { return null; }
       }`,
    );
    expect(result.diagnostics).toHaveLength(1);
  });

  it("ignores a shadowed runInAction that does not mutate the component", () => {
    const result = runRule(
      classComponentMissingComponentWillUnmountTeardown,
      `import React from "react";
       const runInAction = (callback) => callback();
       class Panel extends React.Component {
         componentDidMount() {
           setTimeout(() => runInAction(() => console.log("done")), 100);
         }
         render() { return null; }
       }`,
    );
    expect(result.diagnostics).toHaveLength(0);
  });

  it("ignores a local runInAction shadowing the MobX import", () => {
    const result = runRule(
      classComponentMissingComponentWillUnmountTeardown,
      `import React from "react";
       import { runInAction } from "mobx";
       class Panel extends React.Component {
         componentDidMount() {
           const runInAction = (callback) => callback();
           setTimeout(() => runInAction(() => console.log("done")), 100);
         }
         render() { return null; }
       }`,
    );
    expect(result.diagnostics).toHaveLength(0);
  });

  it("ignores component mutations inside an uninvoked nested class helper", () => {
    const result = runRule(
      classComponentMissingComponentWillUnmountTeardown,
      `import React from "react";
       class Panel extends React.Component {
         componentDidMount() {
           setTimeout(() => this.logReady(), 100);
         }
         logReady() {
           const unused = () => this.setState({ ready: true });
           console.log("ready");
         }
         render() { return null; }
       }`,
    );
    expect(result.diagnostics).toHaveLength(0);
  });

  it("accepts an earlier await whose branch exits before acquisition", () => {
    const exclusiveAwait = runRule(
      classComponentMissingComponentWillUnmountTeardown,
      `class Listener extends React.Component {
         async componentDidMount() {
           if (this.skip) {
             await prepare();
             return;
           }
           emitter.on("change", this.handleChange);
         }
         componentWillUnmount() { emitter.off("change", this.handleChange); }
         render() { return null; }
       }`,
    );
    const flowingAwait = runRule(
      classComponentMissingComponentWillUnmountTeardown,
      `class Listener extends React.Component {
         async componentDidMount() {
           if (this.prepare) await prepare();
           emitter.on("change", this.handleChange);
         }
         componentWillUnmount() { emitter.off("change", this.handleChange); }
         render() { return null; }
       }`,
    );
    expect(exclusiveAwait.diagnostics).toHaveLength(0);
    expect(flowingAwait.diagnostics).toHaveLength(1);
  });

  it("propagates suspension state through invoked class helpers", () => {
    const afterAwait = runRule(
      classComponentMissingComponentWillUnmountTeardown,
      `class Listener extends React.Component {
         async componentDidMount() {
           await prepare();
           this.attach();
         }
         attach() { emitter.on("change", this.handleChange); }
         componentWillUnmount() { emitter.off("change", this.handleChange); }
         render() { return null; }
       }`,
    );
    const beforeAwait = runRule(
      classComponentMissingComponentWillUnmountTeardown,
      `class Listener extends React.Component {
         async componentDidMount() {
           this.attach();
           await prepare();
         }
         attach() { emitter.on("change", this.handleChange); }
         componentWillUnmount() { emitter.off("change", this.handleChange); }
         render() { return null; }
       }`,
    );
    expect(afterAwait.diagnostics).toHaveLength(1);
    expect(beforeAwait.diagnostics).toHaveLength(0);
  });

  it("propagates suspension state through invoked local helpers", () => {
    const afterAwait = runRule(
      classComponentMissingComponentWillUnmountTeardown,
      `class Listener extends React.Component {
         async componentDidMount() {
           const attach = () => emitter.on("change", this.handleChange);
           await prepare();
           attach();
         }
         componentWillUnmount() { emitter.off("change", this.handleChange); }
         render() { return null; }
       }`,
    );
    const beforeAwait = runRule(
      classComponentMissingComponentWillUnmountTeardown,
      `class Listener extends React.Component {
         async componentDidMount() {
           const attach = () => emitter.on("change", this.handleChange);
           attach();
           await prepare();
         }
         componentWillUnmount() { emitter.off("change", this.handleChange); }
         render() { return null; }
       }`,
    );
    expect(afterAwait.diagnostics).toHaveLength(1);
    expect(beforeAwait.diagnostics).toHaveLength(0);
  });

  it.each([false, true])(
    "keeps cyclic helper suspension queries stable (suspended: %s)",
    (suspended) => {
      const result = runRule(
        classComponentMissingComponentWillUnmountTeardown,
        `class Listener extends React.Component {
         async componentDidMount() {
           ${suspended ? "await prepare();" : ""}
           this.attach();
         }
         attach() {
           this.forward();
           emitter.on("change", this.handleChange);
           emitter.on("resize", this.handleResize);
         }
         forward() { this.attach(); }
         componentWillUnmount() {
           emitter.off("change", this.handleChange);
           emitter.off("resize", this.handleResize);
         }
         render() { return null; }
       }`,
      );
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics).toHaveLength(suspended ? 1 : 0);
    },
  );

  it.each([false, true])(
    "separates constructor and mount suspension results (mount first: %s)",
    (mountFirst) => {
      const constructor = `constructor(props) { super(props); this.attach(); }`;
      const mount = `async componentDidMount() { await prepare(); this.attach(); }`;
      const result = runRule(
        classComponentMissingComponentWillUnmountTeardown,
        `class Listener extends React.Component {
         ${mountFirst ? mount : constructor}
         ${mountFirst ? constructor : mount}
         attach() {
           emitter.on("change", this.handleChange);
           emitter.on("resize", this.handleResize);
         }
         componentWillUnmount() {
           emitter.off("change", this.handleChange);
           emitter.off("resize", this.handleResize);
         }
         render() { return null; }
       }`,
      );
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics).toHaveLength(1);
    },
  );

  it("accepts classes without helper invocations or resource acquisition", () => {
    const result = runRule(
      classComponentMissingComponentWillUnmountTeardown,
      `class Empty extends React.Component {
         componentDidMount() {}
         render() { return null; }
       }
       class Unused extends React.Component {
         componentDidMount() { const unused = () => emitter.on("change", this.handleChange); }
         render() { return null; }
       }`,
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(0);
  });

  it("tracks exact local resources stored on the component instance", () => {
    const subscription = runRule(
      classComponentMissingComponentWillUnmountTeardown,
      `import { Keyboard } from "react-native";
       class Listener extends React.Component {
         componentDidMount() {
           const subscription = Keyboard.addListener("show", this.handleShow);
           this.subscription = subscription;
         }
         componentWillUnmount() { this.subscription.remove(); }
         render() { return null; }
       }`,
    );
    const controller = runRule(
      classComponentMissingComponentWillUnmountTeardown,
      `class Listener extends React.Component {
         componentDidMount() {
           const controller = new AbortController();
           this.controller = controller;
           window.addEventListener("resize", this.handleResize, { signal: controller.signal });
         }
         componentWillUnmount() { this.controller.abort(); }
         render() { return null; }
       }`,
    );
    const conditionalAlias = runRule(
      classComponentMissingComponentWillUnmountTeardown,
      `import { Keyboard } from "react-native";
       class Listener extends React.Component {
         componentDidMount() {
           const subscription = Keyboard.addListener("show", this.handleShow);
           if (this.keepSubscription) this.subscription = subscription;
         }
         componentWillUnmount() { this.subscription.remove(); }
         render() { return null; }
       }`,
    );
    expect(subscription.diagnostics).toHaveLength(0);
    expect(controller.diagnostics).toHaveLength(0);
    expect(conditionalAlias.diagnostics).toHaveLength(1);
  });

  it("counts registrations by executable path and repeating loops", () => {
    const exclusiveBranches = runRule(
      classComponentMissingComponentWillUnmountTeardown,
      `class Listener extends React.Component {
         componentDidMount() {
           if (this.primary) emitter.on("change", this.handleChange);
           else emitter.on("change", this.handleChange);
         }
         componentWillUnmount() { emitter.off("change", this.handleChange); }
         render() { return null; }
       }`,
    );
    const sequential = runRule(
      classComponentMissingComponentWillUnmountTeardown,
      `class Listener extends React.Component {
         componentDidMount() {
           emitter.on("change", this.handleChange);
           emitter.on("change", this.handleChange);
         }
         componentWillUnmount() { emitter.off("change", this.handleChange); }
         render() { return null; }
       }`,
    );
    const repeatingLoop = runRule(
      classComponentMissingComponentWillUnmountTeardown,
      `class Listener extends React.Component {
         componentDidMount() {
           for (let index = 0; index < 3; index += 1) {
             emitter.on("change", this.handleChange);
           }
         }
         componentWillUnmount() { emitter.off("change", this.handleChange); }
         render() { return null; }
       }`,
    );
    const repeatingLoopRemoveAll = runRule(
      classComponentMissingComponentWillUnmountTeardown,
      `class Listener extends React.Component {
         componentDidMount() {
           for (let index = 0; index < 3; index += 1) {
             emitter.on("change", this.handleChange);
           }
         }
         componentWillUnmount() { emitter.removeAllListeners("change"); }
         render() { return null; }
       }`,
    );
    const unreachableLoop = runRule(
      classComponentMissingComponentWillUnmountTeardown,
      `class Listener extends React.Component {
         componentDidMount() {
           for (; false; ) emitter.on("change", this.handleChange);
         }
         render() { return null; }
       }`,
    );
    const unreachableHelper = runRule(
      classComponentMissingComponentWillUnmountTeardown,
      `class Listener extends React.Component {
         componentDidMount() {
           if (false) this.attach();
         }
         attach() { emitter.on("change", this.handleChange); }
         render() { return null; }
       }`,
    );
    const perIterationRemoval = runRule(
      classComponentMissingComponentWillUnmountTeardown,
      `class Listener extends React.Component {
         componentDidMount() {
           for (const item of this.items) {
             emitter.on("change", this.handleChange);
             emitter.off("change", this.handleChange);
           }
         }
         render() { return null; }
       }`,
    );
    expect(exclusiveBranches.diagnostics).toHaveLength(0);
    expect(sequential.diagnostics).toHaveLength(1);
    expect(repeatingLoop.diagnostics).toHaveLength(1);
    expect(repeatingLoopRemoveAll.diagnostics).toHaveLength(0);
    expect(unreachableLoop.diagnostics).toHaveLength(0);
    expect(unreachableHelper.diagnostics).toHaveLength(0);
    expect(perIterationRemoval.diagnostics).toHaveLength(0);
  });
});

describe("private interval teardown", () => {
  const start = "this.#timer = setInterval(() => {}, 1000);";
  const clear = "clearInterval(this.#timer);";

  const runLifecycle = (
    mount: string,
    unmount: string,
    otherMembers = "",
    renderEntry = "export const App = () => <Clock />;",
  ) =>
    runRule(
      classComponentMissingComponentWillUnmountTeardown,
      `
      import { Component } from "react";
      class Clock extends Component {
        #timer;
        componentDidMount() { ${mount} }
        componentWillUnmount() { ${unmount} }
        ${otherMembers}
        render() { return null; }
      }
      ${renderEntry}
      `,
    );

  it("accepts equivalent direct and private helper cleanup", () => {
    for (const result of [
      runLifecycle(start, clear),
      runLifecycle(start, "this.#stop();", `#stop() { ${clear} }`),
      runLifecycle(
        start,
        clear,
        "",
        "const App = () => <Clock />; export const Root = () => <App />;",
      ),
    ]) {
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics).toHaveLength(0);
    }
  });

  it("retains intervals whose allocated handle may survive unmount", () => {
    for (const result of [
      runLifecycle(start, ""),
      runLifecycle(start + start, clear),
      runLifecycle(start, "clearInterval(this.#other);", "#other;"),
      runLifecycle(start, `if (this.props.ready) { ${clear} }`),
      runLifecycle(start, clear, "change(other) { other.#timer = 0; }"),
      runLifecycle(start, clear, "expose() { return this.valueOf(); }"),
      runLifecycle(start, clear, "static { this.prototype.componentWillUnmount = () => {}; }"),
      runLifecycle(
        start,
        clear,
        "",
        `
        const App = () => <Clock />;
        const shell = <App />;
        const element = shell.type();
        element.type.prototype.componentWillUnmount = () => {};
      `,
      ),
    ]) {
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics).toHaveLength(1);
    }
  });
});

describe.each(["curated", "upstream"] as const)(
  "private native listener lifetime in %s mode",
  (mode) => {
    const renderListener = (
      fields: string,
      mount: string,
      unmount: string,
      surroundingSource = "",
      otherClassMembers = "",
    ) => `import { Component } from "react";
  ${surroundingSource}
  class Panel extends Component {
    ${fields}
    componentDidMount() { ${mount} }
    componentWillUnmount() { ${unmount} }
    ${otherClassMembers}
    render() { return <section />; }
  }
  export const View = () => <Panel />;
  `;

    const runListener = (source: string) => {
      const report = runRule(classComponentMissingComponentWillUnmountTeardown, source, {
        includeLocations: true,
        settings: { "react-doctor": { portedRuleMode: mode } },
      });
      expect(report.parseErrors).toHaveLength(0);
      return report.diagnostics;
    };

    const addOnDocument = "document.addEventListener('click', this.#handle);";
    const removeOnDocument = "document.removeEventListener('click', this.#handle);";
    const guardedAdd = "if (this.#target) { this.#target.addEventListener('click', this.handle); }";
    const guardedRemove =
      "if (this.#target) { this.#target.removeEventListener('click', this.handle); }";
    const capturedTarget = "#target = document.body; handle = () => {};";

    it.each([
      [
        "a private arrow handler",
        renderListener("#handle = () => {};", addOnDocument, removeOnDocument),
      ],
      [
        "a private method handler",
        renderListener(
          "#handle() {}",
          "window.addEventListener('resize', this.#handle, true);",
          "window.removeEventListener('resize', this.#handle, {capture: true});",
        ),
      ],
      [
        "a private arrow handler that updates component state",
        renderListener(
          "#handle = () => this.setState({ clicked: true });",
          addOnDocument,
          removeOnDocument,
        ),
      ],
      [
        "a captured receiver with the same guard",
        renderListener(capturedTarget, guardedAdd, guardedRemove),
      ],
      [
        "a captured receiver and private handler",
        renderListener(
          "#target = document.body; #handle = () => {};",
          "this.#target.addEventListener('click', this.#handle);",
          "this.#target.removeEventListener('click', this.#handle);",
        ),
      ],
    ])("accepts %s", (_label, source) => {
      expect(runListener(source)).toHaveLength(0);
    });

    it.each([
      [
        "another event",
        renderListener(
          "#handle = () => {};",
          addOnDocument,
          removeOnDocument.replace("'click'", "'keydown'"),
        ),
      ],
      [
        "another capture option",
        renderListener(
          "#handle = () => {};",
          addOnDocument,
          "document.removeEventListener('click', this.#handle, true);",
        ),
      ],
      [
        "another receiver",
        renderListener(
          "#handle = () => {};",
          addOnDocument,
          removeOnDocument.replace("document", "window"),
        ),
      ],
      [
        "a public property with the private name's spelling",
        renderListener(
          "#handle = () => {}; ['#handle'] = () => {};",
          addOnDocument,
          removeOnDocument.replace("this.#handle", "this['#handle']"),
        ),
      ],
      [
        "a handler assignment in cleanup",
        renderListener(
          "#handle = () => {};",
          addOnDocument,
          "this.#handle = () => {}; " + removeOnDocument,
        ),
      ],
      [
        "an aliased private-field write",
        renderListener(
          capturedTarget,
          guardedAdd,
          guardedRemove,
          "",
          "move() { const owner = this; [owner.#target] = [document.createElement('div')]; }",
        ),
      ],
      [
        "a replaced receiver",
        renderListener(
          capturedTarget,
          guardedAdd,
          "this.#target = document.createElement('div'); " + guardedRemove,
        ),
      ],
      [
        "a private accessor",
        renderListener("get #handle() { return () => {}; }", addOnDocument, removeOnDocument),
      ],
      [
        "a stronger cleanup condition",
        renderListener(
          capturedTarget,
          guardedAdd,
          guardedRemove.replace("this.#target)", "this.#target && enabled)"),
        ),
      ],
      [
        "the opposite cleanup condition",
        renderListener(
          capturedTarget,
          guardedAdd,
          guardedRemove.replace("this.#target)", "!this.#target)"),
        ),
      ],
      [
        "an early unmount return",
        renderListener(
          "#handle = () => {};",
          addOnDocument,
          "if (skip) return; " + removeOnDocument,
        ),
      ],
      [
        "a replaced prototype method",
        renderListener(
          "#handle = () => {};",
          addOnDocument,
          removeOnDocument,
          "const prototype = EventTarget.prototype; prototype.removeEventListener = () => {};",
        ),
      ],
      [
        "a replaced body method",
        renderListener(
          capturedTarget,
          guardedAdd,
          guardedRemove,
          "const body = document.body; body.removeEventListener = () => {};",
        ),
      ],
      [
        "a class value used outside React rendering",
        renderListener("#handle = () => {};", addOnDocument, removeOnDocument) +
          "\nexport { Panel };",
      ],
      [
        "a destructured public handler overwrite",
        renderListener(
          capturedTarget,
          guardedAdd,
          guardedRemove,
          "",
          "replace() { [this.handle] = [() => {}]; }",
        ),
      ],
      [
        "an event object with mutable conversion",
        renderListener(
          "#handle = () => {};",
          addOnDocument.replace("'click'", "eventName"),
          removeOnDocument.replace("'click'", "eventName"),
          "let phase = 0; const eventName = { toString() { return phase++ ? 'keydown' : 'click'; } };",
        ),
      ],
      [
        "two capture values",
        renderListener(
          "#handle = () => {};",
          "document.addEventListener('click', this.#handle, {capture:false,capture:true});",
          removeOnDocument,
        ),
      ],
      [
        "capture inherited from a replacement prototype",
        renderListener(
          "#handle = () => {};",
          "document.addEventListener('click', this.#handle, {__proto__:{capture:true}});",
          removeOnDocument,
        ),
      ],
      [
        "cleanup reassigned through the instance prototype",
        renderListener(
          "#handle = () => {};",
          addOnDocument,
          removeOnDocument,
          "",
          "change() { this.__proto__.componentWillUnmount = () => {}; }",
        ),
      ],
      [
        "a private handler that modifies the event target",
        renderListener(
          "#handle = (event) => { event.currentTarget.removeEventListener = () => {}; };",
          addOnDocument,
          removeOnDocument,
        ),
      ],
      [
        "a DOM ref that modifies the listener method",
        renderListener("#handle = () => {};", addOnDocument, removeOnDocument).replace(
          "<section />",
          "<section ref={node => { if (node) node.ownerDocument.removeEventListener = () => {}; }} />",
        ),
      ],
      [
        "a custom JSX factory",
        "/** @jsx renderElement */\n" +
          renderListener("#handle = () => {};", addOnDocument, removeOnDocument),
      ],
      [
        "a DOM ref with reflective listener method reassignment",
        renderListener("#handle = () => {};", addOnDocument, removeOnDocument).replace(
          "<section />",
          "<section ref={node => { if (node) Reflect.set(node.ownerDocument, `removeEventListener`, () => {}); }} />",
        ),
      ],
      [
        "a DOM ref with computed listener method reassignment",
        renderListener("#handle = () => {};", addOnDocument, removeOnDocument).replace(
          "<section />",
          "<section ref={node => { if (node) node.ownerDocument['remove' + 'EventListener'] = () => {}; }} />",
        ),
      ],
      [
        "an uppercase multiline JSX pragma",
        "/** @JSX\n renderElement */\n" +
          renderListener("#handle = () => {};", addOnDocument, removeOnDocument),
      ],
      [
        "a DOM ref with an aliased mutation",
        renderListener(
          "#handle = () => {};",
          addOnDocument,
          removeOnDocument,
          "const setProperty = Reflect.set;",
        ).replace(
          "<section />",
          "<section ref={node => { if (node) setProperty(node.ownerDocument, `removeEventListener`, () => {}); }} />",
        ),
      ],
      [
        "a listener host exposed through an event callback",
        renderListener(
          "#handle = () => {};",
          addOnDocument,
          removeOnDocument,
          "const setProperty = Reflect.set;",
        ).replace(
          "<section />",
          "<section onClick={event => setProperty(event.currentTarget.ownerDocument, `removeEventListener`, () => {})} />",
        ),
      ],
      [
        "an additional registration",
        renderListener(
          "#handle = () => {};",
          addOnDocument + " document.addEventListener('keydown', this.#handle);",
          removeOnDocument,
        ),
      ],
      [
        "an acquisition after suspension",
        renderListener("#handle = () => {};", addOnDocument, removeOnDocument).replace(
          "componentDidMount() {",
          "async componentDidMount() { await start();",
        ),
      ],
    ])("reports %s", (_label, source) => {
      expect(runListener(source)).toHaveLength(1);
    });
  },
);
