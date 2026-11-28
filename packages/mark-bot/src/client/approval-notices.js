// src/client/approval-notices.js
function noticeApprovals({ work, roster, shownSession, openSession, since = Date.now() }) {
  const told = /* @__PURE__ */ new Set();
  const notify = () => {
    const approvals = work.getSnapshot().approvals ?? [];
    for (const id of told) {
      if (!approvals.some((entry) => entry.id === id)) told.delete(id);
    }
    if (typeof Notification !== "function" || Notification.permission !== "granted") return;
    for (const entry of approvals) {
      if (told.has(entry.id)) continue;
      told.add(entry.id);
      if ((entry.at ?? 0) < since) continue;
      const place = entry.roomId ?? entry.sessionId;
      if (document.visibilityState === "visible" && shownSession() === place) continue;
      const { byId, roomsById } = roster.getSnapshot();
      const room2 = entry.roomId ? roomsById[entry.roomId] : void 0;
      const note = new Notification(t("{name} is waiting for your approval", { name: byId[entry.botId]?.name ?? t("A Bot") }), {
        body: [room2?.name, entry.tool].filter(Boolean).join(" · "),
        tag: `mark-bot-approval-${entry.id}`
      });
      note.onclick = () => {
        window.focus();
        openSession(entry.roomId ?? entry.botId);
        note.close();
      };
    }
  };
  notify();
  return work.subscribe(notify);
}

