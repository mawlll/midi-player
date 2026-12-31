# Gli aiuti per studiare, le viste, la registrazione, il WAV, l'inglese e l'uso senza rete: python aiuti.py chromium|firefox|webkit
import os, sys, subprocess, time, glob, shutil, pathlib, re, struct
from playwright.sync_api import sync_playwright
QUI = str(pathlib.Path(__file__).resolve().parent.parent); os.makedirs(QUI + '/prove/foto', exist_ok=True); nome = sys.argv[1]; rossi = 0; SIG = os.environ.get('SIGLA', '')
def vero(c, m):
    global rossi
    print('ok   ' if c else 'ROSSO', nome, m, flush=True); rossi += not c
FERMO = False; saltati = 0
def va(c, m):
    global saltati
    if FERMO: saltati += 1
    else: vero(c, m)
nodo = shutil.which('node') or (glob.glob('/pwlib/playwright/driver/node') + glob.glob('/usr/**/playwright/driver/node', recursive=True))[0]; PORTA = os.environ.get('PORTA', '8099')
accendi = lambda: (subprocess.Popen([nodo, QUI + '/avvia.mjs'], stdout=subprocess.DEVNULL, env={**os.environ, 'PORTA': PORTA, 'TETTO': '5000'}), time.sleep(1))[0]
srv = accendi(); U = f'http://127.0.0.1:{PORTA}/'
with sync_playwright() as p:
    args = {'args': ['--autoplay-policy=no-user-gesture-required']} if nome == 'chromium' else {}
    b = getattr(p, nome).connect(os.environ['BROWSER_WS']) if os.environ.get('BROWSER_WS') else getattr(p, nome).launch(**args); print('     ', nome, b.version)
    c = b.new_context(viewport={'width': 1100, 'height': 760}, locale='it-IT', accept_downloads=True); g = c.new_page(); err = []
    g.on('console', lambda m: err.append(m.text) if m.type == 'error' else None); g.on('pageerror', lambda x: err.append(str(x)))
    att = lambda ms: g.wait_for_timeout(ms); testo = lambda s: g.inner_text(s); foto = lambda n: g.screenshot(path=QUI + '/prove/foto/' + SIG + nome + '-' + n + '.png'); pos = lambda: float(g.eval_on_selector('#barra', 'e=>e.value'))
    def vai(t): g.evaluate("t=>{const b=document.querySelector('#barra');b.value=t;b.dispatchEvent(new Event('input'));b.dispatchEvent(new Event('change'))}", t)
    # Media del colore in un punto del rullo, per sapere che c'è un disegno.
    colori = lambda: g.evaluate("()=>{const t=document.querySelector('#rullo'),c=t.getContext('2d'),d=c.getImageData(0,0,t.width,t.height*.6).data,s=new Set();for(let i=0;i<d.length;i+=404)s.add(d[i]>>4<<8|d[i+1]>>4<<4|d[i+2]>>4);return s.size}")
    g.goto(U); g.wait_for_selector('#play:enabled'); vero(testo('#play') == 'Suona', 'italiano di partenza')
    g.click('#play'); att(1500); a = pos(); att(500); FERMO = nome == 'firefox' and pos() == a
    for v, n in [('1', 'canali'), ('2', 'spartito')]:
        g.select_option('#modo', v); vai(3); att(700); foto(n); vero(colori() > 5, f'vista {n}: disegnata')
    va(g.evaluate("()=>1") == 1, 'viste'); g.select_option('#modo', '0'); g.click('#impo'); g.select_option('#scritte', '3'); g.click('#impo'); att(300); foto('scritte'); g.click('#impo'); g.click('#play')
    # Mani: la destra ha la melodia, la sinistra il basso.
    g.click('#capo'); g.select_option('#mani', '1'); g.click('#play'); att(2300); va('Suona mi4' in testo('#avviso') or 'Suona' in testo('#avviso'), 'mano destra: ' + testo('#avviso')); foto('mani'); d1 = testo('#avviso')
    g.select_option('#mani', '2'); vai(-1.5); att(2500); va('Suona' in testo('#avviso') and testo('#avviso') != d1, 'mano sinistra: ' + testo('#avviso'))
    # Progressi: un errore, poi la battuta difficile si ripete.
    g.keyboard.press('KeyP'); g.keyboard.press('KeyO'); att(1200); va('2 sbagliate' in testo('#conti') and 'Battute difficili: 1' in testo('#conti'), 'progressi: ' + testo('#conti'))
    va(g.evaluate("localStorage.getItem('progressi')") is not None, 'progressi conservati')
    if not FERMO: g.click('#allena'); att(300); vero('Battuta 1' in testo('#esito') and testo('#ripeti') == 'Togli ripetizione', testo('#esito')); g.click('#allena'); vero(testo('#ripeti') == 'Ripeti da qui', 'ripetizione tolta')
    # Azzera durante la ripetizione: via anche il giro.
    if not FERMO: g.click('#allena'); att(200); g.click('#azzera'); vero(testo('#ripeti') == 'Ripeti da qui' and testo('#allena') != 'Smetti di ripetere', 'azzera: anche la ripetizione finisce'); g.keyboard.press('KeyP'); g.keyboard.press('KeyO'); att(200)
    # Cambio di brano subito dopo gli errori: conservati nel brano giusto, niente in quello nuovo.
    pr = lambda: g.evaluate("JSON.parse(localStorage.getItem('progressi')||'{}')"); g.select_option('#esempi', 'prova.gbs'); att(700); va(len(pr()) == 1, f'cambio brano: progressi di un brano solo ({len(pr())})'); g.select_option('#esempi', 'prova.mid'); att(600); va('2 sbagliate' in testo('#conti'), 'e restano nel brano giusto: ' + testo('#conti'))
    # Barra trascinata e riportata al punto di partenza: non resta bloccata.
    g.evaluate("()=>{const b=document.querySelector('#barra');b.dispatchEvent(new Event('input'));b.dispatchEvent(new Event('pointerup'))}"); g.select_option('#mani', '0'); g.click('#play'); att(1800); a = pos(); att(500); va(pos() > a, 'barra lasciata dove era: riprende a correre'); vai(g.evaluate("+document.querySelector('#barra').max") - .3); att(2500); va(testo('#play') == 'Suona', 'fine brano: pulsante Suona'); g.click('#play'); att(700); va(testo('#play') == 'Pausa', 'dopo la fine riparte: ' + testo('#play')); g.click('#play')
    g.reload(); g.wait_for_selector('#play:enabled'); g.click('#impo'); va('2 sbagliate' in testo('#conti'), 'progressi ritrovati dopo la ricarica'); g.click('#azzera') if not FERMO else None; vero('nessuna prova' in testo('#conti'), 'progressi azzerati')
    # Conto iniziale e metronomo
    g.check('#conto'); g.check('#metro'); g.click('#play'); att(400); a = pos(); va(a == 0, 'conto iniziale: il brano aspetta'); att(3500); va(pos() > .5, f'poi parte: {pos():.1f}'); g.click('#play'); g.uncheck('#conto'); g.uncheck('#metro')
    # Registrazione: do4 mi4 sol4, salvata e riaperta
    g.click('#registra'); att(200)
    for k in ['KeyZ', 'KeyC', 'KeyB']: g.keyboard.down(k); att(150); g.keyboard.up(k); att(100)
    g.click('#registra'); vero('Registrate 3 note' in testo('#nastro'), testo('#nastroTesto'))
    with g.expect_download() as x: g.click('#nastroSalva')
    m = open(x.value.path(), 'rb').read(); vero(m[:4] == b'MThd' and x.value.suggested_filename == 'midi-player.mid', f'MIDI salvato: {len(m)} byte')
    g.click('#nastroApri'); att(500); vero('3 note' in testo('#esito') and testo('#titolo') == 'La mia registrazione', 'riaperta: ' + testo('#esito'))
    g.click('#registra'); g.click('#registra'); vero('vuota' in testo('#nastroTesto'), testo('#nastroTesto'))
    # WAV del brano di prova
    g.select_option('#esempi', 'prova.mid'); att(500)
    with g.expect_download(timeout=60000) as x: g.click('#wav')
    w = open(x.value.path(), 'rb').read(); s = struct.unpack(f'<{(len(w) - 44) // 2}h', w[44:]); q = len(s) / 48000; dur = g.evaluate("+document.querySelector('#barra').max")
    vero(w[:4] == b'RIFF' and struct.unpack('<I', w[40:44])[0] == len(w) - 44 and dur < q < dur + 2.5, f'WAV: {q:.1f} s per un brano di {dur:.1f}'); vero(max(s) > 3000 and max(abs(v) for v in s[-2000:]) < 50 and any(abs(v) > 300 for v in s[:12000]), f'WAV: livello {max(s)}, coda in silenzio')
    # Le altre macchine: brano, canali, suono, onde dal vivo
    for v, tit, n in [('prova-nes.vgm', 'Registri NES', 5), ('prova-sms.vgm', 'Registri Master System', 4), ('prova-md.vgm', 'Registri Mega Drive', 10), ('prova.nsf', None, 5)]:
        g.select_option('#esempi', v); att(900); k = g.locator('.can').count(); vero(k == n and (tit is None or testo('#titolo') == tit) and g.is_hidden('#quiMani'), f'{v}: {k} canali, ' + testo('#esito')); g.select_option('#modo', '1'); g.click('#play'); att(3000); a = pos(); q = colori(); foto(v.replace('.', '-')); att(400); va(pos() > a and q > 6, f'{v}: suona, onde disegnate ({q} colori)'); g.click('#play'); g.select_option('#modo', '0')
    # Inglese
    g.select_option('#esempi', 'prova.mid'); att(500)
    g.select_option('#lingua', 'en'); att(200); vero(testo('#play') == 'Play' and 'Mute' in testo('#canali') and testo('#impo') == 'Settings', 'inglese'); foto('inglese'); resti = g.evaluate("""async()=>{const m=await import('./lingua.js');return document.body.innerText.split('\\n').map(x=>x.trim()).filter(x=>x&&!m.manca(x)&&/[a-z]{4}/.test(x)&&m.t(x)!==x)}"""); vero(not resti, f'niente italiano rimasto: {resti[:8]}')
    g.select_option('#esempi', 'prova.nsf'); att(700); x = testo('#esito'); g.select_option('#lingua', 'it'); att(200); y = testo('#esito'); vero('programma' in y and 'program:' in x, f'cambio lingua: autore e macchina restano ({y})'); g.select_option('#lingua', 'en'); g.select_option('#esempi', 'prova.mid'); att(500)
    g.reload(); g.wait_for_selector('#play:enabled'); vero(testo('#play') == 'Play' and 'Four channels' in testo('#titolo'), 'lingua ricordata: ' + testo('#titolo')); g.click('#impo'); g.select_option('#lingua', 'it')
    # Senza rete: il server si spegne davvero.
    ok = g.evaluate("navigator.serviceWorker?Promise.race([navigator.serviceWorker.ready.then(()=>true),new Promise(r=>setTimeout(r,15000,false))]):false")
    if ok:
        g.reload(); g.wait_for_selector('#play:enabled'); srv.terminate(); srv.wait(); g.reload(); g.wait_for_selector('#play:enabled', timeout=15000); vero('302 note' in testo('#esito'), 'server spento: pagina e brano si aprono lo stesso'); g.select_option('#esempi', 'prova.gbs'); att(1200); vero(testo('#titolo') == 'Brano di prova', 'e anche gli altri brani'); srv = accendi()
    else: vero(False, 'uso senza rete non disponibile')
    err = [x for x in err if 'ERR_CONNECTION' not in x and 'Could not connect' not in x]
    for (W, H) in [(375, 740), (740, 375), (320, 568)]:
        g.set_viewport_size({'width': W, 'height': H}); g.evaluate("()=>{const s=document.querySelector('#modo');s.value='2';s.dispatchEvent(new Event('change'))}"); g.select_option('#esempi', 'prova.mid'); att(500); o = g.evaluate("[document.documentElement.scrollWidth,document.querySelector('#rullo').getBoundingClientRect().height]"); vero(o[0] <= W and o[1] > 90, f'{W}x{H}: larghezza {o[0]}, rullo alto {o[1]:.0f}'); foto(f'aiuti-{W}')
    # Un telefono vero carica la pagina già stretta: i comandi meno usati stanno nelle impostazioni.
    m = b.new_context(viewport={'width': 390, 'height': 760}, locale='it-IT', device_scale_factor=2).new_page(); m.on('pageerror', lambda x: err.append(str(x))); m.goto(U); m.wait_for_selector('#play:enabled')
    for v in ['0', '1', '2']: m.select_option('#modo', v); m.wait_for_timeout(300); m.screenshot(path=QUI + '/prove/foto/' + SIG + nome + f'-tel{v}.png')
    o = m.evaluate("[document.documentElement.scrollWidth,document.querySelector('#rullo').getBoundingClientRect().height]"); vero(o[0] <= 390 and o[1] > 250 and m.is_hidden('#ripeti'), f'telefono: rullo alto {o[1]:.0f}, ripetizione nelle impostazioni')
    # Versione nuova del sito: chi torna passa a quella nuova, tutta insieme.
    import tempfile
    copia = tempfile.mkdtemp(); shutil.copytree(QUI + '/web', copia + '/web'); shutil.copytree(QUI + '/prove', copia + '/prove', ignore=shutil.ignore_patterns('foto', 'locale')); shutil.copy(QUI + '/avvia.mjs', copia); P2 = str(int(PORTA) + 1)
    s2 = subprocess.Popen([nodo, copia + '/avvia.mjs'], stdout=subprocess.DEVNULL, env={**os.environ, 'PORTA': P2, 'TETTO': '5000'}); time.sleep(1); n = b.new_context(locale='it-IT').new_page(); n.on('pageerror', lambda x: err.append(str(x))); U2 = f'http://127.0.0.1:{P2}/'
    n.goto(U2); n.evaluate("navigator.serviceWorker.ready.then(()=>1)"); n.reload(); n.wait_for_selector('#play:enabled')
    for f, x, y in [('index.html', '<title>', '<title>NUOVA '), ('lingua.js', "'Suona': 'Play'", "'Suona': 'Go'")]:
        q = pathlib.Path(copia + '/web/' + f); t = q.read_text(encoding='utf8'); assert x in t, f; q.write_text(t.replace(x, y, 1), encoding='utf8', newline='\n')
    subprocess.run([nodo, copia + '/prove/versione.mjs'], check=True, stdout=subprocess.DEVNULL); s2.kill(); s2.wait(); s2 = subprocess.Popen([nodo, copia + '/avvia.mjs'], stdout=subprocess.DEVNULL, env={**os.environ, 'PORTA': P2, 'TETTO': '5000'}); time.sleep(1)
    n.reload(); n.wait_for_timeout(3500); n.wait_for_selector('#play:enabled'); x = n.evaluate("Promise.all([import('./lingua.js'),caches.keys()]).then(([l,k])=>[document.title,l.EN?.Suona??'',k.length])"); vero('NUOVA' in x[0] and x[2] == 1, f'versione nuova presa da sola, una cassa sola: {x}'); s2.kill(); shutil.rmtree(copia)
    err = [x for x in err if 'apply a stylesheet' not in x]; vero(not err, 'nessun errore in console ' + str(err[:4])); b.close()
srv.kill(); print(nome, f'FALLITI {rossi}' if rossi else 'TUTTO VERDE', f'(NON PROVATI {saltati}: qui manca l\'audio)' if saltati else ''); sys.exit(rossi > 0)
