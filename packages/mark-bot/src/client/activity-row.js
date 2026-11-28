// src/client/activity-row.js
var import_react33 = require("react");
var import_react_dom4 = require("react-dom");
var PHRASE_HOLD_MS = 800;
var drawPhrase = (pool) => t(pool[Math.min(pool.length - 1, Math.floor(Math.random() * pool.length))]);
var rowVisible = ({ running, streaming, tools, relaying, bot, room: room2 }) => running && (!streaming || tools.length > 0) && !relaying && (bot !== void 0 || room2 !== void 0);
var freshInputAt = (submissions, steeredAt) => Math.max(
  0,
  steeredAt ?? 0,
  ...(submissions ?? []).filter((sub) => sub.placement !== "queued").map((sub) => sub.time)
);
var mountMissed = false;
function findHost() {
  const node = document.querySelector("[data-chat-flow] [data-chat-running]") ?? document.querySelector("[data-chat-flow]");
  if (node === null && !mountMissed) {
    mountMissed = true;
    noteClientError("activity row", new Error("[data-chat-flow] not found"));
  }
  return node;
}
function useRunningHost(active) {
  const [host, setHost] = (0, import_react33.useState)(null);
  (0, import_react33.useEffect)(() => {
    if (!active) {
      setHost(null);
      return void 0;
    }
    let frame = 0;
    const find = () => {
      frame = 0;
      setHost((prev) => {
        const node = findHost();
        return prev === node ? prev : node;
      });
    };
    const observer = new MutationObserver(() => {
      if (!frame) frame = requestAnimationFrame(find);
    });
    observer.observe(document.querySelector("[data-conversation-scroll]") ?? document.body, { childList: true, subtree: true });
    find();
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [active]);
  return host;
}
function useRowEntrances(replacing) {
  const check = (0, import_react33.useRef)(replacing);
  check.current = replacing;
  (0, import_react33.useEffect)(() => {
    const seen = /* @__PURE__ */ new WeakSet();
    const started = Date.now();
    let column = null;
    let frame = 0;
    const settle = (event) => {
      if (event.target !== event.currentTarget || !/^bt-row/.test(event.animationName)) return;
      delete event.currentTarget.dataset.btEnter;
      event.currentTarget.removeEventListener("animationend", settle);
    };
    const scan = () => {
      frame = 0;
      const next = document.querySelector("[data-chat-flow]");
      if (next !== column) {
        observer.disconnect();
        column = next;
        if (column) observer.observe(column, { childList: true, subtree: true });
      }
      if (!column) return;
      const items = [...column.querySelectorAll(":scope > [data-chat-flow-key]")];
      let last = -1;
      items.forEach((item, index) => {
        if (seen.has(item)) last = index;
      });
      const fresh = items.filter((item) => !seen.has(item) && item.offsetHeight > 0);
      for (const item of fresh) seen.add(item);
      if (last < 0 || Date.now() - started < 800 || fresh.length > 3) return;
      for (const item of fresh) {
        if (items.indexOf(item) < last) continue;
        const reply = [void 0, "assistant-step", "tool-call"].includes(item.dataset.chatFlowKind);
        item.dataset.btEnter = reply && check.current() ? "after-collapse" : "new";
        item.addEventListener("animationend", settle);
      }
    };
    const observer = new MutationObserver(() => {
      if (!frame) frame = requestAnimationFrame(scan);
    });
    scan();
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, []);
}
function ActivityIndicator({ sessionId, useRoster, useSessionStatus, useLive, useSession, useWork, actions }) {
  const roster = useRoster((value) => value);
  const running = useSessionStatus((map) => map.get(sessionId)?.running === true);
  const turnAt = useWork?.((work) => work.turns?.[sessionId]);
  const runAt = (0, import_react33.useRef)(0);
  if (!running) runAt.current = 0;
  else if (runAt.current === 0) runAt.current = Date.now();
  const liveKey = useLive((state) => JSON.stringify(state[sessionId] ?? {}));
  const steeredAt = useWork?.((work) => work.steered?.[sessionId]);
  const pendingInput = useSession((snapshot) => freshInputAt(snapshot?.pendingSubmissions, steeredAt));
  const bot = roster.byId[sessionId];
  const room2 = roster.roomsById[sessionId];
  const moveAt = useWork?.((work) => {
    const entry = bot !== void 0 ? work.bots?.[bot.id] : room2 !== void 0 ? work.rooms?.[room2.id]?.find((item) => item.self === true) : void 0;
    return entry?.switching === true && entry.folder === true && entry.roomId === void 0 ? entry.since : 0;
  }) ?? 0;
  const entries2 = (0, import_react33.useMemo)(() => Object.values(JSON.parse(liveKey)), [liveKey]);
  const streaming = entries2.some((entry) => entry.text);
  const tools = entries2.filter((entry) => !entry.text).sort((a, b) => a.at - b.at);
  const relaying = tools.some((entry) => entry.relay);
  const visible = moveAt !== 0 || rowVisible({ running, streaming, tools, relaying, bot, room: room2 });
  const tool = tools.at(-1);
  const inputRef = (0, import_react33.useRef)(0);
  const inputAt = Math.max(inputRef.current, pendingInput);
  inputRef.current = inputAt;
  const want = !visible ? null : moveAt !== 0 ? { key: "move", label: t("Switching working folder"), state: "thinking" } : inputAt > (tool?.at ?? 0) ? { key: `input:${inputAt}`, pool: PHRASES2.thinking, state: "thinking" } : tool ? { key: tool.label ? `tool:${tool.label}` : "working", label: tool.label, pool: PHRASES2.working, state: tool.state ?? "working" } : { key: "thinking", pool: PHRASES2.thinking, state: "thinking" };
  const [shown, setShown] = (0, import_react33.useState)(null);
  const wantKey = want?.key ?? null;
  const markState = (0, import_react33.useRef)("thinking");
  if (want) markState.current = want.state;
  (0, import_react33.useEffect)(() => {
    if (wantKey === null || shown?.key === wantKey) return void 0;
    const make = () => setShown({ key: wantKey, text: want.label ?? drawPhrase(want.pool), at: Date.now() });
    const wait = shown ? shown.at + PHRASE_HOLD_MS - Date.now() : 0;
    if (wait <= 0) {
      make();
      return void 0;
    }
    const timer = setTimeout(make, wait);
    return () => clearTimeout(timer);
  }, [wantKey, shown]);
  const [phase, setPhase] = (0, import_react33.useState)(null);
  const endedAt = (0, import_react33.useRef)(0);
  const shift = (0, import_react33.useRef)(null);
  const leaving = (0, import_react33.useRef)(false);
  leaving.current = phase !== null && !visible;
  (0, import_react33.useEffect)(() => {
    if (visible) {
      setPhase("in");
      return void 0;
    }
    setPhase((current) => current === "in" ? "out" : current);
    const timer = setTimeout(() => {
      shift.current = document.querySelector("[data-conversation-scroll]")?.scrollTop ?? null;
      setPhase((current) => current === "out" ? null : current);
    }, 140);
    return () => clearTimeout(timer);
  }, [visible]);
  (0, import_react33.useLayoutEffect)(() => {
    if (phase !== null) return;
    endedAt.current = Date.now();
    setShown(null);
    const before = shift.current;
    shift.current = null;
    const scroller = document.querySelector("[data-conversation-scroll]");
    if (before === null || !scroller || reducedMotion()) return;
    const delta = before - scroller.scrollTop;
    if (delta > 0) scroller.querySelector("[data-chat-flow]")?.animate([{ transform: `translateY(${-delta}px)` }, { transform: "none" }], { duration: 140, easing: "cubic-bezier(.23,1,.32,1)" });
  }, [phase]);
  (0, import_react33.useEffect)(() => {
    if (!running) actions.clearLive(sessionId);
  }, [running, sessionId]);
  useRowEntrances(() => leaving.current || Date.now() - endedAt.current < 300);
  const host = useRunningHost(running || moveAt !== 0);
  if (!host || phase === null || !shown) return null;
  return (0, import_react_dom4.createPortal)((0, import_react33.createElement)(
    "div",
    { className: "bt-typing", "data-exiting": phase === "out" ? "" : void 0, "aria-hidden": true },
    bot ? (0, import_react33.createElement)(BotMark, { bot, size: 28, state: markState.current, live: true, pokeable: true }) : (0, import_react33.createElement)(RoomAvatar, { room: room2, roster, size: 28 }),
    (0, import_react33.createElement)(
      "span",
      { className: "bt-typing-text" },
      (0, import_react33.createElement)("span", { key: `${shown.key}:${shown.at}`, className: "bt-typing-label" }, (0, import_react33.createElement)(Shimmer, null, `${shown.text}…`)),
      (0, import_react33.createElement)(Elapsed, { at: moveAt !== 0 ? moveAt : Math.max(turnAt ?? runAt.current, inputAt), className: "bt-typing-time" })
    )
  ), host);
}

