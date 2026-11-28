// src/client/themes.js
var THEME_KEYS = ["bg", "sidebar", "bubble", "card", "text", "user", "userText", "accent"];
var THEMES = {
  deepseek: {
    label: "DeepSeek",
    light: { bg: "#fcfcfc", sidebar: "#f7f7f7", bubble: "#eeeeee", card: "#ffffff", text: "#141414", user: "#070707", userText: "#fcfcfc", accent: "#4d6bfe" },
    dark: { bg: "#141414", sidebar: "#1b1b1b", bubble: "#262626", card: "#1f1f1f", text: "#f2f2f2", user: "#f2f2f2", userText: "#141414", accent: "#5b7bff" }
  },
  mono: {
    label: "Mono",
    light: { bg: "#ffffff", sidebar: "#f9f9f9", bubble: "#f0f0f0", card: "#ffffff", text: "#0d0d0d", user: "#0d0d0d", userText: "#ffffff", accent: "#0d0d0d" },
    dark: { bg: "#0f0f0f", sidebar: "#171717", bubble: "#242424", card: "#1c1c1c", text: "#f4f4f4", user: "#f4f4f4", userText: "#0f0f0f", accent: "#f4f4f4" }
  },
  paper: {
    label: "Paper",
    light: { bg: "#faf9f5", sidebar: "#f3f0e8", bubble: "#ebe7dc", card: "#ffffff", text: "#1f1e1b", user: "#2b2a26", userText: "#faf9f5", accent: "#d97757" },
    dark: { bg: "#1f1e1b", sidebar: "#262521", bubble: "#34322d", card: "#2a2925", text: "#f3f0e8", user: "#f3f0e8", userText: "#1f1e1b", accent: "#e08a6d" }
  },
  moonlight: {
    label: "Moonlight",
    light: { bg: "#f7f9fc", sidebar: "#eef2f8", bubble: "#e5ebf5", card: "#ffffff", text: "#121826", user: "#1e3a8a", userText: "#ffffff", accent: "#1e86ff" },
    dark: { bg: "#0b1020", sidebar: "#10172a", bubble: "#1a2340", card: "#141c33", text: "#e8edf7", user: "#3b6fd8", userText: "#ffffff", accent: "#4f9dff" }
  }
};
var DARK_INK = "#141414";
var accentInk = (accent) => (luminance(accent) + 0.05) ** 2 > 1.05 * (luminance(DARK_INK) + 0.05) ? DARK_INK : "#ffffff";
var rgba = (hex, alpha) => `rgba(${[1, 3, 5].map((index) => parseInt(hex.slice(index, index + 2), 16)).join(",")},${alpha})`;
function themeVars(mode, dark, accent = mode.accent) {
  return {
    "--bt-ink": mode.text,
    "--bt-ink-2": rgba(mode.text, 0.6),
    "--bt-ink-3": rgba(mode.text, 0.36),
    "--bt-bubble": mode.bubble,
    "--bt-sidebar": mode.sidebar,
    "--bt-main": mode.bg,
    "--bt-card": mode.card,
    "--bt-line": rgba(mode.text, 0.08),
    "--bt-line-2": rgba(mode.text, 0.15),
    "--bt-hover": dark ? "rgba(160,160,160,.12)" : "rgba(119,119,119,.09)",
    "--bt-active": dark ? "rgba(160,160,160,.2)" : "rgba(119,119,119,.17)",
    "--bt-accent": accent,
    "--bt-accent-ink": accentInk(accent),
    "--bt-user": mode.user,
    "--bt-user-ink": mode.userText,
    "--bt-tag-bg": rgba(mode.text, dark ? 0.09 : 0.06),
    "--bt-tag-ink": rgba(mode.text, 0.58)
  };
}
var declarations = (vars) => Object.entries(vars).map(([name, value]) => `${name}:${value}`).join(";");
var darkAccent = (accent) => {
  const ink = ACCENT_INKS.find((id) => INKS[id][0] === accent);
  return ink === void 0 ? accent : INKS[ink][1];
};
var themeCss = (theme, accent) => `html body{${declarations(themeVars(theme.light, false, accent ?? theme.light.accent))}}
html body[data-ds-dark-theme]{${declarations(themeVars(theme.dark, true, darkAccent(accent) ?? theme.dark.accent))}}
${theme.css ?? ""}`;
var shellTokens = ({ light, dark }) => ({
  "--dsw-alias-bg-base": { light: light.bg, dark: dark.bg },
  "--dsw-specific-sidebar-fill": { light: light.sidebar, dark: dark.sidebar },
  "--dsw-specific-input-major": { light: light.bg, dark: dark.sidebar },
  "--dsw-alias-label-primary": { light: light.text, dark: dark.text },
  "--dsw-alias-label-secondary": { light: rgba(light.text, 0.74), dark: rgba(dark.text, 0.74) },
  "--dsw-alias-label-tertiary": { light: rgba(light.text, 0.6), dark: rgba(dark.text, 0.6) }
});
var customThemes = {};
var registry = createSource(0);
var isPoint = (point) => Array.isArray(point) && point.length === 2 && point.every(Number.isFinite);
function registerShape(id, shape) {
  if (typeof id !== "string" || !/^[a-z][\w-]{0,31}$/.test(id)) throw new Error("Shape ids are lowercase words");
  if (typeof shape?.body !== "function" || typeof shape.body("#000") !== "string") throw new Error("A shape needs body(paint) returning SVG markup");
  const at = shape.eyes?.at;
  if (!Array.isArray(at) || at.length !== 2 || !at.every(isPoint)) throw new Error("A shape needs eyes.at: two [x, y] points");
  const size = Number.isFinite(shape.size) && shape.size > 0 ? shape.size : 100;
  const pick2 = (key, fallback) => Number.isFinite(shape.eyes[key]) ? shape.eyes[key] : fallback;
  const eyes = at.map(([x, y]) => [x, y, pick2("w", size * 0.1), pick2("h", size * 0.23), pick2("tilt", -27)]);
  const previous = SHAPES[id];
  SHAPES[id] = {
    label: String(shape.label ?? id),
    size,
    body: shape.body,
    eyes,
    ...typeof shape.wrap === "string" ? { wrap: shape.wrap } : {}
  };
  const refresh = () => {
    markupCache.clear();
    maskCache.delete(id);
    registry.set((value) => value + 1);
  };
  refresh();
  return () => {
    if (previous) SHAPES[id] = previous;
    else delete SHAPES[id];
    refresh();
  };
}
function registerTheme(id, theme) {
  if (typeof id !== "string" || !/^[a-z][\w-]{0,31}$/.test(id)) throw new Error("Theme ids are lowercase words");
  for (const mode of ["light", "dark"]) {
    for (const key of THEME_KEYS) if (!isHex(theme?.[mode]?.[key])) throw new Error(`Theme ${mode}.${key} must be a #rrggbb color`);
  }
  const previous = customThemes[id];
  customThemes[id] = { label: String(theme.label ?? id), light: theme.light, dark: theme.dark, css: typeof theme.css === "string" ? theme.css : "" };
  registry.set((value) => value + 1);
  return () => {
    if (previous) customThemes[id] = previous;
    else delete customThemes[id];
    registry.set((value) => value + 1);
  };
}
var allThemes = () => ({ ...THEMES, ...customThemes });
var MESSAGE_WIDTH = { min: 50, max: 100, step: 5 };
var percent = (value, initial) => Number.isInteger(value) && value >= MESSAGE_WIDTH.min && value <= MESSAGE_WIDTH.max ? value : initial;
var layoutOf = (prefs) => prefs?.layout === "flat" ? "flat" : "bubble";
var thinkingShown = (prefs) => prefs?.thinking === true;
var widthOf = (prefs) => percent(prefs?.width, 80);
var flatWidthOf = (prefs) => percent(prefs?.flatWidth, 100);

// src/shared/mentions.js
var ALL_WORDS = ["all", "everyone", "所有人", "全体"];
var USER_NAMES = ["user", "you"];
var speakerOf = (line) => line.botId !== void 0 && USER_NAMES.includes(String(line.who ?? "").trim().toLowerCase()) ? `Bot "${line.who}"` : line.who;
var NAME_GOES_ON = /^(?:[a-z0-9_\-/\\]|\.[a-z0-9_-])/i;
var ADDRESS_BEFORE = /[a-z0-9_./]/i;
var LITERAL = /```[\s\S]*?(?:```|$)|`[^`\n]*`|\[[^\]\n]*\]\([^)\s]*(?:\s+(?:"[^"\n]*"|'[^'\n]*'))?\)/g;
var fitsAt = (text, at, word) => text.slice(at, at + word.length).toLowerCase() === word.toLowerCase() && !NAME_GOES_ON.test(text.slice(at + word.length));
var overlaps = (spans, start, end) => spans.some((span) => start < span.end && span.start < end);
function nameProblem(name) {
  const text = String(name ?? "").trim();
  if (text === "") return "A Bot needs a name";
  if (/[@`\r\n]/.test(text)) return "A Bot name cannot contain @, ` or a line break";
  if (ALL_WORDS.includes(text.toLowerCase())) return `"${text}" calls everyone in a group, so it cannot be a Bot name`;
  if (USER_NAMES.includes(text.toLowerCase())) return `"${text}" stands for the user in a chat, so it cannot be a Bot name`;
  return void 0;
}
function referenceSpans(text, labels = []) {
  const spans = [];
  for (const label of [...labels].sort((a, b) => b.length - a.length)) {
    const mention = `@${label}`;
    for (let at = text.indexOf(mention); at !== -1; at = text.indexOf(mention, at + 1)) {
      const end = at + mention.length;
      if (at > 0 && ADDRESS_BEFORE.test(text[at - 1]) || NAME_GOES_ON.test(text.slice(end)) || overlaps(spans, at, end)) continue;
      spans.push({ start: at, end, label });
      break;
    }
  }
  return spans.sort((a, b) => a.start - b.start);
}
function mentionSpans(text, bots, { references = [] } = {}) {
  const value = String(text ?? "");
  const skip = [
    ...[...value.matchAll(LITERAL)].map((match) => ({ start: match.index, end: match.index + match[0].length })),
    ...referenceSpans(value, references)
  ];
  const byLength = bots.filter((bot) => bot?.name).sort((a, b) => b.name.length - a.name.length);
  const spans = [];
  for (let at = value.indexOf("@"); at !== -1; at = value.indexOf("@", at + 1)) {
    if (at > 0 && ADDRESS_BEFORE.test(value[at - 1]) || overlaps(skip, at, at + 1)) continue;
    const bot = byLength.find((candidate) => fitsAt(value, at + 1, candidate.name));
    const all = bot ? void 0 : ALL_WORDS.find((word) => fitsAt(value, at + 1, word));
    if (!bot && !all) continue;
    const end = at + 1 + (bot ? bot.name.length : all.length);
    spans.push(bot ? { start: at, end, bot } : { start: at, end, all: true });
    at = end - 1;
  }
  return spans;
}

