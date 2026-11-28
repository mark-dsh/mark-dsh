// src/client/at-menu.js
var BOTS_SOURCE = "mark-bot";
var CHATS_SOURCE = "mark-bot-chats";
var ROOM_ALL = ["all", "everyone", "所有人", "全体"];
var OTHER_CHATS_MAX = 8;
var conversationOf = (roster, sessionId) => {
  if (!roster.ready) return null;
  const room2 = roster.roomsById[sessionId];
  if (room2) return { room: room2 };
  const self = roster.byId[sessionId];
  return self ? { self } : null;
};
function mentionRows(roster, sessionId, query = "") {
  const here = conversationOf(roster, sessionId);
  if (here === null) return null;
  const bots = here.room ? here.room.members.map((id) => roster.byId[id]).filter(Boolean) : roster.bots.filter((bot) => bot.id !== here.self.id);
  const needle = query.trim().toLowerCase();
  const rows2 = bots.filter((bot) => bot.name.toLowerCase().includes(needle)).map((bot) => ({ bot, text: `@${bot.name} ` }));
  const everyone = t("Everyone");
  if (here.room && bots.length > 1 && [everyone, ...ROOM_ALL].some((word) => word.toLowerCase().startsWith(needle))) {
    rows2.push({ room: here.room, text: `@${everyone} ` });
  }
  return rows2;
}
function chatRows(roster, list, sessionId) {
  const here = conversationOf(roster, sessionId);
  if (here === null) return [];
  const byId = list?.byId ?? {};
  const bots = roster.bots.filter((bot) => bot.id !== here.self?.id).map((bot) => {
    const id = currentPart(bot);
    return { sessionId: id, label: t("Chat with {name}", { name: bot.name }), bot, updatedAt: byId[id]?.updatedAt };
  });
  const team = /* @__PURE__ */ new Set([
    ...roster.bots.flatMap((bot) => [bot.id, currentPart(bot), ...bot.parts ?? []]),
    ...roster.rooms.flatMap((room2) => [room2.id, room2.sessionId, ...room2.ownParts ?? [], ...room2.parts ?? []].filter((id) => id !== void 0))
  ]);
  const others = (list?.ids ?? []).map((id) => byId[id]).filter((row) => row !== void 0 && row.id !== sessionId && !team.has(row.id) && row.origin !== "subagent" && row.blank !== true).sort((a, b) => (b.updatedAt ?? 0) - (a.updatedAt ?? 0)).slice(0, OTHER_CHATS_MAX).map((row) => ({ sessionId: row.id, label: row.displayTitle || row.title || row.id, updatedAt: row.updatedAt }));
  return [...bots, ...others];
}
function sessionMention(sessionId, label) {
  let binary2 = "";
  for (const byte of new TextEncoder().encode(JSON.stringify(sessionId))) binary2 += String.fromCharCode(byte);
  const payload = btoa(binary2).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  return `@[${label.replace(/[\\\]]/g, (mark2) => `\\${mark2}`)}](dsh-session:${payload})`;
}
function atSources({ roster, sessions, launched, iconFor }) {
  const bots = {
    trigger: "@",
    name: BOTS_SOURCE,
    order: -20,
    showGroupTitle: false,
    async candidates(session, { query }) {
      return (mentionRows(roster.getSnapshot(), session.sessionId, query) ?? []).map((row) => ({
        name: row.bot ? row.bot.name : t("Everyone"),
        ...row.bot?.role ? { description: row.bot.role } : {},
        ...row.room ? { description: t("{count} members", { count: row.room.members.length }) } : {},
        icon: iconFor(row),
        section: t("Bots"),
        value: row.text
      }));
    },
    onPick: ({ candidate }) => candidate.value ? { text: candidate.value } : void 0
  };
  const chats = {
    trigger: "@",
    name: CHATS_SOURCE,
    order: -10,
    showGroupTitle: false,
    async candidates(session) {
      if (!launched(session.sessionId)) return [];
      return chatRows(roster.getSnapshot(), sessions.list.getSnapshot(), session.sessionId).map((row) => ({
        name: row.bot ? row.bot.name : row.label,
        ...row.updatedAt ? { description: relativeShort(row.updatedAt) } : {},
        icon: row.bot ? iconFor(row) : "session",
        section: row.bot ? t("Bots") : t("Conversations"),
        value: JSON.stringify({ sessionId: row.sessionId, label: row.label })
      }));
    },
    onPick({ candidate }) {
      const { sessionId, label } = JSON.parse(candidate.value);
      const mention = sessionMention(sessionId, label);
      return { insert: { source: CHATS_SOURCE, ref: mention, label, appearance: "session", clipboardText: mention } };
    },
    codec: { clipboardText: (ref) => ref, serialize: (ref) => Promise.resolve(ref) }
  };
  return [bots, chats];
}

