// Writes public/icon-192.png and icon-512.png (a cream leaf on green) with no dependencies.
import { writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';

const crcTable = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
const crc = (buf) => {
  let c = 0xffffffff;
  for (const b of buf) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
};
const chunk = (type, data) => {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type), data]);
  const c = Buffer.alloc(4);
  c.writeUInt32BE(crc(td));
  return Buffer.concat([len, td, c]);
};

function png(size) {
  const bg = [0x2f, 0x6b, 0x3a];
  const fg = [0xf6, 0xf1, 0xe4];
  const raw = Buffer.alloc((size * 3 + 1) * size);
  for (let y = 0; y < size; y++) {
    raw[y * (size * 3 + 1)] = 0;
    for (let x = 0; x < size; x++) {
      // leaf = intersection of two circles, tilted; stem = thin line
      const u = x / size - 0.5;
      const v = y / size - 0.5;
      const a = Math.PI / 4;
      const ru = u * Math.cos(a) - v * Math.sin(a);
      const rv = u * Math.sin(a) + v * Math.cos(a);
      const inLeaf = (ru - 0.13) ** 2 + rv ** 2 < 0.075 && (ru + 0.13) ** 2 + rv ** 2 < 0.075;
      const vein = Math.abs(rv) < 0.008 && Math.abs(ru) < 0.2;
      const stem = Math.abs(rv) < 0.012 && ru > 0.12 && ru < 0.3;
      const c = (inLeaf && !vein) || stem ? fg : bg;
      raw.set(c, y * (size * 3 + 1) + 1 + x * 3);
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // RGB
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

for (const s of [192, 512]) writeFileSync(new URL(`../public/icon-${s}.png`, import.meta.url), png(s));
console.log('icons written');
