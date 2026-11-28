// src/client/sidebar.js
var import_react34 = require("react");
var import_react_dom5 = require("react-dom");
function useMarkedUnread(id, active, marked, actions) {
  (0, import_react34.useEffect)(() => {
    if (active && marked) actions.clearUnread(id);
  }, [active, marked]);
}
var PinMark = () => (0, import_react34.createElement)("span", { className: "bt-pin", "aria-hidden": true }, (0, import_react34.createElement)(PinMarkIcon));
var nameIfCut = (event) => {
  const row = event.currentTarget;
  const name = row.querySelector(".bt-row-title");
  if (name && name.scrollWidth > name.clientWidth) row.title = name.textContent;
  else row.removeAttribute("title");
};
var useApproval = (useWork, match) => useWork ? useWork((work) => (work.approvals ?? []).some(match)) : false;
var useGroupWork = (useWork, pick2) => {
  const raw = useWork ? useWork((work) => JSON.stringify(pick2(work.rooms ?? {}))) : "[]";
  return (0, import_react34.useMemo)(() => JSON.parse(raw), [raw]);
};
var doingOf = ({ tool, said, note, target, switching }) => ({ tool, said, note, target, switching });
var workLine = (lead, doing, more) => (0, import_react34.createElement)(Shimmer, null, `${lead} · ${workPhrase(doing)}…${more > 0 ? ` +${more}` : ""}`);
var doingLine = (doing) => (0, import_react34.createElement)(Shimmer, null, `${workPhrase(doing)}…`);
var waitingFor = (roster, waits) => {
  const names = [...(waits?.bots ?? []).map((id) => roster.byId[id]?.name), ...(waits?.rooms ?? []).map((id) => roster.roomsById[id]?.name)].filter(Boolean);
  return names.length === 0 ? "" : t("Waiting for {names}", { names: names.join(t(" and ")) });
};
function BotRow({ bot, roster, actions, useSessions, useSessionStatus, useSessionRetainInfo, useActivity, useWork, wide, marked, onDragStart }) {
  const id = bot.id;
  const part = currentPart(bot);
  const preview = useSessions((list) => previewOf(list, part, roster.exchangeTurns[part]));
  const running = useSessionStatus((map) => map.get(part)?.running === true);
  const active = useSessionRetainInfo(part, (info) => (info?.retainedBy?.mainView ?? 0) > 0);
  const unread = useSessionStatus((map) => map.get(part)?.completionUnread === true || map.get(part)?.pendingInteraction !== void 0) || marked && !active;
  useMarkedUnread(id, active, marked, actions);
  const main = isMainOf(roster, id);
  const tile = roster.mainBotId === id;
  const approval = useApproval(useWork, (entry) => entry.botId === id);
  const alert = roster.questions?.[part] !== void 0 || approval;
  const doing = useActivity((map) => map[id]);
  const groups = useGroupWork(useWork, (rooms) => Object.entries(rooms).flatMap(([roomId, entries2]) => entries2.filter((entry) => entry.botId === id).map((entry) => ({ id: roomId, ...doingOf(entry) }))));
  const away = !running && groups.length > 0;
  const state = botState(running || away, doing, alert);
  const runningLine = running && doing ? doingLine(doing) : null;
  const awayLine = away ? workLine(roster.roomsById[groups[0].id]?.name ?? t("a group chat"), groups[0], groups.length - 1) : null;
  const waitsRaw = useWork ? useWork((work) => JSON.stringify(work.waiting?.[id] ?? null)) : "null";
  const waits = (0, import_react34.useMemo)(() => JSON.parse(waitsRaw), [waitsRaw]);
  const waitsFor = state === "waiting" ? waitingFor(roster, waits) : "";
  if (bot.hidden && !active && !main) return null;
  const onContextMenu = (event) => {
    event.preventDefault();
    actions.openMenu({ kind: "bot", id, x: event.clientX, y: event.clientY });
  };
  const pinned = bot.pinned === true && !tile;
  const label = [bot.name, main ? t("Main Bot") : "", pinned ? t("Pinned") : "", running || away ? t("Working") : "", waitsFor, approval ? t("Waiting for your approval") : alert ? t("Waiting for your answer") : "", unread ? t("Unread activity") : ""].filter(Boolean).join(", ");
  if (tile && wide) {
    return (0, import_react34.createElement)("div", { className: "bt-tile-wrap" }, (0, import_react34.createElement)(
      "button",
      {
        type: "button",
        className: "bt-tile",
        "aria-label": label,
        "aria-current": active ? "page" : void 0,
        "data-bot-id": id,
        title: preview || bot.name,
        onClick: () => actions.openSession(id),
        onContextMenu
      },
      (0, import_react34.createElement)(BotAvatar, { bot, size: 60, state, main: true }),
      (0, import_react34.createElement)("span", { className: "bt-tile-name" }, bot.name),
      bot.role ? (0, import_react34.createElement)("span", { className: "bt-chip" }, bot.role) : null
    ));
  }
  return (0, import_react34.createElement)(
    "button",
    {
      type: "button",
      className: "bt-row",
      "aria-label": label,
      "aria-current": active ? "page" : void 0,
      "data-bot-id": id,
      title: wide ? void 0 : bot.name,
      draggable: wide && !tile && onDragStart ? true : void 0,
      onDragStart: wide && !tile && onDragStart ? (event) => onDragStart(event, id) : void 0,
      onMouseEnter: wide ? nameIfCut : void 0,
      onClick: () => actions.openSession(id),
      onContextMenu
    },
    (0, import_react34.createElement)(BotAvatar, { bot, size: wide ? 36 : 44, state, main }),
    pinned && !wide ? (0, import_react34.createElement)(PinMark) : null,
    wide ? (0, import_react34.createElement)(
      "span",
      { className: "bt-row-body" },
      (0, import_react34.createElement)("span", { className: "bt-row-name" }, (0, import_react34.createElement)("span", { className: "bt-row-title" }, bot.name), bot.engine ? (0, import_react34.createElement)(AgentBadge, { engine: bot.engine }) : null, pinned ? (0, import_react34.createElement)(PinMark) : null),
      runningLine ? (0, import_react34.createElement)("span", { className: "bt-row-preview" }, runningLine) : awayLine ? (0, import_react34.createElement)("span", { className: "bt-row-preview" }, awayLine) : waitsFor ? (0, import_react34.createElement)("span", { className: "bt-row-preview" }, waitsFor) : preview ? (0, import_react34.createElement)("span", { className: "bt-row-preview" }, preview) : null
    ) : null,
    wide && unread && !active ? (0, import_react34.createElement)("span", { className: "bt-unread", "aria-hidden": true }) : !wide && !active && (alert || unread) ? (0, import_react34.createElement)("span", { className: `bt-dot${alert ? " bt-dot-wait" : ""}`, "aria-hidden": true }) : null
  );
}
function RoomRow({ room: room2, roster, actions, useSessions, useSessionStatus, useSessionRetainInfo, useWork, wide, marked, onDragStart }) {
  const id = room2.id;
  const sessionId = room2.sessionId ?? id;
  const fallback = useSessions((list) => previewOf(list, sessionId));
  const preview = room2.preview?.replace(/\s+/g, " ").trim() || fallback;
  const active = useSessionRetainInfo(sessionId, (info) => (info?.retainedBy?.mainView ?? 0) > 0);
  const unread = useSessionStatus((map) => map.get(sessionId)?.completionUnread === true) || marked && !active;
  useMarkedUnread(id, active, marked, actions);
  const approval = useApproval(useWork, (entry) => entry.roomId === id);
  const members = useGroupWork(useWork, (rooms) => (rooms[id] ?? []).filter((entry) => entry.botId !== void 0).map((entry) => ({ id: entry.botId, ...doingOf(entry) })));
  const first = roster.byId[members[0]?.id];
  const workingLine = first ? workLine(first.name, members[0], members.length - 1) : null;
  if (room2.hidden && !active) return null;
  const pinned = room2.pinned === true;
  const label = [room2.name, pinned ? t("Pinned") : "", members.length > 0 ? t("Working") : "", approval ? t("Waiting for your approval") : ""].filter(Boolean).join(", ");
  return (0, import_react34.createElement)(
    "button",
    {
      type: "button",
      className: "bt-row",
      "aria-label": label,
      "aria-current": active ? "page" : void 0,
      "data-room-id": id,
      title: wide ? void 0 : room2.name,
      draggable: wide && onDragStart ? true : void 0,
      onDragStart: wide && onDragStart ? (event) => onDragStart(event, id) : void 0,
      onMouseEnter: wide ? nameIfCut : void 0,
      onClick: () => actions.openSession(id),
      onContextMenu: (event) => {
        event.preventDefault();
        actions.openMenu({ kind: "room", id, x: event.clientX, y: event.clientY });
      }
    },
    (0, import_react34.createElement)(RoomAvatar, { room: room2, roster, size: wide ? 36 : 44 }),
    pinned && !wide ? (0, import_react34.createElement)(PinMark) : null,
    wide ? (0, import_react34.createElement)(
      "span",
      { className: "bt-row-body" },
      (0, import_react34.createElement)("span", { className: "bt-row-name" }, (0, import_react34.createElement)("span", { className: "bt-row-title" }, room2.name), pinned ? (0, import_react34.createElement)(PinMark) : null),
      workingLine ? (0, import_react34.createElement)("span", { className: "bt-row-preview" }, workingLine) : preview ? (0, import_react34.createElement)("span", { className: "bt-row-preview" }, preview) : null
    ) : null,
    wide && approval && !active ? (0, import_react34.createElement)("span", { className: "bt-unread bt-unread-wait", "aria-hidden": true }) : wide && unread && !active ? (0, import_react34.createElement)("span", { className: "bt-unread", "aria-hidden": true }) : !wide && !active && (approval || unread) ? (0, import_react34.createElement)("span", { className: `bt-dot${approval ? " bt-dot-wait" : ""}`, "aria-hidden": true }) : null
  );
}
var agentSessionTitle = (session) => session.title === "" ? t("New session") : session.title;
function AgentSessionRow({ session, agent, actions, renaming, index }) {
  const input = (0, import_react34.useRef)(null);
  (0, import_react34.useLayoutEffect)(() => {
    if (!renaming) return;
    input.current?.focus();
    input.current?.select();
  }, [renaming]);
  if (renaming) {
    const commit = (keep) => {
      const value = input.current?.value ?? "";
      if (!keep || value.trim() === "" || value.trim() === session.title) {
        actions.endAgentRename();
        return;
      }
      void (async () => {
        try {
          await actions.renameAgentSession(agent.id, session.id, value);
          actions.endAgentRename();
        } catch (error) {
          actions.reportError(error, "agent-rename");
        }
      })();
    };
    return (0, import_react34.createElement)(
      "div",
      { className: "bt-agent-sub-row bt-agent-edit", style: { "--i": index } },
      (0, import_react34.createElement)("input", {
        ref: input,
        defaultValue: session.title,
        "aria-label": t("Rename"),
        onKeyDown: (event) => {
          if (event.nativeEvent.isComposing) return;
          if (event.key === "Enter") commit(true);
          else if (event.key === "Escape") commit(false);
        },
        onBlur: () => commit(true)
      })
    );
  }
  return (0, import_react34.createElement)(
    "button",
    {
      type: "button",
      className: "bt-agent-sub-row",
      "aria-current": session.active ? "page" : void 0,
      style: { "--i": index },
      onClick: () => actions.openAgentSession(session.id),
      onContextMenu: (event) => {
        event.preventDefault();
        event.stopPropagation();
        actions.openMenu({ kind: "agent-session", id: session.id, agentId: agent.id, x: event.clientX, y: event.clientY });
      }
    },
    (0, import_react34.createElement)("span", { className: "bt-agent-sub-title" }, agentSessionTitle(session)),
    (0, import_react34.createElement)("span", { className: "bt-agent-sub-time" }, session.at > 0 ? relativeShort(session.at) : "")
  );
}
function AgentRow({ agent, actions, useSessions, useSessionStatus, useUi, wide, marked, onDragStart }) {
  const info = useSessions((list) => JSON.stringify(agent.sessions.map((id) => {
    const row = list.byId[id];
    return {
      id,
      // A blank Session's title is the workspace folder name; show the label instead.
      title: row?.blank === true ? "" : row?.displayTitle ?? row?.title ?? "",
      at: row?.updatedAt ?? 0,
      running: row?.running === true,
      active: (row?.retainedBy?.mainView ?? 0) > 0
    };
  }).sort((a, b) => b.at - a.at)));
  const statusInfo = useSessionStatus((map) => JSON.stringify(agent.sessions.map((id) => ({
    id,
    running: map.get(id)?.running === true,
    unread: map.get(id)?.completionUnread === true
  }))));
  const sessions = (0, import_react34.useMemo)(() => {
    const statuses = Object.fromEntries(JSON.parse(statusInfo).map((entry) => [entry.id, entry]));
    return JSON.parse(info).map((session) => ({
      ...session,
      running: statuses[session.id]?.running ?? session.running,
      unread: statuses[session.id]?.unread ?? false
    }));
  }, [info, statusInfo]);
  const renaming = useUi((value) => value.renameAgent);
  const active = sessions.some((session) => session.active);
  const running = sessions.some((session) => session.running);
  const unread = sessions.some((session) => session.unread) || marked && !active;
  useMarkedUnread(agent.id, active, marked, actions);
  const preview = sessions[0] === void 0 ? t("New session") : agentSessionTitle(sessions[0]);
  const label = ["DSH Agent", running ? t("Working") : "", unread ? t("Unread activity") : ""].filter(Boolean).join(", ");
  const open = active && wide;
  return (0, import_react34.createElement)(
    "div",
    { className: "bt-agent" },
    (0, import_react34.createElement)(
      "button",
      {
        type: "button",
        className: "bt-row",
        "aria-label": label,
        "aria-current": active ? "page" : void 0,
        "data-agent-id": agent.id,
        title: wide ? void 0 : "DSH Agent",
        draggable: wide && onDragStart ? true : void 0,
        onDragStart: wide && onDragStart ? (event) => onDragStart(event, agent.id) : void 0,
        onClick: () => actions.openAgent(agent.id),
        onContextMenu: (event) => {
          event.preventDefault();
          actions.openMenu({ kind: "agent", id: agent.id, x: event.clientX, y: event.clientY });
        }
      },
      (0, import_react34.createElement)("span", { className: `bt-agent-ava${running ? " bt-run" : ""}` }, (0, import_react34.createElement)(import_dsh_client_ui_primitives.FishLogo, { size: wide ? 22 : 24 })),
      wide ? (0, import_react34.createElement)(
        "span",
        { className: "bt-row-body" },
        (0, import_react34.createElement)("span", { className: "bt-row-name" }, "DSH Agent"),
        preview ? (0, import_react34.createElement)("span", { className: "bt-row-preview" }, preview) : null
      ) : null,
      wide && unread && !active ? (0, import_react34.createElement)("span", { className: "bt-unread", "aria-hidden": true }) : !wide && unread && !active ? (0, import_react34.createElement)("span", { className: "bt-dot", "aria-hidden": true }) : null
    ),
    (0, import_react34.createElement)(
      "div",
      { className: "bt-agent-sub", "data-open": open || void 0 },
      (0, import_react34.createElement)(
        "div",
        { className: "bt-agent-sub-in" },
        (0, import_react34.createElement)(
          "button",
          { type: "button", className: "bt-agent-sub-row bt-agent-new", style: { "--i": 0 }, onClick: () => {
            void actions.newAgentSession(agent.id).catch((error) => actions.reportError(error, "agent-session"));
          } },
          (0, import_react34.createElement)(PlusIcon),
          (0, import_react34.createElement)("span", { className: "bt-agent-sub-title" }, t("New session"))
        ),
        sessions.map((session, index) => (0, import_react34.createElement)(AgentSessionRow, {
          key: session.id,
          session,
          agent,
          actions,
          index: index + 1,
          renaming: renaming === session.id
        }))
      )
    )
  );
}
function renderSidebarEntry(entry, rowProps, markedUnread, onDragStart) {
  return entry.kind === "bot" ? (0, import_react34.createElement)(BotRow, { key: entry.item.id, ...rowProps, bot: entry.item, marked: markedUnread[entry.item.id] === true, onDragStart }) : entry.kind === "room" ? (0, import_react34.createElement)(RoomRow, { key: entry.item.id, ...rowProps, room: entry.item, marked: markedUnread[entry.item.id] === true, onDragStart }) : (0, import_react34.createElement)(AgentRow, { key: entry.item.id, ...rowProps, agent: entry.item, marked: markedUnread[entry.item.id] === true, onDragStart });
}
function SectionBlock({ section, entries: entries2, rowProps, markedUnread, renaming, dropTarget, onDragStart, onDragOverSec, onDropSec }) {
  const { roster, actions, useSessions, useSessionStatus, useWork, wide } = rowProps;
  const input = (0, import_react34.useRef)(null);
  (0, import_react34.useLayoutEffect)(() => {
    if (!renaming) return;
    input.current?.focus();
    input.current?.select();
  }, [renaming]);
  const visibleEntries = entries2.filter((entry) => !entry.item.hidden || entry.kind === "bot" && isMainOf(roster, entry.item.id));
  const botsInSec = (0, import_react34.useMemo)(() => {
    const seen = /* @__PURE__ */ new Set();
    const list = [];
    for (const entry of visibleEntries) {
      if (entry.kind === "bot") {
        if (!seen.has(entry.item.id)) {
          seen.add(entry.item.id);
          list.push(entry.item);
        }
      } else if (entry.kind === "room") {
        for (const memberId of entry.item.members ?? []) {
          const bot = roster.byId[memberId];
          if (bot && !seen.has(bot.id)) {
            seen.add(bot.id);
            list.push(bot);
          }
        }
      }
    }
    return list;
  }, [visibleEntries, roster.byId]);
  const sessionIds = (0, import_react34.useMemo)(() => entries2.flatMap((entry) => entry.kind === "bot" ? [currentPart(entry.item)] : entry.kind === "room" ? [entry.item.sessionId ?? entry.item.id] : entry.item.sessions ?? []), [entries2]);
  const activeSession = useSessions((list) => sessionIds.find((id) => (list.byId[id]?.retainedBy?.mainView ?? 0) > 0) ?? "");
  const activeEntry = (0, import_react34.useMemo)(() => {
    if (activeSession === "") return void 0;
    return entries2.find((entry) => entry.kind === "bot" ? currentPart(entry.item) === activeSession : entry.kind === "room" ? (entry.item.sessionId ?? entry.item.id) === activeSession : (entry.item.sessions ?? []).includes(activeSession));
  }, [entries2, activeSession]);
  const statusBits = useSessionStatus((map) => JSON.stringify(sessionIds.map((id) => [
    id,
    map.get(id)?.running === true ? 1 : 0,
    map.get(id)?.completionUnread === true || map.get(id)?.pendingInteraction !== void 0 ? 1 : 0
  ])));
  const workBits = useWork ? useWork((work) => {
    const botIds = new Set(entries2.filter((e) => e.kind === "bot").map((e) => e.item.id));
    const roomIds = new Set(entries2.filter((e) => e.kind === "room").map((e) => e.item.id));
    const approval = (work.approvals ?? []).some((a) => botIds.has(a.botId) || roomIds.has(a.roomId));
    const roomWorking = Object.entries(work.rooms ?? {}).some(([rId, list]) => roomIds.has(rId) && list.some((e) => e.botId !== void 0) || list.some((e) => botIds.has(e.botId)));
    return `${approval ? 1 : 0}|${roomWorking ? 1 : 0}`;
  }) : "0|0";
  const parsedStatuses = JSON.parse(statusBits);
  const [hasApproval, hasRoomWork] = workBits.split("|").map((v) => v === "1");
  const hasQuestion = entries2.some((entry) => entry.kind === "bot" && roster.questions?.[currentPart(entry.item)] !== void 0);
  const hasAlert = hasQuestion || hasApproval;
  const hasWorking = hasRoomWork || parsedStatuses.some(([, run2]) => run2 === 1);
  const hasUnread = parsedStatuses.some(([id, , unread]) => unread === 1 && id !== activeSession) || entries2.some((entry) => markedUnread[entry.item.id] === true && entry !== activeEntry);
  const statusKind = hasAlert ? "alert" : hasWorking ? "working" : hasUnread ? "unread" : null;
  const toggle = () => {
    void Promise.resolve(actions.saveSection({ id: section.id, collapsed: !section.collapsed })).catch((error) => actions.reportError(error, "section"));
  };
  const openSecMenu = (kind, x, y) => actions.openMenu({ kind, id: section.id, x, y });
  if (!wide) {
    if (section.collapsed) {
      const folderRoom = { id: section.id, name: section.name, members: botsInSec.map((bot) => bot.id) };
      return (0, import_react34.createElement)(
        "div",
        { className: "bt-rail-sec", "data-sec-id": section.id },
        (0, import_react34.createElement)(
          "div",
          { className: "bt-rail-sec-div", title: section.name, onClick: toggle },
          (0, import_react34.createElement)("span", { className: "bt-rail-sec-pill", style: section.color ? { background: inkFill(section.color) } : void 0 })
        ),
        (0, import_react34.createElement)(
          "button",
          {
            type: "button",
            className: "bt-rail-folder",
            "aria-label": section.name,
            title: `${section.name} (${visibleEntries.length})`,
            "aria-current": activeEntry ? "page" : void 0,
            onClick: toggle,
            onContextMenu: (event) => {
              event.preventDefault();
              openSecMenu("section", event.clientX, event.clientY);
            }
          },
          botsInSec.length > 0 ? (0, import_react34.createElement)(RoomAvatar, { room: folderRoom, roster, size: 38 }) : (0, import_react34.createElement)(FolderIcon),
          statusKind ? (0, import_react34.createElement)("span", { className: `bt-dot${statusKind === "alert" ? " bt-dot-wait" : ""}`, style: statusKind === "working" ? { background: "var(--bt-green)" } : void 0, "aria-hidden": true }) : null
        )
      );
    }
    return (0, import_react34.createElement)(
      import_react34.Fragment,
      null,
      (0, import_react34.createElement)(
        "div",
        { className: "bt-rail-sec-div", "data-sec-id": section.id, title: section.name, onClick: toggle },
        (0, import_react34.createElement)("span", { className: "bt-rail-sec-pill", style: section.color ? { background: inkFill(section.color) } : void 0 })
      ),
      entries2.map((entry) => renderSidebarEntry(entry, rowProps, markedUnread))
    );
  }
  const commitRename = (keep) => {
    const value = input.current?.value ?? "";
    actions.endSectionRename();
    if (!keep || value.trim() === "" || value.trim() === section.name) return;
    void Promise.resolve(actions.saveSection({ id: section.id, name: value.trim() })).catch((error) => actions.reportError(error, "section-rename"));
  };
  const bodyEntries = section.collapsed && activeEntry ? entries2.filter((entry) => entry !== activeEntry) : entries2;
  return (0, import_react34.createElement)(
    "div",
    {
      className: "bt-sec",
      "data-sec-id": section.id,
      "data-collapsed": section.collapsed ? "true" : "false",
      "data-drop": dropTarget === section.id ? "true" : void 0,
      onDragOver: onDragOverSec ? (event) => onDragOverSec(event, section.id) : void 0,
      onDrop: onDropSec ? (event) => onDropSec(event, section.id) : void 0
    },
    renaming ? (0, import_react34.createElement)(
      "div",
      { className: "bt-sec-edit" },
      (0, import_react34.createElement)("input", {
        ref: input,
        defaultValue: section.name,
        maxLength: 32,
        "aria-label": t("Rename section"),
        onKeyDown: (event) => {
          if (event.nativeEvent.isComposing) return;
          if (event.key === "Enter") commitRename(true);
          else if (event.key === "Escape") commitRename(false);
        },
        onBlur: () => commitRename(true)
      })
    ) : (0, import_react34.createElement)(
      "div",
      { className: "bt-sec-head-wrap" },
      (0, import_react34.createElement)(
        "button",
        {
          type: "button",
          className: "bt-sec-head",
          "aria-expanded": !section.collapsed,
          onClick: toggle,
          onDoubleClick: (event) => {
            event.stopPropagation();
            actions.beginSectionRename(section.id);
          },
          onContextMenu: (event) => {
            event.preventDefault();
            event.stopPropagation();
            openSecMenu("section", event.clientX, event.clientY);
          }
        },
        (0, import_react34.createElement)("span", { className: "bt-sec-chev", "aria-hidden": true }, (0, import_react34.createElement)(ChevronRightIcon)),
        section.color ? (0, import_react34.createElement)("span", { className: "bt-sec-dot", style: { background: inkFill(section.color) }, "aria-hidden": true }) : null,
        (0, import_react34.createElement)("span", { className: "bt-sec-title" }, section.name),
        (0, import_react34.createElement)("span", { className: `bt-sec-count${!section.collapsed ? " bt-sec-count-hide" : ""}` }, visibleEntries.length),
        (0, import_react34.createElement)(
          "span",
          { className: "bt-sec-tail" },
          section.collapsed && botsInSec.length > 0 ? (0, import_react34.createElement)(
            "span",
            { className: "bt-sec-pile", "aria-hidden": true },
            botsInSec.slice(0, 3).map((bot) => (0, import_react34.createElement)("span", { key: bot.id, className: "bt-sec-pile-item" }, (0, import_react34.createElement)(BotMark, { bot, size: 18 }))),
            botsInSec.length > 3 ? (0, import_react34.createElement)("span", { className: "bt-sec-pile-more" }, `+${botsInSec.length - 3}`) : null
          ) : null,
          section.collapsed && statusKind ? (0, import_react34.createElement)("span", { className: "bt-sec-status", "data-kind": statusKind, "aria-hidden": true }, statusKind === "alert" ? "?" : null) : null
        )
      ),
      (0, import_react34.createElement)(
        "span",
        { className: "bt-sec-acts" },
        (0, import_react34.createElement)("button", {
          type: "button",
          className: "bt-sec-act",
          "aria-label": t("Add to {name}", { name: section.name }),
          title: t("Add to {name}", { name: section.name }),
          onClick: (event) => {
            event.stopPropagation();
            const rect = event.currentTarget.getBoundingClientRect();
            openSecMenu("section-add", rect.left, rect.bottom + 4);
          }
        }, (0, import_react34.createElement)(PlusIcon)),
        (0, import_react34.createElement)("button", {
          type: "button",
          className: "bt-sec-act",
          "aria-label": t("{name} actions", { name: section.name }),
          title: t("{name} actions", { name: section.name }),
          onClick: (event) => {
            event.stopPropagation();
            const rect = event.currentTarget.getBoundingClientRect();
            openSecMenu("section", rect.left, rect.bottom + 4);
          }
        }, (0, import_react34.createElement)(DotsIcon))
      )
    ),
    (0, import_react34.createElement)(
      "div",
      {
        className: "bt-sec-body",
        inert: section.collapsed ? true : void 0,
        "aria-hidden": section.collapsed ? true : void 0
      },
      (0, import_react34.createElement)(
        "div",
        { className: "bt-sec-body-in" },
        bodyEntries.map((entry) => renderSidebarEntry(entry, rowProps, markedUnread, onDragStart))
      )
    ),
    section.collapsed && activeEntry ? (0, import_react34.createElement)("div", { className: "bt-sec-peek" }, renderSidebarEntry(activeEntry, rowProps, markedUnread, onDragStart)) : null
  );
}
function useListGlide(listRef, layout, key) {
  const tops = (0, import_react34.useRef)({ layout, map: /* @__PURE__ */ new Map() });
  (0, import_react34.useLayoutEffect)(() => {
    const list = listRef.current;
    if (!list) return;
    const next = /* @__PURE__ */ new Map();
    const still = reducedMotion() || tops.current.layout !== layout;
    for (const row of list.querySelectorAll("[data-bot-id],[data-room-id],[data-agent-id],[data-sec-id]")) {
      if (row.closest?.('[aria-hidden="true"]')) continue;
      const id = row.dataset.secId ? `sec:${row.dataset.secId}` : row.dataset.botId ?? row.dataset.roomId ?? row.dataset.agentId;
      const top = row.offsetTop;
      next.set(id, top);
      const before = tops.current.map.get(id);
      if (!still && before !== void 0 && Math.abs(before - top) > 0.5) {
        row.animate([{ transform: `translateY(${before - top}px)` }, { transform: "none" }], SPRING_GLIDE);
      }
    }
    tops.current = { layout, map: next };
  }, [layout, key]);
}
function LeftColumn({ mode, width, onGrip, leaving, children }) {
  return (0, import_react_dom5.createPortal)((0, import_react34.createElement)(
    "div",
    { className: "bt-leftcol", "data-left": mode, "data-leaving": leaving || void 0, "aria-hidden": leaving || void 0, style: { width: `${width}px` } },
    children,
    (0, import_react34.createElement)("div", { className: "bt-leftcol-grip", role: "separator", "aria-orientation": "vertical", "aria-label": t("Resize sidebar"), title: t("Resize sidebar"), onPointerDown: onGrip })
  ), document.body);
}
function TitleToggle({ hidden, onToggle }) {
  if (typeof document === "undefined") return null;
  const titlebar = document.documentElement.hasAttribute("data-windows-titlebar");
  if (!titlebar && !hidden) return null;
  const label = t(hidden ? "Expand sidebar" : "Collapse sidebar");
  return (0, import_react_dom5.createPortal)((0, import_react34.createElement)("button", {
    type: "button",
    className: titlebar ? "bt-title-toggle" : "bt-round bt-title-toggle",
    "aria-label": label,
    title: label,
    onClick: onToggle
  }, (0, import_react34.createElement)(SidebarIcon)), document.body);
}
var bootHint = () => {
  const last = clientErrors().at(-1)?.text;
  return last === void 0 ? t("The Bot team could not start. The engine’s startup output — its console, or the app’s startup error box — has the cause.") : t("The Bot team could not start. {error}. The engine’s startup output — its console, or the app’s startup error box — has the cause.", { error: last });
};
function TeamSidebar(props) {
  const { wide, useRoster, useUi, useSessions, actions } = props;
  const listRef = (0, import_react34.useRef)(null);
  const roster = useRoster((value) => value);
  const markedUnread = useUi((value) => value.unread);
  const leftDrawer = useUi((value) => value.leftDrawer === true);
  const details = useUi((value) => value.details ?? null);
  const view = useUi((value) => value.view ?? "details");
  const panelYield = useUi((value) => value.panelYield === true);
  const bootFailed = useUi((value) => value.bootFailed === true);
  const renameSection = useUi((value) => value.renameSection);
  props.useRegistry((value) => value);
  const frameSnap = props.useFrame ? props.useFrame((value) => value) : { viewport: typeof window === "undefined" ? 0 : window.innerWidth, sidebarWidth: FALLBACK_SIDEBAR_WIDTH, collapsedWidth: 0 };
  const pref = props.useSidebarPref ? props.useSidebarPref((value) => value) : "open";
  const layout = frameLayout({
    viewport: frameSnap.viewport,
    sidebarWidth: frameSnap.sidebarWidth,
    pref,
    drawer: leftDrawer,
    panel: details ? { view, yielded: panelYield } : null
  });
  const [drag, setDrag] = (0, import_react34.useState)(null);
  const mode = drag?.left ?? layout.left;
  const [held, leaving] = useLinger(mode === "hidden" ? null : mode, SPRING_SHAPE.duration);
  const shown = held ?? mode;
  const wideContent = shown !== "rail";
  const updated = useSessions((list) => {
    const stamps = {};
    for (const id of list.ids) stamps[id] = list.byId[id]?.updatedAt ?? 0;
    return JSON.stringify(stamps);
  });
  const order = (0, import_react34.useMemo)(() => {
    const stamps = JSON.parse(updated);
    const entries2 = [
      ...roster.bots.filter((bot) => bot.id !== roster.mainBotId).map((bot) => ({ kind: "bot", item: bot, at: stamps[currentPart(bot)] ?? bot.createdAt })),
      ...roster.rooms.map((room2) => ({ kind: "room", item: room2, at: stamps[room2.id] ?? room2.createdAt })),
      // The Agent sorts by its most recent Session, falling back to when it was added.
      ...(roster.agents ?? []).map((agent) => ({ kind: "agent", item: agent, at: Math.max(0, ...agent.sessions.map((id) => stamps[id] ?? 0)) || agent.createdAt }))
    ];
    return entries2.sort((a, b) => Number(Boolean(b.item.pinned)) - Number(Boolean(a.item.pinned)) || b.at - a.at);
  }, [roster, updated]);
  const sections = roster.sections ?? [];
  const sectionSet = (0, import_react34.useMemo)(() => new Set(sections.map((sec) => sec.id)), [sections]);
  const ungrouped = (0, import_react34.useMemo)(
    () => order.filter((entry) => !entry.item.sectionId || !sectionSet.has(entry.item.sectionId)),
    [order, sectionSet]
  );
  const main = roster.byId[roster.mainBotId];
  const glideKey = (0, import_react34.useMemo)(
    () => `${sections.map((s) => `${s.id}:${s.collapsed ? 1 : 0}`).join(",")}|${order.map((entry) => `${entry.item.id}:${entry.item.sectionId ?? ""}`).join(",")}`,
    [sections, order]
  );
  useListGlide(listRef, wideContent, glideKey);
  useLandOnMainBot(roster, useSessions, actions);
  useReportReady(roster.ready, roster);
  const [dragId, setDragId] = (0, import_react34.useState)(null);
  const [dropTarget, setDropTarget] = (0, import_react34.useState)(null);
  const onDragStart = (event, id) => {
    setDragId(id);
    event.dataTransfer?.setData?.("text/plain", id);
    if (event.dataTransfer) event.dataTransfer.effectAllowed = "move";
  };
  const onDragOverSec = (event, secId) => {
    if (!dragId) return;
    event.preventDefault();
    if (dropTarget !== secId) setDropTarget(secId);
  };
  const onDropSec = (event, secId) => {
    event.preventDefault();
    const id = dragId;
    setDragId(null);
    setDropTarget(null);
    if (!id) return;
    void Promise.resolve(actions.setFlags(id, { sectionId: secId })).catch((error) => actions.reportError(error, "section"));
    if (secId && sections.find((s) => s.id === secId)?.collapsed) {
      void Promise.resolve(actions.saveSection({ id: secId, collapsed: false })).catch(() => {
      });
    }
  };
  const createNewSection = () => {
    void Promise.resolve(actions.saveSection({})).then((sec) => {
      if (sec?.id) actions.beginSectionRename(sec.id);
    }).catch((error) => actions.reportError(error, "section"));
  };
  const openWidth = drag?.width ?? frameSnap.sidebarWidth;
  const ourWidth = shown === "rail" ? RAIL_WIDTH : openWidth;
  const pushed = mode === "open" ? openWidth : mode === "hidden" ? 0 : RAIL_WIDTH;
  (0, import_react34.useLayoutEffect)(() => {
    if (typeof document === "undefined") return;
    chatRoom.setLeft(Math.max(0, pushed - (frameSnap.collapsedWidth ?? 0)));
  }, [pushed, frameSnap.collapsedWidth]);
  (0, import_react34.useEffect)(() => () => {
    if (typeof document !== "undefined") chatRoom.setLeft(null);
  }, []);
  const settleTimer = (0, import_react34.useRef)(0);
  const springTimer = (0, import_react34.useRef)(0);
  const startDrag = (event) => {
    if (event.button !== 0) return;
    event.preventDefault();
    clearTimeout(settleTimer.current);
    clearTimeout(springTimer.current);
    const grip = event.currentTarget;
    const column = grip.parentElement;
    delete column.dataset.folding;
    grip.setPointerCapture?.(event.pointerId);
    chatRoom.hold(true);
    const columns2 = chatRoom.columns();
    for (const col of columns2) col.style.setProperty("transition", "none", "important");
    const panes = [...document.querySelectorAll(".bt-pane")];
    const offLeft = frameSnap.collapsedWidth ?? 0;
    let last = null;
    let liveLeft = mode;
    let done = false;
    const write = (at) => {
      const width = at.left === "rail" ? RAIL_WIDTH : at.width;
      column.style.width = `${width}px`;
      column.style.setProperty("--bt-lc-w", `${width}px`);
      const occupied = at.left === "open" ? width : RAIL_WIDTH;
      const push = Math.max(0, occupied - offLeft);
      for (const col of columns2) col.style.setProperty("margin-left", `${push}px`, "important");
      for (const pane of panes) pane.style.left = `${occupied}px`;
    };
    let springUntil = 0;
    const springOff = () => {
      springUntil = 0;
      delete column.dataset.folding;
      for (const col of columns2) col.style.setProperty("transition", "none", "important");
    };
    const springOn = () => {
      column.dataset.folding = "";
      for (const col of columns2) col.style.setProperty("transition", `margin-left ${SPRING_SHAPE.duration}ms ${SPRING_SHAPE.easing}`, "important");
      springUntil = performance.now() + SPRING_SHAPE.duration;
      clearTimeout(springTimer.current);
      springTimer.current = setTimeout(springOff, SPRING_SHAPE.duration);
    };
    const track = (x) => {
      last = dragColumn(x, window.innerWidth);
      if (last.left !== liveLeft) {
        liveLeft = last.left;
        if (!reducedMotion()) springOn();
        setDrag(last);
      }
      write(last);
    };
    const onMove = (move) => track(move.clientX);
    const finish = () => {
      clearTimeout(springTimer.current);
      if (column.isConnected && last !== null) chatRoom.setLeft(Math.max(0, (last.left === "open" ? last.width : RAIL_WIDTH) - offLeft));
      for (const col of columns2) {
        col.style.removeProperty("margin-left");
        col.style.removeProperty("transition");
      }
      column.style.removeProperty("--bt-lc-w");
      delete column.dataset.folding;
      chatRoom.hold(false);
    };
    const ends = ["pointerup", "pointercancel", "lostpointercapture"];
    const onEnd = (end) => {
      if (done) return;
      done = true;
      if (end.type === "pointerup") track(end.clientX);
      grip.removeEventListener("pointermove", onMove);
      for (const name of ends) grip.removeEventListener(name, onEnd);
      setDrag(null);
      if (last === null) {
        finish();
        return;
      }
      actions.setPanelYield?.(false);
      if (last.left === "rail") {
        actions.setLeftDrawer?.(false);
        actions.setSidebarPref?.("rail");
      } else {
        actions.setSidebarWidth?.(last.width);
        actions.setSidebarPref?.("open");
        actions.setLeftDrawer?.(last.left === "drawer");
      }
      if (springUntil === 0) finish();
      else settleTimer.current = setTimeout(finish, Math.max(0, springUntil - performance.now()) + 60);
    };
    grip.addEventListener("pointermove", onMove);
    for (const name of ends) grip.addEventListener(name, onEnd);
  };
  const dsh = (0, import_react34.useRef)(null);
  const requested = (0, import_react34.useRef)(false);
  const requestLapse = (0, import_react34.useRef)(0);
  const [lapsed, setLapsed] = (0, import_react34.useState)(0);
  (0, import_react34.useEffect)(() => () => clearTimeout(requestLapse.current), []);
  const resizedAt = (0, import_react34.useRef)(0);
  (0, import_react34.useEffect)(() => {
    const onResize = () => {
      resizedAt.current = performance.now();
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);
  const quiet = (on) => {
    if (on) document.documentElement.setAttribute("data-bt-collapsing", "");
    else document.documentElement.removeAttribute("data-bt-collapsing");
  };
  (0, import_react34.useEffect)(() => () => quiet(false), []);
  (0, import_react34.useLayoutEffect)(() => {
    if (typeof document === "undefined" || typeof actions.toggleSidebar !== "function") return void 0;
    const collapsed = dshCollapsed() ?? !wide;
    const prev = dsh.current;
    const viewport = window.innerWidth;
    dsh.current = { collapsed, viewport };
    if (prev !== null && collapsed !== prev.collapsed) {
      if (requested.current) requested.current = false;
      else if (!collapsed && userSidebarToggle({ before: prev, after: { collapsed, viewport }, sinceResize: performance.now() - resizedAt.current })) {
        if (typeof actions.setSurface === "function") {
          actions.setSurface("agent");
          return void 0;
        }
        toggleRef.current();
      }
    }
    if (collapsed) {
      requested.current = false;
      quiet(false);
      return void 0;
    }
    if (requested.current) return void 0;
    requested.current = true;
    quiet(true);
    actions.toggleSidebar();
    clearTimeout(requestLapse.current);
    requestLapse.current = setTimeout(() => {
      requested.current = false;
      quiet(false);
      setLapsed((value) => value + 1);
    }, 300);
    return void 0;
  }, [wide, frameSnap.viewport, frameSnap.collapsed, lapsed]);
  (0, import_react34.useEffect)(() => {
    if (mode !== "drawer") return void 0;
    const onDown = (event) => {
      if (event.target instanceof Element && event.target.closest(".bt-leftcol")) return;
      actions.setLeftDrawer?.(false);
    };
    const onKey = (event) => {
      if (event.key !== "Escape") return;
      event.stopPropagation();
      actions.setLeftDrawer?.(false);
    };
    window.addEventListener("mousedown", onDown);
    window.addEventListener("keydown", onKey, true);
    return () => {
      window.removeEventListener("mousedown", onDown);
      window.removeEventListener("keydown", onKey, true);
    };
  }, [mode]);
  const navigate = (open, id) => {
    const result = open(id);
    if (leftDrawer) actions.setLeftDrawer?.(false);
    return result;
  };
  const rowActions = {
    ...actions,
    openSession: (id) => navigate(actions.openSession, id),
    openAgent: (id) => navigate(actions.openAgent, id),
    openAgentSession: (id) => navigate(actions.openAgentSession, id),
    newAgentSession: (id) => navigate(actions.newAgentSession, id)
  };
  const rowProps = { roster, actions: rowActions, useSessions, useUi, useSessionStatus: props.useSessionStatus, useSessionRetainInfo: props.useSessionRetainInfo, useActivity: props.useActivity, useWork: props.useWork, wide: wideContent };
  const typeToSearch = (event) => {
    if (event.defaultPrevented || event.key.length !== 1 || event.key === " " || event.metaKey || event.ctrlKey || event.altKey || event.nativeEvent.isComposing) return;
    if (event.target instanceof Element && event.target.closest("input,textarea,[contenteditable]")) return;
    event.preventDefault();
    actions.openPalette(event.key);
  };
  const onToggle = () => actions.toggleLeftHidden?.();
  const toggleRef = (0, import_react34.useRef)(onToggle);
  toggleRef.current = onToggle;
  (0, import_react34.useEffect)(() => {
    const onKey = (event) => {
      if (event.defaultPrevented || event.isComposing || !pressesShellShortcut(event, "sidebar.left.toggle")) return;
      if (event.target instanceof Element && event.target.closest(".xterm")) return;
      if (document.querySelector('[aria-modal="true"]')) return;
      event.preventDefault();
      event.stopPropagation();
      toggleRef.current();
    };
    const onShellToggle = (event) => {
      if (!(event.target instanceof Element) || !event.target.closest('[data-sidebar-toggle],[data-sidebar-opener],[data-slot="shell.leading"] button')) return;
      if (dshCollapsed() !== true || typeof actions.setSurface !== "function") return;
      actions.setSurface("agent", false);
    };
    document.addEventListener("keydown", onKey, true);
    document.addEventListener("click", onShellToggle, true);
    return () => {
      document.removeEventListener("keydown", onKey, true);
      document.removeEventListener("click", onShellToggle, true);
    };
  }, []);
  const top = wideContent ? (0, import_react34.createElement)(
    "div",
    { className: "bt-side-top" },
    (0, import_react34.createElement)("span", { className: "bt-brand" }, (0, import_react34.createElement)(BrandName)),
    (0, import_react34.createElement)(UpdateButton, { useUpdate: props.useUpdate, actions }),
    (0, import_react34.createElement)("button", { type: "button", className: "bt-round", "aria-label": t("New section"), title: t("New section"), onClick: createNewSection }, (0, import_react34.createElement)(FolderIcon)),
    (0, import_react34.createElement)("button", { type: "button", className: "bt-round", "aria-label": t("Search"), title: t("Search"), onClick: () => actions.openPalette() }, (0, import_react34.createElement)(SearchIcon)),
    (0, import_react34.createElement)("button", { type: "button", className: "bt-round", "aria-label": t("New…"), title: t("New…"), onClick: () => actions.openNewChat("new") }, (0, import_react34.createElement)(PlusIcon)),
    (0, import_react34.createElement)("button", { type: "button", className: "bt-round bt-side-collapse", "aria-label": t("Collapse sidebar"), title: t("Collapse sidebar"), onClick: onToggle }, (0, import_react34.createElement)(SidebarIcon))
  ) : (0, import_react34.createElement)(
    "div",
    { className: "bt-rail-top" },
    (0, import_react34.createElement)(UpdateButton, { useUpdate: props.useUpdate, actions }),
    (0, import_react34.createElement)("button", { type: "button", className: "bt-round bt-side-collapse", "aria-label": t("Collapse sidebar"), title: t("Collapse sidebar"), onClick: onToggle }, (0, import_react34.createElement)(SidebarIcon)),
    main ? (0, import_react34.createElement)(BotRow, { ...rowProps, bot: main, marked: markedUnread[main.id] === true }) : roster.ready ? null : (0, import_react34.createElement)("div", { className: "bt-hint" }, bootFailed ? bootHint() : t("Setting up your Main Bot…")),
    (0, import_react34.createElement)("span", { className: "bt-rail-sep", "aria-hidden": true })
  );
  const foot = wideContent ? (0, import_react34.createElement)("div", { className: "bt-leftcol-foot" }, (0, import_react34.createElement)(AccountLauncher, { seat: false, actions }), (0, import_react34.createElement)(PluginsButton, { actions })) : (0, import_react34.createElement)(
    "div",
    { className: "bt-leftcol-foot bt-leftcol-foot-rail" },
    (0, import_react34.createElement)("button", { type: "button", className: "bt-round", "aria-label": t("New…"), title: t("New…"), onClick: () => actions.openNewChat("new") }, (0, import_react34.createElement)(PlusIcon)),
    (0, import_react34.createElement)(AccountLauncher, { seat: false, actions }),
    (0, import_react34.createElement)(PluginsButton, { actions })
  );
  const content = (0, import_react34.createElement)(
    "div",
    { className: wideContent ? "bt-side" : "bt-side bt-rail", onKeyDown: typeToSearch },
    top,
    wideContent && roster.readOnly ? (0, import_react34.createElement)("div", { className: "bt-hint bt-read-only", role: "status" }, hostText(roster.readOnly)) : null,
    (0, import_react34.createElement)(
      "div",
      {
        ref: listRef,
        className: "bt-list",
        role: "region",
        "aria-label": t("Bot list"),
        onDragEnd: () => {
          setDragId(null);
          setDropTarget(null);
        },
        onDragLeave: (event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) setDropTarget(null);
        }
      },
      wideContent ? main ? (0, import_react34.createElement)(BotRow, { ...rowProps, bot: main, marked: markedUnread[main.id] === true }) : roster.ready ? null : (0, import_react34.createElement)("div", { className: "bt-hint" }, bootFailed ? bootHint() : t("Setting up your Main Bot…")) : null,
      sections.length > 0 && wideContent ? (0, import_react34.createElement)("div", {
        className: "bt-sec-ungrouped",
        "data-dragging": dragId ? "true" : void 0,
        "data-drop": dropTarget === "__none__" ? "true" : void 0,
        onDragOver: (event) => onDragOverSec(event, "__none__"),
        onDrop: (event) => onDropSec(event, null)
      }, ungrouped.map((entry) => renderSidebarEntry(entry, rowProps, markedUnread, onDragStart))) : ungrouped.map((entry) => renderSidebarEntry(entry, rowProps, markedUnread, onDragStart)),
      sections.map((section) => (0, import_react34.createElement)(SectionBlock, {
        key: section.id,
        section,
        entries: order.filter((entry) => entry.item.sectionId === section.id),
        rowProps,
        markedUnread,
        renaming: renameSection === section.id,
        dropTarget,
        onDragStart,
        onDragOverSec,
        onDropSec
      }))
    ),
    foot
  );
  return (0, import_react34.createElement)(
    import_react34.Fragment,
    null,
    (0, import_react34.createElement)(TitleToggle, { hidden: mode === "hidden", onToggle }),
    shown === "hidden" ? null : (0, import_react34.createElement)(LeftColumn, { mode: shown, width: ourWidth, onGrip: startDrag, leaving }, content)
  );
}
function UpdateButton({ useUpdate, actions }) {
  const update = useUpdate((value) => value);
  const [open, setOpen] = (0, import_react34.useState)(false);
  const [shown, leaving] = useLinger(open, 120);
  const [box, setBox] = (0, import_react34.useState)(null);
  const [error, setError] = (0, import_react34.useState)("");
  const [dshError, setDshError] = (0, import_react34.useState)("");
  const button = (0, import_react34.useRef)(null);
  (0, import_react34.useEffect)(() => {
    if (!open) return void 0;
    const onDown = (event) => {
      if (event.target instanceof Element && (event.target.closest(".bt-update-pop") || button.current?.contains(event.target))) return;
      setOpen(false);
    };
    const onKey = (event) => {
      if (event.key === "Escape") {
        event.stopPropagation();
        setOpen(false);
        button.current?.focus();
      }
    };
    window.addEventListener("mousedown", onDown);
    window.addEventListener("keydown", onKey, true);
    return () => {
      window.removeEventListener("mousedown", onDown);
      window.removeEventListener("keydown", onKey, true);
    };
  }, [open]);
  const phase = update?.phase ?? "idle";
  const dsh = update?.dsh;
  const dshPhase = dsh?.phase ?? "idle";
  const dshRow = showsDshRow(dsh, update?.app);
  const tick = useViewport();
  (0, import_react34.useLayoutEffect)(() => {
    if (!open) return;
    const rect = button.current?.getBoundingClientRect();
    if (rect) setBox({ left: Math.max(8, Math.min(rect.left, window.innerWidth - 288)), top: rect.bottom + 6 });
  }, [open, tick]);
  if (!update?.available && !dshRow && phase === "idle" && dshPhase === "idle") return null;
  const cloudPhase = phase === "installing" || dshPhase === "installing" ? "installing" : phase !== "idle" ? phase : dshPhase;
  const toggle = () => setOpen((value) => !value);
  const start = () => {
    setError("");
    void actions.installUpdate().catch((failure) => setError(hostText(failure?.message ?? String(failure))));
  };
  const startDsh = () => {
    setDshError("");
    void actions.installDshUpdate().catch((failure) => setDshError(hostText(failure?.message ?? String(failure))));
  };
  const label = phase === "installing" ? t("Updating 马克 Bot…") : dshPhase === "installing" ? t("Updating DSH…") : phase === "installed" ? t("马克 Bot {version} is installed. Restart DSH to use it.", { version: update.installed ?? update.latest }) : phase === "updated" ? t("马克 Bot {version} is installed.", { version: update.installed ?? update.latest }) : dshPhase === "installed" ? t("Restart DSH to start using DSH {version}.", { version: dsh.installed ?? dsh.verified }) : update?.available ? t("马克 Bot {version} is available", { version: update.latest }) : t("DSH {version} is available", { version: dsh?.verified });
  const message = error || (phase === "failed" ? update.error : "");
  const dshMessage = dshError || (dshPhase === "failed" ? dsh?.error : "");
  const dshText = dshPhase === "installed" ? t("Restart DSH to start using DSH {version}.", { version: dsh.installed ?? dsh.verified }) : dsh?.available === false && dsh?.blockedBy ? t("Update 马克 Bot {version} first.", { version: dsh.blockedBy }) : t("You have {version}.", { version: dsh?.current });
  return (0, import_react34.createElement)(
    import_react34.Fragment,
    null,
    (0, import_react34.createElement)("button", {
      ref: button,
      type: "button",
      className: "bt-round bt-update",
      "data-phase": cloudPhase,
      "aria-label": label,
      title: label,
      "aria-haspopup": "dialog",
      "aria-expanded": open,
      onClick: toggle
    }, (0, import_react34.createElement)(CloudDownloadIcon, { done: phase === "installed" || phase === "updated" }), phase === "failed" || dshPhase === "failed" ? (0, import_react34.createElement)("span", { className: "bt-update-dot", "aria-hidden": true }) : null),
    shown && box ? (0, import_react_dom5.createPortal)((0, import_react34.createElement)(
      "div",
      { className: "bt-update-pop", role: "dialog", "aria-label": update?.available || phase !== "idle" ? t("马克 Bot update") : t("DSH update"), style: box, "data-leaving": leaving || void 0 },
      update?.available || phase !== "idle" ? (0, import_react34.createElement)(
        import_react34.Fragment,
        null,
        (0, import_react34.createElement)("div", { className: "bt-update-title" }, phase === "installed" || phase === "updated" ? t("Update installed") : t("马克 Bot {version}", { version: update.latest })),
        (0, import_react34.createElement)("div", { className: "bt-update-text" }, phase === "installed" ? t("Restart DSH to start using 马克 Bot {version}.", { version: update.installed ?? update.latest }) : phase === "updated" ? t("马克 Bot {version} is installed.", { version: update.installed ?? update.latest }) : t("You have {version}.", { version: update.current })),
        message ? (0, import_react34.createElement)("div", { className: "bt-update-error", role: "alert" }, t("The update did not finish: {reason}", { reason: message })) : null,
        (0, import_react34.createElement)(
          "div",
          { className: "bt-update-actions" },
          update.notesUrl ? (0, import_react34.createElement)("a", { className: "bt-update-notes", href: update.notesUrl, target: "_blank", rel: "noopener noreferrer" }, t("What's new")) : null,
          phase === "installed" || phase === "updated" ? null : (0, import_react34.createElement)("button", {
            type: "button",
            className: "bt-update-go",
            disabled: phase === "installing",
            onClick: start
          }, phase === "installing" ? t("Updating…") : phase === "failed" ? t("Try again") : t("Update"))
        )
      ) : null,
      dshRow ? (0, import_react34.createElement)(
        "div",
        { className: "bt-update-dsh" },
        (0, import_react34.createElement)("div", { className: "bt-update-title" }, t("DSH {version}", { version: dsh.verified })),
        (0, import_react34.createElement)("div", { className: "bt-update-text" }, dshText),
        dshMessage ? (0, import_react34.createElement)("div", { className: "bt-update-error", role: "alert" }, t("The update did not finish: {reason}", { reason: dshMessage })) : null,
        (0, import_react34.createElement)(
          "div",
          { className: "bt-update-actions" },
          dsh.kind === "app" ? dsh.available ? (0, import_react34.createElement)("button", { type: "button", className: "bt-update-go", onClick: () => void actions.openAppUpdates(dsh.verified).catch(() => {
          }) }, t("Open updates")) : null : !dsh.available && dshPhase === "idle" ? null : dshPhase === "installed" ? null : (0, import_react34.createElement)("button", {
            type: "button",
            className: "bt-update-go",
            disabled: dshPhase === "installing",
            onClick: startDsh
          }, dshPhase === "installing" ? t("Updating…") : dshPhase === "failed" ? t("Try again") : t("Update"))
        )
      ) : null
    ), document.body) : null
  );
}
function YouAvatar() {
  return (0, import_react34.createElement)(
    "span",
    { className: "bt-you-wrap" },
    (0, import_react34.createElement)("span", { className: "bt-you", "aria-hidden": true }, (0, import_react34.createElement)(GearIcon)),
    (0, import_react34.createElement)("span", { style: { position: "absolute", width: 1, height: 1, overflow: "hidden", clip: "rect(0 0 0 0)" } }, t("Settings"))
  );
}
var shellShortcuts = null;
function holdShellShortcuts(shortcuts) {
  shellShortcuts = shortcuts;
  return () => {
    if (shellShortcuts === shortcuts) shellShortcuts = null;
  };
}
function pressesShellShortcut(event, id) {
  const binding = shellShortcuts?.catalog.getSnapshot().find((row) => row.id === id)?.binding;
  if (!binding) return false;
  const held = new Set(binding.modifiers);
  return event.code === binding.code && event.ctrlKey === held.has("control") && event.altKey === held.has("alt") && event.shiftKey === held.has("shift") && event.metaKey === held.has("meta");
}
var NO_SUBSCRIBE = () => () => {
};
var NO_SNAPSHOT = () => null;
function AccountLauncher({ seat = true, settingsOpen, actions }) {
  const [open, setOpen] = (0, import_react34.useState)(false);
  (0, import_react34.useLayoutEffect)(() => {
    if (!seat) return void 0;
    actions.seatAccount(true);
    return () => actions.seatAccount(false);
  }, [seat]);
  const [box, setBox] = (0, import_react34.useState)(null);
  const button = (0, import_react34.useRef)(null);
  const menuRef = (0, import_react34.useRef)(null);
  (0, import_react34.useEffect)(() => {
    if (settingsOpen) setOpen(false);
  }, [settingsOpen]);
  (0, import_react34.useEffect)(() => {
    if (!open) return void 0;
    const onDown = (event) => {
      if (event.target instanceof Element && (event.target.closest(".bt-account-menu") || button.current?.contains(event.target))) return;
      setOpen(false);
    };
    const onKey = (event) => {
      if (stepMenuFocus(menuRef.current, event, button.current)) return;
      if (event.key === "Escape") {
        event.stopPropagation();
        setOpen(false);
        button.current?.focus();
      }
    };
    window.addEventListener("mousedown", onDown);
    window.addEventListener("keydown", onKey, true);
    return () => {
      window.removeEventListener("mousedown", onDown);
      window.removeEventListener("keydown", onKey, true);
    };
  }, [open]);
  const signIn = actions.signInEntry?.() ?? null;
  const ops = (0, import_react34.useMemo)(() => signIn?.inject?.() ?? {}, [signIn]);
  const accountSource = ops.hooks?.account;
  const account = (0, import_react34.useSyncExternalStore)(accountSource?.subscribe ?? NO_SUBSCRIBE, accountSource ? () => accountSource.getSnapshot() : NO_SNAPSHOT);
  const signedIn = signIn !== null && typeof ops.signOut === "function" && account?.view?.status === "credential-stored";
  const signedOut = signIn !== null && typeof actions.signIn === "function" && account?.view?.status === "signed-out";
  const accountT = actions.accountT?.() ?? ((key) => key);
  const [confirm, setConfirm] = (0, import_react34.useState)(null);
  const [busy, setBusy] = (0, import_react34.useState)(false);
  const [signOutError, setSignOutError] = (0, import_react34.useState)("");
  const askSignOut = async () => {
    setSignOutError("");
    let state = "none";
    try {
      if (await ops.hasRunningAccountTasks?.()) state = "running";
    } catch {
      state = "unknown";
    }
    setConfirm(state);
  };
  const cancelSignOut = () => {
    setConfirm(null);
    setSignOutError("");
  };
  const runSignOut = async () => {
    setBusy(true);
    setSignOutError("");
    try {
      await ops.signOut();
      setConfirm(null);
      setOpen(false);
    } catch (error) {
      setSignOutError(String(error?.message ?? error));
    } finally {
      setBusy(false);
    }
  };
  const tick = useViewport();
  const anchor = () => {
    const rect = button.current?.getBoundingClientRect();
    if (rect) setBox({ left: rect.left, bottom: viewBottom() - rect.top + 5 });
  };
  (0, import_react34.useLayoutEffect)(() => {
    if (open) anchor();
  }, [open, tick]);
  const toggle = () => {
    if (!open) anchor();
    setOpen((value) => !value);
  };
  (0, import_react34.useEffect)(() => {
    if (open) return;
    setConfirm(null);
    setSignOutError("");
    setBusy(false);
  }, [open]);
  const openModels = actions.openModels;
  const groups = [
    [
      [t("Usage"), GaugeIcon, () => actions.openSettings("usage")],
      openModels ? [t("Models and API keys"), SlidersIcon, () => openModels()] : null,
      [t("Connectors"), ConnectorIcon, () => actions.openConnectors()],
      [t("Automation tasks"), ClockIcon, () => actions.selectPanel("schedules")],
      [t("Settings"), GearIcon, () => actions.openSettings("general")]
    ].filter(Boolean),
    typeof actions.setSurface === "function" ? [[t("Classic Agent mode"), SwitchIcon, () => actions.setSurface("agent")]] : null
  ].filter(Boolean);
  if (signedIn) groups.push([[accountT("signOut"), SignOutIcon, askSignOut, void 0, true]]);
  else if (signedOut) groups.push([[t("Sign in to DeepSeek"), SignInIcon, () => actions.signIn()]]);
  return (0, import_react34.createElement)(
    import_react34.Fragment,
    null,
    (0, import_react34.createElement)(
      "button",
      { ref: button, type: "button", className: "bt-account", "aria-label": t("Account"), "aria-haspopup": "menu", "aria-expanded": open, onClick: toggle },
      (0, import_react34.createElement)("span", { className: "bt-you", "aria-hidden": true }, (0, import_react34.createElement)(GearIcon))
    ),
    open && box ? (0, import_react_dom5.createPortal)((0, import_react34.createElement)(
      "div",
      { ref: menuRef, className: "bt-menu bt-menu-up bt-account-menu", role: "menu", "aria-label": t("Account"), style: box },
      confirm !== null ? (0, import_react34.createElement)(
        "div",
        { className: "bt-confirm", role: "alertdialog", "aria-label": accountT("signOut") },
        (0, import_react34.createElement)("p", { className: "bt-confirm-text" }, accountT(confirm === "running" ? "signOutRunningDescription" : confirm === "unknown" ? "signOutUnknownDescription" : "signOutDescription")),
        signOutError !== "" ? (0, import_react34.createElement)("p", { className: "bt-confirm-error", role: "alert" }, signOutError) : null,
        (0, import_react34.createElement)(
          "div",
          { className: "bt-confirm-row" },
          (0, import_react34.createElement)("button", { type: "button", className: "bt-soft bt-soft-sm", onClick: cancelSignOut }, t("Cancel")),
          (0, import_react34.createElement)("button", { type: "button", className: "bt-confirm-go", disabled: busy, onClick: () => {
            void runSignOut();
          } }, accountT("signOut"))
        )
      ) : groups.map((group, index) => (0, import_react34.createElement)(
        import_react34.Fragment,
        { key: index },
        index > 0 ? (0, import_react34.createElement)("div", { className: "bt-menu-sep", role: "separator" }) : null,
        group.map(([label, Icon, run2, hint, stay]) => (0, import_react34.createElement)("button", {
          key: label,
          type: "button",
          role: "menuitem",
          onClick: () => {
            if (stay !== true) setOpen(false);
            void Promise.resolve(run2()).catch((error) => actions.reportError(error, "menu"));
          }
        }, (0, import_react34.createElement)(Icon), (0, import_react34.createElement)("span", { className: "bt-menu-label" }, label), hint ? (0, import_react34.createElement)("span", { className: "bt-menu-hint" }, hint) : null))
      ))
    ), document.body) : null
  );
}
var readyReported = false;
function useReportReady(drawn, roster) {
  (0, import_react34.useEffect)(() => {
    if (!drawn || readyReported) return;
    readyReported = true;
    void Promise.resolve().then(() => {
      const app = globalThis.dsBotApp;
      if (typeof app?.ready !== "function") return void 0;
      let place;
      try {
        place = mainAvatarPlace(roster);
      } catch {
        place = void 0;
      }
      if (place === void 0) return app.ready();
      const mainId = roster.mainBotId;
      app.onHandoff?.((from) => {
        try {
          glideOnto(mainMarkOf(mainId), from);
        } catch (error) {
          quietly("handoff")(error);
        }
      });
      return app.ready(place);
    }).catch(quietly("app ready"));
  }, [drawn]);
}
function mainMarkOf(id) {
  if (typeof document === "undefined") return null;
  const key = typeof CSS !== "undefined" && CSS.escape ? CSS.escape(id) : id;
  return document.querySelector(`.bt-side [data-bot-id="${key}"] .bt-mark`);
}
function mainAvatarPlace(roster) {
  const main = roster?.byId?.[roster.mainBotId];
  if (main === void 0 || main.avatar?.image || typeof document === "undefined") return void 0;
  const look = lookOf(main);
  if (look.shape !== MAIN_LOOK.shape || look.color !== MAIN_LOOK.color) return void 0;
  const mark2 = mainMarkOf(main.id);
  if (!mark2 || mark2.checkVisibility?.({ visibilityProperty: true }) === false) return void 0;
  const box = restingBox(mark2);
  const view = document.documentElement;
  return { x: box.left, y: box.top, width: box.width, height: box.height, viewportWidth: globalThis.innerWidth ?? view.clientWidth, viewportHeight: globalThis.innerHeight ?? view.clientHeight };
}
function restingBox(mark2) {
  const box = mark2.getBoundingClientRect();
  const column = mark2.closest?.(".bt-leftcol");
  if (!column) return box;
  const now = column.getBoundingClientRect();
  const dx = column.offsetLeft - now.left;
  const dy = column.offsetTop - now.top;
  return { left: box.left + dx, top: box.top + dy, width: box.width, height: box.height };
}
var GLIDE_MS = 460;
function glideOnto(mark2, from) {
  if (!mark2 || reducedMotion()) return;
  const box = restingBox(mark2);
  if (!box.width) return;
  const outer = document.createElement("div");
  const inner = document.createElement("div");
  const copy2 = mark2.cloneNode(true);
  copy2.removeAttribute("data-live");
  Object.assign(outer.style, { position: "fixed", left: `${box.left}px`, top: `${box.top}px`, width: `${box.width}px`, height: `${box.height}px`, zIndex: "2147483647", pointerEvents: "none" });
  Object.assign(inner.style, { width: "100%", height: "100%", transformOrigin: "0 0" });
  Object.assign(copy2.style, { width: "100%", height: "100%" });
  copy2.style.setProperty("--bt-ink-deepseek", getComputedStyle(mark2).getPropertyValue("--bt-ink-deepseek"));
  inner.append(copy2);
  outer.append(inner);
  outer.setAttribute("aria-hidden", "true");
  document.body.append(outer);
  mark2.style.opacity = "0";
  const timing = { delay: Math.max(0, Number(from.hold) || 0), duration: GLIDE_MS, fill: "both" };
  outer.animate([{ transform: `translateX(${from.x - box.left}px)` }, { transform: "none" }], { ...timing, easing: "cubic-bezier(.45,0,.25,1)" });
  const glide = inner.animate([{ transform: `translateY(${from.y - box.top}px) scale(${from.size / box.width})` }, { transform: "none" }], { ...timing, easing: "cubic-bezier(.2,.65,.3,1)" });
  let landed = false;
  const land = () => {
    if (landed) return;
    landed = true;
    outer.remove();
    mark2.style.opacity = "";
    mark2.animate([{ transform: "scale(1.08, .92)" }, { transform: "none" }], { duration: SPRING_POP.duration, easing: SPRING_POP.easing });
  };
  glide.finished.then(land, land);
  setTimeout(land, timing.delay + GLIDE_MS + 500);
}
function useLandOnMainBot(roster, useSessions, actions) {
  const mainView = useSessions((list) => {
    const row = Object.values(list.byId).find((session) => (session?.retainedBy?.mainView ?? 0) > 0);
    return row ? `${row.id}|${row.blank ? 1 : 0}` : "";
  });
  const lastBot = (0, import_react34.useRef)(null);
  (0, import_react34.useEffect)(() => {
    if (!roster.ready || !roster.mainBotId) return void 0;
    const [id, blank3] = mainView.split("|");
    const bot = id === "" ? void 0 : roster.byId[id];
    if (bot !== void 0) {
      lastBot.current = { botId: bot.id, sessionId: id };
      if (currentPart(bot) !== id) actions.landOn(bot.id);
      return void 0;
    }
    const room2 = id === "" ? void 0 : roster.roomsById[id];
    if (room2 !== void 0) {
      lastBot.current = null;
      if ((room2.sessionId ?? room2.id) !== id) actions.openSession(room2.id);
      return void 0;
    }
    if (id !== "" && ((actions.isAgentSession?.(id) ?? roster.agentOf[id] !== void 0) || blank3 !== "1")) {
      lastBot.current = null;
      return void 0;
    }
    const last = lastBot.current;
    const timer = setTimeout(() => actions.landOn(roster.mainBotId, last), last ? 0 : 400);
    return () => clearTimeout(timer);
  }, [mainView, roster]);
}
function PluginsButton({ actions }) {
  if (!actions.hasPlugins?.()) return null;
  return (0, import_react34.createElement)(
    "button",
    { type: "button", className: "bt-account", "aria-label": t("Plugins"), title: t("Plugins"), onClick: () => actions.openPlugins() },
    (0, import_react34.createElement)("span", { className: "bt-you", "aria-hidden": true }, (0, import_react34.createElement)(PlugIcon))
  );
}
function FooterAccount(props) {
  const seated = props.useUi((value) => value.accountSeated === true);
  if (seated) return null;
  return (0, import_react34.createElement)("span", { className: "bt-foot-account" }, (0, import_react34.createElement)(AccountLauncher, { ...props, seat: false }));
}
function BotReturn({ wide, useSurface, useRoster, actions }) {
  const mode = useSurface((value) => value.mode);
  const ready = useRoster((value) => value.ready);
  useReportReady(mode === "agent" && ready);
  if (mode !== "agent") return null;
  const label = t("Back to 马克 Bot");
  return (0, import_react34.createElement)(
    "button",
    { type: "button", className: "bt-return", "aria-label": label, title: label, onClick: () => actions.setSurface("bot") },
    (0, import_react34.createElement)(BotMark, { bot: BRAND_LOOK, size: 20 }),
    wide ? (0, import_react34.createElement)("span", { className: "bt-return-name" }, label) : null,
    wide ? (0, import_react34.createElement)("span", { className: "bt-return-swap", "aria-hidden": true }, (0, import_react34.createElement)(SwitchIcon)) : null
  );
}
var RETURN_CSS = `
.bt-return{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:36px;padding:0 14px;border:0;border-radius:999px;background:var(--bt-return-fill);color:inherit;font:inherit;font-size:14px;line-height:20px;cursor:pointer;transition:background-color .12s ease}
.bt-return:hover{background:var(--bt-return-fill-hover)}
.bt-return:active{transform:scale(.96)}
.bt-return .bt-mark{display:inline-flex;flex:none;line-height:0}
.bt-return .bt-mark svg{width:100%;height:100%;overflow:visible}
/* Shell styles carry --bt-ink-deepseek and Agent mode withdraws them; pin it here. */
.bt-return .bt-mark{--bt-ink-deepseek:#4D6BFE}
.bt-return-name{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.bt-return-swap{display:inline-flex;flex:none;line-height:0;opacity:.55}
.bt-return-swap svg{width:16px;height:16px}
`;
function BrandMark({ size = 24 }) {
  return (0, import_react34.createElement)("span", { className: "bt-brand-whale" }, (0, import_react34.createElement)(BotMark, { bot: BRAND_LOOK, size }));
}
function BrandName() {
  return (0, import_react34.createElement)("span", { style: { fontWeight: 600, fontSize: 14 } }, t("马克 Bot"));
}
var SIDEBAR_CSS = `
.bt-confirm{width:260px;max-width:72vw;padding:10px 12px 12px;display:flex;flex-direction:column;gap:10px}
.bt-confirm-text{margin:0;font-size:13px;line-height:19px;color:var(--bt-ink-2)}
.bt-confirm-error{margin:0;font-size:12px;line-height:17px;color:var(--bt-danger);overflow-wrap:anywhere}
.bt-confirm-row{display:flex;justify-content:flex-end;gap:8px}
.bt-menu .bt-confirm button{width:auto;min-height:0}
.bt-confirm-go{height:28px;padding:0 14px;border:0;border-radius:999px;background:var(--bt-accent);color:var(--bt-accent-ink);font:inherit;font-size:13px;font-weight:500;cursor:pointer;transition:opacity .12s ease}
.bt-confirm-go:hover:not(:disabled){opacity:.9}
.bt-confirm-go:disabled{opacity:.6;cursor:default}
.bt-side-top .bt-brand{cursor:default;padding-left:6px}
.bt-side-top .bt-brand:hover{background:none}
.bt-brand .bt-mark{flex:none}
.bt-pin{flex:none;display:inline-flex;color:var(--bt-ink-3)}
.bt-rail .bt-row{position:relative}
.bt-rail .bt-pin{position:absolute;top:1px;left:calc(50% + 14px)}
.bt-side .bt-read-only{margin:4px 8px 6px;padding:8px 10px;border-radius:10px;background:var(--bt-hover);font-size:12px;line-height:1.45;text-align:left}
[class*="_footArea"]:has(.bt-foot-account){grid-template-columns:auto minmax(0,1fr) auto;column-gap:6px}
[class*="_footArea"]>[class*="_footerActions"]>div>.bt-foot-account{grid-column:1;order:1;display:inline-flex}
[class*="_footArea"]:has(.bt-foot-account)>[class*="_settingsArea"]{grid-column:3}
[class*="_footArea"]:has(.bt-foot-account)>[class*="_settingsArea"] button[class*="_trigger"] [class*="_label"]{display:none!important}

/* The update cloud springs in when a newer Mark Bot shows up; its arrow drops in a
   loop while the install runs. */
.bt-round.bt-update{position:relative;color:var(--bt-accent,#4D6BFE);animation:bt-update-in ${SPRING_SHAPE.duration}ms ${SPRING_SHAPE.easing}}
.bt-round.bt-update svg{width:17px;height:17px}
.bt-round.bt-update[data-phase=installed]{color:var(--bt-ink-2)}
@keyframes bt-update-in{from{opacity:0;transform:scale(.6);filter:blur(4px)}}
.bt-update[data-phase=installing] .bt-cloud-arrow{animation:bt-cloud-drop 1.1s cubic-bezier(.45,0,.55,1) infinite}
@keyframes bt-cloud-drop{0%{transform:translateY(-3px);opacity:0}35%{opacity:1}70%{transform:translateY(1px);opacity:1}100%{transform:translateY(2px);opacity:0}}
.bt-update-dot{position:absolute;top:6px;right:6px;width:7px;height:7px;border-radius:50%;background:#E5484D;box-shadow:0 0 0 1.5px var(--bt-sidebar)}
.bt-update-pop{position:fixed;z-index:60;width:280px;padding:14px 14px 12px;border-radius:16px;background:var(--bt-glass-bg);-webkit-backdrop-filter:blur(24px) saturate(180%);backdrop-filter:blur(24px) saturate(180%);border:.5px solid var(--bt-glass-rim);box-shadow:var(--bt-glass-shadow);color:var(--bt-ink);box-sizing:border-box;transform-origin:top left;font-family:var(--bt-font);animation:bt-update-pop ${SPRING_SHAPE.duration}ms ${SPRING_SHAPE.easing}}
.bt-update-pop[data-leaving]{animation:bt-pop-out .12s cubic-bezier(.4,0,1,1) forwards;pointer-events:none}
@keyframes bt-update-pop{from{opacity:0;transform:scale(.96);filter:blur(4px)}}
.bt-update-title{font-size:14px;line-height:20px;font-weight:600}
.bt-update-text{margin-top:2px;font-size:12px;line-height:18px;color:var(--bt-ink-2)}
.bt-update-error{margin-top:8px;font-size:12px;line-height:17px;color:var(--bt-danger);overflow-wrap:anywhere;max-height:90px;overflow:auto}
.bt-update-actions{display:flex;align-items:center;justify-content:flex-end;gap:10px;margin-top:12px}
.bt-update-notes{margin-right:auto;font-size:12px;color:var(--bt-ink-2);text-decoration:none}
.bt-update-notes:hover{color:var(--bt-ink);text-decoration:underline}
.bt-update-go{height:30px;padding:0 14px;border:0;border-radius:999px;background:var(--bt-accent,#4D6BFE);color:var(--bt-accent-ink,#fff);font:inherit;font-size:13px;font-weight:500;cursor:pointer;transition:opacity .12s ease,transform .12s ease}
.bt-update-go:hover:not(:disabled){opacity:.9}
.bt-update-go:active:not(:disabled){transform:scale(.96)}
.bt-update-go:disabled{opacity:.6;cursor:default}
.bt-update-dsh:not(:first-child){margin-top:12px;padding-top:12px;border-top:.5px solid var(--bt-line-2)}
@media (prefers-reduced-motion:reduce){.bt-round.bt-update,.bt-update-pop,.bt-update .bt-cloud-arrow{animation:none}}

/* The DSH Agent row and its expanding Session list. The black whale is the
   harness's own mark, so the row reads as "plain dsh" next to the Bot marks. */
.bt-agent-ava{flex:none;width:36px;height:36px;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;background:var(--bt-hover);color:var(--bt-ink)}
.bt-agent-ava.bt-run{animation:bt-agent-pulse 1.4s ease-in-out infinite}
@keyframes bt-agent-pulse{0%,100%{opacity:1}50%{opacity:.55}}
.bt-agent-sub{display:grid;grid-template-rows:0fr;transition:grid-template-rows ${SPRING_SHAPE.duration}ms ${SPRING_SHAPE.easing}}
.bt-agent-sub[data-open]{grid-template-rows:1fr}
.bt-agent-sub-in{overflow:hidden;min-height:0;margin-left:44px}
.bt-agent-sub-row{display:flex;align-items:center;gap:8px;width:100%;padding:5px 10px 5px 8px;border:0;border-radius:8px;background:none;color:var(--bt-ink-2);font:inherit;font-size:13px;line-height:20px;text-align:left;cursor:pointer}
.bt-agent-sub-row:hover{background:var(--bt-hover);color:var(--bt-ink)}
.bt-agent-sub-row[aria-current=page]{background:var(--bt-hover);color:var(--bt-ink);font-weight:500}
/* .bt-agent-sub-in clips for the expand animation and the rows touch its edges, so the ring goes inside. */
.bt-agent-sub-row:focus-visible{outline:2px solid var(--bt-accent);outline-offset:-2px}
.bt-agent-sub-title{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.bt-agent-sub-time{flex:none;font-size:11px;color:var(--bt-ink-3)}
.bt-agent-new{color:var(--bt-ink-3)}
.bt-agent-new svg{width:14px;height:14px;flex:none}
.bt-agent-edit{padding:3px 10px 3px 4px}
.bt-agent-edit input{width:100%;border:0;border-radius:6px;background:var(--bt-hover);color:var(--bt-ink);font:inherit;font-size:13px;line-height:20px;padding:2px 8px;outline:none;box-shadow:inset 0 0 0 .5px var(--bt-line-2)}
.bt-agent-sub[data-open] .bt-agent-sub-row{animation:bt-agent-row-in .24s ease both;animation-delay:calc(var(--i, 0)*30ms)}
@keyframes bt-agent-row-in{from{opacity:0;filter:blur(4px)}to{opacity:1;filter:blur(0)}}
@media (prefers-reduced-motion:reduce){.bt-agent-sub{transition:none}.bt-agent-sub .bt-agent-sub-row{animation:none}}

/* Sidebar sections: collapsible header with a 3D character pile and live status when
   folded, active conversation peek, drag-and-drop highlight, and 88px rail cluster. */
.bt-sec-ungrouped{display:flex;flex-direction:column;gap:3px;border-radius:10px;transition:min-height .14s ease,background-color .14s ease,box-shadow .14s ease}
.bt-sec-ungrouped[data-dragging=true]:empty{min-height:28px;margin-bottom:2px;box-shadow:inset 0 0 0 1px var(--bt-line-2)}
.bt-sec-ungrouped[data-drop=true]{background:color-mix(in srgb,var(--bt-accent) 9%,transparent);box-shadow:inset 0 0 0 1.5px color-mix(in srgb,var(--bt-accent) 65%,transparent)}
.bt-sec{display:flex;flex-direction:column;margin-top:6px;border-radius:12px;transition:background-color .14s ease,box-shadow .14s ease}
.bt-sec[data-drop=true]{background:color-mix(in srgb,var(--bt-accent) 9%,transparent);box-shadow:inset 0 0 0 1.5px color-mix(in srgb,var(--bt-accent) 65%,transparent)}
.bt-sec-head-wrap{position:relative;display:flex;align-items:center}
.bt-sec-head{display:flex;align-items:center;gap:6px;height:30px;padding:0 8px 0 6px;border:0;border-radius:8px;background:transparent;color:var(--bt-ink-2);font-family:var(--bt-font);font-size:12px;line-height:16px;font-weight:600;cursor:pointer;width:100%;text-align:left;transition:background-color .12s ease,color .12s ease}
.bt-sec-head-wrap:hover .bt-sec-head{background:var(--bt-hover);color:var(--bt-ink)}
.bt-sec-head:focus-visible{outline:2px solid var(--bt-accent);outline-offset:-2px}
.bt-sec-chev{display:inline-flex;align-items:center;justify-content:center;width:14px;height:14px;flex:none;color:var(--bt-ink-3);transition:transform ${SPRING_SHAPE.duration}ms ${SPRING_SHAPE.easing},color .12s ease}
.bt-sec-head-wrap:hover .bt-sec-chev{color:var(--bt-ink-2)}
.bt-sec[data-collapsed=false] .bt-sec-chev{transform:rotate(90deg)}
.bt-sec-chev svg{width:12px;height:12px}
.bt-sec-dot{width:6px;height:6px;border-radius:50%;corner-shape:round;flex:none}
.bt-sec-title{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;flex:0 1 auto}
.bt-sec-count{font-size:11px;line-height:16px;font-weight:500;color:var(--bt-ink-3);font-variant-numeric:tabular-nums;flex:none}
.bt-sec-head-wrap:hover .bt-sec-count-hide{display:none}
.bt-sec-tail{margin-left:auto;display:inline-flex;align-items:center;gap:6px;flex:none}
.bt-sec-head-wrap:hover .bt-sec-tail{padding-right:44px}
.bt-sec-pile{display:inline-flex;align-items:center;animation:bt-sec-pile-in ${SPRING_POP.duration}ms ${SPRING_POP.easing}}
@keyframes bt-sec-pile-in{from{opacity:0;transform:translateX(6px) scale(.82)}to{opacity:1;transform:none}}
.bt-sec-pile-item{display:inline-flex;border-radius:50%;corner-shape:round;background:var(--bt-sidebar);box-shadow:0 0 0 1.5px var(--bt-sidebar)}
.bt-sec-pile-item+.bt-sec-pile-item{margin-left:-5px}
.bt-sec-pile-more{font-size:11px;line-height:16px;font-weight:600;color:var(--bt-ink-3);margin-left:3px;font-variant-numeric:tabular-nums}
.bt-sec-status{width:8px;height:8px;border-radius:50%;corner-shape:round;flex:none}
.bt-sec-status[data-kind=working]{background:var(--bt-green);box-shadow:0 0 0 2px color-mix(in srgb,var(--bt-green) 22%,transparent)}
.bt-sec-status[data-kind=alert]{width:12px;height:12px;background:var(--bt-accent);color:var(--bt-accent-ink);font-size:8.5px;line-height:12px;font-weight:600;display:inline-flex;align-items:center;justify-content:center}
.bt-sec-status[data-kind=unread]{background:var(--bt-accent)}
.bt-sec-acts{position:absolute;right:4px;top:50%;transform:translateY(-50%);display:none;align-items:center;gap:2px}
.bt-sec-head-wrap:hover .bt-sec-acts,.bt-sec-acts:focus-within{display:inline-flex}
.bt-sec-act{display:inline-flex;align-items:center;justify-content:center;width:22px;height:22px;padding:0;border:0;border-radius:6px;background:transparent;color:var(--bt-ink-3);cursor:pointer;transition:background-color .12s ease,color .12s ease,transform ${SPRING_TAP.duration}ms ${SPRING_TAP.easing}}
.bt-sec-act:hover{background:var(--bt-active);color:var(--bt-ink)}
.bt-sec-act:active{transform:scale(.9)}
.bt-sec-act:focus-visible{outline:2px solid var(--bt-accent);outline-offset:-2px}
.bt-sec-act svg{width:13px;height:13px}
.bt-sec-edit{display:flex;align-items:center;height:30px;padding:0 4px}
.bt-sec-edit input{width:100%;height:24px;padding:0 8px;border:0;border-radius:6px;background:var(--bt-card);color:var(--bt-ink);font:inherit;font-size:12px;line-height:16px;font-weight:600;outline:none;box-shadow:inset 0 0 0 1.5px var(--bt-accent)}
.bt-sec-body{display:grid;grid-template-rows:1fr;transition:grid-template-rows ${SPRING_SHAPE.duration}ms ${SPRING_SHAPE.easing}}
.bt-sec[data-collapsed=true] .bt-sec-body{grid-template-rows:0fr}
.bt-sec-body-in{overflow:hidden;min-height:0;display:flex;flex-direction:column;gap:3px;position:relative}
.bt-sec[data-collapsed=false] .bt-sec-body-in{padding-top:2px}
.bt-sec[data-collapsed=false]:hover .bt-sec-body-in::before{content:'';position:absolute;left:10px;top:6px;bottom:6px;width:1.5px;border-radius:999px;background:var(--bt-line-2);opacity:.55;pointer-events:none}
.bt-sec-peek{margin-top:2px}
.bt-rail-sec{display:flex;flex-direction:column;align-items:center;gap:4px;width:100%}
.bt-rail-sec-div{display:flex;align-items:center;justify-content:center;width:100%;padding:5px 0 2px;cursor:pointer}
.bt-rail-sec-pill{width:22px;height:3px;border-radius:999px;background:var(--bt-line-2);transition:width .14s ease,background-color .14s ease}
.bt-rail-sec-div:hover .bt-rail-sec-pill{width:30px;background:var(--bt-ink-3)}
.bt-rail-folder{position:relative;display:flex;align-items:center;justify-content:center;width:56px;height:56px;padding:0;border:0;border-radius:16px;background:color-mix(in srgb,var(--bt-ink) 5%,transparent);color:var(--bt-ink-2);box-shadow:inset 0 0 0 .5px var(--bt-line-2);cursor:pointer;transition:background-color .12s ease,transform ${SPRING_TAP.duration}ms ${SPRING_TAP.easing}}
.bt-rail-folder:hover{background:var(--bt-hover);color:var(--bt-ink)}
.bt-rail-folder:active{transform:scale(.95)}
.bt-rail-folder:focus-visible{outline:2px solid var(--bt-accent);outline-offset:-2px}
.bt-rail-folder[aria-current=page]{background:var(--bt-active);box-shadow:inset 0 0 0 1.5px var(--bt-accent)}
.bt-menu-sub-head{padding:4px 8px 2px;font-size:11px;line-height:16px;font-weight:600;color:var(--bt-ink-3);user-select:none}
.bt-menu-label{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;flex:1;text-align:left}
.bt-menu-hint{margin-left:auto;font-size:11px;line-height:16px;color:var(--bt-ink-3);flex:none}
.bt-menu-check{margin-left:auto;color:var(--bt-accent);display:inline-flex;flex:none}
.bt-menu-colors{display:flex;align-items:center;gap:6px;padding:4px 8px 6px}
.bt-menu-color-dot{width:16px;height:16px;border-radius:50%;corner-shape:round;border:0;padding:0;cursor:pointer;box-shadow:inset 0 0 0 1px var(--bt-line-2)}
.bt-menu-color-dot[aria-pressed=true]{outline:2px solid var(--bt-ink);outline-offset:1.5px}
.bt-menu-color-dot:focus-visible{outline:2px solid var(--bt-accent);outline-offset:2px}
.bt-sec-add-menu{max-width:260px}
.bt-sec-add-list{display:flex;flex-direction:column;gap:2px;max-height:240px;overflow-y:auto}
@media (prefers-reduced-motion:reduce){.bt-sec-body,.bt-sec-chev,.bt-sec-act,.bt-rail-folder{transition:none}.bt-sec-pile{animation:none}}
`;

