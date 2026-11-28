// src/client/create-bot.js
var import_react37 = require("react");
var pick = (list) => list[Math.floor(Math.random() * list.length)];
var randomSlot = (avoid = "") => pick(FAMILY_SLOT_NAMES.filter((slot) => slot !== avoid));
var randomLook = (avoid = {}) => {
  const colors = DEFAULT_COLORS.filter((color) => color !== avoid.color);
  return { slot: randomSlot(avoid.slot), color: pick(colors) };
};
function CreateBot({ roster, actions, start, brief = "", onBack, canGoBack, onCreated, inline = false }) {
  const [look, setLook] = (0, import_react37.useState)(() => randomLook());
  const [image, setImage] = (0, import_react37.useState)(null);
  const [library, setLibrary] = (0, import_react37.useState)(false);
  const [name, setName] = (0, import_react37.useState)(start?.name ?? "");
  const [mode, setMode] = (0, import_react37.useState)("model");
  const [model, setModel] = (0, import_react37.useState)(() => startModel(roster));
  const [agentModel, setAgentModel] = (0, import_react37.useState)("");
  const [ownLook, setOwnLook] = (0, import_react37.useState)(false);
  const [effort, setEffort] = (0, import_react37.useState)(void 0);
  const [busy, setBusy] = (0, import_react37.useState)(false);
  const [error, setError] = (0, import_react37.useState)("");
  const fileRef = (0, import_react37.useRef)(null);
  const frame = (0, import_react37.useRef)(null);
  const localAgents = useLocalAgents(mode === "local");
  const [reading, readModels] = useAgentModels(actions);
  const local = mode === "local";
  const chosen = local ? agentModel : model;
  useEscape(onBack);
  (0, import_react37.useEffect)(() => {
    if (inline) frame.current?.scrollIntoView({ block: "start", behavior: "smooth" });
  }, []);
  const fallbackName = freshBotName(roster, t("New Bot"));
  const finalName = name.trim() || fallbackName;
  const clash = roster.bots.some((bot) => bot.name.toLowerCase() === finalName.toLowerCase());
  const problem = nameProblem(finalName);
  const blocked = busy || clash || Boolean(problem) || local && chosen === "";
  const create = async () => {
    if (blocked) return;
    setError("");
    setBusy(true);
    try {
      const bot = await actions.createBot(createPayload({ name: finalName, look, image, model: chosen, effort: local ? void 0 : effort, brief, ownLook, sectionId: start?.sectionId }));
      onCreated(bot);
    } catch (failure) {
      setError(failure?.message ?? String(failure));
      setBusy(false);
    }
  };
  const upload = (file) => {
    if (!file) return;
    setError("");
    avatarImage(file).then((data) => {
      setImage(data);
      setLook((current) => ({ color: current.color }));
    }, (failure) => setError(failure?.message ?? String(failure)));
  };
  const pickAgent = (agent) => {
    setAgentModel(`${agent.route}/default`);
    readModels(agent.route);
  };
  const worn = local && chosen !== "" && !ownLook ? agentAvatar(routeOf(chosen))?.image : void 0;
  const previewImage = image ?? worn;
  const previewBot = { id: "new-bot", color: look.color, avatar: { ...look.slot ? { slot: look.slot } : {}, ...previewImage ? { image: previewImage } : {} } };
  const card = (0, import_react37.createElement)(
    "div",
    { className: "bt-create-card" },
    (0, import_react37.createElement)(RunModeSwitch, { mode, setMode }),
    (0, import_react37.createElement)(
      "div",
      { className: "bt-create-preview" },
      // The key remounts the mark, so every new pick plays the pop.
      (0, import_react37.createElement)(
        "span",
        { key: `${look.slot ?? ""}:${look.color}:${previewImage ? "photo" : ""}`, className: "bt-create-pop" },
        (0, import_react37.createElement)(BotMark, { bot: previewBot, size: 88, live: true, gaze: true, pokeable: true })
      ),
      (0, import_react37.createElement)("span", { className: "bt-create-name" }, finalName)
    ),
    (0, import_react37.createElement)("div", { className: "bt-create-step" }, t("Look")),
    (0, import_react37.createElement)(
      "div",
      { className: "bt-create-looks" },
      (0, import_react37.createElement)(FamilyPicker, {
        slot: look.slot,
        onPick: (slot) => {
          setImage(null);
          setOwnLook(true);
          setLook((current) => ({ ...current, slot }));
        },
        color: look.color,
        onColor: (color) => {
          setImage(null);
          setOwnLook(true);
          setLook((current) => ({ ...current, color }));
        }
      }),
      (0, import_react37.createElement)(
        "div",
        { className: "bt-actions bt-create-lookbar" },
        (0, import_react37.createElement)("button", { type: "button", className: "bt-soft bt-soft-sm", onClick: () => {
          setImage(null);
          setOwnLook(true);
          setLook((current) => randomLook(current));
        } }, t("Shuffle")),
        (0, import_react37.createElement)("button", { type: "button", className: "bt-soft bt-soft-sm", onClick: () => fileRef.current?.click() }, image ? t("Replace photo") : t("Upload photo")),
        (0, import_react37.createElement)("button", { type: "button", className: "bt-soft bt-soft-sm", "aria-expanded": library, onClick: () => setLibrary((value) => !value) }, t("Library")),
        image ? (0, import_react37.createElement)("button", { type: "button", className: "bt-soft bt-soft-sm", onClick: () => {
          setImage(null);
          setLook((current) => ({ ...current, slot: randomSlot(current.slot) }));
        } }, t("Remove photo")) : null,
        (0, import_react37.createElement)("input", { ref: fileRef, type: "file", accept: "image/png,image/jpeg,image/webp,image/gif", hidden: true, onChange: (event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          upload(file);
        } })
      )
    ),
    // The library is a block of its own under the look, not a part of the button row.
    library ? (0, import_react37.createElement)(AvatarLibraryPanel, { actions, onPick: (entry) => {
      setImage(entry.image);
      setLook((current) => ({ color: current.color }));
      setLibrary(false);
    } }) : null,
    (0, import_react37.createElement)(
      "label",
      { className: "bt-field" },
      (0, import_react37.createElement)("span", { className: "bt-field-label" }, t("Name")),
      (0, import_react37.createElement)("input", {
        className: "bt-input",
        autoFocus: !inline,
        value: name,
        placeholder: fallbackName,
        maxLength: 40,
        "aria-label": t("Name"),
        onChange: (event) => setName(event.target.value),
        onKeyDown: (event) => {
          if (event.key === "Enter" && !event.nativeEvent.isComposing) {
            event.preventDefault();
            void create();
          }
        }
      }),
      problem ? (0, import_react37.createElement)("span", { className: "bt-note bt-danger" }, hostText(problem)) : clash ? (0, import_react37.createElement)("span", { className: "bt-note bt-danger" }, t("A Bot named {name} already exists", { name: finalName })) : null
    ),
    local ? (0, import_react37.createElement)(
      "div",
      { className: "bt-field" },
      (0, import_react37.createElement)("span", { className: "bt-field-label" }, t("Local agent")),
      (0, import_react37.createElement)(CliList, { ...localAgents, selected: routeOf(chosen), onPick: pickAgent, actions })
    ) : null,
    !local || chosen !== "" ? (0, import_react37.createElement)(
      "div",
      { className: "bt-field" },
      (0, import_react37.createElement)("span", { className: "bt-field-label" }, t("Model"), local && reading ? (0, import_react37.createElement)(ReadingModels) : null),
      (0, import_react37.createElement)(ModelMenu, { bot: { id: "new-bot", name: finalName, model: chosen || void 0, effort: local ? void 0 : effort }, roster, actions, wide: true, onPick: (ref) => {
        if (local) {
          setAgentModel(ref);
          return;
        }
        setModel(ref);
        setEffort(void 0);
      }, onPickEffort: (picked) => setEffort(picked ?? null) }),
      (0, import_react37.createElement)("span", { className: "bt-note" }, chosen ? t("The Bot runs on this model. You can change it later in its details.") : modelsFor(roster.models).length > 0 ? t("Pick a model here, or the Bot asks for one in its chat.") : t("Add a provider and a model in DeepSeek Harness first, or pick one in the Bot's chat later."))
    ) : null,
    error ? (0, import_react37.createElement)("div", { className: "bt-error", role: "alert", style: { padding: 0 } }, error) : null,
    (0, import_react37.createElement)(
      "div",
      { className: "bt-create-foot" },
      (0, import_react37.createElement)("button", { type: "button", className: "bt-soft", onClick: onBack }, canGoBack ? t("Back") : t("Cancel")),
      (0, import_react37.createElement)("button", { type: "button", className: "bt-send bt-create-go", disabled: blocked, onClick: () => void create() }, busy ? t("Creating…") : t("Create"))
    )
  );
  if (inline) return (0, import_react37.createElement)("div", { ref: frame, className: "bt-create-inline", role: "group", "aria-label": t("Create Bot") }, card);
  return (0, import_react37.createElement)(
    "div",
    { className: "bt-create", role: "dialog", "aria-label": t("Create Bot") },
    (0, import_react37.createElement)(
      "div",
      { className: "bt-create-head" },
      canGoBack ? (0, import_react37.createElement)("button", { type: "button", className: "bt-icon-btn", "aria-label": t("Back to new chat"), onClick: onBack }, (0, import_react37.createElement)(ChevronLeftIcon)) : (0, import_react37.createElement)("span", { className: "bt-create-gap" }),
      (0, import_react37.createElement)("span", { className: "bt-create-title" }, t("Create Bot")),
      (0, import_react37.createElement)("button", { type: "button", className: "bt-icon-btn", "aria-label": t("Close"), onClick: () => actions.closeOverlay() }, (0, import_react37.createElement)(CloseIcon))
    ),
    (0, import_react37.createElement)("div", { className: "bt-create-body" }, card)
  );
}

