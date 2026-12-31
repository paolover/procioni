// Il tempo che fa: sole, pioggia, neve e brevi temporali. La sequenza è decisa in regole.js, uguale per i due telefoni.
import * as T from './tre.min.js';
import { innevato } from './mondo.js';
import { suono, scroscio } from './suoni.js';
import { lerp } from './modelli.js';
const C = c => new T.Color(c);
const LUCI = {
  sole: { s: 3.3, e: 1.15, o: 0, c: C('#aebccb'), f: C('#b9b79a'), n: 45, l: 165 }, pioggia: { s: .95, e: 1.0, o: .93, c: C('#8c99a6'), f: C('#87929b'), n: 22, l: 115 },
  neve: { s: .95, e: 1.0, o: .95, c: C('#c3ccd5'), f: C('#c2cad1'), n: 16, l: 95 }, temporale: { s: .45, e: .7, o: .98, c: C('#4c5663'), f: C('#4b545f'), n: 16, l: 90 }
};
export function creaTempo(scena, sole, quanti) {
  // volta di nuvole che copre il sereno
  const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 256; const k = cv.getContext('2d'); k.fillStyle = '#c9ced4'; k.fillRect(0, 0, 1024, 256);
  for (let i = 0; i < 520; i++) { const x = Math.random() * 1024, y = Math.random() * 256, r = 14 + Math.random() * 60, v = Math.random() < .5 ? '255,255,255' : '120,128,140'; for (const q of [x, x - 1024, x + 1024]) { const g = k.createRadialGradient(q, y, 0, q, y, r); g.addColorStop(0, `rgba(${v},.16)`); g.addColorStop(1, `rgba(${v},0)`); k.fillStyle = g; k.save(); k.translate(q, y); k.scale(2.1, 1); k.translate(-q, -y); k.fillRect(q - r, y - r, r * 2, r * 2); k.restore(); } }
  const tn = new T.CanvasTexture(cv); tn.colorSpace = T.SRGBColorSpace; tn.wrapS = T.RepeatWrapping;
  const volta = new T.Mesh(new T.SphereGeometry(180, 32, 16), new T.MeshBasicMaterial({ map: tn, side: T.BackSide, transparent: true, opacity: 0, depthWrite: false, fog: false, toneMapped: false })); volta.renderOrder = -2; volta.frustumCulled = false; volta.visible = false; scena.add(volta);
  // gocce e fiocchi: un volume che si ripete attorno alla telecamera
  const L = 26, A = 15, u = { uT: { value: 0 }, uC: { value: new T.Vector3() }, uF: { value: 0 }, uPx: { value: 1 } }, avvolgi = `vec3 q=vec3(mod(p.x-uC.x+${L / 2}.,${L}.)-${L / 2}.+uC.x, mod(p.y,${A}.)-1.+max(0.,uC.y-6.), mod(p.z-uC.z+${L / 2}.,${L}.)-${L / 2}.+uC.z);`;
  const crea = (n, linee, vs, fs) => { const m = linee ? 2 : 1, b = new Float32Array(n * m * 3), e = new Float32Array(n * m * 2); for (let i = 0; i < n; i++) { const x = Math.random() * L, y = Math.random() * A, z = Math.random() * L, r = Math.random(); for (let j = 0; j < m; j++) { b.set([x, y, z], (i * m + j) * 3); e.set([j, r], (i * m + j) * 2); } } const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(b, 3)); g.setAttribute('extra', new T.BufferAttribute(e, 2)); const o = new (linee ? T.LineSegments : T.Points)(g, new T.ShaderMaterial({ uniforms: u, vertexShader: 'uniform float uT,uF,uPx; uniform vec3 uC; attribute vec2 extra; varying float vA; void main(){' + vs + '}', fragmentShader: 'varying float vA; void main(){' + fs + '}', transparent: true, depthWrite: false })); o.frustumCulled = false; o.visible = false; o.renderOrder = 5; scena.add(o); return o; };
  const gocce = crea(quanti, true, `vec3 p=position; p.y-=uT*(15.+extra.y*6.); p.x+=uT*1.6; ${avvolgi} q.y+=extra.x*.42; q.x-=extra.x*.045; vA=step(extra.y,uF)*(.28+.36*extra.x); gl_Position=projectionMatrix*viewMatrix*vec4(q,1.);`, 'if(vA<.01) discard; gl_FragColor=vec4(.82,.88,.95,vA);');
  const fiocchi = crea(quanti, false, `vec3 p=position; p.y-=uT*(1.1+extra.y*.8); p.x+=sin(uT*.9+extra.y*40.)*.35+uT*.35; p.z+=cos(uT*.7+extra.y*60.)*.35; ${avvolgi} vA=step(extra.y,uF); vec4 m=viewMatrix*vec4(q,1.); gl_Position=projectionMatrix*m; gl_PointSize=min(26.,uPx*(.03+.035*fract(extra.y*17.))/max(.4,-m.z));`, 'float d=length(gl_PointCoord-.5); if(vA<.01||d>.5) discard; gl_FragColor=vec4(1.,1.,1.,.9*smoothstep(.5,.15,d));');
  const ora = { s: 3.3, e: 1.15, o: 0, c: C('#aebccb'), f: C('#b9b79a'), n: 45, l: 165, p: 0, w: 0 }; let lampo = 0, prossimo = 2, forza = 0;
  return {
    ora, volta,
    passo(dt, tipo, cam, dentro) {
      const X = LUCI[tipo], k = 1 - Math.exp(-dt * .9); for (const n of ['s', 'e', 'o', 'n', 'l']) ora[n] = lerp(ora[n], X[n], k); ora.c.lerp(X.c, k); ora.f.lerp(X.f, k);
      const piove = tipo === 'pioggia' || tipo === 'temporale', nev = tipo === 'neve'; ora.p = lerp(ora.p, piove ? 1 : 0, k); ora.w = lerp(ora.w, nev ? 1 : 0, k);
      innevato.neve.value = Math.min(1, Math.max(0, innevato.neve.value + dt * (nev ? .09 : -.1))); innevato.bagnato.value = Math.min(1, Math.max(0, innevato.bagnato.value + dt * (piove ? .2 : -.05)));
      // lampi: morbidi e distanziati
      if (tipo === 'temporale') { prossimo -= dt; if (prossimo <= 0) { lampo = .7 + Math.random() * .3; prossimo = 3.2 + Math.random() * 2; const vicino = Math.random(); setTimeout(() => suono.tuono(vicino), 250 + (1 - vicino) * 1500); } } else prossimo = 1.2; lampo = Math.max(0, lampo - dt * 2.2); const b = lampo * lampo;
      sole.intensity = dentro ? [0, 1.7, 3][dentro] : ora.s + b * 2; scena.environmentIntensity = dentro ? [0, .62, .9][dentro] : ora.e + b * .9; scena.fog.color.copy(ora.f).multiplyScalar(1 + b * .8); scena.fog.near = ora.n; scena.fog.far = ora.l;
      volta.visible = ora.o > .01 && !dentro; volta.material.opacity = ora.o; volta.material.color.copy(ora.c).multiplyScalar(1 + b * .9); volta.position.copy(cam.position); volta.rotation.y += dt * .006;
      u.uT.value = (u.uT.value + dt) % 2000; u.uC.value.copy(cam.position); u.uPx.value = innerHeight * (window.devicePixelRatio > 1 ? 1.5 : 1); gocce.visible = ora.p > .03 && !dentro; fiocchi.visible = ora.w > .03 && !dentro; u.uF.value = Math.max(ora.p, ora.w);
      const f = ora.p * (dentro ? .3 : tipo === 'temporale' ? 1.3 : 1); if (Math.abs(f - forza) > .02) scroscio(forza = f);
    },
    sereno() { Object.assign(ora, { s: 3.3, e: 1.15, o: 0, n: 45, l: 165, p: 0, w: 0 }); ora.f.set('#b9b79a'); innevato.neve.value = innevato.bagnato.value = 0; lampo = 0; scroscio(forza = 0); }
  };
}
