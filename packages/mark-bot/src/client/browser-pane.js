// src/client/browser-pane.js
var import_react62 = require("react");
var import_react_dom10 = require("react-dom");
var PANEL_LINGER_MS = 300;
var WIDTH_KEY = STORAGE.browserWidth;
var DEFAULT_WIDTH = 520;
var DETAILS_WIDTH = 320;
var DETAILS_MAX = 520;
var MIN_WIDTH = 360;
var READ_FLASH_MS = 2400;
var EMPTY_PAGE = { url: "", title: "", favicon: null, loading: false, canGoBack: false, canGoForward: false, error: null, excerpt: "" };
var EMPTY_TABS2 = { ids: [], active: null };
var icon = (paths) => function BrowserIcon() {
  return (0, import_react62.createElement)(
    "svg",
    { width: 16, height: 16, viewBox: "0 0 20 20", fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true },
    paths.map((d, index) => (0, import_react62.createElement)("path", { key: index, d }))
  );
};
var GlobeIcon2 = icon(["M10 3a7 7 0 1 0 0 14 7 7 0 0 0 0-14z", "M3 10h14", "M10 3c2 2.2 2.9 4.5 2.9 7S12 14.8 10 17c-2-2.2-2.9-4.5-2.9-7S8 5.2 10 3z"]);
var BackIcon = icon(["M12.5 4.5L7 10l5.5 5.5"]);
var ForwardIcon = icon(["M7.5 4.5L13 10l-5.5 5.5"]);
var ReloadIcon = icon(["M15.5 10a5.5 5.5 0 1 1-1.6-3.9", "M15.5 3.5v3.5H12"]);
var StopIcon = icon(["M5.5 5.5l9 9M14.5 5.5l-9 9"]);
var CloseIcon3 = icon(["M5.5 5.5l9 9M14.5 5.5l-9 9"]);
var PlusTabIcon = icon(["M10 5v10M5 10h10"]);
var LockIcon2 = icon(["M6.5 9V7a3.5 3.5 0 0 1 7 0v2", "M5.5 9h9v7h-9z"]);
var ImportIcon = icon(["M10 3.5v8.5", "M6 8.5l4 4 4-4", "M4.5 14v1.5a1.5 1.5 0 0 0 1.5 1.5h8a1.5 1.5 0 0 0 1.5-1.5V14"]);
var FileIcon = icon(["M6 3.5h5.5L14.5 6.5v10H6z", "M11 3.5v3.5h3.5"]);
var WindowIcon = icon(["M4 5h12v9.5H4z", "M4 7.5h12"]);
function Favicon({ src, className }) {
  const [failed, setFailed] = (0, import_react62.useState)(null);
  if (!src || failed === src) return (0, import_react62.createElement)("span", { className: `${className} bt-ptab-globe` }, (0, import_react62.createElement)(GlobeIcon2));
  return (0, import_react62.createElement)("img", { className, src, alt: "", "aria-hidden": true, onError: () => setFailed(src) });
}
var savedWidth = () => {
  try {
    const value = Number(localStorage.getItem(WIDTH_KEY));
    return Number.isFinite(value) && value >= DETAILS_WIDTH ? value : null;
  } catch {
    return null;
  }
};
var widthRange = (view, room2) => view === "browser" ? [MIN_WIDTH, room2 - MIN_CHAT] : [DETAILS_WIDTH, Math.min(DETAILS_MAX, room2 - MIN_CHAT)];
var fitWidth = (width, [low, high]) => Math.round(Math.max(low, Math.min(width, high)));
var shortAddress = (url) => String(url ?? "").replace(/^https?:\/\//i, "").replace(/^www\./i, "").replace(/\/$/, "");
var reducedMotion2 = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
var tabLabel = (page) => page.title || shortAddress(page.url) || t("New tab");
function PanelMenu({ items, className, "aria-label": label }) {
  const [open, setOpen] = (0, import_react62.useState)(false);
  const [shown, leaving] = useLinger(open, 120);
  const wrap = (0, import_react62.useRef)(null);
  const button = (0, import_react62.useRef)(null);
  (0, import_react62.useEffect)(() => {
    if (!open) return void 0;
    const onDown = (event) => {
      if (wrap.current && !wrap.current.contains(event.target)) setOpen(false);
    };
    const onKey = (event) => {
      if (stepMenuFocus(wrap.current, event, button.current)) return;
      if (event.key !== "Escape") return;
      event.stopPropagation();
      setOpen(false);
    };
    window.addEventListener("pointerdown", onDown);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);
  if (items.length === 0) return null;
  return (0, import_react62.createElement)(
    "span",
    { className: "bt-pmenu", ref: wrap },
    (0, import_react62.createElement)("button", {
      ref: button,
      type: "button",
      className,
      "aria-label": label,
      title: label,
      "aria-haspopup": "menu",
      "aria-expanded": open,
      onClick: () => setOpen((value) => !value)
    }, (0, import_react62.createElement)(DotsIcon)),
    shown ? (0, import_react62.createElement)(
      "div",
      { className: "bt-pmenu-pop", role: "menu", "data-leaving": leaving || void 0 },
      items.map((item, index) => item.sep ? (0, import_react62.createElement)("span", { key: `sep-${index}`, className: "bt-pmenu-sep", role: "separator" }) : (0, import_react62.createElement)("button", {
        key: item.key,
        type: "button",
        role: "menuitem",
        className: "bt-pmenu-item",
        onClick: () => {
          setOpen(false);
          item.onPick();
        }
      }, (0, import_react62.createElement)(item.icon), (0, import_react62.createElement)("span", null, item.label)))
    ) : null
  );
}
function menuItemFor(key, actions, subject) {
  const report = (run2) => () => {
    void Promise.resolve(run2()).catch((error) => actions.reportError(error, "panel-menu"));
  };
  switch (key) {
    case "browser":
      return { key, icon: GlobeIcon2, label: t("Browser"), onPick: report(() => actions.openBrowser(subject)) };
    case "new-tab":
      return { key, icon: PlusTabIcon, label: t("New browser tab"), onPick: report(() => actions.browserNewTab(subject)) };
    case "side":
      return { key, icon: SideIcon, label: t("Side chat"), onPick: report(() => actions.newSideChat(subject)) };
    case "terminal":
      return { key, icon: TerminalIcon, label: t("Terminal"), onPick: report(() => actions.newTerminal()) };
    case "files":
      return { key, icon: FolderIcon, label: t("Files"), onPick: report(() => actions.openFiles()) };
    default:
      return { sep: true };
  }
}
var sideTitle = (chat) => chat?.entries?.[0]?.question?.trim() || t("Side chat");
function PanelStrip({ bot, subject, view, ids, active, sides, side, canBrowse, reading, onView, actions, useBrowserPages }) {
  const pages = useBrowserPages((map) => map);
  const wrap = (0, import_react62.useRef)(null);
  const ind = (0, import_react62.useRef)(null);
  const spot = (0, import_react62.useRef)(null);
  const under = (0, import_react62.useRef)(null);
  const watcher = (0, import_react62.useRef)(null);
  (0, import_react62.useLayoutEffect)(() => {
    const box = wrap.current;
    const capsule = ind.current;
    if (!box || !capsule) return void 0;
    const node = view === "details" ? box.querySelector(".bt-ptab-bot") : view === "side" ? box.querySelector(`[data-side="${side}"]`) : box.querySelector(`[data-tab="${active}"]`);
    if (under.current !== node) {
      if (under.current) watcher.current?.unobserve(under.current);
      under.current = node;
      if (node) watcher.current?.observe(node);
    }
    if (!node) {
      capsule.style.opacity = "0";
      spot.current = null;
      return void 0;
    }
    if (view === "details") box.scrollLeft = 0;
    else node.scrollIntoView?.({ block: "nearest", inline: "nearest" });
    const to = { left: node.offsetLeft, right: box.offsetWidth - node.offsetLeft - node.offsetWidth };
    const from = spot.current;
    spot.current = to;
    capsule.style.opacity = "1";
    capsule.style.left = `${to.left}px`;
    capsule.style.right = `${to.right}px`;
    if (from === null || from.left === to.left && from.right === to.right || reducedMotion2()) return void 0;
    const ahead = to.left > from.left ? "right" : "left";
    const behind = ahead === "right" ? "left" : "right";
    const lead = capsule.animate([{ [ahead]: `${from[ahead]}px` }, { [ahead]: `${to[ahead]}px` }], { duration: SPRING_LEAD.duration, easing: SPRING_LEAD.easing });
    const trail = capsule.animate([{ [behind]: `${from[behind]}px` }, { [behind]: `${to[behind]}px` }], { duration: SPRING_TRAIL.duration, easing: SPRING_TRAIL.easing });
    return () => {
      lead.cancel();
      trail.cancel();
    };
  });
  (0, import_react62.useEffect)(() => {
    const box = wrap.current;
    if (!box) return void 0;
    const observer = new ResizeObserver(() => {
      const node = under.current;
      const capsule = ind.current;
      if (!node?.isConnected || !capsule || spot.current === null) return;
      spot.current = { left: node.offsetLeft, right: box.offsetWidth - node.offsetLeft - node.offsetWidth };
      capsule.style.left = `${spot.current.left}px`;
      capsule.style.right = `${spot.current.right}px`;
    });
    watcher.current = observer;
    observer.observe(box);
    if (under.current) observer.observe(under.current);
    return () => {
      watcher.current = null;
      observer.disconnect();
    };
  }, []);
  const items = stripMenuKeys({
    canBrowse,
    canTerminal: actions.canOpenTerminal?.() === true,
    canFiles: actions.canOpenFiles?.() === true
  }).map((key) => menuItemFor(key, actions, subject));
  return (0, import_react62.createElement)(
    "div",
    { className: "bt-ptabs", role: "tablist", "aria-label": t("Panel tabs") },
    (0, import_react62.createElement)(
      "div",
      { className: "bt-ptabs-in", ref: wrap },
      (0, import_react62.createElement)(
        "button",
        {
          type: "button",
          role: "tab",
          "aria-selected": view === "details",
          className: "bt-ptab bt-ptab-bot",
          title: bot.name,
          onClick: () => onView("details")
        },
        (0, import_react62.createElement)(BotMark, { bot, size: 20, state: reading ? "searching" : "idle" }),
        view === "details" ? (0, import_react62.createElement)("span", { className: "bt-ptab-name" }, bot.name) : null
      ),
      ids.map((tabId) => {
        const page = pages[tabId] ?? EMPTY_PAGE;
        const on = view === "browser" && tabId === active;
        return (0, import_react62.createElement)(
          "button",
          {
            key: tabId,
            type: "button",
            role: "tab",
            "aria-selected": on,
            "data-tab": tabId,
            className: "bt-ptab",
            title: page.url || t("New tab"),
            onClick: () => {
              actions.browserActivate(bot.id, tabId);
              onView("browser");
            },
            onAuxClick: (event) => {
              if (event.button === 1) {
                event.preventDefault();
                void actions.browserCloseTab(bot.id, tabId);
              }
            }
          },
          (0, import_react62.createElement)(Favicon, { src: page.favicon, className: "bt-ptab-fav" }),
          (0, import_react62.createElement)("span", { className: "bt-ptab-title" }, tabLabel(page)),
          (0, import_react62.createElement)("span", {
            className: "bt-ptab-x",
            role: "button",
            "aria-label": t("Close tab"),
            title: t("Close tab"),
            onClick: (event) => {
              event.stopPropagation();
              void actions.browserCloseTab(bot.id, tabId);
            }
          }, "×")
        );
      }),
      sides.map((chat) => {
        const on = view === "side" && chat.id === side;
        return (0, import_react62.createElement)(
          "button",
          {
            key: chat.id,
            type: "button",
            role: "tab",
            "aria-selected": on,
            "data-side": chat.id,
            className: "bt-ptab bt-ptab-side",
            title: sideTitle(chat),
            onClick: () => actions.openSideChat(subject, chat.id),
            onAuxClick: (event) => {
              if (event.button === 1) {
                event.preventDefault();
                void actions.closeSideChat(chat.id);
              }
            }
          },
          (0, import_react62.createElement)("span", { className: "bt-ptab-globe", "aria-hidden": true }, (0, import_react62.createElement)(SideIcon)),
          (0, import_react62.createElement)("span", { className: "bt-ptab-title" }, sideTitle(chat)),
          (0, import_react62.createElement)("span", {
            className: "bt-ptab-x",
            role: "button",
            "aria-label": t("Close side chat"),
            title: t("Close side chat"),
            onClick: (event) => {
              event.stopPropagation();
              void actions.closeSideChat(chat.id);
            }
          }, "×")
        );
      }),
      (0, import_react62.createElement)("span", { ref: ind, className: "bt-ptab-ind", "aria-hidden": true })
    ),
    // The `···` and Close stay outside the scrolling tabs, so a narrow panel keeps both.
    (0, import_react62.createElement)(PanelMenu, { items, className: "bt-ptab-new", "aria-label": t("More") }),
    (0, import_react62.createElement)("button", { type: "button", className: "bt-icon-btn bt-ptab-close", "aria-label": t("Close panel"), title: t("Close panel"), onClick: () => actions.closePanel() }, (0, import_react62.createElement)(CloseIcon3))
  );
}
function BrowserView({ bot, tabId, leaving, landed, actions, useBrowserPages, hold }) {
  const page = useBrowserPages((pages) => pages[tabId ?? ""]) ?? EMPTY_PAGE;
  const frame = (0, import_react62.useRef)(null);
  const input = (0, import_react62.useRef)(null);
  const [draft, setDraft] = (0, import_react62.useState)(null);
  const [covered, setCovered] = (0, import_react62.useState)(false);
  const imports = actions.browserImport;
  const [flow, setFlow] = (0, import_react62.useState)(null);
  const flowRef = (0, import_react62.useRef)(null);
  const [sources, setSources] = (0, import_react62.useState)(null);
  const [busy, setBusy] = (0, import_react62.useState)(false);
  const setFlowTracked = (next) => {
    flowRef.current = typeof next === "function" ? next(flowRef.current) : next;
    setFlow(flowRef.current);
  };
  const showGuest = landed && !leaving && !covered && Boolean(page.url) && !page.error && flow === null;
  (0, import_react62.useEffect)(() => {
    const update = () => {
      const panel = frame.current?.getBoundingClientRect();
      const overlaps2 = panel && [...document.querySelectorAll('[role="dialog"],[role="menu"],[role="listbox"]')].some((element) => rectsOverlap(panel, element.getBoundingClientRect()));
      setCovered(Boolean(overlaps2));
    };
    const observer = new MutationObserver(update);
    observer.observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ["role", "data-leaving"] });
    window.addEventListener("resize", update);
    update();
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", update);
    };
  }, []);
  (0, import_react62.useEffect)(() => {
    setFlowTracked(null);
    return () => {
      const id = typeof flowRef.current === "object" && flowRef.current !== null ? flowRef.current.id : null;
      if (id) void imports?.cancel(id).catch(() => {
      });
    };
  }, [tabId]);
  const openImport = () => {
    setFlowTracked("menu");
    if (sources === null) void imports.sources().then(setSources, () => setSources([]));
  };
  const showPicked = (r) => {
    if (r?.id) setFlowTracked({ stage: "preview", id: r.id, preview: r.preview, restarted: r.restarted === true });
    else if (r?.error) setFlowTracked({ stage: "error", message: importError(r.error) });
    else setFlowTracked(null);
  };
  const job = async (work) => {
    setBusy(true);
    try {
      await work();
    } catch (error) {
      setFlowTracked({ stage: "error", message: String(error?.message ?? error) });
    } finally {
      setBusy(false);
    }
  };
  const pickFile = () => job(async () => showPicked(await imports.pick()));
  const pickSource = (source) => job(async () => {
    const r = await imports.live(source.id);
    if (r?.running) setFlowTracked({ stage: "running", source });
    else showPicked(r);
  });
  const closeAndImport = () => job(async () => showPicked(await imports.live(flowRef.current?.source?.id, true)));
  const applyImport = () => job(async () => {
    const report = await imports.apply(bot.id, flowRef.current?.id);
    setFlowTracked((current) => ({ stage: "result", report, label: current?.preview?.source?.label ?? null }));
  });
  const cancelImport = () => {
    const id = typeof flow === "object" && flow !== null ? flow.id : null;
    setFlowTracked(null);
    if (id) void imports?.cancel(id).catch(() => {
    });
  };
  (0, import_react62.useLayoutEffect)(() => {
    const element = frame.current;
    if (!element || leaving || !tabId) {
      void actions.browserShow(null);
      return void 0;
    }
    let raf = 0;
    const measure = () => {
      cancelAnimationFrame(raf);
      raf = 0;
      const box = element.getBoundingClientRect();
      void actions.browserShow(tabId, showGuest ? { left: box.left, top: box.top, width: box.width, height: box.height } : null);
    };
    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(measure);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
      window.removeEventListener("resize", schedule);
    };
  }, [tabId, showGuest, leaving]);
  (0, import_react62.useEffect)(() => {
    setDraft(null);
    if (landed && !page.url) input.current?.focus();
  }, [tabId, landed]);
  const go = (event) => {
    event.preventDefault();
    const text = draft ?? "";
    if (text.trim() === "") return;
    setDraft(null);
    input.current?.blur();
    void actions.browserNavigate(tabId, text).then((opened) => {
      if (opened) actions.browserFocus(tabId);
    });
  };
  const editing = draft !== null;
  const secure = /^https:/i.test(page.url);
  return (0, import_react62.createElement)(
    "div",
    { className: "bt-panel-view bt-panel-browser", "aria-label": t("{name}'s browser", { name: bot.name }) },
    actions.browserTakeover ? (0, import_react62.createElement)(
      "div",
      { className: "bt-browser-takeover", "data-held": hold?.by === "user" || void 0 },
      (0, import_react62.createElement)("span", null, hold?.by === "user" ? t("You control this browser") : hold?.by === "bot" ? t("The Bot handed this browser to you: {reason}", { reason: hold.reason }) : t("The Bot controls this browser")),
      hold?.by ? (0, import_react62.createElement)("button", { type: "button", onClick: () => void actions.browserGiveBack(bot.id) }, t("Give back")) : (0, import_react62.createElement)(
        "span",
        { className: "bt-browser-takeover-actions" },
        (0, import_react62.createElement)("button", { type: "button", onClick: () => void actions.browserTakeover(bot.id) }, t("Take over")),
        (0, import_react62.createElement)("button", { type: "button", onClick: () => void actions.browserStop(bot.id) }, t("Stop"))
      )
    ) : null,
    (0, import_react62.createElement)(
      "div",
      { className: "bt-browser-bar" },
      (0, import_react62.createElement)("button", { type: "button", className: "bt-icon-btn", "aria-label": t("Back"), title: t("Back"), disabled: !page.canGoBack, onClick: () => actions.browserCommand(tabId, "back") }, (0, import_react62.createElement)(BackIcon)),
      (0, import_react62.createElement)("button", { type: "button", className: "bt-icon-btn", "aria-label": t("Forward"), title: t("Forward"), disabled: !page.canGoForward, onClick: () => actions.browserCommand(tabId, "forward") }, (0, import_react62.createElement)(ForwardIcon)),
      (0, import_react62.createElement)("button", {
        type: "button",
        className: "bt-icon-btn",
        disabled: !page.url,
        "aria-label": page.loading ? t("Stop") : t("Reload"),
        title: page.loading ? t("Stop") : t("Reload"),
        onClick: () => actions.browserCommand(tabId, page.loading ? "stop" : "reload")
      }, (0, import_react62.createElement)(page.loading ? StopIcon : ReloadIcon)),
      (0, import_react62.createElement)(
        "form",
        { className: "bt-browser-address", onSubmit: go, "data-editing": editing || void 0 },
        (0, import_react62.createElement)("span", { className: "bt-browser-scheme", "aria-hidden": true }, (0, import_react62.createElement)(secure && !editing ? LockIcon2 : GlobeIcon2)),
        (0, import_react62.createElement)("input", {
          ref: input,
          type: "text",
          spellCheck: false,
          autoComplete: "off",
          "aria-label": t("Address"),
          placeholder: t("Search or enter address"),
          value: editing ? draft : shortAddress(page.url),
          onFocus: (event) => {
            setDraft(page.url);
            const target = event.target;
            requestAnimationFrame(() => target.select());
          },
          onBlur: () => setDraft(null),
          onChange: (event) => setDraft(event.target.value),
          onKeyDown: (event) => {
            if (event.key === "Escape") {
              event.stopPropagation();
              setDraft(null);
              event.currentTarget.blur();
            }
          }
        })
      ),
      (0, import_react62.createElement)("button", {
        type: "button",
        className: "bt-icon-btn",
        "aria-label": t("New browser tab"),
        title: t("New browser tab"),
        onClick: () => actions.browserNewTab(bot.id)
      }, (0, import_react62.createElement)(PlusTabIcon)),
      imports ? (0, import_react62.createElement)("button", {
        type: "button",
        className: "bt-icon-btn bt-import-btn",
        "aria-label": t("Import cookies"),
        title: t("Import cookies"),
        "aria-expanded": flow === "menu",
        disabled: busy,
        onClick: () => {
          if (flow === "menu") setFlowTracked(null);
          else openImport();
        }
      }, (0, import_react62.createElement)(ImportIcon)) : null,
      page.loading ? (0, import_react62.createElement)("span", { className: "bt-browser-progress", "aria-hidden": true }) : null
    ),
    (0, import_react62.createElement)(
      "div",
      { ref: frame, className: "bt-browser-frame", "data-guest": showGuest || void 0 },
      flow === "menu" ? (0, import_react62.createElement)(ImportMenu, { sources, busy, onFile: pickFile, onSource: pickSource, onClose: () => setFlowTracked(null) }) : null,
      typeof flow === "object" && flow !== null ? (0, import_react62.createElement)(ImportCard, { flow, page, busy, onApply: applyImport, onCancel: cancelImport, onCloseAndImport: closeAndImport, onDone: () => setFlowTracked(null), onReload: () => actions.browserCommand(tabId, "reload") }) : null,
      flow === null && page.error ? (0, import_react62.createElement)(
        "div",
        { className: "bt-browser-empty" },
        (0, import_react62.createElement)("div", { className: "bt-browser-empty-title" }, t("This page didn’t load")),
        (0, import_react62.createElement)("div", { className: "bt-browser-empty-text" }, t(page.error)),
        page.url ? (0, import_react62.createElement)("button", { type: "button", className: "bt-browser-retry", onClick: () => {
          void actions.browserNavigate(tabId, page.url);
        } }, t("Try again")) : null
      ) : flow === null && !page.url ? (0, import_react62.createElement)(
        "div",
        { className: "bt-browser-empty" },
        (0, import_react62.createElement)(BotMark, { bot, size: 48, state: "idle", live: true }),
        (0, import_react62.createElement)("div", { className: "bt-browser-empty-title" }, t("{name}'s browser", { name: bot.name })),
        (0, import_react62.createElement)("div", { className: "bt-browser-empty-text" }, t("Open a page here and {name} can read it with you. Logins and cookies stay with {name}; other Bots never see them.", { name: bot.name })),
        imports ? (0, import_react62.createElement)("button", { type: "button", className: "bt-browser-retry", onClick: openImport }, t("Import cookies")) : null
      ) : null
    )
  );
}
function importError(error) {
  if (error === "too-large") return t("That file is too large to be a cookie export.");
  if (error === "unreadable") return t("That file could not be read.");
  if (error === "app-bound") return t("This browser encrypts its cookies so only it can read them. Export them to a file first, then import that file.");
  return String(error);
}
function ImportMenu({ sources, busy, onFile, onSource, onClose }) {
  (0, import_react62.useEffect)(() => {
    const close = (event) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [onClose]);
  return (0, import_react62.createElement)(
    "div",
    { className: "bt-import-menu", role: "menu", "aria-label": t("Import cookies") },
    (0, import_react62.createElement)("div", { className: "bt-import-menu-title" }, t("Import cookies")),
    (0, import_react62.createElement)(
      "button",
      { type: "button", className: "bt-import-item", role: "menuitem", disabled: busy, onClick: onFile },
      (0, import_react62.createElement)(FileIcon, { className: "bt-import-item-icon" }),
      (0, import_react62.createElement)("span", { className: "bt-import-item-name" }, t("From a file…")),
      (0, import_react62.createElement)("span", { className: "bt-import-item-sub" }, t("cookies.txt, JSON, storageState"))
    ),
    sources === null ? (0, import_react62.createElement)("div", { className: "bt-import-menu-note" }, t("Loading…")) : sources.length === 0 ? (0, import_react62.createElement)("div", { className: "bt-import-menu-note" }, t("No browsers found")) : sources.map((source) => (0, import_react62.createElement)(
      "button",
      {
        key: source.id,
        type: "button",
        className: "bt-import-item",
        role: "menuitem",
        disabled: busy,
        onClick: () => onSource(source)
      },
      (0, import_react62.createElement)(WindowIcon, { className: "bt-import-item-icon" }),
      (0, import_react62.createElement)("span", { className: "bt-import-item-name" }, source.label),
      (0, import_react62.createElement)("span", { className: "bt-import-item-sub" }, t("Copy of its cookies"))
    ))
  );
}
function ImportCard({ flow, page, busy, onApply, onCancel, onCloseAndImport, onDone, onReload }) {
  const { stage } = flow;
  if (stage === "running") {
    return (0, import_react62.createElement)("div", { className: "bt-import-card" }, (0, import_react62.createElement)(
      "div",
      { className: "bt-import-box" },
      (0, import_react62.createElement)("div", { className: "bt-import-title" }, t("{name} is running", { name: flow.source.name })),
      (0, import_react62.createElement)("div", { className: "bt-import-text" }, t("It must close for a moment so its cookies can be copied. It will reopen with your tabs.")),
      (0, import_react62.createElement)(
        "div",
        { className: "bt-import-actions" },
        (0, import_react62.createElement)("button", { type: "button", className: "bt-import-primary", disabled: busy, onClick: onCloseAndImport }, busy ? t("Closing…") : t("Close {name} and import", { name: flow.source.name })),
        (0, import_react62.createElement)("button", { type: "button", className: "bt-import-plain", disabled: busy, onClick: onCancel }, t("Cancel"))
      )
    ));
  }
  if (stage === "error") {
    return (0, import_react62.createElement)("div", { className: "bt-import-card" }, (0, import_react62.createElement)(
      "div",
      { className: "bt-import-box" },
      (0, import_react62.createElement)("div", { className: "bt-import-title" }, t("Import failed")),
      (0, import_react62.createElement)("div", { className: "bt-import-text" }, flow.message),
      (0, import_react62.createElement)("div", { className: "bt-import-actions" }, (0, import_react62.createElement)("button", { type: "button", className: "bt-import-plain", onClick: onCancel }, t("Close")))
    ));
  }
  if (stage === "result") {
    const { report } = flow;
    const problems = [...report.dropped ?? [], ...report.failed ?? []];
    return (0, import_react62.createElement)("div", { className: "bt-import-card" }, (0, import_react62.createElement)(
      "div",
      { className: "bt-import-box" },
      (0, import_react62.createElement)("div", { className: "bt-import-title" }, report.stored > 0 ? t("Imported {count} cookies", { count: report.stored }) : t("No cookies were stored")),
      flow.label ? (0, import_react62.createElement)("div", { className: "bt-import-sub" }, flow.label) : null,
      problems.length ? (0, import_react62.createElement)(
        "div",
        { className: "bt-import-list" },
        problems.slice(0, 8).map((item, index) => (0, import_react62.createElement)(
          "div",
          { key: index, className: "bt-import-line" },
          (0, import_react62.createElement)("span", { className: "bt-import-line-name" }, item.name ?? "—"),
          (0, import_react62.createElement)("span", { className: "bt-import-line-reason" }, item.reason)
        )),
        problems.length > 8 ? (0, import_react62.createElement)("div", { className: "bt-import-line" }, (0, import_react62.createElement)("span", { className: "bt-import-line-reason" }, t("and {count} more", { count: problems.length - 8 }))) : null
      ) : null,
      (0, import_react62.createElement)(
        "div",
        { className: "bt-import-actions" },
        page.url ? (0, import_react62.createElement)("button", { type: "button", className: "bt-import-plain", onClick: onReload }, t("Reload the page")) : null,
        (0, import_react62.createElement)("button", { type: "button", className: "bt-import-primary", onClick: onDone }, t("Done"))
      )
    ));
  }
  const { preview } = flow;
  return (0, import_react62.createElement)("div", { className: "bt-import-card" }, (0, import_react62.createElement)(
    "div",
    { className: "bt-import-box" },
    (0, import_react62.createElement)("div", { className: "bt-import-title" }, t("Import {count} cookies", { count: preview.cookies })),
    (0, import_react62.createElement)(
      "div",
      { className: "bt-import-sub" },
      preview.source?.label ?? "",
      flow.restarted ? ` · ${t("the browser was restarted")}` : ""
    ),
    preview.sites.length ? (0, import_react62.createElement)(
      "div",
      { className: "bt-import-list" },
      preview.sites.map((site) => (0, import_react62.createElement)(
        "div",
        { key: site.site, className: "bt-import-line" },
        (0, import_react62.createElement)("span", { className: "bt-import-line-name" }, site.site),
        (0, import_react62.createElement)(
          "span",
          { className: "bt-import-line-count" },
          t("{count}", { count: site.cookies }),
          site.session > 0 ? ` · ${t("{count} session", { count: site.session })}` : ""
        )
      ))
    ) : null,
    preview.skipped.length ? (0, import_react62.createElement)(
      "div",
      { className: "bt-import-list" },
      (0, import_react62.createElement)("div", { className: "bt-import-note" }, t("{count} skipped", { count: preview.skipped.length })),
      preview.skipped.slice(0, 5).map((item, index) => (0, import_react62.createElement)(
        "div",
        { key: index, className: "bt-import-line" },
        (0, import_react62.createElement)("span", { className: "bt-import-line-name" }, item.name ?? item.where),
        (0, import_react62.createElement)("span", { className: "bt-import-line-reason" }, item.reason)
      )),
      preview.skipped.length > 5 ? (0, import_react62.createElement)("div", { className: "bt-import-line" }, (0, import_react62.createElement)("span", { className: "bt-import-line-reason" }, t("and {count} more", { count: preview.skipped.length - 5 }))) : null
    ) : null,
    preview.warnings.length ? (0, import_react62.createElement)(
      "details",
      { className: "bt-import-warns" },
      (0, import_react62.createElement)("summary", null, t("{count} adjusted", { count: preview.warnings.reduce((n, w) => n + w.count, 0) })),
      preview.warnings.map((w, index) => (0, import_react62.createElement)(
        "div",
        { key: index, className: "bt-import-line" },
        (0, import_react62.createElement)("span", { className: "bt-import-line-reason" }, `${w.count} × ${w.message}`)
      ))
    ) : null,
    preview.notes.includes("session-cookies") ? (0, import_react62.createElement)("div", { className: "bt-import-note" }, t("Cookies without an expiry stay until the app closes.")) : null,
    preview.notes.includes("local-storage-left") ? (0, import_react62.createElement)("div", { className: "bt-import-note" }, t("Some sites also keep sign-in outside cookies; you may need to sign in again there.")) : null,
    (0, import_react62.createElement)(
      "div",
      { className: "bt-import-actions" },
      (0, import_react62.createElement)("button", { type: "button", className: "bt-import-primary", disabled: busy, onClick: onApply }, busy ? t("Importing…") : t("Import")),
      (0, import_react62.createElement)("button", { type: "button", className: "bt-import-plain", disabled: busy, onClick: onCancel }, t("Cancel"))
    )
  ));
}
function BotPanel({ pane, leaving, room: room2, overlay, roster, actions, useSessions, useSessionStatus, useActivity, useWork, useBrowserTabs, useBrowserPages, useBrowserHolds, useComputer }) {
  const bot = roster.byId[pane.id];
  const canBrowse = Boolean(bot && roster.browser === true && actions.browserShow);
  const sideChats = bot ? sideChatsOf(roster, bot.id) : [];
  const sideChat = sideChats.find((chat) => chat?.id === pane.side);
  const view = pane.view === "browser" && canBrowse ? "browser" : pane.view === "side" && sideChat !== void 0 ? "side" : "details";
  const tabState = useBrowserTabs((map) => bot ? map[bot.id] ?? EMPTY_TABS2 : EMPTY_TABS2);
  const active = tabState.active;
  const page = useBrowserPages((pages) => (active ? pages[active] : null) ?? EMPTY_PAGE);
  const hold = useBrowserHolds?.((map) => bot ? map[bot.id] ?? null : null) ?? null;
  const root = (0, import_react62.useRef)(null);
  const fly = (0, import_react62.useRef)(null);
  const [landed, setLanded] = (0, import_react62.useState)(false);
  const [settling, setSettling] = (0, import_react62.useState)(false);
  const [width, setWidth] = (0, import_react62.useState)(savedWidth);
  const [dragging, setDragging] = (0, import_react62.useState)(false);
  const [resizing, setResizing] = (0, import_react62.useState)(false);
  const instant = dragging || resizing;
  const [reading, setReading] = (0, import_react62.useState)(false);
  const panelWidth = fitWidth(width ?? (view === "browser" ? DEFAULT_WIDTH : DETAILS_WIDTH), widthRange(view, room2));
  (0, import_react62.useLayoutEffect)(() => {
    if (view === "browser" && width === null) setWidth(DEFAULT_WIDTH);
  }, [view, width]);
  (0, import_react62.useLayoutEffect)(() => {
    chatRoom.hold(instant);
  }, [instant]);
  const [last, setLast] = (0, import_react62.useState)({ view, width: panelWidth });
  if (last.view !== view || last.width !== panelWidth) {
    setLast({ view, width: panelWidth });
    if (last.view !== view) setSettling(last.width !== panelWidth && !instant);
  }
  const shownView = (0, import_react62.useRef)(view);
  (0, import_react62.useLayoutEffect)(() => {
    const switched = settling && shownView.current !== view;
    shownView.current = view;
    if (switched) chatRoom.hold(true);
    chatRoom.setRight(leaving || overlay ? null : panelWidth);
    if (switched) chatRoom.hold(false);
  }, [view, panelWidth, leaving, overlay]);
  (0, import_react62.useEffect)(() => () => {
    chatRoom.setRight(null);
    chatRoom.hold(false);
  }, []);
  const mounted = (0, import_react62.useRef)(false);
  (0, import_react62.useEffect)(() => {
    if (!mounted.current) {
      mounted.current = true;
      return void 0;
    }
    setResizing(true);
    const timer = setTimeout(() => setResizing(false), 160);
    return () => clearTimeout(timer);
  }, [room2]);
  (0, import_react62.useEffect)(() => {
    if (!settling) return void 0;
    const timer = setTimeout(() => setSettling(false), SPRING_SHAPE.duration + 40);
    return () => clearTimeout(timer);
  }, [settling, view]);
  (0, import_react62.useEffect)(() => {
    const timer = setTimeout(() => setLanded(true), 360);
    return () => clearTimeout(timer);
  }, []);
  (0, import_react62.useEffect)(() => {
    if (canBrowse) actions.browserEnsure(bot.id);
  }, [bot?.id, canBrowse]);
  (0, import_react62.useEffect)(() => {
    if (view === "browser" && (active === null || !tabState.ids.includes(active))) actions.setPanelView("details");
  }, [view, active, tabState.ids.length]);
  (0, import_react62.useEffect)(() => {
    if (pane.view === "side" && sideChat === void 0) actions.setPanelView("details");
  }, [pane.view, sideChat]);
  (0, import_react62.useEffect)(() => {
    if (view !== "browser" || leaving) void actions.browserShow?.(null);
  }, [view, leaving]);
  (0, import_react62.useEffect)(() => () => {
    void actions.browserShow?.(null);
  }, []);
  (0, import_react62.useEffect)(() => {
    if (!page.readAt || Date.now() - page.readAt > READ_FLASH_MS) return void 0;
    setReading(true);
    const timer = setTimeout(() => setReading(false), READ_FLASH_MS);
    return () => clearTimeout(timer);
  }, [page.readAt]);
  const beginSwitch = (next) => {
    if (reducedMotion2()) return;
    const panel = root.current;
    const source = next === "details" ? panel?.querySelector(".bt-ptab-bot .bt-mark") : panel?.querySelector(".bt-drawer-id .bt-mark");
    const outgoing = panel?.querySelector(".bt-panel-view");
    if (outgoing) {
      const ghostEl = document.createElement("div");
      ghostEl.className = "bt-panel-ghost";
      ghostEl.style.width = `${outgoing.offsetWidth}px`;
      ghostEl.append(outgoing.cloneNode(true));
      if (source && next !== "details") for (const mark2 of ghostEl.querySelectorAll(".bt-drawer-id .bt-mark")) mark2.style.visibility = "hidden";
      outgoing.parentElement.append(ghostEl);
      void ghostEl.animate([
        { opacity: 1, transform: "scale(1)" },
        { opacity: 0, transform: "scale(0.985)" }
      ], { duration: 160, easing: "ease-out", fill: "forwards" }).finished.catch(() => {
      }).finally(() => ghostEl.remove());
    }
    if (source) fly.current = { node: source.cloneNode(true), from: source.getBoundingClientRect() };
  };
  const switchView = (next) => {
    if (next === view || leaving) return;
    beginSwitch(next);
    actions.setPanelView(next);
  };
  const panelActions = { ...actions };
  for (const name of ["openBrowser", "browserNewTab", "browserPick"]) {
    if (actions[name]) panelActions[name] = (...args) => {
      if (view !== "browser") beginSwitch("browser");
      return actions[name](...args);
    };
  }
  for (const name of ["openSideChat", "newSideChat"]) {
    if (actions[name]) panelActions[name] = (...args) => {
      if (view !== "side") beginSwitch("side");
      return actions[name](...args);
    };
  }
  (0, import_react62.useLayoutEffect)(() => {
    const move = fly.current;
    if (!move) return;
    fly.current = null;
    const target = view === "details" ? root.current?.querySelector(".bt-drawer-id .bt-mark") : root.current?.querySelector(".bt-ptab-bot .bt-mark");
    if (!target || move.from.width === 0) return;
    const growing = root.current.getAnimations({ subtree: true }).filter((animation) => animation.animationName === "bt-strip-in");
    const at = growing.map((animation) => animation.currentTime);
    for (const animation of growing) animation.currentTime = animation.effect.getComputedTiming().endTime;
    const to = target.getBoundingClientRect();
    growing.forEach((animation, index) => {
      animation.currentTime = at[index];
    });
    const clone = move.node;
    Object.assign(clone.style, {
      position: "fixed",
      left: `${move.from.left}px`,
      top: `${move.from.top}px`,
      width: `${move.from.width}px`,
      height: `${move.from.height}px`,
      margin: "0",
      transformOrigin: "0 0",
      zIndex: "80",
      pointerEvents: "none",
      visibility: ""
    });
    document.body.append(clone);
    target.style.visibility = "hidden";
    const scale = to.width / move.from.width;
    const anim = clone.animate([
      { transform: "translate(0px, 0px) scale(1)" },
      { transform: `translate(${to.left - move.from.left}px, ${to.top - move.from.top}px) scale(${scale})` }
    ], { duration: SPRING_SHAPE.duration, easing: SPRING_SHAPE.easing, fill: "forwards" });
    void anim.finished.catch(() => {
    }).finally(() => {
      clone.remove();
      target.style.visibility = "";
    });
  }, [view, pane.id]);
  const startResize = (event) => {
    if (event.button !== 0 || leaving || overlay) return;
    event.preventDefault();
    const panel = root.current;
    const grip = event.currentTarget;
    grip.setPointerCapture?.(event.pointerId);
    const range = widthRange(view, room2);
    const from = { x: event.clientX, width: panelWidth };
    let next = panelWidth;
    setDragging(true);
    setSettling(false);
    chatRoom.hold(true);
    const columns2 = chatRoom.columns();
    for (const column of columns2) column.style.setProperty("transition", "none", "important");
    const onMove = (move) => {
      next = fitWidth(from.width + from.x - move.clientX, range);
      panel.style.width = `${next}px`;
      if (columns2.length === 0) chatRoom.setRight(next);
      for (const column of columns2) column.style.setProperty("margin-right", `${next}px`, "important");
    };
    const ends = ["pointerup", "pointercancel", "lostpointercapture"];
    const onEnd = (end) => {
      if (end.type === "pointerup") onMove(end);
      grip.removeEventListener("pointermove", onMove);
      for (const name of ends) grip.removeEventListener(name, onEnd);
      chatRoom.setRight(next);
      for (const column of columns2) {
        column.style.removeProperty("margin-right");
        column.style.removeProperty("transition");
      }
      panel.style.setProperty("--bt-panel-w", `${next}px`);
      panel.style.removeProperty("width");
      setDragging(false);
      if (next === from.width) return;
      setWidth(next);
      try {
        localStorage.setItem(WIDTH_KEY, String(next));
      } catch {
      }
    };
    grip.addEventListener("pointermove", onMove);
    for (const name of ends) grip.addEventListener(name, onEnd);
  };
  const hasStrip = panelHasStrip(canBrowse, tabState.ids.length, sideChats.length);
  return (0, import_react62.createElement)(
    "aside",
    {
      ref: root,
      className: "bt-panel",
      "data-view": view,
      "aria-label": view === "browser" && bot ? t("{name}'s browser", { name: bot.name }) : view === "side" ? t("Side chat") : t("Conversation details"),
      "data-leaving": leaving || void 0,
      "aria-hidden": leaving || void 0,
      "data-settling": settling || void 0,
      "data-instant": instant || void 0,
      "data-dragging": dragging || void 0,
      "data-overlay": overlay || void 0,
      style: { "--bt-panel-w": `${panelWidth}px` },
      onAnimationEnd: (event) => {
        if (event.target === event.currentTarget) setLanded(true);
      }
    },
    leaving || overlay ? null : (0, import_react62.createElement)("div", { className: "bt-panel-grip", role: "separator", "aria-orientation": "vertical", "aria-label": t("Resize panel"), onPointerDown: startResize }),
    // Over the whole window while dragging: the cursor stays a resize cursor and the
    // pages underneath (the chat, the guest) see no pointer.
    dragging ? (0, import_react_dom10.createPortal)((0, import_react62.createElement)("div", { className: "bt-drag-shield", "aria-hidden": true }), document.body) : null,
    hasStrip ? (0, import_react62.createElement)(PanelStrip, { bot, subject: pane.id, view, ids: tabState.ids, active, sides: sideChats, side: pane.side, canBrowse, reading, onView: switchView, actions: panelActions, useBrowserPages }) : null,
    view === "browser" && bot ? (0, import_react62.createElement)(BrowserView, { key: `browser:${active}`, bot, tabId: active, leaving, landed: landed && !settling, actions, useBrowserPages, hold }) : view === "side" && sideChat ? (0, import_react62.createElement)("div", { key: `side:${sideChat.id}`, className: "bt-panel-view" }, (0, import_react62.createElement)(SideChatView, { subject: pane.id, chat: sideChat, roster, actions: panelActions })) : (0, import_react62.createElement)(
      "div",
      { key: `details:${pane.id}:${pane.renaming ? "rename" : ""}:${pane.tab ?? ""}`, className: "bt-panel-view" },
      (0, import_react62.createElement)(DetailsDrawer, {
        sessionId: pane.id,
        startRenaming: pane.renaming,
        startTab: pane.tab,
        hasStrip,
        roster,
        actions: panelActions,
        useSessions,
        useSessionStatus,
        useActivity,
        useWork,
        useBrowserTabs,
        useBrowserPages,
        useComputer
      })
    )
  );
}
var BROWSER_CSS = `
.bt-panel{--bt-panel-view-fade:${SPRING_SHAPE.duration}ms}
.bt-ptabs{position:relative;display:flex;align-items:center;height:44px;flex:none;border-bottom:.5px solid var(--bt-line);padding:0 6px;gap:0;animation:bt-strip-in ${SPRING_SHAPE.duration}ms ${SPRING_SHAPE.easing}}
@keyframes bt-strip-in{from{height:0;opacity:0}}
.bt-ptabs-in{position:relative;display:flex;align-items:center;gap:2px;flex:1;min-width:0;height:100%;overflow-x:auto;overflow-y:hidden;scrollbar-width:none;padding:4px 2px;scroll-padding-left:48px;mask-image:linear-gradient(to right,#000,#000 calc(100% - 10px),transparent)}
.bt-ptabs-in>.bt-ptab-bot{position:sticky;left:0;z-index:2;background:var(--bt-main)}
.bt-ptabs-in>.bt-ptab-bot[aria-selected=true]{background:transparent}
.bt-ptabs-in::-webkit-scrollbar{display:none}
.bt-ptab{position:relative;z-index:1;display:inline-flex;align-items:center;gap:6px;height:32px;max-width:180px;padding:0 8px;flex:none;border:0;border-radius:8px;background:none;color:var(--bt-ink-2);font:inherit;font-size:12px;cursor:pointer;white-space:nowrap;transition:color .12s ease}
.bt-ptab:hover{color:var(--bt-ink)}
.bt-ptab[aria-selected=true]{color:var(--bt-ink)}
.bt-ptab-bot{padding:0 7px}
.bt-ptab-bot .bt-mark{flex:none}
.bt-ptab-name{max-width:96px;overflow:hidden;text-overflow:ellipsis;font-weight:500;animation:bt-ptab-label .18s ease}
@keyframes bt-ptab-label{from{opacity:0;filter:blur(4px)}}
.bt-ptab-fav{width:14px;height:14px;flex:none;border-radius:3px;object-fit:cover;color:var(--bt-ink-3)}
.bt-ptab-globe{display:inline-flex}
.bt-ptab-globe svg{width:14px;height:14px}
.bt-ptab-title{max-width:140px;overflow:hidden;text-overflow:ellipsis}
.bt-ptab-x{flex:none;width:16px;height:16px;border-radius:5px;display:inline-flex;align-items:center;justify-content:center;font-size:13px;line-height:1;color:var(--bt-ink-3);opacity:0;pointer-events:none;transition:opacity .12s ease,background-color .12s ease}
.bt-ptab:hover .bt-ptab-x,.bt-ptab[aria-selected=true] .bt-ptab-x{opacity:1;pointer-events:auto}
.bt-ptab-x:hover{background:var(--bt-active);color:var(--bt-ink)}
.bt-ptab-new{position:relative;z-index:1;flex:none;width:28px;height:32px;border:0;border-radius:8px;background:none;color:var(--bt-ink-3);display:inline-flex;align-items:center;justify-content:center;cursor:pointer}
.bt-ptab-new:hover{color:var(--bt-ink)}
.bt-ptab-new svg{width:15px;height:15px}
.bt-ptab-ind{position:absolute;top:4px;bottom:4px;border-radius:8px;background:var(--bt-hover);opacity:0;pointer-events:none;z-index:0;transition:opacity .15s ease}
.bt-ptab-close{flex:none;margin-left:2px}
.bt-panel-ghost{position:absolute;top:calc(44px + var(--bt-caption-band,0px));right:0;bottom:0;overflow:hidden;pointer-events:none;z-index:2}
.bt-panel-ghost>.bt-panel-view{position:absolute;inset:0}
.bt-panel-view{flex:1;min-height:0;display:flex;flex-direction:column;animation:bt-panel-view-in .22s cubic-bezier(.16,1,.3,1)}
@keyframes bt-panel-view-in{from{opacity:0}}
/* While the panel changes width its views keep their final width on the right edge, so
   only the panel edge moves and nothing inside reflows frame by frame. */
.bt-panel[data-settling]{overflow:hidden}
.bt-panel[data-settling]>.bt-ptabs,.bt-panel[data-settling]>.bt-panel-view{flex-shrink:0;align-self:flex-end;box-sizing:border-box;width:calc(var(--bt-panel-w,320px) - .5px)}
.bt-panel-browser{position:relative}
.bt-browser-bar{position:relative;display:flex;align-items:center;gap:2px;height:52px;padding:0 10px 0 12px;flex:none;border-bottom:.5px solid var(--bt-line)}
.bt-browser-takeover{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:8px 12px;background:var(--bt-hover);border-bottom:.5px solid var(--bt-line);font-size:12px;color:var(--bt-ink-2)}
.bt-browser-takeover[data-held]{background:var(--bt-active)}
.bt-browser-takeover-actions{display:flex;gap:6px}
.bt-browser-takeover button{border:1px solid var(--bt-line-2);border-radius:8px;padding:5px 9px;background:var(--bt-main);color:var(--bt-ink);font:inherit;cursor:pointer}
.bt-browser-bar .bt-icon-btn:disabled{opacity:.35;cursor:default;background:none}
.bt-browser-address{flex:1;min-width:0;display:flex;align-items:center;gap:6px;height:32px;margin:0 4px;padding:0 12px;border-radius:999px;background:var(--bt-hover);border:.5px solid transparent;transition:background-color .12s ease,border-color .12s ease,box-shadow .12s ease}
.bt-browser-address:hover{background:var(--bt-active)}
.bt-browser-address[data-editing]{background:var(--bt-main);border-color:var(--bt-line-2);box-shadow:0 2px 8px -1px rgba(0,0,0,.06),0 1px 2px rgba(0,0,0,.04)}
.bt-browser-scheme{display:inline-flex;color:var(--bt-ink-3);flex:none}
.bt-browser-scheme svg{width:14px;height:14px}
.bt-browser-address input{flex:1;min-width:0;border:0;background:none;outline:none;color:var(--bt-ink);font:inherit;font-size:13px;line-height:18px;padding:0;text-overflow:ellipsis}
.bt-browser-address input::placeholder{color:var(--bt-ink-3)}
.bt-browser-progress{position:absolute;left:0;right:0;bottom:-1px;height:2px;overflow:hidden;pointer-events:none}
.bt-browser-progress::after{content:"";position:absolute;inset:0;width:40%;background:var(--bt-accent,#4D6BFE);border-radius:2px;animation:bt-browser-load 1.1s cubic-bezier(.4,0,.2,1) infinite}
@keyframes bt-browser-load{from{transform:translateX(-100%)}to{transform:translateX(250%)}}
.bt-browser-frame{position:relative;flex:1;min-height:0;background:var(--bt-main)}
.bt-browser-frame[data-guest]{background:#fff}
.bt-browser-empty{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;padding:32px;text-align:center;animation:bt-foot-in .3s ease}
.bt-browser-empty-title{font-size:15px;line-height:22px;font-weight:500;margin-top:6px}
.bt-browser-empty-text{max-width:300px;font-size:13px;line-height:19px;color:var(--bt-ink-2);overflow-wrap:anywhere}
.bt-browser-retry{margin-top:6px;height:32px;padding:0 14px;border-radius:999px;border:.5px solid var(--bt-line-2);background:var(--bt-main);color:var(--bt-ink);font:inherit;font-size:13px;cursor:pointer}
.bt-browser-retry:hover{background:var(--bt-hover)}
.bt-bcards{display:flex;flex-direction:column;gap:12px}
.bt-bcard{position:relative;border:.5px solid var(--bt-line-2);border-radius:12px;overflow:hidden;background:var(--bt-main);animation:bt-bcard-in .24s cubic-bezier(.16,1,.3,1) both;transition:border-color .12s ease,box-shadow .12s ease}
@keyframes bt-bcard-in{from{opacity:0;filter:blur(4px);transform:translateY(4px)}}
.bt-bcard[data-active]{border-color:var(--bt-accent,#4D6BFE);box-shadow:0 0 0 1px var(--bt-accent,#4D6BFE)}
.bt-bcard-shot{position:relative;display:block;width:100%;aspect-ratio:16/10;border:0;border-radius:12px 12px 0 0;background:var(--bt-hover);padding:0;cursor:pointer}
.bt-bcard-shot:focus-visible{outline:2px solid var(--bt-accent);outline-offset:-2px}
.bt-bcard-blank{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;color:var(--bt-ink-3);font-size:12px}
.bt-bcard-blank svg{width:20px;height:20px}
.bt-bcard-preview{position:absolute;inset:0;display:flex;flex-direction:column;gap:6px;padding:14px 16px;text-align:left;background:linear-gradient(to bottom,var(--bt-main),var(--bt-hover));overflow:hidden}
.bt-bcard-ptitle{font-size:13px;line-height:18px;font-weight:600;color:var(--bt-ink);display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.bt-bcard-excerpt{font-size:12px;line-height:17px;color:var(--bt-ink-2);display:-webkit-box;-webkit-line-clamp:4;-webkit-box-orient:vertical;overflow:hidden}
.bt-bcard-row{display:flex;align-items:center;gap:7px;padding:8px 10px;min-width:0}
.bt-bcard-fav{width:14px;height:14px;flex:none;border-radius:3px;color:var(--bt-ink-3)}
.bt-bcard-row svg.bt-bcard-fav{width:14px;height:14px}
.bt-bcard-title{flex:1;min-width:0;font-size:12px;line-height:17px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--bt-ink)}
.bt-bcard-host{flex:none;font-size:11px;line-height:15px;color:var(--bt-ink-3);max-width:38%;overflow:hidden;text-overflow:ellipsis}
.bt-bcard-x{position:absolute;top:6px;right:6px;width:22px;height:22px;border:0;border-radius:6px;background:color-mix(in srgb,var(--bt-main) 88%,transparent);color:var(--bt-ink-2);display:flex;align-items:center;justify-content:center;font-size:14px;cursor:pointer;opacity:0;pointer-events:none;transition:opacity .12s ease;backdrop-filter:blur(4px)}
.bt-bcard:hover .bt-bcard-x{opacity:1;pointer-events:auto}
.bt-bcard-new{display:flex;align-items:center;justify-content:center;gap:6px;height:40px;border:.5px dashed var(--bt-line-2);border-radius:12px;background:none;color:var(--bt-ink-3);font:inherit;font-size:12px;cursor:pointer}
.bt-bcard-new:hover{color:var(--bt-ink);border-color:var(--bt-ink-3)}
.bt-bcard-new svg{width:14px;height:14px}
.bt-browser-empty-mark{display:flex;flex-direction:column;align-items:center;gap:10px;text-align:center}
/* Cookie imports */
.bt-import-menu{position:absolute;top:6px;right:6px;z-index:6;width:236px;padding:6px;border-radius:16px;background:var(--bt-glass-bg);-webkit-backdrop-filter:blur(24px) saturate(180%);backdrop-filter:blur(24px) saturate(180%);border:.5px solid var(--bt-glass-rim);box-shadow:var(--bt-glass-shadow);transform-origin:top right;animation:bt-pop-drop .18s cubic-bezier(.16,1,.3,1),bt-fade .14s ease-out}
.bt-import-menu-title{padding:6px 10px 8px;font-size:11px;font-weight:500;letter-spacing:.02em;color:var(--bt-ink-3)}
.bt-import-item{display:flex;align-items:center;gap:9px;width:100%;min-width:0;padding:8px 10px;border:0;border-radius:8px;background:none;color:var(--bt-ink);font:inherit;font-size:12px;text-align:left;cursor:pointer}
.bt-import-item:hover{background:var(--bt-hover)}
.bt-import-item:disabled{opacity:.5;cursor:default}
.bt-import-item-icon{flex:none;color:var(--bt-ink-3)}
.bt-import-item-icon svg,.bt-import-item svg{width:15px;height:15px}
.bt-import-item-name{flex:none;max-width:55%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.bt-import-item-sub{flex:1;min-width:0;text-align:right;font-size:11px;color:var(--bt-ink-3);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.bt-import-menu-note{padding:8px 10px 10px;font-size:12px;color:var(--bt-ink-3)}
.bt-import-card{position:absolute;inset:0;z-index:5;display:flex;align-items:center;justify-content:center;padding:20px;background:var(--bt-main);overflow:auto;animation:bt-foot-in .2s ease}
.bt-import-box{width:100%;max-width:340px;max-height:100%;display:flex;flex-direction:column;gap:10px;padding:20px;border:.5px solid var(--bt-line-2);border-radius:16px;background:var(--bt-main);box-shadow:0 12px 36px -12px rgba(0,0,0,.14);overflow:auto}
.bt-import-title{font-size:15px;line-height:21px;font-weight:600}
.bt-import-sub{font-size:12px;line-height:17px;color:var(--bt-ink-3);margin-top:-6px}
.bt-import-text{font-size:13px;line-height:19px;color:var(--bt-ink-2);overflow-wrap:anywhere}
.bt-import-list{max-height:180px;overflow:auto;border:.5px solid var(--bt-line);border-radius:10px;padding:4px 10px}
.bt-import-line{display:flex;align-items:baseline;gap:8px;padding:4px 0;min-width:0}
.bt-import-line-name{flex:none;max-width:60%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:12px;color:var(--bt-ink)}
.bt-import-line-count{flex:1;min-width:0;text-align:right;font-size:11px;color:var(--bt-ink-3);white-space:nowrap}
.bt-import-line-reason{flex:1;min-width:0;font-size:11px;line-height:16px;color:var(--bt-ink-3);overflow-wrap:anywhere}
.bt-import-note{font-size:12px;line-height:17px;color:var(--bt-ink-3)}
.bt-import-warns{font-size:12px;color:var(--bt-ink-3)}
.bt-import-warns summary{cursor:pointer;padding:2px 0}
.bt-import-actions{display:flex;gap:8px;justify-content:flex-end;margin-top:4px}
.bt-import-primary{height:32px;padding:0 16px;border:0;border-radius:999px;background:var(--bt-accent);color:var(--bt-accent-ink);font:inherit;font-size:13px;cursor:pointer}
.bt-import-primary:disabled{opacity:.55;cursor:default}
.bt-import-plain{height:32px;padding:0 14px;border:.5px solid var(--bt-line-2);border-radius:999px;background:var(--bt-main);color:var(--bt-ink);font:inherit;font-size:13px;cursor:pointer}
.bt-import-plain:hover{background:var(--bt-hover)}
.bt-import-plain:disabled{opacity:.55;cursor:default}
/* A viewport too narrow to leave the conversation its room: the panel covers it,
   and its close controls get a touch-sized target. */
.bt-panel[data-overlay]{width:100vw}
.bt-panel[data-overlay] .bt-ptab-close,.bt-panel[data-overlay] .bt-drawer-top .bt-round{width:44px;height:44px}
/* Touch: the hidden-but-tappable tab and card close buttons stay visible at a
   finger-sized target instead. */
@media (hover:none){
  .bt-ptab-x,.bt-bcard-x{opacity:1;pointer-events:auto;width:44px;height:44px}
  .bt-ptab-close{width:44px;height:44px}
}
@media (prefers-reduced-motion:reduce){.bt-ptabs,.bt-panel-view,.bt-bcard,.bt-ptab-name{animation:none}}
`;

