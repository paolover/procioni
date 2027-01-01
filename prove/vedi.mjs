import { createRequire } from 'node:module'; const { chromium } = createRequire('/opt/npm-tools/')('playwright-core');
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 390, height: 760 }, hasTouch: true, isMobile: true }); p.on('console', m => /error|warn/i.test(m.type()) && console.log(m.text().slice(0, 900))); p.on('pageerror', e => console.log('ERR', e.stack));
await p.route(/googleapis|gstatic/, r => r.abort()); const t0 = Date.now(); await p.goto('http://localhost:8123/'); await p.waitForSelector('#menu:not([hidden])', { timeout: 120000 }); console.log('pronto', Date.now() - t0); await p.waitForTimeout(3000); await p.screenshot({ path: '/tmp/a.png' });
await p.tap('#solo'); await p.waitForSelector('#sala:not([hidden])'); await p.tap('#pronto'); await p.waitForSelector('#scelta:not([hidden])'); await p.tap('[data-tipo=f]'); await p.waitForTimeout(4000); await p.screenshot({ path: '/tmp/b.png' });
await p.tap('#via'); await p.waitForFunction(() => __gioco.G.corre, null, { timeout: 120000 }); await p.waitForTimeout(500); await p.screenshot({ path: '/tmp/c.png' }); console.log(await p.evaluate(() => JSON.stringify({ n: __gioco.mondo.bersagli.length, p: __gioco.G.me.p })));
await b.close();
