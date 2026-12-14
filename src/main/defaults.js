// Default settings. Anything the user saves is merged on top of these,
// so new options added later get sensible values automatically.

const DEFAULT_SETTINGS = {
  character: 'custom', // 'custom' (your photo) | 'walker' (drawn hoodie buddy) | 'mochi' (forest spirit)
  customImage: '', // file:// URL of a picture chosen in Settings; empty = the built-in photo cut-out
  buddyName: 'Buddy',
  sound: true,
  greetOnStart: true,
  launchAtLogin: false,
  popupSeconds: 45, // the popup hides itself after this long (0 = wait for a click)
  snoozeMinutes: 10,
  activeHours: { start: '08:00', end: '22:00' }, // routine nudges only inside this window

  water: { enabled: true, everyMinutes: 45, dailyGoal: 8 },
  breaks: { enabled: true, afterMinutes: 50, lengthMinutes: 5 },
  lunch: { enabled: true, time: '13:00' },
  screenTime: { warnOnLimit: true, dailyLimitHours: 8, idleSeconds: 90 },
  events: { defaultTime: '09:00' },
};

function emptyDay() {
  return {
    activeSeconds: 0,
    hours: new Array(24).fill(0), // active seconds per hour of the day
    apps: {}, // app display name -> active seconds
    water: 0,
    breaksTaken: 0,
    longestStretch: 0, // longest continuous screen session, seconds
  };
}

const CHARACTERS = ['walker', 'mochi', 'custom'];

const clamp = (v, min, max, fallback) => {
  const n = Number(v);
  return Number.isFinite(n) ? Math.min(max, Math.max(min, Math.round(n))) : fallback;
};
const time = (v, fallback) => (/^([01]\d|2[0-3]):[0-5]\d$/.test(String(v)) ? v : fallback);

/** Coerce a (merged) settings object into safe values. */
function sanitizeSettings(s) {
  const d = DEFAULT_SETTINGS;
  return {
    ...s,
    character: CHARACTERS.includes(s.character) ? s.character : d.character,
    customImage: /^file:\/\//.test(String(s.customImage || '')) ? String(s.customImage) : '',
    buddyName: String(s.buddyName || d.buddyName).trim().slice(0, 20) || d.buddyName,
    sound: Boolean(s.sound),
    greetOnStart: Boolean(s.greetOnStart),
    launchAtLogin: Boolean(s.launchAtLogin),
    popupSeconds: clamp(s.popupSeconds, 0, 600, d.popupSeconds),
    snoozeMinutes: clamp(s.snoozeMinutes, 1, 120, d.snoozeMinutes),
    activeHours: {
      start: time(s.activeHours?.start, d.activeHours.start),
      end: time(s.activeHours?.end, d.activeHours.end),
    },
    water: {
      enabled: Boolean(s.water?.enabled),
      everyMinutes: clamp(s.water?.everyMinutes, 5, 240, d.water.everyMinutes),
      dailyGoal: clamp(s.water?.dailyGoal, 1, 30, d.water.dailyGoal),
    },
    breaks: {
      enabled: Boolean(s.breaks?.enabled),
      afterMinutes: clamp(s.breaks?.afterMinutes, 10, 240, d.breaks.afterMinutes),
      lengthMinutes: clamp(s.breaks?.lengthMinutes, 1, 60, d.breaks.lengthMinutes),
    },
    lunch: {
      enabled: Boolean(s.lunch?.enabled),
      time: time(s.lunch?.time, d.lunch.time),
    },
    screenTime: {
      warnOnLimit: Boolean(s.screenTime?.warnOnLimit),
      dailyLimitHours: clamp(s.screenTime?.dailyLimitHours, 1, 18, d.screenTime.dailyLimitHours),
      idleSeconds: clamp(s.screenTime?.idleSeconds, 30, 900, d.screenTime.idleSeconds),
    },
    events: { defaultTime: time(s.events?.defaultTime, d.events.defaultTime) },
  };
}

module.exports = { DEFAULT_SETTINGS, CHARACTERS, emptyDay, sanitizeSettings };
