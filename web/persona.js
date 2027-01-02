// Le persone del paese, in stile cartone animato: abitanti, bambini alle finestre e guardia.
import * as T from './tre.min.js';
import { V, liscio, lerp, caduta } from './modelli.js';
const C = c => new T.Color(c), lim = (v, a, b) => Math.min(b, Math.max(a, v));

// ---------- forme di base
// superficie che passa per una serie di anelli [y, raggio x, raggio z, spost. x, spost. z, squadratura], dal basso in alto
export function loft(an, o = {}) {
  const n = o.n || 26, sub = o.sub || 4, righe = [], q = (i, k) => an[lim(i, 0, an.length - 1)][k] ?? (k === 5 ? 2 : 0);
  for (let i = 0; i < an.length - 1; i++) for (let s = 0; s < sub; s++) { const t = s / sub, r = []; for (let k = 0; k < 6; k++) { const a = q(i - 1, k), b = q(i, k), c = q(i + 1, k), d = q(i + 2, k); r.push(k === 0 ? lerp(b, c, t) : .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t)); } righe.push(r); }
  righe.push([0, 1, 2, 3, 4, 5].map(k => q(an.length - 1, k)));
  const P = [], U = [], I = [], m = righe.length;
  righe.forEach(([y, rx, rz, ox, oz, p], i) => { for (let j = 0; j <= n; j++) { const a = j / n * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), e = 2 / p, f = o.onda ? o.onda(a, i / (m - 1)) : 1; P.push(Math.sign(c) * Math.abs(c) ** e * Math.max(.0005, rx) * f + ox, y, Math.sign(s) * Math.abs(s) ** e * Math.max(.0005, rz) * f + oz); U.push(j / n, y); } });
  for (let i = 0; i < m - 1; i++) for (let j = 0; j < n; j++) { const a = i * (n + 1) + j, b = a + n + 1; I.push(a, b, a + 1, a + 1, b, b + 1); }
  for (const [i, su] of [[0, 0], [m - 1, 1]]) { const c = P.length / 3, r = righe[i]; P.push(r[3], r[0], r[4]); U.push(.5, r[0]); for (let j = 0; j < n; j++) { const a = i * (n + 1) + j; su ? I.push(a, c, a + 1) : I.push(a, a + 1, c); } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals();
  const N = g.attributes.normal; for (let i = 0; i < m; i++) { const a = i * (n + 1), b = a + n, v = V(N.getX(a) + N.getX(b), N.getY(a) + N.getY(b), N.getZ(a) + N.getZ(b)).normalize(); N.setXYZ(a, v.x, v.y, v.z); N.setXYZ(b, v.x, v.y, v.z); } return g;
}
// tubo affusolato lungo una curva: ciocche, sopracciglia, labbra, dita, spaghetti
export function tubo(pt, r, o = {}) {
  const c = new T.CatmullRomCurve3(pt.map(p => p.isVector3 ? p : V(...p))), n = o.n || 12, m = o.m || 7, F = c.computeFrenetFrames(n), P = [], I = [], U = [], rr = typeof r === 'function' ? r : () => r;
  for (let i = 0; i <= n; i++) { const p = c.getPoint(i / n), k = rr(i / n); for (let j = 0; j < m; j++) { const a = j / m * 6.2832, x = Math.cos(a) * k, y = Math.sin(a) * k * (o.piatto || 1), N = F.normals[i], B = F.binormals[i]; P.push(p.x + N.x * y + B.x * x, p.y + N.y * y + B.y * x, p.z + N.z * y + B.z * x); U.push(j / m, i / n); } }
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * m + j, b = i * m + (j + 1) % m; I.push(a, a + m, b, b, a + m, b + m); }
  for (const [i, p, f] of [[0, c.getPoint(0), 0], [n, c.getPoint(1), 1]]) { const k = P.length / 3; P.push(p.x, p.y, p.z); U.push(0, f); for (let j = 0; j < m; j++) { const a = i * m + j, b = i * m + (j + 1) % m; f ? I.push(b, a, k) : I.push(a, b, k); } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); return g;
}
function palla(nu, nv, f) { const g = new T.SphereGeometry(1, nu, nv), p = g.attributes.position, d = V(); for (let i = 0; i < p.count; i++) { d.fromBufferAttribute(p, i).normalize(); const q = f(d); p.setXYZ(i, q.x, q.y, q.z); } g.deleteAttribute('normal'); const u = g.attributes.uv; g.deleteAttribute('uv'); const h = T.mergeVertices(g, 1e-5); h.computeVertexNormals(); return h; }

// ---------- materiali: il colore sta nei vertici, così ogni pezzo del corpo si unisce in pochi oggetti
const std = o => new T.MeshStandardMaterial({ vertexColors: true, ...o });
export const MAT = { pelle: std({ roughness: .5 }), stoffa: std({ roughness: .95 }), capelli: std({ roughness: .42 }), lucido: std({ roughness: .12, envMapIntensity: 1.3 }), cuoio: std({ roughness: .45 }), metallo: std({ roughness: .25, metalness: .9 }) };
function tessuto(nome, f, rx, ry) { if (MAT[nome]) return MAT[nome]; const c = document.createElement('canvas'); c.width = c.height = 128; const k = c.getContext('2d'); f(k); const d = k.getImageData(0, 0, 128, 128); for (let i = 0; i < d.data.length; i += 4) { const x = i / 4 % 128, y = i / 512 | 0, w = 1 - ((x + y) % 2 ? .07 : 0) - Math.random() * .05; for (let j = 0; j < 3; j++) d.data[i + j] *= w; } k.putImageData(d, 0, 0); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 4; return MAT[nome] = std({ map: t, roughness: .95 }); }
const STOFFE = {
  scozzese: () => tessuto('scozzese', k => { k.fillStyle = '#a5352b'; k.fillRect(0, 0, 128, 128); for (const [p, w, c] of [[8, 40, '#1f2f4a88'], [66, 12, '#1c241c99'], [96, 5, '#f0d9a0bb']]) { k.fillStyle = c; k.fillRect(p, 0, w, 128); k.fillRect(0, p, 128, w); } }, 5, 6),
  righe: () => tessuto('righe', k => { for (let i = 0; i < 4; i++) { k.fillStyle = ['#f4ead2', '#2f7a8c', '#f4ead2', '#e0a02c'][i]; k.fillRect(0, i * 32, 128, 32); } }, 6, 7),
  fiori: () => tessuto('fiori', k => { k.fillStyle = '#2f5f73'; k.fillRect(0, 0, 128, 128); for (let i = 0; i < 9; i++) { const x = (i % 3) * 43 + 20 + (i / 3 | 0) * 8, y = (i / 3 | 0) * 43 + 18, r = 9; k.fillStyle = ['#ffe9d6', '#f7b9a4', '#fff'][i % 3]; for (let j = 0; j < 5; j++) { k.beginPath(); k.arc(x + Math.cos(j * 1.257) * r * .7, y + Math.sin(j * 1.257) * r * .7, r * .5, 0, 7); k.fill(); } k.fillStyle = '#f2b52c'; k.beginPath(); k.arc(x, y, 3, 0, 7); k.fill(); k.fillStyle = '#7fae7c'; k.fillRect(x + 10, y + 9, 7, 3); } }, 6, 6),
  puntini: () => tessuto('puntini', k => { k.fillStyle = '#27395c'; k.fillRect(0, 0, 128, 128); k.fillStyle = '#f2e9da'; for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { k.beginPath(); k.arc(x * 32 + 8 + (y % 2) * 16, y * 32 + 16, 3.4, 0, 7); k.fill(); } }, 6, 7),
  gessato: () => tessuto('gessato', k => { k.fillStyle = '#3a4a66'; k.fillRect(0, 0, 128, 128); k.fillStyle = '#ffffff24'; for (let x = 0; x < 4; x++) k.fillRect(x * 32 + 14, 0, 2, 128); }, 7, 5),
  smoking: () => tessuto('smoking', k => { k.fillStyle = '#1b1c22'; k.fillRect(0, 0, 128, 128); k.fillStyle = '#ffffff0c'; for (let i = 0; i < 64; i++) k.fillRect(0, i * 2, 128, 1); }, 5, 5),
  seta: () => tessuto('seta', k => { const g = k.createLinearGradient(0, 0, 128, 0); for (const [p, c] of [[0, '#8a1f33'], [.3, '#b5324a'], [.55, '#7c1a2d'], [.8, '#a62a41'], [1, '#8a1f33']]) g.addColorStop(p, c); k.fillStyle = g; k.fillRect(0, 0, 128, 128); }, 3, 1),
  jeans: () => tessuto('jeans', k => { k.fillStyle = '#39577f'; k.fillRect(0, 0, 128, 128); for (let i = 0; i < 700; i++) { k.fillStyle = Math.random() < .5 ? '#ffffff1c' : '#00102a22'; k.fillRect(Math.random() * 128, Math.random() * 128, 1.5, 9); } }, 4, 5),
  maglia: () => tessuto('maglia', k => { k.fillStyle = '#fff'; k.fillRect(0, 0, 128, 128); k.strokeStyle = '#00000038'; k.lineWidth = 3; for (let y = 0; y < 128; y += 16) for (let x = 0; x < 128; x += 16) { k.beginPath(); k.moveTo(x, y); k.lineTo(x + 8, y + 12); k.lineTo(x + 16, y); k.stroke(); } }, 5, 7)
};
const pezzo = (g, col, mat, x = 0, y = 0, z = 0) => { // forma colorata
  if (g.index) g = g.toNonIndexed(); const p = g.attributes.position, n = p.count, a = new Float32Array(n * 3), v = V(), f = typeof col === 'function' ? col : (() => { const c = C(col); return () => c; })(); for (let i = 0; i < n; i++) f(v.fromBufferAttribute(p, i)).toArray(a, i * 3);
  g.setAttribute('color', new T.BufferAttribute(a, 3)); if (!g.attributes.uv) g.setAttribute('uv', new T.BufferAttribute(new Float32Array(n * 2), 2)); const o = new T.Mesh(g, mat); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; return o;
};
export { pezzo };
export function compatta(gr) { // unisce i pezzi fermi dello stesso materiale
  gr.children.filter(o => o.isGroup && !o.userData.tieni).forEach(compatta); const m = new Map(); for (const o of [...gr.children]) if (o.isMesh && !o.userData.tieni) { o.updateMatrix(); const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(k)) g.deleteAttribute(k); g.applyMatrix4(o.matrix); if (!m.has(o.material)) m.set(o.material, []); m.get(o.material).push(g); gr.remove(o); }
  for (const [mat, l] of m) { const o = new T.Mesh(T.mergeGeometries(l), mat); o.castShadow = o.receiveShadow = true; gr.add(o); } return gr;
}
const vic = (d, x, y, z, w) => { const l = Math.hypot(x, y, z); return Math.exp(-((Math.acos(lim((d.x * x + d.y * y + d.z * z) / l, -1, 1)) / w) ** 2)); };

// ---------- una persona
export class Umano {
  constructor(o) {
    o = { pelle: '#efb894', capelli: '#5a3520', occhi: '#5b3a1e', bimbo: 0, donna: false, pancia: 0, gambe: true, ...o }; this.o = o; const B = o.bimbo, r = this.root = new T.Group(), co = this.corpo = new T.Group(); r.add(co); this.anca = o.gambe ? .86 : 0; co.position.y = this.anca; this.fase = Math.random() * 6; this.batti = Math.random() * 3;
    const pel = C(o.pelle), rosa = pel.clone().lerp(C('#e0583f'), .42), scuraP = pel.clone().multiplyScalar(.84);
    // busto
    const w = o.donna ? .88 : B ? .84 : 1.03, pa = o.pancia, torso = o.donna ? [[-.1, .165, .13], [0, .172, .13], [.13, .132, .102], [.27, .152, .12, 0, .014], [.36, .163, .13, 0, .02], [.45, .165, .1], [.51, .12, .085], [.555, .062, .06]] : [[-.1, .158, .122, 0, pa * .02], [0, .168 + pa * .03, .128 + pa * .05, 0, pa * .04], [.13, .166 + pa * .035, .126 + pa * .06, 0, pa * .045], [.28, .182 + pa * .012, .13 + pa * .02, 0, pa * .015], [.4, .192, .122], [.475, .165, .1], [.52, .11, .082], [.555, .064, .062]];
    const mBu = o.stoffa ? STOFFE[o.stoffa]() : MAT.stoffa; co.add(pezzo(loft(torso.map(t => [t[0], t[1] * w, t[2] * w, t[3] || 0, t[4] || 0, 2.25]), { n: 32 }), o.maglia || '#fff', mBu));
    co.add(pezzo(loft([[.5, .05, .05], [.58, .045, .046], [.68, .05, .052, 0, .008]]), scuraP, MAT.pelle));
    if (o.colletto) for (const s of [-1, 1]) { const g = loft([[-.05, .004, .012], [0, .012, .036], [.045, .01, .03]], { n: 12 }); g.rotateX(-.35); g.rotateZ(s * .55); co.add(pezzo(g, o.colletto, MAT.stoffa, s * .045, .53, .07)); } else { const g = new T.TorusGeometry(.058, .013, 8, 24); g.rotateX(Math.PI / 2 - .15); co.add(pezzo(g, o.bordo || '#fff', MAT.stoffa, 0, .552, .004)); }
    // testa
    const te = this.testa = new T.Group(); te.position.set(0, .775, .012); te.scale.setScalar(o.capo || (B ? 1.42 : 1.06)); co.add(te); const masc = B ? .12 : o.donna ? .9 : .62, gu = B ? 1.7 : o.donna ? .9 : .8;
    const sf = this.sf = d => { const t = Math.max(0, -d.y), p = V(d.x * .15 * (1 - .36 * masc * t * t), d.y * (B ? .164 : .178), d.z * (d.z > 0 ? .15 : .162) * (1 - .1 * t * t)); p.z += .02 * masc * vic(d, 0, -.8, .6, .34); const e = .014 * gu * (vic(d, .52, -.25, .8, .34) + vic(d, -.52, -.25, .8, .34)) - .015 * (vic(d, .36, .08, .92, .2) + vic(d, -.36, .08, .92, .2)) + .006 * vic(d, 0, .36, .93, .5); return p.addScaledVector(d, e); };
    const dir = (x, y) => V(x, y, Math.sqrt(Math.max(.05, 1 - x * x - y * y))), su = (x, y, k = 1) => sf(dir(x, y).normalize()).multiplyScalar(k);
    te.add(pezzo(palla(46, 36, sf), p => { const d = p.clone().normalize(); return pel.clone().lerp(rosa, .55 * (vic(d, .56, -.24, .78, .26) + vic(d, -.56, -.24, .78, .26))).lerp(scuraP, .5 * liscio(-.6, -1, d.y)); }, MAT.pelle));
    // naso
    const nz = su(0, -.06), nl = B ? .72 : o.donna ? .82 : 1.15; te.add(pezzo(palla(24, 18, d => V(d.x * .0195 * nl * (1 + .28 * liscio(.1, -.7, d.y)), d.y * (d.y > 0 ? .046 : .018) * nl, d.z * .026 * nl * (1 - .6 * liscio(0, 1, d.y)))), p => pel.clone().lerp(rosa, .5 * liscio(.02, -.01, p.y)), MAT.pelle, 0, nz.y - .012, nz.z + .003));
    // orecchie
    for (const s of [-1, 1]) { const e = pezzo(palla(20, 16, d => V(d.x * .013 + (Math.abs(d.y) + Math.abs(d.z) > .9 ? s * .006 : 0), d.y * .036, d.z * .023)), p => pel.clone().lerp(rosa, .35 + 12 * Math.max(0, .02 - Math.hypot(p.y, p.z))), MAT.pelle, s * .15, -.012, -.008); e.rotation.set(.1, s * .5, s * .1); te.add(e); if (o.donna) te.add(pezzo(new T.SphereGeometry(.008, 10, 8), '#f0c14a', MAT.metallo, s * .157, -.055, -.004)); }
    // occhi: bulbo, iride, pupilla, riflesso, palpebre
    const ro = B ? .0385 : .034, iri = C(o.occhi); this.occhi = []; this.palp = [];
    for (const s of [-1, 1]) {
      const p = su(s * .36, .075), oc = new T.Group(); oc.userData.tieni = true; oc.position.set(p.x, p.y, p.z - ro * .52); oc.rotation.y = s * .16; te.add(oc); const gl = new T.Group(); gl.rotation.y = -s * .12; oc.add(gl);
      gl.add(pezzo(new T.SphereGeometry(ro, 24, 18), '#fffdf8', MAT.lucido)); const cal = (R, a, f) => { const g = new T.SphereGeometry(R, 24, 8, 0, 6.2832, 0, a); g.rotateX(Math.PI / 2); return pezzo(g, f, MAT.lucido); };
      gl.add(cal(ro * 1.012, .66, q => { const u = Math.hypot(q.x, q.y) / ro; return iri.clone().lerp(C('#ffffff'), .28 * liscio(.05, -.45, q.y / ro) * liscio(.3, .5, u)).multiplyScalar(u > .56 ? .35 : 1); }), cal(ro * 1.02, .33, '#0b0706')); const lu = new T.Mesh(new T.SphereGeometry(ro * .16, 10, 8), new T.MeshBasicMaterial({ color: '#fff' })); lu.position.set(.011, .013, ro * .97); gl.add(lu); compatta(gl);
      const pg = new T.SphereGeometry(ro * 1.09, 24, 10, 0, 6.2832, 0, Math.PI / 2), pl = pezzo(pg, scuraP.clone().lerp(rosa, .2), MAT.pelle); pl.userData.tieni = true; pl.rotation.x = -.72; oc.add(pl); const pb = pl.clone(); pb.rotation.x = Math.PI + .62; pb.userData.tieni = true; oc.add(pb);
      const cg = tubo(Array.from({ length: 9 }, (_, i) => { const a = .25 + i / 8 * (Math.PI - .5); return [Math.cos(a) * ro * 1.1, 0, Math.sin(a) * ro * 1.1]; }), t => (o.donna ? .0042 : .0024) * (.5 + Math.sin(t * 3.1)), { n: 14, m: 6 }); const ci = pezzo(cg, '#1c0f0a', MAT.capelli); pl.add(ci); if (o.donna) for (let i = 0; i < 3; i++) { const a = s > 0 ? .3 + i * .22 : Math.PI - .3 - i * .22; ci.parent.add(pezzo(tubo([[Math.cos(a) * ro * 1.08, 0, Math.sin(a) * ro * 1.08], [Math.cos(a) * ro * 1.28, .006, Math.sin(a) * ro * 1.25], [Math.cos(a) * ro * 1.42, .017, Math.sin(a) * ro * 1.32]], t => .0025 * (1.1 - t), { n: 5, m: 5 }), '#1c0f0a', MAT.capelli)); }
      this.occhi.push(gl); this.palp.push(pl);
      const so = new T.Group(); so.userData.tieni = true; const sp = B || o.donna ? .0062 : .0098; so.add(pezzo(tubo([su(s * .16, .375, 1.03), su(s * .34, .435, 1.04), su(s * .54, .35, 1.03)], t => sp * (.45 + Math.sin(.5 + t * 2.4)), { n: 12, m: 8, piatto: .6 }), C(o.capelli).multiplyScalar(.75), MAT.capelli)); te.add(so); (this.sopr ||= []).push(so);
    }
    // bocca chiusa sorridente e bocca aperta
    const lab = o.donna ? C('#c2433c') : pel.clone().lerp(C('#b0443a'), .55), y0 = -.47, arco = (dy, k) => [-1, -.6, -.2, .2, .6, 1].map(u => su(u * .235, y0 + dy + .085 * u * u, k)); const bc = this.chiusa = new T.Group(); bc.userData.tieni = true; te.add(bc);
    bc.add(pezzo(tubo(arco(.012, 1.008), t => .0068 * (.25 + Math.sin(t * 3.1416)), { n: 18 }), lab, MAT.pelle), pezzo(tubo(arco(-.034, 1.004), t => .0085 * Math.max(0, Math.sin(t * 3.1416)) ** .8 + .0005, { n: 18 }), lab.clone().lerp(pel, .15), MAT.pelle), pezzo(tubo(arco(-.011, 1.018), t => .0026 * (.4 + Math.sin(t * 3.1416)), { n: 18, m: 5 }), '#5a1c18', MAT.pelle)); compatta(bc);
    const ba = this.aperta = new T.Group(); ba.userData.tieni = true; const bp = su(0, y0 - .01); ba.position.copy(bp); ba.rotation.x = .42; te.add(ba); ba.add(pezzo(palla(24, 16, d => V(d.x * .042, d.y * (d.y > 0 ? .014 : .034), d.z * .012)), '#54130f', MAT.pelle), pezzo(palla(20, 10, d => V(d.x * .034, d.y * .0065 + .007, d.z * .0135)), '#fffdf5', MAT.lucido), pezzo(palla(18, 10, d => V(d.x * .024, d.y * .011 - .021, d.z * .0135)), '#d8584e', MAT.pelle)); ba.add(pezzo(tubo(Array.from({ length: 15 }, (_, i) => { const a = i / 14 * 6.2832; return [Math.cos(a) * .0425, Math.sin(a) * (Math.sin(a) > 0 ? .0145 : .0345), .003]; }), .0052, { n: 30 }), lab, MAT.pelle)); compatta(ba); ba.visible = false;
    this.pettina(te, sf, su, o); 
    // braccia con gomito e mani
    const lm = o.manica || o.maglia || '#fff', mM = o.stoffa ? STOFFE[o.stoffa]() : MAT.stoffa, g1 = o.donna ? .84 : B ? .92 : 1; this.br = []; this.ga = [];
    for (const s of [-1, 1]) {
      const b = new T.Group(); b.position.set(s * .172 * w, .452, 0); co.add(b); b.add(pezzo(loft([[-.275, .043 * g1, .043 * g1], [-.2, .049 * g1, .049 * g1], [-.08, .056 * g1, .058 * g1], [-.015, .058 * g1, .062 * g1, s * -.004], [.025, .046, .053, s * -.014], [.05, .02, .03, s * -.03]]), lm, mM));
      const a = new T.Group(); a.position.y = -.262; b.add(a); b.avam = a; if (o.corte) { a.add(pezzo(loft([[-.23, .024 * g1, .021 * g1], [-.12, .036 * g1, .035 * g1], [0, .039 * g1, .039 * g1], [.03, .03, .03]]), pel, MAT.pelle)); const ri = new T.TorusGeometry(.043 * g1, .009, 8, 20); ri.rotateX(Math.PI / 2); b.add(pezzo(ri, lm, mM, 0, -.262)); } else { a.add(pezzo(loft([[-.225, .032 * g1, .032 * g1], [-.21, .035 * g1, .035 * g1], [-.1, .043 * g1, .043 * g1], [0, .043 * g1, .043 * g1], [.03, .032, .032]]), lm, mM)); const po = new T.TorusGeometry(.031 * g1, .0085, 8, 20); po.rotateX(Math.PI / 2); a.add(pezzo(po, o.bordo || lm, MAT.stoffa, 0, -.222)); }
      const m = new T.Group(); m.position.y = -.232; m.scale.setScalar(B ? 1.12 : o.donna ? .92 : 1.08); m.add(pezzo(loft([[-.088, .034, .012, 0, .004], [-.06, .037, .0165], [-.025, .03, .0175], [.012, .021, .018]], { n: 18 }), pel, MAT.pelle)); for (let i = 0; i < 4; i++) { const x = (i - 1.5) * .0178, l = [.052, .06, .056, .044][s > 0 ? i : 3 - i]; m.add(pezzo(tubo([[x, -.078, .004], [x * 1.08, -.085 - l * .5, .009], [x * 1.05, -.082 - l, .024]], t => .0092 * (1 - .22 * t), { n: 7, m: 8 }), pel, MAT.pelle), pezzo(new T.SphereGeometry(.0074, 8, 6), pel, MAT.pelle, x * 1.05, -.082 - l, .024)); } m.add(pezzo(tubo([[-s * .024, -.022, .006], [-s * .046, -.05, .017], [-s * .045, -.083, .028]], t => .0112 * (1 - .25 * t), { n: 7, m: 8 }), pel, MAT.pelle), pezzo(new T.SphereGeometry(.0085, 8, 6), pel, MAT.pelle, -s * .045, -.083, .028)); a.add(m); b.mano = m; this.br.push(b);
      if (!o.gambe) continue;
      const mg = o.stoffaG ? STOFFE[o.stoffaG]() : MAT.stoffa, cg = o.pantaloni || '#fff', nuda = o.gonna, L = new T.Group(); L.position.set(s * .085, 0, 0); co.add(L); L.add(pezzo(loft([[-.43, .052, .055], [-.3, .063, .066], [-.12, .08, .085], [0, .087, .098], [.07, .075, .09]]), nuda ? pel : cg, nuda ? MAT.pelle : mg));
      const st = new T.Group(); st.position.y = -.42; L.add(st); L.stinco = st; st.add(pezzo(nuda ? loft([[-.4, .031, .034], [-.3, .035, .038], [-.14, .049, .054, 0, -.008], [0, .047, .05], [.04, .04, .045]]) : loft([[-.395, .058, .064], [-.37, .056, .061], [-.2, .056, .06, 0, -.004], [0, .053, .056], [.04, .044, .048]]), nuda ? pel : cg, nuda ? MAT.pelle : mg));
      const ca = o.scarpe || '#4a2c1a', sg = loft([[-.075, .02, .02], [-.06, .036, .042], [0, .041, .047], [.06, .045, .038], [.12, .047, .031], [.165, .038, .024], [.185, .012, .01]], { n: 22 }); sg.rotateX(Math.PI / 2); st.add(pezzo(sg, ca, MAT.cuoio, 0, -.398, .012)); const su2 = loft([[-.08, .03, .009, 0, 0, 3], [-.05, .043, .01, 0, 0, 3], [.12, .051, .01, 0, 0, 3], [.185, .02, .009, 0, 0, 3]], { n: 20 }); su2.rotateX(Math.PI / 2); st.add(pezzo(su2, C(ca).multiplyScalar(.45), MAT.cuoio, 0, -.43, .012)); if (o.stivali) st.add(pezzo(loft([[-.39, .056, .062], [-.25, .064, .069], [-.1, .071, .075], [-.09, .073, .077]]), ca, MAT.cuoio)); this.ga.push(L);
    }
    if (o.gonna) { const go = this.gonna = new T.Group(); go.userData.tieni = true; go.add(pezzo(loft([[-.42, .245, .225], [-.3, .222, .2], [-.12, .188, .158], [.02, .172, .132], [.13, .137, .108]], { n: 60, onda: (a, t) => 1 + .05 * (1 - t) ** 1.4 * Math.sin(a * 11) }), '#fff', mBu)); co.add(go); }
  }
  pettina(te, sf, su, o) {
    const c = C(o.capelli), ch = c.clone().lerp(C('#ffd9a0'), .22), st = o.taglio || 0, col = p => { const a = Math.atan2(p.x, p.z), k = .5 + .5 * Math.sin(a * 31 + p.y * 40); return c.clone().multiplyScalar(.72).lerp(ch, k * .55); }, lungo = st === 'lungo', K = MAT.capelli;
    const nuca = lungo ? -.8 : -.42; te.add(pezzo(palla(60, 38, d => { const a = Math.atan2(d.x, d.z), f = Math.abs(a) / Math.PI, linea = f < .32 ? lerp(.56, .3, f / .32) : f < .5 ? lerp(.3, -.12, (f - .32) / .18) : lerp(-.12, nuca, liscio(.5, .72, f)), k = liscio(linea - .05, linea + .06, d.y), p = sf(d), vol = (st === 'corto' ? 1.05 : 1.085) + .05 * Math.max(0, d.y); return p.multiplyScalar(lerp(.94, vol + .012 * Math.sin(a * 31 + d.y * 9), k)); }), col, K));
    const cio = (pt, r, pia = .55) => te.add(pezzo(tubo(pt, t => r * Math.sin(.35 + t * 2.75) ** .8 + .0008, { n: 14, m: 8, piatto: pia }), p => col(p).lerp(ch, .15), K)), S = (x, y, k) => su(x, y, k);
    if (st === 'lungo') { // riga di lato, ciuffo morbido, chignon
      for (let i = 0; i < 6; i++) cio([S(.22 - i * .03, .9, 1.1), S(-.12 - i * .1, .72 - i * .03, 1.17), S(-.5 - i * .05, .38 - i * .05, 1.13), S(-.8 - i * .015, -.02 - i * .07, 1.1)], .026); for (let i = 0; i < 4; i++) cio([S(.2 + i * .03, .9, 1.1), S(.5 + i * .04, .62, 1.15), S(.8 + i * .01, .22, 1.11), S(.9, -.12 - i * .06, 1.08)], .024);
      for (const s of [-1, 1]) cio([[s * .148, .02, .05], [s * .163, -.07, .052], [s * .145, -.15, .06], [s * .152, -.2, .066]], .013, .7); te.add(pezzo(palla(40, 30, d => V(d.x * .078, d.y * .07, d.z * .066).multiplyScalar(1 + .05 * Math.sin(Math.atan2(d.y, d.x) * 3 + d.z * 14))), p => col(p.clone().multiplyScalar(2)), K, 0, .1, -.175)); const el = new T.TorusGeometry(.05, .011, 8, 24); te.add(pezzo(el, '#d8433a', MAT.stoffa, 0, .085, -.135));
    } else if (st === 'corto') { for (let i = 0; i < 9; i++) { const x = -.42 + i * .1; cio([S(x * .8, .93, 1.05), S(x, .74, 1.17), S(x + .12, .52, 1.13)], .023); } }
    else if (st === 'spettinato') { for (let i = 0; i < 13; i++) { const x = -.6 + i * .1, k = Math.sin(i * 5.1); cio([S(x * .6, .92, 1.05), S(x * .95 + k * .04, .7 + k * .05, 1.19 + .03 * k), S(x * 1.05 + k * .09, .42 + k * .07, 1.12 + .03 * Math.cos(i * 3))], .024); } for (let i = 0; i < 6; i++) { const a = i * 1.05; cio([[Math.cos(a) * .03, .165, Math.sin(a) * .03 - .02], [Math.cos(a) * .07, .205, Math.sin(a) * .07 - .02], [Math.cos(a) * .115, .19, Math.sin(a) * .11 - .02]], .017); } }
    else if (st === 'codini') { for (let i = 0; i < 9; i++) { const x = -.44 + i * .11; cio([S(x * .5, .93, 1.05), S(x * .9, .7, 1.14), S(x, .4, 1.09)], .025); } for (const s of [-1, 1]) { const el = new T.TorusGeometry(.022, .009, 8, 18); el.rotateY(Math.PI / 2); el.rotateZ(-s * .3); te.add(pezzo(el, '#e8453a', MAT.stoffa, s * .165, .06, -.04)); for (let i = 0; i < 6; i++) { const a = i * 1.05; cio([[s * .16, .06, -.04], [s * (.21 + .014 * Math.cos(a)), .045 + .02 * Math.sin(a), -.04 + .024 * Math.cos(a)], [s * (.225 + .018 * Math.cos(a)), -.04, -.035 + .03 * Math.sin(a)], [s * .205, -.125 - .012 * i % .03, -.03 + .01 * Math.sin(a)]], .021, .8); } } }
    if (o.barba) { te.add(pezzo(palla(52, 34, d => { const a = Math.abs(Math.atan2(d.x, d.z)), k = liscio(1.62, 1.45, a) * liscio(-.2 - .2 * liscio(.9, .3, a), -.3 - .24 * liscio(.9, .3, a), d.y) * (1 - vic(d, 0, -.47, .88, .16)), p = sf(d); return p.multiplyScalar(lerp(.95, 1.055 + .01 * Math.sin(d.x * 60 + d.y * 50), k)); }), p => col(p).multiplyScalar(.9), K)); }
    if (o.barba || o.baffi) for (const s of [-1, 1]) for (let i = 0; i < (o.baffi ? 4 : 2); i++) cio([S(s * .015, -.31 - i * .012, 1.03), S(s * .13, -.33 - i * .025, 1.075 + (o.baffi ? .03 : 0)), S(s * .25, -.4 - i * .015, 1.05), o.baffi ? S(s * .33, -.37, 1.06) : S(s * .28, -.48, 1.03)], o.baffi ? .0145 : .009, .7);
  }
  // espressione: 'riso', 'aperta', 'urlo', 'mastica'
  viso(dt, e = 'riso') {
    this.batti += dt; const q = this.batti % 3.6, ch = q < .16 ? Math.sin(q / .16 * Math.PI) : 0, urlo = e === 'urlo'; for (const p of this.palp) p.rotation.x = lerp(urlo ? -1.1 : -.72, 1.35, ch); this.sopr.forEach((s, i) => { s.position.y = lerp(s.position.y, urlo ? .024 : e === 'aperta' ? .01 : 0, .2); s.rotation.z = urlo ? (i ? -1 : 1) * .07 : 0; });
    const ap = urlo || e === 'aperta'; this.aperta.visible = ap; this.chiusa.visible = !ap; if (urlo) this.aperta.scale.set(.82, 1.45 + .12 * Math.sin(this.batti * 30), 1); else this.aperta.scale.set(1, .8 + .25 * Math.sin(this.batti * 9), 1); if (e === 'mastica') { const k = Math.sin(this.batti * 7.5); this.chiusa.scale.set(1 - .1 * k, 1, 1); this.chiusa.position.y = -.003 * k; } else { this.chiusa.scale.set(1, 1, 1); this.chiusa.position.y = 0; }
    const g = Math.sin(this.batti * .7) * .16; this.occhi.forEach(o => { o.rotation.y = g; o.rotation.x = urlo ? 0 : this.giu || 0; });
  }
}

// ---------- abitanti: 0 mamma, 1 papà, 2 figlio
const FAM = [
  { donna: true, gonna: true, stoffa: 'fiori', manica: '#ffffff', capelli: '#7a3b1c', occhi: '#3f7a4a', taglio: 'lungo', corte: true, pelle: '#f3c3a2', scarpe: '#8a2f28', bordo: '#f6e6d0' },
  { stoffa: 'scozzese', stoffaG: 'jeans', capelli: '#3b2415', occhi: '#5a3a1c', taglio: 'corto', barba: true, corte: true, colletto: '#a5352b', pelle: '#e3a681', pancia: .35, scarpe: '#5a341c' },
  { bimbo: 1, stoffa: 'righe', stoffaG: 'jeans', capelli: '#b5702c', occhi: '#3b78a8', taglio: 'spettinato', pelle: '#f6c9aa', scarpe: '#c23a30', bordo: '#2f7a8c' }
];
// in città un po' più eleganti, nella metropoli da gran sera
const FAM2 = [
  { donna: true, gonna: true, stoffa: 'puntini', manica: '#27395c', capelli: '#4a2c1c', occhi: '#3f7a4a', taglio: 'lungo', pelle: '#f3c3a2', scarpe: '#1f2434', bordo: '#f2e9da' },
  { stoffa: 'gessato', manica: '#3a4a66', pantaloni: '#55585f', capelli: '#2c1c12', occhi: '#5a3a1c', taglio: 'corto', barba: true, colletto: '#f6f4ee', pelle: '#e3a681', pancia: .15, scarpe: '#3a2215', bordo: '#f6f4ee' },
  { bimbo: 1, maglia: '#4f7f9a', stoffa: 'maglia', pantaloni: '#b9a27c', capelli: '#b5702c', occhi: '#3b78a8', taglio: 'corto', colletto: '#f6f4ee', pelle: '#f6c9aa', scarpe: '#5a3420', bordo: '#f6f4ee' }
], FAM3 = [
  { donna: true, gonna: true, stoffa: 'seta', manica: '#f3c3a2', corte: true, capelli: '#2a1710', occhi: '#3f7a4a', taglio: 'lungo', pelle: '#f3c3a2', scarpe: '#c9a24a', bordo: '#d9b04a' },
  { stoffa: 'smoking', manica: '#1b1c22', pantaloni: '#1b1c22', capelli: '#2c1c12', occhi: '#5a3a1c', taglio: 'corto', barba: true, colletto: '#ffffff', pelle: '#e3a681', pancia: .1, scarpe: '#101014', bordo: '#ffffff' },
  { bimbo: 1, maglia: '#1f2a44', stoffa: 'maglia', pantaloni: '#3a3f4a', capelli: '#b5702c', occhi: '#3b78a8', taglio: 'corto', colletto: '#ffffff', pelle: '#f6c9aa', scarpe: '#17181c', bordo: '#ffffff' }
];
export class Abitante extends Umano {
  constructor(t, stile = 0) {
    super([FAM, FAM2, FAM3][stile][t]); this.t = t; if (stile) this.accessori(t, stile); if (t === 0) { const gr = pezzo(loft([[-.34, .15, .012, 0, 0, 5], [-.1, .125, .012, 0, 0, 5], [.1, .092, .012, 0, 0, 5]], { n: 30 }), '#fbf1dd', MAT.stoffa, 0, 0, .148); gr.rotation.x = -.2; if (!stile) this.gonna.add(gr); compatta(this.gonna); const lp = loft([[-.12, .185, .13], [.05, .188, .125], [.25, .182, .105], [.42, .17, .085], [.45, .16, .075]], { n: 48, onda: a => 1 + .025 * Math.sin(a * 9) }); lp.rotateX(Math.PI / 2); this.grembo = pezzo(lp, '#fff', STOFFE[['fiori', 'puntini', 'seta'][stile]](), 0, .01, .02); this.grembo.userData.tieni = true; this.grembo.visible = false; this.corpo.add(this.grembo); }
    if (t === 1 && stile < 2) { const ci = new T.TorusGeometry(.172, .017, 8, 32); ci.rotateX(Math.PI / 2); ci.scale(1.03, 1, .84); this.corpo.add(pezzo(ci, '#4a2c16', MAT.cuoio, 0, -.02, .012), pezzo(new T.BoxGeometry(.045, .038, .012), '#d9b04a', MAT.metallo, 0, -.02, .166)); for (let i = 0; i < 5; i++) this.corpo.add(pezzo(new T.SphereGeometry(.007, 8, 6), '#f0e6d0', MAT.lucido, 0, .06 + i * .085, .163 - i * i * .0025)); }
    compatta(this.corpo); this.root.scale.setScalar([.93, .985, .66][t]);
  }
  accessori(t, stile) { // filo di perle, cravatta o papillon
    const co = this.corpo, sera = stile > 1;
    if (t === 0) { for (let i = 0; i < 17; i++) { const a = -1.9 + i * 3.8 / 16; co.add(pezzo(new T.SphereGeometry(sera ? .0095 : .0075, 10, 8), sera ? '#f3dc96' : '#fbf6ec', sera ? MAT.metallo : MAT.lucido, Math.sin(a) * .078, .525 - .03 * Math.max(0, Math.cos(a)), .012 + Math.cos(a) * .078)); } }
    else if (sera && t === 1) { co.add(pezzo(loft([[.2, .012, .004, 0, .15], [.34, .045, .006, 0, .139], [.49, .052, .006, 0, .092]], { n: 18 }), '#ffffff', MAT.stoffa)); for (const s of [-1, 1]) { const f = pezzo(loft([[0, .006, .008], [.03, .02, .011], [.045, .021, .011], [.05, .012, .008]], { n: 16 }), '#101014', MAT.lucido, 0, .512, .104); f.rotation.z = -s * Math.PI / 2; co.add(f); } co.add(pezzo(new T.SphereGeometry(.011, 12, 8), '#101014', MAT.lucido, 0, .512, .11)); }
    else { const c = sera ? '#8a1f33' : t ? (t === 1 ? '#8c2f39' : '#2f4a66') : '#fff'; const P = t === 1 ? [[0, .505, .1], [0, .42, .134], [0, .3, .156], [0, .2, .16]] : [[0, .505, .084], [0, .42, .105], [0, .32, .114]]; if (t === 1 || sera) co.add(pezzo(tubo(P, u => (.016 + .013 * u) * (t === 1 ? 1 : .8), { n: 18, m: 10, piatto: .3 }), p => C(c).multiplyScalar(Math.sin(p.y * 190 + p.x * 90) > .6 ? 1.35 : 1), MAT.lucido)); if (t === 1) co.add(pezzo(new T.BoxGeometry(.042, .016, .006), '#f6f4ee', MAT.stoffa, -.095, .375, .118)); }
  }
  posa(dt, modo, chi) {
    if (modo === 'sbigottito') return this.sbigottito(dt, chi);
    const f = this.fase += dt * (modo === 'fuga' ? 13 : 3), s = Math.sin(f), [g0, g1] = this.ga, [b0, b1] = this.br, sp = modo === 'fuga';
    if (modo === 'siedi') { // prende un boccone dal piatto, lo porta alla bocca, mastica, chiacchiera
      const c = (f * .2 + this.t * .37) % 1, su = liscio(.1, .3, c) * (1 - liscio(.42, .6, c)), parla = this.t !== 1 && c > .8; this.viso(dt, c > .22 && c < .385 ? 'aperta' : parla ? 'aperta' : c > .42 && c < .8 ? 'mastica' : 'riso'); this.giu = su > .5 ? 0 : .22;
      this.seduto(); this.corpo.rotation.x = lerp(this.t === 2 ? .2 : .13, .05, su); this.testa.rotation.set(lerp(.2, .06, su), (parla ? (this.t ? -.3 : .5) : 0) * (1 - su), Math.sin(f * .6) * .03 * (1 - su)); if (this.fork) this.fork.userData.boccone.visible = c > .08 && c < .385; this.posata(su, c < .1 || c > .9 ? Math.sin(f * 5) : 0); return;
    }
    this.br[0].mano.rotation.set(0, 0, 0); this.br[1].mano.rotation.set(0, 0, 0);
    this.giu = 0; this.viso(dt, sp ? 'urlo' : 'aperta'); if (this.gonna) { this.gonna.visible = true; this.grembo.visible = false; } this.corpo.position.y = .86 + (sp ? Math.abs(s) * .07 : 0); this.corpo.rotation.x = sp ? .14 : 0; const k = sp ? .95 : 0;
    g0.rotation.set(s * k, 0, 0); g1.rotation.set(-s * k, 0, 0); g0.stinco.rotation.x = sp ? .55 + .55 * Math.cos(f) : 0; g1.stinco.rotation.x = sp ? .55 - .55 * Math.cos(f) : 0; if (this.gonna) this.gonna.rotation.x = s * .06 * k;
    if (sp) { b0.rotation.set(-2.85 + Math.sin(f * 1.3) * .3, 0, -.4); b1.rotation.set(-2.85 - Math.sin(f * 1.3) * .3, 0, .4); b0.avam.rotation.set(-.4, 0, 0); b1.avam.rotation.set(-.4, 0, 0); this.testa.rotation.set(-.12, Math.sin(f * .5) * .3, 0); }
    else { b0.rotation.set(.05, 0, -.1); b0.avam.rotation.set(-.25, 0, 0); b1.rotation.set(-1.15, 0, .28); b1.avam.rotation.set(-.8 + Math.sin(f * 2.6) * .5, 0, 0); this.testa.rotation.set(.2, 0, Math.sin(f) * .06); } // invita a entrare
  }
}

Abitante.prototype.sbigottito = function (dt, chi) { // resta con la forchetta a mezz'aria e segue il procione con lo sguardo
  this.fase += dt; this.viso(dt * .4, 'urlo'); this.aperta.scale.set(.72, 1.05, 1); this.seduto(); this.corpo.rotation.x = -.03; if (this.fork) this.fork.userData.boccone.visible = true;
  const v = SG1.copy(chi); this.root.parent.updateMatrixWorld(); this.root.worldToLocal(v); const a = lim(Math.atan2(v.x, v.z), -1.35, 1.35), y = lerp(this.testa.rotation.y, a, Math.min(1, dt * 5)); this.testa.rotation.set(0, 0, 0); this.posata(.52, 0); this.testa.rotation.set(.16, y, Math.sin(this.fase * 9) * .01);
};
Abitante.prototype.seduto = function () {
  this.corpo.position.y = .47 / this.root.scale.y; for (const [g, k] of [[this.ga[0], -1], [this.ga[1], 1]]) { g.rotation.set(-1.52, 0, k * .1); g.stinco.rotation.x = 1.5; } if (this.gonna) { this.gonna.visible = false; this.grembo.visible = true; }
  const b0 = this.br[0], ap = this.t === 2 ? .28 : 0; b0.rotation.set(-.62 - ap, .25, .1); b0.avam.rotation.set(-1.0, 0, .35);
};
// Braccio destro: la punta della forchetta va dal piatto (0) alla bocca (1); spalla, gomito e polso si calcolano di conseguenza.
const base = (z, y) => { const c = z.clone().normalize(), b = y.clone().addScaledVector(c, -y.dot(c)).normalize(), a = new T.Vector3().crossVectors(b, c); return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(a, b, c)); };
Abitante.prototype.posata = function (su, giro) {
  const b = this.br[1], F = this.fork; if (!F || !this.piatto) return; if (!this.ik) { const k = V(0, 0, 1).applyEuler(F.rotation), q = base(k, V(0, -1, 0)).invert(); this.ik = { bocca: base(V(-.42, .2, -.9), V(-.5, .72, .3)).multiply(q), piatto: base(V(-.18, -.72, .55), V(-.1, -.15, 1)).multiply(q), punta: V(0, 0, .143).multiplyScalar(F.scale.x).applyEuler(F.rotation).add(F.position).multiplyScalar(b.mano.scale.x) }; }
  this.root.updateWorldMatrix(true, false); this.corpo.updateMatrix(); this.corpo.matrixWorld.multiplyMatrices(this.root.matrixWorld, this.corpo.matrix); const te = this.testa, M = V(0, .002, .022).add(this.aperta.position).multiplyScalar(te.scale.x).applyEuler(te.rotation).add(te.position), P = this.corpo.worldToLocal(this.piatto.clone()); P.x += .012 * giro; P.y += .006 * Math.abs(giro);
  const punta = P.lerp(M, su); punta.z += Math.sin(su * Math.PI) * .06; const Q = this.ik.piatto.clone().slerp(this.ik.bocca, su); piega(b, punta.sub(this.ik.punta.clone().applyQuaternion(Q)), Q, V(.75, -1, -.15)); this.poggia();
};
// spalla, gomito e polso perché la mano arrivi in W con l'orientamento Q (nello spazio del busto)
function piega(b, W, Q, polo) {
  const L1 = .262, L2 = .232, S = b.position, d = W.clone().sub(S); let l = d.length(); const max = (L1 + L2) * .985; if (l > max) { d.multiplyScalar(max / l); l = max; }
  const n = d.clone().normalize(), x = (L1 * L1 - L2 * L2 + l * l) / (2 * l), h = Math.sqrt(Math.max(0, L1 * L1 - x * x)); polo.addScaledVector(n, -polo.dot(n)).normalize(); const E = n.clone().multiplyScalar(x).addScaledVector(polo, h), u = E.clone().normalize(), f = d.clone().sub(E).normalize(), c = lim(u.dot(f), -1, 1), z = f.clone().addScaledVector(u, -c).normalize(), y = u.clone().negate();
  b.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(new T.Vector3().crossVectors(y, z), y, z)); b.avam.rotation.set(-Math.acos(c), 0, 0); b.mano.quaternion.copy(b.quaternion).multiply(b.avam.quaternion).invert().multiply(Q);
}
// la mano libera sta appoggiata sulla tovaglia, a palmo in giù, accanto al piatto
Abitante.prototype.poggia = function () {
  const b = this.br[0], k = this.root.scale.x, bimbo = this.t === 2, W = V((bimbo ? -.19 : -.255) / k, (.772 - this.root.position.y) / k + .019 * b.mano.scale.x, (bimbo ? .235 : .385) / k), inv = this.corpo.quaternion.clone().invert(); W.sub(this.corpo.position).applyQuaternion(inv);
  piega(b, W, inv.multiply(base(V(0, -1, .1), V(-.22, -.1, -1))), V(-1, -.25, -.45));
};
const SG1 = V();
// chi passeggia, chi lavora al computer, chi resta di sasso
Abitante.prototype.passeggia = function (dt, v) {
  const f = this.fase += dt * (v ? 7.5 : 2), s = Math.sin(f) * (v ? .5 : 0), [g0, g1] = this.ga, [b0, b1] = this.br; this.giu = 0; this.viso(dt, 'riso'); if (this.gonna) { this.gonna.visible = true; this.grembo.visible = false; this.gonna.rotation.x = s * .05; } this.corpo.position.y = .86 + Math.abs(s) * .03; this.corpo.rotation.x = 0; g0.rotation.set(s, 0, 0); g1.rotation.set(-s, 0, 0); g0.stinco.rotation.x = v ? .25 - .25 * Math.cos(f) : 0; g1.stinco.rotation.x = v ? .25 + .25 * Math.cos(f) : 0; b0.rotation.set(-s * .8 + .03, 0, -.08); b1.rotation.set(s * .8 + .03, 0, .08); b0.avam.rotation.set(-.2, 0, 0); b1.avam.rotation.set(-.2, 0, 0); for (const b of this.br) b.mano.rotation.set(0, 0, 0); this.testa.rotation.set(0, v ? 0 : Math.sin(f * .5) * .12, 0);
};
Abitante.prototype.guardalo = function (dt, chi, tr = 0) { const v = SG1.copy(chi); this.root.updateWorldMatrix(true, false); this.root.worldToLocal(v); const a = lim(Math.atan2(v.x, v.z), -1.4, 1.4), y = lerp(this.testa.rotation.y, a, Math.min(1, dt * 5)); this.testa.rotation.set(.16, y, tr); };
Abitante.prototype.stupore = function (dt, chi, si) { // in piedi: bocca aperta e mani alle guance
  this.passeggia(dt, 0); this.sgo = lerp(this.sgo || 0, si ? 1 : 0, Math.min(1, dt * 5)); const k = this.sgo; if (k < .03) return; this.viso(0, 'urlo'); const [b0, b1] = this.br; b0.rotation.set(-.95 * k, 0, .28 * k - .08); b1.rotation.set(-.95 * k, 0, -.28 * k + .08); b0.avam.rotation.set(-1.55 * k - .2, 0, 0); b1.avam.rotation.set(-1.55 * k - .2, 0, 0); if (chi) this.guardalo(dt, chi, Math.sin(this.fase * 9) * .012);
};
Abitante.prototype.dona = function (dt, u) { // porge uno spuntino, sorridendo
  this.viso(0, 'riso'); this.giu = .2; const b = this.br[1]; b.rotation.set(lerp(b.rotation.x, -1.05, u), 0, lerp(b.rotation.z, .05, u)); b.avam.rotation.set(lerp(b.avam.rotation.x, -.25, u), 0, 0); this.testa.rotation.set(.3 * u, 0, .1 * u); this.corpo.rotation.x = .1 + .2 * u;
};
// porta la mano di un braccio in un punto del mondo: spalla e gomito si piegano di conseguenza
const RG = { d: new T.Vector3(), y: new T.Vector3(0, 1, 0), q: new T.Quaternion(), r: new T.Quaternion(), x: new T.Vector3(1, 0, 0) };
function raggiunge(b, corpo, punto, u) {
  const d = corpo.worldToLocal(RG.d.copy(punto)).sub(b.position), L1 = b.avam.position.length(), L2 = b.mano.position.length() + .055, l = Math.min(Math.max(d.length(), Math.abs(L1 - L2) + .02), L1 + L2 - .004), al = Math.acos((L1 * L1 + l * l - L2 * L2) / (2 * L1 * l)), be = Math.PI - Math.acos((L1 * L1 + L2 * L2 - l * l) / (2 * L1 * L2));
  d.normalize(); RG.q.setFromAxisAngle(RG.y, Math.atan2(d.x, d.z)).multiply(RG.r.setFromAxisAngle(RG.x, al - Math.acos(Math.max(-1, Math.min(1, -d.y))))); b.quaternion.slerp(RG.q, u); b.avam.rotation.set(lerp(b.avam.rotation.x, -be, u), 0, lerp(b.avam.rotation.z, 0, u)); b.mano.rotation.set(.35 * u, Math.PI * u, 0, 'YXZ'); // palmo in giù
}
Abitante.prototype.coccola = function (dt, u, capo, piedi) { // in ginocchio, una mano accarezza il capo e l'altra tiene la guancia
  const f = this.fase += dt * 5; this.viso(dt, 'aperta'); this.giu = .45; if (this.gonna) { this.gonna.visible = u < .3; this.grembo.visible = u >= .3; } const [g0, g1] = this.ga, [b0, b1] = this.br; this.corpo.position.y = lerp(.86, .47, u); this.corpo.rotation.x = .38 * u; g0.rotation.set(-1.75 * u, 0, -.14); g1.rotation.set(-.35 * u, 0, .1); g0.stinco.rotation.x = 1.45 * u; g1.stinco.rotation.x = 1.9 * u; const s = Math.sin(f), c = Math.cos(f); b0.rotation.set(-1.0 * u + s * .14, 0, .12 * u); b0.avam.rotation.set(-.5 * u - s * .2, 0, .25 * u); b1.rotation.set(-1.0 * u + c * .14, 0, -.12 * u); b1.avam.rotation.set(-.5 * u - c * .2, 0, -.25 * u); this.testa.rotation.set(.3 * u, 0, Math.sin(f * .4) * .14);
  if (piedi) { this.corpo.position.y = .86 - .05 * u; this.corpo.rotation.x = .3 * u; g0.rotation.set(-.42 * u, 0, -.06); g1.rotation.set(-.2 * u, 0, .06); g0.stinco.rotation.x = .3 * u; g1.stinco.rotation.x = .12 * u; } // un bambino ci arriva chinandosi
  if (capo) { const k = Math.sin(f * .62), a = this.root.rotation.y, fx = Math.sin(a), fz = Math.cos(a), P = new T.Vector3(); this.corpo.updateWorldMatrix(true, false); // carezze dalla fronte alla nuca
    raggiunge(b1, this.corpo, P.set(capo.x + fx * .09 * k - fz * .02, capo.y + .06 + .03 * (1 - k * k) - .025 * k, capo.z + fz * .09 * k + fx * .02), u); raggiunge(b0, this.corpo, P.set(capo.x + fz * .15 - fx * .03, capo.y - .15 + .012 * k, capo.z - fx * .15 - fz * .03), u); }
};
Abitante.prototype.computer = function (dt, chi, si) { // batte sui tasti; quando vede il procione resta sbigottito
  const f = this.fase += dt * 3; this.seduto(); this.sgo = lerp(this.sgo || 0, si ? 1 : 0, Math.min(1, dt * 6)); const k = this.sgo, [b0, b1] = this.br; this.giu = .2 * (1 - k); this.viso(dt * (1 - .6 * k), k > .5 ? 'urlo' : 'riso'); this.corpo.rotation.x = .1 - .16 * k; for (const [b, s] of [[b0, -1], [b1, 1]]) { b.mano.rotation.set(0, 0, 0); const d = Math.sin(f * 5 + s) * .05 * (1 - k); b.rotation.set(lerp(-.55 + d, -1.0, k), s * -.12, s * (.06 + .12 * k)); b.avam.rotation.set(lerp(-1.02 - d, -1.45, k), 0, s * -.12); } if (k > .05 && chi) this.guardalo(dt, chi, Math.sin(this.fase * 3) * .012 * k); else this.testa.rotation.set(.12, Math.sin(f * .3) * .12, 0);
};
// ---------- guardia robot della metropoli: busto bianco, visiera luminosa, una ruota sola
export class RobotGuardia {
  constructor() {
    const r = this.root = new T.Group(), co = this.corpo = new T.Group(), W = '#f1f3f4', B = '#1f3f7a', N = '#15181c', AC = new T.MeshBasicMaterial({ color: '#39e0ff', toneMapped: false }); this.robot = true; this.cattura = 0; this.fase = Math.random() * 6; r.add(co); co.position.y = .34;
    co.add(pezzo(loft([[0, .12, .12], [.1, .17, .16], [.34, .13, .12], [.42, .11, .1]], { n: 36 }), N, MAT.lucido), pezzo(loft([[.4, .13, .11, 0, 0, 3], [.5, .2, .15, 0, 0, 3.4], [.78, .245, .17, 0, .01, 3.6], [.92, .2, .14, 0, 0, 3], [.96, .08, .07]], { n: 48 }), p => C(p.y < .58 ? B : W), MAT.lucido), pezzo(loft([[.94, .05, .05], [1.04, .05, .05]]), N, MAT.lucido), pezzo(new T.BoxGeometry(.2, .045, .01), B, MAT.lucido, 0, .83, .178)); for (let i = 0; i < 3; i++) { const l = new T.Mesh(new T.BoxGeometry(.035, .012, .01), AC); l.position.set(-.05 + i * .05, .7, .178); co.add(l); } { const s = new T.Mesh(new T.CircleGeometry(.035, 5), new T.MeshBasicMaterial({ color: '#ffd257' })); s.position.set(-.13, .76, .172); s.rotation.y = -.25; co.add(s); }
    const te = this.testa = new T.Group(); te.position.y = 1.17; co.add(te); te.add(pezzo(loft([[-.13, .1, .1, 0, 0, 3], [-.08, .165, .15, 0, 0, 3.4], [.08, .17, .155, 0, 0, 3.4], [.15, .11, .1, 0, 0, 3], [.165, .03, .03]], { n: 44 }), W, MAT.lucido), pezzo(loft([[-.075, .14, .05, 0, .11, 4], [.075, .145, .05, 0, .113, 4]], { n: 36 }), '#0c0f13', MAT.lucido)); this.occhi = [-1, 1].map(s => { const o = new T.Mesh(new T.CapsuleGeometry(.017, .03, 4, 12), AC); o.position.set(s * .055, .012, .166); te.add(o); return o; }); const bo = this.bocca = new T.Mesh(new T.BoxGeometry(.07, .008, .006), AC); bo.position.set(0, -.045, .165); te.add(bo); for (const s of [-1, 1]) { const c = new T.CylinderGeometry(.05, .05, .03, 20); c.rotateZ(Math.PI / 2); te.add(pezzo(c, B, MAT.lucido, s * .175, .01, 0)); } te.add(pezzo(new T.CylinderGeometry(.006, .006, .12, 8), '#9aa0a3', MAT.metallo, .1, .2, 0)); this.luci = [-1, 1].map(s => { const l = new T.Mesh(new T.BoxGeometry(.07, .035, .06), new T.MeshBasicMaterial({ toneMapped: false })); l.position.set(s * .04, .18, 0); te.add(l); return l; });
    this.br = [-1, 1].map(s => { const b = new T.Group(); b.position.set(s * .27, .84, 0); co.add(b); b.add(pezzo(new T.SphereGeometry(.065, 18, 14), B, MAT.lucido), pezzo(loft([[-.24, .034, .034], [-.04, .042, .042]]), W, MAT.lucido)); const a = new T.Group(); a.position.y = -.26; b.add(a); b.avam = a; a.add(pezzo(new T.SphereGeometry(.045, 16, 12), N, MAT.lucido), pezzo(loft([[-.22, .034, .034], [-.16, .044, .044], [-.03, .036, .036]]), W, MAT.lucido)); const m = b.mano = new T.Group(); m.position.y = -.235; a.add(m); m.add(pezzo(new T.SphereGeometry(.036, 14, 10), N, MAT.lucido)); for (let i = 0; i < 3; i++) m.add(pezzo(tubo([[Math.cos(i * 2.1) * .02, -.02, Math.sin(i * 2.1) * .02], [Math.cos(i * 2.1) * .045, -.06, Math.sin(i * 2.1) * .045], [Math.cos(i * 2.1) * .02, -.1, Math.sin(i * 2.1) * .02]], .009, { n: 8, m: 7 }), '#8d949a', MAT.metallo)); return b; }); this.br[1].mano.add(retino());
    const ru = this.ruota = new T.Group(); ru.position.y = .27; r.add(ru); const t = new T.TorusGeometry(.19, .078, 14, 40); t.rotateY(Math.PI / 2); ru.add(pezzo(t, '#1b1d20', MAT.stoffa)); for (let i = 0; i < 5; i++) { const g = new T.BoxGeometry(.05, .3, .03); g.rotateX(i * Math.PI / 5); ru.add(pezzo(g, '#39a0c8', MAT.metallo)); } for (const s of [-1, 1]) r.add(pezzo(tubo([[s * .1, .27, 0], [s * .125, .4, 0], [s * .07, .5, 0]], .02, { n: 10, m: 8 }), W, MAT.lucido)); compatta(co); compatta(te); this.root.scale.setScalar(1.02);
  }
  posa(dt, v, cade = 0) {
    caduta(this.root, cade); this.fase += dt; const f = this.fase, c = Math.min(1, v / 4); this.ruota.rotation.x += (cade ? 14 : v / .27) * dt; this.cattura = Math.max(0, this.cattura - dt); const k = this.cattura > 0 ? Math.sin(Math.min(1, (1.2 - this.cattura) * 2.2) * Math.PI) : 0, [b0, b1] = this.br;
    this.corpo.rotation.set(.2 * c + k * .3, 0, Math.sin(f * 2.4) * .025 * (1 + c)); this.corpo.position.y = .34 + Math.sin(f * 3.1) * .008; this.testa.rotation.set(-.14 * c + .06, Math.sin(f * .8) * .45 * (1 - c), 0); const ch = f % 3.1 < .12; this.occhi.forEach(o => { o.scale.y = cade ? .3 : ch ? .15 : 1; o.rotation.z = cade ? .8 : 0; }); this.bocca.scale.x = cade || this.cattura > 0 ? .5 + .5 * Math.abs(Math.sin(f * 14)) : 1;
    if (cade) { b0.rotation.set(-2.3 + Math.sin(f * 15) * .4, 0, -.5); b1.rotation.set(-2 - Math.sin(f * 15) * .3, 0, .4); } else { b0.rotation.set(.1 + .35 * c, 0, -.16); b0.avam.rotation.x = -.5 - .4 * c; b1.rotation.set(-.35 - .15 * c - k * 1.1, 0, .12); b1.avam.rotation.x = -.35 - .2 * c; } const q = Math.floor(f * 5) % 2; this.luci.forEach((l, i) => l.material.color.set(i === q ? '#3a7aff' : '#14203a'));
  }
}
// ---------- chi sta al banco: pizza al taglio, bar, hot dog
const BANCO = { pizza: { maglia: '#fbfbf7', capelli: '#2c1c12', occhi: '#5a3a1c', taglio: 'corto', baffi: true, pelle: '#e6ab86', pancia: .8, colletto: '#fbfbf7', bordo: '#c8323a', pantaloni: '#3a3f44', scarpe: '#222' }, bar: { maglia: '#fbfbf7', capelli: '#5a3018', occhi: '#3f7a4a', taglio: 'corto', barba: true, pelle: '#eab892', colletto: '#fbfbf7', bordo: '#fbfbf7', pantaloni: '#1d1f24', scarpe: '#151515' }, hotdog: { maglia: '#d8323a', capelli: '#1f1510', occhi: '#3a2413', taglio: 'corto', pelle: '#9a6444', pancia: .5, colletto: '#fbfbf7', bordo: '#fbfbf7', pantaloni: '#2f4a66', scarpe: '#222' } };
export class Negoziante extends Umano {
  constructor(tipo) {
    super(BANCO[tipo]); const co = this.corpo, te = this.testa; if (tipo === 'bar') { co.add(pezzo(loft([[-.08, .17, .132], [.13, .172, .136], [.3, .188, .136], [.4, .19, .126]], { n: 32 }), '#23262c', MAT.stoffa)); for (const s of [-1, 1]) { const f = pezzo(loft([[0, .006, .008], [.03, .018, .01], [.042, .018, .01], [.046, .01, .008]], { n: 14 }), '#8a1f33', MAT.lucido, 0, .512, .104); f.rotation.z = -s * Math.PI / 2; co.add(f); } }
    else { const g = pezzo(loft([[-.3, .17, .014, 0, .17, 5], [0, .165, .014, 0, .19, 5], [.2, .12, .014, 0, .185, 5], [.36, .09, .012, 0, .145, 5]], { n: 30 }), tipo === 'pizza' ? '#c8323a' : '#fbfbf7', MAT.stoffa); co.add(g); te.add(pezzo(loft(tipo === 'pizza' ? [[.07, .162, .17], [.16, .168, .176], [.2, .2, .2], [.25, .2, .2], [.28, .1, .1]] : [[.07, .166, .174], [.14, .16, .168], [.155, .07, .17]], { n: 40, onda: (a, t) => 1 + (tipo === 'pizza' ? .05 * t * Math.cos(a * 9) : 0) }), '#fbfbf7', MAT.stoffa)); }
    compatta(co); this.root.scale.setScalar(.96); this.t = 9; this.modo = '';
  }
  fa(m) { this.modo = m; this.t = 0; }
  posa(dt) { // saluta, porge qualcosa oppure manda via
    this.fase += dt; this.t += dt; const [b0, b1] = this.br, f = this.fase, m = this.t < 2.2 ? this.modo : '', k = m ? Math.sin(Math.min(1, this.t / 2.2) * Math.PI) ** .5 : 0; this.viso(dt, m === 'via' ? 'urlo' : m ? 'aperta' : 'riso'); this.testa.rotation.set(.16 + .1 * k, Math.sin(f * .7) * .25 * (1 - k), 0); this.corpo.rotation.x = .1 * k; this.giu = .18;
    b0.rotation.set(-.55, .1, -.05); b0.avam.rotation.set(-.85, 0, .3); if (m === 'offre') { b1.rotation.set(-.55 - .75 * k, 0, .1); b1.avam.rotation.set(-.75 + .5 * k, 0, 0); } else if (m === 'via') { b1.rotation.set(-.7 - 1.1 * k, 0, .3); b1.avam.rotation.set(-.7 + Math.sin(f * 16) * .45 * k, 0, 0); } else { b1.rotation.set(-.6 + Math.sin(f * 1.7) * .08, -.1, .05); b1.avam.rotation.set(-.8 + Math.sin(f * 2.3) * .12, 0, -.3); }
  }
}
// ---------- bambino alla finestra
const BIMBI = [
  { stoffa: 'righe', capelli: '#5a3218', occhi: '#5a3a1c', taglio: 'spettinato', pelle: '#f4c4a2' }, { donna: false, maglia: '#e8a93a', stoffa: 'maglia', capelli: '#2a1810', occhi: '#3a2413', taglio: 'codini', pelle: '#dba077', bordo: '#c98420' },
  { maglia: '#d8574a', stoffa: 'maglia', capelli: '#150f0c', occhi: '#2c1a10', taglio: 'corto', pelle: '#8d5a3b', bordo: '#a83a30' }, { maglia: '#6fa3c8', stoffa: 'maglia', capelli: '#d9a441', occhi: '#3f7fb0', taglio: 'codini', pelle: '#f8d0b4', bordo: '#4b80a6' }
];
export class Bambino extends Umano {
  constructor(i) { super({ bimbo: 1, gambe: false, ...BIMBI[i % 4] }); compatta(this.corpo); this.root.scale.setScalar(.72); this.u = 0; }
  anima(t) { // t: secondi dall'apparizione (dura 2.6 s)
    const dt = Math.max(0, t - this.u); this.u = t; const su = liscio(0, .3, t) * (1 - liscio(2.2, 2.6, t)); this.viso(dt, t > .25 && t < 2 ? 'aperta' : 'riso'); this.root.position.y = lerp(-1.05, .06, su); this.testa.rotation.set(.12, Math.sin(t * 3) * .12, Math.sin(t * 5) * .08);
    const l = liscio(.3, .5, t), [b0, b1] = this.br; b1.rotation.set(-1.45 * l + liscio(.75, 1, t) * .3, 0, .05); b1.avam.rotation.x = -.5 + .35 * l; const s = liscio(.9, 1.1, t); b0.rotation.set(-.35 - .2 * s, 0, -.12 - 1.9 * s); b0.avam.rotation.set(-.4 * (1 - s), 0, -.55 * s + Math.sin(t * 14) * .38 * s);
  }
}

// ---------- guardia
// il retino, uguale per tutte le guardie
function retino() {
    const re = new T.Group(); re.position.set(0, -.075, .02); re.rotation.set(.5, .3, 0); const ma = tubo([[0, 0, -.32], [0, 0, .4], [0, 0, 1.13]], t => .0145 + .003 * Math.sin(t * 40) * (t < .3 ? 1 : 0), { n: 60, m: 10 }), an = new T.TorusGeometry(.245, .011, 8, 40); an.rotateX(Math.PI / 2); re.add(pezzo(ma, '#9a6a3a', MAT.cuoio), pezzo(an, '#d5dadb', MAT.metallo, 0, 0, 1.37));
    const cn = document.createElement('canvas'); cn.width = cn.height = 64; const q = cn.getContext('2d'); q.strokeStyle = '#fff'; q.lineWidth = 6; q.beginPath(); q.moveTo(0, 0); q.lineTo(64, 64); q.moveTo(64, 0); q.lineTo(0, 64); q.stroke(); const tx = new T.CanvasTexture(cn); tx.wrapS = tx.wrapT = T.RepeatWrapping; tx.repeat.set(16, 1.0); const rg = loft([[-.42, .03, .03], [-.38, .1, .1], [-.24, .19, .19], [-.1, .235, .235], [0, .244, .244]], { n: 32 }); { const u = rg.attributes.uv; for (let i = 0; i < u.count; i++) u.setY(i, u.getY(i) * 20); } const rete = new T.Mesh(rg, new T.MeshStandardMaterial({ color: '#f4efe0', alphaMap: tx, alphaTest: .4, side: T.DoubleSide, roughness: 1 })); rete.position.z = 1.37; rete.castShadow = true; rete.userData.tieni = true; re.add(rete); return re;
}
// stile 0: ranger del paese; 1: vigile urbano della città; 2: agente della metropoli
export class Guardiano extends Umano {
  constructor(stile = 0) {
    super(stile ? { maglia: ['', '#22355a', '#17191f'][stile], pantaloni: ['', '#1d2b49', '#17191f'][stile], capelli: '#3a2616', occhi: '#4a6a8a', taglio: 'corto', baffi: stile === 1, colletto: ['', '#dbe7f2', '#2a2e38'][stile], pelle: '#e8ab86', pancia: .55, stivali: true, scarpe: '#14151a', bordo: ['', '#dbe7f2', '#2a2e38'][stile] } : { maglia: '#b39a62', pantaloni: '#5c5a3c', capelli: '#6b4526', occhi: '#4a6a8a', taglio: 'corto', baffi: true, colletto: '#a48b54', pelle: '#e8ab86', pancia: 1, stivali: true, scarpe: '#4a2c18', bordo: '#8f7846' }); const co = this.corpo, te = this.testa, K = '#a48b54'; if (stile) this.uniforme(stile); else {
    const ci = new T.TorusGeometry(.2, .021, 10, 40); ci.rotateX(Math.PI / 2); ci.scale(1.02, 1.1, .9); co.add(pezzo(ci, '#3a2110', MAT.cuoio, 0, -.005, .04), pezzo(new T.BoxGeometry(.062, .05, .014), '#e0b84e', MAT.metallo, 0, -.005, .238), pezzo(new T.BoxGeometry(.045, .08, .035), '#3a2110', MAT.cuoio, .19, -.02, .1));
    for (const s of [-1, 1]) { const t = pezzo(loft([[-.035, .036, .008, 0, 0, 5], [.035, .036, .008, 0, 0, 5]], { n: 20 }), K, MAT.stoffa, s * .085, .32, .137); t.rotation.set(-.12, s * .25, 0); const l = pezzo(loft([[-.012, .038, .008, 0, 0, 5], [.012, .039, .009, 0, 0, 5]], { n: 20 }), '#947b45', MAT.stoffa, s * .085, .352, .142); l.rotation.copy(t.rotation); co.add(t, l, pezzo(new T.SphereGeometry(.0065, 8, 6), '#e0b84e', MAT.metallo, s * .085, .344, .154)); const sp = pezzo(loft([[-.05, .012, .024, 0, 0, 4], [.05, .012, .02, 0, 0, 4]], { n: 14 }), '#7d6636', MAT.stoffa, s * .13, .505, 0); sp.rotation.z = s * 1.25 + Math.PI / 2 * 0; co.add(sp); }
    for (let i = 0; i < 5; i++) co.add(pezzo(new T.SphereGeometry(.0075, 8, 6), '#e0b84e', MAT.metallo, 0, .07 + i * .088, [.218, .205, .172, .15, .13][i])); const sh = new T.Shape(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5, r = i % 2 ? .016 : .034; sh[i ? 'lineTo' : 'moveTo'](Math.sin(a) * r, Math.cos(a) * r); } const st = pezzo(new T.ExtrudeGeometry(sh, { depth: .006, bevelSize: .003, bevelThickness: .003, bevelSegments: 2 }), '#f0c552', MAT.metallo, -.09, .4, .128); st.rotation.set(-.15, -.3, 0); co.add(st);
    const fz = pezzo(loft([[-.09, .012, .008], [-.02, .024, .01], [.0, .014, .012], [.012, .02, .012]], { n: 14 }), '#8f2f28', MAT.stoffa, 0, .512, .098); fz.rotation.x = -.3; co.add(fz);
    const CA = '#b59b62', fa = new T.Group(); fa.position.set(0, .088, 0); fa.rotation.x = -.06; fa.add(pezzo(loft([[-.004, .262, .27], [.0, .285, .292], [.008, .283, .29], [.012, .17, .178]], { n: 56, onda: a => 1 + .018 * Math.cos(a * 2) }), CA, MAT.stoffa), pezzo(loft([[.0, .164, .172], [.06, .16, .168], [.12, .146, .152], [.165, .112, .12], [.178, .05, .055]], { n: 40, onda: (a, t) => 1 - .16 * liscio(.45, 1, t) * Math.max(0, Math.cos(a * 4 + Math.PI / 4 * 0)) ** 3 }), CA, MAT.stoffa), pezzo(loft([[.008, .168, .176], [.045, .1655, .1735]], { n: 40 }), '#4a2c16', MAT.cuoio)); te.add(fa); const di = pezzo(new T.CylinderGeometry(.021, .021, .006, 20), '#f0c552', MAT.metallo, 0, .118, .178); di.rotation.x = Math.PI / 2 - .1; te.add(di); }
    this.br[1].mano.add(retino());
    compatta(co); this.root.scale.setScalar(.98); this.cattura = 0;
  }
  uniforme(stile) { // cinturone e bandoliera bianchi, cravatta, bottoni, spalline e berretto con la visiera
    const co = this.corpo, te = this.testa, me = stile === 2, BI = me ? '#2a2e38' : '#f7f7f2', OR = me ? '#d5dadb' : '#e6bd4f', BLU = me ? '#17191f' : '#22355a'; const ci = new T.TorusGeometry(.186, .021, 10, 40); ci.rotateX(Math.PI / 2); ci.scale(1.02, 1.1, .88); co.add(pezzo(ci, BI, MAT.cuoio, 0, -.005, .025), pezzo(new T.BoxGeometry(.06, .05, .014), OR, MAT.metallo, 0, -.005, .207));
    if (!me) { const p = [[.135, .5, .02], [.1, .44, .108], [.02, .33, .158], [-.07, .2, .172], [-.15, .05, .15], [-.185, 0, .06]]; co.add(pezzo(tubo(p, .021, { n: 40, m: 10, piatto: .35 }), BI, MAT.cuoio), pezzo(tubo([[.135, .5, .02], [.1, .44, -.09], [0, .3, -.135], [-.1, .14, -.13], [-.185, 0, -.02]], .021, { n: 40, m: 10, piatto: .35 }), BI, MAT.cuoio)); }
    else { const s = new T.Group(); co.add(pezzo(new T.BoxGeometry(.05, .03, .01), OR, MAT.metallo, -.09, .4, .124)); }
    co.add(pezzo(tubo([[0, .508, .1], [0, .43, .132], [0, .33, .153]], u => .015 + .01 * u, { n: 14, m: 10, piatto: .3 }), me ? '#101116' : '#16223c', MAT.stoffa)); for (let i = 0; i < 4; i++) co.add(pezzo(new T.SphereGeometry(.008, 10, 8), OR, MAT.metallo, .03, .06 + i * .075, [.194, .187, .172, .157][i])); for (const s of [-1, 1]) { const sp = pezzo(loft([[-.05, .012, .026, 0, 0, 4], [.05, .012, .022, 0, 0, 4]], { n: 14 }), me ? '#2a2e38' : '#16223c', MAT.stoffa, s * .13, .508, 0); sp.rotation.z = s * 1.25; co.add(sp, pezzo(new T.SphereGeometry(.0075, 8, 6), OR, MAT.metallo, s * .11, .523, 0)); }
    const fa = new T.Group(); fa.position.set(0, .085, 0); fa.rotation.x = -.08; const TO = me ? '#17191f' : '#fbfbf7'; fa.add(pezzo(loft([[0, .166, .174], [.05, .165, .173]], { n: 44 }), BLU, MAT.stoffa), pezzo(loft([[.048, .168, .176], [.07, .2, .206, 0, .006], [.1, .222, .226, 0, .012], [.122, .214, .218, 0, .01], [.136, .15, .155, 0, .004], [.14, .05, .05]], { n: 56 }), TO, MAT.stoffa), pezzo(loft([[.002, .169, .177], [.012, .169, .177]], { n: 44 }), OR, MAT.metallo));
    const vi = new T.RingGeometry(.15, .252, 40, 4, Math.PI + .42, Math.PI - .84); { const a = vi.attributes.position; for (let i = 0; i < a.count; i++) { const x = a.getX(i), y = a.getY(i), r = Math.hypot(x, y), q = (r - .15) / .1, c = Math.max(0, -y / r); a.setXYZ(i, x, .012 - q * .05 * c, r * c * (.9 + .12 * c) + .012); } vi.computeVertexNormals(); } const vs = vi.clone(); { const ix = Array.from(vs.index.array); for (let i = 0; i < ix.length; i += 3) [ix[i], ix[i + 1]] = [ix[i + 1], ix[i]]; vs.setIndex(ix); vs.computeVertexNormals(); } fa.add(pezzo(vi, '#0f1116', MAT.lucido), pezzo(vs, '#0f1116', MAT.lucido)); const st = pezzo(new T.CylinderGeometry(.026, .026, .008, 20), OR, MAT.metallo, 0, .088, .226); st.rotation.x = Math.PI / 2 - .35; fa.add(st); te.add(fa);
  }
  posa(dt, v, cade = 0) { // cade: 0-1, avanzamento dello scivolone
    caduta(this.root, cade); const [g0, g1] = this.ga, [b0, b1] = this.br; this.viso(dt, cade ? 'urlo' : v > 4 ? 'aperta' : 'riso');
    if (cade) { this.fase += dt * 9; const z = Math.sin(this.fase); g0.rotation.x = -1.1 + z * .4; g1.rotation.x = -.9 - z * .4; g0.stinco.rotation.x = .6 - z * .3; g1.stinco.rotation.x = .5 + z * .3; b0.rotation.set(-2.3 + z * .4, 0, -.5); b1.rotation.set(-2 - z * .3, 0, .4); return; }
    const c = Math.min(1, v / 3.5); this.fase += dt * (2 + v * 1.55); const s = Math.sin(this.fase), q = Math.cos(this.fase); this.cattura = Math.max(0, this.cattura - dt); const k = this.cattura > 0 ? Math.sin(Math.min(1, (1.2 - this.cattura) * 2.2) * Math.PI) : 0;
    g0.rotation.set(s * .75 * c, 0, 0); g1.rotation.set(-s * .75 * c, 0, 0); g0.stinco.rotation.x = c * (.45 + .45 * q); g1.stinco.rotation.x = c * (.45 - .45 * q); b0.rotation.set(-s * .7 * c, 0, -.14); b0.avam.rotation.x = -.25 - .9 * c; b1.rotation.set(-.35 - .15 * c + s * .1 * c - k * 1.1, 0, .1); b1.avam.rotation.x = -.35 - .2 * c;
    this.corpo.position.y = .86 + Math.abs(s) * .045 * c; this.corpo.rotation.x = .16 * c + k * .3; this.testa.rotation.set(-.1 * c + .08, Math.sin(this.fase * .3) * .25 * (1 - c), 0);
  }
}
