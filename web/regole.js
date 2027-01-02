// Regole del gioco: le usano sia il telefono (partita da solo) sia il server (partita in due).
export const META_SOLO = 50;    // punti per vincere da soli
export const META_DUE = 100;    // punti per vincere in due
export const meta = posti => posti === 2 ? META_DUE : META_SOLO;
export const PUNTI_FINESTRA = 5;
export const PUNTI_BIDONE = 2;
export const PENALITA = 2;      // punti persi per ogni procione catturato
export const FERMO_MAX = 4;     // secondi da fermo prima della cattura
export const FERMO_BAGNATO = 6; // con pioggia, neve e temporale le guardie scivolano e ci mettono di più
export const LENTEZZA = 0.55;    // velocità dei procioni impauriti dal temporale
export const PRIGIONE = 8;     // secondi in gabbia
export const RICARICA = 20;     // secondi prima di poter ritentare lo stesso posto
export const TAVOLA_SEC = 10;    // secondi in casa, al sicuro dalle guardie
export const TAVOLA_PUNTI = 10;  // punti di un pranzo completo, per ogni procione a tavola
export const BOCCONI = 5;        // in quante volte arrivano i punti
export const INGRESSO = 1.9;     // secondi tra la bussata e la tavola
export const INGRESSO_DUE = 4.4; // in due: chi bussa aspetta l'amico sulla porta
export const LIVELLI = 4;         // 1 il paese, 2 la città, 3 la metropoli
export const ALBERO = 19;         // al massimo quanto può restare fermo il tempo per ogni riposo
export const DURATE = [0, 180, 240, 300, 300], durata = liv => DURATE[liv] || 180; // secondi per arrivare ai punti: paese 3 minuti, città 4, metropoli 5, Verona 5; la pausa non conta
export const OGGETTI = 6;        // cianfrusaglie in ogni soffitta
const RICARICA_SOFFITTA = 75;
export const COCCOLE = 5; // secondi persi tra le coccole degli impiegati
const RICARICA_PORTA = 45;
// funghi nei prati: specie 0 porcino, 1 ovolo malefico (rosso a puntini), 2 prataiolo, 3 tignosa verdognola
export const FUNGHI = 60, PUNTI_FUNGO = 2, TOSSE = 8, RICARICA_FUNGO = 40;
export const specieFungo = i => i % 4, fungoBuono = i => i % 2 === 0;
const PROB = { f: 0.6, b: 0.6, p: 0.5, s: 0.65, h: 0.65, i: 0.5 };

// Che tempo fa dopo "sec" secondi di partita: stessa sequenza per tutti i giocatori della stanza.
export function meteo(seme, sec) {
  let s = seme | 0; const r = () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  let fine = 25 + r() * 15, neve = r() < .5; if (sec < fine) return 'sole';
  for (let i = 0; i < 400; i++) {
    const giro = neve ? [['neve', 35 + r() * 15]] : [['pioggia', 14 + r() * 8], ['temporale', 12], ['pioggia', 10 + r() * 8]];
    giro.push(['sole', 28 + r() * 17]); neve = r() < .2 ? neve : !neve;
    for (const [tipo, d] of giro) { fine += d; if (sec < fine) return tipo; }
  }
  return 'sole';
}

// Chi è in casa: sempre dieci famiglie su quindici, e ogni 90 secondi cambiano.
export function abitata(seme, sec, casa) { const s = Math.sin((seme % 9973) * 12.9898 + Math.floor(sec / 90) * 37.7) * 43758.5453; return (casa * 7 + Math.floor((s - Math.floor(s)) * 15)) % 15 < 10; }

export const ALFABETO = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; // senza lettere che si confondono
export function nuovoCodice() {
  const r = crypto.getRandomValues(new Uint32Array(6));
  return Array.from(r, v => ALFABETO[v % ALFABETO.length]).join('');
}
export const codiceValido = c => /^[A-HJKMNP-Z2-9]{6}$/.test(c);

export class Stanza {
  constructor(posti, dati, livello = 1) {
    this.s = dati || { livello, posti, fase: 'pronti', punti: 0, g: [], vuoti: {} };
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
  esce(id) { const p = this.s.g.find(p => p.id === id); if (p) { p.dentro = false; p.albero = false; this.orologio(Date.now()); } }
  // il tempo si ferma mentre si riposa sugli alberi; in due, quando ci sono saliti tutti e due
  orologio(ora) { const s = this.s, si = s.fase === 'corsa' && s.g.length > 0 && s.g.every(q => q.albero || !q.dentro) && s.g.some(q => q.albero); if (si && !s.fermo) { s.fermo = ora; return true; } if (!si && s.fermo) { if (s.scade) s.scade += Math.min(ora - s.fermo, ALBERO * 1000); s.fermo = 0; return true; } return false; }
  pubblico(ora = Date.now()) {
    if (this.s.fase === 'corsa' && !this.s.meteo) this.s.meteo = { seme: Math.floor(Math.random() * 1e9), dal: ora };
    if (this.s.fase === 'corsa' && !this.s.scade) this.s.scade = (this.s.pausa || ora) + durata(this.s.livello) * 1000;
    const mt = this.s.meteo;
    const { posti, fase, punti, g, pausa, chi } = this.s;
    return { e: 'stato', posti, fase, punti, pausa: !!pausa, chi, seme: mt?.seme, sec: mt ? ((pausa || ora) - mt.dal) / 1000 : 0, livello: this.s.livello || 1, resta: this.s.scade ? Math.max(0, (this.s.scade - (pausa || ora) + (this.s.fermo ? Math.min((pausa || ora) - this.s.fermo, ALBERO * 1000) : 0)) / 1000) : undefined, fermo: !!this.s.fermo, g: g.map(p => ({ pronto: p.pronto, tipo: p.tipo, dentro: p.dentro })) };
  }
  // Riceve un messaggio da un giocatore e restituisce gli eventi da mandare a tutti.
  // Un evento con "solo" va soltanto a quel giocatore.
  arrivati(ora) { const s = this.s; s.fase = (s.livello || 1) < LIVELLI ? 'passaggio' : 'vinto'; if (s.fase === 'passaggio') s.g.forEach(q => { q.pronto = false; }); return this.pubblico(ora); }
  messaggio(id, m, ora = Date.now(), caso = Math.random) {
    const s = this.s, io = s.g.findIndex(p => p.id === id), p = s.g[io];
    if (!p || !m) return [];
    const tutti = f => s.g.length === s.posti && s.g.every(f);
    if (s.pausa && ['bussa', 'preso', 'boccone', 'tempo'].includes(m.t)) return [];
    if (s.fase === 'corsa' && !s.pausa && s.scade && ora >= s.scade + (s.fermo ? Math.min(ora - s.fermo, ALBERO * 1000) : 0) && ['bussa', 'preso', 'boccone', 'tempo'].includes(m.t)) { s.fase = 'scaduto'; return [this.pubblico(ora)]; }
    switch (m.t) {
      case 'pausa': case 'salva':
        if (s.fase !== 'corsa') return [];
        if (!s.pausa) { s.pausa = ora; s.chi = io; }
        return [this.pubblico(ora)];
      case 'riprendi': {
        if (!s.pausa) return [];
        const d = ora - s.pausa; // il tempo passato in pausa non conta
        s.g.forEach(q => { if (q.gabbia > s.pausa) q.gabbia += d; if (q.salvo > s.pausa) q.salvo += d; if (q.tavola) q.tavola.dal += d; });
        for (const k in s.vuoti) if (s.vuoti[k] > s.pausa) s.vuoti[k] += d;
        if (s.meteo) s.meteo.dal += d; if (s.scade) s.scade += d; if (s.fermo) s.fermo += d;
        s.pausa = 0; return [this.pubblico(ora)];
      }
      case 'lascia': p.via = true; return [];
      case 'livello': // chi crea la partita sceglie da dove partire
        if (s.fase !== 'pronti' || io !== 0 || ![1, 2, 3, 4].includes(m.liv)) return [];
        s.livello = m.liv; return [this.pubblico()];
      case 'pronto':
        if (s.fase !== 'pronti') return [];
        p.pronto = true;
        if (tutti(q => q.pronto)) s.fase = 'scelta';
        return [this.pubblico()];
      case 'tipo':
        if (s.fase !== 'scelta' || !['m', 'f'].includes(m.v)) return [];
        p.tipo = m.v;
        if (tutti(q => q.tipo)) { s.fase = 'corsa'; s.fermo = 0; s.g.forEach(q => { q.albero = false; }); s.scade = ora + (durata(s.livello) + 3.2) * 1000; /* il conto alla rovescia non conta */ s.pausa = 0; s.meteo = null; s.punti = 0; s.vuoti = {}; s.g.forEach(q => { q.gabbia = q.salvo = 0; q.tavola = null; }); }
        return [this.pubblico(ora)];
      case 'bussa': {
        if (s.fase !== 'corsa' || !/^[fbpmshvi]\d{1,3}$/.test(m.id) || p.gabbia > ora || p.salvo > ora) return [];
        if ((s.vuoti[m.id] || 0) > ora) return [{ e: 'vuoto', id: m.id, solo: io }];
        const tipo = m.id[0], nf = +m.id.slice(1), ok = tipo === 'v' ? true : tipo === 'm' ? fungoBuono(nf) : caso() < PROB[tipo];
        if (tipo === 'm' && nf >= FUNGHI) return [];
        if (tipo === 'p' && s.meteo && !abitata(s.meteo.seme, (ora - s.meteo.dal) / 1000, nf)) { s.vuoti[m.id] = ora + RICARICA * 1000; return [{ e: 'porta', id: m.id, da: io, ok: false, vuota: true, chi: [] }]; } // non c'è nessuno: la porta resta chiusa
        s.vuoti[m.id] = ora + (tipo === 'p' ? RICARICA_PORTA : tipo === 'm' || tipo === 'v' ? RICARICA_FUNGO : tipo === 's' || tipo === 'i' ? RICARICA_SOFFITTA : RICARICA) * 1000;
        if (tipo === 'p') { // porta: o scappano spaventati, o si va tutti a tavola
          if (!ok) return [{ e: 'porta', id: m.id, da: io, ok, chi: [] }];
          const chi = s.g.map((_, i) => i).filter(i => i === io || (m.vicino && s.g[i].dentro && s.g[i].gabbia <= ora && !(s.g[i].salvo > ora)));
          const ing = chi.length > 1 ? INGRESSO_DUE : INGRESSO;
          chi.forEach(i => s.g[i].salvo = ora + (ing + TAVOLA_SEC + 1.5) * 1000);
          p.tavola = { dal: ora + ing * 1000, presi: 0, chi };
          return [{ e: 'porta', id: m.id, da: io, ok, chi }];
        }
        const punti = ok ? (tipo === 'f' || tipo === 'h' || tipo === 'i' ? PUNTI_FINESTRA : tipo === 'm' || tipo === 'v' ? PUNTI_FUNGO : PUNTI_BIDONE) : 0;
        s.punti += punti;
        const ev = [{ e: 'esito', id: m.id, da: io, ok, punti, tot: s.punti, cibo: Math.floor(caso() * 4) }];
        if (s.punti >= meta(s.posti)) ev.push(this.arrivati(ora));
        return ev;
      }
      case 'boccone': {
        const t = s.g[m.da]?.tavola;
        if (s.fase !== 'corsa' || !t || !t.chi.includes(io) || m.k !== t.presi + 1 || t.presi >= BOCCONI || ora < t.dal + m.k * TAVOLA_SEC / BOCCONI * 1000 - 700) return [];
        t.presi++; const punti = TAVOLA_PUNTI / BOCCONI * t.chi.length; s.punti += punti; // mangiano tutti: ognuno porta i suoi punti
        const ev = [{ e: 'boccone', da: m.da, chi: t.chi, punti, tot: s.punti }];
        if (s.punti >= meta(s.posti)) ev.push(this.arrivati(ora));
        return ev;
      }
      case 'preso': {
        if (s.fase !== 'corsa') return [];
        // si va in gabbia uno per volta: se l'amico è già stato preso, l'abbraccio finito male non conta più
        if (p.gabbia > ora || p.salvo > ora || (m.abbraccio && s.g.some((q, i) => i !== io && q.gabbia > ora))) return [];
        const chi = [io];
        chi.forEach(i => s.g[i].gabbia = ora + PRIGIONE * 1000 - 500);
        const prima = s.punti;
        s.punti = Math.max(0, s.punti - PENALITA * chi.length);
        return [{ e: 'preso', chi, abbraccio: !!m.abbraccio, persi: prima - s.punti, tot: s.punti }];
      }
      case 'insieme': // chi entra, sale o scende porta con sé l'amico vicino: lo decide il telefono dell'amico
        if (s.fase !== 'corsa' || s.pausa || s.g.length < 2 || !/^[eptqlugwzi]\d{0,3}$/.test(m.id) || !Number.isInteger(m.d) || !Number.isInteger(m.n)) return [];
        return [{ e: 'insieme', da: io, id: m.id, d: m.d, n: m.n, solo: 1 - io }];
      case 'albero': if (s.fase !== 'corsa' || s.pausa) return []; p.albero = !!m.su; return this.orologio(ora) ? [this.pubblico(ora)] : [];
      case 'avanti': // livello superato: si prosegue quando sono pronti tutti quelli collegati
        if (s.fase !== 'passaggio') return []; p.pronto = true;
        if (s.g.every(q => q.pronto || !q.dentro)) { s.livello = (s.livello || 1) + 1; s.fase = 'corsa'; s.punti = 0; s.vuoti = {}; s.pausa = 0; s.meteo = null; s.fermo = 0; s.scade = ora + (durata(s.livello) + 3.2) * 1000; s.g.forEach(q => { q.albero = false; q.gabbia = q.salvo = 0; q.tavola = null; q.pronto = true; }); }
        return [this.pubblico(ora)];
      case 'ancora':
        if (s.fase === 'vinto') s.livello = 1; // dopo un tempo scaduto si riprova lo stesso livello
        if (s.fase === 'vinto' || s.fase === 'scaduto') { s.fase = 'pronti'; s.punti = 0; s.g.forEach(q => { q.pronto = false; q.tipo = null; q.gabbia = 0; }); }
        if (s.fase !== 'pronti') return [];
        return this.messaggio(id, { t: 'pronto' }, ora, caso);
    }
    return [];
  }
}
