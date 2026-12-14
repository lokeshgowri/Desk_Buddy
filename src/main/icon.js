// Draws the character's face as a PNG at any size (tray + window icon),
// so the app needs no binary image files. Shapes are defined on a 64x64 grid
// and supersampled for smooth edges.

const zlib = require('zlib');

const hex = (h, a = 1) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16), a];

function ellipse(cx, cy, rx, ry, rot = 0) {
  const c = Math.cos(-rot);
  const s = Math.sin(-rot);
  return (x, y) => {
    const dx = x - cx;
    const dy = y - cy;
    const u = dx * c - dy * s;
    const v = dx * s + dy * c;
    return (u * u) / (rx * rx) + (v * v) / (ry * ry) <= 1;
  };
}

const rect = (x0, y0, x1, y1) => (x, y) => x >= x0 && x <= x1 && y >= y0 && y <= y1;

// Painter's order: later shapes cover earlier ones.
const ICONS = {
  mochi: [
    [ellipse(32, 39, 26, 23.5), hex('#5b4334')], // outline
    [ellipse(32, 39, 23.5, 21), hex('#fff6e2')], // body
    [ellipse(32, 47, 15, 10), hex('#fffdf6')], // soft belly light
    [rect(30.6, 8, 33.4, 17.5), hex('#4e7d46')], // stem
    [ellipse(23.5, 10, 9.5, 4.6, -0.45), hex('#4e7d46')], // left leaf rim
    [ellipse(23.5, 10, 8, 3.3, -0.45), hex('#8cc37a')], // left leaf
    [ellipse(41, 8.5, 10.5, 5, 0.4), hex('#4e7d46')], // right leaf rim
    [ellipse(41, 8.5, 9, 3.7, 0.4), hex('#9fd08a')], // right leaf
    [ellipse(17.5, 45, 4.6, 2.8), hex('#f4a3a3', 0.85)], // cheeks
    [ellipse(46.5, 45, 4.6, 2.8), hex('#f4a3a3', 0.85)],
    [ellipse(23.5, 39, 3.6, 4.4), hex('#2b211c')], // eyes
    [ellipse(40.5, 39, 3.6, 4.4), hex('#2b211c')],
    [ellipse(24.6, 37.2, 1.3, 1.3), hex('#ffffff')], // eye shine
    [ellipse(41.6, 37.2, 1.3, 1.3), hex('#ffffff')],
  ],
  // Hoodie buddy: wavy black hair, short beard, black jacket over a white hoodie.
  walker: [
    [ellipse(32, 70, 28, 17), hex('#2a2a30')], // jacket shoulders
    [ellipse(34, 63, 8, 10), hex('#f4f2ec')], // hoodie
    [ellipse(31, 24, 23, 19), hex('#1f1b1d')], // hair (back)
    [ellipse(12.5, 36, 4.2, 5.6), hex('#2f231d')], // ear outline
    [ellipse(12.5, 36, 3, 4.4), hex('#e3ab85')], // ear
    [ellipse(33, 36, 20, 21.5), hex('#2f231d')], // face outline
    [ellipse(33, 36, 18.4, 20), hex('#e3ab85')], // face
    [ellipse(34, 47, 13, 7), hex('#3b2a22', 0.22)], // beard shadow
    [ellipse(37, 17.5, 19.5, 9.5, 0.15), hex('#1f1b1d')], // fringe
    [ellipse(21, 21, 9, 8), hex('#1f1b1d')],
    [ellipse(27, 29, 4.2, 1.3), hex('#1f1b1d')], // brows
    [ellipse(40.5, 28.5, 3.8, 1.2), hex('#1f1b1d')],
    [ellipse(27, 36, 2.5, 3.3), hex('#1d1512')], // eyes
    [ellipse(40, 35.6, 2.4, 3.2), hex('#1d1512')],
    [ellipse(27.9, 34.8, 0.9, 0.9), hex('#ffffff')],
    [ellipse(40.9, 34.4, 0.85, 0.85), hex('#ffffff')],
    [ellipse(36.5, 43.4, 4.6, 1.1), hex('#2e211b', 0.6)], // moustache
    [ellipse(36.5, 46.3, 3.8, 1.2), hex('#7a3b30')], // smile
  ],
};

function renderRGBA(size, shapes, ss = 4) {
  const out = Buffer.alloc(size * size * 4);
  const scale = 64 / size;
  for (let py = 0; py < size; py++) {
    for (let px = 0; px < size; px++) {
      let r = 0;
      let g = 0;
      let b = 0;
      let a = 0;
      for (let sy = 0; sy < ss; sy++) {
        for (let sx = 0; sx < ss; sx++) {
          const x = (px + (sx + 0.5) / ss) * scale;
          const y = (py + (sy + 0.5) / ss) * scale;
          // Composite this sample (premultiplied, source-over).
          let cr = 0;
          let cg = 0;
          let cb = 0;
          let ca = 0;
          for (const [inside, col] of shapes) {
            if (!inside(x, y)) continue;
            const sa = col[3];
            cr = col[0] * sa + cr * (1 - sa);
            cg = col[1] * sa + cg * (1 - sa);
            cb = col[2] * sa + cb * (1 - sa);
            ca = sa + ca * (1 - sa);
          }
          r += cr;
          g += cg;
          b += cb;
          a += ca;
        }
      }
      const n = ss * ss;
      const i = (py * size + px) * 4;
      const alpha = a / n;
      out[i] = alpha ? Math.round(r / n / alpha) : 0;
      out[i + 1] = alpha ? Math.round(g / n / alpha) : 0;
      out[i + 2] = alpha ? Math.round(b / n / alpha) : 0;
      out[i + 3] = Math.round(alpha * 255);
    }
  }
  return out;
}

// ---- minimal PNG encoder ----------------------------------------------------

const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (const byte of buf) c = CRC_TABLE[(c ^ byte) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}

function encodePNG(width, height, rgba) {
  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (stride + 1)] = 0; // filter: none
    rgba.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', zlib.deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

/** PNG buffer of the character's icon at `size` x `size` pixels. */
function iconPNG(size, character = 'walker') {
  return encodePNG(size, size, renderRGBA(size, ICONS[character] || ICONS.walker));
}

module.exports = { iconPNG };
