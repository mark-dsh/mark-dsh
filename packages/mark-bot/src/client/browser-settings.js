// src/client/browser-settings.js
var import_react43 = require("react");
var ACTIONS = [["post", "Post"], ["upload", "Upload"], ["download", "Download"], ["delete", "Delete"]];
var DURATIONS = [["hour", "1 hour"], ["today", "Today"], ["week", "7 days"], ["permanent", "Permanent"]];
var expired = (grant) => Number.isFinite(grant.until) && grant.until <= Date.now();
function siteValue(value) {
  return value.trim().toLowerCase().replace(/^[a-z][a-z\d+.-]*:\/\//, "").split(/[/?#]/, 1)[0].replace(/:\d+$/, "") || "*";
}
function grantTime(grant) {
  if (!Number.isFinite(grant.until)) return t("Permanent");
  if (grant.until <= Date.now()) return t("Expired");
  const time = new Date(grant.until).toLocaleString(dateLocale(), { dateStyle: "medium", timeStyle: "short" });
  return t("Until {time}", { time });
}
function grantKinds(grant) {
  if (grant.kinds.includes("*")) return [t("All four")];
  return ACTIONS.filter(([kind]) => grant.kinds.includes(kind)).map(([, label]) => t(label));
}
function BrowserPage({ roster, actions, run: run2, Section: Section2, Row: Row4 }) {
  const bots = roster.bots ?? [];
  const [botId, setBotId] = (0, import_react43.useState)(bots[0]?.id ?? "");
  const [site, setSite] = (0, import_react43.useState)("");
  const [kinds, setKinds] = (0, import_react43.useState)(["post"]);
  const [duration, setDuration] = (0, import_react43.useState)("hour");
  const [busy, setBusy] = (0, import_react43.useState)(false);
  const selectedBot = bots.find((bot) => bot.id === botId);
  (0, import_react43.useEffect)(() => {
    if (!bots.some((bot) => bot.id === botId)) setBotId(bots[0]?.id ?? "");
  }, [bots, botId]);
  const grants = bots.flatMap((bot) => (bot.browserGrants ?? []).map((grant, index) => ({
    bot,
    grant,
    index,
    expired: expired(grant)
  })));
  const remove = (bot, index) => {
    const next = (bot.browserGrants ?? []).filter((grant, position) => position !== index && !expired(grant));
    void run2(actions.updateBot(bot.id, { browserGrants: next.length ? next : null }));
  };
  const add = (event) => {
    event.preventDefault();
    if (!selectedBot || kinds.length === 0 || busy) return;
    const now = Date.now();
    let until;
    if (duration === "hour") until = now + 60 * 60 * 1e3;
    else if (duration === "today") {
      const end = new Date(now);
      end.setHours(23, 59, 59, 999);
      until = end.getTime();
    } else if (duration === "week") until = now + 7 * 24 * 60 * 60 * 1e3;
    const grant = { site: siteValue(site), kinds: [...kinds], ...until !== void 0 ? { until } : {} };
    setBusy(true);
    void run2(actions.updateBot(selectedBot.id, {
      browserGrants: [...(selectedBot.browserGrants ?? []).filter((grant2) => !expired(grant2)), grant]
    })).finally(() => setBusy(false));
  };
  const toggleKind = (kind, checked) => {
    setKinds((current) => checked ? current.includes(kind) ? current : [...current, kind] : current.filter((value) => value !== kind));
  };
  return (0, import_react43.createElement)(
    "div",
    { className: "bt-browser-settings" },
    (0, import_react43.createElement)(
      Section2,
      { title: t("Browser access") },
      (0, import_react43.createElement)("p", { className: "bt-browser-note" }, t("Bots browse, click and fill in forms freely. Posting, uploading, downloading and deleting ask you first unless you allow them here. Payments are always yours: the Bot hands the page to you."))
    ),
    (0, import_react43.createElement)(
      Section2,
      { title: t("Allowed actions"), "data-tour": "tour-browser-allow" },
      grants.length === 0 ? (0, import_react43.createElement)(Row4, { label: t("Nothing allowed yet.") }) : grants.map(({ bot, grant, index, expired: expired2 }) => (0, import_react43.createElement)(
        "div",
        {
          key: `${bot.id}:${index}`,
          className: `bt-browser-grant${expired2 ? " bt-browser-grant-expired" : ""}`
        },
        (0, import_react43.createElement)(
          "div",
          { className: "bt-browser-grant-who" },
          (0, import_react43.createElement)(BotAvatar, { bot, size: 28 }),
          (0, import_react43.createElement)("span", null, bot.name)
        ),
        (0, import_react43.createElement)(
          "div",
          { className: "bt-browser-grant-meta" },
          (0, import_react43.createElement)("span", { className: "bt-browser-grant-site" }, grant.site === "*" ? t("All sites") : grant.site),
          (0, import_react43.createElement)("div", { className: "bt-browser-grant-kinds" }, grantKinds(grant).map((label) => (0, import_react43.createElement)("span", { key: label, className: "bt-chip" }, label))),
          (0, import_react43.createElement)("span", { className: "bt-set-hint" }, grantTime(grant))
        ),
        (0, import_react43.createElement)("button", {
          type: "button",
          className: "bt-soft bt-soft-sm",
          onClick: () => remove(bot, index),
          "aria-label": t("Remove grant")
        }, t("Remove grant"))
      ))
    ),
    (0, import_react43.createElement)(
      Section2,
      { title: t("Allow an action") },
      (0, import_react43.createElement)(
        "form",
        { className: "bt-browser-form", onSubmit: add },
        (0, import_react43.createElement)(
          Row4,
          { label: t("Bot") },
          (0, import_react43.createElement)(
            "select",
            { className: "bt-select", value: botId, onChange: (event) => setBotId(event.target.value), disabled: bots.length === 0 },
            bots.map((bot) => (0, import_react43.createElement)("option", { key: bot.id, value: bot.id }, bot.name))
          )
        ),
        (0, import_react43.createElement)(
          Row4,
          { label: t("Site") },
          (0, import_react43.createElement)("input", {
            className: "bt-input bt-browser-site",
            type: "text",
            value: site,
            placeholder: t("example.com — leave empty for all sites"),
            onChange: (event) => setSite(event.target.value)
          })
        ),
        (0, import_react43.createElement)(
          Row4,
          { label: t("Actions") },
          (0, import_react43.createElement)(
            "div",
            { className: "bt-browser-action-list" },
            ACTIONS.map(([kind, label]) => (0, import_react43.createElement)(
              "label",
              { key: kind, className: "bt-browser-action-choice" },
              (0, import_react43.createElement)("input", {
                type: "checkbox",
                checked: kinds.includes(kind),
                onChange: (event) => toggleKind(kind, event.target.checked)
              }),
              t(label)
            ))
          )
        ),
        (0, import_react43.createElement)(
          Row4,
          { label: t("Duration") },
          (0, import_react43.createElement)(
            "div",
            { className: "bt-browser-duration", role: "group", "aria-label": t("Duration") },
            DURATIONS.map(([key, label]) => (0, import_react43.createElement)("button", {
              key,
              type: "button",
              className: "bt-browser-duration-choice",
              "aria-pressed": duration === key,
              onClick: () => setDuration(key)
            }, t(label)))
          )
        ),
        (0, import_react43.createElement)(
          "div",
          { className: "bt-browser-form-foot" },
          (0, import_react43.createElement)("button", {
            type: "submit",
            className: "bt-soft bt-soft-sm",
            disabled: busy || !selectedBot || kinds.length === 0
          }, busy ? t("Saving…") : t("Add"))
        )
      )
    )
  );
}

