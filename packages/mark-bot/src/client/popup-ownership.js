// src/client/popup-ownership.js
var owners = /* @__PURE__ */ new Map();
function registerPopupOwner(owner, popup) {
  owners.set(popup, owner);
  return () => {
    owners.delete(popup);
  };
}
function ownedPopups(roots) {
  const allowed2 = [...roots];
  for (let index = 0; index < allowed2.length; index += 1) {
    for (const [popup, owner] of owners) {
      const element = popup.current;
      if (element?.isConnected && !element.hasAttribute("data-leaving") && allowed2[index].contains(owner.current) && !allowed2.some((root) => root.contains(element))) allowed2.push(element);
    }
  }
  return allowed2.slice(roots.length);
}

