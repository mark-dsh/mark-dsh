// src/client/folder-menu.js
var import_react21 = require("react");
var import_react_dom2 = require("react-dom");
var folderName = (path2) => String(path2).replace(/[\\/]+$/, "").split(/[\\/]/).pop() || String(path2);
var Tick = ({ on }) => (0, import_react21.createElement)("span", { className: "bt-model-tick", "aria-hidden": true }, on ? (0, import_react21.createElement)(CheckIcon) : null);
function FolderMenu({ value, group = false, team = false, actions, run: run2, onPick, wide = false, disabled = false }) {
  const { isOpen, shownPlace, leaving, button, menu, open, close } = useAnchoredMenu();
  const [info, setInfo] = (0, import_react21.useState)(null);
  const [view, setView] = (0, import_react21.useState)("list");
  const [draft, setDraft] = (0, import_react21.useState)("");
  const [listing, setListing] = (0, import_react21.useState)(null);
  const [problem, setProblem] = (0, import_react21.useState)("");
  const fallback = group ? t("Each Bot's own folder") : t("Team workspace");
  const toggle = () => {
    if (isOpen) {
      close();
      return;
    }
    setView("list");
    setProblem("");
    void Promise.resolve(actions.folders()).then(setInfo).catch(() => setInfo((last) => last ?? { team: null, picker: null, folders: [] }));
    open();
  };
  const choose = (path2) => {
    close();
    if (path2 !== (value ?? "")) void onPick(path2);
  };
  const browse = (path2) => {
    setProblem("");
    void Promise.resolve(actions.folderList(path2)).then((next) => {
      setListing(next);
      setView("browse");
    }).catch((failure) => setProblem(failure?.message ?? String(failure)));
  };
  const pickNative = () => {
    close();
    void run2(Promise.resolve(actions.folderPick()).then((path2) => path2 ? onPick(path2) : void 0));
  };
  const typed = () => {
    const path2 = draft.trim();
    if (path2 !== "") choose(path2);
  };
  const known = info?.folders ?? [];
  const folders = value && !known.some((folder) => folder.path === value) ? [{ path: value, title: folderName(value) }, ...known] : known;
  const listView = (0, import_react21.createElement)(
    "div",
    { key: "list", className: "bt-folder-view" },
    team ? null : (0, import_react21.createElement)(
      "button",
      { type: "button", role: "menuitemradio", "aria-checked": !value, title: group ? void 0 : info?.team ?? void 0, onClick: () => choose("") },
      (0, import_react21.createElement)("span", { className: "bt-menu-label" }, fallback),
      (0, import_react21.createElement)(Tick, { on: !value })
    ),
    folders.length > 0 ? (0, import_react21.createElement)("div", { className: "bt-model-group", role: "presentation" }, t("Folders")) : null,
    folders.map((folder) => (0, import_react21.createElement)(
      "button",
      { key: folder.path, type: "button", role: "menuitemradio", "aria-checked": folder.path === value, title: folder.path, onClick: () => choose(folder.path) },
      (0, import_react21.createElement)("span", { className: "bt-folder-copy" }, (0, import_react21.createElement)("span", { className: "bt-menu-label" }, folder.title), (0, import_react21.createElement)("span", { className: "bt-folder-path" }, folder.path)),
      (0, import_react21.createElement)(Tick, { on: folder.path === value })
    )),
    (0, import_react21.createElement)("div", { className: "bt-menu-sep", role: "separator" }),
    info?.picker === "native" ? (0, import_react21.createElement)("button", { type: "button", role: "menuitem", onClick: pickNative }, (0, import_react21.createElement)(FolderIcon), (0, import_react21.createElement)("span", { className: "bt-menu-label" }, t("Choose a folder…"))) : null,
    info?.picker === "browse" ? (0, import_react21.createElement)("button", { type: "button", role: "menuitem", onClick: () => browse(value) }, (0, import_react21.createElement)(FolderIcon), (0, import_react21.createElement)("span", { className: "bt-menu-label" }, t("Browse folders…"))) : null,
    (0, import_react21.createElement)("button", { type: "button", role: "menuitem", onClick: () => {
      setDraft(value ?? "");
      setView("type");
    } }, (0, import_react21.createElement)(PencilIcon), (0, import_react21.createElement)("span", { className: "bt-menu-label" }, t("Enter a path…")))
  );
  const typeView = (0, import_react21.createElement)(
    "div",
    { key: "type", className: "bt-folder-view" },
    (0, import_react21.createElement)("button", { type: "button", className: "bt-folder-back", onClick: () => setView("list") }, (0, import_react21.createElement)(ChevronLeftIcon), (0, import_react21.createElement)("span", { className: "bt-menu-label" }, t("Back"))),
    (0, import_react21.createElement)("input", {
      className: "bt-folder-input",
      autoFocus: true,
      value: draft,
      spellCheck: false,
      "aria-label": t("Folder path"),
      placeholder: t("Full path of a folder"),
      onChange: (event) => setDraft(event.target.value),
      onKeyDown: (event) => {
        if (event.key === "Enter" && !event.nativeEvent.isComposing) typed();
      }
    }),
    (0, import_react21.createElement)("button", { type: "button", className: "bt-folder-use", disabled: draft.trim() === "", onClick: typed }, t("Use this folder"))
  );
  const parent = listing?.crumbs?.length > 1 ? listing.crumbs.at(-2) : void 0;
  const inside = listing?.entries?.filter((entry) => !entry.hidden) ?? [];
  const browseView = listing ? (0, import_react21.createElement)(
    "div",
    { key: `browse:${listing.path}`, className: "bt-folder-view" },
    (0, import_react21.createElement)("button", { type: "button", className: "bt-folder-back", onClick: () => setView("list") }, (0, import_react21.createElement)(ChevronLeftIcon), (0, import_react21.createElement)("span", { className: "bt-menu-label" }, t("Back"))),
    (0, import_react21.createElement)("div", { className: "bt-folder-path bt-folder-here" }, listing.path),
    parent ? (0, import_react21.createElement)("button", { type: "button", role: "menuitem", title: parent.path, onClick: () => browse(parent.path) }, (0, import_react21.createElement)(FolderIcon), (0, import_react21.createElement)("span", { className: "bt-menu-label" }, t("Up one level"))) : null,
    inside.map((entry) => (0, import_react21.createElement)(
      "button",
      { key: entry.path, type: "button", role: "menuitem", onClick: () => browse(entry.path) },
      (0, import_react21.createElement)(FolderIcon),
      (0, import_react21.createElement)("span", { className: "bt-menu-label" }, entry.name),
      (0, import_react21.createElement)(ChevronRightIcon)
    )),
    inside.length === 0 ? (0, import_react21.createElement)("div", { className: "bt-model-none" }, t("No folders inside.")) : null,
    listing.truncated ? (0, import_react21.createElement)("div", { className: "bt-folder-path bt-folder-here" }, t("Some folders are not shown.")) : null,
    (0, import_react21.createElement)("div", { className: "bt-menu-sep", role: "separator" }),
    (0, import_react21.createElement)("button", { type: "button", className: "bt-folder-use", onClick: () => choose(listing.path) }, t("Use this folder"))
  ) : null;
  const shownView = view === "type" ? typeView : view === "browse" && browseView ? browseView : listView;
  return (0, import_react21.createElement)(
    import_react21.Fragment,
    null,
    (0, import_react21.createElement)(
      "button",
      {
        ref: button,
        type: "button",
        className: "bt-model-trigger",
        "data-wide": wide || void 0,
        "aria-haspopup": "menu",
        "aria-expanded": isOpen,
        "aria-label": team ? t("Team workspace: {folder}", { folder: value ?? "" }) : t("Working folder: {folder}", { folder: value ?? fallback }),
        title: value,
        onClick: toggle,
        disabled
      },
      (0, import_react21.createElement)(
        "span",
        { className: "bt-model-copy" },
        (0, import_react21.createElement)("span", { className: "bt-model-name" }, value ? folderName(value) : fallback),
        value ? (0, import_react21.createElement)("span", { className: "bt-model-provider" }, value) : null
      ),
      (0, import_react21.createElement)(Caret)
    ),
    shownPlace ? (0, import_react_dom2.createPortal)((0, import_react21.createElement)(
      "div",
      { ref: menu, className: `bt-menu bt-model-menu bt-folder-menu${shownPlace.bottom !== void 0 ? " bt-menu-up" : ""}`, role: "menu", "aria-label": team ? t("Team workspace") : t("Working folder"), style: shownPlace, "data-leaving": leaving || void 0 },
      shownView,
      problem ? (0, import_react21.createElement)("div", { className: "bt-folder-error", role: "alert" }, problem) : null
    ), document.body) : null
  );
}
var FOLDER_CSS = `
.bt-folder-view{display:flex;flex-direction:column;gap:2px;animation:bt-veil-in .14s ease-out}
.bt-folder-copy{flex:1;display:flex;flex-direction:column;min-width:0}
.bt-folder-copy .bt-menu-label{flex:none}
.bt-folder-path{min-width:0;font-size:11px;line-height:14px;color:var(--bt-ink-3);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.bt-folder-here{padding:0 8px 4px;white-space:normal;overflow-wrap:anywhere}
.bt-menu .bt-folder-back{color:var(--bt-ink-2);font-weight:500}
.bt-folder-input{height:30px;margin:2px 4px;padding:0 8px;border:1px solid var(--bt-line-2);border-radius:8px;background:var(--bt-main);color:var(--bt-ink);font:inherit;font-size:13px;outline:none;box-sizing:border-box}
.bt-folder-input:focus{border-color:var(--bt-accent)}
.bt-menu .bt-folder-use{justify-content:center;font-weight:500;color:var(--bt-accent)}
.bt-menu .bt-folder-use:disabled{color:var(--bt-ink-3);cursor:default;background:none}
.bt-model-trigger:disabled{opacity:.6;cursor:default}
.bt-folder-error{padding:4px 8px;font-size:12px;line-height:16px;color:var(--bt-danger);overflow-wrap:anywhere}
@media (prefers-reduced-motion:reduce){.bt-folder-view{animation:none}}
`;

