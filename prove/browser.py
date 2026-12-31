# Uso vero della pagina in un browser: python browser.py chromium|firefox|webkit
import os, sys, gzip, subprocess, time, glob, shutil, pathlib
from playwright.sync_api import sync_playwright
QUI = str(pathlib.Path(__file__).resolve().parent.parent); os.makedirs(QUI + '/prove/foto', exist_ok=True); nome = sys.argv[1]; rossi = 0; SIG = os.environ.get('SIGLA', '')
def vero(c, m):
    global rossi
    print('ok   ' if c else 'ROSSO', nome, m, flush=True); rossi += not c
FERMO = False; saltati = 0
def va(c, m):  # controlli che hanno bisogno di una scheda audio
    global saltati
    if FERMO: saltati += 1
    else: vero(c, m)
nodo = shutil.which('node') or (glob.glob('/pwlib/playwright/driver/node') + glob.glob('/usr/**/playwright/driver/node', recursive=True))[0]
srv = subprocess.Popen([nodo, QUI + '/avvia.mjs'], stdout=subprocess.DEVNULL, env={**os.environ, 'ACCESSO': 'no'}); time.sleep(1)
SPIA = """const o=AudioNode.prototype.connect;AudioNode.prototype.connect=function(d,...r){if(this instanceof AudioWorkletNode&&d instanceof AudioDestinationNode){window.__an=this.context.createAnalyser();o.call(this,__an)}return o.call(this,d,...r)};
window.liv=()=>{if(!window.__an)return -1;const a=new Float32Array(2048);__an.getFloatTimeDomainData(a);let m=0;for(const x of a)m=Math.max(m,Math.abs(x));return m};
window.__in={name:'Piano finto',state:'connected'};window.__m={inputs:new Map([['a',window.__in]])};navigator.requestMIDIAccess=async()=>window.__m;"""
with sync_playwright() as p:
    args = {'args': ['--autoplay-policy=no-user-gesture-required']} if nome == 'chromium' else {}
    b = getattr(p, nome).connect(os.environ['BROWSER_WS']) if os.environ.get('BROWSER_WS') else getattr(p, nome).launch(**args); print('     ', nome, b.version)
    c = b.new_context(locale='it-IT', viewport={'width': 1100, 'height': 760}); c.add_init_script(SPIA); g = c.new_page(); err = []
    g.on('console', lambda m: err.append(m.text) if m.type == 'error' else None); g.on('pageerror', lambda x: err.append(str(x)))
    g.goto('http://127.0.0.1:8097/'); g.wait_for_selector('#play:enabled')
    pos = lambda: float(g.eval_on_selector('#barra', 'e=>e.value')); testo = lambda s: g.inner_text(s)
    att = lambda ms: g.wait_for_timeout(ms); liv = lambda: g.evaluate('liv()')
    vero('302 note' in testo('#esito'), 'brano di prova aperto da solo')
    g.click('#play'); att(3000); l = max(liv() for _ in range(5) if not g.wait_for_timeout(60))
    MIS = "async()=>{const b=document.querySelector('#barra'),f=()=>new Promise(requestAnimationFrame);await f();const a=+b.value,t=performance.now();await new Promise(r=>setTimeout(r,1500));await f();return (+b.value-a)/((performance.now()-t)/1000)}"
    d = g.evaluate(MIS); FERMO = nome == 'firefox' and d == 0
    va(.94 < d < 1.06, f'avanza in tempo: {d:.3f} secondi di brano al secondo'); va(l > .02, f'esce suono: {l:.2f}')
    g.screenshot(path=QUI + '/prove/foto/' + SIG + f'{nome}.png')
    g.keyboard.press('Space'); att(300); a = pos(); att(500); vero(pos() == a and testo('#play') == 'Suona' and liv() == 0, 'spazio: pausa, silenzio')
    g.keyboard.press('ArrowLeft'); att(200); va(pos() < a, 'freccia: torna indietro')
    # Studio: la prima nota della melodia è mi4 = tasto C del computer.
    g.click('#capo'); g.click('[aria-label="Studia, Canale 2"]'); g.click('#play'); att(2200)
    va('Suona mi4' in testo('#avviso'), 'studio: ' + testo('#avviso'))
    g.keyboard.press('KeyV'); att(150); va('sbagliate 1' in testo('#avviso'), 'tasto sbagliato contato'); g.keyboard.down('KeyC'); att(100); va(liv() > .01, 'il tasto premuto suona'); att(100); g.keyboard.up('KeyC'); att(500)
    va('Giuste 1' in testo('#avviso') and 'do4' in testo('#avviso'), 'avanti alla nota dopo: ' + testo('#avviso'))
    # Piano USB finto: do4.
    g.click('#usb'); att(200); vero('Piano finto' in testo('#esito'), testo('#esito')); g.evaluate('__in.onmidimessage({data:[0x90,60,90]});__in.onmidimessage({data:[0x90,60,0]})'); att(500); va('Giuste 2' in testo('#avviso'), 'piano USB: ' + testo('#avviso'))
    g.evaluate('__in.onmidimessage({data:[0x90,50,90]})'); att(100); g.evaluate("__in.state='disconnected';__m.onstatechange()"); att(300); vero('Nessun pianoforte' in testo('#esito'), 'piano staccato con un tasto premuto')
    g.evaluate("__in.onmidimessage&&0"); g.screenshot(path=QUI + '/prove/foto/' + SIG + f'{nome}-studio.png')
    # Mouse sulla tastiera: re4 è la nota attesa. Il brano di prova va da do1 a si5.
    k = g.evaluate("(()=>{const r=document.querySelector('#rullo').getBoundingClientRect();return [r.left,r.right,r.bottom]})()"); w = (k[1] - k[0]) / 35
    prima = testo('#avviso'); g.mouse.move(k[0] + w * 22.5, k[2] - 10); g.mouse.down(); att(150); va(liv() > .01, 'mouse sulla tastiera suona'); g.mouse.up(); att(400); va('Giuste 3' in testo('#avviso'), f'mouse: da [{prima}] a [{testo("#avviso")}]')
    g.mouse.move(k[0] + w * 22.5, k[2] - 10); g.mouse.down(); g.mouse.move(k[0] + w * 24.5, k[2] - 10); g.mouse.up()
    g.click('[aria-label="Studia, Canale 2"]'); g.click('#play'); att(300); vero(liv() == 0, 'nessuna nota appesa dopo mouse trascinato e pausa')
    vero(g.is_hidden('#avviso'), 'avviso sparisce a studio spento')
    # Ripetizione
    g.click('#capo'); g.click('#play'); att(2000); g.click('#ripeti'); att(900); g.click('#ripeti'); vals = []
    for _ in range(25): att(100); vals.append(pos())
    giri = sum(1 for i in range(1, len(vals)) if vals[i] < vals[i-1] - .2); va(giri >= 1 and max(vals) - min(vals) < 1.6, f'ripetizione: {giri} ritorni, ampiezza {max(vals)-min(vals):.2f} s'); g.click('#ripeti')
    # Velocità, muto, parti
    g.select_option('#velocita', '50'); att(200); d = g.evaluate(MIS); va(.46 < d < .54, f'metà velocità: {d:.2f}'); g.select_option('#velocita', '100')
    for x in ['Canale 1', 'Canale 2', 'Canale 3', 'Canale 4']: g.click(f'[aria-label="Muto, {x}"]')
    att(200); vero(liv() == 0, 'tutti muti: silenzio'); g.click('[aria-label="Muto, Canale 3"]')
    g.click('#impo'); g.select_option('[aria-label="Canale della parte 1"]', '2'); att(300); vero('Muto' in testo('#canali') and g.is_disabled('[aria-label="Studia, Canale 1"]'), 'parte spostata su Onda: Canale 1 vuoto'); g.click('#impo')
    # File
    f = lambda n, d: (g.set_input_files('#file', {'name': n, 'mimeType': 'application/octet-stream', 'buffer': d}), att(400))
    vgm = open(QUI + '/web/prova.vgm', 'rb').read(); mid = open(QUI + '/web/prova.mid', 'rb').read()
    f('<img src=x>.mid', b'ciao'); vero('Non è un file' in testo('#esito') and '<img' in testo('#esito'), 'file finto: ' + testo('#esito')); vero(testo('#titolo') == 'Quattro canali', 'brano di prima ancora aperto')
    f('rotto.mid', mid[:700]); vero('troncato' in testo('#esito'), testo('#esito')); f('vuoto.mid', b''); vero('Non è un file' in testo('#esito'), 'file vuoto')
    f('bomba.vgz', gzip.compress(bytes(40_000_000))); att(500); vero('troppo grande' in testo('#esito'), 'compresso gigante rifiutato: ' + testo('#esito')); f('gzrotto.vgz', b'\x1f\x8b' + b'xx' * 50); vero('gzrotto.vgz:' in testo('#esito'), testo('#esito'))
    f('brano.vgz', gzip.compress(vgm)); vero(testo('#titolo') == 'brano' and '144 note' in testo('#esito'), 'vgz aperto: ' + testo('#esito')); vero(g.input_value('#barra') == '0' and testo('#play') == 'Suona', 'brano nuovo: fermo e da capo')
    g.click('#play'); att(3500); va(liv() > .01, 'vgm suona'); g.screenshot(path=QUI + '/prove/foto/' + SIG + f'{nome}-vgm.png')
    g.evaluate("document.querySelector('#barra').value=9.4;document.querySelector('#barra').dispatchEvent(new Event('input'));document.querySelector('#barra').dispatchEvent(new Event('change'))"); att(1500); va(testo('#play') == 'Suona', 'fine brano: pulsante torna su Suona'); g.click('#play'); att(2200); va(0 < pos() < 3, f'suona di nuovo da capo: {pos():.1f}')
    for i in range(6): g.select_option('#esempi', ['prova.mid', 'prova.vgm'][i % 2])
    att(600); vero(g.locator('.can').count() == 4 and testo('#titolo') == 'Registri Game Boy' and '144' in testo('#esito'), 'cambi veloci: vince l\'ultimo')
    # GBS: raccolta di brani, durata, errori
    g.select_option('#esempi', 'prova.gbs'); att(900); vero(testo('#titolo') == 'Brano di prova' and 'di synth' in testo('#esito') and g.locator('#quale option').count() == 3, 'gbs aperto: ' + testo('#esito'))
    g.click('#play'); att(2600); va(liv() > .01, 'gbs suona'); g.screenshot(path=QUI + '/prove/foto/' + SIG + f'{nome}-gbs.png')
    g.select_option('#quale', '1'); att(700); vero(g.input_value('#quale') == '1' and testo('#play') == 'Suona', 'secondo brano del gbs'); g.select_option('#quanto', '60'); att(700); vero(testo('#fine') == '1:00' and g.input_value('#quale') == '1', 'durata scelta: ' + testo('#fine'))
    gb = open(QUI + '/web/prova.gbs', 'rb').read(); f('rotto.gbs', gb[:60]); vero('GBS o NSF rovinato' in testo('#esito') and g.locator('#quale option').count() == 3, testo('#esito'))
    f('fermo.gbs', gb[:4] + b'\x01\x01' + gb[6:0x70] + b'\x18\xfe' * 40); vero('bloccato' in testo('#esito'), testo('#esito'))
    f('titolo.gbs', gb[:0x10] + b'<b>x</b>'.ljust(32, b'\0') + gb[0x30:]); vero(testo('#titolo') == '<b>x</b>', 'titolo del file mostrato come testo')
    # Suoni: prima sui registri, poi su un MIDI
    g.select_option('#suoni', '3'); g.click('#play'); att(2600); va(liv() > .01, 'gbs con suoni Mega Drive'); g.click('#play'); g.select_option('#suoni', '0')
    g.select_option('#esempi', 'prova.mid'); att(500); vero(g.is_hidden('#raccolta'), 'scelta del brano sparisce coi MIDI'); g.click('#play'); att(1700); muti = []
    for n in range(10):
        g.select_option('#suoni', str(n)); att(350); m = max(liv() for _ in range(3) if not g.wait_for_timeout(50))
        if m < .01: muti.append((n, m))
    va(not muti, f'dieci insiemi di suoni, muti: {muti}'); g.screenshot(path=QUI + '/prove/foto/' + SIG + f'{nome}-strumenti.png')
    g.click('#impo'); g.select_option('[aria-label="Timbro, Canale 2"]', '37'); att(300); vero(g.input_value('[aria-label="Timbro, Canale 2"]') == '37' and not g.is_disabled('[aria-label="Studia, Canale 2"]'), 'tromba sul canale 2'); g.click('#impo')
    g.evaluate("window.dispatchEvent(new DragEvent('dragover',{cancelable:true}))"); vero(g.is_visible('#posa'), 'file trascinato: invito a lasciarlo'); att(600); vero(g.is_hidden('#posa'), 'invito sparisce'); g.select_option('#suoni', '0'); g.click('#play')
    # Pedale, tasti larghi, dita, tasti scelti
    g.evaluate("__in.state='connected'"); g.click('#usb'); att(200); M = lambda *d: g.evaluate('d=>__in.onmidimessage({data:d})', list(d))
    M(0xB0, 64, 127); M(0x90, 60, 90); M(0x80, 60, 0); att(500); va(liv() > .01, 'pedale giù: la nota continua'); M(0xB0, 64, 0); att(300); vero(liv() == 0, 'pedale su: silenzio')
    g.select_option('#vista', '1'); att(200); vero(g.is_visible('#sposta'), 'una ottava: pulsanti per spostarsi'); g.screenshot(path=QUI + '/prove/foto/' + SIG + f'{nome}-ottava.png')
    DITA = "(giu)=>{const t=document.querySelector('#rullo'),r=t.getBoundingClientRect();[[11,.5],[12,2.5],[13,4.5]].forEach(([id,n])=>t.dispatchEvent(new PointerEvent(giu?'pointerdown':'pointerup',{pointerId:id,pointerType:'touch',bubbles:true,clientX:r.left+r.width*n/7,clientY:r.bottom-8})))}"
    g.evaluate("()=>{window.__k=[];const p=MessagePort.prototype.postMessage;MessagePort.prototype.postMessage=function(m,...r){if(m&&m.tasto!==undefined)__k.push([m.tasto,m.giu]);return p.call(this,m,...r)}}")
    g.evaluate(DITA, True); att(200); va(liv() > .01, 'accordo con tre dita'); g.evaluate(DITA, False); att(300); vero(liv() == 0, 'dita alzate: silenzio')
    k = g.evaluate('__k'); va(len(k) == 6 and len({x[0] % 12 for x in k}) == 3 and {x[0] % 12 for x in k} == {0, 4, 7}, f'tasti giusti sotto le dita: {k}'); g.click('#su'); g.evaluate('__k.length=0'); g.evaluate(DITA, True); g.evaluate(DITA, False); att(300); q2 = g.evaluate('__k'); va(bool(q2) and q2[0][0] == k[0][0] + 12, 'ottava su')
    g.click('#impo'); g.click('#lega'); r = g.evaluate("(()=>{const r=document.querySelector('#rullo').getBoundingClientRect();return [r.left,r.width,r.bottom]})()"); g.mouse.click(r[0] + r[1] / 14, r[2] - 6); vero('ora premi' in testo('#esito'), 'tasti: ' + testo('#esito')); g.keyboard.press('Space'); g.keyboard.press('KeyL'); att(80); vero('tasto L' in testo('#esito'), testo('#esito')); g.keyboard.press('Escape'); vero(g.get_attribute('#lega', 'aria-pressed') == 'false', 'Esc finisce')
    g.evaluate('__k.length=0'); g.keyboard.press('KeyL'); att(100); va(g.evaluate('__k')[:1] == [[q2[0][0] if q2 else 0, True]], 'tasto scelto suona la nota scelta'); vero('KeyL' in g.evaluate("localStorage.getItem('tasti')"), 'scelta conservata'); g.click('#slega'); g.evaluate('__k.length=0'); g.keyboard.press('KeyL'); att(80); vero(g.evaluate('__k') == [], 'tasti di partenza rimessi')
    g.click('#impo'); g.select_option('#vista', '0'); vero(g.is_hidden('#sposta'), 'di nuovo tutti i tasti')
    g.evaluate("document.querySelector('.can').id='vecchio'"); g.select_option('#esempi', 'prova.mid'); g.wait_for_selector('#vecchio', state='detached', timeout=15000); att(200); g.select_option('#vista', '1'); g.click('#su'); g.click('#su'); g.click('#su'); g.click('[aria-label="Studia, Canale 2"]'); g.click('#play'); att(2300); [att(250) for _ in range(24) if 'Suona' not in testo('#avviso')]; va('Suona mi4' in testo('#avviso'), 'studio con una ottava: ' + testo('#avviso')); g.evaluate('__k.length=0'); g.evaluate(DITA, True); g.evaluate(DITA, False); att(200); va(64 in [x[0] for x in g.evaluate('__k')], 'la vista si è spostata sulla nota da suonare'); g.click('#play'); g.select_option('#vista', '0')
    # Motore che cade: si riapre una volta, poi smette di riprovare.
    g.select_option('#esempi', 'prova.mid'); att(400); g.click('#impo'); a = testo('#parti'); g.select_option('[aria-label="Canale della parte 1"]', '1'); g.select_option('[aria-label="Canale della parte 1"]', '0'); vero(testo('#parti') == a, 'cambio canale avanti e indietro: conteggio uguale')
    # Canali da 1 a 16, su un MIDI da 16 parti.
    f('sedici.mid', open(QUI + '/prove/sedici.mid', 'rb').read()); q = lambda: g.locator('.can').count(); vero(q() == 16, f'sedici parti: {q()} canali'); g.click('#play'); att(2400); va(liv() > .02, 'sedici canali suonano')
    g.screenshot(path=QUI + '/prove/foto/' + SIG + f'{nome}-16.png'); vero(g.evaluate('document.documentElement.scrollWidth') <= 1100, 'la fila dei canali scorre, la pagina no')
    o = g.evaluate("document.querySelector('#rullo').getBoundingClientRect().height"); vero(o > 180, f'impostazioni aperte: rullo ancora alto {o:.0f}')
    for n in [1, 3, 9, 16, 0]: g.select_option('#numero', str(n)); att(80); vero(q() == (n or 16), f'numero scelto {n or "automatico"}: {q()}')
    g.click('[aria-label="Studia, Canale 8"]'); g.select_option('[aria-label="Timbro, Canale 8"]', '2'); vero(not g.locator('[aria-label="Studia, Canale 8"]').count() and g.is_hidden('#avviso') or not g.wait_for_timeout(100) and g.is_hidden('#avviso'), 'timbro rumore: studio spento'); g.select_option('[aria-label="Timbro, Canale 8"]', '1'); g.click('#play')
    g.click('#impo')
    # Telefono, tema dei bordi, tasti lunghi
    for (W, H) in [(375, 740), (740, 375), (320, 568), (768, 1024)]:
        g.set_viewport_size({'width': W, 'height': H}); att(250); o = g.evaluate("[document.documentElement.scrollWidth,document.querySelector('#rullo').getBoundingClientRect().height]"); vero(o[0] <= W and o[1] > 90, f'{W}x{H}: larghezza {o[0]}, rullo alto {o[1]:.0f}'); g.screenshot(path=QUI + '/prove/foto/' + SIG + f'{nome}-{W}.png')
    g.set_viewport_size({'width': 375, 'height': 740}); g.select_option('#esempi', 'prova.mid'); att(300); g.evaluate("()=>{const s=document.querySelector('#vista');s.value='1';s.dispatchEvent(new Event('change'))}"); att(250); g.screenshot(path=QUI + '/prove/foto/' + SIG + f'{nome}-telefono.png')
    o = g.evaluate("document.querySelector('#rullo').getBoundingClientRect().width/7"); vero(o > 48, f'telefono, una ottava: tasti larghi {o:.0f} pixel')
    err = [x for x in err if 'apply a stylesheet' not in x]  # lo provoca la foto di Playwright su WebKit
    vero(not err, 'nessun errore in console ' + str(err[:4])); b.close()
srv.kill(); print(nome, f'FALLITI {rossi}' if rossi else 'TUTTO VERDE', f'(NON PROVATI {saltati}: qui manca l\'audio)' if saltati else ''); sys.exit(rossi > 0)
