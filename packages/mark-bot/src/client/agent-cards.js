// src/client/agent-cards.js
var import_react20 = require("react");
function useLocalAgents(wanted) {
  const [view, setView] = (0, import_react20.useState)(null);
  const [scanning, setScanning] = (0, import_react20.useState)(false);
  const load = (endpoint) => {
    setScanning(true);
    return call(endpoint).then(setView).catch(() => setView({ detected: [], custom: [] })).finally(() => setScanning(false));
  };
  (0, import_react20.useEffect)(() => {
    if (wanted && view === null) void load("local-agents");
  }, [wanted]);
  const agents = view === null ? [] : [...view.detected, ...view.custom.map((agent) => ({ route: agent.route, name: agent.name, command: agent.command, args: agent.args, signedIn: null }))];
  return { agents, known: view !== null, scanning, refresh: () => load("local-agent-refresh") };
}
var shortVersion = (version) => {
  if (!version) return "";
  return String(version).replace(/\s*\([^)]*\)\s*$/u, "").replace(/^[a-z][\w-]*\s+(?=v?\d)/iu, "").trim();
};
function AgentLogo({ route, name = "", size = 28, className = "bt-cli-logo" }) {
  const logo = agentAvatar(route)?.image;
  if (logo) return (0, import_react20.createElement)("img", { className, src: logo, width: size, height: size, alt: "" });
  return (0, import_react20.createElement)(
    "span",
    { className: `${className} bt-cli-mono`, style: { width: size, height: size }, "aria-hidden": true },
    (name.trim() || "?").slice(0, 2).toUpperCase()
  );
}
var SIGNED_IN = { true: "Signed in", false: "Not signed in", null: "Sign-in unknown" };
function cliMeta(agent) {
  if (agent.signedIn === true || agent.signedIn === false || agent.signIn) {
    return (0, import_react20.createElement)(
      "span",
      { className: "bt-cli-meta", "data-state": String(agent.signedIn) },
      (0, import_react20.createElement)("i", { className: "bt-cli-dot", "aria-hidden": true }),
      t(SIGNED_IN[agent.signedIn])
    );
  }
  const detail = shortVersion(agent.version) || [agent.command, ...agent.args ?? []].filter(Boolean).join(" ");
  return detail ? (0, import_react20.createElement)("span", { className: "bt-cli-meta" }, detail) : null;
}
function CliCard({ agent, selected, onPick }) {
  const [copied, setCopied] = (0, import_react20.useState)(false);
  const copySignIn = () => {
    void navigator.clipboard?.writeText(agent.signIn)?.catch(() => {
    });
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };
  return (0, import_react20.createElement)(
    "div",
    { className: "bt-cli", "data-selected": selected ? "" : void 0 },
    (0, import_react20.createElement)(
      "button",
      { type: "button", className: "bt-cli-pick", "aria-pressed": selected, onClick: onPick },
      (0, import_react20.createElement)(AgentLogo, { route: agent.route, name: agent.name, size: 28 }),
      (0, import_react20.createElement)(
        "span",
        { className: "bt-cli-copy" },
        (0, import_react20.createElement)("span", { className: "bt-cli-name" }, agent.name),
        cliMeta(agent)
      ),
      selected ? (0, import_react20.createElement)("span", { className: "bt-cli-check", "aria-hidden": true }, (0, import_react20.createElement)(CheckIcon)) : null
    ),
    agent.signedIn === false && agent.signIn ? (0, import_react20.createElement)("button", { type: "button", className: "bt-soft bt-soft-sm bt-cli-login", title: t("Copies the sign-in command"), onClick: copySignIn }, copied ? t("Copied") : t("Sign in")) : null
  );
}
function CliList({ agents, known, scanning, refresh, selected, onPick, actions }) {
  if (!known) return (0, import_react20.createElement)("div", { className: "bt-cli-none" }, (0, import_react20.createElement)("div", { className: "bt-empty" }, t("Looking for agent CLIs…")));
  if (agents.length === 0) {
    return (0, import_react20.createElement)(
      "div",
      { className: "bt-cli-none" },
      (0, import_react20.createElement)("div", { className: "bt-empty" }, scanning ? t("Looking for agent CLIs…") : t("No agent CLIs found")),
      (0, import_react20.createElement)(
        "div",
        { className: "bt-cli-none-actions" },
        (0, import_react20.createElement)("button", { type: "button", className: "bt-soft bt-soft-sm", disabled: scanning, onClick: refresh }, t("Refresh")),
        (0, import_react20.createElement)("button", { type: "button", className: "bt-soft bt-soft-sm", onClick: () => actions.openSettings?.("local-agents") }, t("Local agents"))
      )
    );
  }
  return (0, import_react20.createElement)("div", { className: "bt-cli-list" }, agents.map((agent) => (0, import_react20.createElement)(CliCard, {
    key: agent.route,
    agent,
    selected: selected === agent.route,
    onPick: () => onPick(agent)
  })));
}
var RunModeSwitch = ({ mode, setMode }) => (0, import_react20.createElement)(
  Segmented,
  { label: t("Runs on"), value: mode },
  (0, import_react20.createElement)("button", { type: "button", "aria-pressed": mode === "model", onClick: () => setMode("model") }, t("全能 Bot model")),
  (0, import_react20.createElement)("button", { type: "button", "aria-pressed": mode === "local", onClick: () => setMode("local") }, t("Local agent"))
);
var ReadingModels = () => (0, import_react20.createElement)(
  "span",
  { className: "bt-loading" },
  (0, import_react20.createElement)("i", { className: "bt-loading-spin", "aria-hidden": true }),
  t("Reading models…")
);
function RunModeCard({ bot, roster, actions, run: run2, Card: Card3 }) {
  const [open, setOpen] = (0, import_react20.useState)(false);
  const [mode, setMode] = (0, import_react20.useState)("model");
  const [target, setTarget] = (0, import_react20.useState)("");
  const { agents, known, scanning, refresh } = useLocalAgents(open && mode === "local");
  const others = agents.filter((agent2) => agent2.route !== bot.engine);
  const engineName = (roster.models ?? []).find((model) => model.provider === bot.engine)?.providerName ?? bot.engine;
  const start = () => {
    const toLocal = bot.engine === void 0;
    setMode(toLocal ? "local" : "model");
    setTarget(toLocal ? "" : startModel(roster));
    setOpen(true);
  };
  const switchMode = (next) => {
    setMode(next);
    setTarget(next === "model" ? startModel(roster) : "");
  };
  const agent = agents.find((entry) => entry.route === routeOf(target));
  const changing = target !== "" && (isLocalRoute(target) ? routeOf(target) !== bot.engine : bot.engine !== void 0);
  const confirm = () => run2(actions.updateBot(bot.id, { model: target, changeEngine: true, ...avatarAfter(bot, target) })).then((done) => {
    if (done !== false) setOpen(false);
  });
  return (0, import_react20.createElement)(
    Card3,
    { title: t("Runs on") },
    (0, import_react20.createElement)(
      "div",
      { className: "bt-set-row bt-bs-row" },
      (0, import_react20.createElement)(
        "span",
        { className: "bt-set-copy" },
        (0, import_react20.createElement)("span", { className: "bt-bs-label" }, bot.engine === void 0 ? t("全能 Bot model") : engineName, bot.engine === void 0 ? null : (0, import_react20.createElement)(AgentBadge, { engine: bot.engine })),
        (0, import_react20.createElement)("span", { className: "bt-set-hint" }, bot.engine === void 0 ? t("Answers with a model served by 全能 Bot, with 全能 Bot's tools.") : t("Answers through this CLI on your computer, with its own tools and sign-in."))
      ),
      (0, import_react20.createElement)("button", { type: "button", className: "bt-soft bt-soft-sm", "aria-expanded": open, onClick: () => open ? setOpen(false) : start() }, open ? t("Cancel") : t("Change"))
    ),
    open ? (0, import_react20.createElement)(
      "div",
      { className: "bt-runmode" },
      (0, import_react20.createElement)(RunModeSwitch, { mode, setMode: switchMode }),
      mode === "local" ? (0, import_react20.createElement)(CliList, { agents: others, known, scanning, refresh, selected: routeOf(target), onPick: (entry) => setTarget(`${entry.route}/default`), actions }) : (0, import_react20.createElement)(ModelMenu, { bot: { id: bot.id, name: bot.name, model: target || void 0 }, roster, actions, wide: true, withEfforts: false, onPick: setTarget }),
      changing ? (0, import_react20.createElement)(
        "div",
        { className: "bt-runmode-confirm", role: "group", "aria-label": t("Change what {name} runs on?", { name: bot.name }) },
        (0, import_react20.createElement)("div", { className: "bt-runmode-title" }, t("Change what {name} runs on?", { name: bot.name })),
        (0, import_react20.createElement)("ul", { className: "bt-runmode-notes" }, runModeNotes({ bot, roster, target, agent }).map((note) => (0, import_react20.createElement)("li", { key: note }, note))),
        (0, import_react20.createElement)("button", { type: "button", className: "bt-send", onClick: () => void confirm() }, t("Change and start a new part"))
      ) : null
    ) : null
  );
}
var AGENT_CARDS_CSS = `
.bt-cli-list{display:flex;flex-direction:column;gap:8px}
.bt-cli{display:flex;align-items:center;gap:4px;padding:5px 6px 5px 8px;border:1px solid var(--bt-line);border-radius:12px;background:var(--bt-card);transition:background-color .12s ease,box-shadow .12s ease}
.bt-cli:hover{background:var(--bt-hover)}
.bt-cli[data-selected]{box-shadow:inset 0 0 0 1.5px var(--bt-accent)}
.bt-cli-pick{display:flex;align-items:center;gap:10px;flex:1;min-width:0;min-height:42px;padding:2px 4px;border:0;border-radius:8px;background:none;color:var(--bt-ink);font:inherit;text-align:left;cursor:pointer}
.bt-cli-pick:focus-visible{outline:2px solid var(--bt-accent);outline-offset:1px}
.bt-cli-logo{flex:none;width:28px;height:28px;border-radius:8px;box-shadow:0 0 0 .5px var(--bt-line-2);object-fit:cover}
.bt-cli-mono{display:inline-flex;align-items:center;justify-content:center;background:var(--bt-hover);color:var(--bt-ink-2);font-size:11px;font-weight:600}
.bt-cli-copy{display:flex;flex:1;flex-direction:column;min-width:0}
.bt-cli-name{font-size:13px;line-height:18px;font-weight:500;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.bt-cli-meta{display:inline-flex;align-items:center;gap:5px;font-size:12px;line-height:16px;color:var(--bt-ink-2)}
.bt-cli-dot{flex:none;width:6px;height:6px;border-radius:50%;background:var(--bt-ink-3)}
.bt-cli-meta[data-state=true] .bt-cli-dot{background:var(--bt-green)}
.bt-cli-check{flex:none;display:inline-flex;width:16px;height:16px;color:var(--bt-accent)}
.bt-cli-login{flex:none;margin-right:2px}
.bt-cli-none{display:flex;flex-direction:column;align-items:center;gap:10px;padding:20px 12px;border:1px dashed var(--bt-line-2);border-radius:12px;background:var(--bt-card)}
.bt-cli-none .bt-empty{padding:0}
.bt-cli-none-actions{display:flex;flex-wrap:wrap;justify-content:center;gap:8px}
.bt-field-label .bt-loading{display:inline-flex;align-items:center;gap:6px;margin-left:8px;font-weight:400;color:var(--bt-ink-3)}
.bt-loading-spin{flex:none;width:10px;height:10px;border-radius:50%;border:1.5px solid var(--bt-line-2);border-top-color:var(--bt-ink-3);animation:bt-model-spin .7s linear infinite}
.bt-runmode{display:flex;flex-direction:column;gap:12px;padding:0 12px 12px}
.bt-runmode-confirm{display:flex;flex-direction:column;align-items:flex-start;gap:8px;padding:12px;border-radius:12px;background:var(--bt-hover)}
.bt-runmode-title{font-size:13px;line-height:18px;font-weight:600}
.bt-runmode-notes{display:flex;flex-direction:column;gap:4px;margin:0;padding:0 0 0 16px;font-size:12px;line-height:17px;color:var(--bt-ink-2)}
@media (prefers-reduced-motion:reduce){.bt-loading-spin{animation-duration:2s}}
`;

