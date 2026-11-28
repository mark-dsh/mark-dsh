// src/client/frame-watch.js
var sidebarTrackWidth = () => typeof document === "undefined" ? null : document.querySelector('[class*="_sidebarCol"]')?.getBoundingClientRect().width ?? null;
var dshCollapsed = () => {
  if (typeof document === "undefined") return null;
  const column = document.querySelector('[class*="_sidebarCol"]');
  return column ? column.parentElement?.hasAttribute("data-sidebar-collapsed") ?? false : null;
};
var collapsedTrackWidth = () => document.documentElement.hasAttribute("data-windows-titlebar") || document.documentElement.dataset.platform === "darwin" ? 0 : 56;
var room = { rule: null, selector: "" };
var roomRule = () => {
  const live = room.rule?.parentStyleSheet?.ownerNode?.isConnected;
  if (live && room.selector) return room.rule;
  const column = document.querySelector('[class*="_centerCol"]');
  const selector = column ? [...column.classList].filter((name) => name.includes("_centerCol")).map((name) => `.${CSS.escape(name)}`).join(",") : "";
  if (live && !selector) return room.rule;
  const declarations2 = room.rule?.style.cssText ?? "";
  room.rule?.parentStyleSheet?.ownerNode?.remove();
  const style = installStyles(`${selector || '[class*="_centerCol"]'}{${declarations2}}`, "chat-room");
  room.rule = style.sheet.cssRules[0];
  room.selector = selector;
  return room.rule;
};
var margin = (side, width, style) => {
  if (width === null) style.removeProperty(`margin-${side}`);
  else style.setProperty(`margin-${side}`, `${width}px`, "important");
};
var roomHold = 0;
var chatRoom = {
  /** The margin the Bot panel takes on the right, in px, or null for the shell's own. */
  setRight(width) {
    margin("right", width, roomRule().style);
  },
  /** The margin our own left column takes while the shell sidebar is collapsed. */
  setLeft(width) {
    margin("left", width, roomRule().style);
  },
  /** While on, a margin change lands at once instead of gliding. */
  hold(on) {
    cancelAnimationFrame(roomHold);
    if (on) {
      roomRule().style.setProperty("transition", "none", "important");
      return;
    }
    roomHold = requestAnimationFrame(() => {
      roomHold = requestAnimationFrame(() => roomRule().style.removeProperty("transition"));
    });
  },
  /** The columns themselves, for a drag's per-frame writes. */
  columns() {
    roomRule();
    return room.selector ? [...document.querySelectorAll(room.selector)] : [];
  }
};
function installFrameWatch(frame) {
  let collapsedWidth = collapsedTrackWidth();
  let raf = 0;
  const watched = /* @__PURE__ */ new Set();
  const nativeOpener = !document.documentElement.hasAttribute("data-windows-titlebar");
  const hitStyle = nativeOpener ? installStyles(":root{}", "native-sidebar-hit") : null;
  const hitRule = hitStyle?.sheet.cssRules[0];
  const observer = typeof ResizeObserver === "function" ? new ResizeObserver(() => schedule()) : null;
  const read = () => {
    const column = document.querySelector('[class*="_sidebarCol"]');
    const animating = column?.closest("[data-animating]") != null;
    const width = animating ? null : sidebarTrackWidth();
    const collapsed = dshCollapsed();
    if (hitRule) {
      const box = [...document.querySelectorAll('[data-sidebar-toggle],[data-sidebar-opener],[data-slot="shell.leading"] button')].map((button) => button.getBoundingClientRect()).find((rect) => rect.width > 0 && rect.height > 0);
      if (box && box.width > 0 && box.height > 0) {
        hitRule.style.setProperty("--bt-native-toggle-bottom", `${Math.ceil(box.bottom) + 6}px`);
        hitRule.style.setProperty("--bt-native-toggle-right", `${Math.ceil(box.right) + 12}px`);
      }
    }
    if (width !== null && collapsed === true) collapsedWidth = width;
    frame.set((state) => {
      const next = { ...state, viewport: window.innerWidth, collapsedWidth, collapsed: collapsed === true };
      return state.viewport === next.viewport && state.collapsedWidth === next.collapsedWidth && state.collapsed === next.collapsed ? state : next;
    });
  };
  const measure = () => {
    for (const selector of ['[class*="_sidebarCol"]', '[class*="_centerCol"]']) {
      for (const column of document.querySelectorAll(selector)) {
        if (!watched.has(column)) {
          watched.add(column);
          observer?.observe(column);
        }
      }
    }
    read();
  };
  const schedule = () => {
    if (raf === 0) raf = requestAnimationFrame(() => {
      raf = 0;
      measure();
    });
  };
  measure();
  const mutations = new MutationObserver(schedule);
  mutations.observe(document.documentElement, { subtree: true, childList: true, attributes: true, attributeFilter: ["data-sidebar-collapsed", "data-animating"] });
  window.addEventListener("resize", schedule);
  return () => {
    cancelAnimationFrame(raf);
    mutations.disconnect();
    observer?.disconnect();
    window.removeEventListener("resize", schedule);
    hitStyle?.remove();
  };
}

