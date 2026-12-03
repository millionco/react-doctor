// rule: jsx-numeric-and-leaked-render
// weakness: control-flow
// source: authored synthetic React render
export const Ready = () => <main>{(1 as number) && <strong>Ready</strong>}</main>;
