// src/client/frame-layout.js
var MIN_CHAT = 420;
var RAIL_WIDTH = 88;
var PANEL_MIN = { details: 320, browser: 360, side: 320 };
var DSH_NARROW = 1024;
var SIDEBAR_MIN = 264;
var SIDEBAR_MAX = 420;
var FALLBACK_SIDEBAR_WIDTH = 280;
var RAIL_SNAP = (RAIL_WIDTH + SIDEBAR_MIN) / 2;
function frameLayout({ viewport, sidebarWidth, pref, drawer = false, panel = null }) {
  const fits = pref === "open" && viewport >= sidebarWidth + MIN_CHAT;
  let left = pref === "hidden" ? "hidden" : fits ? "open" : drawer && pref === "open" ? "drawer" : "rail";
  let occupied = left === "open" ? sidebarWidth : left === "hidden" ? 0 : RAIL_WIDTH;
  let panelState = "none";
  if (panel !== null) {
    const need = (PANEL_MIN[panel.view] ?? PANEL_MIN.details) + MIN_CHAT;
    if (occupied + need <= viewport) panelState = "shown";
    else if (panel.yielded === true) {
      if (left !== "hidden") {
        left = "rail";
        occupied = RAIL_WIDTH;
      }
      panelState = occupied + need <= viewport ? "shown" : "overlay";
    } else panelState = "folded";
  }
  return { left, panel: panelState, column: occupied, room: Math.max(0, viewport - occupied) };
}
function dragColumn(x, viewport) {
  if (x < RAIL_SNAP) return { left: "rail", width: RAIL_WIDTH };
  const docks = viewport >= SIDEBAR_MIN + MIN_CHAT;
  const high = docks ? Math.max(SIDEBAR_MIN, Math.min(SIDEBAR_MAX, viewport - MIN_CHAT)) : SIDEBAR_MAX;
  return { left: docks ? "open" : "drawer", width: Math.round(Math.max(SIDEBAR_MIN, Math.min(x, high))) };
}
var toggledPref = (pref, shown) => pref === "hidden" ? shown : "hidden";
var RESIZE_SETTLE_MS = 500;
var userSidebarToggle = ({ before, after, requested = false, sinceResize = Infinity }) => before.collapsed !== after.collapsed && !requested && sinceResize >= RESIZE_SETTLE_MS && before.viewport < DSH_NARROW === after.viewport < DSH_NARROW;
var PREFS = ["open", "rail", "hidden"];
function readSidebar(storage = globalThis.localStorage) {
  try {
    const saved = JSON.parse(storage.getItem(STORAGE.sidebar) ?? "null");
    const pref = PREFS.includes(saved?.pref) ? saved.pref : "open";
    const shown = saved?.shown === "rail" ? "rail" : "open";
    const width = Number.isFinite(saved?.width) ? Math.max(SIDEBAR_MIN, Math.min(SIDEBAR_MAX, saved.width)) : FALLBACK_SIDEBAR_WIDTH;
    return { pref, shown, width };
  } catch {
    return { pref: "open", shown: "open", width: FALLBACK_SIDEBAR_WIDTH };
  }
}
function writeSidebar(value, storage = globalThis.localStorage) {
  try {
    storage.setItem(STORAGE.sidebar, JSON.stringify(value));
  } catch {
  }
}

