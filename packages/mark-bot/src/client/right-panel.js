// src/client/right-panel.js
var RIGHTBAR_ATTRIBUTES = ["data-rightbar-collapsed", "data-rightbar-fullscreen"];
function rightColumnOpen(doc) {
  if (doc.querySelector("[data-rightbar-fullscreen]")) return true;
  if (doc.querySelector("[data-rightbar-collapsed]")) return false;
  return doc.querySelector("[data-rightbar-col]") !== null;
}
function drawerOpened(columnOpen) {
  return columnOpen ? "collapse-column" : null;
}
function columnOpened(drawerOpen, moved) {
  if (!drawerOpen) return null;
  return moved ? "collapse-column" : "close-drawer";
}
function createSwitchWindow(settle) {
  let token = null;
  return {
    moved() {
      const self = token = {};
      settle(() => {
        if (token === self) token = null;
      });
    },
    get pending() {
      return token !== null;
    }
  };
}

