// src/client/memory-panel.js
var import_react25 = require("react");
var POLL_MS2 = 1500;
var MENU_EXIT_MS2 = 120;
var MOVE_MENU_GAP = 12;
var counts = /* @__PURE__ */ new Map();
var countListeners = /* @__PURE__ */ new Set();
function noteCount(id, count) {
  if (counts.get(id) === count) return;
  counts.set(id, count);
  for (const listener of countListeners) listener();
}
function useMenuDismiss(open, menuRef, triggerRef, close) {
  (0, import_react25.useEffect)(() => {
    if (!open) return void 0;
    const onDown = (event) => {
      if (menuRef.current?.contains(event.target) || triggerRef.current?.contains(event.target)) return;
      close();
    };
    const onKey = (event) => {
      if (stepMenuFocus(menuRef.current, event, triggerRef.current)) return;
      if (event.key === "Escape") {
        event.stopPropagation();
        close();
        triggerRef.current?.focus();
      }
    };
    window.addEventListener("mousedown", onDown);
    window.addEventListener("keydown", onKey, true);
    return () => {
      window.removeEventListener("mousedown", onDown);
      window.removeEventListener("keydown", onKey, true);
    };
  }, [open]);
}
function useMemoryCount(id, actions) {
  const [count, setCount] = (0, import_react25.useState)(counts.get(id) ?? null);
  (0, import_react25.useEffect)(() => {
    const listener = () => setCount(counts.get(id) ?? null);
    countListeners.add(listener);
    listener();
    let stop = false;
    actions.memoryView?.(id).then((view) => {
      if (!stop) noteCount(id, view.entries.length);
    }).catch(() => {
    });
    return () => {
      stop = true;
      countListeners.delete(listener);
    };
  }, [id]);
  return count;
}
function MemoryRow({ owner, actions }) {
  const count = useMemoryCount(owner.id, actions);
  const label = count === null ? t("Loading…") : count === 0 ? t("Nothing saved yet") : count === 1 ? t("1 entry") : t("{count} entries", { count });
  return (0, import_react25.createElement)(
    "div",
    null,
    (0, import_react25.createElement)("div", { className: "bt-section-title" }, t("Memory")),
    (0, import_react25.createElement)(
      "button",
      { type: "button", className: "bt-mem-row", "aria-label": t("Manage {name}'s memory", { name: owner.name }), onClick: () => actions.openMemory(owner.id) },
      (0, import_react25.createElement)(MemoryIcon),
      (0, import_react25.createElement)("span", { className: "bt-mem-row-copy" }, label),
      (0, import_react25.createElement)("span", { className: "bt-mem-row-go" }, t("Manage"), (0, import_react25.createElement)(ChevronRightIcon))
    )
  );
}
function ago(at, now) {
  const seconds = Math.max(0, Math.round((now - at) / 1e3));
  if (seconds < 60) return null;
  const format = new Intl.RelativeTimeFormat(dateLocale(), { numeric: "auto" });
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return format.format(-minutes, "minute");
  const hours = Math.round(minutes / 60);
  if (hours < 24) return format.format(-hours, "hour");
  return format.format(-Math.round(hours / 24), "day");
}
function Skeleton({ label }) {
  return (0, import_react25.createElement)(
    "div",
    { className: "bt-mem-skel", "aria-busy": true },
    [0, 1].map((block) => (0, import_react25.createElement)(
      "div",
      { key: block, className: "bt-mem-skel-block" },
      (0, import_react25.createElement)("span", { className: "bt-mem-skel-head" }),
      (0, import_react25.createElement)("span", null),
      (0, import_react25.createElement)("span", null),
      (0, import_react25.createElement)("span", { style: { width: block === 0 ? "62%" : "48%" } })
    )),
    label ? (0, import_react25.createElement)("div", { className: "bt-mem-skel-label" }, label) : null
  );
}
function Summary({ owner, view, regenerate }) {
  if (view.entries.length === 0) {
    return (0, import_react25.createElement)(
      "div",
      { className: "bt-mem-empty" },
      (0, import_react25.createElement)("div", { className: "bt-mem-empty-mark" }, (0, import_react25.createElement)(MemoryIcon)),
      (0, import_react25.createElement)("div", { className: "bt-mem-empty-title" }, owner.group ? t("Nothing is saved for this group yet") : t("{name} has not saved anything yet", { name: owner.name })),
      (0, import_react25.createElement)("div", { className: "bt-mem-empty-text" }, owner.group ? t("A group keeps the decisions, rules, and facts its work needs, for its members to read here. Tell it below, or in the group.") : t("Bots keep lasting preferences, decisions, and what you ask them to remember. Tell {name} below, or in its chat.", { name: owner.name }))
    );
  }
  const failed = view.error && !view.summarizing ? (0, import_react25.createElement)(
    "div",
    { className: "bt-mem-failed", role: "alert" },
    (0, import_react25.createElement)("span", null, view.summary ? t("The summary is out of date: {reason}", { reason: hostText(view.error) }) : t("The summary could not be written: {reason}", { reason: hostText(view.error) })),
    (0, import_react25.createElement)("button", { type: "button", className: "bt-soft bt-soft-sm", onClick: regenerate }, t("Try again"))
  ) : null;
  if (!view.summary) return (0, import_react25.createElement)(import_react25.Fragment, null, failed, failed ? null : (0, import_react25.createElement)(Skeleton, { label: t("Writing the summary…") }));
  return (0, import_react25.createElement)(
    import_react25.Fragment,
    null,
    failed,
    (0, import_react25.createElement)(
      "div",
      { key: view.summary.at, className: "bt-mem-summary", "data-stale": !view.fresh || void 0 },
      summaryBlocks(view.summary.text).map((block, index) => block.kind === "h" ? (0, import_react25.createElement)("h3", { key: index }, block.text) : (0, import_react25.createElement)("p", { key: index }, block.text))
    )
  );
}
var groupEntries = (entries2) => entries2.reduce((groups, entry) => {
  const key = `${entry.scope}:${entry.topic ?? ""}`;
  const group = groups.find((item) => item.key === key);
  if (group) group.entries.push(entry);
  else groups.push({ key, scope: entry.scope, topic: entry.topic, entries: [entry] });
  return groups;
}, []);
function EntryRow({ entry, remove, pin, layer, openMove }) {
  const [confirming, setConfirming] = (0, import_react25.useState)(false);
  const [busy, setBusy] = (0, import_react25.useState)(false);
  (0, import_react25.useEffect)(() => {
    if (!confirming) return void 0;
    const timer = setTimeout(() => setConfirming(false), 3e3);
    return () => clearTimeout(timer);
  }, [confirming]);
  const by = entry.source === "memory panel" ? t("by you") : entry.by ? t("by {name}", { name: entry.by }) : null;
  const until = entry.until ? t(entry.expired ? "ended {day}" : "until {day}", { day: entry.until }) : null;
  const meta = [entry.added, by, until].filter(Boolean).join(" · ");
  const click = async () => {
    if (!confirming) {
      setConfirming(true);
      return;
    }
    setBusy(true);
    if (!await remove(entry)) setBusy(false);
  };
  return (0, import_react25.createElement)(
    "li",
    { className: "bt-mem-entry", "data-busy": busy || void 0 },
    (0, import_react25.createElement)(
      "div",
      { className: "bt-mem-entry-copy" },
      (0, import_react25.createElement)("span", { className: "bt-mem-entry-text" }, entry.text),
      meta ? (0, import_react25.createElement)("span", { className: "bt-mem-entry-meta" }, meta) : null
    ),
    (0, import_react25.createElement)("button", {
      type: "button",
      className: "bt-mem-remove bt-mem-pin",
      "data-on": entry.pinned || void 0,
      disabled: busy,
      "aria-pressed": entry.pinned,
      "aria-label": entry.pinned ? t("Unpin") : t("Pin"),
      title: entry.pinned ? t("Unpin") : t("Pin"),
      onClick: () => pin(entry, !entry.pinned)
    }, (0, import_react25.createElement)(PinIcon)),
    entry.scope === "team" ? (0, import_react25.createElement)("button", {
      type: "button",
      className: "bt-mem-place",
      disabled: busy,
      onClick: () => layer(entry, entry.topic !== null)
    }, entry.topic === null ? t("Only when needed") : t("Every conversation")) : null,
    (0, import_react25.createElement)("button", {
      type: "button",
      className: "bt-mem-remove",
      disabled: busy,
      "aria-haspopup": "menu",
      "aria-label": t("Move to…"),
      title: t("Move to…"),
      onClick: (event) => openMove(entry, event.currentTarget)
    }, (0, import_react25.createElement)(MoveIcon)),
    (0, import_react25.createElement)("button", {
      type: "button",
      className: "bt-mem-remove",
      "data-confirm": confirming || void 0,
      disabled: busy,
      "aria-label": confirming ? t("Click again to remove") : t("Remove from memory"),
      title: confirming ? void 0 : t("Remove from memory"),
      onClick: click
    }, confirming ? t("Remove") : (0, import_react25.createElement)(TrashIcon))
  );
}
function MoveMenu({ menuRef, moving, view, move, leaving }) {
  const { entry, box } = moving;
  const here = view.keys[entry.scope];
  const item = (key, label) => (0, import_react25.createElement)("button", { key, type: "button", role: "menuitem", onClick: () => move(entry, key) }, (0, import_react25.createElement)("span", { className: "bt-menu-label" }, label));
  const list = (kind, head) => {
    const places = view.places.filter((place) => place.kind === kind && place.key !== here);
    return places.length === 0 ? null : (0, import_react25.createElement)(import_react25.Fragment, { key: kind }, (0, import_react25.createElement)("div", { className: "bt-menu-sub-head" }, head), places.map((place) => item(place.key, place.name)));
  };
  return (0, import_react25.createElement)(
    "div",
    { ref: menuRef, className: "bt-menu bt-mem-move", role: "menu", "aria-label": t("Move to…"), style: box, "data-leaving": leaving || void 0 },
    here === "team" ? null : item("team", t("Team memory")),
    list("bot", t("Bots")),
    list("group", t("Group chats"))
  );
}
function TidyNote({ tidy, undo }) {
  const [busy, setBusy] = (0, import_react25.useState)(false);
  const line = t("Tidied: {merged} merged, {moved} moved, {retired} archived", { merged: tidy.merged, moved: tidy.moved, retired: tidy.retired });
  return (0, import_react25.createElement)(
    "details",
    { className: "bt-mem-tidy" },
    (0, import_react25.createElement)(
      "summary",
      null,
      (0, import_react25.createElement)("span", null, line),
      (0, import_react25.createElement)("button", { type: "button", className: "bt-soft bt-soft-sm", disabled: busy, onClick: async (event) => {
        event.preventDefault();
        setBusy(true);
        await undo(tidy);
        setBusy(false);
      } }, t("Undo"))
    ),
    (0, import_react25.createElement)("ul", null, tidy.items.map((item, at) => (0, import_react25.createElement)("li", { key: at }, item.text)))
  );
}
function Entries({ owner, view, remove, pin, layer, openMove, undoTidy }) {
  const groups = groupEntries(view.entries);
  const sections = owner.group ? [{ scope: "group", title: t("Group memory"), hint: t("Only its members read it"), size: view.sizes.group }] : [
    { scope: "own", title: t("{name}'s memory", { name: owner.name }), size: view.sizes.own },
    { scope: "team", title: t("Team memory"), hint: t("Every Bot reads it"), size: view.sizes.team }
  ];
  return (0, import_react25.createElement)(
    "div",
    { className: "bt-mem-entries" },
    view.tidy ? (0, import_react25.createElement)(TidyNote, { tidy: view.tidy, undo: undoTidy }) : null,
    sections.map((section) => (0, import_react25.createElement)(
      "section",
      { key: section.scope, className: "bt-mem-section" },
      (0, import_react25.createElement)(
        "div",
        { className: "bt-mem-section-head" },
        (0, import_react25.createElement)("h3", null, section.title),
        section.hint ? (0, import_react25.createElement)("span", null, section.hint) : null,
        (0, import_react25.createElement)("span", { className: "bt-mem-size", title: t("MEMORY.md, which every conversation reads") }, t("{used} of {limit} characters", { used: section.size.toLocaleString(dateLocale()), limit: view.limits[section.scope].toLocaleString(dateLocale()) }))
      ),
      groups.some((group) => group.scope === section.scope) ? groups.filter((group) => group.scope === section.scope).map((group) => (0, import_react25.createElement)(
        import_react25.Fragment,
        { key: group.key },
        group.topic ? (0, import_react25.createElement)("div", { className: "bt-mem-topic" }, group.topic) : null,
        (0, import_react25.createElement)("ul", { className: "bt-mem-list" }, group.entries.map((entry) => (0, import_react25.createElement)(EntryRow, { key: `${entry.topic ?? ""}:${entry.text}`, entry, remove, pin, layer, openMove })))
      )) : (0, import_react25.createElement)("div", { className: "bt-mem-none" }, t("Nothing saved yet"))
    ))
  );
}
function changeLine(change) {
  const text = change.text.length > 120 ? `${change.text.slice(0, 120)}…` : change.text;
  if (!change.ok) return t("Not changed: {text} ({reason})", { text, reason: hostText(change.error ?? "") });
  if (change.op === "remove") return change.scope === "team" ? t("Removed from team memory: {text}", { text }) : t("Removed: {text}", { text });
  if (change.op === "edit") return t("Updated: {text}", { text });
  return change.scope === "team" ? t("Added to team memory: {text}", { text }) : t("Added: {text}", { text });
}
function historyLine(row) {
  const text = row.text.length > 120 ? `${row.text.slice(0, 120)}…` : row.text;
  if (row.op === "remove") return row.scope === "team" ? t("Removed from team memory: {text}", { text }) : t("Removed: {text}", { text });
  if (row.op === "replace") return t("Updated: {text}", { text });
  return row.scope === "team" ? t("Added to team memory: {text}", { text }) : t("Added: {text}", { text });
}
function HistoryRow({ row, undo, now }) {
  const [confirming, setConfirming] = (0, import_react25.useState)(false);
  const [busy, setBusy] = (0, import_react25.useState)(false);
  (0, import_react25.useEffect)(() => {
    if (!confirming) return void 0;
    const timer = setTimeout(() => setConfirming(false), 3e3);
    return () => clearTimeout(timer);
  }, [confirming]);
  const when3 = ago(Date.parse(row.time), now) ?? t("just now");
  const meta = [when3, row.by === "user" ? t("by you") : t("by {name}", { name: row.by })].join(" · ");
  const click = async () => {
    if (!confirming) {
      setConfirming(true);
      return;
    }
    setBusy(true);
    if (!await undo(row)) setBusy(false);
  };
  return (0, import_react25.createElement)(
    "li",
    { className: "bt-mem-entry", "data-busy": busy || void 0 },
    (0, import_react25.createElement)(
      "div",
      { className: "bt-mem-entry-copy" },
      (0, import_react25.createElement)("span", { className: "bt-mem-entry-text" }, historyLine(row)),
      (0, import_react25.createElement)("span", { className: "bt-mem-entry-meta" }, meta)
    ),
    row.restored ? (0, import_react25.createElement)("span", { className: "bt-mem-undone" }, t("Undone")) : (0, import_react25.createElement)("button", {
      type: "button",
      className: "bt-mem-remove",
      "data-confirm": confirming || void 0,
      disabled: busy,
      "aria-label": confirming ? t("Click again to undo") : t("Undo this change"),
      title: confirming ? void 0 : t("Undo this change"),
      onClick: click
    }, t("Undo"))
  );
}
function History({ owner, actions, undo, now }) {
  const [rows2, setRows] = (0, import_react25.useState)(null);
  const [more, setMore] = (0, import_react25.useState)(null);
  const [paging, setPaging] = (0, import_react25.useState)(false);
  const load = (0, import_react25.useCallback)(async (before) => {
    const page = await actions.memoryHistory(owner.id, before);
    setRows(before === void 0 ? page.rows : [...rows2 ?? [], ...page.rows]);
    setMore(page.more);
  }, [owner.id, rows2]);
  (0, import_react25.useEffect)(() => {
    void load();
  }, [owner.id]);
  const reload = async () => {
    setRows(null);
    setMore(null);
    await load();
  };
  const undoRow = async (row) => await undo(row) ? reload() : false;
  const moreClick = async () => {
    setPaging(true);
    try {
      await load(more);
    } finally {
      setPaging(false);
    }
  };
  if (rows2 === null) return (0, import_react25.createElement)(Skeleton);
  if (rows2.length === 0) return (0, import_react25.createElement)("div", { className: "bt-mem-none" }, t("No changes yet"));
  return (0, import_react25.createElement)(
    "div",
    { className: "bt-mem-entries" },
    (0, import_react25.createElement)("ul", { className: "bt-mem-list" }, rows2.map((row) => (0, import_react25.createElement)(HistoryRow, { key: row.id, row, undo: undoRow, now }))),
    more ? (0, import_react25.createElement)("button", { type: "button", className: "bt-soft bt-soft-sm", disabled: paging, onClick: () => void moreClick() }, t("Load more")) : null
  );
}
function Reply({ answer, dismiss }) {
  return (0, import_react25.createElement)(
    "div",
    { className: "bt-mem-reply", role: "status" },
    (0, import_react25.createElement)(
      "div",
      { className: "bt-mem-reply-head" },
      (0, import_react25.createElement)("span", { className: "bt-mem-reply-asked" }, answer.asked),
      answer.pending ? null : (0, import_react25.createElement)("button", { type: "button", className: "bt-icon-btn", "aria-label": t("Dismiss"), onClick: dismiss }, (0, import_react25.createElement)(CloseIcon))
    ),
    answer.pending ? (0, import_react25.createElement)("div", { className: "bt-mem-reply-text bt-shimmer" }, t("Thinking…")) : answer.error ? (0, import_react25.createElement)("div", { className: "bt-mem-reply-text bt-danger" }, hostText(answer.error)) : (0, import_react25.createElement)(
      import_react25.Fragment,
      null,
      answer.reply ? (0, import_react25.createElement)("div", { className: "bt-mem-reply-text" }, answer.reply) : null,
      answer.changes.length > 0 ? (0, import_react25.createElement)("ul", { className: "bt-mem-changes" }, answer.changes.map((change, index) => (0, import_react25.createElement)(
        "li",
        { key: index, "data-ok": change.ok || void 0 },
        change.ok ? (0, import_react25.createElement)(CheckIcon) : (0, import_react25.createElement)(CloseIcon),
        (0, import_react25.createElement)("span", null, changeLine(change))
      ))) : null
    )
  );
}
function useMemoryView(id, actions) {
  const [view, setView] = (0, import_react25.useState)(null);
  const [error, setError] = (0, import_react25.useState)("");
  const timer = (0, import_react25.useRef)(0);
  const latest = (0, import_react25.useRef)(0);
  const alive = (0, import_react25.useRef)(true);
  const show2 = (0, import_react25.useCallback)((next) => {
    setView(next);
    setError("");
    noteCount(id, next.entries.length);
  }, [id]);
  const load = (0, import_react25.useCallback)(async (flags = {}) => {
    clearTimeout(timer.current);
    const ticket = ++latest.current;
    try {
      const next = await actions.memoryView(id, flags);
      if (!alive.current || ticket !== latest.current) return;
      show2(next);
      if (next.summarizing) timer.current = setTimeout(() => void load({ summarize: flags.summarize || flags.regenerate }), POLL_MS2);
    } catch (failure) {
      if (alive.current && ticket === latest.current) setError(failure?.message ?? String(failure));
    }
  }, [id]);
  (0, import_react25.useEffect)(() => {
    alive.current = true;
    void load({ summarize: true });
    return () => {
      alive.current = false;
      clearTimeout(timer.current);
    };
  }, [id]);
  return { view, error, load, show: show2 };
}
function useNow(every) {
  const [now, setNow] = (0, import_react25.useState)(Date.now());
  (0, import_react25.useEffect)(() => {
    const id = setInterval(() => setNow(Date.now()), every);
    return () => clearInterval(id);
  }, [every]);
  return now;
}
function MemoryDialog({ owner, actions, leaving = false }) {
  const { view, error, load, show: show2 } = useMemoryView(owner.id, actions);
  const [page, setPage] = (0, import_react25.useState)("summary");
  const [menu, setMenu] = (0, import_react25.useState)(false);
  const [menuShown, menuLeaving] = useLinger(menu, MENU_EXIT_MS2);
  const [moving, setMoving] = (0, import_react25.useState)(null);
  const [moveOpen, setMoveOpen] = (0, import_react25.useState)(false);
  const [moveShown, moveLeaving] = useLinger(moveOpen, MENU_EXIT_MS2);
  const moveRef = (0, import_react25.useRef)(null);
  const moveAnchor = (0, import_react25.useRef)(null);
  const [text, setText] = (0, import_react25.useState)("");
  const [answer, setAnswer] = (0, import_react25.useState)(null);
  const menuRef = (0, import_react25.useRef)(null);
  const dotsRef = (0, import_react25.useRef)(null);
  const inputRef = (0, import_react25.useRef)(null);
  const now = useNow(3e4);
  const close = (0, import_react25.useCallback)(() => actions.closeMemory(), []);
  useEscape(close);
  useMenuDismiss(menu, menuRef, dotsRef, () => setMenu(false));
  useMenuDismiss(moveOpen, moveRef, moveAnchor, () => setMoveOpen(false));
  (0, import_react25.useEffect)(() => {
    if (!moveOpen) return void 0;
    const onScroll = (event) => {
      if (!moveRef.current?.contains(event.target)) setMoveOpen(false);
    };
    window.addEventListener("scroll", onScroll, true);
    return () => window.removeEventListener("scroll", onScroll, true);
  }, [moveOpen]);
  const openMove = (entry, button) => {
    if (moveOpen && moveAnchor.current === button) {
      setMoveOpen(false);
      return;
    }
    moveAnchor.current = button;
    const rect = button.getBoundingClientRect();
    const below = window.innerHeight - rect.bottom - MOVE_MENU_GAP;
    const above = rect.top - MOVE_MENU_GAP;
    const right = Math.max(MOVE_MENU_GAP, window.innerWidth - rect.right);
    setMoving({ entry, box: above > below ? { right, bottom: window.innerHeight - rect.top + 4, maxHeight: above } : { right, top: rect.bottom + 4, maxHeight: below } });
    setMoveOpen(true);
  };
  const regenerate = () => {
    setMenu(false);
    setPage("summary");
    void load({ regenerate: true });
  };
  const openEntries = () => {
    setMenu(false);
    setPage("entries");
  };
  const openHistory = () => {
    setMenu(false);
    setPage("history");
  };
  const backToSummary = () => {
    setPage("summary");
    void load({ summarize: true });
  };
  const remove = async (entry) => {
    try {
      show2(await actions.memoryForget(owner.id, entry));
      return true;
    } catch (failure) {
      setAnswer({ asked: entry.text, error: failure?.message ?? String(failure) });
      return false;
    }
  };
  const undoTidy = async (tidy) => {
    try {
      show2(await actions.memoryTidyUndo(owner.id, tidy.scope, tidy.batch));
    } catch (failure) {
      setAnswer({ asked: t("Undo"), error: failure?.message ?? String(failure) });
    }
  };
  const move = async (entry, to) => {
    setMoveOpen(false);
    try {
      show2(await actions.memoryMove(owner.id, entry, to));
    } catch (failure) {
      setAnswer({ asked: entry.text, error: failure?.message ?? String(failure) });
    }
  };
  const layer = async (entry, always) => {
    try {
      show2(await actions.memoryLayer(owner.id, entry, always));
    } catch (failure) {
      setAnswer({ asked: entry.text, error: failure?.message ?? String(failure) });
    }
  };
  const pin = async (entry, on) => {
    try {
      show2(await actions.memoryPin(owner.id, entry, on));
    } catch (failure) {
      setAnswer({ asked: entry.text, error: failure?.message ?? String(failure) });
    }
  };
  const undo = async (row) => {
    try {
      show2(await actions.memoryRestore(owner.id, row.id));
      return true;
    } catch (failure) {
      setAnswer({ asked: row.text, error: failure?.message ?? String(failure) });
      return false;
    }
  };
  const ask = async (event) => {
    event.preventDefault();
    const asked = text.trim();
    if (asked === "" || answer?.pending) return;
    setText("");
    setAnswer({ asked, pending: true });
    try {
      const result = await actions.memoryAsk(owner.id, asked);
      setAnswer({ asked, reply: result.reply, changes: result.changes });
      show2(result.view);
      if (result.changes.some((change) => change.ok)) void load({ summarize: page === "summary" });
    } catch (failure) {
      setAnswer({ asked, error: failure?.message ?? String(failure) });
    }
    inputRef.current?.focus();
  };
  const count = view?.entries.length ?? 0;
  const when3 = view?.summary ? ago(view.summary.at, now) : null;
  const status = view === null ? "" : page === "entries" ? count === 1 ? t("1 entry") : t("{count} entries", { count }) : view.summarizing && view.summary ? t("Updating…") : view.summary && view.fresh ? when3 ? t("Updated {time}", { time: when3 }) : t("Updated just now") : "";
  const busy = answer?.pending === true;
  return (0, import_react25.createElement)(
    "div",
    { className: "bt-mem-layer", "data-leaving": leaving || void 0 },
    (0, import_react25.createElement)("div", { className: "bt-scrim bt-mem-scrim", onMouseDown: close }),
    (0, import_react25.createElement)(
      "div",
      { className: "bt-mem", role: "dialog", "aria-modal": true, "aria-label": t("{name}'s memory", { name: owner.name }) },
      (0, import_react25.createElement)(
        "div",
        { className: "bt-mem-head" },
        page === "summary" ? null : (0, import_react25.createElement)("button", { type: "button", className: "bt-icon-btn", "aria-label": t("Back to the summary"), onClick: backToSummary }, (0, import_react25.createElement)(ChevronLeftIcon)),
        (0, import_react25.createElement)("h2", null, page === "entries" ? t("All entries") : page === "history" ? t("Change history") : t("Memory summary")),
        (0, import_react25.createElement)("span", { className: "bt-mem-status" }, page === "summary" ? [owner.name, status].filter(Boolean).join(" · ") : page === "entries" ? status : ""),
        (0, import_react25.createElement)("span", { className: "bt-mem-head-gap" }),
        (0, import_react25.createElement)("button", { ref: dotsRef, type: "button", className: "bt-icon-btn", "aria-label": t("Memory options"), "aria-haspopup": "menu", "aria-expanded": menu, onClick: () => setMenu((value) => !value) }, (0, import_react25.createElement)(DotsIcon)),
        (0, import_react25.createElement)("button", { type: "button", className: "bt-icon-btn", "aria-label": t("Close memory"), onClick: close }, (0, import_react25.createElement)(CloseIcon)),
        menuShown ? (0, import_react25.createElement)(
          "div",
          { ref: menuRef, className: "bt-menu bt-mem-menu", role: "menu", "aria-label": t("Memory options"), "data-leaving": menuLeaving || void 0 },
          (0, import_react25.createElement)(
            "button",
            { type: "button", role: "menuitem", onClick: openEntries },
            (0, import_react25.createElement)("span", { className: "bt-menu-label" }, t("All entries")),
            (0, import_react25.createElement)("span", { className: "bt-menu-hint" }, String(count))
          ),
          (0, import_react25.createElement)(
            "button",
            { type: "button", role: "menuitem", onClick: openHistory },
            (0, import_react25.createElement)("span", { className: "bt-menu-label" }, t("Change history"))
          ),
          (0, import_react25.createElement)(
            "button",
            { type: "button", role: "menuitem", disabled: count === 0 || view?.summarizing, onClick: regenerate },
            (0, import_react25.createElement)("span", { className: "bt-menu-label" }, t("Regenerate summary"))
          )
        ) : null
      ),
      (0, import_react25.createElement)(
        "div",
        { className: "bt-mem-body" },
        error ? (0, import_react25.createElement)("div", { className: "bt-error", role: "alert", style: { padding: 0 } }, hostText(error)) : null,
        view === null ? error ? null : (0, import_react25.createElement)(Skeleton) : page === "entries" ? (0, import_react25.createElement)(Entries, { owner, view, remove, pin, layer, openMove, undoTidy }) : page === "history" ? (0, import_react25.createElement)(History, { owner, actions, undo, now }) : (0, import_react25.createElement)(Summary, { owner, view, regenerate })
      ),
      (0, import_react25.createElement)(
        "div",
        { className: "bt-mem-foot" },
        answer ? (0, import_react25.createElement)(Reply, { answer, dismiss: () => setAnswer(null) }) : null,
        (0, import_react25.createElement)(
          "form",
          { className: "bt-mem-ask", onSubmit: ask },
          (0, import_react25.createElement)("input", {
            ref: inputRef,
            className: "bt-mem-input",
            value: text,
            maxLength: 2e3,
            disabled: view === null,
            placeholder: t("Ask or update"),
            "aria-label": t("Ask about or update {name}'s memory", { name: owner.name }),
            onChange: (event) => setText(event.target.value)
          }),
          (0, import_react25.createElement)(
            "button",
            { type: "submit", className: "bt-mem-send", disabled: busy || text.trim() === "", "aria-label": t("Send") },
            busy ? (0, import_react25.createElement)("span", { className: "bt-mem-spin", "aria-hidden": true }) : (0, import_react25.createElement)(ArrowUpIcon)
          )
        )
      )
    ),
    moveShown && moving !== null && view !== null ? (0, import_react25.createElement)(MoveMenu, { menuRef: moveRef, moving, view, move, leaving: moveLeaving }) : null
  );
}

