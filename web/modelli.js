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
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float iG; uniform float uL,uD,uN; varying float vL; varying vec3 vP;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvL=(iG+1.)/uN; vP=position*uD; transformed+=(normal+vec3(0.,-.25,-.35)*vL*vL)*uL*vL;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vL; varying vec3 vP; float hh(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}')
      .replace('#include <color_fragment>', '#include <color_fragment>\nvec3 ce=floor(vP); float h=hh(ce); float r=length(fract(vP)-.5); if(h*1.05<vL||r>.68*(1.-vL*.75/max(h,.2))+.12) discard; diffuseColor.rgb*=(.5+.75*vL)*(.8+.4*hh(ce+7.));');
  };
  m.customProgramCacheKey = () => 'pelo'; return cacheP[k] = m;
}
const sotto = new T.MeshStandardMaterial({ vertexColors: true, roughness: .95 });
function peloso(g, lung, dens, strati) {
  const o = new T.Mesh(g, sotto); o.castShadow = true; o.receiveShadow = true;
  if (!g.attributes.iG) g.setAttribute('iG', new T.InstancedBufferAttribute(Float32Array.from({ length: 64 }, (_, i) => i), 1)); // numero del guscio: gl_InstanceID manca nei browser con WebGL 1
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
  4: { p: -1.25, a: -.45, y: 0, t: .3, h: 0 }, 5: { p: -1.2, a: -.95, y: .75, t: .3, h: -.03 }, 6: { p: -.35, a: -.4, y: 0, t: -.3, h: 0 }, 7: { p: -1.35, a: -.1, y: .02, t: -.12, h: .02, z: .22 }, 8: { p: -1.28, a: .1, y: .2, t: .02, h: .02 },
  9: { p: 0, a: 0, y: 0, t: 0, h: 0 }, 10: { p: -1.42, a: -.75, y: -.12, t: -.12, h: .06, z: .2, l: 1.2 }, 11: { p: 0, a: -.95, y: .1, t: .15, h: 0 }, 12: { p: -1.34, a: -.2, y: 0, t: .1, h: .02, z: .22 }, 13: { p: -.28, a: -.35, y: .1, t: .85, h: .0 }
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
    this.boccone = new T.Group(); this.boccone.visible = false; busto.add(this.boccone);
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
    if (anim === 7) { const q = t % 2.3, u = liscio(.2, .5, q) * (1 - liscio(1.45, 1.85, q));  dy = .07 * Math.sin(Math.min(1, q / .6) * Math.PI); dt2 = -.06 * u; }
    if (anim === 11) { const q = Math.sin(t * 8); da[0] = q * .4; da[1] = -q * .4; dl[0] = 1.05 - q * .35; dl[1] = 1.05 + q * .35; dz = q * .05; }
    if (anim === 10) { const q = Math.sin(t * 9) * Math.min(1, v); da[0] = q * .5; da[1] = -q * .5; dl[0] = -1.0 - q * .45; dl[1] = -1.0 + q * .45; if (v >= .1) giraT = .95; if (v < .1) { giraT = Math.sin(t * .6) * .25 + .55; dt2 = Math.sin(t * 1.6) * .04 + .1; } }
    if (anim === 13) { dt2 = Math.sin(t * 11) * .07; da[0] = da[1] = Math.sin(t * 3) * .03; }
    if (anim === 8) { da[1] = -1.25 + Math.sin(t * 9) * .22; giraT = Math.sin(t * 2) * .1; }
    this.busto.rotation.x = pp.p + bp; this.busto.rotation.z = dz; this.busto.position.y = pp.p < -.4 ? .03 : 0; this.busto.scale.set(1 + respiro * .008, 1 + respiro * .012, 1);
    this.tutto.position.z = pp.z; if (anim !== 7) this.br1.scale.y = this['br-1'].scale.y = pp.l;
    this.testa.rotation.set(-(pp.p + bp) * .97 + pp.t + dt2, giraT, -dz * .8);
    const fuori = anim === 8 ? 1.0 : 0; this.apri = lerp(this.apri || 0, fuori, k);
    this['br-1'].rotation.set(pp.a + da[0], -pp.y * .2, pp.y); this.br1.rotation.set(pp.a + da[1], pp.y * .2, -pp.y + this.apri);
    this['ga-1'].rotation.x = dl[0]; this.ga1.rotation.x = dl[1];
    this.anche.position.y = .37 + pp.h + dy;
    const su = pp.p < -.6; this.coda.forEach((g, i) => { g.rotation.x = (i ? (su ? .02 : .07 + c * .02) : (su ? .55 : .1 - c * .35)) * (i > 3 ? 1.4 : 1); g.rotation.y = Math.sin(f * (c > .1 ? 1 : 1.1) - i * .55) * (.09 + (anim === 2 || anim === 5 ? .1 : 0)); });
    const sbatti = (performance.now() / 1000 + this.root.id) % 3.4 < .11 || (anim === 3 && t > .3) || (anim === 10 && v < .1 && t > 1); this.occhi.forEach(o => o.scale.y = lerp(o.scale.y, sbatti ? .12 : 1, .5));
    this.or1.rotation.x = this['or-1'].rotation.x = -.1 - c * .35 - (anim === 4 ? .5 : 0);
    if (this.paura > .01) { const p = this.paura, tr = Math.sin(performance.now() / 1000 * 52) * .022 * p; this.busto.rotation.z += tr; this.testa.rotation.z -= tr * 1.5; this.testa.rotation.x += .22 * p; this.or1.rotation.x = this['or-1'].rotation.x = -.1 - .75 * p; if (pp.p > -.4) this.anche.position.y -= .07 * p; }
    if (this.tosse > 0 && this.male) { const q = Math.sin(performance.now() / 1000 * 5), e = Math.min(1, this.tosse); this.busto.rotation.z += .1 * q * e; this.testa.rotation.x += .3 * e; this.testa.rotation.z -= .16 * q * e; this.anche.position.y -= .05 * e; this.busto.scale.x += (.07 + .03 * Math.sin(performance.now() / 110)) * e; this.or1.rotation.x = this['or-1'].rotation.x = -.6; }
    else if (this.tosse > 0) { const q = this.tosse % 1.15, c = Math.max(Math.exp(-(((q - .3) / .07) ** 2)), Math.exp(-(((q - .62) / .07) ** 2))); this.testa.rotation.x += .5 * c + .12; this.busto.rotation.x += .1 * c; this.busto.scale.x += .05 * c; this.anche.position.y -= .025 * c; }
    // "dammi il dieci": tutte e due le mani avanti, palmo contro palmo a metà strada
    this.dieci = lerp(this.dieci || 0, anim === 7 ? 1 : 0, k);
    if (this.dieci > .02 && this.mezzo) {
      const q = t % 2.3, u = liscio(.2, .5, q) * (1 - liscio(1.45, 1.85, q)), r = this.root.scale.x, bu = this.busto; BQ.copy(bu.quaternion).invert(); const inv = BQ.clone();
      for (const s of [-1, 1]) { const br = this['br' + s]; B2.set(s * lerp(.2, .15, u), lerp(.78, 1.12 + dy, u) - .37 - pp.h - dy - bu.position.y, lerp(.34, this.mezzo, u) - bu.position.z - pp.z).divideScalar(1).sub(B1.set(0, 0, 0)); if (r !== 1) { B2.y += (1 / r - 1) * .9 * u; B2.z += (1 / r - 1) * this.mezzo * u; } B2.applyQuaternion(inv).sub(br.position); const l = B2.length(); BQ.setFromUnitVectors(GIU, B2.normalize()); br.quaternion.slerp(BQ, this.dieci); br.scale.y = lerp(br.scale.y, l / .33, this.dieci); }
    }
    // tempo scaduto: allarga le braccia, zampe in su, e scuote la testa
    this.resa = lerp(this.resa || 0, anim === 12 ? 1 : 0, k);
    if (this.resa > .02) {
      const q = t % 3.4, su = liscio(.1, .55, q) * (1 - liscio(2.5, 3.1, q)), v = this.verso || 0;
      for (const s of [-1, 1]) { const br = this['br' + s]; B2.set(s * (.62 + .5 * su), -.55 + .28 * su, .12 + .3 * su).normalize(); BQ.setFromUnitVectors(GIU, B2); br.quaternion.slerp(BQ, this.resa); br.scale.y = lerp(br.scale.y, 1.3, this.resa); }
      this.anche.position.y += .02 * su * this.resa; this.testa.rotation.y = lerp(this.testa.rotation.y, v * .62 + Math.sin(t * 3.1) * .2 * su, this.resa); this.testa.rotation.z = lerp(this.testa.rotation.z, (v || 1) * .2 * su, this.resa); this.testa.position.y = .1; 
    }
    // mangiare: le due zampe portano il boccone proprio davanti alla bocca
    this.mangia = lerp(this.mangia || 0, anim === 5 ? 1 : 0, k); this.boccone.visible = anim === 5 && this.mangia > .55;
    if (this.mangia > .02) {
      const giu = liscio(-.2, .9, Math.sin(t * 5.5)), b = B1.set(0, -.112, .335).applyEuler(this.testa.rotation).add(this.testa.position); b.y -= .035 + giu * .03; b.z -= .07 + giu * .11;
      for (const s of [-1, 1]) { const br = this['br' + s], d = B2.set(b.x + s * .05, b.y, b.z).sub(br.position), l = d.length(); BQ.setFromUnitVectors(GIU, d.normalize()); br.quaternion.slerp(BQ, this.mangia); br.scale.y = lerp(br.scale.y, l / .315, this.mangia); }
      this.boccone.position.set(b.x, b.y - .01, b.z + .05);
    }
    // capriola
    if (anim === 6) { const g = (t % 1.5) / 1.5, r = liscio(.15, .8, g); this.perno.rotation.x = r * Math.PI * 2; this.perno.position.y = .5 + Math.sin(Math.min(1, Math.max(0, (g - .1) / .75)) * Math.PI) * .75; } else if (anim === 11) { this.perno.rotation.x = Math.PI / 2 * liscio(0, 1.0, t); this.perno.position.y = .5; } else { this.perno.rotation.x = 0; this.perno.position.y = .5; }
  }
  imbocca(o) { this.boccone.clear(); o.rotation.set(0, 0, 0); this.boccone.add(o); }
  mano(s, v) { this['br' + s].getObjectByName('mano').getWorldPosition(v); return v; }
  capo(v) { return this.testa.localToWorld(v.set(0, .165, .05)); } // sommità del capo
  bocca(v) { return this.testa.localToWorld(v.set(0, -.08, .3)); }
}

export const opaco = (c, r = .8) => new T.MeshStandardMaterial({ color: c, roughness: r });
export const M = (g, m, x = 0, y = 0, z = 0) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; return o; };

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
// scivolone: all'indietro, gambe all'aria, poi ci si rialza (chiamare dopo aver messo posizione e rotazione)
export function caduta(root, q) { root.rotation.order = 'YXZ'; const k = q <= 0 || q >= 1 ? 0 : liscio(0, .22, q) * (1 - liscio(.72, 1, q)); root.rotation.x = -1.42 * k; root.position.y += .13 * k + Math.sin(Math.min(1, q / .3) * Math.PI) * .22 * (q > 0 ? 1 : 0); }
// --- gabbia
export function gabbia() {
  const g = new T.Group(), m = new T.MeshStandardMaterial({ color: '#c9a24e', metalness: .9, roughness: .28, envMapIntensity: 1.4 }), R = .72, H = 1.25, p = [];
  for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2, b = new T.CylinderGeometry(.016, .016, H, 8); b.translate(Math.cos(a) * R, H / 2, Math.sin(a) * R); p.push(b); if (i < 9) { const t = new T.TorusGeometry(R, .014, 6, 24, Math.PI); t.scale(1, .55, 1); t.rotateY(a); t.translate(0, H, 0); p.push(t); } }
  for (const [y, r] of [[.05, .035], [H * .55, .018], [H, .028]]) { const t = new T.TorusGeometry(R, r, 8, 40); t.rotateX(Math.PI / 2); t.translate(0, y, 0); p.push(t); }
  const an = new T.TorusGeometry(.09, .018, 8, 20); an.translate(0, H + R * .55 + .09, 0); p.push(an); const l = new T.BoxGeometry(.14, .16, .07); l.translate(0, H * .55, R + .03); p.push(l);
  g.add(M(mergeGeometries(p.map(q => q.toNonIndexed())), m)); return g;
}
