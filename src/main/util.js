// Small, dependency-free helpers shared by the main-process modules.

const pad = (n) => String(n).padStart(2, '0');

/** Local-time date key, e.g. "2026-12-14". */
function dateKey(d = new Date()) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** Parse "YYYY-MM-DD" as a local date (midnight). */
function parseDateKey(key) {
  const [y, m, d] = String(key).split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

/** "13:30" -> 810 */
function hhmmToMinutes(value) {
  const [h, m] = String(value || '0:0').split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}

function minutesOfDay(d = new Date()) {
  return d.getHours() * 60 + d.getMinutes();
}

/** True when `d` falls inside [start, end); handles windows that cross midnight. */
function isWithinHours(start, end, d = new Date()) {
  const s = hhmmToMinutes(start);
  const e = hhmmToMinutes(end);
  const now = minutesOfDay(d);
  if (s === e) return true;
  return s < e ? now >= s && now < e : now >= s || now < e;
}

function addDays(d, n) {
  const copy = new Date(d);
  copy.setDate(copy.getDate() + n);
  return copy;
}

function isPlainObject(v) {
  return v !== null && typeof v === 'object' && !Array.isArray(v);
}

/** Recursively merge `over` onto a copy of `base`. Arrays and primitives replace. */
function deepMerge(base, over) {
  const out = Array.isArray(base) ? [...base] : { ...base };
  if (!isPlainObject(over)) return out;
  for (const [k, v] of Object.entries(over)) {
    out[k] = isPlainObject(v) && isPlainObject(base[k]) ? deepMerge(base[k], v) : v;
  }
  return out;
}

function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

function pick(list) {
  return list[Math.floor(Math.random() * list.length)];
}

function formatDuration(seconds) {
  const mins = Math.round(seconds / 60);
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (h === 0) return `${m}m`;
  return m === 0 ? `${h}h` : `${h}h ${m}m`;
}

module.exports = {
  pad,
  dateKey,
  parseDateKey,
  hhmmToMinutes,
  minutesOfDay,
  isWithinHours,
  addDays,
  deepMerge,
  uid,
  pick,
  formatDuration,
};
