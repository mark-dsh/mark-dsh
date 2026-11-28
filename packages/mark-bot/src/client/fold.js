// src/client/fold.js
var import_react29 = require("react");
var FOLD_AT = { chars: 1500, lines: 25 };
var FOLD_HUGE = { chars: 2e4, lines: Infinity };
var ALWAYS = { chars: -1, lines: 0 };
var PREVIEW_LINES = 10;
var PREVIEW_CHARS = 600;
var FENCE = /^ {0,3}(`{3,}|~{3,})/;
var CLOSE = /^ {0,3}(`{3,}|~{3,})\s*$/;
var closes = (line, open) => {
  const marker = CLOSE.exec(line)?.[1];
  return marker !== void 0 && marker[0] === open[0] && marker.length >= open.length;
};
function cutAt(text, end) {
  const code = text.charCodeAt(end - 1);
  return text.slice(0, code >= 55296 && code <= 56319 ? end - 1 : end);
}
function moreLines(text, max) {
  let lines = 1;
  for (let at = text.indexOf("\n"); at !== -1; at = text.indexOf("\n", at + 1)) {
    if (++lines > max) return true;
  }
  return false;
}
function openedFence(lines) {
  let open = null;
  let openLine = -1;
  for (let i = 0; i < lines.length; i += 1) {
    const marker = FENCE.exec(lines[i])?.[1];
    if (marker === void 0) continue;
    if (open === null) {
      open = marker;
      openLine = i;
    } else if (closes(lines[i], open)) open = null;
  }
  return open === null ? null : { marker: open, line: openLine };
}
function blockCode(body, fenceLine, open) {
  const lines = body.split("\n");
  const indent = /^ */.exec(lines[fenceLine])[0].length;
  const code = [];
  for (let i = fenceLine + 1; i < lines.length; i += 1) {
    if (closes(lines[i], open)) break;
    code.push(lines[i].replace(new RegExp(`^ {0,${indent}}`), ""));
  }
  return code.join("\n");
}
function foldView(text, limit = FOLD_AT, markdown = true) {
  if (text.length <= limit.chars && !moreLines(text, limit.lines)) return null;
  const body = text.replace(/^(\s*\n)+/, "");
  if (body.trim() === "") return null;
  let head = body.split("\n", PREVIEW_LINES).join("\n");
  if (head.length > PREVIEW_CHARS) {
    const cut = head.lastIndexOf("\n", PREVIEW_CHARS);
    head = cutAt(head, cut > 0 ? cut : PREVIEW_CHARS);
  }
  if (head.trim() === "") head = cutAt(body, PREVIEW_CHARS);
  if (!markdown) return { head };
  let opened = openedFence(head.split("\n"));
  if (opened !== null && head.split("\n").slice(opened.line + 1).join("").trim() === "") {
    head = cutAt(body, PREVIEW_CHARS);
    opened = openedFence(head.split("\n"));
  }
  if (opened === null) return { head };
  const lines = head.split("\n");
  lines[opened.line] = opened.marker;
  return {
    head: `${lines.join("\n")}
${opened.marker}`,
    // The markdown before the block and the part of the block the preview
    // keeps: the half block is drawn outside the host's Markdown, whose own
    // copy control would hold only the part shown.
    prose: lines.slice(0, opened.line).join("\n"),
    codeHead: lines.slice(opened.line + 1).join("\n"),
    code: blockCode(body, opened.line, opened.marker)
  };
}
function foldPreview(text, limit = FOLD_AT, markdown = true) {
  return foldView(text, limit, markdown)?.head ?? null;
}
var stripLongNote = (text) => text.replace(/^\[A long message: \d+ characters\.[^\]\n]*\]\n/, "");
function useFold(text, { limit = FOLD_AT, whole, live = false, markdown = true } = {}) {
  const [open, setOpen] = (0, import_react29.useState)(false);
  const [read, setRead] = (0, import_react29.useState)();
  const cut = whole !== void 0 && whole.length > text.length;
  const view = (0, import_react29.useMemo)(() => live ? null : foldView(text, cut ? ALWAYS : limit, markdown), [text, live, limit, markdown, cut]);
  if (view === null) return { shown: text, control: null };
  const readWhole = async () => {
    if (typeof read?.text === "string") return read;
    setRead("loading");
    const value = await Promise.resolve().then(() => whole.load?.()).catch(() => void 0) ?? { whole: false };
    setRead(value);
    return value;
  };
  const code = view.code === void 0 ? void 0 : !cut ? view.code : async () => {
    const loaded2 = await readWhole();
    const full2 = loaded2.whole === true ? foldView(loaded2.text, ALWAYS, markdown)?.code : void 0;
    if (full2 === void 0) throw new Error("Could not read the whole code block");
    return full2;
  };
  const shown = code === void 0 ? view.head : view.prose;
  const count = (cut ? whole.length : text.length).toLocaleString();
  if (!open) {
    const show2 = async () => {
      setOpen(true);
      if (cut) await readWhole();
    };
    return { shown, folded: true, code, codeHead: view.codeHead, control: (0, import_react29.createElement)("span", { className: "bt-fold" }, (0, import_react29.createElement)("button", { type: "button", className: "bt-more", onClick: show2 }, t("Show all · {count} characters", { count }))) };
  }
  const loaded = typeof read?.text === "string" ? read : void 0;
  const note = !cut || read === void 0 || read === "loading" || loaded?.whole ? null : loaded !== void 0 && loaded.text.length > text.length ? t("Showing the first {count} characters", { count: loaded.text.length.toLocaleString() }) : t("Only the start of this message is kept here");
  return {
    shown: loaded?.text ?? text,
    control: (0, import_react29.createElement)(
      "span",
      { className: "bt-fold" },
      note ? (0, import_react29.createElement)("span", { className: "bt-fold-note" }, note) : null,
      (0, import_react29.createElement)("button", { type: "button", className: "bt-more", onClick: () => setOpen(false) }, t("Show less"))
    )
  };
}

