import { parseCron, upcoming, CronError } from './src/cron.js';
import { describe } from './src/describe.js';

const $ = (id) => document.getElementById(id);
const EX = [['Every weekday morning', '30 9 * * 1-5'], ['Every 15 minutes', '*/15 * * * *'], ['Quarterly report', '0 6 1 */3 *'], ['Nightly backup', '15 2 * * *'], ['Friday evening', '0 17 * * fri']];
const FROM = new Date(2026, 10, 30, 8, 0, 0); // fixed start so the preview is repeatable
$('ex').innerHTML = EX.map((e, i) => `<option value="${i}">${e[0]}</option>`).join('');
const dur = (m) => (m >= 1440 ? Math.round(m / 1440) + ' d' : m >= 60 ? (m / 60).toFixed(m % 60 ? 1 : 0) + ' h' : m + ' min');
const fmt = (d) => d.toLocaleString('en-GB', { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false });

function update() {
  const v = $('expr').value; $('err').textContent = '';
  try {
    const c = parseCron(v);
    $('plain').textContent = describe(v);
    const runs = upcoming(c, FROM, 8);
    $('runs').innerHTML = runs.map((d, i) => `<li>${fmt(d)}<span>${i === 0 ? 'next' : '+' + dur(Math.round((d - runs[i - 1]) / 60000))}</span></li>`).join('');
    const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'], dow = [1, 2, 3, 4, 5, 6, 0];
    let h = '<b></b>' + [...Array(24).keys()].map((x) => `<b class="hh">${x % 3 ? '' : x}</b>`).join('');
    dow.forEach((d, r) => { h += `<b>${days[r]}</b>`; for (let x = 0; x < 24; x++) h += `<div class="c ${c.hour.has(x) && c.min.size && (c.domAny || !c.dowAny ? (c.dowAny ? true : c.dow.has(d)) : c.dow.has(d)) && (c.dowAny ? true : c.dow.has(d)) ? 'on' + (c.min.size > 20 ? ' d' : '') : ''}"></div>`; });
    $('grid').innerHTML = h;
  } catch (e) {
    if (!(e instanceof CronError)) throw e;
    $('err').textContent = e.message; $('plain').textContent = ''; $('runs').innerHTML = ''; $('grid').innerHTML = '';
  }
}
$('expr').addEventListener('input', update);
$('ex').onchange = (e) => { $('expr').value = EX[+e.target.value][1]; update(); };
$('theme').onclick = () => { const d = document.documentElement; d.dataset.theme = d.dataset.theme === 'dark' ? '' : 'dark'; };
$('expr').value = EX[0][1]; update(); window.__ready = true;
