// src/client/member-status.js
var import_react60 = require("react");
var NO_WORK = { bots: {}, rooms: {}, approvals: [] };
var FACES_MAX2 = 3;
var DOCK_EXIT_MS = 160;
function memberWork(room2, work = NO_WORK) {
  const here = work.rooms?.[room2.id] ?? [];
  return room2.members.map((id) => {
    const approvals = (work.approvals ?? []).filter((entry) => entry.botId === id);
    const local = here.find((entry) => entry.botId === id);
    const doing = local ? { ...local, roomId: room2.id } : void 0;
    return { id, approvals, doing, here: local !== void 0, state: approvals.length > 0 ? "ask" : doing ? "work" : "idle" };
  });
}
function busyMembers(room2, work, roster) {
  const busy = memberWork(room2, work).filter((entry) => entry.state !== "idle" && roster.byId[entry.id]);
  return [...busy.filter((entry) => entry.state === "ask"), ...busy.filter((entry) => entry.state === "work")].map((entry) => ({ ...entry, bot: roster.byId[entry.id] }));
}
var dockMembers = (busy) => busy.filter((entry) => !(entry.state === "work" && entry.here && entry.doing.speaking === true));
var workState = (doing) => doing?.switching ? "thinking" : toolState(doing?.tool ?? "");
function botGroupWork(botId, work, roster) {
  return Object.entries(work.rooms ?? {}).flatMap(([roomId, entries2]) => {
    const entry = entries2.find((item) => item.botId === botId);
    const room2 = roster.roomsById[roomId];
    return entry && room2 ? [{ room: room2, doing: entry, since: entry.since }] : [];
  });
}
function summaryText(busy) {
  const asks = busy.filter((entry) => entry.state === "ask");
  const workers = busy.filter((entry) => entry.state === "work");
  const names = asks.slice(0, 2).map((entry) => entry.bot.name);
  const waiting = asks.length === 0 ? "" : asks.length === 1 ? t("{name} is waiting for your approval", { name: names[0] }) : asks.length === 2 ? t("{first} and {second} are waiting for your approval", { first: names[0], second: names[1] }) : t("{first}, {second} and {count} more are waiting for your approval", { first: names[0], second: names[1], count: asks.length - 2, total: asks.length });
  const first = workers[0];
  const doing = first ? `${first.bot.name} · ${workPhrase(first.doing)}…${workers.length > 1 ? ` +${workers.length - 1}` : ""}` : "";
  return { waiting, doing };
}
function dockModel(sessionId, roster, work) {
  const room2 = roster.roomsById[sessionId];
  if (room2) {
    const busy = dockMembers(busyMembers(room2, work, roster));
    if (busy.length === 0) return null;
    const { waiting, doing } = summaryText(busy);
    return {
      open: { details: room2.id },
      faces: busy.slice(0, FACES_MAX2).map((entry) => ({ id: entry.id, ask: entry.state === "ask", state: workState(entry.doing) })),
      waiting,
      doing
    };
  }
  const bot = roster.byId[sessionId];
  if (!bot || work.bots?.[bot.id] !== void 0 && work.bots[bot.id].roomId === void 0) return null;
  const groups = botGroupWork(bot.id, work, roster);
  if (groups.length === 0) return null;
  const [first] = groups;
  return {
    open: { session: first.room.id },
    faces: [{ id: bot.id, ask: false, state: workState(first.doing) }],
    waiting: "",
    doing: `${t("in {name}", { name: first.room.name })} · ${workPhrase(first.doing)}…${groups.length > 1 ? ` +${groups.length - 1}` : ""}`
  };
}
function Face({ bot, ask, state }) {
  return (0, import_react60.createElement)(
    "span",
    { className: "bt-mw-face", "data-ask": ask || void 0 },
    (0, import_react60.createElement)(BotMark, { bot, size: 20, state: ask ? "alert" : state })
  );
}
function useFitWidth(inner, key) {
  const [width, setWidth] = (0, import_react60.useState)(null);
  (0, import_react60.useLayoutEffect)(() => {
    setWidth(key && inner.current ? inner.current.offsetWidth : null);
  }, [key]);
  return width;
}
function MemberDock({ sessionId, useRoster, useWork, actions }) {
  const roster = useRoster((value) => value);
  const work = useWork((value) => value);
  const live = dockModel(sessionId, roster, work);
  const [kept, leaving] = useLinger(live ? JSON.stringify(live) : null, DOCK_EXIT_MS);
  const model = kept ? JSON.parse(kept) : null;
  const inner = (0, import_react60.useRef)(null);
  const width = useFitWidth(inner, kept);
  if (!model) return null;
  const faces = model.faces.map((face) => ({ ...face, bot: roster.byId[face.id] })).filter((face) => face.bot);
  const label = [model.waiting, model.doing].filter(Boolean).join(" · ");
  const open = () => model.open.details ? actions.showDetails(model.open.details) : actions.openSession(model.open.session);
  return (0, import_react60.createElement)(
    "div",
    { className: "bt-mw-dock", "data-leaving": leaving || void 0 },
    (0, import_react60.createElement)(
      "button",
      { type: "button", className: "bt-mw-pill", "aria-label": label, onClick: open, disabled: leaving, style: width ? { width } : void 0 },
      (0, import_react60.createElement)(
        "span",
        { ref: inner, className: "bt-mw-pill-in" },
        (0, import_react60.createElement)("span", { className: "bt-mw-faces", "aria-hidden": true }, faces.map((face) => (0, import_react60.createElement)(Face, { key: face.id, ...face }))),
        (0, import_react60.createElement)(
          "span",
          { key: label, className: "bt-mw-label", "aria-hidden": true },
          model.waiting ? (0, import_react60.createElement)("span", { className: "bt-mw-ask" }, model.waiting) : null,
          model.waiting && model.doing ? (0, import_react60.createElement)("span", { className: "bt-mw-dot" }, "·") : null,
          model.doing ? (0, import_react60.createElement)("span", { className: "bt-mw-doing" }, (0, import_react60.createElement)(Shimmer, null, model.doing)) : null
        )
      )
    )
  );
}
var stateLine = (className, at, ...what) => (0, import_react60.createElement)(
  "span",
  { className },
  (0, import_react60.createElement)("span", { className: "bt-member-what" }, ...what),
  typeof at === "number" ? (0, import_react60.createElement)(Elapsed, { at, className: "bt-member-time" }) : null
);
function ApprovalCard({ approval, bot, actions }) {
  const [busy, setBusy] = (0, import_react60.useState)(false);
  const answer = (choice) => {
    setBusy(true);
    void Promise.resolve(actions.answerApproval(approval.id, choice)).catch((error) => actions.reportError(error, "approval")).finally(() => setBusy(false));
  };
  return (0, import_react60.createElement)(
    "div",
    { className: "bt-mw-card", role: "group", "aria-label": t("{name} is waiting for your approval", { name: bot.name }) },
    (0, import_react60.createElement)("div", { className: "bt-mw-tool" }, approval.tool),
    approval.detail?.text ? (0, import_react60.createElement)("div", { className: "bt-mw-text" }, approval.detail.text) : null,
    approval.reason ? (0, import_react60.createElement)("div", { className: "bt-mw-reason" }, approval.reason) : null,
    approval.detail?.code ? (0, import_react60.createElement)("code", { className: "bt-mw-code", title: approval.detail.code }, approval.detail.code) : null,
    // Own-chat approvals are answerable for IM and the phone app; here the Bot's
    // own DSH card stays the place to answer, so the row still opens that chat.
    approval.answerable && approval.roomId !== void 0 ? (0, import_react60.createElement)(
      "div",
      { className: "bt-mw-actions" },
      (0, import_react60.createElement)("button", { type: "button", className: "bt-q-btn", disabled: busy, onClick: () => answer("reject") }, t("Reject")),
      (0, import_react60.createElement)("button", { type: "button", className: "bt-q-submit", disabled: busy, onClick: () => answer("allow") }, t("Allow once"))
    ) : (0, import_react60.createElement)(
      "div",
      { className: "bt-mw-actions" },
      (0, import_react60.createElement)("button", { type: "button", className: "bt-q-btn", onClick: () => actions.openSession(bot.id) }, t("Open {name}'s chat", { name: bot.name }))
    )
  );
}
function MemberState({ entry, bot }) {
  if (entry?.state === "ask") return stateLine("bt-member-state bt-mw-ask", entry.approvals[0].at, t("Waiting for your approval"));
  if (entry?.state !== "work") return bot.role ? stateLine("bt-member-state", void 0, bot.role) : null;
  return stateLine("bt-member-state", entry.doing.since, (0, import_react60.createElement)(Shimmer, null, `${workPhrase(entry.doing)}…`));
}
function StopMemberWork({ entry, bot, room: room2, actions }) {
  const [stopping, setStopping] = (0, import_react60.useState)(false);
  if (!entry?.here || entry.state !== "work" && entry.state !== "ask") return null;
  const stop = () => {
    setStopping(true);
    void Promise.resolve(actions.stopMemberWork(room2.id, bot.id)).catch((error) => actions.reportError(error, "stop")).finally(() => setStopping(false));
  };
  return (0, import_react60.createElement)("button", { type: "button", className: "bt-member-stop", disabled: stopping, "aria-label": `${t("Stop")} · ${bot.name}`, onClick: stop }, t("Stop"));
}
function StopRoomWork({ room: room2, entries: entries2, actions }) {
  const [stopping, setStopping] = (0, import_react60.useState)(false);
  if (!entries2.some((entry) => entry.here)) return null;
  const stop = () => {
    setStopping(true);
    void Promise.resolve(actions.stopRoomWork(room2.id)).catch((error) => actions.reportError(error, "stop")).finally(() => setStopping(false));
  };
  const label = t("Stop all work in this group");
  return (0, import_react60.createElement)("button", { type: "button", className: "bt-soft bt-soft-sm", disabled: stopping, "aria-label": label, title: label, onClick: stop }, t("Stop all"));
}
function MemberApprovals({ entry, bot, actions }) {
  if (entry?.state !== "ask") return null;
  return (0, import_react60.createElement)("div", { className: "bt-member-cards" }, entry.approvals.map((approval) => (0, import_react60.createElement)(ApprovalCard, { key: approval.id, approval, bot, actions })));
}
function useMemberWork(room2, useWork) {
  const work = useWork?.((value) => value) ?? NO_WORK;
  return { entries: room2 ? memberWork(room2, work) : [] };
}
var MEMBER_CSS = `
.bt-mw-dock{display:flex;justify-content:center;margin:0 auto 8px;pointer-events:none}
.bt-mw-pill{pointer-events:auto;position:relative;display:inline-flex;align-items:center;flex:none;box-sizing:border-box;height:32px;max-width:100%;padding:0;border:0;border-radius:999px;overflow:hidden;background:var(--bt-main);box-shadow:0 0 0 .5px var(--bt-line-2),0 2px 8px -2px rgba(0,0,0,.12);color:var(--bt-ink-2);font:inherit;font-size:13px;line-height:18px;cursor:pointer;animation:bt-mw-in ${SPRING_SHAPE.duration}ms ${SPRING_SHAPE.easing} backwards,bt-veil-in .18s ease-out backwards;transition:background-color .12s ease,${spring(SPRING_SHAPE, "width")},${spring(SPRING_TAP, "scale")}}
.bt-mw-pill:hover{background:color-mix(in srgb,var(--bt-ink) 4%,var(--bt-main))}
.bt-mw-pill:active{scale:.97}
.bt-mw-dock[data-leaving] .bt-mw-pill{animation:bt-mw-out .16s cubic-bezier(.4,0,1,1) forwards;pointer-events:none}
.bt-mw-pill-in{display:inline-flex;align-items:center;gap:8px;flex:none;padding:0 13px 0 6px;white-space:nowrap}
.bt-mw-faces{display:inline-flex;align-items:center;flex:none;line-height:0}
.bt-mw-face{position:relative;display:inline-flex;flex:none;border-radius:50%;background:var(--bt-main);box-shadow:0 0 0 2px var(--bt-main);animation:bt-mw-seat .26s cubic-bezier(.34,1.56,.64,1) backwards}
.bt-mw-face+.bt-mw-face{margin-left:-5px}
.bt-mw-face[data-ask]::after{content:"";position:absolute;right:-1px;bottom:-1px;width:7px;height:7px;border-radius:50%;background:#e3a008;box-shadow:0 0 0 1.5px var(--bt-main)}
.bt-mw-label{display:inline-flex;align-items:center;gap:5px;min-width:0;max-width:min(420px,58vw);animation:bt-mw-swap .22s ease-out backwards}
.bt-mw-label>*{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.bt-mw-ask{color:#b7791f;flex:none}
.bt-mw-dot{flex:none;color:var(--bt-ink-3)}
.bt-mw-doing{flex:0 1 auto}
body[data-ds-dark-theme] .bt-mw-ask{color:#f0b84a}
@keyframes bt-mw-in{from{transform:translateY(8px) scale(.94)}}
@keyframes bt-mw-out{to{opacity:0;transform:translateY(6px) scale(.96);filter:blur(3px)}}
@keyframes bt-mw-seat{from{opacity:0;scale:.6}}
@keyframes bt-mw-swap{from{opacity:0;filter:blur(4px)}}
.bt-members{display:flex;flex-direction:column;gap:2px;margin:0 -8px}
.bt-members-head{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:6px}
.bt-members-head>.bt-section-title{margin:0}
/* The button hangs over the title's line, so the list below does not move when it appears. */
.bt-members-head>.bt-soft-sm{margin:-6px 0}
.bt-members-head>.bt-soft-sm:disabled{opacity:.5;cursor:default}
.bt-member{display:flex;flex-direction:column;border-radius:12px;animation:bt-rise .18s ease-out backwards}
.bt-member-row{display:flex;align-items:center;gap:8px;min-height:48px;padding:0 8px;border-radius:12px;transition:background-color .12s ease}
.bt-member-row:hover{background:var(--bt-hover)}
.bt-member-open{flex:1;min-width:0;display:flex;align-items:center;gap:10px;padding:8px 0;border:0;background:none;color:var(--bt-ink);font:inherit;text-align:left;cursor:pointer}
.bt-member-open>.bt-mark{flex:none}
.bt-member-text{display:flex;flex-direction:column;min-width:0;gap:1px}
.bt-member-line{display:flex;align-items:center;gap:6px;min-width:0}
.bt-member-name{min-width:0;font-size:14px;line-height:20px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.bt-member-line>.bt-tag{font-size:11px;line-height:15px;padding:0 5px}
.bt-member-state{display:flex;min-width:0;font-size:12px;line-height:16px;color:var(--bt-ink-3);white-space:nowrap}
.bt-member-what{min-width:0;overflow:hidden;text-overflow:ellipsis}
.bt-member-time{flex:none;margin-left:.3em;font-variant-numeric:tabular-nums}
.bt-member-state.bt-mw-ask{color:#b7791f}
body[data-ds-dark-theme] .bt-member-state.bt-mw-ask{color:#f0b84a}
.bt-member-stop{flex:none;height:26px;padding:0 11px;border:0;border-radius:999px;background:var(--bt-main);box-shadow:inset 0 0 0 .5px var(--bt-line-2);color:var(--bt-ink-2);font:inherit;font-size:12px;cursor:pointer;transition:background-color .12s ease,color .12s ease,${spring(SPRING_TAP, "scale")}}
.bt-member-stop:hover{background:var(--bt-active);color:var(--bt-ink)}
.bt-member-stop:active:not(:disabled){scale:.94}
.bt-member-stop:disabled{opacity:.5;cursor:default}
.bt-member-cards{display:flex;flex-direction:column;gap:6px;padding:2px 8px 8px 50px}
.bt-mw-card{display:flex;flex-direction:column;gap:4px;padding:10px 12px;border-radius:12px;background:var(--bt-hover);font-size:12px;line-height:17px;color:var(--bt-ink-2);animation:bt-rise .2s ease-out backwards}
.bt-mw-tool{font-weight:600;color:var(--bt-ink)}
.bt-mw-text{color:var(--bt-ink);overflow-wrap:anywhere}
.bt-mw-reason{overflow-wrap:anywhere;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}
.bt-mw-code{display:block;padding:4px 8px;border-radius:6px;background:var(--bt-main);font:11px/16px ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;color:var(--bt-ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.bt-mw-actions{display:flex;justify-content:flex-end;gap:6px;margin-top:4px}
.bt-mw-actions>button{height:28px;padding:0 12px;font-size:12px}
.bt-mw-actions>button:disabled{opacity:.5;cursor:default}
@media (prefers-reduced-motion:reduce){.bt-mw-pill,.bt-mw-face,.bt-mw-label,.bt-member,.bt-mw-card{animation:none}.bt-mw-pill{transition:background-color .12s ease}}
`;

