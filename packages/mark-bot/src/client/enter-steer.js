// src/client/enter-steer.js
var steerable = (input) => input !== void 0 && input.phase === "plain" && input.draft.trim() === "" && input.attachmentIds.length === 0 && input.queue.some((message) => message.source?.kind === "user");
var enterSteers = (event, input) => event.key === "Enter" && !event.shiftKey && !event.ctrlKey && !event.metaKey && !event.altKey && !event.getModifierState?.("AltGraph") && !event.isComposing && event.keyCode !== 229 && !event.repeat && steerable(input);
var steerQueued = async (session) => {
  try {
    const queued = session.projections.faceOf("inbox").getSnapshot()?.["next-turn"] ?? [];
    for (const item of queued) {
      if (item.source?.kind !== "user") continue;
      const result = await session.updateQueue(item.id, { kind: "steer" });
      if (result.ok) continue;
      return result.error.code === "session/steer-unavailable" || result.error.code === "session/queue-item-not-found" ? "done" : "failed";
    }
    return "done";
  } catch {
    return "failed";
  }
};

