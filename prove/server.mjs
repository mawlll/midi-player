// Comportamento del server: node prove/server.mjs [indirizzo]
const U = process.argv[2] || 'http://127.0.0.1:8097'; let rossi = 0; const vero = (c, m) => { console.log(c ? 'ok   ' : 'ROSSO', m); if (!c) rossi++; };
const H = ['strict-transport-security', 'content-security-policy', 'x-content-type-options', 'referrer-policy', 'permissions-policy'];
const ip = n => ({ 'cf-connecting-ip': '203.0.113.' + n }), casa = U.includes('127.0.0.1');
const get = (p, o = {}) => fetch(U + p, { redirect: 'manual', ...o, headers: { ...(casa ? ip(9) : {}), ...o.headers } });
for (const [p, s] of [['/', 200], ['/pagina.js', 200], ['/motore.wasm', 200], ['/robots.txt', 200], ['/niente', 404], ['/.env', 404], ['/..%2favvia.mjs', 404], ['/%2e%2e/avvia.mjs', 404], ['/avvia.mjs', 404], ['/prove/', 404], ['/favicon.ico', 302]]) { const r = await get(p); const cf = !casa && s === 404 && r.status === 400; /* rifiutato da Cloudflare, qui non arriva */ vero(cf || r.status === s && H.every(h => r.headers.get(h)), `${p}: ${r.status}, 5 header`); await r.arrayBuffer(); }
{ const r = await get('/', { method: 'POST', body: 'x'.repeat(1000) }); vero(r.status === 405, 'POST: ' + r.status); }
{ const a = await get('/motore.wasm'), e = a.headers.get('etag'); await a.arrayBuffer(); const b = await get('/motore.wasm', { headers: { 'if-none-match': e } }); vero(b.status === 304, 'file già scaricato: ' + b.status); }
if (casa) { let n = 0; for (let i = 0; i < 260; i++) { const r = await get('/robots.txt', { headers: ip(77) }); await r.text(); if (r.status === 429) n++; } vero(n >= 19, `260 richieste in fila: ${n} rifiutate`); vero((await get('/robots.txt', { headers: ip(78) })).status === 200, 'altri indirizzi non toccati'); }
console.log(rossi ? `FALLITI ${rossi}` : 'TUTTO VERDE'); process.exitCode = rossi ? 1 : 0;
