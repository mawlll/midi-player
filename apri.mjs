// Apre MIDI Player in una finestra propria, su Windows, macOS e Linux. Usa il server già acceso; se manca ne accende uno suo, raggiungibile solo da questo computer e quindi senza password, e lo chiude con la finestra.
import { spawn } from 'node:child_process'; import { existsSync, lstatSync } from 'node:fs'; import { homedir } from 'node:os'; import { delimiter, join } from 'node:path'; import { fileURLToPath } from 'node:url';
const S = process.platform, qui = n => fileURLToPath(new URL(n, import.meta.url)), pausa = ms => new Promise(f => setTimeout(f, ms));
const vivo = async p => { try { const r = await fetch(`http://127.0.0.1:${p}/pagina.js`, { signal: AbortSignal.timeout(1500) }); const t = await r.text(); return r.ok ? t.includes('motore.js') : r.status === 401 && t.includes('content="MIDI Player"'); /* 401: chiede la password */ } catch { return false; } };
// Serve un browser della famiglia Chromium per la finestra senza barre; altrimenti si usa quello predefinito.
function browser() {
  if (process.env.MIDI_PLAYER_BROWSER) return process.env.MIDI_PLAYER_BROWSER;
  if (S === 'win32') return [process.env['ProgramFiles(x86)'], process.env.ProgramFiles, process.env.LOCALAPPDATA].filter(Boolean).flatMap(d => ['Microsoft\\Edge\\Application\\msedge.exe', 'Google\\Chrome\\Application\\chrome.exe', 'BraveSoftware\\Brave-Browser\\Application\\brave.exe', 'Chromium\\Application\\chrome.exe'].map(x => join(d, x))).find(existsSync);
  if (S === 'darwin') return ['/Applications', join(homedir(), 'Applications')].flatMap(d => ['Google Chrome', 'Microsoft Edge', 'Brave Browser', 'Chromium'].map(x => `${d}/${x}.app/Contents/MacOS/${x}`)).find(existsSync);
  return (process.env.PATH || '').split(delimiter).filter(Boolean).flatMap(d => ['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser', 'microsoft-edge', 'microsoft-edge-stable', 'brave-browser'].map(x => join(d, x))).find(existsSync);
}
// Il browser tiene questo file finché il profilo è in uso; su macOS e Linux è un collegamento, quindi si guarda senza seguirlo.
const inUso = () => ['lockfile', 'SingletonLock'].some(n => { try { lstatSync(qui('finestra/' + n)); return true; } catch { return false; } });
let porta = await vivo(8097) ? 8097 : await vivo(8098) ? 8098 : 0, srv = null;
if (!porta) {
  porta = 8098; srv = spawn(process.execPath, [qui('avvia.mjs')], { env: { ...process.env, INDIRIZZO: '127.0.0.1', PORTA: '8098', SICUREZZA_LOG: '', ACCESSO: 'no' }, stdio: 'ignore', windowsHide: true });
  for (let i = 0; i < 40 && !await vivo(porta); i++) await pausa(150);
  for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(s, () => { srv.kill(); process.exit(0); });
}
const indirizzo = `http://127.0.0.1:${porta}/`, b = browser();
if (b) {
  const w = spawn(b, [`--app=${indirizzo}`, '--user-data-dir=' + qui('finestra'), '--no-first-run', '--no-default-browser-check', '--disable-background-mode', '--window-size=1200,860', ...(process.env.MIDI_PLAYER_ARGOMENTI || '').split(' ').filter(Boolean)], { stdio: 'ignore' });
  w.on('error', x => { console.error('Browser non avviato:', x.message); srv?.kill(); process.exit(1); });
  // Se una finestra era già aperta, il browser le passa la richiesta ed esce subito: il server resta finché il profilo è in uso.
  w.on('exit', async () => { while (srv && inUso()) await pausa(2000); srv?.kill(); process.exit(0); });
} else {
  console.log(`Apro ${indirizzo} nel browser predefinito.` + (srv ? ' Il server resta acceso finché questo programma non viene chiuso (Ctrl-C).' : ''));
  const [c, a] = S === 'win32' ? ['explorer.exe', [indirizzo]] : S === 'darwin' ? ['open', [indirizzo]] : ['xdg-open', [indirizzo]];
  spawn(c, a, { stdio: 'ignore' }).on('error', () => console.log('Aprilo a mano: ' + indirizzo));
}
