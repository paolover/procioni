// Musichetta e jingle in stile console anni '80, generati dal telefono (nessun file audio).
import { MUSICHE, midi, triade, tuono as creaTuono } from './musiche.js';
let ctx, fuori, musica, timer, passo = 0, prossimo = 0;
let muto = false;
try { muto = localStorage.getItem('procioni-muto') === '1'; } catch { }
const hz = n => 440 * 2 ** (((typeof n === 'number' ? n : midi(n)) - 69) / 12);
// ogni musichetta suona due o tre giri, poi se ne sceglie un'altra a caso
let brano = Math.floor(Math.random() * MUSICHE.length), giri = 2, visti = [];
function cambiaBrano() { if (visti.length >= MUSICHE.length - 1) visti = []; visti.push(brano); const l = MUSICHE.map((_, i) => i).filter(i => i !== brano && !visti.includes(i)); brano = l[Math.floor(Math.random() * l.length)]; giri = 2 + (Math.random() < .5 ? 1 : 0); }
export const branoAttuale = () => MUSICHE[brano].nome;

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
    const M = MUSICHE[brano], i = passo % 64, O = 60 / M.bpm / 2, t = prossimo + (M.stile === 'swing' && i % 2 ? O * .32 : 0), [r, q3, q5] = triade(M.acc[i >> 3]), k = i % 8, bis = passo >= 64, B = 36 + r - (r > 7 ? 12 : 0) + 12, l = M.note[i], dolce = M.stile === 'dolce';
    if (l !== '.') {
      let d = 1; while (d < 4 && M.note[(i + d) % 64] === '.' && i + d < 64) d++;
      nota(hz(l), t, O * (dolce ? d * .95 : Math.min(d, 2) * .8), M.onda, dolce ? .2 : .08, musica); if (bis) nota(hz(midi(l) - 12), t, O * 1.1, 'square', .026, musica);
    }
    const basso = (n, d = .9) => nota(hz(n), t, O * d, 'triangle', .22, musica), pizz = n => nota(hz(n), t, O * .5, 'square', .026, musica), cassa = () => nota(120, t, .09, 'sine', .3, musica, 45), piatto = () => rumore(t, .03, .045, 7000, musica), rull = () => rumore(t, .09, .12, 1800, musica);
    if (M.stile === 'corsa') { basso(B + (k % 2 ? 12 : 0), .7); piatto(); if (k % 4 === 0) cassa(); if (k % 4 === 2) rull(); }
    else if (M.stile === 'dolce') { if (k === 0) basso(B, 3); if (k === 4) basso(B + 7, 3); if (k % 2) pizz([q3, q5, r + 12, q5][k >> 1] + 60); if (k % 4 === 2) rumore(t, .05, .05, 5000, musica); }
    else if (M.stile === 'furtivo') { if (k === 0 || k === 3 || k === 6) basso(B + (k === 3 ? 7 : k === 6 ? 12 : 0), .6); if (k === 2 || k === 5) pizz(q3 + 60); if (k % 2 === 0) piatto(); if (k === 4) rull(); }
    else if (M.stile === 'disco') { basso(B + (k % 2 ? 12 : 0), .55); if (k % 2 === 0) cassa(); else rumore(t, .07, .05, 8000, musica); if (k % 4 === 2) rull(); if (k === 3 || k === 6) pizz(q3 + 60); }
    else if (M.stile === 'swing') { if (k % 2 === 0) { basso(B + [0, q3 - r, 7, 9][k >> 1], .95); piatto(); } if (k % 4 === 2) rull(); if (k === 3 || k === 7) { pizz(q3 + 60); pizz(q5 + 60); } }
    else if (M.stile === 'latino') { if (k === 0 || k === 3 || k === 4 || k === 7) basso(B + (k === 3 || k === 7 ? 7 : 0), .6); if (k === 0 || k === 4) cassa(); if (k === 0 || k === 3 || k === 6) nota(1150, t, .035, 'square', .03, musica); if (k === 2 || k === 5) { pizz(q3 + 60); pizz(q5 + 60); } rumore(t, .025, .03, 6500, musica); }
    else if (M.stile === 'marcetta') { if (k % 4 === 0) { basso(B + (k ? 7 : 0)); cassa(); } if (k % 4 === 2) { pizz(q3 + 60); pizz(q5 + 60); rull(); } if (k === 7) rumore(t, .04, .08, 2200, musica); }
    else { if (k % 2 === 0) basso(B + (k % 4 ? 12 : 0)); else pizz([q3, q5][(k >> 1) % 2] + 60); if (k % 4 === 2) rull(); else piatto(); }
    prossimo += O; if (++passo >= 64 * giri) { passo = 0; cambiaBrano(); prossimo += O * 2; }
  }
}
export function sblocca() { // iPhone e Android permettono l'audio solo dopo un tocco
  if (!ctx) {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    fuori = ctx.createGain(); fuori.gain.value = muto ? 0 : .8; fuori.connect(ctx.destination);
    musica = ctx.createGain(); musica.gain.value = .55; musica.connect(fuori);
    if (!solo) timer = setInterval(batti, 60);
  }
  if (ctx.state !== 'running') ctx.resume().catch(() => { });
}
let solo; export function senzaMusica() { solo = true; } // nello schermo diviso la musica la suona una metà sola
let via, rombo;
export function traffico(v) { // brontolio dei motori, più forte vicino ai viali
  if (!ctx) return;
  if (!via) { if (v <= 0) return; const n = ctx.sampleRate * 3, b = ctx.createBuffer(1, n, ctx.sampleRate), a = b.getChannelData(0); let l = 0; for (let i = 0; i < n; i++) { l += (Math.random() * 2 - 1 - l) * .035; a[i] = l * 3.2 * (1 - .0) ; } for (let i = 0; i < 4000; i++) a[i] = a[i] * i / 4000 + a[n - 4000 + i] * (1 - i / 4000); const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(); via = ctx.createGain(); via.gain.value = 0; s.buffer = b; s.loop = true; s.loopEnd = (n - 4000) / ctx.sampleRate; f.type = 'lowpass'; f.frequency.value = 420; s.connect(f).connect(via).connect(fuori); s.start(); }
  if (Math.abs((rombo ?? -1) - v) < .02) return; rombo = v; via.gain.setTargetAtTime(v * .3, ctx.currentTime, .3);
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
const tuoni = [];
export const suono = {
  successo: con(p => { abbassa(.7); p > 3 ? seq('C5 E5 G5 C6 E6 G6', .075, 'square', .16) : seq('G5 C6 E6', .08, 'square', .14); }),
  fallimento: con(() => { abbassa(1.3); seq('G4 F#4 F4 E4 . C3', .16, 'square', .17); nota(180, ctx.currentTime + .85, .5, 'sawtooth', .1, fuori, 60); }),
  bussa: con(() => { const t = ctx.currentTime; [0, .16, .32].forEach(k => { rumore(t + k, .06, .9, 420, fuori); nota(190, t + k, .06, 'sine', .4, fuori, 90); }); }),
  fruga: con(() => { const t = ctx.currentTime; for (let i = 0; i < 6; i++) rumore(t + i * .13, .09, .35, 1800 + Math.random() * 3000, fuori); }),
  paura: con(() => { const t = ctx.currentTime; [[620, 0], [780, .12], [980, .22]].forEach(([f, d]) => { nota(f, t + d, .55, 'square', .06, fuori, f * 1.7); nota(f * 1.6, t + d + .55, .5, 'square', .05, fuori, f * .8); }); }),
  tuono: con(vicino => { // tre tuoni diversi per distanza, con un'eco larga
    const g = vicino > .66 ? 2 : vicino > .33 ? 1 : 0; if (!tuoni[g]) { const d = creaTuono(22050, [.12, .5, 1][g]); tuoni[g] = ctx.createBuffer(1, d.length, 22050); tuoni[g].copyToChannel(d, 0); }
    const s = ctx.createBufferSource(), v = ctx.createGain(), t = ctx.currentTime, e = ctx.createDelay(1), ev = ctx.createGain(), ef = ctx.createBiquadFilter(); s.buffer = tuoni[g]; s.playbackRate.value = .8 + Math.random() * .18; v.gain.value = [.42, .56, .7][g];
    e.delayTime.value = .31; ev.gain.value = .3; ef.type = 'lowpass'; ef.frequency.value = 260; s.connect(v).connect(fuori); v.connect(e); e.connect(ef).connect(ev).connect(fuori); s.start(t); const m = musica.gain; m.cancelScheduledValues(t); m.setTargetAtTime(.28, t, .05); m.setTargetAtTime(.55, t + 2.2, .7);
  }),
  scivola: con(() => { const t = ctx.currentTime; nota(900, t, .4, 'triangle', .13, fuori, 260); nota(110, t + .42, .16, 'sine', .4, fuori, 55); rumore(t + .42, .12, .6, 500, fuori); }),
  pancia: con(() => { const t = ctx.currentTime; for (let i = 0; i < 7; i++) nota(95 + 45 * Math.sin(i * 2.3), t + i * .075, .1, 'sine', .3, fuori, 70 + 50 * Math.cos(i * 1.7)); rumore(t + .1, .4, .18, 160, fuori); }),
  tosse: con(() => { const t = ctx.currentTime; for (const d of [0, .32]) { rumore(t + d, .13, .75, 900, fuori); rumore(t + d, .09, .5, 380, fuori); nota(310, t + d, .11, 'sawtooth', .07, fuori, 150); } }),
  gnam: con(() => { const t = ctx.currentTime; for (let i = 0; i < 3; i++) rumore(t + i * .17, .06, .4, 1500 + i * 250, fuori); }),
  sorpresa: con(() => { const t = ctx.currentTime; rumore(t, .28, .5, 2600, fuori); nota(520, t + .3, .5, 'square', .06, fuori, 780); nota(524, t + .3, .5, 'triangle', .1, fuori, 786); }),
  arrampica: con(() => { const t = ctx.currentTime; for (let i = 0; i < 4; i++) rumore(t + i * .15, .07, .28, 2200 + i * 200, fuori); }),
  camino: con(() => { const t = ctx.currentTime; nota(700, t, .6, 'triangle', .14, fuori, 120); rumore(t + .5, .4, .7, 260, fuori); }),
  riposo: con(() => seq('G4 E4 C4', .24, 'triangle', .13)),
  porta: con(() => { nota(140, ctx.currentTime, .5, 'sawtooth', .035, fuori, 260); }),
  invito: con(() => seq('G4 C5 E5 G5 . E5 G5', .1, 'triangle', .22)),
  niente: con(() => seq('E4 C4', .11, 'triangle', .2)),
  gabbia: con(() => { const t = ctx.currentTime; [620, 940, 1510, 2230].forEach((f, i) => nota(f, t, .5 - i * .07, 'triangle', .13, fuori)); rumore(t, .2, .8, 900, fuori); }),
  libero: con(() => seq('C5 G5 C6', .06, 'triangle', .22)),
  abbraccio: con(() => seq('E5 G5 B5 E6', .09, 'triangle', .2)),
  avviso: con(() => nota(880, ctx.currentTime, .07, 'square', .07, fuori)),
  fischio: con(() => { const t = ctx.currentTime; for (let i = 0; i < 6; i++) nota(2350 + (i % 2) * 160, t + i * .05, .06, 'square', .05, fuori); }),
  ding: con(() => { nota(1046, ctx.currentTime, .5, 'sine', .2, fuori); nota(784, ctx.currentTime + .22, .7, 'sine', .2, fuori); }),
  metro: con(() => { const t = ctx.currentTime; for (let i = 0; i < 9; i++) { rumore(t + i * .17, .08, .3, 240, fuori); rumore(t + i * .17 + .06, .06, .22, 300, fuori); } nota(520, t + 1.5, .5, 'sawtooth', .05, fuori, 180); }),
  beve: con(() => { const t = ctx.currentTime; for (let i = 0; i < 5; i++) { nota(330 + 60 * (i % 2), t + i * .22, .09, 'sine', .16, fuori, 620); rumore(t + i * .22 + .05, .05, .12, 2600, fuori); } }),
  sirena: con(() => { const t = ctx.currentTime; for (let i = 0; i < 4; i++) { nota(660, t + i * .5, .25, 'triangle', .045, fuori); nota(880, t + i * .5 + .25, .25, 'triangle', .045, fuori); } }),
  salto: con(() => nota(300, ctx.currentTime, .22, 'square', .09, fuori, 760)),
  bau: con(() => { const t = ctx.currentTime; for (const d of [0, .2]) { nota(520, t + d, .09, 'sawtooth', .1, fuori, 240); rumore(t + d, .07, .22, 900, fuori); } }),
  bip: con(() => nota(1900, ctx.currentTime, .05, 'sine', .08, fuori)),
  tic: con(() => nota(1250, ctx.currentTime, .05, 'square', .07, fuori)),
  conto: con(via => nota(via ? 880 : 440, ctx.currentTime, via ? .4 : .14, 'square', .16, fuori)),
  tocco: con(() => nota(660, ctx.currentTime, .06, 'square', .09, fuori, 880)),
  schiocco: con(() => { rumore(ctx.currentTime, .12, 1, 1500, fuori); }),
  vittoria: con(() => { abbassa(3); seq('C5 C5 C5 C5 . G#4 . A#4 . C5 . A#4 C5 . . E5 G5 C6', .1, 'square', .16); })
};
