// src/client/phone-page.js
var import_react41 = require("react");
var OFF = { server: "", on: false, status: "off", phones: [], pairing: null };
var QUIET = 4;
function statusText3(phone) {
  if (phone.error) return phone.error;
  if (!phone.on) return t("Off. Phones cannot reach this computer.");
  if (phone.status === "online") return t("On. Paired phones can use Mark Bot here.");
  if (phone.status === "offline") return t("Cannot reach the Server. Trying again…");
  return t("Connecting…");
}
function QrCode({ text }) {
  const qr = qrcode_default(0, "M");
  qr.addData(text);
  qr.make();
  const count = qr.getModuleCount();
  const size = count + QUIET * 2;
  let path2 = "";
  for (let y = 0; y < count; y += 1) {
    for (let x = 0; x < count; x += 1) if (qr.isDark(y, x)) path2 += `M${x + QUIET} ${y + QUIET}h1v1h-1z`;
  }
  return (0, import_react41.createElement)(
    "svg",
    { className: "bt-phone-qr", viewBox: `0 0 ${size} ${size}`, role: "img", "aria-label": t("Pairing QR code"), shapeRendering: "crispEdges" },
    (0, import_react41.createElement)("rect", { width: size, height: size }),
    (0, import_react41.createElement)("path", { d: path2 })
  );
}
function minutesLeft(until) {
  return Math.max(0, Math.ceil((until - Date.now()) / 6e4));
}
var APP_DOWNLOAD = "https://github.com/mark-dsh/mark-dsh/releases/latest";
function PhonePage({ roster, actions, Section: Section2, Row: Row4 }) {
  const phone = roster.phone ?? OFF;
  const [server, setServer] = (0, import_react41.useState)(phone.server);
  const [busy, setBusy] = (0, import_react41.useState)(false);
  const [error, setError] = (0, import_react41.useState)(null);
  const [, tick] = (0, import_react41.useState)(0);
  (0, import_react41.useEffect)(() => {
    setServer(phone.server);
  }, [phone.server]);
  (0, import_react41.useEffect)(() => {
    if (!phone.pairing) return void 0;
    const timer = setInterval(() => tick((count) => count + 1), 15e3);
    return () => clearInterval(timer);
  }, [phone.pairing]);
  const run2 = (task) => {
    setBusy(true);
    setError(null);
    return task.catch((failure) => setError(failure?.message ?? String(failure))).finally(() => setBusy(false));
  };
  const saveServer = () => {
    if (busy || server.trim() === phone.server) return;
    void run2(actions.phoneSet({ server }));
  };
  const online = phone.on && phone.status === "online";
  return (0, import_react41.createElement)(
    "div",
    { className: "bt-phone" },
    (0, import_react41.createElement)(
      Section2,
      { title: t("Connection") },
      (0, import_react41.createElement)(
        Row4,
        { label: t("Phone access"), "data-tour": "tour-phone-power", hint: statusText3(phone), className: phone.error || phone.status === "offline" ? "bt-phone-warn" : "" },
        (0, import_react41.createElement)(Switch, { on: phone.on, label: t("Phone access"), disabled: busy, onChange: (on) => void run2(actions.phoneSet({ on })) })
      ),
      (0, import_react41.createElement)(Row4, { label: t("Server"), hint: t("The Relay Server that passes encrypted messages between your phone and this computer. It cannot read them.") }),
      (0, import_react41.createElement)(
        "div",
        { className: "bt-set-row bt-phone-server" },
        (0, import_react41.createElement)("input", { className: "bt-input", value: server, placeholder: "wss://relay.dsbot.app/v1/link", spellCheck: false, "aria-label": t("Server"), onChange: (event) => setServer(event.target.value), onKeyDown: (event) => {
          if (event.key === "Enter") saveServer();
        } }),
        (0, import_react41.createElement)("button", { type: "button", className: "bt-soft bt-soft-sm", disabled: busy || server.trim() === phone.server, onClick: saveServer }, t("Save"))
      )
    ),
    error ? (0, import_react41.createElement)("div", { className: "bt-connector-error bt-phone-error", role: "alert" }, error) : null,
    (0, import_react41.createElement)(
      Section2,
      { title: t("Phone app") },
      (0, import_react41.createElement)(
        Row4,
        { label: t("Android beta") },
        (0, import_react41.createElement)("a", { className: "bt-soft bt-soft-sm", href: APP_DOWNLOAD, target: "_blank", rel: "noopener noreferrer" }, t("Download"))
      )
    ),
    (0, import_react41.createElement)(Section2, { title: t("Pair a phone"), "data-tour": "tour-phone-pair" }, phone.pairing ? (0, import_react41.createElement)(
      "div",
      { className: "bt-phone-pair" },
      (0, import_react41.createElement)(QrCode, { text: phone.pairing.uri }),
      (0, import_react41.createElement)(
        "div",
        { className: "bt-phone-pair-copy" },
        (0, import_react41.createElement)("span", null, t("Scan this code with the 马克 Bot app on your phone.")),
        (0, import_react41.createElement)("span", { className: "bt-set-hint" }, t("The code works once. It stops working in {count} min.", { count: minutesLeft(phone.pairing.expiresAt) })),
        (0, import_react41.createElement)("div", null, (0, import_react41.createElement)("button", { type: "button", className: "bt-soft bt-soft-sm", disabled: busy, onClick: () => void run2(actions.phonePairCancel()) }, t("Cancel")))
      )
    ) : (0, import_react41.createElement)(
      Row4,
      { label: t("Show a QR code"), hint: online ? t("Your phone scans it once. After that it connects by itself.") : t("Turn on phone access first") },
      (0, import_react41.createElement)("button", { type: "button", className: "bt-soft bt-soft-sm", "data-tour": "tour-phone-show", disabled: busy || !online, onClick: () => void run2(actions.phonePair()) }, t("Show"))
    )),
    (0, import_react41.createElement)(Section2, { title: t("Phones") }, phone.phones.length === 0 ? (0, import_react41.createElement)(Row4, { label: t("No phones yet") }) : phone.phones.map((entry) => (0, import_react41.createElement)(Row4, {
      key: entry.id,
      label: entry.name || t("Phone"),
      hint: entry.connected ? t("Connected") : t("Paired on {date}", { date: new Date(entry.pairedAt).toLocaleDateString(dateLocale(), { dateStyle: "medium" }) })
    }, (0, import_react41.createElement)("button", { type: "button", className: "bt-soft bt-soft-sm", disabled: busy, onClick: () => void run2(actions.phoneRemove(entry.id)) }, t("Remove")))))
  );
}

