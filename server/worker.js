// Server condiviso di Procioni Golosi (Cloudflare Workers + Durable Objects).
// Ogni codice di accesso corrisponde a una stanza con al massimo due giocatori.
import { Stanza, codiceValido } from '../web/regole.js';

export default {
  async fetch(req, env) {
    const u = new URL(req.url);
    if (u.pathname === '/api/ping') return Response.json({ procioni: 1 }, { headers: { 'cache-control': 'no-store' } });
    // indirizzo corto da scrivere sulla TV per scaricare l'app
    if (u.pathname === '/tv') return Response.redirect('https://github.com/paolover/procioni/releases/latest/download/ProcioniGolosi.apk', 302);
    const m = u.pathname.match(/^\/ws\/([A-Z0-9]{6})$/);
    if (m && codiceValido(m[1])) {
      if (req.headers.get('Upgrade') !== 'websocket') return new Response('Serve un WebSocket', { status: 426 });
      // solo le pagine di questo stesso sito possono entrare nelle stanze
      const o = req.headers.get('Origin');
      if (o && new URL(o).host !== u.host) return new Response('Origine non ammessa', { status: 403 });
      return env.STANZE.get(env.STANZE.idFromName(m[1])).fetch(req);
    }
    return new Response('Non trovato', { status: 404 });
  }
};

const DURATA = 6 * 3600 * 1000;           // una stanza vuota viene cancellata dopo 6 ore
const SALVATA = 30 * 24 * 3600 * 1000;    // una partita salvata resta per 30 giorni

export class StanzaCondivisa {
  constructor(ctx) {
    this.ctx = ctx;
    ctx.blockConcurrencyWhile(async () => {
      const d = await ctx.storage.get('s');
      this.r = d ? new Stanza(2, d) : null;
    });
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'));
  }
  async fetch(req) {
    const u = new URL(req.url), id = (u.searchParams.get('id') || '').slice(0, 40), crea = u.searchParams.has('crea');
    const [client, ws] = Object.values(new WebSocketPair());
    this.ctx.acceptWebSocket(ws);
    const no = motivo => {
      ws.serializeAttachment({ id: null });
      ws.send(JSON.stringify({ e: 'errore', motivo })); ws.close(4001, motivo);
      return new Response(null, { status: 101, webSocket: client });
    };
    if (id.length < 8) return no('id');
    if (!this.r) {
      if (!crea) return no('nessuna');
      this.r = new Stanza(2);
      await this.ctx.storage.setAlarm(Date.now() + DURATA);
    } else if (crea && this.r.s.g[0]?.id !== id) return no('occupata');
    const io = this.r.entra(id);
    if (io < 0) return no('piena');
    for (const w of this.ctx.getWebSockets()) if (w !== ws && w.deserializeAttachment()?.id === id) { w.serializeAttachment({ id: null }); w.close(4002, 'altra scheda'); }
    ws.serializeAttachment({ id });
    ws.send(JSON.stringify({ e: 'benvenuto', io }));
    await this.salva();
    this.manda([this.r.pubblico()]);
    return new Response(null, { status: 101, webSocket: client });
  }
  salva() { return this.ctx.storage.put('s', this.r.s); }
  manda(eventi, tranne) {
    for (const w of this.ctx.getWebSockets()) {
      const id = w.deserializeAttachment()?.id;
      if (!id || w === tranne) continue;
      const io = this.r.s.g.findIndex(p => p.id === id);
      for (const ev of eventi) if (ev.solo === undefined || ev.solo === io) try { w.send(JSON.stringify(ev)); } catch { }
    }
  }
  async webSocketMessage(ws, testo) {
    if (typeof testo !== 'string' || testo.length > 600 || !this.r) return;
    const id = ws.deserializeAttachment()?.id; if (!id) return;
    let m; try { m = JSON.parse(testo); } catch { return; }
    if (m?.t === 'p') { // posizione: si inoltra e basta
      if (Array.isArray(m.d) && m.d.length <= 12 && m.d.every(Number.isFinite)) this.manda([{ e: 'p', d: m.d }], ws);
      return;
    }
    const ev = this.r.messaggio(id, m);
    if (m?.t === 'salva' && ev.length) await this.ctx.storage.setAlarm(Date.now() + SALVATA);
    if (ev.length || m?.t === 'lascia') { this.manda(ev); await this.salva(); }
  }
  async webSocketClose(ws) {
    const id = ws.deserializeAttachment()?.id;
    if (!id || !this.r) return;
    if (this.ctx.getWebSockets().some(w => w !== ws && w.readyState === 1 && w.deserializeAttachment()?.id === id)) return;
    this.r.esce(id); this.manda([this.r.pubblico()], ws); await this.salva();
  }
  webSocketError(ws) { return this.webSocketClose(ws); }
  async alarm() {
    if (this.ctx.getWebSockets().length) return this.ctx.storage.setAlarm(Date.now() + DURATA);
    this.r = null; await this.ctx.storage.deleteAll();
  }
}
