// src/client/turn-reasoning.js
function turnReasoning(steps, current) {
  const members = steps.length ? steps : [current];
  if (members.findLast((step) => stepReasoning(step) !== "")?.step !== current.step) return "";
  return members.map(stepReasoning).filter(Boolean).join("\n\n");
}
function opensReply(steps, current, withReasoning = true) {
  const members = steps.length ? steps : [current];
  const reasoner = withReasoning ? members.findLast((step) => stepReasoning(step) !== "") : void 0;
  return members.find((step) => texts(step).length > 0 || step === reasoner)?.step === current.step;
}
var thinkingStep = (steps) => steps.find(thinkingLive);
var thinkingLive = (step) => step.status === "running" && texts(step).length === 0 && step.blocks.some((block) => block.kind === "reasoning");
var texts = (step) => step.blocks.filter((block) => block.kind === "text" && block.text.trim() !== "");
var visibleReasoning = (text) => {
  if (text[0] !== "<") return text;
  if ("<signature>".startsWith(text)) return "";
  if (!text.startsWith("<signature>")) return text;
  const end = text.indexOf("</signature>");
  return end === -1 ? "" : text.slice(end + "</signature>".length).replace(/^(\r?\n)+/, "");
};
var ACTIVITY = "▸ ";
var isActivity = (line) => line.startsWith(ACTIVITY);
var reasoningText = (step) => step.blocks.filter((block) => block.kind === "reasoning").map((block) => visibleReasoning(block.text)).join("\n");
var stepReasoning = (step) => reasoningText(step).split("\n").filter((line) => !isActivity(line)).join("\n").trim();
var stepActivity = (step) => reasoningText(step).split("\n").filter(isActivity).map((line) => line.slice(ACTIVITY.length).trim()).filter(Boolean);

// src/shared/group-replies.js
function relayRange(text) {
  try {
    const value = JSON.parse(text);
    if (Number.isInteger(value?.from)) return { from: value.from, ...Number.isInteger(value.to) ? { to: value.to } : {}, ...typeof value.anchor === "string" ? { anchor: value.anchor } : {} };
  } catch {
  }
  return void 0;
}
var RELAY_LIST = /"replies"\s*:\s*\[/;
var PRUNE_MARKER = /\[\.\.\. tool result middle pruned \.\.\.\]/;
function parseReplies(text) {
  try {
    return { replies: JSON.parse(text).replies ?? [], broken: false };
  } catch {
  }
  const replies = [];
  const head = RELAY_LIST.exec(text);
  if (head) {
    for (const piece of text.slice(head.index + head[0].length).split(PRUNE_MARKER)) {
      const first = piece.indexOf('{"');
      if (first !== -1) scanReplies(piece, first, replies);
    }
  }
  return { replies, broken: true };
}
function scanReplies(text, start, replies) {
  let depth = 0;
  let from = -1;
  let inString = false;
  let escaped = false;
  for (let i = start; i < text.length; i += 1) {
    const ch = text[i];
    if (inString) {
      if (escaped) escaped = false;
      else if (ch === "\\") escaped = true;
      else if (ch === '"') inString = false;
      continue;
    }
    if (ch === '"') {
      inString = true;
      continue;
    }
    if (ch === "{") {
      if (depth === 0) from = i;
      depth += 1;
    } else if (ch === "}") {
      depth -= 1;
      if (depth === 0 && from >= 0) {
        try {
          replies.push(JSON.parse(text.slice(from, i + 1)));
        } catch {
        }
        from = -1;
      }
    } else if (ch === "]" && depth === 0) break;
  }
}
function stackReplies(replies) {
  const items = [];
  replies.forEach((reply, index) => {
    const last = items.at(-1);
    if (reply.kind === void 0 && last?.reply.kind === void 0 && last?.reply.botId === reply.botId) {
      last.texts.push(reply.text);
      last.time = reply.time;
      last.duration = reply.duration;
    } else items.push({ reply, index, texts: reply.kind === void 0 ? [reply.text] : [], time: reply.time, duration: reply.duration });
  });
  return items;
}

