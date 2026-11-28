// src/client/handoff-card.js
var import_react10 = require("react");
var titleOf = (reason) => {
  switch (reason) {
    case "login":
      return t("Sign-in needed");
    case "payment":
      return t("Payment needed");
    case "captcha":
      return t("Verification needed");
    default:
      return t("Help needed in the browser");
  }
};
function hostOf(url) {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
}
function useSiteHost(hooks, botId) {
  const tabId = hooks.useBrowserTabs?.((map) => map[botId]?.active ?? null) ?? null;
  const url = hooks.useBrowserPages?.((map) => tabId == null ? "" : map[tabId]?.url ?? "") ?? "";
  return hostOf(url);
}
function PendingHandoff({ sessionId, bot, hold, hooks, actions, inline }) {
  const [closed, setClosed] = (0, import_react10.useState)(false);
  const busyRef = (0, import_react10.useRef)(false);
  const titleId = (0, import_react10.useId)();
  const keep = useDockHold(sessionId, "handoff", hold.callId, actions, inline);
  const host = useSiteHost(hooks, bot.id);
  const taken = hold.by === "user";
  const run2 = (make, close) => {
    if (busyRef.current) return;
    busyRef.current = true;
    keep();
    if (close) setClosed(true);
    void Promise.resolve().then(make).catch((error) => {
      setClosed(false);
      actions.reportError?.(error, "handoff");
    }).finally(() => {
      busyRef.current = false;
    });
  };
  const answer = (outcome) => run2(() => actions.browserGiveBack(bot.id, { callId: hold.callId, outcome }), true);
  const takeOver = () => run2(async () => {
    await actions.browserTakeover(bot.id);
    actions.openBrowser?.(bot.id);
  }, false);
  return (0, import_react10.createElement)(
    "div",
    {
      className: inline ? "bt-q-inline" : "bt-q-dock",
      style: closed ? { display: "none" } : void 0,
      onFocusCapture: keep,
      onPointerDownCapture: keep
    },
    (0, import_react10.createElement)(
      "section",
      { className: inline ? "bt-q bt-handoff" : "bt-q bt-q-raised bt-handoff", role: "group", "aria-labelledby": titleId },
      (0, import_react10.createElement)(
        "div",
        { className: "bt-q-head" },
        (0, import_react10.createElement)(
          "div",
          { className: "bt-q-text" },
          (0, import_react10.createElement)("p", { className: "bt-q-title", id: titleId }, titleOf(hold.reason)),
          hold.note ? (0, import_react10.createElement)("div", { className: "bt-q-detail" }, hold.note) : null,
          host ? (0, import_react10.createElement)("div", { className: "bt-handoff-site" }, (0, import_react10.createElement)(GlobeIcon), (0, import_react10.createElement)("span", null, host)) : null,
          taken ? (0, import_react10.createElement)(
            "div",
            { className: "bt-handoff-state", role: "status" },
            (0, import_react10.createElement)("span", { className: "bt-handoff-dot", "aria-hidden": true }),
            t("You control this browser")
          ) : null
        )
      ),
      (0, import_react10.createElement)(
        "div",
        { className: "bt-q-foot" },
        (0, import_react10.createElement)("button", { type: "button", className: "bt-q-btn", onClick: () => answer("skip") }, t("Skip")),
        taken ? null : (0, import_react10.createElement)("button", { type: "button", className: "bt-q-btn", onClick: takeOver }, t("Take over")),
        (0, import_react10.createElement)("button", { type: "button", className: "bt-q-submit", onClick: () => answer("done") }, t("I'm done"))
      )
    )
  );
}
function HandoffCall({ sessionId, callId, roster, actions, heldCards, hooks }) {
  const bot = roster.byId[sessionId];
  const hold = hooks.useBrowserHolds?.((map) => bot ? map[bot.id] : void 0);
  if (!bot || hold?.callId !== callId || !actions.browserGiveBack) return (0, import_react10.createElement)(CellEmpty, { className: "bt-q-gone" });
  if (heldCards?.[heldCardKey("handoff", callId)] > 0) return (0, import_react10.createElement)(CellEmpty);
  return (0, import_react10.createElement)(PendingHandoff, { key: callId, sessionId, bot, hold, hooks, actions, inline: true });
}
function HandoffDock({ sessionId, useRoster, useCards, useHeldCards, useBrowserHolds, useBrowserTabs, useBrowserPages, actions }) {
  const bot = useRoster((value) => value.byId[sessionId]);
  const hold = useBrowserHolds?.((map) => bot ? map[bot.id] : void 0);
  const drawn = useCards?.((state) => state[sessionId]?.[hold?.callId] > 0) === true;
  const held = useHeldCards?.((state) => state[sessionId]?.[heldCardKey("handoff", hold?.callId)] > 0) === true;
  if (!bot || hold?.callId === void 0 || !actions.browserGiveBack || drawn && !held) return null;
  return (0, import_react10.createElement)(PendingHandoff, {
    key: JSON.stringify([sessionId, hold.callId]),
    sessionId,
    bot,
    hold,
    hooks: { useBrowserTabs, useBrowserPages },
    actions,
    inline: false
  });
}
function SettledHandoff({ handoff }) {
  const skipped = handoff.outcome === "skipped";
  const returned = handoff.outcome === "returned";
  const title = titleOf(handoff.reason);
  return (0, import_react10.createElement)(
    "div",
    { className: "bt-q-inline" },
    (0, import_react10.createElement)(
      "div",
      { className: skipped ? "bt-q bt-q-settled bt-q-dismissed" : "bt-q bt-q-settled", role: "group", "aria-label": title },
      (0, import_react10.createElement)(
        "div",
        { className: "bt-q-head" },
        (0, import_react10.createElement)("div", { className: "bt-q-text" }, (0, import_react10.createElement)("p", { className: "bt-q-title" }, title)),
        skipped || returned ? (0, import_react10.createElement)("span", { className: "bt-q-badge" }, t(skipped ? "Skipped" : "Returned")) : (0, import_react10.createElement)("span", { className: "bt-q-check", title: t("Done") }, (0, import_react10.createElement)(CheckIcon))
      )
    )
  );
}
var HANDOFF_CSS = `
.bt-handoff .bt-q-detail{overflow-wrap:anywhere}
.bt-handoff-site{display:flex;align-items:center;gap:4px;min-width:0;margin-top:4px;font-size:12px;line-height:17px;color:var(--bt-ink-2)}
.bt-handoff-site svg{flex:none;width:12px;height:12px}
.bt-handoff-site span{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.bt-handoff-state{display:flex;align-items:center;gap:6px;margin-top:6px;font-size:13px;line-height:18px;color:var(--bt-ink-2)}
.bt-handoff-dot{flex:none;width:6px;height:6px;border-radius:50%;corner-shape:round;background:var(--bt-green)}
.bt-handoff.bt-q-raised .bt-q-head{padding-bottom:12px}
.bt-handoff .bt-q-foot{flex-wrap:wrap}
`;

