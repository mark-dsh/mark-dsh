// src/client/tour-rules.js
var nextStepAfterMiss = (index, total) => index + 1 < total ? index + 1 : -1;
var MISS_TICKS = 2;
var MISS_RECHECK_MS = 120;
var afterMissCheck = (targetFound, seen, { formOpen = false } = {}) => {
  if (targetFound) return { skip: false, seen: 0 };
  if (formOpen) return { skip: false, seen: 0 };
  const next = seen + 1;
  return { skip: next >= MISS_TICKS, seen: next };
};
var missKey = (tourKey, index, page) => `${tourKey}:${index}:${page ?? ""}`;
var FORM_MARKER2 = "[data-tour-form]";
var tourBackdropBlocks = (formOpen) => formOpen !== true;
var tourStepLocked = (formOpen) => formOpen === true;
var createMissCounter = () => {
  let key = "";
  let seen = 0;
  let forms = false;
  return {
    // A scroll, an animation end or a DOM update: measure only.
    geometry() {
      return seen;
    },
    setForm(open) {
      forms = open === true;
    },
    // The recheck tick: the only place a miss is added. The key ties the count to one
    // step of one page, so moving anywhere starts again from zero.
    recheck(found, stepKey) {
      if (key !== stepKey) {
        key = stepKey;
        seen = 0;
      }
      const verdict = afterMissCheck(found, seen, { formOpen: forms });
      seen = verdict.seen;
      return verdict;
    },
    reset() {
      seen = 0;
    },
    peek() {
      return seen;
    }
  };
};
var shouldIsolatePage = (hasTarget, hasForm) => Boolean(hasTarget || hasForm);
var tourPageGuard = (formOpen) => ({ allowPage: formOpen !== true, allowClose: formOpen !== true });
var stepControls = (step) => [step?.target, ...Array.isArray(step?.also) ? step.also : []].filter(Boolean);
var targetPresent = (targetEl, loading) => Boolean(targetEl) || loading === true;
var backdropClip = (spot, holes2 = []) => {
  const ring = (box) => [
    `${box.left}px ${box.top}px`,
    `${box.left}px ${box.top + box.height}px`,
    `${box.left + box.width}px ${box.top + box.height}px`,
    `${box.left + box.width}px ${box.top}px`,
    `${box.left}px ${box.top}px`
  ].join(", ");
  const parts = ["0 0", "100% 0", "100% 100%", "0 100%", "0 0"];
  const drawn = /* @__PURE__ */ new Set();
  for (const box of [spot, ...holes2]) {
    if (!box || !Number.isFinite(box.left) || !Number.isFinite(box.top) || !Number.isFinite(box.width) || !Number.isFinite(box.height)) continue;
    const key = `${box.left},${box.top},${box.width},${box.height}`;
    if (drawn.has(key)) continue;
    drawn.add(key);
    parts.push(ring(box));
  }
  return `polygon(evenodd, ${parts.join(", ")})`;
};
var mutationWantsMissCheck = (records) => Array.isArray(records) && records.some((record) => (record.removedNodes?.length ?? 0) > 0);
var firstUsable = (step, lookup) => {
  for (const name of Array.isArray(step?.targets) ? step.targets : []) {
    const el = lookup(name);
    if (el !== null && el !== void 0 && el.disabled !== true) return { name, el };
  }
  return null;
};
var exitPageAfterTour = (guide) => guide?.selfStarted === true && typeof guide?.entrance === "string" ? guide.entrance : null;

