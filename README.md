# MIDI Player

Site with a demo video: https://midi-player.multiutility.space

**Falling notes on a piano keyboard, with every channel taken apart like a Game Boy soundtrack video.**

Open a MIDI, VGM, GBS or NSF file: the notes fall on the keyboard, and each channel shows its waveform, duty cycle and current note. You can listen, slow down, loop a passage, mute channels, or switch on study mode and play the part yourself while the song waits for you.

The sound engine, the file readers and the Game Boy emulation are written in [Blood](https://github.com/anomalyco/blood) and compiled to WebAssembly. Files stay in your browser: songs are never uploaded. The interface is in Italian and English.

![A MIDI song with musical instruments](immagini/midi.png)

## Start

You need [Node.js](https://nodejs.org) 20 or newer, on Windows, macOS or Linux. There is nothing else to install and nothing to compile.

```
git clone https://github.com/mawlll/midi-player.git
cd midi-player
node avvia.mjs
```

Then open <http://127.0.0.1:8097> and sign in with user `admin` and password `changeme`: you are asked to choose your own password right away. Set the `PORTA` environment variable to use another port.

**As an app, in its own window:** `node installa.mjs` adds an icon to the Desktop and Start menu on Windows, to `~/Applications` on macOS, to the applications menu on Linux. `node installa.mjs --togli` removes it. Leave the folder where it is after installing. The separate window needs Edge, Chrome, Brave or Chromium; without one, your default browser opens. If the server is not already running, the app starts its own, reachable only from that computer and without a password.

**With Docker**, on x86-64 or ARM64:

```
docker compose up -d --build
```

## Password and going online

- **First start.** `admin` and `changeme` only work from the computer running the program or its home network, and only to choose the real password. From the internet the program stays closed until you do. On a remote server, reach it through an SSH tunnel: `ssh -L 8097:127.0.0.1:8097 server`.
- **At home** type the address in numbers, such as `http://192.168.1.20:8097`; machine names are refused until the password is chosen. The program listens only on its own computer unless you set `INDIRIZZO=0.0.0.0`, or change the port line in `docker-compose.yml`.
- **Choose the password before you put the program online.** Until then, visits from the internet are recognised by the headers that proxies add. Through a tunnel or proxy that adds none, anyone could sign in with `changeme`.
- **Afterwards** you stay signed in for 30 days on each device. *Change password* and *Sign out* are in the Settings. Ten wrong attempts block an address for 30 minutes. Behind a Cloudflare tunnel set `DIETRO=cloudflare`, so that each visitor is counted separately. Behind any other proxy all visitors share one address, and so the block. The proxy must pass on the original address of the site (nginx: `proxy_set_header Host $http_host;`), otherwise signing in is refused.
- **Forgotten password.** Delete `dati/accesso.json` and restart; with Docker, `docker compose down -v` and start again. The file holds a scrypt hash, never the password.
- **No password.** Start with `ACCESSO=no`, if something else already protects the program.

Outside your own computer the program must be served over HTTPS, or the browser will not start the audio.

The `web` folder is also a plain static site that any web server can host, without a password. With `<html data-demo="address of your install page">` in `index.html` it becomes a public demo: included songs only, no files and no MIDI devices. After any change in `web`, run `node prove/versione.mjs`, or returning visitors keep the version they had.

## What it opens

| File | What you get |
|---|---|
| `.mid`, `.midi` | Formats 0 and 1, tempo and time signature changes, up to 200,000 notes |
| `.vgm`, `.vgz` | Register logs from Game Boy, NES, Master System, Game Gear and Mega Drive, played by emulated sound chips |
| `.gbs` | Game Boy music programs, run on an emulated processor. You choose the song and how long to play it |
| `.nsf` | NES music programs, run on an emulated processor, without the extra sound chips some cartridges had. Famicom Disk System files do not open |

## Playing along

- **MIDI keyboards and digital pianos**, over USB, or Bluetooth if your system pairs them. The sustain pedal works. The browser must support Web MIDI: Chrome, Edge and Firefox do, Safari does not.
- **Computer keys**: two octaves from the start. In the Settings you can bind any key to any note.
- **Mouse or fingers** on the keyboard on screen. On a phone choose 1 or 2 octaves in *Keys* to get wide keys.

Acoustic instruments cannot be used: the program does not listen through the microphone.

**Study aids**

- **Hands**: play the right or the left hand while the program plays the other. If the song has two parts, each hand gets one; otherwise the notes are divided by reach, or at a key you choose.
- **Progress**: accuracy per song and the bars where you go wrong. One button repeats the hard bars, each until you play it twice without mistakes. Kept in your browser.
- **Metronome** and a one-bar count-in.
- **Note names and suggested fingers** on the falling notes. The fingers are calculated, not written by a teacher.
- **Game**: pick a track, the song plays on without waiting and every note you hit is graded by how close it is: perfect, great, good or fair. Points, streaks, average delay and your best result for each track.
- **Record** what you play and save it as a MIDI file.

## Views

- **Falling notes** on the keyboard.
- **Channels**: the live waveform, volume and note of each channel.
- **Score**: a scrolling grand staff, for MIDI files. Rhythms are rounded to sixteenths and triplets, so a file played by hand is written only roughly. There is one voice per hand: a held note is shortened when the same hand plays another.

Songs up to 20 minutes, at the chosen speed, can be saved as WAV files. On a phone, add the page to the home screen; after the first visit it also works offline.

## Sounds

Ten sets: Game Boy, NES, Master System, Mega Drive, Commodore 64, Super Nintendo, PC Engine, Atari 2600, arcade, and musical instruments, which follows the instruments named in the MIDI file. You can also pick one of 46 sounds for each channel.

**Create a sound** opens the editor. Start from one of 42 built-in sounds, from a random one or from a file, then change it while you play or while the song runs: kind of synthesis (FM, filtered wave, plucked string, drawn wave, 8-bit circuit), attack and release, brightness, vibrato, tremolo, breath, pitch and volume. The volume is evened out for you. You can keep 16 sounds; they stay in your browser, so save the ones you care about to a file. The files are plain JSON and hold numbers and a name, nothing else.

Everything is calculated, with no recorded samples. The instruments are imitations: a real piano sounds better.

![A Game Boy music program](immagini/gbs.png)

## Limits

- MIDI format 2 is not supported. An instrument change in the middle of a part is ignored: the first one counts.
- GBS programs that rely on interrupts may not play. NSF files are played with the console's own sound chip only.
- Hands and the score need a MIDI file.
- VGM, GBS and NSF were tested with files made for this project, not with files from commercial games.
- MP3 and video files are not supported.

## Building the engine

`web/motore.wasm` is already built. To rebuild it you need Docker; on Windows, use Git Bash.

```
sh compila.sh
```

The first run builds an image with the pinned Blood 0.0.28 compiler. After that it works offline and gives the same file, byte for byte; the automatic tests check this on every change.

| Folder | Content |
|---|---|
| `blood/motore/` | Engine: MIDI, VGM and GBS readers, processor and sound chip emulation, sounds, playback and study mode |
| `blood/audio/` | Audio package copied from the Blood repository |
| `web/` | The page, and the compiled engine |
| `prove/` | Tests |
| `sito/` | The presentation site: `node sito/genera.mjs` writes its pages |

## Tests

```
node prove/tutte.mjs     # engine and server, no dependencies
sh prove/browser.sh      # the page in Chromium, Firefox and WebKit, needs Docker
```

The first covers note timing, every arithmetic instruction of the processor, tuning and loudness of the sounds, and tens of thousands of damaged files. On GitHub they run on Windows, macOS and Linux, on x86-64 and ARM64.

## License

GPL-3.0-or-later. Third-party parts are listed in [THIRD_PARTY.md](THIRD_PARTY.md).
