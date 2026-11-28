// src/client/schedules.js
var import_react22 = require("react");
var POLL_MS = 3e4;
var shared = null;
var listeners = /* @__PURE__ */ new Set();
function publish(view) {
  shared = view;
  for (const listener of listeners) listener(view);
}
function useSchedules(actions) {
  const [view, setView] = (0, import_react22.useState)(shared);
  (0, import_react22.useEffect)(() => {
    listeners.add(setView);
    let stopped = false;
    let timer;
    const load = () => actions.schedules?.().then((next) => {
      if (!stopped) publish(next);
    }).catch(() => {
    }).finally(() => {
      if (!stopped) timer = setTimeout(load, POLL_MS);
    });
    load();
    return () => {
      stopped = true;
      clearTimeout(timer);
      listeners.delete(setView);
    };
  }, []);
  return view;
}
var localZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone;
var clock2 = (time) => String(time ?? "").slice(0, 5);
var when2 = (ms, options) => new Intl.DateTimeFormat(dateLocale(), options).format(ms);
function dayAndTime(ms) {
  const sameYear = new Date(ms).getFullYear() === (/* @__PURE__ */ new Date()).getFullYear();
  return when2(ms, { ...sameYear ? {} : { year: "numeric" }, month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
}
function weekdayNames(days) {
  const names = days.map((day) => when2(Date.UTC(2024, 0, day), { weekday: "short", timeZone: "UTC" }));
  return names.join(dateLocale().startsWith("zh") || dateLocale().startsWith("ja") ? "、" : ", ");
}
function everyText(seconds) {
  if (seconds % 86400 === 0) return seconds === 86400 ? t("Every day") : t("Every {count} days", { count: seconds / 86400 });
  if (seconds % 3600 === 0) return seconds === 3600 ? t("Every hour") : t("Every {count} hours", { count: seconds / 3600 });
  return t("Every {count} minutes", { count: Math.round(seconds / 60) });
}
function timingText(task) {
  const zone = task.timeZone && task.timeZone !== localZone() ? ` (${task.timeZone})` : "";
  switch (task.kind) {
    case "after":
    case "at":
      return t("Once, {time}", { time: dayAndTime(Date.parse(task.scheduledAt)) });
    case "every":
      return everyText(task.everySeconds);
    case "daily":
      return `${t("Every day at {time}", { time: clock2(task.time) })}${zone}`;
    case "weekly": {
      const days = (task.weekdays ?? []).join();
      const text = days === "1,2,3,4,5" ? t("Every weekday at {time}", { time: clock2(task.time) }) : days === "6,7" ? t("Every weekend at {time}", { time: clock2(task.time) }) : days === "1,2,3,4,5,6,7" ? t("Every day at {time}", { time: clock2(task.time) }) : t("Every {days} at {time}", { days: weekdayNames(task.weekdays ?? []), time: clock2(task.time) });
      return `${text}${zone}`;
    }
    case "cron":
      return `${t("On the schedule {expression}", { expression: task.expression })}${zone}`;
    case "rrule":
      return t("Custom schedule");
    default:
      return "";
  }
}
var nextText = (task) => {
  if (task.state === "overdue" || task.state === void 0 && task.status === "active" && Date.parse(task.scheduledAt) <= Date.now()) return t("Overdue: {time}", { time: dayAndTime(Date.parse(task.scheduledAt)) });
  if (task.status === "paused") return t("Paused");
  return task.status === "active" ? t("Next: {time}", { time: dayAndTime(Date.parse(task.scheduledAt)) }) : t("Finished");
};
function TaskRow2({ task, actions, onView, showBot, roster }) {
  const [confirming, setConfirming] = (0, import_react22.useState)(false);
  const [expanded, setExpanded] = (0, import_react22.useState)(false);
  const [busy, setBusy] = (0, import_react22.useState)(false);
  (0, import_react22.useEffect)(() => {
    if (!confirming) return void 0;
    const timer = setTimeout(() => setConfirming(false), 3e3);
    return () => clearTimeout(timer);
  }, [confirming]);
  const remove = () => {
    if (!confirming) {
      setConfirming(true);
      return;
    }
    setBusy(true);
    void actions.scheduleDelete(task.sessionId, task.id).then(onView, () => setBusy(false));
  };
  const room2 = task.roomId ? roster.roomsById[task.roomId] : void 0;
  return (0, import_react22.createElement)(
    "div",
    { className: "bt-set-row bt-task", "data-done": task.status === "active" ? void 0 : "", "data-busy": busy || void 0 },
    showBot ? (0, import_react22.createElement)(BotAvatar, { bot: roster.byId[task.botId], size: 28, badge: false, live: false }) : null,
    (0, import_react22.createElement)(
      "button",
      { type: "button", className: "bt-set-copy bt-task-copy", "aria-expanded": expanded || void 0, onClick: () => setExpanded((open) => !open) },
      (0, import_react22.createElement)("span", { className: "bt-task-title" }, task.title),
      (0, import_react22.createElement)("span", { className: "bt-set-hint" }, [timingText(task), room2 ? t("in {name}", { name: room2.name }) : ""].filter(Boolean).join(" · ")),
      task.prompt && task.prompt !== task.title ? (0, import_react22.createElement)("span", { className: "bt-task-prompt", "data-open": expanded || void 0 }, task.prompt) : null
    ),
    (0, import_react22.createElement)("span", { className: "bt-task-next", "data-state": task.state === "overdue" ? "overdue" : void 0 }, nextText(task)),
    (0, import_react22.createElement)("button", {
      type: "button",
      className: "bt-mini bt-task-remove",
      "data-confirm": confirming || void 0,
      disabled: busy,
      "aria-label": confirming ? t("Click again to delete") : t("Delete task"),
      title: confirming ? void 0 : t("Delete task"),
      onClick: remove
    }, confirming ? t("Delete") : (0, import_react22.createElement)(TrashIcon))
  );
}
var pad = (number) => String(number).padStart(2, "0");
function inAnHour() {
  const date = new Date(Date.now() + 36e5);
  date.setMinutes(0, 0, 0);
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:00`;
}
var KINDS = [["at", "Once"], ["daily", "Every day"], ["weekly", "Every week"], ["every", "Repeat"]];
var UNITS = [["minutes", 1, "minutes"], ["hours", 60, "hours"], ["days", 1440, "days"]];
function TaskForm({ roster, actions, start, onDone, onCancel }) {
  const [target, setTarget] = (0, import_react22.useState)(start ?? roster.bots[0]?.id ?? "");
  const [title, setTitle] = (0, import_react22.useState)("");
  const [prompt, setPrompt] = (0, import_react22.useState)("");
  const [kind, setKind] = (0, import_react22.useState)("daily");
  const [at, setAt] = (0, import_react22.useState)(inAnHour);
  const [time, setTime] = (0, import_react22.useState)("09:00");
  const [weekdays, setWeekdays] = (0, import_react22.useState)([1, 2, 3, 4, 5]);
  const [count, setCount] = (0, import_react22.useState)(1);
  const [unit, setUnit] = (0, import_react22.useState)("hours");
  const [busy, setBusy] = (0, import_react22.useState)(false);
  const [error, setError] = (0, import_react22.useState)("");
  const timing = () => {
    if (kind === "at") return { kind, at: new Date(at).toISOString() };
    if (kind === "every") return { kind, minutes: Math.round(Number(count) * UNITS.find(([id]) => id === unit)[1]) };
    return { kind, time, timeZone: localZone(), ...kind === "weekly" ? { weekdays } : {} };
  };
  const submit = (event) => {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    let when3;
    try {
      when3 = timing();
    } catch {
      setError(t("Pick a date and time"));
      setBusy(false);
      return;
    }
    void actions.scheduleCreate({ target, title, prompt, when: when3 }).then(onDone, (failure) => {
      setError(hostText(failure?.message ?? String(failure)));
      setBusy(false);
    });
  };
  const toggleDay = (day) => setWeekdays((days) => days.includes(day) ? days.filter((item) => item !== day) : [...days, day].sort());
  return (0, import_react22.createElement)(
    "form",
    { className: "bt-set-card bt-task-form", "data-tour-form": "new-task", onSubmit: submit },
    (0, import_react22.createElement)(
      "label",
      { className: "bt-set-row bt-bs-row" },
      (0, import_react22.createElement)("span", { className: "bt-set-copy" }, (0, import_react22.createElement)("span", { className: "bt-bs-label" }, t("Send to"))),
      (0, import_react22.createElement)(
        "select",
        { className: "bt-select bt-task-bot", value: target, onChange: (event) => setTarget(event.target.value) },
        (0, import_react22.createElement)("optgroup", { label: t("Bots") }, roster.bots.map((bot) => (0, import_react22.createElement)("option", { key: bot.id, value: bot.id }, bot.name))),
        roster.rooms.length > 0 ? (0, import_react22.createElement)("optgroup", { label: t("Group chats") }, roster.rooms.map((room2) => (0, import_react22.createElement)("option", { key: room2.id, value: room2.id }, room2.name))) : null
      )
    ),
    (0, import_react22.createElement)(
      "label",
      { className: "bt-set-row bt-bs-row" },
      (0, import_react22.createElement)("span", { className: "bt-set-copy" }, (0, import_react22.createElement)("span", { className: "bt-bs-label" }, t("Name"))),
      (0, import_react22.createElement)("input", { className: "bt-bs-input", value: title, maxLength: 120, placeholder: t("Morning briefing"), autoFocus: true, onChange: (event) => setTitle(event.target.value) })
    ),
    (0, import_react22.createElement)(
      "label",
      { className: "bt-set-row bt-bs-row bt-bs-stack" },
      (0, import_react22.createElement)("span", { className: "bt-set-copy" }, (0, import_react22.createElement)("span", { className: "bt-bs-label" }, t("What to do"))),
      (0, import_react22.createElement)("textarea", { className: "bt-bs-input bt-bs-area", value: prompt, rows: 3, placeholder: t("Sum up what changed since yesterday and what needs me today."), onChange: (event) => setPrompt(event.target.value) })
    ),
    (0, import_react22.createElement)(
      "div",
      { className: "bt-set-row bt-bs-row bt-bs-stack" },
      (0, import_react22.createElement)("span", { className: "bt-set-copy" }, (0, import_react22.createElement)("span", { className: "bt-bs-label" }, t("When"))),
      (0, import_react22.createElement)(Segmented, { label: t("When"), value: kind }, KINDS.map(([id, label]) => (0, import_react22.createElement)("button", { key: id, type: "button", "aria-pressed": kind === id, onClick: () => setKind(id) }, t(label)))),
      (0, import_react22.createElement)(
        "div",
        { key: kind, className: "bt-task-when bt-veil" },
        kind === "at" ? (0, import_react22.createElement)("input", { className: "bt-input", type: "datetime-local", value: at, "aria-label": t("Date and time"), onChange: (event) => setAt(event.target.value) }) : null,
        kind === "weekly" ? (0, import_react22.createElement)("div", { className: "bt-task-days", role: "group", "aria-label": t("Days") }, [1, 2, 3, 4, 5, 6, 7].map((day) => (0, import_react22.createElement)("button", {
          key: day,
          type: "button",
          className: "bt-task-day",
          "aria-pressed": weekdays.includes(day),
          onClick: () => toggleDay(day)
        }, when2(Date.UTC(2024, 0, day), { weekday: "narrow", timeZone: "UTC" })))) : null,
        kind === "daily" || kind === "weekly" ? (0, import_react22.createElement)("input", { className: "bt-input bt-task-time", type: "time", value: time, "aria-label": t("Time"), onChange: (event) => setTime(event.target.value) }) : null,
        kind === "every" ? (0, import_react22.createElement)(
          import_react22.Fragment,
          null,
          (0, import_react22.createElement)("span", { className: "bt-task-every" }, t("Every")),
          (0, import_react22.createElement)("input", { className: "bt-input bt-task-count", type: "number", min: 1, value: count, "aria-label": t("How many"), onChange: (event) => setCount(event.target.value) }),
          (0, import_react22.createElement)(
            "select",
            { className: "bt-select bt-task-unit", value: unit, "aria-label": t("Unit"), onChange: (event) => setUnit(event.target.value) },
            UNITS.map(([id, , label]) => (0, import_react22.createElement)("option", { key: id, value: id }, t(label)))
          )
        ) : null
      )
    ),
    error ? (0, import_react22.createElement)("div", { className: "bt-set-row" }, (0, import_react22.createElement)("span", { className: "bt-danger bt-set-hint" }, error)) : null,
    (0, import_react22.createElement)(
      "div",
      { className: "bt-set-row bt-task-foot" },
      (0, import_react22.createElement)("button", { type: "button", className: "bt-soft bt-soft-sm", onClick: onCancel }, t("Cancel")),
      (0, import_react22.createElement)("button", { type: "submit", className: "bt-send bt-soft-sm", disabled: busy || !target || title.trim() === "" || prompt.trim() === "" }, busy ? t("Creating…") : t("Create task"))
    )
  );
}
function AutomationOff({ actions }) {
  return (0, import_react22.createElement)(
    "div",
    { className: "bt-set-card bt-task-off" },
    (0, import_react22.createElement)("span", { className: "bt-task-off-mark" }, (0, import_react22.createElement)(ClockIcon)),
    (0, import_react22.createElement)("span", { className: "bt-task-off-title" }, t("Turn on Automation tasks in DSH")),
    (0, import_react22.createElement)("span", { className: "bt-set-hint" }, t("Switch on Automation tasks on the Plugins page in Settings.")),
    (0, import_react22.createElement)("button", { type: "button", className: "bt-soft bt-soft-sm", "data-tour": "tour-open-plugins", onClick: () => actions.openSettings("dsh", "plugins") }, t("Open Plugins"))
  );
}
function SchedulesPage({ roster, actions, start }) {
  const view = useSchedules(actions);
  const owner = start?.startsWith("bot:") ? start.slice(4) : start?.startsWith("room:") ? start.slice(5) : null;
  const [adding, setAdding] = (0, import_react22.useState)(Boolean(start) && owner === null);
  if (view === null) return (0, import_react22.createElement)("div", { className: "bt-set-hint", "data-tour-loading": "" }, t("Loading…"));
  if (!view.available) return (0, import_react22.createElement)(AutomationOff, { actions });
  const shown = (next) => {
    publish(next);
    setAdding(false);
  };
  const byChat = [
    ...roster.bots.map((bot) => [bot.id, (0, import_react22.createElement)(BotAvatar, { bot, size: 18, badge: false, live: false }), bot.name, view.tasks.filter((task) => task.botId === bot.id)]),
    ...roster.rooms.map((room2) => [room2.id, (0, import_react22.createElement)(RoomAvatar, { room: room2, roster, size: 18 }), room2.name, view.tasks.filter((task) => task.botId === void 0 && task.roomId === room2.id)])
  ].filter(([id, , , tasks]) => tasks.length > 0 && (owner === null || id === owner));
  return [
    adding ? (0, import_react22.createElement)(TaskForm, { key: "form", roster, actions, start: owner ?? start, onDone: shown, onCancel: () => setAdding(false) }) : (0, import_react22.createElement)(
      "div",
      { key: "add", className: "bt-actions", "data-tour": "tour-new-task" },
      (0, import_react22.createElement)("button", { type: "button", className: "bt-soft bt-soft-sm bt-with-icon", onClick: () => setAdding(true) }, (0, import_react22.createElement)(PlusIcon), t("New task")),
      owner !== null ? (0, import_react22.createElement)("button", { type: "button", className: "bt-soft bt-soft-sm", onClick: () => actions.openSettings("schedules") }, t("Show all")) : null
    ),
    byChat.length === 0 && !adding ? (0, import_react22.createElement)("div", { key: "none", className: "bt-set-card" }, (0, import_react22.createElement)("div", { className: "bt-set-row" }, (0, import_react22.createElement)("span", { className: "bt-set-hint" }, t("No scheduled tasks yet.")))) : byChat.map(([id, avatar, name, tasks]) => (0, import_react22.createElement)(
      "section",
      { key: id, className: "bt-set-section" },
      (0, import_react22.createElement)("h3", { className: "bt-task-head" }, avatar, name),
      (0, import_react22.createElement)("div", { className: "bt-set-card" }, tasks.map((task) => (0, import_react22.createElement)(TaskRow2, { key: task.id, task, actions, roster, onView: publish })))
    ))
  ];
}
function BotSchedules({ bot, roster, actions }) {
  const view = useSchedules(actions);
  if (view === null) return null;
  const tasks = view.available ? view.tasks.filter((task) => task.botId === bot.id) : [];
  return (0, import_react22.createElement)(
    "section",
    { className: "bt-set-section" },
    (0, import_react22.createElement)("h3", null, t("Scheduled tasks")),
    (0, import_react22.createElement)(
      "div",
      { className: "bt-set-card" },
      !view.available ? (0, import_react22.createElement)(
        "div",
        { className: "bt-set-row bt-bs-row" },
        (0, import_react22.createElement)("span", { className: "bt-set-copy" }, (0, import_react22.createElement)("span", { className: "bt-set-hint" }, t("Switch on Automation tasks on the Plugins page in Settings."))),
        (0, import_react22.createElement)("button", { type: "button", className: "bt-soft bt-soft-sm", onClick: () => actions.openSettings("dsh", "plugins") }, t("Open Plugins"))
      ) : [
        ...tasks.map((task) => (0, import_react22.createElement)(TaskRow2, { key: task.id, task, actions, roster, onView: publish })),
        (0, import_react22.createElement)("button", { key: "new", type: "button", className: "bt-set-row bt-bs-row bt-gs-add", onClick: () => actions.openSettings("schedules", bot.id) }, (0, import_react22.createElement)(PlusIcon), t("New task"))
      ]
    )
  );
}
function ScheduleSummary({ bot, actions }) {
  const view = useSchedules(actions);
  const tasks = view?.available ? view.tasks.filter((task) => task.botId === bot.id && task.status === "active") : [];
  return (0, import_react22.createElement)(
    "div",
    null,
    (0, import_react22.createElement)("div", { className: "bt-section-title" }, tasks.length === 0 ? t("Scheduled tasks") : t("Scheduled tasks · {count}", { count: tasks.length })),
    tasks.length === 0 ? (0, import_react22.createElement)("button", { type: "button", className: "bt-more", onClick: () => actions.openSettings("schedules", bot.id) }, view?.available === false ? t("Switch on Automation tasks on the Plugins page in Settings.") : t("No scheduled tasks yet. Add one")) : (0, import_react22.createElement)("div", { className: "bt-task-list" }, tasks.slice(0, 3).map((task) => (0, import_react22.createElement)(
      "button",
      { key: task.id, type: "button", className: "bt-task-line", onClick: () => actions.openSettings("schedules", `bot:${bot.id}`) },
      (0, import_react22.createElement)(ClockIcon),
      (0, import_react22.createElement)("span", { className: "bt-task-line-title" }, task.title),
      (0, import_react22.createElement)("span", { className: "bt-task-line-when" }, timingText(task))
    )))
  );
}
var SCHEDULE_CSS = `
.bt-task{gap:10px}
.bt-task[data-done]{opacity:.6}
.bt-task[data-busy]{opacity:.4}
.bt-task-title{font-size:13px;line-height:18px;font-weight:500;overflow-wrap:anywhere}
.bt-task-prompt{font-size:12px;line-height:16px;color:var(--bt-ink-2);display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.bt-task-prompt[data-open]{display:block;-webkit-line-clamp:unset;overflow:visible;overflow-wrap:anywhere;white-space:pre-wrap}
.bt-task-copy{padding:0;border:0;background:none;font:inherit;text-align:left;cursor:pointer}
.bt-task-next{flex:none;font-size:12px;line-height:16px;color:var(--bt-ink-3);font-variant-numeric:tabular-nums;white-space:nowrap}
.bt-task-next[data-state=overdue]{color:var(--bt-danger)}
.bt-task-remove{display:inline-flex;align-items:center;justify-content:center;min-width:26px;height:26px;color:var(--bt-ink-3)}
.bt-task-remove svg{width:14px;height:14px}
.bt-task-remove[data-confirm]{background:color-mix(in srgb,var(--bt-danger) 10%,transparent);color:var(--bt-danger)}
.bt-task-head{display:flex;align-items:center;gap:6px}
.bt-task-form{animation:bt-q-in .4s cubic-bezier(.22,1,.36,1),bt-veil-in .2s ease-out}
.bt-task-bot{width:auto;min-width:160px;max-width:58%}
.bt-task-when{display:flex;align-items:center;flex-wrap:wrap;gap:8px}
.bt-task-when .bt-input{width:auto;height:32px}
.bt-task-time{min-width:110px}
.bt-task-count{width:72px!important}
.bt-task-unit{width:auto;height:32px}
.bt-task-every{font-size:13px;color:var(--bt-ink-2)}
.bt-task-days{display:flex;gap:4px}
.bt-task-day{width:30px;height:30px;border-radius:50%;border:1px solid var(--bt-line);background:none;color:var(--bt-ink-2);font:inherit;font-size:12px;cursor:pointer;transition:background-color .12s ease,color .12s ease,border-color .12s ease}
.bt-task-day[aria-pressed=true]{background:var(--bt-user);border-color:var(--bt-user);color:var(--bt-user-ink)}
.bt-task-foot{justify-content:flex-end;gap:8px}
.bt-task-foot .bt-send{height:28px;font-size:12px}
.bt-task-off{align-items:center;gap:8px;padding:28px 20px;text-align:center}
.bt-task-off>*+*{border-top:0}
.bt-task-off-mark{width:44px;height:44px;border-radius:50%;background:var(--bt-hover);display:flex;align-items:center;justify-content:center;color:var(--bt-ink-2)}
.bt-task-off-mark svg{width:20px;height:20px}
.bt-task-off-title{font-size:14px;line-height:20px;font-weight:600}
.bt-task-off .bt-set-hint{max-width:380px}
.bt-task-list{display:flex;flex-direction:column;gap:2px}
.bt-task-line{display:flex;align-items:center;gap:8px;width:100%;min-width:0;padding:6px 8px;border:0;border-radius:8px;background:none;color:var(--bt-ink);font:inherit;font-size:13px;text-align:left;cursor:pointer;transition:background-color .12s ease}
.bt-task-line:hover{background:var(--bt-hover)}
.bt-task-line svg{flex:none;color:var(--bt-ink-3)}
.bt-task-line-title{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.bt-task-line-when{flex:none;font-size:12px;color:var(--bt-ink-3)}
@media (prefers-reduced-motion:reduce){.bt-task-form{animation:none}}
/* Phone-width viewports: the form's fixed minimums would overflow; let the
   fields wrap and share the row. */
@media (max-width:640px){
  .bt-task-bot{min-width:0;width:100%}
  .bt-task-time{min-width:0;flex:1 1 110px}
  .bt-task-count{width:auto!important;flex:1 1 72px}
}
`;

