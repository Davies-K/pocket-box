// Draws the Pocketbox app icons (a 3×3 grid of pads in the kit's colours on a dark tile) as PNGs.
// Run with: node scripts/make-icons.mjs
import { mkdirSync, writeFileSync } from "node:fs";
import { deflateSync } from "node:zlib";

const PADS = ["#f6e04b", "#efeee6", "#3655d3", "#f3bdcb", "#6f8fea", "#f6ecd3", "#ec6a2c", "#9ccf4e", "#3d8a58"];
const BG = [16, 16, 16];

const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));

/** Is (x, y) inside a rounded rectangle? */
function inRound(x, y, rx, ry, w, h, r) {
  if (x < rx || y < ry || x > rx + w || y > ry + h) return false;
  const cx = Math.min(Math.max(x, rx + r), rx + w - r);
  const cy = Math.min(Math.max(y, ry + r), ry + h - r);
  return (x - cx) ** 2 + (y - cy) ** 2 <= r * r;
}

/**
 * size: output pixels. full: the dark tile fills the square (maskable / Apple, which round it themselves).
 * grid: share of the icon the pad grid takes up.
 */
function draw(size, { full, grid }) {
  const SS = 4; // supersampling for smooth corners
  const px = new Uint8Array(size * size * 4);
  const tileR = full ? 0 : 0.22;
  const g = grid;
  const g0 = (1 - g) / 2;
  const gap = g * 0.06;
  const cell = (g - gap * 2) / 3;
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      let r = 0, gg = 0, b = 0, a = 0;
      for (let sy = 0; sy < SS; sy++)
        for (let sx = 0; sx < SS; sx++) {
          const u = (x + (sx + 0.5) / SS) / size;
          const v = (y + (sy + 0.5) / SS) / size;
          let col = null;
          if (full || inRound(u, v, 0, 0, 1, 1, tileR)) col = BG;
          for (let i = 0; i < 9; i++) {
            const cx = g0 + (i % 3) * (cell + gap);
            const cy = g0 + Math.floor(i / 3) * (cell + gap);
            if (inRound(u, v, cx, cy, cell, cell, cell * 0.16)) {
              col = hex(PADS[i]);
              // a soft shadow along the bottom of each pad, like the real ones
              if (v > cy + cell * 0.9) col = col.map((c) => c * 0.88);
            }
          }
          if (col) {
            r += col[0];
            gg += col[1];
            b += col[2];
            a += 255;
          }
        }
      const n = SS * SS;
      const o = (y * size + x) * 4;
      const cov = a / n / 255;
      px[o] = cov ? r / n / cov : 0;
      px[o + 1] = cov ? gg / n / cov : 0;
      px[o + 2] = cov ? b / n / cov : 0;
      px[o + 3] = a / n;
    }
  return png(size, px);
}

const CRC = new Uint32Array(256).map((_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
const crc = (buf) => {
  let c = 0xffffffff;
  for (const byte of buf) c = CRC[(c ^ byte) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
};
function chunk(type, data) {
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, "ascii");
  data.copy(out, 8);
  out.writeUInt32BE(crc(out.subarray(4, 8 + data.length)), 8 + data.length);
  return out;
}
function png(size, rgba) {
  const raw = Buffer.alloc((size * 4 + 1) * size);
  for (let y = 0; y < size; y++) {
    raw[y * (size * 4 + 1)] = 0;
    Buffer.from(rgba.buffer, y * size * 4, size * 4).copy(raw, y * (size * 4 + 1) + 1);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(raw, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

const out = [
  ["public/icon-192.png", draw(192, { full: false, grid: 0.66 })],
  ["public/icon-512.png", draw(512, { full: false, grid: 0.66 })],
  ["public/icon-maskable-512.png", draw(512, { full: true, grid: 0.56 })], // stays inside the safe zone
  ["src/app/apple-icon.png", draw(180, { full: true, grid: 0.62 })],
  ["src/app/icon.png", draw(64, { full: false, grid: 0.72 })],
  // Chrome extension toolbar and store icons
  ["extension/static/icons/icon-16.png", draw(16, { full: false, grid: 0.8 })],
  ["extension/static/icons/icon-32.png", draw(32, { full: false, grid: 0.76 })],
  ["extension/static/icons/icon-48.png", draw(48, { full: false, grid: 0.72 })],
  ["extension/static/icons/icon-128.png", draw(128, { full: false, grid: 0.68 })],
];
mkdirSync("extension/static/icons", { recursive: true });
for (const [file, buf] of out) {
  writeFileSync(file, buf);
  console.log(file, buf.length, "bytes");
}
