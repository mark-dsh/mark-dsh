// src/client/motion.js
var import_react = require("react");
var reducedMotion = () => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches === true;
var noHover = () => window.matchMedia?.("(hover: none)").matches === true;
var viewBottom = () => window.visualViewport ? window.visualViewport.height + window.visualViewport.offsetTop : window.innerHeight;
function useViewport() {
  const [tick, setTick] = (0, import_react.useState)(0);
  (0, import_react.useEffect)(() => {
    const viewport = window.visualViewport;
    if (!viewport) return void 0;
    const bump = () => setTick((value) => value + 1);
    viewport.addEventListener("resize", bump);
    viewport.addEventListener("scroll", bump);
    return () => {
      viewport.removeEventListener("resize", bump);
      viewport.removeEventListener("scroll", bump);
    };
  }, []);
  return tick;
}
function springEasing(stiffness, damping) {
  const w0 = Math.sqrt(stiffness);
  const zeta = damping / (2 * w0);
  const at = (t2) => {
    if (zeta >= 1) return 1 - (1 + w0 * t2) * Math.exp(-w0 * t2);
    const wd = w0 * Math.sqrt(1 - zeta * zeta);
    return 1 - Math.exp(-zeta * w0 * t2) * (Math.cos(wd * t2) + zeta * w0 / wd * Math.sin(wd * t2));
  };
  let end = 0.05;
  while (end < 2 && Math.abs(1 - at(end)) > 1e-3) end += 0.01;
  const points = Array.from({ length: 25 }, (_, index) => (index === 24 ? 1 : at(end * index / 24)).toFixed(4));
  return { duration: Math.round(end * 1e3), easing: `linear(${points.join(",")})`, stiffness, damping };
}
var SPRING_SHAPE = springEasing(400, 31.2);
var SPRING_TAP = springEasing(900, 48);
var SPRING_LIST = springEasing(484, 35.2);
var SPRING_STRETCH = springEasing(320, 20);
var SPRING_POP = springEasing(500, 22);
var SPRING_LEAD = springEasing(784, 48.2);
var SPRING_TRAIL = springEasing(289, 29.2);
var SPRING_GLIDE = springEasing(1e3, 63);
var QUICK_EDGES = { lead: springEasing(900, 51), trail: springEasing(400, 34) };
var spring = (curve, ...properties) => properties.map((property) => `${property} ${curve.duration}ms ${curve.easing}`).join(",");
function liveSprings(apply2) {
  const values = /* @__PURE__ */ new Map();
  const current = {};
  let frame = 0;
  let last = 0;
  const step = (now) => {
    const dt = Math.min(0.5, Math.max(1e-3, (now - last) / 1e3));
    last = now;
    const steps = Math.ceil(dt * 240);
    const h63 = dt / steps;
    let moving = false;
    for (const [key, value] of values) {
      for (let index = 0; index < steps; index += 1) {
        value.v += (-value.k * (value.x - value.to) - value.c * value.v) * h63;
        value.x += value.v * h63;
      }
      if (Math.abs(value.x - value.to) < 0.05 && Math.abs(value.v) < 1) {
        value.x = value.to;
        value.v = 0;
      } else moving = true;
      current[key] = value.x;
    }
    apply2(current);
    frame = moving ? requestAnimationFrame(step) : 0;
  };
  return {
    target: () => {
      if (!values.size) return null;
      const out = {};
      for (const [key, value] of values) out[key] = value.to;
      return out;
    },
    set(targets, curves, jump) {
      for (const [key, to] of Object.entries(targets)) {
        const value = values.get(key);
        const { stiffness: k, damping: c } = curves[key];
        if (!value || jump) {
          values.set(key, { x: to, v: 0, to, k, c });
          current[key] = to;
        } else Object.assign(value, { to, k, c });
      }
      if (jump) {
        cancelAnimationFrame(frame);
        frame = 0;
        apply2(current);
        return;
      }
      if (!frame) {
        last = performance.now();
        frame = requestAnimationFrame(step);
      }
    },
    stop: () => cancelAnimationFrame(frame)
  };
}
var CHOSEN = '[aria-pressed="true"],[aria-selected="true"],[aria-current="page"]';
function useGlide(key, { axis = "x", selector = CHOSEN, lead = SPRING_LEAD, trail = SPRING_TRAIL, box: given } = {}) {
  const ownBox = (0, import_react.useRef)(null);
  const box = given ?? ownBox;
  const thumb = (0, import_react.useRef)(null);
  const own = (0, import_react.useRef)(null);
  if (own.current === null) {
    own.current = {
      key: void 0,
      node: null,
      observer: null,
      springs: liveSprings(({ start, end }) => {
        const knob = thumb.current;
        if (!knob) return;
        knob.style.transform = axis === "x" ? `translateX(${start}px)` : `translateY(${start}px)`;
        knob.style[axis === "x" ? "width" : "height"] = `${Math.max(0, end - start)}px`;
      })
    };
  }
  const place = (jump) => {
    const container = box.current;
    const knob = thumb.current;
    if (!container || !knob) return;
    const chosen = container.querySelector(selector);
    if (!chosen) {
      knob.dataset.hidden = "";
      return;
    }
    const start = axis === "x" ? chosen.offsetLeft : chosen.offsetTop;
    const end = start + (axis === "x" ? chosen.offsetWidth : chosen.offsetHeight);
    const { springs } = own.current;
    const before = springs.target();
    const hidden = knob.dataset.hidden !== void 0;
    if (jump && !hidden && before?.start === start && before?.end === end && container.dataset.glide !== void 0) return;
    delete knob.dataset.hidden;
    const forward = before === null || start >= before.start;
    springs.set({ start, end }, forward ? { start: trail, end: lead } : { start: lead, end: trail }, jump || hidden || before === null || reducedMotion());
    container.dataset.glide = "";
  };
  (0, import_react.useLayoutEffect)(() => {
    const state = own.current;
    const node = box.current;
    if (node === state.node && key === state.key) return;
    const fresh = node !== state.node;
    state.key = key;
    if (fresh) {
      state.observer?.disconnect();
      state.node = node;
      state.observer = node && typeof ResizeObserver === "function" ? new ResizeObserver(() => place(true)) : null;
      state.observer?.observe(node);
    }
    place(fresh);
  });
  (0, import_react.useEffect)(() => () => {
    own.current.observer?.disconnect();
    own.current.springs.stop();
  }, []);
  return { box, thumb };
}
function Segmented({ label, value, className, children }) {
  const glide = useGlide(value);
  return (0, import_react.createElement)(
    "div",
    { ref: glide.box, className: className ? `bt-seg ${className}` : "bt-seg", role: "group", "aria-label": label },
    (0, import_react.createElement)("span", { ref: glide.thumb, className: "bt-thumb", "aria-hidden": true }),
    children
  );
}
function useFlip(list, key, selector, id = (node) => node.dataset.flip) {
  const tops = (0, import_react.useRef)(null);
  (0, import_react.useLayoutEffect)(() => {
    const container = list.current;
    if (!container) return;
    const next = /* @__PURE__ */ new Map();
    const moving = tops.current !== null && !reducedMotion();
    for (const node of container.querySelectorAll(selector)) {
      const name = id(node);
      const top = node.offsetTop;
      next.set(name, top);
      if (!moving) continue;
      const before = tops.current.get(name);
      if (before === void 0) {
        node.animate([{ opacity: 0, filter: "blur(4px)" }, { opacity: 1, filter: "blur(0)" }], { duration: 180, easing: "ease-out" });
      } else if (Math.abs(before - top) > 0.5) {
        node.animate([{ transform: `translateY(${before - top}px)` }, { transform: "none" }], { duration: SPRING_LIST.duration, easing: SPRING_LIST.easing });
      }
    }
    tops.current = next;
  }, [key]);
}
function useMorph(box, key) {
  const last = (0, import_react.useRef)({ key, height: null, node: null, observer: null });
  (0, import_react.useLayoutEffect)(() => {
    const node = box.current;
    const state = last.current;
    if (node !== state.node) {
      state.observer?.disconnect();
      Object.assign(state, { key, height: null, node, observer: null });
      if (!node || typeof ResizeObserver !== "function") return;
      state.observer = new ResizeObserver(([entry]) => {
        if (node.dataset.morph === void 0) state.height = entry.borderBoxSize?.[0]?.blockSize ?? node.offsetHeight;
      });
      state.observer.observe(node);
      return;
    }
    if (!node || key === state.key) return;
    const running = node.getAnimations().filter((animation2) => animation2.id === "bt-morph");
    const from = running.length ? node.offsetHeight : state.height;
    for (const animation2 of running) animation2.cancel();
    const to = node.offsetHeight;
    Object.assign(state, { key, height: to });
    if (from === null || Math.abs(from - to) < 1 || reducedMotion()) return;
    node.dataset.morph = "";
    const animation = node.animate([{ height: `${from}px` }, { height: `${to}px` }], { duration: SPRING_SHAPE.duration, easing: SPRING_SHAPE.easing, id: "bt-morph" });
    animation.onfinish = () => {
      delete node.dataset.morph;
    };
    animation.oncancel = () => {
      if (!node.getAnimations().some((other) => other.id === "bt-morph" && other !== animation)) delete node.dataset.morph;
    };
  });
  (0, import_react.useEffect)(() => () => last.current.observer?.disconnect(), []);
}
function useLinger(value, ms) {
  const [kept, setKept] = (0, import_react.useState)(value);
  (0, import_react.useEffect)(() => {
    if (value) {
      setKept(value);
      return void 0;
    }
    const timer = setTimeout(() => setKept(value), reducedMotion() ? 0 : ms);
    return () => clearTimeout(timer);
  }, [value]);
  return [value || kept, !value && Boolean(kept)];
}
function stepMenuFocus(menu, event, trigger) {
  if (!menu || !["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) return false;
  const items = Array.from(menu.querySelectorAll('button[role^="menuitem"]:not(:disabled)'));
  if (items.length === 0) return false;
  const target = document.activeElement;
  const current = items.indexOf(target);
  if (current === -1 && target !== menu && target !== trigger) return false;
  event.preventDefault();
  event.stopPropagation();
  const next = event.key === "Home" ? 0 : event.key === "End" ? items.length - 1 : event.key === "ArrowDown" ? (current + 1) % items.length : current <= 0 ? items.length - 1 : current - 1;
  items[next]?.focus();
  return true;
}

