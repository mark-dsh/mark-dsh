// src/client/header.js
var import_react51 = require("react");
var import_react_dom8 = require("react-dom");
var GoArrow = () => (0, import_react51.createElement)("svg", { width: 14, height: 14, viewBox: "-12 -12 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2.2, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true }, (0, import_react51.createElement)("path", { d: "M-7 0H7M2 -5L7 0L2 5" }));
var MEMORY_NOTICE_MS = 3200;
var noNews = (select) => select({});
function useMemoryNotice(ids, useMemoryNews) {
  const seen = useMemoryNews((map) => Math.max(0, ...ids.map((id) => map?.[id]?.seen ?? 0)));
  const [shown, setShown] = (0, import_react51.useState)(false);
  (0, import_react51.useEffect)(() => {
    const left = seen + MEMORY_NOTICE_MS - Date.now();
    setShown(seen > 0 && left > 0);
    if (seen === 0 || left <= 0) return void 0;
    const timer = setTimeout(() => setShown(false), left);
    return () => clearTimeout(timer);
  }, [seen]);
  return shown;
}
function MemoryNotice({ shown }) {
  const inner = (0, import_react51.useRef)(null);
  const [width, setWidth] = (0, import_react51.useState)(0);
  const label = t("Memory updated");
  (0, import_react51.useLayoutEffect)(() => {
    if (shown) setWidth(inner.current?.scrollWidth ?? 0);
  }, [label, shown]);
  return (0, import_react51.createElement)(
    "span",
    { className: "bt-pill-mem", "aria-hidden": true, style: { "--bt-mem-w": `${width}px` } },
    (0, import_react51.createElement)("span", { className: "bt-pill-mem-in", ref: inner }, (0, import_react51.createElement)("span", { className: "bt-pill-mem-ico" }, (0, import_react51.createElement)(MemoryIcon)), label)
  );
}
function HeaderPill({ sessionId, useRoster, useSessions, useSessionStatus, useSession, useActivity, useMemoryNews, useTurnClock, useUi, useLive, useWork, useStore, useConversationViews, selectView, actions }) {
  const roster = useRoster((value) => value);
  const selectedView = useStore?.((state) => state.view);
  const away = useConversationViews?.((views) => views.some((view2) => view2.id === selectedView && view2.id !== "chat")) === true && typeof selectView === "function";
  const title = useSessions((list) => list.byId[sessionId]?.displayTitle ?? list.byId[sessionId]?.title ?? "");
  const firstTurns = useSessions((list) => {
    const outline = list.projectionsBySession?.[sessionId]?.values?.turnOutline ?? list.byId[sessionId]?.projectionValues?.turnOutline;
    return Array.isArray(outline) ? outline.slice(0, 8).map((entry) => entry.turn).join(",") : "";
  });
  const hiddenTurns = roster.exchangeTurns?.[sessionId];
  const visit = useUi((state) => state.visits?.[sessionId]);
  const opening = useTurnClock((state) => {
    const first = openingTurn(state[sessionId], firstTurns, hiddenTurns);
    return first && !unseenSince(visit, first.start) ? clockLabel(first.start) : "";
  });
  (0, import_react51.useEffect)(() => {
    if (opening) document.body.style.setProperty("--bt-first-sep", JSON.stringify(opening));
    else document.body.style.removeProperty("--bt-first-sep");
    return () => document.body.style.removeProperty("--bt-first-sep");
  }, [opening]);
  const running = useSessionStatus((map) => map.get(sessionId)?.running === true);
  const owner = roster.byId[sessionId]?.id ?? sessionId;
  const doing = useActivity((map) => map[owner]);
  const bot = roster.byId[sessionId];
  const room2 = roster.roomsById[sessionId];
  const goal = room2?.goal;
  const goalCompose = useUi((state) => room2 !== void 0 && state.goalCompose === room2.id);
  const goalOpen = useUi((state) => room2 !== void 0 && state.goalOpen === room2.id);
  const roomWorkKey = useWork?.((work) => room2 ? JSON.stringify(work.rooms?.[sessionId] ?? []) : "") ?? "[]";
  const roomWork = room2 ? JSON.parse(roomWorkKey || "[]") : [];
  const view = goal ? goalView(goal, { roster, roomWork }) : null;
  const goalShown = room2 !== void 0 && !away && goal !== void 0;
  const detailsOpen = useUi((state) => state.details === sessionId);
  const name = bot?.name ?? room2?.name ?? "";
  const useNews = useMemoryNews ?? noNews;
  const memoryIds = bot ? [bot.id] : room2 ? [room2.id, ...room2.members] : [];
  const notice = useMemoryNotice(memoryIds, useNews);
  const changed = useNews((map) => latestMemoryChange(map, memoryIds));
  (0, import_react51.useEffect)(() => {
    document.body.style.setProperty("--bt-placeholder", JSON.stringify(name ? t("Message {name}", { name }) : t("Message")));
  }, [name, t("Message")]);
  (0, import_react51.useEffect)(() => {
    document.body.style.setProperty("--bt-steer-unread", JSON.stringify(t("Not read yet")));
  }, [t("Not read yet")]);
  (0, import_react51.useEffect)(() => {
    actions.beginVisit(sessionId);
    return () => actions.endVisit(sessionId);
  }, [sessionId]);
  (0, import_react51.useEffect)(() => {
    if (room2) document.body.dataset.btRoom = "";
    else delete document.body.dataset.btRoom;
    return () => {
      delete document.body.dataset.btRoom;
    };
  }, [Boolean(room2)]);
  const memoryNotice = !away && notice && changed !== null && roster.memory !== false;
  const showGoal = room2 !== void 0 && !away && (goal !== void 0 || goalCompose);
  (0, import_react51.useEffect)(() => {
    if (showGoal) document.body.dataset.btGoal = "";
    else delete document.body.dataset.btGoal;
    return () => {
      delete document.body.dataset.btGoal;
    };
  }, [showGoal]);
  const pill = (0, import_react51.createElement)(
    "button",
    {
      type: "button",
      className: "bt-pill",
      "aria-expanded": away ? void 0 : detailsOpen,
      "data-memory": memoryNotice ? "updated" : void 0,
      "aria-label": away ? t("Back to chat") : memoryNotice ? t("Memory updated. Open {name}'s memory", { name: roster.byId[changed]?.name ?? name }) : t("View conversation details"),
      title: away ? name : void 0,
      onClick: () => away ? selectView("chat") : memoryNotice ? actions.openMemory(changed) : actions.toggleDetails(sessionId)
    },
    bot ? (0, import_react51.createElement)(BotAvatar, { bot, size: 24, state: botState(running, doing, roster.questions?.[currentPart(bot)] !== void 0), badge: false }) : room2 ? (0, import_react51.createElement)(RoomAvatar, { room: room2, roster, size: 24 }) : null,
    goalShown ? (0, import_react51.createElement)(
      "span",
      { className: "bt-pill-swap" },
      (0, import_react51.createElement)("span", { className: "bt-pill-goal" }, (0, import_react51.createElement)("span", { className: "bt-pill-ico", "aria-hidden": true }, (0, import_react51.createElement)(GoalIcon)), (0, import_react51.createElement)("span", { className: "bt-pill-title" }, view.title)),
      (0, import_react51.createElement)("span", { className: "bt-pill-name" }, name)
    ) : (0, import_react51.createElement)("span", { className: "bt-pill-name" }, away ? t("Back to chat") : bot?.name ?? room2?.name ?? (title || t("New chat")), !away && bot?.engine ? (0, import_react51.createElement)(AgentBadge, { engine: bot.engine }) : null),
    goalShown && view?.number !== void 0 ? (0, import_react51.createElement)("span", { className: "bt-pill-count" }, `${view.number}/${view.count}`) : null,
    (0, import_react51.createElement)(MemoryNotice, { shown: memoryNotice }),
    (0, import_react51.createElement)("span", { className: "bt-pill-go", "aria-hidden": true }, (0, import_react51.createElement)(GoArrow))
  );
  return (0, import_react51.createElement)(
    "div",
    { className: "bt-head" },
    showGoal ? (0, import_react51.createElement)(GoalIsland, { room: room2, goal, view, open: goalOpen, composing: goalCompose, roomWork, roster, actions, pill }) : pill,
    (0, import_react51.createElement)("span", { className: "bt-sr", role: "status" }, memoryNotice ? t("Memory updated") : ""),
    (0, import_react51.createElement)(NewMessagePills, { key: sessionId, sessionId, useSessions, useUi, useTurnClock }),
    (0, import_react51.createElement)(ActivityIndicator, { key: `activity:${sessionId}`, sessionId, useRoster, useSessionStatus, useSession, useLive, useWork, actions })
  );
}
function useTranscriptView() {
  const [view, setView] = (0, import_react51.useState)(null);
  (0, import_react51.useEffect)(() => {
    let frame = 0;
    let watched = null;
    const observer = new MutationObserver(() => schedule());
    const measure = () => {
      frame = 0;
      const scroller = document.querySelector("[data-conversation-scroll]");
      if (scroller !== watched) {
        observer.disconnect();
        watched = scroller;
        if (scroller) observer.observe(scroller, { childList: true, subtree: true });
      }
      if (!scroller) {
        setView(null);
        return;
      }
      const box = scroller.getBoundingClientRect();
      const headerBottom = document.querySelector('header[class*="_header"]')?.getBoundingClientRect().bottom ?? box.top + 50;
      const sep = scroller.querySelector(".bt-new-sep");
      let divider = null;
      if (sep) {
        const at = sep.getBoundingClientRect();
        divider = at.bottom <= headerBottom ? "above" : at.top >= box.bottom ? "below" : "in-view";
      }
      const composer = parseFloat(getComputedStyle(scroller).getPropertyValue("--dsh-composer-height")) || 152;
      const next = {
        unpinned: scroller.querySelector('[class*="_toBottomSlot"]>button') !== null,
        divider,
        center: Math.round(box.left + box.width / 2),
        top: Math.round(headerBottom + 8),
        bottom: Math.round(viewBottom() - box.bottom + composer + 8)
      };
      setView((prev) => prev && Object.keys(next).every((key) => prev[key] === next[key]) ? prev : next);
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(measure);
    };
    document.addEventListener("scroll", schedule, true);
    window.addEventListener("resize", schedule);
    window.visualViewport?.addEventListener("resize", schedule);
    window.visualViewport?.addEventListener("scroll", schedule);
    schedule();
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      document.removeEventListener("scroll", schedule, true);
      window.removeEventListener("resize", schedule);
      window.visualViewport?.removeEventListener("resize", schedule);
      window.visualViewport?.removeEventListener("scroll", schedule);
    };
  }, []);
  return view;
}
function NewMessagePills({ sessionId, useSessions, useUi, useTurnClock }) {
  const replies = useSessions((list) => {
    const outline = list.projectionsBySession?.[sessionId]?.values?.turnOutline ?? list.byId[sessionId]?.projectionValues?.turnOutline;
    return Array.isArray(outline) ? outline.reduce((count, entry) => count + (entry.response ? 1 : 0), 0) : 0;
  });
  const visit = useUi((state) => state.visits?.[sessionId]);
  const unread = useTurnClock((state) => {
    if (typeof visit?.seen !== "number") return 0;
    let count = 0;
    for (const entry of Object.values(state[sessionId] ?? {})) {
      if (entry.first !== void 0 && entry.first > visit.seen && entry.first <= visit.entered) count += 1;
    }
    return count;
  });
  const view = useTranscriptView();
  const unpinned = view?.unpinned === true;
  const [release, setRelease] = (0, import_react51.useState)({ base: null, dismissed: false });
  const [above, setAbove] = (0, import_react51.useState)({ seen: false, dismissed: false });
  (0, import_react51.useEffect)(() => {
    setRelease({ base: unpinned ? replies : null, dismissed: false });
  }, [unpinned]);
  (0, import_react51.useEffect)(() => {
    if (view?.divider === "in-view") setAbove((state) => state.seen ? state : { ...state, seen: true });
  }, [view?.divider]);
  const fresh = release.base === null ? 0 : replies - release.base;
  const showDown = unpinned && fresh > 0 && !release.dismissed;
  const showUp = view?.divider === "above" && !above.seen && !above.dismissed;
  (0, import_react51.useEffect)(() => {
    const scroller = document.querySelector("[data-conversation-scroll]");
    if (!scroller) return void 0;
    scroller.toggleAttribute("data-bt-news", showDown);
    return () => scroller.removeAttribute("data-bt-news");
  }, [showDown]);
  if (!view || !showDown && !showUp) return null;
  const label = (count) => count === 1 ? t("1 new message") : count > 0 ? t("{count} new messages", { count }) : t("New messages");
  const pill = (direction, count, style, onJump, onDismiss) => (0, import_react51.createElement)(
    "div",
    { className: "bt-news", "data-direction": direction, style },
    (0, import_react51.createElement)(
      "button",
      { type: "button", className: "bt-news-jump", onClick: onJump },
      (0, import_react51.createElement)("span", { className: "bt-news-ico" }, (0, import_react51.createElement)(direction === "up" ? ArrowUpIcon : ArrowDownIcon)),
      label(count)
    ),
    (0, import_react51.createElement)("button", {
      type: "button",
      className: "bt-news-x",
      "aria-label": t("Dismiss new messages"),
      onClick: (event) => {
        event.stopPropagation();
        onDismiss();
      }
    }, (0, import_react51.createElement)(CloseIcon))
  );
  const toLatest = () => {
    const scroller = document.querySelector("[data-conversation-scroll]");
    const back = scroller?.querySelector('[class*="_toBottomSlot"]>button');
    if (back) back.click();
    else scroller?.scrollTo({ top: scroller.scrollHeight, behavior: "smooth" });
  };
  const toDivider = () => document.querySelector("[data-conversation-scroll] .bt-new-sep")?.scrollIntoView({ block: "center", behavior: "smooth" });
  return (0, import_react_dom8.createPortal)(
    (0, import_react51.createElement)(
      import_react51.Fragment,
      null,
      showUp ? pill("up", unread, { left: view.center, top: view.top }, toDivider, () => setAbove((state) => ({ ...state, dismissed: true }))) : null,
      showDown ? pill("down", fresh, { left: view.center, bottom: view.bottom }, toLatest, () => setRelease((state) => ({ ...state, dismissed: true }))) : null
    ),
    document.body
  );
}

