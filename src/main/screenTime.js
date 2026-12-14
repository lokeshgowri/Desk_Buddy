// Screen-time tracking.
//
// Every few seconds: if you touched the mouse/keyboard recently (and the screen
// isn't locked) the elapsed time counts as screen time, for today, for the current
// hour and for the app in front. Time spent before you went idle is taken back, so
// walking away doesn't count. A continuous "stretch" of activity drives the break
// reminder; being away for the break length ends the stretch (and counts as a break).

const EventEmitter = require('events');
const { dateKey } = require('./util');

const MIN_STRETCH_FOR_BREAK = 15 * 60; // only stretches this long make "a break" count
const SAVE_EVERY_TICKS = 12;

class ScreenTimeTracker extends EventEmitter {
  constructor(store, watcher, powerMonitor) {
    super();
    this.store = store;
    this.watcher = watcher;
    this.power = powerMonitor;
    this.session = 0; // seconds in the current continuous stretch
    this.wasActive = false;
    this.locked = false;
    this.lockedAt = 0;
    this.recent = []; // recent contributions, so idle time can be taken back
    this.ticks = 0;
  }

  start(tickMs = 5000) {
    this.tickMs = tickMs;
    this.lastTick = Date.now();
    this.power.on('lock-screen', () => this._setLocked(true));
    this.power.on('unlock-screen', () => this._setLocked(false));
    this.power.on('suspend', () => this._setLocked(true));
    this.power.on('resume', () => this._setLocked(false));
    this.watcher.poll();
    this.timer = setInterval(() => this.tick(), tickMs);
  }

  stop() {
    clearInterval(this.timer);
  }

  get sessionSeconds() {
    return this.session;
  }

  _setLocked(locked) {
    if (locked && !this.locked) this.lockedAt = Date.now();
    this.locked = locked;
    if (!locked) {
      const awayFor = (Date.now() - this.lockedAt) / 1000;
      if (awayFor >= this.store.settings.breaks.lengthMinutes * 60) this._endStretch();
    }
  }

  tick() {
    const now = Date.now();
    const gap = (now - this.lastTick) / 1000;
    this.lastTick = now;
    this.watcher.poll();

    const { settings } = this.store;
    const idleLimit = Math.max(30, Number(settings.screenTime.idleSeconds) || 90);
    const breakSeconds = Math.max(1, Number(settings.breaks.lengthMinutes) || 5) * 60;

    // A big gap means the computer slept or the app was frozen: don't count it.
    if (gap > Math.max(60, (this.tickMs / 1000) * 6)) {
      if (gap >= breakSeconds) this._endStretch();
      this.wasActive = false;
      this.recent = [];
      return this._emitTick(false);
    }

    const idle = this.locked ? Infinity : this.power.getSystemIdleTime();
    const active = !this.locked && idle < idleLimit;

    if (active) {
      this._count(now, gap);
    } else {
      if (this.wasActive) this._takeBackIdle(now, idle);
      const awayFor = this.locked ? (now - this.lockedAt) / 1000 : idle;
      if (awayFor >= breakSeconds) this._endStretch();
    }
    this.wasActive = active;

    if (++this.ticks % SAVE_EVERY_TICKS === 0) this.store.save();
    return this._emitTick(active);
  }

  _count(now, seconds) {
    const date = new Date(now);
    const key = dateKey(date);
    const hour = date.getHours();
    const app = this.watcher.appName();
    const day = this.store.day(key);

    day.activeSeconds += seconds;
    day.hours[hour] += seconds;
    day.apps[app] = (day.apps[app] || 0) + seconds;
    this.session += seconds;
    day.longestStretch = Math.max(day.longestStretch, this.session);

    this.recent.push({ at: now, seconds, key, hour, app });
    const keepMs = (Number(this.store.settings.screenTime.idleSeconds) || 90) * 1000 + 30000;
    while (this.recent.length && this.recent[0].at < now - keepMs) this.recent.shift();
  }

  /** You stopped touching things `idle` seconds ago: un-count that time. */
  _takeBackIdle(now, idle) {
    if (!Number.isFinite(idle)) idle = (now - this.lockedAt) / 1000;
    const since = now - idle * 1000;
    for (const c of this.recent) {
      if (c.at <= since) continue;
      // Each contribution covers (at - seconds, at]; take back only the idle part.
      const back = Math.min(c.seconds, (c.at - since) / 1000);
      const day = this.store.day(c.key);
      day.activeSeconds = Math.max(0, day.activeSeconds - back);
      day.hours[c.hour] = Math.max(0, day.hours[c.hour] - back);
      day.apps[c.app] = Math.max(0, (day.apps[c.app] || 0) - back);
      this.session = Math.max(0, this.session - back);
    }
    this.recent = [];
  }

  _endStretch() {
    if (this.session <= 0) return;
    if (this.session >= MIN_STRETCH_FOR_BREAK) this.store.day().breaksTaken += 1;
    this.session = 0;
    this.store.save();
    this.emit('stretch-ended');
  }

  _emitTick(active) {
    const info = {
      active,
      sessionSeconds: this.session,
      todaySeconds: this.store.day().activeSeconds,
      app: this.watcher.appName(),
    };
    this.emit('tick', info);
    return info;
  }
}

module.exports = { ScreenTimeTracker };
