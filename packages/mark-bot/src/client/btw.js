// src/client/btw.js
var import_react30 = require("react");
var mdLabels2 = () => ({ code: { copyLabel: t("Copy"), copiedLabel: t("Copied") }, footnotes: t("Footnotes") });
function failureText(card) {
  const raw = typeof card.error === "string" ? card.error : card.error?.message;
  const text = typeof raw === "string" ? raw.trim() : "";
  return text !== "" ? hostText(text) : t("Could not answer.");
}
function stampOf(card) {
  const time = Number.isFinite(card.finishedAt) ? card.finishedAt : card.createdAt;
  return Number.isFinite(time) ? time : void 0;
}
function BtwCardView({ card, compact: compact2 = false, sessionId, actions, onDeleted }) {
  const [open, setOpen] = (0, import_react30.useState)(card?.status !== "answering");
  const [deleting, setDeleting] = (0, import_react30.useState)(false);
  (0, import_react30.useEffect)(() => {
    if (card?.status && card.status !== "answering") setOpen(true);
  }, [card?.status]);
  if (!card) return null;
  const question = typeof card.question === "string" ? card.question : "";
  const answer = typeof card.answer === "string" ? card.answer : "";
  const when3 = stampOf(card);
  const answering = card.status === "answering";
  const remove = async () => {
    if (deleting) return;
    setDeleting(true);
    try {
      const result = await actions.deleteBtw(card.partId ?? sessionId, card.id);
      if (result?.deleted) onDeleted?.(card.id);
      else setDeleting(false);
    } catch (error) {
      actions.reportError(error, "btw-delete");
      setDeleting(false);
    }
  };
  return (0, import_react30.createElement)(
    "div",
    {
      className: compact2 ? "bt-btw bt-btw-compact" : "bt-btw",
      "data-open": open || void 0,
      "data-status": card.status,
      role: "region",
      "aria-label": t("Side chat")
    },
    (0, import_react30.createElement)(
      "div",
      { className: "bt-btw-head" },
      (0, import_react30.createElement)(
        "button",
        {
          type: "button",
          className: "bt-btw-toggle",
          "aria-expanded": open,
          onClick: () => setOpen((value) => !value)
        },
        (0, import_react30.createElement)("span", { className: "bt-btw-chevron", "aria-hidden": true }),
        (0, import_react30.createElement)("span", { className: "bt-btw-q" }, question)
      ),
      when3 !== void 0 ? (0, import_react30.createElement)("time", { className: "bt-btw-time", dateTime: new Date(when3).toISOString() }, messageClock(when3)) : null,
      answering ? (0, import_react30.createElement)("span", { className: "bt-shimmer" }, t("Answering…")) : null,
      card.status === "cancelled" ? (0, import_react30.createElement)("span", { className: "bt-btw-status" }, t("Cancelled")) : null,
      (0, import_react30.createElement)("button", {
        type: "button",
        className: "bt-icon-btn bt-btw-delete",
        disabled: deleting,
        "aria-label": t("Delete side chat"),
        title: t("Delete side chat"),
        onClick: () => {
          void remove();
        }
      }, (0, import_react30.createElement)(CloseIcon))
    ),
    (0, import_react30.createElement)("p", { className: "bt-btw-note" }, t("Answered from progress so far; nothing was run")),
    open ? (0, import_react30.createElement)(
      "div",
      { className: "bt-btw-body" },
      card.status === "failed" ? (0, import_react30.createElement)("p", { className: "bt-btw-fail" }, failureText(card)) : null,
      answer !== "" ? (0, import_react30.createElement)("div", { className: "bt-btw-answer" }, (0, import_react30.createElement)(import_dsh_client_ui_primitives.MarkdownText, { text: answer, labels: mdLabels2(), variant: "compact" })) : null
    ) : null
  );
}
function useTurnFacts(sessionId, actions) {
  const [facts, setFacts] = (0, import_react30.useState)(() => actions.turnFacts(sessionId));
  (0, import_react30.useEffect)(() => {
    let live = true;
    const read = () => {
      if (!live) return;
      const next = actions.turnFacts(sessionId);
      setFacts((current) => current.turns === next.turns && current.openTurn === next.openTurn ? current : next);
    };
    read();
    const off = actions.watchTurns(sessionId, read);
    return () => {
      live = false;
      off();
    };
  }, [sessionId, actions]);
  return facts;
}
function BtwDock({ sessionId, useRoster, actions }) {
  const roster = useRoster((value) => value);
  const facts = useTurnFacts(sessionId, actions);
  const cards = dockCards(sessionCards(roster, sessionId), facts);
  if (cards.length === 0) return null;
  return (0, import_react30.createElement)("div", { className: "bt-btw-dock" }, cards.map((card) => (0, import_react30.createElement)(BtwCardView, { key: card.id, card, compact: true, sessionId, actions })));
}
function BtwTurnTail({ turn, sessionId, useRoster, actions }) {
  const roster = useRoster((value) => value);
  const facts = useTurnFacts(sessionId, actions);
  const cards = tailCards(sessionCards(roster, sessionId), turn, facts?.turns);
  if (cards.length === 0) return null;
  return (0, import_react30.createElement)("div", { className: "bt-btw-stack" }, cards.map((card) => (0, import_react30.createElement)(BtwCardView, { key: card.id, card, sessionId, actions })));
}

// src/shared/im-platforms.js
var IM_PLATFORMS = [
  {
    id: "telegram",
    name: "Telegram",
    fields: [{ key: "token", label: "Bot token", secret: true }],
    buttons: true,
    groups: true,
    help: "https://t.me/BotFather"
  },
  {
    id: "weixin",
    name: "WeChat",
    fields: [],
    buttons: false,
    groups: false,
    login: "qr"
  },
  {
    id: "feishu",
    name: "Feishu / Lark",
    fields: [
      { key: "domain", label: "Edition", options: [["feishu", "Feishu"], ["lark", "Lark"]] },
      { key: "appId", label: "App ID" },
      { key: "appSecret", label: "App Secret", secret: true }
    ],
    buttons: true,
    groups: true
  },
  {
    id: "dingtalk",
    name: "DingTalk",
    fields: [
      { key: "clientId", label: "Client ID" },
      { key: "clientSecret", label: "Client Secret", secret: true }
    ],
    buttons: false,
    groups: true
  },
  {
    id: "wecom",
    name: "WeCom",
    fields: [
      { key: "botId", label: "Bot ID" },
      { key: "secret", label: "Secret", secret: true }
    ],
    buttons: true,
    groups: true
  },
  {
    id: "qq",
    name: "QQ",
    fields: [
      { key: "appId", label: "App ID" },
      { key: "appSecret", label: "App Secret", secret: true }
    ],
    buttons: false,
    groups: true
  },
  {
    id: "discord",
    name: "Discord",
    fields: [{ key: "token", label: "Bot token", secret: true }],
    buttons: true,
    groups: true
  },
  {
    id: "slack",
    name: "Slack",
    fields: [
      { key: "appToken", label: "App-Level Token", secret: true, hint: "xapp-" },
      { key: "botToken", label: "Bot Token", secret: true, hint: "xoxb-" }
    ],
    buttons: true,
    groups: true
  }
];
var imPlatform = (id) => IM_PLATFORMS.find((platform) => platform.id === id);
var viaOf = (source) => typeof source?.rpcId === "string" && source.rpcId.startsWith("im:") ? source.rpcId.split(":")[1] : void 0;

