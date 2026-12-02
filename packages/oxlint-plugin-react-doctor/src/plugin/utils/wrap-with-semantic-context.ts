import { recordDiagnosticContext } from "./record-diagnostic-context.js";
import type { EsTreeNode } from "./es-tree-node.js";
import type { Rule } from "./rule.js";
import type { BaseRuleContext, RuleContext, RuleSourceComment } from "./rule-context.js";
import type { HostRule } from "./rule-plugin.js";
import type { RuleVisitors } from "./rule-visitors.js";
import { EMPTY_RULE_VISITORS } from "./empty-rule-visitors.js";
import { analyzeScopes } from "../semantic/scope-analysis.js";
import type { ScopeAnalysis } from "../semantic/scope-analysis.js";
import { analyzeControlFlow } from "../semantic/control-flow-graph.js";
import type { ControlFlowAnalysis } from "../semantic/control-flow-graph.js";

// Wraps a rule so `context.scopes` and `context.cfg` exist at runtime
// even when oxlint's host context doesn't pre-build them. We build the
// scope tree and CFG lazily on first access, scoped to the AST root
// captured by the rule's Program visitor.
//
// Both analyses are pure — they only depend on the AST root — and the
// host runs every rule over one shared AST per file, so the memo below
// is keyed on the Program node and shared across rules. Keeping it in a
// per-rule closure instead re-ran the full O(file) analysis once per
// scope-reading rule per file (~20% of plugin lint CPU). Entries die
// with the AST via the WeakMap.
//
// Files we don't visit (no rule ever reads `scopes`/`cfg`) pay nothing
// because the lazy getters never fire.
// HACK: the fallback scope/CFG stubs are unreachable in practice — the
// wrapper reads the Program from the host's sourceCode or captures it in
// the Program visitor before any later visitor can read an analysis. The
// stubs satisfy the type system. `isUnconditionalFromEntry` defaults to
// `false` (the conservative answer) so that if capture ever fails,
// `rules-of-hooks` errs toward flagging a possible violation.
const buildFallbackScopes = (): ScopeAnalysis => ({
  rootScope: {
    id: 0,
    kind: "module",
    node: {} as EsTreeNode,
    parent: null,
    children: [],
    symbols: [],
    references: [],
    symbolsByName: new Map(),
  } as ScopeAnalysis["rootScope"],
  scopeFor: () => ({ id: 0 }) as ScopeAnalysis["rootScope"],
  ownScopeFor: () => null,
  symbolFor: () => null,
  referenceFor: () => null,
  isGlobalReference: () => false,
});

const FALLBACK_CFG: ControlFlowAnalysis = {
  cfgFor: () => null,
  enclosingFunction: () => null,
  isUnconditionalFromEntry: () => false,
};

const scopesByProgram = new WeakMap<EsTreeNode, ScopeAnalysis>();
const cfgByProgram = new WeakMap<EsTreeNode, ControlFlowAnalysis>();

// One instance per (rule × file); the accessors live on the prototype so an
// instance is a handful of fields rather than a fresh set of getter closures.
class SemanticRuleContext implements RuleContext {
  readonly report: BaseRuleContext["report"];
  readonly settings: BaseRuleContext["settings"];
  programRoot: EsTreeNode | null;
  private readonly baseContext: BaseRuleContext;
  private resolvedScopes: ScopeAnalysis | undefined;
  private resolvedControlFlow: ControlFlowAnalysis | undefined;

  constructor(baseContext: BaseRuleContext, rule: string) {
    this.baseContext = baseContext;
    this.report = (descriptor) => {
      baseContext.report({ node: descriptor.node, message: descriptor.message });
      recordDiagnosticContext({ context: baseContext, rule, descriptor });
    };
    this.settings = baseContext.settings;
    this.programRoot = baseContext.sourceCode?.ast ?? null;
  }

  // Resolve from the host's modern `filename` property, falling back to
  // its deprecated `getFilename()` invoked ON the host (so a `this`-bound
  // class method keeps its binding — forwarding a bare reference dropped
  // `this` and returned `undefined` under ESLint 9, crashing rules).
  get filename(): string | undefined {
    return this.baseContext.filename ?? this.baseContext.getFilename?.();
  }

  get sourceCode(): BaseRuleContext["sourceCode"] {
    return this.baseContext.sourceCode;
  }

  getSourceText(): string | undefined {
    return this.baseContext.sourceCode?.getText?.();
  }

  get sourceComments(): ReadonlyArray<RuleSourceComment> {
    return this.baseContext.sourceCode?.getAllComments?.() ?? [];
  }

  get scopes(): ScopeAnalysis {
    const programRoot = this.programRoot;
    if (!programRoot) return buildFallbackScopes();
    let resolvedScopes = this.resolvedScopes;
    if (!resolvedScopes) {
      resolvedScopes = scopesByProgram.get(programRoot);
      if (!resolvedScopes) {
        resolvedScopes = analyzeScopes(programRoot);
        scopesByProgram.set(programRoot, resolvedScopes);
      }
      this.resolvedScopes = resolvedScopes;
    }
    return resolvedScopes;
  }

  get cfg(): ControlFlowAnalysis {
    const programRoot = this.programRoot;
    if (!programRoot) return FALLBACK_CFG;
    let resolvedControlFlow = this.resolvedControlFlow;
    if (!resolvedControlFlow) {
      resolvedControlFlow = cfgByProgram.get(programRoot);
      if (!resolvedControlFlow) {
        resolvedControlFlow = analyzeControlFlow(programRoot);
        cfgByProgram.set(programRoot, resolvedControlFlow);
      }
      this.resolvedControlFlow = resolvedControlFlow;
    }
    return resolvedControlFlow;
  }
}

export const getRuleSourceText = (context: RuleContext): string | undefined =>
  context instanceof SemanticRuleContext
    ? context.getSourceText()
    : context.sourceCode?.getText?.();

export const wrapWithSemanticContext = (rule: Rule): HostRule => ({
  ...rule,
  create: (baseContext: BaseRuleContext): RuleVisitors => {
    const enrichedContext = new SemanticRuleContext(baseContext, rule.id);
    const visitors = rule.create(enrichedContext);
    if (visitors === EMPTY_RULE_VISITORS || enrichedContext.programRoot) return visitors;
    // Program enter fires before every other visitor, so capturing the root
    // there is enough — wrapping every visitor of every rule in a
    // capture-then-forward closure added a call per (node × rule) for
    // nothing. Every rule gets the capture: rules can consume
    // `context.scopes` through shared helpers and factories, so no static
    // marker can tell the consumers apart reliably, and the capture itself
    // is one call per rule per file. A handler that somehow ran without a
    // Program visit falls back to the conservative stubs above.
    // Copy instead of mutating: `create` may return a shared visitors
    // object (e.g. a module-level empty-visitors constant).
    const innerProgramHandler = visitors.Program;
    return {
      ...visitors,
      Program: ((node: EsTreeNode) => {
        enrichedContext.programRoot = node;
        if (innerProgramHandler) innerProgramHandler(node);
      }) as RuleVisitors[string],
    };
  },
});
