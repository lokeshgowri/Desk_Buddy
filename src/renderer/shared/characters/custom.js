// "My own picture": a realistic character from the user's own image.
// Best with a PNG cut-out (transparent background) or a walking GIF/WebP, which
// keeps animating on its own. Wrapped in an <svg> so the popup can treat it like
// the drawn characters (walking / facing-left / data-mood).

(function () {
  // Your photo, cut out once with tools/cutout.py. Face and expression are left exactly as in the photo.
  // Both the popup and the dashboard pages sit in src/renderer/<page>/, so this relative path works for both.
  const DEFAULT_SRC = '../shared/characters/assets/me.png';
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

  function svg(p = 'c', mood = 'idle', opts = {}) {
    const src = window.BuddyCharacters.custom.src;
    const viewBox = opts.crop === 'head' ? '45 0 110 110' : '0 0 200 270';
    const img = src
      ? `<image class="c-img" href="${esc(src)}" x="0" y="4" width="200" height="252" preserveAspectRatio="xMidYMax meet"/>`
      : `<text x="100" y="140" text-anchor="middle" font-size="14" fill="#7a6656">Choose a picture in Settings</text>`;
    return `
<svg class="cutout" data-mood="${mood}" viewBox="${viewBox}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <ellipse class="c-shadow" cx="100" cy="258" rx="46" ry="6" fill="#2e2a24" opacity=".22"/>
  <g class="c-body hit">${img}</g>
  <g class="fx fx-sparkle" fill="#f6c95e">
    <path class="spark k1" d="M168,40 l3,-9 l3,9 l9,3 l-9,3 l-3,9 l-3,-9 l-9,-3 Z"/>
    <path class="spark k2" d="M30,40 l2,-6 l2,6 l6,2 l-6,2 l-2,6 l-2,-6 l-6,-2 Z"/>
  </g>
</svg>`;
  }

  window.BuddyCharacters = window.BuddyCharacters || {};
  window.BuddyCharacters.custom = { svg, label: 'My own picture', defaultSrc: DEFAULT_SRC, src: DEFAULT_SRC };
})();
