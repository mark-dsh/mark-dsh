// src/client/context-menu.js
var import_react59 = require("react");
var SECTION_COLORS = ["blue", "orange", "green", "violet", "rose"];
function sectionMoveItems(entry, roster, actions) {
  const sections = roster.sections ?? [];
  return [
    ...sections.map((sec) => [
      sec.name,
      FolderIcon,
      () => actions.setFlags(entry.id, { sectionId: entry.sectionId === sec.id ? null : sec.id }),
      false,
      entry.sectionId === sec.id
    ]),
    entry.sectionId ? [t("Remove from section"), FolderIcon, () => actions.setFlags(entry.id, { sectionId: null })] : null,
    [t("Move to new section…"), PlusIcon, async () => {
      const sec = await actions.saveSection({ items: [entry.id] });
      if (sec?.id) actions.beginSectionRename(sec.id);
    }]
  ].filter(Boolean);
}
function ContextMenu({ menu, roster, actions, useWork, leaving = false }) {
  useEscape(() => actions.closeMenu());
  const ref = (0, import_react59.useRef)(null);
  const trigger = (0, import_react59.useRef)(typeof document === "undefined" ? null : document.activeElement);
  (0, import_react59.useEffect)(() => {
    const onDown = (event) => {
      if (!(event.target instanceof Element) || !event.target.closest(".bt-menu")) actions.closeMenu();
    };
    const onKey = (event) => {
      stepMenuFocus(ref.current, event, trigger.current);
    };
    window.addEventListener("mousedown", onDown);
    window.addEventListener("keydown", onKey, true);
    return () => {
      window.removeEventListener("mousedown", onDown);
      window.removeEventListener("keydown", onKey, true);
    };
  }, []);
  const [place, setPlace] = (0, import_react59.useState)({ left: menu.x, top: menu.y });
  const tick = useViewport();
  (0, import_react59.useLayoutEffect)(() => {
    const box = ref.current?.getBoundingClientRect();
    if (!box) return;
    setPlace({ left: Math.max(8, Math.min(menu.x, window.innerWidth - box.width - 8)), top: Math.max(8, Math.min(menu.y, viewBottom() - box.height - 8)) });
  }, [menu.x, menu.y, tick]);
  if (menu.kind === "agent" || menu.kind === "agent-session") return (0, import_react59.createElement)(AgentMenu, { menu, roster, actions, leaving });
  if (menu.kind === "section" || menu.kind === "section-add") return (0, import_react59.createElement)(SectionMenu, { menu, roster, actions, leaving });
  const bot = roster.byId[menu.id];
  const room2 = roster.roomsById[menu.id];
  const entry = bot ?? room2;
  const waitsRaw = useWork && bot ? useWork((work) => JSON.stringify(work.waiting?.[bot.id] ?? null)) : "null";
  const waits = (0, import_react59.useMemo)(() => JSON.parse(waitsRaw), [waitsRaw]);
  if (entry === void 0) return null;
  const isMainBot = isMainOf(roster, menu.id);
  const isTile = roster.mainBotId === menu.id;
  const mainCount = (roster.mainBotIds ?? []).length;
  const groups = [
    [
      isTile ? null : [entry.pinned ? t("Unpin") : t("Pin"), PinIcon, () => actions.setFlags(menu.id, { pinned: !entry.pinned })],
      [t("Mark as Unread"), UnreadIcon, () => actions.markUnread(menu.id)]
    ],
    isTile ? [] : sectionMoveItems(entry, roster, actions),
    [
      bot ? [t("Rename Bot"), PencilIcon, () => actions.renameBot(bot.id)] : null,
      bot ? [t("Edit Bot"), GearIcon, () => actions.openSettings("bots", bot.id)] : null,
      room2 ? [t("Group settings"), GearIcon, () => actions.openSettings("groups", room2.id)] : null,
      room2 ? [t("Rename group"), PencilIcon, () => actions.renameBot(room2.id)] : null,
      bot ? [t("Duplicate"), DuplicateIcon, async () => {
        const copy2 = await actions.duplicateBot(bot.id);
        actions.openSession(copy2.id);
      }] : null,
      bot && !isMainBot ? [t("Make Main Bot"), StarLineIcon, () => actions.setMain(bot.id, true)] : null,
      bot && isMainBot && mainCount > 1 ? [t("Remove Main Bot role"), StarLineIcon, () => actions.setMain(bot.id, false)] : null
    ],
    [[t("Copy conversation ID"), CopyIcon, () => navigator.clipboard?.writeText(bot ? currentPart(bot) : menu.id)]],
    bot ? (waits?.waits ?? []).map((item) => [t("Give up waiting for {name}", { name: item.name ?? t("a Bot") }), SignOutIcon, () => actions.abandonWork(item.id)]) : [],
    [
      isMainBot ? null : [t("Hide from sidebar"), HideIcon, () => actions.setFlags(menu.id, { hidden: true })],
      isMainBot ? null : [room2 ? t("Delete group") : t("Delete"), TrashIcon, () => bot ? actions.deleteBot(bot.id) : actions.deleteRoom(menu.id), true]
    ]
  ].map((group) => group.filter(Boolean)).filter((group) => group.length > 0);
  return (0, import_react59.createElement)(
    "div",
    { ref, className: "bt-menu", role: "menu", "aria-label": t("{name} actions", { name: bot?.name ?? room2.name }), style: place, "data-leaving": leaving || void 0 },
    groups.map((group, index) => (0, import_react59.createElement)(
      import_react59.Fragment,
      { key: index },
      index > 0 ? (0, import_react59.createElement)("div", { className: "bt-menu-sep", role: "separator" }) : null,
      group.map(([label, Icon, run2, danger, checked]) => (0, import_react59.createElement)("button", {
        key: label,
        type: "button",
        role: "menuitem",
        className: danger ? "bt-danger" : void 0,
        onClick: () => {
          actions.closeMenu();
          void Promise.resolve(run2()).catch((error) => actions.reportError(error, "menu"));
        }
      }, (0, import_react59.createElement)(Icon), (0, import_react59.createElement)("span", { className: "bt-menu-label" }, label), checked ? (0, import_react59.createElement)("span", { className: "bt-menu-check" }, (0, import_react59.createElement)(CheckIcon)) : null))
    ))
  );
}
function SectionMenu({ menu, roster, actions, leaving }) {
  const ref = (0, import_react59.useRef)(null);
  const trigger = (0, import_react59.useRef)(typeof document === "undefined" ? null : document.activeElement);
  (0, import_react59.useEffect)(() => {
    const onKey = (event) => {
      stepMenuFocus(ref.current, event, trigger.current);
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, []);
  const [place, setPlace] = (0, import_react59.useState)({ left: menu.x, top: menu.y });
  const tick = useViewport();
  (0, import_react59.useLayoutEffect)(() => {
    const box = ref.current?.getBoundingClientRect();
    if (!box) return;
    setPlace({ left: Math.max(8, Math.min(menu.x, window.innerWidth - box.width - 8)), top: Math.max(8, Math.min(menu.y, viewBottom() - box.height - 8)) });
  }, [menu.x, menu.y, tick]);
  const sections = roster.sections ?? [];
  const index = sections.findIndex((sec2) => sec2.id === menu.id);
  const sec = sections[index];
  if (sec === void 0) return null;
  if (menu.kind === "section-add") {
    const candidates = [
      ...roster.bots.filter((bot) => bot.id !== roster.mainBotId && !bot.hidden).map((bot) => ({ kind: "bot", item: bot })),
      ...roster.rooms.filter((room2) => !room2.hidden).map((room2) => ({ kind: "room", item: room2 }))
    ];
    return (0, import_react59.createElement)(
      "div",
      { ref, className: "bt-menu bt-sec-add-menu", role: "menu", "aria-label": t("Add to {name}", { name: sec.name }), style: place, "data-leaving": leaving || void 0 },
      (0, import_react59.createElement)("button", {
        type: "button",
        role: "menuitem",
        onClick: () => {
          actions.closeMenu();
          actions.openNewChat("create", sec.id);
        }
      }, (0, import_react59.createElement)(PlusIcon), (0, import_react59.createElement)("span", { className: "bt-menu-label" }, t("Create new Bot"))),
      (0, import_react59.createElement)("button", {
        type: "button",
        role: "menuitem",
        onClick: () => {
          actions.closeMenu();
          actions.openNewChat("group", sec.id);
        }
      }, (0, import_react59.createElement)(PeopleIcon), (0, import_react59.createElement)("span", { className: "bt-menu-label" }, t("Create group chat"))),
      candidates.length > 0 ? (0, import_react59.createElement)(
        import_react59.Fragment,
        null,
        (0, import_react59.createElement)("div", { className: "bt-menu-sep", role: "separator" }),
        (0, import_react59.createElement)("div", { className: "bt-menu-sub-head" }, t("Add existing")),
        (0, import_react59.createElement)(
          "div",
          { className: "bt-sec-add-list" },
          candidates.map(({ kind, item }) => {
            const inside = item.sectionId === sec.id;
            const otherSec = item.sectionId && !inside ? sections.find((s) => s.id === item.sectionId)?.name : void 0;
            return (0, import_react59.createElement)(
              "button",
              {
                key: item.id,
                type: "button",
                role: "menuitem",
                onClick: () => {
                  actions.closeMenu();
                  void Promise.resolve(actions.setFlags(item.id, { sectionId: inside ? null : sec.id })).catch((error) => actions.reportError(error, "menu"));
                }
              },
              kind === "room" ? (0, import_react59.createElement)(RoomAvatar, { room: item, roster, size: 18 }) : (0, import_react59.createElement)(BotMark, { bot: item, size: 18 }),
              (0, import_react59.createElement)("span", { className: "bt-menu-label" }, item.name),
              inside ? (0, import_react59.createElement)("span", { className: "bt-menu-check" }, (0, import_react59.createElement)(CheckIcon)) : otherSec ? (0, import_react59.createElement)("span", { className: "bt-menu-hint" }, otherSec) : null
            );
          })
        )
      ) : null
    );
  }
  const move = (delta) => {
    const next = sections.map((entry) => entry.id);
    const target = index + delta;
    if (target < 0 || target >= next.length) return;
    const [picked] = next.splice(index, 1);
    next.splice(target, 0, picked);
    void Promise.resolve(actions.reorderSections(next)).catch((error) => actions.reportError(error, "menu"));
  };
  return (0, import_react59.createElement)(
    "div",
    { ref, className: "bt-menu", role: "menu", "aria-label": t("{name} actions", { name: sec.name }), style: place, "data-leaving": leaving || void 0 },
    (0, import_react59.createElement)("button", {
      type: "button",
      role: "menuitem",
      onClick: () => {
        actions.closeMenu();
        actions.beginSectionRename(sec.id);
      }
    }, (0, import_react59.createElement)(PencilIcon), (0, import_react59.createElement)("span", { className: "bt-menu-label" }, t("Rename section"))),
    (0, import_react59.createElement)("button", {
      type: "button",
      role: "menuitem",
      onClick: () => {
        actions.closeMenu();
        actions.openNewChat("create", sec.id);
      }
    }, (0, import_react59.createElement)(PlusIcon), (0, import_react59.createElement)("span", { className: "bt-menu-label" }, t("Create new Bot"))),
    (0, import_react59.createElement)("div", { className: "bt-menu-sep", role: "separator" }),
    (0, import_react59.createElement)("div", { className: "bt-menu-sub-head" }, t("Section color")),
    (0, import_react59.createElement)(
      "div",
      { className: "bt-menu-colors" },
      (0, import_react59.createElement)("button", {
        type: "button",
        className: "bt-menu-color-dot",
        "aria-label": t("None"),
        title: t("None"),
        "aria-pressed": !sec.color,
        style: { background: "var(--bt-hover)" },
        onClick: () => {
          actions.closeMenu();
          void Promise.resolve(actions.saveSection({ id: sec.id, color: null })).catch((error) => actions.reportError(error, "menu"));
        }
      }),
      SECTION_COLORS.map((color) => (0, import_react59.createElement)("button", {
        key: color,
        type: "button",
        className: "bt-menu-color-dot",
        "aria-label": t(color[0].toUpperCase() + color.slice(1)),
        title: t(color[0].toUpperCase() + color.slice(1)),
        "aria-pressed": sec.color === color,
        style: { background: inkFill(color) },
        onClick: () => {
          actions.closeMenu();
          void Promise.resolve(actions.saveSection({ id: sec.id, color })).catch((error) => actions.reportError(error, "menu"));
        }
      }))
    ),
    index > 0 ? (0, import_react59.createElement)("button", { type: "button", role: "menuitem", onClick: () => {
      actions.closeMenu();
      move(-1);
    } }, (0, import_react59.createElement)(FolderIcon), (0, import_react59.createElement)("span", { className: "bt-menu-label" }, t("Move section up"))) : null,
    index < sections.length - 1 ? (0, import_react59.createElement)("button", { type: "button", role: "menuitem", onClick: () => {
      actions.closeMenu();
      move(1);
    } }, (0, import_react59.createElement)(FolderIcon), (0, import_react59.createElement)("span", { className: "bt-menu-label" }, t("Move section down"))) : null,
    (0, import_react59.createElement)("div", { className: "bt-menu-sep", role: "separator" }),
    (0, import_react59.createElement)("button", {
      type: "button",
      role: "menuitem",
      className: "bt-danger",
      onClick: () => {
        actions.closeMenu();
        void Promise.resolve(actions.deleteSection(sec.id)).catch((error) => actions.reportError(error, "menu"));
      }
    }, (0, import_react59.createElement)(TrashIcon), (0, import_react59.createElement)("span", { className: "bt-menu-label" }, t("Ungroup section")))
  );
}
function AgentMenu({ menu, roster, actions, leaving }) {
  const ref = (0, import_react59.useRef)(null);
  const trigger = (0, import_react59.useRef)(typeof document === "undefined" ? null : document.activeElement);
  (0, import_react59.useEffect)(() => {
    const onKey = (event) => {
      stepMenuFocus(ref.current, event, trigger.current);
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, []);
  const [place, setPlace] = (0, import_react59.useState)({ left: menu.x, top: menu.y });
  const tick = useViewport();
  (0, import_react59.useLayoutEffect)(() => {
    const box = ref.current?.getBoundingClientRect();
    if (!box) return;
    setPlace({ left: Math.max(8, Math.min(menu.x, window.innerWidth - box.width - 8)), top: Math.max(8, Math.min(menu.y, viewBottom() - box.height - 8)) });
  }, [menu.x, menu.y, tick]);
  const agent = roster.agentsById[menu.kind === "agent" ? menu.id : menu.agentId];
  if (agent === void 0) return null;
  const groups = menu.kind === "agent" ? [
    [
      [agent.pinned ? t("Unpin") : t("Pin"), PinIcon, () => actions.setFlags(agent.id, { pinned: !agent.pinned })]
    ],
    sectionMoveItems(agent, roster, actions),
    [
      [t("Remove DSH Agent"), TrashIcon, () => actions.removeAgent(agent.id), true]
    ]
  ].filter((group) => group.length > 0) : [
    [
      [t("Rename"), PencilIcon, () => actions.beginAgentRename(menu.id)]
    ],
    [
      [t("Archive"), TrashIcon, () => actions.archiveAgentSession(agent.id, menu.id), true]
    ]
  ];
  return (0, import_react59.createElement)(
    "div",
    { ref, className: "bt-menu", role: "menu", "aria-label": menu.kind === "agent" ? "DSH Agent" : t("Session actions"), style: place, "data-leaving": leaving || void 0 },
    groups.map((group, index) => (0, import_react59.createElement)(
      import_react59.Fragment,
      { key: index },
      index > 0 ? (0, import_react59.createElement)("div", { className: "bt-menu-sep", role: "separator" }) : null,
      group.map(([label, Icon, run2, danger, checked]) => (0, import_react59.createElement)("button", {
        key: label,
        type: "button",
        role: "menuitem",
        className: danger ? "bt-danger" : void 0,
        onClick: () => {
          actions.closeMenu();
          void Promise.resolve(run2()).catch((error) => console.warn("[mark-bot]", error));
        }
      }, (0, import_react59.createElement)(Icon), (0, import_react59.createElement)("span", { className: "bt-menu-label" }, label), checked ? (0, import_react59.createElement)("span", { className: "bt-menu-check" }, (0, import_react59.createElement)(CheckIcon)) : null))
    ))
  );
}

