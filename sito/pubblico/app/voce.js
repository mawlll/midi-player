// Gira nel filo audio: chiede i campioni al motore Blood, 128 alla volta, e racconta alla pagina a che punto è.
class Voce extends AudioWorkletProcessor {
  constructor(o) {
    super();
    this.modulo = new WebAssembly.Module(o.processorOptions.byte);
    this.giro = 0; this.nuovo();
    this.port.onmessage = ({ data }) => { try { this.ricevi(data); } catch (x) { this.guasto(x); } };
  }
  nuovo() {
    const e = this.e = new WebAssembly.Instance(this.modulo, {}).exports;
    e.__wasm_call_ctors?.();
    this.h = 0n; this.w = undefined; this.p = e.blood_alloc(16384, 16) >>> 0; this.q = e.blood_alloc(88, 16) >>> 0; this.viste();
  }
  viste() { this.mem = this.e.memory.buffer; this.camp = new Float32Array(this.mem, this.p, 4096); this.st = new Float64Array(this.mem, this.q, 11); }
  // Le ultime onde dei primi `n` canali, per disegnarle.
  onde(n) { const e = this.e, p = this.w ??= e.blood_alloc(32768, 16) >>> 0; if (!e.sy_mot_tracce(this.h, p, 8192)) return; if (this.mem !== e.memory.buffer) this.viste(); return new Float32Array(this.mem, p, n * 512).slice(); }
  // Dopo un errore il modulo non è più usabile: se ne fa uno nuovo e la pagina riapre il brano.
  guasto(x) { this.nuovo(); this.port.postMessage({ guasto: String(x) }); }
  ricevi(m) {
    const e = this.e;
    if (m.tracce !== undefined) { this.tr = Math.min(16, m.tracce); if (this.h) e.sy_mot_set(this.h, 21, 0, this.tr ? 1 : 0); return; }
    if (m.salto !== undefined) this.sa = m.salto;
    if (m.apri) { this.id = m.id;
      const d = m.apri, p = e.blood_alloc(d.length, 16) >>> 0, q = e.blood_alloc(40, 16) >>> 0;
      if (!p || !q) throw new Error('memoria finita');
      new Uint8Array(e.memory.buffer, p, d.length).set(d);
      const h = e.sy_mot_apri(p, d.length, 0, 180, q, 10);
      e.blood_free(p, d.length); e.blood_free(q, 40);
      if (h) { if (this.h) e.sy_mot_chiudi(this.h); this.h = h; }
    } else if (!this.h) return;
    else if (m.set) for (const [c, i, v] of m.set) e.sy_mot_set(this.h, c, i, v);
    else if (m.tasto !== undefined) e.sy_mot_tasto(this.h, m.tasto, m.forza, m.giu ? 1 : 0);
    this.giro = 0;
  }
  process(_, [uscita]) {
    if (!this.h) return true;
    const c = uscita[0], e = this.e;
    try {
      e.sy_mot_rendi(this.h, this.p, c.length);
      if (this.mem !== e.memory.buffer) this.viste();
      for (const u of uscita) for (let i = 0; i < c.length; i++) u[i] = this.camp[i];
      if (this.giro-- <= 0) { this.giro = 5; e.sy_mot_stato(this.h, this.q, 11); const s = this.st.slice(), o = this.tr ? this.onde(this.tr) : undefined; this.port.postMessage({ t: currentTime + c.length / sampleRate, s, o, id: this.id, salto: this.sa }); }
    } catch (x) { this.guasto(x); }
    return true;
  }
}
registerProcessor('voce', Voce);
