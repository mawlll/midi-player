// Per usare la pagina anche senza rete. Ogni versione ha la sua cassa, riempita per intero: mai file di due versioni insieme.
// VERSIONE è l'impronta dei file di questa cartella: la scrive `node prove/versione.mjs`.
const VERSIONE = '3c722177e2b2e04a', CASSA = 'midi-player-' + VERSIONE;
const FILE = ['./', 'stile.css', 'pagina.js', 'motore.js', 'motore.wasm', 'voce.js', 'pixel.js', 'registra.js', 'dita.js', 'progressi.js', 'spartito.js', 'lingua.js', 'manifesto.webmanifest', 'icona.svg', 'icona-192.png', 'icona-512.png', 'icona-piena.png', 'prova.mid', 'prova.vgm', 'prova.gbs', 'prova.nsf', 'prova-nes.vgm', 'prova-sms.vgm', 'prova-md.vgm'];
addEventListener('install', e => e.waitUntil(caches.open(CASSA).then(c => c.addAll(FILE.map(f => new Request(f, { cache: 'reload' })))).catch(async x => { await caches.delete(CASSA); throw x; })));
addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('midi-player') && n !== CASSA).map(n => caches.delete(n)))).then(() => clients.claim())));
addEventListener('message', e => { if (e.data === 'adesso') e.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then(l => { if (l.length < 2) return skipWaiting(); })); }); // un'altra scheda aperta tiene la sua versione
addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(caches.open(CASSA).then(async c => await c.match(u.pathname.replace(/index\.html$/, '')) ?? fetch(e.request)));
});
