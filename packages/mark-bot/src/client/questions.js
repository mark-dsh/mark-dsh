// src/client/questions.js
var import_react9 = require("react");
var keyLetter = (index) => String.fromCharCode(65 + index);
var optionsOf = (question) => (question?.options ?? []).map((option) => typeof option === "string" ? { label: option } : option);
var isTypingTarget = (node) => node instanceof HTMLInputElement || node instanceof HTMLTextAreaElement || node instanceof HTMLSelectElement || node instanceof HTMLElement && node.isContentEditable;
var optionKeyCards = createSource(0);
function useOptionKeys(count, onPick, ownRef) {
  const pick2 = (0, import_react9.useRef)(onPick);
  pick2.current = onPick;
  const listening = (0, import_react9.useSyncExternalStore)(optionKeyCards.subscribe, optionKeyCards.getSnapshot);
  (0, import_react9.useEffect)(() => {
    if (count === 0) return void 0;
    optionKeyCards.set((value) => value + 1);
    const onKey = (event) => {
      if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey || event.key.length !== 1) return;
      if (isTypingTarget(event.target) || isTypingTarget(document.activeElement)) return;
      if (document.querySelector('[role="dialog"], [aria-modal="true"]') !== null) return;
      if (optionKeyCards.getSnapshot() !== 1) return;
      const index = event.key.toUpperCase().charCodeAt(0) - 65;
      if (index >= 0 && index < count) {
        event.preventDefault();
        pick2.current(index);
      } else if (index === count && ownRef.current) {
        event.preventDefault();
        ownRef.current.focus();
      }
    };
    document.addEventListener("keydown", onKey, true);
    return () => {
      document.removeEventListener("keydown", onKey, true);
      optionKeyCards.set((value) => value - 1);
    };
  }, [count, ownRef]);
  return count > 0 && listening <= 1;
}
function QuestionView({ question, onAnswer, onDismiss, onInteract, busy = false, ownAnswer = false, raised = false, enterToSend = true }) {
  const [own, setOwn] = (0, import_react9.useState)("");
  const [picked, setPicked] = (0, import_react9.useState)([]);
  const ownRef = (0, import_react9.useRef)(null);
  const titleId = (0, import_react9.useId)();
  const options = optionsOf(question);
  const multi = question.multiSelect === true;
  const custom = own.trim();
  const canSubmit = multi ? picked.length > 0 || custom !== "" : custom !== "";
  const choose = (label) => {
    if (busy) return;
    onInteract?.();
    if (multi) {
      setPicked((current) => current.includes(label) ? current.filter((item) => item !== label) : [...current, label]);
      return;
    }
    onAnswer({ selected: [label] });
  };
  const submit = () => {
    if (!canSubmit || busy) return;
    onInteract?.();
    onAnswer({ selected: multi ? picked : [], ...custom ? { custom } : {} });
  };
  const hints = useOptionKeys(busy ? 0 : options.length, (index) => choose(options[index].label), ownRef);
  const ownLetter = options.length > 0 ? keyLetter(options.length) : void 0;
  const field = ownAnswer ? (0, import_react9.createElement)("textarea", {
    ref: ownRef,
    rows: 1,
    value: own,
    readOnly: busy,
    autoComplete: "off",
    spellCheck: false,
    className: "bt-q-input",
    "aria-label": t("Your own answer"),
    placeholder: t("Type your own answer"),
    "aria-keyshortcuts": hints ? ownLetter?.toLowerCase() : void 0,
    onChange: (event) => {
      if (!busy) {
        onInteract?.();
        setOwn(event.target.value);
      }
    },
    onKeyDown: (event) => {
      if (event.key !== "Enter" || !enterToSend || event.shiftKey || event.nativeEvent.isComposing) return;
      event.preventDefault();
      submit();
    }
  }) : null;
  const rows2 = options.map((option, optionIndex) => {
    const selected = multi && picked.includes(option.label);
    return (0, import_react9.createElement)(
      "button",
      {
        key: option.label,
        type: "button",
        className: "bt-q-opt",
        disabled: busy,
        "aria-pressed": multi ? selected : void 0,
        "aria-keyshortcuts": hints ? keyLetter(optionIndex).toLowerCase() : void 0,
        onClick: () => choose(option.label)
      },
      hints ? (0, import_react9.createElement)("span", { className: "bt-key", "aria-hidden": true }, keyLetter(optionIndex)) : null,
      (0, import_react9.createElement)(
        "span",
        { className: "bt-q-body" },
        (0, import_react9.createElement)("span", { className: "bt-q-label" }, option.label),
        option.description ? (0, import_react9.createElement)("span", { className: "bt-q-desc" }, option.description) : null
      ),
      selected && !raised ? (0, import_react9.createElement)("span", { className: "bt-q-check", title: t("Selected") }, (0, import_react9.createElement)(CheckIcon)) : null
    );
  });
  if (raised && field) {
    rows2.push((0, import_react9.createElement)(
      "label",
      { key: "own", className: "bt-q-opt bt-q-ownrow", "data-filled": custom !== "" ? "" : void 0 },
      hints && ownLetter ? (0, import_react9.createElement)("span", { className: "bt-key", "aria-hidden": true }, ownLetter) : null,
      (0, import_react9.createElement)("span", { className: "bt-q-body" }, field)
    ));
  }
  let foot = null;
  if (raised && multi) {
    foot = (0, import_react9.createElement)(
      "div",
      { className: "bt-q-foot" },
      (0, import_react9.createElement)("button", { type: "button", className: "bt-q-btn", onClick: onDismiss, disabled: busy }, t("Skip")),
      (0, import_react9.createElement)("button", { type: "submit", className: "bt-q-submit", disabled: !canSubmit || busy }, t("Submit"))
    );
  } else if ((raised || multi) && canSubmit) {
    foot = (0, import_react9.createElement)("div", { className: "bt-q-foot" }, (0, import_react9.createElement)("button", { type: "submit", className: "bt-q-submit", disabled: busy }, t("Submit")));
  }
  return (0, import_react9.createElement)(
    "form",
    {
      className: raised ? "bt-q bt-q-raised" : "bt-q",
      "aria-labelledby": titleId,
      "aria-busy": busy || void 0,
      onFocusCapture: onInteract,
      onPointerDownCapture: onInteract,
      onSubmit: (event) => {
        event.preventDefault();
        submit();
      }
    },
    (0, import_react9.createElement)(
      "div",
      { className: "bt-q-head" },
      (0, import_react9.createElement)(
        "div",
        { className: "bt-q-text" },
        (0, import_react9.createElement)("p", { className: "bt-q-title", id: titleId }, question.header ? `${question.header} · ` : "", question.question),
        question.detail ? (0, import_react9.createElement)("div", { className: "bt-q-detail" }, question.detail) : null,
        raised && multi ? (0, import_react9.createElement)("div", { className: "bt-q-detail" }, t("Choose all that apply")) : null
      ),
      (0, import_react9.createElement)("button", { type: "button", className: "bt-q-x", "aria-label": t("Dismiss question"), title: t("Dismiss"), onClick: onDismiss, disabled: busy }, (0, import_react9.createElement)(CloseIcon))
    ),
    rows2.length > 0 ? (0, import_react9.createElement)("div", { className: "bt-q-list", role: "group" }, rows2) : null,
    field && !raised ? (0, import_react9.createElement)(
      "div",
      { className: "bt-q-custom" },
      (0, import_react9.createElement)("label", { className: "bt-q-field" }, field),
      !multi && canSubmit ? (0, import_react9.createElement)("button", { type: "submit", className: "bt-q-submit", disabled: busy }, t("Submit")) : null
    ) : null,
    foot
  );
}
var closedLabel = (closed) => t(closed === "replied" ? "Answered by message" : "Dismissed");
function SettledQuestion({ question, answer, closed }) {
  const options = optionsOf(question);
  const prompt = question?.question ?? "";
  const selected = Array.isArray(answer?.selected) ? answer.selected : [];
  const custom = typeof answer?.custom === "string" ? answer.custom.trim() : "";
  const answered = closed === void 0 && (selected.length > 0 || custom !== "");
  const chosen = answered ? [
    ...selected.map((label) => ({ label, at: options.findIndex((option) => option.label === label) })),
    ...custom !== "" ? [{ label: custom, at: options.length }] : []
  ] : [];
  return (0, import_react9.createElement)(
    "div",
    { className: answered ? "bt-q bt-q-settled bt-q-answered" : "bt-q bt-q-settled bt-q-dismissed", role: "group", "aria-label": prompt },
    (0, import_react9.createElement)(
      "div",
      { className: "bt-q-head" },
      (0, import_react9.createElement)("div", { className: "bt-q-text" }, prompt ? (0, import_react9.createElement)("p", { className: "bt-q-title" }, prompt) : null),
      answered ? null : (0, import_react9.createElement)("span", { className: "bt-q-badge" }, closedLabel(closed))
    ),
    chosen.length > 0 ? (0, import_react9.createElement)("div", { className: "bt-q-list", role: "group", "aria-label": t("Your answer") }, chosen.map(({ label, at }, index) => (0, import_react9.createElement)(
      "div",
      { key: `${label}-${index}`, className: "bt-q-opt", title: t("Selected") },
      at >= 0 ? (0, import_react9.createElement)("span", { className: "bt-key", "aria-hidden": true }, keyLetter(at)) : null,
      (0, import_react9.createElement)("span", { className: "bt-q-body" }, (0, import_react9.createElement)("span", { className: "bt-q-label" }, label))
    ))) : null
  );
}
function QuestionCard({ matched }) {
  const pending = matched;
  const questions = pending.questions ?? [];
  const [index, setIndex] = (0, import_react9.useState)(0);
  const [answers, setAnswers] = (0, import_react9.useState)([]);
  const question = questions[index];
  if (question === void 0) return null;
  const onAnswer = (answer) => {
    const next = [...answers, { id: question.id, ...answer }];
    if (index + 1 < questions.length) {
      setAnswers(next);
      setIndex(index + 1);
      return;
    }
    pending.answer({ answers: next });
  };
  return (0, import_react9.createElement)(QuestionView, { key: index, question, onAnswer, onDismiss: () => pending.dismiss(), ownAnswer: true, raised: true });
}
function PendingQuestion({ sessionId, question, actions, inline, enterToSend = true }) {
  const [answered, setAnswered] = (0, import_react9.useState)(null);
  const [busy, setBusy] = (0, import_react9.useState)(false);
  const busyRef = (0, import_react9.useRef)(false);
  const hold = useDockHold(sessionId, "question", question.id, actions, inline);
  if (answered === question.id) return (0, import_react9.createElement)(CellEmpty);
  const run2 = (make) => {
    if (busyRef.current) return;
    hold();
    busyRef.current = true;
    setBusy(true);
    void Promise.resolve().then(make).then(() => setAnswered(question.id), () => setAnswered(null)).finally(() => {
      busyRef.current = false;
      setBusy(false);
    });
  };
  const onAnswer = (answer) => run2(() => actions.answerQuestion(sessionId, question.id, { selected: answer.selected ?? [], custom: answer.custom ?? "" }));
  const onDismiss = () => run2(() => actions.dismissQuestion(sessionId));
  return (0, import_react9.createElement)(
    "div",
    { className: inline ? "bt-q-inline" : "bt-q-dock" },
    (0, import_react9.createElement)(QuestionView, { key: question.id, question, onAnswer, onDismiss, onInteract: hold, busy, ownAnswer: question.allowCustom === true, raised: !inline, enterToSend })
  );
}
function QuestionDock({ sessionId, useRoster, useCards, useHeldCards, actions }) {
  const question = useRoster((value) => value.questions?.[sessionId]);
  const enterToSend = useRoster((value) => sendsOnEnter(value.prefs));
  const drawn = useCards?.((state) => state[sessionId]?.[question?.callId] > 0) === true;
  const held = useHeldCards?.((state) => state[sessionId]?.[heldCardKey("question", question?.id)] > 0) === true;
  const inPart = (question?.callSessionId ?? sessionId) === sessionId;
  if (question === void 0 || inPart && question.callId && drawn && !held) return null;
  return (0, import_react9.createElement)(PendingQuestion, { key: JSON.stringify([sessionId, question.id]), sessionId, question, actions, inline: false, enterToSend });
}
function AnsweredCell({ node }) {
  const data = node.data ?? {};
  let sent = null;
  try {
    sent = typeof data.text === "string" ? JSON.parse(data.text) : null;
  } catch {
    sent = null;
  }
  const asked = Array.isArray(sent?.questions) ? sent.questions.filter((item) => typeof item?.id === "string" && typeof item.question === "string") : [];
  const questions = (Array.isArray(data.questions) ? data.questions : []).map((question) => ({ ...asked.find((item) => item.id === question.id), ...question }));
  if (questions.length === 0) {
    return data.text ? (0, import_react9.createElement)("div", { className: "bt-urow" }, (0, import_react9.createElement)("div", { className: "bt-ububble" }, data.text)) : (0, import_react9.createElement)(CellEmpty);
  }
  const answers = Array.isArray(data.answers) ? data.answers : [];
  return (0, import_react9.createElement)("div", { className: "bt-q-inline" }, questions.map((question) => (0, import_react9.createElement)(SettledQuestion, {
    key: question.id,
    question,
    answer: answers.find((answer) => answer.id === question.id) ?? { selected: [] }
  })));
}

