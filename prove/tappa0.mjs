// Tappa 0: carica motore.wasm, genera note, misura frequenza, duty e continuità.
import { readFileSync } from 'node:fs';
const bytes = readFileSync(new URL('../web/motore.wasm', import.meta.url));
const mod = new WebAssembly.Module(bytes);
console.log('dimensione', bytes.length, 'import', JSON.stringify(WebAssembly.Module.imports(mod)));
console.log('export', WebAssembly.Module.exports(mod).map(e => e.name).join(' '));
const { exports: e } = new WebAssembly.Instance(mod, {});
e.__wasm_call_ctors?.();
let falliti = 0;
const vero = (c, m) => { console.log(c ? 'ok  ' : 'ROSSO', m); if (!c) falliti++; };
function genera(hz, duty, tot, blocco) {
  const h = e.sy_nuova(hz, duty);
  vero(h !== 0n, `nota ${hz} Hz creata`);
  const p = e.blood_alloc(blocco * 4, 16) >>> 0;
  const out = new Float32Array(tot);
  for (let i = 0; i < tot; i += blocco) {
    if (e.sy_campioni(h, p, blocco) !== 1) throw new Error('campioni rifiutati');
    out.set(new Float32Array(e.memory.buffer, p, blocco), i);
  }
  e.blood_free(p, blocco * 4);
  vero(e.sy_chiudi(h) === 1, 'chiusa');
  return out;
}
const N = 48000, attesi = [0.125, 0.25, 0.5, 0.75];
for (const hz of [110, 440, 1318.51]) for (let d = 0; d < 4; d++) {
  const a = genera(hz, d, N, 128);
  // Soglia a metà altezza: l'onda non è simmetrica attorno allo zero (es. +1,75 / -0,25).
  let max = -9, min = 9; for (const v of a) { if (v > max) max = v; if (v < min) min = v; }
  const m = (max + min) / 2;
  let salite = 0, alti = 0;
  for (let i = 0; i < N; i++) { if (a[i] > m) alti++; if (i && a[i - 1] <= m && a[i] > m) salite++; }
  vero(Math.abs(salite - hz) <= 1.5, `${hz} Hz: contati ${salite} cicli in 1 s`);
  vero(Math.abs(alti / N - attesi[d]) < 0.02, `duty atteso ${attesi[d]}, misurato ${(alti / N).toFixed(3)}`);
}
// 48000 = 128 * 375: stesso suono a blocchi e tutto insieme, quindi lo stato passa fra le chiamate.
const a = genera(440, 3, N, 128), b = genera(440, 3, N, N);
vero(a.every((v, i) => v === b[i]), 'blocchi da 128 identici a blocco unico');
vero(new Set(a).size > 2 && a.every(Number.isFinite), 'campioni finiti e non muti');
const h = e.sy_nuova(440, 2); e.sy_chiudi(h);
const p = e.blood_alloc(512, 16) >>> 0;
vero(e.sy_campioni(h, p, 128) === 0, 'numero già chiuso rifiutato senza blocco');
const h2 = e.sy_nuova(440, 2), t = performance.now();
for (let i = 0; i < 37500; i++) e.sy_campioni(h2, p, 128);
console.log(`velocità: 100 s di suono in ${(performance.now() - t).toFixed(0)} ms`);
console.log(falliti ? `FALLITI ${falliti}` : 'TUTTO VERDE');
process.exit(falliti ? 1 : 0);
