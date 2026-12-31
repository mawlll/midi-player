// Piccolo assemblatore e file GBS di prova scritti da noi.
import { writeFileSync } from 'node:fs'; import { pathToFileURL } from 'node:url';
export function gbs({ codice, init = 0x400, play = 0x400, brani = 1, primo = 1, carico = 0x400, sp = 0xDFFF, tma = 0, tac = 0, titolo = 'Prova', autore = 'synth' }) {
  const h = new Uint8Array(0x70 + codice.length), w = (a, v) => { h[a] = v & 255; h[a + 1] = v >> 8; };
  h.set([71, 66, 83, 1, brani, primo]); w(6, carico); w(8, init); w(10, play); w(12, sp); h[14] = tma; h[15] = tac;
  h.set(Buffer.from(titolo), 0x10); h.set(Buffer.from(autore), 0x30); h.set(codice, 0x70); return h;
}
// Assembla: numeri = byte, 'nome:' = etichetta, ['nome'] = indirizzo a 16 bit, ['r', 'nome'] = salto corto.
export function asm(prog, org = 0x400) {
  const et = {}; let a = org; for (const x of prog) if (typeof x === 'string') et[x.slice(0, -1)] = a; else a += Array.isArray(x) ? (x[0] === 'r' ? 1 : 2) : 1;
  const out = []; a = org; for (const x of prog) { if (typeof x === 'string') continue; if (Array.isArray(x)) { if (x[0] === 'r') { out.push((et[x[1]] - a - 1) & 255); a++; } else { out.push(et[x[0]] & 255, et[x[0]] >> 8); a += 2; } } else { out.push(x); a++; } } return { byte: out, et };
}
// Lettore vero: a ogni chiamata conta 8 fotogrammi, poi legge dal banco 2 una riga di 4 altezze.
export function provaGbs() {
  const io = (r, v) => [0x3E, v, 0xE0, r], x = (k, b = 131072) => Math.round(2048 - b / (440 * 2 ** ((k - 69) / 12)));
  const p = asm(['init:', 0xF5, ...io(0x26, 0x80), ...io(0x25, 0xFF), ...io(0x24, 0x77), ...io(0x1A, 0), 0x21, ['onda'], 0x0E, 0x30, 0x06, 16, 'copia:', 0x2A, 0xE2, 0x0C, 0x05, 0x20, ['r', 'copia'],
    0xF1, 0xEA, 0x00, 0xC0, 0x3E, 1, 0xEA, 0x01, 0xC0, 0xAF, 0xEA, 0x02, 0xC0, 0xC9,
    'play:', 0x21, 0x01, 0xC0, 0x35, 0xC0, 0x36, 8, 0x3E, 2, 0xEA, 0x00, 0x20,
    // HL = 0x4000 + brano*256 + riga*8
    0xFA, 0x00, 0xC0, 0xC6, 0x40, 0x67, 0xFA, 0x02, 0xC0, 0x3C, 0xE6, 31, 0xEA, 0x02, 0xC0, 0x3D, 0xE6, 31, 0x87, 0x87, 0x87, 0x6F,
    ...io(0x11, 0x80), ...io(0x12, 0xA3), 0x2A, 0xE0, 0x13, 0x2A, 0xE0, 0x14,
    0x2A, 0x47, 0x2A, 0xB7, 0x28, ['r', 'niente'], 0x4F, ...io(0x16, 0x40), ...io(0x17, 0xC5), 0x78, 0xE0, 0x18, 0x79, 0xE0, 0x19, 'niente:',
    ...io(0x1A, 0x80), ...io(0x1C, 0x20), 0x2A, 0xE0, 0x1D, 0x2A, 0xE0, 0x1E, 0x2A, 0xE0, 0x21, 0x7E, 0xE0, 0x22, ...io(0x23, 0x80), 0xC9,
    'onda:', 0x02, 0x46, 0x8A, 0xCE, 0xFF, 0xFE, 0xED, 0xCB, 0xA9, 0x87, 0x65, 0x54, 0x43, 0x32, 0x21, 0x10]);
  const rom = new Uint8Array(0xC000 - 0x400); rom.set(p.byte);
  for (let b = 0; b < 3; b++) for (let i = 0; i < 32; i++) {
    const s = b * 3, a = [[57, 60, 64, 69], [53, 57, 60, 65], [48, 55, 60, 64], [55, 59, 62, 67]][i >> 3].map(k => k + s), m = [76, 0, 74, 72, 77, 0, 76, 72, 74, 0, 72, 69, 71, 0, 74, 79][i >> 1] + (b === 1 ? -12 : 0), w = x(a[0] - 12, 65536), f = x(a[i % 4]), g = m > 0 && !(i & 1) ? x(m + s) : 0;
    rom.set([f & 255, 0x80 | (f >> 8), g & 255, g ? 0x80 | (g >> 8) : 0, w & 255, 0x80 | (w >> 8), i % 4 === 2 ? 0x81 : 0x41, i % 4 === 2 ? 0x51 : 0x10], 0x8000 - 0x400 + b * 256 + i * 8);
  }
  return gbs({ codice: rom, init: p.et.init, play: p.et.play, brani: 3, titolo: 'Brano di prova', autore: 'synth' });
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) writeFileSync(new URL('../web/prova.gbs', import.meta.url), provaGbs());
