import { createRequire } from 'node:module'; const { chromium } = createRequire('/opt/npm-tools/')('playwright-core');
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 390, height: 700 }, hasTouch: true, isMobile: true }); p.on('pageerror', e => console.log('ERR', e.stack)); await p.route(/googleapis|gstatic|sw\.js/, r => r.abort());
await p.goto('http://localhost:8123/'); await p.waitForSelector('#menu:not([hidden])', { timeout: 120000 }); await p.tap('#solo'); await p.tap('#pronto'); await p.tap('[data-tipo=f]'); await p.tap('#via'); await p.waitForFunction(() => __gioco.G.corre, null, { timeout: 120000 });
// avanza il tempo di gioco a mano: qui la grafica è via software e lenta
await p.evaluate(() => { __gioco.fermo = true; window.av = s => { for (let i = 0; i < s * 30; i++) __gioco.passo(1 / 30); }; });
let n = 0; const f = async () => { await p.evaluate(() => __gioco.scatto = true); await p.waitForTimeout(900); await p.screenshot({ path: `/tmp/k${n++}.png` }); };
const J = c => p.evaluate(c);
await J("dispatchEvent(new KeyboardEvent('keydown',{code:'KeyW'}));av(1.1)"); await f();
await J("dispatchEvent(new KeyboardEvent('keyup',{code:'KeyW'}));__gioco.G.me.p.set(-3,0,-9.5);__gioco.G.me.anc.set(99,0,0);Math.random=()=>.1;av(.1)"); await f();
console.log(await J("__gioco.usa(__gioco.mondo.bersagli.find(b=>b.tipo=='f'&&Math.hypot(b.posto.x+3,b.posto.z+11.5)<2));av(.5);__gioco.G.punti")); await f();
await J("av(.95)"); await f(); await J("av(.5)"); await f(); console.log('punti', await J("__gioco.G.punti"));
await J("__gioco.G.me.p.set(1.5,0,-10);__gioco.G.me.anc.set(99,0,0);av(.1);__gioco.usa(__gioco.mondo.bersagli.find(b=>b.tipo=='b'&&Math.hypot(b.posto.x-1.4,b.posto.z+11)<2));av(.75)"); await f(); await J("av(1)"); console.log('punti', await J("__gioco.G.punti"));
await J("av(1.7)"); await f(); await J("av(1.6)"); await f(); console.log('punti', await J("__gioco.G.punti+' gabbia '+__gioco.G.me.gabbia")); await J("av(10.2)"); await f(); console.log(await J("'gabbia '+__gioco.G.me.gabbia"));
await J("__gioco.G.net.r.s.punti=48;__gioco.G.net.r.s.g[0].gabbia=0;__gioco.G.me.anc.set(99,0,0);Object.keys(__gioco.G.net.r.s.vuoti).forEach(k=>delete __gioco.G.net.r.s.vuoti[k]);__gioco.G.me.occupato=0;__gioco.usa(__gioco.mondo.bersagli.find(b=>b.tipo=='b'&&Math.hypot(b.posto.x-__gioco.G.me.p.x,b.posto.z-__gioco.G.me.p.z)<3));av(1.52);av(.5)"); await f();
await b.close();
