// rule: no-create-store-in-render
// verdict: pass
// weakness: import-shadowing
// source: synthetic

import { createStore as makeStore } from "zustand/vanilla";

const sharedStore = makeStore(() => ({ count: 0 }));

export const Counter = () => {
  const makeStore = () => sharedStore;
  return <output>{makeStore().getState().count}</output>;
};
