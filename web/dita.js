// Diteggiatura suggerita: per ogni mano la strada più comoda, nota dopo nota. È un calcolo, non il parere di un maestro.
// Distanza comoda in semitoni fra due dita della mano destra, salendo.
const LARGO = { 12: [1, 7], 13: [3, 9], 14: [4, 10], 15: [5, 12], 23: [1, 4], 24: [2, 6], 25: [3, 8], 34: [1, 3], 35: [2, 5], 45: [1, 3] };
const NERO = k => [1, 3, 6, 8, 10].includes(k % 12);
function passo(da, a, d) { // dal dito `da` al dito `a`, `d` semitoni verso il mignolo
  if (da === a) return d ? 5 + Math.abs(d) * .5 : 0;
  const su = a > da, v = su ? d : -d, [mn, mx] = LARGO[su ? da * 10 + a : a * 10 + da];
  if (v > 0) return v < mn ? (mn - v) * 1.5 : v > mx ? (v - mx) * 2 : Math.abs(v - (Math.abs(a - da) * 1.8)) * .15;
  if (v === 0) return 3;
  // Passaggio del pollice sotto, o di un dito sopra il pollice.
  const altro = Math.max(da, a); return Math.min(da, a) === 1 && altro < 5 && -v <= 4 ? 1.6 + (altro === 4 ? .3 : altro === 2 ? .3 : 0) + (-v > 2 ? .4 : 0) : 8 - v;
}
const COMBI = [1, 2, 3, 4, 5].map(n => { const r = [], f = (da, x) => { if (x.length === n) { r.push(x); return; } for (let i = da; i <= 5; i++) f(i + 1, [...x, i]); }; f(1, []); return r; });
function dentro(c, t) { let s = 0; for (let i = 0; i < c.length; i++) { if (NERO(t[i] < 0 ? -t[i] : t[i]) && c[i] === 1) s += 1; if (c[i] > 3 && c.length === 1) s += (c[i] - 3) * .25; if (i) s += passo(c[i - 1], c[i], t[i] - t[i - 1]) * 1.5; } return s; }
// note: [{ t, k, i }] di una mano in ordine di tempo. Scrive in `out[i]` il dito, 0 se non si può.
export function diteggia(note, sinistra, out) {
  const gruppi = []; for (const x of note) { const g = gruppi.at(-1); if (g && x.t - g.t < .04) g.n.push(x); else gruppi.push({ t: x.t, n: [x] }); }
  let prima = null; const strada = [], chiudi = () => { if (!strada.length) return; let j = prima.c.indexOf(Math.min(...prima.c)); for (let g = strada.length - 1; g >= 0; g--) { const { n, combi, da } = strada[g]; n.forEach((x, i) => { out[x.i] = combi[j][i]; }); j = da[j]; } strada.length = 0; prima = null; };
  for (const g of gruppi) {
    // La sinistra è lo specchio della destra: si contano i tasti al contrario.
    const n = g.n.sort((a, b) => sinistra ? b.k - a.k : a.k - b.k), t = n.map(x => sinistra ? -x.k : x.k);
    if (n.length > 5) { for (const x of n) out[x.i] = 0; chiudi(); continue; }
    if (prima && g.t - prima.t > 2.5) chiudi();
    const combi = COMBI[n.length - 1], c = [], da = [];
    combi.forEach((x, j) => { let m = 0, q = 0; if (prima) { m = Infinity; prima.combi.forEach((y, l) => { let s = prima.c[l]; const u = prima.t2; if (u.length === 1 && t.length === 1) s += passo(y[0], x[0], t[0] - u[0]); else { const pb = u[0] - y[0] * 1.8, pa = t[0] - x[0] * 1.8; s += Math.abs(pa - pb) * .4; } if (s < m) { m = s; q = l; } }); } c[j] = m + dentro(x, t); da[j] = q; });
    strada.push({ n, combi, da }); prima = { t: g.t, t2: t, combi, c };
  }
  chiudi(); return out;
}
