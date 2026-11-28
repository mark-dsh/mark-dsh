// src/client/agent-routes.js
var PREFIX = "local-";
var CUSTOM_PREFIX = `${PREFIX}acp-`;
var cliOf = (route) => typeof route === "string" && route.startsWith(PREFIX) ? route.slice(PREFIX.length) : void 0;
var AGENT_BADGES = {
  "devin-cli": ["DV", "violet"],
  "claude-code": ["CC", "tangerine"],
  "codex-cli": ["CX", "green"],
  "opencode": ["OC", "blue"],
  "cursor-cli": ["CU", "magenta"],
  "gemini-cli": ["GM", "yellow"],
  "grok-cli": ["GX", "graphite"],
  "cline": ["CL", "cyan"],
  "qwen-code": ["QW", "cobalt"],
  "goose": ["GS", "brown"]
};
var CUSTOM = ["AC", "rose"];
var logoOf = (engine) => cliOf(engine) === void 0 ? void 0 : AGENT_LOGOS[cliOf(engine)];
var badgeOf = (engine) => {
  if (typeof engine !== "string") return void 0;
  if (engine.startsWith(CUSTOM_PREFIX)) return CUSTOM;
  return cliOf(engine) === void 0 ? void 0 : AGENT_BADGES[cliOf(engine)];
};
var isLocalRoute = (ref) => badgeOf(String(ref ?? "").split("/")[0]) !== void 0;
var routeOf = (ref) => String(ref ?? "").split("/")[0];
function modelsFor(models, ref) {
  const list = models ?? [];
  return isLocalRoute(ref) ? list.filter((model) => routeOf(model.ref) === routeOf(ref)) : list.filter((model) => !isLocalRoute(model.ref));
}
function agentAvatar(engine) {
  const logo = logoOf(engine);
  if (logo?.kind === "image") return { image: logo.src };
  const badge = badgeOf(engine);
  if (badge === void 0) return void 0;
  const [glyph, ink] = badge;
  const mark2 = logo?.kind === "path" ? `<rect width="64" height="64" rx="16" fill="${INKS.black[1]}"/><g transform="translate(14 14) scale(1.5)"><path d="${logo.d}" fill="#${logo.hex}"/></g>` : `<rect width="64" height="64" rx="16" fill="${INKS[ink][0]}"/><text x="32" y="41" text-anchor="middle" font-size="26" font-weight="700" fill="${INKS.black[1]}" font-family="system-ui,sans-serif">${glyph}</text>`;
  const svg2 = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">${mark2}</svg>`;
  return { image: `data:image/svg+xml;base64,${btoa(unescape(encodeURIComponent(svg2)))}` };
}

