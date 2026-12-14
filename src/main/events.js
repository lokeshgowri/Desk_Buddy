// Special events (birthdays, anniversaries, meetings...): when do they happen?
// Pure functions only, so the scheduler and the dashboard share one answer.

const { dateKey, parseDateKey, addDays, uid } = require('./util');

const KINDS = ['birthday', 'anniversary', 'meeting', 'holiday', 'other'];
const REPEATS = ['none', 'weekly', 'monthly', 'yearly'];

function daysInMonth(year, monthIndex) {
  return new Date(year, monthIndex + 1, 0).getDate();
}

/** Does `event` happen on calendar day `day` (a Date)? */
function occursOn(event, day) {
  const key = dateKey(day);
  if (key < event.date) return false;
  // Read month/day from the text itself: a Date would roll "02-29" into March in non-leap years.
  const [, startMonth, startDay] = event.date.split('-').map(Number);

  switch (event.repeat) {
    case 'yearly': {
      if (day.getMonth() !== startMonth - 1) return false;
      // Feb 29 events land on Feb 28 in non-leap years.
      const target = Math.min(startDay, daysInMonth(day.getFullYear(), day.getMonth()));
      return day.getDate() === target;
    }
    case 'monthly': {
      const target = Math.min(startDay, daysInMonth(day.getFullYear(), day.getMonth()));
      return day.getDate() === target;
    }
    case 'weekly':
      return day.getDay() === parseDateKey(event.date).getDay();
    default:
      return key === event.date;
  }
}

/** Next date (key) on or after `from` when the event happens, looking `horizon` days ahead. */
function nextOccurrence(event, from = new Date(), horizon = 400) {
  const base = new Date(from.getFullYear(), from.getMonth(), from.getDate());
  for (let i = 0; i <= horizon; i++) {
    const day = addDays(base, i);
    if (occursOn(event, day)) return dateKey(day);
  }
  return null;
}

/** Events coming up in the next `days` days, soonest first. */
function upcoming(events, days = 60, from = new Date()) {
  const today = dateKey(from);
  return events
    .map((e) => ({ ...e, next: nextOccurrence(e, from, days) }))
    .filter((e) => e.next)
    .map((e) => {
      const daysAway = Math.round((parseDateKey(e.next) - parseDateKey(today)) / 86400000);
      return { ...e, daysAway };
    })
    .sort((a, b) => a.next.localeCompare(b.next) || (a.time || '').localeCompare(b.time || ''));
}

/** Validate and normalise user input into a stored event. */
function normalizeEvent(input, defaultTime = '09:00') {
  const title = String(input.title || '').trim().slice(0, 80);
  if (!title) throw new Error('Please give the event a name.');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(input.date || ''))) throw new Error('Please pick a date.');
  const time = /^\d{2}:\d{2}$/.test(String(input.time || '')) ? input.time : defaultTime;
  return {
    id: input.id || uid(),
    title,
    date: input.date,
    time,
    kind: KINDS.includes(input.kind) ? input.kind : 'other',
    repeat: REPEATS.includes(input.repeat) ? input.repeat : 'none',
    dayBefore: Boolean(input.dayBefore),
    note: String(input.note || '').trim().slice(0, 200),
  };
}

module.exports = { occursOn, nextOccurrence, upcoming, normalizeEvent, KINDS, REPEATS };
