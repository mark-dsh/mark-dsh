// src/client/usage-data.js
var HOUR = 0;
var OWNER = 1;
var MODEL = 2;
var KIND = 3;
var HOUR_MS = 36e5;
var DAY_MS = 864e5;
var RANGES = [
  { id: "24h", unit: "hour", count: 24, stride: 6 },
  { id: "7d", unit: "day", count: 7, stride: 1 },
  { id: "30d", unit: "day", count: 30, stride: 5 },
  { id: "12w", unit: "week", count: 12, stride: 2 },
  { id: "12m", unit: "month", count: 12, stride: 1 }
];
var hourMs = (key) => Date.UTC(Number(key.slice(0, 4)), Number(key.slice(5, 7)) - 1, Number(key.slice(8, 10)), Number(key.slice(11, 13)) || 0);
var dayKey = (ms) => new Date(ms).toISOString().slice(0, 10);
var hourKey = (ms) => new Date(ms).toISOString().slice(0, 13).replace("T", " ");
var mondayOf = (ms) => ms - (new Date(ms).getUTCDay() + 6) % 7 * DAY_MS;
function spanRange(from, to) {
  if (to < from) [from, to] = [to, from];
  const days = Math.round((hourMs(to) - hourMs(from)) / DAY_MS) + 1;
  const unit = days <= 2 ? "hour" : days <= 62 ? "day" : days <= 182 ? "week" : "month";
  const range = { id: "custom", unit, from, to, days };
  const count = spanBuckets(range).length;
  const stride = unit === "hour" ? 6 : [1, 2, 3, 5, 7, 10, 14].find((step) => count / step <= 12) ?? Math.ceil(count / 12);
  return { ...range, count, stride };
}
function spanBuckets(range) {
  const first = hourMs(range.from);
  const end = hourMs(range.to) + DAY_MS;
  const buckets = [];
  if (range.unit === "hour" || range.unit === "day") {
    const step = range.unit === "hour" ? HOUR_MS : DAY_MS;
    for (let start = first; start < end; start += step) buckets.push({ start, end: start + step, key: range.unit === "hour" ? hourKey(start) : dayKey(start) });
  } else if (range.unit === "week") {
    for (let monday = mondayOf(first); monday < end; monday += 7 * DAY_MS) {
      buckets.push({ start: Math.max(monday, first), end: Math.min(monday + 7 * DAY_MS, end), key: dayKey(monday) });
    }
  } else {
    const year = new Date(first).getUTCFullYear();
    for (let month = new Date(first).getUTCMonth(); Date.UTC(year, month, 1) < end; month += 1) {
      const start = Date.UTC(year, month, 1);
      buckets.push({ start: Math.max(start, first), end: Math.min(Date.UTC(year, month + 1, 1), end), key: dayKey(start).slice(0, 7) });
    }
  }
  return buckets;
}
function spanOf(range, now) {
  if (range.from) {
    return { buckets: spanBuckets(range), from: `${range.from} 00`, to: `${range.to} 23`, before: hourKey(hourMs(range.from) - range.days * DAY_MS) };
  }
  const buckets = bucketsOf(range, now);
  return { buckets: buckets.slice(range.count), from: hourKey(buckets[range.count].start), to: now, before: hourKey(buckets[0].start) };
}
function bucketsOf(range, now) {
  const end = hourMs(now);
  const today = end - end % DAY_MS;
  const buckets = [];
  for (let back = range.count * 2 - 1; back >= 0; back -= 1) {
    let start;
    if (range.unit === "hour") start = end - back * HOUR_MS;
    else if (range.unit === "day") start = today - back * DAY_MS;
    else if (range.unit === "week") start = mondayOf(today) - back * 7 * DAY_MS;
    else start = Date.UTC(new Date(end).getUTCFullYear(), new Date(end).getUTCMonth() - back, 1);
    buckets.push({ start, key: range.unit === "hour" ? hourKey(start) : range.unit === "month" ? dayKey(start).slice(0, 7) : dayKey(start) });
  }
  return buckets;
}
var tokensOf = (row) => row[4] + row[5] + row[6] + row[7];
var blank2 = () => ({ input: 0, cacheRead: 0, output: 0, calls: 0, total: 0 });
function addRow(sum, row) {
  sum.input += row[4] + row[6];
  sum.cacheRead += row[5];
  sum.output += row[7];
  sum.calls += row[8];
  sum.total += tokensOf(row);
  return sum;
}
function addTo(map, key, row) {
  map.set(key, addRow(map.get(key) ?? blank2(), row));
}
function summarize(view, range, keep = () => true, seriesOf = () => "all") {
  const { buckets, from, to, before } = spanOf(range, view.now);
  const index = new Map(buckets.map((bucket, at) => [bucket.key, at]));
  const weeks = /* @__PURE__ */ new Map();
  const keyOf = (hour) => {
    if (range.unit === "hour") return hour;
    if (range.unit === "day") return hour.slice(0, 10);
    if (range.unit === "month") return hour.slice(0, 7);
    const day = hour.slice(0, 10);
    let week = weeks.get(day);
    if (week === void 0) weeks.set(day, week = dayKey(mondayOf(hourMs(day))));
    return week;
  };
  const current = buckets.map((bucket) => ({ ...bucket, sum: blank2(), stacks: /* @__PURE__ */ new Map() }));
  const result = { buckets: current, total: blank2(), previous: 0, owners: /* @__PURE__ */ new Map(), models: /* @__PURE__ */ new Map(), kinds: /* @__PURE__ */ new Map() };
  for (const row of view.rows) {
    const hour = row[HOUR];
    if (hour < before || hour > to || !keep(row)) continue;
    if (hour < from) {
      result.previous += tokensOf(row);
      continue;
    }
    const at = index.get(keyOf(hour));
    if (at === void 0) continue;
    const bucket = current[at];
    addRow(bucket.sum, row);
    addRow(result.total, row);
    const series = seriesOf(row);
    bucket.stacks.set(series, (bucket.stacks.get(series) ?? 0) + tokensOf(row));
    addTo(result.owners, row[OWNER], row);
    addTo(result.models, row[MODEL], row);
    addTo(result.kinds, row[KIND], row);
  }
  return result;
}
function trimmed(value) {
  const text = value >= 100 ? value.toFixed(0) : value >= 10 ? value.toFixed(1) : value.toFixed(2);
  return text.includes(".") ? text.replace(/\.?0+$/, "") : text;
}
function compact(count) {
  for (const [size, unit] of [[1e9, "B"], [1e6, "M"], [1e3, "K"]]) {
    if (count >= size * 0.9995) return `${trimmed(count / size)}${unit}`;
  }
  return String(Math.round(count));
}
function percent2(part, whole) {
  if (!(whole > 0) || !(part > 0)) return "0";
  const value = part / whole * 100;
  return value < 1 ? "<1" : String(Math.round(value));
}

