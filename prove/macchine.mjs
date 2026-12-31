// Scrive VGM di NES, Master System e Mega Drive, e file NSF. Rifare i brani di prova: node prove/macchine.mjs
import { writeFileSync } from 'node:fs'; import { pathToFileURL } from 'node:url';
export const OROLOGI = { nes: 1789773, sms: 3579545, md: 7670453 };
export const altezza = k => 440 * 2 ** ((k - 69) / 12);
// Passi: [istante in secondi, ...byte di un comando VGM]. `prima` va in testa, senza attesa (blocchi di dati).
export function vgmDi(passi, fine, { nes = 0, sms = 0, md = 0, gb = 0, prima = [], ver = 0x171, corto = false } = {}) {
  const c = [...prima]; let ora = 0; const aspetta = t => { let n = Math.round(t * 44100) - ora; ora += n; while (n > 0) { const k = Math.min(n, 65535); if (k === 735) c.push(0x62); else if (k <= 16) c.push(0x6F + k); else c.push(0x61, k & 255, k >> 8); n -= k; } };
  for (const [t, ...b] of passi) { aspetta(t); c.push(...b); } aspetta(fine); c.push(0x66);
  const testa = corto ? 0x40 : 0x100, h = new Uint8Array(testa + c.length), d = new DataView(h.buffer);
  h.set([86, 103, 109, 32]); d.setUint32(4, h.length - 4, true); d.setUint32(8, ver, true); d.setUint32(0x0C, sms, true); d.setUint32(0x18, ora, true); if (ver >= 0x110) { d.setUint32(0x28, 0x100009, true); d.setUint32(0x2C, md, true); }
  if (!corto) { d.setUint32(0x34, testa - 0x34, true); d.setUint32(0x80, gb, true); d.setUint32(0x84, nes, true); }
  h.set(c, testa); return h;
}
export const blocco = (tipo, dati) => [0x67, 0x66, tipo, dati.length & 255, dati.length >> 8 & 255, dati.length >> 16 & 255, dati.length >> 24 & 255, ...dati];
export const perNes = (t, r, v) => [t, 0xB4, r & 31, v], perPsg = (t, v) => [t, 0x50, v], perFm = (t, r, v, porta = 0) => [t, 0x52 + porta, r, v];
export const passoNes = (k, d = 16) => Math.round(OROLOGI.nes / (d * altezza(k)) - 1);
export const notaPsg = (t, c, k, vol) => { const n = Math.round(OROLOGI.sms / (32 * altezza(k))); return [perPsg(t, 0x80 | c << 5 | n & 15), perPsg(t, n >> 4), perPsg(t, 0x90 | c << 5 | vol)]; };
// Voce FM: algoritmo, ritorno, poi 4 operatori [mul, tl, attacco, calo, tenuta, livello, rilascio] in ordine 1 2 3 4.
export function voceFm(t, c, { algo = 7, fb = 0, op, lfo = 0 }) {
  const p = c > 2 ? 1 : 0, n = c % 3, r = []; op.forEach(([mul, tl, ar = 31, dr = 0, sr = 0, sl = 0, rr = 15, dt = 0], i) => { const o = n + [0, 8, 4, 12][i]; for (const [a, v] of [[0x30, dt << 4 | mul], [0x40, tl], [0x50, ar], [0x60, dr | (lfo ? 128 : 0)], [0x70, sr], [0x80, sl << 4 | rr], [0x90, 0]]) r.push(perFm(t, a + o, v, p)); });
  r.push(perFm(t, 0xB0 + n, fb << 3 | algo, p), perFm(t, 0xB4 + n, 0xC0 | lfo, p)); return r;
}
export function altezzaFm(t, c, k) { const p = c > 2 ? 1 : 0, n = c % 3; let b = Math.max(0, Math.min(7, Math.floor(k / 12) - 1)); const f = Math.round(altezza(k) * 144 * 2 ** 20 / OROLOGI.md / 2 ** (b - 1)); return [perFm(t, 0xA4 + n, b << 3 | f >> 8, p), perFm(t, 0xA0 + n, f & 255, p)]; }
export const premiFm = (t, c, op = 15) => perFm(t, 0x28, op << 4 | (c > 2 ? c + 1 : c));
const inOrdine = p => p.map((x, i) => [x, i]).sort((a, b) => a[0][0] - b[0][0] || a[1] - b[1]).map(x => x[0]);
// Lo stesso giro di accordi, scritto da noi, vestito per ogni macchina.
const GIRO = [[45, 57, 60, 64], [41, 57, 60, 65], [48, 55, 60, 64], [43, 55, 59, 62]], CANTO = [76, 0, 72, 74, 77, 0, 72, 69, 76, 79, 0, 76, 74, 0, 71, 67];
export const cassa = n => Array.from({ length: n }, (_, i) => Math.round(128 + 110 * Math.exp(-i / (n / 4)) * Math.sin(i * 60 / (n / 14 + i) )) & 255);
export const dmcCassa = () => { const b = []; let liv = 32, byte = 0; for (let i = 0; i < 1025 * 8; i++) { const v = 32 + 28 * Math.exp(-i / 1500) * Math.sin(i ** .8 / 12), su = v > liv ? 1 : 0; liv += su ? 1 : -1; byte |= su << (i & 7); if ((i & 7) === 7) { b.push(byte); byte = 0; } } return b; };
export function provaNes() {
  const p = [perNes(0, 0x15, 0x0F), perNes(0, 0x17, 0x40), perNes(0, 0x01, 8), perNes(0, 0x05, 8), perNes(0, 0x10, 0x0E), perNes(0, 0x12, 0), perNes(0, 0x13, 0x40)], q = .14;
  for (let i = 0; i < 64; i++) { const t = i * q, a = GIRO[(i >> 4) % 4], f = passoNes(a[1 + i % 3] + (i & 4 ? 12 : 0)), m = CANTO[i >> 2];
    p.push(perNes(t, 0, 0x02 | 0x40), perNes(t, 2, f & 255), perNes(t, 3, 0x08 | f >> 8));
    if (i % 4 === 0) { if (m) { const n = passoNes(m); p.push(perNes(t, 4, 0x89), perNes(t, 6, n & 255), perNes(t, 7, 0x08 | n >> 8)); } else p.push(perNes(t, 4, 0x90)); }
    if (i % 2 === 0) { const n = passoNes(a[0] + (i % 8 === 6 ? 12 : 0), 32); p.push(perNes(t, 8, 0xFF), perNes(t, 0x0A, n & 255), perNes(t, 0x0B, 0x08 | n >> 8), perNes(t + q * 1.7, 8, 0x80), perNes(t + q * 1.7, 0x0B, 0x08 | n >> 8)); }
    if (i % 8 === 4) p.push(perNes(t, 0x0C, 0x02), perNes(t, 0x0E, 6), perNes(t, 0x0F, 8)); else if (i % 2 === 0) p.push(perNes(t, 0x0C, 0x00), perNes(t, 0x0E, 1), perNes(t, 0x0F, 8));
    if (i % 8 === 0) p.push(perNes(t, 0x15, 0x0F), perNes(t, 0x15, 0x1F)); }
  return vgmDi(inOrdine(p), 64 * q, { nes: OROLOGI.nes, prima: blocco(0xC2, [0, 0xC0, ...dmcCassa()]) });
}
export function provaSms() {
  const p = [perPsg(0, 0x9F), perPsg(0, 0xBF), perPsg(0, 0xDF), perPsg(0, 0xFF)], q = .14, cala = (t, c, da, passo, n) => { for (let j = 1; j <= n; j++) p.push(perPsg(t + j * passo, 0x90 | c << 5 | Math.min(15, da + j))); };
  for (let i = 0; i < 64; i++) { const t = i * q, a = GIRO[(i >> 4) % 4], m = CANTO[i >> 2]; p.push(...notaPsg(t, 0, a[1 + i % 3] + 12, 4)); cala(t, 0, 4, .013, 9);
    if (i % 4 === 0) { if (m) { p.push(...notaPsg(t, 1, m, 1)); cala(t, 1, 1, .045, 11); } else p.push(perPsg(t, 0xBF)); }
    if (i % 2 === 0) { p.push(...notaPsg(t, 2, a[0] + 12, 2)); cala(t, 2, 2, .02, 12); p.push(perPsg(t, i % 8 === 4 ? 0xE5 : 0xE4), perPsg(t, i % 8 === 4 ? 0xF1 : 0xF6)); for (let j = 1; j < 8; j++) p.push(perPsg(t + j * (i % 8 === 4 ? .016 : .006), 0xF0 | Math.min(15, (i % 8 === 4 ? 1 : 6) + j * 2))); } }
  return vgmDi(inOrdine(p), 64 * q, { sms: OROLOGI.sms });
}
export function provaMd() {
  const q = .14, c = cassa(1600), p = [perFm(0, 0x22, 0x0A), perFm(0, 0x27, 0), perFm(0, 0x2B, 0x80), perPsg(0, 0x9F), perPsg(0, 0xBF), perPsg(0, 0xDF), perPsg(0, 0xFF), [0, 0x90, 0, 2, 0, 0x2A], [0, 0x91, 0, 0, 1, 0], [0, 0x92, 0, 0x40, 0x1F, 0, 0]];
  p.push(...voceFm(0, 0, { algo: 0, fb: 5, op: [[1, 34, 31, 10, 2, 3, 8], [0, 40, 31, 8, 2, 2, 8], [1, 30, 31, 9, 2, 3, 8], [1, 6, 31, 5, 4, 2, 9]] }));
  for (const k of [1, 2, 3]) p.push(...voceFm(0, k, { algo: 4, fb: 3, op: [[2, 38, 31, 8, 3, 3, 7], [1, 22, 31, 7, 5, 3, 7, 1], [4, 45, 31, 12, 3, 4, 7], [1, 22, 31, 7, 5, 3, 7, 5]] }));
  p.push(...voceFm(0, 4, { algo: 4, fb: 6, lfo: 0x03, op: [[1, 28, 24, 4, 0, 2, 7], [1, 10, 22, 3, 1, 1, 8], [2, 34, 24, 4, 0, 2, 7, 2], [1, 14, 22, 3, 1, 1, 8, 6]] }));
  for (let i = 0; i < 64; i++) { const t = i * q, a = GIRO[(i >> 4) % 4], m = CANTO[i >> 2]; const suona = (c, k) => p.push(premiFm(t, c, 0), ...altezzaFm(t, c, k), premiFm(t, c));
    if (i % 2 === 0) suona(0, a[0] + (i % 8 === 6 ? 0 : -12)); if (i % 8 === 0) [1, 2, 3].forEach(k => suona(k, a[k]));
    if (i % 4 === 0) { if (m) suona(4, m); else p.push(premiFm(t, 4, 0)); }
    p.push(...notaPsg(t, 0, a[1 + i % 3] + 24, 4)); for (let j = 1; j < 9; j++) p.push(perPsg(t + j * .012, 0x90 | Math.min(15, 4 + j * 2)));
    if (i % 2 === 0) { p.push(perPsg(t, 0xE4), perPsg(t, i % 8 === 4 ? 0xF0 : 0xF5)); for (let j = 1; j < 9; j++) p.push(perPsg(t + j * (i % 8 === 4 ? .014 : .005), 0xF0 | Math.min(15, (i % 8 === 4 ? 0 : 5) + j * 2))); }
    if (i % 8 === 0 || i % 16 === 10) p.push([t, 0x95, 0, 0, 0, 0]); }
  return vgmDi(inOrdine(p), 64 * q, { sms: OROLOGI.sms, md: OROLOGI.md, prima: blocco(0, c) });
}
export function nsf({ codice, carico = 0x8000, init = 0x8000, play = 0x8000, brani = 1, primo = 1, us = 16639, usPal = 19997, pal = 0, banchi = [0, 0, 0, 0, 0, 0, 0, 0], extra = 0, titolo = 'Prova', autore = 'synth' }) {
  const h = new Uint8Array(0x80 + codice.length), w = (a, v) => { h[a] = v & 255; h[a + 1] = v >> 8; }; h.set([78, 69, 83, 77, 26, 1, brani, primo]); w(8, carico); w(10, init); w(12, play); w(0x6E, us); w(0x78, usPal); h[0x7A] = pal; h[0x7B] = extra; h.set(banchi, 0x70); h.set(Buffer.from(titolo), 0x0E); h.set(Buffer.from(autore), 0x2E); h.set(codice, 0x80); return h;
}
// Lettore vero in 6502, con le righe nel banco 1 (finestra $9000) e la cassa DMC nel banco 2 (finestra $C000).
// Ogni riga: 8 byte: quadra 1 basso/alto, quadra 2 basso/alto (alto 0 = tace), triangolo basso/alto, rumore (0 = tace), DMC (0 = tace).
import { asm } from './gbs.mjs';
export function provaNsf() {
  const io = (r, v) => [0xA9, v, 0x8D, r, 0x40], riga = o => [0xA0, o, 0xB1, 0x12];
  const p = asm(['init:', 0x85, 0x10, ...io(0x15, 0x0F), ...io(0x17, 0x40), ...io(0x01, 8), ...io(0x05, 8), ...io(0x10, 0x0E), ...io(0x12, 0), ...io(0x13, 0x40), 0xA9, 1, 0x85, 0x11, 0xA9, 0, 0x85, 0x12, 0x85, 0x14, 0x60,
    'play:', 0xC6, 0x11, 0xF0, ['r', 'vai'], 0x60, 'vai:', 0xA9, 8, 0x85, 0x11,
    // $12-$13 = $9000 + brano*512 + riga*8
    0xA5, 0x10, 0x0A, 0x18, 0x69, 0x90, 0x85, 0x13, 0xA5, 0x14, 0x0A, 0x0A, 0x0A, 0x85, 0x12, 0x90, ['r', 'su'], 0xE6, 0x13, 'su:', 0xA5, 0x14, 0x18, 0x69, 1, 0x29, 63, 0x85, 0x14,
    ...io(0x00, 0x42), ...riga(0), 0x8D, 2, 0x40, ...riga(1), 0x8D, 3, 0x40,
    ...riga(3), 0xF0, ['r', 'tre'], 0x8D, 7, 0x40, ...riga(2), 0x8D, 6, 0x40, ...io(0x04, 0x89), ...riga(3), 0x8D, 7, 0x40, 'tre:',
    ...riga(5), 0xF0, ['r', 'rum'], ...io(0x08, 0x18), ...riga(4), 0x8D, 0x0A, 0x40, ...riga(5), 0x8D, 0x0B, 0x40, 'rum:',
    ...riga(6), 0xF0, ['r', 'dmc'], 0x8D, 0x0E, 0x40, ...io(0x0C, 0x01), ...io(0x0F, 8), 'dmc:',
    ...riga(7), 0xF0, ['r', 'via'], ...io(0x15, 0x0F), ...io(0x15, 0x1F), 'via:', 0x60], 0x8000);
  const rom = new Uint8Array(0x2000 + 1025); rom.set(p.byte); rom.set(dmcCassa(), 0x2000);
  for (let b = 0; b < 3; b++) for (let i = 0; i < 64; i++) { const s = b * 2, a = GIRO[(i >> 4) % 4].map(k => k + s), m = i % 4 ? 0 : CANTO[i >> 2], f = passoNes(a[1 + (i + b) % 3] + 12), g = m ? passoNes(m + s - (b === 1 ? 12 : 0)) : 0, w = passoNes(a[0], 32);
    rom.set([f & 255, 8 | f >> 8, g & 255, m ? 8 | g >> 8 : 0, w & 255, i % 2 ? 0 : 8 | w >> 8, i % 8 === 4 ? 6 : i % 2 ? 0 : 1, i % 8 ? 0 : 1], 0x1000 + b * 512 + i * 8); }
  return nsf({ codice: rom, init: p.et.init, play: p.et.play, brani: 3, banchi: [0, 1, 0, 0, 2, 0, 0, 0], titolo: 'Brano di prova', autore: 'synth' });
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) for (const [n, f] of [['prova-nes.vgm', provaNes], ['prova-sms.vgm', provaSms], ['prova-md.vgm', provaMd], ['prova.nsf', provaNsf]]) writeFileSync(new URL('../web/' + n, import.meta.url), f());
