// Generates the placeholder home-screen icons: the game's navy-and-gold jet on an opaque sky square.
// Node built-ins only (hand-written PNG encoder). Run: npm run icons
// Shapes mirror drawPlane() in js/main.js, in the same colors. No lettering or insignia.
import { deflateSync } from 'node:zlib';
import { writeFileSync, mkdirSync } from 'node:fs';

const SKY = [0x6e, 0xc6, 0xff];
const NAVY = [0x1d, 0x3f, 0x91];
const NAVY_DARK = [0x14, 0x2d, 0x6b];
const GOLD = [0xf7, 0xc6, 0x41];

// Jet outline in plane units (s = 1), same coordinates as drawPlane().
const q = (p0, c, p1, n = 10) => {
  const out = [];
  for (let i = 1; i <= n; i++) {
    const t = i / n;
    out.push([(1 - t) ** 2 * p0[0] + 2 * (1 - t) * t * c[0] + t * t * p1[0], (1 - t) ** 2 * p0[1] + 2 * (1 - t) * t * c[1] + t * t * p1[1]]);
  }
  return out;
};
const SHAPES = [
  [NAVY_DARK, [[-0.6, -0.18], [-1.1, -0.9], [-1.32, -0.9], [-1.4, -0.18]]],
  [NAVY, [[1.8, 0.06], ...q([1.8, 0.06], [1.35, -0.2], [0.9, -0.24]), [-1.25, -0.26], [-1.62, -0.14], [-1.62, 0.2], [-1.1, 0.3], [0.7, 0.3], ...q([0.7, 0.3], [1.35, 0.26], [1.8, 0.06])]],
  [GOLD, [[1.55, 0.08], [-1.6, 0.04], [-1.6, 0.13], [1.35, 0.17]]],
  [NAVY_DARK, [[0.35, 0.18], [-0.35, 0.18], [-0.45, 0.34], [0.25, 0.34]]],
  [NAVY, [[-0.75, -0.22], [-1.25, -1.0], [-1.52, -1.0], [-1.58, -0.2]]],
  [GOLD, [[-1.19, -0.9], [-1.25, -1.0], [-1.52, -1.0], [-1.53, -0.9]]],
  [GOLD, [[0.45, 0.2], [-0.85, 0.55], [-1.1, 0.55], [-0.55, 0.2]]],
  [NAVY_DARK, [[-1.15, 0.18], [-1.55, 0.4], [-1.7, 0.4], [-1.4, 0.18]]],
];

function inside(poly, x, y) {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i];
    const [xj, yj] = poly[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c;
  }
  return c;
}

function render(size) {
  // Jet bounds: x -1.7..1.8, y -1.0..0.55. Fit the width into 76% of the square, centered.
  const scale = (size * 0.76) / 3.5;
  const cx = size / 2 - 0.05 * scale;
  const cy = size / 2 + 0.225 * scale;
  const SS = 3;
  const px = Buffer.alloc(size * size * 3);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let r = 0, g = 0, b = 0;
      for (let sy = 0; sy < SS; sy++) {
        for (let sx = 0; sx < SS; sx++) {
          const ux = (x + (sx + 0.5) / SS - cx) / scale;
          const uy = (y + (sy + 0.5) / SS - cy) / scale;
          let col = SKY;
          for (const [c, poly] of SHAPES) if (inside(poly, ux, uy)) col = c;
          r += col[0]; g += col[1]; b += col[2];
        }
      }
      const o = (y * size + x) * 3;
      const n = SS * SS;
      px[o] = Math.round(r / n); px[o + 1] = Math.round(g / n); px[o + 2] = Math.round(b / n);
    }
  }
  return px;
}

const crcTable = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
function crc32(buf) {
  let c = 0xffffffff;
  for (const b of buf) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}
function png(size, rgb) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // RGB, no alpha: fully opaque
  const raw = Buffer.alloc((size * 3 + 1) * size);
  for (let y = 0; y < size; y++) {
    raw[y * (size * 3 + 1)] = 0;
    rgb.copy(raw, y * (size * 3 + 1) + 1, y * size * 3, (y + 1) * size * 3);
  }
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

mkdirSync(new URL('../img/icons/', import.meta.url), { recursive: true });
for (const size of [180, 512]) {
  writeFileSync(new URL(`../img/icons/icon-${size}.png`, import.meta.url), png(size, render(size)));
  console.info(`wrote img/icons/icon-${size}.png`);
}
