// src/client/index.js
var inject = ["sessions", "uiWorkspace", "uiConversation", "slots", "theme", "layout"];
function apply(ctx) {
  ctx.effect(() => installLocale(ctx.get("locale")), "mark-bot: interface copy");
  migrateStorage();
  const PREFS_KEY = STORAGE.prefs;
  let savedPrefs = {};
  try {
    savedPrefs = JSON.parse(localStorage.getItem(PREFS_KEY) ?? "{}") ?? {};
  } catch {
    savedPrefs = {};
  }
  const roster = createSource({ ...EMPTY_ROSTER, prefs: savedPrefs });
  const unreadStore = sharedMap(STORAGE.unread);
  const reactionStore = sharedMap(STORAGE.reactions);
  const seenStore = sharedMap(STORAGE.seen);
  let seenAt = seenStore.read();
  const ui2 = createSource({ details: null, view: "details", renaming: false, tab: null, side: null, newChat: null, exchange: null, menu: null, voice: null, palette: null, quote: null, settings: null, memory: null, toast: null, signIn: null, renameAgent: null, unread: unreadStore.read(), reactions: reactionStore.read(), visits: {}, panelYield: false, leftDrawer: false, bootFailed: false, goalCompose: null, goalOpen: null });
  let sidebarSaved = readSidebar();
  const sidebarPref = createSource(sidebarSaved.pref);
  const frame = createSource({ viewport: typeof window === "undefined" ? 0 : window.innerWidth, sidebarWidth: sidebarSaved.width, collapsedWidth: 0, collapsed: false });
  const surface = createSource({ mode: readMode(), plain: false });
  const settingsShellHeld = createSource(false);
  let settingsShell = null;
  let agentSessionCache = /* @__PURE__ */ new Set();
  try {
    agentSessionCache = new Set(JSON.parse(localStorage.getItem(STORAGE.agentSessions) ?? "[]"));
  } catch {
    agentSessionCache = /* @__PURE__ */ new Set();
  }
  const pendingAdopt = /* @__PURE__ */ new Map();
  const pendingAgentSession = /* @__PURE__ */ new Map();
  const agentNewInFlight = /* @__PURE__ */ new Map();
  const isAgentSessionId = (id) => isAgentSession(roster.getSnapshot(), agentSessionCache, id) || pendingAdopt.has(id);
  const agentOfSession = (id) => roster.getSnapshot().agentOf[id] ?? pendingAdopt.get(id);
  const workspaces = ctx.get("workspaces");
  const workspaceOf = (sessionId) => {
    const items = workspaces?.list?.getSnapshot()?.items ?? [];
    return items.find((item) => item.sessionIds?.includes(sessionId))?.workspaceId;
  };
  let expected2 = null;
  const setPlain = (plain) => surface.set((state) => state.plain === plain ? state : { ...state, plain });
  const dropPanels = () => ui2.set((state) => state.details || state.renaming ? { ...state, details: null, view: "details", renaming: false, tab: null } : state);
  const seenKey = (id) => roster.getSnapshot().byId?.[id]?.id ?? roster.getSnapshot().roomsById?.[id]?.id ?? id;
  const leaveVisits = (ids) => {
    seenAt = seenStore.update((seen) => noteLeft(seen, ids.map(seenKey), Date.now()), seenAt);
  };
  ctx.effect(() => {
    const onPageHide = () => leaveVisits(Object.keys(ui2.getSnapshot().visits ?? {}));
    window.addEventListener("pagehide", onPageHide);
    return () => window.removeEventListener("pagehide", onPageHide);
  }, "mark-bot: remember visits on page hide");
  ctx.effect(() => {
    const onStorage = (event) => {
      if (event.storageArea !== localStorage) return;
      if (event.key === null || event.key === unreadStore.key) ui2.set((state) => ({ ...state, unread: unreadStore.read(state.unread) }));
      if (event.key === null || event.key === reactionStore.key) ui2.set((state) => ({ ...state, reactions: reactionStore.read(state.reactions) }));
      if (event.key === null || event.key === seenStore.key) seenAt = seenStore.read(seenAt);
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, "mark-bot: follow other windows");
  const activity = createSource({});
  const work = createSource({ bots: {}, approvals: [] });
  let workKey = "";
  let liveKey;
  const live = createSource({});
  const computer = createSource({});
  let computerKey = "{}";
  const cards = createSource({});
  const heldCards = createSource({});
  const turnClock = createSource({});
  let activityKey = "{}";
  const memoryNews = createSource({});
  let memoryNewsKey;
  const noteMemoryNews = (next) => {
    const key = JSON.stringify(next);
    if (key === memoryNewsKey) return;
    const opening = memoryNewsKey === void 0;
    memoryNewsKey = key;
    memoryNews.set((state) => Object.fromEntries(Object.entries(next).map(([id, entry]) => [
      id,
      state[id]?.at === entry.at ? state[id] : { ...entry, seen: opening ? 0 : Date.now() }
    ])));
  };
  const writeUnread = (id, value) => {
    const unread = unreadStore.update((marks) => setUnread(marks, id, value), ui2.getSnapshot().unread);
    ui2.set((state) => JSON.stringify(state.unread) === JSON.stringify(unread) ? state : { ...state, unread });
  };
  const refreshed = /* @__PURE__ */ new Set();
  let pulls = 0;
  let applied = 0;
  const pull = async () => {
    const order = ++pulls;
    const known = roster.getSnapshot();
    const value = await call("state", { since: known.revision, models: known.modelsKey ?? "", live: liveKey, locale: language() });
    if (order < applied) return;
    applied = order;
    if (value.liveKey !== void 0) liveKey = value.liveKey;
    if (value.activity !== void 0) {
      const nextActivity = JSON.stringify(value.activity);
      if (nextActivity !== activityKey) {
        activityKey = nextActivity;
        activity.set(value.activity);
      }
    }
    if (value.work !== void 0) {
      const nextWork = JSON.stringify(value.work);
      if (nextWork !== workKey) {
        workKey = nextWork;
        work.set(value.work);
      }
    }
    if (value.computerLive !== void 0) {
      const nextComputer = JSON.stringify(value.computerLive);
      if (nextComputer !== computerKey) {
        computerKey = nextComputer;
        computer.set(value.computerLive);
      }
    }
    if (value.memoryNews !== void 0) noteMemoryNews(value.memoryNews);
    const current = roster.getSnapshot();
    const live2 = {};
    if (value.connectors !== void 0 && JSON.stringify(value.connectors) !== JSON.stringify(current.connectors ?? [])) live2.connectors = value.connectors;
    if (value.capabilityStatuses !== void 0 && JSON.stringify(value.capabilityStatuses) !== JSON.stringify(current.capabilityStatuses ?? {})) live2.capabilityStatuses = value.capabilityStatuses;
    if (value.phone !== void 0 && JSON.stringify(value.phone) !== JSON.stringify(current.phone ?? null)) live2.phone = value.phone;
    if (value.learning !== void 0 && JSON.stringify(value.learning) !== JSON.stringify(current.learning ?? {})) live2.learning = value.learning;
    if (value.learningSettled !== void 0 && JSON.stringify(value.learningSettled) !== JSON.stringify(current.learningSettled ?? {})) live2.learningSettled = value.learningSettled;
    if (value.btwCards !== void 0 && JSON.stringify(value.btwCards) !== JSON.stringify(current.btwCards ?? {})) live2.btwCards = value.btwCards;
    if (value.sideChats !== void 0 && JSON.stringify(value.sideChats) !== JSON.stringify(current.sideChats ?? {})) live2.sideChats = value.sideChats;
    if (value.imStatus !== void 0 && JSON.stringify(value.imStatus) !== JSON.stringify(current.imStatus ?? {})) live2.imStatus = value.imStatus;
    if (value.imVia !== void 0 && JSON.stringify(value.imVia) !== JSON.stringify(current.imVia ?? {})) live2.imVia = value.imVia;
    if (Object.keys(live2).length > 0 && current.ready) roster.set({ ...current, ...live2 });
    if (value.unchanged || value.revision === current.revision && value.modelsKey === current.modelsKey) return;
    if (Object.keys(seenAt).length === 0) leaveVisits([...value.bots, ...value.rooms].map((entry) => entry.id));
    roster.set(indexRoster(value));
    try {
      const ids = (value.agents ?? []).flatMap((agent) => agent.sessions ?? []);
      localStorage.setItem(STORAGE.agentSessions, JSON.stringify(ids));
      agentSessionCache = new Set(ids);
    } catch {
    }
    const listed = ctx.sessions.list.getSnapshot().byId ?? {};
    for (const id of pendingAdopt.keys()) {
      if (roster.getSnapshot().agentOf[id] !== void 0 || listed[id] === void 0) pendingAdopt.delete(id);
    }
    for (const [agentId, sessionId] of pendingAgentSession) {
      if (listed[sessionId] !== void 0 || roster.getSnapshot().agentOf[sessionId] !== agentId) pendingAgentSession.delete(agentId);
    }
    for (const id of [...value.bots.map(currentPart), ...value.rooms.map((room2) => room2.sessionId ?? room2.id)]) {
      if (refreshed.has(id)) continue;
      refreshed.add(id);
      void Promise.resolve(ctx.sessions.refreshProjections?.(id)).catch(quietly("refresh projections"));
    }
  };
  ctx.effect(() => {
    let stopped = false;
    let running = false;
    let timer;
    let misses = 0;
    const loop = async () => {
      clearTimeout(timer);
      if (running || stopped) return;
      running = true;
      try {
        await pull();
        misses = 0;
        ui2.set((state) => state.bootFailed ? { ...state, bootFailed: false } : state);
      } catch (error) {
        if (!stopped) {
          console.warn("[mark-bot] state", error);
          if (error?.code === "HTTP_404") {
            misses += 1;
            if (misses >= 10 && !roster.getSnapshot().ready) ui2.set((state) => state.bootFailed ? state : { ...state, bootFailed: true });
          }
        }
      } finally {
        running = false;
      }
      if (!stopped) timer = setTimeout(loop, document.hidden ? 1e4 : 1500);
    };
    const wake = () => {
      if (!document.hidden) void loop();
    };
    document.addEventListener("visibilitychange", wake);
    void loop();
    return () => {
      stopped = true;
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", wake);
    };
  }, "mark-bot: roster poll");
  const update = createSource({ available: false, phase: "idle" });
  let wakeUpdate = () => {
  };
  ctx.effect(() => {
    let stopped = false;
    let timer;
    const loop = async () => {
      clearTimeout(timer);
      if (stopped) return;
      const value = await call("update-check", { fresh: false }).catch(() => null);
      if (stopped) return;
      if (value) update.set((previous) => ({ ...value, app: previous.app, ownApp: previous.ownApp }));
      timer = setTimeout(loop, value?.phase === "installing" || value?.dsh?.phase === "installing" ? 2e3 : 60 * 6e4);
    };
    wakeUpdate = loop;
    void loop();
    return () => {
      stopped = true;
      clearTimeout(timer);
      wakeUpdate = () => {
      };
    };
  }, "mark-bot: update check");
  const appUpdates = window.dshDesktop?.protocolVersion === 1 ? window.dshDesktop.updates ?? null : null;
  if (appUpdates?.status && appUpdates.subscribe) {
    ctx.effect(() => {
      let stopped = false;
      const take = (app) => {
        if (!stopped && app) update.set((previous) => ({ ...previous, app }));
      };
      void appUpdates.status().then(take, () => {
      });
      const unsubscribe = appUpdates.subscribe(take);
      return () => {
        stopped = true;
        unsubscribe?.();
      };
    }, "mark-bot: app update status");
  }
  const ownAppUpdates = globalThis.dsBotApp?.updates ?? null;
  if (ownAppUpdates?.state && ownAppUpdates.subscribe) {
    ctx.effect(() => {
      let stopped = false;
      const take = (ownApp) => {
        if (!stopped && ownApp) update.set((previous) => ({ ...previous, ownApp }));
      };
      void ownAppUpdates.state().then(take, () => {
      });
      const unsubscribe = ownAppUpdates.subscribe(take);
      return () => {
        stopped = true;
        unsubscribe?.();
      };
    }, "mark-bot: own app update state");
  }
  const bridge = (window.dshDesktop?.protocolVersion === 1 ? window.dshDesktop.browser : globalThis.dsBotApp?.browser) ?? null;
  const browsers = bridge ? createBotBrowsers({ bridge, createSource }) : null;
  if (browsers) {
    ctx.effect(() => {
      let stopReads = null;
      const sync = () => {
        const snapshot = roster.getSnapshot();
        if (!snapshot.ready) return;
        const on = snapshot.browser === true;
        if (on && !stopReads) stopReads = serveBrowserReads({ browsers, post: call });
        if (!on && stopReads) {
          stopReads();
          stopReads = null;
        }
        void browsers.retain(snapshot.bots.map((bot) => bot.id));
        ui2.set((state) => state.details && state.view === "browser" && (!on || !snapshot.byId[state.details]) ? { ...state, view: "details" } : state);
      };
      sync();
      const offRoster = roster.subscribe(sync);
      return () => {
        offRoster();
        stopReads?.();
        browsers.dispose();
      };
    }, "mark-bot: Bot browsers");
  }
  ctx.effect(() => () => {
    markupCache.clear();
  }, "mark-bot: character markup");
  const installMentions = () => {
    const style = installStyles("", "mentions");
    let last = "";
    const render = () => {
      const next = roster.getSnapshot().bots.map((bot) => {
        const anchor = `.bt-bubble a[href="${MENTION_ORIGIN}${bot.id}"]`;
        const chip = /\s/.test(bot.name) ? "" : `[class*="_userRow"] [data-ref-chip="file"][title="@${bot.name.replace(/["\\]/g, "\\$&")}" i]`;
        const look = lookOf(bot);
        const marks = chip ? `${anchor}::before,${chip}::before` : `${anchor}::before`;
        const mark2 = look.image ? `${marks}{background:center/cover url("${look.image}");-webkit-mask:none;mask:none;border-radius:50%}` : `${marks}{background:${paintCss(look.color)};-webkit-mask-image:${maskOf(look.shape)};mask-image:${maskOf(look.shape)}}`;
        const chipBase = chip ? `${chip}{color:inherit;font-weight:600}${chip}>svg{display:none}${chip}::before{content:"";display:inline-block;flex:none;width:16px;height:16px;margin-right:3px;vertical-align:-3px;-webkit-mask:${DEFAULT_MASK} center/contain no-repeat;mask:${DEFAULT_MASK} center/contain no-repeat}` : "";
        return `${anchor}{color:${inkText(look.color)}}${chipBase}${mark2}`;
      }).join("\n");
      if (next !== last) style.textContent = last = next;
    };
    render();
    const offRoster = roster.subscribe(render);
    const offRegistry = registry.subscribe(render);
    return () => {
      offRoster();
      offRegistry();
      style.remove();
    };
  };
  const installTheme = () => {
    const style = installStyles("", "theme");
    let key = "";
    let releaseTokens = null;
    const render = () => {
      const snapshot = roster.getSnapshot();
      const prefs = snapshot.ready ? snapshot.prefs ?? {} : savedPrefs;
      const themes = allThemes();
      const id = themes[prefs.theme] ? prefs.theme : "deepseek";
      const accent = isHex(prefs.accent) ? prefs.accent : void 0;
      const motion = prefs.motion === "quiet" || prefs.motion === "lively" ? prefs.motion : "normal";
      const layout = layoutOf(prefs);
      const width = widthOf(prefs);
      const flatWidth = flatWidthOf(prefs);
      document.body.dataset.btMotion = motion;
      document.body.dataset.btLayout = layout;
      document.body.style.setProperty("--bt-msg-w", String(width / 100));
      document.body.style.setProperty("--bt-flat-w", String(flatWidth / 100));
      const next = `${id}|${accent ?? ""}|${motion}|${layout}|${width}|${flatWidth}|${registry.getSnapshot()}`;
      if (next === key) return;
      key = next;
      style.textContent = themeCss(themes[id], accent);
      const release = releaseTokens;
      releaseTokens = ctx.theme.overrideTokens("mark-bot", shellTokens(themes[id]));
      if (typeof release === "function") release();
      if (snapshot.ready) {
        try {
          localStorage.setItem(PREFS_KEY, JSON.stringify({ theme: prefs.theme, accent: prefs.accent, motion: prefs.motion, layout: prefs.layout, width: prefs.width, flatWidth: prefs.flatWidth, thinking: prefs.thinking, defaultBotModel: prefs.defaultBotModel, enterToSend: prefs.enterToSend }));
        } catch {
        }
      }
    };
    render();
    const offRoster = roster.subscribe(render);
    const offRegistry = registry.subscribe(render);
    return () => {
      offRoster();
      offRegistry();
      try {
        if (typeof releaseTokens === "function") releaseTokens();
      } finally {
        delete document.body.dataset.btMotion;
        delete document.body.dataset.btLayout;
        document.body.style.removeProperty("--bt-msg-w");
        document.body.style.removeProperty("--bt-flat-w");
        style.remove();
      }
    };
  };
  ctx.effect(() => {
    const hub = { registerShape, registerTheme, themes: () => Object.keys(allThemes()), shapes: () => Object.keys(SHAPES) };
    const queued = Array.isArray(window.dshBotQueue) ? window.dshBotQueue : [];
    window.dshBot = hub;
    window.dshBotQueue = { push: (task) => {
      try {
        task(hub);
      } catch (error) {
        console.warn("[mark-bot] registration", error);
        noteClientError("registration", error);
      }
    } };
    for (const task of queued) window.dshBotQueue.push(task);
    return () => {
      if (window.dshBot === hub) delete window.dshBot;
      delete window.dshBotQueue;
    };
  }, "mark-bot: registry");
  ctx.inject(["shortcuts"], (scope) => {
    scope.effect(() => holdShellShortcuts(scope.shortcuts), "mark-bot: settings shortcut");
  });
  const after = (promise) => promise.then(async (value) => {
    await pull().catch(() => {
    });
    return value;
  });
  const partFor = (id) => {
    const snapshot = roster.getSnapshot();
    const bot = snapshot.byId[id];
    if (bot !== void 0) return currentPart(bot);
    const room2 = snapshot.roomsById[id];
    return room2 === void 0 ? id : room2.sessionId ?? room2.id;
  };
  const agentSessions = (agentId) => {
    const ids = [...roster.getSnapshot().agentsById[agentId]?.sessions ?? []];
    for (const [id, owner] of pendingAdopt) if (owner === agentId && !ids.includes(id)) ids.push(id);
    return ids;
  };
  const latestAgentSession = (agentId, list) => agentSessions(agentId).sort((a, b) => (list.byId[b]?.updatedAt ?? 0) - (list.byId[a]?.updatedAt ?? 0))[0];
  const mainView = () => Object.values(ctx.sessions.list.getSnapshot().byId ?? {}).find((session) => (session?.retainedBy?.mainView ?? 0) > 0)?.id;
  const show2 = listedOpener({ list: ctx.sessions.list, refresh: () => Promise.resolve(ctx.sessions.refresh?.()).catch(quietly("refresh sessions")), open: (target) => {
    expected2 = target;
    ctx.uiWorkspace.openSession(target);
  }, current: mainView });
  const closeVoiceFor = (target) => {
    ui2.set((state) => state.voice === null || state.voice === void 0 ? state : { ...state, voice: voiceAfterSwitch(state.voice, target) });
  };
  const landMain = (target) => {
    closeVoiceFor(target);
    show2(target);
  };
  const offMainWatch = ctx.sessions.list?.subscribe;
  if (typeof offMainWatch === "function") {
    ctx.effect(() => {
      let last = mainView();
      const off = offMainWatch(() => {
        const now = mainView();
        if (now === last) return;
        last = now;
        closeVoiceFor(partFor(now));
      });
      return () => {
        if (typeof off === "function") off();
      };
    }, "mark-bot: follow the host's main view");
  }
  const panelFolded = (view) => {
    const state = ui2.getSnapshot();
    if (state.details === null) return false;
    const f = frame.getSnapshot();
    return frameLayout({ viewport: f.viewport, sidebarWidth: f.sidebarWidth, pref: sidebarPref.getSnapshot(), drawer: state.leftDrawer, panel: { view: view ?? state.view, yielded: state.panelYield === true } }).panel === "folded";
  };
  const yieldBrowser = (state) => state.panelYield === true || panelFolded("browser");
  const homeToMainBot = () => {
    const snapshot = roster.getSnapshot();
    if (!snapshot.ready || !snapshot.mainBotId) return;
    const main = mainView();
    if (main !== void 0 && snapshot.byId[main] === void 0 && snapshot.roomsById[main] === void 0) {
      actions.openSession(snapshot.mainBotId);
    }
  };
  const ensureBotHome = () => {
    if (roster.getSnapshot().ready) homeToMainBot();
    else {
      const off = roster.subscribe(() => {
        if (!roster.getSnapshot().ready) return;
        off();
        homeToMainBot();
      });
    }
  };
  const actions = {
    ...teamActions({ call, after, partFor, roster, ui: ui2, live, cards, heldCards, turnClock, panelFolded }),
    learningAnswer: (id, approve) => after(call("learning-answer", { id, approve })),
    // The full-pane overlays sit above the conversation, so opening one must dismiss them
    // or the click appears to do nothing.
    isAgentSession: (id) => isAgentSessionId(id),
    openSession: (id) => {
      if (isAgentSessionId(id)) return actions.openAgentSession(id);
      const target = partFor(id);
      ui2.set((state) => {
        const next = { ...state };
        if (state.newChat || state.exchange || state.menu || state.palette) {
          next.newChat = null;
          next.exchange = null;
          next.menu = null;
          next.palette = null;
        }
        next.voice = voiceAfterSwitch(state.voice, target);
        return next;
      });
      setPlain(false);
      landMain(target);
    },
    // The conversation replacements withdraw for a plain Session; set the surface
    // before the navigation so the Bot skin never flashes.
    openAgentSession: (sessionId) => {
      ui2.set((state) => ({
        ...state,
        voice: voiceAfterSwitch(state.voice, sessionId),
        newChat: null,
        exchange: null,
        menu: null,
        palette: null,
        details: null,
        view: "details",
        renaming: false,
        tab: null
      }));
      setPlain(true);
      landMain(sessionId);
    },
    addAgent: async () => {
      const agent = await after(call("add-agent"));
      if (agent?.sessions?.[0] !== void 0) actions.openAgentSession(agent.sessions[0]);
      return agent;
    },
    openAgent: (agentId) => {
      const agent = roster.getSnapshot().agentsById[agentId];
      if (agent === void 0) return;
      const list = ctx.sessions.list.getSnapshot();
      const latest = latestAgentSession(agentId, list);
      if (latest === void 0) return actions.newAgentSession(agentId);
      actions.openAgentSession(latest);
    },
    newAgentSession: async (agentId) => {
      const agent = roster.getSnapshot().agentsById[agentId];
      if (agent === void 0) return;
      return singleFlight(agentNewInFlight, agentId, async () => {
        const list = ctx.sessions.list.getSnapshot();
        const latest = latestAgentSession(agentId, list);
        const pending = pendingAgentSession.get(agentId);
        if (pending !== void 0 && list.byId[pending] !== void 0) pendingAgentSession.delete(agentId);
        const reuse = agentSessionToReuse(list, latest, pending);
        if (reuse !== void 0) {
          actions.openAgentSession(reuse);
          return reuse;
        }
        const { sessionId } = await after(call("agent-session", { agentId, workspaceId: workspaceOf(latest) }));
        if (ctx.sessions.list.getSnapshot().byId[sessionId] === void 0) pendingAgentSession.set(agentId, sessionId);
        actions.openAgentSession(sessionId);
        return sessionId;
      });
    },
    archiveAgentSession: async (agentId, sessionId) => {
      await after(call("agent-archive", { agentId, sessionId }));
      const list = ctx.sessions.list.getSnapshot();
      const main = Object.values(list.byId ?? {}).find((session) => (session?.retainedBy?.mainView ?? 0) > 0)?.id;
      if (main !== sessionId) return;
      const rest = roster.getSnapshot().agentsById[agentId]?.sessions ?? [];
      if (rest.length > 0) actions.openAgent(agentId);
      else if (roster.getSnapshot().mainBotId) actions.openSession(roster.getSnapshot().mainBotId);
    },
    renameAgentSession: (agentId, sessionId, title) => after(call("agent-rename", { agentId, sessionId, title })),
    beginAgentRename: (sessionId) => ui2.set((state) => ({ ...state, renameAgent: sessionId })),
    endAgentRename: () => ui2.set((state) => state.renameAgent ? { ...state, renameAgent: null } : state),
    // Removing the Agent archives every Session it owns; one of them may fill the
    // main view, and it must not stay there wearing the Bot surface afterwards.
    removeAgent: async (agentId) => {
      const owned = agentSessions(agentId);
      const result = await after(call("remove-agent", { agentId }));
      const list = ctx.sessions.list.getSnapshot();
      const main = Object.values(list.byId ?? {}).find((session) => (session?.retainedBy?.mainView ?? 0) > 0)?.id;
      if (main !== void 0 && owned.includes(main) && roster.getSnapshot().mainBotId) actions.openSession(roster.getSnapshot().mainBotId);
      return result;
    },
    // `last` is the Bot conversation the view held before it cleared: when that part
    // was archived for a fresh one, the view goes on in the fresh one.
    landOn: async (id, last) => {
      if (last) await pull().catch(() => {
      });
      const bot = last ? roster.getSnapshot().byId[last.botId] : void 0;
      setPlain(false);
      const target = bot && currentPart(bot) !== last.sessionId ? currentPart(bot) : partFor(id);
      landMain(target);
    },
    selectPanel: (id) => {
      ctx.layout.selectPanel(id);
    },
    toggleSidebar: () => {
      ctx.layout.toggleSidebar();
    },
    // The left column's own preference: 'open', 'rail' or 'hidden'. The switch
    // remembers the shown one it hid; a drag sets the open column's width.
    setSidebarPref: (pref) => {
      const next = pref === "rail" || pref === "hidden" ? pref : "open";
      sidebarSaved = { ...sidebarSaved, pref: next, ...next === "hidden" ? {} : { shown: next } };
      writeSidebar(sidebarSaved);
      sidebarPref.set(next);
    },
    toggleLeftHidden: () => {
      ui2.set((state) => state.leftDrawer || state.panelYield ? { ...state, leftDrawer: false, panelYield: false } : state);
      actions.setSidebarPref(toggledPref(sidebarPref.getSnapshot(), sidebarSaved.shown));
    },
    setSidebarWidth: (width) => {
      sidebarSaved = { ...sidebarSaved, width };
      writeSidebar(sidebarSaved);
      frame.set((state) => state.sidebarWidth === width ? state : { ...state, sidebarWidth: width });
    },
    setLeftDrawer: (on) => ui2.set((state) => state.leftDrawer === on ? state : { ...state, leftDrawer: on }),
    setPanelYield: (on) => ui2.set((state) => state.panelYield === on ? state : { ...state, panelYield: on }),
    // Agent mode hands the surface back to the shell; everything open on the Bot
    // surface closes first so nothing stale reopens on the way back.
    surfaceMode: () => surface.getSnapshot().mode,
    setSurface: (mode, restoreSidebar = true) => {
      if (mode !== "bot" && mode !== "agent") return;
      if (surface.getSnapshot().mode === mode) {
        if (mode === "bot") ensureBotHome();
        return;
      }
      if (mode === "agent") {
        ui2.set((state) => ({ ...state, details: null, view: "details", settings: null, palette: null, newChat: null, menu: null, voice: null, exchange: null, memory: null, toast: null }));
      }
      writeMode(mode);
      surface.set((state) => ({ ...state, mode }));
      if (mode === "agent" && restoreSidebar && window.innerWidth >= DSH_NARROW && dshCollapsed() === true) ctx.layout.toggleSidebar();
      if (mode !== "bot") return;
      ensureBotHome();
    },
    markUnread: (id) => writeUnread(id, true),
    beginVisit: (id) => {
      const made = roster.getSnapshot().byId[id] ?? roster.getSnapshot().roomsById[id];
      const seen = seenAt[seenKey(id)] ?? (made?.createdBy && Number.isFinite(made.createdAt) ? made.createdAt : null);
      ui2.set((state) => ({ ...state, visits: { ...state.visits, [id]: { seen, entered: Date.now() } } }));
    },
    endVisit: (id) => {
      leaveVisits([id]);
      ui2.set((state) => {
        if (!(id in (state.visits ?? {}))) return state;
        const visits = { ...state.visits };
        delete visits[id];
        return { ...state, visits };
      });
    },
    toggleReaction: (key, index, emoji) => {
      const reactions = reactionStore.update((saved) => toggleReaction(saved, key, index, emoji), ui2.getSnapshot().reactions);
      ui2.set((state) => ({ ...state, reactions }));
    },
    clearUnread: (id) => writeUnread(id, false)
  };
  if (browsers) {
    Object.assign(actions, {
      // The globe button: the Bot's active tab in the browser view, or a new tab.
      openBrowser: (id) => {
        const bot = roster.getSnapshot().byId[id];
        if (!bot) return;
        browsers.ensureTabs(bot.id);
        if (browsers.tabs.getSnapshot()[bot.id]?.active == null) browsers.openTab(bot.id);
        ui2.set((state) => ({ ...state, details: id, view: "browser", renaming: false, tab: null, panelYield: yieldBrowser(state) }));
      },
      // '+' on the strip or the drawer's new-tab card: a blank tab in the browser view.
      browserNewTab: (id) => {
        const bot = roster.getSnapshot().byId[id];
        if (!bot) return null;
        browsers.ensureTabs(bot.id);
        const tabId = browsers.openTab(bot.id);
        ui2.set((state) => ({ ...state, details: id, view: "browser", renaming: false, tab: null, panelYield: yieldBrowser(state) }));
        return tabId;
      },
      // A drawer card: its tab active, the panel on the browser view.
      browserPick: (id, tabId) => {
        const bot = roster.getSnapshot().byId[id];
        if (!bot) return;
        browsers.activate(bot.id, tabId);
        ui2.set((state) => ({ ...state, details: id, view: "browser", panelYield: yieldBrowser(state) }));
      },
      browserEnsure: (botId) => browsers.ensureTabs(botId),
      browserCloseTab: (botId, tabId) => browsers.closeTab(botId, tabId),
      browserActivate: (botId, tabId) => browsers.activate(botId, tabId),
      browserShow: (tabId, box) => browsers.show(tabId, box),
      browserNavigate: (tabId, input) => browsers.navigate(tabId, input),
      browserCommand: (tabId, name) => browsers.command(tabId, name),
      browserFocus: (tabId) => browsers.focus(tabId),
      browserTakeover: bridge.views ? async (botId) => {
        const result = await call("browser-takeover", { botId });
        await bridge.views.hold(botId, true);
        return result;
      } : void 0,
      browserStop: bridge.views ? async (botId) => {
        const result = await call("browser-stop", { botId });
        await bridge.views.hold(botId, true);
        return result;
      } : void 0,
      // `answer` is a handoff card's { callId, outcome }; the panel's Give back sends none.
      browserGiveBack: bridge.views ? async (botId, answer = {}) => {
        const result = await call("browser-give-back", { botId, ...answer });
        await bridge.views.hold(botId, false);
        return result;
      } : void 0,
      // Cookie imports, only where the bridge offers them (the desktop app): a file or an
      // installed browser's profile is previewed, then applied into the Bot's storage key.
      browserImport: typeof bridge.importSources === "function" ? {
        sources: () => bridge.importSources(),
        pick: () => bridge.importPick(),
        live: (source, close) => bridge.importLive(source, close),
        apply: (botId, pending) => bridge.importApply(`bot:${botId}`, pending),
        cancel: (pending) => bridge.importCancel(pending)
      } : null
    });
  }
  actions.signInEntry = () => ctx.slots.entries?.("settings.models.sign-in")?.[0] ?? null;
  actions.canSignIn = () => Boolean(actions.signInEntry());
  actions.signIn = () => ui2.set((state) => ({ ...state, signIn: (state.signIn ?? 0) + 1 }));
  actions.closeSignIn = () => ui2.set((state) => ({ ...state, signIn: null }));
  actions.accountT = () => ctx.get("locale").bind("settings.account");
  actions.hasPlugins = () => ctx.get("pluginNavigation") !== void 0;
  actions.openPlugins = () => ctx.get("pluginNavigation")?.openList();
  actions.speech = () => ctx.get("remote.speech") ?? void 0;
  actions.openHarnessOnboarding = (id) => settingsShell?.openOnboarding(id);
  actions.voiceSetup = (providerId) => {
    const navigation = ctx.get("pluginNavigation");
    if (navigation !== void 0) return { navigate: () => navigation.openBundle(VOICE_BUNDLE) };
    const speech = ctx.get("remote.speech");
    return speech === void 0 || providerId === void 0 ? null : { prepare: () => requestPreparation(speech, providerId) };
  };
  actions.closingReply = (sessionId, turn) => {
    try {
      const binding = ctx.sessions.binding(sessionId);
      if (binding === void 0) return null;
      return closingReplyText(ctx.uiConversation.binding(binding).target("chat").getSnapshot(), turn);
    } catch {
      return null;
    }
  };
  actions.seatAccount = (on) => ui2.set((state) => state.accountSeated === on ? state : { ...state, accountSeated: on });
  actions.installUpdate = async () => {
    const value = await call("update-install");
    update.set((previous) => ({ ...previous, ...value }));
    wakeUpdate();
  };
  actions.installDshUpdate = async () => {
    const dsh = await call("dsh-update-install");
    update.set((previous) => ({ ...previous, dsh }));
    wakeUpdate();
  };
  actions.openAppUpdates = async (verified) => {
    const app = await appUpdates?.status?.();
    if (app) update.set((previous) => ({ ...previous, app }));
    if (sameVersion(app?.version, verified)) await appUpdates.open();
  };
  actions.checkUpdate = async () => {
    const value = await call("update-check", { fresh: true });
    update.set((previous) => ({ ...value, app: previous.app, ownApp: previous.ownApp }));
    wakeUpdate();
  };
  actions.checkOwnApp = async () => {
    await ownAppUpdates?.check?.();
  };
  actions.installOwnApp = async () => {
    await ownAppUpdates?.install?.();
  };
  actions.openOwnApp = async () => {
    await ownAppUpdates?.open?.();
  };
  const browserPages = browsers?.pages ?? createSource({});
  const browserTabs = browsers?.tabs ?? createSource({});
  const browserHolds = browsers?.holds ?? createSource({});
  const appComputer = globalThis.dsBotApp;
  if (typeof appComputer?.computer === "function") {
    ctx.effect(() => {
      const nameOf2 = (id) => roster.getSnapshot().byId[id]?.name ?? "a Bot";
      const sync = () => {
        const live2 = computer.getSnapshot();
        const name = (id) => nameOf2(id);
        const look = (id) => lookOf(roster.getSnapshot().byId[id]);
        const rows2 = (live2.leases ?? []).map((entry) => ({
          botId: entry.botId,
          name: name(entry.botId),
          app: entry.kind === "foreground" ? t("In the foreground") : entry.appName,
          label: entry.kind === "foreground" ? t("{name} · foreground", { name: name(entry.botId) }) : `${name(entry.botId)} · ${entry.appName}`,
          color: look(entry.botId).color,
          avatar: look(entry.botId).image
        }));
        for (const [botId, entry] of Object.entries(live2.bots ?? {})) {
          if (entry.waitingFor === "user-idle") rows2.push({ botId, waiting: true, name: name(botId), app: t("waits for the computer"), label: t("{name} waits for the computer", { name: name(botId) }), color: look(botId).color, avatar: look(botId).image });
        }
        appComputer.computer({
          rows: rows2,
          labels: { stop: t("Stop"), stopAll: t("Stop all"), letGo: t("Let it continue") }
        });
      };
      sync();
      return computer.subscribe(sync);
    }, "mark-bot: computer indicator");
  }
  if (typeof appComputer?.computerCursor === "function") {
    ctx.effect(() => {
      let dead = false;
      const pause = (ms) => new Promise((resolve2) => setTimeout(resolve2, ms));
      const run2 = async () => {
        let after2 = 0;
        while (!dead) {
          if (roster.getSnapshot().computer?.enabled !== true) {
            await pause(2e3);
            continue;
          }
          try {
            const reply = await call("computer-cursor-wait", { after: after2 });
            for (const event of reply?.events ?? []) {
              if (Number.isFinite(event.seq) && event.seq > after2) after2 = event.seq;
              if (Number.isFinite(event.t) && Number.isFinite(reply?.now) && reply.now - event.t > 3e3) continue;
              appComputer.computerCursor({ ...event, color: lookOf(roster.getSnapshot().byId[event.botId]).color, avatar: lookOf(roster.getSnapshot().byId[event.botId]).image });
            }
          } catch {
            await pause(2e3);
          }
        }
      };
      void run2();
      return () => {
        dead = true;
      };
    }, "mark-bot: computer cursor");
  }
  if (typeof appComputer?.idleSeconds === "function") {
    ctx.effect(() => {
      const push = () => {
        if (roster.getSnapshot().computer?.enabled !== true) return;
        void Promise.resolve(appComputer.idleSeconds()).then((idle) => {
          if (Number.isFinite(idle)) call("computer-user-active", { idleSeconds: idle }).catch(() => {
          });
        }).catch(() => {
        });
      };
      const timer = setInterval(push, 2e3);
      return () => {
        clearInterval(timer);
      };
    }, "mark-bot: computer user active");
  }
  if (typeof appComputer?.onComputerAction === "function") {
    appComputer.onComputerAction(({ kind, botId }) => {
      if (kind === "stop") void actions.computerStop(botId);
      else if (kind === "stopall") void actions.computerStop(null, true);
      else if (kind === "letgo") void actions.computerAllowForeground(botId);
    });
  }
  const face = () => ({ actions, hooks: { roster, ui: ui2, activity, work, memoryNews, registry, turnClock, live, computer, cards, heldCards, browserPages, browserTabs, browserHolds, surface, update, frame, sidebarPref, settingsShellHeld } });
  ctx.effect(() => {
    const offStyles = installCompiledStyles(SETTINGS_SHELL_CSS, "settings-shell");
    settingsShell = installSettingsShell(ctx, { face, actions, ui: ui2, held: settingsShellHeld });
    return () => {
      settingsShell?.dispose();
      settingsShell = null;
      offStyles();
    };
  }, "mark-bot: settings shell");
  const queueFace = (sessionId) => ({
    ...face(),
    updateQueue: async (itemId, action) => await ctx.sessions.binding(sessionId)?.session?.updateQueue(itemId, action) ?? { ok: false },
    loadImage: (attachment) => ctx.uiConversation.imageUrl(sessionId, attachment)
  });
  ctx.effect(() => noticeApprovals({
    work,
    roster,
    shownSession: () => Object.values(ctx.sessions.list.getSnapshot().byId ?? {}).find((session) => (session?.retainedBy?.mainView ?? 0) > 0)?.id,
    openSession: (id) => actions.openSession(id)
  }), "mark-bot: approval notifications");
  const assistantFace = (sessionId) => {
    const binding = ctx.sessions.binding(sessionId);
    if (binding === void 0) throw new Error(`mark-bot: unknown session "${sessionId}"`);
    const chat = ctx.uiConversation.binding(binding).target("chat");
    return { ...face(), keyedHooks: {
      turnSteps: (turn) => {
        const snapshot = chat.getSnapshot();
        if (snapshot === void 0) throw new Error("mark-bot: Chat target is unavailable");
        return snapshot.nodes.turnDataSource(Number(turn), "assistant-step");
      },
      turnContext: (turn) => {
        const snapshot = chat.getSnapshot();
        if (snapshot === void 0) throw new Error("mark-bot: Chat target is unavailable");
        return snapshot.nodes.turnDataSource(Number(turn), "context");
      }
    } };
  };
  actions.turnFacts = (sessionId) => {
    try {
      const binding = ctx.sessions.binding(sessionId);
      if (binding === void 0) return { turns: void 0, openTurn: void 0 };
      const conversation = ctx.uiConversation.binding(binding);
      const chat = conversation.target("chat").getSnapshot();
      return { turns: chat?.timeline?.turns, openTurn: conversation.openTurn.getSnapshot() };
    } catch {
      return { turns: void 0, openTurn: void 0 };
    }
  };
  actions.watchTurns = (sessionId, listener) => {
    try {
      const binding = ctx.sessions.binding(sessionId);
      if (binding === void 0) return () => {
      };
      const conversation = ctx.uiConversation.binding(binding);
      const offChat = conversation.target("chat").subscribe(listener);
      const offOpen = conversation.openTurn.subscribe(listener);
      return () => {
        offChat();
        offOpen();
      };
    } catch {
      return () => {
      };
    }
  };
  actions.steerQueued = async (sessionId) => {
    const session = ctx.sessions.binding(sessionId)?.session;
    if (session === void 0) return;
    if (await steerQueued(session) === "failed") {
      actions.reportError(new Error(t("Couldn’t steer the queued messages. Try again.")), "steer-queue");
    }
  };
  actions.canOpenTerminal = () => ctx.get("sidebarRight") !== void 0 && ctx.get("sidebarRightTabs")?.get("terminal") !== void 0;
  actions.newTerminal = () => {
    actions.closePanel();
    try {
      ctx.get("sidebarRight")?.openTab("terminal");
    } catch (error) {
      actions.reportError(error, "right-sidebar");
    }
  };
  actions.canOpenFiles = () => ctx.get("sidebarRight") !== void 0 && ctx.get("sidebarRightTabs")?.get("files") !== void 0;
  actions.openFiles = () => {
    actions.closePanel();
    try {
      ctx.get("sidebarRight")?.openTab("files");
    } catch (error) {
      actions.reportError(error, "right-sidebar");
    }
  };
  ctx.effect(() => {
    const sidebar = ctx.get("sidebarRight");
    if (!sidebar) return void 0;
    let open = rightColumnOpen(document);
    const switchWindow = createSwitchWindow((done) => setTimeout(done, 400));
    const collapseColumn = () => {
      try {
        if (sidebar.isExpanded()) sidebar.toggleExpanded();
      } catch (error) {
        actions.reportError(error, "right-sidebar");
      }
    };
    const observer = new MutationObserver(() => {
      const next = rightColumnOpen(document);
      const opening = next && !open;
      open = next;
      const verdict = opening ? columnOpened(ui2.getSnapshot().details !== null, switchWindow.pending) : null;
      if (verdict === "close-drawer") actions.closePanel();
      else if (verdict === "collapse-column") collapseColumn();
    });
    observer.observe(document.documentElement, {
      subtree: true,
      attributes: true,
      attributeFilter: RIGHTBAR_ATTRIBUTES
    });
    const offMounted = sidebar.mounted.subscribe(() => switchWindow.moved());
    let drawer = ui2.getSnapshot().details !== null;
    const offUi = ui2.subscribe(() => {
      const next = ui2.getSnapshot().details !== null;
      if (next && !drawer && drawerOpened(rightColumnOpen(document)) === "collapse-column") collapseColumn();
      drawer = next;
    });
    return () => {
      observer.disconnect();
      offMounted();
      offUi();
    };
  }, "mark-bot: one right panel");
  const BOT_PRIORITY = -100;
  const shadow = (name, options, component) => ctx.slots.inject(name, () => ctx.slots.register({
    name,
    ...options,
    ...options.priority === void 0 ? {} : { priority: freePriority(ctx.slots.entries(name), options) }
  }, component));
  const installHeader = () => ctx.slots.inject("conversation.session.header", () => installHeaderNavigation(ctx.slots, face, HeaderPill, BOT_PRIORITY));
  let atMenu = null;
  const installAtMenu = () => {
    const fiber = ctx.inject(["inputTriggers"], (scope) => {
      scope.effect(() => {
        const triggers = scope.inputTriggers;
        const controllerOf = (sessionId) => {
          const binding = ctx.sessions.binding(sessionId);
          return binding === void 0 ? void 0 : triggers.sessionOf(binding.ctx);
        };
        const launched = (sessionId) => controllerOf(sessionId)?.launcher.getSnapshot() === CHATS_SOURCE;
        const offs = [
          ...atSources({ roster, sessions: ctx.sessions, launched, iconFor: menuIcons(roster) }).map((source) => triggers.registerSource(source)),
          triggers.registerSource(sideSource({ roster, actions }))
        ];
        atMenu = { controllerOf };
        return () => {
          atMenu = null;
          for (const off of offs) off();
        };
      }, "mark-bot: @ menu");
    });
    return () => fiber.dispose();
  };
  actions.canReferenceChat = () => atMenu !== null;
  actions.referenceChat = (sessionId, span) => {
    const controller = atMenu?.controllerOf(sessionId);
    if (controller === void 0 || span === void 0) return;
    controller.toggleSource(CHATS_SOURCE, { trigger: "@", query: "", quoted: false, position: "inline", span });
  };
  const installFrameSync = () => {
    let lastDetails = ui2.getSnapshot().details;
    const sync = () => {
      const s = ui2.getSnapshot();
      const f = frame.getSnapshot();
      const opened = s.details !== null && lastDetails === null;
      lastDetails = s.details;
      const layout = frameLayout({ viewport: f.viewport, sidebarWidth: f.sidebarWidth, pref: sidebarPref.getSnapshot(), drawer: s.leftDrawer === true, panel: s.details === null ? null : { view: s.view, yielded: false } });
      if (s.details === null) {
        if (s.panelYield) actions.setPanelYield(false);
      } else if (!s.panelYield && opened && layout.panel === "folded") actions.setPanelYield(true);
      else if (s.panelYield && layout.panel === "shown") actions.setPanelYield(false);
      if (s.leftDrawer === true && layout.left !== "drawer") actions.setLeftDrawer(false);
    };
    const offs = [ui2.subscribe(sync), frame.subscribe(sync), sidebarPref.subscribe(sync)];
    return () => {
      for (const off of offs) off();
    };
  };
  const SHELL_SHEETS = [
    [SHELL_CSS, "shell"],
    [SIDEBAR_CSS, "sidebar"],
    [SECRET_CSS + CONNECTOR_CSS + CONNECTORS_PAGE_CSS, "secrets"],
    [LEARNING_CSS, "learning"],
    [MODEL_CSS + FOLDER_CSS + BOT_SETTINGS_CSS + AGENT_CARDS_CSS + GROUP_SETTINGS_CSS + AVATAR_LIBRARY_CSS, "models"],
    [USAGE_CSS, "usage"],
    [SCHEDULE_CSS, "schedules"],
    [FEEDBACK_CSS, "feedback"],
    [ABOUT_CSS, "about"],
    [MEMBER_CSS, "members"],
    [IM_CSS, "im"],
    [GOAL_CSS, "goal"],
    [USER_MESSAGE_CSS, "user-messages"],
    [WIDGET_CSS2, "widgets"],
    [HANDOFF_CSS, "handoff"],
    [SIDE_CSS, "side"],
    [BROWSER_CSS, "browser"]
  ];
  let shellSheets = 0;
  actions.holdSettingsLook = () => {
    if (shellSheets > 0) return () => {
    };
    const snapshot = roster.getSnapshot();
    const prefs = snapshot.ready ? snapshot.prefs ?? {} : savedPrefs;
    const themes = allThemes();
    const theme = themes[prefs.theme] ?? themes.deepseek;
    const offs = [
      ...SHELL_SHEETS.map(([text, tag]) => installCompiledStyles(botOwnCss(text), `settings-${tag}`)),
      installCompiledStyles(botOwnCss(themeCss(theme, isHex(prefs.accent) ? prefs.accent : void 0)), "settings-theme")
    ];
    return () => {
      for (const off of offs) off();
    };
  };
  const installShell = () => [
    () => {
      shellSheets += 1;
      return () => {
        shellSheets -= 1;
      };
    },
    ...SHELL_SHEETS.map(([text, tag]) => () => installCompiledStyles(text, tag)),
    () => installFrameWatch(frame),
    () => installFrameSync(),
    () => installTheme(),
    // Mac sidebars may unmount workspace content while collapsed. Keep the
    // portalled team column alive independently of that disposable seat.
    () => document.documentElement.dataset.platform === "darwin" ? shadow("shell.overlay", { id: "bot-sidebar", order: 20, inject: face }, TeamSidebar) : shadow("sidebar.workspaces", { priority: BOT_PRIORITY, inject: face }, TeamSidebar),
    () => shadow("sidebar.brand.mark", { priority: BOT_PRIORITY }, BrandMark),
    () => shadow("sidebar.brand.name", { priority: BOT_PRIORITY }, BrandName),
    () => shadow("sidebar.footer.action", { id: "bot-account", order: -200, inject: face }, FooterAccount),
    () => shadow("settings.trigger", { priority: BOT_PRIORITY }, YouAvatar),
    // The whale wins the seat over a shell account plugin's own launcher (the
    // Desktop's "··· More"), which comes back in Agent mode.
    () => shadow("settings.launcher", { priority: BOT_PRIORITY, inject: face }, AccountLauncher),
    () => shadow("shell.overlay", { id: "bot-computer", order: 40, inject: face }, ComputerIndicator),
    () => shadow("shell.overlay", { id: "bot", order: 50, inject: face }, Overlays),
    () => shadow("shell.overlay", { id: "bot-signin", order: 55, inject: face }, DeepSeekSignIn),
    () => shadow("shell.overlay", { id: "bot-toast", order: 60, inject: face }, ErrorToast)
  ];
  const installConversation = () => [
    () => installCompiledStyles(CONVERSATION_CSS, "conversation"),
    () => installCompiledStyles(TURN_ERROR_CSS, "turn-errors"),
    () => installCompiledStyles(QUEUE_CSS, "queue"),
    () => installMentions(),
    () => installAtMenu(),
    installHeader,
    () => shadow("conversation.chat.node", { key: "assistant-step", priority: BOT_PRIORITY, locale: "chat", inject: assistantFace }, AssistantCell),
    () => shadow("conversation.chat.node", { key: "turn-trigger", priority: BOT_PRIORITY, locale: "chat", inject: face }, TriggerCell),
    () => shadow("conversation.chat.node", { key: "tool-call", priority: BOT_PRIORITY, locale: "chat", inject: face }, ToolCell),
    () => shadow("conversation.chat.node", { key: "turn-process", priority: BOT_PRIORITY, locale: "chat", inject: face }, TurnProcessCell),
    // A failed turn shows what the user can do about it instead of the provider's raw text.
    () => shadow("conversation.chat.node", { key: "turn-error", priority: BOT_PRIORITY, locale: "chat", inject: face }, FailureCell),
    // DSH's own turn tail stays, so what other plugins add there shows, such as the
    // cards of the files a turn delivered; its copy and branch row is hidden.
    () => shadow("conversation.chat.turnTail", { id: "bot-turn-separators", order: 1e3, inject: face }, TurnTailCell),
    // A side question is not a transcript row. After its snapshot turn closes it
    // sits on that turn's tail, ahead of the time separator.
    () => shadow("conversation.chat.turnTail", { id: "bot-btw", order: 800, priority: BOT_PRIORITY, inject: face }, BtwTurnTail),
    () => shadow("conversation.chat.turnTail", { id: "bot-learning", order: 850, priority: BOT_PRIORITY, inject: face }, LearningTurnTail),
    // A Bot condenses its conversation without telling anyone; the chat keeps showing
    // every message.
    () => shadow("conversation.chat.node", { key: "question-reply", priority: BOT_PRIORITY, locale: "chat" }, AnsweredReply),
    () => shadow("conversation.chat.node", { key: "compaction", priority: BOT_PRIORITY, locale: "chat" }, CellEmpty),
    // A Bot chat leaves DSH's context lines (tool updates, injected context) out; a Bot
    // message spliced in mid-turn gets an event line from the step that reads it instead.
    () => shadow("conversation.chat.node", { key: "context", priority: BOT_PRIORITY, locale: "chat" }, CellEmpty),
    ...canDrawUserMessages() ? ["user", "steering"].map((key) => () => shadow("conversation.chat.node", { key, priority: BOT_PRIORITY, locale: "chat", inject: face }, UserMessageCell)) : [],
    () => shadow("conversation.input.permission", { priority: BOT_PRIORITY }, Nothing),
    () => shadow("conversation.input.plan", { priority: BOT_PRIORITY }, Nothing),
    // The composer carries no model picker or run statistics; a Bot's model lives
    // in its details panel.
    () => shadow("conversation.input.model", { priority: BOT_PRIORITY }, Nothing),
    () => shadow("conversation.composer.dock", { id: "activity", order: 0, priority: BOT_PRIORITY }, Nothing),
    () => shadow("conversation.composer.dock", { id: "usage", order: 1, priority: BOT_PRIORITY }, Nothing),
    () => shadow("conversation.composer.dock", { id: "btw", order: 2, priority: BOT_PRIORITY, inject: face }, BtwDock),
    () => shadow("conversation.input.left", { id: "bot-plus", order: -100, inject: face }, ComposerPlus),
    () => shadow("conversation.input.right", { id: "bot-voice", order: 100, inject: face }, ComposerVoice),
    () => shadow("conversation.composer", {
      priority: BOT_PRIORITY,
      select: (owner) => owner.pendingInteraction?.kind === "question" ? owner.pendingInteraction : null
    }, QuestionCard),
    () => shadow("conversation.input.dock", { id: "bot-members", order: -120, inject: face }, MemberDock),
    () => shadow("conversation.input.dock", { id: "bot-model", order: -110, inject: face }, ModelChoiceDock),
    () => shadow("conversation.input.dock", { id: "bot-question", order: -100, inject: face }, QuestionDock),
    () => shadow("conversation.input.dock", { id: "bot-view", order: -95, inject: face }, WidgetDock),
    () => shadow("conversation.input.dock", { id: "bot-secret", order: -90, inject: face }, SecretDock),
    () => shadow("conversation.input.dock", { id: "bot-connector", order: -89, inject: face }, ConnectorDock),
    () => shadow("conversation.input.dock", { id: "bot-mail", order: -88, inject: face }, MailDock),
    () => shadow("conversation.input.dock", { id: "bot-handoff", order: -85, inject: face }, HandoffDock),
    () => shadow("conversation.input.dock", { id: "bot-computer-handoff", order: -84, inject: face }, ComputerHandoffDock),
    () => shadow("conversation.input.dock", { id: "bot-computer-app", order: -83, inject: face }, AppAccessDock),
    () => shadow("conversation.input.dock", { id: "bot-learning", order: 850, priority: BOT_PRIORITY, inject: face }, LearningDock),
    // The shell's own queue dock lists every queued inbox row as the user's
    // drafts — including the team's relayed mail. Reusing its id puts ours in
    // its cell; it lists only the sends the user authored (#663).
    () => shadow("conversation.input.dock", { id: "queue", order: 20, priority: BOT_PRIORITY, inject: queueFace }, QueueDock)
  ];
  ctx.effect(() => installCompiledStyles(RETURN_TOKENS + RETURN_CSS, "return"), "mark-bot: return styles");
  ctx.effect(() => installCompiledStyles(COMPUTER_CSS, "computer"), "mark-bot: computer styles");
  shadow("sidebar.footer.action", { id: "bot-return", order: -300, inject: face }, BotReturn);
  ctx.effect(() => {
    let previous;
    const sync = () => {
      const list = ctx.sessions.list.getSnapshot();
      const main = Object.values(list.byId ?? {}).find((session) => (session?.retainedBy?.mainView ?? 0) > 0)?.id;
      const plain = isAgentSessionId(main);
      setPlain(plain);
      if (plain) dropPanels();
      if (main === previous) return;
      const before = previous;
      previous = main;
      const ours = expected2 !== null && main === expected2;
      expected2 = null;
      if (ours || main === void 0) return;
      if (surface.getSnapshot().mode !== "bot") return;
      const agentId = before !== void 0 ? agentOfSession(before) : void 0;
      if (agentId === void 0) return;
      const snapshot = roster.getSnapshot();
      if (snapshot.byId[main] !== void 0 || snapshot.roomsById[main] !== void 0 || agentOfSession(main) !== void 0) return;
      const row = list.byId[main];
      if (row?.origin === "subagent") return;
      const parent = row?.parentId ?? row?.parentSessionId;
      const forkedFromAgent = parent !== void 0 && agentOfSession(parent) === agentId;
      if (row?.blank !== true && !forkedFromAgent) return;
      pendingAdopt.set(main, agentId);
      setPlain(true);
      void call("agent-adopt", { agentId, sessionId: main }).then(() => pull()).catch((error) => {
        pendingAdopt.delete(main);
        console.warn("[mark-bot] agent-adopt", error);
        sync();
        actions.reportError(error, "agent-adopt");
      });
      const next = workspaceOf(main);
      if (list.byId[before]?.blank === true && next !== void 0 && workspaceOf(before) !== next) {
        void call("agent-archive", { agentId, sessionId: before }).then(() => pull()).catch(() => {
        });
      }
    };
    const offList = ctx.sessions.list.subscribe(sync);
    const offRoster = roster.subscribe(sync);
    sync();
    return () => {
      offList();
      offRoster();
    };
  }, "mark-bot: agent surface");
  ctx.effect(() => {
    const groups = surfaceGroups({ shell: installShell, conversation: installConversation }, {
      onError: (_group, error) => actions.reportError(new Error(t("Bot mode could not be set up here: {error}", { error: error?.message ?? String(error) })), "surface")
    });
    let verifyTimer = 0;
    let verifyAttempts = 0;
    const verifySidebar = () => {
      if (!groupsFor(surface.getSnapshot()).shell) return;
      let landed = false;
      let declared = true;
      try {
        const seat = document.documentElement.dataset.platform === "darwin" ? "shell.overlay" : "sidebar.workspaces";
        landed = ctx.slots.entries(seat).some((entry) => entry.component === TeamSidebar);
        declared = ctx.slots.spec?.(seat) !== void 0;
      } catch {
        declared = false;
      }
      if (landed) return;
      if (!declared) {
        if (verifyAttempts < 20) {
          verifyAttempts += 1;
          verifyTimer = setTimeout(verifySidebar, 250);
        }
        return;
      }
      if (verifyAttempts >= 3) return;
      verifyAttempts += 1;
      console.warn("[mark-bot] sidebar entry missing after shell mount; remounting");
      groups.remount("shell");
      verifyTimer = setTimeout(verifySidebar, 250);
    };
    const reconcile = () => {
      groups.reconcile(groupsFor(surface.getSnapshot()));
      clearTimeout(verifyTimer);
      verifyAttempts = 0;
      verifyTimer = setTimeout(verifySidebar, 250);
    };
    reconcile();
    if (surface.getSnapshot().mode === "bot") ensureBotHome();
    const unsub = surface.subscribe(reconcile);
    return () => {
      unsub();
      clearTimeout(verifyTimer);
      groups.dispose();
    };
  }, "mark-bot: surface");
}
