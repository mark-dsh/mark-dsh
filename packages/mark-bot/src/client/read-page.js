// src/client/read-page.js
var READ_LIMITS = {
  chars: 4e5,
  nodes: 15e4,
  depth: 400,
  ms: 1500,
  items: 3e3,
  tableRows: 5e3,
  tableCols: 30,
  frameDepth: 3
};
function readPage(limits) {
  const started = performance.now();
  const SKIP = /* @__PURE__ */ new Set(["script", "style", "noscript", "template", "head", "title", "meta", "link", "svg", "object", "embed", "audio", "video", "source", "track", "map", "datalist", "option", "optgroup"]);
  const ITEM = 'a[href], button, input:not([type=hidden]), textarea, select, summary, [role=button], [role=link], [role=tab], [role=menuitem], [role=checkbox], [role=switch], [role=radio], [contenteditable=""], [contenteditable=true]';
  const ROLES = { a: "link", button: "button", select: "select", textarea: "textbox", summary: "button" };
  const INPUT_ROLES = { checkbox: "checkbox", radio: "radio", submit: "button", button: "button", reset: "button", image: "button", search: "searchbox", range: "slider", file: "button", color: "button" };
  const NO_VALUE_TYPES = /* @__PURE__ */ new Set(["checkbox", "radio", "submit", "button", "reset", "image", "file", "color"]);
  const SECRET_HINT = /(^|[-_\s])(cvv|cvc|csc|cc-?(num|number|csc|exp)|card-?(num|number)|otp|one-?time-?code|pin)([-_\s]|$)/i;
  const BLOCK_DISPLAY = /^(block|flex|grid|list-item|table|flow-root|table-caption|table-row-group|table-header-group|table-footer-group|table-row|-webkit-box)$/;
  const INLINE_BLOCK = /^(inline-block|inline-flex|inline-grid|inline-table|table-cell|-webkit-inline-box)$/;
  const SEMANTIC = /^(ul|ol|table|pre|blockquote|h[1-6]|code|details)$/;
  const items = [];
  const stash = [];
  const stats = { nodes: 0, frames: 0 };
  let chars = 0;
  let stop = "";
  const collapse = (value) => String(value || "").replace(/\s+/g, " ").trim();
  const isSecret = (el) => {
    if (el.localName !== "input" && el.localName !== "textarea") return false;
    const auto = String(el.getAttribute("autocomplete") || "").toLowerCase();
    return el.type === "password" || /(^|\s)(cc-|one-time-code)/.test(auto) || SECRET_HINT.test(`${el.getAttribute("name") || ""} ${el.id || ""}`);
  };
  const keep = (text2, end = "") => {
    if (text2 === "") return "";
    stash.push(text2);
    return `

${stash.length - 1}${end}

`;
  };
  const expand = (text2) => text2.replace(/\u0001(\d+)[\u0002\u0003]/g, (_, index) => expand(stash[Number(index)]));
  const flow = (text2) => text2.split("\n").map((line) => line.replace(/[ \t\f\v\u00a0\u2028\u2029]+/g, " ").trim().replace(/^· /, "")).join("\n").replace(/\n{3,}/g, "\n\n").replace(/\u0003\n\n(?=\u0001\d+\u0003)/g, "\n").trim();
  const block = (text2) => expand(flow(text2));
  const oneLine = (text2) => block(text2).replace(/\s*\n+\s*/g, " ").trim();
  const styleOf = (el) => (el.ownerDocument.defaultView || window).getComputedStyle(el);
  const childrenOf = (el) => {
    if (el.shadowRoot) return el.shadowRoot.childNodes;
    if (el.localName === "slot" && typeof el.assignedNodes === "function") {
      const assigned = el.assignedNodes();
      if (assigned.length > 0) return assigned;
    }
    return el.childNodes;
  };
  const over = () => {
    if (stop) return true;
    if (chars > limits.chars) stop = `the text passed ${limits.chars} characters`;
    else if (stats.nodes > limits.nodes) stop = `the page has more than ${limits.nodes} nodes`;
    else if (stats.nodes % 512 === 0 && performance.now() - started > limits.ms) stop = `reading took longer than ${limits.ms} ms`;
    return stop !== "";
  };
  const roleOf = (el) => el.getAttribute("role") || ROLES[el.localName] || (el.localName === "input" ? INPUT_ROLES[el.type] || "textbox" : el.isContentEditable ? "textbox" : el.localName);
  const sized = (el) => {
    const box = el.getBoundingClientRect();
    return box.width > 0 && box.height > 0;
  };
  const itemFor = (el, style) => {
    if (items.length >= limits.items || style.visibility !== "visible" || !el.matches(ITEM) || !sized(el)) return null;
    const item = { role: roleOf(el) };
    const secret = isSecret(el);
    if (el.href) item.href = String(el.href);
    if ((el.localName === "input" || el.localName === "textarea") && !secret && !NO_VALUE_TYPES.has(el.type) && el.value) item.value = String(el.value).slice(0, 120);
    if (el.localName === "select" && el.selectedOptions?.length) item.value = collapse([...el.selectedOptions].map((option) => option.label || option.text).join(", ")).slice(0, 120);
    if (el.checked) item.checked = true;
    if (el.disabled) item.disabled = true;
    items.push(item);
    return { item, number: items.length, secret };
  };
  const nameOf2 = (el, text2, secret) => collapse(
    el.getAttribute("aria-label") || text2 || (el.localName === "input" && !secret && NO_VALUE_TYPES.has(el.type) ? el.value : "") || el.getAttribute("placeholder") || el.title || el.getAttribute("alt") || el.querySelector?.("img[alt]")?.alt || el.getAttribute("name") || ""
  ).slice(0, 80);
  const fenced = (code, lang) => {
    const longest = Math.max(2, ...(code.match(/`{3,}/g) || []).map((run2) => run2.length));
    const fence = "`".repeat(longest + 1);
    return `${fence}${lang}
${code.replace(/\n+$/, "")}
${fence}`;
  };
  const langOf = (el) => {
    const names = `${el.className || ""} ${el.querySelector?.("code")?.className || ""}`;
    return /(?:^|\s)(?:lang|language)-([\w+#.-]+)/.exec(names)?.[1] || "";
  };
  const list = (el, ctx) => {
    const ordered = el.localName === "ol";
    let number = ordered ? Number(el.getAttribute("start") || 1) || 1 : 1;
    const lines = [];
    for (const child of childrenOf(el)) {
      if (over()) break;
      if (child.nodeType !== 1 || child.localName !== "li") {
        const loose = block(render(child, ctx));
        if (loose) lines.push(loose);
        continue;
      }
      const style = styleOf(child);
      if (style.display === "none") continue;
      let body2 = block(children(child, { ...ctx, depth: ctx.depth + 1, shown: style.visibility === "visible" }));
      if (!body2.includes("```")) body2 = body2.replace(/\n{2,}/g, "\n");
      const marker = ordered ? `${number++}. ` : "- ";
      if (body2 === "") continue;
      const pad2 = " ".repeat(marker.length);
      lines.push(body2.split("\n").map((line, index) => (index === 0 ? marker : line ? pad2 : "") + line).join("\n"));
    }
    return keep(lines.join("\n"));
  };
  const cellText3 = (cell, ctx) => block(children(cell, ctx)).replace(/\n+/g, " <br> ").replace(/\|/g, "\\|");
  const layoutTable = (table, rows2) => {
    const role = table.getAttribute("role");
    if (role === "presentation" || role === "none") return true;
    if (table.querySelector("table")) return true;
    return !rows2.some((row) => row.cells.length > 1);
  };
  const tableMarkdown = (table, ctx) => {
    const rows2 = [...table.rows].filter((row) => styleOf(row).display !== "none");
    const caption = table.caption ? oneLine(children(table.caption, ctx)) : "";
    if (layoutTable(table, rows2)) {
      return rows2.map((row) => [...row.cells].map((cell) => `

${children(cell, ctx)}

`).join("")).join("");
    }
    const grid = [];
    const carry = [];
    let width = 0;
    for (const row of rows2.slice(0, limits.tableRows + 1)) {
      if (over()) break;
      const line = [];
      let column = 0;
      const place = () => {
        while (carry[column]?.left > 0) {
          line[column] = carry[column].text;
          carry[column].left -= 1;
          column += 1;
        }
      };
      for (const cell of row.cells) {
        place();
        if (styleOf(cell).display === "none") continue;
        const text2 = cellText3(cell, ctx);
        const span = Math.max(1, Math.min(limits.tableCols, Number(cell.colSpan) || 1));
        const down = Math.max(1, Math.min(limits.tableRows, Number(cell.rowSpan) || 1));
        for (let offset = 0; offset < span; offset += 1) {
          line[column] = offset === 0 ? text2 : "";
          if (down > 1) carry[column] = { text: offset === 0 ? text2 : "", left: down - 1 };
          column += 1;
        }
      }
      place();
      width = Math.max(width, line.length);
      grid.push(line);
    }
    width = Math.min(width, limits.tableCols);
    if (grid.length === 0 || width === 0) return caption ? `

${caption}

` : "";
    const format = (cells) => `| ${Array.from({ length: width }, (_, index) => cells[index] ?? "").join(" | ")} |`;
    const out = [format(grid[0]), `|${" --- |".repeat(width)}`, ...grid.slice(1).map(format)];
    if (rows2.length > limits.tableRows + 1) out.push(`… (table cut: ${rows2.length - limits.tableRows - 1} more rows)`);
    return `${caption ? `

Table: ${caption}` : ""}${keep(out.join("\n"))}`;
  };
  const frame = (el, ctx) => {
    let doc = null;
    try {
      doc = el.contentDocument;
    } catch {
      doc = null;
    }
    const address = (() => {
      try {
        return doc?.location?.href || el.src || el.getAttribute("src") || "about:blank";
      } catch {
        return el.src || "about:blank";
      }
    })();
    if (!doc) return `

[iframe (cross-origin, not readable): ${address}]

`;
    if (ctx.frames >= limits.frameDepth) return `

[iframe (nested too deep, not read): ${address}]

`;
    stats.frames += 1;
    const title = collapse(el.title || doc.title);
    const body2 = doc.body ? block(children(doc.body, { ...ctx, frames: ctx.frames + 1, depth: ctx.depth + 1, shown: true, pre: false })) : "";
    return keep(`[iframe: ${title ? `${title} (${address})` : address}]
${body2 || "(no text)"}
[iframe end]`);
  };
  function children(el, ctx) {
    let out = "";
    for (const child of childrenOf(el)) {
      if (over()) break;
      out += render(child, ctx);
    }
    return out;
  }
  function render(node, ctx) {
    stats.nodes += 1;
    if (node.nodeType === 3) {
      if (!ctx.shown) return "";
      const data = node.data.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "");
      const text2 = ctx.pre ? data : data.replace(/[\t\n\r ]+/g, " ");
      chars += text2.length;
      return text2;
    }
    if (node.nodeType !== 1) return "";
    const el = node;
    const tag = el.localName;
    if (SKIP.has(tag) || ctx.depth > limits.depth || over()) return "";
    const style = styleOf(el);
    const display = style.display;
    if (display === "none" || style.contentVisibility === "hidden") return "";
    const shown = style.visibility === "visible";
    const keepsSpace = String(style.whiteSpace || "").startsWith("pre") || style.whiteSpace === "break-spaces";
    const next = { ...ctx, depth: ctx.depth + 1, shown };
    if (display === "contents" && !SEMANTIC.test(tag) && !el.matches(ITEM)) return children(el, next);
    if (style.overflowX !== "visible" || style.overflowY !== "visible") {
      const box = el.getBoundingClientRect();
      if (box.width === 0 || box.height === 0) return "";
    }
    if (tag === "br") return "\n";
    if (tag === "hr") return "\n\n---\n\n";
    if (tag === "img") {
      const alt = collapse(el.getAttribute("alt"));
      return shown && alt ? `[image: ${alt}]` : "";
    }
    if (tag === "canvas") {
      const box = el.getBoundingClientRect();
      return box.width >= 200 && box.height >= 100 ? "\n\n[canvas: drawn content, not readable]\n\n" : "";
    }
    if (tag === "iframe" || tag === "frame") {
      const box = el.getBoundingClientRect();
      return tag === "iframe" && (box.width < 2 || box.height < 2) ? "" : frame(el, next);
    }
    const found = itemFor(el, style);
    const mark2 = found ? `[#${found.number}]` : "";
    if (tag === "input" || tag === "textarea" || tag === "select") {
      if (found) found.item.name = nameOf2(el, tag === "select" ? "" : el.labels?.[0] ? collapse(el.labels[0].textContent) : "", found.secret);
      return mark2 ? ` ${mark2} ` : "";
    }
    let body2;
    if (tag === "pre") {
      const code = shown ? String(el.innerText || el.textContent || "") : "";
      chars += code.length;
      body2 = code.trim() ? keep(fenced(code, langOf(el))) : "";
    } else if (tag === "table") {
      body2 = tableMarkdown(el, next);
    } else if (tag === "ul" || tag === "ol") {
      body2 = list(el, next);
    } else if (tag === "details" && !el.open) {
      const summary = [...el.children].find((child) => child.localName === "summary");
      body2 = summary ? render(summary, next) : "";
    } else {
      body2 = children(el, { ...next, pre: keepsSpace });
    }
    if (found) found.item.name = nameOf2(el, oneLine(body2), found.secret);
    const level = /^h([1-6])$/.exec(tag)?.[1] || (el.getAttribute("role") === "heading" ? el.getAttribute("aria-level") || "2" : "");
    if (level) {
      const title = oneLine(body2);
      return title ? `

${"#".repeat(Math.min(6, Number(level) || 2))} ${title}${mark2}

` : mark2;
    }
    if (tag === "code" && !ctx.pre) {
      const code = oneLine(body2);
      if (!code) return mark2;
      const ticks = code.includes("`") ? "``" : "`";
      return `${ticks}${code}${ticks}${mark2}`;
    }
    if (tag === "blockquote") {
      const quoted2 = block(body2);
      return quoted2 ? keep(quoted2.split("\n").map((line) => line ? `> ${line}` : ">").join("\n")) : "";
    }
    const end = body2.trimEnd().length;
    const marked = mark2 ? `${body2.slice(0, end)}${mark2}${body2.slice(end)}` : body2;
    if (ctx.pre && !BLOCK_DISPLAY.test(display)) return marked;
    if (keepsSpace && BLOCK_DISPLAY.test(display) && tag !== "pre") {
      return keep(expand(marked).replace(/[ \t]+$/gm, "").replace(/\n{3,}/g, "\n\n").replace(/^\n+|\s+$/g, ""), "");
    }
    if (BLOCK_DISPLAY.test(display)) return `

${marked}

`;
    if (INLINE_BLOCK.test(display)) return ` ${marked} `;
    if (tag === "li") return ` · ${marked}`;
    return marked;
  }
  const body = document.body;
  let text = "";
  if (body) {
    text = block(render(body, { depth: 0, frames: 0, shown: true, pre: false })).replace(/\u00a0/g, " ");
  }
  if (text.length > limits.chars) {
    text = text.slice(0, limits.chars);
    stop ||= `the text passed ${limits.chars} characters`;
  }
  const page = {
    url: location.href,
    title: document.title,
    lang: document.documentElement.lang || "",
    description: document.querySelector('meta[name="description"]')?.content || "",
    selection: String(getSelection() || "").slice(0, 4e3),
    format: "markdown",
    text,
    items,
    stats: { ...stats, ms: Math.round(performance.now() - started) }
  };
  if (stop) page.truncated = stop;
  return page;
}
var readPageScript = (limits = READ_LIMITS) => `(${readPage})(${JSON.stringify(limits)})`;
var READ_PAGE_SCRIPT = readPageScript();

