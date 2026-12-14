// Tiny chart kit for the dashboard (no libraries).
// Single-series magnitude charts: one hue, thin marks with 4px rounded data-ends,
// hairline grid, dashed reference line, and a hover/focus tooltip on every mark.

(function () {
  const NS = 'http://www.w3.org/2000/svg';
  const C = {
    bar: '#3f8fcc',
    barHover: '#2c6fa3',
    grid: '#ebe1cf',
    text: '#7a6656',
    strong: '#4a3a2f',
    ref: '#7a6656',
  };

  // ---- shared tooltip -------------------------------------------------------
  let tip = null;
  function tooltip() {
    if (!tip) {
      tip = document.createElement('div');
      tip.className = 'chart-tip';
      tip.setAttribute('role', 'tooltip');
      document.body.appendChild(tip);
    }
    return tip;
  }
  function showTip(title, value, x, y) {
    const t = tooltip();
    t.textContent = '';
    const b = document.createElement('b');
    b.textContent = title;
    const s = document.createElement('span');
    s.textContent = value;
    t.append(b, s);
    t.style.opacity = '1';
    const r = t.getBoundingClientRect();
    const left = Math.max(8, Math.min(window.innerWidth - r.width - 8, x - r.width / 2));
    const top = y - r.height - 10 < 8 ? y + 14 : y - r.height - 10;
    t.style.left = `${left}px`;
    t.style.top = `${top}px`;
  }
  function hideTip() {
    if (tip) tip.style.opacity = '0';
  }

  function node(name, attrs, parent) {
    const e = document.createElementNS(NS, name);
    for (const [k, v] of Object.entries(attrs || {})) e.setAttribute(k, v);
    if (parent) parent.appendChild(e);
    return e;
  }
  function label(parent, x, y, str, anchor, cls) {
    const t = node('text', { x, y, 'text-anchor': anchor, class: cls || 'axis' }, parent);
    t.textContent = str;
    return t;
  }

  /** Column with a 4px rounded top, square at the baseline. */
  function columnPath(x, y, w, h, r = 4) {
    if (h <= 0.5) return '';
    r = Math.min(r, h, w / 2);
    return `M${x},${y + h}V${y + r}Q${x},${y} ${x + r},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${y + h}Z`;
  }

  /**
   * Vertical columns.
   * opts: {
   *   items: [{ label, short, value, tipValue }], height, yMax, yTicks, fmtTick(v),
   *   showX(i) -> bool, ref: { value, label }, labelIndex, fmtValue(v), ariaLabel
   * }
   */
  function columns(container, opts) {
    container.textContent = '';
    const W = Math.max(300, container.clientWidth);
    const H = opts.height || 220;
    const m = { l: 40, r: opts.ref ? 70 : 10, t: 22, b: 28 };
    const pw = W - m.l - m.r;
    const ph = H - m.t - m.b;
    const yMax = opts.yMax;
    const yOf = (v) => m.t + ph - (Math.min(v, yMax) / yMax) * ph;

    const svg = node('svg', { width: W, height: H, viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': opts.ariaLabel || '' }, container);

    for (const t of opts.yTicks) {
      const y = Math.round(yOf(t)) + 0.5;
      node('line', { x1: m.l, x2: W - m.r, y1: y, y2: y, stroke: C.grid, 'stroke-width': 1 }, svg);
      label(svg, m.l - 8, y + 4, opts.fmtTick(t), 'end');
    }

    const n = opts.items.length;
    const slot = pw / n;
    const bw = Math.min(24, Math.max(3, slot - Math.max(2, slot * 0.28)));

    opts.items.forEach((it, i) => {
      const x = m.l + i * slot + (slot - bw) / 2;
      const y = yOf(it.value);
      const bar = node('path', { d: columnPath(x, y, bw, m.t + ph - y), fill: C.bar }, svg);

      if (!opts.showX || opts.showX(i)) label(svg, x + bw / 2, H - 9, it.short ?? it.label, 'middle');
      if (opts.labelIndex === i && it.value > 0) label(svg, x + bw / 2, y - 7, opts.fmtValue(it.value), 'middle', 'value');

      // Hit target: the whole slot, not just the (maybe tiny) bar.
      const hit = node('rect', { x: m.l + i * slot, y: m.t, width: slot, height: ph, fill: 'transparent', tabindex: '0', 'aria-label': `${it.label}: ${it.tipValue}` }, svg);
      const on = () => {
        bar.setAttribute('fill', C.barHover);
        const r = svg.getBoundingClientRect();
        showTip(it.label, it.tipValue, r.left + x + bw / 2, r.top + Math.min(y, m.t + ph - 4));
      };
      const off = () => {
        bar.setAttribute('fill', C.bar);
        hideTip();
      };
      hit.addEventListener('mouseenter', on);
      hit.addEventListener('focus', on);
      hit.addEventListener('mouseleave', off);
      hit.addEventListener('blur', off);
    });

    // Baseline
    node('line', { x1: m.l, x2: W - m.r, y1: m.t + ph + 0.5, y2: m.t + ph + 0.5, stroke: '#d9cbb0', 'stroke-width': 1 }, svg);

    if (opts.ref && opts.ref.value <= yMax) {
      const y = yOf(opts.ref.value);
      node('line', { x1: m.l, x2: W - m.r, y1: y, y2: y, stroke: C.ref, 'stroke-width': 1.5, 'stroke-dasharray': '6 4', 'pointer-events': 'none' }, svg);
      label(svg, W - m.r + 8, y + 4, opts.ref.label, 'start', 'ref');
    }
  }

  /**
   * Horizontal bar list (HTML). rows: [{ name, value, valueText, tipValue }]
   */
  function barList(container, rows, { emptyText } = {}) {
    container.textContent = '';
    if (!rows.length) {
      const p = document.createElement('p');
      p.className = 'empty';
      p.textContent = emptyText || 'Nothing yet.';
      container.appendChild(p);
      return;
    }
    const max = Math.max(...rows.map((r) => r.value)) || 1;
    for (const r of rows) {
      const row = document.createElement('div');
      row.className = 'bar-row';
      row.tabIndex = 0;
      row.setAttribute('aria-label', `${r.name}: ${r.tipValue}`);
      const name = document.createElement('span');
      name.className = 'bar-name';
      name.textContent = r.name;
      name.title = r.name;
      const track = document.createElement('span');
      track.className = 'bar-track';
      const fill = document.createElement('span');
      fill.className = 'bar-fill';
      fill.style.width = `${Math.max(1.5, (r.value / max) * 100)}%`;
      track.appendChild(fill);
      const val = document.createElement('span');
      val.className = 'bar-val';
      val.textContent = r.valueText;
      row.append(name, track, val);
      const on = () => {
        const b = fill.getBoundingClientRect();
        showTip(r.name, r.tipValue, b.right, b.top);
      };
      row.addEventListener('mouseenter', on);
      row.addEventListener('focus', on);
      row.addEventListener('mouseleave', hideTip);
      row.addEventListener('blur', hideTip);
      container.appendChild(row);
    }
  }

  window.MochiCharts = { columns, barList, hideTip };
})();
