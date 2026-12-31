# Il sito cambia versione mentre qualcuno lo usa: python aggiorna.py chromium|firefox|webkit
import os, sys, subprocess, time, glob, shutil, pathlib, tempfile
from playwright.sync_api import sync_playwright
QUI = pathlib.Path(__file__).resolve().parent.parent; nome = sys.argv[1]; rossi = 0; PORTA = os.environ.get('PORTA2', '8101')
def vero(c, m):
    global rossi
    print('ok   ' if c else 'ROSSO', nome, m, flush=True); rossi += not c
nodo = shutil.which('node') or (glob.glob('/pwlib/playwright/driver/node') + glob.glob('/usr/**/playwright/driver/node', recursive=True))[0]
D = pathlib.Path(tempfile.mkdtemp()); shutil.copytree(QUI / 'web', D / 'web'); (D / 'prove').mkdir(); shutil.copy(QUI / 'avvia.mjs', D); shutil.copy(QUI / 'accesso.mjs', D); shutil.copy(QUI / 'prove/versione.mjs', D / 'prove')
def accendi(): s = subprocess.Popen([nodo, str(D / 'avvia.mjs')], stdout=subprocess.DEVNULL, env={**os.environ, 'PORTA': PORTA, 'TETTO': '5000', 'ACCESSO': 'no'}); time.sleep(1); return s
def pubblica(n):  # pagina e modulo cambiano insieme: se si mescolano si vede
    global srv
    for f, x in [('index.html', '<title>'), ('lingua.js', 'export const lingua =')]:
        q = D / 'web' / f; t = q.read_text(encoding='utf8').split('/*V*/')[-1] if f == 'lingua.js' else q.read_text(encoding='utf8').replace(f'<meta name="v" content="{n - 1}">', '')
        assert x in t; q.write_text(f'export const V = {n}; /*V*/' + t if f == 'lingua.js' else t.replace(x, f'<meta name="v" content="{n}">' + x, 1), encoding='utf8', newline='\n')
    subprocess.run([nodo, str(D / 'prove/versione.mjs')], check=True, stdout=subprocess.DEVNULL); srv.kill(); srv.wait(); srv = accendi()
srv = accendi(); pubblica(1); U = f'http://127.0.0.1:{PORTA}/'
with sync_playwright() as p:
    b = getattr(p, nome).launch(); n = b.new_context(locale='it-IT').new_page(); err = []; n.on('pageerror', lambda x: err.append(str(x)))
    stato = lambda: n.evaluate("Promise.all([import('./lingua.js'),caches.keys()]).then(([l,k])=>[document.querySelector('meta[name=v]')?.content,String(l.V),k.length])")
    n.goto(U); n.evaluate('navigator.serviceWorker.ready.then(()=>1)'); n.reload(); n.wait_for_selector('#play:enabled'); vero(stato() == ['1', '1', 1], f'prima versione: {stato()}')
    pubblica(2); n.reload(); n.wait_for_timeout(3000); n.wait_for_selector('#play:enabled'); vero(stato() == ['2', '2', 1], f'chi non ha toccato niente passa alla nuova: {stato()}')
    n.click('#impo'); pubblica(3); n.evaluate('navigator.serviceWorker.getRegistration().then(r=>r.update().catch(()=>new Promise(s=>setTimeout(s,1000)).then(()=>r.update()))).then(()=>1)'); n.wait_for_timeout(2500); s = stato(); vero(s[:2] == ['2', '2'], f'chi sta usando la pagina resta sulla sua, senza mescolanze: {s}')
    n.close(); n = b.contexts[0].new_page(); n.goto(U); n.wait_for_timeout(2500); n.wait_for_selector('#play:enabled'); s = stato(); vero(s == ['3', '3', 1], f'alla prossima apertura la nuova: {s}')
    # Due schede: quella nuova non toglie i file a quella già in uso.
    n.click('#impo'); pubblica(4); m = b.contexts[0].new_page(); m.goto(U); m.wait_for_timeout(2500); v = n.evaluate("fetch('lingua.js').then(r=>r.text()).then(t=>t.slice(17,18))"); vero(v == '3', f'due schede aperte: la prima tiene la sua versione ({v})'); m.close(); n.close(); n = b.contexts[0].new_page(); n.goto(U); n.wait_for_timeout(2500); n.wait_for_selector('#play:enabled'); vero(stato()[:2] == ['4', '4'], f'rimasta una scheda sola, la nuova: {stato()}')
    vero(not err, f'nessun errore: {err[:3]}'); b.close()
srv.kill(); shutil.rmtree(D); print(nome, f'FALLITI {rossi}' if rossi else 'TUTTO VERDE'); sys.exit(rossi > 0)
