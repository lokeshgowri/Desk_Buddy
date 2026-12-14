// Dashboard page: renders live stats, binds settings, manages special days.

(function () {
  const api = window.buddy;
  const Charts = window.MochiCharts;
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

  let state = null;
  let hoveringChart = false;

  // ---- formatting ------------------------------------------------------------

  function fmtDur(seconds) {
    const mins = Math.round((seconds || 0) / 60);
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    if (h === 0) return `${m}m`;
    return m === 0 ? `${h}h` : `${h}h ${m}m`;
  }
  const fmtTime = (ms) => new Date(ms).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  const fmtHHMM = (hhmm) => {
    const [h, m] = hhmm.split(':').map(Number);
    const d = new Date();
    d.setHours(h, m, 0, 0);
    return fmtTime(d);
  };
  const parseKey = (key) => {
    const [y, m, d] = key.split('-').map(Number);
    return new Date(y, m - 1, d);
  };
  const hourLabel = (h) => (h === 0 ? '12a' : h < 12 ? `${h}a` : h === 12 ? '12p' : `${h - 12}p`);
  const hourLong = (h) => {
    const a = new Date();
    a.setHours(h, 0, 0, 0);
    const b = new Date();
    b.setHours(h + 1, 0, 0, 0);
    return `${fmtTime(a)} – ${fmtTime(b)}`;
  };
  const REPEAT_TEXT = { none: '', weekly: 'every week', monthly: 'every month', yearly: 'every year' };
  const KIND_TEXT = { birthday: 'Birthday', anniversary: 'Anniversary', meeting: 'Meeting', holiday: 'Holiday', other: 'Other' };

  // ---- characters ------------------------------------------------------------

  let shownCharacter = null;
  let heroFigure = null;
  let heroTimer = null;

  function charSvg(prefix, mood, opts) {
    const chars = window.BuddyCharacters;
    let id = state && chars[state.settings.character] ? state.settings.character : 'walker';
    chars.custom.src = (state && state.settings.customImage) || chars.custom.defaultSrc;
    return chars[id].svg(prefix, mood, opts);
  }

  /** (Re)draw the character in the sidebar and the hero when the choice changes. */
  function renderCharacters() {
    const key = `${state.settings.character}|${state.settings.customImage}`;
    if (key === shownCharacter) return;
    shownCharacter = key;
    $('#custom-status').textContent = state.settings.customImage ? 'Your chosen picture ✓' : 'Using your photo ✓';
    $('#brand-mochi').innerHTML = charSvg('brand', 'idle', { crop: 'head' });
    const hero = $('#hero-mochi');
    hero.classList.toggle('is-walker', state.settings.character !== 'mochi');
    hero.innerHTML = charSvg('hero', 'hello');
    heroFigure = hero.querySelector('svg');
    clearTimeout(heroTimer);
    heroTimer = setTimeout(() => (heroFigure.dataset.mood = 'idle'), 3200);
  }

  $('#hero-mochi').addEventListener('click', () => {
    if (!heroFigure) return;
    const moods = ['yay', 'hello', 'water', 'celebrate', 'lunch', 'break', 'notice'];
    heroFigure.dataset.mood = moods[Math.floor(Math.random() * moods.length)];
    heroFigure.classList.remove('boing');
    void heroFigure.getBoundingClientRect();
    heroFigure.classList.add('boing');
    clearTimeout(heroTimer);
    heroTimer = setTimeout(() => (heroFigure.dataset.mood = 'idle'), 2600);
  });

  // ---- tabs ------------------------------------------------------------------

  $$('.nav-btn').forEach((btn) =>
    btn.addEventListener('click', () => {
      $$('.nav-btn').forEach((b) => b.classList.toggle('active', b === btn));
      $$('.panel').forEach((p) => (p.hidden = p.dataset.panel !== btn.dataset.tab));
      Charts.hideTip();
      if (btn.dataset.tab === 'today') renderCharts();
    })
  );

  // ---- toast -----------------------------------------------------------------

  let toastTimer;
  function toast(text) {
    const t = $('#toast');
    t.textContent = text;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('show'), 1600);
  }

  // ---- hero, status, tiles -----------------------------------------------------

  function greeting() {
    const h = new Date().getHours();
    if (h < 5) return 'Still up?';
    if (h < 12) return 'Good morning!';
    if (h < 17) return 'Good afternoon!';
    if (h < 22) return 'Good evening!';
    return 'Winding down?';
  }

  function renderHero() {
    const s = state.settings;
    const n = state.nextUp;
    $('#greeting').textContent = greeting();
    let line = `You've spent ${fmtDur(state.today.activeSeconds)} on screen today`;
    if (n.pausedUntil) line += ` · reminders paused until ${fmtTime(n.pausedUntil)}.`;
    else if (!n.inActiveHours) line += ` · outside your active hours, so ${s.buddyName} is resting.`;
    else if (n.water !== null) line += ` · next water in ${n.water <= 0 ? 'a moment' : `${n.water} min`}.`;
    else line += '.';
    $('#summary').textContent = line;
    $$('[data-bind="buddyName"]').forEach((el) => (el.textContent = s.buddyName));
    document.title = `${s.buddyName} · Desk Buddy`;
  }

  function renderStatus() {
    const paused = state.nextUp.pausedUntil;
    $('#status').classList.toggle('paused', Boolean(paused));
    $('#status-text').textContent = paused ? `Paused until ${fmtTime(paused)}` : `${state.settings.buddyName} is watching over you`;
    $('#pause-row').hidden = Boolean(paused);
    $('#resume').hidden = !paused;
  }

  function renderTiles() {
    const { today, settings, nextUp } = state;
    const limit = settings.screenTime.dailyLimitHours * 3600;
    const ratio = today.activeSeconds / limit;

    $('#t-screen').textContent = fmtDur(today.activeSeconds);
    const meter = $('#t-screen-meter');
    meter.classList.toggle('warn', ratio >= 0.8 && ratio < 1);
    meter.classList.toggle('over', ratio >= 1);
    meter.firstElementChild.style.width = `${Math.min(100, ratio * 100)}%`;
    const sub = $('#t-screen-sub');
    sub.classList.toggle('warn', ratio >= 0.8 && ratio < 1);
    sub.classList.toggle('over', ratio >= 1);
    sub.textContent =
      ratio >= 1
        ? `Over your ${settings.screenTime.dailyLimitHours}h limit by ${fmtDur(today.activeSeconds - limit)}`
        : ratio >= 0.8
          ? `Almost at your ${settings.screenTime.dailyLimitHours}h limit`
          : `of your ${settings.screenTime.dailyLimitHours}h daily limit`;

    const goal = settings.water.dailyGoal;
    $('#t-water').textContent = today.water;
    $('#t-water-goal').textContent = ` / ${goal} glasses`;
    const cups = $('#t-cups');
    cups.textContent = '';
    for (let i = 0; i < Math.max(goal, today.water); i++) {
      const c = document.createElement('span');
      c.className = `cup${i < today.water ? ' full' : ''}`;
      cups.appendChild(c);
    }

    $('#t-stretch').textContent = fmtDur(state.sessionSeconds);
    $('#t-stretch-sub').textContent = !settings.breaks.enabled
      ? 'Break reminders are off'
      : nextUp.break <= 0
        ? 'Break time!'
        : `Break due in ${fmtDur(nextUp.break * 60)}`;

    $('#t-breaks').textContent = today.breaksTaken;
    $('#t-breaks-sub').textContent = `Longest stretch ${fmtDur(today.longestStretch)}`;

    $('#current-app').textContent = state.appTracking && state.currentApp && state.currentApp !== 'Other' ? `Now: ${state.currentApp}` : '';
  }

  // ---- charts --------------------------------------------------------------------

  function renderCharts() {
    if (!state || $('[data-panel="today"]').hidden || hoveringChart) return;
    const { today, week, settings } = state;
    const nowHour = new Date().getHours();

    // Screen time by hour (minutes per hour)
    Charts.columns($('#chart-hours'), {
      ariaLabel: 'Screen time by hour today',
      items: today.hours.map((secs, h) => ({
        label: hourLong(h),
        short: hourLabel(h),
        value: secs / 60,
        tipValue: fmtDur(secs),
      })),
      height: 210,
      yMax: 60,
      yTicks: [0, 15, 30, 45, 60],
      fmtTick: (v) => (v === 0 ? '0' : v === 60 ? '1h' : `${v}m`),
      showX: (i) => i % 3 === 0,
      labelIndex: nowHour,
      fmtValue: (v) => fmtDur(v * 60),
    });

    // Last 7 days (hours), with the daily limit as a reference line
    const limitH = settings.screenTime.dailyLimitHours;
    const maxH = Math.max(limitH, ...week.map((d) => d.activeSeconds / 3600));
    const step = maxH > 12 ? 4 : 2;
    const yMax = Math.ceil((maxH * 1.08) / step) * step;
    const ticks = [];
    for (let v = 0; v <= yMax; v += step) ticks.push(v);
    Charts.columns($('#chart-week'), {
      ariaLabel: 'Screen time over the last 7 days',
      items: week.map((d, i) => {
        const date = parseKey(d.date);
        const isToday = i === week.length - 1;
        return {
          label: isToday ? 'Today' : date.toLocaleDateString([], { weekday: 'long', day: 'numeric', month: 'short' }),
          short: isToday ? 'Today' : date.toLocaleDateString([], { weekday: 'short' }),
          value: d.activeSeconds / 3600,
          tipValue: `${fmtDur(d.activeSeconds)} · ${d.water} glasses of water`,
        };
      }),
      height: 210,
      yMax,
      yTicks: ticks,
      fmtTick: (v) => (v === 0 ? '0' : `${v}h`),
      labelIndex: week.length - 1,
      fmtValue: (v) => fmtDur(v * 3600),
      ref: { value: limitH, label: `Limit ${limitH}h` },
    });

    // Top apps (fold the long tail into "Other")
    const entries = Object.entries(today.apps || {})
      .filter(([, secs]) => secs >= 30)
      .sort((a, b) => b[1] - a[1]);
    const top = entries.slice(0, 6);
    const rest = entries.slice(6).reduce((sum, [, s]) => sum + s, 0);
    const otherIdx = top.findIndex(([n]) => n === 'Other');
    if (rest > 0) {
      if (otherIdx >= 0) top[otherIdx] = ['Other', top[otherIdx][1] + rest];
      else top.push(['Other', rest]);
    }
    const total = entries.reduce((sum, [, s]) => sum + s, 0) || 1;
    Charts.barList(
      $('#chart-apps'),
      top.map(([name, secs]) => ({
        name,
        value: secs,
        valueText: fmtDur(secs),
        tipValue: `${fmtDur(secs)} · ${Math.round((secs / total) * 100)}% of today`,
      })),
      { emptyText: state.appTracking ? 'Apps you use will show up here.' : 'App names are only available on Windows.' }
    );
  }

  ['#chart-hours', '#chart-week', '#chart-apps'].forEach((sel) => {
    $(sel).addEventListener('mouseenter', () => (hoveringChart = true));
    $(sel).addEventListener('mouseleave', () => {
      hoveringChart = false;
      Charts.hideTip();
    });
  });

  let resizeTimer;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(renderCharts, 120);
  });

  // ---- coming up -----------------------------------------------------------------

  function renderUpNext() {
    const { nextUp, settings } = state;
    const items = [];
    if (nextUp.pausedUntil) items.push({ color: 'var(--sun)', title: 'Reminders paused', sub: `until ${fmtTime(nextUp.pausedUntil)}` });
    if (nextUp.water !== null) items.push({ color: 'var(--sky)', title: 'Water', sub: nextUp.water <= 0 ? 'Any moment now' : `In ${nextUp.water} min` });
    if (nextUp.break !== null) items.push({ color: 'var(--leaf)', title: 'Break', sub: nextUp.break <= 0 ? 'Due now' : `After ${fmtDur(nextUp.break * 60)} more screen time` });
    if (nextUp.lunch) items.push({ color: 'var(--sun)', title: 'Lunch', sub: nextUp.lunch.done ? 'Done for today' : `At ${fmtHHMM(nextUp.lunch.time)}` });
    for (const ev of state.upcoming.filter((e) => e.daysAway <= 30).slice(0, 3)) {
      items.push({ color: 'var(--blush)', title: ev.title, sub: `${whenText(ev)} · ${fmtHHMM(ev.time)}` });
    }
    if (!items.length) items.push({ color: 'var(--line)', title: 'All quiet', sub: `${settings.buddyName} has nothing scheduled` });

    const ul = $('#upnext');
    ul.textContent = '';
    for (const it of items) {
      const li = document.createElement('li');
      const dot = document.createElement('span');
      dot.className = 'dot';
      dot.style.background = it.color;
      const body = document.createElement('div');
      const b = document.createElement('b');
      b.textContent = it.title;
      const small = document.createElement('small');
      small.textContent = it.sub;
      body.append(b, small);
      li.append(dot, body);
      ul.appendChild(li);
    }
  }

  function whenText(ev) {
    if (ev.daysAway === 0) return 'Today';
    if (ev.daysAway === 1) return 'Tomorrow';
    return `In ${ev.daysAway} days`;
  }

  // ---- settings binding --------------------------------------------------------

  const getPath = (obj, path) => path.split('.').reduce((o, k) => (o ? o[k] : undefined), obj);
  const buildPartial = (path, value) => path.split('.').reduceRight((acc, k) => ({ [k]: acc }), value);

  function fillSettings() {
    for (const input of $$('[data-setting]')) {
      if (input === document.activeElement) continue;
      const v = getPath(state.settings, input.dataset.setting);
      if (input.type === 'checkbox') input.checked = Boolean(v);
      else input.value = v ?? '';
    }
    $('#data-file').textContent = state.dataFile;
  }

  const pending = new Map();
  for (const input of $$('[data-setting]')) {
    const evt = input.type === 'checkbox' ? 'change' : 'input';
    input.addEventListener(evt, () => {
      const path = input.dataset.setting;
      clearTimeout(pending.get(path));
      pending.set(
        path,
        setTimeout(async () => {
          let value;
          if (input.type === 'checkbox') value = input.checked;
          else if (input.type === 'number') {
            if (input.value === '') return;
            value = Number(input.value);
          } else value = input.value;
          state = await api.saveSettings(buildPartial(path, value));
          renderLive();
          toast('Saved');
        }, input.type === 'checkbox' ? 0 : 500)
      );
    });
    // Show the cleaned-up value (e.g. clamped numbers) once the field is left.
    input.addEventListener('blur', () => setTimeout(fillSettings, 650));
  }

  $('#choose-image').addEventListener('click', async () => {
    const before = state.settings.customImage;
    state = await api.chooseImage();
    fillSettings();
    renderLive();
    if (state.settings.customImage !== before) {
      toast('Picture saved!');
      api.preview('hello');
    }
  });

  $$('[data-preview]').forEach((b) => b.addEventListener('click', () => api.preview(b.dataset.preview)));

  // ---- water & pause buttons --------------------------------------------------

  $('#water-plus').addEventListener('click', async () => {
    state = await api.logWater(1);
    renderLive();
    toast('Nice! +1 glass');
  });
  $('#water-minus').addEventListener('click', async () => {
    state = await api.logWater(-1);
    renderLive();
  });
  $$('[data-pause]').forEach((b) =>
    b.addEventListener('click', async () => {
      const v = b.dataset.pause;
      state = await api.pause(v === 'tomorrow' ? 'tomorrow' : Number(v));
      renderLive();
      toast('Reminders paused');
    })
  );
  $('#resume').addEventListener('click', async () => {
    state = await api.resume();
    renderLive();
    toast('Reminders back on');
  });

  // ---- special days ------------------------------------------------------------

  const form = $('#event-form');
  let repeatTouched = false;

  function todayKey() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  function resetForm() {
    form.reset();
    form.elements.id.value = '';
    form.elements.date.value = todayKey();
    form.elements.time.value = state ? state.settings.events.defaultTime : '09:00';
    form.elements.kind.value = 'birthday';
    form.elements.repeat.value = 'yearly';
    form.elements.dayBefore.checked = true;
    repeatTouched = false;
    $('#event-form-title').textContent = 'Add a special day';
    $('#event-save').textContent = 'Save special day';
    $('#event-cancel').hidden = true;
    $('#event-error').textContent = '';
  }

  form.elements.repeat.addEventListener('change', () => (repeatTouched = true));
  form.elements.kind.addEventListener('change', () => {
    if (repeatTouched) return;
    const k = form.elements.kind.value;
    form.elements.repeat.value = ['birthday', 'anniversary', 'holiday'].includes(k) ? 'yearly' : 'none';
    form.elements.dayBefore.checked = k !== 'meeting';
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = form.elements;
    const res = await api.saveEvent({
      id: f.id.value || undefined,
      title: f.title.value,
      kind: f.kind.value,
      repeat: f.repeat.value,
      date: f.date.value,
      time: f.time.value,
      dayBefore: f.dayBefore.checked,
      note: f.note.value,
    });
    if (!res.ok) {
      $('#event-error').textContent = res.error;
      return;
    }
    const editing = Boolean(f.id.value);
    state = res.state;
    resetForm();
    renderEvents();
    renderUpNext();
    toast(editing ? 'Special day updated' : `${state.settings.buddyName} will remember it!`);
  });
  $('#event-cancel').addEventListener('click', resetForm);

  function editEvent(ev) {
    const f = form.elements;
    f.id.value = ev.id;
    f.title.value = ev.title;
    f.kind.value = ev.kind;
    f.repeat.value = ev.repeat;
    f.date.value = ev.date;
    f.time.value = ev.time;
    f.dayBefore.checked = ev.dayBefore;
    f.note.value = ev.note || '';
    repeatTouched = true;
    $('#event-form-title').textContent = 'Edit special day';
    $('#event-save').textContent = 'Update';
    $('#event-cancel').hidden = false;
    f.title.focus();
  }

  function renderEvents() {
    const list = $('#event-list');
    list.textContent = '';
    const upcomingIds = new Set(state.upcoming.map((e) => e.id));
    const past = state.events.filter((e) => !upcomingIds.has(e.id));
    const rows = [...state.upcoming, ...past.map((e) => ({ ...e, next: null }))];
    $('#event-count').textContent = rows.length ? `${rows.length} saved` : '';

    if (!rows.length) {
      const li = document.createElement('li');
      li.className = 'event-empty';
      li.innerHTML = `<div class="mini">${charSvg('empty', 'notice')}</div>`;
      const p = document.createElement('p');
      p.textContent = `No special days yet. Add a birthday or anniversary and ${state.settings.buddyName} will pop up with a celebration on the day.`;
      li.appendChild(p);
      list.appendChild(li);
      return;
    }

    for (const ev of rows) {
      const li = document.createElement('li');
      li.className = `event-item${ev.next ? '' : ' past'}`;

      const when = document.createElement('div');
      when.className = 'event-when';
      const date = parseKey(ev.next || ev.date);
      const day = document.createElement('b');
      day.textContent = date.getDate();
      const mon = document.createElement('small');
      mon.textContent = date.toLocaleDateString([], { month: 'short', year: ev.next ? undefined : 'numeric' });
      when.append(day, mon);

      const body = document.createElement('div');
      body.className = 'event-body';
      const title = document.createElement('div');
      title.className = 'event-title';
      title.textContent = ev.title;
      const meta = document.createElement('div');
      meta.className = 'event-meta';
      const kind = document.createElement('span');
      kind.className = `kind ${ev.kind}`;
      kind.textContent = KIND_TEXT[ev.kind] || 'Other';
      const bits = [ev.next ? whenText(ev) : 'Past', fmtHHMM(ev.time), REPEAT_TEXT[ev.repeat]].filter(Boolean);
      const info = document.createElement('span');
      info.textContent = bits.join(' · ');
      meta.append(kind, info);
      if (ev.next && ev.daysAway <= 1) {
        const badge = document.createElement('span');
        badge.className = 'badge-soon';
        badge.textContent = ev.daysAway === 0 ? 'Today!' : 'Tomorrow';
        meta.appendChild(badge);
      }
      body.append(title, meta);

      const actions = document.createElement('div');
      actions.className = 'event-actions';
      const mk = (text, fn, cls = 'btn small ghost') => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = cls;
        b.textContent = text;
        b.addEventListener('click', fn);
        return b;
      };
      actions.append(
        mk('Preview', () => api.preview('event', ev.id)),
        mk('Edit', () => editEvent(ev)),
        mk('Delete', async () => {
          if (!confirm(`Delete "${ev.title}"?`)) return;
          state = await api.deleteEvent(ev.id);
          renderEvents();
          renderUpNext();
          toast('Deleted');
        })
      );
      li.append(when, body, actions);
      list.appendChild(li);
    }
  }

  // ---- render loop ---------------------------------------------------------------

  function renderLive() {
    renderCharacters();
    renderHero();
    renderStatus();
    renderTiles();
    renderCharts();
    renderUpNext();
  }

  let eventsSig = '';
  api.onUpdate((s) => {
    state = s;
    renderLive();
    const sig = JSON.stringify(s.upcoming.map((e) => [e.id, e.next]));
    if (sig !== eventsSig) {
      eventsSig = sig;
      renderEvents();
    }
  });

  (async function init() {
    state = await api.getState();
    eventsSig = JSON.stringify(state.upcoming.map((e) => [e.id, e.next]));
    fillSettings();
    resetForm();
    renderLive();
    renderEvents();
  })();
})();
