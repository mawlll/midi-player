// Tappa 2: brani casuali scritti da un generatore indipendente, poi file rovinati a caso.
import { readFileSync } from 'node:fs';
import { midi, provaBrano } from './brano.mjs';
const mod = new WebAssembly.Module(readFileSync(new URL('../web/motore.wasm', import.meta.url)));
let e; const nuovo = () => { e = new WebAssembly.Instance(mod, {}).exports; e.__wasm_call_ctors?.(); };
nuovo();
let seme = 12345; const caso = n => (seme = (Math.imul(seme, 1103515245) + 12345) >>> 0, Math.floor(seme / 4294967296 * n));
export function apri(b) {
  const p = e.blood_alloc(Math.max(b.length, 1), 16) >>> 0, q = e.blood_alloc(24, 16) >>> 0;
  new Uint8Array(e.memory.buffer, p, b.length).set(b);
  const h = e.sy_midi_apri(p, b.length, q, 6);
  const es = [...new Uint32Array(e.memory.buffer, q, 6)];
  e.blood_free(p, Math.max(b.length, 1)); e.blood_free(q, 24);
  if (!h) return { codice: es[0], dove: es[1] };
  const n = es[2], o = e.blood_alloc(n * 48, 16) >>> 0;
  if (e.sy_midi_note(h, o, n * 6) !== n) throw new Error('note mancanti');
  const v = new Float64Array(e.memory.buffer, o, n * 6).slice();
  e.blood_free(o, n * 48);
  if (e.sy_midi_chiudi(h) !== 1) throw new Error('chiusura');
  return { codice: 0, n, tracce: es[3], formato: es[4], ms: es[5], v };
}
let rossi = 0, note = 0;
for (let giro = 0; giro < 400; giro++) {
  const div = [24, 96, 480, 960][caso(4)], formato = caso(2), nt = 1 + caso(4), tracce = [];
  const libero = {}; // niente sovrapposizioni sullo stesso tasto: lì la coppia inizio-fine è ambigua
  for (let i = 0; i < nt; i++) {
    const tr = [];
    for (let j = 0; j < 1 + caso(60); j++) {
      const c = i, k = caso(128), key = c * 128 + k, t = (libero[key] || 0) + caso(div * 4), d = 1 + caso(div * 3);
      libero[key] = t + d; tr.push({ t, d, k, v: 1 + caso(127), c });
    }
    tracce.push(tr);
  }
  const tempi = Array.from({ length: caso(6) }, () => ({ t: caso(div * 12), us: 100000 + caso(1500000) })).sort((a, b) => a.t - b.t);
  // A parità di tick vale l'ultimo: calcolo a passi, diverso da quello del motore.
  const sec = tick => { let s = 0, da = 0, us = 500000; for (const x of tempi) { if (x.t >= tick) break; s += (x.t - da) * us; da = x.t; us = x.us; } return (s + (tick - da) * us) / div / 1e6; };
  const r = apri(midi({ tracce, tempi, div, formato, running: !!caso(2) }));
  const att = tracce.flatMap((tr, i) => tr.map(n => [sec(n.t), sec(n.t + n.d) - sec(n.t), n.k, n.v, n.c, formato ? i + 1 : 0]));
  const av = Array.from({ length: r.n || 0 }, (_, i) => [...r.v.subarray(i * 6, i * 6 + 6)]);
  const ordine = (a, b) => a[4] - b[4] || a[2] - b[2] || a[0] - b[0];
  const crescente = av.every((x, i) => !i || av[i - 1][0] <= x[0]);
  att.sort(ordine); av.sort(ordine); note += att.length;
  if (r.codice || !crescente || av.length !== att.length || !att.every((x, i) => x.every((y, j) => Math.abs(y - av[i][j]) < 1e-9))) { rossi++; if (rossi < 4) console.log('ROSSO giro', giro, r.codice, att[0], av[0]); }
}
console.log(`400 brani casuali, ${note} note confrontate, rossi ${rossi}`);
const base = provaBrano(), conta = {}; let blocchi = 0;
const prova = b => { try { const r = apri(b); conta[r.codice] = (conta[r.codice] || 0) + 1; if (!r.codice && !r.v.every(Number.isFinite)) throw new Error('numeri non validi'); } catch (x) { blocchi++; if (blocchi < 4) console.log('BLOCCO', x.message); nuovo(); } };
for (let i = 0; i < base.length; i++) prova(base.slice(0, i));
for (let g = 0; g < 30000; g++) { const b = base.slice(); for (let k = 0; k <= caso(6); k++) b[caso(b.length)] = caso(256); prova(b); }
for (let g = 0; g < 5000; g++) prova(Uint8Array.from({ length: caso(300) }, (_, i) => i < 14 ? base[i] : caso(256)));
console.log(`${base.length + 35000} file rovinati, blocchi del modulo ${blocchi}, esiti per codice`, JSON.stringify(conta));
// Caso peggiore: 200.001 note mai rilasciate sullo stesso tasto.
const tante = n => { const c = [0, 144, 60, 1]; for (let i = 1; i < n; i++) c.push(0, 60, 1); const h = base.slice(0, 14); h[11] = 1; const L = c.length; return Uint8Array.from([...h, 77, 84, 114, 107, L >>> 24, (L >> 16) & 255, (L >> 8) & 255, L & 255].concat(c)); };
let t = performance.now(); const A = apri(tante(200000)), B = apri(tante(200001));
const ms = performance.now() - t; console.log(`200000 note: codice ${A.codice}; 200001: codice ${B.codice}; ${ms.toFixed(0)} ms`);
if (A.codice !== 0 || B.codice !== 6 || ms > 3000) rossi++;
// Memoria: 3000 aperture non devono farla crescere.
const m0 = e.memory.buffer.byteLength; for (let i = 0; i < 3000; i++) apri(base); const m1 = e.memory.buffer.byteLength;
console.log(`memoria ${m0} -> ${m1}`); if (m1 > m0) rossi++;
console.log(rossi || blocchi ? 'FALLITO' : 'TUTTO VERDE'); process.exit(rossi || blocchi ? 1 : 0);
