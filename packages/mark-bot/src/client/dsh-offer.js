// src/client/dsh-offer.js
var APP_OFFER = /* @__PURE__ */ new Set(["available", "downloading", "verifying", "installing", "ready"]);
var bare = (value) => String(value ?? "").trim().replace(/^v/i, "").split("+")[0];
var sameVersion = (a, b) => bare(a) !== "" && bare(a) === bare(b);
function showsDshRow(dsh, app) {
  if (!dsh?.verified || !dsh.current || sameVersion(dsh.verified, dsh.current)) return false;
  if (dsh.kind === "npm") return true;
  return dsh.kind === "app" && APP_OFFER.has(app?.phase) && sameVersion(app.version, dsh.verified);
}

