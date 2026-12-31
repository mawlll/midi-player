"""Rifa i video dimostrativi di MIDI Player: fonti/video/dimostrazione-{it,en}.mp4 e locandina-{it,en}.webp.

    python video.py            tutto, italiano e inglese
    python video.py it         una lingua sola
    python video.py monta      solo il montaggio, coi fotogrammi già fatti

Servono Docker (immagine midi-player-prove:1, dal Dockerfile in prove/ del programma) e ffmpeg con libx264 e libwebp.
Dall'ambiente: PROGRAMMA cartella del programma (di partenza ../../synth), LAVORO cartella dei fotogrammi
(di partenza una temporanea, circa 500 MB), IMMAGINE, FFMPEG.

Il programma è quello vero, senza modifiche. Cambia solo l'orologio: AudioContext, AudioWorkletNode e
requestAnimationFrame sono sostituiti da copie che avanzano a passi di 1/60 di secondo. A ogni passo voce.js rende
i campioni di quel sessantesimo, la pagina si disegna e si scatta. Nessun fotogramma perso, suono e immagini
hanno lo stesso orologio.
"""
import array, base64, json, os, pathlib, re, subprocess, sys, tempfile, wave
QUI = pathlib.Path(__file__).resolve().parent
FPS, HZ, L, A, STRISCIA, SCALA = 60, 48000, 1600, 900, 68, 1600 / 1150
# da: secondi del brano; dura: secondi di video; db: livello, per stare intorno a -18 LUFS in ogni scena.
SCENE = [
    dict(nome='cascata', brano='prova.mid', modo='0', da=-1.0, dura=10, db=-5.5, it='Le note scendono, i tasti si abbassano', en='Notes fall, keys go down'),
    dict(nome='canali', brano='prova-nes.vgm', modo='1', da=-.15, dura=7, db=-7, it='Una musica per NES, canale per canale', en='An NES tune, channel by channel'),
    dict(nome='spartito', brano='prova.mid', modo='2', da=1.55, dura=6.2, db=-5.5, it='Il primo brano, sul pentagramma', en='The first tune, as sheet music'),
    # Studio sul canale 2: `attesa` note in tempo, poi il brano aspetta per `pausa` secondi.
    dict(nome='studio', brano='prova.mid', modo='0', da=6.25, dura=7, db=-5, studia=1, velocita='75', attesa=4, pausa=2.0, it='Studia: il brano aspetta la nota giusta', en='Study: the tune waits for the right note'),
]
OROLOGIO = """(() => {
  const HZ = 48000, F = window.__film = { T: 0, resi: 0, suono: [], fila: [], proc: null };
  let porta; const registra = {};
  globalThis.sampleRate = HZ; Object.defineProperty(globalThis, 'currentTime', { get: () => F.resi / HZ });
  globalThis.AudioWorkletProcessor = class { constructor() { this.port = porta; } };
  globalThis.registerProcessor = (n, c) => { registra[n] = c; };
  globalThis.AudioContext = class { get currentTime() { return F.T; } state = 'running'; sampleRate = HZ; outputLatency = 0; baseLatency = 0; destination = {}; audioWorklet = { addModule: async () => {} }; async resume() {} };
  globalThis.AudioWorkletNode = class { constructor(c, n, o) {
    const mia = this.port = { onmessage: null, postMessage: d => sua.onmessage({ data: d }) }, sua = { onmessage: null, postMessage: d => mia.onmessage?.({ data: d }) };
    porta = sua; F.proc = new registra[n](o); } connect() {} };
  performance.now = () => F.T * 1000;
  globalThis.requestAnimationFrame = f => F.fila.push(f);
  F.passo = dt => { F.T += dt;
    while (F.resi < Math.round(F.T * HZ)) { const b = new Float32Array(128); F.proc?.process([], [[b, new Float32Array(128)]]); F.resi += 128; F.suono.push(b); }
    F.disegna(); };
  F.disegna = () => { const q = F.fila; F.fila = []; for (const f of q) f(F.T * 1000); };
  // Campioni da inizio per n, come float a 32 bit in base64.
  F.prendi = (inizio, n) => { const t = new Float32Array(F.suono.length * 128); F.suono.forEach((b, i) => t.set(b, i * 128)); const u = new Uint8Array(t.slice(inizio, inizio + n).buffer); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(s); };
  // Che cosa aspetta il motore: letto dagli stessi numeri che usa la pagina.
  F.stato = () => { const e = F.proc.e, p = F.q ??= e.blood_alloc(88, 16) >>> 0; e.sy_mot_stato(F.proc.h, p, 11); const s = new Float64Array(e.memory.buffer, p, 11), k = []; if (s[2]) for (let i = 0; i < 128; i++) if (Math.floor(s[6 + (i >> 5)] / 2 ** (i & 31)) & 1) k.push(i); return { pos: s[0], ferma: s[2], aspetta: k }; };
})();
"""
TASTI = ['KeyZ', 'KeyS', 'KeyX', 'KeyD', 'KeyC', 'KeyV', 'KeyG', 'KeyB', 'KeyH', 'KeyN', 'KeyJ', 'KeyM', 'KeyQ', 'Digit2', 'KeyW', 'Digit3', 'KeyE', 'KeyR', 'Digit5', 'KeyT', 'Digit6', 'KeyY', 'Digit7', 'KeyU']


def gira(arg):
    """Una scena, dentro il contenitore: fotogrammi PNG, suono WAV, registro JSON."""
    from playwright.sync_api import sync_playwright
    lingua, s = arg; dove = pathlib.Path('/lavoro') / lingua / s['nome']; dove.mkdir(parents=True, exist_ok=True)
    for f in dove.glob('*.png'): f.unlink()
    web = pathlib.Path('/programma/web'); tipi = dict(html='text/html', js='text/javascript', css='text/css', wasm='application/wasm', svg='image/svg+xml')
    def servi(r):
        n = r.request.url.split('/', 3)[3].split('?')[0] or 'index.html'; f = web / n
        if re.fullmatch(r'[a-z0-9_-]+\.[a-z]+', n) and f.is_file(): r.fulfill(body=f.read_bytes(), content_type=tipi.get(n.split('.')[-1], 'application/octet-stream'))
        else: r.fulfill(status=404, body='')
    with sync_playwright() as p:
        b = p.chromium.launch(args=['--font-render-hinting=none', '--disable-lcd-text'])
        # La riga di testo, col carattere del sito.
        c = b.new_context(viewport={'width': L, 'height': STRISCIA}); g = c.new_page()
        car = base64.b64encode(pathlib.Path('/caratteri/barlow-latin-500-normal.woff2').read_bytes()).decode()
        g.set_content(f'<style>@font-face{{font-family:B;src:url(data:font/woff2;base64,{car})}}body{{margin:0;height:{STRISCIA}px;background:#151517;color:#eeefee;font:500 36px/{STRISCIA}px B;padding-left:20px;box-sizing:border-box}}</style>{s[lingua]}')
        g.evaluate('document.fonts.ready'); g.screenshot(path=str(dove / 'riga.png')); c.close()
        c = b.new_context(viewport={'width': round(L / SCALA), 'height': round((A - STRISCIA) / SCALA)}, device_scale_factor=SCALA, locale={'it': 'it-IT', 'en': 'en-GB'}[lingua], service_workers='block')
        g = c.new_page(); errori = []; g.on('pageerror', lambda x: errori.append(str(x)))
        c.route('**/*', servi); c.add_init_script(OROLOGIO + '(() => {' + (web / 'voce.js').read_text('utf-8') + '})();')
        c.add_init_script(f"localStorage.setItem('lingua', '{lingua}')")
        g.goto('http://127.0.0.1/'); g.wait_for_selector('#play:enabled')
        if s['brano'] != 'prova.mid':
            t = g.inner_text('#titolo'); g.select_option('#esempi', s['brano']); g.wait_for_function('t => document.querySelector("#titolo").textContent !== t', arg=t, polling=50)
        g.select_option('#modo', s['modo'])
        if 'velocita' in s: g.click('#impo'); g.select_option('#velocita', s['velocita']); g.click('#impo')
        if 'studia' in s: g.locator('.can').nth(s['studia']).locator('button').nth(1).click()
        g.evaluate("""async da => { const F = __film; document.querySelector('#play').click(); for (let i = 0; i < 20; i++) await new Promise(r => setTimeout(r));
          const b = document.querySelector('#barra'); b.min = -2; b.value = da; b.dispatchEvent(new Event('input')); b.dispatchEvent(new Event('change')); b.min = 0; document.activeElement?.blur(); F.passo(0); }""", s['da'])
        g.mouse.move(0, 0)
        n = round(s['dura'] * FPS); registro = []; giu = {}; fermate = 0; dal = None
        inizio = g.evaluate('Math.round(__film.T * 48000)')
        for i in range(n):
            st = g.evaluate('i => { if (i) __film.passo(1 / 60); return __film.stato(); }', i)
            fatto = None
            for k in [k for k, f in giu.items() if i >= f]: del giu[k]; g.evaluate("c => dispatchEvent(new KeyboardEvent('keyup', { code: c }))", TASTI[k - 60])
            if st['aspetta'] and 'studia' in s:
                if dal is None: dal = i; fermate += 1
                if i - dal >= (s['pausa'] * FPS if fermate == s['attesa'] + 1 else 0):
                    for k in st['aspetta']: g.evaluate("c => dispatchEvent(new KeyboardEvent('keydown', { code: c }))", TASTI[k - 60]); giu[k] = i + 11
                    fatto = st['aspetta']; dal = None
            if fatto: g.evaluate('__film.disegna()')
            registro.append([i, round(st['pos'], 4), st['aspetta'], fatto])
            g.screenshot(path=str(dove / f'{i:04d}.png'), scale='device')
        x = array.array('f'); x.frombytes(base64.b64decode(g.evaluate('([a, n]) => __film.prendi(a, n)', [inizio, n * HZ // FPS])))
        # Bordi sfumati, così il taglio non schiocca.
        su, via = int(.02 * HZ), int((.6 if s is SCENE[-1] or s['nome'] == SCENE[-1]['nome'] else .12) * HZ)
        for i in range(su): x[i] *= i / su
        for i in range(via): x[-1 - i] *= i / via
        with wave.open(str(dove / 'suono.wav'), 'wb') as w:
            w.setnchannels(1); w.setsampwidth(2); w.setframerate(HZ); w.writeframes(array.array('h', [round(max(-1, min(1, v)) * 32767) for v in x]).tobytes())
        (dove / 'registro.json').write_text(json.dumps(registro)); b.close()
        print(lingua, s['nome'], n, 'fotogrammi, picco', round(max(map(abs, x)), 3), 'errori', errori, flush=True)
        if errori: raise SystemExit(1)


def monta(lingua, lavoro):
    ff = os.environ.get('FFMPEG', 'ffmpeg'); base = lavoro / lingua; esce = QUI / 'fonti' / 'video'; esce.mkdir(parents=True, exist_ok=True)
    ing, filtro = [], ''
    for s in SCENE: ing += ['-framerate', str(FPS), '-i', str(base / s['nome'] / '%04d.png'), '-i', str(base / s['nome'] / 'riga.png'), '-i', str(base / s['nome'] / 'suono.wav')]
    for i in range(len(SCENE)): filtro += f'[{i * 3 + 1}:v]format=rgb24[r{i}];[{i * 3}:v]format=rgb24,pad={L}:{A}:0:{STRISCIA}[f{i}];[f{i}][r{i}]overlay=0:0:format=gbrp[v{i}];'
    filtro += ''.join(f'[{i * 3 + 2}:a]volume={s["db"]}dB[a{i}];' for i, s in enumerate(SCENE)) + ''.join(f'[v{i}][a{i}]' for i in range(len(SCENE))) + f'concat=n={len(SCENE)}:v=1:a=1[v][a];[v]scale=out_color_matrix=bt709:out_range=tv:flags=accurate_rnd+full_chroma_int,format=yuv420p,setparams=color_primaries=bt709:color_trc=bt709:colorspace=bt709[vv]'
    mp4 = esce / f'dimostrazione-{lingua}.mp4'
    subprocess.run([ff, '-v', 'error', '-y', *ing, '-filter_complex', filtro, '-map', '[vv]', '-map', '[a]', '-c:v', 'libx264', '-preset', 'veryslow', '-tune', 'animation', '-crf', '21', '-profile:v', 'high', '-g', '300',
                    '-c:a', 'aac', '-b:a', '128k', '-ac', '1', '-map_metadata', '-1', '-fflags', '+bitexact', '-flags:v', '+bitexact', '-flags:a', '+bitexact', '-movflags', '+faststart', str(mp4)], check=True)
    # Locandina: un fotogramma della prima scena, col suo testo.
    subprocess.run([ff, '-v', 'error', '-y', '-i', str(base / 'cascata' / '0255.png'), '-i', str(base / 'cascata' / 'riga.png'), '-filter_complex', f'[0:v]format=rgb24,pad={L}:{A}:0:{STRISCIA}[f];[f][1:v]overlay=0:0:format=gbrp',
                    '-frames:v', '1', '-c:v', 'libwebp', '-quality', '86', '-compression_level', '6', '-map_metadata', '-1', '-fflags', '+bitexact', str(esce / f'locandina-{lingua}.webp')], check=True)
    print(mp4.name, mp4.stat().st_size, 'byte, locandina', (esce / f'locandina-{lingua}.webp').stat().st_size, 'byte')


if __name__ == '__main__':
    scelte = sys.argv[1:]; lingue = [x for x in scelte if x in ('it', 'en')] or ['it', 'en']
    if 'dentro' in scelte:
        from multiprocessing import Pool
        solo = os.environ.get('SCENA'); lavori = [(l, s) for l in lingue for s in SCENE if not solo or s['nome'] == solo]
        with Pool(4) as p: p.map(gira, lavori, chunksize=1)
        sys.exit()
    lavoro = pathlib.Path(os.environ.get('LAVORO') or pathlib.Path(tempfile.gettempdir()) / 'midi-player-video').resolve(); lavoro.mkdir(parents=True, exist_ok=True)
    if 'monta' not in scelte:
        programma = pathlib.Path(os.environ.get('PROGRAMMA') or QUI / '../../synth').resolve()
        # system-ui dentro il contenitore cadrebbe su un carattere cinese: si indica Liberation Sans.
        (lavoro / 'fonts.conf').write_text('<?xml version="1.0"?><!DOCTYPE fontconfig SYSTEM "fonts.dtd"><fontconfig>' + ''.join(f'<match target="pattern"><test name="family"><string>{a}</string></test><edit name="family" mode="assign" binding="strong"><string>{z}</string></edit></match>' for a, z in [('system-ui', 'Liberation Sans'), ('sans-serif', 'Liberation Sans'), ('monospace', 'Liberation Mono')]) + '</fontconfig>')
        subprocess.run(['docker', 'run', '--rm', '--init', '--network', 'none', '--ipc=host', '--cpus', '6', '--name', 'midi-player-video', '-u', 'root', '-e', 'SCENA', '-v', f'{programma}:/programma:ro', '-v', f'{QUI / "video.py"}:/video.py:ro', '-v', f'{QUI / "fonti/caratteri"}:/caratteri:ro',
                        '-v', f'{lavoro / "fonts.conf"}:/etc/fonts/local.conf:ro', '-v', f'{lavoro}:/lavoro', '--entrypoint', 'python3', os.environ.get('IMMAGINE', 'midi-player-prove:1'), '/video.py', 'dentro', *lingue], check=True)
    if not os.environ.get('SCENA'):
        for l in lingue: monta(l, lavoro)
