// src/client/bot-browsers.js
var STORE_KEY = STORAGE.browsers;
var MAX_LIVE = 6;
var READ_TIMEOUT_MS = 1e4;
var PREVIEW_TIMEOUT_MS = 3e3;
var RESIZE_LATER_MS = 200;
var SEARCH_URL = "https://www.bing.com/search?q=";
var PREVIEW_SCRIPT = `(() => {
  const meta = key => document.querySelector('meta[name="' + key + '"],meta[property="' + key + '"]')?.content ?? ''
  const paragraph = [...document.querySelectorAll('main p, article p, p')].map(node => node.innerText ?? '').find(text => text.trim().length > 40) ?? ''
  const text = meta('description') || meta('og:description') || paragraph || document.body?.innerText || ''
  return text.replace(/\\s+/g, ' ').trim().slice(0, 200)
})()`;
var EMPTY = { url: "", title: "", favicon: null, loading: false, canGoBack: false, canGoForward: false, error: null, live: false, excerpt: "" };
function createAppViewProxy(bridge, botId, tabId) {
  const listeners2 = /* @__PURE__ */ new Map();
  const state = { url: "", title: "", loading: false, canGoBack: false, canGoForward: false };
  const fire = (name, event = {}) => {
    for (const listener of listeners2.get(name) ?? []) listener({ type: name, ...event });
  };
  return {
    isAppViewProxy: true,
    style: {},
    dataset: {},
    addEventListener(name, listener, options = {}) {
      listeners2.set(name, [...listeners2.get(name) ?? [], listener]);
      options.signal?.addEventListener("abort", () => this.removeEventListener(name, listener), { once: true });
    },
    removeEventListener(name, listener) {
      listeners2.set(name, (listeners2.get(name) ?? []).filter((item) => item !== listener));
    },
    setAttribute() {
    },
    remove() {
      void bridge.views.place(tabId, null, false);
    },
    getURL() {
      return state.url;
    },
    getTitle() {
      return state.title;
    },
    isLoading() {
      return state.loading;
    },
    canGoBack() {
      return state.canGoBack;
    },
    canGoForward() {
      return state.canGoForward;
    },
    loadURL(url) {
      return bridge.views.navigate(botId, tabId, url);
    },
    executeJavaScript(script) {
      return bridge.views.read(botId, tabId, script);
    },
    goBack() {
      return bridge.views.command(botId, tabId, "back");
    },
    goForward() {
      return bridge.views.command(botId, tabId, "forward");
    },
    reload() {
      return bridge.views.command(botId, tabId, "reload");
    },
    stop() {
      return bridge.views.command(botId, tabId, "stop");
    },
    focus() {
      return bridge.views.focus(botId, tabId);
    },
    update(next) {
      Object.assign(state, next);
      fire("did-navigate");
      fire("did-stop-loading");
      fire("page-title-updated");
      if (!state.loading) fire("dom-ready");
    }
  };
}
var METADATA_HOST = /^(169\.254\.\d+\.\d+|\[fd00:ec2::254\]|metadata\.google\.internal)$/i;
var BLOCKED = "Cloud metadata addresses do not open here.";
var blockedAddress = (url) => URL.canParse(url) && METADATA_HOST.test(new URL(url).hostname);
function browserAddress(input) {
  const text = String(input ?? "").trim();
  if (text === "") return null;
  if (/^[a-z][a-z\d+.-]*:\/\//i.test(text)) return /^https?:\/\//i.test(text) && URL.canParse(text) ? new URL(text).href : null;
  if (/^(about|javascript|data|file|blob|chrome|devtools|view-source):/i.test(text)) return null;
  const host = text.split(/[/?#]/)[0];
  const local = /^(localhost|127(\.\d+){3}|10(\.\d+){3}|192\.168(\.\d+){2}|172\.(1[6-9]|2\d|3[01])(\.\d+){2}|\[[\da-f:]+\])(:\d+)?$/i.test(host);
  const looksLikeHost = !/\s/.test(text) && (local || /^[^\s.]+(\.[^\s.]+)+(:\d+)?$/.test(host));
  if (looksLikeHost && URL.canParse(`http://${text}`)) return new URL(`${local ? "http" : "https"}://${text}`).href;
  return `${SEARCH_URL}${encodeURIComponent(text)}`;
}
function createBotBrowsers({ bridge, createSource: createSource2, storage = globalThis.localStorage, document: doc = globalThis.document, guestFactory }) {
  const views = /* @__PURE__ */ new Map();
  const owner = /* @__PURE__ */ new Map();
  const tabs = createSource2({});
  const pages = createSource2({});
  const holds = createSource2({});
  const store = sharedMap(STORE_KEY, storage);
  let saved = store.read();
  const seen = /* @__PURE__ */ new Set();
  let layer;
  let shown = null;
  let rect = null;
  let visible = false;
  let resizeLater = 0;
  let disposed = false;
  let serial = 0;
  const makeGuest = guestFactory ?? (bridge.views ? ({ botId, tabId }) => ({ element: createAppViewProxy(bridge, botId, tabId), appView: true }) : ({ document: document2 }) => ({ element: document2.createElement("webview"), appView: false }));
  const appViewEvents = bridge.views?.subscribe?.((change) => {
    const { botId, tabId } = change ?? {};
    if (!botId || !tabId) return;
    if (change.type === "closed") {
      const entry2 = views.get(tabId);
      entry2?.stop();
      views.delete(tabId);
      owner.delete(tabId);
      tabs.set((snapshot) => {
        const current = snapshot[botId];
        if (!current) return snapshot;
        const ids = current.ids.filter((id) => id !== tabId);
        if (ids.length === 0) {
          const next = { ...snapshot };
          delete next[botId];
          return next;
        }
        return { ...snapshot, [botId]: { ids, active: current.active === tabId ? ids.at(-1) : current.active } };
      });
      pages.set((snapshot) => {
        const { [tabId]: _, ...rest } = snapshot;
        return rest;
      });
      persist(botId);
      return;
    }
    if (!owner.has(tabId)) owner.set(tabId, botId);
    if (change.type === "created") {
      ensureTabs(botId);
      tabs.set((snapshot) => {
        const own = snapshot[botId] ?? { ids: [], active: null };
        if (own.ids.includes(tabId)) return snapshot;
        return { ...snapshot, [botId]: { ids: [...own.ids, tabId], active: tabId } };
      });
      publish2(tabId, { url: change.url ?? "", title: change.title ?? "", live: true });
      persist(botId);
      void open(tabId);
    }
    const entry = views.get(tabId);
    if (entry?.appView) {
      entry.botAttached = change.botAttached === true;
      entry.ready = change.loading !== true;
      entry.element.update(change);
      if (entry.ready) {
        observe(entry);
        void preview(tabId);
      }
    }
    publish2(tabId, change);
  });
  const savedTab = (botId, tabId) => saved[botId]?.tabs?.find((entry) => entry.id === tabId);
  const publish2 = (tabId, patch) => pages.set((state) => {
    const botId = owner.get(tabId);
    return { ...state, [tabId]: { ...EMPTY, ...savedTab(botId, tabId), ...state[tabId], ...patch } };
  });
  const save = (botId, entry) => {
    saved = store.update((stored) => setEntry(stored, botId, entry), saved);
  };
  const persist = (botId) => {
    const state = tabs.getSnapshot()[botId];
    const snapshot = pages.getSnapshot();
    save(botId, state && {
      tabs: state.ids.map((id) => ({ id, url: snapshot[id]?.url ?? "", title: snapshot[id]?.title ?? "" })),
      active: state.active
    });
  };
  const ensureTabs = (botId) => {
    if (tabs.getSnapshot()[botId] !== void 0) return;
    const entries2 = saved[botId]?.tabs ?? [];
    const ids = entries2.map((entry) => entry.id);
    const active = ids.includes(saved[botId]?.active) ? saved[botId].active : ids.at(-1) ?? null;
    for (const entry of entries2) owner.set(entry.id, botId);
    tabs.set((state) => ({ ...state, [botId]: { ids, active } }));
    for (const entry of entries2) publish2(entry.id, { url: entry.url ?? "", title: entry.title ?? "", live: false });
  };
  const ensureLayer = () => {
    if (layer?.isConnected) return layer;
    layer = doc.createElement("div");
    layer.className = "bt-browser-layer";
    Object.assign(layer.style, { position: "fixed", inset: "0", zIndex: "41", pointerEvents: "none" });
    doc.body.append(layer);
    return layer;
  };
  const place = (entry) => {
    const box = rect ?? { left: 0, top: 0, width: 800, height: 600 };
    if (entry.appView) {
      void bridge.views.place(entry.tabId, box, shown === entry.tabId && visible && Boolean(rect));
      return;
    }
    Object.assign(entry.element.style, {
      left: `${box.left}px`,
      top: `${box.top}px`,
      width: `${box.width}px`,
      height: `${box.height}px`,
      visibility: shown === entry.tabId && visible && rect ? "visible" : "hidden"
    });
  };
  async function preview(tabId) {
    const entry = views.get(tabId);
    if (entry === void 0 || !entry.ready || !/^https?:/i.test(entry.element.getURL())) return false;
    let timer;
    const timeout = new Promise((resolve2) => {
      timer = setTimeout(() => resolve2(""), PREVIEW_TIMEOUT_MS);
    });
    try {
      const excerpt = await Promise.race([entry.element.executeJavaScript(PREVIEW_SCRIPT), timeout]);
      if (typeof excerpt !== "string" || excerpt === "" || views.get(tabId) !== entry) return false;
      publish2(tabId, { excerpt });
      return true;
    } catch {
      return false;
    } finally {
      clearTimeout(timer);
    }
  }
  const observe = (entry) => {
    const { element } = entry;
    if (!entry.ready) return;
    const url = element.getURL();
    if (url.startsWith("about:blank#")) return;
    if (entry.fresh) {
      element.clearHistory();
      entry.fresh = false;
    }
    const title = element.getTitle();
    publish2(entry.tabId, { url, title, loading: element.isLoading(), canGoBack: element.canGoBack(), canGoForward: element.canGoForward(), live: true });
    persist(entry.botId);
  };
  async function create(tabId) {
    const botId = owner.get(tabId);
    const guest = await makeGuest({ bridge, document: doc, botId, tabId });
    const pending = pages.getSnapshot()[tabId]?.url || savedTab(botId, tabId)?.url;
    const reservation = guest.appView ? void 0 : await bridge.acquire(`bot:${botId}`);
    if (disposed) {
      if (reservation) await bridge.release(reservation.lease).catch(() => {
      });
      else await bridge.views.close(botId, tabId).catch(() => {
      });
      return void 0;
    }
    if (guest.appView) await bridge.views.create(botId, tabId, pending ?? "");
    const element = guest.element;
    element.dataset.sidebarBrowserFrame = "webview";
    Object.assign(element.style, { position: "fixed", display: "flex", border: "0", pointerEvents: "auto", background: "#fff" });
    element.dataset.btBrowser = tabId;
    if (!guest.appView) {
      element.setAttribute("name", reservation.lease);
      element.setAttribute("partition", reservation.partition);
      element.setAttribute("allowpopups", "");
      element.setAttribute("src", `about:blank#${reservation.lease}`);
    }
    const entry = { botId, tabId, element, lease: reservation?.lease, appView: guest.appView, botAttached: false, ready: false, fresh: !guest.appView, pending: guest.appView ? void 0 : pending, usedAt: Date.now() };
    const lifetime = new AbortController();
    entry.stop = () => lifetime.abort();
    const { signal } = lifetime;
    if (!guest.appView) {
      const unsubscribe = bridge.onOpenRequested(reservation.lease, (url) => void openTab(botId, url));
      signal.addEventListener("abort", unsubscribe, { once: true });
    }
    element.addEventListener("dom-ready", () => {
      entry.ready = true;
      observe(entry);
      if (entry.pending) {
        const url = entry.pending;
        entry.pending = void 0;
        void element.loadURL(url).catch(() => {
        });
      }
    }, { signal });
    for (const name of ["did-navigate", "did-navigate-in-page", "did-start-loading", "did-stop-loading", "page-title-updated"]) {
      element.addEventListener(name, () => observe(entry), { signal });
    }
    element.addEventListener("did-stop-loading", () => {
      void preview(tabId);
    }, { signal });
    element.addEventListener("page-favicon-updated", (event) => {
      const favicon = event.favicons?.[0];
      if (typeof favicon === "string" && favicon.startsWith("data:")) publish2(tabId, { favicon });
    }, { signal });
    element.addEventListener("did-start-navigation", (event) => {
      if (!event.isMainFrame) return;
      if (blockedAddress(event.url)) {
        element.stop();
        publish2(tabId, { loading: false, error: BLOCKED });
        return;
      }
      publish2(tabId, { loading: true, error: null });
    }, { signal });
    element.addEventListener("did-fail-load", (event) => {
      if (event.isMainFrame && event.errorCode !== -3) publish2(tabId, { loading: false, error: event.errorDescription || `Error ${event.errorCode}` });
    }, { signal });
    element.addEventListener("render-process-gone", () => {
      if (views.get(tabId) === void 0) return;
      void release(tabId);
      publish2(tabId, { loading: false, error: "The page crashed." });
    }, { signal });
    views.set(tabId, entry);
    if (!guest.appView) ensureLayer().append(element);
    place(entry);
    publish2(tabId, { live: true, loading: Boolean(entry.pending) });
    if (guest.appView) {
      const state = (await bridge.views.sync(botId)).find((view) => view.tabId === tabId);
      if (state) {
        entry.botAttached = state.botAttached === true;
        element.update(state);
      }
    }
    return entry;
  }
  const opening = /* @__PURE__ */ new Map();
  function open(tabId) {
    const entry = views.get(tabId);
    if (entry) return Promise.resolve(entry);
    let job = opening.get(tabId);
    if (job === void 0) {
      job = create(tabId).catch((error) => {
        console.warn("[mark-bot] browser acquire", error);
        publish2(tabId, { loading: false, error: String(error?.message ?? error) });
        return void 0;
      }).finally(() => opening.delete(tabId));
      opening.set(tabId, job);
      void job.then(() => trim());
    }
    return job;
  }
  function trim() {
    const idle = [...views.values()].filter((entry) => !entry.appView && !entry.botAttached && entry.tabId !== shown).sort((a, b) => a.usedAt - b.usedAt);
    while ([...views.values()].filter((entry) => !entry.appView).length > MAX_LIVE && idle.length > 0) void release(idle.shift().tabId);
  }
  async function release(tabId) {
    const entry = views.get(tabId);
    if (entry === void 0) return;
    if (entry.appView) {
      await bridge.views.place(tabId, rect ?? { left: 0, top: 0, width: 800, height: 600 }, false);
      return;
    }
    views.delete(tabId);
    entry.stop();
    entry.element.remove();
    publish2(tabId, { live: false, loading: false });
    await bridge.release(entry.lease).catch((error) => console.warn("[mark-bot] browser release", error));
  }
  function openTab(botId, url) {
    ensureTabs(botId);
    const tabId = `t${Date.now().toString(36)}-${++serial}`;
    owner.set(tabId, botId);
    tabs.set((state) => {
      const own = state[botId] ?? { ids: [], active: null };
      return { ...state, [botId]: { ids: [...own.ids, tabId], active: tabId } };
    });
    publish2(tabId, { url: "", title: "", live: false });
    if (typeof url === "string" && url !== "") void navigate(tabId, url);
    persist(botId);
    return tabId;
  }
  async function closeTab(botId, tabId) {
    const state = tabs.getSnapshot()[botId];
    if (state === void 0 || !state.ids.includes(tabId)) return;
    await opening.get(tabId)?.catch(() => {
    });
    if (shown === tabId) await show2(null);
    if (views.get(tabId)?.appView) {
      await bridge.views.close(botId, tabId);
      views.get(tabId)?.stop();
      views.delete(tabId);
    } else await release(tabId);
    tabs.set((snapshot) => {
      const current = snapshot[botId];
      if (current === void 0 || !current.ids.includes(tabId)) return snapshot;
      const at = current.ids.indexOf(tabId);
      const ids = current.ids.filter((id) => id !== tabId);
      const active = current.active === tabId ? ids[Math.min(at, ids.length - 1)] ?? null : current.active;
      const next = { ...snapshot };
      if (ids.length === 0) delete next[botId];
      else next[botId] = { ids, active };
      return next;
    });
    owner.delete(tabId);
    pages.set((snapshot) => {
      if (snapshot[tabId] === void 0) return snapshot;
      const { [tabId]: _, ...rest } = snapshot;
      return rest;
    });
    persist(botId);
  }
  function activate(botId, tabId) {
    ensureTabs(botId);
    const state = tabs.getSnapshot()[botId];
    if (state === void 0 || !state.ids.includes(tabId) || state.active === tabId) return;
    tabs.set((snapshot) => ({ ...snapshot, [botId]: { ...state, active: tabId } }));
    persist(botId);
  }
  const activeTab = (botId) => tabs.getSnapshot()[botId]?.active ?? null;
  async function show2(tabId, box = null) {
    if (tabId !== null && tabId === shown && visible && box !== null) {
      rect = box;
      const entry2 = views.get(tabId);
      if (entry2) place(entry2);
      clearTimeout(resizeLater);
      resizeLater = setTimeout(() => {
        for (const other of views.values()) place(other);
      }, RESIZE_LATER_MS);
      return;
    }
    shown = tabId;
    if (box) rect = box;
    visible = tabId !== null && box !== null;
    for (const entry2 of views.values()) place(entry2);
    if (tabId === null) return;
    const entry = await open(tabId);
    if (entry === void 0 || shown !== tabId) return;
    entry.usedAt = Date.now();
    place(entry);
  }
  async function navigate(tabId, input) {
    const url = browserAddress(input);
    if (url === null || blockedAddress(url)) {
      publish2(tabId, { error: url === null ? "Only http and https addresses open here." : BLOCKED });
      return false;
    }
    const entry = await open(tabId);
    if (entry === void 0) return false;
    publish2(tabId, { url, loading: true, error: null });
    persist(owner.get(tabId));
    if (!entry.ready) entry.pending = url;
    else void entry.element.loadURL(url).catch(() => {
    });
    return true;
  }
  async function forget(botId) {
    ensureTabs(botId);
    for (const tabId of tabs.getSnapshot()[botId]?.ids ?? []) {
      await opening.get(tabId)?.catch(() => {
      });
      if (shown === tabId) await show2(null);
      if (views.get(tabId)?.appView) {
        await bridge.views.close(botId, tabId);
        views.get(tabId)?.stop();
        views.delete(tabId);
      } else await release(tabId);
      owner.delete(tabId);
      pages.set((snapshot) => {
        if (snapshot[tabId] === void 0) return snapshot;
        const { [tabId]: _, ...rest } = snapshot;
        return rest;
      });
    }
    tabs.set((snapshot) => {
      if (snapshot[botId] === void 0) return snapshot;
      const { [botId]: _, ...rest } = snapshot;
      return rest;
    });
    save(botId, void 0);
    seen.delete(botId);
    await bridge.forget?.(`bot:${botId}`)?.catch((error) => console.warn("[mark-bot] browser forget", error));
  }
  return {
    tabs,
    pages,
    holds,
    setHolds(value) {
      holds.set(value && typeof value === "object" ? value : {});
    },
    /** Restore a Bot's saved strip (or an empty one) so the panel can render it. */
    ensureTabs,
    openTab,
    closeTab,
    activate,
    preview,
    show: show2,
    navigate,
    command(tabId, name) {
      const entry = views.get(tabId);
      if (!entry?.ready) return;
      if (name === "back" && entry.element.canGoBack()) entry.element.goBack();
      else if (name === "forward" && entry.element.canGoForward()) entry.element.goForward();
      else if (name === "reload") entry.element.reload();
      else if (name === "stop") entry.element.stop();
    },
    focus(tabId) {
      views.get(tabId)?.element.focus();
    },
    /** Pages a read can reach: each Bot's active tab, live and showing a document. */
    openPages() {
      const open2 = {};
      const snapshot = pages.getSnapshot();
      for (const [botId, state] of Object.entries(tabs.getSnapshot())) {
        const tabId = state.active;
        const entry = tabId ? views.get(tabId) : void 0;
        const page = tabId ? snapshot[tabId] : void 0;
        if (entry?.ready && page?.url) open2[botId] = { url: page.url, title: page.title };
      }
      return open2;
    },
    /** A Bot's read reaches its active tab. */
    async read(botId) {
      const tabId = activeTab(botId);
      const entry = tabId ? views.get(tabId) : void 0;
      if (!entry?.ready) throw new Error("This Bot has no browser page open.");
      let timer;
      const timeout = new Promise((_, reject) => {
        timer = setTimeout(() => reject(new Error("The page took too long to read.")), READ_TIMEOUT_MS);
      });
      try {
        return await Promise.race([entry.element.executeJavaScript(READ_PAGE_SCRIPT), timeout]);
      } finally {
        clearTimeout(timer);
      }
    },
    noteRead(botId) {
      const tabId = activeTab(botId);
      if (tabId) publish2(tabId, { readAt: Date.now() });
    },
    release,
    forget,
    /** Forget every Bot outside `botIds`, as when Bots were deleted from another window. */
    retain(botIds) {
      const keep = new Set(botIds);
      const known = /* @__PURE__ */ new Set([...Object.keys(tabs.getSnapshot()), ...Object.keys(saved), ...owner.values(), ...seen]);
      for (const entry of views.values()) known.add(entry.botId);
      for (const botId of keep) seen.add(botId);
      return Promise.all([...known].filter((botId) => !keep.has(botId)).map(forget));
    },
    dispose() {
      disposed = true;
      clearTimeout(resizeLater);
      for (const entry of views.values()) {
        if (entry.appView) void bridge.views.place(entry.tabId, rect ?? { left: 0, top: 0, width: 800, height: 600 }, false);
        else void release(entry.tabId);
      }
      appViewEvents?.();
      layer?.remove();
    }
  };
}
var sleep = (ms) => new Promise((resolve2) => setTimeout(resolve2, ms));
function serveBrowserReads({ browsers, post, clientId = globalThis.crypto.randomUUID(), retryMs = 1e3 }) {
  let stopped = false;
  let poll;
  let reported = "";
  const answered = /* @__PURE__ */ new Map();
  const answer = async ({ id, botId }) => {
    let job = answered.get(id);
    if (job === void 0) {
      job = (async () => {
        try {
          const result = { id, ok: true, page: await browsers.read(botId) };
          browsers.noteRead(botId);
          return result;
        } catch (error) {
          return { id, ok: false, error: error instanceof Error ? error.message : String(error) };
        }
      })();
      answered.set(id, job);
      if (answered.size > 200) answered.delete(answered.keys().next().value);
    }
    await post("browser-result", await job).catch((error) => console.warn("[mark-bot] browser result", error));
  };
  const loop = async () => {
    let failures = 0;
    while (!stopped) {
      poll = new AbortController();
      const open = browsers.openPages();
      reported = JSON.stringify(open);
      try {
        const response = await post("browser-wait", { clientId, open }, poll.signal);
        browsers.setHolds?.(response?.holds);
        failures = 0;
        const requests = Array.isArray(response) ? response : response?.requests;
        for (const request of Array.isArray(requests) ? requests : []) void answer(request);
      } catch {
        if (stopped) return;
        if (poll.signal.aborted) continue;
        failures += 1;
        await sleep(Math.min(3e4, retryMs * 2 ** Math.min(failures, 5)));
      }
    }
  };
  const offPages = browsers.pages.subscribe(() => {
    if (JSON.stringify(browsers.openPages()) !== reported) poll?.abort();
  });
  void loop();
  return () => {
    stopped = true;
    offPages();
    poll?.abort();
  };
}

