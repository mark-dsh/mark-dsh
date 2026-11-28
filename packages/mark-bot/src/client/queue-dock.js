// src/client/queue-dock.js
var import_react65 = require("react");
var OWN_QUEUE_KINDS = /* @__PURE__ */ new Set(["user", "schedule", "user-question-reply"]);
var EMPTY_QUEUE = [];
var QUEUE_TEXT_FACTS = { collapseWhitespace: true, trimWhitespace: true };
var textOf = (content) => content.every((block) => block.type === "text") ? content.map((block) => block.text).join("") : null;
function queueAttachments(content) {
  const attachments = [];
  for (const block of content) {
    if (block.type === "image" || block.type === "file") {
      if (block.attachment !== void 0) attachments.push({ type: block.type, attachment: block.attachment });
    }
  }
  return attachments;
}
var fileSizeText2 = (bytes) => typeof bytes !== "number" || !Number.isFinite(bytes) ? "" : bytes < 1024 ? `${bytes} B` : bytes < 1048576 ? `${(bytes / 1024).toFixed(1)} KB` : `${(bytes / 1048576).toFixed(1)} MB`;
function QueueFile({ attachment, label }) {
  const size = fileSizeText2(attachment.bytes);
  return (0, import_react65.createElement)(
    "span",
    { className: "bt-queue-file", "aria-label": label, title: attachment.name },
    (0, import_react65.createElement)("span", { className: "bt-queue-fileicon", "aria-hidden": true }, (0, import_react65.createElement)(PaperclipIcon)),
    (0, import_react65.createElement)("span", { className: "bt-queue-filename" }, attachment.name),
    size !== "" ? (0, import_react65.createElement)("span", { className: "bt-queue-filesize" }, size) : null
  );
}
function QueueThumb({ attachment, loadImage, label }) {
  const [url, setUrl] = (0, import_react65.useState)(null);
  (0, import_react65.useEffect)(() => {
    let alive = true;
    loadImage(attachment).then((resolved) => {
      if (alive) setUrl(resolved);
    }, () => {
    });
    return () => {
      alive = false;
    };
  }, [attachment, loadImage]);
  return url === null ? (0, import_react65.createElement)("span", { className: "bt-queue-thumb", "aria-hidden": true }) : (0, import_react65.createElement)("img", { className: "bt-queue-thumb", src: url, alt: label });
}
function Preview({ text, renderFactorySlot }) {
  const rendered = renderFactorySlot?.("conversation.user.text", { text, facts: QUEUE_TEXT_FACTS, interactive: false, ellipsis: true });
  return (0, import_react65.createElement)("span", { className: "bt-queue-preview" }, rendered ?? text);
}
function EditField({ text, onChange, onSave, onCancel }) {
  const field = (0, import_react65.useRef)(null);
  (0, import_react65.useEffect)(() => {
    const node = field.current;
    if (node === null) return;
    node.focus();
    node.style.height = "auto";
    node.style.height = `${node.scrollHeight}px`;
  }, [text]);
  return (0, import_react65.createElement)("textarea", {
    ref: field,
    className: "bt-queue-edit",
    value: text,
    rows: 1,
    "aria-label": t("Edit queued message"),
    onChange: (event) => onChange(event.target.value),
    onKeyDown: (event) => {
      if (event.key === "Escape") {
        event.stopPropagation();
        onCancel();
      } else if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
        event.preventDefault();
        onSave();
      }
    }
  });
}
function RowButton({ label, title, disabled, onClick, children }) {
  return (0, import_react65.createElement)("button", { type: "button", className: "bt-queue-action", "aria-label": label, title: title ?? label, disabled, onClick }, children);
}
function QueueDock({ useSession, useProjection, updateQueue, loadImage, renderFactorySlot, actions }) {
  const inbox = useProjection?.("inbox");
  const pendingSubmissions = useSession?.((s) => s.pendingSubmissions) ?? EMPTY_QUEUE;
  const queue = (0, import_react65.useMemo)(() => {
    const rows2 = (inbox?.["next-turn"] ?? EMPTY_QUEUE).filter((row) => OWN_QUEUE_KINDS.has(row.source?.kind));
    const inChat = new Set(pendingSubmissions.filter((item) => item.placement === "transcript").map((item) => item.requestId));
    return inChat.size === 0 ? rows2 : rows2.filter(({ source }) => source === null || typeof source !== "object" || !("rpcId" in source) || !inChat.has(source.rpcId));
  }, [inbox, pendingSubmissions]);
  const pendingQueue = (0, import_react65.useMemo)(() => {
    const admitted = new Set(queue.flatMap(({ source }) => source !== null && typeof source === "object" && "rpcId" in source ? [source.rpcId] : []));
    return pendingSubmissions.filter((submission) => submission.placement === "queued" && !admitted.has(submission.requestId));
  }, [pendingSubmissions, queue]);
  const rowCount = queue.length + pendingQueue.length;
  const running = useSession?.((s) => s.running) === true;
  const queueMutable = useSession?.((s) => s.subagent === null || s.subagent === void 0 || s.subagent.address?.mode === "continuable") ?? true;
  const [editing, setEditing] = (0, import_react65.useState)(null);
  const [busy, setBusy] = (0, import_react65.useState)(null);
  const [collapsed, setCollapsed] = (0, import_react65.useState)(true);
  const listId = (0, import_react65.useId)();
  (0, import_react65.useEffect)(() => {
    if (rowCount === 0 && !collapsed) setCollapsed(true);
    if (editing !== null && (!queueMutable || !queue.some((row) => row.id === editing.id))) setEditing(null);
  }, [collapsed, editing, queue, queueMutable, rowCount]);
  if (rowCount === 0) return null;
  const interactionActive = queueMutable && (editing !== null || busy !== null);
  const expanded = !collapsed || interactionActive;
  const listVisible = rowCount === 1 || expanded;
  const applyAction = async (itemId, action, failure) => {
    setBusy(itemId);
    try {
      const result = await updateQueue(itemId, action);
      if (result && result.ok === false && result.error?.code !== "session/queue-item-not-found" && result.error?.code !== "session/steer-unavailable") {
        actions.reportError(new Error(failure), "queue");
        return false;
      }
      return true;
    } catch {
      actions.reportError(new Error(failure), "queue");
      return false;
    } finally {
      setBusy((current) => current === itemId ? null : current);
    }
  };
  const saveEdit = async () => {
    if (editing === null || editing.text.trim() === "") return;
    if (await applyAction(editing.id, { kind: "edit", content: [{ type: "text", text: editing.text }] }, t("Couldn’t edit the queued message — it may have started already."))) setEditing(null);
  };
  return (0, import_react65.createElement)(
    "div",
    { className: "bt-queue-dock", "data-queue-dock": "" },
    (0, import_react65.createElement)(
      "div",
      { className: "bt-queue-panel" },
      rowCount > 1 && (0, import_react65.createElement)(
        "button",
        { type: "button", className: "bt-queue-head", "aria-controls": listId, "aria-expanded": expanded, disabled: interactionActive, onClick: () => setCollapsed((value) => !value) },
        (0, import_react65.createElement)("span", { className: "bt-queue-lead", "aria-hidden": true }, (0, import_react65.createElement)(QueueIcon)),
        (0, import_react65.createElement)("span", { className: "bt-queue-count" }, t("{n} queued messages", { n: rowCount })),
        !listVisible && pendingQueue.length > 0 && (0, import_react65.createElement)("span", { className: "bt-queue-status", role: "status" }, t("Sending…")),
        (0, import_react65.createElement)("span", { className: "bt-queue-chev", "aria-hidden": true }, expanded ? (0, import_react65.createElement)(ChevronDownIcon) : (0, import_react65.createElement)(ChevronUpIcon))
      ),
      (0, import_react65.createElement)(
        "ul",
        { id: listId, className: "bt-queue-list", hidden: !listVisible },
        listVisible && queue.map((row) => {
          const attachments = queueAttachments(row.content);
          const text = textOf(row.content);
          return (0, import_react65.createElement)(
            "li",
            { key: row.id, className: "bt-queue-row" },
            rowCount === 1 && (0, import_react65.createElement)("span", { className: "bt-queue-lead", "aria-hidden": true }, (0, import_react65.createElement)(QueueIcon)),
            editing?.id === row.id ? (0, import_react65.createElement)(EditField, { text: editing.text, onChange: (text2) => setEditing({ id: row.id, text: text2 }), onSave: saveEdit, onCancel: () => setEditing(null) }) : (0, import_react65.createElement)(
              import_react65.Fragment,
              null,
              attachments.length > 0 && (0, import_react65.createElement)(
                "span",
                { className: "bt-queue-attachments" },
                attachments.map((item, index) => item.type === "image" ? (0, import_react65.createElement)(QueueThumb, { key: `${item.attachment.attachmentId}:${index}`, attachment: item.attachment, loadImage, label: t("Queued image") }) : (0, import_react65.createElement)(QueueFile, { key: `${item.attachment.attachmentId}:${item.attachment.name}:${index}`, attachment: item.attachment, label: t("Queued file {name}", { name: item.attachment.name }) }))
              ),
              (0, import_react65.createElement)(Preview, { text: row.content.filter((block) => block.type === "text").map((block) => block.text).join(""), renderFactorySlot })
            ),
            queueMutable && (0, import_react65.createElement)(
              "div",
              { className: "bt-queue-actions" },
              editing?.id === row.id ? (0, import_react65.createElement)(
                import_react65.Fragment,
                null,
                (0, import_react65.createElement)(RowButton, { label: t("Save queued message"), disabled: busy !== null || editing.text.trim() === "", onClick: saveEdit }, (0, import_react65.createElement)(CheckIcon)),
                (0, import_react65.createElement)(RowButton, { label: t("Cancel editing"), disabled: busy !== null, onClick: () => setEditing(null) }, (0, import_react65.createElement)(CloseIcon))
              ) : (0, import_react65.createElement)(
                import_react65.Fragment,
                null,
                (0, import_react65.createElement)(RowButton, { label: t("Edit queued message"), title: text === null ? t("Contains non-text content, so editing is not supported yet") : void 0, disabled: busy !== null || text === null, onClick: () => {
                  if (text !== null) setEditing({ id: row.id, text });
                } }, (0, import_react65.createElement)(PencilIcon)),
                (0, import_react65.createElement)(RowButton, { label: t("Delete queued message"), disabled: busy !== null, onClick: () => applyAction(row.id, { kind: "remove" }, t("Couldn’t delete the queued message — it may have started already.")) }, (0, import_react65.createElement)(TrashIcon)),
                (0, import_react65.createElement)(RowButton, { label: t("Steer queued message"), title: running ? void 0 : t("Only while a turn is running"), disabled: busy !== null || !running, onClick: () => applyAction(row.id, { kind: "steer" }, t("Couldn’t steer the queued message. Try again.")) }, (0, import_react65.createElement)(ArrowUpIcon))
              )
            )
          );
        }),
        listVisible && pendingQueue.map((submission) => (0, import_react65.createElement)(
          "li",
          { key: submission.requestId, className: "bt-queue-row bt-queue-pending" },
          rowCount === 1 && (0, import_react65.createElement)("span", { className: "bt-queue-lead", "aria-hidden": true }, (0, import_react65.createElement)(QueueIcon)),
          submission.attachments.length > 0 && (0, import_react65.createElement)(
            "span",
            { className: "bt-queue-attachments" },
            submission.attachments.map((attachment, index) => attachment.type === "image" ? (0, import_react65.createElement)("img", { key: `${attachment.value.previewUrl}:${index}`, className: "bt-queue-thumb", src: attachment.value.previewUrl, alt: t("Queued image") }) : (0, import_react65.createElement)(QueueFile, { key: `${attachment.value.attachmentId}:${attachment.value.name}:${index}`, attachment: attachment.value, label: t("Queued file {name}", { name: attachment.value.name }) }))
          ),
          (0, import_react65.createElement)(Preview, { text: submission.text, renderFactorySlot }),
          (0, import_react65.createElement)("span", { className: "bt-queue-status", role: "status" }, t("Sending…")),
          queueMutable && (0, import_react65.createElement)(
            "div",
            { className: "bt-queue-actions" },
            (0, import_react65.createElement)(RowButton, { label: t("Edit queued message"), title: t("Sending…"), disabled: true }, (0, import_react65.createElement)(PencilIcon)),
            (0, import_react65.createElement)(RowButton, { label: t("Delete queued message"), title: t("Sending…"), disabled: true }, (0, import_react65.createElement)(TrashIcon)),
            (0, import_react65.createElement)(RowButton, { label: t("Steer queued message"), title: t("Sending…"), disabled: true }, (0, import_react65.createElement)(ArrowUpIcon))
          )
        ))
      )
    )
  );
}
var QUEUE_CSS = `
.bt-queue-dock{box-sizing:border-box;width:calc(100% - var(--dsh-composer-side-clearance,0px) - var(--dsh-composer-side-clearance,0px) - var(--dsh-composer-dock-inset,0px) - var(--dsh-composer-dock-inset,0px));max-width:calc(var(--dsh-composer-card-max-width,748px) - var(--dsh-composer-dock-inset,0px) - var(--dsh-composer-dock-inset,0px));margin:0 auto calc(0px - var(--dsh-composer-stack-gap,8px) - 3px);padding:0 var(--dsh-composer-dock-inset,0px);flex:none}
.bt-queue-panel{position:relative;isolation:isolate;width:100%;padding:2px 0;border-radius:var(--dsw-radius-lg,14px) var(--dsw-radius-lg,14px) 0 0;overflow:hidden}
.bt-queue-panel:before{z-index:-1;border-radius:inherit;background:var(--dsw-specific-menu,var(--bt-main));backdrop-filter:var(--dsw-menu-backdrop-filter,none);content:"";pointer-events:none;position:absolute;inset:0}
.bt-queue-panel:after{border:.5px solid var(--bt-line-2);border-bottom:none;border-radius:inherit;content:"";pointer-events:none;position:absolute;inset:0}
.bt-queue-head{box-sizing:border-box;width:100%;height:36px;border:0;border-radius:var(--dsw-radius-md,10px);background:none;color:var(--bt-ink);text-align:left;font:inherit;cursor:pointer;display:flex;align-items:center;gap:10px;padding:4px 12px}
.bt-queue-head:focus-visible{outline:2px solid var(--bt-accent);outline-offset:-2px}
.bt-queue-head:disabled{cursor:default}
.bt-queue-lead{color:var(--bt-ink-3);flex:none;display:grid;place-items:center}
.bt-queue-count{min-width:0;flex:auto;font-size:13px;font-weight:500;line-height:24px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.bt-queue-chev{width:14px;height:14px;color:var(--bt-ink-3);flex:none;display:grid;place-items:center}
.bt-queue-list{max-height:180px;margin:0;padding:0;list-style:none;overflow-y:auto}
.bt-queue-row{box-sizing:border-box;min-height:36px;width:100%;border-radius:var(--dsw-radius-md,10px);display:flex;align-items:center;gap:10px;padding:4px 5px 4px 12px}
.bt-queue-row+.bt-queue-row{box-shadow:inset 0 1px 0 var(--bt-line)}
.bt-queue-attachments{flex:none;min-width:0;max-width:55%;display:flex;gap:4px;overflow:hidden}
.bt-queue-pending .bt-queue-attachments{flex-shrink:1}
.bt-queue-file{box-sizing:border-box;height:24px;min-width:74px;flex:0 180px;border:.5px solid var(--bt-line);border-radius:var(--dsw-radius-sm,6px);background:var(--bt-main);display:inline-flex;align-items:center;gap:4px;padding:0 6px;overflow:hidden}
.bt-queue-fileicon{flex:none;width:16px;height:16px;color:var(--bt-ink-3);display:inline-flex}
.bt-queue-filename{min-width:0;flex:auto;font-size:13px;line-height:18px;color:var(--bt-ink-2);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.bt-queue-filesize{flex:none;font-size:10px;color:var(--bt-ink-3);white-space:nowrap}
.bt-queue-thumb{width:24px;height:24px;border:.5px solid var(--bt-line);border-radius:var(--dsw-radius-xs,4px);background:var(--bt-main);object-fit:cover}
.bt-queue-preview{min-width:0;flex:auto;font-size:13px;color:var(--bt-ink-2);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.bt-queue-edit{min-width:0;flex:auto;box-sizing:border-box;border:0;outline:none;resize:none;background:none;color:var(--bt-ink);font:inherit;font-size:13px;line-height:20px;max-height:120px;padding:4px 0}
.bt-queue-actions{flex:none;display:flex;align-items:center;gap:10px}
.bt-queue-status{flex:none;font-size:13px;color:var(--bt-ink-3);white-space:nowrap}
.bt-queue-action{width:28px;height:28px;border:0;border-radius:999px;background:none;color:var(--bt-ink-3);cursor:pointer;display:grid;place-items:center;padding:0}
.bt-queue-action:hover:not(:disabled){background:var(--bt-hover);color:var(--bt-ink-2)}
.bt-queue-action:focus-visible{outline:2px solid var(--bt-accent);outline-offset:-2px}
.bt-queue-action:disabled{cursor:default;opacity:.45}
`;

