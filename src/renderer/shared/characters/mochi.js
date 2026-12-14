// Mochi: a little round forest spirit with a two-leaf sprout.
// One SVG holds every pose; the `data-mood` attribute on <svg> (see mochi.css)
// decides which eyes, mouth, arms and props are visible and how they move.
//
// Moods: hello | water | break | lunch | celebrate | notice | sleepy | yay

(function () {
  const INK = '#5b4334';

  function svg(p = 'm', mood = 'hello') {
    return `
<svg class="mochi" data-mood="${mood}" viewBox="0 0 220 220" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <defs>
    <radialGradient id="${p}-body" cx="42%" cy="34%" r="74%">
      <stop offset="0" stop-color="#fffdf8"/>
      <stop offset=".6" stop-color="#fff1d8"/>
      <stop offset="1" stop-color="#efd3ab"/>
    </radialGradient>
    <linearGradient id="${p}-leaf" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#c2e5a0"/>
      <stop offset="1" stop-color="#6fa35f"/>
    </linearGradient>
    <linearGradient id="${p}-hill" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#b3da92"/>
      <stop offset="1" stop-color="#78a85d"/>
    </linearGradient>
    <radialGradient id="${p}-balloon" cx="35%" cy="30%" r="75%">
      <stop offset="0" stop-color="#ffdbe0"/>
      <stop offset="1" stop-color="#ec8d9b"/>
    </radialGradient>
    <filter id="${p}-ink" x="-5%" y="-5%" width="110%" height="110%">
      <feTurbulence type="fractalNoise" baseFrequency="0.04" numOctaves="2" seed="7" result="n"/>
      <feDisplacementMap in="SourceGraphic" in2="n" scale="2" xChannelSelector="R" yChannelSelector="G"/>
    </filter>
    <clipPath id="${p}-glass"><path d="M173,117 L199,117 L195.5,163 Q195,166 192,166 L180,166 Q177,166 176.5,163 Z"/></clipPath>
  </defs>

  <!-- the little hill Mochi stands on -->
  <g class="ground">
    <path d="M0,220 L0,207 Q36,193 110,195 Q184,193 220,207 L220,220 Z" fill="url(#${p}-hill)"/>
    <g stroke="#5f8f4a" stroke-width="2" stroke-linecap="round" fill="none">
      <path d="M18,206 q2,-9 5,-1"/><path d="M48,199 q1,-8 4,0"/><path d="M168,199 q2,-9 4,-1"/>
      <path d="M203,206 q1,-8 4,-1"/><path d="M150,197 q-2,-7 2,-1"/>
    </g>
    <g class="flower">
      <circle cx="30" cy="203" r="3.4" fill="#fff"/><circle cx="36" cy="203" r="3.4" fill="#fff"/>
      <circle cx="33" cy="199" r="3.4" fill="#fff"/><circle cx="33" cy="207" r="3.4" fill="#fff"/>
      <circle cx="33" cy="203" r="2.6" fill="#f6c95e"/>
    </g>
    <g class="flower">
      <circle cx="190" cy="205" r="3" fill="#ffe1ea"/><circle cx="195" cy="205" r="3" fill="#ffe1ea"/>
      <circle cx="192.5" cy="201.5" r="3" fill="#ffe1ea"/><circle cx="192.5" cy="208.5" r="3" fill="#ffe1ea"/>
      <circle cx="192.5" cy="205" r="2.2" fill="#f6c95e"/>
    </g>
  </g>
  <ellipse class="shadow" cx="110" cy="199" rx="50" ry="6.5" fill="#3e5a2e" opacity=".25"/>

  <!-- props that sit on the ground -->
  <g class="prop prop-break">
    <path d="M24,182 h32 v9 q0,11 -16,11 q-16,0 -16,-11 Z" fill="#f4cfa9" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>
    <path d="M56,184.5 q8,0 8,6 q0,6 -8.5,5.5" fill="none" stroke="${INK}" stroke-width="2.2"/>
    <path d="M26,183 h28" stroke="#9c6b47" stroke-width="3" stroke-linecap="round"/>
    <path class="steam s1" d="M33,175 q-4,-6 0,-11 q4,-5 0,-11" fill="none" stroke="#b9c7cf" stroke-width="2.4" stroke-linecap="round"/>
    <path class="steam s2" d="M45,175 q-4,-6 0,-11 q4,-5 0,-11" fill="none" stroke="#b9c7cf" stroke-width="2.4" stroke-linecap="round"/>
  </g>
  <g class="prop prop-lunch-bowl">
    <path d="M18,184 Q18,204 41,204 Q64,204 64,184 Z" fill="#d97c64" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>
    <path d="M22,190 Q41,196 60,190" fill="none" stroke="#f3b9a6" stroke-width="2.4" stroke-linecap="round"/>
    <path d="M20,184 Q41,170 62,184 Z" fill="#fffdf6" stroke="${INK}" stroke-width="2"/>
    <path d="M48,182 L74,164 M53,184 L78,168" stroke="#8b5a3c" stroke-width="2.6" stroke-linecap="round"/>
    <path class="steam s1" d="M33,170 q-4,-6 0,-11 q4,-5 0,-11" fill="none" stroke="#b9c7cf" stroke-width="2.4" stroke-linecap="round"/>
    <path class="steam s2" d="M44,168 q-4,-6 0,-11 q4,-5 0,-11" fill="none" stroke="#b9c7cf" stroke-width="2.4" stroke-linecap="round"/>
  </g>

  <g class="land"><g class="hop"><g class="bod hit">
    <!-- balloon (behind everything else on the body) -->
    <g class="prop prop-celebrate">
      <path d="M176,146 C190,126 178,108 194,90" fill="none" stroke="#8a6f5a" stroke-width="1.6"/>
      <g class="balloon">
        <ellipse cx="196" cy="66" rx="17" ry="21" fill="url(#${p}-balloon)" stroke="#c46d79" stroke-width="2"/>
        <path d="M192,88 L196,86 L200,88 Z" fill="#c46d79"/>
        <ellipse cx="190" cy="57" rx="4" ry="7" fill="#fff" opacity=".55" transform="rotate(20 190 57)"/>
      </g>
    </g>

    <!-- arms sit behind the body, so only the paw peeks out -->
    <g class="arm-l"><ellipse cx="46" cy="150" rx="10" ry="15" transform="rotate(35 46 150)" fill="#fff4de" stroke="${INK}" stroke-width="3"/></g>
    <g class="arm-r"><ellipse cx="174" cy="150" rx="10" ry="15" transform="rotate(-35 174 150)" fill="#fff4de" stroke="${INK}" stroke-width="3"/></g>

    <g filter="url(#${p}-ink)">
      <path class="body" d="M110,62 C150,62 172,100 172,140 C172,178 146,198 110,198 C74,198 48,178 48,140 C48,100 70,62 110,62 Z"
            fill="url(#${p}-body)" stroke="${INK}" stroke-width="3.2" stroke-linejoin="round"/>
    </g>
    <ellipse cx="110" cy="166" rx="40" ry="25" fill="#fffdf8" opacity=".6"/>

    <g class="sprout">
      <path d="M110,65 C108.5,55 111.5,47 110,37" fill="none" stroke="#4e7d46" stroke-width="3.6" stroke-linecap="round"/>
      <path d="M110,39 C100,27 84,24 73,30 C83,41 99,43 110,39 Z" fill="url(#${p}-leaf)" stroke="#4e7d46" stroke-width="2.2" stroke-linejoin="round"/>
      <path d="M110,39 C99,34 88,31 78,31" fill="none" stroke="#4e7d46" stroke-width="1.2" opacity=".6"/>
      <path d="M110,37 C118,21 136,15 151,20 C143,35 125,41 110,37 Z" fill="url(#${p}-leaf)" stroke="#4e7d46" stroke-width="2.2" stroke-linejoin="round"/>
      <path d="M110,37 C122,30 134,25 147,21" fill="none" stroke="#4e7d46" stroke-width="1.2" opacity=".6"/>
    </g>

    <!-- face -->
    <ellipse class="cheek" cx="72" cy="139" rx="11" ry="6.5" fill="#f4a3a3" opacity=".6"/>
    <ellipse class="cheek" cx="148" cy="139" rx="11" ry="6.5" fill="#f4a3a3" opacity=".6"/>
    <g class="eyes-open">
      <ellipse cx="88" cy="122" rx="8.5" ry="10.5" fill="#2b211c"/>
      <ellipse cx="132" cy="122" rx="8.5" ry="10.5" fill="#2b211c"/>
      <circle cx="91.5" cy="117" r="3.3" fill="#fff"/><circle cx="135.5" cy="117" r="3.3" fill="#fff"/>
      <circle cx="85" cy="127" r="1.5" fill="#fff" opacity=".9"/><circle cx="129" cy="127" r="1.5" fill="#fff" opacity=".9"/>
    </g>
    <g class="eyes-happy" fill="none" stroke="#2b211c" stroke-width="3.6" stroke-linecap="round">
      <path d="M79,125 Q88,113 97,125"/><path d="M123,125 Q132,113 141,125"/>
    </g>
    <g class="eyes-sleepy" fill="none" stroke="#2b211c" stroke-width="3.4" stroke-linecap="round">
      <path d="M79,122 Q88,129 97,122"/><path d="M123,122 Q132,129 141,122"/>
    </g>
    <path class="mouth-smile" d="M103,138 Q110,145 117,138" fill="none" stroke="${INK}" stroke-width="2.8" stroke-linecap="round"/>
    <g class="mouth-open">
      <path d="M102,136 Q110,152 118,136 Z" fill="#c9605e" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/>
      <ellipse cx="110" cy="144.5" rx="4" ry="2.2" fill="#f29c9c"/>
    </g>
    <ellipse class="mouth-o" cx="110" cy="141" rx="4.2" ry="5.2" fill="#c9605e" stroke="${INK}" stroke-width="2.2"/>

    <ellipse cx="86" cy="196" rx="15" ry="7.5" fill="#fff4de" stroke="${INK}" stroke-width="3"/>
    <ellipse cx="134" cy="196" rx="15" ry="7.5" fill="#fff4de" stroke="${INK}" stroke-width="3"/>

    <!-- things Mochi holds -->
    <g class="prop prop-water">
      <path d="M172,116 L200,116 L196.5,164 Q196,168 192,168 L180,168 Q176,168 175.5,164 Z" fill="#eaf6ff" fill-opacity=".75" stroke="#5b7a92" stroke-width="2.2" stroke-linejoin="round"/>
      <g clip-path="url(#${p}-glass)">
        <path class="water-wave" d="M150,134 q7,-4 14,0 t14,0 t14,0 t14,0 t14,0 t14,0 V180 H150 Z" fill="#8fd0f2" opacity=".9"/>
      </g>
      <path d="M178,122 L180,158" stroke="#fff" stroke-width="2.6" opacity=".75" stroke-linecap="round"/>
      <path class="drop d1" d="M208,98 q-5,8 0,11 q5,-3 0,-11 Z" fill="#8fd0f2" stroke="#5b7a92" stroke-width="1.4"/>
      <path class="drop d2" d="M164,96 q-4,6.5 0,9 q4,-2.5 0,-9 Z" fill="#8fd0f2" stroke="#5b7a92" stroke-width="1.4"/>
    </g>
    <g class="prop prop-lunch">
      <path d="M186,110 Q190,110 194,116 L209,147 Q211,156 202,157 L170,157 Q161,156 163,147 L178,116 Q182,110 186,110 Z" fill="#fffefa" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/>
      <rect x="175" y="138" width="22" height="19" rx="2" fill="#2f3b31"/>
      <circle cx="181" cy="126" r="1.2" fill="#d9cdb8"/><circle cx="190" cy="130" r="1.2" fill="#d9cdb8"/><circle cx="186" cy="121" r="1.2" fill="#d9cdb8"/>
    </g>
    <g class="prop prop-notice">
      <rect x="166" y="126" width="40" height="28" rx="3.5" fill="#fff6e6" stroke="${INK}" stroke-width="2.2"/>
      <path d="M167,128 L186,142 L205,128" fill="none" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>
      <path d="M186,148 c-5,-4 -7,-6 -7,-8.5 a3,3 0 0 1 7,-1 a3,3 0 0 1 7,1 c0,2.5 -2,4.5 -7,8.5 Z" fill="#ec8d9b"/>
    </g>
    <g class="hand-r"><ellipse cx="173" cy="150" rx="9" ry="8" fill="#fff4de" stroke="${INK}" stroke-width="2.8"/></g>
  </g></g></g>

  <!-- floating effects -->
  <g class="fx fx-sparkle" fill="#f6c95e">
    <path class="spark k1" d="M40,72 l3,-9 l3,9 l9,3 l-9,3 l-3,9 l-3,-9 l-9,-3 Z"/>
    <path class="spark k2" d="M172,40 l2,-6 l2,6 l6,2 l-6,2 l-2,6 l-2,-6 l-6,-2 Z"/>
    <path class="spark k3" d="M58,36 l1.5,-4.5 l1.5,4.5 l4.5,1.5 l-4.5,1.5 l-1.5,4.5 l-1.5,-4.5 l-4.5,-1.5 Z"/>
  </g>
  <g class="fx fx-zzz" fill="#7d8fb8" font-weight="700">
    <text class="z z1" x="150" y="76" font-size="18">z</text>
    <text class="z z2" x="164" y="58" font-size="22">z</text>
    <text class="z z3" x="180" y="38" font-size="26">Z</text>
  </g>
</svg>`;
  }

  window.BuddyCharacters = window.BuddyCharacters || {};
  window.BuddyCharacters.mochi = { svg, label: 'Mochi the forest spirit' };
})();
