// Quattordici musichette originali in stile console anni '80: 8 battute da 8 ottavi ciascuna ("." = pausa o nota tenuta).
export const MUSICHE = [
  { nome: 'Passeggiata', bpm: 138, onda: 'square', stile: 'salti', accordi: 'C Am F G C Am Dm G', lead: 'E5 . G5 . C5 E5 . D5 | C5 . A4 . C5 . E5 . | F5 . A5 G5 . F5 E5 . | D5 E5 D5 B4 G4 . . . | E5 . G5 . C6 . B5 G5 | A5 . E5 . C5 . D5 E5 | F5 E5 D5 . A5 . G5 F5 | G5 . D5 . B4 . . .' },
  { nome: 'A zampe levate', bpm: 164, onda: 'square', stile: 'corsa', accordi: 'Am Am F G Am Dm E Am', lead: 'A4 C5 E5 C5 A5 . E5 . | A4 C5 E5 C5 G5 . E5 . | F5 E5 C5 A4 F5 . A5 . | G5 F5 D5 B4 G5 . B5 . | A5 . E5 C5 A4 C5 E5 . | D5 F5 A5 F5 D5 . F5 . | E5 . G#5 . B5 A5 G#5 E5 | A5 . E5 . A4 . . .' },
  { nome: 'Merenda in giardino', bpm: 112, onda: 'triangle', stile: 'dolce', accordi: 'F Dm Bb C F Dm Gm C', lead: 'A5 . . C6 A5 . F5 . | A5 . F5 . D5 . . . | D5 . F5 . Bb5 . A5 . | G5 . E5 . C5 . . . | F5 . A5 . C6 . A5 . | D6 . A5 . F5 . D5 . | G5 . Bb5 . D6 . Bb5 G5 | C6 . G5 . E5 . . .' },
  { nome: 'Il ladro di biscotti', bpm: 124, onda: 'square', stile: 'furtivo', accordi: 'Dm Dm Gm Dm Bb C A Dm', lead: 'D5 . . F5 . . A5 . | D5 . . F5 E5 . D5 . | G5 . . Bb5 . . D6 . | A5 . . F5 D5 . . . | Bb5 . F5 . D5 . F5 . | C6 . G5 . E5 . G5 . | A5 . E5 . C#5 . E5 . | D5 . A4 . D5 . . .' },
  { nome: 'Luci di città', bpm: 128, onda: 'square', stile: 'furtivo', accordi: 'Am D Am D F G Am E', lead: 'A4 . C5 E5 . D5 C5 . | F#5 . E5 D5 . C5 D5 . | A4 . C5 E5 . G5 E5 . | F#5 . A5 F#5 . D5 . . | F5 . A5 C6 . A5 F5 . | G5 . B5 D6 . B5 G5 . | A5 . E5 C5 . E5 A4 . | B4 . E5 G#5 . E5 . .' },
  { nome: 'Festa in paese', bpm: 150, onda: 'square', stile: 'marcetta', accordi: 'G C D G Em Am D G', lead: 'G5 . B5 . D6 . B5 . | C6 . B5 A5 G5 . E5 . | F#5 . A5 . D6 . C6 A5 | B5 . G5 . D5 . . . | E5 G5 B5 G5 E6 . B5 . | A5 C6 E6 C6 A5 . E5 . | D5 F#5 A5 C6 D6 . F#5 . | G5 . D5 . G4 . . .' },
  { nome: 'Notte al neon', bpm: 126, onda: 'square', stile: 'disco', accordi: 'Am F C G Am F Dm E', lead: 'A4 . C5 . E5 . C5 . | F5 . E5 . C5 . A4 . | G5 . E5 . C5 . E5 . | D5 . B4 . G4 . B4 . | A5 . G5 E5 . C5 E5 . | F5 . A5 . C6 . A5 . | D6 . C6 A5 . F5 D5 . | E5 . G#5 . B5 . . .' },
  { nome: 'Swing del bidone', bpm: 132, onda: 'square', stile: 'swing', accordi: 'C A Dm G C A Dm G', lead: 'G5 . E5 G5 . A5 G5 E5 | C#5 . E5 G5 . E5 A5 . | F5 . D5 F5 . A5 F5 D5 | B4 . D5 F5 . E5 D5 . | E5 G5 C6 . B5 A5 G5 . | A5 . G5 E5 . C#5 A4 . | D5 F5 A5 . C6 A5 F5 . | G5 . F5 D5 B4 . . .' },
  { nome: 'Cha cha del procione', bpm: 120, onda: 'square', stile: 'latino', accordi: 'Dm Gm A Dm Dm Gm A Dm', lead: 'D5 . F5 . A5 A5 A5 . | G5 . Bb5 . D6 D6 D6 . | C#6 . A5 . E5 . G5 . | F5 . E5 . D5 . . . | A5 . D6 . F6 . D6 . | Bb5 . G5 . D5 . G5 . | E5 . G5 . C#6 . A5 . | D6 . . . D5 . . .' },
  { nome: 'Samba della pizza', bpm: 146, onda: 'square', stile: 'latino', accordi: 'G Em Am D G Em C D', lead: 'B5 . G5 B5 . D6 B5 . | G5 . E5 G5 . B5 G5 . | C6 . A5 C6 . E6 C6 . | A5 . F#5 A5 . D5 . . | B5 D6 . B5 G5 . B5 . | E5 G5 . B5 E6 . B5 . | C6 . E6 . G5 . C6 . | D6 . A5 . F#5 . D5 .' },
  { nome: 'Sonnellino sul ramo', bpm: 96, onda: 'triangle', stile: 'dolce', accordi: 'C G Am Em F C Dm G', lead: 'E5 . G5 . E5 . C5 . | D5 . . B4 G4 . . . | C5 . E5 . A5 . E5 . | G5 . . E5 B4 . . . | A5 . F5 . C5 . F5 . | G5 . E5 . C5 . . . | D5 . F5 . A5 . F5 . | G5 . D5 . B4 . . .' },
  { nome: 'Arriva il guardiano', bpm: 172, onda: 'square', stile: 'corsa', accordi: 'Em Em C D Em G Am B', lead: 'E5 B4 E5 G5 F#5 E5 B4 . | E5 G5 B5 G5 E5 G5 B5 . | C6 B5 G5 E5 C5 E5 G5 . | D5 F#5 A5 D6 A5 F#5 D5 . | E6 . B5 G5 E5 G5 B5 . | D6 B5 G5 D5 G5 B5 D6 . | C6 A5 E5 C5 A4 C5 E5 . | F#5 . D#5 . B4 . D#5 .' },
  { nome: 'Tarantella golosa', bpm: 168, onda: 'square', stile: 'marcetta', accordi: 'Am E Am E C G Am E', lead: 'A5 . E5 A5 . B5 C6 . | B5 . G#5 E5 . G#5 B5 . | C6 B5 A5 . E5 . A5 . | B5 A5 G#5 . E5 . . . | C6 . G5 E5 . G5 C6 . | D6 . B5 G5 . B5 D6 . | C6 B5 A5 . C6 . A5 . | G#5 . B5 . E5 . . .' },
  { nome: 'Il treno delle undici', bpm: 118, onda: 'square', stile: 'disco', accordi: 'Dm Bb F C Dm Bb Gm A', lead: 'D5 . . A5 . F5 . D5 | F5 . . D6 . Bb5 . F5 | A5 . . C6 . A5 . F5 | G5 . . E5 . C5 . . | D5 F5 A5 . D6 . A5 . | Bb5 . F5 . D5 F5 Bb5 . | G5 Bb5 D6 . Bb5 . G5 . | A5 . C#6 . E5 . . .' }
];
MUSICHE.forEach(m => { m.note = m.lead.replace(/\|/g, ' ').trim().split(/\s+/); m.acc = m.accordi.split(' '); });
const S = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
export const midi = n => { const m = /^([A-G])([#b]?)(\d)$/.exec(n); return S[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + (+m[3] + 1) * 12; };
export const triade = a => { const m = /^([A-G])([#b]?)(m?)$/.exec(a), r = S[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0); return [r, r + (m[3] ? 3 : 4), r + 7]; };

// Tuono: schianto secco con crepitii (se vicino), poi un brontolio che rotola a ondate e si allontana.
export function tuono(sr, vicino, caso = Math.random) {
  const D = 5.5 + caso() * 1.5, n = Math.floor(sr * D), o = new Float32Array(n), T0 = .05 + (1 - vicino) * .25;
  const ond = Array.from({ length: 7 + Math.floor(caso() * 4) }, (_, i) => ({ t: T0 + (i ? .15 + caso() ** 1.3 * D * .55 : 0), s: .11 + caso() * .16 + (1 - vicino) * .15, c: .35 + caso() * .75, a: i ? (.35 + caso() * .65) * (1 - .5 * vicino) : 1 + .5 * vicino }));
  const crep = Array.from({ length: Math.round(26 * vicino) }, () => ({ t: Math.floor((T0 + caso() ** 2 * .42) * sr), a: .4 + caso() * .6, d: Math.exp(-1 / (sr * (.002 + caso() * .012))) })).sort((a, b) => a.t - b.t);
  let b1 = 0, b2 = 0, b3 = 0, h = 0, hp = 0, ep = 0, dp = .99, j = 0, var1 = 1, bersaglio = 1; const TAU = Math.PI * 2 / sr;
  for (let i = 0; i < n; i++) {
    const t = i / sr, w = caso() * 2 - 1; let e = 0; for (const q of ond) if (t > q.t - .001) { const x = t - q.t; e += q.a * Math.min(1, x / q.s) * Math.exp(-Math.max(0, x - q.s) / q.c); }
    if (i % Math.floor(sr / 22) === 0) bersaglio = .45 + caso() * .9; var1 += (bersaglio - var1) * .0009; e *= var1;
    // il suono si scurisce mentre si allontana
    const f = 65 + (190 + 210 * vicino) * Math.exp(-t * .9), k = 1 - Math.exp(-TAU * f), k2 = 1 - Math.exp(-TAU * f * 1.6); b1 += (w - b1) * k; b2 += (b1 - b2) * k2; b3 += (b2 - b3) * (1 - Math.exp(-TAU * 28));
    let v = (b2 - b3) * e * 5.2 * Math.sqrt(700 / (f + 120));
    while (j < crep.length && crep[j].t <= i) { ep = Math.max(ep, crep[j].a); dp = crep[j].d; j++; } ep *= dp; h += (w - h) * .13; hp += (h - hp) * .03; v += (h - hp) * ep * .9 * vicino;
    o[i] = Math.tanh(v * .8) * Math.min(1, (D - t) / 1.2);
  }
  let p = 0; for (const v of o) p = Math.max(p, Math.abs(v)); for (let i = 0; i < n; i++) o[i] *= .95 / p; return o;
}
