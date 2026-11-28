// src/client/im-page.js
var import_react42 = require("react");
var import_react_dom6 = require("react-dom");
var BRAND = { telegram: "telegram", weixin: "wechat", qq: "qq", discord: "discord", slack: "slack" };
var MONO = { feishu: "飞", dingtalk: "钉", wecom: "企" };
var GUIDES = {
  telegram: {
    link: ["https://t.me/BotFather", "BotFather"],
    steps: ["In Telegram, open @BotFather and send /newbot.", "Give the bot a name and a username.", "Paste the token that BotFather sends."]
  },
  weixin: {
    steps: ["Choose the Bot that answers.", "Scan the code with WeChat on your phone and confirm."]
  },
  feishu: {
    link: ["https://open.feishu.cn/app", "open.feishu.cn"],
    lark: ["https://open.larksuite.com/app", "open.larksuite.com"],
    steps: [
      "Create a custom app in the developer console and add the bot capability.",
      "Grant the permissions to read and send messages.",
      "Paste the App ID and App Secret from Credentials, then connect.",
      "Under Events & callbacks, receive events through a long connection, add the receive message event, and publish a version."
    ]
  },
  dingtalk: {
    link: ["https://open-dev.dingtalk.com/", "open-dev.dingtalk.com"],
    steps: ["Create an app in the developer console and add a robot.", "Set the robot to receive messages in Stream mode, then publish it.", "Paste the Client ID and Client Secret."]
  },
  wecom: {
    link: ["https://work.weixin.qq.com/", "work.weixin.qq.com"],
    steps: ["In WeCom, create an intelligent robot in API mode with a long connection.", "Paste the Bot ID and Secret."]
  },
  qq: {
    link: ["https://q.qq.com/qqbot/", "q.qq.com"],
    steps: ["Create a bot on the QQ Open Platform.", "Paste the App ID and App Secret from the development settings.", "Until the bot is published, add your QQ account to its sandbox."]
  },
  discord: {
    link: ["https://discord.com/developers/applications", "Developer Portal"],
    steps: ["Create an application in the Developer Portal and open Bot.", "Turn on Message Content Intent, then reset and copy the token.", "Invite the bot to your server with the bot scope."]
  },
  slack: {
    link: ["https://api.slack.com/apps", "api.slack.com"],
    steps: [
      "Create an app and turn on Socket Mode.",
      "Make an app-level token with connections:write.",
      "Add the scopes app_mentions:read, chat:write, im:history and files:read, and subscribe to app_mention and message.im.",
      "Install the app to the workspace and paste both tokens."
    ]
  }
};
var platformOf = (id) => IM_PLATFORMS.find((entry) => entry.id === id) ?? { id, name: id, fields: [] };
function ImMark({ id, size = 36 }) {
  const Brand = MARKS[BRAND[id]];
  return (0, import_react42.createElement)(
    "span",
    { className: "bt-app-icon bt-im-icon", style: { width: size, height: size }, "data-small": size < 30 || void 0 },
    Brand ? (0, import_react42.createElement)(Brand) : (0, import_react42.createElement)("span", { className: "bt-im-mono", style: { background: `var(--bt-im-${id}, var(--bt-ink-2))` }, "aria-hidden": true }, MONO[id] ?? id.slice(0, 1).toUpperCase())
  );
}
function stateOf(conn, status) {
  if (!conn.enabled) return "off";
  return status?.state === "ready" || status?.state === "error" || status?.state === "retrying" || status?.state === "connecting" ? status.state : "connecting";
}
function stateText(conn, status) {
  const state = stateOf(conn, status);
  if (state === "off") return t("Disabled");
  if (state === "ready") return t("Connected");
  if (state === "retrying") return t("Retrying…");
  if (state === "error") return t("Could not connect: {error}", { error: hostText(status.error ?? "") });
  return t("Connecting…");
}
var Dot = ({ state }) => (0, import_react42.createElement)("span", { className: "bt-im-dot", "data-state": state, "aria-hidden": true });
var Tick2 = ({ on }) => (0, import_react42.createElement)("span", { className: "bt-model-tick", "aria-hidden": true }, on ? (0, import_react42.createElement)(CheckIcon) : null);
function TargetMenu({ value, roster, rooms = false, label, onPick, disabled = false }) {
  const { isOpen, shownPlace, leaving, button, menu, open, close } = useAnchoredMenu();
  const bot = value?.botId !== void 0 ? roster.bots.find((entry) => entry.id === value.botId) : void 0;
  const room2 = value?.roomId !== void 0 ? roster.rooms.find((entry) => entry.id === value.roomId) : void 0;
  const pick2 = (next) => {
    close();
    onPick(next);
  };
  const shown = bot ? (0, import_react42.createElement)(BotAvatar, { bot, size: 20, badge: false, live: false }) : room2 ? (0, import_react42.createElement)("span", { className: "bt-im-room" }, (0, import_react42.createElement)(ChatsIcon)) : null;
  return (0, import_react42.createElement)(
    import_react42.Fragment,
    null,
    (0, import_react42.createElement)(
      "button",
      { ref: button, type: "button", className: "bt-model-trigger bt-im-target", "aria-haspopup": "menu", "aria-expanded": isOpen, "aria-label": label, disabled, onClick: () => isOpen ? close() : open() },
      shown,
      (0, import_react42.createElement)("span", { className: "bt-model-name" }, bot?.name ?? room2?.name ?? t("Not bound")),
      (0, import_react42.createElement)(Caret)
    ),
    shownPlace ? (0, import_react_dom6.createPortal)((0, import_react42.createElement)(
      "div",
      { ref: menu, className: `bt-menu bt-model-menu bt-im-menu${shownPlace.bottom !== void 0 ? " bt-menu-up" : ""}`, role: "menu", "aria-label": label, style: shownPlace, "data-leaving": leaving || void 0 },
      rooms ? (0, import_react42.createElement)("button", { type: "button", role: "menuitemradio", "aria-checked": !bot && !room2, onClick: () => pick2(null) }, (0, import_react42.createElement)("span", { className: "bt-menu-label" }, t("Not bound")), (0, import_react42.createElement)(Tick2, { on: !bot && !room2 })) : null,
      rooms ? (0, import_react42.createElement)("div", { className: "bt-model-group", role: "presentation" }, t("Bots")) : null,
      roster.bots.map((entry) => (0, import_react42.createElement)(
        "button",
        { key: entry.id, type: "button", role: "menuitemradio", "aria-checked": entry.id === bot?.id, onClick: () => pick2({ botId: entry.id }) },
        (0, import_react42.createElement)(BotAvatar, { bot: entry, size: 20, badge: false, live: false }),
        (0, import_react42.createElement)("span", { className: "bt-menu-label" }, entry.name),
        (0, import_react42.createElement)(Tick2, { on: entry.id === bot?.id })
      )),
      rooms && roster.rooms.length > 0 ? (0, import_react42.createElement)("div", { className: "bt-model-group", role: "presentation" }, t("Group chats")) : null,
      rooms ? roster.rooms.map((entry) => (0, import_react42.createElement)(
        "button",
        { key: entry.id, type: "button", role: "menuitemradio", "aria-checked": entry.id === room2?.id, onClick: () => pick2({ roomId: entry.id }) },
        (0, import_react42.createElement)("span", { className: "bt-im-room" }, (0, import_react42.createElement)(ChatsIcon)),
        (0, import_react42.createElement)("span", { className: "bt-menu-label" }, entry.name),
        (0, import_react42.createElement)(Tick2, { on: entry.id === room2?.id })
      )) : null
    ), document.body) : null
  );
}
function Row3({ label, children, className }) {
  return (0, import_react42.createElement)(
    "div",
    { className: className ? `bt-set-row ${className}` : "bt-set-row" },
    (0, import_react42.createElement)("span", { className: "bt-set-copy" }, label),
    (0, import_react42.createElement)("span", { className: "bt-set-control bt-im-control" }, children)
  );
}
function Subview2({ title, onBack, children }) {
  return (0, import_react42.createElement)(
    "div",
    { className: "bt-app-sub bt-im-sub" },
    (0, import_react42.createElement)(
      "div",
      { className: "bt-app-sub-head" },
      (0, import_react42.createElement)("button", { type: "button", className: "bt-icon-btn", "aria-label": t("Back"), onClick: onBack }, (0, import_react42.createElement)(ChevronLeftIcon)),
      (0, import_react42.createElement)("h3", null, title)
    ),
    children
  );
}
function Guide({ platform, domain }) {
  const guide = GUIDES[platform];
  if (!guide) return null;
  const link = platform === "feishu" && domain === "lark" ? guide.lark : guide.link;
  return (0, import_react42.createElement)(
    "div",
    { className: "bt-im-guide" },
    (0, import_react42.createElement)("ol", null, guide.steps.map((step) => (0, import_react42.createElement)("li", { key: step }, t(step)))),
    link ? (0, import_react42.createElement)("a", { className: "bt-connector-link", href: link[0], target: "_blank", rel: "noopener noreferrer" }, t("Open {site}", { site: link[1] })) : null
  );
}
var QUIET2 = 4;
function QrCode2({ text }) {
  const qr = qrcode_default(0, "M");
  qr.addData(text);
  qr.make();
  const count = qr.getModuleCount();
  const size = count + QUIET2 * 2;
  let path2 = "";
  for (let y = 0; y < count; y += 1) {
    for (let x = 0; x < count; x += 1) if (qr.isDark(y, x)) path2 += `M${x + QUIET2} ${y + QUIET2}h1v1h-1z`;
  }
  return (0, import_react42.createElement)(
    "svg",
    { className: "bt-im-qr", viewBox: `0 0 ${size} ${size}`, role: "img", "aria-label": t("Pairing QR code"), shapeRendering: "crispEdges" },
    (0, import_react42.createElement)("rect", { className: "bt-im-qr-paper", width: size, height: size }),
    (0, import_react42.createElement)("path", { className: "bt-im-qr-ink", d: path2 })
  );
}
function QrLogin({ actions, platform, botId, onDone }) {
  const [round, setRound] = (0, import_react42.useState)(0);
  const [login, setLogin] = (0, import_react42.useState)(null);
  const [status, setStatus] = (0, import_react42.useState)("waiting");
  const [error, setError] = (0, import_react42.useState)(null);
  (0, import_react42.useEffect)(() => {
    let live = true;
    setLogin(null);
    setStatus("waiting");
    setError(null);
    void (async () => {
      try {
        const started = await actions.imLoginStart({ platform, botId });
        if (!live) return;
        setLogin(started);
        for (; ; ) {
          const answer = await actions.imLoginWait({ platform, botId, loginId: started.loginId });
          if (!live) return;
          if (answer.status === "done") {
            onDone();
            return;
          }
          setStatus(answer.status);
          if (answer.status === "expired") return;
        }
      } catch (failure) {
        if (live) setError(failure?.message ?? String(failure));
      }
    })();
    return () => {
      live = false;
    };
  }, [botId, round]);
  const expired2 = status === "expired" || error !== null;
  const caption = error ? hostText(error) : status === "scanned" ? t("Scanned — confirm on the phone") : status === "expired" ? t("Code expired") : login ? t("Scan with WeChat") : t("Getting a code…");
  return (0, import_react42.createElement)(
    "div",
    { className: "bt-im-qr-box", "data-state": error ? "error" : status },
    (0, import_react42.createElement)(
      "div",
      { className: "bt-im-qr-frame" },
      login && !expired2 ? (0, import_react42.createElement)(QrCode2, { text: login.qr }) : (0, import_react42.createElement)("span", { className: "bt-im-qr-blank", "aria-hidden": true }),
      status === "scanned" ? (0, import_react42.createElement)("span", { className: "bt-im-qr-done", "aria-hidden": true }, (0, import_react42.createElement)(CheckIcon)) : null
    ),
    (0, import_react42.createElement)("p", { className: "bt-im-qr-caption", role: error ? "alert" : "status" }, caption),
    expired2 ? (0, import_react42.createElement)("button", { type: "button", className: "bt-soft bt-soft-sm", onClick: () => setRound((value) => value + 1) }, t("Get a new code")) : null
  );
}
function AddView({ platform, roster, actions, onBack }) {
  const shown = platformOf(platform);
  const [fields, setFields] = (0, import_react42.useState)({});
  const [botId, setBotId] = (0, import_react42.useState)(roster.bots[0]?.id ?? "");
  const [busy, setBusy] = (0, import_react42.useState)(false);
  const [error, setError] = (0, import_react42.useState)(null);
  const set = (key, value) => setFields((current) => ({ ...current, [key]: value }));
  const missing = shown.fields.some((field) => !field.options && String(fields[field.key] ?? "").trim() === "");
  const add = () => {
    if (busy || botId === "" || missing) return;
    setBusy(true);
    setError(null);
    void Promise.resolve(actions.imAdd({ platform, botId, fields })).then(() => onBack()).catch((failure) => setError(failure?.message ?? String(failure))).finally(() => setBusy(false));
  };
  const fieldRow = (field) => {
    if (field.options) {
      const value = fields[field.key] ?? field.options[0][0];
      return (0, import_react42.createElement)(
        Row3,
        { key: field.key, label: t(field.label) },
        (0, import_react42.createElement)(
          Segmented,
          { label: t(field.label), value },
          field.options.map(([id, label2]) => (0, import_react42.createElement)("button", { key: id, type: "button", "aria-pressed": value === id, onClick: () => set(field.key, id) }, t(label2)))
        )
      );
    }
    const label = t(field.label);
    return (0, import_react42.createElement)(
      Row3,
      { key: field.key, label, className: "bt-im-field" },
      field.secret ? (0, import_react42.createElement)("span", { className: "bt-q-field bt-secret-field bt-im-secret" }, (0, import_react42.createElement)(MaskedInput, { value: fields[field.key] ?? "", onChange: (value) => set(field.key, value), onEnter: add, label: field.hint ? `${field.hint}…` : label })) : (0, import_react42.createElement)("input", { className: "bt-input", "aria-label": label, placeholder: label, spellCheck: false, autoComplete: "off", value: fields[field.key] ?? "", onChange: (event) => set(field.key, event.target.value), onKeyDown: (event) => {
        if (event.key === "Enter" && !event.nativeEvent.isComposing) add();
      } })
    );
  };
  return (0, import_react42.createElement)(
    Subview2,
    { title: t(shown.name), onBack },
    (0, import_react42.createElement)("div", { className: "bt-im-hero" }, (0, import_react42.createElement)(ImMark, { id: platform, size: 44 }), (0, import_react42.createElement)(Guide, { platform, domain: fields.domain })),
    (0, import_react42.createElement)(
      "div",
      { className: "bt-set-card bt-im-form" },
      (0, import_react42.createElement)(Row3, { label: t("Talks to") }, (0, import_react42.createElement)(TargetMenu, { value: botId ? { botId } : null, roster, label: t("Talks to"), onPick: (next) => next?.botId && setBotId(next.botId) })),
      shown.login === "qr" ? null : shown.fields.map(fieldRow),
      shown.login === "qr" ? (0, import_react42.createElement)("div", { className: "bt-im-qr-row" }, (0, import_react42.createElement)(QrLogin, { actions, platform, botId, onDone: onBack })) : null,
      shown.login === "qr" ? null : (0, import_react42.createElement)(
        "div",
        { className: "bt-im-foot" },
        error ? (0, import_react42.createElement)("span", { className: "bt-im-error", role: "alert" }, hostText(error)) : (0, import_react42.createElement)("span"),
        (0, import_react42.createElement)("button", { type: "button", className: "bt-send bt-soft-sm", disabled: busy || botId === "" || missing, onClick: add }, busy ? t("Connecting…") : t("Connect"))
      )
    )
  );
}
function chatName(conn, key, chat) {
  if (chat.title) return chat.title;
  return conn.paired.find((entry) => entry.id === key)?.name ?? t("Direct message");
}
function Initial({ name }) {
  return (0, import_react42.createElement)("span", { className: "bt-im-initial", "aria-hidden": true }, String(name || "?").replace(/^@/, "").slice(0, 1).toUpperCase());
}
function Requests({ conn, run: run2, busy, actions, withSource = false }) {
  return conn.requests.map((request) => (0, import_react42.createElement)(
    "div",
    { key: `${conn.id}:${request.id}`, className: "bt-set-row bt-im-request" },
    (0, import_react42.createElement)(Initial, { name: request.name }),
    (0, import_react42.createElement)(
      "span",
      { className: "bt-set-copy" },
      (0, import_react42.createElement)("span", { className: "bt-im-name" }, request.name),
      withSource ? (0, import_react42.createElement)("span", { className: "bt-set-hint" }, t("Wants to talk through {bot}", { bot: t(conn.account?.name ?? platformOf(conn.platform).name) })) : null
    ),
    (0, import_react42.createElement)(
      "span",
      { className: "bt-set-control" },
      (0, import_react42.createElement)("button", { type: "button", className: "bt-soft bt-soft-sm", disabled: busy, onClick: () => run2(actions.imPair(conn.id, request.id, false)) }, t("Deny")),
      (0, import_react42.createElement)("button", { type: "button", className: "bt-send bt-soft-sm", disabled: busy, onClick: () => run2(actions.imPair(conn.id, request.id, true)) }, t("Allow"))
    )
  ));
}
function useRun() {
  const [busy, setBusy] = (0, import_react42.useState)(false);
  const [error, setError] = (0, import_react42.useState)(null);
  const run2 = (task) => {
    setBusy(true);
    setError(null);
    return Promise.resolve(task).catch((failure) => setError(failure?.message ?? String(failure))).finally(() => setBusy(false));
  };
  return { busy, error, run: run2 };
}
function DetailView({ conn, status, roster, actions, onBack }) {
  const shown = platformOf(conn.platform);
  const { busy, error, run: run2 } = useRun();
  const [confirm, setConfirm] = (0, import_react42.useState)(null);
  const state = stateOf(conn, status);
  const ask = (key, task) => {
    if (confirm !== key) {
      setConfirm(key);
      return;
    }
    setConfirm(null);
    void run2(task());
  };
  const chats = Object.entries(conn.chats ?? {});
  return (0, import_react42.createElement)(
    Subview2,
    { title: t(conn.account?.name ?? shown.name), onBack },
    error ? (0, import_react42.createElement)("div", { className: "bt-im-banner", role: "alert" }, hostText(error)) : null,
    (0, import_react42.createElement)(
      "div",
      { className: "bt-set-card" },
      (0, import_react42.createElement)(
        "div",
        { className: "bt-set-row bt-im-head", "data-state": state },
        (0, import_react42.createElement)(ImMark, { id: conn.platform, size: 40 }),
        (0, import_react42.createElement)(
          "span",
          { className: "bt-set-copy" },
          (0, import_react42.createElement)("span", { className: "bt-im-title" }, t(conn.account?.name ?? shown.name)),
          (0, import_react42.createElement)("span", { className: "bt-im-status" }, (0, import_react42.createElement)(Dot, { state }), `${t(shown.name)} · ${stateText(conn, status)}`)
        ),
        (0, import_react42.createElement)(
          "span",
          { className: "bt-set-control" },
          state === "error" ? (0, import_react42.createElement)("button", { type: "button", className: "bt-soft bt-soft-sm", disabled: busy, onClick: () => run2(actions.imRetry(conn.id)) }, t("Try again")) : null,
          (0, import_react42.createElement)(Switch, { on: conn.enabled, label: t("Enabled"), disabled: busy, onChange: (on) => run2(actions.imUpdate(conn.id, { enabled: on })) })
        )
      ),
      (0, import_react42.createElement)(Row3, { label: t("Talks to") }, (0, import_react42.createElement)(TargetMenu, { value: conn.botId ? { botId: conn.botId } : null, roster, label: t("Talks to"), disabled: busy, onPick: (next) => next?.botId && run2(actions.imUpdate(conn.id, { botId: next.botId })) }))
    ),
    conn.requests.length > 0 ? (0, import_react42.createElement)(
      "section",
      { className: "bt-set-section" },
      (0, import_react42.createElement)("h3", null, t("Waiting for approval")),
      (0, import_react42.createElement)("div", { className: "bt-set-card bt-im-attn" }, (0, import_react42.createElement)(Requests, { conn, run: run2, busy, actions }))
    ) : null,
    (0, import_react42.createElement)(
      "section",
      { className: "bt-set-section" },
      (0, import_react42.createElement)("h3", null, t("Accounts")),
      (0, import_react42.createElement)(
        "div",
        { className: "bt-set-card" },
        conn.paired.length === 0 ? (0, import_react42.createElement)("div", { className: "bt-set-row" }, (0, import_react42.createElement)("span", { className: "bt-set-hint" }, t("Send the IM bot a message to connect your account"))) : conn.paired.map((entry) => (0, import_react42.createElement)(
          "div",
          { key: entry.id, className: "bt-set-row" },
          (0, import_react42.createElement)(Initial, { name: entry.name }),
          (0, import_react42.createElement)("span", { className: "bt-set-copy" }, (0, import_react42.createElement)("span", { className: "bt-im-name" }, entry.name)),
          (0, import_react42.createElement)("button", { type: "button", className: "bt-mini bt-im-danger", "data-confirm": confirm === `p:${entry.id}` || void 0, disabled: busy, onClick: () => ask(`p:${entry.id}`, () => actions.imUnpair(conn.id, entry.id)) }, confirm === `p:${entry.id}` ? t("Remove?") : t("Remove"))
        ))
      )
    ),
    chats.length > 0 ? (0, import_react42.createElement)(
      "section",
      { className: "bt-set-section" },
      (0, import_react42.createElement)("h3", null, t("Chats")),
      (0, import_react42.createElement)(
        "div",
        { className: "bt-set-card" },
        chats.map(([key, chat]) => (0, import_react42.createElement)(
          "div",
          { key, className: "bt-set-row bt-im-chat" },
          (0, import_react42.createElement)(
            "span",
            { className: "bt-set-copy bt-im-chat-name" },
            (0, import_react42.createElement)("span", { className: "bt-im-name" }, chatName(conn, key, chat)),
            (0, import_react42.createElement)("span", { className: "bt-tag" }, chat.kind === "group" ? t("Group") : t("Direct"))
          ),
          (0, import_react42.createElement)(
            "span",
            { className: "bt-set-control" },
            chat.kind === "group" ? (0, import_react42.createElement)(TargetMenu, { value: chat.target ?? null, roster, rooms: true, label: t("Bound to"), disabled: busy, onPick: (target) => run2(actions.imChat(conn.id, { chatKey: key, target })) }) : null,
            (0, import_react42.createElement)("button", { type: "button", className: "bt-mini bt-im-danger", "data-confirm": confirm === `c:${key}` || void 0, disabled: busy, onClick: () => ask(`c:${key}`, () => actions.imChat(conn.id, { chatKey: key, remove: true })) }, confirm === `c:${key}` ? t("Remove?") : t("Remove"))
          )
        ))
      )
    ) : null,
    (0, import_react42.createElement)(
      "div",
      { className: "bt-set-card" },
      (0, import_react42.createElement)(
        "button",
        { type: "button", className: "bt-set-row bt-im-remove", "data-confirm": confirm === "conn" || void 0, disabled: busy, onClick: () => ask("conn", () => Promise.resolve(actions.imRemove(conn.id)).then(onBack)) },
        confirm === "conn" ? t("Remove this IM bot? Its accounts and chats are removed too.") : t("Remove IM bot")
      )
    )
  );
}
function BotRow2({ conn, status, roster, onOpen }) {
  const shown = platformOf(conn.platform);
  const state = stateOf(conn, status);
  const bot = roster.bots.find((entry) => entry.id === conn.botId);
  const waiting = conn.requests.length;
  return (0, import_react42.createElement)(
    "button",
    { type: "button", className: "bt-set-row bt-im-bot", "data-state": state, onClick: onOpen },
    (0, import_react42.createElement)(ImMark, { id: conn.platform, size: 36 }),
    (0, import_react42.createElement)(
      "span",
      { className: "bt-set-copy" },
      (0, import_react42.createElement)("span", { className: "bt-im-title" }, t(conn.account?.name ?? shown.name)),
      (0, import_react42.createElement)("span", { className: "bt-im-status" }, (0, import_react42.createElement)(Dot, { state }), [t(shown.name), stateText(conn, status), bot ? t("Talks to {bot}", { bot: bot.name }) : null].filter(Boolean).join(" · "))
    ),
    waiting > 0 ? (0, import_react42.createElement)("span", { className: "bt-im-count", "aria-label": t("{count} waiting for approval", { count: waiting }) }, waiting) : null,
    (0, import_react42.createElement)("span", { className: "bt-chevron" }, (0, import_react42.createElement)(ChevronRightIcon))
  );
}
function PlatformTile({ platform, count, onOpen }) {
  return (0, import_react42.createElement)(
    "div",
    { className: "bt-app", "data-state": count > 0 ? "ready" : "off" },
    (0, import_react42.createElement)(
      "button",
      { type: "button", className: "bt-app-main", onClick: onOpen },
      (0, import_react42.createElement)(ImMark, { id: platform.id }),
      (0, import_react42.createElement)(
        "span",
        { className: "bt-app-text" },
        (0, import_react42.createElement)("span", { className: "bt-app-name" }, t(platform.name)),
        count > 0 ? (0, import_react42.createElement)("span", { className: "bt-app-status" }, t("{count} added", { count })) : null
      )
    ),
    (0, import_react42.createElement)("button", { type: "button", className: "bt-app-btn", onClick: onOpen }, t("Connect"))
  );
}
function ImPage({ roster, actions }) {
  const [view, setView] = (0, import_react42.useState)(null);
  const { busy, error, run: run2 } = useRun();
  const list = roster.im?.connections ?? [];
  const statuses = roster.imStatus ?? {};
  const platforms = (roster.im?.platforms ?? []).map(platformOf);
  const back = () => setView(null);
  if (view?.add) return (0, import_react42.createElement)(AddView, { key: view.add, platform: view.add, roster, actions, onBack: back });
  const open = view?.conn ? list.find((conn) => conn.id === view.conn) : void 0;
  if (open) return (0, import_react42.createElement)(DetailView, { conn: open, status: statuses[open.id], roster, actions, onBack: back });
  const waiting = list.filter((conn) => conn.requests.length > 0);
  return (0, import_react42.createElement)(
    "div",
    { className: "bt-apps bt-im-page" },
    error ? (0, import_react42.createElement)("div", { className: "bt-im-banner", role: "alert" }, hostText(error)) : null,
    waiting.length > 0 ? (0, import_react42.createElement)(
      "section",
      { className: "bt-set-section" },
      (0, import_react42.createElement)("h3", null, t("Waiting for approval")),
      (0, import_react42.createElement)("div", { className: "bt-set-card bt-im-attn" }, waiting.map((conn) => (0, import_react42.createElement)(Requests, { key: conn.id, conn, run: run2, busy, actions, withSource: true })))
    ) : null,
    list.length > 0 ? (0, import_react42.createElement)(
      "section",
      { className: "bt-set-section" },
      (0, import_react42.createElement)("h3", null, t("Your IM bots")),
      (0, import_react42.createElement)("div", { className: "bt-set-card" }, list.map((conn) => (0, import_react42.createElement)(BotRow2, { key: conn.id, conn, status: statuses[conn.id], roster, onOpen: () => setView({ conn: conn.id }) })))
    ) : null,
    (0, import_react42.createElement)(
      "section",
      { className: "bt-app-section", "data-tour": "tour-im-platforms" },
      (0, import_react42.createElement)("div", { className: "bt-app-section-head" }, (0, import_react42.createElement)("h3", null, list.length > 0 ? t("Add an IM bot") : t("Choose a platform"))),
      (0, import_react42.createElement)("div", { className: "bt-app-grid" }, platforms.map((platform) => (0, import_react42.createElement)(PlatformTile, {
        key: platform.id,
        platform,
        count: list.filter((conn) => conn.platform === platform.id).length,
        onOpen: () => setView({ add: platform.id })
      })))
    )
  );
}
var IM_CSS = `
.bt-im-page{gap:20px}
.bt-im-page .bt-app-section{margin-top:0;gap:6px}
.bt-im-page .bt-app-section-head h3{font-size:13px;line-height:18px;padding:0 4px}
.bt-im-icon{overflow:hidden}
.bt-im-icon svg{width:22px;height:22px}
.bt-im-icon[data-small] svg{width:16px;height:16px}
.bt-im-mono{display:inline-flex;align-items:center;justify-content:center;width:62%;height:62%;border-radius:6px;color:var(--bt-im-mark-ink);font-size:13px;line-height:1;font-weight:600}
.bt-im-icon[data-small] .bt-im-mono{font-size:10px;border-radius:4px}
.bt-im-mono{transition:filter .6s ease,opacity .6s ease}
.bt-app:not([data-state=ready]) .bt-im-mono{filter:grayscale(1);opacity:.5}
.bt-im-title{font-size:14px;line-height:20px;font-weight:500;color:var(--bt-ink);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.bt-im-name{font-size:13px;line-height:18px;color:var(--bt-ink);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0}
.bt-im-status{display:flex;align-items:center;gap:6px;min-width:0;font-size:12px;line-height:16px;color:var(--bt-ink-3);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
[data-state=error]>.bt-set-copy>.bt-im-status{color:var(--bt-danger);white-space:normal}
.bt-im-dot{flex:none;width:7px;height:7px;border-radius:50%;corner-shape:round;background:var(--bt-ink-3)}
.bt-im-dot[data-state=ready]{background:var(--bt-green)}
.bt-im-dot[data-state=error]{background:var(--bt-danger)}
.bt-im-dot[data-state=retrying]{background:var(--bt-star)}
.bt-im-dot[data-state=off]{background:none;box-shadow:inset 0 0 0 1.5px var(--bt-ink-3)}
.bt-im-dot[data-state=connecting]{animation:bt-im-breathe 1.4s ease-in-out infinite}
@keyframes bt-im-breathe{50%{opacity:.35}}
.bt-im-bot{gap:12px;padding:12px}
.bt-im-bot .bt-chevron svg{width:14px;height:14px}
.bt-im-count{flex:none;min-width:20px;height:20px;padding:0 6px;box-sizing:border-box;border-radius:999px;background:var(--bt-accent);color:var(--bt-accent-ink);font-size:11px;line-height:20px;font-weight:600;text-align:center;font-variant-numeric:tabular-nums}
.bt-im-attn{border-color:color-mix(in srgb,var(--bt-accent) 35%,var(--bt-line));background:color-mix(in srgb,var(--bt-accent) 4%,var(--bt-card))}
.bt-im-request{gap:12px}
.bt-im-initial{flex:none;width:28px;height:28px;border-radius:50%;corner-shape:round;display:inline-flex;align-items:center;justify-content:center;background:var(--bt-hover);color:var(--bt-ink-2);font-size:12px;font-weight:600}
.bt-im-sub{gap:16px}
.bt-im-hero{display:flex;align-items:flex-start;gap:14px;padding:0 4px}
.bt-im-hero .bt-app-icon{flex:none}
.bt-im-guide{flex:1;min-width:0;display:flex;flex-direction:column;gap:8px;font-size:13px;line-height:20px;color:var(--bt-ink-2)}
.bt-im-guide ol{margin:0;padding:0;list-style:none;counter-reset:bt-im-step;display:flex;flex-direction:column;gap:6px}
.bt-im-guide li{counter-increment:bt-im-step;display:flex;gap:10px}
.bt-im-guide li::before{content:counter(bt-im-step);flex:none;width:20px;height:20px;margin-top:0;border-radius:50%;corner-shape:round;background:var(--bt-hover);color:var(--bt-ink-2);font-size:11px;line-height:20px;font-weight:600;text-align:center;font-variant-numeric:tabular-nums}
.bt-im-guide .bt-connector-link{align-self:flex-start;margin-left:30px}
.bt-im-form .bt-set-row{min-height:56px}
.bt-im-control{flex:0 1 60%;min-width:0;justify-content:flex-end}
.bt-im-field .bt-im-control>.bt-input,.bt-im-field .bt-im-control>.bt-im-secret{flex:1;min-width:0;max-width:360px}
.bt-im-secret{margin:0}
.bt-im-target{max-width:240px}
.bt-im-target .bt-model-name{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.bt-im-room{flex:none;display:inline-flex;align-items:center;justify-content:center;width:20px;height:20px;border-radius:50%;corner-shape:round;background:var(--bt-hover);color:var(--bt-ink-2)}
.bt-im-room svg{width:12px;height:12px}
.bt-im-menu button{gap:8px}
.bt-im-foot{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:10px 12px}
.bt-im-error{flex:1;min-width:0;font-size:12px;line-height:16px;color:var(--bt-danger);overflow-wrap:anywhere}
.bt-im-banner{padding:10px 12px;border-radius:12px;background:var(--bt-danger-soft);color:var(--bt-danger);font-size:12px;line-height:16px}
.bt-im-qr-row{display:flex;justify-content:center;padding:20px 12px 24px}
.bt-im-qr-box{display:flex;flex-direction:column;align-items:center;gap:12px}
.bt-im-qr-frame{position:relative;width:184px;height:184px;padding:8px;box-sizing:border-box;border-radius:12px;background:var(--bt-qr-paper);box-shadow:inset 0 0 0 1px var(--bt-line)}
.bt-im-qr-paper{fill:var(--bt-qr-paper)}
.bt-im-qr-ink{fill:var(--bt-qr-ink)}
.bt-im-qr{display:block;width:100%;height:100%;animation:bt-veil-in .22s ease-out}
.bt-im-qr-blank{display:block;width:100%;height:100%;border-radius:6px;background:linear-gradient(100deg,var(--bt-hover) 30%,var(--bt-active) 50%,var(--bt-hover) 70%);background-size:300% 100%;animation:bt-im-sheen 1.4s linear infinite}
.bt-im-qr-box[data-state=expired] .bt-im-qr-blank,.bt-im-qr-box[data-state=error] .bt-im-qr-blank{animation:none;background:var(--bt-hover)}
@keyframes bt-im-sheen{0%{background-position:100% 0}100%{background-position:0 0}}
.bt-im-qr-done{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;border-radius:12px;background:color-mix(in srgb,var(--bt-qr-paper) 82%,transparent);color:var(--bt-green)}
.bt-im-qr-done svg{width:40px;height:40px}
.bt-im-qr-caption{margin:0;font-size:13px;line-height:18px;color:var(--bt-ink-2);text-align:center}
.bt-im-qr-box[data-state=error] .bt-im-qr-caption{color:var(--bt-danger);max-width:320px}
.bt-im-chat-name{flex-direction:row;align-items:center;gap:8px}
.bt-im-chat .bt-set-control{gap:8px}
.bt-im-danger:hover{color:var(--bt-danger)}
.bt-im-danger[data-confirm]{color:var(--bt-danger);background:var(--bt-danger-soft)}
.bt-im-remove{justify-content:center;color:var(--bt-danger)}
.bt-im-remove[data-confirm]{background:var(--bt-danger-soft)}
@media (prefers-reduced-motion:reduce){.bt-im-dot,.bt-im-qr-blank,.bt-im-qr{animation:none}}
`;

