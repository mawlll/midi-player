// Progressi per brano: giuste e sbagliate in ogni battuta. Restano in questo browser.
const POSTO = 'progressi', TANTI = 100;
const leggi = () => { try { const v = JSON.parse(localStorage.getItem(POSTO)); return v && typeof v === 'object' && !Array.isArray(v) ? v : {}; } catch { return {}; } };
const scrivi = v => { try { localStorage.setItem(POSTO, JSON.stringify(v)); return true; } catch { return false; } };
const intero = x => Number.isInteger(x) && x >= 0 ? x : 0;
export function impronta(d) { let a = 0x811c9dc5, b = 0x1234567; for (const x of d) { a = Math.imul(a ^ x, 16777619); b = Math.imul(b ^ x, 0x5bd1e995) + 1; } return (a >>> 0).toString(36) + (b >>> 0).toString(36) + d.length.toString(36); }
export function progressi(d) {
  const chi = impronta(d), v = Object.hasOwn(leggi(), chi) ? leggi()[chi] : {}, b = new Map(Array.isArray(v?.b) ? v.b.filter(x => Array.isArray(x) && Number.isInteger(x[0])).map(x => [x[0], [intero(x[1]), intero(x[2])]]) : []);
  let sporco = false;
  return {
    segna(battuta, giuste, sbagliate) { const x = b.get(battuta) ?? [0, 0]; x[0] += giuste; x[1] += sbagliate; b.set(battuta, x); sporco = true; },
    get totale() { let g = 0, s = 0; for (const x of b.values()) { g += x[0]; s += x[1]; } return { giuste: g, sbagliate: s, precisione: g + s ? Math.round(100 * g / (g + s)) : -1 }; },
    // Dalla peggiore: quota di errori, con un po' di prudenza dove le note provate sono poche.
    difficili() { return [...b].filter(([, x]) => x[1] > 0 && x[1] / (x[0] + x[1]) >= .1).sort((p, q) => q[1][1] / (q[1][0] + q[1][1] + 2) - p[1][1] / (p[1][0] + p[1][1] + 2)).map(x => x[0]); },
    // Una battuta ripetuta bene: gli errori vecchi pesano metà.
    migliora(k) { const x = b.get(k); if (x) { x[1] = Math.floor(x[1] / 2); sporco = true; } },
    salva() { if (!sporco) return true; const t = leggi(); delete t[chi]; t[chi] = { q: Date.now(), b: [...b].map(([k, x]) => [k, ...x]) }; const k = Object.keys(t); while (k.length > TANTI) delete t[k.sort((p, q) => (t[p]?.q ?? 0) - (t[q]?.q ?? 0)).shift()]; sporco = !scrivi(t); return !sporco; },
    azzera() { b.clear(); sporco = false; const t = leggi(); delete t[chi]; scrivi(t); },
  };
}
