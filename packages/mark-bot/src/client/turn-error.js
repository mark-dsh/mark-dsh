// src/client/turn-error.js
var import_react54 = require("react");
var OFFICIAL = "deepseek-official";
var ACCOUNT = "deepseek-account";
var TOP_UP_URL = "https://platform.deepseek.com/top_up";
var ACCOUNT_MODELS_WAIT_MS = 2e4;
var SIGNED_OUT = /* @__PURE__ */ new Set(["ACCOUNT_SIGN_IN_REQUIRED", "ACCOUNT_SIGNED_OUT", "ACCOUNT_TOKEN_INVALID"]);
var KEY_CODES = /* @__PURE__ */ new Set(["MISSING_CREDENTIAL", "INVALID_CREDENTIAL", "AUTH"]);
var CREDENTIAL_CODES = /* @__PURE__ */ new Set([...KEY_CODES, ...SIGNED_OUT]);
function failureText2(code, { name, provider, status }) {
  switch (code) {
    case "MISSING_CREDENTIAL":
      return t("{name}'s model has no API key yet.", { name });
    case "INVALID_CREDENTIAL":
      return t("This API key is not in the right format.");
    case "AUTH":
      return status === void 0 ? t("{provider} did not accept the current API key.", { provider }) : t("{provider} did not accept the current API key ({status}).", { provider, status });
    case "QUOTA":
      return status === void 0 ? t("{provider} is out of balance or quota.", { provider }) : t("{provider} is out of balance or quota ({status}).", { provider, status });
    case "ACCOUNT_QUOTA":
      return t("The DeepSeek account balance is too low.");
    case "ACCOUNT_SIGN_IN_REQUIRED":
    case "ACCOUNT_SIGNED_OUT":
    case "ACCOUNT_TOKEN_INVALID":
      return t("The DeepSeek account sign-in has expired.");
    case "TRANSPORT":
    case "TIMEOUT":
      return t("Could not reach the model service.");
    case "RATE_LIMIT":
      return t("Too many requests. Wait a moment, then try again.");
    case "SERVER":
      return t("The model service failed.");
    case "INTERRUPTED":
      return t("DeepSeek Harness stopped before this turn finished.");
    default:
      return knownFailure(code) ?? t("This turn failed.");
  }
}
function fixesFor(code, { canSignIn, official, topUp, onAccount = false }) {
  if (onAccount && KEY_CODES.has(code)) return [];
  if (SIGNED_OUT.has(code)) return canSignIn ? ["sign-in-again"] : ["model"];
  switch (code) {
    case "MISSING_CREDENTIAL":
      return ["key", canSignIn ? "sign-in" : null, "model"].filter(Boolean);
    case "INVALID_CREDENTIAL":
      return ["rekey", "model"];
    case "AUTH":
      return ["rekey", canSignIn ? "use-account" : null, "model"].filter(Boolean);
    case "QUOTA":
      return official ? ["top-up"] : [];
    case "ACCOUNT_QUOTA":
      return topUp ? ["top-up"] : [];
    default:
      return [];
  }
}
var retryShown = (code, blocked) => !CREDENTIAL_CODES.has(code) || blocked === void 0;
var FIX_LABELS = {
  key: () => t("Enter API key"),
  rekey: () => t("Enter the key again"),
  "sign-in": (signedIn) => signedIn ? t("Use the DeepSeek account") : t("Sign in with a DeepSeek account"),
  "use-account": () => t("Use a DeepSeek account instead"),
  "sign-in-again": () => t("Sign in again"),
  model: () => t("Pick another model"),
  "top-up": () => t("Top up ↗")
};
var NO_SUBSCRIBE2 = () => () => {
};
var NO_VIEW = () => null;
function useAccountView(actions) {
  const entry = actions.signInEntry?.() ?? null;
  const ops = (0, import_react54.useMemo)(() => entry?.inject?.() ?? {}, [entry]);
  const source = ops.hooks?.account;
  const read = source ? () => source.getSnapshot()?.view ?? null : NO_VIEW;
  return (0, import_react54.useSyncExternalStore)(source?.subscribe ?? NO_SUBSCRIBE2, read, read);
}
var topUpOf = (view) => {
  const url = view?.links?.topUpUrl;
  return typeof url === "string" && url.startsWith("https://") ? url : void 0;
};
function accountModel(roster) {
  const models = (roster.models ?? []).filter((model) => model.provider === ACCOUNT);
  return (models.find((model) => model.ref === roster.defaultModel) ?? models[0])?.ref;
}
var providerOf = (bot, roster) => {
  const ref = bot?.model ?? bot?.appliedModel;
  if (!ref) return void 0;
  return (roster.models ?? []).find((model) => model.ref === ref)?.provider ?? ref.split("/")[0];
};
var KNOWN_PROVIDERS = { "deepseek-official": "DeepSeek", "deepseek-account": "DeepSeek account" };
var providerName = (roster, provider) => provider === void 0 ? t("The model service") : (roster.models ?? []).find((model) => model.provider === provider)?.providerName ?? (KNOWN_PROVIDERS[provider] ? t(KNOWN_PROVIDERS[provider]) : provider);
function failureFacts(data, blocked) {
  const facts = [];
  if (data.code) facts.push(["Code", t("Code"), data.code]);
  if (blocked?.status !== void 0) facts.push(["HTTP status", t("HTTP status"), String(blocked.status)]);
  if (blocked?.requestId) facts.push(["Request ID", t("Request ID"), blocked.requestId]);
  if (data.code !== "AUTH" && data.message) facts.push(["Message", t("Provider message"), data.message]);
  return facts;
}
function TechnicalDetails({ facts }) {
  const [copied, setCopied] = (0, import_react54.useState)(false);
  if (facts.length === 0) return null;
  const copy2 = () => {
    const text = facts.map(([name, , value]) => `${name}: ${value}`).join("\n");
    void navigator.clipboard?.writeText(text).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1e3);
    }).catch(() => {
    });
  };
  return (0, import_react54.createElement)(
    "details",
    { className: "bt-fail-tech" },
    (0, import_react54.createElement)("summary", null, t("Technical details")),
    (0, import_react54.createElement)("dl", null, facts.map(([name, label, value]) => [(0, import_react54.createElement)("dt", { key: `${name}:t` }, label), (0, import_react54.createElement)("dd", { key: `${name}:d` }, value)])),
    (0, import_react54.createElement)("button", { type: "button", className: "bt-mini bt-fail-copy", onClick: copy2 }, copied ? (0, import_react54.createElement)(CheckIcon) : (0, import_react54.createElement)(CopyIcon), copied ? t("Copied") : t("Copy"))
  );
}
function FailureCell({ node, sessionId, useRoster, useTurnClock, actions }) {
  const roster = useRoster((value) => value);
  const data = node?.data ?? {};
  const bot = roster.byId?.[sessionId];
  const later = useTurnClock((state) => Object.keys(state[sessionId] ?? {}).some((turn) => Number(turn) > data.turn));
  const account = useAccountView(actions);
  const signedIn = account?.status === "credential-stored";
  const topUp = topUpOf(account);
  const [keying, setKeying] = (0, import_react54.useState)(false);
  const [retry, setRetry] = (0, import_react54.useState)("idle");
  const [error, setError] = (0, import_react54.useState)("");
  const [joining, setJoining] = (0, import_react54.useState)(null);
  const blocked = bot?.blocked?.code === data.code ? bot.blocked : void 0;
  const provider = blocked?.provider ?? providerOf(bot, roster);
  const text = failureText2(data.code, { name: bot?.name ?? t("This Bot"), provider: providerName(roster, provider), status: blocked?.status });
  const facts = failureFacts(data, blocked);
  const current = bot !== void 0 && currentPart(bot) === sessionId && !later;
  const moveToAccount = () => {
    const model = accountModel(roster);
    if (model === void 0) {
      actions.showDetails?.(sessionId);
      return;
    }
    if (model === bot.model) return;
    setError("");
    void Promise.resolve(actions.updateBot(bot.id, { model })).catch((failure) => setError(hostText(failure?.message ?? String(failure))));
  };
  const listed = accountModel(roster);
  (0, import_react54.useEffect)(() => {
    if (joining === null || !signedIn) return void 0;
    if (bot === void 0 || bot.model !== joining.from) {
      setJoining(null);
      return void 0;
    }
    if (listed !== void 0) {
      setJoining(null);
      moveToAccount();
      return void 0;
    }
    void actions.refreshModels?.();
    const timer = setTimeout(() => {
      setJoining(null);
      actions.showDetails?.(sessionId);
    }, ACCOUNT_MODELS_WAIT_MS);
    return () => clearTimeout(timer);
  }, [joining, signedIn, listed]);
  const settled = () => (0, import_react54.createElement)(
    "div",
    { className: "bt-fail", "data-settled": "", role: "status" },
    (0, import_react54.createElement)("div", { className: "bt-fail-head" }, (0, import_react54.createElement)("span", { className: "bt-fail-dot", "aria-hidden": true }), (0, import_react54.createElement)("span", { className: "bt-fail-text" }, text)),
    (0, import_react54.createElement)(TechnicalDetails, { facts })
  );
  if (!current) return settled();
  const official = provider === OFFICIAL;
  const canSignIn = typeof actions.signIn === "function" && actions.canSignIn?.() === true;
  const keyHere = typeof actions.setProviderKey === "function" && provider !== void 0;
  const keyElsewhere = official && actions.openHarnessOnboarding ? () => actions.openHarnessOnboarding(OFFICIAL) : manageModels(actions);
  const viaAccount = () => {
    if (signedIn) {
      moveToAccount();
      return;
    }
    setJoining({ from: bot.model });
    actions.signIn();
  };
  const runs = {
    key: keyHere ? () => setKeying((value) => !value) : keyElsewhere,
    rekey: keyHere ? () => setKeying((value) => !value) : keyElsewhere,
    "sign-in": viaAccount,
    "use-account": viaAccount,
    "sign-in-again": () => actions.signIn(),
    model: actions.showDetails ? () => actions.showDetails(sessionId) : void 0
  };
  const fixes = fixesFor(data.code, { canSignIn, official, topUp: topUp !== void 0, onAccount: provider === ACCOUNT }).filter((fix) => fix === "top-up" || runs[fix] !== void 0);
  const asked = isHiddenTurn(roster, sessionId, data.turn);
  const retrying = !asked && typeof actions.resume === "function" && retryShown(data.code, blocked);
  const retryFirst = retrying && (fixes.length === 0 || CREDENTIAL_CODES.has(data.code));
  const resume = () => {
    setRetry("busy");
    setError("");
    void Promise.resolve(actions.resume(bot.id)).then(() => setRetry("sent"), (failure) => {
      setRetry("idle");
      setError(hostText(failure?.message ?? String(failure)));
    });
  };
  const button = (fix, primary) => {
    const className = primary ? "bt-send bt-fail-go" : "bt-soft bt-soft-sm";
    if (fix === "top-up") {
      return (0, import_react54.createElement)("a", { key: fix, className: `${className} bt-fail-link`, href: data.code === "ACCOUNT_QUOTA" ? topUp : TOP_UP_URL, target: "_blank", rel: "noopener noreferrer" }, FIX_LABELS[fix]());
    }
    const toggles = keyHere && (fix === "key" || fix === "rekey");
    return (0, import_react54.createElement)("button", { key: fix, type: "button", className, "aria-expanded": toggles ? keying : void 0, onClick: () => runs[fix]() }, FIX_LABELS[fix](signedIn));
  };
  const retryButton = (primary) => (0, import_react54.createElement)("button", { key: "retry", type: "button", className: primary ? "bt-send bt-fail-go" : "bt-soft bt-soft-sm", disabled: retry !== "idle", onClick: resume }, retry === "idle" ? t("Retry") : t("Retrying…"));
  const row = retryFirst ? [retryButton(true), ...fixes.map((fix) => button(fix, false))] : [...fixes.map((fix, index) => button(fix, index === 0)), retrying ? retryButton(false) : null];
  if (!row.some(Boolean)) return settled();
  return (0, import_react54.createElement)(
    "div",
    { className: "bt-fail", role: "status" },
    (0, import_react54.createElement)("div", { className: "bt-fail-head" }, (0, import_react54.createElement)("span", { className: "bt-fail-dot", "aria-hidden": true }), (0, import_react54.createElement)("span", { className: "bt-fail-text" }, text)),
    (0, import_react54.createElement)("div", { className: "bt-fail-actions" }, row),
    keying && keyHere ? (0, import_react54.createElement)(ModelKeyCard, { model: { provider, providerName: providerName(roster, provider) }, actions, onSaved: () => setKeying(false) }) : null,
    error ? (0, import_react54.createElement)("div", { className: "bt-fail-error", role: "alert" }, error) : null,
    (0, import_react54.createElement)(TechnicalDetails, { facts })
  );
}
var TURN_ERROR_CSS = `
.bt-fail{display:flex;flex-direction:column;gap:10px;margin:4px 0 6px;width:max-content;max-width:min(550px,86%);padding:12px 14px;border-radius:16px;background:var(--bt-card);box-shadow:inset 0 0 0 1px var(--bt-line);box-sizing:border-box;color:var(--bt-ink);font-size:14px;line-height:20px}
.bt-fail[data-settled]{gap:4px;padding:2px 0;background:none;box-shadow:none;color:var(--bt-ink-2);font-size:13px;line-height:18px}
.bt-fail-head{display:flex;align-items:flex-start;gap:8px;min-width:0}
.bt-fail-dot{flex:none;width:7px;height:7px;margin-top:6.5px;border-radius:50%;background:var(--bt-danger)}
.bt-fail[data-settled] .bt-fail-dot{margin-top:5.5px}
.bt-fail-text{min-width:0;overflow-wrap:anywhere}
.bt-fail-actions{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-left:15px}
.bt-fail-actions .bt-fail-go{height:28px;padding:0 12px;font:inherit;font-size:12px}
.bt-fail-link{display:inline-flex;align-items:center;box-sizing:border-box;text-decoration:none}
.bt-fail:has(.bt-model-key){width:min(480px,86%)}
.bt-fail .bt-q.bt-model-key{margin:0 0 0 15px;width:auto;padding:0;background:none;box-shadow:none;border-radius:0;animation:none}
.bt-fail-error{margin-left:15px;font-size:12px;line-height:17px;color:var(--bt-danger);overflow-wrap:anywhere}
.bt-fail-tech{margin-left:15px;font-size:12px;line-height:17px;color:var(--bt-ink-2)}
.bt-fail-tech summary{width:max-content;cursor:pointer;color:var(--bt-ink-3)}
.bt-fail-tech summary:hover{color:var(--bt-ink-2)}
.bt-fail-tech dl{display:grid;grid-template-columns:auto minmax(0,1fr);gap:2px 10px;margin:6px 0}
.bt-fail-tech dt{color:var(--bt-ink-3)}
.bt-fail-tech dd{margin:0;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:11.5px;overflow-wrap:anywhere;white-space:pre-wrap;user-select:text}
.bt-fail-copy{display:inline-flex;align-items:center;gap:4px}
.bt-fail-copy svg{width:13px;height:13px}
`;

