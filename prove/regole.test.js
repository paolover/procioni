import assert from 'node:assert'; import { meteo, Stanza, nuovoCodice, codiceValido } from '../web/regole.js';
for (let i = 0; i < 500; i++) assert(codiceValido(nuovoCodice()));
const s = new Stanza(2); assert.equal(s.entra('a'), 0); assert.equal(s.entra('b'), 1); assert.equal(s.entra('c'), -1);
s.messaggio('a', { t: 'pronto' }); assert.equal(s.s.fase, 'pronti'); s.messaggio('b', { t: 'pronto' }); assert.equal(s.s.fase, 'scelta');
s.messaggio('a', { t: 'tipo', v: 'm' }); s.messaggio('b', { t: 'tipo', v: 'f' }); assert.equal(s.s.fase, 'corsa');
const si = () => .1, no = () => .99; let t = 1e6;
s.messaggio('a', { t: 'bussa', id: 'f1' }, t, si); s.messaggio('b', { t: 'bussa', id: 'b1' }, t, si); assert.equal(s.s.punti, 7);
assert.equal(s.messaggio('b', { t: 'bussa', id: 'f1' }, t, si)[0].e, 'vuoto'); s.messaggio('b', { t: 'bussa', id: 'f2' }, t, no); assert.equal(s.s.punti, 7);
s.messaggio('a', { t: 'preso' }, t); assert.equal(s.s.punti, 5); assert.deepEqual(s.messaggio('a', { t: 'bussa', id: 'f3' }, t + 5000, si), []);
t += 11000; s.messaggio('a', { t: 'preso', abbraccio: true }, t); assert.deepEqual(s.messaggio('b', { t: 'preso', abbraccio: true }, t + 50), []); assert.equal(s.s.punti, 3); /* uno solo in gabbia */
t += 11000;
s.messaggio('a', { t: 'bussa', id: 'f8' }, t, no); s.messaggio('a', { t: 'preso' }, t); assert.equal(s.s.punti, 1); s.messaggio('b', { t: 'pausa' }, t + 1000); assert(s.pubblico().pausa); assert.deepEqual(s.messaggio('b', { t: 'bussa', id: 'f9' }, t + 2000, si), []);
s.messaggio('a', { t: 'riprendi' }, t + 61000); assert(!s.pubblico().pausa); assert.deepEqual(s.messaggio('a', { t: 'bussa', id: 'f9' }, t + 65000, si), []); assert.equal(s.messaggio('b', { t: 'bussa', id: 'f8' }, t + 66000, si)[0].e, 'vuoto');
assert.equal(s.entra('c'), -1); s.messaggio('b', { t: 'lascia' }); assert.equal(s.entra('c'), 1); assert.equal(s.entra('b'), -1); t += 90000;
for (let i = 10; s.s.fase === 'corsa'; i++) s.messaggio('a', { t: 'bussa', id: 'f' + i }, t, si); assert(s.s.punti >= 100); assert.equal(s.s.fase, 'passaggio'); { const u = new Stanza(1); u.entra('io'); u.messaggio('io', { t: 'pronto' }); u.messaggio('io', { t: 'tipo', v: 'm' }); let k = 0; while (u.s.fase === 'corsa') u.messaggio('io', { t: 'bussa', id: 'f' + k++ }, 1e6, si); assert.equal(u.s.punti, 50); }
{ const u = new Stanza(2); u.entra('a'); u.entra('b'); for (const i of 'ab') u.messaggio(i, { t: 'pronto' }); for (const i of 'ab') u.messaggio(i, { t: 'tipo', v: 'm' });
  let q = 1e6; u.s.meteo = null; assert.equal(u.messaggio('a', { t: 'bussa', id: 'p1' }, q, no)[0].ok, false); assert.deepEqual(u.messaggio('a', { t: 'bussa', id: 'p2', vicino: true }, q, si)[0].chi, [0, 1]);
  assert.deepEqual(u.messaggio('b', { t: 'preso' }, q + 5000), []); assert.deepEqual(u.messaggio('a', { t: 'preso', abbraccio: true }, q + 5000), []); assert.deepEqual(u.messaggio('a', { t: 'boccone', da: 0, k: 1 }, q + 2000), []);
  for (let k = 1; k <= 6; k++) for (const i of 'ab') u.messaggio(i, { t: 'boccone', da: 0, k }, q + 4400 + k * 3000); assert.equal(u.s.punti, 20); assert.equal(u.messaggio('b', { t: 'preso' }, q + 22000).length, 1); }
{ const v = {}; for (let q = 0; q < 40; q++) { let p, dur = 0; for (let t = 0; t < 600; t++) { const m = meteo(q * 7919, t); v[m] = (v[m] || 0) + 1; assert.equal(m, meteo(q * 7919, t)); if (m === 'temporale') { dur++; assert(dur <= 13); } else dur = 0; p = m; } } assert(v.sole && v.pioggia && v.neve && v.temporale); console.log(v); }
{ const u = new Stanza(1); u.entra('io'); u.messaggio('io', { t: 'pronto' }); u.messaggio('io', { t: 'tipo', v: 'm' }); u.messaggio('io', { t: 'bussa', id: 'm0' }, 1e6); u.messaggio('io', { t: 'bussa', id: 'm2' }, 1e6); assert.equal(u.messaggio('io', { t: 'bussa', id: 'm1' }, 1e6)[0].ok, false); assert.deepEqual(u.messaggio('io', { t: 'bussa', id: 'm99' }, 1e6), []); assert.equal(u.s.punti, 4); }
console.log('regole ok');

{ // case vuote: dieci abitate su quindici, e dove non c'è nessuno la porta resta chiusa
  const { abitata, Stanza: St } = await import('../web/regole.js'); for (let k = 0; k < 300; k++) { let n = 0; for (let c = 0; c < 15; c++) n += abitata(k * 7919, k * 31, c); assert.equal(n, 10); }
  const u = new St(1); u.entra('io'); u.messaggio('io', { t: 'pronto' }, 1e6); u.messaggio('io', { t: 'tipo', v: 'm' }, 1e6); u.s.meteo = { seme: 1234, dal: 1e6 }; let ch = 0;
  for (let c = 0; c < 15; c++) { u.s.g[0].salvo = 0; const e = u.messaggio('io', { t: 'bussa', id: 'p' + c }, 1e6 + 5000, () => .1)[0]; assert.equal(!!e.vuota, !abitata(1234, 5, c)); if (e.vuota) { ch++; assert.equal(e.chi.length, 0); assert.equal(e.ok, false); } else assert.equal(e.ok, true); } assert.equal(ch, 5); console.log('case vuote ok'); }

{ // cinque minuti: scadono una volta sola, la pausa li ferma, poi si rigioca
  const { Stanza: St, durata } = await import('../web/regole.js'), DURATA = durata(1); const u = new St(2); u.entra('a'); u.entra('b'); let t = 5e6; for (const i of 'ab') u.messaggio(i, { t: 'pronto' }, t); for (const i of 'ab') u.messaggio(i, { t: 'tipo', v: 'm' }, t);
  assert(Math.abs(u.pubblico(t).resta - DURATA - 3.2) < .01); t += 100e3; assert.deepEqual(u.messaggio('a', { t: 'tempo' }, t), []); u.messaggio('a', { t: 'pausa' }, t); t += 900e3; assert.deepEqual(u.messaggio('a', { t: 'tempo' }, t), []); assert(Math.abs(u.pubblico(t).resta - 83.2) < .01); u.messaggio('b', { t: 'riprendi' }, t);
  t += 83e3; assert.deepEqual(u.messaggio('a', { t: 'tempo' }, t), []); t += 300; const e = u.messaggio('b', { t: 'tempo' }, t); assert.equal(e[0].fase, 'scaduto'); assert.deepEqual(u.messaggio('a', { t: 'tempo' }, t), []); assert.deepEqual(u.messaggio('a', { t: 'bussa', id: 'f1' }, t), []);
  u.messaggio('a', { t: 'ancora' }, t); assert.equal(u.s.fase, 'pronti'); u.messaggio('b', { t: 'ancora' }, t); assert.equal(u.s.fase, 'scelta'); for (const i of 'ab') u.messaggio(i, { t: 'tipo', v: 'f' }, t); assert(u.pubblico(t).resta > DURATA); assert.equal(u.s.punti, 0); console.log('cinque minuti ok'); }

{ // dal paese alla città: si passa quando sono pronti tutti e due
  const { Stanza: St, durata } = await import('../web/regole.js'), DURATA = durata(1); const u = new St(2); let t = 7e6; u.entra('a'); u.entra('b'); for (const i of 'ab') u.messaggio(i, { t: 'pronto' }, t); for (const i of 'ab') u.messaggio(i, { t: 'tipo', v: 'm' }, t); assert.equal(u.pubblico(t).livello, 1);
  const vai = () => { for (let i = 0; u.s.fase === 'corsa'; i++) u.messaggio('a', { t: 'bussa', id: 'f' + i }, t, () => .1); }; vai(); assert.equal(u.s.fase, 'passaggio'); u.messaggio('a', { t: 'avanti' }, t); assert.equal(u.s.fase, 'passaggio'); t += 50e3; u.messaggio('b', { t: 'avanti' }, t); const q = u.pubblico(t); assert.equal(q.fase, 'corsa'); assert.equal(q.livello, 2); assert.equal(q.punti, 0); assert(q.resta > durata(2) && q.resta < durata(2) + 4); assert.equal(q.g[0].tipo, 'm');
  vai(); assert.equal(u.s.fase, 'passaggio'); for (const i of 'ab') u.messaggio(i, { t: 'avanti' }, t); assert.equal(u.pubblico(t).livello, 3); vai(); assert.equal(u.s.fase, 'passaggio'); for (const i of 'ab') u.messaggio(i, { t: 'avanti' }, t); assert.equal(u.pubblico(t).livello, 4); vai(); assert.equal(u.s.fase, 'vinto'); u.messaggio('a', { t: 'ancora' }, t); assert.equal(u.s.livello, 1);
  const w = new St(2); w.entra('a'); w.entra('b'); w.s.fase = 'passaggio'; w.esce('b'); w.messaggio('a', { t: 'avanti' }, t); assert.equal(w.s.fase, 'corsa'); w.s.scade = t; w.messaggio('a', { t: 'tempo' }, t); w.messaggio('a', { t: 'ancora' }, t); assert.equal(w.s.livello, 2); console.log('livelli ok'); }
