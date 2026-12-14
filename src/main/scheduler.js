// Decides when the buddy should pop up.
//
// Runs on every screen-time tick, and only nudges you while you're actually at
// the computer. Routine nudges (water, break, lunch, screen-time limit) respect
// active hours and the pause switch; special events fire on their day, even if you
// turn the computer on after the event's time.

const EventEmitter = require('events');
const { buildReminder } = require('./messages');
const { occursOn } = require('./events');
const { dateKey, addDays, hhmmToMinutes, minutesOfDay, isWithinHours } = require('./util');

const STARTUP_GRACE_MS = 60 * 1000; // no routine nudges in the first minute
const MIN_GAP_MS = 2 * 60 * 1000; // at most one routine nudge per two minutes
const LUNCH_WINDOW_MIN = 150; // after this long past lunch time, skip today's reminder
const BREAK_IGNORED_MIN = 20; // ignored break reminder: ask again after this long

class Scheduler extends EventEmitter {
  constructor(store, tracker) {
    super();
    this.store = store;
    this.tracker = tracker;
    this.startedAt = Date.now();
    this.lastRoutineAt = 0;
    this.breakNextAt = null; // stretch seconds at which to nudge; null = use settings
    this.lastTick = { active: false, sessionSeconds: 0 };
  }

  start() {
    const st = this.store.state;
    st.snoozeUntil = st.snoozeUntil || {};
    st.firedEvents = st.firedEvents || {};
    // Start the water clock fresh each launch so you aren't greeted by a reminder.
    st.lastWaterAt = Date.now();

    this.tracker.on('tick', (info) => {
      this.lastTick = info;
      this.check(info);
    });
    this.tracker.on('stretch-ended', () => {
      this.breakNextAt = null;
      this.emit('changed');
    });
  }

  // ---- pause -------------------------------------------------------------

  get pausedUntil() {
    const until = this.store.state.pausedUntil || 0;
    return until > Date.now() ? until : 0;
  }

  pause(minutes) {
    this.store.state.pausedUntil = Date.now() + minutes * 60000;
    this.store.save();
    this.emit('changed');
  }

  pauseUntilTomorrow() {
    const t = addDays(new Date(), 1);
    t.setHours(0, 0, 0, 0);
    this.store.state.pausedUntil = t.getTime();
    this.store.save();
    this.emit('changed');
  }

  resume() {
    this.store.state.pausedUntil = 0;
    this.store.save();
    this.emit('changed');
  }

  // ---- the check that runs every tick -------------------------------------

  check(info) {
    if (!info.active || this.pausedUntil) return;
    const now = new Date();

    this._checkEvents(now);

    const s = this.store.settings;
    if (Date.now() - this.startedAt < STARTUP_GRACE_MS) return;
    if (Date.now() - this.lastRoutineAt < MIN_GAP_MS) return;
    if (!isWithinHours(s.activeHours.start, s.activeHours.end, now)) return;

    // One routine nudge per check, most time-sensitive first.
    this._checkLunch(now) || this._checkBreak(info) || this._checkWater() || this._checkScreenLimit(now);
  }

  _fire(type, ctx = {}, routine = true) {
    const reminder = buildReminder(type, { settings: this.store.settings, ...ctx });
    if (routine) this.lastRoutineAt = Date.now();
    this.store.save();
    this.emit('reminder', reminder);
    return true;
  }

  _checkEvents(now) {
    const st = this.store.state;
    const today = dateKey(now);
    const tomorrow = addDays(now, 1);
    const nowMin = minutesOfDay(now);

    for (const ev of this.store.events) {
      if (nowMin < hhmmToMinutes(ev.time)) continue;
      if (occursOn(ev, now)) {
        const key = `${ev.id}@${today}`;
        if (!st.firedEvents[key]) {
          st.firedEvents[key] = true;
          this._fire('event', { event: ev }, false);
        }
      }
      if (ev.dayBefore && occursOn(ev, tomorrow)) {
        const key = `${ev.id}@${dateKey(tomorrow)}#before`;
        if (!st.firedEvents[key]) {
          st.firedEvents[key] = true;
          this._fire('eventSoon', { event: ev }, false);
        }
      }
    }
  }

  _checkLunch(now) {
    const { lunch } = this.store.settings;
    const st = this.store.state;
    if (!lunch.enabled || st.lunchDate === dateKey(now)) return false;
    const start = hhmmToMinutes(lunch.time);
    const nowMin = minutesOfDay(now);
    if (nowMin < start || nowMin > start + LUNCH_WINDOW_MIN) return false;
    if (Date.now() < (st.snoozeUntil.lunch || 0)) return false;
    st.lunchDate = dateKey(now);
    return this._fire('lunch');
  }

  _checkBreak(info) {
    const { breaks } = this.store.settings;
    if (!breaks.enabled) return false;
    const due = this.breakNextAt ?? breaks.afterMinutes * 60;
    if (info.sessionSeconds < due) return false;
    this.breakNextAt = info.sessionSeconds + BREAK_IGNORED_MIN * 60;
    return this._fire('break', { mins: Math.round(info.sessionSeconds / 60) });
  }

  _checkWater() {
    const { water } = this.store.settings;
    const st = this.store.state;
    if (!water.enabled) return false;
    if (Date.now() - (st.lastWaterAt || 0) < water.everyMinutes * 60000) return false;
    st.lastWaterAt = Date.now();
    return this._fire('water');
  }

  _checkScreenLimit(now) {
    const { screenTime } = this.store.settings;
    const st = this.store.state;
    if (!screenTime.warnOnLimit || st.limitDate === dateKey(now)) return false;
    const seconds = this.store.day().activeSeconds;
    if (seconds < screenTime.dailyLimitHours * 3600) return false;
    st.limitDate = dateKey(now);
    return this._fire('screenLimit', { seconds });
  }

  // ---- greetings, previews and answers ------------------------------------

  /** Once-a-day hello, listing today's special events. */
  greet(force = false) {
    const st = this.store.state;
    const today = dateKey();
    if (!force && (!this.store.settings.greetOnStart || st.greetedDate === today)) return;
    st.greetedDate = today;
    const todayEvents = this.store.events.filter((e) => occursOn(e, new Date()));
    this._fire('hello', { todayEvents }, false);
  }

  /** Show any popup on demand (dashboard "Preview" buttons). Answers don't change stats. */
  preview(type, eventId) {
    const sample = { id: null, title: "Hana's birthday", kind: 'birthday', note: '' };
    const event = this.store.events.find((e) => e.id === eventId) || sample;
    const reminder = buildReminder(type, {
      settings: this.store.settings,
      mins: this.store.settings.breaks.afterMinutes,
      seconds: this.store.settings.screenTime.dailyLimitHours * 3600,
      event,
      todayEvents: [],
    });
    reminder.preview = true;
    this.emit('reminder', reminder);
  }

  /** The person clicked a button (or the popup timed out). */
  handleResponse(reminder, action) {
    if (!reminder || reminder.preview) return;
    const s = this.store.settings;
    const st = this.store.state;
    const snoozeMs = s.snoozeMinutes * 60000;
    const session = this.lastTick.sessionSeconds || 0;

    switch (reminder.type) {
      case 'water':
        if (action === 'done') this.logWater(1);
        if (action === 'snooze') st.lastWaterAt = Date.now() - s.water.everyMinutes * 60000 + snoozeMs;
        break;
      case 'break':
        // A break only "counts" once you're actually away; until then, ask again later.
        if (action === 'done') this.breakNextAt = session + (s.breaks.lengthMinutes + 10) * 60;
        if (action === 'snooze') this.breakNextAt = session + s.snoozeMinutes * 60;
        break;
      case 'lunch':
        if (action === 'snooze') {
          st.lunchDate = null;
          st.snoozeUntil.lunch = Date.now() + snoozeMs;
        }
        break;
      default:
        break;
    }
    this.store.save();
    this.emit('changed');
  }

  logWater(delta) {
    const day = this.store.day();
    day.water = Math.max(0, day.water + delta);
    if (delta > 0) this.store.state.lastWaterAt = Date.now();
    this.store.save();
    this.emit('changed');
  }

  /** What's coming next, for the dashboard. */
  nextUp() {
    const s = this.store.settings;
    const st = this.store.state;
    const now = Date.now();
    const waterDueAt = (st.lastWaterAt || now) + s.water.everyMinutes * 60000;
    const breakDue = this.breakNextAt ?? s.breaks.afterMinutes * 60;
    return {
      pausedUntil: this.pausedUntil,
      water: s.water.enabled ? Math.max(0, Math.round((waterDueAt - now) / 60000)) : null,
      break: s.breaks.enabled ? Math.max(0, Math.round((breakDue - (this.lastTick.sessionSeconds || 0)) / 60)) : null,
      lunch: s.lunch.enabled ? { time: s.lunch.time, done: st.lunchDate === dateKey() } : null,
      inActiveHours: isWithinHours(s.activeHours.start, s.activeHours.end),
    };
  }
}

module.exports = { Scheduler };
