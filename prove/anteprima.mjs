// Nel menu lo sfondo segue il livello scelto: paese, città, metropoli, anche riaprendo e tornando da una partita.
import { createRequire } from 'node:module'; import assert from 'node:assert'; const { chromium } = createRequire('/opt/npm-tools/')('playwright-core');
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }); let err = 0;
for (const [nome, w, h, q] of [['tel', 390, 760, ''], ['pc', 1280, 720, '']]) {
  const c = await b.newContext({ viewport: { width: w, height: h } }); await c.route(/googleapis|gstatic|sw\.js/, r => r.abort()); const p = await c.newPage(); p.setDefaultTimeout(120000); p.on('pageerror', e => { err++; console.log('ERR', e.stack); });
  const su = () => p.waitForFunction(() => window.__gioco && !document.getElementById('carica')), clic = s => p.evaluate(s => document.querySelector(s).click(), s), liv = l => p.waitForFunction(l => __gioco.G.livello === l && !document.querySelector('[data-attesa]'), l);
  await p.goto('http://localhost:8123/' + q); await su();
  for (const l of [1, 2, 3, 1, 3, 2]) { await clic(`[data-liv="${l}"]`); await liv(l); await p.waitForTimeout(1500); await p.screenshot({ path: `/tmp/ant-${nome}-${l}.png` }); console.log(nome, 'livello', l); }
  await p.reload(); await su(); await liv(2); console.log(nome, 'ricordato alla riapertura');
  await clic('[data-liv="3"]'); await clic('#solo'); await p.waitForFunction(() => !document.getElementById('pronto').disabled && __gioco.G.fase === 'pronti'); await clic('#pronto'); await p.waitForFunction(() => __gioco.G.fase === 'scelta' && __gioco.G.livello === 3); await p.evaluate(() => { document.querySelector('[data-tipo]').click(); document.getElementById('via').click(); }); await p.waitForFunction(() => __gioco.G.corre); await p.waitForTimeout(1500);
  await p.evaluate(() => window.tastoPausa?.()); await p.waitForFunction(() => __gioco.G.pausa); await p.evaluate(() => [...document.querySelectorAll('button')].find(b => /Esci senza/.test(b.textContent)).click()); await p.waitForFunction(() => !document.getElementById('menu').hidden); await liv(3); await p.waitForTimeout(800); await p.screenshot({ path: `/tmp/ant-${nome}-dopo.png` }); console.log(nome, 'dopo la partita torna la metropoli');
  await c.close();
}
await b.close(); assert.equal(err, 0); console.log('TUTTO BENE');
