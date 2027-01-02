import { creaVerona } from './verona.js';
import { snellisci } from './snello.js';
import * as T from './tre.min.js';
import { creaMondo, FIN_H } from './mondo.js';
import { creaCitta, VIE } from './citta.js';
import { creaPassanti, COCCOLE_BIMBI } from './passanti.js';
import { L as dici, lingua } from './lingua.js';
import { creaStazione, creaCarrozza, trenoIn, fermata, aperte } from './metro.js';
import { creaAtrio, creaCabina, creaUfficio, CABINA, RAMPA } from './grattacielo.js';
import { Bambino, Guardiano, RobotGuardia, Abitante } from './persona.js';
import { resto, cibo, lisca, tesoro } from './cibo.js';
import { caduta, Procione, gabbia, fungo } from './modelli.js';
import { creaSala, creaSalaModerna, vistaCitta, creaSoffitta, SALA, SOFF } from './casa.js';
import { creaTempo } from './tempo.js';
import { disegnaQr } from './qr.js';
import { traffico, suono, sblocca, cambiaAudio, silenzioso, senzaMusica } from './suoni.js';
import { Locale, Rete, serverPresente, identita, Vicina } from './rete.js';
import { meta, meteo, abitata, FERMO_MAX, FERMO_BAGNATO, LENTEZZA, PRIGIONE, RICARICA, TAVOLA_SEC, COCCOLE, TOSSE, RICARICA_FUNGO, durata, specieFungo, BOCCONI, INGRESSO, INGRESSO_DUE, OGGETTI, nuovoCodice, codiceValido } from './regole.js';

const $ = i => document.getElementById(i), V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), lim = (v, a, b) => Math.min(b, Math.max(a, v));
const giro = a => Math.atan2(Math.sin(a), Math.cos(a)), tv = /ProcioniTV/.test(navigator.userAgent) || /[?&]tv\b/.test(location.search), meta1 = new URLSearchParams(location.search).get('meta'), lato2 = (() => { try { return /^[01]$/.test(meta1 || '') && parent !== window && parent.hub ? +meta1 : null; } catch { return null; } })(), /* dentro la pagina di un altro sito "parent" non si può leggere */ diviso = lato2 !== null, xbox = !tv && (diviso || /Xbox/i.test(navigator.userAgent) || /[?&]xbox\b/.test(location.search)), salotto = tv || xbox, 
  // livello della grafica: 0 piena, 1 alta, 2 media, 3 leggera. Se la scheda grafica si ferma, al giro dopo si scende di uno
  reg = (() => { try { const r = JSON.parse(localStorage.getItem('procione-grafica')) || {}; return !xbox && !r.scelta && Date.now() - (r.quando || 0) > 864e5 ? {} : r; } catch { return {}; } })(), grafica = Math.max(diviso ? 2 : 0, lim(reg.liv ?? (xbox ? 2 : 0), 0, 3)), piano = xbox || grafica > 0,
  str = tv || diviso || grafica > 1 || (!xbox && matchMedia('(pointer:coarse)').matches); // Xbox: schermo grande e controller, ma grafica piena
let conTasti = salotto; document.body.classList.toggle('tv', salotto); if (diviso) { // due metà nella stessa pagina: il fuoco vero sarebbe uno solo, quindi ognuna tiene il suo
  document.body.classList.add('diviso'); if (lato2) senzaMusica(); let mio = null; HTMLElement.prototype.focus = function () { if (mio !== this) { mio?.classList.remove('fuoco'); mio = this; this.classList.add('fuoco'); } }; HTMLElement.prototype.blur = function () { if (mio === this) { this.classList.remove('fuoco'); mio = null; } }; Object.defineProperty(document, 'activeElement', { get: () => mio?.isConnected ? mio : document.body });
}
if (xbox) try { navigator.gamepadInputEmulation = 'gamepad'; } catch { } // sulla TV si gioca con il telecomando
const VEL = 6.6, PORTATA = 4.2, AN = { CORRE: 0, BUSSA: 1, FRUGA: 2, ABBRACCIO: 3, GABBIA: 4, MANGIA: 5, CAPRIOLA: 6, CINQUE: 7, SALUTA: 8, ALBERO: 10, TUFFO: 11, RESA: 12, BEVE: 13 };

// ---------- motore
const canvas = $('c');
let r3;
const perche = []; canvas.addEventListener('webglcontextcreationerror', e => { const m = String(e.statusMessage || '').trim(); if (m && !perche.includes(m)) perche.push(m); });
const inglese = lingua === 'en', segna = o => { Object.assign(reg, o); try { localStorage.setItem('procione-grafica', JSON.stringify(reg)); } catch { } };
let tappa = 'avvio', persa = false; // su Xbox si annota dove si è: se il browser si chiude di colpo, alla riapertura si sa a che punto era
if (reg.corso) { reg.dove = 'chiusura improvvisa, ' + reg.corso; reg.a = grafica; reg.quando = Date.now(); reg.cadute = [...(reg.cadute || []), Date.now()]; delete reg.corso; } const incorso = t => { if (xbox && !diviso) segna({ corso: t }); }; if (xbox) { if (reg.v !== 2) segna({ v: 2, tetto: 0 }); else segna({}); addEventListener('pagehide', () => incorso(undefined)); document.addEventListener('visibilitychange', () => { if (document.hidden) incorso(undefined); }); } const cede = () => { let g = ''; try { const c = r3.getContext(), x = c.getExtension('WEBGL_debug_renderer_info'); g = x ? c.getParameter(x.UNMASKED_RENDERER_WEBGL) : ''; } catch { } return g; }; let scheda = '';
// schermata di attesa: dopo due arresti il browser tiene spento il 3D per due minuti, quindi si aspetta e si riparte da soli
function attesa(sec, motivo) {
  let c = $('carica'); if (!c) { c = document.createElement('div'); c.id = 'carica'; c.innerHTML = '<div class="tit">Procioni<br>Golosi</div><p id="tc"></p>'; document.body.append(c); } c.classList.add('guasto'); let p = $('motivo'); if (!p) { p = document.createElement('p'); p.id = 'motivo'; $('tc').after(p); } p.textContent = motivo;
  const fine = Date.now() + sec * 1000, batti = () => { const n = Math.ceil((fine - Date.now()) / 1000); if (n <= 0) { (diviso ? parent : window).location.reload(); return; } $('tc').textContent = inglese ? `The graphics stopped. Restarting with lighter graphics in ${n} s: leave this page open.` : `La grafica si è fermata. Riparto più leggero tra ${n} s: lascia aperta questa pagina.`; setTimeout(batti, 500); }; batti();
}
canvas.addEventListener('webglcontextlost', e => {
  e.preventDefault(); if (persa) return; persa = true; try { r3?.setAnimationLoop(null); } catch { } const ora = Date.now(), altra = (() => { try { return JSON.parse(localStorage.getItem('procione-grafica'))?.cadute || []; } catch { return []; } })(), doppia = altra.some(t => ora - t < 4000), cadute = [...altra.filter(t => ora - t < 125000), ...(doppia ? [] : [ora])];
  segna({ corso: undefined, cadute, quando: ora, dove: tappa, a: grafica, liv: Math.min(3, grafica + 1), tetto: Math.max(reg.tetto || 0, Math.min(3, grafica + 1)) }); attesa(cadute.length > 1 ? 125 : 4, `${tappa} · grafica ${grafica} · ${scheda}`);
});
const richieste = [{ antialias: true, powerPreference: 'high-performance' }, { antialias: true }, { antialias: false, powerPreference: 'default', stencil: false }, { antialias: false, alpha: true, precision: 'mediump' }];
let guasto; for (const o of richieste.slice(grafica > 1 || xbox ? 2 : 0)) { try { r3 = new T.WebGLRenderer({ canvas, ...o }); break; } catch (e) { guasto = e; } } // qualche browser rifiuta solo certe richieste: si prova via via con meno pretese
if (!r3) {
  const si = t => { try { return document.createElement('canvas').getContext(t) ? 'ok' : 'no'; } catch { return 'errore'; } }, motivo = perche.join(' | ') || String(guasto.message), testo = `WebGL 2: ${si('webgl2')} · WebGL 1: ${si('webgl')} · WebGPU: ${navigator.gpu ? 'ok' : 'no'} · ${navigator.userAgent.match(/(Edg|OPR|Firefox)\/[\d.]+/)?.[0] || navigator.userAgent.match(/(Chrome|Version)\/[\d.]+/)?.[0] || ''} · ${motivo.slice(0, 400)}${reg.dove ? ` · ultimo arresto: ${reg.dove}, grafica ${reg.a}` : ''}`;
  if (/blocked|context loss/i.test(motivo)) attesa(125, testo); else { const p = document.createElement('p'), spenta = reg.dove || /Disabled|BindToCurrentSequence|GpuChannel/i.test(motivo); $('tc').textContent = spenta ? (inglese ? 'The browser has switched 3D off after a stop. Close the browser completely and open it again: the game will restart with lighter graphics.' : 'Dopo un arresto il browser ha spento il 3D. Chiudi del tutto il browser e riaprilo: il gioco ripartirà più leggero.') : 'Questo dispositivo non riesce a mostrare la grafica 3D. Prova ad aggiornare il browser.'; p.id = 'motivo'; p.textContent = testo; $('tc').after(p); $('carica').classList.add('guasto'); } throw guasto;
}
if (piano) scheda = cede(); // da qui in poi, se "piano", il lavoro arriva alla scheda grafica a piccoli pezzi, aspettando che ognuno sia finito
const un = new Uint8Array(4); async function pezzo(nome) { tappa = nome; const gl = r3.getContext(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, un); await new Promise(r => setTimeout(r, 12)); if (persa || gl.isContextLost()) await new Promise(() => { }); }
if (piano) { r3.clear(); await pezzo('primo disegno'); }
// le ombre non si spengono mai: cambiare il loro numero fa ricompilare tutti i materiali in un colpo, e su Xbox la scheda grafica si ferma
// regolatore automatico: dal passo 0 (tutto pieno) si scende finché il gioco è fluido e si risale quando c'è margine. r = risoluzione, o = ombre ogni quanti fotogrammi, k = dettagli minuti delle persone lontane
const PASSI = [{ r: 1, o: 1, k: .0035 }, { r: 1, o: 2, k: .005 }, { r: .85, o: 2, k: .005 }, { r: .72, o: 2, k: .007 }, { r: .6, o: 3, k: .007 }, { r: .5, o: 3, k: .009 }, { r: .42, o: 4, k: .009 }];
const reg3 = { passo: grafica ? 1 : 0, cambia: false, riposa: 60, tempi: [], buoni: 0, tregua: 8, prova: false, m0: 0, blocco: 0, minimo: 1, ms: 0 }; let densita = 1;
const pienaRis = () => Math.min(devicePixelRatio || 1, grafica ? [0, 1920, 1280, 960][grafica] / (diviso ? 2 : 1) / innerWidth : tv ? 1280 / innerWidth : Math.min(diviso ? 1.25 : 2, 2560 / innerWidth)), minRis = () => diviso ? 480 / innerWidth : innerWidth > 900 ? 800 / innerWidth : .8;
r3.shadowMap.enabled = grafica < 3; r3.shadowMap.type = T.PCFShadowMap; r3.shadowMap.autoUpdate = false; r3.shadowMap.needsUpdate = true; r3.toneMapping = T.ACESFilmicToneMapping; r3.toneMappingExposure = 1.05;
const scena = new T.Scene(), cam = new T.PerspectiveCamera(58, 1, .1, 400);
scena.fog = new T.Fog('#b9b79a', 45, 165);
const sole = new T.DirectionalLight('#ffe0ae', 3.3), DIR = V(.74, .98, .54).normalize(); sole.castShadow = true;
sole.shadow.mapSize.setScalar([str ? 1536 : 2048, 1536, 1024, 512][grafica]); Object.assign(sole.shadow.camera, { left: -24, right: 24, top: 24, bottom: -24, near: 1, far: 110 }); sole.shadow.bias = -.0006; sole.shadow.normalBias = .04; sole.shadow.radius = 2.5; scena.add(sole, sole.target);
const misura = () => { const w = innerWidth, h = innerHeight, p = pienaRis(); densita = Math.min(p, Math.max(minRis(), p * PASSI[reg3.passo].r)); r3.setPixelRatio(densita); r3.setSize(w, h, false); cam.aspect = w / h; cam.fov = w < h ? 66 : 54; cam.updateProjectionMatrix(); };
addEventListener('resize', misura); misura();

const tex = {}, nomi = ['cielo.jpg', 'luce.jpg', 'erba.webp', 'ghiaia.webp', 'foglie.webp', ...['intonaco', 'tetto', 'pietra', 'legno'].flatMap(n => [n + '.webp', n + '_n.webp'])];
let fatti = 0;
await Promise.all(nomi.map(async n => {
  const k = n.split('.')[0], t = await new T.TextureLoader().loadAsync('img/' + n);
  if (!k.endsWith('_n')) t.colorSpace = T.SRGBColorSpace; tex[k] = t; $('bc').style.width = (++fatti / nomi.length * 85) + '%';
}));
$('tc').textContent = 'Costruisco le case…'; await new Promise(r => setTimeout(r, 30));
tex.cielo.mapping = tex.luce.mapping = T.EquirectangularReflectionMapping; tex.cielo.minFilter = T.LinearFilter; tex.cielo.generateMipmaps = false;
scena.background = grafica > 2 ? tex.luce : tex.cielo; scena.environmentIntensity = 1.15;
if (grafica > 2) scena.add(new T.HemisphereLight('#dfeaf5', '#8a7a58', 2.4)); else { const pm = new T.PMREMGenerator(r3); scena.environment = pm.fromEquirectangular(tex.luce).texture; pm.dispose(); if (piano) await pezzo('luce ambiente'); }
// riscaldamento: un materiale per volta, in un angolino dello schermo, invece di compilare tutto in un colpo
const coda = [], camC = new T.PerspectiveCamera(70, 1, .1, 900); camC.layers.set(2);
function accoda(radice, tutto) { const per = new Map(), resto = []; radice.traverse(o => { if (!(o.isMesh || o.isPoints || o.isLine || o.isSprite) || !o.material) return; const k = [].concat(o.material).map(m => m.uuid).join() + (o.isInstancedMesh ? 'i' + !!o.instanceColor : '') + o.castShadow + o.receiveShadow; if (!per.has(k)) per.set(k, []); if (per.get(k).length < 1) per.get(k).push(o); else resto.push(o); }); 
  if (!tutto) { coda.push(...per.values()); return; } const firme = new Set(), simili = [], fila = (l, max, pesa) => { let pac = [], n = 0; for (const o of l) { const p = pesa(o); if (pac.length && n + p > max) { coda.push(pac); pac = []; n = 0; } pac.push(o); n += p; } if (pac.length) coda.push(pac); };
  // un effetto nuovo per volta; i materiali che riusano un effetto già visto vanno a gruppetti
  for (const [o] of per.values()) { const m = [].concat(o.material)[0], f = [m.type, m.customProgramCacheKey(), !!m.map, !!m.normalMap, !!m.roughnessMap, !!m.emissiveMap, !!m.alphaMap, m.alphaTest > 0, m.vertexColors, m.transparent, m.side, m.flatShading, m.fog, m.toneMapped, !!o.isInstancedMesh, !!o.instanceColor, o.castShadow, o.receiveShadow, o.type].join(); if (firme.has(f)) simili.push(o); else { firme.add(f); coda.push([o]); } }
  fila(simili, 6, () => 1);
  // e i modelli che si vedranno subito, a pacchetti di circa 2,5 MB, così non arrivano tutti insieme
  const visti = new Set([...per.values()].map(l => l[0].geometry)), c = new T.Sphere(), si = o => { for (let p = o; p && p !== radice; p = p.parent) { if (tutto.has(p)) return true; if (!p.visible) return false; } if (o.isInstancedMesh || !o.isMesh) return true; o.geometry.boundingSphere || o.geometry.computeBoundingSphere(); c.copy(o.geometry.boundingSphere).applyMatrix4(o.matrixWorld); return c.center.length() - c.radius < 40; }; radice.updateMatrixWorld(true);
  fila(resto.filter(o => { const g = o.geometry; if ((visti.has(g) && !o.isInstancedMesh) || !si(o)) return false; visti.add(g); return true; }), 2.5e6, o => { const g = o.geometry; let b = o.isInstancedMesh ? o.instanceMatrix.array.byteLength : 0; for (const a of [g.index, ...Object.values(g.attributes)]) b += (a?.array || a?.data?.array)?.byteLength || 0; return b; }); }
function scalda() { const l = coda.shift(); if (!l) return ''; if (l.fatto) { l.fatto.caldo = true; return 'pronto'; } const vis = [], su = o => { for (let p = o; p; p = p.parent) if (!p.visible) { vis.push(p); p.visible = true; } }, luci = []; scena.traverse(o => { if (o.isLight) { o.layers.enable(2); luci.push(o); } }); const cull = l.map(o => o.frustumCulled); l.forEach(o => { su(o); o.layers.enable(2); o.frustumCulled = false; });
  const o = l[0], m = [].concat(o.material)[0]; tappa = 'materiale ' + (coda.length + 1) + ' ' + m.type.replace('Material', '') + (o.isInstancedMesh ? ' x' + o.count : ''); camC.position.copy(cam.position); camC.quaternion.copy(cam.quaternion); r3.setScissorTest(true); r3.setScissor(0, 0, 8, 8); r3.setViewport(0, 0, 8, 8); r3.shadowMap.needsUpdate = true; try { r3.render(scena, camC); } catch { } r3.setScissorTest(false); const d = r3.getSize(new T.Vector2()); r3.setViewport(0, 0, d.x, d.y); r3.setScissor(0, 0, d.x, d.y);
  l.forEach((q, i) => { q.layers.disable(2); q.frustumCulled = cull[i]; }); vis.forEach(p => { p.visible = false; }); return tappa; }
const mondi = { 1: { g: new T.Group() } }; scena.add(mondi[1].g); // 1 paese, 2 città, 3 metropoli: si costruiscono quando servono
const paese = mondi[1].m = creaMondo(mondi[1].g, tex, str ? 1 : 2); let mondo = paese, alleggerito = 0;
function prepara(l) { if (mondi[l]) return mondi[l]; for (const k of [2, 3, 4]) if (k !== l && mondi[k] && mondi[k].m !== mondo) { mondi[k].g.traverse(o => { o.geometry?.dispose(); o.isInstancedMesh && o.dispose(); }); scena.remove(mondi[k].g); delete mondi[k]; } const g = new T.Group(); scena.add(g); const m = (l > 3 ? creaVerona : creaCitta)(g, tex, str ? 1 : 2, l); mondi[l] = { g, m }; for (let i = 0; i < alleggerito; i++) m.menoErba(); conPassanti(l); snellisci(g); if (piano) { g.visible = false; { const w = mondi[l].pass; accoda(g, new Set([...w.lista.flatMap(q => [q.a.root, q.cane?.root]), ...w.bar.map(q => q.root), ...w.bambini.map(q => q.a.root), ...(m.banchi || []).map(q => q.root)].filter(Boolean))); } coda.push({ fatto: mondi[l] }); return mondi[l]; } try { r3.compile(g, cam, scena); } catch { } g.visible = false; return mondi[l]; }
function conPassanti(l) { const w = mondi[l]; w.pass = creaPassanti(w.g, w.m, l, suono, (t, p) => pop(t, tmp.copy(p).setY(.5))); w.pass.inizio(0); } conPassanti(1);
if (piano) for (const [n, t] of Object.entries(tex)) { if (n === 'cielo' && grafica > 2) continue; r3.initTexture(t); await pezzo('immagine ' + n); } // dopo creaMondo, che decide come si ripetono
const menoErba = () => { alleggerito++; for (const l in mondi) mondi[l].m.menoErba(); };
function ambiente(liv) { G.livello = liv; const { m } = prepara(liv); if (m === mondo) return; for (const l in mondi) mondi[l].g.visible = +l === liv; mondo = m; if (m === paese) traffico(0); const prima = new Set(scena.children); cambiaAbiti(liv); cambiaInterni(liv); for (const o of scena.children) if (!prima.has(o)) snellisci(o); if (piano) for (const o of scena.children) if (!prima.has(o) && !pronti3.has(o)) { pronti3.add(o); accoda(o); } } const pronti3 = new WeakSet();
// ogni ambiente ha le sue divise e i suoi abiti
function cambiaAbiti(l) { const [gu, pe] = vestiti[l] ||= [[0, 1].map(() => new Guardiano(stile(l))), [0, 1, 2].map(t => new Abitante(t, stile(l)))]; guardiani.forEach(g => { g.root.visible = false; }); gente.forEach(a => { a.root.visible = false; a.root.removeFromParent(); }); gu.forEach((g, i) => { guardiani[i] = g; g.root.visible = false; scena.add(g.root); }); pe.forEach((a, i) => { gente[i] = a; a.root.visible = false; scena.add(a.root); }); }
const tempo = creaTempo(scena, sole, str ? 1500 : 2600), sale = { 1: creaSala(scena, tex) }, soff = creaSoffitta(scena, tex), tesori = [0, 1, 2, 3, 4, 5, 6, 7].map(tesoro), gente = [0, 1, 2].map(t => { const a = new Abitante(t); a.root.visible = false; scena.add(a.root); return a; });
$('bc').style.width = '95%'; await new Promise(r => setTimeout(r, 20));

let sala = sale[1]; // ogni ambiente ha i suoi interni
let atrio, cabina, ufficio, stazione, carrozza; const nomiMetro = () => mondo.metro.map(q => q.nome), interno = d => [{ m: soff, C: SOFF, zm: 5.1, kx: .5 }, { m: sala, C: SALA, zm: 4.45, kx: .62 }, atrio && { m: atrio, C: atrio.C, zm: atrio.zm, kx: atrio.kx }, ufficio && { m: ufficio, C: ufficio.C, zm: ufficio.zm, kx: ufficio.kx }, stazione && { m: stazione, C: stazione.C, zm: stazione.zm, kx: stazione.kx }, carrozza && { m: carrozza, C: carrozza.C, zm: carrozza.zm, kx: carrozza.kx }][Math.floor((d - 1) / 100)];
const stile = l => l > 3 ? 1 : l - 1; // a Verona vigili, abiti e interni come in città
function cambiaInterni(l) { if (l === 3 && !atrio) { atrio = creaAtrio(scena); cabina = creaCabina(scena); ufficio = creaUfficio(scena); stazione = creaStazione(scena); carrozza = creaCarrozza(scena); atrio.suona(() => { if (interno(G.me?.dove || 1).m === atrio && !G.me.corsa) { suono.ding(); fumetto('Si apre: salta dentro!', 2); } }); } sala.g.visible = false; sala = sale[l] ||= creaSalaModerna(scena, tex, stile(l), sale[1].lam); const v = cambiaInterni[l] ||= l > 1 ? vistaCitta(l > 3 ? 3 : l - 1) : soff.panorama; soff.vista(v, l > 1 ? [.8, .8, .1, .15] : [.12, .24, .5, .5]); }

// ---------- oggetti di scena
const guardiani = [new Guardiano(), new Guardiano()], vestiti = { 1: [guardiani.slice(), gente.slice()] }, gabbie = [gabbia(), gabbia()], bimbi = [0, 1, 2, 3].map(i => new Bambino(i));
[...guardiani.map(g => g.root), ...gabbie, ...bimbi.map(b => b.root)].forEach(o => { o.visible = false; scena.add(o); });
const cibi = [0, 1, 2, 3].map(cibo), funghi = [0, 1, 2, 3].map(fungo), avanzi = [0, 1, 2, 3].map(resto), daTerra = sp => (mondo === paese ? funghi : avanzi)[sp], resti = [lisca(), cibo(0), cibo(3), cibo(2)];
const anello = new T.Mesh(new T.RingGeometry(.82, 1.02, 64, 1).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: '#ff3b26', transparent: true, opacity: .9, depthWrite: false })); anello.visible = false; anello.renderOrder = 3; scena.add(anello);
function gettone(txt, bg) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const k = c.getContext('2d'); k.beginPath(); k.arc(64, 64, 54, 0, 7); k.fillStyle = bg; k.fill(); k.lineWidth = 8; k.strokeStyle = '#fff'; k.stroke();
  k.fillStyle = '#1c2c3d'; k.font = '58px "Lilita One",sans-serif'; k.textAlign = 'center'; k.textBaseline = 'middle'; k.fillText(txt, 62, 68); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return new T.SpriteMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false, fog: false });
}
try { await Promise.race([document.fonts.load('58px "Lilita One"'), new Promise(r => setTimeout(r, 1500))]); } catch { }
const matG = { f: gettone('+5', '#ffd257'), b: gettone('+2', '#a9dcf5'), p: gettone('+10', '#b9e58a'), m: gettone('?', '#f6cdb4'), h: gettone('+5', '#ffb0a0'), v: gettone('+2', '#7fd0f0'), a: gettone('zZ', '#c9e7a8'), t: gettone('↑', '#d8c6f2'), s: gettone('+2', '#a9dcf5'), g: gettone('↓', '#ffc27a'), u: gettone('→', '#b9e58a'), e: gettone('↑', '#a9dcf5'), l: gettone('↑', '#ffd257'), i: gettone('♥', '#ffc0cf'), w: gettone('→', '#ffd257'), z: gettone('↑', '#b9e58a'), q: gettone('M', '#ff9a8a') }, segni = Array.from({ length: 9 }, () => { const s = new T.Sprite(matG.f); s.visible = false; scena.add(s); return s; });
const NC = 260, cori = new T.InstancedMesh(new T.PlaneGeometry(.09, .055), new T.MeshBasicMaterial({ side: T.DoubleSide, toneMapped: false }), NC); cori.visible = false; cori.frustumCulled = false; scena.add(cori); const pz = [];
for (let i = 0; i < NC; i++) { pz.push({ p: V(), v: V(), r: Math.random() * 6 }); cori.setColorAt(i, new T.Color(['#ffd257', '#e02b2b', '#3fa7e0', '#fff', '#64b445'][i % 5])); }

// ---------- giocatori
const SU = V(0, 1, 0), QA = new T.Quaternion();
class Attore {
  constructor(tipo, i) { this.i = i; this.tipo = tipo; this.m = new Procione(tipo === 'f', [str ? 9 : 12, 10, 7, 4][grafica]); this.p = V(); this.ry = 0; this.v = 0; this.anim = 0; this.meta = null; this.gabbia = 0; this.fermo = 0; this.anc = V(); this.manoAlta = 1; scena.add(this.m.root); }
  via() { scena.remove(this.m.root); }
  disegna(dt) { this.m.root.scale.setScalar((this.m.femmina ? .96 : 1.02) * (this.inSala ? .62 : this.dove > 100 ? .6 : this.dove ? .84 : 1)); /* in casa torna piccolo, in proporzione con persone e mobili */ if (this.inSala) { this.m.root.position.copy(sala.posti[this.casa.n]); this.m.root.rotation.set(0, this.casa.n ? .06 : .18, 0); /* tutti e tre gli assi: fuori si usa il quaternione, e cambiare solo y può lasciarlo di schiena */ this.m.posa(dt, AN.MANGIA, 0); return; }
    if (!this.dove && !this.salita && !this.riposo && !(this.arr && !this.casa)) this.p.y += (mondo.quota(this.p.x, this.p.z) - this.p.y) * Math.min(1, dt * 14); this.m.root.position.copy(this.p);
    const n = this.p.y > 2 && !this.dove && this.anim !== AN.ALBERO && this.anim !== AN.TUFFO ? mondo.tettoA(this.p) : null; (this.su ||= V(0, 1, 0)).lerp(n || SU, Math.min(1, dt * (this.anim === AN.TUFFO ? 30 : 10))).normalize(); QA.setFromUnitVectors(SU, this.su); this.m.root.quaternion.setFromAxisAngle(SU, this.ry).premultiply(QA); this.m.posa(dt, this.anim, this.v); }
}
const G = { net: null, io: 0, posti: 1, fase: 'menu', g: [], punti: 0, att: [], me: null, corre: false, vuoti: {}, abb: 0, abbOk: true, pausa: false, seme: 0, sec: 0, livello: 1, meteo: 'sole', fmax: FERMO_MAX, t: 0, codice: '' };
let agenda = []; const dopo = (s, f) => agenda.push({ t: G.t + s, f }); let animaz = []; const anima = (dur, f) => animaz.push({ t: 0, dur, f });

// ---------- schermate
const SCH = ['menu', 'guida', 'due', 'nosrv', 'sala', 'scelta', 'pausa', 'fine'];
let schermo = ''; function mostra(id) { schermo = id; SCH.forEach(s => $(s).hidden = s !== id); $('hud').hidden = !!id; if (id === 'menu') salvate(); if (conTasti) setTimeout(primoFuoco); }
document.querySelectorAll('[data-vai]').forEach(b => b.onclick = () => { suono.tocco(); mostra(b.dataset.vai); });
const icona = () => { $('audio').innerHTML = '<svg viewBox="0 0 24 24"><path d="M4 9v6h4l5 4V5L8 9z" fill="#fff"/>' + (silenzioso() ? '<path d="M17 9.5l5 5M22 9.5l-5 5"/>' : '<path d="M16.5 9a4.5 4.5 0 010 6M19 6.5a8 8 0 010 11"/>') + '</svg>'; $('audio').setAttribute('aria-pressed', silenzioso()); }; icona();
$('audio').onclick = () => { sblocca(); cambiaAudio(); icona(); };
for (const e of ['pointerup', 'keydown', 'touchend']) addEventListener(e, sblocca, { capture: true, passive: true });
let tFum; function fumetto(t, s = 2.4) { const f = $('fumetto'); f.textContent = dici(t); f.style.opacity = 1; clearTimeout(tFum); tFum = setTimeout(() => f.style.opacity = 0, s * 1000); }
const avviso = (t, r) => { t = dici(t); const a = $('avv'); if (a.textContent !== t) a.textContent = t; a.classList.toggle('r', !!r); };
const pops = []; function pop(txt, p, r) { txt = dici(txt); const d = document.createElement('div'); d.className = 'pop' + (r ? ' r' : ''); d.textContent = txt; if (txt.length > 5) d.style.fontSize = '24px'; $('hud').append(d); pops.push({ d, p: p.clone().setY(p.y + 1.3), t: 0 }); }
function punteggio(n) { G.punti = n; $('np').textContent = n; $('nm').textContent = '/ ' + meta(G.posti); $('bp').style.width = lim(n / meta(G.posti) * 100, 0, 100) + '%'; }

// ---------- pausa e salvataggi (uno per la partita da solo, uno per quella in due)
const SALV = 'procioni-salvata-'; const leggi = k => { try { return JSON.parse(localStorage.getItem(SALV + k)); } catch { return null; } };
const scrivi = (k, v) => { try { v ? localStorage.setItem(SALV + k, JSON.stringify(v)) : localStorage.removeItem(SALV + k); return true; } catch { return false; } };
function salvate() { for (const [b, k, n] of [['contS', 'solo', 'Continua da solo'], ['contD', 'due', 'Continua in due']]) { const s = leggi(k); $(b).hidden = !s; if (s && s.liv > 1 && !Number(s.punti)) $(b).textContent = (k === 'due' ? 'Ripartite in due ' : 'Riparti ') + ['', '', 'dalla città', 'dalla metropoli', 'da Verona'][s.liv]; else if (s) $(b).textContent = `${n}: ${['', '', 'città, ', 'metropoli, ', 'Verona, '][s.liv] || ''}${Number(s.punti) || 0} punti`; $(k === 'solo' ? 'solo' : 'indue').classList.toggle('b', k === 'due' || !!s); } }
const ICO = { sole: '<circle cx="12" cy="12" r="4.5"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2"/>', pioggia: '<path d="M7 14a4 4 0 010-8 5.5 5.5 0 0110.5 1.5A3.5 3.5 0 0117 14z"/><path d="M8 17l-1 3M12.5 17l-1 3M17 17l-1 3"/>', neve: '<path d="M12 3v18M4.2 7.5l15.6 9M19.8 7.5l-15.6 9M9.5 4.5L12 7l2.5-2.5M9.5 19.5L12 17l2.5 2.5"/>', temporale: '<path d="M7 13a4 4 0 010-8 5.5 5.5 0 0110.5 1.5A3.5 3.5 0 0117 13"/><path d="M13 10l-3.5 5.5H13L10.5 21"/>' };
const DETTI = { sole: ['Sole', 'È tornato il sole: le guardie corrono di nuovo'], pioggia: ['Pioggia', 'Piove! Le guardie scivolano e ci mettono di più a prenderti'], neve: ['Neve', 'Nevica! Le guardie scivolano e ci mettono di più a prenderti'], temporale: ['Temporale', 'Temporale! I procioni hanno paura e corrono piano'] };
function cheTempo(dt) {
  const attivo = G.me && schermo !== 'fine' && G.seme; if (attivo && G.corre) G.sec += dt; const m = attivo ? meteo(G.seme, G.sec) : 'sole';
  if (m !== G.meteo || !$('mt').firstChild) { if (attivo && G.corre && !G.me.inSala && !G.me.dove) fumetto(DETTI[m][1], 3.5); G.meteo = m; $('mt').innerHTML = `<svg viewBox="0 0 24 24">${ICO[m]}</svg><span>${DETTI[m][0]}</span>`; }
  G.fmax = m === 'sole' ? FERMO_MAX : FERMO_BAGNATO; if (!attivo && tempo.ora.o > .02 && !G.me) tempo.sereno(); const p = m === 'temporale' ? 1 : 0; for (const a of G.att) a.m.paura += ((a.inSala || a.dove ? 0 : p) - a.m.paura) * Math.min(1, dt * 3);
  tempo.passo(dt, m, cam, !G.me || schermo === 'fine' ? 0 : G.me.inSala || G.me.dove > 100 ? 1 : G.me.dove ? 2 : 0);
}
// il tempo per finire: il conto vero lo tiene chi fa da server, qui si mostra e si avvisa quando finisce
const manca = () => G.tFermo ? G.restaF : G.scade === undefined ? undefined : Math.max(0, (G.scade - performance.now()) / 1000);
function orologio() {
  const r = manca(), e = $('tm'); e.classList.toggle('fermo', !!G.tFermo); e.hidden = r === undefined; if (r === undefined || G.fase !== 'corsa') return; const s = Math.min(durata(G.livello), Math.ceil(r)); if (s === G.sTm) return; const p = G.sTm; G.sTm = s;
  $('tmv').textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; e.classList.toggle('poco', s <= 30 && !G.tFermo); if (!G.corre) return;
  if (s === 60 && p > 60) fumetto('Manca un minuto!', 3); if (s === 30 && p > 30) fumetto('Ultimi 30 secondi!', 3); if (s <= 10 && s > 0) suono.tic(); if (s <= 0) { G.sTm = -1; G.net?.manda({ t: 'tempo' }); dopo(.7, () => { G.sTm = undefined; }); }
}
function fermaDita() { dita.clear(); mossa.x = mossa.y = 0; $('leva').hidden = true; for (const k in tasti) tasti[k] = false; }
function inPausa(s) {
  if (s.pausa) {
    const due = s.posti === 2, al = s.g[1 - G.io]; $('errp').textContent = ''; if (!G.pausa) fermaDita(); G.pausa = true;
    $('ptxt').textContent = `${s.punti} punti su ${meta(s.posti)}.` + (s.resta === undefined ? '' : ` Mancano ${Math.floor(Math.ceil(Math.min(durata(s.livello), s.resta)) / 60)}:${String(Math.ceil(Math.min(durata(s.livello), s.resta)) % 60).padStart(2, '0')}: in pausa il tempo è fermo.`) + (due ? (al && !al.dentro ? ` Il tuo amico non è collegato: può rientrare con il codice ${G.codice}.` : s.chi !== G.io ? ' Ha messo in pausa il tuo amico.' : ' Anche il tuo amico è in pausa.') : '');
    if (schermo !== 'pausa') mostra('pausa');
  } else if (G.pausa) { G.pausa = false; mostra(''); if (G.me) { G.me.fermo = 0; G.me.anc.copy(G.me.p); } }
}
const pausa = () => { if (G.corre && !G.pausa && G.fase === 'corsa') G.net.manda({ t: 'pausa' }); };
$('bpausa').onclick = () => { suono.tocco(); pausa(); };
$('riprendi').onclick = () => { suono.tocco(); G.net.manda({ t: 'riprendi' }); };
$('salva').onclick = () => {
  suono.tocco(); const s = G.posti === 2 ? { punti: G.punti, liv: G.livello, codice: G.codice, id: identita() } : { punti: G.punti, liv: G.livello, resta: Math.round(manca() ?? durata(G.livello)), tipo: G.me.tipo, x: (G.me.dove ? G.me.fuori : G.me.p).x, z: (G.me.dove ? G.me.fuori : G.me.p).z };
  if (!scrivi(G.posti === 2 ? 'due' : 'solo', s)) { $('errp').textContent = 'Questo browser non permette di salvare. La partita resta in pausa.'; return; }
  G.net.manda({ t: 'salva' }); lascia();
};
$('nosalva').onclick = () => { suono.tocco(); G.net.manda({ t: 'lascia' }); lascia(); };
$('contS').onclick = () => { const s = leggi('solo'); if (!s) return; suono.tocco(); G.codice = ''; G.ripresa = s; G.net = new Locale(ricevi, { posti: 1, fase: 'corsa', livello: [2, 3, 4].includes(s.liv) ? s.liv : 1, scade: Date.now() + lim(Number(s.resta ?? durata(s.liv)) || 1, 1, durata(s.liv)) * 1000, punti: Math.min(meta(1) - 1, Number(s.punti) || 0), vuoti: {}, g: [{ id: 'io', pronto: true, tipo: s.tipo === 'f' ? 'f' : 'm', gabbia: 0, dentro: true }] }); };
$('contD').onclick = async () => { const s = leggi('due'); if (!s) return; suono.tocco(); if (!(await presente || await serverPresente())) { mostra('nosrv'); return; } identita(s.id); G.codice = s.codice; G.daSalvata = true; stanza(false); };
document.addEventListener('visibilitychange', () => { if (document.hidden && G.posti === 1) pausa(); });

// ---------- partita
function lascia() { if (diviso) { parent.hub.esci(); return; } G.net?.chiudi(); G.net = null; G.att.forEach(a => a.via()); G.att = []; G.me = null; G.corre = G.pausa = G.daSalvata = false; G.ripresa = null; G.fase = 'menu'; agenda = []; animaz = []; G.g = []; ambiente(1); pulisci(); mostra('menu'); vetrina(); anteprima(); try { sessionStorage.removeItem('procione-stanza'); } catch { } if (location.search) try { history.replaceState(null, '', location.pathname); } catch { } }
function pulisci() { guardiani.forEach(g => { g.giu = 0; g.passi = 1; }); guardiani.forEach(g => g.root.visible = false); gabbie.forEach(g => g.visible = false); bimbi.forEach(b => b.root.visible = false); segni.forEach(s => s.visible = false); anello.visible = cori.visible = false; $('amico').hidden = true; $('conto').hidden = true; $('rosso').style.opacity = 0; $('leva').hidden = true; avviso(''); pops.splice(0).forEach(p => p.d.remove()); mondo.bersagli.forEach(b => { if (b.aperto) { b.aperto = false; b.tipo === 'f' ? mondo.apriFinestra(b, 0) : b.tipo === 'p' ? mondo.apriPorta(b, 0) : mondo.apriBidone(b, 0); } }); gente.forEach(a => a.root.visible = false); sala.g.visible = false; mondo.erbaMesh.visible = true; $('buio').style.opacity = 0; G.att.forEach(a => { if (a.corsa?.pers) a.corsa.pers.root.visible = false; a.corsa = null; a.casa = a.salita = a.riposo = a.insegue = null; a.attesa = a.inSala = false; a.guida = a.salto = null; a.passa = a.fine = false; a.dove = 0; a.p.y = 0; }); sala.famiglia(gente, false); soff.g.visible = false; voli.splice(0).forEach(v => scena.remove(v.o)); }
let mostrati = []; // procioni in vetrina nel menu e nella scelta
function vetrina() { mostrati.forEach(a => a.via()); mostrati = ['m', 'f'].map((t, i) => { const a = new Attore(t, i); a.p.set(i ? .62 : -.62, 0, 4.6); a.ry = i ? -.12 : .12; a.anim = AN.SALUTA; a.m.fase = i * 2; return a; }); }
function fineVetrina() { mostrati.forEach(a => a.via()); mostrati = []; }

const motivi = { nessuna: 'Codice non trovato. Controlla le lettere o chiedi un nuovo invito.', piena: 'In questa partita ci sono già due procioni.', occupata: 'Codice già in uso: riprova.', altra: 'La partita è aperta in un\'altra scheda.', id: 'Riprova.' };
function ricevi(ev) {
  switch (ev.e) {
    case 'benvenuto': G.io = ev.io; avviso(''); if (!ev.io && (G.codice || diviso) && !G.daSalvata) setTimeout(() => G.net?.manda({ t: 'livello', liv: partenza })); break;
    case 'errore': { const era = G.codice, sal = G.daSalvata; if (sal && ['nessuna', 'piena'].includes(ev.motivo)) scrivi('due', null); lascia(); mostra('due'); $('errdue').textContent = sal && ev.motivo === 'nessuna' ? 'La partita salvata è scaduta: iniziatene una nuova.' : motivi[ev.motivo] || 'Collegamento non riuscito.'; $('codice').value = ev.motivo === 'nessuna' ? era : ''; break; }
    case 'linea': if (G.corre) avviso('Mi ricollego…'); else if (schermo === 'sala') $('attesa').textContent = 'Mi collego al server…'; break;
    case 'stato': stato(ev); break;
    case 'p': { const a = G.att[1 - G.io]; if (a && schermo !== 'fine') /* gli ultimi messaggi in ritardo non devono annullare l'high five */ a.dati(ev.d); break; }
    case 'esito': esito(ev); break;
    case 'porta': porta(ev); break;
    case 'boccone': { const chi = ev.chi || [ev.da]; punteggio(ev.tot); suono.successo(ev.punti); for (const i of chi) { const a = G.att[i]; if (a && G.me && a.inSala === G.me.inSala) pop('+' + ev.punti / chi.length, a.inSala ? a.m.root.position : a.p); } break; }
    case 'insieme': insieme(ev); break;
    case 'vuoto': { if (ev.id[0] === 'i') { G.vuoti[ev.id] = G.vuoti[ev.id] || G.t + 8; fumetto('Sta lavorando: riprova più tardi'); if (G.me?.anim === AN.SALUTA) G.me.anim = 0; break; } if (ev.id[0] === 's') { G.vuoti[ev.id] = G.vuoti[ev.id] || G.t + 8; fumetto('Qui hai già frugato'); if (G.me) dopo(.5, () => G.me && G.me.anim === AN.FRUGA && (G.me.anim = 0)); break; } const b = bersaglio(ev.id); G.vuoti[ev.id] = G.vuoti[ev.id] || G.t + 5; if (G.me && G.me.anim) dopo(.5, () => G.me && G.me.anim < 3 && (G.me.anim = 0)); fumetto(b.tipo === 'm' ? mondo === paese ? 'Questo fungo deve ancora ricrescere' : 'Qui hai già mangiato tutto' : b.tipo === 'p' ? 'Qui hai già bussato: prova un\'altra casa' : b.tipo === 'f' ? 'Qui hanno appena risposto: prova un\'altra finestra' : b.tipo === 'h' ? 'Hai appena mangiato qui: torna più tardi' : b.tipo === 'v' ? 'Non hai più sete: torna più tardi' : 'Bidone già svuotato'); break; }
    case 'preso': preso(ev); break;
  }
}
function stato(s) {
  if (s.seme !== undefined && s.fase === 'corsa') { if (G.seme !== s.seme || Math.abs(G.sec - s.sec) > 1.5) G.sec = s.sec; G.seme = s.seme; } else if (s.fase !== 'corsa') G.seme = 0;
  G.tFermo = s.fase === 'corsa' && !!s.fermo; G.restaF = s.resta; G.scade = s.fase === 'corsa' && s.resta !== undefined ? performance.now() + s.resta * 1000 : undefined; G.sTm = undefined;
  const prima = G.fase; G.fase = s.fase; if ((s.livello || 1) !== G.livello && s.fase !== 'passaggio') { if (G.att.length) { G.att.forEach(a => a.via()); G.att = []; G.me = null; G.corre = false; pulisci(); } ambiente(s.livello || 1); } $('dove').textContent = ['', 'Si parte dal paese', 'Si parte dalla città', 'Si parte dalla metropoli', 'Si parte da Verona'][s.livello || 1]; G.g = s.g; G.posti = s.posti; const io = s.g[G.io], al = s.g[1 - G.io];
  if (s.fase === 'pronti') {
    if (G.att.length) { G.att.forEach(a => a.via()); G.att = []; G.me = null; G.corre = false; pulisci(); }
    if (!mostrati.length) vetrina();
    if (schermo !== 'sala') mostra('sala'); const due = s.posti === 2;
    $('invito').style.display = due && s.g.length < 2 && G.codice && G.io === 0 ? 'contents' : 'none';
    $('posti').style.display = due ? '' : 'none'; $('posti').replaceChildren(...[0, 1].map(i => { const d = document.createElement('div'), p = s.g[i]; d.textContent = (i === G.io ? 'Tu' : 'Amico') + ': ' + (!p ? 'in arrivo' : !p.dentro ? 'scollegato' : p.pronto ? 'pronto!' : 'collegato'); if (p?.pronto && p.dentro) d.className = 'ok'; return d; }));
    $('pronto').disabled = !!io?.pronto; $('pronto').textContent = io?.pronto ? 'Pronto!' : 'Sono pronto!'; if (conTasti && !io?.pronto && [document.body, $('esci'), $('altro')].includes(document.activeElement)) $('pronto').focus();
    $('attesa').textContent = io?.pronto && due ? (al ? 'Aspetto che anche il tuo amico sia pronto…' : 'Aspetto che arrivi il tuo amico…') : '';
  } else if (s.fase === 'scelta') {
    if (schermo !== 'scelta') { scelto = null; document.querySelectorAll('[data-tipo]').forEach(b => b.classList.remove('si')); mostra('scelta'); }
    $('via').disabled = !scelto || !!io.tipo; $('attesa2').textContent = io.tipo && s.posti === 2 ? 'Aspetto la scelta del tuo amico…' : '';
  } else if (s.fase === 'corsa') {
    punteggio(s.punti);
    if (!G.att.length) avvia(prima === 'scelta' || prima === 'passaggio' || !!G.ripresa);
    inPausa(s); if (s.pausa) return;
    if (s.posti === 2 && al) { if (!al.dentro) fumetto('Il tuo amico si è scollegato: può rientrare con lo stesso link', 4); }
  } else if (s.fase === 'vinto') { punteggio(s.punti); if (prima !== 'vinto') scrivi(s.posti === 2 ? 'due' : 'solo', null); if (!G.att.length) avvia(false); if (prima !== 'vinto') dopo(G.corre ? 1.5 : 0, () => finale(true)); }
  else if (s.fase === 'passaggio') {
    punteggio(s.punti); const due = s.posti === 2; if (prima !== 'passaggio') { scrivi(due ? 'due' : 'solo', due ? { punti: 0, liv: G.livello + 1, codice: G.codice, id: identita() } : { punti: 0, liv: G.livello + 1, resta: durata(G.livello + 1), tipo: io.tipo }); if (!G.att.length) avvia(false); dopo(G.corre ? 1.5 : 0, () => finale(true)); }
    $('ancora').disabled = !!io?.pronto; if (due && schermo === 'fine') $('frase').textContent = io?.pronto ? 'Aspetto che anche il tuo amico sia pronto…' : al?.pronto ? 'Il tuo amico è già pronto: andiamo!' : PASSA[G.livello][1];
  } else if (s.fase === 'scaduto') { punteggio(s.punti); if (prima !== 'scaduto') scrivi(s.posti === 2 ? 'due' : 'solo', null); if (!G.att.length) avvia(false); if (prima !== 'scaduto') { avviso('Tempo scaduto!', true); dopo(G.corre ? 1 : 0, () => finale(false)); } }
}
let scelto = null;
document.querySelectorAll('[data-tipo]').forEach(b => b.onclick = () => { suono.tocco(); if (G.g[G.io]?.tipo) return; scelto = b.dataset.tipo; document.querySelectorAll('[data-tipo]').forEach(q => q.classList.toggle('si', q === b)); $('via').disabled = false; if (conTasti) $('via').focus(); mostrati.forEach(a => a.anim = a.tipo === scelto ? AN.CAPRIOLA : AN.SALUTA); dopo(1.5, () => mostrati.forEach(a => a.anim = AN.SALUTA)); });
$('via').onclick = () => { if (!scelto) return; suono.tocco(); $('via').disabled = true; G.net.manda({ t: 'tipo', v: scelto }); };
$('pronto').onclick = () => { suono.tocco(); G.net.manda({ t: 'pronto' }); };
const PASSA = { 1: ['Vai in città', 'Si passa al livello 2: la città! Condomini, ponti e strade trafficate: attraversa sulle strisce e solo col verde.'], 2: ['Vai nella metropoli', 'Si passa al livello 3: la metropoli! Grattacieli con l\'ascensore, metropolitana, taxi senza pilota, cinema e hot dog.'], 3: ['Vai a Verona', 'Si passa al livello 4: Verona! L\'Arena, piazza delle Erbe, la torre dei Lamberti, il balcone di Giulietta e i ponti sull\'Adige.'] };
$('ancora').onclick = () => { suono.tocco(); G.net?.manda({ t: G.fase === 'passaggio' ? 'avanti' : 'ancora' }); };
$('menu2').onclick = $('esci').onclick = () => { suono.tocco(); lascia(); };
$('come').onclick = () => { suono.tocco(); mostra('guida'); $('regole').scrollTop = 0; };
$('solo').onclick = () => { suono.tocco(); G.codice = ''; G.net = new Locale(ricevi, null, +(/[?&]livello=([234])\b/.exec(location.search)?.[1] || partenza)); };
let partenza = (() => { try { const l = +localStorage.getItem('procione-livello'); return l > 1 && l < 5 ? l : 1; } catch { return 1; } })(); const mostraPartenza = () => document.querySelectorAll('[data-liv]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.liv === partenza)); mostraPartenza();
document.querySelectorAll('[data-liv]').forEach(b => { b.onclick = () => { suono.tocco(); partenza = +b.dataset.liv; try { localStorage.setItem('procione-livello', partenza); } catch { } mostraPartenza(); anteprima(); }; });
// dietro al menu si vede il livello scelto; la prima volta va costruito: intanto il suo pulsante lampeggia
let tVet = 0; const SEME_VET = 17; let tAnt; const occupato = l => document.querySelectorAll('[data-liv]').forEach(b => b.toggleAttribute('data-attesa', +b.dataset.liv === l));
function anteprima() {
  clearTimeout(tAnt); occupato(0); const l = partenza, libero = () => !G.net && !G.me && l === partenza; if (diviso || !libero() || l === G.livello) return;
  const cambia = () => { occupato(0); ambiente(l); pulisci(); tVet = 0; }, prova = () => { if (!libero()) return occupato(0); if (piano && !mondi[l]?.caldo) tAnt = setTimeout(prova, 60); else cambia(); }; // prima il riscaldamento, poi si mostra
  if (mondi[l] && (!piano || mondi[l].caldo)) return cambia(); occupato(l); tAnt = setTimeout(() => { if (!libero()) return occupato(0); ambiente(1); tappa = 'anteprima ' + l; incorso(tappa); prepara(l); prova(); }, 80);
}
const presente = serverPresente();
$('indue').onclick = async () => { suono.tocco(); $('errdue').textContent = ''; mostra(await presente || await serverPresente() ? 'due' : 'nosrv'); };
const mostraQr = link => { const si = salotto || !str; $('conqr').hidden = !si; $('sito').textContent = location.host; if (si) disegnaQr($('qr'), link); };
function stanza(crea) {
  G.net?.chiudi(); if (crea) G.codice = nuovoCodice(); const link = collega();
  $('cod').textContent = G.codice; mostraQr(link); $('wa').hidden = salotto; $('altro').hidden = !salotto;
  $('wa').href = 'https://wa.me/?text=' + encodeURIComponent(messaggio());
  G.net = new Rete(G.codice, crea, ricevi); $('attesa').textContent = 'Mi collego al server…'; $('pronto').disabled = true; $('posti').replaceChildren(); $('invito').style.display = crea ? 'contents' : 'none'; mostra('sala');
  try { sessionStorage.setItem('procione-stanza', JSON.stringify([G.codice, crea])); } catch { }
}
$('stessa').onclick = () => { suono.tocco(); location.href = 'insieme.html' + location.search; }; $('crea').onclick = $('altro').onclick = () => { suono.tocco(); stanza(true); };
$('wa').onclick = () => { setTimeout(() => { $('altro').hidden = false; }, 600); };
$('entra').onclick = () => { const c = $('codice').value.trim().toUpperCase(); if (!codiceValido(c)) { $('errdue').textContent = 'Il codice ha 6 caratteri, per esempio K7MPQ2.'; return; } suono.tocco(); $('errdue').textContent = ''; $('codice').blur(); G.codice = c; stanza(false); };
$('codice').onkeydown = e => { if (e.key?.startsWith('Arrow') && !/Left|Right/.test(e.key)) return; e.stopPropagation(); if (e.key === 'Enter') $('entra').click(); };

// ---------- avvio corsa
Attore.prototype.dati = function (d) { const [x, z, ry, v, an, gx, gz, gr, gv, gg = 0, y = 0, dove = 0] = d; this.arr = { x, z, ry, v, an, y }; if ((this.dove || 0) !== dove) { this.dove = dove; this.p.set(x, y, z); } if (this.primo === undefined) { this.p.set(x, 0, z); this.ry = ry; this.primo = 1; } this.anim = an; this.g = { x: gx, z: gz, r: gr, v: gv, giu: gg }; };
function avvia(conto) { incorso('gioco, livello ' + G.livello);
  fineVetrina(); mostra(''); G.vuoti = {}; G.abb = 0; G.abbOk = true; mossa.x = mossa.y = 0;
  G.att = G.g.map((g, i) => { const a = new Attore(g.tipo || 'm', i); a.p.set(G.posti === 2 ? (i ? 3 : -3) : 0, 0, 1.2); a.ry = Math.PI; if (G.ripresa && Number.isFinite(G.ripresa.x + G.ripresa.z)) { a.p.x = G.ripresa.x; a.p.z = G.ripresa.z; mondo.spingi(a.p); } a.anc.copy(a.p); return a; }); G.ripresa = null;
  G.me = G.att[G.io]; camY = 0; camP = .3; camPos = null;
  G.att.forEach((a, i) => { const g = guardiani[i]; g.root.visible = true; g.p = V((i ? 11 : -11), 0, 5); g.ry = 0; g.v = 0; });
  if (!conto) { G.corre = true; return; }
  G.corre = false; const c = $('conto'); c.hidden = false;
  ['3', '2', '1', 'Via!'].forEach((n, i) => dopo(i * .85, () => { c.textContent = n; c.style.fontSize = i === 3 ? 'min(30vw,40vh)' : ''; suono.conto(i === 3); }));
  dopo(3.2, () => { c.hidden = true; G.corre = true; G.me.fermo = 0; fumetto(G.livello > 3 ? 'Livello 4, Verona! Dall\'Arena a piazza delle Erbe, fino ai ponti sull\'Adige' : G.livello > 2 ? 'Livello 3, la metropoli! Nei grattacieli si sale con l\'ascensore' : G.livello > 1 ? 'Livello 2, la città! Attraversa sulle strisce, solo col verde' : padB.usato || xbox ? 'Leva per correre, A per bussare, frugare e arrampicarti. B o Y mette in pausa' : conTasti ? 'Freccette per correre, OK per bussare, frugare e arrampicarti. Indietro mette in pausa' : str ? 'Trascina il dito per correre, doppio tocco su porte, finestre, bidoni, funghi, alberi e grondaie' : 'Muoviti con WASD o le frecce, doppio clic su porte, finestre, bidoni, funghi, alberi e grondaie', 6); });
}
const bersaglio = id => mondo.bersagli.find(b => b.id === id);

function usa(b) {
  const a = G.me; if (!G.corre || !a || a.casa || a.gabbia > 0 || G.abb > 0 || a.occupato > G.t) return;
  if (a.salita || a.riposo || a.attesa) return;
  if (b.tipo === 'a' || b.tipo === 't') return arrampica(b);
  if ((b.tipo === 'e' || b.tipo === 'q') && !a.dove) return b.tipo === 'e' ? entraGrattacielo(b) : prendiMetro(b);
  if (a.dove) return usaDentro(b);
  if (dist(b) > PORTATA) { fumetto(b.tipo === 'm' ? mondo === paese ? 'Avvicinati al fungo per assaggiarlo' : 'Avvicinati al cibo per assaggiarlo' : b.tipo === 'p' ? 'Avvicinati alla porta per bussare' : b.tipo === 'f' ? 'Avvicinati alla finestra per bussare' : b.tipo === 'h' ? 'Avvicinati al banco' : b.tipo === 'v' ? 'Avvicinati alla fontana per bere' : 'Avvicinati al bidone per frugare'); return; }
  if (b.tipo === 'v') { b.n.set(a.p.x - b.c.x, 0, a.p.z - b.c.z).normalize(); b.posto.copy(b.c).addScaledVector(b.n, b.R + .42).setY(0); }
  if (b.tipo === 'm') { // il fungo si coglie da dove si arriva
    b.n.set(a.p.x - b.c.x, 0, a.p.z - b.c.z); if (b.n.length() < .05) b.n.set(-Math.sin(a.ry), 0, -Math.cos(a.ry)); b.n.normalize(); b.posto.copy(b.c).addScaledVector(b.n, .62).setY(0); boccone(a, daTerra(specieFungo(b.i)), .62);
  }
  a.meta = b; a.occupato = G.t + (b.tipo === 'm' ? .95 : b.tipo === 'v' ? 1.5 : 1.2); a.anim = b.tipo === 'm' ? AN.MANGIA : b.tipo === 'b' ? AN.FRUGA : b.tipo === 'h' ? AN.SALUTA : b.tipo === 'v' ? AN.BEVE : AN.BUSSA; (b.tipo === 'm' ? suono.gnam : b.tipo === 'b' ? suono.fruga : b.tipo === 'h' ? suono.tocco : b.tipo === 'v' ? suono.beve : suono.bussa)();
  const o = G.att[1 - G.io]; G.net.manda({ t: 'bussa', id: b.id, vicino: !!(o && o.arr && !o.casa && !o.dove && o.arr.y < .5 && o.gabbia <= 0 && o.p.distanceTo(a.p) < 16 && (!mondo.zona || mondo.zona(o.p.x, o.p.z) === mondo.zona(a.p.x, a.p.z))) });
}
const boccone = (a, o, s = .62) => { const c = o.clone(); c.scale.setScalar(s); a.m.imbocca(c); };
const voli = []; function vola(o, da, a, dur, fine) { scena.add(o); voli.push({ o, da: da.clone(), a, dur, t: 0, fine }); }
let nb = 0; const MERCI = { pizza: { o: resto.pizza, si: 'Un trancio di pizza per il procione!', no: 'Il pizzaiolo ti manda via' }, bar: { o: resto.cornetto, si: 'Un cornetto caldo!', no: 'Il barista ti manda via' }, hotdog: { o: resto.hotdog, si: 'Un hot dog con la senape!', no: 'Niente hot dog, stavolta' } };
function esito(ev) {
  if (ev.id[0] === 's') return esitoSoffitta(ev); if (ev.id[0] === 'i') return esitoUfficio(ev);
  const b = bersaglio(ev.id), a = G.att[ev.da]; if (!b || !a) return; G.vuoti[ev.id] = G.t + (b.tipo === 'm' || b.tipo === 'v' ? RICARICA_FUNGO : RICARICA); const mio = ev.da === G.io;
  const premio = () => { a.meta = null; punteggio(ev.tot); suono.successo(ev.punti); pop('+' + ev.punti, a.p); if (mio && !a.gabbia && G.abb <= 0 && a.v < .5 && G.fase !== 'vinto') { a.anim = AN.MANGIA; a.occupato = G.t + .5; dopo(.7, () => { if (a.anim === AN.MANGIA) a.anim = 0; }); } };
  if (b.tipo === 'v') { dopo(1.15, () => { if (mio && a.anim === AN.BEVE) a.anim = 0; a.meta = null; punteggio(ev.tot); suono.successo(ev.punti); pop('+' + ev.punti, a.p); if (mio) fumetto('Che bella acqua fresca!'); }); return; }
  if (b.tipo === 'h') { // al banco: qualcosa di buono, oppure sciò
    const M = MERCI[b.merce]; b.pers.fa(ev.ok ? 'offre' : 'via'); if (mio) dopo(1.1, () => { if (a.anim === AN.SALUTA) a.anim = 0; }); if (ev.ok) { boccone(a, M.o, .9); dopo(.7, () => vola(M.o.clone(), b.c.clone(), () => a.m.bocca(V()), .5, premio)); if (mio) dopo(1.2, () => fumetto(M.si)); } else dopo(.5, () => { pop('Sciò!', b.c, true); if (mio) { suono.niente(); fumetto(M.no); a.meta = null; } }); return;
  }
  if (b.tipo === 'm') {
    const sp = specieFungo(b.i); if (!mio) boccone(a, daTerra(sp)); mondo.fungo(b, 0); dopo(RICARICA_FUNGO - 1, () => anima(1, (t, u) => mondo.fungo(b, liscia(u))));
    dopo(.85, () => {
      if (mio && a.anim === AN.MANGIA) a.anim = 0; if (mio) a.meta = null;
      if (ev.ok) { punteggio(ev.tot); suono.successo(ev.punti); pop('+' + ev.punti, a.p); if (mio) fumetto(mondo === paese ? (sp ? 'Un prataiolo: buono!' : 'Un porcino: che buono!') : sp ? 'Panino e patatine: che buoni!' : 'Pizza ancora tiepida: che buona!'); }
      else { a.m.tosse = TOSSE; a.m.male = mondo !== paese; if (mio) fumetto(a.m.male ? (sp === 1 ? 'Pesce andato a male: che mal di pancia! Il procione va piano' : 'Toast ammuffito: che mal di pancia! Il procione va piano') : sp === 1 ? 'Rosso a puntini: è velenoso! Il procione tossisce e va piano' : 'Cappello verdognolo: è velenoso! Il procione tossisce e va piano', 4); }
    }); return;
  }
  if (b.tipo === 'f' || b.tipo === 'b') boccone(a, (b.tipo === 'f' ? cibi : resti)[ev.cibo], .72);
  if (b.tipo === 'f') {
    if (ev.ok) {
      const k = bimbi[nb++ % 4]; b.aperto = true;
      dopo(.55, () => {
        k.root.visible = true; k.b = b; const base = new T.Matrix4().makeTranslation(0, 0, -.36).premultiply(b.M); const pp = V(), qq = new T.Quaternion(), ss = V(), loc = V();
        anima(2.9, (t, u) => { mondo.apriFinestra(b, lim(t / .25, 0, 1) * lim((2.9 - t) / .3, 0, 1)); k.anima(t); if (k.b !== b) return; const y = k.root.position.y; base.decompose(pp, qq, ss); k.root.quaternion.copy(qq); k.root.position.copy(pp).setY(pp.y + y); loc.copy(k.root.position); if (u >= 1) { k.root.visible = false; b.aperto = false; mondo.apriFinestra(b, 0); } });
        dopo(.55, () => vola(cibi[ev.cibo].clone(), b.c.clone().addScaledVector(b.n, .3), () => a.m.bocca(V()), .5, premio));
      });
    } else dopo(1, () => { if (mio) { suono.niente(); fumetto('Non si affaccia nessuno'); if (a.anim === AN.BUSSA) a.anim = 0; } });
  } else {
    b.aperto = true; anima(1.9, (t, u) => { mondo.apriBidone(b, lim(t / .2, 0, 1) * lim((1.9 - t) / .25, 0, 1), t < 1 ? t : 0); if (u >= 1) b.aperto = false; });
    if (ev.ok) dopo(.8, () => vola(resti[ev.cibo].clone(), b.c.clone().setY(.8), () => a.m.bocca(V()), .45, premio));
    else dopo(1.05, () => { if (mio) { suono.niente(); fumetto('Qui non c\'è niente da mangiare'); if (a.anim === AN.FRUGA) a.anim = 0; } });
  }
}
// ---------- porta di casa: gli abitanti scappano oppure invitano a tavola
const mondoDa = (b, x, z) => V(x, 0, z).applyMatrix4(b.M).setY(0);
function porta(ev) {
  const b = bersaglio(ev.id), chi = G.att[ev.da]; if (!b || !chi) return; if (ev.vuota) { G.vuoti[ev.id] = G.t + RICARICA; dopo(1.1, () => { if (ev.da === G.io) { suono.niente(); fumetto('Nessuno risponde: la casa è vuota'); if (chi.anim === AN.BUSSA) chi.anim = 0; } }); return; } G.vuoti[ev.id] = G.t + 45; b.aperto = true; const mio = ev.da === G.io, ry = Math.atan2(b.n.x, b.n.z);
  const apri = (dur, f) => anima(dur, (t, u) => { mondo.apriPorta(b, lim(t / .3, 0, 1) * lim((dur - t) / .35, 0, 1)); f?.(t, u); if (u >= 1) { mondo.apriPorta(b, 0); b.aperto = false; } });
  if (!ev.ok) {
    dopo(.6, () => {
      suono.porta(); dopo(.25, suono.paura); if (chi.p.distanceTo(G.me.p) < 25 && !G.me.inSala) { pop('Aiuto, un procione!', b.c.clone().setY(1)); fumetto('Si sono spaventati: scappano tutti!'); } if (mio && chi.anim === AN.BUSSA) chi.anim = 0;
      const via = [[-1, .15, 6.2], [1, .45, 5.2], [1, .95, 3.6]]; // lato, partenza, distanza
      apri(6.2, (t, u) => gente.forEach((a, i) => {
        const [s, da, R] = via[i], q = lim((t - da) / 4.7, 0, 1), P = k => { const w = Math.sin(k * Math.PI), z = -1 + (R + 1) * w, x = s * (.74 * liscia(k / .1) * liscia((1 - k) / .1) + 1.7 * liscia((z - 1.6) / 3) + (k > .5 ? .5 : -.1) * w * 1.6 * liscia((z - 1.6) / 2)); return mondoDa(b, x, z); };
        if (a.root.parent !== scena) return; if (t < da || q >= 1 || u >= 1) { a.root.visible = false; return; } const p = P(q), n = P(Math.min(1, q + .015)); a.root.visible = true; a.root.position.copy(p).setY(mondo.quota(p.x, p.z)); if (n.distanceTo(p) > .002) a.root.rotation.y = Math.atan2(n.x - p.x, n.z - p.z); caduta(a.root, G.meteo === 'sole' ? 0 : lim((t - da - 1.1 - i * .5) / 1.1, 0, 1));
      })); G.modoGente = 'fuga';
    });
    return;
  }
  // invito: entrano chi ha bussato e l'amico, se è vicino
  ev.chi.forEach((i, n) => { const a = G.att[i]; if (!a) return; boccone(a, cibi[n ? 1 : 2], .7); a.casa = { b, n, t: 0, k: 0, da: ev.da, p0: a.p.clone(), due: ev.chi.length > 1, via: n ? percorso(a.p, b) : null }; a.meta = null; a.occupato = 0; a.fermo = 0; if (i !== ev.da) a.anim = 0; }); if (ev.chi.includes(G.io)) { G.abb = 0; G.abbOk = false; avviso(''); $('rosso').style.opacity = 0; }
  dopo(.55, () => { suono.porta(); dopo(.2, suono.invito); G.modoGente = 'invita'; const m = gente[0]; if (ev.chi.includes(G.io)) fumetto(ev.chi.length > 1 ? (ev.da === G.io ? 'Che simpatici! Aspetta il tuo amico sulla porta: entrate insieme' : 'Il tuo amico ti aspetta sulla porta: si mangia insieme!') : 'Che simpatico! Vieni a mangiare con noi!', 3.2); apri(ev.chi.length > 1 ? INGRESSO_DUE - .35 : 1.7, (t, u) => { if (m.root.parent !== scena) return; m.root.visible = u < 1; m.root.position.copy(mondoDa(b, .28, -.95)); m.root.rotation.y = ry - .15; }); });
}
const liscia = x => { x = lim(x, 0, 1); return x * x * (3 - 2 * x); };
function inCasa(a, i, dt) {
  const c = a.casa, b = c.b, T0 = c.due ? INGRESSO_DUE : INGRESSO, T1 = T0 + TAVOLA_SEC, mio = i === G.io; c.t += dt; a.fermo = 0; a.v = 0;
  if (c.due && c.t < T0 - 1) { // chi ha bussato saluta e aspetta, l'altro arriva di corsa
    if (!c.n) { if (c.t > .9) { a.anim = AN.SALUTA; const o = G.att[1 - i], s = mondoDa(b, -.45, .62), k = Math.min(1, dt * 5); a.p.x += (s.x - a.p.x) * k; a.p.z += (s.z - a.p.z) * k; a.ry += giro(Math.atan2(o.p.x - a.p.x, o.p.z - a.p.z) - a.ry) * k; } }
    else { const u = lim((c.t - .25) / (T0 - 1.4), 0, 1), x = a.p.x, z = a.p.z, q = lungo(c.via, u); a.anim = 0; a.p.x = q.x; a.p.z = q.z; const d = Math.hypot(a.p.x - x, a.p.z - z); a.v = Math.min(8, d / dt); if (d > .01) a.ry += giro(Math.atan2(a.p.x - x, a.p.z - z) - a.ry) * Math.min(1, dt * 12); else a.ry += giro(Math.atan2(-b.n.x, -b.n.z) - a.ry) * Math.min(1, dt * 8); }
    c.p0.copy(a.p); return;
  }
  if (c.t < T0) { const u = lim((c.t - (T0 - .95) - (c.n ? .12 : 0)) / .8, 0, 1); if (c.t > .85) a.anim = 0; const fine = mondoDa(b, -.1, -.7); if (u > 0) { a.p.x = c.p0.x + (fine.x - c.p0.x) * u; a.p.z = c.p0.z + (fine.z - c.p0.z) * u; a.ry += giro(Math.atan2(-b.n.x, -b.n.z) - a.ry) * Math.min(1, dt * 10); a.v = 4; } }
  else if (c.t < T1) {
    if (!a.inSala) { a.inSala = true; if (mio) { sala.famiglia(gente, true, 'siedi'); camPos = null; } }
    if (mio) avviso('A tavola! Qui le guardie non entrano: ' + Math.ceil(T1 - c.t));
  } else {
    if (a.inSala) { a.inSala = false; const p = mondoDa(b, c.n ? .85 : (G.att.filter(q => q.casa?.b === b).length > 1 ? -.85 : 0), .9); c.p1 = mondoDa(b, 0, -.5); c.p2 = p.addScaledVector(b.n, 1.1); a.ry = Math.atan2(b.n.x, b.n.z); if (mio) { sala.famiglia(gente, false); camPos = null; camY = a.ry; avviso(''); } if (!b.aperto) { b.aperto = true; anima(1.3, (t, u) => { mondo.apriPorta(b, lim((1.3 - t) / .35, 0, 1)); if (u >= 1) b.aperto = false; }); } }
    const u = lim((c.t - T1) / .7, 0, 1); a.p.x = c.p1.x + (c.p2.x - c.p1.x) * u; a.p.z = c.p1.z + (c.p2.z - c.p1.z) * u; a.v = 4; a.anim = 0; if (u >= 1) { a.casa = null; a.fermo = -.5; a.anc.copy(a.p); a.v = 0; if (a.arr) { a.arr.x = a.p.x; a.arr.z = a.p.z; } if (mio) fumetto('Pancia piena! Attento, ora le guardie possono prenderti'); return; }
  }
  while (c.k < BOCCONI && c.t >= T0 + (c.k + 1) * TAVOLA_SEC / BOCCONI) { c.k++; if (mio) G.net.manda({ t: 'boccone', da: c.da, k: c.k }); }
  if (mio) { const v = x => lim(1 - Math.abs(c.t - x) / .32, 0, 1); $('buio').style.opacity = Math.max(v(T0), v(T1)); }
}
// strada più corta fino alla porta, girando attorno alla casa
function percorso(da, b) {
  const m = mondo.muri[b.casa], fine = mondoDa(b, .55, .75), w = (m.x1 - m.x0) / 2 + .8, d = (m.z1 - m.z0) + .8, taglia = (p, q) => { for (let i = 1; i < 30; i++) { const u = i / 30, x = p.x + (q.x - p.x) * u, z = p.z + (q.z - p.z) * u; if (x > m.x0 - .35 && x < m.x1 + .35 && z > m.z0 - .35 && z < m.z1 + .35) return true; } return false; }, l = v => v.reduce((s, p, i) => i ? s + p.distanceTo(v[i - 1]) : 0, 0), p0 = da.clone().setY(0);
  const prove = [[p0, fine]]; for (const s of [-1, 1]) { const a = mondoDa(b, s * w, .8), r = mondoDa(b, s * w, -d); prove.push([p0, a, fine], [p0, r, a, fine]); } const buone = prove.filter(v => v.slice(0, -1).every((p, i) => i === v.length - 2 || !taglia(p, v[i + 1])) && (v.length > 2 || !taglia(v[0], v[1]))); return (buone.length ? buone : prove).sort((p, q) => l(p) - l(q))[0];
}
function lungo(v, u) { const L = v.slice(1).map((p, i) => p.distanceTo(v[i])), tot = L.reduce((a, b) => a + b, 0); let s = u * tot; for (let i = 0; i < L.length; i++) { if (s <= L[i] || i === L.length - 1) return v[i].clone().lerp(v[i + 1], L[i] ? lim(s / L[i], 0, 1) : 1); s -= L[i]; } }

// ---------- alberi, tetti, soffitta, soggiorno
const dissolvi = f => { let fatto = false; anima(.8, (t, u) => { $('buio').style.opacity = 1 - Math.abs(u - .5) * 2; if (u >= .5 && !fatto) { fatto = true; f(); } if (u >= 1) $('buio').style.opacity = 0; }); };
// ---------- in due, da vicino, si va insieme: grattacielo, ascensore, tetto, botola, porte e metropolitana
let seguo = false; function conMe(b, n = 0) { const a = G.me; a.lato = seguo ? .95 : 0; if (!seguo && G.posti === 2) G.net.manda({ t: 'insieme', id: b.id, d: a.dove || 0, n: Math.round(n) }); }
function insieme(ev) {
  const a = G.me, o = G.att[ev.da]; if (!G.corre || !a || !o || a.casa || a.gabbia > 0 || a.attesa || a.passa || a.guida || a.salita || a.riposo || a.insegue || (a.dove || 0) !== ev.d) return;
  if (ev.id === 'i') { if (a.corsa) a.corsa.dietro = true; return; } if (a.corsa || Math.min(Math.hypot(a.p.x - o.p.x, a.p.z - o.p.z), o.arr ? Math.hypot(a.p.x - o.arr.x, a.p.z - o.arr.z) : 99) > (ev.d ? 4 : 7.5) || (!ev.d && ev.id[0] !== 't' && mondo.zona && mondo.zona(a.p.x, a.p.z) !== mondo.zona(o.p.x, o.p.z))) return;
  if (ev.d > 200 && ev.d < 301 && ev.id[0] === 'l') atrio.apri(+ev.id.slice(1)); const b = qui().find(q => q.id === ev.id); if (!b) return; G.abb = 0; G.abbOk = false; a.meta = null; a.anim = 0; a.occupato = 0; a.coccole = 0; if (b.tipo !== 'w') fumetto('Vai con il tuo amico!');
  a.insegue = { p: b.posto, t: b.tipo === 't' ? -.9 : 0, fine: () => { seguo = true; try { if (b.tipo === 'e') entraGrattacielo(b); else if (b.tipo === 't') arrampica(b); else if (b.tipo === 'q') prendiMetro(b); else if (b.tipo === 'w') cambiaTreno(a, ev.n); else usaDentro(b, ev.n); } finally { seguo = false; } } };
}
function raggiungi(a, dt) { const q = a.insegue, dx = q.p.x - a.p.x, dz = q.p.z - a.p.z, l = Math.hypot(dx, dz), k = Math.min(l, 7.5 * dt); q.t += dt; a.fermo = 0; avviso(''); if (q.t < 0) { a.v = 0; return; } if (l > .05) { a.p.x += dx / l * k; a.p.z += dz / l * k; a.ry += giro(Math.atan2(dx, dz) - a.ry) * Math.min(1, dt * 12); a.v = 6; } if (!a.dove) a.p.y += (mondo.quota(a.p.x, a.p.z) - a.p.y) * Math.min(1, dt * 14); if (l - k < .08 || q.t > 2) { a.v = 0; a.insegue = null; q.fine(); } }
function arrampica(b) {
  const a = G.me, d = dist(b); if (d > (b.tipo === 't' ? 6 : PORTATA)) { fumetto(b.tipo === 't' ? 'Avvicinati alla grondaia per salire sul tetto' : 'Avvicinati all\'albero per arrampicarti'); return; } if (G.vuoti[b.id] > G.t) { fumetto('Su questo albero hai appena riposato'); return; }
  a.meta = null; a.occupato = 0; a.fermo = 0; avviso(''); suono.arrampica(); $('rosso').style.opacity = 0;
  if (b.tipo === 'a') {
    const n = V(a.p.x - b.c.x, 0, a.p.z - b.c.z); if (n.length() < .1) n.set(0, 0, 1); n.normalize(); const r = .3 + .17 * b.s, su = b.c.clone().addScaledVector(n, r), ry = Math.atan2(-n.x, -n.z), y = 1.75 * b.s + .1;
    G.net.manda({ t: 'albero', su: true }); a.salita = { v: [[su.clone().setY(0), 'cammina'], [su.clone().setY(y), 'sale']], i: 0, ry, fine: () => { a.riposo = { b, t: 0, n, su: su.clone(), ry }; suono.riposo(); a.m.tosse = 0; } };
  } else { conMe(b); a.salita = { v: b.via, i: 0, ry: Math.atan2(-b.n.x, -b.n.z), tetto: b, fine: () => entraSoffitta(b) }; }
}
function segui(a, dt) { // percorso a tappe: cammina, sale, salta, cade
  const s = a.salita; if (s.v[s.i][1] === 'tuffo') return tuffa(a, dt, s);
  const [q, come, ryS] = s.v[s.i], d = tmp2.copy(q).sub(a.p), l = d.length(), vel = { cammina: 4.6, sale: mondo.velSale || 2.6, tetto: 2.9 }[come];
  const k = Math.min(l, vel * dt); if (l > .001) a.p.addScaledVector(d, k / l); a.v = come === 'sale' ? 1 : come === 'cammina' ? 4 : 2.6; a.anim = come === 'sale' ? AN.ALBERO : 0; const ry = come === 'sale' ? ryS ?? s.ry : Math.hypot(d.x, d.z) > .05 ? Math.atan2(d.x, d.z) : a.ry; a.ry += giro(ry - a.ry) * Math.min(1, dt * 12);
  if (come === 'sale' && Math.floor(G.t * 1.7) !== s.b) { s.b = Math.floor(G.t * 1.7); suono.arrampica(); } if (l - k < .02 && ++s.i >= s.v.length) { a.salita = null; a.v = 0; s.fine(); }
}
const tmp2 = V();
// Si piega sul bordo del comignolo e scende a testa in giù. Il corpo è trattato come un'asta appoggiata allo spigolo interno.
function tuffa(a, dt, s) {
  const [q, , ry] = s.v[s.i], l = s.tetto.lato; if (s.t === undefined) { s.t = 0; s.da = a.p.clone(); } s.t += dt; a.v = 0; a.ry += giro(ry - a.ry) * Math.min(1, dt * 12); const t = s.t - .45;
  const stato = (t, v) => { const th = Math.PI / 2 * liscia(t / 1), av = .55 + Math.max(0, t - .75) ** 1.25 * 1.25, c = Math.cos(th), n = Math.sin(th), g = av - .8; v.set(0, 0, 0).addScaledVector(l, .35 - .4 * n - g * c); v.y = .4 * c - g * n - .5; return v.add(q); };
  if (t < 0) { a.anim = 0; const u = liscia(s.t / .45); a.p.lerpVectors(s.da, stato(0, tmp2), u); a.p.y += Math.sin(u * Math.PI) * .1; return; }
  if (!s.giu && t > .7) { s.giu = true; suono.camino(); } a.anim = AN.TUFFO; stato(t, a.p); if (t > 2.15) { a.salita = null; s.fine(); }
}
function riposa(a, dt, f) {
  const r = a.riposo; r.t += dt; a.v = 0; a.fermo = 0; a.anim = AN.ALBERO; a.ry = r.ry; const resta = 12 - r.t; avviso((G.tFermo ? 'Riposo, tempo fermo: ' : 'Riposo sull\'albero: ') + Math.max(0, Math.ceil(resta))); if (Math.floor(r.t / 2) !== r.z) { r.z = Math.floor(r.t / 2); pop('z z z', a.p); }
  if ((f > .3 && r.t > .5) || resta <= 0) { if (resta <= 0) fumetto('Riposato! Si riparte'); a.riposo = null; avviso(''); G.vuoti[r.b.id] = G.t + 25; const g = r.b.c.clone().addScaledVector(r.n, 1).setY(0); a.salita = { v: [[r.su.clone().setY(.02), 'sale'], [g, 'cammina']], i: 0, ry: r.ry, fine: () => { a.p.y = 0; a.anim = 0; a.anc.copy(a.p); a.fermo = -.5; G.net?.manda({ t: 'albero', su: false }); } }; }
}
const portaDi = casa => mondo.bersagli.find(b => b.iP !== undefined && b.casa === casa), numeroS = (casa, k) => 's' + (casa * OGGETTI + k);
function entraSoffitta(b) { arrivaInSoffitta(b.casa); }
function arrivaInSoffitta(casa, poi) {
  const a = G.me, b = { casa }; a.attesa = true; dissolvi(() => { a.attesa = false; poi?.(); a.su?.set(0, 1, 0); a.fuori = portaDi(b.casa).posto.clone(); a.dove = 1 + b.casa; soff.arreda(b.casa, mondo.metropoli && !!mondo.case[casa] && portaDi(casa).tipo === 'e'); a.p.copy(soff.ingresso); a.ry = 0; a.anim = 0; a.v = 0; camY = 0; camPos = null; if (portaDi(casa).tipo === 'e') fumetto('Il solaio del grattacielo: vecchie scartoffie, pc e televisori! Per uscire scendi dalla botola', 4.5); else { pop('puf!', a.p); fumetto('Sei in soffitta! Fruga tra le cianfrusaglie, poi scendi dalla botola', 4.5); } });
}
// nella metropoli ogni tanto il turno lo fa un robot: cambio ogni 40 secondi, quando la guardia è lontana o nascosta
const robot = []; function turni() {
  if (!mondo.metropoli) return; const giro = Math.floor(G.sec / 40); G.att.forEach((a, i) => { const q = Math.sin((G.seme % 997) * 3.1 + giro * 12.9 + i * 7.7) * 4375.85, vuole = q - Math.floor(q) < .5, g = guardiani[i]; if (!!g.robot === vuole || g.cattura > 0 || g.giu > 0) return; if (g.root.visible && g.p && g.p.distanceTo(G.me.p) < 15 && g.nato) return; const n = vuole ? robot[i] ||= new RobotGuardia() : vestiti[3][0][i]; for (const k of ['p', 'ry', 'v', 'giu', 'passi', 'dev', 'altrove', 'buono']) n[k] = g[k]; n.nato = true; n.cattura = 0; g.root.visible = false; scena.add(n.root); n.root.visible = false; guardiani[i] = n; });
}
// ---------- strade della città
const inStrada = a => !!mondo.zona && !!a && mondo.corsia(a.p) >= 0;
const alSemaforo = a => { if (!mondo.zona) return false; if (mondo.corsia(a.p) >= 0) return true; /* sulle strisce non si cattura */ const s = mondo.vicinoStrisce(a.p); return !!s && s.d < 2.6 && !s.piedi; };
function strade(a, dt) {
  const el = $('sem'); if (!mondo.zona) { el.hidden = true; return; } turni(); for (const q of mondo.pattuglie || []) if (G.corre && !a.dove && Math.hypot(q.x - a.p.x, q.z - a.p.z) < 17 && !(mondo.sirena > G.t)) { mondo.sirena = G.t + 14; suono.sirena(); }
  mondo.passo(dt, G.sec, G.seme || 1, !a.dove && !a.inSala); const fuori = G.corre && !a.dove && !a.casa && !a.salita && !a.riposo && !(a.gabbia > 0), v = mondo.corsia(a.p), s = fuori && mondo.vicinoStrisce(a.p);
  traffico(G.corre ? (a.dove || a.inSala ? .12 : lim(1 - Math.min(Math.abs(a.p.z - VIE[0]), Math.abs(a.p.z - VIE[1])) / 34, .15, 1)) : 0);
  el.hidden = !s; if (s) { const n = Math.ceil(s.resta), t = s.piedi ? (s.lampeggia ? 'Sbrigati: ' + n : 'Verde, passa: ' + n) : 'Rosso, aspetta: ' + n; el.classList.toggle('v', s.piedi); if (el.lastChild.textContent !== t) { el.lastChild.textContent = t; if (s.d < 3) suono.bip(); } }
}
// Si attraversa solo sulle strisce e col verde: col rosso ci si ferma al bordo, e se il verde finisce si completa di corsa.
function allaStrada(a) {
  for (const z of VIE) if (Math.abs(a.p.z - z) < 4.9) { let m = 99; for (const q of mondo.passi) if (q.z === z && Math.abs(q.x - a.p.x) < Math.abs(m)) m = q.x - a.p.x; if (Math.abs(m) > 1.75) a.p.x += m - Math.sign(m) * 1.75; } // oltre la ringhiera si sta solo davanti alle strisce
  const v = mondo.corsia(a.p); if (v < 0) { a.strada = null; return; } const s = mondo.vicinoStrisce(a.p), z = VIE[v]; if (!s) return;
  if (!a.strada) { const lato = a.p.z > z ? 1 : -1; if (!s.piedi || s.resta < 1) { a.p.z = z + lato * 4.42; a.v *= .5; if (!(a.avvisato > G.t)) { a.avvisato = G.t + 3; suono.fischio(); fumetto('Rosso! Aspetta il verde', 2); } return; } a.strada = { lato }; }
  a.p.x = lim(a.p.x, s.x - 1.75, s.x + 1.75);
  if (!s.piedi) { a.scappa = { z: z + (Math.abs(a.p.z - z) < .6 ? -a.strada.lato : a.p.z > z ? 1 : -1) * 5.3 }; G.abb = 0; a.meta = null; suono.fischio(); fumetto('Verde finito: di corsa!', 1.6); }
}
function finisciDiCorsa(a, dt) { const d = a.scappa.z - a.p.z, k = Math.min(Math.abs(d), 8.5 * dt); a.p.z += Math.sign(d) * k; a.ry += giro((d > 0 ? 0 : Math.PI) - a.ry) * Math.min(1, dt * 14); a.v = 7; a.anim = 0; a.fermo = -.5; avviso(''); if (Math.abs(d) - k < .02) { a.scappa = a.strada = null; a.anc.copy(a.p); } }
const casaS = d => (d - 1) % 100 + (d > 300 ? 15 : 0); // gli uffici hanno numeri loro
const inCasaGente = casa => abitata(G.seme, G.sec, casa);
const numeroI = (d, k) => 'i' + ((d - 301) * 3 + k);
function usaDentro(b, n) {
  const a = G.me, casa = (a.dove - 1) % 100; if (Math.hypot(b.posto.x - a.p.x, b.posto.z - a.p.z) > 2.6 && !(b.tipo === 'u' && a.fine)) { fumetto(b.tipo === 'u' ? 'Avvicinati alla porta per aprirla' : b.tipo === 'g' ? 'Avvicinati alla botola per scendere' : b.tipo === 'l' ? 'Avvicinati all\'ascensore' : b.tipo === 'i' ? 'Avvicinati all\'impiegato' : b.tipo === 'w' ? 'Avvicinati alle porte del treno' : b.tipo === 'z' ? 'Avvicinati alla scala' : 'Avvicinati per frugare'); return; }
  if (b.tipo === 'w') { if (!aperte(G.sec)) { fumetto(a.dove > 500 ? 'Si scende quando le porte sono aperte' : 'Aspetta che arrivi il treno e si aprano le porte'); return; } return cambiaTreno(a); }
  if (b.tipo === 'z') { conMe(b); return risali(a); }
  if (b.tipo === 'i' && !libero(b)) { fumetto('Sta lavorando: riprova più tardi'); return; }
  if (b.tipo === 'i') { a.meta = b; a.occupato = G.t + 1.2; a.anim = AN.SALUTA; suono.tocco(); G.net.manda({ t: 'bussa', id: numeroI(a.dove, b.k) }); return; }
  const piano = n || 30 + Math.floor(Math.random() * 40); if (b.tipo !== 's') conMe(b, piano); const lato = a.lato;
  a.meta = b; a.occupato = G.t + (b.tipo === 'g' ? .5 : b.tipo === 'u' ? 1.3 : 1.2);
  if (b.tipo === 's') { a.anim = AN.FRUGA; suono.fruga(); G.net.manda({ t: 'bussa', id: numeroS(casaS(a.dove), b.k) }); }
  if (b.tipo === 'l') { if (b.id === 'l9') { a.anim = AN.BUSSA; suono.ding(); dissolvi(() => { a.meta = null; a.anim = 0; a.occupato = 0; iniziaCorsa(a, casa, 0, null, mondo.case[casa][5] >> 1); }); } else { a.meta = null; a.occupato = 0; a.anim = 0; a.corsa = { fase: 'entra', t: 0, casa, piano, x: b.c.x - .38 + lato * .5 }; fumetto('Dentro! Chissà a che piano va…'); } }
  if (b.tipo === 'g') { a.anim = 0; dissolvi(() => { const ci = inCasaGente(casa) || G.att.some(q => q !== a && q.inSala && q.casa?.b.casa === casa); a.meta = null; a.dove = 101 + casa; a.daQuando = 0; a.fine = false; a.p.copy(sala.scala); a.ry = 1.2; camPos = null; sala.porta(0); sala.famiglia(gente, ci, 'sbigottito'); if (ci) { dopo(.5, () => { suono.sorpresa(); pop('Oh!', V(SALA.x + .3, .6, 0)); }); fumetto('Ops, sono tutti a tavola! Raggiungi la porta e aprila', 4.5); } else fumetto('Non c\'è nessuno in casa: raggiungi la porta e aprila', 4.5); }); }
  if (b.tipo === 'u') { a.anim = AN.BUSSA; suono.fruga(); dopo(.55, () => { suono.porta(); a.anim = 0; anima(.8, (t, u) => sala.porta(u)); }); dopo(.75, () => dissolvi(() => { const p = portaDi(casa); a.meta = null; a.occupato = 0; a.fine = false; a.dove = 0; a.p.copy(mondoDa(p, lato, 1.15)); G.abbOk = false; a.ry = Math.atan2(p.n.x, p.n.z); camY = a.ry; camPos = null; a.anc.copy(a.p); a.fermo = -1; sala.famiglia(gente, false); sala.porta(0); if (!p.aperto) { p.aperto = true; anima(1.3, (t, u) => { mondo.apriPorta(p, lim((1.3 - t) / .4, 0, 1)); if (u >= 1) p.aperto = false; }); } fumetto('Di nuovo fuori: occhio alle guardie!'); })); }
}
function esitoUfficio(ev) { // un regalo, oppure tante coccole: belle, ma il tempo passa
  const k = +ev.id.slice(1) % 3, a = G.att[ev.da], mio = ev.da === G.io; if (!a) return; G.vuoti[ev.id] = G.t + 75; const vedo = ufficio && G.me.dove === a.dove && a.dove > 300 && a.dove < 401;
  if (ev.ok) { if (vedo) ufficio.fa(k, 'dona', 1.9); const o = [resto.cornetto, resto.pizza, tesori[7], tesori[2]][ev.cibo % 4]; boccone(a, o, .8); const premio = () => { a.meta = null; punteggio(ev.tot); suono.successo(ev.punti); if (vedo) pop('+' + ev.punti, a.p); if (mio && a.dove && a.v < .5) { a.anim = AN.MANGIA; a.occupato = G.t + .5; dopo(.7, () => { if (a.anim === AN.MANGIA) a.anim = 0; }); fumetto(['Un cornetto in regalo!', 'Un trancio di pizza in regalo!', 'Biscotti in regalo!', 'Caramelle in regalo!'][ev.cibo % 4]); } }; vedo ? dopo(.7, () => vola(o.clone(), ufficio.mano(k), () => a.m.bocca(V()), .5, premio)) : dopo(1, premio); return; }
  if (vedo) ufficio.fa(k, 'coccola', COCCOLE, () => a.m.capo(V())); if (mio) { a.occupato = G.t + COCCOLE; a.coccole = a.occupato; suono.abbraccio(); fumetto('Che tenerezza! Ti riempiono di coccole, ma il tempo passa…', 4); dopo(.4, () => { if (a.anim === AN.SALUTA) a.anim = 0; }); dopo(COCCOLE, () => { a.meta = null; }); } if (vedo) for (let i = 0; i < 6; i++) dopo(.5 + i * .7, () => pop('♥', tmp.copy(a.p).setX(a.p.x + Math.sin(i * 2.3) * .3)));
}
function esitoSoffitta(ev) {
  const n = +ev.id.slice(1), k = n % OGGETTI, ct = ev.cibo + 4 * (Math.floor(n / OGGETTI) % 2), a = G.att[ev.da], uff = n >= 90, o = (uff && ufficio ? ufficio : soff).oggetti[k], mio = ev.da === G.io; if (!a) return; G.vuoti[ev.id] = G.t + 75; const vedo = G.me.dove === a.dove && [0, 3].includes(Math.floor((a.dove - 1) / 100));
  anima(1.1, (t, u) => { o.o.rotation.z = vedo ? Math.sin(t * 38) * .035 * (1 - u) : 0; o.o.position.y = vedo ? Math.abs(Math.sin(t * 19)) * .03 * (1 - u) : 0; });
  if (ev.ok) { boccone(a, tesori[ct], .8); const premio = () => { a.meta = null; punteggio(ev.tot); suono.successo(ev.punti); if (vedo) pop('+' + ev.punti, a.p); if (mio && a.dove && a.v < .5) { a.anim = AN.MANGIA; a.occupato = G.t + .5; dopo(.7, () => { if (a.anim === AN.MANGIA) a.anim = 0; }); fumetto(['Marmellata della nonna!', 'Un pezzo di formaggio!', 'Caramelle dimenticate!', 'Una scorta di noci!', 'Un vasetto di miele!', 'Un salame appeso!', 'Cioccolato nascosto!', 'Una scatola di biscotti!'][ct]); } }; vedo ? dopo(.75, () => vola(tesori[ct].clone(), o.c.clone().setY(.8), () => a.m.bocca(V()), .45, premio)) : dopo(1, premio); }
  else dopo(1.05, () => { if (mio) { suono.niente(); fumetto(uff ? 'Solo scartoffie' : 'Solo polvere e ragnatele'); if (a.anim === AN.FRUGA) a.anim = 0; a.meta = null; } });
}
// ---------- grattacieli: si sale solo con l'ascensore, quando lo prende qualcuno
function entraGrattacielo(b) {
  const a = G.me; if (Math.hypot(b.posto.x - a.p.x, b.posto.z - a.p.z) > PORTATA) { fumetto('Avvicinati all\'ingresso'); return; }
  conMe(b); a.meta = b; a.occupato = G.t + 1; a.anim = AN.BUSSA; suono.porta(); b.aperto = true; anima(1.6, (t, u) => { mondo.apriPorta(b, lim(t / .4, 0, 1) * lim((1.6 - t) / .4, 0, 1)); if (u >= 1) b.aperto = false; });
  dopo(.8, () => dissolvi(() => { a.meta = null; a.anim = 0; a.occupato = 0; a.fuori = b.posto.clone(); a.dove = 201 + b.casa; atrio.nuovo(); a.p.copy(atrio.ingresso); a.p.z += G.io ? .75 : 0; a.ry = -Math.PI / 2; a.v = 0; camPos = null; fumetto('Aspetta che qualcuno prenda l\'ascensore, poi salta dentro con lui', 5); }));
}
function iniziaCorsa(a, casa, da, pers, parti = 0) { const tot = mondo.case[casa][5]; a.dove = 201 + casa; a.corsa = { fase: 'sale', t: 0, casa, tot, da: parti || 0, a: da || tot, pers, uffici: !!da }; a.p.set(CABINA.x - .45 + (a.lato ? .5 : 0), 0, .15 + (a.lato ? .6 : 0)); a.ry = .5; a.v = 0; camPos = null; if (pers) { cabina.g.add(pers.root); pers.root.visible = true; pers.root.position.set(.48, 0, -.2); pers.root.rotation.y = -.25; } }
function inAscensore(a, dt, f) {
  const c = a.corsa; c.t += dt; a.fermo = 0; avviso(''); camY = 0; a.p.y = c.fase === 'rampa' ? a.p.y : 0; if (c.pers) c.pers.stupore(dt, tmp.copy(a.p).setY(.3), c.fase === 'sale' ? c.t > .5 : c.t < .6);
  if (c.fase === 'entra') { const dx = c.x - a.p.x, dz = -3.75 - a.p.z, l = Math.hypot(dx, dz), k = Math.min(l, 4.5 * dt); if (l > .03) { a.p.x += dx / l * k; a.p.z += dz / l * k; a.ry += giro(Math.atan2(dx, dz) - a.ry) * Math.min(1, dt * 12); a.v = 4; } else { a.v = 0; a.ry += giro(-a.ry) * Math.min(1, dt * 6); } if (c.t > 1) atrio.chiudiOra(); if (c.t > 1.8 && !c.via) { c.via = true; const p = atrio.passeggero, tot = mondo.case[c.casa][5]; dissolvi(() => iniziaCorsa(a, c.casa, Math.max(1, Math.floor(tot * c.piano / 100)), p)); } return; }
  if (c.fase === 'sale') { const D = 1.6 + Math.abs(c.a - c.da) * .22, u = liscia(c.t / D), n = Math.round(c.da + (c.a - c.da) * u); if (cabina.n !== n) { cabina.n = n; suono.tic(); } cabina.scrivi(n ? String(n) : 'T'); cabina.scorri((c.a - c.da) * u); if (c.t > .6 && !c.oh && c.pers) { c.oh = true; suono.sorpresa(); pop('Oh!', V(CABINA.x + .45, .9, 0)); } if (c.t >= D) { suono.ding(); c.t = 0; if (c.uffici) { c.fase = 'sosta'; fumetto(`Piano ${c.a}: segui chi esce per entrare negli uffici. Se resti dentro, sali fino al solaio`, 5); } else { c.fase = 'cima'; cabina.scrivi('↑'); } } return; }
  if (c.fase === 'sosta') { if (c.pers) { const r = c.pers.root, u = lim((c.t - .5) / 1.2, 0, 1); r.position.set(.48 + .5 * u, 0, -.2 + 1.7 * u); r.rotation.y = .3; if (u > 0) c.pers.passeggia(dt, 1); if (u >= 1) { r.visible = false; c.pers = null; } } if ((f > .3 || c.dietro) && c.t > .7 && !c.via) { if (!c.dietro && G.posti === 2) G.net.manda({ t: 'insieme', id: 'i', d: a.dove, n: 0 }); a.ry = .9; a.v = 4; c.via = true; dissolvi(() => { a.corsa = null; a.dove = 301 + c.casa; ufficio.entra(); a.p.copy(ufficio.ingresso); a.ry = Math.PI / 2; camPos = null; dopo(.9, () => { suono.sorpresa(); pop('Oh!', V(ufficio.C.x, 1, -1.2)); }); fumetto('Sono tutti al computer! Fruga in giro, poi esci o riprendi l\'ascensore', 5); }); } else if (c.t > 5 && !c.via) { c.fase = 'sale'; c.uffici = false; c.da = c.a; c.a = c.tot; c.t = 0; } return; }
  if (c.fase === 'cima') { if (c.t > .8 && !c.via) { c.via = true; dissolvi(() => { c.fase = 'rampa'; c.t = 0; a.p.set(RAMPA.x - 2.9 - (a.lato ? .8 : 0), 0, 0); a.ry = Math.PI / 2; if (c.pers) c.pers.root.visible = false; fumetto('Ultima rampa di scale e sei nel solaio'); }); } return; }
  a.p.x += 2.3 * dt; a.v = 3; a.anim = 0; a.p.y = lim((a.p.x - RAMPA.x + 1.95) / .3 * .2, 0, 2.4); if (Math.floor(c.t * 4) !== c.s) { c.s = Math.floor(c.t * 4); suono.arrampica(); } if (a.p.x > RAMPA.x + 2.3) { a.v = 0; a.p.x = RAMPA.x + 2.3; if (c.fase === 'rampa') { c.fase = 'fine'; const k = c.casa; arrivaInSoffitta(k, () => { a.corsa = null; }); } }
}
function prendiMetro(b) {
  const a = G.me; if (Math.hypot(b.posto.x - a.p.x, b.posto.z - a.p.z) > PORTATA) { fumetto('Avvicinati alla scala della metropolitana'); return; } const l = mondo.metro, d = l[(b.i + 1) % l.length]; conMe(b); a.meta = b; a.occupato = G.t + 1.4; suono.metro();
  if (stazione) { dopo(.35, () => dissolvi(() => { a.meta = null; a.anim = 0; a.occupato = 0; a.fuori = b.posto.clone(); inStazione(a, b.i, true); })); return; }
  dopo(.6, () => dissolvi(() => { a.meta = null; a.p.copy(d.posto).setZ(d.posto.z + .3); a.ry = 0; camY = Math.PI * .62; camFermo = 1.5; camPos = null; a.anc.copy(a.p); a.fermo = -1.5; fumetto('Fermata ' + d.nome, 3); }));
}
function inStazione(a, i, scala) { a.dove = 401 + i; stazione.entra(i, nomiMetro()); a.fuori = mondo.metro[i].posto.clone(); a.v = 0; camPos = null; a.salto = null; if (scala) { a.p.copy(stazione.cima); a.ry = Math.PI / 2; a.guida = { a: stazione.su.posto, v: 3.2 }; fumetto('Salta i tornelli e aspetta il treno: sali quando si aprono le porte', 5); } }
function cambiaTreno(a, n) { // dalla banchina al treno e viceversa, solo a porte aperte
  if (a.passa) return; a.passa = true; a.meta = null; const su = a.dove < 501, i = su ? a.dove - 401 : n ? n - 401 : fermata(a.dove - 501, G.sec), k = su && n ? n - 501 : trenoIn(i, G.sec), dx = seguo ? .95 : 0; conMe({ id: 'w' + (su ? a.p.x > stazione.C.x + 2 ? 1 : 0 : 9) }, su ? 501 + k : 401 + i); dissolvi(() => { a.passa = false; a.v = 0; camPos = null; if (su) { a.dove = 501 + k; a.p.copy(carrozza.ingresso).setX(carrozza.ingresso.x + dx); a.ry = 0; fumetto('In carrozza! Guarda il cartello e scendi alla fermata che preferisci', 5); } else { const x = stazione.porte[0].posto; inStazione(a, i); a.p.copy(x).setZ(-1.5).setX(x.x + dx); a.ry = 0; fumetto('Fermata ' + mondo.metro[i].nome + ': la scala per uscire è a sinistra', 4); } });
}
function risali(a) { const i = a.dove - 401, lato = a.lato; a.meta = null; a.guida = { a: stazione.cima, v: 3.2, fine: () => dissolvi(() => { const d = mondo.metro[i]; a.guida = null; a.dove = 0; a.p.copy(d.posto).setZ(d.posto.z + .3).setX(d.posto.x + lato); G.abbOk = false; a.ry = 0; camY = Math.PI * .62; camFermo = 1.5; camPos = null; a.anc.copy(a.p); a.fermo = -1.5; fumetto('Sei in superficie: ' + d.nome, 3); }) }; }
function sottoterra(a, dt) { // camminate obbligate e salti dei tornelli; vero se il procione non è libero di muoversi
  if (a.passa) { a.v = 0; return true; } const q = a.guida; if (q) { const dx = q.a.x - a.p.x, dz = q.a.z - a.p.z, l = Math.hypot(dx, dz), k = Math.min(l, q.v * dt); if (l > .02) { a.p.x += dx / l * k; a.p.z += dz / l * k; a.ry += giro(Math.atan2(dx, dz) - a.ry) * Math.min(1, dt * 12); a.v = q.v; } else { a.v = 0; if (!q.fatto) { q.fatto = true; if (q.fine) q.fine(); else a.guida = null; } } a.p.y = stazione.quota(a.p); if (l > .02 && a.p.y > .05 && Math.floor(G.t * 4) !== a.tic) { a.tic = Math.floor(G.t * 4); suono.arrampica(); } return true; }
  const s = a.salto; if (s) { s.t += dt; const u = lim(s.t / .62, 0, 1); a.p.x = s.da + (s.a - s.da) * u; a.p.y = 4 * 1.15 * u * (1 - u); a.v = 6; a.ry = s.a > s.da ? Math.PI / 2 : -Math.PI / 2; if (u >= 1) { a.salto = null; a.p.y = 0; if (s.a > s.da) { pop('Ehi, il biglietto!', V(stazione.C.x - 3.1, .9, 2.6)); suono.fischio(); } } return true; }
  if (a.dove < 501 && a.v > .6) { const x = a.p.x - stazione.C.x + 3, vx = Math.sin(a.ry); if (Math.abs(x) < 1.0 && x * vx < 0 && Math.abs(vx) > .35) { a.salto = { t: 0, da: a.p.x, a: stazione.C.x - 3 - Math.sign(x) * 1.15 }; suono.salto(); return true; } }
  if (aperte(G.sec) && interno(a.dove).m.davanti(a.p) && Math.cos(a.ry) < -.3 && a.v > .5) { cambiaTreno(a); return true; } return false;
}
function dentro(a, dt, f, mx, my) { // si cammina nelle stanze, dove le guardie non arrivano
  const st = interno(a.dove).m; a.fermo = 0; avviso(''); camY = 0; if (a.dove > 400 && sottoterra(a, dt)) return;
  if (a.coccole > G.t) avviso('Coccole! Ancora ' + Math.ceil(a.coccole - G.t)); if (a.dove > 100 && a.dove < 201 && !a.fine) { a.daQuando += dt; const r = TAVOLA_SEC - a.daQuando; avviso('In casa ancora ' + Math.max(0, Math.ceil(r))); if (r <= 0 && !(a.occupato > G.t)) { a.fine = true; usaDentro(sala.uscita || sala.bersagli.find(q => q.tipo === 'u')); fumetto('I 10 secondi in casa sono finiti: fuori!'); } }
  if (a.occupato > G.t && a.meta) { const b = a.meta, k = Math.min(1, dt * 9); a.p.x += (b.posto.x - a.p.x) * k; a.p.z += (b.posto.z - a.p.z) * k; a.ry += giro(Math.atan2(-b.n.x, -b.n.z) - a.ry) * k; a.v = 0; }
  else { if (f) { a.meta = null; if (a.anim) a.anim = 0; a.ry += giro(Math.atan2(mx, my) - a.ry) * Math.min(1, dt * 12); a.v += (3.6 * f - a.v) * Math.min(1, dt * 9); } else { a.v *= Math.exp(-dt * 11); if (a.v < .05) a.v = 0; } a.p.x += Math.sin(a.ry) * a.v * dt; a.p.z += Math.cos(a.ry) * a.v * dt; st.spingi(a.p); } a.p.y = 0;
}
const qui = () => { const a = G.me; return !a?.dove ? mondo.bersagli : a.corsa ? [] : interno(a.dove).m.bersagli; }, libero = b => !(G.vuoti[b.tipo === 's' && G.me.dove ? numeroS(casaS(G.me.dove), b.k) : b.tipo === 'i' ? numeroI(G.me.dove, b.k) : b.id] > G.t);

function preso(ev) {
  punteggio(ev.tot); suono.fallimento(); G.abb = 0; G.abbOk = false; if (!ev.chi.includes(G.io) && G.me) { const a = G.me; if (a.anim === AN.ABBRACCIO) a.anim = 0; a.fermo = Math.min(a.fermo, -1.5); a.anc.copy(a.p); avviso(''); fumetto('Il tuo amico è in gabbia: tu sei libero, continua!', 2.5); } // chi non è stato preso resta libero e ha un attimo per allontanarsi
  ev.chi.forEach(i => {
    const a = G.att[i], c = gabbie[i]; if (!a) return; if (i === G.io && padB.usato) for (const g of diviso ? [parent.hub.pad(lato2)] : navigator.getGamepads?.() || []) g?.vibrationActuator?.playEffect?.('dual-rumble', { duration: 350, strongMagnitude: .8, weakMagnitude: .5 }).catch(() => { }); a.gabbia = PRIGIONE; a.fermo = 0; a.v = 0; a.meta = null; if (i === G.io) a.anim = AN.GABBIA;
    c.visible = true; const g = guardiani[i]; g.cattura = 1.2; let suonato = false; const x0 = a.p.x, z0 = a.p.z;
    anima(.75, t => { const u = lim(t / .38, 0, 1); let y = 5 * (1 - u * u); if (t > .38) { y = Math.abs(Math.sin((t - .38) / .37 * Math.PI)) * .22 * (1 - (t - .38) / .37); if (!suonato) { suonato = true; suono.gabbia(); } } c.position.set(i === G.io ? a.p.x : x0, y, i === G.io ? a.p.z : z0); c.rotation.set(0, a.ry, 0); });
    dopo(.4, () => pop(ev.persi ? '−' + (ev.persi / ev.chi.length || 2) : '0', a.p, true));
    dopo(PRIGIONE, () => { // il procione scappa: la gabbia vola via
      if (G.att[i] !== a) return; a.gabbia = 0; suono.libero(); if (i === G.io) { a.anim = 0; a.fermo = -1; a.anc.copy(a.p); }
      const p0 = c.position.clone(); anima(.9, (t, u) => { c.position.set(p0.x - Math.sin(a.ry) * u * 2.2, Math.sin(u * Math.PI) * 2.4 + u * -.3, p0.z - Math.cos(a.ry) * u * 2.2); c.rotation.x = -u * 3.2; c.scale.setScalar(1 - u * u * .9); if (u >= 1) { c.visible = false; c.scale.setScalar(1); c.rotation.set(0, 0, 0); } });
    });
  });
}
function finale(vinto) {
  G.corre = false; agenda = []; animaz = []; pulisci(); mostra('fine'); vinto ? suono.vittoria() : suono.fallimento(); const due = G.posti === 2 && G.att.length === 2;
  const passa = G.fase === 'passaggio'; $('ancora').disabled = false; $('ancora').textContent = passa ? PASSA[G.livello][0] : vinto ? 'Gioca ancora' : 'Riprova'; if (conTasti) $('ancora').focus(); if (passa) { const l = G.livello + 1; setTimeout(() => { if (G.fase === 'passaggio') prepara(l); }, 2600); }
  $('tfine').textContent = passa ? `Livello ${G.livello} superato!` : 'Vittoria!'; $('frase').textContent = passa ? PASSA[G.livello][1] : due ? 'Bravissimi! Paese, città, metropoli e Verona ripuliti: la pancia è piena.' : 'Bravissimo! Paese, città, metropoli e Verona ripuliti: la pancia è piena.';
  if (stazione) stazione.g.visible = carrozza.g.visible = false; G.att.forEach((a, i) => { a.guida = a.salto = null; a.passa = false; a.gabbia = 0; a.v = 0; a.meta = null; a.casa = a.salita = a.riposo = null; a.inSala = false; a.dove = 0; a.arr = null; a.m.tosse = a.m.paura = 0; a.m.root.visible = true; a.p.set(due ? (i ? .5 : -.5) : 0, 0, 2.2); a.m.mezzo = .47; a.ry = due ? (i ? -Math.PI / 2 : Math.PI / 2) : .25; a.anim = due ? AN.CINQUE : AN.CAPRIOLA; a.m.manoAlta = i ? 1 : -1; a.m.anim = -1; });
  if (!vinto) { // a mani vuote: braccia allargate; in due si guardano
    $('tfine').textContent = 'Tempo scaduto!'; $('frase').textContent = `${G.punti} punti su ${meta(G.posti)}: ` + (due ? 'questa volta non ce l\'avete fatta. Riprovate!' : 'questa volta non ce l\'hai fatta. Riprova!');
    G.att.forEach((a, i) => { a.p.x = due ? (i ? .68 : -.68) : 0; a.ry = due ? (i ? -.8 : .8) : .12; a.anim = AN.RESA; a.m.verso = due ? (i ? -1 : 1) : 0; }); G.tFine = 0; camPos = null; return;
  }
  // nel "batti cinque" le due zampe alte devono stare dallo stesso lato, quello verso la telecamera
  cori.visible = true; pz.forEach(q => { q.p.set((Math.random() - .5) * 5, 3 + Math.random() * 5, 2 + (Math.random() - .5) * 4); q.v.set((Math.random() - .5) * .8, -.9 - Math.random(), (Math.random() - .5) * .8); });
  if (due) { G.att.forEach((a, i) => { a.anim = AN.CAPRIOLA; a.p.x = i ? .95 : -.95; }); dopo(1.15, () => anima(.35, (t, u) => { if (schermo === 'fine') G.att.forEach((a, i) => { a.p.x = (i ? 1 : -1) * (.95 - .45 * u); }); })); dopo(1.5, () => { if (schermo === 'fine') G.att.forEach(a => { a.anim = AN.CINQUE; }); }); // prima una capriola, poi il dieci
    const batti = () => { if (schermo !== 'fine') return; suono.schiocco(); dopo(2.3, batti); }; dopo(1.98, batti); }
  G.tFine = 0; camPos = null;
}

// ---------- comandi
const mossa = { x: 0, y: 0 }, dita = new Map(), tasti = {}; let zoom = 1, pizzico = null; const zooma = v => { zoom = lim(v, .45, 2.3); camFermo = Math.max(camFermo, .4); }; let camY = 0, camP = .3, camPos = null, camFermo = 0, ultTap = { t: -1e9, x: 0, y: 0 };
// Edge su Xbox parte col puntatore: finché resta così, gli spostamenti del puntatore valgono come leva e A come azione
function pieno() { // schermo intero: il browser lo concede solo in risposta a un tasto o a un clic
  if (diviso) { parent.hub.pieno(); return; } if (document.fullscreenElement) return; try { document.documentElement.requestFullscreen?.({ navigationUI: 'hide' })?.catch?.(() => { }); } catch { }
}
if (xbox) for (const n of ['click', 'keydown']) addEventListener(n, e => { if (e.isTrusted && !['Escape', 'Backspace', 'BrowserBack'].includes(e.key)) pieno(); }, true);
const punta = { attivo: xbox, x: 0, y: 0, t: -1e9, px: null, py: null };
if (xbox) addEventListener('pointermove', e => { if (!e.isTrusted || e.pointerType !== 'mouse') return; const fermo = !!document.pointerLockElement, dx = fermo ? e.movementX : e.screenX - (punta.px ?? e.screenX), dy = fermo ? e.movementY : e.screenY - (punta.py ?? e.screenY), l = Math.hypot(dx, dy), ora = performance.now(); punta.px = e.screenX; punta.py = e.screenY; if (l < 1 || ora - (padB.tu ?? -1e9) < 1500) return; punta.attivo = true; const k = ora - punta.t < 200 ? .45 : 1; punta.x += (dx / l - punta.x) * k; punta.y += (dy / l - punta.y) * k; punta.t = ora; }, true);
const puntata = q => punta.attivo && !schermo && performance.now() - punta.t < 160 ? punta[q] : 0;
function guidaComandi() { // dice come passare ai comandi di gioco, finché non arriva una leva vera
  let b = $('comandi'); if (!b) { b = document.createElement('p'); b.id = 'comandi'; b.innerHTML = inglese ? '<b>To use the controller:</b> hold the <b>Menu ☰</b> button and choose the first item, <b>Use game controls</b>.' : '<b>Per usare il controller:</b> tieni premuto il tasto <b>Menu ☰</b> e scegli la prima voce, <b>Usa i controlli di gioco</b> (o simile).'; document.body.append(b); }
  const si = punta.attivo && (!!schermo || (G.corre && G.t < (G.finoGuida ||= G.t + 12))); if (b.hidden === si) b.hidden = !si; if (!G.corre) G.finoGuida = 0; if (document.pointerLockElement && (schermo || !punta.attivo)) document.exitPointerLock();
}
canvas.addEventListener('pointerdown', e => { if (!G.corre || G.pausa) return; if (xbox && e.pointerType === 'mouse') { if (performance.now() - (padB.tA ?? -1e9) > 400) azione(); if (punta.attivo && !document.pointerLockElement) try { canvas.requestPointerLock()?.catch?.(() => { }); } catch { } return; } try { canvas.setPointerCapture(e.pointerId); } catch { } const mouse = e.pointerType === 'mouse'; const occ = [...dita.values()].some(d => d.ruolo === 'leva'); dita.set(e.pointerId, { x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, t: performance.now(), ruolo: mouse || occ || e.clientX > innerWidth * .62 ? 'vista' : 'leva', mosso: 0 });
  // due dita appoggiate senza che la leva sia già in uso: può essere un pizzico
  if (!mouse && dita.size === 2) { const [a, b] = [...dita.values()]; if (!(a.ruolo === 'leva' && a.mosso >= 9)) { pizzico = { a, b, d: Math.hypot(a.x - b.x, a.y - b.y), z: zoom, certo: false }; for (const q of [a, b]) { q.x0 = q.x; q.y0 = q.y; q.mosso = 0; } ultTap.t = -1e9; } }
});
canvas.addEventListener('wheel', e => { e.preventDefault(); if (G.corre && !G.pausa) zooma(zoom * Math.exp(e.deltaY * (e.ctrlKey ? .01 : .0012))); }, { passive: false });
canvas.addEventListener('pointermove', e => {
  const d = dita.get(e.pointerId); if (!d) return; const dx = e.clientX - d.x, dy = e.clientY - d.y; d.x = e.clientX; d.y = e.clientY; d.mosso = Math.max(d.mosso, Math.hypot(d.x - d.x0, d.y - d.y0));
  if (pizzico && (d === pizzico.a || d === pizzico.b)) {
    const { a, b } = pizzico;
    if (!pizzico.certo) {
      const verso = (a.x - a.x0) * (b.x - b.x0) + (a.y - a.y0) * (b.y - b.y0);
      if (Math.min(a.mosso, b.mosso) > 5) { if (verso < 0) pizzico.certo = true; else pizzico = null; } else if (Math.max(a.mosso, b.mosso) > 34) pizzico = null; else return;
    }
    if (pizzico) { a.mosso = b.mosso = 99; zooma(pizzico.z * pizzico.d / Math.max(30, Math.hypot(a.x - b.x, a.y - b.y))); return; }
  }
  if (d.mosso < 9 || d.ruolo === 'zoom') return;
  if (d.ruolo === 'vista') { camY -= dx * .0065; camP = lim(camP + dy * .004, .08, .95); camFermo = 1.5; }
  else { const L = $('leva'); let lx = d.x - d.x0, ly = d.y - d.y0; const l = Math.hypot(lx, ly), R = 52; if (l > R) { if (l > R * 1.7) { d.x0 += lx * (1 - R * 1.7 / l); d.y0 += ly * (1 - R * 1.7 / l); } lx *= R / l; ly *= R / l; } mossa.x = lx / R; mossa.y = ly / R; L.hidden = false; L.style.left = d.x0 + 'px'; L.style.top = d.y0 + 'px'; L.firstChild.style.transform = `translate(${lx}px,${ly}px)`; }
});
const su = e => {
  const d = dita.get(e.pointerId); if (!d) return; dita.delete(e.pointerId); if (pizzico && (d === pizzico.a || d === pizzico.b)) { if (pizzico.certo) pizzico.a.ruolo = pizzico.b.ruolo = 'zoom'; pizzico = null; } if (d.ruolo === 'leva') { mossa.x = mossa.y = 0; $('leva').hidden = true; }
  if (e.type === 'pointerup' && d.mosso < 14 && performance.now() - d.t < 320) { const o = performance.now(); if (o - ultTap.t < 420 && Math.hypot(e.clientX - ultTap.x, e.clientY - ultTap.y) < 60) { ultTap.t = -1e9; doppio(e.clientX, e.clientY); } else ultTap = { t: o, x: e.clientX, y: e.clientY }; }
};
canvas.addEventListener('pointerup', su); canvas.addEventListener('pointercancel', su);
for (const n of ['gesturestart', 'dblclick', 'contextmenu']) document.addEventListener(n, e => e.preventDefault());
// telecomandi e tastiere: alcuni non danno "code", quindi si ricava dal tasto
const cod = e => e.code && e.code !== 'Unidentified' ? (e.code === 'NumpadEnter' ? 'Enter' : e.code) : ({ 13: 'Enter', 23: 'Enter', 32: 'Space', 27: 'Escape', 37: 'ArrowLeft', 38: 'ArrowUp', 39: 'ArrowRight', 40: 'ArrowDown' }[e.keyCode] || (e.key === ' ' ? 'Space' : e.key?.length === 1 ? 'Key' + e.key.toUpperCase() : e.key));
const azione = () => { const v = vicino(); v ? usa(v) : fumetto('Avvicinati a una porta, una finestra, un bidone o ' + (mondo === paese ? 'un fungo' : 'del cibo')); };
const comandi = () => { const s = $(schermo); return s ? [...s.querySelectorAll('button,a.btn,input')].filter(q => !q.disabled && q.offsetParent && !q.readOnly) : []; };
function primoFuoco() { if (!schermo) { document.activeElement?.blur?.(); return; } const l = comandi(); (l.find(q => ['pronto', 'contD', 'contS', 'solo', 'riprendi'].includes(q.id)) || l[0])?.focus(); }
function naviga(c) { // sposta la scelta nella direzione della freccia
  const l = comandi(), ora = document.activeElement; if (schermo === 'guida' && /Up|Down/.test(c)) { $('regole').scrollTop += c === 'ArrowUp' ? -110 : 110; l[0]?.focus(); return; } if (!l.includes(ora)) return primoFuoco();
  const r = ora.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2, oriz = /Left|Right/.test(c), v = /Right|Down/.test(c) ? 1 : -1; let m = null, q = 1e9; for (const e of l) { if (e === ora) continue; const s = e.getBoundingClientRect(), dx = s.x + s.width / 2 - x, dy = s.y + s.height / 2 - y, a = (oriz ? dx : dy) * v, p = Math.abs(oriz ? dy : dx); if (a < 6) continue; const d = a + p * 2.2; if (d < q) { q = d; m = e; } } if (m) { m.focus(); m.scrollIntoView({ block: 'nearest' }); suono.tocco(); }
}
window.tastoIndietro = () => { // tasto Indietro del telecomando: vero = se ne è occupato il gioco
  if (G.pausa) { $('riprendi').click(); return true; } if (G.fase === 'corsa' && G.me) { pausa(); return true; } if (['guida', 'due', 'nosrv'].includes(schermo)) { mostra('menu'); return true; } if (['sala', 'scelta', 'fine'].includes(schermo)) { lascia(); return true; } return false;
};
window.tastoPausa = () => { if (G.pausa) $('riprendi').click(); else pausa(); };
addEventListener('keydown', e => {
  const c = cod(e), fr = /^Arrow/.test(c); if (fr || c === 'Enter') conTasti = conTasti || fr;
  if (schermo) { if (fr && !(e.target === $('codice') && /Left|Right/.test(c))) { e.preventDefault(); naviga(c); return; } if (c === 'Enter' && !comandi().includes(document.activeElement) && schermo !== 'due') { e.preventDefault(); primoFuoco(); return; } }
  if ((c === 'Escape' || c === 'KeyP') && !e.repeat && G.fase === 'corsa' && schermo !== 'due') { window.tastoPausa(); return; } if (G.pausa || schermo) return; if (fr || c === 'Space' || c === 'Enter') e.preventDefault(); tasti[c] = true; if (G.corre && ['Space', 'KeyE', 'Enter'].includes(c) && !e.repeat) azione();
}); addEventListener('keyup', e => tasti[cod(e)] = false);
// gamepad: leva sinistra per correre, destra per guardare, A per agire, Start per la pausa
const padB = {}, pad = { x: 0, y: 0 }; if (xbox) {
  // il browser della console può trasformare A in un clic e B in "pagina precedente": qui contano una volta sola, e B non fa uscire dal gioco
  addEventListener('click', e => { if (e.isTrusted && e.detail > 0 && performance.now() - (padB.tA || -1e9) < 400) { e.stopPropagation(); e.preventDefault(); } }, true);
  if (!diviso) history.pushState(1, ''); if (!diviso) addEventListener('popstate', () => { const fatto = performance.now() - (padB.tZ || -1e9) < 600 ? padB.ok : window.tastoIndietro(); if (fatto) history.pushState(1, ''); else history.back(); });
} function leggiPad(dt) {
  if (xbox) guidaComandi();
  const tutti = diviso ? [] : [...(navigator.getGamepads?.() || [])].filter(q => q?.connected && q.axes.length > 1), g = diviso ? parent.hub.pad(lato2) : tutti[0]; if (!diviso && !tv && $('stessa').hidden && (xbox || tutti.length > 1)) $('stessa').hidden = false; pad.x = pad.y = 0; if (!g) return; const z = v => Math.abs(v) < .22 ? 0 : v, ax = z(g.axes[0]), ay = z(g.axes[1]), B = i => !!g.buttons[i]?.pressed, su = { ArrowUp: B(12) || ay < -.6, ArrowDown: B(13) || ay > .6, ArrowLeft: B(14) || ax < -.6, ArrowRight: B(15) || ax > .6, A: B(0) || B(2), S: B(9) || B(3), Z: B(1) };
  if (ax || ay || Object.values(su).some(Boolean)) { conTasti = padB.usato = true; padB.tu = performance.now(); if (ax || ay || B(12) || B(13) || B(14) || B(15)) punta.attivo = false; } for (const k in su) { const nuovo = su[k] && !padB[k]; padB[k] = su[k]; if (!nuovo) continue; sblocca(); if (k === 'A') { padB.tA = performance.now(); if (xbox) pieno(); }
    if (k !== 'Z' && $('lancio')) { $('lancio').click(); continue; } if (k === 'S') { if (G.fase === 'corsa') window.tastoPausa(); } else if (k === 'Z') { padB.ok = window.tastoIndietro(); padB.tZ = performance.now(); } else if (schermo) k === 'A' ? document.activeElement?.click?.() : naviga(k); else if (k === 'A' && G.corre && !G.pausa) azione(); }
  if (!schermo) { pad.x = ax || (B(15) ? 1 : 0) - (B(14) ? 1 : 0); pad.y = ay || (B(13) ? 1 : 0) - (B(12) ? 1 : 0); const cx = z(g.axes[2] || 0), cy = z(g.axes[3] || 0); if (cx || cy) { camY -= cx * dt * 2.6; camP = lim(camP + cy * dt * 1.4, .08, .95); camFermo = 1.2; } }
} addEventListener('blur', () => { for (const k in tasti) tasti[k] = false; });
const dist = b => b.R ? Math.max(0, Math.hypot(b.c.x - G.me.p.x, b.c.z - G.me.p.z) - b.R) : Math.hypot(b.posto.x - G.me.p.x, b.posto.z - G.me.p.z);
function vicino() { let m = null, q = PORTATA; for (const b of qui()) { const d = dist(b) + (b.tipo === 'a' || b.tipo === 't' ? 1.2 : 0); if (d < q && libero(b)) { q = d; m = b; } } return m; }
const raggio = new T.Raycaster(), tmp = V(), scatola = new T.Box3();
function doppio(x, y) {
  raggio.setFromCamera(new T.Vector2(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2), cam); let m = null, q = 60;
  for (const b of qui()) if (raggio.ray.intersectBox(b.box, tmp) || (b.box2 && raggio.ray.intersectBox(b.box2, tmp))) { const d = tmp.distanceTo(cam.position); if (d < q) { q = d; m = b; } }
  if (m && !G.me.dove && m.tipo !== 't') for (const c of mondo.muri) { scatola.min.set(c.x0 + .4, 0, c.z0 + .4); scatola.max.set(c.x1 - .4, c.h - 1.5, c.z1 - .4); if (raggio.ray.intersectBox(scatola, tmp) && tmp.distanceTo(cam.position) < q - .3) { m = null; break; } }
  if (!m) { // tocco impreciso: si prende il posto raggiungibile più vicino al dito
    let s = 95; for (const b of qui()) { if (dist(b) > PORTATA) continue; tmp.copy(b.c).project(cam); if (tmp.z > 1) continue; const d = Math.hypot((tmp.x + 1) / 2 * innerWidth - x, (1 - tmp.y) / 2 * innerHeight - y); if (d < s) { s = d; m = b; } }
  }
  if (m) usa(m);
}

// ---------- aggiornamento
let tInvio = 0, ultBip = 0;
function mioPasso(dt) {
  const a = G.me; let mx = mossa.x || pad.x || puntata('x'), my = mossa.y || pad.y || puntata('y'); if (tasti.KeyA || tasti.ArrowLeft) mx = -1; if (tasti.KeyD || tasti.ArrowRight) mx = 1; if (tasti.KeyW || tasti.ArrowUp) my = -1; if (tasti.KeyS || tasti.ArrowDown) my = 1;
  let f = Math.min(1, Math.hypot(mx, my)); if (f < .18) f = 0; const altro = G.att[1 - G.io], altroOk = altro && altro.arr && !altro.casa && !altro.dove && altro.arr.y < .5 && altro.anim !== AN.ALBERO && G.g[1 - G.io]?.dentro && altro.gabbia <= 0;
  if (a.gabbia > 0) { if (inStrada(a)) { const z = VIE[mondo.corsia(a.p)]; a.p.z = z + (a.p.z > z ? 5.4 : -5.4); a.strada = a.scappa = null; } a.gabbia = Math.max(.01, a.gabbia - dt); avviso('In gabbia: scappi tra ' + Math.ceil(a.gabbia)); a.v = 0; a.anim = AN.GABBIA; a.ry += giro(camY - a.ry) * Math.min(1, dt * 2.5); $('rosso').style.opacity = 0; anello.visible = false; return; }
  if (a.casa) return;
  if (!a.dove && a.coccole > G.t && a.gabbia <= 0) { a.v = 0; a.fermo = 0; a.ry += giro(a.verso - a.ry) * Math.min(1, dt * 8); avviso('Coccole! Ancora ' + Math.ceil(a.coccole - G.t)); return; } // tra le braccia di un bambino: la guardia aspetta
  if (a.insegue) return raggiungi(a, dt);
  if (a.dove && altro?.arr && altro.dove === a.dove && !a.corsa && !a.guida && !a.salto) { const dx = a.p.x - altro.p.x, dz = a.p.z - altro.p.z, l = Math.hypot(dx, dz); if (l < .6) { const s = l > .02 ? dx / l : G.io ? 1 : -1; a.p.x += s * (.6 - l) * Math.min(1, dt * 6); a.p.z += (l > .02 ? dz / l : 0) * (.6 - l) * Math.min(1, dt * 6); } }
  if (a.salita) { a.fermo = 0; segui(a, dt); return; }
  if (a.attesa) { a.fermo = 0; return; }
  if (a.riposo) return riposa(a, dt, f);
  if (a.corsa) return inAscensore(a, dt, f);
  if (a.dove) return dentro(a, dt, f, mx, my);
  // abbraccio automatico
  const dd = altroOk ? Math.hypot(altro.p.x - a.p.x, altro.p.z - a.p.z) : 99; if (altroOk && dd > 2.7) G.abbOk = true; /* uscendo insieme da una porta non ci si abbraccia subito */
  if (G.abb <= 0 && G.abbOk && dd < 1.7 && !(a.occupato > G.t) && !inStrada(a) && !inStrada(altro)) { G.abb = .001; suono.abbraccio(); a.meta = null; }
  if (G.abb > 0 && (inStrada(a) || inStrada(altro))) { G.abb = 0; G.abbOk = false; a.anim = 0; a.fermo = 0; }
  if (G.abb > 0) {
    G.abb += dt; const ang = Math.atan2(altro.p.x - a.p.x, altro.p.z - a.p.z); a.ry += giro(ang - a.ry) * Math.min(1, dt * 10); a.anim = AN.ABBRACCIO; a.v = 0; const spo = (dd - .5) * .5 * Math.min(1, dt * 8); if (altroOk) { a.p.x += Math.sin(ang) * spo; a.p.z += Math.cos(ang) * spo; } mondo.spingi(a.p);
    const resta = G.fmax - G.abb; avviso(resta < 1.6 ? 'Staccatevi, arriva il guardiano!' : 'Abbraccio!', resta < 1.6); a.fermo = G.abb;
    if (G.abb >= G.fmax) { G.abb = 0; G.abbOk = false; a.fermo = 0; a.anim = 0; G.net.manda({ t: 'preso', abbraccio: true }); return; }
    if (dd > 2.2 || (f > .3 && G.abb > .7)) { G.abb = 0; G.abbOk = false; a.anim = 0; a.fermo = 0; a.anc.copy(a.p); }
    return;
  }
  if (a.scappa) return finisciDiCorsa(a, dt);
  if (a.occupato > G.t && a.meta) { // davanti a finestra o bidone
    const b = a.meta, k = Math.min(1, dt * 9); a.p.x += (b.posto.x - a.p.x) * k; a.p.z += (b.posto.z - a.p.z) * k; a.ry += giro(Math.atan2(-b.n.x, -b.n.z) - a.ry) * k; a.v = 0; if (b.tipo !== 'm') camY += giro(Math.atan2(b.n.x, b.n.z) - camY) * Math.min(1, dt * 5);
  } else if (f) {
    a.meta = null; if (a.anim) a.anim = 0; const an = Math.atan2(mx, my) + camY, dd2 = giro(an - a.ry); a.ry += dd2 * Math.min(1, dt * 11); a.v += (VEL * Math.max(.4, (G.meteo === 'temporale' ? LENTEZZA : 1) * (a.m.tosse > 0 ? LENTEZZA : 1)) * f - a.v) * Math.min(1, dt * 8);
    const vx = Math.sin(a.ry) * a.v * dt, vz = Math.cos(a.ry) * a.v * dt; a.p.x += vx; a.p.z += vz; mondo.spingi(a.p); if (camFermo <= 0) camY += giro(a.ry + Math.PI - camY) * dt * 1.25 * Math.max(0, -Math.cos(giro(a.ry - camY)) * .8 + .35);
  } else { a.v *= Math.exp(-dt * 10); if (a.v < .05) a.v = 0; a.p.x += Math.sin(a.ry) * a.v * dt; a.p.z += Math.cos(a.ry) * a.v * dt; mondo.spingi(a.p); }
  if (mondo.zona) allaStrada(a); // fermo in un punto
  if (Math.hypot(a.p.x - a.anc.x, a.p.z - a.anc.z) > .9) { a.anc.copy(a.p); a.fermo = Math.min(a.fermo, 0); } a.fermo += dt; if (alSemaforo(a)) a.fermo = Math.min(a.fermo, 0);
  if (a.fermo > 1) { avviso(a.fermo > 1.7 ? 'Muoviti!' : '', true); const n = Math.floor(a.fermo * 3); if (n !== ultBip) { ultBip = n; suono.avviso(); } } else avviso('');
  if (a.fermo >= G.fmax) { a.fermo = -2; avviso(''); G.net.manda({ t: 'preso' }); }
}
const inVista = (x, z, p) => { for (let i = 1; i < 16; i++) { const u = i / 16, X = x + (p.x - x) * u, Z = z + (p.z - z) * u; if (mondo.muri.some(c => X > c.x0 && X < c.x1 && Z > c.z0 && Z < c.z1)) return false; } return true; };
function guardiano(g, a, dt) { // insegue il suo procione: gira al largo se corre, scatta se si ferma
  // sul bagnato e sulla neve ogni tanto finisce a gambe all'aria
  if (g.giu > 0) { g.giu -= dt; const s = Math.max(0, g.giu - .9) * 3.5; g.p.x += Math.sin(g.ry) * s * dt; g.p.z += Math.cos(g.ry) * s * dt; mondo.spingi(g.p, .4); g.v = 0; return; }
  if (G.meteo !== 'sole' && !(a.gabbia > 0) && g.v > 1.5) { g.passi = (g.passi ?? 1) - dt * (a.fermo > .7 ? 2.6 : 1); if (g.passi <= 0) { g.passi = 2.5 + Math.random() * 3; g.giu = 1.5; if (!G.me.inSala && g.p.distanceTo(G.me.p) < 22) suono.scivola(); return; } }
  const ap = a.dove && a.fuori ? a.fuori : a.p, dx = ap.x - g.p.x, dz = ap.z - g.p.z, d = Math.hypot(dx, dz), caccia = a.fermo > .7 || a.gabbia > 0, vuole = caccia ? 1.45 : 8; let v = 0;
  const fz = mondo.zona && mondo.zona(ap.x, ap.z); if (mondo.zona && fz >= 0 && mondo.zona(g.p.x, g.p.z) !== fz) g.altrove = (g.altrove || 0) + dt; else if (mondo.murata && d > 9) g.altrove = (g.altrove || 0) + dt * .6; else g.altrove = 0; // dietro l'angolo di un palazzo o in città non attraversa: riappare dalla parte giusta
  if (d > 30 || g.altrove > 2.2) { for (let i = 0; i < 30; i++) { const an = a.ry + Math.PI + (Math.random() - .5) * (mondo.murata ? 6.2 : 2), dg = mondo.zona || mondo.murata ? 8 + Math.random() * 9 : 17, x = ap.x + Math.sin(an) * dg, z = ap.z + Math.cos(an) * dg; if (mondo.libero(x, z, 1) && (mondo.zona ? mondo.zona(x, z) === fz : mondo.murata ? inVista(x, z, ap) : Math.hypot(x, z) < 62)) { g.altrove = 0; g.p.set(x, 0, z); break; } } }
  else if (d > vuole) { v = caccia ? Math.min(9.5, 3 + d * 1.6) : Math.min(5.2, (d - vuole) * 1.2 + 1); g.ry += giro(Math.atan2(dx, dz) + (g.dev || 0) - g.ry) * Math.min(1, dt * 7); const x = g.p.x, z = g.p.z; g.p.x += Math.sin(g.ry) * v * dt; g.p.z += Math.cos(g.ry) * v * dt; mondo.spingi(g.p, .4); const fatto = Math.hypot(g.p.x - x, g.p.z - z); if (fatto < v * dt * .55) g.dev = g.dev || (Math.random() < .5 ? 1.3 : -1.3); else g.dev = (g.dev || 0) * (1 - dt * .8); if (Math.abs(g.dev) < .1) g.dev = 0; }
  else g.ry += giro(Math.atan2(dx, dz) - g.ry) * Math.min(1, dt * 5);
  // non si mette tra la telecamera e il procione
  if (a === G.me && !a.dove && !a.inSala) { const cx = cam.position.x - a.p.x, cz = cam.position.z - a.p.z, l = Math.hypot(cx, cz) || 1, lungo = -(dx * cx + dz * cz) / l, lato = (-dx * cz + dz * cx) / l; if (lungo > .3 && lungo < l + 1.5 && Math.abs(lato) < 1.5) { const k = (lato < 0 ? -1 : 1) * dt * 5; g.p.x += cz / l * k; g.p.z -= cx / l * k; mondo.spingi(g.p, .4); } }
  if (!caccia && d < 2.2 && d > .01) { g.p.x -= dx / d * dt * 5; g.p.z -= dz / d * dt * 5; } g.v = v;
}
const guarda = V(), des = V();
function telecamera(dt) {
  if (schermo === 'fine') { G.tFine += dt; const a = Math.sin(G.tFine * .35) * .5, R = innerWidth < innerHeight ? 4.6 : 3.7; cam.position.set(Math.sin(a) * R, 1.35, 2.2 + Math.cos(a) * R); const l = innerWidth < innerHeight ? 0 : -1.15; cam.position.x += Math.cos(a) * l; cam.position.z -= Math.sin(a) * l; cam.lookAt(Math.cos(a) * l, .55, 2.2 - Math.sin(a) * l); return; }
  if (!G.me) { const t = performance.now() / 1000, vert = innerWidth < innerHeight, sc = schermo === 'scelta'; const l = vert ? 0 : -1.5; cam.position.set(l + Math.sin(t * .15) * .4, 1.15, 4.6 + (vert ? 4.1 : 3.3) - (sc ? .5 : 0)); cam.lookAt(l, vert ? (sc ? .45 : .35) : .65, 4.4); return; }
  if (G.me.inSala) { const v = innerWidth < innerHeight, t = G.me.casa.t; cam.position.set(SALA.x + Math.sin(t * .22) * .35, v ? 1.7 : 1.55, v ? 4.4 : 2.5); cam.lookAt(SALA.x, v ? 1.2 : 1.0, -.45); return; }
  if (G.me.dove) { const a = G.me, v = innerWidth < innerHeight; if (a.corsa && a.corsa.fase !== 'entra') { const r = ['rampa', 'fine'].includes(a.corsa.fase); if (r) { cam.position.set(RAMPA.x + (a.p.x - RAMPA.x) * .7, 1.7 + a.p.y * .7, v ? 6.4 : 5); cam.lookAt(a.p.x, .6 + a.p.y, 0); } else { cam.position.set(CABINA.x + Math.sin(a.corsa.t * .5) * .1, 1.5, v ? 4.9 : 3.6); cam.lookAt(CABINA.x, v ? 1.2 : 1.25, 0); } return; } const { C: S, zm, kx } = interno(a.dove), z = Math.min(zm, a.p.z + ((v ? 3.7 : 3.0) + (a.dove > 400 ? 1 : 0)) * lim(zoom, .6, 1.3)), x = S.x + (a.p.x - S.x) * kx; const Y = a.dove > 400 && !a.salto ? a.p.y : 0; des.set(x, 1.85 + Y * .55, z); guarda.set(S.x + (a.p.x - S.x) * (a.dove > 400 ? kx : .9), .75 + Y * .9 + (a.dove > 400 ? .1 : 0), Math.min(a.p.z - .3, z - 2)); if (!camPos) camPos = des.clone(); camPos.lerp(des, 1 - Math.exp(-dt * 7)); cam.position.copy(camPos); cam.lookAt(guarda); return; }
  camFermo -= dt; const a = G.me, vert = innerWidth < innerHeight, su = telecamera.su = (telecamera.su || 0) + ((a.salita || a.riposo ? 1 : 0) - (telecamera.su || 0)) * Math.min(1, dt * 3), R = (vert ? 5.6 : 4.7) * zoom * (1 + su * .45); if (a.salita?.tetto) camY += giro(Math.atan2(a.salita.tetto.n.x, a.salita.tetto.n.z) + .35 - camY) * Math.min(1, dt * 3); if (a.riposo) camY += giro(a.ry + Math.PI - .7 - camY) * Math.min(1, dt * 1.5) * (camFermo > 0 ? 0 : 1); guarda.set(a.p.x, .95 + a.p.y, a.p.z); let q = R;
  // davanti a una finestra ci si sposta di lato, per vedere chi si affaccia
  const L = telecamera.l = (telecamera.l || 0) + (((a.meta && a.meta.tipo !== 'm' && a.occupato > G.t - .8) || a.anim === AN.MANGIA ? .62 : 0) - (telecamera.l || 0)) * Math.min(1, dt * 4), yy = camY + L, pp = Math.min(1.1, camP + L * .2 + Math.max(0, zoom - 1) * .16); guarda.y += L * .35;
  const dx = Math.sin(yy) * Math.cos(pp), dy = Math.sin(pp), dz = Math.cos(yy) * Math.cos(pp);
  for (let s = .6; s <= R; s += .15) { const x = guarda.x + dx * s, y = guarda.y + dy * s, z = guarda.z + dz * s; if (mondo.muri.some(c => y < c.h && x > c.x0 - .45 && x < c.x1 + .45 && z > c.z0 - .45 && z < c.z1 + .45)) { q = Math.max(.7, s - .15); break; } }
  telecamera.q ??= R; const libera = q === R; if (libera && telecamera.lib) telecamera.q = R; telecamera.q = q < telecamera.q ? q : telecamera.q + (q - telecamera.q) * Math.min(1, dt * 3); q = telecamera.q; telecamera.lib = libera && R - q < .1; const alza = (R - q) * .5;
  des.set(guarda.x + dx * q, guarda.y + dy * q + alza, guarda.z + dz * q); if (!camPos) camPos = des.clone(); camPos.lerp(des, 1 - Math.exp(-dt * 14)); cam.position.copy(camPos); cam.lookAt(guarda);
}
const pr = V(); function proietta(p) { pr.copy(p).project(cam); return { x: (pr.x + 1) / 2 * innerWidth, y: (1 - pr.y) / 2 * innerHeight, ok: pr.z < 1 }; }

function passo(dt) {
  if (G.pausa) return;
  G.t += dt; mondo.vento.value += dt; mondo.scorre?.(dt); orologio();
  for (let i = 0; i < agenda.length; i++) if (agenda[i].t <= G.t) { const [q] = agenda.splice(i--, 1); q.f(); }
  for (const q of [...animaz]) { q.t += dt; const u = Math.min(1, q.t / q.dur); q.f(Math.min(q.t, q.dur), u); if (u >= 1) animaz.splice(animaz.indexOf(q), 1); }
  mostrati.forEach(a => a.disegna(dt)); if (!G.me) cheTempo(dt);
  if (G.me) {
    if (G.corre) mioPasso(dt);
    G.att.forEach((a, i) => {
      if (i !== G.io) { // l'altro telefono
        a.m.root.visible = schermo === 'fine' || (!!G.g[i]?.dentro && (a.dove || 0) === (G.me.dove || 0)); if (a.gabbia > 0) a.gabbia -= dt;
        if (G.corre && a.arr && !a.casa) { const r = a.arr, k = 1 - Math.exp(-dt * 11); r.x += Math.sin(r.ry) * r.v * dt; r.z += Math.cos(r.ry) * r.v * dt; a.p.x += (r.x - a.p.x) * k; a.p.z += (r.z - a.p.z) * k; a.p.y += (r.y + (r.y < .05 && !a.dove ? mondo.quota(a.p.x, a.p.z) : 0) - a.p.y) * k; a.ry += giro(r.ry - a.ry) * k; a.v += (r.v - a.v) * k; }
      }
      if (a.casa && G.corre) { inCasa(a, i, dt); if (a.inSala && !G.me.inSala) a.m.root.visible = false; else if (i === G.io) a.m.root.visible = true; }
      if (a.m.tosse > 0) { const p = a.m.tosse; a.m.tosse = a.inSala ? 0 : Math.max(0, p - dt); if (p % 1.15 < a.m.tosse % 1.15 && a.p.distanceTo(G.me.p) < 22) { if (a.m.male) { if (Math.floor(p / 1.15) % 2 === 0) { suono.pancia(); pop('ohi ohi!', a.p, true); } } else { suono.tosse(); pop('cof cof!', a.p, true); } } }
      a.disegna(dt); const g = guardiani[i];
      if (G.corre) { if (i === G.io || a.casa) guardiano(g, a, dt); else if (a.g) { const k = 1 - Math.exp(-dt * 9); g.p.x += (a.g.x - g.p.x) * k; g.p.z += (a.g.z - g.p.z) * k; g.ry += giro(a.g.r - g.ry) * k; g.v = a.g.v; if (a.g.giu > 0 && !(g.giu > 0)) g.giu = a.g.giu; else if (g.giu > 0) g.giu -= dt; g.root.visible = a.m.root.visible; } }
      if (g.p) { if (mondo.zona) { if (i === G.io && mondo.zona(g.p.x, g.p.z) < 0 && g.buono) { g.p.x = g.buono.x; g.p.z = g.buono.z; } else (g.buono ||= V()).copy(g.p); g.p.y += (mondo.quota(g.p.x, g.p.z) - g.p.y) * Math.min(1, dt * 14); } else g.p.y = mondo.murata ? g.p.y + (mondo.quota(g.p.x, g.p.z) - g.p.y) * Math.min(1, dt * 14) : 0; g.root.position.copy(g.p); g.root.rotation.y = g.ry; if (G.corre) g.root.visible = a.m.root.visible || a.inSala ? Math.hypot(cam.position.x - g.p.x, cam.position.z - g.p.z) > 1.9 || G.me.inSala : false; g.posa(dt, g.v, g.giu > 0 ? 1 - g.giu / 1.5 : 0); }
    });
    gente.forEach(q => q.root.visible && q.root.parent === scena && q.posa(dt, G.modoGente)); cheTempo(dt); const iD = G.me.inSala || G.me.dove > 100, iS = G.me.inSala || (iD && G.me.dove < 201), iA = !iD && G.me.dove > 0; if (atrio) { const c = G.me.corsa && G.me.corsa.fase !== 'entra', io = tmp2.set(G.me.p.x, .3, G.me.p.z); atrio.g.visible = iD && !iS && G.me.dove < 301 && !c; cabina.g.visible = !!c; ufficio.g.visible = iD && !iS && G.me.dove > 300 && G.me.dove < 401 && !c; const q = atrio.g.visible ? atrio : ufficio.g.visible ? ufficio : null; if (q) q.passo(dt, G.t, io); stazione.g.visible = G.me.dove > 400 && G.me.dove < 501; carrozza.g.visible = G.me.dove > 500; if (G.me.dove > 400) { const e = G.me.dove < 501 ? stazione.passo(dt, G.sec, io) : carrozza.passo(dt, G.sec, io, G.me.dove - 501, nomiMetro()); if (e === 'arriva') suono.ding(); if (e === 'parte') suono.metro(); sala.lam.position.set(G.me.p.x, 2.6, 1.6); sala.lam.color.set('#f4f8ff'); sala.lam.intensity = 9; } if (q || c) { const C = c ? (['rampa', 'fine'].includes(G.me.corsa.fase) ? RAMPA : CABINA) : q.C; sala.lam.position.set(C.x, 2.3, c ? 2 : 1.4); sala.lam.color.set('#fff0dc'); sala.lam.intensity = c ? 5 : 8; } } sala.g.visible = iS; soff.g.visible = iA; mondo.erbaMesh.visible = !iD && !iA && (!mondo.vicinoPrato || mondo.vicinoPrato(G.me.p)); if (iS) sala.passo(dt, G.t, gente, tmp2.set(G.me.p.x, .5, G.me.p.z)); if (iA) soff.passo(dt, G.t, sala.lam);
    const a = G.me;
    if (G.corre && G.posti === 2 && (tInvio -= dt) <= 0) { tInvio = .085; const g = guardiani[G.io], n = v => Math.round(v * 100) / 100; G.net.manda({ t: 'p', d: [n(a.p.x), n(a.p.z), n(giro(a.ry)), n(a.v), a.anim, n(g.p.x), n(g.p.z), n(giro(g.ry)), n(g.v), n(Math.max(0, g.giu || 0)), n(a.p.y < .16 ? 0 : a.p.y), a.dove || 0] }); }
    for (const q of mondo.banchi || []) { q.root.visible = !iD && !iA && q.root.position.distanceTo(cam.position) < 34; if (q.root.visible) q.posa(dt); }
    { const w = mondi[G.livello]; if (w) { if (w.pass.seme !== G.seme) { w.pass.seme = G.seme; w.pass.inizio(G.sec); } w.pass.passo(G.corre ? dt : dt * .6, a.p, iD || iA || !!a.casa, cam.position, G.corre && !a.dove && !a.casa && !a.salita && !a.riposo && !a.attesa && !a.insegue && a.gabbia <= 0 && a.p.y < .5 && !(a.occupato > G.t) && G.abb <= 0 && !inStrada(a), da => { { const v = Math.atan2(da.x - a.p.x, da.z - a.p.z), l = giro(a.ry - v) < 0 ? -1 : 1; a.verso = v + l * 1.3; } /* si mette di fianco: il bambino arriva al capo, non al muso */ a.coccole = a.occupato = G.t + COCCOLE_BIMBI; a.meta = null; a.v = 0; a.anim = AN.SALUTA; suono.abbraccio(); fumetto('Coccole! Scappa prima, se hai fretta', 2.5); dopo(.5, () => { if (a.anim === AN.SALUTA) a.anim = 0; }); for (let i = 0; i < 4; i++) dopo(.4 + i * .6, () => pop('♥', tmp.copy(a.p).setX(a.p.x + Math.sin(i * 2.3) * .3))); dopo(COCCOLE_BIMBI, () => { a.anc.copy(a.p); a.fermo = Math.min(0, a.fermo); avviso(''); }); return true; }, () => a.m.capo(tmp2)); } }
    if (mondo.vicini && Math.floor(G.t * 2) !== mondo.tv) { mondo.tv = Math.floor(G.t * 2); mondo.vicini(a.p); }
    strade(a, dt); const per = G.corre && a.gabbia <= 0 ? lim(a.fermo / G.fmax, 0, 1) : 0; anello.visible = per > .12; if (anello.visible) { anello.position.set(a.p.x, .06 + a.p.y, a.p.z); anello.rotation.y = a.ry; anello.geometry.setDrawRange(0, Math.floor(64 * per) * 6); } $('rosso').style.opacity = per > .4 ? (per - .4) * 1.4 : 0;
    // gettoni sopra i posti disponibili più vicini
    const scelto = conTasti && G.corre && !a.casa && !a.salita && !a.riposo && !a.attesa && a.gabbia <= 0 && !(a.occupato > G.t) ? vicino() : null; let tz = scelto ? 'OK: ' + { f: 'bussa alla finestra', b: 'fruga nel bidone', p: 'bussa alla porta', m: mondo === paese ? 'assaggia il fungo' : 'assaggia i resti', h: 'chiedi qualcosa da mangiare', v: 'bevi alla fontana', a: 'arrampicati a riposare', t: 'sali sul tetto', s: 'fruga qui', g: 'scendi dalla botola', u: 'apri la porta', e: 'entra nel grattacielo', l: 'prendi l\'ascensore', i: 'fai gli occhi dolci', w: a.dove > 500 ? 'scendi dal treno' : 'sali sul treno', z: 'torna in strada', q: 'prendi la metropolitana' }[scelto.tipo] : ''; tz = dici(tz); if (padB.usato || xbox) tz = tz.replace(/^OK:/, 'A:'); if ($('azione').textContent !== tz) { $('azione').textContent = tz; $('azione').hidden = !tz; }
    let j = 0; if (G.corre && a.gabbia <= 0 && !a.casa) { const v = a.salita || a.riposo ? [] : qui().filter(libero).map(b => [dist(b), b]).filter(q => q[0] < ({ m: 8, a: 5.5, t: 10 }[q[1].tipo] || 20)).sort((p, q) => p[0] - q[0]).slice(0, 9); for (const [d, b] of v) { const s = segni[j++], vic = d < PORTATA; s.visible = true; s.material = matG[b.tipo]; s.position.set(b.c.x + b.n.x * .35, (b.tipo === 'f' ? b.c.y + .98 : b.tipo === 'p' ? 1.75 : { m: .85, a: 1.55, t: 2.3, s: b.c.y + .62, g: .75, u: 1.55, e: 1.9, l: 1.75, q: 1.7 }[b.tipo] ?? 1.35) + Math.sin(G.t * 4 + b.c.x) * .06, b.c.z + b.n.z * .35); s.scale.setScalar(Math.min((vic ? .5 : .34), s.position.distanceTo(cam.position) * .085) * (vic && (!conTasti || b === scelto) ? (conTasti ? 1.35 : 1) + Math.sin(G.t * 9) * .09 : 1)); } } for (; j < 9; j++) segni[j].visible = false;
    const t = $('amico'), al = G.att[1 - G.io]; t.hidden = !(G.corre && al && al.arr && G.g[1 - G.io]?.dentro) || a.inSala || (a.dove && al.dove !== a.dove);
    if (!t.hidden) { const chiuso = al.dove && al.dove !== a.dove, ap = chiuso ? (al.dove > 400 ? mondo.metro[(al.dove - 1) % 100] : portaDi((al.dove - 1) % 100)).posto : al.p, m = ap.distanceTo(a.p), s = proietta(tmp.set(ap.x, 1.95 + (chiuso ? 0 : al.p.y), ap.z)); let { x, y } = s; if (!s.ok) { x = innerWidth - x; y = innerHeight * .75; } x = lim(x, 60, innerWidth - 60); y = lim(y, 120, innerHeight - 90); t.textContent = al.inSala ? 'Amico a tavola' : chiuso ? (al.dove > 400 ? 'Amico in metropolitana' : al.dove > 200 ? 'Amico nel grattacielo' : al.dove > 100 ? 'Amico in casa' : 'Amico in soffitta') : 'Amico' + (m > 5 ? ' ' + Math.round(m) + ' m' : ''); t.style.transform = `translate(${x}px,${y}px) translate(-50%,-100%)`; }
    mondo.erba.uP.value[0].set(a.p.x, a.p.z); if (al) mondo.erba.uP.value[1].set(al.p.x, al.p.z); else mondo.erba.uP.value[1].set(999, 0);
  } else { mondo.erba.uP.value.forEach((u, i) => u.set(i ? .62 : -.62, 4.6)); tVet += dt; if (mondo.zona) mondo.passo(dt, tVet, SEME_VET, true); mondi[G.livello].pass.passo(dt, tmp2.set(0, 9, 4.6), false, cam.position, false); } // dietro al menu la gente passeggia e le auto passano
  for (const v of [...voli]) { v.t += dt; const u = Math.min(1, v.t / v.dur), b = v.a(); v.o.position.lerpVectors(v.da, b, u); v.o.position.y += Math.sin(u * Math.PI) * .55; v.o.rotation.y += dt * 9; v.o.rotation.z += dt * 5; if (u >= 1) { scena.remove(v.o); voli.splice(voli.indexOf(v), 1); v.fine(); } }
  if (cori.visible) { pz.forEach((q, i) => { q.p.addScaledVector(q.v, dt); q.p.x += Math.sin(G.t * 2 + i) * dt * .4; if (q.p.y < 0) q.p.y = 6; M4.makeRotationFromEuler(E3.set(G.t * 3 + q.r, q.r, G.t * 2 + q.r)).setPosition(q.p); cori.setMatrixAt(i, M4); }); cori.instanceMatrix.needsUpdate = true; }
  telecamera(dt); mondo.fuoco.value.copy(guarda);
  for (const p of [...pops]) { p.t += dt; const s = proietta(p.p); p.d.style.transform = `translate(${s.x}px,${s.y - p.t * 60}px) translate(-50%,-50%) scale(${1 + .4 * Math.sin(Math.min(1, p.t * 5) * Math.PI)})`; p.d.style.opacity = p.t > .9 ? 1 - (p.t - .9) / .4 : 1; if (p.t > 1.3) { p.d.remove(); pops.splice(pops.indexOf(p), 1); } }
  const inter = G.me && schermo !== 'fine' ? (G.me.inSala || G.me.dove > 100 ? 1 : G.me.dove ? 2 : 0) : 0, f = inter ? (G.me.corsa && G.me.corsa.fase !== 'entra' ? (G.me.p.x > RAMPA.x - 6 ? RAMPA : CABINA) : G.me.inSala ? SALA : G.me.dove > 400 ? G.me.p : interno(G.me.dove).C) : G.me && schermo !== 'fine' ? G.me.p : guarda.set(0, 0, 3.4); mondo.erba.uC.value.set(f.x - Math.sin(camY) * (G.me ? 7 : 0), f.z - Math.cos(camY) * (G.me ? 7 : 6));
  const pa = 48 / 1024, sx = Math.round(f.x / pa / 8) * pa * 8, sz = Math.round(f.z / pa / 8) * pa * 8; sole.target.position.set(sx, 0, sz); sole.position.set(sx, 0, sz).addScaledVector(inter ? LUCEINT[inter] : DIR, inter ? 25 : 55); if (inter !== ombraOra) { ombraOra = inter; const q = inter ? 4.7 : 24; Object.assign(sole.shadow.camera, { left: -q, right: q, top: q, bottom: -q }); sole.shadow.camera.updateProjectionMatrix(); sole.shadow.normalBias = inter ? .015 : .04; }
}
let ombraOra = 0; const LUCEINT = [null, V(.35, 1, .5).normalize(), V(.1, .62, -1).normalize()];
const M4 = new T.Matrix4(), E3 = new T.Euler();
let ult = 0, giri = 0; const velo = document.createElement('div'); velo.id = 'velo'; velo.hidden = true; velo.textContent = inglese ? 'Getting the place ready…' : 'Preparo il posto…'; document.body.append(velo); velo.su = false;
// le persone sono fatte di tanti pezzetti: da lontano quelli più piccoli di qualche punto non si disegnano, e chi è oltre 13 m non fa ombra
const V3 = V(), S3 = V(); function dettagli() {
  const w = mondi[G.livello]?.pass, k = PASSI[reg3.passo].k, f = (r, banco) => { if (!r.visible) return; const d = r.getWorldPosition(V3).distanceTo(cam.position), q = r.userData.pezzi ||= (() => { const l = []; r.traverse(o => { if (!o.isMesh) return; o.geometry.boundingSphere || o.geometry.computeBoundingSphere(); o.getWorldScale(S3); l.push({ o, raggio: o.geometry.boundingSphere.radius * Math.max(S3.x, S3.y, S3.z), om: o.castShadow }); }); return l; })(); for (const p of q) { p.o.layers.mask = p.raggio / d < k ? 0 : 1; if (banco) p.o.castShadow = p.om && d < 13; } };
  for (const b of mondo.banchi || []) f(b.root, true); if (w) { for (const q of w.lista) f(q.a.root); for (const q of w.bambini) f(q.a.root); for (const q of w.bar) f(q.root); }
}
function regola(vero) {
  const R = reg3; if (coda.length || vero > .25 || document.hidden) { R.riposa = 30; R.tempi.length = 0; return; } if (R.riposa-- > 0) return; R.riposa = 0;
  if (R.tempi.push(vero) < 40) return; const t = R.tempi.sort((a, b) => a - b), m = t.slice(0, 36).reduce((a, b) => a + b) / 36, sec = m * 40; R.tempi = []; R.ms = m * 1000; R.minimo = Math.min(R.minimo, m); R.blocco -= sec;
  const va = n => { if (n === R.passo) return; R.passo = n; R.cambia = true; R.buoni = 0; R.riposa = 12; }, ultimo = PASSI.length - 2;
  if (m > 1 / (tv ? 34 : 48)) { // lento: si scende; se si era appena risaliti, prima di riprovare si aspetta di più
    if (R.prova) { R.tregua = Math.min(240, R.tregua * 2.5); R.prova = false; } if (!R.passo || !R.m0) R.m0 = m; if (R.blocco > 0) return;
    if (R.passo < ultimo) va(Math.min(ultimo, R.passo + (m > 1 / 32 ? 2 : 1))); else if (m > R.m0 * .93) { R.blocco = 120; R.m0 = 0; va(1); } /* scendere non serve: il limite è altrove (risparmio energia, processore), quindi meglio vederci bene */ else if (m > 1 / 26 && R.passo === ultimo) va(ultimo + 1);
    if (R.passo > 2 && alleggerito < 3 && !R.erba) { R.erba = true; menoErba(); }
  } else if (m < 1 / 57 || (m < .0215 && m < R.minimo * 1.04)) { R.buoni += sec; if (R.buoni > 8 && R.prova) { R.prova = false; R.tregua = 8; } if (R.passo > (grafica ? 1 : 0) && R.buoni > R.tregua) { va(R.passo - 1); R.prova = true; } } else R.buoni = 0;
}
function giraRuota(t) {
  const vero = (t - ult) / 1000; ult = t; const dt = Math.min(.1, vero || .016); leggiPad(dt); giri++;
  if (reg3.cambia) { reg3.cambia = false; misura(); } // prima di disegnare, così lo schermo non resta mai vuoto
  if (window.__gioco?.fermo) { if (!window.__gioco.scatto) return; window.__gioco.scatto = false; } else if (dt > .05) { passo(dt / 2); passo(dt / 2); } else passo(dt); const fre = piano && mondo !== paese && !mondi[G.livello].caldo; if (fre !== velo.su) { velo.su = fre; mondi[G.livello].g.visible = !fre; velo.hidden = !fre; } /* un ambiente non ancora preparato resta nascosto finché ogni suo pezzo è arrivato alla scheda grafica */ if (coda.length) { scalda(); if (piano) { const gl = r3.getContext(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, un); } /* si aspetta che la scheda grafica abbia finito */ } else if (G.me) tappa = 'gioco, livello ' + G.livello + ', dove ' + (G.me.dove || 0);
  if (giri % 10 === 0 || window.__gioco?.fermo) dettagli(); const o = PASSI[reg3.passo].o, qui3 = G.livello + '/' + ombraOra; if (o && (giri % o === 0 || giraRuota.qui !== qui3 || window.__gioco?.fermo)) { r3.shadowMap.needsUpdate = true; giraRuota.qui = qui3; } r3.render(scena, cam); regola(vero);
}
if (xbox) for (const [q, s] of [['dt', 'Controller'], ['dd', 'Leva sinistra per correre, leva destra per guardare. <b>A</b> per agire su quello che hai vicino, <b>B</b>, <b>Y</b> o <b>Menu</b> per la pausa. Se sullo schermo vedi un puntatore, tieni premuto il tasto <b>Menu</b> e scegli la prima voce, per usare i controlli di gioco.']]) { const e = document.querySelector('#regole .solotv ' + q); e.innerHTML = lingua === 'en' && q === 'dd' ? 'Left stick to run, right stick to look around. <b>A</b> to use what is near you, <b>B</b>, <b>Y</b> or <b>Menu</b> to pause. If you see a pointer on the screen, hold the <b>Menu</b> button and choose <b>Use game controls</b>.' : s; }
for (let i = tv ? 1 : Math.max(0, grafica - 1); i > 0; i--) menoErba();
if (salotto) { document.querySelectorAll('.solotv').forEach(q => q.hidden = false); $('codice').readOnly = true; for (const l of [...'ABCDEFGHJKMNPQRSTUVWXYZ23456789', 'Cancella']) { const b = document.createElement('button'); b.textContent = l; b.onclick = () => { suono.tocco(); const c = $('codice'); c.value = l.length > 1 ? c.value.slice(0, -1) : (c.value + l).slice(0, 6); if (c.value.length === 6) $('entra').focus(); }; $('tastiera').append(b); } }
snellisci(scena); if (piano) { const s = scena; accoda(s); const n = coda.length; $('tc').textContent = inglese ? 'Preparing the graphics…' : 'Preparo la grafica…'; while (coda.length) { const t = scalda(); await pezzo(t); $('bc').style.width = 60 + 40 * (1 - coda.length / n) + '%'; } }
vetrina(); passo(.016); if (!piano) try { r3.compile(scena, cam); } catch { } if (piano) { r3.render(scena, cam); await pezzo('prima scena'); tappa = 'menu'; } $('bc').style.width = '100%';
$('carica').remove(); mostra('menu'); if (xbox && !diviso && !document.fullscreenElement) { const b = document.createElement('button'); b.id = 'lancio'; b.innerHTML = '<span class="tit">' + document.querySelector('#menu .tit').innerHTML + '</span><span>' + (inglese ? 'Press <b>A</b> to start' : 'Premi <b>A</b> per iniziare') + '</span>'; b.onclick = () => { b.remove(); suono.tocco(); primoFuoco(); }; document.body.append(b); b.focus(); } r3.setAnimationLoop(giraRuota);
if (piano && !diviso) { const nomi = inglese ? ['full', 'high', 'medium', 'light'] : ['piena', 'alta', 'media', 'leggera'], b = document.createElement('button'); b.className = 'link'; b.id = 'qualita'; b.textContent = (inglese ? 'Graphics: ' : 'Grafica: ') + nomi[grafica]; const tetto = reg.tetto || 0; b.onclick = () => { suono.tocco(); segna({ liv: grafica > tetto ? grafica - 1 : 3, scelta: 1, quando: Date.now() }); location.reload(); }; /* un livello che ha fermato la scheda grafica non viene più proposto */ if (tetto < 3) $('lingue').before(b); if (xbox && reg.dove && Date.now() - (reg.quando || 0) < 864e5) { const p = document.createElement('small'); p.id = 'ultimo'; p.textContent = (inglese ? 'last stop: ' : 'ultimo arresto: ') + reg.dove + ', ' + (inglese ? 'graphics ' : 'grafica ') + nomi[reg.a ?? grafica]; $('lingue').after(p); } }

// invito ricevuto: il link porta già il codice
const inv = (new URLSearchParams(location.search).get('stanza') || '').toUpperCase(); let salvata; try { salvata = JSON.parse(sessionStorage.getItem('procione-stanza')); } catch { }
if (diviso) { $('salva').hidden = true; G.net = new Vicina(lato2, ricevi); }
else if (salvata && codiceValido(salvata[0]) && (!inv || inv === salvata[0]) && await presente) { G.codice = salvata[0]; const c = salvata[1]; stanzaRipresa(c); }
else if (codiceValido(inv)) { $('codice').value = inv; if (await presente) mostra('due'); }
function collega() { return `${location.origin}${location.pathname}?stanza=${G.codice}${lingua === 'en' ? '&lang=en' : ''}`; }
function messaggio() { return lingua === 'en' ? `Let's play Greedy Raccoons together! 🦝\nOpen the game: ${collega()}\nAccess code: ${G.codice}` : `Giochiamo insieme a Procioni Golosi! 🦝\nApri il gioco: ${collega()}\nCodice di accesso: ${G.codice}`; }
function stanzaRipresa(crea) { G.net = new Rete(G.codice, crea, ricevi); $('cod').textContent = G.codice; $('wa').href = 'https://wa.me/?text=' + encodeURIComponent(messaggio()); $('wa').hidden = salotto; $('altro').hidden = false; mostraQr(collega()); }
if (!(reg.cadute || []).some(t => Date.now() - t < 6e5)) setTimeout(anteprima, 400); // dopo un arresto recente della grafica non si carica altro da soli
if ('serviceWorker' in navigator && !/claude/.test(location.hostname)) navigator.serviceWorker.register('sw.js').catch(() => { });
if (location.hostname === 'localhost') window.__gioco = { reg3, regola, coda, soff, arrampica, usaDentro, qui, tempo, gente, porta, cam, scena, r3, G, guardie: guardiani, get sala() { return sala; }, get mondo() { return mondo; }, usa, passo, passanti: () => mondi[G.livello].pass };
