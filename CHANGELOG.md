# Changelog

## 1.3.0

- Sound editor: make up to 16 sounds of your own and give them to any channel. Five kinds of synthesis, a wave you can draw by hand, random sounds to start from. You hear every change while you play.
- Your sounds stay in the browser and can be saved to a file, shared and opened again.

## 1.2.0

- User and password. The first start uses `admin` and `changeme`, only from the computer running the program or its home network, and asks for a new password at once. `ACCESSO=no` turns it off.
- Game mode: play one track in time with the song and score points, with four grades and three difficulty levels.
- Change password and sign out, in the Settings.
- Demo mode for a public copy: included songs only, no files and no MIDI devices.
- Behind a Cloudflare tunnel set `DIETRO=cloudflare`: the visitor address it sends is no longer trusted by default.
- With Docker the password is kept in the `dati` volume.

## 1.1.0

- VGM files from NES, Master System, Game Gear and Mega Drive; NSF music programs.
- Separate hands, progress with automatic repeat of hard bars, metronome, count-in, note names and suggested fingers.
- Channel and score views.
- Recording to MIDI, export to WAV.
- English interface. Works offline and can be added to a phone's home screen.
- Fixed: on Macs with Apple Silicon the installed app opened the browser under Rosetta, up to three minutes late. Run `node installa.mjs` again.
- Fixed: at the end of a repeated section a drum of the next bar could be heard.

## 1.0.0

First public version.

- MIDI (formats 0 and 1), VGM, VGZ and Game Boy GBS files.
- 1 to 16 channels, 46 sounds, ten sound sets.
- Study mode with computer keys, mouse, touch and MIDI keyboards, sustain pedal included.
- Computer keys of your choice; wide keys for touch screens.
- Runs on Windows, macOS and Linux with Node.js, or in Docker on x86-64 and ARM64.
