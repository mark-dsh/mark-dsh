// src/client/header-navigation.js
var navigationEntry = (entries2) => entries2.find((entry) => entry.store && typeof entry.inject === "function");
function headerNavigation(entries2, face) {
  const source = navigationEntry(entries2);
  return {
    ...source ? { store: source.store } : {},
    inject: (...args) => {
      const navigation = source?.inject(...args) ?? {};
      const own = face();
      return { ...navigation, ...own, hooks: { ...navigation.hooks, ...own.hooks } };
    }
  };
}
function installHeaderNavigation(slots, face, component, priority) {
  const name = "conversation.session.header";
  let source;
  let dispose;
  const refresh = () => {
    const entries2 = slots.entries(name).filter((entry) => entry.component !== component);
    const next = navigationEntry(entries2);
    if (dispose && source === next) return;
    dispose?.();
    source = next;
    dispose = slots.register({ name, priority: freePriority(entries2, { priority }), ...headerNavigation(entries2, face) }, component);
  };
  const unsubscribe = slots.subscribe(name, refresh);
  try {
    refresh();
  } catch (error) {
    unsubscribe();
    throw error;
  }
  return () => {
    unsubscribe();
    dispose?.();
  };
}

