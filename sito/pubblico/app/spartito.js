// Spartito che scorre. I ritmi sono arrotondati al sedicesimo o alla terzina: un MIDI suonato a mano viene scritto in modo approssimato.
const LETTERE = [0, 2, 4, 5, 7, 9, 11], DIESIS = [3, 0, 4, 1, 5, 2, 6], BEMOLLI = [6, 2, 5, 1, 4, 0, 3];
const alterate = sf => { const a = [0, 0, 0, 0, 0, 0, 0]; for (let i = 0; i < Math.abs(sf); i++) if (sf > 0) a[DIESIS[i]] = 1; else a[BEMOLLI[i]] = -1; return a; };
// Tasto -> gradino sul pentagramma (do4 = 28) e alterazione, secondo l'armatura.
export function scrittura(k, sf) {
  const a = alterate(sf), pc = k % 12, prova = (l, s) => (LETTERE[l] + s + 12) % 12 === pc ? { g: l + 7 * Math.floor((k - LETTERE[l] - s) / 12), s } : null;
  for (let l = 0; l < 7; l++) { const r = prova(l, a[l]); if (r) return { ...r, g: r.g - 7 }; }
  for (const s of sf >= 0 ? [0, 1, -1] : [0, -1, 1]) for (let l = 0; l < 7; l++) { const r = prova(l, s); if (r) return { ...r, g: r.g - 7 }; }
}
// Se il file non dice l'armatura: quella che lascia meno note alterate.
export function armatura(tasti) {
  const c = new Array(12).fill(0); for (const k of tasti) c[k % 12]++;
  let m = -1, r = 0; for (const sf of [0, 1, -1, 2, -2, 3, -3, 4, -4, 5, -5, 6]) { const a = alterate(sf); let s = 0; for (let l = 0; l < 7; l++) s += c[(LETTERE[l] + a[l] + 12) % 12]; if (s > m) { m = s; r = sf; } } return r;
}
const VALORI = [4, 3, 2, 1.5, 1, .75, 2 / 3, .5, 1 / 3, .25, 1 / 6], VIC = 1e-3, vale = (a, b) => Math.abs(a - b) < VIC;
const DUE = 2 / 3, terzina = v => vale(v, DUE) || vale(v, 1 / 3) || vale(v, 1 / 6);
// Posizione che i sedicesimi non sanno scrivere: terzi e sesti di quarto.
const terzo = q => { const f = (q - Math.floor(q + VIC)) * 4; return Math.abs(f - Math.round(f)) > .01; };
const arrotonda = (q, g) => { const b = Math.floor(q + VIC); return b + Math.round((q - b) * g) / g; };
// Ogni quarto è tutto a sedicesimi, a terzine o a sestine: decide chi sbaglia meno sugli attacchi. Sestine solo se il resto fonde note diverse.
function griglie(note) {
  const e = new Map(); for (const x of note) { const b = Math.floor(x.q + VIC), l = e.get(b); if (l) l.push(x.q); else e.set(b, [x.q]); }
  for (const [b, l] of e) {
    const errore = (g, pena) => l.reduce((s, q) => s + Math.abs(q - arrotonda(q, g)) + pena, 0), a = errore(4, 0), c = errore(3, .02); let g = c < a ? 3 : 4;
    l.sort((x, y) => x - y); if (errore(6, .03) < Math.min(a, c) && l.some((q, i) => i && q - l[i - 1] > .08 && vale(arrotonda(q, g), arrotonda(l[i - 1], g)))) g = 6; e.set(b, g);
  }
  return q => arrotonda(q, e.get(Math.floor(q + VIC)) ?? 4);
}
// Divide una durata in valori scrivibili, senza passare la stanghetta.
function spezza(q0, q1, misure, pausa) {
  const r = []; let q = q0, guardia = 0;
  while (q1 - q > VIC && guardia++ < 400) {
    const b = misura(misure, q), fine = Math.min(q1, b ? b[1] + b[2] : q1), d = fine - q; if (d < VIC) { q = fine + VIC; continue; }
    const quarto = Math.floor(q + VIC), sei = b && b[3] === .5 && b[2] % 1.5 === 0 && vale((q - b[1]) % 1.5, 0), strano = terzo(q) || terzo(Math.min(fine, quarto + 1));
    const va = x => { // un pezzo non deve lasciare un resto che non si scrive
      const p = q + x, fino = Math.floor(p + VIC); if (x > d + VIC || pausa && x === 3 || x > 1 && !vale(q, quarto) && !(sei && x === 1.5)) return false;
      if (p <= quarto + 1 + VIC) return strano ? terzina(x) || x === .5 : !terzina(x);
      return !terzina(x) && !terzo(q) && !terzo(p) && (vale(p, fino) || !(terzo(fine) && Math.floor(fine + VIC) === fino));
    }, v = VALORI.find(va) ?? d; r.push([q, v]); q += v;
  } return r;
}
function misura(m, q) { let lo = 0, hi = m.length; while (lo < hi) { const k = (lo + hi) >> 1; if (m[k][1] <= q + VIC) lo = k + 1; else hi = k; } return m[lo - 1]; }
// note: [{ q, d, k, mano }] in quarti. misure: [secondi, quarti, lunghezza, battito].
export function componi(note, misure, sf) {
  const righe = [0, 1].map(r => {
    const mie = note.filter(x => (x.mano ? (x.mano === 1 ? x.k < 53 : x.k <= 67) : x.k < 60) === (r === 1)), acc = new Map(), griglia = griglie(mie);
    for (const x of mie) { const q = griglia(x.q), a = acc.get(q) ?? { q, fine: 0, k: new Set() }; a.k.add(x.k); a.fine = Math.max(a.fine, griglia(x.q + x.d)); acc.set(q, a); }
    const l = [...acc.values()].sort((a, b) => a.q - b.q), segni = []; let ora = 0; const ultimo = misure.at(-1), fine = ultimo ? ultimo[1] + ultimo[2] : 0;
    const pausa = (a, b) => { // una battuta tutta vuota ha un segno solo, in ogni metro
      let q = a, guardia = 0; while (b - q > VIC && guardia++ < 20000) { const m = misura(misure, q), z = m ? Math.min(b, m[1] + m[2]) : b; if (z - q < VIC) { if (m === ultimo) return; q = Math.max(q, z) + VIC * 2; continue; } if (m && vale(q, m[1]) && vale(z, m[1] + m[2])) segni.push({ q, v: m[2], k: null, intera: true }); else for (const [s, v] of spezza(q, z, misure, true)) segni.push({ q: s, v, k: null }); q = z; }
    };
    l.forEach((x, i) => {
      const poi = l[i + 1]?.q ?? fine; let f = Math.min(x.fine, poi); const tondo = Math.ceil(f - VIC); if (tondo <= poi && tondo - f <= Math.min(.5, .13 * (tondo - x.q))) f = tondo; if (poi - f <= Math.max(.26, Math.min(.5, .12 * (poi - x.q)))) f = poi; else if (f - x.q < .25) f = Math.min(poi, Math.floor(x.q + VIC) + 1); if (f - x.q < VIC) f = x.q + .25;
      if (x.q - ora > VIC) pausa(ora, x.q);
      const k = [...x.k].sort((a, b) => a - b), p = spezza(x.q, f, misure); p.forEach(([q, v], j) => segni.push({ q, v, k, lega: j < p.length - 1, seguito: j > 0 })); ora = f;
    });
    if (fine - ora > VIC) pausa(ora, fine);
    const a0 = alterate(sf); let bat = -1, stato = [];
    for (const s of segni) {
      if (!s.k) continue; const b = misura(misure, s.q); if (b !== bat) { bat = b; stato = new Map(); }
      s.t = s.k.map(k => { const { g, s: al } = scrittura(k, sf), c = stato.get(g) ?? a0[((g % 7) + 7) % 7], mostra = al !== c && !s.seguito; if (!s.seguito) stato.set(g, al); return { g, al, mostra, k }; });
    }
    // Ottavi e sedicesimi dello stesso tempo stanno sotto una travatura.
    const trave = s => s.k && s.v < 1 - VIC && !vale(s.v, DUE), dove = s => { const b = misura(misure, s.q); return b ? b[1] * 100 + Math.floor((s.q - b[1] + VIC) / (b[3] === .5 && b[2] % 1.5 === 0 ? 1.5 : 1)) : 0; };
    let g = null, luogo; for (const s of segni) { if (trave(s) && g && luogo === dove(s)) g.push(s); else { g = trave(s) ? [s] : null; if (g) luogo = dove(s); } if (g) s.gruppo = g; }
    // Terzine: dal quarto in cui cominciano a quello in cui i conti tornano.
    let z = null; for (const s of segni) { if (!z && terzina(s.v) && !terzo(s.q)) z = { da: s.q, a: s.q, n: 0 }; if (!z) continue; z.a = s.q + s.v; z.n++; if (!terzo(z.a)) { if (z.n > 1) (segni.terzine ??= []).push(z); z = null; } }
    return segni;
  });
  return { righe, misure, sf };
}
// Secondi in quarti: punti sicuri presi da battute e note, così anche i rallentando tornano. `coda`: secondi per quarto dopo l'ultimo punto.
export function tempi(coppie, coda) { const r = []; for (const [t, q] of coppie.sort((a, b) => a[0] - b[0] || a[1] - b[1])) if (!r.length || t > r.at(-1)[0] + 1e-4 && q > r.at(-1)[1] + 1e-4) r.push([t, q]); const u = r.at(-1), p = r.at(-2); r.coda = coda > 0 ? coda : p ? (u[0] - p[0]) / (u[1] - p[1]) : .5; return r; }
export function quarti(m, t) { let lo = 0, hi = m.length; while (lo < hi) { const k = (lo + hi) >> 1; if (m[k][0] <= t) lo = k + 1; else hi = k; } const i = Math.max(0, lo - 1), a = m[i], b = m[i + 1]; if (!a) return 0; return a[1] + (t - a[0]) / (b ? (b[0] - a[0]) / (b[1] - a[1]) : m.coda); }

const chiaveSol = (c, x, y, s) => { // y = linea del sol
  c.lineWidth = s * .2; c.beginPath(); c.moveTo(x + s * .15, y + s * .05); c.bezierCurveTo(x - s * .1, y - s * .75, x + s * 1.25, y - s * .75, x + s * 1.2, y + s * .15); c.bezierCurveTo(x + s * 1.1, y + s * 1.15, x - s * .95, y + s * 1.25, x - s * .95, y - s * .1);
  c.bezierCurveTo(x - s * .95, y - s * 1.6, x + s * .95, y - s * 2.4, x + s * .8, y - s * 3.9); c.bezierCurveTo(x + s * .7, y - s * 4.9, x - s * .1, y - s * 4.3, x - s * .05, y - s * 3); c.lineTo(x + s * .55, y + s * 1.9); c.bezierCurveTo(x + s * .65, y + s * 2.8, x - s * .6, y + s * 2.8, x - s * .55, y + s * 2.1); c.stroke(); c.beginPath(); c.arc(x - s * .35, y + s * 2.1, s * .28, 0, 7); c.fill(); };
const chiaveFa = (c, x, y, s) => { // y = linea del fa
  c.beginPath(); c.arc(x - s * .55, y, s * .32, 0, 7); c.fill(); c.lineWidth = s * .28; c.beginPath(); c.moveTo(x - s * .8, y - s * .15); c.bezierCurveTo(x - s * .7, y - s * 1.2, x + s * .9, y - s * 1.3, x + s * .9, y + s * .1); c.bezierCurveTo(x + s * .9, y + s * 1.3, x, y + s * 2.1, x - s * .9, y + s * 2.6); c.stroke(); for (const d of [-.5, .5]) { c.beginPath(); c.arc(x + s * 1.45, y + d * s, s * .18, 0, 7); c.fill(); } };
function alterazione(c, al, x, y, s) {
  c.lineWidth = Math.max(1, s * .13); c.beginPath();
  if (al === -1) { c.moveTo(x - s * .3, y - s * 1.7); c.lineTo(x - s * .3, y + s * .5); c.bezierCurveTo(x + s * .6, y - s * .1, x + s * .5, y - s * .8, x - s * .3, y - s * .25); c.stroke(); return; }
  const h = al ? 1.35 : 1.3; c.moveTo(x - s * .2, y - s * (al ? 1.15 : h)); c.lineTo(x - s * .2, y + s * (al ? h : .5)); c.moveTo(x + s * .2, y - s * (al ? h : .5)); c.lineTo(x + s * .2, y + s * (al ? 1.15 : h)); c.stroke();
  c.lineWidth = Math.max(1.2, s * .24); const l = al ? .5 : .2; c.beginPath(); for (const d of [-.42, .42]) { c.moveTo(x - s * l, y + s * (d + l * .3)); c.lineTo(x + s * l, y + s * (d - l * .3)); } c.stroke();
}
function pausaSegno(c, v, x, y, s) { // y = linea di mezzo
  if (v >= 4 - VIC) { c.fillRect(x - s * .6, y - s, s * 1.2, s * .5); } else if (v >= 1.5) { if (v >= 2 - VIC) c.fillRect(x - s * .6, y - s * .5, s * 1.2, s * .5); else quarto(); } else if (v >= .99) quarto(); else for (let i = 0; i < (v < .3 ? 2 : 1); i++) { c.lineWidth = s * .14; c.beginPath(); c.arc(x - s * .3 - i * s * .15, y - s * .4 + i * s, s * .22, 0, 7); c.fill(); c.beginPath(); c.moveTo(x - s * .3 - i * s * .15, y - s * .25 + i * s); c.quadraticCurveTo(x + s * .1, y - s * .15 + i * s, x + s * .4, y - s * .55); c.lineTo(x - s * .1, y + s * 1.4); c.stroke(); }
  if ([1.5, .75].some(p => Math.abs(p - v) < VIC)) { c.beginPath(); c.arc(x + s * .9, y - s * .3, s * .17, 0, 7); c.fill(); }
  function quarto() { c.lineWidth = s * .26; c.beginPath(); c.moveTo(x - s * .25, y - s * 1.5); c.lineTo(x + s * .35, y - s * .7); c.lineTo(x - s * .25, y); c.lineTo(x + s * .4, y + s * .8); c.quadraticCurveTo(x - s * .6, y + s * .4, x, y + s * 1.5); c.stroke(); }
}
// Disegna nel rettangolo 0,0-w,h; `q` è la posizione in quarti.
export function disegnaSpartito(c, w, h, D, p, q) {
  const s = Math.max(3 * D, Math.min(h / 25, 11 * D)), alto = (h - 14 * s) / 2, cime = [alto, alto + 10 * s], testa = 7 * s + Math.abs(p.sf) * s * .95, px = s * 7.5, qui = testa + Math.min(w * .22, px * 2);
  c.fillStyle = '#f7f5ef'; c.fillRect(0, 0, w, h); c.strokeStyle = c.fillStyle = '#16191d'; c.lineCap = 'round';
  const X = v => qui + (v - q) * px, Y = (r, g) => cime[r] + 4 * s - (g - (r ? 18 : 30)) * s / 2; // linea bassa: mi4 e sol2
  c.lineWidth = Math.max(1, D * .8); c.beginPath(); for (const t of cime) for (let i = 0; i < 5; i++) { const y = Math.round(t + i * s) + .5; c.moveTo(0, y); c.lineTo(w, y); } c.stroke();
  const daQ = q - (qui - testa) / px - 1, aQ = q + (w - qui) / px + 1;
  c.save(); c.beginPath(); c.rect(testa, 0, w, h); c.clip();
  c.fillStyle = '#ffd34d99'; c.fillRect(qui - s * .7, cime[0] - 2 * s, s * 1.4, 18 * s); c.fillStyle = '#16191d'; c.font = `${s * 1.3}px system-ui`; c.textAlign = 'left';
  p.misure.forEach((b, i) => { const x = X(b[1]) - s * 1.05; if (x < testa || x > w) return; c.fillRect(x, cime[0], Math.max(1, D), 14 * s); const prima = p.misure[i - 1], tempo = !prima || prima[2] !== b[2] || prima[3] !== b[3] ? [Math.round(b[2] / b[3]), Math.round(4 / b[3])] : null; c.fillText(i + 1 + (tempo && i ? `  ${tempo.join('/')}` : ''), x + s * .3, cime[0] - s * 1.6); if (tempo && !i) { c.font = `800 ${s * 2.3}px serif`; c.textAlign = 'center'; for (const t of cime) tempo.forEach((n, j) => c.fillText(n, x - s * 1.6, t + s * (1.85 + 2 * j))); c.font = `${s * 1.3}px system-ui`; c.textAlign = 'left'; } });
  p.righe.forEach((segni, r) => {
    let lo = 0, hi = segni.length; while (lo < hi) { const m = (lo + hi) >> 1; if (segni[m].q < daQ - 4) lo = m + 1; else hi = m; }
    const fatti = new Set();
    for (let i = lo; i < segni.length && segni[i].q < aQ; i++) {
      const z = segni[i], viva = z.k && q >= z.q - .02 && q < z.q + z.v, x = X(z.q); c.fillStyle = c.strokeStyle = viva ? '#c2185b' : '#16191d';
      if (!z.k) { pausaSegno(c, z.intera ? 4 : z.v, z.intera ? x + (z.v * px - 2 * s) / 2 : x, cime[r] + 2 * s, s); continue; }
      const mezzo = r ? 22 : 34, gr = z.gruppo ?? [z], media = gr.reduce((a, n) => a + n.t[0].g + n.t.at(-1).g, 0) / gr.length / 2, su = media < mezzo, vuota = z.v >= 2 - VIC;
      let col = 0; z.t.forEach((n, j) => { // teste, tagli addizionali, alterazioni
        const y = Y(r, n.g), vicina = j && n.g - z.t[j - 1].g === 1 && !z.t[j - 1].spostata; n.spostata = !!vicina; const xx = x + (vicina ? s * 1.15 : 0);
        for (let g = r ? 28 : 40; g <= n.g; g += 2) c.fillRect(x - s * .95, Y(r, g) - D / 2, s * 1.9, Math.max(1, D)); for (let g = r ? 16 : 28; g >= n.g; g -= 2) c.fillRect(x - s * .95, Y(r, g) - D / 2, s * 1.9, Math.max(1, D));
        c.beginPath(); c.ellipse(xx, y, s * .62, s * .44, -.35, 0, 7); if (vuota) { c.lineWidth = s * .2; c.stroke(); } else c.fill();
        if (n.mostra) { alterazione(c, n.al, x - s * (1.45 + (col++ % 3) * .9), y, s); }
        if ([3, 1.5, .75].some(v => Math.abs(v - z.v) < VIC)) { c.beginPath(); c.arc(x + s * (vicina ? 2.2 : 1.1), y - (n.g % 2 === 0 ? s * .3 : 0), s * .17, 0, 7); c.fill(); }
        if (z.lega) { const l = z.v * px; c.lineWidth = s * .14; c.beginPath(); c.moveTo(x + s * .8, y + (su ? .6 : -.6) * s); c.quadraticCurveTo(x + l / 2, y + (su ? 1.4 : -1.4) * s, x + l - s * .8, y + (su ? .6 : -.6) * s); c.stroke(); }
      });
      if (z.v >= 4 - VIC) continue;
      const gx = su ? x + s * .56 : x - s * .56, cima = su ? Math.min(...gr.map(n => Y(r, n.t.at(-1).g))) - 3.4 * s : Math.max(...gr.map(n => Y(r, n.t[0].g))) + 3.4 * s;
      c.lineWidth = Math.max(1, s * .13); c.beginPath(); c.moveTo(gx, Y(r, su ? z.t[0].g : z.t.at(-1).g)); c.lineTo(gx, cima); c.stroke();
      if (z.v >= 1 - VIC || vale(z.v, DUE)) continue; const code = n => n.v < .3 && Math.abs(n.v - 1 / 3) > VIC ? 2 : 1, segno = su ? 1 : -1;
      if (gr.length === 1) { for (let n = 0; n < code(z); n++) { c.lineWidth = s * .22; c.beginPath(); c.moveTo(gx, cima + segno * n * s * .9); c.quadraticCurveTo(gx + s * .2, cima + segno * (n * .9 + .9) * s, gx + s * .9, cima + segno * (n * .9 + 1.7) * s); c.stroke(); } }
      else if (!fatti.has(gr)) { fatti.add(gr); c.fillStyle = '#16191d'; const dx = su ? s * .56 : -s * .56; for (let n = 0; n < 2; n++) for (let j = 0; j < gr.length - (n ? 0 : 1); j++) { if (n && code(gr[j]) < 2) continue; const a = X(gr[j].q) + dx, seg = n ? (gr[j + 1] && code(gr[j + 1]) === 2 ? X(gr[j + 1].q) + dx : j && code(gr[j - 1]) === 2 ? a : a + (j === gr.length - 1 ? -s : s)) : X(gr[j + 1].q) + dx; c.fillRect(Math.min(a, seg), cima + (su ? n * s * .8 : -n * s * .8 - s * .45), Math.abs(seg - a), s * .45); } }
    }
    c.fillStyle = '#16191d'; c.font = `italic 700 ${s * 1.4}px serif`; c.textAlign = 'center'; for (const t of segni.terzine ?? []) if (t.a > daQ && t.da < aQ) c.fillText('3', (X(t.da) + X(t.a - (t.a - t.da) / 3)) / 2, cime[r] - s * .5 + (r ? 6 * s : 0)); c.font = `${s * 1.3}px system-ui`; c.textAlign = 'left';
  });
  c.restore(); c.fillStyle = c.strokeStyle = '#16191d'; chiaveSol(c, s * 2.4, cime[0] + 3 * s, s); chiaveFa(c, s * 2.4, cime[1] + s, s);
  c.fillRect(0, cime[0], 2 * D, 14 * s); const segniSol = p.sf > 0 ? [38, 35, 39, 36, 33, 37, 34] : [34, 37, 33, 36, 32, 35, 31];
  for (let i = 0; i < Math.abs(p.sf); i++) for (const r of [0, 1]) alterazione(c, Math.sign(p.sf), s * (5.1 + i * .95), Y(r, segniSol[i] - (r ? 14 : 0)), s);
}
