// src/client/api.js
var ROUTE = "api/bot";
var REFUSALS = /* @__PURE__ */ new Set(["bot/refused", "bot/invalid", "bot/read-only", "bot/not-found", "bot/browser-off"]);
var call = async (endpoint, payload, signal) => {
  let response;
  try {
    response = await fetch(ROUTE, {
      method: "POST",
      credentials: "same-origin",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ endpoint, payload: payload ?? null }),
      signal
    });
  } catch (error) {
    if (error?.name === "AbortError") throw error;
    noteClientError(endpoint, Object.assign(new Error(`network error: ${error?.message ?? error}`), { code: "NETWORK" }));
    throw markNoted(Object.assign(new Error(t("Could not reach DSH. Check that it is still running.")), { code: "NETWORK", cause: error }));
  }
  if (!response.ok) {
    const error = Object.assign(new Error(hostText(`HTTP ${response.status}`)), { code: `HTTP_${response.status}` });
    noteClientError(endpoint, error);
    throw error;
  }
  const result = await response.json();
  if (!result.ok) {
    const code = result.error?.code ?? "bot/error";
    const message = hostText(result.error?.message ?? "Request failed");
    const error = Object.assign(new Error(code === "bot/internal" ? `${message} ${t("Settings → Feedback has the details.")}` : message), { code });
    if (!REFUSALS.has(code)) {
      noteClientError(endpoint, Object.assign(new Error(result.error?.message ?? "Request failed"), { code }));
      markNoted(error);
    }
    throw error;
  }
  return result.value;
};

