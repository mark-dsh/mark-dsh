// src/client/capability-settings.js
var import_react23 = require("react");
var blank = () => ({ name: "", kind: "mcp", description: "", transport: "stdio", command: "", argsText: "", envText: "{}", url: "", headersText: "{}", content: "", items: [] });
var parseMap = (text, label) => {
  let value;
  try {
    value = JSON.parse(text || "{}");
  } catch {
    throw new Error(t("{label} must be valid JSON.", { label }));
  }
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error(t("{label} must be a JSON object.", { label }));
  return value;
};
var statusText = (status) => !status ? void 0 : status.state === "ready" ? t("Ready") : status.state === "needs-approval" ? t("Needs approval") : status.state === "error" ? t("Could not connect: {error}", { error: status.error ?? "" }) : t("Connecting…");
function Field({ label, value, onChange, multiline = false, disabled = false, placeholder }) {
  return (0, import_react23.createElement)(
    "label",
    { className: "bt-set-row bt-bs-row bt-bs-stack" },
    (0, import_react23.createElement)("span", { className: "bt-set-copy" }, (0, import_react23.createElement)("span", { className: "bt-bs-label" }, t(label))),
    (0, import_react23.createElement)(multiline ? "textarea" : "input", {
      className: multiline ? "bt-input bt-input-area" : "bt-input",
      value,
      disabled,
      maxLength: label === "Name" ? 32 : void 0,
      placeholder,
      spellCheck: false,
      onChange: (event) => onChange(event.target.value)
    })
  );
}
function CapabilityForm({ draft, setDraft, items, actions, onClose }) {
  const [error, setError] = (0, import_react23.useState)("");
  const set = (key, value) => setDraft((previous) => ({ ...previous, [key]: value }));
  const submit = async (event) => {
    event.preventDefault();
    setError("");
    let payload;
    try {
      payload = { name: draft.name.trim(), kind: draft.kind, description: draft.description };
      if (draft.kind === "mcp" && draft.transport === "stdio") {
        payload.transport = "stdio";
        payload.command = draft.command;
        payload.args = draft.argsText.split("\n").filter((line) => line !== "");
        payload.env = parseMap(draft.envText, t("Environment"));
      } else if (draft.kind === "mcp") {
        payload.transport = "streamable-http";
        payload.url = draft.url;
        payload.headers = parseMap(draft.headersText, t("Headers"));
      } else if (draft.kind === "skill") payload.content = draft.content;
      else payload.items = draft.items;
    } catch (failure) {
      setError(failure?.message ?? String(failure));
      return;
    }
    try {
      await actions.saveCapability(payload);
      onClose();
    } catch (failure) {
      setError(failure?.message ?? String(failure));
    }
  };
  const available = items.filter((item) => item.name !== draft.name && ["mcp", "skill"].includes(item.kind));
  return (0, import_react23.createElement)(
    "form",
    { className: "bt-set-card bt-task-form", "data-tour-form": "add-capability", onSubmit: submit },
    (0, import_react23.createElement)(Field, { label: "Name", value: draft.name, disabled: draft.originalName !== void 0, onChange: (value) => set("name", value), placeholder: "my-tool" }),
    (0, import_react23.createElement)(
      "label",
      { className: "bt-set-row bt-bs-row" },
      (0, import_react23.createElement)("span", { className: "bt-set-copy" }, (0, import_react23.createElement)("span", { className: "bt-bs-label" }, t("Type"))),
      (0, import_react23.createElement)(
        "select",
        { className: "bt-select bt-task-bot", value: draft.kind, disabled: draft.originalName !== void 0, onChange: (event) => set("kind", event.target.value) },
        ["mcp", "skill", "pack"].map((kind) => (0, import_react23.createElement)("option", { key: kind, value: kind }, t(kind === "mcp" ? "MCP server" : kind === "skill" ? "Skill" : "Pack")))
      )
    ),
    (0, import_react23.createElement)(Field, { label: "Description", value: draft.description, onChange: (value) => set("description", value) }),
    draft.kind === "mcp" ? (0, import_react23.createElement)(
      "label",
      { className: "bt-set-row bt-bs-row" },
      (0, import_react23.createElement)("span", { className: "bt-set-copy" }, (0, import_react23.createElement)("span", { className: "bt-bs-label" }, t("Connection"))),
      (0, import_react23.createElement)(
        "select",
        { className: "bt-select bt-task-bot", value: draft.transport, onChange: (event) => set("transport", event.target.value) },
        (0, import_react23.createElement)("option", { value: "stdio" }, t("Local command")),
        (0, import_react23.createElement)("option", { value: "streamable-http" }, t("HTTP server"))
      )
    ) : null,
    draft.kind === "mcp" && draft.transport === "stdio" ? (0, import_react23.createElement)(
      import_react23.Fragment,
      null,
      (0, import_react23.createElement)(Field, { label: "Command", value: draft.command, onChange: (value) => set("command", value) }),
      (0, import_react23.createElement)(Field, { label: "Arguments (one per line)", value: draft.argsText, onChange: (value) => set("argsText", value), multiline: true }),
      (0, import_react23.createElement)(Field, { label: "Environment (JSON)", value: draft.envText, onChange: (value) => set("envText", value), multiline: true, placeholder: t('{"API_KEY": "$DSH_SECRET_MY_KEY"}') })
    ) : null,
    draft.kind === "mcp" && draft.transport === "streamable-http" ? (0, import_react23.createElement)(
      import_react23.Fragment,
      null,
      (0, import_react23.createElement)(Field, { label: "URL", value: draft.url, onChange: (value) => set("url", value) }),
      (0, import_react23.createElement)(Field, { label: "Headers (JSON)", value: draft.headersText, onChange: (value) => set("headersText", value), multiline: true, placeholder: t('{"API_KEY": "$DSH_SECRET_MY_KEY"}') })
    ) : null,
    draft.kind === "skill" ? (0, import_react23.createElement)(Field, { label: "Skill instructions", value: draft.content, onChange: (value) => set("content", value), multiline: true }) : null,
    draft.kind === "pack" ? (0, import_react23.createElement)(
      import_react23.Fragment,
      null,
      available.length === 0 ? (0, import_react23.createElement)("div", { className: "bt-set-row" }, (0, import_react23.createElement)("span", { className: "bt-set-hint" }, t("Save an MCP server or skill first."))) : available.map((item) => (0, import_react23.createElement)(
        "label",
        { key: item.name, className: "bt-set-row bt-bs-row" },
        (0, import_react23.createElement)("span", { className: "bt-set-copy" }, (0, import_react23.createElement)("span", { className: "bt-bs-label" }, item.name)),
        (0, import_react23.createElement)("input", { type: "checkbox", checked: draft.items.includes(item.name), onChange: (event) => set("items", event.target.checked ? [...draft.items, item.name] : draft.items.filter((name) => name !== item.name)) })
      ))
    ) : null,
    error ? (0, import_react23.createElement)("div", { className: "bt-set-row" }, (0, import_react23.createElement)("span", { className: "bt-danger bt-set-hint", role: "alert" }, error)) : null,
    (0, import_react23.createElement)(
      "div",
      { className: "bt-set-row bt-task-foot" },
      (0, import_react23.createElement)("button", { type: "button", className: "bt-soft bt-soft-sm", onClick: onClose }, t("Cancel")),
      (0, import_react23.createElement)("button", { type: "submit", className: "bt-send bt-soft-sm" }, draft.originalName ? t("Save changes") : t("Add capability"))
    )
  );
}
function CapabilityRow({ item, onEdit, onDelete, onApprove, confirming }) {
  const detail = item.kind === "pack" ? `${t("Pack")}: ${(item.items ?? []).join(", ") || t("No items")}` : item.kind === "mcp" ? item.transport === "stdio" ? t("Local command") : t("HTTP server") : t("Skill");
  const secondary = item.kind === "pack" ? [item.description, (item.items ?? []).join(", ") || t("No items")].filter(Boolean).join(" · ") : item.description || detail;
  return (0, import_react23.createElement)(
    "div",
    { className: "bt-connector" },
    (0, import_react23.createElement)(
      "div",
      { className: "bt-connector-head" },
      (0, import_react23.createElement)(
        "span",
        { className: "bt-connector-text" },
        (0, import_react23.createElement)("span", { className: "bt-connector-name" }, item.name),
        (0, import_react23.createElement)("span", { className: "bt-connector-status" }, secondary)
      ),
      (0, import_react23.createElement)(
        "span",
        { className: "bt-connector-actions" },
        item.kind === "mcp" && item.transport === "stdio" && !item.approved ? (0, import_react23.createElement)("button", { type: "button", className: "bt-soft bt-soft-sm", onClick: onApprove }, t("Allow")) : null,
        (0, import_react23.createElement)("button", { type: "button", className: "bt-soft bt-soft-sm", onClick: onEdit }, t("Edit")),
        (0, import_react23.createElement)("button", { type: "button", className: "bt-soft bt-soft-sm", onClick: onDelete }, confirming ? t("Click again to delete.") : t("Delete"))
      )
    )
  );
}
function CapabilitiesPage({ roster, actions, run: run2 }) {
  const items = [...roster.capabilities ?? []].sort((a, b) => a.name.localeCompare(b.name));
  const [draft, setDraft] = (0, import_react23.useState)(null);
  const [confirming, setConfirming] = (0, import_react23.useState)("");
  (0, import_react23.useEffect)(() => {
    if (!confirming) return void 0;
    const timer = setTimeout(() => setConfirming(""), 4e3);
    return () => clearTimeout(timer);
  }, [confirming]);
  const startNew = () => setDraft(blank());
  const edit = (item) => setDraft({
    ...blank(),
    ...item,
    originalName: item.name,
    argsText: (item.args ?? []).join("\n"),
    envText: JSON.stringify(item.env ?? {}, null, 2),
    headersText: JSON.stringify(item.headers ?? {}, null, 2),
    items: [...item.items ?? []]
  });
  const remove = (item) => {
    if (confirming !== item.name) {
      setConfirming(item.name);
      return;
    }
    setConfirming("");
    void run2(actions.deleteCapability(item.name));
  };
  return (0, import_react23.createElement)(
    "section",
    { className: "bt-set-section", "data-tour": "tour-cap-add" },
    (0, import_react23.createElement)("h3", null, t("Shared capabilities")),
    draft ? (0, import_react23.createElement)(CapabilityForm, { draft, setDraft, items, actions, onClose: () => setDraft(null) }) : (0, import_react23.createElement)(
      "div",
      { className: "bt-actions" },
      (0, import_react23.createElement)("button", { type: "button", className: "bt-soft bt-soft-sm", onClick: startNew }, t("Add capability"))
    ),
    (0, import_react23.createElement)(
      "div",
      { className: "bt-set-card bt-connectors-card" },
      items.length === 0 ? (0, import_react23.createElement)("div", { className: "bt-set-row" }, (0, import_react23.createElement)("span", { className: "bt-set-hint" }, t("No capabilities saved"))) : items.map((item) => (0, import_react23.createElement)(CapabilityRow, {
        key: item.name,
        item,
        confirming: confirming === item.name,
        onEdit: () => edit(item),
        onDelete: () => remove(item),
        onApprove: () => void run2(actions.approveCapability(item.name))
      }))
    )
  );
}
function BotCapabilitiesCard({ bot, roster, actions, run: run2, Card: Card3, SwitchRow: SwitchRow2 }) {
  const items = [...roster.capabilities ?? []].sort((a, b) => Number(b.kind === "pack") - Number(a.kind === "pack") || a.name.localeCompare(b.name));
  const attached = new Set(bot.capabilities ?? []);
  const statuses = roster.capabilityStatuses?.[bot.id] ?? {};
  if (items.length === 0) return null;
  return (0, import_react23.createElement)(
    Card3,
    { title: t("Capabilities") },
    items.map((item) => (0, import_react23.createElement)(SwitchRow2, {
      key: item.name,
      label: item.name,
      hint: attached.has(item.name) ? statusText(statuses[item.name]) : void 0,
      on: attached.has(item.name),
      onChange: (enabled) => void run2(actions.setBotCapability(bot.id, item.name, enabled))
    }))
  );
}

