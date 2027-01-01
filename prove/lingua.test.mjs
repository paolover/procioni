// Cerca scritte italiane rimaste senza traduzione inglese.
import fs from 'node:fs';
globalThis.location = { search: '?lang=en', href: 'http://x/' }; globalThis.localStorage = { getItem: () => null, setItem() { } }; globalThis.MutationObserver = class { observe() { } }; const el = { childNodes: [], getAttribute: () => null, nodeType: 1, tagName: 'B' }; globalThis.document = { querySelectorAll: () => [], documentElement: {}, getElementById: () => ({}), body: el };
const { L } = await import('../web/lingua.js'); let n = 0, ok = 0;
const nomi = /^(Procioni Golosi|Piazza Grande|Torri Nord|Porto Vecchio|Cinema e Hotel)$/;
for (const f of ['gioco.js', 'citta.js', 'grattacielo.js', 'metro.js', 'passanti.js']) { const s = fs.readFileSync(new URL('../web/' + f, import.meta.url), 'utf8'); for (const m of s.matchAll(/'((?:[^'\\\n]|\\.)*)'/g)) { const t = m[1].replace(/\\'/g, "'").replace(/\\n/g, '\n'); if (!/[a-zàèéìòù]{3,} [a-zàèéìòù]|^[A-ZÈ][a-zàèéìòù]{2,}[!.…: ]|[A-Z]{3,} [A-Z]{2,}|…|!$/.test(t) || /[<>{};=#]|px|svg|gl_|^Arrow/.test(t) || nomi.test(t) || t.length > 300) continue; if (L(t) === t) { n++; console.log(f, '·', t); } else ok++; } }
const h = fs.readFileSync(new URL('../web/index.html', import.meta.url), 'utf8'), b = h.slice(h.indexOf('<body')).replace(/<dl[\s\S]*?<\/dl>/, '').replace(/<(script|style)[\s\S]*?<\/\1>/g, ''); for (const m of b.matchAll(/>([^<>]+)</g)) { const t = m[1].trim(); if (/[a-z]{3}/i.test(t) && !/Italiano|English/.test(t)) { if (L(t) === t) { n++; console.log('html ·', t); } else ok++; } }
console.log(ok, 'tradotte,', n, 'da guardare');
