// Gioco: il brano va avanti da solo e si misura di quanto ogni tasto premuto è lontano dalla sua nota. Tempi in secondi veri, non di brano.
// Voti: quanto lontano si può essere, in secondi, e quanti punti vale. Il livello allarga o stringe.
export const VOTI = [['perfetto', .045, 100], ['ottimo', .09, 80], ['buono', .14, 60], ['sufficiente', .2, 40]], LIVELLI = [1.5, 1, .65];
// Lo stesso tasto scritto da due canali nello stesso istante si preme una volta sola: vale una nota.
const fuse = note => { const u = new Map(); return note.map(([t, k]) => ({ t, k, voto: '' })).sort((a, b) => a.t - b.t).filter(x => { const si = !(x.t - u.get(x.k) < .04); if (si) u.set(x.k, x.t); return si; }); };
// `note`: [istante nel brano, tasto]. `velocita`: 1 = normale. `ottave`: vale il tasto giusto in qualsiasi ottava.
export function partita(note, { livello = 1, velocita = 1, ottave = false } = {}) {
  const soglie = VOTI.map(([nome, s, punti]) => ({ nome, s: s * LIVELLI[livello] + 1e-9, punti })), larga = soglie.at(-1).s, v = velocita, uguale = (a, b) => ottave ? (a - b) % 12 === 0 : a === b;
  const l = fuse(note), n = { perfetto: 0, ottimo: 0, buono: 0, sufficiente: 0, mancata: 0, vuoto: 0 };
  let primo = 0, serie = 0, migliore = 0, scarti = 0, punti = 0;
  const segna = (x, voto, p = 0) => { if (x) x.voto = voto; n[voto]++; punti += p; if (p) migliore = Math.max(migliore, ++serie); else serie = 0; };
  // Le note passate da troppo tempo sono perse.
  const avanza = pos => { let perse = 0; while (primo < l.length && (l[primo].voto || (pos - l[primo].t) / v > larga)) { if (!l[primo].voto) { segna(l[primo], 'mancata'); perse++; } primo++; } return perse; };
  return {
    avanza,
    // Fra le note ancora da suonare con quel tasto, la più vicina.
    premi(k, pos) {
      avanza(pos); let x = null, d = Infinity;
      for (let i = primo; i < l.length && (l[i].t - pos) / v <= larga; i++) { const e = (pos - l[i].t) / v; if (!l[i].voto && uguale(l[i].k, k) && Math.abs(e) < Math.abs(d)) { x = l[i]; d = e; } }
      if (!x || Math.abs(d) > larga) { segna(null, 'vuoto'); return { voto: 'vuoto', k, punti: 0 }; }
      const s = soglie.find(s => Math.abs(d) <= s.s); segna(x, s.nome, s.punti); scarti += d; return { voto: s.nome, punti: s.punti, k: x.k, ms: Math.round(d * 1000) };
    },
    get prossima() { for (let i = primo; i < l.length; i++) if (!l[i].voto) return l[i]; return null; },
    get fine() { return l.length ? l.at(-1).t + larga * v : 0; },
    get serie() { return serie; },
    // La precisione è la quota di punti, e conta anche i tasti premuti a vuoto: battere a caso non conviene.
    get conto() { const prese = l.length && n.perfetto + n.ottimo + n.buono + n.sufficiente, viste = prese + n.mancata; return { ...n, note: l.length, viste, prese, punti, massimo: l.length * 100, migliore, precisione: viste + n.vuoto ? Math.floor(punti / (viste + n.vuoto)) : 0, scarto: prese ? Math.round(1000 * scarti / prese) : 0 }; },
  };
}
// Il giudizio su tutta la partita.
export const giudizio = p => p >= 95 ? 'perfetto' : p >= 80 ? 'ottimo' : p >= 65 ? 'buono' : p >= 50 ? 'sufficiente' : 'riprova';
// Primati per brano, traccia, livello, velocità e ottave. Restano in questo browser.
const POSTO = 'gioco', TANTI = 300;
const leggi = () => { try { const v = JSON.parse(localStorage.getItem(POSTO)); return Array.isArray(v) ? v.filter(x => typeof x?.[0] === 'string' && Number.isInteger(x[1]) && x[1] >= 0 && x[1] <= 100) : []; } catch { return []; } };
export function primato(chi, valore) { const l = leggi(), era = l.find(x => x[0] === chi)?.[1] ?? -1; if (valore > era) try { localStorage.setItem(POSTO, JSON.stringify([...l.filter(x => x[0] !== chi), [chi, valore]].slice(-TANTI))); } catch {} return era; }
