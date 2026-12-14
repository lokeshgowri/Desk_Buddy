// The hoodie buddy: an illustrated character drawn from the user's photo:
// wavy black hair, short beard, black jacket over a white hoodie with a red band,
// black pants and white sneakers. Faces right; limbs are separate groups so
// walker.css can swing them in a walk cycle.
//
// Classes the popup toggles on <svg>: walking, talking, facing-left
// Moods (data-mood): idle | hello | water | break | lunch | celebrate | notice | sleepy | yay

(function () {
  const INK = '#2f231d';
  const SKIN = '#e3ab85';
  const SKIN_SHADE = '#cf9670';
  const HAIR = '#1f1b1d';
  const HAIR_HI = '#4a4248';
  const JACKET = '#2a2a30';
  const JACKET_HI = '#3f3f47';
  const HOODIE = '#f4f2ec';
  const HOODIE_SHADE = '#dcd8cf';
  const PANTS = '#24252a';
  const RED = '#d8434a';

  function leg(dx) {
    return `<g transform="translate(${dx} 0)">
      <path d="M65,180 L88,180 L86.5,242 L68.5,242 Z" fill="${PANTS}" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>
      <path d="M78,192 L77.5,236" stroke="#3a3b42" stroke-width="1.5" stroke-linecap="round"/>
      <path d="M65.5,239 L88.5,239 C97,239 103,243 103,249 L103,252 L63.5,252 C63,247 63.8,242 65.5,239 Z" fill="#fbfbf8" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>
      <path d="M62.8,250.5 H103.6 V255 Q103.6,256.5 102,256.5 H64 Q62.8,256.5 62.8,255 Z" fill="#c9a77a" stroke="${INK}" stroke-width="1.6" stroke-linejoin="round"/>
      <path d="M64.6,241 H70 V249 H64.2 Z" fill="${RED}"/>
      <path d="M80,242 h6 M82,245 h6" stroke="#c7c7c2" stroke-width="1.4" stroke-linecap="round"/>
    </g>`;
  }

  function svg(p = 'w', mood = 'idle', opts = {}) {
    const viewBox = opts.crop === 'head' ? '50 0 90 90' : '0 0 200 270';
    return `
<svg class="walker" data-mood="${mood}" viewBox="${viewBox}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <defs>
    <clipPath id="${p}-glass"><path d="M114,159 L129,159 L127.2,180 Q126.8,182.4 124.6,182.4 L118.4,182.4 Q116.2,182.4 115.8,180 Z"/></clipPath>
  </defs>

  <ellipse class="w-shadow" cx="88" cy="256" rx="40" ry="5.5" fill="#2e2a24" opacity=".2"/>

  <g class="w-body hit">
    <!-- far arm, behind the body -->
    <g class="arm-l">
      <path d="M53,114 C50,132 48,150 49.5,167 L62.5,168.5 C64,152 66,134 69,118 Z" fill="${JACKET}" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>
      <path d="M49,163 L63,164.5 L62.5,171 L49,169.5 Z" fill="#1e1e22" stroke="${INK}" stroke-width="1.6" stroke-linejoin="round"/>
      <ellipse cx="55.5" cy="177" rx="6.8" ry="7.8" fill="${SKIN}" stroke="${INK}" stroke-width="1.8"/>
    </g>

    <g class="leg-l">${leg(0)}</g>
    <g class="leg-r">${leg(24)}</g>

    <!-- jacket + hoodie -->
    <g class="torso">
      <path d="M56,118 C57,107 70,102 88,102 C106,102 119,107 120,118 L122,178 C122,184 116,188 108,188 L70,188 C61,188 55,184 55,178 Z" fill="${JACKET}" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>
      <path d="M60,120 C59,140 58.5,160 58,176" stroke="${JACKET_HI}" stroke-width="1.6" fill="none" stroke-linecap="round"/>
      <path d="M62,124 H79 V131 H62 Z" fill="#33333a" stroke="#18181b" stroke-width="1.2"/>
      <circle cx="70.5" cy="128" r="1.3" fill="#6a6a72"/>
      <path d="M85,104 C95,103 104,104 110,107 L112,182 L83,182 Z" fill="${HOODIE}" stroke="${INK}" stroke-width="1.6" stroke-linejoin="round"/>
      <path d="M85,104 L83,182 L88.5,182 L90,106 Z" fill="${HOODIE_SHADE}"/>
      <path d="M84,140 L111.5,138 L111.8,152 L84,154 Z" fill="${RED}"/>
      <path class="band-text" d="M89,142.5 l2,6 l2,-6 M95.5,142.3 v6 h3.4" stroke="#fff" stroke-width="1.3" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M93,112 C92,120 92,126 91,132 M101,112 C102,118 102,124 103,130" stroke="#bdb7aa" stroke-width="1.6" fill="none" stroke-linecap="round"/>
      <circle cx="91" cy="133.5" r="1.5" fill="#bdb7aa"/><circle cx="103" cy="131.5" r="1.5" fill="#bdb7aa"/>
      <path d="M109,105 C115,107 119.5,111 120,118 L122,178 C122,183 118,187 113,188 Z" fill="${JACKET}" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/>
      <circle cx="80.6" cy="126" r="1.6" fill="#6a6a72"/><circle cx="80.3" cy="146" r="1.6" fill="#6a6a72"/><circle cx="80" cy="166" r="1.6" fill="#6a6a72"/>
      <path d="M57,179 H82 M114,180.5 H121" stroke="#18181b" stroke-width="1.4" stroke-linecap="round"/>
    </g>

    <!-- neck + hood -->
    <path d="M80,86 L98,86 L99,108 L80,108 Z" fill="${SKIN_SHADE}" stroke="${INK}" stroke-width="1.6"/>
    <path d="M66,104 C70,94 84,95 90,103 C97,95 112,95 114,104 C113,113 102,118 91,117 C78,118 66,114 66,104 Z" fill="${HOODIE}" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/>
    <path d="M74,104 C80,99 87,101 90,106 C95,100 104,99 108,104 C104,110 96,112 90,111 C84,112 77,110 74,104 Z" fill="${HOODIE_SHADE}"/>

    <!-- head -->
    <g class="head">
      <ellipse cx="64.5" cy="66" rx="6.2" ry="9" fill="${SKIN}" stroke="${INK}" stroke-width="1.8"/>
      <path d="M63,61 q3,4 0,9" stroke="${SKIN_SHADE}" stroke-width="1.6" fill="none" stroke-linecap="round"/>
      <path d="M63,50 C63,31 79,22 95,23 C113,24 123,40 122,58 C121,77 113,93 97,97.5 C85,100.5 73,95 67,84 C63.5,76 63,62 63,50 Z" fill="${SKIN}" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>
      <path d="M66,60 C66,74 70,86 80,93 C72,92 66,84 64.5,74 Z" fill="${SKIN_SHADE}" opacity=".55"/>
      <!-- short beard & moustache -->
      <path d="M68,79 C73,91 85,99 97,98 C109,96.5 117,87.5 120,77 C115,83.5 109,87.5 101,88.5 C92,89.5 84,87.5 76,82 Z" fill="#3b2a22" opacity=".26"/>
      <path d="M98.5,76.5 C103,73.8 110,73.8 115,76.5 C110,78 103,78 98.5,76.5 Z" fill="#2e211b" opacity=".6"/>
      <path d="M101.5,90.5 q5,3.5 10.5,-1" stroke="#2e211b" stroke-width="2" opacity=".35" fill="none" stroke-linecap="round"/>
      <ellipse cx="98" cy="70.5" rx="6" ry="3" fill="#e8846f" opacity=".28"/>
      <ellipse cx="117.5" cy="69" rx="3" ry="2.4" fill="#e8846f" opacity=".25"/>

      <g class="eyes-open">
        <ellipse cx="91" cy="60" rx="3.6" ry="4.8" fill="#1d1512"/>
        <ellipse cx="110" cy="59.5" rx="3.4" ry="4.6" fill="#1d1512"/>
        <circle cx="92.2" cy="58.1" r="1.35" fill="#fff"/><circle cx="111.1" cy="57.7" r="1.25" fill="#fff"/>
      </g>
      <g class="eyes-happy" fill="none" stroke="#1d1512" stroke-width="2.6" stroke-linecap="round">
        <path d="M86.5,61.5 q4.5,-5.5 9,0"/><path d="M105.8,61 q4.2,-5.5 8.5,0"/>
      </g>
      <g class="eyes-sleepy" fill="none" stroke="#1d1512" stroke-width="2.6" stroke-linecap="round">
        <path d="M86.5,60 q4.5,3 9,0"/><path d="M105.8,59.5 q4.2,3 8.5,0"/>
      </g>
      <path d="M84,50.5 q7,-4.5 13.5,-1.5 M104.5,48.5 q6,-3 11,0.5" stroke="${HAIR}" stroke-width="3.4" fill="none" stroke-linecap="round"/>
      <path d="M117.5,62 q4.2,6.2 0.2,9.2" stroke="#b97a58" stroke-width="1.8" fill="none" stroke-linecap="round"/>
      <path class="mouth-smile" d="M100.5,81.5 q7,4.5 13,-1" stroke="#7a3b30" stroke-width="2.2" fill="none" stroke-linecap="round"/>
      <path class="mouth-open" d="M101,80.5 q6.5,9 12.5,-0.5 q-6,1.6 -12.5,0.5 Z" fill="#8a3b36" stroke="#5a2a22" stroke-width="1.4" stroke-linejoin="round"/>
      <ellipse class="mouth-o" cx="107" cy="82" rx="3.2" ry="4" fill="#8a3b36" stroke="#5a2a22" stroke-width="1.2"/>

      <!-- wavy hair, swept up and to the front -->
      <path class="hair" d="M58,60 C53,44 56,26 70,15 C82,5 101,3 114,10 C126,16 132,30 128,43 C126,50 122,52 120,50 C121,44 117,39 111,40 C112,34 106,30 100,33 C98,27 89,27 85,33 C80,29 72,32 71,40 C67,43 66,50 66,57 C64,61 61,63 58,60 Z" fill="${HAIR}" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>
      <path d="M76,16 C84,10 96,9 104,13 M108,15 C116,18 122,24 124,32 M88,8 c3,-4 9,-4 11,1 M64,40 C64,32 68,26 73,22" stroke="${HAIR_HI}" stroke-width="2.2" fill="none" stroke-linecap="round"/>
    </g>

    <!-- near arm, in front; things are held in this hand -->
    <g class="arm-r">
      <g class="held held-water">
        <path d="M113,158 L130,158 L128,180.5 Q127.5,183.5 124.8,183.5 L118.2,183.5 Q115.5,183.5 115,180.5 Z" fill="#eaf6ff" fill-opacity=".8" stroke="#5b7a92" stroke-width="1.8" stroke-linejoin="round"/>
        <g clip-path="url(#${p}-glass)"><path class="water-wave" d="M98,166 q4,-2.5 8,0 t8,0 t8,0 t8,0 t8,0 t8,0 V190 H98 Z" fill="#8fd0f2"/></g>
        <path d="M117,162 L118,177" stroke="#fff" stroke-width="2" opacity=".8" stroke-linecap="round"/>
      </g>
      <g class="held held-lunch">
        <path d="M121.5,149 Q124,149 126.5,153 L135,170 Q136.5,176 130.5,176.5 L112.5,176.5 Q106.5,176 108,170 L116.5,153 Q119,149 121.5,149 Z" fill="#fffefa" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/>
        <rect x="115" y="164" width="13" height="12.5" rx="1.5" fill="#2f3b31"/>
      </g>
      <g class="held held-notice">
        <rect x="109" y="156" width="26" height="18" rx="2.5" fill="#fff6e6" stroke="${INK}" stroke-width="1.8"/>
        <path d="M110,157.5 L122,166.5 L134,157.5" fill="none" stroke="${INK}" stroke-width="1.6" stroke-linejoin="round"/>
        <path d="M122,171 c-3.4,-2.6 -4.6,-4 -4.6,-5.6 a2,2 0 0 1 4.6,-0.7 a2,2 0 0 1 4.6,0.7 c0,1.6 -1.2,3 -4.6,5.6 Z" fill="#ec8d9b"/>
      </g>
      <path d="M108,118 C111,134 113,152 114.5,168.5 L127.5,167 C129,150 127,132 124,114 Z" fill="${JACKET}" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>
      <path d="M114,164.5 L128,163 L128,169.5 L114.5,171 Z" fill="#1e1e22" stroke="${INK}" stroke-width="1.6" stroke-linejoin="round"/>
      <ellipse cx="121.5" cy="177" rx="6.8" ry="7.8" fill="${SKIN}" stroke="${INK}" stroke-width="1.8"/>
    </g>
  </g>

  <g class="fx fx-sparkle" fill="#f6c95e">
    <path class="spark k1" d="M150,40 l3,-9 l3,9 l9,3 l-9,3 l-3,9 l-3,-9 l-9,-3 Z"/>
    <path class="spark k2" d="M40,30 l2,-6 l2,6 l6,2 l-6,2 l-2,6 l-2,-6 l-6,-2 Z"/>
    <path class="spark k3" d="M165,80 l1.5,-4.5 l1.5,4.5 l4.5,1.5 l-4.5,1.5 l-1.5,4.5 l-1.5,-4.5 l-4.5,-1.5 Z"/>
  </g>
  <g class="fx fx-zzz" fill="#7d8fb8" font-weight="700">
    <text class="z z1" x="128" y="40" font-size="16">z</text>
    <text class="z z2" x="140" y="24" font-size="20">z</text>
    <text class="z z3" x="154" y="8" font-size="24">Z</text>
  </g>
</svg>`;
  }

  window.BuddyCharacters = window.BuddyCharacters || {};
  window.BuddyCharacters.walker = { svg, label: 'Hoodie buddy (from your photo)' };
})();
