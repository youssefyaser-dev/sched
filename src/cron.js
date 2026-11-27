// Five field cron: minute hour day-of-month month day-of-week. Supports *, lists, ranges, steps, names.
const NAMES = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12, sun: 0, mon: 1, tue: 2, wed: 3, thu: 4, fri: 5, sat: 6 };
const FIELDS = [['minute', 0, 59], ['hour', 0, 23], ['day of month', 1, 31], ['month', 1, 12], ['day of week', 0, 7]];
export class CronError extends Error {}

function parseField(src, [name, lo, hi]) {
  const set = new Set();
  for (const part of src.split(',')) {
    const [range, stepRaw] = part.split('/');
    const step = stepRaw === undefined ? 1 : Number(stepRaw);
    if (!Number.isInteger(step) || step < 1) throw new CronError(`Bad step in ${name}: "${part}"`);
    const num = (t) => { const v = NAMES[t.toLowerCase()] ?? Number(t); if (!Number.isInteger(v) || t === '') throw new CronError(`Bad value in ${name}: "${t}"`); return v; };
    let a, b;
    if (range === '*') { a = lo; b = name === 'day of week' ? 6 : hi; }
    else if (range.includes('-')) { [a, b] = range.split('-').map(num); }
    else { a = num(range); b = stepRaw === undefined ? a : hi; }
    if (a < lo || b > hi || a > b) throw new CronError(`${name} must be between ${lo} and ${hi}: "${part}"`);
    for (let v = a; v <= b; v += step) set.add(name === 'day of week' && v === 7 ? 0 : v);
  }
  return set;
}

export function parseCron(expr) {
  const p = expr.trim().split(/\s+/);
  const alias = { '@hourly': '0 * * * *', '@daily': '0 0 * * *', '@weekly': '0 0 * * 0', '@monthly': '0 0 1 * *' }[p[0]];
  if (alias && p.length === 1) return parseCron(alias);
  if (p.length !== 5) throw new CronError('A cron expression needs 5 fields');
  const [min, hour, dom, mon, dow] = p.map((s, i) => parseField(s, FIELDS[i]));
  return { min, hour, dom, mon, dow, domAny: p[2] === '*', dowAny: p[4] === '*' };
}

function matchesDay(c, d) {
  const a = c.dom.has(d.getDate()), b = c.dow.has(d.getDay());
  if (c.domAny && c.dowAny) return true;
  if (c.domAny) return b; if (c.dowAny) return a;
  return a || b; // when both are restricted, either may match (standard cron)
}

// Next run strictly after `from` (a Date, local time). Returns null if none in 5 years.
export function nextRun(expr, from) {
  const c = typeof expr === 'string' ? parseCron(expr) : expr;
  const d = new Date(from.getTime()); d.setSeconds(0, 0); d.setMinutes(d.getMinutes() + 1);
  const limit = from.getFullYear() + 5;
  while (d.getFullYear() <= limit) {
    if (!c.mon.has(d.getMonth() + 1)) { d.setMonth(d.getMonth() + 1, 1); d.setHours(0, 0, 0, 0); continue; }
    if (!matchesDay(c, d)) { d.setDate(d.getDate() + 1); d.setHours(0, 0, 0, 0); continue; }
    if (!c.hour.has(d.getHours())) { d.setHours(d.getHours() + 1, 0, 0, 0); continue; }
    if (!c.min.has(d.getMinutes())) { d.setMinutes(d.getMinutes() + 1, 0, 0); continue; }
    return new Date(d.getTime());
  }
  return null;
}

export function upcoming(expr, from, n = 5) {
  const out = []; let t = from;
  while (out.length < n) { t = nextRun(expr, t); if (!t) break; out.push(t); }
  return out;
}
