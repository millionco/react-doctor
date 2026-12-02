export const LITERAL_JSON_TEXT_TAG_NAMES: ReadonlySet<string> = new Set(["p", "span", "li"]);
export const LITERAL_JSON_TEXT_CALL_ARGUMENT_COUNT = 1;
export const LITERAL_JSON_TEXT_CALLBACK_PARAMETER_COUNT = 2;
export const LITERAL_JSON_TEXT_KEY_ATTRIBUTE_COUNT = 1;
export const LITERAL_JSON_TEXT_UNSAFE_PROPERTY_NAMES: ReadonlySet<string> = new Set([
  "constructor",
  "prototype",
  "__proto__",
  "__defineGetter__",
  "__defineSetter__",
  "__lookupGetter__",
  "__lookupSetter__",
]);

export const NATIVE_SELF_BLUR_SINGLE_PARAMETER_COUNT = 1;
export const NATIVE_SELF_BLUR_ARGUMENT_COUNT = 0;
export const NATIVE_SELF_BLUR_REFUSED_ATTRIBUTE_NAMES: ReadonlySet<string> = new Set([
  "ref",
  "is",
  "as",
  "asChild",
]);
export const NATIVE_SELF_BLUR_REFUSED_RUNTIME_NAMES: ReadonlySet<string> = new Set([
  "window",
  "Window",
  "self",
  "globalThis",
  "global",
  "document",
  "Document",
  "HTMLDocument",
  "HTMLElement",
  "HTMLButtonElement",
  "Element",
  "Node",
  "EventTarget",
  "Event",
  "MouseEvent",
  "FocusEvent",
  "PointerEvent",
  "ShadowRoot",
  "Object",
  "Reflect",
  "Function",
  "eval",
  "Proxy",
  "React",
  "parent",
  "top",
  "frames",
  "opener",
  "importScripts",
]);
export const OBJECT_PROTOTYPE_PROPERTY_NAMES: ReadonlySet<string> = new Set([
  "__defineGetter__",
  "__defineSetter__",
  "__lookupGetter__",
  "__lookupSetter__",
  "__proto__",
  "constructor",
  "hasOwnProperty",
  "isPrototypeOf",
  "propertyIsEnumerable",
  "toLocaleString",
  "toString",
  "valueOf",
]);

export const NATIVE_SELF_BLUR_REFUSED_MEMBER_NAMES: ReadonlySet<string> = new Set([
  ...OBJECT_PROTOTYPE_PROPERTY_NAMES,
  "prototype",
  "call",
  "apply",
  "bind",
]);
export const NATIVE_SELF_BLUR_REFUSED_MODULE_SOURCES: ReadonlySet<string> = new Set([
  "vm",
  "node:vm",
  "module",
  "node:module",
]);

export const NATIVE_SELF_BLUR_TIMER_NAMES = new Set(["setTimeout", "setInterval"]);
export const NATIVE_SELF_BLUR_REFUSED_RUNTIME_TYPESCRIPT_NODES = new Set([
  "TSEnumDeclaration",
  "TSParameterProperty",
  "TSExportAssignment",
]);
