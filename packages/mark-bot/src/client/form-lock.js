// src/client/form-lock.js
var FORM_MARKER = "[data-tour-form]";
var settingsRoot = (doc) => doc?.querySelector?.(".bt-settings") ?? null;
var openForm = (root) => root?.querySelector?.(FORM_MARKER) ?? null;
var RELEASE_MS = 1e3;
var released = null;
var releaseFormLock = (form = openForm(settingsRoot(typeof document === "undefined" ? null : document))) => {
  released = { form: form ?? null, at: Date.now() };
};
var resetFormLock = () => {
  released = null;
};
var formLocks = (root, now = Date.now()) => {
  const form = openForm(root);
  if (released !== null) {
    const same = released.form !== null && released.form === form;
    if (same && now - released.at < RELEASE_MS) {
      released = null;
      return false;
    }
    if (now - released.at >= RELEASE_MS) released = null;
  }
  return Boolean(form);
};

