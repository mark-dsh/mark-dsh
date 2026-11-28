// src/client/sources.js
function createSource(initial) {
  let value = initial;
  const listeners2 = /* @__PURE__ */ new Set();
  return {
    getSnapshot: () => value,
    subscribe: (listener) => {
      listeners2.add(listener);
      return () => {
        listeners2.delete(listener);
      };
    },
    set(next) {
      const resolved = typeof next === "function" ? next(value) : next;
      if (resolved === value) return;
      value = resolved;
      for (const listener of [...listeners2]) listener();
    }
  };
}
var EMPTY_ROSTER = { revision: -1, mainBotId: null, mainBotIds: [], bots: [], rooms: [], agents: [], sections: [], exchangeTurns: {}, questions: {}, btwCards: {}, sideChats: {}, learning: {}, secrets: [], capabilities: [], capabilityStatuses: {}, phone: null, secretRequests: {}, models: [], defaultModel: null, modelsKey: null, prefs: {}, byId: {}, roomsById: {}, agentsById: {}, agentOf: {}, ready: false };
var isMainOf = (roster, id) => id !== void 0 && (roster.mainBotIds ?? []).includes(id);
function indexRoster(value) {
  const byId = {};
  for (const bot of value.bots) {
    for (const id of [...bot.parts ?? [], bot.sessionId ?? bot.id, bot.id]) byId[id] = bot;
  }
  const roomsById = {};
  for (const room2 of value.rooms) {
    for (const id of [room2.id, room2.sessionId, ...room2.ownParts ?? []]) roomsById[id] = room2;
  }
  const agentsById = {};
  const agentOf = {};
  for (const agent of value.agents ?? []) {
    agentsById[agent.id] = agent;
    for (const sessionId of agent.sessions ?? []) agentOf[sessionId] = agent.id;
  }
  return { ...value, agents: value.agents ?? [], sections: value.sections ?? [], byId, roomsById, agentsById, agentOf, ready: true };
}
function isAgentSession(roster, cache, sessionId) {
  if (sessionId === void 0 || sessionId === null || sessionId === "") return false;
  if (roster.ready) return roster.agentOf[sessionId] !== void 0;
  return cache.has(sessionId);
}
var heldCardKey = (kind, requestId) => JSON.stringify([kind, requestId]);
function countCards(state, sessionId, callIds, delta) {
  const own = { ...state[sessionId] };
  for (const callId of callIds) {
    const count = (own[callId] ?? 0) + delta;
    if (count > 0) own[callId] = count;
    else delete own[callId];
  }
  return { ...state, [sessionId]: own };
}

