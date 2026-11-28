// src/client/learning-card-model.js
function proposalPlacement(proposal, turns) {
  const settled = proposal?.outcome !== void 0;
  if (!Number.isFinite(proposal?.at) || typeof turns?.values !== "function") return { kind: settled ? "none" : "dock" };
  const lastBy = (time) => {
    let found;
    for (const location2 of turns.values()) {
      const end = location2?.end?.time;
      if (location2?.status !== "closed" || !Number.isFinite(end) || end > time) continue;
      if (found === void 0 || end > found.end.time || end === found.end.time && location2.turn > found.turn) found = location2;
    }
    return found;
  };
  const turn = (lastBy(proposal.at) ?? lastBy(settled ? proposal.settledAt ?? proposal.at : Infinity))?.turn;
  if (turn === void 0) return { kind: settled ? "none" : "dock" };
  return { kind: "turn", turn };
}
function fileLines(text) {
  const body = String(text ?? "").replace(/\n+$/, "");
  return body === "" ? [] : body.split("\n");
}
function editLines(text) {
  return typeof text === "string" ? text.split(/\r?\n/) : [];
}
var DIFF_CELLS = 25e4;
function lineDiff(before, after) {
  const a = fileLines(before);
  const b = fileLines(after);
  let start = 0;
  while (start < a.length && start < b.length && a[start] === b[start]) start++;
  let tail = 0;
  while (tail < a.length - start && tail < b.length - start && a[a.length - 1 - tail] === b[b.length - 1 - tail]) tail++;
  const midA = a.slice(start, a.length - tail);
  const midB = b.slice(start, b.length - tail);
  const rows2 = b.slice(0, start).map((line, index) => ({ kind: "same", line, number: index + 1 }));
  const added = (j) => ({ kind: "added", line: midB[j], number: start + j + 1 });
  if (midA.length * midB.length > DIFF_CELLS) {
    rows2.push(...midA.map((line) => ({ kind: "removed", line })), ...midB.map((_, j) => added(j)));
  } else {
    const keep = Array.from({ length: midA.length + 1 }, () => new Array(midB.length + 1).fill(0));
    for (let i2 = midA.length - 1; i2 >= 0; i2--) {
      for (let j2 = midB.length - 1; j2 >= 0; j2--) {
        keep[i2][j2] = midA[i2] === midB[j2] ? keep[i2 + 1][j2 + 1] + 1 : Math.max(keep[i2 + 1][j2], keep[i2][j2 + 1]);
      }
    }
    let i = 0;
    let j = 0;
    while (i < midA.length || j < midB.length) {
      if (i < midA.length && j < midB.length && midA[i] === midB[j]) {
        rows2.push({ kind: "same", line: midB[j], number: start + j + 1 });
        i++;
        j++;
      } else if (i < midA.length && (j === midB.length || keep[i + 1][j] >= keep[i][j + 1])) {
        rows2.push({ kind: "removed", line: midA[i] });
        i++;
      } else {
        rows2.push(added(j));
        j++;
      }
    }
  }
  const offset = b.length - tail;
  rows2.push(...b.slice(offset).map((line, index) => ({ kind: "same", line, number: offset + index + 1 })));
  return rows2;
}

