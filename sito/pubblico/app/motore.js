// Ponte fra pagina e modulo Blood: apre i brani e ne legge le note.
export const ERRORI = { 1: 'Non è un file MIDI, VGM, GBS o NSF.', 2: 'File troncato: manca una parte.', 3: 'Formato MIDI 2 non gestito.',
  4: 'Divisione del tempo non valida.', 5: 'File rovinato: evento non valido.', 6: 'File troppo grande.', 7: 'Nessuna nota nel file.',
  8: 'Questo VGM viene da una macchina non gestita: qui si aprono Game Boy, NES, Master System e Mega Drive.',
  9: 'File GBS o NSF rovinato, o brano inesistente.', 10: 'Il programma dentro il file si è bloccato su questo brano.', 12: 'Questo NSF usa una cartuccia non gestita.' };
export const MAX = 16777216;
// Usato anche nel filo audio (voce.js ne ha una copia minima).
export async function caricaMotore() {
  const r = await fetch('motore.wasm');
  if (!r.ok) throw new Error('motore.wasm non trovato: eseguire compila.sh');
  const byte = await r.arrayBuffer(), modulo = await WebAssembly.compile(byte);
  let e, h = 0n;
  const nuovo = () => { e = new WebAssembly.Instance(modulo, {}).exports; e.__wasm_call_ctors?.(); h = 0n; };
  nuovo();
  const riserva = n => { const p = e.blood_alloc(n, 16) >>> 0; if (!p) throw new Error('Memoria finita.'); return p; };
  const leggi = (f, n) => { if (!n) return new Float64Array(0); const p = riserva(n * 8); f(h, p, n); const v = new Float64Array(e.memory.buffer, p, n).slice(); e.blood_free(p, n * 8); return v; };
  let n = 0;
  function apri(dati, brano = 0, secondi = 180) {
    if (!dati.length) return { errore: ERRORI[1] };
    if (dati.length > MAX) return { errore: ERRORI[6] };
    try {
      const p = riserva(dati.length), q = riserva(44);
      new Uint8Array(e.memory.buffer, p, dati.length).set(dati);
      const k = e.sy_mot_apri(p, dati.length, brano, secondi, q, 11);
      const s = new Uint32Array(e.memory.buffer, q, 11).slice();
      e.blood_free(p, dati.length); e.blood_free(q, 44);
      if (!k) return { errore: ERRORI[s[0]] || 'Errore sconosciuto.', codice: s[0], brani: s[7], primo: s[8] };
      if (h) e.sy_mot_chiudi(h);
      h = k; n = s[2];
      return { n, vgm: s[4] >= 9, gbs: s[4] === 10, nsf: s[4] === 11, macchina: s[9], avvisi: s[10], brani: s[7], primo: s[8], registri: s[4] >= 10 ? registri() : null, durata: s[5] / 1000, note: note(), battute: leggi(e.sy_mot_battute, s[6]), canali: canali() };
    } catch (x) { nuovo(); return { caduto: true, errore: 'Brano rovinato: il motore si è fermato.\u0000 ' + x.message }; }
  }
  // 8 numeri per nota: inizio, durata, tasto, forza, canale, parte, duty (255 ignoto), 1 se batteria.
  const note = () => leggi(e.sy_mot_note, n * 8);
  // Un GBS o NSF già suonato una volta, riscritto come VGM: il filo audio non deve emulare il processore.
  const registri = () => { const n = e.sy_mot_vgm(h, 0, 0) >>> 0, p = riserva(n); e.sy_mot_vgm(h, p, n); const v = new Uint8Array(e.memory.buffer, p, n).slice(); e.blood_free(p, n); return v; };
  // Un timbro e un duty per ogni canale in uso.
  const canali = () => { const v = leggi(e.sy_mot_canali, 33); return Array.from({ length: v[0] }, (_, i) => ({ timbro: v[1 + i * 2], duty: v[2 + i * 2] })); };
  const cambia = (cosa, i, v) => { e.sy_mot_set(h, cosa, i, v); return { note: note(), canali: canali() }; };
  const imposta = set => { for (const s of set) e.sy_mot_set(h, ...s); return { note: note(), canali: canali() }; };
  const musica = () => leggi(e.sy_mot_musica, n * 3); // inizio e durata in quarti, mano
  const misure = () => { const p = riserva(640000), k = e.sy_mot_misure(h, p, 80000), v = new Float64Array(e.memory.buffer, p, k * 4).slice(); e.blood_free(p, 640000); return Array.from({ length: k }, (_, i) => [...v.subarray(i * 4, i * 4 + 4)]); };
  const chiave = () => { const k = e.sy_mot_chiave(h); return k ? k - 100 : null; };
  // Il brano suonato per intero in una memoria a parte, a pezzi così la pagina non si ferma. Campioni a 16 bit.
  async function esporta(dati, set, secondi, avanza) {
    const x = new WebAssembly.Instance(modulo, {}).exports; x.__wasm_call_ctors?.();
    const p = x.blood_alloc(dati.length, 16) >>> 0, q = x.blood_alloc(48, 16) >>> 0, N = 4096, b = x.blood_alloc(N * 4, 16) >>> 0; if (!p || !q || !b) throw new Error('Memoria finita.');
    new Uint8Array(x.memory.buffer, p, dati.length).set(dati); const k = x.sy_mot_apri(p, dati.length, 0, 180, q, 10); if (!k) throw new Error('Errore sconosciuto.');
    for (const s of set) x.sy_mot_set(k, ...s); x.sy_mot_set(k, 2, 0, 0); x.sy_mot_set(k, 1, 0, 1);
    const pezzi = [], tetto = Math.ceil((secondi + 5) * 48000 / N); let coda = 12, ultima = performance.now(), tot = 0;
    for (let i = 0; i < tetto && coda > 0; i++) {
      x.sy_mot_rendi(k, b, N); const f = new Float32Array(x.memory.buffer, b, N), o = new Int16Array(N); for (let j = 0; j < N; j++) o[j] = Math.max(-1, Math.min(1, f[j])) * 32767; pezzi.push(o); tot += N;
      if (i * N / 48000 > secondi + .3) coda = coda > 1 || o.every(v => Math.abs(v) < 4) ? coda - 1 : 1; // un rilascio lungo si sente fino in fondo
      if (performance.now() - ultima > 30) { avanza(Math.min(99, Math.round(100 * i * N / 48000 / secondi))); await new Promise(r => setTimeout(r)); ultima = performance.now(); }
    }
    return { pezzi, campioni: tot };
  }
  const forma = t => { const p = riserva(512), ok = e.sy_forma(t, p, 64), v = new Float64Array(e.memory.buffer, p, 64).slice(); e.blood_free(p, 512); return ok ? v : null; };
  // Un suono fatto a mano: i 64 numeri di uno di serie, e poi il volume che lo pareggia agli altri con la sua forma.
  const ricetta = t => { const p = riserva(512), ok = e.sy_ricetta(t, p, 64), v = [...new Float64Array(e.memory.buffer, p, 64)]; e.blood_free(p, 512); return ok ? v : null; };
  const misura = d => { const p = riserva(512), q = riserva(512); new Float64Array(e.memory.buffer, p, 64).set(d); const volume = e.sy_misura(p, 64, q, 64), forma = new Float64Array(e.memory.buffer, q, 64).slice(); e.blood_free(p, 512); e.blood_free(q, 512); return { volume, forma }; };
  const onda = i => { const p = riserva(256); e.sy_onda(i, p, 32); const v = new Float64Array(e.memory.buffer, p, 32).slice(); e.blood_free(p, 256); return v; };
  return { byte, apri, cambia, onda, forma, ricetta, misura, imposta, musica, misure, chiave, esporta };
}
// .vgz è un VGM compresso: si apre con un tetto, così un file piccolo non diventa enorme.
export async function espandi(dati) {
  if (dati[0] !== 0x1f || dati[1] !== 0x8b) return dati;
  const l = new Blob([dati]).stream().pipeThrough(new DecompressionStream('gzip')).getReader(), pezzi = []; let tot = 0;
  for (;;) { const { done, value } = await l.read().catch(() => { throw new Error('File compresso rovinato.'); }); if (done) break; tot += value.length; if (tot > MAX) { l.cancel(); throw new Error(ERRORI[6]); } pezzi.push(value); }
  const out = new Uint8Array(tot); let i = 0; for (const p of pezzi) { out.set(p, i); i += p.length; } return out;
}
