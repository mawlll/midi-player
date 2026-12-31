// Accesso con utente e password. Al primo avvio valgono admin e changeme, solo dal computer dove gira il programma, e solo per scegliere la password vera.
// Nel file resta l'impronta scrypt, mai la password. Password dimenticata: cancellare il file e riavviare. ACCESSO=no toglie il blocco.
import { createHash, createHmac, randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { mkdirSync, readFileSync, renameSync, statSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { isIP } from 'node:net';
const UTENTE = 'admin', PRIMA = 'changeme', MINIMO = 12, MASSIMO = 200, COOKIE = 'midi_player', SEGNO = 'midi_player_accesso';
const GIORNO = 86400e3, DURATA = 30 * GIORNO, FINESTRA = 15 * 60e3, BLOCCO = 30 * 60e3, ERRORI = 10, CORPO = 4096;
const TESTI = {
  it: { lingua: 'it', entra: 'Entra', utente: 'Utente', password: 'Password', primo: 'Primo avvio: utente admin, password changeme. Subito dopo scegli la tua.', sbagliata: 'Utente o password non corretti.', troppi: 'Troppi tentativi. Riprova più tardi.', altrove: 'Richiesta arrivata da un altro indirizzo. Se c’è un proxy davanti, deve passare l’intestazione Host originale.',
    scegli: 'Scegli la password', perche: `Almeno ${MINIMO} caratteri. Quella di partenza smette di valere.`, attuale: 'Password attuale', nuova: 'Password nuova', ripeti: 'Ripeti la password nuova', salva: 'Salva', torna: 'Torna al programma', cambia: 'Cambia la password', esceAltri: `Almeno ${MINIMO} caratteri. Gli altri dispositivi collegati dovranno rientrare.`,
    corta: `Servono da ${MINIMO} a ${MASSIMO} caratteri.`, facile: 'Questa password è troppo facile da indovinare.', diverse: 'Le due password nuove non sono uguali.', uguale: 'È uguale a quella attuale.', attualeNo: 'La password attuale non è corretta.', disco: 'Password non salvata: il programma non riesce a scrivere nella sua cartella dei dati.',
    chiuso: 'Programma non ancora pronto', chiusoPerche: 'Prima va scelta la password, dal computer dove gira il programma o dalla sua rete di casa, scrivendo l’indirizzo in numeri: per esempio http://192.168.1.20:8097.' },
  en: { lingua: 'en', entra: 'Sign in', utente: 'User', password: 'Password', primo: 'First start: user admin, password changeme. You choose your own right after.', sbagliata: 'Wrong user or password.', troppi: 'Too many attempts. Try again later.', altrove: 'The request came from another address. If there is a proxy in front, it must pass on the original Host header.',
    scegli: 'Choose the password', perche: `At least ${MINIMO} characters. The starting one stops working.`, attuale: 'Current password', nuova: 'New password', ripeti: 'Repeat the new password', salva: 'Save', torna: 'Back to the program', cambia: 'Change the password', esceAltri: `At least ${MINIMO} characters. Other signed-in devices will have to sign in again.`,
    corta: `Use ${MINIMO} to ${MASSIMO} characters.`, facile: 'This password is too easy to guess.', diverse: 'The two new passwords do not match.', uguale: 'It is the same as the current one.', attualeNo: 'The current password is not correct.', disco: 'Password not saved: the program cannot write to its data folder.',
    chiuso: 'Program not ready yet', chiusoPerche: 'The password must be chosen first, from the computer running the program or from its home network, with the address in numbers: for example http://192.168.1.20:8097.' },
};
const STILE = 'html{color-scheme:dark}*{box-sizing:border-box}body{margin:0;min-height:100vh;min-height:100dvh;display:grid;place-items:center;padding:24px;background:#000;color:#e9edf2;font:16px/1.5 system-ui,sans-serif}main{width:100%;max-width:340px}h1{font:700 22px/1.2 ui-monospace,Consolas,monospace;margin:0 0 4px}h2{font-size:16px;font-weight:500;margin:0 0 20px;color:#a9b5c3}p{margin:0 0 20px;color:#a9b5c3}.male{color:#ffb4a8}label{display:block;margin:0 0 16px}input{display:block;width:100%;margin-top:4px;min-height:44px;padding:0 12px;font:inherit;color:#fff;background:#151b22;border:1px solid #6b7d94;border-radius:4px}button{width:100%;min-height:44px;font:inherit;color:#fff;background:#1f6fd6;border:1px solid #1f6fd6;border-radius:4px;cursor:pointer}a{display:block;margin-top:16px;color:#9cc4ff}:focus-visible{outline:2px solid #ffd34d;outline-offset:2px}';
const CSP = `default-src 'none'; img-src 'self'; style-src 'sha256-${createHash('sha256').update(STILE).digest('base64')}'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'`;
// Chiesti anche senza accesso, e a volte dai browser senza cookie: controllo di salute, nome e icona, copia per l'uso senza rete. `sw.js?accesso` invece risponde solo a chi è dentro.
const LIBERI = new Set(['/robots.txt', '/manifesto.webmanifest', '/icona.svg', '/icona-192.png', '/icona-512.png', '/icona-piena.png', '/favicon.ico', '/sw.js']);
export const segnoVia = `${SEGNO}=; Path=/; SameSite=Lax; Max-Age=0`;
const impronta = (p, sale) => new Promise((f, g) => scrypt(p.normalize('NFKC'), sale, 32, { N: 32768, r: 8, p: 1, maxmem: 64 << 20 }, (x, k) => x ? g(x) : f(k)));
const uguali = (a, b) => timingSafeEqual(createHash('sha256').update(a).digest(), createHash('sha256').update(b).digest());
// Indirizzo di casa: il nome chiesto e chi chiama sono di questo computer o della sua rete, e nessun intermediario ha lasciato traccia.
const DAVANTI = ['cf-connecting-ip', 'cf-ray', 'cdn-loop', 'forwarded', 'via', 'x-forwarded-for', 'x-forwarded-host', 'x-forwarded-proto', 'x-real-ip', 'x-forwarded-server', 'true-client-ip'];
const interno = a => { a = a.replace(/^::ffff:/i, ''); return isIP(a) === 4 ? /^(127|10|192\.168|172\.(1[6-9]|2\d|3[01])|169\.254)\./.test(a) : isIP(a) === 6 && (a === '::1' || /^(f[cd]|fe[89ab])/i.test(a)); };
export function diCasa(q) {
  if (DAVANTI.some(n => q.headers[n] !== undefined)) return false;
  const m = /^(?:\[([0-9a-f:.]+)\]|([^:\[\]]+))(?::\d+)?$/i.exec(q.headers.host || ''), nome = m?.[1] || m?.[2] || '';
  return (nome.toLowerCase() === 'localhost' || interno(nome)) && interno(q.socket.remoteAddress || '');
}
// Una rete IPv6 di casa ha miliardi di indirizzi: si conta il prefisso /64.
export function chi(ip) { ip = String(ip).replace(/^::ffff:(?=\d+\.)/i, ''); if (isIP(ip) !== 6) return ip; const [a, b] = ip.split('::'), s = a ? a.split(':') : [], c = b ? b.split(':') : []; if (b !== undefined) while (s.length + c.length < 8) s.push('0'); return [...s, ...c].slice(0, 4).map(x => parseInt(x, 16).toString(16)).join(':') + '::/64'; }

const rete = k => k.endsWith('::/64') ? k.split(':').slice(0, 3).join(':') + '::/48' : '';

export function accesso({ file, h, segna, memoria = 20000, adesso = Date.now }) {
  let dati = null, visto = '';
  // Il file si rilegge se è cambiato: due copie accese sulla stessa cartella devono avere la stessa password. Se manca o è rovinato resta quella nota.
  const segno = () => { try { const s = statSync(file, { bigint: true }); return `${s.mtimeNs}.${s.size}.${s.ino}`; } catch { return ''; } };
  const leggi = () => { const s = segno(), d = JSON.parse(readFileSync(file, 'utf8')); for (const [k, n] of [['sale', 16], ['impronta', 32], ['chiave', 32]]) if (typeof d[k] !== 'string' || Buffer.from(d[k], 'base64url').length !== n) throw new Error('campo ' + k); visto = s; dati = { ...d, uscite: d.uscite && typeof d.uscite === 'object' ? d.uscite : {} }; };
  try { leggi(); }
  catch (x) { if (x.code !== 'ENOENT') throw new Error(`accesso: ${file} non leggibile (${x.code || x.message}). Per ripartire da admin e changeme va cancellato.`); }
  const rileggi = () => { const s = segno(); if (!s || s === visto) return; try { leggi(); chiave = Buffer.from(dati.chiave, 'base64url'); } catch (x) { visto = s; console.error('accesso: file non riletto:', x.code || x.message); } };
  let chiave = dati ? Buffer.from(dati.chiave, 'base64url') : randomBytes(32), inCoda = 0, coda = Promise.resolve(), cambio = false;
  const scrivi = d => { mkdirSync(dirname(file), { recursive: true }); writeFileSync(file + '.nuovo', JSON.stringify(d) + '\n', { mode: 0o600 }); renameSync(file + '.nuovo', file); visto = segno(); };
  // Un calcolo per volta: tante richieste insieme non riempiono la memoria.
  const calcola = (p, sale, posti = 8) => { if (inCoda >= posti) return Promise.reject(Object.assign(new Error('coda piena'), { coda: true })); inCoda++; const r = coda.then(() => impronta(p, sale)); coda = r.catch(() => {}).then(() => { inCoda--; }); return r; };
  const giusta = async (q, u, p) => { const k = await calcola(p, dati ? Buffer.from(dati.sale, 'base64url') : Buffer.alloc(16), diCasa(q) ? 12 : 8), a = uguali(u, UTENTE); return (dati ? timingSafeEqual(k, Buffer.from(dati.impronta, 'base64url')) : uguali(p, PRIMA)) && a; };
  // Tentativi sbagliati per indirizzo; in IPv6 anche per la rete /48 che lo contiene, con un tetto più alto.
  const colpe = new Map(), chiavi = k => [[k, ERRORI], ...(rete(k) ? [[rete(k), ERRORI * 5]] : [])];
  setInterval(() => { const t = adesso(); for (const [k, c] of colpe) if (c.fino < t && c.da + FINESTRA < t) colpe.delete(k); }, 60000).unref();
  const bloccato = k => chiavi(k).some(([x]) => colpe.get(x)?.fino > adesso());
  // A tabella piena esce la voce più vecchia, meglio se non bloccata: nessuno resta fuori perché altri l'hanno riempita.
  function posto() { if (colpe.size < memoria) return; const t = adesso(); let via, n = 0; for (const [k, c] of colpe) { via ??= k; if (c.fino <= t) { via = k; break; } if (++n > 200) break; } colpe.delete(via); }
  // Il tentativo si conta prima del calcolo, così richieste contemporanee non passano il tetto. Se era giusto, o se non è stato nemmeno guardato, si restituisce.
  function prova(k, q, ip) { const t = adesso(); for (const [x, tetto] of chiavi(k)) { let c = colpe.get(x); if (!c || c.da + FINESTRA < t) { colpe.delete(x); posto(); colpe.set(x, c = { n: 0, da: t, fino: 0 }); } if (++c.n >= tetto) { if (!c.fino) segna(ip, 'accesso_bloccato', q); c.fino = t + BLOCCO; } } }
  const rendi = k => { for (const [x, tetto] of chiavi(k)) { const c = colpe.get(x); if (c && --c.n < tetto) c.fino = 0; if (c && c.n <= 0) colpe.delete(x); } };
  const firma = s => createHmac('sha256', chiave).update(s).digest('base64url');
  const gettone = (tipo, id, ora) => { const s = `${tipo}.${id}.${ora.toString(36)}`; return s + '.' + firma(s); };
  function sessione(q) {
    for (const x of (q.headers.cookie || '').split(';')) {
      const [n, v] = x.trim().split('='); if (n !== COOKIE || !v) continue;
      const m = /^(([pc])\.([A-Za-z0-9_-]{22})\.([0-9a-z]{1,10}))\.([A-Za-z0-9_-]{43})$/.exec(v); if (!m || !uguali(m[5], firma(m[1]))) continue;
      const ora = parseInt(m[4], 36), eta = adesso() - ora; if (eta < -60000 || eta > (m[2] === 'c' ? 15 * 60e3 : DURATA) || dati?.uscite[m[3]]) continue;
      return { tipo: m[2], id: m[3], eta };
    }
    return null;
  }
  const sicuro = q => q.headers['x-forwarded-proto'] === 'https' || /"https"/.test(q.headers['cf-visitor'] || '') ? '; Secure' : '';
  const biscotti = (q, tipo, id) => [`${COOKIE}=${gettone(tipo, id, adesso())}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${tipo === 'c' ? 900 : DURATA / 1000}${sicuro(q)}`, `${SEGNO}=1; Path=/; SameSite=Lax; Max-Age=${DURATA / 1000}${sicuro(q)}`];
  const spegni = q => [COOKIE, SEGNO].map(n => `${n}=; Path=/; SameSite=Lax; Max-Age=0${sicuro(q)}`);
  const lingua = q => TESTI[/^it\b/i.test(q.headers['accept-language'] || '') ? 'it' : 'en'];
  const campo = (nome, testo, tipo, auto, altro = '') => `<label>${testo}<input name="${nome}" type="${tipo}" autocomplete="${auto}" maxlength="${MASSIMO}" required${altro}></label>`;
  function pagina(q, r, stato, dentro, extra = {}) {
    const t = lingua(q), b = Buffer.from(`<!doctype html>\n<html lang="${t.lingua}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="application-name" content="MIDI Player"><meta name="theme-color" content="#000"><title>MIDI Player</title><link rel="icon" href="/icona.svg"><style>${STILE}</style></head>\n<body><main><h1>MIDI Player</h1>\n${dentro(t)}\n</main></body></html>\n`);
    r.writeHead(stato, { ...h, 'Content-Security-Policy': CSP, 'Cache-Control': 'no-store', Vary: 'Accept-Language', 'Content-Type': 'text/html; charset=utf-8', 'Content-Length': b.length, ...extra }).end(q.method === 'HEAD' ? undefined : b);
  }
  const male = (t, x) => x ? `<p class="male" role="alert">${t[x]}</p>` : '';
  const login = (q, r, errore, stato = 401, extra) => pagina(q, r, stato, t => dati || diCasa(q)
    ? `<h2>${t.entra}</h2>${male(t, errore)}${dati ? '' : `<p>${t.primo}</p>`}<form method="post" action="/entra">${campo('utente', t.utente, 'text', 'username', ' autocapitalize="none" spellcheck="false"')}${campo('password', t.password, 'password', 'current-password')}<button>${t.entra}</button></form>`
    : `<h2>${t.chiuso}</h2><p>${t.chiusoPerche}</p>`, extra);
  const scelta = (q, r, s, errore, stato = 200) => pagina(q, r, stato, t => { const c = s.tipo === 'c', nuova = ` minlength="${MINIMO}"`;
    return `<h2>${c ? t.scegli : t.cambia}</h2>${male(t, errore)}<p>${c ? t.perche : t.esceAltri}</p><form method="post" action="/password"><input type="text" name="utente" value="${UTENTE}" autocomplete="username" hidden>${c ? '' : campo('attuale', t.attuale, 'password', 'current-password')}${campo('nuova', t.nuova, 'password', 'new-password', nuova)}${campo('ripeti', t.ripeti, 'password', 'new-password', nuova)}<button>${t.salva}</button></form>${c ? '' : `<a href="/">${t.torna}</a>`}`; });
  const vai = (q, r, dove, cookie) => r.writeHead(303, { ...h, 'Cache-Control': 'no-store', Location: dove, ...(cookie && { 'Set-Cookie': cookie }) }).end();
  // Una richiesta di modifica deve partire da questa stessa pagina. Un intermediario può togliere la porta da Host: allora conta il solo nome.
  function estranea(q) { const s = q.headers['sec-fetch-site']; if (s) return s !== 'same-origin'; const o = q.headers.origin; if (o === undefined) return false; try { const u = new URL(o), h = q.headers['x-forwarded-host'] || q.headers.host || ''; return (/:\d+$/.test(h) ? u.host : u.hostname) !== h; } catch { return true; } }
  const corpo = q => new Promise(f => { const p = []; let n = 0; q.on('data', d => { n += d.length; if (n <= CORPO) p.push(d); else { q.pause(); f(null); } }); q.on('end', () => f(new URLSearchParams(Buffer.concat(p).toString('utf8')))); q.on('error', () => f(null)); q.on('close', () => f(null)); });

  // Vero se la risposta è già partita; altrimenti chi chiama ha un accesso valido e il server va avanti.
  async function guardia(q, r, ip) {
    rileggi(); const via = q.url.split('?')[0], s = sessione(q), k = chi(ip);
    if (q.method === 'POST' && ['/entra', '/password', '/esci'].includes(via)) {
      if (estranea(q)) { segna(ip, 'origine_estranea', q); login(q, r, 'altrove', 403); return true; }
      if (via !== '/entra' && !s) { login(q, r); return true; }
      if (via === '/esci') { if (dati) { const t = adesso(), u = Object.fromEntries(Object.entries(dati.uscite).filter(([, f]) => f > t)); u[s.id] = t + DURATA; dati.uscite = u; try { scrivi(dati); } catch (x) { console.error('accesso: uscita non scritta:', x.code); } } vai(q, r, '/', spegni(q)); return true; }
      const c = await corpo(q); if (!c) { login(q, r, null, 413, { Connection: 'close' }); return true; }
      const v = n => { const x = c.get(n) ?? ''; return x.length > MASSIMO ? '' : x; };
      try { if (via === '/entra') await entra(q, r, ip, k, v); else await cambia(q, r, ip, k, s, v); }
      catch (x) { if (!x.coda) throw x; rendi(k); login(q, r, 'troppi', 429, { 'Retry-After': '10' }); }
      return true;
    }
    if (LIBERI.has(q.url) && (q.method === 'GET' || q.method === 'HEAD')) return false;
    if (!s) { login(q, r); return true; }
    if (s.tipo === 'c') { scelta(q, r, s, null, via === '/password' ? 200 : 401); return true; } // 401: anche la copia per l'uso senza rete deve sapere che non si è ancora dentro
    if (via === '/password' && (q.method === 'GET' || q.method === 'HEAD')) { scelta(q, r, s); return true; }
    if (s.eta > GIORNO || !(q.headers.cookie || '').includes(SEGNO + '=1')) r.setHeader('Set-Cookie', biscotti(q, 'p', s.id)); // chi lo usa resta dentro
    return false;
  }
  async function entra(q, r, ip, k, v) {
    if (!dati && !diCasa(q)) return login(q, r);
    if (bloccato(k)) return login(q, r, 'troppi', 429, { 'Retry-After': '1800' });
    prova(k, q, ip);
    if (!await giusta(q, v('utente').trim(), v('password'))) { segna(ip, 'accesso_fallito', q); return login(q, r, 'sbagliata'); }
    rendi(k); colpe.delete(k); vai(q, r, dati ? '/' : '/password', biscotti(q, dati ? 'p' : 'c', randomBytes(16).toString('base64url')));
  }
  async function cambia(q, r, ip, k, s, v) {
    if (s.tipo === 'c' && (dati || !diCasa(q))) return login(q, r);
    const n = v('nuova'), basso = n.toLowerCase();
    if (s.tipo === 'p') { if (bloccato(k)) return scelta(q, r, s, 'troppi', 429); prova(k, q, ip); if (!await giusta(q, UTENTE, v('attuale'))) { segna(ip, 'accesso_fallito', q); return scelta(q, r, s, 'attualeNo', 400); } rendi(k); colpe.delete(k); if (n === v('attuale')) return scelta(q, r, s, 'uguale', 400); }
    if ([...n].length < MINIMO) return scelta(q, r, s, 'corta', 400);
    if (new Set(basso).size < 5 || basso.replaceAll(PRIMA, '').replaceAll(UTENTE, '').length < 6 || '01234567890123456789qwertyuiopasdfghjklzxcvbnmabcdefghijklmnopqrstuvwxyz'.includes(basso)) return scelta(q, r, s, 'facile', 400);
    if (n !== v('ripeti')) return scelta(q, r, s, 'diverse', 400);
    if (cambio) return scelta(q, r, s, 'troppi', 429); cambio = true;
    try {
      const sale = randomBytes(16), d = { versione: 1, sale: sale.toString('base64url'), impronta: (await calcola(n, sale, 12)).toString('base64url'), chiave: randomBytes(32).toString('base64url'), uscite: {} };
      rileggi(); if (s.tipo === 'c' && dati) return login(q, r);
      try { scrivi(d); } catch (x) { console.error('accesso: password non salvata in', file, x.code); return scelta(q, r, s, 'disco', 500); }
      dati = d; chiave = Buffer.from(d.chiave, 'base64url'); // chi era dentro con la password vecchia esce
      vai(q, r, '/', biscotti(q, 'p', randomBytes(16).toString('base64url')));
    } finally { cambio = false; }
  }
  return { guardia, libero: q => LIBERI.has(q.url) || q.url === '/sw.js?accesso' || q.method === 'POST' && q.url === '/entra', troppe: (q, r) => login(q, r, 'troppi', 429, { 'Retry-After': '60' }), dentro: q => sessione(q)?.tipo === 'p', primo: () => !dati };
}
