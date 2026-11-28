// src/client/mark.js
var import_react2 = require("react");
var STATES = ["idle", "thinking", "searching", "working", "sending", "orbit", "waiting", "alert", "done"];
var botState = (running, activity, alert) => running ? STATES.includes(activity) && activity !== "waiting" ? activity : "working" : alert ? "alert" : activity === "waiting" ? "waiting" : "idle";
var toolState = (name) => /^(message_bot|stop_bot|create_bot|update_bot|create_group|update_group|delete_group|post_to_group)$/.test(name) ? "sending" : /search|fetch|browse|read|grep|glob|list|recall/i.test(name) ? "searching" : "working";
function useGaze(ref, enabled) {
  (0, import_react2.useEffect)(() => {
    if (!enabled || reducedMotion()) return void 0;
    let frame = 0;
    let point = null;
    const place = () => {
      frame = 0;
      const node = ref.current;
      if (!node || !point) return;
      const box = node.getBoundingClientRect();
      const clamp2 = (value) => Math.max(-1, Math.min(1, value));
      node.style.setProperty("--bt-gx", clamp2((point.x - box.left - box.width / 2) / 160).toFixed(2));
      node.style.setProperty("--bt-gy", clamp2((point.y - box.top - box.height / 2) / 160).toFixed(2));
    };
    const onMove = (event) => {
      if (document.body?.dataset.btMotion === "quiet") return;
      point = { x: event.clientX, y: event.clientY };
      if (!frame) frame = requestAnimationFrame(place);
    };
    const onLeave = () => {
      point = null;
      ref.current?.style.setProperty("--bt-gx", "0");
      ref.current?.style.setProperty("--bt-gy", "0");
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onLeave);
    };
  }, [enabled]);
}
var FIDGETS = ["hop", "sway", "stretch", "look"];
function BotMark({ bot, look: given, size = 36, state = "idle", live = false, gaze = false, pokeable = false, label }) {
  const look = given ?? lookOf(bot);
  const ref = (0, import_react2.useRef)(null);
  const maskId = (0, import_react2.useRef)("");
  if (maskId.current === "") maskId.current = `bt-mark-${nextMarkSerial()}`;
  const [poked, setPoked] = (0, import_react2.useState)(false);
  const [broken, setBroken] = (0, import_react2.useState)("");
  const image = look.image && look.image !== broken ? look.image : void 0;
  useGaze(ref, gaze);
  const common = {
    ref,
    className: poked ? "bt-mark ywf-mark bt-mark-poke" : "bt-mark ywf-mark",
    "data-shape": image ? "image" : shapeId(look.shape),
    "data-state": STATES.includes(state) ? state : "idle",
    "data-live": live ? "live" : void 0,
    "data-fidget": live ? FIDGETS[fnv1a(`${bot?.id ?? ""}:fidget`) % FIDGETS.length] : void 0,
    "data-gaze": gaze ? "" : void 0,
    "data-poke": pokeable ? "" : void 0,
    style: { width: size, height: size, ...live ? { "--bt-delay": `${-(fnv1a(String(bot?.id ?? "")) % 5e3) / 1e3}s`, "--bt-fidget-delay": `${-(fnv1a(`${bot?.id ?? ""}:when`) % 9e3) / 1e3}s` } : {} },
    role: label ? "img" : void 0,
    "aria-label": label,
    "aria-hidden": label ? void 0 : true,
    onClick: pokeable ? () => setPoked(true) : void 0,
    onAnimationEnd: poked ? (event) => {
      if (/^bt-poke/.test(event.animationName)) setPoked(false);
    } : void 0
  };
  if (image && bot?.avatar?.slot === void 0) return (0, import_react2.createElement)("span", common, (0, import_react2.createElement)("img", { className: "bt-mark-img", src: image, alt: "", draggable: false, onError: () => setBroken(image) }));
  if (bot && !given) {
    const slot = familySlot(bot);
    return (0, import_react2.createElement)("span", { ...common, "data-family": slot }, (0, import_react2.createElement)("svg", {
      viewBox: "0 0 100 100",
      className: size <= 32 ? "ds-char ywf-char ds-sm" : "ds-char ywf-char",
      "data-slot": slot,
      "data-state": STATES.includes(state) ? state : "idle",
      dangerouslySetInnerHTML: { __html: familyMarkup(slot, bot?.color) }
    }));
  }
  const box = shapeOf(look.shape).size;
  return (0, import_react2.createElement)("span", common, (0, import_react2.createElement)("svg", { viewBox: `0 0 ${box} ${box}`, dangerouslySetInnerHTML: { __html: characterMarkup(look.shape, look.color).replaceAll(MASK_ID, maskId.current) } }));
}
function StarIcon({ size = 8 }) {
  return (0, import_react2.createElement)(
    "svg",
    { width: size, height: size, viewBox: "0 0 10 10", "aria-hidden": true },
    (0, import_react2.createElement)("path", { d: "M5 .6l1.3 2.8 3 .3-2.3 2 .7 3L5 7.2 2.3 8.7l.7-3L.7 3.7l3-.3z", fill: "#fff" })
  );
}
function AdminStar() {
  return (0, import_react2.createElement)("span", { className: "bt-admin-star", role: "img", "aria-label": t("Admin") }, (0, import_react2.createElement)(StarIcon, { size: 7 }));
}
function MainStar() {
  return (0, import_react2.createElement)(
    "svg",
    { viewBox: "0 0 20 20", "aria-hidden": true },
    (0, import_react2.createElement)("path", { d: "M10 2.4l2.29 5.04 5.51.63-4.09 3.74 1.11 5.42L10 14.5l-4.82 2.73 1.11-5.42L2.2 8.07l5.51-.63z" })
  );
}
function useSettled(state) {
  const prev = (0, import_react2.useRef)(state);
  const [settled, setSettled] = (0, import_react2.useState)(false);
  (0, import_react2.useEffect)(() => {
    const was = prev.current;
    prev.current = state;
    if (state !== "idle") {
      setSettled(false);
      return void 0;
    }
    if (was === "idle" || was === "alert") return void 0;
    setSettled(true);
    const timer = setTimeout(() => setSettled(false), 1800);
    return () => clearTimeout(timer);
  }, [state]);
  return settled;
}
function BotAvatar({ bot, size, state = "idle", main, admin, badge = true, live = true, gaze = false, pokeable = false }) {
  const settled = useSettled(state);
  if (bot === void 0) return (0, import_react2.createElement)(BotMark, { size });
  const badgeKind = !badge ? null : state === "alert" ? "alert" : state !== "idle" && state !== "waiting" ? "working" : admin ? "admin" : main ? "main" : null;
  return (0, import_react2.createElement)(
    "span",
    { className: "bt-mark", style: { width: size, height: size, "--bt-size": `${size}px` } },
    (0, import_react2.createElement)(BotMark, { bot, size, state: settled ? "done" : state, live, gaze, pokeable }),
    badgeKind === "working" ? (0, import_react2.createElement)("span", { className: "bt-badge bt-badge-working", "aria-label": t("Working"), role: "img" }) : null,
    badgeKind === "alert" ? (0, import_react2.createElement)("span", { className: "bt-badge bt-badge-alert", "aria-label": t("Waiting for your answer"), role: "img" }, "?") : null,
    badgeKind === "admin" ? (0, import_react2.createElement)("span", { className: "bt-badge bt-badge-admin", "aria-label": t("Admin"), role: "img" }, (0, import_react2.createElement)(StarIcon)) : null,
    badgeKind === "main" ? (0, import_react2.createElement)("span", { className: "bt-badge bt-badge-main", "aria-label": t("Main Bot"), role: "img" }, (0, import_react2.createElement)(MainStar)) : null
  );
}
function clusterSeats(count, frame) {
  if (count === 1) return [[0, 0, frame]];
  if (count === 2) return [[0, 0, frame * 2 / 3], [frame / 3, frame / 3, frame * 2 / 3]];
  if (count === 3) {
    const size = frame * 5 / 9;
    const rest = frame - size;
    return [[rest / 2, 0, size], [0, rest, size], [rest, rest, size]];
  }
  const half = frame / 2;
  return [[0, 0, half], [half, 0, half], [0, half, half], [half, half, half]];
}
function RoomAvatar({ room: room2, roster, size = 36 }) {
  const members = room2.members.map((id) => roster.byId[id]).filter(Boolean);
  const people = members.length === 1 ? [members[0], null] : members;
  const seat = (bot, seatSize, key) => bot ? (0, import_react2.createElement)(BotMark, { key, bot, size: seatSize }) : (0, import_react2.createElement)("span", { key, className: "bt-cluster-you", style: { width: seatSize * 0.92, height: seatSize * 0.92, margin: seatSize * 0.04 } });
  if (people.length === 0) return (0, import_react2.createElement)(BotMark, { size });
  if (size <= 20 && people.length > 1) {
    return (0, import_react2.createElement)(
      "span",
      { className: "bt-stack", style: { "--bt-stack-size": `${size}px` } },
      people.slice(0, 3).map((bot, index) => seat(bot, size, bot?.id ?? `you-${index}`)),
      people.length > 3 ? (0, import_react2.createElement)("span", { className: "bt-stack-more" }, `+${people.length - 3}`) : null
    );
  }
  const seats = clusterSeats(Math.min(people.length, 4), size);
  const overflow = people.length > 4 ? people.length - 3 : 0;
  const gap = size / 14;
  const rings = seats.map(([x, y, s]) => ({ cx: x + s / 2, cy: y + s / 2, r: s * 0.48 + gap }));
  return (0, import_react2.createElement)(
    "span",
    { className: "bt-cluster", style: { width: size, height: size } },
    seats.map(([x, y, s], index) => {
      const holes2 = rings.slice(index + 1).filter((ring) => Math.hypot(ring.cx - x - s / 2, ring.cy - y - s / 2) < ring.r + s * 0.46).map((ring) => `radial-gradient(circle at ${ring.cx - x}px ${ring.cy - y}px,transparent ${ring.r}px,#000 ${ring.r + 0.5}px)`);
      const style = { left: x, top: y, width: s, height: s };
      if (holes2.length > 0) Object.assign(style, { WebkitMaskImage: holes2.join(","), maskImage: holes2.join(","), WebkitMaskComposite: "source-in", maskComposite: "intersect" });
      if (overflow > 0 && index === 3) {
        return (0, import_react2.createElement)("span", { key: "more", className: "bt-cluster-more", style: { ...style, width: s * 0.92, height: s * 0.92, margin: s * 0.04, fontSize: Math.max(8, Math.round(s * 0.36)) } }, `+${overflow}`);
      }
      const bot = people[index];
      return (0, import_react2.createElement)("span", { key: bot?.id ?? "you", style }, seat(bot, s));
    })
  );
}

