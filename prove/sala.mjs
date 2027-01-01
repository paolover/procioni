// Scende dalla soffitta in una casa piena e in una vuota e fotografa la sala.
import { createRequire } from 'node:module'; const { chromium } = createRequire('/opt/npm-tools/')('playwright-core');
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 900, height: 600 } }); await p.route(/googleapis|gstatic|sw\.js/, r => r.abort()); p.on('pageerror', e => console.log('ERR', e.stack)); await p.goto('http://localhost:8123/?livello=' + (process.argv[2] || 1)); await p.waitForFunction(() => window.__gioco && !document.getElementById('carica'), null, { timeout: 90000 }); const J = f => p.evaluate(f);
await J("__gioco.fermo=true;window.av=s=>{for(let i=0;i<Math.round(s*30);i++)__gioco.passo(1/30)};document.getElementById('solo').click()"); await p.waitForTimeout(200); await J("document.getElementById('pronto').click();document.querySelector('[data-tipo=f]').click();document.getElementById('via').click()"); await p.waitForTimeout(200); await J('av(3.4)');
const visti = {}; for (let c = 0; c < 15 && Object.keys(visti).length < 3; c++) {
  await J(`{const a=__gioco.G.me;a.dove=${1 + c};a.occupato=0;__gioco.soff.arreda(${c});const g=__gioco.soff.bersagli.at(-1);a.p.copy(g.posto);__gioco.usaDentro(g)}`); for (let i = 0; i < 12; i++) { await J('av(.2)'); await p.waitForTimeout(60); }
  const [dove, n] = await J('[__gioco.G.me.dove,__gioco.gente.filter(q=>q.root.visible).length]'), k = visti.vuota && n === 0 ? null : n ? (visti.piena ? 'piena2' : 'piena') : 'vuota'; if (!k || k === 'piena2' && !visti.vuota) continue; visti[k] = c; console.log('casa', c, 'dove', dove, 'persone', n);
  await J('__gioco.scatto=true;__gioco.r3.setAnimationLoop(()=>__gioco.r3.render(__gioco.scena,__gioco.cam))'); await p.waitForTimeout(1200); await p.screenshot({ path: `/tmp/sala-${k}.png` });
  await J(`{const c=__gioco.cam;c.position.set(400.3,1.6,2.3);c.lookAt(400,.75,-.2)}`); await p.waitForTimeout(700); await p.screenshot({ path: `/tmp/sala-${k}-v.png` }); await J('__gioco.r3.setAnimationLoop(null)');
}

await J(`{const G=__gioco.G;G.me.dove=0;G.me.occupato=0;const d=__gioco.mondo.bersagli.find(b=>b.tipo==='p');G.me.p.copy(d.posto);G.me.casa={b:d,n:0,t:1.9,k:0,da:0,p0:G.me.p.clone()};G.me.anim=0;av(1.6)}`); await J('__gioco.r3.setAnimationLoop(()=>__gioco.r3.render(__gioco.scena,__gioco.cam))'); await p.waitForTimeout(900); await p.screenshot({ path: '/tmp/sala-tavola.png' });
await J("{const c=__gioco.cam;c.position.set(400.5,1.25,1.1);c.lookAt(399.5,.95,-.7)}"); await p.waitForTimeout(900); await p.screenshot({ path: '/tmp/sala-tavola-v.png' });
await b.close();
