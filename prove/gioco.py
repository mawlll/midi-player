# Il gioco in un browser vero: python gioco.py chromium|firefox|webkit
import os, sys, subprocess, time, glob, shutil, pathlib
from playwright.sync_api import sync_playwright
QUI = pathlib.Path(__file__).resolve().parent.parent; nome = sys.argv[1]; rossi = 0; saltati = 0; FERMO = False; PORTA = os.environ.get('PORTA4', '8104'); U = f'http://127.0.0.1:{PORTA}/'
os.makedirs(QUI / 'prove/foto', exist_ok=True)
def vero(c, m):
    global rossi
    print('ok   ' if c else 'ROSSO', nome, m, flush=True); rossi += not c
def va(c, m):  # controlli che hanno bisogno di una scheda audio
    global saltati
    if FERMO: saltati += 1
    else: vero(c, m)
nodo = shutil.which('node') or (glob.glob('/pwlib/playwright/driver/node') + glob.glob('/usr/**/playwright/driver/node', recursive=True))[0]
srv = subprocess.Popen([nodo, str(QUI / 'avvia.mjs')], stdout=subprocess.DEVNULL, env={**os.environ, 'PORTA': PORTA, 'TETTO': '5000', 'ACCESSO': 'no'}); time.sleep(1)
# Un giocatore dentro la pagina: guarda la barra del tempo e preme i tasti del computer all'istante giusto, più uno scarto voluto.
ROBOT = """async([canale,scarto,fino])=>{const {caricaMotore}=await import('./motore.js'),m=await caricaMotore(),r=m.apri(new Uint8Array(await (await fetch('prova.mid')).arrayBuffer())),n=[];for(let i=0;i<r.n;i++){const o=i*8;if(r.note[o+4]===canale&&!r.note[o+7])n.push([r.note[o],r.note[o+2]])}
 const C=['KeyZ','KeyS','KeyX','KeyD','KeyC','KeyV','KeyG','KeyB','KeyH','KeyN','KeyJ','KeyM','KeyQ','Digit2','KeyW','Digit3','KeyE','KeyR','Digit5','KeyT','Digit6','KeyY','Digit7','KeyU','KeyI','Digit9','KeyO','Digit0','KeyP'],barra=document.querySelector('#barra'),base=+document.querySelector('#base').value;let i=0,era=-1,fuori=0,ini=performance.now();
 while(i<n.length&&performance.now()-ini<fino*1000){await new Promise(requestAnimationFrame);const p=+barra.value;if(p<era){/* ripartito */}era=p;while(i<n.length&&p>=n[i][0]+scarto&&(p>0||n[i][0]+scarto<=0&&document.querySelector('#play').textContent&&window.__via)){let d=n[i][1]-base;while(d>28)d-=12;const c=C[d];if(c){dispatchEvent(new KeyboardEvent('keydown',{code:c,bubbles:true}));setTimeout(()=>dispatchEvent(new KeyboardEvent('keyup',{code:c,bubbles:true})),40)}else fuori++;i++}if(p>0)window.__via=true}return [i,n.length,fuori]}"""
with sync_playwright() as p:
    args = {'args': ['--autoplay-policy=no-user-gesture-required']} if nome == 'chromium' else {}
    b = getattr(p, nome).launch(**args); c = b.new_context(locale='it-IT', viewport={'width': 1100, 'height': 760}); g = c.new_page(); err = []
    g.on('pageerror', lambda x: err.append(str(x))); g.on('console', lambda m: err.append(m.text) if m.type == 'error' and 'apply a stylesheet' not in m.text else None)
    testo = lambda s: g.inner_text(s); foto = lambda n: g.screenshot(path=str(QUI / f'prove/foto/gioco-{nome}-{n}.png')); pos = lambda: float(g.eval_on_selector('#barra', 'e=>e.value'))
    voci = lambda: dict(g.evaluate("[...document.querySelectorAll('#giocoVoci div')].map(d=>[d.firstChild.textContent,d.lastChild.textContent])"))
    g.goto(U); g.wait_for_selector('#gioca:enabled'); g.click('#play'); g.wait_for_timeout(1500); a = pos(); g.wait_for_timeout(500); FERMO = nome == 'firefox' and pos() == a; g.click('#play')
    g.click('#gioca'); vero(g.is_visible('#giocoScelta') and g.locator('#giocoTraccia option').count() >= 3, 'scelta della traccia: ' + ' | '.join(g.locator('#giocoTraccia option').all_inner_texts())); foto('scelta')
    g.select_option('#giocoTraccia', 'c1'); vero(g.is_checked('#giocoOttave') and '41 note su 46' in testo('#giocoTasti'), testo('#giocoTasti')); g.click('#giocoVia'); g.wait_for_selector('#giocoConto'); vero(testo('#gioca') == 'Smetti' and g.is_disabled('#barra') and g.is_disabled('#velocita') and g.is_hidden('#giocoScelta'), 'partita: barra e velocità ferme')
    # Lo spartito mostra la traccia in gioco, non quella studiata prima.
    g.click('#gioca'); g.wait_for_selector('#giocoConto', state='hidden'); g.select_option('#modo', '2'); g.click('#gioca'); g.click('#giocoVia'); g.wait_for_timeout(700); foto('spartito'); vero(not err, 'partita in vista Spartito'); g.select_option('#modo', '0')
    if not FERMO:
        # Da capo più volte di fila mentre suona: nessuna nota segnata mancata per sbaglio.
        g.wait_for_timeout(3000); male = 0
        for _ in range(12): g.click('#capo'); g.wait_for_timeout(250); male += 'Mancata' in testo('#giocoConto'); g.wait_for_timeout(1900)
        vero(male == 0, f'Da capo 12 volte: partita ripulita ogni volta ({male} sbagliate)'); g.click('#capo'); g.wait_for_timeout(200); g.evaluate('window.__via=false')
        x = g.evaluate(ROBOT, [1, 0, 25]); foto('partita') if g.is_visible('#giocoConto') else None
        g.wait_for_selector('#giocoEsito', timeout=20000); v = voci(); foto('esito'); pr = int(v['Precisione'][:-1]); vero(x[0] == x[1] == 46 and pr >= 85 and v['Note prese'] == '46/46', f"giocatore a tempo: {testo('#giocoPunti')}, {v}")
        g.wait_for_timeout(300); vero(testo('#play') == 'Suona' and testo('#gioca') == 'Gioca' and g.is_enabled('#barra'), 'alla fine il brano si ferma e i comandi tornano')
        # In ritardo di 120 millesimi: meno punti, e lo dice. Il primato resta quello di prima.
        g.click('#giocoVia'); g.wait_for_timeout(200); g.evaluate('window.__via=false'); g.evaluate(ROBOT, [1, .12, 25]); g.wait_for_selector('#giocoEsito', timeout=20000); w = voci(); vero(int(w['Precisione'][:-1]) < pr - 10 and 'ritardo' in testo('#giocoNota') and f'primato è {pr}%' in testo('#giocoNota'), f"in ritardo: {testo('#giocoPunti')}. {testo('#giocoNota')}")
        # Fermo: tutte mancate.
        g.click('#giocoVia'); g.wait_for_timeout(5000); foto('mancate'); vero('Mancata' in testo('#giocoConto') and 'Punti 0' in testo('#giocoConto'), 'senza toccare niente: ' + testo('#giocoConto'))
        g.click('#capo'); g.wait_for_timeout(700); vero('Mancata' not in testo('#giocoConto'), 'Da capo ricomincia la partita: ' + testo('#giocoConto'))
        g.click('#play'); g.wait_for_timeout(300); a = pos(); g.wait_for_timeout(400); vero(pos() == a and testo('#gioca') == 'Smetti', 'pausa: la partita aspetta'); g.click('#play')
    g.click('#gioca'); g.wait_for_timeout(300); vero(g.is_hidden('#giocoConto') and testo('#gioca') == 'Gioca' and g.is_enabled('#velocita'), 'smettere: tutto torna com\'era')
    g.click('#gioca'); g.click('#giocoVia'); g.wait_for_timeout(400); g.select_option('#esempi', 'prova.gbs'); g.wait_for_timeout(1500); vero(g.is_hidden('#giocoConto') and testo('#gioca') == 'Gioca', 'altro brano aperto: la partita finisce'); g.click('#gioca'); vero(g.locator('#giocoTraccia option').count() >= 1, 'anche i brani Game Boy hanno tracce: ' + ' | '.join(g.locator('#giocoTraccia option').all_text_contents())); g.click('#giocoChiudi'); vero(g.is_hidden('#giocoScelta'), 'chiuso')
    for W, H in [(320, 568), (740, 375)]:
        m = b.new_context(locale='en-US', viewport={'width': W, 'height': H}).new_page(); m.on('pageerror', lambda x: err.append(str(x))); m.goto(U); m.wait_for_selector('#gioca:enabled'); m.click('#gioca'); m.locator('#giocoVia').scroll_into_view_if_needed(); o = m.evaluate("(()=>{const r=document.querySelector('#giocoVia').getBoundingClientRect(),e=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return [document.documentElement.scrollWidth,e?.id,document.querySelector('#giocoScelta').getBoundingClientRect().height]})()"); vero(o[0] <= W and o[1] == 'giocoVia' and o[2] > 90, f'{W}x{H}: si può iniziare, riquadro alto {o[2]:.0f}'); m.screenshot(path=str(QUI / f'prove/foto/gioco-{nome}-{W}.png')); m.close()
    vero(not err, f'nessun errore: {err[:3]}'); b.close()
srv.kill(); print(nome, (f'saltati {saltati}, manca la scheda audio; ' if saltati else '') + (f'FALLITI {rossi}' if rossi else 'TUTTO VERDE')); sys.exit(rossi > 0)
