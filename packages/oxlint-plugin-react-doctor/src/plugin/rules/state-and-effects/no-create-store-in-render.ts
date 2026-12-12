import { defineRule } from "../../utils/define-rule.js";
import { enclosingComponentOrHookName } from "../../utils/enclosing-component-or-hook-name.js";
import type { EsTreeNode } from "../../utils/es-tree-node.js";
import type { EsTreeNodeOfType } from "../../utils/es-tree-node-of-type.js";
import { getImportBindingForName } from "../../utils/find-import-source-for-name.js";
import { getImportedName } from "../../utils/get-imported-name.js";
import { getValueImportSource } from "../../utils/get-value-import-declaration.js";
import { isNodeOfType } from "../../utils/is-node-of-type.js";
import type { RuleContext } from "../../utils/rule-context.js";

interface StoreApi {
  readonly module: string;
  readonly exportedName: string;
  readonly humanLabel: string;
}

// External-store factories that allocate fresh state when called. Each
// entry pairs the npm module with the canonical export name we want
// to flag when invoked inside a render scope.
//
// NOTE: We deliberately list only factories whose return value is a
// store/atom/observable instance — NOT functions like `useStore` or
// `useAtom` which are React hooks and meant to be called per render.
const STORE_FACTORIES: ReadonlyArray<StoreApi> = [
  { module: "zustand", exportedName: "create", humanLabel: "zustand.create" },
  { module: "zustand", exportedName: "createStore", humanLabel: "zustand.createStore" },
  { module: "zustand/vanilla", exportedName: "createStore", humanLabel: "zustand.createStore" },
  { module: "zustand/vanilla", exportedName: "create", humanLabel: "zustand.create" },
  // The `redux` package itself only exports `createStore` (now deprecated);
  // `configureStore` lives exclusively in `@reduxjs/toolkit` and is listed
  // there separately below.
  { module: "redux", exportedName: "createStore", humanLabel: "redux.createStore" },
  {
    module: "@reduxjs/toolkit",
    exportedName: "configureStore",
    humanLabel: "@reduxjs/toolkit.configureStore",
  },
  // createSlice doesn't allocate a store proper, but it allocates a
  // fresh reducer + action-creator bundle each call. Calling it in
  // render means dispatching the returned action creators never lands
  // a stable type/identity downstream, and the reducer reference
  // changes per render — bad enough to flag with the same severity.
  { module: "@reduxjs/toolkit", exportedName: "createSlice", humanLabel: "createSlice" },
  { module: "jotai", exportedName: "atom", humanLabel: "jotai.atom" },
  { module: "jotai/vanilla", exportedName: "atom", humanLabel: "jotai.atom" },
  { module: "jotai", exportedName: "createStore", humanLabel: "jotai.createStore" },
  { module: "valtio", exportedName: "proxy", humanLabel: "valtio.proxy" },
  { module: "valtio/vanilla", exportedName: "proxy", humanLabel: "valtio.proxy" },
  { module: "mobx", exportedName: "observable", humanLabel: "mobx.observable" },
  { module: "mobx", exportedName: "makeAutoObservable", humanLabel: "mobx.makeAutoObservable" },
  { module: "mobx", exportedName: "makeObservable", humanLabel: "mobx.makeObservable" },
  { module: "nanostores", exportedName: "atom", humanLabel: "nanostores.atom" },
  { module: "nanostores", exportedName: "map", humanLabel: "nanostores.map" },
  { module: "@xstate/store", exportedName: "createStore", humanLabel: "@xstate/store.createStore" },
];

const STORE_FACTORY_LOOKUP = new Map<string, ReadonlyArray<StoreApi>>();
for (const factory of STORE_FACTORIES) {
  const bucket = STORE_FACTORY_LOOKUP.get(factory.exportedName) ?? [];
  STORE_FACTORY_LOOKUP.set(factory.exportedName, [...bucket, factory]);
}

// Looks up the possible store factory before requesting scope analysis. Handles:
//
//   1. Bare Identifier callees    — `create(...)` where `create` was
//      named-imported (possibly renamed) from a supported library.
//   2. MemberExpression callees   — `zustand.create(...)` /
//      `mobx.makeAutoObservable(...)` where the receiver is either a
//      namespace import (`import * as zustand from "zustand"`) or a
//      default import that happens to expose the factory on itself.
const resolveStoreFactoryForCallee = (callee: EsTreeNode): StoreApi | null => {
  if (isNodeOfType(callee, "Identifier")) {
    const importBinding = getImportBindingForName(callee, callee.name);
    if (!importBinding || importBinding.exportedName === null) return null;
    const factoryBucket = STORE_FACTORY_LOOKUP.get(importBinding.exportedName);
    if (!factoryBucket) return null;
    for (const factory of factoryBucket) {
      if (factory.module === importBinding.source) return factory;
    }
    return null;
  }

  if (isNodeOfType(callee, "MemberExpression") && !callee.computed) {
    const namespaceIdentifier = callee.object;
    const propertyIdentifier = callee.property;
    if (!isNodeOfType(namespaceIdentifier, "Identifier")) return null;
    if (!isNodeOfType(propertyIdentifier, "Identifier")) return null;
    const propertyName = propertyIdentifier.name;
    const factoryBucket = STORE_FACTORY_LOOKUP.get(propertyName);
    if (!factoryBucket) return null;
    const importBinding = getImportBindingForName(namespaceIdentifier, namespaceIdentifier.name);
    if (!importBinding) return null;
    for (const factory of factoryBucket) {
      if (factory.module === importBinding.source) return factory;
    }
    return null;
  }

  return null;
};

// External-store libraries (zustand, jotai, valtio, redux, mobx,
// nanostores, …) split state into a store object that lives ONE level
// above the React tree. Creating that store inside a render function
// or hook means a brand-new store is allocated on every render: every
// subscriber sees stale references, persisted state resets, and any
// component that subscribed to the previous instance silently
// disconnects. This is the same identity-stability bug as
// `no-create-context-in-render`, just for the external-store world.
//
// Detection (v1):
//   - The callee resolves to a known store-factory export from a
//     supported library (see `STORE_FACTORIES`).
//   - The call sits inside a function whose name looks like a React
//     component (PascalCase) or hook (`use*`).
//   - Calls at module scope or inside plain helper functions are NOT
//     flagged — that's the supported pattern.
//
// Out of scope (v2 ideas):
//   - Custom-named selectors or stores re-exported through the
//     project's own modules (cross-file resolution).
//   - Subclasses of the store factory.
//   - User-defined helpers that wrap a factory and are themselves
//     named like a component/hook (`useMakeStore`).
export const noCreateStoreInRender = defineRule({
  id: "no-create-store-in-render",
  title: "Store created during render",
  severity: "error",
  category: "Correctness",
  recommendation:
    "Create stores at module scope so subscribers are not cut off and saved state does not reset every render.",
  create: (context: RuleContext) => ({
    CallExpression(node: EsTreeNodeOfType<"CallExpression">) {
      const callee = node.callee;
      const factory = resolveStoreFactoryForCallee(callee);
      if (!factory) return;
      const componentOrHookName = enclosingComponentOrHookName(node);
      if (!componentOrHookName) return;
      const reference = isNodeOfType(callee, "MemberExpression") ? callee.object : callee;
      const binding = context.scopes.symbolFor(reference);
      if (
        !binding ||
        getValueImportSource(binding) !== factory.module ||
        (isNodeOfType(callee, "Identifier") &&
          getImportedName(binding.declarationNode) !== factory.exportedName)
      ) {
        return;
      }
      context.report({
        node,
        message: `\`${factory.humanLabel}(...)\` builds a new store every render, so subscribers get cut off & saved state resets.`,
      });
    },
  }),
});
