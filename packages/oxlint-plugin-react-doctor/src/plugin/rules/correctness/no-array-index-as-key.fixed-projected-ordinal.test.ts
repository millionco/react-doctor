import { describe, expect, it } from "vite-plus/test";
import { runRule } from "../../../test-utils/run-rule.js";
import { noArrayIndexAsKey } from "./no-array-index-as-key.js";

const cases = [
  {
    name: "fixed generated slots with literal count",
    source: `function SlotInputs(props) {
const slots = new Array(4).fill(null).map((_, ordinal) => ordinal);
return <section>{slots.map((value, index) => <input key={index} defaultValue={\`slot-\${value}\`} />)}</section>;
}
export function App() { return <SlotInputs rows={[]} count={4} enabled={false} siblings={null} />; }
`,
    count: 0,
  },
  {
    name: "fixed generated slots with a preceding count declaration",
    source: `function SlotInputs(props) {
const amount = 3;
const slots = Array(amount).fill(null).map((_, ordinal) => ordinal);
return <section><h2>Slots</h2>{slots.map((_value, index) => { return <input key={index} defaultValue={\`slot-\${index + 1}\`} />; })}</section>;
}
export function App() { return <SlotInputs rows={[]} count={4} enabled={false} siblings={null} />; }
`,
    count: 0,
  },
  {
    name: "rows selected by positional index",
    source: `function SlotInputs(props) {
const slots = new Array(4).fill(null).map((_, ordinal) => ordinal);
return <section>{slots.map((_value, index) => <input key={index} defaultValue={props.rows[index]} />)}</section>;
}
export function App() { return <SlotInputs rows={[]} count={4} enabled={false} siblings={null} />; }
`,
    count: 1,
  },
  {
    name: "rows selected by the ordinal value",
    source: `function SlotInputs(props) {
const slots = new Array(4).fill(null).map((_, ordinal) => ordinal);
return <section>{slots.map((value, index) => <input key={index} defaultValue={props.rows[value]} />)}</section>;
}
export function App() { return <SlotInputs rows={[]} count={4} enabled={false} siblings={null} />; }
`,
    count: 1,
  },
  {
    name: "rows selected through an array method",
    source: `function SlotInputs(props) {
const slots = new Array(4).fill(null).map((_, ordinal) => ordinal);
return <section>{slots.map((_value, index) => <input key={index} defaultValue={props.rows.at(index)} />)}</section>;
}
export function App() { return <SlotInputs rows={[]} count={4} enabled={false} siblings={null} />; }
`,
    count: 1,
  },
  {
    name: "unknown rendered component",
    source: `function SlotInputs(props) {
const slots = new Array(4).fill(null).map((_, ordinal) => ordinal);
return <section>{slots.map((value, index) => <ExternalSlot key={index} identity={value} />)}</section>;
}
export function App() { return <SlotInputs rows={[]} count={4} enabled={false} siblings={null} />; }
`,
    count: 1,
  },
  {
    name: "dynamic neighboring pool",
    source: `function SlotInputs(props) {
const slots = new Array(4).fill(null).map((_, ordinal) => ordinal);
return <section>{props.siblings}{slots.map((value, index) => <input key={index} defaultValue={\`slot-\${value}\`} />)}</section>;
}
export function App() { return <SlotInputs rows={[]} count={4} enabled={false} siblings={null} />; }
`,
    count: 1,
  },
  {
    name: "pool passed to another consumer",
    source: `function SlotInputs(props) {
const slots = new Array(4).fill(null).map((_, ordinal) => ordinal);
remember(slots);
return <section>{slots.map((value, index) => <input key={index} defaultValue={\`slot-\${value}\`} />)}</section>;
}
export function App() { return <SlotInputs rows={[]} count={4} enabled={false} siblings={null} />; }
`,
    count: 1,
  },
  {
    name: "items do not equal their positions",
    source: `function SlotInputs(props) {
const slots = new Array(4).fill(null).map((_, ordinal) => props.rows[ordinal]);
return <section>{slots.map((value, index) => <input key={index} defaultValue={value} />)}</section>;
}
export function App() { return <SlotInputs rows={[]} count={4} enabled={false} siblings={null} />; }
`,
    count: 1,
  },
  {
    name: "count read from props",
    source: `function SlotInputs(props) {
const slots = new Array(props.count).fill(null).map((_, ordinal) => ordinal);
return <section>{slots.map((value, index) => <input key={index} defaultValue={\`slot-\${value}\`} />)}</section>;
}
export function App() { return <SlotInputs rows={[]} count={4} enabled={false} siblings={null} />; }
`,
    count: 1,
  },
  {
    name: "alternate keyed returns",
    source: `function SlotInputs(props) {
const slots = new Array(4).fill(null).map((_, ordinal) => ordinal);
if (props.enabled) return <section>{slots.map((value, index) => <input key={index} defaultValue={\`left-\${value}\`} />)}</section>;
return <section>{slots.map((value, index) => <input key={index} defaultValue={\`right-\${value}\`} />)}</section>;
}
export function App() { return <SlotInputs rows={[]} count={4} enabled={false} siblings={null} />; }
`,
    count: 2,
  },
  {
    name: "exported application callback",
    source: `export function SlotInputs(props) {
const slots = new Array(4).fill(null).map((_, ordinal) => ordinal);
return <section>{slots.map((value, index) => <input key={index} defaultValue={\`slot-\${value}\`} />)}</section>;
}
export function App() { return <SlotInputs rows={[]} count={4} enabled={false} siblings={null} />; }
`,
    count: 1,
  },
  {
    name: "external initialization import",
    source: `import "./shared-renderer";
function SlotInputs(props) {
const slots = new Array(4).fill(null).map((_, ordinal) => ordinal);
return <section>{slots.map((value, index) => <input key={index} defaultValue={\`slot-\${value}\`} />)}</section>;
}
export function App() { return <SlotInputs rows={[]} count={4} enabled={false} siblings={null} />; }
`,
    count: 1,
  },
  {
    name: "component type read outside React",
    source: `function Left() { const slots = new Array(4).fill(null).map((_, ordinal) => ordinal);
return <section>{slots.map((value, index) => <input key={index} defaultValue={\`left-\${value}\`} />)}</section>; }
function Right() { const slots = new Array(4).fill(null).map((_, ordinal) => ordinal);
return <section>{slots.map((value, index) => <input key={index} defaultValue={\`right-\${value}\`} />)}</section>; }
export function App({ left }) { return left ? (<Left />).type() : (<Right />).type(); }`,
    count: 2,
  },
  {
    name: "exported memo owner",
    source: `import { memo } from "react";
export const SlotInputs = memo(function SlotInputs() {
  const slots = new Array(4).fill(null).map((_, ordinal) => ordinal);
return <section>{slots.map((value, index) => <input key={index} defaultValue={\`slot-\${value}\`} />)}</section>;
});`,
    count: 1,
  },
  {
    name: "stored renderer element",
    source: `function SlotInputs() { const slots = new Array(4).fill(null).map((_, ordinal) => ordinal);
return <section>{slots.map((value, index) => <input key={index} defaultValue={\`slot-\${value}\`} />)}</section>; }
const saved = <SlotInputs />;
export function App() { return saved; }`,
    count: 1,
  },
  {
    name: "custom JSX source directive",
    source: `/** @jsx wrap */
function SlotInputs() { const slots = new Array(4).fill(null).map((_, ordinal) => ordinal);
return <section>{slots.map((value, index) => <input key={index} defaultValue={\`slot-\${value}\`} />)}</section>; }
export function App() { return <SlotInputs />; }`,
    count: 1,
  },
  {
    name: "setup in renderer parameters",
    source: `function SlotInputs({ onStart, readiness = onStart() }) { const slots = new Array(4).fill(null).map((_, ordinal) => ordinal);
return <section>{slots.map((value, index) => <input key={index} defaultValue={\`slot-\${value}\`} />)}</section>; }
export function App({ onStart }) { return <SlotInputs onStart={onStart} />; }`,
    count: 1,
  },
  {
    name: "exported element factory",
    source: `function SlotInputs() {
  const slots = new Array(4).fill(null).map((_, ordinal) => ordinal);
  return <section>{slots.map((value, index) => <input key={index} defaultValue={\`slot-\${value}\`} />)}</section>;
}
export function createSlotElement() { return <SlotInputs />; }`,
    count: 1,
  },
];

describe("no-array-index-as-key — fixed projected ordinals", () => {
  it.each(cases)("$name", ({ source, count }) => {
    const result = runRule(noArrayIndexAsKey, source);
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(count);
  });
});
