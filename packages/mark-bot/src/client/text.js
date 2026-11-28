// src/client/text.js
var MENTION_ORIGIN = "https://bots.local/";
function linkMentions(text, bots, selfId) {
  if (!text || !text.includes("@")) return text;
  let out = "";
  let cursor = 0;
  for (const span of mentionSpans(text, bots)) {
    if (!span.bot || span.bot.id === selfId) continue;
    out += `${text.slice(cursor, span.start)}[${text.slice(span.start + 1, span.end).replace(/[[\]\\]/g, "\\$&")}](${MENTION_ORIGIN}${span.bot.id})`;
    cursor = span.end;
  }
  return cursor === 0 ? text : out + text.slice(cursor);
}
function mentionTarget(event) {
  const anchor = event.target instanceof Element ? event.target.closest(`a[href^="${MENTION_ORIGIN}"]`) : null;
  return anchor ? anchor.getAttribute("href").slice(MENTION_ORIGIN.length) : null;
}
function clock(ms) {
  return new Date(ms).toLocaleTimeString(dateLocale(), { hour: "numeric", minute: "2-digit" });
}
var midnight = (value) => new Date(value.getFullYear(), value.getMonth(), value.getDate()).getTime();
var daysBefore = (date, now) => Math.round((midnight(new Date(now)) - midnight(date)) / 864e5);
function dayLabel(ms) {
  const date = new Date(ms);
  const today = /* @__PURE__ */ new Date();
  const sameDay = date.toDateString() === today.toDateString();
  return sameDay ? t("Today {time}", { time: clock(ms) }) : `${date.toLocaleDateString(dateLocale(), { weekday: "short", month: "short", day: "numeric" })} ${clock(ms)}`;
}
function clockLabel(time, now = Date.now()) {
  const date = new Date(time);
  const days = daysBefore(date, now);
  const stamp = clock(time);
  if (days === 0) return t("Today {time}", { time: stamp });
  if (days === 1) return t("Yesterday {time}", { time: stamp });
  const sameYear = date.getFullYear() === new Date(now).getFullYear();
  return `${date.toLocaleDateString(dateLocale(), { weekday: "short", month: "short", day: "numeric", ...sameYear ? {} : { year: "numeric" } })} ${stamp}`;
}
function messageClock(time, now = Date.now()) {
  return daysBefore(new Date(time), now) === 0 ? clock(time) : clockLabel(time, now);
}
function relativeShort(ms) {
  const diff = Math.max(0, Date.now() - ms);
  if (diff < 6e4) return t("just now");
  if (diff < 36e5) return t("{n} min", { n: Math.floor(diff / 6e4) });
  if (diff < 864e5) return t("{n} h", { n: Math.floor(diff / 36e5) });
  if (diff < 30 * 864e5) return t("{n} d", { n: Math.floor(diff / 864e5) });
  return new Date(ms).toLocaleDateString(dateLocale(), { month: "short", day: "numeric" });
}
function elapsedLabel(ms) {
  const total = Math.max(0, Math.floor(ms / 1e3));
  const hours = Math.floor(total / 3600);
  return `${hours > 0 ? `${hours}h ` : ""}${total >= 60 ? `${Math.floor(total / 60) % 60}m ` : ""}${total % 60}s`;
}
var contentText = (content) => (content ?? []).filter((block) => block?.type === "text").map((block) => block.text).join("\n");
var HEADER = /^\[(Message from|Reply from|Group chat|Group post from|Bot team setup|Handoff · part|Secret card)(?:[^\r\n]*\]\r?\n|[^\]\r\n]*\])/;
var currentPart = (bot) => bot.sessionId ?? bot.id;
function reminderPrompts(text) {
  const one = /^reminder_prompt_json: (.*)$/m.exec(text);
  const batch = /^reminders_json: (.*)$/m.exec(text);
  try {
    const prompts = [...one ? [JSON.parse(one[1])] : [], ...batch ? JSON.parse(batch[1]).map((entry) => entry.reminder_prompt) : []];
    return prompts.filter((prompt) => typeof prompt === "string" && prompt.trim() !== "");
  } catch {
    return [];
  }
}
var stripHeader = (text) => text.replace(HEADER, "");
function latestMemoryChange(news, ids) {
  const at = (id) => news?.[id]?.seen ? news[id].at ?? 0 : 0;
  return ids.reduce((best, id) => at(id) > at(best) ? id : best, ids[0] ?? null);
}
function summaryBlocks(text) {
  const blocks = [];
  let paragraph = [];
  const flush = () => {
    if (paragraph.length > 0) blocks.push({ kind: "p", text: paragraph.join(" ") });
    paragraph = [];
  };
  for (const raw of String(text ?? "").split("\n")) {
    const line = raw.trim().replace(/\*\*|__/g, "");
    const heading = /^#{1,6}\s+(.+)$/.exec(line);
    if (heading) {
      flush();
      blocks.push({ kind: "h", text: heading[1].trim() });
    } else if (line === "") {
      flush();
    } else {
      paragraph.push(line.replace(/^[-*•]\s+/, ""));
    }
  }
  flush();
  return blocks;
}
function isHiddenTurn(roster, sessionId, turn) {
  if (sessionId === void 0 || turn === void 0) return false;
  return (roster.exchangeTurns[sessionId] ?? []).includes(turn);
}
var toolName = (root) => root.name || root.call?.name;
function toolArgs(root) {
  if (typeof root.args?.text === "function") {
    return { text: (key) => root.args.text(key) ?? void 0, value: (key) => typeof root.args.value === "function" ? root.args.value(key) : void 0 };
  }
  let parsed;
  const object = () => {
    if (parsed === void 0) {
      try {
        parsed = JSON.parse(root.argsRaw ?? root.call?.argsRaw ?? "");
      } catch {
        parsed = null;
      }
      if (typeof parsed !== "object" || Array.isArray(parsed)) parsed = null;
    }
    return parsed;
  };
  return {
    text: (key) => {
      const value = object()?.[key];
      return typeof value === "string" ? value : void 0;
    },
    value: (key) => object()?.[key]
  };
}
var RELAY_ROLES = /* @__PURE__ */ new Set(["request", "reply", "stopped"]);
var isRelayContext = (data) => {
  const source = data?.source;
  if (source === null || typeof source !== "object" || source.kind !== "bot" || source.handoff === true) return false;
  if (source.deferred === true || source.resumed === true || source.retried === true) return false;
  return RELAY_ROLES.has(source.role) && typeof source.senderSessionId === "string";
};
var stepShows = (step) => (step?.blocks ?? []).some((block) => {
  if (block === void 0 || block.kind === "tool-call") return false;
  return block.kind === "text" || block.kind === "reasoning" ? String(block.text ?? "").trim() !== "" : true;
});
var stepHasReasoning = (step) => (step?.blocks ?? []).some((block) => block?.kind === "reasoning" && String(block.text ?? "").trim() !== "");
var relayPart = (data, groupPart) => groupPart === void 0 || (stepHasReasoning(data) ? groupPart === "reasoning" : groupPart === "response");
function relaysBefore(contexts, steps, step) {
  const index = steps.findIndex((entry) => entry?.step === step?.step);
  if (index === -1) return [];
  let prev = -Infinity;
  for (let cursor = index - 1; cursor >= 0; cursor -= 1) {
    if (stepShows(steps[cursor])) {
      prev = steps[cursor].time;
      break;
    }
  }
  return (contexts ?? []).filter((data) => isRelayContext(data) && typeof data.time === "number" && data.time >= prev && data.time < step.time);
}
function commRunOf(order, peers, turn, hiddenTurns = []) {
  const turns = [];
  for (const entry of order) {
    const peer = peers[entry];
    const hidden = hiddenTurns.includes(entry);
    if (hidden && peer === void 0) continue;
    turns.push({ turn: entry, peer, hidden });
  }
  const at = turns.findIndex((entry) => entry.turn === turn);
  if (at === -1 || turns[at].peer === void 0) return null;
  const previous = turns[at - 1];
  if (previous?.peer !== void 0 && previous.hidden) return "folded";
  let count = 0;
  const peerIds = [];
  for (let index = at; index < turns.length; index += 1) {
    const entry = turns[index];
    if (entry.peer === void 0 || index > at && !turns[index - 1].hidden) break;
    count += entry.hidden ? 2 : 1;
    if (!peerIds.includes(entry.peer)) peerIds.push(entry.peer);
  }
  return { count, peerIds };
}
function previewOf(list, id, hiddenTurns = []) {
  const outline = list.projectionsBySession?.[id]?.values?.turnOutline ?? list.byId[id]?.projectionValues?.turnOutline;
  if (!Array.isArray(outline)) return "";
  for (let index = outline.length - 1; index >= 0; index -= 1) {
    const entry = outline[index];
    if (hiddenTurns.includes(entry.turn)) continue;
    const text = entry.response || entry.prompt || "";
    if (text !== "") return stripHeader(text).replace(/\s+/g, " ").trim();
  }
  return "";
}
var formatTokens = (count) => count >= 1e6 ? `${(count / 1e6).toFixed(1)}M` : count >= 1e3 ? `${(count / 1e3).toFixed(1)}K` : String(count);
function usageOf(list, ids) {
  let input = 0;
  let cacheRead = 0;
  let output = 0;
  for (const id of ids) {
    const usage = list.projectionsBySession?.[id]?.values?.tokenUsage;
    if (!usage) continue;
    input += (usage.uncachedInputTokens ?? 0) + (usage.cacheReadTokens ?? 0) + (usage.cacheWriteTokens ?? 0);
    cacheRead += usage.cacheReadTokens ?? 0;
    output += usage.outputTokens ?? 0;
  }
  if (input + output === 0) return "";
  const hit = input > 0 ? Math.round(cacheRead / input * 100) : 0;
  return t("{tokens} tok · Cache hit {hit}%", { tokens: formatTokens(input + output), hit });
}
function percentText(part, whole) {
  if (part >= whole) return "100";
  for (let places = 0; places < 3; places += 1) {
    const text = (part / whole * 100).toFixed(places);
    if (Number(text) < 100) return text;
  }
  return "99.99";
}
function runStatsOf(values) {
  const stats = values?.sessionStats;
  const usage = values?.tokenUsage;
  const pressure = values?.contextPressure;
  const shown = [];
  if (stats?.turns > 0) shown.push({ key: "turns", text: stats.turns === 1 ? t("1 turn") : t("{count} turns", { count: stats.turns }) });
  if (stats?.decodeMs > 0 && stats.decodeTokens > 0) {
    const speed = stats.decodeTokens / (stats.decodeMs / 1e3);
    shown.push({ key: "speed", text: t("{speed} tok/s", { speed: speed >= 10 ? Math.round(speed) : Math.round(speed * 10) / 10 }) });
  }
  const prompt = (usage?.uncachedInputTokens ?? 0) + (usage?.cacheReadTokens ?? 0) + (usage?.cacheWriteTokens ?? 0);
  if (prompt > 0) shown.push({ key: "cache", text: t("Cache hit {hit}%", { hit: percentText(usage.cacheReadTokens ?? 0, prompt) }) });
  const used = pressure?.projectedTokens ?? pressure?.pressureTokens;
  if (Number.isFinite(used) && pressure.contextWindow > 0) {
    shown.push({
      key: "context",
      text: t("Context {percent}%", { percent: Math.min(100, Math.round(used / pressure.contextWindow * 100)) }),
      title: t("{used} of {total} tokens of context in use", { used: formatTokens(used), total: formatTokens(pressure.contextWindow) })
    });
  }
  return shown;
}

