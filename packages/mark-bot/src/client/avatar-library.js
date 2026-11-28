// src/client/avatar-library.js
var import_react24 = require("react");
var CHUNK = 20;
var PAGE = 24;
async function avatarImage(file) {
  if (!/^image\/(png|jpeg|webp|gif)$/.test(file.type)) throw new Error(t("Choose a PNG, JPEG, WebP, or GIF image"));
  if (file.size > 25 * 1024 * 1024) throw new Error(t("Choose an image smaller than 25 MB"));
  const bitmap = await createImageBitmap(file);
  const side = 160;
  const canvas = document.createElement("canvas");
  canvas.width = side;
  canvas.height = side;
  const context = canvas.getContext("2d");
  context.imageSmoothingQuality = "high";
  const crop = Math.min(bitmap.width, bitmap.height);
  context.drawImage(bitmap, (bitmap.width - crop) / 2, (bitmap.height - crop) / 2, crop, crop, 0, 0, side, side);
  bitmap.close?.();
  for (const quality of [0.9, 0.75, 0.6]) {
    const url = canvas.toDataURL("image/webp", quality);
    if (url.startsWith("data:image/webp") && url.length < 15e4) return url;
  }
  const png = canvas.toDataURL("image/png");
  if (png.length < 15e4) return png;
  throw new Error(t("That image is too large"));
}
async function importPhotos(photos, actions) {
  const imported = [];
  const duplicates = [];
  const failed = [];
  for (let index = 0; index < photos.length; index += CHUNK) {
    const chunk = photos.slice(index, index + CHUNK);
    try {
      const result = await actions.importAvatars(chunk);
      imported.push(...result?.imported ?? []);
      duplicates.push(...result?.duplicates ?? []);
      failed.push(...result?.failed ?? []);
    } catch (failure) {
      failed.push(...chunk.map((photo) => ({ name: photo.name, message: failure?.message ?? String(failure) })));
    }
  }
  return { imported, duplicates, failed };
}
async function loadLibrary(actions, { offset = 0, limit = PAGE } = {}) {
  const value = await actions.avatarLibrary({ offset, limit });
  const items = value?.items ?? [];
  return { items, total: value?.total ?? items.length, next: value?.next ?? offset + items.length };
}
function AvatarLibraryPanel({ actions, onPick }) {
  const [items, setItems] = (0, import_react24.useState)(null);
  const [total, setTotal] = (0, import_react24.useState)(0);
  const [offset, setOffset] = (0, import_react24.useState)(0);
  const [busy, setBusy] = (0, import_react24.useState)(false);
  const [error, setError] = (0, import_react24.useState)("");
  const [report, setReport] = (0, import_react24.useState)(null);
  const fileRef = (0, import_react24.useRef)(null);
  const load = (0, import_react24.useCallback)(async (from = 0, append = false) => {
    try {
      const page = await loadLibrary(actions, { offset: from });
      setItems((previous) => append ? [...previous ?? [], ...page.items] : page.items);
      setTotal(page.total);
      setOffset(page.next);
    } catch (failure) {
      setError(failure?.message ?? String(failure));
    }
  }, [actions]);
  (0, import_react24.useEffect)(() => {
    void load();
  }, [load]);
  const importFiles = async (files) => {
    if (files.length === 0) return;
    setBusy(true);
    setError("");
    setReport(null);
    const photos = [];
    const failed = [];
    for (const file of files) {
      try {
        photos.push({ name: file.name, image: await avatarImage(file) });
      } catch (failure) {
        failed.push({ name: file.name, message: failure?.message ?? String(failure) });
      }
    }
    const result = await importPhotos(photos, actions);
    setReport({ imported: result.imported, duplicates: result.duplicates, failed: [...failed, ...result.failed] });
    await load();
    setBusy(false);
  };
  const remove = async (entry) => {
    setBusy(true);
    setError("");
    try {
      await actions.deleteAvatar(entry.id);
      await load();
    } catch (failure) {
      setError(failure?.message ?? String(failure));
    } finally {
      setBusy(false);
    }
  };
  const shown = items?.length ?? 0;
  return (0, import_react24.createElement)(
    "div",
    { className: "bt-lib" },
    (0, import_react24.createElement)(
      "div",
      { className: "bt-lib-bar" },
      (0, import_react24.createElement)(
        "button",
        { type: "button", className: "bt-soft bt-soft-sm", disabled: busy, onClick: () => fileRef.current?.click() },
        busy ? t("Importing photos…") : t("Import photos")
      ),
      (0, import_react24.createElement)("input", {
        ref: fileRef,
        type: "file",
        accept: "image/png,image/jpeg,image/webp,image/gif",
        multiple: true,
        hidden: true,
        onChange: (event) => {
          const files = [...event.target.files ?? []];
          event.target.value = "";
          void importFiles(files);
        }
      })
    ),
    error ? (0, import_react24.createElement)("div", { className: "bt-error", role: "alert" }, error) : null,
    items === null ? (0, import_react24.createElement)("div", { className: "bt-note" }, t("Loading…")) : null,
    items?.length === 0 && !error ? (0, import_react24.createElement)("div", { className: "bt-note" }, t("No photos in the library yet.")) : null,
    items?.length ? (0, import_react24.createElement)("div", { className: "bt-lib-grid" }, items.map((entry) => (0, import_react24.createElement)(
      "div",
      { key: entry.id, className: "bt-lib-cell" },
      (0, import_react24.createElement)(
        "button",
        { type: "button", className: "bt-lib-pick", title: entry.name, "aria-label": t("Use this photo"), onClick: () => onPick(entry) },
        (0, import_react24.createElement)("img", { src: entry.image, alt: "" })
      ),
      (0, import_react24.createElement)(
        "button",
        { type: "button", className: "bt-lib-del", "aria-label": t("Remove photo from the library"), onClick: () => void remove(entry) },
        (0, import_react24.createElement)(TrashIcon)
      )
    ))) : null,
    shown < total ? (0, import_react24.createElement)(
      "div",
      { className: "bt-lib-more" },
      (0, import_react24.createElement)("button", { type: "button", className: "bt-soft bt-soft-sm", onClick: () => void load(offset, true) }, t("Show more photos")),
      (0, import_react24.createElement)("span", { className: "bt-note" }, t("Showing {shown} of {total} photos", { shown, total }))
    ) : null,
    report ? (0, import_react24.createElement)(
      "div",
      { className: "bt-lib-report" },
      report.imported.length ? (0, import_react24.createElement)("div", { className: "bt-note" }, report.imported.length === 1 ? t("1 photo imported") : t("{count} photos imported", { count: report.imported.length })) : null,
      report.duplicates.length ? (0, import_react24.createElement)("div", { className: "bt-note" }, report.duplicates.length === 1 ? t("1 photo was already in the library") : t("{count} photos were already in the library", { count: report.duplicates.length })) : null,
      report.failed.map((item, index) => (0, import_react24.createElement)(
        "div",
        { key: index, className: "bt-note bt-danger" },
        t("{name}: {reason}", { name: item.name || t("photo"), reason: hostText(item.message) })
      ))
    ) : null
  );
}
var AVATAR_LIBRARY_CSS = `
.bt-lib{display:flex;flex-direction:column;gap:8px;width:100%}
.bt-lib-bar{display:flex;align-items:center;gap:8px}
.bt-lib-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;max-height:210px;overflow-y:auto}
.bt-lib-cell{position:relative}
.bt-lib-pick{display:block;width:100%;aspect-ratio:1;padding:0;border:1px solid var(--bt-line);border-radius:12px;background:var(--bt-hover);cursor:pointer;overflow:hidden}
.bt-lib-pick:hover{background:var(--bt-active)}
.bt-lib-pick img{display:block;width:100%;height:100%;object-fit:cover}
.bt-lib-del{position:absolute;right:0;top:0;width:28px;height:28px;padding:0;border:1px solid var(--bt-line-2);border-radius:50%;background:var(--bt-main);color:var(--bt-ink-2);display:flex;align-items:center;justify-content:center;cursor:pointer}
.bt-lib-del:hover{color:var(--bt-ink)}
.bt-lib-del svg{width:14px;height:14px}
.bt-lib-pick:focus-visible,.bt-lib-del:focus-visible{outline:2px solid var(--bt-accent);outline-offset:-2px}
.bt-lib-more{display:flex;align-items:center;gap:8px}
.bt-lib-report{display:flex;flex-direction:column;gap:4px}
`;

