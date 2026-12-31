// Collaudo del sito in funzione: node sito/prove.mjs http://127.0.0.1:7013   (solo Node, nessuna dipendenza)
import http from 'node:http';
import https from 'node:https';
import { readdirSync, readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';

const base = new URL(process.argv[2] || 'http://127.0.0.1:7013');
const LINGUE = ['it', 'en'], PAGINE = 7;
let bene = 0; const mali = [];
const ok = (vero, cosa) => { vero ? bene++ : mali.push(cosa); return !!vero; };

// percorso grezzo: fetch() sistemerebbe da solo ../ e rifiuterebbe TRACE
const chiedi = (path, { method = 'GET', headers = {} } = {}) => new Promise((si, no) => {
  const r = (base.protocol === 'https:' ? https : http).request(
    { hostname: base.hostname, port: base.port, path, method, headers: { 'User-Agent': 'collaudo-sito', ...headers }, timeout: 15000 },
    (x) => {
      const pezzi = [];
      x.on('data', (d) => pezzi.push(d)).on('error', no).on('end', () => {
        const corpo = Buffer.concat(pezzi);
        si({ path, stato: x.statusCode, h: x.headers, corpo, testo: corpo.toString('utf8') });
      });
    });
  r.on('timeout', () => r.destroy(new Error('tempo scaduto: ' + path))).on('error', no).end();
});

const INTESTAZIONI = {
  'strict-transport-security': /max-age=\d{7,}/,
  'content-security-policy': /default-src 'none'.*script-src 'self' 'wasm-unsafe-eval'.*style-src 'self'.*frame-ancestors 'none'/,
  'x-content-type-options': /^nosniff$/,
  'referrer-policy': /^strict-origin-when-cross-origin$/,
  'permissions-policy': /camera=\(\)/,
  'cross-origin-resource-policy': /^same-origin$/,
  'cross-origin-opener-policy': /^same-origin$/,
  'cache-control': /./,
};
function intestazioni(r, nome = r.path) {
  for (const [k, re] of Object.entries(INTESTAZIONI)) ok(re.test(r.h[k] || ''), `${nome} (${r.stato}): ${k} = ${r.h[k] || 'assente'}`);
  ok(!/unsafe-inline|'unsafe-eval'|\*|https?:/.test(r.h['content-security-policy'] || ''), `${nome}: CSP troppo larga`);
  ok(!/\d/.test(r.h.server || '') && !r.h['x-powered-by'], `${nome}: versione del server visibile: ${r.h.server}`);
  ok(!r.h['set-cookie'], `${nome}: imposta un cookie`);
}

const TIPI = {
  html: 'text/html', css: 'text/css', js: 'application/javascript', mjs: 'application/javascript', wasm: 'application/wasm',
  webp: 'image/webp', svg: 'image/svg+xml', png: 'image/png', woff2: 'font/woff2', mid: 'audio/midi', mp4: 'video/mp4', xml: 'text/xml', txt: 'text/plain',
  webmanifest: 'application/manifest+json', vgm: 'application/octet-stream', gbs: 'application/octet-stream', nsf: 'application/octet-stream',
};
const est = (p) => (p.match(/\.([a-z0-9]+)$/i) || [, 'html'])[1].toLowerCase();
const attributi = (t) => Object.fromEntries([...t.matchAll(/([a-zA-Z:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>"']+))/g)]
  .map((m) => [m[1].toLowerCase(), (m[2] ?? m[3] ?? m[4]).replaceAll('&amp;', '&')]));
const etichette = (html, nome) => [...html.matchAll(new RegExp(`<${nome}\\b(?:"[^"]*"|'[^']*'|[^>"'])*>`, 'gi'))].map((m) => attributi(m[0].slice(nome.length + 1)));

// ---- mappa e pagine
const nostro = !/cloudflare/i.test((await chiedi('/')).h.server || ''), bordo = []; // il bordo risponde di suo a richieste malformate
const mappa = await chiedi('/sitemap.xml');
ok(mappa.stato === 200, 'sitemap.xml non risponde 200');
const loc = [...mappa.testo.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/g)].map((m) => m[1]);
const sito = loc.length ? new URL(loc[0]).origin : '';
ok(new Set(loc).size === loc.length, 'sitemap: indirizzi ripetuti');
ok(loc.every((u) => new URL(u).origin === sito && u.startsWith('https://')), 'sitemap: indirizzi non https o di origini diverse');
const lingua = (p) => (/^\/en(\/|$)/.test(p) ? 'en' : 'it');
for (const l of LINGUE) {
  const n = loc.filter((u) => lingua(new URL(u).pathname) === l).length;
  ok(n === PAGINE, `sitemap: ${n} pagine in ${l}, attese ${PAGINE}`);
}

const pagine = new Map(), risorse = new Map(), rimandi = [];
const interno = (u) => u.origin === sito || u.origin === base.origin;
// d: indirizzo da cui il collegamento parte; risorsa = la pagina la carica da sola
function segna(valore, da, risorsa) {
  let u; try { u = new URL(valore, sito + da); } catch { return ok(false, `${da}: indirizzo rotto: ${valore}`); }
  if (interno(u)) { if (risorsa) risorse.set(u.pathname, da); else rimandi.push({ da, a: u.pathname + u.search, ancora: decodeURIComponent(u.hash.slice(1)) }); }
  else if (risorsa) ok(false, `${da}: risorsa esterna: ${valore}`);
  else ok(['https:', 'mailto:'].includes(u.protocol), `${da}: collegamento non https: ${valore}`);
}

for (const u of loc) {
  const p = new URL(u).pathname, r = await chiedi(p), h = r.testo;
  pagine.set(p, h);
  if (!ok(r.stato === 200, `${p}: risponde ${r.stato}`)) continue;
  intestazioni(r);
  ok(/^text\/html; charset=utf-8$/i.test(r.h['content-type'] || ''), `${p}: tipo ${r.h['content-type']}`);
  ok(/max-age=\d{1,4}\b/.test(r.h['cache-control'] || ''), `${p}: la pagina resta troppo in memoria: ${r.h['cache-control']}`);
  ok(!/\.html$/.test(p), `${p}: .html nell'indirizzo`);
  ok(etichette(h, 'html')[0]?.lang === lingua(p), `${p}: lang sbagliata`);
  ok(etichette(h, 'h1').length === 1, `${p}: ${etichette(h, 'h1').length} h1`);
  ok(/<title>[^<]+<\/title>/.test(h), `${p}: titolo assente`);
  ok(etichette(h, 'meta').some((m) => m.name === 'description' && m.content), `${p}: descrizione assente`);

  // bloccati dalla CSP: si vedrebbero solo nel browser
  // Cloudflare aggiunge al volo il suo script di verifica: la CSP lo blocca. Si tollera solo quello, e solo da Cloudflare.
  const script = [...h.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)].filter((m) => { const suo = !nostro && !m[1] && /^\(function\(\)\{function c\(\)\{.*__CF\$cv\$params.*\/cdn-cgi\/challenge-platform\/scripts\/jsd\/main\.js.*\}\)\(\);$/s.test(m[2]); if (suo) bordo.push(p); return !suo; });
  ok(!script.some((m) => m[2].trim() && !/type="application\/(ld\+)?json"/.test(m[1])), `${p}: script scritto nella pagina`);
  ok(!/<style\b/i.test(h), `${p}: stile scritto nella pagina`);
  const etich = h.replace(/<script[\s\S]*?<\/script>/gi, '').match(/<[a-z](?:"[^"]*"|'[^']*'|[^>"'])*>/gi) || [];
  ok(!etich.some((t) => 'style' in attributi(t)), `${p}: attributo style`);
  ok(!etich.some((t) => Object.keys(attributi(t)).some((a) => /^on[a-z]+$/.test(a))), `${p}: attributo on...`);

  for (const a of etichette(h, 'a')) if (a.href) segna(a.href, p, false);
  for (const t of ['script', 'img', 'source', 'audio', 'video', 'iframe', 'embed'])
    for (const a of etichette(h, t)) {
      if (a.src) segna(a.src, p, true);
      if (a.poster) segna(a.poster, p, true);
      for (const s of (a.srcset || '').split(',')) if (s.trim()) segna(s.trim().split(/\s+/)[0], p, true);
      if (t === 'img') ok('alt' in a, `${p}: immagine senza alt: ${a.src}`);
    }
  for (const a of etichette(h, 'link')) if (a.href) segna(a.href, p, !/\b(canonical|alternate|author|license)\b/.test(a.rel || ''));
  for (const a of etichette(h, 'meta')) if (/^(og|twitter):image$/.test(a.property || a.name || '')) {
    ok(/^https:/.test(a.content || ''), `${p}: immagine di anteprima non assoluta`); segna(a.content, p, true);
  }
}
ok(pagine.has('/') && pagine.has('/en/'), 'mancano / o /en/ nella sitemap');

// ---- lingue: canonica e hreflang reciproci
const alternative = new Map();
for (const [p, h] of pagine) {
  const link = etichette(h, 'link');
  ok(link.filter((l) => l.rel === 'canonical').map((l) => l.href).join() === sito + p, `${p}: canonica sbagliata`);
  alternative.set(p, Object.fromEntries(link.filter((l) => l.rel === 'alternate' && l.hreflang).map((l) => [l.hreflang, l.href])));
}
for (const [p, a] of alternative) {
  ok(a[lingua(p)] === sito + p, `${p}: hreflang ${lingua(p)} non punta a se stessa`);
  ok(a['x-default'], `${p}: hreflang x-default assente`);
  for (const l of LINGUE) {
    const q = a[l] && new URL(a[l]).pathname;
    if (!ok(q && alternative.has(q) && lingua(q) === l, `${p}: hreflang ${l} assente o fuori dalla sitemap`)) continue;
    ok(alternative.get(q)[lingua(p)] === sito + p, `${p}: ${q} non rimanda indietro`);
    ok(alternative.get(q)['x-default'] === a['x-default'], `${p}: x-default diverso da ${q}`);
  }
}

// ---- risorse, seguendo fogli di stile e moduli
for (const f of ['motore.wasm', 'motore.js', 'voce.js', 'pixel.js', 'prova.mid']) risorse.set('/motore/' + f, 'contratto');
// il programma in /app/: tutti i file di web/, uguali byte per byte (tranne la pagina, dove Cloudflare aggiunge il suo script)
const WEB = new URL('../web/', import.meta.url), programma = readdirSync(WEB).filter((f) => f !== 'index.html');
for (const f of ['', ...programma]) risorse.set('/app/' + f, 'programma');
risorse.set('/robots.txt', 'contratto'); risorse.set('/sitemap.xml', 'contratto');
const viste = new Map();
for (const [p, da] of risorse) { // la Map cresce mentre la si legge: voluto
  const r = await chiedi(p); viste.set(p, r);
  if (!ok(r.stato === 200, `${p} (da ${da}): risponde ${r.stato}`)) continue;
  intestazioni(r);
  const e = est(p);
  ok(TIPI[e] && (r.h['content-type'] || '').split(';')[0] === TIPI[e], `${p}: tipo ${r.h['content-type']}`);
  ok(r.corpo.length > 0, `${p}: vuota`);
  if (e === 'css') for (const m of r.testo.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/url\(\s*["']?([^"')]+)["']?\s*\)|@import\s+["']([^"']+)["']/g)) { const u = m[1] || m[2]; if (!u.startsWith('#')) segna(u, p, true); }
  if (e === 'js' || e === 'mjs') {
    for (const m of r.testo.matchAll(/(?:^|[;}\s])(?:import|export)\s*(?:[\w*{][^'"();]*\bfrom\s*)?["']([^"']+)["']|\bimport\(\s*["']([^"']+)["']\s*\)/g)) segna(m[1] || m[2], p, true);
    ok(!/(?:fetch|importScripts|addModule|WebSocket|EventSource|sendBeacon)\(\s*[`"'](?:https?:|wss?:)?\/\//.test(r.testo), `${p}: chiama un indirizzo esterno`);
    ok(!/document\.cookie\s*=[^=]/.test(r.testo), `${p}: usa i cookie`);
  }
}
for (const tipo of ['css', 'js', 'wasm', 'svg', 'webp', 'woff2', 'mid', 'mp4']) ok([...viste].some(([p, r]) => est(p) === tipo && r.stato === 200), `nessun file ${tipo} trovato nel sito`);

for (const f of programma.filter((f) => f !== 'sw.js')) ok(viste.get('/app/' + f)?.corpo.equals(readFileSync(new URL(f, WEB))), `/app/${f}: diverso da web/${f}`);
{
  const r = viste.get('/app/'), csp = r.h['content-security-policy'] || '';
  ok(/midi=\(\)/.test(r.h['permissions-policy'] || ''), '/app/: è una prova, le tastiere MIDI vanno vietate');
  const [, v] = r.testo.match(/<html data-demo="([^"]+)"/) || []; ok(v && v.split(' ').length === 2 && v.split(' ').every((x) => pagine.has(x)), '/app/: manca la versione di prova o il link per installare');
  ok(/<input hidden disabled [^>]*id="?file/.test(r.testo) && /<button hidden [^>]*id="?usb/.test(r.testo), '/app/: file e tastiera MIDI vanno spenti già nella pagina');
  ok(viste.get('/app/sw.js')?.testo.replace(/-prova-[0-9a-f]{6}'/, "'") === readFileSync(new URL('sw.js', WEB), 'utf8') && /-prova-/.test(viste.get('/app/sw.js').testo), '/app/sw.js: impronta della versione di prova assente');
  ok(/manifest-src 'self'/.test(csp) && /worker-src 'self'/.test(csp), '/app/: manifesto o uso senza rete vietati');
  ok(/noindex/.test(r.h['x-robots-tag'] || ''), '/app/: manca noindex');
  for (const f of programma) { const c = viste.get('/app/' + f)?.h['cache-control'] || ''; ok(/no-cache/.test(c) && !/max-age/.test(c), `/app/${f}: resta in memoria e si mescola alla versione dopo: ${c}`); }
}
for (const [p, h] of pagine) { ok(!/synth\./.test(h), `${p}: nomina ancora synth`); ok(h.includes('href="/app/"'), `${p}: manca il pulsante del programma`); }

// ---- collegamenti e ancore
const ancore = (h) => new Set([...h.matchAll(/\s(?:id|name)="([^"]+)"/g)].map((m) => m[1]));
const provati = new Map();
for (const { da, a, ancora } of rimandi) {
  if (!provati.has(a)) provati.set(a, await chiedi(a));
  const r = provati.get(a);
  if (ok(r.stato === 200, `${da}: collegamento morto o rimandato: ${a} (${r.stato})`) && ancora) ok(ancore(r.testo).has(ancora), `${da}: ancora assente: ${a}#${ancora}`);
}

// ---- 404, rimandi, metodi, percorsi chiusi
for (const p of ['/non-esiste-9f3', '/en/non-esiste-9f3', '/img/non-esiste.webp', '/motore/non-esiste.wasm', '/app/non-esiste.js', '/app/avvia.mjs', '/404', '/404.html', '/motore/', '/en/en/']) {
  let r = await chiedi(p);
  if (r.stato === 301 && p.endsWith('/')) r = await chiedi(r.h.location);
  ok(r.stato === 404, `${p}: risponde ${r.stato}, atteso 404`);
  intestazioni(r, p);
  ok(/<h1/i.test(r.testo) && !/nginx/i.test(r.testo), `${p}: pagina di errore non nostra`);
}
const interna = [...pagine.keys()].find((p) => p !== '/' && p !== '/en/') || '/';
for (const [p, a] of [['/en', '/en/'], ['/app', '/app/'], ['/app/index.html', '/app/'], ['/index.html', '/'], ['/en/index.html', '/en/'], [interna + '.html', interna], [interna + '/', interna]]) {
  const r = await chiedi(p);
  ok(r.stato === 301 && [a, base.origin + a].includes(r.h.location), `${p}: ${r.stato} ${r.h.location || ''}, atteso 301 ${a}`);
  intestazioni(r, p);
}
for (const method of ['POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS', 'TRACE', 'PROPFIND']) for (const p of ['/', interna, '/motore/motore.wasm']) {
  const r = await chiedi(p, { method, headers: { 'Content-Length': 0 } });
  ok(nostro ? r.stato === 405 : r.stato >= 400 && r.stato < 500, `${method} ${p}: risponde ${r.stato}`);
  if (nostro) { intestazioni(r, `${method} ${p}`); ok(r.h.allow === 'GET, HEAD', `${method} ${p}: Allow assente`); }
}
const testa = await chiedi('/', { method: 'HEAD' });
ok(testa.stato === 200 && testa.corpo.length === 0, `HEAD /: ${testa.stato}`); intestazioni(testa, 'HEAD /');
for (const p of ['/.git', '/.git/config', '/.env', '/en/.git/HEAD', '/..', '/../', '/../../etc/passwd', '/en/../../etc/passwd', '/%2e%2e/%2e%2e/etc/passwd', '/..%2f..%2fetc%2fpasswd',
  '/motore/..%5c..%5cetc', '/Dockerfile', '/docker-compose.yml', '/nginx.conf', '/genera.mjs', '/testi.mjs', '/%00', '/stile.css%00.html', '/index.html~']) {
  const r = await chiedi(p);
  ok([400, 403, 404].includes(r.stato) && !/root:|\[core\]|FROM nginx/.test(r.testo), `${p}: risponde ${r.stato}`);
  if (nostro) intestazioni(r);
}
if (nostro) { const r = await chiedi('/' + 'a'.repeat(9000)); ok(r.stato === 414, `indirizzo lunghissimo: ${r.stato}`); intestazioni(r, 'indirizzo lunghissimo'); }

// ---- compressione e controllo della copia
for (const p of ['/', '/stile.css', '/motore/motore.wasm']) {
  const r = await chiedi(p, { headers: { 'Accept-Encoding': 'gzip', Via: '1.1 collaudo' } });
  let intero; try { intero = gunzipSync(r.corpo).length; } catch { intero = 0; }
  ok(r.h['content-encoding'] === 'gzip' && intero > r.corpo.length && /accept-encoding/i.test(r.h.vary || ''), `${p}: non compressa`);
}
{
  const r = await chiedi('/stile.css'), etag = r.h.etag;
  ok(etag, '/stile.css: ETag assente');
  const s = await chiedi('/stile.css', { headers: { 'If-None-Match': etag || '"x"' } });
  ok(s.stato === 304 && s.corpo.length === 0, `/stile.css non cambiato: ${s.stato}, atteso 304`); intestazioni(s, '/stile.css 304');
}

if (bordo.length) console.log(`nota: Cloudflare aggiunge il suo script a ${bordo.length} pagine; la CSP lo blocca. Per toglierlo: JavaScript Detections nel suo pannello`);
for (const m of mali) console.log('NO  ' + m);
console.log(`${base.origin}: ${pagine.size} pagine, ${viste.size} risorse, ${provati.size} collegamenti; ${bene} controlli a posto, ${mali.length} falliti`);
process.exitCode = mali.length ? 1 : 0;
