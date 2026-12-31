// L'app installata, usata davvero: dopo `node installa.mjs`, apre l'icona del sistema, guarda la finestra, preme Suona, chiude.
import { execFileSync, spawn } from 'node:child_process'; import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'; import { homedir } from 'node:os'; import { join } from 'node:path';
const S = process.platform, PORTA = 9333, pausa = ms => new Promise(f => setTimeout(f, ms)); let rossi = 0; const vero = (c, m) => { console.log(c ? 'ok   ' : 'ROSSO', S, m); if (!c) rossi++; };
const env = { MIDI_PLAYER_ARGOMENTI: `--remote-debugging-port=${PORTA}` }, vivo = async u => { try { return (await fetch(u, { signal: AbortSignal.timeout(1500) })).ok; } catch { return false; } };
const dockerAcceso = await vivo('http://127.0.0.1:8097/robots.txt');
if (S === 'darwin') { const app = join(homedir(), 'Applications/MIDI Player.app'); execFileSync('plutil', ['-lint', app + '/Contents/Info.plist'], { stdio: 'inherit' }); execFileSync('open', ['--env', `MIDI_PLAYER_ARGOMENTI=${env.MIDI_PLAYER_ARGOMENTI}`, app], { stdio: 'inherit' }); }
else if (S === 'win32') execFileSync('powershell.exe', ['-NoProfile', '-Command', "Start-Process (Join-Path ([Environment]::GetFolderPath('Desktop')) 'MIDI Player.lnk')"], { env: { ...process.env, ...env }, stdio: 'inherit' });
else { const f = join(homedir(), '.local/share/applications/midi-player.desktop'); try { execFileSync('desktop-file-validate', [f], { stdio: 'inherit' }); } catch (x) { if (x.code !== 'ENOENT') vero(false, 'file .desktop non valido'); } const [c, a] = [...readFileSync(f, 'utf8').match(/^Exec=(.*)$/m)[1].matchAll(/"([^"]*)"/g)].map(x => x[1]); spawn(c, [a], { env: { ...process.env, ...env }, stdio: 'ignore', detached: true }).unref(); }
let pag; for (let i = 0; i < 180 && !pag; i++) { await pausa(500); try { pag = (await (await fetch(`http://127.0.0.1:${PORTA}/json`)).json()).find(x => x.type === 'page' && /127\.0\.0\.1:809/.test(x.url)); } catch {} }
vero(!!pag, 'finestra aperta dall\'icona: ' + pag?.url); if (!pag) process.exit(1);
if (S === 'darwin') { // 0x20000 è P_TRANSLATED: processo tradotto da Rosetta.
  const r = execFileSync('ps', ['-axo', 'flags=,command='], { encoding: 'utf8' }).split('\n').filter(x => x.includes('--remote-debugging-port=') && x.includes('--app=')); vero(r.length > 0 && r.every(x => !(parseInt(x.trim().split(/\s+/)[0], 16) & 0x20000)), 'browser nativo, non sotto Rosetta: ' + r.map(x => x.trim().split(/\s+/)[0])); }
const collega = async u => { const w = new WebSocket(u), att = new Map(); let n = 0; await new Promise((f, g) => { w.onopen = f; w.onerror = g; }); w.onmessage = ({ data }) => { const m = JSON.parse(data); att.get(m.id)?.(m.result ?? m.error); }; return (method, params = {}) => new Promise(f => { att.set(++n, f); w.send(JSON.stringify({ id: n, method, params })); }); };
const cdp = await collega(pag.webSocketDebuggerUrl), js = async e => (await cdp('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true })).result?.value;
for (let i = 0; i < 40 && !await js("!!document.querySelector('#play:enabled')"); i++) await pausa(500);
vero((await js('document.title')).endsWith('MIDI Player') && (await js("document.querySelector('#esito').textContent")).includes('302 note'), 'brano aperto: ' + await js('document.title'));
vero(await js("matchMedia('(display-mode: standalone)').matches || window.outerHeight - window.innerHeight < 100"), 'finestra senza barra degli indirizzi');
const [x, y] = await js("(()=>{const r=document.querySelector('#play').getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]})()");
for (const type of ['mousePressed', 'mouseReleased']) await cdp('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 });
const t0 = Date.now(), dove = () => js("(async()=>{await new Promise(requestAnimationFrame);return [+document.querySelector('#barra').value,performance.now()]})()");
let p1 = await dove(); while (p1[0] <= 0 && Date.now() - t0 < 60000) { await pausa(250); p1 = await dove(); } const attesa = (Date.now() - t0) / 1000; await pausa(4000); const p2 = await dove(), passo = (p2[0] - p1[0]) / ((p2[1] - p1[1]) / 1000);
vero(passo > .9 && passo < 1.1, `Suona: prima nota dopo ${attesa.toFixed(1)} s, poi ${passo.toFixed(2)} secondi di brano al secondo`); console.log('      esito in pagina:', await js("document.querySelector('#esito').textContent"));
mkdirSync(new URL('./foto/', import.meta.url), { recursive: true }); const f = await cdp('Page.captureScreenshot'); writeFileSync(new URL(`./foto/finestra-${S}.png`, import.meta.url), Buffer.from(f.data, 'base64'));
if (S === 'darwin') try { execFileSync('screencapture', ['-x', new URL('./foto/schermo-darwin.png', import.meta.url).pathname]); } catch { console.log('      schermo intero non fotografabile qui'); }
const v = await (await fetch(`http://127.0.0.1:${PORTA}/json/version`)).json(); console.log('      browser:', v.Browser); (await collega(v.webSocketDebuggerUrl))('Browser.close');
let su = true; for (let i = 0; i < 30 && su; i++) { await pausa(500); su = await vivo('http://127.0.0.1:8098/robots.txt') || await vivo(`http://127.0.0.1:${PORTA}/json/version`); } vero(!su, dockerAcceso ? 'chiusa' : 'chiusa: spento anche il suo server');
console.log(rossi ? `FALLITI ${rossi}` : 'TUTTO VERDE'); process.exit(rossi ? 1 : 0);
