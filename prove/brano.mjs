// Brano di prova originale (nostro), 4 canali. `node prove/brano.mjs` riscrive web/prova.mid.
import { writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
export const vlq = n => { const r = [n & 127]; while ((n = Math.floor(n / 128))) r.unshift((n & 127) | 128); return r; };
const u32 = n => [n >>> 24, (n >>> 16) & 255, (n >>> 8) & 255, n & 255];
const blocco = (nome, c) => [...Buffer.from(nome), ...u32(c.length), ...c];
// note: {t, d, k, v, c} in tick; tempi: {t, us}
// programmi: strumento General MIDI per traccia, facoltativo.
export function midi({ programmi = [], tracce, tempi, div = 96, formato = 1, running = true }) {
  const scrivi = ev => {
    ev.sort((a, b) => a.t - b.t || a.o - b.o);
    const out = []; let t = 0, st = 0;
    for (const e of ev) {
      out.push(...vlq(e.t - t)); t = e.t;
      if (running && e.b[0] < 240 && e.b[0] === st) out.push(...e.b.slice(1)); else out.push(...e.b);
      st = e.b[0] < 240 ? e.b[0] : 0;
    }
    return blocco('MTrk', [...out, 0, 255, 47, 0]);
  };
  const et = tempi.map(x => ({ t: x.t, o: 0, b: [255, 81, 3, ...u32(x.us).slice(1)] }));
  const en = tracce.map(tr => tr.flatMap(n => [
    { t: n.t, o: 2, b: [144 | n.c, n.k, n.v] }, { t: n.t + n.d, o: 1, b: running ? [144 | n.c, n.k, 0] : [128 | n.c, n.k, 64] }]));
  programmi.forEach((p, i) => en[i].unshift({ t: 0, o: 0, b: [192 | tracce[i][0].c, p] }));
  const bl = formato === 0 ? [scrivi([...et, ...en.flat()])] : [scrivi(et), ...en.map(scrivi)];
  return Uint8Array.from([...blocco('MThd', [0, formato, 0, bl.length, div >> 8, div & 255]), ...bl.flat()]);
}
export function provaBrano() {
  const S = 24, acc = [[57, 60, 64], [53, 57, 60], [55, 59, 62], [52, 56, 59]];
  const a = [], b = [], c = [], r = [];
  const mel = [76, 0, 72, 74, 76, 79, 77, 0, 77, 0, 76, 74, 72, 0, 69, 0, 74, 0, 71, 72, 74, 77, 76, 0, 80, 0, 76, 74, 71, 0, 68, 71];
  for (let g = 0; g < 2; g++) for (let m = 0; m < 4; m++) {
    const z = (g * 4 + m) * 16 * S, ch = acc[m];
    for (let i = 0; i < 16; i++) a.push({ t: z + i * S, d: S - 2, k: ch[i % 3] + (i % 6 > 2 ? 12 : 0), v: 70, c: 0 });
    for (let i = 0; i < 8; i++) { const k = mel[m * 8 + i]; if (k) b.push({ t: z + i * 2 * S, d: 2 * S - 4, k: k + (g ? 0 : -12), v: 100, c: 1 }); }
    for (let i = 0; i < 8; i++) c.push({ t: z + i * 2 * S, d: 2 * S - 8, k: ch[0] - 12 - (i % 2 ? 0 : 12), v: 90, c: 2 });
    for (let i = 0; i < 8; i++) r.push({ t: z + i * 2 * S, d: 6, k: i % 4 === 2 ? 38 : 42, v: 80, c: 9 });
  }
  return midi({ programmi: [24, 73, 33], tracce: [a, b, c, r], tempi: [{ t: 0, us: 400000 }] });
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) writeFileSync(new URL('../web/prova.mid', import.meta.url), provaBrano());
