// Tutti i testi del sito. Italiano e inglese hanno la stessa forma: stesso ordine, stesse chiavi, stesse lunghezze.
// Le sezioni di novita/news sono vuote: le riempie genera.mjs dal CHANGELOG.md.
const it = {
  titolo: 'MIDI Player',
  descrizione: 'Apre file MIDI e musiche per Game Boy, NES, Master System e Mega Drive: le note scendono su una tastiera, ogni canale si vede da solo e il brano aspetta mentre lo studi.',
  menu: { pagine: 'Pagine', luce: 'Tema scuro', altra: 'English', salta: 'Vai al contenuto' },
  home: {
    h1: 'Le note cadono sui tasti, canale per canale',
    sotto: 'Apri un MIDI o la musica di una vecchia console, guarda quali tasti si abbassano e suona la tua parte. Il brano aspetta che tu prenda la nota giusta.',
    azione: 'Apri il programma',
    seconda: 'Installalo sul computer',
    suona: 'Suona',
    ferma: 'Ferma',
    invito: 'La tastiera qui sotto suona: toccala',
    invitoTasti: 'Dopo un clic valgono anche i tasti Z-M e Q-P del computer',
    tastiera: 'Tastiera suonabile: con i tasti del computer, due ottave da Z a M e da Q a P',
    blocchi: [
      { id: 'video', titolo: 'Guardalo mentre suona', testo: 'Le note che scendono, le onde dei canali, lo spartito e il brano che aspetta il tasto giusto. Immagini e suono vengono dal programma.', immagine: 'video' },
      { id: 'canali', titolo: 'Quattro canali, uno alla volta', testo: 'Un Game Boy ha due onde quadre, un’onda disegnata e un rumore. La vista Canali mostra la forma d’onda, il volume e la nota di ciascuno mentre suona. Puoi mettere muti gli altri e ascoltare solo il basso.', immagine: 'canali' },
      { id: 'studio', titolo: 'Il brano aspetta la tua nota', testo: 'Scegli la mano destra o la sinistra: il programma suona l’altra e si ferma finché non premi il tasto giusto. Poi ti dice in quali battute sbagli e te le fa ripetere finché non ne escono due di fila pulite.', immagine: 'studio' },
      { id: 'spartito', titolo: 'Lo stesso brano sul pentagramma', testo: 'Dai file MIDI ricava un doppio pentagramma che scorre insieme alla musica. I ritmi sono arrotondati: serve a orientarsi, non sostituisce un’edizione stampata.', immagine: 'spartito' },
      { id: 'telefono', titolo: 'Sul telefono, con una o due ottave', testo: 'Mostra solo una o due ottave e i tasti diventano larghi abbastanza per le dita. Aggiunta alla schermata iniziale, la pagina funziona anche senza rete dopo la prima visita.', immagine: 'telefono' },
      { id: 'libero', titolo: 'Gratis, con il codice aperto', testo: 'Non serve un account. I file che apri restano nel tuo browser. Il codice è pubblico con licenza GPL-3.0 e il programma gira anche sul tuo computer, senza internet.' },
    ],
  },
  pagine: [
    {
      slug: 'funzioni', menu: 'Funzioni', titolo: 'Che cosa ci puoi fare', sotto: 'Guardare, ascoltare, studiare una mano alla volta, registrare',
      sezioni: [
        { titolo: 'Tre modi di vedere un brano', testo: ['Si cambia vista mentre la musica suona.'], elenco: [
          ['Cascata', 'Le note scendono sulla tastiera, con un colore per canale. Con le mani divise, il colore dice la mano.'],
          ['Canali', 'Forma d’onda dal vivo, volume e nota di ogni canale.'],
          ['Spartito', 'Doppio pentagramma che scorre, solo per i file MIDI.'],
        ], immagine: 'cascata' },
        { titolo: 'Studiare un passaggio', testo: ['Il conto delle note giuste e sbagliate si tiene per ogni brano, battuta per battuta. Resta nel tuo browser.'], elenco: [
          ['Mani', 'Tu suoni la destra o la sinistra, il programma suona l’altra. Se il brano ha due parti, una per mano; altrimenti le note si dividono secondo quello che una mano raggiunge, o al tasto che scegli.'],
          ['Studia', 'Su qualsiasi formato puoi scegliere uno o più canali da suonare tu.'],
          ['Battute difficili', 'Un pulsante ripete quelle dove sbagli di più. Si passa alla successiva dopo due giri senza errori.'],
          ['Velocità', 'Da 25 a 150 per cento, senza cambiare l’altezza delle note.'],
          ['Ripetizione', 'Segni un inizio e una fine e quel tratto gira da solo.'],
          ['Metronomo', 'Con una battuta a vuoto prima di partire, se la vuoi.'],
          ['Scritte sulle note', 'Il nome della nota, il dito suggerito o tutti e due. Le dita sono calcolate, non le ha scelte un insegnante.'],
        ], immagine: 'studio' },
        { titolo: 'Con che cosa si suona', testo: ['Il programma non ascolta dal microfono: un pianoforte acustico non si può usare.'], elenco: [
          ['Tastiere MIDI e pianoforti digitali', 'Via USB, o Bluetooth se il sistema li abbina. Il pedale di risonanza funziona. Serve Chrome, Edge o Firefox: Safari non gestisce le tastiere MIDI.'],
          ['Tasti del computer', 'Due ottave già pronte. Dalle Impostazioni puoi assegnare qualsiasi tasto a qualsiasi nota.'],
          ['Mouse e dita', 'Sulla tastiera disegnata in fondo allo schermo.'],
        ] },
        { titolo: 'Suoni', testo: ['Dieci serie: Game Boy, NES, Master System, Mega Drive, Commodore 64, Super Nintendo, PC Engine, Atari 2600, sala giochi e strumenti musicali. L’ultima segue gli strumenti indicati nel file MIDI.', 'Per ogni canale puoi anche scegliere uno fra 46 suoni. Sono tutti calcolati, senza registrazioni. Gli strumenti sono imitazioni: un pianoforte vero suona meglio.'] },
        { titolo: 'Salvare', testo: ['Quello che suoni si registra e si salva come file MIDI. Un brano fino a 20 minuti, alla velocità scelta, si salva come WAV mono a 48 kHz.'] },
      ],
    },
    {
      slug: 'formati', menu: 'Formati', titolo: 'Quali file si aprono', sotto: 'MIDI, VGM, GBS e NSF, fino a 16 MB per file',
      sezioni: [
        { titolo: 'I quattro formati', testo: ['Un MIDI contiene note. Un VGM contiene i comandi mandati al circuito sonoro della console. GBS e NSF contengono il programma che produceva la musica: qui lo esegue un processore emulato.'], elenco: [
          ['.mid e .midi', 'Formati 0 e 1, con cambi di tempo e di misura, fino a 200.000 note.'],
          ['.vgm e .vgz', 'Game Boy, NES, Master System, Game Gear e Mega Drive.'],
          ['.gbs', 'Programmi musicali per Game Boy. Scegli il brano e per quanto suonarlo, da 1 a 10 minuti.'],
          ['.nsf', 'Programmi musicali per NES, con la stessa scelta di brano e durata.'],
        ] },
        { titolo: 'I circuiti emulati', testo: ['Con VGM, GBS e NSF senti il circuito della console ricostruito nel programma. Se preferisci, puoi dare a ogni canale un altro suono.'], elenco: [
          ['Game Boy, 4 canali', 'Due onde quadre, un’onda programmabile, un rumore.'],
          ['NES, 5 canali', 'Due onde quadre, un triangolo, un rumore, un canale di campioni.'],
          ['Master System e Game Gear, 4 canali', 'Tre onde quadre e un rumore.'],
          ['Mega Drive, 10 canali', 'Sei voci FM, la sesta usata anche per i campioni, più tre onde quadre e un rumore.'],
        ], immagine: 'canali' },
        { titolo: 'Che cosa non si apre', testo: ['Quando un file non va bene, il programma lo dice e spiega il motivo.'], elenco: [
          ['MIDI formato 2', 'Non gestito.'],
          ['NSF per Famicom Disk System', 'Non si aprono.'],
          ['NSF con circuiti aggiunti', 'Si aprono, ma i canali del circuito in più nella cartuccia restano muti.'],
          ['VGM di altre macchine', 'Si aprono solo quelli delle console elencate qui sopra.'],
          ['MP3 e video', 'Non contengono note, quindi non c’è niente da far scendere sulla tastiera.'],
        ] },
        { titolo: 'Se non hai un file sottomano', testo: ['Nel menu Brani di prova ce ne sono sette: un MIDI, quattro VGM, un GBS e un NSF. Sono stati scritti per questo progetto, non vengono da giochi.'] },
      ],
    },
    {
      slug: 'installazione', menu: 'Installazione', titolo: 'Installarlo sul computer', sotto: 'Serve Node.js oppure Docker. Per provarlo e basta, è già aperto nel browser',
      sezioni: [
        { titolo: 'Che cosa serve', testo: ['Node.js 20 o più recente, su Windows, macOS o Linux. Le prove automatiche girano con le versioni 22 e 24. Non c’è altro da installare e niente da compilare.', 'I comandi usano Git per scaricare il codice. Senza Git, scarica lo ZIP dalla pagina del progetto su GitHub, aprilo ed esegui i comandi nella sua cartella.'] },
        { titolo: 'Windows, macOS e Linux', testo: ['Il primo riquadro scarica e avvia il programma: lascia aperta la finestra e vai a http://127.0.0.1:8097.', 'Il secondo è facoltativo e aggiunge un’icona. Apri un altro terminale nella cartella midi-player, oppure chiudi il programma con Ctrl-C, ed esegui il comando. Da lì in poi basta l’icona: accende lei il programma, senza lanciare prima node avvia.mjs.', 'L’icona apre una finestra sua se trova Edge, Chrome, Brave o Chromium; altrimenti usa il browser predefinito. Lascia la cartella midi-player dov’è: l’icona punta lì.'], codice: [
          { sistema: 'Scarica e avvia', comando: 'git clone https://github.com/mawlll/midi-player.git\ncd midi-player\nnode avvia.mjs' },
          { sistema: 'Aggiungi l’icona, dalla cartella midi-player', comando: 'node installa.mjs' },
        ], elenco: [
          ['Icona su Windows', 'Sul Desktop e nel menu Start'],
          ['Icona su macOS', 'Nella cartella Applicazioni del tuo utente, ~/Applications'],
          ['Icona su Linux', 'Nel menu delle applicazioni'],
        ] },
        { titolo: 'Docker', testo: ['Su processori x86-64 o ARM64. Il programma risponde a http://127.0.0.1:8097, solo da quel computer, e riparte da solo insieme a Docker.'], codice: [
          { sistema: 'Avvia', comando: 'git clone https://github.com/mawlll/midi-player.git\ncd midi-player\ndocker compose up -d --build' },
        ] },
        { titolo: 'Dopo l’installazione', testo: [], parti: [
          { titolo: 'Se la porta 8097 è occupata', testo: ['Scegline un’altra con la variabile PORTA.', 'Con Docker crea un file di nome .env nella cartella midi-player con la sola riga PORTA=9000, poi esegui il comando. Vale su ogni sistema e resta anche dopo un aggiornamento.'], codice: [
            { sistema: 'Windows, PowerShell', comando: '$env:PORTA = 9000\nnode avvia.mjs' },
            { sistema: 'macOS e Linux', comando: 'PORTA=9000 node avvia.mjs' },
            { sistema: 'Docker, dopo aver creato .env', comando: 'docker compose up -d' },
          ] },
          { titolo: 'Aggiornare', testo: ['Chiudi il programma ed esegui i comandi nella cartella midi-player.', 'Se su un Mac con Apple Silicon l’icona viene dalla versione 1.0.0, ripeti node installa.mjs: quella vecchia poteva aprire il browser con minuti di ritardo.'], codice: [
            { sistema: 'Con Node.js', comando: 'git pull\nnode avvia.mjs' },
            { sistema: 'Con Docker', comando: 'git pull\ndocker compose up -d --build' },
          ] },
          { titolo: 'Togliere', testo: ['Esegui il comando nella cartella midi-player, poi cancella la cartella.', 'Se usavi l’icona, con la cartella se ne vanno anche i progressi salvati nella sua finestra. Se usavi il browser, cancella i dati del sito 127.0.0.1 dalle sue impostazioni.'], codice: [
            { sistema: 'Togli l’icona', comando: 'node installa.mjs --togli' },
            { sistema: 'Togli il container e la sua immagine', comando: 'docker compose down --rmi all' },
          ] },
          { titolo: 'Metterlo su un tuo server', testo: ['La cartella web è un sito statico: va bene qualsiasi server web. Fuori dal tuo computer serve HTTPS, altrimenti il browser non avvia l’audio.'] },
        ] },
      ],
    },
    {
      slug: 'limiti', menu: 'Limiti', titolo: 'Che cosa non fa e che cosa non è provato', sotto: 'Da leggere prima di contarci per una lezione',
      sezioni: [
        { titolo: 'Lo spartito è approssimato', testo: ['I ritmi sono arrotondati a sedicesimi e terzine. Un MIDI suonato a mano viene scritto solo a grandi linee.', 'C’è una voce sola per mano: una nota tenuta si accorcia se la stessa mano ne suona un’altra.', 'Spartito e mani divise funzionano solo con i file MIDI.'], immagine: 'spartito' },
        { titolo: 'Le dita sono un calcolo', testo: ['Il programma cerca la strada più comoda da una nota all’altra. Non conosce la tua mano e non sostituisce un insegnante.'] },
        { titolo: 'MIDI', testo: ['Se una parte cambia strumento a metà brano, il cambio viene ignorato: conta il primo.'] },
        { titolo: 'Musiche per console', testo: ['VGM, GBS e NSF sono stati provati con file scritti per questo progetto, non con file di giochi in commercio. Alcuni potrebbero suonare male o non partire.', 'I programmi GBS che si basano sugli interrupt possono non suonare.'] },
        { titolo: 'Tastiere MIDI', testo: ['Le prove automatiche usano una tastiera MIDI simulata. Non c’è un elenco di marche e modelli provati: se la tua non viene vista, segnalalo su GitHub con il modello e il browser.'] },
        { titolo: 'Browser', testo: ['La pagina viene provata in automatico con Chromium, Firefox e WebKit, il motore di Safari, ma non con Safari vero né su telefoni veri.', 'In Firefox le prove che richiedono l’audio vengono saltate quando la macchina di prova non ne ha.', 'Safari non gestisce le tastiere MIDI: lì restano i tasti del computer, il mouse e le dita.'] },
        { titolo: 'Suono', testo: ['Gli strumenti sono calcolati e si sente. Il WAV si salva in mono e solo per brani fino a 20 minuti.'] },
      ],
    },
    { slug: 'novita', menu: 'Novità', titolo: 'Che cosa è cambiato', sotto: 'Versione per versione, dal registro del progetto', sezioni: [] },
    {
      slug: 'privacy', menu: 'Privacy', titolo: 'Dove finiscono i tuoi dati', sotto: 'I brani restano nel browser. I server vedono solo le richieste delle pagine',
      sezioni: [
        { titolo: 'I tuoi brani', testo: ['I file che apri vengono letti ed eseguiti dentro il browser. Non vengono inviati: il server del programma accetta solo richieste di lettura e non ha un posto dove riceverli.', 'Vale anche per quello che registri e per i WAV: escono dal browser solo quando li salvi.'] },
        { titolo: 'Che cosa resta nel tuo browser', testo: ['Si cancella tutto dai dati dei siti, nelle impostazioni del browser.'], elenco: [
          ['Nel programma', 'La lingua, i tasti del computer che hai scelto e i progressi degli ultimi 100 brani. Per riconoscere un brano si salva un codice ricavato dal file, non il file né il suo nome. C’è anche una copia della pagina, per usarla senza rete.'],
          ['In questo sito', 'La scelta fra tema chiaro e scuro.'],
        ] },
        { titolo: 'Cookie e statistiche', testo: ['Il sito e il programma non impostano cookie, non hanno statistiche di visita e non caricano niente da altri domini.'] },
        { titolo: 'Che cosa vedono i server', testo: ['Per mandarti una pagina, il server riceve per forza il tuo indirizzo IP e l’indirizzo richiesto.'], elenco: [
          ['Questo sito', 'È fatto di pagine ferme e il suo server non annota le visite. Delle richieste non riuscite, come una pagina che non esiste, scrive ora e indirizzo richiesto, senza il tuo IP.'],
          ['Il programma su synth.multiutility.space', 'Le visite normali non vengono annotate. Per difendersi dagli attacchi, il server annota le richieste anomale: indirizzi che non esistono, metodi non ammessi, troppe richieste in un minuto. Di quelle scrive ora, indirizzo IP, indirizzo richiesto e tipo di browser.'],
          ['Cloudflare', 'Sta davanti a tutti e due: ogni richiesta passa dai suoi server, che vedono IP e pagina e li trattano secondo le proprie regole.'],
        ] },
        { titolo: 'Se lo installi sul tuo computer', testo: ['Le richieste vanno dal browser al tuo stesso computer e non passano da internet. Di partenza il server locale non scrive nessun registro.'] },
        { titolo: 'Tastiera MIDI', testo: ['Il browser ti chiede il permesso solo quando premi Tastiera MIDI. Le note che suoni restano nella pagina. Microfono, fotocamera e posizione sono bloccati.'] },
      ],
    },
  ],
  piede: {
    codice: 'Codice su GitHub',
    segnala: 'Segnala un problema',
    licenza: 'Software libero, licenza GPL-3.0 o successiva',
    marchi: 'I nomi delle console sono marchi dei rispettivi proprietari. MIDI Player non è affiliato a loro né approvato da loro.',
    musica: 'La musica di questo sito è stata scritta per il progetto. Non viene da giochi.',
  },
  immagini: { video: 'Video dimostrativo del programma, con suono',
    cascata: 'Vista Cascata: note colorate per canale scendono sui tasti di una tastiera',
    canali: 'Vista Canali: per ogni canale la forma d’onda, il volume e la nota che suona',
    spartito: 'Vista Spartito: battute del brano di prova su un doppio pentagramma, con le note che suonano in rosso',
    studio: 'Studio di un brano: l’avviso dice quale nota suonare e il tasto è segnato in giallo',
    telefono: 'Il programma su uno schermo da telefono, con pochi tasti larghi',
  },
  persa: { titolo: 'Questa pagina non esiste', torna: 'Torna alla pagina iniziale' },
};

const en = {
  titolo: 'MIDI Player',
  descrizione: 'Opens MIDI files and music from Game Boy, NES, Master System and Mega Drive: notes fall onto a keyboard, each channel can be seen on its own, and the song waits while you learn it.',
  menu: { pagine: 'Pages', luce: 'Dark theme', altra: 'Italiano', salta: 'Skip to content' },
  home: {
    h1: 'Notes fall on the keys, channel by channel',
    sotto: 'Open a MIDI file or the music of an old console, see which keys go down and play your part. The song waits until you hit the right note.',
    azione: 'Open the player',
    seconda: 'Install it on your computer',
    suona: 'Play',
    ferma: 'Stop',
    invito: 'The keyboard below makes sound: touch it',
    invitoTasti: 'After a click, computer keys Z-M and Q-P work too',
    tastiera: 'Playable keyboard: with computer keys, two octaves from Z to M and from Q to P',
    blocchi: [
      { id: 'video', titolo: 'Watch it play', testo: 'Falling notes, channel waveforms, the staff, and the song waiting for the right key. Picture and sound come from the program.', immagine: 'video' },
      { id: 'canali', titolo: 'Four channels, one at a time', testo: 'A Game Boy has two square waves, one drawn wave and one noise. The Channels view shows the waveform, volume and note of each as it plays. You can mute the others and listen to the bass alone.', immagine: 'canali' },
      { id: 'studio', titolo: 'The song waits for your note', testo: 'Choose the right or the left hand: the program plays the other and stops until you press the right key. Then it tells you which bars you get wrong and repeats them until you play each one cleanly twice in a row.', immagine: 'studio' },
      { id: 'spartito', titolo: 'The same song on a staff', testo: 'From a MIDI file it works out a grand staff that scrolls with the music. Rhythms are rounded: it helps you find your place, it does not replace a printed edition.', immagine: 'spartito' },
      { id: 'telefono', titolo: 'On a phone, one or two octaves', testo: 'Show only one or two octaves and the keys get wide enough for your fingers. Once added to the home screen, the page also works offline after the first visit.', immagine: 'telefono' },
      { id: 'libero', titolo: 'Free, with open source code', testo: 'No account needed. The files you open stay in your browser. The code is public under the GPL-3.0 license, and the program also runs on your own computer, without internet.' },
    ],
  },
  pagine: [
    {
      slug: 'features', menu: 'Features', titolo: 'What you can do with it', sotto: 'Watch, listen, practise one hand at a time, record',
      sezioni: [
        { titolo: 'Three ways to see a song', testo: ['You can switch view while the music plays.'], elenco: [
          ['Falling notes', 'Notes drop onto the keyboard, one color per channel. With the hands split, the color tells you which hand.'],
          ['Channels', 'Live waveform, volume and note of each channel.'],
          ['Score', 'A scrolling grand staff, for MIDI files only.'],
        ], immagine: 'cascata' },
        { titolo: 'Practising a passage', testo: ['Right and wrong notes are counted for each song, bar by bar. The count stays in your browser.'], elenco: [
          ['Hands', 'You play the right or the left, the program plays the other. If the song has two parts, each hand gets one; otherwise the notes are divided by what a hand can reach, or at a key you choose.'],
          ['Study', 'With any format you can choose one or more channels to play yourself.'],
          ['Hard bars', 'One button repeats the bars you miss most. It moves on after two passes without mistakes.'],
          ['Speed', 'From 25 to 150 percent, without changing the pitch.'],
          ['Loop', 'Mark a start and an end, and that passage goes round by itself.'],
          ['Metronome', 'With a one-bar count-in, if you want it.'],
          ['Labels on the notes', 'The note name, the suggested finger, or both. The fingers are calculated, not chosen by a teacher.'],
        ], immagine: 'studio' },
        { titolo: 'What you play it with', testo: ['The program does not listen through the microphone, so an acoustic piano cannot be used.'], elenco: [
          ['MIDI keyboards and digital pianos', 'Over USB, or Bluetooth if your system pairs them. The sustain pedal works. You need Chrome, Edge or Firefox: Safari does not support MIDI keyboards.'],
          ['Computer keys', 'Two octaves from the start. In the Settings you can bind any key to any note.'],
          ['Mouse and fingers', 'On the keyboard drawn at the bottom of the screen.'],
        ] },
        { titolo: 'Sounds', testo: ['Ten sets: Game Boy, NES, Master System, Mega Drive, Commodore 64, Super Nintendo, PC Engine, Atari 2600, arcade and musical instruments. The last one follows the instruments named in the MIDI file.', 'You can also pick one of 46 sounds for each channel. All of them are calculated, with no recordings. The instruments are imitations: a real piano sounds better.'] },
        { titolo: 'Saving', testo: ['What you play can be recorded and saved as a MIDI file. A song of up to 20 minutes, at the chosen speed, can be saved as a mono 48 kHz WAV.'] },
      ],
    },
    {
      slug: 'formats', menu: 'Formats', titolo: 'Which files it opens', sotto: 'MIDI, VGM, GBS and NSF, up to 16 MB per file',
      sezioni: [
        { titolo: 'The four formats', testo: ['A MIDI file holds notes. A VGM file holds the commands sent to the console’s sound chip. GBS and NSF files hold the program that produced the music: here an emulated processor runs it.'], elenco: [
          ['.mid and .midi', 'Formats 0 and 1, with tempo and time signature changes, up to 200,000 notes.'],
          ['.vgm and .vgz', 'Game Boy, NES, Master System, Game Gear and Mega Drive.'],
          ['.gbs', 'Game Boy music programs. You choose the song and how long to play it, from 1 to 10 minutes.'],
          ['.nsf', 'NES music programs, with the same choice of song and length.'],
        ] },
        { titolo: 'The emulated chips', testo: ['With VGM, GBS and NSF you hear the console’s sound chip rebuilt in software. If you prefer, you can give each channel a different sound.'], elenco: [
          ['Game Boy, 4 channels', 'Two square waves, one programmable wave, one noise.'],
          ['NES, 5 channels', 'Two square waves, one triangle, one noise, one sample channel.'],
          ['Master System and Game Gear, 4 channels', 'Three square waves and one noise.'],
          ['Mega Drive, 10 channels', 'Six FM voices, the sixth also used for samples, plus three square waves and one noise.'],
        ], immagine: 'canali' },
        { titolo: 'What does not open', testo: ['When a file is no good, the program says so and gives the reason.'], elenco: [
          ['MIDI format 2', 'Not supported.'],
          ['NSF for Famicom Disk System', 'These do not open.'],
          ['NSF with extra chips', 'These open, but the channels of the extra chip in the cartridge stay silent.'],
          ['VGM from other machines', 'Only files from the consoles listed above open.'],
          ['MP3 and video', 'They contain no notes, so there is nothing to drop onto the keyboard.'],
        ] },
        { titolo: 'If you have no file at hand', testo: ['The Sample songs menu has seven: one MIDI, four VGM, one GBS and one NSF. They were written for this project and do not come from games.'] },
      ],
    },
    {
      slug: 'install', menu: 'Install', titolo: 'Install it on your computer', sotto: 'You need Node.js or Docker. Just to try it, it is already open in the browser',
      sezioni: [
        { titolo: 'What you need', testo: ['Node.js 20 or newer, on Windows, macOS or Linux. The automatic tests run on versions 22 and 24. There is nothing else to install and nothing to compile.', 'The commands use Git to download the code. Without Git, download the ZIP from the project page on GitHub, unpack it and run the commands in its folder.'] },
        { titolo: 'Windows, macOS and Linux', testo: ['The first box downloads and starts the program: leave the window open and go to http://127.0.0.1:8097.', 'The second one is optional and adds an icon. Open another terminal in the midi-player folder, or close the program with Ctrl-C, and run the command. From then on the icon is enough: it starts the program by itself, with no need to run node avvia.mjs first.', 'The icon opens its own window if it finds Edge, Chrome, Brave or Chromium; otherwise it uses your default browser. Leave the midi-player folder where it is: the icon points there.'], codice: [
          { sistema: 'Download and start', comando: 'git clone https://github.com/mawlll/midi-player.git\ncd midi-player\nnode avvia.mjs' },
          { sistema: 'Add the icon, from the midi-player folder', comando: 'node installa.mjs' },
        ], elenco: [
          ['Icon on Windows', 'On the Desktop and in the Start menu'],
          ['Icon on macOS', 'In your own Applications folder, ~/Applications'],
          ['Icon on Linux', 'In the applications menu'],
        ] },
        { titolo: 'Docker', testo: ['On x86-64 or ARM64 processors. The program answers at http://127.0.0.1:8097, from that computer only, and restarts together with Docker.'], codice: [
          { sistema: 'Start', comando: 'git clone https://github.com/mawlll/midi-player.git\ncd midi-player\ndocker compose up -d --build' },
        ] },
        { titolo: 'After installing', testo: [], parti: [
          { titolo: 'If port 8097 is taken', testo: ['Choose another one with the PORTA variable.', 'With Docker, create a file named .env in the midi-player folder with the single line PORTA=9000, then run the command. It works on every system and still holds after an update.'], codice: [
            { sistema: 'Windows, PowerShell', comando: '$env:PORTA = 9000\nnode avvia.mjs' },
            { sistema: 'macOS and Linux', comando: 'PORTA=9000 node avvia.mjs' },
            { sistema: 'Docker, after creating .env', comando: 'docker compose up -d' },
          ] },
          { titolo: 'Updating', testo: ['Close the program and run the commands in the midi-player folder.', 'If the icon on a Mac with Apple Silicon dates from version 1.0.0, run node installa.mjs again: the old one could open the browser minutes late.'], codice: [
            { sistema: 'With Node.js', comando: 'git pull\nnode avvia.mjs' },
            { sistema: 'With Docker', comando: 'git pull\ndocker compose up -d --build' },
          ] },
          { titolo: 'Removing', testo: ['Run the command in the midi-player folder, then delete the folder.', 'If you used the icon, the progress saved in its window goes with the folder. If you used the browser, clear the data of the site 127.0.0.1 in its settings.'], codice: [
            { sistema: 'Remove the icon', comando: 'node installa.mjs --togli' },
            { sistema: 'Remove the container and its image', comando: 'docker compose down --rmi all' },
          ] },
          { titolo: 'Hosting it on your own server', testo: ['The web folder is a static site, so any web server will do. Outside your own computer it needs HTTPS, or the browser will not start the audio.'] },
        ] },
      ],
    },
    {
      slug: 'limits', menu: 'Limits', titolo: 'What it does not do, and what is untested', sotto: 'Worth reading before you rely on it for a lesson',
      sezioni: [
        { titolo: 'The score is approximate', testo: ['Rhythms are rounded to sixteenths and triplets. A MIDI file played by hand is written only roughly.', 'There is one voice per hand: a held note is shortened when the same hand plays another.', 'The score and the split hands work with MIDI files only.'], immagine: 'spartito' },
        { titolo: 'The fingers are a calculation', testo: ['The program looks for the easiest way from one note to the next. It does not know your hand and does not replace a teacher.'] },
        { titolo: 'MIDI', testo: ['If a part changes instrument halfway through, the change is ignored: the first one counts.'] },
        { titolo: 'Console music', testo: ['VGM, GBS and NSF were tested with files written for this project, not with files from commercial games. Some may sound wrong or not start.', 'GBS programs that rely on interrupts may not play.'] },
        { titolo: 'MIDI keyboards', testo: ['The automatic tests use a simulated MIDI keyboard. There is no list of tested brands and models: if yours is not detected, report it on GitHub with the model and the browser.'] },
        { titolo: 'Browsers', testo: ['The page is tested automatically in Chromium, Firefox and WebKit, the engine behind Safari, but not in Safari itself or on real phones.', 'In Firefox, the tests that need audio are skipped when the test machine has none.', 'Safari does not support MIDI keyboards: there you have the computer keys, the mouse and your fingers.'] },
        { titolo: 'Sound', testo: ['The instruments are calculated, and you can hear it. WAV files are mono, and only for songs of up to 20 minutes.'] },
      ],
    },
    { slug: 'news', menu: 'News', titolo: 'What has changed', sotto: 'Version by version, from the project changelog', sezioni: [] },
    {
      slug: 'privacy', menu: 'Privacy', titolo: 'Where your data goes', sotto: 'Your songs stay in the browser. The servers see only the page requests',
      sezioni: [
        { titolo: 'Your songs', testo: ['The files you open are read and played inside the browser. They are not sent anywhere: the program’s server accepts read requests only and has nowhere to receive them.', 'The same goes for your recordings and WAV files: they leave the browser only when you save them.'] },
        { titolo: 'What stays in your browser', testo: ['You can delete all of it from the site data in your browser settings.'], elenco: [
          ['In the program', 'The language, the computer keys you chose and your progress on the last 100 songs. To recognise a song it stores a code worked out from the file, not the file or its name. There is also a copy of the page, for offline use.'],
          ['On this site', 'Your choice of light or dark theme.'],
        ] },
        { titolo: 'Cookies and analytics', testo: ['The site and the program set no cookies, have no visitor analytics and load nothing from other domains.'] },
        { titolo: 'What the servers see', testo: ['To send you a page, a server has to receive your IP address and the address requested.'], elenco: [
          ['This site', 'It is made of static pages, and its server does not log visits. For requests that fail, such as a page that does not exist, it writes down the time and the address requested, without your IP.'],
          ['The program at synth.multiutility.space', 'Normal visits are not recorded. To defend itself against attacks, the server records unusual requests: addresses that do not exist, methods that are not allowed, too many requests in a minute. For those it writes the time, IP address, address requested and browser type.'],
          ['Cloudflare', 'It sits in front of both: every request passes through its servers, which see the IP and the page and handle them under its own rules.'],
        ] },
        { titolo: 'If you install it on your computer', testo: ['Requests go from the browser to your own computer and do not cross the internet. By default the local server writes no log.'] },
        { titolo: 'MIDI keyboard', testo: ['The browser asks for permission only when you press MIDI keyboard. The notes you play stay in the page. Microphone, camera and location are blocked.'] },
      ],
    },
  ],
  piede: {
    codice: 'Code on GitHub',
    segnala: 'Report a problem',
    licenza: 'Free software, GPL-3.0 or later',
    marchi: 'Console names are trademarks of their respective owners. MIDI Player is not affiliated with them or endorsed by them.',
    musica: 'The music on this site was written for the project. It does not come from games.',
  },
  immagini: { video: 'Demo video of the program with sound',
    cascata: 'Falling notes view: notes colored by channel drop onto the keys of a keyboard',
    canali: 'Channels view: the waveform, volume and current note of each channel',
    spartito: 'Score view: bars of the sample song on a grand staff, with the notes being played in red',
    studio: 'Practising a song: a message names the note to play and its key is marked in yellow',
    telefono: 'The program on a phone screen, with a few wide keys',
  },
  persa: { titolo: 'This page does not exist', torna: 'Back to the home page' },
};

export const T = { it, en };
