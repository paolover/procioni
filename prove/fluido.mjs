// Regolatore automatico (con tempi finti) e peso del disegno nella metropoli.
import { createRequire } from 'node:module'; import assert from 'node:assert'; const { chromium } = createRequire('/opt/npm-tools/')('playwright-core');
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }); let err = 0;
const p = await b.newPage({ viewport: { width: 1280, height: 720 } }); p.setDefaultTimeout(200000); await p.route(/googleapis|gstatic|sw\.js/, r => r.abort()); p.on('pageerror', e => { err++; console.log('ERR', e.stack); });
await p.goto('http://localhost:8123/'); await p.waitForFunction(() => window.__gioco && !document.getElementById('carica')); const c = s => p.evaluate(s => document.querySelector(s).click(), s);
const sim = (f, sec, da) => p.evaluate(([f, sec, da]) => { const g = __gioco, R = g.reg3, ms = eval(f); g.fermo = true; if (da !== null) Object.assign(R, { passo: da, buoni: 0, tregua: 8, prova: false, m0: 0, blocco: 0, minimo: 1, riposa: 0, tempi: [], erba: true }); let t = 0, cambi = 0, l = R.passo, vis = []; while (t < sec) { const v = ms(R.passo) / 1000; g.regola(v); t += v; if (R.passo !== l) { cambi++; l = R.passo; vis.push(l); } } return { passo: R.passo, cambi, vis: vis.join(''), tregua: R.tregua }; }, [f, sec, da]);
let r;
r = await sim('p => 16.7', 60, 0); console.log('veloce', r); assert.equal(r.cambi, 0);
r = await sim('p => Math.max(16.7, [30,27,23,19,16,14,12][p])', 120, 0); console.log('scheda lenta', r); assert.ok(r.passo >= 3 && r.passo <= 4); assert.ok(r.cambi < 12);
r = await sim('p => 16.7', 200, null); console.log('torna leggero, risale', r); assert.equal(r.passo, 0);
r = await sim('p => 33.3', 100, 0); console.log('schermo bloccato a 30', r); assert.equal(r.passo, 1);
r = await sim('p => 20', 60, 2); console.log('schermo a 50 Hz', r); assert.equal(r.passo, 0);
r = await sim('p => Math.max(16.7, [70,60,52,45,38,33,24][p])', 60, 0); console.log('lentissimo', r);
await p.evaluate(() => { Object.assign(__gioco.reg3, { passo: 0, cambia: true }); __gioco.fermo = false; });
await c('[data-liv="3"]'); await p.waitForFunction(() => __gioco.G.livello === 3); await c('#solo'); await p.waitForFunction(() => __gioco.G.fase === 'pronti' && !document.getElementById('pronto').disabled); await c('#pronto'); await p.waitForFunction(() => __gioco.G.fase === 'scelta'); await c('[data-tipo]'); await c('#via'); await p.waitForFunction(() => __gioco.G.corre);
for (const k of [0, 1, 3]) { await p.evaluate(k => { const g = __gioco; g.fermo = true; Object.assign(g.reg3, { passo: k, cambia: true }); g.r3.info.autoReset = false; g.r3.info.reset(); g.scatto = true; }, k); await p.waitForFunction(() => !__gioco.scatto && __gioco.r3.info.render.calls > 0); console.log('passo', k, await p.evaluate(() => { const g = __gioco, i = g.r3.info.render, tutto = [i.calls, i.triangles]; g.r3.info.reset(); g.r3.render(g.scena, g.cam); return JSON.stringify({ tutto, senzaOmbre: [i.calls, i.triangles], larghezza: document.getElementById('c').width }); })); await p.screenshot({ path: `/tmp/fl${k}.png` }); }
await b.close(); assert.equal(err, 0); console.log('TUTTO BENE');
