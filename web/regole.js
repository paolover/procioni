// Regole del gioco: le usano sia il telefono (partita da solo) sia il server (partita in due).
export const META_SOLO = 50;    // punti per vincere da soli
export const META_DUE = 100;    // punti per vincere in due
export const meta = posti => posti === 2 ? META_DUE : META_SOLO;
export const PUNTI_FINESTRA = 5;
export const PUNTI_BIDONE = 2;
export const PENALITA = 2;      // punti persi per ogni procione catturato
export const FERMO_MAX = 4;     // secondi da fermo prima della cattura
export const PRIGIONE = 8;     // secondi in gabbia
export const RICARICA = 20;     // secondi prima di poter ritentare lo stesso posto
const PROB = { f: 0.6, b: 0.6 };

export const ALFABETO = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; // senza lettere che si confondono
export function nuovoCodice() {
  const r = crypto.getRandomValues(new Uint32Array(6));
  return Array.from(r, v => ALFABETO[v % ALFABETO.length]).join('');
}
export const codiceValido = c => /^[A-HJKMNP-Z2-9]{6}$/.test(c);

export class Stanza {
  constructor(posti, dati) {
    this.s = dati || { posti, fase: 'pronti', punti: 0, g: [], vuoti: {} };
  }
  entra(id) {
    const g = this.s.g;
    let i = g.findIndex(p => p.id === id);
    if (i < 0) {
      if (g.length < this.s.posti) i = g.push({ id, pronto: false, tipo: null, gabbia: 0, dentro: true }) - 1;
      else { // chi è uscito senza salvare lascia il posto a un altro
        i = g.findIndex(p => p.via); if (i < 0) return -1;
        g[i].id = id;
      }
    }
    g[i].dentro = true; g[i].via = false;
    return i;
  }
  esce(id) { const p = this.s.g.find(p => p.id === id); if (p) p.dentro = false; }
  pubblico() {
    const { posti, fase, punti, g, pausa, chi } = this.s;
    return { e: 'stato', posti, fase, punti, pausa: !!pausa, chi, g: g.map(p => ({ pronto: p.pronto, tipo: p.tipo, dentro: p.dentro })) };
  }
  // Riceve un messaggio da un giocatore e restituisce gli eventi da mandare a tutti.
  // Un evento con "solo" va soltanto a quel giocatore.
  messaggio(id, m, ora = Date.now(), caso = Math.random) {
    const s = this.s, io = s.g.findIndex(p => p.id === id), p = s.g[io];
    if (!p || !m) return [];
    const tutti = f => s.g.length === s.posti && s.g.every(f);
    if (s.pausa && ['bussa', 'preso'].includes(m.t)) return [];
    switch (m.t) {
      case 'pausa': case 'salva':
        if (s.fase !== 'corsa') return [];
        if (!s.pausa) { s.pausa = ora; s.chi = io; }
        return [this.pubblico()];
      case 'riprendi': {
        if (!s.pausa) return [];
        const d = ora - s.pausa; // il tempo passato in pausa non conta
        s.g.forEach(q => { if (q.gabbia > s.pausa) q.gabbia += d; });
        for (const k in s.vuoti) if (s.vuoti[k] > s.pausa) s.vuoti[k] += d;
        s.pausa = 0; return [this.pubblico()];
      }
      case 'lascia': p.via = true; return [];
      case 'pronto':
        if (s.fase !== 'pronti') return [];
        p.pronto = true;
        if (tutti(q => q.pronto)) s.fase = 'scelta';
        return [this.pubblico()];
      case 'tipo':
        if (s.fase !== 'scelta' || !['m', 'f'].includes(m.v)) return [];
        p.tipo = m.v;
        if (tutti(q => q.tipo)) { s.fase = 'corsa'; s.pausa = 0; s.punti = 0; s.vuoti = {}; s.g.forEach(q => q.gabbia = 0); }
        return [this.pubblico()];
      case 'bussa': {
        if (s.fase !== 'corsa' || !/^[fb]\d{1,3}$/.test(m.id) || p.gabbia > ora) return [];
        if ((s.vuoti[m.id] || 0) > ora) return [{ e: 'vuoto', id: m.id, solo: io }];
        s.vuoti[m.id] = ora + RICARICA * 1000;
        const tipo = m.id[0], ok = caso() < PROB[tipo];
        const punti = ok ? (tipo === 'f' ? PUNTI_FINESTRA : PUNTI_BIDONE) : 0;
        s.punti += punti;
        const ev = [{ e: 'esito', id: m.id, da: io, ok, punti, tot: s.punti, cibo: Math.floor(caso() * 4) }];
        if (s.punti >= meta(s.posti)) { s.fase = 'vinto'; ev.push(this.pubblico()); }
        return ev;
      }
      case 'preso': {
        if (s.fase !== 'corsa') return [];
        const chi = (m.abbraccio ? s.g.map((_, i) => i) : [io]).filter(i => s.g[i].gabbia <= ora && s.g[i].dentro);
        if (!chi.includes(io)) return [];
        chi.forEach(i => s.g[i].gabbia = ora + PRIGIONE * 1000 - 500);
        const prima = s.punti;
        s.punti = Math.max(0, s.punti - PENALITA * chi.length);
        return [{ e: 'preso', chi, abbraccio: !!m.abbraccio, persi: prima - s.punti, tot: s.punti }];
      }
      case 'ancora':
        if (s.fase === 'vinto') { s.fase = 'pronti'; s.punti = 0; s.g.forEach(q => { q.pronto = false; q.tipo = null; q.gabbia = 0; }); }
        if (s.fase !== 'pronti') return [];
        return this.messaggio(id, { t: 'pronto' }, ora, caso);
    }
    return [];
  }
}
