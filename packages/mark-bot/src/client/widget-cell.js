// src/client/widget-cell.js
var import_react16 = require("react");
var viewT = (key, params) => key === "Send" ? t("Send to Bot") : t(key, params);
var VIEW_UI = { t: viewT, Markdown: import_dsh_client_ui_primitives.MarkdownText };
var Card = (props) => (0, import_react16.createElement)(ViewUi.Provider, { value: VIEW_UI }, (0, import_react16.createElement)(WidgetCard, props));
var ViewCard = Card;
var withUi = (Component2) => (props) => (0, import_react16.createElement)(ViewUi.Provider, { value: VIEW_UI }, (0, import_react16.createElement)(Component2, props));
var WidgetView2 = withUi(WidgetView);
var ViewMenuList2 = withUi(ViewMenuList);
function PendingView({ sessionId, view, actions, inline }) {
  const [answered, setAnswered] = (0, import_react16.useState)(null);
  const busyRef = (0, import_react16.useRef)(false);
  const hold = useDockHold(sessionId, "view", view.id, actions, inline);
  const flying = answered === view.id;
  const run2 = (make) => {
    if (busyRef.current) return;
    busyRef.current = true;
    hold();
    setAnswered(view.id);
    void Promise.resolve().then(make).catch(() => setAnswered(null)).finally(() => {
      busyRef.current = false;
    });
  };
  const onSubmit = (action, values) => run2(() => actions.answerView(sessionId, view.id, action, values));
  const onDismiss = () => run2(() => actions.dismissView(sessionId));
  return (0, import_react16.createElement)(
    "div",
    { className: inline ? "bt-q-inline" : "bt-q-dock", style: flying ? { display: "none" } : void 0, onFocusCapture: hold, onPointerDownCapture: hold },
    (0, import_react16.createElement)(Card, { key: view.id, title: view.title ?? "", view: view.view, onSubmit, onDismiss, busy: flying, raised: !inline })
  );
}
function WidgetCell({ sessionId, callId, args, done, isError, roster, actions, heldCards }) {
  const record = roster.views?.[sessionId];
  if (record !== void 0 && (record.callSessionId ?? sessionId) === sessionId && record.callId === callId) {
    if (heldCards?.[heldCardKey("view", record.id)] > 0) return (0, import_react16.createElement)(CellEmpty);
    return (0, import_react16.createElement)(PendingView, { sessionId, view: record, actions, inline: true });
  }
  if (done && isError) return (0, import_react16.createElement)(CellEmpty, { className: "bt-q-gone" });
  const shown = checkShownView(args?.text?.("title"), args?.value?.("view"));
  if (shown.error !== void 0) return (0, import_react16.createElement)(CellEmpty, { className: "bt-q-gone" });
  if (shown.interactive || args?.value?.("await_reply") === true) {
    const closed = callId === void 0 ? void 0 : roster.closedCards?.[sessionId]?.[callId];
    if (closed === void 0) return (0, import_react16.createElement)(CellEmpty, { className: "bt-q-gone" });
    return (0, import_react16.createElement)(ClosedView, { title: shown.title, closed });
  }
  return (0, import_react16.createElement)("div", { className: "bt-q-inline" }, (0, import_react16.createElement)(Card, { title: shown.title, view: shown.view }));
}
function ClosedView({ title, closed }) {
  return (0, import_react16.createElement)("div", { className: "bt-q-inline" }, (0, import_react16.createElement)(SettledQuestion, { question: { question: title || t("View") }, closed }));
}
function WidgetDock({ sessionId, useRoster, useCards, useHeldCards, actions }) {
  const view = useRoster((value) => value.views?.[sessionId]);
  const drawn = useCards?.((state) => state[sessionId]?.[view?.callId] > 0) === true;
  const held = useHeldCards?.((state) => state[sessionId]?.[heldCardKey("view", view?.id)] > 0) === true;
  const inPart = (view?.callSessionId ?? sessionId) === sessionId;
  if (view === void 0 || inPart && view.callId && drawn && !held) return null;
  return (0, import_react16.createElement)(PendingView, { sessionId, view, actions, inline: false });
}
function AnsweredView2({ node }) {
  const data = node.data ?? {};
  let payload = null;
  if (Array.isArray(data.views)) payload = data;
  else {
    try {
      payload = typeof data.text === "string" ? JSON.parse(data.text) : null;
    } catch {
      payload = null;
    }
    if (payload?.kind !== "answer_to_pending_view") payload = null;
  }
  const view = payload?.views?.[0];
  if (view === null || typeof view !== "object" || view.view === void 0) return (0, import_react16.createElement)(CellEmpty);
  const answers = Array.isArray(payload.answers) ? payload.answers : [];
  const answer = answers.find((entry) => entry?.id === view.id) ?? answers[0] ?? null;
  return (0, import_react16.createElement)("div", { className: "bt-q-inline" }, (0, import_react16.createElement)(Card, { title: view.title ?? "", view: view.view, settled: true, answer }));
}
function AnsweredReply({ node }) {
  const data = node?.data ?? {};
  if (Array.isArray(data.views) && data.views.length > 0) return (0, import_react16.createElement)(AnsweredView2, { node });
  if (typeof data.handoff?.reason === "string") return (0, import_react16.createElement)(SettledHandoff, { handoff: data.handoff });
  if (!Array.isArray(data.questions) || data.questions.length === 0) {
    let parsed = null;
    try {
      parsed = typeof data.text === "string" ? JSON.parse(data.text) : null;
    } catch {
      parsed = null;
    }
    if (parsed?.kind === "answer_to_pending_view") return (0, import_react16.createElement)(AnsweredView2, { node });
    if (parsed?.kind === "answer_to_pending_handoff" && typeof parsed.reason === "string") {
      const reply = { reason: parsed.reason, note: parsed.note ?? "", outcome: parsed.outcome };
      return parsed.tool === "computer_handoff" ? (0, import_react16.createElement)(SettledComputerHandoff, { handoff: reply }) : (0, import_react16.createElement)(SettledHandoff, { handoff: reply });
    }
  }
  return (0, import_react16.createElement)(AnsweredCell, { node });
}
var WIDGET_CSS2 = `${DEEP_VIEW_CSS}
body{
--dv-ink:var(--bt-ink);--dv-ink-2:var(--bt-ink-2);--dv-ink-3:var(--bt-ink-3);
--dv-line:var(--bt-line);--dv-line-2:var(--bt-line-2);
--dv-card:var(--bt-card);--dv-main:var(--bt-main);
--dv-hover:var(--bt-hover);--dv-active:var(--bt-active);
--dv-accent:var(--bt-accent);--dv-accent-ink:var(--bt-accent-ink);
--dv-green:var(--bt-green);--dv-star:var(--bt-star);--dv-danger:var(--bt-danger);
--dv-knob:var(--bt-knob);--dv-tag-bg:var(--bt-tag-bg);
--dv-ink-tangerine:var(--bt-ink-tangerine);--dv-ink-green:var(--bt-ink-green);
--dv-ink-violet:var(--bt-ink-violet);--dv-ink-sky:var(--bt-ink-sky);
--dv-ink-rose:var(--bt-ink-rose);--dv-ink-yellow:var(--bt-ink-yellow);
--dv-ink-cyan:var(--bt-ink-cyan);--dv-ink-magenta:var(--bt-ink-magenta)}
.bt-q-inline .dv-view{margin:0;width:100%;max-width:min(100%,max(calc(var(--bt-msg-w,.8) * 100%),560px));order:0}
.bt-q-inline .dv-q{margin:0;max-width:min(550px,86%);order:0}
body[data-bt-layout=flat] .bt-q-inline .dv-view{max-width:calc(var(--bt-flat-w,1) * 100%)}
.bt-q-inline:has(>.dv-view-bare){margin:8px 0 12px}
/* An answered options view keeps only the chosen rows, each under its card letter
   (a counter, since the core draws no letters on a settled card), like mark-bot's
   own answered question card. Unchosen rows stay in the flow, invisible and
   zero-height, so they still count their letters. */
.dv-q-settled .dv-q-list:has(.dv-q-check){counter-reset:bt-opt}
.dv-q-settled .dv-q-list:has(.dv-q-check)>.dv-q-opt{counter-increment:bt-opt;gap:16px;align-items:center}
.dv-q-settled .dv-q-list:has(.dv-q-check)>.dv-q-opt:not(:has(.dv-q-check)){visibility:hidden;height:0;min-height:0;padding-block:0;overflow:hidden}
.dv-q-settled .dv-q-list:has(.dv-q-check)>.dv-q-opt::before{content:counter(bt-opt,upper-alpha);position:static;inset:auto;opacity:1;flex:none;width:24px;height:24px;border-radius:8px;background:var(--bt-accent);color:var(--bt-accent-ink);font-size:12px;line-height:24px;font-weight:500;text-align:center}
.dv-q-settled .dv-q-list:has(.dv-q-check)>.dv-q-opt .dv-q-label{color:var(--bt-ink)}
.dv-q-settled .dv-q-list:has(.dv-q-check)>.dv-q-opt .dv-q-desc,.dv-q-settled .dv-q-list:has(.dv-q-check) .dv-q-check{display:none}
/* A row of segmented options is only as wide as its labels; at phone widths a
   few longer ones would spill past the card. Let them wrap and let a label wrap
   inside its own button instead. */
.dv-seg.dv-view-seg{flex-wrap:wrap}
.dv-seg.dv-view-seg button{flex:0 1 auto;height:auto;min-height:30px;min-width:0;padding-block:5px;white-space:normal;overflow-wrap:anywhere}
`;

