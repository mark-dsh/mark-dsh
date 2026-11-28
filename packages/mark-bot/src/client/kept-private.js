// src/client/kept-private.js
var import_react38 = require("react");
function KeptPrivateSection({ roster, actions, run: run2, Section: Section2, Row: Row4 }) {
  const kept = roster.privateArchives ?? [];
  const [confirming, setConfirming] = (0, import_react38.useState)(null);
  (0, import_react38.useEffect)(() => {
    if (confirming === null) return void 0;
    const timer = setTimeout(() => setConfirming(null), 4e3);
    return () => clearTimeout(timer);
  }, [confirming]);
  if (kept.length === 0) return null;
  const release = (entry) => {
    if (confirming !== entry.id) {
      setConfirming(entry.id);
      return;
    }
    setConfirming(null);
    void run2(actions.releasePrivate(entry.id));
  };
  return (0, import_react38.createElement)(
    Section2,
    { title: t("Closed after deletion · {count}", { count: kept.length }) },
    kept.map((entry) => (0, import_react38.createElement)(Row4, {
      key: entry.id,
      label: entry.name,
      hint: confirming === entry.id ? t("Click again to remove. Other Bots can then read its folder, memory and chats.") : entry.workDir
    }, (0, import_react38.createElement)("button", { type: "button", className: `bt-soft bt-soft-sm${confirming === entry.id ? " bt-danger" : ""}`, onClick: () => release(entry) }, t("Remove protection"))))
  );
}

