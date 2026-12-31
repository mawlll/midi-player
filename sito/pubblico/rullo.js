// Il rullo della testata: le note di prova.mid scendono sulla tastiera, suonate dal motore vero del programma
// (motore.wasm e voce.js, gli stessi file di web/). Nessuna libreria, niente scaricato prima che la tela si veda.
//
// La tela deve avere larghezza E altezza dal foglio di stile. Colori: --fondo --riga --c1..--c4 --bianco --nero
// --premuto, più --feltro (la striscia fra corde e tasti; se manca vale --premuto), letti sulla tela stessa.
const RISERVA = { fondo: '#141416', riga: '#3a3a3f', c1: '#4b9bf5', c2: '#f5943a', c3: '#55c45f', c4: '#b79ce8', bianco: '#f3f3f0', nero: '#17171a', premuto: '#d8475c' };
const VISTA = 3;      // secondi di note visibili, come nel programma
const RIPOSO = 1.7;   // punto in cui il brano sta fermo prima del clic
const PARTENZA = .1;  // da qui scivola fino al riposo, una volta sola
// Le due ottave del programma, dal do centrale: il posto del tasto, non la lettera, così vale con ogni disposizione.
const CODICI = ['KeyZ', 'KeyS', 'KeyX', 'KeyD', 'KeyC', 'KeyV', 'KeyG', 'KeyB', 'KeyH', 'KeyN', 'KeyJ', 'KeyM', 'KeyQ', 'Digit2', 'KeyW', 'Digit3', 'KeyE', 'KeyR', 'Digit5', 'KeyT', 'Digit6', 'KeyY', 'Digit7', 'KeyU', 'KeyI', 'Digit9', 'KeyO', 'Digit0', 'KeyP'];
const NERO = k => [1, 3, 6, 8, 10].includes(k % 12);

// Le prime battute di prova.mid come le legge il motore: si disegnano subito, e restano se WebAssembly manca.
// Canale, passo e durata in secondi, tasti in fila (0 = niente nota nuova).
const INIZIO = [
  [0, .1, .092, [57, 60, 64, 69, 72, 76, 57, 60, 64, 69, 72, 76, 57, 60, 64, 69, 53, 57, 60, 65, 69, 72, 53, 57, 60, 65, 69, 72, 53, 57, 60, 65, 55, 59, 62, 67, 71, 74, 55, 59, 62, 67, 71, 74, 55, 59, 62, 67, 52, 56, 59, 64]],
  [1, .2, .183, [64, 0, 60, 62, 64, 67, 65, 0, 65, 0, 64, 62, 60, 0, 57, 0, 62, 0, 59, 60, 62, 65, 64, 0, 68]],
  [2, .2, .167, [33, 45, 33, 45, 33, 45, 33, 45, 29, 41, 29, 41, 29, 41, 29, 41, 31, 43, 31, 43, 31, 43, 31, 43, 28, 40]],
].flatMap(([c, passo, d, tasti]) => tasti.map((k, i) => ({ t: i * passo, d, k, c }))).filter(n => n.k).sort((a, b) => a.t - b.t);

// Apre il brano nel motore e ne legge le note, come web/motore.js ma con l'indirizzo della cartella.
async function leggiNote(byte, dati) {
  const { instance } = await WebAssembly.instantiate(byte, {}), e = instance.exports; e.__wasm_call_ctors?.();
  const p = e.blood_alloc(dati.length, 16) >>> 0, q = e.blood_alloc(44, 16) >>> 0;
  new Uint8Array(e.memory.buffer, p, dati.length).set(dati);
  const h = e.sy_mot_apri(p, dati.length, 0, 180, q, 11); if (!h) throw new Error('brano di prova non letto');
  const [, , n, , , , b] = new Uint32Array(e.memory.buffer, q, 11).slice();
  const leggi = (f, quanti) => { const r = e.blood_alloc(quanti * 8, 16) >>> 0; f(h, r, quanti); return new Float64Array(e.memory.buffer, r, quanti).slice(); };
  const v = leggi(e.sy_mot_note, n * 8), note = [];
  // 8 numeri per nota: inizio, durata, tasto, forza, canale, parte, duty, batteria (che sulla tastiera non si vede).
  for (let i = 0; i < n * 8; i += 8) if (!v[i + 7]) note.push({ t: v[i], d: v[i + 1], k: v[i + 2], c: v[i + 4] });
  return { note, battute: b ? [...leggi(e.sy_mot_battute, b)] : [] };
}

export function rullo({ tela, pulsante, testi, base = 'motore/' }) {
  const g = tela?.getContext?.('2d'); if (!g) { if (pulsante) pulsante.hidden = true; return { ferma() {} }; }
  const cartella = new URL(base.replace(/\/?$/, '/'), document.baseURI);
  const calmo = matchMedia('(prefers-reduced-motion: reduce)');
  const puoSuonare = typeof WebAssembly === 'object' && typeof AudioContext === 'function' && typeof AudioWorkletNode === 'function' && isSecureContext;
  let note = INIZIO, battute = [0, 1.6, 3.2, 4.8], colori = RISERVA;
  let W = 0, H = 0, D = 1, hT = 0, tasti = new Map();
  let pos = calmo.matches ? RIPOSO : PARTENZA, scivola = null, atteso = 0, inVista = false;
  let vuole = false, partito = false, stato = null, scadenza = 0; // riproduzione
  const diti = new Map(), miei = new Set(), sospesi = new Map(); // dito -> tasto, tasti giù, tasti toccati prima che l'audio parta

  // ---- misure e colori ----
  function leggiColori() {
    const s = getComputedStyle(tela), c = {}; for (const k in RISERVA) c[k] = s.getPropertyValue('--' + k).trim() || RISERVA[k];
    c.feltro = s.getPropertyValue('--feltro').trim() || c.premuto; colori = c;
  }
  // Quanti tasti bianchi stanno nella larghezza senza scendere sotto la misura di un dito.
  function tastiera() {
    const largo = W / D, n = Math.max(7, Math.min(52, Math.round(largo / Math.min(64, Math.max(32, largo / 36)))));
    const bianchi = []; for (let k = 21; k <= 108; k++) if (!NERO(k)) bianchi.push(k);
    // La finestra che mostra più note; a pari merito quella che le tiene in mezzo.
    let i0 = 0, meglio = -1; const mezzo = (28 + 80) / 2;
    for (let i = 0; i + n <= bianchi.length; i++) {
      const a = bianchi[i], b = bianchi[i + n - 1], v = INIZIO.filter(x => x.k >= a && x.k <= b).length - Math.abs((a + b) / 2 - mezzo) / 100;
      if (v > meglio) { meglio = v; i0 = i; }
    }
    const l = W / n; tasti = new Map(); hT = Math.round(Math.max(Math.min(H * .4, l * 5, 260 * D), Math.min(84 * D, H * .5)));
    for (let i = 0; i < n; i++) {
      const k = bianchi[i0 + i], x = Math.round(i * l); tasti.set(k, { k, x, l: Math.round((i + 1) * l) - x, n: false });
      if (i < n - 1 && NERO(k + 1)) tasti.set(k + 1, { k: k + 1, x: Math.round((i + 1) * l - l * .29), l: Math.round(l * .58), n: true });
    }
  }
  function misura() {
    D = Math.min(3, devicePixelRatio || 1); const w = Math.round(tela.clientWidth * D), h = Math.round(tela.clientHeight * D); if (!w || !h) return;
    if (w !== W || h !== H) { tela.width = W = w; tela.height = H = h; tutteSu(); tastiera(); }
    disegna();
  }

  // ---- disegno ----
  const riga = (x, y, l, h, c, a = 1) => { g.globalAlpha = a; g.fillStyle = c; g.fillRect(x, y, l, h); g.globalAlpha = 1; };
  function disegna() {
    if (!W) return;
    const c = colori, y0 = H - hT, px = y0 / VISTA, accesi = new Map(), u = Math.max(1, Math.round(D));
    riga(0, 0, W, y0, c.fondo);
    for (const t of tasti.values()) if (t.n) riga(t.x, 0, t.l, y0, c.riga, .3);
    for (const b of battute) if (b >= pos && b < pos + VISTA) riga(0, Math.round(y0 - (b - pos) * px), W, u, c.riga);
    for (let ch = 3; ch >= 0; ch--) for (const n of note) {
      if (n.c !== ch || n.t + n.d <= pos || n.t > pos + VISTA) continue;
      const t = tasti.get(n.k); if (!t) continue; const col = c['c' + (ch + 1)];
      if (n.t <= pos) accesi.set(n.k, col);
      const sotto = y0 - Math.max(0, n.t - pos) * px, sopra = y0 - (n.t + n.d - pos) * px, h = Math.max(2 * u, sotto - sopra - u);
      riga(t.x, sotto - h - u, t.l, h + u, c.fondo); riga(t.x + u, sotto - h, t.l - 2 * u, h, col);
      if (h > 6 * u) riga(t.x + u, sotto - h, t.l - 2 * u, 2 * u, '#fff', .45);
    }
    // Tastiera: letto nero, tasti bianchi con il bordo davanti, tasti neri con la faccia più chiara. Giù = il bordo sparisce.
    riga(0, y0, W, hT, c.nero); const bordo = Math.round(hT * .05), feltro = 3 * u;
    for (const nero of [false, true]) for (const t of tasti.values()) {
      if (t.n !== nero) continue;
      const giu = miei.has(t.k), col = giu ? c.premuto : accesi.get(t.k), basso = giu || col;
      if (!nero) {
        const x = t.x + (t.x ? u : 0), l = t.x + t.l - x; g.fillStyle = col || c.bianco; g.beginPath();
        if (g.roundRect) g.roundRect(x, y0, l, hT, [0, 0, 3 * D, 3 * D]); else g.rect(x, y0, l, hT); g.fill();
        if (!basso) riga(x, H - bordo, l, bordo, c.nero, .16); else riga(x, y0, l, bordo, '#000', .22);
      } else {
        const h = Math.round(hT * .62), giro = Math.round(t.l * .12), piede = basso ? Math.round(h * .04) : Math.round(h * .1);
        riga(t.x - u, y0, t.l + 2 * u, h + u, c.nero); if (col) riga(t.x, y0, t.l, h, col); riga(t.x + giro, y0, t.l - 2 * giro, h - piede, '#fff', col ? .16 : .13);
      }
    }
    riga(0, y0, W, feltro, c.feltro); riga(0, y0 + feltro, W, 3 * u, '#000', .2);
  }
  // Un fotogramma per volta, e solo quando qualcosa si muove.
  const chiedi = () => { atteso ||= requestAnimationFrame(fotogramma); };
  function fotogramma(ora) {
    atteso = 0;
    if (vuole) {
      if (partito && stato) pos = Math.max(pos, stato.s[0] + Math.min(.25, Math.max(0, ctx.currentTime - (ctx.outputLatency || ctx.baseLatency || 0) - stato.t)));
      chiedi();
    } else if (scivola) {
      const x = Math.min(1, (ora - (scivola.t0 ??= ora)) / 3200); pos = scivola.da + (RIPOSO - scivola.da) * (1 - (1 - x) ** 3);
      if (x < 1) chiedi(); else scivola = null;
    }
    disegna();
  }
  function riposa() { if (calmo.matches) { pos = RIPOSO; scivola = null; } else { pos = PARTENZA; scivola = { da: PARTENZA }; } chiedi(); }

  // ---- suono ----
  let ctx = null, voce = null, avvio = null, file = null, spegni = 0;
  const scarica = () => file ??= Promise.all(['motore.wasm', 'prova.mid'].map(async f => {
    const r = await fetch(new URL(f, cartella)); if (!r.ok) throw new Error(f + ' ' + r.status); return new Uint8Array(await r.arrayBuffer());
  })).then(async ([byte, dati]) => { const b = await leggiNote(byte, dati); note = b.note; battute = b.battute; chiedi(); return { byte: byte.buffer, dati }; }).catch(x => { file = null; throw x; });
  const manda = (...set) => voce?.port.postMessage({ set });
  // Va chiamata dentro il gesto: il contesto nasce e riparte subito, il resto arriva quando è pronto.
  function accendi() {
    clearTimeout(spegni); spegni = 0;
    if (!ctx) { ctx = new AudioContext({ sampleRate: 48000, latencyHint: 'interactive' }); ctx.onstatechange = scarico; try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch {} }
    if (ctx.state !== 'running') ctx.resume().catch(() => {});
    return avvio ??= (async c => {
      const { byte, dati } = await scarica(); await c.audioWorklet.addModule(new URL('voce.js', cartella)); if (c !== ctx) return;
      voce = new AudioWorkletNode(c, 'voce', { numberOfInputs: 0, outputChannelCount: [2], processorOptions: { byte } });
      voce.port.onmessage = ({ data }) => {
        if (data.guasto) return butta();
        if (!vuole) return;
        if (data.s[1]) { partito = true; clearTimeout(scadenza); stato = data; } else if (partito) { ferma(); riposa(); } // finito
      };
      voce.connect(c.destination); voce.port.postMessage({ apri: dati, id: 1 }); manda([8, 0, .8]); scarico();
    })(ctx).catch(x => { butta(); throw x; });
  }
  function butta() { ferma(); const c = ctx; ctx = voce = avvio = null; c?.close().catch(() => {}); }
  // Un colpetto dura comunque il tempo di sentirsi.
  const battuti = new Map();
  function batti(k) { battuti.set(k, performance.now()); voce.port.postMessage({ tasto: k, forza: 96, giu: true }); }
  function lascia(k, minimo = 90) {
    const via = () => { if (!miei.has(k)) voce?.port.postMessage({ tasto: k, forza: 1, giu: false }); }, resto = minimo - (performance.now() - (battuti.get(k) ?? 0));
    if (resto > 0) setTimeout(via, resto); else via();
  }
  // Quello che era stato chiesto prima che l'audio fosse pronto.
  function scarico() {
    if (!voce || ctx?.state !== 'running') return;
    if (vuole && !partito) manda([2, 0, pos], [1, 0, 1]);
    for (const [k, t] of sospesi) if (performance.now() - t < 1500) { batti(k); if (!miei.has(k)) lascia(k, 220); }
    sospesi.clear();
  }
  const riposaAudio = () => { clearTimeout(spegni); spegni = setTimeout(() => { if (!vuole && !miei.size) ctx?.suspend().catch(() => {}); }, 4000); };
  const scritta = () => { if (pulsante) pulsante.textContent = vuole ? testi.ferma : testi.suona; };
  // Senza una scheda audio il motore non avanza mai: dopo un po' il pulsante torna com'era.
  function suona() {
    if (vuole) return; vuole = true; partito = false; stato = null; scivola = null; scritta(); clearTimeout(scadenza); scadenza = setTimeout(() => { if (!partito) ferma(); }, 8000);
    try { accendi().then(scarico, () => { if (pulsante) pulsante.hidden = true; }); } catch { ferma(); if (pulsante) pulsante.hidden = true; return; } chiedi();
  }
  function ferma() { clearTimeout(scadenza); if (!vuole) return; vuole = partito = false; manda([1, 0, 0]); scritta(); riposaAudio(); chiedi(); }

  // ---- dita e mouse sulla tastiera ----
  function tasto(k, giu) {
    if (giu) miei.add(k); else miei.delete(k); chiedi(); if (!puoSuonare) return;
    if (giu) { try { accendi().catch(() => {}); } catch { return; } }
    if (!giu) { if (voce) lascia(k); } else if (voce && ctx.state === 'running') batti(k); else sospesi.set(k, performance.now());
    if (!giu && !miei.size) riposaAudio();
  }
  function sotto(e) {
    const r = tela.getBoundingClientRect(), x = (e.clientX - r.left) * W / r.width, y = (e.clientY - r.top) * H / r.height - (H - hT); if (y < 0 || x < 0 || y > hT) return -1;
    let b = -1; for (const t of tasti.values()) if (x >= t.x && x < t.x + t.l) { if (t.n && y < hT * .62) return t.k; if (!t.n) b = t.k; } return b;
  }
  function dito(id, k) {
    const era = diti.get(id); if (era === k) return; diti.set(id, k);
    if (era >= 0 && ![...diti.values()].includes(era)) tasto(era, false);
    if (k >= 0 && !miei.has(k)) tasto(k, true);
  }
  const alza = id => { if (diti.has(id)) { dito(id, -1); diti.delete(id); } };
  function tutteSu() { diti.clear(); sospesi.clear(); for (const k of [...miei]) tasto(k, false); }
  // Lo scorrimento verticale resta alla pagina: chi passa col dito sulla tastiera non rimane intrappolato.
  Object.assign(tela.style, { touchAction: 'pan-y', userSelect: 'none', webkitUserSelect: 'none', webkitTouchCallout: 'none' });
  tela.addEventListener('pointerdown', e => { if (e.button) return; const k = sotto(e); if (k < 0) return; tela.focus({ preventScroll: true }); try { tela.setPointerCapture(e.pointerId); } catch {} dito(e.pointerId, k); });
  tela.addEventListener('pointermove', e => { if (diti.has(e.pointerId)) dito(e.pointerId, sotto(e)); else if (e.pointerType === 'mouse') tela.style.cursor = sotto(e) < 0 ? '' : 'pointer'; });
  // Al tocco il permesso di suonare arriva solo quando il dito si alza: qui si riprova.
  tela.addEventListener('pointerup', e => { if (diti.has(e.pointerId) && puoSuonare && ctx?.state !== 'running') ctx?.resume().catch(() => {}); alza(e.pointerId); });
  for (const t of ['pointercancel', 'lostpointercapture']) tela.addEventListener(t, e => alza(e.pointerId));
  tela.addEventListener('contextmenu', e => { if (e.pointerType === 'touch' || diti.size) e.preventDefault(); });
  tela.addEventListener('mousedown', e => { if (sotto(e) >= 0) e.preventDefault(); }); // niente testo selezionato trascinando

  // ---- tasti del computer, solo con il fuoco sulla tela ----
  tela.addEventListener('keydown', e => {
    const i = CODICI.indexOf(e.code); if (i < 0 || e.ctrlKey || e.metaKey || e.altKey) return;
    e.preventDefault(); if (!e.repeat) dito(e.code, 60 + i);
  });
  tela.addEventListener('keyup', e => alza(e.code));
  tela.addEventListener('blur', () => { for (const id of [...diti.keys()]) if (typeof id === 'string') alza(id); });

  // ---- pagina ----
  const zitto = () => { ferma(); tutteSu(); };
  addEventListener('blur', tutteSu); addEventListener('pagehide', zitto);
  document.addEventListener('visibilitychange', () => { if (document.hidden) { zitto(); ctx?.suspend().catch(() => {}); } });
  new IntersectionObserver(v => {
    const era = inVista; inVista = v.at(-1).isIntersecting; if (!inVista) { zitto(); return; }
    if (era) return; if (!vuole && pos === PARTENZA && !scivola) riposa();
    if (puoSuonare) (globalThis.requestIdleCallback ?? (f => setTimeout(f, 300)))(() => scarica().catch(() => {}));
  }).observe(tela);
  new ResizeObserver(misura).observe(tela);
  const densita = () => matchMedia(`(resolution: ${devicePixelRatio}dppx)`).addEventListener('change', () => { misura(); densita(); }, { once: true }); densita();
  // Tema: cambiato dal sistema o da un attributo messo dal pulsante della pagina, o foglio di stile arrivato tardi.
  const tema = () => { leggiColori(); chiedi(); };
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', tema); addEventListener('load', tema);
  const o = new MutationObserver(tema); for (const x of [document.documentElement, document.body]) o.observe(x, { attributes: true });
  if (pulsante) { if (puoSuonare) { scritta(); pulsante.addEventListener('click', () => vuole ? ferma() : suona()); } else pulsante.hidden = true; }
  leggiColori(); misura();
  return { ferma: zitto };
}
