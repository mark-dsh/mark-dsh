// src/client/overlays.js
var import_react63 = require("react");
var import_react_dom11 = require("react-dom");
var DIALOG_EXIT_MS2 = 160;
var MENU_EXIT_MS3 = 120;
function Overlays({ useRoster, useUi, useSessions, useSessionStatus, useActivity, useWork, useRegistry, useBrowserPages, useBrowserTabs, useBrowserHolds, useUpdate, useFrame, useSidebarPref, useSettingsShellHeld, actions }) {
  const roster = useRoster((value) => value);
  const ui2 = useUi((value) => value);
  useRegistry((value) => value);
  const frameSnap = useFrame ? useFrame((value) => value) : { viewport: window.innerWidth, sidebarWidth: FALLBACK_SIDEBAR_WIDTH, collapsedWidth: 0 };
  const pref = useSidebarPref ? useSidebarPref((value) => value) : "open";
  const current = useSessions((list) => Object.values(list.byId).find((session) => (session?.retainedBy?.mainView ?? 0) > 0)?.id ?? null);
  const previous = (0, import_react63.useRef)(current);
  (0, import_react63.useEffect)(() => {
    if (previous.current === current) return;
    previous.current = current;
    if (current) actions.followPanel?.(current);
  }, [current]);
  const open = ui2.details ? { id: ui2.details, view: ui2.view ?? "details", renaming: ui2.renaming, tab: ui2.tab, side: ui2.side } : null;
  const layout = frameLayout({
    viewport: frameSnap.viewport,
    sidebarWidth: frameSnap.sidebarWidth,
    pref,
    drawer: ui2.leftDrawer === true,
    panel: open ? { view: open.view, yielded: ui2.panelYield === true } : null
  });
  const shown = open !== null && layout.panel !== "folded" ? open : null;
  const [kept, setKept] = (0, import_react63.useState)(shown);
  (0, import_react63.useEffect)(() => {
    if (shown) {
      setKept(shown);
      return void 0;
    }
    const timer = setTimeout(() => setKept(null), PANEL_LINGER_MS);
    return () => clearTimeout(timer);
  }, [ui2.details, ui2.view, ui2.renaming, ui2.tab, shown === null]);
  const pane = shown ?? kept;
  const shellHeld = useSettingsShellHeld ? useSettingsShellHeld((value) => value) : false;
  const [settings, settingsLeaving] = useLinger(shellHeld ? null : ui2.settings, DIALOG_EXIT_MS2);
  const memoryOwner = (id) => {
    const bot = roster.byId[id];
    if (bot) return { id: bot.id, name: bot.name };
    const room2 = roster.roomsById[id];
    return room2 ? { id: room2.id, name: room2.name, group: true } : null;
  };
  const [memory, memoryLeaving] = useLinger(ui2.memory && memoryOwner(ui2.memory) ? ui2.memory : null, DIALOG_EXIT_MS2);
  const owner = memory ? memoryOwner(memory) : null;
  const [menu, menuLeaving] = useLinger(ui2.menu, MENU_EXIT_MS3);
  return (0, import_react63.createElement)(
    import_react63.Fragment,
    null,
    pane ? (0, import_react_dom11.createPortal)((0, import_react63.createElement)(BotPanel, { pane, leaving: shown === null, room: layout.room, overlay: layout.panel === "overlay", roster, actions, useSessions, useSessionStatus, useActivity, useWork, useBrowserTabs, useBrowserPages, useBrowserHolds }), document.body) : null,
    ui2.newChat ? (0, import_react_dom11.createPortal)((0, import_react63.createElement)(NewChat, { key: `${ui2.newChat}:${ui2.newChatSection ?? ""}`, mode: ui2.newChat, sectionId: ui2.newChatSection ?? null, paneLeft: layout.column, roster, actions }), document.body) : null,
    ui2.palette ? (0, import_react_dom11.createPortal)((0, import_react63.createElement)(CommandPalette, { key: ui2.palette.token, start: ui2.palette.query, token: ui2.palette.token, roster, actions, useSessions }), document.body) : null,
    ui2.exchange ? (0, import_react_dom11.createPortal)((0, import_react63.createElement)(ExchangeDialog, { pair: ui2.exchange, paneLeft: layout.column, roster, actions }), document.body) : null,
    ui2.voice ? (0, import_react_dom11.createPortal)((0, import_react63.createElement)(VoiceMode, { key: ui2.voice, sessionId: ui2.voice, paneLeft: layout.column, roster, actions, useSessions, useSessionStatus }), document.body) : null,
    menu ? (0, import_react_dom11.createPortal)((0, import_react63.createElement)(ContextMenu, { key: `${menu.kind ?? ""}:${menu.id}:${menu.x}:${menu.y}`, menu, roster, actions, useWork, leaving: menuLeaving }), document.body) : null,
    settings ? (0, import_react_dom11.createPortal)((0, import_react63.createElement)(SettingsDialog, { page: settings.page, id: settings.id, roster, actions, useUpdate, leaving: settingsLeaving }), document.body) : null,
    owner ? (0, import_react_dom11.createPortal)((0, import_react63.createElement)(MemoryDialog, { key: owner.id, owner, actions, leaving: memoryLeaving }), document.body) : null
  );
}

