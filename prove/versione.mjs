// Scrive in web/sw.js l'impronta dei file della pagina; con --prova dice solo se è giusta.
import { createHash } from 'node:crypto'; import { readFileSync, readdirSync, realpathSync, writeFileSync } from 'node:fs'; import { pathToFileURL } from 'node:url';
const web = new URL('../web/', import.meta.url), sw = new URL('sw.js', web);
export function versione() { const h = createHash('sha256'); for (const n of readdirSync(web).sort()) h.update(n + '\0').update(n === 'sw.js' ? readFileSync(sw, 'utf8').replace(/VERSIONE = '[^']*'/, '') : readFileSync(new URL(n, web))); return h.digest('hex').slice(0, 16); }
export const scritta = () => readFileSync(sw, 'utf8').match(/VERSIONE = '([^']*)'/)[1];
if (import.meta.url === pathToFileURL(realpathSync(process.argv[1] ?? '.')).href) { const v = versione(); if (process.argv[2] === '--prova') { console.log(v === scritta() ? 'giusta' : 'VECCHIA'); process.exitCode = v === scritta() ? 0 : 1; } else { writeFileSync(sw, readFileSync(sw, 'utf8').replace(/VERSIONE = '[^']*'/, `VERSIONE = '${v}'`)); console.log(v); } }
