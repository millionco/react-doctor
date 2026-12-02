import { OBJECT_PROTOTYPE_PROPERTY_NAMES } from "../utils/constants.js";
// Only events that can actually block scrolling benefit from
// `{ passive: true }`. "scroll" fires after the scroll happens and is not
// cancelable, and "touchend" doesn't gate scroll starts — browsers ignore
// the passive flag for both, so recommending it there is pure noise.
export const PASSIVE_EVENT_NAMES = new Set(["wheel", "mousewheel", "touchstart", "touchmove"]);

export const SCRIPT_LOADING_ATTRIBUTES = new Set(["defer", "async"]);

export const EXECUTABLE_SCRIPT_TYPES = new Set([
  "text/javascript",
  "application/javascript",
  "module",
]);

// Direct CallExpression callees that schedule a callback to run later,
// outside the current render's microtask. Two distinct rules consume this
// set, so the names below intentionally describe the shape (timers and
// schedulers) rather than either rule's interpretation.
//
// Consumers:
//   - `prefer-use-effect-event` treats them as "sub-handler" boundaries:
//     calling a reactive value from inside the scheduled callback is the
//     classic case for `useEffectEvent` (see "Separating Events from
//     Effects").
//   - `no-effect-chain` treats them as external-sync direct callees so a
//     useEffect that only schedules timers is exempt from the chain rule.
export const TIMER_AND_SCHEDULER_DIRECT_CALLEE_NAMES = new Set([
  "setTimeout",
  "setInterval",
  "requestAnimationFrame",
  "requestIdleCallback",
  "queueMicrotask",
]);

// Timer registrations that ALWAYS need a corresponding cleanup call
// (a stricter subset of the scheduler list above — `requestAnimationFrame`
// and friends already invoke once and self-clean, but `setTimeout` /
// `setInterval` keep firing until explicitly cleared).
export const TIMER_CALLEE_NAMES_REQUIRING_CLEANUP = new Set(["setInterval", "setTimeout"]);

export const TIMER_CLEANUP_CALLEE_NAMES = new Set(["clearInterval", "clearTimeout"]);

// Connection-opening constructors. Connecting starts at construction
// time, so an instance created without a later `.close()` keeps the
// connection (and its message handlers) alive after unmount.
export const SOCKET_CONSTRUCTOR_NAMES_REQUIRING_CLEANUP = new Set([
  "WebSocket",
  "EventSource",
  "BroadcastChannel",
  "RTCPeerConnection",
]);

// Globals whose values mutate outside the React data flow. Listing
// them as deps doesn't trigger a re-run when they change because
// React compares deps with `Object.is` during render — and the read
// happens during render, before the mutation. From "Lifecycle of
// Reactive Effects" — Can global or mutable values be dependencies?
export const MUTABLE_GLOBAL_ROOTS = new Set([
  "location",
  "window",
  "document",
  "navigator",
  "history",
  "screen",
  "performance",
]);

export const EXTERNAL_SYNC_OBSERVER_CONSTRUCTORS = new Set([
  "IntersectionObserver",
  "MutationObserver",
  "ResizeObserver",
  "PerformanceObserver",
]);

export const EXTERNAL_SYNC_DOM_MEMBER_METHOD_NAMES = new Set([
  "blur",
  "canPlayType",
  "focus",
  "getBoundingClientRect",
  "getClientRects",
  "measure",
  "measureInWindow",
  "measureLayout",
  "scroll",
  "scrollBy",
  "scrollIntoView",
  "scrollTo",
  "select",
  "setRangeText",
  "setSelectionRange",
]);

export const STORAGE_OBJECTS = new Set(["localStorage", "sessionStorage"]);

export const OBSERVER_SNAPSHOT_UNARY_ARGUMENT_COUNT = 1;
export const OBSERVER_SNAPSHOT_MAP_PARAMETER_COUNT = 1;
export const OBSERVER_SNAPSHOT_CALLBACK_PARAMETER_LIMIT = 1;
export const OBSERVER_SNAPSHOT_CLEANUP_PARAMETER_COUNT = 2;
export const OBSERVER_SNAPSHOT_CONSTRUCTOR_ARGUMENT_LIMIT = 2;
export const OBSERVER_SNAPSHOT_BLOCK_STATEMENT_COUNT = 3;
export const OBSERVER_SNAPSHOT_SINGLE_STATEMENT_COUNT = 1;
export const OBSERVER_SNAPSHOT_UNSUPPORTED_PROPERTIES = new Set([
  "constructor",
  "prototype",
  "__proto__",
  "caller",
  "callee",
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
