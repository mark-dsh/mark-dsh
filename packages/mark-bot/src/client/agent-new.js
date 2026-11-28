// src/client/agent-new.js
function agentSessionToReuse(list, latest, pending) {
  if (pending !== void 0 && list.byId[pending] === void 0) return pending;
  return latest !== void 0 && list.byId[latest]?.blank === true ? latest : void 0;
}
function singleFlight(map, key, run2) {
  const running = map.get(key);
  if (running !== void 0) return running;
  const call2 = Promise.resolve().then(run2);
  const tracked = call2.finally(() => {
    if (map.get(key) === tracked) map.delete(key);
  });
  map.set(key, tracked);
  return tracked;
}

