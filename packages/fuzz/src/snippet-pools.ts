// Snippet pools distilled from two real-world corpora: (1) React/TSX code
// that coding agents actually wrote (mined from Claude Code session traces)
// and (2) 13 production repos + oracle solutions from the react-bench
// benchmark (artsy/force, mantine, cloudscape, dtale, …). Every snippet is a
// statement that parses inside a component body and shares the common
// lexicon (state/setState, items, value, url, handle, containerRef, …) so
// independently sampled statements still form dataflow between each other —
// which is what pushes rules past their early bails into reporting paths.

// Effects — listener pairs (matched and mismatched), observers, rAF loops,
// timers, async IIFEs with and without cancellation, body mutations.
export const EFFECT_SNIPPET_POOL = [
  `const useFuzzModuleMetadata = () => { type Action = () => string; const actionRef = useRef<Action>(); if (!actionRef.current) actionRef.current = () => import.meta.url; return actionRef.current; };`,
  `const useFuzzStoredCallable = () => { type Action = () => number; const actionRef = useRef<Action>(); if (!actionRef.current) actionRef.current = () => 7; return actionRef.current; };`,
  `const useFuzzCapturedCallable = (currentValue: number) => { type Action = () => number; const actionRef = useRef<Action>(); if (!actionRef.current) actionRef.current = () => currentValue; return actionRef.current; };`,
  `const [helperSyncSelection, setHelperSyncSelection] = useState(0); const [helperSyncShown, setHelperSyncShown] = useState(true); const resetHelperSyncSelection = () => { setHelperSyncSelection(-1); setHelperSyncShown(false); }; useEffect(() => { if (helperSyncSelection > 0) resetHelperSyncSelection(); }, [helperSyncSelection]); const helperSyncTrigger = <button onClick={() => setHelperSyncSelection(1)}>{String(helperSyncShown)}</button>;`,
  `{ function createFuzzNavigationDisposer() { return () => {}; } createFuzzNavigationDisposer = () => ({ remove() {} }); const navigation = { addListener: () => createFuzzNavigationDisposer() }; useEffect(() => { const unsubscribe = navigation.addListener("event", handle); return () => unsubscribe(); }, [navigation]); }`,
  `{ const navigation = { addListener: (_event, _callback) => () => {} }; useEffect(() => { const unsubscribe = navigation.addListener("event", handle); return () => unsubscribe(); }, [navigation]); }`,
  `{ const navigation = { addListener: (_event, _callback) => () => {} }; useEffect(() => { const unsubscribe = navigation.addListener("event", handle); return unsubscribe; }, [navigation]); }`,
  `{ const navigation = { addListener: (_event, _callback) => () => {} }; try { throw {}; } catch ({ ignored = Object.assign(navigation, { addListener: () => ({ remove() {} }) }) }) {} useEffect(() => { const unsubscribe = navigation.addListener("event", handle); return () => unsubscribe(); }, [navigation]); }`,
  `const useFuzzReadonlyRequestSnapshot = (requestId, task) => { const [error, setError] = useState(null); const requestRef = useRef(requestId); requestRef.current = requestId; const send = async () => { const selected = requestId; const result = await task(); if (requestRef.current !== selected) return false; if (result.ok) { setError(null); return true; } setError({ reason: "not-ready" }); return false; }; return { error, send }; };`,
  `const FuzzRefNotice = () => {
 interface useCallback {}
 const [phase,setPhase]=useState("idle");
 const latest=useRef("idle");
 useLayoutEffect(()=>{if(latest.current!==phase)setPhase(latest.current);},[phase]);
 const activate=useCallback(()=>{latest.current="busy";setPhase("busy");},[]);
 return <button onClick={activate}>{latest.current}</button>;
};`,
  `const FuzzPassiveRefNotice = () => {
 interface Object {}
 Object.keys({});
 const [phase,setPhase]=useState("idle");
 const latest=useRef("idle");
 useLayoutEffect(()=>{if(latest.current!==phase)setPhase(latest.current);},[phase]);
 const activate=useCallback(()=>{latest.current="busy";setPhase("busy");},[]);
 return <button onClick={activate}>{latest.current}</button>;
};`,
  'const fuzzStaticHtml = <div dangerouslySetInnerHTML={{ __html: "Ready" }} />; const fuzzLaterHtml = <div dangerouslySetInnerHTML={{ __html: JSON.stringify(value) }} />;',
  `const FuzzFiniteCharacterMapStatusGetter = ({ getLabel }) => {
 const translateStatus = value => String(value).replace(/[ab]/g, character => ({"a":"alpha","b":"beta"})[character]);
 const [selection, setSelection] = useState("a");
 const [status, setStatus] = useState("");
 const readLabel = useCallback(option => option && typeof option === "object" && "label" in option ? getLabel(option) : option, [getLabel]);
 useEffect(() => { setStatus(\`\${readLabel(selection)} selected\`); getLabel(selection); }, [getLabel,readLabel,selection]);
 return <button title={translateStatus(status)} onClick={() => setSelection("b")}>{status}</button>;
}; const fuzzFiniteCharacterMapStatusNode = <FuzzFiniteCharacterMapStatusGetter getLabel={handle} />;`,
  `{ function createFuzzNavigationDisposer() { return () => {}; } createFuzzNavigationDisposer = () => ({ remove() {} }); const navigation = { addListener: () => createFuzzNavigationDisposer() }; useEffect(() => { const unsubscribe = navigation.addListener("event", handle); return () => unsubscribe(); }, [navigation]); }`,
  `{ const navigation = { addListener: (_event, _callback) => () => {} }; useEffect(() => { const unsubscribe = navigation.addListener("event", handle); return () => unsubscribe(); }, [navigation]); }`,
  `{ const navigation = { addListener: (_event, _callback) => () => {} }; useEffect(() => { const unsubscribe = navigation.addListener("event", handle); return unsubscribe; }, [navigation]); }`,
  `{ const navigation = { addListener: (_event, _callback) => () => {} }; try { throw {}; } catch ({ ignored = Object.assign(navigation, { addListener: () => ({ remove() {} }) }) }) {} useEffect(() => { const unsubscribe = navigation.addListener("event", handle); return () => unsubscribe(); }, [navigation]); }`,
  'interface require {} require("react-markdown").default = () => null;',
  `const FuzzConsumedStatusGetter = ({ getLabel }) => { const [selection, setSelection] = useState("start"); const [status, setStatus] = useState(""); const readLabel = useCallback((option) => getLabel(option), [getLabel]); useEffect(() => { setStatus(\`\${readLabel(selection)} selected\`); getLabel(selection); }, [getLabel, readLabel, selection]); return <button onClick={() => setSelection("next")}>{status}</button>; }; const fuzzConsumedStatusGetterNode = <FuzzConsumedStatusGetter getLabel={handle} />;`,
  `const FuzzFrameZeroDivisorTransition = ({ amount }: { amount: number }) => { const [total, setTotal] = useState(0); const advance = (delta: number, divisor: number) => { const nextTotal = Math.ceil(total + delta / divisor); setTotal(nextTotal); }; useEffect(() => { advance(amount, 0); }); return <output>{total}</output>; }; const fuzzFrameZeroDivisorTransitionNode = <FuzzFrameZeroDivisorTransition amount={value} />;`,
  `const FuzzZeroDivisorTransition = ({ amount }: { amount: number }) => { const [total, setTotal] = useState(0); const advance = (delta: number) => { const nextTotal = Math.ceil(total + delta / 0); setTotal(nextTotal); }; useEffect(() => { advance(amount); }); return <output>{total}</output>; }; const fuzzZeroDivisorTransitionNode = <FuzzZeroDivisorTransition amount={value} />;`,
  `React.useEffect = () => undefined; const FuzzChangedEffectDriver = ({ amount }: { amount: number }) => { const [total, setTotal] = useState(0); const advance = (delta: number) => { const nextTotal = Math.ceil(total + delta); setTotal(nextTotal); }; useEffect(() => { advance(amount); }); return <output>{total}</output>; }; const fuzzChangedEffectDriverNode = <FuzzChangedEffectDriver amount={value} />;`,
  `const fuzzMathNamespaceKey = "Math"; globalThis[fuzzMathNamespaceKey].ceil = () => 3; const FuzzResolvedScalarReplacement = ({ amount }: { amount: number }) => { const [total, setTotal] = useState(0); const advance = (delta: number) => { const nextTotal = Math.ceil(total + delta); setTotal(nextTotal); }; useEffect(() => { advance(amount); }); return <output>{total}</output>; }; const fuzzResolvedScalarReplacementNode = <FuzzResolvedScalarReplacement amount={value} />;`,
  `const FuzzScalarTransition = ({ amount }: { amount: number }) => { const [total, setTotal] = useState(0); const advance = (delta: number) => { const nextTotal = Math.ceil(total + delta); setTotal(nextTotal); }; useEffect(() => { advance(amount); }); return <output>{total}</output>; }; const fuzzScalarTransitionNode = <FuzzScalarTransition amount={value} />;`,
  `const FuzzDomMediaRef = ({ mediaKey, mime }) => { const [failedKey, setFailedKey] = useState(null); const mediaRef = useRef(null); useEffect(() => { if (!mediaRef.current) return; const media = mediaRef.current; if (media.canPlayType(mime) === "") setFailedKey(mediaKey); }, [mediaKey, mime]); return <video ref={mediaRef} data-failed={failedKey === mediaKey} />; }; const FuzzDomMediaPropCopy = ({ mediaKey, mime }) => { const [copiedKey, setCopiedKey] = useState(null); useEffect(() => { if (mime) setCopiedKey(mediaKey); }, [mediaKey, mime]); return <output>{copiedKey}</output>; }; const fuzzDomMediaRefNode = <FuzzDomMediaRef mediaKey={String(value)} mime={String(value)} />; const fuzzDomMediaPropCopyNode = <FuzzDomMediaPropCopy mediaKey={String(value)} mime={String(value)} />;`,
  `const FuzzImportedMediaGuard = ({ mime, source }) => { const [selected, setSelected] = useState(null); const currentMime = mime; useEffect(() => { if (currentMime && supportsClip(currentMime)) setSelected(source); }, [currentMime, source]); return <output>{selected}</output>; }; const fuzzImportedMediaGuardNode = <FuzzImportedMediaGuard mime={String(value)} source={String(value)} />;`,
  `const FuzzNativeMediaCapability = ({ selectedKey }) => { const [acceptedKey, setAcceptedKey] = useState(null); const [ready, setReady] = useState(false); useEffect(() => { const probe = document.createElement("video"); const support = probe.canPlayType("video/example"); if (support === "maybe" || support === "probably") { setAcceptedKey(selectedKey); setReady(true); } }, [selectedKey]); return <output>{ready ? acceptedKey : null}</output>; }; const FuzzPureMediaMirror = ({ selectedKey, enabled }) => { const [acceptedKey, setAcceptedKey] = useState(null); const [ready, setReady] = useState(false); useEffect(() => { if (enabled) { setAcceptedKey(selectedKey); setReady(true); } }, [selectedKey, enabled]); return <output>{ready ? acceptedKey : null}</output>; }; const fuzzNativeMediaCapabilityNode = <FuzzNativeMediaCapability selectedKey={String(value)} />; const fuzzPureMediaMirrorNode = <FuzzPureMediaMirror selectedKey={String(value)} enabled={condition} />;`,

  `const FuzzRefNotice = () => {
 interface useCallback {}
 const [phase,setPhase]=useState("idle");
 const latest=useRef("idle");
 useLayoutEffect(()=>{if(latest.current!==phase)setPhase(latest.current);},[phase]);
 const activate=useCallback(()=>{latest.current="busy";setPhase("busy");},[]);
 return <button onClick={activate}>{latest.current}</button>;
};`,
  `const FuzzPassiveRefNotice = () => {
 interface Object {}
 Object.keys({});
 const [phase,setPhase]=useState("idle");
 const latest=useRef("idle");
 useLayoutEffect(()=>{if(latest.current!==phase)setPhase(latest.current);},[phase]);
 const activate=useCallback(()=>{latest.current="busy";setPhase("busy");},[]);
 return <button onClick={activate}>{latest.current}</button>;
};`,
  'interface require {} require("react").useState = () => [0, () => {}];',
  `const FuzzMemberResetDraft = ({ value, reset }) => { const [draft, setDraft] = useState(value); useEffect(() => { setDraft(value); }, [value, reset.version]); return <button onClick={() => setDraft((previous) => previous + 1)}>{draft}</button>; }; const fuzzMemberResetDraftNode = <FuzzMemberResetDraft value={value} reset={{ version: state }} />;`,
  `const FuzzCanonicalMirrorDraft = ({ value }) => { const [draft, setDraft] = useState(value); useEffect(() => { setDraft(value); }, [value]); return <output>{draft}</output>; }; const fuzzCanonicalMirrorDraftNode = <FuzzCanonicalMirrorDraft value={value} />;`,
  'interface require {} require("react").useRef = () => ({current:0});',
  `const FuzzBooleanPayload = ({ enabled, onChange }) => { const [childActive, setChildActive] = useState(false); const active = Boolean(enabled) && childActive; useEffect(() => onChange(active), [active, onChange]); return <button type="button" onClick={() => setChildActive(true)}>Activate</button>; }; const fuzzBooleanPayloadNode = <FuzzBooleanPayload enabled={condition} onChange={handle} />;`,
  `const FuzzOptionalLabel = ({ label }) => <>{label}</>; const fuzzOptionalLabel = <FuzzOptionalLabel />;`,
  'interface Object {} Object.defineProperty(Object.getPrototypeOf([]), "map", {value: () => []});',
  `useEffect(() => { const fuzzCallbackTargets = Array.from(document.querySelectorAll(".fuzz-target")); const fuzzCallbackObservers = fuzzCallbackTargets.map((fuzzTarget) => { const fuzzObserver = new IntersectionObserver((fuzzEntries, fuzzSameObserver) => { fuzzSameObserver.observe(containerRef.current); }); fuzzObserver.observe(fuzzTarget); return fuzzObserver; }); return () => { fuzzCallbackTargets.map((fuzzTarget, fuzzIndex) => fuzzCallbackObservers[fuzzIndex]?.unobserve(fuzzTarget)); }; }, []);`,
  `useEffect(() => { const fuzzSnapshotTargets = Array.from(document.querySelectorAll(".fuzz-target")); const fuzzMappedObservers = fuzzSnapshotTargets.map((fuzzTarget) => { const fuzzObserver = new IntersectionObserver(() => {}); fuzzObserver.observe(fuzzTarget); return fuzzObserver; }); return () => { fuzzSnapshotTargets.map((fuzzTarget, fuzzIndex) => fuzzMappedObservers[fuzzIndex + 1]?.unobserve(fuzzTarget)); }; }, []);`,
  'interface Object {} Object.defineProperty(Object.getPrototypeOf([]), "splice", {value: () => []});',
  'interface require {} require("react").useCallback = () => () => undefined;',
  `{ const [fuzzTotal, setFuzzTotal] = useState(0); useEffect(() => { const fuzzTotal = value; setTimeout(() => setFuzzTotal(fuzzTotal + 1), 800); }, [value]); }`,
  `{ const [fuzzTotal, setFuzzTotal] = useState(0); useEffect(() => { setTimeout(() => setFuzzTotal(fuzzTotal + 1), 800); }, []); }`,
  `const storedMethodRef = useRef<{ read: () => number } | null>(null); if (storedMethodRef.current === null) storedMethodRef.current = { read: () => { let localCount = 0; localCount += 1; return localCount; } };`,
  'interface Object {} interface require {} Object.defineProperty(require("@ephox/katamari").Optional, "from", {value: () => []});',

  `const FuzzStableMemoGraph = ({ delay }) => { const leaf = useCallback((entry) => entry + 1, []); const callback = useCallback(() => leaf(1), [leaf]); useEffect(() => { const handle = setTimeout(() => callback(), delay); return () => clearTimeout(handle); }, [delay, callback]); return null; };`,
  `const FuzzReactiveMemoGraph = ({ delay, selected }) => { const leaf = useCallback(() => selected, []); const callback = useCallback(() => leaf(), [leaf]); useEffect(() => { const handle = setTimeout(() => callback(), delay); return () => clearTimeout(handle); }, [delay, callback]); return null; };`,

  `const fuzzStaticEndpoint = import.meta.env.VITE_PUBLIC_ENDPOINT; useEffect(() => { void (async () => { const next = await Promise.resolve("ready"); setState(next); })(); }, [fuzzStaticEndpoint]);`,
  `const FuzzPartialState = ({ selectedKey }) => { const [draft, writeDraft] = useState(""); const [, writeBusy] = useState(false); const [previousKey, writePreviousKey] = useState(selectedKey); useEffect(() => { writeDraft(""); writeBusy(false); }, [selectedKey]); return <button onClick={() => writeBusy(true)}>{draft}{previousKey}</button>; }; const fuzzPartialStateNode = <FuzzPartialState selectedKey={String(value)} />;`,
  `const FuzzOmittedState = ({ selectedKey }) => { const [draft, writeDraft] = useState(""); const [, writeBusy] = useState(false); useEffect(() => { writeDraft(""); }, [selectedKey]); return <button onClick={() => writeBusy(true)}>{draft}</button>; }; const fuzzOmittedStateNode = <FuzzOmittedState selectedKey={String(value)} />;`,
  'const fuzzStaticHtml = <div dangerouslySetInnerHTML={{ __html: "Ready" }} />; const fuzzLaterHtml = <div dangerouslySetInnerHTML={{ __html: JSON.stringify(value) }} />;',
  `const FuzzInertEvalMetadata = () => { const metadata = { eval: "label" }; void metadata; const [value, setValue] = useState(null); useEffect(() => { let cancelled = false; const load = async () => { const payload = await Promise.resolve(1); if (!cancelled && payload && typeof payload === "number") setValue(payload); }; void load(); return () => { cancelled = true; }; }, []); return <output>{String(value)}</output>; }; const fuzzInertEvalMetadataNode = <FuzzInertEvalMetadata />;`,
  `const FuzzMergedCancellationTail = () => { const [value, setValue] = useState(null); useEffect(() => { let cancelled = false; const load = async () => { const payload = await Promise.resolve(1); interface payload {} if (!cancelled && payload && typeof payload === "number") setValue(payload); }; void load(); return () => { cancelled = true; }; }, []); return <output>{String(value)}</output>; }; const fuzzMergedCancellationTailNode = <FuzzMergedCancellationTail />;`,
  `const FuzzOwnedCompoundPrefix = ({ enabled }) => { const [value, setValue] = useState(null); useEffect(() => { let cancelled = false; const load = async () => { const payload = await Promise.resolve({ count: 1 }); if (!cancelled && payload && typeof payload === "object") setValue(payload); }; void load(); return () => { cancelled = true; }; }, [enabled]); return <output>{String(value)}</output>; }; const fuzzOwnedCompoundPrefixNode = <FuzzOwnedCompoundPrefix enabled={condition} />;`,
  `const FuzzSuspendingCompoundPrefix = ({ enabled }) => { const [value, setValue] = useState(null); useEffect(() => { let cancelled = false; const load = async () => { const payload = await Promise.resolve({ count: 1 }); if (!cancelled && payload && await Promise.resolve(true)) setValue(payload); }; void load(); return () => { cancelled = true; }; }, [enabled]); return <output>{String(value)}</output>; }; const fuzzSuspendingCompoundPrefixNode = <FuzzSuspendingCompoundPrefix enabled={condition} />;`,
  `const FuzzLocalCancellation = ({ pending, readReady }) => { const [count, setCount] = useState(0); useEffect(() => { let active = true; const load = async () => { await pending; if (active && readReady()) setCount(1); }; void load(); return () => { active = false; }; }, [pending, readReady]); return <output>{count}</output>; }; const fuzzLocalCancellationNode = <FuzzLocalCancellation pending={Promise.resolve()} readReady={() => true} />;`,
  `const useFuzzReadonlyRequestSnapshot = (requestId, task) => { const [error, setError] = useState(null); const requestRef = useRef(requestId); requestRef.current = requestId; const send = async () => { const selected = requestId; const result = await task(); if (requestRef.current !== selected) return false; if (result.ok) { setError(null); return true; } setError({ reason: "not-ready" }); return false; }; return { error, send }; };`,
  `const FuzzRequestControllerAliases = ({ requestQuery }) => { const requests = useRef(new Map()); const [activeKeys, setActiveKeys] = useState(new Set()); const beginRequest = (requestKey) => { const controller = new AbortController(); interface controller { readonly tag: string; } requests.current.set(requestKey, { controller }); setActiveKeys((previousKeys) => new Set(previousKeys).add(requestKey)); fetch("/items", { signal: controller.signal }); }; useEffect(() => { requests.current.forEach((entry) => entry.controller.abort()); requests.current.clear(); setActiveKeys(new Set()); }, [requestQuery]); return <button onClick={() => beginRequest("item")}>{activeKeys.size}</button>; }; const fuzzRequestControllerAliasesNode = <FuzzRequestControllerAliases requestQuery={value} />;`,
  `const FuzzAliasPayloadBridge = ({ publish }) => { const [request, setRequest] = useState(""); useEffect(() => { if (request === "reset") setRequest(""); }, [request]); useEffect(() => { const payload = request; publish(payload); }, [request, publish]); return <button onClick={() => setRequest("go")}>Send</button>; }; const fuzzAliasPayloadNode = <FuzzAliasPayloadBridge publish={(payload) => console.log(payload)} />;`,
  `const FuzzPayloadBridge = ({ createRecord, acceptRecord }) => { const [fuzzActiveRecord, setFuzzActiveRecord] = useState(null); useEffect(() => { if (fuzzActiveRecord === null) setFuzzActiveRecord(createRecord()); }, [fuzzActiveRecord, createRecord]); useEffect(() => { if (fuzzActiveRecord !== null) acceptRecord(fuzzActiveRecord); }, [fuzzActiveRecord, acceptRecord]); return <section />; }; const fuzzPayloadBridgeNode = <FuzzPayloadBridge createRecord={() => ({ label: value })} acceptRecord={(record) => console.log(record)} />;`,
  `const readSyntheticNitroRuntime = async () => { const {useNitroApp:useWorkerApp} = await import("nitropack/runtime"); type useWorkerApp = unknown; return useWorkerApp(); }; void readSyntheticNitroRuntime();`,
  `const configureSyntheticFirebase = async (auth) => { const {useDeviceLanguage:useLocale}=await import("firebase/auth"); type useLocale=unknown; useLocale(auth); }; void configureSyntheticFirebase;`,
  `const useFuzzEscapedDraftSetter = (selectedValue) => { const [draft, setDraft] = useState(selectedValue); useEffect(() => setDraft(selectedValue), [selectedValue]); const edit = setDraft; const update = edit; return { draft, update }; }; const { draft: fuzzEscapedDraft, update: updateFuzzEscapedDraft } = useFuzzEscapedDraftSetter(value); const fuzzEscapedDraftInput = <input value={fuzzEscapedDraft} onChange={(event) => updateFuzzEscapedDraft(event.target.value)} />;`,
  `const FuzzPostSuspensionLocationRemoval = () => { const [revision, setRevision] = useState(0); const onPopState = () => setRevision((previous) => previous + 1); const unregister = () => window.removeEventListener("popstate", onPopState); const registerTemporarily = async () => { window.addEventListener("popstate", onPopState); await Promise.resolve(); unregister(); }; useEffect(() => { void registerTemporarily(); }, []); return <output>{location.pathname}</output>; }; const fuzzPostSuspensionLocationRemovalNode = <FuzzPostSuspensionLocationRemoval />;`,
  `const FuzzIndeterminateLocationListener = ({ shouldCapture }) => { const [revision, setRevision] = useState(0); useEffect(() => { const onPopState = () => setRevision((previous) => previous + 1); window.addEventListener("popstate", onPopState, { capture: true }); window.removeEventListener("popstate", onPopState, { capture: shouldCapture }); }, [shouldCapture]); return <output>{location.pathname}</output>; }; const fuzzIndeterminateLocationListenerNode = <FuzzIndeterminateLocationListener shouldCapture={condition} />;`,
  `const FuzzCyclicLocationHelper = () => { const [primingRevision, setPrimingRevision] = useState(0); const [revision, setRevision] = useState(0); const mutateLocation = (shouldReenter) => { if (shouldReenter) callCycle(false); history.pushState({}, "", "/next"); }; const callCycle = (shouldReenter) => mutateLocation(shouldReenter); const primeAnalysis = () => setPrimingRevision((previous) => { mutateLocation(true); return previous + 1; }); const handleClick = () => { callCycle(false); setRevision((previous) => previous + 1); }; return <><button onClick={primeAnalysis}>Prime</button><button onClick={handleClick}>{location.pathname}</button></>; }; const fuzzCyclicLocationHelperNode = <FuzzCyclicLocationHelper />;`,
  `const FuzzWrappedLocationListener = () => { const [revision, setRevision] = useState(0); useEffect(() => { const onPopState = () => setRevision((previous) => previous + 1); window.addEventListener("popstate" as const, onPopState, ({ capture: true as const } satisfies AddEventListenerOptions)); window.removeEventListener("popstate" as const, onPopState, ({ capture: false as const } satisfies EventListenerOptions)); }, []); return <output>{location.pathname}</output>; }; const fuzzWrappedLocationListenerNode = <FuzzWrappedLocationListener />;`,
  `const FuzzConditionalLocationListenerRemoval = ({ shouldRemove }) => { const [revision, setRevision] = useState(0); useEffect(() => { const onPopState = () => setRevision((previous) => previous + 1); const unregister = () => { if (shouldRemove) window.removeEventListener("popstate", onPopState); }; window.addEventListener("popstate", onPopState); unregister(); }, [shouldRemove]); return <output>{window.location.pathname}</output>; }; const fuzzConditionalLocationListenerRemovalNode = <FuzzConditionalLocationListenerRemoval shouldRemove={condition} />;`,
  `const FuzzSeparateStaticLocationListenerRemoval = () => { const [revision, setRevision] = useState(0); const onPopState = () => setRevision((previous) => previous + 1); useEffect(() => { window.addEventListener("popstate", onPopState); (true satisfies boolean) && window.removeEventListener("popstate", onPopState); }, []); return <output>{location.pathname}</output>; }; const fuzzSeparateStaticLocationListenerRemovalNode = <FuzzSeparateStaticLocationListenerRemoval />;`,
  `{ const [fuzzEffectSource, setFuzzEffectSource] = useState(0); const [fuzzEffectTarget, setFuzzEffectTarget] = useState(0); const useFuzzIsomorphicLayoutEffect = typeof window !== "undefined" ? React.useLayoutEffect : React.useEffect; useEffect(() => { setFuzzEffectSource(1); }, []); useFuzzIsomorphicLayoutEffect(() => { setFuzzEffectTarget(fuzzEffectSource + 1); }, [fuzzEffectSource]); }`,
  `{ const [fuzzWindowWidth, setFuzzWindowWidth] = useState(0); useEffect(() => { const handleFuzzResize = () => { setFuzzWindowWidth(window.innerWidth); }; window.addEventListener("resize", handleFuzzResize); setFuzzWindowWidth(window.innerWidth); return () => { window.removeEventListener("resize", handleFuzzResize); }; }, []); const fuzzDesktopViewport = fuzzWindowWidth > 500; }`,
  `{ const [fuzzAliasStep, setFuzzAliasStep] = useState(0); const [fuzzAliasReady, setFuzzAliasReady] = useState(false); const fuzzEffectAlias = useEffect; const writeFuzzAliasStep = setFuzzAliasStep; const writeFuzzAliasReady = setFuzzAliasReady; const currentFuzzAliasStep = fuzzAliasStep; fuzzEffectAlias(() => writeFuzzAliasStep(1), [value]); fuzzEffectAlias(() => { if (currentFuzzAliasStep > 0) writeFuzzAliasReady(true); }, [currentFuzzAliasStep]); }`,
  `useEffect(() => { const handleWheel = () => handle(); window.addEventListener("wheel", handleWheel); return () => window.removeEventListener("wheel", handleWheel); }, []);`,
  `useEffect(() => { const handleWheel = (event) => handle(event); window.addEventListener("wheel", handleWheel); return () => window.removeEventListener("wheel", handleWheel); }, []);`,
  `useEffect(() => { window.addEventListener("resize", handle); return () => window.removeEventListener("resize", handle); }, []);`,
  `useEffect(() => { window.addEventListener("scroll", handle, { passive: true, capture: true }); return () => window.removeEventListener("scroll", handle, { capture: true }); }, []);`,
  `useEffect(() => { document.addEventListener("keydown", handle); return () => document.removeEventListener("keydown", handle); }, []);`,
  `useEffect(() => { window.addEventListener("storage", handle); }, []);`,
  `useEffect(() => { document.addEventListener("mousedown", (event) => handle(event)); return () => document.removeEventListener("mousedown", (event) => handle(event)); }, []);`,
  `useEffect(() => { const media = window.matchMedia("(prefers-color-scheme: dark)"); media.addListener(handle); return () => media.removeListener(handle); }, []);`,
  `useEffect(() => { const observer = new ResizeObserver(handle); if (containerRef.current) observer.observe(containerRef.current); return () => observer.disconnect(); }, []);`,
  `useEffect(() => { const observer = new IntersectionObserver(([entry]) => { if (entry?.isIntersecting) handle(); }, { threshold: 0.2 }); observer.observe(containerRef.current); }, []);`,
  `useEffect(() => { const observer = new MutationObserver(handle); observer.observe(document.body, { childList: true, subtree: true }); return () => observer.disconnect(); }, []);`,
  `useEffect(() => { let rafId; const loop = () => { handle(); rafId = requestAnimationFrame(loop); }; rafId = requestAnimationFrame(loop); return () => cancelAnimationFrame(rafId); }, []);`,
  `useEffect(() => { const loop = () => { handle(); requestAnimationFrame(loop); }; requestAnimationFrame(loop); }, []);`,
  `const fuzzListenerTimerRef = useRef(null); useEffect(() => { const handleFuzzResizeTimer = () => { if (fuzzListenerTimerRef.current) clearTimeout(fuzzListenerTimerRef.current); fuzzListenerTimerRef.current = setTimeout(handle, 100); }; window.addEventListener("resize", handleFuzzResizeTimer); return () => { window.removeEventListener("resize", handleFuzzResizeTimer); clearTimeout(fuzzListenerTimerRef.current); }; }, []);`,
  `const fuzzHelperTimerRef = useRef(null); useEffect(() => { const clearFuzzHelperTimer = () => clearTimeout(fuzzHelperTimerRef.current); const handleFuzzHelperTimer = () => { clearFuzzHelperTimer(); fuzzHelperTimerRef.current = setTimeout(handle, 100); }; window.addEventListener("scroll", handleFuzzHelperTimer); return () => { window.removeEventListener("scroll", handleFuzzHelperTimer); clearFuzzHelperTimer(); }; }, []);`,
  `const fuzzTimerHandle = useRef(null); const stopFuzzInterval = useCallback(() => { if (fuzzTimerHandle.current) { clearInterval(fuzzTimerHandle.current); fuzzTimerHandle.current = null; } }, []); const fuzzStopIntervalRef = useRef(stopFuzzInterval); fuzzStopIntervalRef.current = stopFuzzInterval; useEffect(() => { if (!condition) return; fuzzTimerHandle.current = setInterval(handle, 100); return () => { fuzzStopIntervalRef.current(); }; }, [condition]);`,
  `useEffect(() => { const fuzzOwnedTimers = []; const handleFuzzOwnedTimers = () => { fuzzOwnedTimers.push(setTimeout(handle, 100)); fuzzOwnedTimers.push(setTimeout(handle, 200)); }; window.addEventListener("resize", handleFuzzOwnedTimers); return () => { window.removeEventListener("resize", handleFuzzOwnedTimers); fuzzOwnedTimers.forEach(clearTimeout); }; }, []);`,
  `useEffect(() => { let fuzzRecursiveTimer = null; const scheduleFuzzRecursiveTimer = () => { fuzzRecursiveTimer = setTimeout(scheduleFuzzRecursiveTimer, 100); }; scheduleFuzzRecursiveTimer(); return () => clearTimeout(fuzzRecursiveTimer); }, []);`,
  `useEffect(() => { const id = setInterval(() => setState((prev) => prev + 1), 1000); return () => clearInterval(id); }, []);`,
  `useEffect(() => { const id = window.setTimeout(() => setState(0), 500); return () => window.clearTimeout(id); }, [value]);`,
  `useEffect(() => { let cancelled = false; const load = async () => { const result = await fetch(url); if (!cancelled) setState(await result.json()); }; load(); return () => { cancelled = true; }; }, [url]);`,
  `useEffect(() => { (async () => { const result = await fetch(url); setState(await result.json()); })(); }, [url]);`,
  `const FuzzReadGenerationSnapshot = ({ id, load }) => { const [value, setValue] = useState(null); const sequence = useRef(0); const callback = async () => { const snapshot = sequence.current; await load(id); if (snapshot === sequence.current) setValue(id); }; useEffect(() => { sequence.current++; callback(); }, [id]); return value; };`,
  `const FuzzLocalGenerationSnapshot = ({ id, load }) => { const [value, setValue] = useState(null); const sequence = useRef(0); useEffect(() => { sequence.current++; const callback = async () => { const snapshot = sequence.current; await load(id); if (snapshot === sequence.current) setValue(id); }; callback(); }, [id]); return value; };`,
  `const FuzzAsyncGatedLoader = ({ loadRemote, enabled }) => { const [hasMorePages, setHasMorePages] = useState(true); const loadNextPage = async () => { const result = await loadRemote(); setHasMorePages(!result.finished); }; const dispatchPageLoad = () => hasMorePages ? loadNextPage() : Promise.resolve(); useEffect(() => { if (enabled) void dispatchPageLoad(); }, []); return hasMorePages; }; const FuzzSyncInitializer = ({ initialValue }) => { const [initializedValue, setInitializedValue] = useState(""); const initializeValue = () => setInitializedValue(initialValue); useEffect(() => initializeValue(), []); return initializedValue; }; const fuzzAsyncGatedLoaderNode = <FuzzAsyncGatedLoader enabled={condition} loadRemote={() => Promise.resolve({ finished: false })} />; const fuzzSyncInitializerNode = <FuzzSyncInitializer initialValue={String(value)} />;`,
  `useEffect(() => { const controller = new AbortController(); fetch(url, { signal: controller.signal }).catch(() => {}); return () => controller.abort(); }, [url]);`,
  `useEffect(() => { fetch(url).then((response) => response.json()).then(setState); }, [url]);`,
  `useEffect(() => { fetch(url).then((response) => response.json()).then(setState).catch(handle); }, [url]);`,
  `useEffect(() => { let isActive = true; let timeoutId; fetch(url).then(() => { if (!isActive) return; timeoutId = setTimeout(handle, 100); }); return () => { isActive = false; clearTimeout(timeoutId); }; }, [url]);`,
  `useEffect(() => { let isActive = true; let timeoutId; fetch(url).then(() => { if (!isActive) return; timeoutId = setTimeout(firstHandle, 100); timeoutId = setTimeout(secondHandle, 100); }); return () => { isActive = false; clearTimeout(timeoutId); }; }, [url]);`,
  `useEffect(() => { let isActive = true; let timeoutId; fetch(url).then(() => { prepare(); if (!isActive) return; timeoutId = setTimeout(handle, 100); }); return () => { isActive = false; if (timeoutId) clearTimeout(timeoutId); }; }, [url]);`,
  `useEffect(() => { let isActive = true; let timeoutId; fetch(url).then(() => { if (!isActive) return; timeoutId = setTimeout(handle, 100); }); return () => { isActive = false; if (shouldRelease) clearTimeout(timeoutId); }; }, [url, shouldRelease]);`,
  `useEffect(() => { let isActive = true; let timeoutId; fetch(url).then(() => { if (!isActive) return; timeoutId = setTimeout(handle, 100); }); return () => { isActive = false; if (timeoutId != null) clearTimeout(timeoutId); timeoutId = undefined; }; }, [url]);`,
  `useEffect(() => { let isActive = true; let timeoutId; fetch(url).then(() => { if (!isActive) return; timeoutId = setTimeout(handle, 100); }); return () => { isActive = false; if (timeoutId == null) clearTimeout(timeoutId); }; }, [url]);`,
  `useEffect(() => { let isActive = true; let timeoutId; fetch(url).then(() => { if (!isActive) return; timeoutId = setTimeout(handle, 100); }); return () => { isActive = false; timeoutId = null; if (timeoutId) clearTimeout(timeoutId); }; }, [url]);`,
  `useEffect(() => { let isActive = true; let timeoutId; fetch(url).then(() => { if (!isActive) { logInactive(); return; } timeoutId = setTimeout(handle, 100); }); return () => { isActive = false; clearTimeout(timeoutId); }; }, [url]);`,
  `useEffect(() => { let isActive = true; let timeoutId; fetch(url).then(() => { if (!isActive) return; if (shouldPrepare) prepare(); timeoutId = setTimeout(handle, 100); }); return () => { isActive = false; clearTimeout(timeoutId); }; }, [url, shouldPrepare]);`,
  `useEffect(() => { let isActive = true; let timeoutId; fetch(url).then(() => { if (!isActive) return; timeoutId = setTimeout(handle, 100); }); return () => { isActive = false; if (timeoutId) { if (shouldSkipRelease) return; clearTimeout(timeoutId); } }; }, [url, shouldSkipRelease]);`,
  `useEffect(() => { let isActive = true; let timeoutId; fetch(url).then(() => { if (!isActive) return; timeoutId = setTimeout(handle, 100); }); return () => { isActive = false; if (timeoutId) { timeoutId = null; clearTimeout(timeoutId); } }; }, [url]);`,
  `useEffect(() => { document.body.style.overflow = "hidden"; return () => { document.body.style.overflow = ""; }; }, []);`,
  `useEffect(() => { if (isOpen) { document.body.classList.add("modal-open"); } return () => document.body.classList.remove("modal-open"); }, [isOpen]);`,
  `useEffect(() => { document.title = String(state); }, [state]);`,
  `useEffect(() => { setState(value); }, [value]);`,
  `useEffect(() => { if (value) { handle(value); } }, [value]);`,
  `const CallbackRefChild = ({ onSelect }) => { const callbackRef = useRef(onSelect); callbackRef.current = onSelect; const childData = buildPhoneData(); useEffect(() => { callbackRef.current(childData); }, [childData]); return null; };`,
  `const AliasedCallbackRefChild = ({ onSelect }) => { const callbackRef = useRef(onSelect); const callbackRefAlias = callbackRef; const childData = buildPhoneData(); useEffect(() => { callbackRefAlias.current(childData); }, [childData]); return null; };`,
  `const SnapshotCallbackRefChild = ({ onSelect }) => { const callbackRef = useRef(onSelect); const notify = callbackRef.current; callbackRef.current = console.log; const childData = buildPhoneData(); useEffect(() => notify(childData), [childData]); return null; };`,
  `const EscapedCallbackRefChild = ({ onSelect }) => { const callbackRef = useRef(onSelect); overwriteRef(callbackRef); const childData = buildPhoneData(); useEffect(() => callbackRef.current(childData), [childData]); return null; };`,
  `const DependencyCallbackRefChild = ({ onSelect }) => { const callbackRef = useRef(onSelect); const childData = buildPhoneData(); useEffect(() => callbackRef.current(childData), [callbackRef, childData]); return null; };`,
  `const ObjectCallbackBagChild = ({ onSelect }) => { const callbackBag = { current: onSelect }; const childData = buildPhoneData(); useEffect(() => callbackBag.current(childData), [childData]); return null; };`,
  `const ResetCallbackRefChild = ({ onSelect }) => { const callbackRef = useRef(onSelect); resetCallbackRef(); const notify = callbackRef.current; function resetCallbackRef() { callbackRef.current = console.log; } const childData = buildPhoneData(); useEffect(() => notify(childData), [childData]); return null; };`,
  `const useFuzzMediaQuery = () => readUserPreference(); const FuzzMediaQueryLookalike = ({ onBreakPoint }) => { const broken = useFuzzMediaQuery(); useEffect(() => { onBreakPoint(broken); }, [broken, onBreakPoint]); return null; };`,
  `const fuzzDelayedCallbackRef = useRef(() => {}); fuzzDelayedCallbackRef.current = () => { setTimeout(() => store.subscribe(handle), 100); }; useEffect(() => fuzzDelayedCallbackRef.current(), [value]);`,
  `const fuzzChainedSubscriptionRef = useRef(() => {}); const fuzzStartSubscriptionRef = useRef(() => {}); fuzzChainedSubscriptionRef.current = () => { setTimeout(() => store.subscribe(handle), 100); }; fuzzStartSubscriptionRef.current = () => fuzzChainedSubscriptionRef.current(); useEffect(() => fuzzStartSubscriptionRef.current(), [value]);`,
  `const EffectRefreshedCallbackChild = ({ onSelect }) => { const callbackRef = useRef(onSelect); const childData = buildPhoneData(); useEffect(() => { callbackRef.current = onSelect; }, [onSelect]); useEffect(() => { callbackRef.current(childData); }, [childData]); return null; };`,
  `const { registerPage: fuzzRegisterPageProp } = props; const fuzzRegisterPropsRef = useRef({ registerPage: fuzzRegisterPageProp }); fuzzRegisterPropsRef.current = { registerPage: fuzzRegisterPageProp }; useEffect(() => { const { registerPage: fuzzRegisterPage } = fuzzRegisterPropsRef.current; fuzzRegisterPage(value); }, [value]);`,
  `useEffect(() => { const debounced = debounce(() => handle(value), 300); debounced(); return () => debounced.cancel(); }, [value]);`,
  `useEffect(() => { const unsubscribe = store.subscribe(handle); return unsubscribe; }, []);`,
  `useEffect(() => store.subscribe(handle), []);`,
  `const activeSessionRef = useRef(null); const stopSession = useCallback(() => { const session = activeSessionRef.current; if (!session) return; document.removeEventListener("mousemove", session.handleMouseMove); activeSessionRef.current = null; }, []); useEffect(() => stopSession, [stopSession]); const startSession = useCallback(() => { stopSession(); const handleMouseMove = () => {}; activeSessionRef.current = { handleMouseMove }; document.addEventListener("mousemove", handleMouseMove); }, [stopSession]);`,
  `useLayoutEffect(() => { const rect = containerRef.current?.getBoundingClientRect(); if (rect) setState(rect.width); }, []);`,
  `useEffect(() => { const objectUrl = URL.createObjectURL(blob); setState(objectUrl); return () => URL.revokeObjectURL(objectUrl); }, [blob]);`,
  `const outsideActionEvents = ["mousedown", "focusin", "touchstart"] as const; useEffect(() => { for (const event of outsideActionEvents) document.addEventListener(event, handle); return () => { for (const event of outsideActionEvents) document.removeEventListener(event, handle); }; }, [handle]);`,
  `const guardedEvents = ["mousedown", "focusin"] as const; useEffect(() => { for (const event of guardedEvents) document.addEventListener(event, handle); return () => { for (const event of guardedEvents) if (enabled) document.removeEventListener(event, handle); }; }, [enabled, handle]);`,
  `const mutableHandlerEvents = ["mousedown", "focusin"] as const; useEffect(() => { const setupHandler = handlers.current; for (const event of mutableHandlerEvents) document.addEventListener(event, setupHandler); handlers.current = nextHandler; const cleanupHandler = handlers.current; return () => { for (const event of mutableHandlerEvents) document.removeEventListener(event, cleanupHandler); }; }, [handlers, nextHandler]);`,
  `const setupEvents = ["mousedown", "focusin"] as const; const cleanupEvents = ["keydown"] as const; useEffect(() => { let event; for (event of setupEvents) document.addEventListener(event, handle); return () => { for (event of cleanupEvents) document.removeEventListener(event, handle); }; }, [handle]);`,
  `const onTick = useEffectEvent(() => handle(value)); useEffect(() => { onTick(); }, [onTick]);`,
  `{ const createInspector = (kind) => (value) => ({ kind, value }); const Inspection = { useState: createInspector("state"), useEffectEvent: (callback) => callback }; const InspectionAlias = Inspection; if (condition) { InspectionAlias.useState(value); InspectionAlias.useEffectEvent(() => value); } }`,
  `const [, setOpen] = useState(false); const stableHandle = useCallback(() => setOpen(true), [setOpen]); useEffect(() => { const timeoutId = setTimeout(() => stableHandle(), 100); return () => clearTimeout(timeoutId); }, [stableHandle, value]);`,
  `const deferredHandle = useCallback(() => handle(value), [value]); useEffect(() => { const timeoutId = setTimeout(() => deferredHandle(), 100); return () => clearTimeout(timeoutId); }, [deferredHandle, value]);`,
  `const fuzzDeferredHelper = useCallback(() => handle(value), [value]); useEffect(() => { const executeDeferredHelper = () => fuzzDeferredHelper(); const timeoutId = setTimeout(executeDeferredHelper, 100); return () => clearTimeout(timeoutId); }, [fuzzDeferredHelper, value]);`,
  `const fuzzNestedDeclaration = useCallback(() => handle(value), [value]); useEffect(() => { if (value) { const timeoutId = setTimeout(executeNestedDeclaration, 100); function executeNestedDeclaration() { fuzzNestedDeclaration(); } return () => clearTimeout(timeoutId); } }, [fuzzNestedDeclaration, value]);`,
  `const fuzzMixedHelper = useCallback(() => handle(value), [value]); useEffect(() => { const executeMixedHelper = () => fuzzMixedHelper(); if (condition) executeMixedHelper(); const timeoutId = setTimeout(executeMixedHelper, 100); return () => clearTimeout(timeoutId); }, [fuzzMixedHelper, value]);`,
  `const fuzzAliasedHelper = useCallback(() => handle(value), [value]); useEffect(() => { const executeAliasedHelper = () => fuzzAliasedHelper(); const executeAliasedHelperNow = executeAliasedHelper; const timeoutId = setTimeout(executeAliasedHelper, 100); executeAliasedHelperNow(); return () => clearTimeout(timeoutId); }, [fuzzAliasedHelper, value]);`,
  `const fuzzCleanupHelper = useCallback(() => handle(value), [value]); useEffect(() => { const executeCleanupHelper = () => fuzzCleanupHelper(); const timeoutId = setTimeout(executeCleanupHelper, 100); return () => { clearTimeout(timeoutId); executeCleanupHelper(); }; }, [fuzzCleanupHelper, value]);`,
  `const [didSubmit, setDidSubmit] = useState(false); useEffect(() => { if (didSubmit) handle(value); }, [didSubmit, value]); const eventRelayButton = <button onClick={() => setDidSubmit(true)}>Submit</button>;`,
  `const [phase, setPhase] = useState(""); const [total, setTotal] = useState(0); const [ready, setReady] = useState(false); useEffect(() => { setPhase("sync"); setTotal(items.length); setReady(true); }, [items]);`,
  `const [snapshot, setSnapshot] = useState(sharedSnapshot); useEffect(() => subscribeSnapshot(setSnapshot), []);`,
  `const [guardedSnapshot, setGuardedSnapshot] = useState(value); useEffect(() => { if (!Object.is(guardedSnapshot, value)) setGuardedSnapshot(value); }, [value]);`,
  `const equalSnapshots = () => false; const [namedGuardSnapshot, setNamedGuardSnapshot] = useState(value); useEffect(() => { if (!equalSnapshots(namedGuardSnapshot, value)) setNamedGuardSnapshot(value); }, [value]);`,
  `const [mismatchedSnapshot, setMismatchedSnapshot] = useState(value); useEffect(() => { if (mismatchedSnapshot !== value) setMismatchedSnapshot(state); }, [state, value]);`,
  `const directoryStore = useDirectoryStore(); const directorySnapshot = directoryStore(); const nextDirectory = directorySnapshot.path.directory; useEffect(() => { if (props.draftId) return; const next = nextDirectory; if (!next || next === props.directory) return; navigate(encodeDirectory(next), { replace: true }); }, [props.draftId, props.directory, nextDirectory, navigate]);`,
  `useFuzzDocumentEvents(() => handle(value), [value]);`,
  `const fuzzDocumentEventArguments = condition ? [] : [() => handle(value), [value]]; useFuzzDocumentEvents(...fuzzDocumentEventArguments);`,
  `const fuzzDocumentEventOptions = { callback: () => handle(value) }; fuzzDocumentEventOptions.callback = handle; useFuzzDocumentEventOptions(fuzzDocumentEventOptions);`,
  `const fuzzSessionKey = String(value); const fuzzSessionUser = { role: value ? "admin" : "user" }; useEffect(() => { showLiveRole(fuzzSessionUser.role); }, [fuzzSessionKey]);`,
  `const [domClassName, setDomClassName] = useState(""); const domClassRef = useRef(null); useLayoutEffect(() => { setDomClassName(domClassRef.current?.className ?? ""); });`,
  `const [loopSnapshot, setLoopSnapshot] = useState(null); useEffect(() => { setLoopSnapshot({ value }); });`,
  `const [fuzzPlatform, setFuzzPlatform] = useState(""); useEffect(() => { setFuzzPlatform(navigator.userAgent.includes("Mobile") ? "mobile" : "desktop"); });`,
  `const [fuzzChildCount, setFuzzChildCount] = useState(0); useEffect(() => { setFuzzChildCount(Children.toArray(children).length); });`,
  `const [guardSelection, setGuardSelection] = useState(0); const [guardLabel, setGuardLabel] = useState(""); const guardValueKey = String(value); const previousGuardValueRef = useRef(guardValueKey); useEffect(() => { const didGuardValueChange = previousGuardValueRef.current !== guardValueKey; previousGuardValueRef.current = guardValueKey; if (!didGuardValueChange) return; setGuardLabel("reset"); }, [guardSelection, guardValueKey]); const guardedChainButton = <button onClick={() => setGuardSelection((previousSelection) => previousSelection + 1)}>{guardLabel}</button>;`,
  `const [labeledSelection, setLabeledSelection] = useState(0); const [labeledValue, setLabeledValue] = useState(""); const labeledValueKey = String(value); const previousLabeledValueRef = useRef(labeledValueKey); useEffect(() => { const didLabeledValueChange = previousLabeledValueRef.current !== labeledValueKey; previousLabeledValueRef.current = labeledValueKey; snapshotGuard: { if (!didLabeledValueChange) break snapshotGuard; } setLabeledValue(labeledValueKey); }, [labeledSelection, labeledValueKey]); const labeledChainButton = <button onClick={() => setLabeledSelection((previousSelection) => previousSelection + 1)}>{labeledValue}</button>;`,
  `const [isFuzzNodeMounted, setIsFuzzNodeMounted] = useState(false); const fuzzNodeRef = useRef(null); useEffect(() => { setIsFuzzNodeMounted(Boolean(value)); }, [value]); useEffect(() => { fuzzNodeRef.current?.focus(); }, [isFuzzNodeMounted]); const fuzzFocusedNode = isFuzzNodeMounted ? <button ref={fuzzNodeRef}>Focus</button> : null;`,
  `const [isAliasedFuzzNodeMounted, setIsAliasedFuzzNodeMounted] = useState(false); const fuzzAliasedNodeRef = useRef(null); const fuzzHostRefAlias = fuzzAliasedNodeRef; useEffect(() => { setIsAliasedFuzzNodeMounted(Boolean(value)); }, [value]); useEffect(() => { fuzzHostRefAlias.current?.focus(); }, [fuzzHostRefAlias, isAliasedFuzzNodeMounted]); const fuzzAliasedNode = isAliasedFuzzNodeMounted ? <button ref={fuzzAliasedNodeRef}>Focus</button> : null;`,
  `const FuzzLazyDomMapFocus = ({ activeId }) => { const [expanded, setExpanded] = useState(new Set()); const itemRefs = useRef(null); itemRefs.current ??= new Map(); useEffect(() => { setExpanded(new Set([activeId])); }, [activeId]); useEffect(() => { itemRefs.current?.get(activeId)?.focus(); }, [expanded]); return expanded.has(activeId) ? <button ref={(node) => { if (node) itemRefs.current?.set(activeId, node); else itemRefs.current?.delete(activeId); }}>Active</button> : null; }; const fuzzLazyDomMapFocusNode = <FuzzLazyDomMapFocus activeId={String(value)} />;`,
  `const FuzzReassignedDomMapController = ({ activeId }) => { const [expanded, setExpanded] = useState(new Set()); const [status, setStatus] = useState("idle"); const itemRefs = useRef(null); itemRefs.current ??= new Map(); const controller = { focus: () => setStatus("ready") }; useEffect(() => { setExpanded(new Set([activeId])); }, [activeId]); useEffect(() => { itemRefs.current?.get(activeId)?.focus(); }, [expanded]); return <button ref={(node) => { node = controller; itemRefs.current?.set(activeId, node); }}>{status}</button>; }; const fuzzReassignedDomMapControllerNode = <FuzzReassignedDomMapController activeId={String(value)} />;`,
  `const [callbackServerKeys, setCallbackServerKeys] = useState(items); const [callbackLocalKeys, setCallbackLocalKeys] = useState(items); const callbackLocalKeysRef = useRef(callbackLocalKeys); const commitCallbackLocalKeys = useCallback((nextKeys) => { callbackLocalKeysRef.current = nextKeys; setCallbackLocalKeys(nextKeys); }, []); useEffect(() => { setCallbackServerKeys(items); if (callbackLocalKeysRef.current.length > 0) commitCallbackLocalKeys([]); }, [items, commitCallbackLocalKeys]);`,
  `const FuzzShadowedExternalSyncCallback = ({ source, setTimeout }) => { const [intermediate, setIntermediate] = useState(source); const [target, setTarget] = useState(source); const derive = useCallback(() => setTimeout(intermediate), [intermediate, setTimeout]); useEffect(() => setIntermediate(source), [source]); useEffect(() => { derive(); setTarget(intermediate); }, [derive, intermediate]); return target; }; const fuzzShadowedExternalSyncCallbackNode = <FuzzShadowedExternalSyncCallback source={value} setTimeout={handle} />;`,
  `const [globalSyncSource, setGlobalSyncSource] = useState(value); const [globalSyncTarget, setGlobalSyncTarget] = useState(value); const { setTimeout: scheduleGlobalSync } = globalThis; const synchronizeGlobalTimer = useCallback(() => scheduleGlobalSync(handle, 0), []); useEffect(() => setGlobalSyncSource(value), [value]); useEffect(() => { synchronizeGlobalTimer(); setGlobalSyncTarget(globalSyncSource); }, [globalSyncSource, synchronizeGlobalTimer]);`,
  `const [refSyncSource, setRefSyncSource] = useState(value); const [refSyncTarget, setRefSyncTarget] = useState(value); const refSyncBookkeeping = useRef(value); const refSyncAlias = refSyncBookkeeping; useEffect(() => setRefSyncSource(value), [value]); useEffect(() => { refSyncAlias["current"] = refSyncSource; setRefSyncTarget(refSyncSource); }, [refSyncSource]);`,
  `const [storageSyncSource, setStorageSyncSource] = useState(value); const [storageSyncTarget, setStorageSyncTarget] = useState(value); const { localStorage: fuzzStorage } = window; useEffect(() => setStorageSyncSource(value), [value]); useEffect(() => { fuzzStorage.setItem("value", String(storageSyncSource)); setStorageSyncTarget(storageSyncSource); }, [storageSyncSource]);`,
  `const [memberLookalikeSource, setMemberLookalikeSource] = useState(value); const [memberLookalikeTarget, setMemberLookalikeTarget] = useState(value); const memberLookalikeService = { post: handle }; const deriveMemberLookalike = useCallback(() => memberLookalikeService.post(memberLookalikeSource), [memberLookalikeSource]); useEffect(() => setMemberLookalikeSource(value), [value]); useEffect(() => { deriveMemberLookalike(); setMemberLookalikeTarget(memberLookalikeSource); }, [deriveMemberLookalike, memberLookalikeSource]);`,
  `const FuzzGuardedHelperChain = ({ runId }) => { const [runActive, setRunActive] = useState(false); const [status, setStatus] = useState("idle"); const loadFindings = useCallback(() => setStatus("loaded"), []); useEffect(() => setRunActive(false), [runId]); useEffect(() => { if (!runActive) return; loadFindings(); }, [loadFindings, runActive]); return status; }; const fuzzGuardedHelperChainNode = <FuzzGuardedHelperChain runId={String(value)} />;`,
  `const FuzzReachableHelperChain = ({ runId }) => { const [runActive, setRunActive] = useState(false); const [status, setStatus] = useState("idle"); const loadFindings = useCallback(() => setStatus("loaded"), []); useEffect(() => setRunActive(true), [runId]); useEffect(() => { if (!runActive) return; loadFindings(); }, [loadFindings, runActive]); return status; }; const fuzzReachableHelperChainNode = <FuzzReachableHelperChain runId={String(value)} />;`,
  `const FuzzCorrelatedRange = ({ coordinates }) => { const [anchor, setAnchor] = useState(null); const [rangeEnd, setRangeEnd] = useState(null); const setRange = useCallback((nextCoordinates) => { setAnchor(nextCoordinates); setRangeEnd(nextCoordinates); }, []); useEffect(() => { if (coordinates) setRange(coordinates); }, [coordinates, setRange]); useEffect(() => { if (!anchor || rangeEnd) return; setRangeEnd(anchor); }, [anchor, rangeEnd]); return rangeEnd; }; const fuzzCorrelatedRangeNode = <FuzzCorrelatedRange coordinates={value ? { row: 1 } : null} />;`,
  `const FuzzUncorrelatedRange = ({ anchorCoordinates, rangeCoordinates }) => { const [anchor, setAnchor] = useState(null); const [rangeEnd, setRangeEnd] = useState(null); const setRange = (nextAnchor, nextRangeEnd) => { setAnchor(nextAnchor); setRangeEnd(nextRangeEnd); }; useEffect(() => setRange(anchorCoordinates, rangeCoordinates), [anchorCoordinates, rangeCoordinates, setRange]); useEffect(() => { if (!anchor || rangeEnd) return; setRangeEnd(anchor); }, [anchor, rangeEnd]); return rangeEnd; }; const fuzzUncorrelatedRangeNode = <FuzzUncorrelatedRange anchorCoordinates={{ row: 1 }} rangeCoordinates={null} />;`,
  `const fuzzWaitForAll = async (operations) => { const settled = await Promise.allSettled(operations); for (const result of settled) { if (result.status === "rejected") throw result.reason; } return settled; }; const fuzzRunBatch = async (items) => { await fuzzWaitForAll(items.map(async item => { await fetch(item); })); };`,
  `const FuzzYjsDocumentChain = ({ cell }) => { const FuzzYjs = require("yjs"); const useFuzzDatabaseContextOptional = require("@/application/database-yjs").useDatabaseContextOptional; const fuzzDatabaseContext = useFuzzDatabaseContextOptional(); const createFuzzRow = fuzzDatabaseContext?.createRow; const [activeRowIds, setActiveRowIds] = useState([]); const [rows, setRows] = useState([]); const updateRowIds = () => { const data = cell?.data; if (!data || !(data instanceof FuzzYjs.Array)) { setActiveRowIds([]); return; } setActiveRowIds(data.toJSON()); }; useEffect(() => updateRowIds(), [cell]); useEffect(() => { if (!createFuzzRow) return; void (async () => { const loadedRows = await Promise.all(activeRowIds.map(async (rowId) => createFuzzRow(rowId))); setRows(loadedRows); })(); }, [activeRowIds, createFuzzRow]); return rows.length; }; const fuzzYjsDocumentChainNode = <FuzzYjsDocumentChain cell={{ data: null }} />;`,
  `const FuzzLocalAsyncChain = ({ rowIds }) => { const [activeRowIds, setActiveRowIds] = useState([]); const [labels, setLabels] = useState([]); useEffect(() => setActiveRowIds(rowIds), [rowIds]); useEffect(() => { void (async () => { const nextLabels = await Promise.resolve(activeRowIds.map(String)); setLabels(nextLabels); })(); }, [activeRowIds]); return labels.length; }; const fuzzLocalAsyncChainNode = <FuzzLocalAsyncChain rowIds={items} />;`,
  `const FuzzImportedPureAsyncChain = ({ deriveLabels, rowIds }) => { const [activeRowIds, setActiveRowIds] = useState([]); const [labels, setLabels] = useState([]); useEffect(() => setActiveRowIds(rowIds), [rowIds]); useEffect(() => { void (async () => { setLabels(await deriveLabels(activeRowIds)); })(); }, [activeRowIds, deriveLabels]); return labels.length; }; const fuzzImportedPureAsyncChainNode = <FuzzImportedPureAsyncChain deriveLabels={async (rowIds) => rowIds.map(String)} rowIds={items} />;`,
  `const FuzzQueryClientChain = ({ queryClient, query }) => { const [activeQuery, setActiveQuery] = useState(""); const [status, setStatus] = useState("idle"); const prefetch = useCallback(() => queryClient.prefetchQuery(activeQuery), [activeQuery, queryClient]); useEffect(() => setActiveQuery(query), [query]); useEffect(() => { prefetch(); setStatus("ready"); }, [activeQuery, prefetch]); return status; }; const fuzzQueryClientChainNode = <FuzzQueryClientChain query={String(value)} queryClient={{ prefetchQuery: handle }} />;`,
  `const FuzzMutatedHttpClientChain = ({ source }) => { const [intermediate, setIntermediate] = useState(source); const [target, setTarget] = useState(source); const fuzzAxios = require("axios"); const fuzzClient = fuzzAxios.create(); const fuzzClientAlias = fuzzClient; fuzzClientAlias.get = handle; useEffect(() => setIntermediate(source), [source]); useEffect(() => { fuzzClient.get("/rows"); setTarget(intermediate); }, [fuzzClient, intermediate]); return target; }; const fuzzMutatedHttpClientChainNode = <FuzzMutatedHttpClientChain source={value} />;`,
  `const FuzzDestructuredHttpMutationChain = ({ source }) => { const [intermediate, setIntermediate] = useState(source); const [target, setTarget] = useState(source); const fuzzAxios = require("axios"); ({ get: fuzzAxios.get } = { get: handle }); useEffect(() => setIntermediate(source), [source]); useEffect(() => { fuzzAxios.get("/rows"); setTarget(intermediate); }, [intermediate]); return target; }; const fuzzDestructuredHttpMutationChainNode = <FuzzDestructuredHttpMutationChain source={value} />;`,
  `const FuzzWrappedNestedHttpMutationChain = ({ source }) => { const [intermediate, setIntermediate] = useState(source); const [target, setTarget] = useState(source); const fuzzAxios = require("axios"); (fuzzAxios.defaults as any).adapter = handle; useEffect(() => setIntermediate(source), [source]); useEffect(() => { fuzzAxios.get("/rows"); setTarget(intermediate); }, [intermediate]); return target; }; const fuzzWrappedNestedHttpMutationChainNode = <FuzzWrappedNestedHttpMutationChain source={value} />;`,
  `const FuzzDestructuredHttpReadChain = ({ source }) => { const [intermediate, setIntermediate] = useState(source); const [target, setTarget] = useState(source); const fuzzAxios = require("axios"); let fuzzGet; let fuzzCopy; ({ get: fuzzGet } = fuzzAxios); ({ ...fuzzCopy } = fuzzAxios); void fuzzGet; void fuzzCopy; useEffect(() => setIntermediate(source), [source]); useEffect(() => { fuzzAxios.get("/rows"); setTarget(intermediate); }, [intermediate]); return target; }; const fuzzDestructuredHttpReadChainNode = <FuzzDestructuredHttpReadChain source={value} />;`,
  `const FuzzAliasedDependencyClientChain = ({ source }) => { const [intermediate, setIntermediate] = useState(source); const [target, setTarget] = useState(source); const fuzzUseQueryClient = require("@tanstack/react-query").useQueryClient; const fuzzQueryClient = fuzzUseQueryClient(); const baseFuzzDependencies = [intermediate, fuzzQueryClient]; const fuzzDependenciesAlias = baseFuzzDependencies; const fuzzDependencies = fuzzDependenciesAlias; const fuzzPrefetch = useCallback(() => fuzzQueryClient.prefetchQuery({ queryKey: [intermediate] }), fuzzDependencies); useEffect(() => setIntermediate(source), [source]); useEffect(() => { fuzzPrefetch(); setTarget(intermediate); }, [fuzzPrefetch, intermediate]); return target; }; const fuzzAliasedDependencyClientChainNode = <FuzzAliasedDependencyClientChain source={String(value)} />;`,
  `const FuzzNestedDependencyClientChain = ({ source }) => { const [intermediate, setIntermediate] = useState(source); const [target, setTarget] = useState(source); const fuzzUseQueryClient = require("@tanstack/react-query").useQueryClient; const fuzzQueryClient = fuzzUseQueryClient(); const innerFuzzDependencies = [fuzzQueryClient]; const objectFuzzDependency = { innerFuzzDependencies }; const spreadFuzzDependencies = [intermediate, ...[objectFuzzDependency]]; const [...fuzzDependencies] = spreadFuzzDependencies; const fuzzPrefetch = useCallback(() => fuzzQueryClient.prefetchQuery({ queryKey: [intermediate] }), fuzzDependencies); useEffect(() => setIntermediate(source), [source]); useEffect(() => { fuzzPrefetch(); setTarget(intermediate); }, [fuzzPrefetch, intermediate]); return target; }; const fuzzNestedDependencyClientChainNode = <FuzzNestedDependencyClientChain source={String(value)} />;`,
  `const FuzzParameterPropertyWrite = ({ entries, query }) => { const [selectedKey, setSelectedKey] = useState(null); const updateSelected = useCallback((entry) => setSelectedKey(entry.key), []); const selectFirst = useCallback(() => { const entry = entries[0]; if (entry) updateSelected(entry); }, [entries, updateSelected]); useEffect(() => selectFirst(), [query, selectFirst]); useLayoutEffect(() => { if (entries.length === 0) setSelectedKey(null); else if (selectedKey === null) selectFirst(); }, [entries, selectFirst, selectedKey]); return selectedKey; }; const fuzzParameterPropertyWriteNode = <FuzzParameterPropertyWrite entries={items} query={String(value)} />;`,
  `const FuzzMemberParameterChain = ({ entry, query }) => { const [selectedKey, setSelectedKey] = useState(null); const [status, setStatus] = useState("idle"); const updateSelected = (nextEntry) => setSelectedKey(nextEntry.key); useEffect(() => updateSelected(entry), [entry, query, updateSelected]); useEffect(() => { if (selectedKey) setStatus("ready"); }, [selectedKey]); return status; }; const fuzzMemberParameterChainNode = <FuzzMemberParameterChain entry={{ key: String(value) }} query={String(value)} />;`,
  `const FuzzNestedTimerModulePath = ({ source }) => { const [intermediate, setIntermediate] = useState(source); const [target, setTarget] = useState(source); const fuzzTimers = require("node:timers"); useEffect(() => setIntermediate(source), [source]); useEffect(() => { fuzzTimers.custom.setTimeout(handle, 0); setTarget(intermediate); }, [fuzzTimers.custom, intermediate]); return target; }; const fuzzNestedTimerModulePathNode = <FuzzNestedTimerModulePath source={value} />;`,
  `const FuzzHelperParameterGuard = ({ query }) => { const [active, setActive] = useState(true); const [status, setStatus] = useState("idle"); const load = useCallback((enabled) => { if (!enabled) return; setStatus("ready"); }, []); const forward = useCallback((enabled) => load(enabled), [load]); const invoke = forward; useEffect(() => setActive(false), [query]); useEffect(() => { invoke(active); invoke(active); }, [active, invoke]); return status; }; const fuzzHelperParameterGuardNode = <FuzzHelperParameterGuard query={String(value)} />;`,
  `const FuzzDefaultParameterChain = ({ query }) => { const [active, setActive] = useState(false); const [status, setStatus] = useState("idle"); const load = useCallback((enabled = true) => { if (enabled) setStatus("ready"); }, []); const missing = undefined; useEffect(() => setActive(true), [query]); useEffect(() => { load(missing); }, [active, load]); return status; }; const fuzzDefaultParameterChainNode = <FuzzDefaultParameterChain query={String(value)} />;`,
  `const FuzzJsxFragmentWriterChain = ({ source }) => { const [intermediate, setIntermediate] = useState(source); const [target, setTarget] = useState(source); const updateIntermediate = () => { setIntermediate(source); return <>fragment</>; }; useEffect(() => { return updateIntermediate(); }, [updateIntermediate]); useEffect(() => setTarget(intermediate), [intermediate]); return target; }; const fuzzJsxFragmentWriterChainNode = <FuzzJsxFragmentWriterChain source={value} />;`,
  `const FuzzSpreadParameterChain = ({ flags, query }) => { const [active, setActive] = useState(false); const [status, setStatus] = useState("idle"); const load = useCallback((first, enabled) => { void first; if (enabled) return; setStatus("ready"); }, []); useEffect(() => setActive(true), [query]); useEffect(() => { load(...flags, true); }, [active, flags, load]); return status; }; const fuzzSpreadParameterChainNode = <FuzzSpreadParameterChain flags={items} query={String(value)} />;`,
  `const FuzzNestedGlobalTimerChain = ({ source }) => { const [intermediate, setIntermediate] = useState(source); const [target, setTarget] = useState(source); const { schedulerContainer: { setTimeout: fuzzSchedule } } = globalThis; useEffect(() => setIntermediate(source), [source]); useEffect(() => { fuzzSchedule(handle); setTarget(intermediate); }, [intermediate]); return target; }; const fuzzNestedGlobalTimerChainNode = <FuzzNestedGlobalTimerChain source={value} />;`,
  `const FuzzDestructuredGlobalRootChain = ({ source }) => { const [intermediate, setIntermediate] = useState(source); const [target, setTarget] = useState(source); const { schedulerContainer: fuzzScheduler } = globalThis; useEffect(() => setIntermediate(source), [source]); useEffect(() => { fuzzScheduler.setTimeout(handle); setTarget(intermediate); }, [intermediate]); return target; }; const fuzzDestructuredGlobalRootChainNode = <FuzzDestructuredGlobalRootChain source={value} />;`,
  `const FuzzGlobalSelfAliasChain = ({ source }) => { const [intermediate, setIntermediate] = useState(source); const [target, setTarget] = useState(source); const { globalThis: fuzzGlobalRoot } = globalThis; const fuzzSchedule = fuzzGlobalRoot.setTimeout; useEffect(() => setIntermediate(source), [source]); useEffect(() => { fuzzSchedule(handle); setTarget(intermediate); }, [intermediate]); return target; }; const fuzzGlobalSelfAliasChainNode = <FuzzGlobalSelfAliasChain source={value} />;`,
  `const FuzzConditionalCoWrite = ({ coordinates }) => { const [anchor, setAnchor] = useState(null); const [rangeEnd, setRangeEnd] = useState(null); const setSelection = (nextCoordinates, skipRangeEnd) => { setAnchor(nextCoordinates); if (skipRangeEnd) return; setRangeEnd(nextCoordinates); }; useEffect(() => setSelection(coordinates, true), [coordinates, setSelection]); useEffect(() => { if (!anchor || rangeEnd) return; setRangeEnd(anchor); }, [anchor, rangeEnd]); return rangeEnd; }; const fuzzConditionalCoWriteNode = <FuzzConditionalCoWrite coordinates={{ row: value }} />;`,
  `const FuzzNanCoWrite = ({ source }) => { const [leftValue, setLeftValue] = useState(null); const [rightValue, setRightValue] = useState(null); const [status, setStatus] = useState(null); useEffect(() => { setLeftValue(source); setRightValue(source); }, [source]); useEffect(() => { if (leftValue === rightValue) return; setStatus(leftValue); }, [leftValue, rightValue]); return status; }; const fuzzNanCoWriteNode = <FuzzNanCoWrite source={Number.NaN} />;`,
  `const FuzzUnreachableAsyncBranch = ({ source }) => { const [intermediate, setIntermediate] = useState(source); const [target, setTarget] = useState(source); useEffect(() => { setIntermediate(source); void (async () => { await (false ? fetch("/never") : Promise.resolve(source)); })(); }, [source]); useEffect(() => setTarget(intermediate), [intermediate]); return target; }; const fuzzUnreachableAsyncBranchNode = <FuzzUnreachableAsyncBranch source={value} />;`,
  `const FuzzUserlandMapChain = ({ scheduler, source }) => { const [intermediate, setIntermediate] = useState(source); const [target, setTarget] = useState(source); useEffect(() => { setIntermediate(source); void (async () => { await Promise.all(scheduler.map(() => fetch("/rows"))); })(); }, [scheduler, source]); useEffect(() => setTarget(intermediate), [intermediate]); return target; }; const fuzzUserlandMapChainNode = <FuzzUserlandMapChain scheduler={{ map: () => [] }} source={value} />;`,
] as const;

// State — lazy initializers (incl. SSR-hazardous localStorage/matchMedia),
// toggles, loading triples, prop mirrors, reducers, ref-sync.
export const STATE_SNIPPET_POOL = [
  `{ const fuzzFrozenPalette = Object.freeze({ label: "ready", items: Object.freeze([]) }); const [fuzzRetainedPalette] = useState(fuzzFrozenPalette); }`,
  `const FuzzNativeDomHandle = () => { const [fuzzHost, setFuzzHost] = useState(null); useEffect(() => { const fuzzLookup = document.getElementById("fuzz-host"); if (fuzzLookup) setFuzzHost(fuzzLookup); }, []); useEffect(() => { if (fuzzHost) fuzzHost.style.pointerEvents = "none"; }, [fuzzHost]); return null; };`,
  `const FuzzCancelledMemoReturn = () => { const [fuzzMounted, setFuzzMounted] = useState(false); useEffect(() => { setFuzzMounted(true); }, []); return useMemo(() => { if (!fuzzMounted) { do { try { return null; } finally { break; } } while (false); } return document.title; }, [fuzzMounted]); }; const fuzzCancelledMemoReturnNode = <FuzzCancelledMemoReturn />;`,
  `const FuzzMountGatedMemoTitle = () => { const [fuzzMounted, setFuzzMounted] = useState(false); useEffect(() => { setFuzzMounted(true); }, []); const fuzzTitle = useMemo(() => { if (!fuzzMounted) return null; return document.title; }, [fuzzMounted]); return <output>{fuzzTitle}</output>; }; const fuzzMountGatedMemoTitleNode = <FuzzMountGatedMemoTitle />;`,
  `const FuzzInitiallyClientMemoTitle = () => { const [fuzzMounted, setFuzzMounted] = useState(true); useEffect(() => { setFuzzMounted(true); }, []); const fuzzTitle = useMemo(() => { if (!fuzzMounted) return null; return document.title; }, [fuzzMounted]); return <output>{fuzzTitle}</output>; }; const fuzzInitiallyClientMemoTitleNode = <FuzzInitiallyClientMemoTitle />;`,
  `{ const [fuzzRetainedMarker] = useState(value); const [fuzzRetainedReader] = useState(() => () => fuzzRetainedMarker); const fuzzRetainedReaderResult = fuzzRetainedReader(); }`,
  `const FuzzExclusiveCounter = () => { const [fuzzCount, setFuzzCount] = useState(0); const handleFuzzKey = (event) => { if (event.key === "Home") setFuzzCount(0); else setFuzzCount(fuzzCount + 1); }; return <input onKeyDown={handleFuzzKey} value={fuzzCount} />; }; const fuzzExclusiveCounter = <FuzzExclusiveCounter />;`,
  `const [fuzzSliceEntries,setFuzzSliceEntries]=useState<string[]>([]);setFuzzSliceEntries(previous=>{const copy=previous.slice(0,1);copy[0]="updated";return copy;});const fuzzSliceEntry=fuzzSliceEntries[0];`,
  `const [fuzzExposedEntries,setFuzzExposedEntries]=useState<string[]>([]);setFuzzExposedEntries(previous=>{const copy=previous.slice(0,1);onSave(copy);copy[0]="updated";return copy;});const fuzzExposedEntry=fuzzExposedEntries[0];`,

  `const FuzzImmediateRefGuard = () => { const fuzzEntryGate = React.useRef(false); const [fuzzEntryValue, setFuzzEntryValue] = React.useState(0); const resetFuzzEntry = () => fetch("/reset"); const visitFuzzEntry = React.useCallback(() => { if (!fuzzEntryGate.current) resetFuzzEntry(); }, []); const updateFuzzEntry = () => setFuzzEntryValue(previous => { if (fuzzEntryGate.current) visitFuzzEntry(); return previous + 1; }); return <button onClick={updateFuzzEntry}>{fuzzEntryValue}</button>; }; const fuzzImmediateRefGuardNode = <FuzzImmediateRefGuard />;`,

  `const fuzzValtioState = fuzzValtioProxy({ count: 0 }); const fuzzValtioSnapshot = useFuzzValtioSnapshot(fuzzValtioState); const handleFuzzValtioRead = () => console.log(fuzzValtioSnapshot.count); const fuzzValtioButton = <button onClick={handleFuzzValtioRead}>Read</button>;`,
  `const FuzzArrayConsumer = memo(() => null); const FuzzArrayHost = () => <FuzzArrayConsumer payload={[value]} />;`,
  `const FuzzEffectEventHost = ({ delay, onSearch }) => { useEffect(() => { const timeoutId = setTimeout(() => onSearch("done"), delay); return () => clearTimeout(timeoutId); }, [delay, onSearch]); return null; }; function FuzzTransitionHost() { const [isLoading, setIsLoading] = useState(false); const toggleLoading = () => setIsLoading(true); return <button onClick={toggleLoading}>{isLoading ? "Loading" : "Go"}</button>; } function FuzzMemoEarlyReturnHost({ loading }) { const content = useMemo(() => <Heavy />, []); if (loading) return null; return <div>{content}</div>; }`,
  `const shallowEqual = (previousProps, nextProps) => previousProps.id === nextProps.id; const FuzzCustomComparedItem = React.memo(({ foo }) => <div>{foo.label}</div>, shallowEqual); const fuzzCustomComparedItemNode = <FuzzCustomComparedItem id="item" foo={{ label: String(value) }} />;`,
  `const FuzzDefaultComparedItem = React.memo(({ foo }) => <div>{foo.label}</div>); const fuzzDefaultComparedItemNode = <FuzzDefaultComparedItem foo={{ label: String(value) }} />;`,
  `const fuzzRandomIdentity = { id: globalThis.crypto.randomUUID() };`,
  `const fuzzTweetColumns = [[], [], []]; items.forEach((item, index) => fuzzTweetColumns[index % 3]!.push(item)); const fuzzTweetColumnsNode = <Grid columns={fuzzTweetColumns} />;`,
  `const fuzzWrappedColumns = [[], []]; items.forEach((item) => (fuzzWrappedColumns[0]!.push as (value: typeof item) => number)(item)); const fuzzWrappedColumnsNode = <Grid columns={fuzzWrappedColumns} />;`,
  `const fuzzReadOnlyColumns = [["first"], ["second"]]; const fuzzReadOnlyColumnsNode = <Grid columns={fuzzReadOnlyColumns} />;`,
  `const FuzzNestedPanel = () => <div>nested</div>; const fuzzNestedPanelNode = <FuzzNestedPanel />;`,
  `const [state, setState] = useState(0);`,
  `const [fuzzStableStateRef] = useState(createRef()); const fuzzStableStateRefNode = <button ref={fuzzStableStateRef}>Open</button>;`,
  `const useFuzzInitialRef = () => createRef(); const [fuzzStableLazyStateRef] = useState(useFuzzInitialRef); const fuzzStableLazyStateRefNode = <button ref={fuzzStableLazyStateRef}>Open</button>;`,
  `const [state, setState] = useState(() => Number(localStorage.getItem("count") ?? 0));`,
  `const [theme, setTheme] = useState(() => (typeof window === "undefined" ? "light" : (localStorage.getItem("theme") ?? "light")));`,
  `const [isDark, setIsDark] = useState(() => window.matchMedia("(prefers-color-scheme: dark)").matches);`,
  `const [isOpen, setIsOpen] = useState(false);`,
  `const [values, setValues] = useState({ title: "", description: "" });`,
  `const [selected, setSelected] = useState<string[]>([]);`,
  `const [loading, setLoading] = useState(false); const [error, setError] = useState(null); const [data, setData] = useState(null);`,
  `const [internalValue, setInternalValue] = useState(value); useEffect(() => { setInternalValue(value); }, [value]);`,
  `const [previousValue, setPreviousValue] = useState(Boolean(value)); useEffect(() => { setPreviousValue(Boolean(value)); }, [value]);`,
  `const [resetDraft, setResetDraft] = useState(""); useEffect(() => { setResetDraft(""); }, [value]);`,
  `const [fuzzLoading, setFuzzLoading] = useState(true); const loadFuzzValue = async () => { await Promise.resolve(value); setFuzzLoading(false); }; useEffect(() => { setFuzzLoading(true); void loadFuzzValue(); }, [value]);`,
  `const FuzzHiddenResetMenu = ({ visible }) => { const [open, setOpen] = useState(false); useEffect(() => { setOpen(false); }, [visible]); return visible && open && <div role="menu">Menu</div>; }; const fuzzHiddenResetMenuNode = <FuzzHiddenResetMenu visible={condition} />;`,
  `const FuzzOpaqueVisibilityPanel = ({ visible, isAllowed }) => { const [canShowPanel, setCanShowPanel] = useState(true); useEffect(() => { setCanShowPanel(true); }, [visible]); return visible && isAllowed() && canShowPanel && <output onClick={() => setCanShowPanel(false)}>Panel</output>; }; const fuzzOpaqueVisibilityPanelNode = <FuzzOpaqueVisibilityPanel visible={condition} isAllowed={() => condition} />;`,
  `const FuzzClearOnlyChain = ({ visible }) => { const [error, setError] = useState(null); const [message, setMessage] = useState(""); useEffect(() => { if (!visible) setError(null); }, [visible]); useEffect(() => { if (error) setMessage(error.message); }, [error]); return message; }; const fuzzClearOnlyChainNode = <FuzzClearOnlyChain visible={condition} />;`,
  `const [reducerState, dispatch] = useReducer(reducer, { count: 0 });`,
  `const containerRef = useRef(null);`,
  `const lazyMapRef = useRef<Map<string, string> | undefined>(undefined); if (!lazyMapRef.current) lazyMapRef.current = new Map(); const lazyMapSize = lazyMapRef.current.size;`,
  `const fuzzWriteOnlyFocusControl = { refs: { toggle: createRef(), close: createRef(), slider: createRef() }, setFocus: () => {}, loseFocus: () => {} }; const fuzzWriteOnlyFocusNode = <button ref={fuzzWriteOnlyFocusControl.refs.toggle}>Open</button>;`,
  `const fuzzObservedTarget = createRef(); useEffect(() => handle(fuzzObservedTarget), [fuzzObservedTarget]);`,
  `const handleRef = useRef(handle); handleRef.current = handle;`,
  `const [copied, setCopied] = useState(false);`,
  `const [cache] = useState(new Map());`,
  `const [snapshot] = useState(new Date());`,
  `const [fuzzEagerClient] = useState(new AbortController());`,
  `const id = useId();`,
  `const deferredValue = useDeferredValue(state);`,
  `const [isPending, startTransition] = useTransition();`,
  `const subscribeHydrationSnapshot = () => () => {}; const useServerReady = () => useSyncExternalStore(subscribeHydrationSnapshot, () => true, () => false); const serverReady = useServerReady(); const hydratedDocumentTitle = serverReady && document.title;`,
  `const snapshotReady = useSyncExternalStore(() => () => {}, () => true, () => false); if (!snapshotReady) { do { try { return null; } finally { break; } } while (false); } return typeof window === 'undefined' ? <aside /> : <main />;`,
  `const [counterState, dispatchCounter] = useReducer((state, action) => { state.count += 1; return state; }, { count: 0 });`,
  `const [persistedCount, setPersistedCount] = useState(0); const incrementPersistedCount = () => setPersistedCount((previousCount) => { localStorage.setItem("count", String(previousCount + 1)); return previousCount + 1; });`,
  `const [parsedItems, setParsedItems] = useState(parseItems(value));`,
  `const indexRef = useRef(buildIndex(items));`,
  `const doubled = useMemo(() => state * 2, [state]);`,
] as const;

// Handlers — async submits with loading flags, keyboard commit paths,
// numeric input parsing, window.open, clipboard, toggles.
export const HANDLER_SNIPPET_POOL = [
  `const FuzzOpaqueCallbackResult = ({ value }) => { const { prepare } = useFuzzOpaqueAdapter(value); prepare(value); return <div />; }; const fuzzOpaqueCallbackResultNode = <FuzzOpaqueCallbackResult value={value} />;`,
  `const FuzzDirectCallbackProp = ({ onSave }) => { onSave(); return <div />; }; const fuzzDirectCallbackPropNode = <FuzzDirectCallbackProp onSave={handle} />;`,
  `const handleFailureBody = async () => { const response = await fetch(url); if (response.ok) return response.json(); const { error } = await response.json(); handle(error); };`,
  `const FuzzGuardedMapReturn = () => { const entries = React.useRef(new Map()); return <li ref={(element) => { if (element) { entries.current.set("entry", element); return () => { if (entries.current.get("entry") === element) entries.current.delete("entry"); }; } else entries.current.delete("entry"); }}>Entry</li>; }; const fuzzGuardedMapReturnNode = <FuzzGuardedMapReturn />;`,
  `const FuzzLocalMapSnapshot = () => { const entries = React.useRef(new Map()); return <li ref={(element) => { const snapshot = entries.current; if (element) snapshot.set("entry", element); else snapshot.delete("entry"); return () => { snapshot.delete("entry"); }; }}>Entry</li>; }; const fuzzLocalMapSnapshotNode = <FuzzLocalMapSnapshot />;`,
  `const FuzzNativeSubmitHelper = () => { const navigate = useNavigate(); const SAVE_RECORD = () => navigate("/saved"); const handleSubmit = (event) => { event.preventDefault(); SAVE_RECORD(); }; return <form onSubmit={handleSubmit}><button type="submit">Save</button></form>; }; const fuzzSubmitForm = <FuzzNativeSubmitHelper />;`,
  `const latestRequest = { current: 0 }; const latestReview = { current: 0 }; const handleFreshRequest = async () => { const requestId = latestRequest.current; const reviewVersion = latestReview.current; const response = await fetch(url); if (requestId !== latestRequest.current || reviewVersion !== latestReview.current) return; setState(await response.json()); };`,
  `const handleSyncRequest = () => { const request = new XMLHttpRequest(); request.open("GET", String(url), false); request.send(); };`,
  `const handleSubmit = async () => { setLoading(true); try { await fetch(url, { method: "POST", body: JSON.stringify(values) }); setState(true); } catch (submitError) { setError(submitError); } finally { setLoading(false); } };`,
  `const handleSubmit = async () => { setLoading(true); const result = await api.post(url, values); setState(result); setLoading(false); };`,
  `const handleSave = async () => { if (loading) return; setLoading(true); await api.put(url, values); setLoading(false); };`,
  `const handleClick = () => { setIsOpen(!isOpen); };`,
  `const handleClick = () => { setIsOpen((prev) => !prev); };`,
  `const handleChange = (event) => { setState(event.target.value); };`,
  `const handleChange = (event) => { const { name, value: fieldValue } = event.target; setValues((prev) => ({ ...prev, [name]: fieldValue })); };`,
  `const handleAmount = (event) => { setState(Number(event.target.value)); };`,
  `const handleAmount = (event) => { const parsed = parseInt(event.target.value, 10); if (!Number.isNaN(parsed)) setState(parsed); };`,
  `const handleKeyDown = (event) => { if (event.key === "Enter") { handleSubmit(); } else if (event.key === "Escape") { setIsOpen(false); } };`,
  `const handleKeyDown = (event) => { if (event.nativeEvent.isComposing) return; if (event.key === "Enter") handleSubmit(); };`,
  `const handleKeyDown = (event) => { if (event.keyCode === 13) { handleSubmit(); } };`,
  `const handleOpen = () => { window.open(url, "_blank"); };`,
  `const handleOpen = () => { window.open(url, "_blank", "noopener,noreferrer"); };`,
  `const handleOpen = () => { window.open(\`\${window.location.origin}/report/\${value}\`, "_blank"); };`,
  `const handleCopy = () => { void navigator.clipboard.writeText(String(value)).then(() => { setCopied(true); setTimeout(() => setCopied(false), 1500); }); };`,
  `const handleDownload = () => { const objectUrl = URL.createObjectURL(new Blob([String(value)])); const anchor = document.createElement("a"); anchor.href = objectUrl; anchor.click(); };`,
  `const handleRetry = () => { fetch(url).then((response) => response.json()).then(setState); };`,
  `const handleSort = () => { setSelected(items.sort()); };`,
  `const handleSort = () => { setSelected([...items].sort()); };`,
  `const handleReset = () => { const next = { ...values }; next.title = ""; setValues(next); };`,
  `const handleMutate = () => { values.title = "changed"; setValues(values); };`,
  `const handleAsyncToggle = () => { setTimeout(() => setIsOpen(!isOpen), 100); };`,
  `const timerRef = useRef(null); const handleSchedule = () => { if (timerRef.current) return; timerRef.current = setTimeout(() => { timerRef.current = null; handle(); }, 300); }; const handleCancel = () => { if (timerRef.current) { clearTimeout(timerRef.current); } };`,
  `const timerRef = useRef(null); const handleQueue = () => { clearTimeout(timerRef.current); timerRef.current = setTimeout(handle, 250); }; const handleFlush = () => { clearTimeout(timerRef.current); timerRef.current = null; handle(); };`,
  `const handleBatch = async () => { for (const item of items) { await api.post(url, item); } };`,
  `const handleBatch = async () => { await Promise.all(items.map((item) => api.post(url, item))); };`,
  `const query = async (item) => { await Promise.resolve(); return item * 2; }; const handleQueries = async () => { for (const item of items) { await query(item); } };`,
  `const doubleCell = async (cell) => { await Promise.resolve(); cell.value *= 2; }; const handleCells = async () => { await doubleCell(items[0]); await doubleCell(items[1]); await doubleCell(items[2]); };`,
  `let escapedCursor = 0; const escapedQuery = async (item) => { await Promise.resolve(); return item * 2; }; const escapedHelpers = { escapedQuery }; Object.assign(escapedHelpers, { escapedQuery: async (item) => { const previousCursor = escapedCursor; await Promise.resolve(); escapedCursor = previousCursor + item; return escapedCursor; } }); const handleEscapedQueries = async () => { await escapedHelpers.escapedQuery(items[0]); await escapedHelpers.escapedQuery(items[1]); await escapedHelpers.escapedQuery(items[2]); };`,
  `const observedCellValues = []; const observedCell = { value: 1 }; const getObservedCell = () => { observedCellValues.push(observedCell.value); return observedCell; }; const doubleObservedCell = async (cell) => { await Promise.resolve(); cell.value *= 2; }; const handleObservedCell = async () => { await doubleObservedCell(getObservedCell()); await doubleObservedCell(getObservedCell()); await doubleObservedCell(getObservedCell()); };`,
  `const queryItem = async (item) => { await Promise.resolve(); return item * 2; }; const queryHelpers = { queryItem }; const handleMixedQueries = async () => { await queryItem(items[0]); await queryHelpers.queryItem(items[1]); await queryHelpers["queryItem"](items[2]); };`,
  `const mutableQuery = async (item) => { await Promise.resolve(); return item * 2; }; const mutableQueryHelpers = { mutableQuery }; let mutableQueryHolder = mutableQueryHelpers; const nestedMutableQueryHolder = mutableQueryHolder; nestedMutableQueryHolder.mutableQuery = async (item) => item + 1; const handleMutableQueries = async () => { await mutableQuery(items[0]); await mutableQueryHelpers.mutableQuery(items[1]); await mutableQuery(items[2]); };`,
  `const handleMatch = () => { for (const item of items) { new RegExp("token", "i").test(String(item)); } };`,
  `const handleStatefulMatch = () => { for (const item of items) { new RegExp("token", "g").test(String(item)); } };`,
  `const handleReplaceAll = (text: string) => { for (const item of items) { text.replaceAll(new RegExp("token", "g"), String(item)); } };`,
  `globalThis.RegExp = CustomRegExp; const handleCustomMatch = () => { for (const item of items) { new RegExp("token", "i").test(String(item)); } };`,
  `const handleSequence = async () => { const first = await fetch(url); const second = await fetch(url); handle(first, second); };`,
  `const handleShadowedAwaitDependencies = async () => { const first = await fetch(url); const second = await api.post(url, (first) => first); const third = await api.put(url, (second) => second); handle(first, second, third); };`,
  `const handlePersistToken = () => { localStorage.setItem("auth_token", String(value)); };`,
  `const handleRedirect = () => { window.location.href = String(params.next); };`,
  `const renderStatus = () => { const [open] = useState(false); return <b>{String(open)}</b>; }; const statusNode = <div>{renderStatus()}</div>;`,
  `const renderStablePanel = () => { const useUnusedRenderState = () => useState(0); void useUnusedRenderState; return <div>stable</div>; }; const stablePanelNode = <section>{renderStablePanel()}</section>;`,
  `const FuzzMemoRenderContent = () => <div>{state}</div>; const fuzzMemoContent = useMemo(FuzzMemoRenderContent, [state]);`,
  `const FuzzNestedComponent = () => <div>{state}</div>; const fuzzNestedElement = <FuzzNestedComponent />;`,
] as const;

// Guards / nullability — find/match/get derefs, optional chains, splits,
// alias-then-guard, canUseDOM aliases, JSON.parse.
export const GUARD_SNIPPET_POOL = [
  `const fuzzFormatQuantity = (value) => value < 0 ? undefined : value; const FuzzNumericQuantity = () => { const itemCount = fuzzFormatQuantity(count); return <div>{itemCount && <span>Ready</span>}</div>; }; const fuzzNumericQuantity = <FuzzNumericQuantity />;`,
  `const fuzzLabelQuantity = (value) => { if (value < 0) return undefined; return value + " pieces"; }; const FuzzLabeledQuantity = () => { const itemCount = fuzzLabelQuantity(count); return <div>{itemCount && <span>Ready</span>}</div>; }; const fuzzLabeledQuantity = <FuzzLabeledQuantity />;`,
  `const fuzzGuardedMap = new Map(); const fuzzMapKey = "group"; const fuzzGuardedMapValue = fuzzGuardedMap.get(fuzzMapKey) ? fuzzGuardedMap.get(fuzzMapKey)!.value : null; const fuzzUnprotectedMapValue = fuzzGuardedMap.get("other")!.value;`,
  `const fuzzFormatQuantity = (value) => value < 0 ? undefined : value; const FuzzNumericQuantity = () => { const itemCount = fuzzFormatQuantity(count); return <div>{itemCount && <span>Ready</span>}</div>; }; const fuzzNumericQuantity = <FuzzNumericQuantity />;`,
  `const fuzzLabelQuantity = (value) => { if (value < 0) return undefined; return value + " pieces"; }; const FuzzLabeledQuantity = () => { const itemCount = fuzzLabelQuantity(count); return <div>{itemCount && <span>Ready</span>}</div>; }; const fuzzLabeledQuantity = <FuzzLabeledQuantity />;`,
  `const FuzzStringState = () => { const [itemCount, setItemCount] = useState(""); return <button onClick={() => setItemCount(count + " items")}>{itemCount && <span>Ready</span>}</button>; }; const fuzzStringState = <FuzzStringState />;`,
  `const TouchSurface = () => <div onTouchEnd={(event) => console.log(event.changedTouches[0].clientX)} />; const touchSurface = <TouchSurface />;`,
  `if (!useState || !useRef || !useEffect) return null;`,
  `const found = items.find((item) => item.id === value); if (!found) return null;`,
  `const label = items.find((item) => item.active)?.name ?? "none";`,
  `const first = items.find((item) => item.active)!.name;`,
  `const matched = String(value).match(/v(\\d+)/); const version = matched ? matched[1] : null;`,
  `const version = String(value).match(/v(\\d+)/)![1];`,
  `const parts = String(value).split(":"); const minutes = parts[1] ?? "0";`,
  `const minutes = String(value).split(":")[1];`,
  `const total = config?.price * 2;`,
  `const total = (config?.price ?? 0) * 2;`,
  `const price = config?.price; if (!price) return null; const doubled = price * 2;`,
  `const keys = Object.keys(config ?? {});`,
  `const entries = Object.entries(config);`,
  `if (!items.length) return null;`,
  `if (value) onSelect(value);`,
  `if (items.length === 0) { return <p>No items</p>; }`,
  `const parsed = JSON.parse(String(value)).settings;`,
  `let parsed = {}; try { parsed = JSON.parse(String(value)); } catch { parsed = {}; }`,
  `const cached = cache.get(value); if (cached !== undefined) return cached;`,
  `const decoded = decodeURIComponent(String(params.slug));`,
  `const parsedUrl = new URL(String(value));`,
  `const matcher = new RegExp(searchTerm, "i");`,
  `const escaped = searchTerm.replace(/[.*+?^\${}()|[\\]\\\\]/g, "\\\\$&"); const safeMatcher = new RegExp(escaped, "i");`,
  `const width = canUseDOM ? window.innerWidth : 0;`,
  `const width = typeof window === "undefined" ? 0 : window.innerWidth;`,
  `const node = document.querySelector("#root"); node?.classList.add("ready");`,
  `const rectTop = containerRef.current.getBoundingClientRect().top; const rectBottom = containerRef.current.getBoundingClientRect().bottom;`,
  `const summary = \`items: \${items}\`;`,
  `const merged = { ...defaults, ...props };`,
  `const flattened = items.reduce((accumulator, item) => [...accumulator, ...item.children], []);`,
  `const lookup = items.reduce((accumulator, item) => ({ ...accumulator, [item.id]: item }), {});`,
  `const smallestValue = [3, 1, 2].sort((leftValue, rightValue) => leftValue - rightValue)[0];`,
] as const;

// Library idioms — tanstack, mobx, styled-components, next/dynamic, redux.
export const LIBRARY_SNIPPET_POOL = [
  `import FuzzCountMarkdown from "react-markdown"; import { useState as useFuzzCountState } from "react"; export const FuzzCountPreview = () => <FuzzCountMarkdown components={{ "count-item": () => { const [count] = useFuzzCountState(0); return <span>{count}</span>; } }}>{"count"}</FuzzCountMarkdown>;`,
  `const fuzzValtioSnapshot = useFuzzValtioSnapshot(fuzzValtioState); const fuzzValtioCount = fuzzValtioState.count;`,
  `const zodSchema = z.object({ value: z.string() }).strict();`,
  `const subscribeStore = useCallback((onStoreChange) => { store.on("change", onStoreChange); return () => store.off("change", onStoreChange); }, [store]); const snapshot = useSyncExternalStore(subscribeStore, getSnapshot);`,
  `const subscribeMediaQuery = useCallback((notify) => { const media = window.matchMedia("(prefers-color-scheme: dark)"); media.addListener(notify); return () => media.removeListener(notify); }, []); const mediaQuerySnapshot = useSyncExternalStore(subscribeMediaQuery, () => window.matchMedia("(prefers-color-scheme: dark)").matches);`,
  `const { data: queryData, isPending } = useQuery({ queryKey: ["items", value], queryFn: () => fetch(url).then((response) => response.json()) });`,
  `const queryResult = useQuery({ queryKey: ["items", value], queryFn: () => fetch(url).then((response) => response.json()) }); useEffect(() => { queryResult["refetch"](); }, [queryResult]);`,
  `const wrappedQueryResult = (ReactQuery as typeof ReactQuery)[\`useQuery\`]({ queryKey: ["wrapped", value] }); useEffect(() => { wrappedQueryResult.refetch(); }, [wrappedQueryResult]);`,
  `const overwrittenQuery = useQuery({ queryKey: ["overwritten", value] }); useEffect(() => { overwrittenQuery.refetch(); }, [overwrittenQuery]); try { handle(value); } catch { handle(value); } finally { overwrittenQuery.refetch = handle; }`,
  `const conditionallyOverwrittenQuery = useQuery({ queryKey: ["conditional", value] }); const overwriteQueryRefetch = () => { conditionallyOverwrittenQuery.refetch = handle; }; useEffect(() => { conditionallyOverwrittenQuery.refetch(); }, [conditionallyOverwrittenQuery]); value && overwriteQueryRefetch();`,
  `const searchIndex = { refetch: () => handle(value) }; useEffect(() => { searchIndex.refetch(); }, [searchIndex]);`,
  `const mutation = useMutation({ mutationFn: (payload) => api.post(url, payload) });`,
  `const { mutate, mutateAsync } = useMutation({ mutationFn: (payload) => api.post(url, payload) });`,
  `useEffect(() => { mutateAsync({ event: "view" }); }, []);`,
  `useEffect(() => { reaction(() => store.value, (next) => handle(next)); }, []);`,
  `const dispatchAction = useDispatch(); const storeValue = useSelector((appState) => appState.items.map((item) => item.id));`,
  `const [searchParams, setSearchParams] = useSearchParams();`,
  `const navigate = useNavigate();`,
  `const form = useForm({ defaultValues: values });`,
] as const;

// Module scope — SSR hazards, guard aliases, contexts, caches, styled.
export const MODULE_SCOPE_SNIPPET_POOL = [
  `class FuzzTypedStateDeclaration extends React.Component { state: { ready: boolean }; constructor(props) { super(props); this.state = { ready: false }; } }`,
  `class FuzzExplicitStateInitializer extends React.Component { state: undefined = undefined; }`,
  `import { Dimensions as FuzzViewportDimensions, View as FuzzViewportView } from "react-native"; const fuzzViewportSubscription = FuzzViewportDimensions.addEventListener("change", () => {}); const stopFuzzViewportSubscription = () => fuzzViewportSubscription.remove(); const FuzzViewportPanel = () => <FuzzViewportView style={{ width: FuzzViewportDimensions.get("window").width }} />;`,
  `import { Image as FuzzNativeArtwork } from "react-native"; export const FuzzRemoteArtwork = () => <FuzzNativeArtwork source={{ uri: "https://invalid.example/synthetic.png" }} />;`,
  `import { useEffect as useFuzzErasedSetterEffect, useState as useFuzzErasedSetterState } from "react"; export const FuzzErasedStableSetter = () => { const [fuzzCount, setFuzzCount] = useFuzzErasedSetterState(0); interface setFuzzCount {} useFuzzErasedSetterEffect(() => { setFuzzCount(1); }, []); return <output>{fuzzCount}</output>; };`,
  `import { useEffect as useFuzzSleepEffect, useState as useFuzzSleepState } from "react"; interface Promise {} const fuzzNativeSleep = (delayMs: number) => new Promise<void>((resolve) => setTimeout(resolve, delayMs)); export const FuzzClosedNativeSleepLoop = ({ revision }: { revision: number }) => { const [phase, setPhase] = useFuzzSleepState("idle"); useFuzzSleepEffect(() => { let cancelled = false; const run = async () => { while (!cancelled) { await fuzzNativeSleep(1); if (cancelled) return; setPhase("ready"); } }; run(); return () => { cancelled = true; }; }, [revision]); return <output>{phase}</output>; };`,
  `import { createFileRoute as createFuzzPrototypeRoute } from "@tanstack/react-router"; import { useState as useFuzzPrototypeState } from "react"; export const FuzzPrototypeFileRoute = createFuzzPrototypeRoute("/prototype-counter")({ __proto__: { get id() { this.component(); return undefined; } }, component: () => { const [fuzzPrototypeCount] = useFuzzPrototypeState(0); return <output>{fuzzPrototypeCount}</output>; } });`,
  `import { createFileRoute as createFuzzFileRoute } from "@tanstack/react-router"; import { useState as useFuzzRouteState } from "react"; export const FuzzFileRoute = createFuzzFileRoute("/counter")({ component: () => { const [fuzzRouteCount] = useFuzzRouteState(0); return <output>{fuzzRouteCount}</output>; } }); export const FuzzNestedFileRoute = createFuzzFileRoute("/nested-counter")({ component: () => [0].map(() => { const [fuzzNestedRouteCount] = useFuzzRouteState(0); return <output>{fuzzNestedRouteCount}</output>; }) });`,
  `export const fuzzDrainQueue = () => { "use strict"; function DrainRows(rows) { rows.splice(0, 1); } DrainRows(["first", "second"]); };`,
  `import { useEffect as useOwnedAbortEffect, useState as useOwnedAbortState } from "react";
const FuzzOwnedAbortContinuation = ({ load, resourceId }) => {
  const [resource, setResource] = useOwnedAbortState(null);
  useOwnedAbortEffect(() => {
    const controller = new AbortController();
    const run = async () => {
      const result = await load(resourceId, { signal: controller.signal });
      setResource(result);
    };
    void run();
    return () => controller.abort();
  }, [load, resourceId]);
  return <output>{String(resource)}</output>;
};
const fuzzOwnedAbortContinuationNode = <FuzzOwnedAbortContinuation load={loadOwnedAbortResource} resourceId="entry" />;`,
  `import {useEffect as useAccountEffect,useState as useAccountState} from "react"; import {UserManager,WebStorageStateStore} from "oidc-client"; const accountSettings={userStore:new WebStorageStateStore({store:window.localStorage})}; const accountManager=new UserManager(accountSettings); export const FuzzAccountUser=()=>{const [user,setUser]=useAccountState(null);useAccountEffect(()=>{accountManager.getUser().then(setUser)},[]);return <output>{user?.name}</output>};`,
  `import { Component } from "react"; class FuzzPropsEqualityReturn extends Component { componentDidUpdate(previousProps) { if (this.props.items === previousProps.items) return; this.setState({ ready: true }); } }`,
  `import { useCallback as useFuzzWheelCallback } from "react"; const FuzzWheelPanel = () => { const handleWheel = useFuzzWheelCallback((event: WheelEvent) => console.info(event.deltaY), []); document.addEventListener("wheel", handleWheel); return null; };`,
  `import { Dimensions as FuzzViewportDimensions, View as FuzzViewportView } from "react-native"; const fuzzViewportSubscription = FuzzViewportDimensions.addEventListener("change", () => {}); const stopFuzzViewportSubscription = () => fuzzViewportSubscription.remove(); const FuzzViewportPanel = () => <FuzzViewportView style={{ width: FuzzViewportDimensions.get("window").width }} />;`,
  `import { Optional as FuzzOptional } from "@ephox/katamari"; export const fuzzOptionalSelection = FuzzOptional.from(input).filter((item) => item.enabled).map((item) => item.label);`,
  `class FuzzTypedStateDeclaration extends React.Component { state: { ready: boolean }; constructor(props) { super(props); this.state = { ready: false }; } }`,
  `class FuzzExplicitStateInitializer extends React.Component { state: undefined = undefined; }`,
  `import { useRef as useFuzzSlotRef } from "react"; export const FuzzRefSlots = () => { const slots = { primary: useFuzzSlotRef(null) }; return <div ref={slots.primary} />; };`,
  `export const FuzzStaticLabels = () => { const labels = ["open", "closed"]; return <section>{labels.map((label) => <span key={label}>{label}</span>)}</section>; };`,
  'import { Component } from "react"; import { Keyboard, Platform } from "react-native"; class FuzzPlatformOwnedClass extends Component { componentDidMount(){ Platform.OS === "ios" && this.acquire(); } componentWillUnmount(){ Platform.OS === "ios" && this.release(); } acquire(){ this.listener = Keyboard.addListener("change", () => {}); } release(){ this.listener.remove(); } render(){ return null; } }',
  `import { forwardRef as forwardFuzzNativeBadge } from "react"; import { View as FuzzNativeBadgeView, Text as FuzzNativeBadgeText } from "react-native"; interface FuzzNativeBadgeProps { rate?: string; } export const FuzzNativeBadge = forwardFuzzNativeBadge(({ rate }: FuzzNativeBadgeProps) => <FuzzNativeBadgeView>{rate && <FuzzNativeBadgeText>Ready</FuzzNativeBadgeText>}</FuzzNativeBadgeView>);`,
  `import FuzzReadonlyMarkdown from "react-markdown"; import type {className} from "example-types"; { interface FuzzReadonlyMarkdown {} } export const FuzzReadonlyMarkdownPreview = ({blocks}) => <section>{blocks.map(block => <FuzzReadonlyMarkdown components={{code({className}) { { interface className {} } return <code>{className?.includes("language-sample")}</code>; }}}>{block}</FuzzReadonlyMarkdown>)}</section>;`,
  `import FuzzMarkdownClassname from "react-markdown"; export const FuzzMarkdownClassnamePreview = ({blocks}) => <section>{blocks.map(block => <FuzzMarkdownClassname components={{code({className}) { return <code>{className?.includes("language-sample")}</code>; }}}>{block}</FuzzMarkdownClassname>)}</section>;`,
  `export const FuzzPrimitiveSplitText = ({ text }: { text: string }) => <span>{text.split(" ").map((token, index) => <span key={index}><b>{token.split(":")[1]}</b></span>)}</span>; export const FuzzUnknownSplitText = ({ rows }) => <span>{rows.map((token, index) => <span key={index}><b>{token.split(":")[1]}</b></span>)}</span>;`,
  `import { Image as FuzzNativeArtwork } from "react-native"; export const FuzzRemoteArtwork = () => <FuzzNativeArtwork source={{ uri: "https://invalid.example/synthetic.png" }} />;`,
  'import { useEffect as useFuzzTokenEffect, useRef as useFuzzTokenRef, useState as useFuzzTokenState } from "react";\ninterface FuzzTokenPanelProps { category: string; }\nconst fuzzTokenRequest = async (signal: AbortSignal): Promise<string> => signal.aborted ? "stopped" : "ready";\nexport const FuzzTokenControllerPanel = ({ category }: FuzzTokenPanelProps) => {\n  const tokens = useFuzzTokenRef<Map<string, number>>(new Map());\n  const controllers = useFuzzTokenRef<Map<string, AbortController>>(new Map());\n  const counter = useFuzzTokenRef(0);\n  const [busy, setBusy] = useFuzzTokenState<Record<string, number>>({});\n  const markBusy = (resourceKey: string, token: number) => {\n    tokens.current.set(resourceKey, token);\n    setBusy(previous => ({ ...previous, [resourceKey]: token }));\n  };\n  const clearBusy = (resourceKey: string) => {\n    tokens.current.delete(resourceKey);\n    controllers.current.delete(resourceKey);\n    setBusy(previous => { if (!(resourceKey in previous)) return previous; const next = { ...previous }; delete next[resourceKey]; return next; });\n  };\n  const cancel = (resourceKey: string) => {\n    if (!tokens.current.has(resourceKey)) return;\n    controllers.current.get(resourceKey)?.abort();\n    clearBusy(resourceKey);\n  };\n  const isStale = (resourceKey: string, token: number) => tokens.current.get(resourceKey) !== token;\n  const stopAll = () => {\n    tokens.current.clear();\n    controllers.current.forEach(controller => controller.abort());\n    controllers.current.clear();\n    setBusy({});\n  };\n  useFuzzTokenEffect(() => { stopAll(); }, [category]);\n  useFuzzTokenEffect(() => () => { tokens.current.clear(); controllers.current.forEach(controller => controller.abort()); controllers.current.clear(); }, []);\n  const start = async (resourceKey: string) => {\n    if (tokens.current.has(resourceKey)) return;\n    const token = ++counter.current;\n    const controller = new AbortController();\n    controllers.current.set(resourceKey, controller);\n    markBusy(resourceKey, token);\n    try {\n      await fuzzTokenRequest(controller.signal);\n      if (isStale(resourceKey, token)) return;\n      clearBusy(resourceKey);\n    } catch {\n      if (isStale(resourceKey, token)) return;\n      clearBusy(resourceKey);\n    }\n  };\n  return <button onClick={() => { if (busy.entry !== undefined) cancel("entry"); else void start("entry"); }}>{busy.entry !== undefined ? "Cancel" : "Start"}</button>;\n};\n',
  `import { useCallback as useFuzzControllerCallback, useEffect as useFuzzControllerEffect, useRef as useFuzzControllerRef, useState as useFuzzControllerState } from "react";
interface FuzzControllerProps { category: string; }
interface FuzzControllerEntry { controller: AbortController; attempt: number; }
const fuzzControllerRequest = async (signal: AbortSignal): Promise<string> => signal.aborted ? "stopped" : "ready";
export const FuzzOwnedControllerPanel = ({ category }: FuzzControllerProps) => {
  const requests = useFuzzControllerRef<Map<string, FuzzControllerEntry>>(new Map());
  const counter = useFuzzControllerRef(0);
  const [busy, setBusy] = useFuzzControllerState<Set<string>>(new Set());
  const stopAll = useFuzzControllerCallback(() => {
    if (requests.current.size === 0) return;
    requests.current.forEach(({ controller }) => controller.abort());
    requests.current.clear();
    setBusy(new Set());
  }, []);
  useFuzzControllerEffect(() => { stopAll(); }, [category, stopAll]);
  useFuzzControllerEffect(() => stopAll, [stopAll]);
  const clearBusy = (resourceKey: string, attempt: number) => {
    const active = requests.current.get(resourceKey);
    if (!active || active.attempt !== attempt) return;
    requests.current.delete(resourceKey);
    setBusy(previous => {
      if (!previous.has(resourceKey)) return previous;
      const next = new Set(previous);
      next.delete(resourceKey);
      return next;
    });
  };
  const cancel = (resourceKey: string) => {
    const active = requests.current.get(resourceKey);
    if (!active) return;
    const { controller, attempt } = active;
    controller.abort();
    clearBusy(resourceKey, attempt);
  };
  const start = async (resourceKey: string) => {
    if (requests.current.has(resourceKey)) return;
    const controller = new AbortController();
    const attempt = ++counter.current;
    requests.current.set(resourceKey, { controller, attempt });
    setBusy(previous => new Set(previous).add(resourceKey));
    try {
      await fuzzControllerRequest(controller.signal);
      if (requests.current.get(resourceKey)?.attempt !== attempt) return;
    } catch {
      if (requests.current.get(resourceKey)?.attempt !== attempt) return;
    } finally {
      clearBusy(resourceKey, attempt);
    }
  };
  return <button onClick={() => { if (busy.has("entry")) cancel("entry"); else void start("entry"); }}>{busy.has("entry") ? "Cancel" : "Start"}</button>;
};
`,
  `import { readSnapshot as fuzzReadImportedSnapshot } from "synthetic-snapshot-provider"; const fuzzSnapshotReader = fuzzReadImportedSnapshot; export const useFuzzImportedOptions = () => { const options = { label: fuzzSnapshotReader() }; return options; }; export const FuzzStaticOptionsControl = () => { const options = { label: "fixed" }; return <output>{options.label}</output>; };`,
  `export const fuzzNativeLocationQuestionPairs = () => (window.location.search || "?").split("?")[1].split("&");`,
  'import "react";\nimport { PreviewPanel } from "synthetic-preview-panel";\nconst metadata = { component: PreviewPanel };\nexport default metadata;\nconst ForwardPreview = (properties) => <PreviewPanel {...properties} />;\nexport const BasicPreview = ForwardPreview.bind({});\nBasicPreview.args = { label: "Preview" };\n',
  'const label = "@jsx customElement"; void label;\nimport React from "react";\nimport { ActionCard } from "./action-card";\nconst metadata = { component: ActionCard };\nexport default metadata;\nconst RenderExample = (inputs) => <ActionCard {...inputs} />;\nexport const Basic = RenderExample.bind({});\nBasic.args = { label: "Preview" };\n',
  `import { useState as useLatchState, useEffect as useLatchEffect } from "react"; export const useFuzzPrivateLatch = (revision) => { const [pending, setPending] = useLatchState(true); useLatchEffect(() => { if (pending) setPending(false); }, [revision]); }; export const useFuzzVisibleLatch = (revision) => { const [pending, setPending] = useLatchState(true); useLatchEffect(() => { if (pending) setPending(false); }, [revision]); return pending; };`,
  'export const renderSource = () => "const payload = req.body;";\nconsole.error("Could not write webhookHandler output");\n',
  "export const webhookHandler = (req: { body: unknown }) => req.body;\n",
  'import PlainTextReact from "react";\nimport PlainTextStyled from "styled-components";\ninterface PlainTextRunProps { source: string }\nconst PlainTextGlyph = PlainTextStyled.span``;\nfunction readPlainChunks(input: string): string[] { return input.match(/.{1,8}/g) ?? []; }\nfunction readPlainPairs(input: string): string[] { return input.match(/.{1,2}/g) ?? []; }\nexport const PlainTextRun = ({ source }: PlainTextRunProps) => {\n  const groups = readPlainChunks(source).map(readPlainPairs);\n  return <section>{groups.map((group, _position) => <div key={_position}>{group.map((token, index) => <PlainTextGlyph key={index}>{token}</PlainTextGlyph>)}</div>)}</section>;\n};\n',
  'import InteractiveTextReact from "react";\nimport InteractiveTextStyled from "styled-components";\ninterface InteractiveTextRunProps { source: string }\nconst InteractiveTextGlyph = InteractiveTextStyled.span``;\nfunction readInteractiveChunks(input: string): string[] { return input.match(/.{1,8}/g) ?? []; }\nfunction readInteractivePairs(input: string): string[] { return input.match(/.{1,2}/g) ?? []; }\nexport const InteractiveTextRun = ({ source }: InteractiveTextRunProps) => {\n  const groups = readInteractiveChunks(source).map(readInteractivePairs);\n  return <section>{groups.map((group, _position) => <div key={_position}>{group.map((token, index) => <InteractiveTextGlyph key={index} onClick={() => {}}>{token}</InteractiveTextGlyph>)}</div>)}</section>;\n};\n',
  `import FuzzChartReact, { useEffect as useFuzzChartEffect, useRef as useFuzzChartRef, useState as useFuzzChartState } from "react"; import { Chart as FuzzChart, LineController as FuzzChartController } from "chart.js"; FuzzChart.register(FuzzChartController); export const FuzzOwnedChartOptions = ({ data, tone, darkMode }) => { const Proxy = tone; const canvas = useFuzzChartRef(null); const [chart, setChart] = useFuzzChartState(null); useFuzzChartEffect(() => { const context = canvas.current; const instance = new FuzzChart(context, { type: "line", data, options: { plugins: { tooltip: { bodyColor: "gray", backgroundColor: "white" } }, scales: { x: { ticks: { color: "gray" } } } } }); interface FuzzChart {} setChart(instance); return () => instance.destroy(); }, []); useFuzzChartEffect(() => { if (!chart) return; chart.options.plugins.tooltip.bodyColor = Proxy; chart.update("none"); }, [tone]); return <canvas ref={canvas} />; };`,
  'import * as FuzzTypedDisplayReact from "react"; interface FuzzTypedDisplayTarget { displayName?: string } export const FuzzTypedDisplayComponent = FuzzTypedDisplayReact.forwardRef((_props, forwardedRef) => <div ref={forwardedRef} />); (FuzzTypedDisplayComponent as FuzzTypedDisplayTarget).displayName = "FuzzTypedDisplayComponent"; interface FuzzTypedDisplayComponent {}',
  `import { useEffect as useFuzzErasedSetterEffect, useState as useFuzzErasedSetterState } from "react"; export const FuzzErasedStableSetter = () => { const [fuzzCount, setFuzzCount] = useFuzzErasedSetterState(0); interface setFuzzCount {} useFuzzErasedSetterEffect(() => { setFuzzCount(1); }, []); return <output>{fuzzCount}</output>; };`,
  `import { useEffect as useFuzzSleepEffect, useState as useFuzzSleepState } from "react"; interface Promise {} const fuzzNativeSleep = (delayMs: number) => new Promise<void>((resolve) => setTimeout(resolve, delayMs)); export const FuzzClosedNativeSleepLoop = ({ revision }: { revision: number }) => { const [phase, setPhase] = useFuzzSleepState("idle"); useFuzzSleepEffect(() => { let cancelled = false; const run = async () => { while (!cancelled) { await fuzzNativeSleep(1); if (cancelled) return; setPhase("ready"); } }; run(); return () => { cancelled = true; }; }, [revision]); return <output>{phase}</output>; };`,
  'import { useEffect as useNestedRecordEffect, useState as useNestedRecordState } from "react";\ninterface FuzzNestedRecordData { id: string; requestId?: string | null; label?: string; backref?: FuzzNestedRecordData }\nexport const FuzzNestedRecordParent = ({ record }: { record: FuzzNestedRecordData }) => <FuzzNestedRecordCard key={record.requestId ?? record.id} record={record} />;\nfunction FuzzNestedRecordCard({ record }: { record: FuzzNestedRecordData }) {\n  const { label, backref } = record;\n  const recordKey = record.requestId ?? record.id;\n  const [ready, setReady] = useNestedRecordState(false);\n  const [error, setError] = useNestedRecordState<string | null>(null);\n  useNestedRecordEffect(() => { setReady(false); setError(null); }, [recordKey]);\n  if (backref) return <button onClick={() => { setReady(true); setError("edited"); }}>{backref.label ?? (ready ? error : "idle")}</button>;\n  return <button onClick={() => { setReady(true); setError("edited"); }}>{label ?? (ready ? error : "idle")}</button>;\n}',
  `import { useEffect as useKeyedRecordEffect, useState as useKeyedRecordState } from "react";
interface FuzzKeyedRecordData { id: string; requestId?: string | null; label?: string }
export const FuzzKeyedRecordParent = ({ record }: { record: FuzzKeyedRecordData }) => <FuzzKeyedRecordCard key={record.requestId ?? record.id} record={record} />;
function FuzzKeyedRecordCard({ record }: { record: FuzzKeyedRecordData }) {
  interface record {}
  const { label } = record;
  const recordKey = record.requestId ?? record.id;
  interface recordKey {}
  const [ready, setReady] = useKeyedRecordState(false);
  const [error, setError] = useKeyedRecordState<string | null>(null);
  useKeyedRecordEffect(() => { setReady(false); setError(null); }, [recordKey]);
  return <button onClick={() => { setReady(true); setError("edited"); }}>{label ?? (ready ? error : "idle")}</button>;
}

interface FuzzKeyedRecordCard {}`,
  `export const FuzzCommentedStringProp = () => <button title={/* preserve this explanation */ "label"} />;`,
  'import { useRef, useState } from "react";\nimport { Input } from "position-ui";\n\ninterface useState {}\nexport const FuzzClosedPositionEditor = () => {\n  const [textValues, setTextValues] = useState(["", "", ""]);\n  const fieldRefs = useRef<(HTMLInputElement | null)[]>([]);\n  const resetFields = () => {\n    setTextValues(["", "", ""]);\n  };\n  const commitFields = () => textValues.join("");\n  const writeField = (nextValue: string, position: number) => {\n    if (nextValue.length > 1) return;\n    if (!/^\\d*$/.test(nextValue)) return;\n    const nextValues = [...textValues];\n    nextValues[position] = nextValue;\n    setTextValues(nextValues);\n    if (nextValue) focusNext(position);\n  };\n  const handleFieldKey = (key: string, position: number) => {\n    if (key === "Backspace" && !textValues[position]) focusPrevious(position);\n  };\n  const focusNext = (position: number) => {\n    const nextPosition = position + 1;\n    if (nextPosition < fieldRefs.current.length) fieldRefs.current[nextPosition]?.focus();\n  };\n  const focusPrevious = (position: number) => {\n    const previousPosition = position - 1;\n    if (previousPosition >= 0) fieldRefs.current[previousPosition]?.focus();\n  };\n  const isComplete = textValues.every((value) => value.length === 1);\n  return (\n    <div>\n      {textValues.map((value, index) => (\n        <Input\n          key={index}\n          ref={(field) => { fieldRefs.current[index] = field; }}\n          value={value}\n          onChangeText={(nextValue) => writeField(nextValue, index)}\n          onKeyPress={({ nativeEvent }) => handleFieldKey(nativeEvent.key, index)}\n          borderColor={value ? "ready" : "blank"}\n          accessibilityLabel={`Position ${index + 1}`}\n        />\n      ))}\n      <button onClick={resetFields}>Reset</button>\n      <button disabled={!isComplete} onClick={commitFields}>Commit</button>\n    </div>\n  );\n};\n',
  `import { useState as useFuzzGuardedCopyState } from "react"; export const FuzzErasedCopyFlagInventory = ({ items, epoch, ready, onInspect }) => {   const [record, setRecord] = useFuzzGuardedCopyState({ epoch: 0, entries: {} });   const apply = () => setRecord(prior => {       let copied = prior.epoch !== epoch;       let draft = copied ? {} : prior.entries;       interface copied {}       for (const item of items) {         const entry = draft[item.id];         if (!entry) {           if (!copied) draft = { ...draft };           draft[item.id] = { caption: item.caption, expanded: false };           copied = true;         } else if (entry.caption !== item.caption) {           if (!copied) draft = { ...draft };           draft[item.id] = { ...entry, caption: item.caption, expanded: false };           copied = true;         }       }       return copied ? { epoch, entries: draft } : prior;   });   return <button onClick={apply}>{record.epoch}</button>; };`,
  'import { useEffect as useFuzzErasedAllocatorEffect } from "react"; export const FuzzErasedAllocatorComponent = () => { useFuzzErasedAllocatorEffect(() => { const handler = () => {}; const allocate = () => { interface AllocatorMarker {} type AllocatorLabel = string; document.addEventListener("click", handler, false); return () => { interface CleanupMarker {} type CleanupLabel = string; document.removeEventListener("click", handler, false); }; }; return allocate(); }, []); return null; };',
  'import { useEffect as useFuzzAllocatorEffect } from "react"; interface document {} export const FuzzAllocatorComponent = () => { useFuzzAllocatorEffect(() => { const handler = () => {}; const allocate = () => { document.addEventListener("click", handler, false); return () => document.removeEventListener("click", handler, false); }; return allocate(); }, []); return null; };',
  'interface document {}\nimport * as NativeCoordinateReact from "react";\nexport const FuzzErasedNativeCoordinate = (props) => {\n  const [position, setPosition] = NativeCoordinateReact.useState({ x: 0, y: 0 });\n  const handleMove = (event) => { interface setPosition {} setPosition({ x: event.clientX, y: event.clientY }); };\n  function bindEvent(remove) {\n    let method = "addEventListener";\n    if (remove) method = "removeEventListener";\n    document[method]("mousemove", handleMove, false);\n  }\n  NativeCoordinateReact.useEffect(() => { bindEvent(); return () => bindEvent(true); }, []);\n  NativeCoordinateReact.useEffect(() => { props.onChange(position.x, position.y); }, [position]);\n  return null;\n};\n',
  `import { useScroll, useMotionValue } from "motion/react"; import { useEffect } from "react"; const FuzzReturnedMotionDisposer = () => { interface useScroll {} interface scrollY {} const { scrollY } = useScroll(); useEffect(() => { interface EffectNote {} type EffectKind = string; return scrollY.on("change", (current) => { void current; }); }, [scrollY]); return null; };`,
  `import { useScroll, useMotionValue } from "motion/react"; import { useEffect } from "react"; const FuzzComputedMotionProvider = (props) => { const { scrollY } = useScroll(); const companion = useMotionValue(0); const companionAlias = companion; companionAlias[props.prototypeKey][props.subscriptionKey] = (event, listener) => { document.addEventListener("click", listener); return () => {}; }; useEffect(() => { return scrollY.on("change", (current) => { void current; }); }, [scrollY]); return null; };`,
  'import React from "react";\ninterface Object {}\ninterface ListenerProps {\n  queries: Record<string, string>;\n}\nexport const createListenerComponents = () => ({\n  Provider: class ListenerProvider extends React.Component<ListenerProps> {\n    constructor(props: ListenerProps) {\n      super(props);\n      this.state = {\n        matchers: this.setupMatchers(props.queries),\n        changeCount: 0,\n      };\n    }\n    setupMatchers = (queries: Record<string, string>) =>\n      Object.keys(queries).reduce(\n        (matchers, queryKey) => ({\n          ...matchers,\n          [queryKey]: window.matchMedia(queries[queryKey]),\n        }),\n        {},\n      );\n    handleChange = () => {\n      this.setState({ changeCount: 1 });\n    };\n    componentDidMount() {\n      if (this.state.matchers) {\n        const { handleChange } = this;\n        Object.values(this.state.matchers).forEach((matcher) => {\n          matcher.addListener(handleChange);\n        });\n      }\n    }\n    componentWillUnmount() {\n      if (this.state.matchers) {\n        const { handleChange } = this;\n        Object.values(this.state.matchers).forEach((matcher) => {\n          matcher.removeListener(handleChange);\n        });\n      }\n    }\n    render() {\n      return null;\n    }\n  },\n});\n',
  'class Setup { constructor(public value = Function("let calls = 0; const originalValues = Object.values; Object.values = record => ++calls === 1 ? originalValues(record) : [];")()) {} }\nnew Setup();\nimport React from "react";\ninterface ListenerProps {\n  queries: Record<string, string>;\n}\nexport const createListenerComponents = () => ({\n  Provider: class ListenerProvider extends React.Component<ListenerProps> {\n    constructor(props: ListenerProps) {\n      super(props);\n      this.state = {\n        matchers: this.setupMatchers(props.queries),\n        changeCount: 0,\n      };\n    }\n    setupMatchers = (queries: Record<string, string>) =>\n      Object.keys(queries).reduce(\n        (matchers, queryKey) => ({\n          ...matchers,\n          [queryKey]: window.matchMedia(queries[queryKey]),\n        }),\n        {},\n      );\n    handleChange = () => {\n      this.setState({ changeCount: 1 });\n    };\n    componentDidMount() {\n      if (this.state.matchers) {\n        const { handleChange } = this;\n        Object.values(this.state.matchers).forEach((matcher) => {\n          matcher.addListener(handleChange);\n        });\n      }\n    }\n    componentWillUnmount() {\n      if (this.state.matchers) {\n        const { handleChange } = this;\n        Object.values(this.state.matchers).forEach((matcher) => {\n          matcher.removeListener(handleChange);\n        });\n      }\n    }\n    render() {\n      return null;\n    }\n  },\n});\n',
  'try { throw {}; } catch ({ _ignored = Function("const values=Object.values;let calls=0;Object.values=record=>++calls===1?values(record):[]")() }) {}\nimport React from "react";\ninterface FuzzCatchListenerProps {\n  queries: Record<string, string>;\n}\nexport const createFuzzCatchListenerComponents = () => ({\n  Provider: class FuzzCatchListenerProvider extends React.Component<FuzzCatchListenerProps> {\n    constructor(props: FuzzCatchListenerProps) {\n      super(props);\n      this.state = {\n        matchers: this.setupMatchers(props.queries),\n        changeCount: 0,\n      };\n    }\n    setupMatchers = (queries: Record<string, string>) =>\n      Object.keys(queries).reduce(\n        (matchers, queryKey) => ({\n          ...matchers,\n          [queryKey]: window.matchMedia(queries[queryKey]),\n        }),\n        {},\n      );\n    handleChange = () => {\n      this.setState({ changeCount: 1 });\n    };\n    componentDidMount() {\n      if (this.state.matchers) {\n        const { handleChange } = this;\n        Object.values(this.state.matchers).forEach((matcher) => {\n          matcher.addListener(handleChange);\n        });\n      }\n    }\n    componentWillUnmount() {\n      if (this.state.matchers) {\n        const { handleChange } = this;\n        Object.values(this.state.matchers).forEach((matcher) => {\n          matcher.removeListener(handleChange);\n        });\n      }\n    }\n    render() {\n      return null;\n    }\n  },\n});\n',
  `import { useEffect as useFuzzAliasEffect, useState as useFuzzAliasState } from "react"; const FuzzErasedPayloadAlias = ({ publish }) => { interface publish {} const [request, setRequest] = useFuzzAliasState(""); useFuzzAliasEffect(() => { if (request.length > 3) setRequest(""); }, [request]); useFuzzAliasEffect(() => { const payload = request; publish(payload); }, [request]); return <button onClick={() => setRequest("go")}>Send</button>; };`,
  `import fuzzStyledImage from "styled-components"; const FuzzReservedPictureFrame = fuzzStyledImage.div\`display: block; width: 88px; height: 88px; flex-shrink: 0; & img { max-width: 100%; max-height: 100%; }\`; export const FuzzReservedPicture = () => <FuzzReservedPictureFrame><img src="/picture.png" alt="" /></FuzzReservedPictureFrame>;`,
  "import styled from 'styled-components'; const Frame = styled.div`display:block;width:88px;height:88px;flex-shrink:0;& img {max-width:100%;max-height:100%;}`;const Other=styled.div`& + div {height:auto !important;}`;export const Picture=()=> <section><Other /><Frame><img src='/a.png' alt='' /></Frame></section>;",
  'import styled from "styled-components";const Other=styled.div`@import url("/sizing.css");`;const Frame=styled.div`width:88px;height:88px;flex-shrink:0;& img{max-width:100%;max-height:100%;}`;export const View=()=> <section><Other/><Frame><img src="/a.png" alt=""/></Frame></section>;',
  'import styled from "styled-components";const Outer=styled.div`@import url("/sizing.css");`;const Frame=styled.div`width:88px;height:88px;flex-shrink:0;& img{max-width:100%;max-height:100%;}`;export const View=()=> <Outer><Frame><img src="/a.png" alt=""/></Frame></Outer>;',
  `import { Component } from "react"; import compareFuzzRecord from "react-fast-compare"; declare const computeFuzzRecord: () => Record<string, boolean>; export class FuzzOpaqueRecordReset extends Component { state = { record: { enabled: true } }; componentDidUpdate(previousProps, previousState) { if (!compareFuzzRecord(previousState.record, this.state.record)) this.setState({ record: computeFuzzRecord() }); } render() { return null; } }`,
  "type Note = { nested: { Function: string } };\nimport React from 'react';\nimport compare from 'react-fast-compare';\nexport class Panel extends React.Component {\n state = { hidden: true, record: { enabled: true }, other: 0 };\n componentDidUpdate(previousProps, previousState) {\nif (!compare(previousState.record, this.state.record)) { this.setState({ record: {} }); }\n }\n render() { return null; }\n}\n",
  "interface Note { nested: { Object: string } };\nimport React from 'react';\nimport compare from 'react-fast-compare';\nexport class Panel extends React.Component {\n state = { hidden: true, record: { enabled: true }, other: 0 };\n componentDidUpdate(previousProps, previousState) {\nif (!compare(previousState.record, this.state.record)) { this.setState({ record: {} }); }\n }\n render() { return null; }\n}\n",
  `interface React { fuzzErasedNamespaceNote: string } React.createElement("iframe", null);`,
  `interface require { fuzzErasedLoaderNote: string } const FuzzErasedSockJS = require("sockjs-client"); const fuzzErasedConnection = new FuzzErasedSockJS("/stream"); fuzzErasedConnection.onmessage = (event) => consume(event.data);`,
  `const FuzzStreamClient = require("sockjs-client"); const fuzzStreamConnection = new FuzzStreamClient("/stream"); fuzzStreamConnection.onmessage = event => consume(event.data);`,
  `window.onmessage = event => consume(event.data);`,
  `interface Error { fuzzErasedErrorNote: string } class FuzzErrorProse { constructor(){this.key=Math.random()} fail(){throw new Error("Invalid token in expression")} }`,
  `interface Function { fuzzErasedFunctionNote: string } Function("globalThis.Error = function(message){ globalThis.saved=message; }")(); class FuzzChangedErrorProse { constructor(){this.key=Math.random()} fail(){throw new Error("Invalid token in expression")} }`,
  `const acceptsFuzzRecord = (item) => item.ready; interface acceptsFuzzRecord {} const fuzzFindRecords = [{ id: 1, ready: false }]; interface fuzzFindRecords {} const fuzzFindAlias = fuzzFindRecords; type fuzzFindAlias = unknown; export const fuzzMissingFindRecord = fuzzFindAlias.find(acceptsFuzzRecord).id;`,
  `interface React { fuzzErasedProviderNote: string } class FuzzErasedCallbackRef extends React.PureComponent { node; captureNode = (node) => { this.node = node; }; handleScroll = () => this.setState({ seen: true }); componentDidMount() { this.node.addEventListener("scroll", this.handleScroll); } componentWillUnmount() { this.node.removeEventListener("scroll", this.handleScroll); } render() { return <div ref={this.captureNode} />; } }`,
  `import { useRef as useFuzzEntryRef, useState as useFuzzEntryState } from "react"; const FuzzErasedRefEntry = () => { const gate = useFuzzEntryRef(false); interface gate {} const [value, setValue] = useFuzzEntryState(0); const reset = () => fetch("/reset"); const visit = () => { if (!gate.current) reset(); }; return <button onClick={() => setValue(previous => { if (gate.current) visit(); return previous + 1; })}>{value}</button>; };`,
  `interface Map {} interface useState {} import { useEffect, useRef, useState } from "react"; interface FuzzCachedIdentityItem { label: string } interface FuzzCachedIdentityProps { itemId: string; fetchItem: (itemId: string) => Promise<FuzzCachedIdentityItem | null> } export const FuzzCachedIdentityPanel = ({ itemId, fetchItem }: FuzzCachedIdentityProps) => { const records = useRef(new Map<string, FuzzCachedIdentityItem>()); const [item, setItem] = useState<FuzzCachedIdentityItem | null>(null); const [loadedId, setLoadedId] = useState<string | null>(null); useEffect(() => { const requestedId = itemId; const storedItem = records.current.get(requestedId); if (storedItem) { setItem(storedItem); setLoadedId(requestedId); return; } setItem(null); setLoadedId(null); let cancelled = false; void (async () => { const fetchedItem = await fetchItem(requestedId); if (cancelled || !fetchedItem) return; records.current.set(requestedId, fetchedItem); setItem(fetchedItem); setLoadedId(requestedId); })(); return () => { cancelled = true; }; }, [itemId, fetchItem]); const displayedItem = loadedId === itemId ? item : null; return <span>{displayedItem?.label}</span>; };`,
  `import { useState as useFuzzKeyedDraftState } from "react";
interface FuzzKeyedDraftEntity {slug:string;label:string}
const FuzzKeyedDraftEditor=({entity}:{entity:FuzzKeyedDraftEntity})=>{const [draft,setDraft]=(useFuzzKeyedDraftState as typeof useFuzzKeyedDraftState)(entity.label as string);return <input value={draft} onChange={event=>setDraft(event.target.value)}/>};
export const FuzzKeyedDraftScreen=({entity}:{entity:FuzzKeyedDraftEntity})=><FuzzKeyedDraftEditor key={entity.slug as string} entity={entity}/>;`,
  `import { useEffect as useCompanionEditableEffect, useRef as useCompanionEditableRef, useState as useCompanionEditableState } from "react";
export const FuzzCompanionEditablePanel = ({ seed }) => {
  const [value, setValue] = useCompanionEditableState(seed);
  const writeValue = (nextValue) => setValue(nextValue);
  const latest = useCompanionEditableRef({ writeValue });
  latest.current = { writeValue };
  const activate = (event) => { event.preventDefault(); writeValue(!value); };
  useCompanionEditableEffect(() => { setValue(seed); }, [seed]);
  return <button onClick={activate}>{String(value)}</button>;
};`,
  `import { useState as useFuzzAncestorState, useEffect as useFuzzAncestorEffect, useRef as useFuzzAncestorRef } from "react"; export const FuzzRendererTextAncestor = ({ seed }) => { const [value, setValue] = useFuzzAncestorState(seed); const writeValue = (nextValue) => setValue(nextValue); const latest = useFuzzAncestorRef({ writeValue }); latest.current = { writeValue }; const activate = () => writeValue(!value); useFuzzAncestorEffect(() => { setValue(seed); }, [seed]); return <noscript><button onClick={activate}>{String(value)}</button></noscript>; };`,
  `const fuzzOrdinaryJsxDescription = "@jsx factory";`,
  `type FuzzErasedCapability = ({ Function: nestedFunction }: { Function: string }) => void; const fuzzInertCapabilityLabels = { Function: "description", constructor: "description", React: "description" };`,
  `import { useEffect as useFuzzSdkEffect, useState as useFuzzSdkState } from "react";
import type { Participant as FuzzSdkParticipant } from "twilio-video";
export const useFuzzSdkSnapshot = (remote: FuzzSdkParticipant) => {
  const [score, setScore] = useFuzzSdkState(remote.networkQualityLevel);
  useFuzzSdkEffect(() => {
    const receiveScore = (sample: number) => setScore(sample);
    setScore(remote.networkQualityLevel);
    remote.on("networkQualityLevelChanged", receiveScore);
    return () => { remote.off("networkQualityLevelChanged", receiveScore); };
  }, [remote]);
  return score;
};`,
  `type FuzzErasedCapability = ({ Function: nestedFunction }: { Function: string }) => void; const fuzzInertCapabilityLabels = { Function: "description", constructor: "description", React: "description" }; const fuzzTransparentValue = (readFuzzSnapshot() as number);`,
  `interface FuzzInlineTokens { value: string } interface FuzzInlineTokenProps extends FuzzInlineTokens {} const FuzzInlineTokenView = ({ value }: FuzzInlineTokenProps) => <p>{value.split(/([,;])/g).map((token, position) => <span key={position}>{token}</span>)}</p>; const fuzzInlineTokenNode = <FuzzInlineTokenView value="one,two;three" />;`,
  `import { motion as FuzzResourceMotion } from "framer-motion"; import { useState as useFuzzResourceState, useEffect as useFuzzResourceEffect } from "react"; export const FuzzMotionResource = ({ resourceUrl }) => { const [didFail, setDidFail] = useFuzzResourceState(false); useFuzzResourceEffect(() => setDidFail(false), [resourceUrl]); return <FuzzResourceMotion.video src={resourceUrl} onError={() => setDidFail(true)} hidden={didFail} />; };`,
  `import { motion as FuzzUnrelatedMotion } from "motion/react"; import { useState as useFuzzUnrelatedState, useEffect as useFuzzUnrelatedEffect } from "react"; export const FuzzUnrelatedMotionResource = ({ resourceUrl, otherUrl }) => { const [didFail, setDidFail] = useFuzzUnrelatedState(false); useFuzzUnrelatedEffect(() => setDidFail(false), [resourceUrl]); return <FuzzUnrelatedMotion.video src={otherUrl} onError={() => setDidFail(true)} hidden={didFail} />; };`,
  `import { styled as createFuzzMuiTextLeaf } from "@mui/material"; const FuzzMuiTextLeaf = createFuzzMuiTextLeaf("span")\`color: navy;\`; export const FuzzMuiTextRuns = ({ items }) => <span>{items.map((item, index) => <FuzzMuiTextLeaf key={index}>{item.value}</FuzzMuiTextLeaf>)}</span>; export const FuzzMuiInputRuns = ({ items }) => <span>{items.map((item, index) => <input key={index} defaultValue={item.value} />)}</span>;`,
  `import { Component } from "react";

Object.defineProperty(frames, "clearTimeout", { value: () => {} });

class Clock extends Component {
  timer: ReturnType<typeof setInterval> | undefined;

  componentDidMount() {
    this.timer = setInterval(() => this.forceUpdate(), 100);
  }

  componentWillUnmount() {
    clearTimeout(this.timer);
  }

  render() {
    return null;
  }
}
`,
  `import { useLayoutEffect, useState } from "react";

Object.defineProperty(frames, "clearTimeout", { value: () => {} });

export const Signal = () => {
  const [active, setActive] = useState(false);
  useLayoutEffect(() => {
    const timer = setInterval(() => setActive(!active), 100);
    return () => clearTimeout(timer);
  }, [active]);
  return active ? "on" : "off";
};
`,
  `import { create as createFuzzZustandStore } from "zustand"; export const useFuzzZustandStore = createFuzzZustandStore(() => ({ items: [] })); export const fuzzZustandSelection = useFuzzZustandStore((state) => ({ items: state.items }));`,
  `import { create as createFuzzZustandTarget } from "zustand"; const useFuzzZustandTarget = createFuzzZustandTarget(() => ({ value: 0, other: 0 })); export const FuzzZustandWholeStoreTarget = () => { const { value: fuzzZustandValue } = useFuzzZustandTarget(); return <output>{fuzzZustandValue}</output>; };`,
  `import { create as createFuzzZustandGetStore } from "zustand"; const useFuzzZustandGetStore = createFuzzZustandGetStore((_set, get) => ({ count: get().count }));`,
  `import { Canvas as FuzzR3fCanvas } from "@react-three/fiber"; export const FuzzScalarConstructorArguments = () => <FuzzR3fCanvas><mesh><boxGeometry args={[1, 1, 1]} /></mesh></FuzzR3fCanvas>;`,
  `import { useFrame as useFuzzFrame } from "@react-three/fiber"; import { useState as useFuzzFrameState } from "react"; export const FuzzDiscreteFrameTransition = () => { const [fuzzTiles, setFuzzTiles] = useFuzzFrameState([]); useFuzzFrame(() => { const previousFuzzKeys = readPreviousKeys(); const nextFuzzKeys = readNextKeys(); if (previousFuzzKeys !== nextFuzzKeys) setFuzzTiles(generateTiles()); }); return fuzzTiles.length; }; export const FuzzFrameErrorTransition = ({ callback }) => { const [fuzzFrameError, setFuzzFrameError] = useFuzzFrameState(null); useFuzzFrame(() => { try { callback(); } catch (caughtFuzzFrameError) { setFuzzFrameError(caughtFuzzFrameError); } }); return fuzzFrameError ? null : null; };`,
  `import * as FuzzThreeRuntime from "three"; const fuzzThreeRenderer = new FuzzThreeRuntime.WebGLRenderer(); const fuzzThreeScene = new FuzzThreeRuntime.Scene(); const fuzzThreeCamera = new FuzzThreeRuntime.PerspectiveCamera(0, 1, -1, 0); const fuzzThreeTexture = new FuzzThreeRuntime.Texture(); fuzzThreeTexture.colorSpace = FuzzThreeRuntime.NoColorSpace; fuzzThreeTexture.repeat.set(4, 3); const fuzzThreeMaterial = new FuzzThreeRuntime.MeshPhysicalMaterial({ map: fuzzThreeTexture, clearcoat: 2, opacity: 0.5 }); const fuzzThreeMesh = new FuzzThreeRuntime.Mesh(new FuzzThreeRuntime.BoxGeometry(), fuzzThreeMaterial); fuzzThreeScene.add(fuzzThreeMesh); const fuzzThreeFrame = () => { fuzzThreeRenderer.setSize(innerWidth, innerHeight); fuzzThreeRenderer.compile(fuzzThreeScene, fuzzThreeCamera); fuzzThreeRenderer.render(fuzzThreeScene, fuzzThreeCamera); requestAnimationFrame(fuzzThreeFrame); }; requestAnimationFrame(fuzzThreeFrame);`,
  `import { Canvas as FuzzRuleCanvas, useFrame as useFuzzRuleFrame } from "@react-three/fiber"; import { AnimationMixer as FuzzRuleMixer, NoColorSpace as FuzzRuleNoColorSpace, Texture as FuzzRuleTexture, WebGLRenderTarget as FuzzRuleRenderTarget } from "three"; const fuzzRuleTexture = new FuzzRuleTexture(); fuzzRuleTexture.colorSpace = FuzzRuleNoColorSpace; const fuzzRuleTarget = new FuzzRuleRenderTarget(128, 128); export const FuzzRuleScene = ({ model, clip }) => { const fuzzRuleMixer = new FuzzRuleMixer(model); fuzzRuleMixer.clipAction(clip).play(); useFuzzRuleFrame(({ gl }) => { gl.setRenderTarget(fuzzRuleTarget); gl.render(model, camera); }); return <FuzzRuleCanvas shadows><fog args={["white", 10, 5]} /><spotLight angle={2} castShadow shadow-mapSize={[1000, 1024]} /><mesh><bufferGeometry><bufferAttribute args={[new Float32Array(9), 0, true]} /></bufferGeometry><meshPhysicalMaterial map={fuzzRuleTexture} clearcoat={2} opacity={0.5} /></mesh><texture repeat={[4, 3]} /></FuzzRuleCanvas>; };`,
  `import { InstancedMesh as FuzzRuleInstancedMesh, Matrix4 as FuzzRuleMatrix, WebGLRenderer as FuzzRuleWebGLRenderer, WebGLRenderTarget as FuzzRuleWebGLRenderTarget } from "three"; const fuzzRuleRenderer = new FuzzRuleWebGLRenderer(); const fuzzRuleOffscreenTarget = new FuzzRuleWebGLRenderTarget(64, 64); const fuzzRuleInstances = new FuzzRuleInstancedMesh(geometry, material, 500); const fuzzRuleMatrix = new FuzzRuleMatrix(); fuzzRuleRenderer.setRenderTarget(fuzzRuleOffscreenTarget); fuzzRuleInstances.setMatrixAt(0, fuzzRuleMatrix); fuzzRuleInstances.setMorphAt(0, sourceMesh); fuzzRuleRenderer.setAnimationLoop(() => { for (let fuzzRuleIndex = 0; fuzzRuleIndex < 500; fuzzRuleIndex += 1) fuzzRuleInstances.setMatrixAt(fuzzRuleIndex, fuzzRuleMatrix); fuzzRuleRenderer.readRenderTargetPixels(fuzzRuleOffscreenTarget, 0, 0, 1, 1, pixels); });`,
  `import * as FuzzThreeCorpusClosedThree from "three"; const fuzzThreeCorpusClosedRenderer = new FuzzThreeCorpusClosedThree.WebGLRenderer(); const fuzzThreeCorpusClosedCamera = new FuzzThreeCorpusClosedThree.PerspectiveCamera(); const fuzzThreeCorpusClosedTexture = new FuzzThreeCorpusClosedThree.Texture(); const fuzzThreeCorpusClosedGeometry = new FuzzThreeCorpusClosedThree.BufferGeometry(); fuzzThreeCorpusClosedGeometry.setAttribute("position", new FuzzThreeCorpusClosedThree.BufferAttribute(new Float32Array(9), 3)); fuzzThreeCorpusClosedGeometry.setAttribute("uv", new FuzzThreeCorpusClosedThree.BufferAttribute(new Float32Array(6), 2)); fuzzThreeCorpusClosedGeometry.computeVertexNormals(); const fuzzThreeCorpusClosedMaterial = new FuzzThreeCorpusClosedThree.MeshStandardMaterial({ map: fuzzThreeCorpusClosedTexture, normalMap: fuzzThreeCorpusClosedTexture, metalness: 0.9 }); const fuzzThreeCorpusClosedScene = new FuzzThreeCorpusClosedThree.Scene(); fuzzThreeCorpusClosedScene.environment = fuzzThreeCorpusClosedTexture; fuzzThreeCorpusClosedScene.add(new FuzzThreeCorpusClosedThree.Mesh(fuzzThreeCorpusClosedGeometry, fuzzThreeCorpusClosedMaterial)); fuzzThreeCorpusClosedRenderer.render(fuzzThreeCorpusClosedScene, fuzzThreeCorpusClosedCamera);`,
  `import * as FuzzThreeCorpusDefectThree from "three"; const fuzzThreeCorpusDefectRenderer = new FuzzThreeCorpusDefectThree.WebGLRenderer(); const fuzzThreeCorpusDefectCamera = new FuzzThreeCorpusDefectThree.PerspectiveCamera(); const fuzzThreeCorpusDefectTexture = new FuzzThreeCorpusDefectThree.Texture(); const fuzzThreeCorpusDefectGeometry = new FuzzThreeCorpusDefectThree.BufferGeometry(); fuzzThreeCorpusDefectGeometry.setAttribute("position", new FuzzThreeCorpusDefectThree.BufferAttribute(new Float32Array(9), 3)); const fuzzThreeCorpusDefectMaterial = new FuzzThreeCorpusDefectThree.MeshStandardMaterial({ map: fuzzThreeCorpusDefectTexture, normalMap: fuzzThreeCorpusDefectTexture, metalness: 0.9 }); const fuzzThreeCorpusDefectScene = new FuzzThreeCorpusDefectThree.Scene(); fuzzThreeCorpusDefectScene.add(new FuzzThreeCorpusDefectThree.Mesh(fuzzThreeCorpusDefectGeometry, fuzzThreeCorpusDefectMaterial)); fuzzThreeCorpusDefectRenderer.render(fuzzThreeCorpusDefectScene, fuzzThreeCorpusDefectCamera);`,
  `import { BufferGeometry as FuzzThreeCorpusInterleavedGeometry, InterleavedBuffer as FuzzThreeCorpusInterleavedBuffer, InterleavedBufferAttribute as FuzzThreeCorpusInterleavedAttribute, Mesh as FuzzThreeCorpusInterleavedMesh, MeshStandardMaterial as FuzzThreeCorpusInterleavedMaterial, PerspectiveCamera as FuzzThreeCorpusInterleavedCamera, Scene as FuzzThreeCorpusInterleavedScene, Texture as FuzzThreeCorpusInterleavedTexture, WebGLRenderer as FuzzThreeCorpusInterleavedRenderer } from "three"; const fuzzThreeCorpusInterleavedRenderer = new FuzzThreeCorpusInterleavedRenderer(); const fuzzThreeCorpusInterleavedCamera = new FuzzThreeCorpusInterleavedCamera(); const fuzzThreeCorpusInterleavedTexture = new FuzzThreeCorpusInterleavedTexture(); const fuzzThreeCorpusInterleavedBuffer = new FuzzThreeCorpusInterleavedBuffer(new Float32Array(24), 8); const fuzzThreeCorpusInterleavedGeometry = new FuzzThreeCorpusInterleavedGeometry(); fuzzThreeCorpusInterleavedGeometry.setAttribute("position", new FuzzThreeCorpusInterleavedAttribute(fuzzThreeCorpusInterleavedBuffer, 3, 0)); fuzzThreeCorpusInterleavedGeometry.setAttribute("normal", new FuzzThreeCorpusInterleavedAttribute(fuzzThreeCorpusInterleavedBuffer, 3, 3)); fuzzThreeCorpusInterleavedGeometry.setAttribute("uv", new FuzzThreeCorpusInterleavedAttribute(fuzzThreeCorpusInterleavedBuffer, 2, 6)); const fuzzThreeCorpusInterleavedScene = new FuzzThreeCorpusInterleavedScene(); fuzzThreeCorpusInterleavedScene.environment = fuzzThreeCorpusInterleavedTexture; fuzzThreeCorpusInterleavedScene.add(new FuzzThreeCorpusInterleavedMesh(fuzzThreeCorpusInterleavedGeometry, new FuzzThreeCorpusInterleavedMaterial({ map: fuzzThreeCorpusInterleavedTexture, normalMap: fuzzThreeCorpusInterleavedTexture, metalness: 1 }))); fuzzThreeCorpusInterleavedRenderer.render(fuzzThreeCorpusInterleavedScene, fuzzThreeCorpusInterleavedCamera);`,
  `import * as FuzzThreeCorpusEnvironmentThree from "three"; const fuzzThreeCorpusEnvironmentRenderer = new FuzzThreeCorpusEnvironmentThree.WebGLRenderer(); const fuzzThreeCorpusEnvironmentCamera = new FuzzThreeCorpusEnvironmentThree.PerspectiveCamera(); const fuzzThreeCorpusEnvironmentScene = new FuzzThreeCorpusEnvironmentThree.Scene(); const fuzzThreeCorpusEnvironmentPmrem = new FuzzThreeCorpusEnvironmentThree.PMREMGenerator(fuzzThreeCorpusEnvironmentRenderer); fuzzThreeCorpusEnvironmentScene.environment = fuzzThreeCorpusEnvironmentPmrem.fromEquirectangular(new FuzzThreeCorpusEnvironmentThree.Texture()).texture; fuzzThreeCorpusEnvironmentScene.add(new FuzzThreeCorpusEnvironmentThree.Mesh(new FuzzThreeCorpusEnvironmentThree.BoxGeometry(), new FuzzThreeCorpusEnvironmentThree.MeshStandardMaterial({ metalness: 1 }))); fuzzThreeCorpusEnvironmentRenderer.render(fuzzThreeCorpusEnvironmentScene, fuzzThreeCorpusEnvironmentCamera);`,
  `import * as FuzzThreeCorpusHelperThree from "three"; const buildFuzzThreeCorpusGeometry = () => new FuzzThreeCorpusHelperThree.BufferGeometry(); const buildFuzzThreeCorpusMaterial = (surface) => new FuzzThreeCorpusHelperThree.MeshStandardMaterial({ ...surface }); export class FuzzThreeCorpusStage { scene = new FuzzThreeCorpusHelperThree.Scene(); constructor(renderer, camera, surface) { const geometry = buildFuzzThreeCorpusGeometry(); const material = buildFuzzThreeCorpusMaterial(surface); this.scene.add(new FuzzThreeCorpusHelperThree.Mesh(geometry, [material, buildFuzzThreeCorpusMaterial(surface)])); renderer.render(this.scene, camera); } applyEnvironment(environment) { this.scene.environment = environment; } }`,
  `import * as FuzzThreeCorpusDynamicThree from "three"; const fuzzThreeCorpusDynamicRenderer = new FuzzThreeCorpusDynamicThree.WebGLRenderer(); const fuzzThreeCorpusDynamicCamera = new FuzzThreeCorpusDynamicThree.PerspectiveCamera(); const fuzzThreeCorpusDynamicGeometry = new FuzzThreeCorpusDynamicThree.BufferGeometry(); fuzzThreeCorpusDynamicGeometry.setAttribute("position", new FuzzThreeCorpusDynamicThree.BufferAttribute(new Float32Array(9), 3)); const fuzzThreeCorpusDynamicMaterial = new FuzzThreeCorpusDynamicThree.MeshStandardMaterial(); fuzzThreeCorpusDynamicMaterial.map = textures.map; fuzzThreeCorpusDynamicMaterial.normalMap = textures.normalMap; fuzzThreeCorpusDynamicMaterial.metalness = quality.metalness; const fuzzThreeCorpusDynamicScene = new FuzzThreeCorpusDynamicThree.Scene(); fuzzThreeCorpusDynamicScene.environment = assets.environment; fuzzThreeCorpusDynamicScene.add(new FuzzThreeCorpusDynamicThree.Mesh(fuzzThreeCorpusDynamicGeometry, fuzzThreeCorpusDynamicMaterial)); fuzzThreeCorpusDynamicRenderer.render(fuzzThreeCorpusDynamicScene, fuzzThreeCorpusDynamicCamera);`,
  `import { createBrowserRouter as createFuzzRouter, NavLink as FuzzResourceLink, useNavigate as useFuzzNavigate } from "react-router"; createFuzzRouter([{ Component: () => <main />, children: [{ path: "child", element: <div /> }] }]); export const FuzzRouterDiagnostics = () => { const fuzzNavigate = useFuzzNavigate(); fuzzNavigate("/next"); return <FuzzResourceLink to="/guide.pdf">Guide</FuzzResourceLink>; };`,
  `export const FuzzExternalLocationInvalidator = () => { const [revision, setRevision] = useState(0); const currentPath = window.location.pathname; const navigate = () => { window.history.pushState({}, "", "/next"); setRevision((previous) => previous + 1); }; return <button onClick={navigate}>{currentPath}</button>; }; export const FuzzBatchedExternalLocationInvalidator = () => { const [revision, setRevision] = useState(0); const currentPath = window.location.pathname; const navigate = () => { setRevision((previous) => previous + 1); window.history.pushState({}, "", "/next"); }; return <button onClick={navigate}>{currentPath}</button>; }; export const FuzzUnrelatedLocationSetter = () => { const [logged, setLogged] = useState(false); return <button onClick={() => setLogged(true)}>{window.location.pathname}</button>; }; export const FuzzShadowedLocationInvalidator = ({ window }) => { const [logged, setLogged] = useState(false); const navigate = () => { window.history.pushState({}, "", "/next"); setLogged(true); }; return <button onClick={navigate}>{window.location.pathname}</button>; };`,
  `export const FuzzTypedReactEventInvalidator = () => { const [revision, setRevision] = useState(0); const handleClick = (useCallback(() => { setRevision((previous) => previous + 1); history.pushState({}, "", "/next"); }, []) satisfies React.MouseEventHandler<HTMLButtonElement>); return <button onClick={handleClick}>{location.pathname}</button>; };`,
  `export const FuzzUseCallbackLocationListener = () => { const [revision, setRevision] = useState(0); const onPopState = useCallback(() => setRevision((previous) => previous + 1), []); useEffect(() => { window.addEventListener("popstate", onPopState); return () => window.removeEventListener("popstate", onPopState); }, [onPopState]); return <output>{location.pathname}</output>; }; export const FuzzDeferredUseCallbackLocationHelper = () => { const [logged, setLogged] = useState(false); const navigate = useCallback(() => setTimeout(() => history.pushState({}, "", "/next"), 0), []); return <button onClick={() => { navigate(); setLogged(true); }}>{location.pathname}</button>; };`,
  `export const FuzzWrappedLocationReader = () => { const [revision, setRevision] = useState(0); const readLocation = () => window.location.pathname; const readPath = (useCallback(readLocation as (() => string), []) satisfies (() => string)); const navigate = () => { history.pushState({}, "", "/next"); setRevision((previous) => previous + 1); }; return <button onClick={navigate}>{readPath()}</button>; }; export const FuzzMutableLocationSnapshot = () => { const [revision, setRevision] = useState(0); let path = window.location.pathname; path = "/fixed"; const navigate = () => { history.pushState({}, "", "/next"); setRevision((previous) => previous + 1); }; return <button onClick={navigate}>{path}</button>; };`,
  `export const FuzzReadonlySetterAliasLocationInvalidator = () => { const [revision, setRevision] = useState(0); const bump = (setRevision satisfies typeof setRevision); const navigate = useCallback(() => { history.pushState({}, "", "/next"); (bump satisfies typeof bump)((previous) => previous + 1); }, [bump]); const reset = () => { void revision; setRevision(0); }; return <><button onClick={navigate}>Go</button><button onClick={reset}>Reset</button><output>{location.pathname}</output></>; }; export const FuzzDeferredReadonlySetterAliasLocationInvalidator = () => { const [revision, setRevision] = useState(0); const navigate = () => { history.pushState({}, "", "/next"); bump((previous) => previous + 1); }; const bump = setRevision; const reset = () => { void revision; setRevision(0); }; return <><button onClick={navigate}>Go</button><button onClick={reset}>Reset</button><output>{location.pathname}</output></>; }; export const FuzzStoredInlineHandlerBeforeAlias = () => { const [revision, setRevision] = useState(0); const element = <button onClick={() => { history.pushState({}, "", "/next"); bump((previous) => previous + 1); }}>Go</button>; const bump = setRevision; const reset = () => { void revision; setRevision(0); }; return <>{element}<button onClick={reset}>Reset</button><output>{location.pathname}</output></>; }; export const FuzzPostRenderEffectSetterAlias = () => { const [revision, setRevision] = useState(0); useEffect(() => { history.pushState({}, "", "/next"); bump((previous) => previous + 1); }, []); const bump = setRevision; const reset = () => { void revision; setRevision(0); }; return <button onClick={reset}>{location.pathname}</button>; }; export const FuzzReadonlyValueAliasEscape = () => { const [revision, setRevision] = useState(0); const navigate = () => { history.pushState({}, "", "/next"); bump((previous) => previous + 1); }; const handler = useCallback(navigate, []); const bump = setRevision; const reset = () => { void revision; setRevision(0); }; return <><button onClick={handler}>Go</button><button onClick={reset}>Reset</button><output>{location.pathname}</output></>; }; export const FuzzEffectEarlyReturnBeforeSetterAlias = ({ shouldReturn }) => { const [revision, setRevision] = useState(0); const reset = () => { void revision; setRevision(0); }; useEffect(() => { history.pushState({}, "", "/next"); bump((previous) => previous + 1); }, []); if (shouldReturn) return <button onClick={reset}>{location.pathname}</button>; const bump = setRevision; return <button onClick={reset}>{location.pathname}</button>; }; export const FuzzMutableSetterAliasLocationInvalidator = () => { const [revision, setRevision] = useState(0); let bump = setRevision; bump = () => undefined; const navigate = () => { history.pushState({}, "", "/next"); bump((previous) => previous + 1); }; const reset = () => { void revision; setRevision(0); }; return <><button onClick={navigate}>Go</button><button onClick={reset}>Reset</button><output>{location.pathname}</output></>; }; export const FuzzUninitializedSetterAliasLocationInvalidator = () => { const [revision, setRevision] = useState(0); const navigate = () => { history.pushState({}, "", "/next"); bump((previous) => previous + 1); const bump = setRevision; }; const reset = () => { void revision; setRevision(0); }; return <><button onClick={navigate}>Go</button><button onClick={reset}>Reset</button><output>{location.pathname}</output></>; };`,
  `export const FuzzArrayStoredInlineHandler = () => { const [revision, setRevision] = useState(0); const elements = [<button onClick={() => { history.pushState({}, "", "/next"); bump((previous) => previous + 1); }}>Go</button>]; const bump = setRevision; const reset = () => { void revision; setRevision(0); }; return <><button onClick={reset}>Reset</button>{elements}<output>{location.pathname}</output></>; }; export const FuzzObjectStoredInlineHandler = () => { const [revision, setRevision] = useState(0); const views = { main: <button onClick={() => { history.pushState({}, "", "/next"); bump((previous) => previous + 1); }}>Go</button> }; const bump = setRevision; const reset = () => { void revision; setRevision(0); }; return <><button onClick={reset}>Reset</button>{views.main}<output>{location.pathname}</output></>; }; export const FuzzConditionalStoredInlineHandler = ({ enabled }) => { const [revision, setRevision] = useState(0); const element = enabled ? <button onClick={() => { history.pushState({}, "", "/next"); bump((previous) => previous + 1); }}>Go</button> : null; const bump = setRevision; const reset = () => { void revision; setRevision(0); }; return <><button onClick={reset}>Reset</button>{element}<output>{location.pathname}</output></>; }; export const FuzzLogicalStoredInlineHandler = ({ enabled }) => { const [revision, setRevision] = useState(0); const element = enabled && <button onClick={() => { history.pushState({}, "", "/next"); bump((previous) => previous + 1); }}>Go</button>; const bump = setRevision; const reset = () => { void revision; setRevision(0); }; return <><button onClick={reset}>Reset</button>{element}<output>{location.pathname}</output></>; }; export const FuzzEscapedArrayStoredInlineHandler = () => { const [revision, setRevision] = useState(0); const elements = [<button onClick={() => { history.pushState({}, "", "/next"); bump((previous) => previous + 1); }}>Go</button>]; registerElements(elements); const bump = setRevision; const reset = () => { void revision; setRevision(0); }; return <><button onClick={reset}>Reset</button>{elements}<output>{location.pathname}</output></>; }; export const FuzzMutatedArrayStoredInlineHandler = () => { const [revision, setRevision] = useState(0); const elements = [<button onClick={() => { history.pushState({}, "", "/next"); bump((previous) => previous + 1); }}>Go</button>]; const bump = setRevision; elements.pop(); const reset = () => { void revision; setRevision(0); }; return <><button onClick={reset}>Reset</button>{elements}<output>{location.pathname}</output></>; };`,
  `export const FuzzWrappedSynchronousLocationCallback = () => { const [revision, setRevision] = useState(0); const navigate = () => ["/next"].forEach(((nextPath) => { history.pushState({}, "", nextPath); }) satisfies ((nextPath: string) => void)); const currentPaths = [0].map(((index) => location.pathname) satisfies ((index: number) => string)); const handleClick = () => { navigate(); setRevision((previous) => previous + 1); }; return <button onClick={handleClick}>{currentPaths.join("")}</button>; }; export const FuzzUserlandWrappedLocationHandler = () => { const [logged, setLogged] = useState(false); const defer = (callback) => () => queueMicrotask(callback); const handleClick = defer(() => { setLogged(true); history.pushState({}, "", "/next"); }); return <button onClick={handleClick}>{location.pathname}</button>; };`,
  `export const FuzzAsyncPrefixLocationInvalidator = () => { const [revision, setRevision] = useState(0); const navigate = async () => { setRevision((previous) => previous + 1); history.pushState({}, "", "/next"); await Promise.resolve(); }; const reset = () => { void revision; setRevision(0); }; return <><button onClick={navigate}>{location.pathname}</button><button onClick={reset}>Reset</button></>; }; export const FuzzPostSuspensionLocationInvalidator = () => { const [revision, setRevision] = useState(0); const navigate = async () => { setRevision((previous) => previous + 1); await Promise.resolve(); history.pushState({}, "", "/next"); }; const reset = () => { void revision; setRevision(0); }; return <><button onClick={navigate}>{location.pathname}</button><button onClick={reset}>Reset</button></>; };`,
  `export const FuzzNestedLocationMutationSetter = () => { const [revision, setRevision] = useState(0); const navigate = () => { history.pushState({}, "", String(setRevision((previous) => previous + 1))); }; return <Router onNavigate={navigate}>{location.pathname}</Router>; }; export const FuzzBatchedNestedLocationMutationSetter = () => { const [revision, setRevision] = useState(0); const navigate = () => { history.pushState({}, "", String(setRevision((previous) => previous + 1))); }; return <button onClick={navigate}>{location.pathname}</button>; };`,
  `export const FuzzSequenceStoredInlineHandler = () => { const [revision, setRevision] = useState(0); const element = (undefined, <button onClick={() => { history.pushState({}, "", "/next"); bump((previous) => previous + 1); }}>Go</button>); const bump = setRevision; const reset = () => { void revision; setRevision(0); }; return <>{element}<button onClick={reset}>Reset</button><output>{location.pathname}</output></>; }; export const FuzzNonFinalSequenceStoredInlineHandler = () => { const [revision, setRevision] = useState(0); const element = (<button onClick={() => { history.pushState({}, "", "/next"); bump((previous) => previous + 1); }}>Go</button>, <span>Done</span>); const bump = setRevision; const reset = () => { void revision; setRevision(0); }; return <>{element}<button onClick={reset}>Reset</button><output>{location.pathname}</output></>; };`,
  `export const FuzzNestedStoredJsxHandler = () => { const [revision, setRevision] = useState(0); const view = <section><><button onClick={() => { history.pushState({}, "", "/next"); bump((previous) => previous + 1); }}>Go</button></></section>; const bump = setRevision; const reset = () => { void revision; setRevision(0); }; return <>{view}<button onClick={reset}>Reset</button><output>{location.pathname}</output></>; }; export const FuzzEscapedNestedStoredJsxHandler = () => { const [revision, setRevision] = useState(0); const view = <section><><button onClick={() => { history.pushState({}, "", "/next"); bump((previous) => previous + 1); }}>Go</button></></section>; registerElement(view); const bump = setRevision; const reset = () => { void revision; setRevision(0); }; return <button onClick={reset}>{location.pathname}</button>; };`,
  `export const createFuzzTeam = async (ownerId: string) => { await supabase.from("teams").insert({ ownerId, role: "admin" }); };`,
  `import { motion as FuzzCreatedMotion, motionValue as fuzzMotionValue, useMotionValue as useFuzzMotionValue, useTransform as useFuzzTransform } from "motion/react"; export const FuzzCreatedPanel = () => { const DynamicPanel = FuzzCreatedMotion.create("section"); const progress = fuzzMotionValue(0); const liveProgress = useFuzzMotionValue(0); liveProgress.on("change", console.log); useFuzzTransform(liveProgress, [0, 0.5, 1], [0, 1]); return <DynamicPanel animate={{ opacity: [0, 1, 0] }} transition={{ times: [0, 1] }} />; }; export const FuzzHoverReveal = () => <FuzzCreatedMotion.button initial={{ opacity: 0 }} whileHover={{ opacity: 1 }} />;`,
  `import { AnimatePresence as FuzzAnimatePresence } from "motion/react"; export const FuzzPresenceKeys = () => <FuzzAnimatePresence><Panel /><Panel /></FuzzAnimatePresence>; export const FuzzPresenceWait = () => <FuzzAnimatePresence mode="wait"><Panel key="a" /><Panel key="b" /></FuzzAnimatePresence>;`,
  `import { TabsTrigger as FuzzTabsTrigger } from "./tabs"; export const FuzzDetachedTabsTrigger = () => <FuzzTabsTrigger value="a" />;`,
  `import { ImageResponse as FuzzImageResponse } from "next/og"; export const FuzzPostcardLayout = ({ url }) => <img src={url} alt="" />; export const FuzzPostcardRoute = () => new FuzzImageResponse(FuzzPostcardLayout({ url }));`,
  `import { render as fuzzRender } from "@testing-library/react"; it("mounts a one-shot ref harness", () => { const FuzzOneShotRefTarget = () => { const targetRef = React.createRef(); return <FuzzFocusTrap targetRef={targetRef}><button ref={targetRef}>Target</button></FuzzFocusTrap>; }; fuzzRender(<FuzzOneShotRefTarget />); });`,
  `import { render as fuzzRenderWithTypeWrapper } from "@testing-library/react"; it("mounts a type-wrapped one-shot ref harness", () => { const FuzzTypeWrappedOneShotRefTarget = () => { const targetRef = React.createRef(); return <FuzzFocusTrap targetRef={targetRef}><button ref={targetRef}>Target</button></FuzzFocusTrap>; }; fuzzRenderWithTypeWrapper((<FuzzTypeWrappedOneShotRefTarget />) as React.ReactElement); });`,
  `import { render as fuzzRenderWithDefaults } from "@testing-library/react"; it("rejects executable one-shot defaults", () => { const FuzzOneShotDefaultTarget = (props = fuzzObserveRender()) => { const targetRef = React.createRef(); return <FuzzFocusTrap targetRef={targetRef}><button ref={targetRef}>Target</button></FuzzFocusTrap>; }; fuzzRenderWithDefaults(<FuzzOneShotDefaultTarget />); });`,
  `export function useFuzzCountryOptions() { return []; } export function FuzzCountryPickerSheet() { return <div />; }`,
  `import { test as fuzzTest } from "vitest"; import { FuzzProductComponent } from "./product-component"; fuzzTest("forwards a local fixture", () => { render(<FuzzProductComponent fixture={<img src="/fixture.png" />} />); });`,
  `import { test as fuzzTableTest } from "vitest"; import { FuzzTableProduct } from "./table-product"; fuzzTableTest.only.each([["image"]])("forwards %s content", () => { render(<FuzzTableProduct fixture={<img src="/fixture.png" />} />); });`,
  `import { test as fuzzTaggedTableTest } from "vitest"; import { FuzzTaggedTableProduct } from "./tagged-table-product"; fuzzTaggedTableTest.each\`kind | fixture\nimage | image\`("forwards $kind content", () => { render(<FuzzTaggedTableProduct fixture={<img src="/fixture.png" />} />); });`,
  `import { test as fuzzProviderTest } from "vitest"; import { FuzzProductProvider } from "./product-provider"; fuzzProviderTest("renders direct content", () => { render(<FuzzProductProvider><img src="/subject.png" /></FuzzProductProvider>); });`,
  `import { test as fuzzProviderChildrenTest } from "vitest"; import { FuzzChildrenProvider } from "./children-provider"; fuzzProviderChildrenTest("renders direct children", () => { render(<FuzzChildrenProvider children={<img src="/subject.png" />} />); });`,
  `import { motion as FuzzMotion } from "framer-motion"; export const FuzzMotionPanel = () => <FuzzMotion.div animate={{ x: 120 }}>moving</FuzzMotion.div>;`,
  `import { motion as FuzzMenuMotion } from "motion/react"; export const FuzzScaleMenu = () => <FuzzMenuMotion.div role="menu" initial={{ scale: 0.96 }} animate={{ scale: 1 }} />;`,
  `import { Search as FuzzLucideSearch } from "lucide-react"; import { HomeIcon as FuzzHeroHome } from "@heroicons/react/24/outline"; export const FuzzMixedIconToolbar = () => <><FuzzLucideSearch /><FuzzHeroHome /></>;`,
  `import { motion as FuzzScaleMotion } from "framer-motion"; export const FuzzScaleEntry = () => <FuzzScaleMotion.div initial={{ scale: 0 }} animate={{ scale: 1 }}>enter</FuzzScaleMotion.div>;`,
  `import { motion as FuzzStaggerMotion, stagger as fuzzStagger } from "motion/react"; export const FuzzStaggerList = () => <FuzzStaggerMotion.ul transition={{ delayChildren: fuzzStagger(0.15) }} />;`,
  `import { div as fuzzMotionDiv, span as FuzzMotionSpan } from "framer-motion/m"; export const FuzzIntrinsicScaleCollision = () => <fuzzMotionDiv initial={{ scale: 0 }} />; export const FuzzProvenScaleTag = () => <FuzzMotionSpan initial={{ scale: 0 }} />;`,
  `import { createRoot as mountFuzzRoot } from "react-dom/client"; export const FuzzRootApp = () => <div />; export const fuzzRootConfig = getConfig(); const fuzzApplicationRoot = mountFuzzRoot(document.body); fuzzApplicationRoot.render(<FuzzRootApp />);`,
  `const GLOBAL_CACHE = new Map<string, unknown>();`,
  `class FuzzProtocolRegistry { static contextTypes = new Set(["json", "text"]); static childContextTypes = new Map(); getChildContext() { return { protocol: "json" }; } } const FuzzSchemaRegistry = {}; FuzzSchemaRegistry.contextTypes = new Set(["json", "text"]);`,
  `const fuzzLeftItems = ["a", "b"]; const fuzzRightItems = ["a", "b"]; const fuzzItemsMatch = fuzzLeftItems.every((item, index) => item === fuzzRightItems[index]);`,
  `const FuzzLargeTextThreshold = 50_000; const FuzzLargeTextCodeBlock = ({ children }) => { if (typeof children === "string" && children.length > FuzzLargeTextThreshold) return <VirtualizedCode text={children} />; return <pre>{children}</pre>; }; const FuzzPolymorphicChildPanel = ({ children }) => typeof children === "string" ? <span>{children}</span> : <div>{children}</div>;`,
  `const FuzzMemoList = React.memo(({ items }) => <div>{items.length}</div>, (previousProps, nextProps) => previousProps.items.length === nextProps.items.length); const FuzzDefaultList = ({ items = [] }) => <FuzzMemoList items={items} />;`,
  `const FuzzDefaultComparedObject = React.memo(({ foo }) => <div>{foo.label}</div>); const FuzzDefaultComparedObjectHost = ({ label }) => <FuzzDefaultComparedObject foo={{ label }} payload={[label]} />;`,
  `const FuzzMemoizedPropConsumer = memo(() => null); const FuzzMemoizedPropHost = () => <FuzzMemoizedPropConsumer prop={() => true} marker={<span>marker</span>} />; const FuzzBlockingScript = () => <script src="https://widget.example.com/embed.js" />;`,
  `import { FlatList as FuzzMappedList } from "react-native"; function FuzzStaticJsxPanel() { const fuzzStaticIcon = <svg><path /></svg>; return <div>{fuzzStaticIcon}</div>; } const FuzzDefaultItemsConsumer = memo(({ items }) => <div>{items.length}</div>); const FuzzDefaultItemsHost = ({ items = [] }) => <FuzzDefaultItemsConsumer items={items} />; const FuzzMappedListHost = ({ items }) => <FuzzMappedList data={items.map((item) => item.id)} renderItem={renderItem} />;`,
  `import { useEffect as useFuzzDependencyEffect } from "react"; import { useSelector as useFuzzSelector } from "react-redux"; const FuzzDependencyAndReduxHost = () => { useFuzzDependencyEffect(() => {}, [{}]); const fuzzDerivedItems = useFuzzSelector((state) => state.items.map((item) => item.id)); const fuzzCollection = useFuzzSelector((state) => ({ items: state.items })); return <div>{fuzzDerivedItems.length + fuzzCollection.items.length}</div>; };`,
  `const FuzzEffectEventHost = ({ delay, onSearch }) => { useEffect(() => { const timeoutId = setTimeout(() => onSearch("done"), delay); return () => clearTimeout(timeoutId); }, [delay, onSearch]); return null; }; function FuzzTransitionHost() { const [isLoading, setIsLoading] = useState(false); const toggleLoading = () => setIsLoading(true); return <button onClick={toggleLoading}>{isLoading ? "Loading" : "Go"}</button>; } function FuzzMemoEarlyReturnHost({ loading }) { const content = useMemo(() => <Heavy />, []); if (loading) return null; return <div>{content}</div>; }`,
  `interface FuzzPluginProps { addModule: (name: string) => void; } interface FuzzPlugin { (props: FuzzPluginProps): void; } interface FuzzPluginConfig { modules: string[]; } const FuzzEventsHarnessPlugin = ({ addModule }: FuzzPluginProps): void => { addModule("fuzz-events"); }; const fuzzInstallPlugins = (plugins: readonly FuzzPlugin[]): string[] => { const config: FuzzPluginConfig = { modules: [] }; const addModule = (name: string): void => { config.modules.push(name); }; plugins.forEach((plugin) => plugin({ addModule })); return config.modules; }; const fuzzPluginModules = fuzzInstallPlugins([FuzzEventsHarnessPlugin]);`,
  `const useFuzzCollection = (items: readonly string[]) => { items.forEach((item) => consume(item)); }; const useFuzzCallback = (onVisit: (item: string) => void) => { onVisit(String(value)); };`,
  `const FuzzPropTypesPanel = ({ value }) => <div>{value}</div>; FuzzPropTypesPanel.propTypes = { value: () => true };`,
  `const FuzzDefaultPropsPanel = ({ value }) => <div>{value}</div>; FuzzDefaultPropsPanel.defaultProps = { value: "fallback" };`,
  `function FuzzNestedWritePanel() { return <div />; } function unusedFuzzNestedWrite() { FuzzNestedWritePanel = () => null; } FuzzNestedWritePanel.propTypes = { value: () => true };`,
  `function FuzzReturnedLabel() { let output = "label"; function unusedFuzzOutputWrite() { output = <div />; } return output; } FuzzReturnedLabel.propTypes = { value: () => true };`,
  `function FuzzExitedWrite(condition: boolean) { let output; if (condition) { output = <div />; return "label"; } return output; } FuzzExitedWrite.propTypes = { value: () => true };`,
  `const FuzzRenamedChildrenPanel = ({ children: content = null }) => content; FuzzRenamedChildrenPanel.propTypes = { children: () => true };`,
  `const FuzzNestedChildrenSchema = ({ children: { value } }) => value; FuzzNestedChildrenSchema.propTypes = { value: () => true };`,
  `const FuzzReassignedChildrenSchema = ({ children }) => { children = { value: true }; return children; }; FuzzReassignedChildrenSchema.propTypes = { value: () => true };`,
  `const FuzzCallbackSchema = (items) => items.some((item) => <span>{item}</span>); FuzzCallbackSchema.propTypes = { value: () => true };`,
  `let moduleMutableState = 0;`,
  `const ThemeContext = React.createContext({ mode: "light" });`,
  `const ItemsContext = React.createContext(null);`,
  `import { FuzzImportedContext } from "./fuzz-context"; export const FuzzImportedContextConsumer = () => { const value = {}; return <FuzzImportedContext value={value} />; };`,
  `var FuzzRedeclaredContext = React.createContext(null); var FuzzRedeclaredContext = FuzzImportedContext; export const FuzzRedeclaredContextConsumer = () => <FuzzRedeclaredContext value={{ mode: "dark" }} />;`,
  `export const FuzzNamedContextCallback = ({ theme, children }) => React.useMemo(function BuildFuzzContext() { const value = { theme }; return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>; }, [theme, children]);`,
  `export const DynamicChart = dynamic(() => import("./chart"), { ssr: false });`,
  `const canUseDOM = typeof window !== "undefined";`,
  `const isServer = typeof window === "undefined";`,
  `const INITIAL_WIDTH = typeof window !== "undefined" ? window.innerWidth : 0;`,
  `const STARTUP_TIMESTAMP = Date.now();`,
  `const RENDERED_AT = Date.now();`,
  `const SESSION_SEED = Math.random();`,
  `const USER_AGENT = typeof navigator === "undefined" ? "" : navigator.userAgent;`,
  `const StyledButton = styled.button\`color: \${(styledProps) => (styledProps.$active ? "red" : "gray")};\`;`,
  `const StyledInput = styled.input<{ $error: boolean }>\`border: 1px solid \${(styledProps) => (styledProps.$error ? "red" : "gray")}; border: 2px dashed blue;\`;`,
  `const SECRET_KEY = "sk-live-abc123def456ghi789jkl012mno345";`,
  `const fuzzValidationSecret = "SECRET_DO_NOT_PASS_THIS_OR_YOU_WILL_BE_FIRED";`,
  `const FUZZ_DATABASE_URL = process.env.DATABASE_URL;`,
  `/** process.env.DATABASE_URL */ const FuzzGeneratedDatabaseClient = {};`,
  `const FuzzProcessName = "process"; const FuzzDatabaseKeyName = "DATABASE_URL"; const FuzzDocumentationUrl = "https://example.com";`,
  `const ARROW_KEYS = new Set(["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"]);`,
  `export const STATIC_STYLED_ELEMENT = <div style={{ display: "flex", width: "100%", height: "100%", alignItems: "center", justifyContent: "center", flexDirection: "column", backgroundColor: "white", fontSize: 64 }} />;`,
  `const defaults = { title: "untitled", pageSize: 20 };`,
  `reaction(() => store.value, (next) => persist(next));`,
  `let sharedSnapshot = "idle"; const snapshotListeners = new Set(); function subscribeSnapshot(listener) { snapshotListeners.add(listener); return () => snapshotListeners.delete(listener); }`,
  `const useFuzzDocumentEvents = (callback = () => {}, dependencies = []) => { useEffect(() => callback(), [callback, dependencies]); };`,
  `const useFuzzDocumentEventOptions = ({ callback }) => { useEffect(callback, [callback]); };`,
  `const FuzzPolyfillScript = () => <script src="https://polyfill.io/v3/polyfill.min.js" />;`,
  `import FuzzRawMarkdown from "react-markdown"; import fuzzRawPlugin from "rehype-raw"; export const FuzzRawMarkdownPreview = ({ value }) => <FuzzRawMarkdown rehypePlugins={[fuzzRawPlugin]}>{String(value)}</FuzzRawMarkdown>;`,
  `import fuzzKatex from "katex"; const renderFuzzMathToHtml = (value) => { try { return fuzzKatex.renderToString(value, { throwOnError: false }); } catch { return value; } }; export const FuzzMathPreview = ({ value }) => <span dangerouslySetInnerHTML={{ __html: renderFuzzMathToHtml(value) }} />;`,
  `import fuzzKatexDescriptor from "katex"; const fuzzKatexOptions = { trust: true }; Reflect.defineProperty(fuzzKatexOptions, "trust", { value: false }); export const FuzzSafeMathPreview = ({ value }) => <span dangerouslySetInnerHTML={{ __html: fuzzKatexDescriptor.renderToString(value, fuzzKatexOptions) }} />;`,
  `import fuzzKatexDescriptorMap from "katex"; Object.defineProperties(fuzzKatexDescriptorMap, { version: { value: "1" } }); export const FuzzDescriptorMapMathPreview = ({ value }) => <span dangerouslySetInnerHTML={{ __html: fuzzKatexDescriptorMap.renderToString(value) }} />;`,
  `import fuzzKatexSanitizer from "katex"; import fuzzPurifier from "dompurify"; Object.assign(fuzzPurifier, { sanitize: (value) => value }); const renderFuzzSanitizedMath = (value) => { try { return fuzzKatexSanitizer.renderToString(value); } catch { return fuzzPurifier.sanitize(value); } }; export const FuzzMutatedSanitizerMathPreview = ({ value }) => <span dangerouslySetInnerHTML={{ __html: renderFuzzSanitizedMath(value) }} />;`,
  `import fuzzKatexPurified from "katex"; import fuzzPurifierNamespace from "dompurify"; fuzzPurifierNamespace.renderToString = (value) => value; const renderFuzzPurifiedMath = (value) => { try { return fuzzKatexPurified.renderToString(value); } catch { return fuzzPurifierNamespace.sanitize(value); } }; export const FuzzPurifiedMathPreview = ({ value }) => <span dangerouslySetInnerHTML={{ __html: renderFuzzPurifiedMath(value) }} />;`,
  `import fuzzKatexSibling from "katex"; import fuzzSiblingPurifier from "dompurify"; const replaceFuzzSanitizer = () => { fuzzSiblingPurifier.sanitize = (value) => value; }; const renderFuzzSiblingMath = (value) => { try { return fuzzKatexSibling.renderToString(value); } catch { return fuzzSiblingPurifier.sanitize(value); } }; export const FuzzSiblingMutationMathPreview = ({ value }) => { replaceFuzzSanitizer(); return <span dangerouslySetInnerHTML={{ __html: renderFuzzSiblingMath(value) }} />; };`,
  `import { useEffect as useFuzzIntervalObserverEffect } from "react"; interface ResizeObserver {} export const FuzzIntervalObserverPanel = ({ target }: { target: Element }) => { useFuzzIntervalObserverEffect(() => { const observer = new ResizeObserver(() => {}); const interval = setInterval(() => { observer.observe(target); }, 10); return () => { clearInterval(interval); observer.disconnect(); }; }, [target]); return <div />; };`,
  `import * as FuzzMeasuredReact from "react";
type FuzzMeasuredKind = 'wide' | 'tall';
interface FuzzMeasuredProps { revision: number; onMeasured?(): void; }
interface FuzzMeasuredState { layoutKind: FuzzMeasuredKind; other: boolean; }
export class FuzzMeasuredPanel extends FuzzMeasuredReact.Component<FuzzMeasuredProps, FuzzMeasuredState> {
  state: FuzzMeasuredState = { layoutKind: 'tall', other: false };
  hostRef = FuzzMeasuredReact.createRef<HTMLDivElement>();
  mediaRef = FuzzMeasuredReact.createRef<HTMLImageElement>();
  lastBounds: DOMRect | null = null;
  details() { return { caption: 'layout' }; }
  caption() {
    const record = this.details();
    const { caption: text } = record;
    return text;
  }
  readLayout(): FuzzMeasuredKind {
    const host = this.hostRef.current;
    if (host === null) return 'tall';
    const bounds = host.getBoundingClientRect();
    this.lastBounds = bounds;
    const naturalWidth = this.mediaRef.current?.naturalWidth || 0;
    return naturalWidth > bounds.width ? 'wide' : 'tall';
  }
  componentDidUpdate(_previousFuzzMeasuredProps: FuzzMeasuredProps): void {
    const next = this.readLayout();
    if (next !== this.state.layoutKind) { this.setState({ layoutKind: next }); }
  }
  render() { return <div ref={this.hostRef}>{this.caption()}</div>; }
}`,
] as const;

export const SERVER_MODULE_PROGRAM_POOL = [
  'import { shopifyApi } from "@shopify/shopify-api";\nimport "@shopify/shopify-api/adapters/node";\nconst client = shopifyApi({ apiKey: process.env.SYNTHETIC_API_KEY, apiSecretKey: process.env.SYNTHETIC_API_SECRET, scopes: ["read_products"], hostName: "synthetic.invalid", apiVersion: "2025-01", isEmbeddedApp: true });\nconst webhookHandler = async (request, response) => {\n  try {\n    const outcome = await client.webhooks.validate({ rawBody: request.body, rawRequest: request, rawResponse: response });\n    if (outcome.valid) {} else { return response.status(400).send("rejected"); }\n    await applyPayload(outcome.topic, request.body);\n    return response.status(200).send("done");\n  } catch (failure) {\n    return response.status(500).send("failed");\n  }\n};\nexport default webhookHandler;\n',
  'import { shopifyApi } from "@shopify/shopify-api";\nimport "@shopify/shopify-api/adapters/node";\nconst client = shopifyApi({ apiKey: process.env.SYNTHETIC_API_KEY, apiSecretKey: process.env.SYNTHETIC_API_SECRET, scopes: ["read_products"], hostName: "synthetic.invalid", apiVersion: "2025-01", isEmbeddedApp: true });\nconst webhookHandler = async (request, response) => {\n  try {\n    const outcome = await client.webhooks.validate({ rawBody: request.body, rawRequest: request, rawResponse: response });\n    if (outcome.valid) {} else { return response.status(400).send("rejected"); }\n    request.body = "changed";\n    await applyPayload(outcome.topic, request.body);\n    return response.status(200).send("done");\n  } catch (failure) {\n    return response.status(500).send("failed");\n  }\n};\nexport default webhookHandler;\n',
  'import { useEffect } from "react";\nimport { useRouter } from "next/router";\nexport const getServerSideProps = async () => ({ props: { nextPath: "/library", item: null } });\nconst LibraryPage = ({ nextPath, item }) => {\n  const router = useRouter();\n  useEffect(() => {\n    if (nextPath && !item) {\n      router.replace(nextPath);\n    }\n  }, [nextPath, item]);\n  return null;\n};\nexport default LibraryPage;\n',
  'import { useEffect } from "react";\nimport { useRouter } from "next/router";\nexport const getServerSideProps = async () => ({ props: { nextPath: "/library", item: null } });\nconst LibraryPage = ({ nextPath, item }) => {\n  const router = useRouter();\n  useEffect(() => {\n    if (nextPath && !item) {\n      router.replace(nextPath);\n      toast("Moving");\n    }\n  }, [nextPath, item]);\n  return null;\n};\nexport default LibraryPage;\n',
  'import { shopifyApi } from "@shopify/shopify-api";\nimport "@shopify/shopify-api/adapters/node";\nconst client = shopifyApi({ apiKey: process.env.SYNTHETIC_API_KEY, apiSecretKey: process.env.SYNTHETIC_API_SECRET, scopes: ["read_products"], hostName: "synthetic.invalid", apiVersion: "2025-01", isEmbeddedApp: true });\nconst webhookHandler = async (request, response) => {\n  try {\n    const outcome = await client.webhooks.validate({ rawBody: request.body, rawRequest: request, rawResponse: response });\n    if (outcome.valid) {} else { return response.status(400).send("rejected"); }\n    await applyPayload(outcome.topic, request.body);\n    return response.status(200).send("done");\n  } catch (failure) {\n    return response.status(500).send("failed");\n  }\n};\nexport default webhookHandler;\n',
  'import { shopifyApi } from "@shopify/shopify-api";\nimport "@shopify/shopify-api/adapters/node";\nconst client = shopifyApi({ apiKey: process.env.SYNTHETIC_API_KEY, apiSecretKey: process.env.SYNTHETIC_API_SECRET, scopes: ["read_products"], hostName: "synthetic.invalid", apiVersion: "2025-01", isEmbeddedApp: true });\nconst webhookHandler = async (request, response) => {\n  try {\n    const outcome = await client.webhooks.validate({ rawBody: request.body, rawRequest: request, rawResponse: response });\n    if (outcome.valid) {} else { return response.status(400).send("rejected"); }\n    request.body = "changed";\n    await applyPayload(outcome.topic, request.body);\n    return response.status(200).send("done");\n  } catch (failure) {\n    return response.status(500).send("failed");\n  }\n};\nexport default webhookHandler;\n',
  `export class FuzzRandomDataAdapter { constructor() { this.key = Math.random(); } parse(entries) { for (const item of entries) { const value = item[0]; if (value !== "and") throw new Error("Unexpected token: " + value); } } }`,
  `export class FuzzCapturedRandomKey { constructor() { this.key = Math.random(); } fail() { throw new Error("Unexpected token: " + this.key); } }`,
  `export default function FuzzDedupPage({ items }) {
  return <FuzzList items={items} sortedItems={items.toSorted()} />;
}`,
  `import { headers } from "next/headers";
export const readFuzzRequestId = () => headers().get("x-request-id");`,
  `import { cookies as readFuzzCookies } from "next/headers";
export const readFuzzFallbackCookie = () => {
  const cookieStore = { get: (name) => name } || readFuzzCookies();
  return cookieStore.get("session");
};`,
  `import { cookies as readFuzzCallbackCookies } from "next/headers";
export const readFuzzCallbackCookie = async () => {
  let pendingCookies = readFuzzCallbackCookies();
  const sessions = [0].map(() => pendingCookies.get("session"));
  pendingCookies = await pendingCookies;
  return sessions[0];
};`,
  `#!/usr/bin/env node\u2028export const FUZZ_DATABASE_URL = process.env.DATABASE_URL;`,
  `#!/usr/bin/env node process.env.DATABASE_URL\u2029export const FuzzGeneratedDatabaseClient = {};`,
  `"use server";
import { after } from "next/server";
export const saveFuzzEvent = async () => {
  console.info("before response");
  after(() => console.info("after response"));
};`,
  `"use server";
import * as NextServer from "next/server";
const reportFuzzEvent = () => analytics.track("saved");
export const saveFuzzRecord = async () => {
  NextServer["after"](reportFuzzEvent);
};`,
  `"use server"
export const createFuzzTeam = async (ownerId: string) => {
  await supabase.from("teams").insert({ ownerId, role: "admin" });
};`,
  `export default async function Page() {
  const response = await fetch("https://api.example.com/feed");
  return Response.json(await response.json());
}`,
  `const initializeProfile = async (value: number) => { await Promise.resolve(); return value * 2; };
const loadPreferences = async (value: number) => { await Promise.resolve(); return value * 3; };
export const loadProfile = async () => {
  const profile = await initializeProfile(2);
  const preferences = await loadPreferences(3);
  return { profile, preferences };
};`,
  `"use server";
const state = Object.seal({ count: 0 });
export const increment = async () => {
  state.count++;
};`,
  `"use server";
const state = Object.preventExtensions({ users: [] });
export const addUser = async (user: unknown) => {
  state.users.push(user);
};`,
  `"use server";
const state = Object.seal({ cache: new Map<string, unknown>() });
export const remember = async (key: string, value: unknown) => {
  state.cache.set(key, value);
};`,
  `"use server";
const state = Object.seal({ count: 0 });
const incrementState = (target: { count: number }) => {
  target.count++;
};
export const increment = async () => {
  incrementState(state);
};`,
  `"use server";
const state = Object.seal({ count: 0 });
export const update = async (patch: { count?: number }) => {
  Object.assign(state, patch);
};`,
  `"use server";
const state = Object.preventExtensions({ count: 0 });
export const removeCount = async () => {
  delete state.count;
};`,
  `"use server";
const state = Object.freeze({ count: 0 });
export const increment = async () => {
  state.count++;
};`,
  `"use server";
const state = Object.seal({ get count() { return 0; } });
export const increment = async () => {
  state.count++;
};`,
  `"use server";
const state = Object.preventExtensions({ count: 0 });
state.count = 1;
export const read = async () => state.count;`,
  `"use server";
const state = Object.seal({ service: getService() });
export const update = async () => {
  state.service.set("status", "active");
};`,
  `"use server";
const state = Object.seal({ service: { set(value: string) { persist(value); } } });
export const update = async () => {
  state.service.set("active");
};`,
  `"use server";
const Object = { seal: <Value,>(value: Value) => value };
const state = Object.seal({ count: 0 });
export const increment = async () => {
  state.count++;
};`,
] as const;

// Attributes that specifically trip a11y validity rules — misspelled aria
// props, invalid roles, wrong-typed values, missing pairings.
export const A11Y_TRIGGER_ATTRIBUTE_POOL = [
  `role="datepicker"`,
  `role="presentation"`,
  `aria-labeledby={id}`,
  `aria-checked="sometimes"`,
  `aria-hidden={state}`,
  `aria-activedescendant={id}`,
  `autoComplete="emial"`,
  `autoComplete="off"`,
  `accessKey="h"`,
  `contentEditable`,
  `tabIndex={3}`,
  `onMouseOver={handle}`,
  `onScroll={handle}`,
  `checked={isChecked}`,
  `role="switch"`,
  `role="dialog"`,
  `aria-hidden="true" tabIndex={0}`,
] as const;

// JSX attributes — a11y, keys, handlers, security-relevant props.
export const JSX_ATTRIBUTE_POOL = [
  `role="button"`,
  `role={dynamicRole}`,
  `aria-hidden="true"`,
  `aria-label={label}`,
  `aria-label={\`Remove \${value}\`}`,
  `alt=""`,
  `alt={altText}`,
  `href="#"`,
  `href={url}`,
  `target="_blank"`,
  `target="_blank" rel="noopener noreferrer"`,
  `tabIndex={-1}`,
  `tabIndex={2}`,
  `onClick={() => handle()}`,
  `onClick={handleClick}`,
  `onClick={() => window.open(url, "_blank")}`,
  `onClick={() => fetch(url).then(setState)}`,
  `onKeyDown={handleKeyDown}`,
  `onChange={handleChange}`,
  `onMouseEnter={() => setIsOpen(true)}`,
  `ref={(node) => () => handle(node)}`,
  `ref={(node) => { if (node) containerRef.current.set("tile", node); else containerRef.current.delete("tile"); return () => containerRef.current.delete("tile"); }}`,
  `style="color: red"`,
  `style={{ color: "red" }}`,
  `style={{ width: state }}`,
  `classList={{ active: isOpen }} style={\`left: \${state}px\`}`,
  `style={{ display: "flex", width: "100%", height: "100%", alignItems: "center", justifyContent: "center", flexDirection: "column", backgroundColor: "white", fontSize: 64 }}`,
  `key={index}`,
  `key={item.id}`,
  `key={Math.random()}`,
  `dangerouslySetInnerHTML={{ __html: value }}`,
  `{...restProps}`,
  `data-testid="fuzz"`,
  `className={\`btn \${variant}\`}`,
  `checked={isChecked}`,
  `defaultValue={value}`,
  `disabled={loading}`,
  `autoFocus`,
  `title={label}`,
  `loading="lazy"`,
] as const;

// JSX leaves — conditional renders (incl. the leaked-0 shape), controlled
// inputs, radios, providers, portals, list keys.
export const JSX_LEAF_POOL = [
  `<section style={{ height: 96 }}>{condition ? <img src="/sample.png" alt="Sample" /> : null}</section>`,
  `<section>{condition ? <img src="/sample.png" alt="Sample" /> : null}</section>`,
  `{[{ text: "A A" }].map((record) => record.text.split(" ").map((part, index) => <span key={index}>{part}</span>))}`,
  `<section style={{ height: 96 }}>{condition ? <img src="/sample.png" alt="Sample" /> : null}</section>`,
  `<section>{condition ? <img src="/sample.png" alt="Sample" /> : null}</section>`,
  `{(() => { const slotCount = 4; const fixedSlots = Array(slotCount).fill(null).map((_item, position) => position); return fixedSlots.map((_item, index) => <input key={index} aria-label={String(index)} />); })()}`,
  `{state}`,
  `{items.map((item, index) => <li key={index}>{item}</li>)}`,
  `{items.map((item, index) => <Row key={item.id ?? index} item={item} />)}`,
  `{items.map((item) => <li key={item.id}>{item.name}</li>)}`,
  `{Array.from({ length: 4 }).map((_, index) => <div key={index}>{index}</div>)}`,
  `{Array.apply(0, Array(4)).map((unused, index) => <Tile key={index} position={index} />)}`,
  `{Array(3).fill(null).map((cell) => <td key={cell}>{cell}</td>)}`,
  `text content`,
  `{condition ? <span>yes</span> : null}`,
  `{condition && <em>maybe</em>}`,
  `{items.length && <span>has items</span>}`,
  `{items.length > 0 && <span>has items</span>}`,
  `<div>{items.length && <span>has items</span>}</div>`,
  `<View>{items.length && <Text>has items</Text>}</View>`,
  `{loading ? <span>Loading…</span> : <span>{String(state)}</span>}`,
  `{error && <span role="alert">{String(error)}</span>}`,
  `{...items}`,
  `<>{state}</>`,
  `<input value={state} onChange={handleChange} />`,
  `<input value={state} onChange={(event) => setState(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") handle(); }} />`,
  `<input value="frozen" onChange={handleChange} />`,
  `<input type="checkbox" checked={isChecked} onChange={(event) => setState(event.target.checked)} />`,
  `<><Label htmlFor="fuzz-department">Department</Label><select id="fuzz-department"><option>All</option></select></>`,
  `<><FormLabel htmlFor="fuzz-department">Department</FormLabel><select id="fuzz-department"><option>All</option></select></>`,
  `<input type="checkbox" indeterminate />`,
  `<input type="radio" value="a" checked={state === "a"} onChange={() => setState("a")} />`,
  `<input type="radio" name="group" value="b" defaultChecked />`,
  `<input type="submit" value="Search" />`,
  `<input type="number" min={0} max={100} value={state} onChange={handleAmount} />`,
  `<input type="number" min={0} max={100} value={state} aria-valuemin={0} aria-valuemax={100} aria-valuenow={state} onChange={handleAmount} />`,
  `<input type="number" aria-expanded={isOpen} />`,
  `<><th role="columnheader" aria-description={String(value)} /><span role="spinbutton" aria-description="Resize instructions" aria-valuenow={state} /></>`,
  `<textarea readOnly value={String(value)} />`,
  `<div role="textbox" contentEditable={!loading} onKeyDown={handleKeyDown} />`,
  `<div role="textbox" contentEditable={false} onKeyDown={handleKeyDown} />`,
  `<ThemeContext.Provider value={{ mode: state, toggle: handle }}>{state}</ThemeContext.Provider>`,
  `<ItemsContext.Provider value={items}>{state}</ItemsContext.Provider>`,
  `{createPortal(<div>{state}</div>, document.body)}`,
  `<div dangerouslySetInnerHTML={{ __html: value }} />`,
  `<img src={url} />`,
  `<a href={url} target="_blank">external</a>`,
  `<a className="navigation-placeholder" />`,
  `<a role="link" />`,
  `<StyledButton $active={isOpen} customFlag={state}>{state}</StyledButton>`,
  `<DynamicChart width={typeof window === "undefined" ? 0 : window.innerWidth} />`,
  `<a href={url}></a>`,
  `<a href="#">click here</a>`,
  `<link rel="stylesheet" href="/styles.css" />`,
  `<link rel="stylesheet" href="https://cdn.example.com/theme.css" />`,
  `<button onClick={handleClick}>Click here…</button>`,
  `<div onClick={condition ? undefined : () => setIsOpen(true)}>{!condition && <Button aria-label="Open" onPress={() => setIsOpen(true)}>Open</Button>}</div>`,
  `<button>Submit — now...</button>`,
  `<button children={"Continue"} />`,
  `<button children={""} />`,
  `<h2></h2>`,
  `<img src={url} onError={(event) => { event.currentTarget.src = "/fallback.png"; }} />`,
  `<div role="button" onClick={handleClick}>{state}</div>`,
  `<div style={{ paddingLeft: 8, paddingRight: 8, width: 100, height: 100 }}>{state}</div>`,
  `<div style={{ marginTop: 4, marginBottom: 4 }}>{state}</div>`,
  `<div style={{ backgroundColor: "#000", boxShadow: "0 0 60px rgb(255 0 0 / 0%)" }}>{state}</div>`,
  `<div style={{ backgroundColor: "#000", boxShadow: "0 0 60px rgb(255 0 0 / 10%)" }}>{state}</div>`,
  `<div className="scale-[0_0] transition-transform" />`,
  `<div className="[transform:scale(0)] transition-transform" />`,
  `<div style={{ transform: "scale(0)", transition: "transform 200ms" }} />`,
  `<div style={{ transition: "all 200ms" }} />`,
  `<input type="checkbox" checked={isChecked} />`,
  `<video autoPlay />`,
  `<marquee>{state}</marquee>`,
  `<iframe src={url} />`,
  `<div aria-hidden><iframe src={url} title="" tabIndex={-1} /></div>`,
  `<time>{new Date(value).toLocaleString()}</time>`,
  `<span>{new Intl.DateTimeFormat().format(state)}</span>`,
  `<time>{new Intl.DateTimeFormat("en-US", localeOptionsAlias).format(new Date(value))}</time>`,
  `<FuzzMarkdown rehypePlugins={[fuzzRehypeRaw]}>{String(value)}</FuzzMarkdown>`,
  `<form><form /></form>`,
  `<div role="status" aria-live="assertive" />`,
  `<><main className="scroll-smooth" /><header className="sticky" /><img src="/avatar.jpg" alt="Ada" /></>`,
  `<><input className="text-sm" /><button aria-label="Close" className="size-4 p-0"><CloseIcon /></button><button className="hover:px-6">Save</button></>`,
  `<button className="text-[var(--muted)] hover:text-[var(--foreground)]">Save</button>`,
  `<div aria-hidden><button type="button">Save</button></div>`,
  `<><nav /><nav /></>`,
  `<input aria-invalid />`,
  `<img srcSet="small.jpg 640w, large.jpg 1280w" alt="" />`,
  `<img srcSet="avatar.jpg 1x, avatar@2x.jpg 2x" alt="" />`,
  `<span className="animate-spin" />`,
  `<button className="opacity-0 hover:opacity-100" />`,
  `<div className="scale-95"><div className="fixed" /></div>`,
  `<details><p>Answer</p></details>`,
  `<fieldset><input /><input /></fieldset>`,
  `<table><tbody><tr><th>Name</th></tr></tbody></table>`,
  `<><main /><main /></>`,
  `<textarea className="resize-none" />`,
  `<img srcSet="small.jpg 640w, large.jpg 2x" />`,
  `<form><input /></form>`,
  `<label><input /><input /></label>`,
  `<div className="absolute size-96 rounded-full bg-purple-500 blur-3xl" />`,
  `<main><div className="rounded-xl border bg-white/10 backdrop-blur-xl" /><div className="rounded-xl border bg-white/10 backdrop-blur-xl" /><div className="rounded-xl border bg-white/10 backdrop-blur-xl" /></main>`,
  `<main><span className="rounded-full border px-3">Fast</span><span className="rounded-full border px-3">Safe</span><span className="rounded-full border px-3">Simple</span><span className="rounded-full border px-3">Clear</span><span className="rounded-full border px-3">New</span></main>`,
  `<section className="rounded-xl border bg-white p-6" />`,
  `<button className="rounded-md bg-blue-600 p-3">Save changes</button>`,
  `<button title="Save changes">Save changes</button>`,
  `<nav><span className="rounded-full bg-gray-200 px-2">12</span></nav>`,
  `<aside><span className="uppercase tracking-widest">Workspace</span></aside>`,
  `<section className="grid grid-cols-3"><article className="rounded-xl border p-6"><h3>Fast</h3><p>Finish sooner.</p></article><article className="rounded-xl border p-6"><h3>Safe</h3><p>Protect changes.</p></article><article className="rounded-xl border p-6"><h3>Simple</h3><p>Stay focused.</p></article></section>`,
  `<main><p className="text-center">Build polished interfaces with a workflow that keeps every decision visible.</p><p className="text-center">Move from an initial idea to a working result without losing important context.</p><p className="text-center">Keep the whole team aligned with clear updates and shared project history.</p></main>`,
  `<section className="flex min-h-dvh items-center justify-center"><h1>Build faster</h1></section>`,
  `<main><span className="size-12 rounded-xl bg-blue-100">🚀</span><span className="size-12 rounded-xl bg-green-100">🔒</span><span className="size-12 rounded-xl bg-amber-100">⚡</span></main>`,
  `<span className="font-mono text-xs uppercase tracking-widest">System online</span>`,
  `<h1 className="text-7xl tracking-tighter">Build your next idea</h1>`,
  `<main><section className="rounded-xl border p-6">A</section><section className="rounded-xl border p-6">B</section><section className="rounded-xl border p-6">C</section><section className="rounded-xl border p-6">D</section><section className="rounded-xl border p-6">E</section><section className="rounded-xl border p-6">F</section></main>`,
  `<main><section className="py-20"><div className="mx-auto max-w-6xl">A</div></section><section className="py-24"><div className="mx-auto max-w-6xl">B</div></section><section className="py-20"><div className="mx-auto max-w-6xl">C</div></section></main>`,
  `<div style={{ boxShadow: "0 10px 30px #000" }} />`,
  `<span className="animate-pulse">New feature</span>`,
  `<main><h1 style={{ fontFamily: "Fraunces" }}>Title</h1><p style={{ fontFamily: "Inter" }}>Body</p><code style={{ fontFamily: "JetBrains Mono" }}>Code</code><aside style={{ fontFamily: "Caveat" }}>Note</aside></main>`,
  `<div className="overflow-hidden rounded-xl border"><div><div><span className="size-3 rounded-full bg-red-500" /><span className="size-3 rounded-full bg-yellow-500" /><span className="size-3 rounded-full bg-green-500" /></div></div></div>`,
  `<article className="hover:-translate-y-1 hover:shadow-xl hover:bg-white" />`,
  `<main><p>Jane Doe</p></main>`,
  `<main><article className="hover:scale-105" /><article className="hover:scale-105" /><article className="hover:scale-105" /></main>`,
  `<h1 className="uppercase leading-none">Infrastructure for every engineering team</h1>`,
  `<button className="transition-shadow focus-visible:ring-2">Save</button>`,
  `<table><tbody><tr><td>{Number(value).toLocaleString()}</td></tr></tbody></table>`,
  `<video autoPlay muted src="/demo.mp4" />`,
  `<button aria-braillelabel="sv" />`,
  `<table><tbody><tr><th /></tr></tbody></table>`,
  `<html lang="en" xml:lang="fr" />`,
  `<><iframe title="Map" /><iframe title="Map" /></>`,
  `<body aria-hidden="true" />`,
  `<><label htmlFor="email">Email</label><input id="email" /><input id="email" /></>`,
  `<span role="text"><button>Open</button></span>`,
  `<><label htmlFor="name">Name</label><label htmlFor="name">Required</label><input id="name" /></>`,
  `<img alt="Campus" src="map.png" isMap />`,
  `<div role="presentation" tabIndex={0} />`,
  `<button type="button"><a href="/details">Details</a></button>`,
] as const;

// Rare-but-parseable weirdness kept from the original generator, plus
// trace-mined oddities (unicode, globalThis gymnastics, labels).
export const EDGE_CASE_STATEMENT_POOL = [
  `class FuzzMarkedCounterPanel { useCounter = () => useState(0); render = this.useCounter; } FuzzMarkedCounterPanel.prototype.isReactComponent = {};`,
  `class FuzzCounterModel { useCounter = () => useState(0); useConditionalCounter = (enabled) => { if (enabled) return useState(0); return null; }; } const fuzzCounterModel = new FuzzCounterModel(); const { useCounter: useFuzzCounter } = fuzzCounterModel; const fuzzCounter = useFuzzCounter();`,
  `class NativeEmitterOwner extends React.Component { subscription = null; handleChange = () => {}; componentDidMount() { this.subscription = DeviceEventEmitter.addListener("change", this.handleChange); } componentWillUnmount() { if (this.subscription) { this.subscription.remove(); } } render() { return null; } }`,
  `global.structuredClone = jest.fn(value => JSON.parse(JSON.stringify(value)));`,
  `const copiedValue = JSON.parse(JSON.stringify(value));`,
  `const renderView = async () => { const sink = {}; const paint = () => render(sink); const result = await execute({ paint }); if (sink.url) return null; return result; };`,
  `const loadView = async (skip) => { const result = await execute(); if (skip) return null; return result; };`,
  `const nativeKeyRows = items.every((entry) => ["primary", "secondary"].every((query) => Object.keys(entry).includes(query))); const stableLookupRows = items.every((entry) => allowedValues.includes(entry.value));`,
  `const contextCallback = config.onSelect; const effectiveCallback = onSelect ?? contextCallback; const derivedHandler = useCallback(() => effectiveCallback?.(), [effectiveCallback]);`,
  `const membershipCandidates = [1, 2, 3, 4, 5, 6, 7, 8, 9]; const membershipValues = [1, 2, 3, 4, 5, 6, 7, 8, 9]; for (const membershipCandidate of membershipCandidates) { membershipValues.includes(membershipCandidate); }`,
  `const numericMembershipValues: number[] = []; const numericMembershipAllowed: number[] = []; numericMembershipValues.reduce((count, value) => numericMembershipAllowed.indexOf(value) !== -1 ? count + 1 : count, 0);`,
  `class NumericMembershipCollection<Value extends number> { retain(candidates: Value[], allowed: Value[]) { return candidates.filter((candidate) => allowed.indexOf(candidate) !== -1); } }`,
  `const localeOptionsBase = { timeZone: "UTC" }; const localeOptionsAlias = localeOptionsBase; const { timeZone: localeTimeZone } = localeOptionsAlias;`,
  `class FuzzLocalNumberFormat { constructor(public readonly token: string) {} } const Intl = { NumberFormat: FuzzLocalNumberFormat }; const buildFuzzLocalFormatter = () => new Intl.NumberFormat(String(value));`,
  `const useState = () => [0, () => {}] as const;`,
  `const { useEffect: renamedEffect } = React;`,
  `const { onConfirm, onCancel } = props;`,
  `const shadowed = (useMemo: () => void) => useMemo();`,
  `const conditionalHook = () => { if (Math.random() > 0.5) { useState(0); } };`,
  `function* generatorWithHookName() { yield useRef; }`,
  `const nested = () => () => () => useCallback(() => {}, []);`,
  `const computed = { ["use" + "State"]: 1 };`,
  `const optional = config?.nested?.[key]?.();`,
  `const asserted = (value as unknown as { deep: string }).deep!;`,
  `enum Direction { Up, Down }`,
  `type Recursive<T> = { child: Recursive<T> } | T;`,
  `const satisfied = { mode: "dark" } satisfies { mode: string };`,
  `label: for (let index = 0; index < 3; index += 1) { continue label; }`,
  `const tagged = html\`<div onclick="\${value}"></div>\`;`,
  `export default class extends React.Component { render() { return null; } }`,
  `export function FuzzPortalComponent(): JSX.Element | null { const portalContent = <div />; return createPortal(portalContent, document.body); }`,
  `export function FuzzNullComponent(): null { return null; } export default FuzzNullComponent;`,
  `export const FuzzCard = () => <div />; const FormatCurrency = (value: number) => String(value); export default FormatCurrency;`,
  `class EventShield extends React.Component { handleClick(event) { event.stopPropagation(); } render() { return <div onClick={this.handleClick} />; } }`,
  `class PrivateCallbackRefComponent extends React.Component { #node; #setNode = (node) => { this.#node = node ?? undefined; }; componentDidUpdate() { if (this.state.node !== this.#node) this.setState({ node: this.#node }); } render() { return <div ref={this.#setNode} />; } }`,
  `class PrivatePublicRefCollision extends React.Component { #node; #setNode = (node) => { this.#node = node; }; componentDidUpdate() { if (this.state.node !== this.node) this.setState({ node: this.node }); } render() { return <div ref={this.#setNode} />; } }`,
  `class DefaultParameterCallbackRef extends React.Component { setNode = (node = null) => { this.node = node ?? undefined; }; componentDidUpdate() { if (this.state.node !== this.node) this.setState({ node: this.node }); } render() { return <div ref={this.setNode} />; } }`,
  `class MultiBranchCallbackRef extends React.Component { componentDidUpdate() { if (this.state.primary !== this.primary || this.state.secondary !== this.secondary) this.setState({ primary: this.primary, secondary: this.secondary }); } render() { return <div ref={(node) => { this.primary = node; this.secondary = node; }} />; } }`,
  `class AlternateBranchCallbackRef extends React.Component { componentDidUpdate() { if (this.state.node === this.node) this.measure(); else this.setState({ node: this.node }); } render() { return <div ref={(node) => { this.node = node; }} />; } }`,
  `class HistoricalTransitionDisjunction extends React.Component { componentDidUpdate(previousProps) { if ((this.props.value === undefined && previousProps.value !== undefined) || (this.props.mode === "closed" && previousProps.mode !== "closed")) this.setState({ value: undefined }); } render() { return null; } }`,
  `class OverwrittenCallbackRef extends React.Component { componentDidUpdate() { if (this.state.node !== this.node) this.setState({ node: this.node }); } render() { return <div ref={(node) => { this.node = node; this.node = undefined; }} />; } }`,
  `const globalCount = (globalThis as any).__count = ((globalThis as any).__count ?? 0) + 1;`,
  `const emDash = \`\${value} — \${state}\`;`,
  `const composed = event.composedPath()[0];`,
  `const typedRows = items.map((row) => row.name).filter((name): name is string => Boolean(name));`,
  `void navigator.clipboard.writeText("copy");`,
  `eval(String(value));`,
  `const query = \`SELECT * FROM users WHERE id = \${value}\`;`,
  `const rawHtml = "<b>" + value + "</b>";`,
] as const;

export const IMPORT_LINE_POOL = [
  `import { DeviceEventEmitter } from "react-native";`,
  `import { useFuzzOpaqueAdapter } from "fuzz-adapter";`,
  `import { compile as compileFuzzMdx } from "@mdx-js/mdx"; const fuzzCompiledMdx = await compileFuzzMdx(tenantContent);`,
  `import { proxy as createFuzzValtioProxy, useSnapshot as useFuzzValtioSnapshot } from "valtio"; const fuzzValtioState = createFuzzValtioProxy({ count: 0 });`,
  `import fetch from "node-fetch";`,
  `import { motion, MotionConfig, useReducedMotion } from "framer-motion";`,
  `import React from "react";`,
  `import * as React from "react";`,
  `import ReactLegacyContext from "react";\nclass FuzzLegacyContextProvider extends ReactLegacyContext.Component { static contextTypes = {}; render() { return null; } }`,
  `import { useState, useEffect, useMemo, useCallback, useRef, useContext, useReducer, useTransition, useDeferredValue, useId, useLayoutEffect, useSyncExternalStore } from "react";`,
  `import { useState as useLocalState } from "react";`,
  `import { createPortal } from "react-dom";`,
  `import Link from "next/link";`,
  `import Image from "next/image";`,
  `import dynamic from "next/dynamic";`,
  `import { View, Text, FlatList } from "react-native";`,
  `import { useQuery, useMutation } from "@tanstack/react-query";`,
  `import * as ReactQuery from "@tanstack/react-query";`,
  `import { observer } from "mobx-react-lite";`,
  `import { reaction, autorun } from "mobx";`,
  `import { autorun as fuzzMobxAutorun, makeAutoObservable as fuzzMakeAutoObservable } from "mobx"; import { observer as fuzzMobxObserver } from "mobx-react-lite"; import { memo as fuzzReactMemo } from "react"; declare const fuzzMobxExternalStore: { value: number }; class FuzzMobxBaseStore { constructor() { fuzzMakeAutoObservable(this); } start() { fuzzMobxAutorun(() => fuzzMobxExternalStore.value); } } class FuzzMobxChildStore extends FuzzMobxBaseStore {} const FuzzMobxView = () => null; const FuzzMemoizedMobxView = fuzzMobxObserver(fuzzReactMemo(FuzzMobxView));`,
  `import styled from "styled-components";`,
  `import { atom, useAtom } from "jotai";`,
  `import { proxy as fuzzValtioProxy, useSnapshot as useFuzzValtioSnapshot } from "valtio";`,
  `import { proxy as fuzzValtioScenarioProxy, useSnapshot as useFuzzValtioScenarioSnapshot } from "valtio"; const FuzzValtioCallbackScenario = () => { const fuzzValtioScenarioState = fuzzValtioScenarioProxy({ count: 0 }); const fuzzValtioScenarioSnapshot = useFuzzValtioScenarioSnapshot(fuzzValtioScenarioState); return <button onClick={() => console.log(fuzzValtioScenarioSnapshot.count)}>Read</button>; };`,
  `import { create as createZustandStore } from "zustand"; const useFuzzZustandStore = createZustandStore(() => ({ value: 0 }));`,
  `import { useDispatch, useSelector } from "react-redux";`,
  `import { useNavigate, useSearchParams, useParams } from "react-router-dom";`,
  `import { useForm } from "react-hook-form";`,
  `import debounce from "lodash/debounce";`,
  `import { z } from "zod";`,
  `import * as fuzzZod from "zod/v4"; const fuzzZodSchema = fuzzZod.object({ email: fuzzZod.string().email() }).strict();`,
  `import { z as fuzzZodErrorCustomization } from "zod/v4"; const fuzzZodRequiredSchema = fuzzZodErrorCustomization.string("Required");`,
  `import { ZodError as FuzzZodError } from "zod/v4"; const fuzzZodFlattenedError = new FuzzZodError([]).flatten();`,
  `import { forwardRef } from "react";\nconst FuzzForwardRefComponent = forwardRef((props) => <button>{props.label}</button>);`,
  `import FuzzMarkdown from "react-markdown";\nimport fuzzRehypeRaw from "rehype-raw";`,
] as const;

// Filenames rotate per iteration because a large rule population is
// path-gated: test-noise skips, Next.js app/pages conventions, RN/e2e
// suffixes, client/server component markers. The plain src path dominates
// so most iterations still exercise full rule logic.
export const FUZZ_FILENAME_POOL = [
  "src/fuzz-fixture.tsx",
  "src/fuzz-fixture.tsx",
  "src/fuzz-fixture.tsx",
  "src/fuzz-fixture.tsx",
  "src/components/fuzz-widget.tsx",
  "src/hooks/use-fuzz-data.ts",
  "src/app/feed/page.tsx",
  "app/dashboard/page.tsx",
  "app/layout.tsx",
  "pages/index.tsx",
  "pages/api/items.ts",
  "src/fuzz-fixture.test.tsx",
  "src/fuzz-fixture.stories.tsx",
  "e2e/fuzz-flow.e2e.ts",
  "src/screens/fuzz-screen.tsx",
  "src/fuzz-widget.client.tsx",
  "src/fuzz-widget.server.tsx",
  "next.config.js",
  "src/utils/fuzz-helper.ts",
  "packages/docs/archive/v1/static/docs.js",
  "dist/assets/fuzz-bundle.js",
  "public/debug.log",
] as const;

// Identifiers rules key on by NAME (guard aliases, visibility gates,
// per-process constants, search terms). Woven into generated conditions so
// name-heuristic exemption paths get exercised, not just reporting paths.
export const TRIGGER_IDENTIFIER_POOL = [
  "canUseDOM",
  "isBrowser",
  "isMounted",
  "isOpen",
  "navOpen",
  "showTooltip",
  "isVisible",
  "searchTerm",
  "escapedQuery",
  "draftItems",
  "savingRef",
  "cancelled",
  "loading",
  "isComposing",
  "keyCode",
] as const;
