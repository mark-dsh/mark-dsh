// src/client/feedback.js
var import_react44 = require("react");
var FeedbackIcon = () => (0, import_react44.createElement)(
  "svg",
  { width: 15, height: 15, viewBox: "0 0 20 20", fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true },
  (0, import_react44.createElement)("path", { d: "M4 4.5h12a1 1 0 0 1 1 1v7a1 1 0 0 1-1 1H9l-3.5 3v-3H4a1 1 0 0 1-1-1v-7a1 1 0 0 1 1-1z" }),
  (0, import_react44.createElement)("path", { d: "M10 7v2.6M10 11.4h.01" })
);
function download(name, text) {
  const url = URL.createObjectURL(new Blob([text], { type: "text/plain;charset=utf-8" }));
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = name;
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(url), 1e3);
}
var copy = (text) => navigator.clipboard === void 0 ? Promise.resolve(false) : navigator.clipboard.writeText(text).then(() => true, () => false);
function whenText(time) {
  const date = new Date(time);
  const today = (/* @__PURE__ */ new Date()).toDateString() === date.toDateString();
  const clock4 = date.toLocaleTimeString(dateLocale(), { hour: "2-digit", minute: "2-digit" });
  return today ? clock4 : `${date.toLocaleDateString(dateLocale(), { month: "short", day: "numeric" })} ${clock4}`;
}
function entrySummary(entry) {
  if (entry.source === "turn") return failureLabel(entry.code, entry.text);
  return entry.text;
}
var SOURCES = { turn: "Model call", host: "马克", api: "马克", browser: "This window" };
function FeedbackPage({ actions, run: run2, Section: Section2, Row: Row4 }) {
  const [report, setReport] = (0, import_react44.useState)(null);
  const [preview, setPreview] = (0, import_react44.useState)(false);
  const [note, setNote] = (0, import_react44.useState)("");
  const fetchReport = () => actions.diagnostics({ client: clientFacts(), clientErrors: clientErrors() }).then((next) => {
    setReport(next);
    return next;
  });
  const load = () => fetchReport().then(() => void 0);
  (0, import_react44.useEffect)(() => {
    void run2(load());
  }, []);
  const copyReport = () => run2(fetchReport().then(async (next) => {
    const copied = await copy(next.markdown);
    setNote(copied ? t("Copied the diagnostics.") : t("Could not copy. Select the text below and copy it."));
    if (!copied) setPreview(true);
  }));
  const downloadLog = () => run2(actions.diagnosticsLog().then((text) => {
    download("mark-bot-diagnostics.log", text || "No entries.\n");
    setNote(t("Downloaded the log. Keys, tokens, and your home folder are hidden in it."));
  }));
  const clearLog = () => run2(actions.diagnosticsClear().then(clearClientErrors).then(load).then(() => setNote(t("Cleared the error log."))));
  const browserErrors = clientErrors().map((entry) => ({ ...entry, source: "browser" }));
  const entries2 = [...report?.entries ?? [], ...browserErrors].sort((a, b) => new Date(b.time) - new Date(a.time));
  const total = (report?.total ?? 0) + browserErrors.length;
  const shown = entries2.slice(0, 8);
  return [
    (0, import_react44.createElement)(
      Section2,
      { key: "report", title: t("Report a problem") },
      (0, import_react44.createElement)(
        Row4,
        { label: t("Diagnostics"), hint: t("Versions, system, models, and the latest errors. Saved keys, tokens, and your home folder are hidden.") },
        (0, import_react44.createElement)("button", { type: "button", className: "bt-soft bt-soft-sm", onClick: () => setPreview(!preview), "aria-expanded": preview }, preview ? t("Hide") : t("Show")),
        (0, import_react44.createElement)("button", { type: "button", className: "bt-soft bt-soft-sm", onClick: copyReport }, t("Copy"))
      ),
      preview ? (0, import_react44.createElement)("div", { className: "bt-set-row bt-fb-preview" }, (0, import_react44.createElement)("pre", { tabIndex: 0, "aria-label": t("Diagnostics") }, report?.markdown || t("Loading…"))) : null
    ),
    note ? (0, import_react44.createElement)("div", { key: "note", className: "bt-note bt-fb-note", role: "status" }, note) : null,
    (0, import_react44.createElement)(
      Section2,
      { key: "errors", title: report ? t("Recent errors · {count}", { count: total }) : t("Recent errors") },
      shown.length === 0 ? (0, import_react44.createElement)(Row4, { label: t("No errors recorded."), hint: t("Failed model calls and 马克 problems show here, newest first.") }) : shown.map((entry, index) => (0, import_react44.createElement)(
        "div",
        { key: `${entry.time}-${index}`, className: "bt-set-row bt-fb-entry", title: entry.text },
        (0, import_react44.createElement)("span", { className: "bt-fb-dot", "data-level": entry.level, "aria-hidden": true }),
        (0, import_react44.createElement)(
          "div",
          { className: "bt-set-copy" },
          (0, import_react44.createElement)("span", { className: "bt-fb-text" }, entrySummary(entry)),
          (0, import_react44.createElement)("span", { className: "bt-set-hint" }, [whenText(entry.time), entry.bot, entry.where, t(SOURCES[entry.source] ?? "马克")].filter(Boolean).join(" · "))
        ),
        entry.code ? (0, import_react44.createElement)("span", { className: "bt-tag bt-fb-code" }, entry.status ? `${entry.code} ${entry.status}` : entry.code) : null
      )),
      (0, import_react44.createElement)(
        Row4,
        { label: t("Error log"), hint: t("Kept on this computer across restarts, up to about 1 MB.") },
        (0, import_react44.createElement)("button", { type: "button", className: "bt-soft bt-soft-sm", onClick: downloadLog }, t("Download")),
        (0, import_react44.createElement)("button", { type: "button", className: "bt-soft bt-soft-sm", onClick: clearLog, disabled: !report || total === 0 }, t("Clear"))
      )
    )
  ];
}
var TOAST_MS = 6e3;
function ErrorToast({ useUi, actions }) {
  const toast = useUi((state) => state.toast);
  const [leaving, setLeaving] = (0, import_react44.useState)(false);
  (0, import_react44.useEffect)(() => {
    if (!toast) return void 0;
    setLeaving(false);
    const fade = setTimeout(() => setLeaving(true), TOAST_MS);
    const gone = setTimeout(() => actions.dismissToast(toast.token), TOAST_MS + 200);
    return () => {
      clearTimeout(fade);
      clearTimeout(gone);
    };
  }, [toast?.token]);
  if (!toast) return null;
  return (0, import_react44.createElement)(
    "div",
    { className: "bt-toast", role: "alert", "data-leaving": leaving || void 0 },
    (0, import_react44.createElement)("span", { className: "bt-toast-text" }, toast.text),
    (0, import_react44.createElement)("button", { type: "button", className: "bt-toast-link", onClick: () => {
      actions.dismissToast(toast.token);
      actions.openSettings("feedback");
    } }, t("Details")),
    (0, import_react44.createElement)("button", { type: "button", className: "bt-icon-btn bt-toast-close", "aria-label": t("Dismiss"), onClick: () => actions.dismissToast(toast.token) }, (0, import_react44.createElement)(CloseIcon))
  );
}
var FEEDBACK_CSS = `
.bt-fb-entry:hover,.bt-fb-preview:hover{background:none}
.bt-fb-preview{cursor:default;padding:0}
.bt-fb-preview pre{margin:0;width:100%;max-height:240px;overflow:auto;padding:10px 12px;box-sizing:border-box;font:11px/16px ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;color:var(--bt-ink-2);white-space:pre-wrap;word-break:break-word;outline:none}
.bt-fb-primary{height:28px;border-radius:999px;border:0;background:var(--bt-accent);color:var(--bt-accent-ink,#fff);padding:0 14px;font-size:12px;cursor:pointer;transition:filter .12s ease;flex:none;white-space:nowrap}
.bt-fb-primary:hover{filter:brightness(1.08)}
.bt-fb-primary:active{filter:brightness(.94)}
.bt-fb-note{margin:-8px 4px 0}
.bt-fb-entry{cursor:default;align-items:flex-start}
.bt-fb-dot{flex:none;width:6px;height:6px;border-radius:50%;margin-top:6px;background:var(--bt-danger,#e02135)}
.bt-fb-dot[data-level=warn]{background:#e3a008}
.bt-fb-text{overflow:hidden;text-overflow:ellipsis;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;word-break:break-word}
.bt-fb-code{flex:none;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:11px}
.bt-event-error{color:var(--bt-danger,#e02135)}
.bt-toast{position:fixed;left:50%;bottom:28px;z-index:1000;display:flex;align-items:center;gap:8px;max-width:min(560px,calc(100vw - 32px));padding:8px 8px 8px 14px;border-radius:12px;background:var(--bt-card,#fff);color:var(--bt-ink,#141414);border:1px solid var(--bt-line-2,rgba(0,0,0,.15));box-shadow:0 8px 28px rgba(0,0,0,.14);font-size:13px;line-height:18px;transform:translateX(-50%);animation:bt-toast-in ${SPRING_SHAPE.duration}ms ${SPRING_SHAPE.easing},bt-veil-in .2s ease-out}
.bt-toast{bottom:calc(28px + env(safe-area-inset-bottom,0px))}
.bt-toast[data-leaving]{opacity:0;transform:translate(-50%,6px) scale(.98);filter:blur(3px);transition:opacity .18s ease-in,transform .18s ease-in,filter .18s ease-in}
.bt-toast-text{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical}
.bt-toast-text::before{content:'';display:inline-block;width:6px;height:6px;border-radius:50%;background:var(--bt-danger,#e02135);margin:0 8px 1px 0}
.bt-toast-link{flex:none;border:0;background:none;color:var(--bt-ink-2);font:inherit;font-size:12px;cursor:pointer;padding:4px 6px;border-radius:6px}
.bt-toast-link:hover{background:var(--bt-hover);color:var(--bt-ink)}
.bt-toast-close{flex:none}
@keyframes bt-toast-in{from{transform:translate(-50%,16px) scale(.94)}}
@media (prefers-reduced-motion:reduce){.bt-toast{animation:none}.bt-toast[data-leaving]{transition:none}}
`;

