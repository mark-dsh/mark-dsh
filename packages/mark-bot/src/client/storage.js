// src/client/storage.js
var STORAGE = {
  unread: "mark-bot:unread",
  reactions: "mark-bot:reactions",
  seen: "mark-bot:seen",
  prefs: "mark-bot:prefs",
  surface: "mark-bot:surface",
  agentSessions: "mark-bot:agent-sessions",
  browserWidth: "mark-bot:browser-width",
  sidebar: "mark-bot:sidebar",
  browsers: "mark-bot.browser.v2"
};
var LEGACY_PREFIXES = ["dsh-bot:", "dsh-bot-team:"];
var LEGACY_BROWSER_KEYS = ["mark-bot.browser.v1", "dsh-bot.browser.v1"];
var LEGACY_THEMES = { grok: "mono" };
function legacyKeys(key) {
  if (key === STORAGE.browsers) return LEGACY_BROWSER_KEYS;
  const name = key.slice(key.indexOf(":") + 1);
  return LEGACY_PREFIXES.map((prefix) => `${prefix}${name}`);
}
var migrateBrowsers = (storage) => {
  if (storage.getItem(STORAGE.browsers) !== null) {
    for (const key of LEGACY_BROWSER_KEYS) storage.removeItem(key);
    return;
  }
  for (const key of LEGACY_BROWSER_KEYS) {
    try {
      const value = storage.getItem(key);
      if (value === null) continue;
      const previous = JSON.parse(value) ?? {};
      const tabs = Object.fromEntries(Object.entries(previous).filter(([, page]) => page && typeof page === "object").map(([botId, page]) => {
        const tab = { id: `v1-${botId}`, url: page.url ?? "", title: page.title ?? "" };
        return [botId, { tabs: [tab], active: tab.id }];
      }));
      storage.setItem(STORAGE.browsers, JSON.stringify(tabs));
      for (const earlier of LEGACY_BROWSER_KEYS) storage.removeItem(earlier);
      return;
    } catch {
    }
  }
};
function migrateStorage(storage = globalThis.localStorage) {
  for (const key of Object.values(STORAGE)) {
    if (key === STORAGE.browsers) continue;
    for (const legacy of legacyKeys(key)) {
      try {
        const value = storage.getItem(legacy);
        if (value !== null && storage.getItem(key) === null) storage.setItem(key, value);
        storage.removeItem(legacy);
      } catch {
      }
    }
  }
  try {
    migrateBrowsers(storage);
  } catch {
  }
  try {
    const prefs = JSON.parse(storage.getItem(STORAGE.prefs) ?? "null");
    if (prefs && Object.hasOwn(LEGACY_THEMES, prefs.theme ?? "")) {
      storage.setItem(STORAGE.prefs, JSON.stringify({ ...prefs, theme: LEGACY_THEMES[prefs.theme] }));
    }
  } catch {
  }
}

