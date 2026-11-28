// src/client/palette.js
var import_react55 = require("react");
var PALETTE_EXIT_MS = 160;
function CommandPalette({ start, token, roster, actions, useSessions }) {
  const [query, setQuery] = (0, import_react55.useState)(start ?? "");
  const [cursor, setCursor] = (0, import_react55.useState)(0);
  const [leaving, setLeaving] = (0, import_react55.useState)(false);
  const wanted = query.trim().toLowerCase();
  const close = () => {
    if (leaving) return;
    setLeaving(true);
    setTimeout(() => actions.closePalette(token), PALETTE_EXIT_MS);
  };
  useEscape(close);
  const ids = [...roster.bots.map(currentPart), ...roster.rooms.map((item) => item.id)];
  const found = useSessions((list) => {
    if (wanted.length < 2) return "[]";
    const hits = [];
    for (const id of ids) {
      const outline = list.projectionsBySession?.[id]?.values?.turnOutline ?? list.byId[id]?.projectionValues?.turnOutline;
      if (!Array.isArray(outline)) continue;
      const hidden = roster.exchangeTurns[id] ?? [];
      for (let index2 = outline.length - 1; index2 >= 0 && hits.length < 30; index2 -= 1) {
        const entry = outline[index2];
        if (hidden.includes(entry.turn)) continue;
        for (const raw of [entry.response, entry.prompt]) {
          const text = stripHeader(raw ?? "").replace(/\s+/g, " ").trim();
          const at = text.toLowerCase().indexOf(wanted);
          if (at < 0) continue;
          const from = Math.max(0, at - 24);
          hits.push([id, entry.turn, (from > 0 ? "…" : "") + text.slice(from, at + wanted.length + 60)]);
          break;
        }
      }
    }
    return JSON.stringify(hits);
  });
  const matchesName = (...fields) => wanted === "" || fields.some((field) => (field ?? "").toLowerCase().includes(wanted));
  const sections = [];
  const people = [
    ...roster.bots.filter((bot) => matchesName(bot.name, bot.role)).map((bot) => ({
      key: bot.id,
      avatar: (0, import_react55.createElement)(BotAvatar, { bot, size: 24, badge: false, live: false }),
      title: bot.name,
      subtitle: [bot.role, isMainOf(roster, bot.id) ? t("Main Bot") : ""].filter(Boolean).join(" · "),
      badge: bot.hidden ? t("Hidden") : void 0,
      run: async () => {
        if (bot.hidden) await actions.setFlags(bot.id, { hidden: false });
        actions.openSession(bot.id);
      }
    })),
    ...roster.rooms.filter((room2) => matchesName(room2.name)).map((room2) => ({
      key: room2.id,
      avatar: (0, import_react55.createElement)(RoomAvatar, { room: room2, roster, size: 24 }),
      title: room2.name,
      subtitle: t("{count} members", { count: room2.members.length }),
      badge: room2.hidden ? t("Hidden") : void 0,
      run: async () => {
        if (room2.hidden) await actions.setFlags(room2.id, { hidden: false });
        actions.openSession(room2.id);
      }
    }))
  ];
  if (people.length) sections.push([t("Bots"), people]);
  const agents = (roster.agents ?? []).filter(() => matchesName("DSH Agent")).map((agent) => ({
    key: agent.id,
    avatar: (0, import_react55.createElement)("span", { className: "bt-palette-agent" }, (0, import_react55.createElement)(import_dsh_client_ui_primitives.FishLogo, { size: 18 })),
    title: "DSH Agent",
    subtitle: t("Plain dsh session"),
    run: () => actions.openAgent(agent.id)
  }));
  if (agents.length) sections.push(["DSH Agent", agents]);
  const messages = JSON.parse(found).map(([id, turn, snippet]) => {
    const bot = roster.byId[id];
    const room2 = roster.roomsById[id];
    return {
      key: `${id}:${turn}`,
      title: bot?.name ?? room2?.name ?? t("Bot"),
      subtitle: snippet,
      avatar: bot ? (0, import_react55.createElement)(BotAvatar, { bot, size: 24, badge: false, live: false }) : (0, import_react55.createElement)(RoomAvatar, { room: room2, roster, size: 24 }),
      run: () => actions.openSession(id)
    };
  });
  if (messages.length) sections.push([t("Messages"), messages]);
  const commands = [
    { key: "cmd:new", icon: (0, import_react55.createElement)(PlusIcon), title: t("New chat"), run: () => actions.openNewChat("new") },
    { key: "cmd:bot", icon: (0, import_react55.createElement)(PlusIcon), title: t("Create Bot"), run: () => actions.openNewChat("create") },
    { key: "cmd:group", icon: (0, import_react55.createElement)(PeopleIcon), title: t("Create group chat"), run: () => actions.openNewChat("group") },
    { key: "cmd:settings", icon: (0, import_react55.createElement)(GearIcon), title: t("Settings"), run: () => actions.openSettings("general") }
  ].filter((command) => matchesName(command.title));
  if (commands.length) sections.push([t("Commands"), commands]);
  const rows2 = sections.flatMap(([, items]) => items);
  const active = Math.min(cursor, Math.max(rows2.length - 1, 0));
  const shown = rows2.map((row) => row.key).join("\n");
  const glide = useGlide(`${active}
${shown}`, { axis: "y", ...QUICK_EDGES });
  const listRef = glide.box;
  useFlip(listRef, shown, "[data-flip]");
  (0, import_react55.useEffect)(() => {
    listRef.current?.querySelector("[aria-selected=true]")?.scrollIntoView({ block: "nearest" });
  }, [active, query]);
  const choose = (row) => {
    if (!row || leaving) return;
    void Promise.resolve(row.run()).catch((error) => actions.reportError(error, "menu"));
    close();
  };
  let index = -1;
  return (0, import_react55.createElement)(
    "div",
    { className: "bt-palette-layer", "data-leaving": leaving || void 0 },
    (0, import_react55.createElement)("div", { className: "bt-backdrop", onMouseDown: close }),
    (0, import_react55.createElement)(
      "div",
      { className: "bt-palette", role: "dialog", "aria-label": t("Search"), "aria-modal": true },
      (0, import_react55.createElement)(
        "div",
        { className: "bt-palette-head" },
        (0, import_react55.createElement)("span", { className: "bt-palette-glyph", "aria-hidden": true }, (0, import_react55.createElement)(SearchIcon)),
        (0, import_react55.createElement)("input", {
          autoFocus: true,
          value: query,
          placeholder: t("Search Bots, chats and messages"),
          "aria-label": t("Search"),
          role: "combobox",
          "aria-expanded": true,
          "aria-controls": "bt-palette-list",
          onChange: (event) => {
            setQuery(event.target.value);
            setCursor(0);
          },
          onKeyDown: (event) => {
            if (event.nativeEvent.isComposing) return;
            if (event.key === "ArrowDown") {
              event.preventDefault();
              setCursor(Math.min(active + 1, rows2.length - 1));
            } else if (event.key === "ArrowUp") {
              event.preventDefault();
              setCursor(Math.max(active - 1, 0));
            } else if (event.key === "Enter") {
              event.preventDefault();
              choose(rows2[active]);
            }
          }
        }),
        query ? (0, import_react55.createElement)("button", { type: "button", className: "bt-palette-clear", "aria-label": t("Clear search"), onClick: () => {
          setQuery("");
          setCursor(0);
        } }, (0, import_react55.createElement)(CloseIcon)) : null
      ),
      (0, import_react55.createElement)(
        "div",
        { ref: listRef, id: "bt-palette-list", className: "bt-palette-list", role: "listbox", "aria-label": t("Results") },
        (0, import_react55.createElement)("span", { ref: glide.thumb, className: "bt-thumb", "aria-hidden": true }),
        rows2.length === 0 ? (0, import_react55.createElement)(
          "div",
          { className: "bt-palette-empty" },
          (0, import_react55.createElement)("span", { className: "bt-palette-empty-icon", "aria-hidden": true }, (0, import_react55.createElement)(SearchIcon)),
          (0, import_react55.createElement)("span", { className: "bt-palette-empty-label" }, t("No results")),
          (0, import_react55.createElement)("span", { className: "bt-palette-empty-hint" }, t("Try a Bot name or words from a message"))
        ) : sections.map(([title, items]) => (0, import_react55.createElement)(
          import_react55.Fragment,
          { key: title },
          (0, import_react55.createElement)("div", { className: "bt-palette-section", role: "presentation", "data-flip": `section:${title}` }, title),
          items.map((row) => {
            index += 1;
            const at = index;
            return (0, import_react55.createElement)(
              "button",
              {
                key: row.key,
                type: "button",
                role: "option",
                className: "bt-palette-row",
                "aria-selected": at === active,
                "data-flip": row.key,
                onMouseMove: () => {
                  if (cursor !== at) setCursor(at);
                },
                onClick: () => choose(row)
              },
              (0, import_react55.createElement)("span", { className: "bt-palette-lead" }, row.avatar ?? (0, import_react55.createElement)("span", { className: "bt-palette-cmd" }, row.icon)),
              (0, import_react55.createElement)(
                "span",
                { className: "bt-palette-text" },
                (0, import_react55.createElement)("span", { className: "bt-palette-title" }, row.title),
                row.subtitle ? (0, import_react55.createElement)("span", { className: "bt-palette-sub" }, row.subtitle) : null
              ),
              row.badge ? (0, import_react55.createElement)("span", { className: "bt-palette-badge" }, row.badge) : null
            );
          })
        ))
      )
    )
  );
}

