// Per usare la pagina anche senza rete. Ogni versione ha la sua cassa, riempita per intero: mai file di due versioni insieme.
// VERSIONE è l'impronta dei file di questa cartella: la scrive `node prove/versione.mjs`.
const VERSIONE = '63e62a657a9bd24c-prova-a29e1b', CASSA = 'midi-player-' + VERSIONE;
const FILE = ['./', 'stile.css', 'pagina.js', 'motore.js', 'motore.wasm', 'voce.js', 'pixel.js', 'registra.js', 'dita.js', 'progressi.js', 'gioco.js', 'suoni.js', 'spartito.js', 'lingua.js', 'manifesto.webmanifest', 'icona.svg', 'icona-192.png', 'icona-512.png', 'icona-piena.png', 'prova.mid', 'prova.vgm', 'prova.gbs', 'prova.nsf', 'prova-nes.vgm', 'prova-sms.vgm', 'prova-md.vgm'];
const riempi = () => caches.open(CASSA).then(c => c.addAll(FILE.map(f => new Request(f, { cache: 'reload' })))).catch(async x => { await caches.delete(CASSA); throw x; });
// Una cassa svuotata mentre un'altra scheda era aperta si riempie di nuovo, ma solo se il sito ha ancora questa versione.
const rimetti = async () => { if (await caches.has(CASSA) && (await (await caches.open(CASSA)).keys()).length >= FILE.length) return; const r = await fetch('sw.js', { cache: 'no-store' }); if (r.ok && (await r.text()).includes(`'${VERSIONE}'`)) await riempi(); };
addEventListener('message', e => { if (e.data === 'riempi') e.waitUntil(rimetti().catch(() => {})); });
addEventListener('install', e => e.waitUntil(fetch('sw.js?accesso', { cache: 'no-store' }).then(r => r.status === 401 ? skipWaiting() : riempi())));
// Senza la sua cassa è qui solo perché il server chiede la password e chi guarda non è entrato: svuota tutto e si toglie.
addEventListener('activate', e => e.waitUntil(caches.keys().then(async k => k.includes(CASSA) ? k : (await Promise.all(k.filter(n => n.startsWith('midi-player')).map(n => caches.delete(n))), await clients.claim(), await registration.unregister(), [])).then(k => Promise.all(k.filter(n => n.startsWith('midi-player') && n !== CASSA).map(n => caches.delete(n)))).then(() => clients.claim())));
addEventListener('message', e => { if (e.data === 'adesso') e.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then(l => { if (l.length < 2) return skipWaiting(); })); }); // un'altra scheda aperta tiene la sua versione
addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(caches.match(u.pathname.replace(/index\.html$/, ''), { cacheName: CASSA }).then(r => r ?? (u.search === '?accesso' ? fetch(e.request).catch(() => new Response(null, { status: 204 })) : fetch(e.request)))); // senza rete la domanda sull'accesso resta senza risposta, e va bene così
});
