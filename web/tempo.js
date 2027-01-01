// Il tempo che fa: sole, pioggia, neve e brevi temporali. La sequenza è decisa in regole.js, uguale per i due telefoni.
import * as T from './tre.min.js';
import { innevato } from './mondo.js';
import { suono, scroscio } from './suoni.js';
import { lerp } from './modelli.js';
const C = c => new T.Color(c);
// i vetri visti da dentro: fuori si vede il tempo che fa (pioggia e gocce, neve sul davanzale, lampi)
const FUORI = { uT: { value: 0 }, uP: { value: 0 }, uW: { value: 0 }, uO: { value: 0 }, uB: { value: 0 }, uN: { value: 0 }, uC: { value: new T.Color('#aebccb') } };
export const luceFuori = { q: 1 }; // quanta luce entra, 1 col sole
export function vetro(tex, rep, off, scala = 1) {
  const m = tex.clone(); m.mapping = T.UVMapping; m.repeat.set(1, 1); m.offset.set(0, 0); m.needsUpdate = true;
  return new T.ShaderMaterial({ uniforms: { ...FUORI, map: { value: m }, uR: { value: new T.Vector4(...rep, ...off) }, uS: { value: scala } }, vertexShader: 'varying vec2 v; void main(){v=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `
    uniform sampler2D map; uniform vec4 uR; uniform float uT,uP,uW,uO,uB,uN,uS; uniform vec3 uC; varying vec2 v;
    float h(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
    float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
    float riga(vec2 p,float c,float l,float vel,float k){ p.x+=p.y*.1; p.x*=c; float i=floor(p.x); p.y=p.y*l+uT*vel*(.8+.4*h(vec2(i,k)))+h(vec2(i,k+3.))*9.; float j=floor(p.y); vec2 f=vec2(fract(p.x),fract(p.y)); return step(h(vec2(i,j+k))+.001,.5*uP)*smoothstep(.5,.1,abs(f.x-.5)*3.)*smoothstep(0.,.3,f.y)*smoothstep(.75,.45,f.y); }
    float fiocco(vec2 p,float c,float vel,float k){ p*=c; p.y+=uT*vel; p.x+=sin(uT*.7+p.y*.8+k)*.35; vec2 i=floor(p),f=fract(p)-.5; float a=h(i+k); vec2 o=(vec2(h(i+k+1.7),h(i+k+5.1))-.5)*.55; return step(a+.001,.62*uW)*smoothstep(.2,.08,length(f-o)*(1.+a*.8)); }
    vec3 goccia(vec2 p,float c,float k){ p*=c; vec2 i=floor(p); float s=h(i+k),t=fract(uT*(.05+.09*s)+s*7.); p.y+=t*t*.0; vec2 o=(vec2(h(i+k+2.3),h(i+k+4.9))-.5)*.5,f=fract(p)-.5-o; f.y*=.8; float r=(.1+.16*h(i+k+8.))*smoothstep(0.,.12,t)*smoothstep(1.,.8,t)*step(s+.001,.75*uP); float d=length(f); return vec3(f*smoothstep(r,r*.5,d)*step(.001,r),smoothstep(r,r*.75,d)*step(.001,r)); }
    void main(){
      vec2 p=v*uS; vec3 g=goccia(p,9.,0.),g2=goccia(p+.37,17.,20.); vec2 d=g.z>.01?g.xy:g2.xy; float gg=max(g.z,g2.z);
      // rivoli che scendono sul vetro
      float cx=floor(p.x*7.),sx=h(vec2(cx,3.)),y0=1.25-fract(uT*(.07+.1*sx)+sx)*1.5,lx=(fract(p.x*7.)-.5-.28*sin(p.y*13.+sx*20.)*.5); float ri=uP*step(sx,.6)*smoothstep(.11,.04,abs(lx))*smoothstep(y0-.015,y0+.01,p.y/uS)*smoothstep(y0+.55,y0,p.y/uS);
      vec2 w=v-d*2.2-vec2(lx*.25*ri,0.); vec3 c=texture2D(map,clamp(w,0.,1.)*uR.xy+uR.zw).rgb; float l=dot(c,vec3(.3,.59,.11));
      float cielo=smoothstep(.16,.42,l); vec3 nube=uC*(.72+.4*n(w*vec2(3.,5.)+uT*.02)); vec3 terra=mix(c,vec3(l),.45)*.62*(.35+uC*1.1);
      terra=mix(terra,vec3(.8,.85,.92)*(.55+l*.9),uN*.75*smoothstep(.62,.3,w.y)); c=mix(c,mix(terra,nube,cielo),uO);
      c=mix(c,uC*.9,uP*.22*smoothstep(0.,.7,w.y)); c+=vec3(.75,.82,.95)*(uB*(.35+.9*cielo));
      float r=riga(w*uS,16.,2.2,7.,1.)*.6+riga(w*uS,30.,3.2,8.,11.)*.4+riga(w*uS,52.,4.5,9.,23.)*.28; c=mix(c,vec3(.86,.92,1.)*(.55+uC*.6),min(.75,r)*(1.-gg));
      float f=max(max(fiocco(w*uS,7.,1.1,1.),fiocco(w*uS,12.,1.3,9.)*.85),fiocco(w*uS,21.,1.5,17.)*.6); c=mix(c,vec3(.98),f*.95);
      c=mix(c,c*1.25+.06,ri*.7); c+=gg*(.16*smoothstep(-.1,.14,d.y+d.x)-.05)*(.5+uC);
      float b=.035+.02*n(vec2(v.x*9.,2.))+.02*sin(v.x*3.14); c=mix(c,vec3(.93,.96,1.)*(.7+.3*n(v*40.)),smoothstep(b*uN*1.7+.004,b*uN*1.7-.006,v.y)*step(.05,uN)); // neve sul davanzale
      gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` });
}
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
      const q = luceFuori.q = 1 - .5 * ora.o * (tipo === 'neve' ? .5 : tipo === 'temporale' ? 1.35 : 1) + b * .9; FUORI.uT.value = u.uT.value; FUORI.uP.value = ora.p; FUORI.uW.value = ora.w; FUORI.uO.value = ora.o; FUORI.uB.value = b; FUORI.uN.value = innevato.neve.value; FUORI.uC.value.copy(ora.c); sole.intensity = dentro ? [0, 1.7, 3][dentro] * q : ora.s + b * 2; scena.environmentIntensity = dentro ? [0, .62, .9][dentro] * (.6 + .4 * q) : ora.e + b * .9; scena.fog.color.copy(ora.f).multiplyScalar(1 + b * .8); scena.fog.near = ora.n; scena.fog.far = ora.l;
      volta.visible = ora.o > .01 && !dentro; volta.material.opacity = ora.o; volta.material.color.copy(ora.c).multiplyScalar(1 + b * .9); volta.position.copy(cam.position); volta.rotation.y += dt * .006;
      u.uT.value = (u.uT.value + dt) % 2000; u.uC.value.copy(cam.position); u.uPx.value = innerHeight * (window.devicePixelRatio > 1 ? 1.5 : 1); gocce.visible = ora.p > .03 && !dentro; fiocchi.visible = ora.w > .03 && !dentro; u.uF.value = Math.max(ora.p, ora.w);
      const f = ora.p * (dentro ? .3 : tipo === 'temporale' ? 1.3 : 1); if (Math.abs(f - forza) > .02) scroscio(forza = f);
    },
    sereno() { Object.assign(ora, { s: 3.3, e: 1.15, o: 0, n: 45, l: 165, p: 0, w: 0 }); ora.f.set('#b9b79a'); innevato.neve.value = innevato.bagnato.value = 0; lampo = 0; scroscio(forza = 0); }
  };
}
