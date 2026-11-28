// src/client/details-drawer.js
var import_react61 = require("react");
function transcriptOf(list, id, name, hiddenTurns = []) {
  const outline = list.projectionsBySession?.[id]?.values?.turnOutline ?? list.byId[id]?.projectionValues?.turnOutline;
  if (!Array.isArray(outline)) return "";
  const lines = [];
  for (const entry of outline) {
    if (hiddenTurns.includes(entry.turn)) continue;
    if (entry.prompt && !HEADER.test(entry.prompt)) lines.push(`**${t("You")}:** ${entry.prompt.trim()}`);
    if (entry.response) lines.push(`**${name}:** ${stripHeader(entry.response).trim()}`);
  }
  return lines.join("\n\n");
}
var TAB_LABELS = { details: "Details", browser: "Browser", computer: "Computer" };
var hostOf2 = (url) => {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
};
var shortUrl = (url) => String(url ?? "").replace(/^https?:\/\//i, "").replace(/^www\./i, "").replace(/\/$/, "");
var EMPTY_TABS = { ids: [], active: null };
function PermissionRow({ bot, roster, actions, run: run2 }) {
  const catalog = roster.permissions;
  if (!catalog?.options?.length) return null;
  return (0, import_react61.createElement)(
    "div",
    { className: "bt-drawer-permission" },
    (0, import_react61.createElement)("div", { className: "bt-section-title" }, t("Permissions")),
    // A Bot without its own preset may run on another one set in DSH, so its first pick always applies.
    (0, import_react61.createElement)(PermissionPicker, { catalog, saved: bot.permission ?? catalog.defaultPreset, repick: bot.permission === void 0, onPick: (permission) => run2(actions.updateBot(bot.id, { permission })) })
  );
}
function RunStats({ bot, part, running, actions }) {
  const [values, setValues] = (0, import_react61.useState)(null);
  (0, import_react61.useEffect)(() => {
    if (!actions.runStats) return void 0;
    let current = true;
    actions.runStats(bot.id).then(
      (next) => {
        if (current) setValues(next);
      },
      // The line stays as it was until the next read works.
      () => {
      }
    );
    return () => {
      current = false;
    };
  }, [bot.id, part, running]);
  const shown = runStatsOf(values);
  if (shown.length === 0) return null;
  return (0, import_react61.createElement)(
    "div",
    { className: "bt-run-stats" },
    shown.map((entry, index) => (0, import_react61.createElement)(
      import_react61.Fragment,
      { key: entry.key },
      index > 0 ? (0, import_react61.createElement)("span", { className: "bt-run-sep", "aria-hidden": true }, "·") : null,
      (0, import_react61.createElement)("span", { title: entry.title }, entry.text)
    ))
  );
}
function BrowserCards({ bot, sessionId, roster, actions, useBrowserTabs, useBrowserPages }) {
  const state = useBrowserTabs((map) => map[bot.id] ?? EMPTY_TABS);
  const pages = useBrowserPages((map) => map);
  (0, import_react61.useEffect)(() => {
    actions.browserEnsure?.(bot.id);
  }, [bot.id]);
  if (roster.browser !== true || !actions.browserShow) {
    return (0, import_react61.createElement)("div", { className: "bt-muted" }, t("The browser is in DSH Desktop and the desktop app."));
  }
  if (state.ids.length === 0) {
    return (0, import_react61.createElement)(
      "div",
      { className: "bt-browser-empty-mark" },
      (0, import_react61.createElement)(BotMark, { bot, size: 40, state: "idle", live: true }),
      (0, import_react61.createElement)("div", { className: "bt-browser-empty-title" }, t("{name}'s browser", { name: bot.name })),
      (0, import_react61.createElement)("div", { className: "bt-muted" }, t("Open a page here and {name} can read it with you. Logins and cookies stay with {name}; other Bots never see them.", { name: bot.name })),
      (0, import_react61.createElement)("button", { type: "button", className: "bt-browser-retry", onClick: () => actions.openBrowser(sessionId) }, t("Open browser"))
    );
  }
  return (0, import_react61.createElement)(
    "div",
    { className: "bt-bcards" },
    state.ids.map((tabId, index) => {
      const page = pages[tabId] ?? {};
      const label = page.title || shortUrl(page.url) || t("New tab");
      return (0, import_react61.createElement)(
        "div",
        { key: tabId, className: "bt-bcard", "data-active": state.active === tabId || void 0, style: { animationDelay: `${index * 30}ms` } },
        (0, import_react61.createElement)(
          "button",
          { type: "button", className: "bt-bcard-shot", "aria-label": t("Open {title}", { title: label }), title: page.url, onClick: () => actions.browserPick(sessionId, tabId) },
          page.excerpt ? (0, import_react61.createElement)(
            "span",
            { className: "bt-bcard-preview" },
            (0, import_react61.createElement)("span", { className: "bt-bcard-ptitle" }, label),
            (0, import_react61.createElement)("span", { className: "bt-bcard-excerpt" }, page.excerpt)
          ) : (0, import_react61.createElement)("span", { className: "bt-bcard-blank" }, (0, import_react61.createElement)(GlobeIcon2), (0, import_react61.createElement)("span", null, label))
        ),
        (0, import_react61.createElement)("button", {
          type: "button",
          className: "bt-bcard-x",
          "aria-label": t("Close tab"),
          title: t("Close tab"),
          onClick: () => {
            void actions.browserCloseTab(bot.id, tabId);
          }
        }, "×"),
        (0, import_react61.createElement)(
          "div",
          { className: "bt-bcard-row" },
          (0, import_react61.createElement)(Favicon, { src: page.favicon, className: "bt-bcard-fav" }),
          (0, import_react61.createElement)("span", { className: "bt-bcard-title" }, label),
          page.url ? (0, import_react61.createElement)("span", { className: "bt-bcard-host" }, hostOf2(page.url)) : null
        )
      );
    }),
    (0, import_react61.createElement)("button", { type: "button", className: "bt-bcard-new", style: { animationDelay: `${state.ids.length * 30}ms` }, onClick: () => actions.browserNewTab(sessionId) }, (0, import_react61.createElement)(PlusIcon), t("New tab"))
  );
}
function About({ text, title = "About" }) {
  const [open, setOpen] = (0, import_react61.useState)(false);
  const long = text.split("\n").length > 5 || text.length > 240;
  const body = (0, import_react61.useRef)(null);
  useMorph(body, open);
  return (0, import_react61.createElement)(
    "div",
    null,
    (0, import_react61.createElement)("div", { className: "bt-section-title" }, t(title)),
    (0, import_react61.createElement)("div", { ref: body, className: "bt-about", "data-open": open || void 0 }, text),
    long ? (0, import_react61.createElement)("button", { type: "button", className: "bt-more", onClick: () => setOpen((value) => !value) }, open ? t("Show less") : t("Show more")) : null
  );
}
var PILE_MAX = 4;
function MemberPile({ room: room2, roster }) {
  const members = room2.members.map((id) => roster.byId[id]).filter(Boolean);
  const shown = members.length > PILE_MAX ? members.slice(0, PILE_MAX - 1) : members;
  const more = members.length - shown.length;
  return (0, import_react61.createElement)(
    "span",
    { className: "bt-pile", "aria-hidden": true },
    shown.map((bot, index) => (0, import_react61.createElement)("span", { key: bot.id, className: "bt-pile-face", style: { animationDelay: `${index * 40}ms` } }, (0, import_react61.createElement)(BotMark, { bot, size: 44, live: true }))),
    more > 0 ? (0, import_react61.createElement)("span", { key: "more", className: "bt-pile-face bt-pile-more", style: { animationDelay: `${shown.length * 40}ms` } }, `+${more}`) : null
  );
}
var markOf = (entry) => entry?.state === "ask" ? "alert" : entry?.state === "work" ? workState(entry.doing) : "idle";
function MemberRow({ member, entry, room: room2, roster, actions }) {
  return (0, import_react61.createElement)(
    "div",
    { role: "listitem", className: "bt-member" },
    (0, import_react61.createElement)(
      "div",
      { className: "bt-member-row" },
      (0, import_react61.createElement)(
        "button",
        { type: "button", className: "bt-member-open", title: t("Open {name}'s chat", { name: member.name }), onClick: () => actions.openSession(member.id) },
        (0, import_react61.createElement)(BotMark, { bot: member, size: 32, state: markOf(entry) }),
        (0, import_react61.createElement)(
          "span",
          { className: "bt-member-text" },
          (0, import_react61.createElement)(
            "span",
            { className: "bt-member-line" },
            (0, import_react61.createElement)("span", { className: "bt-member-name" }, member.name),
            room2.admin === member.id ? (0, import_react61.createElement)("span", { className: "bt-tag" }, t("Admin")) : null
          ),
          (0, import_react61.createElement)(MemberState, { entry, bot: member, room: room2, roster })
        )
      ),
      (0, import_react61.createElement)(StopMemberWork, { entry, bot: member, room: room2, actions })
    ),
    (0, import_react61.createElement)(MemberApprovals, { entry, bot: member, actions })
  );
}
function GroupOverview({ room: room2, roster, actions, usage, useWork, openSettings }) {
  const members = room2.members.map((id) => roster.byId[id]).filter(Boolean);
  const { entries: entries2 } = useMemberWork(room2, useWork);
  return [
    room2.notice ? (0, import_react61.createElement)(About, { key: "notice", title: "Notice", text: room2.notice }) : (0, import_react61.createElement)("button", { key: "notice", type: "button", className: "bt-more", onClick: openSettings }, t("Add a notice in group settings")),
    (0, import_react61.createElement)(
      "div",
      { key: "members" },
      (0, import_react61.createElement)(
        "div",
        { className: "bt-members-head" },
        (0, import_react61.createElement)("div", { className: "bt-section-title" }, t("Members · {count}", { count: members.length })),
        (0, import_react61.createElement)(StopRoomWork, { room: room2, entries: entries2, actions })
      ),
      (0, import_react61.createElement)("div", { className: "bt-members", role: "list" }, members.map((member) => (0, import_react61.createElement)(MemberRow, {
        key: member.id,
        member,
        entry: entries2.find((item) => item.id === member.id),
        room: room2,
        roster,
        actions
      })))
    ),
    (0, import_react61.createElement)(
      "div",
      { key: "goal" },
      (0, import_react61.createElement)("div", { className: "bt-section-title" }, t("Goal")),
      (0, import_react61.createElement)(
        "div",
        { className: "bt-kv" },
        room2.goal ? [
          (0, import_react61.createElement)("span", { key: "t" }, room2.goal.title, " ", (0, import_react61.createElement)("span", { className: "bt-note" }, goalView(room2.goal, { roster })?.barLabel ?? "")),
          (0, import_react61.createElement)("button", {
            key: "s",
            type: "button",
            className: "bt-soft bt-soft-sm",
            onClick: () => {
              actions.toggleGoal(room2.id);
              if (typeof document !== "undefined" && document.querySelector("[data-rightbar-fullscreen]")) actions.closeOverlay();
            }
          }, t("Show"))
        ] : (0, import_react61.createElement)("button", {
          type: "button",
          className: "bt-soft bt-soft-sm",
          disabled: !canSetGoal(room2, roster),
          title: hasGoalAdmin(room2, roster) ? void 0 : t("This group has no admin"),
          onClick: () => actions.composeGoal(room2.id)
        }, t("Set a goal"))
      )
    ),
    (0, import_react61.createElement)(
      "div",
      { key: "mode" },
      (0, import_react61.createElement)("div", { className: "bt-section-title" }, t("Who answers")),
      (0, import_react61.createElement)("div", { className: "bt-kv" }, (0, import_react61.createElement)("span", null, t(ROOM_MODES.find(([id]) => id === shownMode(room2, roster))?.[1] ?? "Everyone")))
    ),
    room2.permission ? (0, import_react61.createElement)(
      "div",
      { key: "permission" },
      (0, import_react61.createElement)("div", { className: "bt-section-title" }, t("Permissions")),
      (0, import_react61.createElement)("div", { className: "bt-kv" }, (0, import_react61.createElement)("span", { className: presetDanger(room2.permission) ? "bt-perm-danger" : void 0 }, presetName(room2.permission, roster.permissions)))
    ) : null,
    roster.memory === false ? null : (0, import_react61.createElement)(MemoryRow, { key: "memory", owner: { id: room2.id, name: room2.name, group: true }, actions }),
    usage ? (0, import_react61.createElement)(
      "div",
      { key: "usage" },
      (0, import_react61.createElement)("div", { className: "bt-section-title" }, t("Usage")),
      (0, import_react61.createElement)("div", { className: "bt-kv" }, (0, import_react61.createElement)("span", null, room2.name), (0, import_react61.createElement)("span", null, usage))
    ) : null
  ];
}
function AgentSessions({ bot, part, run: run2, useSessions }) {
  const ids = [part, ...(bot.parts ?? []).filter((id) => id !== part).slice().reverse()];
  const rows2 = useSessions((list) => ids.map((id) => list.byId?.[id]), rowsEqual);
  const total = ids.length;
  return (0, import_react61.createElement)(
    "div",
    { className: "bt-drawer-model" },
    (0, import_react61.createElement)(
      "div",
      { className: "bt-agent-sessions-head" },
      (0, import_react61.createElement)("div", { className: "bt-section-title" }, t("Sessions")),
      (0, import_react61.createElement)("button", { type: "button", className: "bt-agent-sessions-new", onClick: () => run2(call("bot-new-part", { botId: bot.id })) }, (0, import_react61.createElement)(PlusIcon), t("New session"))
    ),
    (0, import_react61.createElement)("div", { className: "bt-agent-sessions" }, ids.map((id, index) => {
      const row = rows2[index];
      const current = index === 0;
      const when3 = row?.updatedAt ?? row?.createdAt;
      const label = row?.title && row.title.trim() !== "" ? row.title : t("Session {number}", { number: total - index });
      return (0, import_react61.createElement)(
        "button",
        {
          key: id,
          type: "button",
          disabled: current,
          className: `bt-agent-session${current ? " is-current" : ""}`,
          title: current ? t("Current session") : t("Open this earlier session"),
          onClick: current ? void 0 : () => run2(call("bot-open-part", { botId: bot.id, sessionId: id }))
        },
        (0, import_react61.createElement)("span", { className: "bt-agent-session-name" }, label),
        (0, import_react61.createElement)("span", { className: "bt-agent-session-meta" }, current ? t("Current") : when3 ? new Date(when3).toLocaleString(void 0, { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" }) : "")
      );
    }))
  );
}
var rowsEqual = (a, b) => a.length === b.length && a.every((row, index) => row?.title === b[index]?.title && row?.updatedAt === b[index]?.updatedAt);
function DetailsDrawer({ sessionId, startRenaming, startTab, hasStrip, roster, actions, useSessions, useSessionStatus, useActivity, useWork, useBrowserTabs, useBrowserPages, useComputer }) {
  const owner = roster.byId[sessionId];
  const part = owner ? currentPart(owner) : sessionId;
  const isMainBot = isMainOf(roster, owner?.id);
  const [tab, setTab] = (0, import_react61.useState)("details");
  const room2 = roster.roomsById[sessionId];
  const [view, setView] = (0, import_react61.useState)(startTab === "settings" && (owner || room2) ? "settings" : "overview");
  const [editing, setEditing] = (0, import_react61.useState)(Boolean(startRenaming && (roster.byId[sessionId] || roster.roomsById[sessionId])));
  const [draftName, setDraftName] = (0, import_react61.useState)(roster.byId[sessionId]?.name ?? (roster.roomsById[sessionId]?.named ? roster.roomsById[sessionId].name : ""));
  const [copied, setCopied] = (0, import_react61.useState)(false);
  const [error, setError] = (0, import_react61.useState)("");
  const glide = useGlide(tab);
  const last = (0, import_react61.useRef)({ view, tab, move: void 0 });
  if (last.current.view !== view) last.current = { view, tab, move: view === "settings" ? "in" : "out" };
  else if (last.current.tab !== tab) last.current = { view, tab, move: "tab" };
  const move = last.current.move;
  const side = move === "tab" ? void 0 : move;
  const close = () => actions.closeOverlay();
  useEscape(close);
  const bot = owner;
  const running = useSessionStatus((map) => map.get(part)?.running === true);
  const doing = useActivity((map) => map[bot?.id ?? sessionId]);
  const transcript = useSessions((list) => transcriptOf(list, part, bot?.name ?? room2?.name ?? t("Bot"), roster.exchangeTurns[part]));
  const usage = useSessions((list) => usageOf(list, [part, ...bot?.parts ?? room2?.parts ?? []]));
  const run2 = (promise) => Promise.resolve(promise).then(() => {
    setError("");
    return true;
  }).catch((failure) => {
    setError(failure?.message ?? String(failure));
    return false;
  });
  const share = () => {
    void navigator.clipboard?.writeText(transcript).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    });
  };
  const errorLine = error ? (0, import_react61.createElement)("div", { className: "bt-error", role: "alert", style: { padding: 0 } }, error) : null;
  if ((bot || room2) && view === "settings") {
    return [
      (0, import_react61.createElement)(
        "div",
        { key: "head", className: "bt-subhead", "data-move": move },
        (0, import_react61.createElement)("button", { type: "button", className: "bt-icon-btn", "aria-label": t("Back to details"), onClick: () => setView("overview") }, (0, import_react61.createElement)(ChevronLeftIcon)),
        (0, import_react61.createElement)("span", { className: "bt-subhead-title" }, bot ? t("Settings") : t("Group settings")),
        hasStrip ? null : (0, import_react61.createElement)("button", { type: "button", className: "bt-icon-btn", "aria-label": t("Close details"), onClick: close }, (0, import_react61.createElement)(CloseIcon))
      ),
      (0, import_react61.createElement)(
        "div",
        { key: "set-body", className: "bt-drawer-body bt-set-body", "data-move": move },
        errorLine,
        bot ? (0, import_react61.createElement)(BotSettingsForm, { bot, roster, actions, run: run2 }) : (0, import_react61.createElement)(GroupSettingsForm, { room: room2, roster, actions, run: run2, onDeleted: close })
      )
    ];
  }
  const more = drawerMenuKeys({
    bot: bot !== void 0,
    room: room2 !== void 0,
    canBrowse: bot !== void 0 && roster.browser === true && actions.openBrowser !== void 0,
    canTerminal: actions.canOpenTerminal?.() === true,
    canFiles: actions.canOpenFiles?.() === true
  }).map((key) => menuItemFor(key, actions, sessionId));
  const top = (0, import_react61.createElement)(
    "div",
    { className: "bt-drawer-top", "data-move": side },
    bot || room2 ? (0, import_react61.createElement)("button", { type: "button", className: "bt-round", "aria-label": bot ? t("Edit Bot") : t("Group settings"), title: bot ? t("Edit Bot") : t("Group settings"), "data-info-row": "settings", onClick: () => setView("settings") }, (0, import_react61.createElement)(GearIcon)) : null,
    more.length > 0 ? (0, import_react61.createElement)("span", { "data-info-row": "more" }, (0, import_react61.createElement)(PanelMenu, { items: more, className: "bt-round", "aria-label": t("More") })) : null,
    bot || room2 ? (0, import_react61.createElement)("button", { type: "button", className: "bt-round", "aria-label": copied ? t("Copied conversation") : t("Share conversation"), title: copied ? t("Copied") : t("Copy conversation as Markdown"), onClick: share }, copied ? (0, import_react61.createElement)("span", { key: "copied", className: "bt-pop-in" }, "✓") : (0, import_react61.createElement)(ShareIcon)) : null,
    hasStrip ? null : (0, import_react61.createElement)("button", { type: "button", className: "bt-round", "aria-label": t("Close details"), onClick: close }, (0, import_react61.createElement)(CloseIcon))
  );
  if (!bot && !room2) {
    return [
      (0, import_react61.createElement)(import_react61.Fragment, { key: "top" }, top),
      (0, import_react61.createElement)("div", { key: "body", className: "bt-drawer-body" }, (0, import_react61.createElement)("div", { className: "bt-muted" }, t("This conversation is not part of your Bot team.")))
    ];
  }
  const current = bot?.name ?? room2.name;
  const saveName = async () => {
    setEditing(false);
    const next = draftName.trim();
    if (next === current || room2 && !room2.named && next === "") return;
    if (bot && next) await run2(actions.updateBot(bot.id, { name: next }));
    if (room2) await run2(actions.updateRoom(room2.id, { name: next }));
  };
  const subtitle = bot ? bot.role : roomSubtitle(room2, roster);
  const tabs = bot ? roster.computer?.enabled === true ? ["details", "browser", "computer"] : ["details", "browser"] : ["details"];
  return [
    (0, import_react61.createElement)(import_react61.Fragment, { key: "top" }, top),
    (0, import_react61.createElement)(
      "div",
      { key: "id", className: "bt-drawer-id", "data-move": side },
      bot ? (0, import_react61.createElement)(BotAvatar, { bot, size: 64, state: botState(running, doing, roster.questions?.[part] !== void 0), main: isMainBot, badge: false, gaze: true, pokeable: true }) : (0, import_react61.createElement)(MemberPile, { room: room2, roster }),
      editing ? (0, import_react61.createElement)("input", {
        className: "bt-drawer-name-input",
        autoFocus: true,
        value: draftName,
        "aria-label": bot ? t("Bot name") : t("Group name"),
        placeholder: room2 ? t("Name after members") : void 0,
        onChange: (event) => setDraftName(event.target.value),
        onBlur: saveName,
        onKeyDown: (event) => {
          if (event.key === "Enter") void saveName();
          if (event.key === "Escape") {
            event.stopPropagation();
            setEditing(false);
          }
        }
      }) : (0, import_react61.createElement)("button", { type: "button", className: "bt-drawer-name", "aria-label": t("Rename {name}", { name: current }), title: t("Rename"), onClick: () => {
        setDraftName(room2 && !room2.named ? "" : current);
        setEditing(true);
      } }, current),
      subtitle ? (0, import_react61.createElement)("span", { className: "bt-drawer-role" }, subtitle) : null
    ),
    tabs.length > 1 ? (0, import_react61.createElement)(
      "div",
      { key: "tabs", ref: glide.box, className: "bt-tabs", role: "tablist", "data-move": side },
      (0, import_react61.createElement)("span", { ref: glide.thumb, className: "bt-thumb", "aria-hidden": true }),
      tabs.map((key) => (0, import_react61.createElement)("button", { key, type: "button", role: "tab", className: "bt-tab", "aria-selected": tab === key, onClick: () => setTab(key) }, t(TAB_LABELS[key])))
    ) : null,
    (0, import_react61.createElement)(
      "div",
      { key: `body:${tab}`, className: "bt-drawer-body", "data-move": move },
      errorLine,
      room2 && tab === "details" ? (0, import_react61.createElement)(GroupOverview, { room: room2, roster, actions, usage, useWork, openSettings: () => setView("settings") }) : null,
      bot && tab === "computer" ? (0, import_react61.createElement)(ComputerView, { bot, actions, hooks: { useComputer } }) : null,
      bot && tab === "details" ? [
        (0, import_react61.createElement)(RunStats, { key: "stats", bot, part, running, actions }),
        (0, import_react61.createElement)(
          "div",
          { key: "model", className: "bt-drawer-model" },
          (0, import_react61.createElement)("div", { className: "bt-section-title" }, t("Model")),
          (0, import_react61.createElement)(ModelMenu, { bot, roster, actions, run: run2, wide: true }),
          modelOf(bot, roster) ? null : (0, import_react61.createElement)("div", { className: "bt-note" }, t("Pick a model and {name} can start.", { name: bot.name }))
        ),
        bot.engine ? (0, import_react61.createElement)(AgentSessions, { key: "sessions", bot, part, run: run2, useSessions }) : null,
        (0, import_react61.createElement)(PermissionRow, { key: "permission", bot, roster, actions, run: run2 }),
        (0, import_react61.createElement)(BotConnectors, { key: "connectors", bot, roster, actions, run: run2 }),
        (0, import_react61.createElement)(
          "div",
          { key: "folder", className: "bt-drawer-model" },
          (0, import_react61.createElement)("div", { className: "bt-section-title" }, t("Working folder")),
          (0, import_react61.createElement)(FolderMenu, { value: bot.workDir, actions, run: run2, wide: true, onPick: (workDir) => run2(actions.updateBot(bot.id, { workDir })) })
        ),
        bot.instructions ? (0, import_react61.createElement)(About, { key: "about", text: bot.instructions }) : (0, import_react61.createElement)("button", { key: "about", type: "button", className: "bt-more", onClick: () => setView("settings") }, t("Add instructions in Bot settings")),
        roster.memory === false ? null : (0, import_react61.createElement)(MemoryRow, { key: "memory", owner: { id: bot.id, name: bot.name }, actions }),
        usage ? (0, import_react61.createElement)(
          "div",
          { key: "usage" },
          (0, import_react61.createElement)("div", { className: "bt-section-title" }, t("Usage")),
          (0, import_react61.createElement)("div", { className: "bt-kv" }, (0, import_react61.createElement)("span", null, bot.name), (0, import_react61.createElement)("span", null, usage))
        ) : null,
        (0, import_react61.createElement)(ScheduleSummary, { key: "routines", bot, actions })
      ] : null,
      bot && tab === "browser" ? (0, import_react61.createElement)(BrowserCards, { bot, sessionId, roster, actions, useBrowserTabs, useBrowserPages }) : null
    )
  ];
}

