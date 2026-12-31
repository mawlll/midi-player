# L'editor dei suoni in un browser vero: python suoni.py chromium|firefox|webkit
import os, sys, subprocess, time, glob, shutil, pathlib, json
from playwright.sync_api import sync_playwright
QUI = pathlib.Path(__file__).resolve().parent.parent; nome = sys.argv[1]; rossi = 0; PORTA = os.environ.get('PORTA5', '8105'); U = f'http://127.0.0.1:{PORTA}/'
os.makedirs(QUI / 'prove/foto', exist_ok=True)
def vero(c, m):
    global rossi
    print('ok   ' if c else 'ROSSO', nome, m, flush=True); rossi += not c
nodo = shutil.which('node') or (glob.glob('/pwlib/playwright/driver/node') + glob.glob('/usr/**/playwright/driver/node', recursive=True))[0]
srv = subprocess.Popen([nodo, str(QUI / 'avvia.mjs')], stdout=subprocess.DEVNULL, env={**os.environ, 'PORTA': PORTA, 'TETTO': '5000', 'ACCESSO': 'no'}); time.sleep(1)
MUTO = ' (NON provato: Firefox nel contenitore non ha scheda audio)' if nome == 'firefox' else ''
# I messaggi mandati al motore, annotati prima che la pagina parta.
SPIA = "window.__msg=[];const _p=MessagePort.prototype.postMessage;MessagePort.prototype.postMessage=function(m,...a){if(m&&(m.set||m.tasto!==undefined))__msg.push(m);return _p.call(this,m,...a)}"
with sync_playwright() as p:
    args = {'args': ['--autoplay-policy=no-user-gesture-required']} if nome == 'chromium' else {}
    b = getattr(p, nome).launch(**args); c = b.new_context(locale='it-IT', viewport={'width': 1280, 'height': 800}, accept_downloads=True); c.add_init_script(SPIA); g = c.new_page(); err = []
    def ascolta(x): x.on('pageerror', lambda e: err.append(str(e))); x.on('console', lambda m: err.append(m.text) if m.type == 'error' and 'apply a stylesheet' not in m.text else None)
    ascolta(g); g.on('dialog', lambda d: d.accept()); foto = lambda n: g.screenshot(path=str(QUI / f'prove/foto/suoni-{nome}-{n}.png'))
    memoria = lambda: [x for x in g.evaluate("JSON.parse(localStorage.getItem('suoni')||'[]')") if x]; detto = lambda: g.inner_text('#editorDetto'); mandati = lambda k: g.evaluate("k=>__msg.flatMap(m=>m.set||[]).filter(s=>s[0]===23&&s[1]===k).map(s=>s[2])", k)
    def muovi(etichetta, v): g.eval_on_selector_all('#comandi label', "(l,[n,v])=>{const i=l.find(x=>x.firstChild.textContent===n).querySelector('input');i.value=v;i.dispatchEvent(new Event('input',{bubbles:true}));i.dispatchEvent(new Event('change',{bubbles:true}))}", [etichetta, v])
    g.goto(U); g.wait_for_selector('#gioca:enabled'); g.click('#apriEditor'); vero(g.is_visible('#editor') and g.is_hidden('#editorDentro') and 'partire' in detto(), 'aperto, ancora nessun suono')
    g.click('#play'); g.wait_for_timeout(1200); g.click('#play')
    g.select_option('#nuovoSuono', '20'); g.wait_for_selector('#comandi input'); vero(g.input_value('#nomeSuono') == 'Pianoforte' and len(memoria()) == 1 and g.locator('#comandi input').count() == 20, f"nuovo dal pianoforte: {g.locator('#comandi input').count()} comandi"); foto('fm')
    vero(len(mandati(5)) >= 1 and g.evaluate("__msg.flatMap(m=>m.set||[]).filter(s=>s[0]===24).at(-1)[2]") == 46, 'il motore ha il suono, e i tasti lo usano')
    g.evaluate('__msg.length=0'); muovi('Attacco', 900); g.wait_for_timeout(700); a = mandati(10); vero(len(a) == 1 and a[0] > 1000 and 1000 < memoria()[0]['p'][10] and g.evaluate("__msg.flatMap(m=>m.set||[]).filter(s=>s[0]===23).length") <= 3, f'attacco mosso: al motore va solo quello che cambia ({a})')
    v = g.eval_on_selector_all('#comandi label', "l=>l.find(x=>x.firstChild.textContent==='Attacco').querySelector('output').textContent"); vero(v.endswith(' s') and ',' in v, 'valore scritto in secondi, con la virgola')
    g.click('#annullaSuono'); g.wait_for_timeout(150); vero(memoria()[0]['p'][10] == 1.5 and g.is_disabled('#annullaSuono'), 'annulla: torna com\'era')
    # Tasti del computer mentre l'editor è aperto, e quando si scrive il nome.
    g.evaluate('__msg.length=0'); g.keyboard.press('z'); vero(MUTO or g.evaluate('__msg.filter(m=>m.tasto!==undefined).length') == 2, 'il tasto Z suona' + MUTO); g.evaluate('__msg.length=0'); g.fill('#nomeSuono', ''); g.type('#nomeSuono', 'Pzz mio'); g.keyboard.press('Enter'); g.wait_for_timeout(100); vero(g.evaluate('__msg.filter(m=>m.tasto!==undefined).length') == 0 and memoria()[0]['nome'] == 'Pzz mio' and g.locator('#mioSuono option:checked').inner_text() == 'Pzz mio', 'scrivendo il nome i tasti non suonano')
    # Onda disegnata a mano.
    g.select_option('#tipoSuono', '3'); r = g.locator('#telaOnda').bounding_box(); g.mouse.move(r['x'] + 3, r['y'] + 8); g.mouse.down(); g.mouse.move(r['x'] + r['width'] / 2, r['y'] + 8, steps=4); g.mouse.move(r['x'] + r['width'] / 2 + 6, r['y'] + r['height'] - 8); g.mouse.move(r['x'] + r['width'] - 3, r['y'] + r['height'] - 8, steps=4); g.mouse.up(); g.wait_for_timeout(200)
    o = memoria()[0]['p'][32:]; vero(all(x > .8 for x in o[:15]) and all(x < -.8 for x in o[18:]) and len(mandati(40)) >= 1, 'onda disegnata col mouse, senza buchi'); foto('onda'); g.click('#ondePronte button[data-onda=Sega]'); g.wait_for_timeout(100); o = memoria()[0]['p'][32:]; vero(o == sorted(o) and o[0] < -.9, 'onda pronta: sega')
    for t in range(5): g.select_option('#tipoSuono', str(t)); g.wait_for_timeout(60)
    vero(g.is_visible('#formaSuono') and not err, 'tutti e cinque i tipi')
    # Su un canale: nome nel riquadro, stesso timbro nelle impostazioni.
    g.select_option('#mettiSuono', '1'); g.wait_for_timeout(200); vero(g.locator('.can h2').nth(1).inner_text() == 'Pzz mio' and 'Canale 2' in detto() and g.evaluate("__msg.flatMap(m=>m.set||[]).some(s=>s[0]===14&&s[1]===1&&s[2]===46)"), 'messo sul canale 2'); foto('canale')
    g.evaluate('__msg.length=0'); g.click('#provaSuono'); g.wait_for_timeout(2100); k = g.evaluate('__msg.filter(m=>m.tasto!==undefined).map(m=>m.giu)'); vero(MUTO or k.count(True) == 8 and k.count(False) == 8, 'Ascolta: ogni nota si accende e si spegne' + MUTO)
    for _ in range(12): g.click('#casoSuono'); g.wait_for_timeout(40)
    g.wait_for_timeout(300); vero(not err and all(isinstance(x, (int, float)) for x in memoria()[0]['p']), 'dodici suoni a caso, nessun errore')
    with g.expect_download() as d: g.click('#salvaSuono')
    f = d.value.path(); t = open(f, encoding='utf-8').read(); vero(d.value.suggested_filename == 'Pzz mio.json' and json.loads(t)['suoni'][0]['nome'] == 'Pzz mio', 'salvato su file')
    apri = lambda testo: (g.set_input_files('#fileSuono', {'name': 'a.json', 'mimeType': 'application/json', 'buffer': testo.encode()}), g.wait_for_timeout(250))
    apri(t); m = memoria(); vero(len(m) == 2 and all(abs(x - y) < 1e-3 for x, y in zip(m[0]['p'][:22], m[1]['p'][:22])), 'riaperto dal file: uguale')
    brutto = json.loads(t); brutto['suoni'] = [{'nome': '<img src=x onerror=alert(1)>\u202e' + 'x' * 90, 'p': [1e300, -1e300] * 32}, {'nome': 1, 'p': [0] * 64}, {'nome': 'corto', 'p': [1, 2]}, None]; apri(json.dumps(brutto)); m = memoria()
    vero(len(m) == 4 and len(m[2]['nome']) <= 30 and '\u202e' not in m[2]['nome'] and all(abs(x) <= 6000 for x in m[2]['p']) and g.locator('#editor img, .can img').count() == 0, 'file malfatto: numeri nei limiti, nome come testo')
    for z in ('', '{}', '[]', 'null', '{"formato":"midi-player-suoni","suoni":[{"p":["a"]}]}', 'x' * 300000): apri(z)
    vero(len(memoria()) == 4 and ('non contiene' in detto() or 'troppo grande' in detto()), 'file che non sono suoni: rifiutati, ' + detto())
    for _ in range(14):
        if g.is_disabled('#copiaSuono'): break
        g.click('#copiaSuono')
    vero(len(memoria()) == 16 and g.is_disabled('#nuovoSuono') and g.is_disabled('#copiaSuono'), 'sedici posti e basta'); apri(t); vero(len(memoria()) == 16, 'pieno: il file non toglie niente')
    # Dopo aver ricaricato restano; eliminando quello in uso il canale cambia suono.
    g.reload(); g.wait_for_selector('#gioca:enabled'); g.click('#apriEditor'); vero(g.locator('#mioSuono option').count() == 16, 'dopo aver ricaricato ci sono ancora'); g.select_option('#mettiSuono', '0'); g.wait_for_timeout(100); g.click('#viaSuono'); g.wait_for_timeout(200); vero(len(memoria()) == 15 and g.locator('.can h2').first.inner_text() == 'Pianoforte', 'eliminato: il canale passa al pianoforte')
    g.select_option('#mettiSuono', '0'); g.click('#impo'); vero(g.locator('#parti optgroup[label="I miei suoni"]').count() > 0, 'anche nel menu dei timbri'); g.click('#impo')
    if not MUTO:
        g.click('#editorChiudi'); g.click('#play'); g.wait_for_timeout(1500); x = float(g.eval_on_selector('#barra', 'e=>e.value')); g.wait_for_timeout(500); vero(float(g.eval_on_selector('#barra', 'e=>e.value')) > x, 'il brano suona col suono fatto a mano'); g.click('#play'); g.click('#impo')
        with g.expect_download(timeout=60000) as d: g.click('#wav')
        vero(os.path.getsize(d.value.path()) > 1000000, 'e si salva in WAV'); g.click('#impo'); g.click('#apriEditor')
    # Volume cambiato da tastiera: quello calcolato è già giusto in memoria.
    muovi('Volume', 1000); a = memoria()[0]['p'][22]; muovi('Volume', 0); vero(memoria()[0]['p'][22] == 0 and a > 0, 'volume salvato già ricalcolato'); muovi('Volume', 500)
    # Frecce sui menu: scorrono e basta, Invio conferma.
    g.focus('#mettiSuono'); titoli = lambda: [x.strip() for x in g.locator('.can h2').all_inner_texts()]; prima = titoli(); g.keyboard.press('ArrowDown'); g.keyboard.press('ArrowDown'); g.wait_for_timeout(100); aperto = g.eval_on_selector('#mettiSuono', 'e=>e.value'); vero(titoli() == prima, f'frecce sul menu: non cambiano niente (voce {aperto})')
    g.keyboard.press('Escape'); g.evaluate("()=>{const s=document.querySelector('#mettiSuono');s.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowDown'}));s.value='1';s.dispatchEvent(new Event('change'))}"); vero(titoli() == prima and 'Invio' in detto(), 'scelta da tastiera: chiede Invio'); g.evaluate("document.querySelector('#mettiSuono').dispatchEvent(new KeyboardEvent('keydown',{key:'Enter'}))"); g.wait_for_timeout(100); vero(titoli() != prima, 'con Invio la fa')
    # La prova di un suono non conta fra le note di chi studia.
    if not MUTO:
        g.click('[aria-label="Studia, Canale 1"]'); g.click('#play'); g.wait_for_timeout(2500); a = g.inner_text('#avviso'); g.click('#provaSuono'); g.wait_for_timeout(2000); vero('Giuste 0, sbagliate 0' in a and g.inner_text('#avviso') == a, 'Ascolta durante lo studio non conta: ' + g.inner_text('#avviso')); g.click('#play'); g.click('[aria-label="Studia, Canale 1"]')
    g.select_option('#esempi', 'prova.gbs'); g.wait_for_timeout(2000); vero(g.is_disabled('#mettiSuono'), 'suono originale Game Boy: il canale non si cambia'); g.select_option('#suoni', '9'); g.wait_for_timeout(300); vero(g.is_enabled('#mettiSuono'), 'con altri suoni sì, senza riaprire'); g.select_option('#suoni', '0'); g.wait_for_timeout(300); vero(g.is_disabled('#mettiSuono'), 'tornato all\'originale: di nuovo no')
    # Due schede: nessuna cancella i suoni dell'altra.
    k = b.new_context(locale='it-IT'); x, y = k.new_page(), k.new_page(); chi = lambda z: [s['nome'] if s else None for s in z.evaluate("JSON.parse(localStorage.getItem('suoni'))")][:3]
    for z in (x, y): ascolta(z); z.on('dialog', lambda d: d.accept()); z.goto(U); z.wait_for_selector('#gioca:enabled'); z.click('#apriEditor')
    y.select_option('#nuovoSuono', '20'); y.wait_for_timeout(200); x.select_option('#nuovoSuono', '30'); x.wait_for_timeout(200); n = chi(x); vero(n[0] == 'Pianoforte' and n[1] and x.locator('#mioSuono option').count() == 2 and y.locator('#mioSuono option').count() == 2, f'due schede: i suoni ci sono tutti ({n})')
    x.select_option('#mioSuono', '0'); x.click('#viaSuono'); y.wait_for_timeout(300); vero(chi(y)[0] is None and y.locator('#mioSuono option').count() == 1 and y.input_value('#nomeSuono') == n[1], 'eliminato in una, sparisce dall\'altra'); x.click('#viaSuono'); x.wait_for_timeout(200); vero('partire' in x.inner_text('#editorDetto') and 'partire' in y.inner_text('#editorDetto'), 'finiti i suoni: il messaggio lo dice')
    x.evaluate("(()=>{Storage.prototype.setItem=()=>{throw 1}})()"); x.set_input_files('#fileSuono', {'name': 'a.json', 'mimeType': 'application/json', 'buffer': t.encode()}); x.wait_for_timeout(250); vero('Suoni aggiunti: 1' in x.inner_text('#editorDetto') and 'non conservati' in x.inner_text('#editorDetto'), 'memoria vietata: lo dice anche aprendo un file'); k.close()
    g.click('#gioca'); vero(g.is_hidden('#editor') and g.is_visible('#giocoScelta'), 'il gioco chiude l\'editor'); g.click('#giocoChiudi'); g.close()
    for W, H in [(320, 568), (390, 844), (740, 375)]:
        m = b.new_context(locale='en-US', viewport={'width': W, 'height': H}).new_page(); ascolta(m); m.goto(U); m.wait_for_selector('#gioca:enabled'); m.click('#apriEditor'); m.select_option('#nuovoSuono', '29'); m.wait_for_selector('#comandi input'); q = m.evaluate("(()=>{const r=document.querySelector('#editor').getBoundingClientRect();return [document.documentElement.scrollWidth,r.left,r.right,document.querySelector('#editor').scrollWidth-document.querySelector('#editor').clientWidth,innerHeight-r.bottom]})()"); liberi = lambda: m.evaluate("(()=>{const r=document.querySelector('#rullo').getBoundingClientRect();let n=0;for(let i=0;i<20;i++)n+=document.elementFromPoint(r.left+r.width*(i+.5)/20,r.bottom-6)?.id==='rullo'&&document.elementFromPoint(r.left+r.width*(i+.5)/20,r.bottom-Math.min(r.height*.34,190)*.9)?.id==='rullo';return n})()"); m.wait_for_timeout(200); vero(liberi() == 20, f'{W}x{H}: tastiera tutta libera ({liberi()} su 20)'); m.locator('#salvaSuono').scroll_into_view_if_needed(); vero(q[0] <= W and q[1] >= 0 and q[2] <= W and q[3] <= 0 and q[4] > 0 and m.is_visible('#salvaSuono') and 'Plucked' in m.text_content('#tipoSuono'), f'{W}x{H}: sta nello schermo, in inglese ({q})'); m.screenshot(path=str(QUI / f'prove/foto/suoni-{nome}-{W}.png')); m.close()
    m = b.new_context(locale='it-IT', viewport={'width': 1280, 'height': 800}).new_page(); ascolta(m); m.goto(U); m.wait_for_selector('#gioca:enabled'); m.click('#apriEditor'); m.select_option('#nuovoSuono', '20')
    fondo = lambda: m.evaluate("(()=>{const r=document.querySelector('#rullo').getBoundingClientRect(),v=+document.querySelector('#vista').value;return [document.querySelector('#editor').getBoundingClientRect().bottom,r.bottom-(v?Math.min(r.height*.5,230):Math.min(r.height*.34,190))]})()"); m.click('#impo'); m.wait_for_timeout(300); q = fondo(); m.click('#impo'); m.select_option('#vista', '2'); m.wait_for_timeout(300); w = fondo(); vero(q[0] <= q[1] and w[0] <= w[1], f'Impostazioni aperte o due ottave: l\'editor si ritira {q} {w}'); m.close()
    # Versione di prova: si creano, non si apre nessun file.
    d = b.new_context(locale='it-IT').new_page(); ascolta(d); d.route(U, lambda r: r.fulfill(body=(QUI / 'web/index.html').read_text(encoding='utf-8').replace('<html ', '<html data-demo="/a /b" '), content_type='text/html')); d.goto(U); d.wait_for_selector('#gioca:enabled'); d.click('#apriEditor'); d.select_option('#nuovoSuono', '20'); d.evaluate("t=>{const f=document.querySelector('#fileSuono'),x=new DataTransfer();x.items.add(new File([t],'a.json'));f.files=x.files;f.dispatchEvent(new Event('change'))}", t); d.wait_for_timeout(300); vero(d.is_hidden('label[for=fileSuono]') and d.locator('#mioSuono option').count() == 1, 'versione di prova: si crea, non si apre un file')
    vero(not err, f'nessun errore: {err[:3]}'); b.close()
srv.kill(); print(nome, f'FALLITI {rossi}' if rossi else 'TUTTO VERDE'); sys.exit(rossi > 0)
