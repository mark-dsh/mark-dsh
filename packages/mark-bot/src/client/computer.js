// src/client/computer.js
var import_react11 = require("react");
var LEVELS = [
  ["off", "Off"],
  ["view", "View only"],
  ["background", "Background"],
  ["foreground", "Foreground"]
];
var levelId = (bot) => LEVELS.some(([id]) => id === bot?.computer?.level) ? bot.computer.level : "background";
function LevelPicker({ bot, actions, run: run2, disabled }) {
  const level = levelId(bot);
  return (0, import_react11.createElement)("select", {
    className: "bt-select bt-level-pick",
    "aria-label": t("Computer use level"),
    value: level,
    disabled,
    onChange: (event) => run2(actions.computerSetLevel(bot.id, event.target.value))
  }, LEVELS.map(([id, label]) => (0, import_react11.createElement)("option", { key: id, value: id }, t(label))));
}
var PROVIDER_TEXT = {
  loading: ["Loading the provider…", "loading"],
  ready: ["Ready", "ready"],
  error: ["Could not load the provider", "error"],
  missing: ["The provider package is not installed", "error"],
  occupied: ["Another computer-use provider is running", "error"],
  unsupported: ["Computer use is not available on this platform", "error"]
};
function InstallRow({ install, Row: Row4 }) {
  const [copied, setCopied] = (0, import_react11.useState)(false);
  const copy2 = () => {
    void navigator.clipboard?.writeText(install.command).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    }, () => {
    });
  };
  return (0, import_react11.createElement)(
    Row4,
    { label: t("Install it in this DSH"), hint: t("Run {command}, then restart DSH.", { command: install.command }) },
    (0, import_react11.createElement)("button", { type: "button", className: "bt-soft bt-soft-sm", onClick: copy2 }, copied ? t("Copied") : t("Copy command"))
  );
}
var providerWorks = (provider) => provider.state === "ready" || provider.state === "loading";
function ComputerPage({ roster, actions, run: run2, Section: Section2, Row: Row4, Switch: Switch2 }) {
  const computer = roster.computer ?? { enabled: false };
  const [system, setSystem] = (0, import_react11.useState)(null);
  const provider = computer.provider ?? { state: computer.enabled ? "loading" : "off" };
  const refresh = () => {
    if (actions.computerSystemStatus) void Promise.resolve(actions.computerSystemStatus()).then(setSystem, () => {
    });
  };
  (0, import_react11.useEffect)(() => {
    if (computer.enabled && computer.macos === true && provider.state === "ready") refresh();
    else setSystem(null);
    return void 0;
  }, [computer.enabled, computer.macos, provider.state]);
  const perms = system ?? {};
  const permRow = (key, label) => {
    const state = perms[key]?.state ?? perms[key];
    const granted = state === "granted" || state === true;
    return (0, import_react11.createElement)(
      Row4,
      { key, label: t(label) },
      (0, import_react11.createElement)("span", { className: "bt-perm-state", "data-on": granted || void 0 }, granted ? t("Allowed") : t("Not allowed")),
      granted ? null : (0, import_react11.createElement)("button", { type: "button", className: "bt-soft bt-soft-sm", onClick: () => run2(Promise.resolve(actions.computerPermission(key)).then(refresh)) }, t("Grant"))
    );
  };
  return [
    (0, import_react11.createElement)(
      Section2,
      { key: "switch", "data-tour": "tour-comp-switch" },
      (0, import_react11.createElement)(
        Row4,
        { label: t("Let Bots use the computer") },
        Switch2 === void 0 ? null : (0, import_react11.createElement)(Switch2, { label: t("Let Bots use the computer"), on: computer.enabled === true, onChange: (on) => run2(actions.computerSetEnabled(on)) })
      )
    ),
    computer.enabled ? (0, import_react11.createElement)(
      Section2,
      { key: "provider", title: t("Computer provider") },
      (0, import_react11.createElement)(
        Row4,
        { label: t(PROVIDER_TEXT[provider.state]?.[0] ?? PROVIDER_TEXT.error[0]), hint: provider.message },
        ["error", "missing", "occupied"].includes(provider.state) && actions.computerProviderRetry ? (0, import_react11.createElement)("button", { type: "button", className: "bt-soft bt-soft-sm", onClick: () => run2(actions.computerProviderRetry()) }, t("Retry")) : null
      ),
      provider.state === "missing" && provider.install?.command ? (0, import_react11.createElement)(InstallRow, { install: provider.install, Row: Row4 }) : null,
      computer.macos === true && provider.state === "ready" ? [permRow("accessibility", "Accessibility"), permRow("screenRecording", "Screen Recording")] : null
    ) : null,
    (0, import_react11.createElement)(
      Section2,
      { key: "bots", title: t("Bots") },
      computer.enabled && !providerWorks(provider) ? (0, import_react11.createElement)("p", { className: "bt-set-hint" }, t("Bots get no computer tools until the provider is ready.")) : null,
      roster.bots.map((bot) => (0, import_react11.createElement)(
        Row4,
        { key: bot.id, label: bot.name },
        (0, import_react11.createElement)(LevelPicker, { bot, actions, run: run2, disabled: !computer.enabled })
      ))
    )
  ];
}
function BotComputerCard({ bot, roster, actions, run: run2, Card: Card3, Row: Row4 }) {
  const computer = roster.computer ?? { enabled: false };
  const apps = Object.entries(bot.computer?.apps ?? {});
  return (0, import_react11.createElement)(
    Card3,
    { title: t("Control") },
    !computer.enabled ? (0, import_react11.createElement)(Row4, { label: t("Computer use") }, (0, import_react11.createElement)("span", { className: "bt-muted" }, t("Off in Settings → Computer use"))) : [
      (0, import_react11.createElement)(Row4, { key: "level", label: t("Computer use"), hint: providerWorks(computer.provider ?? { state: "loading" }) ? void 0 : t("Bots get no computer tools until the provider is ready.") }, (0, import_react11.createElement)(LevelPicker, { bot, actions, run: run2 })),
      apps.map(([key, app]) => (0, import_react11.createElement)(
        Row4,
        { key, label: app.name },
        (0, import_react11.createElement)("button", { type: "button", className: "bt-soft bt-soft-sm", onClick: () => run2(actions.computerRevokeApp(bot.id, key)) }, t("Revoke"))
      ))
    ]
  );
}
function ComputerView({ bot, actions, hooks }) {
  const live = hooks.useComputer?.((map) => map) ?? {};
  const entry = live.bots?.[bot.id] ?? { state: "idle", steps: [] };
  const [shot, setShot] = (0, import_react11.useState)(null);
  (0, import_react11.useEffect)(() => {
    const id = entry.lastShot?.attachmentId;
    if (id === void 0 || !actions.computerShot) {
      setShot(null);
      return void 0;
    }
    let current = true;
    void Promise.resolve(actions.computerShot(id)).then((value) => {
      if (current) setShot(value);
    }, () => {
    });
    return () => {
      current = false;
    };
  }, [entry.lastShot?.attachmentId]);
  const controlLabel = { idle: "Idle", bot: "Operating", user: "You have the computer", waiting: "Waiting for you" }[entry.state] ?? "Idle";
  return (0, import_react11.createElement)(
    "div",
    { className: "bt-cview" },
    (0, import_react11.createElement)(
      "div",
      { className: "bt-cview-head" },
      (0, import_react11.createElement)("span", { className: "bt-cview-state", "data-state": entry.state }, t(controlLabel)),
      entry.app ? (0, import_react11.createElement)("span", { className: "bt-cview-app" }, entry.app) : null
    ),
    shot?.dataUrl ? (0, import_react11.createElement)("img", { className: "bt-cview-shot", src: shot.dataUrl, alt: t("Latest screenshot") }) : null,
    entry.waitingFor === "user-idle" ? (0, import_react11.createElement)("button", { type: "button", className: "bt-soft bt-soft-sm", onClick: () => void actions.computerAllowForeground(bot.id) }, t("Let it continue")) : null,
    (0, import_react11.createElement)(
      "div",
      { className: "bt-cview-actions" },
      (0, import_react11.createElement)("button", { type: "button", className: "bt-soft bt-soft-sm", onClick: () => void actions.computerStop(bot.id) }, t("Stop")),
      entry.state !== "user" ? (0, import_react11.createElement)("button", { type: "button", className: "bt-soft bt-soft-sm", onClick: () => void actions.computerTakeover(bot.id) }, t("Take over the computer")) : (0, import_react11.createElement)("button", { type: "button", className: "bt-soft bt-soft-sm", onClick: () => void actions.computerHandback(bot.id) }, t("Hand back"))
    ),
    entry.steps.length > 0 ? (0, import_react11.createElement)(
      "div",
      { className: "bt-cview-steps" },
      (0, import_react11.createElement)("div", { className: "bt-section-title" }, t("Recent steps")),
      [...entry.steps].reverse().map((step, index) => (0, import_react11.createElement)(
        "div",
        { key: index, className: "bt-cview-step", "data-ok": step.ok === false ? "no" : void 0 },
        (0, import_react11.createElement)("span", { className: "bt-cview-step-what" }, [step.app, step.action].filter(Boolean).join(" · ")),
        step.ok === false ? (0, import_react11.createElement)("span", { className: "bt-cview-step-err", title: step.error }, t("failed")) : null
      ))
    ) : null
  );
}
function PendingAppAccess({ ask, actions, inline }) {
  const [closed, setClosed] = (0, import_react11.useState)(false);
  const busyRef = (0, import_react11.useRef)(false);
  const titleId = (0, import_react11.useId)();
  const keep = useDockHold(ask.sessionId, "computer-app", ask.id, actions, inline);
  const answer = (choice) => {
    if (busyRef.current) return;
    busyRef.current = true;
    keep();
    setClosed(true);
    void Promise.resolve(actions.computerAppAnswer(ask.id, choice)).catch((error) => {
      setClosed(false);
      actions.reportError?.(error, "computer");
    });
  };
  return (0, import_react11.createElement)(
    "div",
    {
      className: inline ? "bt-q-inline" : "bt-q-dock",
      style: closed ? { display: "none" } : void 0,
      onFocusCapture: keep,
      onPointerDownCapture: keep
    },
    (0, import_react11.createElement)(
      "section",
      { className: inline ? "bt-q" : "bt-q bt-q-raised", role: "group", "aria-labelledby": titleId },
      (0, import_react11.createElement)(
        "div",
        { className: "bt-q-head" },
        (0, import_react11.createElement)(
          "div",
          { className: "bt-q-text" },
          (0, import_react11.createElement)("p", { className: "bt-q-title", id: titleId }, t("Allow {name} to use {app}?", { name: ask.botName ?? "a Bot", app: ask.appName }))
        )
      ),
      (0, import_react11.createElement)(
        "div",
        { className: "bt-q-foot" },
        (0, import_react11.createElement)("button", { type: "button", className: "bt-q-btn", onClick: () => answer("deny") }, t("Deny")),
        (0, import_react11.createElement)("button", { type: "button", className: "bt-q-btn", onClick: () => answer("once") }, t("This time")),
        (0, import_react11.createElement)("button", { type: "button", className: "bt-q-submit", onClick: () => answer("always") }, t("Always"))
      )
    )
  );
}
var ACTION_NAMES = { click: "Click", doubleClick: "Double click", rightClick: "Right click", drag: "Drag", typeText: "Type", pressKey: "Key", hotkey: "Hotkey", scroll: "Scroll", screenshot: "Screenshot", getScreenSize: "Screen size", getCapabilities: "Capabilities", listApps: "List apps", listWindows: "List windows", getState: "State", getAccessibilityTree: "Accessibility tree", launchApp: "Launch", killApp: "Kill", bringToFront: "Bring to front", invokeMenu: "Menu", setValue: "Set value", getWindowState: "Window state", verifyState: "Verify state" };
var actionName = (method) => {
  const known = ACTION_NAMES[method];
  if (known !== void 0) return known;
  const words = String(method ?? "").replace(/^cua_driver_native__/, "").replace(/([a-z])([A-Z])/g, "$1 $2").replace(/_/g, " ").trim();
  return words === "" ? "Computer" : words[0].toUpperCase() + words.slice(1);
};
function ComputerCallRow({ sessionId, call: call2, roster, actions, hooks }) {
  const { value: argValue } = toolArgs(call2);
  const method = argValue("method") ?? String(call2?.name ?? "").replace(/^cua_driver_native__/, "");
  const stepApp = hooks?.useComputer?.((map) => (map.bots?.[roster.byId[sessionId]?.id]?.steps ?? []).find((step) => step.callId === call2?.callId)?.app);
  const selector = argValue("params")?.selector;
  const app = stepApp ?? (method === "getApp" && typeof selector === "string" && selector !== "" ? selector : void 0);
  const shot = (call2?.content ?? []).find((block) => (block?.type === "image" || block?.type === "file") && block.attachment !== void 0)?.attachment;
  const [url, setUrl] = (0, import_react11.useState)(null);
  const [open, setOpen] = (0, import_react11.useState)(false);
  (0, import_react11.useEffect)(() => {
    const id = shot?.attachmentId;
    if (id === void 0 || !actions.computerShot) {
      setUrl(null);
      return void 0;
    }
    let current = true;
    void Promise.resolve(actions.computerShot(id)).then((value) => {
      if (current) setUrl(value?.dataUrl ?? null);
    }, () => {
    });
    return () => {
      current = false;
    };
  }, [shot?.attachmentId]);
  return (0, import_react11.createElement)(
    "div",
    { className: "bt-cstep" },
    (0, import_react11.createElement)("span", { className: "bt-cstep-label" }, app !== void 0 ? `${app} · ${actionName(method)}` : actionName(method)),
    url !== null ? (0, import_react11.createElement)(
      "button",
      { type: "button", className: open ? "bt-cstep-shot bt-cstep-shot-open" : "bt-cstep-shot", onClick: () => setOpen((value) => !value) },
      (0, import_react11.createElement)("img", { src: url, alt: actionName(method) })
    ) : null
  );
}
function AppAccessCall({ sessionId, callId, roster, actions, heldCards, hooks }) {
  const bot = roster.byId[sessionId];
  const ask = hooks.useComputer?.((map) => Object.values(map.asks ?? {}).find((item) => item.callId === callId));
  if (!bot || ask === void 0 || !actions.computerAppAnswer) return (0, import_react11.createElement)(CellEmpty);
  if (heldCards?.[heldCardKey("computer-app", ask.id)] > 0) return (0, import_react11.createElement)(CellEmpty);
  return (0, import_react11.createElement)(PendingAppAccess, { key: ask.id, ask: { ...ask, botName: bot.name }, actions, inline: true });
}
function AppAccessDock({ sessionId, useRoster, useCards, useHeldCards, useComputer, actions }) {
  const bot = useRoster((value) => value.byId[sessionId]);
  const ask = useComputer?.((map) => bot ? Object.values(map.asks ?? {}).find((item) => item.botId === bot.id) : void 0);
  const drawn = useCards?.((state) => ask?.callId !== void 0 && state[sessionId]?.[ask.callId] > 0) === true;
  const held = useHeldCards?.((state) => state[sessionId]?.[heldCardKey("computer-app", ask?.id)] > 0) === true;
  if (!bot || ask === void 0 || !actions.computerAppAnswer || drawn && !held) return null;
  return (0, import_react11.createElement)(PendingAppAccess, { key: ask.id, ask: { ...ask, botName: bot.name }, actions, inline: false });
}
var HANDOFF_TITLES = {
  login: "Sign-in needed",
  payment: "Payment needed",
  captcha: "Verification needed",
  confirm: "Needs your confirmation",
  other: "Help needed on the computer"
};
var handoffTitle = (hold) => t(HANDOFF_TITLES[hold.reason] ?? HANDOFF_TITLES.other);
function PendingComputerHandoff({ sessionId, bot, hold, actions, inline }) {
  const [closed, setClosed] = (0, import_react11.useState)(false);
  const busyRef = (0, import_react11.useRef)(false);
  const titleId = (0, import_react11.useId)();
  const keep = useDockHold(sessionId, "handoff", hold.callId ?? hold.id, actions, inline);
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
  const answer = (outcome) => run2(() => actions.computerHoldAnswer(bot.id, { callId: hold.callId ?? hold.id, outcome }), true);
  const takeOver = () => run2(async () => {
    await actions.computerTakeover(bot.id);
    actions.openDetails?.(sessionId, "computer");
  }, false);
  return (0, import_react11.createElement)(
    "div",
    {
      className: inline ? "bt-q-inline" : "bt-q-dock",
      style: closed ? { display: "none" } : void 0,
      onFocusCapture: keep,
      onPointerDownCapture: keep
    },
    (0, import_react11.createElement)(
      "section",
      { className: inline ? "bt-q bt-handoff" : "bt-q bt-q-raised bt-handoff", role: "group", "aria-labelledby": titleId },
      (0, import_react11.createElement)(
        "div",
        { className: "bt-q-head" },
        (0, import_react11.createElement)(
          "div",
          { className: "bt-q-text" },
          (0, import_react11.createElement)("p", { className: "bt-q-title", id: titleId }, handoffTitle(hold)),
          hold.note ? (0, import_react11.createElement)("div", { className: "bt-q-detail" }, hold.note) : null,
          taken ? (0, import_react11.createElement)(
            "div",
            { className: "bt-handoff-state", role: "status" },
            (0, import_react11.createElement)("span", { className: "bt-handoff-dot", "aria-hidden": true }),
            t("You control the computer")
          ) : null
        )
      )
    ),
    (0, import_react11.createElement)(
      "div",
      { className: "bt-q-foot" },
      (0, import_react11.createElement)("button", { type: "button", className: "bt-q-btn", onClick: () => answer("skip") }, t("Skip")),
      taken ? null : (0, import_react11.createElement)("button", { type: "button", className: "bt-q-btn", onClick: takeOver }, t("Take over")),
      (0, import_react11.createElement)("button", { type: "button", className: "bt-q-submit", onClick: () => answer("done") }, t("I'm done"))
    )
  );
}
function ComputerHandoffCall({ sessionId, callId, roster, actions, heldCards, hooks }) {
  const bot = roster.byId[sessionId];
  const hold = hooks.useComputer?.((map) => bot ? map.holds?.[bot.id] : void 0);
  if (!bot || hold?.callId !== callId || !actions.computerHoldAnswer) return (0, import_react11.createElement)(CellEmpty, { className: "bt-q-gone" });
  if (heldCards?.[heldCardKey("handoff", callId)] > 0) return (0, import_react11.createElement)(CellEmpty);
  return (0, import_react11.createElement)(PendingComputerHandoff, { key: callId, sessionId, bot, hold, actions, inline: true });
}
function ComputerHandoffDock({ sessionId, useRoster, useCards, useHeldCards, useComputer, actions }) {
  const bot = useRoster((value) => value.byId[sessionId]);
  const hold = useComputer?.((map) => bot ? map.holds?.[bot.id] : void 0);
  const holdKey = hold?.callId ?? hold?.id;
  const drawn = useCards?.((state) => state[sessionId]?.[holdKey] > 0) === true;
  const held = useHeldCards?.((state) => state[sessionId]?.[heldCardKey("handoff", holdKey)] > 0) === true;
  if (!bot || holdKey === void 0 || !actions.computerHoldAnswer || drawn && !held) return null;
  return (0, import_react11.createElement)(PendingComputerHandoff, { key: JSON.stringify([sessionId, holdKey]), sessionId, bot, hold, actions, inline: false });
}
function SettledComputerHandoff({ handoff }) {
  const skipped = handoff.outcome === "skipped";
  const returned = handoff.outcome === "returned";
  const title = t(HANDOFF_TITLES[handoff.reason] ?? HANDOFF_TITLES.other);
  return (0, import_react11.createElement)(
    "div",
    { className: "bt-q-inline" },
    (0, import_react11.createElement)(
      "div",
      { className: skipped ? "bt-q bt-q-settled bt-q-dismissed" : "bt-q bt-q-settled", role: "group", "aria-label": title },
      (0, import_react11.createElement)(
        "div",
        { className: "bt-q-head" },
        (0, import_react11.createElement)("div", { className: "bt-q-text" }, (0, import_react11.createElement)("p", { className: "bt-q-title" }, title)),
        skipped || returned ? (0, import_react11.createElement)("span", { className: "bt-q-badge" }, t(skipped ? "Skipped" : "Returned")) : (0, import_react11.createElement)("span", { className: "bt-q-check", title: t("Done") }, (0, import_react11.createElement)(CheckIcon))
      )
    )
  );
}
function ComputerIndicator({ useComputer, useRoster, actions }) {
  const live = useComputer?.((map) => map) ?? {};
  const roster = useRoster((value) => value);
  const leases = live.leases ?? [];
  const waiting = Object.entries(live.bots ?? {}).filter(([, entry]) => entry.waitingFor === "user-idle");
  if (leases.length === 0 && waiting.length === 0) return null;
  const botOf = (id) => roster.byId[id];
  const nameOf2 = (id) => botOf(id)?.name ?? t("a Bot");
  const avatarOf = (id) => {
    const look = lookOf(botOf(id));
    if (typeof look.image === "string" && look.image.startsWith("data:image/")) return (0, import_react11.createElement)("img", { className: "bt-cbar-ava", src: look.image, alt: "" });
    return (0, import_react11.createElement)("span", { className: "bt-cbar-ava bt-cbar-ava-dot", style: { background: look.color } }, String(nameOf2(id)).slice(0, 1));
  };
  const entries2 = [
    ...leases.map((entry) => ({ key: `l:${entry.botId}`, botId: entry.botId, waiting: false, app: entry.kind === "foreground" ? t("In the foreground") : entry.appName })),
    ...waiting.map(([botId]) => ({ key: `w:${botId}`, botId, waiting: true, app: t("waits for the computer") }))
  ];
  return (0, import_react11.createElement)(
    "div",
    { className: "bt-cbar", role: "status" },
    (0, import_react11.createElement)("span", { className: "bt-cbar-live", title: t("Computer use") }),
    ...entries2.flatMap((entry, index) => [
      index > 0 ? (0, import_react11.createElement)("span", { key: `s${index}`, className: "bt-cbar-sep" }) : null,
      (0, import_react11.createElement)(
        "span",
        { key: entry.key, className: entry.waiting ? "bt-cbar-entry bt-cbar-wait" : "bt-cbar-entry" },
        avatarOf(entry.botId),
        (0, import_react11.createElement)(
          "span",
          { className: "bt-cbar-text" },
          (0, import_react11.createElement)("b", { className: "bt-cbar-name" }, nameOf2(entry.botId)),
          (0, import_react11.createElement)("i", { className: "bt-cbar-app" }, entry.app)
        ),
        entry.waiting ? (0, import_react11.createElement)("button", { type: "button", className: "bt-cbar-go", onClick: () => void actions.computerAllowForeground(entry.botId) }, t("Let it continue")) : (0, import_react11.createElement)(
          "button",
          { type: "button", className: "bt-cbar-stop", "aria-label": t("Stop"), title: t("Stop"), onClick: () => void actions.computerStop(entry.botId) },
          (0, import_react11.createElement)("span", { className: "bt-cbar-stopsq" })
        )
      )
    ]),
    leases.length > 1 ? (0, import_react11.createElement)("button", { type: "button", className: "bt-cbar-all", onClick: () => void actions.computerStop(null, true) }, t("Stop all")) : null
  );
}
var COMPUTER_CSS = `
.bt-level-pick{max-width:200px}
.bt-perm-state{font-size:13px;color:var(--bt-ink-2);margin-right:8px}
.bt-perm-state[data-on]{color:var(--bt-green)}
.bt-cview{display:flex;flex-direction:column;gap:12px}
.bt-cview-head{display:flex;align-items:center;gap:8px}
.bt-cview-state{font-size:13px;font-weight:500}
.bt-cview-state[data-state=user]{color:var(--bt-accent)}
.bt-cview-app{font-size:13px;color:var(--bt-ink-2)}
.bt-cview-shot{max-width:100%;border-radius:8px;border:1px solid var(--bt-line)}
.bt-cview-actions{display:flex;gap:8px}
.bt-cview-steps{display:flex;flex-direction:column;gap:4px}
.bt-cview-step{display:flex;align-items:center;gap:6px;font-size:12.5px;color:var(--bt-ink-2)}
.bt-cview-step[data-ok=no]{color:var(--bt-danger)}
.bt-cview-step-err{font-size:11px}
.bt-cbar{position:absolute;top:8px;left:50%;transform:translateX(-50%);z-index:60;display:flex;align-items:center;gap:8px;max-width:min(760px,calc(100vw - 32px));padding:6px 12px;border-radius:999px;background:var(--bt-glass-bg);border:.5px solid var(--bt-glass-rim);box-shadow:var(--bt-glass-shadow);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);font-size:12.5px}
.bt-cbar-live{flex:none;width:7px;height:7px;border-radius:50%;background:var(--bt-danger);box-shadow:0 0 0 3px var(--bt-danger-glow)}
.bt-cbar-sep{flex:none;width:1px;height:14px;background:var(--bt-line);opacity:.7}
.bt-cbar-entry{display:flex;align-items:center;gap:6px;min-width:0}
.bt-cbar-ava{flex:none;width:16px;height:16px;border-radius:50%;object-fit:cover}
.bt-cbar-ava-dot{display:inline-flex;align-items:center;justify-content:center;color:var(--bt-mark-ink);font-size:9px;font-weight:600;line-height:1}
.bt-cbar-text{display:flex;align-items:baseline;gap:5px;min-width:0;overflow:hidden}
.bt-cbar-name{flex:none;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.bt-cbar-app{font-style:normal;color:var(--bt-ink-2);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:120px}
.bt-cbar-stop{flex:none;width:22px;height:22px;border:0;border-radius:50%;background:var(--bt-hover);color:var(--bt-ink-2);cursor:pointer;display:inline-flex;align-items:center;justify-content:center}
.bt-cbar-stopsq{width:8px;height:8px;border-radius:4px;background:currentColor}
.bt-cbar-stop:hover{background:var(--bt-danger);color:var(--bt-mark-ink)}
.bt-cbar-go,.bt-cbar-all{flex:none;border-radius:999px;padding:3px 10px;font:inherit;font-size:12px;cursor:pointer;white-space:nowrap;border:1px solid var(--bt-line-2)}
.bt-cbar-go{background:var(--bt-accent-soft);color:var(--bt-accent);border-color:var(--bt-accent-soft)}
.bt-cbar-all{background:var(--bt-danger-soft);color:var(--bt-danger);border-color:var(--bt-danger-soft)}
.bt-cstep{display:flex;align-items:center;gap:10px;padding:3px 0;color:var(--bt-ink-2);font-size:12.5px}
.bt-cstep-shot{flex:none;border:1px solid var(--bt-line);border-radius:8px;padding:0;background:none;cursor:zoom-in;overflow:hidden;max-height:40px}
.bt-cstep-shot img{display:block;max-height:40px;max-width:72px;object-fit:cover}
.bt-cstep-shot-open{max-height:none;cursor:zoom-out}
.bt-cstep-shot-open img{max-height:280px;max-width:480px}
`;

// node_modules/deep-view/src/react/ui.js
var import_react12 = require("react");
var FallbackMarkdown = ({ text }) => (0, import_react12.createElement)("span", null, String(text ?? ""));
var ViewUi = (0, import_react12.createContext)({ t: (key) => key, Markdown: FallbackMarkdown });
var useViewUi = () => (0, import_react12.useContext)(ViewUi);
var lineIcon2 = (paths) => function LineIcon() {
  return (0, import_react12.createElement)(
    "svg",
    { width: 15, height: 15, viewBox: "0 0 20 20", fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true },
    paths.map((d, index) => (0, import_react12.createElement)("path", { key: index, d }))
  );
};
var DotsIcon2 = lineIcon2(["M5 10h.01M10 10h.01M15 10h.01"]);
var CheckIcon2 = lineIcon2(["M4.5 10.5l3.5 3.5 7.5-8"]);
var DownloadIcon2 = lineIcon2(["M10 3.5v9", "M6.5 9.5L10 13l3.5-3.5", "M4 16h12"]);
var CopyIcon2 = lineIcon2(["M8.5 7h6A1.5 1.5 0 0 1 16 8.5v6a1.5 1.5 0 0 1-1.5 1.5h-6A1.5 1.5 0 0 1 7 14.5v-6A1.5 1.5 0 0 1 8.5 7z", "M4 12.5V5.5A1.5 1.5 0 0 1 5.5 4H13"]);
var InfoIcon2 = lineIcon2(["M10 3.5a6.5 6.5 0 1 1 0 13 6.5 6.5 0 0 1 0-13z", "M10 9.25v4", "M10 6.6h.01"]);
function CloseIcon2() {
  return (0, import_react12.createElement)("svg", { width: 16, height: 16, viewBox: "0 0 20 20", "aria-hidden": true }, (0, import_react12.createElement)("path", { d: "M5 5l10 10M15 5L5 15", stroke: "currentColor", strokeWidth: 1.6, strokeLinecap: "round" }));
}
function Segmented2({ label, value, className, children }) {
  return (0, import_react12.createElement)("div", { className: className ? `dv-seg ${className}` : "dv-seg", role: "group", "aria-label": label, "data-active": value }, children);
}
var keyLetter2 = (index) => String.fromCharCode(65 + index);
var isTypingTarget2 = (node) => node instanceof HTMLInputElement || node instanceof HTMLTextAreaElement || node instanceof HTMLSelectElement || node instanceof HTMLElement && node.isContentEditable;
var keyCards = /* @__PURE__ */ (() => {
  let count = 0;
  const listeners2 = /* @__PURE__ */ new Set();
  return {
    subscribe: (fn) => (listeners2.add(fn), () => listeners2.delete(fn)),
    getSnapshot: () => count,
    set: (change) => {
      count = change(count);
      for (const fn of listeners2) fn();
    }
  };
})();
function useOptionKeys2(count, onPick, ownRef) {
  const pick2 = (0, import_react12.useRef)(onPick);
  pick2.current = onPick;
  const listening = (0, import_react12.useSyncExternalStore)(keyCards.subscribe, keyCards.getSnapshot);
  (0, import_react12.useEffect)(() => {
    if (count === 0) return void 0;
    keyCards.set((value) => value + 1);
    const onKey = (event) => {
      if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey || event.key.length !== 1) return;
      if (isTypingTarget2(event.target) || isTypingTarget2(document.activeElement)) return;
      if (document.querySelector('[role="dialog"], [aria-modal="true"]') !== null) return;
      if (keyCards.getSnapshot() !== 1) return;
      const index = event.key.toUpperCase().charCodeAt(0) - 65;
      if (index >= 0 && index < count) {
        event.preventDefault();
        pick2.current(index);
      } else if (index === count && ownRef.current) {
        event.preventDefault();
        ownRef.current.focus();
      }
    };
    document.addEventListener("keydown", onKey, true);
    return () => {
      document.removeEventListener("keydown", onKey, true);
      keyCards.set((value) => value - 1);
    };
  }, [count, ownRef]);
  return count > 0 && listening <= 1;
}

// node_modules/deep-view/src/core/formula.js
var FUNCTIONS = {
  min: { args: [1, Infinity], run: (...values) => Math.min(...values.map(num)) },
  max: { args: [1, Infinity], run: (...values) => Math.max(...values.map(num)) },
  abs: { args: [1, 1], run: (value) => Math.abs(num(value)) },
  floor: { args: [1, 1], run: (value) => Math.floor(num(value)) },
  ceil: { args: [1, 1], run: (value) => Math.ceil(num(value)) },
  sqrt: { args: [1, 1], run: (value) => Math.sqrt(num(value)) },
  pow: { args: [2, 2], run: (base, power) => num(base) ** num(power) },
  round: { args: [1, 2], run: (value, digits = 0) => roundTo(num(value), digitsOf(digits)) },
  clamp: { args: [3, 3], run: (value, low, high) => Math.min(Math.max(num(value), num(low)), num(high)) },
  fixed: { args: [1, 2], run: (value, digits = 0) => roundTo(num(value), digitsOf(digits)).toFixed(digitsOf(digits)) },
  format: { args: [1, 2], run: (value, digits = 0) => grouped(num(value), digitsOf(digits)) },
  percent: { args: [1, 2], run: (value, digits = 0) => `${grouped(num(value) * 100, digitsOf(digits))}%` }
};
var FORMULA_FUNCTIONS = Object.keys(FUNCTIONS);
var CONSTANTS = /* @__PURE__ */ new Map([["true", true], ["false", false]]);
var MAX_NESTING = 64;
var FormulaError = class extends Error {
};
var fail = (message) => {
  throw new FormulaError(message);
};
function num(value) {
  if (typeof value === "number") return value;
  if (typeof value === "boolean") return value ? 1 : 0;
  const parsed = Number(value);
  if (typeof value === "string" && value.trim() !== "" && !Number.isNaN(parsed)) return parsed;
  return fail(`${JSON.stringify(value)} is not a number`);
}
var digitsOf = (digits) => {
  const value = num(digits);
  if (!Number.isInteger(value) || value < 0 || value > 10) fail("digits must be a whole number from 0 to 10");
  return value;
};
var roundTo = (value, digits) => {
  const scale = 10 ** digits;
  return Math.round(value * scale) / scale;
};
function grouped(value, digits) {
  if (!Number.isFinite(value)) return String(value);
  const [whole, part] = Math.abs(roundTo(value, digits)).toFixed(digits).split(".");
  const sign = value < 0 && Number(whole + (part ?? "")) !== 0 ? "-" : "";
  return `${sign}${whole.replace(/\B(?=(\d{3})+(?!\d))/g, ",")}${part ? `.${part}` : ""}`;
}
var IDENT = /^[A-Za-z_][A-Za-z0-9_]*$/;
var isName = (value) => typeof value === "string" && IDENT.test(value);
var OPERATORS = ["==", "!=", "<=", ">=", "&&", "||", "+", "-", "*", "/", "%", "<", ">", "!", "?", ":", "(", ")", ","];
function tokenize(source) {
  const tokens = [];
  let at = 0;
  while (at < source.length) {
    const char = source[at];
    if (/\s/.test(char)) {
      at += 1;
      continue;
    }
    const number = /^(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?/.exec(source.slice(at));
    if (number) {
      tokens.push({ kind: "number", value: Number(number[0]), at });
      at += number[0].length;
      continue;
    }
    const name = /^[A-Za-z_][A-Za-z0-9_]*/.exec(source.slice(at));
    if (name) {
      tokens.push({ kind: "name", value: name[0], at });
      at += name[0].length;
      continue;
    }
    if (char === '"' || char === "'") {
      let end = at + 1;
      let text = "";
      while (end < source.length && source[end] !== char) {
        if (source[end] === "\\" && end + 1 < source.length) {
          text += source[end + 1];
          end += 2;
          continue;
        }
        text += source[end];
        end += 1;
      }
      if (end >= source.length) fail(`unclosed string at ${at + 1}`);
      tokens.push({ kind: "string", value: text, at });
      at = end + 1;
      continue;
    }
    const operator = OPERATORS.find((op) => source.startsWith(op, at));
    if (operator === void 0) fail(`unexpected ${JSON.stringify(char)} at ${at + 1}`);
    tokens.push({ kind: "op", value: operator, at });
    at += operator.length;
  }
  return tokens;
}
var BINARY = [["||"], ["&&"], ["==", "!="], ["<", "<=", ">", ">="], ["+", "-"], ["*", "/", "%"]];
function parse(source) {
  const tokens = tokenize(source);
  let index = 0;
  let depth = 0;
  const peek = () => tokens[index];
  const isOp = (value) => peek()?.kind === "op" && peek().value === value;
  const expect = (value) => {
    if (!isOp(value)) fail(peek() ? `expected "${value}" at ${peek().at + 1}` : `expected "${value}" at the end`);
    index += 1;
  };
  const nest = (read) => {
    depth += 1;
    if (depth > MAX_NESTING) fail(`nested more than ${MAX_NESTING} levels`);
    const node = read();
    depth -= 1;
    return node;
  };
  const ternary = () => nest(() => {
    const test = binary2(0);
    if (!isOp("?")) return test;
    index += 1;
    const yes = ternary();
    expect(":");
    return { type: "if", test, yes, no: ternary() };
  });
  const binary2 = (level) => {
    if (level === BINARY.length) return unary();
    let left = binary2(level + 1);
    while (peek()?.kind === "op" && BINARY[level].includes(peek().value)) {
      const op = peek().value;
      index += 1;
      left = { type: "binary", op, left, right: binary2(level + 1) };
    }
    return left;
  };
  const unary = () => {
    if (isOp("-") || isOp("!") || isOp("+")) {
      const op = peek().value;
      index += 1;
      return nest(() => ({ type: "unary", op, value: unary() }));
    }
    return primary();
  };
  const primary = () => {
    const token = peek();
    if (token === void 0) fail("the formula ends too early");
    index += 1;
    if (token.kind === "number" || token.kind === "string") return { type: "value", value: token.value };
    if (token.kind === "op" && token.value === "(") {
      const inner = ternary();
      expect(")");
      return inner;
    }
    if (token.kind !== "name") fail(`unexpected "${token.value}" at ${token.at + 1}`);
    if (!isOp("(")) return CONSTANTS.has(token.value) ? { type: "value", value: CONSTANTS.get(token.value) } : { type: "name", name: token.value };
    const fn = Object.hasOwn(FUNCTIONS, token.value) ? FUNCTIONS[token.value] : void 0;
    if (fn === void 0) fail(`unknown function "${token.value}"; allowed: ${FORMULA_FUNCTIONS.join(", ")}`);
    index += 1;
    const args = [];
    if (!isOp(")")) {
      args.push(ternary());
      while (isOp(",")) {
        index += 1;
        args.push(ternary());
      }
    }
    expect(")");
    if (args.length < fn.args[0] || args.length > fn.args[1]) {
      fail(`${token.value}() takes ${fn.args[0] === fn.args[1] ? fn.args[0] : fn.args[1] === Infinity ? `at least ${fn.args[0]}` : `${fn.args[0]} or ${fn.args[1]}`} argument${fn.args[1] === 1 ? "" : "s"}; got ${args.length}`);
    }
    return { type: "call", name: token.value, args };
  };
  if (tokens.length === 0) fail("the formula is empty");
  const tree = ternary();
  if (index < tokens.length) fail(`unexpected "${peek().value}" at ${peek().at + 1}`);
  return tree;
}
function namesIn(node, found = /* @__PURE__ */ new Set()) {
  if (node.type === "name") found.add(node.name);
  else if (node.type === "unary") namesIn(node.value, found);
  else if (node.type === "binary") {
    namesIn(node.left, found);
    namesIn(node.right, found);
  } else if (node.type === "if") {
    namesIn(node.test, found);
    namesIn(node.yes, found);
    namesIn(node.no, found);
  } else if (node.type === "call") for (const arg of node.args) namesIn(arg, found);
  return found;
}
function compileFormula(source) {
  if (typeof source !== "string") return { error: "expected a formula string" };
  try {
    const tree = parse(source);
    return { tree, names: [...namesIn(tree)] };
  } catch (error) {
    if (error instanceof FormulaError) return { error: error.message };
    throw error;
  }
}
function run(node, lookup) {
  switch (node.type) {
    case "value":
      return node.value;
    case "name":
      return lookup(node.name);
    case "unary": {
      const value = run(node.value, lookup);
      if (node.op === "!") return !truthy(value);
      return node.op === "-" ? -num(value) : num(value);
    }
    case "if":
      return truthy(run(node.test, lookup)) ? run(node.yes, lookup) : run(node.no, lookup);
    case "call":
      return FUNCTIONS[node.name].run(...node.args.map((arg) => run(arg, lookup)));
    default:
      return binary(node, lookup);
  }
}
var truthy = (value) => typeof value === "string" ? value !== "" : Boolean(value);
function binary(node, lookup) {
  if (node.op === "&&") return truthy(run(node.left, lookup)) ? run(node.right, lookup) : false;
  if (node.op === "||") {
    const left2 = run(node.left, lookup);
    return truthy(left2) ? left2 : run(node.right, lookup);
  }
  const left = run(node.left, lookup);
  const right = run(node.right, lookup);
  switch (node.op) {
    case "+":
      return typeof left === "string" || typeof right === "string" ? `${show(left)}${show(right)}` : num(left) + num(right);
    case "-":
      return num(left) - num(right);
    case "*":
      return num(left) * num(right);
    case "/":
      return num(left) / num(right);
    case "%":
      return num(left) % num(right);
    case "==":
      return left === right;
    case "!=":
      return left !== right;
    case "<":
      return num(left) < num(right);
    case "<=":
      return num(left) <= num(right);
    case ">":
      return num(left) > num(right);
    default:
      return num(left) >= num(right);
  }
}
function show(value) {
  if (typeof value === "number") return Number.isFinite(value) ? String(Number(value.toPrecision(12))) : String(value);
  return String(value);
}
function createScope(inputs, lets) {
  const done = /* @__PURE__ */ new Map();
  const busy = /* @__PURE__ */ new Set();
  const lookup = (name) => {
    if (inputs.has(name)) return inputs.get(name);
    if (done.has(name)) return done.get(name);
    const tree = lets.get(name);
    if (tree === void 0) fail(`unknown name "${name}"`);
    if (busy.has(name)) fail(`"${name}" refers to itself`);
    busy.add(name);
    try {
      const value = run(tree, lookup);
      done.set(name, value);
      return value;
    } finally {
      busy.delete(name);
    }
  };
  return lookup;
}
function evaluate(tree, lookup) {
  try {
    return { value: run(tree, lookup) };
  } catch (error) {
    if (error instanceof FormulaError) return { error: error.message };
    if (error instanceof RangeError) return { error: "the formula is too deep to work out" };
    throw error;
  }
}

// node_modules/deep-view/src/core/views.js
var LAYOUT = ["stack", "row"];
var DISPLAY = ["text", "metric", "table", "chart", "progress", "callout", "sources", "html"];
var INPUT_TYPES = ["slider", "choice", "toggle", "number"];
var ANSWERS = ["options", "confirm", "form", "submit"];
var COMPONENTS = [...LAYOUT, ...DISPLAY, ...INPUT_TYPES, ...ANSWERS];
var TONES = ["good", "warn", "bad"];
var TEXT_TONES = ["muted"];
var CALLOUT_TONES = ["info", "good", "warn", "bad"];
var CHART_KINDS = ["bar", "hbar", "line", "area", "donut"];
var INTERACTIVE = new Set(ANSWERS);
var INPUTS = new Set(INPUT_TYPES);
var PROPS = {
  stack: ["children", "let"],
  row: ["children", "let"],
  text: ["text", "tone"],
  metric: ["label", "value", "tone", "caption"],
  table: ["columns", "rows"],
  chart: ["kind", "categories", "series", "unit", "caption"],
  progress: ["label", "percent", "value", "max", "valueLabel", "tone"],
  callout: ["text", "tone"],
  sources: ["items"],
  html: ["html", "summary", "height"],
  slider: ["id", "label", "min", "max", "step", "value", "unit"],
  choice: ["id", "label", "options", "value"],
  toggle: ["id", "label", "value"],
  number: ["id", "label", "min", "max", "step", "value", "unit"],
  options: ["id", "options", "multi"],
  confirm: ["id", "confirmLabel", "cancelLabel"],
  form: ["id", "fields", "submitLabel", "cancelLabel"],
  submit: ["id", "label"]
};
var FIELD_PROPS = ["id", "label", "placeholder", "value", "multiline", "readOnly"];
var MAX_DEPTH = 8;
var MAX_NODES = 64;
var MAX_CHILDREN = 16;
var MAX_TEXT = 2e3;
var MAX_CELL = 200;
var MAX_COLUMNS = 8;
var MAX_ROWS = 50;
var MAX_OPTIONS = 8;
var MAX_FIELDS = 6;
var SUMMARY_PART = 40;
var SUMMARY_COUNT = 8;
var RESERVED = /* @__PURE__ */ new Set(["true", "false"]);
var VIEW_BYTE_LIMIT = 8192;
var isRecord = (value) => value !== null && typeof value === "object" && !Array.isArray(value);
var quoted = (value) => JSON.stringify(value);
var allowed = (list) => list.join(", ");
var isNumber = (value) => typeof value === "number" && Number.isFinite(value);
var isScalar = (value) => typeof value === "string" || typeof value === "boolean" || isNumber(value);
var isFormula = (value) => isRecord(value) && Object.keys(value).length === 1 && Object.hasOwn(value, "=");
function viewBytes(title, view) {
  return new TextEncoder().encode(`${JSON.stringify(view) ?? ""}${title ?? ""}`).length;
}
var NUMERIC = ["value", "percent", "min", "max", "step", "height"];
var numeric = (value) => typeof value === "string" && value.trim() !== "" && !Number.isNaN(Number(value)) ? Number(value) : value;
function normalizeView(value, inFormFields = false) {
  if (Array.isArray(value)) return value.map((item) => normalizeView(item, inFormFields));
  if (!isRecord(value)) return value;
  const keys = Object.keys(value);
  if (keys.length === 1 && keys[0] === "item") {
    const inner = normalizeView(value.item, inFormFields);
    if (Array.isArray(inner)) return inner;
  }
  const out = {};
  for (const key of keys) Object.defineProperty(out, key, { value: normalizeView(value[key], inFormFields || key === "fields"), writable: true, enumerable: true, configurable: true });
  for (const field of NUMERIC) if ((field !== "value" || !inFormFields) && Object.hasOwn(out, field)) out[field] = numeric(out[field]);
  if (Array.isArray(out.values)) out.values = out.values.map(numeric);
  return out;
}
function validateView(view) {
  const ctx = { ids: /* @__PURE__ */ new Set(), nodes: 0, interactive: false, inputs: /* @__PURE__ */ new Map(), lets: /* @__PURE__ */ new Map(), formulas: [] };
  const error = checkNode(view, "view", 1, ctx) ?? checkFormulas(ctx);
  return error === void 0 ? { ok: true, interactive: ctx.interactive } : { ok: false, error };
}
function checkShownView(title, sent) {
  let bytes;
  try {
    bytes = viewBytes(title, sent);
  } catch {
    return { error: "The view is not JSON data." };
  }
  if (bytes > VIEW_BYTE_LIMIT) return { error: `The view is ${bytes} bytes; the limit is ${VIEW_BYTE_LIMIT}.` };
  if (title !== void 0 && title !== null && typeof title !== "string") return { error: "title: expected a string" };
  const named = String(title ?? "").trim();
  const view = normalizeView(sent);
  const checked = validateView(view);
  if (!checked.ok) return { error: checked.error };
  return { title: named, view, interactive: checked.interactive };
}
function checkNode(node, path2, depth, ctx) {
  if (!isRecord(node)) return `${path2}: expected a component object`;
  if (depth > MAX_DEPTH) return `${path2}: ${depth} levels exceeds the limit of ${MAX_DEPTH}`;
  ctx.nodes += 1;
  if (ctx.nodes > MAX_NODES) return `${path2}: ${ctx.nodes} components exceeds the limit of ${MAX_NODES}`;
  const type = node.type;
  if (!COMPONENTS.includes(type)) return `${path2}.type: unknown component ${quoted(type)}; allowed: ${allowed(COMPONENTS)}`;
  const props = PROPS[type];
  for (const key of Object.keys(node)) {
    if (key === "type" || props.includes(key)) continue;
    return `${path2}.${key}: unknown property ${quoted(key)}; allowed: ${allowed(props)}`;
  }
  if (INTERACTIVE.has(type)) ctx.interactive = true;
  switch (type) {
    case "stack":
    case "row":
      return checkLayout(node, path2, depth, ctx);
    case "text":
      return checkText(node, path2, ctx);
    case "metric":
      return checkMetric(node, path2, ctx);
    case "table":
      return checkTable(node, path2, ctx);
    case "chart":
      return checkChart(node, path2, ctx);
    case "progress":
      return checkProgress(node, path2, ctx);
    case "callout":
      return checkCallout(node, path2, ctx);
    case "sources":
      return checkSources(node, path2);
    case "html":
      return checkHtml(node, path2);
    case "slider":
    case "number":
      return checkNumberInput(node, path2, ctx);
    case "choice":
      return checkChoice(node, path2, ctx);
    case "toggle":
      return checkToggle(node, path2, ctx);
    case "options":
      return checkOptions(node, path2, ctx);
    case "confirm":
      return checkConfirm(node, path2, ctx);
    case "form":
      return checkForm(node, path2, ctx);
    default:
      return checkSubmit(node, path2, ctx);
  }
}
function checkLayout(node, path2, depth, ctx) {
  if (node.let !== void 0) {
    if (depth !== 1) return `${path2}.let: only the outermost component can define names`;
    if (!isRecord(node.let)) return `${path2}.let: expected an object of names to formulas`;
    for (const [name, source] of Object.entries(node.let)) {
      if (!isName(name) || RESERVED.has(name)) return `${path2}.let.${name}: a name is letters, digits and _, and starts with a letter or _`;
      if (typeof source !== "string") return `${path2}.let.${name}: expected a formula string`;
      ctx.lets.set(name, { source, path: `${path2}.let.${name}` });
    }
  }
  if (!Array.isArray(node.children)) return `${path2}.children: expected an array of 1 to ${MAX_CHILDREN} components`;
  if (node.children.length < 1 || node.children.length > MAX_CHILDREN) return `${path2}.children: expected 1 to ${MAX_CHILDREN} children; got ${node.children.length}`;
  for (let index = 0; index < node.children.length; index += 1) {
    const error = checkNode(node.children[index], `${path2}.children[${index}]`, depth + 1, ctx);
    if (error !== void 0) return error;
  }
  return void 0;
}
function checkValue(node, key, path2, ctx, kind, { required = false, max = MAX_TEXT } = {}) {
  const value = node[key];
  const at = `${path2}.${key}`;
  if (value === void 0) return required ? `${at}: ${expected(kind)}` : void 0;
  if (isFormula(value)) {
    ctx.formulas.push({ source: value["="], path: at, kind });
    return void 0;
  }
  if (kind === "number") return isNumber(value) ? void 0 : `${at}: ${expected(kind)}`;
  if (Array.isArray(kind)) return kind.includes(value) ? void 0 : `${at}: unknown tone ${quoted(value)}; allowed: ${allowed(kind)}`;
  if (kind === "string") {
    if (typeof value !== "string") return `${at}: ${expected(kind)}`;
    return value.length > max ? `${at}: ${value.length} characters exceeds the limit of ${max}` : void 0;
  }
  if (!isScalar(value)) return `${at}: ${expected(kind)}`;
  return void 0;
}
var expected = (kind) => kind === "number" ? "expected a number" : kind === "string" ? "expected a string" : Array.isArray(kind) ? `expected one of ${allowed(kind)}` : "expected a string or a number";
function checkText(node, path2, ctx) {
  return checkValue(node, "text", path2, ctx, "string", { required: true }) ?? checkValue(node, "tone", path2, ctx, TEXT_TONES);
}
function checkMetric(node, path2, ctx) {
  if (typeof node.label !== "string") return `${path2}.label: expected a string`;
  if (node.value === void 0) return `${path2}.value: expected a string or a number`;
  if (typeof node.value === "number" && !Number.isFinite(node.value)) return `${path2}.value: expected a finite number`;
  return checkValue(node, "value", path2, ctx, "scalar") ?? checkValue(node, "tone", path2, ctx, TONES) ?? checkValue(node, "caption", path2, ctx, "string");
}
function checkTable(node, path2, ctx) {
  if (!Array.isArray(node.columns)) return `${path2}.columns: expected an array of at most ${MAX_COLUMNS} columns`;
  if (node.columns.length > MAX_COLUMNS) return `${path2}.columns: ${node.columns.length} columns exceeds the limit of ${MAX_COLUMNS}`;
  for (let index = 0; index < node.columns.length; index += 1) {
    const column = node.columns[index];
    const at = `${path2}.columns[${index}]`;
    if (!isRecord(column)) return `${at}: expected a column object`;
    for (const key of Object.keys(column)) {
      if (key !== "key" && key !== "label") return `${at}.${key}: unknown property ${quoted(key)}; allowed: key, label`;
    }
    if (typeof column.key !== "string" || column.key === "") return `${at}.key: expected a non-empty string`;
    if (typeof column.label !== "string") return `${at}.label: expected a string`;
  }
  if (!Array.isArray(node.rows)) return `${path2}.rows: expected an array of at most ${MAX_ROWS} rows`;
  if (node.rows.length > MAX_ROWS) return `${path2}.rows: ${node.rows.length} rows exceeds the limit of ${MAX_ROWS}`;
  for (let row = 0; row < node.rows.length; row += 1) {
    const cells = node.rows[row];
    if (!Array.isArray(cells)) return `${path2}.rows[${row}]: expected an array of cells`;
    for (let column = 0; column < cells.length; column += 1) {
      const at = `${path2}.rows[${row}][${column}]`;
      if (isFormula(cells[column])) {
        ctx.formulas.push({ source: cells[column]["="], path: at, kind: "scalar" });
        continue;
      }
      const text = cellText(cells[column]);
      if (text.length > MAX_CELL) return `${at}: ${text.length} characters exceeds the limit of ${MAX_CELL}`;
    }
  }
  return void 0;
}
function checkChart(node, path2, ctx) {
  if (node.kind !== void 0 && !CHART_KINDS.includes(node.kind)) return `${path2}.kind: unknown chart ${quoted(node.kind)}; allowed: ${allowed(CHART_KINDS)}`;
  if (!Array.isArray(node.categories) || node.categories.length === 0) return `${path2}.categories: expected a non-empty array of labels`;
  for (let index = 0; index < node.categories.length; index += 1) {
    const label = node.categories[index];
    if (typeof label !== "string" && !isNumber(label)) return `${path2}.categories[${index}]: expected a string`;
  }
  if (!Array.isArray(node.series) || node.series.length === 0) return `${path2}.series: expected a non-empty array of { name?, values }`;
  if (node.kind === "donut" && node.series.length > 1) return `${path2}.series: a donut takes one series; got ${node.series.length}`;
  for (let index = 0; index < node.series.length; index += 1) {
    const series = node.series[index];
    const at = `${path2}.series[${index}]`;
    if (!isRecord(series)) return `${at}: expected a series object`;
    for (const key of Object.keys(series)) {
      if (key !== "name" && key !== "values") return `${at}.${key}: unknown property ${quoted(key)}; allowed: name, values`;
    }
    if (series.name !== void 0 && typeof series.name !== "string") return `${at}.name: expected a string`;
    if (!Array.isArray(series.values)) return `${at}.values: expected an array of numbers`;
    if (series.values.length !== node.categories.length) return `${at}.values: ${series.values.length} values for ${node.categories.length} categories`;
    for (let item = 0; item < series.values.length; item += 1) {
      const value = series.values[item];
      if (isFormula(value)) ctx.formulas.push({ source: value["="], path: `${at}.values[${item}]`, kind: "number" });
      else if (!isNumber(value)) return `${at}.values[${item}]: expected a number`;
    }
  }
  if (node.unit !== void 0 && typeof node.unit !== "string") return `${path2}.unit: expected a string`;
  if (node.caption !== void 0 && typeof node.caption !== "string") return `${path2}.caption: expected a string`;
  return void 0;
}
function checkProgress(node, path2, ctx) {
  if (node.label !== void 0 && typeof node.label !== "string") return `${path2}.label: expected a string`;
  if (node.percent === void 0 === (node.value === void 0)) return `${path2}: give percent (0 to 100), or value with max`;
  if (node.percent !== void 0 && !isFormula(node.percent)) {
    if (typeof node.percent !== "number" || !Number.isFinite(node.percent) || node.percent < 0 || node.percent > 100) return `${path2}.percent: expected a number from 0 to 100`;
  }
  if (node.value !== void 0 && node.max === void 0) return `${path2}.max: expected a number with value`;
  if (node.value === void 0 && node.max !== void 0) return `${path2}.value: expected a number with max`;
  return checkValue(node, "percent", path2, ctx, "number") ?? checkValue(node, "value", path2, ctx, "number") ?? checkValue(node, "max", path2, ctx, "number") ?? checkValue(node, "valueLabel", path2, ctx, "scalar") ?? checkValue(node, "tone", path2, ctx, TONES);
}
function checkCallout(node, path2, ctx) {
  return checkValue(node, "text", path2, ctx, "string", { required: true }) ?? checkValue(node, "tone", path2, ctx, CALLOUT_TONES);
}
function checkSources(node, path2) {
  if (!Array.isArray(node.items) || node.items.length === 0) return `${path2}.items: expected a non-empty array of { label, url }`;
  for (let index = 0; index < node.items.length; index += 1) {
    const item = node.items[index];
    const at = `${path2}.items[${index}]`;
    if (!isRecord(item)) return `${at}: expected a { label, url } object`;
    for (const key of Object.keys(item)) {
      if (key !== "label" && key !== "url") return `${at}.${key}: unknown property ${quoted(key)}; allowed: label, url`;
    }
    if (typeof item.label !== "string" || item.label.trim() === "") return `${at}.label: expected a non-empty string`;
    if (typeof item.url !== "string" || !/^https?:\/\/[^\s]+$/i.test(item.url)) return `${at}.url: expected an http(s) address`;
  }
  return void 0;
}
function checkHtml(node, path2) {
  if (typeof node.html !== "string" || node.html.trim() === "") return `${path2}.html: expected a non-empty string`;
  if (typeof node.summary !== "string" || node.summary.trim() === "") return `${path2}.summary: expected one line that says what the view shows`;
  if (node.height !== void 0 && (!isNumber(node.height) || node.height <= 0)) return `${path2}.height: expected a positive number of pixels`;
  return void 0;
}
function checkInputId(node, path2, ctx) {
  if (!isName(node.id) || RESERVED.has(node.id)) return `${path2}.id: an input id is letters, digits and _, and starts with a letter or _, so formulas can use it`;
  if (ctx.ids.has(node.id)) return `${path2}.id: duplicate id ${quoted(node.id)}`;
  ctx.ids.add(node.id);
  if (typeof node.label !== "string") return `${path2}.label: expected a string`;
  return void 0;
}
function checkNumberInput(node, path2, ctx) {
  const idError = checkInputId(node, path2, ctx);
  if (idError !== void 0) return idError;
  for (const key of ["min", "max", "step"]) {
    if (node[key] !== void 0 && !isNumber(node[key])) return `${path2}.${key}: expected a number`;
  }
  if (node.type === "slider" && (node.min === void 0 || node.max === void 0)) return `${path2}: a slider needs min and max`;
  if (node.min !== void 0 && node.max !== void 0 && node.max <= node.min) return `${path2}.max: expected more than min (${node.min})`;
  if (node.step !== void 0 && node.step <= 0) return `${path2}.step: expected more than 0`;
  if (!isNumber(node.value)) return `${path2}.value: expected a number`;
  if (node.min !== void 0 && node.value < node.min || node.max !== void 0 && node.value > node.max) return `${path2}.value: expected a number from ${node.min ?? "-∞"} to ${node.max ?? "∞"}`;
  if (node.unit !== void 0 && typeof node.unit !== "string") return `${path2}.unit: expected a string`;
  ctx.inputs.set(node.id, node.value);
  return void 0;
}
function checkChoice(node, path2, ctx) {
  const idError = checkInputId(node, path2, ctx);
  if (idError !== void 0) return idError;
  if (!Array.isArray(node.options) || node.options.length === 0) return `${path2}.options: expected a non-empty array of { label, value }`;
  const labels = /* @__PURE__ */ new Set();
  const values = /* @__PURE__ */ new Set();
  for (let index = 0; index < node.options.length; index += 1) {
    const option = node.options[index];
    const at = `${path2}.options[${index}]`;
    if (!isRecord(option)) return `${at}: expected a { label, value } object`;
    for (const key of Object.keys(option)) {
      if (key !== "label" && key !== "value") return `${at}.${key}: unknown property ${quoted(key)}; allowed: label, value`;
    }
    if (typeof option.label !== "string" || option.label.trim() === "") return `${at}.label: expected a non-empty string`;
    if (labels.has(option.label)) return `${at}.label: duplicate label ${quoted(option.label)}`;
    labels.add(option.label);
    const value = option.value ?? option.label;
    if (!isScalar(value)) return `${at}.value: expected a string, a number or true/false`;
    if (values.has(value)) return `${at}.value: duplicate value ${quoted(value)}`;
    values.add(value);
  }
  const chosen = node.value ?? choiceValue(node.options[0]);
  if (!values.has(chosen)) return `${path2}.value: expected one of the options' values`;
  ctx.inputs.set(node.id, chosen);
  return void 0;
}
function checkToggle(node, path2, ctx) {
  const idError = checkInputId(node, path2, ctx);
  if (idError !== void 0) return idError;
  if (node.value !== void 0 && typeof node.value !== "boolean") return `${path2}.value: expected true or false`;
  ctx.inputs.set(node.id, node.value === true);
  return void 0;
}
function checkOptions(node, path2, ctx) {
  const idError = checkId(node, path2, ctx);
  if (idError !== void 0) return idError;
  if (node.multi !== void 0 && typeof node.multi !== "boolean") return `${path2}.multi: expected a boolean`;
  if (!Array.isArray(node.options)) return `${path2}.options: expected an array of 1 to ${MAX_OPTIONS} options`;
  if (node.options.length < 1 || node.options.length > MAX_OPTIONS) return `${path2}.options: expected 1 to ${MAX_OPTIONS} options; got ${node.options.length}`;
  const labels = /* @__PURE__ */ new Set();
  for (let index = 0; index < node.options.length; index += 1) {
    const option = node.options[index];
    const at = `${path2}.options[${index}]`;
    if (!isRecord(option)) return `${at}: expected an option object`;
    for (const key of Object.keys(option)) {
      if (key !== "label" && key !== "description") return `${at}.${key}: unknown property ${quoted(key)}; allowed: label, description`;
    }
    if (typeof option.label !== "string" || option.label.trim() === "") return `${at}.label: expected a non-empty string`;
    if (labels.has(option.label)) return `${at}.label: duplicate label ${quoted(option.label)}`;
    labels.add(option.label);
    if (option.description !== void 0 && typeof option.description !== "string") return `${at}.description: expected a string`;
  }
  return void 0;
}
function checkConfirm(node, path2, ctx) {
  const idError = checkId(node, path2, ctx);
  if (idError !== void 0) return idError;
  if (node.confirmLabel !== void 0 && typeof node.confirmLabel !== "string") return `${path2}.confirmLabel: expected a string`;
  if (node.cancelLabel !== void 0 && typeof node.cancelLabel !== "string") return `${path2}.cancelLabel: expected a string`;
  return void 0;
}
function checkForm(node, path2, ctx) {
  const idError = checkId(node, path2, ctx);
  if (idError !== void 0) return idError;
  if (node.submitLabel !== void 0 && typeof node.submitLabel !== "string") return `${path2}.submitLabel: expected a string`;
  if (node.cancelLabel !== void 0 && typeof node.cancelLabel !== "string") return `${path2}.cancelLabel: expected a string`;
  if (!Array.isArray(node.fields)) return `${path2}.fields: expected an array of at most ${MAX_FIELDS} fields`;
  if (node.fields.length > MAX_FIELDS) return `${path2}.fields: ${node.fields.length} fields exceeds the limit of ${MAX_FIELDS}`;
  const seen = /* @__PURE__ */ new Set();
  for (let index = 0; index < node.fields.length; index += 1) {
    const field = node.fields[index];
    const at = `${path2}.fields[${index}]`;
    if (!isRecord(field)) return `${at}: expected a field object`;
    for (const key of Object.keys(field)) {
      if (!FIELD_PROPS.includes(key)) return `${at}.${key}: unknown property ${quoted(key)}; allowed: ${allowed(FIELD_PROPS)}`;
    }
    if (typeof field.id !== "string" || field.id === "") return `${at}.id: expected a non-empty string`;
    if (field.id === "__proto__") return `${at}.id: "__proto__" cannot be an id`;
    if (seen.has(field.id)) return `${at}.id: duplicate field id ${quoted(field.id)}`;
    seen.add(field.id);
    if (typeof field.label !== "string") return `${at}.label: expected a string`;
    if (field.placeholder !== void 0 && typeof field.placeholder !== "string") return `${at}.placeholder: expected a string`;
    if (field.value !== void 0) {
      if (typeof field.value !== "string") return `${at}.value: expected a string`;
      if (field.value.length > MAX_TEXT) return `${at}.value: ${field.value.length} characters exceeds the limit of ${MAX_TEXT}`;
    }
    if (field.multiline !== void 0 && typeof field.multiline !== "boolean") return `${at}.multiline: expected a boolean`;
    if (field.readOnly !== void 0 && typeof field.readOnly !== "boolean") return `${at}.readOnly: expected a boolean`;
  }
  return void 0;
}
function checkSubmit(node, path2, ctx) {
  const idError = checkId(node, path2, ctx);
  if (idError !== void 0) return idError;
  if (node.label !== void 0 && typeof node.label !== "string") return `${path2}.label: expected a string`;
  return void 0;
}
function checkId(node, path2, ctx) {
  if (typeof node.id !== "string" || node.id === "") return `${path2}.id: expected a non-empty string`;
  if (node.id === "__proto__") return `${path2}.id: "__proto__" cannot be an id`;
  if (ctx.ids.has(node.id)) return `${path2}.id: duplicate id ${quoted(node.id)}`;
  ctx.ids.add(node.id);
  return void 0;
}
function checkFormulas(ctx) {
  const known = /* @__PURE__ */ new Set([...ctx.inputs.keys(), ...ctx.lets.keys()]);
  const lets = /* @__PURE__ */ new Map();
  for (const [name, entry] of ctx.lets) {
    if (ctx.inputs.has(name)) return `${entry.path}: ${quoted(name)} is already an input id`;
    const compiled2 = compileFormula(entry.source);
    if (compiled2.error !== void 0) return `${entry.path}: ${compiled2.error}`;
    const unknown = compiled2.names.find((item) => !known.has(item));
    if (unknown !== void 0) return `${entry.path}: unknown name ${quoted(unknown)}; known: ${allowed([...known]) || "(none)"}`;
    lets.set(name, compiled2.tree);
  }
  const lookup = createScope(ctx.inputs, lets);
  for (const [name, entry] of ctx.lets) {
    const result = evaluate(lets.get(name), lookup);
    if (result.error !== void 0) return `${entry.path}: ${result.error}`;
  }
  for (const formula of ctx.formulas) {
    const compiled2 = compileFormula(formula.source);
    if (compiled2.error !== void 0) return `${formula.path}: ${compiled2.error}`;
    const unknown = compiled2.names.find((item) => !known.has(item));
    if (unknown !== void 0) return `${formula.path}: unknown name ${quoted(unknown)}; known: ${allowed([...known]) || "(none)"}`;
    const result = evaluate(compiled2.tree, lookup);
    if (result.error !== void 0) return `${formula.path}: ${result.error}`;
    const problem = kindProblem(result.value, formula.kind);
    if (problem !== void 0) return `${formula.path}: the formula gives ${quoted(result.value)}; ${problem}`;
  }
  return void 0;
}
function kindProblem(value, kind) {
  if (kind === "number") return isNumber(value) ? void 0 : "expected a number";
  if (Array.isArray(kind)) return kind.includes(value) ? void 0 : `expected one of ${allowed(kind)}`;
  if (kind === "string") return isScalar(value) ? void 0 : "expected text";
  return isScalar(value) ? void 0 : "expected a string or a number";
}
function cellText(value) {
  if (typeof value === "string") return value;
  const text = JSON.stringify(value);
  return typeof text === "string" ? text : "";
}
var compiled = /* @__PURE__ */ new WeakMap();
var treeOf = (formula) => {
  let entry = compiled.get(formula);
  if (entry === void 0) {
    entry = compileFormula(formula["="]);
    compiled.set(formula, entry);
  }
  return entry;
};
var choiceValue = (option) => option?.value ?? option?.label;
function walk(node, visit) {
  if (!isRecord(node)) return;
  visit(node);
  if (LAYOUT.includes(node.type) && Array.isArray(node.children)) for (const child of node.children) walk(child, visit);
}
function viewInputs(view) {
  const found = [];
  walk(view, (node) => {
    if (INPUTS.has(node.type)) found.push(node);
  });
  return found;
}
function inputDefault(node) {
  if (node.type === "toggle") return node.value === true;
  if (node.type === "choice") return node.value ?? choiceValue(Array.isArray(node.options) ? node.options[0] : void 0);
  return node.value;
}
var hasInputs = (view) => viewInputs(view).length > 0;
function viewScope(view, values = {}) {
  const inputs = /* @__PURE__ */ new Map();
  for (const node of viewInputs(view)) inputs.set(node.id, Object.hasOwn(values, node.id) ? values[node.id] : inputDefault(node));
  const lets = /* @__PURE__ */ new Map();
  for (const [name, source] of Object.entries(isRecord(view?.let) ? view.let : {})) {
    const entry = compileFormula(source);
    if (entry.tree !== void 0) lets.set(name, entry.tree);
  }
  return createScope(inputs, lets);
}
function resolve(value, lookup, fallback = void 0) {
  if (!isFormula(value)) return value;
  const entry = treeOf(value);
  if (entry.tree === void 0) return fallback;
  const result = evaluate(entry.tree, lookup);
  return result.error === void 0 ? result.value : fallback;
}
var asText = (value) => value === void 0 || value === null ? "" : show(value);
function clip(text) {
  const flat = String(text).replace(/\s+/g, " ").trim();
  return flat.length <= SUMMARY_PART ? flat : flat.slice(0, SUMMARY_PART);
}
var choiceLabel = (node, value) => (Array.isArray(node.options) ? node.options : []).find((option) => choiceValue(option) === value)?.label ?? asText(value);
function inputText(node, value) {
  if (node.type === "toggle") return value === true ? "on" : "off";
  if (node.type === "choice") return choiceLabel(node, value);
  return `${asText(value)}${node.unit ? ` ${node.unit}` : ""}`;
}
function progressPercent(node, lookup) {
  if (node.percent !== void 0) return Number(resolve(node.percent, lookup, 0));
  const max = Number(resolve(node.max, lookup, 0));
  return max > 0 ? Number(resolve(node.value, lookup, 0)) / max * 100 : 0;
}
function componentSummary(node, lookup) {
  const value = (item) => asText(resolve(item, lookup, ""));
  switch (node.type) {
    case "text":
      return `text: ${value(node.text)}`;
    case "metric":
      return `metric: ${node.label}=${value(node.value)}`;
    case "table":
      return `table: ${(Array.isArray(node.columns) ? node.columns : []).map((column) => column?.label ?? column?.key ?? "").filter(Boolean).join("/")}`;
    case "chart": {
      const series = Array.isArray(node.series) ? node.series[0] : void 0;
      const values = Array.isArray(series?.values) ? series.values : [];
      const unit = node.unit ? ` ${node.unit}` : "";
      return `chart: ${(Array.isArray(node.categories) ? node.categories : []).map((label, index) => `${label}=${value(values[index])}${unit}`).join(", ")}`;
    }
    case "progress":
      return `progress: ${node.label ? `${node.label} ` : ""}${Math.round(progressPercent(node, lookup))}%`;
    case "callout":
      return `callout: ${value(node.text)}`;
    case "sources":
      return `sources: ${(Array.isArray(node.items) ? node.items : []).map((item) => item?.label).filter(Boolean).join("/")}`;
    case "html":
      return `html: ${node.summary ?? ""}`;
    case "slider":
    case "number":
    case "choice":
    case "toggle":
      return `${node.type}: ${node.label}=${inputText(node, inputDefault(node))}`;
    case "options":
      return `options: ${(Array.isArray(node.options) ? node.options : []).map((option) => option?.label).filter(Boolean).join("/")}`;
    case "confirm":
      return "confirm";
    case "form":
      return `form: ${(Array.isArray(node.fields) ? node.fields : []).map((field) => field?.label || field?.id).filter(Boolean).join("/")}`;
    case "submit":
      return `submit: ${node.label ?? "Send"}`;
    default:
      return void 0;
  }
}
function viewSummary(view) {
  const parts = [];
  const lookup = viewScope(view);
  const visit = (node) => {
    if (parts.length >= SUMMARY_COUNT || !isRecord(node)) return;
    const line = componentSummary(node, lookup);
    if (line !== void 0) parts.push(clip(line));
    if (parts.length >= SUMMARY_COUNT || !LAYOUT.includes(node.type) || !Array.isArray(node.children)) return;
    for (const child of node.children) visit(child);
  };
  visit(view);
  return parts.join("; ");
}
function inputsSummary(view, inputs) {
  if (!isRecord(inputs)) return "";
  return viewInputs(view).filter((node) => Object.hasOwn(inputs, node.id)).map((node) => `${node.label || node.id}=${inputText(node, inputs[node.id])}`).join("; ");
}
function interactiveNodes(node, found = []) {
  walk(node, (item) => {
    if (INTERACTIVE.has(item.type)) found.push(item);
  });
  return found;
}
function validateViewAnswer(view, action, values) {
  const nodes = interactiveNodes(view);
  if (typeof action !== "string" || action === "") return { error: `action: expected an interactive component id; allowed: ${allowed(nodes.map((node2) => node2.id))}` };
  const node = nodes.find((item) => item.id === action);
  if (node === void 0) return { error: `action: no interactive component with id ${quoted(action)}; allowed: ${allowed(nodes.map((item) => item.id))}` };
  if (!isRecord(values)) return { error: "values: expected an object" };
  const inputs = validateInputs(view, values.inputs);
  if (inputs.error !== void 0) return inputs;
  const extra = inputs.inputs === void 0 ? {} : { inputs: inputs.inputs };
  if (node.type === "submit") return { ...extra };
  const own = node.type === "options" ? validateOptions(node, values) : node.type === "confirm" ? validateConfirm(values) : validateForm(node, values);
  return own.error === void 0 ? { ...own, ...extra } : own;
}
function validateInputs(view, sent) {
  const nodes = viewInputs(view);
  if (nodes.length === 0) return sent === void 0 ? {} : { error: "values.inputs: this view has no inputs" };
  if (sent !== void 0 && !isRecord(sent)) return { error: "values.inputs: expected an object of input ids to values" };
  const given = sent ?? {};
  const ids = nodes.map((node) => node.id);
  const unknown = Object.keys(given).find((key) => !ids.includes(key));
  if (unknown !== void 0) return { error: `values.inputs.${unknown}: unknown input; allowed: ${allowed(ids)}` };
  const inputs = {};
  for (const node of nodes) {
    const value = Object.hasOwn(given, node.id) ? given[node.id] : inputDefault(node);
    const at = `values.inputs.${node.id}`;
    if (node.type === "toggle" && typeof value !== "boolean") return { error: `${at}: expected true or false` };
    if (node.type === "choice" && !(Array.isArray(node.options) ? node.options : []).some((option) => choiceValue(option) === value)) return { error: `${at}: expected one of the options' values` };
    if (node.type === "slider" || node.type === "number") {
      if (!isNumber(value)) return { error: `${at}: expected a number` };
      if (node.min !== void 0 && value < node.min || node.max !== void 0 && value > node.max) return { error: `${at}: expected a number from ${node.min ?? "-∞"} to ${node.max ?? "∞"}` };
    }
    inputs[node.id] = value;
  }
  return { inputs };
}
function validateOptions(node, values) {
  if (!Array.isArray(values.selected)) return { error: "values.selected: expected an array of option labels" };
  const labels = new Set((node.options ?? []).map((option) => option?.label));
  const picked = values.selected.filter((label) => typeof label === "string" && labels.has(label));
  const selected = node.multi === true ? [...new Set(picked)] : picked.slice(0, 1);
  if (selected.length === 0) return { error: "values.selected: select at least one option" };
  return { selected };
}
function validateConfirm(values) {
  if (typeof values.confirmed !== "boolean") return { error: "values.confirmed: expected a boolean" };
  return { confirmed: values.confirmed };
}
function validateForm(node, values) {
  if (values.canceled === true) return { canceled: true };
  if (!isRecord(values.fields)) return { error: "values.fields: expected an object of field ids to strings" };
  const declaredFields = (node.fields ?? []).filter((field) => typeof field?.id === "string");
  const declared = declaredFields.map((field) => field.id);
  const byId = new Map(declaredFields.map((field) => [field.id, field]));
  const allowedIds = new Set(declared);
  const fields = {};
  for (const [key, value] of Object.entries(values.fields)) {
    if (!allowedIds.has(key)) return { error: `values.fields.${key}: unknown field; allowed: ${allowed(declared)}` };
    if (typeof value !== "string") return { error: `values.fields.${key}: expected a string` };
    if (value.length > MAX_TEXT) return { error: `values.fields.${key}: ${value.length} characters exceeds the limit of ${MAX_TEXT}` };
    const spec = byId.get(key);
    fields[key] = spec?.readOnly === true ? spec.value ?? "" : value;
  }
  return { fields };
}

// node_modules/deep-view/src/react/chart.js
var import_react13 = require("react");
var PALETTE = ["var(--dv-accent)", "var(--dv-ink-tangerine)", "var(--dv-ink-green)", "var(--dv-ink-violet)", "var(--dv-ink-sky)", "var(--dv-ink-rose)", "var(--dv-ink-yellow)", "var(--dv-ink-cyan)", "var(--dv-ink-magenta)"];
var colorAt = (index) => PALETTE[index % PALETTE.length];
var TICK = 10;
var LABEL = 11;
var textWidth = (text, size) => [...String(text)].reduce((sum, char) => sum + (char.charCodeAt(0) > 11904 ? size : size * 0.58), 0);
var fit = (text, room2, size) => {
  if (textWidth(text, size) <= room2) return text;
  let out = "";
  for (const char of String(text)) {
    if (textWidth(`${out}${char}…`, size) > room2) break;
    out += char;
  }
  return out === "" ? "" : `${out}…`;
};
function formatNumber(value) {
  if (!Number.isFinite(value)) return asText(value);
  const abs = Math.abs(value);
  const digits = abs >= 100 ? 0 : abs >= 10 ? 1 : 2;
  return Number(value.toFixed(digits)).toLocaleString("en-US", { maximumFractionDigits: digits });
}
var withUnit = (value, unit) => unit ? unit === "%" ? `${formatNumber(value)}%` : `${formatNumber(value)} ${unit}` : formatNumber(value);
function niceTicks(low, high) {
  let lo = low;
  let hi = high;
  if (lo === hi) {
    lo = Math.min(0, lo);
    hi = hi === 0 ? 1 : Math.max(0, hi);
  }
  if (lo === hi) hi = lo + 1;
  const raw = (hi - lo) / 4;
  const magnitude = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((scale) => scale * magnitude).find((candidate) => candidate >= raw);
  const start = Math.floor(lo / step + 1e-9) * step;
  const end = Math.ceil(hi / step - 1e-9) * step;
  const ticks = [];
  for (let value = start; value <= end + step / 2; value += step) ticks.push(Number(value.toPrecision(12)));
  return ticks;
}
function chartData(node, lookup) {
  const categories = (Array.isArray(node.categories) ? node.categories : []).map(asText);
  const series = (Array.isArray(node.series) ? node.series : []).map((item, index) => ({
    name: typeof item?.name === "string" ? item.name : "",
    color: colorAt(index),
    values: categories.map((_, at) => {
      const value = Number(resolve(Array.isArray(item?.values) ? item.values[at] : void 0, lookup, 0));
      return Number.isFinite(value) ? value : 0;
    })
  }));
  return { kind: node.kind ?? "bar", categories, series, unit: typeof node.unit === "string" ? node.unit : "" };
}
var csvCell = (value) => /[",\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;
function chartCsv({ categories, series, unit }, t2 = (key) => key) {
  const head = ["", ...series.map((item, index) => item.name || (series.length === 1 ? unit || t2("Value") : `${t2("Series")} ${index + 1}`))];
  const rows2 = categories.map((label, at) => [label, ...series.map((item) => String(item.values[at]))]);
  return [head, ...rows2].map((row) => row.map((cell) => csvCell(String(cell))).join(",")).join("\n");
}
function valueAxis(values, zero) {
  const finite = values.length > 0 ? values : [0];
  const low = Math.min(...finite);
  const high = Math.max(...finite);
  if (zero) return niceTicks(Math.min(0, low), Math.max(0, high));
  const pad2 = (high - low) * 0.1 || Math.abs(high) * 0.1 || 1;
  return niceTicks(low - pad2, high + pad2);
}
function columns({ categories, series, unit, kind }, width, active, shown) {
  const visible = series.filter((_, index) => shown[index]);
  const ticks = valueAxis(visible.flatMap((item) => item.values), kind !== "line");
  const lo = ticks[0];
  const hi = ticks.at(-1);
  const left = Math.ceil(Math.max(...ticks.map((tick) => textWidth(withUnit(tick, unit), TICK)))) + 10;
  const top = 8;
  const height = 220;
  const bottom = 24;
  const plot = { x: left, y: top, w: Math.max(40, width - left - 4), h: height - top - bottom };
  const y = (value) => plot.y + plot.h - (value - lo) / (hi - lo) * plot.h;
  const band = plot.w / categories.length;
  const parts = [];
  for (const tick of ticks) {
    parts.push((0, import_react13.createElement)("line", { key: `g${tick}`, className: "dv-chart-grid", x1: plot.x, x2: plot.x + plot.w, y1: y(tick), y2: y(tick) }));
    parts.push((0, import_react13.createElement)("text", { key: `t${tick}`, className: "dv-chart-tick", x: plot.x - 8, y: y(tick) + 3, textAnchor: "end" }, withUnit(tick, unit)));
  }
  const points = [];
  categories.forEach((label, at) => {
    const cx = plot.x + band * at + band / 2;
    parts.push((0, import_react13.createElement)("text", { key: `c${at}`, className: "dv-chart-label", x: cx, y: height - 7, textAnchor: "middle" }, fit(label, band - 4, LABEL)));
    points.push({ x: cx, y: y(Math.max(...visible.map((item) => item.values[at]), lo)) });
  });
  if (kind === "bar") {
    const group = band * 0.72;
    const gap = visible.length > 1 ? 2 : 0;
    const barW = Math.max(2, (group - gap * (visible.length - 1)) / visible.length);
    const zero = y(Math.max(lo, Math.min(0, hi)));
    categories.forEach((_, at) => {
      visible.forEach((item, row) => {
        const value = item.values[at];
        const x = plot.x + band * at + (band - group) / 2 + row * (barW + gap);
        const top2 = Math.min(y(value), zero);
        const tall = Math.max(1, Math.abs(y(value) - zero));
        const r = Math.min(4, barW / 2, tall);
        const up = value >= 0;
        const d = up ? `M${x},${top2 + tall}V${top2 + r}q0,-${r} ${r},-${r}h${barW - 2 * r}q${r},0 ${r},${r}V${top2 + tall}z` : `M${x},${top2}V${top2 + tall - r}q0,${r} ${r},${r}h${barW - 2 * r}q${r},0 ${r},-${r}V${top2}z`;
        parts.push((0, import_react13.createElement)("path", { key: `b${at}-${row}`, className: "dv-chart-mark", "data-dim": active !== null && active !== at ? "" : void 0, d, style: { fill: item.color } }));
      });
    });
  } else {
    const xs = categories.map((_, at) => plot.x + band * at + band / 2);
    visible.forEach((item, row) => {
      const line = item.values.map((value, at) => `${at === 0 ? "M" : "L"}${xs[at]},${y(value)}`).join("");
      if (kind === "area") {
        const base = y(Math.max(lo, Math.min(0, hi)));
        parts.push((0, import_react13.createElement)("path", { key: `a${row}`, className: "dv-chart-area", d: `${line}L${xs.at(-1)},${base}L${xs[0]},${base}z`, style: { fill: item.color } }));
      }
      parts.push((0, import_react13.createElement)("path", { key: `l${row}`, className: "dv-chart-line", d: line, style: { stroke: item.color } }));
      item.values.forEach((value, at) => {
        parts.push((0, import_react13.createElement)("circle", { key: `p${row}-${at}`, className: "dv-chart-dot", cx: xs[at], cy: y(value), r: active === at ? 4 : 2.5, style: { fill: item.color } }));
      });
    });
    if (active !== null) parts.unshift((0, import_react13.createElement)("line", { key: "guide", className: "dv-chart-guide", x1: xs[active], x2: xs[active], y1: plot.y, y2: plot.y + plot.h }));
  }
  const hits = categories.map((_, at) => ({ x: plot.x + band * at, y: plot.y, w: band, h: plot.h }));
  return { parts, height, points, hits };
}
function rows({ categories, series, unit }, width, active, shown) {
  const visible = series.filter((_, index) => shown[index]);
  const ticks = valueAxis(visible.flatMap((item) => item.values), true);
  const lo = ticks[0];
  const hi = ticks.at(-1);
  const labelW = Math.min(width * 0.38, Math.ceil(Math.max(...categories.map((label) => textWidth(label, LABEL)))) + 10);
  const valueW = Math.ceil(Math.max(...visible.flatMap((item) => item.values).map((value) => textWidth(withUnit(value, unit), LABEL)))) + 10;
  const barH = 14;
  const rowH = 10 + visible.length * barH + (visible.length - 1) * 2;
  const top = 4;
  const height = top + rowH * categories.length + 22;
  const plot = { x: labelW, y: top, w: Math.max(40, width - labelW - valueW), h: rowH * categories.length };
  const x = (value) => plot.x + (value - lo) / (hi - lo) * plot.w;
  const parts = [];
  for (const tick of ticks) {
    parts.push((0, import_react13.createElement)("line", { key: `g${tick}`, className: "dv-chart-grid", x1: x(tick), x2: x(tick), y1: plot.y, y2: plot.y + plot.h }));
    parts.push((0, import_react13.createElement)("text", { key: `t${tick}`, className: "dv-chart-tick", x: x(tick), y: height - 6, textAnchor: "middle" }, withUnit(tick, unit)));
  }
  const points = [];
  const zero = x(Math.max(lo, Math.min(0, hi)));
  categories.forEach((label, at) => {
    const rowY = plot.y + rowH * at + 5;
    parts.push((0, import_react13.createElement)("text", { key: `c${at}`, className: "dv-chart-label", x: labelW - 10, y: rowY + (rowH - 10) / 2 + 4, textAnchor: "end" }, fit(label, labelW - 12, LABEL)));
    visible.forEach((item, row) => {
      const value = item.values[at];
      const by = rowY + row * (barH + 2);
      const left = Math.min(x(value), zero);
      const long = Math.max(1, Math.abs(x(value) - zero));
      parts.push((0, import_react13.createElement)("rect", { key: `b${at}-${row}`, className: "dv-chart-mark", "data-dim": active !== null && active !== at ? "" : void 0, x: left, y: by, width: long, height: barH, rx: Math.min(4, long / 2), style: { fill: item.color } }));
      parts.push((0, import_react13.createElement)("text", { key: `v${at}-${row}`, className: "dv-chart-value", x: left + long + 6, y: by + barH - 3 }, withUnit(value, unit)));
    });
    points.push({ x: Math.max(...visible.map((item) => x(item.values[at])), zero), y: rowY });
  });
  const hits = categories.map((_, at) => ({ x: 0, y: plot.y + rowH * at, w: width, h: rowH }));
  return { parts, height, points, hits };
}
function donut({ categories, series }, width, active, hover) {
  const values = (series[0]?.values ?? []).map((value) => Math.max(0, value));
  const total = values.reduce((sum, value) => sum + value, 0);
  const size = Math.min(180, Math.max(120, width * 0.42));
  const r = size / 2;
  const inner = r * 0.62;
  const cx = r;
  const cy = r;
  const parts = [];
  const points = [];
  let angle = -Math.PI / 2;
  values.forEach((value, at) => {
    const sweep = total > 0 ? value / total * Math.PI * 2 : 0;
    const end = angle + sweep;
    const mid = angle + sweep / 2;
    points.push({ x: cx + Math.cos(mid) * (r - (r - inner) / 2), y: cy + Math.sin(mid) * (r - (r - inner) / 2) });
    if (sweep > 0) {
      const large = sweep > Math.PI ? 1 : 0;
      const full2 = sweep >= Math.PI * 2 - 1e-6;
      const p = (radius, theta) => `${cx + Math.cos(theta) * radius},${cy + Math.sin(theta) * radius}`;
      const d = full2 ? `M${p(r, angle)}A${r},${r} 0 1 1 ${p(r, angle + Math.PI)}A${r},${r} 0 1 1 ${p(r, angle)}M${p(inner, angle)}A${inner},${inner} 0 1 0 ${p(inner, angle + Math.PI)}A${inner},${inner} 0 1 0 ${p(inner, angle)}z` : `M${p(r, angle)}A${r},${r} 0 ${large} 1 ${p(r, end)}L${p(inner, end)}A${inner},${inner} 0 ${large} 0 ${p(inner, angle)}z`;
      parts.push((0, import_react13.createElement)("path", { key: `s${at}`, className: "dv-chart-mark", "data-dim": active !== null && active !== at ? "" : void 0, d, fillRule: "evenodd", style: { fill: colorAt(at) }, onPointerEnter: () => hover(at) }));
    }
    angle = end;
  });
  return { parts, height: size, size, points, total, values, categories };
}
function useWidth(box, initial) {
  const [width, setWidth] = (0, import_react13.useState)(initial);
  (0, import_react13.useLayoutEffect)(() => {
    const node = box.current;
    if (!node || typeof ResizeObserver !== "function") return void 0;
    const measure = () => {
      const next = Math.round(node.clientWidth);
      if (next > 0) setWidth(next);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  return width;
}
var INLINE = ["fill", "stroke", "stroke-width", "stroke-dasharray", "opacity", "fill-opacity", "font-size", "font-family", "font-weight"];
function saveImage(svg2, name) {
  const clone = svg2.cloneNode(true);
  const live = [svg2, ...svg2.querySelectorAll("*")];
  const copy2 = [clone, ...clone.querySelectorAll("*")];
  live.forEach((node, index) => {
    const style = getComputedStyle(node);
    copy2[index].setAttribute("style", INLINE.map((prop) => `${prop}:${style.getPropertyValue(prop)}`).join(";"));
  });
  const width = Number(svg2.getAttribute("width"));
  const height = Number(svg2.getAttribute("height"));
  clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  const page = getComputedStyle(document.body);
  const background = page.getPropertyValue("--dv-main").trim() || page.backgroundColor;
  const url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(clone)], { type: "image/svg+xml" }));
  const image = new Image();
  image.onload = () => {
    const scale = 2;
    const canvas = document.createElement("canvas");
    canvas.width = Math.ceil(width * scale);
    canvas.height = Math.ceil(height * scale);
    const paint = canvas.getContext("2d");
    paint.fillStyle = background;
    paint.fillRect(0, 0, canvas.width, canvas.height);
    paint.drawImage(image, 0, 0, canvas.width, canvas.height);
    URL.revokeObjectURL(url);
    canvas.toBlob((blob) => {
      if (!blob) return;
      const link = document.createElement("a");
      link.href = URL.createObjectURL(blob);
      link.download = name;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(link.href), 1e3);
    }, "image/png");
  };
  image.onerror = () => URL.revokeObjectURL(url);
  image.src = url;
}
var TableIcon = () => (0, import_react13.createElement)(
  "svg",
  { width: 16, height: 16, viewBox: "0 0 20 20", fill: "none", stroke: "currentColor", strokeWidth: 1.6, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true },
  (0, import_react13.createElement)("path", { d: "M4.5 4h11A1.5 1.5 0 0 1 17 5.5v9a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 3 14.5v-9A1.5 1.5 0 0 1 4.5 4z" }),
  (0, import_react13.createElement)("path", { d: "M3 8.5h14M8 8.5V16" })
);
function ChartTable({ data }) {
  const ui2 = useViewUi();
  const { categories, series, unit } = data;
  const heads = series.map((item, index) => item.name || (series.length === 1 ? unit || ui2.t("Value") : `${ui2.t("Series")} ${index + 1}`));
  return (0, import_react13.createElement)(
    "div",
    { className: "dv-widget-table" },
    (0, import_react13.createElement)(
      "table",
      null,
      (0, import_react13.createElement)("thead", null, (0, import_react13.createElement)("tr", null, (0, import_react13.createElement)("th", { scope: "col" }), heads.map((head, index) => (0, import_react13.createElement)("th", { key: index, scope: "col", className: "dv-num" }, head)))),
      (0, import_react13.createElement)("tbody", null, categories.map((label, at) => (0, import_react13.createElement)(
        "tr",
        { key: at },
        (0, import_react13.createElement)("th", { scope: "row" }, label),
        series.map((item, index) => (0, import_react13.createElement)("td", { key: index, className: "dv-num" }, withUnit(item.values[at], series.length === 1 && !item.name ? "" : unit)))
      )))
    )
  );
}
function WidgetChart({ node, lookup, registerChart, refreshCharts }) {
  const ui2 = useViewUi();
  const data = chartData(node, lookup);
  const { kind, categories, series, unit } = data;
  const box = (0, import_react13.useRef)(null);
  const svg2 = (0, import_react13.useRef)(null);
  const width = useWidth(box, 520);
  const [active, setActive] = (0, import_react13.useState)(null);
  const [hidden, setHidden] = (0, import_react13.useState)([]);
  const [asTable, setAsTable] = (0, import_react13.useState)(false);
  const [copied, setCopied] = (0, import_react13.useState)(false);
  const labelId = (0, import_react13.useId)();
  const menuKey = (0, import_react13.useId)();
  const table = (0, import_react13.useRef)(asTable);
  table.current = asTable;
  const shown = series.map((_, index) => !hidden.includes(index));
  const toggle = (index) => {
    if (hidden.includes(index)) setHidden(hidden.filter((item) => item !== index));
    else if (shown.filter(Boolean).length > 1) setHidden([...hidden, index]);
  };
  const label = typeof node.caption === "string" && node.caption !== "" ? node.caption : ui2.t("Chart");
  const isDonut = kind === "donut";
  const legendBeside = isDonut && width >= 360;
  const drawn = isDonut ? donut(data, legendBeside ? width - 200 : width, active, setActive) : kind === "hbar" ? rows(data, width, active, shown) : columns(data, width, active, shown);
  const svgWidth = isDonut ? drawn.size : width;
  const move = (event) => {
    const keys = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };
    if (event.key === "Escape") {
      setActive(null);
      return;
    }
    if (keys[event.key] === void 0) return;
    event.preventDefault();
    setActive((current) => current === null ? 0 : (current + keys[event.key] + categories.length) % categories.length);
  };
  const point = active === null ? null : drawn.points[active];
  const share = (at) => unit === "%" ? withUnit(drawn.values[at], unit) : `${withUnit(drawn.values[at], unit)} · ${drawn.total > 0 ? Math.round(drawn.values[at] / drawn.total * 100) : 0}%`;
  const tipRows = active === null || isDonut ? [] : series.filter((_, index) => shown[index]).map((item) => ({ color: item.color, name: item.name, value: withUnit(item.values[active], unit) }));
  const copy2 = () => {
    void navigator.clipboard?.writeText(chartCsv(data, ui2.t)).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1200);
    });
  };
  const toggleTable = () => {
    table.current = !table.current;
    setAsTable(table.current);
  };
  const menuLabel = typeof node.caption === "string" && node.caption !== "" ? node.caption : null;
  const action = (0, import_react13.useRef)(null);
  action.current = { label: menuLabel, copy: copy2, save: () => {
    if (svg2.current) saveImage(svg2.current, "chart.png");
  }, toggleTable };
  (0, import_react13.useEffect)(() => registerChart?.(menuKey, {
    get label() {
      return action.current.label;
    },
    get asTable() {
      return table.current;
    },
    toggleTable: () => action.current.toggleTable(),
    copy: () => action.current.copy(),
    save: () => action.current.save()
  }), [registerChart, menuKey]);
  (0, import_react13.useEffect)(() => refreshCharts?.(), [refreshCharts, asTable, menuLabel]);
  const legend = isDonut ? (0, import_react13.createElement)("div", { className: "dv-chart-legend dv-chart-legend-list" }, categories.map((name, at) => (0, import_react13.createElement)(
    "div",
    {
      key: at,
      className: "dv-chart-key",
      "data-dim": active !== null && active !== at ? "" : void 0,
      onPointerEnter: () => setActive(at),
      onPointerLeave: () => setActive(null)
    },
    (0, import_react13.createElement)("i", { style: { background: colorAt(at) } }),
    (0, import_react13.createElement)("span", { className: "dv-chart-key-name" }, name),
    (0, import_react13.createElement)("span", { className: "dv-chart-key-value" }, share(at))
  ))) : series.length > 1 ? (0, import_react13.createElement)("div", { className: "dv-chart-legend" }, series.map((item, index) => (0, import_react13.createElement)("button", {
    key: index,
    type: "button",
    className: "dv-chart-key",
    "aria-pressed": shown[index],
    onClick: () => toggle(index)
  }, (0, import_react13.createElement)("i", { style: { background: item.color } }), item.name || `${ui2.t("Series")} ${index + 1}`))) : null;
  const plot = (0, import_react13.createElement)(
    "div",
    { className: "dv-chart-plot", style: isDonut ? { width: svgWidth } : void 0 },
    (0, import_react13.createElement)(
      "svg",
      {
        ref: svg2,
        className: "dv-chart-svg",
        width: svgWidth,
        height: drawn.height,
        viewBox: `0 0 ${svgWidth} ${drawn.height}`,
        role: "img",
        "aria-labelledby": labelId,
        tabIndex: 0,
        onKeyDown: move,
        onBlur: () => setActive(null),
        onPointerLeave: () => setActive(null)
      },
      drawn.parts,
      isDonut ? active === null ? (0, import_react13.createElement)("text", { className: "dv-chart-center", x: svgWidth / 2, y: drawn.height / 2 + 5, textAnchor: "middle" }, unit === "%" ? "" : withUnit(drawn.total, unit)) : (0, import_react13.createElement)(
        import_react13.Fragment,
        null,
        (0, import_react13.createElement)("text", { className: "dv-chart-center-name", x: svgWidth / 2, y: drawn.height / 2 - 4, textAnchor: "middle" }, fit(categories[active], drawn.size * 0.56, LABEL)),
        (0, import_react13.createElement)("text", { className: "dv-chart-center", x: svgWidth / 2, y: drawn.height / 2 + 14, textAnchor: "middle" }, share(active))
      ) : drawn.hits.map((hit, at) => (0, import_react13.createElement)("rect", { key: `h${at}`, className: "dv-chart-hit", x: hit.x, y: hit.y, width: hit.w, height: hit.h, onPointerEnter: () => setActive(at) }))
    ),
    point && !asTable && !isDonut ? (0, import_react13.createElement)(
      "div",
      { className: "dv-chart-tip", role: "status", style: { left: point.x, top: point.y } },
      (0, import_react13.createElement)("b", null, categories[active]),
      tipRows.map((row, index) => (0, import_react13.createElement)("span", { key: index }, (0, import_react13.createElement)("i", { style: { background: row.color } }), row.name ? `${row.name}  ` : "", row.value))
    ) : null
  );
  const body = asTable ? (0, import_react13.createElement)(ChartTable, { data }) : isDonut ? (0, import_react13.createElement)("div", { className: legendBeside ? "dv-chart-donut dv-chart-donut-beside" : "dv-chart-donut", onPointerLeave: () => setActive(null) }, plot, legend) : (0, import_react13.createElement)(import_react13.Fragment, null, legend, plot);
  return (0, import_react13.createElement)(
    "figure",
    { ref: box, className: "dv-chart", "data-kind": kind },
    (0, import_react13.createElement)("span", { id: labelId, hidden: true }, label),
    body,
    // The SVG stays mounted under the table, so the image can still be saved from it.
    asTable ? (0, import_react13.createElement)("div", { hidden: true }, plot) : null,
    copied ? (0, import_react13.createElement)("span", { className: "dv-chart-copied", role: "status" }, ui2.t("Copied")) : null,
    typeof node.caption === "string" && node.caption !== "" ? (0, import_react13.createElement)("figcaption", { className: "dv-view-caption" }, node.caption) : null
  );
}
var CHART_CSS = `
.dv-chart{position:relative;margin:0;min-width:0;display:flex;flex-direction:column;gap:8px}
.dv-chart-plot{position:relative;min-width:0}
.dv-chart-svg{display:block;overflow:visible;outline:none;font-family:inherit}
.dv-chart-svg text{pointer-events:none}
.dv-chart-svg:focus-visible{outline:2px solid var(--dv-accent);outline-offset:4px;border-radius:4px}
.dv-chart-grid{stroke:var(--dv-line);stroke-width:1;stroke-dasharray:3 3}
.dv-chart-tick{font-size:${TICK}px;fill:var(--dv-ink-3);font-variant-numeric:tabular-nums}
.dv-chart-label{font-size:${LABEL}px;fill:var(--dv-ink-2)}
.dv-chart-value{font-size:${LABEL}px;fill:var(--dv-ink-2);font-variant-numeric:tabular-nums}
.dv-chart-center{font-size:15px;font-weight:600;fill:var(--dv-ink);font-variant-numeric:tabular-nums}
.dv-chart-center-name{font-size:${LABEL}px;fill:var(--dv-ink-2)}
.dv-chart-mark{transition:opacity .12s ease}
.dv-chart-mark[data-dim]{opacity:.28}
.dv-chart-line{fill:none;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
.dv-chart-area{opacity:.14}
.dv-chart-dot{transition:r .12s ease}
.dv-chart-guide{stroke:var(--dv-line-2);stroke-width:1}
.dv-chart-hit{fill:transparent}
.dv-chart-tip{position:absolute;z-index:4;pointer-events:none;transform:translate(-50%,calc(-100% - 8px));display:flex;flex-direction:column;gap:2px;padding:6px 10px;border-radius:10px;background:var(--dv-main);border:.5px solid var(--dv-line-2);box-shadow:0 10px 20px -3px rgba(0,0,0,.1),0 4px 6px -4px rgba(0,0,0,.1);font-size:12px;line-height:16px;color:var(--dv-ink);white-space:nowrap;font-variant-numeric:tabular-nums;animation:dv-veil-in .12s ease-out}
.dv-chart-tip b{font-weight:600}
.dv-chart-tip span{display:flex;align-items:center;gap:6px;color:var(--dv-ink-2)}
.dv-chart-tip i,.dv-chart-key i{flex:none;width:8px;height:8px;border-radius:50%;corner-shape:round}
.dv-chart-legend{display:flex;flex-wrap:wrap;gap:4px 12px;padding-right:32px}
.dv-chart-key{display:inline-flex;align-items:center;gap:6px;min-height:20px;padding:0;border:0;background:none;font:inherit;font-size:12px;line-height:16px;color:var(--dv-ink-2);cursor:pointer;transition:opacity .12s ease}
.dv-chart-key[aria-pressed=false]{opacity:.4}
.dv-chart-key:focus-visible{outline:2px solid var(--dv-accent);outline-offset:2px;border-radius:4px}
.dv-chart-legend-list{flex-direction:column;flex-wrap:nowrap;gap:6px;padding:0;min-width:0}
.dv-chart-legend-list .dv-chart-key{cursor:default;width:100%}
.dv-chart-legend-list .dv-chart-key[data-dim]{opacity:.4}
.dv-chart-key-name{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--dv-ink)}
.dv-chart-key-value{flex:none;font-variant-numeric:tabular-nums}
.dv-chart-donut{display:flex;flex-direction:column;align-items:center;gap:12px}
.dv-chart-donut-beside{flex-direction:row;align-items:center;gap:24px}
.dv-chart-donut-beside .dv-chart-legend-list{flex:1 1 auto;max-width:280px}
.dv-chart-copied{position:absolute;top:2px;right:36px;font-size:12px;line-height:16px;color:var(--dv-ink-2);animation:dv-veil-in .16s ease-out}
.dv-widget-table .dv-num{text-align:end;font-variant-numeric:tabular-nums}
.dv-widget-table tbody th{padding:6px 10px;font-weight:400;text-align:start;color:var(--dv-ink);border-bottom:0}
@media (prefers-reduced-motion:reduce){.dv-chart-mark,.dv-chart-dot{transition:none}.dv-chart-tip{animation:none}}
`;

// node_modules/deep-view/src/react/frame.js
var import_react14 = require("react");
var THEME_VARS = [
  ["--view-ink", "--bt-ink", "--dv-ink"],
  ["--view-ink-2", "--bt-ink-2", "--dv-ink-2"],
  ["--view-ink-3", "--bt-ink-3", "--dv-ink-3"],
  ["--view-line", "--bt-line", "--dv-line"],
  ["--view-line-2", "--bt-line-2", "--dv-line-2"],
  ["--view-card", "--bt-card", "--dv-card"],
  ["--view-main", "--bt-main", "--dv-main"],
  ["--view-hover", "--bt-hover", "--dv-hover"],
  ["--view-accent", "--bt-accent", "--dv-accent"],
  ["--view-accent-ink", "--bt-accent-ink", "--dv-accent-ink"],
  ["--view-green", "--bt-green", "--dv-green"],
  ["--view-star", "--bt-star", "--dv-star"],
  ["--view-danger", "--bt-danger", "--dv-danger"]
];
var FRAME_POLICY = "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; font-src data:; media-src data: blob:; form-action 'none'; base-uri 'none'";
var HEIGHT = "dv-view-height";
var THEME = "dv-view-theme";
var MIN_HEIGHT = 24;
function themeVars2() {
  if (typeof getComputedStyle !== "function" || typeof document === "undefined" || !document.body) return {};
  const style = getComputedStyle(document.body);
  const vars = {};
  for (const [view, legacy, source] of THEME_VARS) {
    const value = style.getPropertyValue(source).trim();
    if (value === "") continue;
    vars[view] = value;
    vars[legacy] = value;
  }
  vars["color-scheme"] = style.getPropertyValue("color-scheme").trim() || "normal";
  return vars;
}
var cssValue = (value) => String(value).replace(/[<>{};]/g, "");
function frameDocument(html, vars = {}) {
  const root = Object.entries(vars).map(([name, value]) => `${name}:${cssValue(value)}`).join(";");
  const report = `(()=>{const send=()=>parent.postMessage({type:${JSON.stringify(HEIGHT)},height:Math.ceil(document.documentElement.getBoundingClientRect().height)},'*');new ResizeObserver(send).observe(document.documentElement);addEventListener('load',send);addEventListener('message',e=>{if(e.source!==parent||!e.data||e.data.type!==${JSON.stringify(THEME)})return;for(const[k,v]of Object.entries(e.data.vars||{}))document.documentElement.style.setProperty(k,String(v))})})()`;
  return `<!doctype html><html><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="${FRAME_POLICY}"><style>:root{${root}}html,body{margin:0;padding:0;background:transparent;color:var(--view-ink,var(--bt-ink));font:14px/22px -apple-system,BlinkMacSystemFont,"Segoe UI",system-ui,sans-serif}*{box-sizing:border-box}</style><script>${report}<\/script></head><body>${html}</body></html>`;
}
function HtmlFrame({ node }) {
  const ui2 = useViewUi();
  const frame = (0, import_react14.useRef)(null);
  const loads = (0, import_react14.useRef)(0);
  const [height, setHeight] = (0, import_react14.useState)(Number.isFinite(node.height) ? node.height : 120);
  const [stopped, setStopped] = (0, import_react14.useState)(false);
  const doc = (0, import_react14.useMemo)(() => frameDocument(String(node.html ?? ""), themeVars2()), [node.html]);
  (0, import_react14.useEffect)(() => {
    const onMessage = (event) => {
      if (event.source !== frame.current?.contentWindow || event.data?.type !== HEIGHT) return;
      const next = Number(event.data.height);
      if (Number.isFinite(next)) setHeight(Math.max(MIN_HEIGHT, Math.ceil(next)));
    };
    window.addEventListener("message", onMessage);
    const retheme = () => frame.current?.contentWindow?.postMessage({ type: THEME, vars: themeVars2() }, "*");
    const observer = typeof MutationObserver === "function" ? new MutationObserver(retheme) : null;
    observer?.observe(document.body, { attributes: true, attributeFilter: ["data-ds-dark-theme", "style", "class"] });
    return () => {
      window.removeEventListener("message", onMessage);
      observer?.disconnect();
    };
  }, []);
  if (stopped) return (0, import_react14.createElement)("p", { className: "dv-view-frame-stopped" }, ui2.t("This view tried to open a page and was stopped."));
  return (0, import_react14.createElement)("iframe", {
    ref: frame,
    className: "dv-view-frame",
    title: String(node.summary ?? ""),
    sandbox: "allow-scripts",
    srcDoc: doc,
    referrerPolicy: "no-referrer",
    style: { height: `${height}px` },
    onLoad: () => {
      loads.current += 1;
      if (loads.current > 1) setStopped(true);
    }
  });
}
var HTML_CSS = `
.dv-view-frame{display:block;width:100%;border:0;background:transparent}
.dv-view-frame-stopped{margin:0;font-size:13px;line-height:18px;color:var(--dv-ink-2)}
`;

// node_modules/deep-view/src/react/card.js
var import_react15 = require("react");
var mdLabels = (ui2) => ({ code: { copyLabel: ui2.t("Copy"), copiedLabel: ui2.t("Copied") }, footnotes: ui2.t("Footnotes") });
var TONES2 = ["good", "warn", "bad"];
var CALLOUT_TONES2 = ["info", "good", "warn", "bad"];
var optionsOf2 = (node) => (Array.isArray(node?.options) ? node.options : []).map((option) => typeof option === "string" ? { label: option } : option).filter((option) => option !== null && typeof option === "object" && option.label !== void 0);
var fieldsOf = (node) => (Array.isArray(node?.fields) ? node.fields : []).filter((field) => field !== null && typeof field === "object" && field.id !== void 0);
var cellText2 = (value) => value === null || value === void 0 ? "" : typeof value === "object" ? JSON.stringify(value) : asText(value);
var NUMERIC_CELL = /^[-+]?[\d.,]+\s?(%|[a-zA-Z]{1,4})?$/;
var countType = (node, type) => {
  if (node === null || typeof node !== "object") return 0;
  const children = Array.isArray(node.children) ? node.children : [];
  return (node.type === type ? 1 : 0) + children.reduce((sum, child) => sum + countType(child, type), 0);
};
var ANSWER_TYPES = /* @__PURE__ */ new Set(["options", "confirm", "form", "submit", "slider", "choice", "toggle", "number"]);
var hasControls = (node) => {
  if (node === null || typeof node !== "object") return false;
  if (ANSWER_TYPES.has(node.type)) return true;
  return Array.isArray(node.children) && node.children.some(hasControls);
};
var answerValues = (answer, node) => answer?.action === node.id ? answer.values : void 0;
function OptionsInput({ node, onSubmit, keys, busy = false }) {
  const ui2 = useViewUi();
  const [picked, setPicked] = (0, import_react15.useState)([]);
  const options = optionsOf2(node);
  const multi = node.multi === true;
  const choose = (label) => {
    if (busy) return;
    if (multi) {
      setPicked((current) => current.includes(label) ? current.filter((item) => item !== label) : [...current, label]);
      return;
    }
    onSubmit?.(node.id, { selected: [label] });
  };
  const submit = () => {
    if (!busy && picked.length > 0) onSubmit?.(node.id, { selected: picked });
  };
  const ownRef = (0, import_react15.useRef)(null);
  const hints = useOptionKeys2(busy || !keys ? 0 : options.length, (index) => choose(options[index].label), ownRef);
  return (0, import_react15.createElement)(
    import_react15.Fragment,
    null,
    (0, import_react15.createElement)("div", { className: "dv-q-list", role: "group" }, options.map((option, index) => {
      const selected = multi && picked.includes(option.label);
      return (0, import_react15.createElement)(
        "button",
        {
          key: option.label,
          type: "button",
          className: "dv-q-opt",
          disabled: busy,
          "aria-pressed": multi ? selected : void 0,
          "aria-keyshortcuts": hints ? keyLetter2(index).toLowerCase() : void 0,
          onClick: () => choose(option.label)
        },
        hints ? (0, import_react15.createElement)("span", { className: "dv-key", "aria-hidden": true }, keyLetter2(index)) : null,
        (0, import_react15.createElement)(
          "span",
          { className: "dv-q-body" },
          (0, import_react15.createElement)("span", { className: "dv-q-label" }, option.label),
          option.description ? (0, import_react15.createElement)("span", { className: "dv-q-desc" }, option.description) : null
        ),
        selected ? (0, import_react15.createElement)("span", { className: "dv-q-check", title: ui2.t("Selected") }, (0, import_react15.createElement)(CheckIcon2)) : null
      );
    })),
    multi ? (0, import_react15.createElement)(
      "div",
      { className: "dv-q-foot" },
      (0, import_react15.createElement)("button", { type: "button", className: "dv-q-submit", disabled: busy || picked.length === 0, onClick: submit }, ui2.t("Submit"))
    ) : null
  );
}
function SettledOptions({ node, answer }) {
  const ui2 = useViewUi();
  const selected = answerValues(answer, node)?.selected;
  const chosen = Array.isArray(selected) ? selected : [];
  return (0, import_react15.createElement)(
    "div",
    { className: "dv-q-list", role: "group", "aria-label": ui2.t("Your answer") },
    optionsOf2(node).map((option) => (0, import_react15.createElement)(
      "div",
      { key: option.label, className: "dv-q-opt" },
      (0, import_react15.createElement)(
        "span",
        { className: "dv-q-body" },
        (0, import_react15.createElement)("span", { className: "dv-q-label" }, option.label),
        option.description ? (0, import_react15.createElement)("span", { className: "dv-q-desc" }, option.description) : null
      ),
      chosen.includes(option.label) ? (0, import_react15.createElement)("span", { className: "dv-q-check", title: ui2.t("Selected") }, (0, import_react15.createElement)(CheckIcon2)) : null
    ))
  );
}
function ConfirmInput({ node, onSubmit, busy = false, footStart = null }) {
  const ui2 = useViewUi();
  return (0, import_react15.createElement)(
    "div",
    { className: "dv-q-foot" },
    footStart ? (0, import_react15.createElement)("div", { className: "dv-q-foot-start" }, footStart) : null,
    (0, import_react15.createElement)("button", { type: "button", className: "dv-q-btn", disabled: busy, onClick: () => onSubmit?.(node.id, { confirmed: false }) }, node.cancelLabel ?? ui2.t("Cancel")),
    (0, import_react15.createElement)("button", { type: "button", className: "dv-q-submit", disabled: busy, onClick: () => onSubmit?.(node.id, { confirmed: true }) }, node.confirmLabel ?? ui2.t("Confirm"))
  );
}
function SettledConfirm({ node, answer }) {
  const ui2 = useViewUi();
  const confirmed = answerValues(answer, node)?.confirmed;
  if (confirmed !== true && confirmed !== false) {
    return (0, import_react15.createElement)(
      "div",
      { className: "dv-q-foot" },
      (0, import_react15.createElement)("button", { type: "button", className: "dv-q-btn", disabled: true }, node.cancelLabel ?? ui2.t("Cancel")),
      (0, import_react15.createElement)("button", { type: "button", className: "dv-q-submit", disabled: true }, node.confirmLabel ?? ui2.t("Confirm"))
    );
  }
  const label = confirmed ? node.confirmLabel ?? ui2.t("Confirm") : node.cancelLabel ?? ui2.t("Cancel");
  return (0, import_react15.createElement)("span", { className: "dv-q-badge" }, label);
}
function FormInput({ node, onSubmit, busy = false, footStart = null }) {
  const ui2 = useViewUi();
  const fields = fieldsOf(node);
  const [draft, setDraft] = (0, import_react15.useState)(() => Object.fromEntries(fields.map((field) => [field.id, field.value ?? ""])));
  const submit = () => {
    if (!busy) onSubmit?.(node.id, { fields: Object.fromEntries(fields.map((field) => [field.id, field.readOnly === true ? field.value ?? "" : draft[field.id] ?? ""])) });
  };
  const cancel = () => {
    if (!busy) onSubmit?.(node.id, { canceled: true });
  };
  return (0, import_react15.createElement)(
    "form",
    {
      className: "dv-widget-form",
      onSubmit: (event) => {
        event.preventDefault();
        submit();
      }
    },
    fields.map((field) => {
      const val = field.readOnly === true ? field.value ?? "" : draft[field.id] ?? "";
      const hasLabel = typeof field.label === "string" && field.label.trim() !== "";
      const multiline = field.multiline === true;
      const readOnly = field.readOnly === true;
      const heading = !multiline && !hasLabel;
      const labelText = hasLabel ? field.label : field.placeholder ?? field.id;
      return (0, import_react15.createElement)(
        "label",
        {
          key: field.id,
          className: "dv-widget-field",
          "data-inline": !multiline && hasLabel ? "" : void 0,
          "data-heading": heading ? "" : void 0,
          "data-multiline": multiline ? "" : void 0,
          "data-readonly": readOnly ? "" : void 0
        },
        hasLabel ? (0, import_react15.createElement)("span", { className: "dv-widget-field-label" }, field.label) : null,
        (0, import_react15.createElement)(
          "span",
          { className: "dv-q-field" },
          multiline ? (0, import_react15.createElement)("textarea", {
            className: "dv-q-input dv-q-textarea",
            rows: Math.min(10, Math.max(3, (val.match(/\n/g)?.length ?? 0) + 1)),
            value: val,
            autoComplete: "off",
            spellCheck: false,
            readOnly: busy || readOnly,
            "aria-label": labelText,
            placeholder: field.placeholder ?? void 0,
            onChange: (event) => {
              if (!busy && !readOnly) setDraft((current) => ({ ...current, [field.id]: event.target.value }));
            },
            onKeyDown: (event) => {
              if (event.key !== "Enter" || !event.metaKey && !event.ctrlKey || event.nativeEvent?.isComposing) return;
              event.preventDefault();
              submit();
            }
          }) : (0, import_react15.createElement)("input", {
            className: "dv-q-input",
            type: "text",
            value: val,
            autoComplete: "off",
            spellCheck: false,
            readOnly: busy || readOnly,
            "aria-label": labelText,
            placeholder: field.placeholder ?? void 0,
            onChange: (event) => {
              if (!busy && !readOnly) setDraft((current) => ({ ...current, [field.id]: event.target.value }));
            },
            onKeyDown: (event) => {
              if (event.key !== "Enter" || event.nativeEvent?.isComposing) return;
              event.preventDefault();
              submit();
            }
          })
        )
      );
    }),
    (0, import_react15.createElement)(
      "div",
      { className: "dv-q-foot" },
      footStart ? (0, import_react15.createElement)("div", { className: "dv-q-foot-start" }, footStart) : null,
      node.cancelLabel ? (0, import_react15.createElement)("button", { type: "button", className: "dv-q-btn", disabled: busy, onClick: cancel }, node.cancelLabel) : null,
      (0, import_react15.createElement)("button", { type: "submit", className: "dv-q-submit", disabled: busy }, node.submitLabel ?? ui2.t("Submit"))
    )
  );
}
function SettledForm({ node, answer }) {
  const ui2 = useViewUi();
  const ans = answerValues(answer, node);
  const fields = ans?.fields;
  const values = fields !== null && typeof fields === "object" ? fields : {};
  const canceled = ans?.canceled === true;
  const badge = canceled ? node.cancelLabel ?? ui2.t("Cancel") : node.cancelLabel !== void 0 && ans !== void 0 ? node.submitLabel ?? ui2.t("Submit") : null;
  return (0, import_react15.createElement)(
    "div",
    { className: "dv-widget-form" },
    fieldsOf(node).map((field) => {
      const val = values[field.id] ?? field.value ?? "";
      const hasLabel = typeof field.label === "string" && field.label.trim() !== "";
      const multiline = field.multiline === true;
      const heading = !multiline && !hasLabel;
      const labelText = hasLabel ? field.label : field.placeholder ?? field.id;
      return (0, import_react15.createElement)(
        "label",
        {
          key: field.id,
          className: "dv-widget-field",
          "data-inline": !multiline && hasLabel ? "" : void 0,
          "data-heading": heading ? "" : void 0,
          "data-multiline": multiline ? "" : void 0,
          "data-readonly": field.readOnly === true ? "" : void 0
        },
        hasLabel ? (0, import_react15.createElement)("span", { className: "dv-widget-field-label" }, field.label) : null,
        (0, import_react15.createElement)(
          "span",
          { className: "dv-q-field" },
          multiline ? (0, import_react15.createElement)("textarea", { className: "dv-q-input dv-q-textarea", rows: Math.min(10, Math.max(2, (val.match(/\n/g)?.length ?? 0) + 1)), value: val, disabled: true, readOnly: true, "aria-label": labelText }) : (0, import_react15.createElement)("input", { className: "dv-q-input", type: "text", value: val, disabled: true, readOnly: true, "aria-label": labelText })
        )
      );
    }),
    badge ? (0, import_react15.createElement)("div", { className: "dv-q-foot" }, (0, import_react15.createElement)("span", { className: "dv-q-badge" }, badge)) : null
  );
}
function SubmitInput({ node, ctx }) {
  const ui2 = useViewUi();
  if (ctx.settled) return null;
  return (0, import_react15.createElement)(
    "div",
    { className: "dv-q-foot" },
    (0, import_react15.createElement)("button", { type: "button", className: "dv-q-submit", disabled: ctx.busy, onClick: () => ctx.onSubmit?.(node.id, {}) }, node.label || ui2.t("Send"))
  );
}
function WidgetTable({ node, lookup }) {
  const columns2 = (Array.isArray(node.columns) ? node.columns : []).filter((column) => column !== null && typeof column === "object");
  const rows2 = (Array.isArray(node.rows) ? node.rows : []).map((row) => (Array.isArray(row) ? row : []).map((cell) => resolve(cell, lookup, "")));
  const numeric2 = columns2.map((_, index) => {
    const cells = rows2.map((row) => row[index]).filter((cell) => cell !== void 0 && cell !== "");
    return cells.length > 0 && cells.every((cell) => typeof cell === "number" || typeof cell === "string" && NUMERIC_CELL.test(cell.trim()));
  });
  return (0, import_react15.createElement)(
    "div",
    { className: "dv-widget-table" },
    (0, import_react15.createElement)(
      "table",
      null,
      (0, import_react15.createElement)("thead", null, (0, import_react15.createElement)("tr", null, columns2.map((column, index) => (0, import_react15.createElement)("th", { key: column.key ?? index, scope: "col", className: numeric2[index] ? "dv-num" : void 0 }, column.label)))),
      (0, import_react15.createElement)("tbody", null, rows2.map((row, rowIndex) => (0, import_react15.createElement)(
        "tr",
        { key: rowIndex },
        columns2.map((column, columnIndex) => (0, import_react15.createElement)("td", { key: column.key ?? columnIndex, className: numeric2[columnIndex] ? "dv-num" : void 0 }, cellText2(row[columnIndex])))
      )))
    )
  );
}
function WidgetProgress({ node, lookup }) {
  const ui2 = useViewUi();
  let percent3;
  if (node.percent !== void 0) percent3 = Number(resolve(node.percent, lookup, 0));
  else {
    const max = Number(resolve(node.max, lookup, 0));
    percent3 = max > 0 ? Number(resolve(node.value, lookup, 0)) / max * 100 : 0;
  }
  percent3 = Math.max(0, Math.min(100, Number.isFinite(percent3) ? percent3 : 0));
  const tone = resolve(node.tone, lookup);
  const right = node.valueLabel !== void 0 ? asText(resolve(node.valueLabel, lookup, "")) : `${Math.round(percent3)}%`;
  return (0, import_react15.createElement)(
    "div",
    { className: "dv-widget-progress", "data-tone": TONES2.includes(tone) ? tone : void 0 },
    (0, import_react15.createElement)("span", { className: "dv-widget-progress-label" }, (0, import_react15.createElement)("span", { className: "dv-widget-progress-name" }, node.label), (0, import_react15.createElement)("span", null, right)),
    (0, import_react15.createElement)("div", {
      className: "dv-widget-progress-track",
      role: "progressbar",
      "aria-valuenow": Math.round(percent3),
      "aria-valuemin": 0,
      "aria-valuemax": 100,
      "aria-label": node.label ?? ui2.t("Progress"),
      "aria-valuetext": right
    }, (0, import_react15.createElement)("div", { className: "dv-widget-progress-fill", style: { width: `${percent3}%` } }))
  );
}
function WidgetMetric({ node, lookup }) {
  const tone = resolve(node.tone, lookup);
  const caption = node.caption === void 0 ? "" : asText(resolve(node.caption, lookup, ""));
  return (0, import_react15.createElement)(
    "div",
    { className: "dv-widget-metric", "data-tone": TONES2.includes(tone) ? tone : void 0 },
    (0, import_react15.createElement)("span", { className: "dv-widget-metric-label" }, node.label),
    (0, import_react15.createElement)("span", { className: "dv-widget-metric-value" }, asText(resolve(node.value, lookup, "—"))),
    caption !== "" ? (0, import_react15.createElement)("span", { className: "dv-view-caption" }, caption) : null
  );
}
function WidgetCallout({ node, lookup }) {
  const ui2 = useViewUi();
  const tone = resolve(node.tone, lookup);
  return (0, import_react15.createElement)(
    "div",
    { className: "dv-view-callout", "data-tone": CALLOUT_TONES2.includes(tone) ? tone : "info" },
    (0, import_react15.createElement)("span", { className: "dv-view-callout-icon", "aria-hidden": true }, (0, import_react15.createElement)(InfoIcon2)),
    (0, import_react15.createElement)("div", { className: "dv-view-callout-text" }, (0, import_react15.createElement)(ui2.Markdown, { text: asText(resolve(node.text, lookup, "")), labels: mdLabels(ui2), variant: "compact" }))
  );
}
var LinkIcon = () => (0, import_react15.createElement)(
  "svg",
  { width: 12, height: 12, viewBox: "0 0 20 20", fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true },
  (0, import_react15.createElement)("path", { d: "M8.5 11.5l3-3" }),
  (0, import_react15.createElement)("path", { d: "M7 9.5L5.5 11a2.5 2.5 0 0 0 3.5 3.5L10.5 13" }),
  (0, import_react15.createElement)("path", { d: "M13 10.5l1.5-1.5A2.5 2.5 0 0 0 11 5.5L9.5 7" })
);
function WidgetSources({ node }) {
  const ui2 = useViewUi();
  const items = (Array.isArray(node.items) ? node.items : []).filter((item) => typeof item?.url === "string" && /^https?:\/\//i.test(item.url));
  return (0, import_react15.createElement)(
    "div",
    { className: "dv-view-sources", role: "list", "aria-label": ui2.t("Sources") },
    items.map((item, index) => (0, import_react15.createElement)("a", { key: index, role: "listitem", className: "dv-view-source", href: item.url, target: "_blank", rel: "noopener noreferrer", title: item.url }, (0, import_react15.createElement)(LinkIcon), item.label))
  );
}
function InputHead({ id, label, value }) {
  return (0, import_react15.createElement)(
    "div",
    { className: "dv-view-input-head" },
    (0, import_react15.createElement)("label", { htmlFor: id, className: "dv-view-input-label" }, label),
    value !== void 0 ? (0, import_react15.createElement)("output", { htmlFor: id, className: "dv-view-input-value" }, value) : null
  );
}
var withUnit2 = (value, unit) => `${asText(value)}${unit ? ` ${unit}` : ""}`;
var grouped2 = (value) => typeof value === "number" && Number.isFinite(value) ? value.toLocaleString("en-US", { maximumFractionDigits: 6 }) : asText(value);
function SliderInput({ node, ctx }) {
  const id = (0, import_react15.useId)();
  const value = Number(ctx.values[node.id]);
  const percent3 = node.max > node.min ? (value - node.min) / (node.max - node.min) * 100 : 0;
  return (0, import_react15.createElement)(
    "div",
    { className: "dv-view-input" },
    (0, import_react15.createElement)(InputHead, { id, label: node.label, value: withUnit2(grouped2(value), node.unit) }),
    (0, import_react15.createElement)("input", {
      id,
      type: "range",
      className: "dv-view-range",
      min: node.min,
      max: node.max,
      step: node.step ?? "any",
      value,
      disabled: ctx.locked,
      style: { "--dv-fill": `${percent3}%` },
      onChange: (event) => ctx.setInput(node.id, Number(event.target.value))
    })
  );
}
function NumberInput({ node, ctx }) {
  const id = (0, import_react15.useId)();
  const [draft, setDraft] = (0, import_react15.useState)(null);
  const value = ctx.values[node.id];
  const accept = (raw) => {
    setDraft(raw);
    const next = Number(raw);
    if (raw.trim() === "" || !Number.isFinite(next)) return;
    if (node.min !== void 0 && next < node.min || node.max !== void 0 && next > node.max) return;
    ctx.setInput(node.id, next);
  };
  return (0, import_react15.createElement)(
    "div",
    { className: "dv-view-input" },
    (0, import_react15.createElement)(InputHead, { id, label: node.label }),
    (0, import_react15.createElement)(
      "span",
      { className: "dv-q-field dv-view-number" },
      (0, import_react15.createElement)("input", {
        id,
        className: "dv-q-input",
        type: "number",
        inputMode: "decimal",
        value: draft ?? asText(value),
        min: node.min,
        max: node.max,
        step: node.step ?? "any",
        disabled: ctx.locked,
        onChange: (event) => accept(event.target.value),
        onBlur: () => setDraft(null)
      }),
      node.unit ? (0, import_react15.createElement)("span", { className: "dv-view-unit" }, node.unit) : null
    )
  );
}
function ChoiceInput({ node, ctx }) {
  const labelId = (0, import_react15.useId)();
  const options = optionsOf2(node);
  const current = ctx.values[node.id];
  const side = options.length <= 4 && options.every((option) => [...option.label].length <= 14);
  const pick2 = (option) => () => {
    if (!ctx.locked) ctx.setInput(node.id, choiceValue(option));
  };
  return (0, import_react15.createElement)(
    "div",
    { className: "dv-view-input" },
    (0, import_react15.createElement)("span", { className: "dv-view-input-label", id: labelId }, node.label),
    side ? (0, import_react15.createElement)(
      Segmented2,
      { label: node.label, value: options.findIndex((option) => choiceValue(option) === current), className: "dv-view-seg" },
      options.map((option) => (0, import_react15.createElement)("button", { key: option.label, type: "button", "aria-pressed": choiceValue(option) === current, disabled: ctx.locked, onClick: pick2(option) }, option.label))
    ) : (0, import_react15.createElement)(
      "div",
      { className: "dv-view-radios", role: "radiogroup", "aria-labelledby": labelId },
      options.map((option) => (0, import_react15.createElement)("button", {
        key: option.label,
        type: "button",
        role: "radio",
        className: "dv-view-radio",
        "aria-checked": choiceValue(option) === current,
        disabled: ctx.locked,
        onClick: pick2(option)
      }, (0, import_react15.createElement)("span", { className: "dv-view-radio-dot", "aria-hidden": true }), option.label))
    )
  );
}
function ToggleInput({ node, ctx }) {
  const on = ctx.values[node.id] === true;
  return (0, import_react15.createElement)(
    "div",
    { className: "dv-view-toggle" },
    (0, import_react15.createElement)("span", { className: "dv-view-input-label" }, node.label),
    (0, import_react15.createElement)(
      "button",
      { type: "button", role: "switch", className: "dv-switch", "aria-checked": on, "aria-label": node.label, disabled: ctx.locked, onClick: () => ctx.setInput(node.id, !on) },
      (0, import_react15.createElement)("span", { className: "dv-switch-knob", "aria-hidden": true })
    )
  );
}
function WidgetNode({ node, ctx }) {
  const ui2 = useViewUi();
  if (node === null || typeof node !== "object") return null;
  const { lookup } = ctx;
  switch (node.type) {
    case "stack":
    case "row": {
      const children = Array.isArray(node.children) ? node.children : [];
      return (0, import_react15.createElement)(
        "div",
        { className: node.type === "row" ? "dv-view-row" : "dv-widget-stack" },
        children.map((child, index) => (0, import_react15.createElement)(WidgetNode, { key: child?.id ?? index, node: child, ctx }))
      );
    }
    case "text": {
      const text = (0, import_react15.createElement)(ui2.Markdown, { text: asText(resolve(node.text, lookup, "")), labels: mdLabels(ui2), variant: "compact" });
      return node.tone === "muted" ? (0, import_react15.createElement)("div", { className: "dv-view-muted" }, text) : text;
    }
    case "metric":
      return (0, import_react15.createElement)(WidgetMetric, { node, lookup });
    case "table":
      return (0, import_react15.createElement)(WidgetTable, { node, lookup });
    case "chart":
      return (0, import_react15.createElement)(WidgetChart, { node, lookup, registerChart: ctx.registerChart, refreshCharts: ctx.refreshCharts });
    case "progress":
      return (0, import_react15.createElement)(WidgetProgress, { node, lookup });
    case "callout":
      return (0, import_react15.createElement)(WidgetCallout, { node, lookup });
    case "sources":
      return (0, import_react15.createElement)(WidgetSources, { node });
    case "html":
      return (0, import_react15.createElement)(HtmlFrame, { node });
    case "slider":
      return (0, import_react15.createElement)(SliderInput, { node, ctx });
    case "number":
      return (0, import_react15.createElement)(NumberInput, { node, ctx });
    case "choice":
      return (0, import_react15.createElement)(ChoiceInput, { node, ctx });
    case "toggle":
      return (0, import_react15.createElement)(ToggleInput, { node, ctx });
    case "submit":
      return (0, import_react15.createElement)(SubmitInput, { node, ctx });
    case "options":
      return ctx.settled ? (0, import_react15.createElement)(SettledOptions, { node, answer: ctx.answer }) : (0, import_react15.createElement)(OptionsInput, { node, onSubmit: ctx.onSubmit, keys: ctx.keys, busy: ctx.busy });
    case "confirm":
      return ctx.settled ? (0, import_react15.createElement)(SettledConfirm, { node, answer: ctx.answer }) : (0, import_react15.createElement)(ConfirmInput, { node, onSubmit: ctx.onSubmit, busy: ctx.busy, footStart: ctx.footStart });
    case "form":
      return ctx.settled ? (0, import_react15.createElement)(SettledForm, { node, answer: ctx.answer }) : (0, import_react15.createElement)(FormInput, { node, onSubmit: ctx.onSubmit, busy: ctx.busy, footStart: ctx.footStart });
    default:
      return null;
  }
}
function WidgetView({ view, onSubmit, settled = false, answer = null, busy = false, footStart = null, registerChart, refreshCharts }) {
  const inputs = viewInputs(view);
  const [values, setValues] = (0, import_react15.useState)(() => Object.fromEntries(inputs.map((node) => [node.id, inputDefault(node)])));
  const sent = answer?.values?.inputs;
  const current = settled && sent !== null && typeof sent === "object" ? { ...values, ...sent } : values;
  const submit = (action, extra) => onSubmit?.(action, inputs.length > 0 ? { ...extra, inputs: current } : extra);
  const ctx = {
    onSubmit: submit,
    settled,
    answer,
    busy,
    footStart,
    keys: !settled && countType(view, "options") === 1,
    lookup: viewScope(view, current),
    values: current,
    locked: settled || busy,
    setInput: (id, value) => setValues((before) => ({ ...before, [id]: value })),
    registerChart,
    refreshCharts
  };
  return (0, import_react15.createElement)(WidgetNode, { node: view, ctx });
}
function useChartHandles() {
  const [, bump] = (0, import_react15.useState)(0);
  const charts = (0, import_react15.useRef)(/* @__PURE__ */ new Map());
  const fns = (0, import_react15.useRef)(null);
  if (fns.current === null) {
    const refresh = () => bump((value) => value + 1);
    fns.current = {
      registerChart: (key, handle) => {
        charts.current.set(key, handle);
        refresh();
        return () => {
          charts.current.delete(key);
          refresh();
        };
      },
      refreshCharts: refresh
    };
  }
  return { charts: [...charts.current.values()], ...fns.current };
}
function ViewMenuList({ charts, pick: pick2 }) {
  const ui2 = useViewUi();
  return (0, import_react15.createElement)(
    "div",
    { className: "dv-menu dv-view-menu", role: "menu" },
    charts.map((chart, index) => (0, import_react15.createElement)(
      import_react15.Fragment,
      { key: index },
      charts.length > 1 ? (0, import_react15.createElement)(
        import_react15.Fragment,
        null,
        index > 0 ? (0, import_react15.createElement)("div", { className: "dv-menu-sep", role: "separator" }) : null,
        (0, import_react15.createElement)("div", { className: "dv-view-menu-label" }, chart.label ?? ui2.t("Chart {n}", { n: index + 1 }))
      ) : null,
      (0, import_react15.createElement)("button", { type: "button", role: "menuitem", onClick: pick2(chart.toggleTable) }, (0, import_react15.createElement)(TableIcon), chart.asTable ? ui2.t("View as chart") : ui2.t("View as table")),
      (0, import_react15.createElement)("button", { type: "button", role: "menuitem", onClick: pick2(chart.copy) }, (0, import_react15.createElement)(CopyIcon2), ui2.t("Copy data")),
      (0, import_react15.createElement)("button", { type: "button", role: "menuitem", onClick: pick2(chart.save) }, (0, import_react15.createElement)(DownloadIcon2), ui2.t("Download image"))
    ))
  );
}
function ViewMenu({ charts }) {
  const ui2 = useViewUi();
  const [open, setOpen] = (0, import_react15.useState)(false);
  const root = (0, import_react15.useRef)(null);
  (0, import_react15.useEffect)(() => {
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
  const pick2 = (run2) => () => {
    setOpen(false);
    run2();
  };
  return (0, import_react15.createElement)(
    "div",
    { ref: root, className: "dv-view-tools", "data-open": open ? "" : void 0 },
    (0, import_react15.createElement)("button", { type: "button", className: "dv-view-more", "aria-label": ui2.t("Chart options"), "aria-haspopup": "menu", "aria-expanded": open, onClick: () => setOpen((value) => !value) }, (0, import_react15.createElement)(DotsIcon2)),
    open ? (0, import_react15.createElement)(ViewMenuList, { charts, pick: pick2 }) : null
  );
}
function WidgetCard({ title, icon: icon2, footStart, view, onSubmit, onDismiss, busy = false, raised = false, settled = false, answer = null }) {
  const ui2 = useViewUi();
  const titleId = (0, import_react15.useId)();
  const { charts, registerChart, refreshCharts } = useChartHandles();
  const framed = raised || hasControls(view);
  const className = ["dv-view", framed ? "dv-q" : "dv-view-bare", settled ? "dv-q-settled" : "", raised ? "dv-q-raised" : ""].filter(Boolean).join(" ");
  const head = title || icon2 || onDismiss || countType(view, "chart") > 0 ? (0, import_react15.createElement)(
    "div",
    { className: "dv-view-head" },
    icon2 ? (0, import_react15.createElement)("span", { className: "dv-view-icon", "aria-hidden": true }, icon2) : null,
    title ? (0, import_react15.createElement)("p", { className: "dv-view-title", id: titleId }, title) : (0, import_react15.createElement)("span", { className: "dv-view-title" }),
    countType(view, "chart") > 0 ? (0, import_react15.createElement)(ViewMenu, { charts }) : null,
    onDismiss ? (0, import_react15.createElement)("button", { type: "button", className: "dv-q-x", "aria-label": ui2.t("Dismiss view"), title: ui2.t("Dismiss"), onClick: onDismiss, disabled: busy }, (0, import_react15.createElement)(CloseIcon2)) : null
  ) : null;
  return (0, import_react15.createElement)(
    "div",
    {
      className,
      role: "group",
      "aria-labelledby": title ? titleId : void 0,
      "aria-label": title ? void 0 : ui2.t("View"),
      "aria-busy": busy || void 0
    },
    head,
    (0, import_react15.createElement)("div", { className: "dv-view-body" }, (0, import_react15.createElement)(WidgetView, { view, onSubmit, settled, answer, busy, footStart: settled ? null : footStart, registerChart, refreshCharts }))
  );
}
function AnsweredView({ node }) {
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
  if (view === null || typeof view !== "object" || view.view === void 0) return null;
  const answers = Array.isArray(payload.answers) ? payload.answers : [];
  const answer = answers.find((entry) => entry?.id === view.id) ?? answers[0] ?? null;
  return (0, import_react15.createElement)("div", { className: "dv-q-inline" }, (0, import_react15.createElement)(WidgetCard, { title: view.title ?? "", view: view.view, settled: true, answer }));
}
var WIDGET_CSS = `
.dv-view{min-width:0}
.dv-view-bare{display:flex;flex-direction:column;gap:8px;width:100%;color:var(--dv-ink);font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",system-ui,sans-serif;animation:dv-veil-in .2s ease-out backwards}
.dv-view-head{display:flex;align-items:center;gap:8px;min-width:0}
.dv-view-icon{flex:none;width:22px;height:22px;border-radius:6px;background:var(--dv-hover);color:var(--dv-ink-2);display:inline-flex;align-items:center;justify-content:center}
.dv-view-icon svg{width:14px;height:14px}
.dv-view-title{flex:1 1 0;min-width:0;margin:0;font-size:13px;line-height:18px;font-weight:500;color:var(--dv-ink);overflow-wrap:anywhere}
.dv-q-settled .dv-view-title{color:var(--dv-ink-2)}
.dv-view-tools{position:relative;flex:none;align-self:flex-start;opacity:0;transition:opacity .12s ease}
.dv-view:hover .dv-view-tools,.dv-view-tools:focus-within,.dv-view-tools[data-open]{opacity:1}
@media (hover:none){.dv-view-tools{opacity:1}}
.dv-view-more{width:28px;height:28px;padding:0;border:0;border-radius:50%;background:none;color:var(--dv-ink-2);display:flex;align-items:center;justify-content:center;cursor:pointer;transition:background-color .12s ease,color .12s ease}
.dv-view-more:hover,.dv-view-tools[data-open] .dv-view-more{background:var(--dv-hover);color:var(--dv-ink)}
.dv-view-more:focus-visible{outline:2px solid var(--dv-accent);outline-offset:1px}
.dv-view-more svg{width:16px;height:16px}
.dv-menu.dv-view-menu{position:absolute;top:32px;right:0;--dv-origin:top right;min-width:180px}
.dv-menu.dv-view-menu button{gap:8px}
.dv-view-menu-label{padding:2px 8px;font-size:11px;line-height:14px;color:var(--dv-ink-3);white-space:nowrap}
.dv-view-body{min-width:0}
.dv-widget-stack{display:flex;flex-direction:column;gap:12px;min-width:0}
.dv-view-row{display:flex;flex-wrap:wrap;gap:12px 24px;min-width:0}
.dv-view-row>*{flex:1 1 160px;min-width:0}
.dv-widget-metric{display:flex;flex-direction:column;gap:1px;min-width:0}
.dv-widget-metric-label{font-size:12px;line-height:16px;color:var(--dv-ink-2)}
.dv-widget-metric-value{font-size:22px;line-height:28px;font-weight:600;font-variant-numeric:tabular-nums;color:var(--dv-ink);overflow-wrap:anywhere}
.dv-widget-metric[data-tone=good] .dv-widget-metric-value{color:var(--dv-green)}
.dv-widget-metric[data-tone=warn] .dv-widget-metric-value{color:var(--dv-star)}
.dv-widget-metric[data-tone=bad] .dv-widget-metric-value{color:var(--dv-danger)}
.dv-view-caption{font-size:12px;line-height:16px;color:var(--dv-ink-2);overflow-wrap:anywhere}
.dv-view-muted{font-size:12px;line-height:16px;color:var(--dv-ink-2)}
.dv-view-muted *{font-size:inherit!important;line-height:inherit!important;color:inherit!important}
.dv-widget-table{max-width:100%;overflow-x:auto;border:.5px solid var(--dv-line-2);border-radius:10px}
.dv-widget-table table{border-collapse:collapse;min-width:100%;font-size:13px;line-height:18px}
.dv-widget-table th{padding:6px 10px;font-weight:500;text-align:start;white-space:nowrap;color:var(--dv-ink-2);border-bottom:.5px solid var(--dv-line-2)}
.dv-widget-table td{padding:6px 10px;max-width:280px;color:var(--dv-ink);overflow-wrap:anywhere}
.dv-widget-table tbody tr+tr>*{border-top:.5px solid var(--dv-line)}
.dv-widget-table .dv-num{text-align:end;font-variant-numeric:tabular-nums}
.dv-widget-form{display:flex;flex-direction:column;gap:8px;margin:0}
.dv-widget-field{display:flex;flex-direction:column;gap:4px;min-width:0}
.dv-widget-field-label{font-size:12px;line-height:16px;color:var(--dv-ink-2)}
.dv-widget-field .dv-q-field:has(.dv-q-input:disabled){cursor:default;opacity:.75}
.dv-widget-field[data-inline]{flex-direction:row;align-items:center;gap:12px;padding:7px 0;border-bottom:.5px solid var(--dv-line)}
.dv-widget-field[data-inline] .dv-widget-field-label{flex:none;min-width:44px;font-size:13px;line-height:20px}
.dv-widget-field[data-inline] .dv-q-field{border:0;border-radius:0;padding:0;min-height:20px;background:none}
.dv-widget-field[data-inline][data-readonly] .dv-q-input{color:var(--dv-ink-2);cursor:default}
.dv-widget-field[data-heading] .dv-q-field{border:0;border-radius:0;padding:2px 0;min-height:24px;background:none}
.dv-widget-field[data-heading] .dv-q-input{font-size:16px;line-height:22px;font-weight:600}
.dv-widget-field[data-multiline]:not(:has(.dv-widget-field-label)) .dv-q-field{border:0;border-radius:0;padding:4px 0;background:none}
.dv-q-textarea{max-height:240px;overflow-y:auto;line-height:22px}
.dv-widget-progress{display:flex;flex-direction:column;gap:5px;min-width:0}
.dv-widget-progress-label{display:flex;justify-content:space-between;gap:8px;font-size:12px;line-height:16px;color:var(--dv-ink-2);font-variant-numeric:tabular-nums}
.dv-widget-progress-name{color:var(--dv-ink);font-weight:500}
.dv-widget-progress-track{height:6px;border-radius:999px;background:var(--dv-hover);overflow:hidden}
.dv-widget-progress-fill{height:100%;border-radius:inherit;background:var(--dv-accent);transition:width .12s ease,background-color .12s ease}
.dv-widget-progress[data-tone=good] .dv-widget-progress-fill{background:var(--dv-green)}
.dv-widget-progress[data-tone=warn] .dv-widget-progress-fill{background:var(--dv-star)}
.dv-widget-progress[data-tone=bad] .dv-widget-progress-fill{background:var(--dv-danger)}
.dv-widget-progress[data-tone=bad] .dv-widget-progress-label>span:last-child{color:var(--dv-danger)}
.dv-view-callout{display:flex;gap:8px;padding:8px 12px;border-radius:10px;--dv-tone:var(--dv-accent);background:color-mix(in srgb,var(--dv-tone) 8%,transparent);color:var(--dv-ink)}
.dv-view-callout[data-tone=good]{--dv-tone:var(--dv-green)}
.dv-view-callout[data-tone=warn]{--dv-tone:var(--dv-star)}
.dv-view-callout[data-tone=bad]{--dv-tone:var(--dv-danger)}
.dv-view-callout-icon{flex:none;display:flex;padding-top:3px;color:var(--dv-tone)}
.dv-view-callout-icon svg{width:16px;height:16px}
.dv-view-callout-text{flex:1 1 auto;min-width:0}
.dv-view-sources{display:flex;flex-wrap:wrap;gap:6px}
.dv-view-source{display:inline-flex;align-items:center;gap:4px;max-width:100%;height:20px;padding:0 6px;border-radius:4px;background:var(--dv-tag-bg,var(--dv-hover));color:var(--dv-ink-2);font-size:11px;line-height:16px;text-decoration:none;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;transition:background-color .12s ease,color .12s ease}
.dv-view-source:hover{background:var(--dv-hover);color:var(--dv-ink)}
.dv-view-source:focus-visible{outline:2px solid var(--dv-accent);outline-offset:1px}
.dv-view-input{display:flex;flex-direction:column;gap:6px;min-width:0}
.dv-view-input-head{display:flex;justify-content:space-between;align-items:baseline;gap:8px}
.dv-view-input-label{font-size:12px;line-height:16px;color:var(--dv-ink-2)}
.dv-view-input-value{font-size:15px;line-height:20px;font-weight:600;color:var(--dv-ink);font-variant-numeric:tabular-nums}
.dv-view-range{-webkit-appearance:none;appearance:none;width:100%;height:20px;margin:0;background:transparent;cursor:pointer}
.dv-view-range:disabled{cursor:default;opacity:.6}
.dv-view-range::-webkit-slider-runnable-track{height:6px;border-radius:999px;background:linear-gradient(to right,var(--dv-accent) var(--dv-fill,0%),var(--dv-hover) var(--dv-fill,0%))}
.dv-view-range::-moz-range-track{height:6px;border-radius:999px;background:var(--dv-hover)}
.dv-view-range::-moz-range-progress{height:6px;border-radius:999px;background:var(--dv-accent)}
.dv-view-range::-webkit-slider-thumb{-webkit-appearance:none;width:16px;height:16px;margin-top:-5px;border-radius:50%;corner-shape:round;background:var(--dv-knob);box-shadow:0 1px 3px rgba(0,0,0,.25),0 0 0 .5px rgba(0,0,0,.12)}
.dv-view-range::-moz-range-thumb{width:16px;height:16px;border:0;border-radius:50%;background:var(--dv-knob);box-shadow:0 1px 3px rgba(0,0,0,.25),0 0 0 .5px rgba(0,0,0,.12)}
.dv-view-range:focus-visible{outline:2px solid var(--dv-accent);outline-offset:2px;border-radius:6px}
.dv-view-number{max-width:200px;align-items:center;gap:6px}
.dv-view-number .dv-q-input{font-variant-numeric:tabular-nums}
.dv-view-unit{flex:none;font-size:13px;color:var(--dv-ink-2)}
.dv-seg.dv-view-seg{align-self:flex-start;max-width:100%}
.dv-seg.dv-view-seg button{flex:none;padding:0 12px;white-space:nowrap}
.dv-view-radios{display:flex;flex-direction:column;gap:2px}
.dv-view-radio{display:flex;align-items:center;gap:8px;min-height:30px;padding:4px 8px;margin:0 -8px;border:0;border-radius:8px;background:none;font:inherit;font-size:14px;line-height:20px;color:var(--dv-ink);text-align:start;cursor:pointer;transition:background-color .12s ease}
.dv-view-radio:hover:not(:disabled){background:var(--dv-hover)}
.dv-view-radio:disabled{cursor:default}
.dv-view-radio:focus-visible{outline:2px solid var(--dv-accent);outline-offset:-2px}
.dv-view-radio-dot{flex:none;width:16px;height:16px;border-radius:50%;corner-shape:round;box-shadow:inset 0 0 0 1.5px var(--dv-line-2);transition:box-shadow .12s ease}
.dv-view-radio[aria-checked=true] .dv-view-radio-dot{box-shadow:inset 0 0 0 5px var(--dv-accent)}
.dv-view-toggle{display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:28px}
.dv-view-toggle .dv-view-input-label{font-size:14px;line-height:20px;color:var(--dv-ink)}
.dv-q.dv-view{gap:10px}
.dv-q.dv-view:not(.dv-q-raised):not(.dv-q-settled)>.dv-view-head:has(.dv-view-title:empty){margin-bottom:-6px}
.dv-q-raised .dv-view-head{padding:14px 16px 4px 20px}
.dv-q-raised .dv-view-body{padding:0 16px 14px 20px}
.dv-q-raised .dv-view-body .dv-q-list{padding:0;margin:0 -8px}
.dv-q-inline .dv-view{margin:0;width:100%;max-width:min(100%,max(calc(var(--dv-msg-w,.8) * 100%),560px));order:0}
body[data-dv-layout=flat] .dv-q-inline .dv-view{max-width:calc(var(--dv-flat-w,1) * 100%)}
.dv-q-inline:has(>.dv-view-bare){margin:8px 0 12px}
@media (prefers-reduced-motion:reduce){.dv-widget-progress-fill,.dv-view-radio-dot,.dv-view-tools,.dv-view-more{transition:none}.dv-view-bare{animation:none}}
${CHART_CSS}
${HTML_CSS}
`;

// node_modules/deep-view/src/react/styles.js
var THEME_CSS = `
body{
--dv-ink:var(--dsw-alias-label-primary);
--dv-ink-2:var(--dsw-alias-label-secondary);
--dv-ink-3:var(--dsw-alias-label-tertiary,var(--dsw-alias-label-caption));
--dv-line:color-mix(in srgb,var(--dsw-alias-label-primary) 8%,transparent);
--dv-line-2:color-mix(in srgb,var(--dsw-alias-label-primary) 15%,transparent);
--dv-card:var(--dsw-specific-menu,var(--dsw-alias-bg-layer-1,var(--dsw-alias-bg-base)));
--dv-main:var(--dsw-alias-bg-base);
--dv-hover:var(--dsw-alias-interactive-bg-hover);
--dv-active:var(--dsw-alias-interactive-bg-active,var(--dsw-alias-interactive-bg-hover));
--dv-accent:var(--dsw-alias-state-business-primary);
--dv-accent-ink:var(--dsw-alias-label-primary-inverted,#fff);
--dv-green:var(--dsw-alias-state-success-primary);
--dv-star:var(--dsw-alias-state-warn-primary,var(--dsw-alias-state-warn-label));
--dv-danger:var(--dsw-alias-state-error-primary);
--dv-knob:var(--dsw-alias-label-primary-inverted,#fff);
--dv-tag-bg:var(--dsw-alias-interactive-bg-hover);
--dv-ink-tangerine:var(--dsw-alias-brand-text,var(--dsw-alias-state-warn-primary));
--dv-ink-green:var(--dsw-alias-state-success-primary);
--dv-ink-violet:color-mix(in srgb,var(--dsw-alias-state-business-primary) 60%,var(--dsw-alias-state-error-primary));
--dv-ink-sky:var(--dsw-alias-link,var(--dsw-alias-state-business-primary));
--dv-ink-rose:var(--dsw-alias-state-error-primary);
--dv-ink-yellow:var(--dsw-alias-state-warn-label,var(--dsw-alias-state-warn-primary));
--dv-ink-cyan:var(--dsw-alias-state-success-tertiary,var(--dsw-alias-state-success-primary));
--dv-ink-magenta:var(--dsw-alias-state-error-secondary,var(--dsw-alias-state-error-primary));
color-scheme:light}
body[data-ds-dark-theme]{color-scheme:dark}
.dv-q-inline .dv-view{max-width:100%}
`;
var QUESTION_CSS = `
.dv-q{margin:0 auto 8px;width:100%;max-width:var(--dsh-chat-content-width,748px);display:flex;flex-direction:column;gap:12px;--dv-q-edge:color-mix(in srgb,var(--dv-ink) 10%,transparent);--dv-q-rule:color-mix(in srgb,var(--dv-ink) 8%,transparent);--dv-q-rule-2:color-mix(in srgb,var(--dv-ink) 5%,transparent);background:var(--dv-card);box-shadow:0 1px 3px rgba(20,20,20,.04),inset 0 0 0 1px var(--dv-q-edge);border-radius:16px;padding:14px 16px;box-sizing:border-box;color:var(--dv-ink);font-family:var(--dsw-font-family,-apple-system,BlinkMacSystemFont,"Segoe UI",system-ui,sans-serif);animation:dv-veil-in .2s ease-out backwards}
body[data-ds-dark-theme] .dv-q{--dv-q-edge:rgba(255,255,255,.16);--dv-q-rule:rgba(255,255,255,.12);--dv-q-rule-2:rgba(255,255,255,.08)}
.dv-q-settled{animation:none}
.dv-q-x{flex:none;width:20px;height:20px;border:0;padding:0;border-radius:6px;background:none;color:var(--dv-ink-2);display:inline-flex;align-items:center;justify-content:center;cursor:pointer;transition:background-color .12s ease,color .12s ease}
.dv-q-x svg{width:14px;height:14px}
.dv-q-x:hover{background:var(--dv-hover);color:var(--dv-ink)}
.dv-q-x:focus-visible,.dv-q-opt:focus-visible{outline:2px solid var(--dv-accent);outline-offset:-2px}
.dv-q-list{display:flex;flex-direction:column;gap:1px;min-width:0;box-sizing:border-box;margin:0 -8px}
.dv-q-opt{position:relative;display:flex;align-items:flex-start;gap:16px;width:100%;min-width:0;box-sizing:border-box;margin:0;border:0;border-radius:12px;background:transparent;padding:10px 8px;font:inherit;color:var(--dv-ink);text-align:start;cursor:pointer;transition:background-color .12s ease}
.dv-q-opt+.dv-q-opt::before{content:"";position:absolute;left:calc(var(--dv-key,24px) + 24px);right:8px;top:-1px;height:1px;background:var(--dv-q-rule-2);pointer-events:none}
button.dv-q-opt:hover::before,button.dv-q-opt:hover+.dv-q-opt::before,.dv-q-opt[aria-pressed=true]::before,.dv-q-opt[aria-pressed=true]+.dv-q-opt::before{opacity:0}
button.dv-q-opt:hover{background:var(--dv-hover)}
button.dv-q-opt:active{background:var(--dv-active)}
.dv-q-opt[aria-pressed=true]{background:var(--dv-active)}
.dv-key{flex:none;box-sizing:border-box;width:var(--dv-key,24px);height:var(--dv-key,24px);border-radius:8px;background:var(--dv-hover);color:var(--dv-ink-2);font-size:12px;line-height:var(--dv-key,24px);font-weight:500;text-align:center;font-variant-numeric:tabular-nums;transition:background-color .12s ease,color .12s ease}
.dv-q-body{flex:1 1 auto;min-width:0;display:flex;flex-direction:column;gap:1px;padding-top:2px}
.dv-q-opt:has(.dv-q-desc){--dv-key:34px}
.dv-q-opt:has(.dv-q-desc) .dv-key{margin-top:2px;border-radius:10px;font-size:13px}
.dv-q-opt:has(.dv-q-desc) .dv-q-body{padding-top:0}
.dv-q-label{font-size:14px;line-height:20px;font-weight:500;white-space:normal;overflow-wrap:anywhere}
.dv-q-desc{font-size:12px;line-height:17px;color:var(--dv-ink-2);overflow-wrap:anywhere}
.dv-q-check{flex:none;display:inline-flex;align-items:center;color:var(--dv-ink-2);animation:dv-check-pop .18s ease-out backwards}
.dv-q-settled .dv-q-check{animation:none}
.dv-q-check svg{width:16px;height:16px}
.dv-q-settled .dv-key{opacity:.4}
.dv-q-settled .dv-q-label{color:color-mix(in srgb,var(--dv-ink) 45%,transparent)}
.dv-q.dv-q-settled{gap:6px;padding:12px 16px}
.dv-q-settled .dv-q-opt{padding:4px 8px}
.dv-q-badge{flex:none;height:20px;padding:0 7px;border-radius:999px;border:1px dotted var(--dv-line-2);color:var(--dv-ink-2);font-size:12px;line-height:18px;box-sizing:border-box}
.dv-q-field{flex:1 1 0;min-width:0;display:flex;box-sizing:border-box;min-height:32px;padding:5px 11px;border-radius:8px;border:.5px solid var(--dv-line-2);background:none;cursor:text;transition:border-color .12s ease}
.dv-q-field:focus-within{border-color:color-mix(in srgb,var(--dv-ink) 30%,transparent)}
.dv-q-input{flex:1;width:100%;min-width:0;max-height:120px;margin:0;padding:0;border:0;outline:none;background:transparent;color:var(--dv-ink);font:inherit;font-size:14px;line-height:20px;resize:none;overflow-y:hidden;white-space:pre-wrap;overflow-wrap:anywhere}
.dv-q-input::placeholder{color:var(--dv-ink-3)}
.dv-q-submit,.dv-q-btn{flex:none;height:36px;padding:0 14px;border:0;border-radius:999px;font:inherit;font-size:14px;font-weight:500;cursor:pointer;transition:opacity .12s ease,background-color .12s ease}
.dv-q-submit{background:var(--dv-accent);color:var(--dv-accent-ink,#fff);animation:dv-veil-in .16s ease-out backwards}
.dv-q-submit:hover:not(:disabled){opacity:.86}
.dv-q-submit:disabled{opacity:.4;cursor:default}
.dv-q-btn{background:var(--dv-hover);color:var(--dv-ink)}
.dv-q-btn:hover{background:var(--dv-active)}
.dv-q-foot{display:flex;align-items:center;justify-content:flex-end;gap:8px}
.dv-q-foot-start{margin-right:auto;display:flex;align-items:center}
.dv-menu{position:fixed;pointer-events:auto;z-index:60;min-width:200px;padding:6px;border-radius:12px;background:var(--dv-main);border:.5px solid var(--dv-line-2);box-shadow:0 10px 20px -3px rgba(0,0,0,.1),0 4px 6px -4px rgba(0,0,0,.1),0 0 0 1px rgba(228,228,228,.04);display:flex;flex-direction:column;gap:2px;transform-origin:var(--dv-origin,top left);animation:dv-veil-in .14s ease-out;font-family:var(--dsw-font-family,-apple-system,BlinkMacSystemFont,"Segoe UI",system-ui,sans-serif);box-sizing:border-box}
.dv-menu.dv-view-menu{position:absolute;z-index:4}
.dv-menu button{display:flex;align-items:center;gap:4px;width:100%;min-height:30px;text-align:left;border:0;background:none;border-radius:6px;padding:6px 8px;font:inherit;font-size:13px;line-height:18px;color:var(--dv-ink);cursor:pointer;box-sizing:border-box}
.dv-menu button:hover{background:var(--dv-hover)}
.dv-menu 
.dv-menu button{display:flex;align-items:center;gap:4px;width:100%;min-height:30px;text-align:left;border:0;background:none;border-radius:6px;padding:6px 8px;font:inherit;font-size:13px;line-height:18px;color:var(--dv-ink);cursor:pointer;box-sizing:border-box}
.dv-menu button:hover{background:var(--dv-hover)}
.dv-menu button svg{flex:none;width:16px;height:16px;margin:0 1px}
.dv-menu-sep{height:.5px;flex:none;background:var(--dv-line-2);margin:4px 8px}
.dv-seg{position:relative;display:flex;gap:2px;padding:2px;border-radius:10px;background:var(--dv-hover)}
.dv-seg button{position:relative;z-index:1;flex:1;height:30px;border:0;border-radius:8px;background:none;font:inherit;font-size:13px;color:var(--dv-ink-2);cursor:pointer;transition:background-color .15s ease,color .15s ease,box-shadow .15s ease}
.dv-seg button[aria-pressed=true]{background:var(--dv-card);color:var(--dv-ink);box-shadow:0 1px 3px rgba(0,0,0,.08)}
.dv-seg button:disabled{opacity:.4;cursor:default}
.dv-switch{position:relative;flex:none;width:36px;height:20px;padding:0;border:0;border-radius:999px;background:var(--dv-line-2);cursor:pointer;transition:background-color .15s ease}
.dv-switch[aria-checked=true]{background:var(--dv-accent)}
.dv-switch:disabled{opacity:.4;cursor:default}
.dv-switch-knob{position:absolute;top:2px;left:2px;width:16px;height:16px;border-radius:50%;background:var(--dv-knob);box-shadow:0 1px 3px rgba(0,0,0,.2);transition:transform .15s ease}
.dv-switch[aria-checked=true] .dv-switch-knob{transform:translateX(16px)}
.dv-switch:focus-visible{outline:2px solid var(--dv-accent);outline-offset:2px}
.dv-gone{display:none}
@keyframes dv-veil-in{from{opacity:0;filter:blur(6px)}}
@keyframes dv-check-pop{from{opacity:0;scale:.4}}
@media (prefers-reduced-motion:reduce){.dv-q,.dv-view-bare,.dv-q-submit,.dv-menu,.dv-q-check{animation:none}}
`;

// node_modules/deep-view/src/react/index.js
var DEEP_VIEW_CSS = THEME_CSS + QUESTION_CSS + WIDGET_CSS;

// node_modules/deep-view/src/core/reply.js
var REPLY_KIND = "user-question-reply";
var REPLY_SOURCE_KIND = "deep-view-reply";
function viewCardText(args) {
  let card = args;
  if (typeof card === "string") {
    try {
      card = JSON.parse(card);
    } catch {
      return "";
    }
  }
  const shown = checkShownView(card?.title, card?.view);
  if (shown.error !== void 0) return "";
  if (!shown.interactive && card?.await_reply === true) return "";
  if (shown.interactive && card?.await_reply === false) return "";
  const summary = viewSummary(shown.view);
  const head = shown.title === "" ? "[View card]" : `[View card] ${shown.title}`;
  return summary === "" ? head : `${head}
${summary}`;
}
function viewReply(record, action, values, sourceKind = REPLY_KIND) {
  const checked = validateViewAnswer(record?.view, action, values);
  if (checked.error !== void 0) return void 0;
  const callId = record.callId ?? record.id;
  const shown = { id: record.id, title: record.title, view: record.view };
  const given = { id: record.id, action, values: checked };
  return {
    text: JSON.stringify({ kind: "answer_to_pending_view", tool: "show_view", callId, views: [shown], answers: [given] }),
    source: { kind: sourceKind, callId, outcome: "answered" }
  };
}
var isRecord2 = (value) => value !== null && typeof value === "object" && !Array.isArray(value);
function eachNode(view, visit) {
  if (!isRecord2(view)) return;
  visit(view);
  for (const child of Array.isArray(view.children) ? view.children : []) eachNode(child, visit);
}
function viewAnswerText(view, answer) {
  const values = answer?.values;
  if (!isRecord2(values)) return "";
  const parts = [];
  if (Array.isArray(values.selected)) {
    const labels = /* @__PURE__ */ new Map();
    eachNode(view, (node) => {
      for (const option of Array.isArray(node.options) ? node.options : []) for (const key of [option?.label, option?.value]) if (key !== void 0) labels.set(key, option?.label);
    });
    parts.push(...values.selected.map((value) => labels.get(value) ?? String(value)));
  } else if (typeof values.confirmed === "boolean") {
    let confirmLabel, cancelLabel;
    eachNode(view, (node) => {
      if (node.id === answer.action) {
        confirmLabel = node.confirmLabel;
        cancelLabel = node.cancelLabel;
      }
    });
    parts.push(values.confirmed ? confirmLabel ?? "Confirmed" : cancelLabel ?? "Cancelled");
  } else if (values.canceled === true) {
    let cancelLabel;
    eachNode(view, (node) => {
      if (node.id === answer.action) cancelLabel = node.cancelLabel;
    });
    parts.push(cancelLabel ?? "Cancelled");
  } else if (isRecord2(values.fields)) {
    const labels = /* @__PURE__ */ new Map();
    eachNode(view, (node) => {
      for (const field of Array.isArray(node.fields) ? node.fields : []) labels.set(field?.id, field?.label || field?.id);
    });
    parts.push(...Object.entries(values.fields).map(([key, value]) => `${labels.get(key) ?? key}: ${value}`));
  }
  if (isRecord2(values.inputs)) {
    const labels = /* @__PURE__ */ new Map();
    eachNode(view, (node) => {
      if (typeof node.id === "string" && node.label !== void 0) labels.set(node.id, node.label);
    });
    parts.push(...Object.entries(values.inputs).map(([key, value]) => `${labels.get(key) ?? key}=${value}`));
  }
  const text = parts.join("; ");
  return text.length > 200 ? `${text.slice(0, 200)}…` : text;
}
function readViewReply(text) {
  let value;
  try {
    value = JSON.parse(text);
  } catch {
    return void 0;
  }
  if (value?.kind === "answer_to_pending_view" || Array.isArray(value?.views) && value.views.length > 0 && value?.kind !== "answer_to_pending_question") {
    const views = (Array.isArray(value.views) ? value.views : []).filter((item) => typeof item?.id === "string" && typeof item.title === "string" && isRecord2(item.view));
    if (views.length === 0) return void 0;
    const answers = (Array.isArray(value.answers) ? value.answers : []).filter((item) => typeof item?.id === "string" && typeof item.action === "string" && isRecord2(item.values));
    return { views, answers };
  }
  return void 0;
}
function actionSummary(answer, view) {
  const values = answer?.values;
  if (!isRecord2(values)) return "(skipped)";
  const inputs = inputsSummary(view, values.inputs);
  let text;
  if (Array.isArray(values.selected)) text = `selected: ${values.selected.join(", ")}`;
  else if (typeof values.confirmed === "boolean") text = values.confirmed ? "confirmed" : "cancelled";
  else if (values.canceled === true) text = "cancelled";
  else if (isRecord2(values.fields)) text = Object.entries(values.fields).map(([key, value]) => `${key}: ${value}`).join("; ");
  else if (inputs !== "") text = "";
  else text = typeof answer.action === "string" && answer.action !== "" ? answer.action : "(skipped)";
  if (inputs !== "") text = text === "" ? inputs : `${text}; ${inputs}`;
  if (text === "") text = "(empty)";
  return text.length > 500 ? text.slice(0, 500) : text;
}
function viewReplyText(text) {
  const reply = readViewReply(text);
  if (reply === void 0) return text;
  return reply.views.map((view) => {
    const answer = reply.answers.find((item) => item.id === view.id);
    return `${view.title === "" ? "[Answer to view card]" : `[Answer to view card] ${view.title}`}
Answer: ${actionSummary(answer, view.view)}`;
  }).join("\n\n");
}

