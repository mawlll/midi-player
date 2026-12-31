// Mette l'icona di MIDI Player nel sistema: node installa.mjs. Per toglierla: node installa.mjs --togli
// Windows: Desktop e menu Start. macOS: ~/Applications. Linux: menu delle applicazioni. La cartella del progetto deve restare dov'è.
import { execFileSync } from 'node:child_process'; import { chmodSync, copyFileSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'; import { homedir } from 'node:os'; import { join } from 'node:path'; import { fileURLToPath } from 'node:url';
const togli = process.argv.includes('--togli'), S = process.env.MIDI_PLAYER_SISTEMA || process.platform, qui = n => fileURLToPath(new URL(n, import.meta.url)), nodo = process.execPath;
const fatto = p => console.log((togli ? 'tolto: ' : 'creato: ') + p);
if (S === 'win32') {
  execFileSync('powershell.exe', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', qui('installa.ps1'), '-Nodo', nodo, ...(togli ? ['-Togli'] : [])], { stdio: 'inherit' });
} else if (S === 'darwin') {
  const app = join(homedir(), 'Applications', 'MIDI Player.app'), c = join(app, 'Contents'); rmSync(app, { recursive: true, force: true });
  if (!togli) {
    mkdirSync(join(c, 'MacOS'), { recursive: true }); mkdirSync(join(c, 'Resources')); copyFileSync(qui('icona.icns'), join(c, 'Resources', 'icona.icns'));
    // L'eseguibile è uno script: senza LSArchitecturePriority macOS lo crede per Intel e su Apple Silicon il browser parte sotto Rosetta, anche tre minuti dopo.
    const voci = { CFBundleName: 'MIDI Player', CFBundleDisplayName: 'MIDI Player', CFBundleIdentifier: 'local.midi-player', CFBundleExecutable: 'midi-player', CFBundleIconFile: 'icona', CFBundlePackageType: 'APPL', CFBundleShortVersionString: '1.1.0', CFBundleVersion: '1' };
    writeFileSync(join(c, 'Info.plist'), '<?xml version="1.0" encoding="UTF-8"?>\n<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">\n<plist version="1.0"><dict>\n' + Object.entries(voci).map(([k, v]) => `  <key>${k}</key><string>${v}</string>\n`).join('') + '  <key>LSArchitecturePriority</key><array><string>arm64</string><string>x86_64</string></array>\n</dict></plist>\n');
    const sh = s => "'" + s.replaceAll("'", "'\\''") + "'", f = join(c, 'MacOS', 'midi-player'); writeFileSync(f, `#!/bin/sh\nexec ${sh(nodo)} ${sh(qui('apri.mjs'))}\n`); chmodSync(f, 0o755);
  }
  fatto(app);
} else {
  const d = join(process.env.XDG_DATA_HOME || join(homedir(), '.local', 'share'), 'applications'), f = join(d, 'midi-player.desktop');
  if (togli) { if (existsSync(f)) rmSync(f); } else {
    // Regole del formato .desktop: virgolette e barre rovesciate protette, % raddoppiato.
    const v = s => '"' + s.replace(/[\\"`$]/g, '\\$&').replaceAll('\\', '\\\\').replaceAll('%', '%%') + '"';
    mkdirSync(d, { recursive: true }); writeFileSync(f, `[Desktop Entry]\nType=Application\nName=MIDI Player\nComment=Falling notes for MIDI, VGM and GBS files\nExec=${v(nodo)} ${v(qui('apri.mjs'))}\nIcon=${qui('web/icona.svg').replaceAll('\\', '\\\\')}\nTerminal=false\nCategories=AudioVideo;Audio;Player;\n`);
  }
  fatto(f);
}
