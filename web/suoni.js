// I suoni fatti a mano: 64 numeri ciascuno, gli stessi di timbri.blood (Ricetta.metti). Da 0 a 21 i parametri, 22 il volume calcolato,
// 23 quello scelto, da 32 a 63 i punti dell'onda disegnata. Restano in questo browser e si possono salvare in un file.
export const POSTI = 16, MIO = 46, FORMATO = 'midi-player-suoni';
const LIM = [[0, 4], [0, 2], [.25, 16], [0, 8], [0, 8], [5, 6000], [.25, 16], [.25, 16], [0, 8], [0, 1], [.5, 3000], [10, 6000], [0, 1], [4, 4000], [0, .06], [0, 1], [0, 32], [0, .95], [0, 12], [0, 1], [-24, 24], [5, 2000], [0, 6], [0, 2]];
export const TIPI = ['Sintesi FM', 'Onda filtrata', 'Corda pizzicata', 'Onda disegnata', 'Circuito a 8 bit'];
export const FORMA = { 1: ['Sega', 'Impulso', 'Triangolo'], 4: ['Quadra', 'Triangolo a gradini', 'Ronzio'] };
// Il suono di serie da cui prendere i parametri propri di un tipo quando lo si cambia.
export const MODELLO = [20, 43, 29, 18, 17];
// [parametro, nome, minimo, massimo, scala, unità]. Scala: 'l' lineare, 'g' logaritmica.
const ms = 'ms', per = '%', FILTRO = [16, 'Filtro', 0, 32, 'l', 'filtro'];
const INVILUPPO = [[10, 'Attacco', .5, 3000, 'g', ms], [11, 'Calo', 10, 6000, 'g', ms], [12, 'Tenuta', 0, 1, 'l', per], [13, 'Rilascio', 4, 4000, 'g', ms]];
const EFFETTI = [[14, 'Vibrato', 0, .06, 'l', 'vib'], [19, 'Tremolo', 0, 1, 'l', per], [18, 'Velocità di vibrato e tremolo', .3, 12, 'g', 'hz'], [20, 'Scivolata iniziale', -24, 24, 's', 'semi'], [21, 'Durata della scivolata', 5, 2000, 'g', ms], [15, 'Soffio', 0, 1, 'l', per]];
const TIMBRO = [
  [[2, 'Rapporto', .25, 16, 'g', 'x'], [3, 'Brillantezza all\'attacco', 0, 8, 'l', ''], [4, 'Brillantezza dopo', 0, 8, 'l', ''], [5, 'Tempo fra le due', 5, 6000, 'g', ms], [9, 'Seconda voce', 0, 1, 'l', per], [6, 'Altezza della seconda voce', .25, 16, 'g', 'x'], [7, 'Rapporto della seconda voce', .25, 16, 'g', 'x'], [8, 'Brillantezza della seconda voce', 0, 8, 'l', ''], FILTRO],
  [[17, 'Larghezza dell\'impulso', 0, .95, 'l', 'largo'], [9, 'Due voci scordate', 0, .03, 'l', 'cent'], FILTRO],
  [[5, 'Durata della corda', 50, 6000, 'g', ms], [16, 'Durezza del plettro', .05, 1, 'l', per], [9, 'Punto dove si pizzica', 0, .5, 'l', per]],
  [FILTRO], [FILTRO],
];
export function comandi(v) {
  const t = v[0], corda = t === 2;
  return [['Timbro', TIMBRO[t].filter(c => c[0] !== 17 || v[1] === 1)], ['Volume nel tempo', corda ? [INVILUPPO[0], INVILUPPO[3]] : INVILUPPO], ['Effetti', corda ? EFFETTI.filter(c => [19, 18, 15].includes(c[0])) : EFFETTI], ['Uscita', [[23, 'Volume', 0, 2, 'l', per]]]];
}
// Il cursore va da 0 a 1000.
export const versoCursore = ([, , a, b, s], v) => { v = Math.min(b, Math.max(a, v)); return Math.round(1000 * (s === 'g' ? Math.log(v / a) / Math.log(b / a) : (v - a) / (b - a))); };
export const daCursore = ([, , a, b, s], c) => { c /= 1000; const v = s === 'g' ? a * (b / a) ** c : a + (b - a) * c; return s === 's' ? Math.round(v) : v; };
const num = (x, n = 0) => x.toFixed(n);
export function scritto([, , , , , u], v, T, virgola) {
  const s = u === ms ? v < 10 ? num(v, 1) + ' ms' : v < 1000 ? num(v) + ' ms' : num(v / 1000, 1) + ' s' : u === per ? num(v * 100) + '%' : u === 'x' ? '× ' + num(v, 2) : u === 'hz' ? num(v, 1) + ' Hz' : u === 'vib' || u === 'cent' ? num(1200 * Math.log2(1 + v)) + ' cent'
    : u === 'semi' ? v ? T('{0} semitoni', (v > 0 ? '+' : '−') + Math.abs(v)) : T('Spento') : u === 'filtro' ? v < .05 ? T('Spento') : T('{0} volte la nota', num(v, 1)) : u === 'largo' ? v < .005 ? T('Si muove da sola') : num(v * 100) + '%' : num(v, 1);
  return virgola ? s.replace('.', ',') : s;
}
const tondo = x => Math.round(x * 1e5) / 1e5;
// Un suono da fuori (memoria del browser, file): solo numeri veri, sempre nei limiti. Null se non è un suono.
export function pulisci(x) {
  const p = x?.p; if (!Array.isArray(p) || p.length !== 64 || !p.every(n => typeof n === 'number' && Number.isFinite(n))) return null;
  const v = p.map((n, i) => i < 24 ? Math.min(LIM[i][1], Math.max(LIM[i][0], n)) : i < 32 ? 0 : tondo(Math.min(1, Math.max(-1, n)))); v[0] = Math.round(v[0]); v[1] = Math.round(v[1]);
  return { nome: nomePulito(x.nome), p: v };
}
export const nomePulito = s => (typeof s === 'string' ? s : '').replace(/[\p{C}\p{Zl}\p{Zp}]+/gu, ' ').trim().slice(0, 30).trim();
const POSTO = 'suoni';
export function leggi() { try { const v = JSON.parse(localStorage.getItem(POSTO)); return Array.from({ length: POSTI }, (_, i) => Array.isArray(v) ? pulisci(v[i]) : null); } catch { return new Array(POSTI).fill(null); } }
// Ogni posto com'è scritto adesso, per accorgersi di quello che ha cambiato un'altra scheda.
export function scritti() { try { const v = JSON.parse(localStorage.getItem(POSTO)); return Array.from({ length: POSTI }, (_, i) => JSON.stringify(v?.[i] ?? null)); } catch { return null; } }
export function scrivi(l) { try { localStorage.setItem(POSTO, JSON.stringify(l)); return true; } catch { return false; } }
export const inFile = l => JSON.stringify({ formato: FORMATO, versione: 1, suoni: l.map(s => ({ nome: s.nome, p: s.p.map(tondo) })) }, null, 1) + '\n';
export function daTesto(t) { let d; try { d = JSON.parse(t); } catch { d = null; } const l = d?.formato === FORMATO && Array.isArray(d.suoni) ? d.suoni.slice(0, POSTI).map(pulisci).filter(Boolean) : []; if (!l.length) throw new Error('Questo file non contiene suoni di MIDI Player.'); return l; }
// Un suono a caso, ma suonabile: attacchi non eterni, niente silenzi.
export function aCaso(caso = Math.random) {
  const tra = (a, b) => a + (b - a) * caso(), log = (a, b) => a * (b / a) ** caso(), forse = (p, v, no = 0) => caso() < p ? v : no, t = Math.floor(caso() * 5), v = new Array(64).fill(0), intero = () => forse(.75, 1 + Math.floor(caso() * 7), log(.5, 8));
  v[0] = t; v[1] = t === 1 || t === 4 ? Math.floor(caso() * (t === 4 ? 2 : 3)) : 0; v[2] = intero(); v[3] = tra(0, 5); v[4] = tra(0, 3); v[5] = t === 2 ? log(400, 5000) : log(20, 1500); v[6] = forse(.6, 1 + tra(0, .006), 1 + Math.floor(caso() * 4)); v[7] = intero(); v[8] = tra(0, 3);
  v[9] = t === 0 ? forse(.7, tra(.1, .9)) : t === 1 ? forse(.6, tra(.002, .015)) : tra(.05, .5); v[10] = forse(.7, log(.5, 20), log(20, 400)); v[11] = log(80, 2500); v[12] = forse(.35, 0, tra(.3, 1)); v[13] = log(20, 900); v[14] = forse(.4, tra(.002, .012)); v[15] = forse(.2, tra(.02, .2));
  v[16] = t === 2 ? tra(.1, 1) : forse(.5, tra(2, 14)); v[17] = forse(.5, tra(.08, .5)); v[18] = log(3, 8); v[19] = forse(.2, tra(.2, .8)); v[20] = forse(.2, Math.floor(caso() * 25) - 12); v[21] = log(20, 200); v[22] = 1; v[23] = 1;
  const a = Array.from({ length: 6 }, (_, i) => tra(-1, 1) / (i + 1)), o = Array.from({ length: 32 }, (_, k) => a.reduce((s, x, i) => s + x * Math.sin(2 * Math.PI * (i + 1) * (k + .5) / 32), 0)), m = Math.max(...o.map(Math.abs), .01); o.forEach((x, k) => { v[32 + k] = tondo(x / m); });
  return v;
}
export const ONDE = { 'Seno': f => Math.sin(2 * Math.PI * f), 'Triangolo': f => 1 - 4 * Math.abs(f - .5), 'Sega': f => 2 * f - 1, 'Quadra': f => f < .5 ? 1 : -1 };
export const punti = f => Array.from({ length: 32 }, (_, k) => tondo(f((k + .5) / 32)));
// Volume nel tempo, per disegnarlo: [x, y] fra 0 e 1. Il tempo è in radice, così si vedono sia 2 ms sia 2 secondi.
export function sagoma(v) {
  const larga = x => Math.sqrt(x / 6000), a = larga(v[10]) * .3 + .01, r = larga(v[13]) * .3 + .02, su = 1 - r, l = [[0, 0], [a, 1]], corda = v[0] === 2, meta = corda ? larga(v[5]) : larga(v[11]), fondo = corda ? 0 : v[12];
  for (let i = 1; i <= 40; i++) l.push([a + (su - a) * i / 40, fondo + (1 - fondo) * Math.exp(-3 * i / 40 / Math.max(.03, meta))]); const y = l.at(-1)[1]; for (let i = 1; i <= 12; i++) l.push([su + r * i / 12, y * Math.exp(-4 * i / 12) * (1 - i / 12)]); return { l, su };
}
