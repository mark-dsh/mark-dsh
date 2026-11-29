// src/client/settings-tour.js
var import_react48 = require("react");
var TOUR_SEEN_KEY = "mark:settings-tour-v1";
var isImeComposing = (event) => event.isComposing === true || event.keyCode === 229;
var tourSeenKey = (mode) => mode === void 0 || mode === "full" ? TOUR_SEEN_KEY : `${TOUR_SEEN_KEY}:${mode}`;
var seenHere = /* @__PURE__ */ new Set();
function canAutoStartTour(mode) {
  if (seenHere.has(tourSeenKey(mode))) return false;
  if (typeof window === "undefined") return false;
  try {
    if (typeof window.localStorage?.getItem !== "function") return false;
    return window.localStorage.getItem(tourSeenKey(mode)) !== "1";
  } catch {
    return false;
  }
}
function markTourSeen(mode) {
  seenHere.add(tourSeenKey(mode));
  if (typeof window === "undefined") return;
  try {
    window.localStorage?.setItem?.(tourSeenKey(mode), "1");
  } catch {
  }
}
var SECTION_TOURS = {
  general: [
    { target: "tour-theme", title: "Theme", cue: "Pick a theme for the whole team, on every device." },
    { target: "tour-accent", title: "Accent", cue: "Pick a preset color or click the last swatch for a custom color." },
    { target: "tour-layout", title: "Messages", cue: "Switch between Bubble and Flat layout, or adjust width below." },
    { target: "tour-default-model", title: "Default model", cue: "Pick the model new Bots start with." },
    { target: "tour-locations", title: "Locations", cue: "Click the folder menu to change the default team workspace." },
    { target: "tour-memory", title: "Memory", cue: "Tune how much each Bot remembers, and when memory comes up on its own." }
  ],
  models: [
    { target: "tour-provider-list", title: "Providers", cue: "Click any provider row to expand it and enter your API key.", also: ["tour-provider-add"] },
    { target: "tour-provider-add", title: "Add a provider", cue: "Click here to add a custom endpoint." }
  ],
  "local-agents": [
    { target: "tour-la-detected", title: "Detected agents", cue: 'Click "Refresh" to scan local CLIs, or "Sign in" to copy the login command.' },
    { target: "tour-la-add", title: "Custom agents", cue: 'Click "Add agent" to register a command an agent CLI runs.' }
  ],
  bots: [
    { target: "tour-main-bot", title: "Main Bot", cue: "Pick your primary Main Bot from this dropdown." },
    { target: "tour-motion", title: "Animation", cue: "Tune interface motion and Bot animation intensity here." },
    { target: "tour-new-bot", title: "New Bot", cue: 'Click "New Bot" to create a new team member.' },
    { target: "tour-bot-list", title: "Bots", cue: "Click any Bot row to edit its role, model, folder, and permissions." }
  ],
  groups: [
    { target: "tour-new-group", title: "Create group chat", cue: 'Click "Create group chat" to put multiple Bots in one room.' },
    { target: "tour-group-list", title: "Group chats", cue: "Click a group row to change its members, admin, or shared folder." }
  ],
  schedules: [
    {
      target: "tour-new-task",
      title: "New task",
      cue: 'Click "New task" to pick a Bot, schedule, and prompt.',
      fallback: {
        target: "tour-open-plugins",
        title: "Turn on scheduled tasks in DSH",
        cue: "Switch on the schedules plugin on the DSH plugins page, then come back here."
      }
    }
  ],
  connectors: [
    { target: "tour-conn-grid", title: "Connectors", cue: 'Click "Connect" on any card to sign in or paste credentials.' }
  ],
  im: [
    { target: "tour-im-platforms", title: "Add an IM bot", cue: "Click a platform below and follow its steps to bind a Bot." }
  ],
  phone: [
    {
      target: "tour-phone-pair",
      // Off, the next thing to press is the switch; on with the relay online, it is Show.
      // Order matters: once Show has been pressed the button is gone and the QR area takes
      // over — if that area is not in the list at all, the guide falls back to the switch
      // and leaves the live QR (Cancel included) inert. Present it first, then Show, then
      // the switch, which is the order a reader actually presses them in.
      targets: ["tour-phone-pair", "tour-phone-show", "tour-phone-power"],
      also: ["tour-phone-power"],
      title: "Pair a phone",
      cue: "Turn phone access on, then click Show to get a one-time QR code and scan it on your phone."
    }
  ],
  computer: [
    { target: "tour-comp-switch", title: "Computer use", cue: "Turn on this switch and grant system permissions when prompted." }
  ],
  browser: [
    { target: "tour-browser-allow", title: "Allowed actions", cue: "Click a button here to pre-approve posting, uploads, downloads, or deletes." }
  ],
  capabilities: [
    { target: "tour-cap-add", title: "Shared capabilities", cue: 'Click "Add capability" to add a shared MCP server, skill, or pack.' }
  ],
  secrets: [
    { target: "tour-secret-add", title: "Secrets", cue: 'Click "Add a key" to save a key and choose which Bots can use it.' }
  ],
  usage: [
    { target: "tour-usage-tabs", title: "Time range", cue: "Switch time ranges here, or click the calendar to pick custom dates.", also: ["tour-usage-span"] }
  ]
};
var hasSectionTour = (page) => Object.hasOwn(SECTION_TOURS, page);
function stepsForTour(mode, { hasProviders = true } = {}) {
  if (mode === "full") {
    return [
      hasProviders ? { page: "models", target: "tour-provider-list", title: "Models", cue: 'Click a provider to enter your API key, or click "Add a provider".', also: ["tour-provider-add"] } : { page: "models", target: "tour-provider-add", title: "Models", cue: 'Click "Add a provider" to connect your own endpoint.' },
      { page: "bots", target: "tour-new-bot", title: "Team", cue: 'Click "New Bot" to add a member, or click any Bot row to edit it.', also: ["tour-bot-list"] },
      // Same order as the section guide: the QR area first when it is up, then Show, then
      // the switch — otherwise pressing Show leaves the live QR (and Cancel) unreachable.
      { page: "phone", target: "tour-phone-pair", targets: ["tour-phone-pair", "tour-phone-show", "tour-phone-power"], title: "Connect", cue: "Turn phone access on, then click Show to get a one-time QR code and scan it on your phone.", also: ["tour-phone-power"] },
      { page: "general", target: "tour-theme", title: "Appearance", cue: "Pick a theme, accent color, and layout here. Replay this guide anytime in About 全能.", also: ["tour-accent", "tour-layout"] }
    ];
  }
  return SECTION_TOURS[mode] ?? [];
}
var PAD = 6;
var EDGE2 = 16;
var GAP = 14;
function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}
function sameSpot(a, b) {
  if (a === b) return true;
  if (!a || !b) return false;
  return a.left === b.left && a.top === b.top && a.width === b.width && a.height === b.height && a.dialogW === b.dialogW && a.dialogH === b.dialogH;
}
function findTourTarget(dialogEl, targetKey) {
  if (!dialogEl || !targetKey || typeof dialogEl.querySelector !== "function") return null;
  const all = typeof dialogEl.querySelectorAll === "function" ? [...dialogEl.querySelectorAll(`[data-tour="${targetKey}"]`)] : [dialogEl.querySelector(`[data-tour="${targetKey}"]`)].filter(Boolean);
  return all.find((el) => {
    if (typeof el.getBoundingClientRect !== "function") return false;
    const rect = el.getBoundingClientRect();
    return rect.width > 0 && rect.height > 0;
  }) ?? null;
}
function resolveStep(dialogEl, step) {
  if (!step) return { step: null, targetEl: null };
  const usable = firstUsable(step, (name) => findTourTarget(dialogEl, name));
  if (usable !== null) return { step: { ...step, target: usable.name }, targetEl: usable.el };
  const primary = findTourTarget(dialogEl, step.target);
  if (primary || !step.fallback) return { step, targetEl: primary };
  const fallback = findTourTarget(dialogEl, step.fallback.target);
  return fallback ? { step: step.fallback, targetEl: fallback } : { step, targetEl: null };
}
function measureSpotlight(dialogEl, targetKey) {
  const el = findTourTarget(dialogEl, targetKey);
  if (!el || typeof dialogEl.getBoundingClientRect !== "function") return null;
  const dialogRect = dialogEl.getBoundingClientRect();
  const rect = el.getBoundingClientRect();
  if (dialogRect.width <= 0 || dialogRect.height <= 0) return null;
  let left = rect.left - dialogRect.left - PAD;
  let top = rect.top - dialogRect.top - PAD;
  let right = rect.right - dialogRect.left + PAD;
  let bottom = rect.bottom - dialogRect.top + PAD;
  const scrollBox = typeof el.closest === "function" ? el.closest(".bt-settings-scroll") : null;
  if (scrollBox && typeof scrollBox.getBoundingClientRect === "function") {
    const clip2 = scrollBox.getBoundingClientRect();
    const clipTop = clip2.top - dialogRect.top;
    const clipBottom = clip2.bottom - dialogRect.top;
    const clipLeft = clip2.left - dialogRect.left;
    const clipRight = clip2.right - dialogRect.left;
    top = Math.max(top, clipTop + 2);
    bottom = Math.min(bottom, clipBottom - 2);
    left = Math.max(left, clipLeft + 2);
    right = Math.min(right, clipRight - 2);
  } else {
    left = Math.max(left, 4);
    top = Math.max(top, 4);
    right = Math.min(right, dialogRect.width - 4);
    bottom = Math.min(bottom, dialogRect.height - 4);
  }
  const width = right - left;
  const height = bottom - top;
  if (width <= 8 || height <= 8) return null;
  return {
    left: Math.round(left),
    top: Math.round(top),
    width: Math.round(width),
    height: Math.round(height),
    dialogW: Math.round(dialogRect.width),
    dialogH: Math.round(dialogRect.height)
  };
}
function placeCard(spot, cardW, cardH) {
  if (!spot) return null;
  const { left, top, width, height, dialogW, dialogH } = spot;
  const right = left + width;
  const bottom = top + height;
  if (dialogW <= 640) {
    const fitsBottom = bottom + GAP + cardH <= dialogH - EDGE2;
    return fitsBottom ? { left: 12, right: 12, bottom: 12 } : { left: 12, right: 12, top: 12 };
  }
  const maxLeft = Math.max(EDGE2, dialogW - cardW - EDGE2);
  const maxTop = Math.max(EDGE2, dialogH - cardH - EDGE2);
  if (left < 220 && right + GAP + cardW <= dialogW - EDGE2) {
    return { left: Math.round(right + GAP), top: Math.round(clamp(top, EDGE2, maxTop)) };
  }
  if (bottom + GAP + cardH <= dialogH - EDGE2) {
    return { left: Math.round(clamp(left, EDGE2, maxLeft)), top: Math.round(bottom + GAP) };
  }
  if (top - GAP - cardH >= EDGE2) {
    return { left: Math.round(clamp(left, EDGE2, maxLeft)), top: Math.round(top - GAP - cardH) };
  }
  if (left - GAP - cardW >= EDGE2) {
    return { left: Math.round(left - GAP - cardW), top: Math.round(clamp(top, EDGE2, maxTop)) };
  }
  return { left: Math.round(maxLeft), top: Math.round(maxTop) };
}
function SettingsTour({ tour, currentPage, dialogRef, hasProviders, onNavigate, onDismiss, onFormOpenChange = null }) {
  const steps = (0, import_react48.useMemo)(() => tour ? stepsForTour(tour.mode, { hasProviders }) : [], [tour?.mode, hasProviders]);
  const tourKey = tour ? `${tour.mode}:${tour.nonce}` : "";
  const [stepState, setStepState] = (0, import_react48.useState)({ key: tourKey, index: 0 });
  if (tourKey === "" && stepState.key !== "") setStepState({ key: "", index: 0 });
  const index = stepState.key === tourKey ? stepState.index : 0;
  const [spot, setSpot] = (0, import_react48.useState)(null);
  const [holes2, setHoles] = (0, import_react48.useState)([]);
  const holesRef = (0, import_react48.useRef)("");
  const [resolvedStep, setResolvedStep] = (0, import_react48.useState)(null);
  const [cardSize, setCardSize] = (0, import_react48.useState)({ width: 304, height: 140 });
  const layerRef = (0, import_react48.useRef)(null);
  const cardRef = (0, import_react48.useRef)(null);
  const scrolledRef = (0, import_react48.useRef)("");
  const formOpenRef = (0, import_react48.useRef)(false);
  const [formOpen, setFormOpen] = (0, import_react48.useState)(false);
  const recheckRef = (0, import_react48.useRef)(0);
  const measurementRef = (0, import_react48.useRef)(null);
  const currentPageRef = (0, import_react48.useRef)(currentPage);
  currentPageRef.current = currentPage;
  const onNavigateRef = (0, import_react48.useRef)(onNavigate);
  onNavigateRef.current = onNavigate;
  const active = Boolean(tour && steps.length > 0);
  const step = active ? steps[Math.min(index, steps.length - 1)] : null;
  const isLast = active && index >= steps.length - 1;
  const dismiss = (0, import_react48.useCallback)(() => {
    markTourSeen(tour?.mode);
    onDismiss();
  }, [tour?.mode, onDismiss]);
  const next = (0, import_react48.useCallback)(() => {
    if (!active || tourStepLocked(formOpenRef.current)) return;
    if (isLast) dismiss();
    else setStepState((prev2) => ({ key: tourKey, index: Math.min((prev2.key === tourKey ? prev2.index : 0) + 1, steps.length - 1) }));
  }, [active, isLast, dismiss, tourKey, steps.length]);
  const prev = (0, import_react48.useCallback)(() => {
    if (!active || tourStepLocked(formOpenRef.current)) return;
    setStepState((prev2) => ({ key: tourKey, index: Math.max(0, (prev2.key === tourKey ? prev2.index : 0) - 1) }));
  }, [active, tourKey]);
  (0, import_react48.useEffect)(() => {
    if (!active || typeof window === "undefined") return void 0;
    const onKeyDown = (event) => {
      if (event.key !== "Escape" || event.defaultPrevented || isImeComposing(event)) return;
      event.preventDefault();
      event.stopPropagation();
      dismiss();
    };
    window.addEventListener("keydown", onKeyDown, true);
    return () => window.removeEventListener("keydown", onKeyDown, true);
  }, [active, dismiss]);
  (0, import_react48.useLayoutEffect)(() => {
    if (!active) return void 0;
    const dialog = dialogRef?.current ?? layerRef.current?.closest?.(".bt-settings");
    const doc = dialog?.ownerDocument;
    const card = cardRef.current;
    const layer = layerRef.current;
    if (!doc?.body || !card || !layer) return void 0;
    const inert = /* @__PURE__ */ new Map();
    let interactive = [card];
    let disposed = false;
    const restore = () => {
      for (const [element, previous] of inert) element.inert = previous;
      inert.clear();
    };
    const allowed2 = (element) => interactive.some((root) => root.contains(element));
    const sync = () => {
      restore();
      const here = !step.page || step.page === currentPage ? resolveStep(dialog, step) : { step, targetEl: null };
      const target = here.targetEl;
      interactive = [target, card].filter(Boolean);
      for (const name of stepControls(here.step).slice(1)) {
        const extra = findTourTarget(dialog, name);
        if (extra && !interactive.includes(extra)) interactive.push(extra);
      }
      const form = dialog?.querySelector?.(FORM_MARKER2);
      if (form && !interactive.includes(form)) interactive.push(form);
      interactive.push(...ownedPopups(interactive));
      const roots = [layer, ...interactive];
      const isolate = (element) => {
        if (roots.includes(element)) return;
        if (roots.some((root) => element.contains(root))) {
          for (const child of element.children) isolate(child);
        } else {
          inert.set(element, element.inert);
          element.inert = true;
        }
      };
      if (shouldIsolatePage(Boolean(target), Boolean(form))) isolate(doc.body);
      if (!allowed2(doc.activeElement)) card.focus({ preventScroll: true });
    };
    const onFocus = () => {
      queueMicrotask(() => {
        if (!disposed) sync();
      });
    };
    const onTab = (event) => {
      if (event.key !== "Tab") return;
      sync();
      const selector = "button,input,select,textarea,a[href],[tabindex],[contenteditable],summary,audio[controls],video[controls]";
      const controls = interactive.flatMap((root) => [root, ...root.querySelectorAll(selector)]).filter((element) => element.tabIndex >= 0 && !element.matches(":disabled") && !element.closest("[inert]") && element.getClientRects().length > 0 && doc.defaultView.getComputedStyle(element).visibility === "visible");
      event.preventDefault();
      event.stopPropagation();
      const current = controls.indexOf(doc.activeElement);
      const nextIndex = current < 0 ? event.shiftKey ? controls.length - 1 : 0 : (current + (event.shiftKey ? -1 : 1) + controls.length) % controls.length;
      (controls[nextIndex] ?? card).focus({ preventScroll: true });
    };
    sync();
    const observer = new MutationObserver(sync);
    observer.observe(doc.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["data-leaving"] });
    doc.addEventListener("focusin", onFocus, true);
    doc.addEventListener("keydown", onTab, true);
    return () => {
      disposed = true;
      observer.disconnect();
      doc.removeEventListener("focusin", onFocus, true);
      doc.removeEventListener("keydown", onTab, true);
      restore();
    };
  }, [active, tourKey, step, currentPage, dialogRef]);
  (0, import_react48.useEffect)(() => {
    if (!active || typeof window === "undefined") return void 0;
    const onKeyDown = (event) => {
      if (event.defaultPrevented || isImeComposing(event) || event.metaKey || event.ctrlKey || event.altKey) return;
      const tag = event.target?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || event.target?.isContentEditable) return;
      if (event.key === "ArrowRight") {
        event.preventDefault();
        next();
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        prev();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [active, next, prev]);
  (0, import_react48.useEffect)(() => {
    if (!active || !step?.page || step.page === currentPageRef.current) return;
    onNavigateRef.current(step.page);
  }, [active, tourKey, index, step?.page]);
  (0, import_react48.useEffect)(() => {
    if (!active || !step) {
      scrolledRef.current = "";
      setSpot(null);
      setResolvedStep(null);
      holesRef.current = "";
      setHoles([]);
      return void 0;
    }
    if (step.page && step.page !== currentPage) {
      setSpot(null);
      setResolvedStep(null);
      holesRef.current = "";
      setHoles([]);
      return void 0;
    }
    const dialogEl = dialogRef?.current ?? layerRef.current?.closest?.(".bt-settings");
    if (!dialogEl) {
      setSpot(null);
      return void 0;
    }
    let raf = 0;
    let missRaf = 0;
    const stepKey2 = `${tourKey}:${index}`;
    const judgeMissing = (dialogEl2, resolved, loading = false) => {
      const measurement = measurementRef.current ??= createMeasurement();
      measurement.setStep(`${tourKey}:${index}:${currentPage ?? ""}`);
      const verdict = measurement.tick({
        // A page still waiting on the host has not lost its control: counting that as a
        // miss walked the guide past the very step the reader was looking at.
        found: targetPresent(resolved.targetEl, loading),
        formOpen: formOpenRef.current,
        index,
        total: steps.length
      });
      if (verdict.skip) {
        if (verdict.nextIndex < 0) dismiss();
        else setStepState({ key: tourKey, index: verdict.nextIndex });
        return;
      }
      if (verdict.seen >= 1 && verdict.seen < 2 && recheckRef.current === 0) {
        recheckRef.current = setTimeout(() => {
          recheckRef.current = 0;
          if (typeof requestAnimationFrame === "function") missRaf = requestAnimationFrame(() => sync(true));
          else sync(true);
        }, MISS_RECHECK_MS);
      }
    };
    const sync = (countMiss = false) => {
      const box = cardRef.current;
      if (box && box.offsetWidth > 0 && box.offsetHeight > 0) {
        setCardSize((prev2) => prev2.width === box.offsetWidth && prev2.height === box.offsetHeight ? prev2 : { width: box.offsetWidth, height: box.offsetHeight });
      }
      const resolved = resolveStep(dialogEl, step);
      const shown = resolved.step ?? step;
      setResolvedStep((prev2) => prev2?.key === stepKey2 && prev2.step === shown ? prev2 : { key: stepKey2, step: shown });
      const targetKey = `${stepKey2}:${shown.target}`;
      if (resolved.targetEl && scrolledRef.current !== targetKey) {
        scrolledRef.current = targetKey;
        resolved.targetEl.scrollIntoView?.({ block: "nearest", inline: "nearest" });
      }
      const measured = measureSpotlight(dialogEl, shown.target);
      setSpot((prev2) => sameSpot(prev2, measured) ? prev2 : measured);
      const extras = [...new Set(stepControls(shown))].filter((name) => name !== shown.target).map((name) => measureSpotlight(dialogEl, name)).filter(Boolean);
      const holeKey = JSON.stringify(extras);
      if (holesRef.current !== holeKey) {
        holesRef.current = holeKey;
        setHoles(extras);
      }
      const form = dialogEl?.querySelector?.(FORM_MARKER2);
      const open = Boolean(form);
      formOpenRef.current = open;
      setFormOpen((previous) => previous === open ? previous : open);
      onFormOpenChange?.(open);
      if (countMiss) judgeMissing(dialogEl, resolved, Boolean(dialogEl?.querySelector?.("[data-tour-loading]")));
    };
    const schedule = () => {
      if (typeof cancelAnimationFrame === "function") cancelAnimationFrame(raf);
      if (typeof requestAnimationFrame === "function") raf = requestAnimationFrame(() => sync(false));
      else sync(false);
    };
    let missTimer = 0;
    const onMutate = (records) => {
      const layer = layerRef.current;
      if (layer && Array.isArray(records) && records.every((record) => layer.contains?.(record.target))) return;
      schedule();
      if (mutationWantsMissCheck(records)) {
        clearTimeout(missTimer);
        missTimer = setTimeout(() => {
          if (typeof requestAnimationFrame === "function") missRaf = requestAnimationFrame(() => sync(true));
          else sync(true);
        }, MISS_RECHECK_MS);
      }
    };
    sync(true);
    const settleTimer = setTimeout(() => sync(true), 580);
    window.addEventListener?.("resize", schedule);
    dialogEl.addEventListener?.("scroll", schedule, true);
    dialogEl.addEventListener?.("animationend", schedule, true);
    let observer = null;
    if (typeof MutationObserver === "function") {
      observer = new MutationObserver(onMutate);
      observer.observe(dialogEl, { childList: true, subtree: true, attributes: false });
    }
    return () => {
      clearTimeout(settleTimer);
      if (recheckRef.current !== 0) {
        clearTimeout(recheckRef.current);
        recheckRef.current = 0;
      }
      if (typeof cancelAnimationFrame === "function") {
        cancelAnimationFrame(raf);
        cancelAnimationFrame(missRaf);
      }
      window.removeEventListener?.("resize", schedule);
      dialogEl.removeEventListener?.("scroll", schedule, true);
      dialogEl.removeEventListener?.("animationend", schedule, true);
      observer?.disconnect();
    };
  }, [active, step, currentPage, dialogRef, tourKey, index]);
  if (!active || !step) return null;
  const stepKey = `${tourKey}:${index}`;
  const shownStep = resolvedStep?.key === stepKey ? resolvedStep.step : step;
  const activeSpot = step.page && step.page !== currentPage ? null : spot;
  const narrowViewport = typeof window !== "undefined" && typeof window.innerWidth === "number" && window.innerWidth <= 640;
  const fallbackStyle = narrowViewport ? { left: 12, right: 12, bottom: 12 } : { right: 20, bottom: 20 };
  const cardStyle = placeCard(activeSpot, cardSize.width, cardSize.height) ?? fallbackStyle;
  const holeList = step.page && step.page !== currentPage ? [] : holes2;
  const backdropStyle = activeSpot ? { clipPath: backdropClip(activeSpot, holeList) } : void 0;
  return (0, import_react48.createElement)(
    "div",
    {
      ref: layerRef,
      className: "bt-tour-layer",
      role: "dialog",
      "aria-modal": false,
      "aria-label": t(shownStep.title),
      "data-tour-mode": tour.mode,
      "data-tour-step": shownStep.target
    },
    (0, import_react48.createElement)("div", {
      className: activeSpot ? "bt-tour-backdrop" : "bt-tour-backdrop bt-tour-backdrop-dim",
      // The mask catches stray clicks so the guide stays put; with a form open it must
      // stop doing that, or the input the user just asked for cannot be clicked at all.
      style: tourBackdropBlocks(formOpen) ? backdropStyle : { ...backdropStyle, pointerEvents: "none" },
      "data-tour-blocking": tourBackdropBlocks(formOpen) ? "yes" : "no",
      onMouseDown: (event) => event.stopPropagation()
    }),
    activeSpot ? (0, import_react48.createElement)("div", {
      className: "bt-tour-spot",
      "aria-hidden": true,
      style: { left: activeSpot.left, top: activeSpot.top, width: activeSpot.width, height: activeSpot.height }
    }) : null,
    (0, import_react48.createElement)(
      "div",
      {
        ref: cardRef,
        tabIndex: -1,
        className: "bt-tour-card",
        "data-tour-card": "",
        style: cardStyle,
        onMouseDown: (event) => event.stopPropagation()
      },
      (0, import_react48.createElement)(
        "div",
        { className: "bt-tour-head" },
        (0, import_react48.createElement)("span", { className: "bt-tour-title" }, t(shownStep.title)),
        steps.length > 1 ? (0, import_react48.createElement)("span", { className: "bt-tour-count" }, `${index + 1} / ${steps.length}`) : null
      ),
      (0, import_react48.createElement)("p", { className: "bt-tour-cue" }, t(shownStep.cue)),
      (0, import_react48.createElement)(
        "div",
        { className: "bt-tour-foot" },
        (0, import_react48.createElement)("button", { type: "button", className: "bt-tour-skip", onClick: dismiss }, t("Skip")),
        (0, import_react48.createElement)(
          "div",
          { className: "bt-tour-nav" },
          index > 0 ? (0, import_react48.createElement)("button", { type: "button", className: "bt-soft bt-soft-sm", onClick: prev }, t("Back")) : null,
          (0, import_react48.createElement)("button", { type: "button", className: "bt-send bt-soft-sm", onClick: next, "data-tour-next": "" }, isLast ? t("Done") : t("Next"))
        )
      )
    )
  );
}

