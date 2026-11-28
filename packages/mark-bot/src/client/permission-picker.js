// src/client/permission-picker.js
var import_react35 = require("react");
var LABELS = { "read-only": "Read only", "workspace-write": "Workspace", "danger-full-access": "Full access" };
var DANGER = /* @__PURE__ */ new Set(["danger-full-access"]);
var presetDanger = (value) => DANGER.has(value);
var presetName = (value, catalog) => LABELS[value] ? t(LABELS[value]) : catalog?.options?.find((option) => option.value === value)?.name ?? value;
function PermissionPicker({ catalog, saved, onPick, repick = false }) {
  const [pending, setPending] = (0, import_react35.useState)(null);
  const flight = (0, import_react35.useRef)({ value: void 0, latest: void 0 });
  (0, import_react35.useEffect)(() => {
    const flying = flight.current.value;
    if (pending === saved && (flying === void 0 || flying === pending)) setPending(null);
  }, [pending, saved]);
  const send = (value) => {
    flight.current.value = value;
    void Promise.resolve(onPick(value)).then((done) => done !== false, () => false).then((ok) => {
      const wanted = flight.current.latest;
      flight.current.latest = void 0;
      if (wanted !== void 0 && !(wanted === value && ok)) {
        send(wanted);
        return;
      }
      flight.current.value = void 0;
      if (!ok) setPending(null);
    });
  };
  const current = pending ?? saved;
  const pick2 = (value) => {
    if (value === current && !repick) return;
    setPending(value);
    if (flight.current.value !== void 0) {
      flight.current.latest = value;
      return;
    }
    send(value);
  };
  return (0, import_react35.createElement)(
    Segmented,
    { label: t("Permissions"), value: current },
    catalog.options.map((option) => (0, import_react35.createElement)("button", {
      key: option.value,
      type: "button",
      "aria-pressed": option.value === current,
      title: option.description,
      onClick: () => pick2(option.value),
      className: presetDanger(option.value) ? "bt-perm-danger" : void 0
    }, presetName(option.value, catalog)))
  );
}

