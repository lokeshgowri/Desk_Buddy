// Popup page. Choreography for every reminder:
//   1. walk in from the bottom-left edge of the screen
//   2. stop, strike the reminder's pose, speech bubble pops, mouth moves while it types
//   3. after an answer (or the timer), say a short reply, turn around and walk back out

(function () {
  const api = window.popupApi;
  const $ = (id) => document.getElementById(id);
  const scene = $('scene');
  const stage = $('stage');
  const bubble = $('bubble');
  const fx = $('fx');

  const WALK_IN_MS = 2000;
  const WALK_OUT_MS = 1900;
  scene.style.setProperty('--walk-in', `${WALK_IN_MS}ms`);
  scene.style.setProperty('--walk-out', `${WALK_OUT_MS}ms`);

  const REPLIES = {
    done: {
      water: 'Gulp gulp! Thank you~',
      break: 'Enjoy your break! Stretch those arms.',
      lunch: 'Itadakimasu! Enjoy your meal~',
      event: 'Have a wonderful day!',
      eventSoon: "Good luck preparing! I'll remind you tomorrow.",
      screenLimit: 'Thank you! Your eyes say thanks too.',
      hello: "Yay! Let's have a nice day.",
    },
    snooze: "Okay! I'll come back in a little while.",
  };

  let figure = null; // the character's <svg>
  let showToken = null;
  let characterId = null;
  let current = null;
  let leaving = false;
  const timers = new Set();
  let typing = null;
  let countdown = { id: null, remaining: 0, startedAt: 0, total: 0 };

  const later = (fn, ms) => {
    const id = setTimeout(() => {
      timers.delete(id);
      fn();
    }, ms);
    timers.add(id);
    return id;
  };
  const clearLater = () => {
    timers.forEach(clearTimeout);
    timers.clear();
  };

  function useCharacter(id, customImage) {
    const chars = window.BuddyCharacters;
    let chosen = chars[id] ? id : 'walker';
    chars.custom.src = customImage || chars.custom.defaultSrc;
    const key = `${chosen}|${customImage || ''}`;
    if (key === characterId && figure) return;
    characterId = key;
    scene.dataset.character = chosen;
    stage.innerHTML = chars[chosen].svg('pop', 'idle');
    figure = stage.querySelector('svg');
    figure.querySelector('.hit').addEventListener('click', poke);
  }

  // ---- 1 + 2: walk in, then talk --------------------------------------------

  api.onShow((reminder) => show(reminder));

  function show(r) {
    clearLater();
    stopTyping();
    current = r;
    leaving = false;
    useCharacter(r.character, r.customImage);

    scene.dataset.type = r.type;
    $('chip-text').textContent = r.title;
    const note = $('note');
    note.textContent = r.note || '';
    note.hidden = !r.note;
    const msg = $('message');
    msg.textContent = '';
    msg.classList.remove('reply');
    renderActions(r.actions);
    $('timer').hidden = true;

    // Walk in, facing right, in a neutral pose.
    figure.dataset.mood = 'idle';
    figure.classList.remove('facing-left', 'talking');
    figure.classList.add('walking');
    scene.classList.remove('arrived', 'leave', 'walk-out', 'walk-in');

    // Start on a painted frame, so the walk isn't half over before it can be seen.
    const token = (showToken = {});
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        if (token !== showToken) return;
        scene.classList.add('walk-in');
        later(() => arrive(r), WALK_IN_MS);
      })
    );
  }

  function arrive(r) {
    figure.classList.remove('walking');
    figure.dataset.mood = r.mood;
    scene.classList.remove('walk-in');
    scene.classList.add('arrived');
    if (r.sound) window.MochiChime.play(r.mood);
    if (r.mood === 'celebrate') confetti();
    leafBurst();
    later(() => typeText($('message'), r.message), 250);
    startCountdown(r.seconds);
  }

  function renderActions(actions) {
    const box = $('actions');
    box.textContent = '';
    for (const a of actions) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = `btn${a.primary ? ' primary' : ''}`;
      b.textContent = a.label;
      b.addEventListener('click', () => answer(a.id));
      box.appendChild(b);
    }
  }

  function stopTyping() {
    clearInterval(typing);
    typing = null;
    if (figure) figure.classList.remove('talking');
  }

  function typeText(el, text) {
    stopTyping();
    el.setAttribute('aria-label', text);
    el.textContent = '';
    let i = 0;
    figure.classList.add('talking');
    typing = setInterval(() => {
      i += 2;
      el.textContent = text.slice(0, i);
      if (i >= text.length) stopTyping();
    }, 28);
  }

  // ---- countdown (pauses while you hover the bubble) --------------------------

  function startCountdown(seconds) {
    clearTimeout(countdown.id);
    const bar = $('timerbar');
    $('timer').hidden = !seconds;
    bar.style.transition = 'none';
    bar.style.transform = 'scaleX(1)';
    countdown = { id: null, remaining: seconds * 1000, total: seconds * 1000, startedAt: 0 };
    if (!seconds) return;
    requestAnimationFrame(() => requestAnimationFrame(resumeCountdown));
  }

  function resumeCountdown() {
    if (!current || leaving || !countdown.total || countdown.id) return;
    const bar = $('timerbar');
    countdown.startedAt = Date.now();
    bar.style.transition = `transform ${countdown.remaining}ms linear`;
    bar.style.transform = 'scaleX(0)';
    countdown.id = setTimeout(() => answer('timeout'), countdown.remaining);
  }

  function pauseCountdown() {
    if (!countdown.id) return;
    clearTimeout(countdown.id);
    countdown.id = null;
    countdown.remaining = Math.max(1500, countdown.remaining - (Date.now() - countdown.startedAt));
    const bar = $('timerbar');
    bar.style.transition = 'none';
    bar.style.transform = `scaleX(${countdown.remaining / countdown.total})`;
  }

  bubble.addEventListener('mouseenter', pauseCountdown);
  bubble.addEventListener('mouseleave', resumeCountdown);

  // ---- 3: answer, reply, walk back out ------------------------------------------

  function answer(action) {
    if (!current || leaving) return;
    if (action !== 'timeout' && !scene.classList.contains('arrived')) return;
    leaving = true;
    clearTimeout(countdown.id);
    countdown.id = null;
    clearLater();
    stopTyping();
    api.respond(action);

    let linger = 0;
    if (action === 'done' || action === 'snooze') {
      const msg = $('message');
      msg.textContent = action === 'done' ? REPLIES.done[current.type] || REPLIES.done.hello : REPLIES.snooze;
      msg.classList.add('reply');
      document.querySelectorAll('#actions .btn').forEach((b) => (b.disabled = true));
      if (action === 'done') {
        figure.dataset.mood = 'yay';
        if (current.sound) window.MochiChime.play('yay');
        leafBurst();
      }
      linger = 1400;
    }

    later(() => {
      scene.classList.add('leave'); // bubble pops away
      figure.dataset.mood = 'idle';
    }, linger);
    later(() => {
      // turn around and walk back the way we came
      figure.classList.add('facing-left', 'walking');
      scene.classList.add('walk-out');
    }, linger + 260);
    later(() => {
      figure.classList.remove('walking', 'facing-left');
      scene.classList.remove('arrived', 'leave', 'walk-out');
      current = null;
      api.hidden();
    }, linger + 260 + WALK_OUT_MS);
  }

  $('close').addEventListener('click', () => answer('dismiss'));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') answer('dismiss');
  });

  function poke() {
    if (!figure || figure.classList.contains('walking')) return;
    figure.classList.remove('boing');
    void figure.getBoundingClientRect();
    figure.classList.add('boing');
    if (current && current.sound) window.MochiChime.play('yay');
  }

  // ---- clicks pass through the transparent parts of the window -------------------

  let through = true;
  const setThrough = (value) => {
    if (value === through) return;
    through = value;
    api.setClickThrough(value);
  };
  document.addEventListener('mousemove', (e) => setThrough(!e.target.closest('.hit')));
  document.addEventListener('mouseleave', () => setThrough(true));

  // ---- little particles ----------------------------------------------------------

  function leafBurst() {
    const box = stage.getBoundingClientRect();
    const origin = { x: box.left + box.width * 0.55, y: box.top + box.height * 0.35 };
    for (let i = 0; i < 7; i++) {
      const leaf = document.createElement('span');
      leaf.className = 'leaf';
      const angle = -Math.PI / 2 + (Math.random() - 0.3) * 2.2;
      const dist = 70 + Math.random() * 70;
      leaf.style.left = `${origin.x}px`;
      leaf.style.top = `${origin.y}px`;
      leaf.style.setProperty('--dx', `${Math.cos(angle) * dist}px`);
      leaf.style.setProperty('--dy', `${Math.sin(angle) * dist + 70}px`);
      leaf.style.setProperty('--rot', `${(Math.random() - 0.5) * 540}deg`);
      leaf.style.setProperty('--dur', `${1.6 + Math.random()}s`);
      leaf.style.setProperty('--delay', `${Math.random() * 0.2}s`);
      fx.appendChild(leaf);
      setTimeout(() => leaf.remove(), 3200);
    }
  }

  function confetti() {
    const colors = ['#f6b8c2', '#f7cf8a', '#a9d8f2', '#8cc37a', '#cbc2f0', '#ffffff'];
    for (let i = 0; i < 42; i++) {
      const c = document.createElement('span');
      c.className = 'confetti';
      c.style.left = `${Math.random() * 100}%`;
      c.style.background = colors[i % colors.length];
      c.style.border = '1px solid rgba(91,67,52,.35)';
      c.style.setProperty('--dx', `${(Math.random() - 0.5) * 120}px`);
      c.style.setProperty('--rot', `${(Math.random() - 0.5) * 900}deg`);
      c.style.setProperty('--dur', `${2.2 + Math.random() * 1.6}s`);
      c.style.setProperty('--delay', `${Math.random() * 0.6}s`);
      fx.appendChild(c);
      setTimeout(() => c.remove(), 4600);
    }
  }

  useCharacter('custom');
  api.ready(); // tell the app this page can take reminders now
})();
