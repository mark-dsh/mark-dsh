// src/client/new-chat.js
var import_react56 = require("react");
function NewChat({ mode, sectionId = null, paneLeft, roster, actions }) {
  const [query, setQuery] = (0, import_react56.useState)("");
  const [picked, setPicked] = (0, import_react56.useState)([]);
  const [group, setGroup] = (0, import_react56.useState)(mode === "group");
  const [admin, setAdmin] = (0, import_react56.useState)(null);
  const [message, setMessage] = (0, import_react56.useState)("");
  const [busy, setBusy] = (0, import_react56.useState)(false);
  const [error, setError] = (0, import_react56.useState)("");
  const [cursor, setCursor] = (0, import_react56.useState)(0);
  const [draft, setDraft] = (0, import_react56.useState)(mode === "create" ? { name: "", fromList: false, sectionId } : null);
  const inputRef = (0, import_react56.useRef)(null);
  const close = () => actions.closeOverlay();
  useEscape(close);
  const wanted = query.trim().toLowerCase();
  const matches2 = roster.bots.filter((bot) => !picked.includes(bot.id) && bot.id !== admin && (wanted === "" || bot.name.toLowerCase().includes(wanted) || (bot.role ?? "").toLowerCase().includes(wanted)));
  const choosingAdmin = group && admin === null;
  const exact = roster.bots.some((bot) => bot.name.toLowerCase() === wanted);
  const pickedBots = picked.map((id) => roster.byId[id]).filter(Boolean);
  const run2 = async (task) => {
    if (busy) return;
    setError("");
    setBusy(true);
    try {
      await task();
    } catch (failure) {
      setError(failure?.message ?? String(failure));
    } finally {
      setBusy(false);
    }
  };
  const pick2 = (bot) => {
    setPicked((current) => [...current, bot.id]);
    setQuery("");
    setCursor(0);
    inputRef.current?.focus();
  };
  const chooseAdmin = (bot) => {
    setAdmin(bot.id);
    setQuery("");
    setCursor(0);
    inputRef.current?.focus();
  };
  const openBot = (bot) => run2(async () => {
    if (choosingAdmin) {
      chooseAdmin(bot);
      return;
    }
    if (group || picked.length > 0) {
      pick2(bot);
      return;
    }
    if (bot.hidden || sectionId && bot.sectionId !== sectionId) {
      await actions.setFlags(bot.id, { ...bot.hidden ? { hidden: false } : {}, ...sectionId ? { sectionId } : {} });
    }
    if (message.trim()) await actions.send(bot.id, message.trim());
    actions.openSession(bot.id);
    close();
  });
  const createBot = () => {
    if (busy) return;
    setError("");
    setDraft({ name: query.trim() !== "" && !exact ? query.trim() : "", fromList: true, sectionId });
  };
  const created = (bot) => {
    close();
    actions.openSession(bot.id);
    actions.showDetails(bot.id, "settings");
  };
  const makeGroup = async () => {
    if (admin === null || picked.length === 0) return;
    const text = message.trim();
    const room2 = await actions.createRoom([admin, ...picked], { admin, ...sectionId ? { sectionId } : {}, ...text ? {} : { greet: true } });
    if (text) await actions.send(room2.id, text);
    actions.openSession(room2.id);
    close();
  };
  const createGroup = () => run2(makeGroup);
  const sendMessage = () => run2(async () => {
    const text = message.trim();
    if (group && admin !== null) {
      await makeGroup();
      return;
    }
    if (text === "" || picked.length === 0) return;
    if (picked.length === 1) {
      if (sectionId) await actions.setFlags(picked[0], { sectionId });
      await actions.send(picked[0], text);
      actions.openSession(picked[0]);
      close();
      return;
    }
    const room2 = await actions.createRoom(picked, sectionId ? { sectionId } : {});
    await actions.send(room2.id, text);
    actions.openSession(room2.id);
    close();
  });
  const options = [];
  if (!group && picked.length === 0 && mode !== "search" && wanted === "") {
    options.push({ key: "new", icon: (0, import_react56.createElement)(PlusIcon), label: t("Create new Bot"), run: createBot });
    options.push({ key: "group", icon: (0, import_react56.createElement)(PeopleIcon), label: t("Create group chat"), run: () => {
      setGroup(true);
      setCursor(0);
      inputRef.current?.focus();
    } });
    if ((roster.agents ?? []).length === 0 && actions.addAgent) {
      options.push({ key: "agent", icon: (0, import_react56.createElement)(import_dsh_client_ui_primitives.FishLogo, { size: 16 }), label: t("Add DSH Agent"), run: () => run2(async () => {
        await actions.addAgent();
        close();
      }) });
    }
  }
  for (const bot of matches2) {
    options.push({ key: bot.id, bot, label: bot.name, hint: choosingAdmin ? t("Make admin") : group || picked.length > 0 ? t("Add to group chat") : void 0, run: () => openBot(bot) });
  }
  if (wanted !== "" && !exact && mode !== "search") options.push({ key: "create", icon: (0, import_react56.createElement)(PlusIcon), label: t("Create new Bot “{name}”", { name: query.trim() }), run: createBot });
  const active = Math.min(cursor, Math.max(options.length - 1, 0));
  const listed = options.map((option) => option.key).join("\n");
  const glide = useGlide(`${active}
${listed}`, { axis: "y", ...QUICK_EDGES });
  useFlip(glide.box, listed, "[data-flip]");
  const drop = (0, import_react56.useRef)(null);
  useMorph(drop, listed);
  if (draft) {
    return (0, import_react56.createElement)(
      "div",
      { className: "bt-pane", style: { left: paneLeft } },
      (0, import_react56.createElement)(CreateBot, {
        roster,
        actions,
        start: draft,
        brief: message.trim(),
        canGoBack: draft.fromList,
        onBack: draft.fromList ? () => {
          setDraft(null);
          setTimeout(() => inputRef.current?.focus());
        } : close,
        onCreated: created
      })
    );
  }
  const adminBot = admin === null ? void 0 : roster.byId[admin];
  const recipients = adminBot ? [adminBot, ...pickedBots] : pickedBots;
  const placeholder = recipients.length > 0 ? t("Message {name}", { name: recipients.map((bot) => bot.name).join(t(" and ")) }) : t("Message Bot");
  const unpick = () => {
    if (picked.length > 0) setPicked((current) => current.slice(0, -1));
    else if (admin !== null) setAdmin(null);
  };
  return (0, import_react56.createElement)(
    "div",
    { className: "bt-pane", style: { left: paneLeft } },
    (0, import_react56.createElement)(
      "div",
      { className: "bt-newchat", role: "dialog", "aria-label": mode === "search" ? t("Search") : t("New chat") },
      (0, import_react56.createElement)(
        "div",
        { className: "bt-to" },
        (0, import_react56.createElement)("span", { className: "bt-to-label" }, t("To:")),
        adminBot ? (0, import_react56.createElement)(
          "span",
          { key: adminBot.id, className: "bt-token bt-token-admin", title: t("Admin") },
          (0, import_react56.createElement)(BotMark, { bot: adminBot, size: 16 }),
          adminBot.name,
          (0, import_react56.createElement)(AdminStar),
          (0, import_react56.createElement)("button", { type: "button", "aria-label": t("Remove {name}", { name: adminBot.name }), onClick: () => setAdmin(null) }, "×")
        ) : null,
        choosingAdmin ? (0, import_react56.createElement)("span", { className: "bt-to-star", "aria-hidden": true }, (0, import_react56.createElement)(AdminStar)) : null,
        pickedBots.map((bot) => (0, import_react56.createElement)(
          "span",
          { key: bot.id, className: "bt-token" },
          (0, import_react56.createElement)(BotMark, { bot, size: 16 }),
          bot.name,
          (0, import_react56.createElement)("button", { type: "button", "aria-label": t("Remove {name}", { name: bot.name }), onClick: () => setPicked((current) => current.filter((id) => id !== bot.id)) }, "×")
        )),
        (0, import_react56.createElement)("input", {
          ref: inputRef,
          autoFocus: true,
          value: query,
          "aria-label": t("Recipient"),
          placeholder: mode === "search" ? t("Search Bots…") : choosingAdmin ? t("Choose the group admin") : group ? t("Who to chat with…") : t("Start a chat with…"),
          onChange: (event) => {
            setQuery(event.target.value);
            setCursor(0);
          },
          onKeyDown: (event) => {
            if (event.nativeEvent.isComposing) return;
            if (event.key === "ArrowDown") {
              event.preventDefault();
              setCursor(Math.min(active + 1, options.length - 1));
            } else if (event.key === "ArrowUp") {
              event.preventDefault();
              setCursor(Math.max(active - 1, 0));
            } else if (event.key === "Enter" && options[active]) {
              event.preventDefault();
              options[active].run();
            } else if (event.key === "Backspace" && query === "") unpick();
          }
        }),
        group && admin !== null ? (0, import_react56.createElement)("button", {
          type: "button",
          className: "bt-send bt-to-create",
          disabled: busy || picked.length === 0,
          title: picked.length === 0 ? t("Add at least one more Bot") : void 0,
          onClick: createGroup
        }, t("Create group chat")) : null,
        (0, import_react56.createElement)("button", { type: "button", className: "bt-x", "aria-label": t("Close new chat"), onClick: close }, "×")
      ),
      (0, import_react56.createElement)("div", { ref: drop, className: "bt-drop" }, (0, import_react56.createElement)(
        "div",
        { ref: glide.box, role: "listbox", "aria-label": t("Recipients"), className: "bt-drop-list" },
        (0, import_react56.createElement)("span", { ref: glide.thumb, className: "bt-thumb", "aria-hidden": true }),
        options.length === 0 ? (0, import_react56.createElement)("div", { className: "bt-hint" }, mode === "search" ? t("No Bots match") : t("Type a name to create a Bot")) : options.map((option, index) => (0, import_react56.createElement)(
          "button",
          {
            key: option.key,
            type: "button",
            role: "option",
            className: "bt-option",
            "aria-selected": index === active,
            "data-flip": option.key,
            onMouseEnter: () => setCursor(index),
            onClick: option.run
          },
          option.bot ? (0, import_react56.createElement)(BotMark, { bot: option.bot, size: 22 }) : (0, import_react56.createElement)("span", { className: "bt-option-icon" }, option.icon),
          (0, import_react56.createElement)("span", { className: "bt-option-label" }, option.label),
          option.hint && index === active ? (0, import_react56.createElement)("span", { className: "bt-option-hint" }, option.hint) : null
        ))
      )),
      (0, import_react56.createElement)("div", { className: "bt-nc-spacer" }),
      error ? (0, import_react56.createElement)("div", { className: "bt-error" }, error) : null,
      (0, import_react56.createElement)(
        "div",
        { className: "bt-nc-compose" },
        (0, import_react56.createElement)(
          "div",
          { className: "bt-nc-card" },
          (0, import_react56.createElement)("span", { className: "bt-nc-plus", "aria-hidden": true }, (0, import_react56.createElement)(PlusIcon)),
          (0, import_react56.createElement)("textarea", {
            rows: 1,
            value: message,
            placeholder,
            "aria-label": placeholder,
            onChange: (event) => setMessage(event.target.value),
            onKeyDown: (event) => {
              if (event.key === "Enter" && sendsOnEnter(roster.prefs) && !event.shiftKey && !event.nativeEvent.isComposing) {
                event.preventDefault();
                sendMessage();
              }
            }
          }),
          (0, import_react56.createElement)("button", { type: "button", className: "bt-nc-send", "aria-label": t("Send message"), disabled: busy || message.trim() === "" || picked.length === 0, onClick: sendMessage }, (0, import_react56.createElement)(ArrowUpIcon))
        )
      )
    )
  );
}

