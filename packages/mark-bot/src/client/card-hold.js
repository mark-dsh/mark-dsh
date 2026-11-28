// src/client/card-hold.js
var import_react8 = require("react");
function useDockHold(sessionId, kind, requestId, actions, inline) {
  const release = (0, import_react8.useRef)(null);
  const note = actions.noteHeldCard;
  (0, import_react8.useLayoutEffect)(() => () => {
    const stop = release.current;
    release.current = null;
    stop?.();
  }, [sessionId, kind, requestId, note, inline]);
  return () => {
    if (inline || release.current || !note) return;
    release.current = () => note(sessionId, kind, requestId, -1);
    note(sessionId, kind, requestId, 1);
  };
}

