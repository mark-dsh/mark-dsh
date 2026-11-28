// src/client/local-agents-page.js
var import_react47 = require("react");
function AgentForm({ initial, submit, close }) {
  const [name, setName] = (0, import_react47.useState)(initial?.name ?? "");
  const [command, setCommand] = (0, import_react47.useState)(initial?.command ?? "");
  const [args, setArgs] = (0, import_react47.useState)((initial?.args ?? []).join(" "));
  const [error, setError] = (0, import_react47.useState)("");
  const save = () => {
    const payload = { name, command, args: args.split(/\s+/).filter(Boolean) };
    submit(payload).then(() => close()).catch((failure) => setError(failure?.message ?? String(failure)));
  };
  return (0, import_react47.createElement)(
    "div",
    { className: "bt-set-form", "data-tour-form": "agent-form" },
    (0, import_react47.createElement)("label", { className: "bt-set-field" }, (0, import_react47.createElement)("span", null, t("Name")), (0, import_react47.createElement)("input", { className: "bt-input", value: name, autoFocus: true, onChange: (event) => setName(event.target.value) })),
    (0, import_react47.createElement)(
      "div",
      { className: "bt-set-form-row" },
      (0, import_react47.createElement)("label", { className: "bt-set-field" }, (0, import_react47.createElement)("span", null, t("Command")), (0, import_react47.createElement)("input", { className: "bt-input bt-la-code-input", value: command, placeholder: "my-agent", spellCheck: false, onChange: (event) => setCommand(event.target.value) })),
      (0, import_react47.createElement)("label", { className: "bt-set-field" }, (0, import_react47.createElement)("span", null, t("Arguments")), (0, import_react47.createElement)("input", { className: "bt-input bt-la-code-input", value: args, placeholder: "acp", spellCheck: false, onChange: (event) => setArgs(event.target.value) }))
    ),
    error ? (0, import_react47.createElement)("div", { className: "bt-error", role: "alert" }, error) : null,
    (0, import_react47.createElement)(
      "div",
      { className: "bt-set-actions bt-set-form-foot" },
      (0, import_react47.createElement)("button", { type: "button", className: "bt-soft bt-soft-sm", onClick: close }, t("Cancel")),
      (0, import_react47.createElement)("button", { type: "button", className: "bt-send bt-soft-sm", onClick: save }, t("Save"))
    )
  );
}
function AgentSignInRow({ agent }) {
  const [note, setNote] = (0, import_react47.useState)(null);
  const copy2 = () => {
    const done = (copied) => setNote({ copied, command: agent.signIn });
    try {
      const writing = navigator.clipboard?.writeText(agent.signIn);
      if (writing === void 0) {
        done(false);
        return;
      }
      void Promise.resolve(writing).then(() => done(true), () => done(false));
    } catch {
      done(false);
    }
  };
  const version = shortVersion(agent.version);
  const canSignIn = Boolean(agent.signIn) && agent.signedIn !== true;
  const status = agent.signedIn === true ? t("Signed in") : agent.signedIn === false ? t("Not signed in") : null;
  const message = note === null ? null : (0, import_react47.createElement)("span", {
    className: note.copied ? "bt-note bt-la-note" : "bt-note bt-la-note bt-danger",
    role: note.copied ? "status" : "alert"
  }, note.copied ? t("Sign-in command copied. Run it in a terminal: {command}", { command: note.command }) : t("Could not copy the sign-in command. Run this in a terminal: {command}", { command: note.command }));
  return (0, import_react47.createElement)(
    "div",
    { className: "bt-set-row bt-la-row" },
    (0, import_react47.createElement)(AgentLogo, { route: agent.route, name: agent.name, size: 32, className: "bt-cli-logo bt-la-logo" }),
    (0, import_react47.createElement)(
      "div",
      { className: "bt-set-copy bt-la-copy" },
      (0, import_react47.createElement)(
        "span",
        { className: "bt-la-head" },
        (0, import_react47.createElement)("span", { className: "bt-la-name" }, agent.name),
        version ? (0, import_react47.createElement)("span", { className: "bt-la-ver" }, version) : null
      ),
      agent.path ? (0, import_react47.createElement)("span", { className: "bt-la-path" }, agent.path) : null,
      message
    ),
    status !== null || canSignIn ? (0, import_react47.createElement)(
      "div",
      { className: "bt-set-control bt-la-actions" },
      status !== null ? (0, import_react47.createElement)(
        "span",
        { className: "bt-la-state", "data-state": String(agent.signedIn) },
        (0, import_react47.createElement)("i", { className: "bt-cli-dot", "aria-hidden": true }),
        status
      ) : null,
      canSignIn ? (0, import_react47.createElement)("button", { type: "button", className: "bt-soft bt-soft-sm", title: t("Copies the sign-in command"), onClick: copy2 }, t("Sign in")) : null
    ) : null
  );
}
function LocalAgentsPage({ run: run2, Row: Row4 }) {
  const [view, setView] = (0, import_react47.useState)(null);
  const [editing, setEditing] = (0, import_react47.useState)(null);
  const load = (endpoint) => run2(call(endpoint).then(setView));
  const refresh = () => load("local-agent-refresh");
  (0, import_react47.useEffect)(() => {
    void load("local-agents");
  }, []);
  if (view === null) return null;
  if (view.available === false) return (0, import_react47.createElement)("p", { className: "bt-set-hint" }, t("This DSH cannot register local agent routes."));
  return [
    (0, import_react47.createElement)(
      "section",
      { key: "found", className: "bt-set-section", "data-tour": "tour-la-detected" },
      (0, import_react47.createElement)(
        "div",
        { className: "bt-la-sec-head" },
        (0, import_react47.createElement)("h3", null, t("Detected agents")),
        (0, import_react47.createElement)("button", { type: "button", className: "bt-soft bt-soft-sm", onClick: refresh }, t("Refresh"))
      ),
      (0, import_react47.createElement)(
        "div",
        { className: "bt-set-card" },
        view.detected.length === 0 ? (0, import_react47.createElement)(Row4, { label: t("No agent CLIs found") }) : null,
        view.detected.map((agent) => (0, import_react47.createElement)(AgentSignInRow, { key: agent.route, agent, Row: Row4 }))
      )
    ),
    (0, import_react47.createElement)(
      "section",
      { key: "custom", className: "bt-set-section", "data-tour": "tour-la-add" },
      (0, import_react47.createElement)(
        "div",
        { className: "bt-la-sec-head" },
        (0, import_react47.createElement)("h3", null, t("Custom agents")),
        editing === "new" ? null : (0, import_react47.createElement)("button", { type: "button", className: "bt-soft bt-soft-sm bt-with-icon", "aria-label": t("Add agent"), onClick: () => setEditing("new") }, (0, import_react47.createElement)(PlusIcon), t("Add agent"))
      ),
      (0, import_react47.createElement)(
        "div",
        { className: "bt-set-card" },
        view.custom.length === 0 && editing !== "new" ? (0, import_react47.createElement)("div", { className: "bt-set-row" }, (0, import_react47.createElement)("span", { className: "bt-set-hint" }, t("ACP-compatible agents, added by command."))) : null,
        view.custom.map((agent) => editing === agent ? (0, import_react47.createElement)(AgentForm, { key: agent.id, initial: agent, close: () => setEditing(null), submit: (payload) => call("local-agent-update", { id: agent.id, ...payload }).then(() => load("local-agents")) }) : (0, import_react47.createElement)(
          "div",
          { key: agent.id, className: "bt-set-row bt-la-row" },
          (0, import_react47.createElement)(AgentLogo, { route: agent.route, name: agent.name, size: 32, className: "bt-cli-logo bt-la-logo" }),
          (0, import_react47.createElement)(
            "div",
            { className: "bt-set-copy bt-la-copy" },
            (0, import_react47.createElement)("span", { className: "bt-la-head" }, (0, import_react47.createElement)("span", { className: "bt-la-name" }, agent.name)),
            (0, import_react47.createElement)("span", { className: "bt-la-path" }, [agent.command, ...agent.args ?? []].join(" "))
          ),
          (0, import_react47.createElement)(
            "div",
            { className: "bt-set-control bt-la-actions" },
            (0, import_react47.createElement)("button", { type: "button", className: "bt-soft bt-soft-sm", onClick: () => setEditing(agent) }, t("Edit")),
            (0, import_react47.createElement)("button", { type: "button", className: "bt-soft bt-soft-sm bt-danger", "aria-label": t("Remove"), onClick: () => run2(call("local-agent-remove", { id: agent.id })).then(() => load("local-agents")) }, (0, import_react47.createElement)(TrashIcon))
          )
        )),
        editing === "new" ? (0, import_react47.createElement)(AgentForm, { key: "new", close: () => setEditing(null), submit: (payload) => call("local-agent-add", payload).then(() => load("local-agents")) }) : null
      )
    )
  ];
}

