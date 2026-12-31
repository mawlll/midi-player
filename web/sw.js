// Per usare la pagina anche senza rete: ogni file si chiede prima al server, la copia serve solo se non risponde.
const CASSA = 'midi-player';
const FILE = ['./', 'stile.css', 'pagina.js', 'motore.js', 'motore.wasm', 'voce.js', 'pixel.js', 'registra.js', 'dita.js', 'progressi.js', 'spartito.js', 'lingua.js', 'manifesto.webmanifest', 'icona.svg', 'icona-192.png', 'icona-512.png', 'prova.mid', 'prova.vgm', 'prova.gbs', 'prova.nsf', 'prova-nes.vgm', 'prova-sms.vgm', 'prova-md.vgm'];
addEventListener('install', e => { skipWaiting(); e.waitUntil(caches.open(CASSA).then(c => Promise.all(FILE.map(f => c.add(new Request(f, { cache: 'no-cache' })))))); });
addEventListener('activate', e => e.waitUntil(clients.claim()));
addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith((async () => {
    const c = await caches.open(CASSA), chiave = u.pathname;
    try { const r = await fetch(e.request); if (r.ok && r.status === 200) e.waitUntil(c.put(chiave, r.clone())); return r; }
    catch (x) { const r = await c.match(chiave); if (r) return r; throw x; }
  })());
});
