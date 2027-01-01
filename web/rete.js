// Collegamento: "Locale" fa da server dentro il telefono (partita da solo), "Rete" parla con il server condiviso.
import { Stanza } from './regole.js';
export class Locale {
  constructor(su, dati, livello) { this.su = su; this.r = new Stanza(1, dati, livello); this.r.entra('io'); setTimeout(() => { su({ e: 'benvenuto', io: 0 }); su(this.r.pubblico()); }); }
  manda(m) { if (this.r && m.t !== 'p') for (const ev of this.r.messaggio('io', m)) this.su(ev); }
  chiudi() { this.r = null; this.su = () => { }; }
}
// schermo diviso: l'arbitro sta nella pagina che contiene le due metà
export class Vicina { constructor(i, su) { this.i = i; parent.hub.entra(i, su); } manda(m) { parent.hub.manda(this.i, m); } chiudi() { } }
let ident; // resta lo stesso se la pagina si ricarica: così si rientra nella propria partita
try { ident = sessionStorage.getItem('procione-id'); } catch { }
if (!ident) { ident = Array.from(crypto.getRandomValues(new Uint32Array(4)), v => v.toString(36)).join(''); try { sessionStorage.setItem('procione-id', ident); } catch { } }

export function identita(v) { if (v) { ident = v; try { sessionStorage.setItem('procione-id', v); } catch { } } return ident; }

export class Rete {
  constructor(codice, crea, su) { this.codice = codice; this.crea = crea; this.su = su; this.vivo = true; this.tentativi = 0; this.apri(); this.torna = () => { if (!document.hidden) this.controlla(); }; document.addEventListener('visibilitychange', this.torna); this.batte = setInterval(() => this.controlla(), 5000); }
  apri() {
    clearTimeout(this.rit); if (!this.vivo) return;
    const u = `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws/${this.codice}?id=${ident}${this.crea ? '&crea=1' : ''}`;
    let ws; try { ws = this.ws = new WebSocket(u); } catch { return this.riprova(); }
    this.ultimo = Date.now();
    ws.onmessage = m => {
      if (ws !== this.ws || !this.vivo) return; this.ultimo = Date.now(); if (m.data === 'pong') return;
      const ev = JSON.parse(m.data);
      if (ev.e === 'errore') { this.vivo = false; this.pulisci(); }
      if (ev.e === 'benvenuto') this.tentativi = 0;
      this.su(ev);
    };
    ws.onclose = e => { if (ws !== this.ws || !this.vivo) return; if (e.code === 4002) { this.chiudi(true); return; } this.su({ e: 'linea', ok: false }); this.riprova(); };
  }
  riprova() { clearTimeout(this.rit); this.rit = setTimeout(() => this.apri(), Math.min(6000, 500 * 2 ** this.tentativi++)); }
  controlla() { if (!this.vivo || document.hidden) return; const s = this.ws?.readyState; if (s === 1) { if (Date.now() - this.ultimo > 14000) { const w = this.ws; this.ws = null; w.close(); this.apri(); } else this.ws.send('ping'); } else if (s === 3) this.apri(); }
  manda(m) { if (this.ws?.readyState === 1) this.ws.send(JSON.stringify(m)); }
  pulisci() { clearInterval(this.batte); clearTimeout(this.rit); document.removeEventListener('visibilitychange', this.torna); }
  chiudi(avvisa) { this.vivo = false; this.pulisci(); const w = this.ws; this.ws = null; w?.close(); if (avvisa) this.su({ e: 'errore', motivo: 'altra' }); }
}
export async function serverPresente() {
  try { const r = await fetch('/api/ping', { cache: 'no-store', signal: AbortSignal.timeout(6000) }); return (await r.json()).procioni === 1; } catch { return false; }
}
