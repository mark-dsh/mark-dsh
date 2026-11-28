// src/client/cells.js
var import_react32 = require("react");
var import_react_dom3 = require("react-dom");
var mdLabels3 = () => ({ code: { copyLabel: t("Copy"), copiedLabel: t("Copied") }, footnotes: t("Footnotes") });
function Bubbles({ texts: texts2, roster, selfId, actions, streaming, sessionId, msgKey, useUi, lead, mentions, fold = FOLD_AT, whole, time }) {
  const onClick = (event) => {
    const target = mentionTarget(event);
    if (target === null) return;
    event.preventDefault();
    event.stopPropagation();
    actions.openSession(target);
  };
  const reactions = useUi ? useUi((state) => msgKey ? state.reactions?.[msgKey] ?? null : null) : null;
  return (0, import_react32.createElement)(
    "div",
    { className: "bt-astack", "data-lead": lead ? "" : void 0, onClickCapture: onClick },
    texts2.map((text, index) => {
      const last = index === texts2.length - 1;
      return (0, import_react32.createElement)(Bubble, {
        key: index,
        text,
        index,
        roster,
        selfId,
        actions,
        sessionId,
        msgKey,
        mentions,
        fold,
        picked: msgKey ? reactions?.[index] ?? [] : [],
        live: streaming && last,
        lead: lead && last ? lead : null,
        whole: last ? whole : void 0
      });
    }),
    Number.isFinite(time) ? (0, import_react32.createElement)("div", { className: "bt-utime", title: clockLabel(time) }, messageClock(time)) : null
  );
}
function FoldCodeCopy({ code, actions }) {
  const [copied, setCopied] = (0, import_react32.useState)(false);
  const copy2 = async () => {
    try {
      if (typeof code === "function" && typeof ClipboardItem !== "undefined" && navigator.clipboard?.write) {
        const text = Promise.resolve().then(code).then((value) => new Blob([value], { type: "text/plain" }));
        await navigator.clipboard.write([new ClipboardItem({ "text/plain": text })]);
      } else {
        const text = typeof code === "function" ? await code() : code;
        if (!await (0, import_dsh_client_ui_primitives.writeClipboard)(text)) throw new Error("Could not copy the code block");
      }
      setCopied(true);
      setTimeout(() => setCopied(false), 1e3);
    } catch (error) {
      actions?.reportError?.(error, "copy");
    }
  };
  return (0, import_react32.createElement)("button", { type: "button", className: "bt-tool bt-fold-copy", "aria-label": copied ? t("Copied") : t("Copy"), title: copied ? t("Copied") : t("Copy"), onClick: copy2 }, copied ? (0, import_react32.createElement)(CheckIcon) : (0, import_react32.createElement)(CopyIcon));
}
var foldArea = (body, code, codeHead, actions) => code === void 0 ? body : (0, import_react32.createElement)(
  "div",
  { className: "bt-fold-code" },
  body,
  (0, import_react32.createElement)("pre", { className: "bt-fold-pre" }, (0, import_react32.createElement)("code", null, codeHead)),
  (0, import_react32.createElement)(FoldCodeCopy, { code, actions })
);
function Bubble({ text, index, roster, selfId, actions, sessionId, msgKey, mentions, fold, picked, live, lead, whole }) {
  const { shown, folded, control, code, codeHead } = useFold(text, { limit: fold, whole, live });
  const key = msgKey ? `${msgKey}:${index}` : void 0;
  const body = shown === "" ? null : (0, import_react32.createElement)(import_dsh_client_ui_primitives.MarkdownText, { text: linkMentions(shown, roster.bots, selfId), streaming: live, labels: mdLabels3(), variant: "compact", fileMentions: mentions });
  const row = (0, import_react32.useRef)(null);
  const [toolsOpen, setToolsOpen] = (0, import_react32.useState)(false);
  useDismiss(toolsOpen, () => setToolsOpen(false), [row]);
  const tapTools = (event) => {
    if (!noHover() || event.target instanceof Element && event.target.closest("a,button,input,textarea,select,pre,code,[role=button],[role=link]")) return;
    setToolsOpen((value) => !value);
  };
  const area = foldArea(body, code, codeHead, actions);
  return (0, import_react32.createElement)(
    "div",
    { ref: row, className: "bt-msg", onClick: tapTools },
    (0, import_react32.createElement)(
      "div",
      { className: "bt-msg-line" },
      lead,
      (0, import_react32.createElement)(
        "div",
        { className: "bt-bubble", "data-folded": folded || void 0 },
        control ? (0, import_react32.createElement)("div", { className: "bt-fold-body" }, area) : area,
        control
      ),
      live ? null : (0, import_react32.createElement)(MessageTools, { text: folded ? text : shown, name: roster.byId[selfId]?.name ?? t("Bot"), sessionId, react: key ? (emoji) => actions.toggleReaction(msgKey, index, emoji) : void 0, actions, open: toolsOpen })
    ),
    picked.length ? (0, import_react32.createElement)("div", { className: "bt-reacts" }, picked.map((emoji) => (0, import_react32.createElement)("button", {
      key: emoji,
      type: "button",
      className: "bt-react",
      "aria-label": t("Remove reaction {emoji}", { emoji }),
      onClick: () => actions.toggleReaction(msgKey, index, emoji)
    }, emoji))) : null
  );
}
var REACTIONS = ["👍", "❤️", "😂", "😮", "😢", "🙏"];
var STRIP_HALF = (REACTIONS.length * 34 + 10) / 2 + 8;
function useDismiss(open, close, refs) {
  (0, import_react32.useEffect)(() => {
    if (!open) return void 0;
    const onDown = (event) => {
      if (refs.some((ref) => ref.current?.contains(event.target))) return;
      close();
    };
    const onKey = (event) => {
      if (event.key === "Escape") {
        event.stopPropagation();
        close();
      }
    };
    window.addEventListener("mousedown", onDown);
    window.addEventListener("touchstart", onDown);
    window.addEventListener("keydown", onKey, true);
    return () => {
      window.removeEventListener("mousedown", onDown);
      window.removeEventListener("touchstart", onDown);
      window.removeEventListener("keydown", onKey, true);
    };
  }, [open]);
}
function MessageTools({ text, name, sessionId, react, actions, open: tapped }) {
  const [panel, setPanel] = (0, import_react32.useState)(null);
  const [copied, setCopied] = (0, import_react32.useState)(false);
  const tools = (0, import_react32.useRef)(null);
  const pop = (0, import_react32.useRef)(null);
  const tick = useViewport();
  const close = () => setPanel(null);
  useDismiss(panel !== null, close, [tools, pop]);
  const open = (kind, event) => {
    if (panel?.kind === kind) {
      close();
      return;
    }
    setPanel({ kind, node: event.currentTarget });
  };
  const place = (0, import_react32.useMemo)(() => {
    if (!panel) return null;
    const rect = panel.node.getBoundingClientRect();
    const below = rect.bottom + 220 < viewBottom();
    return panel.kind === "react" ? { left: Math.min(Math.max(rect.left + rect.width / 2, STRIP_HALF), window.innerWidth - STRIP_HALF), top: rect.top - 6, "--bt-origin": "bottom center" } : { left: Math.min(rect.left, window.innerWidth - 208), ...below ? { top: rect.bottom + 4 } : { bottom: viewBottom() - rect.top + 4, "--bt-origin": "bottom left" } };
  }, [panel, tick]);
  const copy2 = () => {
    void navigator.clipboard?.writeText(text).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1e3);
    });
  };
  const download2 = () => {
    const url = URL.createObjectURL(new Blob([text], { type: "text/markdown" }));
    const link = Object.assign(document.createElement("a"), { href: url, download: `${name}-message.md` });
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1e3);
  };
  const item = (label, Icon, run2) => (0, import_react32.createElement)("button", { key: label, type: "button", role: "menuitem", onClick: () => {
    close();
    run2();
  } }, (0, import_react32.createElement)(Icon), label);
  return (0, import_react32.createElement)(
    "div",
    { ref: tools, className: "bt-tools", "data-open": panel !== null || tapped || void 0 },
    react ? (0, import_react32.createElement)("button", { type: "button", className: "bt-tool", "aria-label": t("Add reaction"), title: t("Add reaction"), "aria-expanded": panel?.kind === "react", onClick: (event) => open("react", event) }, (0, import_react32.createElement)(SmileIcon)) : null,
    sessionId ? (0, import_react32.createElement)("button", { type: "button", className: "bt-tool", "aria-label": t("Reply"), title: t("Reply"), onClick: () => actions.quote(sessionId, text) }, (0, import_react32.createElement)(ReplyIcon)) : null,
    (0, import_react32.createElement)("button", { type: "button", className: "bt-tool", "aria-label": t("More message actions"), title: t("More"), "aria-haspopup": "menu", "aria-expanded": panel?.kind === "more", onClick: (event) => open("more", event) }, copied ? (0, import_react32.createElement)(CheckIcon) : (0, import_react32.createElement)(DotsIcon)),
    panel?.kind === "react" ? (0, import_react_dom3.createPortal)((0, import_react32.createElement)(
      "div",
      { ref: pop, className: "bt-react-strip", role: "menu", "aria-label": t("Reactions"), style: place },
      REACTIONS.map((emoji) => (0, import_react32.createElement)("button", { key: emoji, type: "button", role: "menuitem", "aria-label": emoji, onClick: () => {
        close();
        react(emoji);
      } }, emoji))
    ), document.body) : null,
    panel?.kind === "more" ? (0, import_react_dom3.createPortal)((0, import_react32.createElement)(
      "div",
      { ref: pop, className: "bt-menu", role: "menu", "aria-label": t("Message actions"), style: place },
      item(t("Copy"), CopyIcon, copy2),
      item(t("Download"), DownloadIcon, download2)
    ), document.body) : null
  );
}
var thinkingTimes = /* @__PURE__ */ new Map();
function useThinkingMs({ sessionId, turn, settledSteps, skip }) {
  const key = `${sessionId}:${turn}:${settledSteps}`;
  const [ms, setMs] = (0, import_react32.useState)(() => thinkingTimes.get(key));
  (0, import_react32.useEffect)(() => {
    if (skip || thinkingTimes.has(key)) {
      setMs(thinkingTimes.get(key));
      return void 0;
    }
    const control = new AbortController();
    call("thinking", { sessionId, turn }, control.signal).then((value) => {
      thinkingTimes.set(key, value?.ms);
      setMs(value?.ms);
    }).catch(() => {
    });
    return () => control.abort();
  }, [key, skip]);
  return ms;
}
var rowViews = /* @__PURE__ */ new Map();
function ThinkingRow({ text, live, at, ms, viewKey }) {
  const box = (0, import_react32.useRef)(null);
  const view = (0, import_react32.useRef)(rowViews.get(viewKey));
  const atEnd = (0, import_react32.useRef)(view.current?.atEnd ?? true);
  const [open, setOpen] = (0, import_react32.useState)(view.current?.open ?? false);
  const [fade, setFade] = (0, import_react32.useState)(void 0);
  const remember = (patch) => {
    if (viewKey !== void 0) rowViews.set(viewKey, { ...rowViews.get(viewKey), ...patch });
  };
  const measure = () => {
    const el = box.current;
    atEnd.current = el.scrollHeight - el.scrollTop - el.clientHeight < 2;
    remember({ atEnd: atEnd.current, top: el.scrollTop });
    const above = el.scrollTop > 0;
    setFade(above && !atEnd.current ? "both" : above ? "top" : !atEnd.current ? "bottom" : void 0);
  };
  const toggle = (event) => {
    const next = event.currentTarget.open;
    if (next) atEnd.current = true;
    remember({ open: next });
    setOpen(next);
  };
  (0, import_react32.useLayoutEffect)(() => {
    if (!open) return;
    const el = box.current;
    const restore = view.current;
    view.current = void 0;
    if (atEnd.current) el.scrollTop = el.scrollHeight;
    else if (restore?.top !== void 0) el.scrollTop = restore.top;
    measure();
  }, [text, open]);
  const title = live ? t("Thinking") : t("Thought it through");
  return (0, import_react32.createElement)(
    "details",
    { className: "bt-think", open, onToggle: toggle },
    (0, import_react32.createElement)(
      "summary",
      null,
      title,
      live && at !== void 0 ? (0, import_react32.createElement)(Elapsed, { at, className: "bt-think-time" }) : null,
      !live && ms !== void 0 ? (0, import_react32.createElement)("span", { className: "bt-think-time" }, `· ${elapsedLabel(Math.max(1e3, ms))}`) : null
    ),
    (0, import_react32.createElement)("div", { ref: box, className: "bt-think-text", role: "region", "aria-label": title, tabIndex: 0, "data-fade": fade, onScroll: measure }, text)
  );
}
function useFileMentions({ node, openFile, fileMentions, useTurnData }) {
  const tail = useTurnData?.("turn-tail");
  const location2 = node.location;
  const turn = location2?.kind === "turn" || location2?.kind === "step" ? location2.turn : void 0;
  const seq = node.data.finalNode?.seq;
  return (0, import_react32.useMemo)(() => {
    if (typeof fileMentions !== "function" || turn?.status !== "closed" || seq === void 0) return void 0;
    return tail?.closing?.finalNode.seq === seq ? fileMentions({ turn, seq, openFile }) : void 0;
  }, [fileMentions, openFile, seq, tail, turn]);
}
function AssistantCell({ node, groupPart, sessionId, openFile, fileMentions, useTurnData, useRoster, useUi, useTurnSteps, useTurnContext, actions }) {
  const roster = useRoster((value) => value);
  const data = node.data;
  const steps = useTurnSteps(String(data.turn));
  const contexts = useTurnContext(String(data.turn));
  const mentions = useFileMentions({ node, openFile, fileMentions, useTurnData });
  const hidden = Boolean(roster.roomsById[sessionId]) || isHiddenTurn(roster, sessionId, data.turn);
  const texts2 = groupPart === "reasoning" ? [] : data.blocks.filter((block) => block.kind === "text" && block.text.trim() !== "").map((block) => block.text);
  const running = data.status === "running";
  const members = steps.length ? steps : [data];
  const shown = thinkingShown(roster.prefs);
  const reasoning = groupPart === "response" || !shown ? "" : turnReasoning(steps, data);
  const thinking = groupPart === "response" || !shown ? void 0 : thinkingStep(members);
  const ms = useThinkingMs({ sessionId, turn: data.turn, settledSteps: members.filter((step) => step.status !== "running").length, skip: hidden || reasoning === "" });
  useLiveNote(actions, sessionId, `text:${node.key ?? data.seq}`, !hidden && running && texts2.length > 0 ? { text: true } : null);
  if (hidden) return (0, import_react32.createElement)(CellEmpty);
  const relays = relayPart(data, groupPart) ? relaysBefore(contexts, steps, data) : [];
  const activity = groupPart === "response" ? [] : stepActivity(data);
  if (texts2.length === 0 && !reasoning && relays.length === 0 && activity.length === 0) return (0, import_react32.createElement)(CellEmpty);
  const selfId = roster.byId[sessionId]?.id ?? sessionId;
  const speaker = layoutOf(roster.prefs) === "flat" ? roster.byId[sessionId] : void 0;
  const head = speaker !== void 0 && opensReply(steps, data, shown) && (reasoning !== "" || texts2.length > 0 && !(groupPart === "response" && shown && turnReasoning(steps, data) !== ""));
  return (0, import_react32.createElement)(
    import_react32.Fragment,
    null,
    relays.map((relay) => {
      const source = relay.source;
      const sender = roster.byId[source.senderSessionId] ?? { id: source.senderSessionId, name: source.senderName ?? t("a Bot"), color: "gray" };
      return (0, import_react32.createElement)(EventLine, {
        key: relay.seq,
        prefix: source.role === "stopped" ? t("Stopped by") : source.role === "reply" ? t("Reply from") : t("Message from"),
        bots: [sender],
        onOpen: () => {
          if (sender.id) actions.openExchange(selfId, sender.id);
        },
        whole: true
      });
    }),
    head ? (0, import_react32.createElement)(SpeakerHead, { bot: speaker, time: data.time }) : null,
    activity.length ? (0, import_react32.createElement)("div", { className: "bt-agent-activity" }, activity.map((line, index) => (0, import_react32.createElement)("div", { key: index, className: "bt-agent-act", title: line }, (0, import_react32.createElement)("span", { className: "bt-agent-act-mark", "aria-hidden": true }), (0, import_react32.createElement)("span", { className: "bt-agent-act-text" }, activityParts(line))))) : null,
    reasoning ? (0, import_react32.createElement)(ThinkingRow, {
      text: reasoning,
      live: thinking !== void 0,
      viewKey: `${sessionId}:${data.turn}`,
      // The live clock counts the settled steps too: backing `at` by the settled
      // time makes one Elapsed show settled + running.
      ...thinking !== void 0 ? { at: typeof thinking.time === "number" ? thinking.time - (ms ?? 0) : void 0 } : { ms }
    }) : null,
    texts2.length ? (0, import_react32.createElement)(Bubbles, { texts: texts2, roster, selfId, actions, streaming: running, sessionId, msgKey: `${sessionId}:${data.turn}:${node.key ?? data.seq ?? ""}`, useUi, mentions, fold: FOLD_HUGE, time: speaker === void 0 ? data.time : void 0 }) : null
  );
}
var activityParts = (line) => line.split("`").map((part, index) => index % 2 === 1 ? (0, import_react32.createElement)("code", { key: index }, part) : part);
function EventLine({ prefix, bots, joiner = t("and"), onOpen, whole = false }) {
  if (whole && bots.length === 1) {
    return (0, import_react32.createElement)(
      "div",
      { className: "bt-event" },
      (0, import_react32.createElement)(
        "button",
        { type: "button", className: "bt-event-whole", title: bots[0].name, onClick: () => onOpen?.(bots[0]) },
        (0, import_react32.createElement)("span", null, prefix),
        (0, import_react32.createElement)(BotMark, { bot: bots[0], size: 16 }),
        (0, import_react32.createElement)("span", { className: "bt-event-name" }, bots[0].name)
      )
    );
  }
  const parts = [];
  parts.push((0, import_react32.createElement)("span", { key: "p" }, prefix));
  bots.forEach((bot, index) => {
    if (index > 0) parts.push((0, import_react32.createElement)("span", { key: `j${index}` }, joiner));
    parts.push((0, import_react32.createElement)(
      "button",
      { key: bot.id ?? index, type: "button", onClick: () => onOpen?.(bot) },
      (0, import_react32.createElement)(BotMark, { bot, size: 16 }),
      bot.name
    ));
  });
  return (0, import_react32.createElement)("div", { className: "bt-event" }, parts);
}
function SpeakerHead({ bot, time }) {
  return (0, import_react32.createElement)(
    "div",
    { className: "bt-group-name" },
    (0, import_react32.createElement)("span", { className: "bt-lead" }, (0, import_react32.createElement)(BotMark, { bot, size: 22 })),
    bot.name,
    Number.isFinite(time) ? (0, import_react32.createElement)("span", { className: "bt-group-time", title: clockLabel(time) }, messageClock(time)) : null
  );
}
var CHAIN_BREAK_SEL = ".bt-group-msg, .bt-umsg, .bt-urow, [data-chat-flow-kind=user], [data-chat-flow-kind=command-input], .bt-q-inline, .bt-event, .bt-time-sep, .bt-new-sep, .bt-part-line, .bt-btw-card, .bt-learn-card";
function syncGroupChains(flow) {
  const items = [...flow.querySelectorAll(CHAIN_BREAK_SEL)];
  for (let i = 0; i < items.length; i += 1) {
    const curr = items[i];
    if (!curr.classList.contains("bt-group-msg")) continue;
    const prev = items[i - 1];
    const next = items[i + 1];
    const botId = curr.dataset.botId;
    const chainPrev = Boolean(botId && prev?.classList.contains("bt-group-msg") && prev.dataset.botId === botId);
    const chainNext = Boolean(botId && next?.classList.contains("bt-group-msg") && next.dataset.botId === botId);
    if (chainPrev) curr.dataset.chainPrev = "";
    else delete curr.dataset.chainPrev;
    if (chainNext) curr.dataset.chainNext = "";
    else delete curr.dataset.chainNext;
    const turn = curr.closest("[data-chat-group-key]");
    if (turn) {
      if (chainPrev) turn.dataset.btChainPrev = "";
      else delete turn.dataset.btChainPrev;
      if (chainNext) turn.dataset.btChainNext = "";
      else delete turn.dataset.btChainNext;
    }
  }
}
var pendingFlows = /* @__PURE__ */ new WeakSet();
function scheduleGroupChains(flow) {
  if (!flow || pendingFlows.has(flow)) return;
  pendingFlows.add(flow);
  queueMicrotask(() => {
    pendingFlows.delete(flow);
    if (flow.isConnected !== false) syncGroupChains(flow);
  });
}
function GroupMessage({ bot, text, texts: texts2 = [text], room: room2, roster, actions, msgKey, useUi, whole, time, duration }) {
  const ref = (0, import_react32.useRef)(null);
  (0, import_react32.useLayoutEffect)(() => {
    const el = ref.current;
    if (!el?.closest) return void 0;
    const flow = el.closest("[data-chat-flow]");
    if (!flow) return void 0;
    scheduleGroupChains(flow);
    return () => scheduleGroupChains(flow);
  }, [bot.id]);
  const lead = (0, import_react32.createElement)(
    "button",
    { type: "button", className: "bt-lead", "aria-label": t("Open {name}'s chat", { name: bot.name }), onClick: () => actions.openSession(bot.id) },
    (0, import_react32.createElement)(BotMark, { bot, size: 22 })
  );
  const flat = layoutOf(roster.prefs) === "flat";
  const took = Number.isFinite(duration) && duration >= 1e3 ? elapsedLabel(duration) : void 0;
  return (0, import_react32.createElement)(
    "div",
    { ref, className: "bt-group-msg", "data-bot-id": bot.id },
    (0, import_react32.createElement)(
      "span",
      { className: "bt-group-name", style: flat ? void 0 : { color: inkText(colorOf(bot)) } },
      flat ? lead : null,
      bot.name,
      room2?.admin === bot.id ? (0, import_react32.createElement)("span", { className: "bt-group-role" }, t("Admin")) : null,
      Number.isFinite(time) ? (0, import_react32.createElement)("span", { className: "bt-group-time", title: clockLabel(time) }, messageClock(time)) : null,
      took ? (0, import_react32.createElement)("span", { className: "bt-group-took", title: t("Ran for {duration}", { duration: took }) }, took) : null
    ),
    (0, import_react32.createElement)(Bubbles, { texts: texts2, roster, selfId: bot.id, actions, sessionId: room2?.id, msgKey, useUi, lead: flat ? null : lead, whole })
  );
}
function GroupEvent({ prefix, room: room2, name, roster, actions }) {
  return (0, import_react32.createElement)(
    "div",
    { className: "bt-event" },
    (0, import_react32.createElement)("span", null, prefix),
    room2 ? (0, import_react32.createElement)("button", { type: "button", onClick: () => actions.openSession(room2.id) }, (0, import_react32.createElement)(RoomAvatar, { room: room2, roster, size: 16 }), room2.name) : name ? (0, import_react32.createElement)("span", null, name) : null
  );
}
var MEMORY_SAVED = /^(Saved to|Updated in|Removed from) /;
var MEMORY_ALREADY = /^Already in /;
var MEMORY_TEAM = /^(team|团队|共享)$/i;
var MEMORY_OWN = /^(own|me|mine|self|yours?|自己|我)$/i;
var MEMORY_GROUP = /^(group|this group|群|本群|群聊)$/i;
function memoryFailure(code) {
  if (!code) return void 0;
  switch (code) {
    case "memory/empty":
      return t("Write something to save");
    case "memory/no-match":
      return t("No saved entry matched");
    case "memory/refused":
    case "memory/denied":
      return t("The memory refused this change");
    // A write that broke, and any failure this interface does not know.
    default:
      return t("The memory could not be changed");
  }
}
function MemoryEvent({ sessionId, scope, tool, result, failed, code, roster, actions, findBot }) {
  const self = roster.byId[sessionId];
  const room2 = roster.roomsById[sessionId];
  const named = String(scope ?? "").trim();
  const team = MEMORY_TEAM.test(named);
  const other = team || named === "" ? void 0 : findBot(named);
  const target = other && other.id !== self?.id ? other : self;
  const panel = team ? self?.id : MEMORY_OWN.test(named) ? self?.id : MEMORY_GROUP.test(named) ? room2?.id : named === "" ? room2?.id ?? self?.id : other?.id;
  if (!failed && MEMORY_ALREADY.test(result)) {
    return (0, import_react32.createElement)(
      "div",
      { className: "bt-event" },
      panel === void 0 ? (0, import_react32.createElement)("span", null, (0, import_react32.createElement)(MemoryIcon), t("Already saved")) : (0, import_react32.createElement)("button", { type: "button", onClick: () => actions.openMemory(panel) }, (0, import_react32.createElement)(MemoryIcon), t("Already saved"))
    );
  }
  if (!failed && MEMORY_SAVED.test(result)) {
    if (!target) return (0, import_react32.createElement)(CellEmpty);
    const label2 = team ? t("Team memory updated") : target === self ? t("Memory updated") : t("Updated {name}'s memory", { name: target.name });
    return (0, import_react32.createElement)(
      "div",
      { className: "bt-event" },
      (0, import_react32.createElement)("button", { type: "button", title: result, onClick: () => actions.openMemory(target.id) }, (0, import_react32.createElement)(MemoryIcon), label2)
    );
  }
  const reason = memoryFailure(code);
  const label = failed ? tool === "forget" ? t("Couldn't remove from memory") : t("Couldn't save to memory") : t("Memory not changed");
  return (0, import_react32.createElement)(
    "div",
    { className: "bt-event bt-event-error", role: "status", title: code },
    (0, import_react32.createElement)("span", null, (0, import_react32.createElement)(MemoryIcon), label),
    reason ? (0, import_react32.createElement)("span", null, ` · ${reason}`) : null,
    panel === void 0 ? null : (0, import_react32.createElement)("button", { type: "button", className: "bt-soft bt-soft-sm", onClick: () => actions.openMemory(panel) }, t("Manage"))
  );
}
function PartLine({ time }) {
  return (0, import_react32.createElement)("div", { className: "bt-part-line", role: "separator" }, Number.isFinite(time) ? (0, import_react32.createElement)("span", null, dayLabel(time)) : null);
}
var scrollParent = (node) => {
  for (let at = node.parentElement; at; at = at.parentElement) {
    if (/(auto|scroll)/.test(getComputedStyle(at).overflowY)) return at;
  }
  return null;
};
function EarlierUser({ row, actions }) {
  const { shown, folded, control, code, codeHead } = useFold(row.text ?? "");
  const body = row.text && shown !== "" ? (0, import_react32.createElement)(import_dsh_client_ui_primitives.MarkdownText, { text: shown, labels: mdLabels3(), variant: "compact" }) : null;
  const area = foldArea(body, code, codeHead, actions);
  return (0, import_react32.createElement)(
    "div",
    { className: "bt-urow" },
    (0, import_react32.createElement)(
      "div",
      { className: "bt-ububble", "data-folded": folded || void 0 },
      control ? (0, import_react32.createElement)("div", { className: "bt-fold-body" }, area) : area,
      control,
      row.images ? (0, import_react32.createElement)("span", { className: "bt-uimages" }, row.images === 1 ? t("1 image") : t("{count} images", { count: row.images })) : null
    ),
    row.via ? (0, import_react32.createElement)("div", { className: "bt-utime" }, (0, import_react32.createElement)(ViaTag, { via: row.via }), Number.isFinite(row.time) ? messageClock(row.time) : null) : null
  );
}
function EarlierParts({ sessionId, roster, actions }) {
  const [view, setView] = (0, import_react32.useState)({ pages: [], cursor: void 0, loading: true, failed: false, startedAt: null });
  const top = (0, import_react32.useRef)(null);
  const busy = (0, import_react32.useRef)(false);
  const generation = (0, import_react32.useRef)(0);
  const restore = (0, import_react32.useRef)(null);
  const load = (cursor) => {
    if (busy.current) return;
    const mine = generation.current;
    const room2 = roster.roomsById[sessionId];
    const owner = roster.byId[sessionId] ?? (room2 === void 0 ? void 0 : { parts: room2.ownParts, sessionId: room2.sessionId });
    const partIndex = partIndexOf(owner, sessionId, cursor);
    busy.current = true;
    setView((current) => ({ ...current, loading: true, failed: false }));
    actions.earlier(sessionId, cursor).then((page) => {
      if (mine !== generation.current) return;
      busy.current = false;
      const scroller = top.current && scrollParent(top.current);
      if (scroller) restore.current = { scroller, fromEnd: scroller.scrollHeight - scroller.scrollTop };
      const incoming = Array.isArray(page.items) ? page.items : [];
      setView((current) => {
        const pages = current.pages.slice();
        const at = pages.findIndex((entry) => entry.partIndex === partIndex);
        const btw = Array.isArray(page.btw) ? page.btw : at >= 0 ? pages[at].btw : [];
        if (at >= 0) pages[at] = { partIndex, items: [...incoming, ...pages[at].items], btw };
        else pages.push({ partIndex, items: incoming, btw });
        pages.sort((a, b) => a.partIndex - b.partIndex);
        return { pages, cursor: page.cursor, loading: false, failed: false, startedAt: page.startedAt ?? current.startedAt };
      });
    }, () => {
      if (mine !== generation.current) return;
      busy.current = false;
      setView((current) => ({ ...current, loading: false, failed: true }));
    });
  };
  const closedEarlier = JSON.stringify((roster.byId[sessionId]?.parts ?? []).map((part) => roster.closedCards?.[part] ?? null));
  (0, import_react32.useEffect)(() => {
    generation.current += 1;
    busy.current = false;
    setView({ pages: [], cursor: void 0, loading: true, failed: false, startedAt: null });
    load(void 0);
    return () => {
      generation.current += 1;
    };
  }, [sessionId, closedEarlier]);
  (0, import_react32.useLayoutEffect)(() => {
    const pending = restore.current;
    restore.current = null;
    if (pending) pending.scroller.scrollTop = pending.scroller.scrollHeight - pending.fromEnd;
  }, [view.pages]);
  (0, import_react32.useEffect)(() => {
    const node = top.current;
    if (!node || view.loading || view.failed || !view.cursor || typeof IntersectionObserver !== "function") return void 0;
    const observer = new IntersectionObserver((entries2) => {
      if (entries2.some((entry) => entry.isIntersecting)) load(view.cursor);
    }, { root: scrollParent(node), rootMargin: "600px 0px 0px 0px" });
    observer.observe(node);
    return () => observer.disconnect();
  }, [view.cursor, view.loading, view.failed]);
  const removeBtw = (cardId) => setView((current) => ({
    ...current,
    pages: current.pages.map((page) => ({ ...page, btw: page.btw.filter((card) => card?.id !== cardId) }))
  }));
  const items = [];
  for (const page of view.pages) items.push(...withBtwRows(page.items, page.btw));
  return (0, import_react32.createElement)(
    "div",
    { className: "bt-earlier", role: "feed", "aria-label": t("Earlier messages"), "aria-busy": view.loading },
    (0, import_react32.createElement)(
      "div",
      { ref: top, className: "bt-earlier-top" },
      view.loading ? (0, import_react32.createElement)(Shimmer, null, t("Loading earlier messages…")) : view.failed ? (0, import_react32.createElement)("button", { type: "button", className: "bt-soft", onClick: () => load(view.cursor) }, t("Couldn’t load earlier messages · Retry")) : view.cursor ? (0, import_react32.createElement)("button", { type: "button", className: "bt-soft", onClick: () => load(view.cursor) }, t("Load earlier")) : null
    ),
    (0, import_react32.createElement)(ChatRows, { items, sessionId, roster, actions, onBtwDelete: removeBtw }),
    (0, import_react32.createElement)(PartLine, { time: view.startedAt })
  );
}
function ChatRows({ items, sessionId, roster, actions, useUi, clock: clock4 = false, onBtwDelete }) {
  const selfId = roster.byId[sessionId]?.id;
  const rows2 = [];
  for (const item of items) {
    const last = rows2.at(-1);
    if (item.kind === "bot" && last?.kind === "bot") {
      last.texts.push(item.text);
      last.end = item.time;
    } else rows2.push(item.kind === "bot" ? { kind: "bot", texts: [item.text], time: item.time, end: item.time } : item);
  }
  let before;
  return rows2.flatMap((row, index) => {
    const key = rows2.length - index;
    const shown = chatRow(row, key, { sessionId, selfId, roster, actions, useUi, onBtwDelete });
    if (row.kind === "divider") {
      before = void 0;
      return [shown];
    }
    const pause = clock4 && Number.isFinite(row.time) && (before === void 0 || row.time - before >= SEPARATOR_GAP_MS);
    if (Number.isFinite(row.end ?? row.time)) before = row.end ?? row.time;
    return pause ? [(0, import_react32.createElement)("div", { key: `${key}:clock`, className: "bt-time-sep", role: "separator" }, clockLabel(row.time)), shown] : [shown];
  });
}
function chatRow(row, key, { sessionId, selfId, roster, actions, useUi, onBtwDelete }) {
  switch (row.kind) {
    case "divider":
      return (0, import_react32.createElement)(PartLine, { key, time: row.time });
    case "user":
      return (0, import_react32.createElement)(EarlierUser, { key, row, actions });
    case "answer":
      return (0, import_react32.createElement)(AnsweredReply, { key, node: { data: row } });
    // A question or view card closed without an answer on it.
    case "closed":
      return row.view === void 0 ? (0, import_react32.createElement)("div", { key, className: "bt-q-inline" }, (0, import_react32.createElement)(SettledQuestion, { question: row.question, closed: row.closed })) : (0, import_react32.createElement)(ClosedView, { key, title: row.title, view: row.view, closed: row.closed });
    // A display-only view replays from the blueprint the host kept on the call.
    case "view":
      return (0, import_react32.createElement)(WidgetCell, { key, sessionId, callId: row.callId, args: { text: (name) => name === "title" ? row.title : void 0, value: (name) => name === "view" ? row.view : void 0 }, done: true, isError: false, roster, actions });
    case "bot": {
      const bubbles = (0, import_react32.createElement)(Bubbles, { key, texts: row.texts, roster, selfId, actions, sessionId: useUi ? sessionId : void 0, msgKey: useUi ? `${sessionId}:${row.time}` : void 0, useUi, fold: FOLD_HUGE });
      const speaker = layoutOf(roster.prefs) === "flat" ? roster.byId[selfId] : void 0;
      return speaker ? (0, import_react32.createElement)(import_react32.Fragment, { key }, (0, import_react32.createElement)(SpeakerHead, { bot: speaker, time: row.time }), bubbles) : bubbles;
    }
    case "btw":
      return (0, import_react32.createElement)(BtwCardView, { key, card: row.card, sessionId, actions, onDeleted: onBtwDelete });
    case "post": {
      const poster = roster.byId[row.botId] ?? { id: row.botId, name: row.name ?? t("a Bot"), color: "gray" };
      return (0, import_react32.createElement)(GroupMessage, {
        key,
        bot: poster,
        text: row.file ? stripLongNote(row.text) : row.text,
        texts: row.texts,
        room: roster.roomsById[sessionId],
        roster,
        actions,
        msgKey: `${sessionId}:post:${row.seq ?? row.time}`,
        time: row.time,
        duration: row.duration,
        whole: row.file ? { length: row.length, load: () => actions.fileText(row.file) } : void 0
      });
    }
    case "relay": {
      const reply = row.reply;
      const speaker = roster.byId[reply.botId] ?? { id: reply.botId, name: reply.name ?? t("a Bot"), color: reply.color ?? "gray" };
      return (0, import_react32.createElement)(RelayEvent, { key, reply, bot: speaker, sessionId, actions });
    }
    case "event": {
      if (row.role === "report") return (0, import_react32.createElement)(GroupEvent, { key, prefix: t("Replies from"), room: roster.roomsById[row.roomId], name: t("a group chat"), roster, actions });
      const other = roster.byId[row.botId] ?? { id: row.botId, name: row.name ?? t("a Bot"), color: "gray" };
      const prefix = { stopped: t("Stopped by"), reply: t("Reply from") }[row.role] ?? t("Message from");
      return (0, import_react32.createElement)(EventLine, { key, prefix, bots: [other], onOpen: () => {
        if (selfId && other.id) actions.openExchange(selfId, other.id);
      }, whole: true });
    }
    default:
      return null;
  }
}
function TriggerCell({ node, sessionId, useRoster, useSessions, useTurnClock, useUi, actions }) {
  const roster = useRoster((value) => value);
  const data = node.data;
  const source = data.source !== null && typeof data.source === "object" ? data.source : {};
  const selfId = roster.byId[sessionId]?.id ?? sessionId;
  const deferred = source.kind === "bot" && source.deferred === true;
  const relayed = isRelayContext(data);
  const turn = node.location?.turn?.turn ?? data.turn;
  (0, import_react32.useLayoutEffect)(() => {
    if (relayed) actions.noteTurnPeer(sessionId, turn, source.senderSessionId);
  }, [relayed, sessionId, turn, source.senderSessionId]);
  const order = useSessions((list) => {
    const outline = list.projectionsBySession?.[sessionId]?.values?.turnOutline ?? list.byId[sessionId]?.projectionValues?.turnOutline;
    return Array.isArray(outline) ? outline.map((entry) => entry.turn).join(",") : "";
  });
  const peers = useTurnClock((state) => {
    if (!relayed) return "";
    const turns = state[sessionId] ?? {};
    return Object.keys(turns).filter((key) => turns[key].peer !== void 0).map((key) => `${key}:${turns[key].peer}`).join(",");
  });
  const visit = useUi((state) => state.visits?.[sessionId]);
  const hiddenTurns = roster.exchangeTurns[sessionId];
  const unreadOpening = useTurnClock((state) => {
    const first = openingTurn(state[sessionId], order, hiddenTurns);
    return first?.turn === turn && unseenSince(visit, first.start) ? clockLabel(first.start) : "";
  });
  const body = triggerBody();
  return unreadOpening ? (0, import_react32.createElement)(import_react32.Fragment, null, (0, import_react32.createElement)("div", { className: "bt-open-new" }, (0, import_react32.createElement)(NewDivider), (0, import_react32.createElement)("div", { className: "bt-time-sep", role: "separator" }, unreadOpening)), body) : body ?? (0, import_react32.createElement)(CellEmpty);
  function triggerBody() {
    if (source.kind === "bot") {
      if (source.handoff === true) return (0, import_react32.createElement)(EarlierParts, { sessionId, roster, actions });
      if (source.role === "kickoff" || source.role === "room" || source.role === "goal") return null;
      if (source.role === "secret" || deferred) return null;
      if (source.role === "update") return (0, import_react32.createElement)("div", { className: "bt-event" }, t("Profile updated"));
      if (source.role === "post") {
        if (source.logged !== void 0) return null;
        if (source.failed !== void 0 || source.resumed === true || source.stopped === true || source.done === true) return null;
        const room2 = roster.roomsById[sessionId];
        const poster = roster.byId[source.senderSessionId] ?? { id: source.senderSessionId, name: source.senderName ?? t("a Bot"), color: "gray" };
        const file = source.length === void 0 ? void 0 : (data.content ?? []).find((block) => block?.type === "file")?.attachment;
        const text = stripHeader(contentText(data.content));
        return (0, import_react32.createElement)(GroupMessage, {
          bot: poster,
          text: file ? stripLongNote(text) : text,
          room: room2,
          roster,
          actions,
          msgKey: `${sessionId}:post:${data.seq ?? node.key}`,
          useUi,
          time: data.time,
          whole: file ? { length: source.length, load: () => actions.fileText(file) } : void 0
        });
      }
      if (source.role === "report") {
        return (0, import_react32.createElement)(GroupEvent, { prefix: t("Replies from"), room: roster.roomsById[source.roomId], name: t("a group chat"), roster, actions });
      }
      if (source.role === "resume" || source.resumed === true) return (0, import_react32.createElement)("div", { className: "bt-event" }, t("Picked up its work after a restart"));
      if (source.role === "retry" || source.retried === true) return (0, import_react32.createElement)("div", { className: "bt-event" }, t("Asked to make the tool call it wrote as text"));
      if (source.role === "continue") return (0, import_react32.createElement)("div", { className: "bt-event" }, t("Went on after the failed turn"));
      const run2 = relayed ? commRunOf(
        order.split(",").filter(Boolean).map(Number),
        Object.fromEntries(peers.split(",").filter(Boolean).map((pair) => [Number(pair.slice(0, pair.indexOf(":"))), pair.slice(pair.indexOf(":") + 1)])),
        turn,
        hiddenTurns
      ) : null;
      if (run2 === "folded") return null;
      const sender = roster.byId[source.senderSessionId] ?? { id: source.senderSessionId, name: source.senderName ?? t("a Bot"), color: "gray" };
      const count = run2?.count ?? (isHiddenTurn(roster, sessionId, turn) ? 2 : 1);
      const bots = [sender];
      for (const peer of (run2?.peerIds ?? []).map((id) => roster.byId[id]).filter(Boolean)) {
        if (!bots.some((bot) => bot.id === peer.id)) bots.push(peer);
      }
      return (0, import_react32.createElement)(EventLine, {
        prefix: source.role === "stopped" ? t("Stopped by") : count > 1 ? t("{count} messages with", { count }) : t("Message from"),
        bots,
        onOpen: (bot) => actions.openExchange(selfId, bot.id),
        whole: true
      });
    }
    if (source.kind === "schedule") {
      const prompts = reminderPrompts(contentText(data.content));
      return (0, import_react32.createElement)("div", { className: "bt-event" }, prompts.length > 0 ? t("Scheduled task: {text}", { text: prompts.join(" · ").slice(0, 80) }) : t("Routine started"));
    }
    if (source.kind === "user-question-reply" || source.kind === "goal") return null;
    return (0, import_react32.createElement)("div", { className: "bt-event" }, contentText(data.content).slice(0, 80) || t("Update"));
  }
}
function NewDivider() {
  return (0, import_react32.createElement)("div", { className: "bt-new-sep", role: "separator", "aria-label": t("New messages") }, (0, import_react32.createElement)("span", null, t("New")));
}
function TurnProcessCell({ node, sessionId, turnProcess, useRoster, useUi, useTurnClock, actions }) {
  const open = turnProcess === void 0 || !turnProcess.foldable || turnProcess.open;
  (0, import_react32.useEffect)(() => {
    if (!open) turnProcess.setOpen(true);
  }, [open, turnProcess]);
  const turn = node?.location?.turn?.turn ?? node?.data?.turn;
  const start = node?.location?.turn?.start?.time;
  const hidden = useRoster((roster) => isHiddenTurn(roster, sessionId, turn));
  (0, import_react32.useEffect)(() => {
    actions.noteTurnTime(sessionId, turn, "first", start);
  }, [sessionId, turn, start]);
  const visit = useUi((state) => state.visits?.[sessionId]);
  const fresh = useTurnClock((state) => {
    const own = state[sessionId]?.[turn];
    return !hidden && typeof visit?.seen === "number" && own?.first !== void 0 && own.first <= visit.seen && own.end !== void 0 && own.end > visit.seen && own.end <= visit.entered;
  });
  return fresh ? (0, import_react32.createElement)(NewDivider) : (0, import_react32.createElement)(CellEmpty);
}
function Nothing() {
  return null;
}
var SEPARATOR_GAP_MS = 30 * 60 * 1e3;
function nextTurnStart(turns, turn) {
  let next;
  for (const key in turns) {
    const candidate = Number(key);
    if (candidate > turn && turns[key].first !== void 0 && (next === void 0 || candidate < next)) next = candidate;
  }
  return next === void 0 ? void 0 : turns[next].first;
}
function openingTurn(turns, firstTurns, hiddenTurns) {
  if (!turns || !firstTurns) return null;
  const start = nextTurnStart(turns, -Infinity);
  if (start === void 0) return null;
  const turn = Number(Object.keys(turns).filter((key) => turns[key].first === start)[0]);
  const listed = firstTurns.split(",").map(Number);
  const earlier = listed.filter((entry) => entry < turn);
  return listed.includes(turn) && earlier.every((entry) => hiddenTurns?.includes(entry)) ? { turn, start } : null;
}
var unseenSince = (visit, time) => typeof visit?.seen === "number" && time > visit.seen && time <= visit.entered;
function TurnTailCell({ turn: location2, sessionId, useTurnClock, useUi, actions }) {
  const turn = location2.turn;
  const time = location2.end.time;
  (0, import_react32.useEffect)(() => {
    actions.noteTurnTime(sessionId, turn, "end", time);
  }, [sessionId, turn, time]);
  const label = useTurnClock((state) => {
    const start = nextTurnStart(state[sessionId] ?? {}, turn);
    return start !== void 0 && start - time >= SEPARATOR_GAP_MS ? clockLabel(start) : "";
  });
  const visit = useUi((state) => state.visits?.[sessionId]);
  const fresh = useTurnClock((state) => {
    if (typeof visit?.seen !== "number" || time > visit.seen) return false;
    const start = nextTurnStart(state[sessionId] ?? {}, turn);
    return start !== void 0 && start > visit.seen && start <= visit.entered;
  });
  if (!label && !fresh) return null;
  return (0, import_react32.createElement)(
    import_react32.Fragment,
    null,
    label ? (0, import_react32.createElement)("div", { className: "bt-time-sep", role: "separator" }, label) : null,
    fresh ? (0, import_react32.createElement)(NewDivider) : null
  );
}
function Shimmer({ children }) {
  return (0, import_react32.createElement)("span", { className: "bt-shimmer" }, children);
}
function Elapsed({ at, className }) {
  const [now, setNow] = (0, import_react32.useState)(Date.now);
  (0, import_react32.useEffect)(() => {
    let timer = 0;
    const tick = () => {
      const time = Date.now();
      setNow(time);
      timer = setTimeout(tick, 1e3 - ((time - at) % 1e3 + 1e3) % 1e3);
    };
    tick();
    return () => clearTimeout(timer);
  }, [at]);
  return (0, import_react32.createElement)("span", { className }, `· ${elapsedLabel(Math.max(1e3, now - at))}`);
}
var PHRASES2 = {
  thinking: ["Thinking about it", "Weighing the options", "Working out a plan", "Sorting out the details"],
  working: ["On it", "Busy with it", "Moving ahead", "Taking care of it", "Making headway"]
};
var TOOL_PHRASES = [
  [/^cua(_driver_native__|$)|^computer_/, "Using the computer"],
  [/web_?search|search_?web/i, "Searching online"],
  [/fetch|browse|browser|web/i, "Reading a page"],
  [/shell|bash|pwsh|powershell|exec|command|terminal/i, "Running shell commands"],
  [/^(read|view|cat)\b|read_/i, "Opening a file"],
  [/grep|glob|list_dir|^ls$|find|search/i, "Looking through files"],
  [/write|edit|patch|apply|replace/i, "Writing changes"],
  [/image|photo|draw/i, "Working on an image"]
];
var GROUP_PHRASES = { create_group: "Creating a group", update_group: "Updating the group", delete_group: "Deleting the group", post_to_group: "Posting in the group" };
function toolActivity(name, arg, findBot, self) {
  switch (name) {
    case "ask_user":
      return null;
    case "request_secret":
      return null;
    case "list_secrets":
      return { label: t("Checking the keys"), state: "searching" };
    case "ask_user_question":
      return { label: t("Waiting for your answer"), state: "alert" };
    case "group_relay":
      return { relay: true, state: "orbit" };
    case "message_bot": {
      const target = findBot(arg("to"));
      return { label: target ? t("Asking {name}", { name: target.name }) : t("Asking another Bot"), state: "sending" };
    }
    case "stop_bot": {
      const target = findBot(arg("bot"));
      return { label: target ? t("Stopping {name}", { name: target.name }) : t("Stopping another Bot"), state: "sending" };
    }
    case "create_bot":
      return { label: t("Creating {name}", { name: arg("name") ?? t("a Bot") }), state: "sending" };
    case "update_bot": {
      const target = findBot(arg("name")) ?? findBot(arg("bot")) ?? (arg("bot") ? void 0 : self);
      return { label: t("Updating {name}", { name: target?.name ?? t("a Bot") }), state: "sending" };
    }
    case "list_bots":
      return { label: t("Checking the team"), state: "searching" };
    case "read_group_chat":
      return { label: t("Reading {name}", { name: arg("group") ?? t("a group chat") }), state: "searching" };
    case "read_own_chat":
      return { label: t("Looking back through the chat"), state: "searching" };
    case "remember":
      return { label: t("Saving to memory"), state: "working" };
    case "forget":
      return { label: t("Updating memory"), state: "working" };
    case "recall":
      return { label: t("Checking memory"), state: "searching" };
    default:
      if (GROUP_PHRASES[name]) return { label: t(GROUP_PHRASES[name]), state: "sending" };
      const phrase = TOOL_PHRASES.find(([pattern]) => pattern.test(name))?.[1];
      return { label: phrase ? t(phrase) : null, state: toolState(name) };
  }
}
function workPhrase(doing) {
  const { tool, said, note, target, switching, folder } = typeof doing === "string" ? { tool: doing } : doing ?? {};
  if (switching) return folder === true ? t("Switching working folder") : t("Moving to a fresh conversation");
  const own = (said || note)?.replace(/[\s.。…]+$/u, "");
  if (own) return own;
  if (!tool) return t("Thinking about it");
  const label = toolActivity(tool, () => void 0, () => void 0)?.label ?? t("On it");
  return target ? `${label} · ${target}` : label;
}
function useLiveNote(actions, sessionId, id, entry) {
  const key = entry ? JSON.stringify(entry) : "";
  (0, import_react32.useEffect)(() => {
    if (!key) return void 0;
    actions.noteLive(sessionId, id, JSON.parse(key));
    return () => actions.noteLive(sessionId, id, null);
  }, [sessionId, id, key]);
}
function RelayEvent({ reply, bot, sessionId, actions }) {
  if (reply.kind === "failed") {
    return (0, import_react32.createElement)(
      "div",
      { className: "bt-event bt-event-error", role: "status", title: [reply.code, reply.status, reply.text].filter(Boolean).join(" · ") },
      t("{name} stopped: {reason}. Switch its model or ask it to go on.", { name: bot.name, reason: failureLabel(reply.code, reply.text) })
    );
  }
  if (reply.kind === "lookup") {
    return (0, import_react32.createElement)(
      "div",
      { className: "bt-event" },
      reply.text ? t("{name} looked up its own chat for “{text}”", { name: bot.name, text: reply.text }) : t("{name} looked up its own chat", { name: bot.name })
    );
  }
  if (reply.kind === "missed") {
    return (0, import_react32.createElement)("div", { className: "bt-event" }, t("{name} didn't answer in time", { name: bot.name }));
  }
  if (reply.kind === "admin-passed") {
    return (0, import_react32.createElement)(
      "div",
      { className: "bt-event" },
      t("{name} did not answer or call anyone; call a member with @Name", { name: bot.name })
    );
  }
  if (reply.kind === "paused") {
    return (0, import_react32.createElement)("div", { className: "bt-event" }, reply.idle ? t("{names} went back and forth {count} times without progress and paused. Write here to go on", { count: reply.count, names: [bot.name, ...reply.names ?? []].join(t(" and ")) }) : t("Paused after {count} Bot relays. Waiting: {names}", { count: reply.count, names: (reply.names ?? []).join(t(" and ")) }));
  }
  if (reply.kind === "resumed") {
    return (0, import_react32.createElement)("div", { className: "bt-event" }, t("{name} was cut off by a restart and picked its work back up", { name: bot.name }));
  }
  if (reply.kind === "cut") {
    return (0, import_react32.createElement)("div", { className: "bt-event" }, t("{name} was cut off by a restart again and stopped", { name: bot.name }));
  }
  if (reply.kind === "approval" || reply.kind === "working") {
    return (0, import_react32.createElement)(
      "div",
      { className: "bt-event" },
      (0, import_react32.createElement)(
        "button",
        { type: "button", className: "bt-event-whole", onClick: () => actions.showDetails(sessionId) },
        (0, import_react32.createElement)(BotMark, { bot, size: 16 }),
        (0, import_react32.createElement)("span", { className: "bt-event-name" }, t(reply.kind === "working" ? "{name} started on it" : "{name} paused for your approval", { name: bot.name }))
      )
    );
  }
  if (reply.kind === "folder") {
    return (0, import_react32.createElement)("div", { className: "bt-event" }, reply.text);
  }
  if (reply.kind === "stopped") {
    return (0, import_react32.createElement)("div", { className: "bt-event" }, t("You stopped {name}'s work", { name: bot.name }));
  }
  if (reply.kind === "done") {
    return (0, import_react32.createElement)("div", { className: "bt-event" }, t("{name} finished its work", { name: bot.name }));
  }
  return null;
}
var settledRows = /* @__PURE__ */ new Map();
function GroupReplies({ sessionId, callId, done, content, roster, actions, useUi, useWork }) {
  const [live, setLive] = (0, import_react32.useState)({ replies: [], speaking: [] });
  (0, import_react32.useEffect)(() => {
    if (done) return void 0;
    let stop = false;
    let timer;
    let seen = "";
    const tick = async () => {
      const result = await actions.roomProgress(sessionId);
      if (stop) return;
      const entry = (result ?? []).find((item) => item.callId === callId) ?? (result ?? [])[0];
      const key = entry ? JSON.stringify([entry.replies, entry.speaking]) : "";
      if (entry && key !== seen) {
        seen = key;
        setLive({ replies: entry.replies ?? [], speaking: [entry.speaking ?? []].flat() });
      }
      timer = setTimeout(tick, document.hidden ? 5e3 : 1e3);
    };
    void tick();
    return () => {
      stop = true;
      clearTimeout(timer);
    };
  }, [done, sessionId, callId]);
  const resultText = done ? contentText(content) : "";
  const range = done ? relayRange(resultText) : void 0;
  const rowsKey = range === void 0 ? void 0 : `${sessionId}:${range.from}:${range.to ?? ""}:${range.anchor ?? ""}`;
  const [view, setView] = (0, import_react32.useState)(() => rowsKey === void 0 ? null : settledRows.get(rowsKey) ?? null);
  const quietKey = view?.open === true && view.active !== true ? roster.revision : void 0;
  (0, import_react32.useEffect)(() => {
    if (rowsKey === void 0) return void 0;
    const known = settledRows.get(rowsKey);
    if (known !== void 0) {
      setView(known);
      return void 0;
    }
    let stop = false;
    let timer;
    let seen = "";
    const tick = async () => {
      const next = await actions.groupRows(sessionId, range.from, range.to, range.anchor);
      if (stop) return;
      if (next !== null && Array.isArray(next?.rows)) {
        if (!next.open) settledRows.set(rowsKey, next);
        const key = JSON.stringify(next);
        if (key !== seen) {
          seen = key;
          setView(next);
        }
        if (!next.open || next.active !== true) return;
      }
      timer = setTimeout(tick, document.hidden ? 5e3 : 1e3);
    };
    void tick();
    return () => {
      stop = true;
      clearTimeout(timer);
    };
  }, [rowsKey, quietKey]);
  let replies = live.replies;
  let broken = false;
  if (range !== void 0) {
    replies = view?.rows ?? live.replies;
  } else if (done) {
    const parsed = parseReplies(resultText);
    replies = parsed.replies.length ? parsed.replies : live.replies;
    broken = parsed.broken;
  }
  const pending = range !== void 0 ? view?.open ? view.speaking ?? [] : [] : done ? [] : live.speaking;
  const doing = JSON.parse(useWork?.((work) => JSON.stringify(pending.map((id) => {
    const tool = work.bots?.[id]?.tool;
    return tool ? [tool, workPhrase(work.bots[id])] : [];
  }))) ?? "[]");
  if (replies.length === 0 && pending.length === 0) {
    return broken ? (0, import_react32.createElement)("div", { className: "bt-group-replies" }, (0, import_react32.createElement)("div", { className: "bt-event" }, t("The group replies could not be shown"))) : (0, import_react32.createElement)(CellEmpty);
  }
  const room2 = roster.roomsById[sessionId];
  return (0, import_react32.createElement)(
    "div",
    { className: "bt-group-replies" },
    stackReplies(replies).map(({ reply, index, texts: texts2, time, duration }) => {
      const bot = roster.byId[reply.botId] ?? { id: reply.botId, name: reply.name, color: reply.color ?? "gray" };
      if (reply.kind === "user") {
        return (0, import_react32.createElement)(
          "div",
          { key: `user-${index}`, className: "bt-urow" },
          (0, import_react32.createElement)("div", { className: "bt-ububble" }, (0, import_react32.createElement)(import_dsh_client_ui_primitives.MarkdownText, { text: reply.text, labels: mdLabels3(), variant: "compact" })),
          reply.via !== void 0 || Number.isFinite(time) ? (0, import_react32.createElement)("div", { className: "bt-utime", title: clockLabel(time) }, ...reply.via !== void 0 ? [(0, import_react32.createElement)(ViaTag, { key: "via", via: reply.via })] : [], Number.isFinite(time) ? messageClock(time) : null) : null
        );
      }
      if (reply.kind !== void 0) {
        return (0, import_react32.createElement)(RelayEvent, { key: `${reply.botId ?? reply.kind}-${index}`, reply, bot, sessionId, actions });
      }
      if (reply.kind === "goal") {
        return (0, import_react32.createElement)(
          "div",
          { key: `goal-${index}`, className: "bt-event", title: reply.text || void 0 },
          (0, import_react32.createElement)("span", { className: "bt-event-ico", "aria-hidden": true }, (0, import_react32.createElement)(GoalIcon)),
          goalEventText(reply)
        );
      }
      return (0, import_react32.createElement)(GroupMessage, { key: `${reply.botId}-${index}`, bot, texts: texts2, room: room2, roster, actions, msgKey: callId ? `${sessionId}:${callId}:${index}` : void 0, useUi, time, duration });
    }),
    pending.map((id, at) => {
      const bot = roster.byId[id];
      if (!bot) return null;
      const [tool, phrase] = doing[at] ?? [];
      return (0, import_react32.createElement)(
        "div",
        { key: `pending-${id}`, className: "bt-activity" },
        // 消息行里那只正在说话的鱼：size 22 属会话主体，不是小装饰，所以给它 live
        // （2026-11-26 主管判定：order 488 那条「没 live 的头不该动」不适用于这里）。
        (0, import_react32.createElement)(BotMark, { bot, size: 22, state: tool ? toolState(tool) : "thinking", live: true }),
        (0, import_react32.createElement)(Shimmer, null, phrase ? `${bot.name} · ${phrase}…` : t("{name} is typing…", { name: bot.name }))
      );
    })
  );
}
var isComputerCall = (name) => name === "cua" || name?.startsWith("cua_driver_native__") === true;
var DRAWN = /* @__PURE__ */ new Set(["message_bot", "stop_bot", "create_bot", "update_bot", "group_relay", "create_group", "update_group", "delete_group", "post_to_group", "ask_user", "request_secret", "request_connector", "mail_send", "ask_user_question", "show_view", "browser_handoff", "read_group_chat", "remember", "forget"]);
var CARDS = /* @__PURE__ */ new Set(["ask_user", "request_secret", "request_connector", "mail_send", "show_view", "browser_handoff", "computer_handoff"]);
function callTree(root) {
  const calls = [];
  const seen = /* @__PURE__ */ new Set();
  const visit = (call2) => {
    const id = call2.callId ?? call2;
    if (seen.has(id)) return;
    seen.add(id);
    calls.push(call2);
    for (const child of call2.subCalls ?? []) visit(child);
  };
  visit(root);
  return calls;
}
function useShownCards(actions, sessionId, callIds) {
  const key = JSON.stringify(callIds);
  (0, import_react32.useLayoutEffect)(() => {
    const ids = JSON.parse(key);
    if (ids.length === 0 || !actions.noteCards) return void 0;
    actions.noteCards(sessionId, ids, 1);
    return () => actions.noteCards(sessionId, ids, -1);
  }, [sessionId, key]);
}
function renderCall(call2, { sessionId, roster, actions, useUi, useWork, findBot, heldCards, hooks }) {
  const tool = toolName(call2);
  const done = call2.kind === "tool-result";
  const { text: arg, value: argValue } = toolArgs(call2);
  const self = roster.byId[sessionId];
  switch (tool) {
    case "message_bot": {
      const target = findBot(arg("to")) ?? { name: arg("to") ?? "…", color: "gray" };
      if (done && call2.isError) return (0, import_react32.createElement)("div", { className: "bt-event" }, t("Couldn't message {name}", { name: target.name }));
      return (0, import_react32.createElement)(EventLine, { prefix: t("Messaged"), bots: [target], onOpen: (bot) => bot.id && actions.openExchange(self?.id ?? sessionId, bot.id), whole: true });
    }
    case "stop_bot": {
      const target = findBot(arg("bot")) ?? { name: arg("bot") ?? "…", color: "gray" };
      if (done && call2.isError) return (0, import_react32.createElement)("div", { className: "bt-event" }, t("Couldn't stop {name}", { name: target.name }));
      return (0, import_react32.createElement)(EventLine, { prefix: t("Stopped"), bots: [target], onOpen: (bot) => bot.id && actions.openExchange(self?.id ?? sessionId, bot.id), whole: true });
    }
    case "create_bot": {
      const created = findBot(arg("name"));
      if (!done || created === void 0) return (0, import_react32.createElement)(CellEmpty);
      return (0, import_react32.createElement)(EventLine, { prefix: t("Created"), bots: [created], onOpen: (bot) => actions.openSession(bot.id) });
    }
    case "update_bot": {
      const target = findBot(arg("name")) ?? findBot(arg("bot")) ?? (arg("bot") ? void 0 : self);
      return done && target ? (0, import_react32.createElement)(EventLine, { prefix: t("Updated"), bots: [target], onOpen: (bot) => actions.openSession(bot.id) }) : (0, import_react32.createElement)(CellEmpty);
    }
    case "group_relay":
      return (0, import_react32.createElement)(GroupReplies, { sessionId, callId: call2.callId, done, content: call2.content, roster, actions, useUi, useWork });
    case "create_group":
    case "update_group":
    case "delete_group":
    case "post_to_group": {
      const verbs = {
        create_group: ["Created group", "Couldn't create the group"],
        update_group: ["Updated group", "Couldn't update the group"],
        delete_group: ["Deleted group", "Couldn't delete the group"],
        post_to_group: ["Posted in", "Couldn't post in the group"]
      }[tool];
      if (!done) return (0, import_react32.createElement)(CellEmpty);
      const result = contentText(call2.content);
      const named = /^(Created group|Updated|Nothing changed in|Deleted|Posted in) "([^"]+)"/.exec(result);
      if (call2.isError || !named) return (0, import_react32.createElement)("div", { className: "bt-event", title: result }, t(verbs[1]));
      const name = named[2];
      const room2 = roster.rooms.find((entry) => entry.name === name);
      return (0, import_react32.createElement)(GroupEvent, { prefix: t(verbs[0]), room: tool === "delete_group" ? void 0 : room2, name, roster, actions });
    }
    case "ask_user": {
      const question = roster.questions?.[sessionId];
      if (!question || (question.callSessionId ?? sessionId) !== sessionId || question.callId !== call2.callId) {
        const closed = roster.closedCards?.[sessionId]?.[call2.callId];
        if (closed === void 0) return (0, import_react32.createElement)(CellEmpty, { className: "bt-q-gone" });
        const asked = { question: arg("question") ?? "", detail: arg("detail"), options: argValue("options") ?? [], multiSelect: argValue("multiSelect") === true };
        return (0, import_react32.createElement)("div", { className: "bt-q-inline" }, (0, import_react32.createElement)(SettledQuestion, { question: asked, closed }));
      }
      if (heldCards?.[heldCardKey("question", question.id)] > 0) return (0, import_react32.createElement)(CellEmpty);
      return (0, import_react32.createElement)(PendingQuestion, { key: JSON.stringify([sessionId, question.id]), sessionId, question, actions, inline: true, enterToSend: sendsOnEnter(roster.prefs) });
    }
    case "show_view":
      return (0, import_react32.createElement)(WidgetCell, { sessionId, callId: call2.callId, args: { text: arg, value: argValue }, done, isError: call2.isError, roster, actions, heldCards });
    case "request_secret":
      return (0, import_react32.createElement)(SecretToolCell, { sessionId, callId: call2.callId, name: arg("name"), done, content: call2.content, roster, actions, heldCards });
    case "request_connector":
      return (0, import_react32.createElement)(ConnectorToolCell, { sessionId, callId: call2.callId, done, content: call2.content, roster, actions, heldCards });
    case "mail_send":
      return (0, import_react32.createElement)(MailToolCell, { sessionId, callId: call2.callId, done, content: call2.content, roster, actions, heldCards });
    case "browser_handoff":
      return (0, import_react32.createElement)(HandoffCall, { sessionId, callId: call2.callId, roster, actions, heldCards, hooks });
    case "computer_handoff":
      return (0, import_react32.createElement)(ComputerHandoffCall, { sessionId, callId: call2.callId, roster, actions, heldCards, hooks });
    case "ask_user_question": {
      if (!done) return (0, import_react32.createElement)(CellEmpty);
      let parsed = null;
      try {
        parsed = JSON.parse(contentText(call2.content));
      } catch {
        parsed = null;
      }
      const answer = parsed?.answers?.[0];
      const question = argValue("questions")?.[0];
      if (!answer) return (0, import_react32.createElement)(CellEmpty);
      return (0, import_react32.createElement)("div", { className: "bt-q-inline" }, (0, import_react32.createElement)(SettledQuestion, { question, answer }));
    }
    case "read_group_chat": {
      if (!done) return (0, import_react32.createElement)(CellEmpty);
      const room2 = roster.rooms.find((entry) => entry.name === arg("group"));
      return room2 ? (0, import_react32.createElement)(GroupEvent, { prefix: t("Read"), room: room2, roster, actions }) : (0, import_react32.createElement)(CellEmpty);
    }
    case "remember":
    case "forget":
      return done ? (0, import_react32.createElement)(MemoryEvent, { sessionId, scope: arg("scope"), tool, result: contentText(call2.content), failed: call2.isError === true, code: call2.error?.code, roster, actions, findBot }) : (0, import_react32.createElement)(CellEmpty);
    default:
      if (isComputerCall(tool)) {
        return (0, import_react32.createElement)(
          import_react32.Fragment,
          null,
          (0, import_react32.createElement)(ComputerCallRow, { sessionId, call: call2, roster, actions, hooks }),
          (0, import_react32.createElement)(AppAccessCall, { sessionId, callId: call2.callId, roster, actions, heldCards, hooks })
        );
      }
      return (0, import_react32.createElement)(CellEmpty);
  }
}
function ToolCell({ node, sessionId, useRoster, useUi, useWork, useHeldCards, useBrowserHolds, useBrowserTabs, useBrowserPages, useComputer, actions }) {
  const roster = useRoster((value) => value);
  const heldCards = useHeldCards?.((state) => state[sessionId]);
  const root = node.data.root;
  const turn = node.location?.turn?.turn ?? root.turn;
  const hidden = isHiddenTurn(roster, sessionId, turn);
  const findBot = (nameOrId) => roster.byId[nameOrId] ?? roster.bots.find((bot) => bot.name.toLowerCase() === String(nameOrId ?? "").toLowerCase());
  const closed = roster.closedCards?.[sessionId];
  const calls = hidden ? callTree(root).filter((call2) => (toolName(call2) === "ask_user" || toolName(call2) === "show_view") && call2.callId && closed?.[call2.callId] !== void 0) : callTree(root);
  const drawn = calls.filter((call2) => DRAWN.has(toolName(call2)) || isComputerCall(toolName(call2)));
  const running = root.kind === "tool-result" ? void 0 : calls.findLast((call2) => call2.kind !== "tool-result");
  const note = running ? toolActivity(toolName(running), toolArgs(running).text, findBot, roster.byId[sessionId]) : null;
  useLiveNote(actions, sessionId, `tool:${root.callId ?? node.key}`, note);
  useShownCards(actions, sessionId, drawn.filter((call2) => (CARDS.has(toolName(call2)) || isComputerCall(toolName(call2))) && call2.callId).map((call2) => call2.callId));
  if (drawn.length === 0) return (0, import_react32.createElement)(CellEmpty);
  const env = { sessionId, roster, actions, useUi, useWork, findBot, heldCards, hooks: { useBrowserHolds, useBrowserTabs, useBrowserPages, useComputer } };
  return (0, import_react32.createElement)(import_react32.Fragment, null, drawn.map((call2, index) => (0, import_react32.createElement)(import_react32.Fragment, { key: call2.callId ?? index }, renderCall(call2, env))));
}

