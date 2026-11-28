// src/client/composer.js
var import_react52 = require("react");
var import_react_dom9 = require("react-dom");
var speechApi = () => window.SpeechRecognition ?? window.webkitSpeechRecognition;
var keepComposerFocus = (event) => event.preventDefault();
function useDictation(onText) {
  const [listening, setListening] = (0, import_react52.useState)(false);
  const [note, setNote] = (0, import_react52.useState)("");
  const recognition = (0, import_react52.useRef)(null);
  const latest = (0, import_react52.useRef)(onText);
  latest.current = onText;
  (0, import_react52.useEffect)(() => () => recognition.current?.abort(), []);
  (0, import_react52.useEffect)(() => {
    if (!note) return void 0;
    const timer = setTimeout(() => setNote(""), 2600);
    return () => clearTimeout(timer);
  }, [note]);
  const start = ({ continuous = true, onEnd } = {}) => {
    const Api = speechApi();
    if (!Api) {
      setNote(t("Dictation is not available in this browser"));
      return false;
    }
    const engine = new Api();
    engine.lang = navigator.language || "zh-CN";
    engine.interimResults = true;
    engine.continuous = continuous;
    engine.onresult = (event) => {
      let interim = "";
      for (let index = event.resultIndex; index < event.results.length; index += 1) {
        const result = event.results[index];
        const text = result[0]?.transcript ?? "";
        if (result.isFinal) {
          if (text.trim()) latest.current(text, true);
        } else interim += text;
      }
      if (interim) latest.current(interim, false);
    };
    engine.onerror = (event) => {
      if (event.error === "aborted" || event.error === "no-speech") return;
      setNote(event.error === "not-allowed" || event.error === "service-not-allowed" ? t("Microphone access is blocked") : t("Couldn't hear that"));
    };
    engine.onend = () => {
      setListening(false);
      recognition.current = null;
      onEnd?.();
    };
    recognition.current = engine;
    try {
      engine.start();
      setListening(true);
      return true;
    } catch {
      setNote(t("Couldn't start dictation"));
      return false;
    }
  };
  const stop = () => recognition.current?.stop();
  return { listening, note, start, stop };
}
function ComposerVoice({ sessionId, inputActions, actions, useUi, useRoster }) {
  const enterToSend = useRoster((state) => sendsOnEnter(state.prefs));
  const composerRoot = (0, import_react52.useRef)(null);
  (0, import_react52.useEffect)(() => {
    const root = composerRoot.current?.closest("[data-composer-card]");
    if (enterToSend || !inputActions || !root) return void 0;
    const onKey = (event) => insertComposerNewline(event, inputActions);
    root.addEventListener("keydown", onKey, true);
    return () => root.removeEventListener("keydown", onKey, true);
  }, [enterToSend, inputActions]);
  const dictation = useDictation((text, final) => {
    if (final && inputActions) inputActions.insertText(text, inputActions.captureInsertion());
  });
  const quote = useUi((state) => state.quote?.sessionId === sessionId ? state.quote : null);
  (0, import_react52.useEffect)(() => {
    if (!quote || !inputActions) return;
    actions.clearQuote(quote.token);
    const excerpt = quote.text.replace(/\s+/g, " ").trim();
    const line = `> ${excerpt.length > 200 ? `${excerpt.slice(0, 200)}…` : excerpt}

`;
    inputActions.insertText(line, inputActions.captureInsertion());
    const box = document.querySelector('[class*="_centerCol"] [role=textbox][contenteditable=true]');
    if (box instanceof HTMLElement) {
      box.focus();
      const selection = window.getSelection();
      selection?.selectAllChildren(box);
      selection?.collapseToEnd();
    }
  }, [quote?.token]);
  if (sessionId === void 0) return null;
  const pluginMic = actions.speech() !== void 0;
  return (0, import_react52.createElement)(
    import_react52.Fragment,
    null,
    pluginMic ? null : (0, import_react52.createElement)("button", {
      type: "button",
      className: "bt-mic",
      "aria-label": dictation.listening ? t("Stop dictation") : t("Dictate"),
      "aria-pressed": dictation.listening,
      title: dictation.listening ? t("Stop dictation") : t("Dictate"),
      onMouseDown: keepComposerFocus,
      onClick: () => dictation.listening ? dictation.stop() : dictation.start()
    }, (0, import_react52.createElement)(MicIcon)),
    (0, import_react52.createElement)("button", {
      ref: composerRoot,
      type: "button",
      className: "bt-voice",
      "aria-label": t("Start voice chat"),
      title: t("Voice chat"),
      onMouseDown: keepComposerFocus,
      onClick: () => actions.openVoice(sessionId)
    }, (0, import_react52.createElement)(WaveIcon, { size: 18 })),
    dictation.note ? (0, import_react52.createElement)("span", { className: "bt-mic-note", role: "status" }, dictation.note) : null
  );
}
function menuIcons(roster) {
  const marks = /* @__PURE__ */ new Map();
  return (row) => {
    if (!row.bot) return PeopleIcon;
    const id = row.bot.id;
    if (!marks.has(id)) marks.set(id, ({ size = 14 }) => (0, import_react52.createElement)(BotMark, { bot: roster.getSnapshot().byId[id] ?? row.bot, size }));
    return marks.get(id);
  };
}
function ComposerPlus({ sessionId, inputActions, useInput, useRoster, actions }) {
  const roster = useRoster((value) => value);
  const [open, setOpen] = (0, import_react52.useState)(null);
  const [shown, leaving] = useLinger(open, 120);
  const button = (0, import_react52.useRef)(null);
  const menu = (0, import_react52.useRef)(null);
  const tick = useViewport();
  const inputNow = (0, import_react52.useRef)(void 0);
  const ready = useInput?.((state) => {
    inputNow.current = state;
    return steerable(state);
  }) === true;
  (0, import_react52.useEffect)(() => {
    if (!open) return void 0;
    const onDown = (event) => {
      if (![button.current, menu.current].some((node) => node?.contains(event.target))) setOpen(null);
    };
    const onKey = (event) => {
      if (stepMenuFocus(menu.current, event, button.current)) return;
      if (event.key === "Escape") {
        event.stopPropagation();
        setOpen(null);
      }
    };
    window.addEventListener("mousedown", onDown, true);
    window.addEventListener("keydown", onKey, true);
    return () => {
      window.removeEventListener("mousedown", onDown, true);
      window.removeEventListener("keydown", onKey, true);
    };
  }, [open]);
  (0, import_react52.useEffect)(() => {
    const card = button.current?.closest("[data-composer-card]");
    if (!ready || card === null || card === void 0) return void 0;
    card.style.setProperty("--bt-placeholder", JSON.stringify(t("Press Enter to steer queued messages")));
    return () => card.style.removeProperty("--bt-placeholder");
  });
  (0, import_react52.useEffect)(() => {
    let steering = false;
    const onKey = (event) => {
      if (steering || event.defaultPrevented || open) return;
      const target2 = event.target;
      if (typeof target2?.closest !== "function") return;
      const card = button.current?.closest("[data-composer-card]");
      if (card === null || card === void 0 || target2.closest("[data-composer-card]") !== card) return;
      if (target2.closest("[contenteditable=true]") === null) return;
      if (target2.closest("[data-composer-composing]")) return;
      if (target2.ownerDocument?.querySelector('[role="listbox"]')) return;
      if (!enterSteers(event, inputNow.current)) return;
      event.preventDefault();
      event.stopPropagation();
      steering = true;
      void Promise.resolve(actions.steerQueued(sessionId)).finally(() => {
        steering = false;
      });
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [open, sessionId]);
  const place = (0, import_react52.useMemo)(() => {
    if (!shown || !button.current) return null;
    const rect = button.current.getBoundingClientRect();
    return { left: rect.left, bottom: viewBottom() - rect.top + 8 };
  }, [shown, open, tick]);
  const target = roster.byId?.[sessionId]?.id ?? roster.roomsById?.[sessionId]?.id;
  if (sessionId === void 0 || target === void 0) return null;
  const fileInput = () => button.current?.closest("[data-composer-card]")?.querySelector("input[type=file]");
  const toggle = () => {
    if (open) {
      setOpen(null);
      return;
    }
    setOpen({ files: Boolean(fileInput()) });
  };
  const attach = () => {
    setOpen(null);
    fileInput()?.click();
  };
  const schedule = () => {
    setOpen(null);
    actions.openSettings("schedules", target);
  };
  const reference = () => {
    setOpen(null);
    actions.referenceChat(sessionId, inputActions?.captureInsertion?.());
  };
  const canReference = typeof inputActions?.captureInsertion === "function" && actions.canReferenceChat();
  const room2 = roster.roomsById?.[sessionId];
  const goal = () => {
    setOpen(null);
    actions.composeGoal(room2.id);
  };
  return (0, import_react52.createElement)(
    import_react52.Fragment,
    null,
    (0, import_react52.createElement)("button", {
      ref: button,
      type: "button",
      className: "bt-plus",
      "aria-label": t("Add"),
      title: t("Add"),
      "aria-haspopup": "menu",
      "aria-expanded": Boolean(open),
      onMouseDown: keepComposerFocus,
      onClick: toggle
    }, (0, import_react52.createElement)(PlusIcon)),
    shown ? (0, import_react_dom9.createPortal)((0, import_react52.createElement)(
      "div",
      {
        ref: menu,
        className: "bt-menu bt-menu-up bt-plus-menu",
        role: "menu",
        "aria-label": t("Add"),
        style: place ?? {},
        "data-leaving": leaving || void 0
      },
      shown.files ? (0, import_react52.createElement)("button", { type: "button", role: "menuitem", onClick: attach }, (0, import_react52.createElement)(PaperclipIcon), (0, import_react52.createElement)("span", { className: "bt-menu-label" }, t("Add files"))) : null,
      canReference ? (0, import_react52.createElement)("button", { type: "button", role: "menuitem", onMouseDown: keepComposerFocus, onClick: reference }, (0, import_react52.createElement)(ChatsIcon), (0, import_react52.createElement)("span", { className: "bt-menu-label" }, t("Reference a chat"))) : null,
      canSetGoal(room2, roster) ? (0, import_react52.createElement)("button", { type: "button", role: "menuitem", onClick: goal }, (0, import_react52.createElement)(GoalIcon), (0, import_react52.createElement)("span", { className: "bt-menu-label" }, t("Set a goal"))) : null,
      (0, import_react52.createElement)("button", { type: "button", role: "menuitem", onClick: schedule }, (0, import_react52.createElement)(ClockIcon), (0, import_react52.createElement)("span", { className: "bt-menu-label" }, t("Scheduled task")))
    ), document.body) : null
  );
}

