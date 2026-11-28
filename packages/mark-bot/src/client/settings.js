// src/client/settings.js
var import_react49 = require("react");
var import_dsh_client_ui_primitives2 = require("@deepseek-ai/dsh-client-ui-primitives");
var capitalize2 = (word) => word[0].toUpperCase() + word.slice(1);
var SETTINGS_PAGES = [["general", "General"], ["models", "Models"], ["local-agents", "Local agents"], ["bots", "Bots"], ["groups", "Group chats"], ["connectors", "Connectors"], ["im", "IM"], ["phone", "Phone"], ["capabilities", "Capabilities"], ["browser", "Browser"], ["computer", "Computer use"], ["schedules", "Scheduled tasks"], ["usage", "Usage"], ["secrets", "Secrets"], ["feedback", "Feedback"], ["about", "About 马克 Bot"]];
var LAST_PAGES = /* @__PURE__ */ new Set(["feedback", "about"]);
var MERGED_SECTIONS = /* @__PURE__ */ new Set(["general", "models"]);
var LOOK_ITEMS = ["appearance", "font-size"];
var DSH_ICONS = { account: import_dsh_client_ui_primitives2.IconUserOutlineMedium, "agent-presets": import_dsh_client_ui_primitives2.IconAgentPresetOutlineMedium, plugins: import_dsh_client_ui_primitives2.IconPersonalizationOutlineMedium, "archived-sessions": import_dsh_client_ui_primitives2.IconArchiveOutlineMedium };
var dshPages = (dsh) => (dsh?.sections ?? []).filter((row) => row.id !== "" && !MERGED_SECTIONS.has(row.id));
var hasSection = (dsh, id) => (dsh?.sections ?? []).some((row) => row.id === id);
var dshItem = (dsh, id) => (0, import_react49.createElement)("div", { key: id, className: "bt-dsh-item", "data-item": id }, dsh.renderSlot("settings.general.item", {}, { only: id }));
var PAGE_ICONS = { ...SETTINGS_ICONS, models: SlidersIcon, "local-agents": TerminalIcon, connectors: ConnectorIcon, im: ChatsIcon, phone: PhoneIcon, capabilities: PlugIcon, browser: GlobeIcon, computer: MonitorIcon, schedules: ClockIcon, secrets: KeyIcon, feedback: FeedbackIcon, about: InfoIcon };
var MEMORY_SIZES = [
  { scope: "group", label: "Group memory size", size: 12e3 },
  { scope: "bot", label: "Bot memory size", size: 8e3 },
  { scope: "team", label: "Team memory size", size: 4e3 }
];
function MemorySize({ label, value, save }) {
  const [text, setText] = (0, import_react49.useState)(String(value));
  (0, import_react49.useEffect)(() => setText(String(value)), [value]);
  const commit = () => {
    const number = Number(text);
    if (Number.isInteger(number) && number >= 1e3 && number <= 2e5 && number !== value) save(number);
    else setText(String(value));
  };
  return (0, import_react49.createElement)("input", { className: "bt-input bt-set-number", type: "number", min: 1e3, max: 2e5, step: 1e3, "aria-label": label, value: text, onChange: (event) => setText(event.target.value), onBlur: commit, onKeyDown: (event) => {
    if (event.key === "Enter") event.target.blur();
  } });
}
function SetSection({ title, className = "", ...rest }) {
  const rows2 = rest.children;
  return (0, import_react49.createElement)(
    "section",
    { className: `bt-set-section ${className}`.trim(), "data-tour": rest["data-tour"] },
    (0, import_react49.createElement)("h3", null, title),
    (0, import_react49.createElement)("div", { className: "bt-set-card" }, rows2)
  );
}
function SetRow({ label, hint, children, className = "", ...rest }) {
  return (0, import_react49.createElement)(
    "div",
    { className: `bt-set-row ${className}`.trim(), "data-tour": rest["data-tour"] },
    (0, import_react49.createElement)("div", { className: "bt-set-copy" }, (0, import_react49.createElement)("span", null, label), hint ? (0, import_react49.createElement)("span", { className: "bt-set-hint" }, hint) : null),
    children ? (0, import_react49.createElement)("div", { className: "bt-set-control" }, children) : null
  );
}
var LAYOUTS = [["bubble", "Bubble"], ["flat", "Flat"]];
var VOICE_CHOICES = [["system", "System"], ["deepseek", "DeepSeek"]];
function Choice({ label, value, options, pick: pick2 }) {
  return (0, import_react49.createElement)(Segmented, { label, value, className: "bt-look-seg" }, options.map(([id, text, off]) => (0, import_react49.createElement)("button", {
    key: id,
    type: "button",
    "aria-pressed": value === id,
    "aria-disabled": off || void 0,
    disabled: off === true,
    onClick: () => {
      if (value !== id && !off) pick2(id);
    }
  }, t(text))));
}
function WidthSlider({ label, value, save }) {
  const [width, setWidth] = (0, import_react49.useState)(value);
  const pending = (0, import_react49.useRef)(null);
  const timer = (0, import_react49.useRef)(0);
  const saveRef = (0, import_react49.useRef)(save);
  saveRef.current = save;
  (0, import_react49.useEffect)(() => {
    if (pending.current === null) setWidth(value);
  }, [value]);
  const flush = () => {
    const next = pending.current;
    pending.current = null;
    if (next !== null) saveRef.current(next);
  };
  (0, import_react49.useEffect)(() => () => {
    clearTimeout(timer.current);
    flush();
  }, []);
  const pick2 = (next) => {
    setWidth(next);
    pending.current = next;
    clearTimeout(timer.current);
    timer.current = setTimeout(flush, 350);
  };
  const { min, max, step } = MESSAGE_WIDTH;
  return (0, import_react49.createElement)(
    "div",
    { className: "bt-range", style: { "--bt-fill": `${(width - min) / (max - min) * 100}%` } },
    (0, import_react49.createElement)("input", { type: "range", min, max, step, value: width, "aria-label": label, "aria-valuetext": `${width}%`, onChange: (event) => pick2(Number(event.target.value)) }),
    (0, import_react49.createElement)("output", null, `${width}%`)
  );
}
function GeneralPage({ roster, actions, run: run2, dsh }) {
  const items = (dsh?.items ?? []).map((row) => row.id).filter((id) => id !== "");
  const look = LOOK_ITEMS.filter((id) => items.includes(id));
  const more = items.filter((id) => !LOOK_ITEMS.includes(id));
  const prefs = roster.prefs ?? {};
  const [voice, setVoice] = (0, import_react49.useState)(null);
  const [voiceSaving, setVoiceSaving] = (0, import_react49.useState)(false);
  const [voiceError, setVoiceError] = (0, import_react49.useState)("");
  const confirmedVoice = (0, import_react49.useRef)(null);
  (0, import_react49.useEffect)(() => {
    if (typeof actions.deepseekServices !== "function") return;
    let live = true;
    void Promise.resolve(actions.deepseekServices()).then((next) => {
      if (!live) return;
      confirmedVoice.current = next;
      setVoice(next);
    }).catch(() => {
    });
    return () => {
      live = false;
    };
  }, [roster]);
  const { selectable: voiceSelectable, active: voiceActive } = voiceOption(voice);
  const retryVoice = () => {
    if (typeof actions.retryDeepseekServices !== "function") return;
    setVoiceSaving(true);
    setVoiceError("");
    void Promise.resolve(actions.retryDeepseekServices()).then((next) => {
      confirmedVoice.current = next;
      setVoice(next);
    }, (error) => setVoiceError(error?.message ?? String(error))).finally(() => setVoiceSaving(false));
  };
  const voiceChoices = voiceSelectable ? VOICE_CHOICES : VOICE_CHOICES.map(([id, text]) => [id, text, id === "deepseek"]);
  const themes = allThemes();
  const current = themes[prefs.theme] ? prefs.theme : "deepseek";
  const [custom, setCustom] = (0, import_react49.useState)(prefs.accent ?? "#4d6bfe");
  const timer = (0, import_react49.useRef)(0);
  (0, import_react49.useEffect)(() => () => clearTimeout(timer.current), []);
  const pickCustom = (value) => {
    setCustom(value);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => run2(actions.setPrefs({ accent: value })), 350);
  };
  return [
    (0, import_react49.createElement)(
      SetSection,
      { key: "look", title: t("Appearance") },
      (0, import_react49.createElement)(
        SetRow,
        { label: t("Theme"), "data-tour": "tour-theme", hint: t("Colors for the whole team, on every device.") },
        (0, import_react49.createElement)(
          "select",
          { className: "bt-select", "aria-label": t("Theme"), value: current, onChange: (event) => run2(actions.setPrefs({ theme: event.target.value })) },
          Object.entries(themes).map(([id, theme]) => (0, import_react49.createElement)("option", { key: id, value: id }, t(theme.label)))
        )
      ),
      (0, import_react49.createElement)(
        SetRow,
        { label: t("Accent"), "data-tour": "tour-accent", hint: t("Unread marks, badges, and the brand mark.") },
        (0, import_react49.createElement)(
          "div",
          { className: "bt-swatches" },
          (0, import_react49.createElement)("button", { type: "button", className: "bt-swatch bt-swatch-default", title: t("Theme accent"), "aria-label": t("Theme accent"), "aria-pressed": !prefs.accent, onClick: () => run2(actions.setPrefs({ accent: null })) }),
          ACCENT_INKS.map((ink) => (0, import_react49.createElement)("button", {
            key: ink,
            type: "button",
            className: "bt-swatch",
            title: t(capitalize2(ink)),
            "aria-label": t(capitalize2(ink)),
            "aria-pressed": prefs.accent === INKS[ink][0],
            style: { background: INKS[ink][0] },
            onClick: () => run2(actions.setPrefs({ accent: INKS[ink][0] }))
          })),
          (0, import_react49.createElement)(
            "label",
            { className: "bt-swatch bt-swatch-custom", title: t("Custom accent"), "data-on": Boolean(prefs.accent) && !ACCENT_INKS.some((ink) => INKS[ink][0] === prefs.accent) },
            (0, import_react49.createElement)("input", { type: "color", value: custom, "aria-label": t("Custom accent"), onChange: (event) => pickCustom(event.target.value) })
          )
        )
      ),
      (0, import_react49.createElement)(SetRow, { label: t("Message layout"), "data-tour": "tour-layout" }, (0, import_react49.createElement)(Choice, { label: t("Message layout"), value: layoutOf(prefs), options: LAYOUTS, pick: (id) => run2(actions.setPrefs({ layout: id })) })),
      // The flat layout's text has a width of its own; the bubble width stays for the user's messages.
      layoutOf(prefs) === "flat" ? (0, import_react49.createElement)(SetRow, { label: t("Text width") }, (0, import_react49.createElement)(WidthSlider, { label: t("Text width"), value: flatWidthOf(prefs), save: (flatWidth) => run2(actions.setPrefs({ flatWidth })) })) : null,
      (0, import_react49.createElement)(SetRow, { label: t("Bubble width") }, (0, import_react49.createElement)(WidthSlider, { label: t("Bubble width"), value: widthOf(prefs), save: (width) => run2(actions.setPrefs({ width })) })),
      (0, import_react49.createElement)(SetRow, { label: t("Show thinking") }, (0, import_react49.createElement)(Switch, { label: t("Show thinking"), on: thinkingShown(prefs), onChange: (thinking) => run2(actions.setPrefs({ thinking })) })),
      look.map((id) => dshItem(dsh, id))
    ),
    (0, import_react49.createElement)(
      SetSection,
      { key: "new", title: t("New Bots") },
      (0, import_react49.createElement)(
        SetRow,
        { label: t("Default model"), "data-tour": "tour-default-model", className: "bt-set-model" },
        (0, import_react49.createElement)(ModelMenu, {
          bot: { id: "new-bots", name: t("New Bots"), model: isLocalRoute(prefs.defaultBotModel) ? void 0 : prefs.defaultBotModel },
          roster,
          actions,
          run: run2,
          wide: true,
          withEfforts: false,
          onPick: (ref) => run2(actions.setPrefs({ defaultBotModel: ref }))
        }),
        prefs.defaultBotModel ? (0, import_react49.createElement)("button", { type: "button", className: "bt-soft bt-soft-sm", onClick: () => run2(actions.setPrefs({ defaultBotModel: null })) }, t("Reset")) : null
      )
    ),
    (0, import_react49.createElement)(
      SetSection,
      { key: "input", title: t("Input") },
      (0, import_react49.createElement)(
        SetRow,
        { label: t("Enter sends message") },
        (0, import_react49.createElement)(Switch, { label: t("Enter sends message"), on: prefs.enterToSend !== false, onChange: (enterToSend) => run2(actions.setPrefs({ enterToSend })) })
      )
    ),
    (0, import_react49.createElement)(
      SetSection,
      { key: "speech", title: t("Spoken replies") },
      (0, import_react49.createElement)(SetRow, {
        label: t("Reply voice"),
        hint: voiceSelectable ? t("The DeepSeek voice bills your own API key on api.deepseek.com. The system voice is free and works offline.") : t("The DeepSeek voice is off until the DeepSeek API key is set. The system voice is free and works offline.")
      }, (0, import_react49.createElement)(Choice, { label: t("Reply voice"), value: replyVoice(prefs), options: voiceChoices, pick: (id) => {
        setVoiceSaving(true);
        setVoiceError("");
        void Promise.resolve(actions.setReplyVoice(id)).then(
          (next) => {
            const outcome = voiceSaveOutcome(confirmedVoice.current, next, null);
            if (outcome.status !== void 0) {
              confirmedVoice.current = outcome.status;
              setVoice(outcome.status);
            }
            setVoiceError(outcome.error);
          },
          (error) => {
            const outcome = voiceSaveOutcome(confirmedVoice.current, void 0, error);
            if (outcome.status !== void 0) setVoice(outcome.status);
            setVoiceError(outcome.error);
          }
        ).finally(() => setVoiceSaving(false));
      } })),
      voice === null ? null : (0, import_react49.createElement)(
        "div",
        { className: "bt-set-row", "data-voice-state": voiceSaving ? "saving" : voiceActive ? "ready" : "off" },
        (0, import_react49.createElement)("span", { className: "bt-set-hint", "data-error": voiceError ? "" : void 0 }, voiceSaving ? t("Saving…") : voiceError || (voiceActive ? t("Ready. Replies are read by DeepSeek in the voice you picked.") : voice?.tts?.reason ?? t("The DeepSeek voice is not ready."))),
        voiceActive ? null : (0, import_react49.createElement)("button", {
          type: "button",
          className: "bt-soft bt-soft-sm",
          disabled: voiceSaving,
          "data-voice-retry": "",
          onClick: retryVoice
        }, t("Check again"))
      )
    ),
    (0, import_react49.createElement)(
      SetSection,
      { key: "memory", title: t("Memory"), "data-tour": "tour-memory" },
      (0, import_react49.createElement)(
        SetRow,
        { label: t("Bring up related memory") },
        (0, import_react49.createElement)(Switch, { label: t("Bring up related memory"), on: prefs.memoryAutoRecall !== false, onChange: (memoryAutoRecall) => run2(actions.setPrefs({ memoryAutoRecall })) })
      ),
      MEMORY_SIZES.map(({ scope, label, size }) => (0, import_react49.createElement)(
        SetRow,
        { key: scope, label: t(label) },
        (0, import_react49.createElement)(MemorySize, { label: t(label), value: prefs.memoryLimits?.[scope] ?? size, save: (value) => run2(actions.setPrefs({ memoryLimits: { [scope]: value } })) })
      ))
    ),
    // Settings opens in Agent mode too; there the way goes back to Bot mode.
    actions.setSurface ? (0, import_react49.createElement)(
      SetSection,
      { key: "mode", title: t("Mode") },
      actions.surfaceMode?.() === "agent" ? (0, import_react49.createElement)(SetRow, { label: t("Bot mode") }, (0, import_react49.createElement)("button", { type: "button", className: "bt-soft bt-soft-sm", onClick: () => actions.setSurface("bot") }, t("Switch"))) : (0, import_react49.createElement)(SetRow, { label: t("Classic Agent mode") }, (0, import_react49.createElement)("button", { type: "button", className: "bt-soft bt-soft-sm", onClick: () => actions.setSurface("agent") }, t("Switch")))
    ) : null,
    (0, import_react49.createElement)(LocationsSection, { key: "places", actions, run: run2 }),
    more.length > 0 ? (0, import_react49.createElement)(SetSection, { key: "more", title: t("More"), className: "bt-dsh-items" }, more.map((id) => dshItem(dsh, id))) : null
  ];
}
function LocationsSection({ actions, run: run2 }) {
  const app = globalThis.dsBotApp;
  const [team, setTeam] = (0, import_react49.useState)(null);
  const [data, setData] = (0, import_react49.useState)(null);
  const [moving, setMoving] = (0, import_react49.useState)(false);
  const busy = (0, import_react49.useRef)(false);
  (0, import_react49.useEffect)(() => {
    void Promise.resolve(actions.folders()).then((info) => setTeam(info?.team ?? null)).catch(() => {
    });
    if (app !== void 0) void Promise.resolve(app.dataLocation()).then(setData).catch(() => {
    });
  }, []);
  const pickTeam = (path2) => {
    if (busy.current) return void 0;
    busy.current = true;
    setMoving(true);
    return run2(Promise.resolve(actions.setTeamWorkspace(path2)).then((answer) => {
      setTeam(answer.team);
      app?.teamWorkspaceChanged(answer.team);
    }).finally(() => {
      busy.current = false;
      setMoving(false);
    }));
  };
  return (0, import_react49.createElement)(
    SetSection,
    { title: t("Locations"), className: "bt-set-places" },
    (0, import_react49.createElement)(
      SetRow,
      { label: t("Team workspace"), "data-tour": "tour-locations", hint: t("Where Bots without a folder of their own work.") },
      team === null ? null : (0, import_react49.createElement)(FolderMenu, { value: team, team: true, actions, run: run2, onPick: pickTeam, disabled: moving })
    ),
    data === null ? null : (0, import_react49.createElement)(
      SetRow,
      { label: t("Data location"), hint: data.path },
      data.fixed ? null : (0, import_react49.createElement)("button", { type: "button", className: "bt-soft bt-soft-sm", disabled: moving, onClick: () => {
        if (!busy.current) void run2(app.moveData(team ?? void 0));
      } }, t("Change…"))
    )
  );
}
function MainBotsSection({ roster, actions, run: run2 }) {
  const mains = (roster.mainBotIds ?? []).map((id) => roster.byId[id]).filter(Boolean);
  const [first, ...others] = mains;
  const candidates = roster.bots.filter((bot) => !isMainOf(roster, bot.id));
  return (0, import_react49.createElement)(
    SetSection,
    { title: t("Main Bot"), "data-tour": "tour-main-bot" },
    (0, import_react49.createElement)(
      SetRow,
      {
        label: t("Main Bot"),
        hint: first ? t("First in the sidebar. Pick another Bot to hand it the role; {name} then stops being a Main Bot.", { name: first.name }) : void 0
      },
      (0, import_react49.createElement)("select", {
        className: "bt-select",
        "aria-label": t("Main Bot"),
        value: first?.id ?? "",
        onChange: (event) => run2(actions.setMain(event.target.value, true, first ? { replace: first.id } : {}))
      }, first ? null : (0, import_react49.createElement)("option", { value: "" }, t("Choose a Bot…")), roster.bots.map((bot) => (0, import_react49.createElement)("option", { key: bot.id, value: bot.id }, bot.name)))
    ),
    others.map((bot) => (0, import_react49.createElement)(
      SetRow,
      { key: bot.id, label: bot.name, hint: t("Also a Main Bot.") },
      (0, import_react49.createElement)("button", { type: "button", className: "bt-soft bt-soft-sm", onClick: () => run2(actions.setMain(bot.id, true, { primary: true })) }, t("Move to first")),
      (0, import_react49.createElement)("button", { type: "button", className: "bt-soft bt-soft-sm", onClick: () => run2(actions.setMain(bot.id, false)) }, t("Remove Main Bot role"))
    )),
    candidates.length > 0 ? (0, import_react49.createElement)(
      SetRow,
      { label: t("Add a Main Bot"), hint: t("Main Bots can create and change Bots, and run every group chat.") },
      (0, import_react49.createElement)("select", {
        className: "bt-select",
        "aria-label": t("Add a Main Bot"),
        value: "",
        onChange: (event) => {
          if (event.target.value) void run2(actions.setMain(event.target.value, true));
        }
      }, (0, import_react49.createElement)("option", { value: "" }, t("Choose a Bot…")), candidates.map((bot) => (0, import_react49.createElement)("option", { key: bot.id, value: bot.id }, bot.name)))
    ) : null
  );
}
var MOTIONS = [["quiet", "Quiet"], ["normal", "Normal"], ["lively", "Lively"]];
function MotionSection({ roster, actions, run: run2 }) {
  const motion = roster.prefs?.motion === "quiet" || roster.prefs?.motion === "lively" ? roster.prefs.motion : "normal";
  return (0, import_react49.createElement)(
    SetSection,
    { title: t("Animation"), "data-tour": "tour-motion" },
    (0, import_react49.createElement)(
      SetRow,
      { label: t("Bot animation") },
      (0, import_react49.createElement)(Segmented, { label: t("Bot animation"), value: motion, className: "bt-motion-seg" }, MOTIONS.map(([id, label]) => (0, import_react49.createElement)("button", {
        key: id,
        type: "button",
        "aria-pressed": motion === id,
        onClick: () => {
          if (motion !== id) run2(actions.setPrefs({ motion: id }));
        }
      }, t(label))))
    )
  );
}
function BotsPage({ roster, actions, run: run2 }) {
  const [creating, setCreating] = (0, import_react49.useState)(false);
  return [
    (0, import_react49.createElement)(MainBotsSection, { key: "main", roster, actions, run: run2 }),
    (0, import_react49.createElement)(MotionSection, { key: "motion", roster, actions, run: run2 }),
    creating ? (0, import_react49.createElement)("div", { key: "create", "data-tour-form": "new-bot" }, (0, import_react49.createElement)(CreateBot, { roster, actions, inline: true, onBack: () => setCreating(false), onCreated: (bot) => {
      actions.allowTourClose?.();
      actions.openSettings("bots", bot.id);
    } })) : (0, import_react49.createElement)(
      "div",
      { key: "new", className: "bt-actions", "data-tour": "tour-new-bot" },
      (0, import_react49.createElement)("button", { type: "button", className: "bt-soft bt-soft-sm bt-with-icon", onClick: () => setCreating(true) }, (0, import_react49.createElement)(PlusIcon), t("New Bot"))
    ),
    (0, import_react49.createElement)(
      SetSection,
      { key: "bots", title: t("Bots · {count}", { count: roster.bots.length }), "data-tour": "tour-bot-list" },
      roster.bots.map((bot) => (0, import_react49.createElement)(
        "button",
        { key: bot.id, type: "button", className: "bt-set-row", onClick: () => actions.openSettings("bots", bot.id) },
        (0, import_react49.createElement)(
          "span",
          { className: "bt-set-bot" },
          (0, import_react49.createElement)(BotAvatar, { bot, size: 28, badge: false, live: false }),
          (0, import_react49.createElement)("span", { className: "bt-row-title" }, bot.name),
          bot.role ? (0, import_react49.createElement)("span", { className: "bt-tag" }, bot.role) : null,
          isMainOf(roster, bot.id) ? (0, import_react49.createElement)("span", { className: "bt-tag" }, t("Main Bot")) : null,
          bot.hidden && !isMainOf(roster, bot.id) ? (0, import_react49.createElement)("span", { className: "bt-tag" }, t("Hidden")) : null
        ),
        (0, import_react49.createElement)("span", { className: "bt-chevron" }, (0, import_react49.createElement)(ChevronRightIcon))
      ))
    ),
    (0, import_react49.createElement)(KeptPrivateSection, { key: "kept", roster, actions, run: run2, Section: SetSection, Row: SetRow })
  ];
}
function GroupsPage({ roster, actions, run: run2 }) {
  const [creating, setCreating] = (0, import_react49.useState)(false);
  return [
    creating ? (0, import_react49.createElement)(NewGroupForm, { key: "create", roster, actions, run: run2, onCancel: () => setCreating(false), onCreated: (room2) => {
      actions.allowTourClose?.();
      actions.openSettings("groups", room2.id);
    } }) : (0, import_react49.createElement)(
      "div",
      { key: "new", className: "bt-actions", "data-tour": "tour-new-group" },
      (0, import_react49.createElement)("button", { type: "button", className: "bt-soft bt-soft-sm bt-with-icon", disabled: roster.bots.length < 2, title: roster.bots.length < 2 ? t("A group chat needs at least two Bots") : void 0, onClick: () => setCreating(true) }, (0, import_react49.createElement)(PlusIcon), t("Create group chat"))
    ),
    (0, import_react49.createElement)(
      SetSection,
      { key: "groups", title: t("Group chats · {count}", { count: roster.rooms.length }), "data-tour": "tour-group-list" },
      roster.rooms.length === 0 ? (0, import_react49.createElement)(SetRow, { label: t("No group chats yet."), hint: t("A group chat lets several Bots work on one thing with you.") }) : roster.rooms.map((room2) => {
        const admin = roster.byId[room2.admin];
        return (0, import_react49.createElement)(
          "button",
          { key: room2.id, type: "button", className: "bt-set-row", onClick: () => actions.openSettings("groups", room2.id) },
          (0, import_react49.createElement)(
            "span",
            { className: "bt-set-bot" },
            (0, import_react49.createElement)(RoomAvatar, { room: room2, roster, size: 28 }),
            (0, import_react49.createElement)("span", { className: "bt-row-title" }, room2.name),
            (0, import_react49.createElement)("span", { className: "bt-tag" }, t("{count} members", { count: room2.members.length })),
            admin ? (0, import_react49.createElement)("span", { className: "bt-tag bt-tag-admin" }, (0, import_react49.createElement)(AdminStar), admin.name) : null,
            room2.hidden ? (0, import_react49.createElement)("span", { className: "bt-tag" }, t("Hidden")) : null
          ),
          (0, import_react49.createElement)("span", { className: "bt-chevron" }, (0, import_react49.createElement)(ChevronRightIcon))
        );
      })
    )
  ];
}
var PageBoundary = class extends import_react49.Component {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidUpdate(previous) {
    if (this.state.failed && previous.reset !== this.props.reset) this.setState({ failed: false });
  }
  componentDidCatch(error) {
    console.error("mark-bot: a settings page failed", error);
  }
  render() {
    return this.state.failed ? (0, import_react49.createElement)("div", { className: "bt-error", role: "alert" }, t("This page could not be shown.")) : this.props.children;
  }
};
function SettingsDialog({ page, id, roster, actions: rawActions, useUpdate, leaving = false, dsh }) {
  const actions = { ...rawActions, allowTourClose: () => releaseFormLock() };
  const [error, setError] = (0, import_react49.useState)("");
  const dialogRef = (0, import_react49.useRef)(null);
  const [tour, setTour] = (0, import_react49.useState)(null);
  const startTour = (0, import_react49.useCallback)((mode) => setTour({ mode, nonce: Date.now() }), []);
  const entranceRef = (0, import_react49.useRef)(null);
  const selfStartedRef = (0, import_react49.useRef)(false);
  const autoTriedRef = (0, import_react49.useRef)(/* @__PURE__ */ new Set());
  (0, import_react49.useEffect)(() => {
    if (tour !== null) return;
    const here = page ?? "general";
    const mode = here === "general" || here === "models" ? "full" : hasSectionTour(here) ? here : null;
    if (mode === null || autoTriedRef.current.has(mode)) return;
    if (!canAutoStartTour(mode)) return;
    autoTriedRef.current.add(mode);
    entranceRef.current = here;
    selfStartedRef.current = true;
    setTour({ mode, nonce: 1 });
  }, [page, tour]);
  const endTour = (0, import_react49.useCallback)(() => {
    const back2 = exitPageAfterTour({ selfStarted: selfStartedRef.current, entrance: entranceRef.current });
    entranceRef.current = null;
    selfStartedRef.current = false;
    setTour(null);
    if (back2 !== null) rawActions.openSettings(back2);
  }, [rawActions]);
  const close = (0, import_react49.useCallback)(() => {
    if (tour !== null) markTourSeen(tour.mode);
    actions.closeSettings();
  }, [tour, actions]);
  useEscape(close);
  const run2 = (promise) => Promise.resolve(promise).then(() => {
    setError("");
    return true;
  }).catch((failure) => {
    setError(failure?.message ?? String(failure));
    return false;
  });
  const bot = page === "bots" && id ? roster.byId[id] : void 0;
  const room2 = page === "groups" && id ? roster.roomsById[id] : void 0;
  const pages = SETTINGS_PAGES.filter(([key]) => key !== "models" || actions.providers !== void 0);
  const extra = dshPages(dsh);
  const section = page === "dsh" ? extra.find((row) => row.id === id) : void 0;
  const advanced = page === "models" && id === "advanced" && hasSection(dsh, "models");
  const shown = section ? "dsh" : pages.some(([key]) => key === page) ? page : "general";
  const usageFocus = shown === "usage" && id ? id : null;
  const label = section ? section.label : advanced ? t("Advanced settings") : t(pages.find(([key]) => key === shown)[1]);
  const back = bot ? t("Back to Bots") : room2 ? t("Back to group chats") : usageFocus ? t("All usage") : advanced ? t("Back to models") : null;
  const nav = useGlide(section ? `dsh:${section.id}` : shown, { axis: "y" });
  const pageKey = `${shown}:${bot?.id ?? room2?.id ?? section?.id ?? (advanced ? "advanced" : "")}`;
  const depth = bot || room2 || advanced ? 1 : 0;
  const last = (0, import_react49.useRef)({ key: pageKey, depth, move: "up" });
  if (last.current.key !== pageKey) {
    last.current = { key: pageKey, depth, move: depth > last.current.depth ? "in" : depth < last.current.depth ? "out" : "up" };
  }
  const [usageOpened, setUsageOpened] = (0, import_react49.useState)(shown === "usage");
  if (shown === "usage" && !usageOpened) setUsageOpened(true);
  const errorLine = error ? (0, import_react49.createElement)("div", { className: "bt-error", role: "alert", style: { padding: 0 } }, error) : null;
  const pageButton = (key, text) => (0, import_react49.createElement)("button", {
    key,
    type: "button",
    className: "bt-settings-item",
    "aria-current": shown === key ? "page" : void 0,
    onClick: () => actions.openSettings(key)
  }, (0, import_react49.createElement)(PAGE_ICONS[key]), t(text), key === "phone" ? (0, import_react49.createElement)("span", { className: "bt-tag", style: { marginLeft: "auto" } }, t("Beta")) : null);
  return (0, import_react49.createElement)(
    "div",
    { className: "bt-settings-layer", "data-leaving": leaving || void 0 },
    (0, import_react49.createElement)("div", { className: "bt-scrim", onMouseDown: close }),
    (0, import_react49.createElement)(
      "div",
      { className: "bt-settings", ref: dialogRef, role: "dialog", "aria-modal": true, "aria-label": t("Settings"), "data-shortcut-modal": "settings" },
      (0, import_react49.createElement)(
        "nav",
        { ref: nav.box, className: "bt-settings-nav", "aria-label": t("Settings pages") },
        (0, import_react49.createElement)("span", { ref: nav.thumb, className: "bt-thumb", "aria-hidden": true }),
        pages.filter(([key]) => !LAST_PAGES.has(key)).map(([key, text]) => pageButton(key, text)),
        extra.length > 0 ? (0, import_react49.createElement)("span", { className: "bt-settings-rule", "aria-hidden": true }) : null,
        extra.map((row) => (0, import_react49.createElement)("button", {
          key: `dsh:${row.id}`,
          type: "button",
          className: "bt-settings-item",
          "aria-current": section?.id === row.id ? "page" : void 0,
          onClick: () => actions.openSettings("dsh", row.id)
        }, (0, import_react49.createElement)("span", { className: "bt-settings-icon", "aria-hidden": true }, dsh.renderSlot("settings.section.icon", { size: 16, active: section?.id === row.id }, {
          only: row.id,
          fallback: (0, import_react49.createElement)(DSH_ICONS[row.id] ?? import_dsh_client_ui_primitives2.IconSettingsOutlineMedium, { size: 16 })
        })), row.label)),
        (0, import_react49.createElement)("span", { className: "bt-settings-rule", "aria-hidden": true }),
        pages.filter(([key]) => LAST_PAGES.has(key)).map(([key, text]) => pageButton(key, text))
      ),
      (0, import_react49.createElement)(
        "div",
        { className: "bt-settings-main" },
        (0, import_react49.createElement)(
          "div",
          { className: "bt-settings-head" },
          back ? (0, import_react49.createElement)("button", { type: "button", className: "bt-icon-btn", "aria-label": back, title: back, onClick: () => actions.openSettings(shown) }, (0, import_react49.createElement)(ChevronLeftIcon)) : null,
          (0, import_react49.createElement)("h2", { key: bot?.id ?? room2?.id ?? section?.id ?? (advanced ? "advanced" : shown) }, bot?.name ?? room2?.name ?? label),
          (0, import_react49.createElement)(
            "div",
            { className: "bt-settings-actions" },
            hasSectionTour(shown) ? (0, import_react49.createElement)("button", { type: "button", className: "bt-soft bt-soft-sm bt-tour-trigger", "data-tour-guide": shown, onClick: () => startTour(shown) }, t("Guide")) : null,
            dsh ? dsh.renderSlot("settings.action", {}) : null
          )
        ),
        shown === "usage" ? null : (0, import_react49.createElement)(
          "div",
          { key: pageKey, className: "bt-settings-scroll bt-settings-page", "data-move": last.current.move },
          errorLine,
          (0, import_react49.createElement)(
            PageBoundary,
            null,
            shown === "computer" ? (0, import_react49.createElement)(ComputerPage, { roster, actions, run: run2, Section: SetSection, Row: SetRow, Switch }) : null,
            shown === "general" ? (0, import_react49.createElement)(GeneralPage, { roster, actions, run: run2, dsh }) : null,
            shown === "models" && !advanced ? (0, import_react49.createElement)(ProvidersPage, { actions, run: run2, Section: SetSection, advanced: hasSection(dsh, "models") ? () => actions.openSettings("models", "advanced") : null }) : null,
            advanced ? (0, import_react49.createElement)("div", { className: "bt-dsh-section" }, dsh.renderSlot("settings.section", { close }, { only: "models" })) : null,
            section ? (0, import_react49.createElement)("div", { className: "bt-dsh-section" }, dsh.renderSlot("settings.section", { close }, { only: section.id })) : null,
            shown === "local-agents" ? (0, import_react49.createElement)(LocalAgentsPage, { run: run2, Section: SetSection, Row: SetRow }) : null,
            bot ? (0, import_react49.createElement)("div", { className: "bt-settings-form" }, (0, import_react49.createElement)(BotSettingsForm, { key: bot.id, bot, roster, actions, run: run2 })) : null,
            shown === "bots" && !bot ? (0, import_react49.createElement)(BotsPage, { roster, actions, run: run2 }) : null,
            room2 ? (0, import_react49.createElement)("div", { className: "bt-settings-form" }, (0, import_react49.createElement)(GroupSettingsForm, { key: room2.id, room: room2, roster, actions, run: run2 })) : null,
            shown === "groups" && !room2 ? (0, import_react49.createElement)(GroupsPage, { roster, actions, run: run2 }) : null,
            shown === "connectors" ? (0, import_react49.createElement)(ConnectorsPage, { roster, actions }) : null,
            shown === "im" ? (0, import_react49.createElement)(ImPage, { roster, actions }) : null,
            shown === "capabilities" ? (0, import_react49.createElement)(CapabilitiesPage, { roster, actions, run: run2 }) : null,
            shown === "phone" ? (0, import_react49.createElement)(PhonePage, { roster, actions, Section: SetSection, Row: SetRow }) : null,
            shown === "browser" ? (0, import_react49.createElement)(BrowserPage, { roster, actions, run: run2, Section: SetSection, Row: SetRow }) : null,
            shown === "schedules" ? (0, import_react49.createElement)(SchedulesPage, { roster, actions, start: id ?? void 0 }) : null,
            shown === "secrets" ? (0, import_react49.createElement)(SecretsPage, { roster, actions, run: run2, Section: SetSection }) : null,
            shown === "feedback" ? (0, import_react49.createElement)(FeedbackPage, { actions, run: run2, Section: SetSection, Row: SetRow }) : null,
            shown === "about" ? (0, import_react49.createElement)(AboutPage, { useUpdate, actions, run: run2, Section: SetSection, Row: SetRow, onStartTour: () => startTour("full") }) : null
          )
        ),
        usageOpened ? (0, import_react49.createElement)(
          "div",
          { key: "usage", className: "bt-settings-scroll bt-settings-usage", "data-off": shown === "usage" ? void 0 : "", "aria-hidden": shown === "usage" ? void 0 : true },
          shown === "usage" ? errorLine : null,
          (0, import_react49.createElement)(PageBoundary, { reset: shown }, (0, import_react49.createElement)(UsagePage, { roster, actions, focusId: usageFocus }))
        ) : null
      ),
      (0, import_react49.createElement)(SettingsTour, {
        tour,
        currentPage: shown,
        dialogRef,
        hasProviders: actions.providers !== void 0,
        onNavigate: (target) => actions.openSettings(target),
        onDismiss: endTour
      }),
      (0, import_react49.createElement)("button", { type: "button", className: "bt-settings-close", "aria-label": t("Close settings"), onClick: close }, (0, import_react49.createElement)(CloseIcon))
    )
  );
}

