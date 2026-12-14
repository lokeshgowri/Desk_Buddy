// Everything the buddy says. Each reminder type gets a few lines so it doesn't
// repeat itself, plus the buttons shown under the speech bubble.

const { pick, formatDuration } = require('./util');

const LINES = {
  water: [
    'Sip sip! Time for a glass of water.',
    'Your plants get watered, and so should you!',
    'Hydration check! One glass, please~',
    'Little sips keep the sleepy clouds away.',
    'A glass of water is a tiny gift to future you.',
  ],
  break: [
    "You've been at it for {mins} minutes. Stand up and stretch with me!",
    'Rest your eyes: look at something far away for 20 seconds.',
    '{mins} minutes straight! Roll your shoulders and take a little walk.',
    'The wind is calling. A short break, then back to it?',
  ],
  lunch: [
    "It's lunchtime! Go eat something yummy.",
    'Your tummy is rumbling louder than my leaf rustles. Lunch!',
    'Rice, noodles, anything warm. Time to eat!',
    'Step away from the screen and enjoy your lunch.',
  ],
  screenLimit: [
    "You've spent {hours} on screens today. Maybe a walk outside?",
    '{hours} of screen time already! Your eyes would love some sky.',
  ],
  hello: [
    "Hi! I'm {name}. I'll keep you company today.",
    'Good to see you! Let me know if you need anything.',
    "I'm here! Let's have a gentle, productive day.",
  ],
};

const EVENT_LINES = {
  birthday: ["It's {title} today! Don't forget to send your wishes.", 'Happy day! {title} is today!'],
  anniversary: ['Today is {title}! Something special to celebrate.', '{title} is today. Make it lovely!'],
  meeting: ['{title} is starting now!', 'Time for {title}!'],
  holiday: ['Today is {title}! Enjoy it.', 'Happy {title}!'],
  other: ['Reminder: {title}', "Don't forget: {title}!"],
};

const TITLES = {
  water: 'Water time',
  break: 'Break time',
  lunch: 'Lunch time',
  screenLimit: 'Screen time check',
  hello: 'Hello!',
  event: 'Special day',
  eventSoon: 'Coming up tomorrow',
};

function fill(text, vars) {
  return text.replace(/\{(\w+)\}/g, (_, k) => (vars[k] !== undefined ? vars[k] : ''));
}

function actionsFor(type, snoozeMinutes, name) {
  const snooze = { id: 'snooze', label: `In ${snoozeMinutes} min` };
  switch (type) {
    case 'water':
      return [{ id: 'done', label: 'I drank it!', primary: true }, snooze];
    case 'break':
      return [{ id: 'done', label: 'Taking a break', primary: true }, snooze];
    case 'lunch':
      return [{ id: 'done', label: 'Going to eat!', primary: true }, snooze];
    case 'screenLimit':
      return [{ id: 'done', label: `Okay, ${name}`, primary: true }];
    case 'event':
    case 'eventSoon':
      return [{ id: 'done', label: 'Thanks!', primary: true }];
    default:
      return [{ id: 'done', label: 'Hi there!', primary: true }];
  }
}

/**
 * Build the popup payload for a reminder.
 * @param {string} type water | break | lunch | screenLimit | hello | event | eventSoon
 * @param {object} ctx  { settings, mins, seconds, event, todayEvents }
 */
function buildReminder(type, ctx) {
  const { settings } = ctx;
  const name = settings.buddyName || 'Buddy';
  const vars = {
    name,
    mins: ctx.mins,
    hours: ctx.seconds ? formatDuration(ctx.seconds) : '',
    title: ctx.event ? ctx.event.title : '',
  };

  let message;
  let title = TITLES[type] || name;
  if (type === 'event') {
    message = fill(pick(EVENT_LINES[ctx.event.kind] || EVENT_LINES.other), vars);
    title = ctx.event.kind === 'birthday' ? 'Birthday!' : TITLES.event;
  } else if (type === 'eventSoon') {
    message = `Heads up: tomorrow is ${ctx.event.title}. Anything to prepare?`;
  } else {
    message = fill(pick(LINES[type] || LINES.hello), vars);
  }

  if (type === 'hello' && ctx.todayEvents && ctx.todayEvents.length) {
    message += ` Today: ${ctx.todayEvents.map((e) => e.title).join(', ')}.`;
  }

  const note = ctx.event && ctx.event.note ? ctx.event.note : '';

  return {
    type,
    character: settings.character,
    customImage: settings.customImage,
    mood: moodFor(type, ctx.event),
    title,
    message,
    note,
    name,
    actions: actionsFor(type, settings.snoozeMinutes, name),
    sound: settings.sound,
    seconds: settings.popupSeconds,
    eventId: ctx.event ? ctx.event.id : null,
  };
}

function moodFor(type, event) {
  if (type === 'event') return event && event.kind === 'meeting' ? 'notice' : 'celebrate';
  if (type === 'eventSoon') return 'notice';
  if (type === 'screenLimit') return 'sleepy';
  return type; // water | break | lunch | hello
}

module.exports = { buildReminder };
