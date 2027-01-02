// Toglie i vertici ripetuti dai modelli: stesso identico disegno, molta meno memoria e meno lavoro per la scheda grafica.
// I modelli sono costruiti senza indice (ogni triangolo con i suoi tre vertici); qui i vertici uguali bit per bit diventano uno solo.
import * as T from './tre.min.js';
const fatti = new WeakSet();
export function snello(g) {
  if (fatti.has(g)) return; fatti.add(g); if (g.index || g.isInstancedBufferGeometry || !g.attributes.position) return;
  const nomi = Object.keys(g.attributes), at = nomi.map(k => g.attributes[k]), n = g.attributes.position.count; if (n < 60 || Object.keys(g.morphAttributes).length || at.some(a => !(a.array instanceof Float32Array) || a.isInterleavedBufferAttribute || a.isInstancedBufferAttribute || a.count !== n || a.usage !== T.StaticDrawUsage)) return;
  const bit = at.map(a => new Int32Array(a.array.buffer, a.array.byteOffset, a.array.length)), p = at.map(a => a.itemSize), K = at.length; let M = 1; while (M < n * 2) M *= 2;
  const tab = new Int32Array(M).fill(-1), primo = new Uint32Array(n), ix = new Uint32Array(n); let u = 0;
  for (let i = 0; i < n; i++) {
    let h = 17; for (let k = 0; k < K; k++) for (let j = 0, q = p[k], b = bit[k], o = i * q; j < q; j++) h = Math.imul(h ^ b[o + j], 0x01000193) ^ (h >>> 15);
    h = (h ^ (h >>> 13)) & (M - 1);
    for (; ;) { const c = tab[h]; if (c < 0) { tab[h] = u; primo[u] = i; ix[i] = u++; break; } const v = primo[c]; let ok = true; for (let k = 0; ok && k < K; k++) for (let j = 0, q = p[k], b = bit[k]; j < q; j++) if (b[v * q + j] !== b[i * q + j]) { ok = false; break; } if (ok) { ix[i] = c; break; } h = (h + 1) & (M - 1); }
  }
  if (u > n * .8) return;
  at.forEach((a, k) => { const q = p[k], s = a.array, d = new Float32Array(u * q); for (let i = 0; i < u; i++) for (let j = 0; j < q; j++) d[i * q + j] = s[primo[i] * q + j]; g.setAttribute(nomi[k], new T.BufferAttribute(d, q, a.normalized)); });
  g.setIndex(new T.BufferAttribute(u < 65536 ? new Uint16Array(ix) : ix, 1));
}
export function snellisci(radice) { radice.traverse(o => { if (o.isMesh) snello(o.geometry); }); }
