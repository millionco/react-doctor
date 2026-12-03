import { describe, expect, it } from "vite-plus/test";
import { runRule } from "../../../test-utils/run-rule.js";
import { jsxCurlyBracePresence } from "./jsx-curly-brace-presence.js";

describe("JSX braces around literal children", () => {
  it("preserves the braces around a child with a source comment", () => {
    const result = runRule(jsxCurlyBracePresence, '<div>{/* A label note. */ "Saved"}</div>');
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(0);
  });

  it("reports unnecessary braces around a URL", () => {
    const result = runRule(jsxCurlyBracePresence, '<div>{"https://example.com"}</div>');
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(1);
  });
});

describe("JSX braces at a rendered text boundary", () => {
  it.each([
    '<Label>left{"right"}</Label>',
    '<Label>{"left"}right</Label>',
    "<Label>left{`middle`}right</Label>",
    '<Label>left\n  {"right"}</Label>',
    '<Label> {"right"}</Label>',
    '<Label>{"left"}\t</Label>',
    '<Label>&#32;{"right"}</Label>',
    '<>left{"right"}</>',
  ])("keeps the separate rendered child in %s", (code) => {
    const result = runRule(jsxCurlyBracePresence, code);
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(0);
  });

  it.each([
    '<Label>\n  {"word"}\n</Label>',
    '<Label>left{""}</Label>',
    "<Label>{``}right</Label>",
    '<Label>{"word"}</Label>',
    '<Label><span>left</span>{"right"}</Label>',
    '<Label><>left</>{"right"}</Label>',
    '<Label>{"left"}<span>right</span></Label>',
    "<Label>left{<span>right</span>}</Label>",
    '<Label title={"value"}>text</Label>',
  ])("retains existing brace diagnostics in %s", (code) => {
    const result = runRule(jsxCurlyBracePresence, code);
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(1);
  });
});

describe("react-builtins/jsx-curly-brace-presence comment boundaries", () => {
  it.each([
    '<a href={"https://example.com/path"} />',
    '<img src={"//cdn.example.com/image.png"} />',
    '<p>{"https://example.com"}</p>',
    "<a href={`https://example.com`} />",
    '<div>{<a href="https://example.com" />}</div>',
    "<div>{<>https://example.com</>}</div>",
    '<a href={"https://example.com/é"} />',
  ])("reports literal braces around comment-like text: %s", (code) => {
    const result = runRule(jsxCurlyBracePresence, code);
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(1);
  });

  it.each([
    '<a href={/* keep origin */ "https://example.com"} />',
    '<a href={"https://example.com" /* keep origin */} />',
    `<p>{
      // keep origin
      "https://example.com"
    }</p>`,
    `<p>{"https://example.com" // keep origin
    }</p>`,
    '<a href={/* keep origin */ "https://example.com/é" /* keep note */} />',
    "<div>{/* https://example.com */}</div>",
    "<App>{<Component>{/* keep */}</Component>}</App>",
    '<App>{<Component href="https://example.com">{/* keep */}</Component>}</App>',
    "<App>{<Component href={`https://${/* keep */ host}`} />}</App>",
    '<App>{<Component>{"https://example.com"}{/* keep */}</Component>}</App>',
    '<p>{"/* display text */"}</p>',
  ])("preserves actual comments and existing literal exceptions: %s", (code) => {
    const result = runRule(jsxCurlyBracePresence, code);
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toEqual([]);
  });

  it.each(['<a href={"https://example.com"} />', '<p>{"https://example.com"}</p>'])(
    "preserves configured ignore modes: %s",
    (code) => {
      const result = runRule(jsxCurlyBracePresence, code, {
        settings: {
          "react-doctor": { jsxCurlyBracePresence: "ignore" },
        },
      });
      expect(result.parseErrors).toEqual([]);
      expect(result.diagnostics).toEqual([]);
    },
  );
});
