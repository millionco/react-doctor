import type { SymbolDescriptor } from "../semantic/scope-analysis.js";

const isTypeOnlyBinding = (binding: SymbolDescriptor): boolean =>
  binding.kind === "ts-type-alias" || binding.kind === "ts-interface";

export const findValueBinding = (binding: SymbolDescriptor): SymbolDescriptor | null => {
  if (!isTypeOnlyBinding(binding)) return binding;
  let scope: SymbolDescriptor["scope"] | null = binding.scope;
  while (scope) {
    const valueBinding = scope.symbols.find(
      (candidate) => candidate.name === binding.name && !isTypeOnlyBinding(candidate),
    );
    if (valueBinding) return valueBinding;
    scope = scope.parent;
  }
  return null;
};
