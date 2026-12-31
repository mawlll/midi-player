# Utente e password in un browser vero, dal primo avvio: python accesso.py chromium|firefox|webkit
import os, sys, subprocess, time, glob, shutil, pathlib, tempfile
from playwright.sync_api import sync_playwright
QUI = pathlib.Path(__file__).resolve().parent.parent; nome = sys.argv[1]; rossi = 0; PORTA = os.environ.get('PORTA3', '8102'); D = tempfile.mkdtemp(); U = f'http://127.0.0.1:{PORTA}/'
os.makedirs(QUI / 'prove/foto', exist_ok=True)
def vero(c, m):
    global rossi
    print('ok   ' if c else 'ROSSO', nome, m, flush=True); rossi += not c
nodo = shutil.which('node') or (glob.glob('/pwlib/playwright/driver/node') + glob.glob('/usr/**/playwright/driver/node', recursive=True))[0]
def accendi(a): s = subprocess.Popen([nodo, str(QUI / 'avvia.mjs')], stdout=subprocess.DEVNULL, env={**os.environ, 'PORTA': PORTA, 'TETTO': '5000', 'DATI': D, 'ACCESSO': a}); time.sleep(1); return s
def spegni(): srv.kill(); srv.wait()
P1, P2 = 'prova-di-collaudo-7', 'seconda-di-collaudo-8'
srv = accendi('no')
with sync_playwright() as p:
    b = getattr(p, nome).launch(); c = b.new_context(locale='it-IT', viewport={'width': 1100, 'height': 760}); g = c.new_page(); err = []; g.on('pageerror', lambda x: None if nome == "firefox" and "NetworkError when attempting to fetch" in str(x) else err.append(str(x)))  # Firefox: pagina lasciata mentre carica
    g.on('console', lambda m: err.append(m.text) if m.type == 'error' and 'Content Security' in m.text else None)
    casse = lambda: g.evaluate('caches.keys().then(k=>k.length)'); foto = lambda n: g.screenshot(path=str(QUI / f'prove/foto/accesso-{nome}-{n}.png'))
    def entra(pw): g.fill('[name=utente]', 'admin'); g.fill('[name=password]', pw); g.click('button')
    def scegli(n, a=None):
        if a: g.fill('[name=attuale]', a)
        g.fill('[name=nuova]', n); g.fill('[name=ripeti]', n); g.click('button')
    # Chi usava la pagina quando era aperta a tutti ne ha una copia: con la password deve sparire.
    g.goto(U); g.evaluate('navigator.serviceWorker.ready.then(()=>1)'); g.reload(); g.wait_for_selector('#play:enabled'); vero(casse() == 1 and not g.is_visible('#conAccesso'), 'senza password: la pagina ha la sua copia, niente tasti di uscita')
    g.evaluate("localStorage.setItem('segno','1')"); spegni(); srv = accendi('si'); g.goto(U)
    g.wait_for_selector('[name=password]', timeout=15000); vero(casse() == 0 and 'changeme' in g.inner_text('main'), 'password accesa: la vecchia copia sparisce e chiede di entrare'); foto('primo')
    entra('sbagliata'); g.wait_for_selector('.male'); vero('non corretti' in g.inner_text('.male'), 'errore scritto in italiano')
    entra('changeme'); g.wait_for_selector('[name=nuova]'); foto('scelta'); g.goto(U + 'pagina.js'); vero(g.is_visible('[name=nuova]'), 'con changeme si può solo scegliere la password'); g.goto(U)
    scegli(P1); g.wait_for_selector('#play:enabled'); vero('302 note' in g.inner_text('#esito'), 'password scelta: il programma si apre'); vero(g.evaluate("localStorage.getItem('segno')") == '1', 'progressi e scelte del browser intatti')
    g.evaluate('navigator.serviceWorker.ready.then(()=>1)'); g.reload(); g.wait_for_selector('#play:enabled'); g.wait_for_timeout(1000); vero(casse() == 1, 'chi è dentro ha la copia per usarlo senza rete')
    if nome != 'webkit': vero(g.evaluate("fetch(document.querySelector('link[rel=manifest]').href).then(r=>r.json()).then(m=>!!m.name)"), 'manifesto leggibile')
    spegni(); g.reload(); g.wait_for_selector('#play:enabled'); vero(True, 'server spento: chi era dentro continua'); srv = accendi('si')
    g.reload(); g.wait_for_selector('#play:enabled'); g.click('#impo'); vero(g.is_visible('#esci') and g.is_visible('#password'), 'nelle impostazioni: cambia password, esci'); foto('impostazioni')
    g.click('#password'); g.wait_for_selector('[name=attuale]'); foto('cambia'); scegli(P2, 'non-questa-qui'); g.wait_for_selector('.male'); vero('attuale' in g.inner_text('.male'), 'password attuale sbagliata: lo dice'); scegli(P2, P1); g.wait_for_selector('#play:enabled'); vero(True, 'password cambiata, si resta dentro')
    g.click('#impo'); g.click('#esci'); g.wait_for_selector('[name=password]', timeout=15000); vero(casse() == 0, 'uscita: chiede di entrare, copia svuotata'); g.goto(U); g.wait_for_timeout(1500); vero(g.is_visible('[name=password]'), 'e resta fuori')
    entra(P1); g.wait_for_selector('.male'); entra(P2); g.wait_for_selector('#play:enabled'); vero(True, 'vale solo la password nuova')
    # Accesso tolto dal server mentre la copia c'è ancora: al ritorno si deve rientrare.
    g.evaluate('navigator.serviceWorker.ready.then(()=>1)'); g.wait_for_timeout(800); c.clear_cookies(); g.goto(U); g.wait_for_selector('[name=password]', timeout=15000); vero(casse() == 0, 'accesso scaduto: la copia non basta per restare')
    # Password azzerata con la copia ancora nel browser: dopo changeme si deve passare dalla scelta.
    entra(P2); g.wait_for_selector('#play:enabled'); g.evaluate('navigator.serviceWorker.ready.then(()=>1)'); g.wait_for_timeout(800); g.goto(U + 'password'); spegni(); os.remove(D + '/accesso.json'); srv = accendi('si'); g.reload(); g.wait_for_selector('[name=password]'); entra('changeme'); g.wait_for_selector('[name=nuova]'); vero(True, 'password azzerata: la copia non salta la scelta di quella nuova'); g.goto(U); g.wait_for_selector('[name=password], [name=nuova]', timeout=15000); vero(casse() == 0, 'e finché non è scelta il programma non si apre'); g.goto(U + 'password'); scegli(P2); g.wait_for_selector('#play:enabled')
    # Due schede: si esce in una, si rientra, e la copia per l'uso senza rete torna intera.
    g.evaluate('navigator.serviceWorker.ready.then(()=>1)'); g.wait_for_timeout(800); h2 = c.new_page(); h2.goto(U); h2.wait_for_selector('#play:enabled'); g.click('#impo'); g.click('#esci'); g.wait_for_selector('[name=password]', timeout=15000); entra(P2); g.wait_for_selector('#play:enabled'); g.wait_for_timeout(1200); g.reload(); g.wait_for_selector('#play:enabled'); g.wait_for_timeout(1500)
    n = g.evaluate("caches.keys().then(async k=>k.length?(await(await caches.open(k[0])).keys()).length:0)"); vero(n > 20, f'due schede: la copia torna intera ({n} file)'); h2.close()
    m = b.new_context(locale='en-US', viewport={'width': 320, 'height': 568}).new_page(); m.goto(U); vero(m.is_visible('text=Sign in') and m.evaluate('document.documentElement.scrollWidth<=320'), 'telefono piccolo, in inglese: ci sta'); m.screenshot(path=str(QUI / f'prove/foto/accesso-{nome}-telefono.png'))
    # Versione di prova pubblica: niente file, niente dispositivi.
    spegni(); srv = accendi('no'); v = b.new_context(locale='it-IT', service_workers='block'); v.add_init_script("window.__midi=0;navigator.requestMIDIAccess=async()=>{window.__midi++;return {inputs:new Map()}}"); g = v.new_page(); g.on('pageerror', lambda x: err.append(str(x)))
    g.route(U, lambda r: r.fulfill(content_type='text/html', body=(QUI / 'web/index.html').read_text(encoding='utf8').replace('<html ', '<html data-demo="/installa /en/install" ', 1))); g.goto(U); g.wait_for_selector('#play:enabled'); foto('demo')
    vero(not g.is_visible('label[for=file]') and g.is_disabled('#file') and not g.is_visible('#usb') and g.get_attribute('#installa', 'href') == '/installa' and g.is_visible('#installa'), 'demo: niente Apri e niente tastiera MIDI, al loro posto Installa')
    t = g.inner_text('#titolo'); g.evaluate("async()=>{const d=new DataTransfer();d.items.add(new File([await(await fetch('prova.mid')).arrayBuffer()],'mio.mid'));for(const n of ['dragover','drop'])document.body.dispatchEvent(new DragEvent(n,{bubbles:true,cancelable:true,dataTransfer:d}));document.querySelector('#usb').onclick()}"); g.wait_for_timeout(600); vero(g.inner_text('#titolo') == t and g.evaluate('__midi') == 0 and g.is_hidden('#posa'), 'demo: file trascinato ignorato, dispositivi mai chiesti')
    g.select_option('#esempi', 'prova-nes.vgm'); g.wait_for_timeout(1200); vero(g.inner_text('#titolo') != t and g.is_enabled('#play'), 'demo: i brani inclusi si aprono')
    err = [x for x in err if 'apply a stylesheet' not in x]  # lo provoca la foto di Playwright su WebKit
    vero(not err, f'nessun errore: {err[:3]}'); b.close()
spegni(); shutil.rmtree(D); print(nome, f'FALLITI {rossi}' if rossi else 'TUTTO VERDE'); sys.exit(rossi > 0)
