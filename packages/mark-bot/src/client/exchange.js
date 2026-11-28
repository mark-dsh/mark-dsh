// src/client/exchange.js
var import_react57 = require("react");
var SHEET_EXIT_MS = 220;
function ExchangeDialog({ pair, paneLeft, roster, actions }) {
  const [entries2, setEntries] = (0, import_react57.useState)(null);
  const [leaving, setLeaving] = (0, import_react57.useState)(false);
  const log = (0, import_react57.useRef)(null);
  const atEnd = (0, import_react57.useRef)(true);
  (0, import_react57.useLayoutEffect)(() => {
    if (entries2 !== null && atEnd.current && log.current) log.current.scrollTop = log.current.scrollHeight;
  }, [entries2]);
  const close = () => {
    if (leaving) return;
    setLeaving(true);
    setTimeout(() => actions.closeOverlay(), SHEET_EXIT_MS);
  };
  useEscape(close);
  (0, import_react57.useEffect)(() => {
    let stop = false;
    let timer;
    let seen = null;
    atEnd.current = true;
    setEntries(null);
    const load = async () => {
      const result = await actions.exchange(pair[0], pair[1]);
      if (stop) return;
      const key = JSON.stringify(result ?? []);
      if (key !== seen) {
        seen = key;
        setEntries(result ?? []);
      }
      timer = setTimeout(load, document.hidden ? 8e3 : 2e3);
    };
    void load();
    return () => {
      stop = true;
      clearTimeout(timer);
    };
  }, [pair[0], pair[1]]);
  const left = roster.byId[pair[0]];
  const right = roster.byId[pair[1]];
  const flat = layoutOf(roster.prefs) === "flat";
  let lastDay = 0;
  return (0, import_react57.createElement)(
    "div",
    { className: "bt-pane bt-exchange", style: { left: paneLeft }, "data-leaving": leaving || void 0 },
    (0, import_react57.createElement)(
      "div",
      { className: "bt-dialog", role: "dialog", "aria-label": t("Bot exchange") },
      (0, import_react57.createElement)("div", { className: "bt-head" }, (0, import_react57.createElement)(
        "span",
        { className: "bt-pill", style: { cursor: "default" } },
        left ? (0, import_react57.createElement)(BotMark, { bot: left, size: 22 }) : null,
        left?.name ?? "?",
        (0, import_react57.createElement)("span", { className: "bt-swap" }, "⇄"),
        right ? (0, import_react57.createElement)(BotMark, { bot: right, size: 22 }) : null,
        right?.name ?? "?"
      )),
      (0, import_react57.createElement)(
        "div",
        { ref: log, className: "bt-dialog-log", role: "log", "aria-label": t("Bot exchange transcript"), onScroll: (event) => {
          const node = event.currentTarget;
          atEnd.current = node.scrollHeight - node.scrollTop - node.clientHeight < 2;
        } },
        entries2 === null ? (0, import_react57.createElement)("div", { className: "bt-hint" }, t("Loading…")) : entries2.length === 0 ? (0, import_react57.createElement)("div", { className: "bt-hint" }, t("No messages yet")) : entries2.map((entry) => {
          const bot = roster.byId[entry.from] ?? { id: entry.from, name: t("You"), color: "gray" };
          const showDay = entry.time - lastDay > 30 * 60 * 1e3;
          lastDay = entry.time;
          const whole = entry.length === void 0 ? void 0 : { length: entry.length, load: () => actions.exchangeText(entry.id, entry.from, entry.to) };
          const lead = (0, import_react57.createElement)("span", { className: "bt-lead" }, (0, import_react57.createElement)(BotMark, { bot, size: 22 }));
          return (0, import_react57.createElement)(
            import_react57.Fragment,
            { key: entry.id },
            showDay ? (0, import_react57.createElement)("time", { className: "bt-time" }, dayLabel(entry.time)) : null,
            (0, import_react57.createElement)(
              "div",
              { className: "bt-group-msg" },
              (0, import_react57.createElement)("span", { className: "bt-group-name", style: flat ? void 0 : { color: inkText(colorOf(bot)) } }, flat ? lead : null, bot.name),
              (0, import_react57.createElement)(Bubbles, { texts: [stripLongNote(entry.text)], roster, selfId: bot.id, actions, whole, lead: flat ? null : lead })
            )
          );
        })
      ),
      (0, import_react57.createElement)("div", { className: "bt-dialog-foot" }, (0, import_react57.createElement)("button", { type: "button", className: "bt-soft", onClick: close }, t("Close Chat")))
    )
  );
}

