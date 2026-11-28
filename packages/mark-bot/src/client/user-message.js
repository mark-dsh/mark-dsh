// src/client/user-message.js
var import_react31 = require("react");
var ui = __toESM(require("@deepseek-ai/dsh-client-ui-primitives"), 1);
var canDrawUserMessages = () => typeof ui.projectUserText === "function";
function contentParts(content) {
  const texts2 = [];
  const attachments = [];
  const rest = [];
  for (const block of Array.isArray(content) ? content : []) {
    if (block?.type === "text" && typeof block.text === "string") texts2.push(block.text);
    else if ((block?.type === "image" || block?.type === "file") && block.attachment !== void 0) attachments.push(block);
    else rest.push(block);
  }
  return { text: texts2.join("\n"), attachments, rest };
}
function mentionableBots(roster, sessionId) {
  const room2 = roster.roomsById[sessionId];
  if (room2) return room2.members.map((id) => roster.byId[id]).filter(Boolean);
  return roster.byId[sessionId] ? roster.bots : [];
}
function userTextParts(text, bots, referenceLabels = []) {
  const parts = [];
  let cursor = 0;
  for (const span of mentionSpans(text, bots, { references: referenceLabels })) {
    if (!span.bot) continue;
    if (span.start > cursor) parts.push({ text: text.slice(cursor, span.start) });
    parts.push({ bot: span.bot, label: text.slice(span.start + 1, span.end) });
    cursor = span.end;
  }
  if (cursor < text.length) parts.push({ text: text.slice(cursor) });
  return parts;
}
function UserText({ text, bots, referenceLabels, skillNames, references, actions }) {
  return userTextParts(text, bots, referenceLabels).map((part, index) => part.bot ? (0, import_react31.createElement)(
    "button",
    { key: index, type: "button", className: "bt-umention", title: `@${part.bot.name}`, onClick: () => actions.openSession(part.bot.id) },
    (0, import_react31.createElement)(BotMark, { bot: part.bot, size: 16 }),
    part.label
  ) : (0, import_react31.createElement)(import_react31.Fragment, { key: index }, ui.projectUserText(part.text, referenceLabels, skillNames, "skill", references)));
}
function Attachments({ attachments, renderMessageImages }) {
  const compact2 = attachments.length > 1;
  return (0, import_react31.createElement)("div", { className: "bt-uattach" }, attachments.map((block, index) => {
    if (block.type === "image") {
      return renderMessageImages ? (0, import_react31.createElement)(import_react31.Fragment, { key: index }, renderMessageImages({ images: [{ attachment: block.attachment }], align: "end", compact: compact2 })) : null;
    }
    const file = block.attachment;
    const meta = [ui.fileExtension?.(file.name)?.toUpperCase().slice(0, 8), ui.fileSizeText?.(file.bytes)].filter(Boolean).join(" · ");
    return (0, import_react31.createElement)(
      "span",
      { key: index, className: "bt-ufile", title: file.name },
      ui.FileTypeIcon ? (0, import_react31.createElement)(ui.FileTypeIcon, { path: file.name, className: "bt-ufile-icon" }) : null,
      (0, import_react31.createElement)("span", { className: "bt-ufile-text" }, (0, import_react31.createElement)("span", { className: "bt-ufile-name" }, file.name), meta ? (0, import_react31.createElement)("span", { className: "bt-ufile-meta" }, meta) : null)
    );
  }));
}
function CopyButton({ text }) {
  const [copied, setCopied] = (0, import_react31.useState)(false);
  const copy2 = () => {
    void navigator.clipboard?.writeText(text).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1e3);
    });
  };
  return (0, import_react31.createElement)("button", { type: "button", className: "bt-tool", "aria-label": copied ? t("Copied") : t("Copy"), title: copied ? t("Copied") : t("Copy"), onClick: copy2 }, copied ? (0, import_react31.createElement)(CheckIcon) : (0, import_react31.createElement)(CopyIcon));
}
var clock3 = (time) => typeof time === "number" ? new Date(time).toLocaleTimeString(dateLocale(), { hour: "numeric", minute: "2-digit" }) : void 0;
var viaOf2 = (source) => typeof source?.rpcId === "string" && source.rpcId.startsWith("im:") ? source.rpcId.split(":")[1] : void 0;
var ViaTag = ({ via }) => (0, import_react31.createElement)("span", { className: "bt-uvia" }, t("via {platform}", { platform: t(imPlatform(via)?.name ?? via) }));
function UserMessageCell({ node, sessionId, useRoster, actions, renderMessageImages, openFile, openSkill }) {
  const roster = useRoster((value) => value);
  const data = node.data ?? {};
  const { text, attachments, rest } = contentParts(data.content);
  const referenceLabels = data.referenceLabels ?? [];
  const references = openFile && openSkill ? { openFile, openSkill } : void 0;
  const steering = node.kind === "steering";
  const sentAt = Number.isFinite(data.time) ? messageClock(data.time) : void 0;
  const via = viaOf2(data.source) ?? roster.imVia?.[sessionId]?.[data.seq];
  const { shown, folded, control } = useFold(text, { markdown: false });
  const body = (0, import_react31.createElement)(UserText, { text: shown, bots: mentionableBots(roster, sessionId), referenceLabels, skillNames: data.skillNames ?? [], references, actions });
  const row = (0, import_react31.useRef)(null);
  const [toolsOpen, setToolsOpen] = (0, import_react31.useState)(false);
  (0, import_react31.useEffect)(() => {
    if (!toolsOpen) return void 0;
    const onDown = (event) => {
      if (!row.current?.contains(event.target)) setToolsOpen(false);
    };
    window.addEventListener("mousedown", onDown);
    window.addEventListener("touchstart", onDown);
    return () => {
      window.removeEventListener("mousedown", onDown);
      window.removeEventListener("touchstart", onDown);
    };
  }, [toolsOpen]);
  const tapTools = (event) => {
    if (!noHover() || event.target instanceof Element && event.target.closest("a,button,input,textarea,select,pre,code,[role=button],[role=link]")) return;
    setToolsOpen((value) => !value);
  };
  return (0, import_react31.createElement)(
    "div",
    { ref: row, className: "bt-umsg", "data-steering": steering || void 0 },
    (0, import_react31.createElement)(
      "div",
      { className: "bt-ustack" },
      attachments.length > 0 ? (0, import_react31.createElement)(Attachments, { attachments, renderMessageImages }) : null,
      text !== "" || rest.length > 0 ? (0, import_react31.createElement)(
        "div",
        { className: "bt-ubody", title: clock3(data.time), "data-folded": folded || void 0, onClick: tapTools },
        control ? (0, import_react31.createElement)("div", { className: "bt-fold-body" }, body) : body,
        control,
        rest.map((block, index) => ui.JsonBlock ? (0, import_react31.createElement)(ui.JsonBlock, { key: index, label: t("Content"), payload: block }) : null)
      ) : null,
      referenceLabels.length > 0 ? (0, import_react31.createElement)("div", { className: "bt-urefs" }, t("Referenced {labels}", { labels: referenceLabels.join(t(", ")) })) : null,
      sentAt || via ? (0, import_react31.createElement)("div", { className: "bt-utime", title: clockLabel(data.time) }, ...via ? [(0, import_react31.createElement)(ViaTag, { key: "via", via })] : [], sentAt) : null
    ),
    text === "" ? null : (0, import_react31.createElement)("div", { className: "bt-utools", "data-open": toolsOpen || void 0 }, (0, import_react31.createElement)(CopyButton, { text }))
  );
}
var USER_MESSAGE_CSS = `
.bt-umsg{display:flex;flex-direction:row-reverse;align-items:center;justify-content:flex-start;gap:4px}
.bt-ustack{min-width:0;max-width:calc(var(--bt-msg-w) * 100%);display:flex;flex-direction:column;align-items:flex-end;gap:8px}
.bt-ubody{max-width:100%;box-sizing:border-box;background:var(--bt-user);color:var(--bt-user-ink);border-radius:18px;padding:7px 12px;font-size:var(--dsh-content-font-size,14px);line-height:calc(var(--dsh-content-font-size,14px) + 10px);white-space:pre-wrap;word-break:break-word;text-wrap:pretty;text-autospace:normal}
.bt-ubody a{color:inherit}
.bt-umention{display:inline-flex;align-items:center;gap:3px;vertical-align:-3px;max-width:100%;padding:0 1px;border:0;background:none;color:inherit;font:inherit;font-weight:600;line-height:inherit;cursor:pointer;border-radius:6px;white-space:nowrap}
.bt-umention:hover{text-decoration:underline;text-underline-offset:2px}
.bt-umention>:first-child{flex:none}
.bt-uattach{display:flex;flex-wrap:wrap;justify-content:flex-end;gap:8px;max-width:100%}
.bt-ufile{display:inline-flex;align-items:center;gap:10px;box-sizing:border-box;width:240px;min-height:64px;padding:8px 12px;border-radius:18px;border:.5px solid var(--bt-line-2);background:var(--bt-card)}
.bt-ufile-icon{flex:none;width:28px;height:28px}
.bt-ufile-text{display:flex;flex-direction:column;min-width:0}
.bt-ufile-name{font-size:14px;line-height:22px;font-weight:500;color:var(--bt-ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.bt-ufile-meta{font-size:12px;line-height:15px;color:var(--bt-ink-3);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.bt-urefs{font-size:13px;line-height:18px;color:var(--bt-ink-3)}
.bt-uvia{display:inline-block;margin-right:6px;padding:0 6px;border-radius:6px;background:var(--bt-hover);color:var(--bt-ink-3);font-size:11px;line-height:16px;vertical-align:1px}
.bt-utools{display:flex;flex:none;gap:2px;opacity:0;visibility:hidden;transition:opacity .12s ease,visibility .12s}
.bt-umsg:hover .bt-utools,.bt-umsg:focus-within .bt-utools{opacity:1;visibility:visible}
`;

