// Persistence: one JSON file in the app's userData folder.
// Holds settings, special events, per-day stats and scheduler bookkeeping.

const fs = require('fs');
const path = require('path');
const { DEFAULT_SETTINGS, emptyDay, sanitizeSettings } = require('./defaults');
const { dateKey, deepMerge, addDays } = require('./util');

const KEEP_DAYS = 60;

class Store {
  constructor(dir, fileName = 'desk-buddy-data.json') {
    this.file = path.join(dir, fileName);
    this.data = this._load();
    this._saveTimer = null;
  }

  _load() {
    let raw = {};
    try {
      raw = JSON.parse(fs.readFileSync(this.file, 'utf8'));
    } catch {
      // First run, or an unreadable file: start fresh.
    }
    return {
      settings: sanitizeSettings(deepMerge(DEFAULT_SETTINGS, raw.settings || {})),
      events: Array.isArray(raw.events) ? raw.events : [],
      days: raw.days && typeof raw.days === 'object' ? raw.days : {},
      state: raw.state && typeof raw.state === 'object' ? raw.state : {},
    };
  }

  get settings() {
    return this.data.settings;
  }

  get events() {
    return this.data.events;
  }

  get state() {
    return this.data.state;
  }

  updateSettings(partial) {
    this.data.settings = sanitizeSettings(deepMerge(this.data.settings, partial));
    this.save();
    return this.data.settings;
  }

  /** Stats record for a day, created on demand. */
  day(key = dateKey()) {
    if (!this.data.days[key]) this.data.days[key] = emptyDay();
    const d = this.data.days[key];
    // Older files may miss newer fields.
    for (const [k, v] of Object.entries(emptyDay())) if (d[k] === undefined) d[k] = v;
    return d;
  }

  /** The last `n` days (oldest first), including days with no activity. */
  recentDays(n = 7) {
    const today = new Date();
    const out = [];
    for (let i = n - 1; i >= 0; i--) {
      const key = dateKey(addDays(today, -i));
      const d = this.data.days[key];
      out.push({ date: key, activeSeconds: d ? d.activeSeconds : 0, water: d ? d.water : 0 });
    }
    return out;
  }

  /** Debounced write; call freely. */
  save() {
    clearTimeout(this._saveTimer);
    this._saveTimer = setTimeout(() => this.flush(), 1500);
  }

  /** Write now (atomic: temp file + rename). */
  flush() {
    clearTimeout(this._saveTimer);
    this._prune();
    try {
      fs.mkdirSync(path.dirname(this.file), { recursive: true });
      const tmp = `${this.file}.tmp`;
      fs.writeFileSync(tmp, JSON.stringify(this.data, null, 2), 'utf8');
      fs.renameSync(tmp, this.file);
    } catch (err) {
      console.error('[store] could not save:', err.message);
    }
  }

  _prune() {
    const cutoff = dateKey(addDays(new Date(), -KEEP_DAYS));
    for (const key of Object.keys(this.data.days)) {
      if (key < cutoff) delete this.data.days[key];
    }
    const fired = this.data.state.firedEvents || {};
    const eventCutoff = dateKey(addDays(new Date(), -3));
    for (const key of Object.keys(fired)) {
      const date = key.split('@')[1]?.slice(0, 10);
      if (!date || date < eventCutoff) delete fired[key];
    }
  }
}

module.exports = { Store };
