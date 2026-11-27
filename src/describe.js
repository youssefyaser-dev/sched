import { parseCron } from './cron.js';
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTHS = ['', 'January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const two = (n) => String(n).padStart(2, '0');
const list = (xs) => (xs.length < 3 ? xs.join(' and ') : xs.slice(0, -1).join(', ') + ' and ' + xs.at(-1));

export function describe(expr) {
  const c = parseCron(expr), mins = [...c.min].sort((a, b) => a - b), hrs = [...c.hour].sort((a, b) => a - b);
  let when;
  if (mins.length === 60 && hrs.length === 24) when = 'Every minute';
  else if (hrs.length === 24 && mins.length === 1) when = mins[0] === 0 ? 'Every hour, on the hour' : `Every hour at minute ${mins[0]}`;
  else if (hrs.length === 24 && mins.length > 1 && mins.length < 60) { const st = mins[1] - mins[0]; when = mins.every((m, i) => m === mins[0] + i * st) && mins[0] === 0 ? `Every ${st} minutes` : `At minutes ${list(mins)} of every hour`; }
  else when = 'At ' + list(hrs.flatMap((h) => mins.map((m) => `${two(h)}:${two(m)}`)));
  const parts = [when];
  if (!c.domAny) parts.push('on day ' + list([...c.dom].sort((a, b) => a - b)) + ' of the month');
  if (!c.dowAny) parts.push('on ' + list([...c.dow].sort((a, b) => a - b).map((d) => DAYS[d])));
  if (c.mon.size < 12) parts.push('in ' + list([...c.mon].sort((a, b) => a - b).map((m) => MONTHS[m])));
  return parts.join(', ');
}
