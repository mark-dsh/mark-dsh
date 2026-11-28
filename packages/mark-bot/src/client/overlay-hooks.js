// src/client/overlay-hooks.js
var import_react5 = require("react");
var escapeLayers = [];
var onEscapeKey = (event) => {
  if (event.key === "Escape") escapeLayers.at(-1)?.current();
};
function useEscape(onClose) {
  const ref = (0, import_react5.useRef)(onClose);
  ref.current = onClose;
  (0, import_react5.useEffect)(() => {
    if (escapeLayers.length === 0) window.addEventListener("keydown", onEscapeKey);
    escapeLayers.push(ref);
    return () => {
      escapeLayers.splice(escapeLayers.indexOf(ref), 1);
      if (escapeLayers.length === 0) window.removeEventListener("keydown", onEscapeKey);
    };
  }, []);
}

