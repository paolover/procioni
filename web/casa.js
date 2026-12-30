// Gli abitanti delle case e la sala da pranzo dove i procioni vengono invitati a tavola.
import * as T from './tre.min.js';
import { forma, capsula, opaco, lucido, M, liscio, lerp, V, cibo } from './modelli.js';

export class Abitante { // 0 mamma, 1 papà, 2 figlio
  constructor(t) {
    const r = this.root = new T.Group(); this.t = t; this.fase = t * 2; const [pc, cc, mc, gc] = [['#eab993', '#6b3a1e', '#b8433a', '#37506b'], ['#dca27c', '#3a2a20', '#4a7a5a', '#5a4632'], ['#f0c3a0', '#a8652c', '#e2a92e', '#3f5d8a']][t];
    const P = opaco(pc, .6), K = opaco(cc, .75), W = opaco(mc, .92), J = opaco(gc, .92), nero = lucido('#23140d', .1), scarpa = opaco('#3b2618', .6);
    const co = this.corpo = new T.Group(); co.position.y = .9; r.add(co);
    const lar = t === 1 ? .22 : .185; co.add(M(forma(24, 18, d => V(d.x * (lar + (t === 1 ? .03 : .02) * liscio(.1, -.7, d.y)), d.y * .32 + .27, d.z * (.14 + (t === 1 && d.z > 0 ? .05 * liscio(.3, -.5, d.y) : 0)))), W));
    if (t === 0) { const g = M(forma(24, 14, d => V(d.x * lerp(.3, .17, (d.y + 1) / 2), d.y * .22 - .1, d.z * lerp(.27, .13, (d.y + 1) / 2))), J); this.gonna = g; co.add(g); const gr = M(new T.BoxGeometry(.26, .42, .02), opaco('#f3ead6', .95), 0, .06, .175); gr.rotation.x = -.12; co.add(gr); }
    co.add(M(new T.CylinderGeometry(.05, .058, .12, 12), P, 0, .6, 0)); const te = this.testa = new T.Group(); te.position.y = .77; co.add(te);
    te.add(M(forma(26, 22, d => V(d.x * .128, d.y * .155, d.z * .132)), P));
    te.add(M(forma(28, 22, d => { const f = liscio(.1, .5, d.z), y = Math.max(d.y, lerp(t === 0 ? -1.5 : -.35, .45, f)); return V(d.x * (.145 + (t === 0 ? .02 * liscio(.2, -.8, d.y) : 0)), y * .17 + .012, d.z * .146 - .012); }), K));
    if (t === 0) te.add(M(new T.SphereGeometry(.07, 14, 10), K, 0, .13, -.12)); if (t === 1) for (const s of [-1, 1]) { const b = M(new T.CapsuleGeometry(.019, .045, 4, 8), K, s * .032, -.05, .13); b.rotation.z = s * 1.3; te.add(b); }
    this.occhi = [-1, 1].map(s => { const o = M(new T.SphereGeometry(.0165, 12, 10), nero, s * .046, .018, .122); te.add(o); te.add(M(new T.SphereGeometry(.024, 10, 8), P, s * .13, 0, 0)); const so = M(new T.CapsuleGeometry(.006, .03, 3, 6), K, s * .046, .058, .124); so.rotation.z = Math.PI / 2; te.add(so); (this.sopr ||= []).push(so); return o; });
    te.add(M(new T.SphereGeometry(.018, 10, 8), P, 0, -.012, .136)); this.riso = M(new T.TorusGeometry(.03, .006, 6, 14, Math.PI), opaco('#9c342c', .5), 0, -.07, .118); this.riso.rotation.set(-.2, 0, Math.PI); this.urlo = M(new T.SphereGeometry(.03, 14, 10), opaco('#5a1512', .6), 0, -.08, .108); this.urlo.scale.set(.8, 1.25, .5); this.urlo.visible = false; te.add(this.riso, this.urlo);
    this.ga = [-1, 1].map(s => { const g = new T.Group(); g.position.set(s * .1, 0, 0); g.add(M(capsula(.095, .07, .34), t === 0 ? P : J)); const st = new T.Group(); st.position.y = -.42; st.add(M(capsula(.068, .048, .34), t === 0 ? P : J)); const sc = M(new T.CapsuleGeometry(.052, .11, 5, 10), scarpa, 0, -.42, .05); sc.rotation.x = Math.PI / 2; st.add(sc); g.add(st); g.stinco = st; co.add(g); return g; });
    this.br = [-1, 1].map(s => { const g = new T.Group(); g.position.set(s * (lar + .02), .48, 0); g.add(M(capsula(.062, .046, .22), W)); const av = new T.Group(); av.position.y = -.27; av.add(M(capsula(.046, .036, .2), P), M(new T.SphereGeometry(.045, 12, 10), P, 0, -.25, 0)); g.add(av); g.avam = av; co.add(g); return g; });
    r.scale.setScalar(t === 2 ? .68 : t === 0 ? .95 : 1.02);
  }
  posa(dt, modo) {
    const f = this.fase += dt * (modo === 'fuga' ? 13 : 3), s = Math.sin(f), [g0, g1] = this.ga, [b0, b1] = this.br, sp = modo === 'fuga';
    this.urlo.visible = sp; this.riso.visible = !sp; this.occhi.forEach(o => o.scale.setScalar(sp ? 1.45 : 1)); this.sopr.forEach((o, i) => { o.position.y = sp ? .078 : .058; o.rotation.z = Math.PI / 2 + (i ? -1 : 1) * (sp ? -.35 : .1); });
    if (modo === 'siedi') {
      this.corpo.position.y = .5 / this.root.scale.y; for (const g of this.ga) { g.rotation.x = -1.5; g.stinco.rotation.x = 1.45; } if (this.gonna) this.gonna.visible = false;
      const m = Math.max(0, Math.sin(f * .55)); b0.rotation.set(-.75, 0, .12); b0.avam.rotation.x = -.75; b1.rotation.set(-.7 - m * .35, 0, -.1); b1.avam.rotation.x = -.8 - m * 1.15; this.testa.rotation.set(.12 + m * .1, Math.sin(f * .3) * .35, Math.sin(f * .7) * .05); this.corpo.rotation.x = .04 + m * .04; return;
    }
    if (this.gonna) this.gonna.visible = true;
    this.corpo.position.y = .9 + (sp ? Math.abs(s) * .07 : 0); this.corpo.rotation.x = sp ? .12 : 0; const k = sp ? .95 : 0;
    g0.rotation.x = s * k; g1.rotation.x = -s * k; g0.stinco.rotation.x = sp ? .5 + .5 * Math.cos(f) : 0; g1.stinco.rotation.x = sp ? .5 - .5 * Math.cos(f) : 0;
    if (sp) { b0.rotation.set(-2.9 + Math.sin(f * 1.3) * .3, 0, -.45); b1.rotation.set(-2.9 - Math.sin(f * 1.3) * .3, 0, .45); b0.avam.rotation.x = b1.avam.rotation.x = -.35; this.testa.rotation.set(-.15, Math.sin(f * .5) * .3, 0); }
    else { b0.rotation.set(0, 0, -.12); b0.avam.rotation.x = -.15; b1.rotation.set(-1.25, 0, .25); b1.avam.rotation.x = -.7 + Math.sin(f * 2.6) * .55; this.testa.rotation.set(.18, 0, Math.sin(f) * .06); } // invita a entrare
  }
}

export const SALA = V(400, 0, 0);
export function creaSala(scena, tex) {
  const g = new T.Group(); g.position.copy(SALA); g.visible = false; scena.add(g);
  const mt = (n, c, rx, ry, o = {}) => { const cl = t => { t = t.clone(); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rx, ry); t.needsUpdate = true; return t; }; return new T.MeshStandardMaterial({ map: cl(tex[n]), normalMap: tex[n + '_n'] ? cl(tex[n + '_n']) : null, color: c, roughness: .85, ...o }); };
  const muro = mt('intonaco', '#eec98d', 2.4, 1.1), box = (w, h, d, x, y, z, m) => { const o = M(new T.BoxGeometry(w, h, d), m, x, y, z); g.add(o); return o; }, legno = mt('legno', '#8a5530', 1, 1, { roughness: .55 }), scuro = mt('legno', '#5a3720', 1, 1, { roughness: .6 }), pietra = mt('pietra', '#d8c8b0', 1, 1.6);
  const W = 5.6, H = 2.9, Z0 = -2.5, Z1 = 4.6, D = Z1 - Z0, zc = (Z0 + Z1) / 2;
  box(W, .1, D, 0, -.05, zc, mt('legno', '#a8703f', 3.2, 2, { roughness: .5 })); box(W, .1, D, 0, H + .05, zc, mt('intonaco', '#f3e6cc', 2, 2)); box(W, H, .1, 0, H / 2, Z0, muro); box(W, H, .1, 0, H / 2, Z1, muro);
  for (const s of [-1, 1]) box(.1, H, D, s * W / 2, H / 2, zc, mt('intonaco', '#e8bd80', 2.6, 1.1)); for (let i = 0; i < 5; i++) box(W, .16, .2, 0, H - .08, Z0 + .5 + i * 1.3, scuro); box(W, .95, .05, 0, .475, Z0 + .07, scuro); box(W, .06, .09, 0, .97, Z0 + .09, legno);
  // camino acceso
  box(.3, 1.15, .5, -2.25, .575, Z0 + .3, pietra); box(.3, 1.15, .5, -1.2, .575, Z0 + .3, pietra); box(1.35, .16, .6, -1.72, 1.22, Z0 + .32, scuro); box(1.05, 1.6, .4, -1.72, 2.1, Z0 + .25, pietra); box(.76, 1.12, .03, -1.72, .56, Z0 + .12, opaco('#17100c'));
  const fuoco = [0, 1, 2, 3, 4].map(i => { const f = new T.Mesh(new T.ConeGeometry(.1 - i * .008, .42 - Math.abs(i - 2) * .09, 9), new T.MeshBasicMaterial({ color: ['#ff7a1c', '#ffb52e', '#ffe27a', '#ffa626', '#ff6a14'][i], transparent: true, opacity: .9 })); f.position.set(-1.95 + i * .115, .28, Z0 + .3 + (i % 2) * .04); g.add(f); return f; }); for (const a of [-.25, .25]) { const l = M(new T.CylinderGeometry(.05, .055, .6, 9), scuro, -1.72, .08, Z0 + .34); l.rotation.set(0, a, Math.PI / 2); g.add(l); }
  // finestra con la luce del mattino, quadri, mensola
  const luce = new T.Mesh(new T.PlaneGeometry(1.1, 1.05), new T.MeshBasicMaterial({ map: (() => { const t = tex.cielo.clone(); t.mapping = T.UVMapping; t.repeat.set(.13, .2); t.offset.set(.42, .44); t.needsUpdate = true; return t; })(), color: '#ffffff' })); luce.position.set(1.45, 1.72, Z0 + .06); g.add(luce);
  const bi = opaco('#f4efe4', .5); for (const [w, h, x, y] of [[1.26, .08, 0, .56], [1.26, .08, 0, -.56], [.08, 1.2, -.59, 0], [.08, 1.2, .59, 0], [.05, 1.1, 0, 0], [1.1, .04, 0, 0]]) box(w, h, .07, 1.45 + x, 1.72 + y, Z0 + .09, bi); const te = opaco('#c04a3a', .95); for (const s of [-1, 1]) { const p = new T.PlaneGeometry(.36, 1.45, 14, 1), a = p.attributes.position; for (let i = 0; i < a.count; i++) a.setZ(i, Math.sin(a.getX(i) * 60) * .03); p.computeVertexNormals(); te.side = T.DoubleSide; g.add(M(p, te, 1.45 + s * .72, 1.68, Z0 + .17)); }
  box(.62, .5, .04, -.2, 1.75, Z0 + .08, legno); box(.52, .4, .02, -.2, 1.75, Z0 + .11, opaco('#8fb9cf')); box(.52, .16, .022, -.2, 1.63, Z0 + .112, opaco('#7a9a4a'));
  // tavola
  const tv = box(2.5, .06, 1.15, 0, .73, 0, legno); const to = opaco('#fbf4e4', .95), qu = opaco('#cc4038', .95); box(2.52, .012, 1.17, 0, .767, 0, to); box(2.52, .26, .012, 0, .64, .585, to); for (let i = 0; i < 9; i++) box(.1, .264, .014, -1.12 + i * .28, .64, .586, qu); for (let i = 0; i < 9; i++) box(.1, .002, 1.17, -1.12 + i * .28, .774, 0, qu); for (let i = 0; i < 4; i++) box(2.52, .002, .1, 0, .775, -.42 + i * .28, qu); for (const x of [-1.1, 1.1]) for (const z of [-.45, .45]) box(.08, .7, .08, x, .35, z, legno);
  const cer = lucido('#fffdf6', .25), piatto = (x, z, c) => { g.add(M(new T.CylinderGeometry(.13, .09, .025, 28), cer, x, .79, z)); if (c !== undefined) { const o = cibo(c); o.scale.multiplyScalar(.8); o.position.set(x, .84, z); if (c === 2) { o.rotation.x = -1.4; o.position.y = .815; } g.add(o); } };
  piatto(-.62, -.33, 2); piatto(0, -.33, 1); piatto(.62, -.33, 3); piatto(-.98, 0, 0); piatto(.98, 0, 2);
  g.add(M(new T.CylinderGeometry(.24, .2, .07, 30), opaco('#c98a45', .7), 0, .81, .12)); const cr = M(new T.SphereGeometry(.225, 28, 10, 0, 6.3, 0, Math.PI / 2), opaco('#e0a552', .55), 0, .835, .12); cr.scale.y = .3; g.add(cr); for (let i = 0; i < 6; i++) { const b = M(new T.CapsuleGeometry(.012, .3, 3, 6), opaco('#b87430'), 0, .895, .12); b.rotation.set(Math.PI / 2, 0, i * Math.PI / 6); g.add(b); }
  g.add(M(new T.CylinderGeometry(.16, .11, .1, 24), opaco('#4f7f9c', .4), -.52, .82, .2)); [0, 3, 0].forEach((c, i) => { const o = cibo(c); o.scale.multiplyScalar(.75); o.position.set(-.58 + i * .07, .9, .17 + (i % 2) * .07); g.add(o); }); g.add(M(new T.SphereGeometry(.14, 20, 12), opaco('#b8783a', .8), .52, .84, .2)).children.at(-1).scale.set(1.35, .6, .8);
  const vetro = new T.MeshStandardMaterial({ color: '#cfe4ea', roughness: .05, transparent: true, opacity: .45 }); for (const [x, z] of [[-.38, -.2], [.25, -.22], [.84, -.24], [-.8, .22], [.8, .24]]) g.add(M(new T.CylinderGeometry(.035, .03, .11, 16), vetro, x, .83, z));
  // sedie
  for (const [x, z, a] of [[-.62, -.86, 0], [0, -.86, 0], [.62, -.86, 0], [-1.58, 0, Math.PI / 2], [1.58, 0, -Math.PI / 2]]) { const s = new T.Group(); s.position.set(x, 0, z); s.rotation.y = a; s.add(M(new T.BoxGeometry(.42, .04, .4), legno, 0, .43, 0), M(new T.BoxGeometry(.4, .1, .03), legno, 0, .98, -.19), M(new T.BoxGeometry(.4, .06, .025), legno, 0, .75, -.19)); for (const p of [-.18, .18]) { s.add(M(new T.BoxGeometry(.04, 1.04, .04), legno, p, .52, -.19), M(new T.BoxGeometry(.04, .43, .04), legno, p, .215, .17)); } g.add(s); }
  // lampada
  g.add(M(new T.CylinderGeometry(.008, .008, .6, 6), scuro, 0, 2.6, 0)); const pa = M(new T.CylinderGeometry(.08, .3, .22, 28, 1, true), new T.MeshStandardMaterial({ color: '#e8b04a', emissive: '#c9761c', emissiveIntensity: .7, side: T.DoubleSide }), 0, 2.2, 0); g.add(pa); const bul = new T.Mesh(new T.SphereGeometry(.06, 14, 10), new T.MeshBasicMaterial({ color: '#fff1c4' })); bul.position.set(0, 2.13, 0); g.add(bul);
  const lam = new T.PointLight('#ffb465', 9, 9, 1.7); lam.position.set(SALA.x, 2.0, .8); scena.add(lam); // resta sempre accesa: qui fuori non arriva
  const fam = [0, 1, 2].map(t => { const a = new Abitante(t); a.root.position.set([-1.55, 1.55, .62][t], t === 2 ? .14 : 0, [0, 0, -.84][t]); a.root.rotation.y = [Math.PI / 2 - .3, -Math.PI / 2 + .3, 0][t]; g.add(a.root); return a; });
  return { g, posti: [V(SALA.x - .62, .44, -.66), V(SALA.x, .44, -.66)], passo(dt, t) { fam.forEach(a => a.posa(dt, 'siedi')); fuoco.forEach((f, i) => { f.scale.y = .85 + .3 * Math.sin(t * (9 + i * 1.7) + i * 2); f.rotation.z = Math.sin(t * 6 + i) * .12; }); lam.intensity = 9 + Math.sin(t * 11) * .35; } };
}
