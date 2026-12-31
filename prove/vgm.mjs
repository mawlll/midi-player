// Scrive file VGM Game Boy. Passi: [attesa in secondi, registro FFxx, valore]; [attesa] sola per il finale.
import { writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
export function vgm(passi) {
  const c = [0xB3, 0x16, 0x80, 0xB3, 0x15, 0xFF, 0xB3, 0x14, 0x77]; let tot = 0, esatto = 0;
  for (const [att, r, v] of passi) {
    esatto += att * 44100; let n = Math.round(esatto) - tot; tot += n;
    while (n > 0) { const k = Math.min(n, 65535); c.push(0x61, k & 255, k >> 8); n -= k; }
    if (r !== undefined) c.push(0xB3, r - 0x10, v);
  }
  c.push(0x66);
  const h = new Uint8Array(256 + c.length), d = new DataView(h.buffer);
  h.set([86, 103, 109, 32]); d.setUint32(4, h.length - 4, true); d.setUint32(8, 0x171, true); d.setUint32(0x18, tot, true); d.setUint32(0x34, 256 - 0x34, true); d.setUint32(0x80, 4194304, true); h.set(c, 256);
  return h;
}
export function provaVgm() {
  const ev = [], q = .15, x = (k, b = 131072) => Math.round(2048 - b / (440 * 2 ** ((k - 69) / 12)));
  const metti = (t, ...rv) => rv.forEach(([r, v]) => ev.push([t, r, v]));
  const onda = [0x26, 0xAD, 0xFF, 0xEE, 0xDC, 0xCB, 0xAA, 0x98, 0x87, 0x66, 0x54, 0x43, 0x32, 0x21, 0x10, 0x01];
  metti(0, [0x1A, 0], ...onda.map((v, i) => [0x30 + i, v]), [0x1A, 0x80], [0x1C, 0x20]);
  const acc = [[57, 60, 64, 69], [53, 57, 60, 65], [48, 55, 60, 64], [55, 59, 62, 67]], mel = [76, 74, 72, 69, 72, 74, 77, 81, 79, 76, 72, 76, 74, 71, 67, 71];
  for (let i = 0; i < 64; i++) {
    const t = i * q, a = acc[(i >> 4) % 4], f = x(a[i % 4]);
    metti(t, [0x11, 0x40], [0x12, 0xA2], [0x13, f & 255], [0x14, 0x80 | (f >> 8)]);
    if (i % 4 === 0) { const m = x(mel[i >> 2]); metti(t, [0x16, 0xC0], [0x17, 0xC4], [0x18, m & 255], [0x19, 0x80 | (m >> 8)]); }
    if (i % 2 === 0) { const w = x(a[0] - 12 + (i % 4 ? 7 : 0), 65536); metti(t, [0x1D, w & 255], [0x1E, 0x80 | (w >> 8)]); }
    if (i % 2 === 0) metti(t, [0x21, i % 8 === 4 ? 0xA1 : 0x61], [0x22, i % 8 === 4 ? 0x51 : 0x10], [0x23, 0x80]);
  }
  let z = 0; const p = ev.map(([t, r, v]) => { const d = t - z; z = t; return [d, r, v]; }); p.push([64 * q - z]);
  return vgm(p);
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) writeFileSync(new URL('../web/prova.vgm', import.meta.url), provaVgm());
