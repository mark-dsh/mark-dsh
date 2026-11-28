// src/client/group-settings.js
var import_react36 = require("react");
var ROOM_MODES = [
  ["admin", "Admin leads", "Plain messages go to the admin, who calls others with @Name."],
  ["everyone", "Everyone", "Every member answers in turn, admin first."]
];
var shownMode = (room2, roster) => roster.byId[room2.admin] ? room2.mode : "everyone";
function roomSubtitle(room2, roster) {
  const admin = roster.byId[room2.admin];
  return [t("{count} members", { count: room2.members.length }), admin ? t("Admin {name}", { name: admin.name }) : t("No admin")].join(" · ");
}
function GroupPermission({ room: room2, catalog, update }) {
  if (!catalog?.options?.length) return null;
  const shared2 = room2.permission !== void 0;
  return (0, import_react36.createElement)(
    Card2,
    { title: t("Permissions") },
    (0, import_react36.createElement)(SwitchRow, {
      label: t("Same for every member"),
      hint: t("Replaces each member's own permissions in this group."),
      on: shared2,
      onChange: (on) => update({ permission: on ? catalog.defaultPreset ?? catalog.options[0].value : null })
    }),
    shared2 ? (0, import_react36.createElement)(
      "div",
      { className: "bt-set-row bt-bs-row bt-bs-stack bt-gs-perm bt-veil" },
      (0, import_react36.createElement)(PermissionPicker, { catalog, saved: room2.permission, onPick: (permission) => update({ permission }) })
    ) : null
  );
}
function GroupSettingsForm({ room: room2, roster, actions, run: run2, onDeleted }) {
  const [adding, setAdding] = (0, import_react36.useState)(false);
  const [confirming, setConfirming] = (0, import_react36.useState)(false);
  (0, import_react36.useEffect)(() => {
    if (!confirming) return void 0;
    const timer = setTimeout(() => setConfirming(false), 4e3);
    return () => clearTimeout(timer);
  }, [confirming]);
  const members = room2.members.map((id) => roster.byId[id]).filter(Boolean);
  const outside = roster.bots.filter((bot) => !room2.members.includes(bot.id));
  const admin = roster.byId[room2.admin];
  const mode = shownMode(room2, roster);
  const modeHint = ROOM_MODES.find(([id]) => id === mode)?.[2] ?? "";
  const update = (patch) => run2(actions.updateRoom(room2.id, patch));
  const openBot = (id) => {
    actions.closeSettings();
    actions.openSession(id);
  };
  const remove = () => {
    if (!confirming) {
      setConfirming(true);
      return;
    }
    void Promise.resolve(run2(actions.deleteRoom(room2.id))).then((done) => {
      if (done) onDeleted?.();
    });
  };
  return (0, import_react36.createElement)(
    "div",
    { className: "bt-bs" },
    (0, import_react36.createElement)(
      "div",
      { className: "bt-bs-hero" },
      (0, import_react36.createElement)(RoomAvatar, { room: room2, roster, size: 64 }),
      (0, import_react36.createElement)(
        "div",
        { className: "bt-bs-who" },
        (0, import_react36.createElement)("span", { className: "bt-bs-name" }, room2.name),
        (0, import_react36.createElement)("span", { className: "bt-bs-sub" }, roomSubtitle(room2, roster))
      )
    ),
    (0, import_react36.createElement)(
      Card2,
      { title: t("Profile") },
      (0, import_react36.createElement)(
        Row,
        { label: t("Name"), hint: t("Leave it empty to name the group after its members.") },
        (0, import_react36.createElement)(InlineText, { label: t("Group name"), value: room2.named ? room2.name : "", placeholder: t("Name after members"), maxLength: 60, onSave: (name) => update({ name }) })
      ),
      (0, import_react36.createElement)(
        Row,
        { label: t("Notice"), hint: t("Every member reads it before speaking in this group."), stack: true },
        (0, import_react36.createElement)(InlineText, { label: t("Group notice"), value: room2.notice, multiline: true, maxLength: 2e3, placeholder: t("Shared instructions every member reads before speaking…"), onSave: (notice) => update({ notice }) })
      )
    ),
    (0, import_react36.createElement)(
      Card2,
      { title: t("Who answers") },
      (0, import_react36.createElement)(
        "div",
        { className: "bt-set-row bt-bs-row bt-bs-stack" },
        (0, import_react36.createElement)(Segmented, { label: t("Who answers"), value: mode }, ROOM_MODES.map(([id, label]) => (0, import_react36.createElement)("button", {
          key: id,
          type: "button",
          "aria-pressed": mode === id,
          disabled: id === "admin" && !admin,
          title: id === "admin" && !admin ? t("Choose an admin first") : void 0,
          onClick: () => {
            if (mode !== id) void update({ mode: id });
          }
        }, t(label)))),
        (0, import_react36.createElement)("span", { key: mode, className: "bt-set-hint bt-veil" }, `${t(modeHint)} ${t("@mentions always pick who answers.")}`)
      )
    ),
    (0, import_react36.createElement)(
      Card2,
      { title: t("Working folder") },
      (0, import_react36.createElement)(
        "div",
        { className: "bt-set-row bt-bs-row" },
        (0, import_react36.createElement)("span", { className: "bt-set-copy" }, (0, import_react36.createElement)("span", { className: "bt-bs-label" }, t("Folder"))),
        (0, import_react36.createElement)(FolderMenu, { value: room2.workDir, group: true, actions, run: run2, onPick: (workDir) => update({ workDir }) })
      )
    ),
    (0, import_react36.createElement)(GroupPermission, { room: room2, catalog: roster.permissions, update }),
    (0, import_react36.createElement)(
      Card2,
      { title: t("Members · {count}", { count: members.length }) },
      members.map((member) => {
        const leads = room2.admin === member.id;
        return (0, import_react36.createElement)(
          "div",
          { key: member.id, className: "bt-set-row bt-bs-row bt-gs-member" },
          (0, import_react36.createElement)(
            "button",
            { type: "button", className: "bt-gs-who", title: t("Open {name}'s chat", { name: member.name }), onClick: () => openBot(member.id) },
            (0, import_react36.createElement)(BotAvatar, { bot: member, size: 26, main: isMainOf(roster, member.id), admin: leads, live: false }),
            (0, import_react36.createElement)("span", { className: "bt-row-title" }, member.name),
            leads ? (0, import_react36.createElement)("span", { className: "bt-tag" }, t("Admin")) : null
          ),
          leads ? (0, import_react36.createElement)("button", { type: "button", className: "bt-mini", title: t("Leave the group without an admin"), onClick: () => update({ admin: null }) }, t("Unset")) : (0, import_react36.createElement)("button", { type: "button", className: "bt-mini", onClick: () => update({ admin: member.id }) }, t("Make admin")),
          members.length > 2 ? (0, import_react36.createElement)("button", { type: "button", className: "bt-x", "aria-label": t("Remove {name} from the group", { name: member.name }), title: t("Remove from group"), onClick: () => update({ remove: [member.id] }) }, "×") : null
        );
      }),
      adding ? [
        ...outside.map((bot) => (0, import_react36.createElement)(
          "button",
          { key: bot.id, type: "button", className: "bt-set-row bt-bs-row bt-gs-pick", onClick: () => {
            setAdding(false);
            void update({ add: [bot.id] });
          } },
          (0, import_react36.createElement)(BotMark, { bot, size: 22 }),
          (0, import_react36.createElement)("span", { className: "bt-set-copy" }, (0, import_react36.createElement)("span", { className: "bt-bs-label" }, bot.name)),
          (0, import_react36.createElement)("span", { className: "bt-set-hint" }, t("Add"))
        )),
        (0, import_react36.createElement)("button", { key: "cancel", type: "button", className: "bt-set-row bt-bs-row bt-gs-add", onClick: () => setAdding(false) }, t("Cancel"))
      ] : outside.length > 0 ? (0, import_react36.createElement)("button", { type: "button", className: "bt-set-row bt-bs-row bt-gs-add", onClick: () => setAdding(true) }, (0, import_react36.createElement)(PlusIcon), t("Add member")) : null,
      (0, import_react36.createElement)("div", { className: "bt-set-row bt-gs-note" }, (0, import_react36.createElement)(
        "span",
        { className: "bt-set-hint" },
        // The host checks for two members on every change, even a rename.
        members.length < 2 ? t("Add a Bot first: a group chat needs at least two.") : admin ? t("{name} leads this group: it can call members with @Name, change the group, and post here.", { name: admin.name }) : t("No admin yet. An admin can call members with @Name, change the group, and post here.")
      ))
    ),
    (0, import_react36.createElement)(
      Card2,
      { title: t("Sidebar") },
      (0, import_react36.createElement)(SwitchRow, { label: t("Pin"), hint: t("Kept above the other chats."), on: room2.pinned === true, onChange: (pinned) => run2(actions.setFlags(room2.id, { pinned })) }),
      (0, import_react36.createElement)(SwitchRow, { label: t("Hide from sidebar"), hint: t("Search still finds it."), on: room2.hidden === true, onChange: (hidden) => run2(actions.setFlags(room2.id, { hidden })) })
    ),
    (0, import_react36.createElement)(
      Card2,
      { title: t("Manage") },
      (0, import_react36.createElement)(
        "button",
        { type: "button", className: "bt-set-row bt-bs-row bt-bs-danger", "data-confirm": confirming || void 0, onClick: remove },
        (0, import_react36.createElement)(
          "span",
          { className: "bt-set-copy" },
          (0, import_react36.createElement)("span", { className: "bt-bs-label" }, confirming ? t("Delete {name}?", { name: room2.name }) : t("Delete group")),
          (0, import_react36.createElement)("span", { className: "bt-set-hint" }, confirming ? t("Click again to delete. Its history is archived.") : t("Removes the group chat. Its members stay on the team."))
        ),
        (0, import_react36.createElement)("span", { className: "bt-chevron" }, (0, import_react36.createElement)(ChevronRightIcon))
      )
    )
  );
}
function NewGroupForm({ roster, actions, run: run2, onCreated, onCancel }) {
  const [admin, setAdmin] = (0, import_react36.useState)(null);
  const [members, setMembers] = (0, import_react36.useState)([]);
  const [name, setName] = (0, import_react36.useState)("");
  const [busy, setBusy] = (0, import_react36.useState)(false);
  const toggle = (id) => setMembers((list) => list.includes(id) ? list.filter((item) => item !== id) : [...list, id]);
  const pickAdmin = (id) => {
    setAdmin(id);
    setMembers((list) => list.filter((item) => item !== id));
  };
  const create = async () => {
    if (busy || admin === null || members.length === 0) return;
    setBusy(true);
    let room2;
    const done = await run2(actions.createRoom([admin, ...members], { admin, greet: true, ...name.trim() ? { name: name.trim() } : {} }).then((value) => {
      room2 = value;
    }));
    if (done && room2) onCreated(room2);
    else setBusy(false);
  };
  const chip = (bot, on, onClick, role) => (0, import_react36.createElement)("button", {
    key: bot.id,
    type: "button",
    role,
    className: "bt-ng-chip",
    "aria-checked": on,
    onClick
  }, (0, import_react36.createElement)(BotAvatar, { bot, size: 22, badge: false, live: false }), (0, import_react36.createElement)("span", { className: "bt-ng-name" }, bot.name), on && role === "radio" ? (0, import_react36.createElement)(AdminStar) : null);
  return (0, import_react36.createElement)(
    "div",
    { className: "bt-set-card bt-ng", "data-tour-form": "new-group" },
    (0, import_react36.createElement)(
      "div",
      { className: "bt-set-row bt-bs-row bt-bs-stack" },
      (0, import_react36.createElement)("span", { className: "bt-set-copy" }, (0, import_react36.createElement)("span", { className: "bt-bs-label bt-ng-label" }, (0, import_react36.createElement)(AdminStar), t("Choose the group admin"))),
      (0, import_react36.createElement)(
        "div",
        { className: "bt-ng-picks", role: "radiogroup", "aria-label": t("Group admin") },
        roster.bots.map((bot) => chip(bot, admin === bot.id, () => pickAdmin(bot.id), "radio"))
      )
    ),
    admin === null ? null : (0, import_react36.createElement)(
      "div",
      { className: "bt-set-row bt-bs-row bt-bs-stack bt-ng-step" },
      (0, import_react36.createElement)("span", { className: "bt-set-copy" }, (0, import_react36.createElement)("span", { className: "bt-bs-label" }, t("Who to chat with…"))),
      (0, import_react36.createElement)(
        "div",
        { className: "bt-ng-picks", role: "group", "aria-label": t("Members") },
        roster.bots.filter((bot) => bot.id !== admin).map((bot) => chip(bot, members.includes(bot.id), () => toggle(bot.id), "checkbox"))
      )
    ),
    admin === null || members.length === 0 ? null : (0, import_react36.createElement)(
      "label",
      { className: "bt-set-row bt-bs-row bt-ng-step" },
      (0, import_react36.createElement)("span", { className: "bt-set-copy" }, (0, import_react36.createElement)("span", { className: "bt-bs-label" }, t("Name"))),
      (0, import_react36.createElement)("input", { className: "bt-bs-input", value: name, maxLength: 60, placeholder: t("Name after members"), onChange: (event) => setName(event.target.value) })
    ),
    (0, import_react36.createElement)(
      "div",
      { className: "bt-set-row bt-task-foot" },
      (0, import_react36.createElement)("button", { type: "button", className: "bt-soft bt-soft-sm", onClick: onCancel }, t("Cancel")),
      (0, import_react36.createElement)("button", { type: "button", className: "bt-send bt-soft-sm", disabled: busy || admin === null || members.length === 0, onClick: () => void create() }, t("Create group chat"))
    )
  );
}
var GROUP_SETTINGS_CSS = `
.bt-ng{animation:bt-q-in .4s cubic-bezier(.22,1,.36,1),bt-veil-in .2s ease-out}
.bt-ng-step{animation:bt-veil-in .22s ease-out}
.bt-ng-label{display:inline-flex;align-items:center;gap:6px}
.bt-ng-picks{display:flex;flex-wrap:wrap;gap:6px}
.bt-ng-chip{display:inline-flex;align-items:center;gap:6px;height:32px;padding:0 10px 0 5px;border-radius:999px;border:.5px solid var(--bt-line);background:var(--bt-card);color:var(--bt-ink-2);font:inherit;font-size:13px;cursor:pointer;transition:background-color .12s ease,color .12s ease,border-color .12s ease,scale .3s cubic-bezier(.34,1.56,.64,1)}
.bt-ng-chip:hover{background:var(--bt-hover);color:var(--bt-ink)}
.bt-ng-chip:active{scale:.96}
.bt-ng-chip[aria-checked=true]{background:var(--bt-active);border-color:var(--bt-line-2);color:var(--bt-ink)}
.bt-ng-chip .bt-admin-star{animation:bt-check-pop .4s cubic-bezier(.34,1.56,.64,1)}
.bt-ng-name{max-width:140px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
@media (prefers-reduced-motion:reduce){.bt-ng,.bt-ng-step,.bt-ng-chip .bt-admin-star{animation:none}}
.bt-gs-member{gap:8px}
.bt-gs-who{flex:1;display:flex;align-items:center;gap:8px;min-width:0;padding:0;border:0;background:none;color:inherit;font:inherit;text-align:left;cursor:pointer}
.bt-gs-who .bt-row-title{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.bt-gs-who:hover .bt-row-title{text-decoration:underline;text-underline-offset:2px}
.bt-gs-add{gap:8px;color:var(--bt-ink-2)}
.bt-gs-pick{gap:10px;animation:bt-rise .16s ease-out}
.bt-bs-stack .bt-seg{align-self:stretch}
.bt-gs-perm .bt-seg button{flex:auto;white-space:nowrap}
@media (prefers-reduced-motion:reduce){.bt-gs-pick{animation:none}}
`;

