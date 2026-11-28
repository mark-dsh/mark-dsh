// src/client/connectors.js
var import_react28 = require("react");
var TOKEN_URL = "https://github.com/settings/personal-access-tokens/new";
function ConnectorMark({ connector }) {
  const Mark = MARKS[connector.id];
  if (Mark) return (0, import_react28.createElement)(Mark);
  let hash = 0;
  for (const ch of String(connector.id)) hash = hash * 31 + ch.charCodeAt(0) >>> 0;
  return (0, import_react28.createElement)("span", { className: "bt-connector-mono", style: { "--bt-hue": hash % 360 }, "aria-hidden": true }, (connector.name ?? "?").slice(0, 1).toUpperCase());
}
function statusText2(connector) {
  if (connector.state === "connecting") return connector.pending ? t("Waiting for sign-in…") : t("Connecting…");
  if (connector.state === "needs-sign-in") return t("Sign in again");
  if (connector.state === "needs-client") return t("This service needs an app client ID");
  if (connector.state === "error") return t("Could not connect: {error}", { error: connector.error ?? "" });
  if (connector.state === "ready") {
    const who = connector.account ? t("Connected as {account}", { account: connector.account }) : t("Connected");
    return connector.tools > 0 ? `${who} · ${t("{count} tools", { count: connector.tools })}` : who;
  }
  return connector.about ? t(connector.about) : "";
}
function BrowserPanel({ connector, actions, run: run2 }) {
  const [pasting, setPasting] = (0, import_react28.useState)(false);
  const [input, setInput] = (0, import_react28.useState)("");
  return (0, import_react28.createElement)(
    "div",
    { className: "bt-connector-form" },
    (0, import_react28.createElement)(
      "div",
      { className: "bt-connector-form-row" },
      (0, import_react28.createElement)("span", { className: "bt-connector-wait" }, t("Finish signing in in your browser.")),
      (0, import_react28.createElement)("button", { type: "button", className: "bt-connector-link", onClick: () => openPage(connector.pending.url) }, t("Open again")),
      (0, import_react28.createElement)("button", { type: "button", className: "bt-soft bt-soft-sm", onClick: () => void run2(actions.connectorCancel(connector.id)) }, t("Cancel"))
    ),
    pasting ? (0, import_react28.createElement)(
      "div",
      { className: "bt-connector-form-row" },
      (0, import_react28.createElement)("input", { className: "bt-input", "aria-label": t("Paste the address you land on"), placeholder: t("Paste the address you land on"), value: input, spellCheck: false, autoComplete: "off", autoFocus: true, onChange: (e) => setInput(e.target.value) }),
      (0, import_react28.createElement)("button", { type: "button", className: "bt-soft bt-soft-sm", disabled: input.trim() === "", onClick: () => void run2(actions.connectorSignInCode(connector.id, input.trim())) }, t("Finish sign-in"))
    ) : (0, import_react28.createElement)("button", { type: "button", className: "bt-connector-link bt-connector-aside", onClick: () => setPasting(true) }, t("Did not come back here?"))
  );
}
var codeCopies = /* @__PURE__ */ new Map();
var copyWatchers = /* @__PURE__ */ new Set();
var copyCode = (code) => navigator.clipboard?.writeText(code).then(() => {
  codeCopies.set(code, (codeCopies.get(code) ?? 0) + 1);
  for (const watcher of copyWatchers) watcher();
}, () => {
});
var watchCopies = (watcher) => {
  copyWatchers.add(watcher);
  return () => copyWatchers.delete(watcher);
};
function DevicePanel({ connector, actions, run: run2, onUseToken }) {
  const { userCode, verificationUri } = connector.pending;
  const copies = (0, import_react28.useSyncExternalStore)(watchCopies, () => codeCopies.get(userCode) ?? 0);
  return (0, import_react28.createElement)(
    "div",
    { className: "bt-connector-form" },
    (0, import_react28.createElement)(
      "div",
      { className: "bt-connector-device" },
      (0, import_react28.createElement)("code", { className: "bt-connector-code" }, userCode),
      (0, import_react28.createElement)("button", { type: "button", className: "bt-soft bt-soft-sm", onClick: () => void copyCode(userCode) }, t("Copy")),
      (0, import_react28.createElement)(
        "span",
        { className: "bt-connector-copied", role: "status" },
        copies > 0 ? (0, import_react28.createElement)("span", { key: copies, className: "bt-connector-copied-text" }, (0, import_react28.createElement)(CheckIcon), t("Copied to clipboard")) : null
      )
    ),
    (0, import_react28.createElement)(
      "div",
      { className: "bt-connector-form-row" },
      (0, import_react28.createElement)("span", { className: "bt-connector-wait" }, t("Paste the code on {host} and authorize.", { host: verificationUri.replace(/^https?:\/\//, "") })),
      (0, import_react28.createElement)("button", { type: "button", className: "bt-connector-link", onClick: () => openPage(verificationUri) }, t("Open again")),
      connector.auth?.token === true && onUseToken ? (0, import_react28.createElement)("button", { type: "button", className: "bt-connector-link", onClick: () => void run2(actions.connectorCancel(connector.id), onUseToken) }, t("Use a token instead")) : null,
      (0, import_react28.createElement)("button", { type: "button", className: "bt-soft bt-soft-sm", onClick: () => void run2(actions.connectorCancel(connector.id)) }, t("Cancel"))
    )
  );
}
function SignInPanel({ connector, actions, run: run2, onUseToken }) {
  const kind = connector.pending?.kind;
  if (kind === "browser") return (0, import_react28.createElement)(BrowserPanel, { connector, actions, run: run2 });
  if (kind === "device") return (0, import_react28.createElement)(DevicePanel, { connector, actions, run: run2, onUseToken });
  return null;
}
function ClientPanel({ connector, actions, run: run2 }) {
  const [clientId, setClientId] = (0, import_react28.useState)("");
  const [clientSecret, setClientSecret] = (0, import_react28.useState)("");
  return (0, import_react28.createElement)(
    "div",
    { className: "bt-connector-form" },
    (0, import_react28.createElement)("input", { className: "bt-input", "aria-label": t("Client ID"), placeholder: t("Client ID"), value: clientId, spellCheck: false, autoComplete: "off", onChange: (e) => setClientId(e.target.value) }),
    (0, import_react28.createElement)("label", { className: "bt-q-field bt-secret-field" }, (0, import_react28.createElement)(MaskedInput, { value: clientSecret, onChange: setClientSecret, label: t("Client secret (optional)") })),
    (0, import_react28.createElement)(
      "div",
      { className: "bt-connector-form-row" },
      (0, import_react28.createElement)("button", { type: "button", className: "bt-soft bt-soft-sm", onClick: () => void run2(actions.connectorCancel(connector.id)) }, t("Cancel")),
      (0, import_react28.createElement)("button", { type: "button", className: "bt-soft bt-soft-sm", disabled: clientId.trim() === "", onClick: () => void run2(actions.connectorClient(connector.id, clientId.trim(), clientSecret.trim() || void 0)) }, t("Continue"))
    )
  );
}
function TokenPanel({ connector, actions, run: run2, onDone }) {
  const [token, setToken] = (0, import_react28.useState)("");
  const isKey = connector.auth?.kind === "key";
  const connect = () => {
    if (token.trim() === "") return;
    void run2(isKey ? actions.connectorConnect(connector.id, { key: token.trim() }) : actions.connectorConnect(connector.id, { token: token.trim() }), () => {
      setToken("");
      onDone?.();
    });
  };
  return (0, import_react28.createElement)(
    "div",
    { className: "bt-connector-form" },
    (0, import_react28.createElement)("label", { className: "bt-q-field bt-secret-field" }, (0, import_react28.createElement)(MaskedInput, { value: token, onChange: setToken, onEnter: connect, label: isKey ? t("{name} key", { name: connector.name }) : t("{name} token", { name: connector.name }), autoFocus: true })),
    (0, import_react28.createElement)(
      "div",
      { className: "bt-connector-form-row" },
      connector.id === "github" ? (0, import_react28.createElement)("a", { className: "bt-connector-link", href: TOKEN_URL, target: "_blank", rel: "noopener noreferrer" }, t("Create a token on GitHub")) : connector.auth?.keyUrl ? (0, import_react28.createElement)("a", { className: "bt-connector-link", href: connector.auth.keyUrl, target: "_blank", rel: "noopener noreferrer" }, t("Get a key")) : (0, import_react28.createElement)("span", { className: "bt-connector-wait" }),
      (0, import_react28.createElement)("button", { type: "button", className: "bt-soft bt-soft-sm", onClick: onDone }, t("Cancel")),
      (0, import_react28.createElement)("button", { type: "button", className: "bt-soft bt-soft-sm", disabled: token.trim() === "", onClick: connect }, t("Connect"))
    )
  );
}
var openSignIn = (win, id, view) => {
  const pending = view?.connectors?.find((entry) => entry.id === id)?.pending;
  if (pending?.kind === "browser") return void win.go(pending.url);
  if (pending?.kind === "device") {
    return void Promise.resolve(copyCode(pending.userCode)).then(() => win.go(pending.verificationUri));
  }
  win.close();
};
function ConnectorRow({ connector, actions }) {
  const [form, setForm] = (0, import_react28.useState)(null);
  const [busy, setBusy] = (0, import_react28.useState)(false);
  const [error, setError] = (0, import_react28.useState)(null);
  const run2 = (task, after, failed) => {
    setBusy(true);
    setError(null);
    return Promise.resolve(task).then((value) => {
      after?.(value);
    }, (failure) => {
      failed?.();
      setError(failure?.message ?? String(failure));
    }).finally(() => setBusy(false));
  };
  const on = connector.state !== "off" && connector.state !== "needs-client";
  const pending = connector.pending;
  const row = (0, import_react28.useRef)(null);
  useMorph(row, `${form}:${error !== null}:${connector.state}:${pending?.kind ?? ""}`);
  const signIn = () => {
    const win = reserveWindow();
    void run2(actions.connectorConnect(connector.id, {}), (view) => openSignIn(win, connector.id, view), () => win.close());
  };
  const connect = () => {
    if (connector.auth?.kind === "none") return void run2(actions.connectorConnect(connector.id, {}));
    if (connector.auth?.kind === "key") return setForm("token");
    if (connector.auth?.kind === "oauth") return connector.auth.client?.id || !connector.auth.token ? signIn() : setForm("token");
    return void 0;
  };
  const button = (label, onClick) => (0, import_react28.createElement)("button", { type: "button", className: "bt-soft bt-soft-sm", disabled: busy, onClick }, label);
  let actionsNode = null;
  if (pending || form) actionsNode = null;
  else if (connector.state === "needs-sign-in") actionsNode = [button(t("Sign in again"), signIn), button(t("Disconnect"), () => void run2(actions.connectorDisconnect(connector.id)))];
  else if (connector.state === "error") actionsNode = [button(t("Try again"), () => void run2(actions.connectorRetry(connector.id))), button(connector.custom ? t("Remove") : t("Disconnect"), () => void run2(actions.connectorDisconnect(connector.id)))];
  else if (on) actionsNode = button(connector.custom ? t("Remove") : t("Disconnect"), () => void run2(actions.connectorDisconnect(connector.id)));
  else {
    actionsNode = [
      connector.auth?.kind === "oauth" && connector.auth.token === true && connector.auth.client?.id ? (0, import_react28.createElement)("button", { key: "token", type: "button", className: "bt-connector-link", disabled: busy, onClick: () => setForm("token") }, t("Use a token instead")) : null,
      (0, import_react28.createElement)("button", { key: "connect", type: "button", className: "bt-soft bt-soft-sm", disabled: busy, onClick: connect }, busy ? t("Connecting…") : t("Connect"))
    ];
  }
  return (0, import_react28.createElement)(
    "div",
    { ref: row, className: "bt-connector", "data-state": connector.state },
    (0, import_react28.createElement)(
      "div",
      { className: "bt-connector-head" },
      (0, import_react28.createElement)("span", { className: "bt-connector-mark" }, (0, import_react28.createElement)(ConnectorMark, { connector })),
      (0, import_react28.createElement)(
        "span",
        { className: "bt-connector-text" },
        (0, import_react28.createElement)("span", { className: "bt-connector-name" }, connector.name, connector.custom ? (0, import_react28.createElement)("span", { className: "bt-tag" }, t("Added")) : null),
        (0, import_react28.createElement)("span", { className: "bt-connector-status" }, statusText2(connector))
      ),
      actionsNode ? (0, import_react28.createElement)("span", { className: "bt-connector-actions" }, actionsNode) : null
    ),
    connector.readOnly !== void 0 && on && connector.state === "ready" ? (0, import_react28.createElement)(
      "div",
      { className: "bt-connector-ro" },
      (0, import_react28.createElement)(SwitchRow, { label: t("Read-only"), on: connector.readOnly === true, onChange: (checked) => void run2(actions.connectorSet(connector.id, { readOnly: checked })) })
    ) : null,
    (0, import_react28.createElement)(SignInPanel, { connector, actions, run: run2, onUseToken: () => setForm("token") }),
    connector.state === "needs-client" && !pending?.kind ? (0, import_react28.createElement)(ClientPanel, { connector, actions, run: run2 }) : null,
    form === "token" ? (0, import_react28.createElement)(TokenPanel, { connector, actions, run: run2, onDone: () => {
      setForm(null);
      setError(null);
    } }) : null,
    error ? (0, import_react28.createElement)("div", { className: "bt-connector-error", role: "alert" }, hostText(error)) : null
  );
}
var NETEASE_STEPS = [
  "Sign in at {host} and open Settings → POP3/SMTP/IMAP.",
  "Turn on IMAP/SMTP and send the text message it asks for.",
  "Paste the 16-character code below. It is shown only once."
];
var NETEASE_HELP = "https://help.mail.163.com/faqDetail.do?code=d7a5dc8471cd0c0e8b4b8f4f8e49998b374173cfe9171305fa1ce630d7f67ac2a5feb28b66796d3b";
var MAIL_GUIDES = {
  qq: {
    host: "mail.qq.com",
    open: "https://mail.qq.com",
    help: "https://help.mail.qq.com/detail/106/985",
    label: "Authorization code",
    steps: [
      "Sign in at mail.qq.com, click your avatar at the top right, and open Settings → Account and Security → Security Settings.",
      "Turn on the POP3/IMAP/SMTP service, then click Generate authorization code and verify yourself.",
      "Paste the 16-letter code below. Changing your QQ password cancels it."
    ]
  },
  "163": { host: "mail.163.com", open: "https://mail.163.com", help: NETEASE_HELP, label: "Authorization code", steps: NETEASE_STEPS },
  "126": { host: "mail.126.com", open: "https://mail.126.com", help: NETEASE_HELP, label: "Authorization code", steps: NETEASE_STEPS },
  gmail: {
    host: "myaccount.google.com",
    open: "https://myaccount.google.com/apppasswords",
    help: "https://support.google.com/accounts/answer/185833",
    label: "App password",
    steps: [
      "Turn on 2-Step Verification for your Google Account.",
      "Open App passwords, create one, and paste the 16-character password below.",
      "Work and school accounts cannot use app passwords."
    ]
  },
  icloud: {
    host: "account.apple.com",
    open: "https://account.apple.com",
    help: "https://support.apple.com/102654",
    label: "App password",
    steps: [
      "Your Apple Account needs two-factor authentication.",
      "Sign in at account.apple.com and open Sign-In and Security → App-Specific Passwords.",
      "Generate a password and paste it below."
    ]
  }
};
function MailAccount({ account, actions, run: run2 }) {
  const [busy, setBusy] = (0, import_react28.useState)(false);
  const remove = () => {
    if (busy) return;
    setBusy(true);
    void Promise.resolve(run2(actions.mailAccountRemove(account.id))).finally(() => setBusy(false));
  };
  const markId = `mail-${account.provider}`;
  return (0, import_react28.createElement)(
    "div",
    { className: "bt-connector", "data-state": account.error ? "error" : "ready" },
    (0, import_react28.createElement)(
      "div",
      { className: "bt-connector-head" },
      (0, import_react28.createElement)("span", { className: "bt-connector-mark" }, (0, import_react28.createElement)(ConnectorMark, { connector: { id: markId, name: account.address } })),
      (0, import_react28.createElement)(
        "span",
        { className: "bt-connector-text" },
        (0, import_react28.createElement)("span", { className: "bt-connector-name" }, account.address),
        (0, import_react28.createElement)("span", { className: "bt-connector-status" }, account.error ? hostText(account.error) : t("Connected"))
      ),
      (0, import_react28.createElement)(
        "span",
        { className: "bt-connector-actions" },
        (0, import_react28.createElement)("button", { type: "button", className: "bt-soft bt-soft-sm", disabled: busy, onClick: remove }, t("Remove"))
      )
    )
  );
}
function MailPending({ pending }) {
  return (0, import_react28.createElement)(
    "div",
    { className: "bt-connector", "data-state": "connecting" },
    (0, import_react28.createElement)(
      "div",
      { className: "bt-connector-head" },
      (0, import_react28.createElement)("span", { className: "bt-connector-mark" }, (0, import_react28.createElement)(ConnectorMark, { connector: { id: "mail-gmail", name: "Google" } })),
      (0, import_react28.createElement)(
        "span",
        { className: "bt-connector-text" },
        (0, import_react28.createElement)("span", { className: "bt-connector-name" }, pending.address ?? "Gmail"),
        (0, import_react28.createElement)("span", { className: "bt-connector-status" }, t("Finish signing in in your browser."))
      ),
      (0, import_react28.createElement)(
        "span",
        { className: "bt-connector-actions" },
        (0, import_react28.createElement)("button", { type: "button", className: "bt-connector-link", onClick: () => openPage(pending.url) }, t("Open again"))
      )
    )
  );
}
function MailRules({ mail, bots, actions, run: run2 }) {
  const allowed2 = mail?.allowedRecipients ?? [];
  const direct = mail?.noDraftFor ?? [];
  if (allowed2.length === 0 && direct.length === 0) return null;
  const rule = (key, name, kind, onRemove) => (0, import_react28.createElement)(
    "div",
    { key, className: "bt-mail-rule" },
    (0, import_react28.createElement)(
      "span",
      { className: "bt-connector-text" },
      (0, import_react28.createElement)("span", { className: "bt-mail-rule-name" }, name),
      (0, import_react28.createElement)("span", { className: "bt-connector-status" }, kind)
    ),
    (0, import_react28.createElement)("button", { type: "button", className: "bt-soft bt-soft-sm", onClick: onRemove }, t("Remove"))
  );
  return (0, import_react28.createElement)(
    "div",
    { className: "bt-connector bt-mail-rules", "data-state": "ready" },
    (0, import_react28.createElement)("div", { className: "bt-mail-rules-title" }, t("Sending rules")),
    allowed2.map((addr) => rule(`r:${addr}`, addr, t("Allow recipient"), () => void run2(actions.mailRuleSet({ removeRecipient: addr })))),
    direct.map((botId) => rule(`b:${botId}`, (bots ?? []).find((b) => b.id === botId)?.name ?? botId, t("Allow this Bot to send directly"), () => void run2(actions.mailRuleSet({ botId, noDraft: false }))))
  );
}
var PROVIDERS = [["qq", "QQ"], ["163", "163"], ["126", "126"], ["gmail", "Gmail"], ["icloud", "iCloud"], ["other", "Other"]];
var guessProvider = (address) => {
  const domain = address.split("@")[1]?.toLowerCase() ?? "";
  if (["qq.com", "foxmail.com"].includes(domain)) return "qq";
  if (["163.com", "126.com"].includes(domain)) return domain.slice(0, 3);
  if (["gmail.com", "googlemail.com"].includes(domain)) return "gmail";
  if (["icloud.com", "me.com", "mac.com"].includes(domain)) return "icloud";
  return "";
};
function MailForm({ mail, actions, onClose }) {
  const [fields, setFields] = (0, import_react28.useState)({ address: "", password: "", provider: "", imapHost: "", smtpHost: "" });
  const [busy, setBusy] = (0, import_react28.useState)(false);
  const [error, setError] = (0, import_react28.useState)(null);
  const busyRef = (0, import_react28.useRef)(false);
  const set = (key, value) => setFields((current) => ({ ...current, [key]: value }));
  const chosen = fields.provider || guessProvider(fields.address) || "qq";
  const guide = MAIL_GUIDES[chosen];
  const google = chosen === "gmail" && mail?.google === true;
  const go = (task, done) => {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setError(null);
    void Promise.resolve().then(task).then(done, (failure) => {
      setError(failure?.message ?? String(failure));
    }).finally(() => {
      busyRef.current = false;
      setBusy(false);
    });
  };
  const add = () => go(() => actions.mailAccountAdd({ address: fields.address.trim(), password: fields.password, provider: chosen, imapHost: fields.imapHost.trim(), smtpHost: fields.smtpHost.trim() }), onClose);
  const signInWithGoogle = () => {
    const win = reserveWindow();
    go(() => actions.mailAccountAdd({ address: fields.address.trim(), google: true }).catch((failure) => {
      win.close();
      throw failure;
    }), (view) => {
      const url = view?.mail?.pending?.at(-1)?.url ?? view?.pending?.at(-1)?.url;
      if (url) win.go(url);
      else win.close();
      onClose();
    });
  };
  const input = (key, label, extra = {}) => (0, import_react28.createElement)("input", { className: "bt-input", "aria-label": label, placeholder: label, value: fields[key], autoComplete: "off", spellCheck: false, disabled: busy, onChange: (e) => set(key, e.target.value), ...extra });
  return (0, import_react28.createElement)(
    "div",
    { className: "bt-connector-form bt-mail-form" },
    (0, import_react28.createElement)(
      Segmented,
      { label: t("Provider"), value: chosen, className: "bt-mail-seg" },
      PROVIDERS.map(([id, label]) => (0, import_react28.createElement)("button", { key: id, type: "button", "aria-pressed": chosen === id, disabled: busy, onClick: () => set("provider", id) }, id === "other" ? t(label) : label))
    ),
    guide ? (0, import_react28.createElement)(
      "div",
      { className: "bt-mail-guide" },
      (0, import_react28.createElement)("ol", null, guide.steps.map((step) => (0, import_react28.createElement)("li", { key: step }, t(step, { host: guide.host })))),
      (0, import_react28.createElement)(
        "div",
        { className: "bt-mail-links" },
        (0, import_react28.createElement)("button", { type: "button", className: "bt-connector-link", onClick: () => openPage(guide.open) }, t("Open {host}", { host: guide.host })),
        (0, import_react28.createElement)("button", { type: "button", className: "bt-connector-link", onClick: () => openPage(guide.help) }, t("Official help"))
      )
    ) : null,
    input("address", t("Email address"), { type: "email" }),
    (0, import_react28.createElement)("label", { className: "bt-q-field bt-secret-field" }, (0, import_react28.createElement)(MaskedInput, { value: fields.password, onChange: (value) => set("password", value), onEnter: add, label: t(guide?.label ?? "Password or app password"), disabled: busy })),
    chosen === "other" ? (0, import_react28.createElement)("div", { className: "bt-provider-pair" }, input("imapHost", t("IMAP host")), input("smtpHost", t("SMTP host"))) : null,
    error ? (0, import_react28.createElement)("div", { className: "bt-mail-error", role: "alert" }, hostText(error)) : null,
    (0, import_react28.createElement)(
      "div",
      { className: "bt-secret-row-actions" },
      google ? (0, import_react28.createElement)("button", { type: "button", className: "bt-soft bt-soft-sm", disabled: busy, onClick: signInWithGoogle }, t("Sign in with Google")) : null,
      (0, import_react28.createElement)("span", { className: "bt-set-hint" }),
      (0, import_react28.createElement)("button", { type: "button", className: "bt-soft bt-soft-sm", disabled: busy, onClick: onClose }, t("Cancel")),
      (0, import_react28.createElement)("button", { type: "button", className: "bt-soft bt-soft-sm", disabled: busy || !fields.address.includes("@") || fields.password === "" || chosen === "other" && (fields.imapHost.trim() === "" || fields.smtpHost.trim() === ""), onClick: add }, busy ? t("Verifying…") : t("Add"))
    )
  );
}
function MailCatalogRow({ mail, actions }) {
  const [open, setOpen] = (0, import_react28.useState)(false);
  const row = (0, import_react28.useRef)(null);
  useMorph(row, String(open));
  return (0, import_react28.createElement)(
    "div",
    { ref: row, className: "bt-connector", "data-state": "off" },
    (0, import_react28.createElement)(
      "div",
      { className: "bt-connector-head" },
      (0, import_react28.createElement)("span", { className: "bt-connector-mark" }, (0, import_react28.createElement)(ConnectorMark, { connector: { id: "mail", name: t("Mailbox") } })),
      (0, import_react28.createElement)(
        "span",
        { className: "bt-connector-text" },
        (0, import_react28.createElement)("span", { className: "bt-connector-name" }, t("Mailbox")),
        (0, import_react28.createElement)("span", { className: "bt-connector-status" }, t("QQ, 163, 126, Gmail, iCloud, and other IMAP mail"))
      ),
      open ? null : (0, import_react28.createElement)(
        "span",
        { className: "bt-connector-actions" },
        (0, import_react28.createElement)("button", { type: "button", className: "bt-soft bt-soft-sm", onClick: () => setOpen(true) }, (mail?.accounts?.length ?? 0) > 0 ? t("Add another") : t("Connect"))
      )
    ),
    open ? (0, import_react28.createElement)(MailForm, { mail, actions, onClose: () => setOpen(false) }) : null
  );
}
function AddMenu({ actions, run: run2 }) {
  const [kind, setKind] = (0, import_react28.useState)(null);
  const [name, setName] = (0, import_react28.useState)("");
  const [url, setUrl] = (0, import_react28.useState)("");
  const [command, setCommand] = (0, import_react28.useState)("");
  const [found, setFound] = (0, import_react28.useState)(null);
  const [picked, setPicked] = (0, import_react28.useState)([]);
  const row = (0, import_react28.useRef)(null);
  useMorph(row, `${kind}:${found === null}`);
  const reset = () => {
    setKind(null);
    setName("");
    setUrl("");
    setCommand("");
    setFound(null);
    setPicked([]);
  };
  const choose = (next) => {
    setKind(next);
    if (next === "import" && found === null) void Promise.resolve(actions.connectorImportScan()).then((list) => setFound(Array.isArray(list) ? list : list?.items ?? []), () => setFound([]));
  };
  const key = (item) => `${item.source}:${item.name}`;
  const ready = name.trim() !== "" && (kind === "url" ? url.trim() !== "" : command.trim() !== "");
  return (0, import_react28.createElement)(
    "div",
    { ref: row, className: "bt-connector", "data-state": "off" },
    (0, import_react28.createElement)(
      "div",
      { className: "bt-connector-head" },
      (0, import_react28.createElement)("span", { className: "bt-connector-mark" }, (0, import_react28.createElement)(ConnectorMark, { connector: { id: "custom", name: "+" } })),
      (0, import_react28.createElement)(
        "span",
        { className: "bt-connector-text" },
        (0, import_react28.createElement)("span", { className: "bt-connector-name" }, t("Other MCP server")),
        (0, import_react28.createElement)("span", { className: "bt-connector-status" }, t("An address, a command, or one from Claude Desktop, Cursor, or VS Code"))
      ),
      kind === null ? (0, import_react28.createElement)("span", { className: "bt-connector-actions" }, (0, import_react28.createElement)("button", { type: "button", className: "bt-soft bt-soft-sm", onClick: () => choose("url") }, t("Add"))) : null
    ),
    kind === null ? null : (0, import_react28.createElement)(
      "div",
      { className: "bt-connector-form" },
      (0, import_react28.createElement)(
        Segmented,
        { label: t("Kind of server"), value: kind },
        [["url", t("Address")], ["command", t("Command")], ["import", t("Import from other apps")]].map(([id, label]) => (0, import_react28.createElement)("button", { key: id, type: "button", "aria-pressed": kind === id, onClick: () => choose(id) }, label))
      ),
      kind === "import" ? found === null ? (0, import_react28.createElement)("span", { className: "bt-set-hint" }, t("Scanning…")) : found.length === 0 ? (0, import_react28.createElement)("span", { className: "bt-set-hint" }, t("No MCP servers found in Claude Desktop, Cursor, or VS Code settings.")) : (0, import_react28.createElement)("div", { className: "bt-mail-rules" }, found.map((item) => (0, import_react28.createElement)(
        "div",
        { key: key(item), className: "bt-mail-rule" },
        (0, import_react28.createElement)(
          "span",
          { className: "bt-connector-text" },
          (0, import_react28.createElement)("span", { className: "bt-mail-rule-name" }, item.name),
          (0, import_react28.createElement)("span", { className: "bt-connector-status" }, `${item.source} · ${item.url ?? item.command}`)
        ),
        (0, import_react28.createElement)(Switch, { label: item.name, on: picked.some((p) => key(p) === key(item)), onChange: (on) => setPicked((list) => on ? [...list, { source: item.source, name: item.name }] : list.filter((p) => key(p) !== key(item))) })
      ))) : [
        (0, import_react28.createElement)("input", { key: "name", className: "bt-input", "aria-label": t("Name"), placeholder: t("Name"), value: name, onChange: (e) => setName(e.target.value) }),
        kind === "url" ? (0, import_react28.createElement)("input", { key: "url", className: "bt-input", "aria-label": t("Server address"), placeholder: "https://…", value: url, spellCheck: false, onChange: (e) => setUrl(e.target.value) }) : (0, import_react28.createElement)("input", { key: "cmd", className: "bt-input", "aria-label": t("Command"), placeholder: t("Command, e.g. npx -y some-mcp"), value: command, spellCheck: false, onChange: (e) => setCommand(e.target.value) })
      ],
      (0, import_react28.createElement)(
        "div",
        { className: "bt-secret-row-actions" },
        (0, import_react28.createElement)("button", { type: "button", className: "bt-soft bt-soft-sm", onClick: reset }, t("Cancel")),
        kind === "import" ? (0, import_react28.createElement)("button", { type: "button", className: "bt-soft bt-soft-sm", disabled: picked.length === 0, onClick: () => void run2(actions.connectorImport(picked), reset) }, t("Import {count}", { count: picked.length })) : (0, import_react28.createElement)("button", { type: "button", className: "bt-soft bt-soft-sm", disabled: !ready, onClick: () => void run2(kind === "url" ? actions.connectorAdd({ name: name.trim(), url: url.trim() }) : actions.connectorAdd({ name: name.trim(), command: command.trim() }), reset) }, t("Add"))
      )
    )
  );
}
function BotConnectors({ bot, roster, actions, run: run2 }) {
  const data = roster?.connectors;
  const list = (data?.connectors ?? []).filter((c) => c.state === "ready");
  const mailOn = (data?.mail?.accounts ?? []).length > 0;
  if (list.length === 0 && !mailOn) return null;
  const rows2 = [...list, ...mailOn ? [{ id: "mail", name: t("Mailbox"), offFor: data.mail?.offFor ?? [] }] : []];
  return (0, import_react28.createElement)(
    "div",
    { className: "bt-drawer-model" },
    (0, import_react28.createElement)("div", { key: "t", className: "bt-section-title" }, t("Connectors")),
    rows2.map((connector) => {
      const off = (connector.offFor ?? []).includes(bot.id);
      return (0, import_react28.createElement)(SwitchRow, { key: connector.id, label: connector.name, on: !off, onChange: (checked) => {
        const next = checked ? (connector.offFor ?? []).filter((id) => id !== bot.id) : [...connector.offFor ?? [], bot.id];
        void run2(actions.connectorSet(connector.id, { offFor: next }));
      } });
    })
  );
}
var literal = (text) => String(text ?? "").replace(/[\\`*_{}[\]()#+\-.!|<>~&@:]/g, "\\$&");
var MailIcon = () => (0, import_react28.createElement)(
  "svg",
  { width: 14, height: 14, viewBox: "0 0 20 20", fill: "none", stroke: "currentColor", strokeWidth: 1.6, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true },
  (0, import_react28.createElement)("rect", { x: 2.5, y: 4.5, width: 15, height: 11, rx: 2 }),
  (0, import_react28.createElement)("path", { d: "M3 5.5l7 5 7-5" })
);
function RequestView2({ sessionId, kind, request, actions, inline, title, icon: icon2, footStart, view, onAnswer, busy = false }) {
  const hold = useDockHold(sessionId, kind, request.id, actions, inline);
  return (0, import_react28.createElement)(
    "div",
    { style: { display: "contents" }, onFocusCapture: hold, onPointerDownCapture: hold },
    (0, import_react28.createElement)(ViewCard, {
      title,
      icon: icon2,
      footStart,
      view,
      busy,
      raised: !inline,
      onSubmit: (_, values) => {
        hold();
        onAnswer(values);
      },
      onDismiss: () => {
        hold();
        onAnswer({ canceled: true });
      }
    })
  );
}
var connectorView = (request, settled = false) => ({
  type: "stack",
  children: [
    request.purpose ? { type: "text", text: literal(request.purpose) } : null,
    { type: "confirm", id: "connect", confirmLabel: settled ? t("Connected") : t("Connect"), cancelLabel: settled ? t("Canceled") : t("Dismiss") }
  ].filter(Boolean)
});
function ConnectorCard({ sessionId, bot, request, actions, inline = false }) {
  const name = request.name ?? request.connectorId;
  return (0, import_react28.createElement)(RequestView2, {
    sessionId,
    kind: "connector",
    request,
    actions,
    inline,
    title: t("{bot} needs {name}", { bot: bot.name, name }),
    view: connectorView(request),
    onAnswer: (values) => {
      if (values?.confirmed === true) actions.openConnectors();
      else void actions.connectorRequestCancel(request.id);
    }
  });
}
function SettledConnector({ bot, request }) {
  return (0, import_react28.createElement)(ViewCard, {
    title: t("{bot} needs {name}", { bot: bot.name, name: request.name ?? request.connectorId }),
    view: connectorView(request, true),
    settled: true,
    answer: { action: "connect", values: { confirmed: request.status === "connected" } }
  });
}
var humanSize = (bytes) => bytes >= 1024 * 1024 ? `${(bytes / (1024 * 1024)).toFixed(1)} MB` : bytes >= 1024 ? `${Math.round(bytes / 1024)} KB` : `${bytes} B`;
var NONE2 = {};
function ConnectorToolCell({ sessionId, callId, done, content, roster, actions, heldCards = NONE2 }) {
  const bot = roster.byId[sessionId];
  if (!bot) return (0, import_react28.createElement)(CellEmpty);
  const request = (roster.connectorRequests?.[bot.id] ?? []).find((entry) => entry.callId === callId && (entry.sessionId ?? sessionId) === sessionId);
  if (request?.status === "pending" && heldCards[heldCardKey("connector", request.id)] > 0) return (0, import_react28.createElement)(CellEmpty);
  if (request) {
    return request.status === "pending" ? (0, import_react28.createElement)("div", { className: "bt-q-inline" }, (0, import_react28.createElement)(ConnectorCard, { sessionId, bot, request, actions, inline: true })) : (0, import_react28.createElement)("div", { className: "bt-q-inline" }, (0, import_react28.createElement)(SettledConnector, { bot, request }));
  }
  if (done && /already connected/.test(contentText(content))) return (0, import_react28.createElement)(CellEmpty);
  return (0, import_react28.createElement)(CellEmpty);
}
function ConnectorDock({ sessionId, useRoster, useCards, useHeldCards, actions }) {
  const roster = useRoster((value) => value);
  const shown = useCards?.((state) => state[sessionId]) ?? NONE2;
  const held = useHeldCards?.((state) => state[sessionId]) ?? NONE2;
  const bot = roster.byId[sessionId];
  if (!bot || currentPart(bot) !== sessionId) return null;
  const drawn = (entry) => entry.callId && entry.sessionId === sessionId && shown[entry.callId] > 0 && !(held[heldCardKey("connector", entry.id)] > 0);
  const waiting = (roster.connectorRequests?.[bot.id] ?? []).filter((entry) => entry.status === "pending" && !drawn(entry));
  if (waiting.length === 0) return null;
  return (0, import_react28.createElement)("div", { className: "bt-q-dock bt-secret-dock" }, waiting.map((request) => (0, import_react28.createElement)(ConnectorCard, { key: request.id, sessionId, bot, request, actions })));
}
var RULE_LABELS = {
  "allow-recipient": "Allow recipient",
  "require-approval": "Needs approval",
  "no-draft": "Allow this Bot to send directly"
};
function MailApprovalMenu({ bot, request, rule, onPick, actions, disabled = false }) {
  const [open, setOpen] = (0, import_react28.useState)(false);
  const root = (0, import_react28.useRef)(null);
  (0, import_react28.useEffect)(() => {
    if (!open) return void 0;
    const away = (event) => {
      if (!root.current?.contains(event.target)) setOpen(false);
    };
    const key = (event) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", away, true);
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("pointerdown", away, true);
      document.removeEventListener("keydown", key);
    };
  }, [open]);
  const choose = (mode) => {
    setOpen(false);
    onPick(mode);
    void Promise.resolve(actions.mailRuleSet?.({
      mode,
      botId: bot.id,
      recipients: [request.to, request.cc, request.bcc].filter(Boolean).join(", ")
    })).catch(() => {
    });
  };
  return (0, import_react28.createElement)(
    "div",
    { ref: root, className: "bt-mail-rule-wrap" },
    (0, import_react28.createElement)("button", {
      type: "button",
      className: "bt-mail-rule-btn",
      disabled,
      "aria-haspopup": "menu",
      "aria-expanded": open,
      onClick: () => setOpen((v) => !v)
    }, t(RULE_LABELS[rule] ?? "Needs approval"), (0, import_react28.createElement)(ChevronDownIcon)),
    open ? (0, import_react28.createElement)(
      "div",
      { className: "dv-menu bt-mail-rule-menu", role: "menu" },
      ["allow-recipient", "require-approval", "no-draft"].map((mode) => (0, import_react28.createElement)("button", {
        key: mode,
        type: "button",
        role: "menuitemradio",
        "aria-checked": rule === mode,
        onClick: () => choose(mode)
      }, (0, import_react28.createElement)("span", { className: "bt-mail-rule-item-text" }, t(RULE_LABELS[mode])), rule === mode ? (0, import_react28.createElement)(CheckIcon) : null)),
      (0, import_react28.createElement)("div", { className: "dv-menu-sep", role: "separator" }),
      (0, import_react28.createElement)("button", {
        type: "button",
        role: "menuitem",
        onClick: () => {
          setOpen(false);
          actions.openConnectors?.();
        }
      }, (0, import_react28.createElement)("span", { className: "bt-mail-rule-item-text" }, t("Manage rules")))
    ) : null
  );
}
function mailFrom(request, roster) {
  const account = (roster?.connectors?.mail?.accounts ?? []).find((entry) => entry.id === request.account);
  return account?.address ?? request.account ?? "";
}
function mailView(request, roster, settled = false) {
  const from = mailFrom(request, roster);
  const attachments = request.attachmentDetails?.length ? t("Attachments: {names}", { names: request.attachmentDetails.map((a) => a.size !== void 0 ? `${a.name} (${humanSize(a.size)})` : a.name).join(", ") }) : "";
  const done = request.status === "sent" ? t("Sent") : request.status === "failed" ? t("Failed") : t("Send");
  const fields = [
    { id: "subject", label: "", value: String(request.subject ?? ""), placeholder: t("Subject") },
    { id: "from", label: t("From"), value: String(from), readOnly: true },
    { id: "to", label: t("To"), value: String(request.to ?? ""), placeholder: "name@example.com" },
    ...settled && !request.cc ? [] : [{ id: "cc", label: t("Cc"), value: String(request.cc ?? ""), placeholder: "name@example.com" }],
    ...request.bcc ? [{ id: "bcc", label: t("Bcc"), value: String(request.bcc ?? ""), placeholder: "name@example.com" }] : [],
    { id: "body", label: "", value: String(request.body ?? ""), multiline: true, placeholder: t("Write a message…") }
  ];
  return {
    type: "stack",
    children: [
      {
        type: "form",
        id: "send",
        submitLabel: settled ? done : t("Send"),
        cancelLabel: settled ? t("Discarded") : t("Discard"),
        fields
      },
      attachments ? { type: "text", tone: "muted", text: literal(attachments) } : null
    ].filter(Boolean)
  };
}
function MailSendCard({ sessionId, bot, request, roster, actions, inline = false }) {
  const [busy, setBusy] = (0, import_react28.useState)(false);
  const [rule, setRule] = (0, import_react28.useState)("require-approval");
  const busyRef = (0, import_react28.useRef)(false);
  const answer = (values) => {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    const send = values?.canceled !== true && values?.fields !== void 0;
    void Promise.resolve(actions.mailSendAnswer(request.id, send ? "send" : "cancel", send ? { fields: values.fields, rule } : { rule })).catch(() => {
    }).finally(() => {
      busyRef.current = false;
      setBusy(false);
    });
  };
  return (0, import_react28.createElement)(RequestView2, {
    sessionId,
    kind: "mail",
    request,
    actions,
    inline,
    busy,
    title: t("Mail"),
    icon: (0, import_react28.createElement)(MailIcon),
    footStart: (0, import_react28.createElement)(MailApprovalMenu, { bot, request, rule, onPick: setRule, actions, disabled: busy }),
    view: mailView(request, roster),
    onAnswer: answer
  });
}
function SettledMail({ request, roster }) {
  const from = mailFrom(request, roster);
  const sent = request.status === "sent" || request.status === "failed";
  return (0, import_react28.createElement)(ViewCard, {
    title: t("Mail"),
    icon: (0, import_react28.createElement)(MailIcon),
    view: mailView(request, roster, true),
    settled: true,
    answer: {
      action: "send",
      values: sent ? { fields: { subject: String(request.subject ?? ""), from: String(from), to: String(request.to ?? ""), cc: String(request.cc ?? ""), bcc: String(request.bcc ?? ""), body: String(request.body ?? "") } } : { canceled: true }
    }
  });
}
function MailToolCell({ sessionId, callId, roster, actions, heldCards = NONE2 }) {
  const bot = roster.byId[sessionId];
  if (!bot) return (0, import_react28.createElement)(CellEmpty);
  const request = (roster.mailRequests?.[bot.id] ?? []).find((entry) => entry.callId === callId && (entry.sessionId ?? sessionId) === sessionId);
  if (request?.status === "pending" && heldCards[heldCardKey("mail", request.id)] > 0) return (0, import_react28.createElement)(CellEmpty);
  if (request) {
    return request.status === "pending" ? (0, import_react28.createElement)("div", { className: "bt-q-inline" }, (0, import_react28.createElement)(MailSendCard, { sessionId, bot, request, roster, actions, inline: true })) : (0, import_react28.createElement)("div", { className: "bt-q-inline" }, (0, import_react28.createElement)(SettledMail, { bot, request, roster }));
  }
  return (0, import_react28.createElement)(CellEmpty);
}
function MailDock({ sessionId, useRoster, useCards, useHeldCards, actions }) {
  const roster = useRoster((value) => value);
  const shown = useCards?.((state) => state[sessionId]) ?? NONE2;
  const held = useHeldCards?.((state) => state[sessionId]) ?? NONE2;
  const bot = roster.byId[sessionId];
  if (!bot || currentPart(bot) !== sessionId) return null;
  const drawn = (entry) => entry.callId && entry.sessionId === sessionId && shown[entry.callId] > 0 && !(held[heldCardKey("mail", entry.id)] > 0);
  const waiting = (roster.mailRequests?.[bot.id] ?? []).filter((entry) => entry.status === "pending" && !drawn(entry));
  if (waiting.length === 0) return null;
  return (0, import_react28.createElement)("div", { className: "bt-q-dock bt-secret-dock" }, waiting.map((request) => (0, import_react28.createElement)(MailSendCard, { key: request.id, sessionId, bot, request, roster, actions })));
}
var CONNECTOR_CSS = `
.bt-connector-mono{display:inline-flex;width:20px;height:20px;border-radius:6px;align-items:center;justify-content:center;background:var(--bt-accent);color:var(--bt-card);font-size:12px;font-weight:600;filter:hue-rotate(calc(var(--bt-hue,0)*1deg))}
.bt-connector-name{display:inline-flex;align-items:center;gap:6px}
.bt-connector-search{display:flex;flex-direction:column;gap:8px;padding:12px}
.bt-connector-chips{display:flex;flex-wrap:wrap;gap:6px}
.bt-connector-chips .bt-secret-seg{height:26px;padding:0 10px;border:.5px solid var(--bt-line)}
.bt-connector-chips .bt-secret-seg[aria-pressed=true]{background:var(--bt-active)}
.bt-connector-ro{padding-left:48px}
.bt-connector-device{display:flex;flex-wrap:wrap;align-items:center;gap:10px}
.bt-connector-copied:empty{display:none}
.bt-connector-copied-text{display:inline-flex;align-items:center;gap:4px;font-size:12px;line-height:16px;color:var(--bt-ink-2);animation:bt-veil-in .2s ease-out}
.bt-connector-copied-text svg{flex:none;width:13px;height:13px;color:var(--bt-green)}
.bt-connector-code{font-family:ui-monospace,Menlo,monospace;font-size:16px;letter-spacing:.12em;padding:4px 10px;border-radius:8px;background:var(--bt-hover)}
.bt-connector-bot .bt-set-copy{min-width:0}
.bt-mail-rule-wrap{position:relative;display:inline-flex;align-items:center}
.bt-mail-rule-btn{display:inline-flex;align-items:center;gap:4px;height:30px;padding:0 8px;border:0;border-radius:8px;background:none;color:var(--bt-ink-2);font:inherit;font-size:13px;font-weight:500;cursor:pointer;transition:background-color .12s ease,color .12s ease}
.bt-mail-rule-btn:hover:not(:disabled){background:var(--bt-hover);color:var(--bt-ink)}
.bt-mail-rule-btn:disabled{opacity:.4;cursor:default}
.bt-mail-rule-btn svg{width:13px;height:13px;color:var(--bt-ink-2)}
.dv-menu.bt-mail-rule-menu{position:absolute;left:0;bottom:calc(100% + 6px);z-index:20;min-width:190px;--dv-origin:bottom left}
.dv-menu.bt-mail-rule-menu button{justify-content:space-between;gap:12px}
.bt-mail-rule-item-text{flex:1 1 auto;min-width:0}
.dv-widget-stack:has(>.dv-widget-form){gap:8px}
.dv-widget-stack>.dv-widget-form{display:contents}
.dv-widget-stack>.dv-widget-form>.dv-q-foot{order:2;padding-top:4px}
.dv-widget-field[data-multiline] .dv-q-field{flex:1 1 auto}
.dv-q-textarea{field-sizing:content;min-height:66px;max-height:240px;overflow-y:auto;line-height:22px}
`;

