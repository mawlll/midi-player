// Serve la pagina: node avvia.mjs, poi http://127.0.0.1:8097 (PORTA e INDIRIZZO si cambiano dall'ambiente).
// Da internet si arriva solo attraverso il tunnel. Il server non riceve né conserva brani: restano nel browser.
import { createServer } from 'node:http';
import { readFile, readdir } from 'node:fs/promises';
import { appendFileSync, statSync, renameSync, mkdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname } from 'node:path';
import { gzipSync } from 'node:zlib';
import { isIP } from 'node:net';
import { fileURLToPath } from 'node:url';
import { accesso, diCasa, segnoVia } from './accesso.mjs';
const PORTA = +(process.env.PORTA || 8097), INDIRIZZO = process.env.INDIRIZZO || '127.0.0.1', LOG = process.env.SICUREZZA_LOG || '';
const TETTO = +(process.env.TETTO || 240), FUORI = 30; // richieste al minuto per indirizzo; da internet, senza accesso, molte meno
// L'indirizzo scritto da Cloudflare vale solo se davanti c'è davvero Cloudflare: chiunque altro può inventarlo.
const CLOUDFLARE = process.env.DIETRO === 'cloudflare'; if (!['', 'cloudflare'].includes(process.env.DIETRO ?? '')) { console.error('DIETRO può valere solo cloudflare'); process.exit(1); }
if (!['', 'si', 'no'].includes(process.env.ACCESSO ?? '')) { console.error('ACCESSO può valere solo si (di base) o no'); process.exit(1); }
const radice = new URL('./web/', import.meta.url);
const tipi = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', css: 'text/css; charset=utf-8', wasm: 'application/wasm', mid: 'audio/midi', vgm: 'application/octet-stream', gbs: 'application/octet-stream', nsf: 'application/octet-stream', svg: 'image/svg+xml', png: 'image/png', webmanifest: 'application/manifest+json', txt: 'text/plain; charset=utf-8' };
const h = { 'Strict-Transport-Security': 'max-age=31536000', 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'same-origin', 'Permissions-Policy': 'midi=(self), camera=(), microphone=(), geolocation=()',
  'Cross-Origin-Opener-Policy': 'same-origin', 'Cross-Origin-Resource-Policy': 'same-origin', 'X-Robots-Tag': 'noindex, nofollow',
  'Content-Security-Policy': "default-src 'none'; script-src 'self' 'wasm-unsafe-eval'; style-src 'self'; connect-src 'self'; img-src 'self' data:; manifest-src 'self'; worker-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'" };
// L'elenco dei file si legge una volta: nessun percorso chiesto da fuori arriva mai al disco.
const noti = new Set((await readdir(radice)).filter(n => /^[a-z0-9_-]+\.[a-z]+$/.test(n) && tipi[n.split('.').pop()]));
noti.add('robots.txt');
const memoria = new Map();
async function prendi(nome) {
  const b = nome === 'robots.txt' ? Buffer.from('User-agent: *\nDisallow: /\n') : await readFile(new URL(nome, radice)), etag = '"' + createHash('sha256').update(b).digest('base64url').slice(0, 22) + '"';
  const c = memoria.get(nome); if (c?.etag === etag) return c;
  const n = { b, etag, z: b.length > 1000 ? gzipSync(b, { level: 9 }) : null }; memoria.set(nome, n); return n;
}
const pulito = s => String(s ?? '').replace(/[^\x20-\x7e]/g, '?').slice(0, 160);
function segna(ip, tipo, q) {
  if (!LOG) return;
  try { mkdirSync(dirname(LOG), { recursive: true }); try { if (statSync(LOG).size > 5e6) renameSync(LOG, LOG + '.1'); } catch {}
    appendFileSync(LOG, 'SICUREZZA ' + JSON.stringify({ t: new Date().toISOString(), tipo, ip: pulito(ip), dove: pulito(q.method + ' ' + q.url), ua: pulito(q.headers['user-agent']) }) + '\n'); } catch (x) { console.error('registro non scritto:', x.code); }
}
const DATI = process.env.DATI || fileURLToPath(new URL('./dati', import.meta.url));
let porta = null; if (process.env.ACCESSO !== 'no') try { porta = accesso({ file: DATI + '/accesso.json', h, segna }); } catch (x) { console.error(x.message); process.exit(1); }
const visti = new Map();
setInterval(() => visti.clear(), 60000).unref();
const srv = createServer({ maxHeaderSize: 8192 }, async (q, r) => {
  const cf = CLOUDFLARE && q.headers['cf-connecting-ip'], ip = cf && isIP(cf) ? cf : q.socket.remoteAddress || '', v = visti.get(ip) ?? { n: 0, sonde: 0, fuori: 0 }; v.n++;
  if (visti.size < 20000) visti.set(ip, v);
  const no = (c, t, extra) => r.writeHead(c, { ...h, 'Cache-Control': 'no-store', 'Content-Type': 'text/plain; charset=utf-8', ...extra }).end(q.method === 'HEAD' ? undefined : t);
  if (v.n > TETTO) { if (v.n === TETTO + 1) segna(ip, 'troppe_richieste', q); return no(429, 'troppe richieste', { 'Retry-After': '60' }); }
  if (porta) {
    if (!porta.libero(q) && !porta.dentro(q) && !diCasa(q) && ++v.fuori > FUORI) { if (v.fuori === FUORI + 1) segna(ip, 'troppe_richieste', q); return porta.troppe(q, r); }
    try { if (await porta.guardia(q, r, ip)) return; } catch (x) { console.error('accesso:', x.code || x.name); return r.headersSent ? r.destroy() : no(500, 'errore'); }
  }
  else if (/(^|; )midi_player_accesso=/.test(q.headers.cookie || '')) r.setHeader('Set-Cookie', segnoVia); // prima c'era la password, adesso no
  if (q.method !== 'GET' && q.method !== 'HEAD') { if (v.sonde++ < 5) segna(ip, 'metodo', q); return no(405, 'metodo non ammesso', { Allow: 'GET, HEAD' }); }
  const nome = q.url.split('?')[0].slice(1) || 'index.html';
  if (nome === 'favicon.ico') return no(302, '', { Location: '/icona.svg' });
  if (!noti.has(nome)) { if (v.sonde++ < 5) segna(ip, 'sonda', q); return no(404, 'non trovato'); }
  try {
    const f = await prendi(nome), t = { ...h, 'Content-Type': tipi[nome.split('.').pop()], 'Cache-Control': porta ? 'private, no-cache' : 'no-cache', ETag: f.etag, Vary: 'Accept-Encoding' };
    if (q.headers['if-none-match']?.includes(f.etag)) return r.writeHead(304, t).end();
    const z = f.z && /\bgzip\b/.test(q.headers['accept-encoding'] || ''), b = z ? f.z : f.b;
    r.writeHead(200, { ...t, ...(z && { 'Content-Encoding': 'gzip' }), 'Content-Length': b.length }).end(q.method === 'HEAD' ? undefined : b);
  } catch { no(500, 'errore'); }
});
srv.requestTimeout = 15000; srv.headersTimeout = 10000;
srv.on('error', x => { console.error(x.code === 'EADDRINUSE' ? `porta ${PORTA} già usata` : x.message); process.exit(1); });
srv.listen(PORTA, INDIRIZZO, () => console.log(`http://127.0.0.1:${PORTA}` + (!porta ? ' (senza password)' : porta.primo() ? ' (primo avvio: utente admin, password changeme, da cambiare subito)' : '')));
for (const s of ['SIGTERM', 'SIGINT']) process.on(s, () => { srv.close(); srv.closeAllConnections(); });
