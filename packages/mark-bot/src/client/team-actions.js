// src/client/team-actions.js
function teamActions({ call: call2, after, partFor, roster, ui: ui2, live, cards, heldCards, turnClock, panelFolded }) {
  const locked = () => formLocks(settingsRoot(typeof document === "undefined" ? null : document));
  const memoryOf = (id) => roster.getSnapshot().roomsById[id] ? { roomId: id } : { botId: id };
  const yieldTo = (state, view) => state.panelYield === true || panelFolded?.(view) === true;
  const openSideChat = (sessionId, chatId) => {
    ui2.set((state) => ({ ...state, details: sessionId, view: "side", side: chatId ?? null, renaming: false, tab: null, panelYield: yieldTo(state, "side") }));
  };
  const openSettings = (page = "general", id = null) => {
    if (locked()) return;
    ui2.set((state) => ({ ...state, settings: { page, id }, menu: null, palette: null, newChat: null }));
  };
  return {
    // The pane starts at the rail's edge, so a floating drawer would stick out from under it.
    openNewChat: (mode, sectionId = null) => {
      ui2.set((state) => ({ ...state, newChat: mode, newChatSection: sectionId ?? null, menu: null, palette: null, leftDrawer: false }));
    },
    openPalette: (query = "") => {
      ui2.set((state) => ({ ...state, palette: { query, token: Date.now() }, newChat: null, menu: null }));
    },
    // The token keeps a late exit timer from closing a palette opened again since.
    closePalette: (token) => {
      ui2.set((state) => state.palette && (token === void 0 || state.palette.token === token) ? { ...state, palette: null } : state);
    },
    openExchange: (a, b) => {
      if (a && b) ui2.set((state) => ({ ...state, exchange: [a, b] }));
    },
    // The press that opens the pane is the gesture: unlock the playback element here, so
    // the paid clip this pane asks for next can actually be heard.
    openVoice: (id) => {
      if (!id) return;
      unlockPlayback();
      ui2.set((state) => ({ ...state, voice: id, menu: null }));
    },
    closeVoice: () => {
      ui2.set((state) => state.voice ? { ...state, voice: null } : state);
    },
    toggleDetails: (id, force) => {
      ui2.set((state) => {
        const details = force || state.details !== id || state.view !== "details" ? id : null;
        if (details === null && panelFolded?.("details") === true) return { ...state, renaming: false, tab: null, details: id, view: "details", panelYield: true };
        return { ...state, renaming: false, tab: null, details, view: "details" };
      });
    },
    // The open panel follows the main view; a subject with no browser (a group
    // chat, an outside Session) settles on the details view. So does one that
    // does not own the open side chat.
    followPanel: (id) => {
      ui2.set((state) => {
        if (!state.details || state.details === id) return state;
        const snap = roster.getSnapshot();
        const view = state.view === "browser" && snap.byId[id] === void 0 ? "details" : state.view === "side" && !(snap.sideChats?.[snap.byId[id]?.id] ?? []).some((chat) => chat?.id === state.side) ? "details" : state.view;
        return { ...state, details: id, view, renaming: false, tab: null };
      });
    },
    showDetails: (id, tab = null) => {
      ui2.set((state) => ({ ...state, details: id, view: "details", renaming: false, tab, panelYield: yieldTo(state, "details") }));
    },
    // Opening the conversation would move focus to its composer and blur the name field.
    renameBot: (id) => {
      ui2.set((state) => ({ ...state, details: id, view: "details", renaming: true, tab: null, panelYield: yieldTo(state, "details") }));
    },
    openSettings,
    // Mark Bot's own Models page: the providers DSH serves, their keys and models.
    openModels: () => openSettings("models"),
    closeSettings: () => {
      if (locked()) return;
      ui2.set((state) => state.settings ? { ...state, settings: null } : state);
    },
    openMemory: (id) => {
      ui2.set((state) => ({ ...state, memory: id, menu: null, palette: null }));
    },
    closeMemory: () => {
      ui2.set((state) => state.memory ? { ...state, memory: null } : state);
    },
    openConnectors: () => {
      ui2.set((state) => ({ ...state, settings: { page: "connectors", id: null }, menu: null, palette: null, newChat: null }));
    },
    setPanelView: (view) => {
      if (view !== "details" && view !== "browser" && view !== "side") return;
      ui2.set((state) => state.details && state.view !== view ? { ...state, view, panelYield: yieldTo(state, view) } : state);
    },
    // A side chat on the panel's own view, opened from the strip, the `···`
    // menus or `/side`. Closing the panel keeps the chats; only a tab's × deletes.
    openSideChat,
    // The roster is pulled before the panel opens on a new chat: a view on a chat
    // the roster does not hold yet folds back into details.
    newSideChat: async (sessionId) => {
      const value = await after(call2("side-new", { sessionId }));
      openSideChat(sessionId, value?.chatId);
      return value;
    },
    sideCall: (name, body) => after(call2(name, body)),
    askSide: (sessionId, chatId, text) => after(call2("side-ask", { sessionId, chatId, text })),
    cancelSide: (chatId, entryId) => after(call2("side-cancel", { chatId, entryId })),
    closeSideChat: (chatId) => {
      ui2.set((state) => state.details && state.view === "side" && state.side === chatId ? { ...state, view: "details", side: null } : state);
      return after(call2("side-close", { chatId }));
    },
    closePanel: () => {
      ui2.set((state) => state.details ? { ...state, details: null, view: "details", renaming: false, tab: null, side: null } : state);
    },
    quote: (sessionId, text) => ui2.set((state) => ({ ...state, quote: { sessionId, text, token: Date.now() } })),
    clearQuote: (token) => ui2.set((state) => state.quote?.token === token ? { ...state, quote: null } : state),
    setFlags: (id, flags) => after(call2("set-flags", { id, ...flags })),
    saveSection: (payload) => after(call2("section-save", payload)),
    reorderSections: (ids) => after(call2("section-order", { ids })),
    deleteSection: (id) => after(call2("section-delete", { id })),
    beginSectionRename: (id) => ui2.set((state) => ({ ...state, renameSection: id })),
    endSectionRename: () => ui2.set((state) => state.renameSection ? { ...state, renameSection: null } : state),
    deleteRoom: (id) => after(call2("delete-room", { id })),
    openMenu: (menu) => {
      ui2.set((state) => ({ ...state, menu, palette: null }));
    },
    closeMenu: () => {
      ui2.set((state) => state.menu ? { ...state, menu: null } : state);
    },
    closeOverlay: () => {
      ui2.set((state) => ({ ...state, newChat: null, newChatSection: null, exchange: null, details: state.newChat || state.exchange ? state.details : null }));
    },
    createBot: (payload) => after(call2("create-bot", payload)),
    // The avatar library: photos the user imported once, kept by the host.
    avatarLibrary: (options = {}) => call2("avatar-library", options),
    importAvatars: (items) => call2("avatar-import", { items }),
    deleteAvatar: (id) => call2("avatar-delete", { id }),
    // DeepSeek's speech synthesis: the status the pane acts on, the preference, and
    // one clip. The key never leaves the host; a clip comes back as base64 audio.
    deepseekServices: () => call2("deepseek-services"),
    setDeepseekServices: (patch) => after(call2("deepseek-services-config", patch)),
    // The way back from a refused key or an empty balance: the pane asks the host to drop
    // the recorded verdict instead of making the user toggle the voice to clear it.
    retryDeepseekServices: () => after(call2("deepseek-services-retry")),
    // The pane's own switch: saves the voice and answers with the fresh status, so the
    // settings row can show readiness without a second round trip.
    setReplyVoice: (tts) => after(call2("deepseek-services-config", { tts })),
    synthesizeSpeech: (body, signal) => call2("deepseek-synthesize", body, signal),
    createRoom: (members, options = {}) => after(call2("create-room", { members, ...options })),
    updateBot: (id, patch) => after(call2("update-bot", { id, ...patch })),
    // Give up one wait the Bot has on a hand-off that will not come back.
    abandonWork: (id) => after(call2("abandon-work", { id })),
    refreshModels: () => after(call2("models")).catch(() => {
    }),
    // One local agent's models: the first look starts its CLI, later ones read what it said.
    agentModels: (route) => after(call2("local-agent-models", { route })).catch(() => {
    }),
    efforts: (ref) => call2("efforts", { ref }),
    // Model providers and their API keys; DSH keeps them, and a key only travels to the host.
    providers: () => call2("providers"),
    setProviderKey: (provider, value) => after(call2("provider-key", { provider, value })),
    addProvider: (body) => after(call2("provider-add", body)),
    providerModels: (body) => call2("provider-models", body),
    removeProvider: (provider) => after(call2("provider-remove", { provider })),
    // After a failed turn: the Bot answers the user's last unanswered message, which is never sent again.
    resume: (botId) => after(call2("resume", { botId })),
    folders: () => call2("folders"),
    folderPick: () => call2("folder-pick"),
    folderList: (path2) => call2("folder-list", { path: path2 ?? "" }),
    setTeamWorkspace: (path2) => after(call2("team-workspace", { path: path2 })),
    deleteBot: (id) => after(call2("delete-bot", { id })),
    releasePrivate: (id) => after(call2("private-release", { id })),
    duplicateBot: (id) => after(call2("duplicate-bot", { id })),
    setPrefs: (prefs) => after(call2("set-prefs", prefs)),
    setMain: (id, main = true, options = {}) => after(call2("set-main", { id, main, ...options })),
    updateRoom: (id, patch) => after(call2("update-room", { id, ...patch })),
    send: (sessionId, text) => after(call2("send", { sessionId: partFor(sessionId), text })),
    answerQuestion: (sessionId, questionId, answer) => after(call2("answer-question", { sessionId: partFor(sessionId), questionId, answer })),
    dismissQuestion: (sessionId) => after(call2("dismiss-question", { sessionId })),
    answerView: (sessionId, viewId, action, values) => after(call2("view-reply", { sessionId: partFor(sessionId), viewId, action, values })),
    dismissView: (sessionId) => after(call2("dismiss-view", { sessionId: partFor(sessionId) })),
    deleteBtw: (sessionId, cardId) => after(call2("btw-delete", { sessionId, cardId })),
    answerApproval: (id, choice) => after(call2("approval-answer", { id, choice })),
    computerSetEnabled: (enabled) => after(call2("computer-set-enabled", { enabled })),
    computerSetLevel: (botId, level) => after(call2("computer-set-level", { botId, level })),
    computerRevokeApp: (botId, appKey) => after(call2("computer-revoke-app", { botId, appKey })),
    computerProviderRetry: () => after(call2("computer-provider-retry", {})),
    computerSystemStatus: () => call2("computer-system-status", {}),
    computerPermission: (permission) => call2("computer-permission", { permission }),
    computerStop: (botId, all = false) => after(call2("computer-stop", all ? { all: true } : { botId })),
    computerTakeover: (botId) => after(call2("computer-takeover", { botId })),
    computerHandback: (botId) => after(call2("computer-handback", { botId })),
    computerAllowForeground: (botId) => call2("computer-allow-foreground", { botId }),
    computerAppAnswer: (id, answer) => call2("computer-app-answer", { id, answer }),
    computerHoldAnswer: (botId, { callId, outcome } = {}) => after(call2("computer-hold-answer", { botId, ...callId !== void 0 ? { callId } : {}, outcome })),
    computerShot: (attachmentId) => call2("computer-shot", { attachmentId }),
    computerUserActive: (idleSeconds) => call2("computer-user-active", { idleSeconds }),
    stopMemberWork: (roomId, botId) => after(call2("stop-member-work", { roomId, botId })),
    stopRoomWork: (roomId) => after(call2("stop-room-work", { roomId })),
    goalDraft: (roomId, text) => after(call2("goal-draft", { roomId, text })),
    goalControl: (roomId, goalId, action, stopWork) => after(call2("goal-control", { roomId, goalId, action, ...stopWork ? { stopWork: true } : {} })),
    // The goal island: `goalCompose` holds the room whose draft form is open,
    // `goalOpen` the room whose panel is open.
    composeGoal: (roomId) => ui2.set((state) => ({ ...state, goalCompose: roomId, goalOpen: roomId })),
    closeGoalCompose: () => ui2.set((state) => state.goalCompose ? { ...state, goalCompose: null } : state),
    toggleGoal: (roomId) => ui2.set((state) => ({ ...state, goalOpen: state.goalOpen === roomId ? null : roomId })),
    closeGoal: () => ui2.set((state) => state.goalOpen ? { ...state, goalOpen: null } : state),
    // Values go out in these requests and never come back in a response.
    secretSet: (payload) => after(call2("secret-set", payload)),
    secretAllow: (requestId) => after(call2("secret-allow", { requestId })),
    secretCancel: (requestId) => after(call2("secret-cancel", { requestId })),
    secretUpdate: (name, { scope, purpose } = {}) => after(call2("secret-update", { name, scope, purpose })),
    secretDelete: (name) => after(call2("secret-delete", { name })),
    connectorConnect: (id, payload = {}) => after(call2("connector-connect", { id, ...payload })),
    connectorDisconnect: (id) => after(call2("connector-disconnect", { id })),
    connectorRetry: (id) => after(call2("connector-retry", { id })),
    connectorSignInCode: (id, input) => after(call2("connector-sign-in-code", { id, input })),
    connectorCancel: (id) => after(call2("connector-cancel", { id })),
    connectorClient: (id, clientId, clientSecret) => after(call2("connector-client", { id, clientId, clientSecret })),
    connectorSet: (id, patch) => after(call2("connector-set", { id, ...patch })),
    connectorAdd: (spec) => after(call2("connector-add", spec)),
    connectorRemove: (id) => after(call2("connector-remove", { id })),
    connectorImportScan: () => call2("connector-import-scan", {}),
    connectorImport: (items) => after(call2("connector-import", { items })),
    connectorRequestCancel: (requestId) => after(call2("connector-request-cancel", { requestId })),
    mailAccountAdd: (payload) => after(call2("mail-account-add", payload)),
    mailAccountRemove: (id) => after(call2("mail-account-remove", { id })),
    mailRuleSet: (payload) => after(call2("mail-rule-set", payload)),
    mailSendAnswer: (requestId, choice, extra = {}) => after(call2("mail-send-answer", { requestId, choice, ...extra })),
    mailSignInCode: (payload) => after(call2("mail-sign-in-code", payload)),
    phoneSet: (settings) => after(call2("phone-set", settings)),
    phonePair: () => after(call2("phone-pair")),
    phonePairCancel: () => after(call2("phone-pair-cancel")),
    phoneRemove: (id) => after(call2("phone-remove", { id })),
    imAdd: (payload) => after(call2("im-add", payload)),
    imUpdate: (id, patch) => after(call2("im-update", { id, ...patch })),
    imRemove: (id) => after(call2("im-remove", { id })),
    imPair: (id, senderId, allow) => after(call2("im-pair", { id, senderId, allow })),
    imUnpair: (id, senderId) => after(call2("im-unpair", { id, senderId })),
    imChat: (id, body) => after(call2("im-chat", { id, ...body })),
    imRetry: (id) => after(call2("im-retry", { id })),
    imLoginStart: (payload) => call2("im-login-start", payload),
    imLoginWait: (payload) => call2("im-login-wait", payload),
    saveCapability: (capability) => after(call2("capability-save", capability)),
    deleteCapability: (name) => after(call2("capability-delete", { name })),
    approveCapability: (name) => after(call2("capability-approve", { name })),
    setBotCapability: (botId, name, attached) => after(call2("bot-capability", { botId, name, attached })),
    schedules: () => call2("schedules"),
    scheduleCreate: (task) => call2("schedule-create", task),
    scheduleDelete: (sessionId, id) => call2("schedule-delete", { sessionId, id }),
    exchange: (a, b) => call2("exchange", { a, b }).catch(() => []),
    exchangeText: (id, a, b) => call2("exchange-text", { id, ...a !== void 0 && b !== void 0 ? { a, b } : {} }).catch(() => void 0),
    fileText: (file) => call2("file-text", { file }).catch(() => void 0),
    roomProgress: (roomId) => call2("room-progress", { roomId }).catch(() => []),
    groupRows: (roomId, from, to, anchor) => call2("group-rows", { roomId, from, ...to === void 0 ? {} : { to }, ...anchor === void 0 ? {} : { anchor } }).catch(() => null),
    earlier: (sessionId, cursor) => call2("earlier", { sessionId, cursor: cursor ?? null }),
    // Hours come back in this browser's time zone, so days start at local midnight.
    usage: () => call2("usage", { timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone }),
    // `summarize` starts a summary when the entries changed; `regenerate` always does.
    memoryView: (id, flags = {}) => call2("memory-view", { ...memoryOf(id), ...flags }),
    memoryAsk: (id, text) => call2("memory-ask", { ...memoryOf(id), text }),
    memoryLayer: (id, entry, always) => call2("memory-layer", { ...memoryOf(id), topic: entry.topic, text: entry.text, always }),
    memoryMove: (id, entry, to) => call2("memory-move", { ...memoryOf(id), scope: entry.scope, topic: entry.topic, text: entry.text, to }),
    memoryTidyUndo: (id, scope, batch) => call2("memory-tidy-undo", { ...memoryOf(id), scope, batch }),
    memoryPin: (id, entry, pin) => call2("memory-pin", { ...memoryOf(id), scope: entry.scope, topic: entry.topic, text: entry.text, pin }),
    memoryForget: (id, entry) => call2("memory-forget", { ...memoryOf(id), scope: entry.scope, topic: entry.topic, text: entry.text }),
    memoryHistory: (id, before) => call2("memory-history", { ...memoryOf(id), ...before === void 0 ? {} : { before } }),
    memoryRestore: (id, rowId) => call2("memory-restore", { ...memoryOf(id), id: rowId }),
    diagnostics: (payload) => call2("diagnostics", payload),
    diagnosticsLog: () => call2("diagnostics-log"),
    diagnosticsClear: () => call2("diagnostics-clear"),
    repoStars: () => call2("repo-stars"),
    // A failed action away from any form (a menu, the palette) shows as a toast.
    reportError: (error, where = "action") => {
      noteClientError(where, error);
      ui2.set((state) => ({ ...state, toast: { text: error?.message ?? String(error), token: Date.now() } }));
    },
    dismissToast: (token) => ui2.set((state) => state.toast && (token === void 0 || state.toast.token === token) ? { ...state, toast: null } : state),
    noteTurnTime: (sessionId, turn, key, time) => {
      if (sessionId === void 0 || !Number.isFinite(turn) || !Number.isFinite(time)) return;
      turnClock.set((state) => {
        const turns = state[sessionId] ?? {};
        const entry = turns[turn] ?? {};
        const next = key === "first" && entry.first !== void 0 ? Math.min(entry.first, time) : time;
        if (entry[key] === next) return state;
        return { ...state, [sessionId]: { ...turns, [turn]: { ...entry, [key]: next } } };
      });
    },
    noteTurnPeer: (sessionId, turn, peerId) => {
      if (sessionId === void 0 || !Number.isFinite(turn)) return;
      turnClock.set((state) => {
        const turns = state[sessionId] ?? {};
        const entry = turns[turn] ?? {};
        if (entry.peer === peerId) return state;
        return { ...state, [sessionId]: { ...turns, [turn]: { ...entry, peer: peerId } } };
      });
    },
    noteLive: (sessionId, id, entry) => {
      if (sessionId === void 0) return;
      live.set((state) => {
        const own = state[sessionId] ?? {};
        const prev = own[id];
        if (entry === null ? prev === void 0 : prev !== void 0 && JSON.stringify({ ...prev, at: 0 }) === JSON.stringify({ ...entry, at: 0 })) return state;
        const next = { ...own };
        if (entry === null) delete next[id];
        else next[id] = { ...entry, at: prev?.at ?? Date.now() };
        return { ...state, [sessionId]: next };
      });
    },
    noteCards: (sessionId, callIds, delta) => {
      if (sessionId !== void 0) cards.set((state) => countCards(state, sessionId, callIds, delta));
    },
    noteHeldCard: (sessionId, kind, requestId, delta) => {
      if (sessionId !== void 0) heldCards.set((state) => countCards(state, sessionId, [heldCardKey(kind, requestId)], delta));
    },
    clearLive: (sessionId) => live.set((state) => {
      if (!state[sessionId]) return state;
      const next = { ...state };
      delete next[sessionId];
      return next;
    })
  };
}

