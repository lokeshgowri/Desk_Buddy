// "My own picture": a realistic character from the user's own image.
// Best with a PNG cut-out (transparent background) or a walking GIF/WebP, which
// keeps animating on its own. Wrapped in an <svg> so the popup can treat it like
// the drawn characters (walking / facing-left / data-mood).

(function () {
  // Your photo, cut out once with tools/cutout.py. Face and expression are left exactly as in the photo.
  // Both the popup and the dashboard pages sit in src/renderer/<page>/, so this relative path works for both.
  const DEFAULT_SRC = '../shared/characters/assets/me.png';
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

  // Where the photo is cut at the hips, in the SVG's units. The picture is drawn
  // 252 units tall from y=4, so a full-length photo's hips sit about 59% down
  // (measured on the built-in photo: hip line at 505 of 853 px). Animated
  // pictures (GIF) move on their own and are drawn whole.
  const HIP_Y = 4 + 252 * 0.592;
  // One leg with its shoe, traced on the built-in photo (photo px -> SVG units:
  // x = 47.6 + px * 0.2954, y = 4 + px * 0.2954). Other full-length photos get
  // roughly the same shape.
  const ONE_LEG = 'M66,150 L119.1,150 L112,184 L110.8,224 L114.4,233 L114.4,262 L79.5,262 L79.5,237.4 L89,228.5 L92.5,184 Z';

  function svg(p = 'c', mood = 'idle', opts = {}) {
    const src = window.BuddyCharacters.custom.src;
    const viewBox = opts.crop === 'head' ? '45 0 110 110' : '0 0 200 270';
    const animated = /\.gif(\?|$)/i.test(src || '');
    const image = (extra = '') =>
      `<image href="${esc(src)}" x="0" y="4" width="200" height="252" preserveAspectRatio="xMidYMax meet"${extra}/>`;
    let body;
    if (!src) {
      body = `<text x="100" y="140" text-anchor="middle" font-size="14" fill="#7a6656">Choose a picture in Settings</text>`;
    } else if (animated) {
      body = image(' class="c-img"');
    } else {
      // A photo can't bend its knees, so it walks like a cut-out puppet: the
      // real legs swing from the hip, and a darker copy of them swings the
      // other way behind as the far leg. Standing still it is the photo as is.
      // Standing: the photo's own legs, untouched. Walking: one leg's width
      // (with the shoe) swings as the near leg and a darker copy as the far leg.
      body = `
    <g class="c-leg-still">${image(` clip-path="url(#${p}-legs)"`)}</g>
    <g class="c-leg c-leg-far">${image(` clip-path="url(#${p}-leg)"`)}</g>
    <g class="c-leg c-leg-near">${image(` clip-path="url(#${p}-leg)"`)}</g>
    ${image(` class="c-img" clip-path="url(#${p}-top)"`)}`;
    }
    return `
<svg class="cutout" data-mood="${mood}" viewBox="${viewBox}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <defs>
    <clipPath id="${p}-top"><rect x="-50" y="-50" width="300" height="${HIP_Y + 52}"/></clipPath>
    <clipPath id="${p}-legs"><rect x="-50" y="${HIP_Y - 1}" width="300" height="200"/></clipPath>
    <clipPath id="${p}-leg"><path d="${ONE_LEG}"/></clipPath>
  </defs>
  <ellipse class="c-shadow" cx="100" cy="258" rx="46" ry="6" fill="#2e2a24" opacity=".22"/>
  <g class="c-body hit">${body}</g>
  <g class="fx fx-sparkle" fill="#f6c95e">
    <path class="spark k1" d="M168,40 l3,-9 l3,9 l9,3 l-9,3 l-3,9 l-3,-9 l-9,-3 Z"/>
    <path class="spark k2" d="M30,40 l2,-6 l2,6 l6,2 l-6,2 l-2,6 l-2,-6 l-6,-2 Z"/>
  </g>
</svg>`;
  }

  window.BuddyCharacters = window.BuddyCharacters || {};
  window.BuddyCharacters.custom = { svg, label: 'My own picture', defaultSrc: DEFAULT_SRC, src: DEFAULT_SRC };
})();
