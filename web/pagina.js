import { caricaMotore, espandi, MAX } from './motore.js';
import { scrivi, largo } from './pixel.js';
import { t as T, raccogli, traduci, cambiaLingua, lingua } from './lingua.js';
import { registratore, salvaFile, testaWav } from './registra.js';
import { diteggia } from './dita.js';
import { progressi, impronta } from './progressi.js';
import { partita, primato, giudizio } from './gioco.js';
import * as Fatti from './suoni.js';
import { componi, armatura, tempi, quarti, disegnaSpartito } from './spartito.js';
const $ = s => document.querySelector(s), crea = (t, p, ...f) => { const x = Object.assign(document.createElement(t), p); x.append(...f); return x; };
raccogli(document.body); traduci();
// Un colore per canale: i primi quattro sono quelli del Game Boy scomposto, poi altri dodici ben distinti.
const COLORI = [['#4b9bf5', '#1c3b6c'], ['#f7923a', '#6b3b13'], ['#57c763', '#234c26'], ['#cbb9ee', '#453a5e'], ['#f26d85', '#66202f'], ['#3fd0c9', '#14504d'], ['#e8d24a', '#574c10'], ['#c77df0', '#4b2163'],
  ['#a4d65e', '#3b5218'], ['#ff9fc6', '#6a2f49'], ['#8f9cff', '#2b3278'], ['#d9a066', '#543616'], ['#7fe0a8', '#1f5236'], ['#e0674c', '#5c2114'], ['#9fd4ff', '#264b66'], ['#c9c9c9', '#444444']].map(([c, f]) => ({ c, f }));
// Numeri dei timbri come in timbri.blood.
const TIMBRI = { 'Game Boy': { 0: 'Quadra', 1: 'Onda', 2: 'Rumore' }, 'NES': { 3: 'Triangolo NES', 4: 'Ronzio NES' }, 'Commodore 64': { 5: 'Impulso C64', 6: 'Sega C64', 7: 'Triangolo C64' },
  'Mega Drive': { 8: 'Basso FM', 9: 'Ottoni FM', 10: 'Piano FM', 11: 'Campana FM', 12: 'Chitarra FM' }, 'Super Nintendo': { 14: 'Archi SNES', 15: 'Flauto SNES', 16: 'Coro SNES' },
  'Altre macchine': { 13: 'Atari 2600', 17: 'Master System', 18: 'PC Engine', 19: 'Sala giochi' }, 'Tastiere': { 20: 'Pianoforte', 21: 'Piano elettrico', 22: 'Clavicembalo', 27: 'Organo', 28: 'Fisarmonica' },
  'Percussioni': { 23: 'Celesta', 24: 'Vibrafono', 25: 'Marimba', 26: 'Campane', 45: 'Batteria' }, 'Corde': { 29: 'Chitarra classica', 30: 'Chitarra elettrica', 31: 'Chitarra distorta', 32: 'Basso', 33: 'Violino', 34: 'Archi', 35: 'Arpa' },
  'Fiati e voci': { 37: 'Tromba', 38: 'Ottoni', 39: 'Sassofono', 40: 'Clarinetto', 41: 'Oboe', 42: 'Flauto', 36: 'Coro' }, 'Sintetizzatori': { 43: 'Solista', 44: 'Tappeto' } };
const INSIEMI = ['Game Boy', 'NES', 'Master System', 'Mega Drive', 'Commodore 64', 'Super Nintendo', 'PC Engine', 'Atari 2600', 'Sala giochi', 'Strumenti musicali'];
const MACCHINE = ['', 'Game Boy', 'NES', 'Master System', 'Mega Drive'];
const NOMI_CANALI = { 1: ['Quadra 1', 'Quadra 2', 'Onda', 'Rumore'], 2: ['Quadra 1', 'Quadra 2', 'Triangolo', 'Rumore', 'Campioni'], 3: ['Quadra 1', 'Quadra 2', 'Quadra 3', 'Rumore'], 4: ['FM 1', 'FM 2', 'FM 3', 'FM 4', 'FM 5', 'FM 6', 'Quadra 1', 'Quadra 2', 'Quadra 3', 'Rumore'] };
const nomeTimbro = t => t >= Fatti.MIO ? nomeMio(t - Fatti.MIO) : T(Object.values(TIMBRI).find(g => g[t])[t]), batte = t => t === 2 || t === 45;
const FORME = [['12,5%', '25%', '50%', '75%'], ['Dente', 'Triangolo', 'Sega', 'Organo']];
const SIGLE = ['c', 'c#', 'd', 'd#', 'e', 'f', 'f#', 'g', 'g#', 'a', 'a#', 'b'], ITALIANI = ['do', 'do#', 're', 're#', 'mi', 'fa', 'fa#', 'sol', 'sol#', 'la', 'la#', 'si'], NOMI = { map: k => (lingua() === 'en' ? SIGLE[k].toUpperCase() : ITALIANI[k]) };
// I suoni fatti a mano: quelli conservati, la forma da disegnare di ognuno e quello aperto nell'editor (-1 = nessuno).
const suoniMiei = Fatti.leggi(), formeMie = []; let aperto = -1;
const nomeMio = i => suoniMiei[i]?.nome || T('Suono {0}', i + 1), inProva = () => !$('#editor').hidden && suoniMiei[aperto] ? Fatti.MIO + aperto : 0;
const setDi = i => suoniMiei[i].p.flatMap((v, k) => k < 23 || k > 31 ? [[23, i * 64 + k, v]] : []), formaMia = i => formeMie[i] ??= suoniMiei[i] ? motore.misura(suoniMiei[i].p).forma : new Float64Array(64);
const gruppoMio = ora => suoniMiei.some(Boolean) ? [crea('optgroup', { label: T('I miei suoni') }, ...suoniMiei.flatMap((x, i) => x ? [crea('option', { value: Fatti.MIO + i, textContent: nomeMio(i), selected: Fatti.MIO + i === ora })] : []))] : [];
const NERO = k => [1, 3, 6, 8, 10].includes(k % 12);
const VISTA = 3; // secondi di note visibili
const motore = await caricaMotore().catch(x => { $('#esito').textContent = T(x.message); throw x; });
const onde = [0, 1, 2, 3].map(motore.onda), forme = [];

// ---- stato della pagina ----
let brano = null, dati = null, ctx = null, voce = null, avvio = null, suona = false, vuole = false, usb = 0;
let ult = { t: 0, s: new Float64Array(11) }, da = 48, a = 84, trascina = false, ripeti = null, maxDurata = 0, guasto = -1e9;
// Insieme di suoni scelto: uno per i MIDI, uno per i registri del Game Boy (lì 0 = circuito originale).
const suoni = { midi: 0, reg: 0 }, chi = () => brano?.vgm ? 'reg' : 'midi';
const nastro = registratore(); let storia = null, allenamento = null, contati = [0, 0], attesa = 0, mosso = false;
let canali = [], muto = [], studio = [], numero = 0; const miei = new Map();
ult.s[0] = -1.5;

// ---- suono ----
const manda = (...set) => voce?.port.postMessage({ set });
const tuttiISet = () => [...suoniMiei.flatMap((x, i) => x ? setDi(i) : []), [24, 0, inProva()], [8, 0, +$('#volume').value], [3, 0, +$('#velocita').value / 100], [10, 0, $('#ottava').checked ? 1 : 0], [19, 0, $('#metro').checked ? 1 : 0], [20, 0, $('#conto').checked ? 1 : 0],
  ...(brano?.vgm === false ? [[15, 0, numero], [16, 0, suoni.midi], ...canali.flatMap((c, i) => [[14, i, c.timbro], [4, i, c.duty]]), ...brano.parti.map((p, i) => [11, i, p.canale]), [18, 0, +$('#soglia').value], [17, 0, +$('#mani').value]] : brano && suoni.reg ? [[16, 0, suoni.reg], ...canali.map((c, i) => [14, i, c.timbro])] : []),
  ...muto.map((v, i) => [5, i, v ? 1 : 0]), ...studio.map((v, i) => [9, i, v ? 1 : 0]),
  [6, 0, ripeti ? ripeti[0] : 0], [7, 0, ripeti?.[1] ?? 0]];
function audio() {
  return avvio ??= (async () => {
    const c = new AudioContext({ sampleRate: 48000, latencyHint: 'interactive' });
    await c.audioWorklet.addModule('voce.js');
    voce = new AudioWorkletNode(c, 'voce', { numberOfInputs: 0, outputChannelCount: [2], processorOptions: { byte: motore.byte } });
    voce.port.onmessage = ({ data }) => {
      if (data.guasto) { console.error(data.guasto); smetti(); vuole = false; suona = false; ult = { t: 0, s: new Float64Array(11) }; ult.s[0] = -1.5; const spesso = performance.now() - guasto < 5000; guasto = performance.now();
        $('#esito').textContent = T(spesso ? 'Il motore continua a fermarsi su questo brano: aprine un altro.' : 'Il motore si è fermato: brano riaperto da capo.'); if (!spesso) carica(); bottoni(); return; }
      if (data.id !== giroBrano) return; // stato ancora in viaggio del brano di prima
      if (gioco && data.salto === gioco.salto && data.s[1] === 1) gioco.via = true; // il brano è ripartito davvero: gli stati di prima del salto non contano
      segnaProgressi(data.s); if (data.s[3] && !ult.s[3]) vuole = false; ult = data; suona = data.s[1] === 1;
    };
    voce.connect(c.destination); ctx = c; carica();
  })().catch(x => { avvio = null; $('#esito').textContent = T('Audio non disponibile: {0}', x.message); throw x; });
}
let giroBrano = 0;
function carica() { contati = [0, 0]; giroBrano++; if (voce && dati) { voce.port.postMessage({ apri: dati, id: giroBrano }); manda(...tuttiISet(), [2, 0, ult.s[0]]); tracce(true); } }
async function play(si = !vuole) {
  if (!brano) return;
  vuole = si; bottoni();
  await audio(); if (ctx.state !== 'running') await ctx.resume();
  manda([1, 0, vuole ? 1 : 0]);
}
function vai(t) { if (allenamento) allenamento.errori = allenamento.giuste = 0; t = Math.min(Math.max(t, -1.5), brano.durata); if (voce) manda([2, 0, t]); ult = { t: ctx?.currentTime ?? 0, s: ult.s.slice() }; ult.s[0] = t; }
// Posizione che si sente adesso: l'ultima raccontata dal motore, corretta col ritardo delle casse.
function adesso() {
  const s = ult.s; if (!ctx || !s[1] || s[2] || (s[10] && s[0] >= 0)) return s[0];
  const rit = (ctx.outputLatency || 0) + (ctx.baseLatency || 0);
  return s[0] + Math.max(-.3, Math.min(.1, ctx.currentTime - ult.t - rit)) * $('#velocita').value / 100;
}
async function tasto(k, giu, forza = 100, da = 'pc') {
  if (k < 0 || k > 127) return;
  nastro.tasto(k, giu, forza, performance.now()); if (nastro.attivo) scriviSe($('#nastroTesto'), T('Registrate {0} note.', nastro.quante));
  if (giu && gioco?.via && suona) giudica(k);
  if (giu) { miei.set(k, performance.now()); if (!voce || ctx.state !== 'running') { await audio(); await ctx.resume(); if (!miei.has(k)) return; } } else miei.delete(k);
  voce?.port.postMessage({ tasto: k, forza: Math.max(1, forza), giu });
}

// ---- apertura dei brani ----
let turno = 0;
let gbs = null; // { nome, d, k }: la raccolta aperta, per cambiare brano senza riaprire il file
const testoGbs = (d, i) => new TextDecoder('latin1').decode(d.subarray(i, i + 32)).split('\0')[0].replace(/[^ -~\u00a1-\u00ff]/g, '').trim();
async function apri(nome, leggi, scelto = -1) {
  const io = ++turno; let d, r, k = 0;
  try {
    d = await espandi(await leggi()); if (io !== turno) return;
    const nsf = d[0] === 78 && d[1] === 69 && d[2] === 83 && d[3] === 77;
    if (nsf || d[0] === 71 && d[1] === 66 && d[2] === 83) {
      // Un GBS o un NSF è un programma: lo si fa girare. Se il primo brano è muto si provano i successivi.
      $('#esito').textContent = T('Eseguo il programma musicale.'); await new Promise(f => setTimeout(f, 30)); if (io !== turno) return;
      const sec = +$('#quanto').value; k = scelto >= 0 ? scelto : primoBrano(d, nsf); r = motore.apri(d, k, sec);
      for (let j = 0; scelto < 0 && r.errore && [7, 10].includes(r.codice) && j < Math.min(16, r.brani); j++) if (j !== r.primo) r = motore.apri(d, k = j, sec);
    } else r = motore.apri(d);
  } catch (x) { r = { errore: x.message || 'File illeggibile.' }; }
  if (io !== turno) return;
  // Caduto su un file rovinato: il motore è nuovo, gli si ridà il brano ancora aperto.
  if (r.caduto && brano && dati) { motore.apri(dati); motore.imposta(tuttiISet()); }
  if (r.errore && scelto >= 0) { $('#esito').textContent = T('Brano {0}: {1}', scelto + 1, errore(r)); $('#quale').value = gbs.k; return; }
  if (r.errore) { $('#esito').textContent = `${nome}: ${errore(r)}`; return; }
  smetti(); $('#giocoScelta').hidden = true;
  demo = Object.values(NOMI_DEMO).find(x => T(x) === nome) ?? null; vuole = false; ripeti = null; dati = r.registri ?? d; brano = r; if (suoni[chi()]) Object.assign(r, motore.cambia(16, 0, suoni[chi()])); canali = r.canali; numero = 0; $('#numero').value = '0'; azzeraScelte();
  brano.parti = []; if (!r.vgm && +$('#soglia').value) motore.cambia(18, 0, +$('#soglia').value); organizza(); brano.misure = r.vgm ? [] : motore.misure(); brano.chiave = r.vgm ? null : motore.chiave(); clearTimeout(attesa); attesa = 0; salvaStoria(); storia = progressi(gbsDi(d, k)); allenamento = null;
  gbs = r.gbs || r.nsf ? { nome, d, k } : null; $('#raccolta').hidden = !gbs;
  if (gbs) { $('#quale').replaceChildren(...Array.from({ length: r.brani }, (_, i) => crea('option', { value: i, textContent: T('{0} di {1}', i + 1, r.brani) }))); $('#quale').value = k; }
  insiemi();
  brano.autore = gbs && testoGbs(d, r.nsf ? 0x2e : 0x30); $('#titolo').textContent = gbs && testoGbs(d, r.nsf ? 0x0e : 0x10) || nome.replace(/\.(midi?|vg[mz]|gbs|nsf)$/i, ''); document.title = $('#titolo').textContent + ' - MIDI Player';
  esito();
  $('#barra').max = r.durata; $('#fine').textContent = ora(r.durata);
  ult = { t: 0, s: new Float64Array(11) }; ult.s[0] = -1.5;
  carica(); pannelli(); parti(); bottoni(); conti(); modi(); if (!$('#editor').hidden) mettiVoci();
}
const AVVISI = [[1, 'La cartuccia aveva altri circuiti sonori: qui mancano.'], [2, 'Campioni troppo lunghi: tagliati.'], [4, 'Il programma è stato fermato prima della fine.']];
function esito() { $('#esito').textContent = T('{0} note, {1}', brano.n, ora(brano.durata)) + (brano.autore ? T(', di {0}', brano.autore) : '') + (gbs ? T(', programma: {0}', macchina()) : brano.vgm ? T(', registri originali: {0}', macchina()) : '') + AVVISI.filter(([b]) => brano.avvisi & b).map(([, x]) => '. ' + T(x)).join(''); }
const macchina = () => MACCHINE[brano?.macchina ?? 1], errore = r => { const [a, ...b] = r.errore.split('\u0000'); return T(a) + b.join(''); };
const primoBrano = (d, nsf) => { const n = d[nsf ? 6 : 4], p = d[nsf ? 7 : 5]; return p > 0 && p <= n ? p - 1 : 0; };
// Ogni brano di una raccolta ha i suoi progressi.
const gbsDi = (d, k) => k ? Uint8Array.from([...d.subarray(0, 4096), k]) : d;
const azzeraScelte = () => { muto = canali.map(() => false); studio = canali.map(() => false); };
function organizza() {
  const n = brano.note; let lo = 127, hi = 0; maxDurata = 0; brano.per = canali.map(() => []); attive = canali.map(() => []); brano.melodia = canali.map(() => 0);
  const mu = brano.vgm ? null : motore.musica(); brano.musica = mu; brano.lato = i => mu ? mu[i * 3 + 2] : 0; brano.dita = null; brano.spartito = null;
  for (const q of brano.parti) q.n = 0;
  for (let i = 0; i < brano.n; i++) {
    const o = i * 8, c = n[o + 4], p = n[o + 5]; brano.per[c].push(i); maxDurata = Math.max(maxDurata, n[o + 1]);
    const q = brano.parti[p] ??= { n: 0, canale: c }; q.n++; q.canale = c; q.batte = n[o + 7] === 1;
    if (!n[o + 7]) { brano.melodia[c]++; lo = Math.min(lo, n[o + 2]); hi = Math.max(hi, n[o + 2]); }
  }
  if (lo > hi) { lo = 60; hi = 72; }
  da = Math.floor(lo / 12) * 12; a = Math.ceil((hi + 1) / 12) * 12;
  while (a - da < 36) { if (da > 0 && (lo + hi < da + a || a >= 120)) da -= 12; else a += 12; }
  if (a > 128) a = 128;
  pieno = [da, a]; vista(brano.n ? n[2] : 60);
}
// Con poche ottave i tasti sono larghi abbastanza per le dita; `k` è un tasto che si deve vedere.
let pieno = [48, 84];
function vista(k) {
  const n = +$('#vista').value * 12; $('#sposta').hidden = !n;
  if (!n) [da, a] = pieno; else { da = Math.min(Math.max(0, Math.floor(k / 12) * 12), 120 - n); a = da + n; }
  $('#giu').disabled = da <= 0; $('#su').disabled = a >= 120; tastiera();
}
const ora = t => { t = Math.max(0, Math.floor(t)); return Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0'); };

// ---- riquadri dei canali ----
let tele = [];
const nomeCanale = i => brano?.vgm ? T(NOMI_CANALI[brano.macchina ?? 1][i]) : T('Canale {0}', i + 1);
function scelta(etichetta, voci, ora, fai) {
  const s = crea('select', {}, ...voci.map((x, v) => crea('option', { value: v, textContent: x, selected: v === ora }))); s.setAttribute('aria-label', etichetta); s.onchange = () => fai(+s.value); return s;
}
function sceltaTimbro(etichetta, ora, fai) {
  const s = crea('select', {}, ...Object.entries(TIMBRI).map(([g, v]) => crea('optgroup', { label: T(g) }, ...Object.entries(v).map(([k, x]) => crea('option', { value: k, textContent: T(x), selected: +k === ora })))), ...gruppoMio(ora)); s.setAttribute('aria-label', etichetta); s.onchange = () => fai(+s.value); return s;
}
function insiemi() { $('#suoni').replaceChildren(...INSIEMI.map((x, i) => crea('option', { value: i, textContent: i ? T(x) : brano?.vgm ? T('Originale') : x }))); $('#suoni').value = suoni[chi()]; }
$('#suoni').onchange = e => { const v = suoni[chi()] = +e.target.value; if (!brano) return; const r = motore.cambia(16, 0, v); manda([16, 0, v]); rileggi(r); tracce(false); };
function pannelli() {
  const era = $('#canali').scrollLeft; tele = []; $('#canali').classList.toggle('molti', canali.length > 8);
  $('#canali').replaceChildren(...canali.map((c, i) => {
    const nome = nomeCanale(i), t = crea('canvas', {}); t.setAttribute('role', 'img'); t.setAttribute('aria-label', nome); tele[i] = t; const com = crea('div', { className: 'com' });
    const m = crea('button', { textContent: T('Muto') }); m.setAttribute('aria-pressed', muto[i]); m.setAttribute('aria-label', `${T('Muto')}, ${nome}`);
    m.onclick = () => { muto[i] = !muto[i]; m.setAttribute('aria-pressed', muto[i]); box.classList.toggle('spento', muto[i]); manda([5, i, muto[i] ? 1 : 0]); }; com.append(m);
    if (!batte(c.timbro)) {
      const s = crea('button', { textContent: T('Studia'), disabled: !brano.melodia[i] }); s.setAttribute('aria-pressed', studio[i]); s.setAttribute('aria-label', `${T('Studia')}, ${nome}`);
      s.onclick = () => { smetti(); if (+$('#mani').value) { $('#mani').value = '0'; manda([17, 0, 0]); } studio[i] = !studio[i]; if (brano) brano.spartito = null; s.setAttribute('aria-pressed', studio[i]); manda([9, i, studio[i] ? 1 : 0], [13, 0, 0]); }; com.append(s);
      if (!brano.vgm && c.timbro < 2) com.append(scelta(`${T('Forma')}, ${nome}`, FORME[c.timbro].map(x => T(x)), c.duty, v => { c.duty = v; motore.cambia(4, i, v); manda([4, i, v]); }));
    }
    const box = crea('section', { className: 'can' }, crea('h2', { textContent: c.timbro > 2 ? nomeTimbro(c.timbro) : nome, title: nome }), t, com); box.style.background = COLORI[i].f; box.classList.toggle('spento', muto[i]); return box;
  }));
  $('#canali').scrollLeft = era;
}
// Dopo un cambio di canali o timbri si rilegge tutto dal motore.
function rileggi(r) { smetti(); $('#giocoScelta').hidden = true; brano.note = r.note; canali = r.canali; organizza(); studio.forEach((x, k) => { if (x && (!brano.melodia[k] || batte(canali[k].timbro))) { studio[k] = false; manda([9, k, 0]); } }); pannelli(); parti(); if (!$('#editor').hidden) mettiVoci(); }
function parti() {
  $('#quanti').hidden = $('#quiMani').hidden = $('#quiSoglia').hidden = brano.vgm;
  $('#parti').replaceChildren(...(brano.vgm && !suoni.reg ? [] : [
    ...canali.map((c, i) => crea('label', {}, T('{0}: timbro ', nomeCanale(i)), sceltaTimbro(`${T('Timbro')}, ${nomeCanale(i)}`, c.timbro, v => { manda([14, i, v]); rileggi(motore.cambia(14, i, v)); }))),
    ...(brano.vgm ? [] : brano.parti).map((p, i) => crea('label', {}, T(p.batte ? 'Parte {0}, batteria ({1} note) ' : 'Parte {0} ({1} note) ', i + 1, p.n), scelta(T('Canale della parte {0}', i + 1), canali.map((_, k) => nomeCanale(k)), p.canale, v => { manda([11, i, v]); rileggi(motore.cambia(11, i, v)); }))),
  ]));
}
$('#numero').append(...Array.from({ length: 17 }, (_, i) => crea('option', { value: i, textContent: i || T('Automatico') })));
$('#numero').onchange = e => { if (!brano || brano.vgm) return; numero = +e.target.value; const r = motore.cambia(15, 0, numero); canali = r.canali; azzeraScelte(); manda([15, 0, numero]); rileggi(r); tracce(true); };
function bottoni() {
  const b = $('#play'); b.textContent = T(vuole ? 'Pausa' : 'Suona'); for (const x of ['#play', '#capo', '#barra', '#ripeti', '#gioca']) $(x).disabled = !brano || !!gioco && (x === '#barra' || x === '#ripeti');
  for (const x of ['#velocita', '#mani', '#numero', '#soglia', '#ottava', '#quale', '#quanto']) $(x).disabled = !!gioco;
  $('#apriEditor').disabled = !!gioco; $('#gioca').textContent = T(gioco ? 'Smetti' : 'Gioca'); $('#gioca').setAttribute('aria-pressed', !!gioco);
  const r = $('#ripeti'); r.textContent = T(!ripeti ? 'Ripeti da qui' : ripeti.length === 1 ? 'Fino a qui' : 'Togli ripetizione'); r.setAttribute('aria-pressed', !!ripeti);
}

// ---- disegno ----
const tela = $('#rullo'), g = tela.getContext('2d'); let W = 0, H = 0, D = 1, tasti = [], hT = 0;
function misura(c) { const r = c.getBoundingClientRect(), d = Math.min(3, devicePixelRatio || 1), w = Math.round(r.width * d), h = Math.round(r.height * d); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; return true; } return false; }
function tastiera() {
  D = Math.min(3, devicePixelRatio || 1); W = tela.width; H = tela.height; hT = +$('#vista').value ? Math.min(H * .5, 230 * D) : Math.min(H * (+$('#modo').value === 2 ? .24 : .34), 190 * D); tasti = [];
  let b = 0; for (let k = da; k < a; k++) if (!NERO(k)) b++;
  const l = W / b; let x = 0;
  for (let k = da; k < a; k++) if (NERO(k)) tasti[k] = { x: x - l * .3, l: l * .6, n: true }; else { tasti[k] = { x, l, n: false }; x += l; }
  posizioneEditor();
}
const primaDi = (lista, t) => { const n = brano.note; let lo = 0, hi = lista.length; while (lo < hi) { const m = (lo + hi) >> 1; if (n[lista[m] * 8] < t) lo = m + 1; else hi = m; } return lo; };
let attive = [];
function disegna() {
  requestAnimationFrame(disegna);
  if (misura(tela)) tastiera();
  const pos = adesso(), y0 = H - hT, px = y0 / VISTA, accesi = new Map(); if (gioco) segui(pos);
  g.fillStyle = '#2b3745'; g.fillRect(0, 0, W, y0);
  g.fillStyle = '#25303d'; for (let k = da; k < a; k++) if (NERO(k)) g.fillRect(tasti[k].x, 0, tasti[k].l, y0);
  for (const x of attive) x.length = 0;
  const modo = quale(), daScrivere = []; if (brano) {
    const n = brano.note, scritte = modo ? 0 : +$('#scritte').value, mani = brano.vgm ? 0 : +$('#mani').value; g.fillStyle = '#6c7c8f';
    for (const b of brano.battute) { if (b > pos + VISTA) break; if (b >= pos) g.fillRect(0, Math.round(y0 - (b - pos) * px), W, Math.max(1, D)); }
    if (ripeti) { g.fillStyle = '#ffd34d'; for (const b of ripeti) if (b >= pos && b < pos + VISTA) g.fillRect(0, y0 - (b - pos) * px - D, W, 2 * D); }
    for (let c = canali.length - 1; c >= 0; c--) {
      const l = brano.per[c];
      for (let j = primaDi(l, pos - maxDurata); j < l.length; j++) {
        const o = l[j] * 8, i = n[o], f = i + n[o + 1]; if (i > pos + VISTA) break; if (f <= pos) continue;
        if (i <= pos) { attive[c].push(o); if (!n[o + 7]) accesi.set(n[o + 2], tinta(c, l[j], mani)); }
        if (n[o + 7] || modo) continue;
        const t = tasti[n[o + 2]]; if (!t) continue;
        const yb = y0 - Math.max(0, i - pos) * px, ya = Math.max(-4, y0 - (f - pos) * px), h = Math.max(2 * D, yb - ya - D);
        g.fillStyle = '#0b0f14'; g.fillRect(t.x, yb - h - D, t.l, h + D); g.fillStyle = tinta(c, l[j], mani); g.globalAlpha = gioco ? gioco.mie.has(l[j]) ? 1 : .28 : muto[c] ? .35 : 1; g.fillRect(t.x + D, yb - h, t.l - 2 * D, h - D);
        g.fillStyle = '#ffffff80'; if (h > 6 * D) g.fillRect(t.x + D, yb - h, t.l - 2 * D, 2 * D); g.globalAlpha = 1;
        if (scritte) daScrivere.push([yb, l[j]]);
      }
    }
  }
  if (brano && daScrivere.length) {
    // Scritte col bordo scuro, dal basso: sullo stesso tasto non si coprono.
    const n = brano.note, si = +$('#scritte').value, dita = si & 2 ? leDita() : null, ultima = []; daScrivere.sort((p, q) => q[0] - p[0]); g.textAlign = 'center'; g.lineJoin = 'round'; g.strokeStyle = '#0b0f14'; g.fillStyle = '#fff';
    for (const [yb, i] of daScrivere) { const k = n[i * 8 + 2], t = tasti[k], x = [dita?.[i] || '', si & 1 ? NOMI.map(k % 12) : ''].filter(Boolean).join(' '), u = Math.min(15 * D, (t.n ? t.l / .7 : t.l) * (si === 3 ? .4 : si === 2 ? .8 : .5)); if (!x || u < 6 * D || ultima[k] - yb < u * 1.05) continue; ultima[k] = yb; g.font = `700 ${u}px system-ui`; g.lineWidth = u * .3; g.strokeText(x, t.x + t.l / 2, yb - 2 * D); g.fillText(x, t.x + t.l / 2, yb - 2 * D); }
  }
  if (brano && modo === 1) onde16(y0); else if (brano && modo === 2) loSpartito(y0, pos);
  // Tastiera: note del brano, tasti da premere (giallo), tasti premuti da chi suona (bianco/rosso).
  const s = ult.s; if (s[2] && +$('#vista').value && ![...diti.values()].some(k => k >= 0)) seguiStudio(s);
  const manca = k => s[2] && (Math.floor(s[6 + (k >> 5)] / 2 ** (k & 31)) & 1);
  for (const nero of [false, true]) for (let k = da; k < a; k++) {
    const t = tasti[k]; if (t.n !== nero) continue; const h = nero ? hT * .6 : hT;
    g.fillStyle = '#0b0f14'; g.fillRect(t.x, y0, t.l, h);
    const mio = miei.has(k), lampo = gioco?.lampi.get(k); g.fillStyle = lampo && performance.now() - lampo.t < 260 ? VOTI[lampo.voto].c : mio || k === daLegare ? '#ff7aa8' : manca(k) ? '#ffd34d' : accesi.get(k) || (nero ? '#1b1f26' : '#f1f3f5');
    g.fillRect(t.x + D / 2, y0, t.l - D, h - (nero ? 3 * D : D));
    if (!nero && k % 12 === 0 && t.l > 14 * D) { g.fillStyle = '#5b6673'; g.font = `${11 * D}px system-ui`; g.textAlign = 'center'; g.fillText(NOMI.map(0) + (k / 12 - 1), t.x + t.l / 2, H - 6 * D); }
    const q = LETTERE[k - +$('#base').value]; if (q && (legando || (gioco || studia() || !$('#editor').hidden) && matchMedia('(hover:hover)').matches) && t.l > 12 * D) { g.fillStyle = nero ? '#fff' : '#10151b'; g.font = `600 ${12 * D}px system-ui`; g.textAlign = 'center'; g.fillText(q, t.x + t.l / 2, y0 + h - (nero ? 10 : 22) * D); }
  }
  tele.forEach((t, i) => riquadro(t, i));
  $('#avviso').hidden = !studia() || !brano;
  if (studia() && brano) { let nomi = []; if (s[2]) for (let k = 0; k < 128; k++) if (manca(k)) nomi.push(nomeTasto(k)); scriviSe($('#avviso'), (nomi.length ? T('Suona {0}. ', nomi.join(' ')) : '') + T('Giuste {0}, sbagliate {1}', s[4], s[5])); }
  if (!trascina && brano) { $('#barra').value = Math.max(0, pos); scriviSe($('#tempo'), ora(pos)); }
  if (s[3] && $('#play').textContent !== T('Suona') && !vuole) bottoni();
}
// Con poche ottave in vista, la nota da suonare deve comparire sempre.
function seguiStudio(s) { let primo = -1; for (let k = 0; k < 128; k++) if (Math.floor(s[6 + (k >> 5)] / 2 ** (k & 31)) & 1) { if (k >= da && k < a) return; if (primo < 0) primo = k; } if (primo >= 0) vista(primo); }
const scriviSe = (e, t) => { if (e.textContent !== t) e.textContent = t; };
const studia = () => studio.some(Boolean) || !brano?.vgm && +$('#mani').value > 0;
function riquadro(t, i) {
  misura(t); const c = t.getContext('2d'), w = t.width, h = t.height, n = brano?.note, o = attive[i].at(-1); c.clearRect(0, 0, w, h);
  const u = Math.max(1, Math.floor(h / 26)), viva = o !== undefined && !muto[i], x0 = w * .24, lw = w * .52, yy = h * .06, hh = h * .22, tim = canali[i].timbro;
  const vera = brano?.vgm && !suoni.reg && brano.macchina > 1, d = brano?.vgm && !suoni.reg && tim === 0 ? (o !== undefined ? n[o + 6] : t._d ?? 2) : canali[i].duty; if (tim === 0) t._d = d;
  c.strokeStyle = COLORI[i].c; c.globalAlpha = viva ? 1 : .45; c.lineWidth = Math.max(1.5, u * .8); c.beginPath();
  if (vera) onda(c, i, x0, yy, lw, hh, false);
  else if (tim === 0) { const k = [.125, .25, .5, .75][d] ?? .5; for (let j = 0; j < 2; j++) { const p = x0 + j * lw / 2; c.lineTo(p, yy); c.lineTo(p + k * lw / 2, yy); c.lineTo(p + k * lw / 2, yy + hh); c.lineTo(p + lw / 2, yy + hh); } }
  else if (tim === 1) { const tab = onde[d]; for (let j = 0; j < 64; j++) { const y = yy + hh * (1 - tab[j % 32] / 15); c.lineTo(x0 + j * lw / 64, y); c.lineTo(x0 + (j + 1) * lw / 64, y); } }
  else if (tim > 2 && tim !== 45) { const f = tim < Fatti.MIO ? forme[tim] ??= motore.forma(tim) : formaMia(tim - Fatti.MIO); for (let j = 0; j < 64; j++) c.lineTo(x0 + j * lw / 63, yy + hh * (1 - f[j]) / 2); }
  else { let r = 0x2f3; for (let j = 0; j < 26; j++) { r = (r >> 1) | (((r ^ (r >> 1)) & 1) << 14); const y = yy + (r & 1 ? 0 : hh); c.lineTo(x0 + j * lw / 26, y); c.lineTo(x0 + (j + 1) * lw / 26, y); } }
  c.stroke(); c.globalAlpha = 1;
  const meno = (s, y) => { const q = Math.min(u, Math.max(1, Math.floor(w * .94 / (s.length * 6)))); scrivi(c, s, Math.round((w - largo(s, q)) / 2), Math.round(y), q, '#fff'); };
  if (tim === 0 && !vera) meno(['12.5%', '25%', '50%', '75%'][d] ?? '-', h * .38);
  if (o !== undefined && n[o + 7]) meno('#', h * .69); else if (vera || !batte(tim)) meno(o !== undefined ? 'o' + (Math.floor(n[o + 2] / 12) - 1) + SIGLE[n[o + 2] % 12] : '-', h * .69);
}

// ---- comandi ----
$('#play').onclick = () => play();
$('#capo').onclick = () => { if (gioco) return inizia(); vai(-1.5); manda([13, 0, 0]); };
$('#barra').oninput = e => { trascina = true; scriviSe($('#tempo'), ora(e.target.value)); vai(+e.target.value); };
for (const t of ['change', 'pointerup', 'pointercancel', 'blur']) $('#barra').addEventListener(t, () => { trascina = false; });
$('#velocita').onchange = e => manda([3, 0, e.target.value / 100]);
$('#volume').oninput = e => manda([8, 0, +e.target.value]);
$('#ottava').onchange = e => manda([10, 0, e.target.checked ? 1 : 0]);
$('#base').onchange = () => tuttiSu();
$('#ripeti').onclick = () => {
  allenamento = null; conti();
  const p = Math.max(0, adesso());
  if (!ripeti) ripeti = [p]; else if (ripeti.length === 1) { if (p < ripeti[0] + .2) { $('#esito').textContent = T('La fine della ripetizione deve venire dopo l\'inizio.'); return; } ripeti.push(p); manda([6, 0, ripeti[0]], [7, 0, p], [2, 0, ripeti[0]]); }
  else { ripeti = null; manda([7, 0, 0], [6, 0, 0]); } bottoni();
};
$('#impo').onclick = e => { const p = $('#pannello'); p.hidden = !p.hidden; e.currentTarget.setAttribute('aria-expanded', !p.hidden); };
// Versione di prova pubblica, <html data-demo="pagina per installare">: solo i brani inclusi, niente file e niente dispositivi.
const DEMO = document.documentElement.dataset.demo;
if (DEMO !== undefined) { $('#file').disabled = $('#file').hidden = $('label[for=file]').hidden = $('#usb').hidden = $('#aiutoFile').hidden = $('#fileSuono').disabled = $('label[for=fileSuono]').hidden = true; $('#aiutoDemo').hidden = $('#installa').hidden = false; }
// Due indirizzi separati da uno spazio: italiano e inglese.
const versoInstalla = () => { if (DEMO !== undefined) { const v = DEMO.split(' '); $('#installa').href = (lingua() === 'en' && v[1]) || v[0] || '/'; } }; versoInstalla();
$('#file').onchange = e => { const f = e.target.files[0]; if (f && DEMO === undefined) daFile(f); e.target.value = ''; };
const daFile = f => apri(f.name, async () => { if (f.size > MAX) throw new Error('File troppo grande.'); return new Uint8Array(await f.arrayBuffer()); });
$('#esempi').onchange = e => { const v = e.target.value; if (v) prova(v); e.target.value = ''; e.target.blur(); };
let demo = null; const NOMI_DEMO = { 'prova.mid': 'Quattro canali', 'prova.vgm': 'Registri Game Boy', 'prova.gbs': 'Programma Game Boy', 'prova-nes.vgm': 'Registri NES', 'prova-sms.vgm': 'Registri Master System', 'prova-md.vgm': 'Registri Mega Drive', 'prova.nsf': 'Programma NES' }; const prova = v => apri(T(NOMI_DEMO[v]), async () => { const r = await fetch(v); if (!r.ok) throw new Error(T('brano non trovato')); return new Uint8Array(await r.arrayBuffer()); });
let sopra = 0; const posa = si => { clearTimeout(sopra); $('#posa').hidden = !si; if (si) sopra = setTimeout(posa, 400, false); };
addEventListener('dragover', e => { e.preventDefault(); if (DEMO !== undefined) { if (e.dataTransfer) e.dataTransfer.dropEffect = 'none'; return; } mosso = true; posa(true); });
addEventListener('drop', e => { e.preventDefault(); posa(false); const f = e.dataTransfer?.files[0]; if (f && DEMO === undefined) { mosso = true; daFile(f); } });

const cambiaGbs = () => { if (gbs) { const { nome, d } = gbs; apri(nome, () => d, +$('#quale').value); } };
$('#quale').onchange = $('#quanto').onchange = cambiaGbs;

// Tasti del computer, per posizione: valgono su ogni disposizione.
const CODICI = ['KeyZ', 'KeyS', 'KeyX', 'KeyD', 'KeyC', 'KeyV', 'KeyG', 'KeyB', 'KeyH', 'KeyN', 'KeyJ', 'KeyM', 'KeyQ', 'Digit2', 'KeyW', 'Digit3', 'KeyE', 'KeyR', 'Digit5', 'KeyT', 'Digit6', 'KeyY', 'Digit7', 'KeyU', 'KeyI', 'Digit9', 'KeyO', 'Digit0', 'KeyP'];
const giu = new Map(), diPartenza = () => new Map(CODICI.map((c, i) => [c, { i, l: c.at(-1) }]));
// Tasti scelti da chi suona: codice del tasto, distanza dal do di base e scritta. Restano in questo browser.
let legati = diPartenza(), legando = false, daLegare = -1; const LETTERE = {};
try { const v = JSON.parse(localStorage.getItem('tasti')); if (Array.isArray(v)) legati = new Map(v.filter(x => typeof x?.[0] === 'string' && Number.isInteger(x[1]) && Math.abs(x[1]) < 128 && typeof x[2] === 'string').slice(0, 128).map(([c, i, l]) => [c, { i, l: l.slice(0, 3) }])); } catch {}
function scritte() { for (const k in LETTERE) delete LETTERE[k]; for (const { i, l } of legati.values()) LETTERE[i] = l; }
scritte();
function salva() { scritte(); try { localStorage.setItem('tasti', JSON.stringify([...legati].map(([c, x]) => [c, x.i, x.l]))); } catch {} }
const nomeTasto = k => NOMI.map(k % 12) + (Math.floor(k / 12) - 1);
function lega(e) {
  if (e.code === 'Escape') { modoLega(false); e.preventDefault(); return true; }
  if (daLegare < 0 || !e.code || /^(Space|Tab|Enter|NumpadEnter|Arrow|F\d|Shift|Control|Alt|Meta|CapsLock)/.test(e.code)) return false;
  e.preventDefault(); if (e.repeat) return true;
  const i = daLegare - +$('#base').value; for (const [c, x] of legati) if (x.i === i) legati.delete(c);
  legati.set(e.code, { i, l: (e.key.length === 1 ? e.key : e.code.replace(/^(Key|Digit|Numpad)/, '')).toUpperCase().slice(0, 3) }); salva();
  $('#esito').textContent = T('{0}: tasto {1}. Tocca un altro tasto del pianoforte, o Esc per finire.', nomeTasto(daLegare), legati.get(e.code).l); daLegare = -1; return true;
}
function modoLega(si) { legando = si; daLegare = -1; tuttiSu(); $('#lega').setAttribute('aria-pressed', si); $('#lega').textContent = T(si ? 'Fine' : 'Scegli i tasti del computer'); $('#esito').textContent = T(si ? 'Tocca un tasto del pianoforte, poi premi il tasto del computer che vuoi.' : 'Tasti del computer salvati.'); }
$('#lega').onclick = () => modoLega(!legando);
$('#slega').onclick = () => { legati = diPartenza(); salva(); $('#esito').textContent = T('Tasti del computer di partenza.'); };
$('#vista').onchange = () => vista(brano ? brano.note[2] : 60);
$('#giu').onclick = () => vista(da - 12); $('#su').onclick = () => vista(da + 12);
const scrive = e => e.target.matches?.('select, input:not([type=range]):not([type=checkbox])');
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey || scrive(e)) return;
  if (legando && lega(e)) return;
  const i = legati.get(e.code)?.i;
  if (i !== undefined) { if (!e.repeat && !giu.has(e.code)) { const k = i + +$('#base').value; giu.set(e.code, k); tasto(k, true); } e.preventDefault(); }
  else if (e.code === 'Space' && !e.target.matches?.('button, input, label')) { e.preventDefault(); if (!e.repeat) play(); }
  else if ((e.code === 'ArrowLeft' || e.code === 'ArrowRight') && brano && !gioco && !e.target.matches?.('input')) { e.preventDefault(); vai(adesso() + (e.code === 'ArrowLeft' ? -5 : 5)); }
});
addEventListener('keyup', e => { const k = giu.get(e.code); if (k !== undefined) { giu.delete(e.code); tasto(k, false); } });
function tuttiSu() { giu.clear(); diti.clear(); pedale = false; for (const k of tenuti) miei.set(k, 0); tenuti.clear(); for (const k of [...miei.keys()]) tasto(k, false); }
addEventListener('blur', tuttiSu); document.addEventListener('visibilitychange', () => { if (document.hidden) tuttiSu(); });

// Dopo un clic il pulsante non trattiene lo Spazio; chi usa Tab invece tiene il suo posto.
let colPuntatore = false;
addEventListener('pointerdown', () => { colPuntatore = mosso = true; }, true); addEventListener('keydown', () => { colPuntatore = false; mosso = true; }, true);
for (const t of ['click', 'change']) addEventListener(t, e => { if (colPuntatore && e.target.matches?.(t === 'click' ? 'button' : 'select, input')) e.target.blur(); });

// Dita e mouse sulla tastiera disegnata.
const diti = new Map();
function sotto(e) { const r = tela.getBoundingClientRect(), x = (e.clientX - r.left) * W / r.width, y = (e.clientY - r.top) * H / r.height - (H - hT); if (y < 0) return -1;
  let b = -1; for (let k = da; k < a; k++) { const t = tasti[k]; if (x >= t.x && x < t.x + t.l) { if (t.n && y < hT * .6) return k; if (!t.n) b = k; } } return b; }
function dito(e, fine) { const era = diti.get(e.pointerId), k = fine ? -1 : sotto(e); if (era === k) return; if (era >= 0) { diti.delete(e.pointerId); if (![...diti.values()].includes(era)) tasto(era, false); } if (k >= 0) { diti.set(e.pointerId, k); tasto(k, true); } else if (!fine) diti.set(e.pointerId, -1); else diti.delete(e.pointerId); }
tela.onpointerdown = e => { const k = sotto(e); if (k < 0) return; if (legando) { daLegare = k; $('#esito').textContent = T('{0}: ora premi il tasto del computer.', nomeTasto(k)); return; } try { tela.setPointerCapture(e.pointerId); } catch {} dito(e); };
tela.onpointermove = e => { if (diti.has(e.pointerId)) dito(e); };
tela.onpointerup = tela.onpointercancel = e => dito(e, true);

// Pianoforte o tastiera MIDI. Col pedale giù le note lasciate continuano finché si alza.
let pedale = false; const tenuti = new Set();
$('#usb').onclick = async () => {
  if (DEMO !== undefined) return;
  if (!navigator.requestMIDIAccess) { $('#esito').textContent = T('Questo browser non gestisce le tastiere MIDI: usare Chrome, Edge o Firefox.'); return; }
  let m; try { m = await navigator.requestMIDIAccess(); } catch { $('#esito').textContent = T('Permesso per il pianoforte negato.'); return; }
  const collega = () => {
    usb = 0; const nomi = [];
    for (const x of m.inputs.values()) if (x.state === 'connected') { usb++; nomi.push(x.name || T('senza nome')); x.onmidimessage = ({ data: [st, k, v] }) => { const c = st & 240; if (c === 144 && v > 0) { tenuti.delete(k); tasto(k, true, v); } else if (c === 128 || c === 144) { if (pedale) { tenuti.add(k); miei.delete(k); } else tasto(k, false); } else if (c === 176 && k === 64) { pedale = v >= 64; if (!pedale) { for (const q of tenuti) tasto(q, false); tenuti.clear(); } } }; }
    if (!usb) tuttiSu();
    $('#esito').textContent = usb ? T('Pianoforte collegato: {0}', nomi.join(', ')) : T('Nessun pianoforte trovato: collegalo e accendilo, si aggancia da solo.'); $('#usb').setAttribute('aria-pressed', usb > 0);
  };
  m.onstatechange = collega; collega(); audio().then(() => ctx.resume()).catch(() => {});
};

if (matchMedia('(max-width:600px), (max-height:600px)').matches) { $('#gioca').after($('#apriEditor')); $('#pannello').prepend(crea('div', { className: 'riga' }, $('#volume').parentElement, $('#usb'), $('#registra'), $('#ripeti'), $('#velocita').parentElement, $('#quiMani'))); }

// ---- mani, metronomo, scritte ----
$('#soglia').append(crea('option', { value: 0, textContent: T('Automatico') }), ...Array.from({ length: 49 }, (_, i) => crea('option', { value: 36 + i, textContent: nomeTasto(36 + i) })));
$('#mani').onchange = e => { const v = +e.target.value; if (v) studio.forEach((x, i) => { if (x) { studio[i] = false; manda([9, i, 0]); } }); if (brano) brano.spartito = null; manda([17, 0, v], [13, 0, 0]); if (brano) pannelli(); };
$('#soglia').onchange = e => { const v = +e.target.value; manda([18, 0, v]); if (brano && !brano.vgm) { motore.cambia(18, 0, v); organizza(); } };
$('#metro').onchange = e => manda([19, 0, e.target.checked ? 1 : 0]); $('#conto').onchange = e => manda([20, 0, e.target.checked ? 1 : 0]);
// Con le mani separate il colore dice la mano: blu la destra, arancio la sinistra.
const tinta = (c, i, mani) => mani ? COLORI[brano.lato(i) === 2 ? 1 : 0].c : COLORI[c].c;
function leDita() {
  if (brano.dita) return brano.dita; const n = brano.note, m = [[], []], out = new Uint8Array(brano.n);
  for (let i = 0; i < brano.n; i++) if (!n[i * 8 + 7]) m[(brano.lato(i) || (n[i * 8 + 2] < 60 ? 2 : 1)) - 1].push({ t: n[i * 8], k: n[i * 8 + 2], i });
  diteggia(m[0], false, out); diteggia(m[1], true, out); return (brano.dita = out);
}

// ---- viste: cascata, canali, spartito ----
let traccia = false;
const quale = () => { const m = +$('#modo').value; return m === 2 && !brano?.misure?.length ? 0 : m; };
function tracce(forza) { const si = +$('#modo').value === 1 || !!brano && brano.macchina > 1 && !suoni.reg; if (forza || si !== traccia) { traccia = si; voce?.port.postMessage({ tracce: si ? canali.length : 0 }); } }
function modi() { if (brano && +$('#modo').value === 2 && !brano.misure.length) $('#esito').textContent += ' ' + T('Lo spartito serve battute scritte nel file: qui non ci sono.'); $('#canali').classList.toggle('solo', quale() === 1); tastiera(); tracce(false); }
$('#modo').onchange = modi;
// L'onda vera di un canale, ferma sul primo passaggio per lo zero.
function onda(c, i, x, y, l, h, piena) {
  const o = suona && ult.o, b = i * 512, m = y + h / 2; if (!o || o.length < b + 512) { c.moveTo(x, m); c.lineTo(x + l, m); return 0; }
  let z = 0, p = 0; for (let j = 0; j < 512; j++) p = Math.max(p, Math.abs(o[b + j])); for (let j = 1; j < 256; j++) if (o[b + j - 1] <= 0 && o[b + j] > 0) { z = j; break; }
  const k = piena ? .9 : .8 / Math.max(.15, p); for (let j = 0; j < 256; j++) { const v = Math.max(-1, Math.min(1, o[b + z + j] * k)); c.lineTo(x + j * l / 255, m - v * h / 2); } return p;
}
function onde16(alto) {
  const n = canali.length, col = n > 8 ? 2 : 1, righe = Math.ceil(n / col), h = alto / righe, w = W / col;
  for (let i = 0; i < n; i++) {
    const x = Math.floor(i / righe) * w, y = (i % righe) * h, s = Math.min(h * .3, 17 * D), viva = attive[i].at(-1), mio = brano.note, u = Math.max(1, Math.floor(Math.min(h / 17, 4 * D)));
    g.fillStyle = COLORI[i].f; g.fillRect(x, y, w - D, h - D); g.fillStyle = '#fff'; g.font = `600 ${s}px system-ui`; g.textAlign = 'left'; g.fillText(nomeCanale(i), x + 8 * D, y + s * 1.2);
    scrivi(g, viva === undefined || muto[i] ? '-' : mio[viva + 7] ? '#' : 'o' + (Math.floor(mio[viva + 2] / 12) - 1) + SIGLE[mio[viva + 2] % 12], Math.round(x + 8 * D), Math.round(y + s * 1.6), u, '#fff');
    const a = x + Math.max(w * .2, 90 * D), l = x + w - 26 * D - a; g.strokeStyle = COLORI[i].c; g.lineWidth = 2 * D; g.lineJoin = 'round'; g.beginPath(); const p = onda(g, i, a, y + 3 * D, l, h - 7 * D, true); g.stroke();
    g.fillStyle = '#0006'; g.fillRect(x + w - 18 * D, y + 5 * D, 9 * D, h - 11 * D); const v = Math.min(1, p) * (h - 11 * D); g.fillStyle = COLORI[i].c; g.fillRect(x + w - 18 * D, y + h - 6 * D - v, 9 * D, v);
  }
}
function loSpartito(alto, pos) {
  if (!brano.spartito) {
    const n = brano.note, m = brano.musica, l = [], solo = studio.some(Boolean); for (let i = 0; i < brano.n; i++) if (!n[i * 8 + 7] && (gioco ? gioco.mie.has(i) : !solo || studio[n[i * 8 + 4]])) l.push({ q: m[i * 3], d: m[i * 3 + 1], k: n[i * 8 + 2], mano: solo ? 0 : m[i * 3 + 2] });
    brano.spartito = componi(l, brano.misure, brano.chiave ?? armatura(l.map(x => x.k)));
    const o = (brano.n - 1) * 8; brano.tempi = tempi([...brano.misure.map(b => [b[0], b[1]]), ...Array.from({ length: brano.n }, (_, i) => [n[i * 8], m[i * 3]])], m[(brano.n - 1) * 3 + 1] > 0 ? n[o + 1] / m[(brano.n - 1) * 3 + 1] : 0);
  }
  g.save(); disegnaSpartito(g, W, alto, D, brano.spartito, quarti(brano.tempi, pos)); g.restore();
}

// ---- gioco ----
let salti = 0, gioco = null; // { p: la partita, mie: note da suonare, via: il brano è ripartito davvero, lampi: ultimo voto di ogni tasto }
const VOTI = { perfetto: { c: '#57e08a', n: 'Perfetto' }, ottimo: { c: '#b5e65a', n: 'Ottimo' }, buono: { c: '#ffd34d', n: 'Buono' }, sufficiente: { c: '#ffb347', n: 'Sufficiente' }, vuoto: { c: '#ff8a7d', n: 'A vuoto' }, mancata: { c: '#ff8a7d', n: 'Mancata' }, riprova: { c: '#ff8a7d', n: 'Da riprovare' } };
// Le tracce sono i canali con una melodia; in un MIDI anche le due mani, che però non si possono zittire da sole.
const dellaTraccia = x => { const n = brano.note, l = []; for (let i = 0; i < brano.n; i++) { const o = i * 8; if (!n[o + 7] && (x[0] === 'm' ? brano.lato(i) === +x.slice(1) : n[o + 4] === +x.slice(1))) l.push(i); } return l; };
function basi(l) { const n = brano.note, d = new Set([...legati.values()].map(x => x.i)); let base = 60, meglio = -1; for (const o of $('#base').options) { const q = l.filter(i => d.has(n[i * 8 + 2] - o.value)).length; if (q > meglio) { meglio = q; base = +o.value; } } return [base, meglio]; }
function controllaTraccia() {
  const x = $('#giocoTraccia').value, l = x ? dellaTraccia(x) : [], [, q] = basi(l), fuori = l.length - q;
  $('#giocoGuida').disabled = x[0] === 'm'; if (x[0] === 'm') $('#giocoGuida').checked = true; $('#giocoVia').disabled = !l.length;
  const e = $('#giocoTasti'), stretta = fuori > 0 && !usb && matchMedia('(hover:hover)').matches; if (stretta || $('#ottava').checked) $('#giocoOttave').checked = true;
  e.hidden = !stretta; e.textContent = T('I tasti del computer arrivano a {0} note su {1}: le altre si prendono in un\'altra ottava.', q, l.length);
}
$('#giocoTraccia').onchange = controllaTraccia;
function apriGioco(fatta = null) {
  const s = $('#giocoTraccia'), era = s.value; const voci = brano.melodia.flatMap((q, i) => q ? [[`c${i}`, `${nomeCanale(i)} (${T('{0} note', q)})`]] : []);
  if (!brano.vgm) for (const [m, t] of [[1, 'Mano destra'], [2, 'Mano sinistra']]) { const q = dellaTraccia('m' + m).length; if (q) voci.push(['m' + m, `${T(t)} (${T('{0} note', q)})`]); }
  s.replaceChildren(...voci.map(([value, textContent]) => crea('option', { value, textContent }))); if (voci.some(([v]) => v === era)) s.value = era; s.parentElement.hidden = voci.length < 2;
  $('#giocoTitolo').textContent = T(fatta ? 'Partita finita' : 'Gioca'); $('#giocoEsito').hidden = !fatta; $('#giocoAiuto').hidden = !!fatta; $('#giocoVia').textContent = T(fatta ? 'Gioca ancora' : 'Inizia');
  if (fatta) {
    const { c, era: primo } = fatta; $('#giocoPunti').textContent = T('{0}: {1} punti su {2}', T(VOTI[giudizio(c.precisione)].n), c.punti, c.massimo); $('#giocoPunti').style.color = VOTI[giudizio(c.precisione)].c;
    $('#giocoVoci').replaceChildren(...[['Precisione', c.precisione + '%'], ['Note prese', `${c.prese}/${c.note}`], ['Perfetto', c.perfetto], ['Ottimo', c.ottimo], ['Buono', c.buono], ['Sufficiente', c.sufficiente], ['Mancate', c.mancata], ['Tasti a vuoto', c.vuoto], ['Serie migliore', c.migliore]].map(([k, v]) => crea('div', {}, crea('dt', { textContent: T(k) }), crea('dd', { textContent: v }))));
    $('#giocoNota').textContent = [primo < 0 ? '' : c.precisione > primo ? T('Nuovo primato: prima era {0}%.', primo) : T('Il tuo primato è {0}%.', primo), c.prese < 5 ? '' : Math.abs(c.scarto) < 15 ? T('In media sei a tempo.') : T(c.scarto < 0 ? 'In media suoni {0} millesimi in anticipo.' : 'In media suoni {0} millesimi in ritardo.', Math.abs(c.scarto))].filter(Boolean).join(' ');
  }
  controllaTraccia(); $('#giocoScelta').hidden = false; $('#giocoTitolo').focus({ preventScroll: true });
}
const chiudiGioco = () => { $('#giocoScelta').hidden = true; };
$('#gioca').onclick = () => { if (gioco) { smetti(); play(false); } else if ($('#giocoScelta').hidden) { if (vuole) play(false); chiudiEditor(); apriGioco(); } else chiudiGioco(); };
$('#giocoChiudi').onclick = chiudiGioco; $('#giocoVia').onclick = () => inizia();
// Con una mano sola le note vengono da più canali: i tasti prendono il suono di quello che ne ha di più.
const piuUsato = l => { const c = new Array(16).fill(0); for (const i of l) c[brano.note[i * 8 + 4]]++; return c.indexOf(Math.max(...c)); };
async function inizia() {
  const x = $('#giocoTraccia').value, l = dellaTraccia(x), n = brano.note, livello = +$('#giocoLivello').value, velocita = $('#velocita').value / 100, ottave = $('#giocoOttave').checked; if (!l.length) return;
  smetti(); chiudiGioco(); chiudiEditor(); tuttiSu(); allenamento = null; ripeti = null; $('#mani').value = '0'; studio.fill(false); brano.spartito = null; if (!usb) $('#base').value = basi(l)[0]; pannelli();
  const c = x[0] === 'c' ? +x.slice(1) : -1, zitto = c >= 0 && !$('#giocoGuida').checked && !muto[c];
  const io = gioco = { p: partita(l.map(i => [n[i * 8], n[i * 8 + 2]]), { livello, velocita, ottave }), mie: new Set(l), via: false, salto: ++salti, lampi: new Map(), zitto: zitto ? c : -1, voto: '', chi: [impronta(new Uint8Array(Float64Array.from(l.flatMap(i => [n[i * 8], n[i * 8 + 2]])).buffer)), livello, velocita, +ottave].join('.') };
  vista(n[l[0] * 8 + 2]); conti(); bottoni(); $('#giocoConto').hidden = false; contoGioco();
  try { await audio(); } catch { if (gioco === io) smetti(); return; } if (gioco !== io) return;
  manda([7, 0, 0], [6, 0, 0], [17, 0, 0], ...studio.map((_, i) => [9, i, 0]), [13, 0, 0], [22, 0, c >= 0 ? c : piuUsato(l)], ...(zitto ? [[5, c, 1]] : [])); voce.port.postMessage({ set: [], salto: io.salto }); vai(-1.5); await play(true);
}
// Finisce la partita, senza risultato, e rimette il volume della traccia.
function smetti() { if (!gioco) return; const z = gioco.zitto; gioco = null; if (brano) brano.spartito = null; manda([22, 0, 0]); if (z >= 0) manda([5, z, muto[z] ? 1 : 0]); $('#giocoConto').hidden = true; bottoni(); }
function contoGioco() { const c = gioco.p.conto; scriviSe($('#giocoConto'), T('Punti {0}, serie {1}', c.punti, gioco.p.serie) + (gioco.voto && '. ' + T(VOTI[gioco.voto].n))); $('#giocoConto').style.color = gioco.voto ? VOTI[gioco.voto].c : ''; }
function giudica(k) { const r = gioco.p.premi(k, adesso()); gioco.voto = r.voto; gioco.lampi.set(k, { voto: r.voto, t: performance.now() }); contoGioco(); }
function segui(pos) {
  if (!gioco.via) return;
  if (gioco.p.avanza(pos)) { gioco.voto = 'mancata'; contoGioco(); }
  const x = gioco.p.prossima; if (x && +$('#vista').value && (x.k < da || x.k >= a) && x.t - pos < 1.5 && ![...diti.values()].some(k => k >= 0)) vista(x.k);
  if (pos < gioco.p.fine && !ult.s[3]) return;
  gioco.p.avanza(Infinity); const c = gioco.p.conto, chi = gioco.chi; smetti(); play(false); apriGioco({ c, era: primato(chi, c.precisione) });
}

// ---- registrazione e WAV ----
let presa = null, diNastro = () => '';
$('#registra').onclick = () => {
  const si = !nastro.attivo; $('#registra').setAttribute('aria-pressed', si); $('#registra').textContent = T(si ? 'Ferma' : 'Registra');
  if (si) { presa = null; nastro.inizia(); audio().then(() => ctx.resume()).catch(() => {}); } else presa = nastro.ferma(performance.now());
  $('#nastro').hidden = false; $('#nastroSalva').hidden = $('#nastroApri').hidden = !presa; diNastro = () => si ? T('Registro quello che suoni.') : presa ? T('Registrate {0} note.', nastro.quante) : T('Registrazione vuota: nessuna nota suonata.'); $('#nastroTesto').textContent = diNastro();
};
$('#nastroSalva').onclick = () => presa && salvaFile('midi-player.mid', [presa], 'audio/midi');
$('#nastroApri').onclick = () => { if (presa) { const d = presa; $('#nastro').hidden = true; apri(T('La mia registrazione'), () => d); } };
$('#wav').onclick = async e => {
  if (!brano) return; const b = e.currentTarget, sec = brano.durata / ($('#velocita').value / 100); if (sec > 1200) { $('#esito').textContent = T('Troppo lungo da salvare: al massimo 20 minuti.'); return; }
  b.disabled = true; const nome = $('#titolo').textContent.replace(/[^\p{L}\p{N} _-]+/gu, '').trim().slice(0, 80) || 'midi-player';
  try { const r = await motore.esporta(dati, tuttiISet().filter(([c]) => ![6, 7, 9, 17, 19, 20, 22, 24].includes(c)).map(x => x[0] === 8 ? [8, 0, .8] : x), sec, p => { $('#esito').textContent = T('Preparo il file: {0}%', p); });
    salvaFile(nome + '.wav', [testaWav(r.campioni), ...r.pezzi], 'audio/wav'); $('#esito').textContent = T('File pronto: {0} secondi di audio.', Math.round(r.campioni / 48000)); } catch (x) { $('#esito').textContent = T(x.message); }
  b.disabled = false;
};

// ---- editor dei suoni ----
// Ogni comando arriva subito al motore, anche a nota tenuta. Le note suonate mentre l'editor è aperto usano il suono che si sta facendo.
let passi = [], daInviare = 0, mandati = null, frase = [];
const detta = s => { $('#editorDetto').textContent = s; }, suono = () => suoniMiei[aperto];
// Si scrive solo il posto toccato, sopra quello che c'è adesso: un'altra scheda può averne aggiunti.
let visti = Fatti.scritti(), conservati = true; const NON = 'Suoni non conservati: memoria del browser piena o vietata. Salvali su file.';
function conserva(i = aperto) {
  if (daInviare) { cancelAnimationFrame(daInviare); daInviare = 0; if (suono()) inviaOra(); } // il volume calcolato va scritto già aggiornato
  allinea(i); const l = Fatti.scritti() ? Fatti.leggi() : suoniMiei.slice(); if (i >= 0) l[i] = suoniMiei[i];
  conservati = Fatti.scrivi(l); if (conservati) visti = Fatti.scritti(); else detta(T(NON));
}
// Prende i suoni cambiati da un'altra scheda, tranne il posto che si sta scrivendo qui.
function allinea(tranne = -1) {
  const ora = Fatti.scritti(); if (!ora || !visti || !conservati) return; const l = Fatti.leggi(), nuovi = ora.flatMap((x, i) => i !== tranne && x !== visti[i] ? [i] : []); visti = ora; if (!nuovi.length) return;
  for (const i of nuovi) { passi = passi.filter(x => x[0] !== i); if (l[i]) { suoniMiei[i] = l[i]; formeMie[i] = undefined; manda(...setDi(i)); } else togli(i); }
  if (!suono()) { zittisci(); aperto = suoniMiei.findIndex(Boolean); } if (nuovi.includes(aperto)) mandati = null;
  if ($('#editor').hidden) { if (brano) { pannelli(); parti(); } } else { mostraEditor(true); if (nuovi.includes(aperto) || !suono()) saluta(); }
}
// Il posto si libera; i canali che usavano quel suono passano al pianoforte.
function togli(i) { const v = Fatti.MIO + i; let r = null; canali.forEach((c, k) => { if (c.timbro === v) { manda([14, k, 20]); r = motore.cambia(14, k, 20); } }); suoniMiei[i] = null; formeMie[i] = undefined; if (r) rileggi(r); }
const saluta = () => detta(suono() ? T('I tasti suonano questo suono: provalo mentre lo cambi.') : T('Scegli da quale suono partire.'));
addEventListener('storage', e => { if (e.key === 'suoni') allinea(); });
function segnaPasso() { passi.push([aperto, suono().p.slice()]); if (passi.length > 60) passi.shift(); $('#annullaSuono').disabled = false; }
// Al motore va solo quello che è cambiato, al massimo una volta per fotogramma.
function invia() { daInviare ||= requestAnimationFrame(() => { daInviare = 0; if (suono()) inviaOra(); }); }
function inviaOra() {
  const p = suono().p, m = motore.misura(p); p[22] = Math.min(6, m.volume * p[23]); formeMie[aperto] = m.forma;
  const era = mandati?.i === aperto ? mandati.p : null; manda(...setDi(aperto).filter(([, k, v]) => !era || era[k % 64] !== v)); mandati = voce ? { i: aperto, p: p.slice() } : null; disegnaSuono();
}
function tela2(c) { misura(c); const x = c.getContext('2d'), d = Math.min(3, devicePixelRatio || 1); x.clearRect(0, 0, c.width, c.height); x.lineWidth = 2 * d; x.lineJoin = 'round'; return [x, c.width, c.height, d]; }
function disegnaSuono() {
  if ($('#editor').hidden || !suono()) return; const p = suono().p, mano = p[0] === 3; { const [x, w, h, d] = tela2($('#telaOnda')); x.strokeStyle = '#33404f'; x.lineWidth = d; x.beginPath(); x.moveTo(0, h / 2); x.lineTo(w, h / 2); x.stroke(); x.fillStyle = x.strokeStyle = '#4b9bf5';
    const y = v => h / 2 - v * (h / 2 - 6 * d); if (mano) for (let k = 0; k < 32; k++) { const a = y(p[32 + k]); x.fillRect(k * w / 32 + d / 2, Math.min(a, h / 2) - d, w / 32 - d, Math.abs(a - h / 2) + 2 * d); } else { x.lineWidth = 2 * d; x.beginPath(); formaMia(aperto).forEach((v, j) => x.lineTo(j * w / 63, y(v))); x.stroke(); } }
  { const [x, w, h, d] = tela2($('#telaTempo')), { l, su } = Fatti.sagoma(p), y = v => h - 4 * d - v * (h - 10 * d); x.strokeStyle = '#33404f'; x.beginPath(); x.moveTo(su * w, 0); x.lineTo(su * w, h); x.stroke(); x.strokeStyle = '#57c763'; x.beginPath(); for (const [a, b] of l) x.lineTo(a * w, y(b)); x.stroke(); }
}
function comandiSuono() {
  const v = suono().p; $('#tipoSuono').value = v[0]; const f = Fatti.FORMA[v[0]]; $('#formaSuono').hidden = !f; if (f) { $('#formaSuono').replaceChildren(...f.map((x, i) => crea('option', { value: i, textContent: T(x) }))); $('#formaSuono').value = v[1]; }
  $('#ondePronte').hidden = v[0] !== 3; $('#telaOnda').classList.toggle('disegna', v[0] === 3); $('#telaOnda').setAttribute('aria-label', T(v[0] === 3 ? 'Disegna l\'onda col dito o col mouse' : 'Forma dell\'onda'));
  $('#comandi').replaceChildren(...Fatti.comandi(v).flatMap(([titolo, l]) => [crea('h3', { textContent: T(titolo) }), ...l.map(c => {
    const o = crea('output', {}), i = crea('input', { type: 'range', min: 0, max: 1000 }), detto = () => { o.textContent = Fatti.scritto(c, v[c[0]], T, lingua() === 'it'); i.setAttribute('aria-valuetext', o.textContent); }; i.value = Fatti.versoCursore(c, v[c[0]]); detto();
    let preso = false; i.oninput = () => { if (!preso) { segnaPasso(); preso = true; } v[c[0]] = Fatti.daCursore(c, +i.value); detto(); invia(); }; i.onchange = () => { preso = false; conserva(); }; return crea('label', {}, T(c[1]), o, i);
  })]));
}
// Rilegge tutto l'editor. `intero`: anche i menu dei timbri nel resto della pagina.
function mostraEditor(intero = false) {
  const c = $('#mioSuono'), s = suono(); c.replaceChildren(...(suoniMiei.some(Boolean) ? [] : [crea('option', { value: -1, textContent: T('Ancora nessuno') })]), ...suoniMiei.flatMap((x, i) => x ? [crea('option', { value: i, textContent: nomeMio(i) })] : [])); c.value = s ? aperto : -1; c.disabled = !s;
  $('#nuovoSuono').replaceChildren(crea('option', { value: '', textContent: T('Nuovo, partendo da…') }), ...Object.entries(TIMBRI).flatMap(([g, l]) => { const v = Object.entries(l).filter(([k]) => +k > 2 && +k < 45); return v.length ? [crea('optgroup', { label: T(g) }, ...v.map(([k, x]) => crea('option', { value: k, textContent: T(x) })))] : []; })); $('#nuovoSuono').disabled = !suoniMiei.includes(null);
  $('#editorDentro').hidden = !s; $('#copiaSuono').disabled = !suoniMiei.includes(null); $('#annullaSuono').disabled = !passi.some(([i]) => i === aperto); manda([24, 0, inProva()]);
  if (s) { $('#nomeSuono').value = nomeMio(aperto); $('#tipoSuono').replaceChildren(...Fatti.TIPI.map((x, i) => crea('option', { value: i, textContent: T(x) }))); comandiSuono(); mettiVoci(); inviaOra(); }
  if (intero && brano) { pannelli(); parti(); }
}
// I canali che possono cambiare suono: con i registri originali di una console nessuno.
function mettiVoci() { const libero = brano && !(brano.vgm && !suoni.reg); $('#mettiSuono').hidden = !brano; $('#mettiSuono').disabled = !libero; $('#mettiSuono').replaceChildren(crea('option', { value: '', textContent: T(libero ? 'Usalo su…' : 'Suono originale: cambia Suoni') }), ...(libero ? canali.flatMap((c, i) => batte(c.timbro) ? [] : [crea('option', { value: i, textContent: nomeCanale(i) + (c.timbro === Fatti.MIO + aperto ? ' ✓' : '') })]) : [])); }
function posizioneEditor() { const e = $('#editor'); if (e.hidden) return; const r = tela.getBoundingClientRect(), y = r.bottom - hT / D - 8; e.style.maxHeight = Math.max(120, y - 8) + 'px'; }
function apriEditor() { chiudiGioco(); if (!suono()) aperto = suoniMiei.findIndex(Boolean); $('#editor').hidden = false; $('#apriEditor').setAttribute('aria-pressed', true); saluta(); mandati = null; mostraEditor(); posizioneEditor(); $('#editorTitolo').focus({ preventScroll: true }); }
function chiudiEditor() { if ($('#editor').hidden) return; zittisci(); $('#editor').hidden = true; $('#apriEditor').setAttribute('aria-pressed', false); manda([24, 0, 0]); }
function aggiungi(nome, p) { allinea(); const i = suoniMiei.indexOf(null); if (i < 0) { detta(T('Hai già {0} suoni: eliminane uno.', Fatti.POSTI)); return false; } suoniMiei[i] = { nome: Fatti.nomePulito(nome), p }; aperto = i; mandati = null; saluta(); mostraEditor(true); conserva(); return true; }
// Una frase breve, che non entra né nella registrazione né nei punti.
const saggio = (k, giu) => { manda([25, 0, 1]); voce?.port.postMessage({ tasto: k, giu, forza: 100 }); manda([25, 0, 0]); };
const zittisci = () => { for (const [x, k] of frase) { clearTimeout(x); if (k >= 0) saggio(k, false); } frase = []; };
async function ascolta() { zittisci(); await audio(); await ctx.resume(); if ($('#editor').hidden) return; const nota = (k, a, b) => { frase.push([setTimeout(() => saggio(k, true), a), k], [setTimeout(() => saggio(k, false), b), -1]); }; [60, 64, 67].forEach((k, i) => nota(k, i * 220, i * 220 + 200)); for (const k of [48, 60, 64, 67, 72]) nota(k, 700, 1700); }
const cambiaTutto = p => { segnaPasso(); const v = suono().p; p.forEach((x, i) => { v[i] = x; }); comandiSuono(); inviaOra(); conserva(); };
$('#apriEditor').onclick = () => $('#editor').hidden ? apriEditor() : chiudiEditor(); $('#editorChiudi').onclick = chiudiEditor;
$('#mioSuono').onchange = e => { aperto = +e.target.value; mandati = null; mostraEditor(); };
// Menu che fanno subito qualcosa: con le frecce si scorre soltanto, si conferma con Invio.
function menu(s, fai) {
  let tasti = false; s.onpointerdown = s.onfocus = () => { tasti = false; }; s.onblur = () => { if (tasti) { tasti = false; s.value = ''; } };
  s.onkeydown = e => { if (e.key === 'Enter' && tasti && s.value) { e.preventDefault(); tasti = false; fai(+s.value); } else if (!e.ctrlKey && !e.metaKey && e.key !== 'Tab') tasti = true; };
  s.onchange = () => { if (!s.value) return; if (tasti) detta(T('Premi Invio per confermare: {0}.', s.selectedOptions[0].textContent)); else fai(+s.value); };
}
menu($('#nuovoSuono'), t => { const p = motore.ricetta(t); p[18] ||= p[14] ? 5.3 : .7; p[23] = 1; aggiungi(nomeTimbro(t), p); });
$('#nomeSuono').onchange = e => { suono().nome = Fatti.nomePulito(e.target.value); mostraEditor(true); conserva(); };
menu($('#mettiSuono'), i => { const v = Fatti.MIO + aperto; manda([14, i, v]); rileggi(motore.cambia(14, i, v)); if (canali[i]?.timbro === v) detta(T('{0} adesso suona così.', nomeCanale(i))); });
$('#tipoSuono').onchange = e => { const t = +e.target.value, m = motore.ricetta(Fatti.MODELLO[t]), p = suono().p.slice(); for (const k of [1, 2, 3, 4, 5, 6, 7, 8, 9, 16, 17]) p[k] = m[k]; p[0] = t; cambiaTutto(p); };
$('#formaSuono').onchange = e => { const p = suono().p.slice(); p[1] = +e.target.value; cambiaTutto(p); };
$('#provaSuono').onclick = ascolta; $('#casoSuono').onclick = () => { cambiaTutto(Fatti.aCaso()); ascolta(); };
$('#annullaSuono').onclick = () => { const i = passi.findLastIndex(x => x[0] === aperto); if (i < 0) return; const [[, p]] = passi.splice(i, 1), v = suono().p; p.forEach((x, k) => { v[k] = x; }); comandiSuono(); inviaOra(); conserva(); $('#annullaSuono').disabled = !passi.some(x => x[0] === aperto); };
$('#copiaSuono').onclick = () => { aggiungi(T('{0}, copia', nomeMio(aperto)), suono().p.slice()); };
$('#viaSuono').onclick = () => {
  if (!confirm(T('Eliminare «{0}»? Non si può annullare.', nomeMio(aperto)))) return; zittisci(); const i = aperto; passi = passi.filter(x => x[0] !== i); togli(i); aperto = suoniMiei.findIndex(Boolean); mandati = null; mostraEditor(true); saluta(); conserva(i);
};
$('#ondePronte').append(...Object.entries(Fatti.ONDE).map(([n, f]) => { const b = crea('button', {}, T(n)); b.dataset.onda = n; b.onclick = () => { const p = suono().p.slice(); Fatti.punti(f).forEach((x, k) => { p[32 + k] = x; }); cambiaTutto(p); }; return b; }));
{ // L'onda si disegna trascinando; fra due punti lontani si riempie in linea retta.
  const c = $('#telaOnda'); let era = null; const punto = e => { const r = c.getBoundingClientRect(), h = r.height; return [Math.min(31, Math.max(0, Math.floor((e.clientX - r.left) / r.width * 32))), Math.min(1, Math.max(-1, (h / 2 - (e.clientY - r.top)) / (h / 2 - 6)))]; };
  const segna = e => { const [k, v] = punto(e), [j, w] = era ?? [k, v], p = suono().p, n = Math.abs(k - j); for (let i = 0; i <= n; i++) p[32 + j + Math.sign(k - j) * i] = n ? w + (v - w) * i / n : v; era = [k, v]; invia(); };
  c.onpointerdown = e => { if (suono()?.p[0] !== 3 || e.button) return; e.preventDefault(); c.setPointerCapture(e.pointerId); segnaPasso(); era = null; segna(e); }; c.onpointermove = e => { if (era) segna(e); }; c.onpointerup = c.onpointercancel = () => { if (era) { era = null; conserva(); } };
}
$('#salvaSuono').onclick = () => salvaFile((nomeMio(aperto).replace(/[^\p{L}\p{N} _-]+/gu, '').trim() || 'suono') + '.json', [Fatti.inFile([suono()])], 'application/json');
$('#fileSuono').onchange = async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f || DEMO !== undefined) return;
  try { if (f.size > 262144) throw new Error('File troppo grande.'); const l = Fatti.daTesto(await f.text()); let n = 0; for (const s of l) if (aggiungi(s.nome, s.p)) n++; if (n) detta((n === l.length ? T('Suoni aggiunti: {0}.', n) : T('Suoni aggiunti: {0} su {1}, non c\'è altro posto.', n, l.length)) + (conservati ? '' : ' ' + T(NON))); } catch (x) { detta(T(x.message)); }
};
addEventListener('resize', () => { posizioneEditor(); disegnaSuono(); });

// ---- progressi ----
// Dove il file non ha battute si contano tratti di 4 secondi.
function battuta(p) { const b = brano.battute; if (!b.length) return Math.max(0, Math.floor(p / 4)); let lo = 0, hi = b.length; while (lo < hi) { const m = (lo + hi) >> 1; if (b[m] <= p) lo = m + 1; else hi = m; } return Math.max(0, lo - 1); }
const estremi = k => brano.battute.length ? [brano.battute[k], brano.battute[k + 1] ?? brano.durata] : [k * 4, Math.min(k * 4 + 4, brano.durata)];
function segnaProgressi(s) {
  if (!brano || !storia) return; const g = s[4] - contati[0], e = s[5] - contati[1]; contati = [s[4], s[5]];
  if (g > 0 || e > 0) { storia.segna(battuta(s[0] + .12), Math.max(0, g), Math.max(0, e)); if (allenamento) { allenamento.errori += Math.max(0, e); allenamento.giuste += Math.max(0, g); } conti(); attesa ||= setTimeout(() => { attesa = 0; salvaStoria(); }, 800); }
  // Il ritorno a inizio battuta dice che un giro è finito.
  if (allenamento && s[1] && s[0] < ult.s[0] - .05) { const a = allenamento; if (a.giuste && !a.errori) a.puliti++; else if (a.errori) a.puliti = 0; a.errori = a.giuste = 0; if (!daStudiare(a.lista[a.i])) prossimaDifficile(); /* mano o canali cambiati */ else if (a.puliti >= 2) { storia.migliora(a.lista[a.i]); a.i++; a.puliti = 0; prossimaDifficile(); } }
}
addEventListener('pagehide', () => salvaStoria());
let detto = false;
function salvaStoria() { if (storia && !storia.salva() && !detto) { detto = true; $('#esito').textContent = T('Progressi non conservati: memoria del browser piena o vietata.'); } }
// La battuta ha note per chi studia, con le mani e i canali di adesso?
function daStudiare(k) { const [x, y] = estremi(k), n = brano.note, m = brano.vgm ? 0 : +$('#mani').value; for (let i = 0; i < brano.n; i++) { const o = i * 8; if (n[o] >= y - .02) break; if (n[o] >= x - .001 && !n[o + 7] && (m ? brano.lato(i) === m : studio[n[o + 4]])) return true; } return false; }
function prossimaDifficile() {
  const a = allenamento; while (a.i < a.lista.length && !daStudiare(a.lista[a.i])) a.i++;
  if (a.i >= a.lista.length) { allenamento = null; ripeti = null; manda([7, 0, 0], [6, 0, 0]); $('#esito').textContent = T('Battute difficili finite.'); salvaStoria(); bottoni(); conti(); return; }
  const [x, y] = estremi(a.lista[a.i]); ripeti = [x, Math.max(x + .2, y - .02)]; manda([7, 0, 0], [6, 0, ripeti[0]], [7, 0, ripeti[1]], [2, 0, ripeti[0]]); ult.s[0] = x; $('#esito').textContent = T('Battuta {0}: due volte senza errori per passare oltre.', a.lista[a.i] + 1); bottoni(); conti();
}
function conti() {
  if (!storia) return; const x = storia.totale, d = storia.difficili(); scriviSe($('#conti'), x.precisione < 0 ? T('Ancora nessuna prova su questo brano. Usa Studia o Mani.') : T('Precisione {0}%: {1} giuste, {2} sbagliate.', x.precisione, x.giuste, x.sbagliate) + (d.length ? T(' Battute difficili: {0}.', d.slice(0, 5).map(k => k + 1).join(', ')) : ''));
  const b = $('#allena'); b.disabled = !allenamento && !d.length; b.setAttribute('aria-pressed', !!allenamento); scriviSe(b, T(allenamento ? 'Smetti di ripetere' : 'Ripeti le battute difficili')); $('#azzera').disabled = x.precisione < 0;
}
$('#allena').onclick = () => {
  smetti();
  if (allenamento) { allenamento = null; ripeti = null; manda([7, 0, 0], [6, 0, 0]); bottoni(); conti(); return; }
  if (!studia()) { if (brano.vgm) { const i = brano.melodia.findIndex(Boolean); studio[Math.max(0, i)] = true; manda([9, Math.max(0, i), 1]); pannelli(); } else { $('#mani').value = '1'; $('#mani').onchange({ target: $('#mani') }); } }
  allenamento = { lista: storia.difficili().slice(0, 10), i: 0, puliti: 0, errori: 0, giuste: 0 }; prossimaDifficile(); if (allenamento && !vuole) play(true);
};
$('#azzera').onclick = () => { storia?.azzera(); if (allenamento) { allenamento = null; ripeti = null; manda([7, 0, 0], [6, 0, 0]); bottoni(); } conti(); $('#esito').textContent = T('Progressi azzerati.'); };

// ---- lingua, uso senza rete ----
$('#lingua').value = lingua();
$('#lingua').onchange = e => { cambiaLingua(e.target.value); versoInstalla(); $('#ondePronte').childNodes.forEach(b => { b.textContent = T(b.dataset.onda); }); if (!$('#editor').hidden) { detta(''); mostraEditor(); } insiemi(); $('#soglia').options[0].textContent = $('#numero').options[0].textContent = T('Automatico'); for (const o of [...$('#soglia').options].slice(1)) o.textContent = nomeTasto(+o.value); $('#registra').textContent = T(nastro.attivo ? 'Ferma' : 'Registra'); $('#lega').textContent = T(legando ? 'Fine' : 'Scegli i tasti del computer');
  $('#nastroTesto').textContent = diNastro(); if (demo && !gbs) $('#titolo').textContent = T(demo);
  if (gioco) smetti(); $('#giocoScelta').hidden = true;
  if (brano) { pannelli(); parti(); bottoni(); conti(); if (gbs) for (const o of $('#quale').options) o.textContent = T('{0} di {1}', +o.value + 1, $('#quale').options.length); esito(); } };
// Solo dove il server chiede la password. Uscendo si svuota anche la copia per l'uso senza rete.
const colAccesso = () => { $('#conAccesso').hidden = !/(^|; )midi_player_accesso=1/.test(document.cookie); }; colAccesso();
$('#password').onclick = () => { location.href = 'password'; };
const svuota = async () => { try { for (const n of await caches.keys()) if (n.startsWith('midi-player')) await caches.delete(n); await (await navigator.serviceWorker.getRegistration())?.unregister(); } catch {} location.reload(); };
$('#esci').onclick = async () => {
  try { const r = await fetch('esci', { method: 'POST', redirect: 'manual' }); if (r.type !== 'opaqueredirect' && r.status !== 401) throw 0; } catch { $('#esito').textContent = T('Uscita non riuscita: il server non risponde.'); return; }
  svuota();
};
// La copia per l'uso senza rete non basta per restare: se il server risponde e dice di no, si torna alla pagina di accesso.
if (navigator.serviceWorker?.controller || !$('#conAccesso').hidden) fetch('sw.js?accesso', { cache: 'no-store' }).then(r => { if (r.status === 401) svuota(); else colAccesso(); }, () => {});
// Una versione nuova prende posto solo se chi guarda non ha ancora toccato niente; altrimenti alla prossima apertura.
if (isSecureContext && 'serviceWorker' in navigator) {
  const sw = navigator.serviceWorker, prima = !!sw.controller, passa = w => { if (prima && !mosso) w.postMessage('adesso'); };
  sw.addEventListener('controllerchange', () => { if (prima && !mosso) location.reload(); });
  sw.ready.then(r => r.active?.postMessage('riempi'));
  sw.register('sw.js').then(r => { if (r.waiting) passa(r.waiting); r.onupdatefound = () => { const w = r.installing; w?.addEventListener('statechange', () => { if (w.state === 'installed') passa(w); }); }; }).catch(x => console.warn('uso senza rete non disponibile:', x.message));
}

pannelli(); tastiera(); await prova('prova.mid'); disegna();
