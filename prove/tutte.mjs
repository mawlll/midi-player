// Tutte le prove che non chiedono un browser: node prove/tutte.mjs. Nessuna dipendenza, ogni sistema.
import { spawn } from 'node:child_process'; import { availableParallelism } from 'node:os'; import { fileURLToPath } from 'node:url';
const qui = n => fileURLToPath(new URL(n, import.meta.url)); let rosse = 0;
const lancia = (f, ...a) => new Promise(ok => { let t = ''; const p = spawn(process.execPath, [qui(f), ...a]); p.stdout.on('data', d => t += d); p.stderr.on('data', d => t += d); p.on('close', c => { const n = (t.match(/^ok /gm) || []).length; console.log(c ? `ROSSO ${f}\n${t}` : `ok    ${f} (${n ? n + ' controlli' : t.trim().split('\n').at(-2)})`); if (c) rosse++; ok(); }); });
const srv = spawn(process.execPath, [qui('../avvia.mjs')], { env: { ...process.env, PORTA: '18097', INDIRIZZO: '127.0.0.1', SICUREZZA_LOG: '', ACCESSO: 'no', DIETRO: 'cloudflare' }, stdio: ['ignore', 'pipe', 'inherit'] });
await new Promise(f => { srv.stdout.once('data', f); srv.once('exit', f); });
const coda = [['tappa8.mjs'], ['tappa7.mjs'], ['tappa9.mjs'], ['tappa3.mjs'], ['tappa6.mjs'], ['tappa2.mjs'], ['server.mjs', 'http://127.0.0.1:18097'], ['accesso.mjs'], ['gioco.mjs'], ['miei.mjs'], ['tappa0.mjs'], ['pagina.mjs']];
await Promise.all(Array.from({ length: Math.min(4, Math.max(1, availableParallelism() - 1)) }, async () => { while (coda.length) await lancia(...coda.shift()); }));
srv.kill(); console.log(rosse ? `FALLITE ${rosse}` : 'TUTTO VERDE'); process.exitCode = rosse ? 1 : 0;
