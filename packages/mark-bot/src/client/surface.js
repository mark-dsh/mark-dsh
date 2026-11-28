// src/client/surface.js
function groupsFor({ mode, plain = false }) {
  return { shell: mode === "bot", conversation: mode === "bot" && !plain };
}
var GROUPS = ["shell", "conversation"];
function disposeAll(disposers, label) {
  for (const dispose of [...disposers].reverse()) {
    try {
      dispose?.();
    } catch (error) {
      console.warn(`[mark-bot] ${label}`, error);
    }
  }
}
function surfaceGroups(install, { onError } = {}) {
  const mounted = { shell: [], conversation: [] };
  const withdraw = (group) => {
    const disposers = mounted[group];
    mounted[group] = [];
    disposeAll(disposers, `withdraw ${group}`);
  };
  const mount = (group) => {
    const disposers = [];
    try {
      for (const step of install[group]()) if (step) disposers.push(step());
      mounted[group] = disposers;
      return true;
    } catch (error) {
      disposeAll(disposers, `roll back ${group}`);
      console.warn(`[mark-bot] install ${group}`, error);
      onError?.(group, error);
      return false;
    }
  };
  let lastWanted = {};
  const api = {
    reconcile(wanted) {
      lastWanted = wanted;
      for (const group of [...GROUPS].reverse()) if (!wanted[group]) withdraw(group);
      for (const group of GROUPS) {
        if (!wanted[group] || mounted[group].length > 0) continue;
        if (!mount(group)) break;
      }
    },
    // A step can go on with nothing actually contributed — a slot inject whose
    // callback threw inside the host still returns its disposer. remount takes
    // the group off and lets the reconcile put it back, so a caller that
    // notices the contribution is missing can retry instead of trusting
    // `mounted`. Groups that lean on it (the conversation on the shell's
    // styles) come off first and go back only through the reconcile — a
    // failed remount never leaves one stranded.
    remount(group, wanted = lastWanted) {
      if (!GROUPS.includes(group)) return;
      for (const later of GROUPS.slice(GROUPS.indexOf(group) + 1)) withdraw(later);
      withdraw(group);
      api.reconcile(wanted);
    },
    dispose() {
      for (const group of [...GROUPS].reverse()) withdraw(group);
    }
  };
  return api;
}
function freePriority(entries2, { priority, key, id }) {
  if (priority === void 0) return void 0;
  const taken = entries2.filter((entry) => (key === void 0 || entry.options?.key === key) && (id === void 0 || entry.options?.id === id)).map((entry) => (entry.options?.priority ?? 0) - 1);
  return Math.min(priority, ...taken);
}
function readMode(storage = globalThis.localStorage) {
  try {
    return storage.getItem(STORAGE.surface) === "agent" ? "agent" : "bot";
  } catch {
    return "bot";
  }
}
function writeMode(mode, storage = globalThis.localStorage) {
  try {
    storage.setItem(STORAGE.surface, mode);
  } catch {
  }
}

