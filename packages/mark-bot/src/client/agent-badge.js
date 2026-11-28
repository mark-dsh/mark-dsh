// src/client/agent-badge.js
var import_react4 = require("react");
function AgentBadge({ engine, size = 15 }) {
  const logo = logoOf(engine);
  const style = { flexShrink: 0, marginLeft: 4, verticalAlign: -2 };
  if (logo?.kind === "image") {
    return (0, import_react4.createElement)("img", { src: logo.src, width: size, height: size, alt: "", title: logo.title, className: "bt-agent-badge", style: { ...style, borderRadius: 4 } });
  }
  if (logo?.kind === "path") {
    return (0, import_react4.createElement)(
      "svg",
      { width: size, height: size, viewBox: "0 0 24 24", className: "bt-agent-badge", role: "img", "aria-label": logo.title, style: { ...style, color: `#${logo.hex}` } },
      (0, import_react4.createElement)("title", null, logo.title),
      (0, import_react4.createElement)("path", { d: logo.d, fill: "currentColor" })
    );
  }
  const badge = badgeOf(engine);
  if (badge === void 0) return null;
  const [glyph, ink] = badge;
  return (0, import_react4.createElement)(
    "svg",
    {
      width: size,
      height: size,
      viewBox: "0 0 20 20",
      className: "bt-agent-badge",
      "aria-hidden": true,
      style: { ...style, color: inkFill(ink) }
    },
    (0, import_react4.createElement)("rect", { x: 1, y: 1, width: 18, height: 18, rx: 5, fill: "currentColor", fillOpacity: 0.16, stroke: "currentColor", strokeWidth: 1.4 }),
    (0, import_react4.createElement)("text", { x: 10, y: 13.6, textAnchor: "middle", fontSize: 7.5, fontWeight: 700, fill: "currentColor" }, glyph)
  );
}

