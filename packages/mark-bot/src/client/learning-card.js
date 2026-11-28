// src/client/learning-card.js
var import_react64 = require("react");
var failedAnswers = /* @__PURE__ */ new Map();
function ProposalCard({ proposal, initialError = "", onFailure, onResolved, actions }) {
  const outcome = proposal.outcome;
  const [busy, setBusy] = (0, import_react64.useState)(false);
  const [error, setError] = (0, import_react64.useState)(initialError);
  const [open, setOpen] = (0, import_react64.useState)(false);
  const busyRef = (0, import_react64.useRef)(false);
  const titleId = (0, import_react64.useId)();
  const answer = (approve) => {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setError("");
    void Promise.resolve().then(() => actions.learningAnswer(proposal.id, approve)).then(() => onResolved(proposal.id), (failure) => {
      const message = failure?.message ?? String(failure);
      setError(message);
      onFailure(proposal, message);
    }).finally(() => {
      busyRef.current = false;
      setBusy(false);
    });
  };
  const update = proposal.action === "update";
  const agents = proposal.kind === "agents";
  const rows2 = (0, import_react64.useMemo)(() => lineDiff(update ? proposal.previous?.content : "", proposal.content), [update, proposal.previous?.content, proposal.content]);
  const change = agents ? [
    (0, import_react64.createElement)(FileBox, { key: "file", name: "AGENTS.md", path: proposal.folder, state: proposal.exists === false ? "Added" : "Modified", blocks: proposal.edits.map((edit) => [
      ...(edit.op === "add" ? [] : editLines(edit.old)).map((line) => ({ kind: "removed", line })),
      ...(edit.op === "remove" ? [] : editLines(edit.text)).map((line) => ({ kind: "added", line }))
    ]) }),
    ...proposal.edits.map((edit, index) => edit.why ? (0, import_react64.createElement)("p", { className: "bt-learning-why", key: `why-${index}` }, edit.why) : null)
  ] : [
    (0, import_react64.createElement)(FileBox, { key: "file", name: "SKILL.md", path: `skills/${proposal.name}`, state: update ? "Updated" : "Added", blocks: [rows2] }),
    proposal.why ? (0, import_react64.createElement)("p", { className: "bt-learning-why", key: "why" }, proposal.why) : null
  ];
  const kind = t(agents ? "AGENTS.md update" : update ? "Skill update" : "New skill");
  if (outcome) {
    const what = agents ? proposal.folder : proposal.name;
    return (0, import_react64.createElement)(
      "section",
      { className: "bt-q bt-q-settled bt-learning-card bt-learning-settled", role: "group", "aria-label": `${kind} · ${what}`, "data-outcome": outcome },
      (0, import_react64.createElement)(
        "button",
        { type: "button", className: "bt-learning-fold", "aria-expanded": open, onClick: () => setOpen(!open) },
        (0, import_react64.createElement)("span", { className: "bt-learning-icon", "aria-hidden": true }, (0, import_react64.createElement)(agents ? PencilIcon : MemoryIcon)),
        (0, import_react64.createElement)("span", { className: "bt-learning-kind" }, kind),
        (0, import_react64.createElement)("span", { className: "bt-learning-sum" }, `${t(outcome === "approved" ? "Approved" : "Declined")} · ${what}`)
      ),
      open ? change : null
    );
  }
  const oldDetail = update && typeof proposal.previous?.description === "string" && proposal.previous.description !== proposal.description ? proposal.previous.description : void 0;
  return (0, import_react64.createElement)(
    "section",
    { className: "bt-q bt-learning-card", role: "group", "aria-labelledby": titleId, "aria-busy": busy },
    agents ? (0, import_react64.createElement)(ProposalHead, { titleId, icon: PencilIcon, title: kind }) : (0, import_react64.createElement)(ProposalHead, { titleId, title: proposal.name, kind, detail: proposal.description, oldDetail }),
    change,
    error ? (0, import_react64.createElement)("div", { className: "bt-learning-error", role: "alert" }, error) : null,
    (0, import_react64.createElement)(ProposalFoot, { busy, answer })
  );
}
function ProposalHead({ titleId, icon: icon2 = MemoryIcon, title, kind, detail, oldDetail }) {
  return (0, import_react64.createElement)(
    "div",
    { className: "bt-q-head" },
    (0, import_react64.createElement)("span", { className: "bt-learning-icon", "aria-hidden": true }, (0, import_react64.createElement)(icon2)),
    (0, import_react64.createElement)(
      "div",
      { className: "bt-q-text" },
      (0, import_react64.createElement)("p", { className: "bt-q-title", id: titleId }, title),
      kind ? (0, import_react64.createElement)("div", { className: "bt-q-detail" }, kind) : null,
      oldDetail ? (0, import_react64.createElement)("p", { className: "bt-learning-description bt-learning-old" }, (0, import_react64.createElement)("del", null, oldDetail)) : null,
      detail ? (0, import_react64.createElement)("p", { className: "bt-learning-description" }, detail) : null
    ),
    (0, import_react64.createElement)("span", { className: "bt-q-badge bt-learning-status" }, (0, import_react64.createElement)("span", { className: "bt-learning-dot", "aria-hidden": true }), t("Awaiting approval"))
  );
}
function ProposalFoot({ busy, answer }) {
  return (0, import_react64.createElement)(
    "div",
    { className: "bt-q-foot bt-learning-foot" },
    (0, import_react64.createElement)("button", { type: "button", className: "bt-learning-btn bt-learning-decline", disabled: busy, onClick: () => answer(false) }, t("Decline")),
    (0, import_react64.createElement)(
      "button",
      { type: "button", className: "bt-learning-btn bt-learning-approve", disabled: busy, onClick: () => answer(true) },
      (0, import_react64.createElement)(CheckIcon),
      t("Approve")
    )
  );
}
var COLLAPSE_ROWS = 8;
var SIGNS = { added: "+", removed: "−", same: "" };
function FileBox({ name, path: path2, state, blocks }) {
  const [open, setOpen] = (0, import_react64.useState)(false);
  const all = blocks.flat();
  const added = all.filter((row) => row.kind === "added").length;
  const removed = all.filter((row) => row.kind === "removed").length;
  const folds = all.length > COLLAPSE_ROWS;
  const shut = folds && !open;
  return (0, import_react64.createElement)(
    "div",
    { className: "bt-learning-file" },
    (0, import_react64.createElement)(
      "div",
      { className: "bt-learning-filehead" },
      (0, import_react64.createElement)("span", { className: "bt-learning-name" }, name),
      path2 ? (0, import_react64.createElement)("span", { className: "bt-learning-path" }, path2) : null,
      (0, import_react64.createElement)("span", { className: "bt-learning-spacer" }),
      added > 0 ? (0, import_react64.createElement)("span", { className: "bt-learning-plus" }, `+${added}`) : null,
      removed > 0 ? (0, import_react64.createElement)("span", { className: "bt-learning-minus" }, `−${removed}`) : null,
      (0, import_react64.createElement)("span", { className: `bt-learning-state bt-learning-state-${state.toLowerCase()}` }, t(state))
    ),
    (0, import_react64.createElement)(
      "div",
      { className: shut ? "bt-learning-code bt-learning-shut" : "bt-learning-code" },
      blocks.map((rows2, blockIndex) => [
        blockIndex > 0 ? (0, import_react64.createElement)("div", { className: "bt-learning-gap", key: `gap-${blockIndex}` }) : null,
        ...rows2.map((row, rowIndex) => (0, import_react64.createElement)(
          "div",
          { className: `bt-learning-row bt-learning-${row.kind}`, key: `${blockIndex}-${rowIndex}` },
          (0, import_react64.createElement)("span", { className: "bt-learning-num", "aria-hidden": true }, row.number ?? ""),
          (0, import_react64.createElement)("span", { className: "bt-learning-sign", "aria-hidden": true }, SIGNS[row.kind]),
          (0, import_react64.createElement)("span", { className: "bt-learning-text" }, row.line || " ")
        ))
      ])
    ),
    folds ? (0, import_react64.createElement)(
      "div",
      { className: shut ? "bt-learning-morebar bt-learning-morebar-shut" : "bt-learning-morebar" },
      (0, import_react64.createElement)(
        "button",
        { type: "button", className: "bt-learning-more", "aria-expanded": open, onClick: () => setOpen(!open) },
        t(open ? "Show less" : "Show all {count} lines", { count: all.length })
      )
    ) : null
  );
}
function LearningProposals({ turn, dock, sessionId, useRoster, actions }) {
  const roster = useRoster((value) => value);
  const facts = useTurnFacts(sessionId, actions);
  const [failed, setFailed] = (0, import_react64.useState)({});
  const bot = roster.byId?.[sessionId];
  if (!bot || currentPart(bot) !== sessionId) return null;
  const proposals = roster.learning?.[bot.id] ?? [];
  const settled = (roster.learningSettled?.[bot.id] ?? []).filter((entry) => !proposals.some((proposal) => proposal.id === entry.id));
  const visible = [...settled, ...proposals];
  for (const entry of Object.values(failed)) {
    if (entry.proposal.botId === bot.id && !visible.some((proposal) => proposal.id === entry.proposal.id)) visible.push(entry.proposal);
  }
  for (const entry of failedAnswers.values()) {
    if (entry.proposal.botId === bot.id && !proposals.some((proposal) => proposal.id === entry.proposal.id) && !visible.some((proposal) => proposal.id === entry.proposal.id)) visible.push(entry.proposal);
  }
  visible.sort((a, b) => (a.at ?? 0) - (b.at ?? 0));
  const cards = visible.filter((proposal) => {
    const placement = proposalPlacement(proposal, facts?.turns);
    return dock ? placement.kind === "dock" : placement.kind === "turn" && placement.turn === turn?.turn;
  });
  if (cards.length === 0) return null;
  const onFailure = (proposal, error) => {
    failedAnswers.set(proposal.id, { proposal, error });
    setFailed((current) => ({ ...current, [proposal.id]: { proposal, error } }));
  };
  const onResolved = (id) => setFailed((current) => {
    failedAnswers.delete(id);
    if (!(id in current)) return current;
    const next = { ...current };
    delete next[id];
    return next;
  });
  return (0, import_react64.createElement)("div", { className: dock ? "bt-learning-stack bt-learning-dock" : "bt-learning-stack" }, cards.map((proposal) => (0, import_react64.createElement)(
    "div",
    { className: "bt-q-inline", key: proposal.id },
    (0, import_react64.createElement)(ProposalCard, {
      proposal,
      initialError: failed[proposal.id]?.error ?? failedAnswers.get(proposal.id)?.error,
      onFailure,
      onResolved,
      actions
    })
  )));
}
function LearningTurnTail(props) {
  return (0, import_react64.createElement)(LearningProposals, { ...props, dock: false });
}
function LearningDock(props) {
  return (0, import_react64.createElement)(LearningProposals, { ...props, dock: true });
}
var LEARNING_CSS = `
.bt-learning-stack{display:flex;flex-direction:column;gap:4px}
.bt-learning-dock{width:100%;max-width:var(--dsh-chat-content-width,748px);margin:0 auto;box-sizing:border-box}
.bt-learning-card .bt-q-head{gap:12px}
.bt-learning-icon{flex:none;display:inline-flex;align-items:center;justify-content:center;width:34px;height:34px;border-radius:10px;background:var(--bt-hover);color:var(--bt-ink-2)}
.bt-learning-icon svg{width:18px;height:18px}
.bt-learning-description{margin:6px 0 0;font-size:13px;line-height:19px;color:var(--bt-ink)}
.bt-learning-old{color:var(--bt-ink-3)}
.bt-learning-status{display:inline-flex;align-items:center;gap:6px;border-style:solid;border-color:color-mix(in srgb,var(--bt-star) 35%,transparent);color:color-mix(in srgb,var(--bt-star) 80%,var(--bt-ink))}
.bt-learning-dot{width:6px;height:6px;border-radius:50%;background:var(--bt-star)}
.bt-learning-file{border-radius:12px;overflow:hidden;background:color-mix(in srgb,var(--bt-ink) 2.5%,var(--bt-card));box-shadow:inset 0 0 0 1px var(--bt-q-rule)}
.bt-learning-filehead{display:flex;align-items:center;gap:8px;min-width:0;padding:8px 12px;box-shadow:inset 0 -1px 0 var(--bt-q-rule-2);font-size:12px;line-height:18px}
.bt-learning-name{flex:none;font-weight:600;color:var(--bt-ink)}
.bt-learning-path{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--bt-ink-3)}
.bt-learning-spacer{flex:1}
.bt-learning-plus,.bt-learning-minus{flex:none;font-weight:600;font-variant-numeric:tabular-nums}
.bt-learning-plus{color:var(--bt-green)}
.bt-learning-minus{color:var(--bt-danger)}
.bt-learning-state{flex:none;height:20px;padding:0 8px;border-radius:999px;font-size:11px;line-height:20px;font-weight:500;background:var(--bt-hover);color:var(--bt-ink-2)}
.bt-learning-state-added{background:color-mix(in srgb,var(--bt-green) 13%,transparent);color:color-mix(in srgb,var(--bt-green) 70%,var(--bt-ink))}
.bt-learning-code{padding:6px 0;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:12px;line-height:20px;color:var(--bt-ink)}
.bt-learning-shut{max-height:172px;overflow:hidden}
.bt-learning-row{display:grid;grid-template-columns:36px 16px 1fr}
.bt-learning-num{padding-right:6px;text-align:right;color:var(--bt-ink-3);font-variant-numeric:tabular-nums;user-select:none}
.bt-learning-sign{text-align:center;user-select:none}
.bt-learning-text{min-width:0;padding-right:12px;white-space:pre-wrap;overflow-wrap:anywhere}
.bt-learning-added{background:color-mix(in srgb,var(--bt-green) 9%,transparent)}
.bt-learning-added .bt-learning-sign{color:var(--bt-green)}
.bt-learning-removed{background:color-mix(in srgb,var(--bt-danger) 7%,transparent)}
.bt-learning-removed .bt-learning-sign{color:var(--bt-danger)}
.bt-learning-removed .bt-learning-text{color:var(--bt-ink-2)}
.bt-learning-gap{height:1px;margin:6px 12px;background:var(--bt-q-rule)}
.bt-learning-morebar{display:flex;justify-content:center;padding:4px 0 8px}
.bt-learning-morebar-shut{position:relative;margin-top:-36px;padding-top:28px;background:linear-gradient(transparent,color-mix(in srgb,var(--bt-ink) 2.5%,var(--bt-card)) 60%)}
.bt-learning-more{height:24px;padding:0 10px;border:0;border-radius:999px;background:var(--bt-card);box-shadow:inset 0 0 0 1px var(--bt-q-edge);font:inherit;font-size:12px;color:var(--bt-ink-2);cursor:pointer;transition:background-color .12s ease,color .12s ease}
.bt-learning-more:hover{background:var(--bt-hover);color:var(--bt-ink)}
.bt-learning-more:focus-visible{outline:2px solid var(--bt-accent);outline-offset:2px}
.bt-learning-why{margin:0;font-size:12px;line-height:17px;color:var(--bt-ink-2)}
.bt-learning-btn{flex:none;display:inline-flex;align-items:center;gap:6px;height:34px;padding:0 16px;border:0;border-radius:999px;font:inherit;font-size:14px;font-weight:500;cursor:pointer;transition:background-color .12s ease,opacity .12s ease,${spring(SPRING_TAP, "scale")}}
.bt-learning-btn svg{width:15px;height:15px}
.bt-learning-decline{background:transparent;box-shadow:inset 0 0 0 1px var(--bt-line-2);color:var(--bt-ink)}
.bt-learning-decline:hover:not(:disabled){background:var(--bt-hover)}
.bt-learning-approve{padding-left:13px;background:var(--bt-accent);color:var(--bt-accent-ink)}
.bt-learning-approve:hover:not(:disabled){opacity:.86}
.bt-learning-btn:disabled{opacity:.45;cursor:default}
.bt-learning-btn:active:not(:disabled){scale:.96}
.bt-learning-btn:focus-visible{outline:2px solid var(--bt-accent);outline-offset:2px}
@media (prefers-reduced-motion:reduce){.bt-learning-btn{transition:background-color .12s ease,opacity .12s ease}.bt-learning-btn:active:not(:disabled){scale:none}}
.bt-learning-settled{gap:10px}
.bt-learning-fold{display:flex;align-items:center;gap:10px;min-width:0;width:100%;margin:-4px 0;padding:4px 0;border:0;background:none;font:inherit;text-align:start;color:var(--bt-ink);cursor:pointer}
.bt-learning-fold .bt-learning-icon{width:28px;height:28px;border-radius:8px}
.bt-learning-fold .bt-learning-icon svg{width:16px;height:16px}
.bt-learning-kind{flex:none;font-size:14px;line-height:20px;font-weight:600}
.bt-learning-sum{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:13px;line-height:20px;color:var(--bt-ink-2)}
.bt-learning-fold:focus-visible{outline:2px solid var(--bt-accent);outline-offset:2px;border-radius:8px}
.bt-learning-error{font-size:12px;line-height:16px;color:var(--bt-danger)}
`;

