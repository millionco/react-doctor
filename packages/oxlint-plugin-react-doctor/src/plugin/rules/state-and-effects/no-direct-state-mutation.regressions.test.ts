import { describe, expect, it } from "vite-plus/test";
import { runRule } from "../../../test-utils/run-rule.js";
import { noDirectStateMutation } from "./no-direct-state-mutation.js";

describe("no-direct-state-mutation — regressions", () => {
  it("stays silent on a mutating method against an opaque third-party instance", () => {
    const result = runRule(
      noDirectStateMutation,
      `function Playlist() {
        const [queue, setQueue] = useState(() => new TrackQueue());
        const enqueue = (track) => { queue.push(track); player.update(); };
        return <button onClick={() => enqueue(current)}>Add</button>;
      }`,
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toEqual([]);
  });

  it("stays silent on a lazy block-body initializer returning an instance", () => {
    const result = runRule(
      noDirectStateMutation,
      `function Playlist() {
        const [queue, setQueue] = useState(() => { return new TrackQueue(); });
        const enqueue = (track) => { queue.push(track); };
        return <button onClick={() => enqueue(current)}>Add</button>;
      }`,
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toEqual([]);
  });

  it("still flags a mutating method against array-literal state", () => {
    const result = runRule(
      noDirectStateMutation,
      `function List() {
        const [items, setItems] = useState([]);
        const add = (x) => { items.push(x); };
        return <button onClick={() => add(1)}>{items.length}</button>;
      }`,
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(1);
    expect(result.diagnostics[0].message).toContain("items");
  });

  it.each([
    ["a read-only const selector named push", 'const push = "slice";', "items[push](1);"],
    [
      "a read-only nested alias",
      'const sort = "slice"; const reverse = sort;',
      "items[reverse](1);",
    ],
    [
      "a read-only shadowed selector",
      'const push = "push";',
      '{ const push = "slice"; items[push](1); }',
    ],
  ])("keeps %s quiet", (_name, declaration, call) => {
    const result = runRule(
      noDirectStateMutation,
      `function List() {
        const [items, setItems] = useState([1, 2]);
        ${declaration}
        const update = () => { ${call} };
        return <button onClick={update}>{items.length}</button>;
      }`,
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toEqual([]);
  });

  it.each([
    ["a quoted key", "", 'items["push"](1);'],
    ["a template key", "", "items[`push`](1);"],
    ["a wrapped key", "", 'items[("push" as const)](1);'],
    ["a const alias", 'const key = "push"; const append = key;', "items[append](1);"],
    ["a const template key", "const append = `push`;", "items?.[append](1);"],
    ["an unresolved runtime key named push", "const push = chooseMethod();", "items[push](1);"],
    [
      "an unresolved destructured key named push",
      "const { push } = getMethods();",
      "items[push](1);",
    ],
  ])("flags mutation through %s", (_name, declaration, call) => {
    const result = runRule(
      noDirectStateMutation,
      `function List() {
        const [items, setItems] = useState([1, 2]);
        ${declaration}
        const update = () => { ${call} };
        return <button onClick={update}>{items.length}</button>;
      }`,
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(1);
    expect(result.diagnostics[0].message).toContain(".push()");
  });

  // Bugbot: a lazy initializer returning an object/array literal is the same
  // render-owned state as the direct form, so its mutations must still flag.
  it("flags mutation of state from a lazy array initializer", () => {
    const result = runRule(
      noDirectStateMutation,
      `function List() {
        const [items, setItems] = useState(() => []);
        const add = (x) => { items.push(x); };
        return <button onClick={() => add(1)}>{items.length}</button>;
      }`,
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(1);
    expect(result.diagnostics[0].message).toContain("items");
  });

  it("flags mutation of state from a lazy object initializer with a block body", () => {
    const result = runRule(
      noDirectStateMutation,
      `function Form() {
        const [draft, setDraft] = useState(() => { return {}; });
        const touch = () => { draft.dirty = true; };
        return <button onClick={touch}>save</button>;
      }`,
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(1);
    expect(result.diagnostics[0].message).toContain("draft");
  });

  it("flags the wangeditor shape: useState(null) mutated in an effect", () => {
    const result = runRule(
      noDirectStateMutation,
      `function EditorComponent(props) {
        const { defaultConfig = {}, onChange, value = '' } = props;
        const ref = useRef(null);
        const latestHtmlRef = useRef('');
        const [editor, setEditor] = useState(null);

        useEffect(() => {
          if (editor == null) { return }
          editor.__react_on_change = (e) => {
            const latestHtml = e.getHtml();
            latestHtmlRef.current = latestHtml;
            if (onChange) { onChange(e) }
          };
          return () => {
            editor.__react_on_change = undefined;
          };
        }, [editor, defaultConfig, onChange]);

        useEffect(() => {
          if (ref.current == null) { return }
          if (editor != null) { return }
          const newEditor = createEditor({
            selector: ref.current,
            config: { ...defaultConfig },
            html: value,
          });
          setEditor(newEditor);
        }, [editor, defaultConfig, value]);

        return <div ref={ref} />;
      }`,
      { filename: "Editor.tsx" },
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics.length).toBeGreaterThan(0);
  });

  it("flags in-place writes to null-initialized editor state (wangeditor shape)", () => {
    const result = runRule(
      noDirectStateMutation,
      `function EditorComponent(props: Partial<IProps>) {
        const { value = '', onChange, defaultConfig = {}, mode = 'default' } = props;
        const ref = useRef<HTMLDivElement | null>(null);
        const latestHtmlRef = useRef('');
        const [editor, setEditor] = useState<ICustomDomEditor | null>(null);

        useEffect(() => {
          if (editor == null) { return }

          editor.__react_on_change = (e: IDomEditor) => {
            latestHtmlRef.current = e.getHtml();
            if (onChange) { onChange(e) }
          };
          return () => {
            editor.__react_on_change = undefined;
          };
        }, [editor, defaultConfig, onChange]);

        useEffect(() => {
          if (ref.current == null) { return }
          if (editor != null) { return }

          const newEditor = createEditor({
            selector: ref.current,
            config: {
              ...defaultConfig,
              onChange: (e: IDomEditor) => newEditor?.__react_on_change?.(e),
            },
            html: value,
            mode,
          }) as ICustomDomEditor;
          setEditor(newEditor);
        }, [editor, defaultConfig, mode, value]);

        return <div ref={ref} />;
      }`,
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(2);
    expect(result.diagnostics[0].message).toContain("editor");
    expect(result.diagnostics[1].message).toContain("editor");
  });

  it("flags mutation of TS-cast array-literal state: useState([] as string[])", () => {
    const result = runRule(
      noDirectStateMutation,
      `function List() {
        const [items, setItems] = useState([] as string[]);
        const add = (x: string) => { items.push(x); };
        return <button onClick={() => add("a")}>{items.length}</button>;
      }`,
      { filename: "list.tsx" },
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(1);
  });

  it("flags mutation of a TS-cast array-literal initializer", () => {
    const result = runRule(
      noDirectStateMutation,
      `function List() {
        const [items, setItems] = useState([] as Item[]);
        const add = (x: Item) => { items.push(x); };
        return <button onClick={() => add(next)}>{items.length}</button>;
      }`,
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(1);
    expect(result.diagnostics[0].message).toContain("items");
  });

  it("flags mutation of generic array-literal state: useState<string[]>([])", () => {
    const result = runRule(
      noDirectStateMutation,
      `function List() {
        const [items, setItems] = useState<string[]>([]);
        const add = (x: string) => { items.push(x); };
        return <button onClick={() => add("a")}>{items.length}</button>;
      }`,
      { filename: "list.tsx" },
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(1);
  });

  it("flags mutation of lazily-initialized TS-cast state: useState(() => [] as string[])", () => {
    const result = runRule(
      noDirectStateMutation,
      `function List() {
        const [items, setItems] = useState(() => [] as string[]);
        const add = (x: string) => { items.push(x); };
        return <button onClick={() => add("a")}>{items.length}</button>;
      }`,
      { filename: "list.tsx" },
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(1);
  });

  it("flags mutation of undefined-initialized state: useState()", () => {
    const result = runRule(
      noDirectStateMutation,
      `function Form() {
        const [draft, setDraft] = useState();
        const touch = () => { draft.dirty = true; };
        return <button onClick={touch}>save</button>;
      }`,
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(1);
  });

  it("flags mutation of Array-producer state: useState(Array(5).fill(0))", () => {
    const result = runRule(
      noDirectStateMutation,
      `function Board() {
        const [cells, setCells] = useState(Array(5).fill(0));
        const reset = () => { cells.fill(1); };
        return <button onClick={reset}>{cells.length}</button>;
      }`,
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(1);
  });

  it("flags mutation of Array.from-producer state", () => {
    const result = runRule(
      noDirectStateMutation,
      `function Board() {
        const [rows, setRows] = useState(Array.from({ length: 3 }, () => 0));
        const add = () => { rows.push(0); };
        return <button onClick={add}>{rows.length}</button>;
      }`,
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(1);
  });

  it("flags mutation of structuredClone-producer state", () => {
    const result = runRule(
      noDirectStateMutation,
      `const DEFAULT_FILTERS = { active: true };
      function Filters() {
        const [filters, setFilters] = useState(structuredClone(DEFAULT_FILTERS));
        const toggle = () => { filters.active = false; };
        return <button onClick={toggle}>toggle</button>;
      }`,
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(1);
  });

  it("flags mutation of prop-sourced array state", () => {
    const result = runRule(
      noDirectStateMutation,
      `function List(props) {
        const [items, setItems] = useState(props.initialItems);
        const add = (x) => { items.push(x); };
        return <button onClick={() => add(1)}>{items.length}</button>;
      }`,
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(1);
    expect(result.diagnostics[0].message).toContain("items");
  });

  it("stays silent on a callback-ref DOM node written to in an effect", () => {
    const result = runRule(
      noDirectStateMutation,
      `function CallbackRefCounter() {
        const [node, setNode] = useState(null);
        useEffect(() => {
          if (!node) return;
          node.dataset.mounted = "true";
        }, [node]);
        return <span ref={setNode}>ready</span>;
      }`,
      { filename: "counter.tsx" },
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toEqual([]);
  });

  it("stays silent when a callback-ref DOM node has its style mutated inline", () => {
    const result = runRule(
      noDirectStateMutation,
      `function Highlight() {
        const [element, setElement] = useState(null);
        if (element) element.style.outline = "2px solid";
        return <div ref={setElement} />;
      }`,
      { filename: "highlight.tsx" },
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toEqual([]);
  });

  it("still flags null-initialized plain-object state when the setter is not a callback ref", () => {
    const result = runRule(
      noDirectStateMutation,
      `function Form() {
        const [draft, setDraft] = useState(null);
        const touch = () => { draft.dirty = true; };
        return <button onClick={touch}>save</button>;
      }`,
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(1);
    expect(result.diagnostics[0].message).toContain("draft");
  });

  it("does not claim the screen won't update when a setter runs after the mutation", () => {
    const result = runRule(
      noDirectStateMutation,
      `function List() {
        const [items, setItems] = useState([]);
        const add = (x) => { items.push(x); setItems([...items]); };
        return <button onClick={() => add(1)}>{items.length}</button>;
      }`,
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(1);
    expect(result.diagnostics[0].message).not.toContain("won't update");
    expect(result.diagnostics[0].message).toContain("items");
  });

  it("stays silent on a lazy initializer returning an opaque instance", () => {
    const result = runRule(
      noDirectStateMutation,
      `function Editor() {
        const [engine, setEngine] = useState(() => createEditorEngine());
        const configure = () => { engine.options = { readOnly: true }; };
        return <button onClick={configure}>configure</button>;
      }`,
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toEqual([]);
  });

  // bindery AuthorDetailPage: `const books = []` declared inside a for-of
  // block shadows the state binding; pushing to it is correct local work.
  it("stays silent when a block-scoped const inside a loop shadows the state name", () => {
    const result = runRule(
      noDirectStateMutation,
      `function AuthorDetailPage({ authorSeries }) {
        const [books, setBooks] = useState([]);
        const seriesGroups = useMemo(() => {
          const grouped = [];
          for (const series of authorSeries) {
            const books = [];
            for (const entry of series.books) {
              books.push(entry);
            }
            if (books.length > 0) grouped.push({ books });
          }
          return grouped;
        }, [authorSeries]);
        return <div>{seriesGroups.length}</div>;
      }`,
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toEqual([]);
  });

  // internxt TeamsSection: `const teams = await ...` declared inside an if
  // block shadows the state; sorting the fresh local array before setTeams
  // is the correct immutable pattern.
  it("stays silent when an if-block const shadows the state name", () => {
    const result = runRule(
      noDirectStateMutation,
      `function TeamsSection({ selectedWorkspace }) {
        const [teams, setTeams] = useState([]);
        const getTeams = async () => {
          if (selectedWorkspace) {
            const teams = await workspacesService.getWorkspaceTeams(selectedWorkspace.id);
            teams.sort((a, b) => a.team.name.localeCompare(b.team.name));
            setTeams(teams);
          }
        };
        return <button onClick={getTeams}>{teams.length}</button>;
      }`,
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toEqual([]);
  });

  it("still flags a state mutation inside an if block with no shadowing", () => {
    const result = runRule(
      noDirectStateMutation,
      `function List({ ready }) {
        const [items, setItems] = useState([]);
        const add = (x) => {
          if (ready) {
            items.push(x);
          }
        };
        return <button onClick={() => add(1)}>{items.length}</button>;
      }`,
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(1);
  });

  it("still flags a loop-body state mutation with no shadowing", () => {
    const result = runRule(
      noDirectStateMutation,
      `function List({ incoming }) {
        const [items, setItems] = useState([]);
        const addAll = () => {
          for (const entry of incoming) {
            items.push(entry);
          }
        };
        return <button onClick={addAll}>{items.length}</button>;
      }`,
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(1);
  });

  // A null initializer only says "the value arrives through the setter" —
  // when every observed setter call feeds an opaque instance (WebAudio
  // nodes, editor instances), field writes are the instance's imperative
  // API, not a lost React update (fuzz FP hunt: cleanup-disposed resource).
  describe("opaque instances flowing through the setter into null-init state", () => {
    it("stays silent when the setter only receives an opaque factory result", () => {
      const result = runRule(
        noDirectStateMutation,
        `function AudioNodeState() {
          const [gainNode, setGainNode] = useState(null);
          useEffect(() => {
            if (!gainNode) return;
            gainNode.gain.value = 0.5;
          }, [gainNode]);
          useEffect(() => {
            const audioContext = new AudioContext();
            setGainNode(audioContext.createGain());
            return () => { audioContext.close(); };
          }, []);
          return null;
        }`,
      );
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics).toEqual([]);
    });

    it("stays silent when the setter only receives a new-expression instance", () => {
      const result = runRule(
        noDirectStateMutation,
        `function EditorHost() {
          const [editor, setEditor] = useState(null);
          const mount = () => setEditor(new Editor());
          const rename = () => { editor.title = "next"; };
          return <button onClick={rename}>{String(mount)}</button>;
        }`,
      );
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics).toEqual([]);
    });

    it("still flags when the setter also receives plain data", () => {
      const result = runRule(
        noDirectStateMutation,
        `function List() {
          const [items, setItems] = useState(null);
          const load = () => setItems([1, 2, 3]);
          const hydrate = () => setItems(buildItems());
          const add = () => { items.push(4); };
          return <button onClick={add}>{String(load)}{String(hydrate)}</button>;
        }`,
      );
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics).toHaveLength(1);
    });

    it("still flags null-init state with no setter shape evidence", () => {
      const result = runRule(
        noDirectStateMutation,
        `function Editor() {
          const [editor, setEditor] = useState(null);
          const attach = () => { editor.customConfig = { onchange: sync }; };
          return <button onClick={attach}>{String(setEditor)}</button>;
        }`,
      );
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics).toHaveLength(1);
    });

    it("still flags when the setter receives new Array(N) plain data", () => {
      const result = runRule(
        noDirectStateMutation,
        `function Board() {
          const [cells, setCells] = useState(null);
          const init = () => setCells(new Array(9));
          const mark = () => { cells.fill("x"); };
          return <button onClick={mark}>{String(init)}</button>;
        }`,
      );
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics).toHaveLength(1);
    });

    it("ignores opaque evidence from a shadowed same-named setter", () => {
      const result = runRule(
        noDirectStateMutation,
        `function Config() {
          const [config, setConfig] = useState(null);
          const helper = (setConfig) => setConfig(new Registry());
          const mutate = () => { config.items = []; };
          return <button onClick={mutate}>{String(helper)}</button>;
        }`,
      );
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics).toHaveLength(1);
    });

    it("still flags when the setter receives JSON.parse plain data", () => {
      const result = runRule(
        noDirectStateMutation,
        `function Settings({ raw }) {
          const [data, setData] = useState(null);
          const load = () => setData(JSON.parse(raw));
          const toggle = () => { data.enabled = !data.enabled; };
          return <button onClick={toggle}>{String(load)}</button>;
        }`,
      );
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics).toHaveLength(1);
    });

    it("still flags when the setter receives a copying array transform", () => {
      const result = runRule(
        noDirectStateMutation,
        `function Filtered({ source }) {
          const [rows, setRows] = useState(null);
          const load = () => setRows(source.filter((row) => row.active));
          const add = () => { rows.push({ active: true }); };
          return <button onClick={add}>{String(load)}</button>;
        }`,
      );
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics).toHaveLength(1);
    });

    it("still flags when the setter receives a bare helper-call result", () => {
      const result = runRule(
        noDirectStateMutation,
        `function CodeBox({ readOnly }) {
          const [editor, setEditor] = useState(null);
          useEffect(() => {
            if (editor) editor.options.readOnly = readOnly;
          }, [editor, readOnly]);
          return <div ref={(el) => { if (el && !editor) setEditor(createEditor(el)); }} />;
        }`,
      );
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics).toHaveLength(1);
    });
  });
});
