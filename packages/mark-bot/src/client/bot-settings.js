// src/client/bot-settings.js
var import_react26 = require("react");
var capitalize = (word) => word[0].toUpperCase() + word.slice(1);
function InlineText({ label, value, placeholder, required = false, maxLength, multiline = false, onSave }) {
  const [draft, setDraft] = (0, import_react26.useState)(null);
  const reverting = (0, import_react26.useRef)(false);
  const commit = () => {
    const next = draft?.trim();
    setDraft(null);
    if (reverting.current) {
      reverting.current = false;
      return;
    }
    if (next === void 0 || next === (value ?? "") || required && next === "") return;
    void onSave(next);
  };
  return (0, import_react26.createElement)(multiline ? "textarea" : "input", {
    className: multiline ? "bt-bs-input bt-bs-area" : "bt-bs-input",
    value: draft ?? value ?? "",
    placeholder,
    maxLength,
    required,
    "aria-label": label,
    spellCheck: false,
    onChange: (event) => setDraft(event.target.value),
    onBlur: commit,
    onKeyDown: (event) => {
      if (event.key === "Escape") {
        event.stopPropagation();
        reverting.current = true;
        event.currentTarget.blur();
      }
      if (event.key === "Enter" && !multiline && !event.nativeEvent.isComposing) event.currentTarget.blur();
    }
  });
}
function Row({ label, hint, stack = false, children }) {
  return (0, import_react26.createElement)(
    "label",
    { className: stack ? "bt-set-row bt-bs-row bt-bs-stack" : "bt-set-row bt-bs-row" },
    (0, import_react26.createElement)("span", { className: "bt-set-copy" }, (0, import_react26.createElement)("span", { className: "bt-bs-label" }, label), hint ? (0, import_react26.createElement)("span", { className: "bt-set-hint" }, hint) : null),
    children
  );
}
function Card2({ title, children }) {
  return (0, import_react26.createElement)("section", { className: "bt-set-section" }, title ? (0, import_react26.createElement)("h3", null, title) : null, (0, import_react26.createElement)("div", { className: "bt-set-card" }, children));
}
function Switch({ on, label, disabled, onChange }) {
  return (0, import_react26.createElement)(
    "button",
    { type: "button", role: "switch", className: "bt-switch", "aria-checked": on, "aria-label": label, disabled, onClick: () => onChange(!on) },
    (0, import_react26.createElement)("span", { className: "bt-switch-knob", "aria-hidden": true })
  );
}
function SwitchRow({ label, hint, on, disabled, onChange }) {
  return (0, import_react26.createElement)(
    "div",
    { className: "bt-set-row bt-bs-row" },
    (0, import_react26.createElement)("span", { className: "bt-set-copy" }, (0, import_react26.createElement)("span", { className: "bt-bs-label" }, label), hint ? (0, import_react26.createElement)("span", { className: "bt-set-hint" }, hint) : null),
    (0, import_react26.createElement)(Switch, { on, label, disabled, onChange })
  );
}
function modelHint(bot, roster) {
  const shown = modelOf(bot, roster);
  if (shown === void 0) return t("Pick the model this Bot runs on.");
  if (!shown.served && (roster.models ?? []).length > 0) return t("This model is not available now. Pick another one.");
  if (bot.appliedModel && bot.appliedModel === bot.model) return t("Every message of this Bot runs on it.");
  return t("Applies from the next message.");
}
function ShapeRing({ shape, size }) {
  const maskId = (0, import_react26.useRef)("");
  if (maskId.current === "") maskId.current = `bt-ring-${nextMarkSerial()}`;
  const def = shapeOf(shape);
  const unit = def.size / size;
  const markup = `<defs><mask id="${maskId.current}" ${maskBox(def.size)}>${holes(def, `<g stroke="#000" stroke-width="${6 * unit}" stroke-linejoin="round">${bodyOf(def, "#000", true)}</g>`)}</mask></defs><g mask="url(#${maskId.current})" stroke="currentColor" stroke-width="${8 * unit}" stroke-linejoin="round">${bodyOf(def, "currentColor", true)}</g>`;
  return (0, import_react26.createElement)("svg", { className: "bt-ring", viewBox: `0 0 ${def.size} ${def.size}`, "aria-hidden": true, dangerouslySetInnerHTML: { __html: markup } });
}
var FAMILY_LABELS = {
  supervisor: "Supervisor",
  research: "Research",
  reviewer: "Reviewer",
  recorder: "Recorder",
  channel: "Channel",
  coder: "Coder",
  data: "Data",
  design: "Design",
  "store-ops": "Store ops",
  "tool-connector": "Tool connector",
  video: "Video",
  generic: "Generic",
  ops: "Ops",
  qa: "QA",
  finance: "Finance",
  market: "Market",
  security: "Security",
  writing: "Writing",
  search: "Search",
  ai: "AI"
};
function FamilyPicker({ slot, onPick, color, onColor, visible = FAMILY_SLOT_NAMES }) {
  const rows2 = [];
  for (let index = 0; index < visible.length; index += PICKER_COLUMNS) rows2.push(visible.slice(index, index + PICKER_COLUMNS));
  return (0, import_react26.createElement)(
    "div",
    { className: "bt-families", role: "group", "aria-label": t("Fish character") },
    (0, import_react26.createElement)("button", {
      type: "button",
      className: "bt-shape bt-fam-auto",
      "aria-pressed": !slot,
      "aria-label": t("Auto (by role)"),
      title: t("Auto (by role)"),
      onClick: () => onPick("")
    }, t("Auto (by role)")),
    rows2.map((row, index) => (0, import_react26.createElement)(
      "div",
      { key: index, className: "bt-families-row" },
      row.map((id) => (0, import_react26.createElement)("button", {
        key: id,
        type: "button",
        className: "bt-shape",
        "aria-pressed": slot === id,
        "aria-label": t(FAMILY_LABELS[id] ?? "Generic"),
        title: t(FAMILY_LABELS[id] ?? "Generic"),
        onClick: () => onPick(id)
      }, (0, import_react26.createElement)("span", { className: "bt-fam-ring" }, (0, import_react26.createElement)(BotMark, { bot: { id: "preview", avatar: { slot: id }, color }, size: 36 }))))
    )),
    onColor ? (0, import_react26.createElement)(
      "div",
      { className: "bt-colors", role: "group", "aria-label": t("Character color") },
      CHARACTER_COLORS.map((name) => (0, import_react26.createElement)("button", {
        key: name,
        type: "button",
        className: "bt-color",
        "aria-pressed": color === name,
        "aria-label": t(capitalize(name)),
        title: t(capitalize(name)),
        onClick: () => onColor(name)
      }, (0, import_react26.createElement)("span", { style: { background: paintCss(name) } })))
    ) : null
  );
}
function CharacterGrid({ look, hasPhoto = false, onShape, onColor }) {
  const shapes = [...PICKER_SHAPES, ...Object.keys(SHAPES).filter((id) => !Object.hasOwn(CHARACTERS, id))];
  if (!shapes.includes(look.shape)) shapes.push(look.shape);
  const rows2 = [];
  for (let index = 0; index < shapes.length; index += PICKER_COLUMNS) rows2.push(shapes.slice(index, index + PICKER_COLUMNS));
  return (0, import_react26.createElement)(
    import_react26.Fragment,
    null,
    (0, import_react26.createElement)("div", { className: "bt-shapes", role: "group", "aria-label": t("Character shape") }, rows2.map((row, index) => (0, import_react26.createElement)("div", { key: index, className: "bt-shape-row" }, row.map((id) => (0, import_react26.createElement)("button", {
      key: id,
      type: "button",
      className: "bt-shape",
      "aria-label": t(shapeOf(id).label),
      title: t(shapeOf(id).label),
      "aria-pressed": !hasPhoto && look.shape === id,
      onClick: () => onShape(id)
    }, (0, import_react26.createElement)(ShapeRing, { shape: id, size: 36 }), (0, import_react26.createElement)(BotMark, { look: { shape: id, color: look.color }, size: 36 })))))),
    (0, import_react26.createElement)("div", { className: "bt-colors", role: "group", "aria-label": t("Character color") }, CHARACTER_COLORS.map((color) => (0, import_react26.createElement)("button", {
      key: color,
      type: "button",
      className: "bt-color",
      "aria-label": t(capitalize(color)),
      title: t(capitalize(color)),
      "aria-pressed": look.color === color,
      onClick: () => onColor(color)
    }, (0, import_react26.createElement)("span", { style: { background: paintCss(color) } }))))
  );
}
function AvatarEditor({ bot, actions, run: run2, onClose, leaving = false }) {
  const look = lookOf(bot);
  const [tab, setTab] = (0, import_react26.useState)(look.image ? "upload" : "bot");
  const [over, setOver] = (0, import_react26.useState)(false);
  const ref = (0, import_react26.useRef)(null);
  const fileRef = (0, import_react26.useRef)(null);
  const intent = (0, import_react26.useRef)(0);
  (0, import_react26.useLayoutEffect)(() => () => {
    intent.current += 1;
  }, [bot.id, leaving]);
  const upload = (file) => {
    if (!file || leaving) return;
    const mine = ++intent.current;
    void avatarImage(file).then((image) => {
      if (intent.current !== mine) return;
      const base = { ...bot.avatar ?? {} };
      delete base.slot;
      void run2(actions.updateBot(bot.id, { avatar: { ...base, image }, avatarSlot: "" }));
    }, (failure) => {
      if (intent.current === mine) void run2(Promise.reject(failure));
    });
  };
  (0, import_react26.useEffect)(() => {
    const onDown = (event) => {
      if (!(event.target instanceof Element) || ref.current?.contains(event.target) || event.target.closest(".bt-avatar-trigger")) return;
      onClose();
    };
    const onKey = (event) => {
      if (event.key === "Escape") {
        event.stopPropagation();
        onClose();
      }
    };
    window.addEventListener("mousedown", onDown);
    window.addEventListener("keydown", onKey, true);
    return () => {
      window.removeEventListener("mousedown", onDown);
      window.removeEventListener("keydown", onKey, true);
    };
  }, [onClose]);
  (0, import_react26.useEffect)(() => {
    if (leaving || tab !== "upload") return void 0;
    const onPaste = (event) => {
      const file = [...event.clipboardData?.files ?? []].find((item) => item.type.startsWith("image/"));
      if (file) {
        event.preventDefault();
        upload(file);
      }
    };
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  }, [tab, bot, leaving]);
  const hasPhoto = Boolean(look.image);
  const glide = useGlide(tab);
  return (0, import_react26.createElement)(
    "div",
    { ref, className: "bt-avedit", role: "dialog", "aria-label": t("Avatar editor"), "data-leaving": leaving || void 0 },
    (0, import_react26.createElement)(
      "div",
      { className: "bt-avedit-top" },
      (0, import_react26.createElement)(
        "div",
        { ref: glide.box, role: "tablist", "aria-label": t("Avatar source"), className: "bt-avedit-tabs" },
        (0, import_react26.createElement)("span", { ref: glide.thumb, className: "bt-thumb", "aria-hidden": true }),
        [["bot", "Bot"], ["upload", "Upload"], ["library", "Library"]].map(([id, label]) => (0, import_react26.createElement)("button", { key: id, type: "button", role: "tab", className: "bt-avedit-tab", "aria-selected": tab === id, onClick: () => setTab(id) }, t(label)))
      ),
      (0, import_react26.createElement)("button", {
        type: "button",
        className: "bt-avedit-tab bt-avedit-reset",
        title: t("Reset character to default"),
        onClick: () => {
          intent.current += 1;
          run2(actions.updateBot(bot.id, { avatar: null, color: null }));
        }
      }, t("Reset"))
    ),
    tab === "bot" ? (0, import_react26.createElement)(
      "div",
      null,
      (0, import_react26.createElement)(FamilyPicker, {
        slot: bot.avatar?.slot,
        onPick: (slot) => {
          intent.current += 1;
          run2(actions.updateBot(bot.id, { avatarSlot: slot }));
        },
        color: bot.color,
        onColor: (color) => {
          intent.current += 1;
          run2(actions.updateBot(bot.id, { color }));
        }
      })
    ) : null,
    tab === "upload" ? (0, import_react26.createElement)(
      "div",
      {
        className: "bt-dropzone",
        "data-over": over || void 0,
        onDragOver: (event) => {
          event.preventDefault();
          setOver(true);
        },
        onDragLeave: () => setOver(false),
        onDrop: (event) => {
          event.preventDefault();
          setOver(false);
          upload(event.dataTransfer.files?.[0]);
        }
      },
      hasPhoto ? (0, import_react26.createElement)("img", { src: look.image, alt: "" }) : null,
      (0, import_react26.createElement)("div", null, t("Drag, drop, or paste an image")),
      (0, import_react26.createElement)(
        "div",
        { className: "bt-actions", style: { justifyContent: "center" } },
        (0, import_react26.createElement)("button", { type: "button", className: "bt-soft bt-soft-sm", onClick: () => fileRef.current?.click() }, hasPhoto ? t("Replace") : t("Browse files")),
        hasPhoto ? (0, import_react26.createElement)("button", { type: "button", className: "bt-soft bt-soft-sm", onClick: () => {
          intent.current += 1;
          run2(actions.updateBot(bot.id, { avatar: hasShape(bot.avatar?.shape) ? { shape: bot.avatar.shape } : null }));
        } }, t("Remove photo")) : null
      ),
      (0, import_react26.createElement)("input", { ref: fileRef, type: "file", accept: "image/png,image/jpeg,image/webp,image/gif", hidden: true, onChange: (event) => {
        const file = event.target.files?.[0];
        event.target.value = "";
        upload(file);
      } })
    ) : null,
    // A photo from the library is the same photo the user uploaded before: the Bot
    // keeps its own copy, and the library keeps its entry.
    tab === "library" ? (0, import_react26.createElement)(AvatarLibraryPanel, {
      actions,
      onPick: (entry) => {
        intent.current += 1;
        run2(actions.updateBot(bot.id, { avatar: { ...bot.avatar, image: entry.image }, avatarSlot: "" }));
      }
    }) : null
  );
}
function MemoryCard({ bot, actions }) {
  const count = useMemoryCount(bot.id, actions);
  const label = count === null ? t("Loading…") : count === 0 ? t("Nothing saved yet") : count === 1 ? t("1 entry") : t("{count} entries", { count });
  return (0, import_react26.createElement)(
    Card2,
    { title: t("Memory") },
    (0, import_react26.createElement)(
      "button",
      { type: "button", className: "bt-set-row bt-bs-row", "aria-label": t("Manage {name}'s memory", { name: bot.name }), onClick: () => actions.openMemory(bot.id) },
      (0, import_react26.createElement)("span", { className: "bt-set-copy" }, (0, import_react26.createElement)("span", { className: "bt-bs-label" }, label)),
      (0, import_react26.createElement)("span", { className: "bt-mem-row-go" }, t("Manage"), (0, import_react26.createElement)(ChevronRightIcon))
    )
  );
}
function BotSettingsForm({ bot, roster, actions, run: run2 }) {
  const [editing, setEditing] = (0, import_react26.useState)(false);
  const [editorShown, editorLeaving] = useLinger(editing, 120);
  const [confirming, setConfirming] = (0, import_react26.useState)(false);
  const closeEditor = (0, import_react26.useCallback)(() => setEditing(false), []);
  (0, import_react26.useEffect)(() => {
    if (!confirming) return void 0;
    const timer = setTimeout(() => setConfirming(false), 4e3);
    return () => clearTimeout(timer);
  }, [confirming]);
  const isMainBot = isMainOf(roster, bot.id);
  const onlyMain = isMainBot && (roster.mainBotIds ?? []).length === 1;
  const isTile = roster.mainBotId === bot.id;
  const inGroup = (roster.rooms ?? []).some((room2) => room2.members?.includes(bot.id));
  const privateHint = t("Other Bots cannot read its folder, memory or chats, and you approve what it shares with them.");
  const privacyHint = bot.private === true ? privateHint : isMainBot ? t("A Main Bot cannot be private.") : inGroup ? t("Leave its group chats before making it private.") : !bot.workDir ? t("Choose a working folder of its own first.") : privateHint;
  const save = (patch) => run2(actions.updateBot(bot.id, patch));
  const duplicate = () => run2(actions.duplicateBot(bot.id).then((copy2) => actions.openSession(copy2.id)));
  const remove = () => {
    if (confirming) void run2(actions.deleteBot(bot.id));
    else setConfirming(true);
  };
  (0, import_react26.useEffect)(() => {
    void actions.refreshModels?.();
  }, [bot.id]);
  return (0, import_react26.createElement)(
    "div",
    { className: "bt-bs" },
    (0, import_react26.createElement)(
      "div",
      { className: "bt-bs-hero" },
      (0, import_react26.createElement)(
        "div",
        { className: "bt-avatar-anchor" },
        (0, import_react26.createElement)(
          "button",
          { type: "button", className: "bt-avatar-trigger", "aria-label": t("Edit Bot avatar"), "aria-expanded": editing, onClick: () => setEditing((value) => !value) },
          (0, import_react26.createElement)(BotMark, { bot, size: 64, live: true }),
          (0, import_react26.createElement)("span", { className: "bt-avatar-pencil", "aria-hidden": true }, (0, import_react26.createElement)(PencilIcon))
        ),
        editorShown ? (0, import_react26.createElement)(AvatarEditor, { bot, actions, run: run2, onClose: closeEditor, leaving: editorLeaving }) : null
      ),
      (0, import_react26.createElement)(
        "div",
        { className: "bt-bs-who" },
        (0, import_react26.createElement)("span", { className: "bt-bs-name" }, bot.name),
        (0, import_react26.createElement)("span", { className: "bt-bs-sub" }, [bot.role, isMainBot ? t("Main Bot") : ""].filter(Boolean).join(" · ") || t("Bot"))
      )
    ),
    (0, import_react26.createElement)(
      Card2,
      { title: t("Profile") },
      (0, import_react26.createElement)(Row, { label: t("Name") }, (0, import_react26.createElement)(InlineText, { label: t("Name"), value: bot.name, placeholder: "Bob", required: true, maxLength: 40, onSave: (name) => save({ name }) })),
      (0, import_react26.createElement)(Row, { label: t("Label"), hint: t("Optional. Shown under the name.") }, (0, import_react26.createElement)(InlineText, { label: t("Label"), value: bot.role, placeholder: t("Research, admin…"), maxLength: 24, onSave: (role) => save({ role }) }))
    ),
    (0, import_react26.createElement)(RunModeCard, { bot, roster, actions, run: run2, Card: Card2 }),
    (0, import_react26.createElement)(
      Card2,
      { title: t("Model") },
      (0, import_react26.createElement)(
        "div",
        { className: "bt-set-row bt-bs-row" },
        (0, import_react26.createElement)("span", { className: "bt-set-copy" }, (0, import_react26.createElement)("span", { className: "bt-bs-label" }, t("Model")), (0, import_react26.createElement)("span", { className: "bt-set-hint" }, modelHint(bot, roster))),
        (0, import_react26.createElement)(ModelMenu, { bot, roster, actions, run: run2 })
      )
    ),
    (0, import_react26.createElement)(
      Card2,
      { title: t("Working folder") },
      (0, import_react26.createElement)(
        "div",
        { className: "bt-set-row bt-bs-row" },
        (0, import_react26.createElement)("span", { className: "bt-set-copy" }, (0, import_react26.createElement)("span", { className: "bt-bs-label" }, t("Folder"))),
        (0, import_react26.createElement)(FolderMenu, { value: bot.workDir, actions, run: run2, onPick: (workDir) => save({ workDir }) })
      )
    ),
    (0, import_react26.createElement)(
      Card2,
      { title: t("Privacy") },
      (0, import_react26.createElement)(SwitchRow, {
        label: t("Private"),
        hint: privacyHint,
        on: bot.private === true,
        disabled: bot.private !== true && (isMainBot || inGroup || !bot.workDir),
        onChange: (value) => save({ private: value })
      })
    ),
    (0, import_react26.createElement)(
      Card2,
      { title: t("Instructions") },
      (0, import_react26.createElement)(
        Row,
        { label: t("What this Bot does"), hint: t("Its job on the team. Part of the Bot's system prompt."), stack: true },
        (0, import_react26.createElement)(InlineText, { label: t("Instructions"), value: bot.instructions, multiline: true, placeholder: t("What this Bot is responsible for…"), onSave: (instructions) => save({ instructions }) })
      )
    ),
    (0, import_react26.createElement)(BotCapabilitiesCard, { bot, roster, actions, run: run2, Card: Card2, SwitchRow }),
    (0, import_react26.createElement)(BotComputerCard, { bot, roster, actions, run: run2, Card: Card2, Row }),
    roster.memory === false ? null : (0, import_react26.createElement)(MemoryCard, { bot, actions }),
    (0, import_react26.createElement)(BotSchedules, { bot, roster, actions }),
    (0, import_react26.createElement)(
      Card2,
      { title: t("Main Bot") },
      onlyMain ? (0, import_react26.createElement)(
        "div",
        { className: "bt-set-row bt-bs-row" },
        (0, import_react26.createElement)(
          "span",
          { className: "bt-set-copy" },
          (0, import_react26.createElement)("span", { className: "bt-bs-label" }, t("Main Bot")),
          (0, import_react26.createElement)("span", { className: "bt-set-hint" }, t("The only Main Bot. To hand the role to another Bot, use Main Bot on the Bots page."))
        ),
        (0, import_react26.createElement)("button", { type: "button", className: "bt-soft bt-soft-sm", onClick: () => actions.openSettings("bots") }, t("Change"))
      ) : (0, import_react26.createElement)(SwitchRow, {
        label: t("Main Bot"),
        hint: bot.private === true ? t("A private Bot cannot be a Main Bot.") : t("Can create and change Bots, and runs every group chat."),
        on: isMainBot,
        disabled: bot.private === true,
        onChange: (on) => run2(actions.setMain(bot.id, on))
      })
    ),
    // The Main Bot tile is always first and always shown, like in the context menu.
    isTile ? null : (0, import_react26.createElement)(
      Card2,
      { title: t("Sidebar") },
      (0, import_react26.createElement)(SwitchRow, { label: t("Pin"), hint: t("Kept above the other chats."), on: bot.pinned === true, onChange: (pinned) => run2(actions.setFlags(bot.id, { pinned })) }),
      isMainBot ? null : (0, import_react26.createElement)(SwitchRow, { label: t("Hide from sidebar"), hint: t("Search still finds it."), on: bot.hidden === true, onChange: (hidden) => run2(actions.setFlags(bot.id, { hidden })) })
    ),
    (0, import_react26.createElement)(
      Card2,
      { title: t("Manage") },
      bot.private === true ? null : (0, import_react26.createElement)(
        "button",
        { type: "button", className: "bt-set-row bt-bs-row", onClick: duplicate },
        (0, import_react26.createElement)("span", { className: "bt-set-copy" }, (0, import_react26.createElement)("span", { className: "bt-bs-label" }, t("Duplicate")), (0, import_react26.createElement)("span", { className: "bt-set-hint" }, t("A copy with the same job and model, and fresh memory."))),
        (0, import_react26.createElement)("span", { className: "bt-chevron" }, (0, import_react26.createElement)(ChevronRightIcon))
      ),
      isMainBot ? null : (0, import_react26.createElement)(
        "button",
        { type: "button", className: "bt-set-row bt-bs-row bt-bs-danger", "data-confirm": confirming || void 0, onClick: remove },
        (0, import_react26.createElement)(
          "span",
          { className: "bt-set-copy" },
          (0, import_react26.createElement)("span", { className: "bt-bs-label" }, confirming ? t("Delete {name}?", { name: bot.name }) : t("Delete Bot")),
          (0, import_react26.createElement)("span", { className: "bt-set-hint" }, confirming ? t("Click again to delete. Its chats are archived.") : t("Removes the Bot from the team."))
        ),
        (0, import_react26.createElement)("span", { className: "bt-chevron" }, (0, import_react26.createElement)(ChevronRightIcon))
      )
    )
  );
}
var BOT_SETTINGS_CSS = `
.bt-bs{display:flex;flex-direction:column;gap:18px}
.bt-bs-hero{display:flex;align-items:center;gap:14px;padding:2px 4px}
.bt-bs-who{display:flex;flex-direction:column;min-width:0;gap:2px}
.bt-bs-name{font-size:17px;line-height:24px;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.bt-bs-sub{font-size:13px;line-height:18px;color:var(--bt-ink-2)}
.bt-bs .bt-avedit{left:0;transform:none;width:min(284px,calc(100vw - 32px))}
.bt-bs-row{min-height:48px}
label.bt-bs-row{cursor:text}
.bt-bs-row>.bt-set-copy{flex:1 1 auto}
.bt-bs-label{font-size:13px;line-height:18px;font-weight:500}
.bt-bs-row .bt-model-trigger{flex:none;max-width:58%}
.bt-bs-input{flex:0 1 220px;width:0;min-width:96px;height:30px;box-sizing:border-box;margin:-4px -6px -4px 0;padding:0 8px;border:1px solid transparent;border-radius:8px;background:none;color:var(--bt-ink);font:inherit;font-size:13px;text-align:right;outline:none;transition:background-color .12s ease,border-color .12s ease}
.bt-bs-input:hover{background:var(--bt-hover)}
.bt-bs-input:focus{background:var(--bt-main);border-color:var(--bt-line-2);text-align:left}
.bt-bs-input::placeholder{color:var(--bt-ink-3)}
.bt-bs-stack{flex-direction:column;align-items:stretch;gap:8px}
.bt-bs-area{flex:none;width:auto;min-height:112px;height:auto;margin:0 -6px -4px;padding:8px;line-height:19px;text-align:left;resize:vertical;background:var(--bt-hover)}
.bt-bs-area:hover{background:var(--bt-active)}
.bt-bs-danger .bt-bs-label{color:var(--bt-danger)}
.bt-bs-danger[data-confirm]{background:color-mix(in srgb,var(--bt-danger) 8%,transparent)}
.bt-bs-danger[data-confirm]:hover{background:color-mix(in srgb,var(--bt-danger) 12%,transparent)}
.bt-switch{position:relative;flex:none;width:36px;height:20px;padding:0;border:0;border-radius:999px;background:var(--bt-line-2);cursor:pointer;transition:background-color .2s ease}
.bt-switch[aria-checked=true]{background:var(--bt-accent)}
.bt-switch:disabled{opacity:.45;cursor:default}
.bt-switch:focus-visible{outline:2px solid var(--bt-accent);outline-offset:2px}
.bt-switch-knob{position:absolute;top:2px;left:2px;width:16px;height:16px;border-radius:999px;background:#fff;box-shadow:0 1px 2px rgba(0,0,0,.2);transition:${spring(SPRING_SHAPE, "transform")},${spring(SPRING_TAP, "width")}}
.bt-switch[aria-checked=true] .bt-switch-knob{transform:translateX(16px)}
.bt-switch:active:not(:disabled) .bt-switch-knob{width:21px}
.bt-switch[aria-checked=true]:active:not(:disabled) .bt-switch-knob{transform:translateX(11px)}
.bt-avedit :is(.bt-shapes,.bt-colors,.bt-dropzone){animation:bt-veil-in .18s ease-out}
@media (prefers-reduced-motion:reduce){.bt-switch,.bt-switch-knob{transition:none}.bt-avedit :is(.bt-shapes,.bt-colors,.bt-dropzone){animation:none}}
`;

