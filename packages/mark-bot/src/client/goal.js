// src/client/goal.js
var import_react6 = require("react");
var REPORTED = /* @__PURE__ */ new Set(["reported", "done"]);
var RUNNING = /* @__PURE__ */ new Set(["active", "paused"]);
var FACES_MAX = 4;
var hasGoalAdmin = (room2, roster) => room2 !== void 0 && room2.members?.includes(room2.admin) === true && roster.byId?.[room2.admin] !== void 0;
var canSetGoal = (room2, roster) => hasGoalAdmin(room2, roster) && room2.goal?.status !== "active" && room2.goal?.status !== "paused";
function goalView(goal, { roster = {}, roomWork = [] } = {}) {
  if (goal === null || goal === void 0) return null;
  const stages = goal.stages ?? [];
  const count = stages.length;
  const at = goal.current;
  const current = RUNNING.has(goal.status) ? stages[at] : void 0;
  const checking = current !== void 0 && (current.tasks ?? []).every((task) => REPORTED.has(task.status));
  const number = goal.status === "drafting" ? void 0 : goal.status === "stopped" ? stages.filter((stage) => stage.status === "passed").length : current !== void 0 ? at + 1 : count;
  const barLabel = goal.status === "drafting" ? t("Aligning the goal with you") : goal.status === "stopped" ? t("Stopped") : goal.status === "complete" ? t("Goal reached") : goal.status === "paused" ? current ? t("Paused · {title}", { title: current.title }) : t("Paused") : goal.idle === true ? current ? t("Waiting for you · {title}", { title: current.title }) : t("Waiting for you") : current === void 0 ? t("Final check") : checking ? t("Checking · {title}", { title: current.title }) : current.title;
  const segments = stages.map((stage, i) => stage.status === "passed" ? "done" : i === at && goal.status === "paused" ? "paused" : i === at && goal.status === "active" ? checking ? "checking" : "current" : "todo");
  const working = new Set((roomWork ?? []).map((entry) => entry.botId));
  const seen = /* @__PURE__ */ new Set();
  const faces = (current?.tasks ?? []).filter((task) => {
    if (seen.has(task.botId) || roster.byId?.[task.botId] === void 0) return false;
    seen.add(task.botId);
    return true;
  }).map((task) => ({ bot: roster.byId[task.botId], working: working.has(task.botId) || task.status === "working" }));
  const stageViews = stages.map((stage, i) => ({
    n: i + 1,
    title: stage.title,
    acceptance: stage.acceptance,
    status: stage.status,
    kind: stage.status === "passed" ? "passed" : i === at && RUNNING.has(goal.status) ? "current" : "upcoming",
    tasks: (stage.tasks ?? []).map((task) => ({ bot: roster.byId?.[task.botId], task: task.task, status: task.status })),
    evidence: stage.evidence,
    reworks: stage.reworks ?? 0,
    feedback: stage.feedback
  }));
  return {
    status: goal.status,
    idle: goal.idle === true,
    title: goal.title ?? "",
    number,
    count,
    segments,
    barLabel,
    faces,
    stages: stageViews
  };
}
function goalEventText(reply) {
  switch (reply?.event) {
    case "draft":
      return t("Setting a goal");
    case "start":
      return t("Goal set: {title} · {count} stages", { title: reply.title, count: reply.count });
    case "pass":
      return reply.next === void 0 ? t("All {count} stages passed", { count: reply.count }) : t("Stage {n} passed · now stage {m}: {next}", { n: reply.stage, m: (reply.stage ?? 0) + 1, next: reply.next });
    case "rework":
      return t("Stage {n} sent back for rework", { n: reply.stage });
    case "revise":
      return t("Goal updated");
    case "pause":
      return t("Goal paused");
    case "resume":
      return t("Goal resumed");
    case "complete":
      return t("Goal reached: {title}", { title: reply.title });
    case "stop":
      return t("Goal stopped");
    default:
      return reply?.title ?? "";
  }
}
function GoalOutside({ island, close }) {
  useEscape(close);
  (0, import_react6.useEffect)(() => {
    const onDown = (event) => {
      if (island.current && !island.current.contains(event.target)) close();
    };
    window.addEventListener("mousedown", onDown, true);
    return () => window.removeEventListener("mousedown", onDown, true);
  }, [close]);
  return null;
}
function GoalBar({ view, open, room: room2, actions }) {
  return (0, import_react6.createElement)(
    "button",
    { type: "button", className: "bt-goal-bar", "aria-expanded": open, onClick: () => actions.toggleGoal(room2.id) },
    view.status === "complete" ? (0, import_react6.createElement)("span", { className: "bt-goal-check", "aria-hidden": true }, (0, import_react6.createElement)(CheckIcon)) : (0, import_react6.createElement)("span", { className: "bt-goal-dot", "aria-hidden": true }),
    (0, import_react6.createElement)("span", { className: "bt-goal-label" }, view.barLabel),
    view.segments.length > 0 ? (0, import_react6.createElement)(
      "span",
      { className: "bt-goal-segs", "aria-hidden": true },
      view.segments.map((seg, i) => (0, import_react6.createElement)("i", { key: i, "data-seg": seg }))
    ) : null,
    view.faces.length > 0 ? (0, import_react6.createElement)(
      "span",
      { className: "bt-goal-faces", "aria-hidden": true },
      view.faces.slice(0, FACES_MAX).map((face) => (0, import_react6.createElement)(
        "span",
        { key: face.bot.id, className: "bt-goal-face" },
        (0, import_react6.createElement)(BotMark, { bot: face.bot, size: 18, state: face.working ? "working" : "idle" })
      )),
      view.faces.length > FACES_MAX ? (0, import_react6.createElement)("span", { className: "bt-goal-more" }, `+${view.faces.length - FACES_MAX}`) : null
    ) : null,
    (0, import_react6.createElement)("span", { className: "bt-goal-chev", "aria-hidden": true }, (0, import_react6.createElement)(ChevronDownIcon))
  );
}
function TaskRow({ task, working }) {
  const live = working.has(task.bot?.id) || task.status === "working";
  const returned = REPORTED.has(task.status);
  return (0, import_react6.createElement)(
    "div",
    { className: "bt-goal-task", "data-task": task.status === "pending" ? "pending" : void 0 },
    (0, import_react6.createElement)(
      "span",
      { className: "bt-goal-tav" },
      task.bot ? (0, import_react6.createElement)(BotAvatar, { bot: task.bot, size: 20, state: live ? "working" : "idle" }) : null,
      returned ? (0, import_react6.createElement)("span", { className: "bt-goal-tdone", "aria-hidden": true }, (0, import_react6.createElement)(CheckIcon)) : null
    ),
    (0, import_react6.createElement)(
      "span",
      { className: "bt-goal-ttext" },
      (0, import_react6.createElement)("span", { className: "bt-goal-tname", style: task.bot ? { color: inkText(colorOf(task.bot)) } : void 0 }, task.bot?.name ?? t("a Bot")),
      " ",
      task.task
    )
  );
}
var STOP_ARM_MS = 3e3;
function GoalPanel({ goal, view, room: room2, roster, actions, working }) {
  const at = RUNNING.has(view.status) && goal.current < view.stages.length ? goal.current : -1;
  const [selected, setSelected] = (0, import_react6.useState)(at);
  const [checks, setChecks] = (0, import_react6.useState)(false);
  const [armed, setArmed] = (0, import_react6.useState)(false);
  (0, import_react6.useEffect)(() => setSelected(RUNNING.has(view.status) && goal.current < view.stages.length ? goal.current : -1), [view.status, goal.current]);
  (0, import_react6.useEffect)(() => {
    if (!armed) return void 0;
    const timer = setTimeout(() => setArmed(false), STOP_ARM_MS);
    return () => clearTimeout(timer);
  }, [armed]);
  const stepper = (0, import_react6.useRef)(null);
  (0, import_react6.useEffect)(() => {
    const box = stepper.current;
    if (box === null || typeof ResizeObserver !== "function") return void 0;
    const min = view.stages.length >= 10 ? 17 : 14;
    const measure = () => box.querySelectorAll(".bt-goal-step").forEach((node) => node.classList.toggle("bt-goal-mini", node.clientWidth < min));
    const observer = new ResizeObserver(measure);
    observer.observe(box);
    measure();
    return () => observer.disconnect();
  }, [view.stages.length]);
  const control = (action) => void Promise.resolve(actions.goalControl(room2.id, goal.id, action)).catch((error) => actions.reportError(error, "goal"));
  const stage = selected >= 0 ? view.stages[selected] : void 0;
  const sec = (key, label, ...body) => (0, import_react6.createElement)(
    "div",
    { key, className: "bt-goal-sec" },
    (0, import_react6.createElement)("div", { className: "bt-goal-sub" }, label),
    ...body.map((line, i) => (0, import_react6.createElement)("div", { key: i, className: "bt-goal-text" }, line))
  );
  const hasChecks = goal.objective !== void 0 || goal.acceptance !== void 0 || goal.constraints?.length > 0;
  const admin = roster.byId?.[room2.admin]?.name ?? t("a Bot");
  const stopWork = () => void Promise.resolve(actions.stopRoomWork(room2.id)).catch((error) => actions.reportError(error, "stop"));
  return (0, import_react6.createElement)(
    "div",
    { className: "bt-goal-panel", role: "region", "aria-label": view.title },
    (0, import_react6.createElement)(
      "div",
      { className: "bt-goal-body" },
      view.status === "drafting" ? null : (0, import_react6.createElement)(
        "div",
        { ref: stepper, className: "bt-goal-steps", role: "group", "aria-label": t("Stages") },
        view.stages.map((stageView, i) => (0, import_react6.createElement)("button", {
          key: stageView.n,
          type: "button",
          className: "bt-goal-step",
          "data-step": stageView.kind === "current" && (view.status === "paused" || view.idle === true) ? "waiting" : stageView.kind,
          "data-sel": i === selected || void 0,
          title: t("Stage {n}: {title}", { n: stageView.n, title: stageView.title }),
          "aria-label": t("Stage {n}: {title}", { n: stageView.n, title: stageView.title }),
          "aria-current": i === at ? "step" : void 0,
          onClick: () => setSelected(i)
        }, (0, import_react6.createElement)("span", { className: "bt-goal-node" }, stageView.status === "passed" ? (0, import_react6.createElement)(CheckIcon) : stageView.n)))
      ),
      (0, import_react6.createElement)(
        "div",
        { key: `s${selected}`, className: "bt-goal-bstage" },
        view.status === "drafting" ? goal.brief ? (0, import_react6.createElement)("div", { className: "bt-goal-btext" }, goal.brief) : null : stage === void 0 ? (0, import_react6.createElement)(
          import_react6.Fragment,
          null,
          goal.summary ? (0, import_react6.createElement)("div", { className: "bt-goal-btext" }, goal.summary) : null,
          goal.evidence ? (0, import_react6.createElement)("div", { className: "bt-goal-evi" }, goal.evidence) : null,
          view.status === "stopped" && goal.reason ? (0, import_react6.createElement)("div", { className: "bt-goal-evi" }, goal.reason) : null
        ) : (0, import_react6.createElement)(
          import_react6.Fragment,
          null,
          (0, import_react6.createElement)(
            "div",
            { className: "bt-goal-bline" },
            (0, import_react6.createElement)("span", { className: "bt-goal-btitle" }, stage.title),
            selected !== at && at >= 0 ? (0, import_react6.createElement)("button", { type: "button", className: "bt-goal-back", onClick: () => setSelected(at) }, t("Back to current stage")) : null
          ),
          stage.acceptance ? (0, import_react6.createElement)("div", { className: "bt-goal-line" }, t("Done when: {text}", { text: stage.acceptance })) : null,
          selected === at && stage.reworks > 0 && stage.feedback ? (0, import_react6.createElement)("div", { className: "bt-goal-rw" }, stage.reworks > 1 ? t("Sent back {n} times by {admin}. Last time: {feedback}", { n: stage.reworks, admin, feedback: stage.feedback }) : t("Sent back by {admin}: {feedback}", { admin, feedback: stage.feedback })) : null,
          stage.evidence !== void 0 && stage.status === "passed" ? (0, import_react6.createElement)("div", { className: "bt-goal-evi" }, t("Evidence: {text}", { text: stage.evidence })) : null,
          stage.tasks.length > 0 ? (0, import_react6.createElement)("div", { className: "bt-goal-tasks" }, stage.tasks.map((task, i) => (0, import_react6.createElement)(TaskRow, { key: i, task, working }))) : null
        )
      ),
      checks && hasChecks ? (0, import_react6.createElement)(
        "div",
        { className: "bt-goal-ckbody" },
        goal.objective ? sec("objective", t("Objective"), goal.objective) : null,
        goal.acceptance ? sec("acceptance", t("Done when"), goal.acceptance) : null,
        goal.constraints?.length > 0 ? sec("rules", t("Rules"), (0, import_react6.createElement)(
          "ul",
          { className: "bt-goal-rules" },
          goal.constraints.map((rule, i) => (0, import_react6.createElement)("li", { key: i }, rule))
        )) : null
      ) : null
    ),
    (0, import_react6.createElement)(
      "div",
      { className: "bt-goal-foot" },
      hasChecks ? (0, import_react6.createElement)("button", {
        type: "button",
        className: "bt-goal-checks",
        "aria-expanded": checks,
        onClick: () => setChecks(!checks)
      }, (0, import_react6.createElement)("span", { className: "bt-goal-mchev", "aria-hidden": true }, (0, import_react6.createElement)(ChevronDownIcon)), t("Goal and checks")) : (0, import_react6.createElement)("span"),
      (0, import_react6.createElement)(
        "span",
        { className: "bt-goal-facts" },
        view.status === "paused" && working.size > 0 ? (0, import_react6.createElement)("button", { type: "button", className: "bt-goal-back", onClick: stopWork }, t("Stop current work too")) : null,
        view.status === "active" ? (0, import_react6.createElement)("button", { type: "button", className: "bt-soft bt-soft-sm", onClick: () => control("pause") }, t("Pause")) : null,
        view.status === "paused" ? (0, import_react6.createElement)("button", { type: "button", className: "bt-soft bt-soft-sm", onClick: () => control("resume") }, t("Resume")) : null,
        view.status === "active" || view.status === "paused" ? (0, import_react6.createElement)("button", {
          type: "button",
          className: "bt-soft bt-soft-sm bt-goal-danger",
          "data-armed": armed || void 0,
          onClick: () => armed ? control("stop") : setArmed(true)
        }, armed ? t("Stop the goal?") : t("Stop")) : null,
        view.status === "complete" || view.status === "stopped" ? (0, import_react6.createElement)("button", { type: "button", className: "bt-soft bt-soft-sm", onClick: () => control("clear") }, t("Clear")) : null,
        view.status === "drafting" ? (0, import_react6.createElement)("button", { type: "button", className: "bt-soft bt-soft-sm", onClick: () => control("clear") }, t("Cancel")) : null
      )
    )
  );
}
function GoalCompose({ room: room2, roster, actions }) {
  const [text, setText] = (0, import_react6.useState)("");
  const [sending, setSending] = (0, import_react6.useState)(false);
  const admin = roster.byId?.[room2.admin]?.name ?? t("a Bot");
  const close = () => {
    actions.closeGoalCompose();
    actions.closeGoal();
  };
  const submit = () => {
    const brief = text.trim();
    if (brief === "" || sending) return;
    setSending(true);
    void Promise.resolve(actions.goalDraft(room2.id, brief)).then(
      () => {
        actions.closeGoalCompose();
        actions.closeGoal();
      },
      (error) => {
        actions.reportError(error, "goal");
        setSending(false);
      }
    );
  };
  return (0, import_react6.createElement)(
    "div",
    { className: "bt-goal-compose" },
    (0, import_react6.createElement)("label", { className: "bt-goal-clabel", htmlFor: "bt-goal-brief" }, t("What should this group achieve?")),
    (0, import_react6.createElement)("textarea", {
      id: "bt-goal-brief",
      className: "bt-input bt-input-area bt-goal-input",
      rows: 2,
      value: text,
      onChange: (event) => {
        setText(event.target.value);
        const box = event.currentTarget;
        box.style.height = "auto";
        box.style.height = `${box.scrollHeight}px`;
      },
      onKeyDown: (event) => {
        if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
          event.preventDefault();
          submit();
        }
        if (event.key === "Escape") {
          event.stopPropagation();
          close();
        }
      },
      // eslint-disable-next-line jsx-a11y/no-autofocus
      autoFocus: true
    }),
    (0, import_react6.createElement)("div", { className: "bt-goal-chint" }, t("{admin} asks what is still open, then writes the goal with its checks and stages.", { admin })),
    (0, import_react6.createElement)(
      "div",
      { className: "bt-goal-cbtns" },
      (0, import_react6.createElement)("button", { type: "button", className: "bt-soft bt-soft-sm", onClick: close }, t("Cancel")),
      (0, import_react6.createElement)("button", { type: "button", className: "bt-send bt-soft-sm", disabled: text.trim() === "" || sending, onClick: submit }, t("Start"))
    )
  );
}
function GoalIsland({ room: room2, goal, view, open, composing, roomWork, roster, actions, pill }) {
  const island = (0, import_react6.useRef)(null);
  useMorph(island, open);
  const working = new Set((roomWork ?? []).map((entry) => entry.botId));
  const close = composing ? () => {
    actions.closeGoalCompose();
    actions.closeGoal();
  } : () => actions.closeGoal();
  return (0, import_react6.createElement)(
    "div",
    {
      ref: island,
      className: "bt-island",
      "data-goal": view?.status ?? (composing ? "compose" : void 0),
      "data-idle": view?.idle || void 0,
      "data-open": open || void 0
    },
    open || composing ? (0, import_react6.createElement)(GoalOutside, { island, close }) : null,
    pill,
    (0, import_react6.createElement)(
      "div",
      { className: "bt-goal-pod" },
      composing ? (0, import_react6.createElement)(GoalCompose, { room: room2, roster, actions }) : view === null ? null : (0, import_react6.createElement)(
        import_react6.Fragment,
        null,
        (0, import_react6.createElement)(GoalBar, { view, open, room: room2, actions }),
        open ? (0, import_react6.createElement)(GoalPanel, { goal, view, room: room2, roster, actions, working }) : null
      )
    )
  );
}
var GOAL_CSS = `
/* One surface: the pill's own background, border and shadow. The pill row is
   40px, the pod bar 30px; the surface reshapes on SPRING_SHAPE. */
.bt-island{position:relative;z-index:6;align-self:flex-start;display:flex;flex-direction:column;pointer-events:auto;width:min(380px,calc(100% - 120px));background:var(--bt-glass-bg);-webkit-backdrop-filter:blur(20px) saturate(180%);backdrop-filter:blur(20px) saturate(180%);border:.5px solid var(--bt-glass-rim);border-radius:20px;box-shadow:var(--bt-glass-shadow);color:var(--bt-ink);font-family:inherit;font-size:14px;line-height:20px;box-sizing:border-box;transition:${spring(SPRING_SHAPE, "width", "border-radius")}}
.bt-island[data-open]{width:min(560px,calc(100% - 48px));border-radius:18px}
.bt-island[data-morph]{overflow:hidden}
.bt-island .bt-pill{width:100%;max-width:none;background:none;-webkit-backdrop-filter:none;backdrop-filter:none;border:0;box-shadow:none;border-radius:20px 20px 0 0}
.bt-island[data-open] .bt-pill{border-radius:18px 18px 0 0}
.bt-island .bt-pill:hover{background:var(--bt-hover)}
.bt-island .bt-pill:active{transform:none}
/* The swap area holds the goal title and the group name in one cell, so hover
   only swaps the text and never resizes the pill. */
.bt-pill-swap{flex:1 1 auto;min-width:0;display:grid;justify-items:start;text-align:left}
.bt-pill-swap>*{grid-area:1/1;min-width:0;transition:opacity .18s ease,filter .18s ease}
.bt-pill-goal{display:flex;align-items:center;gap:6px;min-width:0}
.bt-pill-swap>.bt-pill-name{opacity:0;filter:blur(4px)}
.bt-pill:hover .bt-pill-swap>.bt-pill-goal,.bt-pill:focus-visible .bt-pill-swap>.bt-pill-goal,.bt-pill[aria-expanded=true] .bt-pill-swap>.bt-pill-goal{opacity:0;filter:blur(4px)}
.bt-pill:hover .bt-pill-swap>.bt-pill-name,.bt-pill:focus-visible .bt-pill-swap>.bt-pill-name,.bt-pill[aria-expanded=true] .bt-pill-swap>.bt-pill-name{opacity:1;filter:none}
.bt-pill-ico{flex:none;display:inline-flex;width:14px;height:14px;color:var(--bt-accent)}
.bt-pill-ico svg{width:14px;height:14px}
.bt-pill-title{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:500}
.bt-pill-count{flex:none;font-size:12px;line-height:16px;color:var(--bt-ink-2);font-variant-numeric:tabular-nums}
.bt-goal-pod{display:flex;flex-direction:column;min-width:0}
.bt-goal-pod::before{content:"";flex:none;height:.5px;margin:0 12px;background:var(--bt-line)}
.bt-goal-bar{display:flex;align-items:center;gap:8px;height:30px;padding:0 14px;border:0;background:none;color:var(--bt-ink-2);font:inherit;font-size:12px;line-height:16px;cursor:pointer;text-align:left;transition:background-color .12s ease}
.bt-goal-bar:hover{background:var(--bt-hover)}
.bt-island:not([data-open]) .bt-goal-bar{border-radius:0 0 20px 20px}
.bt-goal-dot{flex:none;width:8px;height:8px;border-radius:50%;corner-shape:round;background:var(--bt-green)}
.bt-island[data-goal=drafting] .bt-goal-dot{background:var(--bt-accent)}
.bt-island[data-goal=paused] .bt-goal-dot,.bt-island[data-idle] .bt-goal-dot{background:var(--bt-star)}
.bt-island[data-goal=stopped] .bt-goal-dot{background:var(--bt-ink-3)}
.bt-goal-check{flex:none;display:inline-flex;width:14px;height:14px;color:var(--bt-green)}
.bt-goal-check svg{width:14px;height:14px}
.bt-goal-label{flex:0 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
/* The track shrinks so 20 stages still fit the bar: each segment is 14px and
   gives up to 3px, the current one 20px. */
.bt-goal-segs{display:inline-flex;align-items:center;gap:3px;flex:0 1 auto;min-width:0}
.bt-goal-segs i{display:block;flex:0 1 auto;width:14px;min-width:3px;height:4px;border-radius:999px;background:var(--bt-line-2);transition:${spring(SPRING_SHAPE, "width")},background-color .12s ease}
.bt-goal-segs i[data-seg=done]{background:var(--bt-green)}
.bt-goal-segs i[data-seg=current]{width:20px;background:var(--bt-accent)}
.bt-goal-segs i[data-seg=checking]{width:20px;background:color-mix(in srgb,var(--bt-accent) 60%,transparent)}
.bt-goal-segs i[data-seg=paused]{width:20px;background:var(--bt-star)}
.bt-goal-faces{display:inline-flex;align-items:center;flex:none;margin-left:auto}
.bt-goal-face{display:inline-flex;flex:none;border-radius:50%;background:var(--bt-main);box-shadow:0 0 0 2px var(--bt-main)}
.bt-goal-face+.bt-goal-face{margin-left:-6px}
.bt-goal-more{font-size:11px;line-height:16px;color:var(--bt-ink-3);margin-left:3px}
.bt-goal-chev{flex:none;display:inline-flex;color:var(--bt-ink-3)}
.bt-goal-chev svg{width:14px;height:14px;transition:${spring(SPRING_SHAPE, "transform")}}
.bt-goal-bar[aria-expanded=true] .bt-goal-chev svg{transform:rotate(180deg)}
/* The bar's extras hand off to the open panel and give their room to the label. */
.bt-island[data-open] .bt-goal-segs,.bt-island[data-open] .bt-goal-faces{display:none}
.bt-island[data-open] .bt-goal-chev{margin-left:auto}
.bt-goal-panel{display:flex;flex-direction:column;max-height:min(62vh,520px);overflow:hidden;border-radius:0 0 18px 18px;animation:bt-veil-in .22s ease-out backwards}
.bt-goal-body{flex:1 1 auto;min-height:0;overflow-y:auto;overflow-x:hidden}
/* The stepper: one shrinking node per stage on a hairline. */
.bt-goal-steps{display:flex;align-items:center;gap:6px;padding:10px 14px 0}
.bt-goal-step{position:relative;flex:0 1 20px;min-width:8px;height:20px;display:flex;align-items:center;justify-content:center;border:0;background:none;cursor:pointer;padding:0}
.bt-goal-step::before{content:"";position:absolute;left:-3px;right:-3px;top:50%;height:1px;background:var(--bt-line-2)}
.bt-goal-step:first-child::before{left:50%}
.bt-goal-step:last-child::before{right:50%}
.bt-goal-node{position:relative;z-index:1;box-sizing:border-box;width:min(20px,100%);aspect-ratio:1;border-radius:50%;display:flex;align-items:center;justify-content:center;overflow:hidden;background:var(--bt-main);border:1.5px solid var(--bt-line-2);color:var(--bt-ink-3);font-size:10px;line-height:1;font-variant-numeric:tabular-nums}
.bt-goal-node>svg{flex:none;width:min(12px,70%);height:auto}
.bt-goal-step[data-step=passed]>.bt-goal-node{background:var(--bt-green);border-color:var(--bt-green);color:var(--bt-main)}
.bt-goal-step[data-step=current]>.bt-goal-node{border-color:var(--bt-accent);color:var(--bt-accent);font-weight:600}
.bt-goal-step[data-step=waiting]>.bt-goal-node{border-color:var(--bt-star);color:var(--bt-star);font-weight:600}
.bt-goal-step[data-sel]:not([aria-current])>.bt-goal-node{box-shadow:0 0 0 1.5px var(--bt-ink)}
.bt-goal-step.bt-goal-mini .bt-goal-node{font-size:0}
.bt-goal-step.bt-goal-mini .bt-goal-node>svg{display:none}
/* The selected stage below the stepper. */
.bt-goal-bstage{display:flex;flex-direction:column;padding:4px 14px 14px;font-size:13px;line-height:18px;animation:bt-veil-in .22s ease-out backwards}
.bt-goal-bline{display:flex;align-items:baseline;gap:8px}
.bt-goal-btitle{flex:1 1 auto;font-weight:600}
.bt-goal-back{flex:none;border:0;background:none;padding:0;font:inherit;font-size:12px;line-height:16px;color:var(--bt-accent);cursor:pointer}
.bt-goal-btext{overflow-wrap:anywhere}
.bt-goal-line{margin-top:2px;min-width:0;font-size:12px;line-height:18px;color:var(--bt-ink-2);overflow-wrap:anywhere}
.bt-goal-sec{display:flex;flex-direction:column;gap:4px;min-width:0}
.bt-goal-sub{flex:none;font-size:12px;line-height:16px;font-weight:600;color:var(--bt-ink-2)}
.bt-goal-rw{margin-top:8px;border-radius:8px;padding:6px 10px;background:color-mix(in srgb,var(--bt-star) 10%,transparent);font-size:12px;line-height:18px;color:var(--bt-ink);overflow-wrap:anywhere}
.bt-goal-text{overflow-wrap:anywhere}
.bt-goal-rules{margin:0;padding-left:18px}
.bt-goal-evi{margin-top:8px;font-size:12px;line-height:18px;color:var(--bt-ink-2);overflow-wrap:anywhere;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}
.bt-goal-tasks{display:flex;flex-direction:column;gap:8px;margin-top:12px}
.bt-goal-task{display:flex;align-items:flex-start;gap:8px;min-width:0}
.bt-goal-task[data-task=pending]{opacity:.55}
.bt-goal-tav{position:relative;flex:none;display:inline-flex;margin-top:1px}
.bt-goal-tdone{position:absolute;right:-2px;bottom:-2px;width:12px;height:12px;border-radius:50%;background:var(--bt-green);color:var(--bt-main);display:inline-flex;align-items:center;justify-content:center;box-shadow:0 0 0 1.5px var(--bt-main)}
.bt-goal-tdone svg{width:9px;height:9px}
.bt-goal-ttext{flex:0 1 auto;min-width:0;overflow-wrap:anywhere}
.bt-goal-tname{font-weight:500}
.bt-goal-ckbody{display:flex;flex-direction:column;gap:10px;padding:0 14px 10px;font-size:13px;line-height:18px;text-align:left}
/* The bottom row: disclosure on the left, controls on the right. */
.bt-goal-foot{display:flex;align-items:center;gap:8px;height:40px;flex:none;padding:0 8px 0 14px;border-top:.5px solid var(--bt-line)}
.bt-goal-checks{display:inline-flex;align-items:center;gap:4px;border:0;background:none;padding:4px 6px;margin-left:-6px;border-radius:6px;font:inherit;font-size:12px;line-height:16px;color:var(--bt-ink-2);cursor:pointer}
.bt-goal-checks:hover{background:var(--bt-hover)}
.bt-goal-mchev{display:inline-flex;width:14px;height:14px;color:var(--bt-ink-3)}
.bt-goal-mchev svg{width:14px;height:14px;transition:${spring(SPRING_SHAPE, "transform")}}
.bt-goal-checks[aria-expanded=true] .bt-goal-mchev svg{transform:rotate(180deg)}
.bt-goal-facts{display:flex;align-items:center;gap:6px;flex:none;margin-left:auto}
.bt-goal-danger{color:var(--bt-danger)}
.bt-goal-danger[data-armed]{background:color-mix(in srgb,var(--bt-danger) 10%,transparent)}
.bt-goal-compose{display:flex;flex-direction:column;gap:8px;padding:12px 14px}
.bt-goal-clabel{font-size:12px;line-height:16px;font-weight:600;color:var(--bt-ink-2)}
.bt-goal-input{min-height:52px;max-height:124px;resize:none;font-size:13px}
.bt-goal-chint{font-size:12px;line-height:16px;color:var(--bt-ink-3)}
.bt-goal-cbtns{display:flex;justify-content:flex-end;gap:6px}
.bt-event .bt-event-ico{display:inline-flex;width:14px;height:14px;color:var(--bt-accent)}
@media (prefers-reduced-motion:reduce){.bt-island,.bt-pill-swap>*,.bt-goal-segs i,.bt-goal-chev svg{transition:none!important}.bt-goal-panel{animation:none}}
`;

