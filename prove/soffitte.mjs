// Fotografa la soffitta di ogni casa (da sola): node prove/soffitte.mjs [case, es. 0,1,2]
import { createRequire } from 'node:module'; const { chromium } = createRequire('/opt/npm-tools/')('playwright-core');
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 900, height: 560 } }); await p.route(/googleapis|gstatic|sw\.js/, r => r.abort()); p.on('pageerror', e => console.log('ERR', e.stack)); await p.goto('http://localhost:8123/?livello=' + (process.argv[3] || 1)); await p.waitForFunction(() => window.__gioco && !document.getElementById('carica'), null, { timeout: 90000 }); const J = f => p.evaluate(f);
await J("__gioco.fermo=true;window.av=s=>{for(let i=0;i<Math.round(s*30);i++)__gioco.passo(1/30)};document.getElementById('solo').click()"); await p.waitForTimeout(200); await J("document.getElementById('pronto').click();document.querySelector('[data-tipo=f]').click();document.getElementById('via').click()"); await p.waitForTimeout(200); await J("av(3.4);document.getElementById('hud').style.display='none';document.getElementById('buio').style.display='none'");
const quali = (process.argv[2] || [...Array(15).keys()].join()).split(',').map(Number);
for (const c of quali) {
  const ms = await J(`{const a=__gioco.G.me;a.dove=${1 + c};const t=performance.now();__gioco.soff.arreda(${c},${process.argv[3]==='3'});const d=performance.now()-t;a.p.set(800.25,0,.75);a.ry=.3;a.salita=null;av(.1);window.DD=Math.round(d)}; DD`);
  await J(`{const c=__gioco.cam;c.position.set(800,1.75,4.5);c.lookAt(800,.72,-.4);c.updateMatrixWorld();__gioco.r3.setAnimationLoop(()=>__gioco.r3.render(__gioco.scena,c))}`); await p.waitForTimeout(900); await p.screenshot({ path: `/tmp/sof${String(c).padStart(2, '0')}.png` }); await J('__gioco.r3.setAnimationLoop(null)');
  console.log(c, await J("__gioco.soff.oggetti.map(o=>o.nome).join(' ')"), ms + ' ms');
}
await b.close();
