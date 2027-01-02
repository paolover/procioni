// Il paese: prato, stradine, case con finestre apribili, bidoni, alberi e recinto.
import * as T from './tre.min.js';
import { geoFungo } from './modelli.js';
import { FUNGHI, specieFungo } from './regole.js';
const { mergeGeometries } = T;
export const RAGGIO = 64;              // confine del paese
export const DAVANZALE = 0.8, FIN_W = 1.2, FIN_H = 1.15;
export const innevato = { neve: { value: 0 }, bagnato: { value: 0 } };
// aggiunge a un materiale la neve sulle superfici rivolte in alto e l'effetto bagnato
export function conNeve(m) {
  const prima = m.onBeforeCompile, chiave = m.customProgramCacheKey(); m.onBeforeCompile = (s, r) => {
    prima?.call(m, s, r); s.uniforms.uNeve = innevato.neve; s.uniforms.uBagnato = innevato.bagnato;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vSu;').replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n{ vec3 su=objectNormal;\n#ifdef USE_INSTANCING\nsu=mat3(instanceMatrix)*su;\n#endif\nvSu=normalize(mat3(modelMatrix)*su).y; }');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vSu; uniform float uNeve,uBagnato;').replace('#include <alphatest_fragment>', '#include <alphatest_fragment>\ndiffuseColor.rgb=mix(diffuseColor.rgb*(1.-.25*uBagnato),vec3(.86,.9,.96),smoothstep(.95-.75*uNeve,1.15-.75*uNeve,vSu+diffuseColor.g*.25)*step(.01,uNeve));').replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor*=1.-.4*uBagnato;');
  }; m.customProgramCacheKey = () => chiave + 'neve'; return m;
}
const LATO = 170;                      // metri coperti dalla mappa di strade

const PAESE = [
  // x, z, rotazione (0 = facciata verso +z), larghezza, profondità, piani, tinta, persiane, porta
  [-42, -15, 0, 9, 7, 1, '#e8cfa0', '#4c6b4f', '#6b3a22'], [-21, -14, 0, 9.5, 7.5, 2, '#e3a98a', '#3f5c4a', '#4a2f1e'],
  [0, -16, 0, 9, 7, 1, '#f1e6d2', '#8c3b2c', '#8c3b2c'], [21, -14, 0, 9.5, 7, 2, '#e6c06f', '#48624a', '#5b3420'], [42, -15, 0, 9, 7, 1, '#d9b9a6', '#3d5570', '#3d5570'],
  [-33, 15, 2, 9, 7, 2, '#f0dcb8', '#7a3a2a', '#5a3421'], [-11, 14, 2, 9, 7.5, 1, '#dfa27c', '#3f5f55', '#2f4a44'], [11, 16, 2, 9.5, 7, 2, '#f2ead8', '#4a6a86', '#4a6a86'], [33, 15, 2, 9, 7, 1, '#e9c98c', '#46603f', '#6b3a22'],
  [-31, -42, 0, 9, 7, 2, '#efdcc0', '#466a7c', '#4d3222'], [0, -43, 0, 9.5, 7.5, 1, '#e2b07e', '#48614a', '#48614a'], [31, -42, 0, 9, 7, 2, '#ecc9b0', '#7c3c2e', '#5a3020'],
  [-22, 42, 2, 9, 7, 1, '#e7d3a4', '#7d3d2d', '#7d3d2d'], [6, 44, 2, 9.5, 7, 2, '#dba585', '#3e5b48', '#4a2f1e'], [33, 41, 2, 9, 7, 1, '#f3e9d6', '#456180', '#456180']
];
export function casuale(s) { return () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

export const M4 = () => new T.Matrix4();
// coordinate della texture in metri, prese dalla faccia dominante
function uvMetri(g, scala) {
  if (g.index) g = g.toNonIndexed();
  const p = g.attributes.position, uv = new Float32Array(p.count * 2), a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3();
  for (let i = 0; i < p.count; i += 3) {
    a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1); c.fromBufferAttribute(p, i + 2);
    const n = b.clone().sub(a).cross(c.clone().sub(a)), x = Math.abs(n.x), y = Math.abs(n.y), z = Math.abs(n.z);
    [a, b, c].forEach((v, k) => { const [u, w] = y >= x && y >= z ? [v.x, -v.z] : x > z ? [v.z, v.y] : [v.x, v.y]; uv[(i + k) * 2] = u / scala; uv[(i + k) * 2 + 1] = w / scala; });
  }
  g.setAttribute('uv', new T.BufferAttribute(uv, 2));
  return g;
}
export class Secchio { // unisce molte forme dello stesso materiale in un solo oggetto
  constructor(mat, scala = 1, ombra = true) { this.mat = mat; this.scala = scala; this.ombra = ombra; this.g = []; }
  metti(g, col = '#fff', ...mm) {
    g = uvMetri(g, this.scala);
    const c = new T.Color(col), n = g.attributes.position.count, a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) c.toArray(a, i * 3);
    g.setAttribute('color', new T.BufferAttribute(a, 3));
    for (const m of mm) g.applyMatrix4(m);
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(k)) g.deleteAttribute(k);
    this.g.push(g);
  }
  box(w, h, d, x, y, z, col, ...mm) { const g = new T.BoxGeometry(w, h, d); g.translate(x, y, z); this.metti(g, col, ...mm); }
  fatto(scena) { const m = new T.Mesh(mergeGeometries(this.g), this.mat); m.castShadow = this.ombra; m.receiveShadow = true; m.matrixAutoUpdate = false; scena.add(m); return m; }
}
const strade = [
  { w: 5.5, p: [[-66, -3], [-40, 1.5], [-14, -1.5], [12, 1], [38, -1], [66, 2]] },
  { w: 4, p: [[-10.5, 0], [-11, -14], [-12, -29], [-31, -31], [-48, -30]] }, { w: 4, p: [[-12, -29], [0, -31], [18, -29], [31, -31], [50, -30]] },
  { w: 4, p: [[10.5, 0], [11, -14], [12, -30]] }, { w: 4, p: [[0, 0], [0.5, 14], [-1, 29], [-22, 31], [-42, 30]] }, { w: 4, p: [[-1, 29], [10, 31], [33, 29], [50, 30]] }
];

// "piano" descrive un altro ambiente (vedi citta.js); senza, si costruisce il paese
export function creaMondo(scena, tex, qualita, piano = null) {
  const rnd = casuale(11), CASE = piano ? piano.case : PAESE;
  const mondo = { bersagli: [], muri: [], gradini: [], cerchi: [], case: CASE };
  mondo.fontana = (x, z, R) => { const k = mondo.bersagli.filter(b => b.tipo === 'v').length, c = new T.Vector3(x, .7, z); mondo.bersagli.push({ id: 'v' + k, tipo: 'v', R, c, n: new T.Vector3(0, 0, 1), posto: c.clone().setY(0), box: new T.Box3().setFromCenterAndSize(c, new T.Vector3(R * 2, 1.9, R * 2)) }); };
  const rip = t => { t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4; return t; };
  Object.keys(tex).forEach(k => !['cielo', 'foglie', 'luce'].includes(k) && rip(tex[k]));

  // --- mappa strade (R) e case (G)
  const cv = document.createElement('canvas'); cv.width = cv.height = 1024; const k = cv.getContext('2d', { willReadFrequently: true });
  const px = v => (v / LATO + .5) * 1024;
  k.fillStyle = '#000'; k.fillRect(0, 0, 1024, 1024); k.lineCap = k.lineJoin = 'round'; k.globalCompositeOperation = 'lighter';
  const traccia = (p, w) => {
    for (let i = 0; i < 5; i++) {
      k.strokeStyle = 'rgb(52,0,0)'; k.lineWidth = (w * (1.25 - i * .13)) / LATO * 1024; k.beginPath(); k.moveTo(px(p[0][0]), px(p[0][1]));
      for (let j = 1; j < p.length - 1; j++) k.quadraticCurveTo(px(p[j][0]), px(p[j][1]), px((p[j][0] + p[j + 1][0]) / 2), px((p[j][1] + p[j + 1][1]) / 2));
      const u = p[p.length - 1]; k.lineTo(px(u[0]), px(u[1])); k.stroke();
    }
  };
  if (piano) { k.globalCompositeOperation = 'source-over'; piano.dipingi(k, px, 1024 / LATO); } else strade.forEach(s => traccia(s.p, s.w));
  if (!piano) for (const [x, z, r, w, d] of CASE) {
    const f = r === 0 ? 1 : -1, zp = z + f * d / 2, meta = Math.abs(z) < 25 ? 0 : -Math.sign(z) * -30;
    traccia([[x, zp], [x + .4, (zp + meta) / 2], [x, meta]], 1.7);
    k.fillStyle = 'rgb(0,255,0)'; k.fillRect(px(x - w / 2 - .15), px(z - d / 2 - .15), (w + .3) / LATO * 1024, (d + .3) / LATO * 1024);
  }
  const mappa = new T.CanvasTexture(cv); mappa.flipY = false; mappa.colorSpace = T.NoColorSpace;
  const dati = k.getImageData(0, 0, 1024, 1024).data;
  const strada = (x, z) => { const i = (Math.floor(px(z)) * 1024 + Math.floor(px(x))) * 4; return (dati[i] || 0) / 255; };
  mondo.strada = strada;

  // --- terreno: foto di prato + ghiaia, sfuma nel panorama fotografico
  const mt = new T.MeshStandardMaterial({ map: tex.erba, roughness: 1, transparent: true, envMapIntensity: .55 });
  mt.onBeforeCompile = s => {
    s.uniforms.uNeve = innevato.neve; s.uniforms.uBagnato = innevato.bagnato; s.uniforms.uMappa = { value: mappa }; s.uniforms.uGhiaia = { value: tex.ghiaia };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vW; uniform sampler2D uMappa,uGhiaia; uniform float uNeve,uBagnato;').replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,mix(.75,.22+gh.r*.5,r),uBagnato*(1.-uNeve));')
      .replace('#include <map_fragment>', `
        vec2 q=vW.xz; vec3 e1=texture2D(map,q*.21).rgb, e2=texture2D(map,q.yx*.047+.3).rgb, e3=texture2D(map,q*.013+.7).rgb;
        vec3 erba=e1*(.55+1.6*dot(e2,vec3(.4)))*mix(vec3(1.02,1.,.9),vec3(1.32,1.12,.72),smoothstep(.1,.3,e3.g));
        vec3 gh=texture2D(uGhiaia,q*.33).rgb*(.75+.6*texture2D(uGhiaia,q*.06).r);
        float r=texture2D(uMappa,q/${LATO}.+.5).r; r=smoothstep(.35,.65,r+(e1.g-.13)*-1.2+(gh.r-.25)*.5);
        diffuseColor.rgb=mix(erba,gh,r)*1.15*(1.-.38*uBagnato); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.8,.85,.92)*(.93+.1*e1.g),uNeve*smoothstep(1.02-1.1*uNeve,1.4-1.1*uNeve,.35+gh.r*.7+e3.g*1.2-r*.22)); diffuseColor.a=1.-smoothstep(78.,125.,length(q));`);
  };
  if (piano) piano.terreno(scena, tex, mondo, mappa, LATO); else { const terra = new T.Mesh(new T.CircleGeometry(130, 64).rotateX(-Math.PI / 2), mt); terra.receiveShadow = true; scena.add(terra); }

  // --- materiali
  const std = (n, o = {}) => conNeve(new T.MeshStandardMaterial({ map: tex[n], normalMap: tex[n + '_n'], vertexColors: true, roughness: .9, ...o }));
  const S = {
    muro: new Secchio(std('intonaco'), 3), pietra: new Secchio(std('pietra'), 1.8), tetto: new Secchio(std('tetto', { roughness: .8 }), 2.1),
    legno: new Secchio(std('legno', { roughness: .62 }), .8),
    dentro: new Secchio(new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }), 1, false),
    ferro: new Secchio(conNeve(new T.MeshStandardMaterial({ vertexColors: true, roughness: .45, metalness: .35 })), 1), liscio: new Secchio(conNeve(new T.MeshStandardMaterial({ vertexColors: true, roughness: .8 })), 1),
  };
  const matB = new T.MeshStandardMaterial({ color: '#aeb4b6', metalness: .85, roughness: .38 }); conNeve(matB);
  const fin = []; // tutte le finestre (anche ai piani alti)
  const buco = (sh, x, y, w, h) => { const p = new T.Path(); p.moveTo(x - w / 2, y); p.lineTo(x - w / 2, y + h); p.lineTo(x + w / 2, y + h); p.lineTo(x + w / 2, y); p.closePath(); sh.holes.push(p); };

  // scatola aperta verso l'esterno: la stanza che si intravede da finestre e porte
  const TINTE = ['#c98f52', '#b98148', '#f0cf94', '#6f4526', '#dba765'];
  const stanzetta = (w, h, d, y, z) => { const g = new T.BoxGeometry(w, h, d).toNonIndexed(); g.translate(0, y, z); for (const n of ['position', 'normal', 'uv']) { const a = g.attributes[n], q = a.itemSize, v = Array.from(a.array); v.splice(24 * q, 6 * q); g.setAttribute(n, new T.Float32BufferAttribute(v, q)); } return g; };
  const porte = [];
  CASE.forEach(([cx, cz, r, w, d, piani, tinta, pers, porta], ic) => {
    const MC = M4().makeRotationY(r * Math.PI / 2).setPosition(cx, 0, cz), h = piano ? .5 + piani * 3.05 : piani === 2 ? 5.9 : 3.3, tan = piano ? piano.tan || 0 : .62, spo = piano ? piano.spo || .1 : .6;
    const lati = piano ? [
      { a: 0, off: d / 2, w, fin: [-3.7, 3.7], porta: true }, { a: Math.PI, off: d / 2, w, fin: [-3, 3] }, { a: Math.PI / 2, off: w / 2 + .005, w: d - .02, fin: [0] }, { a: -Math.PI / 2, off: w / 2 + .005, w: d - .02, fin: [0] }
    ] : [
      { a: 0, off: d / 2, w, fin: [-2.75, 2.75], porta: true }, { a: Math.PI, off: d / 2, w, fin: [-2.3, 2.3] },
      { a: Math.PI / 2, off: w / 2 + .005, w: d - .02, fin: [0], timpano: true }, { a: -Math.PI / 2, off: w / 2 + .005, w: d - .02, fin: [0], timpano: true }
    ];
    for (const l of lati) {
      const ML = MC.clone().multiply(M4().makeRotationY(l.a)).multiply(M4().makeTranslation(0, 0, l.off));
      const sh = new T.Shape(); sh.moveTo(-l.w / 2, 0); sh.lineTo(l.w / 2, 0); sh.lineTo(l.w / 2, h);
      if (l.timpano) sh.lineTo(0, h + l.w / 2 * tan);
      sh.lineTo(-l.w / 2, h); sh.closePath();
      const torre = piano && piano.torre(ic); const livelli = !piano && piani === 2 ? [DAVANZALE, 3.75] : [DAVANZALE]; if (piano) piano.facciata(ML, l, piani, pers, S, ic);
      for (const y of livelli) for (const x of (l.porta && y > 2 ? [-2.75, 0, 2.75] : l.fin)) {
        if (piano && !piano.finestra(ic, l, x)) continue;
        const ne = piano && y < 2 && piano.negozio(ic, l, x); if (ne) { buco(sh, x, .95, 2.5, 1.72); piano.bottega(ne, ML.clone().multiply(M4().makeTranslation(x, 0, 0)), S, mondo, scena, ic, stanzetta); continue; }
        buco(sh, x, y, FIN_W, FIN_H);
        const MF = ML.clone().multiply(M4().makeTranslation(x, y, 0));
        fin.push({ M: MF, terra: y < 2 });
        // telaio, davanzale, persiane
        const F = '#f4efe4', q = .07;
        S.legno.box(FIN_W, q, .14, 0, q / 2, -.14, F, MF); S.legno.box(FIN_W, q, .14, 0, FIN_H - q / 2, -.14, F, MF);
        S.legno.box(q, FIN_H, .14, -FIN_W / 2 + q / 2, FIN_H / 2, -.14, F, MF); S.legno.box(q, FIN_H, .14, FIN_W / 2 - q / 2, FIN_H / 2, -.14, F, MF);
        S.pietra.box(FIN_W + .3, .08, .42, 0, -.04, .04, '#f3eee2', MF);
        S.muro.box(FIN_W + .28, .14, .05, 0, FIN_H + .07, .02, '#fffaf0', MF);
        if (!piano) for (const s of [-1, 1]) {
          const X = s * (FIN_W / 2 + .34), sw = .6;
          S.legno.box(.06, FIN_H, .05, X - sw / 2 + .03, FIN_H / 2, .05, pers, MF); S.legno.box(.06, FIN_H, .05, X + sw / 2 - .03, FIN_H / 2, .05, pers, MF);
          for (const yy of [.04, FIN_H / 2, FIN_H - .04]) S.legno.box(sw - .1, .08, .05, X, yy, .05, pers, MF);
          for (let i = 0; i < 12; i++) { const g = new T.BoxGeometry(sw - .11, .075, .012); g.rotateX(.6); g.translate(X, .1 + i * (FIN_H - .16) / 12 + .03, .05); S.legno.metti(g, pers, MF); }
        }
        // stanza illuminata dietro la finestra e tende
        const gn = stanzetta(2, 1.9, 1.5, .6, -1.06), nn = gn.attributes.position.count, tint = TINTE;
        S.dentro.metti(gn, '#fff', MF); const ga = S.dentro.g[S.dentro.g.length - 1].attributes.color;
        for (let i = 0; i < nn; i++) { const c = new T.Color(tint[Math.floor(i / 6)]).multiplyScalar(y > 2 ? .35 : .62); c.toArray(ga.array, i * 3); }
        const mob = ['#7a4a2a', '#94572e', '#486a74', '#8a3b34'][Math.floor(rnd() * 4)];
        S.dentro.box(.5, .7, .05, (rnd() - .5) * .8, .8, -1.76, mob, MF);
        S.dentro.box(.34, .52, .02, (rnd() - .5) * .2 + .1, .82, -1.72, '#e9d8b0', MF);
        for (const s of [-1, 1]) {
          const t = new T.PlaneGeometry(.34, 1.2, 12, 1), tp = t.attributes.position; for (let i = 0; i < tp.count; i++) tp.setZ(i, Math.sin(tp.getX(i) * 55) * .025);
          t.translate(s * .5, .58, -.4); t.computeVertexNormals(); S.dentro.metti(t, y > 2 ? '#8f8a80' : '#d9cdb8', MF);
        }
        if (y < 2) {
          const c = new T.Vector3(0, FIN_H / 2, 0).applyMatrix4(MF), n = new T.Vector3(0, 0, 1).transformDirection(MF);
          mondo.bersagli.push({ id: 'f' + mondo.bersagli.filter(b => b.id[0] === 'f').length, tipo: 'f', c, n, M: MF, iFin: fin.length - 1, box: new T.Box3().setFromCenterAndSize(c, new T.Vector3(Math.abs(n.x) > .5 ? .5 : 2.5, 1.5, Math.abs(n.x) > .5 ? 2.5 : .5)), posto: c.clone().addScaledVector(n, .86).setY(0), casa: ic });
        }
      }
      if (l.porta) {
        buco(sh, 0, .02, 1.1, 2.2);
        const gd = stanzetta(1.5, 2.4, 2, 1.23, -1.3), nd = gd.attributes.position.count; S.dentro.metti(gd, '#fff', ML); { const ga = S.dentro.g[S.dentro.g.length - 1].attributes.color; for (let i = 0; i < nd; i++) new T.Color(TINTE[Math.floor(i / 6)]).multiplyScalar(.62).toArray(ga.array, i * 3); }
        { const c = new T.Vector3(0, 1.12, 0).applyMatrix4(ML), n = new T.Vector3(0, 0, 1).transformDirection(ML), gr = new T.Vector3(0, 0, .4).applyMatrix4(ML);
          mondo.bersagli.push({ id: 'p' + porte.length, tipo: torre ? 'e' : 'p', c, n, iP: porte.length, M: ML, box: new T.Box3().setFromCenterAndSize(c, new T.Vector3(1.3, 2.3, .5)), posto: c.clone().addScaledVector(n, .62).setY(0), casa: ic }); porte.push([ML, porta]); mondo.gradini.push([gr.x, gr.z]); }
        S.muro.box(.16, 2.36, .06, -.63, 1.18, .02, '#fffaf0', ML); S.muro.box(.16, 2.36, .06, .63, 1.18, .02, '#fffaf0', ML); S.muro.box(1.42, .16, .06, 0, 2.32, .02, '#fffaf0', ML);
        S.pietra.box(1.7, .14, .8, 0, .07, .4, '#efe6d6', ML);
        // tettoia
        if (piano) S.muro.box(2.3, .16, 1.15, 0, 2.72, .5, '#dcd6cb', ML); else { const tt = new T.BoxGeometry(1.9, .08, 1.0); tt.rotateX(.32); tt.translate(0, 2.72, .42); S.tetto.metti(tt, '#fff', ML); }
        if (!piano) for (const s of [-1, 1]) { const g = new T.BoxGeometry(.07, .07, .85); g.rotateX(-.75); g.translate(s * .8, 2.33, .3); S.legno.metti(g, '#6d4a30', ML); }
        // due bidoni ai lati della porta
        for (const s of [-1, 1]) {
          const p = new T.Vector3(s * 1.42, 0, .62).applyMatrix4(ML), n = new T.Vector3(0, 0, 1).transformDirection(ML);
          mondo.bersagli.push({ id: 'b' + mondo.bersagli.filter(b => b.id[0] === 'b').length, tipo: 'b', c: p.clone().setY(.5), n, box: new T.Box3().setFromCenterAndSize(p.clone().setY(.5), new T.Vector3(.9, 1.2, .9)), posto: p.clone().addScaledVector(n, .72), casa: ic });
          mondo.cerchi.push([p.x, p.z, .3]);
        }
      }
      const g = new T.ExtrudeGeometry(sh, { depth: .3, bevelEnabled: false, curveSegments: 1 }); g.translate(0, 0, -.3); S.muro.metti(g, tinta, ML);
      // zoccolo in pietra
      if (l.porta) for (const s of [-1, 1]) S.pietra.box(l.w / 2 - .7, .5, .1, s * (l.w / 4 + .35), .25, .03, '#fff', ML);
      else S.pietra.box(l.w + .12, .5, .1, 0, .25, .03, '#fff', ML);
      if (l.timpano) { const o = new T.CylinderGeometry(.26, .26, .05, 20); o.rotateX(Math.PI / 2); o.translate(0, h + .55, .02); S.legno.metti(o, '#4a3524', ML); }
      else if (!piano) S.legno.box(w + .9, .14, .1, 0, h - .16, .52, '#7b5a3e', ML); // grondaia/fascia
    }
    // tetto a due falde
    const ang = Math.atan(tan), run = d / 2 + .6, lung = run / Math.cos(ang), top = h + d / 2 * tan;
    if (piano) piano.tetto(MC, w, d, h, ic, S); else for (const s of [0, Math.PI]) {
      const g = uvMetri(new T.BoxGeometry(w + 1, .16, lung), 2.1); g.translate(0, .1, lung / 2);
      const uv = g.attributes.uv.clone(); g.rotateX(ang); g.translate(0, top, 0);
      S.tetto.metti(g, '#fff', M4().makeRotationY(s), MC); S.tetto.g[S.tetto.g.length - 1].setAttribute('uv', uv);
    }
    const colmo = new T.CylinderGeometry(.14, .14, w + 1.02, 8, 1); colmo.rotateZ(Math.PI / 2); colmo.translate(0, top + .16, 0); if (!piano) S.tetto.metti(colmo, '#d8a58a', MC);
    if (!(piano && piano.torre(ic))) { const kx = (ic % 2 ? 1 : -1) * w * .28; const kz = d * .2, bocca = top + 1.12; // comignolo cavo: quattro pareti, cornice e interno nero
    for (const [lx, lz, ox, oz] of [[.95, .125, 0, .4125], [.95, .125, 0, -.4125], [.125, .7, .4125, 0], [.125, .7, -.4125, 0]]) { S.pietra.box(lx, 2.2, lz, kx + ox, bocca - 1.1, kz + oz, '#e9dccb', MC); }
    for (const [lx, lz, ox, oz] of [[1.05, .17, 0, .44], [1.05, .17, 0, -.44], [.17, .71, .44, 0], [.17, .71, -.44, 0]]) S.pietra.box(lx, .1, lz, kx + ox, bocca - .1, kz + oz, '#c9a58c', MC);
    { const g = new T.BoxGeometry(.698, 2.1, .698).toNonIndexed(); for (const n of ['position', 'normal', 'uv']) { const at = g.attributes[n], q = at.itemSize, v = Array.from(at.array); v.splice(12 * q, 6 * q); g.setAttribute(n, new T.Float32BufferAttribute(v, q)); } g.translate(kx, bocca - 1.07, kz); S.dentro.metti(g, '#0d0907', MC); }
    { // grondaia: da qui i procioni salgono sul tetto e raggiungono il camino
      const sg = Math.sign(kx), px = sg * (w / 2 - .22), zf = d / 2, W3 = (x, y, z) => new T.Vector3(x, y, z).applyMatrix4(MC), yt = z => top - z * tan + .215, yE = yt(zf + spo), rame = piano ? '#8d9296' : '#a9653c', PI = piano ? S.ferro : S.legno;
      const gt = new T.CylinderGeometry(.05, .05, yE - .1, 12); gt.translate(px, (yE - .1) / 2, zf + spo + .08); PI.metti(gt, rame, MC); if (!piano) S.legno.box(w + 1, .1, .13, 0, yE - .17, zf + .67, rame, MC); for (const y of piano ? Array.from({ length: piani * 2 }, (_, i) => .5 + i * 1.52) : [.45, yE * .5, yE - .55]) PI.box(piano ? .16 : .05, .05, spo + .1, px, y, zf + (spo + .08) / 2, piano ? '#6d7276' : '#6d4530', MC);
      const P0 = W3(px, 0, zf + spo + .44), n = new T.Vector3(0, 0, 1).transformDirection(MC), lato = new T.Vector3(sg, 0, 0).transformDirection(MC), a0 = W3(-w / 2, h + .1, -zf - .6), a1 = W3(w / 2, top + 1.6, zf + .6), ryC = Math.atan2(-lato.x, -lato.z), ryG = Math.atan2(-n.x, -n.z);
      mondo.bersagli.push({ id: 't' + ic, tipo: 't', casa: ic, n, c: W3(px, 1.7, zf + spo + .08), posto: P0, box: new T.Box3().setFromPoints([a0, a1]), box2: new T.Box3().setFromPoints([W3(px - .4, 0, zf + .2), W3(px + .4, h, zf + spo + .35)]),
        via: [[P0, 'cammina'], [W3(px, yE + .02, zf + spo + .44), 'sale', ryG], [W3(px - sg * .1, yt(zf - (piano ? .5 : -.1)), zf - (piano ? .5 : -.1)), 'tetto'], [W3(kx + sg * 1.3, yt(kz), kz), 'tetto'], [W3(kx + sg * .84, yt(kz) + .02, kz), 'tetto'], [W3(kx + sg * .84, bocca - .08, kz), 'sale', ryC], [W3(kx, bocca, kz), 'tuffo', ryC]], lato });
    }
    } const [ww, dd] = r % 2 ? [d, w] : [w, d]; mondo.muri.push({ x0: cx - ww / 2, x1: cx + ww / 2, z0: cz - dd / 2, z1: cz + dd / 2, h: top });
  });

  // --- recinto di legno lungo il confine
  if (piano) piano.arredo(scena, S, mondo, tex); const nPali = piano ? 0 : 130;
  for (let i = 0; i < nPali; i++) {
    const a = i / nPali * Math.PI * 2, R = RAGGIO + 1.5, x = Math.cos(a) * R, z = Math.sin(a) * R; if (strada(x, z) > .3) continue;
    const g = new T.CylinderGeometry(.07, .09, 1.25, 7); g.translate(x, .6, z); S.legno.metti(g, '#8a6a4b');
    const L = 2 * Math.PI * R / nPali; for (const y of [.45, .95]) S.legno.box(L, .1, .05, 0, y, 0, '#94734f', M4().makeRotationY(-a - Math.PI / 2 - Math.PI / nPali).setPosition(Math.cos(a + Math.PI / nPali) * R, 0, Math.sin(a + Math.PI / nPali) * R));
  }
  if (!piano) { // fontanella di pietra in piazza
    const x = 8.2, z = 9.4, la = (p, c, Q = S.pietra) => { const g = new T.LatheGeometry(p.map(q => new T.Vector2(...q)), 40); g.translate(x, 0, z); Q.metti(g, c); }; la([[1.0, 0], [1.0, .42], [1.06, .44], [1.06, .52], [.82, .52], [.82, .44], [.86, .1], [0, .1]], '#e9dfcd'); la([[.24, .1], [.2, .9], [.3, .98], [.3, 1.06], [.12, 1.16], [.1, 1.3], [0, 1.36]], '#e9dfcd'); for (let i = 0; i < 4; i++) { const a = i * 1.571 + .785, g = new T.CylinderGeometry(.03, .03, .22, 10); g.rotateX(Math.PI / 2); g.translate(0, .82, .3); g.rotateY(a); g.translate(x, 0, z); S.ferro.metti(g, '#b08a4a'); const w = new T.CylinderGeometry(.018, .03, .42, 8); w.translate(0, .6, .41); w.rotateY(a); w.translate(x, 0, z); S.dentro.metti(w, '#dff2f8'); } const ac = new T.Mesh(new T.CircleGeometry(.84, 36).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({ color: '#6fb0b8', roughness: .06, envMapIntensity: 1.8 })); ac.position.set(x, .4, z); scena.add(ac); mondo.cerchi.push([x, z, 1.08]); mondo.fontana(x, z, 1.08);
  }
  for (const s of Object.values(S)) if (s.g.length) s.fatto(scena);
  // porte che si aprono
  const sp = new Secchio(S.legno.mat, .8); sp.box(1.1, 2.2, .07, .55, 1.1, 0); for (const y of [.58, 1.6]) sp.box(.78, .7, .03, .55, y, .045);
  const ante0 = new T.InstancedMesh(mergeGeometries(sp.g), S.legno.mat, porte.length), pg = new T.SphereGeometry(.045, 12, 8); pg.translate(.97, 1.06, .085);
  const pomi = new T.InstancedMesh(pg, new T.MeshStandardMaterial({ color: '#d9b45a', metalness: .8, roughness: .35 }), porte.length); ante0.castShadow = ante0.receiveShadow = true; ante0.frustumCulled = pomi.frustumCulled = false; scena.add(ante0, pomi);
  mondo.apriPorta = (b, a) => { const m = M4().makeRotationY(a * 1.65).setPosition(-.55, .02, -.16).premultiply(b.M); ante0.setMatrixAt(b.iP, m); pomi.setMatrixAt(b.iP, m); ante0.instanceMatrix.needsUpdate = pomi.instanceMatrix.needsUpdate = true; };
  for (const b of mondo.bersagli) if (b.iP !== undefined) { mondo.apriPorta(b, 0); ante0.setColorAt(b.iP, new T.Color(porte[b.iP][1])); }
  mondo.quota = (x, z) => mondo.gradini.some(g => Math.abs(x - g[0]) < .85 && Math.abs(z - g[1]) < .4) ? .14 : piano ? piano.quota(x, z) : 0;

  // --- ante delle finestre (si aprono)
  const aw = FIN_W / 2 - .07, tel = [], q = .055;
  for (const [w, h, x, y] of [[aw, q, aw / 2, .07 + q / 2], [aw, q, aw / 2, FIN_H - .07 - q / 2], [q, FIN_H - .14, q / 2, FIN_H / 2], [q, FIN_H - .14, aw - q / 2, FIN_H / 2], [aw, .03, aw / 2, FIN_H / 2]]) { const g = new T.BoxGeometry(w, h, .05); g.translate(x, y, 0); tel.push(g.toNonIndexed()); }
  const vg = new T.PlaneGeometry(aw - .06, FIN_H - .2); vg.translate(aw / 2, FIN_H / 2, 0);
  const ante = new T.InstancedMesh(mergeGeometries(tel), new T.MeshStandardMaterial({ color: '#f4efe4', roughness: .55 }), fin.length * 2);
  const vetri = new T.InstancedMesh(vg, new T.MeshStandardMaterial({ color: '#a9c0cc', roughness: .04, metalness: .0, transparent: true, opacity: .3, side: T.DoubleSide, envMapIntensity: 2.6 }), fin.length * 2);
  ante.receiveShadow = true; ante.frustumCulled = vetri.frustumCulled = false; scena.add(ante, vetri);
  const mm = M4(), m2 = M4();
  const posaFin = (i, a) => {
    for (const s of [0, 1]) {
      m2.makeRotationY(s ? Math.PI - a : a).setPosition(s ? FIN_W / 2 - .07 : -FIN_W / 2 + .07, 0, -.16); mm.multiplyMatrices(fin[i].M, m2);
      ante.setMatrixAt(i * 2 + s, mm); vetri.setMatrixAt(i * 2 + s, mm);
    }
    ante.instanceMatrix.needsUpdate = vetri.instanceMatrix.needsUpdate = true;
  };
  fin.forEach((_, i) => posaFin(i, 0));
  mondo.apriFinestra = (b, a) => posaFin(b.iFin, a * 1.75);

  // --- bidoni
  const bid = mondo.bersagli.filter(b => b.tipo === 'b'), prof = [];
  prof.push(new T.Vector2(0, .02), new T.Vector2(.24, .02)); for (let i = 0; i <= 40; i++) prof.push(new T.Vector2(.25 + i / 40 * .05 + (i % 8 === 4 ? .014 : 0), .03 + i / 40 * .75)); prof.push(new T.Vector2(.32, .79), new T.Vector2(.31, .81), new T.Vector2(.28, .8), new T.Vector2(.26, .1));
  const corpo = new T.InstancedMesh(new T.LatheGeometry(prof, 22), matB, bid.length); corpo.material.side = T.DoubleSide;
  const lid = []; { const l = new T.LatheGeometry([[0, .1], [.12, .095], [.26, .05], [.335, .02], [.34, -.03], [.325, -.03]].map(p => new T.Vector2(...p)), 22); const mn = new T.TorusGeometry(.07, .014, 6, 14, Math.PI); mn.translate(0, .09, 0); lid.push(l.toNonIndexed(), mn.toNonIndexed()); lid.forEach(g => g.translate(0, 0, .33)); }
  const coperchi = new T.InstancedMesh(mergeGeometries(lid), matB, bid.length);
  corpo.castShadow = coperchi.castShadow = corpo.receiveShadow = true; corpo.frustumCulled = coperchi.frustumCulled = false; scena.add(corpo, coperchi);
  const e = new T.Euler(), quat = new T.Quaternion(), uno = new T.Vector3(1, 1, 1), v = new T.Vector3();
  bid.forEach((b, i) => { b.iB = i; b.ry = Math.atan2(b.n.x, b.n.z); corpo.setMatrixAt(i, M4().makeTranslation(b.c.x, 0, b.c.z)); });
  // il coperchio ruota sul bordo posteriore
  mondo.apriBidone = (b, a, trema = 0) => {
    quat.setFromEuler(e.set(-a * 1.7, b.ry, Math.sin(trema * 40) * .12 * a, 'YXZ'));
    mm.compose(v.set(b.c.x - b.n.x * .33, .82, b.c.z - b.n.z * .33), quat, uno); coperchi.setMatrixAt(b.iB, mm); coperchi.instanceMatrix.needsUpdate = true;
  };
  bid.forEach(b => mondo.apriBidone(b, 0));

  // --- alberi
  const tr = [], libero = (x, z, m) => !mondo.muri.some(c => x > c.x0 - m && x < c.x1 + m && z > c.z0 - m && z < c.z1 + m);
  if (piano) for (const [x, z, s] of piano.alberi) { tr.push({ x, z, s, a: rnd() * 6.28, oro: rnd() < .25, k: rnd() < .5 ? 0 : 1 }); mondo.cerchi.push([x, z, .42]); }
  else for (let t = 0; t < 4000 && tr.length < 74; t++) {
    const fuori = tr.length >= 38, a = rnd() * 6.283, R = fuori ? 69 + rnd() * 34 : Math.sqrt(rnd()) * 60, x = Math.cos(a) * R, z = Math.sin(a) * R;
    if (Math.hypot(x - 5, z - 7) < 10 || (!fuori && !libero(x, z, 3.6)) || strada(x, z) > .05 || tr.some(o => Math.hypot(o.x - x, o.z - z) < 6)) continue;
    tr.push({ x, z, s: .75 + rnd() * .6, a: rnd() * 6.28, oro: rnd() < .2, k: rnd() < .5 ? 0 : 1 }); if (!fuori) mondo.cerchi.push([x, z, .42]);
  }
  mondo.alberi = tr; tr.forEach((t, i) => { if (Math.hypot(t.x, t.z) < 61) { const c = new T.Vector3(t.x, 1.3, t.z); mondo.bersagli.push({ id: 'a' + i, tipo: 'a', c, n: new T.Vector3(0, 0, 1), posto: c.clone().setY(0), s: t.s, box: new T.Box3().setFromCenterAndSize(c, new T.Vector3(1.1, 3, 1.1)) }); } });
  const dep = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, map: tex.foglie, alphaTest: .5 });
  const matF = new T.MeshStandardMaterial({ map: tex.foglie, alphaTest: .5, side: T.DoubleSide, roughness: .75, vertexColors: true, envMapIntensity: .9 });
  const vento = { value: 0 }; mondo.vento = vento; mondo.fuoco = { value: new T.Vector3(0, -99, 0) };
  matF.onBeforeCompile = s => { s.uniforms.uT = vento; s.uniforms.uF = mondo.fuoco; // le foglie tra la telecamera e il procione si diradano
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uF; varying vec3 vWf;').replace('#include <map_fragment>', '#include <map_fragment>\n{ vec3 a=cameraPosition, d=uF-a; float q=clamp(dot(vWf-a,d)/dot(d,d),0.,.93); float l=distance(vWf,a+d*q); float k=smoothstep(.55,1.5,l); if(q>0.&&q<.93&&k<fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))))) discard; }');
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT; varying vec3 vWf;').replace('#include <begin_vertex>', '#include <begin_vertex>\n#ifdef USE_INSTANCING\nfloat f=instanceMatrix[3][0]; transformed.xz+=.06*sin(uT*1.6+f+position.y*2.+position.x*3.)*vec2(1.,.6);\nvWf=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;\n#endif'); };
  matF.customProgramCacheKey = () => 'foglie'; conNeve(matF);
  for (const tipo of [0, 1]) {
    const chioma = [], tronco = [], n = qualita > 1 ? 190 : 130, lobi = Array.from({ length: 7 }, (_, i) => i ? [Math.cos(i * 1.05) * (1.1 - tipo * .3), 3.4 + rnd() * 1.8 + tipo * .7, Math.sin(i * 1.05) * (1.1 - tipo * .3), .95 + rnd() * .35] : [0, 5 + tipo * .9, 0, 1.25]);
    for (let i = 0; i < n; i++) {
      const L = lobi[i % 7], d = new T.Vector3(rnd() - .5, rnd() - .42, rnd() - .5).normalize(), r = L[3] * (.62 + .4 * rnd()), g = new T.PlaneGeometry(1.35, 1.35), p = new T.Vector3(L[0], L[1], L[2]).addScaledVector(d, r);
      g.rotateZ(rnd() * 6.28); g.rotateX((rnd() - .5) * 2.4); g.rotateY(rnd() * 6.28); g.translate(p.x, p.y, p.z);
      const nm = g.attributes.normal, nv = p.clone().sub(new T.Vector3(0, 3.7, 0)).normalize().lerp(d, .5).normalize(), sh = Math.min(1, .5 + .28 * (p.y - 2.6)), c = new Float32Array(12);
      for (let j = 0; j < 4; j++) { nm.setXYZ(j, nv.x, nv.y, nv.z); c[j * 3] = c[j * 3 + 1] = c[j * 3 + 2] = sh * (.85 + rnd() * .3); }
      g.setAttribute('color', new T.BufferAttribute(c, 3)); chioma.push(g);
    }
    const ramo = (a, b, r0, r1) => { const d = b.clone().sub(a), g = new T.CylinderGeometry(r1, r0, d.length(), 8, 3); g.translate(0, d.length() / 2, 0); g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize())); g.translate(a.x, a.y, a.z); tronco.push(g); };
    const V = (...a) => new T.Vector3(...a); ramo(V(0, -.2, 0), V(.08, 1.3, .04), .3, .19); ramo(V(.08, 1.25, .04), V(0, 4.4, 0), .195, .07); lobi.slice(1).forEach((l, i) => ramo(V(.05, 1.5 + i * .22, .03), V(l[0], l[1], l[2]), .1, .03));
    const miei = tr.filter(t => t.k === tipo), ic = new T.InstancedMesh(mergeGeometries(chioma), matF, miei.length), it = new T.InstancedMesh(mergeGeometries(tronco), new T.MeshStandardMaterial({ map: tex.legno, normalMap: tex.pietra_n, color: '#6d5643', roughness: 1 }), miei.length);
    miei.forEach((t, i) => { mm.compose(v.set(t.x, 0, t.z), quat.setFromEuler(e.set(0, t.a, 0)), new T.Vector3(t.s, t.s * (1 + .15 * tipo), t.s)); ic.setMatrixAt(i, mm); it.setMatrixAt(i, mm); ic.setColorAt(i, new T.Color(t.oro ? '#ffcf4a' : ['#e9ffd0', '#fff6c8', '#d5f0c0'][i % 3]).multiplyScalar(1.15)); });
    ic.customDepthMaterial = dep; ic.castShadow = it.castShadow = it.receiveShadow = true; ic.receiveShadow = qualita > 1; ic.frustumCulled = it.frustumCulled = false; scena.add(ic, it);
  }

  // --- fili d'erba e fiori attorno al giocatore
  const AREA = 32, nE = qualita > 1 ? 15000 : 8500, pos = [], alt = [];
  for (let i = 0; i < 6; i++) {
    const a = rnd() * 6.28, ox = (rnd() - .5) * .2, oz = (rnd() - .5) * .2, h = .1 + rnd() * .13, w = .011 + rnd() * .008, bx = Math.cos(a) * w, bz = Math.sin(a) * w, lx = (rnd() - .5) * .14, lz = (rnd() - .5) * .14;
    const A = [ox - bx, 0, oz - bz], B = [ox + bx, 0, oz + bz], C = [ox - bx * .7 + lx * .35, h * .6, oz - bz * .7 + lz * .35], D = [ox + bx * .7 + lx * .35, h * .6, oz + bz * .7 + lz * .35], E = [ox + lx, h, oz + lz];
    for (const [p, y] of [[A, 0], [B, 0], [C, .6], [B, 0], [D, .6], [C, .6], [C, .6], [D, .6], [E, 1]]) { pos.push(...p); alt.push(y); }
  }
  const ge = new T.InstancedBufferGeometry(); ge.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); ge.setAttribute('alt', new T.Float32BufferAttribute(alt, 1));
  ge.setAttribute('normal', new T.Float32BufferAttribute(new Float32Array(pos.length).map((_, i) => i % 3 === 1 ? 1 : 0), 3));
  const off = new Float32Array(nE * 4); for (let i = 0; i < nE; i++) { off[i * 4] = rnd() * AREA; off[i * 4 + 1] = rnd() * AREA; off[i * 4 + 2] = .7 + rnd() * .8; off[i * 4 + 3] = rnd(); }
  ge.setAttribute('off', new T.InstancedBufferAttribute(off, 4)); ge.instanceCount = nE;
  const uE = { uNeve: innevato.neve, uC: { value: new T.Vector2() }, uP: { value: [new T.Vector2(999, 0), new T.Vector2(999, 0)] }, uMappa: { value: mappa }, uT: vento, uErba: { value: tex.erba } };
  const me = new T.MeshStandardMaterial({ side: T.DoubleSide, roughness: .85, envMapIntensity: .55 });
  me.onBeforeCompile = s => {
    Object.assign(s.uniforms, uE);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n#if __VERSION__ < 300\n#define textureLod texture2DLod\n#endif\nattribute float alt; attribute vec4 off; uniform vec2 uC,uP[2]; uniform float uT,uNeve; uniform sampler2D uMappa,uErba; varying vec3 vCol;')
      .replace('#include <begin_vertex>', `
        vec2 q=mod(off.xy-uC+${AREA / 2}.,${AREA}.)-${AREA / 2}.+uC; vec4 mk=texture2D(uMappa,q/${LATO}.+.5);
        float bordo=1.-smoothstep(${AREA / 2 - 5}.,${AREA / 2}.,distance(q,uC)); float cr=off.z*bordo*(1.-step(.02,mk.g))*(1.-smoothstep(.12,.5,mk.r+off.w*.2));
        float sc=sin(off.w*6.283), cc=cos(off.w*6.283); vec3 transformed=vec3(position.x*cc-position.z*sc,position.y,position.x*sc+position.z*cc)*cr; if(cr<.05) transformed=vec3(0.);
        float w=alt*alt; transformed.xz+=w*.05*vec2(sin(uT*1.7+q.x*.6+q.y*.3),cos(uT*1.3+q.y*.7))*cr;
        for(int i=0;i<2;i++){vec2 d=q-uP[i]; float l=length(d); float k=1.-smoothstep(.15,.6,l); transformed.y*=1.-.75*k; transformed.xz+=alt*k*.12*d/(l+.01);}
        transformed.xz+=q; vec3 e2=textureLod(uErba,q.yx*.047+.3,3.).rgb, e3=textureLod(uErba,q*.013+.7,2.).rgb;
        vCol=mix(vec3(.05,.075,.012),mix(vec3(.17,.24,.045),vec3(.34,.33,.09),clamp(off.w*.7+(e3.g-.13)*2.,0.,1.)),alt)*(.95+3.4*e2.g); vCol=mix(vCol,vec3(.72,.78,.86),uNeve*(.35+.6*alt));`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vCol;').replace('#include <map_fragment>', 'diffuseColor.rgb=vCol;')
      .replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal); vec3 nonPerturbedNormal=normal;');
  };
  const erba = new T.Mesh(ge, me); erba.frustumCulled = false; erba.receiveShadow = true; scena.add(erba);
  mondo.erba = uE; mondo.erbaMesh = erba; mondo.menoErba = () => { ge.instanceCount = Math.max(2500, ge.instanceCount * .6 | 0); };

  const fg = []; for (let i = 0; i < 8; i++) { const g = new T.CircleGeometry(.018, 5); g.scale(1, .55, 1); g.translate(.028, 0, 0); g.rotateX(-1.3); g.rotateY(i * Math.PI / 4); fg.push(tinta(g, '#fff')); } { const g = new T.SphereGeometry(.014, 6, 4); fg.push(tinta(g, '#f2b81d')); }
  function tinta(g, c) { g = g.toNonIndexed(); const col = new T.Color(c), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) col.toArray(a, i * 3); g.setAttribute('color', new T.BufferAttribute(a, 3)); return g; }
  const nf = 1300, fiori = new T.InstancedMesh(mergeGeometries(fg), new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: .8 }), nf); let j = 0;
  for (let t = 0; t < (piano ? 2500 : 40000) && j < nf; t++) {
    const cxx = (rnd() - .5) * 125, czz = (rnd() - .5) * 125, n = 3 + rnd() * 9, col = new T.Color(['#ffffff', '#ffffff', '#ffd23a', '#c7a4ff', '#ff9aa8'][Math.floor(rnd() * 5)]);
    for (let i = 0; i < n && j < nf; i++) { const x = cxx + (rnd() - .5) * 3, z = czz + (rnd() - .5) * 3; if (strada(x, z) > .05 || !libero(x, z, .5)) continue; const s = .9 + rnd() * .9; mm.compose(v.set(x, .13 + rnd() * .1, z), quat.setFromEuler(e.set((rnd() - .5) * .7, rnd() * 6, (rnd() - .5) * .7)), new T.Vector3(s, s, s)); fiori.setMatrixAt(j, mm); fiori.setColorAt(j++, col); }
  }
  fiori.count = j; fiori.frustumCulled = false; scena.add(fiori);

  // --- funghi nei prati, a famigliole; la specie dipende dal numero (vedi regole.js)
  const mF = conNeve(new T.MeshStandardMaterial({ vertexColors: true, roughness: .48, side: T.DoubleSide })), fam = [0, 1, 2, 3].map(sp => { const o = new T.InstancedMesh(piano?.resto ? piano.resto(sp) : geoFungo(sp), mF, FUNGHI / 4 * 3); o.castShadow = o.receiveShadow = true; o.frustumCulled = false; scena.add(o); return o; }), rf = casuale(77), nFu = piano ? piano.funghi : FUNGHI; for (const o of fam) for (let i = 0; i < o.count; i++) o.setMatrixAt(i, M4().makeScale(0, 0, 0));
  for (let i = 0, t = 0; i < nFu && t < 20000; t++) {
    const a = rf() * 6.283, R = Math.sqrt(rf()) * 58, x = Math.cos(a) * R, z = Math.sin(a) * R;
    if ((piano ? !piano.qui(x, z) : strada(x, z) > .02) || !libero(x, z, piano ? .7 : 1.6) || mondo.cerchi.some(c => Math.hypot(c[0] - x, c[1] - z) < c[2] + .7) || mondo.bersagli.some(b => b.tipo === 'm' && Math.hypot(b.c.x - x, b.c.z - z) < (piano ? 6 : 5))) continue;
    const c = new T.Vector3(x, .15, z), pz = [0, 1, 2].map(j => { const an = rf() * 6.28, d = j ? .17 + rf() * .1 : 0, s = piano ? (j ? 0 : 1.35) : j ? .5 + rf() * .3 : 1.2 + rf() * .3; return [x + Math.cos(an) * d, z + Math.sin(an) * d, s, an, piano ? 0 : (rf() - .5) * .3]; });
    mondo.bersagli.push({ id: 'm' + i, tipo: 'm', i, c, n: new T.Vector3(0, 0, 1), posto: c.clone().setY(0), box: new T.Box3().setFromCenterAndSize(c, new T.Vector3(.9, .8, .9)), pz, su: 1 }); i++;
  }
  mondo.fungo = (b, k) => { b.su = k; const o = fam[specieFungo(b.i)], q = Math.floor(b.i / 4) * 3; b.pz.forEach(([x, z, s, a, pende], j) => { mm.compose(v.set(x, 0, z), quat.setFromEuler(e.set(pende, a, 0)), new T.Vector3(s * k, s * k, s * k)); o.setMatrixAt(q + j, mm); }); o.instanceMatrix.needsUpdate = true; };
  if (piano) { // in città si disegnano solo i resti vicini
    const per = [0, 1, 2, 3].map(sp => mondo.bersagli.filter(b => b.tipo === 'm' && specieFungo(b.i) === sp)), ult = new T.Vector3(0, 0, 0); mondo.vicini = p => { ult.copy(p); per.forEach((l, sp) => { const o = fam[sp]; let n = 0; for (const b of l) { if (!b.su || Math.hypot(b.c.x - ult.x, b.c.z - ult.z) > 27) continue; const [x, z, s, a] = b.pz[0], k = s * b.su; mm.compose(v.set(x, 0, z), quat.setFromEuler(e.set(0, a, 0)), new T.Vector3(k, k, k)); o.setMatrixAt(n++, mm); } o.count = n; o.instanceMatrix.needsUpdate = true; }); }; mondo.fungo = (b, k) => { b.su = k; mondo.vicini(ult); };
  }
  mondo.bersagli.forEach(b => b.tipo === 'm' && mondo.fungo(b, 1));

  // spinge fuori dai muri, dagli alberi e dal confine
  mondo.spingi = (p, r = .35) => {
    for (const c of mondo.muri) if (p.x > c.x0 - r && p.x < c.x1 + r && p.z > c.z0 - r && p.z < c.z1 + r) {
      const d = [p.x - c.x0 + r, c.x1 + r - p.x, p.z - c.z0 + r, c.z1 + r - p.z], i = d.indexOf(Math.min(...d));
      if (i === 0) p.x = c.x0 - r; else if (i === 1) p.x = c.x1 + r; else if (i === 2) p.z = c.z0 - r; else p.z = c.z1 + r;
    }
    for (const [x, z, q] of mondo.cerchi) { const dx = p.x - x, dz = p.z - z, l = Math.hypot(dx, dz), R = q + r * .8; if (l < R && l > 1e-4) { p.x = x + dx / l * R; p.z = z + dz / l * R; } }
    if (piano) return piano.spingi(p, r); const l = Math.hypot(p.x, p.z); if (l > RAGGIO) { p.x *= RAGGIO / l; p.z *= RAGGIO / l; }
  };
  // altezza e inclinazione del tetto in un punto: chi ci cammina sopra segue la pendenza
  mondo.tettoA = piano ? () => null : p => { for (let i = 0; i < CASE.length; i++) { const [cx, cz, r, w, d, piani] = CASE[i], h = piani === 2 ? 5.9 : 3.3; if (Math.abs(p.x - cx) < w / 2 + .6 && Math.abs(p.z - cz) < d / 2 + .7 && p.y > h - .8) { const s = p.z >= cz ? 1 : -1, y = h + d / 2 * .62 - Math.abs(p.z - cz) * .62 + .215; return Math.abs(p.y - y) < .3 ? new T.Vector3(0, 1, s * .62).normalize() : null; } } return null; };
  mondo.libero = piano ? (x, z, m) => libero(x, z, m) && piano.calpestabile(x, z, m) : libero; if (piano) piano.fine(mondo);
  return mondo;
}
