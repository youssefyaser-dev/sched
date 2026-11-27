import { nextRun, parseCron } from './cron.js';

// Runs registered jobs by cron schedule. The clock and timer are injected so it can be tested without waiting.
export class Scheduler {
  constructor({ now = () => new Date() } = {}) { this.now = now; this.jobs = new Map(); this.history = []; }
  add(name, expr, fn) {
    if (this.jobs.has(name)) throw new Error(`Job "${name}" already exists`);
    const cron = parseCron(expr);
    this.jobs.set(name, { name, expr, cron, fn, next: nextRun(cron, this.now()), runs: 0, paused: false });
  }
  remove(name) { return this.jobs.delete(name); }
  pause(name, v = true) { this.jobs.get(name).paused = v; }
  // Run everything that is due at the current time. Returns the names that ran.
  async tick() {
    const t = this.now(), ran = [];
    for (const j of this.jobs.values()) {
      if (!j.next || j.next > t) continue;
      const due = j.next; j.next = nextRun(j.cron, t);
      if (j.paused) continue;
      try { await j.fn(due); this.history.push({ name: j.name, at: due, ok: true }); } catch (e) { this.history.push({ name: j.name, at: due, ok: false, error: e.message }); }
      j.runs++; ran.push(j.name);
    }
    return ran;
  }
  list() { return [...this.jobs.values()].map(({ name, expr, next, runs, paused }) => ({ name, expr, next, runs, paused })).sort((a, b) => (a.next ?? 0) - (b.next ?? 0)); }
}
