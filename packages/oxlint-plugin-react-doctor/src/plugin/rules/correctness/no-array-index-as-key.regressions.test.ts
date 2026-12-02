import { describe, expect, it } from "vite-plus/test";
import { runRule } from "../../../test-utils/run-rule.js";
import { noArrayIndexAsKey } from "./no-array-index-as-key.js";

describe("correctness/no-array-index-as-key regressions", () => {
  describe("position-based template replacements", () => {
    const catalog = 'const templates = ["Hi {person}!", "{person} and {person}"];';
    const selected = "templates[Math.floor(Math.random() * templates.length)]";
    const replacement = "[part, <Token key={index}>{label}</Token>]";

    const runInterpolation = ({
      source = selected,
      project = replacement,
      setup = "",
      tail = ".slice(0, -1)",
      delimiter = '"{person}"',
      parameters = "{ label, other }: { label: string; other: any }",
    }: {
      source?: string;
      project?: string;
      setup?: string;
      tail?: string;
      delimiter?: string;
      parameters?: string;
    } = {}) =>
      runRule(
        noArrayIndexAsKey,
        `import React from "react";
        const Token = ({ children }) => <strong>{children}</strong>;
        ${catalog}
        ${setup}
        export function Summary(${parameters}) {
          const template = ${source};
          return template.split(${delimiter}).flatMap((part, index, collection) => ${project})${tail};
        }`,
      );

    it.each([selected, '"One {person}, again {person}"', "templates[0]"])(
      "keeps ordinal replacement keys for %s",
      (source) => {
        const result = runInterpolation({ source });
        expect(result.parseErrors).toEqual([]);
        expect(result.diagnostics).toEqual([]);
      },
    );

    it.each([
      {
        parameters: "props: { label: string | null }",
        project: '[part, <Token key={index}>{props.label ?? "Welcome"}</Token>]',
      },
      {
        setup: 'import type { User as Account } from "discord.js";',
        parameters: "{ account }: { account: Account | null }",
        project: "[part, <Token key={index}>{account?.displayName ?? account?.username}</Token>]",
      },
    ])("keeps ordinal keys for typed text properties", (options) => {
      const result = runInterpolation(options);
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics).toEqual([]);
    });

    it.each([
      ["an unknown template", { source: "other" }],
      ["an open catalog lookup", { source: "templates[other]" }],
      ["an escaped catalog", { setup: "publish(templates);" }],
      ["an overwritten template", { setup: 'templates[0] = "alternate";' }],
      ["an item-dependent element", { project: "[part, <Token key={index}>{part}</Token>]" }],
      ["an editable host", { project: "[part, <span contentEditable key={index}>{label}</span>]" }],
      [
        "a local accessor with changing output",
        {
          project: "[part, <Token key={index}>{slots.next}</Token>]",
          setup: "const slots = { get next() { return items.shift(); } };",
        },
      ],
      [
        "an unknown child from an object parameter",
        { project: "[part, <Token key={index}>{other.next}</Token>]" },
      ],
      [
        "an imported type with an unrelated source",
        {
          setup: 'import type { User } from "my-components";',
          parameters: "{ account }: { account: User }",
          project: "[part, <Token key={index}>{account.displayName}</Token>]",
        },
      ],
      [
        "a stable binding that contains a React element",
        {
          setup: 'const field = <input defaultValue="New" />;',
          project: "[part, <Token key={index}>{field}</Token>]",
        },
      ],
      [
        "a named attribute rendered as a child",
        {
          setup: "const Value = ({ value }) => <strong>{value}</strong>;",
          project: "[part, <Value key={index} value={other.next} />]",
        },
      ],
      [
        "an explicit children attribute",
        { project: "[part, <Token key={index} children={other.next} />]" },
      ],
      [
        "a wrapper default with effects",
        {
          setup: "const Defaulted = ({ children = nextValue() }) => <strong>{children}</strong>;",
          project: "[part, <Defaulted key={index}>{label}</Defaulted>]",
        },
      ],
      [
        "a wrapper that creates nested interactive children",
        {
          setup:
            "const Markup = ({ children }) => <strong>{[<input defaultValue={children} />]}</strong>;",
          project: "[part, <Markup key={index}>{label}</Markup>]",
        },
      ],
      [
        "a wrapper that sets the children attribute",
        {
          setup: "const Value = ({ value }) => <strong children={value} />;",
          project: "[part, <Value key={index} value={other.next} />]",
        },
      ],
      [
        "a wrapper that supplies raw markup",
        {
          setup: "const Value = ({ value }) => <strong dangerouslySetInnerHTML={value} />;",
          project: "[part, <Value key={index} value={other.next} />]",
        },
      ],
      [
        "an opaque replacement component",
        { project: "[part, <Provided key={index}>{label}</Provided>]" },
      ],
      [
        "a stateful replacement component",
        {
          setup:
            "function Editable({ children }) { const [value] = React.useState(children); return <input defaultValue={value} />; }",
          project: "[part, <Editable key={index}>{label}</Editable>]",
        },
      ],
      [
        "a wrapper deployed as a customized native element",
        {
          setup: 'const Value = ({ children }) => <strong is="live-label">{children}</strong>;',
          project: "[part, <Value key={index}>{label}</Value>]",
        },
      ],
      [
        "a wrapper with externally assigned defaults",
        {
          setup: 'Token.defaultProps = { children: <input defaultValue="New" /> };',
          project: "[part, <Token key={index} />]",
        },
      ],
      ["an effectful value", { project: "[part, <Token key={index}>{readText()}</Token>]" }],
      ["a destructured chooser write", { setup: "({ accessor: Math.random } = alternate);" }],
      ["an escaped array provider", { setup: "configure(Array);" }],
      ["an index-dependent element", { project: "[part, <Token key={index} token={index} />]" }],
      ["a collection reference", { project: "[part, <Token key={index} all={collection} />]" }],
      ["arbitrary extra output", { project: "[part, <Token key={index}>{label}</Token>, other]" }],
      ["a shifted result window", { tail: ".slice(1)" }],
      ["a computed delimiter", { delimiter: "other" }],
      ["a replaced random selection", { setup: "Math.random = () => 10;" }],
      ["a replaced split implementation", { setup: "String.prototype.split = customTokenizer;" }],
    ] satisfies Array<[string, Parameters<typeof runInterpolation>[0]]>)(
      "keeps the warning for %s",
      (_, options) => {
        const result = runInterpolation(options);
        expect(result.parseErrors).toEqual([]);
        expect(result.diagnostics).toHaveLength(1);
      },
    );
  });
  it("stays silent on immutable decorative Array.from elements", () => {
    const result = runRule(
      noArrayIndexAsKey,
      `Array.from({ length: 16 }, (_, i) => <i key={i} />);`,
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toEqual([]);
  });

  it("stays silent on data-mapped decorative elements without component state", () => {
    const result = runRule(noArrayIndexAsKey, `items.map((item, i) => <i key={i} />);`);
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toEqual([]);
  });

  describe("reachable index fallbacks", () => {
    it("flags the authentic Lobe nullish fallback after it is inlined", () => {
      const result = runRule(
        noArrayIndexAsKey,
        `const AccordionRows = ({ children }) => (
  <div>
    {children.map((child, index) => (
      <AccordionRow key={(child.props as { itemKey?: string }).itemKey ?? index} child={child} />
    ))}
  </div>
);
`,
      );
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics).toHaveLength(1);
    });

    it("flags the authentic Lobe nullish fallback through its local key alias", () => {
      const result = runRule(
        noArrayIndexAsKey,
        `const AccordionRows = ({ children }) => (
  <div>
    {children.map((child, index) => {
      const childKey = child.props.itemKey ?? index;
      return <AccordionRow key={childKey} child={child} />;
    })}
  </div>
);
`,
      );
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics).toHaveLength(1);
    });

    it("flags logical and conditional index fallbacks", () => {
      const logicalResult = runRule(
        noArrayIndexAsKey,
        `const Rows = ({ rows }) => rows.map((row, index) => (
  <Row key={row.id || index} row={row} />
));
`,
      );
      const conditionalResult = runRule(
        noArrayIndexAsKey,
        `const Rows = ({ rows }) => rows.map((row, index) => (
  <Row key={row.id ? row.id : index} row={row} />
));
`,
      );
      expect(logicalResult.parseErrors).toEqual([]);
      expect(conditionalResult.parseErrors).toEqual([]);
      expect(logicalResult.diagnostics).toHaveLength(1);
      expect(conditionalResult.diagnostics).toHaveLength(1);
    });

    it("flags nested fallbacks through transparent TypeScript wrappers", () => {
      const result = runRule(
        noArrayIndexAsKey,
        `interface RowData {
  id?: string;
  slug?: string;
}
const Rows = ({ rows }: { rows: RowData[] }) => rows.map((row, index) => (
  <Row key={(row?.id as string | undefined) ?? row.slug ?? (index as number)} row={row} />
));
`,
      );
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics).toHaveLength(1);
    });

    it("flags fallbacks nested inside string coercions and templates", () => {
      const stringResult = runRule(
        noArrayIndexAsKey,
        `const Rows = ({ rows }) => rows.map((row, index) => (
  <Row key={String(row.id ?? index)} row={row} />
));
`,
      );
      const templateResult = runRule(
        noArrayIndexAsKey,
        `const Rows = ({ rows }) => rows.map((row, index) => (
  <Row key={\`row-\${row.id ?? index}\`} row={row} />
));
`,
      );
      const methodResult = runRule(
        noArrayIndexAsKey,
        `const Rows = ({ rows }) => rows.map((row, index) => (
  <Row key={(row.id ?? index).toString()} row={row} />
));
`,
      );
      expect(stringResult.parseErrors).toEqual([]);
      expect(templateResult.parseErrors).toEqual([]);
      expect(methodResult.parseErrors).toEqual([]);
      expect(stringResult.diagnostics).toHaveLength(1);
      expect(templateResult.diagnostics).toHaveLength(1);
      expect(methodResult.diagnostics).toHaveLength(1);
    });

    it("flags reachable arithmetic and sequence-expression fallbacks", () => {
      const arithmeticResult = runRule(
        noArrayIndexAsKey,
        `const Rows = ({ rows }) => rows.map((row, index) => (
  <Row key={row.id ?? index + 1} row={row} />
));
`,
      );
      const sequenceResult = runRule(
        noArrayIndexAsKey,
        `const Rows = ({ rows, observe }) => rows.map((row, index) => {
  const key = (observe(row), row.id ?? index);
  return <Row key={key} row={row} />;
});
`,
      );
      expect(arithmeticResult.parseErrors).toEqual([]);
      expect(sequenceResult.parseErrors).toEqual([]);
      expect(arithmeticResult.diagnostics).toHaveLength(1);
      expect(sequenceResult.diagnostics).toHaveLength(1);
    });

    it("does not treat an index used only as a condition as the resulting key", () => {
      const result = runRule(
        noArrayIndexAsKey,
        `const Rows = ({ rows }) => rows.map((row, index) => (
  <Row key={index ? row.id : row.slug} position={index} row={row} />
));
`,
      );
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics).toEqual([]);
    });

    it("flags a destructured item key falling back to the index", () => {
      const result = runRule(
        noArrayIndexAsKey,
        `const Rows = ({ rows }) => rows.map(({ id, label }, index) => (
  <Row key={id ?? index} label={label} />
));
`,
      );
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics).toHaveLength(1);
    });

    it("flags a fallback through an exact local index alias", () => {
      const result = runRule(
        noArrayIndexAsKey,
        `const Rows = ({ rows }) => rows.map((row, index) => {
  const fallbackKey = index;
  return <Row key={row.id ?? fallbackKey} row={row} />;
});
`,
      );
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics).toHaveLength(1);
    });

    it("keeps a destructuring default dynamic when the source can supply the index branch", () => {
      const result = runRule(
        noArrayIndexAsKey,
        `const Rows = ({ rows }) => rows.map((row, index) => {
  const { useIndex = false } = row;
  return <Row key={useIndex ? index : row.id} row={row} />;
});
`,
      );
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics).toHaveLength(1);
    });

    it("stays silent when every reachable branch is stable", () => {
      const stableFallbackResult = runRule(
        noArrayIndexAsKey,
        `const Rows = ({ rows }) => rows.map((row, index) => (
  <Row key={row.id ?? row.slug} position={index} row={row} />
));
`,
      );
      const unreachableLogicalResult = runRule(
        noArrayIndexAsKey,
        `const Rows = ({ rows }) => rows.map((row, index) => (
  <Row key={"stable" || index} position={index} row={row} />
));
`,
      );
      const unreachableConditionalResult = runRule(
        noArrayIndexAsKey,
        `const Rows = ({ rows }) => rows.map((row, index) => (
  <Row key={true ? row.id : index} position={index} row={row} />
));
`,
      );
      const staticallyStableNullishResult = runRule(
        noArrayIndexAsKey,
        `const Rows = ({ rows }) => rows.map((row, index) => {
  const stableKey = "always-stable";
  return <Row key={stableKey ?? index} position={index} row={row} />;
});
`,
      );
      const staticallyFalsyAndResult = runRule(
        noArrayIndexAsKey,
        `const Rows = ({ rows }) => rows.map((row, index) => (
  <Row key={false && index} position={index} row={row} />
));
`,
      );
      const nonNullishBinaryResult = runRule(
        noArrayIndexAsKey,
        `const Rows = ({ rows }) => rows.map((row, index) => (
  <Row key={(row.rank + 1) ?? index} position={index} row={row} />
));
`,
      );
      const truthyObjectResult = runRule(
        noArrayIndexAsKey,
        `const Rows = ({ rows }) => rows.map((row, index) => (
  <Row key={[] || index} position={index} row={row} />
));
`,
      );
      const nonNullishTemplateResult = runRule(
        noArrayIndexAsKey,
        `const Rows = ({ rows }) => rows.map((row, index) => (
  <Row key={\`\${row.id}\` ?? index} position={index} row={row} />
));
`,
      );
      const nestedLogicalResult = runRule(
        noArrayIndexAsKey,
        `const Rows = ({ rows }) => rows.map((row, index) => (
  <Row key={(row.id || "always-stable") || index} position={index} row={row} />
));
`,
      );
      const nestedNullishResult = runRule(
        noArrayIndexAsKey,
        `const Rows = ({ rows }) => rows.map((row, index) => (
  <Row key={(row.id ?? 0) ?? index} position={index} row={row} />
));
`,
      );
      const nestedConditionalResult = runRule(
        noArrayIndexAsKey,
        `const Rows = ({ rows, condition }) => rows.map((row, index) => (
  <Row key={(condition ? "first" : "second") ?? index} position={index} row={row} />
));
`,
      );
      const coercedValueResult = runRule(
        noArrayIndexAsKey,
        `const Rows = ({ rows }) => rows.map((row, index) => (
  <Row key={String(row.id) ?? index} position={index} row={row} />
));
`,
      );
      const globalNumberResult = runRule(
        noArrayIndexAsKey,
        `const Rows = ({ rows }) => rows.map((row, index) => (
  <Row key={NaN ?? index} position={index} row={row} />
));
`,
      );
      expect(stableFallbackResult.parseErrors).toEqual([]);
      expect(unreachableLogicalResult.parseErrors).toEqual([]);
      expect(unreachableConditionalResult.parseErrors).toEqual([]);
      expect(staticallyStableNullishResult.parseErrors).toEqual([]);
      expect(staticallyFalsyAndResult.parseErrors).toEqual([]);
      expect(nonNullishBinaryResult.parseErrors).toEqual([]);
      expect(truthyObjectResult.parseErrors).toEqual([]);
      expect(nonNullishTemplateResult.parseErrors).toEqual([]);
      expect(nestedLogicalResult.parseErrors).toEqual([]);
      expect(nestedNullishResult.parseErrors).toEqual([]);
      expect(nestedConditionalResult.parseErrors).toEqual([]);
      expect(coercedValueResult.parseErrors).toEqual([]);
      expect(globalNumberResult.parseErrors).toEqual([]);
      expect(stableFallbackResult.diagnostics).toEqual([]);
      expect(unreachableLogicalResult.diagnostics).toEqual([]);
      expect(unreachableConditionalResult.diagnostics).toEqual([]);
      expect(staticallyStableNullishResult.diagnostics).toEqual([]);
      expect(staticallyFalsyAndResult.diagnostics).toEqual([]);
      expect(nonNullishBinaryResult.diagnostics).toEqual([]);
      expect(truthyObjectResult.diagnostics).toEqual([]);
      expect(nonNullishTemplateResult.diagnostics).toEqual([]);
      expect(nestedLogicalResult.diagnostics).toEqual([]);
      expect(nestedNullishResult.diagnostics).toEqual([]);
      expect(nestedConditionalResult.diagnostics).toEqual([]);
      expect(coercedValueResult.diagnostics).toEqual([]);
      expect(globalNumberResult.diagnostics).toEqual([]);
    });

    it("keeps a shadowed String fallback reachable", () => {
      const result = runRule(
        noArrayIndexAsKey,
        `const String = () => undefined;
const Rows = ({ rows }) => rows.map((row, index) => (
  <Row key={String(row.id) ?? index} position={index} row={row} />
));
`,
      );
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics).toHaveLength(1);
    });

    it("does not treat a shadowed String call as a coercion of its argument", () => {
      const result = runRule(
        noArrayIndexAsKey,
        `const String = () => "stable";
const Rows = ({ rows }) => rows.map((row, index) => (
  <Row key={String(row.id ?? index)} position={index} row={row} />
));
`,
      );
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics).toEqual([]);
    });
  });

  describe("identifiers named like an index that are NOT the positional index (mined FP cluster)", () => {
    it("stays silent when `index` is destructured from the item itself (cloudscape show-more)", () => {
      const result = runRule(
        noArrayIndexAsKey,
        `const defaultItems = getItems();
const List = () => (
  <ul>
    {defaultItems.map(({ label, index }) => (
      <li key={index} aria-posinset={index + 1}>
        <input value={label} />
      </li>
    ))}
  </ul>
);
`,
      );
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics).toEqual([]);
    });

    it("stays silent when the single map parameter is the element, not the index (Stories page)", () => {
      const result = runRule(
        noArrayIndexAsKey,
        `const Stories = ({ indexes }) => (
  <div>
    {indexes.map((index) => (
      <Story key={index} index={index} />
    ))}
  </div>
);
`,
      );
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics).toEqual([]);
    });

    it("stays silent when `index` is a local alias of the item value (quiz progress)", () => {
      const result = runRule(
        noArrayIndexAsKey,
        `const QuizProgress = ({ items, answers }) => (
  <nav>
    {items.map((item, idx) => {
      const index = item;
      const answer = answers[index];
      return <QuizDot key={index} answer={answer} />;
    })}
  </nav>
);
`,
      );
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics).toEqual([]);
    });

    it("stays silent when `index` is a useState value used as a remount key (useInterval demo)", () => {
      const result = runRule(
        noArrayIndexAsKey,
        `const Demo = () => {
  const [index, setIndex] = useState(0);
  useInterval(() => setIndex((current) => current + 1), 3000);
  return <Greeting key={index} text={GREETINGS[index]} />;
};
`,
      );
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics).toEqual([]);
    });

    it("stays silent on a template key mixing state values outside any map (thinking indicator)", () => {
      const result = runRule(
        noArrayIndexAsKey,
        `const ThinkingIndicator = ({ verbs }) => {
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState("active");
  return <AnimatedVerb key={\`\${phase}-\${index}\`} verb={verbs[index]} />;
};
`,
      );
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics).toEqual([]);
    });

    it("stays silent when `index` is a destructured item property with per-item handlers (ant-design-mobile sidebar)", () => {
      const result = runRule(
        noArrayIndexAsKey,
        `const Sidebar = (props) => (
  <div>
    {props.indexItems.map(({ index, brief }) => (
      <SidebarRow key={index} onMouseDown={() => props.onActive(index)}>
        {brief}
      </SidebarRow>
    ))}
  </div>
);
`,
      );
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics).toEqual([]);
    });
  });

  describe("array literal receivers — rows carry identity, so plain literals fire (fn-hunt sweep)", () => {
    it("flags a module const array of object literals mapped with an index key", () => {
      const result = runRule(
        noArrayIndexAsKey,
        `const STEPS = [
  { title: "Install", body: "npm i" },
  { title: "Run", body: "npm start" },
];
const Steps = () => (
  <ol>
    {STEPS.map((step, index) => (
      <StepCard key={index} title={step.title} body={step.body} />
    ))}
  </ol>
);
`,
      );
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics).toHaveLength(1);
    });

    it("flags an inline array literal receiver with stateful children", () => {
      const result = runRule(
        noArrayIndexAsKey,
        `const CountTextOptions = ({ setCountText }) => (
  <div>
    {["18 matches", "36 matches", ""].map((countText, index) => (
      <label key={index}>
        <input type="radio" onChange={() => setCountText(countText)} />
        {countText}
      </label>
    ))}
  </div>
);
`,
      );
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics).toHaveLength(1);
    });

    it("stays silent when the receiver is a destructured prop DEFAULT of a static literal (tracecat locked-feature)", () => {
      const result = runRule(
        noArrayIndexAsKey,
        `const LOCKED_FEATURE_BULLETS = [
  "Get production-ready automations.",
  "Author, version, and publish skills.",
];
const LockedFeatureModal = ({ bullets = LOCKED_FEATURE_BULLETS }) => (
  <ul>
    {bullets.map((bullet, index) => (
      <li key={\`bullet-\${index}\`}>{bullet}</li>
    ))}
  </ul>
);
`,
      );
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics).toEqual([]);
    });

    it("still flags when the array literal contains a spread (length can change)", () => {
      const result = runRule(
        noArrayIndexAsKey,
        `const List = ({ items, extra }) => (
  <ul>
    {[...items, extra].map((item, index) => (
      <Row key={index} item={item} />
    ))}
  </ul>
);
`,
      );
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics).toHaveLength(1);
    });

    it("still flags when the static-looking binding is mutated elsewhere", () => {
      const result = runRule(
        noArrayIndexAsKey,
        `const rows = [{ id: 1 }, { id: 2 }];
const addRow = (row) => {
  rows.push(row);
};
const Table = () => (
  <tbody>
    {rows.map((row, index) => (
      <RowView key={index} row={row} />
    ))}
  </tbody>
);
`,
      );
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics).toHaveLength(1);
    });

    it("still flags when the static-looking binding is sorted in place", () => {
      const result = runRule(
        noArrayIndexAsKey,
        `const Scores = ({ order }) => {
  const scores = [{ value: 3 }, { value: 1 }];
  scores.sort((a, b) => (order === "asc" ? a.value - b.value : b.value - a.value));
  return scores.map((score, index) => <Score key={index} value={score.value} />);
};
`,
      );
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics).toHaveLength(1);
    });
  });

  describe("placeholder and memoized receivers (mined FP cluster)", () => {
    it("stays silent on Array.from({length}).fill('') placeholder chains", () => {
      const result = runRule(
        noArrayIndexAsKey,
        `const MockData = ({ text }) =>
  Array.from({ length: 50 })
    .fill("")
    .map((_, index) => <MockRow key={index}>{text}</MockRow>);
`,
      );
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics).toEqual([]);
    });

    it("stays silent on [...Array(computedCount)] skeleton placeholders", () => {
      const result = runRule(
        noArrayIndexAsKey,
        `const PendingRows = ({ total, current }) => (
  <ul>
    {[...Array(Math.min(total - current, 3))].map((_, i) => (
      <PendingSkeleton key={\`pending-\${i}\`} />
    ))}
  </ul>
);
`,
      );
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics).toEqual([]);
    });

    it("stays silent when the receiver is a useMemo list with empty deps", () => {
      const result = runRule(
        noArrayIndexAsKey,
        `const Particles = ({ count }) => {
  const particles = useMemo(() => buildParticles(count), []);
  return particles.map((particle, index) => <Particle key={index} particle={particle} />);
};
`,
      );
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics).toEqual([]);
    });

    it("stays silent when the receiver is a useMemo returning an array literal", () => {
      const result = runRule(
        noArrayIndexAsKey,
        `const MoreActions = ({ onDelete, canDelete }) => {
  const actions = useMemo(() => {
    return [{ label: "Delete", disabled: !canDelete, onClick: onDelete }];
  }, [canDelete, onDelete]);
  return actions.map((action, index) => <ActionButton key={index} action={action} />);
};
`,
      );
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics).toEqual([]);
    });

    it("still flags a mutated placeholder receiver", () => {
      const result = runRule(
        noArrayIndexAsKey,
        `const List = ({ item }) => {
  const placeholders = Array.from({ length: 3 });
  placeholders.push(item);
  return placeholders.map((placeholder, index) => (
    <Row key={index} placeholder={placeholder} />
  ));
};
`,
      );
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics).toHaveLength(1);
    });

    it("still flags a mutated fixed memo receiver", () => {
      const result = runRule(
        noArrayIndexAsKey,
        `const List = ({ items }) => {
  const rows = useMemo(() => items, []);
  rows.reverse();
  return rows.map((row, index) => <Row key={index} row={row} />);
};
`,
      );
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics).toHaveLength(1);
    });

    it("still flags a useMemo receiver whose factory filters data with live deps", () => {
      const result = runRule(
        noArrayIndexAsKey,
        `const List = ({ items, query }) => {
  const visible = useMemo(() => items.filter((item) => item.name.includes(query)), [items, query]);
  return visible.map((item, index) => <Row key={index} item={item} />);
};
`,
      );
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics).toHaveLength(1);
    });

    it("flags a composite key whose same-map item read is wrapped in String() (fn-hunt sweep)", () => {
      const result = runRule(
        noArrayIndexAsKey,
        `const Options = ({ options }) => (
  <div>
    {options.map((option, index) => (
      <Option key={\`\${String(option.value)}-\${index}\`} option={option} />
    ))}
  </div>
);
`,
      );
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics).toHaveLength(1);
    });
  });

  describe("index laundering the old detector missed (mined FN cluster)", () => {
    // Per the official prompt, only indexes named i / idx / index fire —
    // `key`, `rowIndex`, `ti`, `j` are outside the documented name set.
    it("stays silent on an iterator callback whose second parameter has a non-index name (cloudscape box-nesting)", () => {
      const result = runRule(
        noArrayIndexAsKey,
        `const Permutations = ({ colorPermutations }) => (
  <div>
    {colorPermutations.map((permutation, key) => (
      <PermutationBox key={key} {...permutation} />
    ))}
  </div>
);
`,
      );
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics).toEqual([]);
    });

    it("stays silent on a template key built from a descriptively named map index", () => {
      const result = runRule(
        noArrayIndexAsKey,
        `const Grid = ({ rows }) => (
  <table>
    <tbody>
      {rows.map((row, rowIndex) => (
        <GridRow key={\`r-\${rowIndex}\`} row={row} />
      ))}
    </tbody>
  </table>
);
`,
      );
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics).toEqual([]);
    });

    it("flags an index laundered through a local variable", () => {
      const result = runRule(
        noArrayIndexAsKey,
        `const Fields = ({ formFieldItems }) => (
  <div>
    {formFieldItems.map((field, index) => {
      const fieldKey = index;
      return <FormField key={fieldKey} field={field} />;
    })}
  </div>
);
`,
      );
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics).toHaveLength(1);
    });

    // fn-mining sweep: an arithmetic offset keeps the key index-derived.
    it("flags an index offset by a numeric literal", () => {
      const result = runRule(
        noArrayIndexAsKey,
        `const List = ({ items }) => (
  <ul>
    {items.map((item, index) => (
      <Row key={index + 1} data={item} />
    ))}
  </ul>
);
`,
      );
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics).toHaveLength(1);
    });

    // fn-mining sweep: unary negation is still an injective function of
    // the position.
    it("flags an index negated by a unary expression", () => {
      const result = runRule(
        noArrayIndexAsKey,
        `const List = ({ items }) => (
  <ul>
    {items.map((item, index) => (
      <Row key={-index} data={item} />
    ))}
  </ul>
);
`,
      );
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics).toHaveLength(1);
    });

    it("stays silent on an arithmetic key whose identifier is not a positional index", () => {
      const result = runRule(
        noArrayIndexAsKey,
        `const Pager = ({ page, items }) => (
  <ul>
    {items.map((item) => (
      <Row key={page + 1} data={item} />
    ))}
  </ul>
);
`,
      );
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics).toEqual([]);
    });

    it("flags an index laundered through a template-literal variable", () => {
      const result = runRule(
        noArrayIndexAsKey,
        `const List = ({ items }) => (
  <ul>
    {items.map((item, i) => {
      const itemKey = \`item-\${i}\`;
      return <Row key={itemKey} item={item} />;
    })}
  </ul>
);
`,
      );
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics).toHaveLength(1);
    });
  });

  describe("index-keyed fragments wrapping stateful children (mined FN cluster)", () => {
    it("flags React.Fragment keyed by index when its children carry state (cloudscape performance marks)", () => {
      const result = runRule(
        noArrayIndexAsKey,
        `const Marks = ({ marks }) => (
  <dl>
    {marks.map((mark, index) => (
      <React.Fragment key={index}>
        <dt>{mark.label}</dt>
        <dd>
          <input value={mark.value} />
        </dd>
      </React.Fragment>
    ))}
  </dl>
);
`,
      );
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics).toHaveLength(1);
    });

    it("flags bare Fragment keyed by index around custom components", () => {
      const result = runRule(
        noArrayIndexAsKey,
        `const Links = ({ links }) => (
  <nav>
    {links.map((link, index) => (
      <Fragment key={index}>
        <NavLink href={link.href}>{link.label}</NavLink>
      </Fragment>
    ))}
  </nav>
);
`,
      );
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics).toHaveLength(1);
    });

    it("stays silent on an index-keyed fragment with only static text children", () => {
      const result = runRule(
        noArrayIndexAsKey,
        `const Dividers = ({ sections }) => (
  <div>
    {sections.map((section, index) => (
      <Fragment key={index}>
        <br />
      </Fragment>
    ))}
  </div>
);
`,
      );
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics).toEqual([]);
    });

    it("flags fragments wrapping dynamic React.Children entries", () => {
      const result = runRule(
        noArrayIndexAsKey,
        `const TabContent = ({ children }) => {
  const childArray = React.Children.toArray(children).filter(Boolean);
  return childArray.map((child, index) => (
    <React.Fragment key={index}>{child}</React.Fragment>
  ));
};
`,
      );
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics).toHaveLength(1);
    });

    it("flags fragments wrapping aliased named Children entries", () => {
      const result = runRule(
        noArrayIndexAsKey,
        `import { Children as ReactChildren } from "react";
const TabContent = ({ children }) => {
  const childArray = ReactChildren.toArray(children);
  return childArray.map((child, index) => (
    <Fragment key={index}>{child}</Fragment>
  ));
};
`,
      );
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics).toHaveLength(1);
    });

    it("stays silent when React.Children.toArray normalizes ordinary data", () => {
      const result = runRule(
        noArrayIndexAsKey,
        `const DataRows = ({ items }) => {
  const rows = React.Children.toArray(items);
  return rows.map((row, index) => (
    <Fragment key={index}>{row}</Fragment>
  ));
};
`,
      );
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics).toEqual([]);
    });

    it("flags React.Children.toArray through a transparent children wrapper", () => {
      const result = runRule(
        noArrayIndexAsKey,
        `const TabContent = ({ children }) => {
  const childArray = React.Children.toArray(children as React.ReactNode);
  return childArray.map((child, index) => (
    <Fragment key={index}>{child}</Fragment>
  ));
};
`,
      );
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics).toHaveLength(1);
    });

    it("flags fragments wrapping conditionally normalized React children", () => {
      const result = runRule(
        noArrayIndexAsKey,
        `const TabContent = ({ children }) => {
  const childItems = (Array.isArray(children) ? children : [children]).filter(Boolean);
  return childItems.map((child, i) => <Fragment key={i}>{child}</Fragment>);
};
`,
      );
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics).toHaveLength(1);
    });

    it("flags conditionally normalized React children through a transparent wrapper", () => {
      const result = runRule(
        noArrayIndexAsKey,
        `const TabContent = ({ children }) => {
  const childItems = (Array.isArray(children as React.ReactNode)
    ? children
    : [children]).filter(Boolean);
  return childItems.map((child, i) => <Fragment key={i}>{child}</Fragment>);
};
`,
      );
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics).toHaveLength(1);
    });

    it("stays silent on conditionally normalized text and value inputs", () => {
      const valuesResult = runRule(
        noArrayIndexAsKey,
        `const ValueRows = ({ values }) => {
  const normalized = Array.isArray(values) ? values : [values];
  return normalized.map((value, index) => (
    <Fragment key={index}>{value}</Fragment>
  ));
};
`,
      );
      const textResult = runRule(
        noArrayIndexAsKey,
        `const TextRows = (text) => {
  const normalized = Array.isArray(text) ? text : [text];
  return normalized.map((part, index) => (
    <Fragment key={index}>{part}</Fragment>
  ));
};
`,
      );
      expect(valuesResult.parseErrors).toEqual([]);
      expect(textResult.parseErrors).toEqual([]);
      expect(valuesResult.diagnostics).toEqual([]);
      expect(textResult.diagnostics).toEqual([]);
    });

    it("stays silent on shadowed React and Array lookalikes", () => {
      const reactResult = runRule(
        noArrayIndexAsKey,
        `const React = { Children: { toArray: (value) => value } };
const TextRun = ({ children }) =>
  React.Children.toArray(children).map((child, index) => (
    <React.Fragment key={index}>{child}</React.Fragment>
  ));
`,
      );
      const arrayResult = runRule(
        noArrayIndexAsKey,
        `const Array = { isArray: () => true };
const TextRun = ({ children }) => {
  const items = Array.isArray(children) ? children : [children];
  return items.map((child, index) => (
    <Fragment key={index}>{child}</Fragment>
  ));
};
`,
      );
      expect(reactResult.parseErrors).toEqual([]);
      expect(arrayResult.parseErrors).toEqual([]);
      expect(reactResult.diagnostics).toEqual([]);
      expect(arrayResult.diagnostics).toEqual([]);
    });

    it("flags fragments wrapping dynamically accumulated React children", () => {
      const result = runRule(
        noArrayIndexAsKey,
        `const TabContent = ({ children }) => {
  const childArray = React.Children.toArray(children);
  const toRender = [];
  for (const child of childArray) {
    if (isPanel(child)) toRender.push(<Panel>{child}</Panel>);
    else toRender.push(child);
  }
  return toRender.map((child, i) => (
    <React.Fragment key={i}>{child}</React.Fragment>
  ));
};
`,
      );
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics).toHaveLength(1);
    });

    it("stays silent on fragments wrapping accumulated text", () => {
      const result = runRule(
        noArrayIndexAsKey,
        `const Labels = ({ values }) => {
  const labels = [];
  for (const value of values) labels.push(value.label);
  return labels.map((label, index) => (
    <Fragment key={index}>{label}</Fragment>
  ));
};
`,
      );
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics).toEqual([]);
    });

    it("stays silent on text derived from accumulated React children", () => {
      const result = runRule(
        noArrayIndexAsKey,
        `const Labels = ({ children }) => {
  const childArray = React.Children.toArray(children);
  const labels = [];
  for (const child of childArray) labels.push(child.props.label);
  return labels.map((label, index) => (
    <Fragment key={index}>{label}</Fragment>
  ));
};
`,
      );
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics).toEqual([]);
    });

    it("stays silent on fragments wrapping static accumulated JSX", () => {
      const result = runRule(
        noArrayIndexAsKey,
        `const LoadingRows = ({ count }) => {
  const rows = [];
  for (let index = 0; index < count; index += 1) {
    rows.push(<Skeleton />);
  }
  return rows.map((row, index) => (
    <Fragment key={index}>{row}</Fragment>
  ));
};
`,
      );
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics).toEqual([]);
    });

    it("stays silent on a self-fed empty-array accumulator", () => {
      const result = runRule(
        noArrayIndexAsKey,
        `const Rows = () => {
  const rows = [];
  for (const row of rows) rows.push(row);
  return rows.map((row, index) => (
    <Fragment key={index}>{row}</Fragment>
  ));
};
`,
      );
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics).toEqual([]);
    });

    it("flags loop counters bounded by non-identifier length receivers", () => {
      const callResult = runRule(
        noArrayIndexAsKey,
        `const Rows = () => {
  const rows = [];
  for (let index = 0; index < getItems().length; index += 1) {
    rows.push(<Row key={index} />);
  }
  return rows;
};
`,
      );
      const memberResult = runRule(
        noArrayIndexAsKey,
        `class Rows extends React.Component {
  render() {
    const rows = [];
    for (let index = 0; index < this.items.length; index += 1) {
      rows.push(<Row key={index} />);
    }
    return rows;
  }
}
`,
      );
      expect(callResult.parseErrors).toEqual([]);
      expect(memberResult.parseErrors).toEqual([]);
      expect(callResult.diagnostics).toHaveLength(1);
      expect(memberResult.diagnostics).toHaveLength(1);
    });

    it("stays silent when an unrelated length read does not bound the counter", () => {
      const forResult = runRule(
        noArrayIndexAsKey,
        `const Rows = ({ items }) => {
  const rows = [];
  for (let index = 0; index < 5 && items.length > 0; index += 1) {
    rows.push(<Row key={index} />);
  }
  return rows;
};
`,
      );
      const whileResult = runRule(
        noArrayIndexAsKey,
        `const Rows = ({ items }) => {
  const rows = [];
  let index = 0;
  while (index < 5 && items.length > 0) {
    rows.push(<Row key={index} />);
    index += 1;
  }
  return rows;
};
`,
      );
      expect(forResult.parseErrors).toEqual([]);
      expect(whileResult.parseErrors).toEqual([]);
      expect(forResult.diagnostics).toEqual([]);
      expect(whileResult.diagnostics).toEqual([]);
    });

    it("correlates identical member-chain collections without crossing collection paths", () => {
      const sameCollectionResult = runRule(
        noArrayIndexAsKey,
        `const Gallery = ({ state }) => {
  const rows = [];
  let index = 0;
  while (index < state.photos.length) {
    const photo = state.photos[index];
    rows.push(
      <div aria-hidden>
        <img key={index} src={photo.url} />
      </div>,
    );
    index += 1;
  }
  return rows;
};
`,
      );
      const differentCollectionResult = runRule(
        noArrayIndexAsKey,
        `const Gallery = ({ photos, state }) => {
  const rows = [];
  let index = 0;
  while (index < photos.length) {
    const photo = state.photos[index];
    rows.push(
      <div aria-hidden>
        <img key={index} src={photo.url} />
      </div>,
    );
    index += 1;
  }
  return rows;
};
`,
      );
      expect(sameCollectionResult.parseErrors).toEqual([]);
      expect(differentCollectionResult.parseErrors).toEqual([]);
      expect(sameCollectionResult.diagnostics).toHaveLength(1);
      expect(differentCollectionResult.diagnostics).toEqual([]);
    });

    it("flags stateless wrappers around cast dynamic React children", () => {
      const result = runRule(
        noArrayIndexAsKey,
        `const TabContent = ({ children }) => {
  const normalized = React.Children.toArray(children);
  return normalized.map((child, idx) => (
    <div key={idx}>{child as React.ReactNode}</div>
  ));
};
`,
      );
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics).toHaveLength(1);
    });

    it("stays silent on bare text items inside fragments", () => {
      const result = runRule(
        noArrayIndexAsKey,
        `const TextRun = ({ parts }) =>
  parts.map((part, index) => (
    <Fragment key={index}>
      {index > 0 ? " and " : null}
      {part}
    </Fragment>
  ));
`,
      );
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics).toEqual([]);
    });

    it("stays silent on fragment-wrapped static placeholders", () => {
      const result = runRule(
        noArrayIndexAsKey,
        `const LoadingRows = ({ count }) =>
  Array.from({ length: count }, (_, index) => (
    <Fragment key={index}>
      <Skeleton />
    </Fragment>
  ));
`,
      );
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics).toEqual([]);
    });
  });

  describe("data-indexed while-loop counters", () => {
    it("flags a mutable counter used to select array entries", () => {
      const result = runRule(
        noArrayIndexAsKey,
        `const Gallery = ({ photos, activePhotoIndex, preloadSize }) => {
  let counter = 1;
  let index = activePhotoIndex;
  const preloadPhotos = [];
  while (index < photos.length && counter <= preloadSize) {
    const photo = photos[index];
    preloadPhotos.push(
      <img key={index} src={photo.photo} alt="" aria-hidden="true" />,
    );
    index += 1;
    counter += 1;
  }
  return preloadPhotos;
};
`,
      );
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics).toHaveLength(1);
    });

    it("stays silent on count-only placeholder while loops", () => {
      const result = runRule(
        noArrayIndexAsKey,
        `const LoadingRows = ({ count }) => {
  let index = 0;
  const rows = [];
  while (index < count) {
    rows.push(<Skeleton key={index} />);
    index += 1;
  }
  return rows;
};
`,
      );
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics).toEqual([]);
    });

    it("stays silent when a while-loop key is not used to select array data", () => {
      const result = runRule(
        noArrayIndexAsKey,
        `const SelectedPane = ({ selectedIndex }) => {
  let index = selectedIndex;
  while (shouldRender(index)) {
    return <Pane key={index} selectedIndex={index} />;
  }
  return null;
};
`,
      );
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics).toEqual([]);
    });

    it("stays silent when a while-loop reads an unrelated collection", () => {
      const result = runRule(
        noArrayIndexAsKey,
        `const Gallery = ({ photos, bounds, selectedIndex }) => {
  let index = selectedIndex;
  const rows = [];
  while (index < bounds.length) {
    const photo = photos[index];
    rows.push(<img key={index} src={photo.url} alt="" />);
    index += 1;
  }
  return rows;
};
`,
      );
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics).toEqual([]);
    });
  });

  describe("entries() tuples still resolve as positional indexes", () => {
    it("flags the first tuple element of a for-of over items.entries()", () => {
      const result = runRule(
        noArrayIndexAsKey,
        `const List = ({ items }) => {
  const out = [];
  for (const [index, item] of items.entries()) {
    out.push(<Row key={index} item={item} />);
  }
  return out;
};
`,
      );
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics).toHaveLength(1);
    });

    it("flags the first tuple element of a spread entries() map", () => {
      const result = runRule(
        noArrayIndexAsKey,
        `const List = ({ items }) => (
  <ul>
    {[...items.entries()].map(([index, item]) => (
      <Row key={index} item={item} />
    ))}
  </ul>
);
`,
      );
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics).toHaveLength(1);
    });

    it("stays silent on Object.entries tuples keyed by the property key", () => {
      const result = runRule(
        noArrayIndexAsKey,
        `const Table = ({ record }) => (
  <dl>
    {Object.entries(record).map(([key, value]) => (
      <Row key={key} value={value} />
    ))}
  </dl>
);
`,
      );
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics).toEqual([]);
    });
  });

  describe("docs-validation FP sweep (2026-07)", () => {
    // frimousse emoji-picker sizer: index-keyed rows inside an aria-hidden,
    // height-0 measurement container are invisible — no user-facing hazard.
    it("stays silent inside an aria-hidden sizer container", () => {
      const result = runRule(
        noArrayIndexAsKey,
        `const RowSizer = ({ emojis }) => (
  <div aria-hidden style={{ height: 0, visibility: "hidden" }}>
    <div>
      {emojis.map((emoji, index) => (
        <Emoji key={index} emoji={emoji} />
      ))}
    </div>
  </div>
);
`,
      );
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics).toEqual([]);
    });

    it("still flags an index key when aria-hidden is dynamic", () => {
      const result = runRule(
        noArrayIndexAsKey,
        `const List = ({ emojis, hidden }) => (
  <div aria-hidden={hidden}>
    {emojis.map((emoji, index) => (
      <Emoji key={index} emoji={emoji} />
    ))}
  </div>
);
`,
      );
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics).toHaveLength(1);
    });

    // react-pro-sidebar CodePanel: syntax-highlight tokens rendered through
    // a named callback — inline text runs whose content is the item itself.
    it("stays silent on inline token spans rendered via a named map callback", () => {
      const result = runRule(
        noArrayIndexAsKey,
        `const renderToken = (token, i) => {
  if (token.type === "text") return token.text;
  return (
    <span key={i} className={\`t-\${token.type}\`}>
      {token.text}
    </span>
  );
};
const CodePanel = ({ tokens }) => (
  <pre>
    <code>{tokens.map(renderToken)}</code>
  </pre>
);
`,
      );
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics).toEqual([]);
    });

    // gatsby code-frame: ANSI-decoded fragments as index-keyed spans.
    it("stays silent on inline text-run spans reading only the item", () => {
      const result = runRule(
        noArrayIndexAsKey,
        `const CodeFrame = ({ decoded }) => (
  <pre>
    <code>
      {decoded.map((entry, index) => (
        <span key={\`frame-\${index}\`} style={{ color: entry.fg }}>
          {entry.content}
        </span>
      ))}
    </code>
  </pre>
);
`,
      );
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics).toEqual([]);
    });

    it("still flags an index-keyed li row reading the item", () => {
      const result = runRule(
        noArrayIndexAsKey,
        `const List = ({ items }) => (
  <ul>
    {items.map((item, index) => (
      <li key={index}>{item.name}</li>
    ))}
  </ul>
);
`,
      );
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics).toHaveLength(1);
    });

    // softmaple EditorSurface: compound key mixing the OUTER map's item
    // identity with the inner index — the outer item is the real identity.
    it("stays silent on a compound key using the enclosing map's item identity", () => {
      const result = runRule(
        noArrayIndexAsKey,
        `const PresenceLayer = ({ peers, text }) => (
  <div>
    {peers.map((peer) =>
      peer.rects.map((rect, i) => (
        <SelectionHighlight key={\`sel-\${peer.userId}-\${i}\`} rect={rect} />
      )),
    )}
  </div>
);
`,
      );
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics).toEqual([]);
    });

    it("still flags a template key whose only expression is the index", () => {
      const result = runRule(
        noArrayIndexAsKey,
        `const List = ({ rows }) => (
  <div>
    {rows.map((row, i) => (
      <Row key={\`row-\${i}\`} row={row} />
    ))}
  </div>
);
`,
      );
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics).toHaveLength(1);
    });
  });

  describe("fn-hunt corpus misses (2026-07) — must fire", () => {
    it("stays silent on stateless primitive display rows with duplicate-disambiguating keys", () => {
      const result = runRule(
        noArrayIndexAsKey,
        `const LicenseFeatures = ({ features }) => (
  <ul>
    {features.map((feature, index) => (
      <li key={\`\${feature}-\${index}\`}>{feature}</li>
    ))}
  </ul>
);
`,
      );
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics).toEqual([]);
    });

    it("still flags duplicate-disambiguating keys on editable rows", () => {
      const result = runRule(
        noArrayIndexAsKey,
        `const EditableFeatures = ({ features, setFeature, removeFeature }) => (
  <ul>
    {features.map((feature, index) => (
      <li key={\`\${feature}-\${index}\`}>
        <input value={feature} onChange={(event) => setFeature(index, event.target.value)} />
        <button onClick={() => removeFeature(index)}>Remove</button>
      </li>
    ))}
  </ul>
);
`,
      );
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics).toHaveLength(1);
    });

    it("still flags opaque destructured siblings not represented in the key", () => {
      const result = runRule(
        noArrayIndexAsKey,
        `const Rows = ({ rows }) => (
  <ul>
    {rows.map(({ label, content }, index) => (
      <li key={\`\${label}-\${index}\`}>{content}</li>
    ))}
  </ul>
);
`,
      );
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics).toHaveLength(1);
    });

    it("still flags primitive rows with DOM-managed stateful attributes", () => {
      const result = runRule(
        noArrayIndexAsKey,
        `const EditableLabels = ({ labels }) => (
  <ul>
    {labels.map((label, index) => (
      <li contentEditable key={\`\${label}-\${index}\`}>{label}</li>
    ))}
  </ul>
);
`,
      );
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics).toHaveLength(1);
    });

    it("stays silent when enumerated stateful attributes are statically false", () => {
      const result = runRule(
        noArrayIndexAsKey,
        `const Labels = ({ labels }) => (
  <ul>
    {labels.map((label, index) => (
      <li contentEditable={false} draggable="false" key={\`\${label}-\${index}\`}>{label}</li>
    ))}
  </ul>
);
`,
      );
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics).toEqual([]);
    });

    // glific InteractiveOptions: the map index is forwarded one hop into a
    // render helper whose FIRST parameter is the index.
    it("flags an index forwarded into a render helper's position-0 parameter", () => {
      const result = runRule(
        noArrayIndexAsKey,
        `const Options = ({ values, arrayHelpers }) => {
  const getButtons = (index, helpers) => (
    <ReplyTemplate key={index} index={index} onRemove={() => helpers.remove(index)} />
  );
  return <div>{values.templateButtons.map((row, index) => getButtons(index, arrayHelpers))}</div>;
};
`,
      );
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics).toHaveLength(1);
    });

    // Lumina-Note ChatPanel: <img> keyed by index — media elements carry
    // load state, so the stateless-leaf exemption must not apply.
    it("flags an index-keyed img element", () => {
      const result = runRule(
        noArrayIndexAsKey,
        `const renderMessageContent = (content) =>
  content.map((part, i) => {
    if (part.type === "text") return <span key={i}>{part.text}</span>;
    if (part.type === "image") return <img key={i} src={part.source} alt="attached" />;
    return null;
  });
`,
      );
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics).toHaveLength(1);
    });

    // Lumina-Note RightPanel: composite of the SAME map's item field plus
    // the index — appending the index still remints every key on reorder.
    it("flags a same-item composite key on an interactive row", () => {
      const result = runRule(
        noArrayIndexAsKey,
        `const Backlinks = ({ backlinks, openFile }) => (
  <div>
    {backlinks.map((backlink, idx) => (
      <button key={\`\${backlink.path}-\${idx}\`} onClick={() => openFile(backlink.path)}>
        {backlink.name}
      </button>
    ))}
  </div>
);
`,
      );
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics).toHaveLength(1);
    });

    it("flags a same-item composite key on a sliced dynamic list (lumina deep-research)", () => {
      const result = runRule(
        noArrayIndexAsKey,
        `const Results = ({ results }) => (
  <ul>
    {results.slice(0, 10).map((result, i) => (
      <motion.li key={\`\${result.url}-\${i}\`}>{result.title}</motion.li>
    ))}
  </ul>
);
`,
      );
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics).toHaveLength(1);
    });

    // audius EnterPassword: a plain array literal is NOT the Array.from /
    // new Array placeholder shape — its rows have identity (labels).
    it("flags a template index key over a local array literal of data rows", () => {
      const result = runRule(
        noArrayIndexAsKey,
        `const EnterPassword = ({ requirements, messages }) => {
  const pwdChecks = [
    { status: requirements.number, label: messages.number },
    { status: requirements.length, label: messages.length },
  ];
  return (
    <div>
      {pwdChecks.map((check, i) => (
        <StatusMessage key={\`Check_\${i}\`} status={check.status} label={check.label} />
      ))}
    </div>
  );
};
`,
      );
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics).toHaveLength(1);
    });

    // PortOS UpcomingTasksWidget: composite of a NON-unique item field plus
    // the index over a variably sliced list.
    it("flags a non-identity composite key over a sliced task list", () => {
      const result = runRule(
        noArrayIndexAsKey,
        `const Widget = ({ readyTasks, getTaskIcon }) => (
  <div>
    {readyTasks.slice(0, 3).map((task, index) => (
      <div key={\`\${task.taskType}-ready-\${index}\`}>
        <span aria-hidden="true">{getTaskIcon(task.taskType)}</span>
        <span>{task.description}</span>
      </div>
    ))}
  </div>
);
`,
      );
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics).toHaveLength(1);
    });

    // tracecat codemirror tooltip: local string-literal list whose rows'
    // identity is the string itself.
    it("flags an index key over a local string-literal list rendered as rows", () => {
      const result = runRule(
        noArrayIndexAsKey,
        `const ActionTooltip = ({ action }) => {
  const commonProps = ["result", "error", "status"];
  return (
    <div>
      {commonProps.map((prop, index) => (
        <div key={index} className="action-prop">
          <strong>{prop}</strong>: Access {prop} from this action
        </div>
      ))}
    </div>
  );
};
`,
      );
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics).toHaveLength(1);
    });

    // tracecat validation-errors: .split() output is a data list, not the
    // excluded placeholder shape.
    it("flags an index-keyed fragment over optionally-chained split lines", () => {
      const result = runRule(
        noArrayIndexAsKey,
        `const ValidationErrorMessage = ({ error }) => {
  const formattedMessage = error.msg?.split("\\n").map((line, index) => (
    <React.Fragment key={index}>
      {line}
      <br />
    </React.Fragment>
  ));
  return <pre>{formattedMessage}</pre>;
};
`,
      );
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics).toHaveLength(1);
    });

    // semiotic MarginalGraphics: SVG rects over d3 bins where the callback
    // FILTERS rows (return null) — position is not stable, so the pure-SVG
    // exemption must not apply.
    it("flags index-keyed SVG rects when the callback filters rows out", () => {
      const result = runRule(
        noArrayIndexAsKey,
        `const Histogram = ({ bins, scale, config }) => (
  <g>
    {bins.map((bin, i) => {
      if (bin.x0 == null || bin.x1 == null) return null;
      return <rect key={i} x={scale(bin.x0)} width={scale(bin.x1) - scale(bin.x0)} fill={config.fill} />;
    })}
  </g>
);
`,
      );
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics).toHaveLength(1);
    });

    // bulwarkmail email-composer: composite of the bare item plus index over
    // user-mutable, drag-reorderable chips.
    it("flags a bare-item composite key on editable chips", () => {
      const result = runRule(
        noArrayIndexAsKey,
        `const Chips = ({ chips, onRemove }) => (
  <div>
    {chips.map((chip, i) => (
      <span key={\`\${chip}-\${i}\`} draggable>
        {chip}
        <button onClick={() => onRemove(i)}>x</button>
      </span>
    ))}
  </div>
);
`,
      );
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics).toHaveLength(1);
    });

    it("flags a multi-field composite key that still ends in the index (hyperdx pills)", () => {
      const result = runRule(
        noArrayIndexAsKey,
        `const Pills = ({ visiblePills, handleRemove }) => (
  <div>
    {visiblePills.map((pill, i) => (
      <FilterPill key={\`\${pill.field}-\${pill.type}-\${pill.value}-\${i}\`} pill={pill} onRemove={() => handleRemove(pill)} />
    ))}
  </div>
);
`,
      );
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics).toHaveLength(1);
    });

    // hyperdx WebhookForm: module-scope const literal of template-variable
    // strings — rows have identity, plain literals are not exempt.
    it("flags an index key over a module-scope string-literal list", () => {
      const result = runRule(
        noArrayIndexAsKey,
        `const DEFAULT_BODY = ["__HDX_ALERT_TITLE__", "__HDX_ALERT_BODY__", "__HDX_LINK__"];
const Hint = () => (
  <span>
    {DEFAULT_BODY.map((body, index) => (
      <span key={index}>
        <code>{body}</code>
        {index < DEFAULT_BODY.length - 1 && ", "}
      </span>
    ))}
  </span>
);
`,
      );
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics).toHaveLength(1);
    });

    // hyperdx KeyboardShortcutsModal: composite mixing an outer descriptive
    // index, the inner index, and the bare inner item — no stable identity.
    it("flags a composite key of outer index, inner index, and bare item", () => {
      const result = runRule(
        noArrayIndexAsKey,
        `const Shortcuts = ({ SHORTCUTS }) => (
  <div>
    {SHORTCUTS.map(({ keys, label }, rowIndex) => (
      <React.Fragment key={rowIndex}>
        {keys.map((key, i) => (
          <React.Fragment key={\`\${rowIndex}-\${i}-\${key}\`}>
            <Kbd size="xs">{key}</Kbd>
          </React.Fragment>
        ))}
        <span>{label}</span>
      </React.Fragment>
    ))}
  </div>
);
`,
      );
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics.length).toBeGreaterThanOrEqual(1);
    });

    it("flags a same-item composite key on removable participant chips", () => {
      const result = runRule(
        noArrayIndexAsKey,
        `const Participants = ({ participants, onRemove }) => (
  <div>
    {participants.map((p, i) => (
      <span key={\`\${p.email}-\${i}\`}>
        <button onClick={() => onRemove(p.email)}>{p.name || p.email}</button>
      </span>
    ))}
  </div>
);
`,
      );
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics).toHaveLength(1);
    });

    it("flags an index-prefixed composite key on navigation breadcrumbs", () => {
      const result = runRule(
        noArrayIndexAsKey,
        `const Breadcrumbs = ({ breadcrumbs, onNavigate }) => (
  <nav>
    {breadcrumbs.map((crumb, i) => (
      <span key={\`\${i}:\${crumb.path}\`}>
        <button onClick={() => onNavigate(crumb.path)}>{crumb.name}</button>
      </span>
    ))}
  </nav>
);
`,
      );
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics).toHaveLength(1);
    });

    it("flags an index key over split() keyboard-shortcut fragments with a bare item child", () => {
      const result = runRule(
        noArrayIndexAsKey,
        `const ShortcutKeys = ({ shortcutKey }) => {
  const keys = shortcutKey.split(" / ");
  return (
    <div>
      {keys.map((key, index) => (
        <span key={index}>
          {index > 0 && <span>or</span>}
          <kbd>{key}</kbd>
        </span>
      ))}
    </div>
  );
};
`,
      );
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics).toHaveLength(1);
    });
  });

  describe("delta-results corpus FPs (2026-07) — must stay silent", () => {
    // nexu-io UseEverywhereModal: laundered composite of a stable container
    // id plus the inner index over static documentation snippets.
    it("stays silent on a laundered composite key of a stable .id plus index", () => {
      const result = runRule(
        noArrayIndexAsKey,
        `const SectionView = ({ section, snippetCopy, onCopySnippet }) => (
  <div>
    {section.snippets.map((snippet, idx) => {
      const key = \`\${section.id}-\${idx}\`;
      return (
        <div key={key}>
          <span>{snippet.label}</span>
          <button onClick={() => onCopySnippet(key, snippet)}>copy</button>
        </div>
      );
    })}
  </div>
);
`,
      );
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics).toEqual([]);
    });

    // semiotic renderToStaticSVG: a list of renderer FUNCTIONS invoked as
    // the row content — the item is callable, position is its identity.
    it("stays silent on index-keyed fragments whose content is the invoked item", () => {
      const result = runRule(
        noArrayIndexAsKey,
        `const PreRenderers = ({ renderers, scene, scales }) => (
  <g>
    {renderers
      .map((fn, i) => {
        try {
          return <React.Fragment key={\`pre-\${i}\`}>{fn(scene, scales)}</React.Fragment>;
        } catch {
          return null;
        }
      })
      .filter(Boolean)}
  </g>
);
`,
      );
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics).toEqual([]);
    });

    // Lumina-Note AgentMessageRenderer: descriptive index name outside the
    // documented i/idx/index set.
    it("stays silent on a laundered composite key with a descriptive index name", () => {
      const result = runRule(
        noArrayIndexAsKey,
        `const Round = ({ round, t }) =>
  round.parts.map((part, partIndex) => {
    const key = \`\${round.roundKey}-part-\${partIndex}\`;
    if (part.type === "thinking") return <ThinkingCollapsible key={key} thinking={part.content} t={t} />;
    return <ToolCallCollapsible key={key} tool={part.tool} t={t} />;
  });
`,
      );
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics).toEqual([]);
    });

    // Per the official prompt, only iteration indexes NAMED i / idx / index
    // fire — `key`, `ti`, `j`, `itemIndex` do not.
    it("stays silent on an iterator second parameter named `key` (cloudscape demo pages)", () => {
      const result = runRule(
        noArrayIndexAsKey,
        `const IconOptions = ({ icons }) => (
  <select>
    {Object.keys(icons).map((icon, key) => (
      <option value={icon} key={key}>{icon}</option>
    ))}
  </select>
);
`,
      );
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics).toEqual([]);
    });

    it("stays silent on an iterator second parameter named `ti` (PortOS checklist)", () => {
      const result = runRule(
        noArrayIndexAsKey,
        `const PhaseCard = ({ plan }) => (
  <div>
    {plan.tasks.map((task, ti) => (
      <div key={ti}>
        <span>{task.completed ? "done" : "todo"}</span>
        <span>{task.text}</span>
      </div>
    ))}
  </div>
);
`,
      );
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics).toEqual([]);
    });

    it("stays silent on nested iterators indexed by `j` (psysonic word spans)", () => {
      const result = runRule(
        noArrayIndexAsKey,
        `const Traits = ({ newDimensions }) => (
  <div>
    {newDimensions.map((dim, i) => (
      <div key={i}>
        <div>{dim.name}</div>
        {dim.traits.map((t, j) => (
          <div key={j}>
            <span>{t.trait}:</span> {t.expression}
          </div>
        ))}
      </div>
    ))}
  </div>
);
`,
      );
      expect(result.parseErrors).toEqual([]);
      // Only the outer `i` key may fire; the inner `j` key must not.
      expect(result.diagnostics).toHaveLength(1);
    });

    it("stays silent on an iterator second parameter named `itemIndex` (cloudscape key-value pairs)", () => {
      const result = runRule(
        noArrayIndexAsKey,
        `const Group = ({ pair }) => (
  <dl>
    {pair.items.map((item, itemIndex) => (
      <div key={itemIndex}>
        <InternalKeyValuePair {...item} />
      </div>
    ))}
  </dl>
);
`,
      );
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics).toEqual([]);
    });

    // dtale ViewRow: fragment rows whose content is member reads of the
    // item (including computed reads keyed BY the item) — pure display.
    it("stays silent on index-keyed fragments of item-derived display text", () => {
      const result = runRule(
        noArrayIndexAsKey,
        `const ViewRow = ({ displayCols, row }) => (
  <div>
    {displayCols.map((colCfg, idx) => (
      <React.Fragment key={idx}>
        <div>
          <b>{\`\${colCfg.name}:\`}</b>
          <div>{row[colCfg.name].view}</div>
        </div>
      </React.Fragment>
    ))}
  </div>
);
`,
      );
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics).toEqual([]);
    });

    // rozenite KeyValueGrid: fragment wrapping display-only spans reading
    // item fields.
    it("stays silent on index-keyed fragments of item member-read spans", () => {
      const result = runRule(
        noArrayIndexAsKey,
        `const KeyValueGrid = ({ items }) => (
  <div>
    {items.map((item, index) => (
      <Fragment key={index}>
        <span>{item.key}</span>
        <span>{item.value}</span>
      </Fragment>
    ))}
  </div>
);
`,
      );
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics).toEqual([]);
    });

    // devlovers BlogPostRenderer: recursive AST renderer keying stateless
    // block elements whose children derive from the item node.
    it("stays silent on a laundered index key whose children derive from the item", () => {
      const result = runRule(
        noArrayIndexAsKey,
        `const renderNode = (node, index) => {
  const children = node.content?.map((child, i) => renderNode(child, i));
  const key = \`node-\${index}\`;
  switch (node.type) {
    case "blockquote":
      return <blockquote key={key}>{children}</blockquote>;
    case "bulletList":
      return <ul key={key}>{children}</ul>;
    default:
      return null;
  }
};
`,
      );
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics).toEqual([]);
    });
  });
});

describe("placeholder indices passed to class render methods", () => {
  it("allows numeric placeholder keys through a local method call", () => {
    const result = runRule(
      noArrayIndexAsKey,
      `class Inputs {
      renderInputs(length) { return Array.from({length}, (_, index) => this.renderInput(index + 1)); }
      renderInput(index) { const key = "input-" + index; return <input key={key} />; }
    }`,
    );
    expect(result.diagnostics).toEqual([]);
  });
  it.each([
    `rows.map((row, index) => this.renderInput(index))`,
    `Array.from({length}, (_, index) => this.renderInput(index)); rows.map((row, index) => this.renderInput(index))`,
    `Array.from({length}, (_, index) => this.renderInput(index)); register(this.renderInput)`,
    `Array.from({length}, (_, index) => this.renderInput(index)); rows.map((row, index) => this[methodName](index))`,
    `Array.from({length}, (_, index) => this.renderInput(index)); rows.map((row, index) => other.renderInput(index))`,
  ])("retains warnings for data indices or escaped methods: %s", (calls) => {
    const result = runRule(
      noArrayIndexAsKey,
      `class Inputs {
      renderInputs(rows, length) { ${calls}; }
      renderInput(index) { return <input key={index} />; }
    }`,
    );
    expect(result.diagnostics).toHaveLength(1);
  });
});

describe("numeric placeholder key aliases", () => {
  it.each(["index", "`slot-${index}`", "String(index)"])(
    "accepts a count-loop key alias: %s",
    (key) => {
      const result = runRule(
        noArrayIndexAsKey,
        `
      const Slots = ({ count }) => {
        const slots = [];
        for (let index = 0; index < count; index++) {
          const slotKey = ${key};
          slots.push(<Placeholder key={slotKey} />);
        }
        return slots;
      };
    `,
      );
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics).toEqual([]);
    },
  );

  it("accepts an alias of a count-only while-loop counter", () => {
    const result = runRule(
      noArrayIndexAsKey,
      `
      const Slots = ({ count }) => {
        const slots = [];
        let index = 0;
        while (index < count) {
          const slotKey = String(index);
          slots.push(<Placeholder key={slotKey} />);
          index++;
        }
        return slots;
      };
    `,
    );
    expect(result.diagnostics).toEqual([]);
  });

  it.each(["for", "while"])("still reports a data-indexed %s loop through an alias", (loopKind) => {
    const loop =
      loopKind === "for"
        ? "for (let index = 0; index < items.length; index++)"
        : "let index = 0; while (index < items.length)";
    const result = runRule(
      noArrayIndexAsKey,
      `
      const Rows = ({ items }) => {
        const rows = [];
        ${loop} {
          const rowKey = String(index);
          rows.push(<Row key={rowKey} item={items[index]} />);
          ${loopKind === "while" ? "index++;" : ""}
        }
        return rows;
      };
    `,
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(1);
  });
});

describe("property-based placeholder counts", () => {
  it.each(["settings.rows", "settings['rows']", "settings.rows + 1"])(
    "accepts count-generated slots: %s",
    (count) => {
      const result = runRule(
        noArrayIndexAsKey,
        `const View = ({settings, value}) => Array.from({length: ${count}}, (_, index) => <span key={index}>{value}</span>);`,
      );
      expect(result.diagnostics).toEqual([]);
    },
  );
  it.each([
    "{length: settings.rows, 0: record}",
    "{length: settings.rows, ...records}",
    "{length: settings.rows, [Symbol.iterator]: iterateRecords}",
  ])("keeps real array-like records checked: %s", (source) => {
    const result = runRule(
      noArrayIndexAsKey,
      `Array.from(${source}, (record, index) => <Row key={index} record={record}/>);`,
    );
    expect(result.diagnostics).toHaveLength(1);
  });
});

it("keeps indexed records behind a property count checked", () => {
  expect(
    runRule(
      noArrayIndexAsKey,
      `Array.from({length: settings.rows}, (_, index) => <Row key={index} record={rows[index]}/>);`,
    ).diagnostics,
  ).toHaveLength(1);
});
it("does not trust a shadowed Array factory", () => {
  expect(
    runRule(
      noArrayIndexAsKey,
      `const View = ({Array, settings}) => Array.from({length: settings.rows}, (record, index) => <Row key={index} record={record}/>);`,
    ).diagnostics,
  ).toHaveLength(1);
});

describe("identical literal placeholder values", () => {
  it.each(["['*', '*', '*']", "[0, 0, 0]", "[null, null]"])(
    "accepts indistinguishable fixed slots: %s",
    (items) => {
      expect(
        runRule(
          noArrayIndexAsKey,
          `${items}.map((value, index) => <Glyph key={index} value={value} delay={index * 0.1}/>);`,
        ).diagnostics,
      ).toEqual([]);
    },
  );
  it.each(["['a', 'b']", "[0, 1]", "[{}, {}]", "[record, record]", "['*', ...values]"])(
    "keeps distinct or unknown records checked: %s",
    (items) => {
      expect(
        runRule(
          noArrayIndexAsKey,
          `${items}.map((value, index) => <Row key={index} value={value}/>);`,
        ).diagnostics,
      ).toHaveLength(1);
    },
  );
  it("keeps changed placeholder bindings checked", () => {
    expect(
      runRule(
        noArrayIndexAsKey,
        `const values = ['*', '*']; values.push(record); values.map((value, index) => <Row key={index} value={value}/>);`,
      ).diagnostics,
    ).toHaveLength(1);
  });
});

it.each(["records[index]", "records.at(index)", "getRecord(index)"])(
  "keeps external indexed records checked: %s",
  (record) => {
    expect(
      runRule(
        noArrayIndexAsKey,
        `['*', '*'].map((_, index) => <Row key={index} record={${record}}/>);`,
      ).diagnostics,
    ).toHaveLength(1);
  },
);

describe("plain string token rows", () => {
  it.each(["path.split('/')", "path.split('/').filter(Boolean)"])(
    "accepts plain token text: %s",
    (items) => {
      expect(
        runRule(
          noArrayIndexAsKey,
          `const View = () => { const path = '/guide/start'; const parts = ${items}; return parts.map((part, index) => <span key={index}><span>{part}</span></span>); };`,
        ).diagnostics,
      ).toEqual([]);
    },
  );
  it.each(["<input defaultValue={part}/>", "<Row value={part}/>", "<video src={part}/>"])(
    "keeps stateful token rows checked: %s",
    (children) => {
      expect(
        runRule(
          noArrayIndexAsKey,
          `const View = () => { const path = '/guide/start'; return path.split('/').filter(Boolean).map((part, index) => <span key={index}>${children}</span>); };`,
        ).diagnostics,
      ).toHaveLength(1);
    },
  );
  it("keeps unknown split methods checked", () => {
    expect(
      runRule(
        noArrayIndexAsKey,
        `const View = ({source}) => source.split('/').map((part, index) => <span key={index}><span>{part}</span></span>);`,
      ).diagnostics,
    ).toHaveLength(1);
  });
});

it("keeps changed token arrays checked", () => {
  expect(
    runRule(
      noArrayIndexAsKey,
      `const parts = 'one/two'.split('/'); parts.push(<Row/>); parts.map((part, index) => <span key={index}>{part}</span>);`,
    ).diagnostics,
  ).toHaveLength(1);
});

describe("position-only map output", () => {
  it.each(["values.map", "values?.map"])(
    "accepts identical slots that ignore item values: %s",
    (map) => {
      expect(
        runRule(
          noArrayIndexAsKey,
          `const Slider = ({values, label}) => ${map}((_, index) => <Thumb key={index} aria-label={label}/>);`,
        ).diagnostics,
      ).toEqual([]);
    },
  );
  it.each([
    "(item, index) => <Row key={index} item={item}/>",
    "(_, index) => <Row key={index} item={items[index]}/>",
    "(_, index, items) => <Row key={index} item={items.at(index)}/>",
    "(_, index) => <Row key={index} item={getItem(index)}/>",
  ])("keeps record-dependent output checked: %s", (callback) => {
    expect(runRule(noArrayIndexAsKey, `values.map(${callback});`).diagnostics).toHaveLength(1);
  });
});

describe("primitive cumulative labels", () => {
  it.each([
    ["total += amount", "<span>{total}</span>", 0],
    ["total += amount", "<input defaultValue={total} />", 1],
    ["total = amount", "<span>{total}</span>", 1],
    ["total ||= amount", "<span>{total}</span>", 1],
    ["total += amount", "<Label value={total} />", 1],
  ])("checks %s with %s", (update, content, expected) => {
    const result = runRule(
      noArrayIndexAsKey,
      `
      function Scale({ amounts }) {
        let total = 0;
        return amounts.map((amount, index) => {
          ${update};
          return <div key={index}>${content}</div>;
        });
      }
    `,
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(expected);
  });
});

describe("count-built placeholder arrays", () => {
  it.each([
    ["count", "<span key={slot}>...</span>", "", 0],
    ["count", "<input key={slot} defaultValue={slot} />", "", 1],
    ["records.length", "<span key={slot}>...</span>", "", 1],
    ["count", "<span key={slot}>{records[slot]}</span>", "", 1],
    ["count", "<span key={slot}>...</span>", "elements.reverse();", 1],
    ["count", "<span key={slot}>...</span>", "elements.push(extra);", 1],
    [
      "count",
      "<span key={slot}>...</span>",
      "const expose = () => { return elements; }; expose().push(...records);",
      1,
    ],
    [
      "count",
      "<span key={slot}>...</span>",
      "const expose = () => { return count ? elements : []; }; expose().push(extra);",
      1,
    ],
  ])("checks placeholder provenance %s %s %s", (bound, content, mutation, expected) => {
    const result = runRule(
      noArrayIndexAsKey,
      `
      function Skeleton({ count, records, extra, Wrapper }) {
        const elements = [];
        for (let slot = 0; slot < ${bound}; slot++) {
          const placeholder = ${content};
          elements.push(placeholder);
        }
        ${mutation}
        return elements.map((element, index) => <Wrapper key={index}>{element}</Wrapper>);
      }
    `,
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(expected);
  });
});

describe("closed stable focus carrier", () => {
  it("focus-inert", () => {
    const result = runRule(
      noArrayIndexAsKey,
      'import React from "react";\ninterface DisplayProps { text: string; pattern?: RegExp | null; onPick?(text: string): void; }\nexport function Display(props: DisplayProps) {\n  const act = () => { if (props.onPick) { props.onPick(props.text); } };\n  const renderText = () => {\n    const { pattern } = props;\n    if (pattern) {\n      return props.text.split(pattern).map((part, index) => part.match(pattern) ? <b key={index}>{part}</b> : part);\n    }\n    return props.text;\n  };\n  return <div tabIndex={0} inert onClick={act}><span>{renderText()}</span></div>;\n}\n',
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(1);
  });
  it("focus-editable-false", () => {
    const result = runRule(
      noArrayIndexAsKey,
      'import React from "react";\ninterface DisplayProps { text: string; pattern?: RegExp | null; onPick?(text: string): void; }\nexport function Display(props: DisplayProps) {\n  const act = () => { if (props.onPick) { props.onPick(props.text); } };\n  const renderText = () => {\n    const { pattern } = props;\n    if (pattern) {\n      return props.text.split(pattern).map((part, index) => part.match(pattern) ? <b key={index}>{part}</b> : part);\n    }\n    return props.text;\n  };\n  return <div tabIndex={0} contentEditable={false} onClick={act}><span>{renderText()}</span></div>;\n}\n',
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(1);
  });
  it("focus-event-target", () => {
    const result = runRule(
      noArrayIndexAsKey,
      'import React from "react";\ninterface DisplayProps { text: string; pattern?: RegExp | null; onPick?(text: string): void; }\nexport function Display(props: DisplayProps) {\n  const act = (event) => { props.onPick(event.target); };\n  const renderText = () => {\n    const { pattern } = props;\n    if (pattern) {\n      return props.text.split(pattern).map((part, index) => part.match(pattern) ? <b key={index}>{part}</b> : part);\n    }\n    return props.text;\n  };\n  return <div tabIndex={0} onClick={act}><span>{renderText()}</span></div>;\n}\n',
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(1);
  });
  it("focus-higher-event-target", () => {
    const result = runRule(
      noArrayIndexAsKey,
      'import React from "react";\ninterface DisplayProps { text: string; pattern?: RegExp | null; onPick?(text: string): void; }\nexport function Display(props: DisplayProps) {\n  const act = () => { if (props.onPick) { props.onPick(props.text); } };\n  const renderText = () => {\n    const { pattern } = props;\n    if (pattern) {\n      return props.text.split(pattern).map((part, index) => part.match(pattern) ? <b key={index}>{part}</b> : part);\n    }\n    return props.text;\n  };\n  return <section onClick={(event) => remember(event.target)}><div tabIndex={0} onClick={act}><span>{renderText()}</span></div></section>;\n}\n',
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(1);
  });
  it("focus-class-call", () => {
    const result = runRule(
      noArrayIndexAsKey,
      'import React from "react";\ninterface DisplayProps { text: string; pattern?: RegExp | null; onPick?(text: string): void; }\nexport function Display(props: DisplayProps) {\n  const act = () => { if (props.onPick) { props.onPick(props.text); } };\n  const renderText = () => {\n    const { pattern } = props;\n    if (pattern) {\n      return props.text.split(pattern).map((part, index) => part.match(pattern) ? <b key={index}>{part}</b> : part);\n    }\n    return props.text;\n  };\n  return <div tabIndex={0} className={observe(props.text)} onClick={act}><span>{renderText()}</span></div>;\n}\n',
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(1);
  });
  it("focus-class-getter", () => {
    const result = runRule(
      noArrayIndexAsKey,
      'import React from "react";\ninterface DisplayProps { text: string; pattern?: RegExp | null; onPick?(text: string): void; }\nexport function Display(props: DisplayProps) {\n  const act = () => { if (props.onPick) { props.onPick(props.text); } };\n  const renderText = () => {\n    const { pattern } = props;\n    if (pattern) {\n      return props.text.split(pattern).map((part, index) => part.match(pattern) ? <b key={index}>{part}</b> : part);\n    }\n    return props.text;\n  };\n  return <div tabIndex={0} className={record.name} onClick={act}><span>{renderText()}</span></div>;\n}\n',
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(1);
  });
  it("focus-dynamic-key", () => {
    const result = runRule(
      noArrayIndexAsKey,
      'import React from "react";\ninterface DisplayProps { text: string; pattern?: RegExp | null; onPick?(text: string): void; }\nexport function Display(props: DisplayProps) {\n  const act = () => { if (props.onPick) { props.onPick(props.text); } };\n  const renderText = () => {\n    const { pattern } = props;\n    if (pattern) {\n      return props.text.split(pattern).map((part, index) => part.match(pattern) ? <b key={index}>{part}</b> : part);\n    }\n    return props.text;\n  };\n  return <div tabIndex={0} key={props.text} onClick={act}><span>{renderText()}</span></div>;\n}\n',
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(1);
  });
  it("focus-handler-alias", () => {
    const result = runRule(
      noArrayIndexAsKey,
      'import React from "react";\ninterface DisplayProps { text: string; pattern?: RegExp | null; onPick?(text: string): void; }\nexport function Display(props: DisplayProps) {\n  const act = () => { if (props.onPick) { props.onPick(props.text); } };\n  const renderText = () => {\n    const { pattern } = props;\n    if (pattern) {\n      return props.text.split(pattern).map((part, index) => part.match(pattern) ? <b key={index}>{part}</b> : part);\n    }\n    return props.text;\n  };\n  const alias = act;\n  return <div tabIndex={0} onClick={act}><span>{renderText()}</span></div>;\n}\n',
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(1);
  });
  it("focus-result-binding", () => {
    const result = runRule(
      noArrayIndexAsKey,
      'import React from "react";\ninterface DisplayProps { text: string; pattern?: RegExp | null; onPick?(text: string): void; }\nexport function Display(props: DisplayProps) {\n  const act = () => { if (props.onPick) { const result = props.onPick(props.text); remember(result); } };\n  const renderText = () => {\n    const { pattern } = props;\n    if (pattern) {\n      return props.text.split(pattern).map((part, index) => part.match(pattern) ? <b key={index}>{part}</b> : part);\n    }\n    return props.text;\n  };\n  return <div tabIndex={0} onClick={act}><span>{renderText()}</span></div>;\n}\n',
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(1);
  });
  it("focus-ref", () => {
    const result = runRule(
      noArrayIndexAsKey,
      'import React from "react";\ninterface DisplayProps { text: string; pattern?: RegExp | null; onPick?(text: string): void; }\nexport function Display(props: DisplayProps) {\n  const act = () => { if (props.onPick) { props.onPick(props.text); } };\n  const renderText = () => {\n    const { pattern } = props;\n    if (pattern) {\n      return props.text.split(pattern).map((part, index) => part.match(pattern) ? <b key={index}>{part}</b> : part);\n    }\n    return props.text;\n  };\n  return <div tabIndex={0} ref={ref} onClick={act}><span>{renderText()}</span></div>;\n}\n',
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(1);
  });
  it("focus-spread", () => {
    const result = runRule(
      noArrayIndexAsKey,
      'import React from "react";\ninterface DisplayProps { text: string; pattern?: RegExp | null; onPick?(text: string): void; }\nexport function Display(props: DisplayProps) {\n  const act = () => { if (props.onPick) { props.onPick(props.text); } };\n  const renderText = () => {\n    const { pattern } = props;\n    if (pattern) {\n      return props.text.split(pattern).map((part, index) => part.match(pattern) ? <b key={index}>{part}</b> : part);\n    }\n    return props.text;\n  };\n  return <div tabIndex={0} {...extra} onClick={act}><span>{renderText()}</span></div>;\n}\n',
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(1);
  });
  it("focus-opaque", () => {
    const result = runRule(
      noArrayIndexAsKey,
      'import React from "react";\ninterface DisplayProps { text: string; pattern?: RegExp | null; onPick?(text: string): void; }\nexport function Display(props: DisplayProps) {\n  const act = () => { if (props.onPick) { props.onPick(props.text); } };\n  const renderText = () => {\n    const { pattern } = props;\n    if (pattern) {\n      return props.text.split(pattern).map((part, index) => part.match(pattern) ? <b key={index}>{part}</b> : part);\n    }\n    return props.text;\n  };\n  return <div tabIndex={0} onClick={act}><Opaque>{renderText()}</Opaque></div>;\n}\n',
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(1);
  });
  it("focus-this", () => {
    const result = runRule(
      noArrayIndexAsKey,
      'import React from "react";\ninterface DisplayProps { text: string; pattern?: RegExp | null; onPick?(text: string): void; }\nexport function Display(props: DisplayProps) {\n  const act = () => { if (props.onPick) { props.onPick(this.text); } };\n  const renderText = () => {\n    const { pattern } = props;\n    if (pattern) {\n      return props.text.split(pattern).map((part, index) => part.match(pattern) ? <b key={index}>{part}</b> : part);\n    }\n    return props.text;\n  };\n  return <div tabIndex={0} onClick={act}><span>{renderText()}</span></div>;\n}\n',
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(1);
  });
  it("focus-arguments", () => {
    const result = runRule(
      noArrayIndexAsKey,
      'import React from "react";\ninterface DisplayProps { text: string; pattern?: RegExp | null; onPick?(text: string): void; }\nexport function Display(props: DisplayProps) {\n  const act = () => { if (props.onPick) { props.onPick(arguments[0]); } };\n  const renderText = () => {\n    const { pattern } = props;\n    if (pattern) {\n      return props.text.split(pattern).map((part, index) => part.match(pattern) ? <b key={index}>{part}</b> : part);\n    }\n    return props.text;\n  };\n  return <div tabIndex={0} onClick={act}><span>{renderText()}</span></div>;\n}\n',
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(1);
  });
  it("focus-document-alias", () => {
    const result = runRule(
      noArrayIndexAsKey,
      'import React from "react";\ninterface DisplayProps { text: string; pattern?: RegExp | null; onPick?(text: string): void; }\nexport function Display(props: DisplayProps) {\n  const target = document;\n  const act = () => { if (props.onPick) { props.onPick(props.text); } };\n  const renderText = () => {\n    const { pattern } = props;\n    if (pattern) {\n      return props.text.split(pattern).map((part, index) => part.match(pattern) ? <b key={index}>{part}</b> : part);\n    }\n    return props.text;\n  };\n  return <div tabIndex={0} onClick={act}><span>{renderText()}</span></div>;\n}\n',
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(1);
  });
  it("focus-unknown-data", () => {
    const result = runRule(
      noArrayIndexAsKey,
      'import React from "react";\ninterface DisplayProps { text: string; pattern?: RegExp | null; onPick?(text: string): void; }\nexport function Display(props: DisplayProps) {\n  const act = () => { if (props.onPick) { props.onPick(getText()); } };\n  const renderText = () => {\n    const { pattern } = props;\n    if (pattern) {\n      return props.text.split(pattern).map((part, index) => part.match(pattern) ? <b key={index}>{part}</b> : part);\n    }\n    return props.text;\n  };\n  return <div tabIndex={0} onClick={act}><span>{renderText()}</span></div>;\n}\n',
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(1);
  });
  it("focus-rest-parameter", () => {
    const result = runRule(
      noArrayIndexAsKey,
      'import React from "react";\ninterface DisplayProps { text: string; pattern?: RegExp | null; onPick?(...text: string[]): void; }\nexport function Display(props: DisplayProps) {\n  const act = () => { if (props.onPick) { props.onPick(props.text); } };\n  const renderText = () => {\n    const { pattern } = props;\n    if (pattern) {\n      return props.text.split(pattern).map((part, index) => part.match(pattern) ? <b key={index}>{part}</b> : part);\n    }\n    return props.text;\n  };\n  return <div tabIndex={0} onClick={act}><span>{renderText()}</span></div>;\n}\n',
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(1);
  });
  it("focus-result-type", () => {
    const result = runRule(
      noArrayIndexAsKey,
      'import React from "react";\ninterface DisplayProps { text: string; pattern?: RegExp | null; onPick?(text: string): object; }\nexport function Display(props: DisplayProps) {\n  const act = () => { if (props.onPick) { props.onPick(props.text); } };\n  const renderText = () => {\n    const { pattern } = props;\n    if (pattern) {\n      return props.text.split(pattern).map((part, index) => part.match(pattern) ? <b key={index}>{part}</b> : part);\n    }\n    return props.text;\n  };\n  return <div tabIndex={0} onClick={act}><span>{renderText()}</span></div>;\n}\n',
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(1);
  });
  it("focus-extra-parameter", () => {
    const result = runRule(
      noArrayIndexAsKey,
      'import React from "react";\ninterface DisplayProps { text: string; pattern?: RegExp | null; onPick?(text: string, index: number): void; }\nexport function Display(props: DisplayProps) {\n  const act = () => { if (props.onPick) { props.onPick(props.text); } };\n  const renderText = () => {\n    const { pattern } = props;\n    if (pattern) {\n      return props.text.split(pattern).map((part, index) => part.match(pattern) ? <b key={index}>{part}</b> : part);\n    }\n    return props.text;\n  };\n  return <div tabIndex={0} onClick={act}><span>{renderText()}</span></div>;\n}\n',
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(1);
  });
  it("focus-duplicate-signature", () => {
    const result = runRule(
      noArrayIndexAsKey,
      'import React from "react";\ninterface DisplayProps { text: string; pattern?: RegExp | null; onPick?(text: string): void; onPick?: (text: string) => void; }\nexport function Display(props: DisplayProps) {\n  const act = () => { if (props.onPick) { props.onPick(props.text); } };\n  const renderText = () => {\n    const { pattern } = props;\n    if (pattern) {\n      return props.text.split(pattern).map((part, index) => part.match(pattern) ? <b key={index}>{part}</b> : part);\n    }\n    return props.text;\n  };\n  return <div tabIndex={0} onClick={act}><span>{renderText()}</span></div>;\n}\n',
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(1);
  });
  it("focus-unguarded-optional", () => {
    const result = runRule(
      noArrayIndexAsKey,
      'import React from "react";\ninterface DisplayProps { text: string; pattern?: RegExp | null; onPick?(text: string): void; }\nexport function Display(props: DisplayProps) {\n  const act = () => { props.onPick(props.text); };\n  const renderText = () => {\n    const { pattern } = props;\n    if (pattern) {\n      return props.text.split(pattern).map((part, index) => part.match(pattern) ? <b key={index}>{part}</b> : part);\n    }\n    return props.text;\n  };\n  return <div tabIndex={0} onClick={act}><span>{renderText()}</span></div>;\n}\n',
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(1);
  });
  it("focus-string-index", () => {
    const result = runRule(
      noArrayIndexAsKey,
      'import React from "react";\ninterface DisplayProps { text: string; pattern?: RegExp | null; onPick?(text: string): void; }\nexport function Display(props: DisplayProps) {\n  const act = () => { if (props.onPick) { props.onPick(props.text); } };\n  const renderText = () => {\n    const { pattern } = props;\n    if (pattern) {\n      return props.text.split(pattern).map((part, index) => part.match(pattern) ? <b key={index}>{part}</b> : part);\n    }\n    return props.text;\n  };\n  return <div tabIndex="0" onClick={act}><span>{renderText()}</span></div>;\n}\n',
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(1);
  });
  it("focus-negative-index", () => {
    const result = runRule(
      noArrayIndexAsKey,
      'import React from "react";\ninterface DisplayProps { text: string; pattern?: RegExp | null; onPick?(text: string): void; }\nexport function Display(props: DisplayProps) {\n  const act = () => { if (props.onPick) { props.onPick(props.text); } };\n  const renderText = () => {\n    const { pattern } = props;\n    if (pattern) {\n      return props.text.split(pattern).map((part, index) => part.match(pattern) ? <b key={index}>{part}</b> : part);\n    }\n    return props.text;\n  };\n  return <div tabIndex={-1} onClick={act}><span>{renderText()}</span></div>;\n}\n',
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(1);
  });
  it("focus-mapped-index", () => {
    const result = runRule(
      noArrayIndexAsKey,
      'import React from "react";\ninterface DisplayProps { text: string; pattern?: RegExp | null; onPick?(text: string): void; }\nexport function Display(props: DisplayProps) {\n  const act = () => { if (props.onPick) { props.onPick(props.text); } };\n  const renderText = () => {\n    const { pattern } = props;\n    if (pattern) {\n      return props.text.split(pattern).map((part, index) => part.match(pattern) ? <b key={index} tabIndex={0}>{part}</b> : part);\n    }\n    return props.text;\n  };\n  return <div tabIndex={0} onClick={act}><span>{renderText()}</span></div>;\n}\n',
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(1);
  });
  it("focus-mapped-input", () => {
    const result = runRule(
      noArrayIndexAsKey,
      'import React from "react";\ninterface DisplayProps { text: string; pattern?: RegExp | null; onPick?(text: string): void; }\nexport function Display(props: DisplayProps) {\n  const act = () => { if (props.onPick) { props.onPick(props.text); } };\n  const renderText = () => {\n    const { pattern } = props;\n    if (pattern) {\n      return props.text.split(pattern).map((part, index) => part.match(pattern) ? <b key={index}><input defaultValue={part}/></b> : part);\n    }\n    return props.text;\n  };\n  return <div tabIndex={0} onClick={act}><span>{renderText()}</span></div>;\n}\n',
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(1);
  });
  it("focus-dangerous", () => {
    const result = runRule(
      noArrayIndexAsKey,
      'import React from "react";\ninterface DisplayProps { text: string; pattern?: RegExp | null; onPick?(text: string): void; }\nexport function Display(props: DisplayProps) {\n  const act = () => { if (props.onPick) { props.onPick(props.text); } };\n  const renderText = () => {\n    const { pattern } = props;\n    if (pattern) {\n      return props.text.split(pattern).map((part, index) => part.match(pattern) ? <b key={index}>{part}</b> : part);\n    }\n    return props.text;\n  };\n  return <div tabIndex={0} dangerouslySetInnerHTML={value} onClick={act}><span>{renderText()}</span></div>;\n}\n',
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(1);
  });
  it("legacy-plain-ancestor", () => {
    const result = runRule(
      noArrayIndexAsKey,
      'import React from "react";\ninterface DisplayProps { text: string; pattern?: RegExp | null; onPick?(text: string): void; }\nexport function Display(props: DisplayProps) {\n  const act = () => { if (props.onPick) { props.onPick(props.text); } };\n  const renderText = () => {\n    const { pattern } = props;\n    if (pattern) {\n      return props.text.split(pattern).map((part, index) => part.match(pattern) ? <b key={index}>{part}</b> : part);\n    }\n    return props.text;\n  };\n  return <div onClick={act}><span>{renderText()}</span></div>;\n}\n',
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(0);
  });
  it("legacy-mapped-focusable-leaf", () => {
    const result = runRule(
      noArrayIndexAsKey,
      'import React from "react";\ninterface DisplayProps { text: string; pattern?: RegExp | null; onPick?(text: string): void; }\nexport function Display(props: DisplayProps) {\n  const act = () => { if (props.onPick) { props.onPick(props.text); } };\n  const renderText = () => {\n    const { pattern } = props;\n    if (pattern) {\n      return props.text.split(pattern).map((part, index) => part.match(pattern) ? <b key={index} tabIndex={0}>{part}</b> : part);\n    }\n    return props.text;\n  };\n  return <div onClick={act}><span>{renderText()}</span></div>;\n}\n',
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(1);
  });
  it("legacy-stateful-fragment-input", () => {
    const result = runRule(
      noArrayIndexAsKey,
      'import React from "react";\ninterface DisplayProps { text: string; pattern?: RegExp | null; onPick?(text: string): void; }\nexport function Display(props: DisplayProps) {\n  const act = () => { if (props.onPick) { props.onPick(props.text); } };\n  const renderText = () => {\n    const { pattern } = props;\n    if (pattern) {\n      return props.text.split(pattern).map((part, index) => part.match(pattern) ? <b key={index}><input defaultValue={part} /></b> : part);\n    }\n    return props.text;\n  };\n  return <div onClick={act}><span>{renderText()}</span></div>;\n}\n',
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(1);
  });
  it("legacy-editable-ancestor", () => {
    const result = runRule(
      noArrayIndexAsKey,
      'import React from "react";\ninterface DisplayProps { text: string; pattern?: RegExp | null; onPick?(text: string): void; }\nexport function Display(props: DisplayProps) {\n  const act = () => { if (props.onPick) { props.onPick(props.text); } };\n  const renderText = () => {\n    const { pattern } = props;\n    if (pattern) {\n      return props.text.split(pattern).map((part, index) => part.match(pattern) ? <b key={index}>{part}</b> : part);\n    }\n    return props.text;\n  };\n  return <div contentEditable onClick={act}><span>{renderText()}</span></div>;\n}\n',
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(1);
  });
  it("legacy-false-editable-ancestor", () => {
    const result = runRule(
      noArrayIndexAsKey,
      'import React from "react";\ninterface DisplayProps { text: string; pattern?: RegExp | null; onPick?(text: string): void; }\nexport function Display(props: DisplayProps) {\n  const act = () => { if (props.onPick) { props.onPick(props.text); } };\n  const renderText = () => {\n    const { pattern } = props;\n    if (pattern) {\n      return props.text.split(pattern).map((part, index) => part.match(pattern) ? <b key={index}>{part}</b> : part);\n    }\n    return props.text;\n  };\n  return <div contentEditable={false} onClick={act}><span>{renderText()}</span></div>;\n}\n',
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(0);
  });
  it("legacy-ref-ancestor", () => {
    const result = runRule(
      noArrayIndexAsKey,
      'import React from "react";\ninterface DisplayProps { text: string; pattern?: RegExp | null; onPick?(text: string): void; }\nexport function Display(props: DisplayProps) {\n  const act = () => { if (props.onPick) { props.onPick(props.text); } };\n  const renderText = () => {\n    const { pattern } = props;\n    if (pattern) {\n      return props.text.split(pattern).map((part, index) => part.match(pattern) ? <b key={index}>{part}</b> : part);\n    }\n    return props.text;\n  };\n  return <div ref={node => { void node; }} onClick={act}><span>{renderText()}</span></div>;\n}\n',
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(1);
  });
  it("legacy-spread-ancestor", () => {
    const result = runRule(
      noArrayIndexAsKey,
      'import React from "react";\ninterface DisplayProps { text: string; pattern?: RegExp | null; onPick?(text: string): void; }\nexport function Display(props: DisplayProps) {\n  const act = () => { if (props.onPick) { props.onPick(props.text); } };\n  const renderText = () => {\n    const { pattern } = props;\n    if (pattern) {\n      return props.text.split(pattern).map((part, index) => part.match(pattern) ? <b key={index}>{part}</b> : part);\n    }\n    return props.text;\n  };\n  return <div {...unknownAttributes} onClick={act}><span>{renderText()}</span></div>;\n}\n',
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(1);
  });
  it("legacy-opaque-parent", () => {
    const result = runRule(
      noArrayIndexAsKey,
      'import React from "react";\ninterface DisplayProps { text: string; pattern?: RegExp | null; onPick?(text: string): void; }\nexport function Display(props: DisplayProps) {\n  const act = () => { if (props.onPick) { props.onPick(props.text); } };\n  const renderText = () => {\n    const { pattern } = props;\n    if (pattern) {\n      return props.text.split(pattern).map((part, index) => part.match(pattern) ? <b key={index}>{part}</b> : part);\n    }\n    return props.text;\n  };\n  return <div onClick={act}><UnknownShell>{renderText()}</UnknownShell></div>;\n}\n',
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(1);
  });
  it("legacy-protocol-mutation", () => {
    const result = runRule(
      noArrayIndexAsKey,
      'import React from "react";\nString.prototype.split = customSplit;\ninterface DisplayProps { text: string; pattern?: RegExp | null; onPick?(text: string): void; }\nexport function Display(props: DisplayProps) {\n  const act = () => { if (props.onPick) { props.onPick(props.text); } };\n  const renderText = () => {\n    const { pattern } = props;\n    if (pattern) {\n      return props.text.split(pattern).map((part, index) => part.match(pattern) ? <b key={index}>{part}</b> : part);\n    }\n    return props.text;\n  };\n  return <div onClick={act}><span>{renderText()}</span></div>;\n}\n',
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(1);
  });
});

describe("closed stable focus data actions", () => {
  it("focus-import-alias", () => {
    const result = runRule(
      noArrayIndexAsKey,
      'import React from "react";\nimport publish from "authored-publisher";\nimport { announce } from "authored-announcer";\ninterface DisplayProps { text: string; pattern?: RegExp | null; onPick?(text: string): void; }\nexport function Display(props: DisplayProps) {\n  const alias = publish;\n  const act = () => { if (props.onPick) { props.onPick(props.text); } else { alias(props.text); announce.success(`Selected ${props.text}`, { placement: "footer", metadata: [true, null, 7, { label: props.text }] }); } };\n  const renderText = () => {\n    const { pattern } = props;\n    if (pattern) {\n      return props.text.split(pattern).map((part, index) => part.match(pattern) ? <b key={index}>{part}</b> : part);\n    }\n    return props.text;\n  };\n  return <div tabIndex={0} onClick={act}><span>{renderText()}</span></div>;\n}\n',
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(1);
  });
  it("focus-import-property-mutation", () => {
    const result = runRule(
      noArrayIndexAsKey,
      'import React from "react";\nimport publish from "authored-publisher";\nimport { announce } from "authored-announcer";\ninterface DisplayProps { text: string; pattern?: RegExp | null; onPick?(text: string): void; }\nexport function Display(props: DisplayProps) {\n  announce.success = observer;\n  const act = () => { if (props.onPick) { props.onPick(props.text); } else { publish(props.text); announce.success(`Selected ${props.text}`, { placement: "footer", metadata: [true, null, 7, { label: props.text }] }); } };\n  const renderText = () => {\n    const { pattern } = props;\n    if (pattern) {\n      return props.text.split(pattern).map((part, index) => part.match(pattern) ? <b key={index}>{part}</b> : part);\n    }\n    return props.text;\n  };\n  return <div tabIndex={0} onClick={act}><span>{renderText()}</span></div>;\n}\n',
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(1);
  });
  it("focus-prototype-record", () => {
    const result = runRule(
      noArrayIndexAsKey,
      'import React from "react";\nimport publish from "authored-publisher";\nimport { announce } from "authored-announcer";\ninterface DisplayProps { text: string; pattern?: RegExp | null; onPick?(text: string): void; }\nexport function Display(props: DisplayProps) {\n  const act = () => { if (props.onPick) { props.onPick(props.text); } else { publish(props.text); announce.success(`Selected ${props.text}`, { constructor: "footer", metadata: [true, null, 7, { label: props.text }] }); } };\n  const renderText = () => {\n    const { pattern } = props;\n    if (pattern) {\n      return props.text.split(pattern).map((part, index) => part.match(pattern) ? <b key={index}>{part}</b> : part);\n    }\n    return props.text;\n  };\n  return <div tabIndex={0} onClick={act}><span>{renderText()}</span></div>;\n}\n',
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(1);
  });
  it("focus-ref-data", () => {
    const result = runRule(
      noArrayIndexAsKey,
      'import React from "react";\nimport publish from "authored-publisher";\nimport { announce } from "authored-announcer";\ninterface DisplayProps { text: string; pattern?: RegExp | null; onPick?(text: string): void; }\nexport function Display(props: DisplayProps) {\n  const act = () => { if (props.onPick) { props.onPick(props.text); } else { publish(ref.current); announce.success(`Selected ${props.text}`, { placement: "footer", metadata: [true, null, 7, { label: props.text }] }); } };\n  const renderText = () => {\n    const { pattern } = props;\n    if (pattern) {\n      return props.text.split(pattern).map((part, index) => part.match(pattern) ? <b key={index}>{part}</b> : part);\n    }\n    return props.text;\n  };\n  return <div tabIndex={0} onClick={act}><span>{renderText()}</span></div>;\n}\n',
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(1);
  });
  it("focus-import-return-value", () => {
    const result = runRule(
      noArrayIndexAsKey,
      'import React from "react";\nimport publish from "authored-publisher";\nimport { announce } from "authored-announcer";\ninterface DisplayProps { text: string; pattern?: RegExp | null; onPick?(text: string): void; }\nexport function Display(props: DisplayProps) {\n  const act = () => { if (props.onPick) { props.onPick(props.text); } else { const saved = publish(props.text); consume(saved); announce.success(`Selected ${props.text}`, { placement: "footer", metadata: [true, null, 7, { label: props.text }] }); } };\n  const renderText = () => {\n    const { pattern } = props;\n    if (pattern) {\n      return props.text.split(pattern).map((part, index) => part.match(pattern) ? <b key={index}>{part}</b> : part);\n    }\n    return props.text;\n  };\n  return <div tabIndex={0} onClick={act}><span>{renderText()}</span></div>;\n}\n',
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(1);
  });
  it("focus-import-returned-result", () => {
    const result = runRule(
      noArrayIndexAsKey,
      'import React from "react";\nimport publish from "authored-publisher";\nimport { announce } from "authored-announcer";\ninterface DisplayProps { text: string; pattern?: RegExp | null; onPick?(text: string): void; }\nexport function Display(props: DisplayProps) {\n  const act = () => { if (props.onPick) { props.onPick(props.text); } else { return publish(props.text); announce.success(`Selected ${props.text}`, { placement: "footer", metadata: [true, null, 7, { label: props.text }] }); } };\n  const renderText = () => {\n    const { pattern } = props;\n    if (pattern) {\n      return props.text.split(pattern).map((part, index) => part.match(pattern) ? <b key={index}>{part}</b> : part);\n    }\n    return props.text;\n  };\n  return <div tabIndex={0} onClick={act}><span>{renderText()}</span></div>;\n}\n',
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(1);
  });
});

describe("no-array-index-as-key with fixed private array slots", () => {
  const imports = 'import { Card, north, south } from "./cards.js";';
  const items = "const items = [north, south, north];";
  const render = `
    export const Shelf = () => (
      <Frame>
        {items.map((item, index) => <div key={index}><Card value={item} /></div>)}
      </Frame>
    );
  `;

  it.each([items, 'const items = ["north", "south", "north"];'])(
    "accepts fixed slots rendered directly from their values",
    (declaration) => {
      const result = runRule(noArrayIndexAsKey, [imports, declaration, render].join("\n"));
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics).toEqual([]);
    },
  );

  it.each([
    [
      "indexed data outside the array",
      items,
      render.replace("value={item}", "value={rows[index]}"),
    ],
    [
      "a callback that receives the array",
      items,
      render.replace("(item, index)", "(item, index, all)"),
    ],
    ["a mutable slot", items + " items[0] = south;", render],
    ["a second reference", items + " const active = items; active.reverse();", render],
    ["a separate named export", items + " export { items };", render],
    ["an exported declaration", "export " + items, render],
    ["an overridden map method", items + " items.map = custom;", render],
    ["a modified Array prototype", "Array.prototype.map = custom; " + items, render],
    [
      "a modified Array prototype through reflection",
      "Object.getPrototypeOf([]).map = custom; " + items,
      render,
    ],
    ["an originally unknown number of slots", "const items = [north, ...more];", render],
    ["a separate sibling list", items, render.replace("</Frame>", "{otherRows}</Frame>")],
    ["an array that escapes through eval", items + ' eval("items.reverse()");', render],
  ])("retains the warning with %s", (_label, declaration, renderCode) => {
    const result = runRule(noArrayIndexAsKey, [imports, declaration, renderCode].join("\n"));
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(1);
  });
});

describe("generated numeric options", () => {
  it.each(["limits.seats", "limits['seats']", "limits.seats + 1"])(
    "accepts a count with a fixed numeric identity: %s",
    (count) => {
      for (const quantity of ["index", "index + 1"]) {
        const result = runRule(
          noArrayIndexAsKey,
          `const Seats = ({ limits }) => Array.from({ length: ${count} }, (_, index) => <option key={${quantity}} value={${quantity}}>{${quantity}}</option>);`,
        );
        expect(result.parseErrors).toEqual([]);
        expect(result.diagnostics).toEqual([]);
      }
    },
  );

  it("accepts an explicit return of a numeric option", () => {
    const result = runRule(
      noArrayIndexAsKey,
      `Array.from({ length: limits.seats }, (_, index) => {
        return <option key={index + 1} value={index + 1}> {index + 1} </option>;
      });`,
    );
    expect(result.diagnostics).toEqual([]);
  });

  it.each([
    `<option key={index + 1} value={records[index].id}>{index + 1}</option>`,
    `<option key={index + 1} value={index + 1}>{records[index].label}</option>`,
    `<option key={index + 1} value={index + 1} ref={bindOption}>{index + 1}</option>`,
    `<option key={index + 1} value={index + 1} {...attributes}>{index + 1}</option>`,
    `<option key={index + 1} value={index + 1} onClick={() => select(records[index])}>{index + 1}</option>`,
    `<option key={index + 1} value={index + 2}>{index + 1}</option>`,
    `<option key={index + 1} value={index + 1}>{index + offset}</option>`,
    `<option key={index + 1} value={index + 1}>{index + 1}<Row record={records[index]}/></option>`,
    `<Option key={index + 1} value={index + 1}>{index + 1}</Option>`,
    `<input key={index + 1} defaultValue={records[index].label}/>`,
  ])("keeps data, side effects and unknown identities checked: %s", (element) => {
    const result = runRule(
      noArrayIndexAsKey,
      `Array.from({ length: limits.seats }, (_, index) => ${element});`,
    );
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(1);
  });

  it.each([
    "{ length: limits.seats, 0: record }",
    "{ length: limits.seats, ...records }",
    "{ length: limits.seats, [Symbol.iterator]: iterate }",
    "{ get length() { return limits.seats; } }",
    "{ [property]: limits.seats }",
  ])("does not extend the exemption to other array-like objects: %s", (source) => {
    const result = runRule(
      noArrayIndexAsKey,
      `Array.from(${source}, (_, index) => <option key={index + 1} value={index + 1}>{index + 1}</option>);`,
    );
    expect(result.diagnostics).toHaveLength(1);
  });

  it.each([
    `const Seats = ({ Array, limits }) => Array.from({ length: limits.seats }, (_, index) => <option key={index + 1} value={index + 1}>{index + 1}</option>);`,
    `Array.from({ length: limits.seats }, (_, index) => { index = selectRecord(index); return <option key={index + 1} value={index + 1}>{index + 1}</option>; });`,
    `records.map((record, index) => <option key={index + 1} value={record.id}>{record.label}</option>);`,
  ])("retains warnings outside a native count-only factory: %s", (source) => {
    expect(runRule(noArrayIndexAsKey, source).diagnostics).toHaveLength(1);
  });
});

describe("no-array-index-as-key with direct page links", () => {
  const source = `
    import { useMemo } from "react";
    export const Picker = function Picker({ chosen, available, batchSize, pick, entries }) {
      const end = useMemo(() => Math.floor((available - 1) / batchSize) + 1, [available, batchSize]);

      const link = (idx) => {
        if (idx < 1 || idx > end) return;
        return (
          <li key={idx} onClick={() => select(idx)}>
            <a className="option">{idx}</a>
          </li>
        );
      };

      if (chosen > end) {
        chosen = end;
        pick(chosen);
      }

      function select(value) {
        pick(value, batchSize);
      }

      return (
        <nav>
          <ul>{link(chosen - 1)}{link(chosen)}{link(chosen + 1)}</ul>
        </nav>
      );
    };
  `;

  it("accepts a displayed and dispatched page as the key", () => {
    const result = runRule(noArrayIndexAsKey, source);
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toEqual([]);
  });

  it.each([
    [
      "an actual iterator position",
      source.replace(
        "{link(chosen - 1)}{link(chosen)}{link(chosen + 1)}",
        "{entries.map((entry, idx) => link(idx))}",
      ),
    ],
    [
      "an external data lookup in the label",
      source.replace(">{idx}</a>", ">{entries[idx].label}</a>"),
    ],
    ["a label that shows a different value", source.replace(">{idx}</a>", ">{chosen}</a>")],
    [
      "a separate use of the render helper",
      source.replace(
        "      return (\n        <nav>",
        "      pass(link);\n      return (\n        <nav>",
      ),
    ],
    [
      "a clamp to an array position",
      source.replace(
        "Math.floor((available - 1) / batchSize) + 1",
        "entries.findIndex((entry) => entry.active)",
      ),
    ],
    [
      "a reassignment outside the clamp",
      source.replace(
        "        chosen = end;",
        "        chosen = entries.findIndex((entry) => entry.active);",
      ),
    ],
    [
      "a lookup inside the dispatch",
      source.replace("pick(value, batchSize);", "pick(value, entries[value]);"),
    ],
    ["a transformed selection", source.replace("select(idx)", "select(idx + 1)")],
    ["a duplicate displacement", source.replace("{link(chosen + 1)}", "{link(chosen - 1)}")],
    [
      "a component that may hold row state",
      source.replace('<a className="option">{idx}</a>', "<StatefulChoice value={idx} />"),
    ],
  ])("retains the warning with %s", (_label, code) => {
    const result = runRule(noArrayIndexAsKey, code);
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(1);
  });
});

describe("placeholder bindings with shadowed writes", () => {
  it.each([
    {
      name: "shadow-push",
      code: "function Other(){const slots=[];slots.push('data')} function App(){const slots=Array.from({length:3});return slots.map((_,index)=><Widget key={index} value={_}/>);}",
      expected: 0,
    },
    {
      name: "shadow-write",
      code: "function Other(){let slots=[];slots=['data']} function App(){const slots=Array.from({length:3});return slots.map((_,index)=><Widget key={index} value={_}/>);}",
      expected: 0,
    },
    {
      name: "shadow-update",
      code: "function Other(){let slots=0;slots++} function App(){const slots=Array.from({length:3});return slots.map((_,index)=><Widget key={index} value={_}/>);}",
      expected: 0,
    },
    {
      name: "shadow-parameter",
      code: "function Other(slots){slots.push('data')} function App(){const slots=Array.from({length:3});return slots.map((_,index)=><Widget key={index} value={_}/>);}",
      expected: 0,
    },
    {
      name: "own-push",
      code: "function App(){const slots=Array.from({length:3});slots.push('data');return slots.map((_,index)=><Widget key={index} value={_}/>);}",
      expected: 1,
    },
    {
      name: "own-write",
      code: "function App(){let slots=Array.from({length:3});slots=['data'];return slots.map((_,index)=><Widget key={index} value={_}/>);}",
      expected: 1,
    },
    {
      name: "closure-push",
      code: "function App(){const slots=Array.from({length:3});function mutate(){slots.push('data')} mutate();return slots.map((_,index)=><Widget key={index} value={_}/>);}",
      expected: 1,
    },
    {
      name: "distinct-bindings",
      code: "function First(){const slots=Array.from({length:3});slots.push('data');return slots.map((_,index)=><Widget key={index} value={_}/>)} function Second(){const slots=Array.from({length:3});return slots.map((_,index)=><Widget key={index} value={_}/>);}",
      expected: 1,
    },
    {
      name: "shadow-with-escaped-receiver",
      code: "function Other(){const slots=[];slots.push('data')} function App(){const slots=Array.from({length:3});publish(slots);return slots.map((_,index)=><Widget key={index} value={_}/>);}",
      expected: 1,
    },
    {
      name: "shadow-with-computed-mutation",
      code: "function Other(){const slots=[];slots.push('data')} function App(){const slots=Array.from({length:3});slots['push']('data');return slots.map((_,index)=><Widget key={index} value={_}/>);}",
      expected: 1,
    },
    {
      name: "shadow-with-member-write",
      code: "function Other(){const slots=[];slots.push('data')} function App(){const slots=Array.from({length:3});slots[0]='data';return slots.map((_,index)=><Widget key={index} value={_}/>);}",
      expected: 1,
    },
    {
      name: "shadow-with-default-parameter",
      code: "function Other(){const slots=[];slots.push('data')} function App({slots=Array.from({length:3})}){return slots.map((_,index)=><Widget key={index} value={_}/>);}",
      expected: 1,
    },
    {
      name: "shadow-with-real-array-from",
      code: "function Other(){const slots=[];slots.push('data')} function App({items}){const slots=Array.from(items);return slots.map((item,index)=><Widget key={index} value={item}/>);}",
      expected: 1,
    },
    {
      name: "shadow-with-array-from-mapper",
      code: "function Other(){const slots=[];slots.push('data')} function App({items}){const slots=Array.from({length:3},(_,i)=>items[i]);return slots.map((item,index)=><Widget key={index} value={item}/>);}",
      expected: 1,
    },
    {
      name: "shadowed-array-provider",
      code: "function Other(){const slots=[];slots.push('data')} function App({Array}){const slots=Array.from({length:3});return slots.map((item,index)=><Widget key={index} value={item}/>);}",
      expected: 1,
    },
    {
      name: "computed-array-method",
      code: "function Other(){const slots=[];slots.push('data')} function App({from}){const slots=Array[from]({length:3});return slots.map((item,index)=><Widget key={index} value={item}/>);}",
      expected: 1,
    },
    {
      name: "optional-array-call",
      code: "function Other(){const slots=[];slots.push('data')} function App(){const slots=Array.from?.({length:3});return slots.map((item,index)=><Widget key={index} value={item}/>);}",
      expected: 1,
    },
    {
      name: "alias-mutation",
      code: "function Other(){const slots=[];slots.push('data')} function App(){const slots=Array.from({length:3});const alias=slots;alias.push('data');return slots.map((item,index)=><Widget key={index} value={item}/>);}",
      expected: 1,
    },
    {
      name: "exported-array",
      code: "function Other(){const slots=[];slots.push('data')} export const slots=Array.from({length:3}); function App(){return slots.map((item,index)=><Widget key={index} value={item}/>);}",
      expected: 1,
    },
    {
      name: "direct-eval",
      code: "function Other(){const slots=[];slots.push('data')} function App(){const slots=Array.from({length:3});eval(\"slots.reverse()\");return slots.map((item,index)=><Widget key={index} value={item}/>);}",
      expected: 1,
    },
    {
      name: "map-third-parameter",
      code: "function Other(){const slots=[];slots.push('data')} function App(){const slots=Array.from({length:3});slots.map((item,index,collection)=>collection.push('data'));return slots.map((item,index)=><Widget key={index} value={item}/>);}",
      expected: 1,
    },
    {
      name: "map-external-callback",
      code: "function Other(){const slots=[];slots.push('data')} function App({callback}){const slots=Array.from({length:3});slots.map(callback);return slots.map((item,index)=><Widget key={index} value={item}/>);}",
      expected: 1,
    },
    {
      name: "map-arguments-escape",
      code: "function Other(){const slots=[];slots.push('data')} function App(){const slots=Array.from({length:3});slots.map(function(item,index){arguments[2].push('data')});return slots.map((item,index)=><Widget key={index} value={item}/>);}",
      expected: 1,
    },
    {
      name: "map-rest-parameter",
      code: "function Other(){const slots=[];slots.push('data')} function App(){const slots=Array.from({length:3});slots.map((...values)=>values[2].push('data'));return slots.map((item,index)=><Widget key={index} value={item}/>);}",
      expected: 1,
    },
  ])("$name", ({ code, expected }) => {
    const result = runRule(noArrayIndexAsKey, code);
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(expected);
  });
});
