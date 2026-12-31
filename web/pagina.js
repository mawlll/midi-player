import { caricaMotore, espandi, MAX } from './motore.js';
import { scrivi, largo } from './pixel.js';
const $ = s => document.querySelector(s), crea = (t, p, ...f) => { const x = Object.assign(document.createElement(t), p); x.append(...f); return x; };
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
const nomeTimbro = t => Object.values(TIMBRI).find(g => g[t])[t], batte = t => t === 2 || t === 45;
const FORME = [['12,5%', '25%', '50%', '75%'], ['Dente', 'Triangolo', 'Sega', 'Organo']];
const SIGLE = ['c', 'c#', 'd', 'd#', 'e', 'f', 'f#', 'g', 'g#', 'a', 'a#', 'b'], NOMI = ['do', 'do#', 're', 're#', 'mi', 'fa', 'fa#', 'sol', 'sol#', 'la', 'la#', 'si'];
const NERO = k => [1, 3, 6, 8, 10].includes(k % 12);
const VISTA = 3; // secondi di note visibili
const motore = await caricaMotore().catch(x => { $('#esito').textContent = x.message; throw x; });
const onde = [0, 1, 2, 3].map(motore.onda), forme = [];

// ---- stato della pagina ----
let brano = null, dati = null, ctx = null, voce = null, avvio = null, suona = false, vuole = false, usb = 0;
let ult = { t: 0, s: new Float64Array(10) }, da = 48, a = 84, trascina = false, ripeti = null, maxDurata = 0, guasto = -1e9;
// Insieme di suoni scelto: uno per i MIDI, uno per i registri del Game Boy (lì 0 = circuito originale).
const suoni = { midi: 0, reg: 0 }, chi = () => brano?.vgm ? 'reg' : 'midi';
let canali = [], muto = [], studio = [], numero = 0; const miei = new Map();
ult.s[0] = -1.5;

// ---- suono ----
const manda = (...set) => voce?.port.postMessage({ set });
const tuttiISet = () => [[8, 0, +$('#volume').value], [3, 0, +$('#velocita').value / 100], [10, 0, $('#ottava').checked ? 1 : 0],
  ...(brano?.vgm === false ? [[15, 0, numero], [16, 0, suoni.midi], ...canali.flatMap((c, i) => [[14, i, c.timbro], [4, i, c.duty]]), ...brano.parti.map((p, i) => [11, i, p.canale])] : brano && suoni.reg ? [[16, 0, suoni.reg], ...canali.map((c, i) => [14, i, c.timbro])] : []),
  ...muto.map((v, i) => [5, i, v ? 1 : 0]), ...studio.map((v, i) => [9, i, v ? 1 : 0]),
  [6, 0, ripeti ? ripeti[0] : 0], [7, 0, ripeti?.[1] ?? 0]];
function audio() {
  return avvio ??= (async () => {
    const c = new AudioContext({ sampleRate: 48000, latencyHint: 'interactive' });
    await c.audioWorklet.addModule('voce.js');
    voce = new AudioWorkletNode(c, 'voce', { numberOfInputs: 0, outputChannelCount: [2], processorOptions: { byte: motore.byte } });
    voce.port.onmessage = ({ data }) => {
      if (data.guasto) { console.error(data.guasto); vuole = false; suona = false; ult = { t: 0, s: new Float64Array(10) }; ult.s[0] = -1.5; const spesso = performance.now() - guasto < 5000; guasto = performance.now();
        $('#esito').textContent = spesso ? 'Il motore continua a fermarsi su questo brano: aprine un altro.' : 'Il motore si è fermato: brano riaperto da capo.'; if (!spesso) carica(); bottoni(); return; }
      ult = data; suona = data.s[1] === 1; if (data.s[3]) vuole = false;
    };
    voce.connect(c.destination); ctx = c; carica();
  })().catch(x => { avvio = null; $('#esito').textContent = 'Audio non disponibile: ' + x.message; throw x; });
}
function carica() { if (voce && dati) { voce.port.postMessage({ apri: dati }); manda(...tuttiISet(), [2, 0, ult.s[0]]); } }
async function play(si = !vuole) {
  if (!brano) return;
  vuole = si; bottoni();
  await audio(); if (ctx.state !== 'running') await ctx.resume();
  manda([1, 0, vuole ? 1 : 0]);
}
function vai(t) { t = Math.min(Math.max(t, -1.5), brano.durata); if (voce) manda([2, 0, t]); ult = { t: ctx?.currentTime ?? 0, s: ult.s.slice() }; ult.s[0] = t; }
// Posizione che si sente adesso: l'ultima raccontata dal motore, corretta col ritardo delle casse.
function adesso() {
  const s = ult.s; if (!ctx || !s[1] || s[2]) return s[0];
  const rit = (ctx.outputLatency || 0) + (ctx.baseLatency || 0);
  return s[0] + Math.max(-.3, Math.min(.1, ctx.currentTime - ult.t - rit)) * $('#velocita').value / 100;
}
async function tasto(k, giu, forza = 100, da = 'pc') {
  if (k < 0 || k > 127) return;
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
    if (d[0] === 71 && d[1] === 66 && d[2] === 83) {
      // Un GBS è un programma: lo si fa girare. Se il primo brano è muto si provano i successivi.
      $('#esito').textContent = 'Eseguo il programma del Game Boy.'; await new Promise(f => setTimeout(f, 30)); if (io !== turno) return;
      const sec = +$('#quanto').value; k = scelto >= 0 ? scelto : d[5] > 0 && d[5] <= d[4] ? d[5] - 1 : 0; r = motore.apri(d, k, sec);
      for (let j = 0; scelto < 0 && r.errore && [7, 10].includes(r.codice) && j < Math.min(16, r.brani); j++) if (j !== r.primo) r = motore.apri(d, k = j, sec);
    } else r = motore.apri(d);
  } catch (x) { r = { errore: x.message || 'File illeggibile.' }; }
  if (io !== turno) return;
  if (r.errore && scelto >= 0) { $('#esito').textContent = `Brano ${scelto + 1}: ${r.errore}`; $('#quale').value = gbs.k; return; }
  if (r.errore) { $('#esito').textContent = `${nome}: ${r.errore}`; return; }
  vuole = false; ripeti = null; dati = r.registri ?? d; brano = r; if (suoni[chi()]) Object.assign(r, motore.cambia(16, 0, suoni[chi()])); canali = r.canali; numero = 0; $('#numero').value = '0'; azzera();
  brano.parti = []; organizza();
  gbs = r.gbs ? { nome, d, k } : null; $('#raccolta').hidden = !gbs;
  if (gbs) { $('#quale').replaceChildren(...Array.from({ length: r.brani }, (_, i) => crea('option', { value: i, textContent: `${i + 1} di ${r.brani}` }))); $('#quale').value = k; }
  insiemi();
  $('#titolo').textContent = gbs && testoGbs(d, 0x10) || nome.replace(/\.(midi?|vg[mz]|gbs)$/i, ''); document.title = $('#titolo').textContent + ' - MIDI Player';
  $('#esito').textContent = `${r.n} note, ${ora(r.durata)}${gbs ? (testoGbs(d, 0x30) && ', di ' + testoGbs(d, 0x30)) + ', programma del Game Boy' : r.vgm ? ', registri originali del Game Boy' : ''}`;
  $('#barra').max = r.durata; $('#fine').textContent = ora(r.durata);
  ult = { t: 0, s: new Float64Array(10) }; ult.s[0] = -1.5;
  carica(); pannelli(); parti(); bottoni();
}
const azzera = () => { muto = canali.map(() => false); studio = canali.map(() => false); };
function organizza() {
  const n = brano.note; let lo = 127, hi = 0; maxDurata = 0; brano.per = canali.map(() => []); attive = canali.map(() => []); brano.melodia = canali.map(() => 0);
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
const nomeCanale = i => brano?.vgm ? ['Quadra 1', 'Quadra 2', 'Onda', 'Rumore'][i] : `Canale ${i + 1}`;
function scelta(etichetta, voci, ora, fai) {
  const s = crea('select', {}, ...voci.map((x, v) => crea('option', { value: v, textContent: x, selected: v === ora }))); s.setAttribute('aria-label', etichetta); s.onchange = () => fai(+s.value); return s;
}
function sceltaTimbro(etichetta, ora, fai) {
  const s = crea('select', {}, ...Object.entries(TIMBRI).map(([g, v]) => crea('optgroup', { label: g }, ...Object.entries(v).map(([k, x]) => crea('option', { value: k, textContent: x, selected: +k === ora }))))); s.setAttribute('aria-label', etichetta); s.onchange = () => fai(+s.value); return s;
}
function insiemi() { $('#suoni').replaceChildren(...INSIEMI.map((x, i) => crea('option', { value: i, textContent: i ? x : brano?.vgm ? 'Originale' : x }))); $('#suoni').value = suoni[chi()]; }
$('#suoni').onchange = e => { const v = suoni[chi()] = +e.target.value; if (!brano) return; const r = motore.cambia(16, 0, v); manda([16, 0, v]); rileggi(r); };
function pannelli() {
  const era = $('#canali').scrollLeft; tele = []; $('#canali').classList.toggle('molti', canali.length > 8);
  $('#canali').replaceChildren(...canali.map((c, i) => {
    const nome = nomeCanale(i), t = crea('canvas', {}); t.setAttribute('role', 'img'); t.setAttribute('aria-label', nome); tele[i] = t; const com = crea('div', { className: 'com' });
    const m = crea('button', { textContent: 'Muto' }); m.setAttribute('aria-pressed', muto[i]); m.setAttribute('aria-label', `Muto, ${nome}`);
    m.onclick = () => { muto[i] = !muto[i]; m.setAttribute('aria-pressed', muto[i]); box.classList.toggle('spento', muto[i]); manda([5, i, muto[i] ? 1 : 0]); }; com.append(m);
    if (!batte(c.timbro)) {
      const s = crea('button', { textContent: 'Studia', disabled: !brano.melodia[i] }); s.setAttribute('aria-pressed', studio[i]); s.setAttribute('aria-label', `Studia, ${nome}`);
      s.onclick = () => { studio[i] = !studio[i]; s.setAttribute('aria-pressed', studio[i]); manda([9, i, studio[i] ? 1 : 0], [13, 0, 0]); }; com.append(s);
      if (!brano.vgm && c.timbro < 2) com.append(scelta(`Forma, ${nome}`, FORME[c.timbro], c.duty, v => { c.duty = v; motore.cambia(4, i, v); manda([4, i, v]); }));
    }
    const box = crea('section', { className: 'can' }, crea('h2', { textContent: c.timbro > 2 ? nomeTimbro(c.timbro) : nome, title: nome }), t, com); box.style.background = COLORI[i].f; box.classList.toggle('spento', muto[i]); return box;
  }));
  $('#canali').scrollLeft = era;
}
// Dopo un cambio di canali o timbri si rilegge tutto dal motore.
function rileggi(r) { brano.note = r.note; canali = r.canali; organizza(); studio.forEach((x, k) => { if (x && (!brano.melodia[k] || batte(canali[k].timbro))) { studio[k] = false; manda([9, k, 0]); } }); pannelli(); parti(); }
function parti() {
  $('#quanti').hidden = brano.vgm;
  $('#parti').replaceChildren(...(brano.vgm && !suoni.reg ? [] : [
    ...canali.map((c, i) => crea('label', {}, `${nomeCanale(i)}: timbro `, sceltaTimbro(`Timbro, ${nomeCanale(i)}`, c.timbro, v => { manda([14, i, v]); rileggi(motore.cambia(14, i, v)); }))),
    ...(brano.vgm ? [] : brano.parti).map((p, i) => crea('label', {}, `Parte ${i + 1}${p.batte ? ', batteria' : ''} (${p.n} note) `, scelta(`Canale della parte ${i + 1}`, canali.map((_, k) => nomeCanale(k)), p.canale, v => { manda([11, i, v]); rileggi(motore.cambia(11, i, v)); }))),
  ]));
}
$('#numero').append(...Array.from({ length: 17 }, (_, i) => crea('option', { value: i, textContent: i || 'Automatico' })));
$('#numero').onchange = e => { if (!brano || brano.vgm) return; numero = +e.target.value; const r = motore.cambia(15, 0, numero); canali = r.canali; azzera(); manda([15, 0, numero]); rileggi(r); };
function bottoni() {
  const b = $('#play'); b.textContent = vuole ? 'Pausa' : 'Suona'; for (const x of ['#play', '#capo', '#barra', '#ripeti']) $(x).disabled = !brano;
  const r = $('#ripeti'); r.textContent = !ripeti ? 'Ripeti da qui' : ripeti.length === 1 ? 'Fino a qui' : 'Togli ripetizione'; r.setAttribute('aria-pressed', !!ripeti);
}

// ---- disegno ----
const tela = $('#rullo'), g = tela.getContext('2d'); let W = 0, H = 0, D = 1, tasti = [], hT = 0;
function misura(c) { const r = c.getBoundingClientRect(), d = Math.min(3, devicePixelRatio || 1), w = Math.round(r.width * d), h = Math.round(r.height * d); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; return true; } return false; }
function tastiera() {
  D = Math.min(3, devicePixelRatio || 1); W = tela.width; H = tela.height; hT = +$('#vista').value ? Math.min(H * .5, 230 * D) : Math.min(H * .34, 190 * D); tasti = [];
  let b = 0; for (let k = da; k < a; k++) if (!NERO(k)) b++;
  const l = W / b; let x = 0;
  for (let k = da; k < a; k++) if (NERO(k)) tasti[k] = { x: x - l * .3, l: l * .6, n: true }; else { tasti[k] = { x, l, n: false }; x += l; }
}
const primaDi = (lista, t) => { const n = brano.note; let lo = 0, hi = lista.length; while (lo < hi) { const m = (lo + hi) >> 1; if (n[lista[m] * 8] < t) lo = m + 1; else hi = m; } return lo; };
let attive = [];
function disegna() {
  requestAnimationFrame(disegna);
  if (misura(tela)) tastiera();
  const pos = adesso(), y0 = H - hT, px = y0 / VISTA, accesi = new Map();
  g.fillStyle = '#2b3745'; g.fillRect(0, 0, W, y0);
  g.fillStyle = '#25303d'; for (let k = da; k < a; k++) if (NERO(k)) g.fillRect(tasti[k].x, 0, tasti[k].l, y0);
  for (const x of attive) x.length = 0;
  if (brano) {
    const n = brano.note; g.fillStyle = '#6c7c8f';
    for (const b of brano.battute) { if (b > pos + VISTA) break; if (b >= pos) g.fillRect(0, Math.round(y0 - (b - pos) * px), W, Math.max(1, D)); }
    if (ripeti) { g.fillStyle = '#ffd34d'; for (const b of ripeti) if (b >= pos && b < pos + VISTA) g.fillRect(0, y0 - (b - pos) * px - D, W, 2 * D); }
    for (let c = canali.length - 1; c >= 0; c--) {
      const l = brano.per[c];
      for (let j = primaDi(l, pos - maxDurata); j < l.length; j++) {
        const o = l[j] * 8, i = n[o], f = i + n[o + 1]; if (i > pos + VISTA) break; if (f <= pos) continue;
        if (i <= pos) { attive[c].push(o); if (!n[o + 7]) accesi.set(n[o + 2], COLORI[c].c); }
        if (n[o + 7]) continue;
        const t = tasti[n[o + 2]]; if (!t) continue;
        const yb = y0 - Math.max(0, i - pos) * px, ya = Math.max(-4, y0 - (f - pos) * px), h = Math.max(2 * D, yb - ya - D);
        g.fillStyle = '#0b0f14'; g.fillRect(t.x, yb - h - D, t.l, h + D); g.fillStyle = COLORI[c].c; g.globalAlpha = muto[c] ? .35 : 1; g.fillRect(t.x + D, yb - h, t.l - 2 * D, h - D);
        g.fillStyle = '#ffffff80'; if (h > 6 * D) g.fillRect(t.x + D, yb - h, t.l - 2 * D, 2 * D); g.globalAlpha = 1;
      }
    }
  }
  // Tastiera: note del brano, tasti da premere (giallo), tasti premuti da chi suona (bianco/rosso).
  const s = ult.s; if (s[2] && +$('#vista').value) seguiStudio(s);
  const manca = k => s[2] && (Math.floor(s[6 + (k >> 5)] / 2 ** (k & 31)) & 1);
  for (const nero of [false, true]) for (let k = da; k < a; k++) {
    const t = tasti[k]; if (t.n !== nero) continue; const h = nero ? hT * .6 : hT;
    g.fillStyle = '#0b0f14'; g.fillRect(t.x, y0, t.l, h);
    const mio = miei.has(k); g.fillStyle = mio || k === daLegare ? '#ff7aa8' : manca(k) ? '#ffd34d' : accesi.get(k) || (nero ? '#1b1f26' : '#f1f3f5');
    g.fillRect(t.x + D / 2, y0, t.l - D, h - (nero ? 3 * D : D));
    if (!nero && k % 12 === 0 && t.l > 14 * D) { g.fillStyle = '#5b6673'; g.font = `${11 * D}px system-ui`; g.textAlign = 'center'; g.fillText('do' + (k / 12 - 1), t.x + t.l / 2, H - 6 * D); }
    const q = LETTERE[k - +$('#base').value]; if (q && (legando || studia() && matchMedia('(hover:hover)').matches) && t.l > 12 * D) { g.fillStyle = nero ? '#fff' : '#10151b'; g.font = `600 ${12 * D}px system-ui`; g.textAlign = 'center'; g.fillText(q, t.x + t.l / 2, y0 + h - (nero ? 10 : 22) * D); }
  }
  tele.forEach((t, i) => riquadro(t, i));
  $('#avviso').hidden = !studia() || !brano;
  if (studia() && brano) { let nomi = []; if (s[2]) for (let k = 0; k < 128; k++) if (manca(k)) nomi.push(NOMI[k % 12] + (Math.floor(k / 12) - 1)); scriviSe($('#avviso'), (nomi.length ? 'Suona ' + nomi.join(' ') + '. ' : '') + `Giuste ${s[4]}, sbagliate ${s[5]}`); }
  if (!trascina && brano) { $('#barra').value = Math.max(0, pos); scriviSe($('#tempo'), ora(pos)); }
  if (s[3] && $('#play').textContent !== 'Suona' && !vuole) bottoni();
}
// Con poche ottave in vista, la nota da suonare deve comparire sempre.
function seguiStudio(s) { let primo = -1; for (let k = 0; k < 128; k++) if (Math.floor(s[6 + (k >> 5)] / 2 ** (k & 31)) & 1) { if (k >= da && k < a) return; if (primo < 0) primo = k; } if (primo >= 0) vista(primo); }
const scriviSe = (e, t) => { if (e.textContent !== t) e.textContent = t; };
const studia = () => studio.some(Boolean);
function riquadro(t, i) {
  misura(t); const c = t.getContext('2d'), w = t.width, h = t.height, n = brano?.note, o = attive[i].at(-1); c.clearRect(0, 0, w, h);
  const u = Math.max(1, Math.floor(h / 26)), viva = o !== undefined && !muto[i], x0 = w * .24, lw = w * .52, yy = h * .06, hh = h * .22, tim = canali[i].timbro;
  const d = brano?.vgm && !suoni.reg && tim === 0 ? (o !== undefined ? n[o + 6] : t._d ?? 2) : canali[i].duty; if (tim === 0) t._d = d;
  c.strokeStyle = COLORI[i].c; c.globalAlpha = viva ? 1 : .45; c.lineWidth = Math.max(1.5, u * .8); c.beginPath();
  if (tim === 0) { const k = [.125, .25, .5, .75][d] ?? .5; for (let j = 0; j < 2; j++) { const p = x0 + j * lw / 2; c.lineTo(p, yy); c.lineTo(p + k * lw / 2, yy); c.lineTo(p + k * lw / 2, yy + hh); c.lineTo(p + lw / 2, yy + hh); } }
  else if (tim === 1) { const tab = onde[d]; for (let j = 0; j < 64; j++) { const y = yy + hh * (1 - tab[j % 32] / 15); c.lineTo(x0 + j * lw / 64, y); c.lineTo(x0 + (j + 1) * lw / 64, y); } }
  else if (tim > 2 && tim !== 45) { const f = forme[tim] ??= motore.forma(tim); for (let j = 0; j < 64; j++) c.lineTo(x0 + j * lw / 63, yy + hh * (1 - f[j]) / 2); }
  else { let r = 0x2f3; for (let j = 0; j < 26; j++) { r = (r >> 1) | (((r ^ (r >> 1)) & 1) << 14); const y = yy + (r & 1 ? 0 : hh); c.lineTo(x0 + j * lw / 26, y); c.lineTo(x0 + (j + 1) * lw / 26, y); } }
  c.stroke(); c.globalAlpha = 1;
  const meno = (s, y) => { const q = Math.min(u, Math.max(1, Math.floor(w * .94 / (s.length * 6)))); scrivi(c, s, Math.round((w - largo(s, q)) / 2), Math.round(y), q, '#fff'); };
  if (tim === 0) meno(['12.5%', '25%', '50%', '75%'][d] ?? '-', h * .38);
  if (o !== undefined && n[o + 7]) meno('#', h * .69); else if (!batte(tim)) meno(o !== undefined ? 'o' + (Math.floor(n[o + 2] / 12) - 1) + SIGLE[n[o + 2] % 12] : '-', h * .69);
}

// ---- comandi ----
$('#play').onclick = () => play();
$('#capo').onclick = () => { vai(-1.5); manda([13, 0, 0]); };
$('#barra').oninput = e => { trascina = true; scriviSe($('#tempo'), ora(e.target.value)); vai(+e.target.value); };
$('#barra').onchange = () => { trascina = false; };
$('#velocita').onchange = e => manda([3, 0, e.target.value / 100]);
$('#volume').oninput = e => manda([8, 0, +e.target.value]);
$('#ottava').onchange = e => manda([10, 0, e.target.checked ? 1 : 0]);
$('#base').onchange = () => tuttiSu();
$('#ripeti').onclick = () => {
  const p = Math.max(0, adesso());
  if (!ripeti) ripeti = [p]; else if (ripeti.length === 1) { if (p < ripeti[0] + .2) { $('#esito').textContent = 'La fine della ripetizione deve venire dopo l\'inizio.'; return; } ripeti.push(p); manda([6, 0, ripeti[0]], [7, 0, p], [2, 0, ripeti[0]]); }
  else { ripeti = null; manda([7, 0, 0], [6, 0, 0]); } bottoni();
};
$('#impo').onclick = e => { const p = $('#pannello'); p.hidden = !p.hidden; e.currentTarget.setAttribute('aria-expanded', !p.hidden); };
$('#file').onchange = e => { const f = e.target.files[0]; if (f) daFile(f); e.target.value = ''; };
const daFile = f => apri(f.name, async () => { if (f.size > MAX) throw new Error('File troppo grande.'); return new Uint8Array(await f.arrayBuffer()); });
$('#esempi').onchange = e => { const v = e.target.value; if (v) prova(v); e.target.value = ''; e.target.blur(); };
const prova = v => apri({ 'prova.mid': 'Quattro canali', 'prova.vgm': 'Registri Game Boy', 'prova.gbs': 'Programma Game Boy' }[v], async () => { const r = await fetch(v); if (!r.ok) throw new Error('brano non trovato'); return new Uint8Array(await r.arrayBuffer()); });
let sopra = 0; const posa = si => { clearTimeout(sopra); $('#posa').hidden = !si; if (si) sopra = setTimeout(posa, 400, false); };
addEventListener('dragover', e => { e.preventDefault(); posa(true); });
addEventListener('drop', e => { e.preventDefault(); posa(false); const f = e.dataTransfer?.files[0]; if (f) daFile(f); });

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
const nomeTasto = k => NOMI[k % 12] + (Math.floor(k / 12) - 1);
function lega(e) {
  if (e.code === 'Escape') { modoLega(false); e.preventDefault(); return true; }
  if (daLegare < 0 || !e.code || /^(Space|Tab|Enter|NumpadEnter|Arrow|F\d|Shift|Control|Alt|Meta|CapsLock)/.test(e.code)) return false;
  e.preventDefault(); if (e.repeat) return true;
  const i = daLegare - +$('#base').value; for (const [c, x] of legati) if (x.i === i) legati.delete(c);
  legati.set(e.code, { i, l: (e.key.length === 1 ? e.key : e.code.replace(/^(Key|Digit|Numpad)/, '')).toUpperCase().slice(0, 3) }); salva();
  $('#esito').textContent = `${nomeTasto(daLegare)}: tasto ${legati.get(e.code).l}. Tocca un altro tasto del pianoforte, o Esc per finire.`; daLegare = -1; return true;
}
function modoLega(si) { legando = si; daLegare = -1; tuttiSu(); $('#lega').setAttribute('aria-pressed', si); $('#lega').textContent = si ? 'Fine' : 'Scegli i tasti del computer'; $('#esito').textContent = si ? 'Tocca un tasto del pianoforte, poi premi il tasto del computer che vuoi.' : 'Tasti del computer salvati.'; }
$('#lega').onclick = () => modoLega(!legando);
$('#slega').onclick = () => { legati = diPartenza(); salva(); $('#esito').textContent = 'Tasti del computer di partenza.'; };
$('#vista').onchange = () => vista(brano ? brano.note[2] : 60);
$('#giu').onclick = () => vista(da - 12); $('#su').onclick = () => vista(da + 12);
const scrive = e => e.target.matches?.('select, input:not([type=range]):not([type=checkbox])');
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey || scrive(e)) return;
  if (legando && lega(e)) return;
  const i = legati.get(e.code)?.i;
  if (i !== undefined) { if (!e.repeat && !giu.has(e.code)) { const k = i + +$('#base').value; giu.set(e.code, k); tasto(k, true); } e.preventDefault(); }
  else if (e.code === 'Space' && !e.target.matches?.('button, input, label')) { e.preventDefault(); if (!e.repeat) play(); }
  else if ((e.code === 'ArrowLeft' || e.code === 'ArrowRight') && brano && !e.target.matches?.('input')) { e.preventDefault(); vai(adesso() + (e.code === 'ArrowLeft' ? -5 : 5)); }
});
addEventListener('keyup', e => { const k = giu.get(e.code); if (k !== undefined) { giu.delete(e.code); tasto(k, false); } });
function tuttiSu() { giu.clear(); diti.clear(); pedale = false; for (const k of tenuti) miei.set(k, 0); tenuti.clear(); for (const k of [...miei.keys()]) tasto(k, false); }
addEventListener('blur', tuttiSu); document.addEventListener('visibilitychange', () => { if (document.hidden) tuttiSu(); });

// Dopo un clic il pulsante non trattiene lo Spazio; chi usa Tab invece tiene il suo posto.
let colPuntatore = false;
addEventListener('pointerdown', () => { colPuntatore = true; }, true); addEventListener('keydown', () => { colPuntatore = false; }, true);
for (const t of ['click', 'change']) addEventListener(t, e => { if (colPuntatore && e.target.matches?.(t === 'click' ? 'button' : 'select, input')) e.target.blur(); });

// Dita e mouse sulla tastiera disegnata.
const diti = new Map();
function sotto(e) { const r = tela.getBoundingClientRect(), x = (e.clientX - r.left) * W / r.width, y = (e.clientY - r.top) * H / r.height - (H - hT); if (y < 0) return -1;
  let b = -1; for (let k = da; k < a; k++) { const t = tasti[k]; if (x >= t.x && x < t.x + t.l) { if (t.n && y < hT * .6) return k; if (!t.n) b = k; } } return b; }
function dito(e, fine) { const era = diti.get(e.pointerId), k = fine ? -1 : sotto(e); if (era === k) return; if (era >= 0) { diti.delete(e.pointerId); if (![...diti.values()].includes(era)) tasto(era, false); } if (k >= 0) { diti.set(e.pointerId, k); tasto(k, true); } else if (!fine) diti.set(e.pointerId, -1); else diti.delete(e.pointerId); }
tela.onpointerdown = e => { const k = sotto(e); if (k < 0) return; if (legando) { daLegare = k; $('#esito').textContent = `${nomeTasto(k)}: ora premi il tasto del computer.`; return; } try { tela.setPointerCapture(e.pointerId); } catch {} dito(e); };
tela.onpointermove = e => { if (diti.has(e.pointerId)) dito(e); };
tela.onpointerup = tela.onpointercancel = e => dito(e, true);

// Pianoforte o tastiera MIDI. Col pedale giù le note lasciate continuano finché si alza.
let pedale = false; const tenuti = new Set();
$('#usb').onclick = async () => {
  if (!navigator.requestMIDIAccess) { $('#esito').textContent = 'Questo browser non gestisce le tastiere MIDI: usare Chrome, Edge o Firefox.'; return; }
  let m; try { m = await navigator.requestMIDIAccess(); } catch { $('#esito').textContent = 'Permesso per il pianoforte negato.'; return; }
  const collega = () => {
    usb = 0; const nomi = [];
    for (const x of m.inputs.values()) if (x.state === 'connected') { usb++; nomi.push(x.name || 'senza nome'); x.onmidimessage = ({ data: [st, k, v] }) => { const c = st & 240; if (c === 144 && v > 0) { tenuti.delete(k); tasto(k, true, v); } else if (c === 128 || c === 144) { if (pedale) { tenuti.add(k); miei.delete(k); } else tasto(k, false); } else if (c === 176 && k === 64) { pedale = v >= 64; if (!pedale) { for (const q of tenuti) tasto(q, false); tenuti.clear(); } } }; }
    if (!usb) tuttiSu();
    $('#esito').textContent = usb ? 'Pianoforte collegato: ' + nomi.join(', ') : 'Nessun pianoforte trovato: collegalo e accendilo, si aggancia da solo.'; $('#usb').setAttribute('aria-pressed', usb > 0);
  };
  m.onstatechange = collega; collega(); audio().then(() => ctx.resume()).catch(() => {});
};

if (matchMedia('(max-width:600px), (max-height:600px)').matches) $('#pannello').prepend($('#volume').parentElement, $('#usb'));
pannelli(); tastiera(); await prova('prova.mid'); disegna();
