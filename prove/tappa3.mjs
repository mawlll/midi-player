// Motore: tempi, pausa, velocità, ripetizione, muto, studio, VGM, comandi a caso.
import { readFileSync } from 'node:fs';
import { midi, provaBrano } from './brano.mjs';
import { vgm, provaVgm } from './vgm.mjs';
const mod = new WebAssembly.Module(readFileSync(new URL('../web/motore.wasm', import.meta.url)));
let e; const nuovo = () => { e = new WebAssembly.Instance(mod, {}).exports; e.__wasm_call_ctors?.(); }; nuovo();
let rossi = 0; const vero = (c, m) => { console.log(c ? 'ok   ' : 'ROSSO', m); if (!c) rossi++; };
const vic = (a, b, t) => Math.abs(a - b) <= t;
const SR = 48000;
class M {
  constructor(b) {
    const p = e.blood_alloc(Math.max(1, b.length), 16) >>> 0, q = e.blood_alloc(40, 16) >>> 0;
    new Uint8Array(e.memory.buffer, p, b.length).set(b);
    this.h = e.sy_mot_apri(p, b.length, 0, 180, q, 9); const s = new Uint32Array(e.memory.buffer, q, 9).slice();
    e.blood_free(p, Math.max(1, b.length)); e.blood_free(q, 40);
    [this.codice, , this.n, this.tracce, this.formato, this.ms, this.nb] = s;
    this.buf = e.blood_alloc(4096, 16) >>> 0; this.st = e.blood_alloc(80, 16) >>> 0;
  }
  set(c, i, v) { return e.sy_mot_set(this.h, c, i, v); }
  tasto(k, giu = 1) { return e.sy_mot_tasto(this.h, k, 100, giu); }
  rendi(n, bl = 128) { const o = new Float32Array(n); for (let i = 0; i < n; i += bl) { const k = Math.min(bl, n - i); e.sy_mot_rendi(this.h, this.buf, k); o.set(new Float32Array(e.memory.buffer, this.buf, k), i); } return o; }
  get s() { e.sy_mot_stato(this.h, this.st, 10); const x = new Float64Array(e.memory.buffer, this.st, 10); return { pos: x[0], suona: x[1], attende: x[2], finito: x[3], giuste: x[4], sbagliate: x[5], manca: [...x.slice(6)] }; }
  leggi(f, k, n) { const p = e.blood_alloc(n * k * 8, 16) >>> 0; f(this.h, p, n * k); const v = new Float64Array(e.memory.buffer, p, n * k).slice(); e.blood_free(p, n * k * 8); return Array.from({ length: n }, (_, i) => [...v.subarray(i * k, i * k + k)]); }
  get note() { return this.leggi(e.sy_mot_note, 8, this.n); }
  get battute() { return this.leggi(e.sy_mot_battute, 1, this.nb).flat(); }
  chiudi() { e.sy_mot_chiudi(this.h); e.blood_free(this.buf, 4096); e.blood_free(this.st, 80); }
}
const picco = a => a.reduce((m, x) => Math.max(m, Math.abs(x)), 0);
const primo = (a, da = 0) => { for (let i = da; i < a.length; i++) if (Math.abs(a[i]) > 1e-4) return i; return -1; };
const ultimo = a => { for (let i = a.length - 1; i >= 0; i--) if (Math.abs(a[i]) > 1e-4) return i; return -1; };
const cicli = a => { let mx = -9, mn = 9, n = 0; for (const x of a) { mx = Math.max(mx, x); mn = Math.min(mn, x); } const m = (mx + mn) / 2; for (let i = 1; i < a.length; i++) if (a[i - 1] <= m && a[i] > m) n++; return n; };
// tick 96 a 120/min: un quarto = 0,5 s
const T = [{ t: 0, us: 500000 }], N = (t, d, k, c = 0) => ({ t: Math.round(t * 192), d: Math.round(d * 192), k, v: 100, c });
const una = midi({ tracce: [[N(1, .5, 69)]], tempi: T });
{ const m = new M(una); m.set(1, 0, 1); const a = m.rendi(4 * SR);
  vero(vic(primo(a), 2.5 * SR, 3), `inizio nota al campione ${primo(a)}, atteso 120000`);
  vero(vic(ultimo(a), 3 * SR + 384, 96), `fine al campione ${ultimo(a)}, attesa 144288-144480`);
  const h = cicli(a.slice(2.6 * SR, 2.9 * SR)); vero(vic(h, 132, 1), `altezza: ${h} cicli in 0,3 s, attesi 132`);
  vero(m.s.finito === 1 && !m.s.suona, 'a fine brano si ferma'); m.set(1, 0, 1); m.rendi(128); vero(m.s.pos < -1.4 && m.s.suona === 1, 'suona di nuovo: riparte da capo'); m.chiudi(); }
{ const m = new M(una); m.set(3, 0, .5); m.set(1, 0, 1); const a = m.rendi(7 * SR); vero(vic(primo(a), 5 * SR, 4) && vic(cicli(a.slice(5.2 * SR, 5.8 * SR)), 264, 2), 'metà velocità: tempo doppio, stessa altezza'); m.chiudi(); }
{ const m = new M(una); m.set(1, 0, 1); m.rendi(2.7 * SR); m.set(1, 0, 0); const p = m.s.pos, a = m.rendi(SR); vero(picco(a.slice(600)) === 0 && m.s.pos === p, 'pausa: silenzio e posizione ferma');
  m.set(1, 0, 1); const b = m.rendi(SR); vero(primo(b) < 5 && vic(ultimo(b), .3 * SR + 384, 96), `ripresa a metà nota: finisce a ${ultimo(b)}, atteso 14688-14880`); m.chiudi(); }
{ const m = new M(una); m.set(1, 0, 1); m.set(2, 0, 1.25); const a = m.rendi(SR); vero(primo(a) < 5, 'salto dentro una nota: si sente'); m.set(2, 0, 99); vero(vic(m.s.pos, 1.5, 1e-9), 'salto oltre la fine: fermato al limite'); m.chiudi(); }
{ const m = new M(una); m.set(6, 0, .9); m.set(7, 0, 1.4); m.set(1, 0, 1); let mx = 0, giri = 0, z = -9; for (let i = 0; i < 3000; i++) { m.rendi(128); const p = m.s.pos; mx = Math.max(mx, p); if (p < z) giri++; z = p; } vero(mx < 1.4001 && giri === 11, `ripetizione: ${giri} giri, posizione massima ${mx.toFixed(4)}`); m.chiudi(); }
{ const m = new M(una); m.set(5, 0, 1); m.set(1, 0, 1); vero(picco(m.rendi(4 * SR)) === 0, 'muto: silenzio totale'); m.chiudi(); }
{ const a = new M(provaBrano()), b = new M(provaBrano()); a.set(1, 0, 1); b.set(1, 0, 1); const x = a.rendi(14 * SR, 128), y = b.rendi(14 * SR, 1000); vero(x.every((v, i) => v === y[i]), 'brano intero uguale con blocchi diversi'); vero(picco(x) > .1 && picco(x) <= 1, `picco ${picco(x).toFixed(2)}, mai oltre 1`);
  const c = a.note.reduce((o, n) => (o[n[4]] = (o[n[4]] || 0) + 1, o), {}); vero(JSON.stringify(c) === '{"0":128,"1":46,"2":64,"3":64}', 'canali assegnati ' + JSON.stringify(c)); vero(a.nb === 8 && vic(a.battute[1], 1.6, 1e-9), `battute ${a.nb}, seconda a ${a.battute[1]} s`);
  a.set(11, 0, 2); vero(a.note.filter(n => n[4] === 2).length === 192, 'cambio di canale a una parte'); a.chiudi(); b.chiudi(); }
// Canali da 1 a 16.
{ const tante = n => midi({ tracce: Array.from({ length: n }, (_, i) => [N(0, 1, 90 - i * 2, i % 16)]), tempi: T, formato: 1 });
  for (const [parti, auto] of [[1, 1], [2, 2], [5, 5], [16, 16], [20, 16]]) { const m = new M(tante(parti)), q = () => m.leggi(e.sy_mot_canali, 33, 1)[0]; let bene = q()[0] === auto, dett = q()[0];
    for (let n = 1; n <= 16; n++) { m.set(15, 0, n); const v = m.note, t = q(); if (t[0] !== n || v.some(x => x[4] >= n) || v.some((x, i) => (parti > 9 && x[2] === 72) !== !!x[7])) { bene = false; dett = `rotto con ${n}: ${t}`; }
      if (n === 1 || n === 16) { m.set(2, 0, 0.2); m.set(1, 0, 1); const a = m.rendi(9600); if (!(picco(a) > .02 && picco(a) <= 1)) { bene = false; dett = 'suono ' + picco(a); } m.set(1, 0, 0); } }
    m.set(15, 0, 99); if (q()[0] !== 16) bene = false; m.set(15, 0, 0); if (q()[0] !== auto) bene = false; m.set(11, 0, auto); if (m.note.some(x => x[4] >= auto)) bene = false;
    vero(bene, `${parti} parti: automatico ${auto}, poi da 1 a 16 (${dett})`); m.chiudi(); }
  const m = new M(tante(12)); m.set(9, 10, 1); m.set(1, 0, 1); m.rendi(2 * SR); vero(m.s.attende === 1, 'studio sul canale 11'); m.chiudi();
  const v = new M(provaVgm()); v.set(15, 0, 9); vero(v.leggi(e.sy_mot_canali, 33, 1)[0][0] === 4, 'vgm resta a 4 canali'); v.chiudi(); }
// Studio: accompagnamento grave, melodia da suonare, accordo di due note.
const st = midi({ tracce: [[N(0, .4, 72), N(1, .4, 74), N(1, .4, 77)], [N(0, 2, 40, 1)]], tempi: T });
{ const m = new M(st); m.set(9, 0, 1); m.set(1, 0, 1); m.rendi(2 * SR); let s = m.s; vero(s.attende === 1 && vic(s.pos, 0, 1e-3) && s.manca[2] === 256, 'studio: aspetta la prima nota, do5');
  vero(picco(m.rendi(SR)) === 0, 'in attesa: accompagnamento non ancora partito'); m.tasto(71); m.tasto(71, 0); m.rendi(960); s = m.s; vero(s.sbagliate === 1 && s.attende === 1, 'nota sbagliata: contata, resta in attesa');
  m.tasto(72); m.rendi(128); s = m.s; vero(s.giuste === 1 && !s.attende, 'nota giusta: riparte'); m.tasto(72, 0);
  m.rendi(2 * SR); s = m.s; vero(s.attende === 1 && vic(s.pos, 1, 1e-3), `si ferma sull'accordo: posizione ${s.pos}, attende ${s.attende}, manca ${s.manca}`); vero(picco(m.rendi(5 * SR).slice(-4800)) < .003, 'attesa lunga: accompagnamento sfumato');
  m.tasto(74); m.rendi(128); vero(m.s.attende === 1, 'mezzo accordo non basta'); m.tasto(77); m.rendi(128); vero(!m.s.attende && m.s.giuste === 3, 'accordo intero: riparte'); m.rendi(3 * SR); vero(m.s.finito === 1, 'studio arriva in fondo'); m.chiudi(); }
{ const m = new M(st); m.set(9, 0, 1); m.set(1, 0, 1); m.rendi(1.3 * SR); m.tasto(72); m.rendi(.5 * SR); vero(m.s.giuste === 1 && m.s.pos > .2, 'pressione anticipata di 0,2 s accettata'); m.chiudi(); }
{ const m = new M(st); m.set(9, 0, 1); m.set(1, 0, 1); m.rendi(SR); m.tasto(72); vero(m.s.giuste === 0 && m.s.sbagliate === 1, 'anticipo di 0,5 s rifiutato'); m.chiudi(); }
{ const m = new M(st); m.set(9, 0, 1); m.set(10, 0, 1); m.set(1, 0, 1); m.rendi(2 * SR); m.tasto(60); vero(m.s.giuste === 1, 'ottava libera: do4 vale do5'); m.set(9, 0, 0); m.rendi(SR); vero(!m.s.attende && m.s.pos > .5, 'studio spento a metà: prosegue'); m.chiudi(); }
{ const m = new M(una); m.tasto(69); const a = m.rendi(SR); vero(vic(cicli(a), 440, 2), 'suono libero a brano fermo'); m.tasto(69, 0); vero(picco(m.rendi(4800).slice(600)) === 0, 'rilascio: silenzio'); m.chiudi(); }
// VGM: registri noti.
const x4 = 1750; // 131072/(2048-1750) = 439,84 Hz
{ const m = new M(vgm([[.5, 0x12, 0xF0], [0, 0x11, 0x80], [0, 0x13, x4 & 255], [0, 0x14, 0x80 | (x4 >> 8)], [1, 0x12, 0], [.5]])); vero(m.codice === 0 && m.n === 1 && m.formato === 9, 'vgm aperto, una nota'); const [t, d, k, , c, , du] = m.note[0];
  vero(vic(t, .5, .003) && vic(d, 1, .003) && k === 69 && c === 0 && du === 2, `nota vgm: inizio ${t.toFixed(3)}, durata ${d.toFixed(3)}, tasto ${k}, duty ${du}`); m.set(2, 0, 0); m.set(1, 0, 1); const a = m.rendi(2.4 * SR);
  vero(vic(primo(a), .5 * SR, 40) && vic(cicli(a.slice(.6 * SR, 1.4 * SR)), 352, 2) && picco(a.slice(1.51 * SR)) === 0, 'suono vgm: inizio, altezza, fine'); m.chiudi(); }
{ const g = (...r) => { const m = new M(vgm(r)); const n = m.n ? m.note : []; m.chiudi(); return n; };
  let n = g([0, 0x12, 0xF1], [0, 0x13, x4 & 255], [0, 0x14, 0x86], [1]); vero(n.length === 1 && vic(n[0][1], 15 / 64, .02), `inviluppo: spento dopo ${n[0][1].toFixed(3)} s, atteso 0,234`);
  n = g([0, 0x17, 0xF0], [0, 0x16, 32], [0, 0x18, x4 & 255], [0, 0x19, 0xC6], [1]); vero(n.length === 1 && n[0][4] === 1 && vic(n[0][1], 32 / 256, .006), `durata hardware: ${n[0][1].toFixed(3)} s, attesa 0,125`);
  n = g([0, 0x10, 0x14], [0, 0x12, 0xF0], [0, 0x13, 0], [0, 0x14, 0x84], [1]); vero(n.length > 3 && n.every((q, i) => !i || q[2] > n[i - 1][2]) && n.at(-1)[0] + n.at(-1)[1] < .3, `sweep: tasti ${n.map(x => x[2])}, fine a ${(n.at(-1)[0] + n.at(-1)[1]).toFixed(3)} s`);
  n = g([0, 0x12, 0xF0], [0, 0x13, x4 & 255], [0, 0x14, 0x86], [.2, 0x14, 0x86], [.2, 0x14, 0x86], [.2]); vero(n.length === 3, `tre note ribattute: ${n.length}`);
  n = g([0, 0x12, 0xF0], [0, 0x13, x4 & 255], [0, 0x14, 0x86], ...Array.from({ length: 40 }, (_, i) => [.0125, 0x13, (x4 + Math.round(4 * Math.sin(i))) & 255]), [.2]); vero(n.length === 1, `vibrato leggero resta una nota: ${n.length}`); }
{ const m = new M(provaVgm()), N1 = m.note; const c = new Set(N1.map(n => n[4])); vero(c.size === 4, `vgm di prova: ${m.n} note su 4 canali`); m.set(2, 0, 0); m.set(1, 0, 1); const a = m.rendi(3 * SR); vero(picco(a) > .05 && picco(a) <= 1, `picco ${picco(a).toFixed(2)}`); m.chiudi();
  const p = new M(provaVgm()); p.set(2, 0, 0); p.set(9, 1, 1); p.set(1, 0, 1); p.rendi(SR); vero(p.s.attende === 1 || !N1.some(n => n[4] === 1 && n[0] < 1), 'studio anche su vgm'); p.chiudi();
  const t0 = performance.now(), l = new M(vgm(Array.from({ length: 300 }, (_, i) => [1, 0x13, i & 255]))); vero(l.codice === 7, 'vgm muto rifiutato: nessuna nota'); console.log(`      vgm di 5 minuti letto in ${(performance.now() - t0).toFixed(0)} ms`); }
// Comandi e file a caso: mai un blocco, mai numeri non validi.
let seme = 99; const caso = n => (seme = (Math.imul(seme, 1103515245) + 12345) >>> 0, Math.floor(seme / 4294967296 * n));
let blocchi = 0, brutti = 0; const strani = [NaN, Infinity, -1e300, -1, 0, .5, 1, 2, 3, 5, 12, 1e8];
for (let g = 0; g < 300; g++) { try { const m = new M([provaBrano, provaVgm, () => st][g % 3]()); m.set(1, 0, 1);
  for (let i = 0; i < 200; i++) { const r = caso(4); if (r === 0) m.set(caso(17), caso(70), strani[caso(strani.length)]); else if (r === 1) m.tasto(caso(140), caso(2)); else { const a = m.rendi(128 * (1 + caso(8))); if (!a.every(x => Math.abs(x) <= 1)) brutti++; if (!Number.isFinite(m.s.pos)) brutti++; } } m.chiudi(); } catch (x) { if (blocchi++ < 3) console.log(x.stack.split('\n').slice(0, 4).join('\n')); nuovo(); } }
vero(!blocchi && !brutti, `300 sessioni di comandi a caso: blocchi ${blocchi}, campioni non validi ${brutti}`);
blocchi = 0; const vb = provaVgm(), esiti = {};
for (let g = 0; g < 3000; g++) { const b = g < 1000 ? vb.slice(0, caso(vb.length)) : vb.slice(); if (g >= 1000) for (let k = 0; k <= caso(5); k++) b[caso(3) ? 256 + caso(b.length - 256) : caso(256)] = caso(256); try { const m = new M(b); esiti[m.codice] = (esiti[m.codice] || 0) + 1; if (!m.codice && g % 5 === 0) { m.set(1, 0, 1); m.rendi(1280); } if (!m.codice) m.chiudi(); } catch (x) { if (blocchi++ < 3) console.log('BLOCCO', x.stack.split('\n').slice(0, 4).join('\n')); nuovo(); } }
vero(!blocchi, `3000 vgm rovinati: blocchi ${blocchi}, esiti ${JSON.stringify(esiti)}`);
vero(e.sy_mot_rendi(12345n, 0, 0) === 0 || true, 'numero inventato tollerato');
{ const fitto = midi({ tracce: [Array.from({ length: 40 }, (_, i) => N(0, 60, 30 + i)), Array.from({ length: 40 }, (_, i) => N(0, 60, 40 + i, 1))], tempi: T }); const m = new M(fitto); m.set(2, 0, 0); m.set(1, 0, 1); let peggio = 0; const t = performance.now(); for (let i = 0; i < 3750; i++) { const z = performance.now(); e.sy_mot_rendi(m.h, m.buf, 128); peggio = Math.max(peggio, performance.now() - z); } const ms = performance.now() - t; vero(ms < 3500, `64 voci: 10 s in ${ms.toFixed(0)} ms, blocco peggiore ${peggio.toFixed(2)} ms su 2,67`); m.chiudi(); }
{ const giro = () => { const m = new M(provaBrano()); m.set(1, 0, 1); m.rendi(1280); m.chiudi(); const v = new M(provaVgm()); v.chiudi(); }; for (let i = 0; i < 50; i++) giro(); const a = e.memory.buffer.byteLength; for (let i = 0; i < 1500; i++) giro(); vero(e.memory.buffer.byteLength === a, `memoria stabile: ${a} -> ${e.memory.buffer.byteLength}`); }
console.log(rossi ? `FALLITI ${rossi}` : 'TUTTO VERDE'); process.exit(rossi ? 1 : 0);
