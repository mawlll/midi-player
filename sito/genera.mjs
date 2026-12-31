// Scrive il sito in sito/pubblico/: italiano alla radice, inglese in /en/. Solo Node, nessuna libreria.
//   node sito/genera.mjs
import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { T } from './testi.mjs';

const QUI = new URL('./', import.meta.url), FONTI = new URL('fonti/', QUI), WEB = new URL('../web/', QUI), FUORI = new URL('pubblico/', QUI);
const SITO = 'https://midi-player.multiutility.space', PROVA = '/app/', CODICE = 'https://github.com/mawlll/midi-player';
const MOTORE = ['motore.wasm', 'motore.js', 'voce.js', 'pixel.js', 'prova.mid'];
const BASE = { it: '/', en: '/en/' }, ALTRA = { it: 'en', en: 'it' };
// Le poche parole che servono solo ai pulsanti e al registro delle versioni.
const PAROLE = {
  it: { copia: 'Copia', copiato: 'Copiato', selezionato: 'Selezionato', prossima: 'Dopo l’ultima versione numerata', inglese: 'Il registro è scritto in inglese, come il resto del progetto su GitHub.' },
  en: { copia: 'Copy', copiato: 'Copied', selezionato: 'Selected', prossima: 'Since the last numbered version', inglese: '' },
};

// ---- pezzi comuni ----
const e = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
// Nei testi: `codice` e indirizzi per esteso. Quelli di questo computer restano scritti, non cliccabili.
const ricco = s => e(s).replace(/`([^`]+)`/g, '<code>$1</code>').replace(/https?:\/\/[^\s<]*[^\s<.,;:)]/g, u => /127\.0\.0\.1|localhost/.test(u) ? `<code>${u}</code>` : `<a href="${u}">${u.replace(/^https:\/\//, '')}</a>`);
const id = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const hash = f => createHash('sha256').update(readFileSync(new URL(f, FONTI))).digest('hex').slice(0, 10);
const fonte = f => `/${f}?v=${hash(f)}`;

// Larghezza e altezza di un WebP, lette dal file: così la pagina non salta mentre carica.
function misure(nome, dir = 'img') {
  const f = new URL(`${dir}/${nome}.webp`, FONTI); if (!existsSync(f)) return null;
  const b = readFileSync(f), t = b.toString('latin1', 12, 16);
  if (t === 'VP8X') return [1 + b.readUIntLE(24, 3), 1 + b.readUIntLE(27, 3)];
  if (t === 'VP8 ') return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff];
  if (t === 'VP8L') { const n = b.readUInt32LE(21); return [(n & 0x3fff) + 1, ((n >> 14) & 0x3fff) + 1]; }
  throw new Error(`${nome}.webp: formato non riconosciuto`);
}
const mancanti = new Set();
// Le schermate in inglese si chiamano nome-en.webp; se manca vale quella italiana.
const file = (t, nome) => t === T.en && misure(`${nome}-en`) ? `${nome}-en` : nome;
function immagine(t, nome, pigra = true) {
  const m = nome && misure(file(t, nome)); if (nome && !m) mancanti.add(nome); if (!m) return '';
  if (!t.immagini[nome]) throw new Error(`manca il testo alternativo di ${nome}`);
  const img = `<img src="${fonte(`img/${file(t, nome)}.webp`)}" width="${m[0]}" height="${m[1]}" alt="${e(t.immagini[nome])}"${pigra ? ' loading="lazy"' : ''} decoding="async">`;
  // nome-tel.webp: la stessa schermata tagliata sul punto che conta, perché su un telefono quella intera non si legge.
  const n = misure(`${nome}-tel`) && file(t, `${nome}-tel`), s = n && misure(n);
  return s ? `<picture><source media="(max-width: 560px)" srcset="${fonte(`img/${n}.webp`)}" width="${s[0]}" height="${s[1]}">${img}</picture>` : img;
}

// Il video parte solo se lo si chiede: prima del clic arriva la sola locandina.
function video(t) {
  const l = t === T.en ? 'en' : 'it', m = misure(`locandina-${l}`, 'video'); if (!m) throw new Error(`manca la locandina ${l}`);
  return `<video controls preload="none" playsinline width="${m[0]}" height="${m[1]}" poster="${fonte(`video/locandina-${l}.webp`)}" src="${fonte(`video/dimostrazione-${l}.mp4`)}" aria-label="${e(t.immagini.video)}"></video>`;
}

// ---- novità: il CHANGELOG del progetto, una sezione per versione ----
function versioni(lingua) {
  const v = []; let punto = null;
  for (const r of readFileSync(new URL('../CHANGELOG.md', QUI), 'utf8').split(/\r?\n/)) {
    if (r.startsWith('## ')) { const n = r.slice(3).trim(); v.push({ titolo: /^unreleased$/i.test(n) ? PAROLE[lingua].prossima : n, testo: [], punti: [] }); punto = null; }
    else if (!v.length || r.startsWith('#')) continue;
    else if (/^[-*] /.test(r)) { punto = v.at(-1).punti.push(r.slice(2).trim()) - 1; }
    else if (!r.trim()) punto = null;
    else if (punto !== null) v.at(-1).punti[punto] += ' ' + r.trim();
    else v.at(-1).testo.push(r.trim());
  }
  return v;
}

// ---- pagine ----
const LUNA = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><circle cx="12" cy="12" r="8.25"/><path fill="currentColor" stroke="none" d="M12 3.75a8.25 8.25 0 0 1 0 16.5z"/></svg>';
const RIGHE = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><path d="M4 8h16M4 16h16"/></svg>';
const indirizzo = (l, i) => BASE[l] + (i < 0 ? '' : T[l].pagine[i].slug);

// i: indice della pagina, -1 la prima, null quella persa.
function cornice(l, i, titolo, descrizione, corpo, coda = '') {
  const t = T[l], a = ALTRA[l], n = i ?? -1, qui = indirizzo(l, n), scatto = file(t, 'cascata'), foto = misure(scatto);
  const voci = t.pagine.map((p, k) => `<li><a href="${indirizzo(l, k)}"${k === i ? ' aria-current="page"' : ''}>${e(p.menu)}</a></li>`).join('');
  const apri = `<a class="apri" href="${PROVA}">${e(t.home.azione)}</a>`, git = `<li>${apri}</li><li><a href="${CODICE}">GitHub</a></li>`;
  const testa = i === null ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${SITO}${qui}">
<link rel="alternate" hreflang="it" href="${SITO}${indirizzo('it', n)}"><link rel="alternate" hreflang="en" href="${SITO}${indirizzo('en', n)}"><link rel="alternate" hreflang="x-default" href="${SITO}${indirizzo('it', n)}">
<meta property="og:type" content="website"><meta property="og:site_name" content="MIDI Player"><meta property="og:title" content="${e(titolo)}"><meta property="og:description" content="${e(descrizione)}"><meta property="og:url" content="${SITO}${qui}"><meta property="og:locale" content="${l === 'it' ? 'it_IT' : 'en_US'}"><meta property="og:locale:alternate" content="${l === 'it' ? 'en_US' : 'it_IT'}">${foto ? `
<meta property="og:image" content="${SITO}/img/${scatto}.webp"><meta property="og:image:width" content="${foto[0]}"><meta property="og:image:height" content="${foto[1]}"><meta property="og:image:alt" content="${e(t.immagini.cascata)}"><meta name="twitter:card" content="summary_large_image">` : ''}`;
  return `<!doctype html>
<html lang="${l}">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${e(titolo)}</title><meta name="description" content="${e(descrizione)}">
<meta name="theme-color" media="(prefers-color-scheme: light)" content="#f9faf9"><meta name="theme-color" media="(prefers-color-scheme: dark)" content="#151517">
${testa}
<link rel="icon" href="${fonte('icona.svg')}" type="image/svg+xml">
<link rel="preload" href="/caratteri/barlow-latin-500-normal.woff2" as="font" type="font/woff2" crossorigin><link rel="preload" href="/caratteri/barlow-latin-400-normal.woff2" as="font" type="font/woff2" crossorigin>
<script src="${fonte('luce.js')}"></script>
<link rel="stylesheet" href="${fonte('stile.css')}">${coda}
</head>
<body>
<a class="salta" href="#contenuto">${e(t.menu.salta)}</a>
<header class="cima"><div class="giro">
<a class="marca" href="${BASE[l]}"${i === -1 ? ' aria-current="page"' : ''}><img src="${fonte('icona.svg')}" width="28" height="28" alt="">MIDI Player</a>
<nav class="voci" aria-label="${e(t.menu.pagine)}"><ul>${voci}</ul></nav>
<div class="attrezzi">${i === -1 ? '' : apri}<a class="git" href="${CODICE}">GitHub</a><a class="lingua" href="${indirizzo(a, n)}" hreflang="${a}" lang="${a}">${e(t.menu.altra)}</a>
<button class="luce" type="button" aria-label="${e(t.menu.luce)}" title="${e(t.menu.luce)}">${LUNA}</button>
<details class="menu"><summary aria-label="${e(t.menu.pagine)}">${RIGHE}</summary><nav aria-label="${e(t.menu.pagine)}"><ul>${voci}${git}</ul></nav></details></div>
</div></header>
<main id="contenuto" tabindex="-1">
${corpo}
</main>
<footer class="fondo"><div class="giro">
<ul><li><a href="${CODICE}">${e(t.piede.codice)}</a></li><li><a href="${CODICE}/issues">${e(t.piede.segnala)}</a></li><li><a href="${CODICE}/blob/main/LICENSE">${e(t.piede.licenza)}</a></li></ul>
<div><p>${e(t.piede.musica)}</p><p>${e(t.piede.marchi)}</p></div>
</div></footer>
</body>
</html>
`;
}

function casa(l) {
  const t = T[l], h = t.home;
  const azione = `<a class="tasto forte" href="${PROVA}">${e(h.azione)}</a>`;
  const blocchi = h.blocchi.map(b => {
    const foto = b.immagine === 'video' ? video(t) : immagine(t, b.immagine), fine = foto ? '' : `<p class="azioni">${azione}<a href="${CODICE}">${e(t.piede.codice)}</a></p>`;
    return `<section class="blocco ${foto ? b.immagine : 'nudo'}" aria-labelledby="${e(b.id)}"><div class="detto"><h2 id="${e(b.id)}">${e(b.titolo)}</h2><div><p>${ricco(b.testo)}</p>${fine}</div></div>${foto ? `<figure>${foto}</figure>` : ''}</section>`;
  }).join('\n');
  const ferma = immagine(t, 'cascata');
  return cornice(l, -1, `${t.titolo}: ${h.h1.charAt(0).toLowerCase()}${h.h1.slice(1)}`, t.descrizione, `<div class="testata">
<div class="giro attacco"><h1>${e(h.h1)}</h1><div class="invito"><p>${e(h.sotto)}</p><p class="azioni">${azione}<a class="tasto" href="${indirizzo(l, t.pagine.findIndex(p => /^install/.test(p.slug)))}">${e(h.seconda)}</a></p></div></div>
<div class="scena"><div class="tavola"><div class="giro leggio"><button class="tasto avorio" id="suona" type="button" data-suona="${e(h.suona)}" data-ferma="${e(h.ferma)}">${e(h.suona)}</button><p>${e(h.invito)}<span class="solo-tasti">. ${e(h.invitoTasti)}</span></p></div></div>
<div class="corde"><canvas id="rullo" tabindex="0" role="application" aria-label="${e(h.tastiera)}"></canvas></div><noscript>${ferma.replace(' loading="lazy"', '')}</noscript></div>
</div>
<div class="giro blocchi">
${blocchi}
</div>`, `
<script type="module" src="${fonte('avvio.js')}"></script>`);
}

function comandi(l, lista) {
  const p = PAROLE[l];
  return (lista || []).map(c => `<div class="comando"><div class="capo"><span>${e(c.sistema)}</span><button class="copia" type="button" aria-live="polite" data-si="${e(p.copiato)}" data-no="${e(p.selezionato)}">${e(p.copia)}</button></div><pre tabindex="0"><code>${e(c.comando)}</code></pre></div>`).join('');
}
function pagina(l, i) {
  const t = T[l], p = t.pagine[i];
  const paragrafi = s => (s.testo || []).map(x => `<p>${ricco(x)}</p>`).join('') + comandi(l, s.codice);
  let sezioni = p.sezioni.map(s => {
    const foto = immagine(t, s.immagine);
    const parti = (s.parti || []).map(x => `<h3 id="${id(x.titolo)}">${e(x.titolo)}</h3>${paragrafi(x)}`).join('');
    return `<section aria-labelledby="${id(s.titolo)}"><h2 id="${id(s.titolo)}">${e(s.titolo)}</h2><div class="corpo">${paragrafi(s)}${s.elenco ? `<dl>${s.elenco.map(([a, b]) => `<div><dt>${ricco(a)}</dt><dd>${ricco(b)}</dd></div>`).join('')}</dl>` : ''}${parti}${foto ? `<figure class="${s.immagine}">${foto}</figure>` : ''}</div></section>`;
  }).join('\n');
  if (!p.sezioni.length) {
    const nota = PAROLE[l].inglese;
    sezioni = versioni(l).map((v, k) => `<section aria-labelledby="v${k}"><h2 id="v${k}">${e(v.titolo)}</h2><div class="corpo">${k === 0 && nota ? `<p class="nota">${e(nota)}</p>` : ''}<div${l === 'en' ? '' : ' lang="en"'}>${v.testo.map(x => `<p>${ricco(x)}</p>`).join('')}${v.punti.length ? `<ul>${v.punti.map(x => `<li>${ricco(x)}</li>`).join('')}</ul>` : ''}</div></div></section>`).join('\n');
  }
  return cornice(l, i, `${p.titolo} - ${t.titolo}`, p.sotto, `<div class="giro titolo"><h1>${e(p.titolo)}</h1><p>${e(p.sotto)}</p></div>
<div class="giro sezioni">
${sezioni}
</div>`);
}

// Un'ottava ripetuta da bordo a bordo, con un solo tasto giù: è tutto fermo, niente script.
const OTTAVA = `<svg class="tastiera" width="100%" height="200" aria-hidden="true"><defs><pattern id="ottava" width="336" height="200" patternUnits="userSpaceOnUse"><rect class="letto" width="336" height="200"/>${[0, 1, 2, 3, 4, 5, 6].map(i => `<rect class="bianco" x="${i * 48}" y="-8" width="47" height="208" rx="4"/><rect class="bordo" x="${i * 48}" y="190" width="47" height="10"/>`).join('')}${[1, 2, 4, 5, 6].map(i => `<rect class="letto" x="${i * 48 - 15}" width="29" height="124"/><rect class="faccia" x="${i * 48 - 11}" width="21" height="112"/>`).join('')}</pattern></defs><rect width="100%" height="200" fill="url(#ottava)"/><path class="giu" d="M206 0h19v124h14v76h-47v-76h14z"/><rect class="feltro" width="100%" height="4"/></svg>`;

// ---- scrittura ----
const [a, b] = [T.it, T.en]; if (a.pagine.length !== b.pagine.length) throw new Error('italiano e inglese hanno pagine diverse');
rmSync(FUORI, { recursive: true, force: true }); mkdirSync(new URL('en/', FUORI), { recursive: true }); mkdirSync(new URL('motore/', FUORI));
cpSync(FONTI, FUORI, { recursive: true, filter: f => !/\.md$/.test(f) });
cpSync(WEB, new URL('app/', FUORI), { recursive: true }); // il programma, com'è in web/ ma in versione di prova
{ // Solo brani inclusi, niente file e niente dispositivi. Il bottone Installa porta alla pagina giusta per lingua, e l'impronta in sw.js dice ai browser che la pagina è un'altra.
  const via = (['it', 'en']).map(l => BASE[l] + T[l].pagine.find(p => ['installazione', 'install'].includes(p.slug)).slug).join(' '), app = new URL('app/', FUORI), cambia = (f, a, b) => { const s = readFileSync(new URL(f, app), 'utf8'); if (s.split(a).length !== 2) throw new Error(`${f}: ${a} non trovato`); writeFileSync(new URL(f, app), s.replace(a, b)); };
  cambia('index.html', '<html ', `<html data-demo="${via}" `); // Spenti già nella pagina, non solo dallo script: finché il programma si carica non si deve poter scegliere un file.
  const h = readFileSync(new URL('index.html', app), 'utf8'), spenta = h.replace(/<label ([^>]*for="?file"?)/, '<label hidden $1').replace(/<input ([^>]*id="?file"?)/, '<input hidden disabled $1').replace(/<button ([^>]*id="?usb"?)/, '<button hidden $1').replace('<label class="bot" for="fileSuono"', '<label hidden class="bot" for="fileSuono"').replace('<input type="file" id="fileSuono"', '<input hidden disabled type="file" id="fileSuono"'); if (spenta.length !== h.length + 2 * (7 + 16) + 7) throw new Error('index.html: comandi da spegnere non trovati'); writeFileSync(new URL('index.html', app), spenta);
  cambia('sw.js', "', CASSA", `-prova-${createHash('sha256').update(via).digest('hex').slice(0, 6)}', CASSA`);
}
for (const f of MOTORE) cpSync(new URL(f, WEB), new URL(`motore/${f}`, FUORI));
// Un cambio in rullo.js deve arrivare anche a chi ha già avvio.js in memoria.
writeFileSync(new URL('avvio.js', FUORI), readFileSync(new URL('avvio.js', FONTI), 'utf8').replace("'./rullo.js'", `'.${fonte('rullo.js')}'`));
const scrivi = (f, s) => writeFileSync(new URL(f, FUORI), s);
const mappa = [];
for (const l of ['it', 'en']) {
  const dir = BASE[l].slice(1); scrivi(`${dir}index.html`, casa(l)); mappa.push([l, -1]);
  T[l].pagine.forEach((p, i) => { scrivi(`${dir}${p.slug}.html`, pagina(l, i)); mappa.push([l, i]); });
}
scrivi('404.html', cornice('it', null, `${a.persa.titolo} - ${a.titolo}`, a.descrizione, `<div class="giro titolo persa"><h1>${e(a.persa.titolo)}</h1><p class="azioni"><a class="tasto forte" href="/">${e(a.persa.torna)}</a></p><p lang="en">${e(b.persa.titolo)}. <a href="/en/">${e(b.persa.torna)}</a></p></div>${OTTAVA}`));
scrivi('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${mappa.map(([l, i]) => `<url><loc>${SITO}${indirizzo(l, i)}</loc><xhtml:link rel="alternate" hreflang="it" href="${SITO}${indirizzo('it', i)}"/><xhtml:link rel="alternate" hreflang="en" href="${SITO}${indirizzo('en', i)}"/></url>`).join('\n')}
</urlset>
`);
scrivi('robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${SITO}/sitemap.xml\n`);
if (mancanti.size) console.warn('Immagini non ancora presenti:', [...mancanti].join(', '));
console.log(`${mappa.length + 1} pagine, ${readdirSync(FUORI, { recursive: true }).length} voci in sito/pubblico/`);
