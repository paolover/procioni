// Personaggi e oggetti animati.
import * as T from './tre.min.js';
const { mergeGeometries, mergeVertices } = T;
export const V = (x, y, z) => new T.Vector3(x, y, z), C = c => new T.Color(c);
export const lerp = (a, b, t) => a + (b - a) * t;
export const liscio = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };

// sfera deformata: f(direzione) -> punto, colore(direzione, punto) -> Color
export function forma(nu, nv, f, colore) {
  let g = new T.SphereGeometry(1, nu, nv); const p = g.attributes.position, d = V(), c = new Float32Array(p.count * 3), q = V();
  for (let i = 0; i < p.count; i++) { d.fromBufferAttribute(p, i).normalize(); q.copy(f(d)); if (colore) colore(d, q).toArray(c, i * 3); p.setXYZ(i, q.x, q.y, q.z); }
  g.deleteAttribute('uv'); g.deleteAttribute('normal'); if (colore) g.setAttribute('color', new T.BufferAttribute(c, 3));
  g = mergeVertices(g, 1e-5); g.computeVertexNormals(); return g;
}
export const capsula = (r0, r1, L, col) => forma(18, 16, d => { const t = liscio(-.75, .75, d.y), r = lerp(r1, r0, t); return V(d.x * r, d.y * r - (1 - t) * L, d.z * r); }, col);

// --- pelliccia a gusci
const cacheP = {};
function pelliccia(lung, dens, strati) {
  const k = lung + '|' + dens + '|' + strati; if (cacheP[k]) return cacheP[k];
  const m = new T.MeshStandardMaterial({ vertexColors: true, roughness: .85, envMapIntensity: .9 });
  m.onBeforeCompile = s => {
    s.uniforms.uL = { value: lung }; s.uniforms.uD = { value: dens }; s.uniforms.uN = { value: strati };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uL,uD,uN; varying float vL; varying vec3 vP;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvL=(float(gl_InstanceID)+1.)/uN; vP=position*uD; transformed+=(normal+vec3(0.,-.25,-.35)*vL*vL)*uL*vL;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vL; varying vec3 vP; float hh(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}')
      .replace('#include <color_fragment>', '#include <color_fragment>\nvec3 ce=floor(vP); float h=hh(ce); float r=length(fract(vP)-.5); if(h*1.05<vL||r>.68*(1.-vL*.75/max(h,.2))+.12) discard; diffuseColor.rgb*=(.5+.75*vL)*(.8+.4*hh(ce+7.));');
  };
  m.customProgramCacheKey = () => 'pelo'; return cacheP[k] = m;
}
const sotto = new T.MeshStandardMaterial({ vertexColors: true, roughness: .95 });
function peloso(g, lung, dens, strati) {
  const o = new T.Mesh(g, sotto); o.castShadow = true; o.receiveShadow = true;
  const im = new T.InstancedMesh(g, pelliccia(lung, dens, strati), strati), id = new T.Matrix4(); for (let i = 0; i < strati; i++) im.setMatrixAt(i, id);
  im.frustumCulled = false; im.receiveShadow = true; o.add(im); return o;
}
export const lucido = (c, r = .12, o = {}) => new T.MeshStandardMaterial({ color: c, roughness: r, envMapIntensity: 1.6, ...o });
const G = {}; // geometrie condivise
function geometrie() {
  if (G.corpo) return;
  const grigio = C('#8d8171'), scuro = C('#4d443b'), chiaro = C('#c4b49b'), nero = C('#1b1715'), bianco = C('#f4ecdd'), ruggine = C('#9b7a55');
  G.corpo = forma(40, 30, d => { const t = d.z; return V(d.x * (.215 + .045 * liscio(.5, -.7, t)), d.y * (.2 + .04 * liscio(.5, -.6, t)) - .02 * (1 - t * t), .3 + d.z * .43); },
    d => grigio.clone().lerp(scuro, liscio(.35, 1, d.y) * .75).lerp(chiaro, liscio(-.1, -.8, d.y)).lerp(ruggine, .25 * (1 - Math.abs(d.y))));
  const muso = V(0, -.26, .97).normalize();
  G.testa = forma(56, 44, d => { const a = d.angleTo(muso), s = Math.exp(-((a / .36) ** 2)), g = Math.exp(-(((Math.abs(d.x) - .8) / .3) ** 2)) * liscio(.35, -.4, d.y) * liscio(-.6, .3, d.z); return V(d.x * (.235 + .035 * g) * (1 - s * .18), d.y * .205 - s * .03, d.z * .195 + s * .115); },
    d => {
      const ax = Math.abs(d.x), c = grigio.clone().lerp(scuro, liscio(.55, 1, d.y) * .6); if (d.z < -.15) return c.lerp(chiaro, liscio(-.2, -.8, d.y) * .6);
      const w = (v, s) => Math.exp(-(v * v) / (s * s));
      c.lerp(bianco, liscio(.12, .3, d.z) * Math.min(1, 1.25 * w(d.y - .47 + ax * .28, .17) * liscio(.1, .22, ax)));               // sopracciglia
      c.lerp(bianco, liscio(.1, .35, d.z) * liscio(-.12, -.32, d.y + ax * .12));                                                     // muso
      const my = d.y - .1 + Math.max(0, ax - .3) * .42; c.lerp(nero, liscio(.05, .25, d.z) * liscio(.26, .17, Math.abs(my)) * liscio(.07, .17, ax)); // mascherina
      c.lerp(scuro, liscio(.5, .7, d.z) * liscio(.1, .05, ax) * liscio(-.35, -.2, d.y));                                           // striscia sul naso
      return c;
    });
  G.orecchio = forma(20, 14, d => V(d.x * .075, d.y * .085 + .04, d.z * .03 + (d.z > 0 ? -.018 : 0)), d => d.z > .25 && d.x * d.x + d.y * d.y < .62 ? C('#3a2d28') : (d.x * d.x + d.y * d.y > .8 ? bianco.clone() : grigio.clone()));
  const zampa = (d, p) => grigio.clone().lerp(C('#2a2421'), liscio(-.08, -.24, p.y));
  G.braccio = capsula(.075, .05, .28, zampa); G.gamba = capsula(.105, .058, .27, zampa);
  const dita = []; { const p = new T.SphereGeometry(.052, 14, 10); p.scale(1, .6, 1.25); p.translate(0, 0, .02); dita.push(p); for (let i = -2; i <= 2; i++) { const g = new T.CapsuleGeometry(.0125, .045, 3, 6); g.rotateX(Math.PI / 2 - .25); g.rotateY(i * .24); g.translate(i * .019, -.004, .085 - Math.abs(i) * .008); dita.push(g); } }
  G.mano = mergeGeometries(dita.map(g => g.toNonIndexed()));
  G.coda = [0, 1, 2, 3, 4, 5, 6].map(i => { const r = [.06, .078, .088, .092, .088, .075, .055][i]; return forma(16, 12, d => V(d.x * r, d.y * r, d.z * .075 - .045), () => (i % 2 || i === 6 ? C('#241e1b') : C('#a89881'))); });
  const lf = s => { const g = new T.SphereGeometry(1, 18, 12), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), k = .35 + .65 * (x + 1) / 2; p.setXYZ(i, s * (x + 1) * .062, p.getY(i) * .058 * k, p.getZ(i) * .026 * k); } if (s < 0) { const ix = g.index.array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i]; ix[i] = ix[i + 1]; ix[i + 1] = t; } } g.computeVertexNormals(); return g; };
  const nodo = new T.SphereGeometry(.026, 12, 10), cod = s => { const g = new T.BoxGeometry(.035, .1, .008, 1, 4); const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) + Math.sin(p.getY(i) * 40) * .008); g.translate(0, -.055, 0); g.rotateZ(s * .5); g.computeVertexNormals(); return g; };
  G.fiocco = mergeGeometries([lf(1), lf(-1), nodo, cod(1), cod(-1)].map(g => { g = g.toNonIndexed(); return g; }));
}
const POSE0 = { z: 0, l: 1 }, POSE = { // inclinazione busto, braccia (x), braccia (chiusura), testa, altezza
  0: { p: 0, a: 0, y: 0, t: 0, h: 0 }, 1: { p: -1.3, a: -.75, y: .1, t: .05, h: .02 }, 2: { p: -1.0, a: -.35, y: .15, t: .45, h: .02 }, 3: { p: -1.32, a: -.12, y: -.2, t: .02, h: .02, z: .22, l: 1.45 },
  4: { p: -1.25, a: -.45, y: 0, t: .3, h: 0 }, 5: { p: -1.2, a: -.95, y: .75, t: .3, h: -.03 }, 6: { p: -.35, a: -.4, y: 0, t: -.3, h: 0 }, 7: { p: -1.35, a: -.1, y: .02, t: -.12, h: .02, z: .22 }, 8: { p: -1.28, a: .1, y: .2, t: .02, h: .02 }
};
const B1 = V(), B2 = V(), BQ = new T.Quaternion(), GIU = V(0, -1, 0);
export class Procione {
  constructor(femmina, strati = 10) {
    geometrie(); this.femmina = femmina; this.root = new T.Group(); this.fase = Math.random() * 6;
    const perno = this.perno = new T.Group(); perno.position.y = .5; this.root.add(perno);
    const tutto = new T.Group(); tutto.position.y = -.5; perno.add(tutto); this.tutto = tutto;
    const anche = this.anche = new T.Group(); anche.position.y = .37; tutto.add(anche);
    const busto = this.busto = new T.Group(); busto.position.z = -.22; anche.add(busto);
    busto.add(peloso(G.corpo, .055, 95, strati));
    const testa = this.testa = new T.Group(); testa.position.set(0, .1, .72); busto.add(testa);
    testa.add(peloso(G.testa, .026, 135, strati));
    this.occhi = [];
    const mOcchio = lucido('#120a07', .04), mBianco = new T.MeshBasicMaterial({ color: '#fff' });
    for (const s of [-1, 1]) {
      const o = peloso(G.orecchio, .02, 150, Math.max(5, strati >> 1)); o.position.set(s * .15, .165, -.02); o.rotation.set(-.1, s * .25, -s * .42); testa.add(o); this['or' + s] = o;
      const occ = new T.Group(); occ.position.set(s * .088, .022, .197); occ.rotation.y = s * .38;
      const bulbo = new T.Mesh(new T.SphereGeometry(.036, 20, 14), mOcchio); bulbo.scale.z = .7; occ.add(bulbo);
      const l1 = new T.Mesh(new T.SphereGeometry(.0095, 8, 6), mBianco); l1.position.set(.01, .014, .024); const l2 = new T.Mesh(new T.SphereGeometry(.0045, 6, 5), mBianco); l2.position.set(-.012, -.01, .025); occ.add(l1, l2);
      if (femmina) for (let i = 0; i < 3; i++) { const c = new T.Mesh(new T.CylinderGeometry(.0012, .0035, .032, 5), mOcchio); c.position.set(s * (.018 + i * .009), .034 - i * .006, .014); c.rotation.set(.7, 0, -s * (.45 + i * .35)); occ.add(c); }
      testa.add(occ); this.occhi.push(occ);
      const br = new T.Group(); br.position.set(s * .14, -.05, .56); br.add(peloso(G.braccio, .03, 120, strati)); const m = new T.Mesh(G.mano, lucido('#29211e', .55)); m.position.y = -.315; m.castShadow = true; br.add(m); busto.add(br); this['br' + s] = br; m.name = 'mano';
      const ga = new T.Group(); ga.position.set(s * .13, -.03, -.1); ga.add(peloso(G.gamba, .038, 110, strati)); const pi = new T.Mesh(G.mano, m.material); pi.scale.set(1.15, 1, 1.35); pi.position.set(0, -.305, .02); pi.castShadow = true; ga.add(pi); anche.add(ga); this['ga' + s] = ga;
    }
    const naso = new T.Mesh(new T.SphereGeometry(.03, 16, 12), lucido('#15100f', .22)); naso.scale.set(1.15, .85, .8); naso.position.set(0, -.062, .322); testa.add(naso);
    const bocca = new T.Mesh(new T.TorusGeometry(.03, .0045, 6, 14, Math.PI), lucido('#3a201c', .5)); bocca.rotation.set(.35, 0, Math.PI); bocca.position.set(0, -.1, .285); testa.add(bocca);
    if (femmina) {
      const f = new T.Mesh(G.fiocco, new T.MeshPhysicalMaterial({ color: '#e0101c', roughness: .38, sheen: 1, sheenColor: C('#ff8080'), side: T.DoubleSide })); f.position.set(0, .245, .015); f.rotation.x = -.25; f.scale.setScalar(1.25); f.castShadow = true; testa.add(f);
    }
    this.coda = []; let padre = anche; G.coda.forEach((g, i) => { const s = new T.Group(); s.position.set(0, i ? 0 : .05, i ? -.092 : -.36); s.add(peloso(g, .06, 85, strati)); padre.add(s); padre = s; this.coda.push(s); });
    this.boccone = new T.Group(); { const c = cibo(1); c.rotation.x = 0; c.scale.setScalar(.62); this.boccone.add(c); } this.boccone.visible = false; busto.add(this.boccone);
    this.pp = { ...POSE0, ...POSE[0] }; this.anim = 0; this.t = 0; this.corsa = 0; this.paura = 0; this.tosse = 0; this.root.scale.setScalar(femmina ? .96 : 1.02);
  }
  posa(dt, anim, v) { // v: velocità in m/s
    if (anim !== this.anim) { this.anim = anim; this.t = 0; } this.t += dt; const t = this.t, P = { ...POSE0, ...POSE[anim] }, pp = this.pp, k = 1 - Math.exp(-dt * 11);
    for (const n in pp) pp[n] = lerp(pp[n], P[n], k);
    this.corsa = lerp(this.corsa, anim === 0 ? Math.min(1, v / 5) : 0, 1 - Math.exp(-dt * 9)); const c = this.corsa; this.fase += dt * (c > .03 ? 5 + v * 1.75 : 1.6);
    const f = this.fase, s = Math.sin(f), respiro = Math.sin(performance.now() / 420 + this.root.id);
    const da = [0, 0], dl = [0, 0]; let dt2 = 0, dz = 0, dy = 0, giraT = 0, bp = 0;
    if (c > .02) { da[0] = s * .85 * c; da[1] = Math.sin(f + 2.4) * .85 * c; dl[0] = Math.sin(f + 3.5) * .85 * c; dl[1] = Math.sin(f + 5.6) * .85 * c; dy = Math.abs(Math.sin(f)) * .055 * c; bp = Math.sin(f + 1) * .1 * c; dz = Math.sin(f) * .05 * c; dt2 = -bp * .8; }
    else if (anim === 0) { giraT = Math.sin(f * .37) * .45; dt2 = Math.sin(f * .5) * .08; }
    if (anim === 1) { da[1] = Math.sin(t * 19) * .38; da[0] = .1; giraT = Math.sin(t * 5) * .08; }
    if (anim === 2) { da[0] = Math.sin(t * 17) * .5; da[1] = -Math.sin(t * 17) * .5; dt2 = Math.sin(t * 8.5) * .12; dz = Math.sin(t * 17) * .07; }
    if (anim === 3) { dz = Math.sin(t * 3.4) * .1; giraT = .55; da[0] = -.45; da[1] = .1; }
    if (anim === 4) { da[0] = da[1] = Math.sin(t * 24) * .06; dz = Math.sin(t * 24) * .015; giraT = Math.sin(t * 1.7) * .5; }
    if (anim === 5) { dt2 = Math.sin(t * 16) * .07; da[0] = da[1] = Math.sin(t * 8) * .05; }
    if (anim === 7) { const q = t % 2.3, u = liscio(.2, .55, q) * (1 - liscio(1.4, 1.8, q)), k5 = 1 + .7 * u; da[this.manoAlta === -1 ? 0 : 1] = -.85 * u; dy = .07 * Math.sin(Math.min(1, q / .6) * Math.PI); giraT = -.12 * this.manoAlta * u; this['br' + this.manoAlta].scale.set(1, k5, 1); }
    if (anim === 8) { da[1] = -1.25 + Math.sin(t * 9) * .22; giraT = Math.sin(t * 2) * .1; }
    this.busto.rotation.x = pp.p + bp; this.busto.rotation.z = dz; this.busto.position.y = pp.p < -.4 ? .03 : 0; this.busto.scale.set(1 + respiro * .008, 1 + respiro * .012, 1);
    this.tutto.position.z = pp.z; if (anim !== 7) this.br1.scale.y = this['br-1'].scale.y = pp.l;
    this.testa.rotation.set(-(pp.p + bp) * .97 + pp.t + dt2, giraT, -dz * .8);
    const fuori = anim === 8 ? 1.0 : 0; this.apri = lerp(this.apri || 0, fuori, k);
    this['br-1'].rotation.set(pp.a + da[0], -pp.y * .2, pp.y); this.br1.rotation.set(pp.a + da[1], pp.y * .2, -pp.y + this.apri);
    this['ga-1'].rotation.x = dl[0]; this.ga1.rotation.x = dl[1];
    this.anche.position.y = .37 + pp.h + dy;
    const su = pp.p < -.6; this.coda.forEach((g, i) => { g.rotation.x = (i ? (su ? .02 : .07 + c * .02) : (su ? .55 : .1 - c * .35)) * (i > 3 ? 1.4 : 1); g.rotation.y = Math.sin(f * (c > .1 ? 1 : 1.1) - i * .55) * (.09 + (anim === 2 || anim === 5 ? .1 : 0)); });
    const sbatti = (performance.now() / 1000 + this.root.id) % 3.4 < .11 || (anim === 3 && t > .3); this.occhi.forEach(o => o.scale.y = lerp(o.scale.y, sbatti ? .12 : 1, .5));
    this.or1.rotation.x = this['or-1'].rotation.x = -.1 - c * .35 - (anim === 4 ? .5 : 0);
    if (this.paura > .01) { const p = this.paura, tr = Math.sin(performance.now() / 1000 * 52) * .022 * p; this.busto.rotation.z += tr; this.testa.rotation.z -= tr * 1.5; this.testa.rotation.x += .22 * p; this.or1.rotation.x = this['or-1'].rotation.x = -.1 - .75 * p; if (pp.p > -.4) this.anche.position.y -= .07 * p; }
    if (this.tosse > 0) { const q = this.tosse % 1.15, c = Math.max(Math.exp(-(((q - .3) / .07) ** 2)), Math.exp(-(((q - .62) / .07) ** 2))); this.testa.rotation.x += .5 * c + .12; this.busto.rotation.x += .1 * c; this.busto.scale.x += .05 * c; this.anche.position.y -= .025 * c; }
    // mangiare: le due zampe portano il boccone proprio davanti alla bocca
    this.mangia = lerp(this.mangia || 0, anim === 5 ? 1 : 0, k); this.boccone.visible = anim === 5 && this.mangia > .55;
    if (this.mangia > .02) {
      const giu = liscio(-.2, .9, Math.sin(t * 5.5)), b = B1.set(0, -.112, .335).applyEuler(this.testa.rotation).add(this.testa.position); b.y -= .035 + giu * .03; b.z -= .07 + giu * .11;
      for (const s of [-1, 1]) { const br = this['br' + s], d = B2.set(b.x + s * .05, b.y, b.z).sub(br.position), l = d.length(); BQ.setFromUnitVectors(GIU, d.normalize()); br.quaternion.slerp(BQ, this.mangia); br.scale.y = lerp(br.scale.y, l / .315, this.mangia); }
      this.boccone.position.set(b.x, b.y - .01, b.z + .05);
    }
    // capriola
    if (anim === 6) { const g = (t % 1.5) / 1.5, r = liscio(.15, .8, g); this.perno.rotation.x = r * Math.PI * 2; this.perno.position.y = .5 + Math.sin(Math.min(1, Math.max(0, (g - .1) / .75)) * Math.PI) * .75; } else { this.perno.rotation.x = 0; this.perno.position.y = .5; }
  }
  imbocca(o) { this.boccone.clear(); o.rotation.set(0, 0, 0); this.boccone.add(o); }
  mano(s, v) { this['br' + s].getObjectByName('mano').getWorldPosition(v); return v; }
  bocca(v) { return this.testa.localToWorld(v.set(0, -.08, .3)); }
}

export const opaco = (c, r = .8) => new T.MeshStandardMaterial({ color: c, roughness: r });
export const M = (g, m, x = 0, y = 0, z = 0) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; return o; };

// --- cibo
export function cibo(i) {
  const g = new T.Group();
  if (i === 0) { g.add(M(new T.SphereGeometry(.09, 20, 14), lucido('#c8201a', .25))); g.add(M(new T.CylinderGeometry(.006, .009, .06, 6), opaco('#4a3018'), 0, .1, 0)); const f = M(new T.SphereGeometry(.035, 10, 6), opaco('#4d8a2a'), .035, .11, 0); f.scale.set(1, .2, .5); g.add(f); }
  if (i === 1) { const b = M(new T.CylinderGeometry(.11, .115, .03, 24), opaco('#c98f4b')); g.add(b); for (let k = 0; k < 9; k++) g.add(M(new T.SphereGeometry(.016, 8, 6), opaco('#3b2115', .5), Math.cos(k * 2.4) * .03 * Math.sqrt(k), .016, Math.sin(k * 2.4) * .03 * Math.sqrt(k))); b.parent.rotation.x = .9; }
  if (i === 2) { const s = new T.Shape(); s.moveTo(0, -.15); s.lineTo(.1, .1); s.quadraticCurveTo(0, .14, -.1, .1); s.closePath(); const p = new T.ExtrudeGeometry(s, { depth: .015, bevelSize: .006, bevelThickness: .006, bevelSegments: 2 }); g.add(M(p, opaco('#f0b63c', .5))); const c = M(new T.CapsuleGeometry(.022, .19, 4, 10), opaco('#b97534')); c.rotation.z = Math.PI / 2; c.position.y = .12; g.add(c); for (const [x, y] of [[0, .05], [-.035, 0], [.03, -.03]]) { const k = M(new T.CylinderGeometry(.022, .022, .01, 14), opaco('#a8281c', .5), x, y, .026); k.rotation.x = Math.PI / 2; g.add(k); } }
  if (i === 3) { const p = new T.CatmullRomCurve3([V(-.12, .05, 0), V(-.06, -.02, 0), V(.03, -.035, 0), V(.12, .03, 0)]); g.add(M(new T.TubeGeometry(p, 16, .032, 10), lucido('#f5cf2f', .45))); for (const q of [V(-.125, .055, 0), V(.125, .035, 0)]) g.add(M(new T.SphereGeometry(.022, 8, 6), opaco('#5a4320'), q.x, q.y, 0)); }
  g.scale.setScalar(1.25); return g;
}
export function lisca() {
  const g = new T.Group(), m = opaco('#efe9da', .5), sp = M(new T.CapsuleGeometry(.01, .26, 4, 6), m); sp.rotation.z = Math.PI / 2; g.add(sp);
  for (let i = 0; i < 5; i++) { const o = M(new T.CapsuleGeometry(.007, .12 - i * .014, 3, 5), m, -.05 + i * .035, 0, 0); g.add(o); }
  const t = M(new T.SphereGeometry(.05, 14, 10), m, -.15, 0, 0); t.scale.set(1.2, 1, .6); g.add(t, M(new T.SphereGeometry(.012, 6, 5), opaco('#222'), -.165, .015, .028)); const c = M(new T.ConeGeometry(.05, .07, 4), m, .16, 0, 0); c.rotation.z = Math.PI / 2; c.scale.z = .3; g.add(c); g.scale.setScalar(1.25); return g;
}

// --- funghi: una sola forma per specie, con i colori nei vertici
export function geoFungo(sp) {
  const c = [['#7a4522', '#ead9b8'], ['#c9140f', '#f6f0e2'], ['#f3ece0', '#efe6d6'], ['#9aa860', '#e9ecd2']][sp], R = [.15, .15, .135, .145][sp], alt = [.62, .5, .7, .42][sp], pz = [];
  const tinta = (g, f) => { g = g.index ? g.toNonIndexed() : g; g.deleteAttribute('uv'); const p = g.attributes.position, a = new Float32Array(p.count * 3), v = V(); for (let i = 0; i < p.count; i++) f(v.fromBufferAttribute(p, i)).toArray(a, i * 3); g.setAttribute('color', new T.BufferAttribute(a, 3)); pz.push(g); };
  const H = [.2, .25, .19, .25][sp], gr = sp === 0 ? [.075, .05] : [.042, .032];
  const st = new T.CylinderGeometry(gr[1], gr[0], H, 14, 4); st.translate(0, H / 2, 0); tinta(st, v => C(c[1]).multiplyScalar(.82 + v.y));
  const cp = new T.SphereGeometry(R, 26, 12, 0, 6.2832, 0, Math.PI / 2); cp.scale(1, alt, 1); cp.translate(0, H - .012, 0); tinta(cp, v => C(c[0]).lerp(C(sp === 0 ? '#a8713f' : sp === 3 ? '#cdd59a' : c[0]), sp === 1 || sp === 2 ? 0 : Math.min(1, Math.hypot(v.x, v.z) / R)));
  const so = new T.CircleGeometry(R * .99, 26); so.rotateX(Math.PI / 2); so.translate(0, H - .011, 0); tinta(so, v => C([ '#d9c98a', '#f4ecd8', '#c79a86', '#f0f0dc'][sp]).multiplyScalar(.7 + .3 * Math.hypot(v.x, v.z) / R));
  if (sp === 1) for (let i = 0; i < 15; i++) { const a = i * 2.4, u = Math.sqrt((i + .4) / 15) * 1.38, g = new T.SphereGeometry(.013 + (i % 3) * .003, 7, 5), n = V(Math.sin(u) * Math.cos(a), Math.cos(u), Math.sin(u) * Math.sin(a)); g.scale(1, .6, 1); g.translate(n.x * R, H - .012 + n.y * R * alt, n.z * R); tinta(g, () => C('#fffaf0')); }
  if (sp === 1 || sp === 3) { const an = new T.CylinderGeometry(.038, .062, .022, 16, 1, true); an.translate(0, H * .68, 0); tinta(an, () => C('#f7f3e4')); const vo = new T.SphereGeometry(.062, 12, 8); vo.scale(1, .7, 1); vo.translate(0, .02, 0); tinta(vo, () => C('#efe9d8')); }
  return mergeGeometries(pz);
}
let matFungo; export const fungo = sp => { const g = new T.Group(); g.add(M(geoFungo(sp), matFungo ||= new T.MeshStandardMaterial({ vertexColors: true, roughness: .5, side: T.DoubleSide }), 0, -.12, 0)); return g; };
// --- bambino alla finestra
export class Bambino {
  constructor(i) {
    const r = this.root = new T.Group(), pelle = ['#f0bf9c', '#d89a6e', '#8a5a3c', '#f3c9ab'][i % 4], cap = ['#4a2c17', '#20140e', '#150e0a', '#c58a35'][i % 4], mag = ['#d8433a', '#2f7fb5', '#f0b429', '#4f9a58'][i % 4], P = opaco(pelle, .6), K = opaco(cap, .7), W = opaco(mag, .95), nero = lucido('#23140d', .1);
    const b = M(forma(24, 18, d => V(d.x * .2, d.y * .26 + .1, d.z * .13)), W); r.add(b);
    r.add(M(new T.CylinderGeometry(.05, .055, .1, 12), P, 0, .37, 0)); const te = this.testa = new T.Group(); te.position.y = .55; r.add(te);
    te.add(M(forma(28, 22, d => V(d.x * (.158 + .012 * liscio(.2, -.4, d.y)), d.y * .175, d.z * .155)), P));
    te.add(M(forma(28, 22, d => { const f = liscio(.15, .55, d.z), y = Math.max(d.y, lerp(i % 2 ? -.9 : -.25, .42 + .1 * Math.sin(d.x * 9), f)); return V(d.x * .176, y * .192 + .008, d.z * .172 - .008); }), K));
    if (i % 2) for (const s of [-1, 1]) { const c = M(new T.SphereGeometry(.06, 14, 10), K, s * .19, .02, -.04); c.scale.y = 1.5; te.add(c, M(new T.TorusGeometry(.03, .012, 6, 12), W, s * .172, .07, -.03)); }
    for (const s of [-1, 1]) {
      const o = M(new T.SphereGeometry(.021, 12, 10), nero, s * .058, .012, .143); o.scale.set(1, 1.25, .6); te.add(o); const l = new T.Mesh(new T.SphereGeometry(.0065, 6, 5), new T.MeshBasicMaterial({ color: '#fff' })); l.position.set(s * .058 + .006, .022, .155); te.add(l);
      const so = M(new T.CapsuleGeometry(.0055, .03, 3, 6), K, s * .058, .06, .143); so.rotation.z = Math.PI / 2 + s * .15; te.add(so); te.add(M(new T.SphereGeometry(.03, 10, 8), P, s * .162, -.005, 0)); const g = M(new T.CircleGeometry(.024, 14), new T.MeshBasicMaterial({ color: '#e8705a', transparent: true, opacity: .4 }), s * .088, -.045, .136); g.rotation.y = s * .55; g.castShadow = false; te.add(g);
    }
    te.add(M(new T.SphereGeometry(.018, 10, 8), P, 0, -.02, .16)); const bo = M(new T.TorusGeometry(.042, .008, 6, 16, Math.PI), opaco('#a2362e', .5), 0, -.05, .14); bo.rotation.set(-.25, 0, Math.PI); te.add(bo);
    this.br = [-1, 1].map(s => { const g = new T.Group(); g.position.set(s * .19, .25, 0); const m = M(new T.CapsuleGeometry(.048, .2, 5, 12), W, 0, -.13, 0); g.add(m, M(new T.SphereGeometry(.048, 12, 10), P, 0, -.29, 0)); r.add(g); return g; });
    r.scale.setScalar(1.08);
  }
  anima(t) { // t: secondi dall'apparizione (dura 2.6 s)
    const su = liscio(0, .3, t) * (1 - liscio(2.2, 2.6, t)); this.root.position.y = lerp(-1.05, .12, su); this.testa.rotation.set(.12, Math.sin(t * 3) * .12, Math.sin(t * 5) * .1);
    const lancia = liscio(.3, .5, t); this.br[1].rotation.x = -1.7 * lancia + liscio(.75, 1, t) * .3; this.br[1].rotation.z = 0; const sal = liscio(.9, 1.1, t); this.br[0].rotation.z = -2.5 * sal + Math.sin(t * 14) * .3 * sal; this.br[0].rotation.x = -.3;
  }
}

// scivolone: all'indietro, gambe all'aria, poi ci si rialza (chiamare dopo aver messo posizione e rotazione)
export function caduta(root, q) { root.rotation.order = 'YXZ'; const k = q <= 0 || q >= 1 ? 0 : liscio(0, .22, q) * (1 - liscio(.72, 1, q)); root.rotation.x = -1.42 * k; root.position.y += .13 * k + Math.sin(Math.min(1, q / .3) * Math.PI) * .22 * (q > 0 ? 1 : 0); }
// --- guardiano
export class Guardiano {
  constructor() {
    const r = this.root = new T.Group(), giac = opaco('#8b7a4c', .9), pant = opaco('#4b4a35', .95), pelle = opaco('#e0a582', .6), cuoio = opaco('#3a2416', .5), capp = opaco('#a08d58', .85);
    const co = this.corpo = new T.Group(); co.position.y = .92; r.add(co);
    co.add(M(forma(26, 20, d => V(d.x * (.235 + .03 * liscio(.2, -.5, d.y)), d.y * .33 + .28, d.z * (.155 + .05 * liscio(.3, -.5, d.y) * (d.z > 0 ? 1 : .2)))), giac)); const ci = M(new T.TorusGeometry(.225, .028, 8, 24), cuoio, 0, .06, .01); ci.rotation.x = Math.PI / 2; ci.scale.y = .8; co.add(ci, M(new T.BoxGeometry(.06, .05, .02), lucido('#d9b04a', .3, { metalness: .8 }), 0, .06, .215));
    for (const s of [-1, 1]) co.add(M(new T.BoxGeometry(.1, .1, .02), giac, s * .1, .36, .165)); const st = M(new T.CylinderGeometry(.032, .032, .012, 6), lucido('#e6bd4e', .25, { metalness: .9 }), -.1, .44, .165); st.rotation.x = Math.PI / 2; co.add(st);
    const te = this.testa = new T.Group(); te.position.y = .8; co.add(te); te.add(M(forma(24, 20, d => V(d.x * .125, d.y * .155, d.z * .13)), pelle)); te.add(M(new T.SphereGeometry(.032, 12, 10), pelle, 0, -.01, .14));
    for (const s of [-1, 1]) { te.add(M(new T.SphereGeometry(.014, 10, 8), lucido('#1a100a'), s * .045, .03, .118)); const b = M(new T.CapsuleGeometry(.022, .05, 4, 8), opaco('#5b3b22', .9), s * .035, -.052, .132); b.rotation.z = s * 1.25; te.add(b); const so = M(new T.CapsuleGeometry(.009, .035, 3, 6), opaco('#5b3b22'), s * .048, .062, .12); so.rotation.z = Math.PI / 2 - s * .3; te.add(so); }
    const fa = M(new T.CylinderGeometry(.29, .3, .014, 32), capp, 0, .085, 0), cu = M(forma(22, 16, d => V(d.x * .14, Math.max(d.y, -.2) * .15 + .12, d.z * .15)), capp), na = M(new T.CylinderGeometry(.143, .146, .035, 24), cuoio, 0, .112, 0); te.add(fa, cu, na);
    this.ga = [-1, 1].map(s => { const g = new T.Group(); g.position.set(s * .11, .93, 0); g.add(M(capsula(.105, .075, .62), pant), M(new T.CapsuleGeometry(.082, .16, 5, 12), cuoio, 0, -.72, 0)); const p = M(new T.CapsuleGeometry(.068, .14, 5, 12), cuoio, 0, -.86, .06); p.rotation.x = Math.PI / 2; g.add(p); r.add(g); return g; });
    this.br = [-1, 1].map(s => { const g = new T.Group(); g.position.set(s * .26, .5, 0); g.add(M(capsula(.075, .052, .44), giac), M(new T.SphereGeometry(.058, 12, 10), pelle, 0, -.52, 0)); co.add(g); return g; });
    // retino
    const re = new T.Group(); re.position.set(0, -.52, 0); const ma = M(new T.CylinderGeometry(.016, .016, 1.5, 8), opaco('#8a5f35'), 0, 0, .45); ma.rotation.x = Math.PI / 2; const an = M(new T.TorusGeometry(.24, .013, 8, 28), lucido('#cfd3d4', .3, { metalness: .9 }), 0, 0, 1.42); an.rotation.x = Math.PI / 2;
    const cn = document.createElement('canvas'); cn.width = cn.height = 64; const q = cn.getContext('2d'); q.strokeStyle = '#fff'; q.lineWidth = 7; q.strokeRect(0, 0, 64, 64); const tx = new T.CanvasTexture(cn); tx.wrapS = tx.wrapT = T.RepeatWrapping; tx.repeat.set(18, 9);
    const rete = M(new T.SphereGeometry(.238, 24, 12, 0, 6.3, Math.PI / 2, Math.PI / 2), new T.MeshStandardMaterial({ color: '#f2efe4', map: tx, alphaMap: tx, alphaTest: .4, side: T.DoubleSide }), 0, 0, 1.42); rete.scale.y = 1.6; re.add(ma, an, rete); this.br[1].add(re); this.fase = 0; this.cattura = 0;
  }
  posa(dt, v, cade = 0) { // cade: 0-1, avanzamento dello scivolone
    caduta(this.root, cade); if (cade) { this.fase += dt * 9; const z = Math.sin(this.fase); this.ga[0].rotation.x = -1.1 + z * .4; this.ga[1].rotation.x = -.9 - z * .4; this.br[0].rotation.set(-2.3 + z * .4, 0, -.5); this.br[1].rotation.set(-2 - z * .3, 0, .4); return; }
    const c = Math.min(1, v / 3.5); this.fase += dt * (2 + v * 1.55); const s = Math.sin(this.fase); this.cattura = Math.max(0, this.cattura - dt); const k = this.cattura > 0 ? Math.sin(Math.min(1, (1.2 - this.cattura) * 2.2) * Math.PI) : 0;
    this.ga[0].rotation.x = s * .75 * c; this.ga[1].rotation.x = -s * .75 * c; this.br[0].rotation.x = -s * .7 * c; this.br[0].rotation.z = -.12; this.br[1].rotation.x = -.55 - .25 * c + s * .12 * c - k * 1.1; this.br[1].rotation.z = .08;
    this.corpo.position.y = .92 + Math.abs(s) * .045 * c; this.corpo.rotation.x = .16 * c + k * .3; this.testa.rotation.set(-.1 * c + .1, Math.sin(this.fase * .3) * .25 * (1 - c), 0);
  }
}

// --- gabbia
export function gabbia() {
  const g = new T.Group(), m = new T.MeshStandardMaterial({ color: '#c9a24e', metalness: .9, roughness: .28, envMapIntensity: 1.4 }), R = .72, H = 1.25, p = [];
  for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2, b = new T.CylinderGeometry(.016, .016, H, 8); b.translate(Math.cos(a) * R, H / 2, Math.sin(a) * R); p.push(b); if (i < 9) { const t = new T.TorusGeometry(R, .014, 6, 24, Math.PI); t.scale(1, .55, 1); t.rotateY(a); t.translate(0, H, 0); p.push(t); } }
  for (const [y, r] of [[.05, .035], [H * .55, .018], [H, .028]]) { const t = new T.TorusGeometry(R, r, 8, 40); t.rotateX(Math.PI / 2); t.translate(0, y, 0); p.push(t); }
  const an = new T.TorusGeometry(.09, .018, 8, 20); an.translate(0, H + R * .55 + .09, 0); p.push(an); const l = new T.BoxGeometry(.14, .16, .07); l.translate(0, H * .55, R + .03); p.push(l);
  g.add(M(mergeGeometries(p.map(q => q.toNonIndexed())), m)); return g;
}
