// Quello che si suona, scritto come file MIDI. Non esce dal browser finché non lo si salva.
const vlq = n => { const r = [n & 127]; while ((n = Math.floor(n / 128))) r.unshift((n & 127) | 128); return r; };
const TICK = 480, MAX_EVENTI = 100000; // 120 al minuto: 0,96 tick per millesimo
export function scriviMidi(note, programma = 0) {
  const ev = note.flatMap(([a, z, k, v]) => [[Math.round(a * .96), 1, 0x90, k, v], [Math.max(Math.round(z * .96), Math.round(a * .96) + 1), 0, 0x80, k, 0]]).sort((x, y) => x[0] - y[0] || x[1] - y[1]);
  const c = [0, 0xff, 0x51, 3, 0x07, 0xa1, 0x20, 0, 0xff, 0x58, 4, 4, 2, 24, 8, 0, 0xc0, programma]; let t = 0;
  for (const [q, , ...b] of ev) { c.push(...vlq(q - t), ...b); t = q; }
  c.push(0, 0xff, 0x2f, 0); const n = c.length;
  return Uint8Array.from([0x4d, 0x54, 0x68, 0x64, 0, 0, 0, 6, 0, 0, 0, 1, TICK >> 8, TICK & 255, 0x4d, 0x54, 0x72, 0x6b, n >>> 24, (n >>> 16) & 255, (n >>> 8) & 255, n & 255, ...c]);
}
export function registratore() {
  let note = [], giu = new Map(), attivo = false;
  const chiudi = (k, ora) => { const x = giu.get(k); if (x) { x[1] = ora; giu.delete(k); } };
  return {
    get attivo() { return attivo; }, get quante() { return note.length; },
    inizia() { note = []; giu.clear(); attivo = true; },
    tasto(k, si, forza, ora) { if (!attivo) return; chiudi(k, ora); if (si && note.length < MAX_EVENTI) { const x = [ora, ora, k, Math.min(127, Math.max(1, forza))]; note.push(x); giu.set(k, x); } },
    ferma(ora) { for (const k of [...giu.keys()]) chiudi(k, ora); attivo = false; if (!note.length) return null; const da = note[0][0]; return scriviMidi(note.map(([a, z, k, v]) => [a - da, z - da, k, v])); },
  };
}
// Un file da salvare, fatto qui.
export function salvaFile(nome, dati, tipo) {
  const u = URL.createObjectURL(new Blob(dati, { type: tipo })), a = Object.assign(document.createElement('a'), { href: u, download: nome }); a.click(); setTimeout(() => URL.revokeObjectURL(u), 60000);
}
// Testata di un WAV mono a 16 bit, 48000 Hz.
export function testaWav(campioni) {
  const v = new DataView(new ArrayBuffer(44)), s = (o, x) => [...x].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0))), n = campioni * 2;
  s(0, 'RIFF'); v.setUint32(4, 36 + n, true); s(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, 48000, true); v.setUint32(28, 96000, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); s(36, 'data'); v.setUint32(40, n, true); return v.buffer;
}
