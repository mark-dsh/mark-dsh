// src/client/side-model.js
var SIDE_SOURCE = "mark-bot-side";
var SIDE_TOKEN = "/side ";
var GROUP_REFUSAL = "Side chat is only available in a Bot's private chat.";
var ATTACHMENT_REFUSAL = "/side does not take attachments.";
var EMPTY_REFUSAL = "Write a question after /side.";
var LOADING_REFUSAL = "马克 Bot is still loading this chat.";
function sideSurface(roster, sessionId) {
  if (!roster?.ready) return "unknown";
  if (roster.roomsById?.[sessionId]) return "group";
  if (roster.byId?.[sessionId]) return "bot";
  return "other";
}
function sideChatsOf(roster, botId) {
  const chats = roster?.sideChats?.[botId];
  return Array.isArray(chats) ? chats : [];
}
function parseSideLine(line) {
  const trimmed2 = String(line ?? "").trim();
  if (!trimmed2.startsWith("/")) return null;
  const gap = trimmed2.search(/\s/);
  const token = gap === -1 ? trimmed2 : trimmed2.slice(0, gap);
  if (token !== "/side") return null;
  const args = gap === -1 ? "" : trimmed2.slice(gap + 1);
  return { args, bare: args.trim() === "" };
}
function sideQueryMatches(query) {
  const head = String(query ?? "").trim().toLowerCase().split(/\s/, 1)[0] ?? "";
  return head === "" || "side".startsWith(head);
}
function matchSideSpace(roster, sessionId, token) {
  if (token !== "/side" || sideSurface(roster, sessionId) !== "bot") return void 0;
  return { claim: true };
}
function matchSideClaim(roster, sessionId, token) {
  if (token !== "/side" || sideSurface(roster, sessionId) !== "bot") return void 0;
  return true;
}
function liveRoster(roster) {
  if (typeof roster?.getSnapshot === "function" && typeof roster?.subscribe === "function") return roster;
  return void 0;
}
function readRoster(roster) {
  const live = liveRoster(roster);
  return live ? live.getSnapshot() : roster;
}
function abortError(signal) {
  if (signal?.reason instanceof Error) return signal.reason;
  return new Error("slash adjudication aborted");
}
function whenRosterReady(roster, signal) {
  const current = readRoster(roster);
  if (current?.ready) return Promise.resolve(current);
  const live = liveRoster(roster);
  if (!live) return Promise.reject(new Error(t(LOADING_REFUSAL)));
  return new Promise((resolve2, reject) => {
    if (signal?.aborted) {
      reject(abortError(signal));
      return;
    }
    let gate = true;
    let off = () => {
    };
    const stop = () => {
      off();
      off = () => {
      };
      signal?.removeEventListener("abort", onAbort);
    };
    const finish = () => {
      const next = live.getSnapshot();
      if (!next?.ready) return;
      stop();
      resolve2(next);
    };
    const onAbort = () => {
      stop();
      reject(abortError(signal));
    };
    if (signal) signal.addEventListener("abort", onAbort, { once: true });
    off = live.subscribe(() => {
      if (!gate) finish();
    });
    gate = false;
    finish();
  });
}
async function matchSideEnter(roster, sessionId, line, envelope2, signal) {
  const parsed = parseSideLine(line);
  if (!parsed) return void 0;
  const snap = readRoster(roster)?.ready ? readRoster(roster) : await whenRosterReady(roster, signal);
  const surface = sideSurface(snap, sessionId);
  if (surface === "other") return void 0;
  if (surface === "group") throw new Error(t(GROUP_REFUSAL));
  if (surface !== "bot") throw new Error(t(LOADING_REFUSAL));
  if ((envelope2?.attachments ?? 0) > 0) throw new Error(t(ATTACHMENT_REFUSAL));
  if (parsed.bare) throw new Error(t(EMPTY_REFUSAL));
  return { claim: true };
}
async function submitSide({ call: call2, roster, sessionId, args, attachments, open }) {
  const text = String(args ?? "").trim();
  if (sideSurface(roster, sessionId) === "group") throw new Error(t(GROUP_REFUSAL));
  if (Array.isArray(attachments) && attachments.length > 0) throw new Error(t(ATTACHMENT_REFUSAL));
  if (text === "") throw new Error(t(EMPTY_REFUSAL));
  const value = await call2("side-ask", { sessionId, recent: true, text });
  open?.(value?.chatId);
  return { kind: "success" };
}
var panelHasStrip = (canBrowse, tabCount, sideCount) => canBrowse === true && tabCount > 0 || sideCount > 0;
function stripMenuKeys({ canBrowse, canTerminal, canFiles }) {
  const keys = [];
  if (canBrowse === true) keys.push("new-tab");
  keys.push("side");
  const tail = [];
  if (canTerminal === true) tail.push("terminal");
  if (canFiles === true) tail.push("files");
  if (tail.length > 0) keys.push("sep");
  return [...keys, ...tail];
}
function drawerMenuKeys({ bot, room: room2, canBrowse, canTerminal, canFiles }) {
  const keys = [];
  if (bot === true && canBrowse === true) keys.push("browser");
  if (bot === true) keys.push("side");
  const tail = [];
  if (bot === true || room2 === true) {
    if (canTerminal === true) tail.push("terminal");
    if (canFiles === true) tail.push("files");
  }
  if (keys.length > 0 && tail.length > 0) keys.push("sep");
  return [...keys, ...tail];
}

