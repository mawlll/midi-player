// Brano di prova con 16 parti: `node prove/sedici.mjs` scrive prove/sedici.mid.
import { writeFileSync } from 'node:fs'; import { midi } from './brano.mjs';
const sc = [0, 2, 4, 7, 9];
writeFileSync(new URL('./sedici.mid', import.meta.url), midi({ tempi: [{ t: 0, us: 500000 }], tracce: Array.from({ length: 16 }, (_, p) => Array.from({ length: 32 }, (_, i) => ({ t: i * 48 + p * 6, d: 40, k: p === 9 ? [36, 42, 38, 42][i % 4] : 36 + 12 * (p % 4) + sc[(i + p) % 5], v: 80, c: p }))) }));
