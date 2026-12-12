import { describe, expect, it, vi } from "vite-plus/test";
import { runRule } from "../../../test-utils/run-rule.js";
import { noLoadingFlagResetOutsideFinally } from "./no-loading-flag-reset-outside-finally.js";

vi.mock("../../utils/has-qualified-shared-window-timeout-react-host.js", () => ({
  hasQualifiedSharedWindowTimeoutReactHost: () => true,
}));

const stockDismissal = `
import { createElement, useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";

type Props = { onClose: () => void; request: () => Promise<void> };
function Inner({ onClose, request }: Props) {
  const active = useRef(true);
  const [submitting, setSubmitting] = useState(false);
  useEffect(() => {
    active.current = true;
    return () => {
      active.current = false;
    };
  }, []);
  const close = () => {
    active.current = false;
    onClose();
  };
  const submit = async () => {
    setSubmitting(true);
    try {
      await request();
    } finally {
      if (active.current) setSubmitting(false);
    }
  };
  return createElement("div", null,
    createElement("button", { onClick: close }, "Close"),
    createElement("button", { disabled: submitting, onClick: submit }, "Save"));
}

function Parent({ request }: { request: Props["request"] }) {
  const [open, setOpen] = useState(true);
  return open ? createElement(Inner, { request, onClose: () => setOpen(false) }) : null;
}

export function mount(container: Element, request: Props["request"]) {
  createRoot(container).render(createElement(Parent, { request }));
}
`;

describe("loading flags inside a private root dismissal", () => {
  it("allows the guard to become inactive when the close button unmounts the child", () => {
    const result = runRule(noLoadingFlagResetOutsideFinally, stockDismissal);
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toEqual([]);
  });

  it.each([
    ["exported component", stockDismissal.replace("function Parent", "export function Parent")],
    [
      "child still mounted",
      stockDismissal.replace(": null;", ": createElement(Inner, { request, onClose: () => {} });"),
    ],
    ["alternate renderer", stockDismissal.replace('"react-dom/client"', '"local-renderer"')],
    [
      "opaque native ref",
      stockDismissal.replace("{ onClick: close }", "{ ref: observe, onClick: close }"),
    ],
    ["opaque native child", stockDismissal.replace('"Save"', "observe(submit)")],
    [
      "element escapes",
      stockDismissal
        .replace('return createElement("div"', 'return observe(createElement("div"')
        .replace('"Save"));', '"Save")));'),
    ],
    ["throwing close callback", stockDismissal.replace("onClose();", "check(); onClose();")],
  ])("preserves the diagnostic for %s", (_name, source) => {
    const result = runRule(noLoadingFlagResetOutsideFinally, source);
    expect(result.parseErrors).toEqual([]);
    expect(result.diagnostics).toHaveLength(1);
  });
});
