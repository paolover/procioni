// Musichetta e jingle in stile console anni '80, generati dal telefono (nessun file audio).
let ctx, fuori, musica, timer, passo = 0, prossimo = 0;
let muto = false;
try { muto = localStorage.getItem('procioni-muto') === '1'; } catch { }
const N = { C: 0, 'C#': 1, D: 2, 'D#': 3, E: 4, F: 5, 'F#': 6, G: 7, 'G#': 8, A: 9, 'A#': 10, B: 11 };
const hz = n => { const m = /^([A-G]#?)(\d)$/.exec(n); return 440 * 2 ** ((N[m[1]] + (+m[2] + 1) * 12 - 69) / 12); };
// melodia originale: 8 battute da 8 ottavi, due voci
const LEAD = ('E5 . G5 . C5 E5 . D5 | C5 . A4 . C5 . E5 . | F5 . A5 G5 . F5 E5 . | D5 E5 D5 B4 G4 . . . |' +
  'E5 . G5 . C6 . B5 G5 | A5 . E5 . C5 . D5 E5 | F5 E5 D5 . A5 . G5 F5 | E5 . D5 . C5 . . .').replace(/\|/g, ' ').trim().split(/\s+/);
const BASSO = ['C3', 'A2', 'F2', 'G2', 'C3', 'A2', 'D3', 'G2'];
const ACC = { C3: ['E4', 'G4'], A2: ['C4', 'E4'], F2: ['A3', 'C4'], G2: ['B3', 'D4'], D3: ['F4', 'A4'] };
const OTTAVO = 60 / 138 / 2;

function nota(f, t, d, tipo, vol, dest, scivola) {
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = tipo; o.frequency.setValueAtTime(f, t);
  if (scivola) o.frequency.exponentialRampToValueAtTime(scivola, t + d);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .008);
  g.gain.setValueAtTime(vol * .8, t + d * .6); g.gain.linearRampToValueAtTime(0, t + d);
  o.connect(g).connect(dest); o.start(t); o.stop(t + d + .02);
}
let rumoreBuf;
function rumore(t, d, vol, freq, dest) {
  if (!rumoreBuf) { rumoreBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const a = rumoreBuf.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1; }
  const s = ctx.createBufferSource(), g = ctx.createGain(), f = ctx.createBiquadFilter();
  s.buffer = rumoreBuf; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = .8;
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + d);
  s.connect(f).connect(g).connect(dest); s.start(t, Math.random() * .5, d + .02);
}
function batti() {
  if (!ctx || ctx.state !== 'running') return;
  if (prossimo < ctx.currentTime) prossimo = ctx.currentTime + .05;
  while (prossimo < ctx.currentTime + .2) {
    const i = passo % 64, b = BASSO[i >> 3], t = prossimo, giro = Math.floor(passo / 64) % 2;
    const l = LEAD[i];
    if (l !== '.') nota(hz(l) * (giro ? 1 : 1), t, OTTAVO * 1.5, 'square', .085, musica);
    if (giro && l !== '.') nota(hz(l) / 2, t, OTTAVO * 1.2, 'square', .03, musica);
    if (i % 2 === 0) nota(hz(b) * (i % 4 ? 2 : 1), t, OTTAVO * .9, 'triangle', .22, musica);
    else nota(hz(ACC[b][(i >> 1) % 2]), t, OTTAVO * .5, 'square', .028, musica);
    rumore(t, i % 4 === 2 ? .09 : .03, i % 4 === 2 ? .12 : .045, i % 4 === 2 ? 1800 : 7000, musica);
    prossimo += OTTAVO; passo++;
  }
}
export function sblocca() { // iPhone e Android permettono l'audio solo dopo un tocco
  if (!ctx) {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    fuori = ctx.createGain(); fuori.gain.value = muto ? 0 : .8; fuori.connect(ctx.destination);
    musica = ctx.createGain(); musica.gain.value = .55; musica.connect(fuori);
    timer = setInterval(batti, 60);
  }
  if (ctx.state !== 'running') ctx.resume().catch(() => { });
}
let piog;
export function scroscio(v) { // rumore continuo della pioggia
  if (!ctx) return;
  if (!piog) { if (v <= 0) return; const n = ctx.sampleRate * 2, b = ctx.createBuffer(1, n, ctx.sampleRate), a = b.getChannelData(0); for (let i = 0; i < n; i++) a[i] = Math.random() * 2 - 1; const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = b; s.loop = true; f.type = 'bandpass'; f.frequency.value = 2600; f.Q.value = .35; g.gain.value = 0; s.connect(f).connect(g).connect(fuori); s.start(); piog = g; }
  piog.gain.setTargetAtTime(v * .075, ctx.currentTime, .4);
}
export const silenzioso = () => muto;
export function cambiaAudio() {
  muto = !muto; try { localStorage.setItem('procioni-muto', muto ? '1' : '0'); } catch { }
  if (ctx) fuori.gain.setTargetAtTime(muto ? 0 : .8, ctx.currentTime, .02);
  return muto;
}
document.addEventListener('visibilitychange', () => { if (!ctx) return; document.hidden ? ctx.suspend() : ctx.resume().catch(() => { }); });
function abbassa(d) { const g = musica.gain, t = ctx.currentTime; g.cancelScheduledValues(t); g.setTargetAtTime(.15, t, .03); g.setTargetAtTime(.55, t + d, .25); }
const seq = (s, d, tipo, vol) => { const t = ctx.currentTime + .02; s.split(' ').forEach((n, i) => n !== '.' && nota(hz(n), t + i * d, d * 1.4, tipo, vol, fuori)); };
const con = f => (...a) => { if (ctx && ctx.state === 'running') f(...a); };
export const suono = {
  successo: con(p => { abbassa(.7); p > 3 ? seq('C5 E5 G5 C6 E6 G6', .075, 'square', .16) : seq('G5 C6 E6', .08, 'square', .14); }),
  fallimento: con(() => { abbassa(1.3); seq('G4 F#4 F4 E4 . C3', .16, 'square', .17); nota(180, ctx.currentTime + .85, .5, 'sawtooth', .1, fuori, 60); }),
  bussa: con(() => { const t = ctx.currentTime; [0, .16, .32].forEach(k => { rumore(t + k, .06, .9, 420, fuori); nota(190, t + k, .06, 'sine', .4, fuori, 90); }); }),
  fruga: con(() => { const t = ctx.currentTime; for (let i = 0; i < 6; i++) rumore(t + i * .13, .09, .35, 1800 + Math.random() * 3000, fuori); }),
  paura: con(() => { const t = ctx.currentTime; [[620, 0], [780, .12], [980, .22]].forEach(([f, d]) => { nota(f, t + d, .55, 'square', .06, fuori, f * 1.7); nota(f * 1.6, t + d + .55, .5, 'square', .05, fuori, f * .8); }); }),
  tuono: con(() => { const t = ctx.currentTime; rumore(t, 1.7, 1.6, 90, fuori); rumore(t + .12, 1.2, .9, 180, fuori); nota(58, t, 1.3, 'triangle', .3, fuori, 32); }),
  scivola: con(() => { const t = ctx.currentTime; nota(900, t, .4, 'triangle', .13, fuori, 260); nota(110, t + .42, .16, 'sine', .4, fuori, 55); rumore(t + .42, .12, .6, 500, fuori); }),
  porta: con(() => { nota(140, ctx.currentTime, .5, 'sawtooth', .035, fuori, 260); }),
  invito: con(() => seq('G4 C5 E5 G5 . E5 G5', .1, 'triangle', .22)),
  niente: con(() => seq('E4 C4', .11, 'triangle', .2)),
  gabbia: con(() => { const t = ctx.currentTime; [620, 940, 1510, 2230].forEach((f, i) => nota(f, t, .5 - i * .07, 'triangle', .13, fuori)); rumore(t, .2, .8, 900, fuori); }),
  libero: con(() => seq('C5 G5 C6', .06, 'triangle', .22)),
  abbraccio: con(() => seq('E5 G5 B5 E6', .09, 'triangle', .2)),
  avviso: con(() => nota(880, ctx.currentTime, .07, 'square', .07, fuori)),
  conto: con(via => nota(via ? 880 : 440, ctx.currentTime, via ? .4 : .14, 'square', .16, fuori)),
  tocco: con(() => nota(660, ctx.currentTime, .06, 'square', .09, fuori, 880)),
  schiocco: con(() => { rumore(ctx.currentTime, .12, 1, 1500, fuori); }),
  vittoria: con(() => { abbassa(3); seq('C5 C5 C5 C5 . G#4 . A#4 . C5 . A#4 C5 . . E5 G5 C6', .1, 'square', .16); })
};
