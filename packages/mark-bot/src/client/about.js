// src/client/about.js
var import_react45 = require("react");
var CHEER_MS = 1800;
function botHint(update) {
  if (update.phase === "installing") return t("Updating 马克…");
  if (update.phase === "installed") return t("Restart DSH to start using 马克 {version}.", { version: update.installed ?? update.latest });
  if (update.phase === "updated") return t("马克 {version} is installed.", { version: update.installed ?? update.latest });
  if (update.phase === "failed") return t("The update did not finish: {reason}", { reason: hostText(update.error ?? "") });
  if (update.available) return t("马克 {version} is available", { version: update.latest });
  if (update.source === "app") return t("Updates come with the desktop app.");
  if (update.enabled === false) return t("Update checks are off.");
  if (update.source === "path") return t("Installed from a local folder; update it there.");
  if (!update.checkedAt) return null;
  if (!update.latest && update.source !== "registry") return t("Updates are not offered for this install.");
  const checked = t("Checked {time}", { time: whenText(update.checkedAt) });
  return `${update.latest ? t("Up to date") : t("Could not check for updates.")} · ${checked}`;
}
function ownAppRow(ownApp) {
  if (ownApp === null || typeof ownApp !== "object") return null;
  const version = typeof ownApp.version === "string" ? ownApp.version : "";
  switch (ownApp.phase) {
    case "checking":
      return { hint: t("Checking for updates…"), button: null };
    case "current":
      return { hint: t("Up to date"), button: "check" };
    case "downloading":
      return { hint: t("Downloading {version}…", { version }), button: null };
    case "downloaded":
      return { hint: t("{version} is ready; it installs when you restart", { version }), button: "restart" };
    case "available":
      return { hint: t("{version} is available", { version }), button: "open" };
    case "failed":
      return { hint: t("Could not check for updates."), button: "check" };
    default:
      return null;
  }
}
function dshHint(dsh, shown) {
  if (dsh.phase === "installing") return t("Updating DSH…");
  if (dsh.phase === "installed") return t("Restart DSH to start using DSH {version}.", { version: dsh.installed ?? dsh.verified });
  if (dsh.phase === "failed") return t("The update did not finish: {reason}", { reason: hostText(dsh.error ?? "") });
  if (dsh.available === false && dsh.blockedBy) return t("Update 马克 {version} first.", { version: dsh.blockedBy });
  if (shown) return t("DSH {version} is available", { version: dsh.verified });
  return t("Version {version}", { version: dsh.current });
}
var linkProps = (href) => ({ className: "bt-soft bt-soft-sm bt-about-link", href, target: "_blank", rel: "noopener noreferrer" });
function AboutPage({ useUpdate, actions, run: run2, Section: Section2, Row: Row4, onStartTour = null }) {
  const update = useUpdate((value) => value) ?? {};
  const [checking, setChecking] = (0, import_react45.useState)(false);
  const [cheer, setCheer] = (0, import_react45.useState)(true);
  (0, import_react45.useEffect)(() => {
    if (!cheer) return void 0;
    const timer = setTimeout(() => setCheer(false), CHEER_MS);
    return () => clearTimeout(timer);
  }, [cheer]);
  const check = () => {
    setChecking(true);
    void run2(actions.checkUpdate()).then((done) => {
      setChecking(false);
      if (done) setCheer(true);
    });
  };
  const phase = update.phase ?? "idle";
  const dsh = update.dsh;
  const dshPhase = dsh?.phase ?? "idle";
  (0, import_react45.useEffect)(() => {
    if (phase === "installed" || phase === "updated" || dshPhase === "installed") setCheer(true);
  }, [phase, dshPhase]);
  const markState = checking ? "searching" : phase === "installing" || dshPhase === "installing" ? "working" : cheer ? "done" : "idle";
  const dshNew = showsDshRow(dsh, update.app);
  const dshShown = dshNew && dsh.available;
  const ownRow = update.source === "app" ? ownAppRow(update.ownApp) : null;
  const ownControl = ownRow?.button === "restart" ? (0, import_react45.createElement)("button", { type: "button", className: "bt-fb-primary", onClick: () => run2(actions.installOwnApp()) }, t("Restart to update")) : ownRow?.button === "check" ? (0, import_react45.createElement)("button", { type: "button", className: "bt-soft bt-soft-sm", onClick: () => run2(actions.checkOwnApp()) }, t("Check for updates")) : ownRow?.button === "open" ? (0, import_react45.createElement)("button", { type: "button", className: "bt-soft bt-soft-sm", onClick: () => run2(actions.openOwnApp()) }, t("Download")) : null;
  const botControl = ownRow !== null ? ownControl : phase === "installed" || phase === "updated" || update.source === "app" ? null : update.available || phase === "installing" ? (0, import_react45.createElement)(
    "button",
    { type: "button", className: "bt-fb-primary", disabled: phase === "installing", onClick: () => run2(actions.installUpdate()) },
    phase === "installing" ? t("Updating…") : phase === "failed" ? t("Try again") : t("Update")
  ) : (0, import_react45.createElement)("button", { type: "button", className: "bt-soft bt-soft-sm", disabled: checking || update.enabled === false, onClick: check }, checking ? t("Checking…") : t("Check for updates"));
  const dshControl = !dshNew || dshPhase === "installed" ? null : dsh.kind === "app" ? dsh.available ? (0, import_react45.createElement)("button", { type: "button", className: "bt-soft bt-soft-sm", onClick: () => run2(actions.openAppUpdates(dsh.verified)) }, t("Open updates")) : null : dsh.available || dshPhase !== "idle" ? (0, import_react45.createElement)(
    "button",
    { type: "button", className: "bt-fb-primary", disabled: dshPhase === "installing", onClick: () => run2(actions.installDshUpdate()) },
    dshPhase === "installing" ? t("Updating…") : dshPhase === "failed" ? t("Try again") : t("Update")
  ) : null;
  return [
    (0, import_react45.createElement)(
      "div",
      { key: "hero", className: "bt-about-hero" },
      (0, import_react45.createElement)("span", { className: "bt-about-mark" }, (0, import_react45.createElement)(BotMark, { bot: { ...BRAND_LOOK, id: "about" }, size: 52, state: markState, live: true, gaze: true, pokeable: true })),
      (0, import_react45.createElement)(
        "div",
        { className: "bt-about-copy" },
        (0, import_react45.createElement)("span", { className: "bt-about-name" }, t("马克")),
        update.current ? (0, import_react45.createElement)("span", { className: "bt-about-version" }, t("Version {version}", { version: update.current })) : null
      )
    ),
    (0, import_react45.createElement)("p", { key: "source", className: "bt-muted" }, "Based on mark-dsh 马克 Bot · Apache-2.0"),
    (0, import_react45.createElement)(
      Section2,
      { key: "updates", title: t("Updates") },
      (0, import_react45.createElement)(Row4, { label: t("马克"), hint: ownRow?.hint ?? botHint(update) }, botControl, update.available && update.notesUrl ? (0, import_react45.createElement)("a", linkProps(update.notesUrl), t("What's new")) : null),
      dsh?.current ? (0, import_react45.createElement)(Row4, { label: "DeepSeek Harness", hint: dshHint(dsh, dshShown) }, dshControl) : null
    ),
    (0, import_react45.createElement)(
      Section2,
      { key: "links", title: t("Links") },
      onStartTour ? (0, import_react45.createElement)(Row4, { label: t("Settings guide") }, (0, import_react45.createElement)("button", { type: "button", className: "bt-soft bt-soft-sm bt-with-icon", "data-tour-replay": "", onClick: onStartTour }, (0, import_react45.createElement)(CompassIcon), t("Start"))) : null,
      update.notesUrl ? (0, import_react45.createElement)(Row4, { label: t("Release notes") }, (0, import_react45.createElement)("a", linkProps(update.notesUrl), t("Open"))) : null,
      (0, import_react45.createElement)(Row4, { label: t("Report a problem") }, (0, import_react45.createElement)("button", { type: "button", className: "bt-soft bt-soft-sm", onClick: () => actions.openSettings("feedback") }, t("Open")))
    )
  ];
}
var ABOUT_CSS = `
.bt-about-hero{display:flex;align-items:center;gap:14px;padding:16px;border:1px solid var(--bt-line);border-radius:12px;background:var(--bt-card)}
.bt-about-mark{flex:none;display:inline-flex;position:relative}
.bt-about-mark::before{content:'';position:absolute;inset:-20%;border-radius:50%}
body:not([data-bt-motion=quiet]) .bt-about-mark:hover .bt-mark[data-live][data-state=idle]:not(.bt-mark-poke) .bt-b{rotate:8deg;translate:5% -1%;animation:bt-nuzzle .78s ease-in-out .32s infinite}
body:not([data-bt-motion=quiet]) .bt-about-mark:hover .bt-mark[data-live][data-state=idle] .bt-eye{scale:1 0;animation:none}
body:not([data-bt-motion=quiet]) .bt-about-mark:hover .bt-mark[data-live][data-state=idle] .bt-eye-happy{opacity:1;transition-delay:.1s}
.bt-about-copy{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px}
.bt-about-name{font-size:16px;line-height:22px;font-weight:600}
.bt-about-version{font-size:12px;line-height:16px;color:var(--bt-ink-2);font-variant-numeric:tabular-nums}
.bt-about-link{display:inline-flex;align-items:center;gap:6px;text-decoration:none}
.bt-about-link svg{width:14px;height:14px}
.bt-fb-primary:disabled{opacity:.6;cursor:default;filter:none}
`;

